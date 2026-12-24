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

  // ../tmp/pf-build-phaser-shim-WbYQve/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-WbYQve/phaser-global-shim.cjs"(exports, module) {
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
  var LoomAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "tapestry_of_verse_mute",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      await this.audio.load({
        bgm: "assets/audio/bgm_loom.mp3",
        pluck_stress: "assets/audio/sfx_pluck_stress.wav",
        pluck_soft: "assets/audio/sfx_pluck_soft.wav",
        rhyme_weave: "assets/audio/sfx_rhyme_weave.wav",
        knot_untie: "assets/audio/sfx_knot_untie.wav",
        volta_seal: "assets/audio/sfx_volta_seal.wav",
        stitch_burst: "assets/audio/sfx_stitch_burst.wav",
        anthology_win: "assets/audio/sfx_anthology_win.wav",
        ui_click: "assets/audio/sfx_ui_click.wav"
      });
      this.loaded = true;
    }
    unlockAndStartBgm() {
      void this.audio.unlock().then(() => {
        if (!this.bgmStarted && this.loaded) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 900 });
        }
      });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    playStressPluck(pitchOffset = 0) {
      const rate = 0.94 + Math.min(0.24, pitchOffset * 0.035);
      this.audio.playSfx("pluck_stress", { volume: 0.78, rate, jitter: 0.02 });
    }
    playSoftTap() {
      this.audio.playSfx("pluck_soft", { volume: 0.55, rate: 1, jitter: 0.04 });
    }
    playRhymeWeave(letterIndex = 0) {
      const rate = 0.96 + letterIndex * 0.05;
      this.audio.playSfx("rhyme_weave", { volume: 0.75, rate });
    }
    playKnotUntie() {
      this.audio.playSfx("knot_untie", { volume: 0.82, jitter: 0.03 });
    }
    playVoltaSeal() {
      this.audio.playSfx("volta_seal", { volume: 0.85 });
    }
    playStitchBurst() {
      this.audio.playSfx("stitch_burst", { volume: 0.88 });
    }
    playAnthologyWin() {
      this.audio.playSfx("anthology_win", { volume: 0.9 });
    }
    playClick() {
      this.audio.playSfx("ui_click", { volume: 0.5, jitter: 0.04 });
    }
  };

  // src/loomScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/poems.ts
  var RHYME_COLORS = {
    A: { hex: 14240573, css: "#c93f32", glow: 16234837, name: "Crimson Gold" },
    B: { hex: 2527894, css: "#217b7e", glow: 7661032, name: "Teal Sapphire" },
    C: { hex: 9325749, css: "#7c3f9e", glow: 14196479, name: "Royal Plum" },
    D: { hex: 3510623, css: "#2e7d52", glow: 8644784, name: "Forest Emerald" }
  };
  var ANTHOLOGY_POEMS = [
    {
      id: "haiku",
      index: 0,
      form: "Haiku",
      title: "Lantern on the Pond",
      meterLabel: "5-7-5 Syllables",
      rhymeSchemeLabel: "A-B-C (Unrhymed)",
      availableLetters: ["A", "B", "C"],
      voltaHint: "Look for the line where the warm scene suddenly shifts to winter chill.",
      meaningInsight: "Haiku uses a 5-7-5 syllable frame with unrhymed ends (A-B-C) to sharpen a single vivid image\u2014then Line 3 delivers a seasonal turn (kireji) from warm lantern glow to sudden frost.",
      lines: [
        {
          rhyme: "A",
          syllables: [
            { text: "Gold", stressed: true },
            { text: "en", stressed: false, joinPrev: true },
            { text: "lan", stressed: true },
            { text: "tern", stressed: false, joinPrev: true },
            { text: "glows", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "B",
          syllables: [
            { text: "rip", stressed: true },
            { text: "ples", stressed: false, joinPrev: true },
            { text: "drift", stressed: true, hasKnot: true },
            { text: "a", stressed: false },
            { text: "cross", stressed: true, joinPrev: true },
            { text: "the", stressed: false },
            { text: "pond", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "C",
          isVolta: true,
          syllables: [
            { text: "sud", stressed: true },
            { text: "den", stressed: false, joinPrev: true },
            { text: "frost", stressed: true },
            { text: "takes", stressed: false },
            { text: "hold", stressed: true, isEndWord: true }
          ]
        }
      ]
    },
    {
      id: "limerick",
      index: 1,
      form: "Limerick",
      title: "The Weaver of Looms",
      meterLabel: "Bouncy 3-3-2-2-3 Beats",
      rhymeSchemeLabel: "A-A-B-B-A",
      availableLetters: ["A", "B"],
      voltaHint: "Look for the final line that snaps back to the A rhyme for a playful twist.",
      meaningInsight: "Limericks pair an A-A-B-B-A rhyme scheme with bouncy triple-time beats; the two short B lines build comic suspense before Line 5 snaps back to A with the punchline.",
      lines: [
        {
          rhyme: "A",
          syllables: [
            { text: "A", stressed: false },
            { text: "weav", stressed: true },
            { text: "er", stressed: false, joinPrev: true },
            { text: "who", stressed: false },
            { text: "worked", stressed: true },
            { text: "in", stressed: false },
            { text: "the", stressed: false },
            { text: "night", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "A",
          syllables: [
            { text: "spun", stressed: false },
            { text: "rib", stressed: true },
            { text: "bons", stressed: false, joinPrev: true },
            { text: "of", stressed: false },
            { text: "sil", stressed: true, hasKnot: true },
            { text: "ver", stressed: false, joinPrev: true },
            { text: "and", stressed: false },
            { text: "light", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "B",
          syllables: [
            { text: "The", stressed: false },
            { text: "threads", stressed: true },
            { text: "start", stressed: false },
            { text: "ed", stressed: false, joinPrev: true },
            { text: "hum", stressed: true, isEndWord: true },
            { text: "ming,", stressed: false, joinPrev: true, isEndWord: true }
          ]
        },
        {
          rhyme: "B",
          syllables: [
            { text: "a", stressed: false },
            { text: "mel", stressed: true },
            { text: "o", stressed: false, joinPrev: true },
            { text: "dy", stressed: false, joinPrev: true },
            { text: "strum", stressed: true, hasKnot: true, isEndWord: true },
            { text: "ming,", stressed: false, joinPrev: true, isEndWord: true }
          ]
        },
        {
          rhyme: "A",
          isVolta: true,
          syllables: [
            { text: "till", stressed: false },
            { text: "sun", stressed: true },
            { text: "rise", stressed: false, joinPrev: true },
            { text: "stole", stressed: false },
            { text: "all", stressed: true },
            { text: "of", stressed: false },
            { text: "her", stressed: false },
            { text: "sight", stressed: true, isEndWord: true }
          ]
        }
      ]
    },
    {
      id: "sonnet",
      index: 2,
      form: "Sonnet",
      title: "The Loom of Autumn",
      meterLabel: "Iambic (da-DUM)",
      rhymeSchemeLabel: "A-B-A-B + C-C Volta",
      availableLetters: ["A", "B", "C"],
      voltaHint: 'Spot the Volta turn ("Yet still...") where alternating rhymes shift into a hopeful couplet.',
      meaningInsight: 'Steady iambic meter (da-DUM) and alternating A-B-A-B rhymes mirror autumn\u2019s quiet fading\u2014until Line 5\u2019s Volta ("Yet still") breaks into a bright C-C couplet of enduring hope.',
      lines: [
        {
          rhyme: "A",
          syllables: [
            { text: "The", stressed: false },
            { text: "sum", stressed: true },
            { text: "mer", stressed: false, joinPrev: true },
            { text: "gold", stressed: true },
            { text: "be", stressed: false },
            { text: "gins", stressed: true, joinPrev: true },
            { text: "to", stressed: false },
            { text: "fade", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "B",
          syllables: [
            { text: "as", stressed: false },
            { text: "au", stressed: true },
            { text: "tumn", stressed: false, joinPrev: true },
            { text: "winds", stressed: true },
            { text: "be", stressed: false },
            { text: "gin", stressed: true, joinPrev: true },
            { text: "to", stressed: false },
            { text: "blow", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "A",
          syllables: [
            { text: "We", stressed: false },
            { text: "watch", stressed: true },
            { text: "the", stressed: false },
            { text: "leaves", stressed: true, hasKnot: true },
            { text: "turn", stressed: false },
            { text: "deep", stressed: true },
            { text: "er", stressed: false, joinPrev: true },
            { text: "shade", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "B",
          syllables: [
            { text: "and", stressed: false },
            { text: "hide", stressed: true },
            { text: "the", stressed: false },
            { text: "path", stressed: true },
            { text: "of", stressed: false },
            { text: "sun", stressed: true },
            { text: "be", stressed: false, isEndWord: true },
            { text: "low", stressed: true, joinPrev: true, isEndWord: true }
          ]
        },
        {
          rhyme: "C",
          isVolta: true,
          syllables: [
            { text: "Yet", stressed: false },
            { text: "still", stressed: true },
            { text: "our", stressed: false },
            { text: "loom", stressed: true, hasKnot: true },
            { text: "will", stressed: false },
            { text: "keep", stressed: true },
            { text: "the", stressed: false },
            { text: "spark", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "C",
          syllables: [
            { text: "and", stressed: false },
            { text: "shine", stressed: true },
            { text: "with", stressed: false },
            { text: "gold", stressed: true },
            { text: "a", stressed: false },
            { text: "cross", stressed: true, joinPrev: true },
            { text: "the", stressed: false },
            { text: "dark", stressed: true, isEndWord: true }
          ]
        }
      ]
    },
    {
      id: "free_verse",
      index: 3,
      form: "Free Verse",
      title: "Unbound Thread",
      meterLabel: "Organic Shifting Rhythm",
      rhymeSchemeLabel: "A-B-C-D (No Fixed Rhyme)",
      availableLetters: ["A", "B", "C", "D"],
      voltaHint: "Spot the abrupt, short line that breaks the flowing cadence to command stillness.",
      meaningInsight: 'Free verse releases fixed rhyme (A-B-C-D) and uniform meter so line length itself carries meaning: Line 3\u2019s sudden two-word break ("Stop. Listen.") creates an unmistakable hush.',
      lines: [
        {
          rhyme: "A",
          syllables: [
            { text: "No", stressed: false },
            { text: "rule", stressed: true },
            { text: "can", stressed: false },
            { text: "bind", stressed: true },
            { text: "the", stressed: false },
            { text: "o", stressed: true, hasKnot: true },
            { text: "cean", stressed: false, joinPrev: true },
            { text: "tide", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "B",
          syllables: [
            { text: "or", stressed: false },
            { text: "mea", stressed: true },
            { text: "sure", stressed: false, joinPrev: true },
            { text: "how", stressed: false },
            { text: "the", stressed: false },
            { text: "wild", stressed: true },
            { text: "wind", stressed: false },
            { text: "speaks", stressed: true, isEndWord: true }
          ]
        },
        {
          rhyme: "C",
          isVolta: true,
          syllables: [
            { text: "Stop.", stressed: true },
            { text: "Lis", stressed: true, isEndWord: true },
            { text: "ten.", stressed: false, joinPrev: true, isEndWord: true }
          ]
        },
        {
          rhyme: "D",
          syllables: [
            { text: "E", stressed: true },
            { text: "ven", stressed: false, joinPrev: true },
            { text: "si", stressed: true },
            { text: "lence", stressed: false, joinPrev: true },
            { text: "weaves", stressed: true, hasKnot: true },
            { text: "its", stressed: false },
            { text: "own", stressed: false },
            { text: "song", stressed: true, isEndWord: true }
          ]
        }
      ]
    }
  ];
  function countPoemTargets(poem) {
    let knots = 0;
    let beats = 0;
    for (const line of poem.lines) {
      for (const syl of line.syllables) {
        if (syl.hasKnot) knots++;
        if (syl.stressed) beats++;
      }
    }
    return {
      knots,
      rhymes: poem.lines.length,
      beats,
      volta: 1
    };
  }

  // src/loomScene.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix?.quad) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  var LoomScene = class extends import_phaser.default.Scene {
    linenTile;
    frameGfx;
    threadGfx;
    fxGfx;
    corners = [];
    shuttle;
    lineRects = [];
    illuminatedCount = 0;
    elapsed = 0;
    borderFlashAge = 99;
    pulseWaves = [];
    sparks = [];
    ambientMotes = [];
    shuttleQueue = [];
    activeShuttle = null;
    onReadyCallback;
    constructor(onReady) {
      super("LoomScene");
      this.onReadyCallback = onReady;
    }
    preload() {
      this.load.image("linen_loom", "assets/backgrounds/linen_loom.png");
      this.load.image("corner_filigree", "assets/sprites/corner_filigree.png");
      this.load.image("loom_shuttle", "assets/sprites/loom_shuttle.png");
      this.load.image("tangle_knot", "assets/sprites/tangle_knot.png");
      this.load.image("volta_seal", "assets/sprites/volta_seal.png");
      this.load.image("golden_book_cover", "assets/sprites/golden_book_cover.png");
    }
    create() {
      this.elapsed = 0;
      this.pulseWaves = [];
      this.sparks = [];
      this.shuttleQueue = [];
      this.activeShuttle = null;
      this.corners = [];
      const w = this.scale.width;
      const h = this.scale.height;
      this.linenTile = this.add.tileSprite(0, 0, w, h, "linen_loom").setOrigin(0, 0).setDepth(0);
      this.threadGfx = this.add.graphics().setDepth(2);
      this.frameGfx = this.add.graphics().setDepth(4);
      this.fxGfx = this.add.graphics().setDepth(6);
      for (let i = 0; i < 4; i++) {
        const img = this.add.image(0, 0, "corner_filigree").setOrigin(0, 0).setDepth(5).setAlpha(0.9);
        this.corners.push(img);
      }
      this.shuttle = this.add.image(-200, -200, "loom_shuttle").setOrigin(0.5, 0.5).setDepth(7).setVisible(false);
      this.ambientMotes = [];
      for (let i = 0; i < 28; i++) {
        this.ambientMotes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 14,
          vy: -5 - Math.random() * 10,
          size: 1.5 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.layoutFrame(w, h);
      const handleResize = (gameSize) => {
        this.layoutFrame(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", handleResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", handleResize);
      });
      this.onReadyCallback?.();
    }
    layoutFrame(w, h) {
      if (!this.linenTile) return;
      this.linenTile.setSize(w, h);
      const frameThick = Math.max(10, Math.min(20, Math.round(Math.min(w, h) * 0.024)));
      const cornerSize = Math.max(46, Math.min(92, Math.round(Math.min(w, h) * 0.13)));
      const scale = cornerSize / 256;
      this.corners[0].setPosition(frameThick - 2, frameThick - 2).setScale(scale, scale).setFlip(false, false);
      this.corners[1].setPosition(w - frameThick + 2, frameThick - 2).setScale(scale, scale).setFlip(true, false).setOrigin(1, 0);
      this.corners[2].setPosition(frameThick - 2, h - frameThick + 2).setScale(scale, scale).setFlip(false, true).setOrigin(0, 1);
      this.corners[3].setPosition(w - frameThick + 2, h - frameThick + 2).setScale(scale, scale).setFlip(true, true).setOrigin(1, 1);
      const shuttleScale = Math.max(0.24, Math.min(0.42, Math.min(w, h) / 1600));
      this.shuttle.setScale(shuttleScale);
    }
    setLineRects(rects) {
      this.lineRects = rects;
    }
    setIlluminatedCount(count) {
      this.illuminatedCount = Math.max(0, Math.min(4, count));
    }
    triggerBeatPulse(lineIndex, screenX, screenY, rhyme) {
      const line = this.lineRects.find((r) => r.lineIndex === lineIndex);
      const palette = rhyme ? RHYME_COLORS[rhyme] : { hex: 14263361, glow: 16770191 };
      this.pulseWaves.push({
        lineIndex,
        x: screenX,
        y: screenY,
        leftX: line ? line.x : Math.max(40, screenX - 240),
        rightX: line ? line.x + line.width : Math.min(this.scale.width - 40, screenX + 240),
        color: palette.hex,
        glow: palette.glow,
        age: 0,
        maxAge: 0.72
      });
      this.spawnSparks(screenX, screenY, 10, palette.glow, 90);
    }
    triggerRhymeWeave(lineIndex, rhyme) {
      const line = this.lineRects.find((r) => r.lineIndex === lineIndex);
      if (!line) return;
      const palette = RHYME_COLORS[rhyme];
      this.shuttleQueue.push({
        y: line.y + line.height * 0.5,
        startX: line.x - 24,
        endX: line.x + line.width + 24,
        progress: 0,
        duration: 0.45,
        color: palette.glow
      });
      this.spawnSparks(line.x + line.width - 28, line.y + line.height * 0.5, 16, palette.glow, 130);
    }
    triggerKnotUntie(screenX, screenY) {
      this.spawnSparks(screenX, screenY, 18, 16242292, 145);
      this.spawnSparks(screenX, screenY, 8, 13188914, 110);
    }
    triggerVoltaSeal(screenX, screenY) {
      this.spawnSparks(screenX, screenY, 26, 16770444, 175);
      this.pulseWaves.push({
        lineIndex: -1,
        x: screenX,
        y: screenY,
        leftX: screenX - 180,
        rightX: screenX + 180,
        color: 14263361,
        glow: 16773288,
        age: 0,
        maxAge: 0.9
      });
    }
    triggerStitchBurst(completedCount) {
      this.illuminatedCount = Math.max(this.illuminatedCount, Math.min(4, completedCount));
      this.borderFlashAge = 0;
      for (const line of this.lineRects) {
        const palette = line.rhyme ? RHYME_COLORS[line.rhyme] : { glow: 16242292 };
        this.shuttleQueue.push({
          y: line.y + line.height * 0.5,
          startX: line.x - 30,
          endX: line.x + line.width + 30,
          progress: 0,
          duration: 0.34,
          color: palette.glow
        });
        for (let i = 0; i < 4; i++) {
          const sx = line.x + line.width * (i + 0.5) / 4;
          this.spawnSparks(sx, line.y + line.height * 0.5, 10, palette.glow, 160);
        }
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (let i = 0; i < 36; i++) {
        const angle = i / 36 * Math.PI * 2;
        const bx = w * 0.5 + Math.cos(angle) * (w * 0.42);
        const by = h * 0.5 + Math.sin(angle) * (h * 0.42);
        this.spawnSparks(bx, by, 2, 16770191, 120);
      }
    }
    spawnSparks(x, y, count, color, speed) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (0.35 + Math.random() * 0.75) * speed;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 15,
          size: 2 + Math.random() * 3.2,
          color,
          alpha: 1,
          age: 0,
          maxAge: 0.45 + Math.random() * 0.45
        });
      }
    }
    stepSim(seconds) {
      const dt = Math.max(0, Math.min(0.1, seconds));
      this.advanceSimulation(dt);
      this.renderVisuals();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.advanceSimulation(dt);
      this.renderVisuals();
    }
    advanceSimulation(dt) {
      this.elapsed += dt;
      if (this.borderFlashAge < 2) {
        this.borderFlashAge += dt;
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.ambientMotes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;
      }
      for (let i = this.pulseWaves.length - 1; i >= 0; i--) {
        const p = this.pulseWaves[i];
        p.age += dt;
        if (p.age >= p.maxAge) {
          this.pulseWaves.splice(i, 1);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy = s.vy * 0.94 + 45 * dt;
        s.alpha = Math.max(0, 1 - s.age / s.maxAge);
        if (s.age >= s.maxAge) {
          this.sparks.splice(i, 1);
        }
      }
      if (!this.activeShuttle && this.shuttleQueue.length > 0) {
        this.activeShuttle = this.shuttleQueue.shift() ?? null;
      }
      if (this.activeShuttle) {
        this.activeShuttle.progress += dt / this.activeShuttle.duration;
        const t = Math.min(1, this.activeShuttle.progress);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const sx = import_phaser.default.Math.Linear(this.activeShuttle.startX, this.activeShuttle.endX, eased);
        this.shuttle.setVisible(true).setPosition(sx, this.activeShuttle.y);
        if (Math.random() < 0.65) {
          this.sparks.push({
            x: sx - 16,
            y: this.activeShuttle.y + (Math.random() - 0.5) * 6,
            vx: -25 - Math.random() * 25,
            vy: (Math.random() - 0.5) * 20,
            size: 2.2,
            color: this.activeShuttle.color,
            alpha: 0.9,
            age: 0,
            maxAge: 0.35
          });
        }
        if (this.activeShuttle.progress >= 1) {
          this.activeShuttle = null;
          if (this.shuttleQueue.length === 0) {
            this.shuttle.setVisible(false);
          }
        }
      }
    }
    renderVisuals() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.threadGfx.clear();
      this.frameGfx.clear();
      this.fxGfx.clear();
      const warpSpacing = 38;
      for (let x = warpSpacing; x < w; x += warpSpacing) {
        const shimmer = 0.05 + 0.03 * Math.sin(this.elapsed * 1.4 + x * 0.02);
        this.threadGfx.lineStyle(1, 11041851, shimmer);
        this.threadGfx.lineBetween(x, 18, x, h - 18);
      }
      for (const line of this.lineRects) {
        const cy = line.y + line.height * 0.5;
        const left = Math.max(16, line.x - 14);
        const right = Math.min(w - 16, line.x + line.width + 14);
        if (line.rhyme) {
          const pal = RHYME_COLORS[line.rhyme];
          const pulse = 0.65 + 0.25 * Math.sin(this.elapsed * 3 + line.lineIndex * 0.9);
          this.threadGfx.lineStyle(12, pal.glow, 0.16 * pulse);
          this.threadGfx.lineBetween(left, cy, right, cy);
          this.threadGfx.lineStyle(3.5, pal.hex, 0.78);
          this.threadGfx.lineBetween(left, cy, right, cy);
          this.threadGfx.lineStyle(1.2, 16773826, 0.55 * pulse);
          this.threadGfx.lineBetween(left, cy - 1, right, cy - 1);
        } else {
          this.threadGfx.lineStyle(1.5, 9201986, 0.24);
          this.threadGfx.lineBetween(left, cy, right, cy);
        }
        if (line.voltaFound) {
          const gPulse = 0.5 + 0.35 * Math.sin(this.elapsed * 4);
          this.threadGfx.lineStyle(2, 16242292, 0.55 * gPulse);
          this.threadGfx.strokeRoundedRect(line.x - 3, line.y - 3, line.width + 6, line.height + 6, 13);
        }
      }
      const frameThick = Math.max(10, Math.min(18, Math.round(Math.min(w, h) * 0.022)));
      this.frameGfx.fillStyle(3809554, 1);
      this.frameGfx.fillRect(0, 0, w, frameThick);
      this.frameGfx.fillRect(0, h - frameThick, w, frameThick);
      this.frameGfx.fillRect(0, 0, frameThick, h);
      this.frameGfx.fillRect(w - frameThick, 0, frameThick, h);
      this.frameGfx.lineStyle(2, 9067302, 0.85);
      this.frameGfx.strokeRect(frameThick, frameThick, w - frameThick * 2, h - frameThick * 2);
      const inset = frameThick * 0.5;
      const flashBoost = this.borderFlashAge < 1.4 ? Math.sin((1 - this.borderFlashAge / 1.4) * Math.PI) * 0.5 : 0;
      const segments = [
        { x1: frameThick + 28, y1: inset, x2: w - frameThick - 28, y2: inset, lit: this.illuminatedCount >= 1, color: 16238950 },
        { x1: w - inset, y1: frameThick + 28, x2: w - inset, y2: h - frameThick - 28, lit: this.illuminatedCount >= 2, color: 7661032 },
        { x1: w - frameThick - 28, y1: h - inset, x2: frameThick + 28, y2: h - inset, lit: this.illuminatedCount >= 3, color: 14985471 },
        { x1: inset, y1: h - frameThick - 28, x2: inset, y2: frameThick + 28, lit: this.illuminatedCount >= 4, color: 8644784 }
      ];
      segments.forEach((seg, idx) => {
        if (seg.lit) {
          const glowAlpha = Math.min(1, 0.52 + 0.25 * Math.sin(this.elapsed * 3.2 + idx) + flashBoost);
          this.frameGfx.lineStyle(8, 16242292, glowAlpha * 0.35);
          this.frameGfx.lineBetween(seg.x1, seg.y1, seg.x2, seg.y2);
          this.frameGfx.lineStyle(3, 16773299, 0.92);
          this.frameGfx.lineBetween(seg.x1, seg.y1, seg.x2, seg.y2);
          const steps = 7;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const bx = import_phaser.default.Math.Linear(seg.x1, seg.x2, t);
            const by = import_phaser.default.Math.Linear(seg.y1, seg.y2, t);
            this.frameGfx.fillStyle(s % 2 === 0 ? 16770191 : seg.color, 0.95);
            this.frameGfx.fillCircle(bx, by, s % 2 === 0 ? 3.2 : 2.5);
          }
        } else {
          this.frameGfx.lineStyle(1.5, 7359014, 0.45);
          this.frameGfx.lineBetween(seg.x1, seg.y1, seg.x2, seg.y2);
        }
      });
      for (const p of this.pulseWaves) {
        const t = p.age / p.maxAge;
        const alpha = (1 - t) * 0.85;
        const radius = 14 + t * 52;
        this.fxGfx.lineStyle(3 * (1 - t) + 1, p.glow, alpha);
        this.fxGfx.strokeCircle(p.x, p.y, radius);
        const spread = t * Math.max(p.x - p.leftX, p.rightX - p.x);
        const lx = Math.max(p.leftX, p.x - spread);
        const rx = Math.min(p.rightX, p.x + spread);
        this.fxGfx.lineStyle(6 * (1 - t) + 1.5, p.glow, alpha * 0.8);
        this.fxGfx.lineBetween(lx, p.y, rx, p.y);
        this.fxGfx.fillStyle(16775126, alpha);
        this.fxGfx.fillCircle(lx, p.y, 4.5 * (1 - t) + 1.5);
        this.fxGfx.fillCircle(rx, p.y, 4.5 * (1 - t) + 1.5);
      }
      for (const s of this.sparks) {
        this.fxGfx.fillStyle(s.color, s.alpha);
        this.fxGfx.fillCircle(s.x, s.y, s.size * (0.4 + 0.6 * s.alpha));
      }
      for (const m of this.ambientMotes) {
        const a = 0.16 + 0.16 * Math.sin(this.elapsed * 2 + m.phase);
        this.fxGfx.fillStyle(16242292, a);
        this.fxGfx.fillCircle(m.x, m.y, m.size);
      }
    }
  };

  // src/uiController.ts
  var UIController = class {
    audio;
    loom;
    hooks;
    screen = "title";
    currentPoemIndex = 0;
    score = 0;
    activeLetter = "A";
    stitchesWoven = 0;
    mistakes = 0;
    progressMap = /* @__PURE__ */ new Map();
    isTouch = false;
    beatPlaybackTimers = [];
    // DOM references
    titleOverlay;
    btnStart;
    hudScreen;
    hudFormBadge;
    hudPoemTitle;
    pillKnots;
    pillRhymes;
    pillBeats;
    pillVolta;
    hudScore;
    btnHint;
    btnMute;
    linesContainer;
    promptText;
    bobbinTray;
    anthologyDots;
    poemCompleteOverlay;
    completeEyebrow;
    completeTitle;
    completeInsight;
    btnNextPoem;
    anthologyOverlay;
    anthologySummaryList;
    anthologyFinalScore;
    btnReplay;
    constructor(audio, loom, hooks) {
      this.audio = audio;
      this.loom = loom;
      this.hooks = hooks;
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.titleOverlay = document.getElementById("title-overlay");
      this.btnStart = document.getElementById("btn-start");
      this.hudScreen = document.getElementById("hud-screen");
      this.hudFormBadge = document.getElementById("hud-form-badge");
      this.hudPoemTitle = document.getElementById("hud-poem-title");
      this.pillKnots = document.getElementById("pill-knots");
      this.pillRhymes = document.getElementById("pill-rhymes");
      this.pillBeats = document.getElementById("pill-beats");
      this.pillVolta = document.getElementById("pill-volta");
      this.hudScore = document.getElementById("hud-score");
      this.btnHint = document.getElementById("btn-hint");
      this.btnMute = document.getElementById("btn-mute");
      this.linesContainer = document.getElementById("poem-lines-container");
      this.promptText = document.getElementById("prompt-text");
      this.bobbinTray = document.getElementById("bobbin-tray");
      this.anthologyDots = document.getElementById("anthology-dots");
      this.poemCompleteOverlay = document.getElementById("poem-complete-overlay");
      this.completeEyebrow = document.getElementById("complete-eyebrow");
      this.completeTitle = document.getElementById("complete-title");
      this.completeInsight = document.getElementById("complete-insight");
      this.btnNextPoem = document.getElementById("btn-next-poem");
      this.anthologyOverlay = document.getElementById("anthology-overlay");
      this.anthologySummaryList = document.getElementById("anthology-summary-list");
      this.anthologyFinalScore = document.getElementById("anthology-final-score");
      this.btnReplay = document.getElementById("btn-replay");
      this.initFreshProgress();
      this.bindControls();
      this.updateMuteLabel();
    }
    initFreshProgress() {
      this.progressMap.clear();
      for (const poem of ANTHOLOGY_POEMS) {
        this.progressMap.set(poem.id, {
          poemId: poem.id,
          clearedKnots: /* @__PURE__ */ new Set(),
          taggedRhymes: {},
          markedBeats: /* @__PURE__ */ new Set(),
          voltaFound: false,
          completed: false
        });
      }
    }
    hydrateFromSave(completedIds, score, currentIndex) {
      this.score = Number.isFinite(score) ? Math.max(0, score) : 0;
      this.currentPoemIndex = Math.max(0, Math.min(ANTHOLOGY_POEMS.length - 1, currentIndex));
      for (const poem of ANTHOLOGY_POEMS) {
        if (completedIds.includes(poem.id)) {
          const prog = this.progressMap.get(poem.id);
          this.markProgressComplete(poem, prog);
        }
      }
      this.loom.setIlluminatedCount(this.getCompletedCount());
      this.hooks.onStateChange();
    }
    markProgressComplete(poem, prog) {
      poem.lines.forEach((line, lIdx) => {
        prog.taggedRhymes[lIdx] = line.rhyme;
        line.syllables.forEach((syl, sIdx) => {
          if (syl.hasKnot) prog.clearedKnots.add(`${lIdx}:${sIdx}`);
          if (syl.stressed) prog.markedBeats.add(`${lIdx}:${sIdx}`);
        });
      });
      prog.voltaFound = true;
      prog.completed = true;
    }
    setSceneReady() {
      this.btnStart.disabled = false;
    }
    bindControls() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.startPlaying();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      this.btnHint.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.showHint();
      });
      this.btnNextPoem.addEventListener("click", () => {
        this.audio.playClick();
        this.poemCompleteOverlay.classList.add("hidden");
        const completedCount = this.getCompletedCount();
        if (completedCount >= ANTHOLOGY_POEMS.length) {
          this.openAnthologyOverlay();
        } else {
          const nextIdx = this.findNextIncompleteIndex();
          this.loadPoem(nextIdx);
          this.screen = "playing";
          this.hooks.onStateChange();
        }
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.resetAnthology();
      });
      window.addEventListener("resize", () => {
        this.syncLineRects();
      });
    }
    updateMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "Sound: Off" : "Sound: On";
    }
    startPlaying() {
      this.titleOverlay.classList.add("hidden");
      this.poemCompleteOverlay.classList.add("hidden");
      this.anthologyOverlay.classList.add("hidden");
      this.hudScreen.classList.add("active");
      this.screen = "playing";
      if (this.getCompletedCount() >= ANTHOLOGY_POEMS.length) {
        this.initFreshProgress();
        this.score = 0;
        this.currentPoemIndex = 0;
        this.loom.setIlluminatedCount(0);
      }
      this.loadPoem(this.currentPoemIndex);
      this.hooks.onStateChange();
    }
    resetAnthology() {
      this.clearBeatTimers();
      this.initFreshProgress();
      this.score = 0;
      this.stitchesWoven = 0;
      this.mistakes = 0;
      this.currentPoemIndex = 0;
      this.loom.setIlluminatedCount(0);
      this.anthologyOverlay.classList.add("hidden");
      this.poemCompleteOverlay.classList.add("hidden");
      this.hudScreen.classList.add("active");
      this.screen = "playing";
      this.loadPoem(0);
      this.hooks.onStateChange();
    }
    getCurrentPoem() {
      return ANTHOLOGY_POEMS[this.currentPoemIndex];
    }
    getCurrentProgress() {
      return this.progressMap.get(this.getCurrentPoem().id);
    }
    getCompletedCount() {
      let c = 0;
      for (const p of this.progressMap.values()) {
        if (p.completed) c++;
      }
      return c;
    }
    getCompletedPoemIds() {
      const ids = [];
      for (const p of this.progressMap.values()) {
        if (p.completed) ids.push(p.poemId);
      }
      return ids;
    }
    findNextIncompleteIndex() {
      for (let i = 0; i < ANTHOLOGY_POEMS.length; i++) {
        const idx = (this.currentPoemIndex + 1 + i) % ANTHOLOGY_POEMS.length;
        const prog = this.progressMap.get(ANTHOLOGY_POEMS[idx].id);
        if (prog && !prog.completed) return idx;
      }
      return 0;
    }
    loadPoem(index) {
      this.clearBeatTimers();
      this.currentPoemIndex = Math.max(0, Math.min(ANTHOLOGY_POEMS.length - 1, index));
      const poem = this.getCurrentPoem();
      this.activeLetter = poem.availableLetters[0];
      this.renderBoard();
      this.renderBobbinTray();
      this.renderAnthologyDots();
      this.updateHUD();
      requestAnimationFrame(() => this.syncLineRects());
    }
    renderBoard() {
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      this.hudFormBadge.textContent = `${poem.form} \xB7 ${poem.meterLabel}`;
      this.hudPoemTitle.textContent = poem.title;
      this.linesContainer.innerHTML = "";
      const colHeader = document.createElement("div");
      colHeader.className = "loom-col-headers";
      colHeader.innerHTML = `<span>Turn</span><span>Stanza Syllables (Tap Stressed Beats)</span><span>Hear</span><span>Rhyme</span>`;
      this.linesContainer.appendChild(colHeader);
      poem.lines.forEach((line, lIdx) => {
        const row = document.createElement("div");
        row.className = "poem-line-row";
        row.dataset.lineIndex = String(lIdx);
        const tagged = prog.taggedRhymes[lIdx];
        if (tagged) {
          row.classList.add(`rhyme-${tagged}`);
        }
        if (line.isVolta && prog.voltaFound) {
          row.classList.add("volta-marked");
        }
        const voltaBtn = document.createElement("button");
        voltaBtn.type = "button";
        voltaBtn.className = "volta-btn";
        voltaBtn.title = "Mark Pattern Break / Turn";
        voltaBtn.setAttribute("aria-label", `Mark line ${lIdx + 1} as pattern break`);
        if (line.isVolta && prog.voltaFound) {
          voltaBtn.classList.add("found");
          voltaBtn.innerHTML = `<img src="assets/sprites/volta_seal.png" alt="Volta Seal" />`;
        } else {
          voltaBtn.textContent = "Turn";
        }
        voltaBtn.addEventListener("click", (e) => {
          this.audio.unlockAndStartBgm();
          this.handleVoltaClick(lIdx, voltaBtn, e);
        });
        row.appendChild(voltaBtn);
        const sylRow = document.createElement("div");
        sylRow.className = "syllables-row";
        line.syllables.forEach((syl, sIdx) => {
          const key = `${lIdx}:${sIdx}`;
          const isKnotted = Boolean(syl.hasKnot && !prog.clearedKnots.has(key));
          const isMarked = prog.markedBeats.has(key);
          const tile = document.createElement("button");
          tile.type = "button";
          tile.className = "syllable-tile";
          tile.dataset.key = key;
          if (syl.joinPrev) tile.classList.add("word-join");
          if (syl.isEndWord) tile.classList.add("end-word");
          if (isMarked) tile.classList.add("stressed-found");
          if (isKnotted) tile.classList.add("knotted");
          tile.textContent = syl.text;
          if (isKnotted) {
            const knotWrap = document.createElement("span");
            knotWrap.className = "knot-overlay";
            knotWrap.innerHTML = `<img src="assets/sprites/tangle_knot.png" alt="Tangle Knot" />`;
            tile.appendChild(knotWrap);
            tile.title = "Tangled thread! Click to untie.";
          }
          tile.addEventListener("click", () => {
            this.audio.unlockAndStartBgm();
            this.handleSyllableClick(lIdx, sIdx, tile);
          });
          sylRow.appendChild(tile);
        });
        row.appendChild(sylRow);
        const beatBtn = document.createElement("button");
        beatBtn.type = "button";
        beatBtn.className = "beat-play-btn";
        beatBtn.title = "Hear the rhythm of this line";
        beatBtn.setAttribute("aria-label", `Play rhythm for line ${lIdx + 1}`);
        beatBtn.textContent = "\u266A";
        beatBtn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.playLineMeterPreview(lIdx, sylRow);
        });
        row.appendChild(beatBtn);
        const slot = document.createElement("button");
        slot.type = "button";
        slot.className = "rhyme-slot";
        slot.dataset.lineIndex = String(lIdx);
        slot.title = "Tag end-rhyme letter";
        if (tagged) {
          slot.classList.add("tagged", `tagged-${tagged}`);
          slot.textContent = tagged;
        } else {
          slot.textContent = "?";
        }
        slot.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.handleRhymeTag(lIdx, this.activeLetter, slot, row);
        });
        slot.addEventListener("dragover", (e) => {
          e.preventDefault();
          slot.classList.add("drag-over");
        });
        slot.addEventListener("dragleave", () => {
          slot.classList.remove("drag-over");
        });
        slot.addEventListener("drop", (e) => {
          e.preventDefault();
          slot.classList.remove("drag-over");
          const letter = e.dataTransfer?.getData("text/plain");
          if (letter && ["A", "B", "C", "D"].includes(letter)) {
            this.selectBobbin(letter);
            this.handleRhymeTag(lIdx, letter, slot, row);
          }
        });
        row.appendChild(slot);
        this.linesContainer.appendChild(row);
      });
    }
    renderBobbinTray() {
      const poem = this.getCurrentPoem();
      this.bobbinTray.innerHTML = `<span class="tray-label">Rhyme Thread:</span>`;
      for (const letter of poem.availableLetters) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bobbin-btn";
        btn.dataset.letter = letter;
        btn.textContent = letter;
        btn.draggable = true;
        if (letter === this.activeLetter) {
          btn.classList.add("selected");
        }
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.selectBobbin(letter);
        });
        btn.addEventListener("dragstart", (e) => {
          e.dataTransfer?.setData("text/plain", letter);
          this.selectBobbin(letter);
        });
        this.bobbinTray.appendChild(btn);
      }
    }
    selectBobbin(letter) {
      const poem = this.getCurrentPoem();
      if (!poem.availableLetters.includes(letter)) return;
      this.activeLetter = letter;
      this.bobbinTray.querySelectorAll(".bobbin-btn").forEach((el) => {
        el.classList.toggle("selected", el.dataset.letter === letter);
      });
      this.hooks.onStateChange();
    }
    renderAnthologyDots() {
      this.anthologyDots.innerHTML = "";
      ANTHOLOGY_POEMS.forEach((p, idx) => {
        const prog = this.progressMap.get(p.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "anthology-dot";
        if (idx === this.currentPoemIndex) btn.classList.add("active");
        if (prog?.completed) btn.classList.add("completed");
        btn.textContent = `${idx + 1}. ${p.form}`;
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.audio.playClick();
          this.loadPoem(idx);
          this.hooks.onStateChange();
        });
        this.anthologyDots.appendChild(btn);
      });
    }
    handleSyllableClick(lineIdx, sylIdx, tile) {
      if (this.screen !== "playing") return;
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      const syl = poem.lines[lineIdx].syllables[sylIdx];
      const key = `${lineIdx}:${sylIdx}`;
      const rect = tile.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      if (syl.hasKnot && !prog.clearedKnots.has(key)) {
        prog.clearedKnots.add(key);
        this.score += 35;
        this.stitchesWoven++;
        tile.classList.remove("knotted");
        tile.querySelector(".knot-overlay")?.remove();
        this.audio.playKnotUntie();
        this.loom.triggerKnotUntie(cx, cy);
        navigator.vibrate?.(15);
        this.updateHUD("Tangle knot cleared! Now weave its rhythm beat.");
        this.checkPoemCompletion();
        return;
      }
      if (prog.markedBeats.has(key)) {
        this.audio.playStressPluck(sylIdx % 5);
        this.loom.triggerBeatPulse(lineIdx, cx, cy, prog.taggedRhymes[lineIdx] ?? null);
        return;
      }
      if (syl.stressed) {
        prog.markedBeats.add(key);
        this.score += 20;
        this.stitchesWoven++;
        tile.classList.add("stressed-found");
        this.audio.playStressPluck(sylIdx % 5);
        this.loom.triggerBeatPulse(lineIdx, cx, cy, prog.taggedRhymes[lineIdx] ?? null);
        navigator.vibrate?.(12);
        this.updateHUD();
        this.checkPoemCompletion();
      } else {
        this.mistakes++;
        this.audio.playSoftTap();
        tile.classList.remove("shake-soft");
        void tile.offsetWidth;
        tile.classList.add("shake-soft");
        this.updateHUD(`"${syl.text}" is a soft (unstressed) beat\u2014try a stronger syllable or press \u266A to listen!`);
      }
    }
    handleRhymeTag(lineIdx, letter, slot, row) {
      if (this.screen !== "playing") return;
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      const expected = poem.lines[lineIdx].rhyme;
      if (prog.taggedRhymes[lineIdx] === expected) {
        this.audio.playRhymeWeave(poem.availableLetters.indexOf(expected));
        this.loom.triggerRhymeWeave(lineIdx, expected);
        return;
      }
      if (letter === expected) {
        prog.taggedRhymes[lineIdx] = letter;
        this.score += 40;
        this.stitchesWoven++;
        slot.className = `rhyme-slot tagged tagged-${letter}`;
        slot.textContent = letter;
        row.classList.remove("rhyme-A", "rhyme-B", "rhyme-C", "rhyme-D");
        row.classList.add(`rhyme-${letter}`);
        this.audio.playRhymeWeave(poem.availableLetters.indexOf(letter));
        this.syncLineRects();
        this.loom.triggerRhymeWeave(lineIdx, letter);
        navigator.vibrate?.(16);
        this.updateHUD(`Line ${lineIdx + 1} woven with ${letter} rhyme thread!`);
        this.checkPoemCompletion();
      } else {
        this.mistakes++;
        this.audio.playSoftTap();
        slot.classList.remove("shake-soft");
        void slot.offsetWidth;
        slot.classList.add("shake-soft");
        this.updateHUD(
          `Check the end sound of Line ${lineIdx + 1}\u2014choose a different Rhyme Thread bobbin below.`
        );
      }
    }
    handleVoltaClick(lineIdx, btn, _ev) {
      if (this.screen !== "playing") return;
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      if (prog.voltaFound) return;
      const line = poem.lines[lineIdx];
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      if (line.isVolta) {
        prog.voltaFound = true;
        this.score += 60;
        this.stitchesWoven++;
        btn.classList.add("found");
        btn.innerHTML = `<img src="assets/sprites/volta_seal.png" alt="Volta Seal" />`;
        btn.closest(".poem-line-row")?.classList.add("volta-marked");
        this.audio.playVoltaSeal();
        this.syncLineRects();
        this.loom.triggerVoltaSeal(cx, cy);
        navigator.vibrate?.(20);
        this.updateHUD("Volta / Pattern Break sealed! You found the poem\u2019s turning point.");
        this.checkPoemCompletion();
      } else {
        this.mistakes++;
        this.audio.playSoftTap();
        btn.classList.remove("shake-soft");
        void btn.offsetWidth;
        btn.classList.add("shake-soft");
        this.updateHUD(poem.voltaHint);
      }
    }
    playLineMeterPreview(lineIdx, sylRow) {
      this.clearBeatTimers();
      const poem = this.getCurrentPoem();
      const line = poem.lines[lineIdx];
      const tiles = Array.from(sylRow.querySelectorAll(".syllable-tile"));
      line.syllables.forEach((syl, idx) => {
        const timer = window.setTimeout(() => {
          const tile = tiles[idx];
          if (!tile) return;
          tile.classList.add("playing-beat");
          if (syl.stressed) {
            this.audio.playStressPluck(idx % 5);
          } else {
            this.audio.playSoftTap();
          }
          window.setTimeout(() => tile.classList.remove("playing-beat"), 180);
        }, idx * 230);
        this.beatPlaybackTimers.push(timer);
      });
    }
    clearBeatTimers() {
      for (const id of this.beatPlaybackTimers) {
        window.clearTimeout(id);
      }
      this.beatPlaybackTimers = [];
    }
    showHint() {
      if (this.screen !== "playing") return;
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      const rows = Array.from(this.linesContainer.querySelectorAll(".poem-line-row"));
      const flashRow = (idx, msg) => {
        const r = rows[idx];
        if (r) {
          r.classList.remove("hint-glow");
          void r.offsetWidth;
          r.classList.add("hint-glow");
        }
        this.updateHUD(msg);
      };
      for (let l = 0; l < poem.lines.length; l++) {
        for (let s = 0; s < poem.lines[l].syllables.length; s++) {
          if (poem.lines[l].syllables[s].hasKnot && !prog.clearedKnots.has(`${l}:${s}`)) {
            flashRow(l, `Hint: Clear the dark tangle knot on Line ${l + 1} first.`);
            return;
          }
        }
      }
      for (let l = 0; l < poem.lines.length; l++) {
        if (!prog.taggedRhymes[l]) {
          const needed = poem.lines[l].rhyme;
          this.selectBobbin(needed);
          flashRow(l, `Hint: Line ${l + 1} uses Rhyme Thread ${needed}. Tag its right-hand badge!`);
          return;
        }
      }
      for (let l = 0; l < poem.lines.length; l++) {
        for (let s = 0; s < poem.lines[l].syllables.length; s++) {
          const syl = poem.lines[l].syllables[s];
          if (syl.stressed && !prog.markedBeats.has(`${l}:${s}`)) {
            flashRow(l, `Hint: On Line ${l + 1}, "${syl.text}" carries a strong stressed beat.`);
            return;
          }
        }
      }
      if (!prog.voltaFound) {
        const vIdx = poem.lines.findIndex((ln) => ln.isVolta);
        flashRow(vIdx, `Hint: Line ${vIdx + 1} is the Pattern Break! ${poem.voltaHint}`);
      }
    }
    checkPoemCompletion() {
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      if (prog.completed) return;
      const targets = countPoemTargets(poem);
      const rhymesDone = Object.keys(prog.taggedRhymes).length;
      if (prog.clearedKnots.size >= targets.knots && rhymesDone >= targets.rhymes && prog.markedBeats.size >= targets.beats && prog.voltaFound) {
        prog.completed = true;
        this.score += 100;
        const completedCount = this.getCompletedCount();
        this.audio.playStitchBurst();
        this.loom.triggerStitchBurst(completedCount);
        this.renderAnthologyDots();
        this.updateHUD("Stitch Burst! Illuminated border thread unlocked!");
        this.hooks.onPoemCompleted(poem);
        this.hooks.onStateChange();
        this.screen = "poem_complete";
        this.completeEyebrow.textContent = `Border Thread ${completedCount} of ${ANTHOLOGY_POEMS.length} Illuminated`;
        this.completeTitle.textContent = `${poem.form} Woven \u2014 "${poem.title}"`;
        this.completeInsight.textContent = poem.meaningInsight;
        this.btnNextPoem.textContent = completedCount >= ANTHOLOGY_POEMS.length ? "Bind Golden Anthology \u2192" : "Next Poem \u2192";
        window.setTimeout(() => {
          if (this.screen === "poem_complete") {
            this.poemCompleteOverlay.classList.remove("hidden");
          }
        }, 650);
      } else {
        this.hooks.onStateChange();
      }
    }
    completeCurrentPoemInstant() {
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      this.markProgressComplete(poem, prog);
      prog.completed = false;
      this.renderBoard();
      this.syncLineRects();
      this.checkPoemCompletion();
    }
    openAnthologyOverlay() {
      this.screen = "gameover";
      this.audio.playAnthologyWin();
      this.anthologySummaryList.innerHTML = ANTHOLOGY_POEMS.map(
        (p) => `<li><strong>${p.form}:</strong> ${p.title} (${p.rhymeSchemeLabel})</li>`
      ).join("");
      this.anthologyFinalScore.textContent = `Total Tapestry Score: ${this.score} \xB7 Stitches Woven: ${this.stitchesWoven}`;
      this.anthologyOverlay.classList.remove("hidden");
      this.hooks.onAnthologyCompleted();
      this.hooks.onStateChange();
    }
    updateHUD(customPrompt) {
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      const targets = countPoemTargets(poem);
      const knotsDone = prog.clearedKnots.size;
      const rhymesDone = Object.keys(prog.taggedRhymes).length;
      const beatsDone = prog.markedBeats.size;
      const voltaDone = prog.voltaFound ? 1 : 0;
      this.pillKnots.textContent = `Knots ${knotsDone}/${targets.knots}`;
      this.pillKnots.classList.toggle("done", knotsDone >= targets.knots);
      this.pillRhymes.textContent = `Rhymes ${rhymesDone}/${targets.rhymes}`;
      this.pillRhymes.classList.toggle("done", rhymesDone >= targets.rhymes);
      this.pillBeats.textContent = `Beats ${beatsDone}/${targets.beats}`;
      this.pillBeats.classList.toggle("done", beatsDone >= targets.beats);
      this.pillVolta.textContent = `Turn ${voltaDone}/1`;
      this.pillVolta.classList.toggle("done", voltaDone >= 1);
      this.hudScore.textContent = `Score: ${this.score}`;
      if (customPrompt) {
        this.promptText.textContent = customPrompt;
        return;
      }
      const verb = this.isTouch ? "Tap" : "Click";
      if (knotsDone < targets.knots) {
        this.promptText.textContent = `${verb} the dark tangle knot to clear the blocked syllable.`;
      } else if (rhymesDone < targets.rhymes) {
        this.promptText.textContent = `Select a Rhyme Thread (${poem.availableLetters.join("/")}) and ${verb.toLowerCase()} each line's right badge.`;
      } else if (beatsDone < targets.beats) {
        this.promptText.textContent = `${verb} each strong (stressed) syllable to pulse the meter\u2014use \u266A to listen!`;
      } else if (!prog.voltaFound) {
        this.promptText.textContent = `${verb} the left "Turn" seal on the line where the poem shifts meaning.`;
      } else {
        this.promptText.textContent = `Poem complete! Border illuminated.`;
      }
    }
    syncLineRects() {
      const poem = this.getCurrentPoem();
      const prog = this.getCurrentProgress();
      const rows = Array.from(this.linesContainer.querySelectorAll(".poem-line-row"));
      const rects = rows.map((row, idx) => {
        const r = row.getBoundingClientRect();
        return {
          lineIndex: idx,
          x: r.left,
          y: r.top,
          width: r.width,
          height: r.height,
          rhyme: prog.taggedRhymes[idx] ?? null,
          voltaFound: Boolean(poem.lines[idx]?.isVolta && prog.voltaFound)
        };
      });
      this.loom.setLineRects(rects);
    }
  };

  // src/main.ts
  var SAVE_KEY = "tapestry_of_verse_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    completedPoemIds: [],
    score: 0,
    currentPoemIndex: 0
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const audio = new LoomAudio();
    void audio.preload();
    let ui;
    let highScore = 0;
    const loomScene = new LoomScene(() => {
      ui?.setSceneReady();
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#2b180c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          const canvas = g.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [loomScene]
    });
    const buildSaveSnapshot = () => {
      highScore = Math.max(highScore, ui.score);
      return {
        schemaVersion: 1,
        highScore,
        completedPoemIds: ui.getCompletedPoemIds(),
        score: ui.score,
        currentPoemIndex: ui.currentPoemIndex
      };
    };
    const syncWindowHandle = () => {
      const poem = ui.getCurrentPoem();
      const prog = ui.getCurrentProgress();
      const targets = countPoemTargets(poem);
      if (window.game) {
        window.game.state = {
          screen: ui.screen === "poem_complete" ? "playing" : ui.screen,
          score: ui.score,
          lives: 3,
          poemIndex: ui.currentPoemIndex,
          poemId: poem.id,
          completedPoems: ui.getCompletedCount(),
          totalPoems: ANTHOLOGY_POEMS.length,
          knotsRemaining: Math.max(0, targets.knots - prog.clearedKnots.size),
          rhymesTagged: Object.keys(prog.taggedRhymes).length,
          beatsMarked: prog.markedBeats.size,
          voltaFound: prog.voltaFound,
          player: {
            activeLetter: ui.activeLetter,
            stitchesWoven: ui.stitchesWoven,
            mistakes: ui.mistakes
          }
        };
      }
    };
    ui = new UIController(audio, loomScene, {
      onStateChange: () => syncWindowHandle(),
      onPoemCompleted: () => {
        void saveState(SAVE_KEY, buildSaveSnapshot());
      },
      onAnthologyCompleted: () => {
        void saveState(SAVE_KEY, buildSaveSnapshot());
      }
    });
    window.game = {
      state: {
        screen: "title",
        score: 0,
        lives: 3,
        poemIndex: 0,
        poemId: ANTHOLOGY_POEMS[0].id,
        completedPoems: 0,
        totalPoems: ANTHOLOGY_POEMS.length,
        knotsRemaining: 1,
        rhymesTagged: 0,
        beatsMarked: 0,
        voltaFound: false,
        player: {
          activeLetter: "A",
          stitchesWoven: 0,
          mistakes: 0
        }
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          loomScene.stepSim(dt);
        }
        syncWindowHandle();
      },
      pause() {
        game.scene.pause("LoomScene");
      },
      resume() {
        game.scene.resume("LoomScene");
      },
      completeCurrentPoem() {
        ui.completeCurrentPoemInstant();
      }
    };
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        highScore = Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0;
        const completed = Array.isArray(raw.completedPoemIds) ? raw.completedPoemIds.filter((id) => typeof id === "string") : [];
        const savedScore = Number.isFinite(raw.score) ? Number(raw.score) : 0;
        const savedIdx = Number.isFinite(raw.currentPoemIndex) ? Number(raw.currentPoemIndex) : 0;
        ui.hydrateFromSave(completed, savedScore, savedIdx);
      }
    } catch {
    }
    registerAutoSave(() => buildSaveSnapshot(), { intervalMs: 12e3, key: SAVE_KEY });
    window.addEventListener("keydown", (e) => {
      const key = e.key.toUpperCase();
      if (ui.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        audio.unlockAndStartBgm();
        audio.playClick();
        ui.startPlaying();
        return;
      }
      if (ui.screen === "playing") {
        const map = {
          A: "A",
          B: "B",
          C: "C",
          D: "D",
          "1": "A",
          "2": "B",
          "3": "C",
          "4": "D"
        };
        if (map[key]) {
          ui.selectBobbin(map[key]);
        }
      }
    });
    let lastGamepadPress = 0;
    const pollGamepad = () => {
      const pads = navigator.getGamepads?.();
      const pad = pads?.[0];
      if (pad) {
        const now = performance.now();
        if (now - lastGamepadPress > 260) {
          if (pad.buttons[0]?.pressed || pad.buttons[9]?.pressed) {
            if (ui.screen === "title") {
              lastGamepadPress = now;
              audio.unlockAndStartBgm();
              ui.startPlaying();
            }
          } else if (ui.screen === "playing" && (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed)) {
            lastGamepadPress = now;
            const letters = ui.getCurrentPoem().availableLetters;
            const idx = letters.indexOf(ui.activeLetter);
            const next = pad.buttons[5]?.pressed ? (idx + 1) % letters.length : (idx - 1 + letters.length) % letters.length;
            ui.selectBobbin(letters[next]);
          }
        }
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
    if (game.isBooted && loomScene.scene?.isActive?.()) {
      ui.setSceneReady();
    }
    syncWindowHandle();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVdiWVF2ZS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2xvb21TY2VuZS50cyIsICIuLi9zcmMvcG9lbXMudHMiLCAiLi4vc3JjL3VpQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTG9vbUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsIExvb21TY2VuZSB9IGZyb20gJy4vbG9vbVNjZW5lJztcbmltcG9ydCB7IEFOVEhPTE9HWV9QT0VNUywgY291bnRQb2VtVGFyZ2V0cyB9IGZyb20gJy4vcG9lbXMnO1xuaW1wb3J0IHsgUmh5bWVMZXR0ZXIsIFNhdmVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgVUlDb250cm9sbGVyIH0gZnJvbSAnLi91aUNvbnRyb2xsZXInO1xuXG5jb25zdCBTQVZFX0tFWSA9ICd0YXBlc3RyeV9vZl92ZXJzZV9zYXZlX3YxJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlU3RhdGUgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgY29tcGxldGVkUG9lbUlkczogW10sXG4gIHNjb3JlOiAwLFxuICBjdXJyZW50UG9lbUluZGV4OiAwLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBjbGVhbmx5IGlmIGZvbnRzLnJlYWR5IGlzIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBMb29tQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgbGV0IHVpITogVUlDb250cm9sbGVyO1xuICBsZXQgaGlnaFNjb3JlID0gMDtcblxuICBjb25zdCBsb29tU2NlbmUgPSBuZXcgTG9vbVNjZW5lKCgpID0+IHtcbiAgICB1aT8uc2V0U2NlbmVSZWFkeSgpO1xuICB9KTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMmIxODBjJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChnKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnKTtcbiAgICAgICAgY29uc3QgY2FudmFzID0gZy5jYW52YXM7XG4gICAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW2xvb21TY2VuZV0sXG4gIH0pO1xuXG4gIGNvbnN0IGJ1aWxkU2F2ZVNuYXBzaG90ID0gKCk6IFNhdmVTdGF0ZSA9PiB7XG4gICAgaGlnaFNjb3JlID0gTWF0aC5tYXgoaGlnaFNjb3JlLCB1aS5zY29yZSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmUsXG4gICAgICBjb21wbGV0ZWRQb2VtSWRzOiB1aS5nZXRDb21wbGV0ZWRQb2VtSWRzKCksXG4gICAgICBzY29yZTogdWkuc2NvcmUsXG4gICAgICBjdXJyZW50UG9lbUluZGV4OiB1aS5jdXJyZW50UG9lbUluZGV4LFxuICAgIH07XG4gIH07XG5cbiAgY29uc3Qgc3luY1dpbmRvd0hhbmRsZSA9ICgpOiB2b2lkID0+IHtcbiAgICBjb25zdCBwb2VtID0gdWkuZ2V0Q3VycmVudFBvZW0oKTtcbiAgICBjb25zdCBwcm9nID0gdWkuZ2V0Q3VycmVudFByb2dyZXNzKCk7XG4gICAgY29uc3QgdGFyZ2V0cyA9IGNvdW50UG9lbVRhcmdldHMocG9lbSk7XG5cbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0ge1xuICAgICAgICBzY3JlZW46IHVpLnNjcmVlbiA9PT0gJ3BvZW1fY29tcGxldGUnID8gJ3BsYXlpbmcnIDogdWkuc2NyZWVuLFxuICAgICAgICBzY29yZTogdWkuc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBwb2VtSW5kZXg6IHVpLmN1cnJlbnRQb2VtSW5kZXgsXG4gICAgICAgIHBvZW1JZDogcG9lbS5pZCxcbiAgICAgICAgY29tcGxldGVkUG9lbXM6IHVpLmdldENvbXBsZXRlZENvdW50KCksXG4gICAgICAgIHRvdGFsUG9lbXM6IEFOVEhPTE9HWV9QT0VNUy5sZW5ndGgsXG4gICAgICAgIGtub3RzUmVtYWluaW5nOiBNYXRoLm1heCgwLCB0YXJnZXRzLmtub3RzIC0gcHJvZy5jbGVhcmVkS25vdHMuc2l6ZSksXG4gICAgICAgIHJoeW1lc1RhZ2dlZDogT2JqZWN0LmtleXMocHJvZy50YWdnZWRSaHltZXMpLmxlbmd0aCxcbiAgICAgICAgYmVhdHNNYXJrZWQ6IHByb2cubWFya2VkQmVhdHMuc2l6ZSxcbiAgICAgICAgdm9sdGFGb3VuZDogcHJvZy52b2x0YUZvdW5kLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICBhY3RpdmVMZXR0ZXI6IHVpLmFjdGl2ZUxldHRlcixcbiAgICAgICAgICBzdGl0Y2hlc1dvdmVuOiB1aS5zdGl0Y2hlc1dvdmVuLFxuICAgICAgICAgIG1pc3Rha2VzOiB1aS5taXN0YWtlcyxcbiAgICAgICAgfSxcbiAgICAgIH07XG4gICAgfVxuICB9O1xuXG4gIHVpID0gbmV3IFVJQ29udHJvbGxlcihhdWRpbywgbG9vbVNjZW5lLCB7XG4gICAgb25TdGF0ZUNoYW5nZTogKCkgPT4gc3luY1dpbmRvd0hhbmRsZSgpLFxuICAgIG9uUG9lbUNvbXBsZXRlZDogKCkgPT4ge1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIGJ1aWxkU2F2ZVNuYXBzaG90KCkpO1xuICAgIH0sXG4gICAgb25BbnRob2xvZ3lDb21wbGV0ZWQ6ICgpID0+IHtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBidWlsZFNhdmVTbmFwc2hvdCgpKTtcbiAgICB9LFxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgcG9lbUluZGV4OiAwLFxuICAgICAgcG9lbUlkOiBBTlRIT0xPR1lfUE9FTVNbMF0uaWQsXG4gICAgICBjb21wbGV0ZWRQb2VtczogMCxcbiAgICAgIHRvdGFsUG9lbXM6IEFOVEhPTE9HWV9QT0VNUy5sZW5ndGgsXG4gICAgICBrbm90c1JlbWFpbmluZzogMSxcbiAgICAgIHJoeW1lc1RhZ2dlZDogMCxcbiAgICAgIGJlYXRzTWFya2VkOiAwLFxuICAgICAgdm9sdGFGb3VuZDogZmFsc2UsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgYWN0aXZlTGV0dGVyOiAnQScsXG4gICAgICAgIHN0aXRjaGVzV292ZW46IDAsXG4gICAgICAgIG1pc3Rha2VzOiAwLFxuICAgICAgfSxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGxvb21TY2VuZS5zdGVwU2ltKGR0KTtcbiAgICAgIH1cbiAgICAgIHN5bmNXaW5kb3dIYW5kbGUoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnTG9vbVNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnTG9vbVNjZW5lJyk7XG4gICAgfSxcbiAgICBjb21wbGV0ZUN1cnJlbnRQb2VtKCkge1xuICAgICAgdWkuY29tcGxldGVDdXJyZW50UG9lbUluc3RhbnQoKTtcbiAgICB9LFxuICB9O1xuXG4gIC8vIExvYWQgc2F2ZWQgcHJvZ3Jlc3MgZGVmZW5zaXZlbHlcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlU3RhdGU+PihTQVZFX0tFWSwgREVGQVVMVF9TQVZFKTtcbiAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICBoaWdoU2NvcmUgPSBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwO1xuICAgICAgY29uc3QgY29tcGxldGVkID0gQXJyYXkuaXNBcnJheShyYXcuY29tcGxldGVkUG9lbUlkcylcbiAgICAgICAgPyByYXcuY29tcGxldGVkUG9lbUlkcy5maWx0ZXIoKGlkKTogaWQgaXMgc3RyaW5nID0+IHR5cGVvZiBpZCA9PT0gJ3N0cmluZycpXG4gICAgICAgIDogW107XG4gICAgICBjb25zdCBzYXZlZFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdy5zY29yZSkgPyBOdW1iZXIocmF3LnNjb3JlKSA6IDA7XG4gICAgICBjb25zdCBzYXZlZElkeCA9IE51bWJlci5pc0Zpbml0ZShyYXcuY3VycmVudFBvZW1JbmRleCkgPyBOdW1iZXIocmF3LmN1cnJlbnRQb2VtSW5kZXgpIDogMDtcbiAgICAgIHVpLmh5ZHJhdGVGcm9tU2F2ZShjb21wbGV0ZWQsIHNhdmVkU2NvcmUsIHNhdmVkSWR4KTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIFVzZSBkZWZhdWx0IHN0YXRlIGNsZWFubHlcbiAgfVxuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gYnVpbGRTYXZlU25hcHNob3QoKSwgeyBpbnRlcnZhbE1zOiAxMjAwMCwga2V5OiBTQVZFX0tFWSB9KTtcblxuICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKEVudGVyL1NwYWNlIHRvIHN0YXJ0IG9yIGNvbnRpbnVlLCBBL0IvQy9EIG9yIDEtNCB0byBwaWNrIHJoeW1lIGJvYmJpbilcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGNvbnN0IGtleSA9IGUua2V5LnRvVXBwZXJDYXNlKCk7XG4gICAgaWYgKHVpLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBhdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHVpLnN0YXJ0UGxheWluZygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodWkuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IG1hcDogUmVjb3JkPHN0cmluZywgUmh5bWVMZXR0ZXI+ID0ge1xuICAgICAgICBBOiAnQScsXG4gICAgICAgIEI6ICdCJyxcbiAgICAgICAgQzogJ0MnLFxuICAgICAgICBEOiAnRCcsXG4gICAgICAgICcxJzogJ0EnLFxuICAgICAgICAnMic6ICdCJyxcbiAgICAgICAgJzMnOiAnQycsXG4gICAgICAgICc0JzogJ0QnLFxuICAgICAgfTtcbiAgICAgIGlmIChtYXBba2V5XSkge1xuICAgICAgICB1aS5zZWxlY3RCb2JiaW4obWFwW2tleV0pO1xuICAgICAgfVxuICAgIH1cbiAgfSk7XG5cbiAgLy8gQmFzaWMgaGFyZHdhcmUgZ2FtZXBhZCBwb2xsaW5nIGZvciBTdGFydC9BIGJ1dHRvbiAmIGJvYmJpbiBjeWNsaW5nXG4gIGxldCBsYXN0R2FtZXBhZFByZXNzID0gMDtcbiAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKSA9PiB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGNvbnN0IG5vdyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgICAgaWYgKG5vdyAtIGxhc3RHYW1lcGFkUHJlc3MgPiAyNjApIHtcbiAgICAgICAgaWYgKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzldPy5wcmVzc2VkKSB7XG4gICAgICAgICAgaWYgKHVpLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgICAgbGFzdEdhbWVwYWRQcmVzcyA9IG5vdztcbiAgICAgICAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgICB1aS5zdGFydFBsYXlpbmcoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAodWkuc2NyZWVuID09PSAncGxheWluZycgJiYgKHBhZC5idXR0b25zWzRdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzVdPy5wcmVzc2VkKSkge1xuICAgICAgICAgIGxhc3RHYW1lcGFkUHJlc3MgPSBub3c7XG4gICAgICAgICAgY29uc3QgbGV0dGVycyA9IHVpLmdldEN1cnJlbnRQb2VtKCkuYXZhaWxhYmxlTGV0dGVycztcbiAgICAgICAgICBjb25zdCBpZHggPSBsZXR0ZXJzLmluZGV4T2YodWkuYWN0aXZlTGV0dGVyKTtcbiAgICAgICAgICBjb25zdCBuZXh0ID0gcGFkLmJ1dHRvbnNbNV0/LnByZXNzZWRcbiAgICAgICAgICAgID8gKGlkeCArIDEpICUgbGV0dGVycy5sZW5ndGhcbiAgICAgICAgICAgIDogKGlkeCAtIDEgKyBsZXR0ZXJzLmxlbmd0aCkgJSBsZXR0ZXJzLmxlbmd0aDtcbiAgICAgICAgICB1aS5zZWxlY3RCb2JiaW4obGV0dGVyc1tuZXh0XSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcblxuICAvLyBJZiBMb29tU2NlbmUgYWxyZWFkeSBjcmVhdGVkIGJlZm9yZSBVSSBmaW5pc2hlZCBiaW5kaW5nXG4gIGlmIChnYW1lLmlzQm9vdGVkICYmIGxvb21TY2VuZS5zY2VuZT8uaXNBY3RpdmU/LigpKSB7XG4gICAgdWkuc2V0U2NlbmVSZWFkeSgpO1xuICB9XG4gIHN5bmNXaW5kb3dIYW5kbGUoKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgTG9vbUF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0YXBlc3RyeV9vZl92ZXJzZV9tdXRlJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2xvb20ubXAzJyxcbiAgICAgIHBsdWNrX3N0cmVzczogJ2Fzc2V0cy9hdWRpby9zZnhfcGx1Y2tfc3RyZXNzLndhdicsXG4gICAgICBwbHVja19zb2Z0OiAnYXNzZXRzL2F1ZGlvL3NmeF9wbHVja19zb2Z0LndhdicsXG4gICAgICByaHltZV93ZWF2ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcmh5bWVfd2VhdmUud2F2JyxcbiAgICAgIGtub3RfdW50aWU6ICdhc3NldHMvYXVkaW8vc2Z4X2tub3RfdW50aWUud2F2JyxcbiAgICAgIHZvbHRhX3NlYWw6ICdhc3NldHMvYXVkaW8vc2Z4X3ZvbHRhX3NlYWwud2F2JyxcbiAgICAgIHN0aXRjaF9idXJzdDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RpdGNoX2J1cnN0LndhdicsXG4gICAgICBhbnRob2xvZ3lfd2luOiAnYXNzZXRzL2F1ZGlvL3NmeF9hbnRob2xvZ3lfd2luLndhdicsXG4gICAgICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdWlfY2xpY2sud2F2JyxcbiAgICB9KTtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB2b2lkIHRoaXMuYXVkaW8udW5sb2NrKCkudGhlbigoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmxvYWRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDkwMCB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXlTdHJlc3NQbHVjayhwaXRjaE9mZnNldCA9IDApOiB2b2lkIHtcbiAgICBjb25zdCByYXRlID0gMC45NCArIE1hdGgubWluKDAuMjQsIHBpdGNoT2Zmc2V0ICogMC4wMzUpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGx1Y2tfc3RyZXNzJywgeyB2b2x1bWU6IDAuNzgsIHJhdGUsIGppdHRlcjogMC4wMiB9KTtcbiAgfVxuXG4gIHBsYXlTb2Z0VGFwKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGx1Y2tfc29mdCcsIHsgdm9sdW1lOiAwLjU1LCByYXRlOiAxLjAsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlSaHltZVdlYXZlKGxldHRlckluZGV4ID0gMCk6IHZvaWQge1xuICAgIGNvbnN0IHJhdGUgPSAwLjk2ICsgbGV0dGVySW5kZXggKiAwLjA1O1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncmh5bWVfd2VhdmUnLCB7IHZvbHVtZTogMC43NSwgcmF0ZSB9KTtcbiAgfVxuXG4gIHBsYXlLbm90VW50aWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdrbm90X3VudGllJywgeyB2b2x1bWU6IDAuODIsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHBsYXlWb2x0YVNlYWwoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd2b2x0YV9zZWFsJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwbGF5U3RpdGNoQnVyc3QoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdGl0Y2hfYnVyc3QnLCB7IHZvbHVtZTogMC44OCB9KTtcbiAgfVxuXG4gIHBsYXlBbnRob2xvZ3lXaW4oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdhbnRob2xvZ3lfd2luJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgUkhZTUVfQ09MT1JTIH0gZnJvbSAnLi9wb2Vtcyc7XG5pbXBvcnQgeyBMaW5lVmlzdWFsUmVjdCwgTG9vbUJyaWRnZSwgUmh5bWVMZXR0ZXIgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFB1bHNlV2F2ZSB7XG4gIGxpbmVJbmRleDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgbGVmdFg6IG51bWJlcjtcbiAgcmlnaHRYOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGdsb3c6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG4gIG1heEFnZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3BhcmtNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgYWdlOiBudW1iZXI7XG4gIG1heEFnZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQW1iaWVudE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU2h1dHRsZVN3ZWVwIHtcbiAgeTogbnVtYmVyO1xuICBzdGFydFg6IG51bWJlcjtcbiAgZW5kWDogbnVtYmVyO1xuICBwcm9ncmVzczogbnVtYmVyO1xuICBkdXJhdGlvbjogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfSB9KVxuICAgID8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwgeyBfcmVuZGVyT3B0aW9ucz86IHsgd3JhcEZyYW1lPzogYm9vbGVhbiB9IH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwge1xuICAgICAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICAgICAgcnVuPzogKGN0eDogdW5rbm93biwgZ286IHsgaXNDcm9wcGVkPzogYm9vbGVhbiB9LCBlbDogdW5rbm93bikgPT4gdm9pZDtcbiAgICAgICAgZnJhbWU/OiB7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTPzogbnVtYmVyOyB3cmFwVD86IG51bWJlciB9IH07XG4gICAgICAgICAgdTA6IG51bWJlcjtcbiAgICAgICAgICB2MDogbnVtYmVyO1xuICAgICAgICAgIHUxOiBudW1iZXI7XG4gICAgICAgICAgdjE6IG51bWJlcjtcbiAgICAgICAgfTtcbiAgICAgICAgdXZNYXRyaXg/OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gICAgICB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkIHx8ICF0ZXh0dXJlci5ydW4pIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGY/LnUwID09PSAwICYmXG4gICAgICBmPy52MCA9PT0gMSAmJlxuICAgICAgZj8udTEgPT09IDEgJiZcbiAgICAgIGY/LnYxID09PSAwO1xuICAgIGlmIChzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMpIHtcbiAgICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgfVxuICAgIGlmIChod1JlcGVhdCAmJiB0aGlzLnV2TWF0cml4Py5xdWFkKSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuZXhwb3J0IGNsYXNzIExvb21TY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSBpbXBsZW1lbnRzIExvb21CcmlkZ2Uge1xuICBwcml2YXRlIGxpbmVuVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGZyYW1lR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRocmVhZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb3JuZXJzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIHNodXR0bGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBsaW5lUmVjdHM6IExpbmVWaXN1YWxSZWN0W10gPSBbXTtcbiAgcHJpdmF0ZSBpbGx1bWluYXRlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBib3JkZXJGbGFzaEFnZSA9IDk5O1xuXG4gIHByaXZhdGUgcHVsc2VXYXZlczogUHVsc2VXYXZlW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya3M6IFNwYXJrTW90ZVtdID0gW107XG4gIHByaXZhdGUgYW1iaWVudE1vdGVzOiBBbWJpZW50TW90ZVtdID0gW107XG4gIHByaXZhdGUgc2h1dHRsZVF1ZXVlOiBTaHV0dGxlU3dlZXBbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZVNodXR0bGU6IFNodXR0bGVTd2VlcCB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihvblJlYWR5PzogKCkgPT4gdm9pZCkge1xuICAgIHN1cGVyKCdMb29tU2NlbmUnKTtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9uUmVhZHk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGluZW5fbG9vbScsICdhc3NldHMvYmFja2dyb3VuZHMvbGluZW5fbG9vbS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Nvcm5lcl9maWxpZ3JlZScsICdhc3NldHMvc3ByaXRlcy9jb3JuZXJfZmlsaWdyZWUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsb29tX3NodXR0bGUnLCAnYXNzZXRzL3Nwcml0ZXMvbG9vbV9zaHV0dGxlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGFuZ2xlX2tub3QnLCAnYXNzZXRzL3Nwcml0ZXMvdGFuZ2xlX2tub3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2b2x0YV9zZWFsJywgJ2Fzc2V0cy9zcHJpdGVzL3ZvbHRhX3NlYWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnb2xkZW5fYm9va19jb3ZlcicsICdhc3NldHMvc3ByaXRlcy9nb2xkZW5fYm9va19jb3Zlci5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMucHVsc2VXYXZlcyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5zaHV0dGxlUXVldWUgPSBbXTtcbiAgICB0aGlzLmFjdGl2ZVNodXR0bGUgPSBudWxsO1xuICAgIHRoaXMuY29ybmVycyA9IFtdO1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgdGhpcy5saW5lblRpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHcsIGgsICdsaW5lbl9sb29tJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDApO1xuICAgIHRoaXMudGhyZWFkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmZyYW1lR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIDQgaWxsdW1pbmF0ZWQgZ29sZC1sZWFmIGNvcm5lciBmbG91cmlzaGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdjb3JuZXJfZmlsaWdyZWUnKS5zZXRPcmlnaW4oMCwgMCkuc2V0RGVwdGgoNSkuc2V0QWxwaGEoMC45KTtcbiAgICAgIHRoaXMuY29ybmVycy5wdXNoKGltZyk7XG4gICAgfVxuXG4gICAgLy8gQ2FydmVkIHdhbG51dCB3ZWF2aW5nIHNodXR0bGUgKGhpZGRlbiB1bnRpbCB3ZWF2aW5nIHN3ZWVwKVxuICAgIHRoaXMuc2h1dHRsZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoLTIwMCwgLTIwMCwgJ2xvb21fc2h1dHRsZScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDcpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBTZWVkIHdhcm0gZmxvYXRpbmcgZ2lsZGVkIGR1c3QgbW90ZXNcbiAgICB0aGlzLmFtYmllbnRNb3RlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjg7IGkrKykge1xuICAgICAgdGhpcy5hbWJpZW50TW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB3LFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogaCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0LFxuICAgICAgICB2eTogLTUgLSBNYXRoLnJhbmRvbSgpICogMTAsXG4gICAgICAgIHNpemU6IDEuNSArIE1hdGgucmFuZG9tKCkgKiAyLjQsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dEZyYW1lKHcsIGgpO1xuXG4gICAgY29uc3QgaGFuZGxlUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dEZyYW1lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgaGFuZGxlUmVzaXplKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBoYW5kbGVSZXNpemUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRGcmFtZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5saW5lblRpbGUpIHJldHVybjtcbiAgICB0aGlzLmxpbmVuVGlsZS5zZXRTaXplKHcsIGgpO1xuXG4gICAgY29uc3QgZnJhbWVUaGljayA9IE1hdGgubWF4KDEwLCBNYXRoLm1pbigyMCwgTWF0aC5yb3VuZChNYXRoLm1pbih3LCBoKSAqIDAuMDI0KSkpO1xuICAgIGNvbnN0IGNvcm5lclNpemUgPSBNYXRoLm1heCg0NiwgTWF0aC5taW4oOTIsIE1hdGgucm91bmQoTWF0aC5taW4odywgaCkgKiAwLjEzKSkpO1xuICAgIGNvbnN0IHNjYWxlID0gY29ybmVyU2l6ZSAvIDI1NjtcblxuICAgIC8vIFRvcC1sZWZ0XG4gICAgdGhpcy5jb3JuZXJzWzBdLnNldFBvc2l0aW9uKGZyYW1lVGhpY2sgLSAyLCBmcmFtZVRoaWNrIC0gMikuc2V0U2NhbGUoc2NhbGUsIHNjYWxlKS5zZXRGbGlwKGZhbHNlLCBmYWxzZSk7XG4gICAgLy8gVG9wLXJpZ2h0XG4gICAgdGhpcy5jb3JuZXJzWzFdXG4gICAgICAuc2V0UG9zaXRpb24odyAtIGZyYW1lVGhpY2sgKyAyLCBmcmFtZVRoaWNrIC0gMilcbiAgICAgIC5zZXRTY2FsZShzY2FsZSwgc2NhbGUpXG4gICAgICAuc2V0RmxpcCh0cnVlLCBmYWxzZSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMCk7XG4gICAgLy8gQm90dG9tLWxlZnRcbiAgICB0aGlzLmNvcm5lcnNbMl1cbiAgICAgIC5zZXRQb3NpdGlvbihmcmFtZVRoaWNrIC0gMiwgaCAtIGZyYW1lVGhpY2sgKyAyKVxuICAgICAgLnNldFNjYWxlKHNjYWxlLCBzY2FsZSlcbiAgICAgIC5zZXRGbGlwKGZhbHNlLCB0cnVlKVxuICAgICAgLnNldE9yaWdpbigwLCAxKTtcbiAgICAvLyBCb3R0b20tcmlnaHRcbiAgICB0aGlzLmNvcm5lcnNbM11cbiAgICAgIC5zZXRQb3NpdGlvbih3IC0gZnJhbWVUaGljayArIDIsIGggLSBmcmFtZVRoaWNrICsgMilcbiAgICAgIC5zZXRTY2FsZShzY2FsZSwgc2NhbGUpXG4gICAgICAuc2V0RmxpcCh0cnVlLCB0cnVlKVxuICAgICAgLnNldE9yaWdpbigxLCAxKTtcblxuICAgIGNvbnN0IHNodXR0bGVTY2FsZSA9IE1hdGgubWF4KDAuMjQsIE1hdGgubWluKDAuNDIsIE1hdGgubWluKHcsIGgpIC8gMTYwMCkpO1xuICAgIHRoaXMuc2h1dHRsZS5zZXRTY2FsZShzaHV0dGxlU2NhbGUpO1xuICB9XG5cbiAgc2V0TGluZVJlY3RzKHJlY3RzOiBMaW5lVmlzdWFsUmVjdFtdKTogdm9pZCB7XG4gICAgdGhpcy5saW5lUmVjdHMgPSByZWN0cztcbiAgfVxuXG4gIHNldElsbHVtaW5hdGVkQ291bnQoY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaWxsdW1pbmF0ZWRDb3VudCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDQsIGNvdW50KSk7XG4gIH1cblxuICB0cmlnZ2VyQmVhdFB1bHNlKGxpbmVJbmRleDogbnVtYmVyLCBzY3JlZW5YOiBudW1iZXIsIHNjcmVlblk6IG51bWJlciwgcmh5bWU6IFJoeW1lTGV0dGVyIHwgbnVsbCk6IHZvaWQge1xuICAgIGNvbnN0IGxpbmUgPSB0aGlzLmxpbmVSZWN0cy5maW5kKChyKSA9PiByLmxpbmVJbmRleCA9PT0gbGluZUluZGV4KTtcbiAgICBjb25zdCBwYWxldHRlID0gcmh5bWUgPyBSSFlNRV9DT0xPUlNbcmh5bWVdIDogeyBoZXg6IDB4ZDlhNDQxLCBnbG93OiAweGZmZTQ4ZiB9O1xuICAgIHRoaXMucHVsc2VXYXZlcy5wdXNoKHtcbiAgICAgIGxpbmVJbmRleCxcbiAgICAgIHg6IHNjcmVlblgsXG4gICAgICB5OiBzY3JlZW5ZLFxuICAgICAgbGVmdFg6IGxpbmUgPyBsaW5lLnggOiBNYXRoLm1heCg0MCwgc2NyZWVuWCAtIDI0MCksXG4gICAgICByaWdodFg6IGxpbmUgPyBsaW5lLnggKyBsaW5lLndpZHRoIDogTWF0aC5taW4odGhpcy5zY2FsZS53aWR0aCAtIDQwLCBzY3JlZW5YICsgMjQwKSxcbiAgICAgIGNvbG9yOiBwYWxldHRlLmhleCxcbiAgICAgIGdsb3c6IHBhbGV0dGUuZ2xvdyxcbiAgICAgIGFnZTogMCxcbiAgICAgIG1heEFnZTogMC43MixcbiAgICB9KTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKHNjcmVlblgsIHNjcmVlblksIDEwLCBwYWxldHRlLmdsb3csIDkwKTtcbiAgfVxuXG4gIHRyaWdnZXJSaHltZVdlYXZlKGxpbmVJbmRleDogbnVtYmVyLCByaHltZTogUmh5bWVMZXR0ZXIpOiB2b2lkIHtcbiAgICBjb25zdCBsaW5lID0gdGhpcy5saW5lUmVjdHMuZmluZCgocikgPT4gci5saW5lSW5kZXggPT09IGxpbmVJbmRleCk7XG4gICAgaWYgKCFsaW5lKSByZXR1cm47XG4gICAgY29uc3QgcGFsZXR0ZSA9IFJIWU1FX0NPTE9SU1tyaHltZV07XG4gICAgdGhpcy5zaHV0dGxlUXVldWUucHVzaCh7XG4gICAgICB5OiBsaW5lLnkgKyBsaW5lLmhlaWdodCAqIDAuNSxcbiAgICAgIHN0YXJ0WDogbGluZS54IC0gMjQsXG4gICAgICBlbmRYOiBsaW5lLnggKyBsaW5lLndpZHRoICsgMjQsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjQ1LFxuICAgICAgY29sb3I6IHBhbGV0dGUuZ2xvdyxcbiAgICB9KTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKGxpbmUueCArIGxpbmUud2lkdGggLSAyOCwgbGluZS55ICsgbGluZS5oZWlnaHQgKiAwLjUsIDE2LCBwYWxldHRlLmdsb3csIDEzMCk7XG4gIH1cblxuICB0cmlnZ2VyS25vdFVudGllKHNjcmVlblg6IG51bWJlciwgc2NyZWVuWTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhzY3JlZW5YLCBzY3JlZW5ZLCAxOCwgMHhmN2Q2NzQsIDE0NSk7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhzY3JlZW5YLCBzY3JlZW5ZLCA4LCAweGM5M2YzMiwgMTEwKTtcbiAgfVxuXG4gIHRyaWdnZXJWb2x0YVNlYWwoc2NyZWVuWDogbnVtYmVyLCBzY3JlZW5ZOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNwYXduU3BhcmtzKHNjcmVlblgsIHNjcmVlblksIDI2LCAweGZmZTU4YywgMTc1KTtcbiAgICB0aGlzLnB1bHNlV2F2ZXMucHVzaCh7XG4gICAgICBsaW5lSW5kZXg6IC0xLFxuICAgICAgeDogc2NyZWVuWCxcbiAgICAgIHk6IHNjcmVlblksXG4gICAgICBsZWZ0WDogc2NyZWVuWCAtIDE4MCxcbiAgICAgIHJpZ2h0WDogc2NyZWVuWCArIDE4MCxcbiAgICAgIGNvbG9yOiAweGQ5YTQ0MSxcbiAgICAgIGdsb3c6IDB4ZmZmMGE4LFxuICAgICAgYWdlOiAwLFxuICAgICAgbWF4QWdlOiAwLjksXG4gICAgfSk7XG4gIH1cblxuICB0cmlnZ2VyU3RpdGNoQnVyc3QoY29tcGxldGVkQ291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaWxsdW1pbmF0ZWRDb3VudCA9IE1hdGgubWF4KHRoaXMuaWxsdW1pbmF0ZWRDb3VudCwgTWF0aC5taW4oNCwgY29tcGxldGVkQ291bnQpKTtcbiAgICB0aGlzLmJvcmRlckZsYXNoQWdlID0gMDtcblxuICAgIC8vIFF1ZXVlIHNodXR0bGUgc3dlZXBzIGFjcm9zcyBldmVyeSBsaW5lICsgYnVyc3QgZ29sZGVuIHNwYXJrc1xuICAgIGZvciAoY29uc3QgbGluZSBvZiB0aGlzLmxpbmVSZWN0cykge1xuICAgICAgY29uc3QgcGFsZXR0ZSA9IGxpbmUucmh5bWUgPyBSSFlNRV9DT0xPUlNbbGluZS5yaHltZV0gOiB7IGdsb3c6IDB4ZjdkNjc0IH07XG4gICAgICB0aGlzLnNodXR0bGVRdWV1ZS5wdXNoKHtcbiAgICAgICAgeTogbGluZS55ICsgbGluZS5oZWlnaHQgKiAwLjUsXG4gICAgICAgIHN0YXJ0WDogbGluZS54IC0gMzAsXG4gICAgICAgIGVuZFg6IGxpbmUueCArIGxpbmUud2lkdGggKyAzMCxcbiAgICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAwLjM0LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZS5nbG93LFxuICAgICAgfSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgICBjb25zdCBzeCA9IGxpbmUueCArIChsaW5lLndpZHRoICogKGkgKyAwLjUpKSAvIDQ7XG4gICAgICAgIHRoaXMuc3Bhd25TcGFya3Moc3gsIGxpbmUueSArIGxpbmUuaGVpZ2h0ICogMC41LCAxMCwgcGFsZXR0ZS5nbG93LCAxNjApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFsc28gYnVyc3Qgc3BhcmtzIGFsb25nIHRoZSBuZXdseSBpbGx1bWluYXRlZCBib3JkZXJcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChpIC8gMzYpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBieCA9IHcgKiAwLjUgKyBNYXRoLmNvcyhhbmdsZSkgKiAodyAqIDAuNDIpO1xuICAgICAgY29uc3QgYnkgPSBoICogMC41ICsgTWF0aC5zaW4oYW5nbGUpICogKGggKiAwLjQyKTtcbiAgICAgIHRoaXMuc3Bhd25TcGFya3MoYngsIGJ5LCAyLCAweGZmZTQ4ZiwgMTIwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb3VudDogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBzcGVlZDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IG1hZyA9ICgwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuNzUpICogc3BlZWQ7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIG1hZyxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIG1hZyAtIDE1LFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDMuMixcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBhZ2U6IDAsXG4gICAgICAgIG1heEFnZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgc3RlcFNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDAuMSwgc2Vjb25kcykpO1xuICAgIHRoaXMuYWR2YW5jZVNpbXVsYXRpb24oZHQpO1xuICAgIHRoaXMucmVuZGVyVmlzdWFscygpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5hZHZhbmNlU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5yZW5kZXJWaXN1YWxzKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG4gICAgaWYgKHRoaXMuYm9yZGVyRmxhc2hBZ2UgPCAyLjApIHtcbiAgICAgIHRoaXMuYm9yZGVyRmxhc2hBZ2UgKz0gZHQ7XG4gICAgfVxuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQW1iaWVudCBnb2xkZW4gbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5hbWJpZW50TW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogZHQ7XG4gICAgICBtLnkgKz0gbS52eSAqIGR0O1xuICAgICAgaWYgKG0ueSA8IC0xMCkge1xuICAgICAgICBtLnkgPSBoICsgMTA7XG4gICAgICAgIG0ueCA9IE1hdGgucmFuZG9tKCkgKiB3O1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0xMCkgbS54ID0gdyArIDEwO1xuICAgICAgaWYgKG0ueCA+IHcgKyAxMCkgbS54ID0gLTEwO1xuICAgIH1cblxuICAgIC8vIFB1bHNlIHdhdmVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucHVsc2VXYXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucHVsc2VXYXZlc1tpXTtcbiAgICAgIHAuYWdlICs9IGR0O1xuICAgICAgaWYgKHAuYWdlID49IHAubWF4QWdlKSB7XG4gICAgICAgIHRoaXMucHVsc2VXYXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3BhcmtzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzLmFnZSArPSBkdDtcbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eCAqPSAwLjk0O1xuICAgICAgcy52eSA9IHMudnkgKiAwLjk0ICsgNDUgKiBkdDtcbiAgICAgIHMuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcy5hZ2UgLyBzLm1heEFnZSk7XG4gICAgICBpZiAocy5hZ2UgPj0gcy5tYXhBZ2UpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNodXR0bGUgZ2xpZGUgcXVldWVcbiAgICBpZiAoIXRoaXMuYWN0aXZlU2h1dHRsZSAmJiB0aGlzLnNodXR0bGVRdWV1ZS5sZW5ndGggPiAwKSB7XG4gICAgICB0aGlzLmFjdGl2ZVNodXR0bGUgPSB0aGlzLnNodXR0bGVRdWV1ZS5zaGlmdCgpID8/IG51bGw7XG4gICAgfVxuICAgIGlmICh0aGlzLmFjdGl2ZVNodXR0bGUpIHtcbiAgICAgIHRoaXMuYWN0aXZlU2h1dHRsZS5wcm9ncmVzcyArPSBkdCAvIHRoaXMuYWN0aXZlU2h1dHRsZS5kdXJhdGlvbjtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCB0aGlzLmFjdGl2ZVNodXR0bGUucHJvZ3Jlc3MpO1xuICAgICAgY29uc3QgZWFzZWQgPSB0IDwgMC41ID8gMiAqIHQgKiB0IDogMSAtIE1hdGgucG93KC0yICogdCArIDIsIDIpIC8gMjtcbiAgICAgIGNvbnN0IHN4ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuYWN0aXZlU2h1dHRsZS5zdGFydFgsIHRoaXMuYWN0aXZlU2h1dHRsZS5lbmRYLCBlYXNlZCk7XG4gICAgICB0aGlzLnNodXR0bGUuc2V0VmlzaWJsZSh0cnVlKS5zZXRQb3NpdGlvbihzeCwgdGhpcy5hY3RpdmVTaHV0dGxlLnkpO1xuXG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuNjUpIHtcbiAgICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgICAgeDogc3ggLSAxNixcbiAgICAgICAgICB5OiB0aGlzLmFjdGl2ZVNodXR0bGUueSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYsXG4gICAgICAgICAgdng6IC0yNSAtIE1hdGgucmFuZG9tKCkgKiAyNSxcbiAgICAgICAgICB2eTogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjAsXG4gICAgICAgICAgc2l6ZTogMi4yLFxuICAgICAgICAgIGNvbG9yOiB0aGlzLmFjdGl2ZVNodXR0bGUuY29sb3IsXG4gICAgICAgICAgYWxwaGE6IDAuOSxcbiAgICAgICAgICBhZ2U6IDAsXG4gICAgICAgICAgbWF4QWdlOiAwLjM1LFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuYWN0aXZlU2h1dHRsZS5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlU2h1dHRsZSA9IG51bGw7XG4gICAgICAgIGlmICh0aGlzLnNodXR0bGVRdWV1ZS5sZW5ndGggPT09IDApIHtcbiAgICAgICAgICB0aGlzLnNodXR0bGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZpc3VhbHMoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgdGhpcy50aHJlYWRHZnguY2xlYXIoKTtcbiAgICB0aGlzLmZyYW1lR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuXG4gICAgLy8gMS4gU3VidGxlIHZlcnRpY2FsIHdhcnAgdGhyZWFkcyBzcGFubmluZyB0aGUgbGluZW4gdGFwZXN0cnlcbiAgICBjb25zdCB3YXJwU3BhY2luZyA9IDM4O1xuICAgIGZvciAobGV0IHggPSB3YXJwU3BhY2luZzsgeCA8IHc7IHggKz0gd2FycFNwYWNpbmcpIHtcbiAgICAgIGNvbnN0IHNoaW1tZXIgPSAwLjA1ICsgMC4wMyAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNCArIHggKiAwLjAyKTtcbiAgICAgIHRoaXMudGhyZWFkR2Z4LmxpbmVTdHlsZSgxLCAweGE4N2MzYiwgc2hpbW1lcik7XG4gICAgICB0aGlzLnRocmVhZEdmeC5saW5lQmV0d2Vlbih4LCAxOCwgeCwgaCAtIDE4KTtcbiAgICB9XG5cbiAgICAvLyAyLiBIb3Jpem9udGFsIGdsb3dpbmcgd2VmdCB0aHJlYWRzIHN5bmNlZCB0byBlYWNoIHBvZW0gbGluZVxuICAgIGZvciAoY29uc3QgbGluZSBvZiB0aGlzLmxpbmVSZWN0cykge1xuICAgICAgY29uc3QgY3kgPSBsaW5lLnkgKyBsaW5lLmhlaWdodCAqIDAuNTtcbiAgICAgIGNvbnN0IGxlZnQgPSBNYXRoLm1heCgxNiwgbGluZS54IC0gMTQpO1xuICAgICAgY29uc3QgcmlnaHQgPSBNYXRoLm1pbih3IC0gMTYsIGxpbmUueCArIGxpbmUud2lkdGggKyAxNCk7XG5cbiAgICAgIGlmIChsaW5lLnJoeW1lKSB7XG4gICAgICAgIGNvbnN0IHBhbCA9IFJIWU1FX0NPTE9SU1tsaW5lLnJoeW1lXTtcbiAgICAgICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMCArIGxpbmUubGluZUluZGV4ICogMC45KTtcbiAgICAgICAgLy8gT3V0ZXIgc29mdCBnbG93IHJpYmJvblxuICAgICAgICB0aGlzLnRocmVhZEdmeC5saW5lU3R5bGUoMTIsIHBhbC5nbG93LCAwLjE2ICogcHVsc2UpO1xuICAgICAgICB0aGlzLnRocmVhZEdmeC5saW5lQmV0d2VlbihsZWZ0LCBjeSwgcmlnaHQsIGN5KTtcbiAgICAgICAgLy8gQ29yZSBjb2xvcmVkIHNpbGsgdGhyZWFkXG4gICAgICAgIHRoaXMudGhyZWFkR2Z4LmxpbmVTdHlsZSgzLjUsIHBhbC5oZXgsIDAuNzgpO1xuICAgICAgICB0aGlzLnRocmVhZEdmeC5saW5lQmV0d2VlbihsZWZ0LCBjeSwgcmlnaHQsIGN5KTtcbiAgICAgICAgLy8gQnJpZ2h0IGdvbGQgaW5uZXIgZmlsYW1lbnRcbiAgICAgICAgdGhpcy50aHJlYWRHZngubGluZVN0eWxlKDEuMiwgMHhmZmYyYzIsIDAuNTUgKiBwdWxzZSk7XG4gICAgICAgIHRoaXMudGhyZWFkR2Z4LmxpbmVCZXR3ZWVuKGxlZnQsIGN5IC0gMSwgcmlnaHQsIGN5IC0gMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBVbndvdmVuIGd1aWRlIHRocmVhZFxuICAgICAgICB0aGlzLnRocmVhZEdmeC5saW5lU3R5bGUoMS41LCAweDhjNjk0MiwgMC4yNCk7XG4gICAgICAgIHRoaXMudGhyZWFkR2Z4LmxpbmVCZXR3ZWVuKGxlZnQsIGN5LCByaWdodCwgY3kpO1xuICAgICAgfVxuXG4gICAgICBpZiAobGluZS52b2x0YUZvdW5kKSB7XG4gICAgICAgIGNvbnN0IGdQdWxzZSA9IDAuNSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0LjApO1xuICAgICAgICB0aGlzLnRocmVhZEdmeC5saW5lU3R5bGUoMiwgMHhmN2Q2NzQsIDAuNTUgKiBnUHVsc2UpO1xuICAgICAgICB0aGlzLnRocmVhZEdmeC5zdHJva2VSb3VuZGVkUmVjdChsaW5lLnggLSAzLCBsaW5lLnkgLSAzLCBsaW5lLndpZHRoICsgNiwgbGluZS5oZWlnaHQgKyA2LCAxMyk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gQ2FydmVkIHdhbG51dCB3b29kZW4gbG9vbSBmcmFtZSAmIElsbHVtaW5hdGVkIERlY29yYXRpdmUgQm9yZGVyICg0IHNlZ21lbnRzKVxuICAgIGNvbnN0IGZyYW1lVGhpY2sgPSBNYXRoLm1heCgxMCwgTWF0aC5taW4oMTgsIE1hdGgucm91bmQoTWF0aC5taW4odywgaCkgKiAwLjAyMikpKTtcbiAgICB0aGlzLmZyYW1lR2Z4LmZpbGxTdHlsZSgweDNhMjExMiwgMSk7XG4gICAgdGhpcy5mcmFtZUdmeC5maWxsUmVjdCgwLCAwLCB3LCBmcmFtZVRoaWNrKTtcbiAgICB0aGlzLmZyYW1lR2Z4LmZpbGxSZWN0KDAsIGggLSBmcmFtZVRoaWNrLCB3LCBmcmFtZVRoaWNrKTtcbiAgICB0aGlzLmZyYW1lR2Z4LmZpbGxSZWN0KDAsIDAsIGZyYW1lVGhpY2ssIGgpO1xuICAgIHRoaXMuZnJhbWVHZnguZmlsbFJlY3QodyAtIGZyYW1lVGhpY2ssIDAsIGZyYW1lVGhpY2ssIGgpO1xuXG4gICAgLy8gSW5uZXIgYmV2ZWwgZ29sZCB0cmltXG4gICAgdGhpcy5mcmFtZUdmeC5saW5lU3R5bGUoMiwgMHg4YTViMjYsIDAuODUpO1xuICAgIHRoaXMuZnJhbWVHZnguc3Ryb2tlUmVjdChmcmFtZVRoaWNrLCBmcmFtZVRoaWNrLCB3IC0gZnJhbWVUaGljayAqIDIsIGggLSBmcmFtZVRoaWNrICogMik7XG5cbiAgICAvLyA0IElsbHVtaW5hdGVkIEJvcmRlciBTZWdtZW50czogVG9wICgxKSwgUmlnaHQgKDIpLCBCb3R0b20gKDMpLCBMZWZ0ICg0KVxuICAgIGNvbnN0IGluc2V0ID0gZnJhbWVUaGljayAqIDAuNTtcbiAgICBjb25zdCBmbGFzaEJvb3N0ID0gdGhpcy5ib3JkZXJGbGFzaEFnZSA8IDEuNCA/IE1hdGguc2luKCgxIC0gdGhpcy5ib3JkZXJGbGFzaEFnZSAvIDEuNCkgKiBNYXRoLlBJKSAqIDAuNSA6IDA7XG4gICAgY29uc3Qgc2VnbWVudHM6IEFycmF5PHsgeDE6IG51bWJlcjsgeTE6IG51bWJlcjsgeDI6IG51bWJlcjsgeTI6IG51bWJlcjsgbGl0OiBib29sZWFuOyBjb2xvcjogbnVtYmVyIH0+ID0gW1xuICAgICAgeyB4MTogZnJhbWVUaGljayArIDI4LCB5MTogaW5zZXQsIHgyOiB3IC0gZnJhbWVUaGljayAtIDI4LCB5MjogaW5zZXQsIGxpdDogdGhpcy5pbGx1bWluYXRlZENvdW50ID49IDEsIGNvbG9yOiAweGY3Yzk2NiB9LFxuICAgICAgeyB4MTogdyAtIGluc2V0LCB5MTogZnJhbWVUaGljayArIDI4LCB4MjogdyAtIGluc2V0LCB5MjogaCAtIGZyYW1lVGhpY2sgLSAyOCwgbGl0OiB0aGlzLmlsbHVtaW5hdGVkQ291bnQgPj0gMiwgY29sb3I6IDB4NzRlNWU4IH0sXG4gICAgICB7IHgxOiB3IC0gZnJhbWVUaGljayAtIDI4LCB5MTogaCAtIGluc2V0LCB4MjogZnJhbWVUaGljayArIDI4LCB5MjogaCAtIGluc2V0LCBsaXQ6IHRoaXMuaWxsdW1pbmF0ZWRDb3VudCA+PSAzLCBjb2xvcjogMHhlNGE4ZmYgfSxcbiAgICAgIHsgeDE6IGluc2V0LCB5MTogaCAtIGZyYW1lVGhpY2sgLSAyOCwgeDI6IGluc2V0LCB5MjogZnJhbWVUaGljayArIDI4LCBsaXQ6IHRoaXMuaWxsdW1pbmF0ZWRDb3VudCA+PSA0LCBjb2xvcjogMHg4M2U4YjAgfSxcbiAgICBdO1xuXG4gICAgc2VnbWVudHMuZm9yRWFjaCgoc2VnLCBpZHgpID0+IHtcbiAgICAgIGlmIChzZWcubGl0KSB7XG4gICAgICAgIGNvbnN0IGdsb3dBbHBoYSA9IE1hdGgubWluKDEsIDAuNTIgKyAwLjI1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy4yICsgaWR4KSArIGZsYXNoQm9vc3QpO1xuICAgICAgICB0aGlzLmZyYW1lR2Z4LmxpbmVTdHlsZSg4LCAweGY3ZDY3NCwgZ2xvd0FscGhhICogMC4zNSk7XG4gICAgICAgIHRoaXMuZnJhbWVHZngubGluZUJldHdlZW4oc2VnLngxLCBzZWcueTEsIHNlZy54Miwgc2VnLnkyKTtcbiAgICAgICAgdGhpcy5mcmFtZUdmeC5saW5lU3R5bGUoMywgMHhmZmYwYjMsIDAuOTIpO1xuICAgICAgICB0aGlzLmZyYW1lR2Z4LmxpbmVCZXR3ZWVuKHNlZy54MSwgc2VnLnkxLCBzZWcueDIsIHNlZy55Mik7XG5cbiAgICAgICAgLy8gR2xvd2luZyBqZXdlbCBiZWFkcyBhbG9uZyB0aGUgaWxsdW1pbmF0ZWQgYm9yZGVyXG4gICAgICAgIGNvbnN0IHN0ZXBzID0gNztcbiAgICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPD0gc3RlcHM7IHMrKykge1xuICAgICAgICAgIGNvbnN0IHQgPSBzIC8gc3RlcHM7XG4gICAgICAgICAgY29uc3QgYnggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc2VnLngxLCBzZWcueDIsIHQpO1xuICAgICAgICAgIGNvbnN0IGJ5ID0gUGhhc2VyLk1hdGguTGluZWFyKHNlZy55MSwgc2VnLnkyLCB0KTtcbiAgICAgICAgICB0aGlzLmZyYW1lR2Z4LmZpbGxTdHlsZShzICUgMiA9PT0gMCA/IDB4ZmZlNDhmIDogc2VnLmNvbG9yLCAwLjk1KTtcbiAgICAgICAgICB0aGlzLmZyYW1lR2Z4LmZpbGxDaXJjbGUoYngsIGJ5LCBzICUgMiA9PT0gMCA/IDMuMiA6IDIuNSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZnJhbWVHZngubGluZVN0eWxlKDEuNSwgMHg3MDRhMjYsIDAuNDUpO1xuICAgICAgICB0aGlzLmZyYW1lR2Z4LmxpbmVCZXR3ZWVuKHNlZy54MSwgc2VnLnkxLCBzZWcueDIsIHNlZy55Mik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyA0LiBSaHl0aG1pYyBCZWF0IFB1bHNlIFdhdmVzICsgU3BhcmtzICsgQW1iaWVudCBNb3Rlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnB1bHNlV2F2ZXMpIHtcbiAgICAgIGNvbnN0IHQgPSBwLmFnZSAvIHAubWF4QWdlO1xuICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIHQpICogMC44NTtcbiAgICAgIGNvbnN0IHJhZGl1cyA9IDE0ICsgdCAqIDUyO1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMyAqICgxIC0gdCkgKyAxLCBwLmdsb3csIGFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCByYWRpdXMpO1xuXG4gICAgICAvLyBUcmF2ZWxpbmcgaG9yaXpvbnRhbCBiZWF0IHdhdmUgYWxvbmcgdGhlIGxpbmUgdGhyZWFkXG4gICAgICBjb25zdCBzcHJlYWQgPSB0ICogTWF0aC5tYXgocC54IC0gcC5sZWZ0WCwgcC5yaWdodFggLSBwLngpO1xuICAgICAgY29uc3QgbHggPSBNYXRoLm1heChwLmxlZnRYLCBwLnggLSBzcHJlYWQpO1xuICAgICAgY29uc3QgcnggPSBNYXRoLm1pbihwLnJpZ2h0WCwgcC54ICsgc3ByZWFkKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDYgKiAoMSAtIHQpICsgMS41LCBwLmdsb3csIGFscGhhICogMC44KTtcbiAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4obHgsIHAueSwgcngsIHAueSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGZmZjdkNiwgYWxwaGEpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKGx4LCBwLnksIDQuNSAqICgxIC0gdCkgKyAxLjUpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHJ4LCBwLnksIDQuNSAqICgxIC0gdCkgKyAxLjUpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUocy5jb2xvciwgcy5hbHBoYSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocy54LCBzLnksIHMuc2l6ZSAqICgwLjQgKyAwLjYgKiBzLmFscGhhKSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuYW1iaWVudE1vdGVzKSB7XG4gICAgICBjb25zdCBhID0gMC4xNiArIDAuMTYgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjAgKyBtLnBoYXNlKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZjdkNjc0LCBhKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShtLngsIG0ueSwgbS5zaXplKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBQb2VtU3BlYywgUmh5bWVMZXR0ZXIgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFJIWU1FX0NPTE9SUzogUmVjb3JkPFJoeW1lTGV0dGVyLCB7IGhleDogbnVtYmVyOyBjc3M6IHN0cmluZzsgZ2xvdzogbnVtYmVyOyBuYW1lOiBzdHJpbmcgfT4gPSB7XG4gIEE6IHsgaGV4OiAweGQ5NGIzZCwgY3NzOiAnI2M5M2YzMicsIGdsb3c6IDB4ZjdiOTU1LCBuYW1lOiAnQ3JpbXNvbiBHb2xkJyB9LFxuICBCOiB7IGhleDogMHgyNjkyOTYsIGNzczogJyMyMTdiN2UnLCBnbG93OiAweDc0ZTVlOCwgbmFtZTogJ1RlYWwgU2FwcGhpcmUnIH0sXG4gIEM6IHsgaGV4OiAweDhlNGNiNSwgY3NzOiAnIzdjM2Y5ZScsIGdsb3c6IDB4ZDg5ZWZmLCBuYW1lOiAnUm95YWwgUGx1bScgfSxcbiAgRDogeyBoZXg6IDB4MzU5MTVmLCBjc3M6ICcjMmU3ZDUyJywgZ2xvdzogMHg4M2U4YjAsIG5hbWU6ICdGb3Jlc3QgRW1lcmFsZCcgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBBTlRIT0xPR1lfUE9FTVM6IFBvZW1TcGVjW10gPSBbXG4gIHtcbiAgICBpZDogJ2hhaWt1JyxcbiAgICBpbmRleDogMCxcbiAgICBmb3JtOiAnSGFpa3UnLFxuICAgIHRpdGxlOiAnTGFudGVybiBvbiB0aGUgUG9uZCcsXG4gICAgbWV0ZXJMYWJlbDogJzUtNy01IFN5bGxhYmxlcycsXG4gICAgcmh5bWVTY2hlbWVMYWJlbDogJ0EtQi1DIChVbnJoeW1lZCknLFxuICAgIGF2YWlsYWJsZUxldHRlcnM6IFsnQScsICdCJywgJ0MnXSxcbiAgICB2b2x0YUhpbnQ6ICdMb29rIGZvciB0aGUgbGluZSB3aGVyZSB0aGUgd2FybSBzY2VuZSBzdWRkZW5seSBzaGlmdHMgdG8gd2ludGVyIGNoaWxsLicsXG4gICAgbWVhbmluZ0luc2lnaHQ6XG4gICAgICAnSGFpa3UgdXNlcyBhIDUtNy01IHN5bGxhYmxlIGZyYW1lIHdpdGggdW5yaHltZWQgZW5kcyAoQS1CLUMpIHRvIHNoYXJwZW4gYSBzaW5nbGUgdml2aWQgaW1hZ2VcdTIwMTR0aGVuIExpbmUgMyBkZWxpdmVycyBhIHNlYXNvbmFsIHR1cm4gKGtpcmVqaSkgZnJvbSB3YXJtIGxhbnRlcm4gZ2xvdyB0byBzdWRkZW4gZnJvc3QuJyxcbiAgICBsaW5lczogW1xuICAgICAge1xuICAgICAgICByaHltZTogJ0EnLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdHb2xkJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdlbicsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdsYW4nLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3Rlcm4nLCBzdHJlc3NlZDogZmFsc2UsIGpvaW5QcmV2OiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnZ2xvd3MnLCBzdHJlc3NlZDogdHJ1ZSwgaXNFbmRXb3JkOiB0cnVlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICByaHltZTogJ0InLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdyaXAnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3BsZXMnLCBzdHJlc3NlZDogZmFsc2UsIGpvaW5QcmV2OiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnZHJpZnQnLCBzdHJlc3NlZDogdHJ1ZSwgaGFzS25vdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2EnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdjcm9zcycsIHN0cmVzc2VkOiB0cnVlLCBqb2luUHJldjogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RoZScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3BvbmQnLCBzdHJlc3NlZDogdHJ1ZSwgaXNFbmRXb3JkOiB0cnVlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICByaHltZTogJ0MnLFxuICAgICAgICBpc1ZvbHRhOiB0cnVlLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdzdWQnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2RlbicsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdmcm9zdCcsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndGFrZXMnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdob2xkJywgc3RyZXNzZWQ6IHRydWUsIGlzRW5kV29yZDogdHJ1ZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsaW1lcmljaycsXG4gICAgaW5kZXg6IDEsXG4gICAgZm9ybTogJ0xpbWVyaWNrJyxcbiAgICB0aXRsZTogJ1RoZSBXZWF2ZXIgb2YgTG9vbXMnLFxuICAgIG1ldGVyTGFiZWw6ICdCb3VuY3kgMy0zLTItMi0zIEJlYXRzJyxcbiAgICByaHltZVNjaGVtZUxhYmVsOiAnQS1BLUItQi1BJyxcbiAgICBhdmFpbGFibGVMZXR0ZXJzOiBbJ0EnLCAnQiddLFxuICAgIHZvbHRhSGludDogJ0xvb2sgZm9yIHRoZSBmaW5hbCBsaW5lIHRoYXQgc25hcHMgYmFjayB0byB0aGUgQSByaHltZSBmb3IgYSBwbGF5ZnVsIHR3aXN0LicsXG4gICAgbWVhbmluZ0luc2lnaHQ6XG4gICAgICAnTGltZXJpY2tzIHBhaXIgYW4gQS1BLUItQi1BIHJoeW1lIHNjaGVtZSB3aXRoIGJvdW5jeSB0cmlwbGUtdGltZSBiZWF0czsgdGhlIHR3byBzaG9ydCBCIGxpbmVzIGJ1aWxkIGNvbWljIHN1c3BlbnNlIGJlZm9yZSBMaW5lIDUgc25hcHMgYmFjayB0byBBIHdpdGggdGhlIHB1bmNobGluZS4nLFxuICAgIGxpbmVzOiBbXG4gICAgICB7XG4gICAgICAgIHJoeW1lOiAnQScsXG4gICAgICAgIHN5bGxhYmxlczogW1xuICAgICAgICAgIHsgdGV4dDogJ0EnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICd3ZWF2Jywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdlcicsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICd3aG8nLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICd3b3JrZWQnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2luJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndGhlJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnbmlnaHQnLCBzdHJlc3NlZDogdHJ1ZSwgaXNFbmRXb3JkOiB0cnVlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICByaHltZTogJ0EnLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdzcHVuJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAncmliJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdib25zJywgc3RyZXNzZWQ6IGZhbHNlLCBqb2luUHJldjogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ29mJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnc2lsJywgc3RyZXNzZWQ6IHRydWUsIGhhc0tub3Q6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICd2ZXInLCBzdHJlc3NlZDogZmFsc2UsIGpvaW5QcmV2OiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnYW5kJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnbGlnaHQnLCBzdHJlc3NlZDogdHJ1ZSwgaXNFbmRXb3JkOiB0cnVlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICByaHltZTogJ0InLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdUaGUnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0aHJlYWRzJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzdGFydCcsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2VkJywgc3RyZXNzZWQ6IGZhbHNlLCBqb2luUHJldjogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2h1bScsIHN0cmVzc2VkOiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdtaW5nLCcsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUsIGlzRW5kV29yZDogdHJ1ZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcmh5bWU6ICdCJyxcbiAgICAgICAgc3lsbGFibGVzOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnYScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ21lbCcsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnbycsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdkeScsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzdHJ1bScsIHN0cmVzc2VkOiB0cnVlLCBoYXNLbm90OiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdtaW5nLCcsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUsIGlzRW5kV29yZDogdHJ1ZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcmh5bWU6ICdBJyxcbiAgICAgICAgaXNWb2x0YTogdHJ1ZSxcbiAgICAgICAgc3lsbGFibGVzOiBbXG4gICAgICAgICAgeyB0ZXh0OiAndGlsbCcsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3N1bicsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAncmlzZScsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzdG9sZScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2FsbCcsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnb2YnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdoZXInLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzaWdodCcsIHN0cmVzc2VkOiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc29ubmV0JyxcbiAgICBpbmRleDogMixcbiAgICBmb3JtOiAnU29ubmV0JyxcbiAgICB0aXRsZTogJ1RoZSBMb29tIG9mIEF1dHVtbicsXG4gICAgbWV0ZXJMYWJlbDogJ0lhbWJpYyAoZGEtRFVNKScsXG4gICAgcmh5bWVTY2hlbWVMYWJlbDogJ0EtQi1BLUIgKyBDLUMgVm9sdGEnLFxuICAgIGF2YWlsYWJsZUxldHRlcnM6IFsnQScsICdCJywgJ0MnXSxcbiAgICB2b2x0YUhpbnQ6ICdTcG90IHRoZSBWb2x0YSB0dXJuIChcIllldCBzdGlsbC4uLlwiKSB3aGVyZSBhbHRlcm5hdGluZyByaHltZXMgc2hpZnQgaW50byBhIGhvcGVmdWwgY291cGxldC4nLFxuICAgIG1lYW5pbmdJbnNpZ2h0OlxuICAgICAgJ1N0ZWFkeSBpYW1iaWMgbWV0ZXIgKGRhLURVTSkgYW5kIGFsdGVybmF0aW5nIEEtQi1BLUIgcmh5bWVzIG1pcnJvciBhdXR1bW5cdTIwMTlzIHF1aWV0IGZhZGluZ1x1MjAxNHVudGlsIExpbmUgNVx1MjAxOXMgVm9sdGEgKFwiWWV0IHN0aWxsXCIpIGJyZWFrcyBpbnRvIGEgYnJpZ2h0IEMtQyBjb3VwbGV0IG9mIGVuZHVyaW5nIGhvcGUuJyxcbiAgICBsaW5lczogW1xuICAgICAge1xuICAgICAgICByaHltZTogJ0EnLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdUaGUnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzdW0nLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ21lcicsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdnb2xkJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdiZScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2dpbnMnLCBzdHJlc3NlZDogdHJ1ZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0bycsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2ZhZGUnLCBzdHJlc3NlZDogdHJ1ZSwgaXNFbmRXb3JkOiB0cnVlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICByaHltZTogJ0InLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdhcycsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2F1Jywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0dW1uJywgc3RyZXNzZWQ6IGZhbHNlLCBqb2luUHJldjogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3dpbmRzJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdiZScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2dpbicsIHN0cmVzc2VkOiB0cnVlLCBqb2luUHJldjogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RvJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnYmxvdycsIHN0cmVzc2VkOiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHJoeW1lOiAnQScsXG4gICAgICAgIHN5bGxhYmxlczogW1xuICAgICAgICAgIHsgdGV4dDogJ1dlJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnd2F0Y2gnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RoZScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2xlYXZlcycsIHN0cmVzc2VkOiB0cnVlLCBoYXNLbm90OiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndHVybicsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2RlZXAnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2VyJywgc3RyZXNzZWQ6IGZhbHNlLCBqb2luUHJldjogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3NoYWRlJywgc3RyZXNzZWQ6IHRydWUsIGlzRW5kV29yZDogdHJ1ZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcmh5bWU6ICdCJyxcbiAgICAgICAgc3lsbGFibGVzOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnYW5kJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnaGlkZScsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndGhlJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAncGF0aCcsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnb2YnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzdW4nLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2JlJywgc3RyZXNzZWQ6IGZhbHNlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdsb3cnLCBzdHJlc3NlZDogdHJ1ZSwgam9pblByZXY6IHRydWUsIGlzRW5kV29yZDogdHJ1ZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcmh5bWU6ICdDJyxcbiAgICAgICAgaXNWb2x0YTogdHJ1ZSxcbiAgICAgICAgc3lsbGFibGVzOiBbXG4gICAgICAgICAgeyB0ZXh0OiAnWWV0Jywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnc3RpbGwnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ291cicsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2xvb20nLCBzdHJlc3NlZDogdHJ1ZSwgaGFzS25vdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3dpbGwnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdrZWVwJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICd0aGUnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzcGFyaycsIHN0cmVzc2VkOiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHJoeW1lOiAnQycsXG4gICAgICAgIHN5bGxhYmxlczogW1xuICAgICAgICAgIHsgdGV4dDogJ2FuZCcsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3NoaW5lJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICd3aXRoJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnZ29sZCcsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnYScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2Nyb3NzJywgc3RyZXNzZWQ6IHRydWUsIGpvaW5QcmV2OiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndGhlJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnZGFyaycsIHN0cmVzc2VkOiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZnJlZV92ZXJzZScsXG4gICAgaW5kZXg6IDMsXG4gICAgZm9ybTogJ0ZyZWUgVmVyc2UnLFxuICAgIHRpdGxlOiAnVW5ib3VuZCBUaHJlYWQnLFxuICAgIG1ldGVyTGFiZWw6ICdPcmdhbmljIFNoaWZ0aW5nIFJoeXRobScsXG4gICAgcmh5bWVTY2hlbWVMYWJlbDogJ0EtQi1DLUQgKE5vIEZpeGVkIFJoeW1lKScsXG4gICAgYXZhaWxhYmxlTGV0dGVyczogWydBJywgJ0InLCAnQycsICdEJ10sXG4gICAgdm9sdGFIaW50OiAnU3BvdCB0aGUgYWJydXB0LCBzaG9ydCBsaW5lIHRoYXQgYnJlYWtzIHRoZSBmbG93aW5nIGNhZGVuY2UgdG8gY29tbWFuZCBzdGlsbG5lc3MuJyxcbiAgICBtZWFuaW5nSW5zaWdodDpcbiAgICAgICdGcmVlIHZlcnNlIHJlbGVhc2VzIGZpeGVkIHJoeW1lIChBLUItQy1EKSBhbmQgdW5pZm9ybSBtZXRlciBzbyBsaW5lIGxlbmd0aCBpdHNlbGYgY2FycmllcyBtZWFuaW5nOiBMaW5lIDNcdTIwMTlzIHN1ZGRlbiB0d28td29yZCBicmVhayAoXCJTdG9wLiBMaXN0ZW4uXCIpIGNyZWF0ZXMgYW4gdW5taXN0YWthYmxlIGh1c2guJyxcbiAgICBsaW5lczogW1xuICAgICAge1xuICAgICAgICByaHltZTogJ0EnLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdObycsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3J1bGUnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2NhbicsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2JpbmQnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RoZScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ28nLCBzdHJlc3NlZDogdHJ1ZSwgaGFzS25vdDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2NlYW4nLCBzdHJlc3NlZDogZmFsc2UsIGpvaW5QcmV2OiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAndGlkZScsIHN0cmVzc2VkOiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHJoeW1lOiAnQicsXG4gICAgICAgIHN5bGxhYmxlczogW1xuICAgICAgICAgIHsgdGV4dDogJ29yJywgc3RyZXNzZWQ6IGZhbHNlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnbWVhJywgc3RyZXNzZWQ6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzdXJlJywgc3RyZXNzZWQ6IGZhbHNlLCBqb2luUHJldjogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ2hvdycsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3RoZScsIHN0cmVzc2VkOiBmYWxzZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3dpbGQnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3dpbmQnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzcGVha3MnLCBzdHJlc3NlZDogdHJ1ZSwgaXNFbmRXb3JkOiB0cnVlIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICByaHltZTogJ0MnLFxuICAgICAgICBpc1ZvbHRhOiB0cnVlLFxuICAgICAgICBzeWxsYWJsZXM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdTdG9wLicsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnTGlzJywgc3RyZXNzZWQ6IHRydWUsIGlzRW5kV29yZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3Rlbi4nLCBzdHJlc3NlZDogZmFsc2UsIGpvaW5QcmV2OiB0cnVlLCBpc0VuZFdvcmQ6IHRydWUgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHJoeW1lOiAnRCcsXG4gICAgICAgIHN5bGxhYmxlczogW1xuICAgICAgICAgIHsgdGV4dDogJ0UnLCBzdHJlc3NlZDogdHJ1ZSB9LFxuICAgICAgICAgIHsgdGV4dDogJ3ZlbicsIHN0cmVzc2VkOiBmYWxzZSwgam9pblByZXY6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzaScsIHN0cmVzc2VkOiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnbGVuY2UnLCBzdHJlc3NlZDogZmFsc2UsIGpvaW5QcmV2OiB0cnVlIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnd2VhdmVzJywgc3RyZXNzZWQ6IHRydWUsIGhhc0tub3Q6IHRydWUgfSxcbiAgICAgICAgICB7IHRleHQ6ICdpdHMnLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdvd24nLCBzdHJlc3NlZDogZmFsc2UgfSxcbiAgICAgICAgICB7IHRleHQ6ICdzb25nJywgc3RyZXNzZWQ6IHRydWUsIGlzRW5kV29yZDogdHJ1ZSB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNvdW50UG9lbVRhcmdldHMocG9lbTogUG9lbVNwZWMpOiB7XG4gIGtub3RzOiBudW1iZXI7XG4gIHJoeW1lczogbnVtYmVyO1xuICBiZWF0czogbnVtYmVyO1xuICB2b2x0YTogbnVtYmVyO1xufSB7XG4gIGxldCBrbm90cyA9IDA7XG4gIGxldCBiZWF0cyA9IDA7XG4gIGZvciAoY29uc3QgbGluZSBvZiBwb2VtLmxpbmVzKSB7XG4gICAgZm9yIChjb25zdCBzeWwgb2YgbGluZS5zeWxsYWJsZXMpIHtcbiAgICAgIGlmIChzeWwuaGFzS25vdCkga25vdHMrKztcbiAgICAgIGlmIChzeWwuc3RyZXNzZWQpIGJlYXRzKys7XG4gICAgfVxuICB9XG4gIHJldHVybiB7XG4gICAga25vdHMsXG4gICAgcmh5bWVzOiBwb2VtLmxpbmVzLmxlbmd0aCxcbiAgICBiZWF0cyxcbiAgICB2b2x0YTogMSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBMb29tQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEFOVEhPTE9HWV9QT0VNUywgY291bnRQb2VtVGFyZ2V0cyB9IGZyb20gJy4vcG9lbXMnO1xuaW1wb3J0IHtcbiAgR2FtZVNjcmVlbixcbiAgTGluZVZpc3VhbFJlY3QsXG4gIExvb21CcmlkZ2UsXG4gIFBvZW1Qcm9ncmVzcyxcbiAgUG9lbVNwZWMsXG4gIFJoeW1lTGV0dGVyLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUhvb2tzIHtcbiAgb25TdGF0ZUNoYW5nZTogKCkgPT4gdm9pZDtcbiAgb25Qb2VtQ29tcGxldGVkOiAocG9lbTogUG9lbVNwZWMpID0+IHZvaWQ7XG4gIG9uQW50aG9sb2d5Q29tcGxldGVkOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgVUlDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogTG9vbUF1ZGlvO1xuICBwcml2YXRlIGxvb206IExvb21CcmlkZ2U7XG4gIHByaXZhdGUgaG9va3M6IFVJSG9va3M7XG5cbiAgcHVibGljIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHB1YmxpYyBjdXJyZW50UG9lbUluZGV4ID0gMDtcbiAgcHVibGljIHNjb3JlID0gMDtcbiAgcHVibGljIGFjdGl2ZUxldHRlcjogUmh5bWVMZXR0ZXIgPSAnQSc7XG4gIHB1YmxpYyBzdGl0Y2hlc1dvdmVuID0gMDtcbiAgcHVibGljIG1pc3Rha2VzID0gMDtcbiAgcHVibGljIHByb2dyZXNzTWFwID0gbmV3IE1hcDxzdHJpbmcsIFBvZW1Qcm9ncmVzcz4oKTtcblxuICBwcml2YXRlIGlzVG91Y2ggPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZWF0UGxheWJhY2tUaW1lcnM6IG51bWJlcltdID0gW107XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY3JlZW46IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEZvcm1CYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUG9lbVRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwaWxsS25vdHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpbGxSaHltZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBpbGxCZWF0czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGlsbFZvbHRhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuSGludDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbGluZXNDb250YWluZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByb21wdFRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJvYmJpblRyYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFudGhvbG9neURvdHM6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcG9lbUNvbXBsZXRlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29tcGxldGVFeWVicm93OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wbGV0ZVRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb21wbGV0ZUluc2lnaHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk5leHRQb2VtOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGFudGhvbG9neU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFudGhvbG9neVN1bW1hcnlMaXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhbnRob2xvZ3lGaW5hbFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXBsYXk6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKGF1ZGlvOiBMb29tQXVkaW8sIGxvb206IExvb21CcmlkZ2UsIGhvb2tzOiBVSUhvb2tzKSB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMubG9vbSA9IGxvb207XG4gICAgdGhpcy5ob29rcyA9IGhvb2tzO1xuXG4gICAgdGhpcy5pc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID8/IGZhbHNlO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuaHVkU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY3JlZW4nKSE7XG4gICAgdGhpcy5odWRGb3JtQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWZvcm0tYmFkZ2UnKSE7XG4gICAgdGhpcy5odWRQb2VtVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBvZW0tdGl0bGUnKSE7XG4gICAgdGhpcy5waWxsS25vdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1rbm90cycpITtcbiAgICB0aGlzLnBpbGxSaHltZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1yaHltZXMnKSE7XG4gICAgdGhpcy5waWxsQmVhdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGlsbC1iZWF0cycpITtcbiAgICB0aGlzLnBpbGxWb2x0YSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaWxsLXZvbHRhJykhO1xuICAgIHRoaXMuaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuYnRuSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubGluZXNDb250YWluZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9lbS1saW5lcy1jb250YWluZXInKSE7XG4gICAgdGhpcy5wcm9tcHRUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb21wdC10ZXh0JykhO1xuICAgIHRoaXMuYm9iYmluVHJheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib2JiaW4tdHJheScpITtcbiAgICB0aGlzLmFudGhvbG9neURvdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYW50aG9sb2d5LWRvdHMnKSE7XG5cbiAgICB0aGlzLnBvZW1Db21wbGV0ZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9lbS1jb21wbGV0ZS1vdmVybGF5JykhO1xuICAgIHRoaXMuY29tcGxldGVFeWVicm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWV5ZWJyb3cnKSE7XG4gICAgdGhpcy5jb21wbGV0ZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXRpdGxlJykhO1xuICAgIHRoaXMuY29tcGxldGVJbnNpZ2h0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWluc2lnaHQnKSE7XG4gICAgdGhpcy5idG5OZXh0UG9lbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dC1wb2VtJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmFudGhvbG9neU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYW50aG9sb2d5LW92ZXJsYXknKSE7XG4gICAgdGhpcy5hbnRob2xvZ3lTdW1tYXJ5TGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbnRob2xvZ3ktc3VtbWFyeS1saXN0JykhO1xuICAgIHRoaXMuYW50aG9sb2d5RmluYWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbnRob2xvZ3ktZmluYWwtc2NvcmUnKSE7XG4gICAgdGhpcy5idG5SZXBsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5pbml0RnJlc2hQcm9ncmVzcygpO1xuICAgIHRoaXMuYmluZENvbnRyb2xzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdEZyZXNoUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5wcm9ncmVzc01hcC5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgcG9lbSBvZiBBTlRIT0xPR1lfUE9FTVMpIHtcbiAgICAgIHRoaXMucHJvZ3Jlc3NNYXAuc2V0KHBvZW0uaWQsIHtcbiAgICAgICAgcG9lbUlkOiBwb2VtLmlkLFxuICAgICAgICBjbGVhcmVkS25vdHM6IG5ldyBTZXQ8c3RyaW5nPigpLFxuICAgICAgICB0YWdnZWRSaHltZXM6IHt9LFxuICAgICAgICBtYXJrZWRCZWF0czogbmV3IFNldDxzdHJpbmc+KCksXG4gICAgICAgIHZvbHRhRm91bmQ6IGZhbHNlLFxuICAgICAgICBjb21wbGV0ZWQ6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgaHlkcmF0ZUZyb21TYXZlKGNvbXBsZXRlZElkczogc3RyaW5nW10sIHNjb3JlOiBudW1iZXIsIGN1cnJlbnRJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY29yZSA9IE51bWJlci5pc0Zpbml0ZShzY29yZSkgPyBNYXRoLm1heCgwLCBzY29yZSkgOiAwO1xuICAgIHRoaXMuY3VycmVudFBvZW1JbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEFOVEhPTE9HWV9QT0VNUy5sZW5ndGggLSAxLCBjdXJyZW50SW5kZXgpKTtcblxuICAgIGZvciAoY29uc3QgcG9lbSBvZiBBTlRIT0xPR1lfUE9FTVMpIHtcbiAgICAgIGlmIChjb21wbGV0ZWRJZHMuaW5jbHVkZXMocG9lbS5pZCkpIHtcbiAgICAgICAgY29uc3QgcHJvZyA9IHRoaXMucHJvZ3Jlc3NNYXAuZ2V0KHBvZW0uaWQpITtcbiAgICAgICAgdGhpcy5tYXJrUHJvZ3Jlc3NDb21wbGV0ZShwb2VtLCBwcm9nKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5sb29tLnNldElsbHVtaW5hdGVkQ291bnQodGhpcy5nZXRDb21wbGV0ZWRDb3VudCgpKTtcbiAgICB0aGlzLmhvb2tzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgbWFya1Byb2dyZXNzQ29tcGxldGUocG9lbTogUG9lbVNwZWMsIHByb2c6IFBvZW1Qcm9ncmVzcyk6IHZvaWQge1xuICAgIHBvZW0ubGluZXMuZm9yRWFjaCgobGluZSwgbElkeCkgPT4ge1xuICAgICAgcHJvZy50YWdnZWRSaHltZXNbbElkeF0gPSBsaW5lLnJoeW1lO1xuICAgICAgbGluZS5zeWxsYWJsZXMuZm9yRWFjaCgoc3lsLCBzSWR4KSA9PiB7XG4gICAgICAgIGlmIChzeWwuaGFzS25vdCkgcHJvZy5jbGVhcmVkS25vdHMuYWRkKGAke2xJZHh9OiR7c0lkeH1gKTtcbiAgICAgICAgaWYgKHN5bC5zdHJlc3NlZCkgcHJvZy5tYXJrZWRCZWF0cy5hZGQoYCR7bElkeH06JHtzSWR4fWApO1xuICAgICAgfSk7XG4gICAgfSk7XG4gICAgcHJvZy52b2x0YUZvdW5kID0gdHJ1ZTtcbiAgICBwcm9nLmNvbXBsZXRlZCA9IHRydWU7XG4gIH1cblxuICBzZXRTY2VuZVJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZENvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zdGFydFBsYXlpbmcoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuSGludC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNob3dIaW50KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk5leHRQb2VtLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMucG9lbUNvbXBsZXRlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IGNvbXBsZXRlZENvdW50ID0gdGhpcy5nZXRDb21wbGV0ZWRDb3VudCgpO1xuICAgICAgaWYgKGNvbXBsZXRlZENvdW50ID49IEFOVEhPTE9HWV9QT0VNUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5vcGVuQW50aG9sb2d5T3ZlcmxheSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgbmV4dElkeCA9IHRoaXMuZmluZE5leHRJbmNvbXBsZXRlSW5kZXgoKTtcbiAgICAgICAgdGhpcy5sb2FkUG9lbShuZXh0SWR4KTtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgIHRoaXMuaG9va3Mub25TdGF0ZUNoYW5nZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5yZXNldEFudGhvbG9neSgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMuc3luY0xpbmVSZWN0cygpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnU291bmQ6IE9mZicgOiAnU291bmQ6IE9uJztcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFBsYXlpbmcoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5wb2VtQ29tcGxldGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYW50aG9sb2d5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFNjcmVlbi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcblxuICAgIC8vIElmIGFsbCBwb2VtcyB3ZXJlIGFscmVhZHkgY29tcGxldGVkIGluIHNhdmUsIHN0YXJ0IGZyZXNoIG9uIHBvZW0gMFxuICAgIGlmICh0aGlzLmdldENvbXBsZXRlZENvdW50KCkgPj0gQU5USE9MT0dZX1BPRU1TLmxlbmd0aCkge1xuICAgICAgdGhpcy5pbml0RnJlc2hQcm9ncmVzcygpO1xuICAgICAgdGhpcy5zY29yZSA9IDA7XG4gICAgICB0aGlzLmN1cnJlbnRQb2VtSW5kZXggPSAwO1xuICAgICAgdGhpcy5sb29tLnNldElsbHVtaW5hdGVkQ291bnQoMCk7XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkUG9lbSh0aGlzLmN1cnJlbnRQb2VtSW5kZXgpO1xuICAgIHRoaXMuaG9va3Mub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2V0QW50aG9sb2d5KCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJCZWF0VGltZXJzKCk7XG4gICAgdGhpcy5pbml0RnJlc2hQcm9ncmVzcygpO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RpdGNoZXNXb3ZlbiA9IDA7XG4gICAgdGhpcy5taXN0YWtlcyA9IDA7XG4gICAgdGhpcy5jdXJyZW50UG9lbUluZGV4ID0gMDtcbiAgICB0aGlzLmxvb20uc2V0SWxsdW1pbmF0ZWRDb3VudCgwKTtcbiAgICB0aGlzLmFudGhvbG9neU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5wb2VtQ29tcGxldGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkU2NyZWVuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubG9hZFBvZW0oMCk7XG4gICAgdGhpcy5ob29rcy5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q3VycmVudFBvZW0oKTogUG9lbVNwZWMge1xuICAgIHJldHVybiBBTlRIT0xPR1lfUE9FTVNbdGhpcy5jdXJyZW50UG9lbUluZGV4XTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50UHJvZ3Jlc3MoKTogUG9lbVByb2dyZXNzIHtcbiAgICByZXR1cm4gdGhpcy5wcm9ncmVzc01hcC5nZXQodGhpcy5nZXRDdXJyZW50UG9lbSgpLmlkKSE7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q29tcGxldGVkQ291bnQoKTogbnVtYmVyIHtcbiAgICBsZXQgYyA9IDA7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHJvZ3Jlc3NNYXAudmFsdWVzKCkpIHtcbiAgICAgIGlmIChwLmNvbXBsZXRlZCkgYysrO1xuICAgIH1cbiAgICByZXR1cm4gYztcbiAgfVxuXG4gIHB1YmxpYyBnZXRDb21wbGV0ZWRQb2VtSWRzKCk6IHN0cmluZ1tdIHtcbiAgICBjb25zdCBpZHM6IHN0cmluZ1tdID0gW107XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucHJvZ3Jlc3NNYXAudmFsdWVzKCkpIHtcbiAgICAgIGlmIChwLmNvbXBsZXRlZCkgaWRzLnB1c2gocC5wb2VtSWQpO1xuICAgIH1cbiAgICByZXR1cm4gaWRzO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kTmV4dEluY29tcGxldGVJbmRleCgpOiBudW1iZXIge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgQU5USE9MT0dZX1BPRU1TLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBpZHggPSAodGhpcy5jdXJyZW50UG9lbUluZGV4ICsgMSArIGkpICUgQU5USE9MT0dZX1BPRU1TLmxlbmd0aDtcbiAgICAgIGNvbnN0IHByb2cgPSB0aGlzLnByb2dyZXNzTWFwLmdldChBTlRIT0xPR1lfUE9FTVNbaWR4XS5pZCk7XG4gICAgICBpZiAocHJvZyAmJiAhcHJvZy5jb21wbGV0ZWQpIHJldHVybiBpZHg7XG4gICAgfVxuICAgIHJldHVybiAwO1xuICB9XG5cbiAgcHVibGljIGxvYWRQb2VtKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyQmVhdFRpbWVycygpO1xuICAgIHRoaXMuY3VycmVudFBvZW1JbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEFOVEhPTE9HWV9QT0VNUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIGNvbnN0IHBvZW0gPSB0aGlzLmdldEN1cnJlbnRQb2VtKCk7XG4gICAgdGhpcy5hY3RpdmVMZXR0ZXIgPSBwb2VtLmF2YWlsYWJsZUxldHRlcnNbMF07XG4gICAgdGhpcy5yZW5kZXJCb2FyZCgpO1xuICAgIHRoaXMucmVuZGVyQm9iYmluVHJheSgpO1xuICAgIHRoaXMucmVuZGVyQW50aG9sb2d5RG90cygpO1xuICAgIHRoaXMudXBkYXRlSFVEKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuc3luY0xpbmVSZWN0cygpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQm9hcmQoKTogdm9pZCB7XG4gICAgY29uc3QgcG9lbSA9IHRoaXMuZ2V0Q3VycmVudFBvZW0oKTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5nZXRDdXJyZW50UHJvZ3Jlc3MoKTtcblxuICAgIHRoaXMuaHVkRm9ybUJhZGdlLnRleHRDb250ZW50ID0gYCR7cG9lbS5mb3JtfSBcdTAwQjcgJHtwb2VtLm1ldGVyTGFiZWx9YDtcbiAgICB0aGlzLmh1ZFBvZW1UaXRsZS50ZXh0Q29udGVudCA9IHBvZW0udGl0bGU7XG4gICAgdGhpcy5saW5lc0NvbnRhaW5lci5pbm5lckhUTUwgPSAnJztcblxuICAgIGNvbnN0IGNvbEhlYWRlciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGNvbEhlYWRlci5jbGFzc05hbWUgPSAnbG9vbS1jb2wtaGVhZGVycyc7XG4gICAgY29sSGVhZGVyLmlubmVySFRNTCA9IGA8c3Bhbj5UdXJuPC9zcGFuPjxzcGFuPlN0YW56YSBTeWxsYWJsZXMgKFRhcCBTdHJlc3NlZCBCZWF0cyk8L3NwYW4+PHNwYW4+SGVhcjwvc3Bhbj48c3Bhbj5SaHltZTwvc3Bhbj5gO1xuICAgIHRoaXMubGluZXNDb250YWluZXIuYXBwZW5kQ2hpbGQoY29sSGVhZGVyKTtcblxuICAgIHBvZW0ubGluZXMuZm9yRWFjaCgobGluZSwgbElkeCkgPT4ge1xuICAgICAgY29uc3Qgcm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICByb3cuY2xhc3NOYW1lID0gJ3BvZW0tbGluZS1yb3cnO1xuICAgICAgcm93LmRhdGFzZXQubGluZUluZGV4ID0gU3RyaW5nKGxJZHgpO1xuXG4gICAgICBjb25zdCB0YWdnZWQgPSBwcm9nLnRhZ2dlZFJoeW1lc1tsSWR4XTtcbiAgICAgIGlmICh0YWdnZWQpIHtcbiAgICAgICAgcm93LmNsYXNzTGlzdC5hZGQoYHJoeW1lLSR7dGFnZ2VkfWApO1xuICAgICAgfVxuICAgICAgaWYgKGxpbmUuaXNWb2x0YSAmJiBwcm9nLnZvbHRhRm91bmQpIHtcbiAgICAgICAgcm93LmNsYXNzTGlzdC5hZGQoJ3ZvbHRhLW1hcmtlZCcpO1xuICAgICAgfVxuXG4gICAgICAvLyAxLiBMZWZ0IE1hcmdpbjogUGF0dGVybiBCcmVhayAvIFZvbHRhIFNlYWwgYnV0dG9uXG4gICAgICBjb25zdCB2b2x0YUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgdm9sdGFCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgdm9sdGFCdG4uY2xhc3NOYW1lID0gJ3ZvbHRhLWJ0bic7XG4gICAgICB2b2x0YUJ0bi50aXRsZSA9ICdNYXJrIFBhdHRlcm4gQnJlYWsgLyBUdXJuJztcbiAgICAgIHZvbHRhQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIGBNYXJrIGxpbmUgJHtsSWR4ICsgMX0gYXMgcGF0dGVybiBicmVha2ApO1xuICAgICAgaWYgKGxpbmUuaXNWb2x0YSAmJiBwcm9nLnZvbHRhRm91bmQpIHtcbiAgICAgICAgdm9sdGFCdG4uY2xhc3NMaXN0LmFkZCgnZm91bmQnKTtcbiAgICAgICAgdm9sdGFCdG4uaW5uZXJIVE1MID0gYDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvdm9sdGFfc2VhbC5wbmdcIiBhbHQ9XCJWb2x0YSBTZWFsXCIgLz5gO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdm9sdGFCdG4udGV4dENvbnRlbnQgPSAnVHVybic7XG4gICAgICB9XG4gICAgICB2b2x0YUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5oYW5kbGVWb2x0YUNsaWNrKGxJZHgsIHZvbHRhQnRuLCBlKTtcbiAgICAgIH0pO1xuICAgICAgcm93LmFwcGVuZENoaWxkKHZvbHRhQnRuKTtcblxuICAgICAgLy8gMi4gQ2VudGVyOiBTeWxsYWJsZSBCZWF0IEdyaWRcbiAgICAgIGNvbnN0IHN5bFJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc3lsUm93LmNsYXNzTmFtZSA9ICdzeWxsYWJsZXMtcm93JztcblxuICAgICAgbGluZS5zeWxsYWJsZXMuZm9yRWFjaCgoc3lsLCBzSWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGtleSA9IGAke2xJZHh9OiR7c0lkeH1gO1xuICAgICAgICBjb25zdCBpc0tub3R0ZWQgPSBCb29sZWFuKHN5bC5oYXNLbm90ICYmICFwcm9nLmNsZWFyZWRLbm90cy5oYXMoa2V5KSk7XG4gICAgICAgIGNvbnN0IGlzTWFya2VkID0gcHJvZy5tYXJrZWRCZWF0cy5oYXMoa2V5KTtcblxuICAgICAgICBjb25zdCB0aWxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIHRpbGUudHlwZSA9ICdidXR0b24nO1xuICAgICAgICB0aWxlLmNsYXNzTmFtZSA9ICdzeWxsYWJsZS10aWxlJztcbiAgICAgICAgdGlsZS5kYXRhc2V0LmtleSA9IGtleTtcbiAgICAgICAgaWYgKHN5bC5qb2luUHJldikgdGlsZS5jbGFzc0xpc3QuYWRkKCd3b3JkLWpvaW4nKTtcbiAgICAgICAgaWYgKHN5bC5pc0VuZFdvcmQpIHRpbGUuY2xhc3NMaXN0LmFkZCgnZW5kLXdvcmQnKTtcbiAgICAgICAgaWYgKGlzTWFya2VkKSB0aWxlLmNsYXNzTGlzdC5hZGQoJ3N0cmVzc2VkLWZvdW5kJyk7XG4gICAgICAgIGlmIChpc0tub3R0ZWQpIHRpbGUuY2xhc3NMaXN0LmFkZCgna25vdHRlZCcpO1xuXG4gICAgICAgIHRpbGUudGV4dENvbnRlbnQgPSBzeWwudGV4dDtcblxuICAgICAgICBpZiAoaXNLbm90dGVkKSB7XG4gICAgICAgICAgY29uc3Qga25vdFdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgICAga25vdFdyYXAuY2xhc3NOYW1lID0gJ2tub3Qtb3ZlcmxheSc7XG4gICAgICAgICAga25vdFdyYXAuaW5uZXJIVE1MID0gYDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvdGFuZ2xlX2tub3QucG5nXCIgYWx0PVwiVGFuZ2xlIEtub3RcIiAvPmA7XG4gICAgICAgICAgdGlsZS5hcHBlbmRDaGlsZChrbm90V3JhcCk7XG4gICAgICAgICAgdGlsZS50aXRsZSA9ICdUYW5nbGVkIHRocmVhZCEgQ2xpY2sgdG8gdW50aWUuJztcbiAgICAgICAgfVxuXG4gICAgICAgIHRpbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlU3lsbGFibGVDbGljayhsSWR4LCBzSWR4LCB0aWxlKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgc3lsUm93LmFwcGVuZENoaWxkKHRpbGUpO1xuICAgICAgfSk7XG4gICAgICByb3cuYXBwZW5kQ2hpbGQoc3lsUm93KTtcblxuICAgICAgLy8gMy4gTGlzdGVuIEJlYXQgYnV0dG9uXG4gICAgICBjb25zdCBiZWF0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBiZWF0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJlYXRCdG4uY2xhc3NOYW1lID0gJ2JlYXQtcGxheS1idG4nO1xuICAgICAgYmVhdEJ0bi50aXRsZSA9ICdIZWFyIHRoZSByaHl0aG0gb2YgdGhpcyBsaW5lJztcbiAgICAgIGJlYXRCdG4uc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYFBsYXkgcmh5dGhtIGZvciBsaW5lICR7bElkeCArIDF9YCk7XG4gICAgICBiZWF0QnRuLnRleHRDb250ZW50ID0gJ1x1MjY2QSc7XG4gICAgICBiZWF0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMucGxheUxpbmVNZXRlclByZXZpZXcobElkeCwgc3lsUm93KTtcbiAgICAgIH0pO1xuICAgICAgcm93LmFwcGVuZENoaWxkKGJlYXRCdG4pO1xuXG4gICAgICAvLyA0LiBSaWdodCBNYXJnaW46IEVuZC1SaHltZSBTbG90IChjbGljayBvciBkcm9wKVxuICAgICAgY29uc3Qgc2xvdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgc2xvdC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBzbG90LmNsYXNzTmFtZSA9ICdyaHltZS1zbG90JztcbiAgICAgIHNsb3QuZGF0YXNldC5saW5lSW5kZXggPSBTdHJpbmcobElkeCk7XG4gICAgICBzbG90LnRpdGxlID0gJ1RhZyBlbmQtcmh5bWUgbGV0dGVyJztcbiAgICAgIGlmICh0YWdnZWQpIHtcbiAgICAgICAgc2xvdC5jbGFzc0xpc3QuYWRkKCd0YWdnZWQnLCBgdGFnZ2VkLSR7dGFnZ2VkfWApO1xuICAgICAgICBzbG90LnRleHRDb250ZW50ID0gdGFnZ2VkO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2xvdC50ZXh0Q29udGVudCA9ICc/JztcbiAgICAgIH1cblxuICAgICAgc2xvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmhhbmRsZVJoeW1lVGFnKGxJZHgsIHRoaXMuYWN0aXZlTGV0dGVyLCBzbG90LCByb3cpO1xuICAgICAgfSk7XG5cbiAgICAgIHNsb3QuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ292ZXInLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNsb3QuY2xhc3NMaXN0LmFkZCgnZHJhZy1vdmVyJyk7XG4gICAgICB9KTtcbiAgICAgIHNsb3QuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ2xlYXZlJywgKCkgPT4ge1xuICAgICAgICBzbG90LmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWctb3ZlcicpO1xuICAgICAgfSk7XG4gICAgICBzbG90LmFkZEV2ZW50TGlzdGVuZXIoJ2Ryb3AnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNsb3QuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgICAgIGNvbnN0IGxldHRlciA9IGUuZGF0YVRyYW5zZmVyPy5nZXREYXRhKCd0ZXh0L3BsYWluJykgYXMgUmh5bWVMZXR0ZXIgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChsZXR0ZXIgJiYgWydBJywgJ0InLCAnQycsICdEJ10uaW5jbHVkZXMobGV0dGVyKSkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0Qm9iYmluKGxldHRlcik7XG4gICAgICAgICAgdGhpcy5oYW5kbGVSaHltZVRhZyhsSWR4LCBsZXR0ZXIsIHNsb3QsIHJvdyk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByb3cuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgICB0aGlzLmxpbmVzQ29udGFpbmVyLmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJvYmJpblRyYXkoKTogdm9pZCB7XG4gICAgY29uc3QgcG9lbSA9IHRoaXMuZ2V0Q3VycmVudFBvZW0oKTtcbiAgICB0aGlzLmJvYmJpblRyYXkuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwidHJheS1sYWJlbFwiPlJoeW1lIFRocmVhZDo8L3NwYW4+YDtcbiAgICBmb3IgKGNvbnN0IGxldHRlciBvZiBwb2VtLmF2YWlsYWJsZUxldHRlcnMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYm9iYmluLWJ0bic7XG4gICAgICBidG4uZGF0YXNldC5sZXR0ZXIgPSBsZXR0ZXI7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBsZXR0ZXI7XG4gICAgICBidG4uZHJhZ2dhYmxlID0gdHJ1ZTtcbiAgICAgIGlmIChsZXR0ZXIgPT09IHRoaXMuYWN0aXZlTGV0dGVyKSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdzZWxlY3RlZCcpO1xuICAgICAgfVxuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0Qm9iYmluKGxldHRlcik7XG4gICAgICB9KTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdkcmFnc3RhcnQnLCAoZSkgPT4ge1xuICAgICAgICBlLmRhdGFUcmFuc2Zlcj8uc2V0RGF0YSgndGV4dC9wbGFpbicsIGxldHRlcik7XG4gICAgICAgIHRoaXMuc2VsZWN0Qm9iYmluKGxldHRlcik7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuYm9iYmluVHJheS5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RCb2JiaW4obGV0dGVyOiBSaHltZUxldHRlcik6IHZvaWQge1xuICAgIGNvbnN0IHBvZW0gPSB0aGlzLmdldEN1cnJlbnRQb2VtKCk7XG4gICAgaWYgKCFwb2VtLmF2YWlsYWJsZUxldHRlcnMuaW5jbHVkZXMobGV0dGVyKSkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlTGV0dGVyID0gbGV0dGVyO1xuICAgIHRoaXMuYm9iYmluVHJheS5xdWVyeVNlbGVjdG9yQWxsKCcuYm9iYmluLWJ0bicpLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBlbC5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIChlbCBhcyBIVE1MRWxlbWVudCkuZGF0YXNldC5sZXR0ZXIgPT09IGxldHRlcik7XG4gICAgfSk7XG4gICAgdGhpcy5ob29rcy5vblN0YXRlQ2hhbmdlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFudGhvbG9neURvdHMoKTogdm9pZCB7XG4gICAgdGhpcy5hbnRob2xvZ3lEb3RzLmlubmVySFRNTCA9ICcnO1xuICAgIEFOVEhPTE9HWV9QT0VNUy5mb3JFYWNoKChwLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHByb2cgPSB0aGlzLnByb2dyZXNzTWFwLmdldChwLmlkKTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnYW50aG9sb2d5LWRvdCc7XG4gICAgICBpZiAoaWR4ID09PSB0aGlzLmN1cnJlbnRQb2VtSW5kZXgpIGJ0bi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgIGlmIChwcm9nPy5jb21wbGV0ZWQpIGJ0bi5jbGFzc0xpc3QuYWRkKCdjb21wbGV0ZWQnKTtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGAke2lkeCArIDF9LiAke3AuZm9ybX1gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMubG9hZFBvZW0oaWR4KTtcbiAgICAgICAgdGhpcy5ob29rcy5vblN0YXRlQ2hhbmdlKCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuYW50aG9sb2d5RG90cy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTeWxsYWJsZUNsaWNrKGxpbmVJZHg6IG51bWJlciwgc3lsSWR4OiBudW1iZXIsIHRpbGU6IEhUTUxCdXR0b25FbGVtZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBwb2VtID0gdGhpcy5nZXRDdXJyZW50UG9lbSgpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmdldEN1cnJlbnRQcm9ncmVzcygpO1xuICAgIGNvbnN0IHN5bCA9IHBvZW0ubGluZXNbbGluZUlkeF0uc3lsbGFibGVzW3N5bElkeF07XG4gICAgY29uc3Qga2V5ID0gYCR7bGluZUlkeH06JHtzeWxJZHh9YDtcbiAgICBjb25zdCByZWN0ID0gdGlsZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBjeCA9IHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjU7XG4gICAgY29uc3QgY3kgPSByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41O1xuXG4gICAgLy8gMS4gVW50aWUgdGFuZ2xlIGtub3QgaWYgcHJlc2VudFxuICAgIGlmIChzeWwuaGFzS25vdCAmJiAhcHJvZy5jbGVhcmVkS25vdHMuaGFzKGtleSkpIHtcbiAgICAgIHByb2cuY2xlYXJlZEtub3RzLmFkZChrZXkpO1xuICAgICAgdGhpcy5zY29yZSArPSAzNTtcbiAgICAgIHRoaXMuc3RpdGNoZXNXb3ZlbisrO1xuICAgICAgdGlsZS5jbGFzc0xpc3QucmVtb3ZlKCdrbm90dGVkJyk7XG4gICAgICB0aWxlLnF1ZXJ5U2VsZWN0b3IoJy5rbm90LW92ZXJsYXknKT8ucmVtb3ZlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlLbm90VW50aWUoKTtcbiAgICAgIHRoaXMubG9vbS50cmlnZ2VyS25vdFVudGllKGN4LCBjeSk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDE1KTtcbiAgICAgIHRoaXMudXBkYXRlSFVEKCdUYW5nbGUga25vdCBjbGVhcmVkISBOb3cgd2VhdmUgaXRzIHJoeXRobSBiZWF0LicpO1xuICAgICAgdGhpcy5jaGVja1BvZW1Db21wbGV0aW9uKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgc3RyZXNzZWQgc3lsbGFibGVcbiAgICBpZiAocHJvZy5tYXJrZWRCZWF0cy5oYXMoa2V5KSkge1xuICAgICAgLy8gQWxyZWFkeSB3b3ZlbjogcmVwbGF5IGdlbnRsZSBwbHVjayArIGJlYXQgcHVsc2UhXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTdHJlc3NQbHVjayhzeWxJZHggJSA1KTtcbiAgICAgIHRoaXMubG9vbS50cmlnZ2VyQmVhdFB1bHNlKGxpbmVJZHgsIGN4LCBjeSwgcHJvZy50YWdnZWRSaHltZXNbbGluZUlkeF0gPz8gbnVsbCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHN5bC5zdHJlc3NlZCkge1xuICAgICAgcHJvZy5tYXJrZWRCZWF0cy5hZGQoa2V5KTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMjA7XG4gICAgICB0aGlzLnN0aXRjaGVzV292ZW4rKztcbiAgICAgIHRpbGUuY2xhc3NMaXN0LmFkZCgnc3RyZXNzZWQtZm91bmQnKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0cmVzc1BsdWNrKHN5bElkeCAlIDUpO1xuICAgICAgdGhpcy5sb29tLnRyaWdnZXJCZWF0UHVsc2UobGluZUlkeCwgY3gsIGN5LCBwcm9nLnRhZ2dlZFJoeW1lc1tsaW5lSWR4XSA/PyBudWxsKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgICAgdGhpcy51cGRhdGVIVUQoKTtcbiAgICAgIHRoaXMuY2hlY2tQb2VtQ29tcGxldGlvbigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1pc3Rha2VzKys7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTb2Z0VGFwKCk7XG4gICAgICB0aWxlLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYWtlLXNvZnQnKTtcbiAgICAgIHZvaWQgdGlsZS5vZmZzZXRXaWR0aDtcbiAgICAgIHRpbGUuY2xhc3NMaXN0LmFkZCgnc2hha2Utc29mdCcpO1xuICAgICAgdGhpcy51cGRhdGVIVUQoYFwiJHtzeWwudGV4dH1cIiBpcyBhIHNvZnQgKHVuc3RyZXNzZWQpIGJlYXRcdTIwMTR0cnkgYSBzdHJvbmdlciBzeWxsYWJsZSBvciBwcmVzcyBcdTI2NkEgdG8gbGlzdGVuIWApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmh5bWVUYWcoXG4gICAgbGluZUlkeDogbnVtYmVyLFxuICAgIGxldHRlcjogUmh5bWVMZXR0ZXIsXG4gICAgc2xvdDogSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgcm93OiBIVE1MRWxlbWVudCxcbiAgKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBwb2VtID0gdGhpcy5nZXRDdXJyZW50UG9lbSgpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmdldEN1cnJlbnRQcm9ncmVzcygpO1xuICAgIGNvbnN0IGV4cGVjdGVkID0gcG9lbS5saW5lc1tsaW5lSWR4XS5yaHltZTtcblxuICAgIGlmIChwcm9nLnRhZ2dlZFJoeW1lc1tsaW5lSWR4XSA9PT0gZXhwZWN0ZWQpIHtcbiAgICAgIC8vIEFscmVhZHkgdGFnZ2VkIGNvcnJlY3RseSBcdTIwMTQgcGxheSBzaGltbWVyXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlSaHltZVdlYXZlKHBvZW0uYXZhaWxhYmxlTGV0dGVycy5pbmRleE9mKGV4cGVjdGVkKSk7XG4gICAgICB0aGlzLmxvb20udHJpZ2dlclJoeW1lV2VhdmUobGluZUlkeCwgZXhwZWN0ZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChsZXR0ZXIgPT09IGV4cGVjdGVkKSB7XG4gICAgICBwcm9nLnRhZ2dlZFJoeW1lc1tsaW5lSWR4XSA9IGxldHRlcjtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNDA7XG4gICAgICB0aGlzLnN0aXRjaGVzV292ZW4rKztcbiAgICAgIHNsb3QuY2xhc3NOYW1lID0gYHJoeW1lLXNsb3QgdGFnZ2VkIHRhZ2dlZC0ke2xldHRlcn1gO1xuICAgICAgc2xvdC50ZXh0Q29udGVudCA9IGxldHRlcjtcbiAgICAgIHJvdy5jbGFzc0xpc3QucmVtb3ZlKCdyaHltZS1BJywgJ3JoeW1lLUInLCAncmh5bWUtQycsICdyaHltZS1EJyk7XG4gICAgICByb3cuY2xhc3NMaXN0LmFkZChgcmh5bWUtJHtsZXR0ZXJ9YCk7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVJoeW1lV2VhdmUocG9lbS5hdmFpbGFibGVMZXR0ZXJzLmluZGV4T2YobGV0dGVyKSk7XG4gICAgICB0aGlzLnN5bmNMaW5lUmVjdHMoKTtcbiAgICAgIHRoaXMubG9vbS50cmlnZ2VyUmh5bWVXZWF2ZShsaW5lSWR4LCBsZXR0ZXIpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNik7XG5cbiAgICAgIC8vIEF1dG8tYWR2YW5jZSBhY3RpdmUgYm9iYmluIHRvIHRoZSBuZXh0IHVudGFnZ2VkIGxpbmUncyBuZWVkZWQgbGV0dGVyPyBObywga2VlcCBwbGF5ZXIgYWdlbmN5LCBqdXN0IHVwZGF0ZSBIVUQuXG4gICAgICB0aGlzLnVwZGF0ZUhVRChgTGluZSAke2xpbmVJZHggKyAxfSB3b3ZlbiB3aXRoICR7bGV0dGVyfSByaHltZSB0aHJlYWQhYCk7XG4gICAgICB0aGlzLmNoZWNrUG9lbUNvbXBsZXRpb24oKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5taXN0YWtlcysrO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U29mdFRhcCgpO1xuICAgICAgc2xvdC5jbGFzc0xpc3QucmVtb3ZlKCdzaGFrZS1zb2Z0Jyk7XG4gICAgICB2b2lkIHNsb3Qub2Zmc2V0V2lkdGg7XG4gICAgICBzbG90LmNsYXNzTGlzdC5hZGQoJ3NoYWtlLXNvZnQnKTtcbiAgICAgIHRoaXMudXBkYXRlSFVEKFxuICAgICAgICBgQ2hlY2sgdGhlIGVuZCBzb3VuZCBvZiBMaW5lICR7bGluZUlkeCArIDF9XHUyMDE0Y2hvb3NlIGEgZGlmZmVyZW50IFJoeW1lIFRocmVhZCBib2JiaW4gYmVsb3cuYCxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVWb2x0YUNsaWNrKGxpbmVJZHg6IG51bWJlciwgYnRuOiBIVE1MQnV0dG9uRWxlbWVudCwgX2V2OiBNb3VzZUV2ZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBwb2VtID0gdGhpcy5nZXRDdXJyZW50UG9lbSgpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmdldEN1cnJlbnRQcm9ncmVzcygpO1xuICAgIGlmIChwcm9nLnZvbHRhRm91bmQpIHJldHVybjtcblxuICAgIGNvbnN0IGxpbmUgPSBwb2VtLmxpbmVzW2xpbmVJZHhdO1xuICAgIGNvbnN0IHJlY3QgPSBidG4uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgY3ggPSByZWN0LmxlZnQgKyByZWN0LndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gcmVjdC50b3AgKyByZWN0LmhlaWdodCAqIDAuNTtcblxuICAgIGlmIChsaW5lLmlzVm9sdGEpIHtcbiAgICAgIHByb2cudm9sdGFGb3VuZCA9IHRydWU7XG4gICAgICB0aGlzLnNjb3JlICs9IDYwO1xuICAgICAgdGhpcy5zdGl0Y2hlc1dvdmVuKys7XG4gICAgICBidG4uY2xhc3NMaXN0LmFkZCgnZm91bmQnKTtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy92b2x0YV9zZWFsLnBuZ1wiIGFsdD1cIlZvbHRhIFNlYWxcIiAvPmA7XG4gICAgICBidG4uY2xvc2VzdCgnLnBvZW0tbGluZS1yb3cnKT8uY2xhc3NMaXN0LmFkZCgndm9sdGEtbWFya2VkJyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlWb2x0YVNlYWwoKTtcbiAgICAgIHRoaXMuc3luY0xpbmVSZWN0cygpO1xuICAgICAgdGhpcy5sb29tLnRyaWdnZXJWb2x0YVNlYWwoY3gsIGN5KTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMjApO1xuICAgICAgdGhpcy51cGRhdGVIVUQoJ1ZvbHRhIC8gUGF0dGVybiBCcmVhayBzZWFsZWQhIFlvdSBmb3VuZCB0aGUgcG9lbVx1MjAxOXMgdHVybmluZyBwb2ludC4nKTtcbiAgICAgIHRoaXMuY2hlY2tQb2VtQ29tcGxldGlvbigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1pc3Rha2VzKys7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTb2Z0VGFwKCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnJlbW92ZSgnc2hha2Utc29mdCcpO1xuICAgICAgdm9pZCBidG4ub2Zmc2V0V2lkdGg7XG4gICAgICBidG4uY2xhc3NMaXN0LmFkZCgnc2hha2Utc29mdCcpO1xuICAgICAgdGhpcy51cGRhdGVIVUQocG9lbS52b2x0YUhpbnQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheUxpbmVNZXRlclByZXZpZXcobGluZUlkeDogbnVtYmVyLCBzeWxSb3c6IEhUTUxFbGVtZW50KTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckJlYXRUaW1lcnMoKTtcbiAgICBjb25zdCBwb2VtID0gdGhpcy5nZXRDdXJyZW50UG9lbSgpO1xuICAgIGNvbnN0IGxpbmUgPSBwb2VtLmxpbmVzW2xpbmVJZHhdO1xuICAgIGNvbnN0IHRpbGVzID0gQXJyYXkuZnJvbShzeWxSb3cucXVlcnlTZWxlY3RvckFsbCgnLnN5bGxhYmxlLXRpbGUnKSkgYXMgSFRNTEVsZW1lbnRbXTtcblxuICAgIGxpbmUuc3lsbGFibGVzLmZvckVhY2goKHN5bCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0aW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRpbGVzW2lkeF07XG4gICAgICAgIGlmICghdGlsZSkgcmV0dXJuO1xuICAgICAgICB0aWxlLmNsYXNzTGlzdC5hZGQoJ3BsYXlpbmctYmVhdCcpO1xuICAgICAgICBpZiAoc3lsLnN0cmVzc2VkKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U3RyZXNzUGx1Y2soaWR4ICUgNSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5U29mdFRhcCgpO1xuICAgICAgICB9XG4gICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRpbGUuY2xhc3NMaXN0LnJlbW92ZSgncGxheWluZy1iZWF0JyksIDE4MCk7XG4gICAgICB9LCBpZHggKiAyMzApO1xuICAgICAgdGhpcy5iZWF0UGxheWJhY2tUaW1lcnMucHVzaCh0aW1lcik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQmVhdFRpbWVycygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIHRoaXMuYmVhdFBsYXliYWNrVGltZXJzKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KGlkKTtcbiAgICB9XG4gICAgdGhpcy5iZWF0UGxheWJhY2tUaW1lcnMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0hpbnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBwb2VtID0gdGhpcy5nZXRDdXJyZW50UG9lbSgpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmdldEN1cnJlbnRQcm9ncmVzcygpO1xuICAgIGNvbnN0IHJvd3MgPSBBcnJheS5mcm9tKHRoaXMubGluZXNDb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnLnBvZW0tbGluZS1yb3cnKSkgYXMgSFRNTEVsZW1lbnRbXTtcblxuICAgIGNvbnN0IGZsYXNoUm93ID0gKGlkeDogbnVtYmVyLCBtc2c6IHN0cmluZykgPT4ge1xuICAgICAgY29uc3QgciA9IHJvd3NbaWR4XTtcbiAgICAgIGlmIChyKSB7XG4gICAgICAgIHIuY2xhc3NMaXN0LnJlbW92ZSgnaGludC1nbG93Jyk7XG4gICAgICAgIHZvaWQgci5vZmZzZXRXaWR0aDtcbiAgICAgICAgci5jbGFzc0xpc3QuYWRkKCdoaW50LWdsb3cnKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudXBkYXRlSFVEKG1zZyk7XG4gICAgfTtcblxuICAgIC8vIFByaW9yaXR5IDE6IEtub3RzXG4gICAgZm9yIChsZXQgbCA9IDA7IGwgPCBwb2VtLmxpbmVzLmxlbmd0aDsgbCsrKSB7XG4gICAgICBmb3IgKGxldCBzID0gMDsgcyA8IHBvZW0ubGluZXNbbF0uc3lsbGFibGVzLmxlbmd0aDsgcysrKSB7XG4gICAgICAgIGlmIChwb2VtLmxpbmVzW2xdLnN5bGxhYmxlc1tzXS5oYXNLbm90ICYmICFwcm9nLmNsZWFyZWRLbm90cy5oYXMoYCR7bH06JHtzfWApKSB7XG4gICAgICAgICAgZmxhc2hSb3cobCwgYEhpbnQ6IENsZWFyIHRoZSBkYXJrIHRhbmdsZSBrbm90IG9uIExpbmUgJHtsICsgMX0gZmlyc3QuYCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUHJpb3JpdHkgMjogUmh5bWVzXG4gICAgZm9yIChsZXQgbCA9IDA7IGwgPCBwb2VtLmxpbmVzLmxlbmd0aDsgbCsrKSB7XG4gICAgICBpZiAoIXByb2cudGFnZ2VkUmh5bWVzW2xdKSB7XG4gICAgICAgIGNvbnN0IG5lZWRlZCA9IHBvZW0ubGluZXNbbF0ucmh5bWU7XG4gICAgICAgIHRoaXMuc2VsZWN0Qm9iYmluKG5lZWRlZCk7XG4gICAgICAgIGZsYXNoUm93KGwsIGBIaW50OiBMaW5lICR7bCArIDF9IHVzZXMgUmh5bWUgVGhyZWFkICR7bmVlZGVkfS4gVGFnIGl0cyByaWdodC1oYW5kIGJhZGdlIWApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUHJpb3JpdHkgMzogQmVhdHNcbiAgICBmb3IgKGxldCBsID0gMDsgbCA8IHBvZW0ubGluZXMubGVuZ3RoOyBsKyspIHtcbiAgICAgIGZvciAobGV0IHMgPSAwOyBzIDwgcG9lbS5saW5lc1tsXS5zeWxsYWJsZXMubGVuZ3RoOyBzKyspIHtcbiAgICAgICAgY29uc3Qgc3lsID0gcG9lbS5saW5lc1tsXS5zeWxsYWJsZXNbc107XG4gICAgICAgIGlmIChzeWwuc3RyZXNzZWQgJiYgIXByb2cubWFya2VkQmVhdHMuaGFzKGAke2x9OiR7c31gKSkge1xuICAgICAgICAgIGZsYXNoUm93KGwsIGBIaW50OiBPbiBMaW5lICR7bCArIDF9LCBcIiR7c3lsLnRleHR9XCIgY2FycmllcyBhIHN0cm9uZyBzdHJlc3NlZCBiZWF0LmApO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFByaW9yaXR5IDQ6IFZvbHRhXG4gICAgaWYgKCFwcm9nLnZvbHRhRm91bmQpIHtcbiAgICAgIGNvbnN0IHZJZHggPSBwb2VtLmxpbmVzLmZpbmRJbmRleCgobG4pID0+IGxuLmlzVm9sdGEpO1xuICAgICAgZmxhc2hSb3codklkeCwgYEhpbnQ6IExpbmUgJHt2SWR4ICsgMX0gaXMgdGhlIFBhdHRlcm4gQnJlYWshICR7cG9lbS52b2x0YUhpbnR9YCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1BvZW1Db21wbGV0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHBvZW0gPSB0aGlzLmdldEN1cnJlbnRQb2VtKCk7XG4gICAgY29uc3QgcHJvZyA9IHRoaXMuZ2V0Q3VycmVudFByb2dyZXNzKCk7XG4gICAgaWYgKHByb2cuY29tcGxldGVkKSByZXR1cm47XG5cbiAgICBjb25zdCB0YXJnZXRzID0gY291bnRQb2VtVGFyZ2V0cyhwb2VtKTtcbiAgICBjb25zdCByaHltZXNEb25lID0gT2JqZWN0LmtleXMocHJvZy50YWdnZWRSaHltZXMpLmxlbmd0aDtcbiAgICBpZiAoXG4gICAgICBwcm9nLmNsZWFyZWRLbm90cy5zaXplID49IHRhcmdldHMua25vdHMgJiZcbiAgICAgIHJoeW1lc0RvbmUgPj0gdGFyZ2V0cy5yaHltZXMgJiZcbiAgICAgIHByb2cubWFya2VkQmVhdHMuc2l6ZSA+PSB0YXJnZXRzLmJlYXRzICYmXG4gICAgICBwcm9nLnZvbHRhRm91bmRcbiAgICApIHtcbiAgICAgIHByb2cuY29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgY29uc3QgY29tcGxldGVkQ291bnQgPSB0aGlzLmdldENvbXBsZXRlZENvdW50KCk7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVN0aXRjaEJ1cnN0KCk7XG4gICAgICB0aGlzLmxvb20udHJpZ2dlclN0aXRjaEJ1cnN0KGNvbXBsZXRlZENvdW50KTtcbiAgICAgIHRoaXMucmVuZGVyQW50aG9sb2d5RG90cygpO1xuICAgICAgdGhpcy51cGRhdGVIVUQoJ1N0aXRjaCBCdXJzdCEgSWxsdW1pbmF0ZWQgYm9yZGVyIHRocmVhZCB1bmxvY2tlZCEnKTtcbiAgICAgIHRoaXMuaG9va3Mub25Qb2VtQ29tcGxldGVkKHBvZW0pO1xuICAgICAgdGhpcy5ob29rcy5vblN0YXRlQ2hhbmdlKCk7XG5cbiAgICAgIHRoaXMuc2NyZWVuID0gJ3BvZW1fY29tcGxldGUnO1xuICAgICAgdGhpcy5jb21wbGV0ZUV5ZWJyb3cudGV4dENvbnRlbnQgPSBgQm9yZGVyIFRocmVhZCAke2NvbXBsZXRlZENvdW50fSBvZiAke0FOVEhPTE9HWV9QT0VNUy5sZW5ndGh9IElsbHVtaW5hdGVkYDtcbiAgICAgIHRoaXMuY29tcGxldGVUaXRsZS50ZXh0Q29udGVudCA9IGAke3BvZW0uZm9ybX0gV292ZW4gXHUyMDE0IFwiJHtwb2VtLnRpdGxlfVwiYDtcbiAgICAgIHRoaXMuY29tcGxldGVJbnNpZ2h0LnRleHRDb250ZW50ID0gcG9lbS5tZWFuaW5nSW5zaWdodDtcbiAgICAgIHRoaXMuYnRuTmV4dFBvZW0udGV4dENvbnRlbnQgPVxuICAgICAgICBjb21wbGV0ZWRDb3VudCA+PSBBTlRIT0xPR1lfUE9FTVMubGVuZ3RoID8gJ0JpbmQgR29sZGVuIEFudGhvbG9neSBcdTIxOTInIDogJ05leHQgUG9lbSBcdTIxOTInO1xuXG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BvZW1fY29tcGxldGUnKSB7XG4gICAgICAgICAgdGhpcy5wb2VtQ29tcGxldGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB9XG4gICAgICB9LCA2NTApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhvb2tzLm9uU3RhdGVDaGFuZ2UoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY29tcGxldGVDdXJyZW50UG9lbUluc3RhbnQoKTogdm9pZCB7XG4gICAgY29uc3QgcG9lbSA9IHRoaXMuZ2V0Q3VycmVudFBvZW0oKTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5nZXRDdXJyZW50UHJvZ3Jlc3MoKTtcbiAgICB0aGlzLm1hcmtQcm9ncmVzc0NvbXBsZXRlKHBvZW0sIHByb2cpO1xuICAgIHByb2cuY29tcGxldGVkID0gZmFsc2U7IC8vIGFsbG93IGNoZWNrUG9lbUNvbXBsZXRpb24gdG8gZmlyZSBidXJzdFxuICAgIHRoaXMucmVuZGVyQm9hcmQoKTtcbiAgICB0aGlzLnN5bmNMaW5lUmVjdHMoKTtcbiAgICB0aGlzLmNoZWNrUG9lbUNvbXBsZXRpb24oKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkFudGhvbG9neU92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYXVkaW8ucGxheUFudGhvbG9neVdpbigpO1xuICAgIHRoaXMuYW50aG9sb2d5U3VtbWFyeUxpc3QuaW5uZXJIVE1MID0gQU5USE9MT0dZX1BPRU1TLm1hcChcbiAgICAgIChwKSA9PiBgPGxpPjxzdHJvbmc+JHtwLmZvcm19Ojwvc3Ryb25nPiAke3AudGl0bGV9ICgke3Aucmh5bWVTY2hlbWVMYWJlbH0pPC9saT5gLFxuICAgICkuam9pbignJyk7XG4gICAgdGhpcy5hbnRob2xvZ3lGaW5hbFNjb3JlLnRleHRDb250ZW50ID0gYFRvdGFsIFRhcGVzdHJ5IFNjb3JlOiAke3RoaXMuc2NvcmV9IFx1MDBCNyBTdGl0Y2hlcyBXb3ZlbjogJHt0aGlzLnN0aXRjaGVzV292ZW59YDtcbiAgICB0aGlzLmFudGhvbG9neU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5ob29rcy5vbkFudGhvbG9neUNvbXBsZXRlZCgpO1xuICAgIHRoaXMuaG9va3Mub25TdGF0ZUNoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIVUQoY3VzdG9tUHJvbXB0Pzogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgcG9lbSA9IHRoaXMuZ2V0Q3VycmVudFBvZW0oKTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5nZXRDdXJyZW50UHJvZ3Jlc3MoKTtcbiAgICBjb25zdCB0YXJnZXRzID0gY291bnRQb2VtVGFyZ2V0cyhwb2VtKTtcblxuICAgIGNvbnN0IGtub3RzRG9uZSA9IHByb2cuY2xlYXJlZEtub3RzLnNpemU7XG4gICAgY29uc3Qgcmh5bWVzRG9uZSA9IE9iamVjdC5rZXlzKHByb2cudGFnZ2VkUmh5bWVzKS5sZW5ndGg7XG4gICAgY29uc3QgYmVhdHNEb25lID0gcHJvZy5tYXJrZWRCZWF0cy5zaXplO1xuICAgIGNvbnN0IHZvbHRhRG9uZSA9IHByb2cudm9sdGFGb3VuZCA/IDEgOiAwO1xuXG4gICAgdGhpcy5waWxsS25vdHMudGV4dENvbnRlbnQgPSBgS25vdHMgJHtrbm90c0RvbmV9LyR7dGFyZ2V0cy5rbm90c31gO1xuICAgIHRoaXMucGlsbEtub3RzLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCBrbm90c0RvbmUgPj0gdGFyZ2V0cy5rbm90cyk7XG5cbiAgICB0aGlzLnBpbGxSaHltZXMudGV4dENvbnRlbnQgPSBgUmh5bWVzICR7cmh5bWVzRG9uZX0vJHt0YXJnZXRzLnJoeW1lc31gO1xuICAgIHRoaXMucGlsbFJoeW1lcy5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgcmh5bWVzRG9uZSA+PSB0YXJnZXRzLnJoeW1lcyk7XG5cbiAgICB0aGlzLnBpbGxCZWF0cy50ZXh0Q29udGVudCA9IGBCZWF0cyAke2JlYXRzRG9uZX0vJHt0YXJnZXRzLmJlYXRzfWA7XG4gICAgdGhpcy5waWxsQmVhdHMuY2xhc3NMaXN0LnRvZ2dsZSgnZG9uZScsIGJlYXRzRG9uZSA+PSB0YXJnZXRzLmJlYXRzKTtcblxuICAgIHRoaXMucGlsbFZvbHRhLnRleHRDb250ZW50ID0gYFR1cm4gJHt2b2x0YURvbmV9LzFgO1xuICAgIHRoaXMucGlsbFZvbHRhLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCB2b2x0YURvbmUgPj0gMSk7XG5cbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYFNjb3JlOiAke3RoaXMuc2NvcmV9YDtcblxuICAgIGlmIChjdXN0b21Qcm9tcHQpIHtcbiAgICAgIHRoaXMucHJvbXB0VGV4dC50ZXh0Q29udGVudCA9IGN1c3RvbVByb21wdDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB2ZXJiID0gdGhpcy5pc1RvdWNoID8gJ1RhcCcgOiAnQ2xpY2snO1xuICAgIGlmIChrbm90c0RvbmUgPCB0YXJnZXRzLmtub3RzKSB7XG4gICAgICB0aGlzLnByb21wdFRleHQudGV4dENvbnRlbnQgPSBgJHt2ZXJifSB0aGUgZGFyayB0YW5nbGUga25vdCB0byBjbGVhciB0aGUgYmxvY2tlZCBzeWxsYWJsZS5gO1xuICAgIH0gZWxzZSBpZiAocmh5bWVzRG9uZSA8IHRhcmdldHMucmh5bWVzKSB7XG4gICAgICB0aGlzLnByb21wdFRleHQudGV4dENvbnRlbnQgPSBgU2VsZWN0IGEgUmh5bWUgVGhyZWFkICgke3BvZW0uYXZhaWxhYmxlTGV0dGVycy5qb2luKCcvJyl9KSBhbmQgJHt2ZXJiLnRvTG93ZXJDYXNlKCl9IGVhY2ggbGluZSdzIHJpZ2h0IGJhZGdlLmA7XG4gICAgfSBlbHNlIGlmIChiZWF0c0RvbmUgPCB0YXJnZXRzLmJlYXRzKSB7XG4gICAgICB0aGlzLnByb21wdFRleHQudGV4dENvbnRlbnQgPSBgJHt2ZXJifSBlYWNoIHN0cm9uZyAoc3RyZXNzZWQpIHN5bGxhYmxlIHRvIHB1bHNlIHRoZSBtZXRlclx1MjAxNHVzZSBcdTI2NkEgdG8gbGlzdGVuIWA7XG4gICAgfSBlbHNlIGlmICghcHJvZy52b2x0YUZvdW5kKSB7XG4gICAgICB0aGlzLnByb21wdFRleHQudGV4dENvbnRlbnQgPSBgJHt2ZXJifSB0aGUgbGVmdCBcIlR1cm5cIiBzZWFsIG9uIHRoZSBsaW5lIHdoZXJlIHRoZSBwb2VtIHNoaWZ0cyBtZWFuaW5nLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucHJvbXB0VGV4dC50ZXh0Q29udGVudCA9IGBQb2VtIGNvbXBsZXRlISBCb3JkZXIgaWxsdW1pbmF0ZWQuYDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3luY0xpbmVSZWN0cygpOiB2b2lkIHtcbiAgICBjb25zdCBwb2VtID0gdGhpcy5nZXRDdXJyZW50UG9lbSgpO1xuICAgIGNvbnN0IHByb2cgPSB0aGlzLmdldEN1cnJlbnRQcm9ncmVzcygpO1xuICAgIGNvbnN0IHJvd3MgPSBBcnJheS5mcm9tKHRoaXMubGluZXNDb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnLnBvZW0tbGluZS1yb3cnKSkgYXMgSFRNTEVsZW1lbnRbXTtcbiAgICBjb25zdCByZWN0czogTGluZVZpc3VhbFJlY3RbXSA9IHJvd3MubWFwKChyb3csIGlkeCkgPT4ge1xuICAgICAgY29uc3QgciA9IHJvdy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGxpbmVJbmRleDogaWR4LFxuICAgICAgICB4OiByLmxlZnQsXG4gICAgICAgIHk6IHIudG9wLFxuICAgICAgICB3aWR0aDogci53aWR0aCxcbiAgICAgICAgaGVpZ2h0OiByLmhlaWdodCxcbiAgICAgICAgcmh5bWU6IHByb2cudGFnZ2VkUmh5bWVzW2lkeF0gPz8gbnVsbCxcbiAgICAgICAgdm9sdGFGb3VuZDogQm9vbGVhbihwb2VtLmxpbmVzW2lkeF0/LmlzVm9sdGEgJiYgcHJvZy52b2x0YUZvdW5kKSxcbiAgICAgIH07XG4gICAgfSk7XG4gICAgdGhpcy5sb29tLnNldExpbmVSZWN0cyhyZWN0cyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFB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RSxNQUFNLE9BQU8sVUFBVSxPQUFPLFVBQVUsS0FBSztBQUFBLFlBQy9DLEVBQUUsTUFBTSxRQUFRLFVBQVUsS0FBSztBQUFBLFlBQy9CLEVBQUUsTUFBTSxNQUFNLFVBQVUsTUFBTTtBQUFBLFlBQzlCLEVBQUUsTUFBTSxRQUFRLFVBQVUsTUFBTSxVQUFVLEtBQUs7QUFBQSxZQUMvQyxFQUFFLE1BQU0sTUFBTSxVQUFVLE1BQU07QUFBQSxZQUM5QixFQUFFLE1BQU0sUUFBUSxVQUFVLE1BQU0sV0FBVyxLQUFLO0FBQUEsVUFDbEQ7QUFBQSxRQUNGO0FBQUEsUUFDQTtBQUFBLFVBQ0UsT0FBTztBQUFBLFVBQ1AsV0FBVztBQUFBLFlBQ1QsRUFBRSxNQUFNLE1BQU0sVUFBVSxNQUFNO0FBQUEsWUFDOUIsRUFBRSxNQUFNLE1BQU0sVUFBVSxLQUFLO0FBQUEsWUFDN0IsRUFBRSxNQUFNLFFBQVEsVUFBVSxPQUFPLFVBQVUsS0FBSztBQUFBLFlBQ2hELEVBQUUsTUFBTSxTQUFTLFVBQVUsS0FBSztBQUFBLFlBQ2hDLEVBQUUsTUFBTSxNQUFNLFVBQVUsTUFBTTtBQUFBLFlBQzlCLEVBQUUsTUFBTSxPQUFPLFVBQVUsTUFBTSxVQUFVLEtBQUs7QUFBQSxZQUM5QyxFQUFFLE1BQU0sTUFBTSxVQUFVLE1BQU07QUFBQSxZQUM5QixFQUFFLE1BQU0sUUFBUSxVQUFVLE1BQU0sV0FBVyxLQUFLO0FBQUEsVUFDbEQ7QUFBQSxRQUNGO0FBQUEsUUFDQTtBQUFBLFVBQ0UsT0FBTztBQUFBLFVBQ1AsV0FBVztBQUFBLFlBQ1QsRUFBRSxNQUFNLE1BQU0sVUFBVSxNQUFNO0FBQUEsWUFDOUIsRUFBRSxNQUFNLFNBQVMsVUFBVSxLQUFLO0FBQUEsWUFDaEMsRUFBRSxNQUFNLE9BQU8sVUFBVSxNQUFNO0FBQUEsWUFDL0IsRUFBRSxNQUFNLFVBQVUsVUFBVSxNQUFNLFNBQVMsS0FBSztBQUFBLFlBQ2hELEVBQUUsTUFBTSxRQUFRLFVBQVUsTUFBTTtBQUFBLFlBQ2hDLEVBQUUsTUFBTSxRQUFRLFVBQVUsS0FBSztBQUFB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
