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
  var SoundstageAudio = class {
    manager;
    bgmStarted = false;
    bgmLoaded = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.72,
        muteStorageKey: "prose_pulse_studio_muted",
        defaultSfxMinGapMs: 25
      });
    }
    async preload() {
      try {
        const res = await this.manager.load({
          bgm: "assets/audio/soundstage_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
        if (this.bgmLoaded && this.bgmStarted) {
          this.manager.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
        }
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        if (this.bgmLoaded) {
          this.manager.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
        }
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    getBus() {
      if (this.manager.isMuted()) return null;
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out) return null;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      return { ctx, out };
    }
    /** Crisp studio console tactile click */
    playUiClick(pitch = 920) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, now + 0.035);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.045);
    }
    /**
     * Brief muffled low-pass filtered cue played when an edited waveform
     * diverges/mismatches the director's target curve.
     */
    playMuffledMismatch() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(320, now);
      filter.Q.setValueAtTime(2.5, now);
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "sawtooth";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(165, now);
      osc1.frequency.exponentialRampToValueAtTime(128, now + 0.16);
      osc2.frequency.setValueAtTime(157, now);
      osc2.frequency.exponentialRampToValueAtTime(121, now + 0.16);
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.19);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.2);
      osc2.stop(now + 0.2);
    }
    /**
     * Crisp mechanical studio lock click + satisfying harmonic chime when
     * dashed lines snap into a solid neon green lock.
     */
    playLockIn() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.03);
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1800, now);
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.38, now);
      clickGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.03);
      noise.connect(hp);
      hp.connect(clickGain);
      clickGain.connect(out);
      noise.start(now);
      const snapOsc = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snapOsc.type = "sine";
      snapOsc.frequency.setValueAtTime(2400, now);
      snapOsc.frequency.exponentialRampToValueAtTime(980, now + 0.028);
      snapGain.gain.setValueAtTime(0.24, now);
      snapGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.035);
      snapOsc.connect(snapGain);
      snapGain.connect(out);
      snapOsc.start(now);
      snapOsc.stop(now + 0.04);
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((freq, idx) => {
        const start = now + 0.035 + idx * 0.042;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx < 2 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(1e-3, start);
        g.gain.linearRampToValueAtTime(0.11, start + 0.018);
        g.gain.exponentialRampToValueAtTime(8e-4, start + 0.65);
        osc.connect(g);
        g.connect(out);
        osc.start(start);
        osc.stop(start + 0.68);
      });
    }
    /** Bright ascending chime when a new punctuation tool unlocks between rounds */
    playUnlockChime() {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(1e-3, t);
        g.gain.linearRampToValueAtTime(0.13, t + 0.015);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.35);
        osc.connect(g);
        g.connect(out);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }
    /**
     * Synthesizes a dynamic prose clause tone as the playhead sweeps across a segment.
     * Long flowing clauses sound warm & sustained; short fragments sound punchy & staccato.
     */
    playClauseTone(segIdx, sentenceLen, genre, muffled) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const memoirScale = [261.63, 293.66, 329.63, 392, 440, 523.25];
      const thrillerScale = [220, 233.08, 261.63, 293.66, 329.63, 349.23];
      const scale = genre === "memoir" ? memoirScale : thrillerScale;
      const freq = scale[segIdx % scale.length];
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(muffled ? 360 : sentenceLen >= 3 ? 1350 : 2800, now);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (sentenceLen >= 3) {
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.42);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (sentenceLen === 2) {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.26);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq * 1.25, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.09);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.11);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    }
    /**
     * Synthesizes a rhetorical punctuation audio signature on edit or during playhead sweep.
     */
    playPunctuationCue(mark, muffled) {
      const bus = this.getBus();
      if (!bus) return;
      const { ctx, out } = bus;
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(muffled ? 340 : 4200, now);
      filter.connect(out);
      if (mark === ".") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
        g.gain.setValueAtTime(0.2, now);
        g.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (mark === ",") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.linearRampToValueAtTime(493.88, now + 0.14);
        g.gain.setValueAtTime(1e-3, now);
        g.gain.linearRampToValueAtTime(0.09, now + 0.03);
        g.gain.exponentialRampToValueAtTime(1e-3, now + 0.18);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (mark === "\u2014") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.07);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
        g.gain.setValueAtTime(1e-3, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.05);
        g.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (mark === ";") {
        [392, 587.33].forEach((f) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(1e-3, now);
          g.gain.linearRampToValueAtTime(0.085, now + 0.02);
          g.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
          osc.connect(g);
          g.connect(filter);
          osc.start(now);
          osc.stop(now + 0.3);
        });
      } else if (mark === "...") {
        [784, 740, 659].forEach((f, idx) => {
          const t = now + idx * 0.075;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.07 * Math.pow(0.65, idx), t);
          g.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
          osc.connect(g);
          g.connect(filter);
          osc.start(t);
          osc.stop(t + 0.15);
        });
      } else {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.linearRampToValueAtTime(370, now + 0.12);
        g.gain.setValueAtTime(0.07, now);
        g.gain.exponentialRampToValueAtTime(1e-3, now + 0.14);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    }
  };

  // src/scenes.ts
  var ALL_TOOLS = [
    {
      mark: "none",
      symbol: "\u2423",
      label: "Flow",
      hotkey: "1",
      unlockRound: 1,
      description: "Seamless clause join with no pause\u2014extends a long flowing wave.",
      rhythmEffect: "Continuous rolling wave"
    },
    {
      mark: ",",
      symbol: ",",
      label: "Comma",
      hotkey: "2",
      unlockRound: 1,
      description: "Soft rhythmic breath that sustains a smooth, reflective memoir swell.",
      rhythmEffect: "Gentle breath, smooth swell"
    },
    {
      mark: ".",
      symbol: ".",
      label: "Period",
      hotkey: "3",
      unlockRound: 1,
      description: "Full stop that shortens sentence length into sharp staccato thriller beats.",
      rhythmEffect: "Crisp staccato spike & cut"
    },
    {
      mark: "\u2014",
      symbol: "\u2014",
      label: "Em-Dash",
      hotkey: "4",
      unlockRound: 2,
      description: "Sudden rhetorical interruption\u2014creates a sharp suspense surge and cliff drop.",
      rhythmEffect: "Dramatic jolt & sharp drop"
    },
    {
      mark: ";",
      symbol: ";",
      label: "Semicolon",
      hotkey: "5",
      unlockRound: 3,
      description: "Balanced parallel bridge linking two poised clauses in taut harmony.",
      rhythmEffect: "Twin-peak resonant bridge"
    },
    {
      mark: "...",
      symbol: "\u2026",
      label: "Ellipsis",
      hotkey: "6",
      unlockRound: 4,
      description: "Lingering suspension that fades the wave into a haunting, held hush.",
      rhythmEffect: "Trailing fade & hush"
    }
  ];
  var TOOL_BY_MARK = Object.fromEntries(
    ALL_TOOLS.map((t) => [t.mark, t])
  );
  var SCENES = [
    {
      id: "porch-swing",
      round: 1,
      genre: "memoir",
      title: "The Porch Swing",
      directorNote: "Let the memory breathe\u2014soften these choppy stops into one long, flowing reflective wave.",
      masterSummary: "Commas weave separate clauses into a wide, unhurried memoir cadence.",
      segments: [
        "Summer rain tapped the tin roof",
        "while my grandfather hummed softly",
        "folding paper boats from old receipts",
        "and letting the afternoon drift away"
      ],
      endingPunctuation: ".",
      initialMarks: [".", ".", "."],
      targetMarks: [",", ",", ","],
      unlocksNext: "\u2014"
    },
    {
      id: "hallway-footsteps",
      round: 2,
      genre: "thriller",
      title: "Hallway Footsteps",
      directorNote: "Cut the tension\u2014slice this run-on into breathless staccato fragments, then jolt the reveal with an em-dash.",
      masterSummary: "Short staccato fragments accelerate urgency, and the em-dash snaps the final twist into focus.",
      segments: [
        "The doorknob turned",
        "no footsteps",
        "just a cold draft",
        "someone was already inside"
      ],
      endingPunctuation: ".",
      initialMarks: [",", ",", ","],
      targetMarks: [".", ".", "\u2014"],
      unlocksNext: ";"
    },
    {
      id: "two-sides-river",
      round: 3,
      genre: "memoir",
      title: "Two Sides of the River",
      directorNote: "Balance the opening contrast with a semicolon, glide smoothly through the middle, and land the turn with an em-dash.",
      masterSummary: "A semicolon balances parallel memories, an open flow glides forward, and the em-dash delivers quiet weight.",
      segments: [
        "She packed for the city",
        "I stayed by the docks",
        "watching the ferry lights fade",
        "until the water swallowed them",
        "nothing felt the same again"
      ],
      endingPunctuation: ".",
      initialMarks: [".", ".", ".", "."],
      targetMarks: [";", ",", "none", "\u2014"],
      keepCapitalized: [1],
      unlocksNext: "..."
    },
    {
      id: "signal-tower",
      round: 4,
      genre: "thriller",
      title: "The Signal Tower",
      directorNote: "Suspend the opening hush with an ellipsis, fire two razor-sharp fragments, and slam the reveal on an em-dash.",
      masterSummary: "The ellipsis stretches dread before rapid staccato hits and an em-dash twist shatter the silence.",
      segments: [
        "The radio hissed",
        "a voice whispered my name",
        "wrong frequency",
        "locked bunker",
        "the broadcast came from upstairs"
      ],
      endingPunctuation: ".",
      initialMarks: [",", ",", ",", ","],
      targetMarks: ["...", ".", ".", "\u2014"]
    },
    {
      id: "last-tape",
      round: 5,
      genre: "thriller",
      title: "The Last Tape",
      directorNote: "Master mix: open with a soft comma, poise the turning point on a semicolon, trail off with an ellipsis, then snap a beat and em-dash.",
      masterSummary: "Blending flowing reflection, parallel tension, lingering hush, and staccato shock creates cinema-grade prose pacing.",
      segments: [
        "Years later I found the reel",
        "dusty and unlabelled",
        "my hands shook",
        "the tape began to spin",
        "click",
        "my own voice answered back"
      ],
      endingPunctuation: ".",
      initialMarks: [".", ".", ",", ".", ","],
      targetMarks: [",", ";", "...", ".", "\u2014"]
    }
  ];
  function getUnlockedTools(round) {
    return ALL_TOOLS.filter((t) => t.unlockRound <= round).map((t) => t.mark);
  }
  function formatSegmentText(scene, segmentIndex, marks) {
    const raw = scene.segments[segmentIndex];
    if (!raw) return "";
    if (segmentIndex === 0) return raw;
    if (scene.keepCapitalized?.includes(segmentIndex)) return raw;
    const prevMark = marks[segmentIndex - 1];
    const shouldCap = prevMark === ".";
    if (shouldCap) {
      return raw.charAt(0).toUpperCase() + raw.slice(1);
    }
    return raw.charAt(0).toLowerCase() + raw.slice(1);
  }

  // src/waveform.ts
  var WAVEFORM_SAMPLES = 360;
  function synthesizeWaveform(segments, marks, sampleCount = WAVEFORM_SAMPLES) {
    const weights = segments.map((s) => Math.max(5, s.length * 0.65 + s.split(/\s+/).length * 3.5));
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const segmentBounds = [];
    const slotPositions = [];
    let cursor = 0;
    for (let i = 0; i < segments.length; i++) {
      const span = weights[i] / totalWeight;
      const start = cursor;
      const end = i === segments.length - 1 ? 1 : cursor + span;
      segmentBounds.push({ start, end });
      if (i < segments.length - 1) {
        slotPositions.push(end);
      }
      cursor = end;
    }
    const sentenceLengthBySeg = new Array(segments.length).fill(1);
    let runStart = 0;
    for (let i = 0; i < segments.length; i++) {
      const isHardBreak = i === segments.length - 1 || marks[i] === ".";
      if (isHardBreak) {
        const len = i - runStart + 1;
        for (let j = runStart; j <= i; j++) {
          sentenceLengthBySeg[j] = len;
        }
        runStart = i + 1;
      }
    }
    const samples = new Float32Array(sampleCount);
    for (let s = 0; s < sampleCount; s++) {
      const t = s / (sampleCount - 1);
      let segIdx = segments.length - 1;
      for (let i = 0; i < segmentBounds.length; i++) {
        if (t <= segmentBounds[i].end + 1e-6) {
          segIdx = i;
          break;
        }
      }
      const bound = segmentBounds[segIdx];
      const localU = Math.max(0, Math.min(1, (t - bound.start) / Math.max(1e-3, bound.end - bound.start)));
      const sentLen = sentenceLengthBySeg[segIdx];
      const prevMark = segIdx > 0 ? marks[segIdx - 1] : null;
      const nextMark = segIdx < marks.length ? marks[segIdx] : null;
      let val = 0;
      if (sentLen >= 3) {
        const globalPhase = t * Math.PI * (3.2 + segments.length * 0.35);
        val = Math.sin(globalPhase) * 0.44 + Math.sin(globalPhase * 0.5 + 0.7) * 0.16;
      } else if (sentLen === 2) {
        const phase = localU * Math.PI * 2.5 + segIdx * 1.1;
        val = Math.sin(phase) * 0.52 + Math.sin(phase * 2) * 0.14;
      } else {
        const env = Math.sin(localU * Math.PI);
        const sharpEnv = Math.pow(Math.max(0, env), 0.55);
        const carrier = Math.sin(localU * Math.PI * 6) * 0.72 + Math.sin(localU * Math.PI * 12) * 0.22;
        val = carrier * sharpEnv * 0.88;
      }
      if (nextMark !== null) {
        const distToRight = 1 - localU;
        if (nextMark === ".") {
          if (distToRight < 0.24) {
            const cut = distToRight / 0.24;
            val *= cut * cut;
          }
          if (distToRight >= 0.22 && distToRight < 0.48) {
            const punch = Math.sin((distToRight - 0.22) / 0.26 * Math.PI);
            val += punch * 0.38 * (segIdx % 2 === 0 ? 1 : -1);
          }
        } else if (nextMark === ",") {
          if (distToRight < 0.18) {
            const dip = 0.55 + 0.45 * (distToRight / 0.18);
            val *= dip;
          }
        } else if (nextMark === "\u2014") {
          if (distToRight < 0.32) {
            const u = 1 - distToRight / 0.32;
            if (u < 0.65) {
              const ramp = u / 0.65;
              val = val * (1 - ramp * 0.6) + 0.86 * Math.sin(ramp * Math.PI * 0.5);
            } else {
              const drop = (u - 0.65) / 0.35;
              val = 0.86 * (1 - drop * 1.95);
            }
          }
        } else if (nextMark === ";") {
          if (distToRight < 0.28) {
            const u = 1 - distToRight / 0.28;
            val = val * 0.35 + Math.sin(u * Math.PI) * 0.68;
          }
        } else if (nextMark === "...") {
          if (distToRight < 0.46) {
            const u = 1 - distToRight / 0.46;
            const decay = Math.pow(1 - u, 1.85);
            val = (val * 0.4 + Math.sin(u * Math.PI * 5) * 0.36) * decay;
          }
        } else if (nextMark === "none") {
          val *= 0.92;
        }
      }
      if (prevMark !== null) {
        const distToLeft = localU;
        if (prevMark === ".") {
          if (distToLeft < 0.16) {
            const rise = distToLeft / 0.16;
            val *= rise * rise;
          }
        } else if (prevMark === ",") {
          if (distToLeft < 0.18) {
            const dip = 0.55 + 0.45 * (distToLeft / 0.18);
            val *= dip;
          }
        } else if (prevMark === "\u2014") {
          if (distToLeft < 0.28) {
            const u = distToLeft / 0.28;
            val = -0.82 * Math.exp(-u * 3.8) + val * u;
          }
        } else if (prevMark === ";") {
          if (distToLeft < 0.28) {
            const u = distToLeft / 0.28;
            val = val * 0.35 - Math.sin(u * Math.PI) * 0.66;
          }
        } else if (prevMark === "...") {
          if (distToLeft < 0.25) {
            val *= distToLeft / 0.25;
          }
        }
      }
      const leftEdge = t < 0.06 ? 0.5 - 0.5 * Math.cos(t / 0.06 * Math.PI) : 1;
      const rightEdge = t > 0.94 ? 0.5 - 0.5 * Math.cos((1 - t) / 0.06 * Math.PI) : 1;
      const edgeFade = leftEdge * rightEdge;
      samples[s] = Math.max(-0.96, Math.min(0.96, val * edgeFade));
    }
    return { samples, slotPositions, segmentBounds };
  }
  function analyzeMatch(playerWave, targetWave, playerMarks, targetMarks) {
    const n = Math.min(playerWave.samples.length, targetWave.samples.length);
    let sumSq = 0;
    for (let i = 0; i < n; i++) {
      const diff = playerWave.samples[i] - targetWave.samples[i];
      sumSq += diff * diff;
    }
    const rmsError = Math.sqrt(sumSq / Math.max(1, n));
    const slotMatches = targetMarks.map((tm, i) => playerMarks[i] === tm);
    const exactSlotRatio = slotMatches.filter(Boolean).length / Math.max(1, targetMarks.length);
    const allSlotsMatch = slotMatches.every(Boolean);
    const waveScore = Math.max(0, Math.min(1, 1 - rmsError / 0.72));
    const rawPercent = allSlotsMatch ? 100 : Math.min(97, Math.round((waveScore * 0.65 + exactSlotRatio * 0.35) * 100));
    return {
      matchPercent: rawPercent,
      isLocked: allSlotsMatch || rmsError < 0.015,
      slotMatches,
      rmsError
    };
  }

  // src/oscilloscope.ts
  var OscilloscopeRenderer = class {
    canvas;
    ctx;
    bgImage = null;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    displayedSamples = new Float32Array(WAVEFORM_SAMPLES);
    displayedInitialized = false;
    elapsed = 0;
    lockFlash = 0;
    // 1 -> 0 shockwave glow on lock-in
    mismatchPulse = 0;
    // 1 -> 0 brief coral flash on diverged edit
    sparks = [];
    markerHits = [];
    scopeTop = 80;
    scopeBottom = 460;
    scopeLeft = 36;
    scopeRight = 1244;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not acquire 2D canvas context");
      }
      this.ctx = context;
      const img = new Image();
      img.src = "assets/bg_soundstage.png";
      img.onload = () => {
        this.bgImage = img;
        this.bgReady = true;
      };
    }
    resize(hudTopHeight, consoleBottomHeight) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(300, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const padX = Math.max(18, Math.min(48, this.width * 0.032));
      this.scopeLeft = padX;
      this.scopeRight = this.width - padX;
      this.scopeTop = Math.max(54, hudTopHeight + 10);
      this.scopeBottom = Math.max(this.scopeTop + 84, this.height - consoleBottomHeight - 10);
    }
    snapDisplayedTo(samples) {
      this.displayedSamples.set(samples);
      this.displayedInitialized = true;
    }
    triggerLockCelebration(playerWave) {
      this.lockFlash = 1;
      const sx = this.scopeLeft + 16;
      const sw = Math.max(60, this.scopeRight - this.scopeLeft - 32);
      const cy = (this.scopeTop + this.scopeBottom) * 0.5;
      const amp = (this.scopeBottom - this.scopeTop) * 0.34;
      const count = 42;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const idx = Math.min(playerWave.samples.length - 1, Math.floor(t * (playerWave.samples.length - 1)));
        const x = sx + t * sw;
        const y = cy - playerWave.samples[idx] * amp;
        const angle = (Math.random() - 0.5) * Math.PI * 2;
        const speed = 28 + Math.random() * 88;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          size: 1.8 + Math.random() * 2.6
        });
      }
    }
    triggerMismatchPulse() {
      this.mismatchPulse = 1;
    }
    hitTestMarker(clientX, clientY) {
      for (const m of this.markerHits) {
        const dx = clientX - m.x;
        const dy = clientY - m.y;
        if (dx * dx + dy * dy <= (m.r + 8) * (m.r + 8)) {
          return m.slotIndex;
        }
      }
      return -1;
    }
    update(dt, input) {
      this.elapsed += dt;
      this.lockFlash = Math.max(0, this.lockFlash - dt * 1.45);
      this.mismatchPulse = Math.max(0, this.mismatchPulse - dt * 3);
      if (!this.displayedInitialized) {
        this.displayedSamples.set(input.playerWave.samples);
        this.displayedInitialized = true;
      } else {
        const rate = Math.min(1, dt * 16);
        const target = input.playerWave.samples;
        for (let i = 0; i < this.displayedSamples.length; i++) {
          this.displayedSamples[i] += (target[i] - this.displayedSamples[i]) * rate;
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.life >= p.maxLife) {
          this.sparks.splice(i, 1);
        }
      }
    }
    render(input) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      this.drawBackdrop(ctx);
      if (input.screen === "title") {
        this.drawTitleDemoOscilloscope(ctx);
        return;
      }
      const x0 = this.scopeLeft;
      const y0 = this.scopeTop;
      const w = Math.max(120, this.scopeRight - this.scopeLeft);
      const h = Math.max(100, this.scopeBottom - this.scopeTop);
      this.drawScopeFrame(ctx, x0, y0, w, h, input.match.isLocked);
      const padInnerX = 18;
      const sx = x0 + padInnerX;
      const sw = Math.max(60, w - padInnerX * 2);
      const cy = y0 + h * 0.5;
      const amp = h * 0.36;
      if (!input.match.isLocked) {
        this.drawDivergenceRibbon(ctx, sx, sw, cy, amp, input.targetWave.samples, this.displayedSamples);
      }
      this.drawSlotMarkers(ctx, sx, sw, y0, h, input);
      this.drawTargetCurve(ctx, sx, sw, cy, amp, input.targetWave.samples, input.genre, input.match.isLocked);
      this.drawPlayerCurve(ctx, sx, sw, cy, amp, this.displayedSamples, input.match.isLocked);
      if (input.playhead >= 0 && input.playhead <= 1) {
        this.drawPlayhead(ctx, sx, sw, y0, h, cy, amp, input.playhead, this.displayedSamples, input.match.isLocked);
      }
      if (this.lockFlash > 0.01) {
        this.drawLockFlash(ctx, x0, y0, w, h);
      }
      this.drawSparks(ctx);
    }
    drawBackdrop(ctx) {
      ctx.fillStyle = "#0B0F16";
      ctx.fillRect(0, 0, this.width, this.height);
      if (this.bgReady && this.bgImage) {
        const iw = this.bgImage.naturalWidth || 2048;
        const ih = this.bgImage.naturalHeight || 1024;
        const scale = Math.max(this.width / iw, this.height / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        const dx = (this.width - dw) * 0.5;
        const dy = (this.height - dh) * 0.5;
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.drawImage(this.bgImage, dx, dy, dw, dh);
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        this.width * 0.1,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      grad.addColorStop(0, "rgba(13, 19, 28, 0.35)");
      grad.addColorStop(1, "rgba(7, 10, 15, 0.85)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    drawTitleDemoOscilloscope(ctx) {
      const cy = this.height * 0.5;
      const amp = Math.min(130, this.height * 0.18);
      const t0 = this.elapsed;
      ctx.save();
      ctx.strokeStyle = "rgba(56, 228, 255, 0.07)";
      ctx.lineWidth = 1;
      const step = 64;
      for (let x = step; x < this.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = step; y < this.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += 6) {
        const u = x / this.width;
        const y = cy + Math.sin(u * Math.PI * 4.5 - t0 * 1.1) * amp * 0.65 + Math.sin(u * Math.PI * 2 + t0 * 0.5) * amp * 0.25;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(56, 228, 255, 0.5)";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#38E4FF";
      ctx.shadowBlur = 16;
      ctx.stroke();
      const lockCycle = (Math.sin(t0 * 0.55) + 1) * 0.5;
      const isDemoLock = lockCycle > 0.86;
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += 6) {
        const u = x / this.width;
        const base = Math.sin(u * Math.PI * 4.5 - t0 * 1.1) * amp * 0.65 + Math.sin(u * Math.PI * 2 + t0 * 0.5) * amp * 0.25;
        const spike = Math.sin(u * Math.PI * 16 - t0 * 2.2) * amp * 0.28 * (1 - lockCycle);
        const y = cy + base + spike;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (isDemoLock) {
        ctx.setLineDash([]);
        ctx.strokeStyle = "rgba(34, 255, 136, 0.85)";
        ctx.shadowColor = "#22FF88";
        ctx.shadowBlur = 18;
      } else {
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -t0 * 28;
        ctx.strokeStyle = "rgba(255, 148, 77, 0.72)";
        ctx.shadowColor = "#FF7A59";
        ctx.shadowBlur = 12;
      }
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }
    drawScopeFrame(ctx, x, y, w, h, isLocked) {
      ctx.save();
      ctx.fillStyle = "rgba(10, 15, 24, 0.76)";
      this.roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
      if (isLocked) {
        ctx.strokeStyle = "rgba(34, 255, 136, 0.65)";
        ctx.shadowColor = "rgba(34, 255, 136, 0.4)";
        ctx.shadowBlur = 18;
      } else if (this.mismatchPulse > 0.05) {
        ctx.strokeStyle = `rgba(255, 107, 87, ${0.28 + this.mismatchPulse * 0.45})`;
        ctx.shadowColor = "rgba(255, 107, 87, 0.35)";
        ctx.shadowBlur = 12;
      } else {
        ctx.strokeStyle = "rgba(100, 145, 195, 0.28)";
        ctx.shadowBlur = 0;
      }
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, x, y, w, h, 14);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.save();
      this.roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 13);
      ctx.clip();
      const cols = 12;
      ctx.strokeStyle = "rgba(120, 160, 210, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 1; i < cols; i++) {
        const gx = x + w * i / cols;
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx, y + h);
        ctx.stroke();
      }
      const rows = 4;
      for (let j = 1; j < rows; j++) {
        const gy = y + h * j / rows;
        ctx.beginPath();
        ctx.strokeStyle = j === 2 ? "rgba(120, 180, 230, 0.2)" : "rgba(120, 160, 210, 0.08)";
        ctx.moveTo(x, gy);
        ctx.lineTo(x + w, gy);
        ctx.stroke();
      }
      ctx.font = "10px SpaceMono, monospace";
      ctx.fillStyle = "rgba(147, 164, 188, 0.45)";
      ctx.textAlign = "right";
      ctx.fillText("PEAK +1.0", x + w - 12, y + 18);
      ctx.fillText("ZERO  0.0", x + w - 12, y + h * 0.5 - 5);
      ctx.fillText("TROUGH -1", x + w - 12, y + h - 8);
      ctx.restore();
      ctx.restore();
    }
    drawDivergenceRibbon(ctx, sx, sw, cy, amp, target, player) {
      const n = Math.min(target.length, player.length);
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = sx + i / (n - 1) * sw;
        const y = cy - target[i] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = n - 1; i >= 0; i--) {
        const x = sx + i / (n - 1) * sw;
        const y = cy - player[i] * amp;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 118, 82, ${0.09 + this.mismatchPulse * 0.08})`;
      ctx.fill();
      ctx.restore();
    }
    drawSlotMarkers(ctx, sx, sw, y0, h, input) {
      this.markerHits = [];
      const positions = input.playerWave.slotPositions;
      ctx.save();
      for (let i = 0; i < positions.length; i++) {
        const mx = sx + positions[i] * sw;
        const isSelected = i === input.selectedSlot;
        const isSlotMatch = input.match.slotMatches[i];
        const mark = input.marks[i];
        const sym = TOOL_BY_MARK[mark]?.symbol ?? "?";
        ctx.beginPath();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = input.match.isLocked ? "rgba(34, 255, 136, 0.35)" : isSelected ? "rgba(56, 228, 255, 0.55)" : isSlotMatch ? "rgba(34, 255, 136, 0.22)" : "rgba(255, 148, 77, 0.25)";
        ctx.lineWidth = isSelected ? 1.6 : 1;
        ctx.moveTo(mx, y0 + 28);
        ctx.lineTo(mx, y0 + h - 30);
        ctx.stroke();
        ctx.setLineDash([]);
        const by = y0 + h - 18;
        const r = 13;
        this.markerHits.push({ slotIndex: i, x: mx, y: by, r });
        ctx.beginPath();
        ctx.arc(mx, by, r, 0, Math.PI * 2);
        ctx.fillStyle = input.match.isLocked ? "rgba(16, 48, 34, 0.92)" : isSelected ? "rgba(18, 48, 66, 0.95)" : "rgba(18, 24, 34, 0.9)";
        ctx.fill();
        ctx.lineWidth = isSelected ? 2 : 1.25;
        ctx.strokeStyle = input.match.isLocked || isSlotMatch ? "#22FF88" : isSelected ? "#38E4FF" : "#FF944D";
        ctx.stroke();
        ctx.font = "700 13px ChakraPetch, sans-serif";
        ctx.fillStyle = input.match.isLocked || isSlotMatch ? "#22FF88" : isSelected ? "#38E4FF" : "#FFB37B";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sym, mx, by + 0.5);
      }
      ctx.restore();
    }
    drawTargetCurve(ctx, sx, sw, cy, amp, samples, genre, isLocked) {
      const n = samples.length;
      ctx.save();
      const grad = ctx.createLinearGradient(sx, cy, sx + sw, cy);
      if (genre === "memoir") {
        grad.addColorStop(0, isLocked ? "rgba(34, 255, 136, 0.35)" : "rgba(56, 228, 255, 0.9)");
        grad.addColorStop(1, isLocked ? "rgba(56, 228, 255, 0.35)" : "rgba(125, 170, 255, 0.9)");
      } else {
        grad.addColorStop(0, isLocked ? "rgba(34, 255, 136, 0.35)" : "rgba(56, 228, 255, 0.9)");
        grad.addColorStop(1, isLocked ? "rgba(167, 139, 250, 0.35)" : "rgba(167, 139, 250, 0.95)");
      }
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = sx + i / (n - 1) * sw;
        const y = cy - samples[i] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = grad;
      ctx.lineWidth = isLocked ? 2 : 3.2;
      ctx.shadowColor = genre === "memoir" ? "#38E4FF" : "#A78BFA";
      ctx.shadowBlur = isLocked ? 6 : 14;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    }
    drawPlayerCurve(ctx, sx, sw, cy, amp, samples, isLocked) {
      const n = samples.length;
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = sx + i / (n - 1) * sw;
        const y = cy - samples[i] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      if (isLocked) {
        ctx.setLineDash([]);
        ctx.strokeStyle = "#22FF88";
        ctx.lineWidth = 4.2;
        ctx.shadowColor = "#22FF88";
        ctx.shadowBlur = 22;
        ctx.stroke();
        ctx.strokeStyle = "#C8FFE0";
        ctx.lineWidth = 1.6;
        ctx.shadowBlur = 0;
        ctx.stroke();
      } else {
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -this.elapsed * 32;
        ctx.strokeStyle = this.mismatchPulse > 0.15 ? "#FF6B57" : "#FF944D";
        ctx.lineWidth = 3.2;
        ctx.shadowColor = "#FF7A59";
        ctx.shadowBlur = 12;
        ctx.stroke();
      }
      ctx.restore();
    }
    drawPlayhead(ctx, sx, sw, y0, h, cy, amp, playhead, samples, isLocked) {
      const px = sx + playhead * sw;
      const idx = Math.min(samples.length - 1, Math.max(0, Math.round(playhead * (samples.length - 1))));
      const py = cy - samples[idx] * amp;
      ctx.save();
      const wakeW = 48;
      const grad = ctx.createLinearGradient(px - wakeW, 0, px, 0);
      grad.addColorStop(0, "rgba(56, 228, 255, 0)");
      grad.addColorStop(1, isLocked ? "rgba(34, 255, 136, 0.22)" : "rgba(56, 228, 255, 0.22)");
      ctx.fillStyle = grad;
      ctx.fillRect(Math.max(sx, px - wakeW), y0 + 2, Math.min(wakeW, px - sx), h - 4);
      ctx.beginPath();
      ctx.moveTo(px, y0 + 4);
      ctx.lineTo(px, y0 + h - 4);
      ctx.strokeStyle = isLocked ? "#22FF88" : "#38E4FF";
      ctx.lineWidth = 2;
      ctx.shadowColor = isLocked ? "#22FF88" : "#38E4FF";
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.restore();
    }
    drawLockFlash(ctx, x, y, w, h) {
      ctx.save();
      ctx.globalAlpha = this.lockFlash * 0.28;
      ctx.fillStyle = "#22FF88";
      this.roundRect(ctx, x, y, w, h, 14);
      ctx.fill();
      const sweepX = x + (1 - this.lockFlash) * w;
      const grad = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 10, 0);
      grad.addColorStop(0, "rgba(34, 255, 136, 0)");
      grad.addColorStop(1, "rgba(34, 255, 136, 0.85)");
      ctx.globalAlpha = this.lockFlash;
      ctx.fillStyle = grad;
      ctx.fillRect(Math.max(x, sweepX - 70), y, 80, h);
      ctx.restore();
    }
    drawSparks(ctx) {
      if (this.sparks.length === 0) return;
      ctx.save();
      for (const p of this.sparks) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#22FF88";
        ctx.shadowColor = "#22FF88";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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

  // src/main.ts
  var SAVE_KEY = "prose_pulse_studio_v1";
  var ProsePulseGame = class {
    audio = new SoundstageAudio();
    renderer;
    screen = "title";
    paused = false;
    roundIndex = 0;
    // 0..SCENES.length-1
    score = 0;
    bestScore = 0;
    editsInScene = 0;
    lockedSceneAwarded = false;
    marks = [];
    selectedSlot = 0;
    targetWave;
    playerWave;
    match;
    // Audition playhead state
    auditioning = false;
    playhead = -1;
    auditionDuration = 3.2;
    lastAuditionSeg = -1;
    lastAuditionSlot = -1;
    // Timing & gamepad edge tracking
    lastTs = 0;
    rafId = 0;
    prevGamepadButtons = [];
    // DOM elements
    canvas;
    hudTop;
    scopeOverlay;
    consoleBottom;
    genrePill;
    sceneCounter;
    sceneName;
    matchValue;
    matchBarFill;
    scoreNum;
    btnAudition;
    btnMute;
    swatchPlayer;
    legendPlayerText;
    directorText;
    btnNextScene;
    proseStrip;
    toolRack;
    toolHint;
    modalTitle;
    btnStart;
    modalClear;
    clearKicker;
    clearTitle;
    clearSummary;
    unlockBanner;
    unlockIcon;
    unlockTitle;
    unlockDesc;
    clearBonus;
    clearTotal;
    btnContinue;
    modalFinale;
    finaleScore;
    finaleBest;
    btnReplay;
    constructor() {
      this.canvas = this.el("game-canvas");
      this.hudTop = this.el("hud-top");
      this.scopeOverlay = this.el("scope-overlay");
      this.consoleBottom = this.el("console-bottom");
      this.genrePill = this.el("genre-pill");
      this.sceneCounter = this.el("scene-counter");
      this.sceneName = this.el("scene-name");
      this.matchValue = this.el("match-value");
      this.matchBarFill = this.el("match-bar-fill");
      this.scoreNum = this.el("score-num");
      this.btnAudition = this.el("btn-audition");
      this.btnMute = this.el("btn-mute");
      this.swatchPlayer = this.el("swatch-player");
      this.legendPlayerText = this.el("legend-player-text");
      this.directorText = this.el("director-text");
      this.btnNextScene = this.el("btn-next-scene");
      this.proseStrip = this.el("prose-strip");
      this.toolRack = this.el("tool-rack");
      this.toolHint = this.el("tool-hint");
      this.modalTitle = this.el("modal-title");
      this.btnStart = this.el("btn-start");
      this.modalClear = this.el("modal-clear");
      this.clearKicker = this.el("clear-kicker");
      this.clearTitle = this.el("clear-title");
      this.clearSummary = this.el("clear-summary");
      this.unlockBanner = this.el("unlock-banner");
      this.unlockIcon = this.el("unlock-icon");
      this.unlockTitle = this.el("unlock-title");
      this.unlockDesc = this.el("unlock-desc");
      this.clearBonus = this.el("clear-bonus");
      this.clearTotal = this.el("clear-total");
      this.btnContinue = this.el("btn-continue");
      this.modalFinale = this.el("modal-finale");
      this.finaleScore = this.el("finale-score");
      this.finaleBest = this.el("finale-best");
      this.btnReplay = this.el("btn-replay");
      this.renderer = new OscilloscopeRenderer(this.canvas);
      const firstScene = SCENES[0];
      this.marks = [...firstScene.initialMarks];
      this.targetWave = synthesizeWaveform(firstScene.segments, firstScene.targetMarks);
      this.playerWave = synthesizeWaveform(firstScene.segments, this.marks);
      this.match = analyzeMatch(this.playerWave, this.targetWave, this.marks, firstScene.targetMarks);
      this.bindEvents();
      this.handleResize();
      this.updateMuteButton();
      this.registerWindowHandle();
      void this.audio.preload();
      void loadState(SAVE_KEY, { bestScore: 0 }).then((saved) => {
        if (saved && typeof saved.bestScore === "number") {
          this.bestScore = Math.max(this.bestScore, saved.bestScore);
        }
      });
      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(() => this.handleResize());
      }
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    el(id) {
      const node = document.getElementById(id);
      if (!node) throw new Error(`Missing DOM element #${id}`);
      return node;
    }
    get currentScene() {
      return SCENES[this.roundIndex];
    }
    bindEvents() {
      window.addEventListener("resize", () => this.handleResize());
      this.btnStart.addEventListener("click", () => {
        this.startNewSession();
      });
      this.modalTitle.addEventListener("click", (e) => {
        if (e.target === this.modalTitle) {
          this.startNewSession();
        }
      });
      this.btnAudition.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startAudition();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.btnNextScene.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick(1040);
        this.openClearModal();
      });
      this.btnContinue.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick(1040);
        this.advanceToNextScene();
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick(1040);
        this.startNewSession();
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        if (this.screen !== "playing") return;
        this.audio.unlockAndStartBgm();
        const rect = this.canvas.getBoundingClientRect();
        const hitIdx = this.renderer.hitTestMarker(e.clientX - rect.left, e.clientY - rect.top);
        if (hitIdx >= 0) {
          this.selectedSlot = hitIdx;
          this.cycleSlot(hitIdx, e.shiftKey ? -1 : 1);
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startNewSession();
          }
          return;
        }
        if (this.screen === "clear") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.advanceToNextScene();
          }
          return;
        }
        if (this.screen === "gameover") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startNewSession();
          }
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          e.preventDefault();
          this.selectedSlot = (this.selectedSlot - 1 + this.marks.length) % this.marks.length;
          this.audio.playUiClick(760);
          this.renderProseStrip();
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          e.preventDefault();
          this.selectedSlot = (this.selectedSlot + 1) % this.marks.length;
          this.audio.playUiClick(840);
          this.renderProseStrip();
        } else if (e.key === " ") {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startAudition();
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (this.match.isLocked) {
            this.openClearModal();
          } else {
            this.cycleSlot(this.selectedSlot, 1);
          }
        } else if (e.key >= "1" && e.key <= "6") {
          const toolIdx = Number(e.key) - 1;
          const tool = ALL_TOOLS[toolIdx];
          if (tool && tool.unlockRound <= this.currentScene.round) {
            this.audio.unlockAndStartBgm();
            this.setSlot(this.selectedSlot, tool.mark);
          }
        }
      });
    }
    handleResize() {
      const topH = this.hudTop.classList.contains("hidden") ? 64 : this.hudTop.getBoundingClientRect().height + 16;
      const botH = this.consoleBottom.classList.contains("hidden") ? 180 : this.consoleBottom.getBoundingClientRect().height + 16;
      this.renderer.resize(topH, botH);
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMute.textContent = muted ? "MUTED" : "AUDIO";
      this.btnMute.classList.toggle("muted", muted);
    }
    startNewSession() {
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick(1080);
      this.score = 0;
      this.roundIndex = 0;
      this.modalTitle.classList.add("hidden");
      this.modalClear.classList.add("hidden");
      this.modalFinale.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.scopeOverlay.classList.remove("hidden");
      this.consoleBottom.classList.remove("hidden");
      this.screen = "playing";
      this.loadScene(0);
    }
    loadScene(index) {
      this.roundIndex = Math.max(0, Math.min(SCENES.length - 1, index));
      const scene = this.currentScene;
      this.marks = [...scene.initialMarks];
      this.selectedSlot = 0;
      this.editsInScene = 0;
      this.lockedSceneAwarded = false;
      this.stopAudition();
      this.targetWave = synthesizeWaveform(scene.segments, scene.targetMarks);
      this.playerWave = synthesizeWaveform(scene.segments, this.marks);
      this.match = analyzeMatch(this.playerWave, this.targetWave, this.marks, scene.targetMarks);
      this.renderer.snapDisplayedTo(this.playerWave.samples);
      this.genrePill.textContent = scene.genre.toUpperCase();
      this.genrePill.className = `genre-pill ${scene.genre}`;
      this.sceneCounter.textContent = `SCENE ${scene.round} / ${SCENES.length}`;
      this.sceneName.textContent = scene.title;
      this.directorText.textContent = scene.directorNote;
      this.scoreNum.textContent = String(this.score);
      this.renderToolRack();
      this.renderProseStrip();
      this.updateMatchUI();
      this.handleResize();
    }
    cycleSlot(index, dir) {
      if (index < 0 || index >= this.marks.length) return;
      const unlocked = getUnlockedTools(this.currentScene.round);
      const cur = this.marks[index];
      const curPos = unlocked.indexOf(cur);
      const nextPos = (curPos + dir + unlocked.length) % unlocked.length;
      this.setSlot(index, unlocked[nextPos]);
    }
    setSlot(index, mark) {
      if (this.screen !== "playing") return;
      if (index < 0 || index >= this.marks.length) return;
      const unlocked = getUnlockedTools(this.currentScene.round);
      if (!unlocked.includes(mark)) return;
      const wasLocked = this.match.isLocked;
      this.selectedSlot = index;
      this.marks[index] = mark;
      this.editsInScene += 1;
      this.playerWave = synthesizeWaveform(this.currentScene.segments, this.marks);
      this.match = analyzeMatch(this.playerWave, this.targetWave, this.marks, this.currentScene.targetMarks);
      const slotIsMismatch = !this.match.slotMatches[index];
      this.audio.playPunctuationCue(mark, slotIsMismatch);
      if (this.match.isLocked) {
        if (!wasLocked) {
          this.onSceneLocked();
        }
      } else if (slotIsMismatch) {
        this.audio.playMuffledMismatch();
        this.renderer.triggerMismatchPulse();
      }
      const toolInfo = TOOL_BY_MARK[mark];
      if (toolInfo) {
        this.toolHint.textContent = `${toolInfo.label} (${toolInfo.symbol}): ${toolInfo.rhythmEffect}`;
      }
      this.renderProseStrip();
      this.renderToolRack();
      this.updateMatchUI();
      this.handleResize();
    }
    onSceneLocked() {
      this.audio.playLockIn();
      this.renderer.triggerLockCelebration(this.playerWave);
      if (navigator.vibrate) {
        navigator.vibrate(18);
      }
      if (!this.lockedSceneAwarded) {
        this.lockedSceneAwarded = true;
        const efficiencyBonus = Math.max(60, 260 - this.editsInScene * 12);
        const scenePoints = 250 + efficiencyBonus;
        this.score += scenePoints;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          void saveState(SAVE_KEY, { bestScore: this.bestScore });
        }
        this.scoreNum.textContent = String(this.score);
      }
      this.startAudition();
    }
    openClearModal() {
      if (this.screen !== "playing") return;
      this.stopAudition();
      const scene = this.currentScene;
      this.screen = "clear";
      this.clearKicker.textContent = `SCENE ${scene.round} LOCKED \u2022 100% MATCH`;
      this.clearTitle.textContent = scene.title;
      this.clearSummary.textContent = scene.masterSummary;
      const efficiencyBonus = Math.max(60, 260 - this.editsInScene * 12);
      this.clearBonus.textContent = `+${250 + efficiencyBonus}`;
      this.clearTotal.textContent = String(this.score);
      if (scene.unlocksNext) {
        const unlockedTool = TOOL_BY_MARK[scene.unlocksNext];
        this.unlockBanner.classList.remove("hidden");
        this.unlockIcon.textContent = unlockedTool.symbol;
        this.unlockTitle.textContent = `Tool Unlocked: ${unlockedTool.label} (${unlockedTool.symbol})`;
        this.unlockDesc.textContent = unlockedTool.description;
        this.audio.playUnlockChime();
      } else {
        this.unlockBanner.classList.add("hidden");
      }
      this.btnContinue.textContent = this.roundIndex < SCENES.length - 1 ? `Next Scene (${this.roundIndex + 2}/${SCENES.length})` : "Finish Broadcast";
      this.modalClear.classList.remove("hidden");
    }
    advanceToNextScene() {
      this.modalClear.classList.add("hidden");
      if (this.roundIndex < SCENES.length - 1) {
        this.screen = "playing";
        this.loadScene(this.roundIndex + 1);
      } else {
        this.screen = "gameover";
        this.finaleScore.textContent = String(this.score);
        this.finaleBest.textContent = String(this.bestScore);
        this.modalFinale.classList.remove("hidden");
        this.audio.playUnlockChime();
      }
    }
    updateMatchUI() {
      const locked = this.match.isLocked;
      this.matchValue.textContent = locked ? "100% LOCK" : `${this.match.matchPercent}%`;
      this.matchValue.classList.toggle("locked", locked);
      this.matchBarFill.style.width = `${this.match.matchPercent}%`;
      this.matchBarFill.classList.toggle("locked", locked);
      this.swatchPlayer.classList.toggle("locked", locked);
      this.legendPlayerText.textContent = locked ? "Your Prose (Locked)" : "Your Prose (Diverged)";
      this.consoleBottom.classList.toggle("locked", locked);
      this.btnNextScene.classList.toggle("hidden", !locked);
    }
    renderProseStrip() {
      const scene = this.currentScene;
      this.proseStrip.innerHTML = "";
      for (let i = 0; i < scene.segments.length; i++) {
        const segSpan = document.createElement("span");
        segSpan.className = "prose-seg";
        segSpan.dataset.seg = String(i);
        segSpan.textContent = formatSegmentText(scene, i, this.marks);
        this.proseStrip.appendChild(segSpan);
        if (i < this.marks.length) {
          const mark = this.marks[i];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "punct-slot";
          btn.dataset.slot = String(i);
          if (i === this.selectedSlot) btn.classList.add("selected");
          if (this.match.isLocked) {
            btn.classList.add("locked-all");
          } else if (this.match.slotMatches[i]) {
            btn.classList.add("matched-slot");
          }
          btn.textContent = TOOL_BY_MARK[mark]?.symbol ?? "\u2423";
          btn.title = `Slot ${i + 1}: ${TOOL_BY_MARK[mark]?.label ?? ""} (Click to cycle)`;
          btn.addEventListener("click", (e) => {
            this.audio.unlockAndStartBgm();
            this.selectedSlot = i;
            this.cycleSlot(i, e.shiftKey ? -1 : 1);
          });
          btn.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.selectedSlot = i;
            this.cycleSlot(i, -1);
          });
          this.proseStrip.appendChild(btn);
        }
      }
      const endSpan = document.createElement("span");
      endSpan.className = "prose-end";
      endSpan.textContent = scene.endingPunctuation;
      this.proseStrip.appendChild(endSpan);
    }
    renderToolRack() {
      const round = this.currentScene.round;
      const activeMark = this.marks[this.selectedSlot];
      this.toolRack.innerHTML = "";
      for (const tool of ALL_TOOLS) {
        const unlocked = tool.unlockRound <= round;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tool-btn";
        btn.disabled = !unlocked;
        if (unlocked && activeMark === tool.mark) {
          btn.classList.add("active");
        }
        btn.title = unlocked ? `${tool.label}: ${tool.description}` : `Unlocks in Scene ${tool.unlockRound}`;
        const sym = document.createElement("span");
        sym.className = "tool-sym";
        sym.textContent = unlocked ? tool.symbol : "\u{1F512}";
        const lbl = document.createElement("span");
        lbl.textContent = unlocked ? tool.label : `Sc.${tool.unlockRound}`;
        const key = document.createElement("span");
        key.className = "tool-key";
        key.textContent = tool.hotkey;
        btn.appendChild(sym);
        btn.appendChild(lbl);
        if (unlocked) btn.appendChild(key);
        if (unlocked) {
          btn.addEventListener("click", () => {
            this.audio.unlockAndStartBgm();
            this.setSlot(this.selectedSlot, tool.mark);
          });
        }
        this.toolRack.appendChild(btn);
      }
    }
    startAudition() {
      if (this.screen !== "playing") return;
      this.auditioning = true;
      this.playhead = 0;
      this.lastAuditionSeg = -1;
      this.lastAuditionSlot = -1;
      this.auditionDuration = 2.6 + this.currentScene.segments.length * 0.28;
      this.btnAudition.classList.add("audition-active");
      this.btnAudition.textContent = "\u25A0 Playing";
    }
    stopAudition() {
      this.auditioning = false;
      this.playhead = -1;
      this.lastAuditionSeg = -1;
      this.lastAuditionSlot = -1;
      this.btnAudition.classList.remove("audition-active");
      this.btnAudition.textContent = "\u25B6 Audition";
      this.highlightAuditionElements(-1, -1);
    }
    highlightAuditionElements(segIdx, slotIdx) {
      const segs = this.proseStrip.querySelectorAll(".prose-seg");
      segs.forEach((el) => {
        el.classList.toggle("playing", Number(el.dataset.seg) === segIdx);
      });
      const slots = this.proseStrip.querySelectorAll(".punct-slot");
      slots.forEach((el) => {
        el.classList.toggle("playing", Number(el.dataset.slot) === slotIdx);
      });
    }
    getSentenceLengthAt(segIdx) {
      let start = segIdx;
      while (start > 0 && this.marks[start - 1] !== ".") {
        start--;
      }
      let end = segIdx;
      while (end < this.marks.length && this.marks[end] !== ".") {
        end++;
      }
      return end - start + 1;
    }
    stepAudition(dt) {
      if (!this.auditioning) return;
      this.playhead += dt / this.auditionDuration;
      if (this.playhead >= 1) {
        this.stopAudition();
        return;
      }
      const bounds = this.playerWave.segmentBounds;
      let activeSeg = 0;
      for (let i = 0; i < bounds.length; i++) {
        if (this.playhead >= bounds[i].start && this.playhead <= bounds[i].end + 1e-4) {
          activeSeg = i;
          break;
        }
      }
      if (activeSeg !== this.lastAuditionSeg) {
        this.lastAuditionSeg = activeSeg;
        const sentLen = this.getSentenceLengthAt(activeSeg);
        const localMismatch = activeSeg < this.match.slotMatches.length && !this.match.slotMatches[activeSeg] || activeSeg > 0 && !this.match.slotMatches[activeSeg - 1];
        this.audio.playClauseTone(activeSeg, sentLen, this.currentScene.genre, !this.match.isLocked && localMismatch);
        this.highlightAuditionElements(activeSeg, this.lastAuditionSlot);
      }
      const slotPositions = this.playerWave.slotPositions;
      for (let i = 0; i < slotPositions.length; i++) {
        if (this.playhead >= slotPositions[i] && this.lastAuditionSlot < i) {
          this.lastAuditionSlot = i;
          const slotMismatch = !this.match.slotMatches[i];
          this.audio.playPunctuationCue(this.marks[i], slotMismatch);
          if (slotMismatch) {
            this.audio.playMuffledMismatch();
          }
          this.highlightAuditionElements(activeSeg, i);
        }
      }
    }
    pollGamepad() {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads && pads[0];
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => Boolean(pressed[idx] && !this.prevGamepadButtons[idx]);
      if (this.screen === "title" && (justPressed(0) || justPressed(9))) {
        this.startNewSession();
      } else if (this.screen === "clear" && (justPressed(0) || justPressed(9))) {
        this.advanceToNextScene();
      } else if (this.screen === "gameover" && (justPressed(0) || justPressed(9))) {
        this.startNewSession();
      } else if (this.screen === "playing") {
        if (justPressed(14)) {
          this.selectedSlot = (this.selectedSlot - 1 + this.marks.length) % this.marks.length;
          this.audio.playUiClick(760);
          this.renderProseStrip();
        } else if (justPressed(15)) {
          this.selectedSlot = (this.selectedSlot + 1) % this.marks.length;
          this.audio.playUiClick(840);
          this.renderProseStrip();
        } else if (justPressed(0)) {
          if (this.match.isLocked) this.openClearModal();
          else this.cycleSlot(this.selectedSlot, 1);
        } else if (justPressed(1)) {
          this.cycleSlot(this.selectedSlot, -1);
        } else if (justPressed(2) || justPressed(3)) {
          this.startAudition();
        }
      }
      this.prevGamepadButtons = pressed;
    }
    step(dt) {
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.pollGamepad();
      this.stepAudition(clampedDt);
      const renderInput = {
        screen: this.screen,
        genre: this.currentScene.genre,
        targetWave: this.targetWave,
        playerWave: this.playerWave,
        match: this.match,
        marks: this.marks,
        selectedSlot: this.selectedSlot,
        playhead: this.playhead
      };
      this.renderer.update(clampedDt, renderInput);
      this.renderer.render(renderInput);
    }
    loop = (ts) => {
      const dt = (ts - this.lastTs) / 1e3;
      this.lastTs = ts;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    getStateSnapshot() {
      const scene = this.currentScene;
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        lives: 3,
        round: scene.round,
        totalRounds: SCENES.length,
        sceneTitle: scene.title,
        genre: scene.genre,
        matchPercent: this.match.matchPercent,
        isLocked: this.match.isLocked,
        selectedSlot: this.selectedSlot,
        marks: [...this.marks],
        unlockedTools: getUnlockedTools(scene.round),
        auditioning: this.auditioning,
        muted: this.audio.isMuted(),
        player: {
          selectedSlot: this.selectedSlot,
          edits: this.editsInScene,
          matchPercent: this.match.matchPercent
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
          self.lastTs = performance.now();
        },
        setSlot(index, mark) {
          self.setSlot(index, mark);
        },
        solveScene() {
          const target = self.currentScene.targetMarks;
          target.forEach((m, i) => self.setSlot(i, m));
        },
        startAudition() {
          self.startAudition();
        }
      };
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new ProsePulseGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvc2NlbmVzLnRzIiwgIi4uL3NyYy93YXZlZm9ybS50cyIsICIuLi9zcmMvb3NjaWxsb3Njb3BlLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IFB1bmN0dWF0aW9uTWFyaywgU2NlbmVHZW5yZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgU291bmRzdGFnZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbUxvYWRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncHJvc2VfcHVsc2Vfc3R1ZGlvX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMjUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmVzID0gYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vc291bmRzdGFnZV9iZ20ubXAzJyxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSByZXMubG9hZGVkLmluY2x1ZGVzKCdiZ20nKTtcbiAgICAgIGlmICh0aGlzLmJnbUxvYWRlZCAmJiB0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRCdXMoKTogeyBjdHg6IEF1ZGlvQ29udGV4dDsgb3V0OiBHYWluTm9kZSB9IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMubWFuYWdlci5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWFuYWdlci5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMubWFuYWdlci5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB2b2lkIGN0eC5yZXN1bWUoKTtcbiAgICB9XG4gICAgcmV0dXJuIHsgY3R4LCBvdXQgfTtcbiAgfVxuXG4gIC8qKiBDcmlzcCBzdHVkaW8gY29uc29sZSB0YWN0aWxlIGNsaWNrICovXG4gIHB1YmxpYyBwbGF5VWlDbGljayhwaXRjaCA9IDkyMCk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShwaXRjaCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUocGl0Y2ggKiAwLjQ1LCBub3cgKyAwLjAzNSk7XG5cbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xNCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNCk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA0NSk7XG4gIH1cblxuICAvKipcbiAgICogQnJpZWYgbXVmZmxlZCBsb3ctcGFzcyBmaWx0ZXJlZCBjdWUgcGxheWVkIHdoZW4gYW4gZWRpdGVkIHdhdmVmb3JtXG4gICAqIGRpdmVyZ2VzL21pc21hdGNoZXMgdGhlIGRpcmVjdG9yJ3MgdGFyZ2V0IGN1cnZlLlxuICAgKi9cbiAgcHVibGljIHBsYXlNdWZmbGVkTWlzbWF0Y2goKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMjAsIG5vdyk7XG4gICAgZmlsdGVyLlEuc2V0VmFsdWVBdFRpbWUoMi41LCBub3cpO1xuXG4gICAgY29uc3Qgb3NjMSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3Qgb3NjMiA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICBvc2MxLnR5cGUgPSAnc2F3dG9vdGgnO1xuICAgIG9zYzIudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjMS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTY1LCBub3cpO1xuICAgIG9zYzEuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTI4LCBub3cgKyAwLjE2KTtcbiAgICBvc2MyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNTcsIG5vdyk7XG4gICAgb3NjMi5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxMjEsIG5vdyArIDAuMTYpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE4LCBub3cgKyAwLjAyKTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xOSk7XG5cbiAgICBvc2MxLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBvc2MyLmNvbm5lY3QoZmlsdGVyKTtcbiAgICBmaWx0ZXIuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcblxuICAgIG9zYzEuc3RhcnQobm93KTtcbiAgICBvc2MyLnN0YXJ0KG5vdyk7XG4gICAgb3NjMS5zdG9wKG5vdyArIDAuMik7XG4gICAgb3NjMi5zdG9wKG5vdyArIDAuMik7XG4gIH1cblxuICAvKipcbiAgICogQ3Jpc3AgbWVjaGFuaWNhbCBzdHVkaW8gbG9jayBjbGljayArIHNhdGlzZnlpbmcgaGFybW9uaWMgY2hpbWUgd2hlblxuICAgKiBkYXNoZWQgbGluZXMgc25hcCBpbnRvIGEgc29saWQgbmVvbiBncmVlbiBsb2NrLlxuICAgKi9cbiAgcHVibGljIHBsYXlMb2NrSW4oKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyAxLiBDcmlzcCBtZWNoYW5pY2FsIHJlbGF5IGNsaWNrIChmaWx0ZXJlZCBub2lzZSB0cmFuc2llbnQgKyBoaWdoIHBpbmcpXG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjAzKTtcbiAgICBjb25zdCBub2lzZUJ1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgYnVmZmVyU2l6ZSwgY3R4LnNhbXBsZVJhdGUpO1xuICAgIGNvbnN0IGRhdGEgPSBub2lzZUJ1Zi5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogTWF0aC5leHAoLWkgLyAoYnVmZmVyU2l6ZSAqIDAuMjIpKTtcbiAgICB9XG4gICAgY29uc3Qgbm9pc2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgbm9pc2UuYnVmZmVyID0gbm9pc2VCdWY7XG4gICAgY29uc3QgaHAgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgaHAudHlwZSA9ICdoaWdocGFzcyc7XG4gICAgaHAuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE4MDAsIG5vdyk7XG4gICAgY29uc3QgY2xpY2tHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBjbGlja0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjM4LCBub3cpO1xuICAgIGNsaWNrR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDMpO1xuICAgIG5vaXNlLmNvbm5lY3QoaHApO1xuICAgIGhwLmNvbm5lY3QoY2xpY2tHYWluKTtcbiAgICBjbGlja0dhaW4uY29ubmVjdChvdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG5cbiAgICBjb25zdCBzbmFwT3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBzbmFwR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgc25hcE9zYy50eXBlID0gJ3NpbmUnO1xuICAgIHNuYXBPc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MDAsIG5vdyk7XG4gICAgc25hcE9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg5ODAsIG5vdyArIDAuMDI4KTtcbiAgICBzbmFwR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMjQsIG5vdyk7XG4gICAgc25hcEdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjAzNSk7XG4gICAgc25hcE9zYy5jb25uZWN0KHNuYXBHYWluKTtcbiAgICBzbmFwR2Fpbi5jb25uZWN0KG91dCk7XG4gICAgc25hcE9zYy5zdGFydChub3cpO1xuICAgIHNuYXBPc2Muc3RvcChub3cgKyAwLjA0KTtcblxuICAgIC8vIDIuIFdhcm0gbmVvbiBzdHVkaW8gbWFqb3ItOXRoIGhhcm1vbmljIGxvY2sgY2hvcmRcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUsIDY1OS4yNSwgNzgzLjk5LCA5ODcuNzcsIDExNzQuNjZdOyAvLyBDNSwgRTUsIEc1LCBCNSwgRDZcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gbm93ICsgMC4wMzUgKyBpZHggKiAwLjA0MjtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gaWR4IDwgMiA/ICd0cmlhbmdsZScgOiAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHN0YXJ0KTtcblxuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSwgc3RhcnQgKyAwLjAxOCk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDgsIHN0YXJ0ICsgMC42NSk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGcpO1xuICAgICAgZy5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAwLjY4KTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKiBCcmlnaHQgYXNjZW5kaW5nIGNoaW1lIHdoZW4gYSBuZXcgcHVuY3R1YXRpb24gdG9vbCB1bmxvY2tzIGJldHdlZW4gcm91bmRzICovXG4gIHB1YmxpYyBwbGF5VW5sb2NrQ2hpbWUoKTogdm9pZCB7XG4gICAgY29uc3QgYnVzID0gdGhpcy5nZXRCdXMoKTtcbiAgICBpZiAoIWJ1cykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGJ1cztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBub3RlcyA9IFs0NDAsIDU1NC4zNywgNjU5LjI1LCA4ODBdO1xuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wNjU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG4gICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIHQpO1xuICAgICAgZy5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTMsIHQgKyAwLjAxNSk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMzUpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydCh0KTtcbiAgICAgIG9zYy5zdG9wKHQgKyAwLjM4KTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKlxuICAgKiBTeW50aGVzaXplcyBhIGR5bmFtaWMgcHJvc2UgY2xhdXNlIHRvbmUgYXMgdGhlIHBsYXloZWFkIHN3ZWVwcyBhY3Jvc3MgYSBzZWdtZW50LlxuICAgKiBMb25nIGZsb3dpbmcgY2xhdXNlcyBzb3VuZCB3YXJtICYgc3VzdGFpbmVkOyBzaG9ydCBmcmFnbWVudHMgc291bmQgcHVuY2h5ICYgc3RhY2NhdG8uXG4gICAqL1xuICBwdWJsaWMgcGxheUNsYXVzZVRvbmUoXG4gICAgc2VnSWR4OiBudW1iZXIsXG4gICAgc2VudGVuY2VMZW46IG51bWJlcixcbiAgICBnZW5yZTogU2NlbmVHZW5yZSxcbiAgICBtdWZmbGVkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGJ1cyA9IHRoaXMuZ2V0QnVzKCk7XG4gICAgaWYgKCFidXMpIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBidXM7XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3QgbWVtb2lyU2NhbGUgPSBbMjYxLjYzLCAyOTMuNjYsIDMyOS42MywgMzkyLjAsIDQ0MC4wLCA1MjMuMjVdO1xuICAgIGNvbnN0IHRocmlsbGVyU2NhbGUgPSBbMjIwLjAsIDIzMy4wOCwgMjYxLjYzLCAyOTMuNjYsIDMyOS42MywgMzQ5LjIzXTtcbiAgICBjb25zdCBzY2FsZSA9IGdlbnJlID09PSAnbWVtb2lyJyA/IG1lbW9pclNjYWxlIDogdGhyaWxsZXJTY2FsZTtcbiAgICBjb25zdCBmcmVxID0gc2NhbGVbc2VnSWR4ICUgc2NhbGUubGVuZ3RoXTtcblxuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKG11ZmZsZWQgPyAzNjAgOiBzZW50ZW5jZUxlbiA+PSAzID8gMTM1MCA6IDI4MDAsIG5vdyk7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuXG4gICAgaWYgKHNlbnRlbmNlTGVuID49IDMpIHtcbiAgICAgIC8vIExvbmcgZmxvd2luZyB3YXJtIHRvbmVcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTEsIG5vdyArIDAuMDYpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuNDIpO1xuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuNDUpO1xuICAgIH0gZWxzZSBpZiAoc2VudGVuY2VMZW4gPT09IDIpIHtcbiAgICAgIC8vIFBvaXNlZCBtaWQgdG9uZVxuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTIsIG5vdyArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjQpO1xuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMjYpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBQdW5jaHkgc3RhY2NhdG8gdGhyaWxsZXIgaGl0XG4gICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEgKiAxLjI1LCBub3cpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKGZyZXEgKiAwLjkyLCBub3cgKyAwLjA5KTtcbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE1LCBub3cpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTEpO1xuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMTIpO1xuICAgIH1cbiAgfVxuXG4gIC8qKlxuICAgKiBTeW50aGVzaXplcyBhIHJoZXRvcmljYWwgcHVuY3R1YXRpb24gYXVkaW8gc2lnbmF0dXJlIG9uIGVkaXQgb3IgZHVyaW5nIHBsYXloZWFkIHN3ZWVwLlxuICAgKi9cbiAgcHVibGljIHBsYXlQdW5jdHVhdGlvbkN1ZShtYXJrOiBQdW5jdHVhdGlvbk1hcmssIG11ZmZsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBidXMgPSB0aGlzLmdldEJ1cygpO1xuICAgIGlmICghYnVzKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYnVzO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBmaWx0ZXIudHlwZSA9ICdsb3dwYXNzJztcbiAgICBmaWx0ZXIuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKG11ZmZsZWQgPyAzNDAgOiA0MjAwLCBub3cpO1xuICAgIGZpbHRlci5jb25uZWN0KG91dCk7XG5cbiAgICBpZiAobWFyayA9PT0gJy4nKSB7XG4gICAgICAvLyBDcmlzcCBzdGFjY2F0byB3b29kYmxvY2sgLyBzdG9wIHB1bHNlXG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDY4MCwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgxOTAsIG5vdyArIDAuMDU1KTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjIsIG5vdyk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNjUpO1xuICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICBnLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIG9zYy5zdGFydChub3cpO1xuICAgICAgb3NjLnN0b3Aobm93ICsgMC4wNyk7XG4gICAgfSBlbHNlIGlmIChtYXJrID09PSAnLCcpIHtcbiAgICAgIC8vIFNvZnQgcmVmbGVjdGl2ZSBicmVhdGggY2hpbWVcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0NDAsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDQ5My44OCwgbm93ICsgMC4xNCk7XG4gICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wOSwgbm93ICsgMC4wMyk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xOCk7XG4gICAgICBvc2MuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjIpO1xuICAgIH0gZWxzZSBpZiAobWFyayA9PT0gJ1x1MjAxNCcpIHtcbiAgICAgIC8vIFNoYXJwIGRyYW1hdGljIGVtLWRhc2ggc3VzcGVuc2Ugc3dlbGwgKyBkcm9wXG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZyA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzYXd0b290aCc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MCwgbm93KTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg1MjAsIG5vdyArIDAuMDcpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExMCwgbm93ICsgMC4yMik7XG4gICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgbm93ICsgMC4wNSk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4yNCk7XG4gICAgICBvc2MuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgICBvc2Muc3RvcChub3cgKyAwLjI1KTtcbiAgICB9IGVsc2UgaWYgKG1hcmsgPT09ICc7Jykge1xuICAgICAgLy8gQmFsYW5jZWQgdHdpbi10b25lIGZpZnRoIGJlbGxcbiAgICAgIFszOTIuMCwgNTg3LjMzXS5mb3JFYWNoKChmKSA9PiB7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCBub3cpO1xuICAgICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgICAgIGcuZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjA4NSwgbm93ICsgMC4wMik7XG4gICAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI4KTtcbiAgICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICAgIGcuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgICAgb3NjLnN0b3Aobm93ICsgMC4zKTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAobWFyayA9PT0gJy4uLicpIHtcbiAgICAgIC8vIEhhdW50aW5nIGxpbmdlcmluZyB0cmFpbGluZyBwaW5nc1xuICAgICAgWzc4NCwgNzQwLCA2NTldLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNzU7XG4gICAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcbiAgICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDcgKiBNYXRoLnBvdygwLjY1LCBpZHgpLCB0KTtcbiAgICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjE0KTtcbiAgICAgICAgb3NjLmNvbm5lY3QoZyk7XG4gICAgICAgIGcuY29ubmVjdChmaWx0ZXIpO1xuICAgICAgICBvc2Muc3RhcnQodCk7XG4gICAgICAgIG9zYy5zdG9wKHQgKyAwLjE1KTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyAnbm9uZScgXHUyMDE0IHNtb290aCBsZWdhdG8gZ2xpZGVcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzMzAsIG5vdyk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDM3MCwgbm93ICsgMC4xMik7XG4gICAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wNywgbm93KTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjE0KTtcbiAgICAgIG9zYy5jb25uZWN0KGcpO1xuICAgICAgZy5jb25uZWN0KGZpbHRlcik7XG4gICAgICBvc2Muc3RhcnQobm93KTtcbiAgICAgIG9zYy5zdG9wKG5vdyArIDAuMTUpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgUHVuY3R1YXRpb25NYXJrLCBTY2VuZURhdGEsIFRvb2xJbmZvIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBBTExfVE9PTFM6IFRvb2xJbmZvW10gPSBbXG4gIHtcbiAgICBtYXJrOiAnbm9uZScsXG4gICAgc3ltYm9sOiAnXHUyNDIzJyxcbiAgICBsYWJlbDogJ0Zsb3cnLFxuICAgIGhvdGtleTogJzEnLFxuICAgIHVubG9ja1JvdW5kOiAxLFxuICAgIGRlc2NyaXB0aW9uOiAnU2VhbWxlc3MgY2xhdXNlIGpvaW4gd2l0aCBubyBwYXVzZVx1MjAxNGV4dGVuZHMgYSBsb25nIGZsb3dpbmcgd2F2ZS4nLFxuICAgIHJoeXRobUVmZmVjdDogJ0NvbnRpbnVvdXMgcm9sbGluZyB3YXZlJyxcbiAgfSxcbiAge1xuICAgIG1hcms6ICcsJyxcbiAgICBzeW1ib2w6ICcsJyxcbiAgICBsYWJlbDogJ0NvbW1hJyxcbiAgICBob3RrZXk6ICcyJyxcbiAgICB1bmxvY2tSb3VuZDogMSxcbiAgICBkZXNjcmlwdGlvbjogJ1NvZnQgcmh5dGhtaWMgYnJlYXRoIHRoYXQgc3VzdGFpbnMgYSBzbW9vdGgsIHJlZmxlY3RpdmUgbWVtb2lyIHN3ZWxsLicsXG4gICAgcmh5dGhtRWZmZWN0OiAnR2VudGxlIGJyZWF0aCwgc21vb3RoIHN3ZWxsJyxcbiAgfSxcbiAge1xuICAgIG1hcms6ICcuJyxcbiAgICBzeW1ib2w6ICcuJyxcbiAgICBsYWJlbDogJ1BlcmlvZCcsXG4gICAgaG90a2V5OiAnMycsXG4gICAgdW5sb2NrUm91bmQ6IDEsXG4gICAgZGVzY3JpcHRpb246ICdGdWxsIHN0b3AgdGhhdCBzaG9ydGVucyBzZW50ZW5jZSBsZW5ndGggaW50byBzaGFycCBzdGFjY2F0byB0aHJpbGxlciBiZWF0cy4nLFxuICAgIHJoeXRobUVmZmVjdDogJ0NyaXNwIHN0YWNjYXRvIHNwaWtlICYgY3V0JyxcbiAgfSxcbiAge1xuICAgIG1hcms6ICdcdTIwMTQnLFxuICAgIHN5bWJvbDogJ1x1MjAxNCcsXG4gICAgbGFiZWw6ICdFbS1EYXNoJyxcbiAgICBob3RrZXk6ICc0JyxcbiAgICB1bmxvY2tSb3VuZDogMixcbiAgICBkZXNjcmlwdGlvbjogJ1N1ZGRlbiByaGV0b3JpY2FsIGludGVycnVwdGlvblx1MjAxNGNyZWF0ZXMgYSBzaGFycCBzdXNwZW5zZSBzdXJnZSBhbmQgY2xpZmYgZHJvcC4nLFxuICAgIHJoeXRobUVmZmVjdDogJ0RyYW1hdGljIGpvbHQgJiBzaGFycCBkcm9wJyxcbiAgfSxcbiAge1xuICAgIG1hcms6ICc7JyxcbiAgICBzeW1ib2w6ICc7JyxcbiAgICBsYWJlbDogJ1NlbWljb2xvbicsXG4gICAgaG90a2V5OiAnNScsXG4gICAgdW5sb2NrUm91bmQ6IDMsXG4gICAgZGVzY3JpcHRpb246ICdCYWxhbmNlZCBwYXJhbGxlbCBicmlkZ2UgbGlua2luZyB0d28gcG9pc2VkIGNsYXVzZXMgaW4gdGF1dCBoYXJtb255LicsXG4gICAgcmh5dGhtRWZmZWN0OiAnVHdpbi1wZWFrIHJlc29uYW50IGJyaWRnZScsXG4gIH0sXG4gIHtcbiAgICBtYXJrOiAnLi4uJyxcbiAgICBzeW1ib2w6ICdcdTIwMjYnLFxuICAgIGxhYmVsOiAnRWxsaXBzaXMnLFxuICAgIGhvdGtleTogJzYnLFxuICAgIHVubG9ja1JvdW5kOiA0LFxuICAgIGRlc2NyaXB0aW9uOiAnTGluZ2VyaW5nIHN1c3BlbnNpb24gdGhhdCBmYWRlcyB0aGUgd2F2ZSBpbnRvIGEgaGF1bnRpbmcsIGhlbGQgaHVzaC4nLFxuICAgIHJoeXRobUVmZmVjdDogJ1RyYWlsaW5nIGZhZGUgJiBodXNoJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUT09MX0JZX01BUks6IFJlY29yZDxQdW5jdHVhdGlvbk1hcmssIFRvb2xJbmZvPiA9IE9iamVjdC5mcm9tRW50cmllcyhcbiAgQUxMX1RPT0xTLm1hcCgodCkgPT4gW3QubWFyaywgdF0pXG4pIGFzIFJlY29yZDxQdW5jdHVhdGlvbk1hcmssIFRvb2xJbmZvPjtcblxuZXhwb3J0IGNvbnN0IFNDRU5FUzogU2NlbmVEYXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ3BvcmNoLXN3aW5nJyxcbiAgICByb3VuZDogMSxcbiAgICBnZW5yZTogJ21lbW9pcicsXG4gICAgdGl0bGU6ICdUaGUgUG9yY2ggU3dpbmcnLFxuICAgIGRpcmVjdG9yTm90ZTogJ0xldCB0aGUgbWVtb3J5IGJyZWF0aGVcdTIwMTRzb2Z0ZW4gdGhlc2UgY2hvcHB5IHN0b3BzIGludG8gb25lIGxvbmcsIGZsb3dpbmcgcmVmbGVjdGl2ZSB3YXZlLicsXG4gICAgbWFzdGVyU3VtbWFyeTogJ0NvbW1hcyB3ZWF2ZSBzZXBhcmF0ZSBjbGF1c2VzIGludG8gYSB3aWRlLCB1bmh1cnJpZWQgbWVtb2lyIGNhZGVuY2UuJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgJ1N1bW1lciByYWluIHRhcHBlZCB0aGUgdGluIHJvb2YnLFxuICAgICAgJ3doaWxlIG15IGdyYW5kZmF0aGVyIGh1bW1lZCBzb2Z0bHknLFxuICAgICAgJ2ZvbGRpbmcgcGFwZXIgYm9hdHMgZnJvbSBvbGQgcmVjZWlwdHMnLFxuICAgICAgJ2FuZCBsZXR0aW5nIHRoZSBhZnRlcm5vb24gZHJpZnQgYXdheScsXG4gICAgXSxcbiAgICBlbmRpbmdQdW5jdHVhdGlvbjogJy4nLFxuICAgIGluaXRpYWxNYXJrczogWycuJywgJy4nLCAnLiddLFxuICAgIHRhcmdldE1hcmtzOiBbJywnLCAnLCcsICcsJ10sXG4gICAgdW5sb2Nrc05leHQ6ICdcdTIwMTQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdoYWxsd2F5LWZvb3RzdGVwcycsXG4gICAgcm91bmQ6IDIsXG4gICAgZ2VucmU6ICd0aHJpbGxlcicsXG4gICAgdGl0bGU6ICdIYWxsd2F5IEZvb3RzdGVwcycsXG4gICAgZGlyZWN0b3JOb3RlOiAnQ3V0IHRoZSB0ZW5zaW9uXHUyMDE0c2xpY2UgdGhpcyBydW4tb24gaW50byBicmVhdGhsZXNzIHN0YWNjYXRvIGZyYWdtZW50cywgdGhlbiBqb2x0IHRoZSByZXZlYWwgd2l0aCBhbiBlbS1kYXNoLicsXG4gICAgbWFzdGVyU3VtbWFyeTogJ1Nob3J0IHN0YWNjYXRvIGZyYWdtZW50cyBhY2NlbGVyYXRlIHVyZ2VuY3ksIGFuZCB0aGUgZW0tZGFzaCBzbmFwcyB0aGUgZmluYWwgdHdpc3QgaW50byBmb2N1cy4nLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICAnVGhlIGRvb3Jrbm9iIHR1cm5lZCcsXG4gICAgICAnbm8gZm9vdHN0ZXBzJyxcbiAgICAgICdqdXN0IGEgY29sZCBkcmFmdCcsXG4gICAgICAnc29tZW9uZSB3YXMgYWxyZWFkeSBpbnNpZGUnLFxuICAgIF0sXG4gICAgZW5kaW5nUHVuY3R1YXRpb246ICcuJyxcbiAgICBpbml0aWFsTWFya3M6IFsnLCcsICcsJywgJywnXSxcbiAgICB0YXJnZXRNYXJrczogWycuJywgJy4nLCAnXHUyMDE0J10sXG4gICAgdW5sb2Nrc05leHQ6ICc7JyxcbiAgfSxcbiAge1xuICAgIGlkOiAndHdvLXNpZGVzLXJpdmVyJyxcbiAgICByb3VuZDogMyxcbiAgICBnZW5yZTogJ21lbW9pcicsXG4gICAgdGl0bGU6ICdUd28gU2lkZXMgb2YgdGhlIFJpdmVyJyxcbiAgICBkaXJlY3Rvck5vdGU6ICdCYWxhbmNlIHRoZSBvcGVuaW5nIGNvbnRyYXN0IHdpdGggYSBzZW1pY29sb24sIGdsaWRlIHNtb290aGx5IHRocm91Z2ggdGhlIG1pZGRsZSwgYW5kIGxhbmQgdGhlIHR1cm4gd2l0aCBhbiBlbS1kYXNoLicsXG4gICAgbWFzdGVyU3VtbWFyeTogJ0Egc2VtaWNvbG9uIGJhbGFuY2VzIHBhcmFsbGVsIG1lbW9yaWVzLCBhbiBvcGVuIGZsb3cgZ2xpZGVzIGZvcndhcmQsIGFuZCB0aGUgZW0tZGFzaCBkZWxpdmVycyBxdWlldCB3ZWlnaHQuJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgJ1NoZSBwYWNrZWQgZm9yIHRoZSBjaXR5JyxcbiAgICAgICdJIHN0YXllZCBieSB0aGUgZG9ja3MnLFxuICAgICAgJ3dhdGNoaW5nIHRoZSBmZXJyeSBsaWdodHMgZmFkZScsXG4gICAgICAndW50aWwgdGhlIHdhdGVyIHN3YWxsb3dlZCB0aGVtJyxcbiAgICAgICdub3RoaW5nIGZlbHQgdGhlIHNhbWUgYWdhaW4nLFxuICAgIF0sXG4gICAgZW5kaW5nUHVuY3R1YXRpb246ICcuJyxcbiAgICBpbml0aWFsTWFya3M6IFsnLicsICcuJywgJy4nLCAnLiddLFxuICAgIHRhcmdldE1hcmtzOiBbJzsnLCAnLCcsICdub25lJywgJ1x1MjAxNCddLFxuICAgIGtlZXBDYXBpdGFsaXplZDogWzFdLFxuICAgIHVubG9ja3NOZXh0OiAnLi4uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2lnbmFsLXRvd2VyJyxcbiAgICByb3VuZDogNCxcbiAgICBnZW5yZTogJ3RocmlsbGVyJyxcbiAgICB0aXRsZTogJ1RoZSBTaWduYWwgVG93ZXInLFxuICAgIGRpcmVjdG9yTm90ZTogJ1N1c3BlbmQgdGhlIG9wZW5pbmcgaHVzaCB3aXRoIGFuIGVsbGlwc2lzLCBmaXJlIHR3byByYXpvci1zaGFycCBmcmFnbWVudHMsIGFuZCBzbGFtIHRoZSByZXZlYWwgb24gYW4gZW0tZGFzaC4nLFxuICAgIG1hc3RlclN1bW1hcnk6ICdUaGUgZWxsaXBzaXMgc3RyZXRjaGVzIGRyZWFkIGJlZm9yZSByYXBpZCBzdGFjY2F0byBoaXRzIGFuZCBhbiBlbS1kYXNoIHR3aXN0IHNoYXR0ZXIgdGhlIHNpbGVuY2UuJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgJ1RoZSByYWRpbyBoaXNzZWQnLFxuICAgICAgJ2Egdm9pY2Ugd2hpc3BlcmVkIG15IG5hbWUnLFxuICAgICAgJ3dyb25nIGZyZXF1ZW5jeScsXG4gICAgICAnbG9ja2VkIGJ1bmtlcicsXG4gICAgICAndGhlIGJyb2FkY2FzdCBjYW1lIGZyb20gdXBzdGFpcnMnLFxuICAgIF0sXG4gICAgZW5kaW5nUHVuY3R1YXRpb246ICcuJyxcbiAgICBpbml0aWFsTWFya3M6IFsnLCcsICcsJywgJywnLCAnLCddLFxuICAgIHRhcmdldE1hcmtzOiBbJy4uLicsICcuJywgJy4nLCAnXHUyMDE0J10sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xhc3QtdGFwZScsXG4gICAgcm91bmQ6IDUsXG4gICAgZ2VucmU6ICd0aHJpbGxlcicsXG4gICAgdGl0bGU6ICdUaGUgTGFzdCBUYXBlJyxcbiAgICBkaXJlY3Rvck5vdGU6ICdNYXN0ZXIgbWl4OiBvcGVuIHdpdGggYSBzb2Z0IGNvbW1hLCBwb2lzZSB0aGUgdHVybmluZyBwb2ludCBvbiBhIHNlbWljb2xvbiwgdHJhaWwgb2ZmIHdpdGggYW4gZWxsaXBzaXMsIHRoZW4gc25hcCBhIGJlYXQgYW5kIGVtLWRhc2guJyxcbiAgICBtYXN0ZXJTdW1tYXJ5OiAnQmxlbmRpbmcgZmxvd2luZyByZWZsZWN0aW9uLCBwYXJhbGxlbCB0ZW5zaW9uLCBsaW5nZXJpbmcgaHVzaCwgYW5kIHN0YWNjYXRvIHNob2NrIGNyZWF0ZXMgY2luZW1hLWdyYWRlIHByb3NlIHBhY2luZy4nLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICAnWWVhcnMgbGF0ZXIgSSBmb3VuZCB0aGUgcmVlbCcsXG4gICAgICAnZHVzdHkgYW5kIHVubGFiZWxsZWQnLFxuICAgICAgJ215IGhhbmRzIHNob29rJyxcbiAgICAgICd0aGUgdGFwZSBiZWdhbiB0byBzcGluJyxcbiAgICAgICdjbGljaycsXG4gICAgICAnbXkgb3duIHZvaWNlIGFuc3dlcmVkIGJhY2snLFxuICAgIF0sXG4gICAgZW5kaW5nUHVuY3R1YXRpb246ICcuJyxcbiAgICBpbml0aWFsTWFya3M6IFsnLicsICcuJywgJywnLCAnLicsICcsJ10sXG4gICAgdGFyZ2V0TWFya3M6IFsnLCcsICc7JywgJy4uLicsICcuJywgJ1x1MjAxNCddLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFVubG9ja2VkVG9vbHMocm91bmQ6IG51bWJlcik6IFB1bmN0dWF0aW9uTWFya1tdIHtcbiAgcmV0dXJuIEFMTF9UT09MUy5maWx0ZXIoKHQpID0+IHQudW5sb2NrUm91bmQgPD0gcm91bmQpLm1hcCgodCkgPT4gdC5tYXJrKTtcbn1cblxuLyoqXG4gKiBGb3JtYXRzIGEgc2VnbWVudCdzIGxlYWRpbmcgY2FwaXRhbGl6YXRpb24gZHluYW1pY2FsbHkgYmFzZWQgb24gdGhlIHByZWNlZGluZyBwdW5jdHVhdGlvbiBtYXJrLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U2VnbWVudFRleHQoXG4gIHNjZW5lOiBTY2VuZURhdGEsXG4gIHNlZ21lbnRJbmRleDogbnVtYmVyLFxuICBtYXJrczogUHVuY3R1YXRpb25NYXJrW11cbik6IHN0cmluZyB7XG4gIGNvbnN0IHJhdyA9IHNjZW5lLnNlZ21lbnRzW3NlZ21lbnRJbmRleF07XG4gIGlmICghcmF3KSByZXR1cm4gJyc7XG4gIGlmIChzZWdtZW50SW5kZXggPT09IDApIHJldHVybiByYXc7XG4gIGlmIChzY2VuZS5rZWVwQ2FwaXRhbGl6ZWQ/LmluY2x1ZGVzKHNlZ21lbnRJbmRleCkpIHJldHVybiByYXc7XG5cbiAgY29uc3QgcHJldk1hcmsgPSBtYXJrc1tzZWdtZW50SW5kZXggLSAxXTtcbiAgY29uc3Qgc2hvdWxkQ2FwID0gcHJldk1hcmsgPT09ICcuJztcbiAgaWYgKHNob3VsZENhcCkge1xuICAgIHJldHVybiByYXcuY2hhckF0KDApLnRvVXBwZXJDYXNlKCkgKyByYXcuc2xpY2UoMSk7XG4gIH1cbiAgcmV0dXJuIHJhdy5jaGFyQXQoMCkudG9Mb3dlckNhc2UoKSArIHJhdy5zbGljZSgxKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IE1hdGNoQW5hbHlzaXMsIFB1bmN0dWF0aW9uTWFyaywgV2F2ZWZvcm1EYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBXQVZFRk9STV9TQU1QTEVTID0gMzYwO1xuXG4vKipcbiAqIERldGVybWluaXN0aWNhbGx5IHN5bnRoZXNpemVzIGEgY29udGludW91cyAyRCBvc2NpbGxvc2NvcGUgd2F2ZWZvcm0gZnJvbSBwcm9zZVxuICogc2VnbWVudHMgYW5kIHB1bmN0dWF0aW9uIG1hcmtzLlxuICpcbiAqIFJoZXRvcmljYWwgcGFjaW5nIHBoeXNpY3M6XG4gKiAtIExvbmcgZmxvd2luZyBzZW50ZW5jZXMgKCdub25lJywgJywnKSBwcm9kdWNlIHdpZGUsIGxvdy1mcmVxdWVuY3kgcm9sbGluZyBzd2VsbHMuXG4gKiAtIFNob3J0IHNlbnRlbmNlcyAvIGZyYWdtZW50cyAoJy4nKSBwcm9kdWNlIHRpZ2h0LCBoaWdoLWZyZXF1ZW5jeSBzdGFjY2F0byBidXJzdHNcbiAqICAgd2l0aCBjcmlzcCBzaWxlbnQgdHJvdWdocyBhdCB0aGUgcGVyaW9kIGJvdW5kYXJ5LlxuICogLSBFbS1kYXNoZXMgKCdcdTIwMTQnKSBwcm9kdWNlIGEgZHJhbWF0aWMgdXB3YXJkIHN1cmdlIGFuZCBzdWRkZW4gdmVydGljYWwgY2xpZmYgZHJvcC5cbiAqIC0gU2VtaWNvbG9ucyAoJzsnKSBwcm9kdWNlIGEgYmFsYW5jZWQgdHdpbi1wZWFrIGhhcm1vbmljIGJyaWRnZS5cbiAqIC0gRWxsaXBzZXMgKCcuLi4nKSBwcm9kdWNlIGEgdGFwZXJpbmcsIGxpbmdlcmluZyBodXNoIGJlZm9yZSB0aGUgbmV4dCBjbGF1c2UuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzeW50aGVzaXplV2F2ZWZvcm0oXG4gIHNlZ21lbnRzOiBzdHJpbmdbXSxcbiAgbWFya3M6IFB1bmN0dWF0aW9uTWFya1tdLFxuICBzYW1wbGVDb3VudDogbnVtYmVyID0gV0FWRUZPUk1fU0FNUExFU1xuKTogV2F2ZWZvcm1EYXRhIHtcbiAgLy8gQ29tcHV0ZSBub3JtYWxpemVkIHNlZ21lbnQgYm91bmRzIHByb3BvcnRpb25hbCB0byB3b3JkL2NoYXJhY3RlciB3ZWlnaHRcbiAgY29uc3Qgd2VpZ2h0cyA9IHNlZ21lbnRzLm1hcCgocykgPT4gTWF0aC5tYXgoNSwgcy5sZW5ndGggKiAwLjY1ICsgcy5zcGxpdCgvXFxzKy8pLmxlbmd0aCAqIDMuNSkpO1xuICBjb25zdCB0b3RhbFdlaWdodCA9IHdlaWdodHMucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCk7XG5cbiAgY29uc3Qgc2VnbWVudEJvdW5kczogQXJyYXk8eyBzdGFydDogbnVtYmVyOyBlbmQ6IG51bWJlciB9PiA9IFtdO1xuICBjb25zdCBzbG90UG9zaXRpb25zOiBudW1iZXJbXSA9IFtdO1xuICBsZXQgY3Vyc29yID0gMDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWdtZW50cy5sZW5ndGg7IGkrKykge1xuICAgIGNvbnN0IHNwYW4gPSB3ZWlnaHRzW2ldIC8gdG90YWxXZWlnaHQ7XG4gICAgY29uc3Qgc3RhcnQgPSBjdXJzb3I7XG4gICAgY29uc3QgZW5kID0gaSA9PT0gc2VnbWVudHMubGVuZ3RoIC0gMSA/IDEgOiBjdXJzb3IgKyBzcGFuO1xuICAgIHNlZ21lbnRCb3VuZHMucHVzaCh7IHN0YXJ0LCBlbmQgfSk7XG4gICAgaWYgKGkgPCBzZWdtZW50cy5sZW5ndGggLSAxKSB7XG4gICAgICBzbG90UG9zaXRpb25zLnB1c2goZW5kKTtcbiAgICB9XG4gICAgY3Vyc29yID0gZW5kO1xuICB9XG5cbiAgLy8gR3JvdXAgc2VnbWVudHMgaW50byBzZW50ZW5jZXMgKGJyb2tlbiBieSAnLicgb3IgJ1x1MjAxNCcpIHRvIGNvbXB1dGUgbG9jYWwgcGFjaW5nIGRlbnNpdHlcbiAgY29uc3Qgc2VudGVuY2VMZW5ndGhCeVNlZzogbnVtYmVyW10gPSBuZXcgQXJyYXkoc2VnbWVudHMubGVuZ3RoKS5maWxsKDEpO1xuICBsZXQgcnVuU3RhcnQgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ21lbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgY29uc3QgaXNIYXJkQnJlYWsgPSBpID09PSBzZWdtZW50cy5sZW5ndGggLSAxIHx8IG1hcmtzW2ldID09PSAnLic7XG4gICAgaWYgKGlzSGFyZEJyZWFrKSB7XG4gICAgICBjb25zdCBsZW4gPSBpIC0gcnVuU3RhcnQgKyAxO1xuICAgICAgZm9yIChsZXQgaiA9IHJ1blN0YXJ0OyBqIDw9IGk7IGorKykge1xuICAgICAgICBzZW50ZW5jZUxlbmd0aEJ5U2VnW2pdID0gbGVuO1xuICAgICAgfVxuICAgICAgcnVuU3RhcnQgPSBpICsgMTtcbiAgICB9XG4gIH1cblxuICBjb25zdCBzYW1wbGVzID0gbmV3IEZsb2F0MzJBcnJheShzYW1wbGVDb3VudCk7XG5cbiAgZm9yIChsZXQgcyA9IDA7IHMgPCBzYW1wbGVDb3VudDsgcysrKSB7XG4gICAgY29uc3QgdCA9IHMgLyAoc2FtcGxlQ291bnQgLSAxKTtcblxuICAgIC8vIEZpbmQgYWN0aXZlIHNlZ21lbnRcbiAgICBsZXQgc2VnSWR4ID0gc2VnbWVudHMubGVuZ3RoIC0gMTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZ21lbnRCb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmICh0IDw9IHNlZ21lbnRCb3VuZHNbaV0uZW5kICsgMWUtNikge1xuICAgICAgICBzZWdJZHggPSBpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBib3VuZCA9IHNlZ21lbnRCb3VuZHNbc2VnSWR4XTtcbiAgICBjb25zdCBsb2NhbFUgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAodCAtIGJvdW5kLnN0YXJ0KSAvIE1hdGgubWF4KDAuMDAxLCBib3VuZC5lbmQgLSBib3VuZC5zdGFydCkpKTtcbiAgICBjb25zdCBzZW50TGVuID0gc2VudGVuY2VMZW5ndGhCeVNlZ1tzZWdJZHhdO1xuICAgIGNvbnN0IHByZXZNYXJrOiBQdW5jdHVhdGlvbk1hcmsgfCBudWxsID0gc2VnSWR4ID4gMCA/IG1hcmtzW3NlZ0lkeCAtIDFdIDogbnVsbDtcbiAgICBjb25zdCBuZXh0TWFyazogUHVuY3R1YXRpb25NYXJrIHwgbnVsbCA9IHNlZ0lkeCA8IG1hcmtzLmxlbmd0aCA/IG1hcmtzW3NlZ0lkeF0gOiBudWxsO1xuXG4gICAgLy8gQmFzZSB3YXZlIGNoYXJhY3RlciBmcm9tIHNlbnRlbmNlIGxlbmd0aDpcbiAgICAvLyBzZW50TGVuID49IDMgPT4gY2FsbSBmbG93aW5nIHdpZGUgc2luZSBzd2VsbFxuICAgIC8vIHNlbnRMZW4gPT09IDEgPT4gcmFwaWQgcHVuY2h5IHN0YWNjYXRvIHB1bHNlXG4gICAgbGV0IHZhbCA9IDA7XG5cbiAgICBpZiAoc2VudExlbiA+PSAzKSB7XG4gICAgICAvLyBMb25nIGZsb3dpbmcgbWVtb2lyIHdhdmU6IGdlbnRsZSBsb3ctZnJlcXVlbmN5IHN3ZWxsXG4gICAgICBjb25zdCBnbG9iYWxQaGFzZSA9IHQgKiBNYXRoLlBJICogKDMuMiArIHNlZ21lbnRzLmxlbmd0aCAqIDAuMzUpO1xuICAgICAgdmFsID0gTWF0aC5zaW4oZ2xvYmFsUGhhc2UpICogMC40NCArIE1hdGguc2luKGdsb2JhbFBoYXNlICogMC41ICsgMC43KSAqIDAuMTY7XG4gICAgfSBlbHNlIGlmIChzZW50TGVuID09PSAyKSB7XG4gICAgICAvLyBNZWRpdW0gcG9pc2VkIGNhZGVuY2VcbiAgICAgIGNvbnN0IHBoYXNlID0gbG9jYWxVICogTWF0aC5QSSAqIDIuNSArIHNlZ0lkeCAqIDEuMTtcbiAgICAgIHZhbCA9IE1hdGguc2luKHBoYXNlKSAqIDAuNTIgKyBNYXRoLnNpbihwaGFzZSAqIDIpICogMC4xNDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU2hvcnQgcHVuY2h5IHN0YWNjYXRvIGJlYXQgKHRocmlsbGVyIGZyYWdtZW50KVxuICAgICAgY29uc3QgZW52ID0gTWF0aC5zaW4obG9jYWxVICogTWF0aC5QSSk7XG4gICAgICBjb25zdCBzaGFycEVudiA9IE1hdGgucG93KE1hdGgubWF4KDAsIGVudiksIDAuNTUpO1xuICAgICAgY29uc3QgY2FycmllciA9IE1hdGguc2luKGxvY2FsVSAqIE1hdGguUEkgKiA2LjApICogMC43MiArIE1hdGguc2luKGxvY2FsVSAqIE1hdGguUEkgKiAxMi4wKSAqIDAuMjI7XG4gICAgICB2YWwgPSBjYXJyaWVyICogc2hhcnBFbnYgKiAwLjg4O1xuICAgIH1cblxuICAgIC8vIEFwcGx5IHB1bmN0dWF0aW9uLXNwZWNpZmljIHNoYXBpbmcgbmVhciB0aGUgcmlnaHQgYm91bmRhcnkgKG5leHRNYXJrKVxuICAgIGlmIChuZXh0TWFyayAhPT0gbnVsbCkge1xuICAgICAgY29uc3QgZGlzdFRvUmlnaHQgPSAxIC0gbG9jYWxVO1xuICAgICAgaWYgKG5leHRNYXJrID09PSAnLicpIHtcbiAgICAgICAgLy8gSGFyZCBzdGFjY2F0byBjdXQgJiBkcm9wIHRvIHNpbGVuY2UgYXQgdGhlIHBlcmlvZFxuICAgICAgICBpZiAoZGlzdFRvUmlnaHQgPCAwLjI0KSB7XG4gICAgICAgICAgY29uc3QgY3V0ID0gZGlzdFRvUmlnaHQgLyAwLjI0O1xuICAgICAgICAgIHZhbCAqPSBjdXQgKiBjdXQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gRXh0cmEgY3Jpc3AgcHVuY2gganVzdCBiZWZvcmUgdGhlIHBlcmlvZFxuICAgICAgICBpZiAoZGlzdFRvUmlnaHQgPj0gMC4yMiAmJiBkaXN0VG9SaWdodCA8IDAuNDgpIHtcbiAgICAgICAgICBjb25zdCBwdW5jaCA9IE1hdGguc2luKCgoZGlzdFRvUmlnaHQgLSAwLjIyKSAvIDAuMjYpICogTWF0aC5QSSk7XG4gICAgICAgICAgdmFsICs9IHB1bmNoICogMC4zOCAqIChzZWdJZHggJSAyID09PSAwID8gMSA6IC0xKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChuZXh0TWFyayA9PT0gJywnKSB7XG4gICAgICAgIC8vIEdlbnRsZSBkaXAgYXQgY29tbWEsIHByZXNlcnZpbmcgc21vb3RoIGZsb3dcbiAgICAgICAgaWYgKGRpc3RUb1JpZ2h0IDwgMC4xOCkge1xuICAgICAgICAgIGNvbnN0IGRpcCA9IDAuNTUgKyAwLjQ1ICogKGRpc3RUb1JpZ2h0IC8gMC4xOCk7XG4gICAgICAgICAgdmFsICo9IGRpcDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChuZXh0TWFyayA9PT0gJ1x1MjAxNCcpIHtcbiAgICAgICAgLy8gRW0tZGFzaDogZHJhbWF0aWMgcmlzaW5nIHRlbnNpb24gc3Bpa2UgdGhlbiBhYnJ1cHQgY2xpZmYgZHJvcFxuICAgICAgICBpZiAoZGlzdFRvUmlnaHQgPCAwLjMyKSB7XG4gICAgICAgICAgY29uc3QgdSA9IDEgLSBkaXN0VG9SaWdodCAvIDAuMzI7IC8vIDAgLT4gMSB0b3dhcmQgc2xvdFxuICAgICAgICAgIGlmICh1IDwgMC42NSkge1xuICAgICAgICAgICAgY29uc3QgcmFtcCA9IHUgLyAwLjY1O1xuICAgICAgICAgICAgdmFsID0gdmFsICogKDEgLSByYW1wICogMC42KSArIDAuODYgKiBNYXRoLnNpbihyYW1wICogTWF0aC5QSSAqIDAuNSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIFN1ZGRlbiBjbGlmZiBkcm9wXG4gICAgICAgICAgICBjb25zdCBkcm9wID0gKHUgLSAwLjY1KSAvIDAuMzU7XG4gICAgICAgICAgICB2YWwgPSAwLjg2ICogKDEgLSBkcm9wICogMS45NSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKG5leHRNYXJrID09PSAnOycpIHtcbiAgICAgICAgLy8gU2VtaWNvbG9uOiBwb2lzZWQgaGFybW9uaWMgY3Jlc3Qgc2V0dGxpbmcgY2xlYW5seSB0byBtaWQtemVyb1xuICAgICAgICBpZiAoZGlzdFRvUmlnaHQgPCAwLjI4KSB7XG4gICAgICAgICAgY29uc3QgdSA9IDEgLSBkaXN0VG9SaWdodCAvIDAuMjg7XG4gICAgICAgICAgdmFsID0gdmFsICogMC4zNSArIE1hdGguc2luKHUgKiBNYXRoLlBJKSAqIDAuNjg7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAobmV4dE1hcmsgPT09ICcuLi4nKSB7XG4gICAgICAgIC8vIEVsbGlwc2lzOiBsaW5nZXJpbmcgZGVjYXlpbmcgdHJhaWwgaW50byBzdXNwZW5zZWZ1bCBodXNoXG4gICAgICAgIGlmIChkaXN0VG9SaWdodCA8IDAuNDYpIHtcbiAgICAgICAgICBjb25zdCB1ID0gMSAtIGRpc3RUb1JpZ2h0IC8gMC40NjsgLy8gMCAtPiAxIHRvd2FyZCBzbG90XG4gICAgICAgICAgY29uc3QgZGVjYXkgPSBNYXRoLnBvdygxIC0gdSwgMS44NSk7XG4gICAgICAgICAgdmFsID0gKHZhbCAqIDAuNCArIE1hdGguc2luKHUgKiBNYXRoLlBJICogNS4wKSAqIDAuMzYpICogZGVjYXk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAobmV4dE1hcmsgPT09ICdub25lJykge1xuICAgICAgICAvLyBTZWFtbGVzcyBjb250aW51b3VzIG1lcmdlIFx1MjAxNCBrZWVwIHNtb290aCB3YXZlIG1vbWVudHVtXG4gICAgICAgIHZhbCAqPSAwLjkyO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFwcGx5IHB1bmN0dWF0aW9uLXNwZWNpZmljIGVudHJ5IHNoYXBpbmcgbmVhciB0aGUgbGVmdCBib3VuZGFyeSAocHJldk1hcmspXG4gICAgaWYgKHByZXZNYXJrICE9PSBudWxsKSB7XG4gICAgICBjb25zdCBkaXN0VG9MZWZ0ID0gbG9jYWxVO1xuICAgICAgaWYgKHByZXZNYXJrID09PSAnLicpIHtcbiAgICAgICAgaWYgKGRpc3RUb0xlZnQgPCAwLjE2KSB7XG4gICAgICAgICAgY29uc3QgcmlzZSA9IGRpc3RUb0xlZnQgLyAwLjE2O1xuICAgICAgICAgIHZhbCAqPSByaXNlICogcmlzZTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChwcmV2TWFyayA9PT0gJywnKSB7XG4gICAgICAgIGlmIChkaXN0VG9MZWZ0IDwgMC4xOCkge1xuICAgICAgICAgIGNvbnN0IGRpcCA9IDAuNTUgKyAwLjQ1ICogKGRpc3RUb0xlZnQgLyAwLjE4KTtcbiAgICAgICAgICB2YWwgKj0gZGlwO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHByZXZNYXJrID09PSAnXHUyMDE0Jykge1xuICAgICAgICAvLyBEcmFtYXRpYyBzbmFwLWJhY2sgaW1wYWN0IHJpZ2h0IGFmdGVyIGFuIGVtLWRhc2hcbiAgICAgICAgaWYgKGRpc3RUb0xlZnQgPCAwLjI4KSB7XG4gICAgICAgICAgY29uc3QgdSA9IGRpc3RUb0xlZnQgLyAwLjI4O1xuICAgICAgICAgIHZhbCA9IC0wLjgyICogTWF0aC5leHAoLXUgKiAzLjgpICsgdmFsICogdTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChwcmV2TWFyayA9PT0gJzsnKSB7XG4gICAgICAgIC8vIFN5bW1ldHJpY2FsIHBhcmFsbGVsIHR3aW4tY3Jlc3QgYWZ0ZXIgc2VtaWNvbG9uXG4gICAgICAgIGlmIChkaXN0VG9MZWZ0IDwgMC4yOCkge1xuICAgICAgICAgIGNvbnN0IHUgPSBkaXN0VG9MZWZ0IC8gMC4yODtcbiAgICAgICAgICB2YWwgPSB2YWwgKiAwLjM1IC0gTWF0aC5zaW4odSAqIE1hdGguUEkpICogMC42NjtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChwcmV2TWFyayA9PT0gJy4uLicpIHtcbiAgICAgICAgLy8gU2xvdyBhdG1vc3BoZXJpYyBlbWVyZ2VuY2UgYWZ0ZXIgZWxsaXBzaXNcbiAgICAgICAgaWYgKGRpc3RUb0xlZnQgPCAwLjI1KSB7XG4gICAgICAgICAgdmFsICo9IGRpc3RUb0xlZnQgLyAwLjI1O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGNvc2luZSBvdXRlciBmYWRlIGF0IHRoZSBlZGdlcyBvZiB0aGUgb3NjaWxsb3Njb3BlXG4gICAgY29uc3QgbGVmdEVkZ2UgPSB0IDwgMC4wNiA/IDAuNSAtIDAuNSAqIE1hdGguY29zKCh0IC8gMC4wNikgKiBNYXRoLlBJKSA6IDE7XG4gICAgY29uc3QgcmlnaHRFZGdlID0gdCA+IDAuOTQgPyAwLjUgLSAwLjUgKiBNYXRoLmNvcygoKDEgLSB0KSAvIDAuMDYpICogTWF0aC5QSSkgOiAxO1xuICAgIGNvbnN0IGVkZ2VGYWRlID0gbGVmdEVkZ2UgKiByaWdodEVkZ2U7XG4gICAgc2FtcGxlc1tzXSA9IE1hdGgubWF4KC0wLjk2LCBNYXRoLm1pbigwLjk2LCB2YWwgKiBlZGdlRmFkZSkpO1xuICB9XG5cbiAgcmV0dXJuIHsgc2FtcGxlcywgc2xvdFBvc2l0aW9ucywgc2VnbWVudEJvdW5kcyB9O1xufVxuXG4vKipcbiAqIENvbXBhcmVzIHRoZSBwbGF5ZXIncyBlZGl0ZWQgd2F2ZWZvcm0gYWdhaW5zdCB0aGUgZGlyZWN0b3IncyB0YXJnZXQgY3VydmVcbiAqIGFuZCByZXR1cm5zIE1hdGNoICUsIHBlci1zbG90IG1hdGNoIHN0YXR1cywgYW5kIGxvY2sgc3RhdGUuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBhbmFseXplTWF0Y2goXG4gIHBsYXllcldhdmU6IFdhdmVmb3JtRGF0YSxcbiAgdGFyZ2V0V2F2ZTogV2F2ZWZvcm1EYXRhLFxuICBwbGF5ZXJNYXJrczogUHVuY3R1YXRpb25NYXJrW10sXG4gIHRhcmdldE1hcmtzOiBQdW5jdHVhdGlvbk1hcmtbXVxuKTogTWF0Y2hBbmFseXNpcyB7XG4gIGNvbnN0IG4gPSBNYXRoLm1pbihwbGF5ZXJXYXZlLnNhbXBsZXMubGVuZ3RoLCB0YXJnZXRXYXZlLnNhbXBsZXMubGVuZ3RoKTtcbiAgbGV0IHN1bVNxID0gMDtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICBjb25zdCBkaWZmID0gcGxheWVyV2F2ZS5zYW1wbGVzW2ldIC0gdGFyZ2V0V2F2ZS5zYW1wbGVzW2ldO1xuICAgIHN1bVNxICs9IGRpZmYgKiBkaWZmO1xuICB9XG4gIGNvbnN0IHJtc0Vycm9yID0gTWF0aC5zcXJ0KHN1bVNxIC8gTWF0aC5tYXgoMSwgbikpO1xuXG4gIGNvbnN0IHNsb3RNYXRjaGVzID0gdGFyZ2V0TWFya3MubWFwKCh0bSwgaSkgPT4gcGxheWVyTWFya3NbaV0gPT09IHRtKTtcbiAgY29uc3QgZXhhY3RTbG90UmF0aW8gPSBzbG90TWF0Y2hlcy5maWx0ZXIoQm9vbGVhbikubGVuZ3RoIC8gTWF0aC5tYXgoMSwgdGFyZ2V0TWFya3MubGVuZ3RoKTtcbiAgY29uc3QgYWxsU2xvdHNNYXRjaCA9IHNsb3RNYXRjaGVzLmV2ZXJ5KEJvb2xlYW4pO1xuXG4gIC8vIEJsZW5kIHdhdmVmb3JtIHNpbWlsYXJpdHkgKDY1JSkgKyBleGFjdCBzbG90IGFjY3VyYWN5ICgzNSUpIHNvIHRoZSBtZXRlciBmZWVsc1xuICAvLyBpbW1lZGlhdGVseSByZXNwb25zaXZlIHRvIGJvdGggY29udGludW91cyB3YXZlIHNoYXBlIGFuZCBkaXNjcmV0ZSBwdW5jdHVhdGlvbiBjaG9pY2VzXG4gIGNvbnN0IHdhdmVTY29yZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIDEgLSBybXNFcnJvciAvIDAuNzIpKTtcbiAgY29uc3QgcmF3UGVyY2VudCA9IGFsbFNsb3RzTWF0Y2ggPyAxMDAgOiBNYXRoLm1pbig5NywgTWF0aC5yb3VuZCgod2F2ZVNjb3JlICogMC42NSArIGV4YWN0U2xvdFJhdGlvICogMC4zNSkgKiAxMDApKTtcblxuICByZXR1cm4ge1xuICAgIG1hdGNoUGVyY2VudDogcmF3UGVyY2VudCxcbiAgICBpc0xvY2tlZDogYWxsU2xvdHNNYXRjaCB8fCBybXNFcnJvciA8IDAuMDE1LFxuICAgIHNsb3RNYXRjaGVzLFxuICAgIHJtc0Vycm9yLFxuICB9O1xufVxuIiwgImltcG9ydCB0eXBlIHsgTWF0Y2hBbmFseXNpcywgUHVuY3R1YXRpb25NYXJrLCBTY2VuZUdlbnJlLCBTY3JlZW5Nb2RlLCBXYXZlZm9ybURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFRPT0xfQllfTUFSSyB9IGZyb20gJy4vc2NlbmVzJztcbmltcG9ydCB7IFdBVkVGT1JNX1NBTVBMRVMgfSBmcm9tICcuL3dhdmVmb3JtJztcblxuaW50ZXJmYWNlIExvY2tTcGFyayB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFNjb3BlTWFya2VySGl0IHtcbiAgc2xvdEluZGV4OiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NvcGVSZW5kZXJJbnB1dCB7XG4gIHNjcmVlbjogU2NyZWVuTW9kZTtcbiAgZ2VucmU6IFNjZW5lR2VucmU7XG4gIHRhcmdldFdhdmU6IFdhdmVmb3JtRGF0YTtcbiAgcGxheWVyV2F2ZTogV2F2ZWZvcm1EYXRhO1xuICBtYXRjaDogTWF0Y2hBbmFseXNpcztcbiAgbWFya3M6IFB1bmN0dWF0aW9uTWFya1tdO1xuICBzZWxlY3RlZFNsb3Q6IG51bWJlcjtcbiAgcGxheWhlYWQ6IG51bWJlcjsgLy8gLTEgd2hlbiBpZGxlLCBbMCwgMV0gZHVyaW5nIGF1ZGl0aW9uXG59XG5cbmV4cG9ydCBjbGFzcyBPc2NpbGxvc2NvcGVSZW5kZXJlciB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltYWdlOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuXG4gIHByaXZhdGUgZGlzcGxheWVkU2FtcGxlcyA9IG5ldyBGbG9hdDMyQXJyYXkoV0FWRUZPUk1fU0FNUExFUyk7XG4gIHByaXZhdGUgZGlzcGxheWVkSW5pdGlhbGl6ZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIGxvY2tGbGFzaCA9IDA7IC8vIDEgLT4gMCBzaG9ja3dhdmUgZ2xvdyBvbiBsb2NrLWluXG4gIHByaXZhdGUgbWlzbWF0Y2hQdWxzZSA9IDA7IC8vIDEgLT4gMCBicmllZiBjb3JhbCBmbGFzaCBvbiBkaXZlcmdlZCBlZGl0XG4gIHByaXZhdGUgc3BhcmtzOiBMb2NrU3BhcmtbXSA9IFtdO1xuICBwcml2YXRlIG1hcmtlckhpdHM6IFNjb3BlTWFya2VySGl0W10gPSBbXTtcblxuICBwcml2YXRlIHNjb3BlVG9wID0gODA7XG4gIHByaXZhdGUgc2NvcGVCb3R0b20gPSA0NjA7XG4gIHByaXZhdGUgc2NvcGVMZWZ0ID0gMzY7XG4gIHByaXZhdGUgc2NvcGVSaWdodCA9IDEyNDQ7XG5cbiAgY29uc3RydWN0b3IoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGNvbnRleHQgPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWNvbnRleHQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGFjcXVpcmUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjb250ZXh0O1xuXG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLnNyYyA9ICdhc3NldHMvYmdfc291bmRzdGFnZS5wbmcnO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmJnSW1hZ2UgPSBpbWc7XG4gICAgICB0aGlzLmJnUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKGh1ZFRvcEhlaWdodDogbnVtYmVyLCBjb25zb2xlQm90dG9tSGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDMwMCwgd2luZG93LmlubmVySGVpZ2h0KTtcblxuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG5cbiAgICBjb25zdCBwYWRYID0gTWF0aC5tYXgoMTgsIE1hdGgubWluKDQ4LCB0aGlzLndpZHRoICogMC4wMzIpKTtcbiAgICB0aGlzLnNjb3BlTGVmdCA9IHBhZFg7XG4gICAgdGhpcy5zY29wZVJpZ2h0ID0gdGhpcy53aWR0aCAtIHBhZFg7XG4gICAgdGhpcy5zY29wZVRvcCA9IE1hdGgubWF4KDU0LCBodWRUb3BIZWlnaHQgKyAxMCk7XG4gICAgdGhpcy5zY29wZUJvdHRvbSA9IE1hdGgubWF4KHRoaXMuc2NvcGVUb3AgKyA4NCwgdGhpcy5oZWlnaHQgLSBjb25zb2xlQm90dG9tSGVpZ2h0IC0gMTApO1xuICB9XG5cbiAgcHVibGljIHNuYXBEaXNwbGF5ZWRUbyhzYW1wbGVzOiBGbG9hdDMyQXJyYXkpOiB2b2lkIHtcbiAgICB0aGlzLmRpc3BsYXllZFNhbXBsZXMuc2V0KHNhbXBsZXMpO1xuICAgIHRoaXMuZGlzcGxheWVkSW5pdGlhbGl6ZWQgPSB0cnVlO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJMb2NrQ2VsZWJyYXRpb24ocGxheWVyV2F2ZTogV2F2ZWZvcm1EYXRhKTogdm9pZCB7XG4gICAgdGhpcy5sb2NrRmxhc2ggPSAxLjA7XG4gICAgY29uc3Qgc3ggPSB0aGlzLnNjb3BlTGVmdCArIDE2O1xuICAgIGNvbnN0IHN3ID0gTWF0aC5tYXgoNjAsIHRoaXMuc2NvcGVSaWdodCAtIHRoaXMuc2NvcGVMZWZ0IC0gMzIpO1xuICAgIGNvbnN0IGN5ID0gKHRoaXMuc2NvcGVUb3AgKyB0aGlzLnNjb3BlQm90dG9tKSAqIDAuNTtcbiAgICBjb25zdCBhbXAgPSAodGhpcy5zY29wZUJvdHRvbSAtIHRoaXMuc2NvcGVUb3ApICogMC4zNDtcblxuICAgIGNvbnN0IGNvdW50ID0gNDI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIChjb3VudCAtIDEpO1xuICAgICAgY29uc3QgaWR4ID0gTWF0aC5taW4ocGxheWVyV2F2ZS5zYW1wbGVzLmxlbmd0aCAtIDEsIE1hdGguZmxvb3IodCAqIChwbGF5ZXJXYXZlLnNhbXBsZXMubGVuZ3RoIC0gMSkpKTtcbiAgICAgIGNvbnN0IHggPSBzeCArIHQgKiBzdztcbiAgICAgIGNvbnN0IHkgPSBjeSAtIHBsYXllcldhdmUuc2FtcGxlc1tpZHhdICogYW1wO1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gMjggKyBNYXRoLnJhbmRvbSgpICogODg7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAxOCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBzaXplOiAxLjggKyBNYXRoLnJhbmRvbSgpICogMi42LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJNaXNtYXRjaFB1bHNlKCk6IHZvaWQge1xuICAgIHRoaXMubWlzbWF0Y2hQdWxzZSA9IDEuMDtcbiAgfVxuXG4gIHB1YmxpYyBoaXRUZXN0TWFya2VyKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tYXJrZXJIaXRzKSB7XG4gICAgICBjb25zdCBkeCA9IGNsaWVudFggLSBtLng7XG4gICAgICBjb25zdCBkeSA9IGNsaWVudFkgLSBtLnk7XG4gICAgICBpZiAoZHggKiBkeCArIGR5ICogZHkgPD0gKG0uciArIDgpICogKG0uciArIDgpKSB7XG4gICAgICAgIHJldHVybiBtLnNsb3RJbmRleDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIC0xO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyLCBpbnB1dDogU2NvcGVSZW5kZXJJbnB1dCk6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcbiAgICB0aGlzLmxvY2tGbGFzaCA9IE1hdGgubWF4KDAsIHRoaXMubG9ja0ZsYXNoIC0gZHQgKiAxLjQ1KTtcbiAgICB0aGlzLm1pc21hdGNoUHVsc2UgPSBNYXRoLm1heCgwLCB0aGlzLm1pc21hdGNoUHVsc2UgLSBkdCAqIDMuMCk7XG5cbiAgICBpZiAoIXRoaXMuZGlzcGxheWVkSW5pdGlhbGl6ZWQpIHtcbiAgICAgIHRoaXMuZGlzcGxheWVkU2FtcGxlcy5zZXQoaW5wdXQucGxheWVyV2F2ZS5zYW1wbGVzKTtcbiAgICAgIHRoaXMuZGlzcGxheWVkSW5pdGlhbGl6ZWQgPSB0cnVlO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCByYXRlID0gTWF0aC5taW4oMSwgZHQgKiAxNik7XG4gICAgICBjb25zdCB0YXJnZXQgPSBpbnB1dC5wbGF5ZXJXYXZlLnNhbXBsZXM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZGlzcGxheWVkU2FtcGxlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICB0aGlzLmRpc3BsYXllZFNhbXBsZXNbaV0gKz0gKHRhcmdldFtpXSAtIHRoaXMuZGlzcGxheWVkU2FtcGxlc1tpXSkgKiByYXRlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICBwLnZ4ICo9IDAuOTY7XG4gICAgICBwLnZ5ICo9IDAuOTY7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcihpbnB1dDogU2NvcGVSZW5kZXJJbnB1dCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gMS4gRGFyayBzb3VuZHN0YWdlIHN0dWRpbyBiYWNrZHJvcFxuICAgIHRoaXMuZHJhd0JhY2tkcm9wKGN0eCk7XG5cbiAgICBpZiAoaW5wdXQuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmRyYXdUaXRsZURlbW9Pc2NpbGxvc2NvcGUoY3R4KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAyLiBPc2NpbGxvc2NvcGUgZ2xhc3MgYmV6ZWwgJiBncmF0aWN1bGVcbiAgICBjb25zdCB4MCA9IHRoaXMuc2NvcGVMZWZ0O1xuICAgIGNvbnN0IHkwID0gdGhpcy5zY29wZVRvcDtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMTIwLCB0aGlzLnNjb3BlUmlnaHQgLSB0aGlzLnNjb3BlTGVmdCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEwMCwgdGhpcy5zY29wZUJvdHRvbSAtIHRoaXMuc2NvcGVUb3ApO1xuXG4gICAgdGhpcy5kcmF3U2NvcGVGcmFtZShjdHgsIHgwLCB5MCwgdywgaCwgaW5wdXQubWF0Y2guaXNMb2NrZWQpO1xuXG4gICAgY29uc3QgcGFkSW5uZXJYID0gMTg7XG4gICAgY29uc3Qgc3ggPSB4MCArIHBhZElubmVyWDtcbiAgICBjb25zdCBzdyA9IE1hdGgubWF4KDYwLCB3IC0gcGFkSW5uZXJYICogMik7XG4gICAgY29uc3QgY3kgPSB5MCArIGggKiAwLjU7XG4gICAgY29uc3QgYW1wID0gaCAqIDAuMzY7XG5cbiAgICAvLyAzLiBEaXZlcmdlbmNlIGdsb3cgZmlsbCBiZXR3ZWVuIHBsYXllciB3YXZlICYgdGFyZ2V0IHdhdmUgKHdoZW4gbm90IGxvY2tlZClcbiAgICBpZiAoIWlucHV0Lm1hdGNoLmlzTG9ja2VkKSB7XG4gICAgICB0aGlzLmRyYXdEaXZlcmdlbmNlUmliYm9uKGN0eCwgc3gsIHN3LCBjeSwgYW1wLCBpbnB1dC50YXJnZXRXYXZlLnNhbXBsZXMsIHRoaXMuZGlzcGxheWVkU2FtcGxlcyk7XG4gICAgfVxuXG4gICAgLy8gNC4gVmVydGljYWwgYmVhdCBtYXJrZXJzIGFsaWduZWQgd2l0aCBwdW5jdHVhdGlvbiBzbG90c1xuICAgIHRoaXMuZHJhd1Nsb3RNYXJrZXJzKGN0eCwgc3gsIHN3LCB5MCwgaCwgaW5wdXQpO1xuXG4gICAgLy8gNS4gRGlyZWN0b3IncyBUYXJnZXQgUGFjaW5nIEN1cnZlIChnbG93aW5nIGN5YW4tdmlvbGV0IHNvbGlkIHJlZmVyZW5jZSlcbiAgICB0aGlzLmRyYXdUYXJnZXRDdXJ2ZShjdHgsIHN4LCBzdywgY3ksIGFtcCwgaW5wdXQudGFyZ2V0V2F2ZS5zYW1wbGVzLCBpbnB1dC5nZW5yZSwgaW5wdXQubWF0Y2guaXNMb2NrZWQpO1xuXG4gICAgLy8gNi4gUGxheWVyJ3MgTGl2ZSBQcm9zZSBDdXJ2ZSAoZGFzaGVkIGFtYmVyL2NvcmFsIHdoZW4gZGl2ZXJnZWQsIHNvbGlkIG5lb24gZ3JlZW4gd2hlbiBsb2NrZWQpXG4gICAgdGhpcy5kcmF3UGxheWVyQ3VydmUoY3R4LCBzeCwgc3csIGN5LCBhbXAsIHRoaXMuZGlzcGxheWVkU2FtcGxlcywgaW5wdXQubWF0Y2guaXNMb2NrZWQpO1xuXG4gICAgLy8gNy4gQXVkaXRpb24gUGxheWhlYWQgc3dlZXAgYmVhbVxuICAgIGlmIChpbnB1dC5wbGF5aGVhZCA+PSAwICYmIGlucHV0LnBsYXloZWFkIDw9IDEpIHtcbiAgICAgIHRoaXMuZHJhd1BsYXloZWFkKGN0eCwgc3gsIHN3LCB5MCwgaCwgY3ksIGFtcCwgaW5wdXQucGxheWhlYWQsIHRoaXMuZGlzcGxheWVkU2FtcGxlcywgaW5wdXQubWF0Y2guaXNMb2NrZWQpO1xuICAgIH1cblxuICAgIC8vIDguIExvY2staW4gc2hvY2t3YXZlIHNjYW5saW5lICYgc3BhcmtzXG4gICAgaWYgKHRoaXMubG9ja0ZsYXNoID4gMC4wMSkge1xuICAgICAgdGhpcy5kcmF3TG9ja0ZsYXNoKGN0eCwgeDAsIHkwLCB3LCBoKTtcbiAgICB9XG4gICAgdGhpcy5kcmF3U3BhcmtzKGN0eCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWNrZHJvcChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzBCMEYxNic7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmJnUmVhZHkgJiYgdGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCBpdyA9IHRoaXMuYmdJbWFnZS5uYXR1cmFsV2lkdGggfHwgMjA0ODtcbiAgICAgIGNvbnN0IGloID0gdGhpcy5iZ0ltYWdlLm5hdHVyYWxIZWlnaHQgfHwgMTAyNDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy53aWR0aCAvIGl3LCB0aGlzLmhlaWdodCAvIGloKTtcbiAgICAgIGNvbnN0IGR3ID0gaXcgKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaWggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGR4ID0gKHRoaXMud2lkdGggLSBkdykgKiAwLjU7XG4gICAgICBjb25zdCBkeSA9ICh0aGlzLmhlaWdodCAtIGRoKSAqIDAuNTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNDI7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgZHgsIGR5LCBkdywgZGgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZGFyayByYWRpYWwgdmlnbmV0dGUgdG8ga2VlcCBjZW50ZXIgb3NjaWxsb3Njb3BlIHN1cGVyIGNyaXNwXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgIHRoaXMud2lkdGggKiAwLjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuNDUsXG4gICAgICB0aGlzLndpZHRoICogMC4xLFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43MlxuICAgICk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMTMsIDE5LCAyOCwgMC4zNSknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSg3LCAxMCwgMTUsIDAuODUpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RpdGxlRGVtb09zY2lsbG9zY29wZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IGN5ID0gdGhpcy5oZWlnaHQgKiAwLjU7XG4gICAgY29uc3QgYW1wID0gTWF0aC5taW4oMTMwLCB0aGlzLmhlaWdodCAqIDAuMTgpO1xuICAgIGNvbnN0IHQwID0gdGhpcy5lbGFwc2VkO1xuXG4gICAgLy8gU3VidGxlIGZ1bGwtc2NyZWVuIGdyaWRcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAyMjgsIDI1NSwgMC4wNyknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGNvbnN0IHN0ZXAgPSA2NDtcbiAgICBmb3IgKGxldCB4ID0gc3RlcDsgeCA8IHRoaXMud2lkdGg7IHggKz0gc3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgdGhpcy5oZWlnaHQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gc3RlcDsgeSA8IHRoaXMuaGVpZ2h0OyB5ICs9IHN0ZXApIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oMCwgeSk7XG4gICAgICBjdHgubGluZVRvKHRoaXMud2lkdGgsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRmxvd2luZyBjeWFuIHRhcmdldCB3YXZlXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdGhpcy53aWR0aDsgeCArPSA2KSB7XG4gICAgICBjb25zdCB1ID0geCAvIHRoaXMud2lkdGg7XG4gICAgICBjb25zdCB5ID0gY3kgKyBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDQuNSAtIHQwICogMS4xKSAqIGFtcCAqIDAuNjUgKyBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDIgKyB0MCAqIDAuNSkgKiBhbXAgKiAwLjI1O1xuICAgICAgaWYgKHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDU2LCAyMjgsIDI1NSwgMC41KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJyMzOEU0RkYnO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTY7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gUHVsc2luZyBkYXNoZWQgYW1iZXIgd2F2ZSBnZW50bHkgY29udmVyZ2luZyB0b3dhcmQgbmVvbiBncmVlblxuICAgIGNvbnN0IGxvY2tDeWNsZSA9IChNYXRoLnNpbih0MCAqIDAuNTUpICsgMSkgKiAwLjU7XG4gICAgY29uc3QgaXNEZW1vTG9jayA9IGxvY2tDeWNsZSA+IDAuODY7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHRoaXMud2lkdGg7IHggKz0gNikge1xuICAgICAgY29uc3QgdSA9IHggLyB0aGlzLndpZHRoO1xuICAgICAgY29uc3QgYmFzZSA9IE1hdGguc2luKHUgKiBNYXRoLlBJICogNC41IC0gdDAgKiAxLjEpICogYW1wICogMC42NSArIE1hdGguc2luKHUgKiBNYXRoLlBJICogMiArIHQwICogMC41KSAqIGFtcCAqIDAuMjU7XG4gICAgICBjb25zdCBzcGlrZSA9IE1hdGguc2luKHUgKiBNYXRoLlBJICogMTYgLSB0MCAqIDIuMikgKiBhbXAgKiAwLjI4ICogKDEgLSBsb2NrQ3ljbGUpO1xuICAgICAgY29uc3QgeSA9IGN5ICsgYmFzZSArIHNwaWtlO1xuICAgICAgaWYgKHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGlmIChpc0RlbW9Mb2NrKSB7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMzQsIDI1NSwgMTM2LCAwLjg1KSc7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzIyRkY4OCc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE4O1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguc2V0TGluZURhc2goWzEyLCA4XSk7XG4gICAgICBjdHgubGluZURhc2hPZmZzZXQgPSAtdDAgKiAyODtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1NSwgMTQ4LCA3NywgMC43MiknO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJyNGRjdBNTknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICB9XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuNjtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Njb3BlRnJhbWUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGlzTG9ja2VkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG5cbiAgICAvLyBEYXJrIGdsYXNzIHNjcmVlbiBmaWxsXG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDEwLCAxNSwgMjQsIDAuNzYpJztcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHksIHcsIGgsIDE0KTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gQm9yZGVyIGdsb3dcbiAgICBpZiAoaXNMb2NrZWQpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDM0LCAyNTUsIDEzNiwgMC42NSknO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMzQsIDI1NSwgMTM2LCAwLjQpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTg7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1pc21hdGNoUHVsc2UgPiAwLjA1KSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgyNTUsIDEwNywgODcsICR7MC4yOCArIHRoaXMubWlzbWF0Y2hQdWxzZSAqIDAuNDV9KWA7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyNTUsIDEwNywgODcsIDAuMzUpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEwMCwgMTQ1LCAxOTUsIDAuMjgpJztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICB9XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHksIHcsIGgsIDE0KTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAwO1xuXG4gICAgLy8gQ2xpcCBpbnRlcmlvciBmb3IgZ3JpZGxpbmVzXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHggKyAxLCB5ICsgMSwgdyAtIDIsIGggLSAyLCAxMyk7XG4gICAgY3R4LmNsaXAoKTtcblxuICAgIC8vIFN1YnRsZSB2ZXJ0aWNhbCBncmF0aWN1bGUgbGluZXNcbiAgICBjb25zdCBjb2xzID0gMTI7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTIwLCAxNjAsIDIxMCwgMC4wOCknO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgY29sczsgaSsrKSB7XG4gICAgICBjb25zdCBneCA9IHggKyAodyAqIGkpIC8gY29scztcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oZ3gsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhneCwgeSArIGgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIEhvcml6b250YWwgZ3JhdGljdWxlIGxpbmVzXG4gICAgY29uc3Qgcm93cyA9IDQ7XG4gICAgZm9yIChsZXQgaiA9IDE7IGogPCByb3dzOyBqKyspIHtcbiAgICAgIGNvbnN0IGd5ID0geSArIChoICogaikgLyByb3dzO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaiA9PT0gMiA/ICdyZ2JhKDEyMCwgMTgwLCAyMzAsIDAuMiknIDogJ3JnYmEoMTIwLCAxNjAsIDIxMCwgMC4wOCknO1xuICAgICAgY3R4Lm1vdmVUbyh4LCBneSk7XG4gICAgICBjdHgubGluZVRvKHggKyB3LCBneSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHJpZ2h0LWVkZ2UgdGVsZW1ldHJ5IGxhYmVsc1xuICAgIGN0eC5mb250ID0gJzEwcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgxNDcsIDE2NCwgMTg4LCAwLjQ1KSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdyaWdodCc7XG4gICAgY3R4LmZpbGxUZXh0KCdQRUFLICsxLjAnLCB4ICsgdyAtIDEyLCB5ICsgMTgpO1xuICAgIGN0eC5maWxsVGV4dCgnWkVSTyAgMC4wJywgeCArIHcgLSAxMiwgeSArIGggKiAwLjUgLSA1KTtcbiAgICBjdHguZmlsbFRleHQoJ1RST1VHSCAtMScsIHggKyB3IC0gMTIsIHkgKyBoIC0gOCk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEaXZlcmdlbmNlUmliYm9uKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN4OiBudW1iZXIsXG4gICAgc3c6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIGFtcDogbnVtYmVyLFxuICAgIHRhcmdldDogRmxvYXQzMkFycmF5LFxuICAgIHBsYXllcjogRmxvYXQzMkFycmF5XG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG4gPSBNYXRoLm1pbih0YXJnZXQubGVuZ3RoLCBwbGF5ZXIubGVuZ3RoKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IG47IGkrKykge1xuICAgICAgY29uc3QgeCA9IHN4ICsgKGkgLyAobiAtIDEpKSAqIHN3O1xuICAgICAgY29uc3QgeSA9IGN5IC0gdGFyZ2V0W2ldICogYW1wO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSBuIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHggPSBzeCArIChpIC8gKG4gLSAxKSkgKiBzdztcbiAgICAgIGNvbnN0IHkgPSBjeSAtIHBsYXllcltpXSAqIGFtcDtcbiAgICAgIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjU1LCAxMTgsIDgyLCAkezAuMDkgKyB0aGlzLm1pc21hdGNoUHVsc2UgKiAwLjA4fSlgO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Nsb3RNYXJrZXJzKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN4OiBudW1iZXIsXG4gICAgc3c6IG51bWJlcixcbiAgICB5MDogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBpbnB1dDogU2NvcGVSZW5kZXJJbnB1dFxuICApOiB2b2lkIHtcbiAgICB0aGlzLm1hcmtlckhpdHMgPSBbXTtcbiAgICBjb25zdCBwb3NpdGlvbnMgPSBpbnB1dC5wbGF5ZXJXYXZlLnNsb3RQb3NpdGlvbnM7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9zaXRpb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBteCA9IHN4ICsgcG9zaXRpb25zW2ldICogc3c7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gaSA9PT0gaW5wdXQuc2VsZWN0ZWRTbG90O1xuICAgICAgY29uc3QgaXNTbG90TWF0Y2ggPSBpbnB1dC5tYXRjaC5zbG90TWF0Y2hlc1tpXTtcbiAgICAgIGNvbnN0IG1hcmsgPSBpbnB1dC5tYXJrc1tpXTtcbiAgICAgIGNvbnN0IHN5bSA9IFRPT0xfQllfTUFSS1ttYXJrXT8uc3ltYm9sID8/ICc/JztcblxuICAgICAgLy8gVmVydGljYWwgaGFpcmxpbmVcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5zZXRMaW5lRGFzaChbNCwgNV0pO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gaW5wdXQubWF0Y2guaXNMb2NrZWRcbiAgICAgICAgPyAncmdiYSgzNCwgMjU1LCAxMzYsIDAuMzUpJ1xuICAgICAgICA6IGlzU2VsZWN0ZWRcbiAgICAgICAgICA/ICdyZ2JhKDU2LCAyMjgsIDI1NSwgMC41NSknXG4gICAgICAgICAgOiBpc1Nsb3RNYXRjaFxuICAgICAgICAgICAgPyAncmdiYSgzNCwgMjU1LCAxMzYsIDAuMjIpJ1xuICAgICAgICAgICAgOiAncmdiYSgyNTUsIDE0OCwgNzcsIDAuMjUpJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSBpc1NlbGVjdGVkID8gMS42IDogMTtcbiAgICAgIGN0eC5tb3ZlVG8obXgsIHkwICsgMjgpO1xuICAgICAgY3R4LmxpbmVUbyhteCwgeTAgKyBoIC0gMzApO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcblxuICAgICAgLy8gQ2xpY2thYmxlIG1hcmtlciBiYWRnZSBuZWFyIGJvdHRvbSBvZiBzY29wZVxuICAgICAgY29uc3QgYnkgPSB5MCArIGggLSAxODtcbiAgICAgIGNvbnN0IHIgPSAxMztcbiAgICAgIHRoaXMubWFya2VySGl0cy5wdXNoKHsgc2xvdEluZGV4OiBpLCB4OiBteCwgeTogYnksIHIgfSk7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMobXgsIGJ5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaW5wdXQubWF0Y2guaXNMb2NrZWRcbiAgICAgICAgPyAncmdiYSgxNiwgNDgsIDM0LCAwLjkyKSdcbiAgICAgICAgOiBpc1NlbGVjdGVkXG4gICAgICAgICAgPyAncmdiYSgxOCwgNDgsIDY2LCAwLjk1KSdcbiAgICAgICAgICA6ICdyZ2JhKDE4LCAyNCwgMzQsIDAuOSknO1xuICAgICAgY3R4LmZpbGwoKTtcblxuICAgICAgY3R4LmxpbmVXaWR0aCA9IGlzU2VsZWN0ZWQgPyAyIDogMS4yNTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGlucHV0Lm1hdGNoLmlzTG9ja2VkIHx8IGlzU2xvdE1hdGNoXG4gICAgICAgID8gJyMyMkZGODgnXG4gICAgICAgIDogaXNTZWxlY3RlZFxuICAgICAgICAgID8gJyMzOEU0RkYnXG4gICAgICAgICAgOiAnI0ZGOTQ0RCc7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGN0eC5mb250ID0gJzcwMCAxM3B4IENoYWtyYVBldGNoLCBzYW5zLXNlcmlmJztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpbnB1dC5tYXRjaC5pc0xvY2tlZCB8fCBpc1Nsb3RNYXRjaCA/ICcjMjJGRjg4JyA6IGlzU2VsZWN0ZWQgPyAnIzM4RTRGRicgOiAnI0ZGQjM3Qic7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoc3ltLCBteCwgYnkgKyAwLjUpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGFyZ2V0Q3VydmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc3g6IG51bWJlcixcbiAgICBzdzogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgYW1wOiBudW1iZXIsXG4gICAgc2FtcGxlczogRmxvYXQzMkFycmF5LFxuICAgIGdlbnJlOiBTY2VuZUdlbnJlLFxuICAgIGlzTG9ja2VkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG4gPSBzYW1wbGVzLmxlbmd0aDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoc3gsIGN5LCBzeCArIHN3LCBjeSk7XG4gICAgaWYgKGdlbnJlID09PSAnbWVtb2lyJykge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgaXNMb2NrZWQgPyAncmdiYSgzNCwgMjU1LCAxMzYsIDAuMzUpJyA6ICdyZ2JhKDU2LCAyMjgsIDI1NSwgMC45KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgaXNMb2NrZWQgPyAncmdiYSg1NiwgMjI4LCAyNTUsIDAuMzUpJyA6ICdyZ2JhKDEyNSwgMTcwLCAyNTUsIDAuOSknKTtcbiAgICB9IGVsc2Uge1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgaXNMb2NrZWQgPyAncmdiYSgzNCwgMjU1LCAxMzYsIDAuMzUpJyA6ICdyZ2JhKDU2LCAyMjgsIDI1NSwgMC45KScpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgaXNMb2NrZWQgPyAncmdiYSgxNjcsIDEzOSwgMjUwLCAwLjM1KScgOiAncmdiYSgxNjcsIDEzOSwgMjUwLCAwLjk1KScpO1xuICAgIH1cblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IG47IGkrKykge1xuICAgICAgY29uc3QgeCA9IHN4ICsgKGkgLyAobiAtIDEpKSAqIHN3O1xuICAgICAgY29uc3QgeSA9IGN5IC0gc2FtcGxlc1tpXSAqIGFtcDtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cblxuICAgIGN0eC5zdHJva2VTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmxpbmVXaWR0aCA9IGlzTG9ja2VkID8gMiA6IDMuMjtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBnZW5yZSA9PT0gJ21lbW9pcicgPyAnIzM4RTRGRicgOiAnI0E3OEJGQSc7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSBpc0xvY2tlZCA/IDYgOiAxNDtcbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BsYXllckN1cnZlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHN4OiBudW1iZXIsXG4gICAgc3c6IG51bWJlcixcbiAgICBjeTogbnVtYmVyLFxuICAgIGFtcDogbnVtYmVyLFxuICAgIHNhbXBsZXM6IEZsb2F0MzJBcnJheSxcbiAgICBpc0xvY2tlZDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBuID0gc2FtcGxlcy5sZW5ndGg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBuOyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSBzeCArIChpIC8gKG4gLSAxKSkgKiBzdztcbiAgICAgIGNvbnN0IHkgPSBjeSAtIHNhbXBsZXNbaV0gKiBhbXA7XG4gICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9XG5cbiAgICBjdHgubGluZUpvaW4gPSAncm91bmQnO1xuICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcblxuICAgIGlmIChpc0xvY2tlZCkge1xuICAgICAgLy8gRmxhd2xlc3MgbWF0Y2g6IHNvbGlkIG5lb24gZ3JlZW4gbG9jayB3aXRoIGx1bWlub3VzIGRvdWJsZSBnbG93IVxuICAgICAgY3R4LnNldExpbmVEYXNoKFtdKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMjJGRjg4JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSA0LjI7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzIyRkY4OCc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDIyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBDcmlzcCBpbm5lciB3aGl0ZS1ncmVlbiBob3QgY29yZVxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNDOEZGRTAnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGl2ZXJnZWQ6IGRhc2hlZCBhbWJlci9jb3JhbCB3YXZlZm9ybVxuICAgICAgY3R4LnNldExpbmVEYXNoKFsxMiwgOF0pO1xuICAgICAgY3R4LmxpbmVEYXNoT2Zmc2V0ID0gLXRoaXMuZWxhcHNlZCAqIDMyO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gdGhpcy5taXNtYXRjaFB1bHNlID4gMC4xNSA/ICcjRkY2QjU3JyA6ICcjRkY5NDREJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjI7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI0ZGN0E1OSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDEyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdQbGF5aGVhZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICBzeDogbnVtYmVyLFxuICAgIHN3OiBudW1iZXIsXG4gICAgeTA6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBhbXA6IG51bWJlcixcbiAgICBwbGF5aGVhZDogbnVtYmVyLFxuICAgIHNhbXBsZXM6IEZsb2F0MzJBcnJheSxcbiAgICBpc0xvY2tlZDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBweCA9IHN4ICsgcGxheWhlYWQgKiBzdztcbiAgICBjb25zdCBpZHggPSBNYXRoLm1pbihzYW1wbGVzLmxlbmd0aCAtIDEsIE1hdGgubWF4KDAsIE1hdGgucm91bmQocGxheWhlYWQgKiAoc2FtcGxlcy5sZW5ndGggLSAxKSkpKTtcbiAgICBjb25zdCBweSA9IGN5IC0gc2FtcGxlc1tpZHhdICogYW1wO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBUcmFpbGluZyB3YWtlXG4gICAgY29uc3Qgd2FrZVcgPSA0ODtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KHB4IC0gd2FrZVcsIDAsIHB4LCAwKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwgMjI4LCAyNTUsIDApJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgaXNMb2NrZWQgPyAncmdiYSgzNCwgMjU1LCAxMzYsIDAuMjIpJyA6ICdyZ2JhKDU2LCAyMjgsIDI1NSwgMC4yMiknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoTWF0aC5tYXgoc3gsIHB4IC0gd2FrZVcpLCB5MCArIDIsIE1hdGgubWluKHdha2VXLCBweCAtIHN4KSwgaCAtIDQpO1xuXG4gICAgLy8gQmVhbSBsaW5lXG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8ocHgsIHkwICsgNCk7XG4gICAgY3R4LmxpbmVUbyhweCwgeTAgKyBoIC0gNCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gaXNMb2NrZWQgPyAnIzIyRkY4OCcgOiAnIzM4RTRGRic7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gaXNMb2NrZWQgPyAnIzIyRkY4OCcgOiAnIzM4RTRGRic7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxMjtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBHbG93aW5nIHJpZGluZyBvcmIgb24gd2F2ZWZvcm1cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4LmFyYyhweCwgcHksIDYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xvY2tGbGFzaChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgeDogbnVtYmVyLCB5OiBudW1iZXIsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSB0aGlzLmxvY2tGbGFzaCAqIDAuMjg7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjJGRjg4JztcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHksIHcsIGgsIDE0KTtcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gU3dlZXBpbmcgaG9yaXpvbnRhbCBsb2NrLWluIGJhclxuICAgIGNvbnN0IHN3ZWVwWCA9IHggKyAoMSAtIHRoaXMubG9ja0ZsYXNoKSAqIHc7XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudChzd2VlcFggLSA3MCwgMCwgc3dlZXBYICsgMTAsIDApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDM0LCAyNTUsIDEzNiwgMCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgzNCwgMjU1LCAxMzYsIDAuODUpJyk7XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gdGhpcy5sb2NrRmxhc2g7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KE1hdGgubWF4KHgsIHN3ZWVwWCAtIDcwKSwgeSwgODAsIGgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTcGFya3MoY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zcGFya3MubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY3R4LnNhdmUoKTtcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzIyRkY4OCc7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnIzIyRkY4OCc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCBwLnNpemUgKiBhbHBoYSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcm91bmRSZWN0KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCB4OiBudW1iZXIsIHk6IG51bWJlciwgdzogbnVtYmVyLCBoOiBudW1iZXIsIHI6IG51bWJlcik6IHZvaWQge1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByLCB5KTtcbiAgICBjdHguYXJjVG8oeCArIHcsIHksIHggKyB3LCB5ICsgaCwgcik7XG4gICAgY3R4LmFyY1RvKHggKyB3LCB5ICsgaCwgeCwgeSArIGgsIHIpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcik7XG4gICAgY3R4LmFyY1RvKHgsIHksIHggKyB3LCB5LCByKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU291bmRzdGFnZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBPc2NpbGxvc2NvcGVSZW5kZXJlciB9IGZyb20gJy4vb3NjaWxsb3Njb3BlJztcbmltcG9ydCB7IEFMTF9UT09MUywgU0NFTkVTLCBUT09MX0JZX01BUkssIGZvcm1hdFNlZ21lbnRUZXh0LCBnZXRVbmxvY2tlZFRvb2xzIH0gZnJvbSAnLi9zY2VuZXMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCwgTWF0Y2hBbmFseXNpcywgUHVuY3R1YXRpb25NYXJrLCBTY3JlZW5Nb2RlLCBXYXZlZm9ybURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IGFuYWx5emVNYXRjaCwgc3ludGhlc2l6ZVdhdmVmb3JtIH0gZnJvbSAnLi93YXZlZm9ybSc7XG5cbmludGVyZmFjZSBTYXZlZFByb2dyZXNzIHtcbiAgYmVzdFNjb3JlOiBudW1iZXI7XG59XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3Byb3NlX3B1bHNlX3N0dWRpb192MSc7XG5cbmNsYXNzIFByb3NlUHVsc2VHYW1lIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBTb3VuZHN0YWdlQXVkaW8oKTtcbiAgcHJpdmF0ZSByZW5kZXJlcjogT3NjaWxsb3Njb3BlUmVuZGVyZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJvdW5kSW5kZXggPSAwOyAvLyAwLi5TQ0VORVMubGVuZ3RoLTFcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBlZGl0c0luU2NlbmUgPSAwO1xuICBwcml2YXRlIGxvY2tlZFNjZW5lQXdhcmRlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgbWFya3M6IFB1bmN0dWF0aW9uTWFya1tdID0gW107XG4gIHByaXZhdGUgc2VsZWN0ZWRTbG90ID0gMDtcblxuICBwcml2YXRlIHRhcmdldFdhdmU6IFdhdmVmb3JtRGF0YTtcbiAgcHJpdmF0ZSBwbGF5ZXJXYXZlOiBXYXZlZm9ybURhdGE7XG4gIHByaXZhdGUgbWF0Y2g6IE1hdGNoQW5hbHlzaXM7XG5cbiAgLy8gQXVkaXRpb24gcGxheWhlYWQgc3RhdGVcbiAgcHJpdmF0ZSBhdWRpdGlvbmluZyA9IGZhbHNlO1xuICBwcml2YXRlIHBsYXloZWFkID0gLTE7XG4gIHByaXZhdGUgYXVkaXRpb25EdXJhdGlvbiA9IDMuMjtcbiAgcHJpdmF0ZSBsYXN0QXVkaXRpb25TZWcgPSAtMTtcbiAgcHJpdmF0ZSBsYXN0QXVkaXRpb25TbG90ID0gLTE7XG5cbiAgLy8gVGltaW5nICYgZ2FtZXBhZCBlZGdlIHRyYWNraW5nXG4gIHByaXZhdGUgbGFzdFRzID0gMDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRvcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb25zb2xlQm90dG9tOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnZW5yZVBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjZW5lQ291bnRlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NlbmVOYW1lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtYXRjaFZhbHVlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtYXRjaEJhckZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlTnVtOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5BdWRpdGlvbjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3dhdGNoUGxheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsZWdlbmRQbGF5ZXJUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXJlY3RvclRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk5leHRTY2VuZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvc2VTdHJpcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdG9vbFJhY2s6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvb2xIaW50OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIG1vZGFsVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbENsZWFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbGVhcktpY2tlcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2xlYXJUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2xlYXJTdW1tYXJ5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB1bmxvY2tCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVubG9ja0ljb246IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVubG9ja1RpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB1bmxvY2tEZXNjOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbGVhckJvbnVzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbGVhclRvdGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db250aW51ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kYWxGaW5hbGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZpbmFsZVNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmaW5hbGVCZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXBsYXk6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuY2FudmFzID0gdGhpcy5lbDxIVE1MQ2FudmFzRWxlbWVudD4oJ2dhbWUtY2FudmFzJyk7XG4gICAgdGhpcy5odWRUb3AgPSB0aGlzLmVsKCdodWQtdG9wJyk7XG4gICAgdGhpcy5zY29wZU92ZXJsYXkgPSB0aGlzLmVsKCdzY29wZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5jb25zb2xlQm90dG9tID0gdGhpcy5lbCgnY29uc29sZS1ib3R0b20nKTtcbiAgICB0aGlzLmdlbnJlUGlsbCA9IHRoaXMuZWwoJ2dlbnJlLXBpbGwnKTtcbiAgICB0aGlzLnNjZW5lQ291bnRlciA9IHRoaXMuZWwoJ3NjZW5lLWNvdW50ZXInKTtcbiAgICB0aGlzLnNjZW5lTmFtZSA9IHRoaXMuZWwoJ3NjZW5lLW5hbWUnKTtcbiAgICB0aGlzLm1hdGNoVmFsdWUgPSB0aGlzLmVsKCdtYXRjaC12YWx1ZScpO1xuICAgIHRoaXMubWF0Y2hCYXJGaWxsID0gdGhpcy5lbCgnbWF0Y2gtYmFyLWZpbGwnKTtcbiAgICB0aGlzLnNjb3JlTnVtID0gdGhpcy5lbCgnc2NvcmUtbnVtJyk7XG4gICAgdGhpcy5idG5BdWRpdGlvbiA9IHRoaXMuZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tYXVkaXRpb24nKTtcbiAgICB0aGlzLmJ0bk11dGUgPSB0aGlzLmVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcbiAgICB0aGlzLnN3YXRjaFBsYXllciA9IHRoaXMuZWwoJ3N3YXRjaC1wbGF5ZXInKTtcbiAgICB0aGlzLmxlZ2VuZFBsYXllclRleHQgPSB0aGlzLmVsKCdsZWdlbmQtcGxheWVyLXRleHQnKTtcbiAgICB0aGlzLmRpcmVjdG9yVGV4dCA9IHRoaXMuZWwoJ2RpcmVjdG9yLXRleHQnKTtcbiAgICB0aGlzLmJ0bk5leHRTY2VuZSA9IHRoaXMuZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbmV4dC1zY2VuZScpO1xuICAgIHRoaXMucHJvc2VTdHJpcCA9IHRoaXMuZWwoJ3Byb3NlLXN0cmlwJyk7XG4gICAgdGhpcy50b29sUmFjayA9IHRoaXMuZWwoJ3Rvb2wtcmFjaycpO1xuICAgIHRoaXMudG9vbEhpbnQgPSB0aGlzLmVsKCd0b29sLWhpbnQnKTtcblxuICAgIHRoaXMubW9kYWxUaXRsZSA9IHRoaXMuZWwoJ21vZGFsLXRpdGxlJyk7XG4gICAgdGhpcy5idG5TdGFydCA9IHRoaXMuZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQnKTtcbiAgICB0aGlzLm1vZGFsQ2xlYXIgPSB0aGlzLmVsKCdtb2RhbC1jbGVhcicpO1xuICAgIHRoaXMuY2xlYXJLaWNrZXIgPSB0aGlzLmVsKCdjbGVhci1raWNrZXInKTtcbiAgICB0aGlzLmNsZWFyVGl0bGUgPSB0aGlzLmVsKCdjbGVhci10aXRsZScpO1xuICAgIHRoaXMuY2xlYXJTdW1tYXJ5ID0gdGhpcy5lbCgnY2xlYXItc3VtbWFyeScpO1xuICAgIHRoaXMudW5sb2NrQmFubmVyID0gdGhpcy5lbCgndW5sb2NrLWJhbm5lcicpO1xuICAgIHRoaXMudW5sb2NrSWNvbiA9IHRoaXMuZWwoJ3VubG9jay1pY29uJyk7XG4gICAgdGhpcy51bmxvY2tUaXRsZSA9IHRoaXMuZWwoJ3VubG9jay10aXRsZScpO1xuICAgIHRoaXMudW5sb2NrRGVzYyA9IHRoaXMuZWwoJ3VubG9jay1kZXNjJyk7XG4gICAgdGhpcy5jbGVhckJvbnVzID0gdGhpcy5lbCgnY2xlYXItYm9udXMnKTtcbiAgICB0aGlzLmNsZWFyVG90YWwgPSB0aGlzLmVsKCdjbGVhci10b3RhbCcpO1xuICAgIHRoaXMuYnRuQ29udGludWUgPSB0aGlzLmVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbnRpbnVlJyk7XG4gICAgdGhpcy5tb2RhbEZpbmFsZSA9IHRoaXMuZWwoJ21vZGFsLWZpbmFsZScpO1xuICAgIHRoaXMuZmluYWxlU2NvcmUgPSB0aGlzLmVsKCdmaW5hbGUtc2NvcmUnKTtcbiAgICB0aGlzLmZpbmFsZUJlc3QgPSB0aGlzLmVsKCdmaW5hbGUtYmVzdCcpO1xuICAgIHRoaXMuYnRuUmVwbGF5ID0gdGhpcy5lbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1yZXBsYXknKTtcblxuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgT3NjaWxsb3Njb3BlUmVuZGVyZXIodGhpcy5jYW52YXMpO1xuXG4gICAgY29uc3QgZmlyc3RTY2VuZSA9IFNDRU5FU1swXTtcbiAgICB0aGlzLm1hcmtzID0gWy4uLmZpcnN0U2NlbmUuaW5pdGlhbE1hcmtzXTtcbiAgICB0aGlzLnRhcmdldFdhdmUgPSBzeW50aGVzaXplV2F2ZWZvcm0oZmlyc3RTY2VuZS5zZWdtZW50cywgZmlyc3RTY2VuZS50YXJnZXRNYXJrcyk7XG4gICAgdGhpcy5wbGF5ZXJXYXZlID0gc3ludGhlc2l6ZVdhdmVmb3JtKGZpcnN0U2NlbmUuc2VnbWVudHMsIHRoaXMubWFya3MpO1xuICAgIHRoaXMubWF0Y2ggPSBhbmFseXplTWF0Y2godGhpcy5wbGF5ZXJXYXZlLCB0aGlzLnRhcmdldFdhdmUsIHRoaXMubWFya3MsIGZpcnN0U2NlbmUudGFyZ2V0TWFya3MpO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5oYW5kbGVSZXNpemUoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuICAgIHZvaWQgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7IGJlc3RTY29yZTogMCB9KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKHNhdmVkICYmIHR5cGVvZiBzYXZlZC5iZXN0U2NvcmUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIHRoaXMuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5iZXN0U2NvcmUsIHNhdmVkLmJlc3RTY29yZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIHZvaWQgZG9jdW1lbnQuZm9udHMucmVhZHkudGhlbigoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcbiAgICB9XG5cbiAgICB0aGlzLmxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfVxuXG4gIHByaXZhdGUgZWw8VCBleHRlbmRzIEhUTUxFbGVtZW50ID0gSFRNTEVsZW1lbnQ+KGlkOiBzdHJpbmcpOiBUIHtcbiAgICBjb25zdCBub2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghbm9kZSkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIERPTSBlbGVtZW50ICMke2lkfWApO1xuICAgIHJldHVybiBub2RlIGFzIFQ7XG4gIH1cblxuICBwcml2YXRlIGdldCBjdXJyZW50U2NlbmUoKSB7XG4gICAgcmV0dXJuIFNDRU5FU1t0aGlzLnJvdW5kSW5kZXhdO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpKTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0TmV3U2Vzc2lvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbFRpdGxlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5tb2RhbFRpdGxlKSB7XG4gICAgICAgIHRoaXMuc3RhcnROZXdTZXNzaW9uKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkF1ZGl0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydEF1ZGl0aW9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5OZXh0U2NlbmUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKDEwNDApO1xuICAgICAgdGhpcy5vcGVuQ2xlYXJNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soMTA0MCk7XG4gICAgICB0aGlzLmFkdmFuY2VUb05leHRTY2VuZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKDEwNDApO1xuICAgICAgdGhpcy5zdGFydE5ld1Nlc3Npb24oKTtcbiAgICB9KTtcblxuICAgIC8vIENsaWNrYWJsZSBiZWF0IG1hcmtlcnMgZGlyZWN0bHkgb24gdGhlIG9zY2lsbG9zY29wZSBjYW52YXNcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgY29uc3QgaGl0SWR4ID0gdGhpcy5yZW5kZXJlci5oaXRUZXN0TWFya2VyKGUuY2xpZW50WCAtIHJlY3QubGVmdCwgZS5jbGllbnRZIC0gcmVjdC50b3ApO1xuICAgICAgaWYgKGhpdElkeCA+PSAwKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gaGl0SWR4O1xuICAgICAgICB0aGlzLmN5Y2xlU2xvdChoaXRJZHgsIGUuc2hpZnRLZXkgPyAtMSA6IDEpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgY29udHJvbHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0TmV3U2Vzc2lvbigpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnY2xlYXInKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuYWR2YW5jZVRvTmV4dFNjZW5lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydE5ld1Nlc3Npb24oKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIFBsYXlpbmcgc2NyZWVuIGNvbnRyb2xzXG4gICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gKHRoaXMuc2VsZWN0ZWRTbG90IC0gMSArIHRoaXMubWFya3MubGVuZ3RoKSAlIHRoaXMubWFya3MubGVuZ3RoO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKDc2MCk7XG4gICAgICAgIHRoaXMucmVuZGVyUHJvc2VTdHJpcCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnZCcgfHwgZS5rZXkgPT09ICdEJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gKHRoaXMuc2VsZWN0ZWRTbG90ICsgMSkgJSB0aGlzLm1hcmtzLmxlbmd0aDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljayg4NDApO1xuICAgICAgICB0aGlzLnJlbmRlclByb3NlU3RyaXAoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGFydEF1ZGl0aW9uKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgaWYgKHRoaXMubWF0Y2guaXNMb2NrZWQpIHtcbiAgICAgICAgICB0aGlzLm9wZW5DbGVhck1vZGFsKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5jeWNsZVNsb3QodGhpcy5zZWxlY3RlZFNsb3QsIDEpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNicpIHtcbiAgICAgICAgY29uc3QgdG9vbElkeCA9IE51bWJlcihlLmtleSkgLSAxO1xuICAgICAgICBjb25zdCB0b29sID0gQUxMX1RPT0xTW3Rvb2xJZHhdO1xuICAgICAgICBpZiAodG9vbCAmJiB0b29sLnVubG9ja1JvdW5kIDw9IHRoaXMuY3VycmVudFNjZW5lLnJvdW5kKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc2V0U2xvdCh0aGlzLnNlbGVjdGVkU2xvdCwgdG9vbC5tYXJrKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdG9wSCA9IHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgPyA2NCA6IHRoaXMuaHVkVG9wLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmhlaWdodCArIDE2O1xuICAgIGNvbnN0IGJvdEggPSB0aGlzLmNvbnNvbGVCb3R0b20uY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKVxuICAgICAgPyAxODBcbiAgICAgIDogdGhpcy5jb25zb2xlQm90dG9tLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLmhlaWdodCArIDE2O1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKHRvcEgsIGJvdEgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlQnV0dG9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ0FVRElPJztcbiAgICB0aGlzLmJ0bk11dGUuY2xhc3NMaXN0LnRvZ2dsZSgnbXV0ZWQnLCBtdXRlZCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TmV3U2Vzc2lvbigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygxMDgwKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnJvdW5kSW5kZXggPSAwO1xuICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsQ2xlYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbEZpbmFsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNjb3BlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbnNvbGVCb3R0b20uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkU2NlbmUoMCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRTY2VuZShpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yb3VuZEluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oU0NFTkVTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgY29uc3Qgc2NlbmUgPSB0aGlzLmN1cnJlbnRTY2VuZTtcbiAgICB0aGlzLm1hcmtzID0gWy4uLnNjZW5lLmluaXRpYWxNYXJrc107XG4gICAgdGhpcy5zZWxlY3RlZFNsb3QgPSAwO1xuICAgIHRoaXMuZWRpdHNJblNjZW5lID0gMDtcbiAgICB0aGlzLmxvY2tlZFNjZW5lQXdhcmRlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RvcEF1ZGl0aW9uKCk7XG5cbiAgICB0aGlzLnRhcmdldFdhdmUgPSBzeW50aGVzaXplV2F2ZWZvcm0oc2NlbmUuc2VnbWVudHMsIHNjZW5lLnRhcmdldE1hcmtzKTtcbiAgICB0aGlzLnBsYXllcldhdmUgPSBzeW50aGVzaXplV2F2ZWZvcm0oc2NlbmUuc2VnbWVudHMsIHRoaXMubWFya3MpO1xuICAgIHRoaXMubWF0Y2ggPSBhbmFseXplTWF0Y2godGhpcy5wbGF5ZXJXYXZlLCB0aGlzLnRhcmdldFdhdmUsIHRoaXMubWFya3MsIHNjZW5lLnRhcmdldE1hcmtzKTtcbiAgICB0aGlzLnJlbmRlcmVyLnNuYXBEaXNwbGF5ZWRUbyh0aGlzLnBsYXllcldhdmUuc2FtcGxlcyk7XG5cbiAgICAvLyBVcGRhdGUgSFVEIHRleHRcbiAgICB0aGlzLmdlbnJlUGlsbC50ZXh0Q29udGVudCA9IHNjZW5lLmdlbnJlLnRvVXBwZXJDYXNlKCk7XG4gICAgdGhpcy5nZW5yZVBpbGwuY2xhc3NOYW1lID0gYGdlbnJlLXBpbGwgJHtzY2VuZS5nZW5yZX1gO1xuICAgIHRoaXMuc2NlbmVDb3VudGVyLnRleHRDb250ZW50ID0gYFNDRU5FICR7c2NlbmUucm91bmR9IC8gJHtTQ0VORVMubGVuZ3RofWA7XG4gICAgdGhpcy5zY2VuZU5hbWUudGV4dENvbnRlbnQgPSBzY2VuZS50aXRsZTtcbiAgICB0aGlzLmRpcmVjdG9yVGV4dC50ZXh0Q29udGVudCA9IHNjZW5lLmRpcmVjdG9yTm90ZTtcbiAgICB0aGlzLnNjb3JlTnVtLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuXG4gICAgdGhpcy5yZW5kZXJUb29sUmFjaygpO1xuICAgIHRoaXMucmVuZGVyUHJvc2VTdHJpcCgpO1xuICAgIHRoaXMudXBkYXRlTWF0Y2hVSSgpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGN5Y2xlU2xvdChpbmRleDogbnVtYmVyLCBkaXI6IDEgfCAtMSk6IHZvaWQge1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gdGhpcy5tYXJrcy5sZW5ndGgpIHJldHVybjtcbiAgICBjb25zdCB1bmxvY2tlZCA9IGdldFVubG9ja2VkVG9vbHModGhpcy5jdXJyZW50U2NlbmUucm91bmQpO1xuICAgIGNvbnN0IGN1ciA9IHRoaXMubWFya3NbaW5kZXhdO1xuICAgIGNvbnN0IGN1clBvcyA9IHVubG9ja2VkLmluZGV4T2YoY3VyKTtcbiAgICBjb25zdCBuZXh0UG9zID0gKGN1clBvcyArIGRpciArIHVubG9ja2VkLmxlbmd0aCkgJSB1bmxvY2tlZC5sZW5ndGg7XG4gICAgdGhpcy5zZXRTbG90KGluZGV4LCB1bmxvY2tlZFtuZXh0UG9zXSk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2xvdChpbmRleDogbnVtYmVyLCBtYXJrOiBQdW5jdHVhdGlvbk1hcmspOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gdGhpcy5tYXJrcy5sZW5ndGgpIHJldHVybjtcblxuICAgIGNvbnN0IHVubG9ja2VkID0gZ2V0VW5sb2NrZWRUb29scyh0aGlzLmN1cnJlbnRTY2VuZS5yb3VuZCk7XG4gICAgaWYgKCF1bmxvY2tlZC5pbmNsdWRlcyhtYXJrKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgd2FzTG9ja2VkID0gdGhpcy5tYXRjaC5pc0xvY2tlZDtcbiAgICB0aGlzLnNlbGVjdGVkU2xvdCA9IGluZGV4O1xuICAgIHRoaXMubWFya3NbaW5kZXhdID0gbWFyaztcbiAgICB0aGlzLmVkaXRzSW5TY2VuZSArPSAxO1xuXG4gICAgdGhpcy5wbGF5ZXJXYXZlID0gc3ludGhlc2l6ZVdhdmVmb3JtKHRoaXMuY3VycmVudFNjZW5lLnNlZ21lbnRzLCB0aGlzLm1hcmtzKTtcbiAgICB0aGlzLm1hdGNoID0gYW5hbHl6ZU1hdGNoKHRoaXMucGxheWVyV2F2ZSwgdGhpcy50YXJnZXRXYXZlLCB0aGlzLm1hcmtzLCB0aGlzLmN1cnJlbnRTY2VuZS50YXJnZXRNYXJrcyk7XG5cbiAgICBjb25zdCBzbG90SXNNaXNtYXRjaCA9ICF0aGlzLm1hdGNoLnNsb3RNYXRjaGVzW2luZGV4XTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQdW5jdHVhdGlvbkN1ZShtYXJrLCBzbG90SXNNaXNtYXRjaCk7XG5cbiAgICBpZiAodGhpcy5tYXRjaC5pc0xvY2tlZCkge1xuICAgICAgaWYgKCF3YXNMb2NrZWQpIHtcbiAgICAgICAgdGhpcy5vblNjZW5lTG9ja2VkKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChzbG90SXNNaXNtYXRjaCkge1xuICAgICAgLy8gTXVmZmxlZCBhdWRpbyBmZWVkYmFjayBwbGF5cyBicmllZmx5IGR1cmluZyBhIG1pc21hdGNoXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNdWZmbGVkTWlzbWF0Y2goKTtcbiAgICAgIHRoaXMucmVuZGVyZXIudHJpZ2dlck1pc21hdGNoUHVsc2UoKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b29sSW5mbyA9IFRPT0xfQllfTUFSS1ttYXJrXTtcbiAgICBpZiAodG9vbEluZm8pIHtcbiAgICAgIHRoaXMudG9vbEhpbnQudGV4dENvbnRlbnQgPSBgJHt0b29sSW5mby5sYWJlbH0gKCR7dG9vbEluZm8uc3ltYm9sfSk6ICR7dG9vbEluZm8ucmh5dGhtRWZmZWN0fWA7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJQcm9zZVN0cmlwKCk7XG4gICAgdGhpcy5yZW5kZXJUb29sUmFjaygpO1xuICAgIHRoaXMudXBkYXRlTWF0Y2hVSSgpO1xuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIG9uU2NlbmVMb2NrZWQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5TG9ja0luKCk7XG4gICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyTG9ja0NlbGVicmF0aW9uKHRoaXMucGxheWVyV2F2ZSk7XG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxOCk7XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLmxvY2tlZFNjZW5lQXdhcmRlZCkge1xuICAgICAgdGhpcy5sb2NrZWRTY2VuZUF3YXJkZWQgPSB0cnVlO1xuICAgICAgY29uc3QgZWZmaWNpZW5jeUJvbnVzID0gTWF0aC5tYXgoNjAsIDI2MCAtIHRoaXMuZWRpdHNJblNjZW5lICogMTIpO1xuICAgICAgY29uc3Qgc2NlbmVQb2ludHMgPSAyNTAgKyBlZmZpY2llbmN5Qm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IHNjZW5lUG9pbnRzO1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgICB0aGlzLmJlc3RTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlPFNhdmVkUHJvZ3Jlc3M+KFNBVkVfS0VZLCB7IGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLnNjb3JlTnVtLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIH1cblxuICAgIC8vIEF1dG9tYXRpY2FsbHkgc3dlZXAgYXVkaXRpb24gb25jZSBvbiBsb2NrLWluIHNvIHRoZSBwbGF5ZXIgaGVhcnMgdGhlIGZsYXdsZXNzIHJoeXRobSFcbiAgICB0aGlzLnN0YXJ0QXVkaXRpb24oKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkNsZWFyTW9kYWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnN0b3BBdWRpdGlvbigpO1xuICAgIGNvbnN0IHNjZW5lID0gdGhpcy5jdXJyZW50U2NlbmU7XG4gICAgdGhpcy5zY3JlZW4gPSAnY2xlYXInO1xuXG4gICAgdGhpcy5jbGVhcktpY2tlci50ZXh0Q29udGVudCA9IGBTQ0VORSAke3NjZW5lLnJvdW5kfSBMT0NLRUQgXHUyMDIyIDEwMCUgTUFUQ0hgO1xuICAgIHRoaXMuY2xlYXJUaXRsZS50ZXh0Q29udGVudCA9IHNjZW5lLnRpdGxlO1xuICAgIHRoaXMuY2xlYXJTdW1tYXJ5LnRleHRDb250ZW50ID0gc2NlbmUubWFzdGVyU3VtbWFyeTtcblxuICAgIGNvbnN0IGVmZmljaWVuY3lCb251cyA9IE1hdGgubWF4KDYwLCAyNjAgLSB0aGlzLmVkaXRzSW5TY2VuZSAqIDEyKTtcbiAgICB0aGlzLmNsZWFyQm9udXMudGV4dENvbnRlbnQgPSBgKyR7MjUwICsgZWZmaWNpZW5jeUJvbnVzfWA7XG4gICAgdGhpcy5jbGVhclRvdGFsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuXG4gICAgaWYgKHNjZW5lLnVubG9ja3NOZXh0KSB7XG4gICAgICBjb25zdCB1bmxvY2tlZFRvb2wgPSBUT09MX0JZX01BUktbc2NlbmUudW5sb2Nrc05leHRdO1xuICAgICAgdGhpcy51bmxvY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnVubG9ja0ljb24udGV4dENvbnRlbnQgPSB1bmxvY2tlZFRvb2wuc3ltYm9sO1xuICAgICAgdGhpcy51bmxvY2tUaXRsZS50ZXh0Q29udGVudCA9IGBUb29sIFVubG9ja2VkOiAke3VubG9ja2VkVG9vbC5sYWJlbH0gKCR7dW5sb2NrZWRUb29sLnN5bWJvbH0pYDtcbiAgICAgIHRoaXMudW5sb2NrRGVzYy50ZXh0Q29udGVudCA9IHVubG9ja2VkVG9vbC5kZXNjcmlwdGlvbjtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVubG9ja0NoaW1lKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudW5sb2NrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRoaXMuYnRuQ29udGludWUudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5yb3VuZEluZGV4IDwgU0NFTkVTLmxlbmd0aCAtIDEgPyBgTmV4dCBTY2VuZSAoJHt0aGlzLnJvdW5kSW5kZXggKyAyfS8ke1NDRU5FUy5sZW5ndGh9KWAgOiAnRmluaXNoIEJyb2FkY2FzdCc7XG5cbiAgICB0aGlzLm1vZGFsQ2xlYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUb05leHRTY2VuZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsQ2xlYXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMucm91bmRJbmRleCA8IFNDRU5FUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMubG9hZFNjZW5lKHRoaXMucm91bmRJbmRleCArIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmZpbmFsZVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgICAgdGhpcy5maW5hbGVCZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuYmVzdFNjb3JlKTtcbiAgICAgIHRoaXMubW9kYWxGaW5hbGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVbmxvY2tDaGltZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTWF0Y2hVSSgpOiB2b2lkIHtcbiAgICBjb25zdCBsb2NrZWQgPSB0aGlzLm1hdGNoLmlzTG9ja2VkO1xuICAgIHRoaXMubWF0Y2hWYWx1ZS50ZXh0Q29udGVudCA9IGxvY2tlZCA/ICcxMDAlIExPQ0snIDogYCR7dGhpcy5tYXRjaC5tYXRjaFBlcmNlbnR9JWA7XG4gICAgdGhpcy5tYXRjaFZhbHVlLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIGxvY2tlZCk7XG4gICAgdGhpcy5tYXRjaEJhckZpbGwuc3R5bGUud2lkdGggPSBgJHt0aGlzLm1hdGNoLm1hdGNoUGVyY2VudH0lYDtcbiAgICB0aGlzLm1hdGNoQmFyRmlsbC5jbGFzc0xpc3QudG9nZ2xlKCdsb2NrZWQnLCBsb2NrZWQpO1xuXG4gICAgdGhpcy5zd2F0Y2hQbGF5ZXIuY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgbG9ja2VkKTtcbiAgICB0aGlzLmxlZ2VuZFBsYXllclRleHQudGV4dENvbnRlbnQgPSBsb2NrZWQgPyAnWW91ciBQcm9zZSAoTG9ja2VkKScgOiAnWW91ciBQcm9zZSAoRGl2ZXJnZWQpJztcbiAgICB0aGlzLmNvbnNvbGVCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnbG9ja2VkJywgbG9ja2VkKTtcbiAgICB0aGlzLmJ0bk5leHRTY2VuZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhbG9ja2VkKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUHJvc2VTdHJpcCgpOiB2b2lkIHtcbiAgICBjb25zdCBzY2VuZSA9IHRoaXMuY3VycmVudFNjZW5lO1xuICAgIHRoaXMucHJvc2VTdHJpcC5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2NlbmUuc2VnbWVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNlZ1NwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBzZWdTcGFuLmNsYXNzTmFtZSA9ICdwcm9zZS1zZWcnO1xuICAgICAgc2VnU3Bhbi5kYXRhc2V0LnNlZyA9IFN0cmluZyhpKTtcbiAgICAgIHNlZ1NwYW4udGV4dENvbnRlbnQgPSBmb3JtYXRTZWdtZW50VGV4dChzY2VuZSwgaSwgdGhpcy5tYXJrcyk7XG4gICAgICB0aGlzLnByb3NlU3RyaXAuYXBwZW5kQ2hpbGQoc2VnU3Bhbik7XG5cbiAgICAgIGlmIChpIDwgdGhpcy5tYXJrcy5sZW5ndGgpIHtcbiAgICAgICAgY29uc3QgbWFyayA9IHRoaXMubWFya3NbaV07XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ3B1bmN0LXNsb3QnO1xuICAgICAgICBidG4uZGF0YXNldC5zbG90ID0gU3RyaW5nKGkpO1xuICAgICAgICBpZiAoaSA9PT0gdGhpcy5zZWxlY3RlZFNsb3QpIGJ0bi5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgICAgICBpZiAodGhpcy5tYXRjaC5pc0xvY2tlZCkge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdsb2NrZWQtYWxsJyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5tYXRjaC5zbG90TWF0Y2hlc1tpXSkge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdtYXRjaGVkLXNsb3QnKTtcbiAgICAgICAgfVxuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBUT09MX0JZX01BUktbbWFya10/LnN5bWJvbCA/PyAnXHUyNDIzJztcbiAgICAgICAgYnRuLnRpdGxlID0gYFNsb3QgJHtpICsgMX06ICR7VE9PTF9CWV9NQVJLW21hcmtdPy5sYWJlbCA/PyAnJ30gKENsaWNrIHRvIGN5Y2xlKWA7XG5cbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFNsb3QgPSBpO1xuICAgICAgICAgIHRoaXMuY3ljbGVTbG90KGksIGUuc2hpZnRLZXkgPyAtMSA6IDEpO1xuICAgICAgICB9KTtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NvbnRleHRtZW51JywgKGUpID0+IHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gaTtcbiAgICAgICAgICB0aGlzLmN5Y2xlU2xvdChpLCAtMSk7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHRoaXMucHJvc2VTdHJpcC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGVuZFNwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgZW5kU3Bhbi5jbGFzc05hbWUgPSAncHJvc2UtZW5kJztcbiAgICBlbmRTcGFuLnRleHRDb250ZW50ID0gc2NlbmUuZW5kaW5nUHVuY3R1YXRpb247XG4gICAgdGhpcy5wcm9zZVN0cmlwLmFwcGVuZENoaWxkKGVuZFNwYW4pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUb29sUmFjaygpOiB2b2lkIHtcbiAgICBjb25zdCByb3VuZCA9IHRoaXMuY3VycmVudFNjZW5lLnJvdW5kO1xuICAgIGNvbnN0IGFjdGl2ZU1hcmsgPSB0aGlzLm1hcmtzW3RoaXMuc2VsZWN0ZWRTbG90XTtcbiAgICB0aGlzLnRvb2xSYWNrLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCB0b29sIG9mIEFMTF9UT09MUykge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB0b29sLnVubG9ja1JvdW5kIDw9IHJvdW5kO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICd0b29sLWJ0bic7XG4gICAgICBidG4uZGlzYWJsZWQgPSAhdW5sb2NrZWQ7XG4gICAgICBpZiAodW5sb2NrZWQgJiYgYWN0aXZlTWFyayA9PT0gdG9vbC5tYXJrKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIH1cbiAgICAgIGJ0bi50aXRsZSA9IHVubG9ja2VkXG4gICAgICAgID8gYCR7dG9vbC5sYWJlbH06ICR7dG9vbC5kZXNjcmlwdGlvbn1gXG4gICAgICAgIDogYFVubG9ja3MgaW4gU2NlbmUgJHt0b29sLnVubG9ja1JvdW5kfWA7XG5cbiAgICAgIGNvbnN0IHN5bSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHN5bS5jbGFzc05hbWUgPSAndG9vbC1zeW0nO1xuICAgICAgc3ltLnRleHRDb250ZW50ID0gdW5sb2NrZWQgPyB0b29sLnN5bWJvbCA6ICdcdUQ4M0RcdUREMTInO1xuXG4gICAgICBjb25zdCBsYmwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBsYmwudGV4dENvbnRlbnQgPSB1bmxvY2tlZCA/IHRvb2wubGFiZWwgOiBgU2MuJHt0b29sLnVubG9ja1JvdW5kfWA7XG5cbiAgICAgIGNvbnN0IGtleSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGtleS5jbGFzc05hbWUgPSAndG9vbC1rZXknO1xuICAgICAga2V5LnRleHRDb250ZW50ID0gdG9vbC5ob3RrZXk7XG5cbiAgICAgIGJ0bi5hcHBlbmRDaGlsZChzeW0pO1xuICAgICAgYnRuLmFwcGVuZENoaWxkKGxibCk7XG4gICAgICBpZiAodW5sb2NrZWQpIGJ0bi5hcHBlbmRDaGlsZChrZXkpO1xuXG4gICAgICBpZiAodW5sb2NrZWQpIHtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLnNldFNsb3QodGhpcy5zZWxlY3RlZFNsb3QsIHRvb2wubWFyayk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnRvb2xSYWNrLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0YXJ0QXVkaXRpb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGl0aW9uaW5nID0gdHJ1ZTtcbiAgICB0aGlzLnBsYXloZWFkID0gMDtcbiAgICB0aGlzLmxhc3RBdWRpdGlvblNlZyA9IC0xO1xuICAgIHRoaXMubGFzdEF1ZGl0aW9uU2xvdCA9IC0xO1xuICAgIHRoaXMuYXVkaXRpb25EdXJhdGlvbiA9IDIuNiArIHRoaXMuY3VycmVudFNjZW5lLnNlZ21lbnRzLmxlbmd0aCAqIDAuMjg7XG4gICAgdGhpcy5idG5BdWRpdGlvbi5jbGFzc0xpc3QuYWRkKCdhdWRpdGlvbi1hY3RpdmUnKTtcbiAgICB0aGlzLmJ0bkF1ZGl0aW9uLnRleHRDb250ZW50ID0gJ1x1MjVBMCBQbGF5aW5nJztcbiAgfVxuXG4gIHByaXZhdGUgc3RvcEF1ZGl0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaXRpb25pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnBsYXloZWFkID0gLTE7XG4gICAgdGhpcy5sYXN0QXVkaXRpb25TZWcgPSAtMTtcbiAgICB0aGlzLmxhc3RBdWRpdGlvblNsb3QgPSAtMTtcbiAgICB0aGlzLmJ0bkF1ZGl0aW9uLmNsYXNzTGlzdC5yZW1vdmUoJ2F1ZGl0aW9uLWFjdGl2ZScpO1xuICAgIHRoaXMuYnRuQXVkaXRpb24udGV4dENvbnRlbnQgPSAnXHUyNUI2IEF1ZGl0aW9uJztcbiAgICB0aGlzLmhpZ2hsaWdodEF1ZGl0aW9uRWxlbWVudHMoLTEsIC0xKTtcbiAgfVxuXG4gIHByaXZhdGUgaGlnaGxpZ2h0QXVkaXRpb25FbGVtZW50cyhzZWdJZHg6IG51bWJlciwgc2xvdElkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2VncyA9IHRoaXMucHJvc2VTdHJpcC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLnByb3NlLXNlZycpO1xuICAgIHNlZ3MuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ3BsYXlpbmcnLCBOdW1iZXIoZWwuZGF0YXNldC5zZWcpID09PSBzZWdJZHgpO1xuICAgIH0pO1xuICAgIGNvbnN0IHNsb3RzID0gdGhpcy5wcm9zZVN0cmlwLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcucHVuY3Qtc2xvdCcpO1xuICAgIHNsb3RzLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdwbGF5aW5nJywgTnVtYmVyKGVsLmRhdGFzZXQuc2xvdCkgPT09IHNsb3RJZHgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTZW50ZW5jZUxlbmd0aEF0KHNlZ0lkeDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBsZXQgc3RhcnQgPSBzZWdJZHg7XG4gICAgd2hpbGUgKHN0YXJ0ID4gMCAmJiB0aGlzLm1hcmtzW3N0YXJ0IC0gMV0gIT09ICcuJykge1xuICAgICAgc3RhcnQtLTtcbiAgICB9XG4gICAgbGV0IGVuZCA9IHNlZ0lkeDtcbiAgICB3aGlsZSAoZW5kIDwgdGhpcy5tYXJrcy5sZW5ndGggJiYgdGhpcy5tYXJrc1tlbmRdICE9PSAnLicpIHtcbiAgICAgIGVuZCsrO1xuICAgIH1cbiAgICByZXR1cm4gZW5kIC0gc3RhcnQgKyAxO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwQXVkaXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5hdWRpdGlvbmluZykgcmV0dXJuO1xuXG4gICAgdGhpcy5wbGF5aGVhZCArPSBkdCAvIHRoaXMuYXVkaXRpb25EdXJhdGlvbjtcbiAgICBpZiAodGhpcy5wbGF5aGVhZCA+PSAxKSB7XG4gICAgICB0aGlzLnN0b3BBdWRpdGlvbigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFRyaWdnZXIgc2VnbWVudCB0b25lcyBhcyBwbGF5aGVhZCBlbnRlcnMgZWFjaCBjbGF1c2VcbiAgICBjb25zdCBib3VuZHMgPSB0aGlzLnBsYXllcldhdmUuc2VnbWVudEJvdW5kcztcbiAgICBsZXQgYWN0aXZlU2VnID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRoaXMucGxheWhlYWQgPj0gYm91bmRzW2ldLnN0YXJ0ICYmIHRoaXMucGxheWhlYWQgPD0gYm91bmRzW2ldLmVuZCArIDFlLTQpIHtcbiAgICAgICAgYWN0aXZlU2VnID0gaTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGFjdGl2ZVNlZyAhPT0gdGhpcy5sYXN0QXVkaXRpb25TZWcpIHtcbiAgICAgIHRoaXMubGFzdEF1ZGl0aW9uU2VnID0gYWN0aXZlU2VnO1xuICAgICAgY29uc3Qgc2VudExlbiA9IHRoaXMuZ2V0U2VudGVuY2VMZW5ndGhBdChhY3RpdmVTZWcpO1xuICAgICAgY29uc3QgbG9jYWxNaXNtYXRjaCA9XG4gICAgICAgIChhY3RpdmVTZWcgPCB0aGlzLm1hdGNoLnNsb3RNYXRjaGVzLmxlbmd0aCAmJiAhdGhpcy5tYXRjaC5zbG90TWF0Y2hlc1thY3RpdmVTZWddKSB8fFxuICAgICAgICAoYWN0aXZlU2VnID4gMCAmJiAhdGhpcy5tYXRjaC5zbG90TWF0Y2hlc1thY3RpdmVTZWcgLSAxXSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGF1c2VUb25lKGFjdGl2ZVNlZywgc2VudExlbiwgdGhpcy5jdXJyZW50U2NlbmUuZ2VucmUsICF0aGlzLm1hdGNoLmlzTG9ja2VkICYmIGxvY2FsTWlzbWF0Y2gpO1xuICAgICAgdGhpcy5oaWdobGlnaHRBdWRpdGlvbkVsZW1lbnRzKGFjdGl2ZVNlZywgdGhpcy5sYXN0QXVkaXRpb25TbG90KTtcbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIHB1bmN0dWF0aW9uIGN1ZXMgYXMgcGxheWhlYWQgY3Jvc3NlcyBlYWNoIGJlYXQgbWFya2VyXG4gICAgY29uc3Qgc2xvdFBvc2l0aW9ucyA9IHRoaXMucGxheWVyV2F2ZS5zbG90UG9zaXRpb25zO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2xvdFBvc2l0aW9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHRoaXMucGxheWhlYWQgPj0gc2xvdFBvc2l0aW9uc1tpXSAmJiB0aGlzLmxhc3RBdWRpdGlvblNsb3QgPCBpKSB7XG4gICAgICAgIHRoaXMubGFzdEF1ZGl0aW9uU2xvdCA9IGk7XG4gICAgICAgIGNvbnN0IHNsb3RNaXNtYXRjaCA9ICF0aGlzLm1hdGNoLnNsb3RNYXRjaGVzW2ldO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlQdW5jdHVhdGlvbkN1ZSh0aGlzLm1hcmtzW2ldLCBzbG90TWlzbWF0Y2gpO1xuICAgICAgICBpZiAoc2xvdE1pc21hdGNoKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5TXVmZmxlZE1pc21hdGNoKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5oaWdobGlnaHRBdWRpdGlvbkVsZW1lbnRzKGFjdGl2ZVNlZywgaSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBpZiAoIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzICYmIHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IEJvb2xlYW4ocHJlc3NlZFtpZHhdICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9uc1tpZHhdKTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICB0aGlzLnN0YXJ0TmV3U2Vzc2lvbigpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdjbGVhcicgJiYgKGp1c3RQcmVzc2VkKDApIHx8IGp1c3RQcmVzc2VkKDkpKSkge1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0U2NlbmUoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCg5KSkpIHtcbiAgICAgIHRoaXMuc3RhcnROZXdTZXNzaW9uKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMTQpKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRTbG90ID0gKHRoaXMuc2VsZWN0ZWRTbG90IC0gMSArIHRoaXMubWFya3MubGVuZ3RoKSAlIHRoaXMubWFya3MubGVuZ3RoO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKDc2MCk7XG4gICAgICAgIHRoaXMucmVuZGVyUHJvc2VTdHJpcCgpO1xuICAgICAgfSBlbHNlIGlmIChqdXN0UHJlc3NlZCgxNSkpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFNsb3QgPSAodGhpcy5zZWxlY3RlZFNsb3QgKyAxKSAlIHRoaXMubWFya3MubGVuZ3RoO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKDg0MCk7XG4gICAgICAgIHRoaXMucmVuZGVyUHJvc2VTdHJpcCgpO1xuICAgICAgfSBlbHNlIGlmIChqdXN0UHJlc3NlZCgwKSkge1xuICAgICAgICBpZiAodGhpcy5tYXRjaC5pc0xvY2tlZCkgdGhpcy5vcGVuQ2xlYXJNb2RhbCgpO1xuICAgICAgICBlbHNlIHRoaXMuY3ljbGVTbG90KHRoaXMuc2VsZWN0ZWRTbG90LCAxKTtcbiAgICAgIH0gZWxzZSBpZiAoanVzdFByZXNzZWQoMSkpIHtcbiAgICAgICAgdGhpcy5jeWNsZVNsb3QodGhpcy5zZWxlY3RlZFNsb3QsIC0xKTtcbiAgICAgIH0gZWxzZSBpZiAoanVzdFByZXNzZWQoMikgfHwganVzdFByZXNzZWQoMykpIHtcbiAgICAgICAgdGhpcy5zdGFydEF1ZGl0aW9uKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBwcmVzc2VkO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgdGhpcy5zdGVwQXVkaXRpb24oY2xhbXBlZER0KTtcblxuICAgIGNvbnN0IHJlbmRlcklucHV0ID0ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGdlbnJlOiB0aGlzLmN1cnJlbnRTY2VuZS5nZW5yZSxcbiAgICAgIHRhcmdldFdhdmU6IHRoaXMudGFyZ2V0V2F2ZSxcbiAgICAgIHBsYXllcldhdmU6IHRoaXMucGxheWVyV2F2ZSxcbiAgICAgIG1hdGNoOiB0aGlzLm1hdGNoLFxuICAgICAgbWFya3M6IHRoaXMubWFya3MsXG4gICAgICBzZWxlY3RlZFNsb3Q6IHRoaXMuc2VsZWN0ZWRTbG90LFxuICAgICAgcGxheWhlYWQ6IHRoaXMucGxheWhlYWQsXG4gICAgfTtcblxuICAgIHRoaXMucmVuZGVyZXIudXBkYXRlKGNsYW1wZWREdCwgcmVuZGVySW5wdXQpO1xuICAgIHRoaXMucmVuZGVyZXIucmVuZGVyKHJlbmRlcklucHV0KTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9ICh0czogbnVtYmVyKTogdm9pZCA9PiB7XG4gICAgY29uc3QgZHQgPSAodHMgLSB0aGlzLmxhc3RUcykgLyAxMDAwO1xuICAgIHRoaXMubGFzdFRzID0gdHM7XG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5zdGVwKGR0KTtcbiAgICB9XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBzY2VuZSA9IHRoaXMuY3VycmVudFNjZW5lO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBiZXN0U2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICByb3VuZDogc2NlbmUucm91bmQsXG4gICAgICB0b3RhbFJvdW5kczogU0NFTkVTLmxlbmd0aCxcbiAgICAgIHNjZW5lVGl0bGU6IHNjZW5lLnRpdGxlLFxuICAgICAgZ2VucmU6IHNjZW5lLmdlbnJlLFxuICAgICAgbWF0Y2hQZXJjZW50OiB0aGlzLm1hdGNoLm1hdGNoUGVyY2VudCxcbiAgICAgIGlzTG9ja2VkOiB0aGlzLm1hdGNoLmlzTG9ja2VkLFxuICAgICAgc2VsZWN0ZWRTbG90OiB0aGlzLnNlbGVjdGVkU2xvdCxcbiAgICAgIG1hcmtzOiBbLi4udGhpcy5tYXJrc10sXG4gICAgICB1bmxvY2tlZFRvb2xzOiBnZXRVbmxvY2tlZFRvb2xzKHNjZW5lLnJvdW5kKSxcbiAgICAgIGF1ZGl0aW9uaW5nOiB0aGlzLmF1ZGl0aW9uaW5nLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHNlbGVjdGVkU2xvdDogdGhpcy5zZWxlY3RlZFNsb3QsXG4gICAgICAgIGVkaXRzOiB0aGlzLmVkaXRzSW5TY2VuZSxcbiAgICAgICAgbWF0Y2hQZXJjZW50OiB0aGlzLm1hdGNoLm1hdGNoUGVyY2VudCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc2VsZi5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIH0sXG4gICAgICBzZXRTbG90KGluZGV4OiBudW1iZXIsIG1hcms6IFB1bmN0dWF0aW9uTWFyaykge1xuICAgICAgICBzZWxmLnNldFNsb3QoaW5kZXgsIG1hcmspO1xuICAgICAgfSxcbiAgICAgIHNvbHZlU2NlbmUoKSB7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHNlbGYuY3VycmVudFNjZW5lLnRhcmdldE1hcmtzO1xuICAgICAgICB0YXJnZXQuZm9yRWFjaCgobSwgaSkgPT4gc2VsZi5zZXRTbG90KGksIG0pKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEF1ZGl0aW9uKCkge1xuICAgICAgICBzZWxmLnN0YXJ0QXVkaXRpb24oKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICB9XG59XG5cbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdET01Db250ZW50TG9hZGVkJywgKCkgPT4ge1xuICBuZXcgUHJvc2VQdWxzZUdhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFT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bkM7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxNQUNiLGNBQWM7QUFBQSxJQUNoQjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGVBQWtELE9BQU87QUFBQSxJQUNwRSxVQUFVLElBQUksQ0FBQyxNQUFNLENBQUMsRUFBRSxNQUFNLENBQUMsQ0FBQztBQUFBLEVBQ2xDO0FBRU8sTUFBTSxTQUFzQjtBQUFBLElBQ2pDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixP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
