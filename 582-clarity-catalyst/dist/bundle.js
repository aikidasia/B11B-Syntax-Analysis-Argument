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

  // ../tmp/pf-build-phaser-shim-hSWTGf/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-hSWTGf/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var TRACKS = {
    bgm: "assets/audio/bgm_lab_pulse.mp3",
    select: "assets/audio/sfx_select.wav",
    exact: "assets/audio/sfx_morph_exact.wav",
    good: "assets/audio/sfx_morph_good.wav",
    weak: "assets/audio/sfx_morph_weak.wav",
    gremlinSpawn: "assets/audio/sfx_gremlin_spawn.wav",
    gremlinSwat: "assets/audio/sfx_gremlin_swat.wav",
    gremlinHit: "assets/audio/sfx_gremlin_hit.wav",
    espresso: "assets/audio/sfx_espresso.wav",
    publish: "assets/audio/sfx_publish.wav",
    deadline: "assets/audio/sfx_deadline.wav",
    tick: "assets/audio/sfx_tick.wav"
  };
  var AudioController = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "clarity_catalyst_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load(TRACKS);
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
    playSfx(key, opts) {
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/data/drafts.ts
  var DRAFTS = [
    {
      id: "climate-science",
      number: 1,
      domain: "Climate Science",
      headline: "Arctic Permafrost & Atmospheric Methane",
      timeLimitSeconds: 75,
      targetClarity: 80,
      startingClarity: 20,
      gremlinIntervalSeconds: 12,
      segments: [
        { type: "text", value: "As frozen Arctic permafrost thaws, " },
        { type: "blob", blobId: "c1" },
        { type: "text", value: " " },
        { type: "blob", blobId: "c2" },
        { type: "text", value: ", " },
        { type: "blob", blobId: "c3" },
        { type: "text", value: " across the " },
        { type: "blob", blobId: "c4" },
        { type: "text", value: " and prompting climatologists to " },
        { type: "blob", blobId: "c5" },
        { type: "text", value: " satellite thermal logs." }
      ],
      blobs: {
        c1: {
          id: "c1",
          vagueText: "the stuff",
          category: "Noun Phrase",
          options: [
            {
              id: "c1-a",
              text: "atmospheric methane",
              partOfSpeech: "Domain Noun",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact greenhouse gas identified with academic precision."
            },
            {
              id: "c1-b",
              text: "trapped air",
              partOfSpeech: "General Noun",
              quality: "good",
              clarityDelta: 8,
              note: 'Clearer than "stuff", but still lacks chemical specificity.'
            },
            {
              id: "c1-c",
              text: "weird gas",
              partOfSpeech: "Casual Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Too informal for a science magazine feature."
            },
            {
              id: "c1-d",
              text: "cold mist",
              partOfSpeech: "Off-Domain",
              quality: "weak",
              clarityDelta: -4,
              note: "Inaccurate\u2014permafrost releases methane, not mist."
            }
          ]
        },
        c2: {
          id: "c2",
          vagueText: "went up really fast",
          category: "Verb Phrase",
          options: [
            {
              id: "c2-a",
              text: "climbed up",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: "Serviceable verb, though less concise than scientific diction."
            },
            {
              id: "c2-b",
              text: "surged rapidly",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Crisp, authoritative verb capturing sudden rate of increase."
            },
            {
              id: "c2-c",
              text: "jumped a lot",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: 'Vague and conversational\u2014avoid "a lot" in academic prose.'
            },
            {
              id: "c2-d",
              text: "floated away",
              partOfSpeech: "Off-Domain",
              quality: "weak",
              clarityDelta: -4,
              note: "Dilutes the measured spike in concentration."
            }
          ]
        },
        c3: {
          id: "c3",
          vagueText: "making bad things happen",
          category: "Verb Phrase",
          options: [
            {
              id: "c3-a",
              text: "causing trouble",
              partOfSpeech: "Casual Phrase",
              quality: "weak",
              clarityDelta: -4,
              note: "Too vague\u2014specify the measurable climate effect."
            },
            {
              id: "c3-b",
              text: "raising temperatures",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Accurate, though "accelerating warming" is more incisive.'
            },
            {
              id: "c3-c",
              text: "accelerating warming",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Directly states the feedback loop with precision."
            },
            {
              id: "c3-d",
              text: "messing up weather",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Slangy phrasing undermines editorial authority."
            }
          ]
        },
        c4: {
          id: "c4",
          vagueText: "big cold area",
          category: "Noun Phrase",
          options: [
            {
              id: "c4-a",
              text: "northern tundra biome",
              partOfSpeech: "Domain Noun",
              quality: "exact",
              clarityDelta: 16,
              note: "Domain-specific ecological term replaces vague geography."
            },
            {
              id: "c4-b",
              text: "frozen land",
              partOfSpeech: "General Noun",
              quality: "good",
              clarityDelta: 8,
              note: "Readable, but misses the ecological classification."
            },
            {
              id: "c4-c",
              text: "snowy spot",
              partOfSpeech: "Casual Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Far too casual for a technical climate brief."
            },
            {
              id: "c4-d",
              text: "icy backyard",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Informal metaphor clashes with scientific tone."
            }
          ]
        },
        c5: {
          id: "c5",
          vagueText: "look closely at",
          category: "Verb",
          options: [
            {
              id: "c5-a",
              text: "check out",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Conversational phrasal verb\u2014needs academic rigor."
            },
            {
              id: "c5-b",
              text: "review",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Solid choice, though "scrutinize" conveys deeper analysis.'
            },
            {
              id: "c5-c",
              text: "glance over",
              partOfSpeech: "Off-Meaning",
              quality: "weak",
              clarityDelta: -4,
              note: "Means the opposite of careful scientific inspection."
            },
            {
              id: "c5-d",
              text: "scrutinize",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Single high-precision verb replaces a 3-word filler phrase."
            }
          ]
        }
      }
    },
    {
      id: "ancient-rome",
      number: 2,
      domain: "Ancient Rome",
      headline: "Engineering the Aqueduct Network",
      timeLimitSeconds: 72,
      targetClarity: 80,
      startingClarity: 20,
      gremlinIntervalSeconds: 11,
      segments: [
        { type: "text", value: "Roman engineers " },
        { type: "blob", blobId: "r1" },
        { type: "text", value: " arched stone channels that " },
        { type: "blob", blobId: "r2" },
        { type: "text", value: " fresh spring water across " },
        { type: "blob", blobId: "r3" },
        { type: "text", value: " to serve the " },
        { type: "blob", blobId: "r4" },
        { type: "text", value: ", helping the empire " },
        { type: "blob", blobId: "r5" },
        { type: "text", value: " public sanitation." }
      ],
      blobs: {
        r1: {
          id: "r1",
          vagueText: "put together",
          category: "Verb",
          options: [
            {
              id: "r1-a",
              text: "constructed",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Precise architectural verb suited to monumental stonework."
            },
            {
              id: "r1-b",
              text: "built up",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Clear meaning, but slightly wordy compared to "constructed".'
            },
            {
              id: "r1-c",
              text: "stacked up",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Oversimplifies complex Roman masonry engineering."
            },
            {
              id: "r1-d",
              text: "whipped up",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Sounds like cooking rather than civil engineering."
            }
          ]
        },
        r2: {
          id: "r2",
          vagueText: "moved",
          category: "Verb",
          options: [
            {
              id: "r2-a",
              text: "pushed",
              partOfSpeech: "Inaccurate",
              quality: "weak",
              clarityDelta: -4,
              note: "Aqueducts relied on gravity, not mechanical pushing."
            },
            {
              id: "r2-b",
              text: "carried",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Accurate, though "conveyed" is the technical hydraulic term.'
            },
            {
              id: "r2-c",
              text: "conveyed",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact engineering verb for channeling water over distance."
            },
            {
              id: "r2-d",
              text: "dumped",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Implies careless disposal rather than controlled flow."
            }
          ]
        },
        r3: {
          id: "r3",
          vagueText: "long bumpy places",
          category: "Noun Phrase",
          options: [
            {
              id: "r3-a",
              text: "wide valleys",
              partOfSpeech: "General Noun",
              quality: "good",
              clarityDelta: 8,
              note: 'Concrete image, though "expansive valleys" carries stronger tone.'
            },
            {
              id: "r3-b",
              text: "expansive valleys",
              partOfSpeech: "Domain Noun",
              quality: "exact",
              clarityDelta: 16,
              note: "Vivid, formal geographic phrasing worthy of history prose."
            },
            {
              id: "r3-c",
              text: "big dips",
              partOfSpeech: "Casual Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Too informal for historical journalism."
            },
            {
              id: "r3-d",
              text: "far-off dirt",
              partOfSpeech: "Vague Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Imprecise and awkward in context."
            }
          ]
        },
        r4: {
          id: "r4",
          vagueText: "big group of folks",
          category: "Noun Phrase",
          options: [
            {
              id: "r4-a",
              text: "huge crowd",
              partOfSpeech: "Casual Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Implies a temporary gathering instead of city residents."
            },
            {
              id: "r4-b",
              text: "city residents",
              partOfSpeech: "General Noun",
              quality: "good",
              clarityDelta: 8,
              note: 'Respectable wording; "urban populace" elevates historical authority.'
            },
            {
              id: "r4-c",
              text: "local guys",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Far too casual and exclusionary."
            },
            {
              id: "r4-d",
              text: "urban populace",
              partOfSpeech: "Domain Noun",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact historical term for the citizens of Rome."
            }
          ]
        },
        r5: {
          id: "r5",
          vagueText: "keep up",
          category: "Verb",
          options: [
            {
              id: "r5-a",
              text: "sustain",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Concise academic verb capturing long-term civic upkeep."
            },
            {
              id: "r5-b",
              text: "maintain",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 10,
              note: 'Strong and clear, just slightly less evocative than "sustain".'
            },
            {
              id: "r5-c",
              text: "hang onto",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Conversational phrasing weakens the closing clause."
            },
            {
              id: "r5-d",
              text: "hold down",
              partOfSpeech: "Off-Meaning",
              quality: "weak",
              clarityDelta: -4,
              note: "Does not fit public health infrastructure."
            }
          ]
        }
      }
    },
    {
      id: "cellular-biology",
      number: 3,
      domain: "Cellular Biology",
      headline: "Mitochondrial Energy Conversion",
      timeLimitSeconds: 70,
      targetClarity: 85,
      startingClarity: 20,
      gremlinIntervalSeconds: 10,
      segments: [
        { type: "text", value: "Inside eukaryotic cells, mitochondria " },
        { type: "blob", blobId: "b1" },
        { type: "text", value: " nutrient molecules to " },
        { type: "blob", blobId: "b2" },
        { type: "text", value: " usable ATP fuel, while folded membranes " },
        { type: "blob", blobId: "b3" },
        { type: "text", value: " ion leakage and " },
        { type: "blob", blobId: "b4" },
        { type: "text", value: " biochemical cues that " },
        { type: "blob", blobId: "b5" },
        { type: "text", value: " tissue repair." }
      ],
      blobs: {
        b1: {
          id: "b1",
          vagueText: "break apart",
          category: "Verb",
          options: [
            {
              id: "b1-a",
              text: "smash up",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Too violent and informal for biochemical reactions."
            },
            {
              id: "b1-b",
              text: "metabolize",
              partOfSpeech: "Domain Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact cellular biology verb for chemical energy breakdown."
            },
            {
              id: "b1-c",
              text: "process",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Accurate, yet generic compared to "metabolize".'
            },
            {
              id: "b1-d",
              text: "chop down",
              partOfSpeech: "Off-Domain",
              quality: "weak",
              clarityDelta: -4,
              note: "Unscientific phrasing for molecular respiration."
            }
          ]
        },
        b2: {
          id: "b2",
          vagueText: "make",
          category: "Verb",
          options: [
            {
              id: "b2-a",
              text: "produce",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Acceptable, though "synthesize" specifies biochemical assembly.'
            },
            {
              id: "b2-b",
              text: "cook up",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Informal idiom does not belong in lab reporting."
            },
            {
              id: "b2-c",
              text: "synthesize",
              partOfSpeech: "Domain Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact biochemical verb for creating ATP molecules."
            },
            {
              id: "b2-d",
              text: "hand out",
              partOfSpeech: "Off-Meaning",
              quality: "weak",
              clarityDelta: -4,
              note: "Describes distribution rather than molecular creation."
            }
          ]
        },
        b3: {
          id: "b3",
          vagueText: "stop",
          category: "Verb",
          options: [
            {
              id: "b3-a",
              text: "inhibit",
              partOfSpeech: "Domain Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Precise biological term for restraining unwanted leakage."
            },
            {
              id: "b3-b",
              text: "block",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Clear, though "inhibit" reflects physiological regulation.'
            },
            {
              id: "b3-c",
              text: "kill off",
              partOfSpeech: "Off-Meaning",
              quality: "weak",
              clarityDelta: -4,
              note: "Ions are not living organisms that can be killed."
            },
            {
              id: "b3-d",
              text: "shut up",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Slangy and inaccurate in a biology context."
            }
          ]
        },
        b4: {
          id: "b4",
          vagueText: "send out",
          category: "Verb",
          options: [
            {
              id: "b4-a",
              text: "toss out",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Suggests discarding waste rather than signaling."
            },
            {
              id: "b4-b",
              text: "release",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Good biological verb; "transmit" emphasizes signal delivery.'
            },
            {
              id: "b4-c",
              text: "yell out",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Anthropomorphic slang breaks academic voice."
            },
            {
              id: "b4-d",
              text: "transmit",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Crisp technical verb for cellular signal propagation."
            }
          ]
        },
        b5: {
          id: "b5",
          vagueText: "help",
          category: "Verb",
          options: [
            {
              id: "b5-a",
              text: "assist",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Polite and clear, though "facilitate" is more scientific.'
            },
            {
              id: "b5-b",
              text: "facilitate",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "High-authority verb for enabling a biological process."
            },
            {
              id: "b5-c",
              text: "pitch in on",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Casual idiom clashes with cellular terminology."
            },
            {
              id: "b5-d",
              text: "cheer on",
              partOfSpeech: "Off-Domain",
              quality: "weak",
              clarityDelta: -4,
              note: "Playful metaphor rather than objective science."
            }
          ]
        }
      }
    },
    {
      id: "space-exploration",
      number: 4,
      domain: "Space Exploration",
      headline: "Orbital Telemetry & Deep-Space Probes",
      timeLimitSeconds: 68,
      targetClarity: 85,
      startingClarity: 20,
      gremlinIntervalSeconds: 9.5,
      segments: [
        { type: "text", value: "As the deep-space probe " },
        { type: "blob", blobId: "s1" },
        { type: "text", value: " the ringed gas giant, braking thrusters " },
        { type: "blob", blobId: "s2" },
        { type: "text", value: " the craft so onboard sensors could " },
        { type: "blob", blobId: "s3" },
        { type: "text", value: " cyclone bands and " },
        { type: "blob", blobId: "s4" },
        { type: "text", value: " " },
        { type: "blob", blobId: "s5" },
        { type: "text", value: " to mission control." }
      ],
      blobs: {
        s1: {
          id: "s1",
          vagueText: "got close to",
          category: "Verb",
          options: [
            {
              id: "s1-a",
              text: "approached",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Clean aerospace verb replacing a 3-word filler phrase."
            },
            {
              id: "s1-b",
              text: "neared",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 10,
              note: 'Concise, though "approached" is standard mission diction.'
            },
            {
              id: "s1-c",
              text: "bumped near",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Implies a collision hazard rather than planned trajectory."
            },
            {
              id: "s1-d",
              text: "hung around",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Too informal for orbital mechanics reporting."
            }
          ]
        },
        s2: {
          id: "s2",
          vagueText: "slowed down",
          category: "Verb",
          options: [
            {
              id: "s2-a",
              text: "chilled out",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Slangy phrase has no place in aerospace telemetry."
            },
            {
              id: "s2-b",
              text: "braked",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Repeats "braking" from the subject; "decelerated" reads cleaner.'
            },
            {
              id: "s2-c",
              text: "decelerated",
              partOfSpeech: "Domain Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact physics verb for reducing orbital velocity."
            },
            {
              id: "s2-d",
              text: "dragged back",
              partOfSpeech: "Inaccurate",
              quality: "weak",
              clarityDelta: -4,
              note: "Suggests atmospheric drag rather than thruster burn."
            }
          ]
        },
        s3: {
          id: "s3",
          vagueText: "take pictures of",
          category: "Verb",
          options: [
            {
              id: "s3-a",
              text: "snap pics of",
              partOfSpeech: "Casual Phrase",
              quality: "weak",
              clarityDelta: -4,
              note: "Sounds like a vacation photo instead of planetary imaging."
            },
            {
              id: "s3-b",
              text: "record",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Solid choice; "capture" pairs more sharply with imaging sensors.'
            },
            {
              id: "s3-c",
              text: "capture",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Concise imaging verb with crisp editorial cadence."
            },
            {
              id: "s3-d",
              text: "stare at",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Informal and imprecise for instrument imaging."
            }
          ]
        },
        s4: {
          id: "s4",
          vagueText: "send back",
          category: "Verb",
          options: [
            {
              id: "s4-a",
              text: "mail back",
              partOfSpeech: "Off-Domain",
              quality: "weak",
              clarityDelta: -4,
              note: "Deep-space probes transmit radio waves, not mail."
            },
            {
              id: "s4-b",
              text: "relay",
              partOfSpeech: "Domain Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact communications verb for deep-space antenna links."
            },
            {
              id: "s4-c",
              text: "beam home",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Evocative, though slightly less formal than "relay".'
            },
            {
              id: "s4-d",
              text: "text over",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Informal everyday slang clashes with aerospace tone."
            }
          ]
        },
        s5: {
          id: "s5",
          vagueText: "important info",
          category: "Noun Phrase",
          options: [
            {
              id: "s5-a",
              text: "useful facts",
              partOfSpeech: "General Noun",
              quality: "good",
              clarityDelta: 8,
              note: "Understandable, but misses the instrument-grade dataset."
            },
            {
              id: "s5-b",
              text: "cool details",
              partOfSpeech: "Casual Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Too casual for a technical aerospace report."
            },
            {
              id: "s5-c",
              text: "big clues",
              partOfSpeech: "Vague Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Sounds like a mystery novel rather than telemetry."
            },
            {
              id: "s5-d",
              text: "spectroscopic data",
              partOfSpeech: "Domain Noun",
              quality: "exact",
              clarityDelta: 16,
              note: "Domain-exact scientific noun for atmospheric light readings."
            }
          ]
        }
      }
    },
    {
      id: "industrial-revolution",
      number: 5,
      domain: "Industrial History",
      headline: "Steam Power & Urban Transformation",
      timeLimitSeconds: 65,
      targetClarity: 85,
      startingClarity: 20,
      gremlinIntervalSeconds: 9,
      segments: [
        { type: "text", value: "Coal-fired steam engines " },
        { type: "blob", blobId: "i1" },
        { type: "text", value: " cottage workshops into mechanized mills, which " },
        { type: "blob", blobId: "i2" },
        { type: "text", value: " rural families toward " },
        { type: "blob", blobId: "i3" },
        { type: "text", value: " and " },
        { type: "blob", blobId: "i4" },
        { type: "text", value: " sweeping " },
        { type: "blob", blobId: "i5" },
        { type: "text", value: " across nineteenth-century Britain." }
      ],
      blobs: {
        i1: {
          id: "i1",
          vagueText: "changed",
          category: "Verb",
          options: [
            {
              id: "i1-a",
              text: "transformed",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Captures fundamental structural change with historical weight."
            },
            {
              id: "i1-b",
              text: "altered",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: "Accurate, though it understates the scale of industrialization."
            },
            {
              id: "i1-c",
              text: "switched up",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Too casual for a historical feature."
            },
            {
              id: "i1-d",
              text: "messed with",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Vague slang obscures the economic shift."
            }
          ]
        },
        i2: {
          id: "i2",
          vagueText: "pushed",
          category: "Verb",
          options: [
            {
              id: "i2-a",
              text: "shoved",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Implies physical jostling instead of economic migration."
            },
            {
              id: "i2-b",
              text: "drew",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: 'Clear and readable; "impelled" highlights economic urgency.'
            },
            {
              id: "i2-c",
              text: "impelled",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "High-precision historical verb for driving social migration."
            },
            {
              id: "i2-d",
              text: "dragged",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Overly informal for objective historical analysis."
            }
          ]
        },
        i3: {
          id: "i3",
          vagueText: "crowded spots",
          category: "Noun Phrase",
          options: [
            {
              id: "i3-a",
              text: "dense urban centers",
              partOfSpeech: "Domain Noun",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact demographic term for rapidly industrializing cities."
            },
            {
              id: "i3-b",
              text: "busy towns",
              partOfSpeech: "General Noun",
              quality: "good",
              clarityDelta: 8,
              note: "Readable, though less precise about population density."
            },
            {
              id: "i3-c",
              text: "packed hangouts",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Anachronistic slang clashes with nineteenth-century history."
            },
            {
              id: "i3-d",
              text: "tight corners",
              partOfSpeech: "Vague Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Ambiguous idiom obscures urban migration."
            }
          ]
        },
        i4: {
          id: "i4",
          vagueText: "kicked off",
          category: "Verb",
          options: [
            {
              id: "i4-a",
              text: "started up",
              partOfSpeech: "General Verb",
              quality: "good",
              clarityDelta: 8,
              note: "Clear, though a single vivid verb carries more authority."
            },
            {
              id: "i4-b",
              text: "ignited",
              partOfSpeech: "Exact Verb",
              quality: "exact",
              clarityDelta: 16,
              note: "Forceful academic verb capturing rapid political momentum."
            },
            {
              id: "i4-c",
              text: "got going",
              partOfSpeech: "Casual Verb",
              quality: "weak",
              clarityDelta: -4,
              note: "Wordy and informal filler phrase."
            },
            {
              id: "i4-d",
              text: "tossed around",
              partOfSpeech: "Off-Meaning",
              quality: "weak",
              clarityDelta: -4,
              note: "Implies casual debate rather than enacted reforms."
            }
          ]
        },
        i5: {
          id: "i5",
          vagueText: "new rules",
          category: "Noun Phrase",
          options: [
            {
              id: "i5-a",
              text: "strict guidelines",
              partOfSpeech: "General Noun",
              quality: "good",
              clarityDelta: 8,
              note: 'Clear, though "legislative reforms" specifies parliamentary law.'
            },
            {
              id: "i5-b",
              text: "paper orders",
              partOfSpeech: "Vague Noun",
              quality: "weak",
              clarityDelta: -4,
              note: "Imprecise phrasing weakens the historical conclusion."
            },
            {
              id: "i5-c",
              text: "bossy limits",
              partOfSpeech: "Colloquial",
              quality: "weak",
              clarityDelta: -4,
              note: "Biased, informal tone fails editorial standards."
            },
            {
              id: "i5-d",
              text: "legislative reforms",
              partOfSpeech: "Domain Noun",
              quality: "exact",
              clarityDelta: 16,
              note: "Exact civic-history terminology for labor laws."
            }
          ]
        }
      }
    }
  ];

  // src/game/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    callbacks;
    bgImage = null;
    leftGlow = null;
    rightGlow = null;
    motes = [];
    elapsed = 0;
    clarityRatio = 0.2;
    espressoActive = false;
    constructor(callbacks) {
      super({ key: "LabScene" });
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("lab_bench", "assets/backgrounds/lab_bench.png");
      this.load.image("scalpel_badge", "assets/sprites/scalpel_badge.png");
      this.load.image("espresso_cup", "assets/sprites/espresso_cup.png");
      this.load.image("typo_gremlin", "assets/sprites/typo_gremlin.png");
    }
    create() {
      this.motes = [];
      this.elapsed = 0;
      if (!this.textures.exists("spark_dot")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 1);
        g.fillCircle(8, 8, 7);
        g.generateTexture("spark_dot", 16, 16);
        g.destroy();
      }
      if (!this.textures.exists("soft_radial_glow")) {
        const canvasTex = this.textures.createCanvas("soft_radial_glow", 256, 256);
        if (canvasTex) {
          const ctx = canvasTex.getContext();
          const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
          grad.addColorStop(0, "rgba(255,255,255,0.65)");
          grad.addColorStop(0.45, "rgba(255,255,255,0.22)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 256, 256);
          canvasTex.refresh();
        }
      }
      this.bgImage = this.add.image(0, 0, "lab_bench").setOrigin(0.5, 0.5).setDepth(0);
      this.leftGlow = this.add.image(0, 0, "soft_radial_glow").setTint(3729663).setAlpha(0.24).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(1);
      this.rightGlow = this.add.image(0, 0, "soft_radial_glow").setTint(16758861).setAlpha(0.24).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(1);
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      for (let i = 0; i < 24; i++) {
        const isCyan = i % 3 !== 0;
        const arc = this.add.circle(
          import_phaser.default.Math.Between(0, w),
          import_phaser.default.Math.Between(0, h),
          import_phaser.default.Math.FloatBetween(1.4, 3.2),
          isCyan ? 3729663 : 16758861,
          import_phaser.default.Math.FloatBetween(0.18, 0.55)
        ).setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(2);
        this.motes.push({
          sprite: arc,
          vx: import_phaser.default.Math.FloatBetween(-10, 10),
          vy: import_phaser.default.Math.FloatBetween(-18, -6),
          baseAlpha: arc.alpha,
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.layout(this.scale.width, this.scale.height);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.callbacks.onReady();
    }
    handleResize(gameSize) {
      this.layout(gameSize.width, gameSize.height);
    }
    layout(width, height) {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      if (this.bgImage) {
        const tex = this.bgImage.texture.getSourceImage();
        const imgW = tex?.width || 2048;
        const imgH = tex?.height || 1024;
        const scale = Math.max(w / imgW, h / imgH);
        this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(scale);
      }
      const glowSize = Math.min(w, h) * 0.65;
      if (this.leftGlow) {
        this.leftGlow.setPosition(w * 0.06, h * 0.52).setDisplaySize(glowSize, glowSize);
      }
      if (this.rightGlow) {
        this.rightGlow.setPosition(w * 0.94, h * 0.52).setDisplaySize(glowSize, glowSize);
      }
    }
    setLabMood(clarityRatio, espressoActive) {
      this.clarityRatio = import_phaser.default.Math.Clamp(clarityRatio, 0, 1);
      this.espressoActive = espressoActive;
    }
    emitBurst(normX, normY, color, count = 18) {
      if (!this.scene.isActive()) return;
      const x = import_phaser.default.Math.Clamp(normX, 0.05, 0.95) * this.scale.width;
      const y = import_phaser.default.Math.Clamp(normY, 0.05, 0.95) * this.scale.height;
      const emitter = this.add.particles(x, y, "spark_dot", {
        speed: { min: 70, max: 230 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.75, end: 0 },
        alpha: { start: 0.95, end: 0 },
        tint: color,
        lifespan: { min: 320, max: 620 },
        blendMode: "ADD",
        emitting: false
      });
      emitter.setDepth(10);
      emitter.explode(count);
      this.time.delayedCall(750, () => emitter.destroy());
    }
    pulseCamera(intensity = 4e-3, duration = 120) {
      if (!this.scene.isActive() || !this.cameras?.main) return;
      this.cameras.main.shake(duration, intensity);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.elapsed += dt;
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * (this.espressoActive ? 5 : 2.2));
      if (this.leftGlow) {
        this.leftGlow.setAlpha(0.18 + this.clarityRatio * 0.22 + pulse * 0.08);
        this.leftGlow.setTint(this.espressoActive ? 16758861 : 3729663);
      }
      if (this.rightGlow) {
        this.rightGlow.setAlpha(0.18 + this.clarityRatio * 0.2 + (1 - pulse) * 0.08);
        this.rightGlow.setTint(this.clarityRatio >= 0.8 ? 3470760 : 16758861);
      }
      for (const m of this.motes) {
        m.sprite.x += m.vx * dt;
        m.sprite.y += m.vy * dt;
        m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 2.5 + m.phase));
        if (m.sprite.y < -10) {
          m.sprite.y = h + 10;
          m.sprite.x = import_phaser.default.Math.Between(0, w);
        }
        if (m.sprite.x < -10) m.sprite.x = w + 10;
        if (m.sprite.x > w + 10) m.sprite.x = -10;
      }
      this.callbacks.onStep(dt);
    }
  };

  // src/storage.ts
  var SAVE_KEY = "clarity_catalyst_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    highestDraftIndex: 0,
    draftGrades: {}
  };
  async function loadProgress() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") {
        return { ...DEFAULT_SAVE, draftGrades: {} };
      }
      return {
        schemaVersion: 1,
        highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
        highestDraftIndex: Number.isFinite(raw.highestDraftIndex) ? Math.max(0, Number(raw.highestDraftIndex)) : 0,
        draftGrades: raw.draftGrades && typeof raw.draftGrades === "object" ? { ...raw.draftGrades } : {}
      };
    } catch {
      return { ...DEFAULT_SAVE, draftGrades: {} };
    }
  }
  async function saveProgress(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }

  // src/ui/EditorialUI.ts
  var EditorialUI = class {
    overlayEl;
    gremlinLayerEl;
    actions;
    gremlinButtons = /* @__PURE__ */ new Map();
    lastScreen = "";
    constructor(overlayEl, gremlinLayerEl, actions) {
      this.overlayEl = overlayEl;
      this.gremlinLayerEl = gremlinLayerEl;
      this.actions = actions;
    }
    formatMidnightClock(timeRemaining) {
      const secsLeft = Math.max(0, Math.ceil(timeRemaining));
      if (secsLeft <= 0) return "12:00:00 AM";
      const totalSecsBeforeMidnight = 12 * 3600 - secsLeft;
      const hours = Math.floor(totalSecsBeforeMidnight / 3600);
      const mins = Math.floor(totalSecsBeforeMidnight % 3600 / 60);
      const secs = totalSecsBeforeMidnight % 60;
      const pad = (n) => String(n).padStart(2, "0");
      return `${hours}:${pad(mins)}:${pad(secs)} PM`;
    }
    render(ctx) {
      const { state } = ctx;
      this.lastScreen = state.screen;
      if (state.screen === "title") {
        this.clearGremlins();
        this.renderTitle(ctx);
        return;
      }
      this.renderPlayingHud(ctx);
      if (state.screen === "published") {
        this.clearGremlins();
        this.renderPublishedModal(ctx, false);
      } else if (state.screen === "victory") {
        this.clearGremlins();
        this.renderPublishedModal(ctx, true);
      } else if (state.screen === "gameover") {
        this.clearGremlins();
        this.renderMissedDeadlineModal(ctx);
      }
    }
    renderTitle(ctx) {
      const { saveData } = ctx;
      const publishedCount = Object.keys(saveData.draftGrades).length;
      this.overlayEl.innerHTML = `
      <div class="title-screen">
        <div class="title-card">
          <img class="title-emblem" src="assets/sprites/scalpel_badge.png" alt="Clarity Catalyst emblem" />
          <div class="title-kicker">Editorial Precision Lab \xB7 Midnight Press</div>
          <h1 class="title-heading">CLARITY CATALYST</h1>
          <p class="title-premise">
            Upgrade vague science &amp; history drafts into crisp academic precision before the midnight deadline\u2014and swat away typo gremlins.
          </p>
          <div class="title-meta">
            <span class="title-pill">5 Editorial Drafts</span>
            <span class="title-pill">Best Score: ${saveData.highScore}</span>
            ${publishedCount > 0 ? `<span class="title-pill">Published: ${publishedCount}/5</span>` : ""}
          </div>
          <button id="start-btn" class="primary-btn" type="button">Start Editing</button>
        </div>
      </div>
    `;
      const startBtn = this.overlayEl.querySelector("#start-btn");
      startBtn?.addEventListener("click", () => this.actions.onStartGame());
    }
    renderPlayingHud(ctx) {
      const { state, draft, choices, feedbackText, feedbackTone, lastMorphedBlobId } = ctx;
      const clarityPct = Math.round(state.clarity);
      const isPubReady = clarityPct >= state.targetClarity;
      const clockClass = state.espressoActiveRemaining > 0 ? "slowed" : state.timeRemaining <= 10 ? "danger" : state.timeRemaining <= 20 ? "warn" : "";
      const selectedBlob = state.selectedBlobId ? draft.blobs[state.selectedBlobId] : null;
      const selectedChoice = state.selectedBlobId ? choices[state.selectedBlobId] : void 0;
      const proseHtml = draft.segments.map((seg) => {
        if (seg.type === "text") {
          return this.escapeHtml(seg.value);
        }
        const blob = draft.blobs[seg.blobId];
        const choice = choices[seg.blobId];
        const isSelected = state.selectedBlobId === seg.blobId;
        const statusClass = choice ? choice.quality : "vague";
        const morphClass = lastMorphedBlobId === seg.blobId ? "morphing" : "";
        const displayText = choice ? choice.text : blob.vagueText;
        return `<button type="button" class="word-blob ${statusClass} ${isSelected ? "selected" : ""} ${morphClass}" data-blob-id="${blob.id}">${this.escapeHtml(displayText)}</button>`;
      }).join("");
      const optionsHtml = selectedBlob ? selectedBlob.options.map((opt, idx) => {
        const isChosen = selectedChoice?.optionId === opt.id;
        const showBeacon = state.espressoActiveRemaining > 0 && opt.quality === "exact";
        return `
              <button
                type="button"
                class="option-card ${isChosen ? "chosen" : ""} ${showBeacon ? "espresso-hint" : ""}"
                data-option-id="${opt.id}"
                data-blob-id="${selectedBlob.id}"
              >
                <span class="option-word">${this.escapeHtml(opt.text)}</span>
                <span class="option-sub">
                  <span>${this.escapeHtml(selectedBlob.category)}</span>
                  ${showBeacon ? `<span class="option-beacon">\u2605 EXACT</span>` : `<span class="option-key">${idx + 1}</span>`}
                </span>
              </button>
            `;
      }).join("") : "";
      const espressoLabel = state.espressoActiveRemaining > 0 ? `${Math.ceil(state.espressoActiveRemaining)}s SLOW` : `${state.espressoCharges}/2 READY`;
      this.overlayEl.innerHTML = `
      <div class="espresso-vignette ${state.espressoActiveRemaining > 0 ? "active" : ""}"></div>

      <header class="hud-bar interactive">
        <div class="hud-left">
          <div class="draft-badge">
            <span class="draft-num">DRAFT ${state.draftIndex + 1}/${state.draftTotal}</span>
            <span class="draft-domain">${this.escapeHtml(draft.domain)}</span>
          </div>
          <div class="score-pill">
            <span>PTS ${state.score}</span>
            <span class="streak-chip ${state.streak >= 3 ? "hot" : ""}">x${Math.max(1, state.streak)}</span>
          </div>
        </div>

        <div class="clarity-meter-wrap">
          <div class="clarity-header">
            <span class="clarity-label">CLARITY &amp; AUTHORITY</span>
            <span class="clarity-readout ${isPubReady ? "ready" : ""}">${clarityPct}% / ${state.targetClarity}% PUB</span>
          </div>
          <div class="clarity-track" role="progressbar" aria-valuenow="${clarityPct}" aria-valuemin="0" aria-valuemax="100">
            <div class="clarity-fill" style="width: ${Math.min(100, Math.max(0, clarityPct))}%"></div>
            <div class="clarity-target-pin" style="left: ${state.targetClarity}%"></div>
          </div>
        </div>

        <div class="hud-right">
          <div class="clock-box ${clockClass}">
            <span class="clock-label">DEADLINE 12:00 AM</span>
            <span class="clock-time">${this.formatMidnightClock(state.timeRemaining)}</span>
          </div>
          <button
            id="espresso-btn"
            type="button"
            class="espresso-btn ${state.espressoActiveRemaining > 0 ? "active" : ""}"
            ${state.espressoCharges <= 0 && state.espressoActiveRemaining <= 0 ? "disabled" : ""}
            title="Espresso Boost: Slows deadline & highlights best match (E)"
          >
            <img src="assets/sprites/espresso_cup.png" alt="Espresso Boost" />
            <span class="espresso-info">
              <span>ESPRESSO</span>
              <span class="espresso-sub">${espressoLabel}</span>
            </span>
          </button>
          <button id="mute-btn" type="button" class="icon-btn" aria-label="Toggle audio">
            ${state.muted ? "\u{1F507}" : "\u{1F50A}"}
          </button>
        </div>
      </header>

      <main class="stage-center">
        <section class="manuscript-panel interactive" aria-label="Editorial Draft">
          <div class="manuscript-header">
            <div class="manuscript-title-group">
              <span class="manuscript-kicker">FEATURE DRAFT \xB7 ${this.escapeHtml(draft.domain.toUpperCase())}</span>
              <h2 class="manuscript-headline">${this.escapeHtml(draft.headline)}</h2>
            </div>
            ${isPubReady ? `<button id="publish-now-btn" type="button" class="publish-now-btn">Send to Press \u2713</button>` : `<span class="manuscript-progress-chip">Refined ${state.replacedCount}/${state.totalBlobs}</span>`}
          </div>
          <p class="manuscript-prose">${proseHtml}</p>
        </section>

        <div class="feedback-toast ${feedbackTone}" role="status" aria-live="polite">
          ${this.escapeHtml(feedbackText)}
        </div>
      </main>

      <section class="precision-tray interactive" aria-label="Precision Word Tray">
        <div class="tray-header">
          <span class="tray-target">
            ${selectedBlob ? `PRECISION SCALPEL \xB7 REPLACING <strong>"${this.escapeHtml(selectedBlob.vagueText)}"</strong> (${this.escapeHtml(selectedBlob.category)})` : "Tap any highlighted phrase above to refine its precision"}
          </span>
          <span class="tray-hint">${state.espressoActiveRemaining > 0 ? "ESPRESSO ACTIVE \xB7 0.35\xD7 CLOCK" : "Swat gremlins \xB7 Reach Publication Range"}</span>
        </div>
        <div class="tray-options">${optionsHtml}</div>
      </section>
    `;
      this.overlayEl.querySelectorAll(".word-blob").forEach((btn) => {
        btn.addEventListener("click", () => {
          const blobId = btn.dataset.blobId;
          if (blobId) this.actions.onSelectBlob(blobId);
        });
      });
      this.overlayEl.querySelectorAll(".option-card").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          const blobId = btn.dataset.blobId;
          const optionId = btn.dataset.optionId;
          if (blobId && optionId) {
            this.actions.onChooseOption(blobId, optionId, ev.clientX, ev.clientY);
          }
        });
      });
      this.overlayEl.querySelector("#espresso-btn")?.addEventListener("click", () => {
        this.actions.onActivateEspresso();
      });
      this.overlayEl.querySelector("#mute-btn")?.addEventListener("click", () => {
        this.actions.onToggleMute();
      });
      this.overlayEl.querySelector("#publish-now-btn")?.addEventListener("click", () => {
        this.actions.onPublishNow();
      });
    }
    renderPublishedModal(ctx, isFinalVictory) {
      const { state, draft, choices, lastGrade, lastTimeBonus } = ctx;
      const finalText = draft.segments.map((seg) => {
        if (seg.type === "text") return seg.value;
        const choice = choices[seg.blobId];
        return choice ? choice.text : draft.blobs[seg.blobId].vagueText;
      }).join("");
      const modal = document.createElement("div");
      modal.className = "modal-backdrop";
      modal.innerHTML = `
      <div class="modal-card published">
        <div class="modal-top">
          <span class="modal-stamp published">${isFinalVictory ? "SPECIAL EDITION COMPLETE" : "PUBLISHED ON TIME"}</span>
          <span class="grade-badge">${this.escapeHtml(lastGrade)}</span>
        </div>
        <h2 class="modal-title">${isFinalVictory ? "All 5 Issues Sent to Press!" : `${this.escapeHtml(draft.domain)} Published!`}</h2>
        <div class="modal-stats">
          <div class="stat-tile">
            <div class="stat-tile-label">CLARITY</div>
            <div class="stat-tile-val">${Math.round(state.clarity)}%</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">TIME BONUS</div>
            <div class="stat-tile-val">+${lastTimeBonus}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">TOTAL SCORE</div>
            <div class="stat-tile-val">${state.score}</div>
          </div>
        </div>
        <div class="modal-excerpt">"${this.escapeHtml(finalText)}"</div>
        <div class="modal-actions">
          ${isFinalVictory ? `<button id="play-again-btn" type="button" class="primary-btn">Edit New Issue</button>` : `<button id="next-draft-btn" type="button" class="primary-btn">Next Draft \u2192</button>`}
        </div>
      </div>
    `;
      this.overlayEl.appendChild(modal);
      modal.querySelector("#next-draft-btn")?.addEventListener("click", () => this.actions.onNextDraft());
      modal.querySelector("#play-again-btn")?.addEventListener("click", () => this.actions.onPlayAgain());
    }
    renderMissedDeadlineModal(ctx) {
      const { state, draft } = ctx;
      const modal = document.createElement("div");
      modal.className = "modal-backdrop";
      modal.innerHTML = `
      <div class="modal-card missed">
        <div class="modal-top">
          <span class="modal-stamp missed">12:00:00 AM \xB7 PRESS STOPPED</span>
        </div>
        <h2 class="modal-title">Missed Midnight Deadline</h2>
        <div class="modal-stats">
          <div class="stat-tile">
            <div class="stat-tile-label">FINAL CLARITY</div>
            <div class="stat-tile-val">${Math.round(state.clarity)}%</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">TARGET</div>
            <div class="stat-tile-val">${state.targetClarity}%</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">SWATTED</div>
            <div class="stat-tile-val">${state.swattedGremlins}</div>
          </div>
        </div>
        <p class="title-premise">
          Draft ${state.draftIndex + 1} (${this.escapeHtml(draft.domain)}) needed ${Math.max(0, state.targetClarity - Math.round(state.clarity))}% more Clarity to clear publication range. Use Espresso Boost to slow the clock!
        </p>
        <div class="modal-actions">
          <button id="retry-draft-btn" type="button" class="primary-btn">Retry Draft</button>
        </div>
      </div>
    `;
      this.overlayEl.appendChild(modal);
      modal.querySelector("#retry-draft-btn")?.addEventListener("click", () => this.actions.onRetryDraft());
    }
    syncGremlins(gremlins) {
      if (this.lastScreen !== "playing") {
        this.clearGremlins();
        return;
      }
      const activeIds = new Set(gremlins.map((g) => g.id));
      for (const [id, btn] of this.gremlinButtons.entries()) {
        if (!activeIds.has(id)) {
          btn.remove();
          this.gremlinButtons.delete(id);
        }
      }
      for (const g of gremlins) {
        let btn = this.gremlinButtons.get(g.id);
        if (!btn) {
          btn = document.createElement("button");
          btn.type = "button";
          btn.className = "gremlin-btn";
          btn.setAttribute("aria-label", "Swat Typo Gremlin");
          btn.innerHTML = `
          <span class="gremlin-sprite-wrap"><img src="assets/sprites/typo_gremlin.png" alt="Typo Gremlin" /></span>
          <span class="gremlin-tag">SWAT!</span>
        `;
          btn.addEventListener("pointerdown", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            this.actions.onSwatGremlin(g.id, ev.clientX, ev.clientY);
          });
          this.gremlinLayerEl.appendChild(btn);
          this.gremlinButtons.set(g.id, btn);
        }
        btn.style.left = `${(g.x * 100).toFixed(2)}%`;
        btn.style.top = `${(g.y * 100).toFixed(2)}%`;
        const wrap = btn.querySelector(".gremlin-sprite-wrap");
        if (wrap) {
          wrap.style.transform = g.facingLeft ? "scaleX(-1)" : "scaleX(1)";
        }
      }
    }
    spawnFloatingLabel(normX, normY, text, isHit = false) {
      const el = document.createElement("div");
      el.className = `gremlin-pop-label ${isHit ? "hit" : ""}`;
      el.textContent = text;
      el.style.left = `${(normX * 100).toFixed(1)}%`;
      el.style.top = `${(normY * 100).toFixed(1)}%`;
      this.gremlinLayerEl.appendChild(el);
      window.setTimeout(() => el.remove(), 880);
    }
    clearGremlins() {
      for (const btn of this.gremlinButtons.values()) {
        btn.remove();
      }
      this.gremlinButtons.clear();
    }
    updateClockAndMeterFast(state) {
      if (this.lastScreen !== "playing") return;
      const clockTimeEl = this.overlayEl.querySelector(".clock-time");
      if (clockTimeEl) {
        clockTimeEl.textContent = this.formatMidnightClock(state.timeRemaining);
      }
      const clockBox = this.overlayEl.querySelector(".clock-box");
      if (clockBox) {
        clockBox.classList.toggle("slowed", state.espressoActiveRemaining > 0);
        clockBox.classList.toggle("danger", state.espressoActiveRemaining <= 0 && state.timeRemaining <= 10);
        clockBox.classList.toggle(
          "warn",
          state.espressoActiveRemaining <= 0 && state.timeRemaining > 10 && state.timeRemaining <= 20
        );
      }
      const espressoSub = this.overlayEl.querySelector(".espresso-sub");
      if (espressoSub) {
        espressoSub.textContent = state.espressoActiveRemaining > 0 ? `${Math.ceil(state.espressoActiveRemaining)}s SLOW` : `${state.espressoCharges}/2 READY`;
      }
    }
    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
  };

  // src/main.ts
  var ClarityCatalystApp = class {
    audio = new AudioController();
    scene;
    phaserGame;
    ui;
    saveData = {
      schemaVersion: 1,
      highScore: 0,
      highestDraftIndex: 0,
      draftGrades: {}
    };
    screen = "title";
    paused = false;
    draftIndex = 0;
    score = 0;
    clarity = 20;
    timeRemaining = 75;
    streak = 0;
    bestStreak = 0;
    espressoCharges = 1;
    espressoActiveRemaining = 0;
    espressoChargeCounter = 0;
    swattedGremlins = 0;
    selectedBlobId = null;
    choices = {};
    gremlins = [];
    gremlinSpawnTimer = 8;
    gremlinSeq = 0;
    lastTickSecond = -1;
    feedbackText = "Tap a glowing phrase and pick the sharpest domain-specific diction.";
    feedbackTone = "neutral";
    lastGrade = "A";
    lastTimeBonus = 0;
    lastMorphedBlobId = null;
    async boot() {
      const overlayEl = document.getElementById("ui-overlay");
      const gremlinLayerEl = document.getElementById("gremlin-layer");
      const phaserContainer = document.getElementById("phaser-container");
      if (!overlayEl || !gremlinLayerEl || !phaserContainer) {
        throw new Error("Missing root containers in index.html");
      }
      this.saveData = await loadProgress();
      void this.audio.preload();
      this.ui = new EditorialUI(overlayEl, gremlinLayerEl, {
        onStartGame: () => this.startNewRun(),
        onSelectBlob: (blobId) => this.selectBlob(blobId),
        onChooseOption: (blobId, optionId, cx, cy) => this.chooseOption(blobId, optionId, cx, cy),
        onActivateEspresso: () => this.activateEspresso(),
        onPublishNow: () => this.publishDraft(),
        onNextDraft: () => this.advanceDraft(),
        onRetryDraft: () => this.startDraft(this.draftIndex),
        onPlayAgain: () => this.startNewRun(),
        onToggleMute: () => this.toggleMute(),
        onSwatGremlin: (id, cx, cy) => this.swatGremlin(id, cx, cy)
      });
      this.scene = new LabScene({
        onStep: (dt) => this.step(dt),
        onReady: () => {
          this.renderUI();
        }
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: phaserContainer,
        width: window.innerWidth || 1280,
        height: window.innerHeight || 720,
        backgroundColor: "#070d16",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      window.addEventListener("keydown", (ev) => this.handleKeyDown(ev));
      const canvas = this.phaserGame.canvas;
      canvas?.addEventListener("webglcontextlost", (e) => e.preventDefault());
      this.registerWindowHandle();
      this.renderUI();
    }
    get currentDraft() {
      return DRAFTS[Math.min(this.draftIndex, DRAFTS.length - 1)];
    }
    registerWindowHandle() {
      const app = this;
      window.game = {
        get state() {
          return app.buildPublicState();
        },
        sim(seconds) {
          const total = Math.max(0, Number(seconds) || 0);
          const fixedDt = 1 / 60;
          let remaining = total;
          while (remaining > 0) {
            const dt = Math.min(fixedDt, remaining);
            app.step(dt);
            remaining -= dt;
          }
          app.ui.updateClockAndMeterFast(app.buildPublicState());
          app.ui.syncGremlins(app.gremlins);
        },
        pause() {
          app.paused = true;
        },
        resume() {
          app.paused = false;
        },
        startDraft(index = 0) {
          app.startDraft(Math.max(0, Math.min(DRAFTS.length - 1, index)));
        },
        spawnGremlinNow() {
          if (app.screen === "playing") {
            app.spawnGremlin();
            app.ui.syncGremlins(app.gremlins);
          }
        }
      };
    }
    buildPublicState() {
      const draft = this.currentDraft;
      const totalBlobs = Object.keys(draft.blobs).length;
      return {
        screen: this.screen,
        score: this.score,
        lives: this.screen === "gameover" ? 0 : 1,
        draftIndex: this.draftIndex,
        draftTotal: DRAFTS.length,
        draftDomain: draft.domain,
        clarity: Math.round(this.clarity),
        targetClarity: draft.targetClarity,
        timeRemaining: Number(this.timeRemaining.toFixed(2)),
        streak: this.streak,
        bestStreak: this.bestStreak,
        espressoCharges: this.espressoCharges,
        espressoActiveRemaining: Number(this.espressoActiveRemaining.toFixed(2)),
        activeGremlins: this.gremlins.length,
        swattedGremlins: this.swattedGremlins,
        selectedBlobId: this.selectedBlobId,
        replacedCount: Object.keys(this.choices).length,
        totalBlobs,
        muted: this.audio.isMuted(),
        player: {
          clarity: Math.round(this.clarity),
          streak: this.streak,
          espressoCharges: this.espressoCharges
        }
      };
    }
    startNewRun() {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("select");
      this.score = 0;
      this.bestStreak = 0;
      this.swattedGremlins = 0;
      this.startDraft(0);
    }
    startDraft(index) {
      this.audio.unlockAndStartBgm();
      this.draftIndex = index;
      const draft = this.currentDraft;
      this.screen = "playing";
      this.paused = false;
      this.clarity = draft.startingClarity;
      this.timeRemaining = draft.timeLimitSeconds;
      this.streak = 0;
      this.espressoCharges = Math.max(1, this.espressoCharges);
      this.espressoActiveRemaining = 0;
      this.espressoChargeCounter = 0;
      this.choices = {};
      this.gremlins = [];
      this.gremlinSpawnTimer = Math.max(6, draft.gremlinIntervalSeconds * 0.75);
      this.lastTickSecond = -1;
      this.lastMorphedBlobId = null;
      const blobIds = Object.keys(draft.blobs);
      this.selectedBlobId = blobIds[0] ?? null;
      this.feedbackText = `Draft ${draft.number}: Reach ${draft.targetClarity}% Clarity before 12:00 AM.`;
      this.feedbackTone = "neutral";
      this.scene?.setLabMood(this.clarity / 100, false);
      this.renderUI();
    }
    selectBlob(blobId) {
      if (this.screen !== "playing") return;
      if (!this.currentDraft.blobs[blobId]) return;
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("select", { jitter: 0.06 });
      this.selectedBlobId = blobId;
      this.lastMorphedBlobId = null;
      this.renderUI();
    }
    chooseOption(blobId, optionId, clientX, clientY) {
      if (this.screen !== "playing") return;
      const draft = this.currentDraft;
      const blob = draft.blobs[blobId];
      if (!blob) return;
      const opt = blob.options.find((o) => o.id === optionId);
      if (!opt) return;
      this.audio.unlockAndStartBgm();
      const prev = this.choices[blobId];
      const prevContribution = prev ? prev.clarityContribution : 0;
      let clarityGain = opt.clarityDelta;
      if (opt.quality === "exact") {
        if (!prev || prev.quality !== "exact") {
          this.streak += 1;
          this.bestStreak = Math.max(this.bestStreak, this.streak);
          this.espressoChargeCounter += 1;
          if (this.espressoChargeCounter >= 3 && this.espressoCharges < 2) {
            this.espressoCharges += 1;
            this.espressoChargeCounter = 0;
          }
        }
        const streakBonus = Math.min(4, Math.max(0, this.streak - 1));
        clarityGain = opt.clarityDelta + (prev?.quality === "exact" ? 0 : streakBonus);
        this.score += (120 + this.streak * 30) * (prev?.quality === "exact" ? 0 : 1);
        this.audio.playSfx("exact", { rate: 1 + Math.min(0.18, this.streak * 0.03) });
        this.feedbackText = `+${clarityGain}% Clarity \xB7 ${opt.note}`;
        this.feedbackTone = "exact";
      } else if (opt.quality === "good") {
        this.streak = 0;
        this.score += prev ? 15 : 50;
        this.audio.playSfx("good");
        this.feedbackText = `+${clarityGain}% Clarity \xB7 ${opt.note}`;
        this.feedbackTone = "good";
      } else {
        this.streak = 0;
        this.audio.playSfx("weak");
        this.scene?.pulseCamera(4e-3, 110);
        this.feedbackText = `${clarityGain}% Clarity \xB7 ${opt.note}`;
        this.feedbackTone = "weak";
      }
      const netDelta = clarityGain - prevContribution;
      this.clarity = Math.max(0, Math.min(100, this.clarity + netDelta));
      this.choices[blobId] = {
        optionId: opt.id,
        text: opt.text,
        quality: opt.quality,
        clarityContribution: clarityGain,
        morphedAt: performance.now()
      };
      this.lastMorphedBlobId = blobId;
      const nx = clientX ? clientX / (window.innerWidth || 1280) : 0.5;
      const ny = clientY ? clientY / (window.innerHeight || 720) : 0.45;
      const burstColor = opt.quality === "exact" ? 3470760 : opt.quality === "good" ? 3729663 : 16734056;
      this.scene?.emitBurst(nx, ny, burstColor, opt.quality === "exact" ? 22 : 12);
      this.scene?.setLabMood(this.clarity / 100, this.espressoActiveRemaining > 0);
      const blobIds = Object.keys(draft.blobs);
      const nextUnfilled = blobIds.find((id) => !this.choices[id]);
      const nextImprovable = blobIds.find(
        (id) => id !== blobId && this.choices[id]?.quality !== "exact"
      );
      if (nextUnfilled) {
        this.selectedBlobId = nextUnfilled;
      } else if (nextImprovable && this.clarity < draft.targetClarity) {
        this.selectedBlobId = nextImprovable;
      }
      const allFilled = blobIds.every((id) => Boolean(this.choices[id]));
      if (allFilled && this.clarity >= draft.targetClarity) {
        this.publishDraft();
        return;
      }
      this.renderUI();
    }
    activateEspresso() {
      if (this.screen !== "playing") return;
      if (this.espressoCharges <= 0 || this.espressoActiveRemaining > 0) return;
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("espresso");
      this.espressoCharges -= 1;
      this.espressoActiveRemaining = 8;
      this.feedbackText = "ESPRESSO BOOST! Deadline slowed to 0.35\xD7 and exact diction highlighted.";
      this.feedbackTone = "info";
      this.scene?.emitBurst(0.84, 0.12, 16758861, 24);
      this.scene?.setLabMood(this.clarity / 100, true);
      this.renderUI();
    }
    publishDraft() {
      if (this.screen !== "playing") return;
      const draft = this.currentDraft;
      if (this.clarity < draft.targetClarity) return;
      this.audio.playSfx("publish");
      this.lastTimeBonus = Math.round(this.timeRemaining * 8);
      this.score += this.lastTimeBonus + 200;
      if (this.clarity >= 95) this.lastGrade = "S";
      else if (this.clarity >= 88) this.lastGrade = "A";
      else this.lastGrade = "B";
      this.gremlins = [];
      this.espressoActiveRemaining = 0;
      const prevBest = this.saveData.draftGrades[draft.id];
      const rank = (g) => g === "S" ? 3 : g === "A" ? 2 : g === "B" ? 1 : 0;
      if (rank(this.lastGrade) > rank(prevBest)) {
        this.saveData.draftGrades[draft.id] = this.lastGrade;
      }
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      this.saveData.highestDraftIndex = Math.max(
        this.saveData.highestDraftIndex,
        Math.min(DRAFTS.length - 1, this.draftIndex + 1)
      );
      void saveProgress(this.saveData);
      this.scene?.emitBurst(0.5, 0.42, 3470760, 36);
      this.scene?.emitBurst(0.3, 0.5, 3729663, 22);
      this.scene?.emitBurst(0.7, 0.5, 16758861, 22);
      this.screen = this.draftIndex >= DRAFTS.length - 1 ? "victory" : "published";
      this.renderUI();
    }
    advanceDraft() {
      this.audio.playSfx("select");
      const nextIdx = Math.min(DRAFTS.length - 1, this.draftIndex + 1);
      this.startDraft(nextIdx);
    }
    triggerMissedDeadline() {
      if (this.screen !== "playing") return;
      this.screen = "gameover";
      this.timeRemaining = 0;
      this.gremlins = [];
      this.espressoActiveRemaining = 0;
      this.audio.playSfx("deadline");
      this.scene?.pulseCamera(8e-3, 220);
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      void saveProgress(this.saveData);
      this.renderUI();
    }
    spawnGremlin() {
      if (this.gremlins.length >= 2) return;
      const fromLeft = Math.random() < 0.5;
      const startX = fromLeft ? 0.06 : 0.94;
      const startY = 0.24 + Math.random() * 0.42;
      const targetX = 0.32 + Math.random() * 0.36;
      const targetY = 0.28 + Math.random() * 0.28;
      this.gremlinSeq += 1;
      this.gremlins.push({
        id: `gremlin-${this.gremlinSeq}`,
        x: startX,
        y: startY,
        targetX,
        targetY,
        speed: 0.085 + this.draftIndex * 8e-3,
        life: 0,
        maxLife: 8.5,
        facingLeft: !fromLeft
      });
      this.audio.playSfx("gremlinSpawn");
      this.feedbackText = "Typo Gremlin spotted! Tap it before it drains Clarity!";
      this.feedbackTone = "info";
      this.updateFeedbackBannerOnly();
    }
    swatGremlin(gremlinId, clientX, clientY) {
      if (this.screen !== "playing") return;
      const idx = this.gremlins.findIndex((g2) => g2.id === gremlinId);
      if (idx === -1) return;
      const g = this.gremlins[idx];
      this.gremlins.splice(idx, 1);
      this.swattedGremlins += 1;
      this.score += 75;
      this.espressoChargeCounter += 1;
      if (this.espressoChargeCounter >= 3 && this.espressoCharges < 2) {
        this.espressoCharges += 1;
        this.espressoChargeCounter = 0;
      }
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("gremlinSwat");
      const nx = clientX ? clientX / (window.innerWidth || 1280) : g.x;
      const ny = clientY ? clientY / (window.innerHeight || 720) : g.y;
      this.scene?.emitBurst(nx, ny, 16732120, 22);
      this.ui.spawnFloatingLabel(g.x, g.y, "+75 SWATTED!", false);
      this.feedbackText = "Gremlin swatted! +75 pts toward your editorial score.";
      this.feedbackTone = "exact";
      this.ui.syncGremlins(this.gremlins);
      this.renderUI();
    }
    step(dt) {
      if (this.screen !== "playing" || this.paused) return;
      const wasEspresso = this.espressoActiveRemaining > 0;
      if (this.espressoActiveRemaining > 0) {
        this.espressoActiveRemaining = Math.max(0, this.espressoActiveRemaining - dt);
        if (this.espressoActiveRemaining === 0 && wasEspresso) {
          this.scene?.setLabMood(this.clarity / 100, false);
          this.renderUI();
        }
      }
      const timeScale = this.espressoActiveRemaining > 0 ? 0.35 : 1;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt * timeScale);
      const wholeSec = Math.ceil(this.timeRemaining);
      if (wholeSec <= 10 && wholeSec > 0 && wholeSec !== this.lastTickSecond) {
        this.lastTickSecond = wholeSec;
        this.audio.playSfx("tick", { volume: 0.45 });
      }
      if (this.timeRemaining <= 0) {
        this.triggerMissedDeadline();
        return;
      }
      this.gremlinSpawnTimer -= dt;
      if (this.gremlinSpawnTimer <= 0) {
        this.spawnGremlin();
        this.gremlinSpawnTimer = this.currentDraft.gremlinIntervalSeconds;
      }
      let clarityDrained = false;
      for (let i = this.gremlins.length - 1; i >= 0; i--) {
        const g = this.gremlins[i];
        g.life += dt;
        const dx = g.targetX - g.x;
        const dy = g.targetY - g.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.015) {
          const stepDist = Math.min(dist, g.speed * dt);
          g.x += dx / dist * stepDist;
          g.y += dy / dist * stepDist;
          g.facingLeft = dx < 0;
        } else {
          this.clarity = Math.max(0, this.clarity - 6);
          this.streak = 0;
          this.audio.playSfx("gremlinHit");
          this.scene?.pulseCamera(6e-3, 140);
          this.scene?.emitBurst(g.x, g.y, 16734056, 16);
          this.ui.spawnFloatingLabel(g.x, g.y, "-6% CLARITY!", true);
          this.feedbackText = "A Typo Gremlin smudged the draft! (-6% Clarity)";
          this.feedbackTone = "weak";
          this.gremlins.splice(i, 1);
          clarityDrained = true;
        }
      }
      this.ui.syncGremlins(this.gremlins);
      if (clarityDrained) {
        this.scene?.setLabMood(this.clarity / 100, this.espressoActiveRemaining > 0);
        this.renderUI();
      } else {
        this.ui.updateClockAndMeterFast(this.buildPublicState());
      }
    }
    handleKeyDown(ev) {
      if (ev.key === "m" || ev.key === "M") {
        this.toggleMute();
        return;
      }
      if (this.screen === "title" && (ev.key === "Enter" || ev.key === " ")) {
        ev.preventDefault();
        this.startNewRun();
        return;
      }
      if (this.screen !== "playing") return;
      if (ev.key === "e" || ev.key === "E" || ev.key === " ") {
        ev.preventDefault();
        this.activateEspresso();
        return;
      }
      if (ev.key === "Tab" || ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
        ev.preventDefault();
        const ids = Object.keys(this.currentDraft.blobs);
        if (ids.length === 0) return;
        const idx = this.selectedBlobId ? ids.indexOf(this.selectedBlobId) : 0;
        const dir = ev.key === "ArrowLeft" || ev.key === "Tab" && ev.shiftKey ? -1 : 1;
        const next = (idx + dir + ids.length) % ids.length;
        this.selectBlob(ids[next]);
        return;
      }
      if (["1", "2", "3", "4"].includes(ev.key) && this.selectedBlobId) {
        const blob = this.currentDraft.blobs[this.selectedBlobId];
        const opt = blob?.options[Number(ev.key) - 1];
        if (opt) {
          this.chooseOption(this.selectedBlobId, opt.id);
        }
      }
    }
    toggleMute() {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.renderUI();
    }
    updateFeedbackBannerOnly() {
      const toast = document.querySelector(".feedback-toast");
      if (toast) {
        toast.textContent = this.feedbackText;
        toast.className = `feedback-toast ${this.feedbackTone}`;
      }
    }
    renderUI() {
      this.ui.render({
        state: this.buildPublicState(),
        draft: this.currentDraft,
        choices: this.choices,
        feedbackText: this.feedbackText,
        feedbackTone: this.feedbackTone,
        saveData: this.saveData,
        lastGrade: this.lastGrade,
        lastTimeBonus: this.lastTimeBonus,
        lastMorphedBlobId: this.lastMorphedBlobId
      });
      this.ui.syncGremlins(this.gremlins);
    }
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const app = new ClarityCatalystApp();
    await app.boot();
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWhTV1RHZi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvZHJhZnRzLnRzIiwgIi4uL3NyYy9nYW1lL0xhYlNjZW5lLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy91aS9FZGl0b3JpYWxVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERSQUZUUyB9IGZyb20gJy4vZGF0YS9kcmFmdHMnO1xuaW1wb3J0IHsgTGFiU2NlbmUgfSBmcm9tICcuL2dhbWUvTGFiU2NlbmUnO1xuaW1wb3J0IHsgbG9hZFByb2dyZXNzLCBzYXZlUHJvZ3Jlc3MgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHtcbiAgQmxvYkNob2ljZVJlY29yZCxcbiAgRHJhZnRMZXZlbCxcbiAgR3JlbWxpbkVudGl0eSxcbiAgUHVibGljR2FtZVN0YXRlLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgRWRpdG9yaWFsVUkgfSBmcm9tICcuL3VpL0VkaXRvcmlhbFVJJztcblxuY2xhc3MgQ2xhcml0eUNhdGFseXN0QXBwIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBBdWRpb0NvbnRyb2xsZXIoKTtcbiAgcHJpdmF0ZSBzY2VuZSE6IExhYlNjZW5lO1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSB1aSE6IEVkaXRvcmlhbFVJO1xuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogMCxcbiAgICBoaWdoZXN0RHJhZnRJbmRleDogMCxcbiAgICBkcmFmdEdyYWRlczoge30sXG4gIH07XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFmdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgY2xhcml0eSA9IDIwO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSA3NTtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGVzcHJlc3NvQ2hhcmdlcyA9IDE7XG4gIHByaXZhdGUgZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPSAwO1xuICBwcml2YXRlIGVzcHJlc3NvQ2hhcmdlQ291bnRlciA9IDA7XG4gIHByaXZhdGUgc3dhdHRlZEdyZW1saW5zID0gMDtcbiAgcHJpdmF0ZSBzZWxlY3RlZEJsb2JJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY2hvaWNlczogUmVjb3JkPHN0cmluZywgQmxvYkNob2ljZVJlY29yZD4gPSB7fTtcbiAgcHJpdmF0ZSBncmVtbGluczogR3JlbWxpbkVudGl0eVtdID0gW107XG4gIHByaXZhdGUgZ3JlbWxpblNwYXduVGltZXIgPSA4O1xuICBwcml2YXRlIGdyZW1saW5TZXEgPSAwO1xuICBwcml2YXRlIGxhc3RUaWNrU2Vjb25kID0gLTE7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja1RleHQgPSAnVGFwIGEgZ2xvd2luZyBwaHJhc2UgYW5kIHBpY2sgdGhlIHNoYXJwZXN0IGRvbWFpbi1zcGVjaWZpYyBkaWN0aW9uLic7XG4gIHByaXZhdGUgZmVlZGJhY2tUb25lOiAnbmV1dHJhbCcgfCAnZXhhY3QnIHwgJ2dvb2QnIHwgJ3dlYWsnIHwgJ2luZm8nID0gJ25ldXRyYWwnO1xuICBwcml2YXRlIGxhc3RHcmFkZSA9ICdBJztcbiAgcHJpdmF0ZSBsYXN0VGltZUJvbnVzID0gMDtcbiAgcHJpdmF0ZSBsYXN0TW9ycGhlZEJsb2JJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgcHVibGljIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3Qgb3ZlcmxheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLW92ZXJsYXknKTtcbiAgICBjb25zdCBncmVtbGluTGF5ZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdncmVtbGluLWxheWVyJyk7XG4gICAgY29uc3QgcGhhc2VyQ29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlci1jb250YWluZXInKTtcbiAgICBpZiAoIW92ZXJsYXlFbCB8fCAhZ3JlbWxpbkxheWVyRWwgfHwgIXBoYXNlckNvbnRhaW5lcikge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nIHJvb3QgY29udGFpbmVycyBpbiBpbmRleC5odG1sJyk7XG4gICAgfVxuXG4gICAgdGhpcy5zYXZlRGF0YSA9IGF3YWl0IGxvYWRQcm9ncmVzcygpO1xuICAgIHZvaWQgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IEVkaXRvcmlhbFVJKG92ZXJsYXlFbCwgZ3JlbWxpbkxheWVyRWwsIHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKCksXG4gICAgICBvblNlbGVjdEJsb2I6IChibG9iSWQpID0+IHRoaXMuc2VsZWN0QmxvYihibG9iSWQpLFxuICAgICAgb25DaG9vc2VPcHRpb246IChibG9iSWQsIG9wdGlvbklkLCBjeCwgY3kpID0+IHRoaXMuY2hvb3NlT3B0aW9uKGJsb2JJZCwgb3B0aW9uSWQsIGN4LCBjeSksXG4gICAgICBvbkFjdGl2YXRlRXNwcmVzc286ICgpID0+IHRoaXMuYWN0aXZhdGVFc3ByZXNzbygpLFxuICAgICAgb25QdWJsaXNoTm93OiAoKSA9PiB0aGlzLnB1Ymxpc2hEcmFmdCgpLFxuICAgICAgb25OZXh0RHJhZnQ6ICgpID0+IHRoaXMuYWR2YW5jZURyYWZ0KCksXG4gICAgICBvblJldHJ5RHJhZnQ6ICgpID0+IHRoaXMuc3RhcnREcmFmdCh0aGlzLmRyYWZ0SW5kZXgpLFxuICAgICAgb25QbGF5QWdhaW46ICgpID0+IHRoaXMuc3RhcnROZXdSdW4oKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgICBvblN3YXRHcmVtbGluOiAoaWQsIGN4LCBjeSkgPT4gdGhpcy5zd2F0R3JlbWxpbihpZCwgY3gsIGN5KSxcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUgPSBuZXcgTGFiU2NlbmUoe1xuICAgICAgb25TdGVwOiAoZHQpID0+IHRoaXMuc3RlcChkdCksXG4gICAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6IHBoYXNlckNvbnRhaW5lcixcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MGQxNicsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMuc2NlbmVdLFxuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHRoaXMuaGFuZGxlS2V5RG93bihldikpO1xuXG4gICAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gICAgY29uc3QgY2FudmFzID0gdGhpcy5waGFzZXJHYW1lLmNhbnZhcztcbiAgICBjYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4gZS5wcmV2ZW50RGVmYXVsdCgpKTtcblxuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIGdldCBjdXJyZW50RHJhZnQoKTogRHJhZnRMZXZlbCB7XG4gICAgcmV0dXJuIERSQUZUU1tNYXRoLm1pbih0aGlzLmRyYWZ0SW5kZXgsIERSQUZUUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogUHVibGljR2FtZVN0YXRlIHtcbiAgICAgICAgcmV0dXJuIGFwcC5idWlsZFB1YmxpY1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCB0b3RhbCA9IE1hdGgubWF4KDAsIE51bWJlcihzZWNvbmRzKSB8fCAwKTtcbiAgICAgICAgY29uc3QgZml4ZWREdCA9IDEgLyA2MDtcbiAgICAgICAgbGV0IHJlbWFpbmluZyA9IHRvdGFsO1xuICAgICAgICB3aGlsZSAocmVtYWluaW5nID4gMCkge1xuICAgICAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZml4ZWREdCwgcmVtYWluaW5nKTtcbiAgICAgICAgICBhcHAuc3RlcChkdCk7XG4gICAgICAgICAgcmVtYWluaW5nIC09IGR0O1xuICAgICAgICB9XG4gICAgICAgIGFwcC51aS51cGRhdGVDbG9ja0FuZE1ldGVyRmFzdChhcHAuYnVpbGRQdWJsaWNTdGF0ZSgpKTtcbiAgICAgICAgYXBwLnVpLnN5bmNHcmVtbGlucyhhcHAuZ3JlbWxpbnMpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCk6IHZvaWQge1xuICAgICAgICBhcHAucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydERyYWZ0KGluZGV4ID0gMCk6IHZvaWQge1xuICAgICAgICBhcHAuc3RhcnREcmFmdChNYXRoLm1heCgwLCBNYXRoLm1pbihEUkFGVFMubGVuZ3RoIC0gMSwgaW5kZXgpKSk7XG4gICAgICB9LFxuICAgICAgc3Bhd25HcmVtbGluTm93KCk6IHZvaWQge1xuICAgICAgICBpZiAoYXBwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgYXBwLnNwYXduR3JlbWxpbigpO1xuICAgICAgICAgIGFwcC51aS5zeW5jR3JlbWxpbnMoYXBwLmdyZW1saW5zKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFB1YmxpY1N0YXRlKCk6IFB1YmxpY0dhbWVTdGF0ZSB7XG4gICAgY29uc3QgZHJhZnQgPSB0aGlzLmN1cnJlbnREcmFmdDtcbiAgICBjb25zdCB0b3RhbEJsb2JzID0gT2JqZWN0LmtleXMoZHJhZnQuYmxvYnMpLmxlbmd0aDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInID8gMCA6IDEsXG4gICAgICBkcmFmdEluZGV4OiB0aGlzLmRyYWZ0SW5kZXgsXG4gICAgICBkcmFmdFRvdGFsOiBEUkFGVFMubGVuZ3RoLFxuICAgICAgZHJhZnREb21haW46IGRyYWZ0LmRvbWFpbixcbiAgICAgIGNsYXJpdHk6IE1hdGgucm91bmQodGhpcy5jbGFyaXR5KSxcbiAgICAgIHRhcmdldENsYXJpdHk6IGRyYWZ0LnRhcmdldENsYXJpdHksXG4gICAgICB0aW1lUmVtYWluaW5nOiBOdW1iZXIodGhpcy50aW1lUmVtYWluaW5nLnRvRml4ZWQoMikpLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIGVzcHJlc3NvQ2hhcmdlczogdGhpcy5lc3ByZXNzb0NoYXJnZXMsXG4gICAgICBlc3ByZXNzb0FjdGl2ZVJlbWFpbmluZzogTnVtYmVyKHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcudG9GaXhlZCgyKSksXG4gICAgICBhY3RpdmVHcmVtbGluczogdGhpcy5ncmVtbGlucy5sZW5ndGgsXG4gICAgICBzd2F0dGVkR3JlbWxpbnM6IHRoaXMuc3dhdHRlZEdyZW1saW5zLFxuICAgICAgc2VsZWN0ZWRCbG9iSWQ6IHRoaXMuc2VsZWN0ZWRCbG9iSWQsXG4gICAgICByZXBsYWNlZENvdW50OiBPYmplY3Qua2V5cyh0aGlzLmNob2ljZXMpLmxlbmd0aCxcbiAgICAgIHRvdGFsQmxvYnMsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgY2xhcml0eTogTWF0aC5yb3VuZCh0aGlzLmNsYXJpdHkpLFxuICAgICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgICBlc3ByZXNzb0NoYXJnZXM6IHRoaXMuZXNwcmVzc29DaGFyZ2VzLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZWxlY3QnKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuc3dhdHRlZEdyZW1saW5zID0gMDtcbiAgICB0aGlzLnN0YXJ0RHJhZnQoMCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0RHJhZnQoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmRyYWZ0SW5kZXggPSBpbmRleDtcbiAgICBjb25zdCBkcmFmdCA9IHRoaXMuY3VycmVudERyYWZ0O1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5jbGFyaXR5ID0gZHJhZnQuc3RhcnRpbmdDbGFyaXR5O1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IGRyYWZ0LnRpbWVMaW1pdFNlY29uZHM7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuZXNwcmVzc29DaGFyZ2VzID0gTWF0aC5tYXgoMSwgdGhpcy5lc3ByZXNzb0NoYXJnZXMpO1xuICAgIHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMuZXNwcmVzc29DaGFyZ2VDb3VudGVyID0gMDtcbiAgICB0aGlzLmNob2ljZXMgPSB7fTtcbiAgICB0aGlzLmdyZW1saW5zID0gW107XG4gICAgdGhpcy5ncmVtbGluU3Bhd25UaW1lciA9IE1hdGgubWF4KDYsIGRyYWZ0LmdyZW1saW5JbnRlcnZhbFNlY29uZHMgKiAwLjc1KTtcbiAgICB0aGlzLmxhc3RUaWNrU2Vjb25kID0gLTE7XG4gICAgdGhpcy5sYXN0TW9ycGhlZEJsb2JJZCA9IG51bGw7XG5cbiAgICBjb25zdCBibG9iSWRzID0gT2JqZWN0LmtleXMoZHJhZnQuYmxvYnMpO1xuICAgIHRoaXMuc2VsZWN0ZWRCbG9iSWQgPSBibG9iSWRzWzBdID8/IG51bGw7XG4gICAgdGhpcy5mZWVkYmFja1RleHQgPSBgRHJhZnQgJHtkcmFmdC5udW1iZXJ9OiBSZWFjaCAke2RyYWZ0LnRhcmdldENsYXJpdHl9JSBDbGFyaXR5IGJlZm9yZSAxMjowMCBBTS5gO1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ25ldXRyYWwnO1xuXG4gICAgdGhpcy5zY2VuZT8uc2V0TGFiTW9vZCh0aGlzLmNsYXJpdHkgLyAxMDAsIGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdEJsb2IoYmxvYklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICghdGhpcy5jdXJyZW50RHJhZnQuYmxvYnNbYmxvYklkXSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NlbGVjdCcsIHsgaml0dGVyOiAwLjA2IH0pO1xuICAgIHRoaXMuc2VsZWN0ZWRCbG9iSWQgPSBibG9iSWQ7XG4gICAgdGhpcy5sYXN0TW9ycGhlZEJsb2JJZCA9IG51bGw7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjaG9vc2VPcHRpb24oXG4gICAgYmxvYklkOiBzdHJpbmcsXG4gICAgb3B0aW9uSWQ6IHN0cmluZyxcbiAgICBjbGllbnRYPzogbnVtYmVyLFxuICAgIGNsaWVudFk/OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBkcmFmdCA9IHRoaXMuY3VycmVudERyYWZ0O1xuICAgIGNvbnN0IGJsb2IgPSBkcmFmdC5ibG9ic1tibG9iSWRdO1xuICAgIGlmICghYmxvYikgcmV0dXJuO1xuICAgIGNvbnN0IG9wdCA9IGJsb2Iub3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSBvcHRpb25JZCk7XG4gICAgaWYgKCFvcHQpIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IHByZXYgPSB0aGlzLmNob2ljZXNbYmxvYklkXTtcbiAgICBjb25zdCBwcmV2Q29udHJpYnV0aW9uID0gcHJldiA/IHByZXYuY2xhcml0eUNvbnRyaWJ1dGlvbiA6IDA7XG5cbiAgICAvLyBTdHJlYWsgJiBjbGFyaXR5IGxvZ2ljXG4gICAgbGV0IGNsYXJpdHlHYWluID0gb3B0LmNsYXJpdHlEZWx0YTtcbiAgICBpZiAob3B0LnF1YWxpdHkgPT09ICdleGFjdCcpIHtcbiAgICAgIGlmICghcHJldiB8fCBwcmV2LnF1YWxpdHkgIT09ICdleGFjdCcpIHtcbiAgICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgICAgdGhpcy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICAgIHRoaXMuZXNwcmVzc29DaGFyZ2VDb3VudGVyICs9IDE7XG4gICAgICAgIGlmICh0aGlzLmVzcHJlc3NvQ2hhcmdlQ291bnRlciA+PSAzICYmIHRoaXMuZXNwcmVzc29DaGFyZ2VzIDwgMikge1xuICAgICAgICAgIHRoaXMuZXNwcmVzc29DaGFyZ2VzICs9IDE7XG4gICAgICAgICAgdGhpcy5lc3ByZXNzb0NoYXJnZUNvdW50ZXIgPSAwO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDQsIE1hdGgubWF4KDAsIHRoaXMuc3RyZWFrIC0gMSkpO1xuICAgICAgY2xhcml0eUdhaW4gPSBvcHQuY2xhcml0eURlbHRhICsgKHByZXY/LnF1YWxpdHkgPT09ICdleGFjdCcgPyAwIDogc3RyZWFrQm9udXMpO1xuICAgICAgdGhpcy5zY29yZSArPSAoMTIwICsgdGhpcy5zdHJlYWsgKiAzMCkgKiAocHJldj8ucXVhbGl0eSA9PT0gJ2V4YWN0JyA/IDAgOiAxKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZXhhY3QnLCB7IHJhdGU6IDEgKyBNYXRoLm1pbigwLjE4LCB0aGlzLnN0cmVhayAqIDAuMDMpIH0pO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgKyR7Y2xhcml0eUdhaW59JSBDbGFyaXR5IFx1MDBCNyAke29wdC5ub3RlfWA7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICdleGFjdCc7XG4gICAgfSBlbHNlIGlmIChvcHQucXVhbGl0eSA9PT0gJ2dvb2QnKSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnNjb3JlICs9IHByZXYgPyAxNSA6IDUwO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdnb29kJyk7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGArJHtjbGFyaXR5R2Fpbn0lIENsYXJpdHkgXHUwMEI3ICR7b3B0Lm5vdGV9YDtcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ2dvb2QnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dlYWsnKTtcbiAgICAgIHRoaXMuc2NlbmU/LnB1bHNlQ2FtZXJhKDAuMDA0LCAxMTApO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgJHtjbGFyaXR5R2Fpbn0lIENsYXJpdHkgXHUwMEI3ICR7b3B0Lm5vdGV9YDtcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3dlYWsnO1xuICAgIH1cblxuICAgIC8vIEFwcGx5IG5ldCBkZWx0YSByZWxhdGl2ZSB0byBwcmV2aW91cyBzZWxlY3Rpb24gb24gdGhpcyBibG9iXG4gICAgY29uc3QgbmV0RGVsdGEgPSBjbGFyaXR5R2FpbiAtIHByZXZDb250cmlidXRpb247XG4gICAgdGhpcy5jbGFyaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLmNsYXJpdHkgKyBuZXREZWx0YSkpO1xuXG4gICAgdGhpcy5jaG9pY2VzW2Jsb2JJZF0gPSB7XG4gICAgICBvcHRpb25JZDogb3B0LmlkLFxuICAgICAgdGV4dDogb3B0LnRleHQsXG4gICAgICBxdWFsaXR5OiBvcHQucXVhbGl0eSxcbiAgICAgIGNsYXJpdHlDb250cmlidXRpb246IGNsYXJpdHlHYWluLFxuICAgICAgbW9ycGhlZEF0OiBwZXJmb3JtYW5jZS5ub3coKSxcbiAgICB9O1xuICAgIHRoaXMubGFzdE1vcnBoZWRCbG9iSWQgPSBibG9iSWQ7XG5cbiAgICAvLyBQYXJ0aWNsZSBidXJzdCBpbiBMYWJTY2VuZVxuICAgIGNvbnN0IG54ID0gY2xpZW50WCA/IGNsaWVudFggLyAod2luZG93LmlubmVyV2lkdGggfHwgMTI4MCkgOiAwLjU7XG4gICAgY29uc3QgbnkgPSBjbGllbnRZID8gY2xpZW50WSAvICh3aW5kb3cuaW5uZXJIZWlnaHQgfHwgNzIwKSA6IDAuNDU7XG4gICAgY29uc3QgYnVyc3RDb2xvciA9XG4gICAgICBvcHQucXVhbGl0eSA9PT0gJ2V4YWN0JyA/IDB4MzRmNWE4IDogb3B0LnF1YWxpdHkgPT09ICdnb29kJyA/IDB4MzhlOGZmIDogMHhmZjU3Njg7XG4gICAgdGhpcy5zY2VuZT8uZW1pdEJ1cnN0KG54LCBueSwgYnVyc3RDb2xvciwgb3B0LnF1YWxpdHkgPT09ICdleGFjdCcgPyAyMiA6IDEyKTtcbiAgICB0aGlzLnNjZW5lPy5zZXRMYWJNb29kKHRoaXMuY2xhcml0eSAvIDEwMCwgdGhpcy5lc3ByZXNzb0FjdGl2ZVJlbWFpbmluZyA+IDApO1xuXG4gICAgLy8gQWR2YW5jZSBzZWxlY3Rpb24gdG8gbmV4dCB1bnJlZmluZWQgb3Igd2VhayBibG9iIGF1dG9tYXRpY2FsbHlcbiAgICBjb25zdCBibG9iSWRzID0gT2JqZWN0LmtleXMoZHJhZnQuYmxvYnMpO1xuICAgIGNvbnN0IG5leHRVbmZpbGxlZCA9IGJsb2JJZHMuZmluZCgoaWQpID0+ICF0aGlzLmNob2ljZXNbaWRdKTtcbiAgICBjb25zdCBuZXh0SW1wcm92YWJsZSA9IGJsb2JJZHMuZmluZChcbiAgICAgIChpZCkgPT4gaWQgIT09IGJsb2JJZCAmJiB0aGlzLmNob2ljZXNbaWRdPy5xdWFsaXR5ICE9PSAnZXhhY3QnXG4gICAgKTtcbiAgICBpZiAobmV4dFVuZmlsbGVkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkQmxvYklkID0gbmV4dFVuZmlsbGVkO1xuICAgIH0gZWxzZSBpZiAobmV4dEltcHJvdmFibGUgJiYgdGhpcy5jbGFyaXR5IDwgZHJhZnQudGFyZ2V0Q2xhcml0eSkge1xuICAgICAgdGhpcy5zZWxlY3RlZEJsb2JJZCA9IG5leHRJbXByb3ZhYmxlO1xuICAgIH1cblxuICAgIC8vIEF1dG8tcHVibGlzaCB3aGVuIGFsbCBibG9icyBhcmUgcmVmaW5lZCBhbmQgQ2xhcml0eSBtZWV0cyBwdWJsaWNhdGlvbiByYW5nZVxuICAgIGNvbnN0IGFsbEZpbGxlZCA9IGJsb2JJZHMuZXZlcnkoKGlkKSA9PiBCb29sZWFuKHRoaXMuY2hvaWNlc1tpZF0pKTtcbiAgICBpZiAoYWxsRmlsbGVkICYmIHRoaXMuY2xhcml0eSA+PSBkcmFmdC50YXJnZXRDbGFyaXR5KSB7XG4gICAgICB0aGlzLnB1Ymxpc2hEcmFmdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWN0aXZhdGVFc3ByZXNzbygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmVzcHJlc3NvQ2hhcmdlcyA8PSAwIHx8IHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPiAwKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZXNwcmVzc28nKTtcblxuICAgIHRoaXMuZXNwcmVzc29DaGFyZ2VzIC09IDE7XG4gICAgdGhpcy5lc3ByZXNzb0FjdGl2ZVJlbWFpbmluZyA9IDguMDtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICdFU1BSRVNTTyBCT09TVCEgRGVhZGxpbmUgc2xvd2VkIHRvIDAuMzVcdTAwRDcgYW5kIGV4YWN0IGRpY3Rpb24gaGlnaGxpZ2h0ZWQuJztcbiAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICdpbmZvJztcbiAgICB0aGlzLnNjZW5lPy5lbWl0QnVyc3QoMC44NCwgMC4xMiwgMHhmZmI4NGQsIDI0KTtcbiAgICB0aGlzLnNjZW5lPy5zZXRMYWJNb29kKHRoaXMuY2xhcml0eSAvIDEwMCwgdHJ1ZSk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwdWJsaXNoRHJhZnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBkcmFmdCA9IHRoaXMuY3VycmVudERyYWZ0O1xuICAgIGlmICh0aGlzLmNsYXJpdHkgPCBkcmFmdC50YXJnZXRDbGFyaXR5KSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3B1Ymxpc2gnKTtcbiAgICB0aGlzLmxhc3RUaW1lQm9udXMgPSBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZyAqIDgpO1xuICAgIHRoaXMuc2NvcmUgKz0gdGhpcy5sYXN0VGltZUJvbnVzICsgMjAwO1xuXG4gICAgaWYgKHRoaXMuY2xhcml0eSA+PSA5NSkgdGhpcy5sYXN0R3JhZGUgPSAnUyc7XG4gICAgZWxzZSBpZiAodGhpcy5jbGFyaXR5ID49IDg4KSB0aGlzLmxhc3RHcmFkZSA9ICdBJztcbiAgICBlbHNlIHRoaXMubGFzdEdyYWRlID0gJ0InO1xuXG4gICAgdGhpcy5ncmVtbGlucyA9IFtdO1xuICAgIHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPSAwO1xuXG4gICAgLy8gUGVyc2lzdCBwcm9ncmVzc1xuICAgIGNvbnN0IHByZXZCZXN0ID0gdGhpcy5zYXZlRGF0YS5kcmFmdEdyYWRlc1tkcmFmdC5pZF07XG4gICAgY29uc3QgcmFuayA9IChnOiBzdHJpbmcgfCB1bmRlZmluZWQpID0+IChnID09PSAnUycgPyAzIDogZyA9PT0gJ0EnID8gMiA6IGcgPT09ICdCJyA/IDEgOiAwKTtcbiAgICBpZiAocmFuayh0aGlzLmxhc3RHcmFkZSkgPiByYW5rKHByZXZCZXN0KSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5kcmFmdEdyYWRlc1tkcmFmdC5pZF0gPSB0aGlzLmxhc3RHcmFkZTtcbiAgICB9XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoZXN0RHJhZnRJbmRleCA9IE1hdGgubWF4KFxuICAgICAgdGhpcy5zYXZlRGF0YS5oaWdoZXN0RHJhZnRJbmRleCxcbiAgICAgIE1hdGgubWluKERSQUZUUy5sZW5ndGggLSAxLCB0aGlzLmRyYWZ0SW5kZXggKyAxKVxuICAgICk7XG4gICAgdm9pZCBzYXZlUHJvZ3Jlc3ModGhpcy5zYXZlRGF0YSk7XG5cbiAgICB0aGlzLnNjZW5lPy5lbWl0QnVyc3QoMC41LCAwLjQyLCAweDM0ZjVhOCwgMzYpO1xuICAgIHRoaXMuc2NlbmU/LmVtaXRCdXJzdCgwLjMsIDAuNSwgMHgzOGU4ZmYsIDIyKTtcbiAgICB0aGlzLnNjZW5lPy5lbWl0QnVyc3QoMC43LCAwLjUsIDB4ZmZiODRkLCAyMik7XG5cbiAgICB0aGlzLnNjcmVlbiA9IHRoaXMuZHJhZnRJbmRleCA+PSBEUkFGVFMubGVuZ3RoIC0gMSA/ICd2aWN0b3J5JyA6ICdwdWJsaXNoZWQnO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZURyYWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2VsZWN0Jyk7XG4gICAgY29uc3QgbmV4dElkeCA9IE1hdGgubWluKERSQUZUUy5sZW5ndGggLSAxLCB0aGlzLmRyYWZ0SW5kZXggKyAxKTtcbiAgICB0aGlzLnN0YXJ0RHJhZnQobmV4dElkeCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJNaXNzZWREZWFkbGluZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSAwO1xuICAgIHRoaXMuZ3JlbWxpbnMgPSBbXTtcbiAgICB0aGlzLmVzcHJlc3NvQWN0aXZlUmVtYWluaW5nID0gMDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RlYWRsaW5lJyk7XG4gICAgdGhpcy5zY2VuZT8ucHVsc2VDYW1lcmEoMC4wMDgsIDIyMCk7XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdm9pZCBzYXZlUHJvZ3Jlc3ModGhpcy5zYXZlRGF0YSk7XG4gICAgdGhpcy5yZW5kZXJVSSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkdyZW1saW4oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ3JlbWxpbnMubGVuZ3RoID49IDIpIHJldHVybjtcbiAgICBjb25zdCBmcm9tTGVmdCA9IE1hdGgucmFuZG9tKCkgPCAwLjU7XG4gICAgY29uc3Qgc3RhcnRYID0gZnJvbUxlZnQgPyAwLjA2IDogMC45NDtcbiAgICBjb25zdCBzdGFydFkgPSAwLjI0ICsgTWF0aC5yYW5kb20oKSAqIDAuNDI7XG4gICAgY29uc3QgdGFyZ2V0WCA9IDAuMzIgKyBNYXRoLnJhbmRvbSgpICogMC4zNjtcbiAgICBjb25zdCB0YXJnZXRZID0gMC4yOCArIE1hdGgucmFuZG9tKCkgKiAwLjI4O1xuXG4gICAgdGhpcy5ncmVtbGluU2VxICs9IDE7XG4gICAgdGhpcy5ncmVtbGlucy5wdXNoKHtcbiAgICAgIGlkOiBgZ3JlbWxpbi0ke3RoaXMuZ3JlbWxpblNlcX1gLFxuICAgICAgeDogc3RhcnRYLFxuICAgICAgeTogc3RhcnRZLFxuICAgICAgdGFyZ2V0WCxcbiAgICAgIHRhcmdldFksXG4gICAgICBzcGVlZDogMC4wODUgKyB0aGlzLmRyYWZ0SW5kZXggKiAwLjAwOCxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiA4LjUsXG4gICAgICBmYWNpbmdMZWZ0OiAhZnJvbUxlZnQsXG4gICAgfSk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdncmVtbGluU3Bhd24nKTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICdUeXBvIEdyZW1saW4gc3BvdHRlZCEgVGFwIGl0IGJlZm9yZSBpdCBkcmFpbnMgQ2xhcml0eSEnO1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ2luZm8nO1xuICAgIHRoaXMudXBkYXRlRmVlZGJhY2tCYW5uZXJPbmx5KCk7XG4gIH1cblxuICBwcml2YXRlIHN3YXRHcmVtbGluKGdyZW1saW5JZDogc3RyaW5nLCBjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgaWR4ID0gdGhpcy5ncmVtbGlucy5maW5kSW5kZXgoKGcpID0+IGcuaWQgPT09IGdyZW1saW5JZCk7XG4gICAgaWYgKGlkeCA9PT0gLTEpIHJldHVybjtcbiAgICBjb25zdCBnID0gdGhpcy5ncmVtbGluc1tpZHhdO1xuICAgIHRoaXMuZ3JlbWxpbnMuc3BsaWNlKGlkeCwgMSk7XG5cbiAgICB0aGlzLnN3YXR0ZWRHcmVtbGlucyArPSAxO1xuICAgIHRoaXMuc2NvcmUgKz0gNzU7XG4gICAgdGhpcy5lc3ByZXNzb0NoYXJnZUNvdW50ZXIgKz0gMTtcbiAgICBpZiAodGhpcy5lc3ByZXNzb0NoYXJnZUNvdW50ZXIgPj0gMyAmJiB0aGlzLmVzcHJlc3NvQ2hhcmdlcyA8IDIpIHtcbiAgICAgIHRoaXMuZXNwcmVzc29DaGFyZ2VzICs9IDE7XG4gICAgICB0aGlzLmVzcHJlc3NvQ2hhcmdlQ291bnRlciA9IDA7XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZ3JlbWxpblN3YXQnKTtcbiAgICBjb25zdCBueCA9IGNsaWVudFggPyBjbGllbnRYIC8gKHdpbmRvdy5pbm5lcldpZHRoIHx8IDEyODApIDogZy54O1xuICAgIGNvbnN0IG55ID0gY2xpZW50WSA/IGNsaWVudFkgLyAod2luZG93LmlubmVySGVpZ2h0IHx8IDcyMCkgOiBnLnk7XG4gICAgdGhpcy5zY2VuZT8uZW1pdEJ1cnN0KG54LCBueSwgMHhmZjRmZDgsIDIyKTtcbiAgICB0aGlzLnVpLnNwYXduRmxvYXRpbmdMYWJlbChnLngsIGcueSwgJys3NSBTV0FUVEVEIScsIGZhbHNlKTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICdHcmVtbGluIHN3YXR0ZWQhICs3NSBwdHMgdG93YXJkIHlvdXIgZWRpdG9yaWFsIHNjb3JlLic7XG4gICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnZXhhY3QnO1xuICAgIHRoaXMudWkuc3luY0dyZW1saW5zKHRoaXMuZ3JlbWxpbnMpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIC8vIEVzcHJlc3NvIHRpbWVyXG4gICAgY29uc3Qgd2FzRXNwcmVzc28gPSB0aGlzLmVzcHJlc3NvQWN0aXZlUmVtYWluaW5nID4gMDtcbiAgICBpZiAodGhpcy5lc3ByZXNzb0FjdGl2ZVJlbWFpbmluZyA+IDApIHtcbiAgICAgIHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLmVzcHJlc3NvQWN0aXZlUmVtYWluaW5nIC0gZHQpO1xuICAgICAgaWYgKHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPT09IDAgJiYgd2FzRXNwcmVzc28pIHtcbiAgICAgICAgdGhpcy5zY2VuZT8uc2V0TGFiTW9vZCh0aGlzLmNsYXJpdHkgLyAxMDAsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE1pZG5pZ2h0IGRlYWRsaW5lIGNvdW50ZG93blxuICAgIGNvbnN0IHRpbWVTY2FsZSA9IHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPiAwID8gMC4zNSA6IDEuMDtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVSZW1haW5pbmcgLSBkdCAqIHRpbWVTY2FsZSk7XG5cbiAgICAvLyBTdWJ0bGUgZmluYWwgMTAtc2Vjb25kIHRpY2tcbiAgICBjb25zdCB3aG9sZVNlYyA9IE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpO1xuICAgIGlmICh3aG9sZVNlYyA8PSAxMCAmJiB3aG9sZVNlYyA+IDAgJiYgd2hvbGVTZWMgIT09IHRoaXMubGFzdFRpY2tTZWNvbmQpIHtcbiAgICAgIHRoaXMubGFzdFRpY2tTZWNvbmQgPSB3aG9sZVNlYztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyTWlzc2VkRGVhZGxpbmUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBHcmVtbGluIHNwYXduaW5nICYgc2N1cnJ5aW5nXG4gICAgdGhpcy5ncmVtbGluU3Bhd25UaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5ncmVtbGluU3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLnNwYXduR3JlbWxpbigpO1xuICAgICAgdGhpcy5ncmVtbGluU3Bhd25UaW1lciA9IHRoaXMuY3VycmVudERyYWZ0LmdyZW1saW5JbnRlcnZhbFNlY29uZHM7XG4gICAgfVxuXG4gICAgbGV0IGNsYXJpdHlEcmFpbmVkID0gZmFsc2U7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZ3JlbWxpbnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmdyZW1saW5zW2ldO1xuICAgICAgZy5saWZlICs9IGR0O1xuICAgICAgY29uc3QgZHggPSBnLnRhcmdldFggLSBnLng7XG4gICAgICBjb25zdCBkeSA9IGcudGFyZ2V0WSAtIGcueTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG5cbiAgICAgIGlmIChkaXN0ID4gMC4wMTUpIHtcbiAgICAgICAgY29uc3Qgc3RlcERpc3QgPSBNYXRoLm1pbihkaXN0LCBnLnNwZWVkICogZHQpO1xuICAgICAgICBnLnggKz0gKGR4IC8gZGlzdCkgKiBzdGVwRGlzdDtcbiAgICAgICAgZy55ICs9IChkeSAvIGRpc3QpICogc3RlcERpc3Q7XG4gICAgICAgIGcuZmFjaW5nTGVmdCA9IGR4IDwgMDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEdyZW1saW4gcmVhY2hlZCBkcmFmdCEgRHJhaW4gY2xhcml0eSBhbmQgc2NhbXBlciBhd2F5XG4gICAgICAgIHRoaXMuY2xhcml0eSA9IE1hdGgubWF4KDAsIHRoaXMuY2xhcml0eSAtIDYpO1xuICAgICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZ3JlbWxpbkhpdCcpO1xuICAgICAgICB0aGlzLnNjZW5lPy5wdWxzZUNhbWVyYSgwLjAwNiwgMTQwKTtcbiAgICAgICAgdGhpcy5zY2VuZT8uZW1pdEJ1cnN0KGcueCwgZy55LCAweGZmNTc2OCwgMTYpO1xuICAgICAgICB0aGlzLnVpLnNwYXduRmxvYXRpbmdMYWJlbChnLngsIGcueSwgJy02JSBDTEFSSVRZIScsIHRydWUpO1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICdBIFR5cG8gR3JlbWxpbiBzbXVkZ2VkIHRoZSBkcmFmdCEgKC02JSBDbGFyaXR5KSc7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3dlYWsnO1xuICAgICAgICB0aGlzLmdyZW1saW5zLnNwbGljZShpLCAxKTtcbiAgICAgICAgY2xhcml0eURyYWluZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudWkuc3luY0dyZW1saW5zKHRoaXMuZ3JlbWxpbnMpO1xuICAgIGlmIChjbGFyaXR5RHJhaW5lZCkge1xuICAgICAgdGhpcy5zY2VuZT8uc2V0TGFiTW9vZCh0aGlzLmNsYXJpdHkgLyAxMDAsIHRoaXMuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPiAwKTtcbiAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS51cGRhdGVDbG9ja0FuZE1ldGVyRmFzdCh0aGlzLmJ1aWxkUHVibGljU3RhdGUoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVLZXlEb3duKGV2OiBLZXlib2FyZEV2ZW50KTogdm9pZCB7XG4gICAgaWYgKGV2LmtleSA9PT0gJ20nIHx8IGV2LmtleSA9PT0gJ00nKSB7XG4gICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykpIHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmIChldi5rZXkgPT09ICdlJyB8fCBldi5rZXkgPT09ICdFJyB8fCBldi5rZXkgPT09ICcgJykge1xuICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuYWN0aXZhdGVFc3ByZXNzbygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChldi5rZXkgPT09ICdUYWInIHx8IGV2LmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGV2LmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBjb25zdCBpZHMgPSBPYmplY3Qua2V5cyh0aGlzLmN1cnJlbnREcmFmdC5ibG9icyk7XG4gICAgICBpZiAoaWRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy5zZWxlY3RlZEJsb2JJZCA/IGlkcy5pbmRleE9mKHRoaXMuc2VsZWN0ZWRCbG9iSWQpIDogMDtcbiAgICAgIGNvbnN0IGRpciA9IGV2LmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgKGV2LmtleSA9PT0gJ1RhYicgJiYgZXYuc2hpZnRLZXkpID8gLTEgOiAxO1xuICAgICAgY29uc3QgbmV4dCA9IChpZHggKyBkaXIgKyBpZHMubGVuZ3RoKSAlIGlkcy5sZW5ndGg7XG4gICAgICB0aGlzLnNlbGVjdEJsb2IoaWRzW25leHRdKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoWycxJywgJzInLCAnMycsICc0J10uaW5jbHVkZXMoZXYua2V5KSAmJiB0aGlzLnNlbGVjdGVkQmxvYklkKSB7XG4gICAgICBjb25zdCBibG9iID0gdGhpcy5jdXJyZW50RHJhZnQuYmxvYnNbdGhpcy5zZWxlY3RlZEJsb2JJZF07XG4gICAgICBjb25zdCBvcHQgPSBibG9iPy5vcHRpb25zW051bWJlcihldi5rZXkpIC0gMV07XG4gICAgICBpZiAob3B0KSB7XG4gICAgICAgIHRoaXMuY2hvb3NlT3B0aW9uKHRoaXMuc2VsZWN0ZWRCbG9iSWQsIG9wdC5pZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUZlZWRiYWNrQmFubmVyT25seSgpOiB2b2lkIHtcbiAgICBjb25zdCB0b2FzdCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5mZWVkYmFjay10b2FzdCcpO1xuICAgIGlmICh0b2FzdCkge1xuICAgICAgdG9hc3QudGV4dENvbnRlbnQgPSB0aGlzLmZlZWRiYWNrVGV4dDtcbiAgICAgIHRvYXN0LmNsYXNzTmFtZSA9IGBmZWVkYmFjay10b2FzdCAke3RoaXMuZmVlZGJhY2tUb25lfWA7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJVSSgpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnJlbmRlcih7XG4gICAgICBzdGF0ZTogdGhpcy5idWlsZFB1YmxpY1N0YXRlKCksXG4gICAgICBkcmFmdDogdGhpcy5jdXJyZW50RHJhZnQsXG4gICAgICBjaG9pY2VzOiB0aGlzLmNob2ljZXMsXG4gICAgICBmZWVkYmFja1RleHQ6IHRoaXMuZmVlZGJhY2tUZXh0LFxuICAgICAgZmVlZGJhY2tUb25lOiB0aGlzLmZlZWRiYWNrVG9uZSxcbiAgICAgIHNhdmVEYXRhOiB0aGlzLnNhdmVEYXRhLFxuICAgICAgbGFzdEdyYWRlOiB0aGlzLmxhc3RHcmFkZSxcbiAgICAgIGxhc3RUaW1lQm9udXM6IHRoaXMubGFzdFRpbWVCb251cyxcbiAgICAgIGxhc3RNb3JwaGVkQmxvYklkOiB0aGlzLmxhc3RNb3JwaGVkQmxvYklkLFxuICAgIH0pO1xuICAgIHRoaXMudWkuc3luY0dyZW1saW5zKHRoaXMuZ3JlbWxpbnMpO1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG4gIGNvbnN0IGFwcCA9IG5ldyBDbGFyaXR5Q2F0YWx5c3RBcHAoKTtcbiAgYXdhaXQgYXBwLmJvb3QoKTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9sYWJfcHVsc2UubXAzJyxcbiAgc2VsZWN0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zZWxlY3Qud2F2JyxcbiAgZXhhY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X21vcnBoX2V4YWN0LndhdicsXG4gIGdvb2Q6ICdhc3NldHMvYXVkaW8vc2Z4X21vcnBoX2dvb2Qud2F2JyxcbiAgd2VhazogJ2Fzc2V0cy9hdWRpby9zZnhfbW9ycGhfd2Vhay53YXYnLFxuICBncmVtbGluU3Bhd246ICdhc3NldHMvYXVkaW8vc2Z4X2dyZW1saW5fc3Bhd24ud2F2JyxcbiAgZ3JlbWxpblN3YXQ6ICdhc3NldHMvYXVkaW8vc2Z4X2dyZW1saW5fc3dhdC53YXYnLFxuICBncmVtbGluSGl0OiAnYXNzZXRzL2F1ZGlvL3NmeF9ncmVtbGluX2hpdC53YXYnLFxuICBlc3ByZXNzbzogJ2Fzc2V0cy9hdWRpby9zZnhfZXNwcmVzc28ud2F2JyxcbiAgcHVibGlzaDogJ2Fzc2V0cy9hdWRpby9zZnhfcHVibGlzaC53YXYnLFxuICBkZWFkbGluZTogJ2Fzc2V0cy9hdWRpby9zZnhfZGVhZGxpbmUud2F2JyxcbiAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEF1ZGlvQ29udHJvbGxlciB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NsYXJpdHlfY2F0YWx5c3RfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoVFJBQ0tTKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpZiBhdWRpbyBkZWNvZGUgaXMgZGVmZXJyZWQgdW50aWwgdW5sb2NrXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZngoXG4gICAga2V5OiBFeGNsdWRlPGtleW9mIHR5cGVvZiBUUkFDS1MsICdiZ20nPixcbiAgICBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9XG4gICk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBEcmFmdExldmVsIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgRFJBRlRTOiBEcmFmdExldmVsW10gPSBbXG4gIHtcbiAgICBpZDogJ2NsaW1hdGUtc2NpZW5jZScsXG4gICAgbnVtYmVyOiAxLFxuICAgIGRvbWFpbjogJ0NsaW1hdGUgU2NpZW5jZScsXG4gICAgaGVhZGxpbmU6ICdBcmN0aWMgUGVybWFmcm9zdCAmIEF0bW9zcGhlcmljIE1ldGhhbmUnLFxuICAgIHRpbWVMaW1pdFNlY29uZHM6IDc1LFxuICAgIHRhcmdldENsYXJpdHk6IDgwLFxuICAgIHN0YXJ0aW5nQ2xhcml0eTogMjAsXG4gICAgZ3JlbWxpbkludGVydmFsU2Vjb25kczogMTIsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ0FzIGZyb3plbiBBcmN0aWMgcGVybWFmcm9zdCB0aGF3cywgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ2MxJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnICcgfSxcbiAgICAgIHsgdHlwZTogJ2Jsb2InLCBibG9iSWQ6ICdjMicgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJywgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ2MzJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGFjcm9zcyB0aGUgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ2M0JyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGFuZCBwcm9tcHRpbmcgY2xpbWF0b2xvZ2lzdHMgdG8gJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ2M1JyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIHNhdGVsbGl0ZSB0aGVybWFsIGxvZ3MuJyB9LFxuICAgIF0sXG4gICAgYmxvYnM6IHtcbiAgICAgIGMxOiB7XG4gICAgICAgIGlkOiAnYzEnLFxuICAgICAgICB2YWd1ZVRleHQ6ICd0aGUgc3R1ZmYnLFxuICAgICAgICBjYXRlZ29yeTogJ05vdW4gUGhyYXNlJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnYXRtb3NwaGVyaWMgbWV0aGFuZScsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdEb21haW4gTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdFeGFjdCBncmVlbmhvdXNlIGdhcyBpZGVudGlmaWVkIHdpdGggYWNhZGVtaWMgcHJlY2lzaW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MxLWInLFxuICAgICAgICAgICAgdGV4dDogJ3RyYXBwZWQgYWlyJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnQ2xlYXJlciB0aGFuIFwic3R1ZmZcIiwgYnV0IHN0aWxsIGxhY2tzIGNoZW1pY2FsIHNwZWNpZmljaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MxLWMnLFxuICAgICAgICAgICAgdGV4dDogJ3dlaXJkIGdhcycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDYXN1YWwgTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ1RvbyBpbmZvcm1hbCBmb3IgYSBzY2llbmNlIG1hZ2F6aW5lIGZlYXR1cmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnY29sZCBtaXN0JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ09mZi1Eb21haW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdJbmFjY3VyYXRlXHUyMDE0cGVybWFmcm9zdCByZWxlYXNlcyBtZXRoYW5lLCBub3QgbWlzdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAgYzI6IHtcbiAgICAgICAgaWQ6ICdjMicsXG4gICAgICAgIHZhZ3VlVGV4dDogJ3dlbnQgdXAgcmVhbGx5IGZhc3QnLFxuICAgICAgICBjYXRlZ29yeTogJ1ZlcmIgUGhyYXNlJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzItYScsXG4gICAgICAgICAgICB0ZXh0OiAnY2xpbWJlZCB1cCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ1NlcnZpY2VhYmxlIHZlcmIsIHRob3VnaCBsZXNzIGNvbmNpc2UgdGhhbiBzY2llbnRpZmljIGRpY3Rpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzItYicsXG4gICAgICAgICAgICB0ZXh0OiAnc3VyZ2VkIHJhcGlkbHknLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRXhhY3QgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdDcmlzcCwgYXV0aG9yaXRhdGl2ZSB2ZXJiIGNhcHR1cmluZyBzdWRkZW4gcmF0ZSBvZiBpbmNyZWFzZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMi1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdqdW1wZWQgYSBsb3QnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdWYWd1ZSBhbmQgY29udmVyc2F0aW9uYWxcdTIwMTRhdm9pZCBcImEgbG90XCIgaW4gYWNhZGVtaWMgcHJvc2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzItZCcsXG4gICAgICAgICAgICB0ZXh0OiAnZmxvYXRlZCBhd2F5JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ09mZi1Eb21haW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdEaWx1dGVzIHRoZSBtZWFzdXJlZCBzcGlrZSBpbiBjb25jZW50cmF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICBjMzoge1xuICAgICAgICBpZDogJ2MzJyxcbiAgICAgICAgdmFndWVUZXh0OiAnbWFraW5nIGJhZCB0aGluZ3MgaGFwcGVuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiIFBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzLWEnLFxuICAgICAgICAgICAgdGV4dDogJ2NhdXNpbmcgdHJvdWJsZScsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDYXN1YWwgUGhyYXNlJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnVG9vIHZhZ3VlXHUyMDE0c3BlY2lmeSB0aGUgbWVhc3VyYWJsZSBjbGltYXRlIGVmZmVjdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMy1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdyYWlzaW5nIHRlbXBlcmF0dXJlcycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ0FjY3VyYXRlLCB0aG91Z2ggXCJhY2NlbGVyYXRpbmcgd2FybWluZ1wiIGlzIG1vcmUgaW5jaXNpdmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzMtYycsXG4gICAgICAgICAgICB0ZXh0OiAnYWNjZWxlcmF0aW5nIHdhcm1pbmcnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRXhhY3QgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdEaXJlY3RseSBzdGF0ZXMgdGhlIGZlZWRiYWNrIGxvb3Agd2l0aCBwcmVjaXNpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzMtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnbWVzc2luZyB1cCB3ZWF0aGVyJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0NvbGxvcXVpYWwnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdTbGFuZ3kgcGhyYXNpbmcgdW5kZXJtaW5lcyBlZGl0b3JpYWwgYXV0aG9yaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICBjNDoge1xuICAgICAgICBpZDogJ2M0JyxcbiAgICAgICAgdmFndWVUZXh0OiAnYmlnIGNvbGQgYXJlYScsXG4gICAgICAgIGNhdGVnb3J5OiAnTm91biBQaHJhc2UnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNC1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdub3J0aGVybiB0dW5kcmEgYmlvbWUnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRG9tYWluIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogMTYsXG4gICAgICAgICAgICBub3RlOiAnRG9tYWluLXNwZWNpZmljIGVjb2xvZ2ljYWwgdGVybSByZXBsYWNlcyB2YWd1ZSBnZW9ncmFwaHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtYicsXG4gICAgICAgICAgICB0ZXh0OiAnZnJvemVuIGxhbmQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnR2VuZXJhbCBOb3VuJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdnb29kJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogOCxcbiAgICAgICAgICAgIG5vdGU6ICdSZWFkYWJsZSwgYnV0IG1pc3NlcyB0aGUgZWNvbG9naWNhbCBjbGFzc2lmaWNhdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjNC1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdzbm93eSBzcG90JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0Nhc3VhbCBOb3VuJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnRmFyIHRvbyBjYXN1YWwgZm9yIGEgdGVjaG5pY2FsIGNsaW1hdGUgYnJpZWYuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzQtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnaWN5IGJhY2t5YXJkJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0NvbGxvcXVpYWwnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdJbmZvcm1hbCBtZXRhcGhvciBjbGFzaGVzIHdpdGggc2NpZW50aWZpYyB0b25lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICBjNToge1xuICAgICAgICBpZDogJ2M1JyxcbiAgICAgICAgdmFndWVUZXh0OiAnbG9vayBjbG9zZWx5IGF0JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzUtYScsXG4gICAgICAgICAgICB0ZXh0OiAnY2hlY2sgb3V0JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0Nhc3VhbCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnQ29udmVyc2F0aW9uYWwgcGhyYXNhbCB2ZXJiXHUyMDE0bmVlZHMgYWNhZGVtaWMgcmlnb3IuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzUtYicsXG4gICAgICAgICAgICB0ZXh0OiAncmV2aWV3JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnU29saWQgY2hvaWNlLCB0aG91Z2ggXCJzY3J1dGluaXplXCIgY29udmV5cyBkZWVwZXIgYW5hbHlzaXMuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzUtYycsXG4gICAgICAgICAgICB0ZXh0OiAnZ2xhbmNlIG92ZXInLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnT2ZmLU1lYW5pbmcnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdNZWFucyB0aGUgb3Bwb3NpdGUgb2YgY2FyZWZ1bCBzY2llbnRpZmljIGluc3BlY3Rpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzUtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnc2NydXRpbml6ZScsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdFeGFjdCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ1NpbmdsZSBoaWdoLXByZWNpc2lvbiB2ZXJiIHJlcGxhY2VzIGEgMy13b3JkIGZpbGxlciBwaHJhc2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdhbmNpZW50LXJvbWUnLFxuICAgIG51bWJlcjogMixcbiAgICBkb21haW46ICdBbmNpZW50IFJvbWUnLFxuICAgIGhlYWRsaW5lOiAnRW5naW5lZXJpbmcgdGhlIEFxdWVkdWN0IE5ldHdvcmsnLFxuICAgIHRpbWVMaW1pdFNlY29uZHM6IDcyLFxuICAgIHRhcmdldENsYXJpdHk6IDgwLFxuICAgIHN0YXJ0aW5nQ2xhcml0eTogMjAsXG4gICAgZ3JlbWxpbkludGVydmFsU2Vjb25kczogMTEsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ1JvbWFuIGVuZ2luZWVycyAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAncjEnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgYXJjaGVkIHN0b25lIGNoYW5uZWxzIHRoYXQgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ3IyJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGZyZXNoIHNwcmluZyB3YXRlciBhY3Jvc3MgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ3IzJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIHRvIHNlcnZlIHRoZSAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAncjQnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcsIGhlbHBpbmcgdGhlIGVtcGlyZSAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAncjUnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgcHVibGljIHNhbml0YXRpb24uJyB9LFxuICAgIF0sXG4gICAgYmxvYnM6IHtcbiAgICAgIHIxOiB7XG4gICAgICAgIGlkOiAncjEnLFxuICAgICAgICB2YWd1ZVRleHQ6ICdwdXQgdG9nZXRoZXInLFxuICAgICAgICBjYXRlZ29yeTogJ1ZlcmInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMS1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdjb25zdHJ1Y3RlZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdFeGFjdCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ1ByZWNpc2UgYXJjaGl0ZWN0dXJhbCB2ZXJiIHN1aXRlZCB0byBtb251bWVudGFsIHN0b25ld29yay4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdidWlsdCB1cCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ0NsZWFyIG1lYW5pbmcsIGJ1dCBzbGlnaHRseSB3b3JkeSBjb21wYXJlZCB0byBcImNvbnN0cnVjdGVkXCIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncjEtYycsXG4gICAgICAgICAgICB0ZXh0OiAnc3RhY2tlZCB1cCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDYXN1YWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ092ZXJzaW1wbGlmaWVzIGNvbXBsZXggUm9tYW4gbWFzb25yeSBlbmdpbmVlcmluZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMS1kJyxcbiAgICAgICAgICAgIHRleHQ6ICd3aGlwcGVkIHVwJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0NvbGxvcXVpYWwnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdTb3VuZHMgbGlrZSBjb29raW5nIHJhdGhlciB0aGFuIGNpdmlsIGVuZ2luZWVyaW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICByMjoge1xuICAgICAgICBpZDogJ3IyJyxcbiAgICAgICAgdmFndWVUZXh0OiAnbW92ZWQnLFxuICAgICAgICBjYXRlZ29yeTogJ1ZlcmInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMi1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdwdXNoZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnSW5hY2N1cmF0ZScsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0FxdWVkdWN0cyByZWxpZWQgb24gZ3Jhdml0eSwgbm90IG1lY2hhbmljYWwgcHVzaGluZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMi1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdjYXJyaWVkJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnQWNjdXJhdGUsIHRob3VnaCBcImNvbnZleWVkXCIgaXMgdGhlIHRlY2huaWNhbCBoeWRyYXVsaWMgdGVybS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMi1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdjb252ZXllZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdFeGFjdCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ0V4YWN0IGVuZ2luZWVyaW5nIHZlcmIgZm9yIGNoYW5uZWxpbmcgd2F0ZXIgb3ZlciBkaXN0YW5jZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMi1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdkdW1wZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdJbXBsaWVzIGNhcmVsZXNzIGRpc3Bvc2FsIHJhdGhlciB0aGFuIGNvbnRyb2xsZWQgZmxvdy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAgcjM6IHtcbiAgICAgICAgaWQ6ICdyMycsXG4gICAgICAgIHZhZ3VlVGV4dDogJ2xvbmcgYnVtcHkgcGxhY2VzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdOb3VuIFBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3IzLWEnLFxuICAgICAgICAgICAgdGV4dDogJ3dpZGUgdmFsbGV5cycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ0NvbmNyZXRlIGltYWdlLCB0aG91Z2ggXCJleHBhbnNpdmUgdmFsbGV5c1wiIGNhcnJpZXMgc3Ryb25nZXIgdG9uZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMy1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdleHBhbnNpdmUgdmFsbGV5cycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdEb21haW4gTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdWaXZpZCwgZm9ybWFsIGdlb2dyYXBoaWMgcGhyYXNpbmcgd29ydGh5IG9mIGhpc3RvcnkgcHJvc2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncjMtYycsXG4gICAgICAgICAgICB0ZXh0OiAnYmlnIGRpcHMnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdUb28gaW5mb3JtYWwgZm9yIGhpc3RvcmljYWwgam91cm5hbGlzbS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyMy1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdmYXItb2ZmIGRpcnQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnVmFndWUgTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0ltcHJlY2lzZSBhbmQgYXdrd2FyZCBpbiBjb250ZXh0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICByNDoge1xuICAgICAgICBpZDogJ3I0JyxcbiAgICAgICAgdmFndWVUZXh0OiAnYmlnIGdyb3VwIG9mIGZvbGtzJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdOb3VuIFBocmFzZScsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3I0LWEnLFxuICAgICAgICAgICAgdGV4dDogJ2h1Z2UgY3Jvd2QnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdJbXBsaWVzIGEgdGVtcG9yYXJ5IGdhdGhlcmluZyBpbnN0ZWFkIG9mIGNpdHkgcmVzaWRlbnRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3I0LWInLFxuICAgICAgICAgICAgdGV4dDogJ2NpdHkgcmVzaWRlbnRzJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnUmVzcGVjdGFibGUgd29yZGluZzsgXCJ1cmJhbiBwb3B1bGFjZVwiIGVsZXZhdGVzIGhpc3RvcmljYWwgYXV0aG9yaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3I0LWMnLFxuICAgICAgICAgICAgdGV4dDogJ2xvY2FsIGd1eXMnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ29sbG9xdWlhbCcsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0ZhciB0b28gY2FzdWFsIGFuZCBleGNsdXNpb25hcnkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAncjQtZCcsXG4gICAgICAgICAgICB0ZXh0OiAndXJiYW4gcG9wdWxhY2UnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRG9tYWluIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogMTYsXG4gICAgICAgICAgICBub3RlOiAnRXhhY3QgaGlzdG9yaWNhbCB0ZXJtIGZvciB0aGUgY2l0aXplbnMgb2YgUm9tZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAgcjU6IHtcbiAgICAgICAgaWQ6ICdyNScsXG4gICAgICAgIHZhZ3VlVGV4dDogJ2tlZXAgdXAnLFxuICAgICAgICBjYXRlZ29yeTogJ1ZlcmInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyNS1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdzdXN0YWluJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0V4YWN0IFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogMTYsXG4gICAgICAgICAgICBub3RlOiAnQ29uY2lzZSBhY2FkZW1pYyB2ZXJiIGNhcHR1cmluZyBsb25nLXRlcm0gY2l2aWMgdXBrZWVwLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3I1LWInLFxuICAgICAgICAgICAgdGV4dDogJ21haW50YWluJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDEwLFxuICAgICAgICAgICAgbm90ZTogJ1N0cm9uZyBhbmQgY2xlYXIsIGp1c3Qgc2xpZ2h0bHkgbGVzcyBldm9jYXRpdmUgdGhhbiBcInN1c3RhaW5cIi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyNS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdoYW5nIG9udG8nLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdDb252ZXJzYXRpb25hbCBwaHJhc2luZyB3ZWFrZW5zIHRoZSBjbG9zaW5nIGNsYXVzZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdyNS1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdob2xkIGRvd24nLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnT2ZmLU1lYW5pbmcnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdEb2VzIG5vdCBmaXQgcHVibGljIGhlYWx0aCBpbmZyYXN0cnVjdHVyZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NlbGx1bGFyLWJpb2xvZ3knLFxuICAgIG51bWJlcjogMyxcbiAgICBkb21haW46ICdDZWxsdWxhciBCaW9sb2d5JyxcbiAgICBoZWFkbGluZTogJ01pdG9jaG9uZHJpYWwgRW5lcmd5IENvbnZlcnNpb24nLFxuICAgIHRpbWVMaW1pdFNlY29uZHM6IDcwLFxuICAgIHRhcmdldENsYXJpdHk6IDg1LFxuICAgIHN0YXJ0aW5nQ2xhcml0eTogMjAsXG4gICAgZ3JlbWxpbkludGVydmFsU2Vjb25kczogMTAsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ0luc2lkZSBldWthcnlvdGljIGNlbGxzLCBtaXRvY2hvbmRyaWEgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ2IxJyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIG51dHJpZW50IG1vbGVjdWxlcyB0byAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAnYjInIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgdXNhYmxlIEFUUCBmdWVsLCB3aGlsZSBmb2xkZWQgbWVtYnJhbmVzICcgfSxcbiAgICAgIHsgdHlwZTogJ2Jsb2InLCBibG9iSWQ6ICdiMycgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBpb24gbGVha2FnZSBhbmQgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ2I0JyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIGJpb2NoZW1pY2FsIGN1ZXMgdGhhdCAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAnYjUnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgdGlzc3VlIHJlcGFpci4nIH0sXG4gICAgXSxcbiAgICBibG9iczoge1xuICAgICAgYjE6IHtcbiAgICAgICAgaWQ6ICdiMScsXG4gICAgICAgIHZhZ3VlVGV4dDogJ2JyZWFrIGFwYXJ0JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjEtYScsXG4gICAgICAgICAgICB0ZXh0OiAnc21hc2ggdXAnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdUb28gdmlvbGVudCBhbmQgaW5mb3JtYWwgZm9yIGJpb2NoZW1pY2FsIHJlYWN0aW9ucy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiMS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdtZXRhYm9saXplJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0RvbWFpbiBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ0V4YWN0IGNlbGx1bGFyIGJpb2xvZ3kgdmVyYiBmb3IgY2hlbWljYWwgZW5lcmd5IGJyZWFrZG93bi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiMS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdwcm9jZXNzJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnQWNjdXJhdGUsIHlldCBnZW5lcmljIGNvbXBhcmVkIHRvIFwibWV0YWJvbGl6ZVwiLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2IxLWQnLFxuICAgICAgICAgICAgdGV4dDogJ2Nob3AgZG93bicsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdPZmYtRG9tYWluJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnVW5zY2llbnRpZmljIHBocmFzaW5nIGZvciBtb2xlY3VsYXIgcmVzcGlyYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIGIyOiB7XG4gICAgICAgIGlkOiAnYjInLFxuICAgICAgICB2YWd1ZVRleHQ6ICdtYWtlJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjItYScsXG4gICAgICAgICAgICB0ZXh0OiAncHJvZHVjZScsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ0FjY2VwdGFibGUsIHRob3VnaCBcInN5bnRoZXNpemVcIiBzcGVjaWZpZXMgYmlvY2hlbWljYWwgYXNzZW1ibHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjItYicsXG4gICAgICAgICAgICB0ZXh0OiAnY29vayB1cCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDb2xsb3F1aWFsJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnSW5mb3JtYWwgaWRpb20gZG9lcyBub3QgYmVsb25nIGluIGxhYiByZXBvcnRpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjItYycsXG4gICAgICAgICAgICB0ZXh0OiAnc3ludGhlc2l6ZScsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdEb21haW4gVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdFeGFjdCBiaW9jaGVtaWNhbCB2ZXJiIGZvciBjcmVhdGluZyBBVFAgbW9sZWN1bGVzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2IyLWQnLFxuICAgICAgICAgICAgdGV4dDogJ2hhbmQgb3V0JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ09mZi1NZWFuaW5nJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnRGVzY3JpYmVzIGRpc3RyaWJ1dGlvbiByYXRoZXIgdGhhbiBtb2xlY3VsYXIgY3JlYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIGIzOiB7XG4gICAgICAgIGlkOiAnYjMnLFxuICAgICAgICB2YWd1ZVRleHQ6ICdzdG9wJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjMtYScsXG4gICAgICAgICAgICB0ZXh0OiAnaW5oaWJpdCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdEb21haW4gVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdQcmVjaXNlIGJpb2xvZ2ljYWwgdGVybSBmb3IgcmVzdHJhaW5pbmcgdW53YW50ZWQgbGVha2FnZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiMy1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdibG9jaycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ0NsZWFyLCB0aG91Z2ggXCJpbmhpYml0XCIgcmVmbGVjdHMgcGh5c2lvbG9naWNhbCByZWd1bGF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2IzLWMnLFxuICAgICAgICAgICAgdGV4dDogJ2tpbGwgb2ZmJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ09mZi1NZWFuaW5nJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnSW9ucyBhcmUgbm90IGxpdmluZyBvcmdhbmlzbXMgdGhhdCBjYW4gYmUga2lsbGVkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2IzLWQnLFxuICAgICAgICAgICAgdGV4dDogJ3NodXQgdXAnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ29sbG9xdWlhbCcsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ1NsYW5neSBhbmQgaW5hY2N1cmF0ZSBpbiBhIGJpb2xvZ3kgY29udGV4dC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAgYjQ6IHtcbiAgICAgICAgaWQ6ICdiNCcsXG4gICAgICAgIHZhZ3VlVGV4dDogJ3NlbmQgb3V0JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjQtYScsXG4gICAgICAgICAgICB0ZXh0OiAndG9zcyBvdXQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdTdWdnZXN0cyBkaXNjYXJkaW5nIHdhc3RlIHJhdGhlciB0aGFuIHNpZ25hbGluZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiNC1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdyZWxlYXNlJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnR29vZCBiaW9sb2dpY2FsIHZlcmI7IFwidHJhbnNtaXRcIiBlbXBoYXNpemVzIHNpZ25hbCBkZWxpdmVyeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiNC1jJyxcbiAgICAgICAgICAgIHRleHQ6ICd5ZWxsIG91dCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDb2xsb3F1aWFsJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnQW50aHJvcG9tb3JwaGljIHNsYW5nIGJyZWFrcyBhY2FkZW1pYyB2b2ljZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiNC1kJyxcbiAgICAgICAgICAgIHRleHQ6ICd0cmFuc21pdCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdFeGFjdCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ0NyaXNwIHRlY2huaWNhbCB2ZXJiIGZvciBjZWxsdWxhciBzaWduYWwgcHJvcGFnYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIGI1OiB7XG4gICAgICAgIGlkOiAnYjUnLFxuICAgICAgICB2YWd1ZVRleHQ6ICdoZWxwJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjUtYScsXG4gICAgICAgICAgICB0ZXh0OiAnYXNzaXN0JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnUG9saXRlIGFuZCBjbGVhciwgdGhvdWdoIFwiZmFjaWxpdGF0ZVwiIGlzIG1vcmUgc2NpZW50aWZpYy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdiNS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdmYWNpbGl0YXRlJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0V4YWN0IFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogMTYsXG4gICAgICAgICAgICBub3RlOiAnSGlnaC1hdXRob3JpdHkgdmVyYiBmb3IgZW5hYmxpbmcgYSBiaW9sb2dpY2FsIHByb2Nlc3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjUtYycsXG4gICAgICAgICAgICB0ZXh0OiAncGl0Y2ggaW4gb24nLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ29sbG9xdWlhbCcsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0Nhc3VhbCBpZGlvbSBjbGFzaGVzIHdpdGggY2VsbHVsYXIgdGVybWlub2xvZ3kuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYjUtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnY2hlZXIgb24nLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnT2ZmLURvbWFpbicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ1BsYXlmdWwgbWV0YXBob3IgcmF0aGVyIHRoYW4gb2JqZWN0aXZlIHNjaWVuY2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGFjZS1leHBsb3JhdGlvbicsXG4gICAgbnVtYmVyOiA0LFxuICAgIGRvbWFpbjogJ1NwYWNlIEV4cGxvcmF0aW9uJyxcbiAgICBoZWFkbGluZTogJ09yYml0YWwgVGVsZW1ldHJ5ICYgRGVlcC1TcGFjZSBQcm9iZXMnLFxuICAgIHRpbWVMaW1pdFNlY29uZHM6IDY4LFxuICAgIHRhcmdldENsYXJpdHk6IDg1LFxuICAgIHN0YXJ0aW5nQ2xhcml0eTogMjAsXG4gICAgZ3JlbWxpbkludGVydmFsU2Vjb25kczogOS41LFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICdBcyB0aGUgZGVlcC1zcGFjZSBwcm9iZSAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAnczEnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgdGhlIHJpbmdlZCBnYXMgZ2lhbnQsIGJyYWtpbmcgdGhydXN0ZXJzICcgfSxcbiAgICAgIHsgdHlwZTogJ2Jsb2InLCBibG9iSWQ6ICdzMicgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyB0aGUgY3JhZnQgc28gb25ib2FyZCBzZW5zb3JzIGNvdWxkICcgfSxcbiAgICAgIHsgdHlwZTogJ2Jsb2InLCBibG9iSWQ6ICdzMycgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBjeWNsb25lIGJhbmRzIGFuZCAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAnczQnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ3M1JyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIHRvIG1pc3Npb24gY29udHJvbC4nIH0sXG4gICAgXSxcbiAgICBibG9iczoge1xuICAgICAgczE6IHtcbiAgICAgICAgaWQ6ICdzMScsXG4gICAgICAgIHZhZ3VlVGV4dDogJ2dvdCBjbG9zZSB0bycsXG4gICAgICAgIGNhdGVnb3J5OiAnVmVyYicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MxLWEnLFxuICAgICAgICAgICAgdGV4dDogJ2FwcHJvYWNoZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRXhhY3QgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdDbGVhbiBhZXJvc3BhY2UgdmVyYiByZXBsYWNpbmcgYSAzLXdvcmQgZmlsbGVyIHBocmFzZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzMS1iJyxcbiAgICAgICAgICAgIHRleHQ6ICduZWFyZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnR2VuZXJhbCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdnb29kJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogMTAsXG4gICAgICAgICAgICBub3RlOiAnQ29uY2lzZSwgdGhvdWdoIFwiYXBwcm9hY2hlZFwiIGlzIHN0YW5kYXJkIG1pc3Npb24gZGljdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzMS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdidW1wZWQgbmVhcicsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDYXN1YWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0ltcGxpZXMgYSBjb2xsaXNpb24gaGF6YXJkIHJhdGhlciB0aGFuIHBsYW5uZWQgdHJhamVjdG9yeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzMS1kJyxcbiAgICAgICAgICAgIHRleHQ6ICdodW5nIGFyb3VuZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDb2xsb3F1aWFsJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnVG9vIGluZm9ybWFsIGZvciBvcmJpdGFsIG1lY2hhbmljcyByZXBvcnRpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHMyOiB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICB2YWd1ZVRleHQ6ICdzbG93ZWQgZG93bicsXG4gICAgICAgIGNhdGVnb3J5OiAnVmVyYicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ2NoaWxsZWQgb3V0JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0NvbGxvcXVpYWwnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdTbGFuZ3kgcGhyYXNlIGhhcyBubyBwbGFjZSBpbiBhZXJvc3BhY2UgdGVsZW1ldHJ5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MyLWInLFxuICAgICAgICAgICAgdGV4dDogJ2JyYWtlZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ1JlcGVhdHMgXCJicmFraW5nXCIgZnJvbSB0aGUgc3ViamVjdDsgXCJkZWNlbGVyYXRlZFwiIHJlYWRzIGNsZWFuZXIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczItYycsXG4gICAgICAgICAgICB0ZXh0OiAnZGVjZWxlcmF0ZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRG9tYWluIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogMTYsXG4gICAgICAgICAgICBub3RlOiAnRXhhY3QgcGh5c2ljcyB2ZXJiIGZvciByZWR1Y2luZyBvcmJpdGFsIHZlbG9jaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MyLWQnLFxuICAgICAgICAgICAgdGV4dDogJ2RyYWdnZWQgYmFjaycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdJbmFjY3VyYXRlJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnU3VnZ2VzdHMgYXRtb3NwaGVyaWMgZHJhZyByYXRoZXIgdGhhbiB0aHJ1c3RlciBidXJuLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICBzMzoge1xuICAgICAgICBpZDogJ3MzJyxcbiAgICAgICAgdmFndWVUZXh0OiAndGFrZSBwaWN0dXJlcyBvZicsXG4gICAgICAgIGNhdGVnb3J5OiAnVmVyYicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLWEnLFxuICAgICAgICAgICAgdGV4dDogJ3NuYXAgcGljcyBvZicsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDYXN1YWwgUGhyYXNlJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnU291bmRzIGxpa2UgYSB2YWNhdGlvbiBwaG90byBpbnN0ZWFkIG9mIHBsYW5ldGFyeSBpbWFnaW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLWInLFxuICAgICAgICAgICAgdGV4dDogJ3JlY29yZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ1NvbGlkIGNob2ljZTsgXCJjYXB0dXJlXCIgcGFpcnMgbW9yZSBzaGFycGx5IHdpdGggaW1hZ2luZyBzZW5zb3JzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLWMnLFxuICAgICAgICAgICAgdGV4dDogJ2NhcHR1cmUnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRXhhY3QgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdDb25jaXNlIGltYWdpbmcgdmVyYiB3aXRoIGNyaXNwIGVkaXRvcmlhbCBjYWRlbmNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3MzLWQnLFxuICAgICAgICAgICAgdGV4dDogJ3N0YXJlIGF0JyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0NvbGxvcXVpYWwnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdJbmZvcm1hbCBhbmQgaW1wcmVjaXNlIGZvciBpbnN0cnVtZW50IGltYWdpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHM0OiB7XG4gICAgICAgIGlkOiAnczQnLFxuICAgICAgICB2YWd1ZVRleHQ6ICdzZW5kIGJhY2snLFxuICAgICAgICBjYXRlZ29yeTogJ1ZlcmInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzNC1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdtYWlsIGJhY2snLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnT2ZmLURvbWFpbicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0RlZXAtc3BhY2UgcHJvYmVzIHRyYW5zbWl0IHJhZGlvIHdhdmVzLCBub3QgbWFpbC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzNC1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdyZWxheScsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdEb21haW4gVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdFeGFjdCBjb21tdW5pY2F0aW9ucyB2ZXJiIGZvciBkZWVwLXNwYWNlIGFudGVubmEgbGlua3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczQtYycsXG4gICAgICAgICAgICB0ZXh0OiAnYmVhbSBob21lJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnRXZvY2F0aXZlLCB0aG91Z2ggc2xpZ2h0bHkgbGVzcyBmb3JtYWwgdGhhbiBcInJlbGF5XCIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczQtZCcsXG4gICAgICAgICAgICB0ZXh0OiAndGV4dCBvdmVyJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0NvbGxvcXVpYWwnLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdJbmZvcm1hbCBldmVyeWRheSBzbGFuZyBjbGFzaGVzIHdpdGggYWVyb3NwYWNlIHRvbmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHM1OiB7XG4gICAgICAgIGlkOiAnczUnLFxuICAgICAgICB2YWd1ZVRleHQ6ICdpbXBvcnRhbnQgaW5mbycsXG4gICAgICAgIGNhdGVnb3J5OiAnTm91biBQaHJhc2UnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzNS1hJyxcbiAgICAgICAgICAgIHRleHQ6ICd1c2VmdWwgZmFjdHMnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnR2VuZXJhbCBOb3VuJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdnb29kJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogOCxcbiAgICAgICAgICAgIG5vdGU6ICdVbmRlcnN0YW5kYWJsZSwgYnV0IG1pc3NlcyB0aGUgaW5zdHJ1bWVudC1ncmFkZSBkYXRhc2V0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3M1LWInLFxuICAgICAgICAgICAgdGV4dDogJ2Nvb2wgZGV0YWlscycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDYXN1YWwgTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ1RvbyBjYXN1YWwgZm9yIGEgdGVjaG5pY2FsIGFlcm9zcGFjZSByZXBvcnQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnczUtYycsXG4gICAgICAgICAgICB0ZXh0OiAnYmlnIGNsdWVzJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ1ZhZ3VlIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdTb3VuZHMgbGlrZSBhIG15c3Rlcnkgbm92ZWwgcmF0aGVyIHRoYW4gdGVsZW1ldHJ5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3M1LWQnLFxuICAgICAgICAgICAgdGV4dDogJ3NwZWN0cm9zY29waWMgZGF0YScsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdEb21haW4gTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdEb21haW4tZXhhY3Qgc2NpZW50aWZpYyBub3VuIGZvciBhdG1vc3BoZXJpYyBsaWdodCByZWFkaW5ncy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2luZHVzdHJpYWwtcmV2b2x1dGlvbicsXG4gICAgbnVtYmVyOiA1LFxuICAgIGRvbWFpbjogJ0luZHVzdHJpYWwgSGlzdG9yeScsXG4gICAgaGVhZGxpbmU6ICdTdGVhbSBQb3dlciAmIFVyYmFuIFRyYW5zZm9ybWF0aW9uJyxcbiAgICB0aW1lTGltaXRTZWNvbmRzOiA2NSxcbiAgICB0YXJnZXRDbGFyaXR5OiA4NSxcbiAgICBzdGFydGluZ0NsYXJpdHk6IDIwLFxuICAgIGdyZW1saW5JbnRlcnZhbFNlY29uZHM6IDksXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJ0NvYWwtZmlyZWQgc3RlYW0gZW5naW5lcyAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAnaTEnIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgY290dGFnZSB3b3Jrc2hvcHMgaW50byBtZWNoYW5pemVkIG1pbGxzLCB3aGljaCAnIH0sXG4gICAgICB7IHR5cGU6ICdibG9iJywgYmxvYklkOiAnaTInIH0sXG4gICAgICB7IHR5cGU6ICd0ZXh0JywgdmFsdWU6ICcgcnVyYWwgZmFtaWxpZXMgdG93YXJkICcgfSxcbiAgICAgIHsgdHlwZTogJ2Jsb2InLCBibG9iSWQ6ICdpMycgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBhbmQgJyB9LFxuICAgICAgeyB0eXBlOiAnYmxvYicsIGJsb2JJZDogJ2k0JyB9LFxuICAgICAgeyB0eXBlOiAndGV4dCcsIHZhbHVlOiAnIHN3ZWVwaW5nICcgfSxcbiAgICAgIHsgdHlwZTogJ2Jsb2InLCBibG9iSWQ6ICdpNScgfSxcbiAgICAgIHsgdHlwZTogJ3RleHQnLCB2YWx1ZTogJyBhY3Jvc3MgbmluZXRlZW50aC1jZW50dXJ5IEJyaXRhaW4uJyB9LFxuICAgIF0sXG4gICAgYmxvYnM6IHtcbiAgICAgIGkxOiB7XG4gICAgICAgIGlkOiAnaTEnLFxuICAgICAgICB2YWd1ZVRleHQ6ICdjaGFuZ2VkJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdWZXJiJyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaTEtYScsXG4gICAgICAgICAgICB0ZXh0OiAndHJhbnNmb3JtZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRXhhY3QgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZXhhY3QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAxNixcbiAgICAgICAgICAgIG5vdGU6ICdDYXB0dXJlcyBmdW5kYW1lbnRhbCBzdHJ1Y3R1cmFsIGNoYW5nZSB3aXRoIGhpc3RvcmljYWwgd2VpZ2h0LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2kxLWInLFxuICAgICAgICAgICAgdGV4dDogJ2FsdGVyZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnR2VuZXJhbCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdnb29kJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogOCxcbiAgICAgICAgICAgIG5vdGU6ICdBY2N1cmF0ZSwgdGhvdWdoIGl0IHVuZGVyc3RhdGVzIHRoZSBzY2FsZSBvZiBpbmR1c3RyaWFsaXphdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpMS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdzd2l0Y2hlZCB1cCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDb2xsb3F1aWFsJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnVG9vIGNhc3VhbCBmb3IgYSBoaXN0b3JpY2FsIGZlYXR1cmUuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaTEtZCcsXG4gICAgICAgICAgICB0ZXh0OiAnbWVzc2VkIHdpdGgnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ29sbG9xdWlhbCcsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ1ZhZ3VlIHNsYW5nIG9ic2N1cmVzIHRoZSBlY29ub21pYyBzaGlmdC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAgaTI6IHtcbiAgICAgICAgaWQ6ICdpMicsXG4gICAgICAgIHZhZ3VlVGV4dDogJ3B1c2hlZCcsXG4gICAgICAgIGNhdGVnb3J5OiAnVmVyYicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2kyLWEnLFxuICAgICAgICAgICAgdGV4dDogJ3Nob3ZlZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDYXN1YWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0ltcGxpZXMgcGh5c2ljYWwgam9zdGxpbmcgaW5zdGVhZCBvZiBlY29ub21pYyBtaWdyYXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaTItYicsXG4gICAgICAgICAgICB0ZXh0OiAnZHJldycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ0NsZWFyIGFuZCByZWFkYWJsZTsgXCJpbXBlbGxlZFwiIGhpZ2hsaWdodHMgZWNvbm9taWMgdXJnZW5jeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpMi1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdpbXBlbGxlZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdFeGFjdCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ0hpZ2gtcHJlY2lzaW9uIGhpc3RvcmljYWwgdmVyYiBmb3IgZHJpdmluZyBzb2NpYWwgbWlncmF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2kyLWQnLFxuICAgICAgICAgICAgdGV4dDogJ2RyYWdnZWQnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdPdmVybHkgaW5mb3JtYWwgZm9yIG9iamVjdGl2ZSBoaXN0b3JpY2FsIGFuYWx5c2lzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICBpMzoge1xuICAgICAgICBpZDogJ2kzJyxcbiAgICAgICAgdmFndWVUZXh0OiAnY3Jvd2RlZCBzcG90cycsXG4gICAgICAgIGNhdGVnb3J5OiAnTm91biBQaHJhc2UnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpMy1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdkZW5zZSB1cmJhbiBjZW50ZXJzJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0RvbWFpbiBOb3VuJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ0V4YWN0IGRlbW9ncmFwaGljIHRlcm0gZm9yIHJhcGlkbHkgaW5kdXN0cmlhbGl6aW5nIGNpdGllcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpMy1iJyxcbiAgICAgICAgICAgIHRleHQ6ICdidXN5IHRvd25zJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgTm91bicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnUmVhZGFibGUsIHRob3VnaCBsZXNzIHByZWNpc2UgYWJvdXQgcG9wdWxhdGlvbiBkZW5zaXR5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2kzLWMnLFxuICAgICAgICAgICAgdGV4dDogJ3BhY2tlZCBoYW5nb3V0cycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdDb2xsb3F1aWFsJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnQW5hY2hyb25pc3RpYyBzbGFuZyBjbGFzaGVzIHdpdGggbmluZXRlZW50aC1jZW50dXJ5IGhpc3RvcnkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaTMtZCcsXG4gICAgICAgICAgICB0ZXh0OiAndGlnaHQgY29ybmVycycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdWYWd1ZSBOb3VuJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnQW1iaWd1b3VzIGlkaW9tIG9ic2N1cmVzIHVyYmFuIG1pZ3JhdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAgaTQ6IHtcbiAgICAgICAgaWQ6ICdpNCcsXG4gICAgICAgIHZhZ3VlVGV4dDogJ2tpY2tlZCBvZmYnLFxuICAgICAgICBjYXRlZ29yeTogJ1ZlcmInLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpNC1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdzdGFydGVkIHVwJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ0dlbmVyYWwgVmVyYicsXG4gICAgICAgICAgICBxdWFsaXR5OiAnZ29vZCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDgsXG4gICAgICAgICAgICBub3RlOiAnQ2xlYXIsIHRob3VnaCBhIHNpbmdsZSB2aXZpZCB2ZXJiIGNhcnJpZXMgbW9yZSBhdXRob3JpdHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnaTQtYicsXG4gICAgICAgICAgICB0ZXh0OiAnaWduaXRlZCcsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdFeGFjdCBWZXJiJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICdleGFjdCcsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IDE2LFxuICAgICAgICAgICAgbm90ZTogJ0ZvcmNlZnVsIGFjYWRlbWljIHZlcmIgY2FwdHVyaW5nIHJhcGlkIHBvbGl0aWNhbCBtb21lbnR1bS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpNC1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdnb3QgZ29pbmcnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ2FzdWFsIFZlcmInLFxuICAgICAgICAgICAgcXVhbGl0eTogJ3dlYWsnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiAtNCxcbiAgICAgICAgICAgIG5vdGU6ICdXb3JkeSBhbmQgaW5mb3JtYWwgZmlsbGVyIHBocmFzZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpNC1kJyxcbiAgICAgICAgICAgIHRleHQ6ICd0b3NzZWQgYXJvdW5kJyxcbiAgICAgICAgICAgIHBhcnRPZlNwZWVjaDogJ09mZi1NZWFuaW5nJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnSW1wbGllcyBjYXN1YWwgZGViYXRlIHJhdGhlciB0aGFuIGVuYWN0ZWQgcmVmb3Jtcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAgaTU6IHtcbiAgICAgICAgaWQ6ICdpNScsXG4gICAgICAgIHZhZ3VlVGV4dDogJ25ldyBydWxlcycsXG4gICAgICAgIGNhdGVnb3J5OiAnTm91biBQaHJhc2UnLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpNS1hJyxcbiAgICAgICAgICAgIHRleHQ6ICdzdHJpY3QgZ3VpZGVsaW5lcycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdHZW5lcmFsIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2dvb2QnLFxuICAgICAgICAgICAgY2xhcml0eURlbHRhOiA4LFxuICAgICAgICAgICAgbm90ZTogJ0NsZWFyLCB0aG91Z2ggXCJsZWdpc2xhdGl2ZSByZWZvcm1zXCIgc3BlY2lmaWVzIHBhcmxpYW1lbnRhcnkgbGF3LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2k1LWInLFxuICAgICAgICAgICAgdGV4dDogJ3BhcGVyIG9yZGVycycsXG4gICAgICAgICAgICBwYXJ0T2ZTcGVlY2g6ICdWYWd1ZSBOb3VuJyxcbiAgICAgICAgICAgIHF1YWxpdHk6ICd3ZWFrJyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogLTQsXG4gICAgICAgICAgICBub3RlOiAnSW1wcmVjaXNlIHBocmFzaW5nIHdlYWtlbnMgdGhlIGhpc3RvcmljYWwgY29uY2x1c2lvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdpNS1jJyxcbiAgICAgICAgICAgIHRleHQ6ICdib3NzeSBsaW1pdHMnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnQ29sbG9xdWlhbCcsXG4gICAgICAgICAgICBxdWFsaXR5OiAnd2VhaycsXG4gICAgICAgICAgICBjbGFyaXR5RGVsdGE6IC00LFxuICAgICAgICAgICAgbm90ZTogJ0JpYXNlZCwgaW5mb3JtYWwgdG9uZSBmYWlscyBlZGl0b3JpYWwgc3RhbmRhcmRzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2k1LWQnLFxuICAgICAgICAgICAgdGV4dDogJ2xlZ2lzbGF0aXZlIHJlZm9ybXMnLFxuICAgICAgICAgICAgcGFydE9mU3BlZWNoOiAnRG9tYWluIE5vdW4nLFxuICAgICAgICAgICAgcXVhbGl0eTogJ2V4YWN0JyxcbiAgICAgICAgICAgIGNsYXJpdHlEZWx0YTogMTYsXG4gICAgICAgICAgICBub3RlOiAnRXhhY3QgY2l2aWMtaGlzdG9yeSB0ZXJtaW5vbG9neSBmb3IgbGFib3IgbGF3cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIH0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcblxuZXhwb3J0IGludGVyZmFjZSBMYWJTY2VuZUNhbGxiYWNrcyB7XG4gIG9uU3RlcDogKGR0U2Vjb25kczogbnVtYmVyKSA9PiB2b2lkO1xuICBvblJlYWR5OiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgQW1iaWVudE1vdGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrczogTGFiU2NlbmVDYWxsYmFja3M7XG4gIHByaXZhdGUgYmdJbWFnZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGVmdEdsb3c6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJpZ2h0R2xvdzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbW90ZXM6IEFtYmllbnRNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBjbGFyaXR5UmF0aW8gPSAwLjI7XG4gIHByaXZhdGUgZXNwcmVzc29BY3RpdmUgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IExhYlNjZW5lQ2FsbGJhY2tzKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9iZW5jaCcsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JlbmNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2NhbHBlbF9iYWRnZScsICdhc3NldHMvc3ByaXRlcy9zY2FscGVsX2JhZGdlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZXNwcmVzc29fY3VwJywgJ2Fzc2V0cy9zcHJpdGVzL2VzcHJlc3NvX2N1cC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3R5cG9fZ3JlbWxpbicsICdhc3NldHMvc3ByaXRlcy90eXBvX2dyZW1saW4ucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMgPSBbXTtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuXG4gICAgLy8gQ3JlYXRlIHRpbnkgc29mdCBnbG93IHRleHR1cmUgZm9yIHBhcnRpY2xlcyBpZiBub3QgYWxyZWFkeSBjcmVhdGVkXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc3BhcmtfZG90JykpIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLm1ha2UuZ3JhcGhpY3MoeyB4OiAwLCB5OiAwIH0pO1xuICAgICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKDgsIDgsIDcpO1xuICAgICAgZy5nZW5lcmF0ZVRleHR1cmUoJ3NwYXJrX2RvdCcsIDE2LCAxNik7XG4gICAgICBnLmRlc3Ryb3koKTtcbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgc21vb3RoIHJhZGlhbC1ncmFkaWVudCBnbG93IHRleHR1cmUgZm9yIGxhYiBmbGFza3MgKG5vIGhhcmQgZWRnZXMpXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc29mdF9yYWRpYWxfZ2xvdycpKSB7XG4gICAgICBjb25zdCBjYW52YXNUZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnc29mdF9yYWRpYWxfZ2xvdycsIDI1NiwgMjU2KTtcbiAgICAgIGlmIChjYW52YXNUZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gY2FudmFzVGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgxMjgsIDEyOCwgNCwgMTI4LCAxMjgsIDEyOCk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwyNTUsMjU1LDAuNjUpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDI1NSwyNTUsMjU1LDAuMjIpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwyNTUsMjU1LDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMjU2LCAyNTYpO1xuICAgICAgICBjYW52YXNUZXgucmVmcmVzaCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfYmVuY2gnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gU29mdCBhdG1vc3BoZXJpYyBnbG93cyBhbGlnbmVkIHRvIHRoZSBsYWIgZmxhc2tzIG9uIGxlZnQgJiByaWdodCBzaGVsdmVzXG4gICAgdGhpcy5sZWZ0R2xvdyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3NvZnRfcmFkaWFsX2dsb3cnKVxuICAgICAgLnNldFRpbnQoMHgzOGU4ZmYpXG4gICAgICAuc2V0QWxwaGEoMC4yNClcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgdGhpcy5yaWdodEdsb3cgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdzb2Z0X3JhZGlhbF9nbG93JylcbiAgICAgIC5zZXRUaW50KDB4ZmZiODRkKVxuICAgICAgLnNldEFscGhhKDAuMjQpXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXREZXB0aCgxKTtcblxuICAgIC8vIEZsb2F0aW5nIGVkaXRvcmlhbC1sYWIgZGF0YS9kdXN0IG1vdGVzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQgfHwgNzIwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgY29uc3QgaXNDeWFuID0gaSAlIDMgIT09IDA7XG4gICAgICBjb25zdCBhcmMgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgdyksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigwLCBoKSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS40LCAzLjIpLFxuICAgICAgICAgIGlzQ3lhbiA/IDB4MzhlOGZmIDogMHhmZmI4NGQsXG4gICAgICAgICAgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTgsIDAuNTUpXG4gICAgICAgIClcbiAgICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAgIC5zZXREZXB0aCgyKTtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHNwcml0ZTogYXJjLFxuICAgICAgICB2eDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0xMCwgMTApLFxuICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0xOCwgLTYpLFxuICAgICAgICBiYXNlQWxwaGE6IGFyYy5hbHBoYSxcbiAgICAgICAgcGhhc2U6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVhZHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCB7XG4gICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxLCB3aWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEsIGhlaWdodCk7XG5cbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLmJnSW1hZ2UudGV4dHVyZS5nZXRTb3VyY2VJbWFnZSgpIGFzIEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsO1xuICAgICAgY29uc3QgaW1nVyA9IHRleD8ud2lkdGggfHwgMjA0ODtcbiAgICAgIGNvbnN0IGltZ0ggPSB0ZXg/LmhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gaW1nVywgaCAvIGltZ0gpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBnbG93U2l6ZSA9IE1hdGgubWluKHcsIGgpICogMC42NTtcbiAgICBpZiAodGhpcy5sZWZ0R2xvdykge1xuICAgICAgdGhpcy5sZWZ0R2xvdy5zZXRQb3NpdGlvbih3ICogMC4wNiwgaCAqIDAuNTIpLnNldERpc3BsYXlTaXplKGdsb3dTaXplLCBnbG93U2l6ZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucmlnaHRHbG93KSB7XG4gICAgICB0aGlzLnJpZ2h0R2xvdy5zZXRQb3NpdGlvbih3ICogMC45NCwgaCAqIDAuNTIpLnNldERpc3BsYXlTaXplKGdsb3dTaXplLCBnbG93U2l6ZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldExhYk1vb2QoY2xhcml0eVJhdGlvOiBudW1iZXIsIGVzcHJlc3NvQWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jbGFyaXR5UmF0aW8gPSBQaGFzZXIuTWF0aC5DbGFtcChjbGFyaXR5UmF0aW8sIDAsIDEpO1xuICAgIHRoaXMuZXNwcmVzc29BY3RpdmUgPSBlc3ByZXNzb0FjdGl2ZTtcbiAgfVxuXG4gIHB1YmxpYyBlbWl0QnVyc3Qobm9ybVg6IG51bWJlciwgbm9ybVk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQgPSAxOCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zY2VuZS5pc0FjdGl2ZSgpKSByZXR1cm47XG4gICAgY29uc3QgeCA9IFBoYXNlci5NYXRoLkNsYW1wKG5vcm1YLCAwLjA1LCAwLjk1KSAqIHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkNsYW1wKG5vcm1ZLCAwLjA1LCAwLjk1KSAqIHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgY29uc3QgZW1pdHRlciA9IHRoaXMuYWRkLnBhcnRpY2xlcyh4LCB5LCAnc3BhcmtfZG90Jywge1xuICAgICAgc3BlZWQ6IHsgbWluOiA3MCwgbWF4OiAyMzAgfSxcbiAgICAgIGFuZ2xlOiB7IG1pbjogMCwgbWF4OiAzNjAgfSxcbiAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjc1LCBlbmQ6IDAgfSxcbiAgICAgIGFscGhhOiB7IHN0YXJ0OiAwLjk1LCBlbmQ6IDAgfSxcbiAgICAgIHRpbnQ6IGNvbG9yLFxuICAgICAgbGlmZXNwYW46IHsgbWluOiAzMjAsIG1heDogNjIwIH0sXG4gICAgICBibGVuZE1vZGU6ICdBREQnLFxuICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgIH0pO1xuICAgIGVtaXR0ZXIuc2V0RGVwdGgoMTApO1xuICAgIGVtaXR0ZXIuZXhwbG9kZShjb3VudCk7XG4gICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDc1MCwgKCkgPT4gZW1pdHRlci5kZXN0cm95KCkpO1xuICB9XG5cbiAgcHVibGljIHB1bHNlQ2FtZXJhKGludGVuc2l0eSA9IDAuMDA0LCBkdXJhdGlvbiA9IDEyMCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5zY2VuZS5pc0FjdGl2ZSgpIHx8ICF0aGlzLmNhbWVyYXM/Lm1haW4pIHJldHVybjtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZShkdXJhdGlvbiwgaW50ZW5zaXR5KTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aCB8fCAxMjgwO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodCB8fCA3MjA7XG5cbiAgICAvLyBCcmVhdGhpbmcgZmxhc2sgZ2xvdyBzY2FsZWQgYnkgY2xhcml0eSBwcm9ncmVzcyAmIGVzcHJlc3NvIGJvb3N0XG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAodGhpcy5lc3ByZXNzb0FjdGl2ZSA/IDUuMCA6IDIuMikpO1xuICAgIGlmICh0aGlzLmxlZnRHbG93KSB7XG4gICAgICB0aGlzLmxlZnRHbG93LnNldEFscGhhKDAuMTggKyB0aGlzLmNsYXJpdHlSYXRpbyAqIDAuMjIgKyBwdWxzZSAqIDAuMDgpO1xuICAgICAgdGhpcy5sZWZ0R2xvdy5zZXRUaW50KHRoaXMuZXNwcmVzc29BY3RpdmUgPyAweGZmYjg0ZCA6IDB4MzhlOGZmKTtcbiAgICB9XG4gICAgaWYgKHRoaXMucmlnaHRHbG93KSB7XG4gICAgICB0aGlzLnJpZ2h0R2xvdy5zZXRBbHBoYSgwLjE4ICsgdGhpcy5jbGFyaXR5UmF0aW8gKiAwLjIgKyAoMSAtIHB1bHNlKSAqIDAuMDgpO1xuICAgICAgdGhpcy5yaWdodEdsb3cuc2V0VGludCh0aGlzLmNsYXJpdHlSYXRpbyA+PSAwLjggPyAweDM0ZjVhOCA6IDB4ZmZiODRkKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgbS5zcHJpdGUueCArPSBtLnZ4ICogZHQ7XG4gICAgICBtLnNwcml0ZS55ICs9IG0udnkgKiBkdDtcbiAgICAgIG0uc3ByaXRlLmFscGhhID0gbS5iYXNlQWxwaGEgKiAoMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjUgKyBtLnBoYXNlKSk7XG4gICAgICBpZiAobS5zcHJpdGUueSA8IC0xMCkge1xuICAgICAgICBtLnNwcml0ZS55ID0gaCArIDEwO1xuICAgICAgICBtLnNwcml0ZS54ID0gUGhhc2VyLk1hdGguQmV0d2VlbigwLCB3KTtcbiAgICAgIH1cbiAgICAgIGlmIChtLnNwcml0ZS54IDwgLTEwKSBtLnNwcml0ZS54ID0gdyArIDEwO1xuICAgICAgaWYgKG0uc3ByaXRlLnggPiB3ICsgMTApIG0uc3ByaXRlLnggPSAtMTA7XG4gICAgfVxuXG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGVwKGR0KTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjbGFyaXR5X2NhdGFseXN0X3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGhpZ2hlc3REcmFmdEluZGV4OiAwLFxuICBkcmFmdEdyYWRlczoge30sXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFByb2dyZXNzKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgICByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUsIGRyYWZ0R3JhZGVzOiB7fSB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5oaWdoU2NvcmUpKSA6IDAsXG4gICAgICBoaWdoZXN0RHJhZnRJbmRleDogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0RHJhZnRJbmRleClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LmhpZ2hlc3REcmFmdEluZGV4KSlcbiAgICAgICAgOiAwLFxuICAgICAgZHJhZnRHcmFkZXM6XG4gICAgICAgIHJhdy5kcmFmdEdyYWRlcyAmJiB0eXBlb2YgcmF3LmRyYWZ0R3JhZGVzID09PSAnb2JqZWN0J1xuICAgICAgICAgID8geyAuLi5yYXcuZHJhZnRHcmFkZXMgfVxuICAgICAgICAgIDoge30sXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFLCBkcmFmdEdyYWRlczoge30gfTtcbiAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVByb2dyZXNzKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gR3JhY2VmdWwgbm8tb3AgaWYgc3RvcmFnZSB1bmF2YWlsYWJsZVxuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQmxvYkNob2ljZVJlY29yZCxcbiAgRHJhZnRMZXZlbCxcbiAgR3JlbWxpbkVudGl0eSxcbiAgUHVibGljR2FtZVN0YXRlLFxuICBTYXZlRGF0YSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFVJQWN0aW9ucyB7XG4gIG9uU3RhcnRHYW1lOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdEJsb2I6IChibG9iSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25DaG9vc2VPcHRpb246IChibG9iSWQ6IHN0cmluZywgb3B0aW9uSWQ6IHN0cmluZywgY2xpZW50WD86IG51bWJlciwgY2xpZW50WT86IG51bWJlcikgPT4gdm9pZDtcbiAgb25BY3RpdmF0ZUVzcHJlc3NvOiAoKSA9PiB2b2lkO1xuICBvblB1Ymxpc2hOb3c6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dERyYWZ0OiAoKSA9PiB2b2lkO1xuICBvblJldHJ5RHJhZnQ6ICgpID0+IHZvaWQ7XG4gIG9uUGxheUFnYWluOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uU3dhdEdyZW1saW46IChncmVtbGluSWQ6IHN0cmluZywgY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlSZW5kZXJDb250ZXh0IHtcbiAgc3RhdGU6IFB1YmxpY0dhbWVTdGF0ZTtcbiAgZHJhZnQ6IERyYWZ0TGV2ZWw7XG4gIGNob2ljZXM6IFJlY29yZDxzdHJpbmcsIEJsb2JDaG9pY2VSZWNvcmQ+O1xuICBmZWVkYmFja1RleHQ6IHN0cmluZztcbiAgZmVlZGJhY2tUb25lOiAnbmV1dHJhbCcgfCAnZXhhY3QnIHwgJ2dvb2QnIHwgJ3dlYWsnIHwgJ2luZm8nO1xuICBzYXZlRGF0YTogU2F2ZURhdGE7XG4gIGxhc3RHcmFkZTogc3RyaW5nO1xuICBsYXN0VGltZUJvbnVzOiBudW1iZXI7XG4gIGxhc3RNb3JwaGVkQmxvYklkOiBzdHJpbmcgfCBudWxsO1xufVxuXG5leHBvcnQgY2xhc3MgRWRpdG9yaWFsVUkge1xuICBwcml2YXRlIG92ZXJsYXlFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ3JlbWxpbkxheWVyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFjdGlvbnM6IFVJQWN0aW9ucztcbiAgcHJpdmF0ZSBncmVtbGluQnV0dG9ucyA9IG5ldyBNYXA8c3RyaW5nLCBIVE1MQnV0dG9uRWxlbWVudD4oKTtcbiAgcHJpdmF0ZSBsYXN0U2NyZWVuOiBzdHJpbmcgPSAnJztcblxuICBjb25zdHJ1Y3RvcihvdmVybGF5RWw6IEhUTUxFbGVtZW50LCBncmVtbGluTGF5ZXJFbDogSFRNTEVsZW1lbnQsIGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMub3ZlcmxheUVsID0gb3ZlcmxheUVsO1xuICAgIHRoaXMuZ3JlbWxpbkxheWVyRWwgPSBncmVtbGluTGF5ZXJFbDtcbiAgICB0aGlzLmFjdGlvbnMgPSBhY3Rpb25zO1xuICB9XG5cbiAgcHVibGljIGZvcm1hdE1pZG5pZ2h0Q2xvY2sodGltZVJlbWFpbmluZzogbnVtYmVyKTogc3RyaW5nIHtcbiAgICBjb25zdCBzZWNzTGVmdCA9IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aW1lUmVtYWluaW5nKSk7XG4gICAgaWYgKHNlY3NMZWZ0IDw9IDApIHJldHVybiAnMTI6MDA6MDAgQU0nO1xuICAgIGNvbnN0IHRvdGFsU2Vjc0JlZm9yZU1pZG5pZ2h0ID0gMTIgKiAzNjAwIC0gc2Vjc0xlZnQ7XG4gICAgY29uc3QgaG91cnMgPSBNYXRoLmZsb29yKHRvdGFsU2Vjc0JlZm9yZU1pZG5pZ2h0IC8gMzYwMCk7XG4gICAgY29uc3QgbWlucyA9IE1hdGguZmxvb3IoKHRvdGFsU2Vjc0JlZm9yZU1pZG5pZ2h0ICUgMzYwMCkgLyA2MCk7XG4gICAgY29uc3Qgc2VjcyA9IHRvdGFsU2Vjc0JlZm9yZU1pZG5pZ2h0ICUgNjA7XG4gICAgY29uc3QgcGFkID0gKG46IG51bWJlcikgPT4gU3RyaW5nKG4pLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgcmV0dXJuIGAke2hvdXJzfToke3BhZChtaW5zKX06JHtwYWQoc2Vjcyl9IFBNYDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoY3R4OiBVSVJlbmRlckNvbnRleHQpOiB2b2lkIHtcbiAgICBjb25zdCB7IHN0YXRlIH0gPSBjdHg7XG4gICAgdGhpcy5sYXN0U2NyZWVuID0gc3RhdGUuc2NyZWVuO1xuXG4gICAgaWYgKHN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5jbGVhckdyZW1saW5zKCk7XG4gICAgICB0aGlzLnJlbmRlclRpdGxlKGN0eCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJQbGF5aW5nSHVkKGN0eCk7XG5cbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAncHVibGlzaGVkJykge1xuICAgICAgdGhpcy5jbGVhckdyZW1saW5zKCk7XG4gICAgICB0aGlzLnJlbmRlclB1Ymxpc2hlZE1vZGFsKGN0eCwgZmFsc2UpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc2NyZWVuID09PSAndmljdG9yeScpIHtcbiAgICAgIHRoaXMuY2xlYXJHcmVtbGlucygpO1xuICAgICAgdGhpcy5yZW5kZXJQdWJsaXNoZWRNb2RhbChjdHgsIHRydWUpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLmNsZWFyR3JlbWxpbnMoKTtcbiAgICAgIHRoaXMucmVuZGVyTWlzc2VkRGVhZGxpbmVNb2RhbChjdHgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGUoY3R4OiBVSVJlbmRlckNvbnRleHQpOiB2b2lkIHtcbiAgICBjb25zdCB7IHNhdmVEYXRhIH0gPSBjdHg7XG4gICAgY29uc3QgcHVibGlzaGVkQ291bnQgPSBPYmplY3Qua2V5cyhzYXZlRGF0YS5kcmFmdEdyYWRlcykubGVuZ3RoO1xuXG4gICAgdGhpcy5vdmVybGF5RWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXNjcmVlblwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtY2FyZFwiPlxuICAgICAgICAgIDxpbWcgY2xhc3M9XCJ0aXRsZS1lbWJsZW1cIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9zY2FscGVsX2JhZGdlLnBuZ1wiIGFsdD1cIkNsYXJpdHkgQ2F0YWx5c3QgZW1ibGVtXCIgLz5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCI+RWRpdG9yaWFsIFByZWNpc2lvbiBMYWIgXHUwMEI3IE1pZG5pZ2h0IFByZXNzPC9kaXY+XG4gICAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPkNMQVJJVFkgQ0FUQUxZU1Q8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtcHJlbWlzZVwiPlxuICAgICAgICAgICAgVXBncmFkZSB2YWd1ZSBzY2llbmNlICZhbXA7IGhpc3RvcnkgZHJhZnRzIGludG8gY3Jpc3AgYWNhZGVtaWMgcHJlY2lzaW9uIGJlZm9yZSB0aGUgbWlkbmlnaHQgZGVhZGxpbmVcdTIwMTRhbmQgc3dhdCBhd2F5IHR5cG8gZ3JlbWxpbnMuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1tZXRhXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpdGxlLXBpbGxcIj41IEVkaXRvcmlhbCBEcmFmdHM8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpdGxlLXBpbGxcIj5CZXN0IFNjb3JlOiAke3NhdmVEYXRhLmhpZ2hTY29yZX08L3NwYW4+XG4gICAgICAgICAgICAke3B1Ymxpc2hlZENvdW50ID4gMCA/IGA8c3BhbiBjbGFzcz1cInRpdGxlLXBpbGxcIj5QdWJsaXNoZWQ6ICR7cHVibGlzaGVkQ291bnR9LzU8L3NwYW4+YCA6ICcnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJzdGFydC1idG5cIiBjbGFzcz1cInByaW1hcnktYnRuXCIgdHlwZT1cImJ1dHRvblwiPlN0YXJ0IEVkaXRpbmc8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3Qgc3RhcnRCdG4gPSB0aGlzLm92ZXJsYXlFbC5xdWVyeVNlbGVjdG9yKCcjc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgIHN0YXJ0QnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vblN0YXJ0R2FtZSgpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUGxheWluZ0h1ZChjdHg6IFVJUmVuZGVyQ29udGV4dCk6IHZvaWQge1xuICAgIGNvbnN0IHsgc3RhdGUsIGRyYWZ0LCBjaG9pY2VzLCBmZWVkYmFja1RleHQsIGZlZWRiYWNrVG9uZSwgbGFzdE1vcnBoZWRCbG9iSWQgfSA9IGN0eDtcbiAgICBjb25zdCBjbGFyaXR5UGN0ID0gTWF0aC5yb3VuZChzdGF0ZS5jbGFyaXR5KTtcbiAgICBjb25zdCBpc1B1YlJlYWR5ID0gY2xhcml0eVBjdCA+PSBzdGF0ZS50YXJnZXRDbGFyaXR5O1xuICAgIGNvbnN0IGNsb2NrQ2xhc3MgPVxuICAgICAgc3RhdGUuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPiAwXG4gICAgICAgID8gJ3Nsb3dlZCdcbiAgICAgICAgOiBzdGF0ZS50aW1lUmVtYWluaW5nIDw9IDEwXG4gICAgICAgICAgPyAnZGFuZ2VyJ1xuICAgICAgICAgIDogc3RhdGUudGltZVJlbWFpbmluZyA8PSAyMFxuICAgICAgICAgICAgPyAnd2FybidcbiAgICAgICAgICAgIDogJyc7XG5cbiAgICBjb25zdCBzZWxlY3RlZEJsb2IgPSBzdGF0ZS5zZWxlY3RlZEJsb2JJZCA/IGRyYWZ0LmJsb2JzW3N0YXRlLnNlbGVjdGVkQmxvYklkXSA6IG51bGw7XG4gICAgY29uc3Qgc2VsZWN0ZWRDaG9pY2UgPSBzdGF0ZS5zZWxlY3RlZEJsb2JJZCA/IGNob2ljZXNbc3RhdGUuc2VsZWN0ZWRCbG9iSWRdIDogdW5kZWZpbmVkO1xuXG4gICAgY29uc3QgcHJvc2VIdG1sID0gZHJhZnQuc2VnbWVudHNcbiAgICAgIC5tYXAoKHNlZykgPT4ge1xuICAgICAgICBpZiAoc2VnLnR5cGUgPT09ICd0ZXh0Jykge1xuICAgICAgICAgIHJldHVybiB0aGlzLmVzY2FwZUh0bWwoc2VnLnZhbHVlKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBibG9iID0gZHJhZnQuYmxvYnNbc2VnLmJsb2JJZF07XG4gICAgICAgIGNvbnN0IGNob2ljZSA9IGNob2ljZXNbc2VnLmJsb2JJZF07XG4gICAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzdGF0ZS5zZWxlY3RlZEJsb2JJZCA9PT0gc2VnLmJsb2JJZDtcbiAgICAgICAgY29uc3Qgc3RhdHVzQ2xhc3MgPSBjaG9pY2UgPyBjaG9pY2UucXVhbGl0eSA6ICd2YWd1ZSc7XG4gICAgICAgIGNvbnN0IG1vcnBoQ2xhc3MgPSBsYXN0TW9ycGhlZEJsb2JJZCA9PT0gc2VnLmJsb2JJZCA/ICdtb3JwaGluZycgOiAnJztcbiAgICAgICAgY29uc3QgZGlzcGxheVRleHQgPSBjaG9pY2UgPyBjaG9pY2UudGV4dCA6IGJsb2IudmFndWVUZXh0O1xuICAgICAgICByZXR1cm4gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwid29yZC1ibG9iICR7c3RhdHVzQ2xhc3N9ICR7aXNTZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ30gJHttb3JwaENsYXNzfVwiIGRhdGEtYmxvYi1pZD1cIiR7YmxvYi5pZH1cIj4ke3RoaXMuZXNjYXBlSHRtbChkaXNwbGF5VGV4dCl9PC9idXR0b24+YDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBvcHRpb25zSHRtbCA9IHNlbGVjdGVkQmxvYlxuICAgICAgPyBzZWxlY3RlZEJsb2Iub3B0aW9uc1xuICAgICAgICAgIC5tYXAoKG9wdCwgaWR4KSA9PiB7XG4gICAgICAgICAgICBjb25zdCBpc0Nob3NlbiA9IHNlbGVjdGVkQ2hvaWNlPy5vcHRpb25JZCA9PT0gb3B0LmlkO1xuICAgICAgICAgICAgY29uc3Qgc2hvd0JlYWNvbiA9IHN0YXRlLmVzcHJlc3NvQWN0aXZlUmVtYWluaW5nID4gMCAmJiBvcHQucXVhbGl0eSA9PT0gJ2V4YWN0JztcbiAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgICAgICB0eXBlPVwiYnV0dG9uXCJcbiAgICAgICAgICAgICAgICBjbGFzcz1cIm9wdGlvbi1jYXJkICR7aXNDaG9zZW4gPyAnY2hvc2VuJyA6ICcnfSAke3Nob3dCZWFjb24gPyAnZXNwcmVzc28taGludCcgOiAnJ31cIlxuICAgICAgICAgICAgICAgIGRhdGEtb3B0aW9uLWlkPVwiJHtvcHQuaWR9XCJcbiAgICAgICAgICAgICAgICBkYXRhLWJsb2ItaWQ9XCIke3NlbGVjdGVkQmxvYi5pZH1cIlxuICAgICAgICAgICAgICA+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJvcHRpb24td29yZFwiPiR7dGhpcy5lc2NhcGVIdG1sKG9wdC50ZXh0KX08L3NwYW4+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJvcHRpb24tc3ViXCI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj4ke3RoaXMuZXNjYXBlSHRtbChzZWxlY3RlZEJsb2IuY2F0ZWdvcnkpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgICR7c2hvd0JlYWNvbiA/IGA8c3BhbiBjbGFzcz1cIm9wdGlvbi1iZWFjb25cIj5cdTI2MDUgRVhBQ1Q8L3NwYW4+YCA6IGA8c3BhbiBjbGFzcz1cIm9wdGlvbi1rZXlcIj4ke2lkeCArIDF9PC9zcGFuPmB9XG4gICAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgfSlcbiAgICAgICAgICAuam9pbignJylcbiAgICAgIDogJyc7XG5cbiAgICBjb25zdCBlc3ByZXNzb0xhYmVsID1cbiAgICAgIHN0YXRlLmVzcHJlc3NvQWN0aXZlUmVtYWluaW5nID4gMFxuICAgICAgICA/IGAke01hdGguY2VpbChzdGF0ZS5lc3ByZXNzb0FjdGl2ZVJlbWFpbmluZyl9cyBTTE9XYFxuICAgICAgICA6IGAke3N0YXRlLmVzcHJlc3NvQ2hhcmdlc30vMiBSRUFEWWA7XG5cbiAgICB0aGlzLm92ZXJsYXlFbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZXNwcmVzc28tdmlnbmV0dGUgJHtzdGF0ZS5lc3ByZXNzb0FjdGl2ZVJlbWFpbmluZyA+IDAgPyAnYWN0aXZlJyA6ICcnfVwiPjwvZGl2PlxuXG4gICAgICA8aGVhZGVyIGNsYXNzPVwiaHVkLWJhciBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxlZnRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZHJhZnQtYmFkZ2VcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZHJhZnQtbnVtXCI+RFJBRlQgJHtzdGF0ZS5kcmFmdEluZGV4ICsgMX0vJHtzdGF0ZS5kcmFmdFRvdGFsfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZHJhZnQtZG9tYWluXCI+JHt0aGlzLmVzY2FwZUh0bWwoZHJhZnQuZG9tYWluKX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXBpbGxcIj5cbiAgICAgICAgICAgIDxzcGFuPlBUUyAke3N0YXRlLnNjb3JlfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RyZWFrLWNoaXAgJHtzdGF0ZS5zdHJlYWsgPj0gMyA/ICdob3QnIDogJyd9XCI+eCR7TWF0aC5tYXgoMSwgc3RhdGUuc3RyZWFrKX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjbGFyaXR5LW1ldGVyLXdyYXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2xhcml0eS1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2xhcml0eS1sYWJlbFwiPkNMQVJJVFkgJmFtcDsgQVVUSE9SSVRZPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjbGFyaXR5LXJlYWRvdXQgJHtpc1B1YlJlYWR5ID8gJ3JlYWR5JyA6ICcnfVwiPiR7Y2xhcml0eVBjdH0lIC8gJHtzdGF0ZS50YXJnZXRDbGFyaXR5fSUgUFVCPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjbGFyaXR5LXRyYWNrXCIgcm9sZT1cInByb2dyZXNzYmFyXCIgYXJpYS12YWx1ZW5vdz1cIiR7Y2xhcml0eVBjdH1cIiBhcmlhLXZhbHVlbWluPVwiMFwiIGFyaWEtdmFsdWVtYXg9XCIxMDBcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjbGFyaXR5LWZpbGxcIiBzdHlsZT1cIndpZHRoOiAke01hdGgubWluKDEwMCwgTWF0aC5tYXgoMCwgY2xhcml0eVBjdCkpfSVcIj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjbGFyaXR5LXRhcmdldC1waW5cIiBzdHlsZT1cImxlZnQ6ICR7c3RhdGUudGFyZ2V0Q2xhcml0eX0lXCI+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcmlnaHRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2xvY2stYm94ICR7Y2xvY2tDbGFzc31cIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2xvY2stbGFiZWxcIj5ERUFETElORSAxMjowMCBBTTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2xvY2stdGltZVwiPiR7dGhpcy5mb3JtYXRNaWRuaWdodENsb2NrKHN0YXRlLnRpbWVSZW1haW5pbmcpfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICBpZD1cImVzcHJlc3NvLWJ0blwiXG4gICAgICAgICAgICB0eXBlPVwiYnV0dG9uXCJcbiAgICAgICAgICAgIGNsYXNzPVwiZXNwcmVzc28tYnRuICR7c3RhdGUuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPiAwID8gJ2FjdGl2ZScgOiAnJ31cIlxuICAgICAgICAgICAgJHtzdGF0ZS5lc3ByZXNzb0NoYXJnZXMgPD0gMCAmJiBzdGF0ZS5lc3ByZXNzb0FjdGl2ZVJlbWFpbmluZyA8PSAwID8gJ2Rpc2FibGVkJyA6ICcnfVxuICAgICAgICAgICAgdGl0bGU9XCJFc3ByZXNzbyBCb29zdDogU2xvd3MgZGVhZGxpbmUgJiBoaWdobGlnaHRzIGJlc3QgbWF0Y2ggKEUpXCJcbiAgICAgICAgICA+XG4gICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL2VzcHJlc3NvX2N1cC5wbmdcIiBhbHQ9XCJFc3ByZXNzbyBCb29zdFwiIC8+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImVzcHJlc3NvLWluZm9cIj5cbiAgICAgICAgICAgICAgPHNwYW4+RVNQUkVTU088L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXNwcmVzc28tc3ViXCI+JHtlc3ByZXNzb0xhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGlkPVwibXV0ZS1idG5cIiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJpY29uLWJ0blwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgYXVkaW9cIj5cbiAgICAgICAgICAgICR7c3RhdGUubXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnfVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuXG4gICAgICA8bWFpbiBjbGFzcz1cInN0YWdlLWNlbnRlclwiPlxuICAgICAgICA8c2VjdGlvbiBjbGFzcz1cIm1hbnVzY3JpcHQtcGFuZWwgaW50ZXJhY3RpdmVcIiBhcmlhLWxhYmVsPVwiRWRpdG9yaWFsIERyYWZ0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1hbnVzY3JpcHQtaGVhZGVyXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibWFudXNjcmlwdC10aXRsZS1ncm91cFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIm1hbnVzY3JpcHQta2lja2VyXCI+RkVBVFVSRSBEUkFGVCBcdTAwQjcgJHt0aGlzLmVzY2FwZUh0bWwoZHJhZnQuZG9tYWluLnRvVXBwZXJDYXNlKCkpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibWFudXNjcmlwdC1oZWFkbGluZVwiPiR7dGhpcy5lc2NhcGVIdG1sKGRyYWZ0LmhlYWRsaW5lKX08L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBpc1B1YlJlYWR5XG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cInB1Ymxpc2gtbm93LWJ0blwiIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cInB1Ymxpc2gtbm93LWJ0blwiPlNlbmQgdG8gUHJlc3MgXHUyNzEzPC9idXR0b24+YFxuICAgICAgICAgICAgICAgIDogYDxzcGFuIGNsYXNzPVwibWFudXNjcmlwdC1wcm9ncmVzcy1jaGlwXCI+UmVmaW5lZCAke3N0YXRlLnJlcGxhY2VkQ291bnR9LyR7c3RhdGUudG90YWxCbG9ic308L3NwYW4+YFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxwIGNsYXNzPVwibWFudXNjcmlwdC1wcm9zZVwiPiR7cHJvc2VIdG1sfTwvcD5cbiAgICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay10b2FzdCAke2ZlZWRiYWNrVG9uZX1cIiByb2xlPVwic3RhdHVzXCIgYXJpYS1saXZlPVwicG9saXRlXCI+XG4gICAgICAgICAgJHt0aGlzLmVzY2FwZUh0bWwoZmVlZGJhY2tUZXh0KX1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L21haW4+XG5cbiAgICAgIDxzZWN0aW9uIGNsYXNzPVwicHJlY2lzaW9uLXRyYXkgaW50ZXJhY3RpdmVcIiBhcmlhLWxhYmVsPVwiUHJlY2lzaW9uIFdvcmQgVHJheVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidHJheS1oZWFkZXJcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyYXktdGFyZ2V0XCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBzZWxlY3RlZEJsb2JcbiAgICAgICAgICAgICAgICA/IGBQUkVDSVNJT04gU0NBTFBFTCBcdTAwQjcgUkVQTEFDSU5HIDxzdHJvbmc+XCIke3RoaXMuZXNjYXBlSHRtbChzZWxlY3RlZEJsb2IudmFndWVUZXh0KX1cIjwvc3Ryb25nPiAoJHt0aGlzLmVzY2FwZUh0bWwoc2VsZWN0ZWRCbG9iLmNhdGVnb3J5KX0pYFxuICAgICAgICAgICAgICAgIDogJ1RhcCBhbnkgaGlnaGxpZ2h0ZWQgcGhyYXNlIGFib3ZlIHRvIHJlZmluZSBpdHMgcHJlY2lzaW9uJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyYXktaGludFwiPiR7c3RhdGUuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPiAwID8gJ0VTUFJFU1NPIEFDVElWRSBcdTAwQjcgMC4zNVx1MDBENyBDTE9DSycgOiAnU3dhdCBncmVtbGlucyBcdTAwQjcgUmVhY2ggUHVibGljYXRpb24gUmFuZ2UnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0cmF5LW9wdGlvbnNcIj4ke29wdGlvbnNIdG1sfTwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuICAgIGA7XG5cbiAgICAvLyBXaXJlIGludGVyYWN0aXZlIGxpc3RlbmVyc1xuICAgIHRoaXMub3ZlcmxheUVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcud29yZC1ibG9iJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGJsb2JJZCA9IGJ0bi5kYXRhc2V0LmJsb2JJZDtcbiAgICAgICAgaWYgKGJsb2JJZCkgdGhpcy5hY3Rpb25zLm9uU2VsZWN0QmxvYihibG9iSWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm92ZXJsYXlFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLm9wdGlvbi1jYXJkJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZXYpID0+IHtcbiAgICAgICAgY29uc3QgYmxvYklkID0gYnRuLmRhdGFzZXQuYmxvYklkO1xuICAgICAgICBjb25zdCBvcHRpb25JZCA9IGJ0bi5kYXRhc2V0Lm9wdGlvbklkO1xuICAgICAgICBpZiAoYmxvYklkICYmIG9wdGlvbklkKSB7XG4gICAgICAgICAgdGhpcy5hY3Rpb25zLm9uQ2hvb3NlT3B0aW9uKGJsb2JJZCwgb3B0aW9uSWQsIGV2LmNsaWVudFgsIGV2LmNsaWVudFkpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMub3ZlcmxheUVsLnF1ZXJ5U2VsZWN0b3IoJyNlc3ByZXNzby1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25BY3RpdmF0ZUVzcHJlc3NvKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm92ZXJsYXlFbC5xdWVyeVNlbGVjdG9yKCcjbXV0ZS1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25Ub2dnbGVNdXRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm92ZXJsYXlFbC5xdWVyeVNlbGVjdG9yKCcjcHVibGlzaC1ub3ctYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uUHVibGlzaE5vdygpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJQdWJsaXNoZWRNb2RhbChjdHg6IFVJUmVuZGVyQ29udGV4dCwgaXNGaW5hbFZpY3Rvcnk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB7IHN0YXRlLCBkcmFmdCwgY2hvaWNlcywgbGFzdEdyYWRlLCBsYXN0VGltZUJvbnVzIH0gPSBjdHg7XG4gICAgY29uc3QgZmluYWxUZXh0ID0gZHJhZnQuc2VnbWVudHNcbiAgICAgIC5tYXAoKHNlZykgPT4ge1xuICAgICAgICBpZiAoc2VnLnR5cGUgPT09ICd0ZXh0JykgcmV0dXJuIHNlZy52YWx1ZTtcbiAgICAgICAgY29uc3QgY2hvaWNlID0gY2hvaWNlc1tzZWcuYmxvYklkXTtcbiAgICAgICAgcmV0dXJuIGNob2ljZSA/IGNob2ljZS50ZXh0IDogZHJhZnQuYmxvYnNbc2VnLmJsb2JJZF0udmFndWVUZXh0O1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IG1vZGFsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbW9kYWwuY2xhc3NOYW1lID0gJ21vZGFsLWJhY2tkcm9wJztcbiAgICBtb2RhbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBwdWJsaXNoZWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRvcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9kYWwtc3RhbXAgcHVibGlzaGVkXCI+JHtpc0ZpbmFsVmljdG9yeSA/ICdTUEVDSUFMIEVESVRJT04gQ09NUExFVEUnIDogJ1BVQkxJU0hFRCBPTiBUSU1FJ308L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJncmFkZS1iYWRnZVwiPiR7dGhpcy5lc2NhcGVIdG1sKGxhc3RHcmFkZSl9PC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke2lzRmluYWxWaWN0b3J5ID8gJ0FsbCA1IElzc3VlcyBTZW50IHRvIFByZXNzIScgOiBgJHt0aGlzLmVzY2FwZUh0bWwoZHJhZnQuZG9tYWluKX0gUHVibGlzaGVkIWB9PC9oMj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXN0YXRzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZS1sYWJlbFwiPkNMQVJJVFk8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGUtdmFsXCI+JHtNYXRoLnJvdW5kKHN0YXRlLmNsYXJpdHkpfSU8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlLWxhYmVsXCI+VElNRSBCT05VUzwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZS12YWxcIj4rJHtsYXN0VGltZUJvbnVzfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGUtbGFiZWxcIj5UT1RBTCBTQ09SRTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZS12YWxcIj4ke3N0YXRlLnNjb3JlfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWV4Y2VycHRcIj5cIiR7dGhpcy5lc2NhcGVIdG1sKGZpbmFsVGV4dCl9XCI8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWFjdGlvbnNcIj5cbiAgICAgICAgICAke1xuICAgICAgICAgICAgaXNGaW5hbFZpY3RvcnlcbiAgICAgICAgICAgICAgPyBgPGJ1dHRvbiBpZD1cInBsYXktYWdhaW4tYnRuXCIgdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG5cIj5FZGl0IE5ldyBJc3N1ZTwvYnV0dG9uPmBcbiAgICAgICAgICAgICAgOiBgPGJ1dHRvbiBpZD1cIm5leHQtZHJhZnQtYnRuXCIgdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicHJpbWFyeS1idG5cIj5OZXh0IERyYWZ0IFx1MjE5MjwvYnV0dG9uPmBcbiAgICAgICAgICB9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMub3ZlcmxheUVsLmFwcGVuZENoaWxkKG1vZGFsKTtcblxuICAgIG1vZGFsLnF1ZXJ5U2VsZWN0b3IoJyNuZXh0LWRyYWZ0LWJ0bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbk5leHREcmFmdCgpKTtcbiAgICBtb2RhbC5xdWVyeVNlbGVjdG9yKCcjcGxheS1hZ2Fpbi1idG4nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25QbGF5QWdhaW4oKSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck1pc3NlZERlYWRsaW5lTW9kYWwoY3R4OiBVSVJlbmRlckNvbnRleHQpOiB2b2lkIHtcbiAgICBjb25zdCB7IHN0YXRlLCBkcmFmdCB9ID0gY3R4O1xuICAgIGNvbnN0IG1vZGFsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbW9kYWwuY2xhc3NOYW1lID0gJ21vZGFsLWJhY2tkcm9wJztcbiAgICBtb2RhbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZCBtaXNzZWRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLXRvcFwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwibW9kYWwtc3RhbXAgbWlzc2VkXCI+MTI6MDA6MDAgQU0gXHUwMEI3IFBSRVNTIFNUT1BQRUQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPk1pc3NlZCBNaWRuaWdodCBEZWFkbGluZTwvaDI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1zdGF0c1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGUtbGFiZWxcIj5GSU5BTCBDTEFSSVRZPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlLXZhbFwiPiR7TWF0aC5yb3VuZChzdGF0ZS5jbGFyaXR5KX0lPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZS1sYWJlbFwiPlRBUkdFVDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtdGlsZS12YWxcIj4ke3N0YXRlLnRhcmdldENsYXJpdHl9JTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXRpbGUtbGFiZWxcIj5TV0FUVEVEPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC10aWxlLXZhbFwiPiR7c3RhdGUuc3dhdHRlZEdyZW1saW5zfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1wcmVtaXNlXCI+XG4gICAgICAgICAgRHJhZnQgJHtzdGF0ZS5kcmFmdEluZGV4ICsgMX0gKCR7dGhpcy5lc2NhcGVIdG1sKGRyYWZ0LmRvbWFpbil9KSBuZWVkZWQgJHtNYXRoLm1heCgwLCBzdGF0ZS50YXJnZXRDbGFyaXR5IC0gTWF0aC5yb3VuZChzdGF0ZS5jbGFyaXR5KSl9JSBtb3JlIENsYXJpdHkgdG8gY2xlYXIgcHVibGljYXRpb24gcmFuZ2UuIFVzZSBFc3ByZXNzbyBCb29zdCB0byBzbG93IHRoZSBjbG9jayFcbiAgICAgICAgPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gaWQ9XCJyZXRyeS1kcmFmdC1idG5cIiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWJ0blwiPlJldHJ5IERyYWZ0PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMub3ZlcmxheUVsLmFwcGVuZENoaWxkKG1vZGFsKTtcbiAgICBtb2RhbC5xdWVyeVNlbGVjdG9yKCcjcmV0cnktZHJhZnQtYnRuJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uUmV0cnlEcmFmdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jR3JlbWxpbnMoZ3JlbWxpbnM6IEdyZW1saW5FbnRpdHlbXSk6IHZvaWQge1xuICAgIGlmICh0aGlzLmxhc3RTY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5jbGVhckdyZW1saW5zKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlSWRzID0gbmV3IFNldChncmVtbGlucy5tYXAoKGcpID0+IGcuaWQpKTtcbiAgICBmb3IgKGNvbnN0IFtpZCwgYnRuXSBvZiB0aGlzLmdyZW1saW5CdXR0b25zLmVudHJpZXMoKSkge1xuICAgICAgaWYgKCFhY3RpdmVJZHMuaGFzKGlkKSkge1xuICAgICAgICBidG4ucmVtb3ZlKCk7XG4gICAgICAgIHRoaXMuZ3JlbWxpbkJ1dHRvbnMuZGVsZXRlKGlkKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGcgb2YgZ3JlbWxpbnMpIHtcbiAgICAgIGxldCBidG4gPSB0aGlzLmdyZW1saW5CdXR0b25zLmdldChnLmlkKTtcbiAgICAgIGlmICghYnRuKSB7XG4gICAgICAgIGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2dyZW1saW4tYnRuJztcbiAgICAgICAgYnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsICdTd2F0IFR5cG8gR3JlbWxpbicpO1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ3JlbWxpbi1zcHJpdGUtd3JhcFwiPjxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvdHlwb19ncmVtbGluLnBuZ1wiIGFsdD1cIlR5cG8gR3JlbWxpblwiIC8+PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ3JlbWxpbi10YWdcIj5TV0FUITwvc3Bhbj5cbiAgICAgICAgYDtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGV2KSA9PiB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBldi5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25Td2F0R3JlbWxpbihnLmlkLCBldi5jbGllbnRYLCBldi5jbGllbnRZKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZ3JlbWxpbkxheWVyRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgICAgdGhpcy5ncmVtbGluQnV0dG9ucy5zZXQoZy5pZCwgYnRuKTtcbiAgICAgIH1cbiAgICAgIGJ0bi5zdHlsZS5sZWZ0ID0gYCR7KGcueCAqIDEwMCkudG9GaXhlZCgyKX0lYDtcbiAgICAgIGJ0bi5zdHlsZS50b3AgPSBgJHsoZy55ICogMTAwKS50b0ZpeGVkKDIpfSVgO1xuICAgICAgY29uc3Qgd3JhcCA9IGJ0bi5xdWVyeVNlbGVjdG9yKCcuZ3JlbWxpbi1zcHJpdGUtd3JhcCcpIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgICAgIGlmICh3cmFwKSB7XG4gICAgICAgIHdyYXAuc3R5bGUudHJhbnNmb3JtID0gZy5mYWNpbmdMZWZ0ID8gJ3NjYWxlWCgtMSknIDogJ3NjYWxlWCgxKSc7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNwYXduRmxvYXRpbmdMYWJlbChub3JtWDogbnVtYmVyLCBub3JtWTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGlzSGl0ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGVsLmNsYXNzTmFtZSA9IGBncmVtbGluLXBvcC1sYWJlbCAke2lzSGl0ID8gJ2hpdCcgOiAnJ31gO1xuICAgIGVsLnRleHRDb250ZW50ID0gdGV4dDtcbiAgICBlbC5zdHlsZS5sZWZ0ID0gYCR7KG5vcm1YICogMTAwKS50b0ZpeGVkKDEpfSVgO1xuICAgIGVsLnN0eWxlLnRvcCA9IGAkeyhub3JtWSAqIDEwMCkudG9GaXhlZCgxKX0lYDtcbiAgICB0aGlzLmdyZW1saW5MYXllckVsLmFwcGVuZENoaWxkKGVsKTtcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiBlbC5yZW1vdmUoKSwgODgwKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhckdyZW1saW5zKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuZ3JlbWxpbkJ1dHRvbnMudmFsdWVzKCkpIHtcbiAgICAgIGJ0bi5yZW1vdmUoKTtcbiAgICB9XG4gICAgdGhpcy5ncmVtbGluQnV0dG9ucy5jbGVhcigpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUNsb2NrQW5kTWV0ZXJGYXN0KHN0YXRlOiBQdWJsaWNHYW1lU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5sYXN0U2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBjbG9ja1RpbWVFbCA9IHRoaXMub3ZlcmxheUVsLnF1ZXJ5U2VsZWN0b3IoJy5jbG9jay10aW1lJyk7XG4gICAgaWYgKGNsb2NrVGltZUVsKSB7XG4gICAgICBjbG9ja1RpbWVFbC50ZXh0Q29udGVudCA9IHRoaXMuZm9ybWF0TWlkbmlnaHRDbG9jayhzdGF0ZS50aW1lUmVtYWluaW5nKTtcbiAgICB9XG4gICAgY29uc3QgY2xvY2tCb3ggPSB0aGlzLm92ZXJsYXlFbC5xdWVyeVNlbGVjdG9yKCcuY2xvY2stYm94Jyk7XG4gICAgaWYgKGNsb2NrQm94KSB7XG4gICAgICBjbG9ja0JveC5jbGFzc0xpc3QudG9nZ2xlKCdzbG93ZWQnLCBzdGF0ZS5lc3ByZXNzb0FjdGl2ZVJlbWFpbmluZyA+IDApO1xuICAgICAgY2xvY2tCb3guY2xhc3NMaXN0LnRvZ2dsZSgnZGFuZ2VyJywgc3RhdGUuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPD0gMCAmJiBzdGF0ZS50aW1lUmVtYWluaW5nIDw9IDEwKTtcbiAgICAgIGNsb2NrQm94LmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAgICd3YXJuJyxcbiAgICAgICAgc3RhdGUuZXNwcmVzc29BY3RpdmVSZW1haW5pbmcgPD0gMCAmJiBzdGF0ZS50aW1lUmVtYWluaW5nID4gMTAgJiYgc3RhdGUudGltZVJlbWFpbmluZyA8PSAyMFxuICAgICAgKTtcbiAgICB9XG4gICAgY29uc3QgZXNwcmVzc29TdWIgPSB0aGlzLm92ZXJsYXlFbC5xdWVyeVNlbGVjdG9yKCcuZXNwcmVzc28tc3ViJyk7XG4gICAgaWYgKGVzcHJlc3NvU3ViKSB7XG4gICAgICBlc3ByZXNzb1N1Yi50ZXh0Q29udGVudCA9XG4gICAgICAgIHN0YXRlLmVzcHJlc3NvQWN0aXZlUmVtYWluaW5nID4gMFxuICAgICAgICAgID8gYCR7TWF0aC5jZWlsKHN0YXRlLmVzcHJlc3NvQWN0aXZlUmVtYWluaW5nKX1zIFNMT1dgXG4gICAgICAgICAgOiBgJHtzdGF0ZS5lc3ByZXNzb0NoYXJnZXN9LzIgUkVBRFlgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZXNjYXBlSHRtbChzdHI6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgcmV0dXJuIHN0clxuICAgICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAgIC5yZXBsYWNlKC88L2csICcmbHQ7JylcbiAgICAgIC5yZXBsYWNlKC8+L2csICcmZ3Q7JylcbiAgICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7Jyk7XG4gIH1cbn1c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O0FBQUEsWUFDUjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixXQUFXO0FBQUEsVUFDWCxVQUFVO0FBQUEsVUFDVixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLFFBQ0EsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osV0FBVztBQUFBLFVBQ1gsVUFBVTtBQUFBLFVBQ1YsU0FBUztBQUFBLFlBQ1A7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFdBQVc7QUFBQSxVQUNYLFVBQVU7QUFBQSxVQUNWLFNBQVM7QUFBQSxZQUNQO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixXQUFXO0FBQUEsVUFDWCxVQUFVO0FBQUEsVUFDVixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFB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QUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixXQUFXO0FBQUEsVUFDWCxVQUFVO0FBQUEsVUFDVixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1Ysa0JBQWtCO0FBQUEsTUFDbEIsZUFBZTtBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsd0JBQXdCO0FBQUEsTUFDeEIsVUFBVTtBQUFBLFFBQ1IsRUFBRSxNQUFNLFFBQVEsT0FBTyx5Q0FBeUM7QUFBQSxRQUNoRSxFQUFFLE1BQU0sUUFBUSxRQUFRLEtBQUs7QUFBQSxRQUM3QixFQUFFLE1BQU0sUUFBUSxPQUFPLDBCQUEwQjtBQUFBLFFBQ2pELEVBQUUsTUFBTSxRQUFRLFFBQVEsS0FBSztBQUFBLFFBQzdCLEVBQUUsTUFBTSxRQUFRLE9BQU8sNENBQTRDO0FBQUEsUUFDbkUsRUFBRSxNQUFNLFFBQVEsUUFBUSxLQUFLO0FBQUEsUUFDN0IsRUFBRSxNQUFNLFFBQVEsT0FBTyxvQkFBb0I7QUFBQSxRQUMzQyxFQUFFLE1BQU0sUUFBUSxRQUFRLEtBQUs7QUFBQSxRQUM3QixFQUFFLE1BQU0sUUFBUSxPQUFPLDBCQUEwQjtBQUFBLFFBQ2pELEVBQUUsTUFBTSxRQUFRLFFBQVEsS0FBSztBQUFBLFFBQzdCLEVBQUUsTUFBTSxRQUFRLE9BQU8sa0JBQWtCO0FBQUEsTUFDM0M7QUFBQSxNQUNBLE9BQU87QUFBQSxRQUNMLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFdBQVc7QUFBQSxVQUNYLFVBQVU7QUFBQSxVQUNWLFNBQVM7QUFBQSxZQUNQO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixXQUFXO0FBQUEsVUFDWCxVQUFVO0FBQUEsVUFDVixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLFFBQ0EsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osV0FBVztBQUFBLFVBQ1gsVUFBVTtBQUFBLFVBQ1YsU0FBUztBQUFBLFlBQ1A7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLElBQUk7QUFBQSxVQUNGLElBQUk7QUFBQSxVQUNKLFdBQVc7QUFBQSxVQUNYLFVBQVU7QUFBQSxVQUNWLFNBQVM7QUFBQSxZQUNQO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEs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TUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixXQUFXO0FBQUEsVUFDWCxVQUFVO0FBQUEsVUFDVixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLFFBQ0EsSUFBSTtBQUFBLFVBQ0YsSUFBSTtBQUFBLFVBQ0osV0FBVztBQUFBLFVBQ1gsVUFBVTtBQUFBLFVBQ1YsU0FBUztBQUFBLFlBQ1A7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0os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QUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFVBQ0Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxJQUFJO0FBQUEsVUFDRixJQUFJO0FBQUEsVUFDSixXQUFXO0FBQUEsVUFDWCxVQUFVO0FBQUEsVUFDVixTQUFTO0FBQUEsWUFDUDtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxZQUNBO0FBQUEsY0FDRSxJQUFJO0FBQUEsY0FDSixNQUFNO0FBQUEsY0FDTixjQUFjO0FBQUEsY0FDZCxTQUFTO0FBQUEsY0FDVCxjQUFjO0FBQUEsY0FDZCxNQUFNO0FBQUEsWUFDUjtBQUFBLFlBQ0E7QUFBQSxjQUNFLElBQUk7QUFBQSxjQUNKLE1BQU07QUFBQSxjQUNOLGNBQWM7QUFBQSxjQUNkLFNBQVM7QUFBQSxjQUNULGNBQWM7QUFBQSxjQUNkLE1BQU07QUFBQSxZQUNSO0FBQUEsWUFDQTtBQUFBLGNBQ0UsSUFBSTtBQUFBLGNBQ0osTUFBTTtBQUFBLGNBQ04sY0FBYztBQUFBLGNBQ2QsU0FBUztBQUFBLGNBQ1QsY0FBYztBQUFBLGNBQ2QsTUFBTTtBQUFBLFlBQ1I7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBLE1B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
