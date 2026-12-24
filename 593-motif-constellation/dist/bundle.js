(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-h9jKoL/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-h9jKoL/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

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

  // src/audioManager.ts
  var StarChartAudio = class {
    audio;
    bgmLoaded = false;
    bgmStarted = false;
    loadPromise = null;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.75,
        muteStorageKey: "motif-constellation-muted",
        defaultSfxMinGapMs: 40
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.loadPromise) {
        this.loadPromise = this.audio.load({ bgm: "assets/audio/bgm_starchart.mp3" }).then((res) => {
          this.bgmLoaded = res.loaded.includes("bgm");
          if (this.bgmLoaded && !this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.9, fadeMs: 900 });
          }
        }).catch(() => {
        });
      } else if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.9, fadeMs: 900 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    playSelect() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      overtone.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.09);
      overtone.frequency.setValueAtTime(1174.66, now);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.28);
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.05, now);
      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(out);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.3);
      overtone.stop(now + 0.3);
    }
    playLinkSuccess(stepIndex) {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const baseNotes = [523.25, 659.25, 783.99, 1046.5];
      const root = baseNotes[Math.min(stepIndex, baseNotes.length - 1)];
      const notes = [root, root * 1.25, root * 1.5];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 2 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.16 - idx * 0.02, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.55);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.58);
      });
    }
    playMismatch() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc1.type = "triangle";
      osc2.type = "sine";
      osc1.frequency.setValueAtTime(196, now);
      osc1.frequency.exponentialRampToValueAtTime(155, now + 0.22);
      osc2.frequency.setValueAtTime(185, now);
      osc2.frequency.exponentialRampToValueAtTime(146, now + 0.22);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(480, now);
      gain.gain.setValueAtTime(1e-4, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(1e-4, now + 0.28);
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.3);
      osc2.stop(now + 0.3);
    }
    playHintPulse() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const freqs = [440, 659.25, 880];
      freqs.forEach((f, i) => {
        const t = now + i * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.45);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }
    playConstellationComplete() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const chord = [392, 493.88, 587.33, 739.99, 987.77, 1174.66];
      chord.forEach((freq, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 0.95);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 1);
      });
    }
    playVictoryFanfare() {
      const ctx = this.audio.context;
      const out = this.audio.sfxGain;
      if (!ctx || !out || this.audio.isMuted()) return;
      const now = ctx.currentTime;
      const arpeggio = [261.63, 329.63, 392, 493.88, 587.33, 783.99, 1046.5];
      arpeggio.forEach((freq, i) => {
        const t = now + i * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(1e-4, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(1e-4, t + 1.35);
        osc.connect(gain);
        gain.connect(out);
        osc.start(t);
        osc.stop(t + 1.4);
      });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenes/ChartScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/storyData.ts
  var MOTIFS = {
    compass: {
      id: "compass",
      name: "Broken Compass",
      spriteKey: "icon_compass",
      spritePath: "assets/sprites/icon_compass.png",
      colorHex: "#5eead4",
      colorInt: 6220500,
      arcSummary: "Lost Direction \u2192 Self-Reliance & Inner Truth",
      themeLabel: "Self-Reliance & Inner Truth",
      epigraph: "\u201CWhen every borrowed needle fails to point north, the traveler discovers that direction was never kept in brass\u2014it was waiting inside the resolve to keep walking.\u201D",
      insight: "Across the four chapters, the broken compass transforms from a symbol of helplessness into a reminder that authentic guidance comes from within.",
      choices: [
        {
          id: "compass-self-reliance",
          title: "Self-Reliance & Inner Truth",
          description: "Moving from lost direction toward trusting one\u2019s own judgment and inner north.",
          correct: true,
          hint: ""
        },
        {
          id: "compass-greed",
          title: "Material Greed & Ambition",
          description: "Obsessing over antique heirlooms and the pursuit of hidden treasure.",
          correct: false,
          hint: "Re-read how Mara feels about the compass in Chapters III and IV: she stops relying on the broken needle and steers by her own bearings."
        },
        {
          id: "compass-fate",
          title: "Inevitable Doom & Regret",
          description: "Accepting that a damaged past makes every future voyage impossible.",
          correct: false,
          hint: "Notice how the mood shifts in Chapter IV\u2014the compass is no longer a sign of ruin, but a quiet tribute to her own navigation."
        }
      ]
    },
    fog: {
      id: "fog",
      name: "Rising Fog",
      spriteKey: "icon_fog",
      spritePath: "assets/sprites/icon_fog.png",
      colorHex: "#c4b5fd",
      colorInt: 12891645,
      arcSummary: "Uncertainty \u2192 Hidden Secrets & Clarity",
      themeLabel: "Hidden Secrets & Clarity",
      epigraph: "\u201CWhat the mist conceals is never emptiness; stand still long enough to watch it lift, and every blurred outline becomes a truth you were finally ready to see.\u201D",
      insight: "The rising fog begins as bewildering uncertainty, deepens into unspoken secrets, and clears at last into hard-won clarity.",
      choices: [
        {
          id: "fog-weather",
          title: "The Harshness of Nature",
          description: "A purely physical storm showing how fragile travelers are against cold climates.",
          correct: false,
          hint: "Look past the weather itself\u2014each time the fog moves, it mirrors what is hidden or revealed in the story\u2019s secrets."
        },
        {
          id: "fog-clarity",
          title: "Hidden Secrets & Clarity",
          description: "Moving through uncertainty and obscured truths until understanding breaks clear.",
          correct: true,
          hint: ""
        },
        {
          id: "fog-isolation",
          title: "Eternal Loneliness",
          description: "A permanent barrier proving people can never truly understand one another.",
          correct: false,
          hint: "In Chapter IV, the fog does not stay forever\u2014it parts to reveal the harbor lights and the truth waiting beneath."
        }
      ]
    },
    cage: {
      id: "cage",
      name: "Unlocked Cage",
      spriteKey: "icon_cage",
      spritePath: "assets/sprites/icon_cage.png",
      colorHex: "#fda4af",
      colorInt: 16622767,
      arcSummary: "Fear of Freedom \u2192 Courage & Liberation",
      themeLabel: "Courage & Liberation",
      epigraph: "\u201CAn unlatched door is only half of freedom; the truer half is the quiet courage to step past familiar bars into an uncharted sky.\u201D",
      insight: "The unlocked cage shifts from anxious hesitation inside familiar walls to the bold, joyful courage of stepping into liberation.",
      choices: [
        {
          id: "cage-courage",
          title: "Courage & Liberation",
          description: "Overcoming the fear of the unknown to claim freedom once the latch is open.",
          correct: true,
          hint: ""
        },
        {
          id: "cage-betrayal",
          title: "Betrayal & Carelessness",
          description: "Blaming others for forgetting to lock valuable possessions safely away.",
          correct: false,
          hint: "Consider why the finch\u2014and Mara herself\u2014hesitates at the open latch in Chapter I before finally soaring in Chapter IV."
        },
        {
          id: "cage-nostalgia",
          title: "Longing for Captivity",
          description: "Believing that staying sheltered inside gilded bars is always wiser than leaving.",
          correct: false,
          hint: "Check Chapter IV: the cage is left behind with a joyful leap into the morning wind, not regret."
        }
      ]
    }
  };
  var MOTIF_ORDER = ["compass", "fog", "cage"];
  var CHAPTERS = [
    {
      index: 0,
      numeral: "I",
      title: "The Departure",
      excerptHtml: 'At dawn Mara stared at her grandfather\u2019s <span class="motif-term compass">broken compass</span>, its bent needle trembling uselessly in her palm. Outside the pier, <span class="motif-term fog">rising fog</span> swallowed the horizon before the ferry even cast off. On the bench beside her sat an <span class="motif-term cage">unlocked cage</span>, its finch clinging to the perch despite the open door.',
      emotionalContext: {
        compass: "Lost Direction \u2014 Helpless without a working guide",
        fog: "Uncertainty \u2014 Blinded by an unreadable future",
        cage: "Fear of Freedom \u2014 Hesitating despite an open door"
      }
    },
    {
      index: 1,
      numeral: "II",
      title: "The Crossing",
      excerptHtml: 'Midway across the strait, the <span class="motif-term fog">rising fog</span> curled through the rigging like whispered confessions no one dared speak aloud. Mara tapped the cracked glass of the <span class="motif-term compass">broken compass</span>, wondering whether every old map hid a flaw. Below deck, the <span class="motif-term cage">unlocked cage</span> swayed with the swell, its brass latch clinking an uneasy invitation.',
      emotionalContext: {
        compass: "Doubt \u2014 Questioning inherited paths and old tools",
        fog: "Hidden Secrets \u2014 Sensing truths veiled just out of sight",
        cage: "Restlessness \u2014 Hearing the quiet pull of change"
      }
    },
    {
      index: 2,
      numeral: "III",
      title: "The Turning Point",
      excerptHtml: 'When the lanterns guttered, Mara slipped the <span class="motif-term compass">broken compass</span> into her coat and read the constellations by eye instead. Through a sudden rift in the <span class="motif-term fog">rising fog</span>, the lighthouse keeper\u2019s true signal flashed across the dark water. Beside her boots, the finch hopped onto the sill of the <span class="motif-term cage">unlocked cage</span>, testing the salt wind.',
      emotionalContext: {
        compass: "Awakening \u2014 Setting aside the broken needle to trust her own eyes",
        fog: "Glimpse of Truth \u2014 A sudden rift parting the mystery",
        cage: "Threshold \u2014 Poised at the edge of a brave leap"
      }
    },
    {
      index: 3,
      numeral: "IV",
      title: "The Arrival",
      excerptHtml: 'As the bow touched stone, the <span class="motif-term fog">rising fog</span> lifted in silver ribbons, leaving the harbor luminous and unmistakable. Mara left the <span class="motif-term cage">unlocked cage</span> empty on the quay as the finch spiraled boldly into the bright morning sky. Smiling, she hung the <span class="motif-term compass">broken compass</span> on a post\u2014proof she had found her own north.',
      emotionalContext: {
        compass: "Self-Reliance \u2014 Guided by inner truth, not borrowed brass",
        fog: "Clarity \u2014 Concealed truths revealed in full light",
        cage: "Liberation \u2014 Stepping boldly into hard-won freedom"
      }
    }
  ];
  var DEG = Math.PI / 180;
  var STAR_NODES = [
    // Chapter I (Top-Left: 180°..270°)
    { id: "compass-0", motifId: "compass", chapterIndex: 0, orbitRadiusFactor: 0.78, orbitAngleRad: 205 * DEG },
    { id: "fog-0", motifId: "fog", chapterIndex: 0, orbitRadiusFactor: 0.52, orbitAngleRad: 235 * DEG },
    { id: "cage-0", motifId: "cage", chapterIndex: 0, orbitRadiusFactor: 0.8, orbitAngleRad: 254 * DEG },
    // Chapter II (Top-Right: 270°..360°)
    { id: "compass-1", motifId: "compass", chapterIndex: 1, orbitRadiusFactor: 0.76, orbitAngleRad: 292 * DEG },
    { id: "fog-1", motifId: "fog", chapterIndex: 1, orbitRadiusFactor: 0.5, orbitAngleRad: 325 * DEG },
    { id: "cage-1", motifId: "cage", chapterIndex: 1, orbitRadiusFactor: 0.8, orbitAngleRad: 344 * DEG },
    // Chapter III (Bottom-Right: 0°..90°)
    { id: "compass-2", motifId: "compass", chapterIndex: 2, orbitRadiusFactor: 0.78, orbitAngleRad: 22 * DEG },
    { id: "fog-2", motifId: "fog", chapterIndex: 2, orbitRadiusFactor: 0.52, orbitAngleRad: 52 * DEG },
    { id: "cage-2", motifId: "cage", chapterIndex: 2, orbitRadiusFactor: 0.8, orbitAngleRad: 74 * DEG },
    // Chapter IV (Bottom-Left: 90°..180°)
    { id: "compass-3", motifId: "compass", chapterIndex: 3, orbitRadiusFactor: 0.78, orbitAngleRad: 112 * DEG },
    { id: "fog-3", motifId: "fog", chapterIndex: 3, orbitRadiusFactor: 0.5, orbitAngleRad: 142 * DEG },
    { id: "cage-3", motifId: "cage", chapterIndex: 3, orbitRadiusFactor: 0.8, orbitAngleRad: 164 * DEG }
  ];
  function getStarNodeById(id) {
    return STAR_NODES.find((n) => n.id === id);
  }

  // src/scenes/ChartScene.ts
  var ChartScene = class extends import_phaser.default.Scene {
    callbacks;
    bgImage;
    starfieldGfx;
    radarGfx;
    linesGfx;
    fxGfx;
    quadrantLabels = [];
    bgStars = [];
    particles = [];
    nodeVisuals = /* @__PURE__ */ new Map();
    links = [];
    completedMotifs = /* @__PURE__ */ new Set();
    mappedMotifs = /* @__PURE__ */ new Set();
    selectedNodeId = null;
    draggingFromId = null;
    pointerWorld = { x: 0, y: 0 };
    isPointerDown = false;
    chartCenter = { x: 640, y: 360 };
    chartRadius = 220;
    interactiveEnabled = false;
    simTime = 0;
    hintPair = null;
    mismatchFlash = null;
    focusedNodeIndex = 0;
    lastGamepadPoll = 0;
    prevGamepadButtons = { a: false, x: false, left: false, right: false };
    resizeHandler;
    constructor() {
      super({ key: "ChartScene" });
    }
    setCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      this.load.image("starchart_bg", "assets/backgrounds/starchart_bg.png");
      for (const motifId of MOTIF_ORDER) {
        const m = MOTIFS[motifId];
        this.load.image(m.spriteKey, m.spritePath);
      }
    }
    create() {
      this.links = [];
      this.completedMotifs.clear();
      this.mappedMotifs.clear();
      this.selectedNodeId = null;
      this.draggingFromId = null;
      this.isPointerDown = false;
      this.hintPair = null;
      this.mismatchFlash = null;
      this.particles = [];
      this.nodeVisuals.clear();
      this.quadrantLabels = [];
      this.simTime = 0;
      this.focusedNodeIndex = 0;
      this.bgImage = this.add.image(0, 0, "starchart_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.starfieldGfx = this.add.graphics().setDepth(1);
      this.radarGfx = this.add.graphics().setDepth(2);
      this.linesGfx = this.add.graphics().setDepth(4);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.bgStars = [];
      let seed = 4219;
      const rand = () => {
        seed = seed * 16807 % 2147483647;
        return (seed - 1) / 2147483646;
      };
      const palette = [16777215, 14412542, 15190394, 12891645, 10090212];
      for (let i = 0; i < 110; i++) {
        this.bgStars.push({
          nx: rand(),
          ny: rand(),
          radius: 0.7 + rand() * 1.6,
          baseAlpha: 0.18 + rand() * 0.58,
          speed: 0.7 + rand() * 2.2,
          phase: rand() * Math.PI * 2,
          color: palette[Math.floor(rand() * palette.length)]
        });
      }
      for (let i = 0; i < 4; i++) {
        const lbl = this.add.text(0, 0, CHAPTERS[i].numeral, {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "18px",
          fontStyle: "bold",
          color: "#e7c97a"
        }).setOrigin(0.5).setAlpha(0.72).setDepth(3);
        this.quadrantLabels.push(lbl);
      }
      for (const nodeData of STAR_NODES) {
        const motif = MOTIFS[nodeData.motifId];
        const container = this.add.container(0, 0).setDepth(6);
        const halo = this.add.circle(0, 0, 28, motif.colorInt, 0.16);
        const ring = this.add.circle(0, 0, 24, 593182, 0.78);
        ring.setStrokeStyle(1.8, motif.colorInt, 0.65);
        const sprite = this.add.image(0, 0, motif.spriteKey).setOrigin(0.5);
        const badgeText = this.add.text(16, 16, CHAPTERS[nodeData.chapterIndex].numeral, {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#f8faff",
          backgroundColor: "#0c132d",
          padding: { left: 4, right: 4, top: 1, bottom: 1 }
        }).setOrigin(0.5);
        container.add([halo, ring, sprite, badgeText]);
        container.setInteractive(new import_phaser.default.Geom.Circle(0, 0, 32), import_phaser.default.Geom.Circle.Contains);
        if (container.input) {
          container.input.cursor = "pointer";
        }
        container.on("pointerdown", (pointer) => {
          if (!this.interactiveEnabled) return;
          this.pointerWorld.x = pointer.x;
          this.pointerWorld.y = pointer.y;
          this.isPointerDown = true;
          this.handleNodePointerDown(nodeData);
        });
        container.on("pointerover", () => {
          if (!this.interactiveEnabled) return;
          this.callbacks?.onChapterFocus(nodeData.chapterIndex);
          this.tweens.add({
            targets: sprite,
            scale: (this.nodeVisuals.get(nodeData.id)?.baseScale ?? 0.16) * 1.16,
            duration: 130,
            ease: "Sine.easeOut"
          });
        });
        container.on("pointerout", () => {
          const nv = this.nodeVisuals.get(nodeData.id);
          if (!nv) return;
          this.tweens.add({
            targets: sprite,
            scale: nv.baseScale,
            duration: 150,
            ease: "Sine.easeOut"
          });
        });
        this.nodeVisuals.set(nodeData.id, {
          data: nodeData,
          container,
          halo,
          ring,
          sprite,
          badgeText,
          x: 0,
          y: 0,
          baseScale: 0.16,
          wobbleUntil: 0,
          amberUntil: 0
        });
      }
      this.input.on("pointermove", (pointer) => {
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
      });
      this.input.on("pointerup", (pointer) => {
        if (!this.interactiveEnabled) return;
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        const wasDragging = this.draggingFromId;
        this.isPointerDown = false;
        this.draggingFromId = null;
        if (wasDragging) {
          const dropTarget = this.findNodeAtPoint(pointer.x, pointer.y, 40);
          if (dropTarget && dropTarget.id !== wasDragging) {
            this.attemptLink(wasDragging, dropTarget.id);
            this.setSelectedNode(null);
          }
        }
      });
      this.input.on("pointerdown", (pointer, currentlyOver) => {
        if (!this.interactiveEnabled) return;
        this.pointerWorld.x = pointer.x;
        this.pointerWorld.y = pointer.y;
        if (currentlyOver.length === 0 && this.selectedNodeId) {
          this.setSelectedNode(null);
        }
      });
      this.layout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.callbacks?.onSceneReady();
    }
    setInteractiveEnabled(enabled) {
      this.interactiveEnabled = enabled;
      if (!enabled) {
        this.setSelectedNode(null);
        this.draggingFromId = null;
        this.isPointerDown = false;
      }
    }
    markMotifMapped(motifId) {
      this.mappedMotifs.add(motifId);
      for (const nv of this.nodeVisuals.values()) {
        if (nv.data.motifId === motifId) {
          this.spawnBurst(nv.x, nv.y, MOTIFS[motifId].colorInt, 14);
        }
      }
    }
    resetChart() {
      this.links = [];
      this.completedMotifs.clear();
      this.mappedMotifs.clear();
      this.selectedNodeId = null;
      this.draggingFromId = null;
      this.isPointerDown = false;
      this.hintPair = null;
      this.mismatchFlash = null;
      this.particles = [];
      for (const nv of this.nodeVisuals.values()) {
        nv.wobbleUntil = 0;
        nv.amberUntil = 0;
      }
      this.callbacks?.onNodeSelected(null);
    }
    getSelectedNodeId() {
      return this.selectedNodeId;
    }
    getLinksCount() {
      return this.links.length;
    }
    getLinksForMotif(motifId) {
      return this.links.filter((l) => l.motifId === motifId).length;
    }
    getChartCenter() {
      return { ...this.chartCenter };
    }
    triggerPulseHint() {
      if (!this.interactiveEnabled) return false;
      const pair = this.findNextHintPair();
      if (!pair) return false;
      this.hintPair = {
        fromId: pair.from.id,
        toId: pair.to.id,
        startedAt: this.simTime,
        expiresAt: this.simTime + 3.4
      };
      this.callbacks?.onHintTriggered(pair.from, pair.to);
      return true;
    }
    attemptLink(fromId, toId) {
      if (fromId === toId) return false;
      const fromNode = getStarNodeById(fromId);
      const toNode = getStarNodeById(toId);
      if (!fromNode || !toNode) return false;
      if (fromNode.motifId !== toNode.motifId) {
        this.triggerMismatchFeedback(fromNode, toNode);
        return false;
      }
      const exists = this.links.some(
        (l) => l.fromNodeId === fromId && l.toNodeId === toId || l.fromNodeId === toId && l.toNodeId === fromId
      );
      if (exists) {
        return false;
      }
      const link = {
        motifId: fromNode.motifId,
        fromNodeId: fromId,
        toNodeId: toId,
        fromChapter: fromNode.chapterIndex,
        toChapter: toNode.chapterIndex
      };
      this.links.push(link);
      if (this.hintPair && (this.hintPair.fromId === fromId && this.hintPair.toId === toId || this.hintPair.fromId === toId && this.hintPair.toId === fromId)) {
        this.hintPair = null;
      }
      const fromVis = this.nodeVisuals.get(fromId);
      const toVis = this.nodeVisuals.get(toId);
      const color = MOTIFS[fromNode.motifId].colorInt;
      if (fromVis) this.spawnBurst(fromVis.x, fromVis.y, color, 10);
      if (toVis) this.spawnBurst(toVis.x, toVis.y, color, 12);
      const motifComplete = this.isMotifFullyConnected(fromNode.motifId);
      const firstCompletion = motifComplete && !this.completedMotifs.has(fromNode.motifId);
      if (firstCompletion) {
        this.completedMotifs.add(fromNode.motifId);
      }
      const motifLinkCount = this.getLinksForMotif(fromNode.motifId);
      this.callbacks?.onLinkSuccess(link, motifLinkCount, firstCompletion);
      return true;
    }
    advanceSimulation(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / 0.016));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.stepFrame(dt);
      }
    }
    cycleKeyboardFocus(delta) {
      if (!this.interactiveEnabled) return;
      this.focusedNodeIndex = (this.focusedNodeIndex + delta + STAR_NODES.length) % STAR_NODES.length;
      const node = STAR_NODES[this.focusedNodeIndex];
      this.callbacks?.onChapterFocus(node.chapterIndex);
    }
    activateKeyboardFocus() {
      if (!this.interactiveEnabled) return;
      const node = STAR_NODES[this.focusedNodeIndex];
      if (!node) return;
      this.handleNodePointerDown(node);
    }
    handleNodePointerDown(node) {
      this.callbacks?.onChapterFocus(node.chapterIndex);
      if (!this.selectedNodeId) {
        this.setSelectedNode(node.id);
        this.draggingFromId = node.id;
        return;
      }
      if (this.selectedNodeId === node.id) {
        this.setSelectedNode(null);
        this.draggingFromId = null;
        return;
      }
      const linked = this.attemptLink(this.selectedNodeId, node.id);
      if (linked) {
        if (this.completedMotifs.has(node.motifId)) {
          this.setSelectedNode(null);
        } else {
          this.setSelectedNode(node.id);
          this.draggingFromId = node.id;
        }
      } else {
        this.setSelectedNode(null);
        this.draggingFromId = null;
      }
    }
    setSelectedNode(nodeId) {
      this.selectedNodeId = nodeId;
      const node = nodeId ? getStarNodeById(nodeId) ?? null : null;
      this.callbacks?.onNodeSelected(node);
    }
    triggerMismatchFeedback(from, to) {
      this.cameras.main.shake(175, 32e-4);
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(18);
      }
      const fromVis = this.nodeVisuals.get(from.id);
      const toVis = this.nodeVisuals.get(to.id);
      const until = this.simTime + 0.65;
      if (fromVis) {
        fromVis.wobbleUntil = until;
        fromVis.amberUntil = until + 0.35;
      }
      if (toVis) {
        toVis.wobbleUntil = until;
        toVis.amberUntil = until + 0.35;
      }
      this.mismatchFlash = {
        fromId: from.id,
        toId: to.id,
        expiresAt: this.simTime + 0.9
      };
      this.callbacks?.onLinkMismatch(from, to);
    }
    isMotifFullyConnected(motifId) {
      const motifNodes = STAR_NODES.filter((n) => n.motifId === motifId).map((n) => n.id);
      const motifLinks = this.links.filter((l) => l.motifId === motifId);
      if (motifLinks.length < 3) return false;
      const adj = /* @__PURE__ */ new Map();
      for (const id of motifNodes) adj.set(id, []);
      for (const l of motifLinks) {
        adj.get(l.fromNodeId)?.push(l.toNodeId);
        adj.get(l.toNodeId)?.push(l.fromNodeId);
      }
      const visited = /* @__PURE__ */ new Set();
      const queue = [motifNodes[0]];
      visited.add(motifNodes[0]);
      while (queue.length > 0) {
        const cur = queue.shift();
        for (const next of adj.get(cur) ?? []) {
          if (!visited.has(next)) {
            visited.add(next);
            queue.push(next);
          }
        }
      }
      return visited.size === motifNodes.length;
    }
    findNextHintPair() {
      const selectedMotif = this.selectedNodeId ? getStarNodeById(this.selectedNodeId)?.motifId : void 0;
      const order = selectedMotif ? [selectedMotif, ...MOTIF_ORDER.filter((m) => m !== selectedMotif)] : MOTIF_ORDER;
      for (const motifId of order) {
        if (this.completedMotifs.has(motifId)) continue;
        for (let ch = 0; ch < 3; ch++) {
          const idA = `${motifId}-${ch}`;
          const idB = `${motifId}-${ch + 1}`;
          const alreadyLinked = this.links.some(
            (l) => l.fromNodeId === idA && l.toNodeId === idB || l.fromNodeId === idB && l.toNodeId === idA
          );
          if (!alreadyLinked) {
            const from = getStarNodeById(idA);
            const to = getStarNodeById(idB);
            if (from && to) return { from, to };
          }
        }
      }
      return null;
    }
    findNodeAtPoint(x, y, radiusPx) {
      let best = null;
      let bestDist = radiusPx * radiusPx;
      for (const nv of this.nodeVisuals.values()) {
        const dx = nv.x - x;
        const dy = nv.y - y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestDist) {
          bestDist = d2;
          best = nv.data;
        }
      }
      return best;
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const speed = 28 + Math.random() * 68;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color,
          size: 1.6 + Math.random() * 2.4
        });
      }
    }
    layout(width, height) {
      if (!this.bgImage || width <= 0 || height <= 0) return;
      const bgTex = this.bgImage.texture.getSourceImage();
      const bgW = bgTex ? bgTex.width : 2048;
      const bgH = bgTex ? bgTex.height : 1024;
      const coverScale = Math.max(width / bgW, height / bgH);
      this.bgImage.setPosition(width / 2, height / 2).setScale(coverScale);
      const isCompact = width < 960 || height < 540;
      if (isCompact) {
        const availW = width * 0.6;
        const availH = height - 80;
        this.chartCenter.x = Math.max(availW * 0.5, 130);
        this.chartCenter.y = height * 0.54;
        this.chartRadius = Math.max(92, Math.min(availW * 0.43, availH * 0.45));
      } else {
        const cardMargin = Math.min(310, width * 0.245);
        const centerAvailW = Math.max(260, width - cardMargin * 2 - 36);
        const centerAvailH = Math.max(240, height - 150);
        this.chartCenter.x = width / 2;
        this.chartCenter.y = height / 2 - 6;
        this.chartRadius = Math.max(120, Math.min(centerAvailW * 0.46, centerAvailH * 0.44, 245));
      }
      const labelAngles = [225, 315, 45, 135].map((d) => d * Math.PI / 180);
      const labelR = this.chartRadius * 1.09;
      for (let i = 0; i < 4; i++) {
        const lbl = this.quadrantLabels[i];
        if (!lbl) continue;
        lbl.setPosition(
          this.chartCenter.x + Math.cos(labelAngles[i]) * labelR,
          this.chartCenter.y + Math.sin(labelAngles[i]) * labelR
        );
        lbl.setFontSize(isCompact ? "14px" : "18px");
      }
      const nodeDisplayPx = import_phaser.default.Math.Clamp(this.chartRadius * 0.21, 34, 48);
      const spriteScale = nodeDisplayPx / 256;
      const ringRadius = nodeDisplayPx * 0.56;
      const haloRadius = nodeDisplayPx * 0.72;
      const hitRadius = Math.max(26, nodeDisplayPx * 0.68);
      for (const nv of this.nodeVisuals.values()) {
        const r = this.chartRadius * nv.data.orbitRadiusFactor;
        const x = this.chartCenter.x + Math.cos(nv.data.orbitAngleRad) * r;
        const y = this.chartCenter.y + Math.sin(nv.data.orbitAngleRad) * r;
        nv.x = x;
        nv.y = y;
        nv.baseScale = spriteScale;
        nv.container.setPosition(x, y);
        nv.sprite.setScale(spriteScale);
        nv.ring.setRadius(ringRadius);
        nv.halo.setRadius(haloRadius);
        nv.badgeText.setPosition(ringRadius * 0.78, ringRadius * 0.78);
        nv.container.setInteractive(new import_phaser.default.Geom.Circle(0, 0, hitRadius), import_phaser.default.Geom.Circle.Contains);
      }
      this.drawRadarRings();
    }
    drawRadarRings() {
      const g = this.radarGfx;
      g.clear();
      const { x: cx, y: cy } = this.chartCenter;
      const r = this.chartRadius;
      g.fillStyle(593442, 0.42);
      g.fillCircle(cx, cy, r * 1.03);
      const ringFactors = [0.28, 0.54, 0.8, 1];
      ringFactors.forEach((f, idx) => {
        g.lineStyle(idx === 3 ? 1.5 : 1, 15190394, idx === 3 ? 0.34 : 0.16);
        g.strokeCircle(cx, cy, r * f);
      });
      g.lineStyle(1, 15190394, 0.22);
      g.beginPath();
      g.moveTo(cx - r * 1.04, cy);
      g.lineTo(cx + r * 1.04, cy);
      g.moveTo(cx, cy - r * 1.04);
      g.lineTo(cx, cy + r * 1.04);
      g.strokePath();
      g.lineStyle(1, 9348312, 0.1);
      const diag = r * 0.98 * Math.SQRT1_2;
      g.beginPath();
      g.moveTo(cx - diag, cy - diag);
      g.lineTo(cx + diag, cy + diag);
      g.moveTo(cx - diag, cy + diag);
      g.lineTo(cx + diag, cy - diag);
      g.strokePath();
      g.lineStyle(1, 15190394, 0.35);
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = deg * Math.PI / 180;
        const inner = deg % 45 === 0 ? r * 0.95 : r * 0.975;
        g.beginPath();
        g.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
        g.lineTo(cx + Math.cos(rad) * r, cy + Math.sin(rad) * r);
        g.strokePath();
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepFrame(dt);
      this.pollHardwareGamepad();
    }
    stepFrame(dt) {
      this.simTime += dt;
      const w = this.scale.width;
      const h = this.scale.height;
      this.starfieldGfx.clear();
      for (const s of this.bgStars) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.simTime * s.speed + s.phase);
        this.starfieldGfx.fillStyle(s.color, s.baseAlpha * twinkle);
        this.starfieldGfx.fillCircle(s.nx * w, s.ny * h, s.radius);
      }
      this.linesGfx.clear();
      const sweepAngle = this.simTime * 0.16 % (Math.PI * 2);
      this.linesGfx.lineStyle(1.2, 9684477, 0.09);
      this.linesGfx.beginPath();
      this.linesGfx.moveTo(this.chartCenter.x, this.chartCenter.y);
      this.linesGfx.lineTo(
        this.chartCenter.x + Math.cos(sweepAngle) * this.chartRadius,
        this.chartCenter.y + Math.sin(sweepAngle) * this.chartRadius
      );
      this.linesGfx.strokePath();
      for (let i = 0; i < this.links.length; i++) {
        const link = this.links[i];
        const a = this.nodeVisuals.get(link.fromNodeId);
        const b = this.nodeVisuals.get(link.toNodeId);
        if (!a || !b) continue;
        const motif = MOTIFS[link.motifId];
        const isMapped = this.mappedMotifs.has(link.motifId);
        const pulse = 0.72 + 0.28 * Math.sin(this.simTime * 2.8 + i * 0.9);
        this.linesGfx.lineStyle(isMapped ? 8 : 6, motif.colorInt, (isMapped ? 0.26 : 0.18) * pulse);
        this.linesGfx.beginPath();
        this.linesGfx.moveTo(a.x, a.y);
        this.linesGfx.lineTo(b.x, b.y);
        this.linesGfx.strokePath();
        this.linesGfx.lineStyle(isMapped ? 2.6 : 2, 16777215, 0.85 * pulse);
        this.linesGfx.beginPath();
        this.linesGfx.moveTo(a.x, a.y);
        this.linesGfx.lineTo(b.x, b.y);
        this.linesGfx.strokePath();
        const t = (this.simTime * 0.42 + i * 0.31) % 1;
        const px = import_phaser.default.Math.Linear(a.x, b.x, t);
        const py = import_phaser.default.Math.Linear(a.y, b.y, t);
        this.linesGfx.fillStyle(motif.colorInt, 0.92);
        this.linesGfx.fillCircle(px, py, isMapped ? 3.5 : 2.6);
      }
      if (this.selectedNodeId && this.interactiveEnabled) {
        const sel = this.nodeVisuals.get(this.selectedNodeId);
        if (sel) {
          const motif = MOTIFS[sel.data.motifId];
          const targetX = this.pointerWorld.x || sel.x;
          const targetY = this.pointerWorld.y || sel.y;
          this.linesGfx.lineStyle(2.2, motif.colorInt, 0.55);
          this.drawDashedLine(this.linesGfx, sel.x, sel.y, targetX, targetY, 8, 6);
        }
      }
      if (this.mismatchFlash) {
        if (this.simTime >= this.mismatchFlash.expiresAt) {
          this.mismatchFlash = null;
        } else {
          const a = this.nodeVisuals.get(this.mismatchFlash.fromId);
          const b = this.nodeVisuals.get(this.mismatchFlash.toId);
          if (a && b) {
            const alpha = Math.max(0, (this.mismatchFlash.expiresAt - this.simTime) / 0.9);
            this.linesGfx.lineStyle(3.2, 16096779, alpha * 0.9);
            this.drawDashedLine(this.linesGfx, a.x, a.y, b.x, b.y, 7, 6);
          }
        }
      }
      this.fxGfx.clear();
      if (this.hintPair) {
        if (this.simTime >= this.hintPair.expiresAt) {
          this.hintPair = null;
        } else {
          const elapsed = this.simTime - this.hintPair.startedAt;
          if (elapsed < 1.2) {
            const waveP = elapsed / 1.2;
            this.fxGfx.lineStyle(2.5, 15190394, (1 - waveP) * 0.65);
            this.fxGfx.strokeCircle(this.chartCenter.x, this.chartCenter.y, this.chartRadius * waveP * 1.05);
          }
          const a = this.nodeVisuals.get(this.hintPair.fromId);
          const b = this.nodeVisuals.get(this.hintPair.toId);
          if (a && b) {
            const beacon = 0.5 + 0.5 * Math.sin(this.simTime * 8);
            this.fxGfx.lineStyle(2.2, 15190394, 0.55 + 0.4 * beacon);
            this.fxGfx.strokeCircle(a.x, a.y, 30 + beacon * 8);
            this.fxGfx.strokeCircle(b.x, b.y, 30 + beacon * 8);
            this.fxGfx.lineStyle(1.8, 15190394, 0.45 * beacon);
            this.drawDashedLine(this.fxGfx, a.x, a.y, b.x, b.y, 6, 6);
          }
        }
      }
      for (const nv of this.nodeVisuals.values()) {
        const motif = MOTIFS[nv.data.motifId];
        const isSelected = this.selectedNodeId === nv.data.id;
        const isMapped = this.mappedMotifs.has(nv.data.motifId);
        const isAmber = this.simTime < nv.amberUntil;
        let ox = 0;
        if (this.simTime < nv.wobbleUntil) {
          const remain = (nv.wobbleUntil - this.simTime) / 0.65;
          ox = Math.sin(this.simTime * 48) * 5.5 * remain;
        }
        nv.container.setPosition(nv.x + ox, nv.y);
        const breathe = 0.85 + 0.15 * Math.sin(this.simTime * 2.3 + nv.data.chapterIndex * 1.4);
        if (isAmber) {
          nv.halo.setFillStyle(16096779, 0.42);
          nv.ring.setStrokeStyle(2.8, 16096779, 1);
        } else if (isSelected) {
          nv.halo.setFillStyle(motif.colorInt, 0.42 * breathe);
          nv.ring.setStrokeStyle(3, 16777215, 0.98);
        } else if (isMapped) {
          nv.halo.setFillStyle(motif.colorInt, 0.3 * breathe);
          nv.ring.setStrokeStyle(2.4, motif.colorInt, 0.95);
        } else {
          nv.halo.setFillStyle(motif.colorInt, 0.14 * breathe);
          nv.ring.setStrokeStyle(1.7, motif.colorInt, 0.65);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.95;
        p.vy *= 0.95;
        const alpha = 1 - p.life / p.maxLife;
        this.fxGfx.fillStyle(p.color, alpha);
        this.fxGfx.fillCircle(p.x, p.y, p.size * alpha);
      }
    }
    drawDashedLine(g, x1, y1, x2, y2, dashLen, gapLen) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return;
      const ux = dx / dist;
      const uy = dy / dist;
      let pos = 0;
      g.beginPath();
      while (pos < dist) {
        const end = Math.min(pos + dashLen, dist);
        g.moveTo(x1 + ux * pos, y1 + uy * pos);
        g.lineTo(x1 + ux * end, y1 + uy * end);
        pos += dashLen + gapLen;
      }
      g.strokePath();
    }
    pollHardwareGamepad() {
      if (!this.interactiveEnabled || typeof navigator === "undefined" || !navigator.getGamepads) return;
      if (this.simTime - this.lastGamepadPoll < 0.14) return;
      const pads = navigator.getGamepads();
      const pad = pads ? pads[0] : null;
      if (!pad) return;
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      const xPressed = Boolean(pad.buttons[2]?.pressed || pad.buttons[3]?.pressed);
      const leftPressed = Boolean(pad.buttons[14]?.pressed || (pad.axes[0] ?? 0) < -0.5);
      const rightPressed = Boolean(pad.buttons[15]?.pressed || (pad.axes[0] ?? 0) > 0.5);
      if (leftPressed && !this.prevGamepadButtons.left) {
        this.cycleKeyboardFocus(-1);
        this.lastGamepadPoll = this.simTime;
      } else if (rightPressed && !this.prevGamepadButtons.right) {
        this.cycleKeyboardFocus(1);
        this.lastGamepadPoll = this.simTime;
      }
      if (aPressed && !this.prevGamepadButtons.a) {
        this.activateKeyboardFocus();
        this.lastGamepadPoll = this.simTime;
      }
      if (xPressed && !this.prevGamepadButtons.x) {
        this.triggerPulseHint();
        this.lastGamepadPoll = this.simTime;
      }
      this.prevGamepadButtons = { a: aPressed, x: xPressed, left: leftPressed, right: rightPressed };
    }
  };

  // src/uiController.ts
  var UIController = class {
    callbacks;
    hudBar;
    hudProgressText;
    hudMotifChips;
    btnHint;
    btnMute;
    muteIcon;
    chapterQuadrants;
    chapterDrawer;
    drawerTabs;
    drawerBody;
    feedbackBanner;
    feedbackBadge;
    feedbackText;
    feedbackTimer = null;
    titleOverlay;
    titleInstructions;
    btnStart;
    themeModal;
    themeMotifIcon;
    themeModalTitle;
    themeEvolutionStrip;
    themeChoices;
    themeHintMsg;
    quoteModal;
    quoteMotifIcon;
    quoteModalTitle;
    quoteThemeBadge;
    quoteEpigraph;
    quoteInsight;
    btnQuoteContinue;
    victoryModal;
    victorySummary;
    btnPlayAgain;
    activeChapter = 0;
    unlockedNotes = {
      0: /* @__PURE__ */ new Set(),
      1: /* @__PURE__ */ new Set(),
      2: /* @__PURE__ */ new Set(),
      3: /* @__PURE__ */ new Set()
    };
    isPlayingVisible = false;
    resizeListener;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.hudBar = document.getElementById("hud-bar");
      this.hudProgressText = document.getElementById("hud-progress-text");
      this.hudMotifChips = document.getElementById("hud-motif-chips");
      this.btnHint = document.getElementById("btn-hint");
      this.btnMute = document.getElementById("btn-mute");
      this.muteIcon = document.getElementById("mute-icon");
      this.chapterQuadrants = document.getElementById("chapter-quadrants");
      this.chapterDrawer = document.getElementById("chapter-drawer");
      this.drawerTabs = document.getElementById("drawer-tabs");
      this.drawerBody = document.getElementById("drawer-body");
      this.feedbackBanner = document.getElementById("feedback-banner");
      this.feedbackBadge = document.getElementById("feedback-badge");
      this.feedbackText = document.getElementById("feedback-text");
      this.titleOverlay = document.getElementById("title-overlay");
      this.titleInstructions = document.getElementById("title-instructions");
      this.btnStart = document.getElementById("btn-start");
      this.themeModal = document.getElementById("theme-modal");
      this.themeMotifIcon = document.getElementById("theme-motif-icon");
      this.themeModalTitle = document.getElementById("theme-modal-title");
      this.themeEvolutionStrip = document.getElementById("theme-evolution-strip");
      this.themeChoices = document.getElementById("theme-choices");
      this.themeHintMsg = document.getElementById("theme-hint-msg");
      this.quoteModal = document.getElementById("quote-modal");
      this.quoteMotifIcon = document.getElementById("quote-motif-icon");
      this.quoteModalTitle = document.getElementById("quote-modal-title");
      this.quoteThemeBadge = document.getElementById("quote-theme-badge");
      this.quoteEpigraph = document.getElementById("quote-epigraph");
      this.quoteInsight = document.getElementById("quote-insight");
      this.btnQuoteContinue = document.getElementById("btn-quote-continue");
      this.victoryModal = document.getElementById("victory-modal");
      this.victorySummary = document.getElementById("victory-summary");
      this.btnPlayAgain = document.getElementById("btn-play-again");
      const isCoarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
      if (isCoarse) {
        this.titleInstructions.textContent = "Tap or drag between matching motif stars across chapters I\u2013IV.";
      }
      this.bindEvents();
      this.buildChapterPanels();
      this.resizeListener = () => this.syncResponsiveChapterPanels();
      window.addEventListener("resize", this.resizeListener);
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.btnHint.addEventListener("click", () => this.callbacks.onHint());
      this.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());
      this.btnQuoteContinue.addEventListener("click", () => this.callbacks.onQuoteContinue());
      this.btnPlayAgain.addEventListener("click", () => this.callbacks.onPlayAgain());
    }
    setReadyToStart() {
      this.btnStart.disabled = false;
    }
    showTitle() {
      this.isPlayingVisible = false;
      this.titleOverlay.classList.remove("hidden");
      this.hudBar.classList.add("hidden");
      this.chapterQuadrants.classList.add("hidden");
      this.chapterDrawer.classList.add("hidden");
      this.themeModal.classList.add("hidden");
      this.quoteModal.classList.add("hidden");
      this.victoryModal.classList.add("hidden");
      this.hideFeedback();
    }
    showGameplay() {
      this.isPlayingVisible = true;
      this.titleOverlay.classList.add("hidden");
      this.themeModal.classList.add("hidden");
      this.quoteModal.classList.add("hidden");
      this.victoryModal.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.syncResponsiveChapterPanels();
    }
    resetNotes() {
      for (let i = 0; i < 4; i++) {
        this.unlockedNotes[i].clear();
      }
      this.activeChapter = 0;
      this.refreshChapterNotes();
      this.setActiveChapter(0);
      this.hideFeedback();
    }
    unlockChapterNote(chapterIndex, motifId) {
      this.unlockedNotes[chapterIndex]?.add(motifId);
      this.refreshChapterNotes();
    }
    setActiveChapter(chapterIndex) {
      this.activeChapter = chapterIndex;
      const cards = this.chapterQuadrants.querySelectorAll(".chapter-card");
      cards.forEach((card, idx) => {
        card.classList.toggle("active", idx === chapterIndex);
      });
      this.renderDrawerContent();
    }
    updateProgress(mappedMotifs, linksPerMotif) {
      this.hudProgressText.textContent = `${mappedMotifs.size} / ${MOTIF_ORDER.length} Constellations Mapped`;
      this.hudMotifChips.innerHTML = "";
      for (const id of MOTIF_ORDER) {
        const m = MOTIFS[id];
        const mapped = mappedMotifs.has(id);
        const count = Math.min(3, linksPerMotif[id] ?? 0);
        const chip = document.createElement("div");
        chip.className = `motif-chip${mapped ? " mapped" : ""}`;
        chip.style.setProperty("--chip-color", m.colorHex);
        chip.innerHTML = `<img src="${m.spritePath}" alt="" /><span>${m.name.split(" ")[1]} ${mapped ? "\u2713" : `${count}/3`}</span>`;
        this.hudMotifChips.appendChild(chip);
      }
    }
    setMuted(muted) {
      this.muteIcon.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      this.btnMute.setAttribute("aria-pressed", String(muted));
    }
    showFeedback(badge, text, variant = "info", durationMs = 4600) {
      this.feedbackBadge.textContent = badge;
      this.feedbackText.textContent = text;
      this.feedbackBanner.classList.remove("hidden", "warning", "success");
      if (variant === "warning") this.feedbackBanner.classList.add("warning");
      if (variant === "success") this.feedbackBanner.classList.add("success");
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
      }
      this.feedbackTimer = window.setTimeout(() => {
        this.hideFeedback();
      }, durationMs);
    }
    hideFeedback() {
      this.feedbackBanner.classList.add("hidden");
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
        this.feedbackTimer = null;
      }
    }
    showThemeModal(motifId) {
      const motif = MOTIFS[motifId];
      this.themeMotifIcon.src = motif.spritePath;
      this.themeMotifIcon.alt = motif.name;
      this.themeModalTitle.textContent = `${motif.name} Constellation`;
      this.themeHintMsg.classList.add("hidden");
      this.themeHintMsg.textContent = "";
      this.themeEvolutionStrip.innerHTML = "";
      for (const ch of CHAPTERS) {
        const step = document.createElement("div");
        step.className = "evo-step";
        step.innerHTML = `<strong>CH. ${ch.numeral} \xB7 ${ch.title.toUpperCase()}</strong>${ch.emotionalContext[motifId]}`;
        this.themeEvolutionStrip.appendChild(step);
      }
      this.themeChoices.innerHTML = "";
      for (const choice of motif.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "theme-choice-btn";
        btn.dataset.choiceId = choice.id;
        btn.innerHTML = `<span class="choice-title">${choice.title}</span><span class="choice-desc">${choice.description}</span>`;
        btn.addEventListener("click", () => {
          const correct = this.callbacks.onSelectThemeChoice(motifId, choice.id);
          if (!correct) {
            btn.classList.add("wrong");
            this.themeHintMsg.textContent = choice.hint;
            this.themeHintMsg.classList.remove("hidden");
          }
        });
        this.themeChoices.appendChild(btn);
      }
      this.themeModal.classList.remove("hidden");
    }
    showQuoteModal(motifId, allMapped) {
      const motif = MOTIFS[motifId];
      this.themeModal.classList.add("hidden");
      this.quoteMotifIcon.src = motif.spritePath;
      this.quoteMotifIcon.alt = motif.name;
      this.quoteModalTitle.textContent = motif.name;
      this.quoteThemeBadge.textContent = motif.themeLabel;
      this.quoteEpigraph.textContent = motif.epigraph;
      this.quoteInsight.textContent = motif.insight;
      this.btnQuoteContinue.textContent = allMapped ? "View Completed Atlas" : "Return to Star-Chart";
      this.quoteModal.classList.remove("hidden");
    }
    hideQuoteModal() {
      this.quoteModal.classList.add("hidden");
    }
    showVictoryModal() {
      this.themeModal.classList.add("hidden");
      this.quoteModal.classList.add("hidden");
      this.hideFeedback();
      this.victorySummary.innerHTML = "";
      for (const id of MOTIF_ORDER) {
        const m = MOTIFS[id];
        const item = document.createElement("div");
        item.className = "victory-item";
        item.innerHTML = `
        <img src="${m.spritePath}" alt="${m.name}" />
        <div>
          <div class="victory-item-title">${m.name}</div>
          <div class="victory-item-theme">${m.arcSummary}</div>
          <div class="victory-item-quote">${m.epigraph}</div>
        </div>
      `;
        this.victorySummary.appendChild(item);
      }
      this.victoryModal.classList.remove("hidden");
    }
    buildChapterPanels() {
      this.chapterQuadrants.innerHTML = "";
      for (const ch of CHAPTERS) {
        const card = document.createElement("article");
        card.className = `chapter-card quad-${ch.index}${ch.index === 0 ? " active" : ""}`;
        card.innerHTML = `
        <div class="chapter-card-header">
          <span class="chapter-numeral">Chapter ${ch.numeral}</span>
          <span class="chapter-title">${ch.title}</span>
        </div>
        <p class="chapter-excerpt">${ch.excerptHtml}</p>
        <div class="chapter-notes" data-chapter-notes="${ch.index}"></div>
      `;
        card.addEventListener("click", () => this.setActiveChapter(ch.index));
        this.chapterQuadrants.appendChild(card);
      }
      this.drawerTabs.innerHTML = "";
      for (const ch of CHAPTERS) {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.role = "tab";
        tab.className = `drawer-tab${ch.index === 0 ? " active" : ""}`;
        tab.textContent = `Ch. ${ch.numeral}`;
        tab.addEventListener("click", () => this.setActiveChapter(ch.index));
        this.drawerTabs.appendChild(tab);
      }
      this.renderDrawerContent();
    }
    renderDrawerContent() {
      const ch = CHAPTERS[this.activeChapter] ?? CHAPTERS[0];
      const tabs = this.drawerTabs.querySelectorAll(".drawer-tab");
      tabs.forEach((t, idx) => {
        t.classList.toggle("active", idx === ch.index);
        t.setAttribute("aria-selected", String(idx === ch.index));
      });
      const notesHtml = Array.from(this.unlockedNotes[ch.index] ?? []).map((mId) => `<span class="note-pill ${mId}">${ch.emotionalContext[mId]}</span>`).join("");
      this.drawerBody.innerHTML = `
      <h3 class="drawer-chapter-title">Chapter ${ch.numeral}: ${ch.title}</h3>
      <p class="drawer-excerpt">${ch.excerptHtml}</p>
      <div class="chapter-notes">${notesHtml}</div>
    `;
    }
    refreshChapterNotes() {
      for (const ch of CHAPTERS) {
        const container = this.chapterQuadrants.querySelector(`[data-chapter-notes="${ch.index}"]`);
        if (!container) continue;
        container.innerHTML = "";
        for (const mId of this.unlockedNotes[ch.index] ?? []) {
          const pill = document.createElement("span");
          pill.className = `note-pill ${mId}`;
          pill.textContent = ch.emotionalContext[mId].split("\u2014")[0].trim();
          container.appendChild(pill);
        }
      }
      this.renderDrawerContent();
    }
    syncResponsiveChapterPanels() {
      if (!this.isPlayingVisible) {
        this.chapterQuadrants.classList.add("hidden");
        this.chapterDrawer.classList.add("hidden");
        return;
      }
      const isCompact = window.innerWidth < 960 || window.innerHeight < 540;
      this.chapterQuadrants.classList.toggle("hidden", isCompact);
      this.chapterDrawer.classList.toggle("hidden", !isCompact);
    }
    dispose() {
      window.removeEventListener("resize", this.resizeListener);
    }
  };

  // src/main.ts
  var MotifConstellationApp = class {
    phaserGame;
    chartScene;
    audio;
    ui;
    mappedMotifs = /* @__PURE__ */ new Set();
    state = {
      screen: "title",
      score: 0,
      lives: 3,
      mappedCount: 0,
      totalMotifs: MOTIF_ORDER.length,
      linksFormed: 0,
      mismatches: 0,
      activeChapter: 0,
      selectedNodeId: null,
      pendingThemeMotif: null,
      muted: false,
      player: { x: 640, y: 360 }
    };
    constructor() {
      this.audio = new StarChartAudio();
      this.chartScene = new ChartScene();
      this.ui = new UIController({
        onStart: () => this.startGame(),
        onHint: () => this.triggerHint(),
        onToggleMute: () => this.toggleMute(),
        onSelectThemeChoice: (motifId, choiceId) => this.selectThemeChoice(motifId, choiceId),
        onQuoteContinue: () => this.handleQuoteContinue(),
        onPlayAgain: () => this.resetGame()
      });
      this.chartScene.setCallbacks({
        onSceneReady: () => {
          this.ui.setReadyToStart();
          this.syncPlayerCenter();
        },
        onChapterFocus: (chapterIndex) => {
          this.state.activeChapter = chapterIndex;
          this.ui.setActiveChapter(chapterIndex);
        },
        onNodeSelected: (node) => {
          this.state.selectedNodeId = node ? node.id : null;
          if (node) {
            this.audio.unlockAndStartBgm();
            this.audio.playSelect();
          }
        },
        onLinkSuccess: (link, motifLinks, motifComplete) => this.handleLinkSuccess(link, motifLinks, motifComplete),
        onLinkMismatch: (from, to) => this.handleLinkMismatch(from, to),
        onHintTriggered: (from, to) => this.handleHintTriggered(from, to)
      });
      this.state.muted = this.audio.isMuted();
      this.ui.setMuted(this.state.muted);
      this.bindKeyboardShortcuts();
      this.registerWindowHandle();
    }
    async boot() {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const config = {
        type: import_phaser2.default.AUTO,
        parent: "phaser-container",
        backgroundColor: "#090d1e",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          width: window.innerWidth,
          height: window.innerHeight
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.chartScene]
      };
      this.phaserGame = new import_phaser2.default.Game(config);
      const canvas = this.phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
      this.updateHud();
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.state.screen = "playing";
      this.ui.showGameplay();
      this.chartScene.setInteractiveEnabled(true);
      this.updateHud();
      this.syncPlayerCenter();
      this.ui.showFeedback(
        "LITERATURE CARTOGRAPHER",
        "Connect matching motif stars across Chapters I\u2013IV to trace how their symbolism evolves.",
        "info",
        5e3
      );
    }
    triggerHint() {
      if (this.state.screen !== "playing" || this.state.pendingThemeMotif) return;
      this.audio.unlockAndStartBgm();
      const ok = this.chartScene.triggerPulseHint();
      if (ok) {
        this.audio.playHintPulse();
      }
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      this.state.muted = muted;
      this.ui.setMuted(muted);
    }
    selectThemeChoice(motifId, choiceId) {
      const motif = MOTIFS[motifId];
      const choice = motif.choices.find((c) => c.id === choiceId);
      if (!choice) return false;
      if (!choice.correct) {
        this.audio.playMismatch();
        return false;
      }
      this.mappedMotifs.add(motifId);
      this.state.mappedCount = this.mappedMotifs.size;
      this.state.score += 300;
      this.state.pendingThemeMotif = null;
      this.chartScene.markMotifMapped(motifId);
      this.updateHud();
      const allMapped = this.mappedMotifs.size >= MOTIF_ORDER.length;
      if (allMapped) {
        this.audio.playVictoryFanfare();
      } else {
        this.audio.playConstellationComplete();
      }
      this.ui.showQuoteModal(motifId, allMapped);
      return true;
    }
    handleQuoteContinue() {
      this.ui.hideQuoteModal();
      if (this.mappedMotifs.size >= MOTIF_ORDER.length) {
        this.state.screen = "gameover";
        this.chartScene.setInteractiveEnabled(false);
        this.ui.showVictoryModal();
      } else {
        this.chartScene.setInteractiveEnabled(true);
      }
    }
    resetGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.mappedMotifs.clear();
      this.state.screen = "playing";
      this.state.score = 0;
      this.state.mappedCount = 0;
      this.state.linksFormed = 0;
      this.state.mismatches = 0;
      this.state.activeChapter = 0;
      this.state.selectedNodeId = null;
      this.state.pendingThemeMotif = null;
      this.chartScene.resetChart();
      this.chartScene.setInteractiveEnabled(true);
      this.ui.resetNotes();
      this.ui.showGameplay();
      this.updateHud();
      this.syncPlayerCenter();
    }
    handleLinkSuccess(link, motifLinks, motifComplete) {
      this.state.linksFormed = this.chartScene.getLinksCount();
      this.state.score += 100;
      this.audio.playLinkSuccess(motifLinks - 1);
      this.ui.unlockChapterNote(link.fromChapter, link.motifId);
      this.ui.unlockChapterNote(link.toChapter, link.motifId);
      this.updateHud();
      const motif = MOTIFS[link.motifId];
      const chA = CHAPTERS[link.fromChapter];
      const chB = CHAPTERS[link.toChapter];
      this.ui.showFeedback(
        `${motif.name.toUpperCase()} \xB7 CH. ${chA.numeral} \u2192 CH. ${chB.numeral}`,
        chB.emotionalContext[link.motifId],
        "success",
        5200
      );
      if (motifComplete) {
        this.state.pendingThemeMotif = link.motifId;
        this.chartScene.setInteractiveEnabled(false);
        this.audio.playConstellationComplete();
        this.ui.showThemeModal(link.motifId);
      }
    }
    handleLinkMismatch(from, to) {
      this.state.mismatches += 1;
      this.audio.playMismatch();
      this.ui.showFeedback(
        "MOTIF MISMATCH",
        `${MOTIFS[from.motifId].name} and ${MOTIFS[to.motifId].name} are different motifs \u2014 link the same recurring object across chapters.`,
        "warning",
        3800
      );
    }
    handleHintTriggered(from, to) {
      const motif = MOTIFS[from.motifId];
      const chA = CHAPTERS[from.chapterIndex];
      const chB = CHAPTERS[to.chapterIndex];
      this.ui.setActiveChapter(from.chapterIndex);
      this.ui.showFeedback(
        "CONSTELLATION PULSE",
        `Trace the ${motif.name} from Chapter ${chA.numeral} to Chapter ${chB.numeral}.`,
        "info",
        3600
      );
    }
    updateHud() {
      const linksPerMotif = {
        compass: this.chartScene.getLinksForMotif("compass"),
        fog: this.chartScene.getLinksForMotif("fog"),
        cage: this.chartScene.getLinksForMotif("cage")
      };
      this.ui.updateProgress(this.mappedMotifs, linksPerMotif);
    }
    syncPlayerCenter() {
      const c = this.chartScene.getChartCenter();
      this.state.player.x = Math.round(c.x);
      this.state.player.y = Math.round(c.y);
    }
    bindKeyboardShortcuts() {
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.toggleMute();
        } else if (e.key === "h" || e.key === "H") {
          this.triggerHint();
        } else if (this.state.screen === "playing" && !this.state.pendingThemeMotif) {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            this.chartScene.cycleKeyboardFocus(1);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            this.chartScene.cycleKeyboardFocus(-1);
          } else if (e.key === "Enter" || e.key === " ") {
            const activeTag = (document.activeElement?.tagName ?? "").toLowerCase();
            if (activeTag !== "button") {
              e.preventDefault();
              this.chartScene.activateKeyboardFocus();
            }
          }
        }
      });
    }
    registerWindowHandle() {
      window.game = {
        state: this.state,
        sim: (seconds) => {
          this.chartScene.advanceSimulation(seconds);
        },
        pause: () => {
          this.phaserGame?.scene.pause("ChartScene");
        },
        resume: () => {
          this.phaserGame?.scene.resume("ChartScene");
        },
        startGame: () => this.startGame(),
        triggerHint: () => this.triggerHint(),
        linkNodes: (fromId, toId) => this.chartScene.attemptLink(fromId, toId),
        selectTheme: (motifId, choiceId) => this.selectThemeChoice(motifId, choiceId),
        resetGame: () => this.resetGame()
      };
    }
  };
  var app = new MotifConstellationApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWg5aktvTC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW9NYW5hZ2VyLnRzIiwgIi4uL3NyYy9zY2VuZXMvQ2hhcnRTY2VuZS50cyIsICIuLi9zcmMvc3RvcnlEYXRhLnRzIiwgIi4uL3NyYy91aUNvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU3RhckNoYXJ0QXVkaW8gfSBmcm9tICcuL2F1ZGlvTWFuYWdlcic7XG5pbXBvcnQgeyBDaGFydFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQ2hhcnRTY2VuZSc7XG5pbXBvcnQgeyBDSEFQVEVSUywgTU9USUZTLCBNT1RJRl9PUkRFUiB9IGZyb20gJy4vc3RvcnlEYXRhJztcbmltcG9ydCB0eXBlIHsgQ29uc3RlbGxhdGlvbkxpbmssIEdhbWVTbmFwc2hvdFN0YXRlLCBNb3RpZklkLCBTdGFyTm9kZURhdGEgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFVJQ29udHJvbGxlciB9IGZyb20gJy4vdWlDb250cm9sbGVyJztcblxuY2xhc3MgTW90aWZDb25zdGVsbGF0aW9uQXBwIHtcbiAgcHJpdmF0ZSBwaGFzZXJHYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgY2hhcnRTY2VuZTogQ2hhcnRTY2VuZTtcbiAgcHJpdmF0ZSBhdWRpbzogU3RhckNoYXJ0QXVkaW87XG4gIHByaXZhdGUgdWk6IFVJQ29udHJvbGxlcjtcblxuICBwcml2YXRlIG1hcHBlZE1vdGlmczogU2V0PE1vdGlmSWQ+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIHN0YXRlOiBHYW1lU25hcHNob3RTdGF0ZSA9IHtcbiAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgc2NvcmU6IDAsXG4gICAgbGl2ZXM6IDMsXG4gICAgbWFwcGVkQ291bnQ6IDAsXG4gICAgdG90YWxNb3RpZnM6IE1PVElGX09SREVSLmxlbmd0aCxcbiAgICBsaW5rc0Zvcm1lZDogMCxcbiAgICBtaXNtYXRjaGVzOiAwLFxuICAgIGFjdGl2ZUNoYXB0ZXI6IDAsXG4gICAgc2VsZWN0ZWROb2RlSWQ6IG51bGwsXG4gICAgcGVuZGluZ1RoZW1lTW90aWY6IG51bGwsXG4gICAgbXV0ZWQ6IGZhbHNlLFxuICAgIHBsYXllcjogeyB4OiA2NDAsIHk6IDM2MCB9LFxuICB9O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgU3RhckNoYXJ0QXVkaW8oKTtcbiAgICB0aGlzLmNoYXJ0U2NlbmUgPSBuZXcgQ2hhcnRTY2VuZSgpO1xuXG4gICAgdGhpcy51aSA9IG5ldyBVSUNvbnRyb2xsZXIoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uSGludDogKCkgPT4gdGhpcy50cmlnZ2VySGludCgpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSxcbiAgICAgIG9uU2VsZWN0VGhlbWVDaG9pY2U6IChtb3RpZklkLCBjaG9pY2VJZCkgPT4gdGhpcy5zZWxlY3RUaGVtZUNob2ljZShtb3RpZklkLCBjaG9pY2VJZCksXG4gICAgICBvblF1b3RlQ29udGludWU6ICgpID0+IHRoaXMuaGFuZGxlUXVvdGVDb250aW51ZSgpLFxuICAgICAgb25QbGF5QWdhaW46ICgpID0+IHRoaXMucmVzZXRHYW1lKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLmNoYXJ0U2NlbmUuc2V0Q2FsbGJhY2tzKHtcbiAgICAgIG9uU2NlbmVSZWFkeTogKCkgPT4ge1xuICAgICAgICB0aGlzLnVpLnNldFJlYWR5VG9TdGFydCgpO1xuICAgICAgICB0aGlzLnN5bmNQbGF5ZXJDZW50ZXIoKTtcbiAgICAgIH0sXG4gICAgICBvbkNoYXB0ZXJGb2N1czogKGNoYXB0ZXJJbmRleCkgPT4ge1xuICAgICAgICB0aGlzLnN0YXRlLmFjdGl2ZUNoYXB0ZXIgPSBjaGFwdGVySW5kZXg7XG4gICAgICAgIHRoaXMudWkuc2V0QWN0aXZlQ2hhcHRlcihjaGFwdGVySW5kZXgpO1xuICAgICAgfSxcbiAgICAgIG9uTm9kZVNlbGVjdGVkOiAobm9kZSkgPT4ge1xuICAgICAgICB0aGlzLnN0YXRlLnNlbGVjdGVkTm9kZUlkID0gbm9kZSA/IG5vZGUuaWQgOiBudWxsO1xuICAgICAgICBpZiAobm9kZSkge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIG9uTGlua1N1Y2Nlc3M6IChsaW5rLCBtb3RpZkxpbmtzLCBtb3RpZkNvbXBsZXRlKSA9PiB0aGlzLmhhbmRsZUxpbmtTdWNjZXNzKGxpbmssIG1vdGlmTGlua3MsIG1vdGlmQ29tcGxldGUpLFxuICAgICAgb25MaW5rTWlzbWF0Y2g6IChmcm9tLCB0bykgPT4gdGhpcy5oYW5kbGVMaW5rTWlzbWF0Y2goZnJvbSwgdG8pLFxuICAgICAgb25IaW50VHJpZ2dlcmVkOiAoZnJvbSwgdG8pID0+IHRoaXMuaGFuZGxlSGludFRyaWdnZXJlZChmcm9tLCB0byksXG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YXRlLm11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy51aS5zZXRNdXRlZCh0aGlzLnN0YXRlLm11dGVkKTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkU2hvcnRjdXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9XG5cbiAgICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ3BoYXNlci1jb250YWluZXInLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzA5MGQxZScsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMuY2hhcnRTY2VuZV0sXG4gICAgfTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gICAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gICAgY29uc3QgY2FudmFzID0gdGhpcy5waGFzZXJHYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLnNob3dHYW1lcGxheSgpO1xuICAgIHRoaXMuY2hhcnRTY2VuZS5zZXRJbnRlcmFjdGl2ZUVuYWJsZWQodHJ1ZSk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNQbGF5ZXJDZW50ZXIoKTtcbiAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhcbiAgICAgICdMSVRFUkFUVVJFIENBUlRPR1JBUEhFUicsXG4gICAgICAnQ29ubmVjdCBtYXRjaGluZyBtb3RpZiBzdGFycyBhY3Jvc3MgQ2hhcHRlcnMgSVx1MjAxM0lWIHRvIHRyYWNlIGhvdyB0aGVpciBzeW1ib2xpc20gZXZvbHZlcy4nLFxuICAgICAgJ2luZm8nLFxuICAgICAgNTAwMFxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckhpbnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5wZW5kaW5nVGhlbWVNb3RpZikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBvayA9IHRoaXMuY2hhcnRTY2VuZS50cmlnZ2VyUHVsc2VIaW50KCk7XG4gICAgaWYgKG9rKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlIaW50UHVsc2UoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuc3RhdGUubXV0ZWQgPSBtdXRlZDtcbiAgICB0aGlzLnVpLnNldE11dGVkKG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUaGVtZUNob2ljZShtb3RpZklkOiBNb3RpZklkLCBjaG9pY2VJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbW90aWYgPSBNT1RJRlNbbW90aWZJZF07XG4gICAgY29uc3QgY2hvaWNlID0gbW90aWYuY2hvaWNlcy5maW5kKChjKSA9PiBjLmlkID09PSBjaG9pY2VJZCk7XG4gICAgaWYgKCFjaG9pY2UpIHJldHVybiBmYWxzZTtcblxuICAgIGlmICghY2hvaWNlLmNvcnJlY3QpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU1pc21hdGNoKCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5tYXBwZWRNb3RpZnMuYWRkKG1vdGlmSWQpO1xuICAgIHRoaXMuc3RhdGUubWFwcGVkQ291bnQgPSB0aGlzLm1hcHBlZE1vdGlmcy5zaXplO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gMzAwO1xuICAgIHRoaXMuc3RhdGUucGVuZGluZ1RoZW1lTW90aWYgPSBudWxsO1xuICAgIHRoaXMuY2hhcnRTY2VuZS5tYXJrTW90aWZNYXBwZWQobW90aWZJZCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIGNvbnN0IGFsbE1hcHBlZCA9IHRoaXMubWFwcGVkTW90aWZzLnNpemUgPj0gTU9USUZfT1JERVIubGVuZ3RoO1xuICAgIGlmIChhbGxNYXBwZWQpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVZpY3RvcnlGYW5mYXJlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNvbnN0ZWxsYXRpb25Db21wbGV0ZSgpO1xuICAgIH1cbiAgICB0aGlzLnVpLnNob3dRdW90ZU1vZGFsKG1vdGlmSWQsIGFsbE1hcHBlZCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVF1b3RlQ29udGludWUoKTogdm9pZCB7XG4gICAgdGhpcy51aS5oaWRlUXVvdGVNb2RhbCgpO1xuICAgIGlmICh0aGlzLm1hcHBlZE1vdGlmcy5zaXplID49IE1PVElGX09SREVSLmxlbmd0aCkge1xuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5jaGFydFNjZW5lLnNldEludGVyYWN0aXZlRW5hYmxlZChmYWxzZSk7XG4gICAgICB0aGlzLnVpLnNob3dWaWN0b3J5TW9kYWwoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jaGFydFNjZW5lLnNldEludGVyYWN0aXZlRW5hYmxlZCh0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVzZXRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICB0aGlzLm1hcHBlZE1vdGlmcy5jbGVhcigpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RhdGUubWFwcGVkQ291bnQgPSAwO1xuICAgIHRoaXMuc3RhdGUubGlua3NGb3JtZWQgPSAwO1xuICAgIHRoaXMuc3RhdGUubWlzbWF0Y2hlcyA9IDA7XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVDaGFwdGVyID0gMDtcbiAgICB0aGlzLnN0YXRlLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnBlbmRpbmdUaGVtZU1vdGlmID0gbnVsbDtcblxuICAgIHRoaXMuY2hhcnRTY2VuZS5yZXNldENoYXJ0KCk7XG4gICAgdGhpcy5jaGFydFNjZW5lLnNldEludGVyYWN0aXZlRW5hYmxlZCh0cnVlKTtcbiAgICB0aGlzLnVpLnJlc2V0Tm90ZXMoKTtcbiAgICB0aGlzLnVpLnNob3dHYW1lcGxheSgpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zeW5jUGxheWVyQ2VudGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUxpbmtTdWNjZXNzKGxpbms6IENvbnN0ZWxsYXRpb25MaW5rLCBtb3RpZkxpbmtzOiBudW1iZXIsIG1vdGlmQ29tcGxldGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmxpbmtzRm9ybWVkID0gdGhpcy5jaGFydFNjZW5lLmdldExpbmtzQ291bnQoKTtcbiAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDEwMDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlMaW5rU3VjY2Vzcyhtb3RpZkxpbmtzIC0gMSk7XG5cbiAgICAvLyBSZXZlYWwgZW1vdGlvbmFsIGNvbnRleHQgbm90ZXMgZm9yIGJvdGggbGlua2VkIGNoYXB0ZXJzXG4gICAgdGhpcy51aS51bmxvY2tDaGFwdGVyTm90ZShsaW5rLmZyb21DaGFwdGVyLCBsaW5rLm1vdGlmSWQpO1xuICAgIHRoaXMudWkudW5sb2NrQ2hhcHRlck5vdGUobGluay50b0NoYXB0ZXIsIGxpbmsubW90aWZJZCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIGNvbnN0IG1vdGlmID0gTU9USUZTW2xpbmsubW90aWZJZF07XG4gICAgY29uc3QgY2hBID0gQ0hBUFRFUlNbbGluay5mcm9tQ2hhcHRlcl07XG4gICAgY29uc3QgY2hCID0gQ0hBUFRFUlNbbGluay50b0NoYXB0ZXJdO1xuXG4gICAgdGhpcy51aS5zaG93RmVlZGJhY2soXG4gICAgICBgJHttb3RpZi5uYW1lLnRvVXBwZXJDYXNlKCl9IFx1MDBCNyBDSC4gJHtjaEEubnVtZXJhbH0gXHUyMTkyIENILiAke2NoQi5udW1lcmFsfWAsXG4gICAgICBjaEIuZW1vdGlvbmFsQ29udGV4dFtsaW5rLm1vdGlmSWRdLFxuICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgNTIwMFxuICAgICk7XG5cbiAgICBpZiAobW90aWZDb21wbGV0ZSkge1xuICAgICAgdGhpcy5zdGF0ZS5wZW5kaW5nVGhlbWVNb3RpZiA9IGxpbmsubW90aWZJZDtcbiAgICAgIHRoaXMuY2hhcnRTY2VuZS5zZXRJbnRlcmFjdGl2ZUVuYWJsZWQoZmFsc2UpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q29uc3RlbGxhdGlvbkNvbXBsZXRlKCk7XG4gICAgICB0aGlzLnVpLnNob3dUaGVtZU1vZGFsKGxpbmsubW90aWZJZCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVMaW5rTWlzbWF0Y2goZnJvbTogU3Rhck5vZGVEYXRhLCB0bzogU3Rhck5vZGVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5taXNtYXRjaGVzICs9IDE7XG4gICAgdGhpcy5hdWRpby5wbGF5TWlzbWF0Y2goKTtcbiAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhcbiAgICAgICdNT1RJRiBNSVNNQVRDSCcsXG4gICAgICBgJHtNT1RJRlNbZnJvbS5tb3RpZklkXS5uYW1lfSBhbmQgJHtNT1RJRlNbdG8ubW90aWZJZF0ubmFtZX0gYXJlIGRpZmZlcmVudCBtb3RpZnMgXHUyMDE0IGxpbmsgdGhlIHNhbWUgcmVjdXJyaW5nIG9iamVjdCBhY3Jvc3MgY2hhcHRlcnMuYCxcbiAgICAgICd3YXJuaW5nJyxcbiAgICAgIDM4MDBcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVIaW50VHJpZ2dlcmVkKGZyb206IFN0YXJOb2RlRGF0YSwgdG86IFN0YXJOb2RlRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IG1vdGlmID0gTU9USUZTW2Zyb20ubW90aWZJZF07XG4gICAgY29uc3QgY2hBID0gQ0hBUFRFUlNbZnJvbS5jaGFwdGVySW5kZXhdO1xuICAgIGNvbnN0IGNoQiA9IENIQVBURVJTW3RvLmNoYXB0ZXJJbmRleF07XG4gICAgdGhpcy51aS5zZXRBY3RpdmVDaGFwdGVyKGZyb20uY2hhcHRlckluZGV4KTtcbiAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhcbiAgICAgICdDT05TVEVMTEFUSU9OIFBVTFNFJyxcbiAgICAgIGBUcmFjZSB0aGUgJHttb3RpZi5uYW1lfSBmcm9tIENoYXB0ZXIgJHtjaEEubnVtZXJhbH0gdG8gQ2hhcHRlciAke2NoQi5udW1lcmFsfS5gLFxuICAgICAgJ2luZm8nLFxuICAgICAgMzYwMFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBsaW5rc1Blck1vdGlmOiBSZWNvcmQ8TW90aWZJZCwgbnVtYmVyPiA9IHtcbiAgICAgIGNvbXBhc3M6IHRoaXMuY2hhcnRTY2VuZS5nZXRMaW5rc0Zvck1vdGlmKCdjb21wYXNzJyksXG4gICAgICBmb2c6IHRoaXMuY2hhcnRTY2VuZS5nZXRMaW5rc0Zvck1vdGlmKCdmb2cnKSxcbiAgICAgIGNhZ2U6IHRoaXMuY2hhcnRTY2VuZS5nZXRMaW5rc0Zvck1vdGlmKCdjYWdlJyksXG4gICAgfTtcbiAgICB0aGlzLnVpLnVwZGF0ZVByb2dyZXNzKHRoaXMubWFwcGVkTW90aWZzLCBsaW5rc1Blck1vdGlmKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1BsYXllckNlbnRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5jaGFydFNjZW5lLmdldENoYXJ0Q2VudGVyKCk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIueCA9IE1hdGgucm91bmQoYy54KTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci55ID0gTWF0aC5yb3VuZChjLnkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmRTaG9ydGN1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdoJyB8fCBlLmtleSA9PT0gJ0gnKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckhpbnQoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zdGF0ZS5wZW5kaW5nVGhlbWVNb3RpZikge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmtleSA9PT0gJ0Fycm93RG93bicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jaGFydFNjZW5lLmN5Y2xlS2V5Ym9hcmRGb2N1cygxKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdBcnJvd1VwJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNoYXJ0U2NlbmUuY3ljbGVLZXlib2FyZEZvY3VzKC0xKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgY29uc3QgYWN0aXZlVGFnID0gKGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ/LnRhZ05hbWUgPz8gJycpLnRvTG93ZXJDYXNlKCk7XG4gICAgICAgICAgaWYgKGFjdGl2ZVRhZyAhPT0gJ2J1dHRvbicpIHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgIHRoaXMuY2hhcnRTY2VuZS5hY3RpdmF0ZUtleWJvYXJkRm9jdXMoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5zdGF0ZSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICB0aGlzLmNoYXJ0U2NlbmUuYWR2YW5jZVNpbXVsYXRpb24oc2Vjb25kcyk7XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5waGFzZXJHYW1lPy5zY2VuZS5wYXVzZSgnQ2hhcnRTY2VuZScpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBoYXNlckdhbWU/LnNjZW5lLnJlc3VtZSgnQ2hhcnRTY2VuZScpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIHRyaWdnZXJIaW50OiAoKSA9PiB0aGlzLnRyaWdnZXJIaW50KCksXG4gICAgICBsaW5rTm9kZXM6IChmcm9tSWQ6IHN0cmluZywgdG9JZDogc3RyaW5nKSA9PiB0aGlzLmNoYXJ0U2NlbmUuYXR0ZW1wdExpbmsoZnJvbUlkLCB0b0lkKSxcbiAgICAgIHNlbGVjdFRoZW1lOiAobW90aWZJZDogTW90aWZJZCwgY2hvaWNlSWQ6IHN0cmluZykgPT4gdGhpcy5zZWxlY3RUaGVtZUNob2ljZShtb3RpZklkLCBjaG9pY2VJZCksXG4gICAgICByZXNldEdhbWU6ICgpID0+IHRoaXMucmVzZXRHYW1lKCksXG4gICAgfTtcbiAgfVxufVxuXG5jb25zdCBhcHAgPSBuZXcgTW90aWZDb25zdGVsbGF0aW9uQXBwKCk7XG52b2lkIGFwcC5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgU3RhckNoYXJ0QXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgYmdtTG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbW90aWYtY29uc3RlbGxhdGlvbi1tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRQcm9taXNlID0gdGhpcy5hdWRpb1xuICAgICAgICAubG9hZCh7IGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc3RhcmNoYXJ0Lm1wMycgfSlcbiAgICAgICAgLnRoZW4oKHJlcykgPT4ge1xuICAgICAgICAgIHRoaXMuYmdtTG9hZGVkID0gcmVzLmxvYWRlZC5pbmNsdWRlcygnYmdtJyk7XG4gICAgICAgICAgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjksIGZhZGVNczogOTAwIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAvLyBHcmFjZWZ1bCBmYWxsYmFjayBpZiBhdWRpbyBkZWNvZGUgZmFpbHMgaW4gaGVhZGxlc3MgYnJvd3NlclxuICAgICAgICB9KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYmdtTG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjksIGZhZGVNczogOTAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTZWxlY3QoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5hdWRpby5jb250ZXh0O1xuICAgIGNvbnN0IG91dCA9IHRoaXMuYXVkaW8uc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IHRoaXMuYXVkaW8uaXNNdXRlZCgpKSByZXR1cm47XG5cbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBvdmVydG9uZSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG5cbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvdmVydG9uZS50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDU4Ny4zMywgbm93KTsgLy8gRDVcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNzgzLjk5LCBub3cgKyAwLjA5KTsgLy8gRzVcbiAgICBvdmVydG9uZS5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTE3NC42Niwgbm93KTtcblxuICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTgsIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMDEsIG5vdyArIDAuMjgpO1xuXG4gICAgY29uc3Qgb3ZlcnRvbmVHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvdmVydG9uZUdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjA1LCBub3cpO1xuXG4gICAgb3NjLmNvbm5lY3QoZ2Fpbik7XG4gICAgb3ZlcnRvbmUuY29ubmVjdChvdmVydG9uZUdhaW4pO1xuICAgIG92ZXJ0b25lR2Fpbi5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuXG4gICAgb3NjLnN0YXJ0KG5vdyk7XG4gICAgb3ZlcnRvbmUuc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjMpO1xuICAgIG92ZXJ0b25lLnN0b3Aobm93ICsgMC4zKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TGlua1N1Y2Nlc3Moc3RlcEluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAvLyBBc2NlbmRpbmcgY2VsZXN0aWFsIHBlbnRhdG9uaWMgaW50ZXJ2YWxzXG4gICAgY29uc3QgYmFzZU5vdGVzID0gWzUyMy4yNSwgNjU5LjI1LCA3ODMuOTksIDEwNDYuNV07XG4gICAgY29uc3Qgcm9vdCA9IGJhc2VOb3Rlc1tNYXRoLm1pbihzdGVwSW5kZXgsIGJhc2VOb3Rlcy5sZW5ndGggLSAxKV07XG4gICAgY29uc3Qgbm90ZXMgPSBbcm9vdCwgcm9vdCAqIDEuMjUsIHJvb3QgKiAxLjVdO1xuXG4gICAgbm90ZXMuZm9yRWFjaCgoZnJlcSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaWR4ICogMC4wNTU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IGlkeCA9PT0gMiA/ICd0cmlhbmdsZScgOiAnc2luZSc7XG4gICAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKGZyZXEsIHQpO1xuXG4gICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDAxLCB0KTtcbiAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE2IC0gaWR4ICogMC4wMiwgdCArIDAuMDIpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCB0ICsgMC41NSk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC41OCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU1pc21hdGNoKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIC8vIFNvZnQgbXV0ZWQgd2FybSBhbWJlciBwdWxzZSAobm9uLWhhcnNoKVxuICAgIGNvbnN0IG9zYzEgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IG9zYzIgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGZpbHRlciA9IGN0eC5jcmVhdGVCaXF1YWRGaWx0ZXIoKTtcbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcblxuICAgIG9zYzEudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjMi50eXBlID0gJ3NpbmUnO1xuICAgIG9zYzEuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE5Niwgbm93KTtcbiAgICBvc2MxLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDE1NSwgbm93ICsgMC4yMik7XG4gICAgb3NjMi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTg1LCBub3cpO1xuICAgIG9zYzIuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMTQ2LCBub3cgKyAwLjIyKTtcblxuICAgIGZpbHRlci50eXBlID0gJ2xvd3Bhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoNDgwLCBub3cpO1xuXG4gICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgbm93KTtcbiAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yMiwgbm93ICsgMC4wMik7XG4gICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCBub3cgKyAwLjI4KTtcblxuICAgIG9zYzEuY29ubmVjdChmaWx0ZXIpO1xuICAgIG9zYzIuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuXG4gICAgb3NjMS5zdGFydChub3cpO1xuICAgIG9zYzIuc3RhcnQobm93KTtcbiAgICBvc2MxLnN0b3Aobm93ICsgMC4zKTtcbiAgICBvc2MyLnN0b3Aobm93ICsgMC4zKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SGludFB1bHNlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGZyZXFzID0gWzQ0MCwgNjU5LjI1LCA4ODBdO1xuICAgIGZyZXFzLmZvckVhY2goKGYsIGkpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wODtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmLCB0KTtcblxuICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAwMSwgdCk7XG4gICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xMSwgdCArIDAuMDMpO1xuICAgICAgZ2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDAxLCB0ICsgMC40NSk7XG5cbiAgICAgIG9zYy5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC40OCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNvbnN0ZWxsYXRpb25Db21wbGV0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmF1ZGlvLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5hdWRpby5zZnhHYWluO1xuICAgIGlmICghY3R4IHx8ICFvdXQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAvLyBMdW1pbm91cyBMeWRpYW4gaGFycCBzd2VsbFxuICAgIGNvbnN0IGNob3JkID0gWzM5Mi4wLCA0OTMuODgsIDU4Ny4zMywgNzM5Ljk5LCA5ODcuNzcsIDExNzQuNjZdO1xuICAgIGNob3JkLmZvckVhY2goKGZyZXEsIGkpID0+IHtcbiAgICAgIGNvbnN0IHQgPSBub3cgKyBpICogMC4wNjU7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9IGkgJSAyID09PSAwID8gJ3NpbmUnIDogJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG5cbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTQsIHQgKyAwLjAzKTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgdCArIDAuOTUpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDEuMCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVZpY3RvcnlGYW5mYXJlKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBvdXQgPSB0aGlzLmF1ZGlvLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCB8fCB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IGFycGVnZ2lvID0gWzI2MS42MywgMzI5LjYzLCAzOTIuMCwgNDkzLjg4LCA1ODcuMzMsIDc4My45OSwgMTA0Ni41XTtcbiAgICBhcnBlZ2dpby5mb3JFYWNoKChmcmVxLCBpKSA9PiB7XG4gICAgICBjb25zdCB0ID0gbm93ICsgaSAqIDAuMDg7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgdCk7XG5cbiAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMDEsIHQpO1xuICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMTUsIHQgKyAwLjA0KTtcbiAgICAgIGdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAwMSwgdCArIDEuMzUpO1xuXG4gICAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHQpO1xuICAgICAgb3NjLnN0b3AodCArIDEuNCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IENIQVBURVJTLCBNT1RJRlMsIE1PVElGX09SREVSLCBTVEFSX05PREVTLCBnZXRTdGFyTm9kZUJ5SWQgfSBmcm9tICcuLi9zdG9yeURhdGEnO1xuaW1wb3J0IHR5cGUgeyBDb25zdGVsbGF0aW9uTGluaywgTW90aWZJZCwgU3Rhck5vZGVEYXRhIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIENoYXJ0U2NlbmVDYWxsYmFja3Mge1xuICBvblNjZW5lUmVhZHk6ICgpID0+IHZvaWQ7XG4gIG9uQ2hhcHRlckZvY3VzOiAoY2hhcHRlckluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uTGlua1N1Y2Nlc3M6IChsaW5rOiBDb25zdGVsbGF0aW9uTGluaywgdG90YWxMaW5rc0Zvck1vdGlmOiBudW1iZXIsIG1vdGlmQ29tcGxldGU6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uTGlua01pc21hdGNoOiAoZnJvbTogU3Rhck5vZGVEYXRhLCB0bzogU3Rhck5vZGVEYXRhKSA9PiB2b2lkO1xuICBvbk5vZGVTZWxlY3RlZDogKG5vZGU6IFN0YXJOb2RlRGF0YSB8IG51bGwpID0+IHZvaWQ7XG4gIG9uSGludFRyaWdnZXJlZDogKGZyb206IFN0YXJOb2RlRGF0YSwgdG86IFN0YXJOb2RlRGF0YSkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIEJnU3RhciB7XG4gIG54OiBudW1iZXI7IC8vIG5vcm1hbGl6ZWQgMC4uMVxuICBueTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgYmFzZUFscGhhOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTdGFyUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIE5vZGVWaXN1YWwge1xuICBkYXRhOiBTdGFyTm9kZURhdGE7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgaGFsbzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJhZGdlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbiAgd29iYmxlVW50aWw6IG51bWJlcjtcbiAgYW1iZXJVbnRpbDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgTWlzbWF0Y2hGbGFzaCB7XG4gIGZyb21JZDogc3RyaW5nO1xuICB0b0lkOiBzdHJpbmc7XG4gIGV4cGlyZXNBdDogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQ2hhcnRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgY2FsbGJhY2tzITogQ2hhcnRTY2VuZUNhbGxiYWNrcztcblxuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3RhcmZpZWxkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJhZGFyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxpbmVzR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHF1YWRyYW50TGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG5cbiAgcHJpdmF0ZSBiZ1N0YXJzOiBCZ1N0YXJbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogU3RhclBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBub2RlVmlzdWFsczogTWFwPHN0cmluZywgTm9kZVZpc3VhbD4gPSBuZXcgTWFwKCk7XG5cbiAgcHJpdmF0ZSBsaW5rczogQ29uc3RlbGxhdGlvbkxpbmtbXSA9IFtdO1xuICBwcml2YXRlIGNvbXBsZXRlZE1vdGlmczogU2V0PE1vdGlmSWQ+ID0gbmV3IFNldCgpO1xuICBwcml2YXRlIG1hcHBlZE1vdGlmczogU2V0PE1vdGlmSWQ+ID0gbmV3IFNldCgpO1xuXG4gIHByaXZhdGUgc2VsZWN0ZWROb2RlSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdnaW5nRnJvbUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwb2ludGVyV29ybGQgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBpc1BvaW50ZXJEb3duID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjaGFydENlbnRlciA9IHsgeDogNjQwLCB5OiAzNjAgfTtcbiAgcHJpdmF0ZSBjaGFydFJhZGl1cyA9IDIyMDtcbiAgcHJpdmF0ZSBpbnRlcmFjdGl2ZUVuYWJsZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzaW1UaW1lID0gMDtcblxuICBwcml2YXRlIGhpbnRQYWlyOiB7IGZyb21JZDogc3RyaW5nOyB0b0lkOiBzdHJpbmc7IHN0YXJ0ZWRBdDogbnVtYmVyOyBleHBpcmVzQXQ6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbWlzbWF0Y2hGbGFzaDogTWlzbWF0Y2hGbGFzaCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZvY3VzZWROb2RlSW5kZXggPSAwO1xuICBwcml2YXRlIGxhc3RHYW1lcGFkUG9sbCA9IDA7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zID0geyBhOiBmYWxzZSwgeDogZmFsc2UsIGxlZnQ6IGZhbHNlLCByaWdodDogZmFsc2UgfTtcblxuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdDaGFydFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDYWxsYmFja3MoY2I6IENoYXJ0U2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNiO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGFyY2hhcnRfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL3N0YXJjaGFydF9iZy5wbmcnKTtcbiAgICBmb3IgKGNvbnN0IG1vdGlmSWQgb2YgTU9USUZfT1JERVIpIHtcbiAgICAgIGNvbnN0IG0gPSBNT1RJRlNbbW90aWZJZF07XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UobS5zcHJpdGVLZXksIG0uc3ByaXRlUGF0aCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIHN0YXRlIHNhZmVseVxuICAgIHRoaXMubGlua3MgPSBbXTtcbiAgICB0aGlzLmNvbXBsZXRlZE1vdGlmcy5jbGVhcigpO1xuICAgIHRoaXMubWFwcGVkTW90aWZzLmNsZWFyKCk7XG4gICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG51bGw7XG4gICAgdGhpcy5kcmFnZ2luZ0Zyb21JZCA9IG51bGw7XG4gICAgdGhpcy5pc1BvaW50ZXJEb3duID0gZmFsc2U7XG4gICAgdGhpcy5oaW50UGFpciA9IG51bGw7XG4gICAgdGhpcy5taXNtYXRjaEZsYXNoID0gbnVsbDtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMubm9kZVZpc3VhbHMuY2xlYXIoKTtcbiAgICB0aGlzLnF1YWRyYW50TGFiZWxzID0gW107XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLmZvY3VzZWROb2RlSW5kZXggPSAwO1xuXG4gICAgLy8gQmFja2dyb3VuZCBpbWFnZVxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGFyY2hhcnRfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gUHJvY2VkdXJhbCBncmFwaGljcyBsYXllcnNcbiAgICB0aGlzLnN0YXJmaWVsZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy5yYWRhckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5saW5lc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyBEZXRlcm1pbmlzdGljIHR3aW5rbGluZyBzdGFyZmllbGRcbiAgICB0aGlzLmJnU3RhcnMgPSBbXTtcbiAgICBsZXQgc2VlZCA9IDQyMTk7XG4gICAgY29uc3QgcmFuZCA9ICgpID0+IHtcbiAgICAgIHNlZWQgPSAoc2VlZCAqIDE2ODA3KSAlIDIxNDc0ODM2NDc7XG4gICAgICByZXR1cm4gKHNlZWQgLSAxKSAvIDIxNDc0ODM2NDY7XG4gICAgfTtcbiAgICBjb25zdCBwYWxldHRlID0gWzB4ZmZmZmZmLCAweGRiZWFmZSwgMHhlN2M5N2EsIDB4YzRiNWZkLCAweDk5ZjZlNF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxMTA7IGkrKykge1xuICAgICAgdGhpcy5iZ1N0YXJzLnB1c2goe1xuICAgICAgICBueDogcmFuZCgpLFxuICAgICAgICBueTogcmFuZCgpLFxuICAgICAgICByYWRpdXM6IDAuNyArIHJhbmQoKSAqIDEuNixcbiAgICAgICAgYmFzZUFscGhhOiAwLjE4ICsgcmFuZCgpICogMC41OCxcbiAgICAgICAgc3BlZWQ6IDAuNyArIHJhbmQoKSAqIDIuMixcbiAgICAgICAgcGhhc2U6IHJhbmQoKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtNYXRoLmZsb29yKHJhbmQoKSAqIHBhbGV0dGUubGVuZ3RoKV0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBRdWFkcmFudCBSb21hbiBudW1lcmFsIG1hcmtlcnMgb24gdGhlIHN0YXItY2hhcnRcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgQ0hBUFRFUlNbaV0ubnVtZXJhbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZTdjOTdhJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAgIC5zZXRBbHBoYSgwLjcyKVxuICAgICAgICAuc2V0RGVwdGgoMyk7XG4gICAgICB0aGlzLnF1YWRyYW50TGFiZWxzLnB1c2gobGJsKTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgMTIgbHVtaW5vdXMgbW90aWYgc3RhciBub2Rlc1xuICAgIGZvciAoY29uc3Qgbm9kZURhdGEgb2YgU1RBUl9OT0RFUykge1xuICAgICAgY29uc3QgbW90aWYgPSBNT1RJRlNbbm9kZURhdGEubW90aWZJZF07XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNik7XG5cbiAgICAgIGNvbnN0IGhhbG8gPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMjgsIG1vdGlmLmNvbG9ySW50LCAwLjE2KTtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgMjQsIDB4MDkwZDFlLCAwLjc4KTtcbiAgICAgIHJpbmcuc2V0U3Ryb2tlU3R5bGUoMS44LCBtb3RpZi5jb2xvckludCwgMC42NSk7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIG1vdGlmLnNwcml0ZUtleSkuc2V0T3JpZ2luKDAuNSk7XG4gICAgICBjb25zdCBiYWRnZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgxNiwgMTYsIENIQVBURVJTW25vZGVEYXRhLmNoYXB0ZXJJbmRleF0ubnVtZXJhbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZjhmYWZmJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGMxMzJkJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IGxlZnQ6IDQsIHJpZ2h0OiA0LCB0b3A6IDEsIGJvdHRvbTogMSB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW2hhbG8sIHJpbmcsIHNwcml0ZSwgYmFkZ2VUZXh0XSk7XG5cbiAgICAgIC8vIEdlbmVyb3VzIGludGVyYWN0aXZlIGNpcmNsZSAoPj0gNDhweCBkaWFtZXRlciBmb3IgdGh1bWItZnJpZW5kbHkgdG91Y2gpXG4gICAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUobmV3IFBoYXNlci5HZW9tLkNpcmNsZSgwLCAwLCAzMiksIFBoYXNlci5HZW9tLkNpcmNsZS5Db250YWlucyk7XG4gICAgICBpZiAoY29udGFpbmVyLmlucHV0KSB7XG4gICAgICAgIGNvbnRhaW5lci5pbnB1dC5jdXJzb3IgPSAncG9pbnRlcic7XG4gICAgICB9XG5cbiAgICAgIGNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmludGVyYWN0aXZlRW5hYmxlZCkgcmV0dXJuO1xuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZC54ID0gcG9pbnRlci54O1xuICAgICAgICB0aGlzLnBvaW50ZXJXb3JsZC55ID0gcG9pbnRlci55O1xuICAgICAgICB0aGlzLmlzUG9pbnRlckRvd24gPSB0cnVlO1xuICAgICAgICB0aGlzLmhhbmRsZU5vZGVQb2ludGVyRG93bihub2RlRGF0YSk7XG4gICAgICB9KTtcblxuICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmludGVyYWN0aXZlRW5hYmxlZCkgcmV0dXJuO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25DaGFwdGVyRm9jdXMobm9kZURhdGEuY2hhcHRlckluZGV4KTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICAgICAgc2NhbGU6ICh0aGlzLm5vZGVWaXN1YWxzLmdldChub2RlRGF0YS5pZCk/LmJhc2VTY2FsZSA/PyAwLjE2KSAqIDEuMTYsXG4gICAgICAgICAgZHVyYXRpb246IDEzMCxcbiAgICAgICAgICBlYXNlOiAnU2luZS5lYXNlT3V0JyxcbiAgICAgICAgfSk7XG4gICAgICB9KTtcblxuICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgICBjb25zdCBudiA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KG5vZGVEYXRhLmlkKTtcbiAgICAgICAgaWYgKCFudikgcmV0dXJuO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgICAgICBzY2FsZTogbnYuYmFzZVNjYWxlLFxuICAgICAgICAgIGR1cmF0aW9uOiAxNTAsXG4gICAgICAgICAgZWFzZTogJ1NpbmUuZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMubm9kZVZpc3VhbHMuc2V0KG5vZGVEYXRhLmlkLCB7XG4gICAgICAgIGRhdGE6IG5vZGVEYXRhLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIGhhbG8sXG4gICAgICAgIHJpbmcsXG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgYmFkZ2VUZXh0LFxuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICBiYXNlU2NhbGU6IDAuMTYsXG4gICAgICAgIHdvYmJsZVVudGlsOiAwLFxuICAgICAgICBhbWJlclVudGlsOiAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgbW92ZSAvIHVwIGZvciBkcmFnLXRvLWNvbm5lY3QgYW5kIGJhY2tncm91bmQgY2FuY2VsXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnggPSBwb2ludGVyLng7XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC55ID0gcG9pbnRlci55O1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaW50ZXJhY3RpdmVFbmFibGVkKSByZXR1cm47XG4gICAgICB0aGlzLnBvaW50ZXJXb3JsZC54ID0gcG9pbnRlci54O1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueSA9IHBvaW50ZXIueTtcbiAgICAgIGNvbnN0IHdhc0RyYWdnaW5nID0gdGhpcy5kcmFnZ2luZ0Zyb21JZDtcbiAgICAgIHRoaXMuaXNQb2ludGVyRG93biA9IGZhbHNlO1xuICAgICAgdGhpcy5kcmFnZ2luZ0Zyb21JZCA9IG51bGw7XG5cbiAgICAgIGlmICh3YXNEcmFnZ2luZykge1xuICAgICAgICBjb25zdCBkcm9wVGFyZ2V0ID0gdGhpcy5maW5kTm9kZUF0UG9pbnQocG9pbnRlci54LCBwb2ludGVyLnksIDQwKTtcbiAgICAgICAgaWYgKGRyb3BUYXJnZXQgJiYgZHJvcFRhcmdldC5pZCAhPT0gd2FzRHJhZ2dpbmcpIHtcbiAgICAgICAgICB0aGlzLmF0dGVtcHRMaW5rKHdhc0RyYWdnaW5nLCBkcm9wVGFyZ2V0LmlkKTtcbiAgICAgICAgICB0aGlzLnNldFNlbGVjdGVkTm9kZShudWxsKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQ2xpY2tpbmcgZW1wdHkgc2t5IGNhbmNlbHMgY3VycmVudCBzZWxlY3Rpb25cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgY3VycmVudGx5T3ZlcjogUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3RbXSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmludGVyYWN0aXZlRW5hYmxlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5wb2ludGVyV29ybGQueCA9IHBvaW50ZXIueDtcbiAgICAgIHRoaXMucG9pbnRlcldvcmxkLnkgPSBwb2ludGVyLnk7XG4gICAgICBpZiAoY3VycmVudGx5T3Zlci5sZW5ndGggPT09IDAgJiYgdGhpcy5zZWxlY3RlZE5vZGVJZCkge1xuICAgICAgICB0aGlzLnNldFNlbGVjdGVkTm9kZShudWxsKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEluaXRpYWwgcmVzcG9uc2l2ZSBsYXlvdXRcbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICAvLyBTdWJzY3JpYmUgdG8gc2NhbGUgcmVzaXplIGFuZCBjbGVhbiB1cCBvbiBzaHV0ZG93blxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uU2NlbmVSZWFkeSgpO1xuICB9XG5cbiAgcHVibGljIHNldEludGVyYWN0aXZlRW5hYmxlZChlbmFibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pbnRlcmFjdGl2ZUVuYWJsZWQgPSBlbmFibGVkO1xuICAgIGlmICghZW5hYmxlZCkge1xuICAgICAgdGhpcy5zZXRTZWxlY3RlZE5vZGUobnVsbCk7XG4gICAgICB0aGlzLmRyYWdnaW5nRnJvbUlkID0gbnVsbDtcbiAgICAgIHRoaXMuaXNQb2ludGVyRG93biA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBtYXJrTW90aWZNYXBwZWQobW90aWZJZDogTW90aWZJZCk6IHZvaWQge1xuICAgIHRoaXMubWFwcGVkTW90aWZzLmFkZChtb3RpZklkKTtcbiAgICAvLyBDZWxlYnJhdGUgd2l0aCBzdGFyYnVyc3QgcGFydGljbGVzIGZyb20gYWxsIDQgbm9kZXMgb2YgdGhpcyBtb3RpZlxuICAgIGZvciAoY29uc3QgbnYgb2YgdGhpcy5ub2RlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgaWYgKG52LmRhdGEubW90aWZJZCA9PT0gbW90aWZJZCkge1xuICAgICAgICB0aGlzLnNwYXduQnVyc3QobnYueCwgbnYueSwgTU9USUZTW21vdGlmSWRdLmNvbG9ySW50LCAxNCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2V0Q2hhcnQoKTogdm9pZCB7XG4gICAgdGhpcy5saW5rcyA9IFtdO1xuICAgIHRoaXMuY29tcGxldGVkTW90aWZzLmNsZWFyKCk7XG4gICAgdGhpcy5tYXBwZWRNb3RpZnMuY2xlYXIoKTtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnaW5nRnJvbUlkID0gbnVsbDtcbiAgICB0aGlzLmlzUG9pbnRlckRvd24gPSBmYWxzZTtcbiAgICB0aGlzLmhpbnRQYWlyID0gbnVsbDtcbiAgICB0aGlzLm1pc21hdGNoRmxhc2ggPSBudWxsO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgZm9yIChjb25zdCBudiBvZiB0aGlzLm5vZGVWaXN1YWxzLnZhbHVlcygpKSB7XG4gICAgICBudi53b2JibGVVbnRpbCA9IDA7XG4gICAgICBudi5hbWJlclVudGlsID0gMDtcbiAgICB9XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uTm9kZVNlbGVjdGVkKG51bGwpO1xuICB9XG5cbiAgcHVibGljIGdldFNlbGVjdGVkTm9kZUlkKCk6IHN0cmluZyB8IG51bGwge1xuICAgIHJldHVybiB0aGlzLnNlbGVjdGVkTm9kZUlkO1xuICB9XG5cbiAgcHVibGljIGdldExpbmtzQ291bnQoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5saW5rcy5sZW5ndGg7XG4gIH1cblxuICBwdWJsaWMgZ2V0TGlua3NGb3JNb3RpZihtb3RpZklkOiBNb3RpZklkKTogbnVtYmVyIHtcbiAgICByZXR1cm4gdGhpcy5saW5rcy5maWx0ZXIoKGwpID0+IGwubW90aWZJZCA9PT0gbW90aWZJZCkubGVuZ3RoO1xuICB9XG5cbiAgcHVibGljIGdldENoYXJ0Q2VudGVyKCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHsgLi4udGhpcy5jaGFydENlbnRlciB9O1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJQdWxzZUhpbnQoKTogYm9vbGVhbiB7XG4gICAgaWYgKCF0aGlzLmludGVyYWN0aXZlRW5hYmxlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHBhaXIgPSB0aGlzLmZpbmROZXh0SGludFBhaXIoKTtcbiAgICBpZiAoIXBhaXIpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuaGludFBhaXIgPSB7XG4gICAgICBmcm9tSWQ6IHBhaXIuZnJvbS5pZCxcbiAgICAgIHRvSWQ6IHBhaXIudG8uaWQsXG4gICAgICBzdGFydGVkQXQ6IHRoaXMuc2ltVGltZSxcbiAgICAgIGV4cGlyZXNBdDogdGhpcy5zaW1UaW1lICsgMy40LFxuICAgIH07XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uSGludFRyaWdnZXJlZChwYWlyLmZyb20sIHBhaXIudG8pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGF0dGVtcHRMaW5rKGZyb21JZDogc3RyaW5nLCB0b0lkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAoZnJvbUlkID09PSB0b0lkKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgZnJvbU5vZGUgPSBnZXRTdGFyTm9kZUJ5SWQoZnJvbUlkKTtcbiAgICBjb25zdCB0b05vZGUgPSBnZXRTdGFyTm9kZUJ5SWQodG9JZCk7XG4gICAgaWYgKCFmcm9tTm9kZSB8fCAhdG9Ob2RlKSByZXR1cm4gZmFsc2U7XG5cbiAgICAvLyBNaXNtYXRjaDogZGlmZmVyZW50IG1vdGlmc1xuICAgIGlmIChmcm9tTm9kZS5tb3RpZklkICE9PSB0b05vZGUubW90aWZJZCkge1xuICAgICAgdGhpcy50cmlnZ2VyTWlzbWF0Y2hGZWVkYmFjayhmcm9tTm9kZSwgdG9Ob2RlKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBBbHJlYWR5IGRpcmVjdGx5IGxpbmtlZD9cbiAgICBjb25zdCBleGlzdHMgPSB0aGlzLmxpbmtzLnNvbWUoXG4gICAgICAobCkgPT5cbiAgICAgICAgKGwuZnJvbU5vZGVJZCA9PT0gZnJvbUlkICYmIGwudG9Ob2RlSWQgPT09IHRvSWQpIHx8XG4gICAgICAgIChsLmZyb21Ob2RlSWQgPT09IHRvSWQgJiYgbC50b05vZGVJZCA9PT0gZnJvbUlkKVxuICAgICk7XG4gICAgaWYgKGV4aXN0cykge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8vIEFkZCBsaW5rXG4gICAgY29uc3QgbGluazogQ29uc3RlbGxhdGlvbkxpbmsgPSB7XG4gICAgICBtb3RpZklkOiBmcm9tTm9kZS5tb3RpZklkLFxuICAgICAgZnJvbU5vZGVJZDogZnJvbUlkLFxuICAgICAgdG9Ob2RlSWQ6IHRvSWQsXG4gICAgICBmcm9tQ2hhcHRlcjogZnJvbU5vZGUuY2hhcHRlckluZGV4LFxuICAgICAgdG9DaGFwdGVyOiB0b05vZGUuY2hhcHRlckluZGV4LFxuICAgIH07XG4gICAgdGhpcy5saW5rcy5wdXNoKGxpbmspO1xuXG4gICAgLy8gQ2xlYXIgYWN0aXZlIGhpbnQgaWYgaXQgbWF0Y2hlZFxuICAgIGlmIChcbiAgICAgIHRoaXMuaGludFBhaXIgJiZcbiAgICAgICgodGhpcy5oaW50UGFpci5mcm9tSWQgPT09IGZyb21JZCAmJiB0aGlzLmhpbnRQYWlyLnRvSWQgPT09IHRvSWQpIHx8XG4gICAgICAgICh0aGlzLmhpbnRQYWlyLmZyb21JZCA9PT0gdG9JZCAmJiB0aGlzLmhpbnRQYWlyLnRvSWQgPT09IGZyb21JZCkpXG4gICAgKSB7XG4gICAgICB0aGlzLmhpbnRQYWlyID0gbnVsbDtcbiAgICB9XG5cbiAgICBjb25zdCBmcm9tVmlzID0gdGhpcy5ub2RlVmlzdWFscy5nZXQoZnJvbUlkKTtcbiAgICBjb25zdCB0b1ZpcyA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KHRvSWQpO1xuICAgIGNvbnN0IGNvbG9yID0gTU9USUZTW2Zyb21Ob2RlLm1vdGlmSWRdLmNvbG9ySW50O1xuICAgIGlmIChmcm9tVmlzKSB0aGlzLnNwYXduQnVyc3QoZnJvbVZpcy54LCBmcm9tVmlzLnksIGNvbG9yLCAxMCk7XG4gICAgaWYgKHRvVmlzKSB0aGlzLnNwYXduQnVyc3QodG9WaXMueCwgdG9WaXMueSwgY29sb3IsIDEyKTtcblxuICAgIGNvbnN0IG1vdGlmQ29tcGxldGUgPSB0aGlzLmlzTW90aWZGdWxseUNvbm5lY3RlZChmcm9tTm9kZS5tb3RpZklkKTtcbiAgICBjb25zdCBmaXJzdENvbXBsZXRpb24gPSBtb3RpZkNvbXBsZXRlICYmICF0aGlzLmNvbXBsZXRlZE1vdGlmcy5oYXMoZnJvbU5vZGUubW90aWZJZCk7XG4gICAgaWYgKGZpcnN0Q29tcGxldGlvbikge1xuICAgICAgdGhpcy5jb21wbGV0ZWRNb3RpZnMuYWRkKGZyb21Ob2RlLm1vdGlmSWQpO1xuICAgIH1cblxuICAgIGNvbnN0IG1vdGlmTGlua0NvdW50ID0gdGhpcy5nZXRMaW5rc0Zvck1vdGlmKGZyb21Ob2RlLm1vdGlmSWQpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkxpbmtTdWNjZXNzKGxpbmssIG1vdGlmTGlua0NvdW50LCBmaXJzdENvbXBsZXRpb24pO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGFkdmFuY2VTaW11bGF0aW9uKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjAxNikpO1xuICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgdGhpcy5zdGVwRnJhbWUoZHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjeWNsZUtleWJvYXJkRm9jdXMoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5pbnRlcmFjdGl2ZUVuYWJsZWQpIHJldHVybjtcbiAgICB0aGlzLmZvY3VzZWROb2RlSW5kZXggPSAodGhpcy5mb2N1c2VkTm9kZUluZGV4ICsgZGVsdGEgKyBTVEFSX05PREVTLmxlbmd0aCkgJSBTVEFSX05PREVTLmxlbmd0aDtcbiAgICBjb25zdCBub2RlID0gU1RBUl9OT0RFU1t0aGlzLmZvY3VzZWROb2RlSW5kZXhdO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkNoYXB0ZXJGb2N1cyhub2RlLmNoYXB0ZXJJbmRleCk7XG4gIH1cblxuICBwdWJsaWMgYWN0aXZhdGVLZXlib2FyZEZvY3VzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5pbnRlcmFjdGl2ZUVuYWJsZWQpIHJldHVybjtcbiAgICBjb25zdCBub2RlID0gU1RBUl9OT0RFU1t0aGlzLmZvY3VzZWROb2RlSW5kZXhdO1xuICAgIGlmICghbm9kZSkgcmV0dXJuO1xuICAgIHRoaXMuaGFuZGxlTm9kZVBvaW50ZXJEb3duKG5vZGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVOb2RlUG9pbnRlckRvd24obm9kZTogU3Rhck5vZGVEYXRhKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uQ2hhcHRlckZvY3VzKG5vZGUuY2hhcHRlckluZGV4KTtcblxuICAgIGlmICghdGhpcy5zZWxlY3RlZE5vZGVJZCkge1xuICAgICAgdGhpcy5zZXRTZWxlY3RlZE5vZGUobm9kZS5pZCk7XG4gICAgICB0aGlzLmRyYWdnaW5nRnJvbUlkID0gbm9kZS5pZDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zZWxlY3RlZE5vZGVJZCA9PT0gbm9kZS5pZCkge1xuICAgICAgdGhpcy5zZXRTZWxlY3RlZE5vZGUobnVsbCk7XG4gICAgICB0aGlzLmRyYWdnaW5nRnJvbUlkID0gbnVsbDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBdHRlbXB0IHRvIGNvbm5lY3Qgc2VsZWN0ZWROb2RlSWQgLT4gbm9kZS5pZFxuICAgIGNvbnN0IGxpbmtlZCA9IHRoaXMuYXR0ZW1wdExpbmsodGhpcy5zZWxlY3RlZE5vZGVJZCwgbm9kZS5pZCk7XG4gICAgaWYgKGxpbmtlZCkge1xuICAgICAgLy8gS2VlcCBjaGFpbmluZyBzbW9vdGhseSBpZiBtb3RpZiBpcyBzdGlsbCBpbmNvbXBsZXRlOyBvdGhlcndpc2UgY2xlYXIgc2VsZWN0aW9uXG4gICAgICBpZiAodGhpcy5jb21wbGV0ZWRNb3RpZnMuaGFzKG5vZGUubW90aWZJZCkpIHtcbiAgICAgICAgdGhpcy5zZXRTZWxlY3RlZE5vZGUobnVsbCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNldFNlbGVjdGVkTm9kZShub2RlLmlkKTtcbiAgICAgICAgdGhpcy5kcmFnZ2luZ0Zyb21JZCA9IG5vZGUuaWQ7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2V0U2VsZWN0ZWROb2RlKG51bGwpO1xuICAgICAgdGhpcy5kcmFnZ2luZ0Zyb21JZCA9IG51bGw7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXRTZWxlY3RlZE5vZGUobm9kZUlkOiBzdHJpbmcgfCBudWxsKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZE5vZGVJZCA9IG5vZGVJZDtcbiAgICBjb25zdCBub2RlID0gbm9kZUlkID8gZ2V0U3Rhck5vZGVCeUlkKG5vZGVJZCkgPz8gbnVsbCA6IG51bGw7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uTm9kZVNlbGVjdGVkKG5vZGUpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyTWlzbWF0Y2hGZWVkYmFjayhmcm9tOiBTdGFyTm9kZURhdGEsIHRvOiBTdGFyTm9kZURhdGEpOiB2b2lkIHtcbiAgICAvLyBHZW50bGUgY2FtZXJhIG1pY3JvLXZpYnJhdGlvblxuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE3NSwgMC4wMDMyKTtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgdHlwZW9mIG5hdmlnYXRvci52aWJyYXRlID09PSAnZnVuY3Rpb24nKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxOCk7XG4gICAgfVxuXG4gICAgY29uc3QgZnJvbVZpcyA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KGZyb20uaWQpO1xuICAgIGNvbnN0IHRvVmlzID0gdGhpcy5ub2RlVmlzdWFscy5nZXQodG8uaWQpO1xuICAgIGNvbnN0IHVudGlsID0gdGhpcy5zaW1UaW1lICsgMC42NTtcbiAgICBpZiAoZnJvbVZpcykge1xuICAgICAgZnJvbVZpcy53b2JibGVVbnRpbCA9IHVudGlsO1xuICAgICAgZnJvbVZpcy5hbWJlclVudGlsID0gdW50aWwgKyAwLjM1O1xuICAgIH1cbiAgICBpZiAodG9WaXMpIHtcbiAgICAgIHRvVmlzLndvYmJsZVVudGlsID0gdW50aWw7XG4gICAgICB0b1Zpcy5hbWJlclVudGlsID0gdW50aWwgKyAwLjM1O1xuICAgIH1cbiAgICB0aGlzLm1pc21hdGNoRmxhc2ggPSB7XG4gICAgICBmcm9tSWQ6IGZyb20uaWQsXG4gICAgICB0b0lkOiB0by5pZCxcbiAgICAgIGV4cGlyZXNBdDogdGhpcy5zaW1UaW1lICsgMC45LFxuICAgIH07XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25MaW5rTWlzbWF0Y2goZnJvbSwgdG8pO1xuICB9XG5cbiAgcHJpdmF0ZSBpc01vdGlmRnVsbHlDb25uZWN0ZWQobW90aWZJZDogTW90aWZJZCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG1vdGlmTm9kZXMgPSBTVEFSX05PREVTLmZpbHRlcigobikgPT4gbi5tb3RpZklkID09PSBtb3RpZklkKS5tYXAoKG4pID0+IG4uaWQpO1xuICAgIGNvbnN0IG1vdGlmTGlua3MgPSB0aGlzLmxpbmtzLmZpbHRlcigobCkgPT4gbC5tb3RpZklkID09PSBtb3RpZklkKTtcbiAgICBpZiAobW90aWZMaW5rcy5sZW5ndGggPCAzKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBhZGogPSBuZXcgTWFwPHN0cmluZywgc3RyaW5nW10+KCk7XG4gICAgZm9yIChjb25zdCBpZCBvZiBtb3RpZk5vZGVzKSBhZGouc2V0KGlkLCBbXSk7XG4gICAgZm9yIChjb25zdCBsIG9mIG1vdGlmTGlua3MpIHtcbiAgICAgIGFkai5nZXQobC5mcm9tTm9kZUlkKT8ucHVzaChsLnRvTm9kZUlkKTtcbiAgICAgIGFkai5nZXQobC50b05vZGVJZCk/LnB1c2gobC5mcm9tTm9kZUlkKTtcbiAgICB9XG5cbiAgICBjb25zdCB2aXNpdGVkID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gICAgY29uc3QgcXVldWUgPSBbbW90aWZOb2Rlc1swXV07XG4gICAgdmlzaXRlZC5hZGQobW90aWZOb2Rlc1swXSk7XG4gICAgd2hpbGUgKHF1ZXVlLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGN1ciA9IHF1ZXVlLnNoaWZ0KCkhO1xuICAgICAgZm9yIChjb25zdCBuZXh0IG9mIGFkai5nZXQoY3VyKSA/PyBbXSkge1xuICAgICAgICBpZiAoIXZpc2l0ZWQuaGFzKG5leHQpKSB7XG4gICAgICAgICAgdmlzaXRlZC5hZGQobmV4dCk7XG4gICAgICAgICAgcXVldWUucHVzaChuZXh0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gdmlzaXRlZC5zaXplID09PSBtb3RpZk5vZGVzLmxlbmd0aDtcbiAgfVxuXG4gIHByaXZhdGUgZmluZE5leHRIaW50UGFpcigpOiB7IGZyb206IFN0YXJOb2RlRGF0YTsgdG86IFN0YXJOb2RlRGF0YSB9IHwgbnVsbCB7XG4gICAgLy8gUHJlZmVyIGN1cnJlbnRseSBzZWxlY3RlZCBtb3RpZiBpZiBpbmNvbXBsZXRlXG4gICAgY29uc3Qgc2VsZWN0ZWRNb3RpZiA9IHRoaXMuc2VsZWN0ZWROb2RlSWQgPyBnZXRTdGFyTm9kZUJ5SWQodGhpcy5zZWxlY3RlZE5vZGVJZCk/Lm1vdGlmSWQgOiB1bmRlZmluZWQ7XG4gICAgY29uc3Qgb3JkZXI6IE1vdGlmSWRbXSA9IHNlbGVjdGVkTW90aWZcbiAgICAgID8gW3NlbGVjdGVkTW90aWYsIC4uLk1PVElGX09SREVSLmZpbHRlcigobSkgPT4gbSAhPT0gc2VsZWN0ZWRNb3RpZildXG4gICAgICA6IE1PVElGX09SREVSO1xuXG4gICAgZm9yIChjb25zdCBtb3RpZklkIG9mIG9yZGVyKSB7XG4gICAgICBpZiAodGhpcy5jb21wbGV0ZWRNb3RpZnMuaGFzKG1vdGlmSWQpKSBjb250aW51ZTtcbiAgICAgIC8vIENoZWNrIGNvbnNlY3V0aXZlIHBhaXJzIEktPklJLCBJSS0+SUlJLCBJSUktPklWXG4gICAgICBmb3IgKGxldCBjaCA9IDA7IGNoIDwgMzsgY2grKykge1xuICAgICAgICBjb25zdCBpZEEgPSBgJHttb3RpZklkfS0ke2NofWA7XG4gICAgICAgIGNvbnN0IGlkQiA9IGAke21vdGlmSWR9LSR7Y2ggKyAxfWA7XG4gICAgICAgIGNvbnN0IGFscmVhZHlMaW5rZWQgPSB0aGlzLmxpbmtzLnNvbWUoXG4gICAgICAgICAgKGwpID0+XG4gICAgICAgICAgICAobC5mcm9tTm9kZUlkID09PSBpZEEgJiYgbC50b05vZGVJZCA9PT0gaWRCKSB8fFxuICAgICAgICAgICAgKGwuZnJvbU5vZGVJZCA9PT0gaWRCICYmIGwudG9Ob2RlSWQgPT09IGlkQSlcbiAgICAgICAgKTtcbiAgICAgICAgaWYgKCFhbHJlYWR5TGlua2VkKSB7XG4gICAgICAgICAgY29uc3QgZnJvbSA9IGdldFN0YXJOb2RlQnlJZChpZEEpO1xuICAgICAgICAgIGNvbnN0IHRvID0gZ2V0U3Rhck5vZGVCeUlkKGlkQik7XG4gICAgICAgICAgaWYgKGZyb20gJiYgdG8pIHJldHVybiB7IGZyb20sIHRvIH07XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGZpbmROb2RlQXRQb2ludCh4OiBudW1iZXIsIHk6IG51bWJlciwgcmFkaXVzUHg6IG51bWJlcik6IFN0YXJOb2RlRGF0YSB8IG51bGwge1xuICAgIGxldCBiZXN0OiBTdGFyTm9kZURhdGEgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgYmVzdERpc3QgPSByYWRpdXNQeCAqIHJhZGl1c1B4O1xuICAgIGZvciAoY29uc3QgbnYgb2YgdGhpcy5ub2RlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgZHggPSBudi54IC0geDtcbiAgICAgIGNvbnN0IGR5ID0gbnYueSAtIHk7XG4gICAgICBjb25zdCBkMiA9IGR4ICogZHggKyBkeSAqIGR5O1xuICAgICAgaWYgKGQyIDw9IGJlc3REaXN0KSB7XG4gICAgICAgIGJlc3REaXN0ID0gZDI7XG4gICAgICAgIGJlc3QgPSBudi5kYXRhO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYmVzdDtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC40O1xuICAgICAgY29uc3Qgc3BlZWQgPSAyOCArIE1hdGgucmFuZG9tKCkgKiA2ODtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMS42ICsgTWF0aC5yYW5kb20oKSAqIDIuNCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnSW1hZ2UgfHwgd2lkdGggPD0gMCB8fCBoZWlnaHQgPD0gMCkgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBpbWFnZVxuICAgIGNvbnN0IGJnVGV4ID0gdGhpcy5iZ0ltYWdlLnRleHR1cmUuZ2V0U291cmNlSW1hZ2UoKTtcbiAgICBjb25zdCBiZ1cgPSBiZ1RleCA/IGJnVGV4LndpZHRoIDogMjA0ODtcbiAgICBjb25zdCBiZ0ggPSBiZ1RleCA/IGJnVGV4LmhlaWdodCA6IDEwMjQ7XG4gICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gYmdXLCBoZWlnaHQgLyBiZ0gpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgY29uc3QgaXNDb21wYWN0ID0gd2lkdGggPCA5NjAgfHwgaGVpZ2h0IDwgNTQwO1xuXG4gICAgaWYgKGlzQ29tcGFjdCkge1xuICAgICAgLy8gU3Rhci1jaGFydCBjZW50ZXJlZCBpbiBsZWZ0IH42MCUgb2Ygdmlld3BvcnQsIGxlYXZpbmcgcm9vbSBmb3IgZG9ja2VkIHJlYWRlciBvbiByaWdodFxuICAgICAgY29uc3QgYXZhaWxXID0gd2lkdGggKiAwLjY7XG4gICAgICBjb25zdCBhdmFpbEggPSBoZWlnaHQgLSA4MDtcbiAgICAgIHRoaXMuY2hhcnRDZW50ZXIueCA9IE1hdGgubWF4KGF2YWlsVyAqIDAuNSwgMTMwKTtcbiAgICAgIHRoaXMuY2hhcnRDZW50ZXIueSA9IGhlaWdodCAqIDAuNTQ7XG4gICAgICB0aGlzLmNoYXJ0UmFkaXVzID0gTWF0aC5tYXgoOTIsIE1hdGgubWluKGF2YWlsVyAqIDAuNDMsIGF2YWlsSCAqIDAuNDUpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRGVza3RvcDogY2VudHJhbCBzdGFyLWNoYXJ0IGZyYW1lZCBieSA0IG91dGVyIHF1YWRyYW50IGNoYXB0ZXIgY2FyZHNcbiAgICAgIGNvbnN0IGNhcmRNYXJnaW4gPSBNYXRoLm1pbigzMTAsIHdpZHRoICogMC4yNDUpO1xuICAgICAgY29uc3QgY2VudGVyQXZhaWxXID0gTWF0aC5tYXgoMjYwLCB3aWR0aCAtIGNhcmRNYXJnaW4gKiAyIC0gMzYpO1xuICAgICAgY29uc3QgY2VudGVyQXZhaWxIID0gTWF0aC5tYXgoMjQwLCBoZWlnaHQgLSAxNTApO1xuICAgICAgdGhpcy5jaGFydENlbnRlci54ID0gd2lkdGggLyAyO1xuICAgICAgdGhpcy5jaGFydENlbnRlci55ID0gaGVpZ2h0IC8gMiAtIDY7XG4gICAgICB0aGlzLmNoYXJ0UmFkaXVzID0gTWF0aC5tYXgoMTIwLCBNYXRoLm1pbihjZW50ZXJBdmFpbFcgKiAwLjQ2LCBjZW50ZXJBdmFpbEggKiAwLjQ0LCAyNDUpKTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiBxdWFkcmFudCBSb21hbiBudW1lcmFsIGxhYmVsc1xuICAgIGNvbnN0IGxhYmVsQW5nbGVzID0gWzIyNSwgMzE1LCA0NSwgMTM1XS5tYXAoKGQpID0+IChkICogTWF0aC5QSSkgLyAxODApO1xuICAgIGNvbnN0IGxhYmVsUiA9IHRoaXMuY2hhcnRSYWRpdXMgKiAxLjA5O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLnF1YWRyYW50TGFiZWxzW2ldO1xuICAgICAgaWYgKCFsYmwpIGNvbnRpbnVlO1xuICAgICAgbGJsLnNldFBvc2l0aW9uKFxuICAgICAgICB0aGlzLmNoYXJ0Q2VudGVyLnggKyBNYXRoLmNvcyhsYWJlbEFuZ2xlc1tpXSkgKiBsYWJlbFIsXG4gICAgICAgIHRoaXMuY2hhcnRDZW50ZXIueSArIE1hdGguc2luKGxhYmVsQW5nbGVzW2ldKSAqIGxhYmVsUlxuICAgICAgKTtcbiAgICAgIGxibC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTRweCcgOiAnMThweCcpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIDEyIG1vdGlmIHN0YXIgbm9kZXNcbiAgICBjb25zdCBub2RlRGlzcGxheVB4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5jaGFydFJhZGl1cyAqIDAuMjEsIDM0LCA0OCk7XG4gICAgY29uc3Qgc3ByaXRlU2NhbGUgPSBub2RlRGlzcGxheVB4IC8gMjU2O1xuICAgIGNvbnN0IHJpbmdSYWRpdXMgPSBub2RlRGlzcGxheVB4ICogMC41NjtcbiAgICBjb25zdCBoYWxvUmFkaXVzID0gbm9kZURpc3BsYXlQeCAqIDAuNzI7XG4gICAgY29uc3QgaGl0UmFkaXVzID0gTWF0aC5tYXgoMjYsIG5vZGVEaXNwbGF5UHggKiAwLjY4KTtcblxuICAgIGZvciAoY29uc3QgbnYgb2YgdGhpcy5ub2RlVmlzdWFscy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgciA9IHRoaXMuY2hhcnRSYWRpdXMgKiBudi5kYXRhLm9yYml0UmFkaXVzRmFjdG9yO1xuICAgICAgY29uc3QgeCA9IHRoaXMuY2hhcnRDZW50ZXIueCArIE1hdGguY29zKG52LmRhdGEub3JiaXRBbmdsZVJhZCkgKiByO1xuICAgICAgY29uc3QgeSA9IHRoaXMuY2hhcnRDZW50ZXIueSArIE1hdGguc2luKG52LmRhdGEub3JiaXRBbmdsZVJhZCkgKiByO1xuICAgICAgbnYueCA9IHg7XG4gICAgICBudi55ID0geTtcbiAgICAgIG52LmJhc2VTY2FsZSA9IHNwcml0ZVNjYWxlO1xuXG4gICAgICBudi5jb250YWluZXIuc2V0UG9zaXRpb24oeCwgeSk7XG4gICAgICBudi5zcHJpdGUuc2V0U2NhbGUoc3ByaXRlU2NhbGUpO1xuICAgICAgbnYucmluZy5zZXRSYWRpdXMocmluZ1JhZGl1cyk7XG4gICAgICBudi5oYWxvLnNldFJhZGl1cyhoYWxvUmFkaXVzKTtcbiAgICAgIG52LmJhZGdlVGV4dC5zZXRQb3NpdGlvbihyaW5nUmFkaXVzICogMC43OCwgcmluZ1JhZGl1cyAqIDAuNzgpO1xuICAgICAgbnYuY29udGFpbmVyLnNldEludGVyYWN0aXZlKG5ldyBQaGFzZXIuR2VvbS5DaXJjbGUoMCwgMCwgaGl0UmFkaXVzKSwgUGhhc2VyLkdlb20uQ2lyY2xlLkNvbnRhaW5zKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdSYWRhclJpbmdzKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdSYWRhclJpbmdzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnJhZGFyR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgeDogY3gsIHk6IGN5IH0gPSB0aGlzLmNoYXJ0Q2VudGVyO1xuICAgIGNvbnN0IHIgPSB0aGlzLmNoYXJ0UmFkaXVzO1xuXG4gICAgLy8gU3VidGxlIGRhcmsgY2VsZXN0aWFsIHBsYXRlIGJlaGluZCB0aGUgY29vcmRpbmF0ZSByYWRhclxuICAgIGcuZmlsbFN0eWxlKDB4MDkwZTIyLCAwLjQyKTtcbiAgICBnLmZpbGxDaXJjbGUoY3gsIGN5LCByICogMS4wMyk7XG5cbiAgICAvLyBDb25jZW50cmljIGNvb3JkaW5hdGUgcmFkYXIgcmluZ3NcbiAgICBjb25zdCByaW5nRmFjdG9ycyA9IFswLjI4LCAwLjU0LCAwLjgwLCAxLjBdO1xuICAgIHJpbmdGYWN0b3JzLmZvckVhY2goKGYsIGlkeCkgPT4ge1xuICAgICAgZy5saW5lU3R5bGUoaWR4ID09PSAzID8gMS41IDogMSwgMHhlN2M5N2EsIGlkeCA9PT0gMyA/IDAuMzQgOiAwLjE2KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgciAqIGYpO1xuICAgIH0pO1xuXG4gICAgLy8gUXVhZHJhbnQgY3Jvc3NoYWlycyAoaG9yaXpvbnRhbCAmIHZlcnRpY2FsIGF4ZXMpXG4gICAgZy5saW5lU3R5bGUoMSwgMHhlN2M5N2EsIDAuMjIpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oY3ggLSByICogMS4wNCwgY3kpO1xuICAgIGcubGluZVRvKGN4ICsgciAqIDEuMDQsIGN5KTtcbiAgICBnLm1vdmVUbyhjeCwgY3kgLSByICogMS4wNCk7XG4gICAgZy5saW5lVG8oY3gsIGN5ICsgciAqIDEuMDQpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRGlhZ29uYWwgZmFpbnQgYXppbXV0aCBsaW5lc1xuICAgIGcubGluZVN0eWxlKDEsIDB4OGVhNGQ4LCAwLjEpO1xuICAgIGNvbnN0IGRpYWcgPSByICogMC45OCAqIE1hdGguU1FSVDFfMjtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGN4IC0gZGlhZywgY3kgLSBkaWFnKTtcbiAgICBnLmxpbmVUbyhjeCArIGRpYWcsIGN5ICsgZGlhZyk7XG4gICAgZy5tb3ZlVG8oY3ggLSBkaWFnLCBjeSArIGRpYWcpO1xuICAgIGcubGluZVRvKGN4ICsgZGlhZywgY3kgLSBkaWFnKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIERlZ3JlZSB0aWNrIG1hcmtzIGFyb3VuZCBvdXRlciBwZXJpbWV0ZXJcbiAgICBnLmxpbmVTdHlsZSgxLCAweGU3Yzk3YSwgMC4zNSk7XG4gICAgZm9yIChsZXQgZGVnID0gMDsgZGVnIDwgMzYwOyBkZWcgKz0gMTUpIHtcbiAgICAgIGNvbnN0IHJhZCA9IChkZWcgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICAgIGNvbnN0IGlubmVyID0gZGVnICUgNDUgPT09IDAgPyByICogMC45NSA6IHIgKiAwLjk3NTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhjeCArIE1hdGguY29zKHJhZCkgKiBpbm5lciwgY3kgKyBNYXRoLnNpbihyYWQpICogaW5uZXIpO1xuICAgICAgZy5saW5lVG8oY3ggKyBNYXRoLmNvcyhyYWQpICogciwgY3kgKyBNYXRoLnNpbihyYWQpICogcik7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwRnJhbWUoZHQpO1xuICAgIHRoaXMucG9sbEhhcmR3YXJlR2FtZXBhZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwRnJhbWUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBUd2lua2xpbmcgc3RhcmZpZWxkXG4gICAgdGhpcy5zdGFyZmllbGRHZnguY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5iZ1N0YXJzKSB7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiBzLnNwZWVkICsgcy5waGFzZSk7XG4gICAgICB0aGlzLnN0YXJmaWVsZEdmeC5maWxsU3R5bGUocy5jb2xvciwgcy5iYXNlQWxwaGEgKiB0d2lua2xlKTtcbiAgICAgIHRoaXMuc3RhcmZpZWxkR2Z4LmZpbGxDaXJjbGUocy5ueCAqIHcsIHMubnkgKiBoLCBzLnJhZGl1cyk7XG4gICAgfVxuXG4gICAgLy8gMi4gQ29uc3RlbGxhdGlvbiBsaW5lcywgYWN0aXZlIHRldGhlciwgaGludCB3YXZlLCBhbmQgbWlzbWF0Y2ggZmxhc2hcbiAgICB0aGlzLmxpbmVzR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgcmFkYXIgc3dlZXAgYXJtXG4gICAgY29uc3Qgc3dlZXBBbmdsZSA9ICh0aGlzLnNpbVRpbWUgKiAwLjE2KSAlIChNYXRoLlBJICogMik7XG4gICAgdGhpcy5saW5lc0dmeC5saW5lU3R5bGUoMS4yLCAweDkzYzVmZCwgMC4wOSk7XG4gICAgdGhpcy5saW5lc0dmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmxpbmVzR2Z4Lm1vdmVUbyh0aGlzLmNoYXJ0Q2VudGVyLngsIHRoaXMuY2hhcnRDZW50ZXIueSk7XG4gICAgdGhpcy5saW5lc0dmeC5saW5lVG8oXG4gICAgICB0aGlzLmNoYXJ0Q2VudGVyLnggKyBNYXRoLmNvcyhzd2VlcEFuZ2xlKSAqIHRoaXMuY2hhcnRSYWRpdXMsXG4gICAgICB0aGlzLmNoYXJ0Q2VudGVyLnkgKyBNYXRoLnNpbihzd2VlcEFuZ2xlKSAqIHRoaXMuY2hhcnRSYWRpdXNcbiAgICApO1xuICAgIHRoaXMubGluZXNHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRHJhdyBjb21wbGV0ZWQgJiBhY3RpdmUgY29uc3RlbGxhdGlvbiBlZGdlcyB3aXRoIGx1bWlub3VzIG91dGVyIGdsb3cgKyB0cmF2ZWxpbmcgc3RhcmxpZ2h0IHB1bHNlXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmxpbmtzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBsaW5rID0gdGhpcy5saW5rc1tpXTtcbiAgICAgIGNvbnN0IGEgPSB0aGlzLm5vZGVWaXN1YWxzLmdldChsaW5rLmZyb21Ob2RlSWQpO1xuICAgICAgY29uc3QgYiA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KGxpbmsudG9Ob2RlSWQpO1xuICAgICAgaWYgKCFhIHx8ICFiKSBjb250aW51ZTtcblxuICAgICAgY29uc3QgbW90aWYgPSBNT1RJRlNbbGluay5tb3RpZklkXTtcbiAgICAgIGNvbnN0IGlzTWFwcGVkID0gdGhpcy5tYXBwZWRNb3RpZnMuaGFzKGxpbmsubW90aWZJZCk7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuNzIgKyAwLjI4ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi44ICsgaSAqIDAuOSk7XG5cbiAgICAgIC8vIE91dGVyIGx1bWlub3VzIGF1cmFcbiAgICAgIHRoaXMubGluZXNHZngubGluZVN0eWxlKGlzTWFwcGVkID8gOCA6IDYsIG1vdGlmLmNvbG9ySW50LCAoaXNNYXBwZWQgPyAwLjI2IDogMC4xOCkgKiBwdWxzZSk7XG4gICAgICB0aGlzLmxpbmVzR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5saW5lc0dmeC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgdGhpcy5saW5lc0dmeC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgdGhpcy5saW5lc0dmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIENvcmUgc3Rhci1saW5lXG4gICAgICB0aGlzLmxpbmVzR2Z4LmxpbmVTdHlsZShpc01hcHBlZCA/IDIuNiA6IDIuMCwgMHhmZmZmZmYsIDAuODUgKiBwdWxzZSk7XG4gICAgICB0aGlzLmxpbmVzR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5saW5lc0dmeC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgdGhpcy5saW5lc0dmeC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgdGhpcy5saW5lc0dmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIFRyYXZlbGluZyBzdGFybGlnaHQgb3JiIGFsb25nIHRoZSBsaW5rXG4gICAgICBjb25zdCB0ID0gKHRoaXMuc2ltVGltZSAqIDAuNDIgKyBpICogMC4zMSkgJSAxO1xuICAgICAgY29uc3QgcHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoYS54LCBiLngsIHQpO1xuICAgICAgY29uc3QgcHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoYS55LCBiLnksIHQpO1xuICAgICAgdGhpcy5saW5lc0dmeC5maWxsU3R5bGUobW90aWYuY29sb3JJbnQsIDAuOTIpO1xuICAgICAgdGhpcy5saW5lc0dmeC5maWxsQ2lyY2xlKHB4LCBweSwgaXNNYXBwZWQgPyAzLjUgOiAyLjYpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBzZWxlY3Rpb24gdGV0aGVyXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWROb2RlSWQgJiYgdGhpcy5pbnRlcmFjdGl2ZUVuYWJsZWQpIHtcbiAgICAgIGNvbnN0IHNlbCA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KHRoaXMuc2VsZWN0ZWROb2RlSWQpO1xuICAgICAgaWYgKHNlbCkge1xuICAgICAgICBjb25zdCBtb3RpZiA9IE1PVElGU1tzZWwuZGF0YS5tb3RpZklkXTtcbiAgICAgICAgY29uc3QgdGFyZ2V0WCA9IHRoaXMucG9pbnRlcldvcmxkLnggfHwgc2VsLng7XG4gICAgICAgIGNvbnN0IHRhcmdldFkgPSB0aGlzLnBvaW50ZXJXb3JsZC55IHx8IHNlbC55O1xuICAgICAgICB0aGlzLmxpbmVzR2Z4LmxpbmVTdHlsZSgyLjIsIG1vdGlmLmNvbG9ySW50LCAwLjU1KTtcbiAgICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZSh0aGlzLmxpbmVzR2Z4LCBzZWwueCwgc2VsLnksIHRhcmdldFgsIHRhcmdldFksIDgsIDYpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1pc21hdGNoIGFtYmVyIHdhcm5pbmcgZmxhc2ggbGluZVxuICAgIGlmICh0aGlzLm1pc21hdGNoRmxhc2gpIHtcbiAgICAgIGlmICh0aGlzLnNpbVRpbWUgPj0gdGhpcy5taXNtYXRjaEZsYXNoLmV4cGlyZXNBdCkge1xuICAgICAgICB0aGlzLm1pc21hdGNoRmxhc2ggPSBudWxsO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgYSA9IHRoaXMubm9kZVZpc3VhbHMuZ2V0KHRoaXMubWlzbWF0Y2hGbGFzaC5mcm9tSWQpO1xuICAgICAgICBjb25zdCBiID0gdGhpcy5ub2RlVmlzdWFscy5nZXQodGhpcy5taXNtYXRjaEZsYXNoLnRvSWQpO1xuICAgICAgICBpZiAoYSAmJiBiKSB7XG4gICAgICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAodGhpcy5taXNtYXRjaEZsYXNoLmV4cGlyZXNBdCAtIHRoaXMuc2ltVGltZSkgLyAwLjkpO1xuICAgICAgICAgIHRoaXMubGluZXNHZngubGluZVN0eWxlKDMuMiwgMHhmNTllMGIsIGFscGhhICogMC45KTtcbiAgICAgICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKHRoaXMubGluZXNHZngsIGEueCwgYS55LCBiLngsIGIueSwgNywgNik7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQdWxzZSBIaW50IGV4cGFuZGluZyB3YXZlICYgc3RhciBiZWFjb25zXG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLmhpbnRQYWlyKSB7XG4gICAgICBpZiAodGhpcy5zaW1UaW1lID49IHRoaXMuaGludFBhaXIuZXhwaXJlc0F0KSB7XG4gICAgICAgIHRoaXMuaGludFBhaXIgPSBudWxsO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgZWxhcHNlZCA9IHRoaXMuc2ltVGltZSAtIHRoaXMuaGludFBhaXIuc3RhcnRlZEF0O1xuICAgICAgICAvLyBSYWRhciBwdWxzZSB3YXZlIGZyb20gY2VudGVyXG4gICAgICAgIGlmIChlbGFwc2VkIDwgMS4yKSB7XG4gICAgICAgICAgY29uc3Qgd2F2ZVAgPSBlbGFwc2VkIC8gMS4yO1xuICAgICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgMHhlN2M5N2EsICgxIC0gd2F2ZVApICogMC42NSk7XG4gICAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUodGhpcy5jaGFydENlbnRlci54LCB0aGlzLmNoYXJ0Q2VudGVyLnksIHRoaXMuY2hhcnRSYWRpdXMgKiB3YXZlUCAqIDEuMDUpO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGEgPSB0aGlzLm5vZGVWaXN1YWxzLmdldCh0aGlzLmhpbnRQYWlyLmZyb21JZCk7XG4gICAgICAgIGNvbnN0IGIgPSB0aGlzLm5vZGVWaXN1YWxzLmdldCh0aGlzLmhpbnRQYWlyLnRvSWQpO1xuICAgICAgICBpZiAoYSAmJiBiKSB7XG4gICAgICAgICAgY29uc3QgYmVhY29uID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogOCk7XG4gICAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi4yLCAweGU3Yzk3YSwgMC41NSArIDAuNCAqIGJlYWNvbik7XG4gICAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUoYS54LCBhLnksIDMwICsgYmVhY29uICogOCk7XG4gICAgICAgICAgdGhpcy5meEdmeC5zdHJva2VDaXJjbGUoYi54LCBiLnksIDMwICsgYmVhY29uICogOCk7XG4gICAgICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMS44LCAweGU3Yzk3YSwgMC40NSAqIGJlYWNvbik7XG4gICAgICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZSh0aGlzLmZ4R2Z4LCBhLngsIGEueSwgYi54LCBiLnksIDYsIDYpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gTm9kZSBicmVhdGhpbmcsIHNlbGVjdGlvbiBnbG93LCB3b2JibGUgJiBhbWJlciBoaWdobGlnaHRcbiAgICBmb3IgKGNvbnN0IG52IG9mIHRoaXMubm9kZVZpc3VhbHMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IG1vdGlmID0gTU9USUZTW252LmRhdGEubW90aWZJZF07XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zZWxlY3RlZE5vZGVJZCA9PT0gbnYuZGF0YS5pZDtcbiAgICAgIGNvbnN0IGlzTWFwcGVkID0gdGhpcy5tYXBwZWRNb3RpZnMuaGFzKG52LmRhdGEubW90aWZJZCk7XG4gICAgICBjb25zdCBpc0FtYmVyID0gdGhpcy5zaW1UaW1lIDwgbnYuYW1iZXJVbnRpbDtcblxuICAgICAgLy8gV29iYmxlIG9mZnNldCBvbiBtaXNtYXRjaFxuICAgICAgbGV0IG94ID0gMDtcbiAgICAgIGlmICh0aGlzLnNpbVRpbWUgPCBudi53b2JibGVVbnRpbCkge1xuICAgICAgICBjb25zdCByZW1haW4gPSAobnYud29iYmxlVW50aWwgLSB0aGlzLnNpbVRpbWUpIC8gMC42NTtcbiAgICAgICAgb3ggPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA0OCkgKiA1LjUgKiByZW1haW47XG4gICAgICB9XG4gICAgICBudi5jb250YWluZXIuc2V0UG9zaXRpb24obnYueCArIG94LCBudi55KTtcblxuICAgICAgY29uc3QgYnJlYXRoZSA9IDAuODUgKyAwLjE1ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi4zICsgbnYuZGF0YS5jaGFwdGVySW5kZXggKiAxLjQpO1xuICAgICAgaWYgKGlzQW1iZXIpIHtcbiAgICAgICAgbnYuaGFsby5zZXRGaWxsU3R5bGUoMHhmNTllMGIsIDAuNDIpO1xuICAgICAgICBudi5yaW5nLnNldFN0cm9rZVN0eWxlKDIuOCwgMHhmNTllMGIsIDEpO1xuICAgICAgfSBlbHNlIGlmIChpc1NlbGVjdGVkKSB7XG4gICAgICAgIG52LmhhbG8uc2V0RmlsbFN0eWxlKG1vdGlmLmNvbG9ySW50LCAwLjQyICogYnJlYXRoZSk7XG4gICAgICAgIG52LnJpbmcuc2V0U3Ryb2tlU3R5bGUoMywgMHhmZmZmZmYsIDAuOTgpO1xuICAgICAgfSBlbHNlIGlmIChpc01hcHBlZCkge1xuICAgICAgICBudi5oYWxvLnNldEZpbGxTdHlsZShtb3RpZi5jb2xvckludCwgMC4zICogYnJlYXRoZSk7XG4gICAgICAgIG52LnJpbmcuc2V0U3Ryb2tlU3R5bGUoMi40LCBtb3RpZi5jb2xvckludCwgMC45NSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBudi5oYWxvLnNldEZpbGxTdHlsZShtb3RpZi5jb2xvckludCwgMC4xNCAqIGJyZWF0aGUpO1xuICAgICAgICBudi5yaW5nLnNldFN0cm9rZVN0eWxlKDEuNywgbW90aWYuY29sb3JJbnQsIDAuNjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIFN0YXJsaWdodCBidXJzdCBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgIHAudnggKj0gMC45NTtcbiAgICAgIHAudnkgKj0gMC45NTtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKHAuY29sb3IsIGFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplICogYWxwaGEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Rhc2hlZExpbmUoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgZGFzaExlbjogbnVtYmVyLFxuICAgIGdhcExlbjogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgICBjb25zdCBkeSA9IHkyIC0geTE7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcbiAgICBpZiAoZGlzdCA8IDEpIHJldHVybjtcbiAgICBjb25zdCB1eCA9IGR4IC8gZGlzdDtcbiAgICBjb25zdCB1eSA9IGR5IC8gZGlzdDtcbiAgICBsZXQgcG9zID0gMDtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIHdoaWxlIChwb3MgPCBkaXN0KSB7XG4gICAgICBjb25zdCBlbmQgPSBNYXRoLm1pbihwb3MgKyBkYXNoTGVuLCBkaXN0KTtcbiAgICAgIGcubW92ZVRvKHgxICsgdXggKiBwb3MsIHkxICsgdXkgKiBwb3MpO1xuICAgICAgZy5saW5lVG8oeDEgKyB1eCAqIGVuZCwgeTEgKyB1eSAqIGVuZCk7XG4gICAgICBwb3MgKz0gZGFzaExlbiArIGdhcExlbjtcbiAgICB9XG4gICAgZy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxIYXJkd2FyZUdhbWVwYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmludGVyYWN0aXZlRW5hYmxlZCB8fCB0eXBlb2YgbmF2aWdhdG9yID09PSAndW5kZWZpbmVkJyB8fCAhbmF2aWdhdG9yLmdldEdhbWVwYWRzKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc2ltVGltZSAtIHRoaXMubGFzdEdhbWVwYWRQb2xsIDwgMC4xNCkgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzID8gcGFkc1swXSA6IG51bGw7XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IGFQcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgeFByZXNzZWQgPSBCb29sZWFuKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzNdPy5wcmVzc2VkKTtcbiAgICBjb25zdCBsZWZ0UHJlc3NlZCA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkIHx8IChwYWQuYXhlc1swXSA/PyAwKSA8IC0wLjUpO1xuICAgIGNvbnN0IHJpZ2h0UHJlc3NlZCA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkIHx8IChwYWQuYXhlc1swXSA/PyAwKSA+IDAuNSk7XG5cbiAgICBpZiAobGVmdFByZXNzZWQgJiYgIXRoaXMucHJldkdhbWVwYWRCdXR0b25zLmxlZnQpIHtcbiAgICAgIHRoaXMuY3ljbGVLZXlib2FyZEZvY3VzKC0xKTtcbiAgICAgIHRoaXMubGFzdEdhbWVwYWRQb2xsID0gdGhpcy5zaW1UaW1lO1xuICAgIH0gZWxzZSBpZiAocmlnaHRQcmVzc2VkICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9ucy5yaWdodCkge1xuICAgICAgdGhpcy5jeWNsZUtleWJvYXJkRm9jdXMoMSk7XG4gICAgICB0aGlzLmxhc3RHYW1lcGFkUG9sbCA9IHRoaXMuc2ltVGltZTtcbiAgICB9XG4gICAgaWYgKGFQcmVzc2VkICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9ucy5hKSB7XG4gICAgICB0aGlzLmFjdGl2YXRlS2V5Ym9hcmRGb2N1cygpO1xuICAgICAgdGhpcy5sYXN0R2FtZXBhZFBvbGwgPSB0aGlzLnNpbVRpbWU7XG4gICAgfVxuICAgIGlmICh4UHJlc3NlZCAmJiAhdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMueCkge1xuICAgICAgdGhpcy50cmlnZ2VyUHVsc2VIaW50KCk7XG4gICAgICB0aGlzLmxhc3RHYW1lcGFkUG9sbCA9IHRoaXMuc2ltVGltZTtcbiAgICB9XG5cbiAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IHsgYTogYVByZXNzZWQsIHg6IHhQcmVzc2VkLCBsZWZ0OiBsZWZ0UHJlc3NlZCwgcmlnaHQ6IHJpZ2h0UHJlc3NlZCB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDaGFwdGVyRGVmaW5pdGlvbiwgTW90aWZEZWZpbml0aW9uLCBNb3RpZklkLCBTdGFyTm9kZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1PVElGUzogUmVjb3JkPE1vdGlmSWQsIE1vdGlmRGVmaW5pdGlvbj4gPSB7XG4gIGNvbXBhc3M6IHtcbiAgICBpZDogJ2NvbXBhc3MnLFxuICAgIG5hbWU6ICdCcm9rZW4gQ29tcGFzcycsXG4gICAgc3ByaXRlS2V5OiAnaWNvbl9jb21wYXNzJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvaWNvbl9jb21wYXNzLnBuZycsXG4gICAgY29sb3JIZXg6ICcjNWVlYWQ0JyxcbiAgICBjb2xvckludDogMHg1ZWVhZDQsXG4gICAgYXJjU3VtbWFyeTogJ0xvc3QgRGlyZWN0aW9uIFx1MjE5MiBTZWxmLVJlbGlhbmNlICYgSW5uZXIgVHJ1dGgnLFxuICAgIHRoZW1lTGFiZWw6ICdTZWxmLVJlbGlhbmNlICYgSW5uZXIgVHJ1dGgnLFxuICAgIGVwaWdyYXBoOlxuICAgICAgJ1x1MjAxQ1doZW4gZXZlcnkgYm9ycm93ZWQgbmVlZGxlIGZhaWxzIHRvIHBvaW50IG5vcnRoLCB0aGUgdHJhdmVsZXIgZGlzY292ZXJzIHRoYXQgZGlyZWN0aW9uIHdhcyBuZXZlciBrZXB0IGluIGJyYXNzXHUyMDE0aXQgd2FzIHdhaXRpbmcgaW5zaWRlIHRoZSByZXNvbHZlIHRvIGtlZXAgd2Fsa2luZy5cdTIwMUQnLFxuICAgIGluc2lnaHQ6XG4gICAgICAnQWNyb3NzIHRoZSBmb3VyIGNoYXB0ZXJzLCB0aGUgYnJva2VuIGNvbXBhc3MgdHJhbnNmb3JtcyBmcm9tIGEgc3ltYm9sIG9mIGhlbHBsZXNzbmVzcyBpbnRvIGEgcmVtaW5kZXIgdGhhdCBhdXRoZW50aWMgZ3VpZGFuY2UgY29tZXMgZnJvbSB3aXRoaW4uJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY29tcGFzcy1zZWxmLXJlbGlhbmNlJyxcbiAgICAgICAgdGl0bGU6ICdTZWxmLVJlbGlhbmNlICYgSW5uZXIgVHJ1dGgnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ01vdmluZyBmcm9tIGxvc3QgZGlyZWN0aW9uIHRvd2FyZCB0cnVzdGluZyBvbmVcdTIwMTlzIG93biBqdWRnbWVudCBhbmQgaW5uZXIgbm9ydGguJyxcbiAgICAgICAgY29ycmVjdDogdHJ1ZSxcbiAgICAgICAgaGludDogJycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NvbXBhc3MtZ3JlZWQnLFxuICAgICAgICB0aXRsZTogJ01hdGVyaWFsIEdyZWVkICYgQW1iaXRpb24nLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ09ic2Vzc2luZyBvdmVyIGFudGlxdWUgaGVpcmxvb21zIGFuZCB0aGUgcHVyc3VpdCBvZiBoaWRkZW4gdHJlYXN1cmUuJyxcbiAgICAgICAgY29ycmVjdDogZmFsc2UsXG4gICAgICAgIGhpbnQ6ICdSZS1yZWFkIGhvdyBNYXJhIGZlZWxzIGFib3V0IHRoZSBjb21wYXNzIGluIENoYXB0ZXJzIElJSSBhbmQgSVY6IHNoZSBzdG9wcyByZWx5aW5nIG9uIHRoZSBicm9rZW4gbmVlZGxlIGFuZCBzdGVlcnMgYnkgaGVyIG93biBiZWFyaW5ncy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjb21wYXNzLWZhdGUnLFxuICAgICAgICB0aXRsZTogJ0luZXZpdGFibGUgRG9vbSAmIFJlZ3JldCcsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQWNjZXB0aW5nIHRoYXQgYSBkYW1hZ2VkIHBhc3QgbWFrZXMgZXZlcnkgZnV0dXJlIHZveWFnZSBpbXBvc3NpYmxlLicsXG4gICAgICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBoaW50OiAnTm90aWNlIGhvdyB0aGUgbW9vZCBzaGlmdHMgaW4gQ2hhcHRlciBJVlx1MjAxNHRoZSBjb21wYXNzIGlzIG5vIGxvbmdlciBhIHNpZ24gb2YgcnVpbiwgYnV0IGEgcXVpZXQgdHJpYnV0ZSB0byBoZXIgb3duIG5hdmlnYXRpb24uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAgZm9nOiB7XG4gICAgaWQ6ICdmb2cnLFxuICAgIG5hbWU6ICdSaXNpbmcgRm9nJyxcbiAgICBzcHJpdGVLZXk6ICdpY29uX2ZvZycsXG4gICAgc3ByaXRlUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL2ljb25fZm9nLnBuZycsXG4gICAgY29sb3JIZXg6ICcjYzRiNWZkJyxcbiAgICBjb2xvckludDogMHhjNGI1ZmQsXG4gICAgYXJjU3VtbWFyeTogJ1VuY2VydGFpbnR5IFx1MjE5MiBIaWRkZW4gU2VjcmV0cyAmIENsYXJpdHknLFxuICAgIHRoZW1lTGFiZWw6ICdIaWRkZW4gU2VjcmV0cyAmIENsYXJpdHknLFxuICAgIGVwaWdyYXBoOlxuICAgICAgJ1x1MjAxQ1doYXQgdGhlIG1pc3QgY29uY2VhbHMgaXMgbmV2ZXIgZW1wdGluZXNzOyBzdGFuZCBzdGlsbCBsb25nIGVub3VnaCB0byB3YXRjaCBpdCBsaWZ0LCBhbmQgZXZlcnkgYmx1cnJlZCBvdXRsaW5lIGJlY29tZXMgYSB0cnV0aCB5b3Ugd2VyZSBmaW5hbGx5IHJlYWR5IHRvIHNlZS5cdTIwMUQnLFxuICAgIGluc2lnaHQ6XG4gICAgICAnVGhlIHJpc2luZyBmb2cgYmVnaW5zIGFzIGJld2lsZGVyaW5nIHVuY2VydGFpbnR5LCBkZWVwZW5zIGludG8gdW5zcG9rZW4gc2VjcmV0cywgYW5kIGNsZWFycyBhdCBsYXN0IGludG8gaGFyZC13b24gY2xhcml0eS4nLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdmb2ctd2VhdGhlcicsXG4gICAgICAgIHRpdGxlOiAnVGhlIEhhcnNobmVzcyBvZiBOYXR1cmUnLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ0EgcHVyZWx5IHBoeXNpY2FsIHN0b3JtIHNob3dpbmcgaG93IGZyYWdpbGUgdHJhdmVsZXJzIGFyZSBhZ2FpbnN0IGNvbGQgY2xpbWF0ZXMuJyxcbiAgICAgICAgY29ycmVjdDogZmFsc2UsXG4gICAgICAgIGhpbnQ6ICdMb29rIHBhc3QgdGhlIHdlYXRoZXIgaXRzZWxmXHUyMDE0ZWFjaCB0aW1lIHRoZSBmb2cgbW92ZXMsIGl0IG1pcnJvcnMgd2hhdCBpcyBoaWRkZW4gb3IgcmV2ZWFsZWQgaW4gdGhlIHN0b3J5XHUyMDE5cyBzZWNyZXRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZvZy1jbGFyaXR5JyxcbiAgICAgICAgdGl0bGU6ICdIaWRkZW4gU2VjcmV0cyAmIENsYXJpdHknLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ01vdmluZyB0aHJvdWdoIHVuY2VydGFpbnR5IGFuZCBvYnNjdXJlZCB0cnV0aHMgdW50aWwgdW5kZXJzdGFuZGluZyBicmVha3MgY2xlYXIuJyxcbiAgICAgICAgY29ycmVjdDogdHJ1ZSxcbiAgICAgICAgaGludDogJycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2ZvZy1pc29sYXRpb24nLFxuICAgICAgICB0aXRsZTogJ0V0ZXJuYWwgTG9uZWxpbmVzcycsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnQSBwZXJtYW5lbnQgYmFycmllciBwcm92aW5nIHBlb3BsZSBjYW4gbmV2ZXIgdHJ1bHkgdW5kZXJzdGFuZCBvbmUgYW5vdGhlci4nLFxuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgaGludDogJ0luIENoYXB0ZXIgSVYsIHRoZSBmb2cgZG9lcyBub3Qgc3RheSBmb3JldmVyXHUyMDE0aXQgcGFydHMgdG8gcmV2ZWFsIHRoZSBoYXJib3IgbGlnaHRzIGFuZCB0aGUgdHJ1dGggd2FpdGluZyBiZW5lYXRoLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIGNhZ2U6IHtcbiAgICBpZDogJ2NhZ2UnLFxuICAgIG5hbWU6ICdVbmxvY2tlZCBDYWdlJyxcbiAgICBzcHJpdGVLZXk6ICdpY29uX2NhZ2UnLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9pY29uX2NhZ2UucG5nJyxcbiAgICBjb2xvckhleDogJyNmZGE0YWYnLFxuICAgIGNvbG9ySW50OiAweGZkYTRhZixcbiAgICBhcmNTdW1tYXJ5OiAnRmVhciBvZiBGcmVlZG9tIFx1MjE5MiBDb3VyYWdlICYgTGliZXJhdGlvbicsXG4gICAgdGhlbWVMYWJlbDogJ0NvdXJhZ2UgJiBMaWJlcmF0aW9uJyxcbiAgICBlcGlncmFwaDpcbiAgICAgICdcdTIwMUNBbiB1bmxhdGNoZWQgZG9vciBpcyBvbmx5IGhhbGYgb2YgZnJlZWRvbTsgdGhlIHRydWVyIGhhbGYgaXMgdGhlIHF1aWV0IGNvdXJhZ2UgdG8gc3RlcCBwYXN0IGZhbWlsaWFyIGJhcnMgaW50byBhbiB1bmNoYXJ0ZWQgc2t5Llx1MjAxRCcsXG4gICAgaW5zaWdodDpcbiAgICAgICdUaGUgdW5sb2NrZWQgY2FnZSBzaGlmdHMgZnJvbSBhbnhpb3VzIGhlc2l0YXRpb24gaW5zaWRlIGZhbWlsaWFyIHdhbGxzIHRvIHRoZSBib2xkLCBqb3lmdWwgY291cmFnZSBvZiBzdGVwcGluZyBpbnRvIGxpYmVyYXRpb24uJyxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2FnZS1jb3VyYWdlJyxcbiAgICAgICAgdGl0bGU6ICdDb3VyYWdlICYgTGliZXJhdGlvbicsXG4gICAgICAgIGRlc2NyaXB0aW9uOiAnT3ZlcmNvbWluZyB0aGUgZmVhciBvZiB0aGUgdW5rbm93biB0byBjbGFpbSBmcmVlZG9tIG9uY2UgdGhlIGxhdGNoIGlzIG9wZW4uJyxcbiAgICAgICAgY29ycmVjdDogdHJ1ZSxcbiAgICAgICAgaGludDogJycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NhZ2UtYmV0cmF5YWwnLFxuICAgICAgICB0aXRsZTogJ0JldHJheWFsICYgQ2FyZWxlc3NuZXNzJyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdCbGFtaW5nIG90aGVycyBmb3IgZm9yZ2V0dGluZyB0byBsb2NrIHZhbHVhYmxlIHBvc3Nlc3Npb25zIHNhZmVseSBhd2F5LicsXG4gICAgICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBoaW50OiAnQ29uc2lkZXIgd2h5IHRoZSBmaW5jaFx1MjAxNGFuZCBNYXJhIGhlcnNlbGZcdTIwMTRoZXNpdGF0ZXMgYXQgdGhlIG9wZW4gbGF0Y2ggaW4gQ2hhcHRlciBJIGJlZm9yZSBmaW5hbGx5IHNvYXJpbmcgaW4gQ2hhcHRlciBJVi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjYWdlLW5vc3RhbGdpYScsXG4gICAgICAgIHRpdGxlOiAnTG9uZ2luZyBmb3IgQ2FwdGl2aXR5JyxcbiAgICAgICAgZGVzY3JpcHRpb246ICdCZWxpZXZpbmcgdGhhdCBzdGF5aW5nIHNoZWx0ZXJlZCBpbnNpZGUgZ2lsZGVkIGJhcnMgaXMgYWx3YXlzIHdpc2VyIHRoYW4gbGVhdmluZy4nLFxuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgaGludDogJ0NoZWNrIENoYXB0ZXIgSVY6IHRoZSBjYWdlIGlzIGxlZnQgYmVoaW5kIHdpdGggYSBqb3lmdWwgbGVhcCBpbnRvIHRoZSBtb3JuaW5nIHdpbmQsIG5vdCByZWdyZXQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBNT1RJRl9PUkRFUjogTW90aWZJZFtdID0gWydjb21wYXNzJywgJ2ZvZycsICdjYWdlJ107XG5cbmV4cG9ydCBjb25zdCBDSEFQVEVSUzogQ2hhcHRlckRlZmluaXRpb25bXSA9IFtcbiAge1xuICAgIGluZGV4OiAwLFxuICAgIG51bWVyYWw6ICdJJyxcbiAgICB0aXRsZTogJ1RoZSBEZXBhcnR1cmUnLFxuICAgIGV4Y2VycHRIdG1sOlxuICAgICAgJ0F0IGRhd24gTWFyYSBzdGFyZWQgYXQgaGVyIGdyYW5kZmF0aGVyXHUyMDE5cyA8c3BhbiBjbGFzcz1cIm1vdGlmLXRlcm0gY29tcGFzc1wiPmJyb2tlbiBjb21wYXNzPC9zcGFuPiwgaXRzIGJlbnQgbmVlZGxlIHRyZW1ibGluZyB1c2VsZXNzbHkgaW4gaGVyIHBhbG0uIE91dHNpZGUgdGhlIHBpZXIsIDxzcGFuIGNsYXNzPVwibW90aWYtdGVybSBmb2dcIj5yaXNpbmcgZm9nPC9zcGFuPiBzd2FsbG93ZWQgdGhlIGhvcml6b24gYmVmb3JlIHRoZSBmZXJyeSBldmVuIGNhc3Qgb2ZmLiBPbiB0aGUgYmVuY2ggYmVzaWRlIGhlciBzYXQgYW4gPHNwYW4gY2xhc3M9XCJtb3RpZi10ZXJtIGNhZ2VcIj51bmxvY2tlZCBjYWdlPC9zcGFuPiwgaXRzIGZpbmNoIGNsaW5naW5nIHRvIHRoZSBwZXJjaCBkZXNwaXRlIHRoZSBvcGVuIGRvb3IuJyxcbiAgICBlbW90aW9uYWxDb250ZXh0OiB7XG4gICAgICBjb21wYXNzOiAnTG9zdCBEaXJlY3Rpb24gXHUyMDE0IEhlbHBsZXNzIHdpdGhvdXQgYSB3b3JraW5nIGd1aWRlJyxcbiAgICAgIGZvZzogJ1VuY2VydGFpbnR5IFx1MjAxNCBCbGluZGVkIGJ5IGFuIHVucmVhZGFibGUgZnV0dXJlJyxcbiAgICAgIGNhZ2U6ICdGZWFyIG9mIEZyZWVkb20gXHUyMDE0IEhlc2l0YXRpbmcgZGVzcGl0ZSBhbiBvcGVuIGRvb3InLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMSxcbiAgICBudW1lcmFsOiAnSUknLFxuICAgIHRpdGxlOiAnVGhlIENyb3NzaW5nJyxcbiAgICBleGNlcnB0SHRtbDpcbiAgICAgICdNaWR3YXkgYWNyb3NzIHRoZSBzdHJhaXQsIHRoZSA8c3BhbiBjbGFzcz1cIm1vdGlmLXRlcm0gZm9nXCI+cmlzaW5nIGZvZzwvc3Bhbj4gY3VybGVkIHRocm91Z2ggdGhlIHJpZ2dpbmcgbGlrZSB3aGlzcGVyZWQgY29uZmVzc2lvbnMgbm8gb25lIGRhcmVkIHNwZWFrIGFsb3VkLiBNYXJhIHRhcHBlZCB0aGUgY3JhY2tlZCBnbGFzcyBvZiB0aGUgPHNwYW4gY2xhc3M9XCJtb3RpZi10ZXJtIGNvbXBhc3NcIj5icm9rZW4gY29tcGFzczwvc3Bhbj4sIHdvbmRlcmluZyB3aGV0aGVyIGV2ZXJ5IG9sZCBtYXAgaGlkIGEgZmxhdy4gQmVsb3cgZGVjaywgdGhlIDxzcGFuIGNsYXNzPVwibW90aWYtdGVybSBjYWdlXCI+dW5sb2NrZWQgY2FnZTwvc3Bhbj4gc3dheWVkIHdpdGggdGhlIHN3ZWxsLCBpdHMgYnJhc3MgbGF0Y2ggY2xpbmtpbmcgYW4gdW5lYXN5IGludml0YXRpb24uJyxcbiAgICBlbW90aW9uYWxDb250ZXh0OiB7XG4gICAgICBjb21wYXNzOiAnRG91YnQgXHUyMDE0IFF1ZXN0aW9uaW5nIGluaGVyaXRlZCBwYXRocyBhbmQgb2xkIHRvb2xzJyxcbiAgICAgIGZvZzogJ0hpZGRlbiBTZWNyZXRzIFx1MjAxNCBTZW5zaW5nIHRydXRocyB2ZWlsZWQganVzdCBvdXQgb2Ygc2lnaHQnLFxuICAgICAgY2FnZTogJ1Jlc3RsZXNzbmVzcyBcdTIwMTQgSGVhcmluZyB0aGUgcXVpZXQgcHVsbCBvZiBjaGFuZ2UnLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMixcbiAgICBudW1lcmFsOiAnSUlJJyxcbiAgICB0aXRsZTogJ1RoZSBUdXJuaW5nIFBvaW50JyxcbiAgICBleGNlcnB0SHRtbDpcbiAgICAgICdXaGVuIHRoZSBsYW50ZXJucyBndXR0ZXJlZCwgTWFyYSBzbGlwcGVkIHRoZSA8c3BhbiBjbGFzcz1cIm1vdGlmLXRlcm0gY29tcGFzc1wiPmJyb2tlbiBjb21wYXNzPC9zcGFuPiBpbnRvIGhlciBjb2F0IGFuZCByZWFkIHRoZSBjb25zdGVsbGF0aW9ucyBieSBleWUgaW5zdGVhZC4gVGhyb3VnaCBhIHN1ZGRlbiByaWZ0IGluIHRoZSA8c3BhbiBjbGFzcz1cIm1vdGlmLXRlcm0gZm9nXCI+cmlzaW5nIGZvZzwvc3Bhbj4sIHRoZSBsaWdodGhvdXNlIGtlZXBlclx1MjAxOXMgdHJ1ZSBzaWduYWwgZmxhc2hlZCBhY3Jvc3MgdGhlIGRhcmsgd2F0ZXIuIEJlc2lkZSBoZXIgYm9vdHMsIHRoZSBmaW5jaCBob3BwZWQgb250byB0aGUgc2lsbCBvZiB0aGUgPHNwYW4gY2xhc3M9XCJtb3RpZi10ZXJtIGNhZ2VcIj51bmxvY2tlZCBjYWdlPC9zcGFuPiwgdGVzdGluZyB0aGUgc2FsdCB3aW5kLicsXG4gICAgZW1vdGlvbmFsQ29udGV4dDoge1xuICAgICAgY29tcGFzczogJ0F3YWtlbmluZyBcdTIwMTQgU2V0dGluZyBhc2lkZSB0aGUgYnJva2VuIG5lZWRsZSB0byB0cnVzdCBoZXIgb3duIGV5ZXMnLFxuICAgICAgZm9nOiAnR2xpbXBzZSBvZiBUcnV0aCBcdTIwMTQgQSBzdWRkZW4gcmlmdCBwYXJ0aW5nIHRoZSBteXN0ZXJ5JyxcbiAgICAgIGNhZ2U6ICdUaHJlc2hvbGQgXHUyMDE0IFBvaXNlZCBhdCB0aGUgZWRnZSBvZiBhIGJyYXZlIGxlYXAnLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMyxcbiAgICBudW1lcmFsOiAnSVYnLFxuICAgIHRpdGxlOiAnVGhlIEFycml2YWwnLFxuICAgIGV4Y2VycHRIdG1sOlxuICAgICAgJ0FzIHRoZSBib3cgdG91Y2hlZCBzdG9uZSwgdGhlIDxzcGFuIGNsYXNzPVwibW90aWYtdGVybSBmb2dcIj5yaXNpbmcgZm9nPC9zcGFuPiBsaWZ0ZWQgaW4gc2lsdmVyIHJpYmJvbnMsIGxlYXZpbmcgdGhlIGhhcmJvciBsdW1pbm91cyBhbmQgdW5taXN0YWthYmxlLiBNYXJhIGxlZnQgdGhlIDxzcGFuIGNsYXNzPVwibW90aWYtdGVybSBjYWdlXCI+dW5sb2NrZWQgY2FnZTwvc3Bhbj4gZW1wdHkgb24gdGhlIHF1YXkgYXMgdGhlIGZpbmNoIHNwaXJhbGVkIGJvbGRseSBpbnRvIHRoZSBicmlnaHQgbW9ybmluZyBza3kuIFNtaWxpbmcsIHNoZSBodW5nIHRoZSA8c3BhbiBjbGFzcz1cIm1vdGlmLXRlcm0gY29tcGFzc1wiPmJyb2tlbiBjb21wYXNzPC9zcGFuPiBvbiBhIHBvc3RcdTIwMTRwcm9vZiBzaGUgaGFkIGZvdW5kIGhlciBvd24gbm9ydGguJyxcbiAgICBlbW90aW9uYWxDb250ZXh0OiB7XG4gICAgICBjb21wYXNzOiAnU2VsZi1SZWxpYW5jZSBcdTIwMTQgR3VpZGVkIGJ5IGlubmVyIHRydXRoLCBub3QgYm9ycm93ZWQgYnJhc3MnLFxuICAgICAgZm9nOiAnQ2xhcml0eSBcdTIwMTQgQ29uY2VhbGVkIHRydXRocyByZXZlYWxlZCBpbiBmdWxsIGxpZ2h0JyxcbiAgICAgIGNhZ2U6ICdMaWJlcmF0aW9uIFx1MjAxNCBTdGVwcGluZyBib2xkbHkgaW50byBoYXJkLXdvbiBmcmVlZG9tJyxcbiAgICB9LFxuICB9LFxuXTtcblxuLyoqXG4gKiAxMiBzdGFyIG5vZGVzIHBsYWNlZCBvbiBkaXN0aW5jdCBwb2xhciBjb29yZGluYXRlcyB3aXRoaW4gZWFjaCBxdWFkcmFudCBzb1xuICogdGhlIHRocmVlIGNvbnN0ZWxsYXRpb25zIHdlYXZlIGdyYWNlZnVsbHkgYWNyb3NzIHRoZSBjb29yZGluYXRlIHJhZGFyIGNoYXJ0XG4gKiB3aXRoIHplcm8gaWNvbiBjb2xsaXNpb25zLlxuICpcbiAqIFF1YWRyYW50IGFuZ2xlcyBpbiBzY3JlZW4gY29vcmRpbmF0ZXMgKHkgZG93bik6XG4gKiAgIENoLiBJICAgKFRvcC1MZWZ0KTogICAgIFBJICAgICB0byAxLjUqUEkgICgxODBcdTAwQjAgdG8gMjcwXHUwMEIwKVxuICogICBDaC4gSUkgIChUb3AtUmlnaHQpOiAgICAxLjUqUEkgdG8gMi4wKlBJICAoMjcwXHUwMEIwIHRvIDM2MFx1MDBCMClcbiAqICAgQ2guIElJSSAoQm90dG9tLVJpZ2h0KTogMCAgICAgIHRvIDAuNSpQSSAgKDBcdTAwQjAgdG8gOTBcdTAwQjApXG4gKiAgIENoLiBJViAgKEJvdHRvbS1MZWZ0KTogIDAuNSpQSSB0byBQSSAgICAgICg5MFx1MDBCMCB0byAxODBcdTAwQjApXG4gKi9cbmNvbnN0IERFRyA9IE1hdGguUEkgLyAxODA7XG5cbmV4cG9ydCBjb25zdCBTVEFSX05PREVTOiBTdGFyTm9kZURhdGFbXSA9IFtcbiAgLy8gQ2hhcHRlciBJIChUb3AtTGVmdDogMTgwXHUwMEIwLi4yNzBcdTAwQjApXG4gIHsgaWQ6ICdjb21wYXNzLTAnLCBtb3RpZklkOiAnY29tcGFzcycsIGNoYXB0ZXJJbmRleDogMCwgb3JiaXRSYWRpdXNGYWN0b3I6IDAuNzgsIG9yYml0QW5nbGVSYWQ6IDIwNSAqIERFRyB9LFxuICB7IGlkOiAnZm9nLTAnLCBtb3RpZklkOiAnZm9nJywgY2hhcHRlckluZGV4OiAwLCBvcmJpdFJhZGl1c0ZhY3RvcjogMC41Miwgb3JiaXRBbmdsZVJhZDogMjM1ICogREVHIH0sXG4gIHsgaWQ6ICdjYWdlLTAnLCBtb3RpZklkOiAnY2FnZScsIGNoYXB0ZXJJbmRleDogMCwgb3JiaXRSYWRpdXNGYWN0b3I6IDAuODAsIG9yYml0QW5nbGVSYWQ6IDI1NCAqIERFRyB9LFxuXG4gIC8vIENoYXB0ZXIgSUkgKFRvcC1SaWdodDogMjcwXHUwMEIwLi4zNjBcdTAwQjApXG4gIHsgaWQ6ICdjb21wYXNzLTEnLCBtb3RpZklkOiAnY29tcGFzcycsIGNoYXB0ZXJJbmRleDogMSwgb3JiaXRSYWRpdXNGYWN0b3I6IDAuNzYsIG9yYml0QW5nbGVSYWQ6IDI5MiAqIERFRyB9LFxuICB7IGlkOiAnZm9nLTEnLCBtb3RpZklkOiAnZm9nJywgY2hhcHRlckluZGV4OiAxLCBvcmJpdFJhZGl1c0ZhY3RvcjogMC41MCwgb3JiaXRBbmdsZVJhZDogMzI1ICogREVHIH0sXG4gIHsgaWQ6ICdjYWdlLTEnLCBtb3RpZklkOiAnY2FnZScsIGNoYXB0ZXJJbmRleDogMSwgb3JiaXRSYWRpdXNGYWN0b3I6IDAuODAsIG9yYml0QW5nbGVSYWQ6IDM0NCAqIERFRyB9LFxuXG4gIC8vIENoYXB0ZXIgSUlJIChCb3R0b20tUmlnaHQ6IDBcdTAwQjAuLjkwXHUwMEIwKVxuICB7IGlkOiAnY29tcGFzcy0yJywgbW90aWZJZDogJ2NvbXBhc3MnLCBjaGFwdGVySW5kZXg6IDIsIG9yYml0UmFkaXVzRmFjdG9yOiAwLjc4LCBvcmJpdEFuZ2xlUmFkOiAyMiAqIERFRyB9LFxuICB7IGlkOiAnZm9nLTInLCBtb3RpZklkOiAnZm9nJywgY2hhcHRlckluZGV4OiAyLCBvcmJpdFJhZGl1c0ZhY3RvcjogMC41Miwgb3JiaXRBbmdsZVJhZDogNTIgKiBERUcgfSxcbiAgeyBpZDogJ2NhZ2UtMicsIG1vdGlmSWQ6ICdjYWdlJywgY2hhcHRlckluZGV4OiAyLCBvcmJpdFJhZGl1c0ZhY3RvcjogMC44MCwgb3JiaXRBbmdsZVJhZDogNzQgKiBERUcgfSxcblxuICAvLyBDaGFwdGVyIElWIChCb3R0b20tTGVmdDogOTBcdTAwQjAuLjE4MFx1MDBCMClcbiAgeyBpZDogJ2NvbXBhc3MtMycsIG1vdGlmSWQ6ICdjb21wYXNzJywgY2hhcHRlckluZGV4OiAzLCBvcmJpdFJhZGl1c0ZhY3RvcjogMC43OCwgb3JiaXRBbmdsZVJhZDogMTEyICogREVHIH0sXG4gIHsgaWQ6ICdmb2ctMycsIG1vdGlmSWQ6ICdmb2cnLCBjaGFwdGVySW5kZXg6IDMsIG9yYml0UmFkaXVzRmFjdG9yOiAwLjUwLCBvcmJpdEFuZ2xlUmFkOiAxNDIgKiBERUcgfSxcbiAgeyBpZDogJ2NhZ2UtMycsIG1vdGlmSWQ6ICdjYWdlJywgY2hhcHRlckluZGV4OiAzLCBvcmJpdFJhZGl1c0ZhY3RvcjogMC44MCwgb3JiaXRBbmdsZVJhZDogMTY0ICogREVHIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U3Rhck5vZGVCeUlkKGlkOiBzdHJpbmcpOiBTdGFyTm9kZURhdGEgfCB1bmRlZmluZWQge1xuICByZXR1cm4gU1RBUl9OT0RFUy5maW5kKChuKSA9PiBuLmlkID09PSBpZCk7XG59XG4iLCAiaW1wb3J0IHsgQ0hBUFRFUlMsIE1PVElGUywgTU9USUZfT1JERVIgfSBmcm9tICcuL3N0b3J5RGF0YSc7XG5pbXBvcnQgdHlwZSB7IE1vdGlmSWQgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uSGludDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFRoZW1lQ2hvaWNlOiAobW90aWZJZDogTW90aWZJZCwgY2hvaWNlSWQ6IHN0cmluZykgPT4gYm9vbGVhbjtcbiAgb25RdW90ZUNvbnRpbnVlOiAoKSA9PiB2b2lkO1xuICBvblBsYXlBZ2FpbjogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIFVJQ29udHJvbGxlciB7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBVSUNhbGxiYWNrcztcblxuICBwcml2YXRlIGh1ZEJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUHJvZ3Jlc3NUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRNb3RpZkNoaXBzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5IaW50OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlSWNvbjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjaGFwdGVyUXVhZHJhbnRzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGFwdGVyRHJhd2VyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmF3ZXJUYWJzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmF3ZXJCb2R5OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrQmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja0JhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUluc3RydWN0aW9uczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgdGhlbWVNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGhlbWVNb3RpZkljb246IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgdGhlbWVNb2RhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aGVtZUV2b2x1dGlvblN0cmlwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aGVtZUNob2ljZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRoZW1lSGludE1zZzogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBxdW90ZU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBxdW90ZU1vdGlmSWNvbjogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBxdW90ZU1vZGFsVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHF1b3RlVGhlbWVCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcXVvdGVFcGlncmFwaDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcXVvdGVJbnNpZ2h0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5RdW90ZUNvbnRpbnVlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHZpY3RvcnlNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmljdG9yeVN1bW1hcnk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blBsYXlBZ2FpbjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhY3RpdmVDaGFwdGVyID0gMDtcbiAgcHJpdmF0ZSB1bmxvY2tlZE5vdGVzOiBSZWNvcmQ8bnVtYmVyLCBTZXQ8TW90aWZJZD4+ID0ge1xuICAgIDA6IG5ldyBTZXQoKSxcbiAgICAxOiBuZXcgU2V0KCksXG4gICAgMjogbmV3IFNldCgpLFxuICAgIDM6IG5ldyBTZXQoKSxcbiAgfTtcbiAgcHJpdmF0ZSBpc1BsYXlpbmdWaXNpYmxlID0gZmFsc2U7XG4gIHByaXZhdGUgcmVzaXplTGlzdGVuZXI6ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy5odWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgICB0aGlzLmh1ZFByb2dyZXNzVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MtdGV4dCcpITtcbiAgICB0aGlzLmh1ZE1vdGlmQ2hpcHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1vdGlmLWNoaXBzJykhO1xuICAgIHRoaXMuYnRuSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubXV0ZUljb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1pY29uJykhO1xuXG4gICAgdGhpcy5jaGFwdGVyUXVhZHJhbnRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYXB0ZXItcXVhZHJhbnRzJykhO1xuICAgIHRoaXMuY2hhcHRlckRyYXdlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFwdGVyLWRyYXdlcicpITtcbiAgICB0aGlzLmRyYXdlclRhYnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhd2VyLXRhYnMnKSE7XG4gICAgdGhpcy5kcmF3ZXJCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RyYXdlci1ib2R5JykhO1xuXG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1iYW5uZXInKSE7XG4gICAgdGhpcy5mZWVkYmFja0JhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhZGdlJykhO1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRleHQnKSE7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMudGl0bGVJbnN0cnVjdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaW5zdHJ1Y3Rpb25zJykhO1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnRoZW1lTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGhlbWUtbW9kYWwnKSE7XG4gICAgdGhpcy50aGVtZU1vdGlmSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aGVtZS1tb3RpZi1pY29uJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICB0aGlzLnRoZW1lTW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aGVtZS1tb2RhbC10aXRsZScpITtcbiAgICB0aGlzLnRoZW1lRXZvbHV0aW9uU3RyaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGhlbWUtZXZvbHV0aW9uLXN0cmlwJykhO1xuICAgIHRoaXMudGhlbWVDaG9pY2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RoZW1lLWNob2ljZXMnKSE7XG4gICAgdGhpcy50aGVtZUhpbnRNc2cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGhlbWUtaGludC1tc2cnKSE7XG5cbiAgICB0aGlzLnF1b3RlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVvdGUtbW9kYWwnKSE7XG4gICAgdGhpcy5xdW90ZU1vdGlmSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdW90ZS1tb3RpZi1pY29uJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICB0aGlzLnF1b3RlTW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdW90ZS1tb2RhbC10aXRsZScpITtcbiAgICB0aGlzLnF1b3RlVGhlbWVCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdW90ZS10aGVtZS1iYWRnZScpITtcbiAgICB0aGlzLnF1b3RlRXBpZ3JhcGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVvdGUtZXBpZ3JhcGgnKSE7XG4gICAgdGhpcy5xdW90ZUluc2lnaHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVvdGUtaW5zaWdodCcpITtcbiAgICB0aGlzLmJ0blF1b3RlQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXF1b3RlLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnZpY3RvcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LW1vZGFsJykhO1xuICAgIHRoaXMudmljdG9yeVN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1zdW1tYXJ5JykhO1xuICAgIHRoaXMuYnRuUGxheUFnYWluID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5LWFnYWluJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICAvLyBEZXZpY2UtYXdhcmUgY29udHJvbCBpbnN0cnVjdGlvbnNcbiAgICBjb25zdCBpc0NvYXJzZSA9IHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgaWYgKGlzQ29hcnNlKSB7XG4gICAgICB0aGlzLnRpdGxlSW5zdHJ1Y3Rpb25zLnRleHRDb250ZW50ID0gJ1RhcCBvciBkcmFnIGJldHdlZW4gbWF0Y2hpbmcgbW90aWYgc3RhcnMgYWNyb3NzIGNoYXB0ZXJzIElcdTIwMTNJVi4nO1xuICAgIH1cblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuYnVpbGRDaGFwdGVyUGFuZWxzKCk7XG5cbiAgICB0aGlzLnJlc2l6ZUxpc3RlbmVyID0gKCkgPT4gdGhpcy5zeW5jUmVzcG9uc2l2ZUNoYXB0ZXJQYW5lbHMoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5yZXNpemVMaXN0ZW5lcik7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU3RhcnQoKSk7XG4gICAgdGhpcy5idG5IaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25IaW50KCkpO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmJ0blF1b3RlQ29udGludWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblF1b3RlQ29udGludWUoKSk7XG4gICAgdGhpcy5idG5QbGF5QWdhaW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblBsYXlBZ2FpbigpKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRSZWFkeVRvU3RhcnQoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmlzUGxheWluZ1Zpc2libGUgPSBmYWxzZTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNoYXB0ZXJRdWFkcmFudHMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jaGFwdGVyRHJhd2VyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudGhlbWVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnF1b3RlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy52aWN0b3J5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5oaWRlRmVlZGJhY2soKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93R2FtZXBsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5pc1BsYXlpbmdWaXNpYmxlID0gdHJ1ZTtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRoZW1lTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5xdW90ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudmljdG9yeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3luY1Jlc3BvbnNpdmVDaGFwdGVyUGFuZWxzKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzZXROb3RlcygpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgdGhpcy51bmxvY2tlZE5vdGVzW2ldLmNsZWFyKCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlQ2hhcHRlciA9IDA7XG4gICAgdGhpcy5yZWZyZXNoQ2hhcHRlck5vdGVzKCk7XG4gICAgdGhpcy5zZXRBY3RpdmVDaGFwdGVyKDApO1xuICAgIHRoaXMuaGlkZUZlZWRiYWNrKCk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQ2hhcHRlck5vdGUoY2hhcHRlckluZGV4OiBudW1iZXIsIG1vdGlmSWQ6IE1vdGlmSWQpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja2VkTm90ZXNbY2hhcHRlckluZGV4XT8uYWRkKG1vdGlmSWQpO1xuICAgIHRoaXMucmVmcmVzaENoYXB0ZXJOb3RlcygpO1xuICB9XG5cbiAgcHVibGljIHNldEFjdGl2ZUNoYXB0ZXIoY2hhcHRlckluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUNoYXB0ZXIgPSBjaGFwdGVySW5kZXg7XG4gICAgY29uc3QgY2FyZHMgPSB0aGlzLmNoYXB0ZXJRdWFkcmFudHMucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJy5jaGFwdGVyLWNhcmQnKTtcbiAgICBjYXJkcy5mb3JFYWNoKChjYXJkLCBpZHgpID0+IHtcbiAgICAgIGNhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgaWR4ID09PSBjaGFwdGVySW5kZXgpO1xuICAgIH0pO1xuICAgIHRoaXMucmVuZGVyRHJhd2VyQ29udGVudCgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZVByb2dyZXNzKFxuICAgIG1hcHBlZE1vdGlmczogU2V0PE1vdGlmSWQ+LFxuICAgIGxpbmtzUGVyTW90aWY6IFJlY29yZDxNb3RpZklkLCBudW1iZXI+XG4gICk6IHZvaWQge1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3NUZXh0LnRleHRDb250ZW50ID0gYCR7bWFwcGVkTW90aWZzLnNpemV9IC8gJHtNT1RJRl9PUkRFUi5sZW5ndGh9IENvbnN0ZWxsYXRpb25zIE1hcHBlZGA7XG5cbiAgICB0aGlzLmh1ZE1vdGlmQ2hpcHMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBpZCBvZiBNT1RJRl9PUkRFUikge1xuICAgICAgY29uc3QgbSA9IE1PVElGU1tpZF07XG4gICAgICBjb25zdCBtYXBwZWQgPSBtYXBwZWRNb3RpZnMuaGFzKGlkKTtcbiAgICAgIGNvbnN0IGNvdW50ID0gTWF0aC5taW4oMywgbGlua3NQZXJNb3RpZltpZF0gPz8gMCk7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjaGlwLmNsYXNzTmFtZSA9IGBtb3RpZi1jaGlwJHttYXBwZWQgPyAnIG1hcHBlZCcgOiAnJ31gO1xuICAgICAgY2hpcC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1jaGlwLWNvbG9yJywgbS5jb2xvckhleCk7XG4gICAgICBjaGlwLmlubmVySFRNTCA9IGA8aW1nIHNyYz1cIiR7bS5zcHJpdGVQYXRofVwiIGFsdD1cIlwiIC8+PHNwYW4+JHttLm5hbWUuc3BsaXQoJyAnKVsxXX0gJHttYXBwZWQgPyAnXHUyNzEzJyA6IGAke2NvdW50fS8zYH08L3NwYW4+YDtcbiAgICAgIHRoaXMuaHVkTW90aWZDaGlwcy5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVJY29uLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgIHRoaXMuYnRuTXV0ZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgcHVibGljIHNob3dGZWVkYmFjayhiYWRnZTogc3RyaW5nLCB0ZXh0OiBzdHJpbmcsIHZhcmlhbnQ6ICdpbmZvJyB8ICdzdWNjZXNzJyB8ICd3YXJuaW5nJyA9ICdpbmZvJywgZHVyYXRpb25NcyA9IDQ2MDApOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFkZ2UudGV4dENvbnRlbnQgPSBiYWRnZTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAnd2FybmluZycsICdzdWNjZXNzJyk7XG4gICAgaWYgKHZhcmlhbnQgPT09ICd3YXJuaW5nJykgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCd3YXJuaW5nJyk7XG4gICAgaWYgKHZhcmlhbnQgPT09ICdzdWNjZXNzJykgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdzdWNjZXNzJyk7XG5cbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuZmVlZGJhY2tUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuaGlkZUZlZWRiYWNrKCk7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUZlZWRiYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmZlZWRiYWNrVGltZXIpO1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1RoZW1lTW9kYWwobW90aWZJZDogTW90aWZJZCk6IHZvaWQge1xuICAgIGNvbnN0IG1vdGlmID0gTU9USUZTW21vdGlmSWRdO1xuICAgIHRoaXMudGhlbWVNb3RpZkljb24uc3JjID0gbW90aWYuc3ByaXRlUGF0aDtcbiAgICB0aGlzLnRoZW1lTW90aWZJY29uLmFsdCA9IG1vdGlmLm5hbWU7XG4gICAgdGhpcy50aGVtZU1vZGFsVGl0bGUudGV4dENvbnRlbnQgPSBgJHttb3RpZi5uYW1lfSBDb25zdGVsbGF0aW9uYDtcbiAgICB0aGlzLnRoZW1lSGludE1zZy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRoZW1lSGludE1zZy50ZXh0Q29udGVudCA9ICcnO1xuXG4gICAgLy8gU2hvdyBob3cgdGhlIGVtb3Rpb25hbCBjb250ZXh0IGV2b2x2ZWQgYWNyb3NzIGFsbCA0IGNoYXB0ZXJzXG4gICAgdGhpcy50aGVtZUV2b2x1dGlvblN0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgY2ggb2YgQ0hBUFRFUlMpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHN0ZXAuY2xhc3NOYW1lID0gJ2V2by1zdGVwJztcbiAgICAgIHN0ZXAuaW5uZXJIVE1MID0gYDxzdHJvbmc+Q0guICR7Y2gubnVtZXJhbH0gXHUwMEI3ICR7Y2gudGl0bGUudG9VcHBlckNhc2UoKX08L3N0cm9uZz4ke2NoLmVtb3Rpb25hbENvbnRleHRbbW90aWZJZF19YDtcbiAgICAgIHRoaXMudGhlbWVFdm9sdXRpb25TdHJpcC5hcHBlbmRDaGlsZChzdGVwKTtcbiAgICB9XG5cbiAgICAvLyAzIFRoZW1hdGljIE1lYW5pbmcgQ2FyZHNcbiAgICB0aGlzLnRoZW1lQ2hvaWNlcy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNob2ljZSBvZiBtb3RpZi5jaG9pY2VzKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ3RoZW1lLWNob2ljZS1idG4nO1xuICAgICAgYnRuLmRhdGFzZXQuY2hvaWNlSWQgPSBjaG9pY2UuaWQ7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY2hvaWNlLXRpdGxlXCI+JHtjaG9pY2UudGl0bGV9PC9zcGFuPjxzcGFuIGNsYXNzPVwiY2hvaWNlLWRlc2NcIj4ke2Nob2ljZS5kZXNjcmlwdGlvbn08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY29ycmVjdCA9IHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0VGhlbWVDaG9pY2UobW90aWZJZCwgY2hvaWNlLmlkKTtcbiAgICAgICAgaWYgKCFjb3JyZWN0KSB7XG4gICAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3dyb25nJyk7XG4gICAgICAgICAgdGhpcy50aGVtZUhpbnRNc2cudGV4dENvbnRlbnQgPSBjaG9pY2UuaGludDtcbiAgICAgICAgICB0aGlzLnRoZW1lSGludE1zZy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLnRoZW1lQ2hvaWNlcy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cblxuICAgIHRoaXMudGhlbWVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UXVvdGVNb2RhbChtb3RpZklkOiBNb3RpZklkLCBhbGxNYXBwZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBtb3RpZiA9IE1PVElGU1ttb3RpZklkXTtcbiAgICB0aGlzLnRoZW1lTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5xdW90ZU1vdGlmSWNvbi5zcmMgPSBtb3RpZi5zcHJpdGVQYXRoO1xuICAgIHRoaXMucXVvdGVNb3RpZkljb24uYWx0ID0gbW90aWYubmFtZTtcbiAgICB0aGlzLnF1b3RlTW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IG1vdGlmLm5hbWU7XG4gICAgdGhpcy5xdW90ZVRoZW1lQmFkZ2UudGV4dENvbnRlbnQgPSBtb3RpZi50aGVtZUxhYmVsO1xuICAgIHRoaXMucXVvdGVFcGlncmFwaC50ZXh0Q29udGVudCA9IG1vdGlmLmVwaWdyYXBoO1xuICAgIHRoaXMucXVvdGVJbnNpZ2h0LnRleHRDb250ZW50ID0gbW90aWYuaW5zaWdodDtcbiAgICB0aGlzLmJ0blF1b3RlQ29udGludWUudGV4dENvbnRlbnQgPSBhbGxNYXBwZWQgPyAnVmlldyBDb21wbGV0ZWQgQXRsYXMnIDogJ1JldHVybiB0byBTdGFyLUNoYXJ0JztcbiAgICB0aGlzLnF1b3RlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZVF1b3RlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5xdW90ZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHNob3dWaWN0b3J5TW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy50aGVtZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucXVvdGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmhpZGVGZWVkYmFjaygpO1xuXG4gICAgdGhpcy52aWN0b3J5U3VtbWFyeS5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGlkIG9mIE1PVElGX09SREVSKSB7XG4gICAgICBjb25zdCBtID0gTU9USUZTW2lkXTtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGl0ZW0uY2xhc3NOYW1lID0gJ3ZpY3RvcnktaXRlbSc7XG4gICAgICBpdGVtLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGltZyBzcmM9XCIke20uc3ByaXRlUGF0aH1cIiBhbHQ9XCIke20ubmFtZX1cIiAvPlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2aWN0b3J5LWl0ZW0tdGl0bGVcIj4ke20ubmFtZX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidmljdG9yeS1pdGVtLXRoZW1lXCI+JHttLmFyY1N1bW1hcnl9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInZpY3RvcnktaXRlbS1xdW90ZVwiPiR7bS5lcGlncmFwaH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy52aWN0b3J5U3VtbWFyeS5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG5cbiAgICB0aGlzLnZpY3RvcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRDaGFwdGVyUGFuZWxzKCk6IHZvaWQge1xuICAgIC8vIERlc2t0b3AgNC1xdWFkcmFudCBjYXJkc1xuICAgIHRoaXMuY2hhcHRlclF1YWRyYW50cy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNoIG9mIENIQVBURVJTKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYXJ0aWNsZScpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgY2hhcHRlci1jYXJkIHF1YWQtJHtjaC5pbmRleH0ke2NoLmluZGV4ID09PSAwID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhcHRlci1jYXJkLWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hhcHRlci1udW1lcmFsXCI+Q2hhcHRlciAke2NoLm51bWVyYWx9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hhcHRlci10aXRsZVwiPiR7Y2gudGl0bGV9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJjaGFwdGVyLWV4Y2VycHRcIj4ke2NoLmV4Y2VycHRIdG1sfTwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNoYXB0ZXItbm90ZXNcIiBkYXRhLWNoYXB0ZXItbm90ZXM9XCIke2NoLmluZGV4fVwiPjwvZGl2PlxuICAgICAgYDtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNldEFjdGl2ZUNoYXB0ZXIoY2guaW5kZXgpKTtcbiAgICAgIHRoaXMuY2hhcHRlclF1YWRyYW50cy5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG5cbiAgICAvLyBDb21wYWN0IC8gbW9iaWxlIGRyYXdlciB0YWJzXG4gICAgdGhpcy5kcmF3ZXJUYWJzLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgY2ggb2YgQ0hBUFRFUlMpIHtcbiAgICAgIGNvbnN0IHRhYiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgdGFiLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIHRhYi5yb2xlID0gJ3RhYic7XG4gICAgICB0YWIuY2xhc3NOYW1lID0gYGRyYXdlci10YWIke2NoLmluZGV4ID09PSAwID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIHRhYi50ZXh0Q29udGVudCA9IGBDaC4gJHtjaC5udW1lcmFsfWA7XG4gICAgICB0YWIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNldEFjdGl2ZUNoYXB0ZXIoY2guaW5kZXgpKTtcbiAgICAgIHRoaXMuZHJhd2VyVGFicy5hcHBlbmRDaGlsZCh0YWIpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyRHJhd2VyQ29udGVudCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEcmF3ZXJDb250ZW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGNoID0gQ0hBUFRFUlNbdGhpcy5hY3RpdmVDaGFwdGVyXSA/PyBDSEFQVEVSU1swXTtcbiAgICBjb25zdCB0YWJzID0gdGhpcy5kcmF3ZXJUYWJzLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuZHJhd2VyLXRhYicpO1xuICAgIHRhYnMuZm9yRWFjaCgodCwgaWR4KSA9PiB7XG4gICAgICB0LmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlkeCA9PT0gY2guaW5kZXgpO1xuICAgICAgdC5zZXRBdHRyaWJ1dGUoJ2FyaWEtc2VsZWN0ZWQnLCBTdHJpbmcoaWR4ID09PSBjaC5pbmRleCkpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgbm90ZXNIdG1sID0gQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkTm90ZXNbY2guaW5kZXhdID8/IFtdKVxuICAgICAgLm1hcCgobUlkKSA9PiBgPHNwYW4gY2xhc3M9XCJub3RlLXBpbGwgJHttSWR9XCI+JHtjaC5lbW90aW9uYWxDb250ZXh0W21JZF19PC9zcGFuPmApXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLmRyYXdlckJvZHkuaW5uZXJIVE1MID0gYFxuICAgICAgPGgzIGNsYXNzPVwiZHJhd2VyLWNoYXB0ZXItdGl0bGVcIj5DaGFwdGVyICR7Y2gubnVtZXJhbH06ICR7Y2gudGl0bGV9PC9oMz5cbiAgICAgIDxwIGNsYXNzPVwiZHJhd2VyLWV4Y2VycHRcIj4ke2NoLmV4Y2VycHRIdG1sfTwvcD5cbiAgICAgIDxkaXYgY2xhc3M9XCJjaGFwdGVyLW5vdGVzXCI+JHtub3Rlc0h0bWx9PC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaENoYXB0ZXJOb3RlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGNoIG9mIENIQVBURVJTKSB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmNoYXB0ZXJRdWFkcmFudHMucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYFtkYXRhLWNoYXB0ZXItbm90ZXM9XCIke2NoLmluZGV4fVwiXWApO1xuICAgICAgaWYgKCFjb250YWluZXIpIGNvbnRpbnVlO1xuICAgICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgICAgZm9yIChjb25zdCBtSWQgb2YgdGhpcy51bmxvY2tlZE5vdGVzW2NoLmluZGV4XSA/PyBbXSkge1xuICAgICAgICBjb25zdCBwaWxsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBwaWxsLmNsYXNzTmFtZSA9IGBub3RlLXBpbGwgJHttSWR9YDtcbiAgICAgICAgcGlsbC50ZXh0Q29udGVudCA9IGNoLmVtb3Rpb25hbENvbnRleHRbbUlkXS5zcGxpdCgnXHUyMDE0JylbMF0udHJpbSgpO1xuICAgICAgICBjb250YWluZXIuYXBwZW5kQ2hpbGQocGlsbCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucmVuZGVyRHJhd2VyQ29udGVudCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jUmVzcG9uc2l2ZUNoYXB0ZXJQYW5lbHMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzUGxheWluZ1Zpc2libGUpIHtcbiAgICAgIHRoaXMuY2hhcHRlclF1YWRyYW50cy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2hhcHRlckRyYXdlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBpc0NvbXBhY3QgPSB3aW5kb3cuaW5uZXJXaWR0aCA8IDk2MCB8fCB3aW5kb3cuaW5uZXJIZWlnaHQgPCA1NDA7XG4gICAgdGhpcy5jaGFwdGVyUXVhZHJhbnRzLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIGlzQ29tcGFjdCk7XG4gICAgdGhpcy5jaGFwdGVyRHJhd2VyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc0NvbXBhY3QpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplTGlzdGVuZXIpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFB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USxLQUFLO0FBQ2xDLGVBQUssV0FBVztBQUFBLFFBQ2xCLFdBQVcsRUFBRSxRQUFRLE9BQU8sRUFBRSxRQUFRLEtBQUs7QUFDekMsZUFBSyxZQUFZO0FBQUEsUUFDbkIsV0FBVyxLQUFLLE1BQU0sV0FBVyxhQUFhLENBQUMsS0FBSyxNQUFNLG1CQUFtQjtBQUMzRSxjQUFJLEVBQUUsUUFBUSxnQkFBZ0IsRUFBRSxRQUFRLGFBQWE7QUFDbkQsY0FBRSxlQUFlO0FBQ2pCLGlCQUFLLFdBQVcsbUJBQW1CLENBQUM7QUFBQSxVQUN0QyxXQUFXLEVBQUUsUUFBUSxlQUFlLEVBQUUsUUFBUSxXQUFXO0FBQ3ZELGNBQUUsZUFBZTtBQUNqQixpQkFBSyxXQUFXLG1CQUFtQixFQUFFO0FBQUEsVUFDdkMsV0FBVyxFQUFFLFFBQVEsV0FBVyxFQUFFLFFBQVEsS0FBSztBQUM3QyxrQkFBTSxhQUFhLFNBQVMsZUFBZSxXQUFXLElBQUksWUFBWTtBQUN0RSxnQkFBSSxjQUFjLFVBQVU7QUFDMUIsZ0JBQUUsZUFBZTtBQUNqQixtQkFBSyxXQUFXLHNCQUFzQjtBQUFBLFlBQ3hDO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsYUFBTyxPQUFPO0FBQUEsUUFDWixPQUFPLEtBQUs7QUFBQSxRQUNaLEtBQUssQ0FBQyxZQUFvQjtBQUN4QixlQUFLLFdBQVcsa0JBQWtCLE9BQU87QUFBQSxRQUMzQztBQUFBLFFBQ0EsT0FBTyxNQUFNO0FBQ1gsZUFBSyxZQUFZLE1BQU0sTUFBTSxZQUFZO0FBQUEsUUFDM0M7QUFBQSxRQUNBLFFBQVEsTUFBTTtBQUNaLGVBQUssWUFBWSxNQUFNLE9BQU8sWUFBWTtBQUFBLFFBQzVDO0FBQUEsUUFDQSxXQUFXLE1BQU0sS0FBSyxVQUFVO0FBQUEsUUFDaEMsYUFBYSxNQUFNLEtBQUssWUFBWTtBQUFBLFFBQ3BDLFdBQVcsQ0FBQyxRQUFnQixTQUFpQixLQUFLLFdBQVcsWUFBWSxRQUFRLElBQUk7QUFBQSxRQUNyRixhQUFhLENBQUMsU0FBa0IsYUFBcUIsS0FBSyxrQkFBa0IsU0FBUyxRQUFRO0FBQUEsUUFDN0YsV0FBVyxNQUFNLEtBQUssVUFBVTtBQUFBLE1BQ2xDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxNQUFNLE1BQU0sSUFBSSxzQkFBc0I7QUFDdEMsT0FBSyxJQUFJLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
