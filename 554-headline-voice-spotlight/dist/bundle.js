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

  // ../tmp/pf-build-phaser-shim-iJm4tZ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-iJm4tZ/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/BootScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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
  var NewsroomAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "headline_voice_spotlight_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/newsroom_bgm.mp3",
        pickup: "assets/audio/sfx_pickup.wav",
        snap: "assets/audio/sfx_snap.wav",
        spotlight: "assets/audio/sfx_spotlight.wav",
        stamp: "assets/audio/sfx_stamp.wav",
        approved: "assets/audio/sfx_approved.wav",
        error: "assets/audio/sfx_error.wav",
        teletype: "assets/audio/sfx_teletype.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 500 });
      }
    }
    play(key, opts) {
      this.manager.unlock();
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var newsroomAudio = new NewsroomAudio();

  // src/scenes/BootScene.ts
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("newsroom_desk", "assets/backgrounds/newsroom_desk.png");
      this.load.image("spotlight_lamp", "assets/sprites/spotlight_lamp.png");
      this.load.image("stamp_handle", "assets/sprites/stamp_handle.png");
      this.load.image("teletype_icon", "assets/sprites/teletype_icon.png");
      this.load.image("coffee_mug", "assets/sprites/coffee_mug.png");
      void newsroomAudio.preload();
    }
    create() {
      const startDesk = () => {
        if (this.scene.isActive("BootScene")) {
          this.scene.start("DeskScene");
        }
      };
      if (document.fonts && document.fonts.ready) {
        Promise.race([
          document.fonts.ready,
          new Promise((resolve) => window.setTimeout(resolve, 1200))
        ]).then(startDesk);
      } else {
        startDesk();
      }
    }
  };

  // src/scenes/DeskScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/data/stories.ts
  var SHIFTS = [
    {
      shift: 1,
      name: "EDITION 1: MORNING DESK",
      subtitle: "Active Accountability vs. Passive Emphasis"
    },
    {
      shift: 2,
      name: "EDITION 2: SCIENCE & MYSTERY WIRE",
      subtitle: "Lab Results, Unknown Culprits & Intentional Focus"
    },
    {
      shift: 3,
      name: "EDITION 3: EVENING SPECIAL",
      subtitle: "High-Stakes Breaking Copy & Nuanced Headlines"
    }
  ];
  var STORIES = [
    // ===================== SHIFT 1: MORNING DESK =====================
    {
      id: "s1_1",
      shift: 1,
      desk: "CITY DESK",
      isBreaking: false,
      briefTitle: "CLEAR ACCOUNTABILITY",
      briefText: "Put the spotlight directly on who made the decision to sign the transit bill.",
      doer: "the mayor",
      receiver: "the transit bill",
      activeVerb: "signed",
      passiveVerb: "was signed",
      passiveByVerb: "was signed by",
      startVoice: "passive_by",
      targetVoice: "active",
      successNote: 'Active voice puts the actor ("The mayor") first for direct accountability.'
    },
    {
      id: "s1_2",
      shift: 1,
      desk: "CRIME & MYSTERY",
      isBreaking: false,
      briefTitle: "UNKNOWN CULPRIT",
      briefText: "Police have no suspects yet! Focus on the window and omit the unknown actor.",
      doer: "an unknown vandal",
      receiver: "the library window",
      activeVerb: "shattered",
      passiveVerb: "was shattered",
      passiveByVerb: "was shattered by",
      startVoice: "active",
      targetVoice: "passive_omit",
      successNote: "Agentless passive voice omits an unknown actor and spotlights what happened."
    },
    {
      id: "s1_3",
      shift: 1,
      desk: "SPORTS WIRE",
      isBreaking: false,
      briefTitle: "PUNCHY ACTION LEAD",
      briefText: "Make the sports headline energetic and direct\u2014lead with the player who scored!",
      doer: "forward Maya Lin",
      receiver: "the winning goal",
      activeVerb: "drilled",
      passiveVerb: "was drilled",
      passiveByVerb: "was drilled by",
      startVoice: "passive_by",
      targetVoice: "active",
      successNote: "Active voice makes action verbs punchier by leading with the doer."
    },
    {
      id: "s1_4",
      shift: 1,
      desk: "SCIENCE LAB",
      isBreaking: true,
      briefTitle: "SCIENTIFIC METHOD",
      briefText: "Lab report style: emphasize the mineral sample, not the technicians who tested it.",
      doer: "the lab assistants",
      receiver: "the mineral sample",
      activeVerb: "heated",
      passiveVerb: "was heated",
      passiveByVerb: "was heated by",
      startVoice: "active",
      targetVoice: "passive_omit",
      successNote: "Scientific writing often uses passive voice without an actor to focus on the procedure."
    },
    {
      id: "s1_5",
      shift: 1,
      desk: "METRO BEAT",
      isBreaking: false,
      briefTitle: "LANDMARK IMPACT",
      briefText: "Lead with the historic footbridge that suffered damage, while still naming the storm.",
      doer: "the coastal gale",
      receiver: "the historic footbridge",
      activeVerb: "damaged",
      passiveVerb: "was damaged",
      passiveByVerb: "was damaged by",
      startVoice: "active",
      targetVoice: "passive_by",
      successNote: 'Passive voice with "by" spotlights the affected landmark while keeping the cause.'
    },
    {
      id: "s1_6",
      shift: 1,
      desk: "SCHOOL GAZETTE",
      isBreaking: true,
      briefTitle: "CREDIT THE CREATORS",
      briefText: "Spotlight the robotics club directly for building the solar rover.",
      doer: "the robotics club",
      receiver: "the solar rover",
      activeVerb: "built",
      passiveVerb: "was built",
      passiveByVerb: "was built by",
      startVoice: "passive_by",
      targetVoice: "active",
      successNote: "Active voice gives clear, immediate credit to the people who did the work."
    },
    // ===================== SHIFT 2: SCIENCE & MYSTERY WIRE =====================
    {
      id: "s2_1",
      shift: 2,
      desk: "SCIENCE LAB",
      isBreaking: false,
      briefTitle: "RESULT OVER RESEARCHER",
      briefText: "Focus the reader on the new reef coral discovery\u2014leave out the routine crew.",
      doer: "marine surveyors",
      receiver: "a rare coral reef",
      activeVerb: "mapped",
      passiveVerb: "was mapped",
      passiveByVerb: "was mapped by",
      startVoice: "active",
      targetVoice: "passive_omit",
      successNote: "Omitting the routine actor keeps the spotlight squarely on the discovery."
    },
    {
      id: "s2_2",
      shift: 2,
      desk: "INVESTIGATIVE",
      isBreaking: false,
      briefTitle: "HOLD THEM ACCOUNTABLE",
      briefText: "Readers need to know who canceled the ferry route\u2014put the agency up front!",
      doer: "the transit board",
      receiver: "the harbor ferry",
      activeVerb: "canceled",
      passiveVerb: "was canceled",
      passiveByVerb: "was canceled by",
      startVoice: "passive_omit",
      targetVoice: "active",
      successNote: "Active voice prevents hiding responsibility behind a passive headline."
    },
    {
      id: "s2_3",
      shift: 2,
      desk: "CRIME & MYSTERY",
      isBreaking: true,
      briefTitle: "MYSTERY HEIST",
      briefText: "No one saw who took the antique compass! Report the theft without naming an actor.",
      doer: "an unidentified thief",
      receiver: "the brass compass",
      activeVerb: "stole",
      passiveVerb: "was stolen",
      passiveByVerb: "was stolen by",
      startVoice: "active",
      targetVoice: "passive_omit",
      successNote: "When the doer is unknown, agentless passive voice keeps the report factual."
    },
    {
      id: "s2_4",
      shift: 2,
      desk: "CULTURE DESK",
      isBreaking: false,
      briefTitle: "SPOTLIGHT THE ARTWORK",
      briefText: "Lead with the mural itself, while still crediting the local students at the end.",
      doer: "eighth-grade artists",
      receiver: "the station mural",
      activeVerb: "painted",
      passiveVerb: "was painted",
      passiveByVerb: "was painted by",
      startVoice: "active",
      targetVoice: "passive_by",
      successNote: 'Passive voice with "by" keeps the mural as the subject while still naming the artists.'
    },
    {
      id: "s2_5",
      shift: 2,
      desk: "TECH WIRE",
      isBreaking: false,
      briefTitle: "DIRECT ENGINEERING LEAD",
      briefText: "Put the spotlight on the software team that patched the power-grid bug.",
      doer: "city engineers",
      receiver: "the grid glitch",
      activeVerb: "patched",
      passiveVerb: "was patched",
      passiveByVerb: "was patched by",
      startVoice: "passive_by",
      targetVoice: "active",
      successNote: "Active voice delivers a crisp, direct lead centered on the engineers."
    },
    {
      id: "s2_6",
      shift: 2,
      desk: "SCIENCE LAB",
      isBreaking: true,
      briefTitle: "EXPERIMENT RESULT",
      briefText: "Report the water-filter result first and omit the unspecified lab group.",
      doer: "the research team",
      receiver: "the river water",
      activeVerb: "filtered",
      passiveVerb: "was filtered",
      passiveByVerb: "was filtered by",
      startVoice: "passive_by",
      targetVoice: "passive_omit",
      successNote: 'Removing the "by" phrase keeps a science summary concise and result-focused.'
    },
    // ===================== SHIFT 3: EVENING SPECIAL =====================
    {
      id: "s3_1",
      shift: 3,
      desk: "CITY DESK",
      isBreaking: false,
      briefTitle: "PUBLIC SAFETY FOCUS",
      briefText: "Lead with the flooded tunnel\u2014readers care about the hazard first, then the cause.",
      doer: "a burst water main",
      receiver: "the north tunnel",
      activeVerb: "flooded",
      passiveVerb: "was flooded",
      passiveByVerb: "was flooded by",
      startVoice: "active",
      targetVoice: "passive_by",
      successNote: "Leading with the affected tunnel alerts commuters immediately while keeping the cause."
    },
    {
      id: "s3_2",
      shift: 3,
      desk: "INVESTIGATIVE",
      isBreaking: true,
      briefTitle: "EXPOSE THE SOURCE",
      briefText: "Breaking leak! Put the spotlight squarely on who released the budget memo.",
      doer: "the chief auditor",
      receiver: "the budget memo",
      activeVerb: "released",
      passiveVerb: "was released",
      passiveByVerb: "was released by",
      startVoice: "passive_omit",
      targetVoice: "active",
      successNote: "Active voice shines an unmistakable spotlight on the person responsible."
    },
    {
      id: "s3_3",
      shift: 3,
      desk: "CRIME & MYSTERY",
      isBreaking: false,
      briefTitle: "UNSOLVED SIGNAL",
      briefText: "Nobody knows who jammed the radio tower\u2014report what happened without guessing.",
      doer: "an unknown hacker",
      receiver: "the weather beacon",
      activeVerb: "jammed",
      passiveVerb: "was jammed",
      passiveByVerb: "was jammed by",
      startVoice: "active",
      targetVoice: "passive_omit",
      successNote: "Agentless passive avoids speculation when the actor is unknown."
    },
    {
      id: "s3_4",
      shift: 3,
      desk: "NATURE BEAT",
      isBreaking: false,
      briefTitle: "RESCUE SPOTLIGHT",
      briefText: "Lead with the stranded sea otter, while keeping the coast patrol credited at the end.",
      doer: "the harbor patrol",
      receiver: "the stranded otter",
      activeVerb: "rescued",
      passiveVerb: "was rescued",
      passiveByVerb: "was rescued by",
      startVoice: "active",
      targetVoice: "passive_by",
      successNote: 'Passive voice with "by" puts the rescued animal first and still credits the rescuers.'
    },
    {
      id: "s3_5",
      shift: 3,
      desk: "SCIENCE LAB",
      isBreaking: false,
      briefTitle: "OBJECTIVE PROCEDURE",
      briefText: "Write for the science digest: spotlight the telescope lens and omit the crew.",
      doer: "observatory staff",
      receiver: "the telescope lens",
      activeVerb: "calibrated",
      passiveVerb: "was calibrated",
      passiveByVerb: "was calibrated by",
      startVoice: "active",
      targetVoice: "passive_omit",
      successNote: "Passive voice without an actor highlights the equipment rather than the staff."
    },
    {
      id: "s3_6",
      shift: 3,
      desk: "FRONT PAGE",
      isBreaking: true,
      briefTitle: "HEADLINE HEROES",
      briefText: "Final breaking deadline! Lead directly with the volunteers who saved the park.",
      doer: "local volunteers",
      receiver: "the cedar grove",
      activeVerb: "restored",
      passiveVerb: "was restored",
      passiveByVerb: "was restored by",
      startVoice: "passive_by",
      targetVoice: "active",
      successNote: "Active voice ends the Evening Special with a strong, energetic front-page lead!"
    }
  ];
  function capitalizeFirst(text) {
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  function composeHeadline(story, mode) {
    if (mode === "active") {
      return `${capitalizeFirst(story.doer)} ${story.activeVerb} ${story.receiver}.`;
    }
    if (mode === "passive_by") {
      return `${capitalizeFirst(story.receiver)} ${story.passiveByVerb} ${story.doer}.`;
    }
    return `${capitalizeFirst(story.receiver)} ${story.passiveVerb}.`;
  }
  function getVoiceLabel(mode) {
    if (mode === "active") return "ACTIVE VOICE \u2022 ACTOR IN SPOTLIGHT";
    if (mode === "passive_by") return "PASSIVE VOICE \u2022 RESULT FIRST (+ ACTOR)";
    return "PASSIVE VOICE \u2022 ACTOR OMITTED";
  }
  function getVerbForMode(story, mode) {
    if (mode === "active") return story.activeVerb;
    if (mode === "passive_by") return story.passiveByVerb;
    return story.passiveVerb;
  }
  function getRevisionFeedback(story, chosen) {
    const target = story.targetVoice;
    if (target === "active") {
      if (chosen === "passive_omit") {
        return `You omitted the actor with Passive Voice. Drag "${story.doer}" into the LEFT Spotlight Slot for Active Voice!`;
      }
      return `You used Passive Voice, spotlighting "${story.receiver}". Drag "${story.doer}" to the LEFT Slot for Active Voice!`;
    }
    if (target === "passive_by") {
      if (chosen === "active") {
        return `You used Active Voice, spotlighting "${story.doer}". Drag "${story.doer}" to the RIGHT Slot so "${story.receiver}" leads!`;
      }
      return `Good Passive Voice, but this brief still wants "${story.doer}" named! Drag it from OMIT into the RIGHT Slot.`;
    }
    if (chosen === "active") {
      return `You used Active Voice. Drag "${story.doer}" down to the OMIT TRAY so "${story.receiver}" takes the spotlight alone!`;
    }
    return `Close! You used Passive Voice, but "${story.doer}" is still included. Drag it into the OMIT TRAY to deemphasize it!`;
  }

  // src/scenes/DeskScene.ts
  var DEFAULT_SAVE = {
    highScore: 0,
    bestStreak: 0,
    editionsCompleted: 0
  };
  var BREAKING_DURATION = 25;
  var MAX_LIVES = 3;
  var COLOR_CYAN = 3729663;
  var COLOR_CYAN_HEX = "#38e8ff";
  var COLOR_AMBER = 16758861;
  var COLOR_AMBER_HEX = "#ffb84d";
  var COLOR_EMERALD = 2286987;
  var COLOR_EMERALD_HEX = "#22e58b";
  var COLOR_CRIMSON = 16731501;
  var COLOR_CRIMSON_HEX = "#ff4d6d";
  var COLOR_SLATE_DARK = 857894;
  var COLOR_SLATE_CARD = 1253944;
  var COLOR_SLATE_BORDER = 2769765;
  var DeskScene = class extends import_phaser2.default.Scene {
    // Game state
    screen = "title";
    score = 0;
    highScore = 0;
    lives = MAX_LIVES;
    streak = 0;
    bestStreak = 0;
    editionsCompleted = 0;
    storyIndex = 0;
    storiesPublished = 0;
    attempts = 0;
    currentVoice = "active";
    breakingTimeLeft = BREAKING_DURATION;
    isPaused = false;
    isLockedForTransition = false;
    autoAdvanceTimer;
    elapsedSec = 0;
    // Layout
    m;
    // Background & desk props
    bgImage;
    deskTintOverlay;
    coffeeMug;
    breakingBorderGfx;
    // Top HUD
    hudContainer;
    hudBg;
    hudEditionText;
    hudScoreText;
    hudStreakText;
    hudStrikesLabel;
    hudStrikeIcons = [];
    muteBtnContainer;
    muteBtnBg;
    muteBtnText;
    // Gameplay container
    playContainer;
    // Brief banner
    briefBg;
    deskTagBg;
    deskTagText;
    goalTagBg;
    goalTagText;
    briefBodyText;
    breakingBeacon;
    breakingLabel;
    breakingTimerText;
    breakingBarBg;
    breakingBarFill;
    // Spotlight & Fulcrum
    spotlightGfx;
    spotlightLamp;
    fulcrumGfx;
    fulcrumAngle = -2.2;
    targetFulcrumAngle = -2.2;
    spotlightTargetX = 0;
    spotlightCurrentX = 0;
    // Drop zones
    leftSlotGfx;
    leftSlotLabel;
    leftSlotZone;
    verbBoxGfx;
    verbTagText;
    verbMainText;
    rightSlotGfx;
    rightSlotLabel;
    rightSlotEmptyText;
    rightSlotZone;
    omitTrayGfx;
    omitTrayLabel;
    omitTraySubLabel;
    omitTrayZone;
    hintText;
    // Draggable tokens
    doerToken;
    doerTokenBg;
    doerTokenRole;
    doerTokenText;
    receiverToken;
    receiverTokenBg;
    receiverTokenRole;
    receiverTokenText;
    draggingToken = null;
    hoveredDrop = null;
    // Bottom Headline Proof & Stamp button
    proofBg;
    proofVoiceBadge;
    proofHeadlineText;
    stampBtnContainer;
    stampBtnBg;
    stampBtnIcon;
    stampBtnText;
    // Instant ink stamp & feedback
    inkStampContainer;
    inkStampGfx;
    inkStampText;
    inkStampSubText;
    animatedStamper;
    feedbackContainer;
    feedbackBg;
    feedbackTitle;
    feedbackBody;
    feedbackActionText;
    // Overlays (Title, Shift Complete, Game Over / Victory)
    overlayContainer;
    // Resize handler reference
    onResizeBound;
    constructor() {
      super({ key: "DeskScene" });
    }
    create() {
      this.screen = "title";
      this.score = 0;
      this.lives = MAX_LIVES;
      this.streak = 0;
      this.storyIndex = 0;
      this.storiesPublished = 0;
      this.attempts = 0;
      this.currentVoice = "active";
      this.breakingTimeLeft = BREAKING_DURATION;
      this.isPaused = false;
      this.isLockedForTransition = false;
      this.draggingToken = null;
      this.hoveredDrop = null;
      this.elapsedSec = 0;
      this.hudStrikeIcons = [];
      this.m = this.computeLayout(this.scale.width, this.scale.height);
      this.spotlightCurrentX = this.m.leftX;
      this.spotlightTargetX = this.m.leftX;
      this.createBackground();
      this.createHud();
      this.createPlayDesk();
      this.createOverlayContainer();
      this.bindInputs();
      this.loadSavedProgress();
      this.registerWindowHandle();
      this.showTitleOverlay();
      this.updateLayout();
      this.onResizeBound = (gameSize) => {
        this.m = this.computeLayout(gameSize.width, gameSize.height);
        this.updateLayout();
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        if (this.autoAdvanceTimer) {
          this.autoAdvanceTimer.remove(false);
          this.autoAdvanceTimer = void 0;
        }
      });
    }
    async loadSavedProgress() {
      try {
        const saved = await loadState("headline_voice_save", DEFAULT_SAVE);
        if (saved && typeof saved === "object") {
          this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
          this.bestStreak = Number.isFinite(saved.bestStreak) ? saved.bestStreak : 0;
          this.editionsCompleted = Number.isFinite(saved.editionsCompleted) ? saved.editionsCompleted : 0;
          if (this.screen === "title") {
            this.showTitleOverlay();
          }
        }
      } catch {
      }
    }
    persistProgress() {
      const nextHigh = Math.max(this.highScore, this.score);
      const nextBestStreak = Math.max(this.bestStreak, this.streak);
      this.highScore = nextHigh;
      this.bestStreak = nextBestStreak;
      void saveState("headline_voice_save", {
        highScore: this.highScore,
        bestStreak: this.bestStreak,
        editionsCompleted: this.editionsCompleted
      });
    }
    computeLayout(w, h) {
      const compact = h < 480 || w < 760;
      const cx = w / 2;
      const hudH = compact ? 38 : 50;
      const panelW = Math.min(w - (compact ? 24 : 72), 980);
      const briefH = compact ? 64 : 92;
      const briefY = hudH + (compact ? 6 : 12) + briefH / 2;
      const bottomH = compact ? 58 : 84;
      const bottomY = h - bottomH / 2 - (compact ? 8 : 14);
      const middleTop = briefY + briefH / 2 + (compact ? 6 : 12);
      const middleBottom = bottomY - bottomH / 2 - (compact ? 6 : 12);
      const middleH = Math.max(120, middleBottom - middleTop);
      const lampY = middleTop + Math.min(compact ? 14 : 24, middleH * 0.12);
      const slotH = compact ? Math.min(50, middleH * 0.34) : Math.min(74, middleH * 0.27);
      const omitH = compact ? Math.min(40, middleH * 0.28) : Math.min(58, middleH * 0.22);
      const trackY = middleTop + middleH * (compact ? 0.42 : 0.4);
      const omitY = Math.min(
        middleBottom - omitH / 2 - 2,
        trackY + slotH / 2 + omitH / 2 + (compact ? 18 : 38)
      );
      const slotW = Math.round(panelW * 0.34);
      const verbW = Math.round(panelW * 0.25);
      const leftX = cx - panelW * 0.33;
      const rightX = cx + panelW * 0.33;
      const stampBtnW = Math.max(compact ? 148 : 206, Math.round(panelW * 0.24));
      const gap = compact ? 10 : 16;
      const proofW = panelW - stampBtnW - gap;
      const proofX = cx - panelW / 2 + proofW / 2;
      const stampBtnX = cx + panelW / 2 - stampBtnW / 2;
      return {
        w,
        h,
        cx,
        compact,
        hudH,
        panelW,
        briefY,
        briefH,
        lampY,
        trackY,
        slotW,
        slotH,
        verbW,
        leftX,
        rightX,
        omitY,
        omitH,
        bottomY,
        bottomH,
        proofX,
        proofW,
        stampBtnX,
        stampBtnW
      };
    }
    createBackground() {
      this.bgImage = this.add.image(this.m.cx, this.m.h / 2, "newsroom_desk").setDepth(0);
      this.deskTintOverlay = this.add.rectangle(this.m.cx, this.m.h / 2, this.m.w, this.m.h, 462877, 0.32).setDepth(1);
      this.coffeeMug = this.add.image(44, this.m.h - 44, "coffee_mug").setDepth(2).setAlpha(0.72);
      this.breakingBorderGfx = this.add.graphics().setDepth(90);
    }
    createHud() {
      this.hudContainer = this.add.container(0, 0).setDepth(50);
      this.hudBg = this.add.rectangle(0, 0, this.m.w, this.m.hudH, 528671, 0.9).setOrigin(0, 0);
      this.hudContainer.add(this.hudBg);
      this.hudEditionText = this.add.text(24, 14, "EDITION 1 \u2022 STORY 1/6", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "16px",
        fontStyle: "bold",
        color: "#93c5fd"
      }).setOrigin(0, 0.5);
      this.hudScoreText = this.add.text(0, 14, "SCORE 0", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "16px",
        fontStyle: "bold",
        color: "#f8fafc"
      }).setOrigin(0.5, 0.5);
      this.hudStreakText = this.add.text(0, 14, "STREAK 0", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "15px",
        fontStyle: "bold",
        color: COLOR_CYAN_HEX
      }).setOrigin(0.5, 0.5);
      this.hudStrikesLabel = this.add.text(0, 14, "PRESS PASSES", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#94a3b8"
      }).setOrigin(1, 0.5);
      this.hudContainer.add([
        this.hudEditionText,
        this.hudScoreText,
        this.hudStreakText,
        this.hudStrikesLabel
      ]);
      for (let i = 0; i < MAX_LIVES; i++) {
        const diamond = this.add.polygon(0, 0, [0, -7, 7, 0, 0, 7, -7, 0], COLOR_EMERALD);
        this.hudStrikeIcons.push(diamond);
        this.hudContainer.add(diamond);
      }
      this.muteBtnContainer = this.add.container(0, 0);
      this.muteBtnBg = this.add.graphics();
      this.muteBtnText = this.add.text(0, 0, "SFX ON", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#e2e8f0"
      }).setOrigin(0.5);
      this.muteBtnContainer.add([this.muteBtnBg, this.muteBtnText]);
      this.muteBtnContainer.setSize(86, 36);
      this.muteBtnContainer.setInteractive({ useHandCursor: true });
      this.muteBtnContainer.on("pointerdown", () => {
        const muted = newsroomAudio.toggleMute();
        this.updateMuteVisual(muted);
        if (!muted) {
          newsroomAudio.play("click", { volume: 0.5 });
        }
      });
      this.hudContainer.add(this.muteBtnContainer);
      this.updateMuteVisual(newsroomAudio.isMuted());
    }
    updateMuteVisual(muted) {
      this.muteBtnBg.clear();
      this.muteBtnBg.fillStyle(muted ? 2824228 : 1386562, 0.95);
      this.muteBtnBg.lineStyle(1.5, muted ? COLOR_CRIMSON : COLOR_CYAN, 0.8);
      this.muteBtnBg.fillRoundedRect(-42, -16, 84, 32, 6);
      this.muteBtnBg.strokeRoundedRect(-42, -16, 84, 32, 6);
      this.muteBtnText.setText(muted ? "MUTED" : "SFX ON");
      this.muteBtnText.setColor(muted ? COLOR_CRIMSON_HEX : COLOR_CYAN_HEX);
    }
    createPlayDesk() {
      this.playContainer = this.add.container(0, 0).setDepth(10);
      this.spotlightGfx = this.add.graphics();
      this.playContainer.add(this.spotlightGfx);
      this.fulcrumGfx = this.add.graphics();
      this.playContainer.add(this.fulcrumGfx);
      this.briefBg = this.add.graphics();
      this.deskTagBg = this.add.graphics();
      this.deskTagText = this.add.text(0, 0, "CITY DESK", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#0b1320"
      }).setOrigin(0, 0.5);
      this.goalTagBg = this.add.graphics();
      this.goalTagText = this.add.text(0, 0, "EDITOR BRIEF: ACCOUNTABILITY", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: COLOR_AMBER_HEX
      }).setOrigin(0, 0.5);
      this.briefBodyText = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#f8fafc",
        wordWrap: { width: 800 }
      }).setOrigin(0, 0.5);
      this.breakingBeacon = this.add.image(0, 0, "teletype_icon").setVisible(false);
      this.breakingLabel = this.add.text(0, 0, "BREAKING \u2022 2X", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        fontStyle: "bold",
        color: COLOR_CRIMSON_HEX
      }).setOrigin(1, 0.5).setVisible(false);
      this.breakingTimerText = this.add.text(0, 0, "25.0s", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fde047"
      }).setOrigin(1, 0.5).setVisible(false);
      this.breakingBarBg = this.add.rectangle(0, 0, 100, 5, 2822684, 0.9).setOrigin(0, 0.5).setVisible(false);
      this.breakingBarFill = this.add.rectangle(0, 0, 100, 5, COLOR_CRIMSON, 1).setOrigin(0, 0.5).setVisible(false);
      this.playContainer.add([
        this.briefBg,
        this.deskTagBg,
        this.deskTagText,
        this.goalTagBg,
        this.goalTagText,
        this.briefBodyText,
        this.breakingBeacon,
        this.breakingLabel,
        this.breakingTimerText,
        this.breakingBarBg,
        this.breakingBarFill
      ]);
      this.spotlightLamp = this.add.image(this.m.leftX, this.m.lampY, "spotlight_lamp");
      this.playContainer.add(this.spotlightLamp);
      this.leftSlotGfx = this.add.graphics();
      this.leftSlotLabel = this.add.text(0, 0, "SUBJECT \u2022 IN SPOTLIGHT", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: COLOR_CYAN_HEX
      }).setOrigin(0.5, 1);
      this.verbBoxGfx = this.add.graphics();
      this.verbTagText = this.add.text(0, 0, "VERB ENGINE", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "10px",
        fontStyle: "bold",
        color: "#94a3b8"
      }).setOrigin(0.5, 0);
      this.verbMainText = this.add.text(0, 0, "signed", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "21px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5, 0.5);
      this.rightSlotGfx = this.add.graphics();
      this.rightSlotLabel = this.add.text(0, 0, "OBJECT / BY-PHRASE", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#94a3b8"
      }).setOrigin(0.5, 1);
      this.rightSlotEmptyText = this.add.text(0, 0, "\u2014 ACTOR OMITTED \u2014", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#64748b"
      }).setOrigin(0.5, 0.5).setVisible(false);
      this.omitTrayGfx = this.add.graphics();
      this.omitTrayLabel = this.add.text(0, 0, "OMIT ACTOR TRAY", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: COLOR_AMBER_HEX
      }).setOrigin(0.5, 0.5);
      this.omitTraySubLabel = this.add.text(0, 0, "Drop Doer here when unknown or deemphasized", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "12px",
        color: "#94a3b8"
      }).setOrigin(0.5, 0.5);
      const isTouch = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      this.hintText = this.add.text(
        0,
        0,
        isTouch ? "Drag DOER token or tap any slot to flip voice" : "Drag DOER token (or click any slot / keys 1-3) to swing spotlight",
        {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "13px",
          color: "#94a3b8"
        }
      ).setOrigin(0.5, 0.5);
      this.playContainer.add([
        this.leftSlotGfx,
        this.leftSlotLabel,
        this.verbBoxGfx,
        this.verbTagText,
        this.verbMainText,
        this.rightSlotGfx,
        this.rightSlotLabel,
        this.rightSlotEmptyText,
        this.omitTrayGfx,
        this.omitTrayLabel,
        this.omitTraySubLabel,
        this.hintText
      ]);
      this.leftSlotZone = this.add.zone(0, 0, 100, 60).setInteractive({ useHandCursor: true });
      this.rightSlotZone = this.add.zone(0, 0, 100, 60).setInteractive({ useHandCursor: true });
      this.omitTrayZone = this.add.zone(0, 0, 100, 50).setInteractive({ useHandCursor: true });
      this.leftSlotZone.on("pointerdown", () => {
        if (this.screen === "playing" && !this.isLockedForTransition && !this.draggingToken) {
          this.applyVoiceMode("active", true);
        }
      });
      this.rightSlotZone.on("pointerdown", () => {
        if (this.screen === "playing" && !this.isLockedForTransition && !this.draggingToken) {
          this.applyVoiceMode("passive_by", true);
        }
      });
      this.omitTrayZone.on("pointerdown", () => {
        if (this.screen === "playing" && !this.isLockedForTransition && !this.draggingToken) {
          this.applyVoiceMode("passive_omit", true);
        }
      });
      this.playContainer.add([this.leftSlotZone, this.rightSlotZone, this.omitTrayZone]);
      this.doerToken = this.createToken("doer", "DOER \u2022 ACTOR", COLOR_CYAN, COLOR_CYAN_HEX);
      this.receiverToken = this.createToken("receiver", "RECEIVER \u2022 RESULT", COLOR_AMBER, COLOR_AMBER_HEX);
      this.playContainer.add([this.receiverToken, this.doerToken]);
      this.proofBg = this.add.graphics();
      this.proofVoiceBadge = this.add.text(0, 0, "ACTIVE VOICE \u2022 ACTOR IN SPOTLIGHT", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: COLOR_CYAN_HEX
      }).setOrigin(0, 0.5);
      this.proofHeadlineText = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "21px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0, 0.5);
      this.playContainer.add([this.proofBg, this.proofVoiceBadge, this.proofHeadlineText]);
      this.stampBtnContainer = this.add.container(0, 0);
      this.stampBtnBg = this.add.graphics();
      this.stampBtnIcon = this.add.image(-58, 0, "stamp_handle");
      this.stampBtnText = this.add.text(14, 0, "STAMP &\nPRINT", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "17px",
        fontStyle: "bold",
        color: "#062016",
        align: "center"
      }).setOrigin(0.5);
      this.stampBtnContainer.add([this.stampBtnBg, this.stampBtnIcon, this.stampBtnText]);
      this.stampBtnContainer.setSize(200, 72);
      this.stampBtnContainer.setInteractive({ useHandCursor: true });
      this.stampBtnContainer.on("pointerdown", () => {
        if (this.screen === "playing" && !this.isLockedForTransition) {
          this.submitRevision();
        }
      });
      this.playContainer.add(this.stampBtnContainer);
      this.inkStampContainer = this.add.container(0, 0).setDepth(35).setVisible(false);
      this.inkStampGfx = this.add.graphics();
      this.inkStampText = this.add.text(0, -6, "APPROVED", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "24px",
        fontStyle: "bold",
        color: COLOR_EMERALD_HEX
      }).setOrigin(0.5);
      this.inkStampSubText = this.add.text(0, 16, "PRINT IT!", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "12px",
        fontStyle: "bold",
        color: COLOR_EMERALD_HEX
      }).setOrigin(0.5);
      this.inkStampContainer.add([this.inkStampGfx, this.inkStampText, this.inkStampSubText]);
      this.playContainer.add(this.inkStampContainer);
      this.animatedStamper = this.add.image(0, 0, "stamp_handle").setDepth(38).setVisible(false);
      this.playContainer.add(this.animatedStamper);
      this.feedbackContainer = this.add.container(0, 0).setDepth(36).setVisible(false);
      this.feedbackBg = this.add.graphics();
      this.feedbackTitle = this.add.text(0, 0, "", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        fontStyle: "bold",
        color: COLOR_EMERALD_HEX
      }).setOrigin(0, 0.5);
      this.feedbackBody = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#f8fafc",
        wordWrap: { width: 640 }
      }).setOrigin(0, 0.5);
      this.feedbackActionText = this.add.text(0, 0, "NEXT STORY ->", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        fontStyle: "bold",
        color: COLOR_EMERALD_HEX
      }).setOrigin(1, 0.5);
      this.feedbackContainer.add([
        this.feedbackBg,
        this.feedbackTitle,
        this.feedbackBody,
        this.feedbackActionText
      ]);
      this.feedbackContainer.setSize(800, 66);
      this.feedbackContainer.setInteractive({ useHandCursor: true });
      this.feedbackContainer.on("pointerdown", () => {
        if (this.isLockedForTransition && this.screen === "playing") {
          this.advanceToNextStory();
        } else {
          this.feedbackContainer.setVisible(false);
          this.hintText.setVisible(true);
        }
      });
      this.playContainer.add(this.feedbackContainer);
    }
    createToken(kind, roleLabel, accentColor, accentHex) {
      const container = this.add.container(0, 0);
      const bg = this.add.graphics();
      const role = this.add.text(0, -14, roleLabel, {
        fontFamily: '"Space Mono", monospace',
        fontSize: "10px",
        fontStyle: "bold",
        color: accentHex
      }).setOrigin(0.5, 0.5);
      const label = this.add.text(0, 8, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "19px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5, 0.5);
      container.add([bg, role, label]);
      container.setData("kind", kind);
      container.setData("accent", accentColor);
      container.setSize(220, 62);
      container.setInteractive({ draggable: true, useHandCursor: true });
      if (kind === "doer") {
        this.doerTokenBg = bg;
        this.doerTokenRole = role;
        this.doerTokenText = label;
      } else {
        this.receiverTokenBg = bg;
        this.receiverTokenRole = role;
        this.receiverTokenText = label;
      }
      return container;
    }
    createOverlayContainer() {
      this.overlayContainer = this.add.container(0, 0).setDepth(80);
    }
    bindInputs() {
      this.input.on("dragstart", (_pointer, obj) => {
        if (this.screen !== "playing" || this.isLockedForTransition) return;
        const kind = obj.getData("kind");
        if (!kind) return;
        this.draggingToken = kind;
        this.feedbackContainer.setVisible(false);
        this.inkStampContainer.setVisible(false);
        this.playContainer.bringToTop(obj);
        this.tweens.killTweensOf(obj);
        obj.setScale(1.06);
        newsroomAudio.play("pickup", { volume: 0.65 });
      });
      this.input.on(
        "drag",
        (_pointer, obj, dragX, dragY) => {
          if (!this.draggingToken) return;
          obj.x = dragX;
          obj.y = dragY;
          const drop = this.detectDropVoice(this.draggingToken, dragX, dragY);
          if (drop !== this.hoveredDrop) {
            this.hoveredDrop = drop;
            this.drawSlotsAndTrays();
          }
          this.spotlightTargetX = import_phaser2.default.Math.Clamp(dragX, this.m.leftX - 40, this.m.rightX + 40);
        }
      );
      this.input.on("dragend", (_pointer, obj) => {
        if (!this.draggingToken) return;
        const kind = this.draggingToken;
        const drop = this.detectDropVoice(kind, obj.x, obj.y);
        this.draggingToken = null;
        this.hoveredDrop = null;
        obj.setScale(1);
        if (drop) {
          this.applyVoiceMode(drop, true);
        } else {
          this.snapTokensToVoice(this.currentVoice, true);
          this.spotlightTargetX = this.m.leftX;
          this.drawSlotsAndTrays();
        }
      });
      this.input.keyboard?.on("keydown-ONE", () => {
        if (this.screen === "playing" && !this.isLockedForTransition) this.applyVoiceMode("active", true);
      });
      this.input.keyboard?.on("keydown-TWO", () => {
        if (this.screen === "playing" && !this.isLockedForTransition) this.applyVoiceMode("passive_by", true);
      });
      this.input.keyboard?.on("keydown-THREE", () => {
        if (this.screen === "playing" && !this.isLockedForTransition) this.applyVoiceMode("passive_omit", true);
      });
      this.input.keyboard?.on("keydown-ENTER", () => this.handlePrimaryKey());
      this.input.keyboard?.on("keydown-SPACE", () => this.handlePrimaryKey());
      this.input.keyboard?.on("keydown-M", () => {
        const muted = newsroomAudio.toggleMute();
        this.updateMuteVisual(muted);
      });
    }
    handlePrimaryKey() {
      if (this.screen === "title") {
        this.startNewGame();
      } else if (this.screen === "playing") {
        if (this.isLockedForTransition) {
          this.advanceToNextStory();
        } else {
          this.submitRevision();
        }
      } else if (this.screen === "shift_complete") {
        this.continueNextShift();
      } else if (this.screen === "gameover" || this.screen === "victory") {
        this.startNewGame();
      }
    }
    detectDropVoice(kind, x, y) {
      const { leftX, rightX, trackY, omitY, slotW, slotH, omitH, cx } = this.m;
      if (kind === "doer") {
        const inOmit = Math.abs(x - rightX) <= slotW * 0.65 && Math.abs(y - omitY) <= omitH * 0.95;
        if (inOmit || y > trackY + slotH * 0.6) {
          return "passive_omit";
        }
        return x < cx ? "active" : "passive_by";
      } else {
        if (x < cx) {
          return this.currentVoice === "passive_omit" ? "passive_omit" : "passive_by";
        }
        return "active";
      }
    }
    startNewGame() {
      newsroomAudio.unlockAndStartBgm();
      newsroomAudio.play("click", { volume: 0.6 });
      this.overlayContainer.removeAll(true);
      this.overlayContainer.setVisible(false);
      this.screen = "playing";
      this.score = 0;
      this.lives = MAX_LIVES;
      this.streak = 0;
      this.storyIndex = 0;
      this.storiesPublished = 0;
      this.attempts = 0;
      this.isLockedForTransition = false;
      this.playContainer.setVisible(true);
      this.hudContainer.setVisible(true);
      this.loadStory(0);
      this.updateHud();
      this.updateLayout();
    }
    loadStory(index) {
      if (this.autoAdvanceTimer) {
        this.autoAdvanceTimer.remove(false);
        this.autoAdvanceTimer = void 0;
      }
      this.storyIndex = index;
      const story = this.getCurrentStory();
      this.currentVoice = story.startVoice;
      this.isLockedForTransition = false;
      this.breakingTimeLeft = BREAKING_DURATION;
      this.inkStampContainer.setVisible(false);
      this.animatedStamper.setVisible(false);
      this.feedbackContainer.setVisible(false);
      this.deskTagText.setText(story.desk);
      this.goalTagText.setText(`BRIEF: ${story.briefTitle}`);
      this.briefBodyText.setText(story.briefText);
      this.doerTokenText.setText(story.doer);
      this.receiverTokenText.setText(story.receiver);
      const showBreaking = story.isBreaking;
      this.breakingBeacon.setVisible(showBreaking);
      this.breakingLabel.setVisible(showBreaking);
      this.breakingTimerText.setVisible(showBreaking);
      this.breakingBarBg.setVisible(showBreaking);
      this.breakingBarFill.setVisible(showBreaking);
      if (showBreaking) {
        newsroomAudio.play("teletype", { volume: 0.72 });
      }
      this.applyVoiceMode(story.startVoice, false);
      this.updateHud();
      this.drawBriefBanner();
    }
    getCurrentStory() {
      return STORIES[Math.min(this.storyIndex, STORIES.length - 1)];
    }
    applyVoiceMode(mode, animate) {
      const changed = mode !== this.currentVoice;
      this.currentVoice = mode;
      const story = this.getCurrentStory();
      if (changed && !this.isLockedForTransition) {
        this.feedbackContainer.setVisible(false);
        this.inkStampContainer.setVisible(false);
      }
      this.targetFulcrumAngle = mode === "active" ? -2.4 : 2.4;
      this.spotlightTargetX = this.m.leftX;
      const verb = getVerbForMode(story, mode);
      this.verbMainText.setText(verb);
      this.verbMainText.setColor(mode === "active" ? COLOR_CYAN_HEX : COLOR_AMBER_HEX);
      if (animate) {
        newsroomAudio.play("snap", { volume: 0.65 });
        if (changed) {
          newsroomAudio.play("spotlight", { volume: 0.45 });
          this.tweens.add({
            targets: this.verbMainText,
            scaleX: 1.18,
            scaleY: 1.18,
            duration: 110,
            yoyo: true,
            ease: "Quad.easeOut"
          });
        }
      }
      const headline = composeHeadline(story, mode);
      this.proofHeadlineText.setText(headline);
      this.proofVoiceBadge.setText(getVoiceLabel(mode));
      this.proofVoiceBadge.setColor(mode === "active" ? COLOR_CYAN_HEX : COLOR_AMBER_HEX);
      this.rightSlotEmptyText.setVisible(mode === "passive_omit");
      this.leftSlotLabel.setText(
        mode === "active" ? "SUBJECT \u2022 SPOTLIGHT ON DOER" : "SUBJECT \u2022 SPOTLIGHT ON RESULT"
      );
      this.leftSlotLabel.setColor(mode === "active" ? COLOR_CYAN_HEX : COLOR_AMBER_HEX);
      this.snapTokensToVoice(mode, animate);
      this.drawSlotsAndTrays();
      this.drawTokens();
      this.drawProofAndStampBtn();
    }
    snapTokensToVoice(mode, animate) {
      const { leftX, rightX, trackY, omitY } = this.m;
      let doerX = leftX;
      let doerY = trackY;
      let recX = rightX;
      let recY = trackY;
      if (mode === "passive_by") {
        recX = leftX;
        recY = trackY;
        doerX = rightX;
        doerY = trackY;
      } else if (mode === "passive_omit") {
        recX = leftX;
        recY = trackY;
        doerX = rightX;
        doerY = omitY;
      }
      const doerAlpha = mode === "passive_omit" ? 0.72 : 1;
      if (animate) {
        this.tweens.killTweensOf([this.doerToken, this.receiverToken]);
        this.tweens.add({
          targets: this.doerToken,
          x: doerX,
          y: doerY,
          alpha: doerAlpha,
          duration: 190,
          ease: "Back.easeOut"
        });
        this.tweens.add({
          targets: this.receiverToken,
          x: recX,
          y: recY,
          alpha: 1,
          duration: 190,
          ease: "Back.easeOut"
        });
      } else {
        this.doerToken.setPosition(doerX, doerY).setAlpha(doerAlpha);
        this.receiverToken.setPosition(recX, recY).setAlpha(1);
      }
    }
    submitRevision() {
      if (this.screen !== "playing" || this.isLockedForTransition) return;
      newsroomAudio.unlockAndStartBgm();
      const story = this.getCurrentStory();
      this.attempts += 1;
      const isCorrect = this.currentVoice === story.targetVoice;
      newsroomAudio.play("stamp", { volume: 0.85 });
      this.playStamperSlam(isCorrect);
      if (isCorrect) {
        this.isLockedForTransition = true;
        this.storiesPublished += 1;
        this.streak += 1;
        const basePts = 100;
        const streakBonus = Math.min(this.streak - 1, 5) * 20;
        const mult = story.isBreaking ? 2 : 1;
        const earned = (basePts + streakBonus) * mult;
        this.score += earned;
        this.persistProgress();
        this.updateHud();
        newsroomAudio.play("approved", { volume: 0.72 });
        this.showInkStamp(true, `+${earned} PTS`);
        this.spawnInkParticles(this.m.proofX + this.m.proofW * 0.25, this.m.bottomY, COLOR_EMERALD);
        this.showFeedbackBanner(
          true,
          `APPROVED \u2022 +${earned} PTS${story.isBreaking ? " (2X BREAKING!)" : ""}`,
          story.successNote
        );
        this.autoAdvanceTimer = this.time.delayedCall(1850, () => {
          if (this.screen === "playing" && this.isLockedForTransition) {
            this.advanceToNextStory();
          }
        });
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.updateHud();
        newsroomAudio.play("error", { volume: 0.72 });
        this.cameras.main.shake(150, 5e-3);
        this.showInkStamp(false, "CHECK BRIEF");
        this.spawnInkParticles(this.m.proofX + this.m.proofW * 0.25, this.m.bottomY, COLOR_CRIMSON);
        if (this.lives <= 0) {
          this.isLockedForTransition = true;
          this.persistProgress();
          this.showFeedbackBanner(
            false,
            "OUT OF PRESS PASSES",
            getRevisionFeedback(story, this.currentVoice)
          );
          this.autoAdvanceTimer = this.time.delayedCall(1600, () => {
            this.showEndOverlay("gameover");
          });
        } else {
          this.showFeedbackBanner(
            false,
            `REVISE COPY \u2022 ${this.lives} PASS${this.lives === 1 ? "" : "ES"} LEFT`,
            getRevisionFeedback(story, this.currentVoice)
          );
        }
      }
    }
    playStamperSlam(isCorrect) {
      const targetX = this.m.proofX + this.m.proofW * 0.28;
      const targetY = this.m.bottomY - 4;
      this.animatedStamper.setPosition(targetX + 30, targetY - 70).setScale(this.m.compact ? 0.32 : 0.42).setAlpha(1).setVisible(true);
      this.tweens.killTweensOf(this.animatedStamper);
      this.tweens.add({
        targets: this.animatedStamper,
        x: targetX,
        y: targetY,
        scaleX: this.m.compact ? 0.24 : 0.34,
        scaleY: this.m.compact ? 0.24 : 0.34,
        duration: 110,
        ease: "Cubic.easeIn",
        onComplete: () => {
          if (isCorrect) {
            this.cameras.main.shake(90, 3e-3);
          }
          this.tweens.add({
            targets: this.animatedStamper,
            y: targetY - 54,
            alpha: 0,
            duration: 240,
            delay: 90,
            ease: "Quad.easeOut",
            onComplete: () => {
              this.animatedStamper.setVisible(false);
            }
          });
        }
      });
    }
    showInkStamp(approved, subLabel) {
      const stampX = this.m.proofX + this.m.proofW * 0.28;
      const stampY = this.m.bottomY;
      const color = approved ? COLOR_EMERALD : COLOR_CRIMSON;
      const hex = approved ? COLOR_EMERALD_HEX : COLOR_CRIMSON_HEX;
      this.inkStampGfx.clear();
      this.inkStampGfx.fillStyle(397340, 0.88);
      this.inkStampGfx.lineStyle(3.5, color, 1);
      this.inkStampGfx.fillRoundedRect(-96, -30, 192, 60, 8);
      this.inkStampGfx.strokeRoundedRect(-96, -30, 192, 60, 8);
      this.inkStampGfx.lineStyle(1.2, color, 0.6);
      this.inkStampGfx.strokeRoundedRect(-90, -24, 180, 48, 5);
      this.inkStampText.setText(approved ? "APPROVED" : "REVISE COPY").setColor(hex);
      this.inkStampSubText.setText(subLabel).setColor(hex);
      this.inkStampContainer.setPosition(stampX, stampY).setAngle(approved ? -7 : 5).setScale(1.45).setAlpha(0.1).setVisible(true);
      this.tweens.killTweensOf(this.inkStampContainer);
      this.tweens.add({
        targets: this.inkStampContainer,
        scaleX: this.m.compact ? 0.78 : 0.96,
        scaleY: this.m.compact ? 0.78 : 0.96,
        alpha: 1,
        duration: 130,
        ease: "Back.easeOut"
      });
    }
    spawnInkParticles(x, y, color) {
      for (let i = 0; i < 14; i++) {
        const angle = Math.PI * 2 * i / 14 + import_phaser2.default.Math.FloatBetween(-0.2, 0.2);
        const dist = import_phaser2.default.Math.FloatBetween(34, 88);
        const r = import_phaser2.default.Math.FloatBetween(2.5, 5.5);
        const dot = this.add.circle(x, y, r, color, 0.95).setDepth(42);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.2,
          duration: import_phaser2.default.Math.Between(280, 460),
          ease: "Quad.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    showFeedbackBanner(isSuccess, title, body) {
      const { cx, omitY, panelW, compact } = this.m;
      const bw = panelW;
      const bh = compact ? 54 : 68;
      const accent = isSuccess ? COLOR_EMERALD : COLOR_CRIMSON;
      const hex = isSuccess ? COLOR_EMERALD_HEX : COLOR_CRIMSON_HEX;
      this.feedbackBg.clear();
      this.feedbackBg.fillStyle(isSuccess ? 466969 : 2493462, 1);
      this.feedbackBg.lineStyle(2.5, accent, 1);
      this.feedbackBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);
      this.feedbackBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 10);
      this.feedbackTitle.setText(title).setColor(hex).setFontSize(compact ? 11 : 13).setPosition(-bw / 2 + 18, -bh / 2 + (compact ? 15 : 19));
      this.feedbackBody.setText(body).setFontSize(compact ? 12 : 15).setWordWrapWidth(bw - 140).setPosition(-bw / 2 + 18, bh / 2 - (compact ? 16 : 21));
      this.feedbackActionText.setText(isSuccess ? "NEXT ->" : "GOT IT").setColor(hex).setFontSize(compact ? 11 : 12).setPosition(bw / 2 - 18, 0);
      this.syncContainerSize(this.feedbackContainer, bw, bh);
      this.feedbackContainer.setPosition(cx, omitY);
      this.feedbackContainer.setVisible(true);
      this.hintText.setVisible(false);
    }
    syncContainerSize(container, w, h) {
      container.setSize(w, h);
      if (container.input && container.input.hitArea instanceof import_phaser2.default.Geom.Rectangle) {
        container.input.hitArea.setTo(0, 0, w, h);
      }
    }
    advanceToNextStory() {
      if (this.autoAdvanceTimer) {
        this.autoAdvanceTimer.remove(false);
        this.autoAdvanceTimer = void 0;
      }
      const currentStory = this.getCurrentStory();
      const nextIndex = this.storyIndex + 1;
      if (nextIndex >= STORIES.length) {
        this.editionsCompleted += 1;
        this.persistProgress();
        this.showEndOverlay("victory");
        return;
      }
      const nextStory = STORIES[nextIndex];
      if (nextStory.shift !== currentStory.shift) {
        this.storyIndex = nextIndex;
        this.editionsCompleted = Math.max(this.editionsCompleted, currentStory.shift);
        this.persistProgress();
        this.showShiftCompleteOverlay(currentStory.shift);
        return;
      }
      this.loadStory(nextIndex);
    }
    continueNextShift() {
      newsroomAudio.play("click", { volume: 0.6 });
      this.overlayContainer.removeAll(true);
      this.overlayContainer.setVisible(false);
      this.screen = "playing";
      this.lives = Math.min(MAX_LIVES, this.lives + 1);
      this.loadStory(this.storyIndex);
    }
    // ==================== OVERLAYS ====================
    showTitleOverlay() {
      this.screen = "title";
      this.playContainer.setVisible(false);
      this.hudContainer.setVisible(false);
      this.breakingBorderGfx.clear();
      this.overlayContainer.removeAll(true);
      this.overlayContainer.setVisible(true);
      const { cx, h, w, compact } = this.m;
      const cardW = Math.min(w - 32, compact ? 560 : 680);
      const cardH = Math.min(h - 32, compact ? 310 : 440);
      const ambientGfx = this.add.graphics();
      ambientGfx.fillStyle(COLOR_CYAN, 0.08);
      ambientGfx.fillTriangle(cx - cardW * 0.45, 0, cx - cardW * 0.72, h, cx - cardW * 0.05, h);
      ambientGfx.fillStyle(COLOR_AMBER, 0.07);
      ambientGfx.fillTriangle(cx + cardW * 0.45, 0, cx + cardW * 0.05, h, cx + cardW * 0.72, h);
      this.overlayContainer.add(ambientGfx);
      const panel = this.add.graphics();
      panel.fillStyle(726310, 0.94);
      panel.lineStyle(2, COLOR_CYAN, 0.75);
      panel.fillRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 16);
      panel.strokeRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 16);
      this.overlayContainer.add(panel);
      const kicker = this.add.text(cx, h / 2 - cardH / 2 + (compact ? 26 : 38), "NEWSROOM REWRITE DESK \u2022 GRADES 7\u20138", {
        fontFamily: '"Space Mono", monospace',
        fontSize: compact ? "11px" : "13px",
        fontStyle: "bold",
        color: COLOR_AMBER_HEX
      }).setOrigin(0.5);
      const title = this.add.text(cx, h / 2 - cardH / 2 + (compact ? 64 : 92), "HEADLINE VOICE\nSPOTLIGHT", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: compact ? "30px" : "46px",
        fontStyle: "bold",
        color: "#ffffff",
        align: "center",
        lineSpacing: -4
      }).setOrigin(0.5);
      const lampLeft = this.add.image(cx - cardW * 0.4, h / 2 - cardH / 2 + (compact ? 62 : 90), "spotlight_lamp").setScale(compact ? 0.22 : 0.3);
      const beaconRight = this.add.image(cx + cardW * 0.4, h / 2 - cardH / 2 + (compact ? 62 : 90), "teletype_icon").setScale(compact ? 0.2 : 0.28);
      const subtitle = this.add.text(
        cx,
        h / 2 + (compact ? 6 : 10),
        "Swing the spotlight between Active Voice (Actor First) and Passive Voice (Result First) to match each Editor's Brief.",
        {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: compact ? "14px" : "17px",
          color: "#cbd5e1",
          align: "center",
          wordWrap: { width: cardW - 60 }
        }
      ).setOrigin(0.5);
      const howTo = this.add.text(
        cx,
        h / 2 + (compact ? 50 : 66),
        "Drag the DOER token before the verb, after the verb, or into OMIT \u2014 then STAMP & PRINT!",
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: compact ? "11px" : "12px",
          color: COLOR_CYAN_HEX,
          align: "center",
          wordWrap: { width: cardW - 56 }
        }
      ).setOrigin(0.5);
      const btnY = h / 2 + cardH / 2 - (compact ? 44 : 62);
      const btnW = compact ? 220 : 260;
      const btnH = compact ? 46 : 54;
      const startBtn = this.add.container(cx, btnY);
      const btnBg = this.add.graphics();
      btnBg.fillStyle(COLOR_EMERALD, 1);
      btnBg.fillRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 10);
      btnBg.lineStyle(2, 16777215, 0.4);
      btnBg.strokeRoundedRect(-btnW / 2, -btnH / 2, btnW, btnH, 10);
      const btnTxt = this.add.text(0, 0, "START SHIFT", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: compact ? "18px" : "22px",
        fontStyle: "bold",
        color: "#062016"
      }).setOrigin(0.5);
      startBtn.add([btnBg, btnTxt]);
      startBtn.setSize(btnW, btnH);
      startBtn.setInteractive({ useHandCursor: true });
      startBtn.on("pointerdown", () => this.startNewGame());
      this.overlayContainer.add([kicker, title, lampLeft, beaconRight, subtitle, howTo, startBtn]);
      if (this.highScore > 0) {
        const hs = this.add.text(
          cx,
          h / 2 + cardH / 2 - (compact ? 12 : 18),
          `BEST SCORE: ${this.highScore}  \u2022  BEST STREAK: ${this.bestStreak}`,
          {
            fontFamily: '"Space Mono", monospace',
            fontSize: "11px",
            color: "#94a3b8"
          }
        ).setOrigin(0.5);
        this.overlayContainer.add(hs);
      }
    }
    showShiftCompleteOverlay(completedShift) {
      this.screen = "shift_complete";
      this.breakingBorderGfx.clear();
      this.overlayContainer.removeAll(true);
      this.overlayContainer.setVisible(true);
      const { cx, h, w, compact } = this.m;
      const cardW = Math.min(w - 32, 540);
      const cardH = Math.min(h - 32, compact ? 270 : 340);
      const scrim = this.add.rectangle(cx, h / 2, w, h, 330516, 0.72);
      const panel = this.add.graphics();
      panel.fillStyle(792617, 0.97);
      panel.lineStyle(2.5, COLOR_EMERALD, 0.9);
      panel.fillRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);
      panel.strokeRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);
      const shiftMeta = SHIFTS[completedShift - 1];
      const nextMeta = SHIFTS[Math.min(completedShift, SHIFTS.length - 1)];
      const badge = this.add.text(cx, h / 2 - cardH / 2 + 34, "EDITION SENT TO PRESS!", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        fontStyle: "bold",
        color: COLOR_EMERALD_HEX
      }).setOrigin(0.5);
      const heading = this.add.text(cx, h / 2 - cardH / 2 + 72, shiftMeta.name, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: compact ? "22px" : "28px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5);
      const accuracy = this.attempts > 0 ? Math.round(this.storiesPublished / this.attempts * 100) : 100;
      const stats = this.add.text(
        cx,
        h / 2 - 4,
        `SCORE: ${this.score}   \u2022   ACCURACY: ${accuracy}%
NEXT UP: ${nextMeta.name}
+1 PRESS PASS RESTORED`,
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: compact ? "12px" : "14px",
          color: "#cbd5e1",
          align: "center",
          lineSpacing: 8
        }
      ).setOrigin(0.5);
      const btnY = h / 2 + cardH / 2 - 46;
      const btn = this.add.container(cx, btnY);
      const btnBg = this.add.graphics();
      btnBg.fillStyle(COLOR_CYAN, 1);
      btnBg.fillRoundedRect(-125, -24, 250, 48, 10);
      const btnTxt = this.add.text(0, 0, "NEXT EDITION ->", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#061524"
      }).setOrigin(0.5);
      btn.add([btnBg, btnTxt]);
      btn.setSize(250, 48);
      btn.setInteractive({ useHandCursor: true });
      btn.on("pointerdown", () => this.continueNextShift());
      this.overlayContainer.add([scrim, panel, badge, heading, stats, btn]);
    }
    showEndOverlay(mode) {
      this.screen = mode;
      this.breakingBorderGfx.clear();
      this.overlayContainer.removeAll(true);
      this.overlayContainer.setVisible(true);
      const { cx, h, w, compact } = this.m;
      const cardW = Math.min(w - 32, 560);
      const cardH = Math.min(h - 32, compact ? 280 : 360);
      const isWin = mode === "victory";
      const accent = isWin ? COLOR_EMERALD : COLOR_CRIMSON;
      const accentHex = isWin ? COLOR_EMERALD_HEX : COLOR_CRIMSON_HEX;
      const scrim = this.add.rectangle(cx, h / 2, w, h, 330516, 0.78);
      const panel = this.add.graphics();
      panel.fillStyle(792617, 0.97);
      panel.lineStyle(2.5, accent, 0.9);
      panel.fillRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);
      panel.strokeRoundedRect(cx - cardW / 2, h / 2 - cardH / 2, cardW, cardH, 14);
      const kicker = this.add.text(
        cx,
        h / 2 - cardH / 2 + 34,
        isWin ? "ALL 3 EDITIONS PUBLISHED!" : "PRESS HALTED \u2022 SHIFT OVER",
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: "13px",
          fontStyle: "bold",
          color: accentHex
        }
      ).setOrigin(0.5);
      const heading = this.add.text(
        cx,
        h / 2 - cardH / 2 + 76,
        isWin ? "FRONT PAGE MASTER!" : "DEADLINE MISSED",
        {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: compact ? "26px" : "34px",
          fontStyle: "bold",
          color: "#ffffff"
        }
      ).setOrigin(0.5);
      const accuracy = this.attempts > 0 ? Math.round(this.storiesPublished / this.attempts * 100) : 0;
      const summary = this.add.text(
        cx,
        h / 2 - 4,
        `FINAL SCORE: ${this.score}   (BEST: ${this.highScore})
STORIES PRINTED: ${this.storiesPublished}/${STORIES.length}   \u2022   ACCURACY: ${accuracy}%
BEST STREAK: ${this.bestStreak}`,
        {
          fontFamily: '"Space Mono", monospace',
          fontSize: compact ? "12px" : "14px",
          color: "#cbd5e1",
          align: "center",
          lineSpacing: 8
        }
      ).setOrigin(0.5);
      const btnY = h / 2 + cardH / 2 - 48;
      const btn = this.add.container(cx, btnY);
      const btnBg = this.add.graphics();
      btnBg.fillStyle(COLOR_EMERALD, 1);
      btnBg.fillRoundedRect(-125, -24, 250, 48, 10);
      const btnTxt = this.add.text(0, 0, "PLAY AGAIN", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#062016"
      }).setOrigin(0.5);
      btn.add([btnBg, btnTxt]);
      btn.setSize(250, 48);
      btn.setInteractive({ useHandCursor: true });
      btn.on("pointerdown", () => this.startNewGame());
      this.overlayContainer.add([scrim, panel, kicker, heading, summary, btn]);
    }
    // ==================== DRAWING & RESPONSIVE LAYOUT ====================
    updateLayout() {
      const {
        w,
        h,
        cx,
        compact,
        hudH,
        panelW,
        briefY,
        briefH,
        lampY,
        trackY,
        slotW,
        slotH,
        verbW,
        leftX,
        rightX,
        omitY,
        omitH,
        bottomY,
        bottomH,
        proofX,
        proofW,
        stampBtnX,
        stampBtnW
      } = this.m;
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      const bgScale = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(cx, h / 2).setScale(bgScale);
      this.deskTintOverlay.setPosition(cx, h / 2).setSize(w, h);
      const showMug = w >= 1060 && h >= 580;
      this.coffeeMug.setVisible(showMug);
      if (showMug) {
        this.coffeeMug.setPosition(48, h - 54).setScale(0.32);
      }
      this.hudBg.setSize(w, hudH);
      const hudMidY = hudH / 2;
      this.hudEditionText.setPosition(compact ? 58 : 22, hudMidY).setFontSize(compact ? 12 : 15);
      this.hudScoreText.setPosition(cx - (compact ? 64 : 110), hudMidY).setFontSize(compact ? 13 : 16);
      this.hudStreakText.setPosition(cx + (compact ? 42 : 45), hudMidY).setFontSize(compact ? 12 : 15);
      const muteX = w - 54;
      this.muteBtnContainer.setPosition(muteX, hudMidY);
      const strikesRightX = muteX - 58;
      for (let i = 0; i < this.hudStrikeIcons.length; i++) {
        this.hudStrikeIcons[i].setPosition(strikesRightX - (MAX_LIVES - 1 - i) * 20, hudMidY);
      }
      this.hudStrikesLabel.setPosition(strikesRightX - MAX_LIVES * 20 - 4, hudMidY).setVisible(!compact);
      const briefLeft = cx - panelW / 2;
      const briefTop = briefY - briefH / 2;
      this.deskTagText.setPosition(briefLeft + 22, briefTop + (compact ? 17 : 22)).setFontSize(compact ? 10 : 12);
      this.goalTagText.setPosition(briefLeft + (compact ? 130 : 154), briefTop + (compact ? 17 : 22)).setFontSize(compact ? 11 : 13);
      this.briefBodyText.setPosition(briefLeft + 18, briefY + (compact ? 10 : 14)).setFontSize(compact ? 13 : 18).setWordWrapWidth(panelW - 36);
      const briefRight = cx + panelW / 2;
      this.breakingTimerText.setPosition(briefRight - 16, briefTop + (compact ? 17 : 22)).setFontSize(compact ? 12 : 14);
      this.breakingLabel.setPosition(briefRight - (compact ? 72 : 84), briefTop + (compact ? 17 : 22)).setFontSize(compact ? 10 : 12);
      this.breakingBeacon.setPosition(briefRight - (compact ? 174 : 204), briefTop + (compact ? 17 : 22)).setScale(compact ? 0.1 : 0.14);
      this.breakingBarBg.setPosition(briefLeft + 8, briefY + briefH / 2 - 4).setSize(panelW - 16, 4);
      this.breakingBarFill.setPosition(briefLeft + 8, briefY + briefH / 2 - 4);
      this.spotlightLamp.setPosition(leftX, lampY).setScale(compact ? 0.2 : 0.3);
      this.leftSlotLabel.setPosition(leftX, trackY - slotH / 2 - (compact ? 4 : 7)).setFontSize(compact ? 10 : 11);
      this.leftSlotZone.setPosition(leftX, trackY).setSize(slotW, slotH);
      this.verbTagText.setPosition(cx, trackY - slotH / 2 + (compact ? 5 : 8)).setFontSize(compact ? 9 : 10);
      this.verbMainText.setPosition(cx, trackY + (compact ? 5 : 7)).setFontSize(compact ? 16 : 21);
      this.rightSlotLabel.setPosition(rightX, trackY - slotH / 2 - (compact ? 4 : 7)).setFontSize(compact ? 10 : 11);
      this.rightSlotEmptyText.setPosition(rightX, trackY).setFontSize(compact ? 10 : 12);
      this.rightSlotZone.setPosition(rightX, trackY).setSize(slotW, slotH);
      this.omitTrayLabel.setPosition(rightX, omitY - (compact ? 7 : 10)).setFontSize(compact ? 10 : 11);
      this.omitTraySubLabel.setPosition(rightX, omitY + (compact ? 8 : 11)).setFontSize(compact ? 10 : 12).setVisible(this.currentVoice !== "passive_omit");
      this.omitTrayZone.setPosition(rightX, omitY).setSize(slotW, omitH);
      this.hintText.setPosition(leftX, omitY).setFontSize(compact ? 11 : 13).setWordWrapWidth(slotW + 40);
      const tokW = slotW - 12;
      const tokH = slotH - 10;
      this.syncContainerSize(this.doerToken, tokW, tokH);
      this.syncContainerSize(this.receiverToken, tokW, tokH);
      this.doerTokenRole.setPosition(0, -tokH * 0.24).setFontSize(compact ? 9 : 10);
      this.doerTokenText.setPosition(0, tokH * 0.14).setFontSize(compact ? 14 : 18);
      this.receiverTokenRole.setPosition(0, -tokH * 0.24).setFontSize(compact ? 9 : 10);
      this.receiverTokenText.setPosition(0, tokH * 0.14).setFontSize(compact ? 14 : 18);
      this.proofVoiceBadge.setPosition(proofX - proofW / 2 + 16, bottomY - bottomH * 0.24).setFontSize(compact ? 9 : 11);
      this.proofHeadlineText.setPosition(proofX - proofW / 2 + 16, bottomY + bottomH * 0.14).setFontSize(compact ? 14 : 20).setWordWrapWidth(proofW - 32);
      this.stampBtnContainer.setPosition(stampBtnX, bottomY);
      this.syncContainerSize(this.stampBtnContainer, stampBtnW, bottomH);
      this.stampBtnIcon.setPosition(-stampBtnW * 0.31, 0).setScale(compact ? 0.18 : 0.25);
      this.stampBtnText.setPosition(stampBtnW * 0.12, 0).setFontSize(compact ? 13 : 17);
      this.drawBriefBanner();
      this.drawSlotsAndTrays();
      this.drawTokens();
      this.drawProofAndStampBtn();
      if (!this.draggingToken) {
        this.snapTokensToVoice(this.currentVoice, false);
      }
      if (this.screen === "title") {
        this.showTitleOverlay();
      } else if (this.screen === "shift_complete") {
        const completed = Math.max(1, this.getCurrentStory().shift - 1);
        this.showShiftCompleteOverlay(completed);
      } else if (this.screen === "gameover" || this.screen === "victory") {
        this.showEndOverlay(this.screen);
      }
    }
    updateHud() {
      const story = this.getCurrentStory();
      const storyInShift = this.storyIndex % 6 + 1;
      this.hudEditionText.setText(`EDITION ${story.shift} \u2022 STORY ${storyInShift}/6`);
      this.hudScoreText.setText(`SCORE ${this.score}`);
      this.hudStreakText.setText(`STREAK x${this.streak}`);
      this.hudStreakText.setColor(this.streak >= 3 ? COLOR_AMBER_HEX : COLOR_CYAN_HEX);
      for (let i = 0; i < this.hudStrikeIcons.length; i++) {
        const active = i < this.lives;
        this.hudStrikeIcons[i].setFillStyle(active ? COLOR_EMERALD : 3359061, active ? 1 : 0.55);
      }
    }
    drawBriefBanner() {
      const { cx, panelW, briefY, briefH, compact } = this.m;
      const story = this.getCurrentStory();
      const left = cx - panelW / 2;
      const top = briefY - briefH / 2;
      const accent = story.isBreaking ? COLOR_CRIMSON : COLOR_CYAN;
      this.briefBg.clear();
      this.briefBg.fillStyle(COLOR_SLATE_CARD, 0.94);
      this.briefBg.lineStyle(2, accent, story.isBreaking ? 0.95 : 0.65);
      this.briefBg.fillRoundedRect(left, top, panelW, briefH, 10);
      this.briefBg.strokeRoundedRect(left, top, panelW, briefH, 10);
      this.briefBg.fillStyle(accent, 1);
      this.briefBg.fillRoundedRect(left, top, 6, briefH, { tl: 10, bl: 10, tr: 0, br: 0 });
      const tagW = compact ? 98 : 120;
      const tagH = compact ? 18 : 22;
      this.deskTagBg.clear();
      this.deskTagBg.fillStyle(story.isBreaking ? COLOR_CRIMSON : COLOR_CYAN, 0.95);
      this.deskTagBg.fillRoundedRect(left + 16, top + (compact ? 8 : 11), tagW, tagH, 4);
    }
    drawSlotsAndTrays() {
      const { cx, leftX, rightX, trackY, omitY, slotW, slotH, verbW, omitH } = this.m;
      const isActive = this.currentVoice === "active";
      const leftAccent = isActive ? COLOR_CYAN : COLOR_AMBER;
      const leftHover = this.hoveredDrop === "active";
      this.leftSlotGfx.clear();
      this.leftSlotGfx.fillStyle(726568, 0.9);
      this.leftSlotGfx.lineStyle(leftHover ? 3 : 2, leftAccent, leftHover ? 1 : 0.85);
      this.leftSlotGfx.fillRoundedRect(leftX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);
      this.leftSlotGfx.strokeRoundedRect(leftX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);
      this.verbBoxGfx.clear();
      this.verbBoxGfx.fillStyle(1056822, 0.96);
      this.verbBoxGfx.lineStyle(2, isActive ? COLOR_CYAN : COLOR_AMBER, 0.75);
      this.verbBoxGfx.fillRoundedRect(cx - verbW / 2, trackY - slotH / 2, verbW, slotH, 10);
      this.verbBoxGfx.strokeRoundedRect(cx - verbW / 2, trackY - slotH / 2, verbW, slotH, 10);
      const rightHover = this.hoveredDrop === "passive_by";
      this.rightSlotGfx.clear();
      this.rightSlotGfx.fillStyle(726568, 0.84);
      this.rightSlotGfx.lineStyle(rightHover ? 3 : 1.5, rightHover ? COLOR_AMBER : COLOR_SLATE_BORDER, 0.9);
      this.rightSlotGfx.fillRoundedRect(rightX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);
      this.rightSlotGfx.strokeRoundedRect(rightX - slotW / 2, trackY - slotH / 2, slotW, slotH, 10);
      const omitHover = this.hoveredDrop === "passive_omit";
      const omitActive = this.currentVoice === "passive_omit";
      this.omitTrayGfx.clear();
      this.omitTrayGfx.fillStyle(omitActive ? 2497808 : 791842, 0.88);
      this.omitTrayGfx.lineStyle(
        omitHover || omitActive ? 2.5 : 1.5,
        omitHover || omitActive ? COLOR_AMBER : 4674921,
        omitHover || omitActive ? 0.95 : 0.7
      );
      this.omitTrayGfx.fillRoundedRect(rightX - slotW / 2, omitY - omitH / 2, slotW, omitH, 10);
      this.omitTrayGfx.strokeRoundedRect(rightX - slotW / 2, omitY - omitH / 2, slotW, omitH, 10);
      this.omitTraySubLabel.setVisible(!omitActive);
      this.omitTrayLabel.setVisible(!omitActive);
    }
    drawTokens() {
      const tokW = this.m.slotW - 12;
      const tokH = this.m.slotH - 10;
      this.doerTokenBg.clear();
      this.doerTokenBg.fillStyle(993088, 0.98);
      this.doerTokenBg.lineStyle(2.5, COLOR_CYAN, 1);
      this.doerTokenBg.fillRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
      this.doerTokenBg.strokeRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
      this.doerTokenBg.fillStyle(COLOR_CYAN, 0.6);
      for (let dy = -10; dy <= 10; dy += 10) {
        this.doerTokenBg.fillCircle(-tokW / 2 + 11, dy, 2);
      }
      this.receiverTokenBg.clear();
      this.receiverTokenBg.fillStyle(2629138, 0.98);
      this.receiverTokenBg.lineStyle(2.5, COLOR_AMBER, 1);
      this.receiverTokenBg.fillRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
      this.receiverTokenBg.strokeRoundedRect(-tokW / 2, -tokH / 2, tokW, tokH, 8);
      this.receiverTokenBg.fillStyle(COLOR_AMBER, 0.6);
      for (let dy = -10; dy <= 10; dy += 10) {
        this.receiverTokenBg.fillCircle(-tokW / 2 + 11, dy, 2);
      }
    }
    drawProofAndStampBtn() {
      const { proofX, proofW, bottomY, bottomH, stampBtnW } = this.m;
      const isActive = this.currentVoice === "active";
      const accent = isActive ? COLOR_CYAN : COLOR_AMBER;
      this.proofBg.clear();
      this.proofBg.fillStyle(COLOR_SLATE_DARK, 0.95);
      this.proofBg.lineStyle(2, accent, 0.85);
      this.proofBg.fillRoundedRect(proofX - proofW / 2, bottomY - bottomH / 2, proofW, bottomH, 10);
      this.proofBg.strokeRoundedRect(proofX - proofW / 2, bottomY - bottomH / 2, proofW, bottomH, 10);
      this.stampBtnBg.clear();
      this.stampBtnBg.fillStyle(COLOR_EMERALD, 1);
      this.stampBtnBg.lineStyle(2, 16777215, 0.45);
      this.stampBtnBg.fillRoundedRect(-stampBtnW / 2, -bottomH / 2, stampBtnW, bottomH, 10);
      this.stampBtnBg.strokeRoundedRect(-stampBtnW / 2, -bottomH / 2, stampBtnW, bottomH, 10);
    }
    drawDynamicSpotlightAndFulcrum() {
      if (this.screen !== "playing") return;
      const { cx, lampY, leftX, rightX, trackY, slotW, slotH, compact } = this.m;
      const isActive = this.currentVoice === "active";
      const beamColor = isActive ? COLOR_CYAN : COLOR_AMBER;
      this.spotlightCurrentX = import_phaser2.default.Math.Linear(this.spotlightCurrentX, this.spotlightTargetX, 0.16);
      const dx = this.spotlightCurrentX - leftX;
      const lampRot = import_phaser2.default.Math.Clamp(-dx * 14e-4, -0.42, 0.42);
      this.spotlightLamp.setRotation(lampRot);
      const pulse = 0.92 + Math.sin(this.elapsedSec * 3.4) * 0.08;
      const originX = leftX;
      const originY = lampY + (compact ? 14 : 22);
      const beamBottomY = trackY + slotH * 0.62;
      const spread = slotW * 0.68;
      this.spotlightGfx.clear();
      this.spotlightGfx.fillStyle(beamColor, 0.12 * pulse);
      this.spotlightGfx.fillTriangle(
        originX,
        originY,
        this.spotlightCurrentX - spread * 1.15,
        beamBottomY,
        this.spotlightCurrentX + spread * 1.15,
        beamBottomY
      );
      this.spotlightGfx.fillStyle(beamColor, 0.16 * pulse);
      this.spotlightGfx.fillTriangle(
        originX,
        originY,
        this.spotlightCurrentX - spread * 0.72,
        beamBottomY,
        this.spotlightCurrentX + spread * 0.72,
        beamBottomY
      );
      this.spotlightGfx.fillStyle(beamColor, 0.15 * pulse);
      this.spotlightGfx.fillEllipse(this.spotlightCurrentX, trackY + 6, slotW * 1.24, slotH * 1.38);
      this.fulcrumAngle = import_phaser2.default.Math.Linear(this.fulcrumAngle, this.targetFulcrumAngle, 0.14);
      const rad = import_phaser2.default.Math.DegToRad(this.fulcrumAngle);
      const beamY = trackY + slotH / 2 + (compact ? 10 : 16);
      const halfLen = (rightX - leftX) * 0.52;
      const x1 = cx - Math.cos(rad) * halfLen;
      const y1 = beamY - Math.sin(rad) * halfLen;
      const x2 = cx + Math.cos(rad) * halfLen;
      const y2 = beamY + Math.sin(rad) * halfLen;
      this.fulcrumGfx.clear();
      this.fulcrumGfx.fillStyle(beamColor, 0.85);
      this.fulcrumGfx.fillTriangle(cx, beamY + 2, cx - 14, beamY + 22, cx + 14, beamY + 22);
      this.fulcrumGfx.lineStyle(5, 3359061, 0.95);
      this.fulcrumGfx.lineBetween(x1, y1, x2, y2);
      this.fulcrumGfx.lineStyle(2, beamColor, 0.9);
      this.fulcrumGfx.lineBetween(x1, y1, x2, y2);
      this.fulcrumGfx.fillStyle(beamColor, 1);
      this.fulcrumGfx.fillCircle(x1, y1, 5);
      this.fulcrumGfx.fillCircle(x2, y2, 5);
    }
    drawBreakingBorder() {
      this.breakingBorderGfx.clear();
      if (this.screen !== "playing") return;
      const story = this.getCurrentStory();
      if (!story.isBreaking) return;
      const flash = 0.45 + 0.55 * Math.abs(Math.sin(this.elapsedSec * 5.2));
      const color = Math.sin(this.elapsedSec * 5.2) > 0 ? COLOR_CRIMSON : COLOR_AMBER;
      this.breakingBorderGfx.lineStyle(6, color, flash * 0.85);
      this.breakingBorderGfx.strokeRect(3, 3, this.m.w - 6, this.m.h - 6);
      this.breakingBeacon.setRotation(Math.sin(this.elapsedSec * 6) * 0.16);
      const ratio = import_phaser2.default.Math.Clamp(this.breakingTimeLeft / BREAKING_DURATION, 0, 1);
      this.breakingBarFill.setSize((this.m.panelW - 16) * ratio, 4);
      this.breakingTimerText.setText(`${Math.max(0, this.breakingTimeLeft).toFixed(1)}s`);
    }
    // ==================== UPDATE & SIMULATION ====================
    update(_time, delta) {
      if (this.isPaused) return;
      const dt = Math.min(delta / 1e3, 0.1);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsedSec += dt;
      if (this.screen === "playing" && !this.isLockedForTransition) {
        const story = this.getCurrentStory();
        if (story.isBreaking) {
          this.breakingTimeLeft -= dt;
          if (this.breakingTimeLeft <= 0) {
            this.handleBreakingTimeout();
          }
        }
      }
      this.drawDynamicSpotlightAndFulcrum();
      this.drawBreakingBorder();
    }
    handleBreakingTimeout() {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.updateHud();
      newsroomAudio.play("error", { volume: 0.72 });
      this.cameras.main.shake(160, 6e-3);
      if (this.lives <= 0) {
        this.isLockedForTransition = true;
        this.persistProgress();
        this.showEndOverlay("gameover");
      } else {
        this.breakingTimeLeft = BREAKING_DURATION;
        this.showFeedbackBanner(
          false,
          "BREAKING DEADLINE MISSED! -1 PASS",
          "Timer reset! Swing the spotlight to match the brief and hit STAMP & PRINT."
        );
      }
    }
    // ==================== WINDOW.GAME DEBUG / PLAYTEST HANDLE ====================
    registerWindowHandle() {
      const getSnapshot = () => {
        const story = this.getCurrentStory();
        return {
          screen: this.screen,
          score: this.score,
          highScore: this.highScore,
          lives: this.lives,
          maxLives: MAX_LIVES,
          streak: this.streak,
          bestStreak: this.bestStreak,
          shift: story.shift,
          storyIndex: this.storyIndex,
          totalStories: STORIES.length,
          storiesPublished: this.storiesPublished,
          attempts: this.attempts,
          currentVoice: this.currentVoice,
          targetVoice: story.targetVoice,
          isBreaking: story.isBreaking,
          breakingTimeLeft: Number(this.breakingTimeLeft.toFixed(2)),
          muted: newsroomAudio.isMuted(),
          player: {
            x: Math.round(this.doerToken?.x ?? 0),
            y: Math.round(this.doerToken?.y ?? 0),
            voice: this.currentVoice
          }
        };
      };
      window.game = {
        get state() {
          return getSnapshot();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
        },
        pause: () => {
          this.isPaused = true;
        },
        resume: () => {
          this.isPaused = false;
        },
        startGame: () => {
          this.startNewGame();
        },
        setVoice: (mode) => {
          if (this.screen === "playing" && !this.isLockedForTransition) {
            this.applyVoiceMode(mode, false);
          }
        },
        submitStamp: () => {
          if (this.screen === "playing" && !this.isLockedForTransition) {
            this.submitRevision();
          }
        }
      };
    }
  };

  // src/main.ts
  var config = {
    type: import_phaser3.default.AUTO,
    parent: "game-root",
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: "#0b1320",
    scale: {
      mode: import_phaser3.default.Scale.RESIZE,
      autoCenter: import_phaser3.default.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: "LINEAR_MIPMAP_LINEAR",
      powerPreference: "high-performance"
    },
    scene: [BootScene, DeskScene]
  };
  var game = new import_phaser3.default.Game(config);
  game.canvas?.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
  });
  var main_default = game;
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWlKbTR0Wi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9vdFNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9EZXNrU2NlbmUudHMiLCAiLi4vc3JjL2RhdGEvc3Rvcmllcy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBCb290U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Cb290U2NlbmUnO1xuaW1wb3J0IHsgRGVza1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRGVza1NjZW5lJztcblxuY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgYmFja2dyb3VuZENvbG9yOiAnIzBiMTMyMCcsXG4gIHNjYWxlOiB7XG4gICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICB9LFxuICByZW5kZXI6IHtcbiAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICB9LFxuICBzY2VuZTogW0Jvb3RTY2VuZSwgRGVza1NjZW5lXSxcbn07XG5cbmNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG5nYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gIGUucHJldmVudERlZmF1bHQoKTtcbn0pO1xuXG5leHBvcnQgZGVmYXVsdCBnYW1lO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IG5ld3Nyb29tQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBCb290U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0Jvb3RTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25ld3Nyb29tX2Rlc2snLCAnYXNzZXRzL2JhY2tncm91bmRzL25ld3Nyb29tX2Rlc2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzcG90bGlnaHRfbGFtcCcsICdhc3NldHMvc3ByaXRlcy9zcG90bGlnaHRfbGFtcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YW1wX2hhbmRsZScsICdhc3NldHMvc3ByaXRlcy9zdGFtcF9oYW5kbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0ZWxldHlwZV9pY29uJywgJ2Fzc2V0cy9zcHJpdGVzL3RlbGV0eXBlX2ljb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb2ZmZWVfbXVnJywgJ2Fzc2V0cy9zcHJpdGVzL2NvZmZlZV9tdWcucG5nJyk7XG5cbiAgICAvLyBTdGFydCBwcmVsb2FkaW5nIGF1ZGlvIGluIHBhcmFsbGVsXG4gICAgdm9pZCBuZXdzcm9vbUF1ZGlvLnByZWxvYWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnREZXNrID0gKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NlbmUuaXNBY3RpdmUoJ0Jvb3RTY2VuZScpKSB7XG4gICAgICAgIHRoaXMuc2NlbmUuc3RhcnQoJ0Rlc2tTY2VuZScpO1xuICAgICAgfVxuICAgIH07XG5cbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIFByb21pc2UucmFjZShbXG4gICAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LFxuICAgICAgICBuZXcgUHJvbWlzZTx2b2lkPigocmVzb2x2ZSkgPT4gd2luZG93LnNldFRpbWVvdXQocmVzb2x2ZSwgMTIwMCkpLFxuICAgICAgXSkudGhlbihzdGFydERlc2spO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGFydERlc2soKTtcbiAgICB9XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3BpY2t1cCdcbiAgfCAnc25hcCdcbiAgfCAnc3BvdGxpZ2h0J1xuICB8ICdzdGFtcCdcbiAgfCAnYXBwcm92ZWQnXG4gIHwgJ2Vycm9yJ1xuICB8ICd0ZWxldHlwZSdcbiAgfCAnY2xpY2snO1xuXG5jbGFzcyBOZXdzcm9vbUF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnaGVhZGxpbmVfdm9pY2Vfc3BvdGxpZ2h0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL25ld3Nyb29tX2JnbS5tcDMnLFxuICAgICAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9waWNrdXAud2F2JyxcbiAgICAgIHNuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXAud2F2JyxcbiAgICAgIHNwb3RsaWdodDogJ2Fzc2V0cy9hdWRpby9zZnhfc3BvdGxpZ2h0LndhdicsXG4gICAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgICAgIGFwcHJvdmVkOiAnYXNzZXRzL2F1ZGlvL3NmeF9hcHByb3ZlZC53YXYnLFxuICAgICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gICAgICB0ZWxldHlwZTogJ2Fzc2V0cy9hdWRpby9zZnhfdGVsZXR5cGUud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA1MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBuZXdzcm9vbUF1ZGlvID0gbmV3IE5ld3Nyb29tQXVkaW8oKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgbmV3c3Jvb21BdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIFNISUZUUyxcbiAgU1RPUklFUyxcbiAgY29tcG9zZUhlYWRsaW5lLFxuICBnZXRSZXZpc2lvbkZlZWRiYWNrLFxuICBnZXRTaG9ydFZvaWNlTGFiZWwsXG4gIGdldFZlcmJGb3JNb2RlLFxuICBnZXRWb2ljZUxhYmVsLFxufSBmcm9tICcuLi9kYXRhL3N0b3JpZXMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCwgU2F2ZURhdGEsIFNjcmVlblN0YXRlLCBTdG9yeUJyaWVmLCBWb2ljZU1vZGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbiAgZWRpdGlvbnNDb21wbGV0ZWQ6IDAsXG59O1xuXG5jb25zdCBCUkVBS0lOR19EVVJBVElPTiA9IDI1O1xuY29uc3QgTUFYX0xJVkVTID0gMztcblxuY29uc3QgQ09MT1JfQ1lBTiA9IDB4MzhlOGZmO1xuY29uc3QgQ09MT1JfQ1lBTl9IRVggPSAnIzM4ZThmZic7XG5jb25zdCBDT0xPUl9BTUJFUiA9IDB4ZmZiODRkO1xuY29uc3QgQ09MT1JfQU1CRVJfSEVYID0gJyNmZmI4NGQnO1xuY29uc3QgQ09MT1JfRU1FUkFMRCA9IDB4MjJlNThiO1xuY29uc3QgQ09MT1JfRU1FUkFMRF9IRVggPSAnIzIyZTU4Yic7XG5jb25zdCBDT0xPUl9DUklNU09OID0gMHhmZjRkNmQ7XG5jb25zdCBDT0xPUl9DUklNU09OX0hFWCA9ICcjZmY0ZDZkJztcbmNvbnN0IENPTE9SX1NMQVRFX0RBUksgPSAweDBkMTcyNjtcbmNvbnN0IENPTE9SX1NMQVRFX0NBUkQgPSAweDEzMjIzODtcbmNvbnN0IENPTE9SX1NMQVRFX0JPUkRFUiA9IDB4MmE0MzY1O1xuXG5pbnRlcmZhY2UgTGF5b3V0TWV0cmljcyB7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBjeDogbnVtYmVyO1xuICBjb21wYWN0OiBib29sZWFuO1xuICBodWRIOiBudW1iZXI7XG4gIHBhbmVsVzogbnVtYmVyO1xuICBicmllZlk6IG51bWJlcjtcbiAgYnJpZWZIOiBudW1iZXI7XG4gIGxhbXBZOiBudW1iZXI7XG4gIHRyYWNrWTogbnVtYmVyO1xuICBzbG90VzogbnVtYmVyO1xuICBzbG90SDogbnVtYmVyO1xuICB2ZXJiVzogbnVtYmVyO1xuICBsZWZ0WDogbnVtYmVyO1xuICByaWdodFg6IG51bWJlcjtcbiAgb21pdFk6IG51bWJlcjtcbiAgb21pdEg6IG51bWJlcjtcbiAgYm90dG9tWTogbnVtYmVyO1xuICBib3R0b21IOiBudW1iZXI7XG4gIHByb29mWDogbnVtYmVyO1xuICBwcm9vZlc6IG51bWJlcjtcbiAgc3RhbXBCdG5YOiBudW1iZXI7XG4gIHN0YW1wQnRuVzogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoU2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gTUFYX0xJVkVTO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgZWRpdGlvbnNDb21wbGV0ZWQgPSAwO1xuICBwcml2YXRlIHN0b3J5SW5kZXggPSAwO1xuICBwcml2YXRlIHN0b3JpZXNQdWJsaXNoZWQgPSAwO1xuICBwcml2YXRlIGF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBjdXJyZW50Vm9pY2U6IFZvaWNlTW9kZSA9ICdhY3RpdmUnO1xuICBwcml2YXRlIGJyZWFraW5nVGltZUxlZnQgPSBCUkVBS0lOR19EVVJBVElPTjtcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGlzTG9ja2VkRm9yVHJhbnNpdGlvbiA9IGZhbHNlO1xuICBwcml2YXRlIGF1dG9BZHZhbmNlVGltZXI/OiBQaGFzZXIuVGltZS5UaW1lckV2ZW50O1xuICBwcml2YXRlIGVsYXBzZWRTZWMgPSAwO1xuXG4gIC8vIExheW91dFxuICBwcml2YXRlIG0hOiBMYXlvdXRNZXRyaWNzO1xuXG4gIC8vIEJhY2tncm91bmQgJiBkZXNrIHByb3BzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBkZXNrVGludE92ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGNvZmZlZU11ZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBicmVha2luZ0JvcmRlckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBUb3AgSFVEXG4gIHByaXZhdGUgaHVkQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBodWRCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgaHVkRWRpdGlvblRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTY29yZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRTdHJlYWtUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU3RyaWtlc0xhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU3RyaWtlSWNvbnM6IFBoYXNlci5HYW1lT2JqZWN0cy5Qb2x5Z29uW10gPSBbXTtcbiAgcHJpdmF0ZSBtdXRlQnRuQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBtdXRlQnRuQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbXV0ZUJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBHYW1lcGxheSBjb250YWluZXJcbiAgcHJpdmF0ZSBwbGF5Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcblxuICAvLyBCcmllZiBiYW5uZXJcbiAgcHJpdmF0ZSBicmllZkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGRlc2tUYWdCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkZXNrVGFnVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGdvYWxUYWdCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBnb2FsVGFnVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGJyaWVmQm9keVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBicmVha2luZ0JlYWNvbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBicmVha2luZ0xhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgYnJlYWtpbmdUaW1lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBicmVha2luZ0JhckJnITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBicmVha2luZ0JhckZpbGwhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuXG4gIC8vIFNwb3RsaWdodCAmIEZ1bGNydW1cbiAgcHJpdmF0ZSBzcG90bGlnaHRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3BvdGxpZ2h0TGFtcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBmdWxjcnVtR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ1bGNydW1BbmdsZSA9IC0yLjI7XG4gIHByaXZhdGUgdGFyZ2V0RnVsY3J1bUFuZ2xlID0gLTIuMjtcbiAgcHJpdmF0ZSBzcG90bGlnaHRUYXJnZXRYID0gMDtcbiAgcHJpdmF0ZSBzcG90bGlnaHRDdXJyZW50WCA9IDA7XG5cbiAgLy8gRHJvcCB6b25lc1xuICBwcml2YXRlIGxlZnRTbG90R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxlZnRTbG90TGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsZWZ0U2xvdFpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcblxuICBwcml2YXRlIHZlcmJCb3hHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdmVyYlRhZ1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB2ZXJiTWFpblRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHJpZ2h0U2xvdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByaWdodFNsb3RMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJpZ2h0U2xvdEVtcHR5VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJpZ2h0U2xvdFpvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcblxuICBwcml2YXRlIG9taXRUcmF5R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG9taXRUcmF5TGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBvbWl0VHJheVN1YkxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgb21pdFRyYXlab25lITogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG5cbiAgcHJpdmF0ZSBoaW50VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIERyYWdnYWJsZSB0b2tlbnNcbiAgcHJpdmF0ZSBkb2VyVG9rZW4hOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGRvZXJUb2tlbkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGRvZXJUb2tlblJvbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBkb2VyVG9rZW5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSByZWNlaXZlclRva2VuITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSByZWNlaXZlclRva2VuQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmVjZWl2ZXJUb2tlblJvbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByZWNlaXZlclRva2VuVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgZHJhZ2dpbmdUb2tlbjogJ2RvZXInIHwgJ3JlY2VpdmVyJyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhvdmVyZWREcm9wOiBWb2ljZU1vZGUgfCBudWxsID0gbnVsbDtcblxuICAvLyBCb3R0b20gSGVhZGxpbmUgUHJvb2YgJiBTdGFtcCBidXR0b25cbiAgcHJpdmF0ZSBwcm9vZkJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHByb29mVm9pY2VCYWRnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHByb29mSGVhZGxpbmVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBzdGFtcEJ0bkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgc3RhbXBCdG5CZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdGFtcEJ0bkljb24hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3RhbXBCdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gSW5zdGFudCBpbmsgc3RhbXAgJiBmZWVkYmFja1xuICBwcml2YXRlIGlua1N0YW1wQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBpbmtTdGFtcEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBpbmtTdGFtcFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBpbmtTdGFtcFN1YlRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBhbmltYXRlZFN0YW1wZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja0NvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgZmVlZGJhY2tCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmZWVkYmFja1RpdGxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZmVlZGJhY2tCb2R5ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZmVlZGJhY2tBY3Rpb25UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gT3ZlcmxheXMgKFRpdGxlLCBTaGlmdCBDb21wbGV0ZSwgR2FtZSBPdmVyIC8gVmljdG9yeSlcbiAgcHJpdmF0ZSBvdmVybGF5Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcblxuICAvLyBSZXNpemUgaGFuZGxlciByZWZlcmVuY2VcbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRGVza1NjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBmbGFncyBjbGVhbmx5IG9uIHNjZW5lIHN0YXJ0L3Jlc3RhcnRcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IE1BWF9MSVZFUztcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zdG9yeUluZGV4ID0gMDtcbiAgICB0aGlzLnN0b3JpZXNQdWJsaXNoZWQgPSAwO1xuICAgIHRoaXMuYXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuY3VycmVudFZvaWNlID0gJ2FjdGl2ZSc7XG4gICAgdGhpcy5icmVha2luZ1RpbWVMZWZ0ID0gQlJFQUtJTkdfRFVSQVRJT047XG4gICAgdGhpcy5pc1BhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnZ2luZ1Rva2VuID0gbnVsbDtcbiAgICB0aGlzLmhvdmVyZWREcm9wID0gbnVsbDtcbiAgICB0aGlzLmVsYXBzZWRTZWMgPSAwO1xuICAgIHRoaXMuaHVkU3RyaWtlSWNvbnMgPSBbXTtcblxuICAgIHRoaXMubSA9IHRoaXMuY29tcHV0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zcG90bGlnaHRDdXJyZW50WCA9IHRoaXMubS5sZWZ0WDtcbiAgICB0aGlzLnNwb3RsaWdodFRhcmdldFggPSB0aGlzLm0ubGVmdFg7XG5cbiAgICB0aGlzLmNyZWF0ZUJhY2tncm91bmQoKTtcbiAgICB0aGlzLmNyZWF0ZUh1ZCgpO1xuICAgIHRoaXMuY3JlYXRlUGxheURlc2soKTtcbiAgICB0aGlzLmNyZWF0ZU92ZXJsYXlDb250YWluZXIoKTtcbiAgICB0aGlzLmJpbmRJbnB1dHMoKTtcbiAgICB0aGlzLmxvYWRTYXZlZFByb2dyZXNzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgLy8gU2hvdyBsaXZlIGFuaW1hdGVkIHRpdGxlIG92ZXJsYXkgb3ZlciB0aGUgZGVza1xuICAgIHRoaXMuc2hvd1RpdGxlT3ZlcmxheSgpO1xuICAgIHRoaXMudXBkYXRlTGF5b3V0KCk7XG5cbiAgICAvLyBMaXN0ZW4gdG8gUGhhc2VyIHJlc2l6ZSBjbGVhbmx5XG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLm0gPSB0aGlzLmNvbXB1dGVMYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgICB0aGlzLnVwZGF0ZUxheW91dCgpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMub25SZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmF1dG9BZHZhbmNlVGltZXIpIHtcbiAgICAgICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyLnJlbW92ZShmYWxzZSk7XG4gICAgICAgIHRoaXMuYXV0b0FkdmFuY2VUaW1lciA9IHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgbG9hZFNhdmVkUHJvZ3Jlc3MoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPignaGVhZGxpbmVfdm9pY2Vfc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAoc2F2ZWQgJiYgdHlwZW9mIHNhdmVkID09PSAnb2JqZWN0Jykge1xuICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlZC5oaWdoU2NvcmUpID8gc2F2ZWQuaGlnaFNjb3JlIDogMDtcbiAgICAgICAgdGhpcy5iZXN0U3RyZWFrID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkLmJlc3RTdHJlYWspID8gc2F2ZWQuYmVzdFN0cmVhayA6IDA7XG4gICAgICAgIHRoaXMuZWRpdGlvbnNDb21wbGV0ZWQgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuZWRpdGlvbnNDb21wbGV0ZWQpID8gc2F2ZWQuZWRpdGlvbnNDb21wbGV0ZWQgOiAwO1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICB0aGlzLnNob3dUaXRsZU92ZXJsYXkoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbGJhY2sgdG8gZGVmYXVsdHMgc2lsZW50bHlcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RQcm9ncmVzcygpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0SGlnaCA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICBjb25zdCBuZXh0QmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgIHRoaXMuaGlnaFNjb3JlID0gbmV4dEhpZ2g7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gbmV4dEJlc3RTdHJlYWs7XG4gICAgdm9pZCBzYXZlU3RhdGU8U2F2ZURhdGE+KCdoZWFkbGluZV92b2ljZV9zYXZlJywge1xuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIGVkaXRpb25zQ29tcGxldGVkOiB0aGlzLmVkaXRpb25zQ29tcGxldGVkLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlTGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogTGF5b3V0TWV0cmljcyB7XG4gICAgY29uc3QgY29tcGFjdCA9IGggPCA0ODAgfHwgdyA8IDc2MDtcbiAgICBjb25zdCBjeCA9IHcgLyAyO1xuICAgIGNvbnN0IGh1ZEggPSBjb21wYWN0ID8gMzggOiA1MDtcbiAgICBjb25zdCBwYW5lbFcgPSBNYXRoLm1pbih3IC0gKGNvbXBhY3QgPyAyNCA6IDcyKSwgOTgwKTtcblxuICAgIGNvbnN0IGJyaWVmSCA9IGNvbXBhY3QgPyA2NCA6IDkyO1xuICAgIGNvbnN0IGJyaWVmWSA9IGh1ZEggKyAoY29tcGFjdCA/IDYgOiAxMikgKyBicmllZkggLyAyO1xuXG4gICAgY29uc3QgYm90dG9tSCA9IGNvbXBhY3QgPyA1OCA6IDg0O1xuICAgIGNvbnN0IGJvdHRvbVkgPSBoIC0gYm90dG9tSCAvIDIgLSAoY29tcGFjdCA/IDggOiAxNCk7XG5cbiAgICBjb25zdCBtaWRkbGVUb3AgPSBicmllZlkgKyBicmllZkggLyAyICsgKGNvbXBhY3QgPyA2IDogMTIpO1xuICAgIGNvbnN0IG1pZGRsZUJvdHRvbSA9IGJvdHRvbVkgLSBib3R0b21IIC8gMiAtIChjb21wYWN0ID8gNiA6IDEyKTtcbiAgICBjb25zdCBtaWRkbGVIID0gTWF0aC5tYXgoMTIwLCBtaWRkbGVCb3R0b20gLSBtaWRkbGVUb3ApO1xuXG4gICAgY29uc3QgbGFtcFkgPSBtaWRkbGVUb3AgKyBNYXRoLm1pbihjb21wYWN0ID8gMTQgOiAyNCwgbWlkZGxlSCAqIDAuMTIpO1xuICAgIGNvbnN0IHNsb3RIID0gY29tcGFjdCA/IE1hdGgubWluKDUwLCBtaWRkbGVIICogMC4zNCkgOiBNYXRoLm1pbig3NCwgbWlkZGxlSCAqIDAuMjcpO1xuICAgIGNvbnN0IG9taXRIID0gY29tcGFjdCA/IE1hdGgubWluKDQwLCBtaWRkbGVIICogMC4yOCkgOiBNYXRoLm1pbig1OCwgbWlkZGxlSCAqIDAuMjIpO1xuXG4gICAgY29uc3QgdHJhY2tZID0gbWlkZGxlVG9wICsgbWlkZGxlSCAqIChjb21wYWN0ID8gMC40MiA6IDAuNDApO1xuICAgIGNvbnN0IG9taXRZID0gTWF0aC5taW4oXG4gICAgICBtaWRkbGVCb3R0b20gLSBvbWl0SCAvIDIgLSAyLFxuICAgICAgdHJhY2tZICsgc2xvdEggLyAyICsgb21pdEggLyAyICsgKGNvbXBhY3QgPyAxOCA6IDM4KSxcbiAgICApO1xuXG4gICAgY29uc3Qgc2xvdFcgPSBNYXRoLnJvdW5kKHBhbmVsVyAqIDAuMzQpO1xuICAgIGNvbnN0IHZlcmJXID0gTWF0aC5yb3VuZChwYW5lbFcgKiAwLjI1KTtcbiAgICBjb25zdCBsZWZ0WCA9IGN4IC0gcGFuZWxXICogMC4zMztcbiAgICBjb25zdCByaWdodFggPSBjeCArIHBhbmVsVyAqIDAuMzM7XG5cbiAgICBjb25zdCBzdGFtcEJ0blcgPSBNYXRoLm1heChjb21wYWN0ID8gMTQ4IDogMjA2LCBNYXRoLnJvdW5kKHBhbmVsVyAqIDAuMjQpKTtcbiAgICBjb25zdCBnYXAgPSBjb21wYWN0ID8gMTAgOiAxNjtcbiAgICBjb25zdCBwcm9vZlcgPSBwYW5lbFcgLSBzdGFtcEJ0blcgLSBnYXA7XG4gICAgY29uc3QgcHJvb2ZYID0gY3ggLSBwYW5lbFcgLyAyICsgcHJvb2ZXIC8gMjtcbiAgICBjb25zdCBzdGFtcEJ0blggPSBjeCArIHBhbmVsVyAvIDIgLSBzdGFtcEJ0blcgLyAyO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHcsXG4gICAgICBoLFxuICAgICAgY3gsXG4gICAgICBjb21wYWN0LFxuICAgICAgaHVkSCxcbiAgICAgIHBhbmVsVyxcbiAgICAgIGJyaWVmWSxcbiAgICAgIGJyaWVmSCxcbiAgICAgIGxhbXBZLFxuICAgICAgdHJhY2tZLFxuICAgICAgc2xvdFcsXG4gICAgICBzbG90SCxcbiAgICAgIHZlcmJXLFxuICAgICAgbGVmdFgsXG4gICAgICByaWdodFgsXG4gICAgICBvbWl0WSxcbiAgICAgIG9taXRILFxuICAgICAgYm90dG9tWSxcbiAgICAgIGJvdHRvbUgsXG4gICAgICBwcm9vZlgsXG4gICAgICBwcm9vZlcsXG4gICAgICBzdGFtcEJ0blgsXG4gICAgICBzdGFtcEJ0blcsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQmFja2dyb3VuZCgpOiB2b2lkIHtcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLm0uY3gsIHRoaXMubS5oIC8gMiwgJ25ld3Nyb29tX2Rlc2snKS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmRlc2tUaW50T3ZlcmxheSA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKHRoaXMubS5jeCwgdGhpcy5tLmggLyAyLCB0aGlzLm0udywgdGhpcy5tLmgsIDB4MDcxMDFkLCAwLjMyKVxuICAgICAgLnNldERlcHRoKDEpO1xuXG4gICAgLy8gU3VidGxlIGRlc2sgcHJvcCB0dWNrZWQgaW4gdGhlIGJvdHRvbS1sZWZ0IGNvcm5lciBvbiByb29teSB2aWV3cG9ydHNcbiAgICB0aGlzLmNvZmZlZU11ZyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoNDQsIHRoaXMubS5oIC0gNDQsICdjb2ZmZWVfbXVnJylcbiAgICAgIC5zZXREZXB0aCgyKVxuICAgICAgLnNldEFscGhhKDAuNzIpO1xuXG4gICAgLy8gQnJlYWtpbmcgbmV3cyBmbGFzaGluZyBwZXJpbWV0ZXIgYm9yZGVyXG4gICAgdGhpcy5icmVha2luZ0JvcmRlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOTApO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5odWRDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoNTApO1xuXG4gICAgdGhpcy5odWRCZyA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIHRoaXMubS53LCB0aGlzLm0uaHVkSCwgMHgwODExMWYsIDAuOSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMCk7XG4gICAgdGhpcy5odWRDb250YWluZXIuYWRkKHRoaXMuaHVkQmcpO1xuXG4gICAgdGhpcy5odWRFZGl0aW9uVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgyNCwgMTQsICdFRElUSU9OIDEgXHUyMDIyIFNUT1JZIDEvNicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOTNjNWZkJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG5cbiAgICB0aGlzLmh1ZFNjb3JlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAxNCwgJ1NDT1JFIDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Y4ZmFmYycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLmh1ZFN0cmVha1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTQsICdTVFJFQUsgMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IENPTE9SX0NZQU5fSEVYLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy5odWRTdHJpa2VzTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTQsICdQUkVTUyBQQVNTRVMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzk0YTNiOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgdGhpcy5odWRDb250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMuaHVkRWRpdGlvblRleHQsXG4gICAgICB0aGlzLmh1ZFNjb3JlVGV4dCxcbiAgICAgIHRoaXMuaHVkU3RyZWFrVGV4dCxcbiAgICAgIHRoaXMuaHVkU3RyaWtlc0xhYmVsLFxuICAgIF0pO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBNQVhfTElWRVM7IGkrKykge1xuICAgICAgY29uc3QgZGlhbW9uZCA9IHRoaXMuYWRkLnBvbHlnb24oMCwgMCwgWzAsIC03LCA3LCAwLCAwLCA3LCAtNywgMF0sIENPTE9SX0VNRVJBTEQpO1xuICAgICAgdGhpcy5odWRTdHJpa2VJY29ucy5wdXNoKGRpYW1vbmQpO1xuICAgICAgdGhpcy5odWRDb250YWluZXIuYWRkKGRpYW1vbmQpO1xuICAgIH1cblxuICAgIC8vIE11dGUgdG9nZ2xlIGJ1dHRvblxuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLm11dGVCdG5CZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5tdXRlQnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0ZYIE9OJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNlMmU4ZjAnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLm11dGVCdG5Db250YWluZXIuYWRkKFt0aGlzLm11dGVCdG5CZywgdGhpcy5tdXRlQnRuVGV4dF0pO1xuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lci5zZXRTaXplKDg2LCAzNik7XG4gICAgdGhpcy5tdXRlQnRuQ29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLm11dGVCdG5Db250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBuZXdzcm9vbUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZVZpc3VhbChtdXRlZCk7XG4gICAgICBpZiAoIW11dGVkKSB7XG4gICAgICAgIG5ld3Nyb29tQXVkaW8ucGxheSgnY2xpY2snLCB7IHZvbHVtZTogMC41IH0pO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuaHVkQ29udGFpbmVyLmFkZCh0aGlzLm11dGVCdG5Db250YWluZXIpO1xuICAgIHRoaXMudXBkYXRlTXV0ZVZpc3VhbChuZXdzcm9vbUF1ZGlvLmlzTXV0ZWQoKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVWaXN1YWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVCdG5CZy5jbGVhcigpO1xuICAgIHRoaXMubXV0ZUJ0bkJnLmZpbGxTdHlsZShtdXRlZCA/IDB4MmIxODI0IDogMHgxNTI4NDIsIDAuOTUpO1xuICAgIHRoaXMubXV0ZUJ0bkJnLmxpbmVTdHlsZSgxLjUsIG11dGVkID8gQ09MT1JfQ1JJTVNPTiA6IENPTE9SX0NZQU4sIDAuOCk7XG4gICAgdGhpcy5tdXRlQnRuQmcuZmlsbFJvdW5kZWRSZWN0KC00MiwgLTE2LCA4NCwgMzIsIDYpO1xuICAgIHRoaXMubXV0ZUJ0bkJnLnN0cm9rZVJvdW5kZWRSZWN0KC00MiwgLTE2LCA4NCwgMzIsIDYpO1xuICAgIHRoaXMubXV0ZUJ0blRleHQuc2V0VGV4dChtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJyk7XG4gICAgdGhpcy5tdXRlQnRuVGV4dC5zZXRDb2xvcihtdXRlZCA/IENPTE9SX0NSSU1TT05fSEVYIDogQ09MT1JfQ1lBTl9IRVgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVQbGF5RGVzaygpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXlDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuXG4gICAgLy8gMS4gU3BvdGxpZ2h0IGJlYW0gZ3JhcGhpY3MgKGJlaGluZCB0b2tlbnMgJiBzbG90cylcbiAgICB0aGlzLnNwb3RsaWdodEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5wbGF5Q29udGFpbmVyLmFkZCh0aGlzLnNwb3RsaWdodEdmeCk7XG5cbiAgICAvLyAyLiBGdWxjcnVtIGJhbGFuY2Ugc2NhbGUgYmVhbVxuICAgIHRoaXMuZnVsY3J1bUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5wbGF5Q29udGFpbmVyLmFkZCh0aGlzLmZ1bGNydW1HZngpO1xuXG4gICAgLy8gMy4gRWRpdG9yJ3MgQnJpZWYgQmFubmVyXG4gICAgdGhpcy5icmllZkJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmRlc2tUYWdCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5kZXNrVGFnVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ0lUWSBERVNLJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMwYjEzMjAnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgIHRoaXMuZ29hbFRhZ0JnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmdvYWxUYWdUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdFRElUT1IgQlJJRUY6IEFDQ09VTlRBQklMSVRZJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogQ09MT1JfQU1CRVJfSEVYLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgIHRoaXMuYnJpZWZCb2R5VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmOGZhZmMnLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogODAwIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgdGhpcy5icmVha2luZ0JlYWNvbiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0ZWxldHlwZV9pY29uJykuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5icmVha2luZ0xhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdCUkVBS0lORyBcdTIwMjIgMlgnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBDT0xPUl9DUklNU09OX0hFWCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmJyZWFraW5nVGltZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcyNS4wcycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmRlMDQ3JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmJyZWFraW5nQmFyQmcgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgMTAwLCA1LCAweDJiMTIxYywgMC45KS5zZXRPcmlnaW4oMCwgMC41KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmJyZWFraW5nQmFyRmlsbCA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCAxMDAsIDUsIENPTE9SX0NSSU1TT04sIDEpLnNldE9yaWdpbigwLCAwLjUpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5wbGF5Q29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLmJyaWVmQmcsXG4gICAgICB0aGlzLmRlc2tUYWdCZyxcbiAgICAgIHRoaXMuZGVza1RhZ1RleHQsXG4gICAgICB0aGlzLmdvYWxUYWdCZyxcbiAgICAgIHRoaXMuZ29hbFRhZ1RleHQsXG4gICAgICB0aGlzLmJyaWVmQm9keVRleHQsXG4gICAgICB0aGlzLmJyZWFraW5nQmVhY29uLFxuICAgICAgdGhpcy5icmVha2luZ0xhYmVsLFxuICAgICAgdGhpcy5icmVha2luZ1RpbWVyVGV4dCxcbiAgICAgIHRoaXMuYnJlYWtpbmdCYXJCZyxcbiAgICAgIHRoaXMuYnJlYWtpbmdCYXJGaWxsLFxuICAgIF0pO1xuXG4gICAgLy8gNC4gT3ZlcmhlYWQgU3BvdGxpZ2h0IExhbXAgZml4dHVyZVxuICAgIHRoaXMuc3BvdGxpZ2h0TGFtcCA9IHRoaXMuYWRkLmltYWdlKHRoaXMubS5sZWZ0WCwgdGhpcy5tLmxhbXBZLCAnc3BvdGxpZ2h0X2xhbXAnKTtcbiAgICB0aGlzLnBsYXlDb250YWluZXIuYWRkKHRoaXMuc3BvdGxpZ2h0TGFtcCk7XG5cbiAgICAvLyA1LiBUaHJlZSBTZW50ZW5jZSBUcmFjayBTbG90cyArIE9taXQgVHJheVxuICAgIHRoaXMubGVmdFNsb3RHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubGVmdFNsb3RMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU1VCSkVDVCBcdTIwMjIgSU4gU1BPVExJR0hUJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogQ09MT1JfQ1lBTl9IRVgsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpO1xuXG4gICAgdGhpcy52ZXJiQm94R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnZlcmJUYWdUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdWRVJCIEVOR0lORScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOTRhM2I4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMCk7XG4gICAgdGhpcy52ZXJiTWFpblRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ3NpZ25lZCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIxcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMucmlnaHRTbG90R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnJpZ2h0U2xvdExhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdPQkpFQ1QgLyBCWS1QSFJBU0UnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzk0YTNiOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpO1xuICAgIHRoaXMucmlnaHRTbG90RW1wdHlUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdcdTIwMTQgQUNUT1IgT01JVFRFRCBcdTIwMTQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzY0NzQ4YicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMub21pdFRyYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMub21pdFRyYXlMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnT01JVCBBQ1RPUiBUUkFZJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogQ09MT1JfQU1CRVJfSEVYLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMub21pdFRyYXlTdWJMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnRHJvcCBEb2VyIGhlcmUgd2hlbiB1bmtub3duIG9yIGRlZW1waGFzaXplZCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyM5NGEzYjgnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgY29uc3QgaXNUb3VjaCA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy5oaW50VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgMCxcbiAgICAgICAgMCxcbiAgICAgICAgaXNUb3VjaFxuICAgICAgICAgID8gJ0RyYWcgRE9FUiB0b2tlbiBvciB0YXAgYW55IHNsb3QgdG8gZmxpcCB2b2ljZSdcbiAgICAgICAgICA6ICdEcmFnIERPRVIgdG9rZW4gKG9yIGNsaWNrIGFueSBzbG90IC8ga2V5cyAxLTMpIHRvIHN3aW5nIHNwb3RsaWdodCcsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBjb2xvcjogJyM5NGEzYjgnLFxuICAgICAgICB9LFxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLnBsYXlDb250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMubGVmdFNsb3RHZngsXG4gICAgICB0aGlzLmxlZnRTbG90TGFiZWwsXG4gICAgICB0aGlzLnZlcmJCb3hHZngsXG4gICAgICB0aGlzLnZlcmJUYWdUZXh0LFxuICAgICAgdGhpcy52ZXJiTWFpblRleHQsXG4gICAgICB0aGlzLnJpZ2h0U2xvdEdmeCxcbiAgICAgIHRoaXMucmlnaHRTbG90TGFiZWwsXG4gICAgICB0aGlzLnJpZ2h0U2xvdEVtcHR5VGV4dCxcbiAgICAgIHRoaXMub21pdFRyYXlHZngsXG4gICAgICB0aGlzLm9taXRUcmF5TGFiZWwsXG4gICAgICB0aGlzLm9taXRUcmF5U3ViTGFiZWwsXG4gICAgICB0aGlzLmhpbnRUZXh0LFxuICAgIF0pO1xuXG4gICAgLy8gQ2xpY2thYmxlIHRhcCB6b25lcyBmb3IgcXVpY2sgcGxhY2VtZW50IChhbHNvIHNlcnZlIGFzIGRyb3AgcmVmZXJlbmNlcylcbiAgICB0aGlzLmxlZnRTbG90Wm9uZSA9IHRoaXMuYWRkLnpvbmUoMCwgMCwgMTAwLCA2MCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMucmlnaHRTbG90Wm9uZSA9IHRoaXMuYWRkLnpvbmUoMCwgMCwgMTAwLCA2MCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMub21pdFRyYXlab25lID0gdGhpcy5hZGQuem9uZSgwLCAwLCAxMDAsIDUwKS5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICB0aGlzLmxlZnRTbG90Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24gJiYgIXRoaXMuZHJhZ2dpbmdUb2tlbikge1xuICAgICAgICB0aGlzLmFwcGx5Vm9pY2VNb2RlKCdhY3RpdmUnLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLnJpZ2h0U2xvdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uICYmICF0aGlzLmRyYWdnaW5nVG9rZW4pIHtcbiAgICAgICAgdGhpcy5hcHBseVZvaWNlTW9kZSgncGFzc2l2ZV9ieScsIHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMub21pdFRyYXlab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmlzTG9ja2VkRm9yVHJhbnNpdGlvbiAmJiAhdGhpcy5kcmFnZ2luZ1Rva2VuKSB7XG4gICAgICAgIHRoaXMuYXBwbHlWb2ljZU1vZGUoJ3Bhc3NpdmVfb21pdCcsIHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMucGxheUNvbnRhaW5lci5hZGQoW3RoaXMubGVmdFNsb3Rab25lLCB0aGlzLnJpZ2h0U2xvdFpvbmUsIHRoaXMub21pdFRyYXlab25lXSk7XG5cbiAgICAvLyA2LiBEcmFnZ2FibGUgVG9rZW5zIChET0VSIGFuZCBSRUNFSVZFUilcbiAgICB0aGlzLmRvZXJUb2tlbiA9IHRoaXMuY3JlYXRlVG9rZW4oJ2RvZXInLCAnRE9FUiBcdTIwMjIgQUNUT1InLCBDT0xPUl9DWUFOLCBDT0xPUl9DWUFOX0hFWCk7XG4gICAgdGhpcy5yZWNlaXZlclRva2VuID0gdGhpcy5jcmVhdGVUb2tlbigncmVjZWl2ZXInLCAnUkVDRUlWRVIgXHUyMDIyIFJFU1VMVCcsIENPTE9SX0FNQkVSLCBDT0xPUl9BTUJFUl9IRVgpO1xuICAgIHRoaXMucGxheUNvbnRhaW5lci5hZGQoW3RoaXMucmVjZWl2ZXJUb2tlbiwgdGhpcy5kb2VyVG9rZW5dKTtcblxuICAgIC8vIDcuIEJvdHRvbSBIZWFkbGluZSBQcm9vZiBTdHJpcCArIFNUQU1QICYgUFJJTlQgYnV0dG9uXG4gICAgdGhpcy5wcm9vZkJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnByb29mVm9pY2VCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQUNUSVZFIFZPSUNFIFx1MjAyMiBBQ1RPUiBJTiBTUE9UTElHSFQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBDT0xPUl9DWUFOX0hFWCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgdGhpcy5wcm9vZkhlYWRsaW5lVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLnBsYXlDb250YWluZXIuYWRkKFt0aGlzLnByb29mQmcsIHRoaXMucHJvb2ZWb2ljZUJhZGdlLCB0aGlzLnByb29mSGVhZGxpbmVUZXh0XSk7XG5cbiAgICB0aGlzLnN0YW1wQnRuQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIHRoaXMuc3RhbXBCdG5CZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5zdGFtcEJ0bkljb24gPSB0aGlzLmFkZC5pbWFnZSgtNTgsIDAsICdzdGFtcF9oYW5kbGUnKTtcbiAgICB0aGlzLnN0YW1wQnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgxNCwgMCwgJ1NUQU1QICZcXG5QUklOVCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMDYyMDE2JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLnN0YW1wQnRuQ29udGFpbmVyLmFkZChbdGhpcy5zdGFtcEJ0bkJnLCB0aGlzLnN0YW1wQnRuSWNvbiwgdGhpcy5zdGFtcEJ0blRleHRdKTtcbiAgICB0aGlzLnN0YW1wQnRuQ29udGFpbmVyLnNldFNpemUoMjAwLCA3Mik7XG4gICAgdGhpcy5zdGFtcEJ0bkNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgdGhpcy5zdGFtcEJ0bkNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24pIHtcbiAgICAgICAgdGhpcy5zdWJtaXRSZXZpc2lvbigpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMucGxheUNvbnRhaW5lci5hZGQodGhpcy5zdGFtcEJ0bkNvbnRhaW5lcik7XG5cbiAgICAvLyA4LiBJbnN0YW50IEluayBTdGFtcCBHcmFwaGljICYgQW5pbWF0ZWQgU3RhbXBlciBUb29sXG4gICAgdGhpcy5pbmtTdGFtcENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgzNSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5pbmtTdGFtcEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5pbmtTdGFtcFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTYsICdBUFBST1ZFRCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzI0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IENPTE9SX0VNRVJBTERfSEVYLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmlua1N0YW1wU3ViVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAxNiwgJ1BSSU5UIElUIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IENPTE9SX0VNRVJBTERfSEVYLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmlua1N0YW1wQ29udGFpbmVyLmFkZChbdGhpcy5pbmtTdGFtcEdmeCwgdGhpcy5pbmtTdGFtcFRleHQsIHRoaXMuaW5rU3RhbXBTdWJUZXh0XSk7XG4gICAgdGhpcy5wbGF5Q29udGFpbmVyLmFkZCh0aGlzLmlua1N0YW1wQ29udGFpbmVyKTtcblxuICAgIHRoaXMuYW5pbWF0ZWRTdGFtcGVyID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnc3RhbXBfaGFuZGxlJylcbiAgICAgIC5zZXREZXB0aCgzOClcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnBsYXlDb250YWluZXIuYWRkKHRoaXMuYW5pbWF0ZWRTdGFtcGVyKTtcblxuICAgIC8vIDkuIENvcHkgQ2hpZWYgRmVlZGJhY2sgQmFubmVyXG4gICAgdGhpcy5mZWVkYmFja0NvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgzNikuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5mZWVkYmFja0JnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmZlZWRiYWNrVGl0bGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IENPTE9SX0VNRVJBTERfSEVYLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcbiAgICB0aGlzLmZlZWRiYWNrQm9keSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmOGZhZmMnLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogNjQwIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuICAgIHRoaXMuZmVlZGJhY2tBY3Rpb25UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdORVhUIFNUT1JZIC0+Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogQ09MT1JfRU1FUkFMRF9IRVgsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuICAgIHRoaXMuZmVlZGJhY2tDb250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMuZmVlZGJhY2tCZyxcbiAgICAgIHRoaXMuZmVlZGJhY2tUaXRsZSxcbiAgICAgIHRoaXMuZmVlZGJhY2tCb2R5LFxuICAgICAgdGhpcy5mZWVkYmFja0FjdGlvblRleHQsXG4gICAgXSk7XG4gICAgdGhpcy5mZWVkYmFja0NvbnRhaW5lci5zZXRTaXplKDgwMCwgNjYpO1xuICAgIHRoaXMuZmVlZGJhY2tDb250YWluZXIuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMuZmVlZGJhY2tDb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0U3RvcnkoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIHRoaXMuaGludFRleHQuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB0aGlzLnBsYXlDb250YWluZXIuYWRkKHRoaXMuZmVlZGJhY2tDb250YWluZXIpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVUb2tlbihcbiAgICBraW5kOiAnZG9lcicgfCAncmVjZWl2ZXInLFxuICAgIHJvbGVMYWJlbDogc3RyaW5nLFxuICAgIGFjY2VudENvbG9yOiBudW1iZXIsXG4gICAgYWNjZW50SGV4OiBzdHJpbmcsXG4gICk6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3Qgcm9sZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMTQsIHJvbGVMYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogYWNjZW50SGV4LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDgsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb250YWluZXIuYWRkKFtiZywgcm9sZSwgbGFiZWxdKTtcbiAgICBjb250YWluZXIuc2V0RGF0YSgna2luZCcsIGtpbmQpO1xuICAgIGNvbnRhaW5lci5zZXREYXRhKCdhY2NlbnQnLCBhY2NlbnRDb2xvcik7XG4gICAgY29udGFpbmVyLnNldFNpemUoMjIwLCA2Mik7XG4gICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgZHJhZ2dhYmxlOiB0cnVlLCB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgaWYgKGtpbmQgPT09ICdkb2VyJykge1xuICAgICAgdGhpcy5kb2VyVG9rZW5CZyA9IGJnO1xuICAgICAgdGhpcy5kb2VyVG9rZW5Sb2xlID0gcm9sZTtcbiAgICAgIHRoaXMuZG9lclRva2VuVGV4dCA9IGxhYmVsO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnJlY2VpdmVyVG9rZW5CZyA9IGJnO1xuICAgICAgdGhpcy5yZWNlaXZlclRva2VuUm9sZSA9IHJvbGU7XG4gICAgICB0aGlzLnJlY2VpdmVyVG9rZW5UZXh0ID0gbGFiZWw7XG4gICAgfVxuXG4gICAgcmV0dXJuIGNvbnRhaW5lcjtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlT3ZlcmxheUNvbnRhaW5lcigpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoODApO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRzKCk6IHZvaWQge1xuICAgIHRoaXMuaW5wdXQub24oJ2RyYWdzdGFydCcsIChfcG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIG9iajogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24pIHJldHVybjtcbiAgICAgIGNvbnN0IGtpbmQgPSBvYmouZ2V0RGF0YSgna2luZCcpIGFzICdkb2VyJyB8ICdyZWNlaXZlcicgfCB1bmRlZmluZWQ7XG4gICAgICBpZiAoIWtpbmQpIHJldHVybjtcbiAgICAgIHRoaXMuZHJhZ2dpbmdUb2tlbiA9IGtpbmQ7XG4gICAgICB0aGlzLmZlZWRiYWNrQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5pbmtTdGFtcENvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMucGxheUNvbnRhaW5lci5icmluZ1RvVG9wKG9iaik7XG4gICAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2Yob2JqKTtcbiAgICAgIG9iai5zZXRTY2FsZSgxLjA2KTtcbiAgICAgIG5ld3Nyb29tQXVkaW8ucGxheSgncGlja3VwJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKFxuICAgICAgJ2RyYWcnLFxuICAgICAgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgb2JqOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyLCBkcmFnWDogbnVtYmVyLCBkcmFnWTogbnVtYmVyKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5kcmFnZ2luZ1Rva2VuKSByZXR1cm47XG4gICAgICAgIG9iai54ID0gZHJhZ1g7XG4gICAgICAgIG9iai55ID0gZHJhZ1k7XG4gICAgICAgIGNvbnN0IGRyb3AgPSB0aGlzLmRldGVjdERyb3BWb2ljZSh0aGlzLmRyYWdnaW5nVG9rZW4sIGRyYWdYLCBkcmFnWSk7XG4gICAgICAgIGlmIChkcm9wICE9PSB0aGlzLmhvdmVyZWREcm9wKSB7XG4gICAgICAgICAgdGhpcy5ob3ZlcmVkRHJvcCA9IGRyb3A7XG4gICAgICAgICAgdGhpcy5kcmF3U2xvdHNBbmRUcmF5cygpO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNwb3RsaWdodCB0cmFja3MgdGhlIGRyYWdnZWQgdG9rZW4gc3VidGx5XG4gICAgICAgIHRoaXMuc3BvdGxpZ2h0VGFyZ2V0WCA9IFBoYXNlci5NYXRoLkNsYW1wKGRyYWdYLCB0aGlzLm0ubGVmdFggLSA0MCwgdGhpcy5tLnJpZ2h0WCArIDQwKTtcbiAgICAgIH0sXG4gICAgKTtcblxuICAgIHRoaXMuaW5wdXQub24oJ2RyYWdlbmQnLCAoX3BvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyLCBvYmo6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZ1Rva2VuKSByZXR1cm47XG4gICAgICBjb25zdCBraW5kID0gdGhpcy5kcmFnZ2luZ1Rva2VuO1xuICAgICAgY29uc3QgZHJvcCA9IHRoaXMuZGV0ZWN0RHJvcFZvaWNlKGtpbmQsIG9iai54LCBvYmoueSk7XG4gICAgICB0aGlzLmRyYWdnaW5nVG9rZW4gPSBudWxsO1xuICAgICAgdGhpcy5ob3ZlcmVkRHJvcCA9IG51bGw7XG4gICAgICBvYmouc2V0U2NhbGUoMSk7XG5cbiAgICAgIGlmIChkcm9wKSB7XG4gICAgICAgIHRoaXMuYXBwbHlWb2ljZU1vZGUoZHJvcCwgdHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNuYXBUb2tlbnNUb1ZvaWNlKHRoaXMuY3VycmVudFZvaWNlLCB0cnVlKTtcbiAgICAgICAgdGhpcy5zcG90bGlnaHRUYXJnZXRYID0gdGhpcy5tLmxlZnRYO1xuICAgICAgICB0aGlzLmRyYXdTbG90c0FuZFRyYXlzKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1PTkUnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24pIHRoaXMuYXBwbHlWb2ljZU1vZGUoJ2FjdGl2ZScsIHRydWUpO1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVRXTycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmlzTG9ja2VkRm9yVHJhbnNpdGlvbikgdGhpcy5hcHBseVZvaWNlTW9kZSgncGFzc2l2ZV9ieScsIHRydWUpO1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVRIUkVFJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uKSB0aGlzLmFwcGx5Vm9pY2VNb2RlKCdwYXNzaXZlX29taXQnLCB0cnVlKTtcbiAgICB9KTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1FTlRFUicsICgpID0+IHRoaXMuaGFuZGxlUHJpbWFyeUtleSgpKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1TUEFDRScsICgpID0+IHRoaXMuaGFuZGxlUHJpbWFyeUtleSgpKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1NJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBuZXdzcm9vbUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZVZpc3VhbChtdXRlZCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVByaW1hcnlLZXkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVRvTmV4dFN0b3J5KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN1Ym1pdFJldmlzaW9uKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3NoaWZ0X2NvbXBsZXRlJykge1xuICAgICAgdGhpcy5jb250aW51ZU5leHRTaGlmdCgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgdGhpcy5zY3JlZW4gPT09ICd2aWN0b3J5Jykge1xuICAgICAgdGhpcy5zdGFydE5ld0dhbWUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRldGVjdERyb3BWb2ljZShraW5kOiAnZG9lcicgfCAncmVjZWl2ZXInLCB4OiBudW1iZXIsIHk6IG51bWJlcik6IFZvaWNlTW9kZSB8IG51bGwge1xuICAgIGNvbnN0IHsgbGVmdFgsIHJpZ2h0WCwgdHJhY2tZLCBvbWl0WSwgc2xvdFcsIHNsb3RILCBvbWl0SCwgY3ggfSA9IHRoaXMubTtcblxuICAgIGlmIChraW5kID09PSAnZG9lcicpIHtcbiAgICAgIC8vIENoZWNrIE9taXQgdHJheSBmaXJzdCAoYmVsb3cgcmlnaHQgc2xvdClcbiAgICAgIGNvbnN0IGluT21pdCA9XG4gICAgICAgIE1hdGguYWJzKHggLSByaWdodFgpIDw9IHNsb3RXICogMC42NSAmJiBNYXRoLmFicyh5IC0gb21pdFkpIDw9IG9taXRIICogMC45NTtcbiAgICAgIGlmIChpbk9taXQgfHwgeSA+IHRyYWNrWSArIHNsb3RIICogMC42KSB7XG4gICAgICAgIHJldHVybiAncGFzc2l2ZV9vbWl0JztcbiAgICAgIH1cbiAgICAgIC8vIExlZnQgc2lkZSAtPiBBY3RpdmUsIFJpZ2h0IHNpZGUgLT4gUGFzc2l2ZSArIEJ5XG4gICAgICByZXR1cm4geCA8IGN4ID8gJ2FjdGl2ZScgOiAncGFzc2l2ZV9ieSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIERyYWdnaW5nIFJlY2VpdmVyIHRvIExlZnQgU2xvdCBmbGlwcyB0byBQYXNzaXZlIChrZWVwcyBvbWl0IGlmIGFscmVhZHkgb21pdCwgZWxzZSBwYXNzaXZlX2J5KVxuICAgICAgLy8gRHJhZ2dpbmcgUmVjZWl2ZXIgdG8gUmlnaHQgU2xvdCBmbGlwcyB0byBBY3RpdmVcbiAgICAgIGlmICh4IDwgY3gpIHtcbiAgICAgICAgcmV0dXJuIHRoaXMuY3VycmVudFZvaWNlID09PSAncGFzc2l2ZV9vbWl0JyA/ICdwYXNzaXZlX29taXQnIDogJ3Bhc3NpdmVfYnknO1xuICAgICAgfVxuICAgICAgcmV0dXJuICdhY3RpdmUnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3RhcnROZXdHYW1lKCk6IHZvaWQge1xuICAgIG5ld3Nyb29tQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBuZXdzcm9vbUF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNiB9KTtcblxuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IE1BWF9MSVZFUztcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zdG9yeUluZGV4ID0gMDtcbiAgICB0aGlzLnN0b3JpZXNQdWJsaXNoZWQgPSAwO1xuICAgIHRoaXMuYXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uID0gZmFsc2U7XG5cbiAgICB0aGlzLnBsYXlDb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLmh1ZENvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpO1xuXG4gICAgdGhpcy5sb2FkU3RvcnkoMCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZUxheW91dCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkU3RvcnkoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmF1dG9BZHZhbmNlVGltZXIpIHtcbiAgICAgIHRoaXMuYXV0b0FkdmFuY2VUaW1lci5yZW1vdmUoZmFsc2UpO1xuICAgICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gdW5kZWZpbmVkO1xuICAgIH1cblxuICAgIHRoaXMuc3RvcnlJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IHN0b3J5ID0gdGhpcy5nZXRDdXJyZW50U3RvcnkoKTtcbiAgICB0aGlzLmN1cnJlbnRWb2ljZSA9IHN0b3J5LnN0YXJ0Vm9pY2U7XG4gICAgdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24gPSBmYWxzZTtcbiAgICB0aGlzLmJyZWFraW5nVGltZUxlZnQgPSBCUkVBS0lOR19EVVJBVElPTjtcblxuICAgIHRoaXMuaW5rU3RhbXBDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5hbmltYXRlZFN0YW1wZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5mZWVkYmFja0NvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIFBvcHVsYXRlIGJyaWVmIHRleHRcbiAgICB0aGlzLmRlc2tUYWdUZXh0LnNldFRleHQoc3RvcnkuZGVzayk7XG4gICAgdGhpcy5nb2FsVGFnVGV4dC5zZXRUZXh0KGBCUklFRjogJHtzdG9yeS5icmllZlRpdGxlfWApO1xuICAgIHRoaXMuYnJpZWZCb2R5VGV4dC5zZXRUZXh0KHN0b3J5LmJyaWVmVGV4dCk7XG5cbiAgICAvLyBQb3B1bGF0ZSB0b2tlbiBsYWJlbHNcbiAgICB0aGlzLmRvZXJUb2tlblRleHQuc2V0VGV4dChzdG9yeS5kb2VyKTtcbiAgICB0aGlzLnJlY2VpdmVyVG9rZW5UZXh0LnNldFRleHQoc3RvcnkucmVjZWl2ZXIpO1xuXG4gICAgLy8gQnJlYWtpbmcgbmV3cyBzdHlsaW5nXG4gICAgY29uc3Qgc2hvd0JyZWFraW5nID0gc3RvcnkuaXNCcmVha2luZztcbiAgICB0aGlzLmJyZWFraW5nQmVhY29uLnNldFZpc2libGUoc2hvd0JyZWFraW5nKTtcbiAgICB0aGlzLmJyZWFraW5nTGFiZWwuc2V0VmlzaWJsZShzaG93QnJlYWtpbmcpO1xuICAgIHRoaXMuYnJlYWtpbmdUaW1lclRleHQuc2V0VmlzaWJsZShzaG93QnJlYWtpbmcpO1xuICAgIHRoaXMuYnJlYWtpbmdCYXJCZy5zZXRWaXNpYmxlKHNob3dCcmVha2luZyk7XG4gICAgdGhpcy5icmVha2luZ0JhckZpbGwuc2V0VmlzaWJsZShzaG93QnJlYWtpbmcpO1xuXG4gICAgaWYgKHNob3dCcmVha2luZykge1xuICAgICAgbmV3c3Jvb21BdWRpby5wbGF5KCd0ZWxldHlwZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYXBwbHlWb2ljZU1vZGUoc3Rvcnkuc3RhcnRWb2ljZSwgZmFsc2UpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5kcmF3QnJpZWZCYW5uZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudFN0b3J5KCk6IFN0b3J5QnJpZWYge1xuICAgIHJldHVybiBTVE9SSUVTW01hdGgubWluKHRoaXMuc3RvcnlJbmRleCwgU1RPUklFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGFwcGx5Vm9pY2VNb2RlKG1vZGU6IFZvaWNlTW9kZSwgYW5pbWF0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGNoYW5nZWQgPSBtb2RlICE9PSB0aGlzLmN1cnJlbnRWb2ljZTtcbiAgICB0aGlzLmN1cnJlbnRWb2ljZSA9IG1vZGU7XG4gICAgY29uc3Qgc3RvcnkgPSB0aGlzLmdldEN1cnJlbnRTdG9yeSgpO1xuXG4gICAgLy8gSGlkZSBhbnkgcHJpb3IgZXJyb3IgZmVlZGJhY2sgb25jZSBwbGF5ZXIgYWRqdXN0cyB0b2tlbnNcbiAgICBpZiAoY2hhbmdlZCAmJiAhdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24pIHtcbiAgICAgIHRoaXMuZmVlZGJhY2tDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB0aGlzLmlua1N0YW1wQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBmdWxjcnVtIHRpbHQgJiBzcG90bGlnaHQgdGFyZ2V0XG4gICAgdGhpcy50YXJnZXRGdWxjcnVtQW5nbGUgPSBtb2RlID09PSAnYWN0aXZlJyA/IC0yLjQgOiAyLjQ7XG4gICAgdGhpcy5zcG90bGlnaHRUYXJnZXRYID0gdGhpcy5tLmxlZnRYO1xuXG4gICAgLy8gVXBkYXRlIGxpdmUgdmVyYiBlbmdpbmUgdGV4dFxuICAgIGNvbnN0IHZlcmIgPSBnZXRWZXJiRm9yTW9kZShzdG9yeSwgbW9kZSk7XG4gICAgdGhpcy52ZXJiTWFpblRleHQuc2V0VGV4dCh2ZXJiKTtcbiAgICB0aGlzLnZlcmJNYWluVGV4dC5zZXRDb2xvcihtb2RlID09PSAnYWN0aXZlJyA/IENPTE9SX0NZQU5fSEVYIDogQ09MT1JfQU1CRVJfSEVYKTtcblxuICAgIGlmIChhbmltYXRlKSB7XG4gICAgICBuZXdzcm9vbUF1ZGlvLnBsYXkoJ3NuYXAnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICAgIG5ld3Nyb29tQXVkaW8ucGxheSgnc3BvdGxpZ2h0JywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogdGhpcy52ZXJiTWFpblRleHQsXG4gICAgICAgICAgc2NhbGVYOiAxLjE4LFxuICAgICAgICAgIHNjYWxlWTogMS4xOCxcbiAgICAgICAgICBkdXJhdGlvbjogMTEwLFxuICAgICAgICAgIHlveW86IHRydWUsXG4gICAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBsaXZlIGhlYWRsaW5lIHByb29mXG4gICAgY29uc3QgaGVhZGxpbmUgPSBjb21wb3NlSGVhZGxpbmUoc3RvcnksIG1vZGUpO1xuICAgIHRoaXMucHJvb2ZIZWFkbGluZVRleHQuc2V0VGV4dChoZWFkbGluZSk7XG4gICAgdGhpcy5wcm9vZlZvaWNlQmFkZ2Uuc2V0VGV4dChnZXRWb2ljZUxhYmVsKG1vZGUpKTtcbiAgICB0aGlzLnByb29mVm9pY2VCYWRnZS5zZXRDb2xvcihtb2RlID09PSAnYWN0aXZlJyA/IENPTE9SX0NZQU5fSEVYIDogQ09MT1JfQU1CRVJfSEVYKTtcblxuICAgIC8vIFRvZ2dsZSByaWdodC1zbG90IG9taXR0ZWQgY3VlXG4gICAgdGhpcy5yaWdodFNsb3RFbXB0eVRleHQuc2V0VmlzaWJsZShtb2RlID09PSAncGFzc2l2ZV9vbWl0Jyk7XG5cbiAgICAvLyBVcGRhdGUgbGVmdCBzbG90IHNwb3RsaWdodCBsYWJlbFxuICAgIHRoaXMubGVmdFNsb3RMYWJlbC5zZXRUZXh0KFxuICAgICAgbW9kZSA9PT0gJ2FjdGl2ZScgPyAnU1VCSkVDVCBcdTIwMjIgU1BPVExJR0hUIE9OIERPRVInIDogJ1NVQkpFQ1QgXHUyMDIyIFNQT1RMSUdIVCBPTiBSRVNVTFQnLFxuICAgICk7XG4gICAgdGhpcy5sZWZ0U2xvdExhYmVsLnNldENvbG9yKG1vZGUgPT09ICdhY3RpdmUnID8gQ09MT1JfQ1lBTl9IRVggOiBDT0xPUl9BTUJFUl9IRVgpO1xuXG4gICAgdGhpcy5zbmFwVG9rZW5zVG9Wb2ljZShtb2RlLCBhbmltYXRlKTtcbiAgICB0aGlzLmRyYXdTbG90c0FuZFRyYXlzKCk7XG4gICAgdGhpcy5kcmF3VG9rZW5zKCk7XG4gICAgdGhpcy5kcmF3UHJvb2ZBbmRTdGFtcEJ0bigpO1xuICB9XG5cbiAgcHJpdmF0ZSBzbmFwVG9rZW5zVG9Wb2ljZShtb2RlOiBWb2ljZU1vZGUsIGFuaW1hdGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB7IGxlZnRYLCByaWdodFgsIHRyYWNrWSwgb21pdFkgfSA9IHRoaXMubTtcblxuICAgIGxldCBkb2VyWCA9IGxlZnRYO1xuICAgIGxldCBkb2VyWSA9IHRyYWNrWTtcbiAgICBsZXQgcmVjWCA9IHJpZ2h0WDtcbiAgICBsZXQgcmVjWSA9IHRyYWNrWTtcblxuICAgIGlmIChtb2RlID09PSAncGFzc2l2ZV9ieScpIHtcbiAgICAgIHJlY1ggPSBsZWZ0WDtcbiAgICAgIHJlY1kgPSB0cmFja1k7XG4gICAgICBkb2VyWCA9IHJpZ2h0WDtcbiAgICAgIGRvZXJZID0gdHJhY2tZO1xuICAgIH0gZWxzZSBpZiAobW9kZSA9PT0gJ3Bhc3NpdmVfb21pdCcpIHtcbiAgICAgIHJlY1ggPSBsZWZ0WDtcbiAgICAgIHJlY1kgPSB0cmFja1k7XG4gICAgICBkb2VyWCA9IHJpZ2h0WDtcbiAgICAgIGRvZXJZID0gb21pdFk7XG4gICAgfVxuXG4gICAgY29uc3QgZG9lckFscGhhID0gbW9kZSA9PT0gJ3Bhc3NpdmVfb21pdCcgPyAwLjcyIDogMTtcblxuICAgIGlmIChhbmltYXRlKSB7XG4gICAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YoW3RoaXMuZG9lclRva2VuLCB0aGlzLnJlY2VpdmVyVG9rZW5dKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMuZG9lclRva2VuLFxuICAgICAgICB4OiBkb2VyWCxcbiAgICAgICAgeTogZG9lclksXG4gICAgICAgIGFscGhhOiBkb2VyQWxwaGEsXG4gICAgICAgIGR1cmF0aW9uOiAxOTAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgfSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLnJlY2VpdmVyVG9rZW4sXG4gICAgICAgIHg6IHJlY1gsXG4gICAgICAgIHk6IHJlY1ksXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBkdXJhdGlvbjogMTkwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRvZXJUb2tlbi5zZXRQb3NpdGlvbihkb2VyWCwgZG9lclkpLnNldEFscGhhKGRvZXJBbHBoYSk7XG4gICAgICB0aGlzLnJlY2VpdmVyVG9rZW4uc2V0UG9zaXRpb24ocmVjWCwgcmVjWSkuc2V0QWxwaGEoMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdWJtaXRSZXZpc2lvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzTG9ja2VkRm9yVHJhbnNpdGlvbikgcmV0dXJuO1xuXG4gICAgbmV3c3Jvb21BdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IHN0b3J5ID0gdGhpcy5nZXRDdXJyZW50U3RvcnkoKTtcbiAgICB0aGlzLmF0dGVtcHRzICs9IDE7XG5cbiAgICBjb25zdCBpc0NvcnJlY3QgPSB0aGlzLmN1cnJlbnRWb2ljZSA9PT0gc3RvcnkudGFyZ2V0Vm9pY2U7XG5cbiAgICAvLyBTbGFtIHN0YW1wZXIgYW5pbWF0aW9uXG4gICAgbmV3c3Jvb21BdWRpby5wbGF5KCdzdGFtcCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIHRoaXMucGxheVN0YW1wZXJTbGFtKGlzQ29ycmVjdCk7XG5cbiAgICBpZiAoaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmlzTG9ja2VkRm9yVHJhbnNpdGlvbiA9IHRydWU7XG4gICAgICB0aGlzLnN0b3JpZXNQdWJsaXNoZWQgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICBjb25zdCBiYXNlUHRzID0gMTAwO1xuICAgICAgY29uc3Qgc3RyZWFrQm9udXMgPSBNYXRoLm1pbih0aGlzLnN0cmVhayAtIDEsIDUpICogMjA7XG4gICAgICBjb25zdCBtdWx0ID0gc3RvcnkuaXNCcmVha2luZyA/IDIgOiAxO1xuICAgICAgY29uc3QgZWFybmVkID0gKGJhc2VQdHMgKyBzdHJlYWtCb251cykgKiBtdWx0O1xuICAgICAgdGhpcy5zY29yZSArPSBlYXJuZWQ7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgICAgbmV3c3Jvb21BdWRpby5wbGF5KCdhcHByb3ZlZCcsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgdGhpcy5zaG93SW5rU3RhbXAodHJ1ZSwgYCske2Vhcm5lZH0gUFRTYCk7XG4gICAgICB0aGlzLnNwYXduSW5rUGFydGljbGVzKHRoaXMubS5wcm9vZlggKyB0aGlzLm0ucHJvb2ZXICogMC4yNSwgdGhpcy5tLmJvdHRvbVksIENPTE9SX0VNRVJBTEQpO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2tCYW5uZXIoXG4gICAgICAgIHRydWUsXG4gICAgICAgIGBBUFBST1ZFRCBcdTIwMjIgKyR7ZWFybmVkfSBQVFMke3N0b3J5LmlzQnJlYWtpbmcgPyAnICgyWCBCUkVBS0lORyEpJyA6ICcnfWAsXG4gICAgICAgIHN0b3J5LnN1Y2Nlc3NOb3RlLFxuICAgICAgKTtcblxuICAgICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDE4NTAsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24pIHtcbiAgICAgICAgICB0aGlzLmFkdmFuY2VUb05leHRTdG9yeSgpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICAgIG5ld3Nyb29tQXVkaW8ucGxheSgnZXJyb3InLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE1MCwgMC4wMDUpO1xuICAgICAgdGhpcy5zaG93SW5rU3RhbXAoZmFsc2UsICdDSEVDSyBCUklFRicpO1xuICAgICAgdGhpcy5zcGF3bklua1BhcnRpY2xlcyh0aGlzLm0ucHJvb2ZYICsgdGhpcy5tLnByb29mVyAqIDAuMjUsIHRoaXMubS5ib3R0b21ZLCBDT0xPUl9DUklNU09OKTtcblxuICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICB0aGlzLmlzTG9ja2VkRm9yVHJhbnNpdGlvbiA9IHRydWU7XG4gICAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrQmFubmVyKFxuICAgICAgICAgIGZhbHNlLFxuICAgICAgICAgICdPVVQgT0YgUFJFU1MgUEFTU0VTJyxcbiAgICAgICAgICBnZXRSZXZpc2lvbkZlZWRiYWNrKHN0b3J5LCB0aGlzLmN1cnJlbnRWb2ljZSksXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuYXV0b0FkdmFuY2VUaW1lciA9IHRoaXMudGltZS5kZWxheWVkQ2FsbCgxNjAwLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zaG93RW5kT3ZlcmxheSgnZ2FtZW92ZXInKTtcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNob3dGZWVkYmFja0Jhbm5lcihcbiAgICAgICAgICBmYWxzZSxcbiAgICAgICAgICBgUkVWSVNFIENPUFkgXHUyMDIyICR7dGhpcy5saXZlc30gUEFTUyR7dGhpcy5saXZlcyA9PT0gMSA/ICcnIDogJ0VTJ30gTEVGVGAsXG4gICAgICAgICAgZ2V0UmV2aXNpb25GZWVkYmFjayhzdG9yeSwgdGhpcy5jdXJyZW50Vm9pY2UpLFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheVN0YW1wZXJTbGFtKGlzQ29ycmVjdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldFggPSB0aGlzLm0ucHJvb2ZYICsgdGhpcy5tLnByb29mVyAqIDAuMjg7XG4gICAgY29uc3QgdGFyZ2V0WSA9IHRoaXMubS5ib3R0b21ZIC0gNDtcbiAgICB0aGlzLmFuaW1hdGVkU3RhbXBlclxuICAgICAgLnNldFBvc2l0aW9uKHRhcmdldFggKyAzMCwgdGFyZ2V0WSAtIDcwKVxuICAgICAgLnNldFNjYWxlKHRoaXMubS5jb21wYWN0ID8gMC4zMiA6IDAuNDIpXG4gICAgICAuc2V0QWxwaGEoMSlcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuXG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuYW5pbWF0ZWRTdGFtcGVyKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5hbmltYXRlZFN0YW1wZXIsXG4gICAgICB4OiB0YXJnZXRYLFxuICAgICAgeTogdGFyZ2V0WSxcbiAgICAgIHNjYWxlWDogdGhpcy5tLmNvbXBhY3QgPyAwLjI0IDogMC4zNCxcbiAgICAgIHNjYWxlWTogdGhpcy5tLmNvbXBhY3QgPyAwLjI0IDogMC4zNCxcbiAgICAgIGR1cmF0aW9uOiAxMTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZUluJyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDkwLCAwLjAwMyk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiB0aGlzLmFuaW1hdGVkU3RhbXBlcixcbiAgICAgICAgICB5OiB0YXJnZXRZIC0gNTQsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgZHVyYXRpb246IDI0MCxcbiAgICAgICAgICBkZWxheTogOTAsXG4gICAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5hbmltYXRlZFN0YW1wZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93SW5rU3RhbXAoYXBwcm92ZWQ6IGJvb2xlYW4sIHN1YkxhYmVsOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFtcFggPSB0aGlzLm0ucHJvb2ZYICsgdGhpcy5tLnByb29mVyAqIDAuMjg7XG4gICAgY29uc3Qgc3RhbXBZID0gdGhpcy5tLmJvdHRvbVk7XG4gICAgY29uc3QgY29sb3IgPSBhcHByb3ZlZCA/IENPTE9SX0VNRVJBTEQgOiBDT0xPUl9DUklNU09OO1xuICAgIGNvbnN0IGhleCA9IGFwcHJvdmVkID8gQ09MT1JfRU1FUkFMRF9IRVggOiBDT0xPUl9DUklNU09OX0hFWDtcblxuICAgIHRoaXMuaW5rU3RhbXBHZnguY2xlYXIoKTtcbiAgICB0aGlzLmlua1N0YW1wR2Z4LmZpbGxTdHlsZSgweDA2MTAxYywgMC44OCk7XG4gICAgdGhpcy5pbmtTdGFtcEdmeC5saW5lU3R5bGUoMy41LCBjb2xvciwgMSk7XG4gICAgdGhpcy5pbmtTdGFtcEdmeC5maWxsUm91bmRlZFJlY3QoLTk2LCAtMzAsIDE5MiwgNjAsIDgpO1xuICAgIHRoaXMuaW5rU3RhbXBHZnguc3Ryb2tlUm91bmRlZFJlY3QoLTk2LCAtMzAsIDE5MiwgNjAsIDgpO1xuICAgIHRoaXMuaW5rU3RhbXBHZngubGluZVN0eWxlKDEuMiwgY29sb3IsIDAuNik7XG4gICAgdGhpcy5pbmtTdGFtcEdmeC5zdHJva2VSb3VuZGVkUmVjdCgtOTAsIC0yNCwgMTgwLCA0OCwgNSk7XG5cbiAgICB0aGlzLmlua1N0YW1wVGV4dC5zZXRUZXh0KGFwcHJvdmVkID8gJ0FQUFJPVkVEJyA6ICdSRVZJU0UgQ09QWScpLnNldENvbG9yKGhleCk7XG4gICAgdGhpcy5pbmtTdGFtcFN1YlRleHQuc2V0VGV4dChzdWJMYWJlbCkuc2V0Q29sb3IoaGV4KTtcblxuICAgIHRoaXMuaW5rU3RhbXBDb250YWluZXJcbiAgICAgIC5zZXRQb3NpdGlvbihzdGFtcFgsIHN0YW1wWSlcbiAgICAgIC5zZXRBbmdsZShhcHByb3ZlZCA/IC03IDogNSlcbiAgICAgIC5zZXRTY2FsZSgxLjQ1KVxuICAgICAgLnNldEFscGhhKDAuMSlcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuXG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuaW5rU3RhbXBDb250YWluZXIpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmlua1N0YW1wQ29udGFpbmVyLFxuICAgICAgc2NhbGVYOiB0aGlzLm0uY29tcGFjdCA/IDAuNzggOiAwLjk2LFxuICAgICAgc2NhbGVZOiB0aGlzLm0uY29tcGFjdCA/IDAuNzggOiAwLjk2LFxuICAgICAgYWxwaGE6IDEsXG4gICAgICBkdXJhdGlvbjogMTMwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduSW5rUGFydGljbGVzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMTQgKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTAuMiwgMC4yKTtcbiAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMzQsIDg4KTtcbiAgICAgIGNvbnN0IHIgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMi41LCA1LjUpO1xuICAgICAgY29uc3QgZG90ID0gdGhpcy5hZGQuY2lyY2xlKHgsIHksIHIsIGNvbG9yLCAwLjk1KS5zZXREZXB0aCg0Mik7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBkb3QsXG4gICAgICAgIHg6IHggKyBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0LFxuICAgICAgICB5OiB5ICsgTWF0aC5zaW4oYW5nbGUpICogZGlzdCxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIHNjYWxlOiAwLjIsXG4gICAgICAgIGR1cmF0aW9uOiBQaGFzZXIuTWF0aC5CZXR3ZWVuKDI4MCwgNDYwKSxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IGRvdC5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dGZWVkYmFja0Jhbm5lcihpc1N1Y2Nlc3M6IGJvb2xlYW4sIHRpdGxlOiBzdHJpbmcsIGJvZHk6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHsgY3gsIG9taXRZLCBwYW5lbFcsIGNvbXBhY3QgfSA9IHRoaXMubTtcbiAgICBjb25zdCBidyA9IHBhbmVsVztcbiAgICBjb25zdCBiaCA9IGNvbXBhY3QgPyA1NCA6IDY4O1xuICAgIGNvbnN0IGFjY2VudCA9IGlzU3VjY2VzcyA/IENPTE9SX0VNRVJBTEQgOiBDT0xPUl9DUklNU09OO1xuICAgIGNvbnN0IGhleCA9IGlzU3VjY2VzcyA/IENPTE9SX0VNRVJBTERfSEVYIDogQ09MT1JfQ1JJTVNPTl9IRVg7XG5cbiAgICB0aGlzLmZlZWRiYWNrQmcuY2xlYXIoKTtcbiAgICB0aGlzLmZlZWRiYWNrQmcuZmlsbFN0eWxlKGlzU3VjY2VzcyA/IDB4MDcyMDE5IDogMHgyNjBjMTYsIDEpO1xuICAgIHRoaXMuZmVlZGJhY2tCZy5saW5lU3R5bGUoMi41LCBhY2NlbnQsIDEpO1xuICAgIHRoaXMuZmVlZGJhY2tCZy5maWxsUm91bmRlZFJlY3QoLWJ3IC8gMiwgLWJoIC8gMiwgYncsIGJoLCAxMCk7XG4gICAgdGhpcy5mZWVkYmFja0JnLnN0cm9rZVJvdW5kZWRSZWN0KC1idyAvIDIsIC1iaCAvIDIsIGJ3LCBiaCwgMTApO1xuXG4gICAgdGhpcy5mZWVkYmFja1RpdGxlXG4gICAgICAuc2V0VGV4dCh0aXRsZSlcbiAgICAgIC5zZXRDb2xvcihoZXgpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDExIDogMTMpXG4gICAgICAuc2V0UG9zaXRpb24oLWJ3IC8gMiArIDE4LCAtYmggLyAyICsgKGNvbXBhY3QgPyAxNSA6IDE5KSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrQm9keVxuICAgICAgLnNldFRleHQoYm9keSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTIgOiAxNSlcbiAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGJ3IC0gMTQwKVxuICAgICAgLnNldFBvc2l0aW9uKC1idyAvIDIgKyAxOCwgYmggLyAyIC0gKGNvbXBhY3QgPyAxNiA6IDIxKSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrQWN0aW9uVGV4dFxuICAgICAgLnNldFRleHQoaXNTdWNjZXNzID8gJ05FWFQgLT4nIDogJ0dPVCBJVCcpXG4gICAgICAuc2V0Q29sb3IoaGV4KVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMSA6IDEyKVxuICAgICAgLnNldFBvc2l0aW9uKGJ3IC8gMiAtIDE4LCAwKTtcblxuICAgIHRoaXMuc3luY0NvbnRhaW5lclNpemUodGhpcy5mZWVkYmFja0NvbnRhaW5lciwgYncsIGJoKTtcbiAgICB0aGlzLmZlZWRiYWNrQ29udGFpbmVyLnNldFBvc2l0aW9uKGN4LCBvbWl0WSk7XG4gICAgdGhpcy5mZWVkYmFja0NvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMuaGludFRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNDb250YWluZXJTaXplKGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lciwgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb250YWluZXIuc2V0U2l6ZSh3LCBoKTtcbiAgICBpZiAoY29udGFpbmVyLmlucHV0ICYmIGNvbnRhaW5lci5pbnB1dC5oaXRBcmVhIGluc3RhbmNlb2YgUGhhc2VyLkdlb20uUmVjdGFuZ2xlKSB7XG4gICAgICBjb250YWluZXIuaW5wdXQuaGl0QXJlYS5zZXRUbygwLCAwLCB3LCBoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUb05leHRTdG9yeSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hdXRvQWR2YW5jZVRpbWVyKSB7XG4gICAgICB0aGlzLmF1dG9BZHZhbmNlVGltZXIucmVtb3ZlKGZhbHNlKTtcbiAgICAgIHRoaXMuYXV0b0FkdmFuY2VUaW1lciA9IHVuZGVmaW5lZDtcbiAgICB9XG5cbiAgICBjb25zdCBjdXJyZW50U3RvcnkgPSB0aGlzLmdldEN1cnJlbnRTdG9yeSgpO1xuICAgIGNvbnN0IG5leHRJbmRleCA9IHRoaXMuc3RvcnlJbmRleCArIDE7XG5cbiAgICBpZiAobmV4dEluZGV4ID49IFNUT1JJRVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmVkaXRpb25zQ29tcGxldGVkICs9IDE7XG4gICAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgICAgdGhpcy5zaG93RW5kT3ZlcmxheSgndmljdG9yeScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG5leHRTdG9yeSA9IFNUT1JJRVNbbmV4dEluZGV4XTtcbiAgICBpZiAobmV4dFN0b3J5LnNoaWZ0ICE9PSBjdXJyZW50U3Rvcnkuc2hpZnQpIHtcbiAgICAgIHRoaXMuc3RvcnlJbmRleCA9IG5leHRJbmRleDtcbiAgICAgIHRoaXMuZWRpdGlvbnNDb21wbGV0ZWQgPSBNYXRoLm1heCh0aGlzLmVkaXRpb25zQ29tcGxldGVkLCBjdXJyZW50U3Rvcnkuc2hpZnQpO1xuICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIHRoaXMuc2hvd1NoaWZ0Q29tcGxldGVPdmVybGF5KGN1cnJlbnRTdG9yeS5zaGlmdCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkU3RvcnkobmV4dEluZGV4KTtcbiAgfVxuXG4gIHByaXZhdGUgY29udGludWVOZXh0U2hpZnQoKTogdm9pZCB7XG4gICAgbmV3c3Jvb21BdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB0aGlzLm92ZXJsYXlDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5saXZlcyA9IE1hdGgubWluKE1BWF9MSVZFUywgdGhpcy5saXZlcyArIDEpOyAvLyBSZXN0b3JlIDEgcHJlc3MgcGFzcyBiZXR3ZWVuIHNoaWZ0c1xuICAgIHRoaXMubG9hZFN0b3J5KHRoaXMuc3RvcnlJbmRleCk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBPVkVSTEFZUyA9PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgc2hvd1RpdGxlT3ZlcmxheSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5wbGF5Q29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuaHVkQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuYnJlYWtpbmdCb3JkZXJHZnguY2xlYXIoKTtcblxuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLnNldFZpc2libGUodHJ1ZSk7XG5cbiAgICBjb25zdCB7IGN4LCBoLCB3LCBjb21wYWN0IH0gPSB0aGlzLm07XG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbih3IC0gMzIsIGNvbXBhY3QgPyA1NjAgOiA2ODApO1xuICAgIGNvbnN0IGNhcmRIID0gTWF0aC5taW4oaCAtIDMyLCBjb21wYWN0ID8gMzEwIDogNDQwKTtcblxuICAgIC8vIEFtYmllbnQgZGVjb3JhdGl2ZSBzcG90bGlnaHQgY29uZXMgb24gbGl2ZSB0aXRsZSBkZXNrXG4gICAgY29uc3QgYW1iaWVudEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYW1iaWVudEdmeC5maWxsU3R5bGUoQ09MT1JfQ1lBTiwgMC4wOCk7XG4gICAgYW1iaWVudEdmeC5maWxsVHJpYW5nbGUoY3ggLSBjYXJkVyAqIDAuNDUsIDAsIGN4IC0gY2FyZFcgKiAwLjcyLCBoLCBjeCAtIGNhcmRXICogMC4wNSwgaCk7XG4gICAgYW1iaWVudEdmeC5maWxsU3R5bGUoQ09MT1JfQU1CRVIsIDAuMDcpO1xuICAgIGFtYmllbnRHZnguZmlsbFRyaWFuZ2xlKGN4ICsgY2FyZFcgKiAwLjQ1LCAwLCBjeCArIGNhcmRXICogMC4wNSwgaCwgY3ggKyBjYXJkVyAqIDAuNzIsIGgpO1xuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5hZGQoYW1iaWVudEdmeCk7XG5cbiAgICBjb25zdCBwYW5lbCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgcGFuZWwuZmlsbFN0eWxlKDB4MGIxNTI2LCAwLjk0KTtcbiAgICBwYW5lbC5saW5lU3R5bGUoMiwgQ09MT1JfQ1lBTiwgMC43NSk7XG4gICAgcGFuZWwuZmlsbFJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBoIC8gMiAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNik7XG4gICAgcGFuZWwuc3Ryb2tlUm91bmRlZFJlY3QoY3ggLSBjYXJkVyAvIDIsIGggLyAyIC0gY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDE2KTtcbiAgICB0aGlzLm92ZXJsYXlDb250YWluZXIuYWRkKHBhbmVsKTtcblxuICAgIC8vIFRvcCBtYXN0aGVhZCBraWNrZXJcbiAgICBjb25zdCBraWNrZXIgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoY3gsIGggLyAyIC0gY2FyZEggLyAyICsgKGNvbXBhY3QgPyAyNiA6IDM4KSwgJ05FV1NST09NIFJFV1JJVEUgREVTSyBcdTIwMjIgR1JBREVTIDdcdTIwMTM4Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzExcHgnIDogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IENPTE9SX0FNQkVSX0hFWCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCB0aXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dChjeCwgaCAvIDIgLSBjYXJkSCAvIDIgKyAoY29tcGFjdCA/IDY0IDogOTIpLCAnSEVBRExJTkUgVk9JQ0VcXG5TUE9UTElHSFQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGNvbXBhY3QgPyAnMzBweCcgOiAnNDZweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIGxpbmVTcGFjaW5nOiAtNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyBTcG90bGlnaHQgbGFtcCAmIGJyZWFraW5nIGJlYWNvbiBhY2NlbnRzIGZsYW5raW5nIHRpdGxlXG4gICAgY29uc3QgbGFtcExlZnQgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKGN4IC0gY2FyZFcgKiAwLjQwLCBoIC8gMiAtIGNhcmRIIC8gMiArIChjb21wYWN0ID8gNjIgOiA5MCksICdzcG90bGlnaHRfbGFtcCcpXG4gICAgICAuc2V0U2NhbGUoY29tcGFjdCA/IDAuMjIgOiAwLjMwKTtcbiAgICBjb25zdCBiZWFjb25SaWdodCA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoY3ggKyBjYXJkVyAqIDAuNDAsIGggLyAyIC0gY2FyZEggLyAyICsgKGNvbXBhY3QgPyA2MiA6IDkwKSwgJ3RlbGV0eXBlX2ljb24nKVxuICAgICAgLnNldFNjYWxlKGNvbXBhY3QgPyAwLjIwIDogMC4yOCk7XG5cbiAgICBjb25zdCBzdWJ0aXRsZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgY3gsXG4gICAgICAgIGggLyAyICsgKGNvbXBhY3QgPyA2IDogMTApLFxuICAgICAgICAnU3dpbmcgdGhlIHNwb3RsaWdodCBiZXR3ZWVuIEFjdGl2ZSBWb2ljZSAoQWN0b3IgRmlyc3QpIGFuZCBQYXNzaXZlIFZvaWNlIChSZXN1bHQgRmlyc3QpIHRvIG1hdGNoIGVhY2ggRWRpdG9yXFwncyBCcmllZi4nLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzE0cHgnIDogJzE3cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2NiZDVlMScsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBjYXJkVyAtIDYwIH0sXG4gICAgICAgIH0sXG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBob3dUbyA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgY3gsXG4gICAgICAgIGggLyAyICsgKGNvbXBhY3QgPyA1MCA6IDY2KSxcbiAgICAgICAgJ0RyYWcgdGhlIERPRVIgdG9rZW4gYmVmb3JlIHRoZSB2ZXJiLCBhZnRlciB0aGUgdmVyYiwgb3IgaW50byBPTUlUIFx1MjAxNCB0aGVuIFNUQU1QICYgUFJJTlQhJyxcbiAgICAgICAge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogY29tcGFjdCA/ICcxMXB4JyA6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogQ09MT1JfQ1lBTl9IRVgsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBjYXJkVyAtIDU2IH0sXG4gICAgICAgIH0sXG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyBQcmltYXJ5IFN0YXJ0IENUQSBidXR0b25cbiAgICBjb25zdCBidG5ZID0gaCAvIDIgKyBjYXJkSCAvIDIgLSAoY29tcGFjdCA/IDQ0IDogNjIpO1xuICAgIGNvbnN0IGJ0blcgPSBjb21wYWN0ID8gMjIwIDogMjYwO1xuICAgIGNvbnN0IGJ0bkggPSBjb21wYWN0ID8gNDYgOiA1NDtcbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMuYWRkLmNvbnRhaW5lcihjeCwgYnRuWSk7XG4gICAgY29uc3QgYnRuQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGJ0bkJnLmZpbGxTdHlsZShDT0xPUl9FTUVSQUxELCAxKTtcbiAgICBidG5CZy5maWxsUm91bmRlZFJlY3QoLWJ0blcgLyAyLCAtYnRuSCAvIDIsIGJ0blcsIGJ0bkgsIDEwKTtcbiAgICBidG5CZy5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuNCk7XG4gICAgYnRuQmcuc3Ryb2tlUm91bmRlZFJlY3QoLWJ0blcgLyAyLCAtYnRuSCAvIDIsIGJ0blcsIGJ0bkgsIDEwKTtcblxuICAgIGNvbnN0IGJ0blR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU1RBUlQgU0hJRlQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGNvbXBhY3QgPyAnMThweCcgOiAnMjJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMwNjIwMTYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICBzdGFydEJ0bi5hZGQoW2J0bkJnLCBidG5UeHRdKTtcbiAgICBzdGFydEJ0bi5zZXRTaXplKGJ0blcsIGJ0bkgpO1xuICAgIHN0YXJ0QnRuLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBzdGFydEJ0bi5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLnN0YXJ0TmV3R2FtZSgpKTtcblxuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5hZGQoW2tpY2tlciwgdGl0bGUsIGxhbXBMZWZ0LCBiZWFjb25SaWdodCwgc3VidGl0bGUsIGhvd1RvLCBzdGFydEJ0bl0pO1xuXG4gICAgaWYgKHRoaXMuaGlnaFNjb3JlID4gMCkge1xuICAgICAgY29uc3QgaHMgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChcbiAgICAgICAgICBjeCxcbiAgICAgICAgICBoIC8gMiArIGNhcmRIIC8gMiAtIChjb21wYWN0ID8gMTIgOiAxOCksXG4gICAgICAgICAgYEJFU1QgU0NPUkU6ICR7dGhpcy5oaWdoU2NvcmV9ICBcdTIwMjIgIEJFU1QgU1RSRUFLOiAke3RoaXMuYmVzdFN0cmVha31gLFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgICBjb2xvcjogJyM5NGEzYjgnLFxuICAgICAgICAgIH0sXG4gICAgICAgIClcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLmFkZChocyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzaG93U2hpZnRDb21wbGV0ZU92ZXJsYXkoY29tcGxldGVkU2hpZnQ6IDEgfCAyIHwgMyk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3NoaWZ0X2NvbXBsZXRlJztcbiAgICB0aGlzLmJyZWFraW5nQm9yZGVyR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB0aGlzLm92ZXJsYXlDb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgIGNvbnN0IHsgY3gsIGgsIHcsIGNvbXBhY3QgfSA9IHRoaXMubTtcbiAgICBjb25zdCBjYXJkVyA9IE1hdGgubWluKHcgLSAzMiwgNTQwKTtcbiAgICBjb25zdCBjYXJkSCA9IE1hdGgubWluKGggLSAzMiwgY29tcGFjdCA/IDI3MCA6IDM0MCk7XG5cbiAgICBjb25zdCBzY3JpbSA9IHRoaXMuYWRkLnJlY3RhbmdsZShjeCwgaCAvIDIsIHcsIGgsIDB4MDUwYjE0LCAwLjcyKTtcbiAgICBjb25zdCBwYW5lbCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgcGFuZWwuZmlsbFN0eWxlKDB4MGMxODI5LCAwLjk3KTtcbiAgICBwYW5lbC5saW5lU3R5bGUoMi41LCBDT0xPUl9FTUVSQUxELCAwLjkpO1xuICAgIHBhbmVsLmZpbGxSb3VuZGVkUmVjdChjeCAtIGNhcmRXIC8gMiwgaCAvIDIgLSBjYXJkSCAvIDIsIGNhcmRXLCBjYXJkSCwgMTQpO1xuICAgIHBhbmVsLnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBoIC8gMiAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNCk7XG5cbiAgICBjb25zdCBzaGlmdE1ldGEgPSBTSElGVFNbY29tcGxldGVkU2hpZnQgLSAxXTtcbiAgICBjb25zdCBuZXh0TWV0YSA9IFNISUZUU1tNYXRoLm1pbihjb21wbGV0ZWRTaGlmdCwgU0hJRlRTLmxlbmd0aCAtIDEpXTtcblxuICAgIGNvbnN0IGJhZGdlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KGN4LCBoIC8gMiAtIGNhcmRIIC8gMiArIDM0LCAnRURJVElPTiBTRU5UIFRPIFBSRVNTIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IENPTE9SX0VNRVJBTERfSEVYLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IGhlYWRpbmcgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoY3gsIGggLyAyIC0gY2FyZEggLyAyICsgNzIsIHNoaWZ0TWV0YS5uYW1lLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGNvbXBhY3QgPyAnMjJweCcgOiAnMjhweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IGFjY3VyYWN5ID0gdGhpcy5hdHRlbXB0cyA+IDAgPyBNYXRoLnJvdW5kKCh0aGlzLnN0b3JpZXNQdWJsaXNoZWQgLyB0aGlzLmF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG4gICAgY29uc3Qgc3RhdHMgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoXG4gICAgICAgIGN4LFxuICAgICAgICBoIC8gMiAtIDQsXG4gICAgICAgIGBTQ09SRTogJHt0aGlzLnNjb3JlfSAgIFx1MjAyMiAgIEFDQ1VSQUNZOiAke2FjY3VyYWN5fSVcXG5ORVhUIFVQOiAke25leHRNZXRhLm5hbWV9XFxuKzEgUFJFU1MgUEFTUyBSRVNUT1JFRGAsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6IGNvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcsXG4gICAgICAgICAgY29sb3I6ICcjY2JkNWUxJyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgICAgbGluZVNwYWNpbmc6IDgsXG4gICAgICAgIH0sXG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBidG5ZID0gaCAvIDIgKyBjYXJkSCAvIDIgLSA0NjtcbiAgICBjb25zdCBidG4gPSB0aGlzLmFkZC5jb250YWluZXIoY3gsIGJ0blkpO1xuICAgIGNvbnN0IGJ0bkJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBidG5CZy5maWxsU3R5bGUoQ09MT1JfQ1lBTiwgMSk7XG4gICAgYnRuQmcuZmlsbFJvdW5kZWRSZWN0KC0xMjUsIC0yNCwgMjUwLCA0OCwgMTApO1xuICAgIGNvbnN0IGJ0blR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnTkVYVCBFRElUSU9OIC0+Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMwNjE1MjQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICBidG4uYWRkKFtidG5CZywgYnRuVHh0XSk7XG4gICAgYnRuLnNldFNpemUoMjUwLCA0OCk7XG4gICAgYnRuLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBidG4ub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5jb250aW51ZU5leHRTaGlmdCgpKTtcblxuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5hZGQoW3NjcmltLCBwYW5lbCwgYmFkZ2UsIGhlYWRpbmcsIHN0YXRzLCBidG5dKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0VuZE92ZXJsYXkobW9kZTogJ2dhbWVvdmVyJyB8ICd2aWN0b3J5Jyk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gbW9kZTtcbiAgICB0aGlzLmJyZWFraW5nQm9yZGVyR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5Q29udGFpbmVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB0aGlzLm92ZXJsYXlDb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgIGNvbnN0IHsgY3gsIGgsIHcsIGNvbXBhY3QgfSA9IHRoaXMubTtcbiAgICBjb25zdCBjYXJkVyA9IE1hdGgubWluKHcgLSAzMiwgNTYwKTtcbiAgICBjb25zdCBjYXJkSCA9IE1hdGgubWluKGggLSAzMiwgY29tcGFjdCA/IDI4MCA6IDM2MCk7XG4gICAgY29uc3QgaXNXaW4gPSBtb2RlID09PSAndmljdG9yeSc7XG4gICAgY29uc3QgYWNjZW50ID0gaXNXaW4gPyBDT0xPUl9FTUVSQUxEIDogQ09MT1JfQ1JJTVNPTjtcbiAgICBjb25zdCBhY2NlbnRIZXggPSBpc1dpbiA/IENPTE9SX0VNRVJBTERfSEVYIDogQ09MT1JfQ1JJTVNPTl9IRVg7XG5cbiAgICBjb25zdCBzY3JpbSA9IHRoaXMuYWRkLnJlY3RhbmdsZShjeCwgaCAvIDIsIHcsIGgsIDB4MDUwYjE0LCAwLjc4KTtcbiAgICBjb25zdCBwYW5lbCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgcGFuZWwuZmlsbFN0eWxlKDB4MGMxODI5LCAwLjk3KTtcbiAgICBwYW5lbC5saW5lU3R5bGUoMi41LCBhY2NlbnQsIDAuOSk7XG4gICAgcGFuZWwuZmlsbFJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBoIC8gMiAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNCk7XG4gICAgcGFuZWwuc3Ryb2tlUm91bmRlZFJlY3QoY3ggLSBjYXJkVyAvIDIsIGggLyAyIC0gY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDE0KTtcblxuICAgIGNvbnN0IGtpY2tlciA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgY3gsXG4gICAgICAgIGggLyAyIC0gY2FyZEggLyAyICsgMzQsXG4gICAgICAgIGlzV2luID8gJ0FMTCAzIEVESVRJT05TIFBVQkxJU0hFRCEnIDogJ1BSRVNTIEhBTFRFRCBcdTIwMjIgU0hJRlQgT1ZFUicsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogYWNjZW50SGV4LFxuICAgICAgICB9LFxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgaGVhZGluZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgY3gsXG4gICAgICAgIGggLyAyIC0gY2FyZEggLyAyICsgNzYsXG4gICAgICAgIGlzV2luID8gJ0ZST05UIFBBR0UgTUFTVEVSIScgOiAnREVBRExJTkUgTUlTU0VEJyxcbiAgICAgICAge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogY29tcGFjdCA/ICcyNnB4JyA6ICczNHB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICB9LFxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgYWNjdXJhY3kgPSB0aGlzLmF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHRoaXMuc3Rvcmllc1B1Ymxpc2hlZCAvIHRoaXMuYXR0ZW1wdHMpICogMTAwKSA6IDA7XG4gICAgY29uc3Qgc3VtbWFyeSA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgY3gsXG4gICAgICAgIGggLyAyIC0gNCxcbiAgICAgICAgYEZJTkFMIFNDT1JFOiAke3RoaXMuc2NvcmV9ICAgKEJFU1Q6ICR7dGhpcy5oaWdoU2NvcmV9KVxcblNUT1JJRVMgUFJJTlRFRDogJHt0aGlzLnN0b3JpZXNQdWJsaXNoZWR9LyR7U1RPUklFUy5sZW5ndGh9ICAgXHUyMDIyICAgQUNDVVJBQ1k6ICR7YWNjdXJhY3l9JVxcbkJFU1QgU1RSRUFLOiAke3RoaXMuYmVzdFN0cmVha31gLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiBjb21wYWN0ID8gJzEycHgnIDogJzE0cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2NiZDVlMScsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIGxpbmVTcGFjaW5nOiA4LFxuICAgICAgICB9LFxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgYnRuWSA9IGggLyAyICsgY2FyZEggLyAyIC0gNDg7XG4gICAgY29uc3QgYnRuID0gdGhpcy5hZGQuY29udGFpbmVyKGN4LCBidG5ZKTtcbiAgICBjb25zdCBidG5CZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYnRuQmcuZmlsbFN0eWxlKENPTE9SX0VNRVJBTEQsIDEpO1xuICAgIGJ0bkJnLmZpbGxSb3VuZGVkUmVjdCgtMTI1LCAtMjQsIDI1MCwgNDgsIDEwKTtcbiAgICBjb25zdCBidG5UeHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1BMQVkgQUdBSU4nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzA2MjAxNicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIGJ0bi5hZGQoW2J0bkJnLCBidG5UeHRdKTtcbiAgICBidG4uc2V0U2l6ZSgyNTAsIDQ4KTtcbiAgICBidG4uc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIGJ0bi5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLnN0YXJ0TmV3R2FtZSgpKTtcblxuICAgIHRoaXMub3ZlcmxheUNvbnRhaW5lci5hZGQoW3NjcmltLCBwYW5lbCwga2lja2VyLCBoZWFkaW5nLCBzdW1tYXJ5LCBidG5dKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IERSQVdJTkcgJiBSRVNQT05TSVZFIExBWU9VVCA9PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgdXBkYXRlTGF5b3V0KCk6IHZvaWQge1xuICAgIGNvbnN0IHtcbiAgICAgIHcsXG4gICAgICBoLFxuICAgICAgY3gsXG4gICAgICBjb21wYWN0LFxuICAgICAgaHVkSCxcbiAgICAgIHBhbmVsVyxcbiAgICAgIGJyaWVmWSxcbiAgICAgIGJyaWVmSCxcbiAgICAgIGxhbXBZLFxuICAgICAgdHJhY2tZLFxuICAgICAgc2xvdFcsXG4gICAgICBzbG90SCxcbiAgICAgIHZlcmJXLFxuICAgICAgbGVmdFgsXG4gICAgICByaWdodFgsXG4gICAgICBvbWl0WSxcbiAgICAgIG9taXRILFxuICAgICAgYm90dG9tWSxcbiAgICAgIGJvdHRvbUgsXG4gICAgICBwcm9vZlgsXG4gICAgICBwcm9vZlcsXG4gICAgICBzdGFtcEJ0blgsXG4gICAgICBzdGFtcEJ0blcsXG4gICAgfSA9IHRoaXMubTtcblxuICAgIC8vIEJhY2tncm91bmQgY292ZXIgZml0XG4gICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuYmdJbWFnZS53aWR0aDtcbiAgICBjb25zdCBzY2FsZVkgPSBoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbihjeCwgaCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuICAgIHRoaXMuZGVza1RpbnRPdmVybGF5LnNldFBvc2l0aW9uKGN4LCBoIC8gMikuc2V0U2l6ZSh3LCBoKTtcblxuICAgIC8vIERlc2sgY29mZmVlIG11ZyB2aXNpYmxlIHdoZW4gbWFyZ2lucyBhbGxvd1xuICAgIGNvbnN0IHNob3dNdWcgPSB3ID49IDEwNjAgJiYgaCA+PSA1ODA7XG4gICAgdGhpcy5jb2ZmZWVNdWcuc2V0VmlzaWJsZShzaG93TXVnKTtcbiAgICBpZiAoc2hvd011Zykge1xuICAgICAgdGhpcy5jb2ZmZWVNdWcuc2V0UG9zaXRpb24oNDgsIGggLSA1NCkuc2V0U2NhbGUoMC4zMik7XG4gICAgfVxuXG4gICAgLy8gSFVEIHBvc2l0aW9uaW5nXG4gICAgdGhpcy5odWRCZy5zZXRTaXplKHcsIGh1ZEgpO1xuICAgIGNvbnN0IGh1ZE1pZFkgPSBodWRIIC8gMjtcbiAgICB0aGlzLmh1ZEVkaXRpb25UZXh0XG4gICAgICAuc2V0UG9zaXRpb24oY29tcGFjdCA/IDU4IDogMjIsIGh1ZE1pZFkpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEyIDogMTUpO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oY3ggLSAoY29tcGFjdCA/IDY0IDogMTEwKSwgaHVkTWlkWSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTMgOiAxNik7XG4gICAgdGhpcy5odWRTdHJlYWtUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oY3ggKyAoY29tcGFjdCA/IDQyIDogNDUpLCBodWRNaWRZKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMiA6IDE1KTtcblxuICAgIGNvbnN0IG11dGVYID0gdyAtIDU0O1xuICAgIHRoaXMubXV0ZUJ0bkNvbnRhaW5lci5zZXRQb3NpdGlvbihtdXRlWCwgaHVkTWlkWSk7XG5cbiAgICBjb25zdCBzdHJpa2VzUmlnaHRYID0gbXV0ZVggLSA1ODtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuaHVkU3RyaWtlSWNvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRoaXMuaHVkU3RyaWtlSWNvbnNbaV0uc2V0UG9zaXRpb24oc3RyaWtlc1JpZ2h0WCAtIChNQVhfTElWRVMgLSAxIC0gaSkgKiAyMCwgaHVkTWlkWSk7XG4gICAgfVxuICAgIHRoaXMuaHVkU3RyaWtlc0xhYmVsXG4gICAgICAuc2V0UG9zaXRpb24oc3RyaWtlc1JpZ2h0WCAtIE1BWF9MSVZFUyAqIDIwIC0gNCwgaHVkTWlkWSlcbiAgICAgIC5zZXRWaXNpYmxlKCFjb21wYWN0KTtcblxuICAgIC8vIEJyaWVmIGJhbm5lciBwb3NpdGlvbmluZ1xuICAgIGNvbnN0IGJyaWVmTGVmdCA9IGN4IC0gcGFuZWxXIC8gMjtcbiAgICBjb25zdCBicmllZlRvcCA9IGJyaWVmWSAtIGJyaWVmSCAvIDI7XG4gICAgdGhpcy5kZXNrVGFnVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKGJyaWVmTGVmdCArIDIyLCBicmllZlRvcCArIChjb21wYWN0ID8gMTcgOiAyMikpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEwIDogMTIpO1xuICAgIHRoaXMuZ29hbFRhZ1RleHRcbiAgICAgIC5zZXRQb3NpdGlvbihicmllZkxlZnQgKyAoY29tcGFjdCA/IDEzMCA6IDE1NCksIGJyaWVmVG9wICsgKGNvbXBhY3QgPyAxNyA6IDIyKSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTEgOiAxMyk7XG4gICAgdGhpcy5icmllZkJvZHlUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oYnJpZWZMZWZ0ICsgMTgsIGJyaWVmWSArIChjb21wYWN0ID8gMTAgOiAxNCkpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEzIDogMTgpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChwYW5lbFcgLSAzNik7XG5cbiAgICBjb25zdCBicmllZlJpZ2h0ID0gY3ggKyBwYW5lbFcgLyAyO1xuICAgIHRoaXMuYnJlYWtpbmdUaW1lclRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihicmllZlJpZ2h0IC0gMTYsIGJyaWVmVG9wICsgKGNvbXBhY3QgPyAxNyA6IDIyKSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTIgOiAxNCk7XG4gICAgdGhpcy5icmVha2luZ0xhYmVsXG4gICAgICAuc2V0UG9zaXRpb24oYnJpZWZSaWdodCAtIChjb21wYWN0ID8gNzIgOiA4NCksIGJyaWVmVG9wICsgKGNvbXBhY3QgPyAxNyA6IDIyKSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTAgOiAxMik7XG4gICAgdGhpcy5icmVha2luZ0JlYWNvblxuICAgICAgLnNldFBvc2l0aW9uKGJyaWVmUmlnaHQgLSAoY29tcGFjdCA/IDE3NCA6IDIwNCksIGJyaWVmVG9wICsgKGNvbXBhY3QgPyAxNyA6IDIyKSlcbiAgICAgIC5zZXRTY2FsZShjb21wYWN0ID8gMC4xIDogMC4xNCk7XG5cbiAgICB0aGlzLmJyZWFraW5nQmFyQmcuc2V0UG9zaXRpb24oYnJpZWZMZWZ0ICsgOCwgYnJpZWZZICsgYnJpZWZIIC8gMiAtIDQpLnNldFNpemUocGFuZWxXIC0gMTYsIDQpO1xuICAgIHRoaXMuYnJlYWtpbmdCYXJGaWxsLnNldFBvc2l0aW9uKGJyaWVmTGVmdCArIDgsIGJyaWVmWSArIGJyaWVmSCAvIDIgLSA0KTtcblxuICAgIC8vIFNwb3RsaWdodCBsYW1wXG4gICAgdGhpcy5zcG90bGlnaHRMYW1wLnNldFBvc2l0aW9uKGxlZnRYLCBsYW1wWSkuc2V0U2NhbGUoY29tcGFjdCA/IDAuMiA6IDAuMyk7XG5cbiAgICAvLyBTbG90IGxhYmVscyAmIHpvbmVzXG4gICAgdGhpcy5sZWZ0U2xvdExhYmVsXG4gICAgICAuc2V0UG9zaXRpb24obGVmdFgsIHRyYWNrWSAtIHNsb3RIIC8gMiAtIChjb21wYWN0ID8gNCA6IDcpKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMCA6IDExKTtcbiAgICB0aGlzLmxlZnRTbG90Wm9uZS5zZXRQb3NpdGlvbihsZWZ0WCwgdHJhY2tZKS5zZXRTaXplKHNsb3RXLCBzbG90SCk7XG5cbiAgICB0aGlzLnZlcmJUYWdUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oY3gsIHRyYWNrWSAtIHNsb3RIIC8gMiArIChjb21wYWN0ID8gNSA6IDgpKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyA5IDogMTApO1xuICAgIHRoaXMudmVyYk1haW5UZXh0XG4gICAgICAuc2V0UG9zaXRpb24oY3gsIHRyYWNrWSArIChjb21wYWN0ID8gNSA6IDcpKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxNiA6IDIxKTtcblxuICAgIHRoaXMucmlnaHRTbG90TGFiZWxcbiAgICAgIC5zZXRQb3NpdGlvbihyaWdodFgsIHRyYWNrWSAtIHNsb3RIIC8gMiAtIChjb21wYWN0ID8gNCA6IDcpKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMCA6IDExKTtcbiAgICB0aGlzLnJpZ2h0U2xvdEVtcHR5VGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHJpZ2h0WCwgdHJhY2tZKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMCA6IDEyKTtcbiAgICB0aGlzLnJpZ2h0U2xvdFpvbmUuc2V0UG9zaXRpb24ocmlnaHRYLCB0cmFja1kpLnNldFNpemUoc2xvdFcsIHNsb3RIKTtcblxuICAgIC8vIE9taXQgdHJheSAmIGhpbnQgdGV4dFxuICAgIHRoaXMub21pdFRyYXlMYWJlbFxuICAgICAgLnNldFBvc2l0aW9uKHJpZ2h0WCwgb21pdFkgLSAoY29tcGFjdCA/IDcgOiAxMCkpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEwIDogMTEpO1xuICAgIHRoaXMub21pdFRyYXlTdWJMYWJlbFxuICAgICAgLnNldFBvc2l0aW9uKHJpZ2h0WCwgb21pdFkgKyAoY29tcGFjdCA/IDggOiAxMSkpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEwIDogMTIpXG4gICAgICAuc2V0VmlzaWJsZSh0aGlzLmN1cnJlbnRWb2ljZSAhPT0gJ3Bhc3NpdmVfb21pdCcpO1xuICAgIHRoaXMub21pdFRyYXlab25lLnNldFBvc2l0aW9uKHJpZ2h0WCwgb21pdFkpLnNldFNpemUoc2xvdFcsIG9taXRIKTtcblxuICAgIHRoaXMuaGludFRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihsZWZ0WCwgb21pdFkpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDExIDogMTMpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChzbG90VyArIDQwKTtcblxuICAgIC8vIFRva2VuIGhpdCBzaXplcyAmIHRleHQgc2NhbGluZ1xuICAgIGNvbnN0IHRva1cgPSBzbG90VyAtIDEyO1xuICAgIGNvbnN0IHRva0ggPSBzbG90SCAtIDEwO1xuICAgIHRoaXMuc3luY0NvbnRhaW5lclNpemUodGhpcy5kb2VyVG9rZW4sIHRva1csIHRva0gpO1xuICAgIHRoaXMuc3luY0NvbnRhaW5lclNpemUodGhpcy5yZWNlaXZlclRva2VuLCB0b2tXLCB0b2tIKTtcbiAgICB0aGlzLmRvZXJUb2tlblJvbGUuc2V0UG9zaXRpb24oMCwgLXRva0ggKiAwLjI0KS5zZXRGb250U2l6ZShjb21wYWN0ID8gOSA6IDEwKTtcbiAgICB0aGlzLmRvZXJUb2tlblRleHQuc2V0UG9zaXRpb24oMCwgdG9rSCAqIDAuMTQpLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxNCA6IDE4KTtcbiAgICB0aGlzLnJlY2VpdmVyVG9rZW5Sb2xlLnNldFBvc2l0aW9uKDAsIC10b2tIICogMC4yNCkuc2V0Rm9udFNpemUoY29tcGFjdCA/IDkgOiAxMCk7XG4gICAgdGhpcy5yZWNlaXZlclRva2VuVGV4dC5zZXRQb3NpdGlvbigwLCB0b2tIICogMC4xNCkuc2V0Rm9udFNpemUoY29tcGFjdCA/IDE0IDogMTgpO1xuXG4gICAgLy8gQm90dG9tIHByb29mICYgc3RhbXAgYnV0dG9uXG4gICAgdGhpcy5wcm9vZlZvaWNlQmFkZ2VcbiAgICAgIC5zZXRQb3NpdGlvbihwcm9vZlggLSBwcm9vZlcgLyAyICsgMTYsIGJvdHRvbVkgLSBib3R0b21IICogMC4yNClcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gOSA6IDExKTtcbiAgICB0aGlzLnByb29mSGVhZGxpbmVUZXh0XG4gICAgICAuc2V0UG9zaXRpb24ocHJvb2ZYIC0gcHJvb2ZXIC8gMiArIDE2LCBib3R0b21ZICsgYm90dG9tSCAqIDAuMTQpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDE0IDogMjApXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChwcm9vZlcgLSAzMik7XG5cbiAgICB0aGlzLnN0YW1wQnRuQ29udGFpbmVyLnNldFBvc2l0aW9uKHN0YW1wQnRuWCwgYm90dG9tWSk7XG4gICAgdGhpcy5zeW5jQ29udGFpbmVyU2l6ZSh0aGlzLnN0YW1wQnRuQ29udGFpbmVyLCBzdGFtcEJ0blcsIGJvdHRvbUgpO1xuICAgIHRoaXMuc3RhbXBCdG5JY29uXG4gICAgICAuc2V0UG9zaXRpb24oLXN0YW1wQnRuVyAqIDAuMzEsIDApXG4gICAgICAuc2V0U2NhbGUoY29tcGFjdCA/IDAuMTggOiAwLjI1KTtcbiAgICB0aGlzLnN0YW1wQnRuVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHN0YW1wQnRuVyAqIDAuMTIsIDApXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEzIDogMTcpO1xuXG4gICAgLy8gUmVkcmF3IGFsbCBwcm9jZWR1cmFsIHZlY3RvciBmcmFtZXNcbiAgICB0aGlzLmRyYXdCcmllZkJhbm5lcigpO1xuICAgIHRoaXMuZHJhd1Nsb3RzQW5kVHJheXMoKTtcbiAgICB0aGlzLmRyYXdUb2tlbnMoKTtcbiAgICB0aGlzLmRyYXdQcm9vZkFuZFN0YW1wQnRuKCk7XG5cbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmdUb2tlbikge1xuICAgICAgdGhpcy5zbmFwVG9rZW5zVG9Wb2ljZSh0aGlzLmN1cnJlbnRWb2ljZSwgZmFsc2UpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5zaG93VGl0bGVPdmVybGF5KCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3NoaWZ0X2NvbXBsZXRlJykge1xuICAgICAgY29uc3QgY29tcGxldGVkID0gTWF0aC5tYXgoMSwgdGhpcy5nZXRDdXJyZW50U3RvcnkoKS5zaGlmdCAtIDEpIGFzIDEgfCAyIHwgMztcbiAgICAgIHRoaXMuc2hvd1NoaWZ0Q29tcGxldGVPdmVybGF5KGNvbXBsZXRlZCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICB0aGlzLnNob3dFbmRPdmVybGF5KHRoaXMuc2NyZWVuKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzdG9yeSA9IHRoaXMuZ2V0Q3VycmVudFN0b3J5KCk7XG4gICAgY29uc3Qgc3RvcnlJblNoaWZ0ID0gKHRoaXMuc3RvcnlJbmRleCAlIDYpICsgMTtcbiAgICB0aGlzLmh1ZEVkaXRpb25UZXh0LnNldFRleHQoYEVESVRJT04gJHtzdG9yeS5zaGlmdH0gXHUyMDIyIFNUT1JZICR7c3RvcnlJblNoaWZ0fS82YCk7XG4gICAgdGhpcy5odWRTY29yZVRleHQuc2V0VGV4dChgU0NPUkUgJHt0aGlzLnNjb3JlfWApO1xuICAgIHRoaXMuaHVkU3RyZWFrVGV4dC5zZXRUZXh0KGBTVFJFQUsgeCR7dGhpcy5zdHJlYWt9YCk7XG4gICAgdGhpcy5odWRTdHJlYWtUZXh0LnNldENvbG9yKHRoaXMuc3RyZWFrID49IDMgPyBDT0xPUl9BTUJFUl9IRVggOiBDT0xPUl9DWUFOX0hFWCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuaHVkU3RyaWtlSWNvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IGkgPCB0aGlzLmxpdmVzO1xuICAgICAgdGhpcy5odWRTdHJpa2VJY29uc1tpXS5zZXRGaWxsU3R5bGUoYWN0aXZlID8gQ09MT1JfRU1FUkFMRCA6IDB4MzM0MTU1LCBhY3RpdmUgPyAxIDogMC41NSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QnJpZWZCYW5uZXIoKTogdm9pZCB7XG4gICAgY29uc3QgeyBjeCwgcGFuZWxXLCBicmllZlksIGJyaWVmSCwgY29tcGFjdCB9ID0gdGhpcy5tO1xuICAgIGNvbnN0IHN0b3J5ID0gdGhpcy5nZXRDdXJyZW50U3RvcnkoKTtcbiAgICBjb25zdCBsZWZ0ID0gY3ggLSBwYW5lbFcgLyAyO1xuICAgIGNvbnN0IHRvcCA9IGJyaWVmWSAtIGJyaWVmSCAvIDI7XG4gICAgY29uc3QgYWNjZW50ID0gc3RvcnkuaXNCcmVha2luZyA/IENPTE9SX0NSSU1TT04gOiBDT0xPUl9DWUFOO1xuXG4gICAgdGhpcy5icmllZkJnLmNsZWFyKCk7XG4gICAgdGhpcy5icmllZkJnLmZpbGxTdHlsZShDT0xPUl9TTEFURV9DQVJELCAwLjk0KTtcbiAgICB0aGlzLmJyaWVmQmcubGluZVN0eWxlKDIsIGFjY2VudCwgc3RvcnkuaXNCcmVha2luZyA/IDAuOTUgOiAwLjY1KTtcbiAgICB0aGlzLmJyaWVmQmcuZmlsbFJvdW5kZWRSZWN0KGxlZnQsIHRvcCwgcGFuZWxXLCBicmllZkgsIDEwKTtcbiAgICB0aGlzLmJyaWVmQmcuc3Ryb2tlUm91bmRlZFJlY3QobGVmdCwgdG9wLCBwYW5lbFcsIGJyaWVmSCwgMTApO1xuICAgIC8vIExlZnQgYWNjZW50IHN0cmlwZVxuICAgIHRoaXMuYnJpZWZCZy5maWxsU3R5bGUoYWNjZW50LCAxKTtcbiAgICB0aGlzLmJyaWVmQmcuZmlsbFJvdW5kZWRSZWN0KGxlZnQsIHRvcCwgNiwgYnJpZWZILCB7IHRsOiAxMCwgYmw6IDEwLCB0cjogMCwgYnI6IDAgfSk7XG5cbiAgICAvLyBEZXNrIHRhZyBwaWxsXG4gICAgY29uc3QgdGFnVyA9IGNvbXBhY3QgPyA5OCA6IDEyMDtcbiAgICBjb25zdCB0YWdIID0gY29tcGFjdCA/IDE4IDogMjI7XG4gICAgdGhpcy5kZXNrVGFnQmcuY2xlYXIoKTtcbiAgICB0aGlzLmRlc2tUYWdCZy5maWxsU3R5bGUoc3RvcnkuaXNCcmVha2luZyA/IENPTE9SX0NSSU1TT04gOiBDT0xPUl9DWUFOLCAwLjk1KTtcbiAgICB0aGlzLmRlc2tUYWdCZy5maWxsUm91bmRlZFJlY3QobGVmdCArIDE2LCB0b3AgKyAoY29tcGFjdCA/IDggOiAxMSksIHRhZ1csIHRhZ0gsIDQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U2xvdHNBbmRUcmF5cygpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN4LCBsZWZ0WCwgcmlnaHRYLCB0cmFja1ksIG9taXRZLCBzbG90Vywgc2xvdEgsIHZlcmJXLCBvbWl0SCB9ID0gdGhpcy5tO1xuICAgIGNvbnN0IGlzQWN0aXZlID0gdGhpcy5jdXJyZW50Vm9pY2UgPT09ICdhY3RpdmUnO1xuICAgIGNvbnN0IGxlZnRBY2NlbnQgPSBpc0FjdGl2ZSA/IENPTE9SX0NZQU4gOiBDT0xPUl9BTUJFUjtcblxuICAgIC8vIExlZnQgc2xvdCAoU3BvdGxpZ2h0IFN1YmplY3QpXG4gICAgY29uc3QgbGVmdEhvdmVyID0gdGhpcy5ob3ZlcmVkRHJvcCA9PT0gJ2FjdGl2ZSc7XG4gICAgdGhpcy5sZWZ0U2xvdEdmeC5jbGVhcigpO1xuICAgIHRoaXMubGVmdFNsb3RHZnguZmlsbFN0eWxlKDB4MGIxNjI4LCAwLjkpO1xuICAgIHRoaXMubGVmdFNsb3RHZngubGluZVN0eWxlKGxlZnRIb3ZlciA/IDMgOiAyLCBsZWZ0QWNjZW50LCBsZWZ0SG92ZXIgPyAxIDogMC44NSk7XG4gICAgdGhpcy5sZWZ0U2xvdEdmeC5maWxsUm91bmRlZFJlY3QobGVmdFggLSBzbG90VyAvIDIsIHRyYWNrWSAtIHNsb3RIIC8gMiwgc2xvdFcsIHNsb3RILCAxMCk7XG4gICAgdGhpcy5sZWZ0U2xvdEdmeC5zdHJva2VSb3VuZGVkUmVjdChsZWZ0WCAtIHNsb3RXIC8gMiwgdHJhY2tZIC0gc2xvdEggLyAyLCBzbG90Vywgc2xvdEgsIDEwKTtcblxuICAgIC8vIENlbnRlciBWZXJiIEVuZ2luZVxuICAgIHRoaXMudmVyYkJveEdmeC5jbGVhcigpO1xuICAgIHRoaXMudmVyYkJveEdmeC5maWxsU3R5bGUoMHgxMDIwMzYsIDAuOTYpO1xuICAgIHRoaXMudmVyYkJveEdmeC5saW5lU3R5bGUoMiwgaXNBY3RpdmUgPyBDT0xPUl9DWUFOIDogQ09MT1JfQU1CRVIsIDAuNzUpO1xuICAgIHRoaXMudmVyYkJveEdmeC5maWxsUm91bmRlZFJlY3QoY3ggLSB2ZXJiVyAvIDIsIHRyYWNrWSAtIHNsb3RIIC8gMiwgdmVyYlcsIHNsb3RILCAxMCk7XG4gICAgdGhpcy52ZXJiQm94R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gdmVyYlcgLyAyLCB0cmFja1kgLSBzbG90SCAvIDIsIHZlcmJXLCBzbG90SCwgMTApO1xuXG4gICAgLy8gUmlnaHQgc2xvdCAoT2JqZWN0IC8gQnktUGhyYXNlKVxuICAgIGNvbnN0IHJpZ2h0SG92ZXIgPSB0aGlzLmhvdmVyZWREcm9wID09PSAncGFzc2l2ZV9ieSc7XG4gICAgdGhpcy5yaWdodFNsb3RHZnguY2xlYXIoKTtcbiAgICB0aGlzLnJpZ2h0U2xvdEdmeC5maWxsU3R5bGUoMHgwYjE2MjgsIDAuODQpO1xuICAgIHRoaXMucmlnaHRTbG90R2Z4LmxpbmVTdHlsZShyaWdodEhvdmVyID8gMyA6IDEuNSwgcmlnaHRIb3ZlciA/IENPTE9SX0FNQkVSIDogQ09MT1JfU0xBVEVfQk9SREVSLCAwLjkpO1xuICAgIHRoaXMucmlnaHRTbG90R2Z4LmZpbGxSb3VuZGVkUmVjdChyaWdodFggLSBzbG90VyAvIDIsIHRyYWNrWSAtIHNsb3RIIC8gMiwgc2xvdFcsIHNsb3RILCAxMCk7XG4gICAgdGhpcy5yaWdodFNsb3RHZnguc3Ryb2tlUm91bmRlZFJlY3QocmlnaHRYIC0gc2xvdFcgLyAyLCB0cmFja1kgLSBzbG90SCAvIDIsIHNsb3RXLCBzbG90SCwgMTApO1xuXG4gICAgLy8gT21pdCBBY3RvciBUcmF5XG4gICAgY29uc3Qgb21pdEhvdmVyID0gdGhpcy5ob3ZlcmVkRHJvcCA9PT0gJ3Bhc3NpdmVfb21pdCc7XG4gICAgY29uc3Qgb21pdEFjdGl2ZSA9IHRoaXMuY3VycmVudFZvaWNlID09PSAncGFzc2l2ZV9vbWl0JztcbiAgICB0aGlzLm9taXRUcmF5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vbWl0VHJheUdmeC5maWxsU3R5bGUob21pdEFjdGl2ZSA/IDB4MjYxZDEwIDogMHgwYzE1MjIsIDAuODgpO1xuICAgIHRoaXMub21pdFRyYXlHZngubGluZVN0eWxlKFxuICAgICAgb21pdEhvdmVyIHx8IG9taXRBY3RpdmUgPyAyLjUgOiAxLjUsXG4gICAgICBvbWl0SG92ZXIgfHwgb21pdEFjdGl2ZSA/IENPTE9SX0FNQkVSIDogMHg0NzU1NjksXG4gICAgICBvbWl0SG92ZXIgfHwgb21pdEFjdGl2ZSA/IDAuOTUgOiAwLjcsXG4gICAgKTtcbiAgICB0aGlzLm9taXRUcmF5R2Z4LmZpbGxSb3VuZGVkUmVjdChyaWdodFggLSBzbG90VyAvIDIsIG9taXRZIC0gb21pdEggLyAyLCBzbG90Vywgb21pdEgsIDEwKTtcbiAgICB0aGlzLm9taXRUcmF5R2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHJpZ2h0WCAtIHNsb3RXIC8gMiwgb21pdFkgLSBvbWl0SCAvIDIsIHNsb3RXLCBvbWl0SCwgMTApO1xuXG4gICAgdGhpcy5vbWl0VHJheVN1YkxhYmVsLnNldFZpc2libGUoIW9taXRBY3RpdmUpO1xuICAgIHRoaXMub21pdFRyYXlMYWJlbC5zZXRWaXNpYmxlKCFvbWl0QWN0aXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Rva2VucygpOiB2b2lkIHtcbiAgICBjb25zdCB0b2tXID0gdGhpcy5tLnNsb3RXIC0gMTI7XG4gICAgY29uc3QgdG9rSCA9IHRoaXMubS5zbG90SCAtIDEwO1xuXG4gICAgLy8gRG9lciB0b2tlblxuICAgIHRoaXMuZG9lclRva2VuQmcuY2xlYXIoKTtcbiAgICB0aGlzLmRvZXJUb2tlbkJnLmZpbGxTdHlsZSgweDBmMjc0MCwgMC45OCk7XG4gICAgdGhpcy5kb2VyVG9rZW5CZy5saW5lU3R5bGUoMi41LCBDT0xPUl9DWUFOLCAxKTtcbiAgICB0aGlzLmRvZXJUb2tlbkJnLmZpbGxSb3VuZGVkUmVjdCgtdG9rVyAvIDIsIC10b2tIIC8gMiwgdG9rVywgdG9rSCwgOCk7XG4gICAgdGhpcy5kb2VyVG9rZW5CZy5zdHJva2VSb3VuZGVkUmVjdCgtdG9rVyAvIDIsIC10b2tIIC8gMiwgdG9rVywgdG9rSCwgOCk7XG4gICAgLy8gU3VidGxlIGdyaXAgZG90cyBvbiBsZWZ0IGVkZ2VcbiAgICB0aGlzLmRvZXJUb2tlbkJnLmZpbGxTdHlsZShDT0xPUl9DWUFOLCAwLjYpO1xuICAgIGZvciAobGV0IGR5ID0gLTEwOyBkeSA8PSAxMDsgZHkgKz0gMTApIHtcbiAgICAgIHRoaXMuZG9lclRva2VuQmcuZmlsbENpcmNsZSgtdG9rVyAvIDIgKyAxMSwgZHksIDIpO1xuICAgIH1cblxuICAgIC8vIFJlY2VpdmVyIHRva2VuXG4gICAgdGhpcy5yZWNlaXZlclRva2VuQmcuY2xlYXIoKTtcbiAgICB0aGlzLnJlY2VpdmVyVG9rZW5CZy5maWxsU3R5bGUoMHgyODFlMTIsIDAuOTgpO1xuICAgIHRoaXMucmVjZWl2ZXJUb2tlbkJnLmxpbmVTdHlsZSgyLjUsIENPTE9SX0FNQkVSLCAxKTtcbiAgICB0aGlzLnJlY2VpdmVyVG9rZW5CZy5maWxsUm91bmRlZFJlY3QoLXRva1cgLyAyLCAtdG9rSCAvIDIsIHRva1csIHRva0gsIDgpO1xuICAgIHRoaXMucmVjZWl2ZXJUb2tlbkJnLnN0cm9rZVJvdW5kZWRSZWN0KC10b2tXIC8gMiwgLXRva0ggLyAyLCB0b2tXLCB0b2tILCA4KTtcbiAgICB0aGlzLnJlY2VpdmVyVG9rZW5CZy5maWxsU3R5bGUoQ09MT1JfQU1CRVIsIDAuNik7XG4gICAgZm9yIChsZXQgZHkgPSAtMTA7IGR5IDw9IDEwOyBkeSArPSAxMCkge1xuICAgICAgdGhpcy5yZWNlaXZlclRva2VuQmcuZmlsbENpcmNsZSgtdG9rVyAvIDIgKyAxMSwgZHksIDIpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Byb29mQW5kU3RhbXBCdG4oKTogdm9pZCB7XG4gICAgY29uc3QgeyBwcm9vZlgsIHByb29mVywgYm90dG9tWSwgYm90dG9tSCwgc3RhbXBCdG5XIH0gPSB0aGlzLm07XG4gICAgY29uc3QgaXNBY3RpdmUgPSB0aGlzLmN1cnJlbnRWb2ljZSA9PT0gJ2FjdGl2ZSc7XG4gICAgY29uc3QgYWNjZW50ID0gaXNBY3RpdmUgPyBDT0xPUl9DWUFOIDogQ09MT1JfQU1CRVI7XG5cbiAgICB0aGlzLnByb29mQmcuY2xlYXIoKTtcbiAgICB0aGlzLnByb29mQmcuZmlsbFN0eWxlKENPTE9SX1NMQVRFX0RBUkssIDAuOTUpO1xuICAgIHRoaXMucHJvb2ZCZy5saW5lU3R5bGUoMiwgYWNjZW50LCAwLjg1KTtcbiAgICB0aGlzLnByb29mQmcuZmlsbFJvdW5kZWRSZWN0KHByb29mWCAtIHByb29mVyAvIDIsIGJvdHRvbVkgLSBib3R0b21IIC8gMiwgcHJvb2ZXLCBib3R0b21ILCAxMCk7XG4gICAgdGhpcy5wcm9vZkJnLnN0cm9rZVJvdW5kZWRSZWN0KHByb29mWCAtIHByb29mVyAvIDIsIGJvdHRvbVkgLSBib3R0b21IIC8gMiwgcHJvb2ZXLCBib3R0b21ILCAxMCk7XG5cbiAgICB0aGlzLnN0YW1wQnRuQmcuY2xlYXIoKTtcbiAgICB0aGlzLnN0YW1wQnRuQmcuZmlsbFN0eWxlKENPTE9SX0VNRVJBTEQsIDEpO1xuICAgIHRoaXMuc3RhbXBCdG5CZy5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIDAuNDUpO1xuICAgIHRoaXMuc3RhbXBCdG5CZy5maWxsUm91bmRlZFJlY3QoLXN0YW1wQnRuVyAvIDIsIC1ib3R0b21IIC8gMiwgc3RhbXBCdG5XLCBib3R0b21ILCAxMCk7XG4gICAgdGhpcy5zdGFtcEJ0bkJnLnN0cm9rZVJvdW5kZWRSZWN0KC1zdGFtcEJ0blcgLyAyLCAtYm90dG9tSCAvIDIsIHN0YW1wQnRuVywgYm90dG9tSCwgMTApO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHluYW1pY1Nwb3RsaWdodEFuZEZ1bGNydW0oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IHsgY3gsIGxhbXBZLCBsZWZ0WCwgcmlnaHRYLCB0cmFja1ksIHNsb3RXLCBzbG90SCwgY29tcGFjdCB9ID0gdGhpcy5tO1xuICAgIGNvbnN0IGlzQWN0aXZlID0gdGhpcy5jdXJyZW50Vm9pY2UgPT09ICdhY3RpdmUnO1xuICAgIGNvbnN0IGJlYW1Db2xvciA9IGlzQWN0aXZlID8gQ09MT1JfQ1lBTiA6IENPTE9SX0FNQkVSO1xuXG4gICAgLy8gU21vb3RobHkgdHJhY2sgc3BvdGxpZ2h0IGJlYW0gWFxuICAgIHRoaXMuc3BvdGxpZ2h0Q3VycmVudFggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5zcG90bGlnaHRDdXJyZW50WCwgdGhpcy5zcG90bGlnaHRUYXJnZXRYLCAwLjE2KTtcbiAgICBjb25zdCBkeCA9IHRoaXMuc3BvdGxpZ2h0Q3VycmVudFggLSBsZWZ0WDtcbiAgICBjb25zdCBsYW1wUm90ID0gUGhhc2VyLk1hdGguQ2xhbXAoLWR4ICogMC4wMDE0LCAtMC40MiwgMC40Mik7XG4gICAgdGhpcy5zcG90bGlnaHRMYW1wLnNldFJvdGF0aW9uKGxhbXBSb3QpO1xuXG4gICAgY29uc3QgcHVsc2UgPSAwLjkyICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMy40KSAqIDAuMDg7XG4gICAgY29uc3Qgb3JpZ2luWCA9IGxlZnRYO1xuICAgIGNvbnN0IG9yaWdpblkgPSBsYW1wWSArIChjb21wYWN0ID8gMTQgOiAyMik7XG4gICAgY29uc3QgYmVhbUJvdHRvbVkgPSB0cmFja1kgKyBzbG90SCAqIDAuNjI7XG4gICAgY29uc3Qgc3ByZWFkID0gc2xvdFcgKiAwLjY4O1xuXG4gICAgdGhpcy5zcG90bGlnaHRHZnguY2xlYXIoKTtcbiAgICAvLyBPdXRlciBzb2Z0IHZvbHVtZXRyaWMgY29uZVxuICAgIHRoaXMuc3BvdGxpZ2h0R2Z4LmZpbGxTdHlsZShiZWFtQ29sb3IsIDAuMTIgKiBwdWxzZSk7XG4gICAgdGhpcy5zcG90bGlnaHRHZnguZmlsbFRyaWFuZ2xlKFxuICAgICAgb3JpZ2luWCxcbiAgICAgIG9yaWdpblksXG4gICAgICB0aGlzLnNwb3RsaWdodEN1cnJlbnRYIC0gc3ByZWFkICogMS4xNSxcbiAgICAgIGJlYW1Cb3R0b21ZLFxuICAgICAgdGhpcy5zcG90bGlnaHRDdXJyZW50WCArIHNwcmVhZCAqIDEuMTUsXG4gICAgICBiZWFtQm90dG9tWSxcbiAgICApO1xuICAgIC8vIElubmVyIGJyaWdodCBjb3JlIGNvbmVcbiAgICB0aGlzLnNwb3RsaWdodEdmeC5maWxsU3R5bGUoYmVhbUNvbG9yLCAwLjE2ICogcHVsc2UpO1xuICAgIHRoaXMuc3BvdGxpZ2h0R2Z4LmZpbGxUcmlhbmdsZShcbiAgICAgIG9yaWdpblgsXG4gICAgICBvcmlnaW5ZLFxuICAgICAgdGhpcy5zcG90bGlnaHRDdXJyZW50WCAtIHNwcmVhZCAqIDAuNzIsXG4gICAgICBiZWFtQm90dG9tWSxcbiAgICAgIHRoaXMuc3BvdGxpZ2h0Q3VycmVudFggKyBzcHJlYWQgKiAwLjcyLFxuICAgICAgYmVhbUJvdHRvbVksXG4gICAgKTtcbiAgICAvLyBGbG9vciBsaWdodCBwb29sIGVsbGlwc2VcbiAgICB0aGlzLnNwb3RsaWdodEdmeC5maWxsU3R5bGUoYmVhbUNvbG9yLCAwLjE1ICogcHVsc2UpO1xuICAgIHRoaXMuc3BvdGxpZ2h0R2Z4LmZpbGxFbGxpcHNlKHRoaXMuc3BvdGxpZ2h0Q3VycmVudFgsIHRyYWNrWSArIDYsIHNsb3RXICogMS4yNCwgc2xvdEggKiAxLjM4KTtcblxuICAgIC8vIEJhbGFuY2UgU2NhbGUgRnVsY3J1bSBCZWFtIHVuZGVybmVhdGggdGhlIHNsb3RzXG4gICAgdGhpcy5mdWxjcnVtQW5nbGUgPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5mdWxjcnVtQW5nbGUsIHRoaXMudGFyZ2V0RnVsY3J1bUFuZ2xlLCAwLjE0KTtcbiAgICBjb25zdCByYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZCh0aGlzLmZ1bGNydW1BbmdsZSk7XG4gICAgY29uc3QgYmVhbVkgPSB0cmFja1kgKyBzbG90SCAvIDIgKyAoY29tcGFjdCA/IDEwIDogMTYpO1xuICAgIGNvbnN0IGhhbGZMZW4gPSAocmlnaHRYIC0gbGVmdFgpICogMC41MjtcbiAgICBjb25zdCB4MSA9IGN4IC0gTWF0aC5jb3MocmFkKSAqIGhhbGZMZW47XG4gICAgY29uc3QgeTEgPSBiZWFtWSAtIE1hdGguc2luKHJhZCkgKiBoYWxmTGVuO1xuICAgIGNvbnN0IHgyID0gY3ggKyBNYXRoLmNvcyhyYWQpICogaGFsZkxlbjtcbiAgICBjb25zdCB5MiA9IGJlYW1ZICsgTWF0aC5zaW4ocmFkKSAqIGhhbGZMZW47XG5cbiAgICB0aGlzLmZ1bGNydW1HZnguY2xlYXIoKTtcbiAgICAvLyBGdWxjcnVtIHBpdm90IHRyaWFuZ2xlXG4gICAgdGhpcy5mdWxjcnVtR2Z4LmZpbGxTdHlsZShiZWFtQ29sb3IsIDAuODUpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5maWxsVHJpYW5nbGUoY3gsIGJlYW1ZICsgMiwgY3ggLSAxNCwgYmVhbVkgKyAyMiwgY3ggKyAxNCwgYmVhbVkgKyAyMik7XG4gICAgLy8gTWV0YWxsaWMgYmFsYW5jZSBiZWFtXG4gICAgdGhpcy5mdWxjcnVtR2Z4LmxpbmVTdHlsZSg1LCAweDMzNDE1NSwgMC45NSk7XG4gICAgdGhpcy5mdWxjcnVtR2Z4LmxpbmVCZXR3ZWVuKHgxLCB5MSwgeDIsIHkyKTtcbiAgICB0aGlzLmZ1bGNydW1HZngubGluZVN0eWxlKDIsIGJlYW1Db2xvciwgMC45KTtcbiAgICB0aGlzLmZ1bGNydW1HZngubGluZUJldHdlZW4oeDEsIHkxLCB4MiwgeTIpO1xuICAgIC8vIEVuZCBub2Rlc1xuICAgIHRoaXMuZnVsY3J1bUdmeC5maWxsU3R5bGUoYmVhbUNvbG9yLCAxKTtcbiAgICB0aGlzLmZ1bGNydW1HZnguZmlsbENpcmNsZSh4MSwgeTEsIDUpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5maWxsQ2lyY2xlKHgyLCB5MiwgNSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCcmVha2luZ0JvcmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLmJyZWFraW5nQm9yZGVyR2Z4LmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBzdG9yeSA9IHRoaXMuZ2V0Q3VycmVudFN0b3J5KCk7XG4gICAgaWYgKCFzdG9yeS5pc0JyZWFraW5nKSByZXR1cm47XG5cbiAgICBjb25zdCBmbGFzaCA9IDAuNDUgKyAwLjU1ICogTWF0aC5hYnMoTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogNS4yKSk7XG4gICAgY29uc3QgY29sb3IgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiA1LjIpID4gMCA/IENPTE9SX0NSSU1TT04gOiBDT0xPUl9BTUJFUjtcbiAgICB0aGlzLmJyZWFraW5nQm9yZGVyR2Z4LmxpbmVTdHlsZSg2LCBjb2xvciwgZmxhc2ggKiAwLjg1KTtcbiAgICB0aGlzLmJyZWFraW5nQm9yZGVyR2Z4LnN0cm9rZVJlY3QoMywgMywgdGhpcy5tLncgLSA2LCB0aGlzLm0uaCAtIDYpO1xuXG4gICAgLy8gUHVsc2UgYnJlYWtpbmcgYmVhY29uXG4gICAgdGhpcy5icmVha2luZ0JlYWNvbi5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiA2KSAqIDAuMTYpO1xuICAgIGNvbnN0IHJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5icmVha2luZ1RpbWVMZWZ0IC8gQlJFQUtJTkdfRFVSQVRJT04sIDAsIDEpO1xuICAgIHRoaXMuYnJlYWtpbmdCYXJGaWxsLnNldFNpemUoKHRoaXMubS5wYW5lbFcgLSAxNikgKiByYXRpbywgNCk7XG4gICAgdGhpcy5icmVha2luZ1RpbWVyVGV4dC5zZXRUZXh0KGAke01hdGgubWF4KDAsIHRoaXMuYnJlYWtpbmdUaW1lTGVmdCkudG9GaXhlZCgxKX1zYCk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PSBVUERBVEUgJiBTSU1VTEFUSU9OID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaXNQYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0O1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uKSB7XG4gICAgICBjb25zdCBzdG9yeSA9IHRoaXMuZ2V0Q3VycmVudFN0b3J5KCk7XG4gICAgICBpZiAoc3RvcnkuaXNCcmVha2luZykge1xuICAgICAgICB0aGlzLmJyZWFraW5nVGltZUxlZnQgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLmJyZWFraW5nVGltZUxlZnQgPD0gMCkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlQnJlYWtpbmdUaW1lb3V0KCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmRyYXdEeW5hbWljU3BvdGxpZ2h0QW5kRnVsY3J1bSgpO1xuICAgIHRoaXMuZHJhd0JyZWFraW5nQm9yZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUJyZWFraW5nVGltZW91dCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIG5ld3Nyb29tQXVkaW8ucGxheSgnZXJyb3InLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNjAsIDAuMDA2KTtcblxuICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgIHRoaXMuaXNMb2NrZWRGb3JUcmFuc2l0aW9uID0gdHJ1ZTtcbiAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG4gICAgICB0aGlzLnNob3dFbmRPdmVybGF5KCdnYW1lb3ZlcicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJyZWFraW5nVGltZUxlZnQgPSBCUkVBS0lOR19EVVJBVElPTjtcbiAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrQmFubmVyKFxuICAgICAgICBmYWxzZSxcbiAgICAgICAgJ0JSRUFLSU5HIERFQURMSU5FIE1JU1NFRCEgLTEgUEFTUycsXG4gICAgICAgICdUaW1lciByZXNldCEgU3dpbmcgdGhlIHNwb3RsaWdodCB0byBtYXRjaCB0aGUgYnJpZWYgYW5kIGhpdCBTVEFNUCAmIFBSSU5ULicsXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFdJTkRPVy5HQU1FIERFQlVHIC8gUExBWVRFU1QgSEFORExFID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnZXRTbmFwc2hvdCA9ICgpOiBHYW1lU3RhdGVTbmFwc2hvdCA9PiB7XG4gICAgICBjb25zdCBzdG9yeSA9IHRoaXMuZ2V0Q3VycmVudFN0b3J5KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICAgIG1heExpdmVzOiBNQVhfTElWRVMsXG4gICAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgICAgc2hpZnQ6IHN0b3J5LnNoaWZ0LFxuICAgICAgICBzdG9yeUluZGV4OiB0aGlzLnN0b3J5SW5kZXgsXG4gICAgICAgIHRvdGFsU3RvcmllczogU1RPUklFUy5sZW5ndGgsXG4gICAgICAgIHN0b3JpZXNQdWJsaXNoZWQ6IHRoaXMuc3Rvcmllc1B1Ymxpc2hlZCxcbiAgICAgICAgYXR0ZW1wdHM6IHRoaXMuYXR0ZW1wdHMsXG4gICAgICAgIGN1cnJlbnRWb2ljZTogdGhpcy5jdXJyZW50Vm9pY2UsXG4gICAgICAgIHRhcmdldFZvaWNlOiBzdG9yeS50YXJnZXRWb2ljZSxcbiAgICAgICAgaXNCcmVha2luZzogc3RvcnkuaXNCcmVha2luZyxcbiAgICAgICAgYnJlYWtpbmdUaW1lTGVmdDogTnVtYmVyKHRoaXMuYnJlYWtpbmdUaW1lTGVmdC50b0ZpeGVkKDIpKSxcbiAgICAgICAgbXV0ZWQ6IG5ld3Nyb29tQXVkaW8uaXNNdXRlZCgpLFxuICAgICAgICBwbGF5ZXI6IHtcbiAgICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuZG9lclRva2VuPy54ID8/IDApLFxuICAgICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5kb2VyVG9rZW4/LnkgPz8gMCksXG4gICAgICAgICAgdm9pY2U6IHRoaXMuY3VycmVudFZvaWNlLFxuICAgICAgICB9LFxuICAgICAgfTtcbiAgICB9O1xuXG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBnZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5pc1BhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuaXNQYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zdGFydE5ld0dhbWUoKTtcbiAgICAgIH0sXG4gICAgICBzZXRWb2ljZTogKG1vZGU6IFZvaWNlTW9kZSkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5pc0xvY2tlZEZvclRyYW5zaXRpb24pIHtcbiAgICAgICAgICB0aGlzLmFwcGx5Vm9pY2VNb2RlKG1vZGUsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHN1Ym1pdFN0YW1wOiAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmlzTG9ja2VkRm9yVHJhbnNpdGlvbikge1xuICAgICAgICAgIHRoaXMuc3VibWl0UmV2aXNpb24oKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTaGlmdE1ldGEsIFN0b3J5QnJpZWYsIFZvaWNlTW9kZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNISUZUUzogU2hpZnRNZXRhW10gPSBbXG4gIHtcbiAgICBzaGlmdDogMSxcbiAgICBuYW1lOiAnRURJVElPTiAxOiBNT1JOSU5HIERFU0snLFxuICAgIHN1YnRpdGxlOiAnQWN0aXZlIEFjY291bnRhYmlsaXR5IHZzLiBQYXNzaXZlIEVtcGhhc2lzJyxcbiAgfSxcbiAge1xuICAgIHNoaWZ0OiAyLFxuICAgIG5hbWU6ICdFRElUSU9OIDI6IFNDSUVOQ0UgJiBNWVNURVJZIFdJUkUnLFxuICAgIHN1YnRpdGxlOiAnTGFiIFJlc3VsdHMsIFVua25vd24gQ3VscHJpdHMgJiBJbnRlbnRpb25hbCBGb2N1cycsXG4gIH0sXG4gIHtcbiAgICBzaGlmdDogMyxcbiAgICBuYW1lOiAnRURJVElPTiAzOiBFVkVOSU5HIFNQRUNJQUwnLFxuICAgIHN1YnRpdGxlOiAnSGlnaC1TdGFrZXMgQnJlYWtpbmcgQ29weSAmIE51YW5jZWQgSGVhZGxpbmVzJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBTVE9SSUVTOiBTdG9yeUJyaWVmW10gPSBbXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBTSElGVCAxOiBNT1JOSU5HIERFU0sgPT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3MxXzEnLFxuICAgIHNoaWZ0OiAxLFxuICAgIGRlc2s6ICdDSVRZIERFU0snLFxuICAgIGlzQnJlYWtpbmc6IGZhbHNlLFxuICAgIGJyaWVmVGl0bGU6ICdDTEVBUiBBQ0NPVU5UQUJJTElUWScsXG4gICAgYnJpZWZUZXh0OiAnUHV0IHRoZSBzcG90bGlnaHQgZGlyZWN0bHkgb24gd2hvIG1hZGUgdGhlIGRlY2lzaW9uIHRvIHNpZ24gdGhlIHRyYW5zaXQgYmlsbC4nLFxuICAgIGRvZXI6ICd0aGUgbWF5b3InLFxuICAgIHJlY2VpdmVyOiAndGhlIHRyYW5zaXQgYmlsbCcsXG4gICAgYWN0aXZlVmVyYjogJ3NpZ25lZCcsXG4gICAgcGFzc2l2ZVZlcmI6ICd3YXMgc2lnbmVkJyxcbiAgICBwYXNzaXZlQnlWZXJiOiAnd2FzIHNpZ25lZCBieScsXG4gICAgc3RhcnRWb2ljZTogJ3Bhc3NpdmVfYnknLFxuICAgIHRhcmdldFZvaWNlOiAnYWN0aXZlJyxcbiAgICBzdWNjZXNzTm90ZTogJ0FjdGl2ZSB2b2ljZSBwdXRzIHRoZSBhY3RvciAoXCJUaGUgbWF5b3JcIikgZmlyc3QgZm9yIGRpcmVjdCBhY2NvdW50YWJpbGl0eS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzMV8yJyxcbiAgICBzaGlmdDogMSxcbiAgICBkZXNrOiAnQ1JJTUUgJiBNWVNURVJZJyxcbiAgICBpc0JyZWFraW5nOiBmYWxzZSxcbiAgICBicmllZlRpdGxlOiAnVU5LTk9XTiBDVUxQUklUJyxcbiAgICBicmllZlRleHQ6ICdQb2xpY2UgaGF2ZSBubyBzdXNwZWN0cyB5ZXQhIEZvY3VzIG9uIHRoZSB3aW5kb3cgYW5kIG9taXQgdGhlIHVua25vd24gYWN0b3IuJyxcbiAgICBkb2VyOiAnYW4gdW5rbm93biB2YW5kYWwnLFxuICAgIHJlY2VpdmVyOiAndGhlIGxpYnJhcnkgd2luZG93JyxcbiAgICBhY3RpdmVWZXJiOiAnc2hhdHRlcmVkJyxcbiAgICBwYXNzaXZlVmVyYjogJ3dhcyBzaGF0dGVyZWQnLFxuICAgIHBhc3NpdmVCeVZlcmI6ICd3YXMgc2hhdHRlcmVkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAnYWN0aXZlJyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfb21pdCcsXG4gICAgc3VjY2Vzc05vdGU6ICdBZ2VudGxlc3MgcGFzc2l2ZSB2b2ljZSBvbWl0cyBhbiB1bmtub3duIGFjdG9yIGFuZCBzcG90bGlnaHRzIHdoYXQgaGFwcGVuZWQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczFfMycsXG4gICAgc2hpZnQ6IDEsXG4gICAgZGVzazogJ1NQT1JUUyBXSVJFJyxcbiAgICBpc0JyZWFraW5nOiBmYWxzZSxcbiAgICBicmllZlRpdGxlOiAnUFVOQ0hZIEFDVElPTiBMRUFEJyxcbiAgICBicmllZlRleHQ6ICdNYWtlIHRoZSBzcG9ydHMgaGVhZGxpbmUgZW5lcmdldGljIGFuZCBkaXJlY3RcdTIwMTRsZWFkIHdpdGggdGhlIHBsYXllciB3aG8gc2NvcmVkIScsXG4gICAgZG9lcjogJ2ZvcndhcmQgTWF5YSBMaW4nLFxuICAgIHJlY2VpdmVyOiAndGhlIHdpbm5pbmcgZ29hbCcsXG4gICAgYWN0aXZlVmVyYjogJ2RyaWxsZWQnLFxuICAgIHBhc3NpdmVWZXJiOiAnd2FzIGRyaWxsZWQnLFxuICAgIHBhc3NpdmVCeVZlcmI6ICd3YXMgZHJpbGxlZCBieScsXG4gICAgc3RhcnRWb2ljZTogJ3Bhc3NpdmVfYnknLFxuICAgIHRhcmdldFZvaWNlOiAnYWN0aXZlJyxcbiAgICBzdWNjZXNzTm90ZTogJ0FjdGl2ZSB2b2ljZSBtYWtlcyBhY3Rpb24gdmVyYnMgcHVuY2hpZXIgYnkgbGVhZGluZyB3aXRoIHRoZSBkb2VyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MxXzQnLFxuICAgIHNoaWZ0OiAxLFxuICAgIGRlc2s6ICdTQ0lFTkNFIExBQicsXG4gICAgaXNCcmVha2luZzogdHJ1ZSxcbiAgICBicmllZlRpdGxlOiAnU0NJRU5USUZJQyBNRVRIT0QnLFxuICAgIGJyaWVmVGV4dDogJ0xhYiByZXBvcnQgc3R5bGU6IGVtcGhhc2l6ZSB0aGUgbWluZXJhbCBzYW1wbGUsIG5vdCB0aGUgdGVjaG5pY2lhbnMgd2hvIHRlc3RlZCBpdC4nLFxuICAgIGRvZXI6ICd0aGUgbGFiIGFzc2lzdGFudHMnLFxuICAgIHJlY2VpdmVyOiAndGhlIG1pbmVyYWwgc2FtcGxlJyxcbiAgICBhY3RpdmVWZXJiOiAnaGVhdGVkJyxcbiAgICBwYXNzaXZlVmVyYjogJ3dhcyBoZWF0ZWQnLFxuICAgIHBhc3NpdmVCeVZlcmI6ICd3YXMgaGVhdGVkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAnYWN0aXZlJyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfb21pdCcsXG4gICAgc3VjY2Vzc05vdGU6ICdTY2llbnRpZmljIHdyaXRpbmcgb2Z0ZW4gdXNlcyBwYXNzaXZlIHZvaWNlIHdpdGhvdXQgYW4gYWN0b3IgdG8gZm9jdXMgb24gdGhlIHByb2NlZHVyZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzMV81JyxcbiAgICBzaGlmdDogMSxcbiAgICBkZXNrOiAnTUVUUk8gQkVBVCcsXG4gICAgaXNCcmVha2luZzogZmFsc2UsXG4gICAgYnJpZWZUaXRsZTogJ0xBTkRNQVJLIElNUEFDVCcsXG4gICAgYnJpZWZUZXh0OiAnTGVhZCB3aXRoIHRoZSBoaXN0b3JpYyBmb290YnJpZGdlIHRoYXQgc3VmZmVyZWQgZGFtYWdlLCB3aGlsZSBzdGlsbCBuYW1pbmcgdGhlIHN0b3JtLicsXG4gICAgZG9lcjogJ3RoZSBjb2FzdGFsIGdhbGUnLFxuICAgIHJlY2VpdmVyOiAndGhlIGhpc3RvcmljIGZvb3RicmlkZ2UnLFxuICAgIGFjdGl2ZVZlcmI6ICdkYW1hZ2VkJyxcbiAgICBwYXNzaXZlVmVyYjogJ3dhcyBkYW1hZ2VkJyxcbiAgICBwYXNzaXZlQnlWZXJiOiAnd2FzIGRhbWFnZWQgYnknLFxuICAgIHN0YXJ0Vm9pY2U6ICdhY3RpdmUnLFxuICAgIHRhcmdldFZvaWNlOiAncGFzc2l2ZV9ieScsXG4gICAgc3VjY2Vzc05vdGU6ICdQYXNzaXZlIHZvaWNlIHdpdGggXCJieVwiIHNwb3RsaWdodHMgdGhlIGFmZmVjdGVkIGxhbmRtYXJrIHdoaWxlIGtlZXBpbmcgdGhlIGNhdXNlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MxXzYnLFxuICAgIHNoaWZ0OiAxLFxuICAgIGRlc2s6ICdTQ0hPT0wgR0FaRVRURScsXG4gICAgaXNCcmVha2luZzogdHJ1ZSxcbiAgICBicmllZlRpdGxlOiAnQ1JFRElUIFRIRSBDUkVBVE9SUycsXG4gICAgYnJpZWZUZXh0OiAnU3BvdGxpZ2h0IHRoZSByb2JvdGljcyBjbHViIGRpcmVjdGx5IGZvciBidWlsZGluZyB0aGUgc29sYXIgcm92ZXIuJyxcbiAgICBkb2VyOiAndGhlIHJvYm90aWNzIGNsdWInLFxuICAgIHJlY2VpdmVyOiAndGhlIHNvbGFyIHJvdmVyJyxcbiAgICBhY3RpdmVWZXJiOiAnYnVpbHQnLFxuICAgIHBhc3NpdmVWZXJiOiAnd2FzIGJ1aWx0JyxcbiAgICBwYXNzaXZlQnlWZXJiOiAnd2FzIGJ1aWx0IGJ5JyxcbiAgICBzdGFydFZvaWNlOiAncGFzc2l2ZV9ieScsXG4gICAgdGFyZ2V0Vm9pY2U6ICdhY3RpdmUnLFxuICAgIHN1Y2Nlc3NOb3RlOiAnQWN0aXZlIHZvaWNlIGdpdmVzIGNsZWFyLCBpbW1lZGlhdGUgY3JlZGl0IHRvIHRoZSBwZW9wbGUgd2hvIGRpZCB0aGUgd29yay4nLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBTSElGVCAyOiBTQ0lFTkNFICYgTVlTVEVSWSBXSVJFID09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdzMl8xJyxcbiAgICBzaGlmdDogMixcbiAgICBkZXNrOiAnU0NJRU5DRSBMQUInLFxuICAgIGlzQnJlYWtpbmc6IGZhbHNlLFxuICAgIGJyaWVmVGl0bGU6ICdSRVNVTFQgT1ZFUiBSRVNFQVJDSEVSJyxcbiAgICBicmllZlRleHQ6ICdGb2N1cyB0aGUgcmVhZGVyIG9uIHRoZSBuZXcgcmVlZiBjb3JhbCBkaXNjb3ZlcnlcdTIwMTRsZWF2ZSBvdXQgdGhlIHJvdXRpbmUgY3Jldy4nLFxuICAgIGRvZXI6ICdtYXJpbmUgc3VydmV5b3JzJyxcbiAgICByZWNlaXZlcjogJ2EgcmFyZSBjb3JhbCByZWVmJyxcbiAgICBhY3RpdmVWZXJiOiAnbWFwcGVkJyxcbiAgICBwYXNzaXZlVmVyYjogJ3dhcyBtYXBwZWQnLFxuICAgIHBhc3NpdmVCeVZlcmI6ICd3YXMgbWFwcGVkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAnYWN0aXZlJyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfb21pdCcsXG4gICAgc3VjY2Vzc05vdGU6ICdPbWl0dGluZyB0aGUgcm91dGluZSBhY3RvciBrZWVwcyB0aGUgc3BvdGxpZ2h0IHNxdWFyZWx5IG9uIHRoZSBkaXNjb3ZlcnkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczJfMicsXG4gICAgc2hpZnQ6IDIsXG4gICAgZGVzazogJ0lOVkVTVElHQVRJVkUnLFxuICAgIGlzQnJlYWtpbmc6IGZhbHNlLFxuICAgIGJyaWVmVGl0bGU6ICdIT0xEIFRIRU0gQUNDT1VOVEFCTEUnLFxuICAgIGJyaWVmVGV4dDogJ1JlYWRlcnMgbmVlZCB0byBrbm93IHdobyBjYW5jZWxlZCB0aGUgZmVycnkgcm91dGVcdTIwMTRwdXQgdGhlIGFnZW5jeSB1cCBmcm9udCEnLFxuICAgIGRvZXI6ICd0aGUgdHJhbnNpdCBib2FyZCcsXG4gICAgcmVjZWl2ZXI6ICd0aGUgaGFyYm9yIGZlcnJ5JyxcbiAgICBhY3RpdmVWZXJiOiAnY2FuY2VsZWQnLFxuICAgIHBhc3NpdmVWZXJiOiAnd2FzIGNhbmNlbGVkJyxcbiAgICBwYXNzaXZlQnlWZXJiOiAnd2FzIGNhbmNlbGVkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAncGFzc2l2ZV9vbWl0JyxcbiAgICB0YXJnZXRWb2ljZTogJ2FjdGl2ZScsXG4gICAgc3VjY2Vzc05vdGU6ICdBY3RpdmUgdm9pY2UgcHJldmVudHMgaGlkaW5nIHJlc3BvbnNpYmlsaXR5IGJlaGluZCBhIHBhc3NpdmUgaGVhZGxpbmUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczJfMycsXG4gICAgc2hpZnQ6IDIsXG4gICAgZGVzazogJ0NSSU1FICYgTVlTVEVSWScsXG4gICAgaXNCcmVha2luZzogdHJ1ZSxcbiAgICBicmllZlRpdGxlOiAnTVlTVEVSWSBIRUlTVCcsXG4gICAgYnJpZWZUZXh0OiAnTm8gb25lIHNhdyB3aG8gdG9vayB0aGUgYW50aXF1ZSBjb21wYXNzISBSZXBvcnQgdGhlIHRoZWZ0IHdpdGhvdXQgbmFtaW5nIGFuIGFjdG9yLicsXG4gICAgZG9lcjogJ2FuIHVuaWRlbnRpZmllZCB0aGllZicsXG4gICAgcmVjZWl2ZXI6ICd0aGUgYnJhc3MgY29tcGFzcycsXG4gICAgYWN0aXZlVmVyYjogJ3N0b2xlJyxcbiAgICBwYXNzaXZlVmVyYjogJ3dhcyBzdG9sZW4nLFxuICAgIHBhc3NpdmVCeVZlcmI6ICd3YXMgc3RvbGVuIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAnYWN0aXZlJyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfb21pdCcsXG4gICAgc3VjY2Vzc05vdGU6ICdXaGVuIHRoZSBkb2VyIGlzIHVua25vd24sIGFnZW50bGVzcyBwYXNzaXZlIHZvaWNlIGtlZXBzIHRoZSByZXBvcnQgZmFjdHVhbC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzMl80JyxcbiAgICBzaGlmdDogMixcbiAgICBkZXNrOiAnQ1VMVFVSRSBERVNLJyxcbiAgICBpc0JyZWFraW5nOiBmYWxzZSxcbiAgICBicmllZlRpdGxlOiAnU1BPVExJR0hUIFRIRSBBUlRXT1JLJyxcbiAgICBicmllZlRleHQ6ICdMZWFkIHdpdGggdGhlIG11cmFsIGl0c2VsZiwgd2hpbGUgc3RpbGwgY3JlZGl0aW5nIHRoZSBsb2NhbCBzdHVkZW50cyBhdCB0aGUgZW5kLicsXG4gICAgZG9lcjogJ2VpZ2h0aC1ncmFkZSBhcnRpc3RzJyxcbiAgICByZWNlaXZlcjogJ3RoZSBzdGF0aW9uIG11cmFsJyxcbiAgICBhY3RpdmVWZXJiOiAncGFpbnRlZCcsXG4gICAgcGFzc2l2ZVZlcmI6ICd3YXMgcGFpbnRlZCcsXG4gICAgcGFzc2l2ZUJ5VmVyYjogJ3dhcyBwYWludGVkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAnYWN0aXZlJyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfYnknLFxuICAgIHN1Y2Nlc3NOb3RlOiAnUGFzc2l2ZSB2b2ljZSB3aXRoIFwiYnlcIiBrZWVwcyB0aGUgbXVyYWwgYXMgdGhlIHN1YmplY3Qgd2hpbGUgc3RpbGwgbmFtaW5nIHRoZSBhcnRpc3RzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MyXzUnLFxuICAgIHNoaWZ0OiAyLFxuICAgIGRlc2s6ICdURUNIIFdJUkUnLFxuICAgIGlzQnJlYWtpbmc6IGZhbHNlLFxuICAgIGJyaWVmVGl0bGU6ICdESVJFQ1QgRU5HSU5FRVJJTkcgTEVBRCcsXG4gICAgYnJpZWZUZXh0OiAnUHV0IHRoZSBzcG90bGlnaHQgb24gdGhlIHNvZnR3YXJlIHRlYW0gdGhhdCBwYXRjaGVkIHRoZSBwb3dlci1ncmlkIGJ1Zy4nLFxuICAgIGRvZXI6ICdjaXR5IGVuZ2luZWVycycsXG4gICAgcmVjZWl2ZXI6ICd0aGUgZ3JpZCBnbGl0Y2gnLFxuICAgIGFjdGl2ZVZlcmI6ICdwYXRjaGVkJyxcbiAgICBwYXNzaXZlVmVyYjogJ3dhcyBwYXRjaGVkJyxcbiAgICBwYXNzaXZlQnlWZXJiOiAnd2FzIHBhdGNoZWQgYnknLFxuICAgIHN0YXJ0Vm9pY2U6ICdwYXNzaXZlX2J5JyxcbiAgICB0YXJnZXRWb2ljZTogJ2FjdGl2ZScsXG4gICAgc3VjY2Vzc05vdGU6ICdBY3RpdmUgdm9pY2UgZGVsaXZlcnMgYSBjcmlzcCwgZGlyZWN0IGxlYWQgY2VudGVyZWQgb24gdGhlIGVuZ2luZWVycy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzMl82JyxcbiAgICBzaGlmdDogMixcbiAgICBkZXNrOiAnU0NJRU5DRSBMQUInLFxuICAgIGlzQnJlYWtpbmc6IHRydWUsXG4gICAgYnJpZWZUaXRsZTogJ0VYUEVSSU1FTlQgUkVTVUxUJyxcbiAgICBicmllZlRleHQ6ICdSZXBvcnQgdGhlIHdhdGVyLWZpbHRlciByZXN1bHQgZmlyc3QgYW5kIG9taXQgdGhlIHVuc3BlY2lmaWVkIGxhYiBncm91cC4nLFxuICAgIGRvZXI6ICd0aGUgcmVzZWFyY2ggdGVhbScsXG4gICAgcmVjZWl2ZXI6ICd0aGUgcml2ZXIgd2F0ZXInLFxuICAgIGFjdGl2ZVZlcmI6ICdmaWx0ZXJlZCcsXG4gICAgcGFzc2l2ZVZlcmI6ICd3YXMgZmlsdGVyZWQnLFxuICAgIHBhc3NpdmVCeVZlcmI6ICd3YXMgZmlsdGVyZWQgYnknLFxuICAgIHN0YXJ0Vm9pY2U6ICdwYXNzaXZlX2J5JyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfb21pdCcsXG4gICAgc3VjY2Vzc05vdGU6ICdSZW1vdmluZyB0aGUgXCJieVwiIHBocmFzZSBrZWVwcyBhIHNjaWVuY2Ugc3VtbWFyeSBjb25jaXNlIGFuZCByZXN1bHQtZm9jdXNlZC4nLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBTSElGVCAzOiBFVkVOSU5HIFNQRUNJQUwgPT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3MzXzEnLFxuICAgIHNoaWZ0OiAzLFxuICAgIGRlc2s6ICdDSVRZIERFU0snLFxuICAgIGlzQnJlYWtpbmc6IGZhbHNlLFxuICAgIGJyaWVmVGl0bGU6ICdQVUJMSUMgU0FGRVRZIEZPQ1VTJyxcbiAgICBicmllZlRleHQ6ICdMZWFkIHdpdGggdGhlIGZsb29kZWQgdHVubmVsXHUyMDE0cmVhZGVycyBjYXJlIGFib3V0IHRoZSBoYXphcmQgZmlyc3QsIHRoZW4gdGhlIGNhdXNlLicsXG4gICAgZG9lcjogJ2EgYnVyc3Qgd2F0ZXIgbWFpbicsXG4gICAgcmVjZWl2ZXI6ICd0aGUgbm9ydGggdHVubmVsJyxcbiAgICBhY3RpdmVWZXJiOiAnZmxvb2RlZCcsXG4gICAgcGFzc2l2ZVZlcmI6ICd3YXMgZmxvb2RlZCcsXG4gICAgcGFzc2l2ZUJ5VmVyYjogJ3dhcyBmbG9vZGVkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAnYWN0aXZlJyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfYnknLFxuICAgIHN1Y2Nlc3NOb3RlOiAnTGVhZGluZyB3aXRoIHRoZSBhZmZlY3RlZCB0dW5uZWwgYWxlcnRzIGNvbW11dGVycyBpbW1lZGlhdGVseSB3aGlsZSBrZWVwaW5nIHRoZSBjYXVzZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzM18yJyxcbiAgICBzaGlmdDogMyxcbiAgICBkZXNrOiAnSU5WRVNUSUdBVElWRScsXG4gICAgaXNCcmVha2luZzogdHJ1ZSxcbiAgICBicmllZlRpdGxlOiAnRVhQT1NFIFRIRSBTT1VSQ0UnLFxuICAgIGJyaWVmVGV4dDogJ0JyZWFraW5nIGxlYWshIFB1dCB0aGUgc3BvdGxpZ2h0IHNxdWFyZWx5IG9uIHdobyByZWxlYXNlZCB0aGUgYnVkZ2V0IG1lbW8uJyxcbiAgICBkb2VyOiAndGhlIGNoaWVmIGF1ZGl0b3InLFxuICAgIHJlY2VpdmVyOiAndGhlIGJ1ZGdldCBtZW1vJyxcbiAgICBhY3RpdmVWZXJiOiAncmVsZWFzZWQnLFxuICAgIHBhc3NpdmVWZXJiOiAnd2FzIHJlbGVhc2VkJyxcbiAgICBwYXNzaXZlQnlWZXJiOiAnd2FzIHJlbGVhc2VkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAncGFzc2l2ZV9vbWl0JyxcbiAgICB0YXJnZXRWb2ljZTogJ2FjdGl2ZScsXG4gICAgc3VjY2Vzc05vdGU6ICdBY3RpdmUgdm9pY2Ugc2hpbmVzIGFuIHVubWlzdGFrYWJsZSBzcG90bGlnaHQgb24gdGhlIHBlcnNvbiByZXNwb25zaWJsZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzM18zJyxcbiAgICBzaGlmdDogMyxcbiAgICBkZXNrOiAnQ1JJTUUgJiBNWVNURVJZJyxcbiAgICBpc0JyZWFraW5nOiBmYWxzZSxcbiAgICBicmllZlRpdGxlOiAnVU5TT0xWRUQgU0lHTkFMJyxcbiAgICBicmllZlRleHQ6ICdOb2JvZHkga25vd3Mgd2hvIGphbW1lZCB0aGUgcmFkaW8gdG93ZXJcdTIwMTRyZXBvcnQgd2hhdCBoYXBwZW5lZCB3aXRob3V0IGd1ZXNzaW5nLicsXG4gICAgZG9lcjogJ2FuIHVua25vd24gaGFja2VyJyxcbiAgICByZWNlaXZlcjogJ3RoZSB3ZWF0aGVyIGJlYWNvbicsXG4gICAgYWN0aXZlVmVyYjogJ2phbW1lZCcsXG4gICAgcGFzc2l2ZVZlcmI6ICd3YXMgamFtbWVkJyxcbiAgICBwYXNzaXZlQnlWZXJiOiAnd2FzIGphbW1lZCBieScsXG4gICAgc3RhcnRWb2ljZTogJ2FjdGl2ZScsXG4gICAgdGFyZ2V0Vm9pY2U6ICdwYXNzaXZlX29taXQnLFxuICAgIHN1Y2Nlc3NOb3RlOiAnQWdlbnRsZXNzIHBhc3NpdmUgYXZvaWRzIHNwZWN1bGF0aW9uIHdoZW4gdGhlIGFjdG9yIGlzIHVua25vd24uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnczNfNCcsXG4gICAgc2hpZnQ6IDMsXG4gICAgZGVzazogJ05BVFVSRSBCRUFUJyxcbiAgICBpc0JyZWFraW5nOiBmYWxzZSxcbiAgICBicmllZlRpdGxlOiAnUkVTQ1VFIFNQT1RMSUdIVCcsXG4gICAgYnJpZWZUZXh0OiAnTGVhZCB3aXRoIHRoZSBzdHJhbmRlZCBzZWEgb3R0ZXIsIHdoaWxlIGtlZXBpbmcgdGhlIGNvYXN0IHBhdHJvbCBjcmVkaXRlZCBhdCB0aGUgZW5kLicsXG4gICAgZG9lcjogJ3RoZSBoYXJib3IgcGF0cm9sJyxcbiAgICByZWNlaXZlcjogJ3RoZSBzdHJhbmRlZCBvdHRlcicsXG4gICAgYWN0aXZlVmVyYjogJ3Jlc2N1ZWQnLFxuICAgIHBhc3NpdmVWZXJiOiAnd2FzIHJlc2N1ZWQnLFxuICAgIHBhc3NpdmVCeVZlcmI6ICd3YXMgcmVzY3VlZCBieScsXG4gICAgc3RhcnRWb2ljZTogJ2FjdGl2ZScsXG4gICAgdGFyZ2V0Vm9pY2U6ICdwYXNzaXZlX2J5JyxcbiAgICBzdWNjZXNzTm90ZTogJ1Bhc3NpdmUgdm9pY2Ugd2l0aCBcImJ5XCIgcHV0cyB0aGUgcmVzY3VlZCBhbmltYWwgZmlyc3QgYW5kIHN0aWxsIGNyZWRpdHMgdGhlIHJlc2N1ZXJzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MzXzUnLFxuICAgIHNoaWZ0OiAzLFxuICAgIGRlc2s6ICdTQ0lFTkNFIExBQicsXG4gICAgaXNCcmVha2luZzogZmFsc2UsXG4gICAgYnJpZWZUaXRsZTogJ09CSkVDVElWRSBQUk9DRURVUkUnLFxuICAgIGJyaWVmVGV4dDogJ1dyaXRlIGZvciB0aGUgc2NpZW5jZSBkaWdlc3Q6IHNwb3RsaWdodCB0aGUgdGVsZXNjb3BlIGxlbnMgYW5kIG9taXQgdGhlIGNyZXcuJyxcbiAgICBkb2VyOiAnb2JzZXJ2YXRvcnkgc3RhZmYnLFxuICAgIHJlY2VpdmVyOiAndGhlIHRlbGVzY29wZSBsZW5zJyxcbiAgICBhY3RpdmVWZXJiOiAnY2FsaWJyYXRlZCcsXG4gICAgcGFzc2l2ZVZlcmI6ICd3YXMgY2FsaWJyYXRlZCcsXG4gICAgcGFzc2l2ZUJ5VmVyYjogJ3dhcyBjYWxpYnJhdGVkIGJ5JyxcbiAgICBzdGFydFZvaWNlOiAnYWN0aXZlJyxcbiAgICB0YXJnZXRWb2ljZTogJ3Bhc3NpdmVfb21pdCcsXG4gICAgc3VjY2Vzc05vdGU6ICdQYXNzaXZlIHZvaWNlIHdpdGhvdXQgYW4gYWN0b3IgaGlnaGxpZ2h0cyB0aGUgZXF1aXBtZW50IHJhdGhlciB0aGFuIHRoZSBzdGFmZi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzM182JyxcbiAgICBzaGlmdDogMyxcbiAgICBkZXNrOiAnRlJPTlQgUEFHRScsXG4gICAgaXNCcmVha2luZzogdHJ1ZSxcbiAgICBicmllZlRpdGxlOiAnSEVBRExJTkUgSEVST0VTJyxcbiAgICBicmllZlRleHQ6ICdGaW5hbCBicmVha2luZyBkZWFkbGluZSEgTGVhZCBkaXJlY3RseSB3aXRoIHRoZSB2b2x1bnRlZXJzIHdobyBzYXZlZCB0aGUgcGFyay4nLFxuICAgIGRvZXI6ICdsb2NhbCB2b2x1bnRlZXJzJyxcbiAgICByZWNlaXZlcjogJ3RoZSBjZWRhciBncm92ZScsXG4gICAgYWN0aXZlVmVyYjogJ3Jlc3RvcmVkJyxcbiAgICBwYXNzaXZlVmVyYjogJ3dhcyByZXN0b3JlZCcsXG4gICAgcGFzc2l2ZUJ5VmVyYjogJ3dhcyByZXN0b3JlZCBieScsXG4gICAgc3RhcnRWb2ljZTogJ3Bhc3NpdmVfYnknLFxuICAgIHRhcmdldFZvaWNlOiAnYWN0aXZlJyxcbiAgICBzdWNjZXNzTm90ZTogJ0FjdGl2ZSB2b2ljZSBlbmRzIHRoZSBFdmVuaW5nIFNwZWNpYWwgd2l0aCBhIHN0cm9uZywgZW5lcmdldGljIGZyb250LXBhZ2UgbGVhZCEnLFxuICB9LFxuXTtcblxuZnVuY3Rpb24gY2FwaXRhbGl6ZUZpcnN0KHRleHQ6IHN0cmluZyk6IHN0cmluZyB7XG4gIGlmICghdGV4dCkgcmV0dXJuICcnO1xuICByZXR1cm4gdGV4dC5jaGFyQXQoMCkudG9VcHBlckNhc2UoKSArIHRleHQuc2xpY2UoMSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBjb21wb3NlSGVhZGxpbmUoc3Rvcnk6IFN0b3J5QnJpZWYsIG1vZGU6IFZvaWNlTW9kZSk6IHN0cmluZyB7XG4gIGlmIChtb2RlID09PSAnYWN0aXZlJykge1xuICAgIHJldHVybiBgJHtjYXBpdGFsaXplRmlyc3Qoc3RvcnkuZG9lcil9ICR7c3RvcnkuYWN0aXZlVmVyYn0gJHtzdG9yeS5yZWNlaXZlcn0uYDtcbiAgfVxuICBpZiAobW9kZSA9PT0gJ3Bhc3NpdmVfYnknKSB7XG4gICAgcmV0dXJuIGAke2NhcGl0YWxpemVGaXJzdChzdG9yeS5yZWNlaXZlcil9ICR7c3RvcnkucGFzc2l2ZUJ5VmVyYn0gJHtzdG9yeS5kb2VyfS5gO1xuICB9XG4gIHJldHVybiBgJHtjYXBpdGFsaXplRmlyc3Qoc3RvcnkucmVjZWl2ZXIpfSAke3N0b3J5LnBhc3NpdmVWZXJifS5gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0Vm9pY2VMYWJlbChtb2RlOiBWb2ljZU1vZGUpOiBzdHJpbmcge1xuICBpZiAobW9kZSA9PT0gJ2FjdGl2ZScpIHJldHVybiAnQUNUSVZFIFZPSUNFIFx1MjAyMiBBQ1RPUiBJTiBTUE9UTElHSFQnO1xuICBpZiAobW9kZSA9PT0gJ3Bhc3NpdmVfYnknKSByZXR1cm4gJ1BBU1NJVkUgVk9JQ0UgXHUyMDIyIFJFU1VMVCBGSVJTVCAoKyBBQ1RPUiknO1xuICByZXR1cm4gJ1BBU1NJVkUgVk9JQ0UgXHUyMDIyIEFDVE9SIE9NSVRURUQnO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0U2hvcnRWb2ljZUxhYmVsKG1vZGU6IFZvaWNlTW9kZSk6IHN0cmluZyB7XG4gIGlmIChtb2RlID09PSAnYWN0aXZlJykgcmV0dXJuICdBQ1RJVkUnO1xuICBpZiAobW9kZSA9PT0gJ3Bhc3NpdmVfYnknKSByZXR1cm4gJ1BBU1NJVkUgKyBCWSc7XG4gIHJldHVybiAnUEFTU0lWRSAoT01JVCknO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VmVyYkZvck1vZGUoc3Rvcnk6IFN0b3J5QnJpZWYsIG1vZGU6IFZvaWNlTW9kZSk6IHN0cmluZyB7XG4gIGlmIChtb2RlID09PSAnYWN0aXZlJykgcmV0dXJuIHN0b3J5LmFjdGl2ZVZlcmI7XG4gIGlmIChtb2RlID09PSAncGFzc2l2ZV9ieScpIHJldHVybiBzdG9yeS5wYXNzaXZlQnlWZXJiO1xuICByZXR1cm4gc3RvcnkucGFzc2l2ZVZlcmI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRSZXZpc2lvbkZlZWRiYWNrKHN0b3J5OiBTdG9yeUJyaWVmLCBjaG9zZW46IFZvaWNlTW9kZSk6IHN0cmluZyB7XG4gIGNvbnN0IHRhcmdldCA9IHN0b3J5LnRhcmdldFZvaWNlO1xuICBpZiAodGFyZ2V0ID09PSAnYWN0aXZlJykge1xuICAgIGlmIChjaG9zZW4gPT09ICdwYXNzaXZlX29taXQnKSB7XG4gICAgICByZXR1cm4gYFlvdSBvbWl0dGVkIHRoZSBhY3RvciB3aXRoIFBhc3NpdmUgVm9pY2UuIERyYWcgXCIke3N0b3J5LmRvZXJ9XCIgaW50byB0aGUgTEVGVCBTcG90bGlnaHQgU2xvdCBmb3IgQWN0aXZlIFZvaWNlIWA7XG4gICAgfVxuICAgIHJldHVybiBgWW91IHVzZWQgUGFzc2l2ZSBWb2ljZSwgc3BvdGxpZ2h0aW5nIFwiJHtzdG9yeS5yZWNlaXZlcn1cIi4gRHJhZyBcIiR7c3RvcnkuZG9lcn1cIiB0byB0aGUgTEVGVCBTbG90IGZvciBBY3RpdmUgVm9pY2UhYDtcbiAgfVxuICBpZiAodGFyZ2V0ID09PSAncGFzc2l2ZV9ieScpIHtcbiAgICBpZiAoY2hvc2VuID09PSAnYWN0aXZlJykge1xuICAgICAgcmV0dXJuIGBZb3UgdXNlZCBBY3RpdmUgVm9pY2UsIHNwb3RsaWdodGluZyBcIiR7c3RvcnkuZG9lcn1cIi4gRHJhZyBcIiR7c3RvcnkuZG9lcn1cIiB0byB0aGUgUklHSFQgU2xvdCBzbyBcIiR7c3RvcnkucmVjZWl2ZXJ9XCIgbGVhZHMhYDtcbiAgICB9XG4gICAgcmV0dXJuIGBHb29kIFBhc3NpdmUgVm9pY2UsIGJ1dCB0aGlzIGJyaWVmIHN0aWxsIHdhbnRzIFwiJHtzdG9yeS5kb2VyfVwiIG5hbWVkISBEcmFnIGl0IGZyb20gT01JVCBpbnRvIHRoZSBSSUdIVCBTbG90LmA7XG4gIH1cbiAgLy8gdGFyZ2V0ID09PSAncGFzc2l2ZV9vbWl0J1xuICBpZiAoY2hvc2VuID09PSAnYWN0aXZlJykge1xuICAgIHJldHVybiBgWW91IHVzZWQgQWN0aXZlIFZvaWNlLiBEcmFnIFwiJHtzdG9yeS5kb2VyfVwiIGRvd24gdG8gdGhlIE9NSVQgVFJBWSBzbyBcIiR7c3RvcnkucmVjZWl2ZXJ9XCIgdGFrZXMgdGhlIHNwb3RsaWdodCBhbG9uZSFgO1xuICB9XG4gIHJldHVybiBgQ2xvc2UhIFlvdSB1c2VkIFBhc3NpdmUgVm9pY2UsIGJ1dCBcIiR7c3RvcnkuZG9lcn1cIiBpcyBzdGlsbCBpbmNsdWRlZC4gRHJhZyBpdCBpbnRvIHRoZSBPTUlUIFRSQVkgdG8gZGVlbXBoYXNpemUgaXQhYDtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFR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QUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLGFBQWE7QUFBQSxJQUNmO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixhQUFhO0FBQUEsTUFDYixhQUFhO0FBQUEsSUFDZjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFlBQVk7QUFBQSxNQUNaLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxNQUNiLGVBQWU7QUFBQSxNQUNmLFlBQVk7QUFBQSxNQUNaLGFBQWE7QUFBQSxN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ZUFBZSxNQUFNLEtBQUs7QUFBQSxVQUNqQztBQUFBLFFBQ0Y7QUFBQSxRQUNBLGFBQWEsTUFBTTtBQUNqQixjQUFJLEtBQUssV0FBVyxhQUFhLENBQUMsS0FBSyx1QkFBdUI7QUFDNUQsaUJBQUssZUFBZTtBQUFBLFVBQ3RCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FMcGxFQSxNQUFNLFNBQXVDO0FBQUEsSUFDM0MsTUFBTSxlQUFBQyxRQUFPO0FBQUEsSUFDYixRQUFRO0FBQUEsSUFDUixPQUFPLE9BQU87QUFBQSxJQUNkLFFBQVEsT0FBTztBQUFBLElBQ2YsaUJBQWlCO0FBQUEsSUFDakIsT0FBTztBQUFBLE1BQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLElBQzNCO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxjQUFjO0FBQUEsTUFDZCxpQkFBaUI7QUFBQSxJQUNuQjtBQUFBLElBQ0EsT0FBTyxDQUFDLFdBQVcsU0FBUztBQUFBLEVBQzlCO0FBRUEsTUFBTSxPQUFPLElBQUksZUFBQUEsUUFBTyxLQUFLLE1BQU07QUFHbkMsT0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELE1BQUUsZUFBZTtBQUFBLEVBQ25CLENBQUM7QUFFRCxNQUFPLGVBQVE7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
