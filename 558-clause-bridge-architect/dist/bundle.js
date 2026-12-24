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

  // ../tmp/pf-build-phaser-shim-sRgDfa/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-sRgDfa/phaser-global-shim.cjs"(exports, module) {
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
  var AUDIO_MANIFEST = {
    bgm: "assets/audio/cad_studio_bgm.mp3",
    snap: "assets/audio/snap.wav",
    ui_click: "assets/audio/ui_click.wav",
    laser_scan: "assets/audio/laser_scan.wav",
    rumble: "assets/audio/rumble.wav",
    fracture: "assets/audio/fracture.wav",
    titanium_fuse: "assets/audio/titanium_fuse.wav",
    pass_fanfare: "assets/audio/pass_fanfare.wav",
    collapse: "assets/audio/collapse.wav"
  };
  var StudioAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "clause_bridge_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.manager.load(AUDIO_MANIFEST);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        if (this.loaded) {
          this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
        } else {
          void this.preload().then(() => {
            this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
          });
        }
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/blueprints.ts
  var CONNECTORS = {
    gap: {
      id: "gap",
      symbol: "GAP",
      renderedText: " [UNJOINED] ",
      label: "Unjoined Gap",
      shortDesc: "Choppy break (fails load!)"
    },
    comma: {
      id: "comma",
      symbol: ",",
      renderedText: ", ",
      label: "Comma",
      shortDesc: "After intro dependent clause"
    },
    semicolon: {
      id: "semicolon",
      symbol: ";",
      renderedText: "; ",
      label: "Semicolon",
      shortDesc: "Links 2 independent clauses"
    },
    comma_and: {
      id: "comma_and",
      symbol: ", and",
      renderedText: ", and ",
      label: ", + and",
      shortDesc: "FANBOYS addition"
    },
    comma_but: {
      id: "comma_but",
      symbol: ", but",
      renderedText: ", but ",
      label: ", + but",
      shortDesc: "FANBOYS contrast"
    },
    comma_so: {
      id: "comma_so",
      symbol: ", so",
      renderedText: ", so ",
      label: ", + so",
      shortDesc: "FANBOYS cause/effect"
    },
    comma_yet: {
      id: "comma_yet",
      symbol: ", yet",
      renderedText: ", yet ",
      label: ", + yet",
      shortDesc: "FANBOYS contrast"
    },
    none: {
      id: "none",
      symbol: "\u2205",
      renderedText: " ",
      label: "No Punctuation",
      shortDesc: "Before trailing dependent clause"
    }
  };
  var BRIDGE_CLASS_NAMES = {
    simple: "Simple",
    compound: "Compound",
    complex: "Complex",
    "compound-complex": "Compound-Complex"
  };
  var BLUEPRINTS = [
    // CLASS 1: SIMPLE (2 Blueprints)
    {
      id: "bp-01",
      index: 0,
      code: "BP-01",
      title: "Single-Girder Span",
      bridgeClass: "simple",
      classLabel: "CLASS 1 \u2022 SIMPLE",
      badgeName: "Simple Span Certified",
      loadBonus: 120,
      classifySentence: "The suspension cables carry the morning traffic across the river.",
      classifyHighlights: [
        { text: "The suspension cables carry the morning traffic across the river.", kind: "independent" }
      ],
      classifyExplanation: "One complete subject + predicate with no dependent clauses forms a Simple sentence.",
      goalPrompt: "Snap the solid Blue Independent Clause girder into Slot 1 (avoid the Amber fragment!).",
      slotTypes: ["independent"],
      expectedPieceIds: ["bp01-ind"],
      pieces: [
        {
          id: "bp01-dep-dist",
          type: "dependent",
          text: "Because the fog rolled over the steel towers",
          isDistractor: true
        },
        {
          id: "bp01-ind",
          type: "independent",
          text: "The steel arch supports the entire commuter railway"
        }
      ],
      joints: []
    },
    {
      id: "bp-02",
      index: 1,
      code: "BP-02",
      title: "Compound-Subject Beam",
      bridgeClass: "simple",
      classLabel: "CLASS 1 \u2022 SIMPLE",
      badgeName: "Solid Beam Master",
      loadBonus: 140,
      classifySentence: "Engineers and welders inspected the steel trusses before dawn.",
      classifyHighlights: [
        { text: "Engineers and welders inspected the steel trusses before dawn.", kind: "independent" }
      ],
      classifyExplanation: 'A compound subject ("Engineers and welders") inside one independent clause is still a Simple sentence.',
      goalPrompt: "Select the single complete Blue Independent Girder (even with two subjects, it is 1 Simple beam).",
      slotTypes: ["independent"],
      expectedPieceIds: ["bp02-ind"],
      pieces: [
        {
          id: "bp02-ind",
          type: "independent",
          text: "Surveyors and crane operators measured every girder accurately"
        },
        {
          id: "bp02-dep-dist",
          type: "dependent",
          text: "While the river barge passed underneath the center pier",
          isDistractor: true
        }
      ],
      joints: []
    },
    // CLASS 2: COMPOUND (2 Blueprints)
    {
      id: "bp-03",
      index: 2,
      code: "BP-03",
      title: "Twin-Girder Compound",
      bridgeClass: "compound",
      classLabel: "CLASS 2 \u2022 COMPOUND",
      badgeName: "FANBOYS Connector",
      loadBonus: 180,
      classifySentence: "The wind howled through the canyon, yet the steel deck held steady.",
      classifyHighlights: [
        { text: "The wind howled through the canyon", kind: "independent" },
        { text: ", yet ", kind: "punctuation" },
        { text: "the steel deck held steady.", kind: "independent" }
      ],
      classifyExplanation: 'Two independent clauses joined by a comma + FANBOYS (", yet") make a Compound sentence.',
      goalPrompt: 'Combine two choppy independent girders with ", but", ", yet", or ";" \u2014 never leave a GAP or bare comma!',
      slotTypes: ["independent", "independent"],
      expectedPieceIds: ["bp03-ind1", "bp03-ind2"],
      pieces: [
        {
          id: "bp03-ind1",
          type: "independent",
          text: "The storm struck at midnight"
        },
        {
          id: "bp03-ind2",
          type: "independent",
          text: "The bridge crew stayed on watch",
          lowerText: "the bridge crew stayed on watch"
        }
      ],
      joints: [
        {
          initialConnector: "gap",
          options: ["comma_but", "comma_yet", "semicolon", "comma", "gap"],
          validConnectors: ["comma_but", "comma_yet", "semicolon"]
        }
      ]
    },
    {
      id: "bp-04",
      index: 3,
      code: "BP-04",
      title: "Semicolon Truss Span",
      bridgeClass: "compound",
      classLabel: "CLASS 2 \u2022 COMPOUND",
      badgeName: "Splice Eliminator",
      loadBonus: 200,
      classifySentence: "The drawbridge rose for the freighter; traffic waited patiently behind the gate.",
      classifyHighlights: [
        { text: "The drawbridge rose for the freighter", kind: "independent" },
        { text: "; ", kind: "punctuation" },
        { text: "traffic waited patiently behind the gate.", kind: "independent" }
      ],
      classifyExplanation: 'Two closely related independent clauses joined by a semicolon (";") form a Compound sentence.',
      goalPrompt: 'Warning: Joint J1 starts with a comma splice (",")! Scan or Stress Test to repair it into Titanium.',
      slotTypes: ["independent", "independent"],
      expectedPieceIds: ["bp04-ind1", "bp04-ind2"],
      pieces: [
        {
          id: "bp04-ind1",
          type: "independent",
          text: "The cables tightened under the ballast load"
        },
        {
          id: "bp04-ind2",
          type: "independent",
          text: "The laser sensors recorded zero drift",
          lowerText: "the laser sensors recorded zero drift"
        }
      ],
      joints: [
        {
          initialConnector: "comma",
          // Pre-seeded comma splice for scan / fracture repair!
          options: ["semicolon", "comma_and", "comma", "none"],
          validConnectors: ["semicolon", "comma_and"]
        }
      ]
    },
    // CLASS 3: COMPLEX (2 Blueprints)
    {
      id: "bp-05",
      index: 4,
      code: "BP-05",
      title: "Leading Cantilever",
      bridgeClass: "complex",
      classLabel: "CLASS 3 \u2022 COMPLEX",
      badgeName: "Intro Comma Specialist",
      loadBonus: 220,
      classifySentence: "Although the fog hid the towers, the beacon guided every ferry.",
      classifyHighlights: [
        { text: "Although the fog hid the towers", kind: "dependent" },
        { text: ", ", kind: "punctuation" },
        { text: "the beacon guided every ferry.", kind: "independent" }
      ],
      classifyExplanation: "An introductory dependent clause followed by a comma and an independent clause is a Complex sentence.",
      goalPrompt: 'Snap the Amber Dependent bracket into Slot 1, Blue Independent girder into Slot 2, and use a comma (",") at J1.',
      slotTypes: ["dependent", "independent"],
      expectedPieceIds: ["bp05-dep", "bp05-ind"],
      pieces: [
        {
          id: "bp05-ind",
          type: "independent",
          text: "Engineers opened the floodgates immediately",
          lowerText: "engineers opened the floodgates immediately"
        },
        {
          id: "bp05-dep",
          type: "dependent",
          text: "Because the river rose rapidly"
        }
      ],
      joints: [
        {
          initialConnector: "none",
          // Missing intro comma -> fracture if not fixed!
          options: ["comma", "none", "semicolon", "comma_and"],
          validConnectors: ["comma"]
        }
      ]
    },
    {
      id: "bp-06",
      index: 5,
      code: "BP-06",
      title: "Trailing Cantilever",
      bridgeClass: "complex",
      classLabel: "CLASS 3 \u2022 COMPLEX",
      badgeName: "Clean Cantilever Pro",
      loadBonus: 240,
      classifySentence: "The inspectors cheered when the final bolt locked into place.",
      classifyHighlights: [
        { text: "The inspectors cheered", kind: "independent" },
        { text: " ", kind: "punctuation" },
        { text: "when the final bolt locked into place.", kind: "dependent" }
      ],
      classifyExplanation: "An independent clause followed directly by a dependent clause (no comma needed) is a Complex sentence.",
      goalPrompt: "Place Blue Independent in Slot 1 + Amber Dependent in Slot 2. Use \u2205 (No Punctuation) before a trailing dependent clause.",
      slotTypes: ["independent", "dependent"],
      expectedPieceIds: ["bp06-ind", "bp06-dep"],
      pieces: [
        {
          id: "bp06-dep",
          type: "dependent",
          text: "While the laser sensors tracked every beam",
          lowerText: "while the laser sensors tracked every beam"
        },
        {
          id: "bp06-ind",
          type: "independent",
          text: "The test rig crossed the center span"
        }
      ],
      joints: [
        {
          initialConnector: "semicolon",
          // Flawed semicolon before dependent clause!
          options: ["none", "comma", "semicolon", "gap"],
          validConnectors: ["none"]
        }
      ]
    },
    // CLASS 4: COMPOUND-COMPLEX (2 Blueprints)
    {
      id: "bp-07",
      index: 6,
      code: "BP-07",
      title: "Grand Compound-Complex",
      bridgeClass: "compound-complex",
      classLabel: "CLASS 4 \u2022 COMPOUND-COMPLEX",
      badgeName: "Grand Truss Architect",
      loadBonus: 280,
      classifySentence: "When the alarm sounded, the crew sealed the deck, and the cranes halted immediately.",
      classifyHighlights: [
        { text: "When the alarm sounded", kind: "dependent" },
        { text: ", ", kind: "punctuation" },
        { text: "the crew sealed the deck", kind: "independent" },
        { text: ", and ", kind: "punctuation" },
        { text: "the cranes halted immediately.", kind: "independent" }
      ],
      classifyExplanation: "One dependent clause + two independent clauses create a Compound-Complex sentence.",
      goalPrompt: "Build 3-span Compound-Complex: Amber Dependent [ , ] Blue Independent [ , and / ; ] Blue Independent.",
      slotTypes: ["dependent", "independent", "independent"],
      expectedPieceIds: ["bp07-dep", "bp07-ind1", "bp07-ind2"],
      pieces: [
        {
          id: "bp07-ind2",
          type: "independent",
          text: "The deck remained completely level",
          lowerText: "the deck remained completely level"
        },
        {
          id: "bp07-dep",
          type: "dependent",
          text: "Although the canyon winds surged"
        },
        {
          id: "bp07-ind1",
          type: "independent",
          text: "The main truss absorbed the force",
          lowerText: "the main truss absorbed the force"
        }
      ],
      joints: [
        {
          initialConnector: "comma",
          options: ["comma", "none", "semicolon", "comma_and"],
          validConnectors: ["comma"]
        },
        {
          initialConnector: "comma",
          // Comma splice waiting at J2!
          options: ["comma_and", "semicolon", "comma", "gap"],
          validConnectors: ["comma_and", "semicolon"]
        }
      ]
    },
    {
      id: "bp-08",
      index: 7,
      code: "BP-08",
      title: "Master Cantilever Viaduct",
      bridgeClass: "compound-complex",
      classLabel: "CLASS 4 \u2022 COMPOUND-COMPLEX",
      badgeName: "Master Prose Architect",
      loadBonus: 320,
      classifySentence: "The architect checked the tension readings, and the foreman logged the results before the rain arrived.",
      classifyHighlights: [
        { text: "The architect checked the tension readings", kind: "independent" },
        { text: ", and ", kind: "punctuation" },
        { text: "the foreman logged the results", kind: "independent" },
        { text: " ", kind: "punctuation" },
        { text: "before the rain arrived.", kind: "dependent" }
      ],
      classifyExplanation: 'Two independent clauses joined by ", and" plus a trailing dependent clause make a Compound-Complex sentence.',
      goalPrompt: "Final Viaduct: Blue Independent [ , so / ; ] Blue Independent [ \u2205 ] Amber Dependent.",
      slotTypes: ["independent", "independent", "dependent"],
      expectedPieceIds: ["bp08-ind1", "bp08-ind2", "bp08-dep"],
      pieces: [
        {
          id: "bp08-dep",
          type: "dependent",
          text: "Before the heavy convoy arrived",
          lowerText: "before the heavy convoy arrived"
        },
        {
          id: "bp08-ind1",
          type: "independent",
          text: "The lead architect revised the blueprint"
        },
        {
          id: "bp08-ind2",
          type: "independent",
          text: "The welders reinforced the piers",
          lowerText: "the welders reinforced the piers"
        }
      ],
      joints: [
        {
          initialConnector: "gap",
          options: ["comma_so", "semicolon", "comma", "gap"],
          validConnectors: ["comma_so", "semicolon"]
        },
        {
          initialConnector: "comma",
          // Unnecessary comma before trailing dependent clause!
          options: ["none", "comma", "semicolon", "gap"],
          validConnectors: ["none"]
        }
      ]
    }
  ];
  function getPieceById(bp, id) {
    if (!id) return null;
    return bp.pieces.find((p) => p.id === id) ?? null;
  }
  function formatClauseForSlot(piece, slotIndex) {
    if (slotIndex === 0) return piece.text;
    if (piece.lowerText) return piece.lowerText;
    return piece.text.charAt(0).toLowerCase() + piece.text.slice(1);
  }
  function evaluateSpan(bp, placedIds, jointConnectors) {
    const placedPieces = placedIds.map((id) => getPieceById(bp, id));
    const allSlotsFilled = placedPieces.every((p) => p !== null);
    const indCount = placedPieces.filter((p) => p?.type === "independent").length;
    const hasFragmentOnly = allSlotsFilled && indCount === 0;
    let wrongOrderOrDistractor = false;
    if (allSlotsFilled) {
      for (let i = 0; i < bp.slotTypes.length; i++) {
        const piece = placedPieces[i];
        if (!piece || piece.isDistractor || piece.type !== bp.slotTypes[i]) {
          wrongOrderOrDistractor = true;
          break;
        }
      }
    }
    const jointEvals = [];
    let hasUnjoinedGap = false;
    let firstFlawedJoint = -1;
    for (let j = 0; j < bp.joints.length; j++) {
      const conn = jointConnectors[j] ?? "gap";
      const leftPiece = placedPieces[j];
      const rightPiece = placedPieces[j + 1];
      const spec = bp.joints[j];
      if (!leftPiece || !rightPiece) {
        jointEvals.push({
          jointIndex: j,
          connector: conn,
          valid: false,
          isUnjoined: true,
          flawCode: "empty_slot",
          message: "EMPTY SPAN SLOT \u2014 Snap clause girders on both sides."
        });
        hasUnjoinedGap = true;
        continue;
      }
      if (conn === "gap") {
        hasUnjoinedGap = true;
        jointEvals.push({
          jointIndex: j,
          connector: conn,
          valid: false,
          isUnjoined: true,
          flawCode: "unjoined_choppy",
          message: "UNJOINED CHOPPY BREAK \u2014 Bridge will collapse without a valid connector!"
        });
        continue;
      }
      const isExpectedOrder = leftPiece.type === bp.slotTypes[j] && rightPiece.type === bp.slotTypes[j + 1];
      if (isExpectedOrder && spec.validConnectors.includes(conn)) {
        jointEvals.push({
          jointIndex: j,
          connector: conn,
          valid: true,
          isUnjoined: false,
          flawCode: "ok",
          message: "JOINT OK \u2014 Load-bearing punctuation verified."
        });
        continue;
      }
      let flawCode = "wrong_connector";
      let message = "STRUCTURAL FLAW \u2014 Select valid punctuation for this clause joint.";
      if (leftPiece.type === "independent" && rightPiece.type === "independent") {
        if (conn === "comma") {
          flawCode = "comma_splice";
          message = 'COMMA SPLICE! Two independent clauses need ", + FANBOYS" or ";".';
        } else if (conn === "none") {
          flawCode = "run_on";
          message = 'RUN-ON FUSED SENTENCE! Separate independent clauses with ", + FANBOYS" or ";".';
        }
      } else if (leftPiece.type === "dependent" && rightPiece.type === "independent") {
        if (conn === "none") {
          flawCode = "missing_intro_comma";
          message = 'MISSING COMMA! Place a comma (",") after an introductory dependent clause.';
        } else if (conn === "semicolon") {
          flawCode = "bad_semicolon";
          message = 'INVALID SEMICOLON! Semicolons only join two independent clauses; use ",".';
        } else {
          message = 'Use a simple comma (",") after an introductory dependent clause.';
        }
      } else if (leftPiece.type === "independent" && rightPiece.type === "dependent") {
        if (conn === "semicolon") {
          flawCode = "bad_semicolon";
          message = 'INVALID SEMICOLON! Never use ";" before a dependent clause; use \u2205 (None).';
        } else if (conn === "comma") {
          flawCode = "bad_trailing_comma";
          message = "UNNECESSARY COMMA! Trailing dependent clauses connect cleanly with \u2205 (No Punctuation).";
        }
      }
      if (firstFlawedJoint === -1) firstFlawedJoint = j;
      jointEvals.push({
        jointIndex: j,
        connector: conn,
        valid: false,
        isUnjoined: false,
        flawCode,
        message
      });
    }
    let collapseReason = null;
    if (!allSlotsFilled) {
      collapseReason = "INCOMPLETE SPAN \u2014 Snap all required clause girders before stress testing!";
    } else if (hasFragmentOnly) {
      collapseReason = "FRAGMENT COLLAPSE \u2014 A dependent clause cannot stand alone without a Blue Independent Girder!";
    } else if (wrongOrderOrDistractor) {
      collapseReason = "WRONG CLAUSE ORDER \u2014 Match each slot color (Blue = Independent, Amber = Dependent)!";
    } else if (hasUnjoinedGap) {
      collapseReason = "UNJOINED CHOPPY COLLAPSE \u2014 Choppy sentences left unjoined snapped under load!";
    }
    const allValid = collapseReason === null && jointEvals.every((e) => e.valid);
    return {
      allSlotsFilled,
      hasFragmentOnly,
      wrongOrderOrDistractor,
      hasUnjoinedGap,
      jointEvals,
      firstFlawedJoint,
      collapseReason,
      allValid
    };
  }

  // src/bridgeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var BridgeScene = class extends import_phaser.default.Scene {
    callbacks;
    blueprint = BLUEPRINTS[0];
    phase = "title";
    placedIds = [];
    jointConnectors = [];
    jointStates = [];
    selectedPieceId = null;
    scannerActive = false;
    // Layout geometry
    deckY = 300;
    spanLeftX = 160;
    spanRightX = 960;
    slotRects = [];
    jointPositions = [];
    // Graphics layers
    bgGfx;
    bridgeGfx;
    fxGfx;
    textLayer;
    truck;
    // Dynamic text labels rebuilt cleanly on state/layout change
    dynamicTexts = [];
    // Animation / simulation state
    elapsed = 0;
    scanProgress = 0;
    truckX = 80;
    truckY = 300;
    truckActive = false;
    truckSpeed = 240;
    truckTargetStopX = 0;
    truckOutcome = "none";
    truckFlawJoint = -1;
    truckFlawMsg = "";
    truckCollapseReason = "";
    truckRumbleCooldown = 0;
    passGlow = 0;
    shakeTime = 0;
    shakeIntensity = 0;
    particles = [];
    fallingGirders = [];
    isPaused = false;
    constructor() {
      super({ key: "BridgeScene" });
    }
    setCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      if (!this.textures.exists("test_truck")) {
        this.load.image("test_truck", "assets/sprites/test_truck.png");
      }
    }
    create() {
      this.elapsed = 0;
      this.particles = [];
      this.fallingGirders = [];
      this.dynamicTexts = [];
      this.bgGfx = this.add.graphics().setDepth(0);
      this.bridgeGfx = this.add.graphics().setDepth(10);
      this.textLayer = this.add.container(0, 0).setDepth(20);
      this.fxGfx = this.add.graphics().setDepth(35);
      this.truck = this.add.image(80, 300, "test_truck").setOrigin(0.5, 0.96).setDepth(25).setVisible(false);
      this.computeLayout();
      this.setupPointerInput();
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.rebuildStaticAndLabels();
    }
    handleResize = () => {
      if (!this.sys || !this.sys.isActive()) return;
      this.computeLayout();
      this.rebuildStaticAndLabels();
    };
    setupPointerInput() {
      this.input.on("pointerdown", (pointer) => {
        if (this.phase === "title" || this.phase === "classify" || this.phase === "testing") {
          return;
        }
        const px = pointer.x;
        const py = pointer.y;
        for (const jp of this.jointPositions) {
          const dist = Math.hypot(px - jp.x, py - jp.y);
          if (dist <= jp.radius + 14) {
            this.callbacks?.onJointClick(jp.index, jp.x, jp.y);
            return;
          }
        }
        if (this.phase === "assemble") {
          for (const sr of this.slotRects) {
            if (px >= sr.x && px <= sr.x + sr.w && py >= sr.y - 12 && py <= sr.y + sr.h + 12) {
              this.callbacks?.onSlotClick(sr.index);
              return;
            }
          }
        }
      });
    }
    /** Called by HTML drag-and-drop when dropping a piece onto the canvas. */
    getSlotIndexAtPoint(clientX, clientY) {
      const rect = this.game.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (const sr of this.slotRects) {
        if (x >= sr.x - 16 && x <= sr.x + sr.w + 16 && y >= sr.y - 40 && y <= sr.y + sr.h + 40) {
          return sr.index;
        }
      }
      return -1;
    }
    getJointScreenPosition(jointIndex) {
      const jp = this.jointPositions[jointIndex];
      if (!jp) return null;
      return { x: jp.x, y: jp.y };
    }
    syncState(params) {
      this.blueprint = params.blueprint;
      this.phase = params.phase;
      this.placedIds = [...params.placedIds];
      this.jointConnectors = [...params.jointConnectors];
      this.jointStates = [...params.jointStates];
      this.selectedPieceId = params.selectedPieceId;
      this.scannerActive = params.scannerActive;
      if (this.phase !== "collapsed") {
        this.fallingGirders = [];
      }
      if (this.phase !== "testing" && this.phase !== "fracture_repair" && this.phase !== "passed") {
        this.truckActive = false;
        this.truckOutcome = "none";
        if (this.truck) this.truck.setVisible(false);
      }
      if (this.phase === "passed") {
        this.passGlow = 1;
      } else if (this.phase === "assemble" || this.phase === "classify") {
        this.passGlow = 0;
      }
      if (this.sys?.isActive()) {
        this.computeLayout();
        this.rebuildStaticAndLabels();
      }
    }
    triggerSnapSparks(slotIndex, isIndependent) {
      const sr = this.slotRects[slotIndex];
      if (!sr) return;
      const color = isIndependent ? 6333946 : 16498468;
      this.spawnSparks(sr.cx, sr.cy, 16, color, 160);
    }
    triggerTitaniumFusion(jointIndex) {
      const jp = this.jointPositions[jointIndex];
      if (!jp) return;
      this.spawnSparks(jp.x, jp.y, 34, 16317180, 260);
      this.spawnSparks(jp.x, jp.y, 18, 3718648, 180);
      this.shakeTime = 0.22;
      this.shakeIntensity = 4;
    }
    startStressTestRun(evalResult) {
      this.computeLayout();
      this.fallingGirders = [];
      this.truckActive = true;
      this.truckX = Math.max(58, this.spanLeftX - 58);
      this.truckY = this.deckY;
      this.truckSpeed = Math.max(210, (this.spanRightX - this.spanLeftX) * 0.42);
      this.truckRumbleCooldown = 0;
      this.passGlow = 0;
      if (evalResult.collapseReason) {
        this.truckOutcome = "collapse";
        this.truckCollapseReason = evalResult.collapseReason;
        const gapJoint = evalResult.jointEvals.find((e) => e.isUnjoined);
        if (gapJoint && this.jointPositions[gapJoint.jointIndex]) {
          this.truckTargetStopX = this.jointPositions[gapJoint.jointIndex].x - 16;
        } else {
          this.truckTargetStopX = (this.spanLeftX + this.spanRightX) * 0.5;
        }
      } else if (evalResult.firstFlawedJoint !== -1) {
        this.truckOutcome = "fracture";
        this.truckFlawJoint = evalResult.firstFlawedJoint;
        this.truckFlawMsg = evalResult.jointEvals[evalResult.firstFlawedJoint]?.message ?? "STRESS FRACTURE \u2014 Repair punctuation joint!";
        const jp = this.jointPositions[this.truckFlawJoint];
        this.truckTargetStopX = jp ? jp.x - 36 : (this.spanLeftX + this.spanRightX) * 0.5;
      } else {
        this.truckOutcome = "pass";
        this.truckTargetStopX = Math.min(this.scale.width - 52, this.spanRightX + 64);
      }
      if (this.truck) {
        const scale = Math.min(0.76, Math.max(0.46, this.scale.width / 1600));
        this.truck.setScale(scale);
        this.truck.setPosition(this.truckX, this.truckY).setAngle(0).setVisible(true);
      }
      this.callbacks?.onPlaySfx("rumble");
    }
    resumeStressTestAfterRepair(evalResult) {
      this.truckActive = true;
      if (evalResult.firstFlawedJoint !== -1) {
        this.truckOutcome = "fracture";
        this.truckFlawJoint = evalResult.firstFlawedJoint;
        this.truckFlawMsg = evalResult.jointEvals[evalResult.firstFlawedJoint]?.message ?? "STRESS FRACTURE \u2014 Repair punctuation joint!";
        const jp = this.jointPositions[this.truckFlawJoint];
        this.truckTargetStopX = jp ? jp.x - 36 : (this.spanLeftX + this.spanRightX) * 0.5;
      } else {
        this.truckOutcome = "pass";
        this.truckTargetStopX = Math.min(this.scale.width - 52, this.spanRightX + 64);
      }
      this.callbacks?.onPlaySfx("rumble");
    }
    getTruckPosition() {
      return { x: Math.round(this.truckX), y: Math.round(this.truckY) };
    }
    setPaused(paused) {
      this.isPaused = paused;
    }
    /** Deterministic simulation step for window.game.sim(seconds). */
    stepSimulation(dtSeconds) {
      if (this.isPaused) return;
      const dt = Math.min(dtSeconds, 0.05);
      this.elapsed += dt;
      if (this.scannerActive || this.phase === "title") {
        this.scanProgress = (this.scanProgress + dt * 0.42) % 1;
      }
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      if (this.truckActive && this.phase === "testing") {
        this.truckX += this.truckSpeed * dt;
        this.truckRumbleCooldown -= dt;
        if (this.truckRumbleCooldown <= 0) {
          this.truckRumbleCooldown = 0.58;
          this.callbacks?.onPlaySfx("rumble");
        }
        const spanW = Math.max(1, this.spanRightX - this.spanLeftX);
        const norm = import_phaser.default.Math.Clamp((this.truckX - this.spanLeftX) / spanW, 0, 1);
        const sag = Math.sin(norm * Math.PI) * 5.5;
        this.truckY = this.deckY + sag + Math.sin(this.elapsed * 32) * 1.1;
        if (this.truckX >= this.truckTargetStopX) {
          this.truckX = this.truckTargetStopX;
          this.truckActive = false;
          if (this.truckOutcome === "collapse") {
            this.triggerCollapsePhysics();
            this.callbacks?.onPlaySfx("collapse");
            this.callbacks?.onCollapseHit(this.truckCollapseReason);
          } else if (this.truckOutcome === "fracture") {
            const jp = this.jointPositions[this.truckFlawJoint];
            if (jp) {
              this.spawnSparks(jp.x, jp.y, 26, 15680580, 210);
            }
            this.shakeTime = 0.35;
            this.shakeIntensity = 6;
            this.callbacks?.onPlaySfx("fracture");
            this.callbacks?.onFractureHit(this.truckFlawJoint, this.truckFlawMsg);
          } else if (this.truckOutcome === "pass") {
            this.passGlow = 1;
            for (const sr of this.slotRects) {
              this.spawnSparks(sr.cx, sr.cy, 14, 3462041, 170);
            }
            this.callbacks?.onPlaySfx("pass_fanfare");
            this.callbacks?.onStressTestPassed();
          }
        }
      }
      for (const fg of this.fallingGirders) {
        fg.vy += 680 * dt;
        fg.x += fg.vx * dt;
        fg.y += fg.vy * dt;
        fg.rot += fg.vrot * dt;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vy += 320 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      this.renderFrame();
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    triggerCollapsePhysics() {
      this.shakeTime = 0.45;
      this.shakeIntensity = 9;
      this.fallingGirders = [];
      for (let i = 0; i < this.slotRects.length; i++) {
        const sr = this.slotRects[i];
        const piece = getPieceById(this.blueprint, this.placedIds[i]);
        if (!piece) continue;
        this.fallingGirders.push({
          x: sr.cx,
          y: sr.cy,
          w: sr.w,
          h: sr.h,
          vx: (i % 2 === 0 ? -1 : 1) * (40 + i * 22),
          vy: -55,
          rot: 0,
          vrot: (i % 2 === 0 ? -1 : 1) * 1.45,
          isInd: piece.type === "independent"
        });
        this.spawnSparks(sr.cx, sr.cy, 18, 15680580, 220);
      }
      if (this.truck) {
        this.truck.setAngle(14);
      }
    }
    spawnSparks(x, y, count, color, speed) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 45,
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.8,
          size: 2 + Math.random() * 2.5,
          color
        });
      }
    }
    computeLayout() {
      const w = this.scale.width;
      const h = this.scale.height;
      const isCompact = h < 500 || w < 860;
      this.deckY = isCompact ? Math.round(h * 0.41) : Math.round(h * 0.44);
      const abutmentW = Math.max(76, Math.min(148, Math.round(w * 0.11)));
      this.spanLeftX = abutmentW;
      this.spanRightX = w - abutmentW;
      const slotsCount = this.phase === "title" ? 3 : this.blueprint.slotTypes.length;
      const jointGap = slotsCount > 1 ? isCompact ? 48 : 66 : 0;
      const totalSpanW = Math.max(220, this.spanRightX - this.spanLeftX - 24);
      const rawSlotW = (totalSpanW - jointGap * (slotsCount - 1)) / slotsCount;
      const slotW = Math.min(isCompact ? 300 : 420, Math.max(115, rawSlotW));
      const slotH = isCompact ? 54 : 74;
      const usedW = slotW * slotsCount + jointGap * (slotsCount - 1);
      const startX = (w - usedW) * 0.5;
      this.slotRects = [];
      this.jointPositions = [];
      for (let i = 0; i < slotsCount; i++) {
        const sx = startX + i * (slotW + jointGap);
        const sy = this.deckY;
        this.slotRects.push({
          index: i,
          x: sx,
          y: sy,
          w: slotW,
          h: slotH,
          cx: sx + slotW * 0.5,
          cy: sy + slotH * 0.5
        });
        if (i < slotsCount - 1) {
          this.jointPositions.push({
            index: i,
            x: sx + slotW + jointGap * 0.5,
            y: sy + slotH * 0.5,
            radius: isCompact ? 20 : 25
          });
        }
      }
    }
    rebuildStaticAndLabels() {
      for (const t of this.dynamicTexts) {
        t.destroy();
      }
      this.dynamicTexts = [];
      const w = this.scale.width;
      const h = this.scale.height;
      const isCompact = h < 500 || w < 860;
      const g = this.bgGfx;
      g.clear();
      g.fillStyle(463650, 1);
      g.fillRect(0, 0, w, h);
      const minor = 24;
      const major = 120;
      g.lineStyle(1, 1192532, 0.36);
      for (let x = 0; x <= w; x += minor) {
        g.lineBetween(x, 0, x, h);
      }
      for (let y = 0; y <= h; y += minor) {
        g.lineBetween(0, y, w, y);
      }
      g.lineStyle(1, 1985915, 0.52);
      for (let x = 0; x <= w; x += major) {
        g.lineBetween(x, 0, x, h);
      }
      for (let y = 0; y <= h; y += major) {
        g.lineBetween(0, y, w, y);
      }
      const waterY = Math.min(h - 90, this.deckY + (isCompact ? 96 : 138));
      g.fillStyle(664896, 0.72);
      g.fillRect(this.spanLeftX - 10, waterY, this.spanRightX - this.spanLeftX + 20, h - waterY);
      g.lineStyle(1.5, 3718648, 0.38);
      g.lineBetween(this.spanLeftX, waterY, this.spanRightX, waterY);
      const drawAbutment = (x0, x1, isLeft) => {
        const aw = x1 - x0;
        g.fillStyle(860471, 0.96);
        g.fillRect(x0, this.deckY, aw, h - this.deckY);
        g.lineStyle(2, 3718648, 0.72);
        g.strokeRect(x0, this.deckY, aw, h - this.deckY);
        g.lineStyle(1, 1985915, 0.45);
        for (let d = -h; d < aw + h; d += 18) {
          const lx0 = import_phaser.default.Math.Clamp(x0 + d, x0, x1);
          const ly0 = this.deckY + Math.max(0, -d);
          const lx1 = import_phaser.default.Math.Clamp(x0 + d + 60, x0, x1);
          const ly1 = Math.min(h, ly0 + 60);
          if (lx1 > lx0 && ly1 > ly0) {
            g.lineBetween(lx0, ly0, lx1, ly1);
          }
        }
        const pylonX = isLeft ? x1 - 24 : x0 + 24;
        const pylonTop = Math.max(54, this.deckY - (isCompact ? 76 : 112));
        g.fillStyle(1257292, 1);
        g.fillRect(pylonX - 8, pylonTop, 16, this.deckY - pylonTop);
        g.lineStyle(1.5, 8246268, 0.8);
        g.strokeRect(pylonX - 8, pylonTop, 16, this.deckY - pylonTop);
        g.lineStyle(1, 3718648, 0.25);
        for (let c = 1; c <= 3; c++) {
          const anchorX = isLeft ? x1 + c * 65 : x0 - c * 65;
          g.lineBetween(pylonX, pylonTop + 12 + c * 10, anchorX, this.deckY);
        }
      };
      drawAbutment(0, this.spanLeftX, true);
      drawAbutment(this.spanRightX, w, false);
      const dimY = this.deckY - (isCompact ? 34 : 52);
      g.lineStyle(1, 3718648, 0.42);
      g.lineBetween(this.spanLeftX, dimY, this.spanRightX, dimY);
      g.lineBetween(this.spanLeftX, dimY - 6, this.spanLeftX, dimY + 6);
      g.lineBetween(this.spanRightX, dimY - 6, this.spanRightX, dimY + 6);
      const spanMeters = this.slotRects.length * 40;
      this.addCadText(
        (this.spanLeftX + this.spanRightX) * 0.5,
        dimY - 11,
        `SPAN CLEARANCE: ${spanMeters}.0m  \u2022  ELEV +14.5m`,
        { fontFamily: "Space Mono", fontSize: isCompact ? "10px" : "11px", color: "#7dd3fc" },
        0.5,
        0.5
      );
      if (this.phase === "title") {
        const demoLabels = [
          { type: "dependent", txt: "Although the winds rose" },
          { type: "independent", txt: "the steel truss held firm" },
          { type: "independent", txt: "the span passed load test" }
        ];
        const demoJoints = [",", ", and"];
        for (let i = 0; i < this.slotRects.length; i++) {
          const sr = this.slotRects[i];
          const d = demoLabels[i];
          this.addCadText(
            sr.cx,
            sr.cy,
            d.txt,
            {
              fontFamily: "Chakra Petch",
              fontSize: isCompact ? "12px" : "14px",
              fontStyle: "bold",
              color: d.type === "independent" ? "#e0f2fe" : "#fef3c7",
              align: "center",
              wordWrap: { width: sr.w - 18 }
            },
            0.5,
            0.5
          );
        }
        for (let j = 0; j < this.jointPositions.length; j++) {
          const jp = this.jointPositions[j];
          this.addCadText(
            jp.x,
            jp.y,
            demoJoints[j],
            {
              fontFamily: "Space Mono",
              fontSize: isCompact ? "12px" : "14px",
              fontStyle: "bold",
              color: "#ffffff"
            },
            0.5,
            0.5
          );
        }
        return;
      }
      if (this.phase === "collapsed") {
        return;
      }
      const evalRes = evaluateSpan(this.blueprint, this.placedIds, this.jointConnectors);
      for (let i = 0; i < this.slotRects.length; i++) {
        const sr = this.slotRects[i];
        const expectedType = this.blueprint.slotTypes[i];
        const piece = getPieceById(this.blueprint, this.placedIds[i]);
        if (!piece) {
          this.addCadText(
            sr.cx,
            sr.cy - 9,
            `SLOT ${i + 1}`,
            {
              fontFamily: "Space Mono",
              fontSize: isCompact ? "11px" : "12px",
              color: expectedType === "independent" ? "#60a5fa" : "#fbbf24"
            },
            0.5,
            0.5
          );
          this.addCadText(
            sr.cx,
            sr.cy + 10,
            expectedType === "independent" ? "BLUE INDEPENDENT GIRDER" : "AMBER DEPENDENT BRACKET",
            {
              fontFamily: "Chakra Petch",
              fontSize: isCompact ? "10px" : "12px",
              fontStyle: "bold",
              color: expectedType === "independent" ? "#93c5fd" : "#fde68a",
              align: "center",
              wordWrap: { width: sr.w - 14 }
            },
            0.5,
            0.5
          );
        } else {
          const textStr = formatClauseForSlot(piece, i);
          this.addCadText(
            sr.cx,
            sr.cy - 2,
            textStr,
            {
              fontFamily: "Chakra Petch",
              fontSize: isCompact ? "12px" : "14px",
              fontStyle: "bold",
              color: piece.type === "independent" ? "#eff6ff" : "#fffbeb",
              align: "center",
              wordWrap: { width: sr.w - 20 }
            },
            0.5,
            0.5
          );
          const tag = piece.type === "independent" ? "INDEPENDENT" : "DEPENDENT";
          this.addCadText(
            sr.x + 10,
            sr.y + sr.h - 9,
            tag,
            {
              fontFamily: "Space Mono",
              fontSize: "9px",
              color: piece.type === "independent" ? "#93c5fd" : "#fcd34d"
            },
            0,
            0.5
          );
        }
      }
      for (let j = 0; j < this.jointPositions.length; j++) {
        const jp = this.jointPositions[j];
        const conn = this.jointConnectors[j] ?? "gap";
        const meta = CONNECTORS[conn];
        const state = this.jointStates[j] ?? "idle";
        const jEval = evalRes.jointEvals[j];
        this.addCadText(
          jp.x,
          jp.y,
          meta.symbol,
          {
            fontFamily: "Space Mono",
            fontSize: meta.symbol.length > 3 ? isCompact ? "10px" : "11px" : isCompact ? "13px" : "15px",
            fontStyle: "bold",
            color: state === "titanium" ? "#0f172a" : "#ffffff"
          },
          0.5,
          0.5
        );
        this.addCadText(
          jp.x,
          jp.y + jp.radius + 11,
          state === "titanium" ? "TITANIUM" : state === "fractured" ? "REPAIR!" : `J${j + 1}`,
          {
            fontFamily: "Space Mono",
            fontSize: "10px",
            fontStyle: "bold",
            color: state === "titanium" ? "#f8fafc" : state === "fractured" ? "#f87171" : "#7dd3fc"
          },
          0.5,
          0.5
        );
        if (this.scannerActive && jEval) {
          const shortTag = jEval.valid ? "\u2713 JOINT OK" : jEval.flawCode === "comma_splice" ? "\u2715 COMMA SPLICE" : jEval.flawCode === "unjoined_choppy" ? "\u2715 UNJOINED GAP" : jEval.flawCode === "missing_intro_comma" ? "\u2715 MISSING COMMA" : jEval.flawCode === "bad_trailing_comma" ? "\u2715 EXTRA COMMA" : jEval.flawCode === "bad_semicolon" ? "\u2715 BAD SEMICOLON" : "\u2715 FIX JOINT";
          this.addCadText(
            jp.x,
            this.deckY - (isCompact ? 16 : 22),
            shortTag,
            {
              fontFamily: "Space Mono",
              fontSize: isCompact ? "10px" : "11px",
              fontStyle: "bold",
              color: jEval.valid ? "#34d399" : "#fca5a5",
              backgroundColor: jEval.valid ? "rgba(6,78,59,0.9)" : "rgba(127,29,29,0.92)",
              padding: { x: 6, y: 2 }
            },
            0.5,
            0.5
          );
        }
      }
    }
    addCadText(x, y, text, style, ox = 0.5, oy = 0.5) {
      const t = this.add.text(x, y, text, style).setOrigin(ox, oy);
      this.textLayer.add(t);
      this.dynamicTexts.push(t);
      return t;
    }
    renderFrame() {
      const g = this.bridgeGfx;
      const fx = this.fxGfx;
      g.clear();
      fx.clear();
      let sxOff = 0;
      let syOff = 0;
      if (this.shakeTime > 0) {
        sxOff = (Math.random() - 0.5) * 2 * this.shakeIntensity;
        syOff = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      }
      const railColor = this.passGlow > 0 ? 3462041 : 3718648;
      g.lineStyle(3, railColor, 0.85);
      g.lineBetween(0, this.deckY + syOff, this.spanLeftX + sxOff, this.deckY + syOff);
      g.lineBetween(this.spanRightX + sxOff, this.deckY + syOff, this.scale.width, this.deckY + syOff);
      if (this.phase === "collapsed") {
        for (const fg of this.fallingGirders) {
          this.drawRotatedGirder(g, fg);
        }
      } else {
        for (let i = 0; i < this.slotRects.length; i++) {
          const sr = this.slotRects[i];
          const rx = sr.x + sxOff;
          const ry = sr.y + syOff;
          if (this.phase === "title") {
            const isInd = i !== 0;
            this.drawGirderBody(g, rx, ry, sr.w, sr.h, isInd, false, false);
            continue;
          }
          const expectedType = this.blueprint.slotTypes[i];
          const piece = getPieceById(this.blueprint, this.placedIds[i]);
          if (!piece) {
            const isIndSlot = expectedType === "independent";
            const outlineColor = isIndSlot ? 3718648 : 16498468;
            const highlight = this.selectedPieceId !== null;
            g.fillStyle(isIndSlot ? 730437 : 2890503, highlight ? 0.52 : 0.28);
            g.fillRoundedRect(rx, ry, sr.w, sr.h, 6);
            g.lineStyle(highlight ? 2.5 : 1.5, outlineColor, highlight ? 0.95 : 0.65);
            g.strokeRoundedRect(rx, ry, sr.w, sr.h, 6);
          } else {
            const isInd = piece.type === "independent";
            const isPassed = this.passGlow > 0;
            this.drawGirderBody(g, rx, ry, sr.w, sr.h, isInd, isPassed, false);
          }
        }
        for (let j = 0; j < this.jointPositions.length; j++) {
          const jp = this.jointPositions[j];
          const jx = jp.x + sxOff;
          const jy = jp.y + syOff;
          const r = jp.radius;
          const state = this.phase === "title" ? "ok" : this.jointStates[j] ?? "idle";
          g.lineStyle(4, state === "fractured" ? 15680580 : state === "titanium" ? 16317180 : railColor, 0.78);
          g.lineBetween(jx - r - 10, jy, jx + r + 10, jy);
          if (state === "fractured") {
            const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 10);
            g.fillStyle(8330525, 0.95);
            g.fillCircle(jx, jy, r);
            g.lineStyle(3, 15680580, 1);
            g.strokeCircle(jx, jy, r);
            g.lineStyle(2, 16281969, pulse);
            g.strokeCircle(jx, jy, r + 6 + pulse * 4);
            fx.lineStyle(2.5, 16729156, 1);
            fx.beginPath();
            fx.moveTo(jx - r - 6, jy - 18);
            fx.lineTo(jx - 5, jy - 4);
            fx.lineTo(jx + 7, jy + 3);
            fx.lineTo(jx + r + 8, jy + 20);
            fx.strokePath();
          } else if (state === "titanium") {
            const shimmer = 0.65 + 0.35 * Math.sin(this.elapsed * 5);
            g.fillStyle(14870768, 0.98);
            this.drawHexagon(g, jx, jy, r + 2, true);
            g.lineStyle(3, 16777215, 1);
            this.drawHexagon(g, jx, jy, r + 2, false);
            g.lineStyle(2, 3718648, shimmer * 0.75);
            this.drawHexagon(g, jx, jy, r + 7, false);
          } else if (this.passGlow > 0) {
            g.fillStyle(417606, 0.96);
            g.fillCircle(jx, jy, r);
            g.lineStyle(2.5, 3462041, 1);
            g.strokeCircle(jx, jy, r);
          } else {
            const conn = this.phase === "title" ? "comma_and" : this.jointConnectors[j] ?? "gap";
            const isGap = conn === "gap";
            g.fillStyle(isGap ? 3871257 : 994381, 0.96);
            g.fillCircle(jx, jy, r);
            g.lineStyle(2, isGap ? 16281969 : 3718648, 0.95);
            g.strokeCircle(jx, jy, r);
          }
        }
      }
      if (this.truck && this.truck.visible) {
        this.truck.setPosition(this.truckX + sxOff, this.truckY + syOff);
      }
      if (this.scannerActive || this.phase === "title") {
        const scanX = this.spanLeftX + (this.spanRightX - this.spanLeftX) * (0.5 - 0.5 * Math.cos(this.scanProgress * Math.PI * 2));
        const topY = this.deckY - 64;
        const botY = this.deckY + 96;
        fx.fillStyle(1096065, 0.12);
        fx.fillRect(scanX - 14, topY, 28, botY - topY);
        fx.lineStyle(2, 3462041, 0.92);
        fx.lineBetween(scanX, topY, scanX, botY);
        fx.fillStyle(7268279, 1);
        fx.fillCircle(scanX, topY, 4);
        fx.fillCircle(scanX, botY, 4);
      }
      for (const p of this.particles) {
        const alpha = import_phaser.default.Math.Clamp(p.life / p.maxLife, 0, 1);
        fx.fillStyle(p.color, alpha);
        fx.fillCircle(p.x, p.y, p.size * alpha + 0.5);
      }
    }
    drawGirderBody(g, x, y, w, h, isIndependent, isPassed, _isCollapsed) {
      const fill = isPassed ? 413243 : isIndependent ? 1061227 : 7025160;
      const stroke = isPassed ? 3462041 : isIndependent ? 3718648 : 16498468;
      const trussColor = isPassed ? 1096065 : isIndependent ? 2450411 : 14251782;
      g.fillStyle(fill, 0.94);
      g.fillRoundedRect(x, y, w, h, 5);
      g.lineStyle(1.5, trussColor, 0.42);
      const bays = Math.max(3, Math.floor(w / 54));
      const bayW = w / bays;
      for (let b = 0; b < bays; b++) {
        const bx0 = x + b * bayW;
        const bx1 = bx0 + bayW;
        g.lineBetween(bx0, y + h, bx0 + bayW * 0.5, y);
        g.lineBetween(bx0 + bayW * 0.5, y, bx1, y + h);
      }
      if (isIndependent) {
        g.fillStyle(stroke, 0.35);
        g.fillRect(x + 2, y, w - 4, 5);
        g.fillRect(x + 2, y + h - 5, w - 4, 5);
      } else {
        g.lineStyle(2, stroke, 0.72);
        g.lineBetween(x + 14, y + h, x + 36, y + h + 18);
        g.lineBetween(x + w - 14, y + h, x + w - 36, y + h + 18);
        g.lineBetween(x + 36, y + h + 18, x + w - 36, y + h + 18);
      }
      g.lineStyle(2.5, stroke, 0.98);
      g.strokeRoundedRect(x, y, w, h, 5);
      g.fillStyle(stroke, 0.9);
      g.fillCircle(x + 7, y + 7, 2);
      g.fillCircle(x + w - 7, y + 7, 2);
      g.fillCircle(x + 7, y + h - 7, 2);
      g.fillCircle(x + w - 7, y + h - 7, 2);
    }
    drawRotatedGirder(g, fg) {
      const cos = Math.cos(fg.rot);
      const sin = Math.sin(fg.rot);
      const hw = fg.w * 0.5;
      const hh = fg.h * 0.5;
      const pts = [
        { x: -hw, y: -hh },
        { x: hw, y: -hh },
        { x: hw, y: hh },
        { x: -hw, y: hh }
      ].map((p) => ({
        x: fg.x + p.x * cos - p.y * sin,
        y: fg.y + p.x * sin + p.y * cos
      }));
      g.fillStyle(fg.isInd ? 1061227 : 7025160, 0.88);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
      g.closePath();
      g.fillPath();
      g.lineStyle(2, 15680580, 0.95);
      g.strokePath();
    }
    drawHexagon(g, cx, cy, r, fill) {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i - Math.PI / 6;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      if (fill) g.fillPath();
      else g.strokePath();
    }
  };

  // src/ui.ts
  var StudioUI = class {
    cb;
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    hudTop = document.getElementById("hud-top");
    hudBpCode = document.getElementById("hud-bp-code");
    hudBpName = document.getElementById("hud-bp-name");
    hudBpClass = document.getElementById("hud-bp-class");
    hudLoad = document.getElementById("hud-load");
    hudBadges = document.getElementById("hud-badges");
    hudTitanium = document.getElementById("hud-titanium");
    btnScanTop = document.getElementById("btn-scan-top");
    btnBlueprints = document.getElementById("btn-blueprints");
    btnMute = document.getElementById("btn-mute");
    statusBanner = document.getElementById("status-banner");
    statusText = document.getElementById("status-text");
    statusCta = document.getElementById("status-cta");
    hudBottom = document.getElementById("hud-bottom");
    phaseClassify = document.getElementById("phase-classify");
    classifySentence = document.getElementById("classify-sentence");
    phaseAssemble = document.getElementById("phase-assemble");
    assembleGoal = document.getElementById("assemble-goal");
    assembledSentence = document.getElementById("assembled-sentence");
    pieceTray = document.getElementById("piece-tray");
    btnResetSpan = document.getElementById("btn-reset-span");
    btnStressTest = document.getElementById("btn-stress-test");
    jointPopover = document.getElementById("joint-popover");
    popoverLabel = document.getElementById("popover-label");
    popoverOptions = document.getElementById("popover-options");
    popoverClose = document.getElementById("popover-close");
    modalOverlay = document.getElementById("modal-overlay");
    modalKicker = document.getElementById("modal-kicker");
    modalTitle = document.getElementById("modal-title");
    modalDesc = document.getElementById("modal-desc");
    modalBpGrid = document.getElementById("modal-bp-grid");
    btnModalClose = document.getElementById("btn-modal-close");
    activePopoverJoint = -1;
    statusCtaMode = "none";
    constructor(callbacks) {
      this.cb = callbacks;
      this.bindEvents();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => this.cb.onStartNew());
      this.btnContinue.addEventListener("click", () => this.cb.onContinue());
      const classifyBtns = this.phaseClassify.querySelectorAll(".classify-btn");
      classifyBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const cls = btn.dataset.class;
          if (cls) this.cb.onClassifyAnswer(cls);
        });
      });
      this.btnScanTop.addEventListener("click", () => this.cb.onToggleScanner());
      this.btnResetSpan.addEventListener("click", () => this.cb.onResetSpan());
      this.btnStressTest.addEventListener("click", () => this.cb.onRunStressTest());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.statusCta.addEventListener("click", () => {
        if (this.statusCtaMode === "next") this.cb.onNextBlueprint();
        else if (this.statusCtaMode === "retry") this.cb.onResetSpan();
      });
      this.popoverClose.addEventListener("click", () => this.closeJointPopover());
      this.btnBlueprints.addEventListener("click", () => {
        this.modalOverlay.classList.add("open");
      });
      this.btnModalClose.addEventListener("click", () => {
        this.modalOverlay.classList.remove("open");
      });
      this.modalOverlay.addEventListener("click", (e) => {
        if (e.target === this.modalOverlay) {
          this.modalOverlay.classList.remove("open");
        }
      });
    }
    setHasSaveData(hasSave) {
      this.btnContinue.classList.toggle("hidden", !hasSave);
    }
    setMuted(muted) {
      this.btnMute.textContent = muted ? "MUTED" : "AUDIO ON";
    }
    showBanner(kind, text, cta) {
      this.statusBanner.className = `status-banner ${kind} interactive`;
      this.statusText.textContent = text;
      if (cta) {
        this.statusCtaMode = cta.mode;
        this.statusCta.textContent = cta.label;
        this.statusCta.className = `cad-btn ${cta.mode === "next" ? "success" : "danger"}`;
      } else {
        this.statusCtaMode = "none";
        this.statusCta.className = "cad-btn hidden";
      }
    }
    hideBanner() {
      this.statusBanner.classList.add("hidden");
      this.statusCtaMode = "none";
    }
    openJointPopover(bp, jointIndex, currentConnector, screenX, screenY, isFractured) {
      const spec = bp.joints[jointIndex];
      if (!spec) return;
      this.activePopoverJoint = jointIndex;
      this.popoverLabel.textContent = isFractured ? `REPAIR FRACTURE J${jointIndex + 1} \u2192 FUSE TITANIUM` : `JOINT J${jointIndex + 1} \u2022 SELECT PUNCTUATION`;
      this.popoverOptions.innerHTML = "";
      for (const optId of spec.options) {
        const meta = CONNECTORS[optId];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `joint-opt${optId === currentConnector ? " current" : ""}`;
        btn.innerHTML = `<span class="opt-sym">${meta.symbol}</span><span class="opt-sub">${meta.shortDesc}</span>`;
        btn.addEventListener("click", () => {
          this.cb.onSelectConnector(jointIndex, optId);
          this.closeJointPopover();
        });
        this.popoverOptions.appendChild(btn);
      }
      this.jointPopover.classList.add("open");
      const popW = Math.min(330, window.innerWidth * 0.92);
      const popH = this.jointPopover.offsetHeight || 190;
      const left = Math.max(12, Math.min(window.innerWidth - popW - 12, screenX - popW * 0.5));
      const top = Math.max(66, Math.min(window.innerHeight - popH - 12, screenY - popH - 36));
      this.jointPopover.style.left = `${Math.round(left)}px`;
      this.jointPopover.style.top = `${Math.round(top)}px`;
    }
    closeJointPopover() {
      this.activePopoverJoint = -1;
      this.jointPopover.classList.remove("open");
    }
    getActivePopoverJoint() {
      return this.activePopoverJoint;
    }
    openVictoryModal(totalLoad, badgesCount, titaniumRepairs) {
      this.modalKicker.textContent = "ALL 4 BRIDGE CLASSES CERTIFIED";
      this.modalTitle.textContent = "MASTER PROSE ARCHITECT!";
      this.modalDesc.textContent = `Total Load Capacity: ${totalLoad}t \u2022 Mastery Badges: ${badgesCount}/${BLUEPRINTS.length} \u2022 Titanium Repairs: ${titaniumRepairs}. Select any blueprint below to re-engineer or optimize.`;
      this.modalOverlay.classList.add("open");
    }
    render(state) {
      const isTitle = state.phase === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudTop.classList.toggle("hidden", isTitle);
      this.hudBottom.classList.toggle("hidden", isTitle);
      if (isTitle) {
        this.closeJointPopover();
        this.hideBanner();
        return;
      }
      this.hudBpCode.textContent = state.blueprint.code;
      this.hudBpName.textContent = state.blueprint.title;
      this.hudBpClass.textContent = state.blueprint.classLabel;
      this.hudLoad.textContent = `${state.totalLoad}t`;
      this.hudBadges.textContent = `${state.completedIds.length}/${BLUEPRINTS.length}`;
      this.hudTitanium.textContent = String(state.titaniumRepairs);
      this.btnScanTop.classList.toggle("active-scan", state.scannerActive);
      this.btnScanTop.textContent = state.scannerActive ? "SCAN: ON" : "SCANNER";
      const isClassify = state.phase === "classify";
      this.phaseClassify.classList.toggle("hidden", !isClassify);
      this.phaseAssemble.classList.toggle("hidden", isClassify);
      if (isClassify) {
        this.classifySentence.textContent = `"${state.blueprint.classifySentence}"`;
      } else {
        this.assembleGoal.textContent = state.blueprint.goalPrompt;
        this.renderAssembledSentence(state.blueprint, state.placedIds, state.jointConnectors, state.jointStates);
        this.renderPieceTray(state.blueprint, state.placedIds, state.selectedPieceId, state.phase);
        const canTest = state.phase === "assemble";
        this.btnStressTest.disabled = !canTest;
        this.btnResetSpan.disabled = state.phase === "testing";
      }
      this.renderBlueprintModal(state.blueprint.index, state.completedIds);
    }
    renderAssembledSentence(bp, placedIds, jointConnectors, jointStates) {
      const parts = [];
      for (let i = 0; i < bp.slotTypes.length; i++) {
        const piece = getPieceById(bp, placedIds[i]);
        if (piece) {
          const cls = piece.type === "independent" ? "ind-txt" : "dep-txt";
          parts.push(`<span class="${cls}">${formatClauseForSlot(piece, i)}</span>`);
        } else {
          const label = bp.slotTypes[i] === "independent" ? "[BLUE INDEPENDENT]" : "[AMBER DEPENDENT]";
          parts.push(`<span style="color:#64748b">${label}</span>`);
        }
        if (i < bp.joints.length) {
          const conn = jointConnectors[i] ?? "gap";
          const meta = CONNECTORS[conn];
          const js = jointStates[i] ?? "idle";
          const puncCls = js === "titanium" ? "punc-txt titanium" : js === "fractured" || conn === "gap" ? "punc-txt bad" : "punc-txt";
          const display = conn === "none" ? "\u2205" : meta.symbol;
          parts.push(`<span class="${puncCls}">${display}</span>`);
        }
      }
      this.assembledSentence.innerHTML = parts.join(" ") + ".";
    }
    renderPieceTray(bp, placedIds, selectedPieceId, phase) {
      this.pieceTray.innerHTML = "";
      const isInteractive = phase === "assemble";
      for (const piece of bp.pieces) {
        const isPlaced = placedIds.includes(piece.id);
        const isSelected = selectedPieceId === piece.id;
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `clause-chip ${piece.type}${isPlaced ? " placed" : ""}${isSelected ? " selected" : ""}`;
        chip.disabled = !isInteractive || isPlaced;
        chip.draggable = isInteractive && !isPlaced;
        const badgeText = piece.type === "independent" ? "IND" : "DEP";
        chip.innerHTML = `<span class="chip-badge">${badgeText}</span><span>${piece.text}</span>`;
        chip.addEventListener("click", () => {
          if (!isPlaced && isInteractive) {
            this.cb.onPieceClicked(piece.id);
          }
        });
        chip.addEventListener("dragend", (ev) => {
          if (!isPlaced && isInteractive && (ev.clientX !== 0 || ev.clientY !== 0)) {
            this.cb.onPieceDroppedOnCanvas(piece.id, ev.clientX, ev.clientY);
          }
        });
        this.pieceTray.appendChild(chip);
      }
    }
    renderBlueprintModal(currentIndex, completedIds) {
      if (!this.modalOverlay.classList.contains("open")) return;
      if (this.modalTitle.textContent === "BLUEPRINT CATALOG") {
        this.modalKicker.textContent = "STUDIO ARCHIVE \u2022 GRADE 6\u20138";
        this.modalDesc.textContent = "Jump to any bridge blueprint across all four sentence classes (Simple, Compound, Complex, Compound-Complex).";
      }
      this.modalBpGrid.innerHTML = "";
      for (const bp of BLUEPRINTS) {
        const done = completedIds.includes(bp.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `bp-item${done ? " completed" : ""}${bp.index === currentIndex ? " current" : ""}`;
        btn.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-family:'Space Mono',monospace;font-size:11px;color:#38bdf8;">${bp.code} \u2022 ${bp.classLabel}</span>
          <span style="font-size:11px;color:${done ? "#34d399" : "#94a3b8"};">${done ? "\u2605 " + bp.badgeName : "+" + bp.loadBonus + "t"}</span>
        </div>
        <div style="font-weight:700;font-size:15px;">${bp.title}</div>
      `;
        btn.addEventListener("click", () => {
          this.modalTitle.textContent = "BLUEPRINT CATALOG";
          this.modalOverlay.classList.remove("open");
          this.cb.onSelectBlueprint(bp.index);
        });
        this.modalBpGrid.appendChild(btn);
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "clause_bridge_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    currentBlueprintIndex: 0,
    completedIds: [],
    titaniumRepairs: 0,
    totalLoadCapacity: 0,
    score: 0
  };
  var ClauseBridgeStudio = class {
    game;
    scene;
    ui;
    audio = new StudioAudio();
    phase = "title";
    bpIndex = 0;
    placedIds = [];
    jointConnectors = [];
    jointStates = [];
    selectedPieceId = null;
    scannerActive = false;
    completedIds = [];
    titaniumRepairs = 0;
    totalLoadCapacity = 0;
    score = 0;
    lives = 3;
    unsubscribeAutoSave = null;
    async boot() {
      try {
        await document.fonts.ready;
      } catch {
      }
      await this.hydrateSave();
      void this.audio.preload();
      this.ui = new StudioUI({
        onStartNew: () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("ui_click");
          this.startBlueprint(0);
        },
        onContinue: () => {
          this.audio.unlockAndStartBgm();
          this.audio.play("ui_click");
          this.startBlueprint(this.bpIndex);
        },
        onClassifyAnswer: (choice) => this.answerClassify(choice),
        onPieceClicked: (pieceId) => this.handlePieceClick(pieceId),
        onPieceDroppedOnCanvas: (pieceId, cx, cy) => this.handlePieceDrop(pieceId, cx, cy),
        onSelectConnector: (jointIndex, connector) => this.setJoint(jointIndex, connector),
        onToggleScanner: () => this.toggleScanner(),
        onResetSpan: () => this.resetCurrentSpan(),
        onRunStressTest: () => this.runStressTest(),
        onNextBlueprint: () => this.advanceToNextBlueprint(),
        onSelectBlueprint: (idx) => {
          this.audio.play("ui_click");
          this.startBlueprint(idx);
        },
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.setMuted(muted);
        }
      });
      this.ui.setMuted(this.audio.isMuted());
      this.ui.setHasSaveData(this.completedIds.length > 0 || this.bpIndex > 0);
      this.scene = new BridgeScene();
      this.scene.setCallbacks({
        onSlotClick: (slotIdx) => this.handleSlotClick(slotIdx),
        onJointClick: (jointIdx, sx, sy) => this.handleJointClick(jointIdx, sx, sy),
        onFractureHit: (jointIdx, msg) => this.handleFractureHit(jointIdx, msg),
        onCollapseHit: (reason) => this.handleCollapseHit(reason),
        onStressTestPassed: () => this.handleStressTestPassed(),
        onPlaySfx: (key) => this.audio.play(key)
      });
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#071322",
        antialias: true,
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        scene: [this.scene]
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.bindKeyboardShortcuts();
      this.registerWindowHandle();
      this.unsubscribeAutoSave = registerAutoSave(() => this.buildSaveSnapshot(), {
        intervalMs: 12e3,
        key: SAVE_KEY
      });
      window.addEventListener("beforeunload", () => {
        this.unsubscribeAutoSave?.();
      });
      this.syncAll();
    }
    async hydrateSave() {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") return;
      this.bpIndex = Number.isFinite(raw.currentBlueprintIndex) && raw.currentBlueprintIndex >= 0 && raw.currentBlueprintIndex < BLUEPRINTS.length ? raw.currentBlueprintIndex : 0;
      this.completedIds = Array.isArray(raw.completedIds) ? raw.completedIds.filter((id) => BLUEPRINTS.some((b) => b.id === id)) : [];
      this.titaniumRepairs = Number.isFinite(raw.titaniumRepairs) ? raw.titaniumRepairs : 0;
      this.totalLoadCapacity = Number.isFinite(raw.totalLoadCapacity) ? raw.totalLoadCapacity : 0;
      this.score = Number.isFinite(raw.score) ? raw.score : 0;
    }
    buildSaveSnapshot() {
      return {
        schemaVersion: 1,
        currentBlueprintIndex: this.bpIndex,
        completedIds: [...this.completedIds],
        titaniumRepairs: this.titaniumRepairs,
        totalLoadCapacity: this.totalLoadCapacity,
        score: this.score
      };
    }
    persistSave() {
      void saveState(SAVE_KEY, this.buildSaveSnapshot());
    }
    currentBlueprint() {
      return BLUEPRINTS[this.bpIndex] ?? BLUEPRINTS[0];
    }
    startBlueprint(index = this.bpIndex) {
      this.bpIndex = Math.max(0, Math.min(BLUEPRINTS.length - 1, index));
      const bp = this.currentBlueprint();
      this.phase = "classify";
      this.placedIds = bp.slotTypes.map(() => null);
      this.jointConnectors = bp.joints.map((j) => j.initialConnector);
      this.jointStates = bp.joints.map(() => "idle");
      this.selectedPieceId = null;
      this.ui.closeJointPopover();
      this.ui.showBanner(
        "info",
        `${bp.code} LOADED \u2014 Phase 1: Classify the live blueprint sentence below.`
      );
      this.syncAll();
    }
    answerClassify(choice) {
      if (this.phase !== "classify") return false;
      this.audio.unlockAndStartBgm();
      const bp = this.currentBlueprint();
      if (choice === bp.bridgeClass) {
        this.score += 100;
        this.phase = "assemble";
        this.audio.play("snap");
        this.ui.showBanner(
          "success",
          `\u2713 ${BRIDGE_CLASS_NAMES[choice].toUpperCase()} VERIFIED! ${bp.classifyExplanation}`
        );
        this.syncAll();
        return true;
      }
      this.audio.play("fracture", { volume: 0.45 });
      this.ui.showBanner(
        "error",
        `Not ${BRIDGE_CLASS_NAMES[choice]}. Hint: Count independent clauses (complete thoughts) and dependent clauses!`
      );
      return false;
    }
    handlePieceClick(pieceId) {
      if (this.phase !== "assemble") return;
      this.audio.unlockAndStartBgm();
      const bp = this.currentBlueprint();
      const piece = getPieceById(bp, pieceId);
      if (!piece) return;
      const matchingEmpty = bp.slotTypes.findIndex(
        (t, i) => this.placedIds[i] === null && t === piece.type
      );
      const anyEmpty = this.placedIds.findIndex((id) => id === null);
      if (matchingEmpty !== -1) {
        this.placePiece(pieceId, matchingEmpty);
      } else if (anyEmpty !== -1) {
        this.placePiece(pieceId, anyEmpty);
      } else {
        this.selectedPieceId = this.selectedPieceId === pieceId ? null : pieceId;
        this.audio.play("ui_click");
        this.syncAll();
      }
    }
    handlePieceDrop(pieceId, clientX, clientY) {
      if (this.phase !== "assemble") return;
      const slotIdx = this.scene.getSlotIndexAtPoint(clientX, clientY);
      if (slotIdx !== -1) {
        this.placePiece(pieceId, slotIdx);
      }
    }
    handleSlotClick(slotIndex) {
      if (this.phase !== "assemble") return;
      this.audio.unlockAndStartBgm();
      if (this.selectedPieceId) {
        this.placePiece(this.selectedPieceId, slotIndex);
        this.selectedPieceId = null;
        return;
      }
      if (this.placedIds[slotIndex] !== null) {
        this.placedIds[slotIndex] = null;
        this.audio.play("ui_click");
        this.ui.closeJointPopover();
        this.syncAll();
      }
    }
    placePiece(pieceId, slotIndex) {
      const bp = this.currentBlueprint();
      if (slotIndex < 0 || slotIndex >= bp.slotTypes.length) return false;
      const piece = getPieceById(bp, pieceId);
      if (!piece) return false;
      const prevIdx = this.placedIds.indexOf(pieceId);
      if (prevIdx !== -1) this.placedIds[prevIdx] = null;
      this.placedIds[slotIndex] = pieceId;
      this.selectedPieceId = null;
      this.audio.play("snap");
      this.scene.triggerSnapSparks(slotIndex, piece.type === "independent");
      this.syncAll();
      return true;
    }
    handleJointClick(jointIndex, screenX, screenY) {
      if (this.phase !== "assemble" && this.phase !== "fracture_repair") return;
      this.audio.unlockAndStartBgm();
      this.audio.play("ui_click");
      const bp = this.currentBlueprint();
      const currentConn = this.jointConnectors[jointIndex] ?? "gap";
      const isFractured = this.jointStates[jointIndex] === "fractured";
      this.ui.openJointPopover(bp, jointIndex, currentConn, screenX, screenY, isFractured);
    }
    setJoint(jointIndex, connector) {
      const bp = this.currentBlueprint();
      if (jointIndex < 0 || jointIndex >= bp.joints.length) return false;
      this.jointConnectors[jointIndex] = connector;
      if (this.phase === "fracture_repair" && this.jointStates[jointIndex] === "fractured") {
        const evalRes = evaluateSpan(bp, this.placedIds, this.jointConnectors);
        const jEval = evalRes.jointEvals[jointIndex];
        if (jEval?.valid) {
          this.ui.closeJointPopover();
          this.jointStates[jointIndex] = "titanium";
          this.titaniumRepairs += 1;
          this.score += 150;
          this.phase = "testing";
          this.audio.play("titanium_fuse");
          this.scene.triggerTitaniumFusion(jointIndex);
          this.ui.showBanner(
            "titanium",
            `\u25C6 TITANIUM FUSION COMPLETE! Joint J${jointIndex + 1} fused into solid titanium (+150 pts). Resuming load test...`
          );
          this.syncAll();
          this.scene.resumeStressTestAfterRepair(evalRes);
          this.persistSave();
          return true;
        } else {
          this.audio.play("fracture", { volume: 0.55 });
          this.ui.showBanner(
            "error",
            `STILL FRACTURED: ${jEval?.message ?? "Select valid punctuation to fuse Titanium!"}`
          );
          this.syncAll();
          return false;
        }
      }
      this.ui.closeJointPopover();
      this.jointStates[jointIndex] = "idle";
      this.audio.play("snap", { rate: 1.15 });
      this.syncAll();
      return true;
    }
    toggleScanner() {
      this.audio.unlockAndStartBgm();
      this.scannerActive = !this.scannerActive;
      if (this.scannerActive) {
        this.audio.play("laser_scan");
        const bp = this.currentBlueprint();
        if (this.phase === "assemble" || this.phase === "fracture_repair") {
          const evalRes = evaluateSpan(bp, this.placedIds, this.jointConnectors);
          if (evalRes.collapseReason) {
            this.ui.showBanner("error", `LASER SCAN: ${evalRes.collapseReason}`);
          } else if (evalRes.firstFlawedJoint !== -1) {
            this.ui.showBanner(
              "error",
              `LASER SCAN J${evalRes.firstFlawedJoint + 1}: ${evalRes.jointEvals[evalRes.firstFlawedJoint].message}`
            );
          } else {
            this.ui.showBanner(
              "success",
              "LASER SCAN: All clause girders & punctuation joints structurally verified! Ready for Stress Test."
            );
          }
        }
      } else {
        this.audio.play("ui_click");
      }
      this.syncAll();
      return this.scannerActive;
    }
    resetCurrentSpan() {
      const bp = this.currentBlueprint();
      this.audio.play("ui_click");
      this.phase = "assemble";
      this.placedIds = bp.slotTypes.map(() => null);
      this.jointConnectors = bp.joints.map((j) => j.initialConnector);
      this.jointStates = bp.joints.map(() => "idle");
      this.selectedPieceId = null;
      this.ui.closeJointPopover();
      this.ui.showBanner("info", `${bp.code} RESET \u2014 Snap clause girders and configure joints.`);
      this.syncAll();
    }
    runStressTest() {
      if (this.phase !== "assemble") return;
      this.audio.unlockAndStartBgm();
      this.ui.closeJointPopover();
      const bp = this.currentBlueprint();
      const evalRes = evaluateSpan(bp, this.placedIds, this.jointConnectors);
      this.phase = "testing";
      this.ui.showBanner("info", "STRESS TEST IN PROGRESS \u2014 Monitoring structural load deflection...");
      this.syncAll();
      this.scene.startStressTestRun(evalRes);
    }
    handleFractureHit(jointIndex, message) {
      this.phase = "fracture_repair";
      this.jointStates[jointIndex] = "fractured";
      this.ui.showBanner(
        "error",
        `RED STRESS FRACTURE AT J${jointIndex + 1}! ${message} Click the red joint to fuse Titanium!`
      );
      this.syncAll();
      const pos = this.scene.getJointScreenPosition(jointIndex);
      if (pos) {
        this.ui.openJointPopover(
          this.currentBlueprint(),
          jointIndex,
          this.jointConnectors[jointIndex] ?? "gap",
          pos.x,
          pos.y,
          true
        );
      }
    }
    handleCollapseHit(reason) {
      this.phase = "collapsed";
      this.lives = Math.max(1, this.lives - 1);
      this.ui.showBanner("error", `STRUCTURAL COLLAPSE! ${reason}`, {
        label: "REBUILD SPAN",
        mode: "retry"
      });
      this.syncAll();
    }
    handleStressTestPassed() {
      const bp = this.currentBlueprint();
      this.phase = "passed";
      const firstTime = !this.completedIds.includes(bp.id);
      if (firstTime) {
        this.completedIds.push(bp.id);
        this.totalLoadCapacity += bp.loadBonus;
        this.score += 250;
      }
      const isLast = this.bpIndex >= BLUEPRINTS.length - 1;
      this.ui.showBanner(
        "success",
        `\u2605 STRESS TEST PASSED! +${bp.loadBonus}t Load Capacity \u2022 Badge Earned: "${bp.badgeName}"`,
        {
          label: isLast ? "VIEW CERTIFICATION" : "NEXT BLUEPRINT \u2192",
          mode: "next"
        }
      );
      this.syncAll();
      this.persistSave();
    }
    advanceToNextBlueprint() {
      this.audio.play("ui_click");
      if (this.bpIndex < BLUEPRINTS.length - 1) {
        this.startBlueprint(this.bpIndex + 1);
      } else {
        this.phase = "victory";
        this.syncAll();
        this.ui.openVictoryModal(
          this.totalLoadCapacity,
          this.completedIds.length,
          this.titaniumRepairs
        );
      }
    }
    bindKeyboardShortcuts() {
      window.addEventListener("keydown", (e) => {
        if (this.phase === "title") {
          if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.startBlueprint(0);
          }
          return;
        }
        if (this.phase === "classify") {
          if (e.key === "1") this.answerClassify("simple");
          else if (e.key === "2") this.answerClassify("compound");
          else if (e.key === "3") this.answerClassify("complex");
          else if (e.key === "4") this.answerClassify("compound-complex");
          return;
        }
        if (e.code === "KeyS") {
          this.toggleScanner();
        } else if (e.code === "KeyR" && (this.phase === "assemble" || this.phase === "collapsed")) {
          this.resetCurrentSpan();
        } else if (e.code === "Space" && this.phase === "assemble") {
          e.preventDefault();
          this.runStressTest();
        } else if (e.code === "Enter" && this.phase === "passed") {
          e.preventDefault();
          this.advanceToNextBlueprint();
        }
      });
    }
    syncAll() {
      const bp = this.currentBlueprint();
      this.scene?.syncState({
        blueprint: bp,
        phase: this.phase,
        placedIds: this.placedIds,
        jointConnectors: this.jointConnectors,
        jointStates: this.jointStates,
        selectedPieceId: this.selectedPieceId,
        scannerActive: this.scannerActive
      });
      this.ui?.render({
        phase: this.phase,
        blueprint: bp,
        placedIds: this.placedIds,
        jointConnectors: this.jointConnectors,
        jointStates: this.jointStates,
        selectedPieceId: this.selectedPieceId,
        scannerActive: this.scannerActive,
        totalLoad: this.totalLoadCapacity,
        completedIds: this.completedIds,
        titaniumRepairs: this.titaniumRepairs
      });
      this.updateWindowState();
    }
    updateWindowState() {
      if (!window.game) return;
      const bp = this.currentBlueprint();
      window.game.state = {
        screen: this.phase === "title" ? "title" : this.phase === "victory" ? "gameover" : "playing",
        phase: this.phase,
        score: this.score,
        lives: this.lives,
        blueprintIndex: this.bpIndex,
        blueprintCode: bp.code,
        loadCapacity: this.totalLoadCapacity,
        badgesEarned: this.completedIds.length,
        titaniumRepairs: this.titaniumRepairs,
        scannerActive: this.scannerActive,
        player: this.scene?.getTruckPosition() ?? { x: 0, y: 0 }
      };
    }
    registerWindowHandle() {
      const handle = {
        state: {
          screen: "title",
          phase: "title",
          score: 0,
          lives: 3,
          blueprintIndex: 0,
          blueprintCode: "BP-01",
          loadCapacity: 0,
          badgesEarned: 0,
          titaniumRepairs: 0,
          scannerActive: false,
          player: { x: 0, y: 0 }
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.scene?.stepSimulation(dt);
          }
          this.updateWindowState();
        },
        pause: () => this.scene?.setPaused(true),
        resume: () => this.scene?.setPaused(false),
        startBlueprint: (idx) => this.startBlueprint(idx),
        answerClassify: (choice) => this.answerClassify(choice),
        placePiece: (pieceId, slotIndex) => this.placePiece(pieceId, slotIndex),
        setJoint: (jointIndex, connector) => this.setJoint(jointIndex, connector),
        toggleScanner: () => this.toggleScanner(),
        runStressTest: () => this.runStressTest()
      };
      window.game = handle;
      this.updateWindowState();
    }
  };
  var studio = new ClauseBridgeStudio();
  void studio.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXNSZ0RmYS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2JsdWVwcmludHMudHMiLCAiLi4vc3JjL2JyaWRnZVNjZW5lLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEJMVUVQUklOVFMsIEJSSURHRV9DTEFTU19OQU1FUywgZXZhbHVhdGVTcGFuLCBnZXRQaWVjZUJ5SWQgfSBmcm9tICcuL2JsdWVwcmludHMnO1xuaW1wb3J0IHsgQnJpZGdlU2NlbmUgfSBmcm9tICcuL2JyaWRnZVNjZW5lJztcbmltcG9ydCB7IFN0dWRpb1VJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7XG4gIEJyaWRnZUNsYXNzLFxuICBDb25uZWN0b3JJZCxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVBoYXNlLFxuICBHYW1lU2F2ZURhdGEsXG4gIEpvaW50VmlzdWFsU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjbGF1c2VfYnJpZGdlX3NhdmVfdjEnO1xuY29uc3QgREVGQVVMVF9TQVZFOiBHYW1lU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGN1cnJlbnRCbHVlcHJpbnRJbmRleDogMCxcbiAgY29tcGxldGVkSWRzOiBbXSxcbiAgdGl0YW5pdW1SZXBhaXJzOiAwLFxuICB0b3RhbExvYWRDYXBhY2l0eTogMCxcbiAgc2NvcmU6IDAsXG59O1xuXG5jbGFzcyBDbGF1c2VCcmlkZ2VTdHVkaW8ge1xuICBwcml2YXRlIGdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBzY2VuZSE6IEJyaWRnZVNjZW5lO1xuICBwcml2YXRlIHVpITogU3R1ZGlvVUk7XG4gIHByaXZhdGUgYXVkaW8gPSBuZXcgU3R1ZGlvQXVkaW8oKTtcblxuICBwcml2YXRlIHBoYXNlOiBHYW1lUGhhc2UgPSAndGl0bGUnO1xuICBwcml2YXRlIGJwSW5kZXggPSAwO1xuICBwcml2YXRlIHBsYWNlZElkczogKHN0cmluZyB8IG51bGwpW10gPSBbXTtcbiAgcHJpdmF0ZSBqb2ludENvbm5lY3RvcnM6IENvbm5lY3RvcklkW10gPSBbXTtcbiAgcHJpdmF0ZSBqb2ludFN0YXRlczogSm9pbnRWaXN1YWxTdGF0ZVtdID0gW107XG4gIHByaXZhdGUgc2VsZWN0ZWRQaWVjZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzY2FubmVyQWN0aXZlID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZWRJZHM6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgdGl0YW5pdW1SZXBhaXJzID0gMDtcbiAgcHJpdmF0ZSB0b3RhbExvYWRDYXBhY2l0eSA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcblxuICBwcml2YXRlIHVuc3Vic2NyaWJlQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIENBRCBmb250cyBiZWZvcmUgY3JlYXRpbmcgY2FudmFzIHRleHRcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmVcbiAgICB9XG5cbiAgICBhd2FpdCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG4gICAgdm9pZCB0aGlzLmF1ZGlvLnByZWxvYWQoKTtcblxuICAgIHRoaXMudWkgPSBuZXcgU3R1ZGlvVUkoe1xuICAgICAgb25TdGFydE5ldzogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgICAgdGhpcy5zdGFydEJsdWVwcmludCgwKTtcbiAgICAgIH0sXG4gICAgICBvbkNvbnRpbnVlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgICB0aGlzLnN0YXJ0Qmx1ZXByaW50KHRoaXMuYnBJbmRleCk7XG4gICAgICB9LFxuICAgICAgb25DbGFzc2lmeUFuc3dlcjogKGNob2ljZSkgPT4gdGhpcy5hbnN3ZXJDbGFzc2lmeShjaG9pY2UpLFxuICAgICAgb25QaWVjZUNsaWNrZWQ6IChwaWVjZUlkKSA9PiB0aGlzLmhhbmRsZVBpZWNlQ2xpY2socGllY2VJZCksXG4gICAgICBvblBpZWNlRHJvcHBlZE9uQ2FudmFzOiAocGllY2VJZCwgY3gsIGN5KSA9PiB0aGlzLmhhbmRsZVBpZWNlRHJvcChwaWVjZUlkLCBjeCwgY3kpLFxuICAgICAgb25TZWxlY3RDb25uZWN0b3I6IChqb2ludEluZGV4LCBjb25uZWN0b3IpID0+IHRoaXMuc2V0Sm9pbnQoam9pbnRJbmRleCwgY29ubmVjdG9yKSxcbiAgICAgIG9uVG9nZ2xlU2Nhbm5lcjogKCkgPT4gdGhpcy50b2dnbGVTY2FubmVyKCksXG4gICAgICBvblJlc2V0U3BhbjogKCkgPT4gdGhpcy5yZXNldEN1cnJlbnRTcGFuKCksXG4gICAgICBvblJ1blN0cmVzc1Rlc3Q6ICgpID0+IHRoaXMucnVuU3RyZXNzVGVzdCgpLFxuICAgICAgb25OZXh0Qmx1ZXByaW50OiAoKSA9PiB0aGlzLmFkdmFuY2VUb05leHRCbHVlcHJpbnQoKSxcbiAgICAgIG9uU2VsZWN0Qmx1ZXByaW50OiAoaWR4KSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICAgICAgdGhpcy5zdGFydEJsdWVwcmludChpZHgpO1xuICAgICAgfSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4ge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkKG11dGVkKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aGlzLnVpLnNldE11dGVkKHRoaXMuYXVkaW8uaXNNdXRlZCgpKTtcbiAgICB0aGlzLnVpLnNldEhhc1NhdmVEYXRhKHRoaXMuY29tcGxldGVkSWRzLmxlbmd0aCA+IDAgfHwgdGhpcy5icEluZGV4ID4gMCk7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IEJyaWRnZVNjZW5lKCk7XG4gICAgdGhpcy5zY2VuZS5zZXRDYWxsYmFja3Moe1xuICAgICAgb25TbG90Q2xpY2s6IChzbG90SWR4KSA9PiB0aGlzLmhhbmRsZVNsb3RDbGljayhzbG90SWR4KSxcbiAgICAgIG9uSm9pbnRDbGljazogKGpvaW50SWR4LCBzeCwgc3kpID0+IHRoaXMuaGFuZGxlSm9pbnRDbGljayhqb2ludElkeCwgc3gsIHN5KSxcbiAgICAgIG9uRnJhY3R1cmVIaXQ6IChqb2ludElkeCwgbXNnKSA9PiB0aGlzLmhhbmRsZUZyYWN0dXJlSGl0KGpvaW50SWR4LCBtc2cpLFxuICAgICAgb25Db2xsYXBzZUhpdDogKHJlYXNvbikgPT4gdGhpcy5oYW5kbGVDb2xsYXBzZUhpdChyZWFzb24pLFxuICAgICAgb25TdHJlc3NUZXN0UGFzc2VkOiAoKSA9PiB0aGlzLmhhbmRsZVN0cmVzc1Rlc3RQYXNzZWQoKSxcbiAgICAgIG9uUGxheVNmeDogKGtleSkgPT4gdGhpcy5hdWRpby5wbGF5KGtleSksXG4gICAgfSk7XG5cbiAgICB0aGlzLmdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzEzMjInLFxuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkU2hvcnRjdXRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB0aGlzLmJ1aWxkU2F2ZVNuYXBzaG90KCksIHtcbiAgICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgICAga2V5OiBTQVZFX0tFWSxcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdiZWZvcmV1bmxvYWQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmU/LigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTYXZlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPEdhbWVTYXZlRGF0YT4+KFNBVkVfS0VZLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm47XG4gICAgdGhpcy5icEluZGV4ID1cbiAgICAgIE51bWJlci5pc0Zpbml0ZShyYXcuY3VycmVudEJsdWVwcmludEluZGV4KSAmJlxuICAgICAgKHJhdy5jdXJyZW50Qmx1ZXByaW50SW5kZXggYXMgbnVtYmVyKSA+PSAwICYmXG4gICAgICAocmF3LmN1cnJlbnRCbHVlcHJpbnRJbmRleCBhcyBudW1iZXIpIDwgQkxVRVBSSU5UUy5sZW5ndGhcbiAgICAgICAgPyAocmF3LmN1cnJlbnRCbHVlcHJpbnRJbmRleCBhcyBudW1iZXIpXG4gICAgICAgIDogMDtcbiAgICB0aGlzLmNvbXBsZXRlZElkcyA9IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZElkcylcbiAgICAgID8gcmF3LmNvbXBsZXRlZElkcy5maWx0ZXIoKGlkKSA9PiBCTFVFUFJJTlRTLnNvbWUoKGIpID0+IGIuaWQgPT09IGlkKSlcbiAgICAgIDogW107XG4gICAgdGhpcy50aXRhbml1bVJlcGFpcnMgPSBOdW1iZXIuaXNGaW5pdGUocmF3LnRpdGFuaXVtUmVwYWlycykgPyAocmF3LnRpdGFuaXVtUmVwYWlycyBhcyBudW1iZXIpIDogMDtcbiAgICB0aGlzLnRvdGFsTG9hZENhcGFjaXR5ID0gTnVtYmVyLmlzRmluaXRlKHJhdy50b3RhbExvYWRDYXBhY2l0eSlcbiAgICAgID8gKHJhdy50b3RhbExvYWRDYXBhY2l0eSBhcyBudW1iZXIpXG4gICAgICA6IDA7XG4gICAgdGhpcy5zY29yZSA9IE51bWJlci5pc0Zpbml0ZShyYXcuc2NvcmUpID8gKHJhdy5zY29yZSBhcyBudW1iZXIpIDogMDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTYXZlU25hcHNob3QoKTogR2FtZVNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGN1cnJlbnRCbHVlcHJpbnRJbmRleDogdGhpcy5icEluZGV4LFxuICAgICAgY29tcGxldGVkSWRzOiBbLi4udGhpcy5jb21wbGV0ZWRJZHNdLFxuICAgICAgdGl0YW5pdW1SZXBhaXJzOiB0aGlzLnRpdGFuaXVtUmVwYWlycyxcbiAgICAgIHRvdGFsTG9hZENhcGFjaXR5OiB0aGlzLnRvdGFsTG9hZENhcGFjaXR5LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFNhdmUoKTogdm9pZCB7XG4gICAgdm9pZCBzYXZlU3RhdGUoU0FWRV9LRVksIHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGN1cnJlbnRCbHVlcHJpbnQoKSB7XG4gICAgcmV0dXJuIEJMVUVQUklOVFNbdGhpcy5icEluZGV4XSA/PyBCTFVFUFJJTlRTWzBdO1xuICB9XG5cbiAgc3RhcnRCbHVlcHJpbnQoaW5kZXggPSB0aGlzLmJwSW5kZXgpOiB2b2lkIHtcbiAgICB0aGlzLmJwSW5kZXggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihCTFVFUFJJTlRTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgY29uc3QgYnAgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKTtcbiAgICB0aGlzLnBoYXNlID0gJ2NsYXNzaWZ5JztcbiAgICB0aGlzLnBsYWNlZElkcyA9IGJwLnNsb3RUeXBlcy5tYXAoKCkgPT4gbnVsbCk7XG4gICAgdGhpcy5qb2ludENvbm5lY3RvcnMgPSBicC5qb2ludHMubWFwKChqKSA9PiBqLmluaXRpYWxDb25uZWN0b3IpO1xuICAgIHRoaXMuam9pbnRTdGF0ZXMgPSBicC5qb2ludHMubWFwKCgpID0+ICdpZGxlJyk7XG4gICAgdGhpcy5zZWxlY3RlZFBpZWNlSWQgPSBudWxsO1xuICAgIHRoaXMudWkuY2xvc2VKb2ludFBvcG92ZXIoKTtcbiAgICB0aGlzLnVpLnNob3dCYW5uZXIoXG4gICAgICAnaW5mbycsXG4gICAgICBgJHticC5jb2RlfSBMT0FERUQgXHUyMDE0IFBoYXNlIDE6IENsYXNzaWZ5IHRoZSBsaXZlIGJsdWVwcmludCBzZW50ZW5jZSBiZWxvdy5gXG4gICAgKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIGFuc3dlckNsYXNzaWZ5KGNob2ljZTogQnJpZGdlQ2xhc3MpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2NsYXNzaWZ5JykgcmV0dXJuIGZhbHNlO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBicCA9IHRoaXMuY3VycmVudEJsdWVwcmludCgpO1xuXG4gICAgaWYgKGNob2ljZSA9PT0gYnAuYnJpZGdlQ2xhc3MpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgdGhpcy5waGFzZSA9ICdhc3NlbWJsZSc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NuYXAnKTtcbiAgICAgIHRoaXMudWkuc2hvd0Jhbm5lcihcbiAgICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgICBgXHUyNzEzICR7QlJJREdFX0NMQVNTX05BTUVTW2Nob2ljZV0udG9VcHBlckNhc2UoKX0gVkVSSUZJRUQhICR7YnAuY2xhc3NpZnlFeHBsYW5hdGlvbn1gXG4gICAgICApO1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2ZyYWN0dXJlJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgdGhpcy51aS5zaG93QmFubmVyKFxuICAgICAgJ2Vycm9yJyxcbiAgICAgIGBOb3QgJHtCUklER0VfQ0xBU1NfTkFNRVNbY2hvaWNlXX0uIEhpbnQ6IENvdW50IGluZGVwZW5kZW50IGNsYXVzZXMgKGNvbXBsZXRlIHRob3VnaHRzKSBhbmQgZGVwZW5kZW50IGNsYXVzZXMhYFxuICAgICk7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQaWVjZUNsaWNrKHBpZWNlSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnYXNzZW1ibGUnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgLy8gQXV0by1zbmFwIGludG8gdGhlIGZpcnN0IGVtcHR5IHNsb3QgbWF0Y2hpbmcgaXRzIGNsYXVzZSB0eXBlLCBvciBmaXJzdCBlbXB0eSBzbG90XG4gICAgY29uc3QgYnAgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKTtcbiAgICBjb25zdCBwaWVjZSA9IGdldFBpZWNlQnlJZChicCwgcGllY2VJZCk7XG4gICAgaWYgKCFwaWVjZSkgcmV0dXJuO1xuXG4gICAgY29uc3QgbWF0Y2hpbmdFbXB0eSA9IGJwLnNsb3RUeXBlcy5maW5kSW5kZXgoXG4gICAgICAodCwgaSkgPT4gdGhpcy5wbGFjZWRJZHNbaV0gPT09IG51bGwgJiYgdCA9PT0gcGllY2UudHlwZVxuICAgICk7XG4gICAgY29uc3QgYW55RW1wdHkgPSB0aGlzLnBsYWNlZElkcy5maW5kSW5kZXgoKGlkKSA9PiBpZCA9PT0gbnVsbCk7XG5cbiAgICBpZiAobWF0Y2hpbmdFbXB0eSAhPT0gLTEpIHtcbiAgICAgIHRoaXMucGxhY2VQaWVjZShwaWVjZUlkLCBtYXRjaGluZ0VtcHR5KTtcbiAgICB9IGVsc2UgaWYgKGFueUVtcHR5ICE9PSAtMSkge1xuICAgICAgdGhpcy5wbGFjZVBpZWNlKHBpZWNlSWQsIGFueUVtcHR5KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZWxlY3RlZFBpZWNlSWQgPSB0aGlzLnNlbGVjdGVkUGllY2VJZCA9PT0gcGllY2VJZCA/IG51bGwgOiBwaWVjZUlkO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQaWVjZURyb3AocGllY2VJZDogc3RyaW5nLCBjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnYXNzZW1ibGUnKSByZXR1cm47XG4gICAgY29uc3Qgc2xvdElkeCA9IHRoaXMuc2NlbmUuZ2V0U2xvdEluZGV4QXRQb2ludChjbGllbnRYLCBjbGllbnRZKTtcbiAgICBpZiAoc2xvdElkeCAhPT0gLTEpIHtcbiAgICAgIHRoaXMucGxhY2VQaWVjZShwaWVjZUlkLCBzbG90SWR4KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNsb3RDbGljayhzbG90SW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnYXNzZW1ibGUnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRQaWVjZUlkKSB7XG4gICAgICB0aGlzLnBsYWNlUGllY2UodGhpcy5zZWxlY3RlZFBpZWNlSWQsIHNsb3RJbmRleCk7XG4gICAgICB0aGlzLnNlbGVjdGVkUGllY2VJZCA9IG51bGw7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2xpY2tpbmcgYW4gb2NjdXBpZWQgc2xvdCByZXR1cm5zIHRoZSBnaXJkZXIgdG8gdGhlIHRyYXlcbiAgICBpZiAodGhpcy5wbGFjZWRJZHNbc2xvdEluZGV4XSAhPT0gbnVsbCkge1xuICAgICAgdGhpcy5wbGFjZWRJZHNbc2xvdEluZGV4XSA9IG51bGw7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnVpLmNsb3NlSm9pbnRQb3BvdmVyKCk7XG4gICAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICB9XG4gIH1cblxuICBwbGFjZVBpZWNlKHBpZWNlSWQ6IHN0cmluZywgc2xvdEluZGV4OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBjb25zdCBicCA9IHRoaXMuY3VycmVudEJsdWVwcmludCgpO1xuICAgIGlmIChzbG90SW5kZXggPCAwIHx8IHNsb3RJbmRleCA+PSBicC5zbG90VHlwZXMubGVuZ3RoKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgcGllY2UgPSBnZXRQaWVjZUJ5SWQoYnAsIHBpZWNlSWQpO1xuICAgIGlmICghcGllY2UpIHJldHVybiBmYWxzZTtcblxuICAgIC8vIFJlbW92ZSBmcm9tIGFueSBwcmV2aW91cyBzbG90XG4gICAgY29uc3QgcHJldklkeCA9IHRoaXMucGxhY2VkSWRzLmluZGV4T2YocGllY2VJZCk7XG4gICAgaWYgKHByZXZJZHggIT09IC0xKSB0aGlzLnBsYWNlZElkc1twcmV2SWR4XSA9IG51bGw7XG5cbiAgICB0aGlzLnBsYWNlZElkc1tzbG90SW5kZXhdID0gcGllY2VJZDtcbiAgICB0aGlzLnNlbGVjdGVkUGllY2VJZCA9IG51bGw7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdzbmFwJyk7XG4gICAgdGhpcy5zY2VuZS50cmlnZ2VyU25hcFNwYXJrcyhzbG90SW5kZXgsIHBpZWNlLnR5cGUgPT09ICdpbmRlcGVuZGVudCcpO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVKb2ludENsaWNrKGpvaW50SW5kZXg6IG51bWJlciwgc2NyZWVuWDogbnVtYmVyLCBzY3JlZW5ZOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ2Fzc2VtYmxlJyAmJiB0aGlzLnBoYXNlICE9PSAnZnJhY3R1cmVfcmVwYWlyJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgY29uc3QgYnAgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKTtcbiAgICBjb25zdCBjdXJyZW50Q29ubiA9IHRoaXMuam9pbnRDb25uZWN0b3JzW2pvaW50SW5kZXhdID8/ICdnYXAnO1xuICAgIGNvbnN0IGlzRnJhY3R1cmVkID0gdGhpcy5qb2ludFN0YXRlc1tqb2ludEluZGV4XSA9PT0gJ2ZyYWN0dXJlZCc7XG4gICAgdGhpcy51aS5vcGVuSm9pbnRQb3BvdmVyKGJwLCBqb2ludEluZGV4LCBjdXJyZW50Q29ubiwgc2NyZWVuWCwgc2NyZWVuWSwgaXNGcmFjdHVyZWQpO1xuICB9XG5cbiAgc2V0Sm9pbnQoam9pbnRJbmRleDogbnVtYmVyLCBjb25uZWN0b3I6IENvbm5lY3RvcklkKTogYm9vbGVhbiB7XG4gICAgY29uc3QgYnAgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKTtcbiAgICBpZiAoam9pbnRJbmRleCA8IDAgfHwgam9pbnRJbmRleCA+PSBicC5qb2ludHMubGVuZ3RoKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmpvaW50Q29ubmVjdG9yc1tqb2ludEluZGV4XSA9IGNvbm5lY3RvcjtcblxuICAgIC8vIElmIHJlcGFpcmluZyBhbiBhY3RpdmUgUmVkIFN0cmVzcyBGcmFjdHVyZSFcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2ZyYWN0dXJlX3JlcGFpcicgJiYgdGhpcy5qb2ludFN0YXRlc1tqb2ludEluZGV4XSA9PT0gJ2ZyYWN0dXJlZCcpIHtcbiAgICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZVNwYW4oYnAsIHRoaXMucGxhY2VkSWRzLCB0aGlzLmpvaW50Q29ubmVjdG9ycyk7XG4gICAgICBjb25zdCBqRXZhbCA9IGV2YWxSZXMuam9pbnRFdmFsc1tqb2ludEluZGV4XTtcbiAgICAgIGlmIChqRXZhbD8udmFsaWQpIHtcbiAgICAgICAgdGhpcy51aS5jbG9zZUpvaW50UG9wb3ZlcigpO1xuICAgICAgICB0aGlzLmpvaW50U3RhdGVzW2pvaW50SW5kZXhdID0gJ3RpdGFuaXVtJztcbiAgICAgICAgdGhpcy50aXRhbml1bVJlcGFpcnMgKz0gMTtcbiAgICAgICAgdGhpcy5zY29yZSArPSAxNTA7XG4gICAgICAgIHRoaXMucGhhc2UgPSAndGVzdGluZyc7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgndGl0YW5pdW1fZnVzZScpO1xuICAgICAgICB0aGlzLnNjZW5lLnRyaWdnZXJUaXRhbml1bUZ1c2lvbihqb2ludEluZGV4KTtcbiAgICAgICAgdGhpcy51aS5zaG93QmFubmVyKFxuICAgICAgICAgICd0aXRhbml1bScsXG4gICAgICAgICAgYFx1MjVDNiBUSVRBTklVTSBGVVNJT04gQ09NUExFVEUhIEpvaW50IEoke2pvaW50SW5kZXggKyAxfSBmdXNlZCBpbnRvIHNvbGlkIHRpdGFuaXVtICgrMTUwIHB0cykuIFJlc3VtaW5nIGxvYWQgdGVzdC4uLmBcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICAgIHRoaXMuc2NlbmUucmVzdW1lU3RyZXNzVGVzdEFmdGVyUmVwYWlyKGV2YWxSZXMpO1xuICAgICAgICB0aGlzLnBlcnNpc3RTYXZlKCk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdmcmFjdHVyZScsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgICAgICB0aGlzLnVpLnNob3dCYW5uZXIoXG4gICAgICAgICAgJ2Vycm9yJyxcbiAgICAgICAgICBgU1RJTEwgRlJBQ1RVUkVEOiAke2pFdmFsPy5tZXNzYWdlID8/ICdTZWxlY3QgdmFsaWQgcHVuY3R1YXRpb24gdG8gZnVzZSBUaXRhbml1bSEnfWBcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICAgIHJldHVybiBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVpLmNsb3NlSm9pbnRQb3BvdmVyKCk7XG4gICAgdGhpcy5qb2ludFN0YXRlc1tqb2ludEluZGV4XSA9ICdpZGxlJztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NuYXAnLCB7IHJhdGU6IDEuMTUgfSk7XG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICB0b2dnbGVTY2FubmVyKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjYW5uZXJBY3RpdmUgPSAhdGhpcy5zY2FubmVyQWN0aXZlO1xuICAgIGlmICh0aGlzLnNjYW5uZXJBY3RpdmUpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnbGFzZXJfc2NhbicpO1xuICAgICAgY29uc3QgYnAgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKTtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnYXNzZW1ibGUnIHx8IHRoaXMucGhhc2UgPT09ICdmcmFjdHVyZV9yZXBhaXInKSB7XG4gICAgICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZVNwYW4oYnAsIHRoaXMucGxhY2VkSWRzLCB0aGlzLmpvaW50Q29ubmVjdG9ycyk7XG4gICAgICAgIGlmIChldmFsUmVzLmNvbGxhcHNlUmVhc29uKSB7XG4gICAgICAgICAgdGhpcy51aS5zaG93QmFubmVyKCdlcnJvcicsIGBMQVNFUiBTQ0FOOiAke2V2YWxSZXMuY29sbGFwc2VSZWFzb259YCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZXZhbFJlcy5maXJzdEZsYXdlZEpvaW50ICE9PSAtMSkge1xuICAgICAgICAgIHRoaXMudWkuc2hvd0Jhbm5lcihcbiAgICAgICAgICAgICdlcnJvcicsXG4gICAgICAgICAgICBgTEFTRVIgU0NBTiBKJHtldmFsUmVzLmZpcnN0Rmxhd2VkSm9pbnQgKyAxfTogJHtldmFsUmVzLmpvaW50RXZhbHNbZXZhbFJlcy5maXJzdEZsYXdlZEpvaW50XS5tZXNzYWdlfWBcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMudWkuc2hvd0Jhbm5lcihcbiAgICAgICAgICAgICdzdWNjZXNzJyxcbiAgICAgICAgICAgICdMQVNFUiBTQ0FOOiBBbGwgY2xhdXNlIGdpcmRlcnMgJiBwdW5jdHVhdGlvbiBqb2ludHMgc3RydWN0dXJhbGx5IHZlcmlmaWVkISBSZWFkeSBmb3IgU3RyZXNzIFRlc3QuJ1xuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1aV9jbGljaycpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICByZXR1cm4gdGhpcy5zY2FubmVyQWN0aXZlO1xuICB9XG5cbiAgcmVzZXRDdXJyZW50U3BhbigpOiB2b2lkIHtcbiAgICBjb25zdCBicCA9IHRoaXMuY3VycmVudEJsdWVwcmludCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICB0aGlzLnBoYXNlID0gJ2Fzc2VtYmxlJztcbiAgICB0aGlzLnBsYWNlZElkcyA9IGJwLnNsb3RUeXBlcy5tYXAoKCkgPT4gbnVsbCk7XG4gICAgdGhpcy5qb2ludENvbm5lY3RvcnMgPSBicC5qb2ludHMubWFwKChqKSA9PiBqLmluaXRpYWxDb25uZWN0b3IpO1xuICAgIHRoaXMuam9pbnRTdGF0ZXMgPSBicC5qb2ludHMubWFwKCgpID0+ICdpZGxlJyk7XG4gICAgdGhpcy5zZWxlY3RlZFBpZWNlSWQgPSBudWxsO1xuICAgIHRoaXMudWkuY2xvc2VKb2ludFBvcG92ZXIoKTtcbiAgICB0aGlzLnVpLnNob3dCYW5uZXIoJ2luZm8nLCBgJHticC5jb2RlfSBSRVNFVCBcdTIwMTQgU25hcCBjbGF1c2UgZ2lyZGVycyBhbmQgY29uZmlndXJlIGpvaW50cy5gKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgfVxuXG4gIHJ1blN0cmVzc1Rlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdhc3NlbWJsZScpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy51aS5jbG9zZUpvaW50UG9wb3ZlcigpO1xuXG4gICAgY29uc3QgYnAgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKTtcbiAgICBjb25zdCBldmFsUmVzID0gZXZhbHVhdGVTcGFuKGJwLCB0aGlzLnBsYWNlZElkcywgdGhpcy5qb2ludENvbm5lY3RvcnMpO1xuXG4gICAgdGhpcy5waGFzZSA9ICd0ZXN0aW5nJztcbiAgICB0aGlzLnVpLnNob3dCYW5uZXIoJ2luZm8nLCAnU1RSRVNTIFRFU1QgSU4gUFJPR1JFU1MgXHUyMDE0IE1vbml0b3Jpbmcgc3RydWN0dXJhbCBsb2FkIGRlZmxlY3Rpb24uLi4nKTtcbiAgICB0aGlzLnN5bmNBbGwoKTtcbiAgICB0aGlzLnNjZW5lLnN0YXJ0U3RyZXNzVGVzdFJ1bihldmFsUmVzKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRnJhY3R1cmVIaXQoam9pbnRJbmRleDogbnVtYmVyLCBtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2ZyYWN0dXJlX3JlcGFpcic7XG4gICAgdGhpcy5qb2ludFN0YXRlc1tqb2ludEluZGV4XSA9ICdmcmFjdHVyZWQnO1xuICAgIHRoaXMudWkuc2hvd0Jhbm5lcihcbiAgICAgICdlcnJvcicsXG4gICAgICBgUkVEIFNUUkVTUyBGUkFDVFVSRSBBVCBKJHtqb2ludEluZGV4ICsgMX0hICR7bWVzc2FnZX0gQ2xpY2sgdGhlIHJlZCBqb2ludCB0byBmdXNlIFRpdGFuaXVtIWBcbiAgICApO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuXG4gICAgLy8gQXV0by1vcGVuIHRoZSByZXBhaXIgcG9wb3ZlciBuZWFyIHRoZSBmcmFjdHVyZWQgam9pbnQgZm9yIHNuYXBweSB0b3VjaC9tb3VzZSByZXBhaXJcbiAgICBjb25zdCBwb3MgPSB0aGlzLnNjZW5lLmdldEpvaW50U2NyZWVuUG9zaXRpb24oam9pbnRJbmRleCk7XG4gICAgaWYgKHBvcykge1xuICAgICAgdGhpcy51aS5vcGVuSm9pbnRQb3BvdmVyKFxuICAgICAgICB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKSxcbiAgICAgICAgam9pbnRJbmRleCxcbiAgICAgICAgdGhpcy5qb2ludENvbm5lY3RvcnNbam9pbnRJbmRleF0gPz8gJ2dhcCcsXG4gICAgICAgIHBvcy54LFxuICAgICAgICBwb3MueSxcbiAgICAgICAgdHJ1ZVxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNvbGxhcHNlSGl0KHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5waGFzZSA9ICdjb2xsYXBzZWQnO1xuICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgxLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgdGhpcy51aS5zaG93QmFubmVyKCdlcnJvcicsIGBTVFJVQ1RVUkFMIENPTExBUFNFISAke3JlYXNvbn1gLCB7XG4gICAgICBsYWJlbDogJ1JFQlVJTEQgU1BBTicsXG4gICAgICBtb2RlOiAncmV0cnknLFxuICAgIH0pO1xuICAgIHRoaXMuc3luY0FsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTdHJlc3NUZXN0UGFzc2VkKCk6IHZvaWQge1xuICAgIGNvbnN0IGJwID0gdGhpcy5jdXJyZW50Qmx1ZXByaW50KCk7XG4gICAgdGhpcy5waGFzZSA9ICdwYXNzZWQnO1xuXG4gICAgY29uc3QgZmlyc3RUaW1lID0gIXRoaXMuY29tcGxldGVkSWRzLmluY2x1ZGVzKGJwLmlkKTtcbiAgICBpZiAoZmlyc3RUaW1lKSB7XG4gICAgICB0aGlzLmNvbXBsZXRlZElkcy5wdXNoKGJwLmlkKTtcbiAgICAgIHRoaXMudG90YWxMb2FkQ2FwYWNpdHkgKz0gYnAubG9hZEJvbnVzO1xuICAgICAgdGhpcy5zY29yZSArPSAyNTA7XG4gICAgfVxuXG4gICAgY29uc3QgaXNMYXN0ID0gdGhpcy5icEluZGV4ID49IEJMVUVQUklOVFMubGVuZ3RoIC0gMTtcbiAgICB0aGlzLnVpLnNob3dCYW5uZXIoXG4gICAgICAnc3VjY2VzcycsXG4gICAgICBgXHUyNjA1IFNUUkVTUyBURVNUIFBBU1NFRCEgKyR7YnAubG9hZEJvbnVzfXQgTG9hZCBDYXBhY2l0eSBcdTIwMjIgQmFkZ2UgRWFybmVkOiBcIiR7YnAuYmFkZ2VOYW1lfVwiYCxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6IGlzTGFzdCA/ICdWSUVXIENFUlRJRklDQVRJT04nIDogJ05FWFQgQkxVRVBSSU5UIFx1MjE5MicsXG4gICAgICAgIG1vZGU6ICduZXh0JyxcbiAgICAgIH1cbiAgICApO1xuXG4gICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgdGhpcy5wZXJzaXN0U2F2ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVG9OZXh0Qmx1ZXByaW50KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheSgndWlfY2xpY2snKTtcbiAgICBpZiAodGhpcy5icEluZGV4IDwgQkxVRVBSSU5UUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLnN0YXJ0Qmx1ZXByaW50KHRoaXMuYnBJbmRleCArIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5zeW5jQWxsKCk7XG4gICAgICB0aGlzLnVpLm9wZW5WaWN0b3J5TW9kYWwoXG4gICAgICAgIHRoaXMudG90YWxMb2FkQ2FwYWNpdHksXG4gICAgICAgIHRoaXMuY29tcGxldGVkSWRzLmxlbmd0aCxcbiAgICAgICAgdGhpcy50aXRhbml1bVJlcGFpcnNcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kS2V5Ym9hcmRTaG9ydGN1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRCbHVlcHJpbnQoMCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2NsYXNzaWZ5Jykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5hbnN3ZXJDbGFzc2lmeSgnc2ltcGxlJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuYW5zd2VyQ2xhc3NpZnkoJ2NvbXBvdW5kJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHRoaXMuYW5zd2VyQ2xhc3NpZnkoJ2NvbXBsZXgnKTtcbiAgICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICc0JykgdGhpcy5hbnN3ZXJDbGFzc2lmeSgnY29tcG91bmQtY29tcGxleCcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdLZXlTJykge1xuICAgICAgICB0aGlzLnRvZ2dsZVNjYW5uZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UicgJiYgKHRoaXMucGhhc2UgPT09ICdhc3NlbWJsZScgfHwgdGhpcy5waGFzZSA9PT0gJ2NvbGxhcHNlZCcpKSB7XG4gICAgICAgIHRoaXMucmVzZXRDdXJyZW50U3BhbigpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScgJiYgdGhpcy5waGFzZSA9PT0gJ2Fzc2VtYmxlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMucnVuU3RyZXNzVGVzdCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdFbnRlcicgJiYgdGhpcy5waGFzZSA9PT0gJ3Bhc3NlZCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkdmFuY2VUb05leHRCbHVlcHJpbnQoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0FsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBicCA9IHRoaXMuY3VycmVudEJsdWVwcmludCgpO1xuICAgIHRoaXMuc2NlbmU/LnN5bmNTdGF0ZSh7XG4gICAgICBibHVlcHJpbnQ6IGJwLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBwbGFjZWRJZHM6IHRoaXMucGxhY2VkSWRzLFxuICAgICAgam9pbnRDb25uZWN0b3JzOiB0aGlzLmpvaW50Q29ubmVjdG9ycyxcbiAgICAgIGpvaW50U3RhdGVzOiB0aGlzLmpvaW50U3RhdGVzLFxuICAgICAgc2VsZWN0ZWRQaWVjZUlkOiB0aGlzLnNlbGVjdGVkUGllY2VJZCxcbiAgICAgIHNjYW5uZXJBY3RpdmU6IHRoaXMuc2Nhbm5lckFjdGl2ZSxcbiAgICB9KTtcblxuICAgIHRoaXMudWk/LnJlbmRlcih7XG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGJsdWVwcmludDogYnAsXG4gICAgICBwbGFjZWRJZHM6IHRoaXMucGxhY2VkSWRzLFxuICAgICAgam9pbnRDb25uZWN0b3JzOiB0aGlzLmpvaW50Q29ubmVjdG9ycyxcbiAgICAgIGpvaW50U3RhdGVzOiB0aGlzLmpvaW50U3RhdGVzLFxuICAgICAgc2VsZWN0ZWRQaWVjZUlkOiB0aGlzLnNlbGVjdGVkUGllY2VJZCxcbiAgICAgIHNjYW5uZXJBY3RpdmU6IHRoaXMuc2Nhbm5lckFjdGl2ZSxcbiAgICAgIHRvdGFsTG9hZDogdGhpcy50b3RhbExvYWRDYXBhY2l0eSxcbiAgICAgIGNvbXBsZXRlZElkczogdGhpcy5jb21wbGV0ZWRJZHMsXG4gICAgICB0aXRhbml1bVJlcGFpcnM6IHRoaXMudGl0YW5pdW1SZXBhaXJzLFxuICAgIH0pO1xuXG4gICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXaW5kb3dTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAoIXdpbmRvdy5nYW1lKSByZXR1cm47XG4gICAgY29uc3QgYnAgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQoKTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjpcbiAgICAgICAgdGhpcy5waGFzZSA9PT0gJ3RpdGxlJyA/ICd0aXRsZScgOiB0aGlzLnBoYXNlID09PSAndmljdG9yeScgPyAnZ2FtZW92ZXInIDogJ3BsYXlpbmcnLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgYmx1ZXByaW50SW5kZXg6IHRoaXMuYnBJbmRleCxcbiAgICAgIGJsdWVwcmludENvZGU6IGJwLmNvZGUsXG4gICAgICBsb2FkQ2FwYWNpdHk6IHRoaXMudG90YWxMb2FkQ2FwYWNpdHksXG4gICAgICBiYWRnZXNFYXJuZWQ6IHRoaXMuY29tcGxldGVkSWRzLmxlbmd0aCxcbiAgICAgIHRpdGFuaXVtUmVwYWlyczogdGhpcy50aXRhbml1bVJlcGFpcnMsXG4gICAgICBzY2FubmVyQWN0aXZlOiB0aGlzLnNjYW5uZXJBY3RpdmUsXG4gICAgICBwbGF5ZXI6IHRoaXMuc2NlbmU/LmdldFRydWNrUG9zaXRpb24oKSA/PyB7IHg6IDAsIHk6IDAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgICBzdGF0ZToge1xuICAgICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICAgIHBoYXNlOiAndGl0bGUnLFxuICAgICAgICBzY29yZTogMCxcbiAgICAgICAgbGl2ZXM6IDMsXG4gICAgICAgIGJsdWVwcmludEluZGV4OiAwLFxuICAgICAgICBibHVlcHJpbnRDb2RlOiAnQlAtMDEnLFxuICAgICAgICBsb2FkQ2FwYWNpdHk6IDAsXG4gICAgICAgIGJhZGdlc0Vhcm5lZDogMCxcbiAgICAgICAgdGl0YW5pdW1SZXBhaXJzOiAwLFxuICAgICAgICBzY2FubmVyQWN0aXZlOiBmYWxzZSxcbiAgICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnNjZW5lPy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy51cGRhdGVXaW5kb3dTdGF0ZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB0aGlzLnNjZW5lPy5zZXRQYXVzZWQodHJ1ZSksXG4gICAgICByZXN1bWU6ICgpID0+IHRoaXMuc2NlbmU/LnNldFBhdXNlZChmYWxzZSksXG4gICAgICBzdGFydEJsdWVwcmludDogKGlkeD86IG51bWJlcikgPT4gdGhpcy5zdGFydEJsdWVwcmludChpZHgpLFxuICAgICAgYW5zd2VyQ2xhc3NpZnk6IChjaG9pY2U6IEJyaWRnZUNsYXNzKSA9PiB0aGlzLmFuc3dlckNsYXNzaWZ5KGNob2ljZSksXG4gICAgICBwbGFjZVBpZWNlOiAocGllY2VJZDogc3RyaW5nLCBzbG90SW5kZXg6IG51bWJlcikgPT4gdGhpcy5wbGFjZVBpZWNlKHBpZWNlSWQsIHNsb3RJbmRleCksXG4gICAgICBzZXRKb2ludDogKGpvaW50SW5kZXg6IG51bWJlciwgY29ubmVjdG9yOiBDb25uZWN0b3JJZCkgPT4gdGhpcy5zZXRKb2ludChqb2ludEluZGV4LCBjb25uZWN0b3IpLFxuICAgICAgdG9nZ2xlU2Nhbm5lcjogKCkgPT4gdGhpcy50b2dnbGVTY2FubmVyKCksXG4gICAgICBydW5TdHJlc3NUZXN0OiAoKSA9PiB0aGlzLnJ1blN0cmVzc1Rlc3QoKSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICAgIHRoaXMudXBkYXRlV2luZG93U3RhdGUoKTtcbiAgfVxufVxuXG5jb25zdCBzdHVkaW8gPSBuZXcgQ2xhdXNlQnJpZGdlU3R1ZGlvKCk7XG52b2lkIHN0dWRpby5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdzbmFwJ1xuICB8ICd1aV9jbGljaydcbiAgfCAnbGFzZXJfc2NhbidcbiAgfCAncnVtYmxlJ1xuICB8ICdmcmFjdHVyZSdcbiAgfCAndGl0YW5pdW1fZnVzZSdcbiAgfCAncGFzc19mYW5mYXJlJ1xuICB8ICdjb2xsYXBzZSc7XG5cbmNvbnN0IEFVRElPX01BTklGRVNUOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vY2FkX3N0dWRpb19iZ20ubXAzJyxcbiAgc25hcDogJ2Fzc2V0cy9hdWRpby9zbmFwLndhdicsXG4gIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gIGxhc2VyX3NjYW46ICdhc3NldHMvYXVkaW8vbGFzZXJfc2Nhbi53YXYnLFxuICBydW1ibGU6ICdhc3NldHMvYXVkaW8vcnVtYmxlLndhdicsXG4gIGZyYWN0dXJlOiAnYXNzZXRzL2F1ZGlvL2ZyYWN0dXJlLndhdicsXG4gIHRpdGFuaXVtX2Z1c2U6ICdhc3NldHMvYXVkaW8vdGl0YW5pdW1fZnVzZS53YXYnLFxuICBwYXNzX2ZhbmZhcmU6ICdhc3NldHMvYXVkaW8vcGFzc19mYW5mYXJlLndhdicsXG4gIGNvbGxhcHNlOiAnYXNzZXRzL2F1ZGlvL2NvbGxhcHNlLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjbGF1c2VfYnJpZGdlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChBVURJT19NQU5JRkVTVCk7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3Mgb3IgcmVzdHJpY3RlZCBhdWRpbyBlbnZpcm9ubWVudHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICBpZiAodGhpcy5sb2FkZWQpIHtcbiAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIEJsdWVwcmludExldmVsLFxuICBCcmlkZ2VDbGFzcyxcbiAgQ2xhdXNlUGllY2UsXG4gIENvbm5lY3RvcklkLFxuICBDb25uZWN0b3JNZXRhLFxuICBKb2ludEV2YWx1YXRpb24sXG4gIFNwYW5FdmFsdWF0aW9uLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTk5FQ1RPUlM6IFJlY29yZDxDb25uZWN0b3JJZCwgQ29ubmVjdG9yTWV0YT4gPSB7XG4gIGdhcDoge1xuICAgIGlkOiAnZ2FwJyxcbiAgICBzeW1ib2w6ICdHQVAnLFxuICAgIHJlbmRlcmVkVGV4dDogJyBbVU5KT0lORURdICcsXG4gICAgbGFiZWw6ICdVbmpvaW5lZCBHYXAnLFxuICAgIHNob3J0RGVzYzogJ0Nob3BweSBicmVhayAoZmFpbHMgbG9hZCEpJyxcbiAgfSxcbiAgY29tbWE6IHtcbiAgICBpZDogJ2NvbW1hJyxcbiAgICBzeW1ib2w6ICcsJyxcbiAgICByZW5kZXJlZFRleHQ6ICcsICcsXG4gICAgbGFiZWw6ICdDb21tYScsXG4gICAgc2hvcnREZXNjOiAnQWZ0ZXIgaW50cm8gZGVwZW5kZW50IGNsYXVzZScsXG4gIH0sXG4gIHNlbWljb2xvbjoge1xuICAgIGlkOiAnc2VtaWNvbG9uJyxcbiAgICBzeW1ib2w6ICc7JyxcbiAgICByZW5kZXJlZFRleHQ6ICc7ICcsXG4gICAgbGFiZWw6ICdTZW1pY29sb24nLFxuICAgIHNob3J0RGVzYzogJ0xpbmtzIDIgaW5kZXBlbmRlbnQgY2xhdXNlcycsXG4gIH0sXG4gIGNvbW1hX2FuZDoge1xuICAgIGlkOiAnY29tbWFfYW5kJyxcbiAgICBzeW1ib2w6ICcsIGFuZCcsXG4gICAgcmVuZGVyZWRUZXh0OiAnLCBhbmQgJyxcbiAgICBsYWJlbDogJywgKyBhbmQnLFxuICAgIHNob3J0RGVzYzogJ0ZBTkJPWVMgYWRkaXRpb24nLFxuICB9LFxuICBjb21tYV9idXQ6IHtcbiAgICBpZDogJ2NvbW1hX2J1dCcsXG4gICAgc3ltYm9sOiAnLCBidXQnLFxuICAgIHJlbmRlcmVkVGV4dDogJywgYnV0ICcsXG4gICAgbGFiZWw6ICcsICsgYnV0JyxcbiAgICBzaG9ydERlc2M6ICdGQU5CT1lTIGNvbnRyYXN0JyxcbiAgfSxcbiAgY29tbWFfc286IHtcbiAgICBpZDogJ2NvbW1hX3NvJyxcbiAgICBzeW1ib2w6ICcsIHNvJyxcbiAgICByZW5kZXJlZFRleHQ6ICcsIHNvICcsXG4gICAgbGFiZWw6ICcsICsgc28nLFxuICAgIHNob3J0RGVzYzogJ0ZBTkJPWVMgY2F1c2UvZWZmZWN0JyxcbiAgfSxcbiAgY29tbWFfeWV0OiB7XG4gICAgaWQ6ICdjb21tYV95ZXQnLFxuICAgIHN5bWJvbDogJywgeWV0JyxcbiAgICByZW5kZXJlZFRleHQ6ICcsIHlldCAnLFxuICAgIGxhYmVsOiAnLCArIHlldCcsXG4gICAgc2hvcnREZXNjOiAnRkFOQk9ZUyBjb250cmFzdCcsXG4gIH0sXG4gIG5vbmU6IHtcbiAgICBpZDogJ25vbmUnLFxuICAgIHN5bWJvbDogJ1x1MjIwNScsXG4gICAgcmVuZGVyZWRUZXh0OiAnICcsXG4gICAgbGFiZWw6ICdObyBQdW5jdHVhdGlvbicsXG4gICAgc2hvcnREZXNjOiAnQmVmb3JlIHRyYWlsaW5nIGRlcGVuZGVudCBjbGF1c2UnLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEJSSURHRV9DTEFTU19OQU1FUzogUmVjb3JkPEJyaWRnZUNsYXNzLCBzdHJpbmc+ID0ge1xuICBzaW1wbGU6ICdTaW1wbGUnLFxuICBjb21wb3VuZDogJ0NvbXBvdW5kJyxcbiAgY29tcGxleDogJ0NvbXBsZXgnLFxuICAnY29tcG91bmQtY29tcGxleCc6ICdDb21wb3VuZC1Db21wbGV4Jyxcbn07XG5cbmV4cG9ydCBjb25zdCBCTFVFUFJJTlRTOiBCbHVlcHJpbnRMZXZlbFtdID0gW1xuICAvLyBDTEFTUyAxOiBTSU1QTEUgKDIgQmx1ZXByaW50cylcbiAge1xuICAgIGlkOiAnYnAtMDEnLFxuICAgIGluZGV4OiAwLFxuICAgIGNvZGU6ICdCUC0wMScsXG4gICAgdGl0bGU6ICdTaW5nbGUtR2lyZGVyIFNwYW4nLFxuICAgIGJyaWRnZUNsYXNzOiAnc2ltcGxlJyxcbiAgICBjbGFzc0xhYmVsOiAnQ0xBU1MgMSBcdTIwMjIgU0lNUExFJyxcbiAgICBiYWRnZU5hbWU6ICdTaW1wbGUgU3BhbiBDZXJ0aWZpZWQnLFxuICAgIGxvYWRCb251czogMTIwLFxuICAgIGNsYXNzaWZ5U2VudGVuY2U6ICdUaGUgc3VzcGVuc2lvbiBjYWJsZXMgY2FycnkgdGhlIG1vcm5pbmcgdHJhZmZpYyBhY3Jvc3MgdGhlIHJpdmVyLicsXG4gICAgY2xhc3NpZnlIaWdobGlnaHRzOiBbXG4gICAgICB7IHRleHQ6ICdUaGUgc3VzcGVuc2lvbiBjYWJsZXMgY2FycnkgdGhlIG1vcm5pbmcgdHJhZmZpYyBhY3Jvc3MgdGhlIHJpdmVyLicsIGtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICBdLFxuICAgIGNsYXNzaWZ5RXhwbGFuYXRpb246XG4gICAgICAnT25lIGNvbXBsZXRlIHN1YmplY3QgKyBwcmVkaWNhdGUgd2l0aCBubyBkZXBlbmRlbnQgY2xhdXNlcyBmb3JtcyBhIFNpbXBsZSBzZW50ZW5jZS4nLFxuICAgIGdvYWxQcm9tcHQ6XG4gICAgICAnU25hcCB0aGUgc29saWQgQmx1ZSBJbmRlcGVuZGVudCBDbGF1c2UgZ2lyZGVyIGludG8gU2xvdCAxIChhdm9pZCB0aGUgQW1iZXIgZnJhZ21lbnQhKS4nLFxuICAgIHNsb3RUeXBlczogWydpbmRlcGVuZGVudCddLFxuICAgIGV4cGVjdGVkUGllY2VJZHM6IFsnYnAwMS1pbmQnXSxcbiAgICBwaWVjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdicDAxLWRlcC1kaXN0JyxcbiAgICAgICAgdHlwZTogJ2RlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdCZWNhdXNlIHRoZSBmb2cgcm9sbGVkIG92ZXIgdGhlIHN0ZWVsIHRvd2VycycsXG4gICAgICAgIGlzRGlzdHJhY3RvcjogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnAwMS1pbmQnLFxuICAgICAgICB0eXBlOiAnaW5kZXBlbmRlbnQnLFxuICAgICAgICB0ZXh0OiAnVGhlIHN0ZWVsIGFyY2ggc3VwcG9ydHMgdGhlIGVudGlyZSBjb21tdXRlciByYWlsd2F5JyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBqb2ludHM6IFtdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdicC0wMicsXG4gICAgaW5kZXg6IDEsXG4gICAgY29kZTogJ0JQLTAyJyxcbiAgICB0aXRsZTogJ0NvbXBvdW5kLVN1YmplY3QgQmVhbScsXG4gICAgYnJpZGdlQ2xhc3M6ICdzaW1wbGUnLFxuICAgIGNsYXNzTGFiZWw6ICdDTEFTUyAxIFx1MjAyMiBTSU1QTEUnLFxuICAgIGJhZGdlTmFtZTogJ1NvbGlkIEJlYW0gTWFzdGVyJyxcbiAgICBsb2FkQm9udXM6IDE0MCxcbiAgICBjbGFzc2lmeVNlbnRlbmNlOiAnRW5naW5lZXJzIGFuZCB3ZWxkZXJzIGluc3BlY3RlZCB0aGUgc3RlZWwgdHJ1c3NlcyBiZWZvcmUgZGF3bi4nLFxuICAgIGNsYXNzaWZ5SGlnaGxpZ2h0czogW1xuICAgICAgeyB0ZXh0OiAnRW5naW5lZXJzIGFuZCB3ZWxkZXJzIGluc3BlY3RlZCB0aGUgc3RlZWwgdHJ1c3NlcyBiZWZvcmUgZGF3bi4nLCBraW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgXSxcbiAgICBjbGFzc2lmeUV4cGxhbmF0aW9uOlxuICAgICAgJ0EgY29tcG91bmQgc3ViamVjdCAoXCJFbmdpbmVlcnMgYW5kIHdlbGRlcnNcIikgaW5zaWRlIG9uZSBpbmRlcGVuZGVudCBjbGF1c2UgaXMgc3RpbGwgYSBTaW1wbGUgc2VudGVuY2UuJyxcbiAgICBnb2FsUHJvbXB0OlxuICAgICAgJ1NlbGVjdCB0aGUgc2luZ2xlIGNvbXBsZXRlIEJsdWUgSW5kZXBlbmRlbnQgR2lyZGVyIChldmVuIHdpdGggdHdvIHN1YmplY3RzLCBpdCBpcyAxIFNpbXBsZSBiZWFtKS4nLFxuICAgIHNsb3RUeXBlczogWydpbmRlcGVuZGVudCddLFxuICAgIGV4cGVjdGVkUGllY2VJZHM6IFsnYnAwMi1pbmQnXSxcbiAgICBwaWVjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdicDAyLWluZCcsXG4gICAgICAgIHR5cGU6ICdpbmRlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdTdXJ2ZXlvcnMgYW5kIGNyYW5lIG9wZXJhdG9ycyBtZWFzdXJlZCBldmVyeSBnaXJkZXIgYWNjdXJhdGVseScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JwMDItZGVwLWRpc3QnLFxuICAgICAgICB0eXBlOiAnZGVwZW5kZW50JyxcbiAgICAgICAgdGV4dDogJ1doaWxlIHRoZSByaXZlciBiYXJnZSBwYXNzZWQgdW5kZXJuZWF0aCB0aGUgY2VudGVyIHBpZXInLFxuICAgICAgICBpc0Rpc3RyYWN0b3I6IHRydWUsXG4gICAgICB9LFxuICAgIF0sXG4gICAgam9pbnRzOiBbXSxcbiAgfSxcblxuICAvLyBDTEFTUyAyOiBDT01QT1VORCAoMiBCbHVlcHJpbnRzKVxuICB7XG4gICAgaWQ6ICdicC0wMycsXG4gICAgaW5kZXg6IDIsXG4gICAgY29kZTogJ0JQLTAzJyxcbiAgICB0aXRsZTogJ1R3aW4tR2lyZGVyIENvbXBvdW5kJyxcbiAgICBicmlkZ2VDbGFzczogJ2NvbXBvdW5kJyxcbiAgICBjbGFzc0xhYmVsOiAnQ0xBU1MgMiBcdTIwMjIgQ09NUE9VTkQnLFxuICAgIGJhZGdlTmFtZTogJ0ZBTkJPWVMgQ29ubmVjdG9yJyxcbiAgICBsb2FkQm9udXM6IDE4MCxcbiAgICBjbGFzc2lmeVNlbnRlbmNlOiAnVGhlIHdpbmQgaG93bGVkIHRocm91Z2ggdGhlIGNhbnlvbiwgeWV0IHRoZSBzdGVlbCBkZWNrIGhlbGQgc3RlYWR5LicsXG4gICAgY2xhc3NpZnlIaWdobGlnaHRzOiBbXG4gICAgICB7IHRleHQ6ICdUaGUgd2luZCBob3dsZWQgdGhyb3VnaCB0aGUgY2FueW9uJywga2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgICAgeyB0ZXh0OiAnLCB5ZXQgJywga2luZDogJ3B1bmN0dWF0aW9uJyB9LFxuICAgICAgeyB0ZXh0OiAndGhlIHN0ZWVsIGRlY2sgaGVsZCBzdGVhZHkuJywga2luZDogJ2luZGVwZW5kZW50JyB9LFxuICAgIF0sXG4gICAgY2xhc3NpZnlFeHBsYW5hdGlvbjpcbiAgICAgICdUd28gaW5kZXBlbmRlbnQgY2xhdXNlcyBqb2luZWQgYnkgYSBjb21tYSArIEZBTkJPWVMgKFwiLCB5ZXRcIikgbWFrZSBhIENvbXBvdW5kIHNlbnRlbmNlLicsXG4gICAgZ29hbFByb21wdDpcbiAgICAgICdDb21iaW5lIHR3byBjaG9wcHkgaW5kZXBlbmRlbnQgZ2lyZGVycyB3aXRoIFwiLCBidXRcIiwgXCIsIHlldFwiLCBvciBcIjtcIiBcdTIwMTQgbmV2ZXIgbGVhdmUgYSBHQVAgb3IgYmFyZSBjb21tYSEnLFxuICAgIHNsb3RUeXBlczogWydpbmRlcGVuZGVudCcsICdpbmRlcGVuZGVudCddLFxuICAgIGV4cGVjdGVkUGllY2VJZHM6IFsnYnAwMy1pbmQxJywgJ2JwMDMtaW5kMiddLFxuICAgIHBpZWNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2JwMDMtaW5kMScsXG4gICAgICAgIHR5cGU6ICdpbmRlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdUaGUgc3Rvcm0gc3RydWNrIGF0IG1pZG5pZ2h0JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnAwMy1pbmQyJyxcbiAgICAgICAgdHlwZTogJ2luZGVwZW5kZW50JyxcbiAgICAgICAgdGV4dDogJ1RoZSBicmlkZ2UgY3JldyBzdGF5ZWQgb24gd2F0Y2gnLFxuICAgICAgICBsb3dlclRleHQ6ICd0aGUgYnJpZGdlIGNyZXcgc3RheWVkIG9uIHdhdGNoJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBqb2ludHM6IFtcbiAgICAgIHtcbiAgICAgICAgaW5pdGlhbENvbm5lY3RvcjogJ2dhcCcsXG4gICAgICAgIG9wdGlvbnM6IFsnY29tbWFfYnV0JywgJ2NvbW1hX3lldCcsICdzZW1pY29sb24nLCAnY29tbWEnLCAnZ2FwJ10sXG4gICAgICAgIHZhbGlkQ29ubmVjdG9yczogWydjb21tYV9idXQnLCAnY29tbWFfeWV0JywgJ3NlbWljb2xvbiddLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdicC0wNCcsXG4gICAgaW5kZXg6IDMsXG4gICAgY29kZTogJ0JQLTA0JyxcbiAgICB0aXRsZTogJ1NlbWljb2xvbiBUcnVzcyBTcGFuJyxcbiAgICBicmlkZ2VDbGFzczogJ2NvbXBvdW5kJyxcbiAgICBjbGFzc0xhYmVsOiAnQ0xBU1MgMiBcdTIwMjIgQ09NUE9VTkQnLFxuICAgIGJhZGdlTmFtZTogJ1NwbGljZSBFbGltaW5hdG9yJyxcbiAgICBsb2FkQm9udXM6IDIwMCxcbiAgICBjbGFzc2lmeVNlbnRlbmNlOiAnVGhlIGRyYXdicmlkZ2Ugcm9zZSBmb3IgdGhlIGZyZWlnaHRlcjsgdHJhZmZpYyB3YWl0ZWQgcGF0aWVudGx5IGJlaGluZCB0aGUgZ2F0ZS4nLFxuICAgIGNsYXNzaWZ5SGlnaGxpZ2h0czogW1xuICAgICAgeyB0ZXh0OiAnVGhlIGRyYXdicmlkZ2Ugcm9zZSBmb3IgdGhlIGZyZWlnaHRlcicsIGtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdGV4dDogJzsgJywga2luZDogJ3B1bmN0dWF0aW9uJyB9LFxuICAgICAgeyB0ZXh0OiAndHJhZmZpYyB3YWl0ZWQgcGF0aWVudGx5IGJlaGluZCB0aGUgZ2F0ZS4nLCBraW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgXSxcbiAgICBjbGFzc2lmeUV4cGxhbmF0aW9uOlxuICAgICAgJ1R3byBjbG9zZWx5IHJlbGF0ZWQgaW5kZXBlbmRlbnQgY2xhdXNlcyBqb2luZWQgYnkgYSBzZW1pY29sb24gKFwiO1wiKSBmb3JtIGEgQ29tcG91bmQgc2VudGVuY2UuJyxcbiAgICBnb2FsUHJvbXB0OlxuICAgICAgJ1dhcm5pbmc6IEpvaW50IEoxIHN0YXJ0cyB3aXRoIGEgY29tbWEgc3BsaWNlIChcIixcIikhIFNjYW4gb3IgU3RyZXNzIFRlc3QgdG8gcmVwYWlyIGl0IGludG8gVGl0YW5pdW0uJyxcbiAgICBzbG90VHlwZXM6IFsnaW5kZXBlbmRlbnQnLCAnaW5kZXBlbmRlbnQnXSxcbiAgICBleHBlY3RlZFBpZWNlSWRzOiBbJ2JwMDQtaW5kMScsICdicDA0LWluZDInXSxcbiAgICBwaWVjZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdicDA0LWluZDEnLFxuICAgICAgICB0eXBlOiAnaW5kZXBlbmRlbnQnLFxuICAgICAgICB0ZXh0OiAnVGhlIGNhYmxlcyB0aWdodGVuZWQgdW5kZXIgdGhlIGJhbGxhc3QgbG9hZCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JwMDQtaW5kMicsXG4gICAgICAgIHR5cGU6ICdpbmRlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdUaGUgbGFzZXIgc2Vuc29ycyByZWNvcmRlZCB6ZXJvIGRyaWZ0JyxcbiAgICAgICAgbG93ZXJUZXh0OiAndGhlIGxhc2VyIHNlbnNvcnMgcmVjb3JkZWQgemVybyBkcmlmdCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgam9pbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGluaXRpYWxDb25uZWN0b3I6ICdjb21tYScsIC8vIFByZS1zZWVkZWQgY29tbWEgc3BsaWNlIGZvciBzY2FuIC8gZnJhY3R1cmUgcmVwYWlyIVxuICAgICAgICBvcHRpb25zOiBbJ3NlbWljb2xvbicsICdjb21tYV9hbmQnLCAnY29tbWEnLCAnbm9uZSddLFxuICAgICAgICB2YWxpZENvbm5lY3RvcnM6IFsnc2VtaWNvbG9uJywgJ2NvbW1hX2FuZCddLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIENMQVNTIDM6IENPTVBMRVggKDIgQmx1ZXByaW50cylcbiAge1xuICAgIGlkOiAnYnAtMDUnLFxuICAgIGluZGV4OiA0LFxuICAgIGNvZGU6ICdCUC0wNScsXG4gICAgdGl0bGU6ICdMZWFkaW5nIENhbnRpbGV2ZXInLFxuICAgIGJyaWRnZUNsYXNzOiAnY29tcGxleCcsXG4gICAgY2xhc3NMYWJlbDogJ0NMQVNTIDMgXHUyMDIyIENPTVBMRVgnLFxuICAgIGJhZGdlTmFtZTogJ0ludHJvIENvbW1hIFNwZWNpYWxpc3QnLFxuICAgIGxvYWRCb251czogMjIwLFxuICAgIGNsYXNzaWZ5U2VudGVuY2U6ICdBbHRob3VnaCB0aGUgZm9nIGhpZCB0aGUgdG93ZXJzLCB0aGUgYmVhY29uIGd1aWRlZCBldmVyeSBmZXJyeS4nLFxuICAgIGNsYXNzaWZ5SGlnaGxpZ2h0czogW1xuICAgICAgeyB0ZXh0OiAnQWx0aG91Z2ggdGhlIGZvZyBoaWQgdGhlIHRvd2VycycsIGtpbmQ6ICdkZXBlbmRlbnQnIH0sXG4gICAgICB7IHRleHQ6ICcsICcsIGtpbmQ6ICdwdW5jdHVhdGlvbicgfSxcbiAgICAgIHsgdGV4dDogJ3RoZSBiZWFjb24gZ3VpZGVkIGV2ZXJ5IGZlcnJ5LicsIGtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICBdLFxuICAgIGNsYXNzaWZ5RXhwbGFuYXRpb246XG4gICAgICAnQW4gaW50cm9kdWN0b3J5IGRlcGVuZGVudCBjbGF1c2UgZm9sbG93ZWQgYnkgYSBjb21tYSBhbmQgYW4gaW5kZXBlbmRlbnQgY2xhdXNlIGlzIGEgQ29tcGxleCBzZW50ZW5jZS4nLFxuICAgIGdvYWxQcm9tcHQ6XG4gICAgICAnU25hcCB0aGUgQW1iZXIgRGVwZW5kZW50IGJyYWNrZXQgaW50byBTbG90IDEsIEJsdWUgSW5kZXBlbmRlbnQgZ2lyZGVyIGludG8gU2xvdCAyLCBhbmQgdXNlIGEgY29tbWEgKFwiLFwiKSBhdCBKMS4nLFxuICAgIHNsb3RUeXBlczogWydkZXBlbmRlbnQnLCAnaW5kZXBlbmRlbnQnXSxcbiAgICBleHBlY3RlZFBpZWNlSWRzOiBbJ2JwMDUtZGVwJywgJ2JwMDUtaW5kJ10sXG4gICAgcGllY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnAwNS1pbmQnLFxuICAgICAgICB0eXBlOiAnaW5kZXBlbmRlbnQnLFxuICAgICAgICB0ZXh0OiAnRW5naW5lZXJzIG9wZW5lZCB0aGUgZmxvb2RnYXRlcyBpbW1lZGlhdGVseScsXG4gICAgICAgIGxvd2VyVGV4dDogJ2VuZ2luZWVycyBvcGVuZWQgdGhlIGZsb29kZ2F0ZXMgaW1tZWRpYXRlbHknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdicDA1LWRlcCcsXG4gICAgICAgIHR5cGU6ICdkZXBlbmRlbnQnLFxuICAgICAgICB0ZXh0OiAnQmVjYXVzZSB0aGUgcml2ZXIgcm9zZSByYXBpZGx5JyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBqb2ludHM6IFtcbiAgICAgIHtcbiAgICAgICAgaW5pdGlhbENvbm5lY3RvcjogJ25vbmUnLCAvLyBNaXNzaW5nIGludHJvIGNvbW1hIC0+IGZyYWN0dXJlIGlmIG5vdCBmaXhlZCFcbiAgICAgICAgb3B0aW9uczogWydjb21tYScsICdub25lJywgJ3NlbWljb2xvbicsICdjb21tYV9hbmQnXSxcbiAgICAgICAgdmFsaWRDb25uZWN0b3JzOiBbJ2NvbW1hJ10sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JwLTA2JyxcbiAgICBpbmRleDogNSxcbiAgICBjb2RlOiAnQlAtMDYnLFxuICAgIHRpdGxlOiAnVHJhaWxpbmcgQ2FudGlsZXZlcicsXG4gICAgYnJpZGdlQ2xhc3M6ICdjb21wbGV4JyxcbiAgICBjbGFzc0xhYmVsOiAnQ0xBU1MgMyBcdTIwMjIgQ09NUExFWCcsXG4gICAgYmFkZ2VOYW1lOiAnQ2xlYW4gQ2FudGlsZXZlciBQcm8nLFxuICAgIGxvYWRCb251czogMjQwLFxuICAgIGNsYXNzaWZ5U2VudGVuY2U6ICdUaGUgaW5zcGVjdG9ycyBjaGVlcmVkIHdoZW4gdGhlIGZpbmFsIGJvbHQgbG9ja2VkIGludG8gcGxhY2UuJyxcbiAgICBjbGFzc2lmeUhpZ2hsaWdodHM6IFtcbiAgICAgIHsgdGV4dDogJ1RoZSBpbnNwZWN0b3JzIGNoZWVyZWQnLCBraW5kOiAnaW5kZXBlbmRlbnQnIH0sXG4gICAgICB7IHRleHQ6ICcgJywga2luZDogJ3B1bmN0dWF0aW9uJyB9LFxuICAgICAgeyB0ZXh0OiAnd2hlbiB0aGUgZmluYWwgYm9sdCBsb2NrZWQgaW50byBwbGFjZS4nLCBraW5kOiAnZGVwZW5kZW50JyB9LFxuICAgIF0sXG4gICAgY2xhc3NpZnlFeHBsYW5hdGlvbjpcbiAgICAgICdBbiBpbmRlcGVuZGVudCBjbGF1c2UgZm9sbG93ZWQgZGlyZWN0bHkgYnkgYSBkZXBlbmRlbnQgY2xhdXNlIChubyBjb21tYSBuZWVkZWQpIGlzIGEgQ29tcGxleCBzZW50ZW5jZS4nLFxuICAgIGdvYWxQcm9tcHQ6XG4gICAgICAnUGxhY2UgQmx1ZSBJbmRlcGVuZGVudCBpbiBTbG90IDEgKyBBbWJlciBEZXBlbmRlbnQgaW4gU2xvdCAyLiBVc2UgXHUyMjA1IChObyBQdW5jdHVhdGlvbikgYmVmb3JlIGEgdHJhaWxpbmcgZGVwZW5kZW50IGNsYXVzZS4nLFxuICAgIHNsb3RUeXBlczogWydpbmRlcGVuZGVudCcsICdkZXBlbmRlbnQnXSxcbiAgICBleHBlY3RlZFBpZWNlSWRzOiBbJ2JwMDYtaW5kJywgJ2JwMDYtZGVwJ10sXG4gICAgcGllY2VzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnAwNi1kZXAnLFxuICAgICAgICB0eXBlOiAnZGVwZW5kZW50JyxcbiAgICAgICAgdGV4dDogJ1doaWxlIHRoZSBsYXNlciBzZW5zb3JzIHRyYWNrZWQgZXZlcnkgYmVhbScsXG4gICAgICAgIGxvd2VyVGV4dDogJ3doaWxlIHRoZSBsYXNlciBzZW5zb3JzIHRyYWNrZWQgZXZlcnkgYmVhbScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JwMDYtaW5kJyxcbiAgICAgICAgdHlwZTogJ2luZGVwZW5kZW50JyxcbiAgICAgICAgdGV4dDogJ1RoZSB0ZXN0IHJpZyBjcm9zc2VkIHRoZSBjZW50ZXIgc3BhbicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgam9pbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGluaXRpYWxDb25uZWN0b3I6ICdzZW1pY29sb24nLCAvLyBGbGF3ZWQgc2VtaWNvbG9uIGJlZm9yZSBkZXBlbmRlbnQgY2xhdXNlIVxuICAgICAgICBvcHRpb25zOiBbJ25vbmUnLCAnY29tbWEnLCAnc2VtaWNvbG9uJywgJ2dhcCddLFxuICAgICAgICB2YWxpZENvbm5lY3RvcnM6IFsnbm9uZSddLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIENMQVNTIDQ6IENPTVBPVU5ELUNPTVBMRVggKDIgQmx1ZXByaW50cylcbiAge1xuICAgIGlkOiAnYnAtMDcnLFxuICAgIGluZGV4OiA2LFxuICAgIGNvZGU6ICdCUC0wNycsXG4gICAgdGl0bGU6ICdHcmFuZCBDb21wb3VuZC1Db21wbGV4JyxcbiAgICBicmlkZ2VDbGFzczogJ2NvbXBvdW5kLWNvbXBsZXgnLFxuICAgIGNsYXNzTGFiZWw6ICdDTEFTUyA0IFx1MjAyMiBDT01QT1VORC1DT01QTEVYJyxcbiAgICBiYWRnZU5hbWU6ICdHcmFuZCBUcnVzcyBBcmNoaXRlY3QnLFxuICAgIGxvYWRCb251czogMjgwLFxuICAgIGNsYXNzaWZ5U2VudGVuY2U6ICdXaGVuIHRoZSBhbGFybSBzb3VuZGVkLCB0aGUgY3JldyBzZWFsZWQgdGhlIGRlY2ssIGFuZCB0aGUgY3JhbmVzIGhhbHRlZCBpbW1lZGlhdGVseS4nLFxuICAgIGNsYXNzaWZ5SGlnaGxpZ2h0czogW1xuICAgICAgeyB0ZXh0OiAnV2hlbiB0aGUgYWxhcm0gc291bmRlZCcsIGtpbmQ6ICdkZXBlbmRlbnQnIH0sXG4gICAgICB7IHRleHQ6ICcsICcsIGtpbmQ6ICdwdW5jdHVhdGlvbicgfSxcbiAgICAgIHsgdGV4dDogJ3RoZSBjcmV3IHNlYWxlZCB0aGUgZGVjaycsIGtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdGV4dDogJywgYW5kICcsIGtpbmQ6ICdwdW5jdHVhdGlvbicgfSxcbiAgICAgIHsgdGV4dDogJ3RoZSBjcmFuZXMgaGFsdGVkIGltbWVkaWF0ZWx5LicsIGtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICBdLFxuICAgIGNsYXNzaWZ5RXhwbGFuYXRpb246XG4gICAgICAnT25lIGRlcGVuZGVudCBjbGF1c2UgKyB0d28gaW5kZXBlbmRlbnQgY2xhdXNlcyBjcmVhdGUgYSBDb21wb3VuZC1Db21wbGV4IHNlbnRlbmNlLicsXG4gICAgZ29hbFByb21wdDpcbiAgICAgICdCdWlsZCAzLXNwYW4gQ29tcG91bmQtQ29tcGxleDogQW1iZXIgRGVwZW5kZW50IFsgLCBdIEJsdWUgSW5kZXBlbmRlbnQgWyAsIGFuZCAvIDsgXSBCbHVlIEluZGVwZW5kZW50LicsXG4gICAgc2xvdFR5cGVzOiBbJ2RlcGVuZGVudCcsICdpbmRlcGVuZGVudCcsICdpbmRlcGVuZGVudCddLFxuICAgIGV4cGVjdGVkUGllY2VJZHM6IFsnYnAwNy1kZXAnLCAnYnAwNy1pbmQxJywgJ2JwMDctaW5kMiddLFxuICAgIHBpZWNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2JwMDctaW5kMicsXG4gICAgICAgIHR5cGU6ICdpbmRlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdUaGUgZGVjayByZW1haW5lZCBjb21wbGV0ZWx5IGxldmVsJyxcbiAgICAgICAgbG93ZXJUZXh0OiAndGhlIGRlY2sgcmVtYWluZWQgY29tcGxldGVseSBsZXZlbCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JwMDctZGVwJyxcbiAgICAgICAgdHlwZTogJ2RlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdBbHRob3VnaCB0aGUgY2FueW9uIHdpbmRzIHN1cmdlZCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JwMDctaW5kMScsXG4gICAgICAgIHR5cGU6ICdpbmRlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdUaGUgbWFpbiB0cnVzcyBhYnNvcmJlZCB0aGUgZm9yY2UnLFxuICAgICAgICBsb3dlclRleHQ6ICd0aGUgbWFpbiB0cnVzcyBhYnNvcmJlZCB0aGUgZm9yY2UnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGpvaW50czogW1xuICAgICAge1xuICAgICAgICBpbml0aWFsQ29ubmVjdG9yOiAnY29tbWEnLFxuICAgICAgICBvcHRpb25zOiBbJ2NvbW1hJywgJ25vbmUnLCAnc2VtaWNvbG9uJywgJ2NvbW1hX2FuZCddLFxuICAgICAgICB2YWxpZENvbm5lY3RvcnM6IFsnY29tbWEnXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGluaXRpYWxDb25uZWN0b3I6ICdjb21tYScsIC8vIENvbW1hIHNwbGljZSB3YWl0aW5nIGF0IEoyIVxuICAgICAgICBvcHRpb25zOiBbJ2NvbW1hX2FuZCcsICdzZW1pY29sb24nLCAnY29tbWEnLCAnZ2FwJ10sXG4gICAgICAgIHZhbGlkQ29ubmVjdG9yczogWydjb21tYV9hbmQnLCAnc2VtaWNvbG9uJ10sXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2JwLTA4JyxcbiAgICBpbmRleDogNyxcbiAgICBjb2RlOiAnQlAtMDgnLFxuICAgIHRpdGxlOiAnTWFzdGVyIENhbnRpbGV2ZXIgVmlhZHVjdCcsXG4gICAgYnJpZGdlQ2xhc3M6ICdjb21wb3VuZC1jb21wbGV4JyxcbiAgICBjbGFzc0xhYmVsOiAnQ0xBU1MgNCBcdTIwMjIgQ09NUE9VTkQtQ09NUExFWCcsXG4gICAgYmFkZ2VOYW1lOiAnTWFzdGVyIFByb3NlIEFyY2hpdGVjdCcsXG4gICAgbG9hZEJvbnVzOiAzMjAsXG4gICAgY2xhc3NpZnlTZW50ZW5jZTpcbiAgICAgICdUaGUgYXJjaGl0ZWN0IGNoZWNrZWQgdGhlIHRlbnNpb24gcmVhZGluZ3MsIGFuZCB0aGUgZm9yZW1hbiBsb2dnZWQgdGhlIHJlc3VsdHMgYmVmb3JlIHRoZSByYWluIGFycml2ZWQuJyxcbiAgICBjbGFzc2lmeUhpZ2hsaWdodHM6IFtcbiAgICAgIHsgdGV4dDogJ1RoZSBhcmNoaXRlY3QgY2hlY2tlZCB0aGUgdGVuc2lvbiByZWFkaW5ncycsIGtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdGV4dDogJywgYW5kICcsIGtpbmQ6ICdwdW5jdHVhdGlvbicgfSxcbiAgICAgIHsgdGV4dDogJ3RoZSBmb3JlbWFuIGxvZ2dlZCB0aGUgcmVzdWx0cycsIGtpbmQ6ICdpbmRlcGVuZGVudCcgfSxcbiAgICAgIHsgdGV4dDogJyAnLCBraW5kOiAncHVuY3R1YXRpb24nIH0sXG4gICAgICB7IHRleHQ6ICdiZWZvcmUgdGhlIHJhaW4gYXJyaXZlZC4nLCBraW5kOiAnZGVwZW5kZW50JyB9LFxuICAgIF0sXG4gICAgY2xhc3NpZnlFeHBsYW5hdGlvbjpcbiAgICAgICdUd28gaW5kZXBlbmRlbnQgY2xhdXNlcyBqb2luZWQgYnkgXCIsIGFuZFwiIHBsdXMgYSB0cmFpbGluZyBkZXBlbmRlbnQgY2xhdXNlIG1ha2UgYSBDb21wb3VuZC1Db21wbGV4IHNlbnRlbmNlLicsXG4gICAgZ29hbFByb21wdDpcbiAgICAgICdGaW5hbCBWaWFkdWN0OiBCbHVlIEluZGVwZW5kZW50IFsgLCBzbyAvIDsgXSBCbHVlIEluZGVwZW5kZW50IFsgXHUyMjA1IF0gQW1iZXIgRGVwZW5kZW50LicsXG4gICAgc2xvdFR5cGVzOiBbJ2luZGVwZW5kZW50JywgJ2luZGVwZW5kZW50JywgJ2RlcGVuZGVudCddLFxuICAgIGV4cGVjdGVkUGllY2VJZHM6IFsnYnAwOC1pbmQxJywgJ2JwMDgtaW5kMicsICdicDA4LWRlcCddLFxuICAgIHBpZWNlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2JwMDgtZGVwJyxcbiAgICAgICAgdHlwZTogJ2RlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdCZWZvcmUgdGhlIGhlYXZ5IGNvbnZveSBhcnJpdmVkJyxcbiAgICAgICAgbG93ZXJUZXh0OiAnYmVmb3JlIHRoZSBoZWF2eSBjb252b3kgYXJyaXZlZCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2JwMDgtaW5kMScsXG4gICAgICAgIHR5cGU6ICdpbmRlcGVuZGVudCcsXG4gICAgICAgIHRleHQ6ICdUaGUgbGVhZCBhcmNoaXRlY3QgcmV2aXNlZCB0aGUgYmx1ZXByaW50JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYnAwOC1pbmQyJyxcbiAgICAgICAgdHlwZTogJ2luZGVwZW5kZW50JyxcbiAgICAgICAgdGV4dDogJ1RoZSB3ZWxkZXJzIHJlaW5mb3JjZWQgdGhlIHBpZXJzJyxcbiAgICAgICAgbG93ZXJUZXh0OiAndGhlIHdlbGRlcnMgcmVpbmZvcmNlZCB0aGUgcGllcnMnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGpvaW50czogW1xuICAgICAge1xuICAgICAgICBpbml0aWFsQ29ubmVjdG9yOiAnZ2FwJyxcbiAgICAgICAgb3B0aW9uczogWydjb21tYV9zbycsICdzZW1pY29sb24nLCAnY29tbWEnLCAnZ2FwJ10sXG4gICAgICAgIHZhbGlkQ29ubmVjdG9yczogWydjb21tYV9zbycsICdzZW1pY29sb24nXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGluaXRpYWxDb25uZWN0b3I6ICdjb21tYScsIC8vIFVubmVjZXNzYXJ5IGNvbW1hIGJlZm9yZSB0cmFpbGluZyBkZXBlbmRlbnQgY2xhdXNlIVxuICAgICAgICBvcHRpb25zOiBbJ25vbmUnLCAnY29tbWEnLCAnc2VtaWNvbG9uJywgJ2dhcCddLFxuICAgICAgICB2YWxpZENvbm5lY3RvcnM6IFsnbm9uZSddLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldFBpZWNlQnlJZChicDogQmx1ZXByaW50TGV2ZWwsIGlkOiBzdHJpbmcgfCBudWxsKTogQ2xhdXNlUGllY2UgfCBudWxsIHtcbiAgaWYgKCFpZCkgcmV0dXJuIG51bGw7XG4gIHJldHVybiBicC5waWVjZXMuZmluZCgocCkgPT4gcC5pZCA9PT0gaWQpID8/IG51bGw7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRDbGF1c2VGb3JTbG90KHBpZWNlOiBDbGF1c2VQaWVjZSwgc2xvdEluZGV4OiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoc2xvdEluZGV4ID09PSAwKSByZXR1cm4gcGllY2UudGV4dDtcbiAgaWYgKHBpZWNlLmxvd2VyVGV4dCkgcmV0dXJuIHBpZWNlLmxvd2VyVGV4dDtcbiAgcmV0dXJuIHBpZWNlLnRleHQuY2hhckF0KDApLnRvTG93ZXJDYXNlKCkgKyBwaWVjZS50ZXh0LnNsaWNlKDEpO1xufVxuXG4vKipcbiAqIEV2YWx1YXRlcyB0aGUgY3VycmVudCBicmlkZ2Ugc3BhbiBhbmQgcHJvZHVjZXMgY3Jpc3AgQ0FEIGRpYWdub3N0aWNzXG4gKiBmb3IgYm90aCB0aGUgR3JhbW1hciBMYXNlciBTY2FubmVyIGFuZCB0aGUgU3RyZXNzIFRlc3QuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZVNwYW4oXG4gIGJwOiBCbHVlcHJpbnRMZXZlbCxcbiAgcGxhY2VkSWRzOiAoc3RyaW5nIHwgbnVsbClbXSxcbiAgam9pbnRDb25uZWN0b3JzOiBDb25uZWN0b3JJZFtdXG4pOiBTcGFuRXZhbHVhdGlvbiB7XG4gIGNvbnN0IHBsYWNlZFBpZWNlcyA9IHBsYWNlZElkcy5tYXAoKGlkKSA9PiBnZXRQaWVjZUJ5SWQoYnAsIGlkKSk7XG4gIGNvbnN0IGFsbFNsb3RzRmlsbGVkID0gcGxhY2VkUGllY2VzLmV2ZXJ5KChwKSA9PiBwICE9PSBudWxsKTtcbiAgY29uc3QgaW5kQ291bnQgPSBwbGFjZWRQaWVjZXMuZmlsdGVyKChwKSA9PiBwPy50eXBlID09PSAnaW5kZXBlbmRlbnQnKS5sZW5ndGg7XG4gIGNvbnN0IGhhc0ZyYWdtZW50T25seSA9IGFsbFNsb3RzRmlsbGVkICYmIGluZENvdW50ID09PSAwO1xuXG4gIGxldCB3cm9uZ09yZGVyT3JEaXN0cmFjdG9yID0gZmFsc2U7XG4gIGlmIChhbGxTbG90c0ZpbGxlZCkge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYnAuc2xvdFR5cGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwaWVjZSA9IHBsYWNlZFBpZWNlc1tpXTtcbiAgICAgIGlmICghcGllY2UgfHwgcGllY2UuaXNEaXN0cmFjdG9yIHx8IHBpZWNlLnR5cGUgIT09IGJwLnNsb3RUeXBlc1tpXSkge1xuICAgICAgICB3cm9uZ09yZGVyT3JEaXN0cmFjdG9yID0gdHJ1ZTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3Qgam9pbnRFdmFsczogSm9pbnRFdmFsdWF0aW9uW10gPSBbXTtcbiAgbGV0IGhhc1Vuam9pbmVkR2FwID0gZmFsc2U7XG4gIGxldCBmaXJzdEZsYXdlZEpvaW50ID0gLTE7XG5cbiAgZm9yIChsZXQgaiA9IDA7IGogPCBicC5qb2ludHMubGVuZ3RoOyBqKyspIHtcbiAgICBjb25zdCBjb25uID0gam9pbnRDb25uZWN0b3JzW2pdID8/ICdnYXAnO1xuICAgIGNvbnN0IGxlZnRQaWVjZSA9IHBsYWNlZFBpZWNlc1tqXTtcbiAgICBjb25zdCByaWdodFBpZWNlID0gcGxhY2VkUGllY2VzW2ogKyAxXTtcbiAgICBjb25zdCBzcGVjID0gYnAuam9pbnRzW2pdO1xuXG4gICAgaWYgKCFsZWZ0UGllY2UgfHwgIXJpZ2h0UGllY2UpIHtcbiAgICAgIGpvaW50RXZhbHMucHVzaCh7XG4gICAgICAgIGpvaW50SW5kZXg6IGosXG4gICAgICAgIGNvbm5lY3RvcjogY29ubixcbiAgICAgICAgdmFsaWQ6IGZhbHNlLFxuICAgICAgICBpc1Vuam9pbmVkOiB0cnVlLFxuICAgICAgICBmbGF3Q29kZTogJ2VtcHR5X3Nsb3QnLFxuICAgICAgICBtZXNzYWdlOiAnRU1QVFkgU1BBTiBTTE9UIFx1MjAxNCBTbmFwIGNsYXVzZSBnaXJkZXJzIG9uIGJvdGggc2lkZXMuJyxcbiAgICAgIH0pO1xuICAgICAgaGFzVW5qb2luZWRHYXAgPSB0cnVlO1xuICAgICAgY29udGludWU7XG4gICAgfVxuXG4gICAgaWYgKGNvbm4gPT09ICdnYXAnKSB7XG4gICAgICBoYXNVbmpvaW5lZEdhcCA9IHRydWU7XG4gICAgICBqb2ludEV2YWxzLnB1c2goe1xuICAgICAgICBqb2ludEluZGV4OiBqLFxuICAgICAgICBjb25uZWN0b3I6IGNvbm4sXG4gICAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgICAgaXNVbmpvaW5lZDogdHJ1ZSxcbiAgICAgICAgZmxhd0NvZGU6ICd1bmpvaW5lZF9jaG9wcHknLFxuICAgICAgICBtZXNzYWdlOiAnVU5KT0lORUQgQ0hPUFBZIEJSRUFLIFx1MjAxNCBCcmlkZ2Ugd2lsbCBjb2xsYXBzZSB3aXRob3V0IGEgdmFsaWQgY29ubmVjdG9yIScsXG4gICAgICB9KTtcbiAgICAgIGNvbnRpbnVlO1xuICAgIH1cblxuICAgIGNvbnN0IGlzRXhwZWN0ZWRPcmRlciA9XG4gICAgICBsZWZ0UGllY2UudHlwZSA9PT0gYnAuc2xvdFR5cGVzW2pdICYmIHJpZ2h0UGllY2UudHlwZSA9PT0gYnAuc2xvdFR5cGVzW2ogKyAxXTtcblxuICAgIGlmIChpc0V4cGVjdGVkT3JkZXIgJiYgc3BlYy52YWxpZENvbm5lY3RvcnMuaW5jbHVkZXMoY29ubikpIHtcbiAgICAgIGpvaW50RXZhbHMucHVzaCh7XG4gICAgICAgIGpvaW50SW5kZXg6IGosXG4gICAgICAgIGNvbm5lY3RvcjogY29ubixcbiAgICAgICAgdmFsaWQ6IHRydWUsXG4gICAgICAgIGlzVW5qb2luZWQ6IGZhbHNlLFxuICAgICAgICBmbGF3Q29kZTogJ29rJyxcbiAgICAgICAgbWVzc2FnZTogJ0pPSU5UIE9LIFx1MjAxNCBMb2FkLWJlYXJpbmcgcHVuY3R1YXRpb24gdmVyaWZpZWQuJyxcbiAgICAgIH0pO1xuICAgICAgY29udGludWU7XG4gICAgfVxuXG4gICAgLy8gU3BlY2lmaWMgZ3JhbW1hciBmbGF3IGRpYWdub3N0aWNzXG4gICAgbGV0IGZsYXdDb2RlOiBKb2ludEV2YWx1YXRpb25bJ2ZsYXdDb2RlJ10gPSAnd3JvbmdfY29ubmVjdG9yJztcbiAgICBsZXQgbWVzc2FnZSA9ICdTVFJVQ1RVUkFMIEZMQVcgXHUyMDE0IFNlbGVjdCB2YWxpZCBwdW5jdHVhdGlvbiBmb3IgdGhpcyBjbGF1c2Ugam9pbnQuJztcblxuICAgIGlmIChsZWZ0UGllY2UudHlwZSA9PT0gJ2luZGVwZW5kZW50JyAmJiByaWdodFBpZWNlLnR5cGUgPT09ICdpbmRlcGVuZGVudCcpIHtcbiAgICAgIGlmIChjb25uID09PSAnY29tbWEnKSB7XG4gICAgICAgIGZsYXdDb2RlID0gJ2NvbW1hX3NwbGljZSc7XG4gICAgICAgIG1lc3NhZ2UgPSAnQ09NTUEgU1BMSUNFISBUd28gaW5kZXBlbmRlbnQgY2xhdXNlcyBuZWVkIFwiLCArIEZBTkJPWVNcIiBvciBcIjtcIi4nO1xuICAgICAgfSBlbHNlIGlmIChjb25uID09PSAnbm9uZScpIHtcbiAgICAgICAgZmxhd0NvZGUgPSAncnVuX29uJztcbiAgICAgICAgbWVzc2FnZSA9ICdSVU4tT04gRlVTRUQgU0VOVEVOQ0UhIFNlcGFyYXRlIGluZGVwZW5kZW50IGNsYXVzZXMgd2l0aCBcIiwgKyBGQU5CT1lTXCIgb3IgXCI7XCIuJztcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKGxlZnRQaWVjZS50eXBlID09PSAnZGVwZW5kZW50JyAmJiByaWdodFBpZWNlLnR5cGUgPT09ICdpbmRlcGVuZGVudCcpIHtcbiAgICAgIGlmIChjb25uID09PSAnbm9uZScpIHtcbiAgICAgICAgZmxhd0NvZGUgPSAnbWlzc2luZ19pbnRyb19jb21tYSc7XG4gICAgICAgIG1lc3NhZ2UgPSAnTUlTU0lORyBDT01NQSEgUGxhY2UgYSBjb21tYSAoXCIsXCIpIGFmdGVyIGFuIGludHJvZHVjdG9yeSBkZXBlbmRlbnQgY2xhdXNlLic7XG4gICAgICB9IGVsc2UgaWYgKGNvbm4gPT09ICdzZW1pY29sb24nKSB7XG4gICAgICAgIGZsYXdDb2RlID0gJ2JhZF9zZW1pY29sb24nO1xuICAgICAgICBtZXNzYWdlID0gJ0lOVkFMSUQgU0VNSUNPTE9OISBTZW1pY29sb25zIG9ubHkgam9pbiB0d28gaW5kZXBlbmRlbnQgY2xhdXNlczsgdXNlIFwiLFwiLic7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtZXNzYWdlID0gJ1VzZSBhIHNpbXBsZSBjb21tYSAoXCIsXCIpIGFmdGVyIGFuIGludHJvZHVjdG9yeSBkZXBlbmRlbnQgY2xhdXNlLic7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChsZWZ0UGllY2UudHlwZSA9PT0gJ2luZGVwZW5kZW50JyAmJiByaWdodFBpZWNlLnR5cGUgPT09ICdkZXBlbmRlbnQnKSB7XG4gICAgICBpZiAoY29ubiA9PT0gJ3NlbWljb2xvbicpIHtcbiAgICAgICAgZmxhd0NvZGUgPSAnYmFkX3NlbWljb2xvbic7XG4gICAgICAgIG1lc3NhZ2UgPSAnSU5WQUxJRCBTRU1JQ09MT04hIE5ldmVyIHVzZSBcIjtcIiBiZWZvcmUgYSBkZXBlbmRlbnQgY2xhdXNlOyB1c2UgXHUyMjA1IChOb25lKS4nO1xuICAgICAgfSBlbHNlIGlmIChjb25uID09PSAnY29tbWEnKSB7XG4gICAgICAgIGZsYXdDb2RlID0gJ2JhZF90cmFpbGluZ19jb21tYSc7XG4gICAgICAgIG1lc3NhZ2UgPSAnVU5ORUNFU1NBUlkgQ09NTUEhIFRyYWlsaW5nIGRlcGVuZGVudCBjbGF1c2VzIGNvbm5lY3QgY2xlYW5seSB3aXRoIFx1MjIwNSAoTm8gUHVuY3R1YXRpb24pLic7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKGZpcnN0Rmxhd2VkSm9pbnQgPT09IC0xKSBmaXJzdEZsYXdlZEpvaW50ID0gajtcbiAgICBqb2ludEV2YWxzLnB1c2goe1xuICAgICAgam9pbnRJbmRleDogaixcbiAgICAgIGNvbm5lY3RvcjogY29ubixcbiAgICAgIHZhbGlkOiBmYWxzZSxcbiAgICAgIGlzVW5qb2luZWQ6IGZhbHNlLFxuICAgICAgZmxhd0NvZGUsXG4gICAgICBtZXNzYWdlLFxuICAgIH0pO1xuICB9XG5cbiAgbGV0IGNvbGxhcHNlUmVhc29uOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgaWYgKCFhbGxTbG90c0ZpbGxlZCkge1xuICAgIGNvbGxhcHNlUmVhc29uID0gJ0lOQ09NUExFVEUgU1BBTiBcdTIwMTQgU25hcCBhbGwgcmVxdWlyZWQgY2xhdXNlIGdpcmRlcnMgYmVmb3JlIHN0cmVzcyB0ZXN0aW5nISc7XG4gIH0gZWxzZSBpZiAoaGFzRnJhZ21lbnRPbmx5KSB7XG4gICAgY29sbGFwc2VSZWFzb24gPVxuICAgICAgJ0ZSQUdNRU5UIENPTExBUFNFIFx1MjAxNCBBIGRlcGVuZGVudCBjbGF1c2UgY2Fubm90IHN0YW5kIGFsb25lIHdpdGhvdXQgYSBCbHVlIEluZGVwZW5kZW50IEdpcmRlciEnO1xuICB9IGVsc2UgaWYgKHdyb25nT3JkZXJPckRpc3RyYWN0b3IpIHtcbiAgICBjb2xsYXBzZVJlYXNvbiA9XG4gICAgICAnV1JPTkcgQ0xBVVNFIE9SREVSIFx1MjAxNCBNYXRjaCBlYWNoIHNsb3QgY29sb3IgKEJsdWUgPSBJbmRlcGVuZGVudCwgQW1iZXIgPSBEZXBlbmRlbnQpISc7XG4gIH0gZWxzZSBpZiAoaGFzVW5qb2luZWRHYXApIHtcbiAgICBjb2xsYXBzZVJlYXNvbiA9XG4gICAgICAnVU5KT0lORUQgQ0hPUFBZIENPTExBUFNFIFx1MjAxNCBDaG9wcHkgc2VudGVuY2VzIGxlZnQgdW5qb2luZWQgc25hcHBlZCB1bmRlciBsb2FkISc7XG4gIH1cblxuICBjb25zdCBhbGxWYWxpZCA9XG4gICAgY29sbGFwc2VSZWFzb24gPT09IG51bGwgJiZcbiAgICBqb2ludEV2YWxzLmV2ZXJ5KChlKSA9PiBlLnZhbGlkKTtcblxuICByZXR1cm4ge1xuICAgIGFsbFNsb3RzRmlsbGVkLFxuICAgIGhhc0ZyYWdtZW50T25seSxcbiAgICB3cm9uZ09yZGVyT3JEaXN0cmFjdG9yLFxuICAgIGhhc1Vuam9pbmVkR2FwLFxuICAgIGpvaW50RXZhbHMsXG4gICAgZmlyc3RGbGF3ZWRKb2ludCxcbiAgICBjb2xsYXBzZVJlYXNvbixcbiAgICBhbGxWYWxpZCxcbiAgfTtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBCTFVFUFJJTlRTLFxuICBDT05ORUNUT1JTLFxuICBldmFsdWF0ZVNwYW4sXG4gIGZvcm1hdENsYXVzZUZvclNsb3QsXG4gIGdldFBpZWNlQnlJZCxcbn0gZnJvbSAnLi9ibHVlcHJpbnRzJztcbmltcG9ydCB0eXBlIHtcbiAgQmx1ZXByaW50TGV2ZWwsXG4gIENvbm5lY3RvcklkLFxuICBHYW1lUGhhc2UsXG4gIEpvaW50VmlzdWFsU3RhdGUsXG4gIFNwYW5FdmFsdWF0aW9uLFxufSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFNsb3RSZWN0IHtcbiAgaW5kZXg6IG51bWJlcjtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBjeDogbnVtYmVyO1xuICBjeTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgSm9pbnRQb3Mge1xuICBpbmRleDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGYWxsaW5nR2lyZGVyIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByb3Q6IG51bWJlcjtcbiAgdnJvdDogbnVtYmVyO1xuICBpc0luZDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBCcmlkZ2VTY2VuZUNhbGxiYWNrcyB7XG4gIG9uU2xvdENsaWNrOiAoc2xvdEluZGV4OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uSm9pbnRDbGljazogKGpvaW50SW5kZXg6IG51bWJlciwgc2NyZWVuWDogbnVtYmVyLCBzY3JlZW5ZOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uRnJhY3R1cmVIaXQ6IChqb2ludEluZGV4OiBudW1iZXIsIG1lc3NhZ2U6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Db2xsYXBzZUhpdDogKHJlYXNvbjogc3RyaW5nKSA9PiB2b2lkO1xuICBvblN0cmVzc1Rlc3RQYXNzZWQ6ICgpID0+IHZvaWQ7XG4gIG9uUGxheVNmeDogKFxuICAgIGtleTogJ3NuYXAnIHwgJ2xhc2VyX3NjYW4nIHwgJ3J1bWJsZScgfCAnZnJhY3R1cmUnIHwgJ3RpdGFuaXVtX2Z1c2UnIHwgJ3Bhc3NfZmFuZmFyZScgfCAnY29sbGFwc2UnXG4gICkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEJyaWRnZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3MhOiBCcmlkZ2VTY2VuZUNhbGxiYWNrcztcblxuICBwcml2YXRlIGJsdWVwcmludDogQmx1ZXByaW50TGV2ZWwgPSBCTFVFUFJJTlRTWzBdO1xuICBwcml2YXRlIHBoYXNlOiBHYW1lUGhhc2UgPSAndGl0bGUnO1xuICBwcml2YXRlIHBsYWNlZElkczogKHN0cmluZyB8IG51bGwpW10gPSBbXTtcbiAgcHJpdmF0ZSBqb2ludENvbm5lY3RvcnM6IENvbm5lY3RvcklkW10gPSBbXTtcbiAgcHJpdmF0ZSBqb2ludFN0YXRlczogSm9pbnRWaXN1YWxTdGF0ZVtdID0gW107XG4gIHByaXZhdGUgc2VsZWN0ZWRQaWVjZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzY2FubmVyQWN0aXZlID0gZmFsc2U7XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5XG4gIHByaXZhdGUgZGVja1kgPSAzMDA7XG4gIHByaXZhdGUgc3BhbkxlZnRYID0gMTYwO1xuICBwcml2YXRlIHNwYW5SaWdodFggPSA5NjA7XG4gIHByaXZhdGUgc2xvdFJlY3RzOiBTbG90UmVjdFtdID0gW107XG4gIHByaXZhdGUgam9pbnRQb3NpdGlvbnM6IEpvaW50UG9zW10gPSBbXTtcblxuICAvLyBHcmFwaGljcyBsYXllcnNcbiAgcHJpdmF0ZSBiZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBicmlkZ2VHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGV4dExheWVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0cnVjayE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICAvLyBEeW5hbWljIHRleHQgbGFiZWxzIHJlYnVpbHQgY2xlYW5seSBvbiBzdGF0ZS9sYXlvdXQgY2hhbmdlXG4gIHByaXZhdGUgZHluYW1pY1RleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG5cbiAgLy8gQW5pbWF0aW9uIC8gc2ltdWxhdGlvbiBzdGF0ZVxuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNjYW5Qcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgdHJ1Y2tYID0gODA7XG4gIHByaXZhdGUgdHJ1Y2tZID0gMzAwO1xuICBwcml2YXRlIHRydWNrQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgdHJ1Y2tTcGVlZCA9IDI0MDtcbiAgcHJpdmF0ZSB0cnVja1RhcmdldFN0b3BYID0gMDtcbiAgcHJpdmF0ZSB0cnVja091dGNvbWU6ICdub25lJyB8ICdwYXNzJyB8ICdmcmFjdHVyZScgfCAnY29sbGFwc2UnID0gJ25vbmUnO1xuICBwcml2YXRlIHRydWNrRmxhd0pvaW50ID0gLTE7XG4gIHByaXZhdGUgdHJ1Y2tGbGF3TXNnID0gJyc7XG4gIHByaXZhdGUgdHJ1Y2tDb2xsYXBzZVJlYXNvbiA9ICcnO1xuICBwcml2YXRlIHRydWNrUnVtYmxlQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIHBhc3NHbG93ID0gMDtcbiAgcHJpdmF0ZSBzaGFrZVRpbWUgPSAwO1xuICBwcml2YXRlIHNoYWtlSW50ZW5zaXR5ID0gMDtcblxuICBwcml2YXRlIHBhcnRpY2xlczogU3BhcmtQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZmFsbGluZ0dpcmRlcnM6IEZhbGxpbmdHaXJkZXJbXSA9IFtdO1xuICBwcml2YXRlIGlzUGF1c2VkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdCcmlkZ2VTY2VuZScgfSk7XG4gIH1cblxuICBzZXRDYWxsYmFja3MoY2I6IEJyaWRnZVNjZW5lQ2FsbGJhY2tzKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYjtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygndGVzdF90cnVjaycpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Rlc3RfdHJ1Y2snLCAnYXNzZXRzL3Nwcml0ZXMvdGVzdF90cnVjay5wbmcnKTtcbiAgICB9XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZmFsbGluZ0dpcmRlcnMgPSBbXTtcbiAgICB0aGlzLmR5bmFtaWNUZXh0cyA9IFtdO1xuXG4gICAgdGhpcy5iZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5icmlkZ2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEwKTtcbiAgICB0aGlzLnRleHRMYXllciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgyMCk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMzUpO1xuXG4gICAgdGhpcy50cnVjayA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoODAsIDMwMCwgJ3Rlc3RfdHJ1Y2snKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuOTYpXG4gICAgICAuc2V0RGVwdGgoMjUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQoKTtcbiAgICB0aGlzLnNldHVwUG9pbnRlcklucHV0KCk7XG5cbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWJ1aWxkU3RhdGljQW5kTGFiZWxzKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICBpZiAoIXRoaXMuc3lzIHx8ICF0aGlzLnN5cy5pc0FjdGl2ZSgpKSByZXR1cm47XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KCk7XG4gICAgdGhpcy5yZWJ1aWxkU3RhdGljQW5kTGFiZWxzKCk7XG4gIH07XG5cbiAgcHJpdmF0ZSBzZXR1cFBvaW50ZXJJbnB1dCgpOiB2b2lkIHtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScgfHwgdGhpcy5waGFzZSA9PT0gJ2NsYXNzaWZ5JyB8fCB0aGlzLnBoYXNlID09PSAndGVzdGluZycpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3QgcHggPSBwb2ludGVyLng7XG4gICAgICBjb25zdCBweSA9IHBvaW50ZXIueTtcblxuICAgICAgLy8gMS4gQ2hlY2sgam9pbnQgbm9kZXMgZmlyc3QgKGhpZ2hlciBwcmlvcml0eSB0aGFuIHNsb3RzKVxuICAgICAgZm9yIChjb25zdCBqcCBvZiB0aGlzLmpvaW50UG9zaXRpb25zKSB7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHB4IC0ganAueCwgcHkgLSBqcC55KTtcbiAgICAgICAgaWYgKGRpc3QgPD0ganAucmFkaXVzICsgMTQpIHtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Kb2ludENsaWNrKGpwLmluZGV4LCBqcC54LCBqcC55KTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gMi4gQ2hlY2sgc2xvdHMgKG9ubHkgaW4gYXNzZW1ibGUgcGhhc2UpXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2Fzc2VtYmxlJykge1xuICAgICAgICBmb3IgKGNvbnN0IHNyIG9mIHRoaXMuc2xvdFJlY3RzKSB7XG4gICAgICAgICAgaWYgKHB4ID49IHNyLnggJiYgcHggPD0gc3IueCArIHNyLncgJiYgcHkgPj0gc3IueSAtIDEyICYmIHB5IDw9IHNyLnkgKyBzci5oICsgMTIpIHtcbiAgICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblNsb3RDbGljayhzci5pbmRleCk7XG4gICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICAvKiogQ2FsbGVkIGJ5IEhUTUwgZHJhZy1hbmQtZHJvcCB3aGVuIGRyb3BwaW5nIGEgcGllY2Ugb250byB0aGUgY2FudmFzLiAqL1xuICBnZXRTbG90SW5kZXhBdFBvaW50KGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5nYW1lLmNhbnZhcy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB4ID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICBjb25zdCB5ID0gY2xpZW50WSAtIHJlY3QudG9wO1xuICAgIGZvciAoY29uc3Qgc3Igb2YgdGhpcy5zbG90UmVjdHMpIHtcbiAgICAgIGlmICh4ID49IHNyLnggLSAxNiAmJiB4IDw9IHNyLnggKyBzci53ICsgMTYgJiYgeSA+PSBzci55IC0gNDAgJiYgeSA8PSBzci55ICsgc3IuaCArIDQwKSB7XG4gICAgICAgIHJldHVybiBzci5pbmRleDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIC0xO1xuICB9XG5cbiAgZ2V0Sm9pbnRTY3JlZW5Qb3NpdGlvbihqb2ludEluZGV4OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0gfCBudWxsIHtcbiAgICBjb25zdCBqcCA9IHRoaXMuam9pbnRQb3NpdGlvbnNbam9pbnRJbmRleF07XG4gICAgaWYgKCFqcCkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgeDoganAueCwgeToganAueSB9O1xuICB9XG5cbiAgc3luY1N0YXRlKHBhcmFtczoge1xuICAgIGJsdWVwcmludDogQmx1ZXByaW50TGV2ZWw7XG4gICAgcGhhc2U6IEdhbWVQaGFzZTtcbiAgICBwbGFjZWRJZHM6IChzdHJpbmcgfCBudWxsKVtdO1xuICAgIGpvaW50Q29ubmVjdG9yczogQ29ubmVjdG9ySWRbXTtcbiAgICBqb2ludFN0YXRlczogSm9pbnRWaXN1YWxTdGF0ZVtdO1xuICAgIHNlbGVjdGVkUGllY2VJZDogc3RyaW5nIHwgbnVsbDtcbiAgICBzY2FubmVyQWN0aXZlOiBib29sZWFuO1xuICB9KTogdm9pZCB7XG4gICAgdGhpcy5ibHVlcHJpbnQgPSBwYXJhbXMuYmx1ZXByaW50O1xuICAgIHRoaXMucGhhc2UgPSBwYXJhbXMucGhhc2U7XG4gICAgdGhpcy5wbGFjZWRJZHMgPSBbLi4ucGFyYW1zLnBsYWNlZElkc107XG4gICAgdGhpcy5qb2ludENvbm5lY3RvcnMgPSBbLi4ucGFyYW1zLmpvaW50Q29ubmVjdG9yc107XG4gICAgdGhpcy5qb2ludFN0YXRlcyA9IFsuLi5wYXJhbXMuam9pbnRTdGF0ZXNdO1xuICAgIHRoaXMuc2VsZWN0ZWRQaWVjZUlkID0gcGFyYW1zLnNlbGVjdGVkUGllY2VJZDtcbiAgICB0aGlzLnNjYW5uZXJBY3RpdmUgPSBwYXJhbXMuc2Nhbm5lckFjdGl2ZTtcblxuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnY29sbGFwc2VkJykge1xuICAgICAgdGhpcy5mYWxsaW5nR2lyZGVycyA9IFtdO1xuICAgIH1cbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3Rlc3RpbmcnICYmIHRoaXMucGhhc2UgIT09ICdmcmFjdHVyZV9yZXBhaXInICYmIHRoaXMucGhhc2UgIT09ICdwYXNzZWQnKSB7XG4gICAgICB0aGlzLnRydWNrQWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnRydWNrT3V0Y29tZSA9ICdub25lJztcbiAgICAgIGlmICh0aGlzLnRydWNrKSB0aGlzLnRydWNrLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3Bhc3NlZCcpIHtcbiAgICAgIHRoaXMucGFzc0dsb3cgPSAxO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2Fzc2VtYmxlJyB8fCB0aGlzLnBoYXNlID09PSAnY2xhc3NpZnknKSB7XG4gICAgICB0aGlzLnBhc3NHbG93ID0gMDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zeXM/LmlzQWN0aXZlKCkpIHtcbiAgICAgIHRoaXMuY29tcHV0ZUxheW91dCgpO1xuICAgICAgdGhpcy5yZWJ1aWxkU3RhdGljQW5kTGFiZWxzKCk7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlclNuYXBTcGFya3Moc2xvdEluZGV4OiBudW1iZXIsIGlzSW5kZXBlbmRlbnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBzciA9IHRoaXMuc2xvdFJlY3RzW3Nsb3RJbmRleF07XG4gICAgaWYgKCFzcikgcmV0dXJuO1xuICAgIGNvbnN0IGNvbG9yID0gaXNJbmRlcGVuZGVudCA/IDB4NjBhNWZhIDogMHhmYmJmMjQ7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhzci5jeCwgc3IuY3ksIDE2LCBjb2xvciwgMTYwKTtcbiAgfVxuXG4gIHRyaWdnZXJUaXRhbml1bUZ1c2lvbihqb2ludEluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBqcCA9IHRoaXMuam9pbnRQb3NpdGlvbnNbam9pbnRJbmRleF07XG4gICAgaWYgKCFqcCkgcmV0dXJuO1xuICAgIHRoaXMuc3Bhd25TcGFya3MoanAueCwganAueSwgMzQsIDB4ZjhmYWZjLCAyNjApO1xuICAgIHRoaXMuc3Bhd25TcGFya3MoanAueCwganAueSwgMTgsIDB4MzhiZGY4LCAxODApO1xuICAgIHRoaXMuc2hha2VUaW1lID0gMC4yMjtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gNDtcbiAgfVxuXG4gIHN0YXJ0U3RyZXNzVGVzdFJ1bihldmFsUmVzdWx0OiBTcGFuRXZhbHVhdGlvbik6IHZvaWQge1xuICAgIHRoaXMuY29tcHV0ZUxheW91dCgpO1xuICAgIHRoaXMuZmFsbGluZ0dpcmRlcnMgPSBbXTtcbiAgICB0aGlzLnRydWNrQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnRydWNrWCA9IE1hdGgubWF4KDU4LCB0aGlzLnNwYW5MZWZ0WCAtIDU4KTtcbiAgICB0aGlzLnRydWNrWSA9IHRoaXMuZGVja1k7XG4gICAgdGhpcy50cnVja1NwZWVkID0gTWF0aC5tYXgoMjEwLCAodGhpcy5zcGFuUmlnaHRYIC0gdGhpcy5zcGFuTGVmdFgpICogMC40Mik7XG4gICAgdGhpcy50cnVja1J1bWJsZUNvb2xkb3duID0gMDtcbiAgICB0aGlzLnBhc3NHbG93ID0gMDtcblxuICAgIGlmIChldmFsUmVzdWx0LmNvbGxhcHNlUmVhc29uKSB7XG4gICAgICB0aGlzLnRydWNrT3V0Y29tZSA9ICdjb2xsYXBzZSc7XG4gICAgICB0aGlzLnRydWNrQ29sbGFwc2VSZWFzb24gPSBldmFsUmVzdWx0LmNvbGxhcHNlUmVhc29uO1xuICAgICAgLy8gQ29sbGFwc2UgYXQgdGhlIGZpcnN0IGVtcHR5L3Vuam9pbmVkIHNsb3Qgb3IgbWlkcG9pbnRcbiAgICAgIGNvbnN0IGdhcEpvaW50ID0gZXZhbFJlc3VsdC5qb2ludEV2YWxzLmZpbmQoKGUpID0+IGUuaXNVbmpvaW5lZCk7XG4gICAgICBpZiAoZ2FwSm9pbnQgJiYgdGhpcy5qb2ludFBvc2l0aW9uc1tnYXBKb2ludC5qb2ludEluZGV4XSkge1xuICAgICAgICB0aGlzLnRydWNrVGFyZ2V0U3RvcFggPSB0aGlzLmpvaW50UG9zaXRpb25zW2dhcEpvaW50LmpvaW50SW5kZXhdLnggLSAxNjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHJ1Y2tUYXJnZXRTdG9wWCA9ICh0aGlzLnNwYW5MZWZ0WCArIHRoaXMuc3BhblJpZ2h0WCkgKiAwLjU7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChldmFsUmVzdWx0LmZpcnN0Rmxhd2VkSm9pbnQgIT09IC0xKSB7XG4gICAgICB0aGlzLnRydWNrT3V0Y29tZSA9ICdmcmFjdHVyZSc7XG4gICAgICB0aGlzLnRydWNrRmxhd0pvaW50ID0gZXZhbFJlc3VsdC5maXJzdEZsYXdlZEpvaW50O1xuICAgICAgdGhpcy50cnVja0ZsYXdNc2cgPVxuICAgICAgICBldmFsUmVzdWx0LmpvaW50RXZhbHNbZXZhbFJlc3VsdC5maXJzdEZsYXdlZEpvaW50XT8ubWVzc2FnZSA/P1xuICAgICAgICAnU1RSRVNTIEZSQUNUVVJFIFx1MjAxNCBSZXBhaXIgcHVuY3R1YXRpb24gam9pbnQhJztcbiAgICAgIGNvbnN0IGpwID0gdGhpcy5qb2ludFBvc2l0aW9uc1t0aGlzLnRydWNrRmxhd0pvaW50XTtcbiAgICAgIHRoaXMudHJ1Y2tUYXJnZXRTdG9wWCA9IGpwID8ganAueCAtIDM2IDogKHRoaXMuc3BhbkxlZnRYICsgdGhpcy5zcGFuUmlnaHRYKSAqIDAuNTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50cnVja091dGNvbWUgPSAncGFzcyc7XG4gICAgICB0aGlzLnRydWNrVGFyZ2V0U3RvcFggPSBNYXRoLm1pbih0aGlzLnNjYWxlLndpZHRoIC0gNTIsIHRoaXMuc3BhblJpZ2h0WCArIDY0KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50cnVjaykge1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1pbigwLjc2LCBNYXRoLm1heCgwLjQ2LCB0aGlzLnNjYWxlLndpZHRoIC8gMTYwMCkpO1xuICAgICAgdGhpcy50cnVjay5zZXRTY2FsZShzY2FsZSk7XG4gICAgICB0aGlzLnRydWNrLnNldFBvc2l0aW9uKHRoaXMudHJ1Y2tYLCB0aGlzLnRydWNrWSkuc2V0QW5nbGUoMCkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uUGxheVNmeCgncnVtYmxlJyk7XG4gIH1cblxuICByZXN1bWVTdHJlc3NUZXN0QWZ0ZXJSZXBhaXIoZXZhbFJlc3VsdDogU3BhbkV2YWx1YXRpb24pOiB2b2lkIHtcbiAgICB0aGlzLnRydWNrQWN0aXZlID0gdHJ1ZTtcbiAgICBpZiAoZXZhbFJlc3VsdC5maXJzdEZsYXdlZEpvaW50ICE9PSAtMSkge1xuICAgICAgdGhpcy50cnVja091dGNvbWUgPSAnZnJhY3R1cmUnO1xuICAgICAgdGhpcy50cnVja0ZsYXdKb2ludCA9IGV2YWxSZXN1bHQuZmlyc3RGbGF3ZWRKb2ludDtcbiAgICAgIHRoaXMudHJ1Y2tGbGF3TXNnID1cbiAgICAgICAgZXZhbFJlc3VsdC5qb2ludEV2YWxzW2V2YWxSZXN1bHQuZmlyc3RGbGF3ZWRKb2ludF0/Lm1lc3NhZ2UgPz9cbiAgICAgICAgJ1NUUkVTUyBGUkFDVFVSRSBcdTIwMTQgUmVwYWlyIHB1bmN0dWF0aW9uIGpvaW50ISc7XG4gICAgICBjb25zdCBqcCA9IHRoaXMuam9pbnRQb3NpdGlvbnNbdGhpcy50cnVja0ZsYXdKb2ludF07XG4gICAgICB0aGlzLnRydWNrVGFyZ2V0U3RvcFggPSBqcCA/IGpwLnggLSAzNiA6ICh0aGlzLnNwYW5MZWZ0WCArIHRoaXMuc3BhblJpZ2h0WCkgKiAwLjU7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHJ1Y2tPdXRjb21lID0gJ3Bhc3MnO1xuICAgICAgdGhpcy50cnVja1RhcmdldFN0b3BYID0gTWF0aC5taW4odGhpcy5zY2FsZS53aWR0aCAtIDUyLCB0aGlzLnNwYW5SaWdodFggKyA2NCk7XG4gICAgfVxuICAgIHRoaXMuY2FsbGJhY2tzPy5vblBsYXlTZngoJ3J1bWJsZScpO1xuICB9XG5cbiAgZ2V0VHJ1Y2tQb3NpdGlvbigpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7IHg6IE1hdGgucm91bmQodGhpcy50cnVja1gpLCB5OiBNYXRoLnJvdW5kKHRoaXMudHJ1Y2tZKSB9O1xuICB9XG5cbiAgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNQYXVzZWQgPSBwYXVzZWQ7XG4gIH1cblxuICAvKiogRGV0ZXJtaW5pc3RpYyBzaW11bGF0aW9uIHN0ZXAgZm9yIHdpbmRvdy5nYW1lLnNpbShzZWNvbmRzKS4gKi9cbiAgc3RlcFNpbXVsYXRpb24oZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZHRTZWNvbmRzLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBTY2FubmVyIHN3ZWVwXG4gICAgaWYgKHRoaXMuc2Nhbm5lckFjdGl2ZSB8fCB0aGlzLnBoYXNlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnNjYW5Qcm9ncmVzcyA9ICh0aGlzLnNjYW5Qcm9ncmVzcyArIGR0ICogMC40MikgJSAxO1xuICAgIH1cblxuICAgIC8vIFNjcmVlbiBzaGFrZSBkZWNheVxuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWUgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gVHJ1Y2sgc3RyZXNzIHRlc3QgbW90aW9uXG4gICAgaWYgKHRoaXMudHJ1Y2tBY3RpdmUgJiYgdGhpcy5waGFzZSA9PT0gJ3Rlc3RpbmcnKSB7XG4gICAgICB0aGlzLnRydWNrWCArPSB0aGlzLnRydWNrU3BlZWQgKiBkdDtcbiAgICAgIHRoaXMudHJ1Y2tSdW1ibGVDb29sZG93biAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnRydWNrUnVtYmxlQ29vbGRvd24gPD0gMCkge1xuICAgICAgICB0aGlzLnRydWNrUnVtYmxlQ29vbGRvd24gPSAwLjU4O1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25QbGF5U2Z4KCdydW1ibGUnKTtcbiAgICAgIH1cblxuICAgICAgLy8gU3VidGxlIGRlY2sgZGVmbGVjdGlvbiB1bmRlciB0cnVja1xuICAgICAgY29uc3Qgc3BhblcgPSBNYXRoLm1heCgxLCB0aGlzLnNwYW5SaWdodFggLSB0aGlzLnNwYW5MZWZ0WCk7XG4gICAgICBjb25zdCBub3JtID0gUGhhc2VyLk1hdGguQ2xhbXAoKHRoaXMudHJ1Y2tYIC0gdGhpcy5zcGFuTGVmdFgpIC8gc3BhblcsIDAsIDEpO1xuICAgICAgY29uc3Qgc2FnID0gTWF0aC5zaW4obm9ybSAqIE1hdGguUEkpICogNS41O1xuICAgICAgdGhpcy50cnVja1kgPSB0aGlzLmRlY2tZICsgc2FnICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMzIpICogMS4xO1xuXG4gICAgICBpZiAodGhpcy50cnVja1ggPj0gdGhpcy50cnVja1RhcmdldFN0b3BYKSB7XG4gICAgICAgIHRoaXMudHJ1Y2tYID0gdGhpcy50cnVja1RhcmdldFN0b3BYO1xuICAgICAgICB0aGlzLnRydWNrQWN0aXZlID0gZmFsc2U7XG5cbiAgICAgICAgaWYgKHRoaXMudHJ1Y2tPdXRjb21lID09PSAnY29sbGFwc2UnKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyQ29sbGFwc2VQaHlzaWNzKCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uUGxheVNmeCgnY29sbGFwc2UnKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25Db2xsYXBzZUhpdCh0aGlzLnRydWNrQ29sbGFwc2VSZWFzb24pO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMudHJ1Y2tPdXRjb21lID09PSAnZnJhY3R1cmUnKSB7XG4gICAgICAgICAgY29uc3QganAgPSB0aGlzLmpvaW50UG9zaXRpb25zW3RoaXMudHJ1Y2tGbGF3Sm9pbnRdO1xuICAgICAgICAgIGlmIChqcCkge1xuICAgICAgICAgICAgdGhpcy5zcGF3blNwYXJrcyhqcC54LCBqcC55LCAyNiwgMHhlZjQ0NDQsIDIxMCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIHRoaXMuc2hha2VUaW1lID0gMC4zNTtcbiAgICAgICAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gNjtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25QbGF5U2Z4KCdmcmFjdHVyZScpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbkZyYWN0dXJlSGl0KHRoaXMudHJ1Y2tGbGF3Sm9pbnQsIHRoaXMudHJ1Y2tGbGF3TXNnKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnRydWNrT3V0Y29tZSA9PT0gJ3Bhc3MnKSB7XG4gICAgICAgICAgdGhpcy5wYXNzR2xvdyA9IDE7XG4gICAgICAgICAgZm9yIChjb25zdCBzciBvZiB0aGlzLnNsb3RSZWN0cykge1xuICAgICAgICAgICAgdGhpcy5zcGF3blNwYXJrcyhzci5jeCwgc3IuY3ksIDE0LCAweDM0ZDM5OSwgMTcwKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uUGxheVNmeCgncGFzc19mYW5mYXJlJyk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU3RyZXNzVGVzdFBhc3NlZCgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGZhbGxpbmcgZ2lyZGVycyBkdXJpbmcgY29sbGFwc2VcbiAgICBmb3IgKGNvbnN0IGZnIG9mIHRoaXMuZmFsbGluZ0dpcmRlcnMpIHtcbiAgICAgIGZnLnZ5ICs9IDY4MCAqIGR0O1xuICAgICAgZmcueCArPSBmZy52eCAqIGR0O1xuICAgICAgZmcueSArPSBmZy52eSAqIGR0O1xuICAgICAgZmcucm90ICs9IGZnLnZyb3QgKiBkdDtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc3BhcmtzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAudnkgKz0gMzIwICogZHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZGVsdGEgLyAxMDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbGxhcHNlUGh5c2ljcygpOiB2b2lkIHtcbiAgICB0aGlzLnNoYWtlVGltZSA9IDAuNDU7XG4gICAgdGhpcy5zaGFrZUludGVuc2l0eSA9IDk7XG4gICAgdGhpcy5mYWxsaW5nR2lyZGVycyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5zbG90UmVjdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHNyID0gdGhpcy5zbG90UmVjdHNbaV07XG4gICAgICBjb25zdCBwaWVjZSA9IGdldFBpZWNlQnlJZCh0aGlzLmJsdWVwcmludCwgdGhpcy5wbGFjZWRJZHNbaV0pO1xuICAgICAgaWYgKCFwaWVjZSkgY29udGludWU7XG4gICAgICB0aGlzLmZhbGxpbmdHaXJkZXJzLnB1c2goe1xuICAgICAgICB4OiBzci5jeCxcbiAgICAgICAgeTogc3IuY3ksXG4gICAgICAgIHc6IHNyLncsXG4gICAgICAgIGg6IHNyLmgsXG4gICAgICAgIHZ4OiAoaSAlIDIgPT09IDAgPyAtMSA6IDEpICogKDQwICsgaSAqIDIyKSxcbiAgICAgICAgdnk6IC01NSxcbiAgICAgICAgcm90OiAwLFxuICAgICAgICB2cm90OiAoaSAlIDIgPT09IDAgPyAtMSA6IDEpICogMS40NSxcbiAgICAgICAgaXNJbmQ6IHBpZWNlLnR5cGUgPT09ICdpbmRlcGVuZGVudCcsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuc3Bhd25TcGFya3Moc3IuY3gsIHNyLmN5LCAxOCwgMHhlZjQ0NDQsIDIyMCk7XG4gICAgfVxuICAgIGlmICh0aGlzLnRydWNrKSB7XG4gICAgICB0aGlzLnRydWNrLnNldEFuZ2xlKDE0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb3VudDogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBzcGVlZDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IHNwZWVkICogKDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC43NSk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZCAtIDQ1LFxuICAgICAgICBsaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIG1heExpZmU6IDAuOCxcbiAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBpc0NvbXBhY3QgPSBoIDwgNTAwIHx8IHcgPCA4NjA7XG5cbiAgICAvLyBQb3NpdGlvbiB0aGUgYnJpZGdlIGRlY2sgY2xlYW5seSBiZXR3ZWVuIHRoZSB0b3AgSFVEIGFuZCBib3R0b20gZHJhZnRpbmcgY29uc29sZVxuICAgIHRoaXMuZGVja1kgPSBpc0NvbXBhY3QgPyBNYXRoLnJvdW5kKGggKiAwLjQxKSA6IE1hdGgucm91bmQoaCAqIDAuNDQpO1xuICAgIGNvbnN0IGFidXRtZW50VyA9IE1hdGgubWF4KDc2LCBNYXRoLm1pbigxNDgsIE1hdGgucm91bmQodyAqIDAuMTEpKSk7XG4gICAgdGhpcy5zcGFuTGVmdFggPSBhYnV0bWVudFc7XG4gICAgdGhpcy5zcGFuUmlnaHRYID0gdyAtIGFidXRtZW50VztcblxuICAgIGNvbnN0IHNsb3RzQ291bnQgPSB0aGlzLnBoYXNlID09PSAndGl0bGUnID8gMyA6IHRoaXMuYmx1ZXByaW50LnNsb3RUeXBlcy5sZW5ndGg7XG4gICAgY29uc3Qgam9pbnRHYXAgPSBzbG90c0NvdW50ID4gMSA/IChpc0NvbXBhY3QgPyA0OCA6IDY2KSA6IDA7XG4gICAgY29uc3QgdG90YWxTcGFuVyA9IE1hdGgubWF4KDIyMCwgdGhpcy5zcGFuUmlnaHRYIC0gdGhpcy5zcGFuTGVmdFggLSAyNCk7XG4gICAgY29uc3QgcmF3U2xvdFcgPSAodG90YWxTcGFuVyAtIGpvaW50R2FwICogKHNsb3RzQ291bnQgLSAxKSkgLyBzbG90c0NvdW50O1xuICAgIGNvbnN0IHNsb3RXID0gTWF0aC5taW4oaXNDb21wYWN0ID8gMzAwIDogNDIwLCBNYXRoLm1heCgxMTUsIHJhd1Nsb3RXKSk7XG4gICAgY29uc3Qgc2xvdEggPSBpc0NvbXBhY3QgPyA1NCA6IDc0O1xuXG4gICAgY29uc3QgdXNlZFcgPSBzbG90VyAqIHNsb3RzQ291bnQgKyBqb2ludEdhcCAqIChzbG90c0NvdW50IC0gMSk7XG4gICAgY29uc3Qgc3RhcnRYID0gKHcgLSB1c2VkVykgKiAwLjU7XG5cbiAgICB0aGlzLnNsb3RSZWN0cyA9IFtdO1xuICAgIHRoaXMuam9pbnRQb3NpdGlvbnMgPSBbXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2xvdHNDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBzeCA9IHN0YXJ0WCArIGkgKiAoc2xvdFcgKyBqb2ludEdhcCk7XG4gICAgICBjb25zdCBzeSA9IHRoaXMuZGVja1k7XG4gICAgICB0aGlzLnNsb3RSZWN0cy5wdXNoKHtcbiAgICAgICAgaW5kZXg6IGksXG4gICAgICAgIHg6IHN4LFxuICAgICAgICB5OiBzeSxcbiAgICAgICAgdzogc2xvdFcsXG4gICAgICAgIGg6IHNsb3RILFxuICAgICAgICBjeDogc3ggKyBzbG90VyAqIDAuNSxcbiAgICAgICAgY3k6IHN5ICsgc2xvdEggKiAwLjUsXG4gICAgICB9KTtcblxuICAgICAgaWYgKGkgPCBzbG90c0NvdW50IC0gMSkge1xuICAgICAgICB0aGlzLmpvaW50UG9zaXRpb25zLnB1c2goe1xuICAgICAgICAgIGluZGV4OiBpLFxuICAgICAgICAgIHg6IHN4ICsgc2xvdFcgKyBqb2ludEdhcCAqIDAuNSxcbiAgICAgICAgICB5OiBzeSArIHNsb3RIICogMC41LFxuICAgICAgICAgIHJhZGl1czogaXNDb21wYWN0ID8gMjAgOiAyNSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkU3RhdGljQW5kTGFiZWxzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLmR5bmFtaWNUZXh0cykge1xuICAgICAgdC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuZHluYW1pY1RleHRzID0gW107XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgaXNDb21wYWN0ID0gaCA8IDUwMCB8fCB3IDwgODYwO1xuXG4gICAgLy8gMS4gU3RhdGljIENBRCBHcmlkICYgQWJ1dG1lbnRzXG4gICAgY29uc3QgZyA9IHRoaXMuYmdHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gRGVlcCBibHVlcHJpbnQgbmF2eSBiYWNrZHJvcFxuICAgIGcuZmlsbFN0eWxlKDB4MDcxMzIyLCAxKTtcbiAgICBnLmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gTWlub3IgQ0FEIGdyaWQgKDI0cHgpXG4gICAgY29uc3QgbWlub3IgPSAyNDtcbiAgICBjb25zdCBtYWpvciA9IDEyMDtcbiAgICBnLmxpbmVTdHlsZSgxLCAweDEyMzI1NCwgMC4zNik7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gdzsgeCArPSBtaW5vcikge1xuICAgICAgZy5saW5lQmV0d2Vlbih4LCAwLCB4LCBoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IDA7IHkgPD0gaDsgeSArPSBtaW5vcikge1xuICAgICAgZy5saW5lQmV0d2VlbigwLCB5LCB3LCB5KTtcbiAgICB9XG5cbiAgICAvLyBNYWpvciBDQUQgZ3JpZCAoMTIwcHgpXG4gICAgZy5saW5lU3R5bGUoMSwgMHgxZTRkN2IsIDAuNTIpO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDw9IHc7IHggKz0gbWFqb3IpIHtcbiAgICAgIGcubGluZUJldHdlZW4oeCwgMCwgeCwgaCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IGg7IHkgKz0gbWFqb3IpIHtcbiAgICAgIGcubGluZUJldHdlZW4oMCwgeSwgdywgeSk7XG4gICAgfVxuXG4gICAgLy8gQ2FueW9uIHdhdGVyIGVsZXZhdGlvbiBiYW5kXG4gICAgY29uc3Qgd2F0ZXJZID0gTWF0aC5taW4oaCAtIDkwLCB0aGlzLmRlY2tZICsgKGlzQ29tcGFjdCA/IDk2IDogMTM4KSk7XG4gICAgZy5maWxsU3R5bGUoMHgwYTI1NDAsIDAuNzIpO1xuICAgIGcuZmlsbFJlY3QodGhpcy5zcGFuTGVmdFggLSAxMCwgd2F0ZXJZLCB0aGlzLnNwYW5SaWdodFggLSB0aGlzLnNwYW5MZWZ0WCArIDIwLCBoIC0gd2F0ZXJZKTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MzhiZGY4LCAwLjM4KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuc3BhbkxlZnRYLCB3YXRlclksIHRoaXMuc3BhblJpZ2h0WCwgd2F0ZXJZKTtcblxuICAgIC8vIExlZnQgJiBSaWdodCBDb25jcmV0ZS9TdGVlbCBBYnV0bWVudHNcbiAgICBjb25zdCBkcmF3QWJ1dG1lbnQgPSAoeDA6IG51bWJlciwgeDE6IG51bWJlciwgaXNMZWZ0OiBib29sZWFuKSA9PiB7XG4gICAgICBjb25zdCBhdyA9IHgxIC0geDA7XG4gICAgICBnLmZpbGxTdHlsZSgweDBkMjEzNywgMC45Nik7XG4gICAgICBnLmZpbGxSZWN0KHgwLCB0aGlzLmRlY2tZLCBhdywgaCAtIHRoaXMuZGVja1kpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHgzOGJkZjgsIDAuNzIpO1xuICAgICAgZy5zdHJva2VSZWN0KHgwLCB0aGlzLmRlY2tZLCBhdywgaCAtIHRoaXMuZGVja1kpO1xuXG4gICAgICAvLyBEaWFnb25hbCBhcmNoaXRlY3R1cmFsIGhhdGNoaW5nIGluc2lkZSBhYnV0bWVudFxuICAgICAgZy5saW5lU3R5bGUoMSwgMHgxZTRkN2IsIDAuNDUpO1xuICAgICAgZm9yIChsZXQgZCA9IC1oOyBkIDwgYXcgKyBoOyBkICs9IDE4KSB7XG4gICAgICAgIGNvbnN0IGx4MCA9IFBoYXNlci5NYXRoLkNsYW1wKHgwICsgZCwgeDAsIHgxKTtcbiAgICAgICAgY29uc3QgbHkwID0gdGhpcy5kZWNrWSArIE1hdGgubWF4KDAsIC1kKTtcbiAgICAgICAgY29uc3QgbHgxID0gUGhhc2VyLk1hdGguQ2xhbXAoeDAgKyBkICsgNjAsIHgwLCB4MSk7XG4gICAgICAgIGNvbnN0IGx5MSA9IE1hdGgubWluKGgsIGx5MCArIDYwKTtcbiAgICAgICAgaWYgKGx4MSA+IGx4MCAmJiBseTEgPiBseTApIHtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKGx4MCwgbHkwLCBseDEsIGx5MSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQ2FibGUtc3RheSBweWxvbiB0b3dlclxuICAgICAgY29uc3QgcHlsb25YID0gaXNMZWZ0ID8geDEgLSAyNCA6IHgwICsgMjQ7XG4gICAgICBjb25zdCBweWxvblRvcCA9IE1hdGgubWF4KDU0LCB0aGlzLmRlY2tZIC0gKGlzQ29tcGFjdCA/IDc2IDogMTEyKSk7XG4gICAgICBnLmZpbGxTdHlsZSgweDEzMmY0YywgMSk7XG4gICAgICBnLmZpbGxSZWN0KHB5bG9uWCAtIDgsIHB5bG9uVG9wLCAxNiwgdGhpcy5kZWNrWSAtIHB5bG9uVG9wKTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHg3ZGQzZmMsIDAuOCk7XG4gICAgICBnLnN0cm9rZVJlY3QocHlsb25YIC0gOCwgcHlsb25Ub3AsIDE2LCB0aGlzLmRlY2tZIC0gcHlsb25Ub3ApO1xuXG4gICAgICAvLyBTdWJ0bGUgc3RheSBjYWJsZXMgZmFubmluZyB0b3dhcmQgc3BhblxuICAgICAgZy5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuMjUpO1xuICAgICAgZm9yIChsZXQgYyA9IDE7IGMgPD0gMzsgYysrKSB7XG4gICAgICAgIGNvbnN0IGFuY2hvclggPSBpc0xlZnQgPyB4MSArIGMgKiA2NSA6IHgwIC0gYyAqIDY1O1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHB5bG9uWCwgcHlsb25Ub3AgKyAxMiArIGMgKiAxMCwgYW5jaG9yWCwgdGhpcy5kZWNrWSk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGRyYXdBYnV0bWVudCgwLCB0aGlzLnNwYW5MZWZ0WCwgdHJ1ZSk7XG4gICAgZHJhd0FidXRtZW50KHRoaXMuc3BhblJpZ2h0WCwgdywgZmFsc2UpO1xuXG4gICAgLy8gRGltZW5zaW9uIGNhbGxvdXQgbGluZSBhYm92ZSBzcGFuXG4gICAgY29uc3QgZGltWSA9IHRoaXMuZGVja1kgLSAoaXNDb21wYWN0ID8gMzQgOiA1Mik7XG4gICAgZy5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuNDIpO1xuICAgIGcubGluZUJldHdlZW4odGhpcy5zcGFuTGVmdFgsIGRpbVksIHRoaXMuc3BhblJpZ2h0WCwgZGltWSk7XG4gICAgZy5saW5lQmV0d2Vlbih0aGlzLnNwYW5MZWZ0WCwgZGltWSAtIDYsIHRoaXMuc3BhbkxlZnRYLCBkaW1ZICsgNik7XG4gICAgZy5saW5lQmV0d2Vlbih0aGlzLnNwYW5SaWdodFgsIGRpbVkgLSA2LCB0aGlzLnNwYW5SaWdodFgsIGRpbVkgKyA2KTtcblxuICAgIGNvbnN0IHNwYW5NZXRlcnMgPSB0aGlzLnNsb3RSZWN0cy5sZW5ndGggKiA0MDtcbiAgICB0aGlzLmFkZENhZFRleHQoXG4gICAgICAodGhpcy5zcGFuTGVmdFggKyB0aGlzLnNwYW5SaWdodFgpICogMC41LFxuICAgICAgZGltWSAtIDExLFxuICAgICAgYFNQQU4gQ0xFQVJBTkNFOiAke3NwYW5NZXRlcnN9LjBtICBcdTIwMjIgIEVMRVYgKzE0LjVtYCxcbiAgICAgIHsgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8nLCBmb250U2l6ZTogaXNDb21wYWN0ID8gJzEwcHgnIDogJzExcHgnLCBjb2xvcjogJyM3ZGQzZmMnIH0sXG4gICAgICAwLjUsXG4gICAgICAwLjVcbiAgICApO1xuXG4gICAgLy8gMi4gQ2xhdXNlIExhYmVscyBvbiBTbG90c1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAndGl0bGUnKSB7XG4gICAgICBjb25zdCBkZW1vTGFiZWxzID0gW1xuICAgICAgICB7IHR5cGU6ICdkZXBlbmRlbnQnLCB0eHQ6ICdBbHRob3VnaCB0aGUgd2luZHMgcm9zZScgfSxcbiAgICAgICAgeyB0eXBlOiAnaW5kZXBlbmRlbnQnLCB0eHQ6ICd0aGUgc3RlZWwgdHJ1c3MgaGVsZCBmaXJtJyB9LFxuICAgICAgICB7IHR5cGU6ICdpbmRlcGVuZGVudCcsIHR4dDogJ3RoZSBzcGFuIHBhc3NlZCBsb2FkIHRlc3QnIH0sXG4gICAgICBdO1xuICAgICAgY29uc3QgZGVtb0pvaW50cyA9IFsnLCcsICcsIGFuZCddO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNsb3RSZWN0cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBzciA9IHRoaXMuc2xvdFJlY3RzW2ldO1xuICAgICAgICBjb25zdCBkID0gZGVtb0xhYmVsc1tpXTtcbiAgICAgICAgdGhpcy5hZGRDYWRUZXh0KFxuICAgICAgICAgIHNyLmN4LFxuICAgICAgICAgIHNyLmN5LFxuICAgICAgICAgIGQudHh0LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gnLFxuICAgICAgICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4JyxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6IGQudHlwZSA9PT0gJ2luZGVwZW5kZW50JyA/ICcjZTBmMmZlJyA6ICcjZmVmM2M3JyxcbiAgICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBzci53IC0gMTggfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIDAuNSxcbiAgICAgICAgICAwLjVcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIGZvciAobGV0IGogPSAwOyBqIDwgdGhpcy5qb2ludFBvc2l0aW9ucy5sZW5ndGg7IGorKykge1xuICAgICAgICBjb25zdCBqcCA9IHRoaXMuam9pbnRQb3NpdGlvbnNbal07XG4gICAgICAgIHRoaXMuYWRkQ2FkVGV4dChcbiAgICAgICAgICBqcC54LFxuICAgICAgICAgIGpwLnksXG4gICAgICAgICAgZGVtb0pvaW50c1tqXSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubycsXG4gICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzEycHgnIDogJzE0cHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgMC41LFxuICAgICAgICAgIDAuNVxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29sbGFwc2VkJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZVNwYW4odGhpcy5ibHVlcHJpbnQsIHRoaXMucGxhY2VkSWRzLCB0aGlzLmpvaW50Q29ubmVjdG9ycyk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc2xvdFJlY3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzciA9IHRoaXMuc2xvdFJlY3RzW2ldO1xuICAgICAgY29uc3QgZXhwZWN0ZWRUeXBlID0gdGhpcy5ibHVlcHJpbnQuc2xvdFR5cGVzW2ldO1xuICAgICAgY29uc3QgcGllY2UgPSBnZXRQaWVjZUJ5SWQodGhpcy5ibHVlcHJpbnQsIHRoaXMucGxhY2VkSWRzW2ldKTtcblxuICAgICAgaWYgKCFwaWVjZSkge1xuICAgICAgICB0aGlzLmFkZENhZFRleHQoXG4gICAgICAgICAgc3IuY3gsXG4gICAgICAgICAgc3IuY3kgLSA5LFxuICAgICAgICAgIGBTTE9UICR7aSArIDF9YCxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubycsXG4gICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzExcHgnIDogJzEycHgnLFxuICAgICAgICAgICAgY29sb3I6IGV4cGVjdGVkVHlwZSA9PT0gJ2luZGVwZW5kZW50JyA/ICcjNjBhNWZhJyA6ICcjZmJiZjI0JyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIDAuNSxcbiAgICAgICAgICAwLjVcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5hZGRDYWRUZXh0KFxuICAgICAgICAgIHNyLmN4LFxuICAgICAgICAgIHNyLmN5ICsgMTAsXG4gICAgICAgICAgZXhwZWN0ZWRUeXBlID09PSAnaW5kZXBlbmRlbnQnID8gJ0JMVUUgSU5ERVBFTkRFTlQgR0lSREVSJyA6ICdBTUJFUiBERVBFTkRFTlQgQlJBQ0tFVCcsXG4gICAgICAgICAge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCcsXG4gICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzEwcHgnIDogJzEycHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogZXhwZWN0ZWRUeXBlID09PSAnaW5kZXBlbmRlbnQnID8gJyM5M2M1ZmQnIDogJyNmZGU2OGEnLFxuICAgICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IHNyLncgLSAxNCB9LFxuICAgICAgICAgIH0sXG4gICAgICAgICAgMC41LFxuICAgICAgICAgIDAuNVxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgdGV4dFN0ciA9IGZvcm1hdENsYXVzZUZvclNsb3QocGllY2UsIGkpO1xuICAgICAgICB0aGlzLmFkZENhZFRleHQoXG4gICAgICAgICAgc3IuY3gsXG4gICAgICAgICAgc3IuY3kgLSAyLFxuICAgICAgICAgIHRleHRTdHIsXG4gICAgICAgICAge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCcsXG4gICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzEycHgnIDogJzE0cHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogcGllY2UudHlwZSA9PT0gJ2luZGVwZW5kZW50JyA/ICcjZWZmNmZmJyA6ICcjZmZmYmViJyxcbiAgICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBzci53IC0gMjAgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIDAuNSxcbiAgICAgICAgICAwLjVcbiAgICAgICAgKTtcblxuICAgICAgICBjb25zdCB0YWcgPSBwaWVjZS50eXBlID09PSAnaW5kZXBlbmRlbnQnID8gJ0lOREVQRU5ERU5UJyA6ICdERVBFTkRFTlQnO1xuICAgICAgICB0aGlzLmFkZENhZFRleHQoXG4gICAgICAgICAgc3IueCArIDEwLFxuICAgICAgICAgIHNyLnkgKyBzci5oIC0gOSxcbiAgICAgICAgICB0YWcsXG4gICAgICAgICAge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8nLFxuICAgICAgICAgICAgZm9udFNpemU6ICc5cHgnLFxuICAgICAgICAgICAgY29sb3I6IHBpZWNlLnR5cGUgPT09ICdpbmRlcGVuZGVudCcgPyAnIzkzYzVmZCcgOiAnI2ZjZDM0ZCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAwLFxuICAgICAgICAgIDAuNVxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEpvaW50IFN5bWJvbHMgJiBEaWFnbm9zdGljIFNjYW5uZXIgQ2FsbG91dHNcbiAgICBmb3IgKGxldCBqID0gMDsgaiA8IHRoaXMuam9pbnRQb3NpdGlvbnMubGVuZ3RoOyBqKyspIHtcbiAgICAgIGNvbnN0IGpwID0gdGhpcy5qb2ludFBvc2l0aW9uc1tqXTtcbiAgICAgIGNvbnN0IGNvbm4gPSB0aGlzLmpvaW50Q29ubmVjdG9yc1tqXSA/PyAnZ2FwJztcbiAgICAgIGNvbnN0IG1ldGEgPSBDT05ORUNUT1JTW2Nvbm5dO1xuICAgICAgY29uc3Qgc3RhdGUgPSB0aGlzLmpvaW50U3RhdGVzW2pdID8/ICdpZGxlJztcbiAgICAgIGNvbnN0IGpFdmFsID0gZXZhbFJlcy5qb2ludEV2YWxzW2pdO1xuXG4gICAgICB0aGlzLmFkZENhZFRleHQoXG4gICAgICAgIGpwLngsXG4gICAgICAgIGpwLnksXG4gICAgICAgIG1ldGEuc3ltYm9sLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8nLFxuICAgICAgICAgIGZvbnRTaXplOiBtZXRhLnN5bWJvbC5sZW5ndGggPiAzID8gKGlzQ29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JykgOiBpc0NvbXBhY3QgPyAnMTNweCcgOiAnMTVweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IHN0YXRlID09PSAndGl0YW5pdW0nID8gJyMwZjE3MmEnIDogJyNmZmZmZmYnLFxuICAgICAgICB9LFxuICAgICAgICAwLjUsXG4gICAgICAgIDAuNVxuICAgICAgKTtcblxuICAgICAgdGhpcy5hZGRDYWRUZXh0KFxuICAgICAgICBqcC54LFxuICAgICAgICBqcC55ICsganAucmFkaXVzICsgMTEsXG4gICAgICAgIHN0YXRlID09PSAndGl0YW5pdW0nID8gJ1RJVEFOSVVNJyA6IHN0YXRlID09PSAnZnJhY3R1cmVkJyA/ICdSRVBBSVIhJyA6IGBKJHtqICsgMX1gLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8nLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6XG4gICAgICAgICAgICBzdGF0ZSA9PT0gJ3RpdGFuaXVtJ1xuICAgICAgICAgICAgICA/ICcjZjhmYWZjJ1xuICAgICAgICAgICAgICA6IHN0YXRlID09PSAnZnJhY3R1cmVkJ1xuICAgICAgICAgICAgICAgID8gJyNmODcxNzEnXG4gICAgICAgICAgICAgICAgOiAnIzdkZDNmYycsXG4gICAgICAgIH0sXG4gICAgICAgIDAuNSxcbiAgICAgICAgMC41XG4gICAgICApO1xuXG4gICAgICAvLyBTY2FubmVyIGRpYWdub3N0aWMgY2FsbG91dCBhYm92ZSBqb2ludFxuICAgICAgaWYgKHRoaXMuc2Nhbm5lckFjdGl2ZSAmJiBqRXZhbCkge1xuICAgICAgICBjb25zdCBzaG9ydFRhZyA9IGpFdmFsLnZhbGlkXG4gICAgICAgICAgPyAnXHUyNzEzIEpPSU5UIE9LJ1xuICAgICAgICAgIDogakV2YWwuZmxhd0NvZGUgPT09ICdjb21tYV9zcGxpY2UnXG4gICAgICAgICAgICA/ICdcdTI3MTUgQ09NTUEgU1BMSUNFJ1xuICAgICAgICAgICAgOiBqRXZhbC5mbGF3Q29kZSA9PT0gJ3Vuam9pbmVkX2Nob3BweSdcbiAgICAgICAgICAgICAgPyAnXHUyNzE1IFVOSk9JTkVEIEdBUCdcbiAgICAgICAgICAgICAgOiBqRXZhbC5mbGF3Q29kZSA9PT0gJ21pc3NpbmdfaW50cm9fY29tbWEnXG4gICAgICAgICAgICAgICAgPyAnXHUyNzE1IE1JU1NJTkcgQ09NTUEnXG4gICAgICAgICAgICAgICAgOiBqRXZhbC5mbGF3Q29kZSA9PT0gJ2JhZF90cmFpbGluZ19jb21tYSdcbiAgICAgICAgICAgICAgICAgID8gJ1x1MjcxNSBFWFRSQSBDT01NQSdcbiAgICAgICAgICAgICAgICAgIDogakV2YWwuZmxhd0NvZGUgPT09ICdiYWRfc2VtaWNvbG9uJ1xuICAgICAgICAgICAgICAgICAgICA/ICdcdTI3MTUgQkFEIFNFTUlDT0xPTidcbiAgICAgICAgICAgICAgICAgICAgOiAnXHUyNzE1IEZJWCBKT0lOVCc7XG5cbiAgICAgICAgdGhpcy5hZGRDYWRUZXh0KFxuICAgICAgICAgIGpwLngsXG4gICAgICAgICAgdGhpcy5kZWNrWSAtIChpc0NvbXBhY3QgPyAxNiA6IDIyKSxcbiAgICAgICAgICBzaG9ydFRhZyxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubycsXG4gICAgICAgICAgICBmb250U2l6ZTogaXNDb21wYWN0ID8gJzEwcHgnIDogJzExcHgnLFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogakV2YWwudmFsaWQgPyAnIzM0ZDM5OScgOiAnI2ZjYTVhNScsXG4gICAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IGpFdmFsLnZhbGlkID8gJ3JnYmEoNiw3OCw1OSwwLjkpJyA6ICdyZ2JhKDEyNywyOSwyOSwwLjkyKScsXG4gICAgICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgICAgICB9LFxuICAgICAgICAgIDAuNSxcbiAgICAgICAgICAwLjVcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZENhZFRleHQoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgc3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSxcbiAgICBveCA9IDAuNSxcbiAgICBveSA9IDAuNVxuICApOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCB7XG4gICAgY29uc3QgdCA9IHRoaXMuYWRkLnRleHQoeCwgeSwgdGV4dCwgc3R5bGUpLnNldE9yaWdpbihveCwgb3kpO1xuICAgIHRoaXMudGV4dExheWVyLmFkZCh0KTtcbiAgICB0aGlzLmR5bmFtaWNUZXh0cy5wdXNoKHQpO1xuICAgIHJldHVybiB0O1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5icmlkZ2VHZng7XG4gICAgY29uc3QgZnggPSB0aGlzLmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBmeC5jbGVhcigpO1xuXG4gICAgLy8gQ2FtZXJhIHNoYWtlIG9mZnNldFxuICAgIGxldCBzeE9mZiA9IDA7XG4gICAgbGV0IHN5T2ZmID0gMDtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWUgPiAwKSB7XG4gICAgICBzeE9mZiA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDIgKiB0aGlzLnNoYWtlSW50ZW5zaXR5O1xuICAgICAgc3lPZmYgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyICogdGhpcy5zaGFrZUludGVuc2l0eTtcbiAgICB9XG5cbiAgICAvLyBSb2FkIGRlY2sgcmFpbCBjb25uZWN0b3JzIHRvIGFidXRtZW50c1xuICAgIGNvbnN0IHJhaWxDb2xvciA9IHRoaXMucGFzc0dsb3cgPiAwID8gMHgzNGQzOTkgOiAweDM4YmRmODtcbiAgICBnLmxpbmVTdHlsZSgzLCByYWlsQ29sb3IsIDAuODUpO1xuICAgIGcubGluZUJldHdlZW4oMCwgdGhpcy5kZWNrWSArIHN5T2ZmLCB0aGlzLnNwYW5MZWZ0WCArIHN4T2ZmLCB0aGlzLmRlY2tZICsgc3lPZmYpO1xuICAgIGcubGluZUJldHdlZW4odGhpcy5zcGFuUmlnaHRYICsgc3hPZmYsIHRoaXMuZGVja1kgKyBzeU9mZiwgdGhpcy5zY2FsZS53aWR0aCwgdGhpcy5kZWNrWSArIHN5T2ZmKTtcblxuICAgIC8vIERyYXcgYnJpZGdlIHNsb3RzICYgZ2lyZGVyc1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29sbGFwc2VkJykge1xuICAgICAgZm9yIChjb25zdCBmZyBvZiB0aGlzLmZhbGxpbmdHaXJkZXJzKSB7XG4gICAgICAgIHRoaXMuZHJhd1JvdGF0ZWRHaXJkZXIoZywgZmcpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuc2xvdFJlY3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHNyID0gdGhpcy5zbG90UmVjdHNbaV07XG4gICAgICAgIGNvbnN0IHJ4ID0gc3IueCArIHN4T2ZmO1xuICAgICAgICBjb25zdCByeSA9IHNyLnkgKyBzeU9mZjtcblxuICAgICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIGNvbnN0IGlzSW5kID0gaSAhPT0gMDtcbiAgICAgICAgICB0aGlzLmRyYXdHaXJkZXJCb2R5KGcsIHJ4LCByeSwgc3Iudywgc3IuaCwgaXNJbmQsIGZhbHNlLCBmYWxzZSk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBleHBlY3RlZFR5cGUgPSB0aGlzLmJsdWVwcmludC5zbG90VHlwZXNbaV07XG4gICAgICAgIGNvbnN0IHBpZWNlID0gZ2V0UGllY2VCeUlkKHRoaXMuYmx1ZXByaW50LCB0aGlzLnBsYWNlZElkc1tpXSk7XG5cbiAgICAgICAgaWYgKCFwaWVjZSkge1xuICAgICAgICAgIC8vIEVtcHR5IHNsb3QgYmx1ZXByaW50IGZyYW1lXG4gICAgICAgICAgY29uc3QgaXNJbmRTbG90ID0gZXhwZWN0ZWRUeXBlID09PSAnaW5kZXBlbmRlbnQnO1xuICAgICAgICAgIGNvbnN0IG91dGxpbmVDb2xvciA9IGlzSW5kU2xvdCA/IDB4MzhiZGY4IDogMHhmYmJmMjQ7XG4gICAgICAgICAgY29uc3QgaGlnaGxpZ2h0ID0gdGhpcy5zZWxlY3RlZFBpZWNlSWQgIT09IG51bGw7XG4gICAgICAgICAgZy5maWxsU3R5bGUoaXNJbmRTbG90ID8gMHgwYjI1NDUgOiAweDJjMWIwNywgaGlnaGxpZ2h0ID8gMC41MiA6IDAuMjgpO1xuICAgICAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHJ4LCByeSwgc3Iudywgc3IuaCwgNik7XG4gICAgICAgICAgZy5saW5lU3R5bGUoaGlnaGxpZ2h0ID8gMi41IDogMS41LCBvdXRsaW5lQ29sb3IsIGhpZ2hsaWdodCA/IDAuOTUgOiAwLjY1KTtcbiAgICAgICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHJ4LCByeSwgc3Iudywgc3IuaCwgNik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgaXNJbmQgPSBwaWVjZS50eXBlID09PSAnaW5kZXBlbmRlbnQnO1xuICAgICAgICAgIGNvbnN0IGlzUGFzc2VkID0gdGhpcy5wYXNzR2xvdyA+IDA7XG4gICAgICAgICAgdGhpcy5kcmF3R2lyZGVyQm9keShnLCByeCwgcnksIHNyLncsIHNyLmgsIGlzSW5kLCBpc1Bhc3NlZCwgZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIERyYXcgSm9pbnQgTm9kZXNcbiAgICAgIGZvciAobGV0IGogPSAwOyBqIDwgdGhpcy5qb2ludFBvc2l0aW9ucy5sZW5ndGg7IGorKykge1xuICAgICAgICBjb25zdCBqcCA9IHRoaXMuam9pbnRQb3NpdGlvbnNbal07XG4gICAgICAgIGNvbnN0IGp4ID0ganAueCArIHN4T2ZmO1xuICAgICAgICBjb25zdCBqeSA9IGpwLnkgKyBzeU9mZjtcbiAgICAgICAgY29uc3QgciA9IGpwLnJhZGl1cztcbiAgICAgICAgY29uc3Qgc3RhdGU6IEpvaW50VmlzdWFsU3RhdGUgPVxuICAgICAgICAgIHRoaXMucGhhc2UgPT09ICd0aXRsZScgPyAnb2snIDogKHRoaXMuam9pbnRTdGF0ZXNbal0gPz8gJ2lkbGUnKTtcblxuICAgICAgICAvLyBDb25uZWN0b3IgdGllIGJhcnMgbGlua2luZyBsZWZ0ICYgcmlnaHQgZ2lyZGVyc1xuICAgICAgICBnLmxpbmVTdHlsZSg0LCBzdGF0ZSA9PT0gJ2ZyYWN0dXJlZCcgPyAweGVmNDQ0NCA6IHN0YXRlID09PSAndGl0YW5pdW0nID8gMHhmOGZhZmMgOiByYWlsQ29sb3IsIDAuNzgpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGp4IC0gciAtIDEwLCBqeSwganggKyByICsgMTAsIGp5KTtcblxuICAgICAgICBpZiAoc3RhdGUgPT09ICdmcmFjdHVyZWQnKSB7XG4gICAgICAgICAgY29uc3QgcHVsc2UgPSAwLjU1ICsgMC40NSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEwKTtcbiAgICAgICAgICBnLmZpbGxTdHlsZSgweDdmMWQxZCwgMC45NSk7XG4gICAgICAgICAgZy5maWxsQ2lyY2xlKGp4LCBqeSwgcik7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMywgMHhlZjQ0NDQsIDEpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGp4LCBqeSwgcik7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMiwgMHhmODcxNzEsIHB1bHNlKTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShqeCwganksIHIgKyA2ICsgcHVsc2UgKiA0KTtcblxuICAgICAgICAgIC8vIEphZ2dlZCByZWQgc3RyZXNzIGZyYWN0dXJlIGNyYWNrIGxpbmVzXG4gICAgICAgICAgZngubGluZVN0eWxlKDIuNSwgMHhmZjQ0NDQsIDEpO1xuICAgICAgICAgIGZ4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGZ4Lm1vdmVUbyhqeCAtIHIgLSA2LCBqeSAtIDE4KTtcbiAgICAgICAgICBmeC5saW5lVG8oanggLSA1LCBqeSAtIDQpO1xuICAgICAgICAgIGZ4LmxpbmVUbyhqeCArIDcsIGp5ICsgMyk7XG4gICAgICAgICAgZngubGluZVRvKGp4ICsgciArIDgsIGp5ICsgMjApO1xuICAgICAgICAgIGZ4LnN0cm9rZVBhdGgoKTtcbiAgICAgICAgfSBlbHNlIGlmIChzdGF0ZSA9PT0gJ3RpdGFuaXVtJykge1xuICAgICAgICAgIGNvbnN0IHNoaW1tZXIgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDUpO1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4ZTJlOGYwLCAwLjk4KTtcbiAgICAgICAgICB0aGlzLmRyYXdIZXhhZ29uKGcsIGp4LCBqeSwgciArIDIsIHRydWUpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDMsIDB4ZmZmZmZmLCAxKTtcbiAgICAgICAgICB0aGlzLmRyYXdIZXhhZ29uKGcsIGp4LCBqeSwgciArIDIsIGZhbHNlKTtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLCAweDM4YmRmOCwgc2hpbW1lciAqIDAuNzUpO1xuICAgICAgICAgIHRoaXMuZHJhd0hleGFnb24oZywgangsIGp5LCByICsgNywgZmFsc2UpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMucGFzc0dsb3cgPiAwKSB7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHgwNjVmNDYsIDAuOTYpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShqeCwganksIHIpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDIuNSwgMHgzNGQzOTksIDEpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGp4LCBqeSwgcik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3QgY29ubiA9IHRoaXMucGhhc2UgPT09ICd0aXRsZScgPyAnY29tbWFfYW5kJyA6ICh0aGlzLmpvaW50Q29ubmVjdG9yc1tqXSA/PyAnZ2FwJyk7XG4gICAgICAgICAgY29uc3QgaXNHYXAgPSBjb25uID09PSAnZ2FwJztcbiAgICAgICAgICBnLmZpbGxTdHlsZShpc0dhcCA/IDB4M2IxMjE5IDogMHgwZjJjNGQsIDAuOTYpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShqeCwganksIHIpO1xuICAgICAgICAgIGcubGluZVN0eWxlKDIsIGlzR2FwID8gMHhmODcxNzEgOiAweDM4YmRmOCwgMC45NSk7XG4gICAgICAgICAgZy5zdHJva2VDaXJjbGUoangsIGp5LCByKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSB0cnVjayBzcHJpdGUgcG9zaXRpb25cbiAgICBpZiAodGhpcy50cnVjayAmJiB0aGlzLnRydWNrLnZpc2libGUpIHtcbiAgICAgIHRoaXMudHJ1Y2suc2V0UG9zaXRpb24odGhpcy50cnVja1ggKyBzeE9mZiwgdGhpcy50cnVja1kgKyBzeU9mZik7XG4gICAgfVxuXG4gICAgLy8gR3JhbW1hciBMYXNlciBTY2FubmVyIFN3ZWVwIEJlYW1cbiAgICBpZiAodGhpcy5zY2FubmVyQWN0aXZlIHx8IHRoaXMucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgIGNvbnN0IHNjYW5YID1cbiAgICAgICAgdGhpcy5zcGFuTGVmdFggK1xuICAgICAgICAodGhpcy5zcGFuUmlnaHRYIC0gdGhpcy5zcGFuTGVmdFgpICogKDAuNSAtIDAuNSAqIE1hdGguY29zKHRoaXMuc2NhblByb2dyZXNzICogTWF0aC5QSSAqIDIpKTtcbiAgICAgIGNvbnN0IHRvcFkgPSB0aGlzLmRlY2tZIC0gNjQ7XG4gICAgICBjb25zdCBib3RZID0gdGhpcy5kZWNrWSArIDk2O1xuXG4gICAgICBmeC5maWxsU3R5bGUoMHgxMGI5ODEsIDAuMTIpO1xuICAgICAgZnguZmlsbFJlY3Qoc2NhblggLSAxNCwgdG9wWSwgMjgsIGJvdFkgLSB0b3BZKTtcbiAgICAgIGZ4LmxpbmVTdHlsZSgyLCAweDM0ZDM5OSwgMC45Mik7XG4gICAgICBmeC5saW5lQmV0d2VlbihzY2FuWCwgdG9wWSwgc2NhblgsIGJvdFkpO1xuICAgICAgZnguZmlsbFN0eWxlKDB4NmVlN2I3LCAxKTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUoc2NhblgsIHRvcFksIDQpO1xuICAgICAgZnguZmlsbENpcmNsZShzY2FuWCwgYm90WSwgNCk7XG4gICAgfVxuXG4gICAgLy8gUmVuZGVyIHNwYXJrc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgYWxwaGEgPSBQaGFzZXIuTWF0aC5DbGFtcChwLmxpZmUgLyBwLm1heExpZmUsIDAsIDEpO1xuICAgICAgZnguZmlsbFN0eWxlKHAuY29sb3IsIGFscGhhKTtcbiAgICAgIGZ4LmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIGFscGhhICsgMC41KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdHaXJkZXJCb2R5KFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgaXNJbmRlcGVuZGVudDogYm9vbGVhbixcbiAgICBpc1Bhc3NlZDogYm9vbGVhbixcbiAgICBfaXNDb2xsYXBzZWQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZmlsbCA9IGlzUGFzc2VkID8gMHgwNjRlM2IgOiBpc0luZGVwZW5kZW50ID8gMHgxMDMxNmIgOiAweDZiMzIwODtcbiAgICBjb25zdCBzdHJva2UgPSBpc1Bhc3NlZCA/IDB4MzRkMzk5IDogaXNJbmRlcGVuZGVudCA/IDB4MzhiZGY4IDogMHhmYmJmMjQ7XG4gICAgY29uc3QgdHJ1c3NDb2xvciA9IGlzUGFzc2VkID8gMHgxMGI5ODEgOiBpc0luZGVwZW5kZW50ID8gMHgyNTYzZWIgOiAweGQ5NzcwNjtcblxuICAgIC8vIE1haW4gZ2lyZGVyIHBsYXRlXG4gICAgZy5maWxsU3R5bGUoZmlsbCwgMC45NCk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoeCwgeSwgdywgaCwgNSk7XG5cbiAgICAvLyBJbnRlcm5hbCBhcmNoaXRlY3R1cmFsIHRydXNzIGNyb3NzLWJyYWNpbmdcbiAgICBnLmxpbmVTdHlsZSgxLjUsIHRydXNzQ29sb3IsIDAuNDIpO1xuICAgIGNvbnN0IGJheXMgPSBNYXRoLm1heCgzLCBNYXRoLmZsb29yKHcgLyA1NCkpO1xuICAgIGNvbnN0IGJheVcgPSB3IC8gYmF5cztcbiAgICBmb3IgKGxldCBiID0gMDsgYiA8IGJheXM7IGIrKykge1xuICAgICAgY29uc3QgYngwID0geCArIGIgKiBiYXlXO1xuICAgICAgY29uc3QgYngxID0gYngwICsgYmF5VztcbiAgICAgIGcubGluZUJldHdlZW4oYngwLCB5ICsgaCwgYngwICsgYmF5VyAqIDAuNSwgeSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGJ4MCArIGJheVcgKiAwLjUsIHksIGJ4MSwgeSArIGgpO1xuICAgIH1cblxuICAgIGlmIChpc0luZGVwZW5kZW50KSB7XG4gICAgICAvLyBTb2xpZCBCbHVlIFN0ZWVsIEdpcmRlciBmbGFuZ2UgdG9wICYgYm90dG9tXG4gICAgICBnLmZpbGxTdHlsZShzdHJva2UsIDAuMzUpO1xuICAgICAgZy5maWxsUmVjdCh4ICsgMiwgeSwgdyAtIDQsIDUpO1xuICAgICAgZy5maWxsUmVjdCh4ICsgMiwgeSArIGggLSA1LCB3IC0gNCwgNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENhbnRpbGV2ZXJlZCBBbWJlciBEZXBlbmRlbnQgQnJhY2tldCBndXNzZXQgc3RydXRzIHVuZGVybmVhdGhcbiAgICAgIGcubGluZVN0eWxlKDIsIHN0cm9rZSwgMC43Mik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHggKyAxNCwgeSArIGgsIHggKyAzNiwgeSArIGggKyAxOCk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHggKyB3IC0gMTQsIHkgKyBoLCB4ICsgdyAtIDM2LCB5ICsgaCArIDE4KTtcbiAgICAgIGcubGluZUJldHdlZW4oeCArIDM2LCB5ICsgaCArIDE4LCB4ICsgdyAtIDM2LCB5ICsgaCArIDE4KTtcbiAgICB9XG5cbiAgICAvLyBDcmlzcCBvdXRlciBmcmFtZVxuICAgIGcubGluZVN0eWxlKDIuNSwgc3Ryb2tlLCAwLjk4KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDUpO1xuXG4gICAgLy8gQ29ybmVyIENBRCByaXZldHNcbiAgICBnLmZpbGxTdHlsZShzdHJva2UsIDAuOSk7XG4gICAgZy5maWxsQ2lyY2xlKHggKyA3LCB5ICsgNywgMik7XG4gICAgZy5maWxsQ2lyY2xlKHggKyB3IC0gNywgeSArIDcsIDIpO1xuICAgIGcuZmlsbENpcmNsZSh4ICsgNywgeSArIGggLSA3LCAyKTtcbiAgICBnLmZpbGxDaXJjbGUoeCArIHcgLSA3LCB5ICsgaCAtIDcsIDIpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Um90YXRlZEdpcmRlcihnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsIGZnOiBGYWxsaW5nR2lyZGVyKTogdm9pZCB7XG4gICAgY29uc3QgY29zID0gTWF0aC5jb3MoZmcucm90KTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbihmZy5yb3QpO1xuICAgIGNvbnN0IGh3ID0gZmcudyAqIDAuNTtcbiAgICBjb25zdCBoaCA9IGZnLmggKiAwLjU7XG4gICAgY29uc3QgcHRzID0gW1xuICAgICAgeyB4OiAtaHcsIHk6IC1oaCB9LFxuICAgICAgeyB4OiBodywgeTogLWhoIH0sXG4gICAgICB7IHg6IGh3LCB5OiBoaCB9LFxuICAgICAgeyB4OiAtaHcsIHk6IGhoIH0sXG4gICAgXS5tYXAoKHApID0+ICh7XG4gICAgICB4OiBmZy54ICsgcC54ICogY29zIC0gcC55ICogc2luLFxuICAgICAgeTogZmcueSArIHAueCAqIHNpbiArIHAueSAqIGNvcyxcbiAgICB9KSk7XG5cbiAgICBnLmZpbGxTdHlsZShmZy5pc0luZCA/IDB4MTAzMTZiIDogMHg2YjMyMDgsIDAuODgpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykgZy5saW5lVG8ocHRzW2ldLngsIHB0c1tpXS55KTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcblxuICAgIGcubGluZVN0eWxlKDIsIDB4ZWY0NDQ0LCAwLjk1KTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hleGFnb24oXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICByOiBudW1iZXIsXG4gICAgZmlsbDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgLyAzKSAqIGkgLSBNYXRoLlBJIC8gNjtcbiAgICAgIGNvbnN0IHB4ID0gY3ggKyBNYXRoLmNvcyhhKSAqIHI7XG4gICAgICBjb25zdCBweSA9IGN5ICsgTWF0aC5zaW4oYSkgKiByO1xuICAgICAgaWYgKGkgPT09IDApIGcubW92ZVRvKHB4LCBweSk7XG4gICAgICBlbHNlIGcubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgaWYgKGZpbGwpIGcuZmlsbFBhdGgoKTtcbiAgICBlbHNlIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQkxVRVBSSU5UUywgQ09OTkVDVE9SUywgZm9ybWF0Q2xhdXNlRm9yU2xvdCwgZ2V0UGllY2VCeUlkIH0gZnJvbSAnLi9ibHVlcHJpbnRzJztcbmltcG9ydCB0eXBlIHtcbiAgQmx1ZXByaW50TGV2ZWwsXG4gIEJyaWRnZUNsYXNzLFxuICBDb25uZWN0b3JJZCxcbiAgR2FtZVBoYXNlLFxuICBKb2ludFZpc3VhbFN0YXRlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTdHVkaW9VSUNhbGxiYWNrcyB7XG4gIG9uU3RhcnROZXc6ICgpID0+IHZvaWQ7XG4gIG9uQ29udGludWU6ICgpID0+IHZvaWQ7XG4gIG9uQ2xhc3NpZnlBbnN3ZXI6IChjaG9pY2U6IEJyaWRnZUNsYXNzKSA9PiB2b2lkO1xuICBvblBpZWNlQ2xpY2tlZDogKHBpZWNlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25QaWVjZURyb3BwZWRPbkNhbnZhczogKHBpZWNlSWQ6IHN0cmluZywgY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2VsZWN0Q29ubmVjdG9yOiAoam9pbnRJbmRleDogbnVtYmVyLCBjb25uZWN0b3I6IENvbm5lY3RvcklkKSA9PiB2b2lkO1xuICBvblRvZ2dsZVNjYW5uZXI6ICgpID0+IHZvaWQ7XG4gIG9uUmVzZXRTcGFuOiAoKSA9PiB2b2lkO1xuICBvblJ1blN0cmVzc1Rlc3Q6ICgpID0+IHZvaWQ7XG4gIG9uTmV4dEJsdWVwcmludDogKCkgPT4gdm9pZDtcbiAgb25TZWxlY3RCbHVlcHJpbnQ6IChpbmRleDogbnVtYmVyKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9VSSB7XG4gIHByaXZhdGUgY2I6IFN0dWRpb1VJQ2FsbGJhY2tzO1xuXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ29udGludWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRpbnVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRCcENvZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJwLWNvZGUnKSE7XG4gIHByaXZhdGUgaHVkQnBOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1icC1uYW1lJykhO1xuICBwcml2YXRlIGh1ZEJwQ2xhc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJwLWNsYXNzJykhO1xuICBwcml2YXRlIGh1ZExvYWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxvYWQnKSE7XG4gIHByaXZhdGUgaHVkQmFkZ2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYWRnZXMnKSE7XG4gIHByaXZhdGUgaHVkVGl0YW5pdW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpdGFuaXVtJykhO1xuICBwcml2YXRlIGJ0blNjYW5Ub3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNjYW4tdG9wJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQmx1ZXByaW50cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYmx1ZXByaW50cycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN0YXR1c0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyJykhO1xuICBwcml2YXRlIHN0YXR1c1RleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLXRleHQnKSE7XG4gIHByaXZhdGUgc3RhdHVzQ3RhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1jdGEnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIHBoYXNlQ2xhc3NpZnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2UtY2xhc3NpZnknKSE7XG4gIHByaXZhdGUgY2xhc3NpZnlTZW50ZW5jZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGFzc2lmeS1zZW50ZW5jZScpITtcbiAgcHJpdmF0ZSBwaGFzZUFzc2VtYmxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLWFzc2VtYmxlJykhO1xuICBwcml2YXRlIGFzc2VtYmxlR29hbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhc3NlbWJsZS1nb2FsJykhO1xuICBwcml2YXRlIGFzc2VtYmxlZFNlbnRlbmNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Fzc2VtYmxlZC1zZW50ZW5jZScpITtcbiAgcHJpdmF0ZSBwaWVjZVRyYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGllY2UtdHJheScpITtcbiAgcHJpdmF0ZSBidG5SZXNldFNwYW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0LXNwYW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdHJlc3NUZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdHJlc3MtdGVzdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgam9pbnRQb3BvdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2pvaW50LXBvcG92ZXInKSE7XG4gIHByaXZhdGUgcG9wb3ZlckxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvcG92ZXItbGFiZWwnKSE7XG4gIHByaXZhdGUgcG9wb3Zlck9wdGlvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9wb3Zlci1vcHRpb25zJykhO1xuICBwcml2YXRlIHBvcG92ZXJDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwb3BvdmVyLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBtb2RhbE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBtb2RhbEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1raWNrZXInKSE7XG4gIHByaXZhdGUgbW9kYWxUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC10aXRsZScpITtcbiAgcHJpdmF0ZSBtb2RhbERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtZGVzYycpITtcbiAgcHJpdmF0ZSBtb2RhbEJwR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1icC1ncmlkJykhO1xuICBwcml2YXRlIGJ0bk1vZGFsQ2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1vZGFsLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBhY3RpdmVQb3BvdmVySm9pbnQgPSAtMTtcbiAgcHJpdmF0ZSBzdGF0dXNDdGFNb2RlOiAnbmV4dCcgfCAncmV0cnknIHwgJ25vbmUnID0gJ25vbmUnO1xuXG4gIGNvbnN0cnVjdG9yKGNhbGxiYWNrczogU3R1ZGlvVUlDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnROZXcoKSk7XG4gICAgdGhpcy5idG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25Db250aW51ZSgpKTtcblxuICAgIGNvbnN0IGNsYXNzaWZ5QnRucyA9IHRoaXMucGhhc2VDbGFzc2lmeS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNsYXNzaWZ5LWJ0bicpO1xuICAgIGNsYXNzaWZ5QnRucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgY2xzID0gYnRuLmRhdGFzZXQuY2xhc3MgYXMgQnJpZGdlQ2xhc3MgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChjbHMpIHRoaXMuY2Iub25DbGFzc2lmeUFuc3dlcihjbHMpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNjYW5Ub3AuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlU2Nhbm5lcigpKTtcbiAgICB0aGlzLmJ0blJlc2V0U3Bhbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25SZXNldFNwYW4oKSk7XG4gICAgdGhpcy5idG5TdHJlc3NUZXN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJ1blN0cmVzc1Rlc3QoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZU11dGUoKSk7XG5cbiAgICB0aGlzLnN0YXR1c0N0YS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXR1c0N0YU1vZGUgPT09ICduZXh0JykgdGhpcy5jYi5vbk5leHRCbHVlcHJpbnQoKTtcbiAgICAgIGVsc2UgaWYgKHRoaXMuc3RhdHVzQ3RhTW9kZSA9PT0gJ3JldHJ5JykgdGhpcy5jYi5vblJlc2V0U3BhbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wb3BvdmVyQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlSm9pbnRQb3BvdmVyKCkpO1xuXG4gICAgdGhpcy5idG5CbHVlcHJpbnRzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuTW9kYWxDbG9zZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLm1vZGFsT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMubW9kYWxPdmVybGF5KSB7XG4gICAgICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHNldEhhc1NhdmVEYXRhKGhhc1NhdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFoYXNTYXZlKTtcbiAgfVxuXG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ0FVRElPIE9OJztcbiAgfVxuXG4gIHNob3dCYW5uZXIoXG4gICAga2luZDogJ2luZm8nIHwgJ2Vycm9yJyB8ICd0aXRhbml1bScgfCAnc3VjY2VzcycsXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIGN0YT86IHsgbGFiZWw6IHN0cmluZzsgbW9kZTogJ25leHQnIHwgJ3JldHJ5JyB9XG4gICk6IHZvaWQge1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTmFtZSA9IGBzdGF0dXMtYmFubmVyICR7a2luZH0gaW50ZXJhY3RpdmVgO1xuICAgIHRoaXMuc3RhdHVzVGV4dC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgaWYgKGN0YSkge1xuICAgICAgdGhpcy5zdGF0dXNDdGFNb2RlID0gY3RhLm1vZGU7XG4gICAgICB0aGlzLnN0YXR1c0N0YS50ZXh0Q29udGVudCA9IGN0YS5sYWJlbDtcbiAgICAgIHRoaXMuc3RhdHVzQ3RhLmNsYXNzTmFtZSA9IGBjYWQtYnRuICR7Y3RhLm1vZGUgPT09ICduZXh0JyA/ICdzdWNjZXNzJyA6ICdkYW5nZXInfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdHVzQ3RhTW9kZSA9ICdub25lJztcbiAgICAgIHRoaXMuc3RhdHVzQ3RhLmNsYXNzTmFtZSA9ICdjYWQtYnRuIGhpZGRlbic7XG4gICAgfVxuICB9XG5cbiAgaGlkZUJhbm5lcigpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXR1c0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN0YXR1c0N0YU1vZGUgPSAnbm9uZSc7XG4gIH1cblxuICBvcGVuSm9pbnRQb3BvdmVyKFxuICAgIGJwOiBCbHVlcHJpbnRMZXZlbCxcbiAgICBqb2ludEluZGV4OiBudW1iZXIsXG4gICAgY3VycmVudENvbm5lY3RvcjogQ29ubmVjdG9ySWQsXG4gICAgc2NyZWVuWDogbnVtYmVyLFxuICAgIHNjcmVlblk6IG51bWJlcixcbiAgICBpc0ZyYWN0dXJlZDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzcGVjID0gYnAuam9pbnRzW2pvaW50SW5kZXhdO1xuICAgIGlmICghc3BlYykgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlUG9wb3ZlckpvaW50ID0gam9pbnRJbmRleDtcbiAgICB0aGlzLnBvcG92ZXJMYWJlbC50ZXh0Q29udGVudCA9IGlzRnJhY3R1cmVkXG4gICAgICA/IGBSRVBBSVIgRlJBQ1RVUkUgSiR7am9pbnRJbmRleCArIDF9IFx1MjE5MiBGVVNFIFRJVEFOSVVNYFxuICAgICAgOiBgSk9JTlQgSiR7am9pbnRJbmRleCArIDF9IFx1MjAyMiBTRUxFQ1QgUFVOQ1RVQVRJT05gO1xuXG4gICAgdGhpcy5wb3BvdmVyT3B0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IG9wdElkIG9mIHNwZWMub3B0aW9ucykge1xuICAgICAgY29uc3QgbWV0YSA9IENPTk5FQ1RPUlNbb3B0SWRdO1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBqb2ludC1vcHQke29wdElkID09PSBjdXJyZW50Q29ubmVjdG9yID8gJyBjdXJyZW50JyA6ICcnfWA7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwib3B0LXN5bVwiPiR7bWV0YS5zeW1ib2x9PC9zcGFuPjxzcGFuIGNsYXNzPVwib3B0LXN1YlwiPiR7bWV0YS5zaG9ydERlc2N9PC9zcGFuPmA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25TZWxlY3RDb25uZWN0b3Ioam9pbnRJbmRleCwgb3B0SWQpO1xuICAgICAgICB0aGlzLmNsb3NlSm9pbnRQb3BvdmVyKCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMucG9wb3Zlck9wdGlvbnMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICB0aGlzLmpvaW50UG9wb3Zlci5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gICAgY29uc3QgcG9wVyA9IE1hdGgubWluKDMzMCwgd2luZG93LmlubmVyV2lkdGggKiAwLjkyKTtcbiAgICBjb25zdCBwb3BIID0gdGhpcy5qb2ludFBvcG92ZXIub2Zmc2V0SGVpZ2h0IHx8IDE5MDtcbiAgICBjb25zdCBsZWZ0ID0gTWF0aC5tYXgoMTIsIE1hdGgubWluKHdpbmRvdy5pbm5lcldpZHRoIC0gcG9wVyAtIDEyLCBzY3JlZW5YIC0gcG9wVyAqIDAuNSkpO1xuICAgIGNvbnN0IHRvcCA9IE1hdGgubWF4KDY2LCBNYXRoLm1pbih3aW5kb3cuaW5uZXJIZWlnaHQgLSBwb3BIIC0gMTIsIHNjcmVlblkgLSBwb3BIIC0gMzYpKTtcbiAgICB0aGlzLmpvaW50UG9wb3Zlci5zdHlsZS5sZWZ0ID0gYCR7TWF0aC5yb3VuZChsZWZ0KX1weGA7XG4gICAgdGhpcy5qb2ludFBvcG92ZXIuc3R5bGUudG9wID0gYCR7TWF0aC5yb3VuZCh0b3ApfXB4YDtcbiAgfVxuXG4gIGNsb3NlSm9pbnRQb3BvdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlUG9wb3ZlckpvaW50ID0gLTE7XG4gICAgdGhpcy5qb2ludFBvcG92ZXIuY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICB9XG5cbiAgZ2V0QWN0aXZlUG9wb3ZlckpvaW50KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuYWN0aXZlUG9wb3ZlckpvaW50O1xuICB9XG5cbiAgb3BlblZpY3RvcnlNb2RhbCh0b3RhbExvYWQ6IG51bWJlciwgYmFkZ2VzQ291bnQ6IG51bWJlciwgdGl0YW5pdW1SZXBhaXJzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsS2lja2VyLnRleHRDb250ZW50ID0gJ0FMTCA0IEJSSURHRSBDTEFTU0VTIENFUlRJRklFRCc7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gJ01BU1RFUiBQUk9TRSBBUkNISVRFQ1QhJztcbiAgICB0aGlzLm1vZGFsRGVzYy50ZXh0Q29udGVudCA9IGBUb3RhbCBMb2FkIENhcGFjaXR5OiAke3RvdGFsTG9hZH10IFx1MjAyMiBNYXN0ZXJ5IEJhZGdlczogJHtiYWRnZXNDb3VudH0vJHtCTFVFUFJJTlRTLmxlbmd0aH0gXHUyMDIyIFRpdGFuaXVtIFJlcGFpcnM6ICR7dGl0YW5pdW1SZXBhaXJzfS4gU2VsZWN0IGFueSBibHVlcHJpbnQgYmVsb3cgdG8gcmUtZW5naW5lZXIgb3Igb3B0aW1pemUuYDtcbiAgICB0aGlzLm1vZGFsT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gIH1cblxuICByZW5kZXIoc3RhdGU6IHtcbiAgICBwaGFzZTogR2FtZVBoYXNlO1xuICAgIGJsdWVwcmludDogQmx1ZXByaW50TGV2ZWw7XG4gICAgcGxhY2VkSWRzOiAoc3RyaW5nIHwgbnVsbClbXTtcbiAgICBqb2ludENvbm5lY3RvcnM6IENvbm5lY3RvcklkW107XG4gICAgam9pbnRTdGF0ZXM6IEpvaW50VmlzdWFsU3RhdGVbXTtcbiAgICBzZWxlY3RlZFBpZWNlSWQ6IHN0cmluZyB8IG51bGw7XG4gICAgc2Nhbm5lckFjdGl2ZTogYm9vbGVhbjtcbiAgICB0b3RhbExvYWQ6IG51bWJlcjtcbiAgICBjb21wbGV0ZWRJZHM6IHN0cmluZ1tdO1xuICAgIHRpdGFuaXVtUmVwYWlyczogbnVtYmVyO1xuICB9KTogdm9pZCB7XG4gICAgY29uc3QgaXNUaXRsZSA9IHN0YXRlLnBoYXNlID09PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcblxuICAgIGlmIChpc1RpdGxlKSB7XG4gICAgICB0aGlzLmNsb3NlSm9pbnRQb3BvdmVyKCk7XG4gICAgICB0aGlzLmhpZGVCYW5uZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBUb3AgQ0FEIFRpdGxlLUJsb2NrXG4gICAgdGhpcy5odWRCcENvZGUudGV4dENvbnRlbnQgPSBzdGF0ZS5ibHVlcHJpbnQuY29kZTtcbiAgICB0aGlzLmh1ZEJwTmFtZS50ZXh0Q29udGVudCA9IHN0YXRlLmJsdWVwcmludC50aXRsZTtcbiAgICB0aGlzLmh1ZEJwQ2xhc3MudGV4dENvbnRlbnQgPSBzdGF0ZS5ibHVlcHJpbnQuY2xhc3NMYWJlbDtcbiAgICB0aGlzLmh1ZExvYWQudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS50b3RhbExvYWR9dGA7XG4gICAgdGhpcy5odWRCYWRnZXMudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5jb21wbGV0ZWRJZHMubGVuZ3RofS8ke0JMVUVQUklOVFMubGVuZ3RofWA7XG4gICAgdGhpcy5odWRUaXRhbml1bS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS50aXRhbml1bVJlcGFpcnMpO1xuXG4gICAgdGhpcy5idG5TY2FuVG9wLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZS1zY2FuJywgc3RhdGUuc2Nhbm5lckFjdGl2ZSk7XG4gICAgdGhpcy5idG5TY2FuVG9wLnRleHRDb250ZW50ID0gc3RhdGUuc2Nhbm5lckFjdGl2ZSA/ICdTQ0FOOiBPTicgOiAnU0NBTk5FUic7XG5cbiAgICAvLyBQaGFzZSAxIHZzIFBoYXNlIDIgY29uc29sZVxuICAgIGNvbnN0IGlzQ2xhc3NpZnkgPSBzdGF0ZS5waGFzZSA9PT0gJ2NsYXNzaWZ5JztcbiAgICB0aGlzLnBoYXNlQ2xhc3NpZnkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzQ2xhc3NpZnkpO1xuICAgIHRoaXMucGhhc2VBc3NlbWJsZS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc0NsYXNzaWZ5KTtcblxuICAgIGlmIChpc0NsYXNzaWZ5KSB7XG4gICAgICB0aGlzLmNsYXNzaWZ5U2VudGVuY2UudGV4dENvbnRlbnQgPSBgXCIke3N0YXRlLmJsdWVwcmludC5jbGFzc2lmeVNlbnRlbmNlfVwiYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hc3NlbWJsZUdvYWwudGV4dENvbnRlbnQgPSBzdGF0ZS5ibHVlcHJpbnQuZ29hbFByb21wdDtcbiAgICAgIHRoaXMucmVuZGVyQXNzZW1ibGVkU2VudGVuY2Uoc3RhdGUuYmx1ZXByaW50LCBzdGF0ZS5wbGFjZWRJZHMsIHN0YXRlLmpvaW50Q29ubmVjdG9ycywgc3RhdGUuam9pbnRTdGF0ZXMpO1xuICAgICAgdGhpcy5yZW5kZXJQaWVjZVRyYXkoc3RhdGUuYmx1ZXByaW50LCBzdGF0ZS5wbGFjZWRJZHMsIHN0YXRlLnNlbGVjdGVkUGllY2VJZCwgc3RhdGUucGhhc2UpO1xuXG4gICAgICBjb25zdCBjYW5UZXN0ID0gc3RhdGUucGhhc2UgPT09ICdhc3NlbWJsZSc7XG4gICAgICB0aGlzLmJ0blN0cmVzc1Rlc3QuZGlzYWJsZWQgPSAhY2FuVGVzdDtcbiAgICAgIHRoaXMuYnRuUmVzZXRTcGFuLmRpc2FibGVkID0gc3RhdGUucGhhc2UgPT09ICd0ZXN0aW5nJztcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckJsdWVwcmludE1vZGFsKHN0YXRlLmJsdWVwcmludC5pbmRleCwgc3RhdGUuY29tcGxldGVkSWRzKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQXNzZW1ibGVkU2VudGVuY2UoXG4gICAgYnA6IEJsdWVwcmludExldmVsLFxuICAgIHBsYWNlZElkczogKHN0cmluZyB8IG51bGwpW10sXG4gICAgam9pbnRDb25uZWN0b3JzOiBDb25uZWN0b3JJZFtdLFxuICAgIGpvaW50U3RhdGVzOiBKb2ludFZpc3VhbFN0YXRlW11cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcGFydHM6IHN0cmluZ1tdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBicC5zbG90VHlwZXMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHBpZWNlID0gZ2V0UGllY2VCeUlkKGJwLCBwbGFjZWRJZHNbaV0pO1xuICAgICAgaWYgKHBpZWNlKSB7XG4gICAgICAgIGNvbnN0IGNscyA9IHBpZWNlLnR5cGUgPT09ICdpbmRlcGVuZGVudCcgPyAnaW5kLXR4dCcgOiAnZGVwLXR4dCc7XG4gICAgICAgIHBhcnRzLnB1c2goYDxzcGFuIGNsYXNzPVwiJHtjbHN9XCI+JHtmb3JtYXRDbGF1c2VGb3JTbG90KHBpZWNlLCBpKX08L3NwYW4+YCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBsYWJlbCA9IGJwLnNsb3RUeXBlc1tpXSA9PT0gJ2luZGVwZW5kZW50JyA/ICdbQkxVRSBJTkRFUEVOREVOVF0nIDogJ1tBTUJFUiBERVBFTkRFTlRdJztcbiAgICAgICAgcGFydHMucHVzaChgPHNwYW4gc3R5bGU9XCJjb2xvcjojNjQ3NDhiXCI+JHtsYWJlbH08L3NwYW4+YCk7XG4gICAgICB9XG5cbiAgICAgIGlmIChpIDwgYnAuam9pbnRzLmxlbmd0aCkge1xuICAgICAgICBjb25zdCBjb25uID0gam9pbnRDb25uZWN0b3JzW2ldID8/ICdnYXAnO1xuICAgICAgICBjb25zdCBtZXRhID0gQ09OTkVDVE9SU1tjb25uXTtcbiAgICAgICAgY29uc3QganMgPSBqb2ludFN0YXRlc1tpXSA/PyAnaWRsZSc7XG4gICAgICAgIGNvbnN0IHB1bmNDbHMgPVxuICAgICAgICAgIGpzID09PSAndGl0YW5pdW0nXG4gICAgICAgICAgICA/ICdwdW5jLXR4dCB0aXRhbml1bSdcbiAgICAgICAgICAgIDoganMgPT09ICdmcmFjdHVyZWQnIHx8IGNvbm4gPT09ICdnYXAnXG4gICAgICAgICAgICAgID8gJ3B1bmMtdHh0IGJhZCdcbiAgICAgICAgICAgICAgOiAncHVuYy10eHQnO1xuICAgICAgICBjb25zdCBkaXNwbGF5ID0gY29ubiA9PT0gJ25vbmUnID8gJ1x1MjIwNScgOiBtZXRhLnN5bWJvbDtcbiAgICAgICAgcGFydHMucHVzaChgPHNwYW4gY2xhc3M9XCIke3B1bmNDbHN9XCI+JHtkaXNwbGF5fTwvc3Bhbj5gKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5hc3NlbWJsZWRTZW50ZW5jZS5pbm5lckhUTUwgPSBwYXJ0cy5qb2luKCcgJykgKyAnLic7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBpZWNlVHJheShcbiAgICBicDogQmx1ZXByaW50TGV2ZWwsXG4gICAgcGxhY2VkSWRzOiAoc3RyaW5nIHwgbnVsbClbXSxcbiAgICBzZWxlY3RlZFBpZWNlSWQ6IHN0cmluZyB8IG51bGwsXG4gICAgcGhhc2U6IEdhbWVQaGFzZVxuICApOiB2b2lkIHtcbiAgICB0aGlzLnBpZWNlVHJheS5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBpc0ludGVyYWN0aXZlID0gcGhhc2UgPT09ICdhc3NlbWJsZSc7XG5cbiAgICBmb3IgKGNvbnN0IHBpZWNlIG9mIGJwLnBpZWNlcykge1xuICAgICAgY29uc3QgaXNQbGFjZWQgPSBwbGFjZWRJZHMuaW5jbHVkZXMocGllY2UuaWQpO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHNlbGVjdGVkUGllY2VJZCA9PT0gcGllY2UuaWQ7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjaGlwLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gYGNsYXVzZS1jaGlwICR7cGllY2UudHlwZX0ke2lzUGxhY2VkID8gJyBwbGFjZWQnIDogJyd9JHtpc1NlbGVjdGVkID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgY2hpcC5kaXNhYmxlZCA9ICFpc0ludGVyYWN0aXZlIHx8IGlzUGxhY2VkO1xuICAgICAgY2hpcC5kcmFnZ2FibGUgPSBpc0ludGVyYWN0aXZlICYmICFpc1BsYWNlZDtcblxuICAgICAgY29uc3QgYmFkZ2VUZXh0ID0gcGllY2UudHlwZSA9PT0gJ2luZGVwZW5kZW50JyA/ICdJTkQnIDogJ0RFUCc7XG4gICAgICBjaGlwLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cImNoaXAtYmFkZ2VcIj4ke2JhZGdlVGV4dH08L3NwYW4+PHNwYW4+JHtwaWVjZS50ZXh0fTwvc3Bhbj5gO1xuXG4gICAgICBjaGlwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIWlzUGxhY2VkICYmIGlzSW50ZXJhY3RpdmUpIHtcbiAgICAgICAgICB0aGlzLmNiLm9uUGllY2VDbGlja2VkKHBpZWNlLmlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIGNoaXAuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ2VuZCcsIChldikgPT4ge1xuICAgICAgICBpZiAoIWlzUGxhY2VkICYmIGlzSW50ZXJhY3RpdmUgJiYgKGV2LmNsaWVudFggIT09IDAgfHwgZXYuY2xpZW50WSAhPT0gMCkpIHtcbiAgICAgICAgICB0aGlzLmNiLm9uUGllY2VEcm9wcGVkT25DYW52YXMocGllY2UuaWQsIGV2LmNsaWVudFgsIGV2LmNsaWVudFkpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5waWVjZVRyYXkuYXBwZW5kQ2hpbGQoY2hpcCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCbHVlcHJpbnRNb2RhbChjdXJyZW50SW5kZXg6IG51bWJlciwgY29tcGxldGVkSWRzOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdvcGVuJykpIHJldHVybjtcbiAgICBpZiAodGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID09PSAnQkxVRVBSSU5UIENBVEFMT0cnKSB7XG4gICAgICB0aGlzLm1vZGFsS2lja2VyLnRleHRDb250ZW50ID0gJ1NUVURJTyBBUkNISVZFIFx1MjAyMiBHUkFERSA2XHUyMDEzOCc7XG4gICAgICB0aGlzLm1vZGFsRGVzYy50ZXh0Q29udGVudCA9XG4gICAgICAgICdKdW1wIHRvIGFueSBicmlkZ2UgYmx1ZXByaW50IGFjcm9zcyBhbGwgZm91ciBzZW50ZW5jZSBjbGFzc2VzIChTaW1wbGUsIENvbXBvdW5kLCBDb21wbGV4LCBDb21wb3VuZC1Db21wbGV4KS4nO1xuICAgIH1cblxuICAgIHRoaXMubW9kYWxCcEdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBicCBvZiBCTFVFUFJJTlRTKSB7XG4gICAgICBjb25zdCBkb25lID0gY29tcGxldGVkSWRzLmluY2x1ZGVzKGJwLmlkKTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgYnAtaXRlbSR7ZG9uZSA/ICcgY29tcGxldGVkJyA6ICcnfSR7YnAuaW5kZXggPT09IGN1cnJlbnRJbmRleCA/ICcgY3VycmVudCcgOiAnJ31gO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtqdXN0aWZ5LWNvbnRlbnQ6c3BhY2UtYmV0d2VlbjthbGlnbi1pdGVtczpjZW50ZXI7XCI+XG4gICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LWZhbWlseTonU3BhY2UgTW9ubycsbW9ub3NwYWNlO2ZvbnQtc2l6ZToxMXB4O2NvbG9yOiMzOGJkZjg7XCI+JHticC5jb2RlfSBcdTIwMjIgJHticC5jbGFzc0xhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4O2NvbG9yOiR7ZG9uZSA/ICcjMzRkMzk5JyA6ICcjOTRhM2I4J307XCI+JHtkb25lID8gJ1x1MjYwNSAnICsgYnAuYmFkZ2VOYW1lIDogJysnICsgYnAubG9hZEJvbnVzICsgJ3QnfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXdlaWdodDo3MDA7Zm9udC1zaXplOjE1cHg7XCI+JHticC50aXRsZX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9ICdCTFVFUFJJTlQgQ0FUQUxPRyc7XG4gICAgICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdEJsdWVwcmludChicC5pbmRleCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMubW9kYWxCcEdyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0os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
