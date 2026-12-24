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

  // ../tmp/pf-build-phaser-shim-tqxSFP/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-tqxSFP/phaser-global-shim.cjs"(exports, module) {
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
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "vda_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_detective.mp3",
        vault_clank: "assets/audio/sfx_vault_clank.wav",
        streak: "assets/audio/sfx_streak.wav",
        xray: "assets/audio/sfx_xray.wav",
        error: "assets/audio/sfx_error.wav",
        conveyor_tick: "assets/audio/sfx_conveyor_tick.wav",
        click: "assets/audio/sfx_click.wav",
        fanfare: "assets/audio/sfx_fanfare.wav"
      });
    }
    unlockAndStartBgm() {
      void this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var gameAudio = new GameAudio();

  // src/scenes/WorkshopScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/sentences.ts
  var VAULT_META = {
    gerund: {
      label: "GERUND",
      shortLabel: "Gerund",
      roleTag: 'Noun Disguise ("it" test)',
      keyHint: "1",
      colorHex: 1349270,
      cssColor: "#149696",
      darkHex: 743258,
      textureKey: "vault_gerund",
      stampWord: "UNMASKED!"
    },
    participle: {
      label: "PARTICIPLE",
      shortLabel: "Participle",
      roleTag: "Adjective (describes noun)",
      keyHint: "2",
      colorHex: 14713365,
      cssColor: "#e08215",
      darkHex: 9062407,
      textureKey: "vault_participle",
      stampWord: "VERIFIED!"
    },
    infinitive: {
      label: "INFINITIVE",
      shortLabel: "Infinitive",
      roleTag: "to + base verb",
      keyHint: "3",
      colorHex: 9647082,
      cssColor: "#9333ea",
      darkHex: 5774471,
      textureKey: "vault_infinitive",
      stampWord: "CASE SOLVED!"
    }
  };
  var SENTENCE_BANK = [
    // ==================== GERUNDS (NOUN DISGUISE) ====================
    {
      id: "g01",
      before: "",
      verbal: "Swimming",
      after: " is my favorite summer sport.",
      answer: "gerund",
      difficulty: 1,
      xrayTest: 'Replace with "it": "It is my favorite summer sport." \u2713 \u2192 Acts as a NOUN!',
      tipOnWrong: '"Swimming" is the subject of the sentence \u2014 swap in "it" to spot a Gerund!'
    },
    {
      id: "g02",
      before: "She enjoys ",
      verbal: "painting",
      after: " watercolor landscapes.",
      answer: "gerund",
      difficulty: 1,
      xrayTest: 'Replace with "it": "She enjoys it." \u2713 \u2192 Direct object NOUN!',
      tipOnWrong: '"painting" answers "enjoys what?" \u2014 a verb-in-disguise acting as a noun is a Gerund!'
    },
    {
      id: "g03",
      before: "Before ",
      verbal: "leaving",
      after: ", lock the evidence locker.",
      answer: "gerund",
      difficulty: 2,
      xrayTest: 'Object of "before": "Before it, lock the locker." \u2713 \u2192 NOUN role!',
      tipOnWrong: 'After a preposition like "Before", an -ing word acting as a noun is a Gerund!'
    },
    {
      id: "g04",
      before: "His biggest hobby is ",
      verbal: "collecting",
      after: " vintage badges.",
      answer: "gerund",
      difficulty: 2,
      xrayTest: 'Replace with "it": "His biggest hobby is it." \u2713 \u2192 Predicate NOUN!',
      tipOnWrong: '"collecting" names the hobby (a thing!), so it wears the Gerund noun disguise.'
    },
    {
      id: "g05",
      before: "",
      verbal: "Whispering",
      after: " in the library broke the silence.",
      answer: "gerund",
      difficulty: 2,
      isMixUp: true,
      scrambledClue: "DECOY ALERT: Looks like a describer? Scan with X-Ray!",
      xrayTest: 'Replace with "it": "It broke the silence." \u2713 \u2192 Subject NOUN!',
      tipOnWrong: 'Sneaky mix-up! Here "Whispering" is the subject doing the breaking \u2014 Gerund!'
    },
    {
      id: "g06",
      before: "Detective Maya practiced ",
      verbal: "decoding",
      after: " secret ciphers.",
      answer: "gerund",
      difficulty: 1,
      xrayTest: 'Replace with "it": "Maya practiced it." \u2713 \u2192 Direct object NOUN!',
      tipOnWrong: '"decoding" is the thing Maya practiced \u2014 that makes it a Gerund!'
    },
    {
      id: "g07",
      before: "They talked about ",
      verbal: "traveling",
      after: " to the coast.",
      answer: "gerund",
      difficulty: 1,
      xrayTest: 'Object of "about": "They talked about it." \u2713 \u2192 NOUN role!',
      tipOnWrong: 'Follows the preposition "about" as a thing they discussed \u2014 Gerund!'
    },
    {
      id: "g08",
      before: "",
      verbal: "Sketching",
      after: " suspects requires a sharp eye.",
      answer: "gerund",
      difficulty: 1,
      xrayTest: 'Replace with "it": "It requires a sharp eye." \u2713 \u2192 Subject NOUN!',
      tipOnWrong: '"Sketching" is the subject of "requires" \u2014 swap in "it" for a Gerund!'
    },
    {
      id: "g09",
      before: "We finished ",
      verbal: "dusting",
      after: " the vault for prints.",
      answer: "gerund",
      difficulty: 2,
      xrayTest: 'Replace with "it": "We finished it." \u2713 \u2192 Direct object NOUN!',
      tipOnWrong: '"dusting" names what we finished \u2014 a classic Gerund!'
    },
    {
      id: "g10",
      before: "Without ",
      verbal: "hesitating",
      after: ", the owl opened the dossier.",
      answer: "gerund",
      difficulty: 2,
      xrayTest: 'Object of "Without": "Without it, the owl opened..." \u2713 \u2192 NOUN!',
      tipOnWrong: 'After "Without", "hesitating" acts as a noun \u2014 send it to the Gerund Vault!'
    },
    {
      id: "g11",
      before: "",
      verbal: "Running",
      after: " every morning builds stamina.",
      answer: "gerund",
      difficulty: 2,
      isMixUp: true,
      scrambledClue: 'MIX-UP! Compare with "Running water" \u2014 check the role!',
      xrayTest: 'Replace with "it": "It builds stamina." \u2713 \u2192 Subject NOUN!',
      tipOnWrong: 'Tricky twin! "Running" here is the subject activity ("It builds stamina") \u2014 Gerund!'
    },
    {
      id: "g12",
      before: "",
      verbal: "Baking",
      after: " sourdough became his weekend mission.",
      answer: "gerund",
      difficulty: 1,
      xrayTest: 'Replace with "it": "It became his mission." \u2713 \u2192 Subject NOUN!',
      tipOnWrong: '"Baking" is the subject of "became", acting as a noun \u2014 Gerund!'
    },
    {
      id: "g13",
      before: "Thank you for ",
      verbal: "solving",
      after: " the mystery so fast.",
      answer: "gerund",
      difficulty: 2,
      xrayTest: 'Object of "for": "Thank you for it." \u2713 \u2192 NOUN role!',
      tipOnWrong: 'Right after "for", "solving" names the action you are thanked for \u2014 Gerund!'
    },
    {
      id: "g14",
      before: "",
      verbal: "Juggling",
      after: " three clues at once is tricky.",
      answer: "gerund",
      difficulty: 2,
      xrayTest: 'Replace with "it": "It is tricky." \u2713 \u2192 Subject NOUN!',
      tipOnWrong: '"Juggling" is the subject of "is tricky" \u2014 passes the "it" test \u2192 Gerund!'
    },
    {
      id: "g15",
      before: "The witness admitted ",
      verbal: "hiding",
      after: " the golden key.",
      answer: "gerund",
      difficulty: 3,
      isMixUp: true,
      scrambledClue: 'SCRAMBLED FILE: Is "hiding" describing the key or naming an act?',
      xrayTest: 'Replace with "it": "The witness admitted it." \u2713 \u2192 Object NOUN!',
      tipOnWrong: 'The witness admitted the act of hiding ("admitted it") \u2014 that is a Gerund!'
    },
    {
      id: "g16",
      before: "",
      verbal: "Singing",
      after: " off-key startled the alley cats.",
      answer: "gerund",
      difficulty: 3,
      xrayTest: 'Replace with "it": "It startled the alley cats." \u2713 \u2192 Subject NOUN!',
      tipOnWrong: '"Singing" is the subject that startled the cats \u2014 Gerund!'
    },
    // ==================== PARTICIPLES (ADJECTIVE DISGUISE) ====================
    {
      id: "p01",
      before: "The ",
      verbal: "barking",
      after: " dog alerted the night guard.",
      answer: "participle",
      difficulty: 1,
      xrayTest: 'Describes a noun? "barking" modifies "dog" \u2713 \u2192 Acts as ADJECTIVE!',
      tipOnWrong: '"barking" tells us WHICH dog \u2014 a verbal acting as an adjective is a Participle!'
    },
    {
      id: "p02",
      before: "A ",
      verbal: "flickering",
      after: " lantern lit the dusty hallway.",
      answer: "participle",
      difficulty: 1,
      xrayTest: 'Describes a noun? "flickering" modifies "lantern" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"flickering" describes the lantern! Adjectives in verbal disguise are Participles.'
    },
    {
      id: "p03",
      before: "She picked up the ",
      verbal: "shattered",
      after: " magnifying glass.",
      answer: "participle",
      difficulty: 1,
      xrayTest: 'Past participle: "shattered" describes "glass" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: 'Participles can end in -ed too! "shattered" describes the glass \u2192 Participle!'
    },
    {
      id: "p04",
      before: "The ",
      verbal: "glowing",
      after: " clues revealed a hidden message.",
      answer: "participle",
      difficulty: 1,
      xrayTest: 'Describes a noun? "glowing" modifies "clues" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"glowing" describes the noun "clues" \u2014 route it to the Participle Vault!'
    },
    {
      id: "p05",
      before: "",
      verbal: "Exhausted",
      after: " by the chase, the runner sat down.",
      answer: "participle",
      difficulty: 2,
      isMixUp: true,
      scrambledClue: 'DECOY ALERT: Starts the sentence! Does it describe "runner"?',
      xrayTest: 'Describes a noun? "Exhausted" modifies "runner" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: 'Intro participial phrase! "Exhausted" describes the runner \u2192 Participle!'
    },
    {
      id: "p06",
      before: "Watch out for that ",
      verbal: "creaking",
      after: " door near the vault.",
      answer: "participle",
      difficulty: 1,
      xrayTest: 'Describes a noun? "creaking" modifies "door" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"creaking" describes the door, not a thing by itself \u2014 Participle!'
    },
    {
      id: "p07",
      before: "The ",
      verbal: "stolen",
      after: " blueprint was taped under the desk.",
      answer: "participle",
      difficulty: 2,
      xrayTest: 'Past participle: "stolen" describes "blueprint" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"stolen" is an irregular past participle modifying "blueprint" \u2192 Participle!'
    },
    {
      id: "p08",
      before: "",
      verbal: "Running",
      after: " water echoed through the old pipes.",
      answer: "participle",
      difficulty: 2,
      isMixUp: true,
      scrambledClue: 'MIX-UP! Can you say "It water"? Check what "Running" describes!',
      xrayTest: 'Describes a noun? "Running" modifies "water" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: 'Gotcha! You cannot say "It water" \u2014 "Running" describes the water \u2192 Participle!'
    },
    {
      id: "p09",
      before: "A ",
      verbal: "smiling",
      after: " suspect rarely fools Inspector Quill.",
      answer: "participle",
      difficulty: 1,
      xrayTest: 'Describes a noun? "smiling" modifies "suspect" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"smiling" describes the suspect \u2014 that is the Participle adjective disguise!'
    },
    {
      id: "p10",
      before: "",
      verbal: "Frozen",
      after: " in surprise, Leo dropped his notebook.",
      answer: "participle",
      difficulty: 3,
      xrayTest: 'Describes a noun? "Frozen" modifies "Leo" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"Frozen" tells us how Leo looked \u2014 a past Participle describing a noun!'
    },
    {
      id: "p11",
      before: "The ",
      verbal: "cracked",
      after: " teacup held a tiny folded note.",
      answer: "participle",
      difficulty: 1,
      xrayTest: 'Describes a noun? "cracked" modifies "teacup" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"cracked" describes the teacup \u2014 Participle!'
    },
    {
      id: "p12",
      before: "",
      verbal: "Whispering",
      after: " winds rattled the academy shutters.",
      answer: "participle",
      difficulty: 3,
      isMixUp: true,
      scrambledClue: 'MIX-UP! Is "Whispering" a noun or describing "winds"?',
      xrayTest: 'Describes a noun? "Whispering" modifies "winds" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: 'Sneaky twin! Here "Whispering" describes "winds" (not "It winds") \u2192 Participle!'
    },
    {
      id: "p13",
      before: "The ",
      verbal: "painted",
      after: " mask hung on the brass coat rack.",
      answer: "participle",
      difficulty: 2,
      xrayTest: 'Describes a noun? "painted" modifies "mask" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"painted" describes the mask \u2014 Participle!'
    },
    {
      id: "p14",
      before: "",
      verbal: "Barking",
      after: " loudly, the terrier chased the shadow.",
      answer: "participle",
      difficulty: 3,
      isMixUp: true,
      scrambledClue: "SCRAMBLED FILE: Comma after the phrase \u2014 who is barking?",
      xrayTest: 'Describes a noun? "Barking loudly" modifies "terrier" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"Barking loudly" describes the terrier \u2014 a participial phrase \u2192 Participle!'
    },
    {
      id: "p15",
      before: "The ",
      verbal: "bubbling",
      after: " potion turned bright emerald green.",
      answer: "participle",
      difficulty: 2,
      xrayTest: 'Describes a noun? "bubbling" modifies "potion" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"bubbling" modifies "potion" \u2014 Participle!'
    },
    {
      id: "p16",
      before: "",
      verbal: "Hidden",
      after: " behind the clock, the switch clicked open.",
      answer: "participle",
      difficulty: 3,
      xrayTest: 'Describes a noun? "Hidden" modifies "switch" \u2713 \u2192 ADJECTIVE!',
      tipOnWrong: '"Hidden" describes the switch \u2014 past Participle!'
    },
    // ==================== INFINITIVES (TO + BASE VERB) ====================
    {
      id: "i01",
      before: "She loves ",
      verbal: "to read",
      after: " detective novels at night.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("read") \u2713 \u2192 Infinitive acting as a noun!',
      tipOnWrong: '"to + base verb" ("to read") is always an Infinitive!'
    },
    {
      id: "i02",
      before: "",
      verbal: "To solve",
      after: " the puzzle, check the brass dial.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("solve") \u2713 \u2192 Infinitive acting as an adverb!',
      tipOnWrong: '"To solve" is "to + base verb" explaining why \u2014 Infinitive Vault!'
    },
    {
      id: "i03",
      before: "He has a secret plan ",
      verbal: "to test",
      after: " tomorrow.",
      answer: "infinitive",
      difficulty: 2,
      xrayTest: '"to" + base verb ("test") \u2713 \u2192 Infinitive describing "plan"!',
      tipOnWrong: 'Even when it describes a noun, "to + base verb" ("to test") is an Infinitive!'
    },
    {
      id: "i04",
      before: "Our mission is ",
      verbal: "to unmask",
      after: " every verbal.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("unmask") \u2713 \u2192 Infinitive acting as a noun!',
      tipOnWrong: 'Spot "to + base verb" ("to unmask")? Straight to the Infinitive Vault!'
    },
    {
      id: "i05",
      before: "They hurried ",
      verbal: "to catch",
      after: " the last express train.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("catch") \u2713 \u2192 Infinitive explaining why!',
      tipOnWrong: '"to catch" is "to + base verb" \u2014 classic Infinitive!'
    },
    {
      id: "i06",
      before: "",
      verbal: "To hesitate",
      after: " now could cost us the case.",
      answer: "infinitive",
      difficulty: 2,
      isMixUp: true,
      scrambledClue: "DECOY ALERT: Acting as the subject! Is it -ing or to + verb?",
      xrayTest: '"to" + base verb ("hesitate") \u2713 \u2192 Infinitive as subject!',
      tipOnWrong: 'Both gerunds and infinitives can be subjects \u2014 "To hesitate" is "to + verb" \u2192 Infinitive!'
    },
    {
      id: "i07",
      before: "I brought a lantern ",
      verbal: "to light",
      after: " the corridor.",
      answer: "infinitive",
      difficulty: 2,
      xrayTest: '"to" + base verb ("light") \u2713 \u2192 Infinitive showing purpose!',
      tipOnWrong: '"to light" = "to" + action verb "light" \u2192 Infinitive!'
    },
    {
      id: "i08",
      before: "The rookie wanted ",
      verbal: "to inspect",
      after: " the top hat.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("inspect") \u2713 \u2192 Infinitive as direct object!',
      tipOnWrong: '"to inspect" is "to + base verb" \u2014 Infinitive Vault!'
    },
    {
      id: "i09",
      before: "She studied hard ",
      verbal: "to earn",
      after: " her gold badge.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("earn") \u2713 \u2192 Infinitive acting as adverb!',
      tipOnWrong: '"to earn" combines "to" + base verb \u2014 Infinitive!'
    },
    {
      id: "i10",
      before: "There is still one more clue ",
      verbal: "to decode",
      after: ".",
      answer: "infinitive",
      difficulty: 2,
      isMixUp: true,
      scrambledClue: 'MIX-UP! Describes "clue", but check its form: to + verb!',
      xrayTest: '"to" + base verb ("decode") \u2713 \u2192 Infinitive acting as adjective!',
      tipOnWrong: 'Tricky! Infinitives are versatile \u2014 "to decode" describes "clue" using "to + verb" \u2192 Infinitive!'
    },
    {
      id: "i11",
      before: "",
      verbal: "To win",
      after: " the trophy requires steady focus.",
      answer: "infinitive",
      difficulty: 2,
      xrayTest: '"to" + base verb ("win") \u2713 \u2192 Infinitive as subject!',
      tipOnWrong: '"To win" is "to + base verb" acting as the subject \u2014 Infinitive!'
    },
    {
      id: "i12",
      before: "He forgot ",
      verbal: "to lock",
      after: " the disguise cabinet.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("lock") \u2713 \u2192 Infinitive as object!',
      tipOnWrong: '"to lock" is "to + base verb" \u2014 Infinitive!'
    },
    {
      id: "i13",
      before: "We need a ladder ",
      verbal: "to reach",
      after: " the high shelf.",
      answer: "infinitive",
      difficulty: 2,
      xrayTest: '"to" + base verb ("reach") \u2713 \u2192 Infinitive showing purpose!',
      tipOnWrong: '"to reach" = "to" + base verb \u2192 Infinitive Vault!'
    },
    {
      id: "i14",
      before: "The suspect tried ",
      verbal: "to escape",
      after: " through the alley.",
      answer: "infinitive",
      difficulty: 1,
      xrayTest: '"to" + base verb ("escape") \u2713 \u2192 Infinitive as direct object!',
      tipOnWrong: '"to escape" is "to + base verb" \u2014 Infinitive!'
    },
    {
      id: "i15",
      before: "It is wise ",
      verbal: "to double-check",
      after: " every witness.",
      answer: "infinitive",
      difficulty: 3,
      xrayTest: '"to" + base verb ("double-check") \u2713 \u2192 Infinitive!',
      tipOnWrong: '"to double-check" is "to + base verb" \u2014 route to Infinitive!'
    },
    {
      id: "i16",
      before: "She paused ",
      verbal: "to listen",
      after: " for footsteps upstairs.",
      answer: "infinitive",
      difficulty: 2,
      xrayTest: '"to" + base verb ("listen") \u2713 \u2192 Infinitive acting as adverb!',
      tipOnWrong: '"to listen" is "to + base verb" explaining why she paused \u2014 Infinitive!'
    }
  ];
  function getShiftConfig(shift) {
    if (shift <= 1) {
      return {
        shift: 1,
        cardsPerShift: 8,
        timeLimitSec: 95,
        conveyorSpeed: 0.058,
        mixUpChance: 0.15,
        maxDifficulty: 2
      };
    }
    if (shift === 2) {
      return {
        shift: 2,
        cardsPerShift: 9,
        timeLimitSec: 90,
        conveyorSpeed: 0.072,
        mixUpChance: 0.3,
        maxDifficulty: 3
      };
    }
    return {
      shift,
      cardsPerShift: 10,
      timeLimitSec: Math.max(68, 88 - (shift - 3) * 4),
      conveyorSpeed: Math.min(0.115, 0.084 + (shift - 3) * 8e-3),
      mixUpChance: Math.min(0.5, 0.38 + (shift - 3) * 0.05),
      maxDifficulty: 3
    };
  }
  function buildShiftDeck(config) {
    const pool = SENTENCE_BANK.filter((s) => s.difficulty <= config.maxDifficulty);
    const byType = {
      gerund: pool.filter((s) => s.answer === "gerund"),
      participle: pool.filter((s) => s.answer === "participle"),
      infinitive: pool.filter((s) => s.answer === "infinitive")
    };
    const shuffle = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    byType.gerund = shuffle(byType.gerund);
    byType.participle = shuffle(byType.participle);
    byType.infinitive = shuffle(byType.infinitive);
    const deck = [];
    const types = ["gerund", "participle", "infinitive"];
    for (let i = 0; i < config.cardsPerShift; i++) {
      const type = types[i % 3];
      const bucket = byType[type];
      const picked = bucket.pop() ?? SENTENCE_BANK.find((s) => s.answer === type);
      deck.push(picked);
    }
    return shuffle(deck);
  }
  var MENTOR_QUIPS = {
    welcome: [
      "Eyes sharp, Inspector! Unmask those verbals before they slip off the belt!",
      'Remember: Gerunds = Nouns ("it"), Participles = Adjectives, Infinitives = "to + verb"!',
      "Tap X-Ray or press SPACE anytime to test a suspect's disguise!"
    ],
    correct: [
      "Bullseye! That verbal's disguise is blown wide open!",
      "CLANK! Vault sealed \u2014 another crafty verbal unmasked!",
      "Textbook sleuthing, Inspector! Keep that streak rolling!",
      "Aha! Not even a fake mustache can fool your grammar radar!",
      "Splendid deduction! The Academy badge shines brighter already!"
    ],
    streak: [
      "WHOA! Look at that detective streak! You're on fire!",
      "Unstoppable! The verbals are trembling in their costumes!",
      "Master Inspector energy! Zero disguises getting past you!"
    ],
    xray: [
      "X-Ray Lens engaged! Check the role test on the dossier!",
      "Scanning verbal DNA... read the blueprint clue!"
    ],
    mixup: [
      "Careful! A Mix-Up suspect just rolled in \u2014 shine the X-Ray Lens!",
      "Ooh, a sneaky twin disguise! Check its job in the sentence!"
    ],
    missedBelt: [
      "Yikes! That dossier slipped off the conveyor! Sort faster next time!",
      "Whoops! A verbal escaped the belt \u2014 stay sharp!"
    ]
  };
  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // src/scenes/WorkshopScene.ts
  var WorkshopScene = class extends import_phaser.default.Scene {
    callbacks;
    // Screen & run state
    screen = "title";
    paused = false;
    shift = 1;
    shiftConfig = getShiftConfig(1);
    deck = [];
    deckCursor = 0;
    score = 0;
    streak = 0;
    bestStreak = 0;
    correctCount = 0;
    wrongCount = 0;
    lives = 3;
    timeLeft = 95;
    xrayActive = false;
    spawnCooldown = 0;
    isCoarsePointer = false;
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    hudH = 54;
    beltY = 330;
    beltH = 148;
    beltLeftX = 40;
    beltRightX = 1240;
    vaultY = 570;
    // World display objects
    bgImage;
    bgDimmer;
    beltFrameGfx;
    beltTile;
    dangerGateGfx;
    gears = [];
    // HUD objects
    hudBarGfx;
    hudShiftText;
    hudCasesText;
    hudTimerText;
    hudScoreText;
    hudStreakText;
    xrayBtnContainer;
    xrayBtnBg;
    xrayBtnText;
    helpBtnContainer;
    helpBtnBg;
    helpBtnText;
    muteBtnContainer;
    muteBtnBg;
    muteBtnText;
    // Mentor objects
    mentorContainer;
    mentorSprite;
    mentorFrameGfx;
    bubbleGfx;
    bubbleText;
    currentMentorMessage = "";
    // Vaults & active dossier & X-ray lens
    vaults = [];
    activeDossier = null;
    xrayLensSprite;
    xrayBeamGfx;
    sparkEmitterTexReady = false;
    conveyorTickAccum = 0;
    idleDemoPhase = 0;
    // Bound resize handler for clean shutdown
    resizeHandler;
    constructor() {
      super({ key: "WorkshopScene" });
    }
    setCallbacks(callbacks) {
      this.callbacks = callbacks;
    }
    init() {
      this.screen = "title";
      this.paused = false;
      this.xrayActive = false;
      this.activeDossier = null;
      this.vaults = [];
      this.gears = [];
      this.spawnCooldown = 0;
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
    }
    preload() {
      this.load.image("workshop_bg", "assets/backgrounds/workshop_bg.png");
      this.load.spritesheet("mentor_sheet", "assets/sprites/mentor_sheet_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.image("vault_gerund", "assets/sprites/vault_gerund.png");
      this.load.image("vault_participle", "assets/sprites/vault_participle.png");
      this.load.image("vault_infinitive", "assets/sprites/vault_infinitive.png");
      this.load.image("xray_lens", "assets/sprites/xray_lens.png");
      this.load.image("brass_gear", "assets/sprites/brass_gear.png");
    }
    create() {
      this.viewW = this.scale.width;
      this.viewH = this.scale.height;
      this.ensureProceduralTextures();
      this.createWorld();
      this.createVaults();
      this.createMentor();
      this.createHud();
      this.createXrayLens();
      this.bindInputs();
      this.layout(this.viewW, this.viewH);
      this.resizeHandler = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.destroyActiveDossier();
      });
      this.setMentorState(0, pickRandom(MENTOR_QUIPS.welcome));
      this.callbacks?.onSceneReady();
    }
    ensureProceduralTextures() {
      if (!this.textures.exists("belt_chevron_tex")) {
        const canvasTex = this.textures.createCanvas("belt_chevron_tex", 128, 128);
        if (canvasTex) {
          const ctx = canvasTex.getContext();
          ctx.fillStyle = "#252f3f";
          ctx.fillRect(0, 0, 128, 128);
          ctx.fillStyle = "#1e2736";
          for (let x = 0; x < 128; x += 32) {
            ctx.fillRect(x, 0, 14, 128);
          }
          ctx.strokeStyle = "rgba(217, 179, 108, 0.28)";
          ctx.lineWidth = 6;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          for (const offset of [0, 64]) {
            ctx.beginPath();
            ctx.moveTo(offset + 12, 22);
            ctx.lineTo(offset + 38, 64);
            ctx.lineTo(offset + 12, 106);
            ctx.stroke();
          }
          ctx.fillStyle = "#8b6a37";
          for (let x = 16; x < 128; x += 32) {
            ctx.beginPath();
            ctx.arc(x, 10, 3.5, 0, Math.PI * 2);
            ctx.arc(x, 118, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          canvasTex.refresh();
        }
      }
      if (!this.textures.exists("spark_dot")) {
        const sparkTex = this.textures.createCanvas("spark_dot", 16, 16);
        if (sparkTex) {
          const ctx = sparkTex.getContext();
          const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
          grad.addColorStop(0, "#fffbeb");
          grad.addColorStop(0.5, "#fbbf24");
          grad.addColorStop(1, "rgba(251, 191, 36, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 16, 16);
          sparkTex.refresh();
        }
      }
      this.sparkEmitterTexReady = true;
    }
    createWorld() {
      this.bgImage = this.add.image(0, 0, "workshop_bg").setDepth(0);
      this.bgDimmer = this.add.rectangle(0, 0, this.viewW, this.viewH, 725536, 0.34).setOrigin(0, 0).setDepth(1);
      this.beltFrameGfx = this.add.graphics().setDepth(2);
      this.beltTile = this.add.tileSprite(0, 0, 1e3, 120, "belt_chevron_tex").setDepth(3);
      for (let i = 0; i < 4; i++) {
        const gear = this.add.image(0, 0, "brass_gear").setDepth(4);
        this.gears.push(gear);
      }
      this.dangerGateGfx = this.add.graphics().setDepth(5);
    }
    createVaults() {
      const order = ["gerund", "participle", "infinitive"];
      for (const type of order) {
        const meta = VAULT_META[type];
        const container = this.add.container(0, 0).setDepth(12);
        const plate = this.add.graphics();
        const doorSprite = this.add.image(0, 0, meta.textureKey).setOrigin(0.5);
        const titleText = this.add.text(0, 0, `${meta.keyHint} \u2022 ${meta.label}`, {
          fontFamily: "LilitaOne, sans-serif",
          fontSize: "20px",
          color: "#ffffff",
          stroke: "#0f172a",
          strokeThickness: 4
        }).setOrigin(0.5);
        const subText = this.add.text(0, 0, meta.roleTag, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "13px",
          color: "#f8fafc",
          stroke: "#0f172a",
          strokeThickness: 3
        }).setOrigin(0.5);
        const stampContainer = this.add.container(0, 0).setAlpha(0);
        const stampBg = this.add.graphics();
        const stampText = this.add.text(0, 0, meta.stampWord, {
          fontFamily: "LilitaOne, sans-serif",
          fontSize: "22px",
          color: "#fef08a",
          stroke: "#7c2d12",
          strokeThickness: 5
        }).setOrigin(0.5);
        stampContainer.add([stampBg, stampText]);
        const hitZone = this.add.zone(0, 0, 200, 120).setInteractive({ useHandCursor: true });
        container.add([plate, doorSprite, titleText, subText, stampContainer, hitZone]);
        const node = {
          type,
          container,
          plate,
          doorSprite,
          titleText,
          subText,
          stampContainer,
          stampBg,
          stampText,
          hitZone,
          x: 0,
          y: 0,
          w: 200,
          h: 120,
          hovered: false
        };
        hitZone.on("pointerover", () => {
          node.hovered = true;
          this.drawVaultPlate(node, true);
        });
        hitZone.on("pointerout", () => {
          node.hovered = false;
          this.drawVaultPlate(node, false);
        });
        hitZone.on("pointerdown", () => {
          gameAudio.unlockAndStartBgm();
          if (this.screen === "playing" && !this.paused) {
            this.routeActiveCard(type);
          }
        });
        this.vaults.push(node);
      }
    }
    createMentor() {
      this.mentorContainer = this.add.container(0, 0).setDepth(18);
      this.mentorFrameGfx = this.add.graphics();
      this.mentorSprite = this.add.sprite(0, 0, "mentor_sheet", 0).setOrigin(0.5, 1);
      this.bubbleGfx = this.add.graphics();
      this.bubbleText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        color: "#1e293b",
        wordWrap: { width: 420 },
        lineSpacing: 3
      }).setOrigin(0, 0.5);
      this.mentorContainer.add([
        this.mentorFrameGfx,
        this.mentorSprite,
        this.bubbleGfx,
        this.bubbleText
      ]);
    }
    createHud() {
      this.hudBarGfx = this.add.graphics().setDepth(30);
      const monoStyle = {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        color: "#fef3c7"
      };
      this.hudShiftText = this.add.text(0, 0, "SHIFT 1", monoStyle).setOrigin(0, 0.5).setDepth(31);
      this.hudCasesText = this.add.text(0, 0, "CASES 0/8", monoStyle).setOrigin(0, 0.5).setDepth(31);
      this.hudTimerText = this.add.text(0, 0, "01:35", { ...monoStyle, color: "#38bdf8" }).setOrigin(0, 0.5).setDepth(31);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", { ...monoStyle, color: "#fde047" }).setOrigin(0, 0.5).setDepth(31);
      this.hudStreakText = this.add.text(0, 0, "x0", { ...monoStyle, color: "#fb923c" }).setOrigin(1, 0.5).setDepth(31);
      this.xrayBtnContainer = this.add.container(0, 0).setDepth(32);
      this.xrayBtnBg = this.add.graphics();
      this.xrayBtnText = this.add.text(0, 0, "X-RAY", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "16px",
        color: "#ecfeff"
      }).setOrigin(0.5);
      this.xrayBtnContainer.add([this.xrayBtnBg, this.xrayBtnText]);
      this.helpBtnContainer = this.add.container(0, 0).setDepth(32);
      this.helpBtnBg = this.add.graphics();
      this.helpBtnText = this.add.text(0, 0, "?", {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "18px",
        color: "#fef3c7"
      }).setOrigin(0.5);
      this.helpBtnContainer.add([this.helpBtnBg, this.helpBtnText]);
      this.muteBtnContainer = this.add.container(0, 0).setDepth(32);
      this.muteBtnBg = this.add.graphics();
      this.muteBtnText = this.add.text(0, 0, "SFX ON", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#fef3c7"
      }).setOrigin(0.5);
      this.muteBtnContainer.add([this.muteBtnBg, this.muteBtnText]);
    }
    createXrayLens() {
      this.xrayBeamGfx = this.add.graphics().setDepth(24);
      this.xrayLensSprite = this.add.image(0, 0, "xray_lens").setDepth(25).setAlpha(0).setOrigin(0.42, 0.42);
    }
    bindInputs() {
      this.input.keyboard?.on("keydown", (event) => {
        if (this.screen !== "playing" || this.paused) return;
        gameAudio.unlockAndStartBgm();
        if (event.key === "1") {
          this.routeActiveCard("gerund");
        } else if (event.key === "2") {
          this.routeActiveCard("participle");
        } else if (event.key === "3") {
          this.routeActiveCard("infinitive");
        } else if (event.code === "Space" || event.key === "x" || event.key === "X") {
          event.preventDefault();
          this.toggleXray();
        }
      });
      this.input.on(
        "drag",
        (_pointer, gameObject, dragX, dragY) => {
          const card = this.activeDossier;
          if (!card || card.resolving || gameObject !== card.hitZone) return;
          card.dragging = true;
          card.container.setPosition(dragX, dragY);
          card.container.setScale(1.03);
          this.highlightVaultUnderPoint(dragX, dragY);
        }
      );
      this.input.on(
        "dragend",
        (_pointer, gameObject) => {
          const card = this.activeDossier;
          if (!card || card.resolving || gameObject !== card.hitZone) return;
          const dropX = card.container.x;
          const dropY = card.container.y;
          const targetVault = this.findVaultAtPoint(dropX, dropY);
          card.dragging = false;
          this.clearVaultHoverHighlights();
          if (targetVault) {
            this.routeActiveCard(targetVault.type);
          } else {
            const beltX = this.getCardBeltX(card.progress, card.width);
            this.tweens.add({
              targets: card.container,
              x: beltX,
              y: this.beltY,
              scale: 1,
              duration: 180,
              ease: "Back.easeOut"
            });
          }
        }
      );
    }
    // ==================== PUBLIC CONTROL API ====================
    startShift(shiftNumber = 1) {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx("click");
      this.shift = Math.max(1, shiftNumber);
      this.shiftConfig = getShiftConfig(this.shift);
      this.deck = buildShiftDeck(this.shiftConfig);
      this.deckCursor = 0;
      this.score = this.shift === 1 ? 0 : this.score;
      this.streak = 0;
      this.bestStreak = 0;
      this.correctCount = 0;
      this.wrongCount = 0;
      this.lives = 3;
      this.timeLeft = this.shiftConfig.timeLimitSec;
      this.xrayActive = false;
      this.screen = "playing";
      this.paused = false;
      this.spawnCooldown = 0.25;
      this.destroyActiveDossier();
      this.updateHudTexts();
      this.drawXrayButton();
      this.setMentorState(
        0,
        this.shift === 1 ? pickRandom(MENTOR_QUIPS.welcome) : `Shift ${this.shift} started! Conveyor speed increased \u2014 stay sharp!`
      );
    }
    setPaused(p) {
      this.paused = p;
    }
    toggleXray(force) {
      if (this.screen !== "playing") return;
      const next = typeof force === "boolean" ? force : !this.xrayActive;
      if (next === this.xrayActive) return;
      this.xrayActive = next;
      gameAudio.playSfx("xray");
      this.drawXrayButton();
      this.refreshActiveCardClue();
      if (this.xrayActive) {
        this.setMentorState(3, pickRandom(MENTOR_QUIPS.xray));
      }
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        shift: this.shift,
        streak: this.streak,
        bestStreak: this.bestStreak,
        correct: this.correctCount,
        totalCards: this.shiftConfig.cardsPerShift,
        cardsRemaining: Math.max(0, this.deck.length - this.deckCursor) + (this.activeDossier && !this.activeDossier.resolving ? 1 : 0),
        timeLeft: Math.max(0, Math.round(this.timeLeft * 10) / 10),
        xrayActive: this.xrayActive,
        activeCardId: this.activeDossier?.item.id ?? null,
        activeCardAnswer: this.activeDossier?.item.answer ?? null,
        player: {
          score: this.score,
          streak: this.streak,
          lives: this.lives
        }
      };
    }
    stepSimulation(dtSeconds) {
      const dt = Math.min(0.1, Math.max(0, dtSeconds));
      const beltSpeedPx = this.screen === "playing" && !this.paused ? 95 + this.shift * 14 : 38;
      this.beltTile.tilePositionX -= beltSpeedPx * dt;
      const gearRot = beltSpeedPx / 48 * dt;
      for (let i = 0; i < this.gears.length; i++) {
        this.gears[i].rotation += i % 2 === 0 ? gearRot : -gearRot;
      }
      if (this.screen !== "playing" || this.paused) {
        this.idleDemoPhase += dt;
        this.xrayLensSprite.setAlpha(0);
        this.xrayBeamGfx.clear();
        return;
      }
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.finishShift(true);
        return;
      }
      if (!this.activeDossier) {
        this.spawnCooldown -= dt;
        if (this.spawnCooldown <= 0) {
          if (this.deckCursor < this.deck.length) {
            this.spawnNextDossier();
          } else {
            this.finishShift(false);
            return;
          }
        }
      } else if (!this.activeDossier.dragging && !this.activeDossier.resolving) {
        const slowFactor = this.xrayActive ? 0.58 : 1;
        this.activeDossier.progress += this.shiftConfig.conveyorSpeed * slowFactor * dt;
        const targetX = this.getCardBeltX(this.activeDossier.progress, this.activeDossier.width);
        this.activeDossier.container.setPosition(targetX, this.beltY);
        this.conveyorTickAccum += dt * (this.xrayActive ? 0.6 : 1);
        if (this.conveyorTickAccum >= 1.1) {
          this.conveyorTickAccum = 0;
          gameAudio.playSfx("conveyor_tick", { volume: 0.25, jitter: 0.08 });
        }
        if (this.activeDossier.progress >= 1) {
          this.handleBeltMiss();
        }
      }
      this.updateXrayLensVisual(dt);
      this.updateHudTexts();
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    // ==================== DOSSIER CARDS & SORTING ====================
    spawnNextDossier() {
      const item = this.deck[this.deckCursor];
      const indexInShift = this.deckCursor + 1;
      this.deckCursor += 1;
      const compact = this.viewH < 480 || this.viewW < 760;
      const cardW = Math.min(540, Math.max(320, Math.round(this.viewW * (compact ? 0.58 : 0.44))));
      const cardH = compact ? 104 : 134;
      const container = this.add.container(this.beltLeftX, this.beltY).setDepth(20);
      const xrayGlow = this.add.graphics();
      const bg = this.add.graphics();
      bg.fillStyle(16643554, 1);
      bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
      bg.lineStyle(3, item.isMixUp ? 14427686 : 9594926, 1);
      bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 14);
      bg.fillStyle(11829820, 1);
      bg.fillRoundedRect(-cardW / 2 + 16, -cardH / 2 - 6, 98, 12, 5);
      const caseLabel = this.add.text(-cardW / 2 + 16, -cardH / 2 + 11, `CASE #${String(indexInShift).padStart(2, "0")}`, {
        fontFamily: "SpaceMono, monospace",
        fontSize: compact ? "11px" : "12px",
        color: "#78350f"
      }).setOrigin(0, 0);
      const mixupBadge = this.add.text(cardW / 2 - 14, -cardH / 2 + 10, item.isMixUp ? "MIX-UP!" : "SUSPECT", {
        fontFamily: "SpaceMono, monospace",
        fontSize: compact ? "10px" : "11px",
        color: item.isMixUp ? "#ffffff" : "#475569",
        backgroundColor: item.isMixUp ? "#dc2626" : "#e2d4b7",
        padding: { x: 6, y: 2 }
      }).setOrigin(1, 0);
      const sentenceContainer = this.add.container(0, compact ? -4 : -8);
      const fontSize = compact ? 15 : 19;
      const { verbalX, verbalY } = this.buildHighlightedSentence(
        sentenceContainer,
        item,
        cardW - 32,
        fontSize
      );
      const clueH = compact ? 28 : 34;
      const clueY = cardH / 2 - clueH / 2 - 6;
      const clueBarBg = this.add.graphics();
      const clueText = this.add.text(0, clueY, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: compact ? "11.5px" : "13px",
        color: "#334155",
        align: "center",
        wordWrap: { width: cardW - 28 }
      }).setOrigin(0.5);
      const hitZone = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(hitZone);
      hitZone.on("pointerover", () => {
        if (!this.isCoarsePointer && this.screen === "playing" && !this.xrayActive) {
          this.toggleXray(true);
        }
      });
      container.add([
        xrayGlow,
        bg,
        caseLabel,
        mixupBadge,
        sentenceContainer,
        clueBarBg,
        clueText,
        hitZone
      ]);
      this.activeDossier = {
        item,
        indexInShift,
        container,
        bg,
        xrayGlow,
        caseLabel,
        mixupBadge,
        sentenceContainer,
        clueBarBg,
        clueText,
        hitZone,
        progress: 0.04,
        width: cardW,
        height: cardH,
        verbalOffsetX: verbalX,
        verbalOffsetY: verbalY + (compact ? -4 : -8),
        dragging: false,
        resolving: false
      };
      const startX = this.getCardBeltX(this.activeDossier.progress, cardW);
      container.setPosition(startX - 40, this.beltY);
      container.setScale(0.92);
      this.tweens.add({
        targets: container,
        x: startX,
        scale: 1,
        duration: 220,
        ease: "Back.easeOut"
      });
      this.refreshActiveCardClue();
      this.updateHudTexts();
      if (item.isMixUp) {
        this.setMentorState(3, pickRandom(MENTOR_QUIPS.mixup));
      }
    }
    buildHighlightedSentence(parent, item, maxWidth, fontSize) {
      const tokens = [];
      const pushWords = (str, isVerbal) => {
        const trimmed = str.trim();
        if (!trimmed) return;
        for (const word of trimmed.split(/\s+/)) {
          tokens.push({ text: word, isVerbal });
        }
      };
      pushWords(item.before, false);
      tokens.push({ text: item.verbal, isVerbal: true });
      pushWords(item.after, false);
      const spaceW = Math.round(fontSize * 0.32);
      const lineHeight = Math.round(fontSize * 1.48);
      const measured = [];
      for (const tok of tokens) {
        const tmp = this.add.text(0, 0, tok.text, {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: `${fontSize}px`,
          fontStyle: tok.isVerbal ? "bold" : "normal"
        });
        const pad = tok.isVerbal ? 12 : 0;
        measured.push({
          text: tok.text,
          isVerbal: tok.isVerbal,
          w: tmp.width + pad,
          h: tmp.height
        });
        tmp.destroy();
      }
      const lines = [];
      let currentLine = [];
      let currentW = 0;
      for (const m of measured) {
        const addW = currentLine.length === 0 ? m.w : spaceW + m.w;
        if (currentLine.length > 0 && currentW + addW > maxWidth) {
          lines.push(currentLine);
          currentLine = [m];
          currentW = m.w;
        } else {
          currentLine.push(m);
          currentW += addW;
        }
      }
      if (currentLine.length > 0) lines.push(currentLine);
      const totalH = lines.length * lineHeight;
      let verbalX = 0;
      let verbalY = 0;
      lines.forEach((line, rowIdx) => {
        const lineW = line.reduce((acc, m) => acc + m.w, 0) + Math.max(0, line.length - 1) * spaceW;
        let cursorX = -lineW / 2;
        const y = -totalH / 2 + rowIdx * lineHeight + lineHeight / 2;
        for (const m of line) {
          const cx = cursorX + m.w / 2;
          if (m.isVerbal) {
            const pill = this.add.graphics();
            pill.fillStyle(16638023, 1);
            pill.fillRoundedRect(cursorX, y - m.h / 2 - 2, m.w, m.h + 4, 7);
            pill.lineStyle(2, 11817737, 1);
            pill.strokeRoundedRect(cursorX, y - m.h / 2 - 2, m.w, m.h + 4, 7);
            parent.add(pill);
            verbalX = cx;
            verbalY = y;
          }
          const txt = this.add.text(cx, y, m.text, {
            fontFamily: "VarelaRound, sans-serif",
            fontSize: `${fontSize}px`,
            fontStyle: m.isVerbal ? "bold" : "normal",
            color: m.isVerbal ? "#111827" : "#1e293b"
          }).setOrigin(0.5);
          parent.add(txt);
          cursorX += m.w + spaceW;
        }
      });
      return { verbalX, verbalY };
    }
    refreshActiveCardClue() {
      const card = this.activeDossier;
      if (!card) return;
      const compact = this.viewH < 480 || this.viewW < 760;
      const clueH = compact ? 28 : 34;
      const clueY = card.height / 2 - clueH / 2 - 6;
      card.clueBarBg.clear();
      card.xrayGlow.clear();
      if (this.xrayActive) {
        card.xrayGlow.lineStyle(6, 2282478, 0.55);
        card.xrayGlow.strokeRoundedRect(
          -card.width / 2 - 4,
          -card.height / 2 - 4,
          card.width + 8,
          card.height + 8,
          17
        );
        card.clueBarBg.fillStyle(993602, 0.96);
        card.clueBarBg.fillRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
        card.clueBarBg.lineStyle(2, 2282478, 1);
        card.clueBarBg.strokeRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
        card.clueText.setColor("#a5f3fc");
        card.clueText.setText(`X-RAY: ${card.item.xrayTest}`);
      } else if (card.item.isMixUp) {
        card.clueBarBg.fillStyle(16708338, 0.95);
        card.clueBarBg.fillRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
        card.clueBarBg.lineStyle(2, 15680580, 0.8);
        card.clueBarBg.strokeRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
        card.clueText.setColor("#991b1b");
        card.clueText.setText(card.item.scrambledClue ?? "MIX-UP! Activate X-Ray to unscramble!");
      } else {
        card.clueBarBg.fillStyle(15721154, 0.9);
        card.clueBarBg.fillRoundedRect(-card.width / 2 + 10, clueY - clueH / 2, card.width - 20, clueH, 8);
        card.clueText.setColor("#475569");
        card.clueText.setText(
          this.isCoarsePointer ? "Tap X-RAY to scan role, or tap/drag to a Vault!" : "Press SPACE (or X-RAY) to scan \u2022 Press 1 / 2 / 3 or drag to Vault"
        );
      }
    }
    routeActiveCard(chosenVault) {
      const card = this.activeDossier;
      if (!card || card.resolving || this.screen !== "playing" || this.paused) {
        return false;
      }
      card.resolving = true;
      const vaultNode = this.vaults.find((v) => v.type === chosenVault);
      const isCorrect = card.item.answer === chosenVault;
      if (isCorrect) {
        this.correctCount += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const basePts = card.item.isMixUp ? 150 : 100;
        const streakBonus = Math.min(100, (this.streak - 1) * 25);
        const gained = basePts + streakBonus;
        this.score += gained;
        this.tweens.add({
          targets: card.container,
          x: vaultNode.x,
          y: vaultNode.y,
          scale: 0.25,
          alpha: 0,
          duration: 210,
          ease: "Cubic.easeIn",
          onComplete: () => {
            this.destroyActiveDossier();
            this.playVaultClankAndStamp(vaultNode, `+${gained}`);
            this.spawnCooldown = 0.32;
          }
        });
        gameAudio.playSfx("vault_clank");
        if (this.streak >= 3) {
          gameAudio.playSfx("streak", { volume: 0.65 });
          this.setMentorState(1, pickRandom(MENTOR_QUIPS.streak));
        } else {
          this.setMentorState(1, pickRandom(MENTOR_QUIPS.correct));
        }
      } else {
        this.wrongCount += 1;
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        gameAudio.playSfx("error");
        vaultNode.doorSprite.setTint(15680580).setTintMode(import_phaser.default.TintModes.FILL);
        this.time.delayedCall(180, () => {
          vaultNode.doorSprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        });
        this.tweens.add({
          targets: vaultNode.container,
          x: vaultNode.x + 10,
          duration: 55,
          yoyo: true,
          repeat: 3,
          onComplete: () => {
            vaultNode.container.x = vaultNode.x;
          }
        });
        this.cameras.main.shake(140, 4e-3);
        const correctMeta = VAULT_META[card.item.answer];
        this.setMentorState(
          2,
          `Oops! That's a ${correctMeta.shortLabel}! ${card.item.tipOnWrong}`
        );
        this.tweens.add({
          targets: card.container,
          y: this.beltY - 50,
          alpha: 0,
          angle: -10,
          duration: 260,
          ease: "Quad.easeOut",
          onComplete: () => {
            this.destroyActiveDossier();
            this.spawnCooldown = 0.45;
          }
        });
      }
      if (this.xrayActive) {
        this.xrayActive = false;
        this.drawXrayButton();
      }
      this.updateHudTexts();
      return true;
    }
    handleBeltMiss() {
      const card = this.activeDossier;
      if (!card || card.resolving) return;
      card.resolving = true;
      this.wrongCount += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      gameAudio.playSfx("error");
      this.cameras.main.shake(150, 5e-3);
      const correctMeta = VAULT_META[card.item.answer];
      this.setMentorState(
        2,
        `Missed! "${card.item.verbal}" is a ${correctMeta.shortLabel}. ${card.item.tipOnWrong}`
      );
      this.tweens.add({
        targets: card.container,
        x: this.beltRightX + 120,
        alpha: 0,
        angle: 14,
        duration: 240,
        ease: "Quad.easeIn",
        onComplete: () => {
          this.destroyActiveDossier();
          this.spawnCooldown = 0.42;
        }
      });
    }
    playVaultClankAndStamp(vault, scoreLabel) {
      this.tweens.killTweensOf(vault.doorSprite);
      const baseScale = vault.doorSprite.getData("baseScale") ?? 0.36;
      vault.doorSprite.setScale(baseScale * 1.18);
      vault.doorSprite.setAngle(-12);
      this.tweens.add({
        targets: vault.doorSprite,
        scale: baseScale,
        angle: 0,
        duration: 280,
        ease: "Back.easeOut"
      });
      vault.stampContainer.setAlpha(1).setScale(1.65).setAngle(-14);
      this.tweens.killTweensOf(vault.stampContainer);
      this.tweens.add({
        targets: vault.stampContainer,
        scale: 1,
        duration: 150,
        ease: "Cubic.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: vault.stampContainer,
            alpha: 0,
            delay: 480,
            duration: 240
          });
        }
      });
      const popup = this.add.text(vault.x, vault.y - vault.h * 0.42, scoreLabel, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: "26px",
        color: "#fde047",
        stroke: "#0f172a",
        strokeThickness: 5
      }).setOrigin(0.5).setDepth(35);
      this.tweens.add({
        targets: popup,
        y: popup.y - 46,
        alpha: 0,
        duration: 720,
        ease: "Cubic.easeOut",
        onComplete: () => popup.destroy()
      });
      if (this.sparkEmitterTexReady) {
        const particles = this.add.particles(vault.x, vault.y, "spark_dot", {
          speed: { min: 70, max: 210 },
          angle: { min: 0, max: 360 },
          scale: { start: 1.1, end: 0 },
          lifespan: 420,
          quantity: 14,
          emitting: false
        });
        particles.setDepth(34);
        particles.explode(14);
        this.time.delayedCall(500, () => particles.destroy());
      }
    }
    finishShift(timedOut) {
      this.screen = "gameover";
      this.destroyActiveDossier();
      this.xrayActive = false;
      this.drawXrayButton();
      const total = this.shiftConfig.cardsPerShift;
      const accuracy = total > 0 ? Math.round(this.correctCount / total * 100) : 0;
      const passed = !timedOut && accuracy >= 50;
      gameAudio.playSfx(passed ? "fanfare" : "error");
      this.setMentorState(
        passed ? 1 : 2,
        passed ? "Shift complete! Splendid unmasking, Inspector!" : "Time slipped away! Let's run that shift again!"
      );
      this.callbacks?.onShiftComplete({
        shift: this.shift,
        score: this.score,
        correct: this.correctCount,
        total,
        accuracy,
        bestStreak: this.bestStreak,
        timedOut,
        passed
      });
    }
    destroyActiveDossier() {
      if (this.activeDossier) {
        this.activeDossier.container.destroy(true);
        this.activeDossier = null;
      }
    }
    // ==================== MENTOR & X-RAY VISUALS ====================
    setMentorState(frame, message) {
      this.mentorSprite.setFrame(frame);
      this.currentMentorMessage = message;
      this.bubbleText.setText(message);
      const baseScale = this.mentorSprite.getData("baseScale") ?? 0.22;
      this.tweens.killTweensOf(this.mentorSprite);
      this.mentorSprite.setScale(baseScale * 1.12, baseScale * 0.92);
      this.tweens.add({
        targets: this.mentorSprite,
        scaleX: baseScale,
        scaleY: baseScale,
        duration: 280,
        ease: "Elastic.easeOut"
      });
    }
    updateXrayLensVisual(dt) {
      const card = this.activeDossier;
      this.xrayBeamGfx.clear();
      if (!this.xrayActive || !card || card.resolving) {
        this.xrayLensSprite.setAlpha(Math.max(0, this.xrayLensSprite.alpha - dt * 6));
        return;
      }
      const targetX = card.container.x + card.width * 0.45;
      const targetY = card.container.y - card.height * 0.46;
      const lerp = Math.min(1, dt * 14);
      if (this.xrayLensSprite.alpha < 0.05) {
        this.xrayLensSprite.setPosition(targetX + 20, targetY - 16);
      } else {
        this.xrayLensSprite.x += (targetX - this.xrayLensSprite.x) * lerp;
        this.xrayLensSprite.y += (targetY - this.xrayLensSprite.y) * lerp;
      }
      this.xrayLensSprite.setAlpha(Math.min(0.98, this.xrayLensSprite.alpha + dt * 6));
      this.xrayLensSprite.setAngle(-12 + Math.sin(this.time.now * 6e-3) * 4);
      const verbalWorldX = card.container.x + card.verbalOffsetX;
      const verbalWorldY = card.container.y + card.verbalOffsetY;
      this.xrayBeamGfx.fillStyle(2282478, 0.16);
      this.xrayBeamGfx.fillTriangle(
        this.xrayLensSprite.x - 10,
        this.xrayLensSprite.y + 8,
        verbalWorldX - 44,
        verbalWorldY + 12,
        verbalWorldX + 44,
        verbalWorldY + 12
      );
      this.xrayBeamGfx.lineStyle(2, 6809849, 0.55);
      this.xrayBeamGfx.strokeCircle(
        this.xrayLensSprite.x,
        this.xrayLensSprite.y,
        this.viewH < 480 ? 22 : 28
      );
    }
    // ==================== LAYOUT & HELPERS ====================
    getCardBeltX(progress, cardW) {
      const minX = this.beltLeftX + cardW * 0.5 + 12;
      const maxX = this.beltRightX - cardW * 0.35;
      return minX + (maxX - minX) * Math.max(0, Math.min(1.05, progress));
    }
    findVaultAtPoint(x, y) {
      for (const v of this.vaults) {
        if (x >= v.x - v.w / 2 - 14 && x <= v.x + v.w / 2 + 14 && y >= v.y - v.h / 2 - 22 && y <= v.y + v.h / 2 + 14) {
          return v;
        }
      }
      return null;
    }
    highlightVaultUnderPoint(x, y) {
      const hovered = this.findVaultAtPoint(x, y);
      for (const v of this.vaults) {
        this.drawVaultPlate(v, v === hovered);
      }
    }
    clearVaultHoverHighlights() {
      for (const v of this.vaults) {
        this.drawVaultPlate(v, v.hovered);
      }
    }
    drawVaultPlate(v, active) {
      const meta = VAULT_META[v.type];
      v.plate.clear();
      v.plate.fillStyle(active ? meta.colorHex : 1450552, active ? 0.94 : 0.88);
      v.plate.fillRoundedRect(-v.w / 2, -v.h / 2, v.w, v.h, 14);
      v.plate.lineStyle(active ? 4 : 3, active ? 16707722 : meta.colorHex, 1);
      v.plate.strokeRoundedRect(-v.w / 2, -v.h / 2, v.w, v.h, 14);
    }
    drawXrayButton() {
      const compact = this.viewH < 480 || this.viewW < 760;
      const w = compact ? 76 : 94;
      const h = 36;
      this.xrayBtnBg.clear();
      this.xrayBtnBg.fillStyle(this.xrayActive ? 440020 : 1981023, 1);
      this.xrayBtnBg.fillRoundedRect(-w / 2, -h / 2, w, h, 9);
      this.xrayBtnBg.lineStyle(2, this.xrayActive ? 10875900 : 3718648, 1);
      this.xrayBtnBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 9);
      this.xrayBtnText.setText(this.xrayActive ? "X-RAY ON" : "X-RAY");
      this.xrayBtnText.setFontSize(compact ? 13 : 15);
    }
    updateHudTexts() {
      const secs = Math.ceil(this.timeLeft);
      const mm = Math.floor(secs / 60);
      const ss = String(secs % 60).padStart(2, "0");
      const done = this.correctCount + this.wrongCount;
      this.hudShiftText.setText(`SHIFT ${this.shift}`);
      this.hudCasesText.setText(`CASES ${done}/${this.shiftConfig.cardsPerShift}`);
      this.hudTimerText.setText(`${mm}:${ss}`);
      this.hudTimerText.setColor(secs <= 15 ? "#f87171" : secs <= 30 ? "#fbbf24" : "#38bdf8");
      this.hudScoreText.setText(`SCORE ${this.score}`);
      this.hudStreakText.setText(`x${this.streak}`);
    }
    layout(w, h) {
      this.viewW = Math.max(320, w);
      this.viewH = Math.max(320, h);
      const compact = this.viewH < 480 || this.viewW < 760;
      const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
      this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(bgScale);
      this.bgDimmer.setSize(this.viewW, this.viewH);
      this.hudH = compact ? 46 : 56;
      this.hudBarGfx.clear();
      this.hudBarGfx.fillStyle(988970, 0.92);
      this.hudBarGfx.fillRect(0, 0, this.viewW, this.hudH);
      this.hudBarGfx.fillStyle(11829820, 1);
      this.hudBarGfx.fillRect(0, this.hudH - 3, this.viewW, 3);
      const hudY = this.hudH / 2 - 1;
      const leftSafe = this.viewW < 920 ? 56 : 18;
      const hudFont = compact ? "13px" : "15px";
      this.hudShiftText.setFontSize(hudFont).setPosition(leftSafe, hudY);
      this.hudCasesText.setFontSize(hudFont).setPosition(this.hudShiftText.x + (compact ? 74 : 92), hudY);
      this.hudTimerText.setFontSize(hudFont).setPosition(this.hudCasesText.x + (compact ? 94 : 118), hudY);
      const rightMargin = 14;
      const muteW = compact ? 58 : 70;
      const helpW = 44;
      const xrayW = compact ? 76 : 94;
      const btnH = 38;
      const muteX = this.viewW - rightMargin - muteW / 2;
      const helpX = muteX - muteW / 2 - 8 - helpW / 2;
      const xrayX = helpX - helpW / 2 - 8 - xrayW / 2;
      this.muteBtnContainer.setPosition(muteX, hudY);
      this.muteBtnBg.clear();
      this.muteBtnBg.fillStyle(1976635, 1).fillRoundedRect(-muteW / 2, -btnH / 2, muteW, btnH, 8);
      this.muteBtnBg.lineStyle(2, 9741240, 0.8).strokeRoundedRect(-muteW / 2, -btnH / 2, muteW, btnH, 8);
      this.muteBtnText.setText(gameAudio.isMuted() ? "MUTED" : "AUDIO");
      this.muteBtnContainer.removeInteractive();
      this.muteBtnContainer.setSize(muteW, btnH).setInteractive({ useHandCursor: true });
      this.muteBtnContainer.removeAllListeners("pointerdown");
      this.muteBtnContainer.on("pointerdown", () => {
        gameAudio.unlockAndStartBgm();
        const muted = gameAudio.toggleMute();
        this.muteBtnText.setText(muted ? "MUTED" : "AUDIO");
      });
      this.helpBtnContainer.setPosition(helpX, hudY);
      this.helpBtnBg.clear();
      this.helpBtnBg.fillStyle(3359061, 1).fillRoundedRect(-helpW / 2, -btnH / 2, helpW, btnH, 8);
      this.helpBtnBg.lineStyle(2, 16096779, 0.9).strokeRoundedRect(-helpW / 2, -btnH / 2, helpW, btnH, 8);
      this.helpBtnContainer.removeInteractive();
      this.helpBtnContainer.setSize(helpW, btnH).setInteractive({ useHandCursor: true });
      this.helpBtnContainer.removeAllListeners("pointerdown");
      this.helpBtnContainer.on("pointerdown", () => {
        gameAudio.unlockAndStartBgm();
        gameAudio.playSfx("click");
        this.callbacks?.onOpenHelp();
      });
      this.xrayBtnContainer.setPosition(xrayX, hudY);
      this.drawXrayButton();
      this.xrayBtnContainer.removeInteractive();
      this.xrayBtnContainer.setSize(xrayW, btnH).setInteractive({ useHandCursor: true });
      this.xrayBtnContainer.removeAllListeners("pointerdown");
      this.xrayBtnContainer.on("pointerdown", () => {
        gameAudio.unlockAndStartBgm();
        this.toggleXray();
      });
      const streakRight = xrayX - xrayW / 2 - 14;
      this.hudStreakText.setOrigin(1, 0.5).setFontSize(hudFont).setPosition(streakRight, hudY);
      this.hudScoreText.setOrigin(1, 0.5).setFontSize(hudFont).setPosition(streakRight - (compact ? 42 : 56), hudY);
      const mentorBandH = compact ? 64 : 88;
      const mentorCenterY = this.hudH + 8 + mentorBandH / 2;
      const mentorX = Math.max(54, this.viewW * 0.08);
      const badgeR = compact ? 28 : 38;
      this.mentorContainer.setPosition(0, 0);
      this.mentorFrameGfx.clear();
      this.mentorFrameGfx.fillStyle(1976635, 0.94).fillCircle(mentorX, mentorCenterY, badgeR);
      this.mentorFrameGfx.lineStyle(3, 14261048, 1).strokeCircle(mentorX, mentorCenterY, badgeR);
      const owlScale = badgeR * 2.95 / 512;
      this.mentorSprite.setPosition(mentorX, mentorCenterY + badgeR - 1).setScale(owlScale).setData("baseScale", owlScale);
      const bubbleX = mentorX + badgeR + 14;
      const bubbleW = Math.min(640, this.viewW - bubbleX - 20);
      const bubbleH = compact ? 48 : 62;
      this.bubbleGfx.clear();
      this.bubbleGfx.fillStyle(16643811, 0.95);
      this.bubbleGfx.fillRoundedRect(bubbleX, mentorCenterY - bubbleH / 2, bubbleW, bubbleH, 12);
      this.bubbleGfx.lineStyle(2.5, 11829820, 1);
      this.bubbleGfx.strokeRoundedRect(bubbleX, mentorCenterY - bubbleH / 2, bubbleW, bubbleH, 12);
      this.bubbleGfx.fillStyle(16643811, 1);
      this.bubbleGfx.fillTriangle(
        bubbleX - 10,
        mentorCenterY,
        bubbleX + 2,
        mentorCenterY - 8,
        bubbleX + 2,
        mentorCenterY + 8
      );
      this.bubbleText.setPosition(bubbleX + 14, mentorCenterY).setFontSize(compact ? "12.5px" : "15px").setWordWrapWidth(bubbleW - 24);
      if (this.currentMentorMessage) {
        this.bubbleText.setText(this.currentMentorMessage);
      }
      const mentorBottom = this.hudH + 10 + mentorBandH;
      const vaultBandH = compact ? 108 : 156;
      const vaultBottomMargin = compact ? 10 : 18;
      this.vaultY = this.viewH - vaultBottomMargin - vaultBandH / 2;
      const beltTopSpace = mentorBottom + 8;
      const beltBottomSpace = this.vaultY - vaultBandH / 2 - 12;
      this.beltY = (beltTopSpace + beltBottomSpace) / 2;
      this.beltH = Math.min(compact ? 112 : 148, Math.max(92, beltBottomSpace - beltTopSpace - 10));
      this.beltLeftX = Math.max(20, this.viewW * 0.03);
      this.beltRightX = this.viewW - this.beltLeftX;
      const beltW = this.beltRightX - this.beltLeftX;
      this.beltFrameGfx.clear();
      this.beltFrameGfx.fillStyle(1120295, 0.92);
      this.beltFrameGfx.fillRoundedRect(
        this.beltLeftX - 8,
        this.beltY - this.beltH / 2 - 10,
        beltW + 16,
        this.beltH + 20,
        14
      );
      this.beltFrameGfx.lineStyle(3, 11829820, 1);
      this.beltFrameGfx.strokeRoundedRect(
        this.beltLeftX - 8,
        this.beltY - this.beltH / 2 - 10,
        beltW + 16,
        this.beltH + 20,
        14
      );
      this.beltTile.setPosition(this.viewW / 2, this.beltY).setSize(beltW, this.beltH - 6);
      const gearScale = (compact ? 34 : 46) / 256;
      const gearPositions = [
        [this.beltLeftX + 18, this.beltY - this.beltH / 2 - 2],
        [this.beltLeftX + 18, this.beltY + this.beltH / 2 + 2],
        [this.beltRightX - 18, this.beltY - this.beltH / 2 - 2],
        [this.beltRightX - 18, this.beltY + this.beltH / 2 + 2]
      ];
      this.gears.forEach((g, idx) => {
        g.setPosition(gearPositions[idx][0], gearPositions[idx][1]).setScale(gearScale);
      });
      this.dangerGateGfx.clear();
      this.dangerGateGfx.fillStyle(15680580, 0.25);
      this.dangerGateGfx.fillRect(
        this.beltRightX - 18,
        this.beltY - this.beltH / 2,
        16,
        this.beltH
      );
      this.dangerGateGfx.lineStyle(3, 16281969, 0.9);
      this.dangerGateGfx.lineBetween(
        this.beltRightX - 6,
        this.beltY - this.beltH / 2 + 4,
        this.beltRightX - 6,
        this.beltY + this.beltH / 2 - 4
      );
      const sidePad = Math.max(16, this.viewW * 0.03);
      const gap = compact ? 10 : 18;
      const vaultW = Math.min(340, (this.viewW - sidePad * 2 - gap * 2) / 3);
      const vaultH = vaultBandH;
      const totalVaultsW = vaultW * 3 + gap * 2;
      const startVaultX = (this.viewW - totalVaultsW) / 2 + vaultW / 2;
      this.vaults.forEach((v, idx) => {
        v.x = startVaultX + idx * (vaultW + gap);
        v.y = this.vaultY;
        v.w = vaultW;
        v.h = vaultH;
        v.container.setPosition(v.x, v.y);
        const doorSize = Math.min(vaultH * (compact ? 0.56 : 0.6), vaultW * 0.34);
        const doorScale = doorSize / 256;
        const horizontalLayout = vaultW >= 220;
        if (horizontalLayout) {
          v.doorSprite.setPosition(-vaultW * 0.28, 0).setScale(doorScale).setData("baseScale", doorScale);
          v.titleText.setPosition(vaultW * 0.14, -14).setFontSize(compact ? "16px" : "21px");
          v.subText.setPosition(vaultW * 0.14, 14).setFontSize(compact ? "11.5px" : "13.5px").setWordWrapWidth(vaultW * 0.58);
        } else {
          v.doorSprite.setPosition(0, -vaultH * 0.18).setScale(doorScale).setData("baseScale", doorScale);
          v.titleText.setPosition(0, vaultH * 0.2).setFontSize("15px");
          v.subText.setPosition(0, vaultH * 0.38).setFontSize("11px").setWordWrapWidth(vaultW - 12);
        }
        v.stampBg.clear();
        v.stampBg.fillStyle(1409085, 0.94);
        v.stampBg.fillRoundedRect(-76, -20, 152, 40, 8);
        v.stampBg.lineStyle(3, 16707722, 1);
        v.stampBg.strokeRoundedRect(-76, -20, 152, 40, 8);
        v.stampText.setFontSize(compact ? "16px" : "20px");
        v.hitZone.setSize(vaultW, vaultH);
        this.drawVaultPlate(v, v.hovered);
      });
      const lensScale = (compact ? 90 : 124) / 256;
      this.xrayLensSprite.setScale(lensScale);
      if (this.activeDossier && !this.activeDossier.dragging && !this.activeDossier.resolving) {
        const cardX = this.getCardBeltX(this.activeDossier.progress, this.activeDossier.width);
        this.activeDossier.container.setPosition(cardX, this.beltY);
      }
    }
  };

  // src/storage.ts
  var STORAGE_KEY = "verbal_disguise_academy_v1";
  var DEFAULT_DATA = {
    schemaVersion: 1,
    bestScore: 0,
    highestShift: 1,
    totalUnmasked: 0,
    bestStreak: 0
  };
  async function loadAcademyProgress() {
    const raw = await loadState(STORAGE_KEY, DEFAULT_DATA);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_DATA };
    }
    return {
      schemaVersion: 1,
      bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, raw.bestScore) : 0,
      highestShift: Number.isFinite(raw.highestShift) ? Math.max(1, raw.highestShift) : 1,
      totalUnmasked: Number.isFinite(raw.totalUnmasked) ? Math.max(0, raw.totalUnmasked) : 0,
      bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, raw.bestStreak) : 0
    };
  }
  async function saveAcademyProgress(data) {
    await saveState(STORAGE_KEY, data);
  }

  // src/main.ts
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
      const isCropped = go?.isCropped;
      const hwRepeat = !isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
      if (submitter._renderOptions) {
        submitter._renderOptions.wrapFrame = !hwRepeat;
      }
      if (hwRepeat && this.uvMatrix) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    void gameAudio.init();
    const progress = await loadAcademyProgress();
    const titleOverlay = document.getElementById("title-overlay");
    const helpOverlay = document.getElementById("help-overlay");
    const summaryOverlay = document.getElementById("summary-overlay");
    const btnStart = document.getElementById("btn-start");
    const btnHow = document.getElementById("btn-how");
    const btnCloseHelp = document.getElementById("btn-close-help");
    const btnNextShift = document.getElementById("btn-next-shift");
    const btnReplay = document.getElementById("btn-replay");
    const titleBest = document.getElementById("title-best");
    const titleUnmasked = document.getElementById("title-unmasked");
    const helpControlsCopy = document.getElementById("help-controls-copy");
    const summaryStamp = document.getElementById("summary-stamp");
    const summaryTitle = document.getElementById("summary-title");
    const statScore = document.getElementById("stat-score");
    const statAccuracy = document.getElementById("stat-accuracy");
    const statUnmasked = document.getElementById("stat-unmasked");
    const statStreak = document.getElementById("stat-streak");
    const summaryQuip = document.getElementById("summary-quip");
    const updateTitleMeta = () => {
      titleBest.textContent = `BEST: ${progress.bestScore}`;
      titleUnmasked.textContent = `UNMASKED: ${progress.totalUnmasked}`;
    };
    updateTitleMeta();
    if (window.matchMedia?.("(pointer: coarse)").matches) {
      helpControlsCopy.innerHTML = "<b>Controls:</b> Drag a dossier card to a vault or tap any vault gate directly. Tap <b>X-RAY</b> in the top bar to shine the X-Ray Role Lens and unscramble Mix-Up clues!";
    }
    let currentShift = 1;
    let helpOpenedFromPlay = false;
    const scene = new WorkshopScene();
    const onShiftComplete = (summary) => {
      progress.bestScore = Math.max(progress.bestScore, summary.score);
      progress.bestStreak = Math.max(progress.bestStreak, summary.bestStreak);
      progress.totalUnmasked += summary.correct;
      if (summary.passed) {
        progress.highestShift = Math.max(progress.highestShift, summary.shift + 1);
      }
      void saveAcademyProgress(progress);
      updateTitleMeta();
      summaryStamp.textContent = summary.timedOut ? `SHIFT ${summary.shift} \u2022 TIME UP` : `SHIFT ${summary.shift} COMPLETE`;
      summaryTitle.textContent = summary.passed ? "CASE CLOSED!" : "NEEDS MORE CLUES!";
      statScore.textContent = String(summary.score);
      statAccuracy.textContent = `${summary.accuracy}%`;
      statUnmasked.textContent = `${summary.correct} / ${summary.total}`;
      statStreak.textContent = String(summary.bestStreak);
      if (summary.accuracy === 100) {
        summaryQuip.textContent = `Inspector Quill: "FLAWLESS! 100% accuracy! You're officially Chief Verbal Inspector!"`;
      } else if (summary.passed) {
        summaryQuip.textContent = 'Inspector Quill: "Splendid sleuthing! Ready for a faster conveyor on the next shift?"';
      } else {
        summaryQuip.textContent = 'Inspector Quill: "Good effort! Use the X-Ray Role Lens on tricky -ing suspects and try again!"';
      }
      btnNextShift.style.display = summary.passed ? "inline-block" : "none";
      summaryOverlay.classList.remove("hidden");
    };
    scene.setCallbacks({
      onSceneReady: () => {
        btnStart.disabled = false;
      },
      onShiftComplete,
      onOpenHelp: () => {
        helpOpenedFromPlay = scene.getStateSnapshot().screen === "playing";
        if (helpOpenedFromPlay) {
          scene.setPaused(true);
        }
        helpOverlay.classList.remove("hidden");
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#141c2b",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      scene.setPaused(true);
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      if (scene.getStateSnapshot().screen === "playing") {
        scene.setPaused(false);
      }
    });
    const startNewShift = (shiftNum) => {
      currentShift = shiftNum;
      titleOverlay.classList.add("hidden");
      helpOverlay.classList.add("hidden");
      summaryOverlay.classList.add("hidden");
      scene.startShift(shiftNum);
    };
    btnStart.addEventListener("click", () => {
      if (btnStart.disabled) return;
      startNewShift(1);
    });
    btnHow.addEventListener("click", () => {
      gameAudio.unlockAndStartBgm();
      gameAudio.playSfx("click");
      helpOpenedFromPlay = false;
      helpOverlay.classList.remove("hidden");
    });
    btnCloseHelp.addEventListener("click", () => {
      gameAudio.playSfx("click");
      helpOverlay.classList.add("hidden");
      if (helpOpenedFromPlay) {
        scene.setPaused(false);
      }
    });
    btnNextShift.addEventListener("click", () => {
      startNewShift(currentShift + 1);
    });
    btnReplay.addEventListener("click", () => {
      startNewShift(1);
    });
    registerAutoSave(() => ({ verbal_disguise_academy_v1: progress }), {
      intervalMs: 15e3
    });
    window.game = {
      get state() {
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      routeActiveCard(vault) {
        return scene.routeActiveCard(vault);
      },
      toggleXray(force) {
        scene.toggleXray(force);
      },
      startShift(shiftNum = 1) {
        startNewShift(shiftNum);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXRxeFNGUC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9Xb3Jrc2hvcFNjZW5lLnRzIiwgIi4uL3NyYy9kYXRhL3NlbnRlbmNlcy50cyIsICIuLi9zcmMvc3RvcmFnZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBnYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFdvcmtzaG9wU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Xb3Jrc2hvcFNjZW5lJztcbmltcG9ydCB7IGxvYWRBY2FkZW15UHJvZ3Jlc3MsIHNhdmVBY2FkZW15UHJvZ3Jlc3MgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBQZXJzaXN0ZW50RGF0YSwgU2hpZnRTdW1tYXJ5IH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMgeyByZW5kZXJOb2Rlcz86IHsgZ2V0Tm9kZT86IChrOiBzdHJpbmcpID0+IHVua25vd24gfSB9KVxuICAgID8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwgeyBfcmVuZGVyT3B0aW9ucz86IHsgd3JhcEZyYW1lPzogYm9vbGVhbiB9IH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwge1xuICAgICAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICAgICAgcnVuPzogKGN0eDogdW5rbm93biwgZ286IHVua25vd24sIGVsOiB1bmtub3duKSA9PiB2b2lkO1xuICAgICAgICBmcmFtZT86IHtcbiAgICAgICAgICBzb3VyY2U/OiB7IGdsVGV4dHVyZT86IHsgd3JhcFM/OiBudW1iZXI7IHdyYXBUPzogbnVtYmVyIH0gfTtcbiAgICAgICAgICB1MD86IG51bWJlcjtcbiAgICAgICAgICB2MD86IG51bWJlcjtcbiAgICAgICAgICB1MT86IG51bWJlcjtcbiAgICAgICAgICB2MT86IG51bWJlcjtcbiAgICAgICAgfTtcbiAgICAgICAgdXZNYXRyaXg/OiB7IHF1YWQ6IG51bWJlcltdIH07XG4gICAgICB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkIHx8ICF0ZXh0dXJlci5ydW4pIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHg6IHVua25vd24sIGdvOiB1bmtub3duLCBlbDogdW5rbm93bikge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBpc0Nyb3BwZWQgPSAoZ28gYXMgeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0pPy5pc0Nyb3BwZWQ7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGY/LnUwID09PSAwICYmXG4gICAgICBmPy52MCA9PT0gMSAmJlxuICAgICAgZj8udTEgPT09IDEgJiZcbiAgICAgIGY/LnYxID09PSAwO1xuICAgIGlmIChzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMpIHtcbiAgICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgfVxuICAgIGlmIChod1JlcGVhdCAmJiB0aGlzLnV2TWF0cml4KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBPRkwgZm9udHMgYmVmb3JlIHJlbmRlcmluZyBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICAvLyBLaWNrIG9mZiBhdWRpbyBwcmVsb2FkIGVhcmx5IChwbGF5YmFjayBvbmx5IHN0YXJ0cyBvbiBmaXJzdCB1c2VyIGdlc3R1cmUpXG4gIHZvaWQgZ2FtZUF1ZGlvLmluaXQoKTtcblxuICBjb25zdCBwcm9ncmVzczogUGVyc2lzdGVudERhdGEgPSBhd2FpdCBsb2FkQWNhZGVteVByb2dyZXNzKCk7XG5cbiAgLy8gRE9NIG92ZXJsYXkgaGFuZGxlc1xuICBjb25zdCB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgY29uc3QgaGVscE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVscC1vdmVybGF5JykhO1xuICBjb25zdCBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG5cbiAgY29uc3QgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGJ0bkhvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taG93JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGJ0bkNsb3NlSGVscCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtaGVscCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5OZXh0U2hpZnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtc2hpZnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3QgYnRuUmVwbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBjb25zdCB0aXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcbiAgY29uc3QgdGl0bGVVbm1hc2tlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS11bm1hc2tlZCcpITtcbiAgY29uc3QgaGVscENvbnRyb2xzQ29weSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZWxwLWNvbnRyb2xzLWNvcHknKSE7XG5cbiAgY29uc3Qgc3VtbWFyeVN0YW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3RhbXAnKSE7XG4gIGNvbnN0IHN1bW1hcnlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXRpdGxlJykhO1xuICBjb25zdCBzdGF0U2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1zY29yZScpITtcbiAgY29uc3Qgc3RhdEFjY3VyYWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtYWNjdXJhY3knKSE7XG4gIGNvbnN0IHN0YXRVbm1hc2tlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXVubWFza2VkJykhO1xuICBjb25zdCBzdGF0U3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc3RyZWFrJykhO1xuICBjb25zdCBzdW1tYXJ5UXVpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXF1aXAnKSE7XG5cbiAgY29uc3QgdXBkYXRlVGl0bGVNZXRhID0gKCkgPT4ge1xuICAgIHRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCRVNUOiAke3Byb2dyZXNzLmJlc3RTY29yZX1gO1xuICAgIHRpdGxlVW5tYXNrZWQudGV4dENvbnRlbnQgPSBgVU5NQVNLRUQ6ICR7cHJvZ3Jlc3MudG90YWxVbm1hc2tlZH1gO1xuICB9O1xuICB1cGRhdGVUaXRsZU1ldGEoKTtcblxuICAvLyBEZXZpY2UtYXdhcmUgY29udHJvbCBpbnN0cnVjdGlvbnNcbiAgaWYgKHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcykge1xuICAgIGhlbHBDb250cm9sc0NvcHkuaW5uZXJIVE1MID1cbiAgICAgICc8Yj5Db250cm9sczo8L2I+IERyYWcgYSBkb3NzaWVyIGNhcmQgdG8gYSB2YXVsdCBvciB0YXAgYW55IHZhdWx0IGdhdGUgZGlyZWN0bHkuIFRhcCA8Yj5YLVJBWTwvYj4gaW4gdGhlIHRvcCBiYXIgdG8gc2hpbmUgdGhlIFgtUmF5IFJvbGUgTGVucyBhbmQgdW5zY3JhbWJsZSBNaXgtVXAgY2x1ZXMhJztcbiAgfVxuXG4gIGxldCBjdXJyZW50U2hpZnQgPSAxO1xuICBsZXQgaGVscE9wZW5lZEZyb21QbGF5ID0gZmFsc2U7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgV29ya3Nob3BTY2VuZSgpO1xuXG4gIGNvbnN0IG9uU2hpZnRDb21wbGV0ZSA9IChzdW1tYXJ5OiBTaGlmdFN1bW1hcnkpID0+IHtcbiAgICBwcm9ncmVzcy5iZXN0U2NvcmUgPSBNYXRoLm1heChwcm9ncmVzcy5iZXN0U2NvcmUsIHN1bW1hcnkuc2NvcmUpO1xuICAgIHByb2dyZXNzLmJlc3RTdHJlYWsgPSBNYXRoLm1heChwcm9ncmVzcy5iZXN0U3RyZWFrLCBzdW1tYXJ5LmJlc3RTdHJlYWspO1xuICAgIHByb2dyZXNzLnRvdGFsVW5tYXNrZWQgKz0gc3VtbWFyeS5jb3JyZWN0O1xuICAgIGlmIChzdW1tYXJ5LnBhc3NlZCkge1xuICAgICAgcHJvZ3Jlc3MuaGlnaGVzdFNoaWZ0ID0gTWF0aC5tYXgocHJvZ3Jlc3MuaGlnaGVzdFNoaWZ0LCBzdW1tYXJ5LnNoaWZ0ICsgMSk7XG4gICAgfVxuICAgIHZvaWQgc2F2ZUFjYWRlbXlQcm9ncmVzcyhwcm9ncmVzcyk7XG4gICAgdXBkYXRlVGl0bGVNZXRhKCk7XG5cbiAgICBzdW1tYXJ5U3RhbXAudGV4dENvbnRlbnQgPSBzdW1tYXJ5LnRpbWVkT3V0XG4gICAgICA/IGBTSElGVCAke3N1bW1hcnkuc2hpZnR9IFx1MjAyMiBUSU1FIFVQYFxuICAgICAgOiBgU0hJRlQgJHtzdW1tYXJ5LnNoaWZ0fSBDT01QTEVURWA7XG4gICAgc3VtbWFyeVRpdGxlLnRleHRDb250ZW50ID0gc3VtbWFyeS5wYXNzZWQgPyAnQ0FTRSBDTE9TRUQhJyA6ICdORUVEUyBNT1JFIENMVUVTISc7XG4gICAgc3RhdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN1bW1hcnkuc2NvcmUpO1xuICAgIHN0YXRBY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke3N1bW1hcnkuYWNjdXJhY3l9JWA7XG4gICAgc3RhdFVubWFza2VkLnRleHRDb250ZW50ID0gYCR7c3VtbWFyeS5jb3JyZWN0fSAvICR7c3VtbWFyeS50b3RhbH1gO1xuICAgIHN0YXRTdHJlYWsudGV4dENvbnRlbnQgPSBTdHJpbmcoc3VtbWFyeS5iZXN0U3RyZWFrKTtcblxuICAgIGlmIChzdW1tYXJ5LmFjY3VyYWN5ID09PSAxMDApIHtcbiAgICAgIHN1bW1hcnlRdWlwLnRleHRDb250ZW50ID1cbiAgICAgICAgJ0luc3BlY3RvciBRdWlsbDogXCJGTEFXTEVTUyEgMTAwJSBhY2N1cmFjeSEgWW91XFwncmUgb2ZmaWNpYWxseSBDaGllZiBWZXJiYWwgSW5zcGVjdG9yIVwiJztcbiAgICB9IGVsc2UgaWYgKHN1bW1hcnkucGFzc2VkKSB7XG4gICAgICBzdW1tYXJ5UXVpcC50ZXh0Q29udGVudCA9XG4gICAgICAgICdJbnNwZWN0b3IgUXVpbGw6IFwiU3BsZW5kaWQgc2xldXRoaW5nISBSZWFkeSBmb3IgYSBmYXN0ZXIgY29udmV5b3Igb24gdGhlIG5leHQgc2hpZnQ/XCInO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdW1tYXJ5UXVpcC50ZXh0Q29udGVudCA9XG4gICAgICAgICdJbnNwZWN0b3IgUXVpbGw6IFwiR29vZCBlZmZvcnQhIFVzZSB0aGUgWC1SYXkgUm9sZSBMZW5zIG9uIHRyaWNreSAtaW5nIHN1c3BlY3RzIGFuZCB0cnkgYWdhaW4hXCInO1xuICAgIH1cblxuICAgIGJ0bk5leHRTaGlmdC5zdHlsZS5kaXNwbGF5ID0gc3VtbWFyeS5wYXNzZWQgPyAnaW5saW5lLWJsb2NrJyA6ICdub25lJztcbiAgICBzdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfTtcblxuICBzY2VuZS5zZXRDYWxsYmFja3Moe1xuICAgIG9uU2NlbmVSZWFkeTogKCkgPT4ge1xuICAgICAgYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICB9LFxuICAgIG9uU2hpZnRDb21wbGV0ZSxcbiAgICBvbk9wZW5IZWxwOiAoKSA9PiB7XG4gICAgICBoZWxwT3BlbmVkRnJvbVBsYXkgPSBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCkuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgICBpZiAoaGVscE9wZW5lZEZyb21QbGF5KSB7XG4gICAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIH1cbiAgICAgIGhlbHBPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0sXG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzE0MWMyYicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICB9KTtcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgIGlmIChzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCkuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBXaXJlIFVJIEJ1dHRvbnNcbiAgY29uc3Qgc3RhcnROZXdTaGlmdCA9IChzaGlmdE51bTogbnVtYmVyKSA9PiB7XG4gICAgY3VycmVudFNoaWZ0ID0gc2hpZnROdW07XG4gICAgdGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGhlbHBPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHNjZW5lLnN0YXJ0U2hpZnQoc2hpZnROdW0pO1xuICB9O1xuXG4gIGJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGlmIChidG5TdGFydC5kaXNhYmxlZCkgcmV0dXJuO1xuICAgIHN0YXJ0TmV3U2hpZnQoMSk7XG4gIH0pO1xuXG4gIGJ0bkhvdy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICBoZWxwT3BlbmVkRnJvbVBsYXkgPSBmYWxzZTtcbiAgICBoZWxwT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfSk7XG5cbiAgYnRuQ2xvc2VIZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGdhbWVBdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIGhlbHBPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGlmIChoZWxwT3BlbmVkRnJvbVBsYXkpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfVxuICB9KTtcblxuICBidG5OZXh0U2hpZnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgc3RhcnROZXdTaGlmdChjdXJyZW50U2hpZnQgKyAxKTtcbiAgfSk7XG5cbiAgYnRuUmVwbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIHN0YXJ0TmV3U2hpZnQoMSk7XG4gIH0pO1xuXG4gIC8vIEF1dG8tc2F2ZSBsaWZldGltZSByZWNvcmRzIG9uIHRhYiBjbG9zZSAvIHBlcmlvZGljYWxseVxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IHZlcmJhbF9kaXNndWlzZV9hY2FkZW15X3YxOiBwcm9ncmVzcyB9KSwge1xuICAgIGludGVydmFsTXM6IDE1MDAwLFxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGF1dG9tYXRlZCBwbGF5dGVzdHNcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBzY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgcm91dGVBY3RpdmVDYXJkKHZhdWx0KSB7XG4gICAgICByZXR1cm4gc2NlbmUucm91dGVBY3RpdmVDYXJkKHZhdWx0KTtcbiAgICB9LFxuICAgIHRvZ2dsZVhyYXkoZm9yY2UpIHtcbiAgICAgIHNjZW5lLnRvZ2dsZVhyYXkoZm9yY2UpO1xuICAgIH0sXG4gICAgc3RhcnRTaGlmdChzaGlmdE51bSA9IDEpIHtcbiAgICAgIHN0YXJ0TmV3U2hpZnQoc2hpZnROdW0pO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAndmF1bHRfY2xhbmsnXG4gIHwgJ3N0cmVhaydcbiAgfCAneHJheSdcbiAgfCAnZXJyb3InXG4gIHwgJ2NvbnZleW9yX3RpY2snXG4gIHwgJ2NsaWNrJ1xuICB8ICdmYW5mYXJlJztcblxuY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3ZkYV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2RldGVjdGl2ZS5tcDMnLFxuICAgICAgdmF1bHRfY2xhbms6ICdhc3NldHMvYXVkaW8vc2Z4X3ZhdWx0X2NsYW5rLndhdicsXG4gICAgICBzdHJlYWs6ICdhc3NldHMvYXVkaW8vc2Z4X3N0cmVhay53YXYnLFxuICAgICAgeHJheTogJ2Fzc2V0cy9hdWRpby9zZnhfeHJheS53YXYnLFxuICAgICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gICAgICBjb252ZXlvcl90aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb252ZXlvcl90aWNrLndhdicsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgIGZhbmZhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZhbmZhcmUud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHZvaWQgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgZ2FtZUF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIGJ1aWxkU2hpZnREZWNrLFxuICBnZXRTaGlmdENvbmZpZyxcbiAgTUVOVE9SX1FVSVBTLFxuICBwaWNrUmFuZG9tLFxuICBWQVVMVF9NRVRBLFxufSBmcm9tICcuLi9kYXRhL3NlbnRlbmNlcyc7XG5pbXBvcnQgdHlwZSB7XG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTZW50ZW5jZUl0ZW0sXG4gIFNoaWZ0Q29uZmlnLFxuICBTaGlmdFN1bW1hcnksXG4gIFZlcmJhbFR5cGUsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBXb3Jrc2hvcENhbGxiYWNrcyB7XG4gIG9uU2NlbmVSZWFkeTogKCkgPT4gdm9pZDtcbiAgb25TaGlmdENvbXBsZXRlOiAoc3VtbWFyeTogU2hpZnRTdW1tYXJ5KSA9PiB2b2lkO1xuICBvbk9wZW5IZWxwOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgVmF1bHROb2RlIHtcbiAgdHlwZTogVmVyYmFsVHlwZTtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwbGF0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBkb29yU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHRpdGxlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN1YlRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBzdGFtcENvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc3RhbXBCZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBzdGFtcFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBob3ZlcmVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgQWN0aXZlRG9zc2llciB7XG4gIGl0ZW06IFNlbnRlbmNlSXRlbTtcbiAgaW5kZXhJblNoaWZ0OiBudW1iZXI7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgeHJheUdsb3c6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgY2FzZUxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgbWl4dXBCYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHNlbnRlbmNlQ29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBjbHVlQmFyQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgY2x1ZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgcHJvZ3Jlc3M6IG51bWJlcjsgLy8gMCAobGVmdCkgLT4gMSAocmlnaHQgZW5kIG9mIGJlbHQpXG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICB2ZXJiYWxPZmZzZXRYOiBudW1iZXI7XG4gIHZlcmJhbE9mZnNldFk6IG51bWJlcjtcbiAgZHJhZ2dpbmc6IGJvb2xlYW47XG4gIHJlc29sdmluZzogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIFdvcmtzaG9wU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IFdvcmtzaG9wQ2FsbGJhY2tzO1xuXG4gIC8vIFNjcmVlbiAmIHJ1biBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNoaWZ0ID0gMTtcbiAgcHJpdmF0ZSBzaGlmdENvbmZpZzogU2hpZnRDb25maWcgPSBnZXRTaGlmdENvbmZpZygxKTtcbiAgcHJpdmF0ZSBkZWNrOiBTZW50ZW5jZUl0ZW1bXSA9IFtdO1xuICBwcml2YXRlIGRlY2tDdXJzb3IgPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGNvcnJlY3RDb3VudCA9IDA7XG4gIHByaXZhdGUgd3JvbmdDb3VudCA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuICBwcml2YXRlIHRpbWVMZWZ0ID0gOTU7XG4gIHByaXZhdGUgeHJheUFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHNwYXduQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIGh1ZEggPSA1NDtcbiAgcHJpdmF0ZSBiZWx0WSA9IDMzMDtcbiAgcHJpdmF0ZSBiZWx0SCA9IDE0ODtcbiAgcHJpdmF0ZSBiZWx0TGVmdFggPSA0MDtcbiAgcHJpdmF0ZSBiZWx0UmlnaHRYID0gMTI0MDtcbiAgcHJpdmF0ZSB2YXVsdFkgPSA1NzA7XG5cbiAgLy8gV29ybGQgZGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZ0RpbW1lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgYmVsdEZyYW1lR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJlbHRUaWxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgZGFuZ2VyR2F0ZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBnZWFyczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcblxuICAvLyBIVUQgb2JqZWN0c1xuICBwcml2YXRlIGh1ZEJhckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBodWRTaGlmdFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRDYXNlc1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRUaW1lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTY29yZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTdHJlYWtUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgeHJheUJ0bkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgeHJheUJ0bkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHhyYXlCdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaGVscEJ0bkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgaGVscEJ0bkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGhlbHBCdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbXV0ZUJ0bkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgbXV0ZUJ0bkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG11dGVCdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gTWVudG9yIG9iamVjdHNcbiAgcHJpdmF0ZSBtZW50b3JDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIG1lbnRvclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIHByaXZhdGUgbWVudG9yRnJhbWVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYnViYmxlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJ1YmJsZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjdXJyZW50TWVudG9yTWVzc2FnZSA9ICcnO1xuXG4gIC8vIFZhdWx0cyAmIGFjdGl2ZSBkb3NzaWVyICYgWC1yYXkgbGVuc1xuICBwcml2YXRlIHZhdWx0czogVmF1bHROb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVEb3NzaWVyOiBBY3RpdmVEb3NzaWVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgeHJheUxlbnNTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgeHJheUJlYW1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3BhcmtFbWl0dGVyVGV4UmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjb252ZXlvclRpY2tBY2N1bSA9IDA7XG4gIHByaXZhdGUgaWRsZURlbW9QaGFzZSA9IDA7XG5cbiAgLy8gQm91bmQgcmVzaXplIGhhbmRsZXIgZm9yIGNsZWFuIHNodXRkb3duXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dvcmtzaG9wU2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0Q2FsbGJhY2tzKGNhbGxiYWNrczogV29ya3Nob3BDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy54cmF5QWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVEb3NzaWVyID0gbnVsbDtcbiAgICB0aGlzLnZhdWx0cyA9IFtdO1xuICAgIHRoaXMuZ2VhcnMgPSBbXTtcbiAgICB0aGlzLnNwYXduQ29vbGRvd24gPSAwO1xuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID1cbiAgICAgIHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmXG4gICAgICB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd29ya3Nob3BfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL3dvcmtzaG9wX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnbWVudG9yX3NoZWV0JywgJ2Fzc2V0cy9zcHJpdGVzL21lbnRvcl9zaGVldF80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZhdWx0X2dlcnVuZCcsICdhc3NldHMvc3ByaXRlcy92YXVsdF9nZXJ1bmQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2YXVsdF9wYXJ0aWNpcGxlJywgJ2Fzc2V0cy9zcHJpdGVzL3ZhdWx0X3BhcnRpY2lwbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2YXVsdF9pbmZpbml0aXZlJywgJ2Fzc2V0cy9zcHJpdGVzL3ZhdWx0X2luZmluaXRpdmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd4cmF5X2xlbnMnLCAnYXNzZXRzL3Nwcml0ZXMveHJheV9sZW5zLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnJhc3NfZ2VhcicsICdhc3NldHMvc3ByaXRlcy9icmFzc19nZWFyLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIHRoaXMudmlld0ggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIHRoaXMuZW5zdXJlUHJvY2VkdXJhbFRleHR1cmVzKCk7XG4gICAgdGhpcy5jcmVhdGVXb3JsZCgpO1xuICAgIHRoaXMuY3JlYXRlVmF1bHRzKCk7XG4gICAgdGhpcy5jcmVhdGVNZW50b3IoKTtcbiAgICB0aGlzLmNyZWF0ZUh1ZCgpO1xuICAgIHRoaXMuY3JlYXRlWHJheUxlbnMoKTtcbiAgICB0aGlzLmJpbmRJbnB1dHMoKTtcblxuICAgIHRoaXMubGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIHRoaXMuZGVzdHJveUFjdGl2ZURvc3NpZXIoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2V0TWVudG9yU3RhdGUoMCwgcGlja1JhbmRvbShNRU5UT1JfUVVJUFMud2VsY29tZSkpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblNjZW5lUmVhZHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5zdXJlUHJvY2VkdXJhbFRleHR1cmVzKCk6IHZvaWQge1xuICAgIC8vIFBvd2VyLW9mLXR3byAoMTI4eDEyOCkgc2VhbWxlc3MgY29udmV5b3IgYmVsdCBjaGV2cm9uIHRleHR1cmVcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdiZWx0X2NoZXZyb25fdGV4JykpIHtcbiAgICAgIGNvbnN0IGNhbnZhc1RleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdiZWx0X2NoZXZyb25fdGV4JywgMTI4LCAxMjgpO1xuICAgICAgaWYgKGNhbnZhc1RleCkge1xuICAgICAgICBjb25zdCBjdHggPSBjYW52YXNUZXguZ2V0Q29udGV4dCgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMyNTJmM2YnO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMTI4LCAxMjgpO1xuXG4gICAgICAgIC8vIFN1YnRsZSBydWJiZXIgdHJlYWQgcmlic1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMxZTI3MzYnO1xuICAgICAgICBmb3IgKGxldCB4ID0gMDsgeCA8IDEyODsgeCArPSAzMikge1xuICAgICAgICAgIGN0eC5maWxsUmVjdCh4LCAwLCAxNCwgMTI4KTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIEJyYXNzL3N0ZWVsIGRpcmVjdGlvbmFsIGNoZXZyb25zIHBvaW50aW5nIHJpZ2h0XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIxNywgMTc5LCAxMDgsIDAuMjgpJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDY7XG4gICAgICAgIGN0eC5saW5lQ2FwID0gJ3JvdW5kJztcbiAgICAgICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICAgICAgZm9yIChjb25zdCBvZmZzZXQgb2YgWzAsIDY0XSkge1xuICAgICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgICBjdHgubW92ZVRvKG9mZnNldCArIDEyLCAyMik7XG4gICAgICAgICAgY3R4LmxpbmVUbyhvZmZzZXQgKyAzOCwgNjQpO1xuICAgICAgICAgIGN0eC5saW5lVG8ob2Zmc2V0ICsgMTIsIDEwNik7XG4gICAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVG9wICYgYm90dG9tIHJpdmV0c1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM4YjZhMzcnO1xuICAgICAgICBmb3IgKGxldCB4ID0gMTY7IHggPCAxMjg7IHggKz0gMzIpIHtcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyh4LCAxMCwgMy41LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LmFyYyh4LCAxMTgsIDMuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIH1cbiAgICAgICAgY2FudmFzVGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcGFya19kb3QnKSkge1xuICAgICAgY29uc3Qgc3BhcmtUZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnc3BhcmtfZG90JywgMTYsIDE2KTtcbiAgICAgIGlmIChzcGFya1RleCkge1xuICAgICAgICBjb25zdCBjdHggPSBzcGFya1RleC5nZXRDb250ZXh0KCk7XG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoOCwgOCwgMSwgOCwgOCwgOCk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjZmZmYmViJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJyNmYmJmMjQnKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjUxLCAxOTEsIDM2LCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDE2LCAxNik7XG4gICAgICAgIHNwYXJrVGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zcGFya0VtaXR0ZXJUZXhSZWFkeSA9IHRydWU7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVdvcmxkKCk6IHZvaWQge1xuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd3b3Jrc2hvcF9iZycpLnNldERlcHRoKDApO1xuICAgIHRoaXMuYmdEaW1tZXIgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAweDBiMTIyMCwgMC4zNClcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXREZXB0aCgxKTtcblxuICAgIC8vIENvbnZleW9yIGZyYW1lICYgcm9sbGluZyBiZWx0XG4gICAgdGhpcy5iZWx0RnJhbWVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuYmVsdFRpbGUgPSB0aGlzLmFkZFxuICAgICAgLnRpbGVTcHJpdGUoMCwgMCwgMTAwMCwgMTIwLCAnYmVsdF9jaGV2cm9uX3RleCcpXG4gICAgICAuc2V0RGVwdGgoMyk7XG5cbiAgICAvLyBTcGlubmluZyBicmFzcyBnZWFycyBhbG9uZyBjb252ZXlvciByb2xsZXJzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGdlYXIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYnJhc3NfZ2VhcicpLnNldERlcHRoKDQpO1xuICAgICAgdGhpcy5nZWFycy5wdXNoKGdlYXIpO1xuICAgIH1cblxuICAgIC8vIERhbmdlciBzZW5zb3IgYXQgcmlnaHQgZW5kIG9mIGJlbHRcbiAgICB0aGlzLmRhbmdlckdhdGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVWYXVsdHMoKTogdm9pZCB7XG4gICAgY29uc3Qgb3JkZXI6IFZlcmJhbFR5cGVbXSA9IFsnZ2VydW5kJywgJ3BhcnRpY2lwbGUnLCAnaW5maW5pdGl2ZSddO1xuICAgIGZvciAoY29uc3QgdHlwZSBvZiBvcmRlcikge1xuICAgICAgY29uc3QgbWV0YSA9IFZBVUxUX01FVEFbdHlwZV07XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTIpO1xuICAgICAgY29uc3QgcGxhdGUgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgY29uc3QgZG9vclNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIG1ldGEudGV4dHVyZUtleSkuc2V0T3JpZ2luKDAuNSk7XG4gICAgICBjb25zdCB0aXRsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBgJHttZXRhLmtleUhpbnR9IFx1MjAyMiAke21ldGEubGFiZWx9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICBzdHJva2U6ICcjMGYxNzJhJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICAgIGNvbnN0IHN1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBtZXRhLnJvbGVUYWcsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgY29sb3I6ICcjZjhmYWZjJyxcbiAgICAgICAgICBzdHJva2U6ICcjMGYxNzJhJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3Qgc3RhbXBDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0QWxwaGEoMCk7XG4gICAgICBjb25zdCBzdGFtcEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IHN0YW1wVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIG1ldGEuc3RhbXBXb3JkLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcyMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZWYwOGEnLFxuICAgICAgICAgIHN0cm9rZTogJyM3YzJkMTInLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgc3RhbXBDb250YWluZXIuYWRkKFtzdGFtcEJnLCBzdGFtcFRleHRdKTtcblxuICAgICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkLnpvbmUoMCwgMCwgMjAwLCAxMjApLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgY29udGFpbmVyLmFkZChbcGxhdGUsIGRvb3JTcHJpdGUsIHRpdGxlVGV4dCwgc3ViVGV4dCwgc3RhbXBDb250YWluZXIsIGhpdFpvbmVdKTtcblxuICAgICAgY29uc3Qgbm9kZTogVmF1bHROb2RlID0ge1xuICAgICAgICB0eXBlLFxuICAgICAgICBjb250YWluZXIsXG4gICAgICAgIHBsYXRlLFxuICAgICAgICBkb29yU3ByaXRlLFxuICAgICAgICB0aXRsZVRleHQsXG4gICAgICAgIHN1YlRleHQsXG4gICAgICAgIHN0YW1wQ29udGFpbmVyLFxuICAgICAgICBzdGFtcEJnLFxuICAgICAgICBzdGFtcFRleHQsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIHc6IDIwMCxcbiAgICAgICAgaDogMTIwLFxuICAgICAgICBob3ZlcmVkOiBmYWxzZSxcbiAgICAgIH07XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICBub2RlLmhvdmVyZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmRyYXdWYXVsdFBsYXRlKG5vZGUsIHRydWUpO1xuICAgICAgfSk7XG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgICBub2RlLmhvdmVyZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5kcmF3VmF1bHRQbGF0ZShub2RlLCBmYWxzZSk7XG4gICAgICB9KTtcbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICAgICAgdGhpcy5yb3V0ZUFjdGl2ZUNhcmQodHlwZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnZhdWx0cy5wdXNoKG5vZGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlTWVudG9yKCk6IHZvaWQge1xuICAgIHRoaXMubWVudG9yQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDE4KTtcbiAgICB0aGlzLm1lbnRvckZyYW1lR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLm1lbnRvclNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuc3ByaXRlKDAsIDAsICdtZW50b3Jfc2hlZXQnLCAwKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEuMCk7XG4gICAgdGhpcy5idWJibGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuYnViYmxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyMxZTI5M2InLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogNDIwIH0sXG4gICAgICAgIGxpbmVTcGFjaW5nOiAzLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgIHRoaXMubWVudG9yQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLm1lbnRvckZyYW1lR2Z4LFxuICAgICAgdGhpcy5tZW50b3JTcHJpdGUsXG4gICAgICB0aGlzLmJ1YmJsZUdmeCxcbiAgICAgIHRoaXMuYnViYmxlVGV4dCxcbiAgICBdKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkQmFyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzMCk7XG5cbiAgICBjb25zdCBtb25vU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgY29sb3I6ICcjZmVmM2M3JyxcbiAgICB9O1xuXG4gICAgdGhpcy5odWRTaGlmdFRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTSElGVCAxJywgbW9ub1N0eWxlKS5zZXRPcmlnaW4oMCwgMC41KS5zZXREZXB0aCgzMSk7XG4gICAgdGhpcy5odWRDYXNlc1RleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdDQVNFUyAwLzgnLCBtb25vU3R5bGUpLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDMxKTtcbiAgICB0aGlzLmh1ZFRpbWVyVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMDE6MzUnLCB7IC4uLm1vbm9TdHlsZSwgY29sb3I6ICcjMzhiZGY4JyB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMzEpO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTQ09SRSAwJywgeyAuLi5tb25vU3R5bGUsIGNvbG9yOiAnI2ZkZTA0NycgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldERlcHRoKDMxKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ3gwJywgeyAuLi5tb25vU3R5bGUsIGNvbG9yOiAnI2ZiOTIzYycgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgLnNldERlcHRoKDMxKTtcblxuICAgIC8vIFgtUmF5IFRvZ2dsZSBCdXR0b25cbiAgICB0aGlzLnhyYXlCdG5Db250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMzIpO1xuICAgIHRoaXMueHJheUJ0bkJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnhyYXlCdG5UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdYLVJBWScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0xpbGl0YU9uZSwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTZweCcsXG4gICAgICAgIGNvbG9yOiAnI2VjZmVmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMueHJheUJ0bkNvbnRhaW5lci5hZGQoW3RoaXMueHJheUJ0bkJnLCB0aGlzLnhyYXlCdG5UZXh0XSk7XG5cbiAgICAvLyBIZWxwIEJ1dHRvblxuICAgIHRoaXMuaGVscEJ0bkNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgzMik7XG4gICAgdGhpcy5oZWxwQnRuQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuaGVscEJ0blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJz8nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdMaWxpdGFPbmUsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBjb2xvcjogJyNmZWYzYzcnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmhlbHBCdG5Db250YWluZXIuYWRkKFt0aGlzLmhlbHBCdG5CZywgdGhpcy5oZWxwQnRuVGV4dF0pO1xuXG4gICAgLy8gTXV0ZSBCdXR0b25cbiAgICB0aGlzLm11dGVCdG5Db250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMzIpO1xuICAgIHRoaXMubXV0ZUJ0bkJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLm11dGVCdG5UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTRlggT04nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZlZjNjNycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lci5hZGQoW3RoaXMubXV0ZUJ0bkJnLCB0aGlzLm11dGVCdG5UZXh0XSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVhyYXlMZW5zKCk6IHZvaWQge1xuICAgIHRoaXMueHJheUJlYW1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI0KTtcbiAgICB0aGlzLnhyYXlMZW5zU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAneHJheV9sZW5zJylcbiAgICAgIC5zZXREZXB0aCgyNSlcbiAgICAgIC5zZXRBbHBoYSgwKVxuICAgICAgLnNldE9yaWdpbigwLjQyLCAwLjQyKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZElucHV0cygpOiB2b2lkIHtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bicsIChldmVudDogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgICBpZiAoZXZlbnQua2V5ID09PSAnMScpIHtcbiAgICAgICAgdGhpcy5yb3V0ZUFjdGl2ZUNhcmQoJ2dlcnVuZCcpO1xuICAgICAgfSBlbHNlIGlmIChldmVudC5rZXkgPT09ICcyJykge1xuICAgICAgICB0aGlzLnJvdXRlQWN0aXZlQ2FyZCgncGFydGljaXBsZScpO1xuICAgICAgfSBlbHNlIGlmIChldmVudC5rZXkgPT09ICczJykge1xuICAgICAgICB0aGlzLnJvdXRlQWN0aXZlQ2FyZCgnaW5maW5pdGl2ZScpO1xuICAgICAgfSBlbHNlIGlmIChldmVudC5jb2RlID09PSAnU3BhY2UnIHx8IGV2ZW50LmtleSA9PT0gJ3gnIHx8IGV2ZW50LmtleSA9PT0gJ1gnKSB7XG4gICAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMudG9nZ2xlWHJheSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gR2xvYmFsIGRyYWcgaGFuZGxlcnMgZm9yIHN1c3BlY3QgZG9zc2llciBjYXJkXG4gICAgdGhpcy5pbnB1dC5vbihcbiAgICAgICdkcmFnJyxcbiAgICAgIChcbiAgICAgICAgX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLFxuICAgICAgICBnYW1lT2JqZWN0OiBQaGFzZXIuR2FtZU9iamVjdHMuR2FtZU9iamVjdCxcbiAgICAgICAgZHJhZ1g6IG51bWJlcixcbiAgICAgICAgZHJhZ1k6IG51bWJlclxuICAgICAgKSA9PiB7XG4gICAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLmFjdGl2ZURvc3NpZXI7XG4gICAgICAgIGlmICghY2FyZCB8fCBjYXJkLnJlc29sdmluZyB8fCBnYW1lT2JqZWN0ICE9PSBjYXJkLmhpdFpvbmUpIHJldHVybjtcbiAgICAgICAgY2FyZC5kcmFnZ2luZyA9IHRydWU7XG4gICAgICAgIGNhcmQuY29udGFpbmVyLnNldFBvc2l0aW9uKGRyYWdYLCBkcmFnWSk7XG4gICAgICAgIGNhcmQuY29udGFpbmVyLnNldFNjYWxlKDEuMDMpO1xuICAgICAgICB0aGlzLmhpZ2hsaWdodFZhdWx0VW5kZXJQb2ludChkcmFnWCwgZHJhZ1kpO1xuICAgICAgfVxuICAgICk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKFxuICAgICAgJ2RyYWdlbmQnLFxuICAgICAgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgZ2FtZU9iamVjdDogUGhhc2VyLkdhbWVPYmplY3RzLkdhbWVPYmplY3QpID0+IHtcbiAgICAgICAgY29uc3QgY2FyZCA9IHRoaXMuYWN0aXZlRG9zc2llcjtcbiAgICAgICAgaWYgKCFjYXJkIHx8IGNhcmQucmVzb2x2aW5nIHx8IGdhbWVPYmplY3QgIT09IGNhcmQuaGl0Wm9uZSkgcmV0dXJuO1xuICAgICAgICBjb25zdCBkcm9wWCA9IGNhcmQuY29udGFpbmVyLng7XG4gICAgICAgIGNvbnN0IGRyb3BZID0gY2FyZC5jb250YWluZXIueTtcbiAgICAgICAgY29uc3QgdGFyZ2V0VmF1bHQgPSB0aGlzLmZpbmRWYXVsdEF0UG9pbnQoZHJvcFgsIGRyb3BZKTtcbiAgICAgICAgY2FyZC5kcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLmNsZWFyVmF1bHRIb3ZlckhpZ2hsaWdodHMoKTtcblxuICAgICAgICBpZiAodGFyZ2V0VmF1bHQpIHtcbiAgICAgICAgICB0aGlzLnJvdXRlQWN0aXZlQ2FyZCh0YXJnZXRWYXVsdC50eXBlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBTbmFwIGJhY2sgb250byBjb252ZXlvciBiZWx0XG4gICAgICAgICAgY29uc3QgYmVsdFggPSB0aGlzLmdldENhcmRCZWx0WChjYXJkLnByb2dyZXNzLCBjYXJkLndpZHRoKTtcbiAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgdGFyZ2V0czogY2FyZC5jb250YWluZXIsXG4gICAgICAgICAgICB4OiBiZWx0WCxcbiAgICAgICAgICAgIHk6IHRoaXMuYmVsdFksXG4gICAgICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBQVUJMSUMgQ09OVFJPTCBBUEkgPT09PT09PT09PT09PT09PT09PT1cblxuICBwdWJsaWMgc3RhcnRTaGlmdChzaGlmdE51bWJlciA9IDEpOiB2b2lkIHtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcblxuICAgIHRoaXMuc2hpZnQgPSBNYXRoLm1heCgxLCBzaGlmdE51bWJlcik7XG4gICAgdGhpcy5zaGlmdENvbmZpZyA9IGdldFNoaWZ0Q29uZmlnKHRoaXMuc2hpZnQpO1xuICAgIHRoaXMuZGVjayA9IGJ1aWxkU2hpZnREZWNrKHRoaXMuc2hpZnRDb25maWcpO1xuICAgIHRoaXMuZGVja0N1cnNvciA9IDA7XG4gICAgdGhpcy5zY29yZSA9IHRoaXMuc2hpZnQgPT09IDEgPyAwIDogdGhpcy5zY29yZTtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgdGhpcy53cm9uZ0NvdW50ID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnRpbWVMZWZ0ID0gdGhpcy5zaGlmdENvbmZpZy50aW1lTGltaXRTZWM7XG4gICAgdGhpcy54cmF5QWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNwYXduQ29vbGRvd24gPSAwLjI1O1xuXG4gICAgdGhpcy5kZXN0cm95QWN0aXZlRG9zc2llcigpO1xuICAgIHRoaXMudXBkYXRlSHVkVGV4dHMoKTtcbiAgICB0aGlzLmRyYXdYcmF5QnV0dG9uKCk7XG4gICAgdGhpcy5zZXRNZW50b3JTdGF0ZShcbiAgICAgIDAsXG4gICAgICB0aGlzLnNoaWZ0ID09PSAxXG4gICAgICAgID8gcGlja1JhbmRvbShNRU5UT1JfUVVJUFMud2VsY29tZSlcbiAgICAgICAgOiBgU2hpZnQgJHt0aGlzLnNoaWZ0fSBzdGFydGVkISBDb252ZXlvciBzcGVlZCBpbmNyZWFzZWQgXHUyMDE0IHN0YXkgc2hhcnAhYFxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlWHJheShmb3JjZT86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IG5leHQgPSB0eXBlb2YgZm9yY2UgPT09ICdib29sZWFuJyA/IGZvcmNlIDogIXRoaXMueHJheUFjdGl2ZTtcbiAgICBpZiAobmV4dCA9PT0gdGhpcy54cmF5QWN0aXZlKSByZXR1cm47XG4gICAgdGhpcy54cmF5QWN0aXZlID0gbmV4dDtcbiAgICBnYW1lQXVkaW8ucGxheVNmeCgneHJheScpO1xuICAgIHRoaXMuZHJhd1hyYXlCdXR0b24oKTtcbiAgICB0aGlzLnJlZnJlc2hBY3RpdmVDYXJkQ2x1ZSgpO1xuICAgIGlmICh0aGlzLnhyYXlBY3RpdmUpIHtcbiAgICAgIHRoaXMuc2V0TWVudG9yU3RhdGUoMywgcGlja1JhbmRvbShNRU5UT1JfUVVJUFMueHJheSkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBzaGlmdDogdGhpcy5zaGlmdCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBjb3JyZWN0OiB0aGlzLmNvcnJlY3RDb3VudCxcbiAgICAgIHRvdGFsQ2FyZHM6IHRoaXMuc2hpZnRDb25maWcuY2FyZHNQZXJTaGlmdCxcbiAgICAgIGNhcmRzUmVtYWluaW5nOlxuICAgICAgICBNYXRoLm1heCgwLCB0aGlzLmRlY2subGVuZ3RoIC0gdGhpcy5kZWNrQ3Vyc29yKSArXG4gICAgICAgICh0aGlzLmFjdGl2ZURvc3NpZXIgJiYgIXRoaXMuYWN0aXZlRG9zc2llci5yZXNvbHZpbmcgPyAxIDogMCksXG4gICAgICB0aW1lTGVmdDogTWF0aC5tYXgoMCwgTWF0aC5yb3VuZCh0aGlzLnRpbWVMZWZ0ICogMTApIC8gMTApLFxuICAgICAgeHJheUFjdGl2ZTogdGhpcy54cmF5QWN0aXZlLFxuICAgICAgYWN0aXZlQ2FyZElkOiB0aGlzLmFjdGl2ZURvc3NpZXI/Lml0ZW0uaWQgPz8gbnVsbCxcbiAgICAgIGFjdGl2ZUNhcmRBbnN3ZXI6IHRoaXMuYWN0aXZlRG9zc2llcj8uaXRlbS5hbnN3ZXIgPz8gbnVsbCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHRTZWNvbmRzKSk7XG5cbiAgICAvLyBSb3RhdGUgZ2VhcnMgJiBzY3JvbGwgYmVsdCBjb250aW51b3VzbHkgZm9yIGxpdmUgd29ya3Nob3AgbW90aW9uXG4gICAgY29uc3QgYmVsdFNwZWVkUHggPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCA/IDk1ICsgdGhpcy5zaGlmdCAqIDE0IDogMzg7XG4gICAgdGhpcy5iZWx0VGlsZS50aWxlUG9zaXRpb25YIC09IGJlbHRTcGVlZFB4ICogZHQ7XG4gICAgY29uc3QgZ2VhclJvdCA9IChiZWx0U3BlZWRQeCAvIDQ4KSAqIGR0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5nZWFycy5sZW5ndGg7IGkrKykge1xuICAgICAgdGhpcy5nZWFyc1tpXS5yb3RhdGlvbiArPSBpICUgMiA9PT0gMCA/IGdlYXJSb3QgOiAtZ2VhclJvdDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5pZGxlRGVtb1BoYXNlICs9IGR0O1xuICAgICAgdGhpcy54cmF5TGVuc1Nwcml0ZS5zZXRBbHBoYSgwKTtcbiAgICAgIHRoaXMueHJheUJlYW1HZnguY2xlYXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDb3VudGRvd24gc2hpZnQgdGltZXJcbiAgICB0aGlzLnRpbWVMZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lTGVmdCAtIGR0KTtcbiAgICBpZiAodGhpcy50aW1lTGVmdCA8PSAwKSB7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFNwYXduIG5leHQgc3VzcGVjdCBkb3NzaWVyIGlmIGJlbHQgaXMgY2xlYXJcbiAgICBpZiAoIXRoaXMuYWN0aXZlRG9zc2llcikge1xuICAgICAgdGhpcy5zcGF3bkNvb2xkb3duIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3Bhd25Db29sZG93biA8PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLmRlY2tDdXJzb3IgPCB0aGlzLmRlY2subGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy5zcGF3bk5leHREb3NzaWVyKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5maW5pc2hTaGlmdChmYWxzZSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICghdGhpcy5hY3RpdmVEb3NzaWVyLmRyYWdnaW5nICYmICF0aGlzLmFjdGl2ZURvc3NpZXIucmVzb2x2aW5nKSB7XG4gICAgICAvLyBBZHZhbmNlIGNhcmQgYWxvbmcgdGhlIGNvbnZleW9yIGJlbHRcbiAgICAgIGNvbnN0IHNsb3dGYWN0b3IgPSB0aGlzLnhyYXlBY3RpdmUgPyAwLjU4IDogMS4wO1xuICAgICAgdGhpcy5hY3RpdmVEb3NzaWVyLnByb2dyZXNzICs9IHRoaXMuc2hpZnRDb25maWcuY29udmV5b3JTcGVlZCAqIHNsb3dGYWN0b3IgKiBkdDtcbiAgICAgIGNvbnN0IHRhcmdldFggPSB0aGlzLmdldENhcmRCZWx0WCh0aGlzLmFjdGl2ZURvc3NpZXIucHJvZ3Jlc3MsIHRoaXMuYWN0aXZlRG9zc2llci53aWR0aCk7XG4gICAgICB0aGlzLmFjdGl2ZURvc3NpZXIuY29udGFpbmVyLnNldFBvc2l0aW9uKHRhcmdldFgsIHRoaXMuYmVsdFkpO1xuXG4gICAgICAvLyBTdWJ0bGUgcmh5dGhtaWMgY29udmV5b3IgY2xpY2tcbiAgICAgIHRoaXMuY29udmV5b3JUaWNrQWNjdW0gKz0gZHQgKiAodGhpcy54cmF5QWN0aXZlID8gMC42IDogMS4wKTtcbiAgICAgIGlmICh0aGlzLmNvbnZleW9yVGlja0FjY3VtID49IDEuMSkge1xuICAgICAgICB0aGlzLmNvbnZleW9yVGlja0FjY3VtID0gMDtcbiAgICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2NvbnZleW9yX3RpY2snLCB7IHZvbHVtZTogMC4yNSwgaml0dGVyOiAwLjA4IH0pO1xuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBpZiBjYXJkIGZlbGwgb2ZmIHRoZSByaWdodCBlbmQgb2YgdGhlIGJlbHRcbiAgICAgIGlmICh0aGlzLmFjdGl2ZURvc3NpZXIucHJvZ3Jlc3MgPj0gMS4wKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQmVsdE1pc3MoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVhyYXlMZW5zVmlzdWFsKGR0KTtcbiAgICB0aGlzLnVwZGF0ZUh1ZFRleHRzKCk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZGVsdGEgLyAxMDAwKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IERPU1NJRVIgQ0FSRFMgJiBTT1JUSU5HID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBzcGF3bk5leHREb3NzaWVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGl0ZW0gPSB0aGlzLmRlY2tbdGhpcy5kZWNrQ3Vyc29yXTtcbiAgICBjb25zdCBpbmRleEluU2hpZnQgPSB0aGlzLmRlY2tDdXJzb3IgKyAxO1xuICAgIHRoaXMuZGVja0N1cnNvciArPSAxO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA0ODAgfHwgdGhpcy52aWV3VyA8IDc2MDtcbiAgICBjb25zdCBjYXJkVyA9IE1hdGgubWluKDU0MCwgTWF0aC5tYXgoMzIwLCBNYXRoLnJvdW5kKHRoaXMudmlld1cgKiAoY29tcGFjdCA/IDAuNTggOiAwLjQ0KSkpKTtcbiAgICBjb25zdCBjYXJkSCA9IGNvbXBhY3QgPyAxMDQgOiAxMzQ7XG5cbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIodGhpcy5iZWx0TGVmdFgsIHRoaXMuYmVsdFkpLnNldERlcHRoKDIwKTtcbiAgICBjb25zdCB4cmF5R2xvdyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gRHJhdyBwYXJjaG1lbnQgZG9zc2llciBjYXJkXG4gICAgYmcuZmlsbFN0eWxlKDB4ZmRmNWUyLCAxKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLWNhcmRXIC8gMiwgLWNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNCk7XG4gICAgYmcubGluZVN0eWxlKDMsIGl0ZW0uaXNNaXhVcCA/IDB4ZGMyNjI2IDogMHg5MjY4MmUsIDEpO1xuICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KC1jYXJkVyAvIDIsIC1jYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMTQpO1xuICAgIC8vIEJyYXNzIHRvcCB0YWIgYWNjZW50XG4gICAgYmcuZmlsbFN0eWxlKDB4YjQ4MjNjLCAxKTtcbiAgICBiZy5maWxsUm91bmRlZFJlY3QoLWNhcmRXIC8gMiArIDE2LCAtY2FyZEggLyAyIC0gNiwgOTgsIDEyLCA1KTtcblxuICAgIGNvbnN0IGNhc2VMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgtY2FyZFcgLyAyICsgMTYsIC1jYXJkSCAvIDIgKyAxMSwgYENBU0UgIyR7U3RyaW5nKGluZGV4SW5TaGlmdCkucGFkU3RhcnQoMiwgJzAnKX1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzExcHgnIDogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyM3ODM1MGYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMCk7XG5cbiAgICBjb25zdCBtaXh1cEJhZGdlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KGNhcmRXIC8gMiAtIDE0LCAtY2FyZEggLyAyICsgMTAsIGl0ZW0uaXNNaXhVcCA/ICdNSVgtVVAhJyA6ICdTVVNQRUNUJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogY29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6IGl0ZW0uaXNNaXhVcCA/ICcjZmZmZmZmJyA6ICcjNDc1NTY5JyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiBpdGVtLmlzTWl4VXAgPyAnI2RjMjYyNicgOiAnI2UyZDRiNycsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMCk7XG5cbiAgICAvLyBCdWlsZCBzZW50ZW5jZSB3aXRoIGJyaWdodGx5IGhpZ2hsaWdodGVkIHZlcmJhbCBwaWxsIVxuICAgIGNvbnN0IHNlbnRlbmNlQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIGNvbXBhY3QgPyAtNCA6IC04KTtcbiAgICBjb25zdCBmb250U2l6ZSA9IGNvbXBhY3QgPyAxNSA6IDE5O1xuICAgIGNvbnN0IHsgdmVyYmFsWCwgdmVyYmFsWSB9ID0gdGhpcy5idWlsZEhpZ2hsaWdodGVkU2VudGVuY2UoXG4gICAgICBzZW50ZW5jZUNvbnRhaW5lcixcbiAgICAgIGl0ZW0sXG4gICAgICBjYXJkVyAtIDMyLFxuICAgICAgZm9udFNpemVcbiAgICApO1xuXG4gICAgLy8gQ2x1ZSAvIFgtUmF5IFJlYWRvdXQgc3RyaXAgYXQgYm90dG9tIG9mIGNhcmRcbiAgICBjb25zdCBjbHVlSCA9IGNvbXBhY3QgPyAyOCA6IDM0O1xuICAgIGNvbnN0IGNsdWVZID0gY2FyZEggLyAyIC0gY2x1ZUggLyAyIC0gNjtcbiAgICBjb25zdCBjbHVlQmFyQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGNsdWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIGNsdWVZLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogY29tcGFjdCA/ICcxMS41cHgnIDogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyMzMzQxNTUnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBjYXJkVyAtIDI4IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgLy8gSW50ZXJhY3RpdmUgZHJhZyB6b25lXG4gICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZSgwLCAwLCBjYXJkVywgY2FyZEgpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlLCBkcmFnZ2FibGU6IHRydWUgfSk7XG4gICAgdGhpcy5pbnB1dC5zZXREcmFnZ2FibGUoaGl0Wm9uZSk7XG5cbiAgICAvLyBIb3ZlcmluZyBwb2ludGVyIG92ZXIgY2FyZCBzdWJ0bHkgdHJpZ2dlcnMgWC1SYXkgcHJldmlldyBpZiBwbGF5ZXIgaG92ZXJzIG9uIGRlc2t0b3BcbiAgICBoaXRab25lLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0NvYXJzZVBvaW50ZXIgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy54cmF5QWN0aXZlKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlWHJheSh0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW1xuICAgICAgeHJheUdsb3csXG4gICAgICBiZyxcbiAgICAgIGNhc2VMYWJlbCxcbiAgICAgIG1peHVwQmFkZ2UsXG4gICAgICBzZW50ZW5jZUNvbnRhaW5lcixcbiAgICAgIGNsdWVCYXJCZyxcbiAgICAgIGNsdWVUZXh0LFxuICAgICAgaGl0Wm9uZSxcbiAgICBdKTtcblxuICAgIHRoaXMuYWN0aXZlRG9zc2llciA9IHtcbiAgICAgIGl0ZW0sXG4gICAgICBpbmRleEluU2hpZnQsXG4gICAgICBjb250YWluZXIsXG4gICAgICBiZyxcbiAgICAgIHhyYXlHbG93LFxuICAgICAgY2FzZUxhYmVsLFxuICAgICAgbWl4dXBCYWRnZSxcbiAgICAgIHNlbnRlbmNlQ29udGFpbmVyLFxuICAgICAgY2x1ZUJhckJnLFxuICAgICAgY2x1ZVRleHQsXG4gICAgICBoaXRab25lLFxuICAgICAgcHJvZ3Jlc3M6IDAuMDQsXG4gICAgICB3aWR0aDogY2FyZFcsXG4gICAgICBoZWlnaHQ6IGNhcmRILFxuICAgICAgdmVyYmFsT2Zmc2V0WDogdmVyYmFsWCxcbiAgICAgIHZlcmJhbE9mZnNldFk6IHZlcmJhbFkgKyAoY29tcGFjdCA/IC00IDogLTgpLFxuICAgICAgZHJhZ2dpbmc6IGZhbHNlLFxuICAgICAgcmVzb2x2aW5nOiBmYWxzZSxcbiAgICB9O1xuXG4gICAgY29uc3Qgc3RhcnRYID0gdGhpcy5nZXRDYXJkQmVsdFgodGhpcy5hY3RpdmVEb3NzaWVyLnByb2dyZXNzLCBjYXJkVyk7XG4gICAgY29udGFpbmVyLnNldFBvc2l0aW9uKHN0YXJ0WCAtIDQwLCB0aGlzLmJlbHRZKTtcbiAgICBjb250YWluZXIuc2V0U2NhbGUoMC45Mik7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgIHg6IHN0YXJ0WCxcbiAgICAgIHNjYWxlOiAxLFxuICAgICAgZHVyYXRpb246IDIyMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5yZWZyZXNoQWN0aXZlQ2FyZENsdWUoKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZFRleHRzKCk7XG5cbiAgICBpZiAoaXRlbS5pc01peFVwKSB7XG4gICAgICB0aGlzLnNldE1lbnRvclN0YXRlKDMsIHBpY2tSYW5kb20oTUVOVE9SX1FVSVBTLm1peHVwKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEhpZ2hsaWdodGVkU2VudGVuY2UoXG4gICAgcGFyZW50OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyLFxuICAgIGl0ZW06IFNlbnRlbmNlSXRlbSxcbiAgICBtYXhXaWR0aDogbnVtYmVyLFxuICAgIGZvbnRTaXplOiBudW1iZXJcbiAgKTogeyB2ZXJiYWxYOiBudW1iZXI7IHZlcmJhbFk6IG51bWJlciB9IHtcbiAgICAvLyBMYXkgb3V0IHdvcmRzIHdpdGggY2xlYW4gd3JhcHBpbmcgYW5kIGEgYnJpZ2h0IGdvbGQgcGlsbCBiZWhpbmQgdGhlIHRhcmdldCB2ZXJiYWxcbiAgICBjb25zdCB0b2tlbnM6IHsgdGV4dDogc3RyaW5nOyBpc1ZlcmJhbDogYm9vbGVhbiB9W10gPSBbXTtcbiAgICBjb25zdCBwdXNoV29yZHMgPSAoc3RyOiBzdHJpbmcsIGlzVmVyYmFsOiBib29sZWFuKSA9PiB7XG4gICAgICBjb25zdCB0cmltbWVkID0gc3RyLnRyaW0oKTtcbiAgICAgIGlmICghdHJpbW1lZCkgcmV0dXJuO1xuICAgICAgZm9yIChjb25zdCB3b3JkIG9mIHRyaW1tZWQuc3BsaXQoL1xccysvKSkge1xuICAgICAgICB0b2tlbnMucHVzaCh7IHRleHQ6IHdvcmQsIGlzVmVyYmFsIH0pO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBwdXNoV29yZHMoaXRlbS5iZWZvcmUsIGZhbHNlKTtcbiAgICAvLyBLZWVwIG11bHRpLXdvcmQgaW5maW5pdGl2ZSAoZS5nLiwgXCJ0byByZWFkXCIpIHRvZ2V0aGVyIGluIG9uZSBoaWdobGlnaHRlZCBwaWxsIVxuICAgIHRva2Vucy5wdXNoKHsgdGV4dDogaXRlbS52ZXJiYWwsIGlzVmVyYmFsOiB0cnVlIH0pO1xuICAgIHB1c2hXb3JkcyhpdGVtLmFmdGVyLCBmYWxzZSk7XG5cbiAgICAvLyBNZWFzdXJlIHRva2Vuc1xuICAgIGNvbnN0IHNwYWNlVyA9IE1hdGgucm91bmQoZm9udFNpemUgKiAwLjMyKTtcbiAgICBjb25zdCBsaW5lSGVpZ2h0ID0gTWF0aC5yb3VuZChmb250U2l6ZSAqIDEuNDgpO1xuICAgIGNvbnN0IG1lYXN1cmVkOiB7IHRleHQ6IHN0cmluZzsgaXNWZXJiYWw6IGJvb2xlYW47IHc6IG51bWJlcjsgaDogbnVtYmVyIH1bXSA9IFtdO1xuICAgIGZvciAoY29uc3QgdG9rIG9mIHRva2Vucykge1xuICAgICAgY29uc3QgdG1wID0gdGhpcy5hZGQudGV4dCgwLCAwLCB0b2sudGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogYCR7Zm9udFNpemV9cHhgLFxuICAgICAgICBmb250U3R5bGU6IHRvay5pc1ZlcmJhbCA/ICdib2xkJyA6ICdub3JtYWwnLFxuICAgICAgfSk7XG4gICAgICBjb25zdCBwYWQgPSB0b2suaXNWZXJiYWwgPyAxMiA6IDA7XG4gICAgICBtZWFzdXJlZC5wdXNoKHtcbiAgICAgICAgdGV4dDogdG9rLnRleHQsXG4gICAgICAgIGlzVmVyYmFsOiB0b2suaXNWZXJiYWwsXG4gICAgICAgIHc6IHRtcC53aWR0aCArIHBhZCxcbiAgICAgICAgaDogdG1wLmhlaWdodCxcbiAgICAgIH0pO1xuICAgICAgdG1wLmRlc3Ryb3koKTtcbiAgICB9XG5cbiAgICAvLyBXcmFwIGludG8gbGluZXNcbiAgICBjb25zdCBsaW5lczogdHlwZW9mIG1lYXN1cmVkW10gPSBbXTtcbiAgICBsZXQgY3VycmVudExpbmU6IHR5cGVvZiBtZWFzdXJlZCA9IFtdO1xuICAgIGxldCBjdXJyZW50VyA9IDA7XG5cbiAgICBmb3IgKGNvbnN0IG0gb2YgbWVhc3VyZWQpIHtcbiAgICAgIGNvbnN0IGFkZFcgPSBjdXJyZW50TGluZS5sZW5ndGggPT09IDAgPyBtLncgOiBzcGFjZVcgKyBtLnc7XG4gICAgICBpZiAoY3VycmVudExpbmUubGVuZ3RoID4gMCAmJiBjdXJyZW50VyArIGFkZFcgPiBtYXhXaWR0aCkge1xuICAgICAgICBsaW5lcy5wdXNoKGN1cnJlbnRMaW5lKTtcbiAgICAgICAgY3VycmVudExpbmUgPSBbbV07XG4gICAgICAgIGN1cnJlbnRXID0gbS53O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3VycmVudExpbmUucHVzaChtKTtcbiAgICAgICAgY3VycmVudFcgKz0gYWRkVztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGN1cnJlbnRMaW5lLmxlbmd0aCA+IDApIGxpbmVzLnB1c2goY3VycmVudExpbmUpO1xuXG4gICAgY29uc3QgdG90YWxIID0gbGluZXMubGVuZ3RoICogbGluZUhlaWdodDtcbiAgICBsZXQgdmVyYmFsWCA9IDA7XG4gICAgbGV0IHZlcmJhbFkgPSAwO1xuXG4gICAgbGluZXMuZm9yRWFjaCgobGluZSwgcm93SWR4KSA9PiB7XG4gICAgICBjb25zdCBsaW5lVyA9XG4gICAgICAgIGxpbmUucmVkdWNlKChhY2MsIG0pID0+IGFjYyArIG0udywgMCkgKyBNYXRoLm1heCgwLCBsaW5lLmxlbmd0aCAtIDEpICogc3BhY2VXO1xuICAgICAgbGV0IGN1cnNvclggPSAtbGluZVcgLyAyO1xuICAgICAgY29uc3QgeSA9IC10b3RhbEggLyAyICsgcm93SWR4ICogbGluZUhlaWdodCArIGxpbmVIZWlnaHQgLyAyO1xuXG4gICAgICBmb3IgKGNvbnN0IG0gb2YgbGluZSkge1xuICAgICAgICBjb25zdCBjeCA9IGN1cnNvclggKyBtLncgLyAyO1xuICAgICAgICBpZiAobS5pc1ZlcmJhbCkge1xuICAgICAgICAgIGNvbnN0IHBpbGwgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgICAgIHBpbGwuZmlsbFN0eWxlKDB4ZmRlMDQ3LCAxKTtcbiAgICAgICAgICBwaWxsLmZpbGxSb3VuZGVkUmVjdChjdXJzb3JYLCB5IC0gbS5oIC8gMiAtIDIsIG0udywgbS5oICsgNCwgNyk7XG4gICAgICAgICAgcGlsbC5saW5lU3R5bGUoMiwgMHhiNDUzMDksIDEpO1xuICAgICAgICAgIHBpbGwuc3Ryb2tlUm91bmRlZFJlY3QoY3Vyc29yWCwgeSAtIG0uaCAvIDIgLSAyLCBtLncsIG0uaCArIDQsIDcpO1xuICAgICAgICAgIHBhcmVudC5hZGQocGlsbCk7XG4gICAgICAgICAgdmVyYmFsWCA9IGN4O1xuICAgICAgICAgIHZlcmJhbFkgPSB5O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChjeCwgeSwgbS50ZXh0LCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgICAgZm9udFNpemU6IGAke2ZvbnRTaXplfXB4YCxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogbS5pc1ZlcmJhbCA/ICdib2xkJyA6ICdub3JtYWwnLFxuICAgICAgICAgICAgY29sb3I6IG0uaXNWZXJiYWwgPyAnIzExMTgyNycgOiAnIzFlMjkzYicsXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgICAgIHBhcmVudC5hZGQodHh0KTtcbiAgICAgICAgY3Vyc29yWCArPSBtLncgKyBzcGFjZVc7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICByZXR1cm4geyB2ZXJiYWxYLCB2ZXJiYWxZIH07XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hBY3RpdmVDYXJkQ2x1ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkID0gdGhpcy5hY3RpdmVEb3NzaWVyO1xuICAgIGlmICghY2FyZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA0ODAgfHwgdGhpcy52aWV3VyA8IDc2MDtcbiAgICBjb25zdCBjbHVlSCA9IGNvbXBhY3QgPyAyOCA6IDM0O1xuICAgIGNvbnN0IGNsdWVZID0gY2FyZC5oZWlnaHQgLyAyIC0gY2x1ZUggLyAyIC0gNjtcblxuICAgIGNhcmQuY2x1ZUJhckJnLmNsZWFyKCk7XG4gICAgY2FyZC54cmF5R2xvdy5jbGVhcigpO1xuXG4gICAgaWYgKHRoaXMueHJheUFjdGl2ZSkge1xuICAgICAgLy8gR2xvd2luZyBjeWFuIGJsdWVwcmludCBYLVJheSBmcmFtZVxuICAgICAgY2FyZC54cmF5R2xvdy5saW5lU3R5bGUoNiwgMHgyMmQzZWUsIDAuNTUpO1xuICAgICAgY2FyZC54cmF5R2xvdy5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgICAgLWNhcmQud2lkdGggLyAyIC0gNCxcbiAgICAgICAgLWNhcmQuaGVpZ2h0IC8gMiAtIDQsXG4gICAgICAgIGNhcmQud2lkdGggKyA4LFxuICAgICAgICBjYXJkLmhlaWdodCArIDgsXG4gICAgICAgIDE3XG4gICAgICApO1xuICAgICAgY2FyZC5jbHVlQmFyQmcuZmlsbFN0eWxlKDB4MGYyOTQyLCAwLjk2KTtcbiAgICAgIGNhcmQuY2x1ZUJhckJnLmZpbGxSb3VuZGVkUmVjdCgtY2FyZC53aWR0aCAvIDIgKyAxMCwgY2x1ZVkgLSBjbHVlSCAvIDIsIGNhcmQud2lkdGggLSAyMCwgY2x1ZUgsIDgpO1xuICAgICAgY2FyZC5jbHVlQmFyQmcubGluZVN0eWxlKDIsIDB4MjJkM2VlLCAxKTtcbiAgICAgIGNhcmQuY2x1ZUJhckJnLnN0cm9rZVJvdW5kZWRSZWN0KC1jYXJkLndpZHRoIC8gMiArIDEwLCBjbHVlWSAtIGNsdWVIIC8gMiwgY2FyZC53aWR0aCAtIDIwLCBjbHVlSCwgOCk7XG4gICAgICBjYXJkLmNsdWVUZXh0LnNldENvbG9yKCcjYTVmM2ZjJyk7XG4gICAgICBjYXJkLmNsdWVUZXh0LnNldFRleHQoYFgtUkFZOiAke2NhcmQuaXRlbS54cmF5VGVzdH1gKTtcbiAgICB9IGVsc2UgaWYgKGNhcmQuaXRlbS5pc01peFVwKSB7XG4gICAgICBjYXJkLmNsdWVCYXJCZy5maWxsU3R5bGUoMHhmZWYyZjIsIDAuOTUpO1xuICAgICAgY2FyZC5jbHVlQmFyQmcuZmlsbFJvdW5kZWRSZWN0KC1jYXJkLndpZHRoIC8gMiArIDEwLCBjbHVlWSAtIGNsdWVIIC8gMiwgY2FyZC53aWR0aCAtIDIwLCBjbHVlSCwgOCk7XG4gICAgICBjYXJkLmNsdWVCYXJCZy5saW5lU3R5bGUoMiwgMHhlZjQ0NDQsIDAuOCk7XG4gICAgICBjYXJkLmNsdWVCYXJCZy5zdHJva2VSb3VuZGVkUmVjdCgtY2FyZC53aWR0aCAvIDIgKyAxMCwgY2x1ZVkgLSBjbHVlSCAvIDIsIGNhcmQud2lkdGggLSAyMCwgY2x1ZUgsIDgpO1xuICAgICAgY2FyZC5jbHVlVGV4dC5zZXRDb2xvcignIzk5MWIxYicpO1xuICAgICAgY2FyZC5jbHVlVGV4dC5zZXRUZXh0KGNhcmQuaXRlbS5zY3JhbWJsZWRDbHVlID8/ICdNSVgtVVAhIEFjdGl2YXRlIFgtUmF5IHRvIHVuc2NyYW1ibGUhJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNhcmQuY2x1ZUJhckJnLmZpbGxTdHlsZSgweGVmZTJjMiwgMC45KTtcbiAgICAgIGNhcmQuY2x1ZUJhckJnLmZpbGxSb3VuZGVkUmVjdCgtY2FyZC53aWR0aCAvIDIgKyAxMCwgY2x1ZVkgLSBjbHVlSCAvIDIsIGNhcmQud2lkdGggLSAyMCwgY2x1ZUgsIDgpO1xuICAgICAgY2FyZC5jbHVlVGV4dC5zZXRDb2xvcignIzQ3NTU2OScpO1xuICAgICAgY2FyZC5jbHVlVGV4dC5zZXRUZXh0KFxuICAgICAgICB0aGlzLmlzQ29hcnNlUG9pbnRlclxuICAgICAgICAgID8gJ1RhcCBYLVJBWSB0byBzY2FuIHJvbGUsIG9yIHRhcC9kcmFnIHRvIGEgVmF1bHQhJ1xuICAgICAgICAgIDogJ1ByZXNzIFNQQUNFIChvciBYLVJBWSkgdG8gc2NhbiBcdTIwMjIgUHJlc3MgMSAvIDIgLyAzIG9yIGRyYWcgdG8gVmF1bHQnXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByb3V0ZUFjdGl2ZUNhcmQoY2hvc2VuVmF1bHQ6IFZlcmJhbFR5cGUpOiBib29sZWFuIHtcbiAgICBjb25zdCBjYXJkID0gdGhpcy5hY3RpdmVEb3NzaWVyO1xuICAgIGlmICghY2FyZCB8fCBjYXJkLnJlc29sdmluZyB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSB7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY2FyZC5yZXNvbHZpbmcgPSB0cnVlO1xuICAgIGNvbnN0IHZhdWx0Tm9kZSA9IHRoaXMudmF1bHRzLmZpbmQoKHYpID0+IHYudHlwZSA9PT0gY2hvc2VuVmF1bHQpITtcbiAgICBjb25zdCBpc0NvcnJlY3QgPSBjYXJkLml0ZW0uYW5zd2VyID09PSBjaG9zZW5WYXVsdDtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuY29ycmVjdENvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICBjb25zdCBiYXNlUHRzID0gY2FyZC5pdGVtLmlzTWl4VXAgPyAxNTAgOiAxMDA7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDEwMCwgKHRoaXMuc3RyZWFrIC0gMSkgKiAyNSk7XG4gICAgICBjb25zdCBnYWluZWQgPSBiYXNlUHRzICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IGdhaW5lZDtcblxuICAgICAgLy8gRmx5IGRvc3NpZXIgaW50byB0aGUgdmF1bHQgZG9vciwgdGhlbiBjbGFuayAmIHN0YW1wIVxuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY2FyZC5jb250YWluZXIsXG4gICAgICAgIHg6IHZhdWx0Tm9kZS54LFxuICAgICAgICB5OiB2YXVsdE5vZGUueSxcbiAgICAgICAgc2NhbGU6IDAuMjUsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogMjEwLFxuICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZUluJyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAgIHRoaXMuZGVzdHJveUFjdGl2ZURvc3NpZXIoKTtcbiAgICAgICAgICB0aGlzLnBsYXlWYXVsdENsYW5rQW5kU3RhbXAodmF1bHROb2RlLCBgKyR7Z2FpbmVkfWApO1xuICAgICAgICAgIHRoaXMuc3Bhd25Db29sZG93biA9IDAuMzI7XG4gICAgICAgIH0sXG4gICAgICB9KTtcblxuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ3ZhdWx0X2NsYW5rJyk7XG4gICAgICBpZiAodGhpcy5zdHJlYWsgPj0gMykge1xuICAgICAgICBnYW1lQXVkaW8ucGxheVNmeCgnc3RyZWFrJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICAgIHRoaXMuc2V0TWVudG9yU3RhdGUoMSwgcGlja1JhbmRvbShNRU5UT1JfUVVJUFMuc3RyZWFrKSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNldE1lbnRvclN0YXRlKDEsIHBpY2tSYW5kb20oTUVOVE9SX1FVSVBTLmNvcnJlY3QpKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53cm9uZ0NvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2Vycm9yJyk7XG5cbiAgICAgIC8vIFNoYWtlIHZhdWx0IGRvb3IgJiBmbGFzaCByZWRcbiAgICAgIHZhdWx0Tm9kZS5kb29yU3ByaXRlLnNldFRpbnQoMHhlZjQ0NDQpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuRklMTCk7XG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTgwLCAoKSA9PiB7XG4gICAgICAgIHZhdWx0Tm9kZS5kb29yU3ByaXRlLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB2YXVsdE5vZGUuY29udGFpbmVyLFxuICAgICAgICB4OiB2YXVsdE5vZGUueCArIDEwLFxuICAgICAgICBkdXJhdGlvbjogNTUsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICAgIHJlcGVhdDogMyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAgIHZhdWx0Tm9kZS5jb250YWluZXIueCA9IHZhdWx0Tm9kZS54O1xuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNDAsIDAuMDA0KTtcblxuICAgICAgY29uc3QgY29ycmVjdE1ldGEgPSBWQVVMVF9NRVRBW2NhcmQuaXRlbS5hbnN3ZXJdO1xuICAgICAgdGhpcy5zZXRNZW50b3JTdGF0ZShcbiAgICAgICAgMixcbiAgICAgICAgYE9vcHMhIFRoYXQncyBhICR7Y29ycmVjdE1ldGEuc2hvcnRMYWJlbH0hICR7Y2FyZC5pdGVtLnRpcE9uV3Jvbmd9YFxuICAgICAgKTtcblxuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY2FyZC5jb250YWluZXIsXG4gICAgICAgIHk6IHRoaXMuYmVsdFkgLSA1MCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGFuZ2xlOiAtMTAsXG4gICAgICAgIGR1cmF0aW9uOiAyNjAsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5kZXN0cm95QWN0aXZlRG9zc2llcigpO1xuICAgICAgICAgIHRoaXMuc3Bhd25Db29sZG93biA9IDAuNDU7XG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBUdXJuIG9mZiBYLXJheSBhdXRvbWF0aWNhbGx5IGZvciB0aGUgbmV4dCBmcmVzaCBkb3NzaWVyXG4gICAgaWYgKHRoaXMueHJheUFjdGl2ZSkge1xuICAgICAgdGhpcy54cmF5QWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLmRyYXdYcmF5QnV0dG9uKCk7XG4gICAgfVxuICAgIHRoaXMudXBkYXRlSHVkVGV4dHMoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQmVsdE1pc3MoKTogdm9pZCB7XG4gICAgY29uc3QgY2FyZCA9IHRoaXMuYWN0aXZlRG9zc2llcjtcbiAgICBpZiAoIWNhcmQgfHwgY2FyZC5yZXNvbHZpbmcpIHJldHVybjtcbiAgICBjYXJkLnJlc29sdmluZyA9IHRydWU7XG4gICAgdGhpcy53cm9uZ0NvdW50ICs9IDE7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgZ2FtZUF1ZGlvLnBsYXlTZngoJ2Vycm9yJyk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTUwLCAwLjAwNSk7XG5cbiAgICBjb25zdCBjb3JyZWN0TWV0YSA9IFZBVUxUX01FVEFbY2FyZC5pdGVtLmFuc3dlcl07XG4gICAgdGhpcy5zZXRNZW50b3JTdGF0ZShcbiAgICAgIDIsXG4gICAgICBgTWlzc2VkISBcIiR7Y2FyZC5pdGVtLnZlcmJhbH1cIiBpcyBhICR7Y29ycmVjdE1ldGEuc2hvcnRMYWJlbH0uICR7Y2FyZC5pdGVtLnRpcE9uV3Jvbmd9YFxuICAgICk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogY2FyZC5jb250YWluZXIsXG4gICAgICB4OiB0aGlzLmJlbHRSaWdodFggKyAxMjAsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGFuZ2xlOiAxNCxcbiAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICBlYXNlOiAnUXVhZC5lYXNlSW4nLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmRlc3Ryb3lBY3RpdmVEb3NzaWVyKCk7XG4gICAgICAgIHRoaXMuc3Bhd25Db29sZG93biA9IDAuNDI7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5VmF1bHRDbGFua0FuZFN0YW1wKHZhdWx0OiBWYXVsdE5vZGUsIHNjb3JlTGFiZWw6IHN0cmluZyk6IHZvaWQge1xuICAgIC8vIEhlYXZ5IHZhdWx0IGRvb3IgcHVuY2ggJiB3aGVlbCBzcGluIGtpY2tcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodmF1bHQuZG9vclNwcml0ZSk7XG4gICAgY29uc3QgYmFzZVNjYWxlID0gdmF1bHQuZG9vclNwcml0ZS5nZXREYXRhKCdiYXNlU2NhbGUnKSA/PyAwLjM2O1xuICAgIHZhdWx0LmRvb3JTcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlICogMS4xOCk7XG4gICAgdmF1bHQuZG9vclNwcml0ZS5zZXRBbmdsZSgtMTIpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB2YXVsdC5kb29yU3ByaXRlLFxuICAgICAgc2NhbGU6IGJhc2VTY2FsZSxcbiAgICAgIGFuZ2xlOiAwLFxuICAgICAgZHVyYXRpb246IDI4MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgLy8gRHJhbWF0aWMgYW5nbGVkIHJ1YmJlciBzdGFtcFxuICAgIHZhdWx0LnN0YW1wQ29udGFpbmVyLnNldEFscGhhKDEpLnNldFNjYWxlKDEuNjUpLnNldEFuZ2xlKC0xNCk7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHZhdWx0LnN0YW1wQ29udGFpbmVyKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdmF1bHQuc3RhbXBDb250YWluZXIsXG4gICAgICBzY2FsZTogMSxcbiAgICAgIGR1cmF0aW9uOiAxNTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogdmF1bHQuc3RhbXBDb250YWluZXIsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgZGVsYXk6IDQ4MCxcbiAgICAgICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgICB9KTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICAvLyBGbG9hdGluZyBzY29yZSBwb3B1cFxuICAgIGNvbnN0IHBvcHVwID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHZhdWx0LngsIHZhdWx0LnkgLSB2YXVsdC5oICogMC40Miwgc2NvcmVMYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyNnB4JyxcbiAgICAgICAgY29sb3I6ICcjZmRlMDQ3JyxcbiAgICAgICAgc3Ryb2tlOiAnIzBmMTcyYScsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgzNSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHBvcHVwLFxuICAgICAgeTogcG9wdXAueSAtIDQ2LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogNzIwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gcG9wdXAuZGVzdHJveSgpLFxuICAgIH0pO1xuXG4gICAgLy8gTWV0YWxsaWMgYnJhc3Mgc3BhcmsgYnVyc3RcbiAgICBpZiAodGhpcy5zcGFya0VtaXR0ZXJUZXhSZWFkeSkge1xuICAgICAgY29uc3QgcGFydGljbGVzID0gdGhpcy5hZGQucGFydGljbGVzKHZhdWx0LngsIHZhdWx0LnksICdzcGFya19kb3QnLCB7XG4gICAgICAgIHNwZWVkOiB7IG1pbjogNzAsIG1heDogMjEwIH0sXG4gICAgICAgIGFuZ2xlOiB7IG1pbjogMCwgbWF4OiAzNjAgfSxcbiAgICAgICAgc2NhbGU6IHsgc3RhcnQ6IDEuMSwgZW5kOiAwIH0sXG4gICAgICAgIGxpZmVzcGFuOiA0MjAsXG4gICAgICAgIHF1YW50aXR5OiAxNCxcbiAgICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgICBwYXJ0aWNsZXMuc2V0RGVwdGgoMzQpO1xuICAgICAgcGFydGljbGVzLmV4cGxvZGUoMTQpO1xuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDUwMCwgKCkgPT4gcGFydGljbGVzLmRlc3Ryb3koKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hTaGlmdCh0aW1lZE91dDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmRlc3Ryb3lBY3RpdmVEb3NzaWVyKCk7XG4gICAgdGhpcy54cmF5QWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5kcmF3WHJheUJ1dHRvbigpO1xuXG4gICAgY29uc3QgdG90YWwgPSB0aGlzLnNoaWZ0Q29uZmlnLmNhcmRzUGVyU2hpZnQ7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0b3RhbCA+IDAgPyBNYXRoLnJvdW5kKCh0aGlzLmNvcnJlY3RDb3VudCAvIHRvdGFsKSAqIDEwMCkgOiAwO1xuICAgIGNvbnN0IHBhc3NlZCA9ICF0aW1lZE91dCAmJiBhY2N1cmFjeSA+PSA1MDtcblxuICAgIGdhbWVBdWRpby5wbGF5U2Z4KHBhc3NlZCA/ICdmYW5mYXJlJyA6ICdlcnJvcicpO1xuICAgIHRoaXMuc2V0TWVudG9yU3RhdGUoXG4gICAgICBwYXNzZWQgPyAxIDogMixcbiAgICAgIHBhc3NlZFxuICAgICAgICA/ICdTaGlmdCBjb21wbGV0ZSEgU3BsZW5kaWQgdW5tYXNraW5nLCBJbnNwZWN0b3IhJ1xuICAgICAgICA6ICdUaW1lIHNsaXBwZWQgYXdheSEgTGV0XFwncyBydW4gdGhhdCBzaGlmdCBhZ2FpbiEnXG4gICAgKTtcblxuICAgIHRoaXMuY2FsbGJhY2tzPy5vblNoaWZ0Q29tcGxldGUoe1xuICAgICAgc2hpZnQ6IHRoaXMuc2hpZnQsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGNvcnJlY3Q6IHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgdG90YWwsXG4gICAgICBhY2N1cmFjeSxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIHRpbWVkT3V0LFxuICAgICAgcGFzc2VkLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkZXN0cm95QWN0aXZlRG9zc2llcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVEb3NzaWVyKSB7XG4gICAgICB0aGlzLmFjdGl2ZURvc3NpZXIuY29udGFpbmVyLmRlc3Ryb3kodHJ1ZSk7XG4gICAgICB0aGlzLmFjdGl2ZURvc3NpZXIgPSBudWxsO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IE1FTlRPUiAmIFgtUkFZIFZJU1VBTFMgPT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIHNldE1lbnRvclN0YXRlKGZyYW1lOiAwIHwgMSB8IDIgfCAzLCBtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLm1lbnRvclNwcml0ZS5zZXRGcmFtZShmcmFtZSk7XG4gICAgdGhpcy5jdXJyZW50TWVudG9yTWVzc2FnZSA9IG1lc3NhZ2U7XG4gICAgdGhpcy5idWJibGVUZXh0LnNldFRleHQobWVzc2FnZSk7XG5cbiAgICAvLyBCb3VuY3kgc3F1YXNoLWFuZC1zdHJldGNoIHJlYWN0aW9uXG4gICAgY29uc3QgYmFzZVNjYWxlID0gdGhpcy5tZW50b3JTcHJpdGUuZ2V0RGF0YSgnYmFzZVNjYWxlJykgPz8gMC4yMjtcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5tZW50b3JTcHJpdGUpO1xuICAgIHRoaXMubWVudG9yU3ByaXRlLnNldFNjYWxlKGJhc2VTY2FsZSAqIDEuMTIsIGJhc2VTY2FsZSAqIDAuOTIpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLm1lbnRvclNwcml0ZSxcbiAgICAgIHNjYWxlWDogYmFzZVNjYWxlLFxuICAgICAgc2NhbGVZOiBiYXNlU2NhbGUsXG4gICAgICBkdXJhdGlvbjogMjgwLFxuICAgICAgZWFzZTogJ0VsYXN0aWMuZWFzZU91dCcsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVhyYXlMZW5zVmlzdWFsKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkID0gdGhpcy5hY3RpdmVEb3NzaWVyO1xuICAgIHRoaXMueHJheUJlYW1HZnguY2xlYXIoKTtcblxuICAgIGlmICghdGhpcy54cmF5QWN0aXZlIHx8ICFjYXJkIHx8IGNhcmQucmVzb2x2aW5nKSB7XG4gICAgICB0aGlzLnhyYXlMZW5zU3ByaXRlLnNldEFscGhhKE1hdGgubWF4KDAsIHRoaXMueHJheUxlbnNTcHJpdGUuYWxwaGEgLSBkdCAqIDYpKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEb2NrIHRoZSBtYWduaWZ5aW5nIGdsYXNzIG5lYXRseSBuZWFyIHRoZSB0b3AtcmlnaHQgY29ybmVyIG9mIHRoZSBjYXJkIHNvXG4gICAgLy8gdGhlIHNlbnRlbmNlIHRleHQgYW5kIFgtUmF5IGNsdWUgcmVhZG91dCByZW1haW4gMTAwJSB1bm9ic3RydWN0ZWQuXG4gICAgY29uc3QgdGFyZ2V0WCA9IGNhcmQuY29udGFpbmVyLnggKyBjYXJkLndpZHRoICogMC40NTtcbiAgICBjb25zdCB0YXJnZXRZID0gY2FyZC5jb250YWluZXIueSAtIGNhcmQuaGVpZ2h0ICogMC40NjtcbiAgICBjb25zdCBsZXJwID0gTWF0aC5taW4oMSwgZHQgKiAxNCk7XG5cbiAgICBpZiAodGhpcy54cmF5TGVuc1Nwcml0ZS5hbHBoYSA8IDAuMDUpIHtcbiAgICAgIHRoaXMueHJheUxlbnNTcHJpdGUuc2V0UG9zaXRpb24odGFyZ2V0WCArIDIwLCB0YXJnZXRZIC0gMTYpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnhyYXlMZW5zU3ByaXRlLnggKz0gKHRhcmdldFggLSB0aGlzLnhyYXlMZW5zU3ByaXRlLngpICogbGVycDtcbiAgICAgIHRoaXMueHJheUxlbnNTcHJpdGUueSArPSAodGFyZ2V0WSAtIHRoaXMueHJheUxlbnNTcHJpdGUueSkgKiBsZXJwO1xuICAgIH1cbiAgICB0aGlzLnhyYXlMZW5zU3ByaXRlLnNldEFscGhhKE1hdGgubWluKDAuOTgsIHRoaXMueHJheUxlbnNTcHJpdGUuYWxwaGEgKyBkdCAqIDYpKTtcbiAgICB0aGlzLnhyYXlMZW5zU3ByaXRlLnNldEFuZ2xlKC0xMiArIE1hdGguc2luKHRoaXMudGltZS5ub3cgKiAwLjAwNikgKiA0KTtcblxuICAgIC8vIFRyYW5zbHVjZW50IGN5YW4gWC1SYXkgc2NhbiBiZWFtIGZyb20gdGhlIGxlbnMgb250byB0aGUgaGlnaGxpZ2h0ZWQgdmVyYmFsXG4gICAgY29uc3QgdmVyYmFsV29ybGRYID0gY2FyZC5jb250YWluZXIueCArIGNhcmQudmVyYmFsT2Zmc2V0WDtcbiAgICBjb25zdCB2ZXJiYWxXb3JsZFkgPSBjYXJkLmNvbnRhaW5lci55ICsgY2FyZC52ZXJiYWxPZmZzZXRZO1xuICAgIHRoaXMueHJheUJlYW1HZnguZmlsbFN0eWxlKDB4MjJkM2VlLCAwLjE2KTtcbiAgICB0aGlzLnhyYXlCZWFtR2Z4LmZpbGxUcmlhbmdsZShcbiAgICAgIHRoaXMueHJheUxlbnNTcHJpdGUueCAtIDEwLFxuICAgICAgdGhpcy54cmF5TGVuc1Nwcml0ZS55ICsgOCxcbiAgICAgIHZlcmJhbFdvcmxkWCAtIDQ0LFxuICAgICAgdmVyYmFsV29ybGRZICsgMTIsXG4gICAgICB2ZXJiYWxXb3JsZFggKyA0NCxcbiAgICAgIHZlcmJhbFdvcmxkWSArIDEyXG4gICAgKTtcbiAgICB0aGlzLnhyYXlCZWFtR2Z4LmxpbmVTdHlsZSgyLCAweDY3ZThmOSwgMC41NSk7XG4gICAgdGhpcy54cmF5QmVhbUdmeC5zdHJva2VDaXJjbGUoXG4gICAgICB0aGlzLnhyYXlMZW5zU3ByaXRlLngsXG4gICAgICB0aGlzLnhyYXlMZW5zU3ByaXRlLnksXG4gICAgICB0aGlzLnZpZXdIIDwgNDgwID8gMjIgOiAyOFxuICAgICk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBMQVlPVVQgJiBIRUxQRVJTID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSBnZXRDYXJkQmVsdFgocHJvZ3Jlc3M6IG51bWJlciwgY2FyZFc6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgbWluWCA9IHRoaXMuYmVsdExlZnRYICsgY2FyZFcgKiAwLjUgKyAxMjtcbiAgICBjb25zdCBtYXhYID0gdGhpcy5iZWx0UmlnaHRYIC0gY2FyZFcgKiAwLjM1O1xuICAgIHJldHVybiBtaW5YICsgKG1heFggLSBtaW5YKSAqIE1hdGgubWF4KDAsIE1hdGgubWluKDEuMDUsIHByb2dyZXNzKSk7XG4gIH1cblxuICBwcml2YXRlIGZpbmRWYXVsdEF0UG9pbnQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiBWYXVsdE5vZGUgfCBudWxsIHtcbiAgICBmb3IgKGNvbnN0IHYgb2YgdGhpcy52YXVsdHMpIHtcbiAgICAgIGlmIChcbiAgICAgICAgeCA+PSB2LnggLSB2LncgLyAyIC0gMTQgJiZcbiAgICAgICAgeCA8PSB2LnggKyB2LncgLyAyICsgMTQgJiZcbiAgICAgICAgeSA+PSB2LnkgLSB2LmggLyAyIC0gMjIgJiZcbiAgICAgICAgeSA8PSB2LnkgKyB2LmggLyAyICsgMTRcbiAgICAgICkge1xuICAgICAgICByZXR1cm4gdjtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGhpZ2hsaWdodFZhdWx0VW5kZXJQb2ludCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGhvdmVyZWQgPSB0aGlzLmZpbmRWYXVsdEF0UG9pbnQoeCwgeSk7XG4gICAgZm9yIChjb25zdCB2IG9mIHRoaXMudmF1bHRzKSB7XG4gICAgICB0aGlzLmRyYXdWYXVsdFBsYXRlKHYsIHYgPT09IGhvdmVyZWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJWYXVsdEhvdmVySGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHYgb2YgdGhpcy52YXVsdHMpIHtcbiAgICAgIHRoaXMuZHJhd1ZhdWx0UGxhdGUodiwgdi5ob3ZlcmVkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdWYXVsdFBsYXRlKHY6IFZhdWx0Tm9kZSwgYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgbWV0YSA9IFZBVUxUX01FVEFbdi50eXBlXTtcbiAgICB2LnBsYXRlLmNsZWFyKCk7XG4gICAgdi5wbGF0ZS5maWxsU3R5bGUoYWN0aXZlID8gbWV0YS5jb2xvckhleCA6IDB4MTYyMjM4LCBhY3RpdmUgPyAwLjk0IDogMC44OCk7XG4gICAgdi5wbGF0ZS5maWxsUm91bmRlZFJlY3QoLXYudyAvIDIsIC12LmggLyAyLCB2LncsIHYuaCwgMTQpO1xuICAgIHYucGxhdGUubGluZVN0eWxlKGFjdGl2ZSA/IDQgOiAzLCBhY3RpdmUgPyAweGZlZjA4YSA6IG1ldGEuY29sb3JIZXgsIDEpO1xuICAgIHYucGxhdGUuc3Ryb2tlUm91bmRlZFJlY3QoLXYudyAvIDIsIC12LmggLyAyLCB2LncsIHYuaCwgMTQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3WHJheUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy52aWV3SCA8IDQ4MCB8fCB0aGlzLnZpZXdXIDwgNzYwO1xuICAgIGNvbnN0IHcgPSBjb21wYWN0ID8gNzYgOiA5NDtcbiAgICBjb25zdCBoID0gMzY7XG4gICAgdGhpcy54cmF5QnRuQmcuY2xlYXIoKTtcbiAgICB0aGlzLnhyYXlCdG5CZy5maWxsU3R5bGUodGhpcy54cmF5QWN0aXZlID8gMHgwNmI2ZDQgOiAweDFlM2E1ZiwgMSk7XG4gICAgdGhpcy54cmF5QnRuQmcuZmlsbFJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCA5KTtcbiAgICB0aGlzLnhyYXlCdG5CZy5saW5lU3R5bGUoMiwgdGhpcy54cmF5QWN0aXZlID8gMHhhNWYzZmMgOiAweDM4YmRmOCwgMSk7XG4gICAgdGhpcy54cmF5QnRuQmcuc3Ryb2tlUm91bmRlZFJlY3QoLXcgLyAyLCAtaCAvIDIsIHcsIGgsIDkpO1xuICAgIHRoaXMueHJheUJ0blRleHQuc2V0VGV4dCh0aGlzLnhyYXlBY3RpdmUgPyAnWC1SQVkgT04nIDogJ1gtUkFZJyk7XG4gICAgdGhpcy54cmF5QnRuVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTMgOiAxNSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZFRleHRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlY3MgPSBNYXRoLmNlaWwodGhpcy50aW1lTGVmdCk7XG4gICAgY29uc3QgbW0gPSBNYXRoLmZsb29yKHNlY3MgLyA2MCk7XG4gICAgY29uc3Qgc3MgPSBTdHJpbmcoc2VjcyAlIDYwKS5wYWRTdGFydCgyLCAnMCcpO1xuICAgIGNvbnN0IGRvbmUgPSB0aGlzLmNvcnJlY3RDb3VudCArIHRoaXMud3JvbmdDb3VudDtcblxuICAgIHRoaXMuaHVkU2hpZnRUZXh0LnNldFRleHQoYFNISUZUICR7dGhpcy5zaGlmdH1gKTtcbiAgICB0aGlzLmh1ZENhc2VzVGV4dC5zZXRUZXh0KGBDQVNFUyAke2RvbmV9LyR7dGhpcy5zaGlmdENvbmZpZy5jYXJkc1BlclNoaWZ0fWApO1xuICAgIHRoaXMuaHVkVGltZXJUZXh0LnNldFRleHQoYCR7bW19OiR7c3N9YCk7XG4gICAgdGhpcy5odWRUaW1lclRleHQuc2V0Q29sb3Ioc2VjcyA8PSAxNSA/ICcjZjg3MTcxJyA6IHNlY3MgPD0gMzAgPyAnI2ZiYmYyNCcgOiAnIzM4YmRmOCcpO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldFRleHQoYFNDT1JFICR7dGhpcy5zY29yZX1gKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQuc2V0VGV4dChgeCR7dGhpcy5zdHJlYWt9YCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgzMjAsIGgpO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLnZpZXdIIDwgNDgwIHx8IHRoaXMudmlld1cgPCA3NjA7XG5cbiAgICAvLyAxLiBDb3Zlci1zY2FsZSBiYWNrZ3JvdW5kXG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHRoaXMudmlld1cgLyAyMDQ4LCB0aGlzLnZpZXdIIC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHRoaXMudmlld1cgLyAyLCB0aGlzLnZpZXdIIC8gMikuc2V0U2NhbGUoYmdTY2FsZSk7XG4gICAgdGhpcy5iZ0RpbW1lci5zZXRTaXplKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuXG4gICAgLy8gMi4gVG9wIEhVRCBiYXJcbiAgICB0aGlzLmh1ZEggPSBjb21wYWN0ID8gNDYgOiA1NjtcbiAgICB0aGlzLmh1ZEJhckdmeC5jbGVhcigpO1xuICAgIHRoaXMuaHVkQmFyR2Z4LmZpbGxTdHlsZSgweDBmMTcyYSwgMC45Mik7XG4gICAgdGhpcy5odWRCYXJHZnguZmlsbFJlY3QoMCwgMCwgdGhpcy52aWV3VywgdGhpcy5odWRIKTtcbiAgICB0aGlzLmh1ZEJhckdmeC5maWxsU3R5bGUoMHhiNDgyM2MsIDEpO1xuICAgIHRoaXMuaHVkQmFyR2Z4LmZpbGxSZWN0KDAsIHRoaXMuaHVkSCAtIDMsIHRoaXMudmlld1csIDMpO1xuXG4gICAgY29uc3QgaHVkWSA9IHRoaXMuaHVkSCAvIDIgLSAxO1xuICAgIC8vIExlYXZlIHNhZmUgc3BhY2Ugb24gbmFycm93L21vYmlsZSBzY3JlZW5zIGZvciB0aGUgdG9wLWxlZnQgaG9zdCBQbGF5IG1lbnVcbiAgICBjb25zdCBsZWZ0U2FmZSA9IHRoaXMudmlld1cgPCA5MjAgPyA1NiA6IDE4O1xuICAgIGNvbnN0IGh1ZEZvbnQgPSBjb21wYWN0ID8gJzEzcHgnIDogJzE1cHgnO1xuICAgIHRoaXMuaHVkU2hpZnRUZXh0LnNldEZvbnRTaXplKGh1ZEZvbnQpLnNldFBvc2l0aW9uKGxlZnRTYWZlLCBodWRZKTtcbiAgICB0aGlzLmh1ZENhc2VzVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGh1ZEZvbnQpXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5odWRTaGlmdFRleHQueCArIChjb21wYWN0ID8gNzQgOiA5MiksIGh1ZFkpO1xuICAgIHRoaXMuaHVkVGltZXJUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoaHVkRm9udClcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmh1ZENhc2VzVGV4dC54ICsgKGNvbXBhY3QgPyA5NCA6IDExOCksIGh1ZFkpO1xuXG4gICAgLy8gUmlnaHQtYWxpZ25lZCBIVUQgYnV0dG9uc1xuICAgIGNvbnN0IHJpZ2h0TWFyZ2luID0gMTQ7XG4gICAgY29uc3QgbXV0ZVcgPSBjb21wYWN0ID8gNTggOiA3MDtcbiAgICBjb25zdCBoZWxwVyA9IDQ0O1xuICAgIGNvbnN0IHhyYXlXID0gY29tcGFjdCA/IDc2IDogOTQ7XG4gICAgY29uc3QgYnRuSCA9IDM4O1xuXG4gICAgY29uc3QgbXV0ZVggPSB0aGlzLnZpZXdXIC0gcmlnaHRNYXJnaW4gLSBtdXRlVyAvIDI7XG4gICAgY29uc3QgaGVscFggPSBtdXRlWCAtIG11dGVXIC8gMiAtIDggLSBoZWxwVyAvIDI7XG4gICAgY29uc3QgeHJheVggPSBoZWxwWCAtIGhlbHBXIC8gMiAtIDggLSB4cmF5VyAvIDI7XG5cbiAgICB0aGlzLm11dGVCdG5Db250YWluZXIuc2V0UG9zaXRpb24obXV0ZVgsIGh1ZFkpO1xuICAgIHRoaXMubXV0ZUJ0bkJnLmNsZWFyKCk7XG4gICAgdGhpcy5tdXRlQnRuQmcuZmlsbFN0eWxlKDB4MWUyOTNiLCAxKS5maWxsUm91bmRlZFJlY3QoLW11dGVXIC8gMiwgLWJ0bkggLyAyLCBtdXRlVywgYnRuSCwgOCk7XG4gICAgdGhpcy5tdXRlQnRuQmcubGluZVN0eWxlKDIsIDB4OTRhM2I4LCAwLjgpLnN0cm9rZVJvdW5kZWRSZWN0KC1tdXRlVyAvIDIsIC1idG5IIC8gMiwgbXV0ZVcsIGJ0bkgsIDgpO1xuICAgIHRoaXMubXV0ZUJ0blRleHQuc2V0VGV4dChnYW1lQXVkaW8uaXNNdXRlZCgpID8gJ01VVEVEJyA6ICdBVURJTycpO1xuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lci5yZW1vdmVJbnRlcmFjdGl2ZSgpO1xuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lci5zZXRTaXplKG11dGVXLCBidG5IKS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5tdXRlQnRuQ29udGFpbmVyLnJlbW92ZUFsbExpc3RlbmVycygncG9pbnRlcmRvd24nKTtcbiAgICB0aGlzLm11dGVCdG5Db250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBtdXRlZCA9IGdhbWVBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG5UZXh0LnNldFRleHQobXV0ZWQgPyAnTVVURUQnIDogJ0FVRElPJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmhlbHBCdG5Db250YWluZXIuc2V0UG9zaXRpb24oaGVscFgsIGh1ZFkpO1xuICAgIHRoaXMuaGVscEJ0bkJnLmNsZWFyKCk7XG4gICAgdGhpcy5oZWxwQnRuQmcuZmlsbFN0eWxlKDB4MzM0MTU1LCAxKS5maWxsUm91bmRlZFJlY3QoLWhlbHBXIC8gMiwgLWJ0bkggLyAyLCBoZWxwVywgYnRuSCwgOCk7XG4gICAgdGhpcy5oZWxwQnRuQmcubGluZVN0eWxlKDIsIDB4ZjU5ZTBiLCAwLjkpLnN0cm9rZVJvdW5kZWRSZWN0KC1oZWxwVyAvIDIsIC1idG5IIC8gMiwgaGVscFcsIGJ0bkgsIDgpO1xuICAgIHRoaXMuaGVscEJ0bkNvbnRhaW5lci5yZW1vdmVJbnRlcmFjdGl2ZSgpO1xuICAgIHRoaXMuaGVscEJ0bkNvbnRhaW5lci5zZXRTaXplKGhlbHBXLCBidG5IKS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5oZWxwQnRuQ29udGFpbmVyLnJlbW92ZUFsbExpc3RlbmVycygncG9pbnRlcmRvd24nKTtcbiAgICB0aGlzLmhlbHBCdG5Db250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBnYW1lQXVkaW8ucGxheVNmeCgnY2xpY2snKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbk9wZW5IZWxwKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnhyYXlCdG5Db250YWluZXIuc2V0UG9zaXRpb24oeHJheVgsIGh1ZFkpO1xuICAgIHRoaXMuZHJhd1hyYXlCdXR0b24oKTtcbiAgICB0aGlzLnhyYXlCdG5Db250YWluZXIucmVtb3ZlSW50ZXJhY3RpdmUoKTtcbiAgICB0aGlzLnhyYXlCdG5Db250YWluZXIuc2V0U2l6ZSh4cmF5VywgYnRuSCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMueHJheUJ0bkNvbnRhaW5lci5yZW1vdmVBbGxMaXN0ZW5lcnMoJ3BvaW50ZXJkb3duJyk7XG4gICAgdGhpcy54cmF5QnRuQ29udGFpbmVyLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGdhbWVBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy50b2dnbGVYcmF5KCk7XG4gICAgfSk7XG5cbiAgICAvLyBTY29yZSAmIFN0cmVhayBzaXQgY2xlYW5seSBsZWZ0IG9mIFgtUmF5IGJ1dHRvblxuICAgIGNvbnN0IHN0cmVha1JpZ2h0ID0geHJheVggLSB4cmF5VyAvIDIgLSAxNDtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQuc2V0T3JpZ2luKDEsIDAuNSkuc2V0Rm9udFNpemUoaHVkRm9udCkuc2V0UG9zaXRpb24oc3RyZWFrUmlnaHQsIGh1ZFkpO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0XG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgIC5zZXRGb250U2l6ZShodWRGb250KVxuICAgICAgLnNldFBvc2l0aW9uKHN0cmVha1JpZ2h0IC0gKGNvbXBhY3QgPyA0MiA6IDU2KSwgaHVkWSk7XG5cbiAgICAvLyAzLiBNZW50b3IgYmFuZCAoYmVsb3cgSFVELCBhYm92ZSBjb252ZXlvcilcbiAgICBjb25zdCBtZW50b3JCYW5kSCA9IGNvbXBhY3QgPyA2NCA6IDg4O1xuICAgIGNvbnN0IG1lbnRvckNlbnRlclkgPSB0aGlzLmh1ZEggKyA4ICsgbWVudG9yQmFuZEggLyAyO1xuICAgIGNvbnN0IG1lbnRvclggPSBNYXRoLm1heCg1NCwgdGhpcy52aWV3VyAqIDAuMDgpO1xuICAgIGNvbnN0IGJhZGdlUiA9IGNvbXBhY3QgPyAyOCA6IDM4O1xuXG4gICAgdGhpcy5tZW50b3JDb250YWluZXIuc2V0UG9zaXRpb24oMCwgMCk7XG4gICAgdGhpcy5tZW50b3JGcmFtZUdmeC5jbGVhcigpO1xuICAgIHRoaXMubWVudG9yRnJhbWVHZnguZmlsbFN0eWxlKDB4MWUyOTNiLCAwLjk0KS5maWxsQ2lyY2xlKG1lbnRvclgsIG1lbnRvckNlbnRlclksIGJhZGdlUik7XG4gICAgdGhpcy5tZW50b3JGcmFtZUdmeC5saW5lU3R5bGUoMywgMHhkOTliMzgsIDEpLnN0cm9rZUNpcmNsZShtZW50b3JYLCBtZW50b3JDZW50ZXJZLCBiYWRnZVIpO1xuXG4gICAgY29uc3Qgb3dsU2NhbGUgPSAoYmFkZ2VSICogMi45NSkgLyA1MTI7XG4gICAgdGhpcy5tZW50b3JTcHJpdGVcbiAgICAgIC5zZXRQb3NpdGlvbihtZW50b3JYLCBtZW50b3JDZW50ZXJZICsgYmFkZ2VSIC0gMSlcbiAgICAgIC5zZXRTY2FsZShvd2xTY2FsZSlcbiAgICAgIC5zZXREYXRhKCdiYXNlU2NhbGUnLCBvd2xTY2FsZSk7XG5cbiAgICBjb25zdCBidWJibGVYID0gbWVudG9yWCArIGJhZGdlUiArIDE0O1xuICAgIGNvbnN0IGJ1YmJsZVcgPSBNYXRoLm1pbig2NDAsIHRoaXMudmlld1cgLSBidWJibGVYIC0gMjApO1xuICAgIGNvbnN0IGJ1YmJsZUggPSBjb21wYWN0ID8gNDggOiA2MjtcbiAgICB0aGlzLmJ1YmJsZUdmeC5jbGVhcigpO1xuICAgIHRoaXMuYnViYmxlR2Z4LmZpbGxTdHlsZSgweGZkZjZlMywgMC45NSk7XG4gICAgdGhpcy5idWJibGVHZnguZmlsbFJvdW5kZWRSZWN0KGJ1YmJsZVgsIG1lbnRvckNlbnRlclkgLSBidWJibGVIIC8gMiwgYnViYmxlVywgYnViYmxlSCwgMTIpO1xuICAgIHRoaXMuYnViYmxlR2Z4LmxpbmVTdHlsZSgyLjUsIDB4YjQ4MjNjLCAxKTtcbiAgICB0aGlzLmJ1YmJsZUdmeC5zdHJva2VSb3VuZGVkUmVjdChidWJibGVYLCBtZW50b3JDZW50ZXJZIC0gYnViYmxlSCAvIDIsIGJ1YmJsZVcsIGJ1YmJsZUgsIDEyKTtcbiAgICAvLyBTcGVlY2ggcG9pbnRlciB0cmlhbmdsZVxuICAgIHRoaXMuYnViYmxlR2Z4LmZpbGxTdHlsZSgweGZkZjZlMywgMSk7XG4gICAgdGhpcy5idWJibGVHZnguZmlsbFRyaWFuZ2xlKFxuICAgICAgYnViYmxlWCAtIDEwLFxuICAgICAgbWVudG9yQ2VudGVyWSxcbiAgICAgIGJ1YmJsZVggKyAyLFxuICAgICAgbWVudG9yQ2VudGVyWSAtIDgsXG4gICAgICBidWJibGVYICsgMixcbiAgICAgIG1lbnRvckNlbnRlclkgKyA4XG4gICAgKTtcblxuICAgIHRoaXMuYnViYmxlVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKGJ1YmJsZVggKyAxNCwgbWVudG9yQ2VudGVyWSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEyLjVweCcgOiAnMTVweCcpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChidWJibGVXIC0gMjQpO1xuICAgIGlmICh0aGlzLmN1cnJlbnRNZW50b3JNZXNzYWdlKSB7XG4gICAgICB0aGlzLmJ1YmJsZVRleHQuc2V0VGV4dCh0aGlzLmN1cnJlbnRNZW50b3JNZXNzYWdlKTtcbiAgICB9XG5cbiAgICAvLyA0LiBDb252ZXlvciBCZWx0IGJhbmRcbiAgICBjb25zdCBtZW50b3JCb3R0b20gPSB0aGlzLmh1ZEggKyAxMCArIG1lbnRvckJhbmRIO1xuICAgIGNvbnN0IHZhdWx0QmFuZEggPSBjb21wYWN0ID8gMTA4IDogMTU2O1xuICAgIGNvbnN0IHZhdWx0Qm90dG9tTWFyZ2luID0gY29tcGFjdCA/IDEwIDogMTg7XG4gICAgdGhpcy52YXVsdFkgPSB0aGlzLnZpZXdIIC0gdmF1bHRCb3R0b21NYXJnaW4gLSB2YXVsdEJhbmRIIC8gMjtcblxuICAgIGNvbnN0IGJlbHRUb3BTcGFjZSA9IG1lbnRvckJvdHRvbSArIDg7XG4gICAgY29uc3QgYmVsdEJvdHRvbVNwYWNlID0gdGhpcy52YXVsdFkgLSB2YXVsdEJhbmRIIC8gMiAtIDEyO1xuICAgIHRoaXMuYmVsdFkgPSAoYmVsdFRvcFNwYWNlICsgYmVsdEJvdHRvbVNwYWNlKSAvIDI7XG4gICAgdGhpcy5iZWx0SCA9IE1hdGgubWluKGNvbXBhY3QgPyAxMTIgOiAxNDgsIE1hdGgubWF4KDkyLCBiZWx0Qm90dG9tU3BhY2UgLSBiZWx0VG9wU3BhY2UgLSAxMCkpO1xuICAgIHRoaXMuYmVsdExlZnRYID0gTWF0aC5tYXgoMjAsIHRoaXMudmlld1cgKiAwLjAzKTtcbiAgICB0aGlzLmJlbHRSaWdodFggPSB0aGlzLnZpZXdXIC0gdGhpcy5iZWx0TGVmdFg7XG4gICAgY29uc3QgYmVsdFcgPSB0aGlzLmJlbHRSaWdodFggLSB0aGlzLmJlbHRMZWZ0WDtcblxuICAgIHRoaXMuYmVsdEZyYW1lR2Z4LmNsZWFyKCk7XG4gICAgLy8gU3RlZWwgcmFpbCBob3VzaW5nXG4gICAgdGhpcy5iZWx0RnJhbWVHZnguZmlsbFN0eWxlKDB4MTExODI3LCAwLjkyKTtcbiAgICB0aGlzLmJlbHRGcmFtZUdmeC5maWxsUm91bmRlZFJlY3QoXG4gICAgICB0aGlzLmJlbHRMZWZ0WCAtIDgsXG4gICAgICB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SCAvIDIgLSAxMCxcbiAgICAgIGJlbHRXICsgMTYsXG4gICAgICB0aGlzLmJlbHRIICsgMjAsXG4gICAgICAxNFxuICAgICk7XG4gICAgdGhpcy5iZWx0RnJhbWVHZngubGluZVN0eWxlKDMsIDB4YjQ4MjNjLCAxKTtcbiAgICB0aGlzLmJlbHRGcmFtZUdmeC5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgIHRoaXMuYmVsdExlZnRYIC0gOCxcbiAgICAgIHRoaXMuYmVsdFkgLSB0aGlzLmJlbHRIIC8gMiAtIDEwLFxuICAgICAgYmVsdFcgKyAxNixcbiAgICAgIHRoaXMuYmVsdEggKyAyMCxcbiAgICAgIDE0XG4gICAgKTtcblxuICAgIHRoaXMuYmVsdFRpbGUuc2V0UG9zaXRpb24odGhpcy52aWV3VyAvIDIsIHRoaXMuYmVsdFkpLnNldFNpemUoYmVsdFcsIHRoaXMuYmVsdEggLSA2KTtcblxuICAgIC8vIFBvc2l0aW9uIGJyYXNzIGdlYXJzIG9uIGNvcm5lcnMgb2YgY29udmV5b3JcbiAgICBjb25zdCBnZWFyU2NhbGUgPSAoY29tcGFjdCA/IDM0IDogNDYpIC8gMjU2O1xuICAgIGNvbnN0IGdlYXJQb3NpdGlvbnMgPSBbXG4gICAgICBbdGhpcy5iZWx0TGVmdFggKyAxOCwgdGhpcy5iZWx0WSAtIHRoaXMuYmVsdEggLyAyIC0gMl0sXG4gICAgICBbdGhpcy5iZWx0TGVmdFggKyAxOCwgdGhpcy5iZWx0WSArIHRoaXMuYmVsdEggLyAyICsgMl0sXG4gICAgICBbdGhpcy5iZWx0UmlnaHRYIC0gMTgsIHRoaXMuYmVsdFkgLSB0aGlzLmJlbHRIIC8gMiAtIDJdLFxuICAgICAgW3RoaXMuYmVsdFJpZ2h0WCAtIDE4LCB0aGlzLmJlbHRZICsgdGhpcy5iZWx0SCAvIDIgKyAyXSxcbiAgICBdO1xuICAgIHRoaXMuZ2VhcnMuZm9yRWFjaCgoZywgaWR4KSA9PiB7XG4gICAgICBnLnNldFBvc2l0aW9uKGdlYXJQb3NpdGlvbnNbaWR4XVswXSwgZ2VhclBvc2l0aW9uc1tpZHhdWzFdKS5zZXRTY2FsZShnZWFyU2NhbGUpO1xuICAgIH0pO1xuXG4gICAgLy8gUmVkIGVuZC1vZi1iZWx0IGxhc2VyIHNlbnNvclxuICAgIHRoaXMuZGFuZ2VyR2F0ZUdmeC5jbGVhcigpO1xuICAgIHRoaXMuZGFuZ2VyR2F0ZUdmeC5maWxsU3R5bGUoMHhlZjQ0NDQsIDAuMjUpO1xuICAgIHRoaXMuZGFuZ2VyR2F0ZUdmeC5maWxsUmVjdChcbiAgICAgIHRoaXMuYmVsdFJpZ2h0WCAtIDE4LFxuICAgICAgdGhpcy5iZWx0WSAtIHRoaXMuYmVsdEggLyAyLFxuICAgICAgMTYsXG4gICAgICB0aGlzLmJlbHRIXG4gICAgKTtcbiAgICB0aGlzLmRhbmdlckdhdGVHZngubGluZVN0eWxlKDMsIDB4Zjg3MTcxLCAwLjkpO1xuICAgIHRoaXMuZGFuZ2VyR2F0ZUdmeC5saW5lQmV0d2VlbihcbiAgICAgIHRoaXMuYmVsdFJpZ2h0WCAtIDYsXG4gICAgICB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SCAvIDIgKyA0LFxuICAgICAgdGhpcy5iZWx0UmlnaHRYIC0gNixcbiAgICAgIHRoaXMuYmVsdFkgKyB0aGlzLmJlbHRIIC8gMiAtIDRcbiAgICApO1xuXG4gICAgLy8gNS4gRGlzZ3Vpc2UgVmF1bHRzIGFsb25nIGJvdHRvbSBkZWNrXG4gICAgY29uc3Qgc2lkZVBhZCA9IE1hdGgubWF4KDE2LCB0aGlzLnZpZXdXICogMC4wMyk7XG4gICAgY29uc3QgZ2FwID0gY29tcGFjdCA/IDEwIDogMTg7XG4gICAgY29uc3QgdmF1bHRXID0gTWF0aC5taW4oMzQwLCAodGhpcy52aWV3VyAtIHNpZGVQYWQgKiAyIC0gZ2FwICogMikgLyAzKTtcbiAgICBjb25zdCB2YXVsdEggPSB2YXVsdEJhbmRIO1xuICAgIGNvbnN0IHRvdGFsVmF1bHRzVyA9IHZhdWx0VyAqIDMgKyBnYXAgKiAyO1xuICAgIGNvbnN0IHN0YXJ0VmF1bHRYID0gKHRoaXMudmlld1cgLSB0b3RhbFZhdWx0c1cpIC8gMiArIHZhdWx0VyAvIDI7XG5cbiAgICB0aGlzLnZhdWx0cy5mb3JFYWNoKCh2LCBpZHgpID0+IHtcbiAgICAgIHYueCA9IHN0YXJ0VmF1bHRYICsgaWR4ICogKHZhdWx0VyArIGdhcCk7XG4gICAgICB2LnkgPSB0aGlzLnZhdWx0WTtcbiAgICAgIHYudyA9IHZhdWx0VztcbiAgICAgIHYuaCA9IHZhdWx0SDtcbiAgICAgIHYuY29udGFpbmVyLnNldFBvc2l0aW9uKHYueCwgdi55KTtcblxuICAgICAgY29uc3QgZG9vclNpemUgPSBNYXRoLm1pbih2YXVsdEggKiAoY29tcGFjdCA/IDAuNTYgOiAwLjYpLCB2YXVsdFcgKiAwLjM0KTtcbiAgICAgIGNvbnN0IGRvb3JTY2FsZSA9IGRvb3JTaXplIC8gMjU2O1xuICAgICAgY29uc3QgaG9yaXpvbnRhbExheW91dCA9IHZhdWx0VyA+PSAyMjA7XG5cbiAgICAgIGlmIChob3Jpem9udGFsTGF5b3V0KSB7XG4gICAgICAgIHYuZG9vclNwcml0ZVxuICAgICAgICAgIC5zZXRQb3NpdGlvbigtdmF1bHRXICogMC4yOCwgMClcbiAgICAgICAgICAuc2V0U2NhbGUoZG9vclNjYWxlKVxuICAgICAgICAgIC5zZXREYXRhKCdiYXNlU2NhbGUnLCBkb29yU2NhbGUpO1xuICAgICAgICB2LnRpdGxlVGV4dFxuICAgICAgICAgIC5zZXRQb3NpdGlvbih2YXVsdFcgKiAwLjE0LCAtMTQpXG4gICAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTZweCcgOiAnMjFweCcpO1xuICAgICAgICB2LnN1YlRleHRcbiAgICAgICAgICAuc2V0UG9zaXRpb24odmF1bHRXICogMC4xNCwgMTQpXG4gICAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTEuNXB4JyA6ICcxMy41cHgnKVxuICAgICAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKHZhdWx0VyAqIDAuNTgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdi5kb29yU3ByaXRlXG4gICAgICAgICAgLnNldFBvc2l0aW9uKDAsIC12YXVsdEggKiAwLjE4KVxuICAgICAgICAgIC5zZXRTY2FsZShkb29yU2NhbGUpXG4gICAgICAgICAgLnNldERhdGEoJ2Jhc2VTY2FsZScsIGRvb3JTY2FsZSk7XG4gICAgICAgIHYudGl0bGVUZXh0LnNldFBvc2l0aW9uKDAsIHZhdWx0SCAqIDAuMikuc2V0Rm9udFNpemUoJzE1cHgnKTtcbiAgICAgICAgdi5zdWJUZXh0XG4gICAgICAgICAgLnNldFBvc2l0aW9uKDAsIHZhdWx0SCAqIDAuMzgpXG4gICAgICAgICAgLnNldEZvbnRTaXplKCcxMXB4JylcbiAgICAgICAgICAuc2V0V29yZFdyYXBXaWR0aCh2YXVsdFcgLSAxMik7XG4gICAgICB9XG5cbiAgICAgIC8vIFN0YW1wIGdyYXBoaWNzXG4gICAgICB2LnN0YW1wQmcuY2xlYXIoKTtcbiAgICAgIHYuc3RhbXBCZy5maWxsU3R5bGUoMHgxNTgwM2QsIDAuOTQpO1xuICAgICAgdi5zdGFtcEJnLmZpbGxSb3VuZGVkUmVjdCgtNzYsIC0yMCwgMTUyLCA0MCwgOCk7XG4gICAgICB2LnN0YW1wQmcubGluZVN0eWxlKDMsIDB4ZmVmMDhhLCAxKTtcbiAgICAgIHYuc3RhbXBCZy5zdHJva2VSb3VuZGVkUmVjdCgtNzYsIC0yMCwgMTUyLCA0MCwgOCk7XG4gICAgICB2LnN0YW1wVGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzE2cHgnIDogJzIwcHgnKTtcblxuICAgICAgdi5oaXRab25lLnNldFNpemUodmF1bHRXLCB2YXVsdEgpO1xuICAgICAgdGhpcy5kcmF3VmF1bHRQbGF0ZSh2LCB2LmhvdmVyZWQpO1xuICAgIH0pO1xuXG4gICAgLy8gNi4gWC1SYXkgTGVucyBzY2FsZVxuICAgIGNvbnN0IGxlbnNTY2FsZSA9IChjb21wYWN0ID8gOTAgOiAxMjQpIC8gMjU2O1xuICAgIHRoaXMueHJheUxlbnNTcHJpdGUuc2V0U2NhbGUobGVuc1NjYWxlKTtcblxuICAgIC8vIDcuIFJlcG9zaXRpb24gYWN0aXZlIGRvc3NpZXIgaWYgcHJlc2VudFxuICAgIGlmICh0aGlzLmFjdGl2ZURvc3NpZXIgJiYgIXRoaXMuYWN0aXZlRG9zc2llci5kcmFnZ2luZyAmJiAhdGhpcy5hY3RpdmVEb3NzaWVyLnJlc29sdmluZykge1xuICAgICAgY29uc3QgY2FyZFggPSB0aGlzLmdldENhcmRCZWx0WCh0aGlzLmFjdGl2ZURvc3NpZXIucHJvZ3Jlc3MsIHRoaXMuYWN0aXZlRG9zc2llci53aWR0aCk7XG4gICAgICB0aGlzLmFjdGl2ZURvc3NpZXIuY29udGFpbmVyLnNldFBvc2l0aW9uKGNhcmRYLCB0aGlzLmJlbHRZKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFNlbnRlbmNlSXRlbSwgU2hpZnRDb25maWcsIFZlcmJhbFR5cGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBWQVVMVF9NRVRBOiBSZWNvcmQ8XG4gIFZlcmJhbFR5cGUsXG4gIHtcbiAgICBsYWJlbDogc3RyaW5nO1xuICAgIHNob3J0TGFiZWw6IHN0cmluZztcbiAgICByb2xlVGFnOiBzdHJpbmc7XG4gICAga2V5SGludDogc3RyaW5nO1xuICAgIGNvbG9ySGV4OiBudW1iZXI7XG4gICAgY3NzQ29sb3I6IHN0cmluZztcbiAgICBkYXJrSGV4OiBudW1iZXI7XG4gICAgdGV4dHVyZUtleTogc3RyaW5nO1xuICAgIHN0YW1wV29yZDogc3RyaW5nO1xuICB9XG4+ID0ge1xuICBnZXJ1bmQ6IHtcbiAgICBsYWJlbDogJ0dFUlVORCcsXG4gICAgc2hvcnRMYWJlbDogJ0dlcnVuZCcsXG4gICAgcm9sZVRhZzogJ05vdW4gRGlzZ3Vpc2UgKFwiaXRcIiB0ZXN0KScsXG4gICAga2V5SGludDogJzEnLFxuICAgIGNvbG9ySGV4OiAweDE0OTY5NixcbiAgICBjc3NDb2xvcjogJyMxNDk2OTYnLFxuICAgIGRhcmtIZXg6IDB4MGI1NzVhLFxuICAgIHRleHR1cmVLZXk6ICd2YXVsdF9nZXJ1bmQnLFxuICAgIHN0YW1wV29yZDogJ1VOTUFTS0VEIScsXG4gIH0sXG4gIHBhcnRpY2lwbGU6IHtcbiAgICBsYWJlbDogJ1BBUlRJQ0lQTEUnLFxuICAgIHNob3J0TGFiZWw6ICdQYXJ0aWNpcGxlJyxcbiAgICByb2xlVGFnOiAnQWRqZWN0aXZlIChkZXNjcmliZXMgbm91biknLFxuICAgIGtleUhpbnQ6ICcyJyxcbiAgICBjb2xvckhleDogMHhlMDgyMTUsXG4gICAgY3NzQ29sb3I6ICcjZTA4MjE1JyxcbiAgICBkYXJrSGV4OiAweDhhNDgwNyxcbiAgICB0ZXh0dXJlS2V5OiAndmF1bHRfcGFydGljaXBsZScsXG4gICAgc3RhbXBXb3JkOiAnVkVSSUZJRUQhJyxcbiAgfSxcbiAgaW5maW5pdGl2ZToge1xuICAgIGxhYmVsOiAnSU5GSU5JVElWRScsXG4gICAgc2hvcnRMYWJlbDogJ0luZmluaXRpdmUnLFxuICAgIHJvbGVUYWc6ICd0byArIGJhc2UgdmVyYicsXG4gICAga2V5SGludDogJzMnLFxuICAgIGNvbG9ySGV4OiAweDkzMzNlYSxcbiAgICBjc3NDb2xvcjogJyM5MzMzZWEnLFxuICAgIGRhcmtIZXg6IDB4NTgxYzg3LFxuICAgIHRleHR1cmVLZXk6ICd2YXVsdF9pbmZpbml0aXZlJyxcbiAgICBzdGFtcFdvcmQ6ICdDQVNFIFNPTFZFRCEnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IFNFTlRFTkNFX0JBTks6IFNlbnRlbmNlSXRlbVtdID0gW1xuICAvLyA9PT09PT09PT09PT09PT09PT09PSBHRVJVTkRTIChOT1VOIERJU0dVSVNFKSA9PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdnMDEnLFxuICAgIGJlZm9yZTogJycsXG4gICAgdmVyYmFsOiAnU3dpbW1pbmcnLFxuICAgIGFmdGVyOiAnIGlzIG15IGZhdm9yaXRlIHN1bW1lciBzcG9ydC4nLFxuICAgIGFuc3dlcjogJ2dlcnVuZCcsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ1JlcGxhY2Ugd2l0aCBcIml0XCI6IFwiSXQgaXMgbXkgZmF2b3JpdGUgc3VtbWVyIHNwb3J0LlwiIFx1MjcxMyBcdTIxOTIgQWN0cyBhcyBhIE5PVU4hJyxcbiAgICB0aXBPbldyb25nOiAnXCJTd2ltbWluZ1wiIGlzIHRoZSBzdWJqZWN0IG9mIHRoZSBzZW50ZW5jZSBcdTIwMTQgc3dhcCBpbiBcIml0XCIgdG8gc3BvdCBhIEdlcnVuZCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnMDInLFxuICAgIGJlZm9yZTogJ1NoZSBlbmpveXMgJyxcbiAgICB2ZXJiYWw6ICdwYWludGluZycsXG4gICAgYWZ0ZXI6ICcgd2F0ZXJjb2xvciBsYW5kc2NhcGVzLicsXG4gICAgYW5zd2VyOiAnZ2VydW5kJyxcbiAgICBkaWZmaWN1bHR5OiAxLFxuICAgIHhyYXlUZXN0OiAnUmVwbGFjZSB3aXRoIFwiaXRcIjogXCJTaGUgZW5qb3lzIGl0LlwiIFx1MjcxMyBcdTIxOTIgRGlyZWN0IG9iamVjdCBOT1VOIScsXG4gICAgdGlwT25Xcm9uZzogJ1wicGFpbnRpbmdcIiBhbnN3ZXJzIFwiZW5qb3lzIHdoYXQ/XCIgXHUyMDE0IGEgdmVyYi1pbi1kaXNndWlzZSBhY3RpbmcgYXMgYSBub3VuIGlzIGEgR2VydW5kIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cwMycsXG4gICAgYmVmb3JlOiAnQmVmb3JlICcsXG4gICAgdmVyYmFsOiAnbGVhdmluZycsXG4gICAgYWZ0ZXI6ICcsIGxvY2sgdGhlIGV2aWRlbmNlIGxvY2tlci4nLFxuICAgIGFuc3dlcjogJ2dlcnVuZCcsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICB4cmF5VGVzdDogJ09iamVjdCBvZiBcImJlZm9yZVwiOiBcIkJlZm9yZSBpdCwgbG9jayB0aGUgbG9ja2VyLlwiIFx1MjcxMyBcdTIxOTIgTk9VTiByb2xlIScsXG4gICAgdGlwT25Xcm9uZzogJ0FmdGVyIGEgcHJlcG9zaXRpb24gbGlrZSBcIkJlZm9yZVwiLCBhbiAtaW5nIHdvcmQgYWN0aW5nIGFzIGEgbm91biBpcyBhIEdlcnVuZCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnMDQnLFxuICAgIGJlZm9yZTogJ0hpcyBiaWdnZXN0IGhvYmJ5IGlzICcsXG4gICAgdmVyYmFsOiAnY29sbGVjdGluZycsXG4gICAgYWZ0ZXI6ICcgdmludGFnZSBiYWRnZXMuJyxcbiAgICBhbnN3ZXI6ICdnZXJ1bmQnLFxuICAgIGRpZmZpY3VsdHk6IDIsXG4gICAgeHJheVRlc3Q6ICdSZXBsYWNlIHdpdGggXCJpdFwiOiBcIkhpcyBiaWdnZXN0IGhvYmJ5IGlzIGl0LlwiIFx1MjcxMyBcdTIxOTIgUHJlZGljYXRlIE5PVU4hJyxcbiAgICB0aXBPbldyb25nOiAnXCJjb2xsZWN0aW5nXCIgbmFtZXMgdGhlIGhvYmJ5IChhIHRoaW5nISksIHNvIGl0IHdlYXJzIHRoZSBHZXJ1bmQgbm91biBkaXNndWlzZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnMDUnLFxuICAgIGJlZm9yZTogJycsXG4gICAgdmVyYmFsOiAnV2hpc3BlcmluZycsXG4gICAgYWZ0ZXI6ICcgaW4gdGhlIGxpYnJhcnkgYnJva2UgdGhlIHNpbGVuY2UuJyxcbiAgICBhbnN3ZXI6ICdnZXJ1bmQnLFxuICAgIGRpZmZpY3VsdHk6IDIsXG4gICAgaXNNaXhVcDogdHJ1ZSxcbiAgICBzY3JhbWJsZWRDbHVlOiAnREVDT1kgQUxFUlQ6IExvb2tzIGxpa2UgYSBkZXNjcmliZXI/IFNjYW4gd2l0aCBYLVJheSEnLFxuICAgIHhyYXlUZXN0OiAnUmVwbGFjZSB3aXRoIFwiaXRcIjogXCJJdCBicm9rZSB0aGUgc2lsZW5jZS5cIiBcdTI3MTMgXHUyMTkyIFN1YmplY3QgTk9VTiEnLFxuICAgIHRpcE9uV3Jvbmc6ICdTbmVha3kgbWl4LXVwISBIZXJlIFwiV2hpc3BlcmluZ1wiIGlzIHRoZSBzdWJqZWN0IGRvaW5nIHRoZSBicmVha2luZyBcdTIwMTQgR2VydW5kIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cwNicsXG4gICAgYmVmb3JlOiAnRGV0ZWN0aXZlIE1heWEgcHJhY3RpY2VkICcsXG4gICAgdmVyYmFsOiAnZGVjb2RpbmcnLFxuICAgIGFmdGVyOiAnIHNlY3JldCBjaXBoZXJzLicsXG4gICAgYW5zd2VyOiAnZ2VydW5kJyxcbiAgICBkaWZmaWN1bHR5OiAxLFxuICAgIHhyYXlUZXN0OiAnUmVwbGFjZSB3aXRoIFwiaXRcIjogXCJNYXlhIHByYWN0aWNlZCBpdC5cIiBcdTI3MTMgXHUyMTkyIERpcmVjdCBvYmplY3QgTk9VTiEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcImRlY29kaW5nXCIgaXMgdGhlIHRoaW5nIE1heWEgcHJhY3RpY2VkIFx1MjAxNCB0aGF0IG1ha2VzIGl0IGEgR2VydW5kIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cwNycsXG4gICAgYmVmb3JlOiAnVGhleSB0YWxrZWQgYWJvdXQgJyxcbiAgICB2ZXJiYWw6ICd0cmF2ZWxpbmcnLFxuICAgIGFmdGVyOiAnIHRvIHRoZSBjb2FzdC4nLFxuICAgIGFuc3dlcjogJ2dlcnVuZCcsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ09iamVjdCBvZiBcImFib3V0XCI6IFwiVGhleSB0YWxrZWQgYWJvdXQgaXQuXCIgXHUyNzEzIFx1MjE5MiBOT1VOIHJvbGUhJyxcbiAgICB0aXBPbldyb25nOiAnRm9sbG93cyB0aGUgcHJlcG9zaXRpb24gXCJhYm91dFwiIGFzIGEgdGhpbmcgdGhleSBkaXNjdXNzZWQgXHUyMDE0IEdlcnVuZCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnMDgnLFxuICAgIGJlZm9yZTogJycsXG4gICAgdmVyYmFsOiAnU2tldGNoaW5nJyxcbiAgICBhZnRlcjogJyBzdXNwZWN0cyByZXF1aXJlcyBhIHNoYXJwIGV5ZS4nLFxuICAgIGFuc3dlcjogJ2dlcnVuZCcsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ1JlcGxhY2Ugd2l0aCBcIml0XCI6IFwiSXQgcmVxdWlyZXMgYSBzaGFycCBleWUuXCIgXHUyNzEzIFx1MjE5MiBTdWJqZWN0IE5PVU4hJyxcbiAgICB0aXBPbldyb25nOiAnXCJTa2V0Y2hpbmdcIiBpcyB0aGUgc3ViamVjdCBvZiBcInJlcXVpcmVzXCIgXHUyMDE0IHN3YXAgaW4gXCJpdFwiIGZvciBhIEdlcnVuZCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdnMDknLFxuICAgIGJlZm9yZTogJ1dlIGZpbmlzaGVkICcsXG4gICAgdmVyYmFsOiAnZHVzdGluZycsXG4gICAgYWZ0ZXI6ICcgdGhlIHZhdWx0IGZvciBwcmludHMuJyxcbiAgICBhbnN3ZXI6ICdnZXJ1bmQnLFxuICAgIGRpZmZpY3VsdHk6IDIsXG4gICAgeHJheVRlc3Q6ICdSZXBsYWNlIHdpdGggXCJpdFwiOiBcIldlIGZpbmlzaGVkIGl0LlwiIFx1MjcxMyBcdTIxOTIgRGlyZWN0IG9iamVjdCBOT1VOIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiZHVzdGluZ1wiIG5hbWVzIHdoYXQgd2UgZmluaXNoZWQgXHUyMDE0IGEgY2xhc3NpYyBHZXJ1bmQhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZzEwJyxcbiAgICBiZWZvcmU6ICdXaXRob3V0ICcsXG4gICAgdmVyYmFsOiAnaGVzaXRhdGluZycsXG4gICAgYWZ0ZXI6ICcsIHRoZSBvd2wgb3BlbmVkIHRoZSBkb3NzaWVyLicsXG4gICAgYW5zd2VyOiAnZ2VydW5kJyxcbiAgICBkaWZmaWN1bHR5OiAyLFxuICAgIHhyYXlUZXN0OiAnT2JqZWN0IG9mIFwiV2l0aG91dFwiOiBcIldpdGhvdXQgaXQsIHRoZSBvd2wgb3BlbmVkLi4uXCIgXHUyNzEzIFx1MjE5MiBOT1VOIScsXG4gICAgdGlwT25Xcm9uZzogJ0FmdGVyIFwiV2l0aG91dFwiLCBcImhlc2l0YXRpbmdcIiBhY3RzIGFzIGEgbm91biBcdTIwMTQgc2VuZCBpdCB0byB0aGUgR2VydW5kIFZhdWx0IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cxMScsXG4gICAgYmVmb3JlOiAnJyxcbiAgICB2ZXJiYWw6ICdSdW5uaW5nJyxcbiAgICBhZnRlcjogJyBldmVyeSBtb3JuaW5nIGJ1aWxkcyBzdGFtaW5hLicsXG4gICAgYW5zd2VyOiAnZ2VydW5kJyxcbiAgICBkaWZmaWN1bHR5OiAyLFxuICAgIGlzTWl4VXA6IHRydWUsXG4gICAgc2NyYW1ibGVkQ2x1ZTogJ01JWC1VUCEgQ29tcGFyZSB3aXRoIFwiUnVubmluZyB3YXRlclwiIFx1MjAxNCBjaGVjayB0aGUgcm9sZSEnLFxuICAgIHhyYXlUZXN0OiAnUmVwbGFjZSB3aXRoIFwiaXRcIjogXCJJdCBidWlsZHMgc3RhbWluYS5cIiBcdTI3MTMgXHUyMTkyIFN1YmplY3QgTk9VTiEnLFxuICAgIHRpcE9uV3Jvbmc6ICdUcmlja3kgdHdpbiEgXCJSdW5uaW5nXCIgaGVyZSBpcyB0aGUgc3ViamVjdCBhY3Rpdml0eSAoXCJJdCBidWlsZHMgc3RhbWluYVwiKSBcdTIwMTQgR2VydW5kIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cxMicsXG4gICAgYmVmb3JlOiAnJyxcbiAgICB2ZXJiYWw6ICdCYWtpbmcnLFxuICAgIGFmdGVyOiAnIHNvdXJkb3VnaCBiZWNhbWUgaGlzIHdlZWtlbmQgbWlzc2lvbi4nLFxuICAgIGFuc3dlcjogJ2dlcnVuZCcsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ1JlcGxhY2Ugd2l0aCBcIml0XCI6IFwiSXQgYmVjYW1lIGhpcyBtaXNzaW9uLlwiIFx1MjcxMyBcdTIxOTIgU3ViamVjdCBOT1VOIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiQmFraW5nXCIgaXMgdGhlIHN1YmplY3Qgb2YgXCJiZWNhbWVcIiwgYWN0aW5nIGFzIGEgbm91biBcdTIwMTQgR2VydW5kIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cxMycsXG4gICAgYmVmb3JlOiAnVGhhbmsgeW91IGZvciAnLFxuICAgIHZlcmJhbDogJ3NvbHZpbmcnLFxuICAgIGFmdGVyOiAnIHRoZSBteXN0ZXJ5IHNvIGZhc3QuJyxcbiAgICBhbnN3ZXI6ICdnZXJ1bmQnLFxuICAgIGRpZmZpY3VsdHk6IDIsXG4gICAgeHJheVRlc3Q6ICdPYmplY3Qgb2YgXCJmb3JcIjogXCJUaGFuayB5b3UgZm9yIGl0LlwiIFx1MjcxMyBcdTIxOTIgTk9VTiByb2xlIScsXG4gICAgdGlwT25Xcm9uZzogJ1JpZ2h0IGFmdGVyIFwiZm9yXCIsIFwic29sdmluZ1wiIG5hbWVzIHRoZSBhY3Rpb24geW91IGFyZSB0aGFua2VkIGZvciBcdTIwMTQgR2VydW5kIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cxNCcsXG4gICAgYmVmb3JlOiAnJyxcbiAgICB2ZXJiYWw6ICdKdWdnbGluZycsXG4gICAgYWZ0ZXI6ICcgdGhyZWUgY2x1ZXMgYXQgb25jZSBpcyB0cmlja3kuJyxcbiAgICBhbnN3ZXI6ICdnZXJ1bmQnLFxuICAgIGRpZmZpY3VsdHk6IDIsXG4gICAgeHJheVRlc3Q6ICdSZXBsYWNlIHdpdGggXCJpdFwiOiBcIkl0IGlzIHRyaWNreS5cIiBcdTI3MTMgXHUyMTkyIFN1YmplY3QgTk9VTiEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcIkp1Z2dsaW5nXCIgaXMgdGhlIHN1YmplY3Qgb2YgXCJpcyB0cmlja3lcIiBcdTIwMTQgcGFzc2VzIHRoZSBcIml0XCIgdGVzdCBcdTIxOTIgR2VydW5kIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2cxNScsXG4gICAgYmVmb3JlOiAnVGhlIHdpdG5lc3MgYWRtaXR0ZWQgJyxcbiAgICB2ZXJiYWw6ICdoaWRpbmcnLFxuICAgIGFmdGVyOiAnIHRoZSBnb2xkZW4ga2V5LicsXG4gICAgYW5zd2VyOiAnZ2VydW5kJyxcbiAgICBkaWZmaWN1bHR5OiAzLFxuICAgIGlzTWl4VXA6IHRydWUsXG4gICAgc2NyYW1ibGVkQ2x1ZTogJ1NDUkFNQkxFRCBGSUxFOiBJcyBcImhpZGluZ1wiIGRlc2NyaWJpbmcgdGhlIGtleSBvciBuYW1pbmcgYW4gYWN0PycsXG4gICAgeHJheVRlc3Q6ICdSZXBsYWNlIHdpdGggXCJpdFwiOiBcIlRoZSB3aXRuZXNzIGFkbWl0dGVkIGl0LlwiIFx1MjcxMyBcdTIxOTIgT2JqZWN0IE5PVU4hJyxcbiAgICB0aXBPbldyb25nOiAnVGhlIHdpdG5lc3MgYWRtaXR0ZWQgdGhlIGFjdCBvZiBoaWRpbmcgKFwiYWRtaXR0ZWQgaXRcIikgXHUyMDE0IHRoYXQgaXMgYSBHZXJ1bmQhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZzE2JyxcbiAgICBiZWZvcmU6ICcnLFxuICAgIHZlcmJhbDogJ1NpbmdpbmcnLFxuICAgIGFmdGVyOiAnIG9mZi1rZXkgc3RhcnRsZWQgdGhlIGFsbGV5IGNhdHMuJyxcbiAgICBhbnN3ZXI6ICdnZXJ1bmQnLFxuICAgIGRpZmZpY3VsdHk6IDMsXG4gICAgeHJheVRlc3Q6ICdSZXBsYWNlIHdpdGggXCJpdFwiOiBcIkl0IHN0YXJ0bGVkIHRoZSBhbGxleSBjYXRzLlwiIFx1MjcxMyBcdTIxOTIgU3ViamVjdCBOT1VOIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiU2luZ2luZ1wiIGlzIHRoZSBzdWJqZWN0IHRoYXQgc3RhcnRsZWQgdGhlIGNhdHMgXHUyMDE0IEdlcnVuZCEnLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFBBUlRJQ0lQTEVTIChBREpFQ1RJVkUgRElTR1VJU0UpID09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3AwMScsXG4gICAgYmVmb3JlOiAnVGhlICcsXG4gICAgdmVyYmFsOiAnYmFya2luZycsXG4gICAgYWZ0ZXI6ICcgZG9nIGFsZXJ0ZWQgdGhlIG5pZ2h0IGd1YXJkLicsXG4gICAgYW5zd2VyOiAncGFydGljaXBsZScsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ0Rlc2NyaWJlcyBhIG5vdW4/IFwiYmFya2luZ1wiIG1vZGlmaWVzIFwiZG9nXCIgXHUyNzEzIFx1MjE5MiBBY3RzIGFzIEFESkVDVElWRSEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcImJhcmtpbmdcIiB0ZWxscyB1cyBXSElDSCBkb2cgXHUyMDE0IGEgdmVyYmFsIGFjdGluZyBhcyBhbiBhZGplY3RpdmUgaXMgYSBQYXJ0aWNpcGxlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3AwMicsXG4gICAgYmVmb3JlOiAnQSAnLFxuICAgIHZlcmJhbDogJ2ZsaWNrZXJpbmcnLFxuICAgIGFmdGVyOiAnIGxhbnRlcm4gbGl0IHRoZSBkdXN0eSBoYWxsd2F5LicsXG4gICAgYW5zd2VyOiAncGFydGljaXBsZScsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ0Rlc2NyaWJlcyBhIG5vdW4/IFwiZmxpY2tlcmluZ1wiIG1vZGlmaWVzIFwibGFudGVyblwiIFx1MjcxMyBcdTIxOTIgQURKRUNUSVZFIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiZmxpY2tlcmluZ1wiIGRlc2NyaWJlcyB0aGUgbGFudGVybiEgQWRqZWN0aXZlcyBpbiB2ZXJiYWwgZGlzZ3Vpc2UgYXJlIFBhcnRpY2lwbGVzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3AwMycsXG4gICAgYmVmb3JlOiAnU2hlIHBpY2tlZCB1cCB0aGUgJyxcbiAgICB2ZXJiYWw6ICdzaGF0dGVyZWQnLFxuICAgIGFmdGVyOiAnIG1hZ25pZnlpbmcgZ2xhc3MuJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAxLFxuICAgIHhyYXlUZXN0OiAnUGFzdCBwYXJ0aWNpcGxlOiBcInNoYXR0ZXJlZFwiIGRlc2NyaWJlcyBcImdsYXNzXCIgXHUyNzEzIFx1MjE5MiBBREpFQ1RJVkUhJyxcbiAgICB0aXBPbldyb25nOiAnUGFydGljaXBsZXMgY2FuIGVuZCBpbiAtZWQgdG9vISBcInNoYXR0ZXJlZFwiIGRlc2NyaWJlcyB0aGUgZ2xhc3MgXHUyMTkyIFBhcnRpY2lwbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncDA0JyxcbiAgICBiZWZvcmU6ICdUaGUgJyxcbiAgICB2ZXJiYWw6ICdnbG93aW5nJyxcbiAgICBhZnRlcjogJyBjbHVlcyByZXZlYWxlZCBhIGhpZGRlbiBtZXNzYWdlLicsXG4gICAgYW5zd2VyOiAncGFydGljaXBsZScsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ0Rlc2NyaWJlcyBhIG5vdW4/IFwiZ2xvd2luZ1wiIG1vZGlmaWVzIFwiY2x1ZXNcIiBcdTI3MTMgXHUyMTkyIEFESkVDVElWRSEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcImdsb3dpbmdcIiBkZXNjcmliZXMgdGhlIG5vdW4gXCJjbHVlc1wiIFx1MjAxNCByb3V0ZSBpdCB0byB0aGUgUGFydGljaXBsZSBWYXVsdCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwMDUnLFxuICAgIGJlZm9yZTogJycsXG4gICAgdmVyYmFsOiAnRXhoYXVzdGVkJyxcbiAgICBhZnRlcjogJyBieSB0aGUgY2hhc2UsIHRoZSBydW5uZXIgc2F0IGRvd24uJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAyLFxuICAgIGlzTWl4VXA6IHRydWUsXG4gICAgc2NyYW1ibGVkQ2x1ZTogJ0RFQ09ZIEFMRVJUOiBTdGFydHMgdGhlIHNlbnRlbmNlISBEb2VzIGl0IGRlc2NyaWJlIFwicnVubmVyXCI/JyxcbiAgICB4cmF5VGVzdDogJ0Rlc2NyaWJlcyBhIG5vdW4/IFwiRXhoYXVzdGVkXCIgbW9kaWZpZXMgXCJydW5uZXJcIiBcdTI3MTMgXHUyMTkyIEFESkVDVElWRSEnLFxuICAgIHRpcE9uV3Jvbmc6ICdJbnRybyBwYXJ0aWNpcGlhbCBwaHJhc2UhIFwiRXhoYXVzdGVkXCIgZGVzY3JpYmVzIHRoZSBydW5uZXIgXHUyMTkyIFBhcnRpY2lwbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncDA2JyxcbiAgICBiZWZvcmU6ICdXYXRjaCBvdXQgZm9yIHRoYXQgJyxcbiAgICB2ZXJiYWw6ICdjcmVha2luZycsXG4gICAgYWZ0ZXI6ICcgZG9vciBuZWFyIHRoZSB2YXVsdC4nLFxuICAgIGFuc3dlcjogJ3BhcnRpY2lwbGUnLFxuICAgIGRpZmZpY3VsdHk6IDEsXG4gICAgeHJheVRlc3Q6ICdEZXNjcmliZXMgYSBub3VuPyBcImNyZWFraW5nXCIgbW9kaWZpZXMgXCJkb29yXCIgXHUyNzEzIFx1MjE5MiBBREpFQ1RJVkUhJyxcbiAgICB0aXBPbldyb25nOiAnXCJjcmVha2luZ1wiIGRlc2NyaWJlcyB0aGUgZG9vciwgbm90IGEgdGhpbmcgYnkgaXRzZWxmIFx1MjAxNCBQYXJ0aWNpcGxlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3AwNycsXG4gICAgYmVmb3JlOiAnVGhlICcsXG4gICAgdmVyYmFsOiAnc3RvbGVuJyxcbiAgICBhZnRlcjogJyBibHVlcHJpbnQgd2FzIHRhcGVkIHVuZGVyIHRoZSBkZXNrLicsXG4gICAgYW5zd2VyOiAncGFydGljaXBsZScsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICB4cmF5VGVzdDogJ1Bhc3QgcGFydGljaXBsZTogXCJzdG9sZW5cIiBkZXNjcmliZXMgXCJibHVlcHJpbnRcIiBcdTI3MTMgXHUyMTkyIEFESkVDVElWRSEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcInN0b2xlblwiIGlzIGFuIGlycmVndWxhciBwYXN0IHBhcnRpY2lwbGUgbW9kaWZ5aW5nIFwiYmx1ZXByaW50XCIgXHUyMTkyIFBhcnRpY2lwbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncDA4JyxcbiAgICBiZWZvcmU6ICcnLFxuICAgIHZlcmJhbDogJ1J1bm5pbmcnLFxuICAgIGFmdGVyOiAnIHdhdGVyIGVjaG9lZCB0aHJvdWdoIHRoZSBvbGQgcGlwZXMuJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAyLFxuICAgIGlzTWl4VXA6IHRydWUsXG4gICAgc2NyYW1ibGVkQ2x1ZTogJ01JWC1VUCEgQ2FuIHlvdSBzYXkgXCJJdCB3YXRlclwiPyBDaGVjayB3aGF0IFwiUnVubmluZ1wiIGRlc2NyaWJlcyEnLFxuICAgIHhyYXlUZXN0OiAnRGVzY3JpYmVzIGEgbm91bj8gXCJSdW5uaW5nXCIgbW9kaWZpZXMgXCJ3YXRlclwiIFx1MjcxMyBcdTIxOTIgQURKRUNUSVZFIScsXG4gICAgdGlwT25Xcm9uZzogJ0dvdGNoYSEgWW91IGNhbm5vdCBzYXkgXCJJdCB3YXRlclwiIFx1MjAxNCBcIlJ1bm5pbmdcIiBkZXNjcmliZXMgdGhlIHdhdGVyIFx1MjE5MiBQYXJ0aWNpcGxlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3AwOScsXG4gICAgYmVmb3JlOiAnQSAnLFxuICAgIHZlcmJhbDogJ3NtaWxpbmcnLFxuICAgIGFmdGVyOiAnIHN1c3BlY3QgcmFyZWx5IGZvb2xzIEluc3BlY3RvciBRdWlsbC4nLFxuICAgIGFuc3dlcjogJ3BhcnRpY2lwbGUnLFxuICAgIGRpZmZpY3VsdHk6IDEsXG4gICAgeHJheVRlc3Q6ICdEZXNjcmliZXMgYSBub3VuPyBcInNtaWxpbmdcIiBtb2RpZmllcyBcInN1c3BlY3RcIiBcdTI3MTMgXHUyMTkyIEFESkVDVElWRSEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcInNtaWxpbmdcIiBkZXNjcmliZXMgdGhlIHN1c3BlY3QgXHUyMDE0IHRoYXQgaXMgdGhlIFBhcnRpY2lwbGUgYWRqZWN0aXZlIGRpc2d1aXNlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3AxMCcsXG4gICAgYmVmb3JlOiAnJyxcbiAgICB2ZXJiYWw6ICdGcm96ZW4nLFxuICAgIGFmdGVyOiAnIGluIHN1cnByaXNlLCBMZW8gZHJvcHBlZCBoaXMgbm90ZWJvb2suJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAzLFxuICAgIHhyYXlUZXN0OiAnRGVzY3JpYmVzIGEgbm91bj8gXCJGcm96ZW5cIiBtb2RpZmllcyBcIkxlb1wiIFx1MjcxMyBcdTIxOTIgQURKRUNUSVZFIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiRnJvemVuXCIgdGVsbHMgdXMgaG93IExlbyBsb29rZWQgXHUyMDE0IGEgcGFzdCBQYXJ0aWNpcGxlIGRlc2NyaWJpbmcgYSBub3VuIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3AxMScsXG4gICAgYmVmb3JlOiAnVGhlICcsXG4gICAgdmVyYmFsOiAnY3JhY2tlZCcsXG4gICAgYWZ0ZXI6ICcgdGVhY3VwIGhlbGQgYSB0aW55IGZvbGRlZCBub3RlLicsXG4gICAgYW5zd2VyOiAncGFydGljaXBsZScsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ0Rlc2NyaWJlcyBhIG5vdW4/IFwiY3JhY2tlZFwiIG1vZGlmaWVzIFwidGVhY3VwXCIgXHUyNzEzIFx1MjE5MiBBREpFQ1RJVkUhJyxcbiAgICB0aXBPbldyb25nOiAnXCJjcmFja2VkXCIgZGVzY3JpYmVzIHRoZSB0ZWFjdXAgXHUyMDE0IFBhcnRpY2lwbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncDEyJyxcbiAgICBiZWZvcmU6ICcnLFxuICAgIHZlcmJhbDogJ1doaXNwZXJpbmcnLFxuICAgIGFmdGVyOiAnIHdpbmRzIHJhdHRsZWQgdGhlIGFjYWRlbXkgc2h1dHRlcnMuJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAzLFxuICAgIGlzTWl4VXA6IHRydWUsXG4gICAgc2NyYW1ibGVkQ2x1ZTogJ01JWC1VUCEgSXMgXCJXaGlzcGVyaW5nXCIgYSBub3VuIG9yIGRlc2NyaWJpbmcgXCJ3aW5kc1wiPycsXG4gICAgeHJheVRlc3Q6ICdEZXNjcmliZXMgYSBub3VuPyBcIldoaXNwZXJpbmdcIiBtb2RpZmllcyBcIndpbmRzXCIgXHUyNzEzIFx1MjE5MiBBREpFQ1RJVkUhJyxcbiAgICB0aXBPbldyb25nOiAnU25lYWt5IHR3aW4hIEhlcmUgXCJXaGlzcGVyaW5nXCIgZGVzY3JpYmVzIFwid2luZHNcIiAobm90IFwiSXQgd2luZHNcIikgXHUyMTkyIFBhcnRpY2lwbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncDEzJyxcbiAgICBiZWZvcmU6ICdUaGUgJyxcbiAgICB2ZXJiYWw6ICdwYWludGVkJyxcbiAgICBhZnRlcjogJyBtYXNrIGh1bmcgb24gdGhlIGJyYXNzIGNvYXQgcmFjay4nLFxuICAgIGFuc3dlcjogJ3BhcnRpY2lwbGUnLFxuICAgIGRpZmZpY3VsdHk6IDIsXG4gICAgeHJheVRlc3Q6ICdEZXNjcmliZXMgYSBub3VuPyBcInBhaW50ZWRcIiBtb2RpZmllcyBcIm1hc2tcIiBcdTI3MTMgXHUyMTkyIEFESkVDVElWRSEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcInBhaW50ZWRcIiBkZXNjcmliZXMgdGhlIG1hc2sgXHUyMDE0IFBhcnRpY2lwbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncDE0JyxcbiAgICBiZWZvcmU6ICcnLFxuICAgIHZlcmJhbDogJ0JhcmtpbmcnLFxuICAgIGFmdGVyOiAnIGxvdWRseSwgdGhlIHRlcnJpZXIgY2hhc2VkIHRoZSBzaGFkb3cuJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAzLFxuICAgIGlzTWl4VXA6IHRydWUsXG4gICAgc2NyYW1ibGVkQ2x1ZTogJ1NDUkFNQkxFRCBGSUxFOiBDb21tYSBhZnRlciB0aGUgcGhyYXNlIFx1MjAxNCB3aG8gaXMgYmFya2luZz8nLFxuICAgIHhyYXlUZXN0OiAnRGVzY3JpYmVzIGEgbm91bj8gXCJCYXJraW5nIGxvdWRseVwiIG1vZGlmaWVzIFwidGVycmllclwiIFx1MjcxMyBcdTIxOTIgQURKRUNUSVZFIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiQmFya2luZyBsb3VkbHlcIiBkZXNjcmliZXMgdGhlIHRlcnJpZXIgXHUyMDE0IGEgcGFydGljaXBpYWwgcGhyYXNlIFx1MjE5MiBQYXJ0aWNpcGxlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3AxNScsXG4gICAgYmVmb3JlOiAnVGhlICcsXG4gICAgdmVyYmFsOiAnYnViYmxpbmcnLFxuICAgIGFmdGVyOiAnIHBvdGlvbiB0dXJuZWQgYnJpZ2h0IGVtZXJhbGQgZ3JlZW4uJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAyLFxuICAgIHhyYXlUZXN0OiAnRGVzY3JpYmVzIGEgbm91bj8gXCJidWJibGluZ1wiIG1vZGlmaWVzIFwicG90aW9uXCIgXHUyNzEzIFx1MjE5MiBBREpFQ1RJVkUhJyxcbiAgICB0aXBPbldyb25nOiAnXCJidWJibGluZ1wiIG1vZGlmaWVzIFwicG90aW9uXCIgXHUyMDE0IFBhcnRpY2lwbGUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncDE2JyxcbiAgICBiZWZvcmU6ICcnLFxuICAgIHZlcmJhbDogJ0hpZGRlbicsXG4gICAgYWZ0ZXI6ICcgYmVoaW5kIHRoZSBjbG9jaywgdGhlIHN3aXRjaCBjbGlja2VkIG9wZW4uJyxcbiAgICBhbnN3ZXI6ICdwYXJ0aWNpcGxlJyxcbiAgICBkaWZmaWN1bHR5OiAzLFxuICAgIHhyYXlUZXN0OiAnRGVzY3JpYmVzIGEgbm91bj8gXCJIaWRkZW5cIiBtb2RpZmllcyBcInN3aXRjaFwiIFx1MjcxMyBcdTIxOTIgQURKRUNUSVZFIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiSGlkZGVuXCIgZGVzY3JpYmVzIHRoZSBzd2l0Y2ggXHUyMDE0IHBhc3QgUGFydGljaXBsZSEnLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IElORklOSVRJVkVTIChUTyArIEJBU0UgVkVSQikgPT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnaTAxJyxcbiAgICBiZWZvcmU6ICdTaGUgbG92ZXMgJyxcbiAgICB2ZXJiYWw6ICd0byByZWFkJyxcbiAgICBhZnRlcjogJyBkZXRlY3RpdmUgbm92ZWxzIGF0IG5pZ2h0LicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ1widG9cIiArIGJhc2UgdmVyYiAoXCJyZWFkXCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSBhY3RpbmcgYXMgYSBub3VuIScsXG4gICAgdGlwT25Xcm9uZzogJ1widG8gKyBiYXNlIHZlcmJcIiAoXCJ0byByZWFkXCIpIGlzIGFsd2F5cyBhbiBJbmZpbml0aXZlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2kwMicsXG4gICAgYmVmb3JlOiAnJyxcbiAgICB2ZXJiYWw6ICdUbyBzb2x2ZScsXG4gICAgYWZ0ZXI6ICcgdGhlIHB1enpsZSwgY2hlY2sgdGhlIGJyYXNzIGRpYWwuJyxcbiAgICBhbnN3ZXI6ICdpbmZpbml0aXZlJyxcbiAgICBkaWZmaWN1bHR5OiAxLFxuICAgIHhyYXlUZXN0OiAnXCJ0b1wiICsgYmFzZSB2ZXJiIChcInNvbHZlXCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSBhY3RpbmcgYXMgYW4gYWR2ZXJiIScsXG4gICAgdGlwT25Xcm9uZzogJ1wiVG8gc29sdmVcIiBpcyBcInRvICsgYmFzZSB2ZXJiXCIgZXhwbGFpbmluZyB3aHkgXHUyMDE0IEluZmluaXRpdmUgVmF1bHQhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaTAzJyxcbiAgICBiZWZvcmU6ICdIZSBoYXMgYSBzZWNyZXQgcGxhbiAnLFxuICAgIHZlcmJhbDogJ3RvIHRlc3QnLFxuICAgIGFmdGVyOiAnIHRvbW9ycm93LicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICB4cmF5VGVzdDogJ1widG9cIiArIGJhc2UgdmVyYiAoXCJ0ZXN0XCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSBkZXNjcmliaW5nIFwicGxhblwiIScsXG4gICAgdGlwT25Xcm9uZzogJ0V2ZW4gd2hlbiBpdCBkZXNjcmliZXMgYSBub3VuLCBcInRvICsgYmFzZSB2ZXJiXCIgKFwidG8gdGVzdFwiKSBpcyBhbiBJbmZpbml0aXZlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2kwNCcsXG4gICAgYmVmb3JlOiAnT3VyIG1pc3Npb24gaXMgJyxcbiAgICB2ZXJiYWw6ICd0byB1bm1hc2snLFxuICAgIGFmdGVyOiAnIGV2ZXJ5IHZlcmJhbC4nLFxuICAgIGFuc3dlcjogJ2luZmluaXRpdmUnLFxuICAgIGRpZmZpY3VsdHk6IDEsXG4gICAgeHJheVRlc3Q6ICdcInRvXCIgKyBiYXNlIHZlcmIgKFwidW5tYXNrXCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSBhY3RpbmcgYXMgYSBub3VuIScsXG4gICAgdGlwT25Xcm9uZzogJ1Nwb3QgXCJ0byArIGJhc2UgdmVyYlwiIChcInRvIHVubWFza1wiKT8gU3RyYWlnaHQgdG8gdGhlIEluZmluaXRpdmUgVmF1bHQhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaTA1JyxcbiAgICBiZWZvcmU6ICdUaGV5IGh1cnJpZWQgJyxcbiAgICB2ZXJiYWw6ICd0byBjYXRjaCcsXG4gICAgYWZ0ZXI6ICcgdGhlIGxhc3QgZXhwcmVzcyB0cmFpbi4nLFxuICAgIGFuc3dlcjogJ2luZmluaXRpdmUnLFxuICAgIGRpZmZpY3VsdHk6IDEsXG4gICAgeHJheVRlc3Q6ICdcInRvXCIgKyBiYXNlIHZlcmIgKFwiY2F0Y2hcIikgXHUyNzEzIFx1MjE5MiBJbmZpbml0aXZlIGV4cGxhaW5pbmcgd2h5IScsXG4gICAgdGlwT25Xcm9uZzogJ1widG8gY2F0Y2hcIiBpcyBcInRvICsgYmFzZSB2ZXJiXCIgXHUyMDE0IGNsYXNzaWMgSW5maW5pdGl2ZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpMDYnLFxuICAgIGJlZm9yZTogJycsXG4gICAgdmVyYmFsOiAnVG8gaGVzaXRhdGUnLFxuICAgIGFmdGVyOiAnIG5vdyBjb3VsZCBjb3N0IHVzIHRoZSBjYXNlLicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICBpc01peFVwOiB0cnVlLFxuICAgIHNjcmFtYmxlZENsdWU6ICdERUNPWSBBTEVSVDogQWN0aW5nIGFzIHRoZSBzdWJqZWN0ISBJcyBpdCAtaW5nIG9yIHRvICsgdmVyYj8nLFxuICAgIHhyYXlUZXN0OiAnXCJ0b1wiICsgYmFzZSB2ZXJiIChcImhlc2l0YXRlXCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSBhcyBzdWJqZWN0IScsXG4gICAgdGlwT25Xcm9uZzogJ0JvdGggZ2VydW5kcyBhbmQgaW5maW5pdGl2ZXMgY2FuIGJlIHN1YmplY3RzIFx1MjAxNCBcIlRvIGhlc2l0YXRlXCIgaXMgXCJ0byArIHZlcmJcIiBcdTIxOTIgSW5maW5pdGl2ZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpMDcnLFxuICAgIGJlZm9yZTogJ0kgYnJvdWdodCBhIGxhbnRlcm4gJyxcbiAgICB2ZXJiYWw6ICd0byBsaWdodCcsXG4gICAgYWZ0ZXI6ICcgdGhlIGNvcnJpZG9yLicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICB4cmF5VGVzdDogJ1widG9cIiArIGJhc2UgdmVyYiAoXCJsaWdodFwiKSBcdTI3MTMgXHUyMTkyIEluZmluaXRpdmUgc2hvd2luZyBwdXJwb3NlIScsXG4gICAgdGlwT25Xcm9uZzogJ1widG8gbGlnaHRcIiA9IFwidG9cIiArIGFjdGlvbiB2ZXJiIFwibGlnaHRcIiBcdTIxOTIgSW5maW5pdGl2ZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpMDgnLFxuICAgIGJlZm9yZTogJ1RoZSByb29raWUgd2FudGVkICcsXG4gICAgdmVyYmFsOiAndG8gaW5zcGVjdCcsXG4gICAgYWZ0ZXI6ICcgdGhlIHRvcCBoYXQuJyxcbiAgICBhbnN3ZXI6ICdpbmZpbml0aXZlJyxcbiAgICBkaWZmaWN1bHR5OiAxLFxuICAgIHhyYXlUZXN0OiAnXCJ0b1wiICsgYmFzZSB2ZXJiIChcImluc3BlY3RcIikgXHUyNzEzIFx1MjE5MiBJbmZpbml0aXZlIGFzIGRpcmVjdCBvYmplY3QhJyxcbiAgICB0aXBPbldyb25nOiAnXCJ0byBpbnNwZWN0XCIgaXMgXCJ0byArIGJhc2UgdmVyYlwiIFx1MjAxNCBJbmZpbml0aXZlIFZhdWx0IScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2kwOScsXG4gICAgYmVmb3JlOiAnU2hlIHN0dWRpZWQgaGFyZCAnLFxuICAgIHZlcmJhbDogJ3RvIGVhcm4nLFxuICAgIGFmdGVyOiAnIGhlciBnb2xkIGJhZGdlLicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMSxcbiAgICB4cmF5VGVzdDogJ1widG9cIiArIGJhc2UgdmVyYiAoXCJlYXJuXCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSBhY3RpbmcgYXMgYWR2ZXJiIScsXG4gICAgdGlwT25Xcm9uZzogJ1widG8gZWFyblwiIGNvbWJpbmVzIFwidG9cIiArIGJhc2UgdmVyYiBcdTIwMTQgSW5maW5pdGl2ZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpMTAnLFxuICAgIGJlZm9yZTogJ1RoZXJlIGlzIHN0aWxsIG9uZSBtb3JlIGNsdWUgJyxcbiAgICB2ZXJiYWw6ICd0byBkZWNvZGUnLFxuICAgIGFmdGVyOiAnLicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICBpc01peFVwOiB0cnVlLFxuICAgIHNjcmFtYmxlZENsdWU6ICdNSVgtVVAhIERlc2NyaWJlcyBcImNsdWVcIiwgYnV0IGNoZWNrIGl0cyBmb3JtOiB0byArIHZlcmIhJyxcbiAgICB4cmF5VGVzdDogJ1widG9cIiArIGJhc2UgdmVyYiAoXCJkZWNvZGVcIikgXHUyNzEzIFx1MjE5MiBJbmZpbml0aXZlIGFjdGluZyBhcyBhZGplY3RpdmUhJyxcbiAgICB0aXBPbldyb25nOiAnVHJpY2t5ISBJbmZpbml0aXZlcyBhcmUgdmVyc2F0aWxlIFx1MjAxNCBcInRvIGRlY29kZVwiIGRlc2NyaWJlcyBcImNsdWVcIiB1c2luZyBcInRvICsgdmVyYlwiIFx1MjE5MiBJbmZpbml0aXZlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2kxMScsXG4gICAgYmVmb3JlOiAnJyxcbiAgICB2ZXJiYWw6ICdUbyB3aW4nLFxuICAgIGFmdGVyOiAnIHRoZSB0cm9waHkgcmVxdWlyZXMgc3RlYWR5IGZvY3VzLicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICB4cmF5VGVzdDogJ1widG9cIiArIGJhc2UgdmVyYiAoXCJ3aW5cIikgXHUyNzEzIFx1MjE5MiBJbmZpbml0aXZlIGFzIHN1YmplY3QhJyxcbiAgICB0aXBPbldyb25nOiAnXCJUbyB3aW5cIiBpcyBcInRvICsgYmFzZSB2ZXJiXCIgYWN0aW5nIGFzIHRoZSBzdWJqZWN0IFx1MjAxNCBJbmZpbml0aXZlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2kxMicsXG4gICAgYmVmb3JlOiAnSGUgZm9yZ290ICcsXG4gICAgdmVyYmFsOiAndG8gbG9jaycsXG4gICAgYWZ0ZXI6ICcgdGhlIGRpc2d1aXNlIGNhYmluZXQuJyxcbiAgICBhbnN3ZXI6ICdpbmZpbml0aXZlJyxcbiAgICBkaWZmaWN1bHR5OiAxLFxuICAgIHhyYXlUZXN0OiAnXCJ0b1wiICsgYmFzZSB2ZXJiIChcImxvY2tcIikgXHUyNzEzIFx1MjE5MiBJbmZpbml0aXZlIGFzIG9iamVjdCEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcInRvIGxvY2tcIiBpcyBcInRvICsgYmFzZSB2ZXJiXCIgXHUyMDE0IEluZmluaXRpdmUhJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaTEzJyxcbiAgICBiZWZvcmU6ICdXZSBuZWVkIGEgbGFkZGVyICcsXG4gICAgdmVyYmFsOiAndG8gcmVhY2gnLFxuICAgIGFmdGVyOiAnIHRoZSBoaWdoIHNoZWxmLicsXG4gICAgYW5zd2VyOiAnaW5maW5pdGl2ZScsXG4gICAgZGlmZmljdWx0eTogMixcbiAgICB4cmF5VGVzdDogJ1widG9cIiArIGJhc2UgdmVyYiAoXCJyZWFjaFwiKSBcdTI3MTMgXHUyMTkyIEluZmluaXRpdmUgc2hvd2luZyBwdXJwb3NlIScsXG4gICAgdGlwT25Xcm9uZzogJ1widG8gcmVhY2hcIiA9IFwidG9cIiArIGJhc2UgdmVyYiBcdTIxOTIgSW5maW5pdGl2ZSBWYXVsdCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpMTQnLFxuICAgIGJlZm9yZTogJ1RoZSBzdXNwZWN0IHRyaWVkICcsXG4gICAgdmVyYmFsOiAndG8gZXNjYXBlJyxcbiAgICBhZnRlcjogJyB0aHJvdWdoIHRoZSBhbGxleS4nLFxuICAgIGFuc3dlcjogJ2luZmluaXRpdmUnLFxuICAgIGRpZmZpY3VsdHk6IDEsXG4gICAgeHJheVRlc3Q6ICdcInRvXCIgKyBiYXNlIHZlcmIgKFwiZXNjYXBlXCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSBhcyBkaXJlY3Qgb2JqZWN0IScsXG4gICAgdGlwT25Xcm9uZzogJ1widG8gZXNjYXBlXCIgaXMgXCJ0byArIGJhc2UgdmVyYlwiIFx1MjAxNCBJbmZpbml0aXZlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2kxNScsXG4gICAgYmVmb3JlOiAnSXQgaXMgd2lzZSAnLFxuICAgIHZlcmJhbDogJ3RvIGRvdWJsZS1jaGVjaycsXG4gICAgYWZ0ZXI6ICcgZXZlcnkgd2l0bmVzcy4nLFxuICAgIGFuc3dlcjogJ2luZmluaXRpdmUnLFxuICAgIGRpZmZpY3VsdHk6IDMsXG4gICAgeHJheVRlc3Q6ICdcInRvXCIgKyBiYXNlIHZlcmIgKFwiZG91YmxlLWNoZWNrXCIpIFx1MjcxMyBcdTIxOTIgSW5maW5pdGl2ZSEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcInRvIGRvdWJsZS1jaGVja1wiIGlzIFwidG8gKyBiYXNlIHZlcmJcIiBcdTIwMTQgcm91dGUgdG8gSW5maW5pdGl2ZSEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpMTYnLFxuICAgIGJlZm9yZTogJ1NoZSBwYXVzZWQgJyxcbiAgICB2ZXJiYWw6ICd0byBsaXN0ZW4nLFxuICAgIGFmdGVyOiAnIGZvciBmb290c3RlcHMgdXBzdGFpcnMuJyxcbiAgICBhbnN3ZXI6ICdpbmZpbml0aXZlJyxcbiAgICBkaWZmaWN1bHR5OiAyLFxuICAgIHhyYXlUZXN0OiAnXCJ0b1wiICsgYmFzZSB2ZXJiIChcImxpc3RlblwiKSBcdTI3MTMgXHUyMTkyIEluZmluaXRpdmUgYWN0aW5nIGFzIGFkdmVyYiEnLFxuICAgIHRpcE9uV3Jvbmc6ICdcInRvIGxpc3RlblwiIGlzIFwidG8gKyBiYXNlIHZlcmJcIiBleHBsYWluaW5nIHdoeSBzaGUgcGF1c2VkIFx1MjAxNCBJbmZpbml0aXZlIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2hpZnRDb25maWcoc2hpZnQ6IG51bWJlcik6IFNoaWZ0Q29uZmlnIHtcbiAgaWYgKHNoaWZ0IDw9IDEpIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2hpZnQ6IDEsXG4gICAgICBjYXJkc1BlclNoaWZ0OiA4LFxuICAgICAgdGltZUxpbWl0U2VjOiA5NSxcbiAgICAgIGNvbnZleW9yU3BlZWQ6IDAuMDU4LFxuICAgICAgbWl4VXBDaGFuY2U6IDAuMTUsXG4gICAgICBtYXhEaWZmaWN1bHR5OiAyLFxuICAgIH07XG4gIH1cbiAgaWYgKHNoaWZ0ID09PSAyKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNoaWZ0OiAyLFxuICAgICAgY2FyZHNQZXJTaGlmdDogOSxcbiAgICAgIHRpbWVMaW1pdFNlYzogOTAsXG4gICAgICBjb252ZXlvclNwZWVkOiAwLjA3MixcbiAgICAgIG1peFVwQ2hhbmNlOiAwLjMsXG4gICAgICBtYXhEaWZmaWN1bHR5OiAzLFxuICAgIH07XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBzaGlmdCxcbiAgICBjYXJkc1BlclNoaWZ0OiAxMCxcbiAgICB0aW1lTGltaXRTZWM6IE1hdGgubWF4KDY4LCA4OCAtIChzaGlmdCAtIDMpICogNCksXG4gICAgY29udmV5b3JTcGVlZDogTWF0aC5taW4oMC4xMTUsIDAuMDg0ICsgKHNoaWZ0IC0gMykgKiAwLjAwOCksXG4gICAgbWl4VXBDaGFuY2U6IE1hdGgubWluKDAuNSwgMC4zOCArIChzaGlmdCAtIDMpICogMC4wNSksXG4gICAgbWF4RGlmZmljdWx0eTogMyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkU2hpZnREZWNrKGNvbmZpZzogU2hpZnRDb25maWcpOiBTZW50ZW5jZUl0ZW1bXSB7XG4gIGNvbnN0IHBvb2wgPSBTRU5URU5DRV9CQU5LLmZpbHRlcigocykgPT4gcy5kaWZmaWN1bHR5IDw9IGNvbmZpZy5tYXhEaWZmaWN1bHR5KTtcbiAgY29uc3QgYnlUeXBlOiBSZWNvcmQ8VmVyYmFsVHlwZSwgU2VudGVuY2VJdGVtW10+ID0ge1xuICAgIGdlcnVuZDogcG9vbC5maWx0ZXIoKHMpID0+IHMuYW5zd2VyID09PSAnZ2VydW5kJyksXG4gICAgcGFydGljaXBsZTogcG9vbC5maWx0ZXIoKHMpID0+IHMuYW5zd2VyID09PSAncGFydGljaXBsZScpLFxuICAgIGluZmluaXRpdmU6IHBvb2wuZmlsdGVyKChzKSA9PiBzLmFuc3dlciA9PT0gJ2luZmluaXRpdmUnKSxcbiAgfTtcblxuICBjb25zdCBzaHVmZmxlID0gPFQsPihhcnI6IFRbXSk6IFRbXSA9PiB7XG4gICAgY29uc3QgY29weSA9IFsuLi5hcnJdO1xuICAgIGZvciAobGV0IGkgPSBjb3B5Lmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICAgIFtjb3B5W2ldLCBjb3B5W2pdXSA9IFtjb3B5W2pdLCBjb3B5W2ldXTtcbiAgICB9XG4gICAgcmV0dXJuIGNvcHk7XG4gIH07XG5cbiAgYnlUeXBlLmdlcnVuZCA9IHNodWZmbGUoYnlUeXBlLmdlcnVuZCk7XG4gIGJ5VHlwZS5wYXJ0aWNpcGxlID0gc2h1ZmZsZShieVR5cGUucGFydGljaXBsZSk7XG4gIGJ5VHlwZS5pbmZpbml0aXZlID0gc2h1ZmZsZShieVR5cGUuaW5maW5pdGl2ZSk7XG5cbiAgLy8gRW5zdXJlIGJhbGFuY2VkIGNvdmVyYWdlIG9mIGFsbCAzIHZlcmJhbCB0eXBlcyBldmVyeSBzaGlmdFxuICBjb25zdCBkZWNrOiBTZW50ZW5jZUl0ZW1bXSA9IFtdO1xuICBjb25zdCB0eXBlczogVmVyYmFsVHlwZVtdID0gWydnZXJ1bmQnLCAncGFydGljaXBsZScsICdpbmZpbml0aXZlJ107XG4gIGZvciAobGV0IGkgPSAwOyBpIDwgY29uZmlnLmNhcmRzUGVyU2hpZnQ7IGkrKykge1xuICAgIGNvbnN0IHR5cGUgPSB0eXBlc1tpICUgM107XG4gICAgY29uc3QgYnVja2V0ID0gYnlUeXBlW3R5cGVdO1xuICAgIGNvbnN0IHBpY2tlZCA9IGJ1Y2tldC5wb3AoKSA/PyBTRU5URU5DRV9CQU5LLmZpbmQoKHMpID0+IHMuYW5zd2VyID09PSB0eXBlKSE7XG4gICAgZGVjay5wdXNoKHBpY2tlZCk7XG4gIH1cblxuICByZXR1cm4gc2h1ZmZsZShkZWNrKTtcbn1cblxuZXhwb3J0IGNvbnN0IE1FTlRPUl9RVUlQUyA9IHtcbiAgd2VsY29tZTogW1xuICAgICdFeWVzIHNoYXJwLCBJbnNwZWN0b3IhIFVubWFzayB0aG9zZSB2ZXJiYWxzIGJlZm9yZSB0aGV5IHNsaXAgb2ZmIHRoZSBiZWx0IScsXG4gICAgJ1JlbWVtYmVyOiBHZXJ1bmRzID0gTm91bnMgKFwiaXRcIiksIFBhcnRpY2lwbGVzID0gQWRqZWN0aXZlcywgSW5maW5pdGl2ZXMgPSBcInRvICsgdmVyYlwiIScsXG4gICAgJ1RhcCBYLVJheSBvciBwcmVzcyBTUEFDRSBhbnl0aW1lIHRvIHRlc3QgYSBzdXNwZWN0XFwncyBkaXNndWlzZSEnLFxuICBdLFxuICBjb3JyZWN0OiBbXG4gICAgJ0J1bGxzZXllISBUaGF0IHZlcmJhbFxcJ3MgZGlzZ3Vpc2UgaXMgYmxvd24gd2lkZSBvcGVuIScsXG4gICAgJ0NMQU5LISBWYXVsdCBzZWFsZWQgXHUyMDE0IGFub3RoZXIgY3JhZnR5IHZlcmJhbCB1bm1hc2tlZCEnLFxuICAgICdUZXh0Ym9vayBzbGV1dGhpbmcsIEluc3BlY3RvciEgS2VlcCB0aGF0IHN0cmVhayByb2xsaW5nIScsXG4gICAgJ0FoYSEgTm90IGV2ZW4gYSBmYWtlIG11c3RhY2hlIGNhbiBmb29sIHlvdXIgZ3JhbW1hciByYWRhciEnLFxuICAgICdTcGxlbmRpZCBkZWR1Y3Rpb24hIFRoZSBBY2FkZW15IGJhZGdlIHNoaW5lcyBicmlnaHRlciBhbHJlYWR5IScsXG4gIF0sXG4gIHN0cmVhazogW1xuICAgICdXSE9BISBMb29rIGF0IHRoYXQgZGV0ZWN0aXZlIHN0cmVhayEgWW91XFwncmUgb24gZmlyZSEnLFxuICAgICdVbnN0b3BwYWJsZSEgVGhlIHZlcmJhbHMgYXJlIHRyZW1ibGluZyBpbiB0aGVpciBjb3N0dW1lcyEnLFxuICAgICdNYXN0ZXIgSW5zcGVjdG9yIGVuZXJneSEgWmVybyBkaXNndWlzZXMgZ2V0dGluZyBwYXN0IHlvdSEnLFxuICBdLFxuICB4cmF5OiBbXG4gICAgJ1gtUmF5IExlbnMgZW5nYWdlZCEgQ2hlY2sgdGhlIHJvbGUgdGVzdCBvbiB0aGUgZG9zc2llciEnLFxuICAgICdTY2FubmluZyB2ZXJiYWwgRE5BLi4uIHJlYWQgdGhlIGJsdWVwcmludCBjbHVlIScsXG4gIF0sXG4gIG1peHVwOiBbXG4gICAgJ0NhcmVmdWwhIEEgTWl4LVVwIHN1c3BlY3QganVzdCByb2xsZWQgaW4gXHUyMDE0IHNoaW5lIHRoZSBYLVJheSBMZW5zIScsXG4gICAgJ09vaCwgYSBzbmVha3kgdHdpbiBkaXNndWlzZSEgQ2hlY2sgaXRzIGpvYiBpbiB0aGUgc2VudGVuY2UhJyxcbiAgXSxcbiAgbWlzc2VkQmVsdDogW1xuICAgICdZaWtlcyEgVGhhdCBkb3NzaWVyIHNsaXBwZWQgb2ZmIHRoZSBjb252ZXlvciEgU29ydCBmYXN0ZXIgbmV4dCB0aW1lIScsXG4gICAgJ1dob29wcyEgQSB2ZXJiYWwgZXNjYXBlZCB0aGUgYmVsdCBcdTIwMTQgc3RheSBzaGFycCEnLFxuICBdLFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIHBpY2tSYW5kb208VD4oYXJyOiByZWFkb25seSBUW10pOiBUIHtcbiAgcmV0dXJuIGFycltNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBhcnIubGVuZ3RoKV07XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgUGVyc2lzdGVudERhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU1RPUkFHRV9LRVkgPSAndmVyYmFsX2Rpc2d1aXNlX2FjYWRlbXlfdjEnO1xuXG5jb25zdCBERUZBVUxUX0RBVEE6IFBlcnNpc3RlbnREYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGhpZ2hlc3RTaGlmdDogMSxcbiAgdG90YWxVbm1hc2tlZDogMCxcbiAgYmVzdFN0cmVhazogMCxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkQWNhZGVteVByb2dyZXNzKCk6IFByb21pc2U8UGVyc2lzdGVudERhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8UGVyc2lzdGVudERhdGE+PihTVE9SQUdFX0tFWSwgREVGQVVMVF9EQVRBKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyAuLi5ERUZBVUxUX0RBVEEgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgYmVzdFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTY29yZSkgPyBNYXRoLm1heCgwLCByYXcuYmVzdFNjb3JlISkgOiAwLFxuICAgIGhpZ2hlc3RTaGlmdDogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0U2hpZnQpID8gTWF0aC5tYXgoMSwgcmF3LmhpZ2hlc3RTaGlmdCEpIDogMSxcbiAgICB0b3RhbFVubWFza2VkOiBOdW1iZXIuaXNGaW5pdGUocmF3LnRvdGFsVW5tYXNrZWQpID8gTWF0aC5tYXgoMCwgcmF3LnRvdGFsVW5tYXNrZWQhKSA6IDAsXG4gICAgYmVzdFN0cmVhazogTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U3RyZWFrKSA/IE1hdGgubWF4KDAsIHJhdy5iZXN0U3RyZWFrISkgOiAwLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZUFjYWRlbXlQcm9ncmVzcyhkYXRhOiBQZXJzaXN0ZW50RGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIGRhdGEpO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUO0FBb0JBLFdBQVMsNkJBQ1AsTUFDQSxTQUNNO0FBQ04sUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2Ysd0JBQWtCLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDckMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxZQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLFlBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFlBQU0sUUFBUTtBQUFBLFFBQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQU9PLFdBQVMsaUJBQ2QsVUFDQSxVQUEyQixDQUFDLEdBQ2hCO0FBQ1osVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsY0FBYyxDQUFDLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUN6RCxhQUFPLFFBQVEsV0FBVyxPQUFPLFdBQVc7QUFDMUMsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGdCQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsaUJBQU87QUFBQSxRQUNUO0FBSUEscUNBQTZCLE1BQU0sT0FBTztBQUMxQyxlQUFPO0FBQUEsTUFDVCxHQUFHLE9BQU87QUFBQSxJQUNaO0FBRUEsUUFBSSxXQUFXO0FBQ2YsVUFBTSxNQUFNLE9BQU8sV0FBbUI7QUFDcEMsVUFBSSxTQUFVO0FBQ2QsVUFBSTtBQUNGLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFBQSxNQUMzQyxTQUFTLE9BQU87QUFDZCxnQkFBUSxNQUFNLHdCQUF3QixLQUFLO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sZUFBZSxFQUFDLFFBQVEsTUFBTSxPQUFNO0FBQzFDLFVBQU0sTUFBTyxXQUFxQztBQUNsRCxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsU0FBSztBQUFBLE1BQ0g7QUFBQSxNQUNBLE1BQU07QUFDSixZQUFJLEtBQUssb0JBQW9CLFNBQVUsTUFBSyxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BFO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGlCQUFpQixZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxZQUFZO0FBRTFFLFVBQU0sY0FBYyxRQUFRLGNBQWM7QUFDMUMsUUFBSSxRQUErQztBQUNuRCxRQUFJLE9BQU8sU0FBUyxXQUFXLEtBQUssY0FBYyxHQUFHO0FBQ25ELFlBQU0sWUFBWSxLQUFLLElBQUksS0FBTSxXQUFXO0FBQzVDLGNBQVEsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsU0FBUztBQUFBLElBQzNEO0FBRUEsV0FBTyxNQUFNO0FBQ1gsaUJBQVc7QUFDWCxZQUFNLE1BQU07QUFDWixVQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7OztBQ3ZNQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUNqYkEsTUFBTSxZQUFOLE1BQWdCO0FBQUEsSUFDTjtBQUFBLElBQ0EsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLE1BQU0sWUFBWTtBQUFBLFFBQ3JCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFNLE9BQXNCO0FBQzFCLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFlBQU0sS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUNsQixLQUFLO0FBQUEsUUFDTCxhQUFhO0FBQUEsUUFDYixRQUFRO0FBQUEsUUFDUixNQUFNO0FBQUEsUUFDTixPQUFPO0FBQUEsUUFDUCxlQUFlO0FBQUEsUUFDZixPQUFPO0FBQUEsUUFDUCxTQUFTO0FBQUEsTUFDWCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsb0JBQTBCO0FBQ3hCLFdBQUssS0FBSyxJQUFJLE9BQU87QUFDckIsVUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxJQUFJLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNuRTtBQUFBLElBQ0Y7QUFBQSxJQUVBLFFBQVEsS0FBYSxNQUFrRTtBQUNyRixXQUFLLElBQUksUUFBUSxLQUFLLElBQUk7QUFBQSxJQUM1QjtBQUFBLElBRUEsYUFBc0I7QUFDcEIsYUFBTyxLQUFLLElBQUksV0FBVztBQUFBLElBQzdCO0FBQUEsSUFFQSxVQUFtQjtBQUNqQixhQUFPLEtBQUssSUFBSSxRQUFRO0FBQUEsSUFDMUI7QUFBQSxFQUNGO0FBRU8sTUFBTSxZQUFZLElBQUksVUFBVTs7O0FDN0R2QyxzQkFBbUI7OztBQ0VaLE1BQU0sYUFhVDtBQUFBLElBQ0YsUUFBUTtBQUFBLE1BQ04sT0FBTztBQUFBLE1BQ1AsWUFBWTtBQUFBLE1BQ1osU0FBUztBQUFBLE1BQ1QsU0FBUztBQUFBLE1BQ1QsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsU0FBUztBQUFBLE1BQ1QsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLElBQ2I7QUFBQSxJQUNBLFlBQVk7QUFBQSxNQUNWLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLFNBQVM7QUFBQSxNQUNULFNBQVM7QUFBQSxNQUNULFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFNBQVM7QUFBQSxNQUNULFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxJQUNiO0FBQUEsSUFDQSxZQUFZO0FBQUEsTUFDVixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixTQUFTO0FBQUEsTUFDVCxTQUFTO0FBQUEsTUFDVCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixTQUFTO0FBQUEsTUFDVCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsSUFDYjtBQUFBLEVBQ0Y7QUFFTyxNQUFNLGdCQUFnQztBQUFBO0FBQUEsSUFFM0M7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osU0FBUztBQUFBLE1BQ1QsZUFBZTtBQUFBLE1BQ2YsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osU0FBUztBQUFBLE1BQ1QsZUFBZTtBQUFBLE1BQ2YsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixTQUFTO0FBQUEsTUFDVCxlQUFlO0FBQUEsTUFDZixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUE7QUFBQSxJQUdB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LFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osU0FBUztBQUFBLE1BQ1QsZUFBZTtBQUFBLE1BQ2YsVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxJQUNkO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsWUFBWTtBQUFBLElBQ2Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsSUFDZDtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNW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
