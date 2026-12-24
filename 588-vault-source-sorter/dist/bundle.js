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

  // ../tmp/pf-build-phaser-shim-nVeBe6/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-nVeBe6/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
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
  var ArchivalAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "vault_source_sorter_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/vault_bgm.mp3",
          chime: "assets/audio/chime.wav",
          pair_fanfare: "assets/audio/pair_fanfare.wav",
          paper_stack: "assets/audio/paper_stack.wav",
          buzz_thud: "assets/audio/buzz_thud.wav",
          lens_click: "assets/audio/lens_click.wav",
          ui_tap: "assets/audio/ui_tap.wav"
        });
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
    play(key, volume = 0.75, jitter = 0.04) {
      this.manager.unlock();
      this.manager.playSfx(key, { volume, jitter });
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var audio = new ArchivalAudio();

  // src/scenes/VaultScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/archives.ts
  var ERAS = [
    {
      id: "maritime",
      name: "Maritime Trade & Treaties",
      years: "1750\u20131830",
      unlockPairings: 0,
      badgeColor: "#c88d3a"
    },
    {
      id: "industrial",
      name: "Industrial Mills & Labor",
      years: "1840\u20131910",
      unlockPairings: 2,
      badgeColor: "#a66238"
    },
    {
      id: "civic",
      name: "Civic Voices & Homefront",
      years: "1915\u20131965",
      unlockPairings: 4,
      badgeColor: "#3f7c78"
    }
  ];
  var RESEARCH_QUESTIONS = [
    // Era 1: Maritime
    {
      id: "rq_harbor_treaty",
      eraId: "maritime",
      topicKey: "harbor_treaty",
      question: "Why did the 1791 Oakhaven Port Treaty spark debate among local dockworkers?",
      hint: "Pair a 1791 port treaty or eyewitness harbor record with a later trade history analysis."
    },
    {
      id: "rq_lighthouse_log",
      eraId: "maritime",
      topicKey: "lighthouse_log",
      question: "How did winter gales test coastal shipping routes along Cape Marrow in 1814?",
      hint: "Pair a firsthand keeper diary/log from 1814 with a modern maritime summary."
    },
    {
      id: "rq_spice_ledger",
      eraId: "maritime",
      topicKey: "spice_ledger",
      question: "What goods drove the 1784 merchant boom at Saltwind Wharf?",
      hint: "Pair an original 1784 merchant letter with a later economic textbook chapter."
    },
    // Era 2: Industrial
    {
      id: "rq_mill_apprentice",
      eraId: "industrial",
      topicKey: "mill_apprentice",
      question: "How did steam-powered looms change daily life for young mill workers in 1882?",
      hint: "Pair an 1882 worker letter with a modern labor-history analysis."
    },
    {
      id: "rq_rail_charter",
      eraId: "industrial",
      topicKey: "rail_charter",
      question: "How did the 1869 Ironridge Rail Charter reshape small farming towns?",
      hint: "Pair the 1869 rail agreement with a later documentary or textbook overview."
    },
    {
      id: "rq_foundry_diary",
      eraId: "industrial",
      topicKey: "foundry_diary",
      question: "What safety hazards led foundry crews to organize in 1897?",
      hint: "Pair an 1897 worker journal with a modern industrial reform study."
    },
    // Era 3: Civic & Homefront
    {
      id: "rq_homefront_diary",
      eraId: "civic",
      topicKey: "homefront_diary",
      question: "How did 1943 neighborhood ration boards affect family kitchens on the homefront?",
      hint: "Pair a 1943 wartime diary with a later social-history documentary transcript."
    },
    {
      id: "rq_transit_letter",
      eraId: "civic",
      topicKey: "transit_letter",
      question: "How did riders coordinate the 1956 Cedarline Civic Transit Boycott?",
      hint: "Pair a 1956 eyewitness organizer letter with a modern civic-history chapter."
    },
    {
      id: "rq_armistice_accord",
      eraId: "civic",
      topicKey: "armistice_accord",
      question: "What relief terms were promised in the 1919 Riverbend Reconstruction Accord?",
      hint: "Pair the signed 1919 accord with a modern diplomatic historian review."
    }
  ];
  var ARTIFACTS = [
    // --- Topic: harbor_treaty ---
    {
      id: "art_harbor_treaty_p",
      title: "Treaty of Oakhaven Port",
      shortLabel: "1791 Port Treaty",
      type: "primary",
      eraId: "maritime",
      topicKey: "harbor_treaty",
      spriteKey: "treaty_scroll",
      author: "Oakhaven Trade Council & Guild Envoys",
      date: "June 12, 1791",
      proximity: "Original signed agreement drafted at the port assembly",
      purpose: "Set tariff rates and foreign docking rights for five years",
      excerpt: '"All visiting merchant sloops shall pay half-toll at Oakhaven Quay, while guild stewards oversee cargo weighing."',
      blindSpot: "Reflects merchant council priorities; omits grievances from unpaid dock laborers.",
      lensCue: "EYEWITNESS RECORD \u2014 Created directly during the 1791 negotiations.",
      sortReason: "Signed in 1791 as the original legal agreement\u2014this is a Primary Witness source."
    },
    {
      id: "art_harbor_treaty_s",
      title: "Ports & Tariffs: An Economic Review",
      shortLabel: "2018 Trade Review",
      type: "secondary",
      eraId: "maritime",
      topicKey: "harbor_treaty",
      spriteKey: "textbook_chapter",
      author: "Dr. Helena Marlowe, Maritime Historian",
      date: "Published 2018 (227 years later)",
      proximity: "Later scholar interpreting port ledgers and town petitions",
      purpose: "Textbook chapter explaining how 1790s tariff deals affected coastal wages",
      excerpt: '"Historians now observe that the 1791 Oakhaven Treaty boosted import volume, yet sparked protests among local stevedores."',
      blindSpot: "Condenses complex local debates into a brief summary for middle-school readers.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Written 227 years later by a historian.",
      sortReason: "Written in 2018 by a historian analyzing past treaties\u2014this is Secondary Analysis."
    },
    // --- Topic: lighthouse_log ---
    {
      id: "art_lighthouse_log_p",
      title: "Cape Marrow Keeper\u2019s Storm Diary",
      shortLabel: "1814 Keeper Diary",
      type: "primary",
      eraId: "maritime",
      topicKey: "lighthouse_log",
      spriteKey: "wartime_diary",
      author: "Thomas Brine, Head Lighthouse Keeper",
      date: "November 19, 1814",
      proximity: "Eyewitness stationed in the lantern tower during the gale",
      purpose: "Daily operational journal recording lamp oil use and ship sightings",
      excerpt: '"Waves struck the lower gallery at midnight; we trimmed the whale-oil wicks twice to guide two brigantines clear of the shoals."',
      blindSpot: "Only captures what was visible from one headland; cannot confirm outcomes at sea.",
      lensCue: "EYEWITNESS RECORD \u2014 Handwritten on the night of the 1814 storm.",
      sortReason: "Written firsthand in 1814 by the lighthouse keeper on duty\u2014this is a Primary Witness source."
    },
    {
      id: "art_lighthouse_log_s",
      title: "Microfiche: Northern Gale Routes",
      shortLabel: "2009 Storm Study",
      type: "secondary",
      eraId: "maritime",
      topicKey: "lighthouse_log",
      spriteKey: "microfiche_card",
      author: "Coastal Archive Documentary Unit",
      date: "Recorded 2009 (195 years later)",
      proximity: "Modern documentary transcript comparing 1800s shipwrecks",
      purpose: "Educate museum visitors on how early lighthouses cut winter losses",
      excerpt: '"By cross-referencing 1814 harbor logs with insurer claims, researchers estimate Cape Marrow\u2019s beam saved six hulls that season."',
      blindSpot: "Relies on surviving insurance claims, which may undercount smaller fishing boats.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Documentary compiled 195 years later.",
      sortReason: "Produced in 2009 from multiple historical records\u2014this is Secondary Analysis."
    },
    // --- Topic: spice_ledger ---
    {
      id: "art_spice_ledger_p",
      title: "Letter from Saltwind Wharf",
      shortLabel: "1784 Wharf Letter",
      type: "primary",
      eraId: "maritime",
      topicKey: "spice_ledger",
      spriteKey: "letter_envelope",
      author: "Nadia Alvarez, Cargo Clerk",
      date: "April 4, 1784",
      proximity: "Firsthand clerk inspecting crates unloaded on the pier",
      purpose: "Private letter advising her cousin on which goods sell fastest",
      excerpt: '"Casks of salt cod and bolts of indigo linen sold before noon; warehouse space near the bell tower has doubled in rent."',
      blindSpot: "Offers one clerk\u2019s personal impression of a single busy week at the wharf.",
      lensCue: "EYEWITNESS RECORD \u2014 Sent directly from the wharf in 1784.",
      sortReason: "A personal letter written by an eyewitness in 1784\u2014this is a Primary Witness source."
    },
    {
      id: "art_spice_ledger_s",
      title: "Chapter 4: Colonial Coastal Booms",
      shortLabel: "2021 History Ch. 4",
      type: "secondary",
      eraId: "maritime",
      topicKey: "spice_ledger",
      spriteKey: "textbook_chapter",
      author: "Prof. Owen Takahashi, Historian",
      date: "Published 2021 (237 years later)",
      proximity: "Modern scholar synthesizing 18th-century customs tallies",
      purpose: "Explain broad regional trade shifts for classroom study",
      excerpt: '"Saltwind Wharf grew rapidly in the 1780s as salted fish, indigo, and timber linked rural workshops to overseas ports."',
      blindSpot: "Focuses on major export commodities and overlooks small local barter markets.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Textbook chapter written 237 years later.",
      sortReason: "Published in 2021 to summarize 1780s trade\u2014this is Secondary Analysis."
    },
    // --- Topic: mill_apprentice ---
    {
      id: "art_mill_apprentice_p",
      title: "Weaver\u2019s Letter Home",
      shortLabel: "1882 Mill Letter",
      type: "primary",
      eraId: "industrial",
      topicKey: "mill_apprentice",
      spriteKey: "letter_envelope",
      author: "Cora Vance, Textile Mill Apprentice",
      date: "October 14, 1882",
      proximity: "Eyewitness working 12-hour shifts beside steam looms",
      purpose: "Warn her younger sister about factory noise and strict bells",
      excerpt: '"The brass bell rings before dawn, and the clatter of forty steam looms fills our ears until lantern-light."',
      blindSpot: "Reflects one young worker\u2019s harsh experience; may not describe every mill town.",
      lensCue: "EYEWITNESS RECORD \u2014 Handwritten by a mill worker in 1882.",
      sortReason: "Written firsthand in 1882 by an apprentice in the mill\u2014this is a Primary Witness source."
    },
    {
      id: "art_mill_apprentice_s",
      title: "Steam & Shuttles: Labor History",
      shortLabel: "2019 Labor Ch.",
      type: "secondary",
      eraId: "industrial",
      topicKey: "mill_apprentice",
      spriteKey: "textbook_chapter",
      author: "Dr. Samuel Osei, Economic Historian",
      date: "Published 2019 (137 years later)",
      proximity: "Later historian comparing census tables and worker letters",
      purpose: "Analyze how mechanization altered youth labor in the 1880s",
      excerpt: '"While steam looms tripled cloth output by 1885, archival letters reveal grueling schedules that eventually spurred labor laws."',
      blindSpot: "Broad statistical trends can smooth over individual workers\u2019 daily emotions.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Published 137 years after the event.",
      sortReason: "Written in 2019 by a historian 137 years later\u2014this is Secondary Analysis."
    },
    // --- Topic: rail_charter ---
    {
      id: "art_rail_charter_p",
      title: "Ironridge Rail Right-of-Way Charter",
      shortLabel: "1869 Rail Charter",
      type: "primary",
      eraId: "industrial",
      topicKey: "rail_charter",
      spriteKey: "treaty_scroll",
      author: "Ironridge County Commissioners",
      date: "March 3, 1869",
      proximity: "Original legal grant issued before track construction",
      purpose: "Authorize land parcels for a freight depot and grain siding",
      excerpt: '"The Valley Line Company is granted sixty feet of grading across Meadow Creek in exchange for a public grain platform."',
      blindSpot: "Written by town boosters who favored rail expansion over displaced pasture owners.",
      lensCue: "EYEWITNESS RECORD \u2014 Original 1869 municipal charter document.",
      sortReason: "An original legal charter signed in 1869\u2014this is a Primary Witness source."
    },
    {
      id: "art_rail_charter_s",
      title: "Microfiche: Rails Across the Valley",
      shortLabel: "2014 Rail Doc",
      type: "secondary",
      eraId: "industrial",
      topicKey: "rail_charter",
      spriteKey: "microfiche_card",
      author: "Midland Heritage Film Series",
      date: "Aired 2014 (145 years later)",
      proximity: "Modern documentary script interviewing rail historians",
      purpose: "Trace how 1869 rail charters shifted rural farm markets",
      excerpt: '"Towns along the 1869 Ironridge depot doubled their wheat shipments within a decade, while off-line villages shrank."',
      blindSpot: "Dramatizes economic winners and losers for television pacing.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Modern documentary aired 145 years later.",
      sortReason: "A 2014 documentary transcript analyzing 1869 events\u2014this is Secondary Analysis."
    },
    // --- Topic: foundry_diary ---
    {
      id: "art_foundry_diary_p",
      title: "Ironworks Shift Notebook",
      shortLabel: "1897 Shift Diary",
      type: "primary",
      eraId: "industrial",
      topicKey: "foundry_diary",
      spriteKey: "wartime_diary",
      author: "Martin Kowalski, Furnace Tender",
      date: "August 22, 1897",
      proximity: "Eyewitness worker logging floor hazards after shifts",
      purpose: "Record safety incidents to present to the shop committee",
      excerpt: '"No spark shields were hung by Ladle Three today; two apprentices blistered their boots before the foreman halted pouring."',
      blindSpot: "Compiled to build a case for safety reforms, emphasizing the worst incidents.",
      lensCue: "EYEWITNESS RECORD \u2014 Kept directly by a foundry worker in 1897.",
      sortReason: "A firsthand workplace notebook written in 1897\u2014this is a Primary Witness source."
    },
    {
      id: "art_foundry_diary_s",
      title: "Forging Safer Shops (1880\u20131910)",
      shortLabel: "2020 Safety Study",
      type: "secondary",
      eraId: "industrial",
      topicKey: "foundry_diary",
      spriteKey: "textbook_chapter",
      author: "Dr. Priya Nair, Industrial Historian",
      date: "Published 2020 (123 years later)",
      proximity: "Scholar reviewing factory inspection reports and diaries",
      purpose: "Explain how worker petitions led to early safety standards",
      excerpt: '"Late-1890s shop journals like Kowalski\u2019s gave state inspectors concrete evidence to require protective ladle guards."',
      blindSpot: "Focuses on legislative outcomes rather than everyday camaraderie among crews.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Scholarly book published 123 years later.",
      sortReason: "A 2020 scholarly study interpreting 1897 diaries\u2014this is Secondary Analysis."
    },
    // --- Topic: homefront_diary ---
    {
      id: "art_homefront_diary_p",
      title: "Ration Kitchen Field Diary",
      shortLabel: "1943 Kitchen Diary",
      type: "primary",
      eraId: "civic",
      topicKey: "homefront_diary",
      spriteKey: "wartime_diary",
      author: "Evelyn Cho, Neighborhood Block Warden",
      date: "February 9, 1943",
      proximity: "Eyewitness resident managing ration books during wartime",
      purpose: "Personal wartime journal noting recipes and neighborhood morale",
      excerpt: '"Traded two sugar stamps with Mrs. Halvorsen for extra canning lids; our street planted six new garden plots behind the school."',
      blindSpot: "Describes one tight-knit city block; rural households faced different shortages.",
      lensCue: "EYEWITNESS RECORD \u2014 Personal diary kept during 1943 rationing.",
      sortReason: "A wartime diary written firsthand in 1943\u2014this is a Primary Witness source."
    },
    {
      id: "art_homefront_diary_s",
      title: "Microfiche: Homefront Rationing",
      shortLabel: "2016 Homefront Doc",
      type: "secondary",
      eraId: "civic",
      topicKey: "homefront_diary",
      spriteKey: "microfiche_card",
      author: "Civic History Broadcast Archive",
      date: "Produced 2016 (73 years later)",
      proximity: "Modern documentary transcript synthesizing wartime archives",
      purpose: "Show students how national ration quotas worked in everyday homes",
      excerpt: '"Historians highlight how 1943 ration stamps and neighborhood victory gardens turned household cooking into a civic effort."',
      blindSpot: "Emphasizes patriotic cooperation and mentions black-market frustration only briefly.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Documentary produced 73 years later.",
      sortReason: "A 2016 documentary summarizing 1943 rationing\u2014this is Secondary Analysis."
    },
    // --- Topic: transit_letter ---
    {
      id: "art_transit_letter_p",
      title: "Cedarline Carpool Organizer Letter",
      shortLabel: "1956 Transit Letter",
      type: "primary",
      eraId: "civic",
      topicKey: "transit_letter",
      spriteKey: "letter_envelope",
      author: "Marcus Bell, Community Driver",
      date: "May 17, 1956",
      proximity: "Firsthand participant coordinating volunteer rides",
      purpose: "Share pickup corners and schedules with fellow commuters",
      excerpt: '"Meet by the Elm Street bakery at 6:40 sharp; twelve volunteer station wagons are covering the morning mill run."',
      blindSpot: "Focuses on logistics and morale; does not include statements from transit officials.",
      lensCue: "EYEWITNESS RECORD \u2014 Written by a participant during the 1956 boycott.",
      sortReason: "A firsthand organizer letter from 1956\u2014this is a Primary Witness source."
    },
    {
      id: "art_transit_letter_s",
      title: "Chapter 9: Grassroots Civic Action",
      shortLabel: "2022 Civic Ch. 9",
      type: "secondary",
      eraId: "civic",
      topicKey: "transit_letter",
      spriteKey: "textbook_chapter",
      author: "Dr. Miriam Delgado, Civic Historian",
      date: "Published 2022 (66 years later)",
      proximity: "Modern textbook author reviewing interviews and flyers",
      purpose: "Teach middle-schoolers how coordinated carpools sustained boycotts",
      excerpt: '"The 1956 Cedarline transit boycott succeeded largely because volunteer dispatch networks kept commuters moving for eleven weeks."',
      blindSpot: "Summarizes eleven weeks of effort in two pages, leaving out individual setbacks.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Textbook chapter published 66 years later.",
      sortReason: "A 2022 textbook chapter summarizing the 1956 boycott\u2014this is Secondary Analysis."
    },
    // --- Topic: armistice_accord ---
    {
      id: "art_armistice_accord_p",
      title: "Riverbend Reconstruction Accord",
      shortLabel: "1919 Relief Accord",
      type: "primary",
      eraId: "civic",
      topicKey: "armistice_accord",
      spriteKey: "treaty_scroll",
      author: "Joint Municipal Relief Delegates",
      date: "October 28, 1919",
      proximity: "Official signed document drafted at the postwar council",
      purpose: "Establish bridge repair funds and grain relief across three counties",
      excerpt: '"Delegates pledge joint timber and rail shipments to rebuild the Riverbend crossing before the spring thaw."',
      blindSpot: "States formal promises on paper, not whether every shipment arrived on time.",
      lensCue: "EYEWITNESS RECORD \u2014 Original signed 1919 reconstruction accord.",
      sortReason: "The original 1919 accord signed by delegates\u2014this is a Primary Witness source."
    },
    {
      id: "art_armistice_accord_s",
      title: "Microfiche: Rebuilding After 1919",
      shortLabel: "2015 Accord Review",
      type: "secondary",
      eraId: "civic",
      topicKey: "armistice_accord",
      spriteKey: "microfiche_card",
      author: "Institute for Diplomatic Studies",
      date: "Published 2015 (96 years later)",
      proximity: "Modern scholars evaluating postwar budget ledgers",
      purpose: "Assess how effectively the 1919 accord delivered promised aid",
      excerpt: '"Audit records reviewed decades later show bridge repairs finished ahead of schedule, though grain deliveries lagged in mountain parishes."',
      blindSpot: "Evaluates success mainly through budget figures rather than residents\u2019 stories.",
      lensCue: "RETROSPECTIVE ANALYSIS \u2014 Scholarly review written 96 years later.",
      sortReason: "A 2015 scholarly review evaluating the 1919 accord\u2014this is Secondary Analysis."
    }
  ];
  function getArtifactById(id) {
    return ARTIFACTS.find((a) => a.id === id);
  }
  function getEraById(id) {
    return ERAS.find((e) => e.id === id) ?? ERAS[0];
  }

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameBus = new eventemitter3_default();

  // src/scenes/VaultScene.ts
  var SHIFT_DURATION = 120;
  var BELT_SPEED_NORM = 0.042;
  var MAX_ON_BELT = 4;
  var VaultScene = class extends import_phaser.default.Scene {
    screen = "title";
    score = 0;
    bestScore = 0;
    streak = 0;
    maxStreak = 0;
    timeLeft = SHIFT_DURATION;
    sortedCount = 0;
    mistakesCount = 0;
    pairingsCompleted = 0;
    unlockedEras = ["maritime"];
    currentEraId = "maritime";
    magnifyingGlassActive = false;
    chronologySealUnlocked = false;
    chronologySealActive = false;
    paused = false;
    activeQuestionIndex = 0;
    completedQuestionIds = /* @__PURE__ */ new Set();
    selectedArtifactId = null;
    selectedPrimaryId = null;
    selectedSecondaryId = null;
    primaryBin = [];
    secondaryBin = [];
    conveyorItems = [];
    spawnQueue = [];
    spawnCooldown = 0;
    beltScrollX = 0;
    // Display objects recreated on create()
    bgImage;
    beltTile;
    beltFrameGfx;
    primaryBinContainer;
    secondaryBinContainer;
    primaryStackGroup;
    secondaryStackGroup;
    primaryBinZone;
    secondaryBinZone;
    primaryBinLabel;
    secondaryBinLabel;
    primaryCountText;
    secondaryCountText;
    titleBeltItems = [];
    // Layout metrics
    beltLeft = 80;
    beltRight = 1200;
    beltY = 200;
    beltHeight = 110;
    binY = 330;
    binW = 280;
    binH = 82;
    onBestScoreSave;
    boundResize;
    busBound = false;
    constructor() {
      super({ key: "VaultScene" });
    }
    init() {
      this.screen = "title";
      this.score = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.timeLeft = SHIFT_DURATION;
      this.sortedCount = 0;
      this.mistakesCount = 0;
      this.pairingsCompleted = 0;
      this.unlockedEras = ["maritime"];
      this.currentEraId = "maritime";
      this.magnifyingGlassActive = false;
      this.chronologySealUnlocked = false;
      this.chronologySealActive = false;
      this.paused = false;
      this.activeQuestionIndex = 0;
      this.completedQuestionIds.clear();
      this.selectedArtifactId = null;
      this.selectedPrimaryId = null;
      this.selectedSecondaryId = null;
      this.primaryBin = [];
      this.secondaryBin = [];
      this.spawnQueue = [];
      this.spawnCooldown = 0;
    }
    setBestScore(best, onSave) {
      this.bestScore = Math.max(this.bestScore, best);
      this.onBestScoreSave = onSave;
      this.emitState();
    }
    preload() {
      this.load.image("vault_desk", "assets/backgrounds/vault_desk.png");
      this.load.image("conveyor_belt", "assets/backgrounds/conveyor_belt.png");
      this.load.image("wartime_diary", "assets/sprites/wartime_diary.png");
      this.load.image("treaty_scroll", "assets/sprites/treaty_scroll.png");
      this.load.image("textbook_chapter", "assets/sprites/textbook_chapter.png");
      this.load.image("microfiche_card", "assets/sprites/microfiche_card.png");
      this.load.image("letter_envelope", "assets/sprites/letter_envelope.png");
      this.load.image("magnifying_glass", "assets/sprites/magnifying_glass.png");
    }
    create() {
      this.conveyorItems = [];
      this.titleBeltItems = [];
      this.bgImage = this.add.image(0, 0, "vault_desk").setOrigin(0.5);
      this.beltTile = this.add.tileSprite(0, 0, 1e3, 120, "conveyor_belt").setOrigin(0.5);
      this.beltFrameGfx = this.add.graphics();
      this.primaryBinContainer = this.add.container(0, 0);
      this.secondaryBinContainer = this.add.container(0, 0);
      this.primaryStackGroup = this.add.container(0, 0);
      this.secondaryStackGroup = this.add.container(0, 0);
      this.buildBinVisuals();
      this.buildTitleShowcase();
      this.applyLayout(this.scale.width, this.scale.height);
      this.boundResize = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResize);
      this.bindBusEvents();
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
        this.unbindBusEvents();
      });
      this.emitState();
    }
    bindBusEvents() {
      if (this.busBound) return;
      this.busBound = true;
      gameBus.on("ui:start", this.handleStartShift, this);
      gameBus.on("ui:restart", this.handleStartShift, this);
      gameBus.on("ui:sort", this.handleSortSelected, this);
      gameBus.on("ui:select-bin-item", this.handleSelectBinItem, this);
      gameBus.on("ui:pair-submit", this.handlePairSubmit, this);
      gameBus.on("ui:toggle-lens", this.handleToggleLens, this);
      gameBus.on("ui:toggle-seal", this.handleToggleSeal, this);
      gameBus.on("ui:cycle-select", this.handleCycleSelect, this);
      gameBus.on("ui:toggle-pause", this.handleTogglePause, this);
    }
    unbindBusEvents() {
      if (!this.busBound) return;
      this.busBound = false;
      gameBus.off("ui:start", this.handleStartShift, this);
      gameBus.off("ui:restart", this.handleStartShift, this);
      gameBus.off("ui:sort", this.handleSortSelected, this);
      gameBus.off("ui:select-bin-item", this.handleSelectBinItem, this);
      gameBus.off("ui:pair-submit", this.handlePairSubmit, this);
      gameBus.off("ui:toggle-lens", this.handleToggleLens, this);
      gameBus.off("ui:toggle-seal", this.handleToggleSeal, this);
      gameBus.off("ui:cycle-select", this.handleCycleSelect, this);
      gameBus.off("ui:toggle-pause", this.handleTogglePause, this);
    }
    buildBinVisuals() {
      const pBg = this.add.graphics();
      this.primaryBinContainer.add(pBg);
      this.primaryBinContainer.setData("bg", pBg);
      this.primaryBinLabel = this.add.text(0, -24, "PRIMARY WITNESS", {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#f9e3b4",
        stroke: "#26170c",
        strokeThickness: 3
      }).setOrigin(0.5);
      this.primaryCountText = this.add.text(0, 26, "0 cataloged  \u2022  Click or Drop [1]", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        color: "#e6c88e"
      }).setOrigin(0.5);
      this.primaryBinContainer.add([this.primaryStackGroup, this.primaryBinLabel, this.primaryCountText]);
      const sBg = this.add.graphics();
      this.secondaryBinContainer.add(sBg);
      this.secondaryBinContainer.setData("bg", sBg);
      this.secondaryBinLabel = this.add.text(0, -24, "SECONDARY ANALYSIS", {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#cde9e6",
        stroke: "#0e2223",
        strokeThickness: 3
      }).setOrigin(0.5);
      this.secondaryCountText = this.add.text(0, 26, "0 cataloged  \u2022  Click or Drop [2]", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        color: "#9fd0cb"
      }).setOrigin(0.5);
      this.secondaryBinContainer.add([
        this.secondaryStackGroup,
        this.secondaryBinLabel,
        this.secondaryCountText
      ]);
      this.primaryBinContainer.setInteractive(
        new import_phaser.default.Geom.Rectangle(-160, -45, 320, 90),
        import_phaser.default.Geom.Rectangle.Contains
      );
      this.primaryBinContainer.on("pointerdown", () => {
        if (this.screen === "playing" && !this.paused) {
          this.handleSortSelected("primary");
        }
      });
      this.secondaryBinContainer.setInteractive(
        new import_phaser.default.Geom.Rectangle(-160, -45, 320, 90),
        import_phaser.default.Geom.Rectangle.Contains
      );
      this.secondaryBinContainer.on("pointerdown", () => {
        if (this.screen === "playing" && !this.paused) {
          this.handleSortSelected("secondary");
        }
      });
    }
    drawBinBox(gfx, w, h, fillColor, borderColor, highlight = false) {
      gfx.clear();
      gfx.fillStyle(1313541, 0.45);
      gfx.fillRoundedRect(-w / 2 + 4, -h / 2 + 5, w, h, 12);
      gfx.fillStyle(fillColor, highlight ? 0.96 : 0.88);
      gfx.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
      gfx.lineStyle(2, borderColor, highlight ? 1 : 0.78);
      gfx.strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 10);
      gfx.lineStyle(highlight ? 3 : 2, highlight ? 16308095 : borderColor, 1);
      gfx.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
    }
    buildTitleShowcase() {
      const keys = [
        "wartime_diary",
        "treaty_scroll",
        "textbook_chapter",
        "microfiche_card",
        "letter_envelope"
      ];
      for (let i = 0; i < keys.length; i++) {
        const img = this.add.image(0, 0, keys[i]).setOrigin(0.5);
        img.setData("xNorm", i / keys.length);
        img.setAlpha(0.92);
        this.titleBeltItems.push(img);
      }
    }
    applyLayout(w, h) {
      if (!this.bgImage || !this.beltTile) return;
      const compact = h < 500 || w < 900;
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      const bgScale = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      const topSafe = compact ? Math.max(62, h * 0.17) : Math.max(92, h * 0.14);
      this.beltHeight = compact ? Math.max(66, Math.min(86, h * 0.2)) : Math.max(94, Math.min(122, h * 0.17));
      this.beltY = topSafe + this.beltHeight * 0.54;
      const sidePad = compact ? 18 : Math.max(36, w * 0.04);
      this.beltLeft = sidePad;
      this.beltRight = w - sidePad;
      const beltW = Math.max(240, this.beltRight - this.beltLeft);
      this.beltTile.setPosition(w / 2, this.beltY);
      this.beltTile.setSize(beltW, this.beltHeight);
      const tileScale = this.beltHeight / 1024;
      this.beltTile.setTileScale(tileScale, tileScale);
      this.beltFrameGfx.clear();
      this.beltFrameGfx.fillStyle(1247748, 0.5);
      this.beltFrameGfx.fillRoundedRect(
        this.beltLeft - 6,
        this.beltY - this.beltHeight / 2 + 6,
        beltW + 12,
        this.beltHeight + 4,
        10
      );
      this.beltFrameGfx.lineStyle(3, 13146955, 0.95);
      this.beltFrameGfx.strokeRoundedRect(
        this.beltLeft - 2,
        this.beltY - this.beltHeight / 2 - 2,
        beltW + 4,
        this.beltHeight + 4,
        8
      );
      this.beltFrameGfx.fillStyle(3810324, 1);
      this.beltFrameGfx.fillRoundedRect(this.beltLeft - 14, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);
      this.beltFrameGfx.fillRoundedRect(this.beltRight - 6, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);
      this.beltFrameGfx.lineStyle(2, 14200930, 1);
      this.beltFrameGfx.strokeRoundedRect(this.beltLeft - 14, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);
      this.beltFrameGfx.strokeRoundedRect(this.beltRight - 6, this.beltY - this.beltHeight / 2 - 6, 20, this.beltHeight + 12, 6);
      this.binH = compact ? Math.max(54, Math.min(68, h * 0.16)) : Math.max(76, Math.min(92, h * 0.125));
      this.binY = this.beltY + this.beltHeight * 0.5 + this.binH * 0.5 + (compact ? 8 : 14);
      this.binW = Math.min(340, Math.max(190, beltW * 0.42));
      const binGap = Math.min(48, Math.max(16, beltW * 0.04));
      const pX = w / 2 - this.binW / 2 - binGap / 2;
      const sX = w / 2 + this.binW / 2 + binGap / 2;
      this.primaryBinContainer.setPosition(pX, this.binY);
      this.secondaryBinContainer.setPosition(sX, this.binY);
      const pBg = this.primaryBinContainer.getData("bg");
      const sBg = this.secondaryBinContainer.getData("bg");
      this.drawBinBox(pBg, this.binW, this.binH, 4927255, 14197324, false);
      this.drawBinBox(sBg, this.binW, this.binH, 1587258, 6202784, false);
      this.primaryBinLabel.setPosition(0, -this.binH * 0.28).setFontSize(compact ? "12px" : "15px");
      this.secondaryBinLabel.setPosition(0, -this.binH * 0.28).setFontSize(compact ? "12px" : "15px");
      this.primaryCountText.setPosition(0, this.binH * 0.3).setFontSize(compact ? "10px" : "11px");
      this.secondaryCountText.setPosition(0, this.binH * 0.3).setFontSize(compact ? "10px" : "11px");
      this.primaryBinContainer.input?.hitArea.setTo(-this.binW / 2, -this.binH / 2, this.binW, this.binH);
      this.secondaryBinContainer.input?.hitArea.setTo(-this.binW / 2, -this.binH / 2, this.binW, this.binH);
      this.primaryBinZone = new import_phaser.default.Geom.Rectangle(
        pX - this.binW / 2,
        this.binY - this.binH / 2,
        this.binW,
        this.binH
      );
      this.secondaryBinZone = new import_phaser.default.Geom.Rectangle(
        sX - this.binW / 2,
        this.binY - this.binH / 2,
        this.binW,
        this.binH
      );
      const itemScale = this.beltHeight * 0.78 / 256;
      for (const item of this.conveyorItems) {
        if (!item.dragging) {
          item.container.setPosition(
            this.beltLeft + 44 + item.xNorm * Math.max(120, beltW - 88),
            this.beltY + item.yJitter
          );
        }
        item.sprite.setScale(itemScale);
        item.shadow.setDisplaySize(this.beltHeight * 0.66, this.beltHeight * 0.26);
        item.shadow.setPosition(4, this.beltHeight * 0.28);
        item.halo.setRadius(this.beltHeight * 0.43);
        item.sealGlow.setRadius(this.beltHeight * 0.48);
        item.tagBg.setPosition(0, this.beltHeight * 0.42);
        item.tagText.setPosition(0, this.beltHeight * 0.42);
      }
      for (const tImg of this.titleBeltItems) {
        tImg.setScale(itemScale);
      }
      const showBins = this.screen !== "title";
      this.primaryBinContainer.setVisible(showBins);
      this.secondaryBinContainer.setVisible(showBins);
    }
    // --- Game Lifecycle ---
    handleStartShift() {
      audio.unlockAndStartBgm();
      audio.play("ui_tap", 0.6);
      for (const item of this.conveyorItems) {
        item.container.destroy();
      }
      this.conveyorItems = [];
      this.primaryStackGroup.removeAll(true);
      this.secondaryStackGroup.removeAll(true);
      for (const img of this.titleBeltItems) {
        img.setVisible(false);
      }
      this.primaryBinContainer.setVisible(true);
      this.secondaryBinContainer.setVisible(true);
      this.screen = "playing";
      this.score = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.timeLeft = SHIFT_DURATION;
      this.sortedCount = 0;
      this.mistakesCount = 0;
      this.pairingsCompleted = 0;
      this.unlockedEras = ["maritime"];
      this.currentEraId = "maritime";
      this.magnifyingGlassActive = false;
      this.chronologySealUnlocked = false;
      this.chronologySealActive = false;
      this.paused = false;
      this.activeQuestionIndex = 0;
      this.completedQuestionIds.clear();
      this.selectedArtifactId = null;
      this.selectedPrimaryId = null;
      this.selectedSecondaryId = null;
      this.primaryBin = [];
      this.secondaryBin = [];
      this.updateBinCounts();
      this.refillQueueForCurrentEra();
      this.spawnNextArtifact(0.28);
      this.spawnNextArtifact(0.06);
      this.spawnCooldown = 2.4;
      if (this.conveyorItems.length > 0) {
        this.selectArtifact(this.conveyorItems[0].artifact.id);
      }
      gameBus.emit("feedback", {
        kind: "info",
        title: "Shift Started \u2014 Maritime Wing",
        detail: "Inspect each artifact, sort Primary vs. Secondary, then pair 2 matching sources to answer the Research Question!"
      });
      this.emitState();
    }
    getActiveQuestion() {
      const remaining = RESEARCH_QUESTIONS.filter(
        (q) => this.unlockedEras.includes(q.eraId) && !this.completedQuestionIds.has(q.id)
      );
      if (remaining.length === 0) {
        const anyRemaining = RESEARCH_QUESTIONS.filter((q) => !this.completedQuestionIds.has(q.id));
        return anyRemaining[0] ?? null;
      }
      return remaining[this.activeQuestionIndex % remaining.length];
    }
    refillQueueForCurrentEra() {
      const activeQ = this.getActiveQuestion();
      const sortedIds = /* @__PURE__ */ new Set([
        ...this.primaryBin.map((s) => s.artifact.id),
        ...this.secondaryBin.map((s) => s.artifact.id)
      ]);
      const onBeltIds = new Set(this.conveyorItems.map((c) => c.artifact.id));
      const queuedIds = new Set(this.spawnQueue.map((a) => a.id));
      const neededForActive = activeQ ? ARTIFACTS.filter(
        (a) => a.topicKey === activeQ.topicKey && !sortedIds.has(a.id) && !onBeltIds.has(a.id) && !queuedIds.has(a.id)
      ) : [];
      const eraPool = ARTIFACTS.filter(
        (a) => this.unlockedEras.includes(a.eraId) && !sortedIds.has(a.id) && !onBeltIds.has(a.id) && !queuedIds.has(a.id) && (!activeQ || a.topicKey !== activeQ.topicKey)
      );
      for (const a of neededForActive) {
        this.spawnQueue.unshift(a);
      }
      for (const a of eraPool) {
        this.spawnQueue.push(a);
      }
    }
    spawnNextArtifact(startXNorm = 0.02) {
      if (this.conveyorItems.length >= MAX_ON_BELT) return;
      if (this.spawnQueue.length === 0) {
        this.refillQueueForCurrentEra();
      }
      const artifact = this.spawnQueue.shift();
      if (!artifact) return;
      const beltW = Math.max(240, this.beltRight - this.beltLeft);
      const x = this.beltLeft + 44 + startXNorm * Math.max(120, beltW - 88);
      const yJitter = (this.conveyorItems.length % 2 === 0 ? -1 : 1) * 5;
      const y = this.beltY + yJitter;
      const itemScale = this.beltHeight * 0.78 / 256;
      const container = this.add.container(x, y);
      const sealGlow = this.add.circle(0, 0, this.beltHeight * 0.48, 15911244, 0.24).setStrokeStyle(3, 16308095, 0.9).setVisible(false);
      const halo = this.add.circle(0, 0, this.beltHeight * 0.43, 16773314, 0.22).setStrokeStyle(3, 16769162, 1).setVisible(false);
      const shadow = this.add.ellipse(4, this.beltHeight * 0.28, this.beltHeight * 0.66, this.beltHeight * 0.26, 985091, 0.36);
      const sprite = this.add.image(0, 0, artifact.spriteKey).setScale(itemScale);
      const tagBg = this.add.rectangle(0, this.beltHeight * 0.42, 118, 18, 2496525, 0.88).setStrokeStyle(1, 13146955, 0.85);
      const tagText = this.add.text(0, this.beltHeight * 0.42, artifact.shortLabel, {
        fontFamily: '"Space Mono", monospace',
        fontSize: "10px",
        color: "#f9e8c8"
      }).setOrigin(0.5);
      container.add([sealGlow, halo, shadow, sprite, tagBg, tagText]);
      const hitRadius = Math.max(44, this.beltHeight * 0.48);
      container.setSize(hitRadius * 2, hitRadius * 2);
      container.setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(container);
      const item = {
        artifact,
        container,
        sprite,
        shadow,
        halo,
        sealGlow,
        tagBg,
        tagText,
        xNorm: startXNorm,
        yJitter,
        dragging: false
      };
      container.on("pointerdown", () => {
        if (this.screen !== "playing" || this.paused) return;
        audio.unlockAndStartBgm();
        this.selectArtifact(artifact.id);
      });
      container.on("dragstart", () => {
        if (this.screen !== "playing" || this.paused) return;
        item.dragging = true;
        container.setDepth(50);
        this.selectArtifact(artifact.id);
      });
      container.on("drag", (_pointer, dragX, dragY) => {
        if (!item.dragging) return;
        container.setPosition(dragX, dragY);
        this.highlightBinHover(dragX, dragY);
      });
      container.on("dragend", () => {
        if (!item.dragging) return;
        item.dragging = false;
        container.setDepth(10);
        this.highlightBinHover(-999, -999);
        const cx = container.x;
        const cy = container.y;
        if (this.primaryBinZone && import_phaser.default.Geom.Rectangle.Contains(this.primaryBinZone, cx, cy)) {
          this.sortArtifactItem(item, "primary");
        } else if (this.secondaryBinZone && import_phaser.default.Geom.Rectangle.Contains(this.secondaryBinZone, cx, cy)) {
          this.sortArtifactItem(item, "secondary");
        } else {
          const curBeltW = Math.max(120, this.beltRight - this.beltLeft - 88);
          const snapX = this.beltLeft + 44 + item.xNorm * curBeltW;
          this.tweens.add({
            targets: container,
            x: snapX,
            y: this.beltY + item.yJitter,
            duration: 180,
            ease: "Cubic.easeOut"
          });
        }
      });
      container.setScale(0.75);
      this.tweens.add({
        targets: container,
        scale: 1,
        duration: 200,
        ease: "Back.easeOut"
      });
      this.conveyorItems.push(item);
      this.refreshItemVisualHighlights();
      if (!this.selectedArtifactId) {
        this.selectArtifact(artifact.id);
      }
    }
    highlightBinHover(x, y) {
      const overP = Boolean(this.primaryBinZone && import_phaser.default.Geom.Rectangle.Contains(this.primaryBinZone, x, y));
      const overS = Boolean(
        this.secondaryBinZone && import_phaser.default.Geom.Rectangle.Contains(this.secondaryBinZone, x, y)
      );
      const pBg = this.primaryBinContainer.getData("bg");
      const sBg = this.secondaryBinContainer.getData("bg");
      this.drawBinBox(pBg, this.binW, this.binH, 4927255, 14197324, overP);
      this.drawBinBox(sBg, this.binW, this.binH, 1587258, 6202784, overS);
    }
    selectArtifact(artifactId) {
      this.selectedArtifactId = artifactId;
      this.refreshItemVisualHighlights();
      const art = artifactId ? getArtifactById(artifactId) ?? null : null;
      gameBus.emit("artifact:selected", art);
      this.emitState();
    }
    refreshItemVisualHighlights() {
      const activeQ = this.getActiveQuestion();
      for (const item of this.conveyorItems) {
        const isSelected = item.artifact.id === this.selectedArtifactId;
        item.halo.setVisible(isSelected);
        item.container.setDepth(isSelected ? 25 : 10);
        const matchesQuestion = this.chronologySealUnlocked && this.chronologySealActive && activeQ !== null && item.artifact.topicKey === activeQ.topicKey;
        item.sealGlow.setVisible(matchesQuestion);
      }
    }
    handleCycleSelect() {
      if (this.screen !== "playing" || this.paused || this.conveyorItems.length === 0) return;
      audio.play("ui_tap", 0.45);
      const idx = this.conveyorItems.findIndex((i) => i.artifact.id === this.selectedArtifactId);
      const next = this.conveyorItems[(idx + 1) % this.conveyorItems.length];
      this.selectArtifact(next.artifact.id);
    }
    handleSortSelected(bin) {
      if (this.screen !== "playing" || this.paused) return;
      audio.unlockAndStartBgm();
      let item = this.conveyorItems.find((i) => i.artifact.id === this.selectedArtifactId);
      if (!item && this.conveyorItems.length > 0) {
        item = [...this.conveyorItems].sort((a, b) => b.xNorm - a.xNorm)[0];
        this.selectArtifact(item.artifact.id);
      }
      if (!item) return;
      this.sortArtifactItem(item, bin);
    }
    sortArtifactItem(item, chosenBin) {
      const artifact = item.artifact;
      const isCorrect = artifact.type === chosenBin;
      const targetBin = chosenBin === "primary" ? this.primaryBinContainer : this.secondaryBinContainer;
      if (isCorrect) {
        this.conveyorItems = this.conveyorItems.filter((c) => c !== item);
        this.sortedCount += 1;
        this.streak += 1;
        this.maxStreak = Math.max(this.maxStreak, this.streak);
        const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
        const pts = 100 * mult;
        this.score += pts;
        const sortedEntry = {
          artifact,
          sortedAt: this.time.now,
          paired: false
        };
        if (chosenBin === "primary") {
          this.primaryBin.push(sortedEntry);
        } else {
          this.secondaryBin.push(sortedEntry);
        }
        const activeQ = this.getActiveQuestion();
        if (activeQ && artifact.topicKey === activeQ.topicKey) {
          if (chosenBin === "primary" && !this.selectedPrimaryId) {
            this.selectedPrimaryId = artifact.id;
          } else if (chosenBin === "secondary" && !this.selectedSecondaryId) {
            this.selectedSecondaryId = artifact.id;
          }
        }
        audio.play("chime", 0.72);
        audio.play("paper_stack", 0.65);
        const flyContainer = item.container;
        flyContainer.disableInteractive();
        this.tweens.add({
          targets: flyContainer,
          x: targetBin.x,
          y: targetBin.y,
          scale: 0.32,
          alpha: 0.2,
          duration: 260,
          ease: "Cubic.easeIn",
          onComplete: () => {
            flyContainer.destroy();
            this.addStackedCardVisual(chosenBin, artifact.spriteKey);
            this.spawnSparkles(targetBin.x, targetBin.y, chosenBin === "primary" ? 16173415 : 7260610);
          }
        });
        this.updateBinCounts();
        gameBus.emit("feedback", {
          kind: "success",
          title: `Cataloged as ${chosenBin === "primary" ? "Primary Witness" : "Secondary Analysis"}!`,
          detail: artifact.title,
          scoreDelta: pts
        });
        if (this.conveyorItems.length > 0) {
          const nextItem = [...this.conveyorItems].sort((a, b) => b.xNorm - a.xNorm)[0];
          this.selectArtifact(nextItem.artifact.id);
        } else {
          this.selectArtifact(null);
        }
        this.spawnCooldown = Math.min(this.spawnCooldown, 0.75);
        this.saveBestScoreIfNeeded();
        this.emitState();
      } else {
        this.mistakesCount += 1;
        this.streak = 0;
        this.timeLeft = Math.max(0, this.timeLeft - 6);
        audio.play("buzz_thud", 0.75);
        this.cameras.main.shake(180, 4e-3);
        const curBeltW = Math.max(120, this.beltRight - this.beltLeft - 88);
        const snapX = this.beltLeft + 44 + item.xNorm * curBeltW;
        item.sprite.setTint(16739159).setTintMode(import_phaser.default.TintModes.FILL);
        this.time.delayedCall(220, () => {
          if (item.sprite && item.sprite.active) {
            item.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
        });
        this.tweens.add({
          targets: item.container,
          x: snapX,
          y: this.beltY + item.yJitter,
          duration: 220,
          ease: "Back.easeOut"
        });
        gameBus.emit("feedback", {
          kind: "error",
          title: "Misfiled Source (-6s)",
          detail: artifact.sortReason,
          timeDelta: -6
        });
        if (this.timeLeft <= 0) {
          this.endShift(false);
          return;
        }
        this.emitState();
      }
    }
    addStackedCardVisual(bin, spriteKey) {
      const group = bin === "primary" ? this.primaryStackGroup : this.secondaryStackGroup;
      const count = group.length;
      const col = count % 5;
      const row = Math.floor(count / 5);
      const offsetX = -this.binW * 0.28 + col * 24 + row % 2 * 5;
      const offsetY = 4 - row * 4;
      const mini = this.add.image(offsetX, offsetY, spriteKey).setScale(0.14).setAngle((col - 2) * 4);
      mini.setAlpha(0);
      group.add(mini);
      this.tweens.add({
        targets: mini,
        alpha: 0.92,
        scale: 0.16,
        duration: 200,
        ease: "Back.easeOut"
      });
    }
    spawnSparkles(x, y, color) {
      for (let i = 0; i < 8; i++) {
        const angle = Math.PI * 2 * i / 8 + Math.random() * 0.3;
        const dist = 26 + Math.random() * 28;
        const dot = this.add.circle(x, y, 4, color, 0.95).setDepth(60);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.2,
          duration: 420,
          ease: "Cubic.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    updateBinCounts() {
      const pOpen = this.primaryBin.filter((i) => !i.paired).length;
      const sOpen = this.secondaryBin.filter((i) => !i.paired).length;
      this.primaryCountText.setText(`${pOpen} ready  \u2022  Click or Drop [1]`);
      this.secondaryCountText.setText(`${sOpen} ready  \u2022  Click or Drop [2]`);
    }
    // --- Pairing Research Questions ---
    handleSelectBinItem(bin, artifactId) {
      if (this.screen !== "playing" || this.paused) return;
      audio.play("ui_tap", 0.5);
      if (bin === "primary") {
        this.selectedPrimaryId = this.selectedPrimaryId === artifactId ? null : artifactId;
      } else {
        this.selectedSecondaryId = this.selectedSecondaryId === artifactId ? null : artifactId;
      }
      this.emitState();
    }
    handlePairSubmit() {
      if (this.screen !== "playing" || this.paused) return;
      const activeQ = this.getActiveQuestion();
      if (!activeQ || !this.selectedPrimaryId || !this.selectedSecondaryId) return;
      const pEntry = this.primaryBin.find((b) => b.artifact.id === this.selectedPrimaryId && !b.paired);
      const sEntry = this.secondaryBin.find(
        (b) => b.artifact.id === this.selectedSecondaryId && !b.paired
      );
      if (!pEntry || !sEntry) return;
      const matchPrimary = pEntry.artifact.topicKey === activeQ.topicKey;
      const matchSecondary = sEntry.artifact.topicKey === activeQ.topicKey;
      if (matchPrimary && matchSecondary) {
        pEntry.paired = true;
        sEntry.paired = true;
        this.selectedPrimaryId = null;
        this.selectedSecondaryId = null;
        this.completedQuestionIds.add(activeQ.id);
        this.pairingsCompleted += 1;
        this.streak += 1;
        this.maxStreak = Math.max(this.maxStreak, this.streak);
        const mult = Math.min(4, 1 + Math.floor(this.streak / 3));
        const pts = 250 * mult;
        this.score += pts;
        this.timeLeft = Math.min(SHIFT_DURATION + 30, this.timeLeft + 8);
        audio.play("pair_fanfare", 0.8);
        this.spawnSparkles(this.scale.width / 2, this.beltY - 40, 16769154);
        this.updateBinCounts();
        let unlockMessage = "";
        if (this.pairingsCompleted === 2 && !this.chronologySealUnlocked) {
          this.chronologySealUnlocked = true;
          this.chronologySealActive = true;
          unlockMessage = " Unlocked: Chronology Seal tool & Industrial Mills Wing!";
        }
        for (const era of ERAS) {
          if (this.pairingsCompleted >= era.unlockPairings && !this.unlockedEras.includes(era.id)) {
            this.unlockedEras.push(era.id);
            this.currentEraId = era.id;
            if (!unlockMessage) {
              unlockMessage = ` Unlocked new vault wing: ${era.name}!`;
            }
          }
        }
        gameBus.emit("feedback", {
          kind: unlockMessage ? "unlock" : "pair",
          title: `Research Question Answered! (+8s)`,
          detail: `Paired "${pEntry.artifact.shortLabel}" + "${sEntry.artifact.shortLabel}".${unlockMessage}`,
          timeDelta: 8,
          scoreDelta: pts
        });
        this.saveBestScoreIfNeeded();
        if (this.completedQuestionIds.size >= RESEARCH_QUESTIONS.length) {
          const timeBonus = Math.round(this.timeLeft * 10);
          this.score += timeBonus;
          this.saveBestScoreIfNeeded();
          this.endShift(true);
          return;
        }
        this.refillQueueForCurrentEra();
        this.refreshItemVisualHighlights();
        this.emitState();
      } else {
        this.mistakesCount += 1;
        this.streak = 0;
        this.timeLeft = Math.max(0, this.timeLeft - 6);
        audio.play("buzz_thud", 0.78);
        this.cameras.main.shake(180, 4e-3);
        const detail = !matchPrimary && !matchSecondary ? "Neither selected source answers the active Research Question\u2014check the dates and topics." : !matchPrimary ? `"${pEntry.artifact.shortLabel}" covers a different event than the Research Question.` : `"${sEntry.artifact.shortLabel}" covers a different event than the Research Question.`;
        gameBus.emit("feedback", {
          kind: "error",
          title: "Sources Don\u2019t Match Question (-6s)",
          detail,
          timeDelta: -6
        });
        this.selectedPrimaryId = null;
        this.selectedSecondaryId = null;
        if (this.timeLeft <= 0) {
          this.endShift(false);
          return;
        }
        this.emitState();
      }
    }
    // --- Archival Tools ---
    handleToggleLens() {
      if (this.screen !== "playing" || this.paused) return;
      this.magnifyingGlassActive = !this.magnifyingGlassActive;
      audio.play("lens_click", 0.75);
      this.emitState();
    }
    handleToggleSeal() {
      if (this.screen !== "playing" || this.paused || !this.chronologySealUnlocked) return;
      this.chronologySealActive = !this.chronologySealActive;
      audio.play("lens_click", 0.7);
      this.refreshItemVisualHighlights();
      this.emitState();
    }
    handleTogglePause() {
      if (this.screen !== "playing") return;
      this.paused = !this.paused;
      audio.play("ui_tap", 0.5);
      this.emitState();
    }
    saveBestScoreIfNeeded() {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.onBestScoreSave?.(this.bestScore);
      }
    }
    endShift(mastered) {
      this.screen = "gameover";
      this.paused = false;
      this.saveBestScoreIfNeeded();
      if (mastered) {
        audio.play("pair_fanfare", 0.85);
      } else {
        audio.play("chime", 0.6);
      }
      this.emitState();
    }
    // --- Update & Deterministic Simulation Step ---
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      const beltW = Math.max(120, this.beltRight - this.beltLeft - 88);
      if (this.screen === "title") {
        this.beltScrollX += dt * 42;
        if (this.beltTile) {
          this.beltTile.tilePositionX = -this.beltScrollX;
        }
        for (const img of this.titleBeltItems) {
          let xn = img.getData("xNorm") + dt * 0.055;
          if (xn > 1.05) xn -= 1.1;
          img.setData("xNorm", xn);
          img.setPosition(this.beltLeft + 24 + xn * (beltW + 40), this.beltY);
        }
        return;
      }
      if (this.screen !== "playing" || this.paused) return;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.endShift(false);
        return;
      }
      this.beltScrollX += dt * 48;
      if (this.beltTile) {
        this.beltTile.tilePositionX = -this.beltScrollX;
      }
      for (const item of this.conveyorItems) {
        if (item.dragging) continue;
        item.xNorm += BELT_SPEED_NORM * dt;
        if (item.xNorm >= 1) {
          item.xNorm = 0.02;
          this.timeLeft = Math.max(0, this.timeLeft - 3);
          audio.play("buzz_thud", 0.45);
          gameBus.emit("feedback", {
            kind: "info",
            title: "Belt Return (-3s)",
            detail: `"${item.artifact.shortLabel}" looped back to the intake tray.`,
            timeDelta: -3
          });
        }
        item.container.setPosition(this.beltLeft + 44 + item.xNorm * beltW, this.beltY + item.yJitter);
      }
      this.spawnCooldown -= dt;
      const minSpacingClear = this.conveyorItems.every((i) => i.xNorm > 0.22);
      if (this.spawnCooldown <= 0 && this.conveyorItems.length < MAX_ON_BELT && minSpacingClear) {
        this.spawnNextArtifact(0.02);
        this.spawnCooldown = 3.2;
      }
      if (Math.floor((this.timeLeft + dt) * 4) !== Math.floor(this.timeLeft * 4)) {
        this.emitState();
      }
    }
    getSnapshot() {
      const activeQuestion = this.getActiveQuestion();
      const curEra = activeQuestion ? activeQuestion.eraId : this.currentEraId;
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        streak: this.streak,
        maxStreak: this.maxStreak,
        timeLeft: Math.round(this.timeLeft * 10) / 10,
        shiftDuration: SHIFT_DURATION,
        sortedCount: this.sortedCount,
        mistakesCount: this.mistakesCount,
        pairingsCompleted: this.pairingsCompleted,
        totalQuestions: RESEARCH_QUESTIONS.length,
        unlockedEras: [...this.unlockedEras],
        currentEraId: curEra,
        magnifyingGlassActive: this.magnifyingGlassActive,
        chronologySealUnlocked: this.chronologySealUnlocked,
        chronologySealActive: this.chronologySealActive,
        selectedArtifactId: this.selectedArtifactId,
        selectedPrimaryId: this.selectedPrimaryId,
        selectedSecondaryId: this.selectedSecondaryId,
        activeQuestion,
        primaryBin: [...this.primaryBin],
        secondaryBin: [...this.secondaryBin],
        conveyorCount: this.conveyorItems.length,
        paused: this.paused,
        lives: Math.max(0, Math.ceil(this.timeLeft)),
        player: { x: Math.round((this.scale?.width ?? window.innerWidth) / 2), y: Math.round(this.beltY) }
      };
    }
    emitState() {
      gameBus.emit("state:changed", this.getSnapshot());
    }
    getEraName(eraId) {
      return getEraById(eraId).name;
    }
  };

  // src/ui/ArchivalUI.ts
  var ArchivalUI = class {
    titleOverlay;
    hudRoot;
    summaryOverlay;
    pauseOverlay;
    feedbackToast;
    // HUD elements
    timerEl;
    eraBadgeEl;
    scoreEl;
    streakEl;
    muteBtn;
    pauseBtn;
    titleBestEl;
    // Research Question panel
    rqTextEl;
    rqProgressEl;
    slotPrimaryEl;
    slotSecondaryEl;
    pairBtn;
    // Inspection Card elements
    inspectCardEl;
    inspectTitleEl;
    inspectAuthorEl;
    inspectDateEl;
    inspectProximityEl;
    inspectPurposeEl;
    inspectExcerptEl;
    inspectBlindspotEl;
    inspectLensCueEl;
    btnSortPrimary;
    btnSortSecondary;
    btnLens;
    btnSeal;
    btnNextArtifact;
    // Sorted Bin Trays
    primaryListEl;
    secondaryListEl;
    // Summary elements
    summaryRankEl;
    summaryScoreEl;
    summaryBestEl;
    summarySortedEl;
    summaryPairsEl;
    summaryAccuracyEl;
    summaryErasEl;
    toastTimer = null;
    lastSnapshot = null;
    gamepadRaf = null;
    prevGamepadButtons = [];
    constructor() {
      this.titleOverlay = this.mustEl("title-overlay");
      this.hudRoot = this.mustEl("hud-root");
      this.summaryOverlay = this.mustEl("summary-overlay");
      this.pauseOverlay = this.mustEl("pause-overlay");
      this.feedbackToast = this.mustEl("feedback-toast");
      this.timerEl = this.mustEl("hud-timer");
      this.eraBadgeEl = this.mustEl("hud-era");
      this.scoreEl = this.mustEl("hud-score");
      this.streakEl = this.mustEl("hud-streak");
      this.muteBtn = this.mustEl("btn-mute");
      this.pauseBtn = this.mustEl("btn-pause");
      this.titleBestEl = this.mustEl("title-best-score");
      this.rqTextEl = this.mustEl("rq-question");
      this.rqProgressEl = this.mustEl("rq-progress");
      this.slotPrimaryEl = this.mustEl("slot-primary");
      this.slotSecondaryEl = this.mustEl("slot-secondary");
      this.pairBtn = this.mustEl("btn-pair");
      this.inspectCardEl = this.mustEl("inspection-card");
      this.inspectTitleEl = this.mustEl("inspect-title");
      this.inspectAuthorEl = this.mustEl("inspect-author");
      this.inspectDateEl = this.mustEl("inspect-date");
      this.inspectProximityEl = this.mustEl("inspect-proximity");
      this.inspectPurposeEl = this.mustEl("inspect-purpose");
      this.inspectExcerptEl = this.mustEl("inspect-excerpt");
      this.inspectBlindspotEl = this.mustEl("inspect-blindspot");
      this.inspectLensCueEl = this.mustEl("inspect-lens-cue");
      this.btnSortPrimary = this.mustEl("btn-sort-primary");
      this.btnSortSecondary = this.mustEl("btn-sort-secondary");
      this.btnLens = this.mustEl("btn-tool-lens");
      this.btnSeal = this.mustEl("btn-tool-seal");
      this.btnNextArtifact = this.mustEl("btn-next-artifact");
      this.primaryListEl = this.mustEl("tray-primary-list");
      this.secondaryListEl = this.mustEl("tray-secondary-list");
      this.summaryRankEl = this.mustEl("summary-rank");
      this.summaryScoreEl = this.mustEl("summary-score");
      this.summaryBestEl = this.mustEl("summary-best");
      this.summarySortedEl = this.mustEl("summary-sorted");
      this.summaryPairsEl = this.mustEl("summary-pairs");
      this.summaryAccuracyEl = this.mustEl("summary-accuracy");
      this.summaryErasEl = this.mustEl("summary-eras");
      this.bindDOM();
      this.bindEvents();
      this.updateControlCopyForPointer();
      this.startGamepadPolling();
    }
    mustEl(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    updateControlCopyForPointer() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hintEl = document.getElementById("title-controls-hint");
      if (hintEl && isCoarse) {
        hintEl.textContent = "Tap an artifact on the belt to inspect it, tap or drag it into Primary vs. Secondary, then tap one source from each tray to pair.";
      }
    }
    bindDOM() {
      const startBtn = this.mustEl("btn-start");
      startBtn.addEventListener("click", () => {
        gameBus.emit("ui:start");
      });
      const replayBtn = this.mustEl("btn-replay");
      replayBtn.addEventListener("click", () => {
        gameBus.emit("ui:restart");
      });
      const resumeBtn = this.mustEl("btn-resume");
      resumeBtn.addEventListener("click", () => {
        gameBus.emit("ui:toggle-pause");
      });
      const pauseRestartBtn = this.mustEl("btn-pause-restart");
      pauseRestartBtn.addEventListener("click", () => {
        gameBus.emit("ui:restart");
      });
      this.btnSortPrimary.addEventListener("click", () => gameBus.emit("ui:sort", "primary"));
      this.btnSortSecondary.addEventListener("click", () => gameBus.emit("ui:sort", "secondary"));
      this.btnLens.addEventListener("click", () => gameBus.emit("ui:toggle-lens"));
      this.btnSeal.addEventListener("click", () => gameBus.emit("ui:toggle-seal"));
      this.btnNextArtifact.addEventListener("click", () => gameBus.emit("ui:cycle-select"));
      this.pairBtn.addEventListener("click", () => gameBus.emit("ui:pair-submit"));
      this.muteBtn.addEventListener("click", () => {
        const muted = audio.toggleMute();
        this.muteBtn.textContent = muted ? "Muted" : "Audio";
        this.muteBtn.classList.toggle("is-muted", muted);
      });
      this.pauseBtn.addEventListener("click", () => gameBus.emit("ui:toggle-pause"));
      window.addEventListener("keydown", (e) => {
        if (!this.lastSnapshot) return;
        if (this.lastSnapshot.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          gameBus.emit("ui:start");
          return;
        }
        if (this.lastSnapshot.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          gameBus.emit("ui:restart");
          return;
        }
        if (this.lastSnapshot.screen !== "playing") return;
        if (e.key === "Escape" || e.key.toLowerCase() === "p") {
          e.preventDefault();
          gameBus.emit("ui:toggle-pause");
          return;
        }
        if (this.lastSnapshot.paused) return;
        const k = e.key.toLowerCase();
        if (k === "1" || k === "a" || e.key === "ArrowLeft") {
          e.preventDefault();
          gameBus.emit("ui:sort", "primary");
        } else if (k === "2" || k === "d" || e.key === "ArrowRight") {
          e.preventDefault();
          gameBus.emit("ui:sort", "secondary");
        } else if (k === "m") {
          e.preventDefault();
          gameBus.emit("ui:toggle-lens");
        } else if (k === "c") {
          e.preventDefault();
          gameBus.emit("ui:toggle-seal");
        } else if (e.key === "Tab") {
          e.preventDefault();
          gameBus.emit("ui:cycle-select");
        } else if (e.key === "Enter" || e.key === " ") {
          if (this.lastSnapshot.selectedPrimaryId && this.lastSnapshot.selectedSecondaryId) {
            e.preventDefault();
            gameBus.emit("ui:pair-submit");
          }
        }
      });
    }
    startGamepadPolling() {
      const poll = () => {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = pads[0];
        if (pad && this.lastSnapshot) {
          const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
          const justPressed = (idx) => pressed(idx) && !this.prevGamepadButtons[idx];
          if (this.lastSnapshot.screen === "title" && (justPressed(0) || justPressed(9))) {
            gameBus.emit("ui:start");
          } else if (this.lastSnapshot.screen === "gameover" && (justPressed(0) || justPressed(9))) {
            gameBus.emit("ui:restart");
          } else if (this.lastSnapshot.screen === "playing" && !this.lastSnapshot.paused) {
            if (justPressed(14) || justPressed(4)) gameBus.emit("ui:sort", "primary");
            if (justPressed(15) || justPressed(5)) gameBus.emit("ui:sort", "secondary");
            if (justPressed(2)) gameBus.emit("ui:toggle-lens");
            if (justPressed(3)) gameBus.emit("ui:cycle-select");
            if (justPressed(0)) gameBus.emit("ui:pair-submit");
            if (justPressed(9)) gameBus.emit("ui:toggle-pause");
          }
          this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
        }
        this.gamepadRaf = requestAnimationFrame(poll);
      };
      this.gamepadRaf = requestAnimationFrame(poll);
    }
    bindEvents() {
      gameBus.on("state:changed", (snap) => this.render(snap));
      gameBus.on("feedback", (payload) => this.showToast(payload));
    }
    render(snap) {
      this.lastSnapshot = snap;
      this.titleOverlay.classList.toggle("is-hidden", snap.screen !== "title");
      this.hudRoot.classList.toggle("is-hidden", snap.screen === "title");
      this.summaryOverlay.classList.toggle("is-hidden", snap.screen !== "gameover");
      this.pauseOverlay.classList.toggle("is-hidden", !(snap.screen === "playing" && snap.paused));
      this.titleBestEl.textContent = snap.bestScore > 0 ? `Best Shift Score: ${snap.bestScore.toLocaleString()}` : "Ready for Shift 01";
      const mins = Math.floor(snap.timeLeft / 60);
      const secs = Math.floor(snap.timeLeft % 60);
      this.timerEl.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      this.timerEl.classList.toggle("is-low", snap.timeLeft <= 20);
      const era = getEraById(snap.currentEraId);
      this.eraBadgeEl.textContent = `${era.name}`;
      this.eraBadgeEl.style.borderColor = era.badgeColor;
      this.scoreEl.textContent = snap.score.toLocaleString();
      const mult = Math.min(4, 1 + Math.floor(snap.streak / 3));
      this.streakEl.textContent = `Streak ${snap.streak} (\xD7${mult})`;
      this.rqProgressEl.textContent = `Q ${Math.min(snap.pairingsCompleted + 1, snap.totalQuestions)}/${snap.totalQuestions}`;
      if (snap.activeQuestion) {
        this.rqTextEl.textContent = snap.activeQuestion.question;
      } else {
        this.rqTextEl.textContent = "All archival inquiries answered!";
      }
      const selP = snap.selectedPrimaryId ? getArtifactById(snap.selectedPrimaryId) : null;
      const selS = snap.selectedSecondaryId ? getArtifactById(snap.selectedSecondaryId) : null;
      this.slotPrimaryEl.textContent = selP ? selP.shortLabel : "Pick Primary";
      this.slotPrimaryEl.classList.toggle("is-filled", Boolean(selP));
      this.slotSecondaryEl.textContent = selS ? selS.shortLabel : "Pick Secondary";
      this.slotSecondaryEl.classList.toggle("is-filled", Boolean(selS));
      const readyToPair = Boolean(selP && selS);
      this.pairBtn.disabled = !readyToPair;
      this.pairBtn.classList.toggle("is-ready", readyToPair);
      const selectedArt = snap.selectedArtifactId ? getArtifactById(snap.selectedArtifactId) ?? null : null;
      this.renderInspectionCard(selectedArt, snap);
      this.btnLens.classList.toggle("is-active", snap.magnifyingGlassActive);
      this.btnLens.setAttribute("aria-pressed", String(snap.magnifyingGlassActive));
      this.btnSeal.disabled = !snap.chronologySealUnlocked;
      this.btnSeal.classList.toggle("is-locked", !snap.chronologySealUnlocked);
      this.btnSeal.classList.toggle("is-active", snap.chronologySealUnlocked && snap.chronologySealActive);
      this.btnSeal.textContent = snap.chronologySealUnlocked ? snap.chronologySealActive ? "Seal: ON [C]" : "Seal: OFF [C]" : "Seal (2 Pairs)";
      this.renderBinTray(this.primaryListEl, snap.primaryBin, snap.selectedPrimaryId, "primary");
      this.renderBinTray(this.secondaryListEl, snap.secondaryBin, snap.selectedSecondaryId, "secondary");
      if (snap.screen === "gameover") {
        this.renderSummary(snap);
      }
    }
    renderInspectionCard(art, snap) {
      const lensOn = snap.magnifyingGlassActive;
      this.inspectCardEl.classList.toggle("lens-active", lensOn);
      if (!art) {
        this.inspectTitleEl.textContent = "Select an artifact on the conveyor\u2026";
        this.inspectAuthorEl.textContent = "\u2014";
        this.inspectDateEl.textContent = "\u2014";
        this.inspectProximityEl.textContent = "\u2014";
        this.inspectPurposeEl.textContent = "\u2014";
        this.inspectExcerptEl.textContent = "Incoming historical documents arrive on the brass conveyor above.";
        this.inspectBlindspotEl.textContent = "Activate Magnifying Glass [M] to inspect hidden biases & date cues.";
        this.inspectLensCueEl.textContent = "";
        this.inspectLensCueEl.classList.add("is-hidden");
        this.btnSortPrimary.disabled = true;
        this.btnSortSecondary.disabled = true;
        return;
      }
      this.inspectTitleEl.textContent = art.title;
      this.inspectAuthorEl.textContent = art.author;
      this.inspectDateEl.textContent = art.date;
      this.inspectProximityEl.textContent = art.proximity;
      this.inspectPurposeEl.textContent = art.purpose;
      this.inspectExcerptEl.textContent = art.excerpt;
      this.inspectBlindspotEl.textContent = art.blindSpot;
      if (lensOn) {
        this.inspectLensCueEl.textContent = art.lensCue;
        this.inspectLensCueEl.classList.remove("is-hidden");
      } else {
        this.inspectLensCueEl.classList.add("is-hidden");
      }
      this.btnSortPrimary.disabled = false;
      this.btnSortSecondary.disabled = false;
    }
    renderBinTray(container, items, selectedId, bin) {
      const openItems = items.filter((i) => !i.paired);
      if (openItems.length === 0) {
        container.innerHTML = `<div class="tray-empty">Sort ${bin === "primary" ? "Primary Witness" : "Secondary Analysis"} sources here to pair them.</div>`;
        return;
      }
      container.innerHTML = "";
      for (const entry of openItems) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `tray-chip tray-chip--${bin}${entry.artifact.id === selectedId ? " is-selected" : ""}`;
        btn.innerHTML = `<span class="chip-title">${entry.artifact.shortLabel}</span><span class="chip-sub">${entry.artifact.title}</span>`;
        btn.addEventListener("click", () => {
          gameBus.emit("ui:select-bin-item", bin, entry.artifact.id);
        });
        container.appendChild(btn);
      }
    }
    renderSummary(snap) {
      const totalAttempts = snap.sortedCount + snap.mistakesCount;
      const accuracy = totalAttempts > 0 ? Math.round(snap.sortedCount / totalAttempts * 100) : 100;
      let rank = "Junior Cataloger";
      if (snap.pairingsCompleted >= snap.totalQuestions) rank = "Master Vault Curator";
      else if (snap.pairingsCompleted >= 5) rank = "Senior Archivist";
      else if (snap.pairingsCompleted >= 2) rank = "Research Archivist";
      this.summaryRankEl.textContent = rank;
      this.summaryScoreEl.textContent = snap.score.toLocaleString();
      this.summaryBestEl.textContent = snap.bestScore.toLocaleString();
      this.summarySortedEl.textContent = String(snap.sortedCount);
      this.summaryPairsEl.textContent = `${snap.pairingsCompleted} / ${snap.totalQuestions}`;
      this.summaryAccuracyEl.textContent = `${accuracy}%`;
      this.summaryErasEl.textContent = `${snap.unlockedEras.length} / 3 Wings`;
    }
    showToast(payload) {
      this.feedbackToast.className = `feedback-toast toast--${payload.kind}`;
      const deltaStr = payload.scoreDelta && payload.timeDelta ? ` (+${payload.scoreDelta} pts, +${payload.timeDelta}s)` : payload.scoreDelta ? ` (+${payload.scoreDelta} pts)` : "";
      this.feedbackToast.innerHTML = `<strong>${payload.title}${deltaStr}</strong><span>${payload.detail}</span>`;
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.feedbackToast.classList.add("is-hidden");
        this.toastTimer = null;
      }, payload.kind === "error" ? 4200 : 3200);
    }
    dispose() {
      if (this.gamepadRaf !== null) {
        cancelAnimationFrame(this.gamepadRaf);
      }
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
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
      await document.fonts.ready.catch(() => void 0);
    }
    void audio.init();
    new ArchivalUI();
    const vaultScene = new VaultScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#23160d",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (bootedGame) => {
          enableTileSpriteHardwareRepeat(bootedGame);
          const canvas = bootedGame.canvas;
          if (canvas) {
            canvas.style.touchAction = "none";
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [vaultScene]
    });
    const savedBest = await loadState("vault_source_sorter_best", 0);
    const safeBest = Number.isFinite(savedBest) && savedBest > 0 ? savedBest : 0;
    vaultScene.setBestScore(safeBest, (newBest) => {
      void saveState("vault_source_sorter_best", newBest);
    });
    window.game = {
      get state() {
        return vaultScene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          vaultScene.stepSimulation(dt);
        }
      },
      pause() {
        if (!vaultScene.getSnapshot().paused) {
          vaultScene.handleTogglePause();
        }
      },
      resume() {
        if (vaultScene.getSnapshot().paused) {
          vaultScene.handleTogglePause();
        }
      },
      startShift() {
        vaultScene.handleStartShift();
      },
      sortSelected(bin) {
        vaultScene.handleSortSelected(bin);
      },
      toggleMagnifyingGlass() {
        vaultScene.handleToggleLens();
      },
      toggleChronologySeal() {
        vaultScene.handleToggleSeal();
      }
    };
    void game;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLW5WZUJlNi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvVmF1bHRTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9hcmNoaXZlcy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9ldmVudHMudHMiLCAiLi4vc3JjL3VpL0FyY2hpdmFsVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBhdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgVmF1bHRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1ZhdWx0U2NlbmUnO1xuaW1wb3J0IHsgQXJjaGl2YWxVSSB9IGZyb20gJy4vdWkvQXJjaGl2YWxVSSc7XG5pbXBvcnQgdHlwZSB7IFNvdXJjZVR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gdW5rbm93biB9IH0pXG4gICAgPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7IF9yZW5kZXJPcHRpb25zOiB7IHdyYXBGcmFtZTogYm9vbGVhbiB9IH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKSBhc1xuICAgIHwge1xuICAgICAgICBfaHdSZXBlYXRQYXRjaGVkPzogYm9vbGVhbjtcbiAgICAgICAgcnVuOiAoY3R4OiB1bmtub3duLCBnbzogeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0sIGVsOiB1bmtub3duKSA9PiB2b2lkO1xuICAgICAgICBmcmFtZT86IHtcbiAgICAgICAgICBzb3VyY2U/OiB7IGdsVGV4dHVyZT86IHsgd3JhcFM6IG51bWJlcjsgd3JhcFQ6IG51bWJlciB9IH07XG4gICAgICAgICAgdTA6IG51bWJlcjtcbiAgICAgICAgICB2MDogbnVtYmVyO1xuICAgICAgICAgIHUxOiBudW1iZXI7XG4gICAgICAgICAgdjE6IG51bWJlcjtcbiAgICAgICAgfTtcbiAgICAgICAgdXZNYXRyaXg6IHsgcXVhZDogbnVtYmVyW10gfTtcbiAgICAgIH1cbiAgICB8IHVuZGVmaW5lZDtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uIChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGY/LnUwID09PSAwICYmXG4gICAgICBmPy52MCA9PT0gMSAmJlxuICAgICAgZj8udTEgPT09IDEgJiZcbiAgICAgIGY/LnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgT0ZMIGZvbnRzIHRvIGJlIHJlYWR5IGJlZm9yZSBjYW52YXMgdGV4dCByZW5kZXJzXG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9XG5cbiAgLy8gSW5pdGlhbGl6ZSBhdWRpbyBidWZmZXJzIGluIGJhY2tncm91bmRcbiAgdm9pZCBhdWRpby5pbml0KCk7XG5cbiAgLy8gSW5pdGlhbGl6ZSBkaWVnZXRpYyBIVE1MIG92ZXJsYXkgVUlcbiAgbmV3IEFyY2hpdmFsVUkoKTtcblxuICBjb25zdCB2YXVsdFNjZW5lID0gbmV3IFZhdWx0U2NlbmUoKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzIzMTYwZCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIGNhbGxiYWNrczoge1xuICAgICAgcG9zdEJvb3Q6IChib290ZWRHYW1lKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChib290ZWRHYW1lKTtcbiAgICAgICAgY29uc3QgY2FudmFzID0gYm9vdGVkR2FtZS5jYW52YXM7XG4gICAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgICBjYW52YXMuc3R5bGUudG91Y2hBY3Rpb24gPSAnbm9uZSc7XG4gICAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgIH0sXG4gICAgc2NlbmU6IFt2YXVsdFNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSHlkcmF0ZSBwZXJzaXN0ZW50IGJlc3Qgc2NvcmUgc2FmZWx5XG4gIGNvbnN0IHNhdmVkQmVzdCA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KCd2YXVsdF9zb3VyY2Vfc29ydGVyX2Jlc3QnLCAwKTtcbiAgY29uc3Qgc2FmZUJlc3QgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWRCZXN0KSAmJiBzYXZlZEJlc3QgPiAwID8gc2F2ZWRCZXN0IDogMDtcbiAgdmF1bHRTY2VuZS5zZXRCZXN0U2NvcmUoc2FmZUJlc3QsIChuZXdCZXN0KSA9PiB7XG4gICAgdm9pZCBzYXZlU3RhdGUoJ3ZhdWx0X3NvdXJjZV9zb3J0ZXJfYmVzdCcsIG5ld0Jlc3QpO1xuICB9KTtcblxuICAvLyBSZWdpc3RlciB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgcGxheXRlc3QgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gdmF1bHRTY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHZhdWx0U2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBpZiAoIXZhdWx0U2NlbmUuZ2V0U25hcHNob3QoKS5wYXVzZWQpIHtcbiAgICAgICAgdmF1bHRTY2VuZS5oYW5kbGVUb2dnbGVQYXVzZSgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgaWYgKHZhdWx0U2NlbmUuZ2V0U25hcHNob3QoKS5wYXVzZWQpIHtcbiAgICAgICAgdmF1bHRTY2VuZS5oYW5kbGVUb2dnbGVQYXVzZSgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgc3RhcnRTaGlmdCgpIHtcbiAgICAgIHZhdWx0U2NlbmUuaGFuZGxlU3RhcnRTaGlmdCgpO1xuICAgIH0sXG4gICAgc29ydFNlbGVjdGVkKGJpbjogU291cmNlVHlwZSkge1xuICAgICAgdmF1bHRTY2VuZS5oYW5kbGVTb3J0U2VsZWN0ZWQoYmluKTtcbiAgICB9LFxuICAgIHRvZ2dsZU1hZ25pZnlpbmdHbGFzcygpIHtcbiAgICAgIHZhdWx0U2NlbmUuaGFuZGxlVG9nZ2xlTGVucygpO1xuICAgIH0sXG4gICAgdG9nZ2xlQ2hyb25vbG9neVNlYWwoKSB7XG4gICAgICB2YXVsdFNjZW5lLmhhbmRsZVRvZ2dsZVNlYWwoKTtcbiAgICB9LFxuICB9O1xuXG4gIC8vIEV4cG9zZSBnYW1lIHJlZmVyZW5jZSBmb3IgY2xlYW4gZGVidWdnaW5nXG4gIHZvaWQgZ2FtZTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjaGltZSdcbiAgfCAncGFpcl9mYW5mYXJlJ1xuICB8ICdwYXBlcl9zdGFjaydcbiAgfCAnYnV6el90aHVkJ1xuICB8ICdsZW5zX2NsaWNrJ1xuICB8ICd1aV90YXAnO1xuXG5jbGFzcyBBcmNoaXZhbEF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAndmF1bHRfc291cmNlX3NvcnRlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3ZhdWx0X2JnbS5tcDMnLFxuICAgICAgICBjaGltZTogJ2Fzc2V0cy9hdWRpby9jaGltZS53YXYnLFxuICAgICAgICBwYWlyX2ZhbmZhcmU6ICdhc3NldHMvYXVkaW8vcGFpcl9mYW5mYXJlLndhdicsXG4gICAgICAgIHBhcGVyX3N0YWNrOiAnYXNzZXRzL2F1ZGlvL3BhcGVyX3N0YWNrLndhdicsXG4gICAgICAgIGJ1enpfdGh1ZDogJ2Fzc2V0cy9hdWRpby9idXp6X3RodWQud2F2JyxcbiAgICAgICAgbGVuc19jbGljazogJ2Fzc2V0cy9hdWRpby9sZW5zX2NsaWNrLndhdicsXG4gICAgICAgIHVpX3RhcDogJ2Fzc2V0cy9hdWRpby91aV90YXAud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzL29mZmxpbmUgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCB2b2x1bWUgPSAwLjc1LCBqaXR0ZXIgPSAwLjA0KTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwgeyB2b2x1bWUsIGppdHRlciB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBhdWRpbyA9IG5ldyBBcmNoaXZhbEF1ZGlvKCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQVJUSUZBQ1RTLCBFUkFTLCBSRVNFQVJDSF9RVUVTVElPTlMsIGdldEFydGlmYWN0QnlJZCwgZ2V0RXJhQnlJZCB9IGZyb20gJy4uL2RhdGEvYXJjaGl2ZXMnO1xuaW1wb3J0IHsgYXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBnYW1lQnVzIH0gZnJvbSAnLi4vZXZlbnRzJztcbmltcG9ydCB0eXBlIHtcbiAgQXJ0aWZhY3REZWYsXG4gIEVyYUlkLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUmVzZWFyY2hRdWVzdGlvbkRlZixcbiAgU2NyZWVuTW9kZSxcbiAgU29ydGVkQXJ0aWZhY3RTdGF0ZSxcbiAgU291cmNlVHlwZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQ29udmV5b3JJdGVtIHtcbiAgYXJ0aWZhY3Q6IEFydGlmYWN0RGVmO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBzaGFkb3c6IFBoYXNlci5HYW1lT2JqZWN0cy5FbGxpcHNlO1xuICBoYWxvOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBzZWFsR2xvdzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdGFnQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHRhZ1RleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB4Tm9ybTogbnVtYmVyOyAvLyAwLi4xIGFjcm9zcyBiZWx0IHdpZHRoXG4gIHlKaXR0ZXI6IG51bWJlcjtcbiAgZHJhZ2dpbmc6IGJvb2xlYW47XG59XG5cbmNvbnN0IFNISUZUX0RVUkFUSU9OID0gMTIwO1xuY29uc3QgQkVMVF9TUEVFRF9OT1JNID0gMC4wNDI7IC8vIGZ1bGwgYmVsdCB0cmF2ZXJzYWwgfjI0cyAoY2FsbSwgcmVhZGFibGUgcGFjZSlcbmNvbnN0IE1BWF9PTl9CRUxUID0gNDtcblxuZXhwb3J0IGNsYXNzIFZhdWx0U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBtYXhTdHJlYWsgPSAwO1xuICBwcml2YXRlIHRpbWVMZWZ0ID0gU0hJRlRfRFVSQVRJT047XG4gIHByaXZhdGUgc29ydGVkQ291bnQgPSAwO1xuICBwcml2YXRlIG1pc3Rha2VzQ291bnQgPSAwO1xuICBwcml2YXRlIHBhaXJpbmdzQ29tcGxldGVkID0gMDtcbiAgcHJpdmF0ZSB1bmxvY2tlZEVyYXM6IEVyYUlkW10gPSBbJ21hcml0aW1lJ107XG4gIHByaXZhdGUgY3VycmVudEVyYUlkOiBFcmFJZCA9ICdtYXJpdGltZSc7XG4gIHByaXZhdGUgbWFnbmlmeWluZ0dsYXNzQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgY2hyb25vbG9neVNlYWxVbmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIGNocm9ub2xvZ3lTZWFsQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBhY3RpdmVRdWVzdGlvbkluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjb21wbGV0ZWRRdWVzdGlvbklkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHNlbGVjdGVkQXJ0aWZhY3RJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWRQcmltYXJ5SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkU2Vjb25kYXJ5SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgcHJpbWFyeUJpbjogU29ydGVkQXJ0aWZhY3RTdGF0ZVtdID0gW107XG4gIHByaXZhdGUgc2Vjb25kYXJ5QmluOiBTb3J0ZWRBcnRpZmFjdFN0YXRlW10gPSBbXTtcbiAgcHJpdmF0ZSBjb252ZXlvckl0ZW1zOiBDb252ZXlvckl0ZW1bXSA9IFtdO1xuICBwcml2YXRlIHNwYXduUXVldWU6IEFydGlmYWN0RGVmW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGF3bkNvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBiZWx0U2Nyb2xsWCA9IDA7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzIHJlY3JlYXRlZCBvbiBjcmVhdGUoKVxuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmVsdFRpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBiZWx0RnJhbWVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcHJpbWFyeUJpbkNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgc2Vjb25kYXJ5QmluQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBwcmltYXJ5U3RhY2tHcm91cCE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgc2Vjb25kYXJ5U3RhY2tHcm91cCE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgcHJpbWFyeUJpblpvbmUhOiBQaGFzZXIuR2VvbS5SZWN0YW5nbGU7XG4gIHByaXZhdGUgc2Vjb25kYXJ5QmluWm9uZSE6IFBoYXNlci5HZW9tLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBwcmltYXJ5QmluTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzZWNvbmRhcnlCaW5MYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHByaW1hcnlDb3VudFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzZWNvbmRhcnlDb3VudFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0aXRsZUJlbHRJdGVtczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcblxuICAvLyBMYXlvdXQgbWV0cmljc1xuICBwcml2YXRlIGJlbHRMZWZ0ID0gODA7XG4gIHByaXZhdGUgYmVsdFJpZ2h0ID0gMTIwMDtcbiAgcHJpdmF0ZSBiZWx0WSA9IDIwMDtcbiAgcHJpdmF0ZSBiZWx0SGVpZ2h0ID0gMTEwO1xuICBwcml2YXRlIGJpblkgPSAzMzA7XG4gIHByaXZhdGUgYmluVyA9IDI4MDtcbiAgcHJpdmF0ZSBiaW5IID0gODI7XG5cbiAgcHJpdmF0ZSBvbkJlc3RTY29yZVNhdmU/OiAoc2NvcmU6IG51bWJlcikgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZFJlc2l6ZT86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBidXNCb3VuZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnVmF1bHRTY2VuZScgfSk7XG4gIH1cblxuICBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5tYXhTdHJlYWsgPSAwO1xuICAgIHRoaXMudGltZUxlZnQgPSBTSElGVF9EVVJBVElPTjtcbiAgICB0aGlzLnNvcnRlZENvdW50ID0gMDtcbiAgICB0aGlzLm1pc3Rha2VzQ291bnQgPSAwO1xuICAgIHRoaXMucGFpcmluZ3NDb21wbGV0ZWQgPSAwO1xuICAgIHRoaXMudW5sb2NrZWRFcmFzID0gWydtYXJpdGltZSddO1xuICAgIHRoaXMuY3VycmVudEVyYUlkID0gJ21hcml0aW1lJztcbiAgICB0aGlzLm1hZ25pZnlpbmdHbGFzc0FjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuY2hyb25vbG9neVNlYWxVbmxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMuY2hyb25vbG9neVNlYWxBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuYWN0aXZlUXVlc3Rpb25JbmRleCA9IDA7XG4gICAgdGhpcy5jb21wbGV0ZWRRdWVzdGlvbklkcy5jbGVhcigpO1xuICAgIHRoaXMuc2VsZWN0ZWRBcnRpZmFjdElkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkUHJpbWFyeUlkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkU2Vjb25kYXJ5SWQgPSBudWxsO1xuICAgIHRoaXMucHJpbWFyeUJpbiA9IFtdO1xuICAgIHRoaXMuc2Vjb25kYXJ5QmluID0gW107XG4gICAgdGhpcy5zcGF3blF1ZXVlID0gW107XG4gICAgdGhpcy5zcGF3bkNvb2xkb3duID0gMDtcbiAgfVxuXG4gIHNldEJlc3RTY29yZShiZXN0OiBudW1iZXIsIG9uU2F2ZTogKHNjb3JlOiBudW1iZXIpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLmJlc3RTY29yZSA9IE1hdGgubWF4KHRoaXMuYmVzdFNjb3JlLCBiZXN0KTtcbiAgICB0aGlzLm9uQmVzdFNjb3JlU2F2ZSA9IG9uU2F2ZTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ZhdWx0X2Rlc2snLCAnYXNzZXRzL2JhY2tncm91bmRzL3ZhdWx0X2Rlc2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdjb252ZXlvcl9iZWx0JywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb252ZXlvcl9iZWx0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2FydGltZV9kaWFyeScsICdhc3NldHMvc3ByaXRlcy93YXJ0aW1lX2RpYXJ5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndHJlYXR5X3Njcm9sbCcsICdhc3NldHMvc3ByaXRlcy90cmVhdHlfc2Nyb2xsLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGV4dGJvb2tfY2hhcHRlcicsICdhc3NldHMvc3ByaXRlcy90ZXh0Ym9va19jaGFwdGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbWljcm9maWNoZV9jYXJkJywgJ2Fzc2V0cy9zcHJpdGVzL21pY3JvZmljaGVfY2FyZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xldHRlcl9lbnZlbG9wZScsICdhc3NldHMvc3ByaXRlcy9sZXR0ZXJfZW52ZWxvcGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtYWduaWZ5aW5nX2dsYXNzJywgJ2Fzc2V0cy9zcHJpdGVzL21hZ25pZnlpbmdfZ2xhc3MucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLWNyZWF0ZSBkaXNwbGF5IG9iamVjdCByZWZlcmVuY2VzXG4gICAgdGhpcy5jb252ZXlvckl0ZW1zID0gW107XG4gICAgdGhpcy50aXRsZUJlbHRJdGVtcyA9IFtdO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCB3YWxudXQgZGVza1xuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd2YXVsdF9kZXNrJykuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAvLyAyLiBDb252ZXlvciBiZWx0IFRpbGVTcHJpdGUgKyBicmFzcyBmcmFtZSBncmFwaGljc1xuICAgIHRoaXMuYmVsdFRpbGUgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIDEwMDAsIDEyMCwgJ2NvbnZleW9yX2JlbHQnKS5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmJlbHRGcmFtZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICAvLyAzLiBJbi13b3JsZCBTb3J0aW5nIEJpbnMgKFByaW1hcnkgV2l0bmVzcyAmIFNlY29uZGFyeSBBbmFseXNpcylcbiAgICB0aGlzLnByaW1hcnlCaW5Db250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG4gICAgdGhpcy5zZWNvbmRhcnlCaW5Db250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG4gICAgdGhpcy5wcmltYXJ5U3RhY2tHcm91cCA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLnNlY29uZGFyeVN0YWNrR3JvdXAgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG4gICAgdGhpcy5idWlsZEJpblZpc3VhbHMoKTtcblxuICAgIC8vIDQuIFRpdGxlLXNjcmVlbiBhbWJpZW50IGNvbnZleW9yIHNob3djYXNlIGl0ZW1zXG4gICAgdGhpcy5idWlsZFRpdGxlU2hvd2Nhc2UoKTtcblxuICAgIC8vIDUuIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5ib3VuZFJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5hcHBseUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuXG4gICAgLy8gNi4gQmluZCBFdmVudEJ1cyBsaXN0ZW5lcnMgb25jZSBwZXIgc2NlbmUgbGlmZWN5Y2xlXG4gICAgdGhpcy5iaW5kQnVzRXZlbnRzKCk7XG5cbiAgICAvLyBDbGVhbiB1cCBsaXN0ZW5lcnMgb24gc2h1dGRvd25cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmJvdW5kUmVzaXplKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudW5iaW5kQnVzRXZlbnRzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQnVzRXZlbnRzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmJ1c0JvdW5kKSByZXR1cm47XG4gICAgdGhpcy5idXNCb3VuZCA9IHRydWU7XG4gICAgZ2FtZUJ1cy5vbigndWk6c3RhcnQnLCB0aGlzLmhhbmRsZVN0YXJ0U2hpZnQsIHRoaXMpO1xuICAgIGdhbWVCdXMub24oJ3VpOnJlc3RhcnQnLCB0aGlzLmhhbmRsZVN0YXJ0U2hpZnQsIHRoaXMpO1xuICAgIGdhbWVCdXMub24oJ3VpOnNvcnQnLCB0aGlzLmhhbmRsZVNvcnRTZWxlY3RlZCwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vbigndWk6c2VsZWN0LWJpbi1pdGVtJywgdGhpcy5oYW5kbGVTZWxlY3RCaW5JdGVtLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9uKCd1aTpwYWlyLXN1Ym1pdCcsIHRoaXMuaGFuZGxlUGFpclN1Ym1pdCwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vbigndWk6dG9nZ2xlLWxlbnMnLCB0aGlzLmhhbmRsZVRvZ2dsZUxlbnMsIHRoaXMpO1xuICAgIGdhbWVCdXMub24oJ3VpOnRvZ2dsZS1zZWFsJywgdGhpcy5oYW5kbGVUb2dnbGVTZWFsLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9uKCd1aTpjeWNsZS1zZWxlY3QnLCB0aGlzLmhhbmRsZUN5Y2xlU2VsZWN0LCB0aGlzKTtcbiAgICBnYW1lQnVzLm9uKCd1aTp0b2dnbGUtcGF1c2UnLCB0aGlzLmhhbmRsZVRvZ2dsZVBhdXNlLCB0aGlzKTtcbiAgfVxuXG4gIHByaXZhdGUgdW5iaW5kQnVzRXZlbnRzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5idXNCb3VuZCkgcmV0dXJuO1xuICAgIHRoaXMuYnVzQm91bmQgPSBmYWxzZTtcbiAgICBnYW1lQnVzLm9mZigndWk6c3RhcnQnLCB0aGlzLmhhbmRsZVN0YXJ0U2hpZnQsIHRoaXMpO1xuICAgIGdhbWVCdXMub2ZmKCd1aTpyZXN0YXJ0JywgdGhpcy5oYW5kbGVTdGFydFNoaWZ0LCB0aGlzKTtcbiAgICBnYW1lQnVzLm9mZigndWk6c29ydCcsIHRoaXMuaGFuZGxlU29ydFNlbGVjdGVkLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9mZigndWk6c2VsZWN0LWJpbi1pdGVtJywgdGhpcy5oYW5kbGVTZWxlY3RCaW5JdGVtLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9mZigndWk6cGFpci1zdWJtaXQnLCB0aGlzLmhhbmRsZVBhaXJTdWJtaXQsIHRoaXMpO1xuICAgIGdhbWVCdXMub2ZmKCd1aTp0b2dnbGUtbGVucycsIHRoaXMuaGFuZGxlVG9nZ2xlTGVucywgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vZmYoJ3VpOnRvZ2dsZS1zZWFsJywgdGhpcy5oYW5kbGVUb2dnbGVTZWFsLCB0aGlzKTtcbiAgICBnYW1lQnVzLm9mZigndWk6Y3ljbGUtc2VsZWN0JywgdGhpcy5oYW5kbGVDeWNsZVNlbGVjdCwgdGhpcyk7XG4gICAgZ2FtZUJ1cy5vZmYoJ3VpOnRvZ2dsZS1wYXVzZScsIHRoaXMuaGFuZGxlVG9nZ2xlUGF1c2UsIHRoaXMpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEJpblZpc3VhbHMoKTogdm9pZCB7XG4gICAgLy8gUHJpbWFyeSBXaXRuZXNzIEJpbiAoTGVmdCBcdTIwMTQgd2FybSBhbWJlci9icmFzcyB0cmF5KVxuICAgIGNvbnN0IHBCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5wcmltYXJ5QmluQ29udGFpbmVyLmFkZChwQmcpO1xuICAgIHRoaXMucHJpbWFyeUJpbkNvbnRhaW5lci5zZXREYXRhKCdiZycsIHBCZyk7XG5cbiAgICB0aGlzLnByaW1hcnlCaW5MYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMjQsICdQUklNQVJZIFdJVE5FU1MnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Y5ZTNiNCcsXG4gICAgICAgIHN0cm9rZTogJyMyNjE3MGMnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5wcmltYXJ5Q291bnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDI2LCAnMCBjYXRhbG9nZWQgIFx1MjAyMiAgQ2xpY2sgb3IgRHJvcCBbMV0nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjZTZjODhlJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnByaW1hcnlCaW5Db250YWluZXIuYWRkKFt0aGlzLnByaW1hcnlTdGFja0dyb3VwLCB0aGlzLnByaW1hcnlCaW5MYWJlbCwgdGhpcy5wcmltYXJ5Q291bnRUZXh0XSk7XG5cbiAgICAvLyBTZWNvbmRhcnkgQW5hbHlzaXMgQmluIChSaWdodCBcdTIwMTQgZGVlcCBhcmNoaXZhbCB0ZWFsIHRyYXkpXG4gICAgY29uc3Qgc0JnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnNlY29uZGFyeUJpbkNvbnRhaW5lci5hZGQoc0JnKTtcbiAgICB0aGlzLnNlY29uZGFyeUJpbkNvbnRhaW5lci5zZXREYXRhKCdiZycsIHNCZyk7XG5cbiAgICB0aGlzLnNlY29uZGFyeUJpbkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC0yNCwgJ1NFQ09OREFSWSBBTkFMWVNJUycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjY2RlOWU2JyxcbiAgICAgICAgc3Ryb2tlOiAnIzBlMjIyMycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnNlY29uZGFyeUNvdW50VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAyNiwgJzAgY2F0YWxvZ2VkICBcdTIwMjIgIENsaWNrIG9yIERyb3AgWzJdJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnIzlmZDBjYicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5zZWNvbmRhcnlCaW5Db250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMuc2Vjb25kYXJ5U3RhY2tHcm91cCxcbiAgICAgIHRoaXMuc2Vjb25kYXJ5QmluTGFiZWwsXG4gICAgICB0aGlzLnNlY29uZGFyeUNvdW50VGV4dCxcbiAgICBdKTtcblxuICAgIC8vIE1ha2UgYmlucyBjbGlja2FibGUgdG8gcm91dGUgc2VsZWN0ZWQgYXJ0aWZhY3RcbiAgICB0aGlzLnByaW1hcnlCaW5Db250YWluZXIuc2V0SW50ZXJhY3RpdmUoXG4gICAgICBuZXcgUGhhc2VyLkdlb20uUmVjdGFuZ2xlKC0xNjAsIC00NSwgMzIwLCA5MCksXG4gICAgICBQaGFzZXIuR2VvbS5SZWN0YW5nbGUuQ29udGFpbnNcbiAgICApO1xuICAgIHRoaXMucHJpbWFyeUJpbkNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVTb3J0U2VsZWN0ZWQoJ3ByaW1hcnknKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuc2Vjb25kYXJ5QmluQ29udGFpbmVyLnNldEludGVyYWN0aXZlKFxuICAgICAgbmV3IFBoYXNlci5HZW9tLlJlY3RhbmdsZSgtMTYwLCAtNDUsIDMyMCwgOTApLFxuICAgICAgUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zXG4gICAgKTtcbiAgICB0aGlzLnNlY29uZGFyeUJpbkNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVTb3J0U2VsZWN0ZWQoJ3NlY29uZGFyeScpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmluQm94KFxuICAgIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgZmlsbENvbG9yOiBudW1iZXIsXG4gICAgYm9yZGVyQ29sb3I6IG51bWJlcixcbiAgICBoaWdobGlnaHQgPSBmYWxzZVxuICApOiB2b2lkIHtcbiAgICBnZnguY2xlYXIoKTtcbiAgICAvLyBEcm9wIHNoYWRvd1xuICAgIGdmeC5maWxsU3R5bGUoMHgxNDBiMDUsIDAuNDUpO1xuICAgIGdmeC5maWxsUm91bmRlZFJlY3QoLXcgLyAyICsgNCwgLWggLyAyICsgNSwgdywgaCwgMTIpO1xuICAgIC8vIE1haW4gdHJheSBib2R5XG4gICAgZ2Z4LmZpbGxTdHlsZShmaWxsQ29sb3IsIGhpZ2hsaWdodCA/IDAuOTYgOiAwLjg4KTtcbiAgICBnZnguZmlsbFJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCAxMik7XG4gICAgLy8gSW5uZXIgZmVsdCBsaW5lclxuICAgIGdmeC5saW5lU3R5bGUoMiwgYm9yZGVyQ29sb3IsIGhpZ2hsaWdodCA/IDEgOiAwLjc4KTtcbiAgICBnZnguc3Ryb2tlUm91bmRlZFJlY3QoLXcgLyAyICsgMywgLWggLyAyICsgMywgdyAtIDYsIGggLSA2LCAxMCk7XG4gICAgLy8gT3V0ZXIgYnJhc3MgcmltXG4gICAgZ2Z4LmxpbmVTdHlsZShoaWdobGlnaHQgPyAzIDogMiwgaGlnaGxpZ2h0ID8gMHhmOGQ3N2YgOiBib3JkZXJDb2xvciwgMSk7XG4gICAgZ2Z4LnN0cm9rZVJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCAxMik7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVGl0bGVTaG93Y2FzZSgpOiB2b2lkIHtcbiAgICBjb25zdCBrZXlzID0gW1xuICAgICAgJ3dhcnRpbWVfZGlhcnknLFxuICAgICAgJ3RyZWF0eV9zY3JvbGwnLFxuICAgICAgJ3RleHRib29rX2NoYXB0ZXInLFxuICAgICAgJ21pY3JvZmljaGVfY2FyZCcsXG4gICAgICAnbGV0dGVyX2VudmVsb3BlJyxcbiAgICBdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwga2V5cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgaW1nID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwga2V5c1tpXSkuc2V0T3JpZ2luKDAuNSk7XG4gICAgICBpbWcuc2V0RGF0YSgneE5vcm0nLCBpIC8ga2V5cy5sZW5ndGgpO1xuICAgICAgaW1nLnNldEFscGhhKDAuOTIpO1xuICAgICAgdGhpcy50aXRsZUJlbHRJdGVtcy5wdXNoKGltZyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZ0ltYWdlIHx8ICF0aGlzLmJlbHRUaWxlKSByZXR1cm47XG4gICAgY29uc3QgY29tcGFjdCA9IGggPCA1MDAgfHwgdyA8IDkwMDtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgcHJvcG9ydGlvbmFsbHlcbiAgICBjb25zdCBzY2FsZVggPSB3IC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgIGNvbnN0IHNjYWxlWSA9IGggLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0O1xuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyBCZWx0IG9jY3VwaWVzIHRoZSB1cHBlci1taWRkbGUgYmFuZCBjbGVhbmx5IGJlbG93IHRvcCBIVURcbiAgICBjb25zdCB0b3BTYWZlID0gY29tcGFjdCA/IE1hdGgubWF4KDYyLCBoICogMC4xNykgOiBNYXRoLm1heCg5MiwgaCAqIDAuMTQpO1xuICAgIHRoaXMuYmVsdEhlaWdodCA9IGNvbXBhY3QgPyBNYXRoLm1heCg2NiwgTWF0aC5taW4oODYsIGggKiAwLjIpKSA6IE1hdGgubWF4KDk0LCBNYXRoLm1pbigxMjIsIGggKiAwLjE3KSk7XG4gICAgdGhpcy5iZWx0WSA9IHRvcFNhZmUgKyB0aGlzLmJlbHRIZWlnaHQgKiAwLjU0O1xuICAgIGNvbnN0IHNpZGVQYWQgPSBjb21wYWN0ID8gMTggOiBNYXRoLm1heCgzNiwgdyAqIDAuMDQpO1xuICAgIHRoaXMuYmVsdExlZnQgPSBzaWRlUGFkO1xuICAgIHRoaXMuYmVsdFJpZ2h0ID0gdyAtIHNpZGVQYWQ7XG4gICAgY29uc3QgYmVsdFcgPSBNYXRoLm1heCgyNDAsIHRoaXMuYmVsdFJpZ2h0IC0gdGhpcy5iZWx0TGVmdCk7XG5cbiAgICB0aGlzLmJlbHRUaWxlLnNldFBvc2l0aW9uKHcgLyAyLCB0aGlzLmJlbHRZKTtcbiAgICB0aGlzLmJlbHRUaWxlLnNldFNpemUoYmVsdFcsIHRoaXMuYmVsdEhlaWdodCk7XG4gICAgY29uc3QgdGlsZVNjYWxlID0gdGhpcy5iZWx0SGVpZ2h0IC8gMTAyNDtcbiAgICB0aGlzLmJlbHRUaWxlLnNldFRpbGVTY2FsZSh0aWxlU2NhbGUsIHRpbGVTY2FsZSk7XG5cbiAgICAvLyBEcmF3IGJyYXNzIGludGFrZS9vdXR0YWtlIGNodXRlcyAmIGZyYW1lIHJhaWxzXG4gICAgdGhpcy5iZWx0RnJhbWVHZnguY2xlYXIoKTtcbiAgICAvLyBTaGFkb3cgYmVuZWF0aCBiZWx0XG4gICAgdGhpcy5iZWx0RnJhbWVHZnguZmlsbFN0eWxlKDB4MTMwYTA0LCAwLjUpO1xuICAgIHRoaXMuYmVsdEZyYW1lR2Z4LmZpbGxSb3VuZGVkUmVjdChcbiAgICAgIHRoaXMuYmVsdExlZnQgLSA2LFxuICAgICAgdGhpcy5iZWx0WSAtIHRoaXMuYmVsdEhlaWdodCAvIDIgKyA2LFxuICAgICAgYmVsdFcgKyAxMixcbiAgICAgIHRoaXMuYmVsdEhlaWdodCArIDQsXG4gICAgICAxMFxuICAgICk7XG4gICAgLy8gQnJhc3MgcmFpbCBib3JkZXJcbiAgICB0aGlzLmJlbHRGcmFtZUdmeC5saW5lU3R5bGUoMywgMHhjODliNGIsIDAuOTUpO1xuICAgIHRoaXMuYmVsdEZyYW1lR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgdGhpcy5iZWx0TGVmdCAtIDIsXG4gICAgICB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SGVpZ2h0IC8gMiAtIDIsXG4gICAgICBiZWx0VyArIDQsXG4gICAgICB0aGlzLmJlbHRIZWlnaHQgKyA0LFxuICAgICAgOFxuICAgICk7XG4gICAgLy8gTGVmdCBpbnRha2UgZ2F0ZSAmIHJpZ2h0IHJldHVybiByb2xsZXJcbiAgICB0aGlzLmJlbHRGcmFtZUdmeC5maWxsU3R5bGUoMHgzYTI0MTQsIDEpO1xuICAgIHRoaXMuYmVsdEZyYW1lR2Z4LmZpbGxSb3VuZGVkUmVjdCh0aGlzLmJlbHRMZWZ0IC0gMTQsIHRoaXMuYmVsdFkgLSB0aGlzLmJlbHRIZWlnaHQgLyAyIC0gNiwgMjAsIHRoaXMuYmVsdEhlaWdodCArIDEyLCA2KTtcbiAgICB0aGlzLmJlbHRGcmFtZUdmeC5maWxsUm91bmRlZFJlY3QodGhpcy5iZWx0UmlnaHQgLSA2LCB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SGVpZ2h0IC8gMiAtIDYsIDIwLCB0aGlzLmJlbHRIZWlnaHQgKyAxMiwgNik7XG4gICAgdGhpcy5iZWx0RnJhbWVHZngubGluZVN0eWxlKDIsIDB4ZDhiMDYyLCAxKTtcbiAgICB0aGlzLmJlbHRGcmFtZUdmeC5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLmJlbHRMZWZ0IC0gMTQsIHRoaXMuYmVsdFkgLSB0aGlzLmJlbHRIZWlnaHQgLyAyIC0gNiwgMjAsIHRoaXMuYmVsdEhlaWdodCArIDEyLCA2KTtcbiAgICB0aGlzLmJlbHRGcmFtZUdmeC5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLmJlbHRSaWdodCAtIDYsIHRoaXMuYmVsdFkgLSB0aGlzLmJlbHRIZWlnaHQgLyAyIC0gNiwgMjAsIHRoaXMuYmVsdEhlaWdodCArIDEyLCA2KTtcblxuICAgIC8vIFNvcnRpbmcgYmlucyByaWdodCBiZWxvdyB0aGUgY29udmV5b3IgYmVsdCwgY2xlYW5seSBhYm92ZSBib3R0b20gZG9ja1xuICAgIHRoaXMuYmluSCA9IGNvbXBhY3QgPyBNYXRoLm1heCg1NCwgTWF0aC5taW4oNjgsIGggKiAwLjE2KSkgOiBNYXRoLm1heCg3NiwgTWF0aC5taW4oOTIsIGggKiAwLjEyNSkpO1xuICAgIHRoaXMuYmluWSA9IHRoaXMuYmVsdFkgKyB0aGlzLmJlbHRIZWlnaHQgKiAwLjUgKyB0aGlzLmJpbkggKiAwLjUgKyAoY29tcGFjdCA/IDggOiAxNCk7XG4gICAgdGhpcy5iaW5XID0gTWF0aC5taW4oMzQwLCBNYXRoLm1heCgxOTAsIGJlbHRXICogMC40MikpO1xuICAgIGNvbnN0IGJpbkdhcCA9IE1hdGgubWluKDQ4LCBNYXRoLm1heCgxNiwgYmVsdFcgKiAwLjA0KSk7XG5cbiAgICBjb25zdCBwWCA9IHcgLyAyIC0gdGhpcy5iaW5XIC8gMiAtIGJpbkdhcCAvIDI7XG4gICAgY29uc3Qgc1ggPSB3IC8gMiArIHRoaXMuYmluVyAvIDIgKyBiaW5HYXAgLyAyO1xuXG4gICAgdGhpcy5wcmltYXJ5QmluQ29udGFpbmVyLnNldFBvc2l0aW9uKHBYLCB0aGlzLmJpblkpO1xuICAgIHRoaXMuc2Vjb25kYXJ5QmluQ29udGFpbmVyLnNldFBvc2l0aW9uKHNYLCB0aGlzLmJpblkpO1xuXG4gICAgY29uc3QgcEJnID0gdGhpcy5wcmltYXJ5QmluQ29udGFpbmVyLmdldERhdGEoJ2JnJykgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICAgIGNvbnN0IHNCZyA9IHRoaXMuc2Vjb25kYXJ5QmluQ29udGFpbmVyLmdldERhdGEoJ2JnJykgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICAgIHRoaXMuZHJhd0JpbkJveChwQmcsIHRoaXMuYmluVywgdGhpcy5iaW5ILCAweDRiMmYxNywgMHhkOGEyNGMsIGZhbHNlKTtcbiAgICB0aGlzLmRyYXdCaW5Cb3goc0JnLCB0aGlzLmJpblcsIHRoaXMuYmluSCwgMHgxODM4M2EsIDB4NWVhNWEwLCBmYWxzZSk7XG5cbiAgICB0aGlzLnByaW1hcnlCaW5MYWJlbC5zZXRQb3NpdGlvbigwLCAtdGhpcy5iaW5IICogMC4yOCkuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMnB4JyA6ICcxNXB4Jyk7XG4gICAgdGhpcy5zZWNvbmRhcnlCaW5MYWJlbC5zZXRQb3NpdGlvbigwLCAtdGhpcy5iaW5IICogMC4yOCkuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMnB4JyA6ICcxNXB4Jyk7XG4gICAgdGhpcy5wcmltYXJ5Q291bnRUZXh0LnNldFBvc2l0aW9uKDAsIHRoaXMuYmluSCAqIDAuMykuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4Jyk7XG4gICAgdGhpcy5zZWNvbmRhcnlDb3VudFRleHQuc2V0UG9zaXRpb24oMCwgdGhpcy5iaW5IICogMC4zKS5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzExcHgnKTtcblxuICAgIC8vIFVwZGF0ZSBoaXQgYXJlYXNcbiAgICB0aGlzLnByaW1hcnlCaW5Db250YWluZXIuaW5wdXQ/LmhpdEFyZWEuc2V0VG8oLXRoaXMuYmluVyAvIDIsIC10aGlzLmJpbkggLyAyLCB0aGlzLmJpblcsIHRoaXMuYmluSCk7XG4gICAgdGhpcy5zZWNvbmRhcnlCaW5Db250YWluZXIuaW5wdXQ/LmhpdEFyZWEuc2V0VG8oLXRoaXMuYmluVyAvIDIsIC10aGlzLmJpbkggLyAyLCB0aGlzLmJpblcsIHRoaXMuYmluSCk7XG5cbiAgICB0aGlzLnByaW1hcnlCaW5ab25lID0gbmV3IFBoYXNlci5HZW9tLlJlY3RhbmdsZShcbiAgICAgIHBYIC0gdGhpcy5iaW5XIC8gMixcbiAgICAgIHRoaXMuYmluWSAtIHRoaXMuYmluSCAvIDIsXG4gICAgICB0aGlzLmJpblcsXG4gICAgICB0aGlzLmJpbkhcbiAgICApO1xuICAgIHRoaXMuc2Vjb25kYXJ5QmluWm9uZSA9IG5ldyBQaGFzZXIuR2VvbS5SZWN0YW5nbGUoXG4gICAgICBzWCAtIHRoaXMuYmluVyAvIDIsXG4gICAgICB0aGlzLmJpblkgLSB0aGlzLmJpbkggLyAyLFxuICAgICAgdGhpcy5iaW5XLFxuICAgICAgdGhpcy5iaW5IXG4gICAgKTtcblxuICAgIC8vIFJlcG9zaXRpb24gYWN0aXZlIGNvbnZleW9yIHNwcml0ZXMgJiB0aXRsZSBpdGVtc1xuICAgIGNvbnN0IGl0ZW1TY2FsZSA9ICh0aGlzLmJlbHRIZWlnaHQgKiAwLjc4KSAvIDI1NjtcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5jb252ZXlvckl0ZW1zKSB7XG4gICAgICBpZiAoIWl0ZW0uZHJhZ2dpbmcpIHtcbiAgICAgICAgaXRlbS5jb250YWluZXIuc2V0UG9zaXRpb24oXG4gICAgICAgICAgdGhpcy5iZWx0TGVmdCArIDQ0ICsgaXRlbS54Tm9ybSAqIE1hdGgubWF4KDEyMCwgYmVsdFcgLSA4OCksXG4gICAgICAgICAgdGhpcy5iZWx0WSArIGl0ZW0ueUppdHRlclxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgaXRlbS5zcHJpdGUuc2V0U2NhbGUoaXRlbVNjYWxlKTtcbiAgICAgIGl0ZW0uc2hhZG93LnNldERpc3BsYXlTaXplKHRoaXMuYmVsdEhlaWdodCAqIDAuNjYsIHRoaXMuYmVsdEhlaWdodCAqIDAuMjYpO1xuICAgICAgaXRlbS5zaGFkb3cuc2V0UG9zaXRpb24oNCwgdGhpcy5iZWx0SGVpZ2h0ICogMC4yOCk7XG4gICAgICBpdGVtLmhhbG8uc2V0UmFkaXVzKHRoaXMuYmVsdEhlaWdodCAqIDAuNDMpO1xuICAgICAgaXRlbS5zZWFsR2xvdy5zZXRSYWRpdXModGhpcy5iZWx0SGVpZ2h0ICogMC40OCk7XG4gICAgICBpdGVtLnRhZ0JnLnNldFBvc2l0aW9uKDAsIHRoaXMuYmVsdEhlaWdodCAqIDAuNDIpO1xuICAgICAgaXRlbS50YWdUZXh0LnNldFBvc2l0aW9uKDAsIHRoaXMuYmVsdEhlaWdodCAqIDAuNDIpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgdEltZyBvZiB0aGlzLnRpdGxlQmVsdEl0ZW1zKSB7XG4gICAgICB0SW1nLnNldFNjYWxlKGl0ZW1TY2FsZSk7XG4gICAgfVxuXG4gICAgLy8gSGlkZSBiaW5zIHNsaWdodGx5IG9uIHRpdGxlIHNjcmVlbiBzbyB0aXRsZSBjYXJkIHNoaW5lcyBjbGVhbmx5XG4gICAgY29uc3Qgc2hvd0JpbnMgPSB0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJztcbiAgICB0aGlzLnByaW1hcnlCaW5Db250YWluZXIuc2V0VmlzaWJsZShzaG93Qmlucyk7XG4gICAgdGhpcy5zZWNvbmRhcnlCaW5Db250YWluZXIuc2V0VmlzaWJsZShzaG93Qmlucyk7XG4gIH1cblxuICAvLyAtLS0gR2FtZSBMaWZlY3ljbGUgLS0tXG5cbiAgcHVibGljIGhhbmRsZVN0YXJ0U2hpZnQoKTogdm9pZCB7XG4gICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBhdWRpby5wbGF5KCd1aV90YXAnLCAwLjYpO1xuXG4gICAgLy8gQ2xlYXIgZXhpc3RpbmcgY29udmV5b3IgaXRlbXMgJiBiaW4gc3RhY2tzXG4gICAgZm9yIChjb25zdCBpdGVtIG9mIHRoaXMuY29udmV5b3JJdGVtcykge1xuICAgICAgaXRlbS5jb250YWluZXIuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmNvbnZleW9ySXRlbXMgPSBbXTtcbiAgICB0aGlzLnByaW1hcnlTdGFja0dyb3VwLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB0aGlzLnNlY29uZGFyeVN0YWNrR3JvdXAucmVtb3ZlQWxsKHRydWUpO1xuXG4gICAgLy8gSGlkZSB0aXRsZSBzaG93Y2FzZVxuICAgIGZvciAoY29uc3QgaW1nIG9mIHRoaXMudGl0bGVCZWx0SXRlbXMpIHtcbiAgICAgIGltZy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gICAgdGhpcy5wcmltYXJ5QmluQ29udGFpbmVyLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy5zZWNvbmRhcnlCaW5Db250YWluZXIuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgIC8vIFJlc2V0IHNoaWZ0IHN0YXRlXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMubWF4U3RyZWFrID0gMDtcbiAgICB0aGlzLnRpbWVMZWZ0ID0gU0hJRlRfRFVSQVRJT047XG4gICAgdGhpcy5zb3J0ZWRDb3VudCA9IDA7XG4gICAgdGhpcy5taXN0YWtlc0NvdW50ID0gMDtcbiAgICB0aGlzLnBhaXJpbmdzQ29tcGxldGVkID0gMDtcbiAgICB0aGlzLnVubG9ja2VkRXJhcyA9IFsnbWFyaXRpbWUnXTtcbiAgICB0aGlzLmN1cnJlbnRFcmFJZCA9ICdtYXJpdGltZSc7XG4gICAgdGhpcy5tYWduaWZ5aW5nR2xhc3NBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmNocm9ub2xvZ3lTZWFsVW5sb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNocm9ub2xvZ3lTZWFsQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcblxuICAgIHRoaXMuYWN0aXZlUXVlc3Rpb25JbmRleCA9IDA7XG4gICAgdGhpcy5jb21wbGV0ZWRRdWVzdGlvbklkcy5jbGVhcigpO1xuICAgIHRoaXMuc2VsZWN0ZWRBcnRpZmFjdElkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkUHJpbWFyeUlkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkU2Vjb25kYXJ5SWQgPSBudWxsO1xuICAgIHRoaXMucHJpbWFyeUJpbiA9IFtdO1xuICAgIHRoaXMuc2Vjb25kYXJ5QmluID0gW107XG5cbiAgICB0aGlzLnVwZGF0ZUJpbkNvdW50cygpO1xuICAgIHRoaXMucmVmaWxsUXVldWVGb3JDdXJyZW50RXJhKCk7XG5cbiAgICAvLyBJbW1lZGlhdGVseSBwb3B1bGF0ZSAyIHN0YXJ0ZXIgYXJ0aWZhY3RzIG9uIHRoZSBjb252ZXlvciBzbyB0aGUgcGxheWVyIGNhbiBhY3QgcmlnaHQgYXdheSFcbiAgICB0aGlzLnNwYXduTmV4dEFydGlmYWN0KDAuMjgpO1xuICAgIHRoaXMuc3Bhd25OZXh0QXJ0aWZhY3QoMC4wNik7XG4gICAgdGhpcy5zcGF3bkNvb2xkb3duID0gMi40O1xuXG4gICAgLy8gQXV0by1zZWxlY3QgdGhlIGxlYWRpbmcgYXJ0aWZhY3RcbiAgICBpZiAodGhpcy5jb252ZXlvckl0ZW1zLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuc2VsZWN0QXJ0aWZhY3QodGhpcy5jb252ZXlvckl0ZW1zWzBdLmFydGlmYWN0LmlkKTtcbiAgICB9XG5cbiAgICBnYW1lQnVzLmVtaXQoJ2ZlZWRiYWNrJywge1xuICAgICAga2luZDogJ2luZm8nLFxuICAgICAgdGl0bGU6ICdTaGlmdCBTdGFydGVkIFx1MjAxNCBNYXJpdGltZSBXaW5nJyxcbiAgICAgIGRldGFpbDogJ0luc3BlY3QgZWFjaCBhcnRpZmFjdCwgc29ydCBQcmltYXJ5IHZzLiBTZWNvbmRhcnksIHRoZW4gcGFpciAyIG1hdGNoaW5nIHNvdXJjZXMgdG8gYW5zd2VyIHRoZSBSZXNlYXJjaCBRdWVzdGlvbiEnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QWN0aXZlUXVlc3Rpb24oKTogUmVzZWFyY2hRdWVzdGlvbkRlZiB8IG51bGwge1xuICAgIGNvbnN0IHJlbWFpbmluZyA9IFJFU0VBUkNIX1FVRVNUSU9OUy5maWx0ZXIoXG4gICAgICAocSkgPT4gdGhpcy51bmxvY2tlZEVyYXMuaW5jbHVkZXMocS5lcmFJZCkgJiYgIXRoaXMuY29tcGxldGVkUXVlc3Rpb25JZHMuaGFzKHEuaWQpXG4gICAgKTtcbiAgICBpZiAocmVtYWluaW5nLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgYW55UmVtYWluaW5nID0gUkVTRUFSQ0hfUVVFU1RJT05TLmZpbHRlcigocSkgPT4gIXRoaXMuY29tcGxldGVkUXVlc3Rpb25JZHMuaGFzKHEuaWQpKTtcbiAgICAgIHJldHVybiBhbnlSZW1haW5pbmdbMF0gPz8gbnVsbDtcbiAgICB9XG4gICAgcmV0dXJuIHJlbWFpbmluZ1t0aGlzLmFjdGl2ZVF1ZXN0aW9uSW5kZXggJSByZW1haW5pbmcubGVuZ3RoXTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmaWxsUXVldWVGb3JDdXJyZW50RXJhKCk6IHZvaWQge1xuICAgIGNvbnN0IGFjdGl2ZVEgPSB0aGlzLmdldEFjdGl2ZVF1ZXN0aW9uKCk7XG4gICAgY29uc3Qgc29ydGVkSWRzID0gbmV3IFNldChbXG4gICAgICAuLi50aGlzLnByaW1hcnlCaW4ubWFwKChzKSA9PiBzLmFydGlmYWN0LmlkKSxcbiAgICAgIC4uLnRoaXMuc2Vjb25kYXJ5QmluLm1hcCgocykgPT4gcy5hcnRpZmFjdC5pZCksXG4gICAgXSk7XG4gICAgY29uc3Qgb25CZWx0SWRzID0gbmV3IFNldCh0aGlzLmNvbnZleW9ySXRlbXMubWFwKChjKSA9PiBjLmFydGlmYWN0LmlkKSk7XG4gICAgY29uc3QgcXVldWVkSWRzID0gbmV3IFNldCh0aGlzLnNwYXduUXVldWUubWFwKChhKSA9PiBhLmlkKSk7XG5cbiAgICAvLyBFbnN1cmUgYm90aCBzb3VyY2VzIGZvciB0aGUgYWN0aXZlIFJlc2VhcmNoIFF1ZXN0aW9uIGFyZSBwcmlvcml0aXplZCFcbiAgICBjb25zdCBuZWVkZWRGb3JBY3RpdmUgPSBhY3RpdmVRXG4gICAgICA/IEFSVElGQUNUUy5maWx0ZXIoXG4gICAgICAgICAgKGEpID0+XG4gICAgICAgICAgICBhLnRvcGljS2V5ID09PSBhY3RpdmVRLnRvcGljS2V5ICYmXG4gICAgICAgICAgICAhc29ydGVkSWRzLmhhcyhhLmlkKSAmJlxuICAgICAgICAgICAgIW9uQmVsdElkcy5oYXMoYS5pZCkgJiZcbiAgICAgICAgICAgICFxdWV1ZWRJZHMuaGFzKGEuaWQpXG4gICAgICAgIClcbiAgICAgIDogW107XG5cbiAgICAvLyBBbHNvIGluY2x1ZGUgb3RoZXIgdW5sb2NrZWQtZXJhIHVuc29ydGVkIGFydGlmYWN0cyBmb3IgdmFyaWV0eVxuICAgIGNvbnN0IGVyYVBvb2wgPSBBUlRJRkFDVFMuZmlsdGVyKFxuICAgICAgKGEpID0+XG4gICAgICAgIHRoaXMudW5sb2NrZWRFcmFzLmluY2x1ZGVzKGEuZXJhSWQpICYmXG4gICAgICAgICFzb3J0ZWRJZHMuaGFzKGEuaWQpICYmXG4gICAgICAgICFvbkJlbHRJZHMuaGFzKGEuaWQpICYmXG4gICAgICAgICFxdWV1ZWRJZHMuaGFzKGEuaWQpICYmXG4gICAgICAgICghYWN0aXZlUSB8fCBhLnRvcGljS2V5ICE9PSBhY3RpdmVRLnRvcGljS2V5KVxuICAgICk7XG5cbiAgICAvLyBEZXRlcm1pbmlzdGljIGdlbnRsZSBpbnRlcmxlYXZlIHNvIGFjdGl2ZSBxdWVzdGlvbiBzb3VyY2VzIGFycml2ZSBwcm9tcHRseVxuICAgIGZvciAoY29uc3QgYSBvZiBuZWVkZWRGb3JBY3RpdmUpIHtcbiAgICAgIHRoaXMuc3Bhd25RdWV1ZS51bnNoaWZ0KGEpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IGEgb2YgZXJhUG9vbCkge1xuICAgICAgdGhpcy5zcGF3blF1ZXVlLnB1c2goYSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5leHRBcnRpZmFjdChzdGFydFhOb3JtID0gMC4wMik6IHZvaWQge1xuICAgIGlmICh0aGlzLmNvbnZleW9ySXRlbXMubGVuZ3RoID49IE1BWF9PTl9CRUxUKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3Bhd25RdWV1ZS5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMucmVmaWxsUXVldWVGb3JDdXJyZW50RXJhKCk7XG4gICAgfVxuICAgIGNvbnN0IGFydGlmYWN0ID0gdGhpcy5zcGF3blF1ZXVlLnNoaWZ0KCk7XG4gICAgaWYgKCFhcnRpZmFjdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgYmVsdFcgPSBNYXRoLm1heCgyNDAsIHRoaXMuYmVsdFJpZ2h0IC0gdGhpcy5iZWx0TGVmdCk7XG4gICAgY29uc3QgeCA9IHRoaXMuYmVsdExlZnQgKyA0NCArIHN0YXJ0WE5vcm0gKiBNYXRoLm1heCgxMjAsIGJlbHRXIC0gODgpO1xuICAgIGNvbnN0IHlKaXR0ZXIgPSAoKHRoaXMuY29udmV5b3JJdGVtcy5sZW5ndGggJSAyID09PSAwID8gLTEgOiAxKSAqIDUpO1xuICAgIGNvbnN0IHkgPSB0aGlzLmJlbHRZICsgeUppdHRlcjtcbiAgICBjb25zdCBpdGVtU2NhbGUgPSAodGhpcy5iZWx0SGVpZ2h0ICogMC43OCkgLyAyNTY7XG5cbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoeCwgeSk7XG5cbiAgICBjb25zdCBzZWFsR2xvdyA9IHRoaXMuYWRkXG4gICAgICAuY2lyY2xlKDAsIDAsIHRoaXMuYmVsdEhlaWdodCAqIDAuNDgsIDB4ZjJjOTRjLCAwLjI0KVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDMsIDB4ZjhkNzdmLCAwLjkpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBjb25zdCBoYWxvID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUoMCwgMCwgdGhpcy5iZWx0SGVpZ2h0ICogMC40MywgMHhmZmYwYzIsIDAuMjIpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMywgMHhmZmUwOGEsIDEpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZFxuICAgICAgLmVsbGlwc2UoNCwgdGhpcy5iZWx0SGVpZ2h0ICogMC4yOCwgdGhpcy5iZWx0SGVpZ2h0ICogMC42NiwgdGhpcy5iZWx0SGVpZ2h0ICogMC4yNiwgMHgwZjA4MDMsIDAuMzYpO1xuXG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgYXJ0aWZhY3Quc3ByaXRlS2V5KS5zZXRTY2FsZShpdGVtU2NhbGUpO1xuXG4gICAgY29uc3QgdGFnQmcgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCB0aGlzLmJlbHRIZWlnaHQgKiAwLjQyLCAxMTgsIDE4LCAweDI2MTgwZCwgMC44OClcbiAgICAgIC5zZXRTdHJva2VTdHlsZSgxLCAweGM4OWI0YiwgMC44NSk7XG5cbiAgICBjb25zdCB0YWdUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIHRoaXMuYmVsdEhlaWdodCAqIDAuNDIsIGFydGlmYWN0LnNob3J0TGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICBjb2xvcjogJyNmOWU4YzgnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW3NlYWxHbG93LCBoYWxvLCBzaGFkb3csIHNwcml0ZSwgdGFnQmcsIHRhZ1RleHRdKTtcblxuICAgIGNvbnN0IGhpdFJhZGl1cyA9IE1hdGgubWF4KDQ0LCB0aGlzLmJlbHRIZWlnaHQgKiAwLjQ4KTtcbiAgICBjb250YWluZXIuc2V0U2l6ZShoaXRSYWRpdXMgKiAyLCBoaXRSYWRpdXMgKiAyKTtcbiAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlLCBkcmFnZ2FibGU6IHRydWUgfSk7XG4gICAgdGhpcy5pbnB1dC5zZXREcmFnZ2FibGUoY29udGFpbmVyKTtcblxuICAgIGNvbnN0IGl0ZW06IENvbnZleW9ySXRlbSA9IHtcbiAgICAgIGFydGlmYWN0LFxuICAgICAgY29udGFpbmVyLFxuICAgICAgc3ByaXRlLFxuICAgICAgc2hhZG93LFxuICAgICAgaGFsbyxcbiAgICAgIHNlYWxHbG93LFxuICAgICAgdGFnQmcsXG4gICAgICB0YWdUZXh0LFxuICAgICAgeE5vcm06IHN0YXJ0WE5vcm0sXG4gICAgICB5Sml0dGVyLFxuICAgICAgZHJhZ2dpbmc6IGZhbHNlLFxuICAgIH07XG5cbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIGF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNlbGVjdEFydGlmYWN0KGFydGlmYWN0LmlkKTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbignZHJhZ3N0YXJ0JywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICAgIGl0ZW0uZHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgY29udGFpbmVyLnNldERlcHRoKDUwKTtcbiAgICAgIHRoaXMuc2VsZWN0QXJ0aWZhY3QoYXJ0aWZhY3QuaWQpO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLm9uKCdkcmFnJywgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgZHJhZ1g6IG51bWJlciwgZHJhZ1k6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCFpdGVtLmRyYWdnaW5nKSByZXR1cm47XG4gICAgICBjb250YWluZXIuc2V0UG9zaXRpb24oZHJhZ1gsIGRyYWdZKTtcbiAgICAgIHRoaXMuaGlnaGxpZ2h0QmluSG92ZXIoZHJhZ1gsIGRyYWdZKTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbignZHJhZ2VuZCcsICgpID0+IHtcbiAgICAgIGlmICghaXRlbS5kcmFnZ2luZykgcmV0dXJuO1xuICAgICAgaXRlbS5kcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgY29udGFpbmVyLnNldERlcHRoKDEwKTtcbiAgICAgIHRoaXMuaGlnaGxpZ2h0QmluSG92ZXIoLTk5OSwgLTk5OSk7XG5cbiAgICAgIGNvbnN0IGN4ID0gY29udGFpbmVyLng7XG4gICAgICBjb25zdCBjeSA9IGNvbnRhaW5lci55O1xuICAgICAgaWYgKHRoaXMucHJpbWFyeUJpblpvbmUgJiYgUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zKHRoaXMucHJpbWFyeUJpblpvbmUsIGN4LCBjeSkpIHtcbiAgICAgICAgdGhpcy5zb3J0QXJ0aWZhY3RJdGVtKGl0ZW0sICdwcmltYXJ5Jyk7XG4gICAgICB9IGVsc2UgaWYgKFxuICAgICAgICB0aGlzLnNlY29uZGFyeUJpblpvbmUgJiZcbiAgICAgICAgUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zKHRoaXMuc2Vjb25kYXJ5QmluWm9uZSwgY3gsIGN5KVxuICAgICAgKSB7XG4gICAgICAgIHRoaXMuc29ydEFydGlmYWN0SXRlbShpdGVtLCAnc2Vjb25kYXJ5Jyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBTbmFwIHNtb290aGx5IGJhY2sgb250byBjb252ZXlvciBiZWx0XG4gICAgICAgIGNvbnN0IGN1ckJlbHRXID0gTWF0aC5tYXgoMTIwLCB0aGlzLmJlbHRSaWdodCAtIHRoaXMuYmVsdExlZnQgLSA4OCk7XG4gICAgICAgIGNvbnN0IHNuYXBYID0gdGhpcy5iZWx0TGVmdCArIDQ0ICsgaXRlbS54Tm9ybSAqIGN1ckJlbHRXO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgICB4OiBzbmFwWCxcbiAgICAgICAgICB5OiB0aGlzLmJlbHRZICsgaXRlbS55Sml0dGVyLFxuICAgICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFN1YnRsZSBwb3AtaW4gZW50cmFuY2VcbiAgICBjb250YWluZXIuc2V0U2NhbGUoMC43NSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgIHNjYWxlOiAxLFxuICAgICAgZHVyYXRpb246IDIwMCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5jb252ZXlvckl0ZW1zLnB1c2goaXRlbSk7XG4gICAgdGhpcy5yZWZyZXNoSXRlbVZpc3VhbEhpZ2hsaWdodHMoKTtcblxuICAgIGlmICghdGhpcy5zZWxlY3RlZEFydGlmYWN0SWQpIHtcbiAgICAgIHRoaXMuc2VsZWN0QXJ0aWZhY3QoYXJ0aWZhY3QuaWQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGlnaGxpZ2h0QmluSG92ZXIoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvdmVyUCA9IEJvb2xlYW4odGhpcy5wcmltYXJ5QmluWm9uZSAmJiBQaGFzZXIuR2VvbS5SZWN0YW5nbGUuQ29udGFpbnModGhpcy5wcmltYXJ5QmluWm9uZSwgeCwgeSkpO1xuICAgIGNvbnN0IG92ZXJTID0gQm9vbGVhbihcbiAgICAgIHRoaXMuc2Vjb25kYXJ5QmluWm9uZSAmJiBQaGFzZXIuR2VvbS5SZWN0YW5nbGUuQ29udGFpbnModGhpcy5zZWNvbmRhcnlCaW5ab25lLCB4LCB5KVxuICAgICk7XG4gICAgY29uc3QgcEJnID0gdGhpcy5wcmltYXJ5QmluQ29udGFpbmVyLmdldERhdGEoJ2JnJykgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICAgIGNvbnN0IHNCZyA9IHRoaXMuc2Vjb25kYXJ5QmluQ29udGFpbmVyLmdldERhdGEoJ2JnJykgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICAgIHRoaXMuZHJhd0JpbkJveChwQmcsIHRoaXMuYmluVywgdGhpcy5iaW5ILCAweDRiMmYxNywgMHhkOGEyNGMsIG92ZXJQKTtcbiAgICB0aGlzLmRyYXdCaW5Cb3goc0JnLCB0aGlzLmJpblcsIHRoaXMuYmluSCwgMHgxODM4M2EsIDB4NWVhNWEwLCBvdmVyUyk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdEFydGlmYWN0KGFydGlmYWN0SWQ6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkQXJ0aWZhY3RJZCA9IGFydGlmYWN0SWQ7XG4gICAgdGhpcy5yZWZyZXNoSXRlbVZpc3VhbEhpZ2hsaWdodHMoKTtcbiAgICBjb25zdCBhcnQgPSBhcnRpZmFjdElkID8gZ2V0QXJ0aWZhY3RCeUlkKGFydGlmYWN0SWQpID8/IG51bGwgOiBudWxsO1xuICAgIGdhbWVCdXMuZW1pdCgnYXJ0aWZhY3Q6c2VsZWN0ZWQnLCBhcnQpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hJdGVtVmlzdWFsSGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICBjb25zdCBhY3RpdmVRID0gdGhpcy5nZXRBY3RpdmVRdWVzdGlvbigpO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiB0aGlzLmNvbnZleW9ySXRlbXMpIHtcbiAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBpdGVtLmFydGlmYWN0LmlkID09PSB0aGlzLnNlbGVjdGVkQXJ0aWZhY3RJZDtcbiAgICAgIGl0ZW0uaGFsby5zZXRWaXNpYmxlKGlzU2VsZWN0ZWQpO1xuICAgICAgaXRlbS5jb250YWluZXIuc2V0RGVwdGgoaXNTZWxlY3RlZCA/IDI1IDogMTApO1xuXG4gICAgICBjb25zdCBtYXRjaGVzUXVlc3Rpb24gPVxuICAgICAgICB0aGlzLmNocm9ub2xvZ3lTZWFsVW5sb2NrZWQgJiZcbiAgICAgICAgdGhpcy5jaHJvbm9sb2d5U2VhbEFjdGl2ZSAmJlxuICAgICAgICBhY3RpdmVRICE9PSBudWxsICYmXG4gICAgICAgIGl0ZW0uYXJ0aWZhY3QudG9waWNLZXkgPT09IGFjdGl2ZVEudG9waWNLZXk7XG4gICAgICBpdGVtLnNlYWxHbG93LnNldFZpc2libGUobWF0Y2hlc1F1ZXN0aW9uKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlQ3ljbGVTZWxlY3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5jb252ZXlvckl0ZW1zLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGF1ZGlvLnBsYXkoJ3VpX3RhcCcsIDAuNDUpO1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuY29udmV5b3JJdGVtcy5maW5kSW5kZXgoKGkpID0+IGkuYXJ0aWZhY3QuaWQgPT09IHRoaXMuc2VsZWN0ZWRBcnRpZmFjdElkKTtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5jb252ZXlvckl0ZW1zWyhpZHggKyAxKSAlIHRoaXMuY29udmV5b3JJdGVtcy5sZW5ndGhdO1xuICAgIHRoaXMuc2VsZWN0QXJ0aWZhY3QobmV4dC5hcnRpZmFjdC5pZCk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlU29ydFNlbGVjdGVkKGJpbjogU291cmNlVHlwZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGxldCBpdGVtID0gdGhpcy5jb252ZXlvckl0ZW1zLmZpbmQoKGkpID0+IGkuYXJ0aWZhY3QuaWQgPT09IHRoaXMuc2VsZWN0ZWRBcnRpZmFjdElkKTtcbiAgICBpZiAoIWl0ZW0gJiYgdGhpcy5jb252ZXlvckl0ZW1zLmxlbmd0aCA+IDApIHtcbiAgICAgIC8vIFBpY2sgdGhlIGZ1cnRoZXN0LXJpZ2h0IChtb3N0IHVyZ2VudCkgYXJ0aWZhY3Qgb24gdGhlIGJlbHRcbiAgICAgIGl0ZW0gPSBbLi4udGhpcy5jb252ZXlvckl0ZW1zXS5zb3J0KChhLCBiKSA9PiBiLnhOb3JtIC0gYS54Tm9ybSlbMF07XG4gICAgICB0aGlzLnNlbGVjdEFydGlmYWN0KGl0ZW0uYXJ0aWZhY3QuaWQpO1xuICAgIH1cbiAgICBpZiAoIWl0ZW0pIHJldHVybjtcblxuICAgIHRoaXMuc29ydEFydGlmYWN0SXRlbShpdGVtLCBiaW4pO1xuICB9XG5cbiAgcHJpdmF0ZSBzb3J0QXJ0aWZhY3RJdGVtKGl0ZW06IENvbnZleW9ySXRlbSwgY2hvc2VuQmluOiBTb3VyY2VUeXBlKTogdm9pZCB7XG4gICAgY29uc3QgYXJ0aWZhY3QgPSBpdGVtLmFydGlmYWN0O1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IGFydGlmYWN0LnR5cGUgPT09IGNob3NlbkJpbjtcbiAgICBjb25zdCB0YXJnZXRCaW4gPSBjaG9zZW5CaW4gPT09ICdwcmltYXJ5JyA/IHRoaXMucHJpbWFyeUJpbkNvbnRhaW5lciA6IHRoaXMuc2Vjb25kYXJ5QmluQ29udGFpbmVyO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgLy8gUmVtb3ZlIGZyb20gY29udmV5b3JcbiAgICAgIHRoaXMuY29udmV5b3JJdGVtcyA9IHRoaXMuY29udmV5b3JJdGVtcy5maWx0ZXIoKGMpID0+IGMgIT09IGl0ZW0pO1xuXG4gICAgICB0aGlzLnNvcnRlZENvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5tYXhTdHJlYWsgPSBNYXRoLm1heCh0aGlzLm1heFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgY29uc3QgbXVsdCA9IE1hdGgubWluKDQsIDEgKyBNYXRoLmZsb29yKHRoaXMuc3RyZWFrIC8gMykpO1xuICAgICAgY29uc3QgcHRzID0gMTAwICogbXVsdDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuXG4gICAgICBjb25zdCBzb3J0ZWRFbnRyeTogU29ydGVkQXJ0aWZhY3RTdGF0ZSA9IHtcbiAgICAgICAgYXJ0aWZhY3QsXG4gICAgICAgIHNvcnRlZEF0OiB0aGlzLnRpbWUubm93LFxuICAgICAgICBwYWlyZWQ6IGZhbHNlLFxuICAgICAgfTtcbiAgICAgIGlmIChjaG9zZW5CaW4gPT09ICdwcmltYXJ5Jykge1xuICAgICAgICB0aGlzLnByaW1hcnlCaW4ucHVzaChzb3J0ZWRFbnRyeSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNlY29uZGFyeUJpbi5wdXNoKHNvcnRlZEVudHJ5KTtcbiAgICAgIH1cblxuICAgICAgLy8gQXV0by1zZWxlY3QgaW50byBSZXNlYXJjaCBRdWVzdGlvbiBzbG90IGlmIGl0IG1hdGNoZXMgdGhlIGFjdGl2ZSBxdWVzdGlvbiBhbmQgc2xvdCBpcyBlbXB0eVxuICAgICAgY29uc3QgYWN0aXZlUSA9IHRoaXMuZ2V0QWN0aXZlUXVlc3Rpb24oKTtcbiAgICAgIGlmIChhY3RpdmVRICYmIGFydGlmYWN0LnRvcGljS2V5ID09PSBhY3RpdmVRLnRvcGljS2V5KSB7XG4gICAgICAgIGlmIChjaG9zZW5CaW4gPT09ICdwcmltYXJ5JyAmJiAhdGhpcy5zZWxlY3RlZFByaW1hcnlJZCkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRQcmltYXJ5SWQgPSBhcnRpZmFjdC5pZDtcbiAgICAgICAgfSBlbHNlIGlmIChjaG9zZW5CaW4gPT09ICdzZWNvbmRhcnknICYmICF0aGlzLnNlbGVjdGVkU2Vjb25kYXJ5SWQpIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkU2Vjb25kYXJ5SWQgPSBhcnRpZmFjdC5pZDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBhdWRpby5wbGF5KCdjaGltZScsIDAuNzIpO1xuICAgICAgYXVkaW8ucGxheSgncGFwZXJfc3RhY2snLCAwLjY1KTtcblxuICAgICAgLy8gQW5pbWF0ZSBhcnRpZmFjdCBmbHlpbmcgc21vb3RobHkgaW50byB0aGUgdGFyZ2V0IGJpbiBhbmQgc3RhY2tpbmchXG4gICAgICBjb25zdCBmbHlDb250YWluZXIgPSBpdGVtLmNvbnRhaW5lcjtcbiAgICAgIGZseUNvbnRhaW5lci5kaXNhYmxlSW50ZXJhY3RpdmUoKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGZseUNvbnRhaW5lcixcbiAgICAgICAgeDogdGFyZ2V0QmluLngsXG4gICAgICAgIHk6IHRhcmdldEJpbi55LFxuICAgICAgICBzY2FsZTogMC4zMixcbiAgICAgICAgYWxwaGE6IDAuMixcbiAgICAgICAgZHVyYXRpb246IDI2MCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbicsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICBmbHlDb250YWluZXIuZGVzdHJveSgpO1xuICAgICAgICAgIHRoaXMuYWRkU3RhY2tlZENhcmRWaXN1YWwoY2hvc2VuQmluLCBhcnRpZmFjdC5zcHJpdGVLZXkpO1xuICAgICAgICAgIHRoaXMuc3Bhd25TcGFya2xlcyh0YXJnZXRCaW4ueCwgdGFyZ2V0QmluLnksIGNob3NlbkJpbiA9PT0gJ3ByaW1hcnknID8gMHhmNmM5NjcgOiAweDZlYzljMik7XG4gICAgICAgIH0sXG4gICAgICB9KTtcblxuICAgICAgdGhpcy51cGRhdGVCaW5Db3VudHMoKTtcblxuICAgICAgZ2FtZUJ1cy5lbWl0KCdmZWVkYmFjaycsIHtcbiAgICAgICAga2luZDogJ3N1Y2Nlc3MnLFxuICAgICAgICB0aXRsZTogYENhdGFsb2dlZCBhcyAke2Nob3NlbkJpbiA9PT0gJ3ByaW1hcnknID8gJ1ByaW1hcnkgV2l0bmVzcycgOiAnU2Vjb25kYXJ5IEFuYWx5c2lzJ30hYCxcbiAgICAgICAgZGV0YWlsOiBhcnRpZmFjdC50aXRsZSxcbiAgICAgICAgc2NvcmVEZWx0YTogcHRzLFxuICAgICAgfSk7XG5cbiAgICAgIC8vIFNlbGVjdCBuZXh0IGFydGlmYWN0IG9uIGJlbHQgaWYgYXZhaWxhYmxlXG4gICAgICBpZiAodGhpcy5jb252ZXlvckl0ZW1zLmxlbmd0aCA+IDApIHtcbiAgICAgICAgY29uc3QgbmV4dEl0ZW0gPSBbLi4udGhpcy5jb252ZXlvckl0ZW1zXS5zb3J0KChhLCBiKSA9PiBiLnhOb3JtIC0gYS54Tm9ybSlbMF07XG4gICAgICAgIHRoaXMuc2VsZWN0QXJ0aWZhY3QobmV4dEl0ZW0uYXJ0aWZhY3QuaWQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZWxlY3RBcnRpZmFjdChudWxsKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3Bhd25Db29sZG93biA9IE1hdGgubWluKHRoaXMuc3Bhd25Db29sZG93biwgMC43NSk7XG4gICAgICB0aGlzLnNhdmVCZXN0U2NvcmVJZk5lZWRlZCgpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWlzdGFrZTogdGltZSBwZW5hbHR5ICsgc3RyZWFrIGJyZWFrICsgZWR1Y2F0aW9uYWwgcmVhc29uICsga2VlcCBvbiBiZWx0IHNvIHRoZXkgbGVhcm4gJiByZS1zb3J0IVxuICAgICAgdGhpcy5taXN0YWtlc0NvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnRpbWVMZWZ0ID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lTGVmdCAtIDYpO1xuXG4gICAgICBhdWRpby5wbGF5KCdidXp6X3RodWQnLCAwLjc1KTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDQpO1xuXG4gICAgICAvLyBCb3VuY2UgYmFjayBvbnRvIGJlbHRcbiAgICAgIGNvbnN0IGN1ckJlbHRXID0gTWF0aC5tYXgoMTIwLCB0aGlzLmJlbHRSaWdodCAtIHRoaXMuYmVsdExlZnQgLSA4OCk7XG4gICAgICBjb25zdCBzbmFwWCA9IHRoaXMuYmVsdExlZnQgKyA0NCArIGl0ZW0ueE5vcm0gKiBjdXJCZWx0VztcbiAgICAgIGl0ZW0uc3ByaXRlLnNldFRpbnQoMHhmZjZiNTcpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuRklMTCk7XG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMjIwLCAoKSA9PiB7XG4gICAgICAgIGlmIChpdGVtLnNwcml0ZSAmJiBpdGVtLnNwcml0ZS5hY3RpdmUpIHtcbiAgICAgICAgICBpdGVtLnNwcml0ZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBpdGVtLmNvbnRhaW5lcixcbiAgICAgICAgeDogc25hcFgsXG4gICAgICAgIHk6IHRoaXMuYmVsdFkgKyBpdGVtLnlKaXR0ZXIsXG4gICAgICAgIGR1cmF0aW9uOiAyMjAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgfSk7XG5cbiAgICAgIGdhbWVCdXMuZW1pdCgnZmVlZGJhY2snLCB7XG4gICAgICAgIGtpbmQ6ICdlcnJvcicsXG4gICAgICAgIHRpdGxlOiAnTWlzZmlsZWQgU291cmNlICgtNnMpJyxcbiAgICAgICAgZGV0YWlsOiBhcnRpZmFjdC5zb3J0UmVhc29uLFxuICAgICAgICB0aW1lRGVsdGE6IC02LFxuICAgICAgfSk7XG5cbiAgICAgIGlmICh0aGlzLnRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5lbmRTaGlmdChmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZGRTdGFja2VkQ2FyZFZpc3VhbChiaW46IFNvdXJjZVR5cGUsIHNwcml0ZUtleTogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgZ3JvdXAgPSBiaW4gPT09ICdwcmltYXJ5JyA/IHRoaXMucHJpbWFyeVN0YWNrR3JvdXAgOiB0aGlzLnNlY29uZGFyeVN0YWNrR3JvdXA7XG4gICAgY29uc3QgY291bnQgPSBncm91cC5sZW5ndGg7XG4gICAgY29uc3QgY29sID0gY291bnQgJSA1O1xuICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoY291bnQgLyA1KTtcbiAgICBjb25zdCBvZmZzZXRYID0gLXRoaXMuYmluVyAqIDAuMjggKyBjb2wgKiAyNCArIChyb3cgJSAyKSAqIDU7XG4gICAgY29uc3Qgb2Zmc2V0WSA9IDQgLSByb3cgKiA0O1xuICAgIGNvbnN0IG1pbmkgPSB0aGlzLmFkZC5pbWFnZShvZmZzZXRYLCBvZmZzZXRZLCBzcHJpdGVLZXkpLnNldFNjYWxlKDAuMTQpLnNldEFuZ2xlKChjb2wgLSAyKSAqIDQpO1xuICAgIG1pbmkuc2V0QWxwaGEoMCk7XG4gICAgZ3JvdXAuYWRkKG1pbmkpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBtaW5pLFxuICAgICAgYWxwaGE6IDAuOTIsXG4gICAgICBzY2FsZTogMC4xNixcbiAgICAgIGR1cmF0aW9uOiAyMDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gOCArIE1hdGgucmFuZG9tKCkgKiAwLjM7XG4gICAgICBjb25zdCBkaXN0ID0gMjYgKyBNYXRoLnJhbmRvbSgpICogMjg7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgNCwgY29sb3IsIDAuOTUpLnNldERlcHRoKDYwKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGRvdCxcbiAgICAgICAgeDogeCArIE1hdGguY29zKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIHk6IHkgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDAuMixcbiAgICAgICAgZHVyYXRpb246IDQyMCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBkb3QuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCaW5Db3VudHMoKTogdm9pZCB7XG4gICAgY29uc3QgcE9wZW4gPSB0aGlzLnByaW1hcnlCaW4uZmlsdGVyKChpKSA9PiAhaS5wYWlyZWQpLmxlbmd0aDtcbiAgICBjb25zdCBzT3BlbiA9IHRoaXMuc2Vjb25kYXJ5QmluLmZpbHRlcigoaSkgPT4gIWkucGFpcmVkKS5sZW5ndGg7XG4gICAgdGhpcy5wcmltYXJ5Q291bnRUZXh0LnNldFRleHQoYCR7cE9wZW59IHJlYWR5ICBcdTIwMjIgIENsaWNrIG9yIERyb3AgWzFdYCk7XG4gICAgdGhpcy5zZWNvbmRhcnlDb3VudFRleHQuc2V0VGV4dChgJHtzT3Blbn0gcmVhZHkgIFx1MjAyMiAgQ2xpY2sgb3IgRHJvcCBbMl1gKTtcbiAgfVxuXG4gIC8vIC0tLSBQYWlyaW5nIFJlc2VhcmNoIFF1ZXN0aW9ucyAtLS1cblxuICBwdWJsaWMgaGFuZGxlU2VsZWN0QmluSXRlbShiaW46IFNvdXJjZVR5cGUsIGFydGlmYWN0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgYXVkaW8ucGxheSgndWlfdGFwJywgMC41KTtcbiAgICBpZiAoYmluID09PSAncHJpbWFyeScpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQcmltYXJ5SWQgPSB0aGlzLnNlbGVjdGVkUHJpbWFyeUlkID09PSBhcnRpZmFjdElkID8gbnVsbCA6IGFydGlmYWN0SWQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTZWNvbmRhcnlJZCA9IHRoaXMuc2VsZWN0ZWRTZWNvbmRhcnlJZCA9PT0gYXJ0aWZhY3RJZCA/IG51bGwgOiBhcnRpZmFjdElkO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZVBhaXJTdWJtaXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmVRID0gdGhpcy5nZXRBY3RpdmVRdWVzdGlvbigpO1xuICAgIGlmICghYWN0aXZlUSB8fCAhdGhpcy5zZWxlY3RlZFByaW1hcnlJZCB8fCAhdGhpcy5zZWxlY3RlZFNlY29uZGFyeUlkKSByZXR1cm47XG5cbiAgICBjb25zdCBwRW50cnkgPSB0aGlzLnByaW1hcnlCaW4uZmluZCgoYikgPT4gYi5hcnRpZmFjdC5pZCA9PT0gdGhpcy5zZWxlY3RlZFByaW1hcnlJZCAmJiAhYi5wYWlyZWQpO1xuICAgIGNvbnN0IHNFbnRyeSA9IHRoaXMuc2Vjb25kYXJ5QmluLmZpbmQoXG4gICAgICAoYikgPT4gYi5hcnRpZmFjdC5pZCA9PT0gdGhpcy5zZWxlY3RlZFNlY29uZGFyeUlkICYmICFiLnBhaXJlZFxuICAgICk7XG4gICAgaWYgKCFwRW50cnkgfHwgIXNFbnRyeSkgcmV0dXJuO1xuXG4gICAgY29uc3QgbWF0Y2hQcmltYXJ5ID0gcEVudHJ5LmFydGlmYWN0LnRvcGljS2V5ID09PSBhY3RpdmVRLnRvcGljS2V5O1xuICAgIGNvbnN0IG1hdGNoU2Vjb25kYXJ5ID0gc0VudHJ5LmFydGlmYWN0LnRvcGljS2V5ID09PSBhY3RpdmVRLnRvcGljS2V5O1xuXG4gICAgaWYgKG1hdGNoUHJpbWFyeSAmJiBtYXRjaFNlY29uZGFyeSkge1xuICAgICAgcEVudHJ5LnBhaXJlZCA9IHRydWU7XG4gICAgICBzRW50cnkucGFpcmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRQcmltYXJ5SWQgPSBudWxsO1xuICAgICAgdGhpcy5zZWxlY3RlZFNlY29uZGFyeUlkID0gbnVsbDtcbiAgICAgIHRoaXMuY29tcGxldGVkUXVlc3Rpb25JZHMuYWRkKGFjdGl2ZVEuaWQpO1xuICAgICAgdGhpcy5wYWlyaW5nc0NvbXBsZXRlZCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMubWF4U3RyZWFrID0gTWF0aC5tYXgodGhpcy5tYXhTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgICAgY29uc3QgbXVsdCA9IE1hdGgubWluKDQsIDEgKyBNYXRoLmZsb29yKHRoaXMuc3RyZWFrIC8gMykpO1xuICAgICAgY29uc3QgcHRzID0gMjUwICogbXVsdDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWluKFNISUZUX0RVUkFUSU9OICsgMzAsIHRoaXMudGltZUxlZnQgKyA4KTtcblxuICAgICAgYXVkaW8ucGxheSgncGFpcl9mYW5mYXJlJywgMC44KTtcbiAgICAgIHRoaXMuc3Bhd25TcGFya2xlcyh0aGlzLnNjYWxlLndpZHRoIC8gMiwgdGhpcy5iZWx0WSAtIDQwLCAweGZmZTA4Mik7XG4gICAgICB0aGlzLnVwZGF0ZUJpbkNvdW50cygpO1xuXG4gICAgICAvLyBDaGVjayB1bmxvY2tzIVxuICAgICAgbGV0IHVubG9ja01lc3NhZ2UgPSAnJztcbiAgICAgIGlmICh0aGlzLnBhaXJpbmdzQ29tcGxldGVkID09PSAyICYmICF0aGlzLmNocm9ub2xvZ3lTZWFsVW5sb2NrZWQpIHtcbiAgICAgICAgdGhpcy5jaHJvbm9sb2d5U2VhbFVubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5jaHJvbm9sb2d5U2VhbEFjdGl2ZSA9IHRydWU7XG4gICAgICAgIHVubG9ja01lc3NhZ2UgPSAnIFVubG9ja2VkOiBDaHJvbm9sb2d5IFNlYWwgdG9vbCAmIEluZHVzdHJpYWwgTWlsbHMgV2luZyEnO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBlcmEgb2YgRVJBUykge1xuICAgICAgICBpZiAodGhpcy5wYWlyaW5nc0NvbXBsZXRlZCA+PSBlcmEudW5sb2NrUGFpcmluZ3MgJiYgIXRoaXMudW5sb2NrZWRFcmFzLmluY2x1ZGVzKGVyYS5pZCkpIHtcbiAgICAgICAgICB0aGlzLnVubG9ja2VkRXJhcy5wdXNoKGVyYS5pZCk7XG4gICAgICAgICAgdGhpcy5jdXJyZW50RXJhSWQgPSBlcmEuaWQ7XG4gICAgICAgICAgaWYgKCF1bmxvY2tNZXNzYWdlKSB7XG4gICAgICAgICAgICB1bmxvY2tNZXNzYWdlID0gYCBVbmxvY2tlZCBuZXcgdmF1bHQgd2luZzogJHtlcmEubmFtZX0hYDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgZ2FtZUJ1cy5lbWl0KCdmZWVkYmFjaycsIHtcbiAgICAgICAga2luZDogdW5sb2NrTWVzc2FnZSA/ICd1bmxvY2snIDogJ3BhaXInLFxuICAgICAgICB0aXRsZTogYFJlc2VhcmNoIFF1ZXN0aW9uIEFuc3dlcmVkISAoKzhzKWAsXG4gICAgICAgIGRldGFpbDogYFBhaXJlZCBcIiR7cEVudHJ5LmFydGlmYWN0LnNob3J0TGFiZWx9XCIgKyBcIiR7c0VudHJ5LmFydGlmYWN0LnNob3J0TGFiZWx9XCIuJHt1bmxvY2tNZXNzYWdlfWAsXG4gICAgICAgIHRpbWVEZWx0YTogOCxcbiAgICAgICAgc2NvcmVEZWx0YTogcHRzLFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuc2F2ZUJlc3RTY29yZUlmTmVlZGVkKCk7XG5cbiAgICAgIC8vIENoZWNrIGlmIGFsbCA5IHF1ZXN0aW9ucyBhcmUgY29tcGxldGUhXG4gICAgICBpZiAodGhpcy5jb21wbGV0ZWRRdWVzdGlvbklkcy5zaXplID49IFJFU0VBUkNIX1FVRVNUSU9OUy5sZW5ndGgpIHtcbiAgICAgICAgY29uc3QgdGltZUJvbnVzID0gTWF0aC5yb3VuZCh0aGlzLnRpbWVMZWZ0ICogMTApO1xuICAgICAgICB0aGlzLnNjb3JlICs9IHRpbWVCb251cztcbiAgICAgICAgdGhpcy5zYXZlQmVzdFNjb3JlSWZOZWVkZWQoKTtcbiAgICAgICAgdGhpcy5lbmRTaGlmdCh0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnJlZmlsbFF1ZXVlRm9yQ3VycmVudEVyYSgpO1xuICAgICAgdGhpcy5yZWZyZXNoSXRlbVZpc3VhbEhpZ2hsaWdodHMoKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFdyb25nIHBhaXJpbmchXG4gICAgICB0aGlzLm1pc3Rha2VzQ291bnQgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMudGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0IC0gNik7XG4gICAgICBhdWRpby5wbGF5KCdidXp6X3RodWQnLCAwLjc4KTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDQpO1xuXG4gICAgICBjb25zdCBkZXRhaWwgPVxuICAgICAgICAhbWF0Y2hQcmltYXJ5ICYmICFtYXRjaFNlY29uZGFyeVxuICAgICAgICAgID8gJ05laXRoZXIgc2VsZWN0ZWQgc291cmNlIGFuc3dlcnMgdGhlIGFjdGl2ZSBSZXNlYXJjaCBRdWVzdGlvblx1MjAxNGNoZWNrIHRoZSBkYXRlcyBhbmQgdG9waWNzLidcbiAgICAgICAgICA6ICFtYXRjaFByaW1hcnlcbiAgICAgICAgICAgID8gYFwiJHtwRW50cnkuYXJ0aWZhY3Quc2hvcnRMYWJlbH1cIiBjb3ZlcnMgYSBkaWZmZXJlbnQgZXZlbnQgdGhhbiB0aGUgUmVzZWFyY2ggUXVlc3Rpb24uYFxuICAgICAgICAgICAgOiBgXCIke3NFbnRyeS5hcnRpZmFjdC5zaG9ydExhYmVsfVwiIGNvdmVycyBhIGRpZmZlcmVudCBldmVudCB0aGFuIHRoZSBSZXNlYXJjaCBRdWVzdGlvbi5gO1xuXG4gICAgICBnYW1lQnVzLmVtaXQoJ2ZlZWRiYWNrJywge1xuICAgICAgICBraW5kOiAnZXJyb3InLFxuICAgICAgICB0aXRsZTogJ1NvdXJjZXMgRG9uXHUyMDE5dCBNYXRjaCBRdWVzdGlvbiAoLTZzKScsXG4gICAgICAgIGRldGFpbCxcbiAgICAgICAgdGltZURlbHRhOiAtNixcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnNlbGVjdGVkUHJpbWFyeUlkID0gbnVsbDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTZWNvbmRhcnlJZCA9IG51bGw7XG5cbiAgICAgIGlmICh0aGlzLnRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5lbmRTaGlmdChmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tIEFyY2hpdmFsIFRvb2xzIC0tLVxuXG4gIHB1YmxpYyBoYW5kbGVUb2dnbGVMZW5zKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgdGhpcy5tYWduaWZ5aW5nR2xhc3NBY3RpdmUgPSAhdGhpcy5tYWduaWZ5aW5nR2xhc3NBY3RpdmU7XG4gICAgYXVkaW8ucGxheSgnbGVuc19jbGljaycsIDAuNzUpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlVG9nZ2xlU2VhbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCAhdGhpcy5jaHJvbm9sb2d5U2VhbFVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5jaHJvbm9sb2d5U2VhbEFjdGl2ZSA9ICF0aGlzLmNocm9ub2xvZ3lTZWFsQWN0aXZlO1xuICAgIGF1ZGlvLnBsYXkoJ2xlbnNfY2xpY2snLCAwLjcpO1xuICAgIHRoaXMucmVmcmVzaEl0ZW1WaXN1YWxIaWdobGlnaHRzKCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVUb2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMucGF1c2VkID0gIXRoaXMucGF1c2VkO1xuICAgIGF1ZGlvLnBsYXkoJ3VpX3RhcCcsIDAuNSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2F2ZUJlc3RTY29yZUlmTmVlZGVkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIHRoaXMub25CZXN0U2NvcmVTYXZlPy4odGhpcy5iZXN0U2NvcmUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW5kU2hpZnQobWFzdGVyZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNhdmVCZXN0U2NvcmVJZk5lZWRlZCgpO1xuICAgIGlmIChtYXN0ZXJlZCkge1xuICAgICAgYXVkaW8ucGxheSgncGFpcl9mYW5mYXJlJywgMC44NSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGF1ZGlvLnBsYXkoJ2NoaW1lJywgMC42KTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIC8vIC0tLSBVcGRhdGUgJiBEZXRlcm1pbmlzdGljIFNpbXVsYXRpb24gU3RlcCAtLS1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYmVsdFcgPSBNYXRoLm1heCgxMjAsIHRoaXMuYmVsdFJpZ2h0IC0gdGhpcy5iZWx0TGVmdCAtIDg4KTtcblxuICAgIC8vIFRpdGxlIHNjcmVlbiBhbWJpZW50IGJlbHQgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmJlbHRTY3JvbGxYICs9IGR0ICogNDI7XG4gICAgICBpZiAodGhpcy5iZWx0VGlsZSkge1xuICAgICAgICB0aGlzLmJlbHRUaWxlLnRpbGVQb3NpdGlvblggPSAtdGhpcy5iZWx0U2Nyb2xsWDtcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgaW1nIG9mIHRoaXMudGl0bGVCZWx0SXRlbXMpIHtcbiAgICAgICAgbGV0IHhuID0gKGltZy5nZXREYXRhKCd4Tm9ybScpIGFzIG51bWJlcikgKyBkdCAqIDAuMDU1O1xuICAgICAgICBpZiAoeG4gPiAxLjA1KSB4biAtPSAxLjE7XG4gICAgICAgIGltZy5zZXREYXRhKCd4Tm9ybScsIHhuKTtcbiAgICAgICAgaW1nLnNldFBvc2l0aW9uKHRoaXMuYmVsdExlZnQgKyAyNCArIHhuICogKGJlbHRXICsgNDApLCB0aGlzLmJlbHRZKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCkgcmV0dXJuO1xuXG4gICAgLy8gMS4gU2hpZnQgdGltZXIgY291bnRkb3duXG4gICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSBkdCk7XG4gICAgaWYgKHRoaXMudGltZUxlZnQgPD0gMCkge1xuICAgICAgdGhpcy5lbmRTaGlmdChmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gMi4gU2Nyb2xsIGNvbnZleW9yIGJlbHQgdmlzdWFsbHlcbiAgICB0aGlzLmJlbHRTY3JvbGxYICs9IGR0ICogNDg7XG4gICAgaWYgKHRoaXMuYmVsdFRpbGUpIHtcbiAgICAgIHRoaXMuYmVsdFRpbGUudGlsZVBvc2l0aW9uWCA9IC10aGlzLmJlbHRTY3JvbGxYO1xuICAgIH1cblxuICAgIC8vIDMuIE1vdmUgYXJ0aWZhY3RzIHNtb290aGx5IGFsb25nIGJlbHRcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5jb252ZXlvckl0ZW1zKSB7XG4gICAgICBpZiAoaXRlbS5kcmFnZ2luZykgY29udGludWU7XG4gICAgICBpdGVtLnhOb3JtICs9IEJFTFRfU1BFRURfTk9STSAqIGR0O1xuICAgICAgaWYgKGl0ZW0ueE5vcm0gPj0gMS4wKSB7XG4gICAgICAgIC8vIExvb3AgZ2VudGx5IGJhY2sgdG8gbGVmdCBpbnRha2Ugc28gcGxheWVyIG5ldmVyIHBlcm1hbmVudGx5IGxvc2VzIGEgc291cmNlLCB3aXRoIGEgbWlsZCAtM3MgZGVsYXlcbiAgICAgICAgaXRlbS54Tm9ybSA9IDAuMDI7XG4gICAgICAgIHRoaXMudGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0IC0gMyk7XG4gICAgICAgIGF1ZGlvLnBsYXkoJ2J1enpfdGh1ZCcsIDAuNDUpO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ2ZlZWRiYWNrJywge1xuICAgICAgICAgIGtpbmQ6ICdpbmZvJyxcbiAgICAgICAgICB0aXRsZTogJ0JlbHQgUmV0dXJuICgtM3MpJyxcbiAgICAgICAgICBkZXRhaWw6IGBcIiR7aXRlbS5hcnRpZmFjdC5zaG9ydExhYmVsfVwiIGxvb3BlZCBiYWNrIHRvIHRoZSBpbnRha2UgdHJheS5gLFxuICAgICAgICAgIHRpbWVEZWx0YTogLTMsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgaXRlbS5jb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5iZWx0TGVmdCArIDQ0ICsgaXRlbS54Tm9ybSAqIGJlbHRXLCB0aGlzLmJlbHRZICsgaXRlbS55Sml0dGVyKTtcbiAgICB9XG5cbiAgICAvLyA0LiBTcGF3biBuZXcgYXJ0aWZhY3RzIGF0IGEgY2FsbSwgcmVhZGFibGUgc3BhY2luZ1xuICAgIHRoaXMuc3Bhd25Db29sZG93biAtPSBkdDtcbiAgICBjb25zdCBtaW5TcGFjaW5nQ2xlYXIgPSB0aGlzLmNvbnZleW9ySXRlbXMuZXZlcnkoKGkpID0+IGkueE5vcm0gPiAwLjIyKTtcbiAgICBpZiAodGhpcy5zcGF3bkNvb2xkb3duIDw9IDAgJiYgdGhpcy5jb252ZXlvckl0ZW1zLmxlbmd0aCA8IE1BWF9PTl9CRUxUICYmIG1pblNwYWNpbmdDbGVhcikge1xuICAgICAgdGhpcy5zcGF3bk5leHRBcnRpZmFjdCgwLjAyKTtcbiAgICAgIHRoaXMuc3Bhd25Db29sZG93biA9IDMuMjtcbiAgICB9XG5cbiAgICAvLyBFbWl0IHBlcmlvZGljIEhVRCB0aW1lciB1cGRhdGUgKH4xMEh6IGlzIGNyaXNwIGFuZCBsb3cgb3ZlcmhlYWQpXG4gICAgaWYgKE1hdGguZmxvb3IoKHRoaXMudGltZUxlZnQgKyBkdCkgKiA0KSAhPT0gTWF0aC5mbG9vcih0aGlzLnRpbWVMZWZ0ICogNCkpIHtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBhY3RpdmVRdWVzdGlvbiA9IHRoaXMuZ2V0QWN0aXZlUXVlc3Rpb24oKTtcbiAgICBjb25zdCBjdXJFcmEgPSBhY3RpdmVRdWVzdGlvbiA/IGFjdGl2ZVF1ZXN0aW9uLmVyYUlkIDogdGhpcy5jdXJyZW50RXJhSWQ7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgbWF4U3RyZWFrOiB0aGlzLm1heFN0cmVhayxcbiAgICAgIHRpbWVMZWZ0OiBNYXRoLnJvdW5kKHRoaXMudGltZUxlZnQgKiAxMCkgLyAxMCxcbiAgICAgIHNoaWZ0RHVyYXRpb246IFNISUZUX0RVUkFUSU9OLFxuICAgICAgc29ydGVkQ291bnQ6IHRoaXMuc29ydGVkQ291bnQsXG4gICAgICBtaXN0YWtlc0NvdW50OiB0aGlzLm1pc3Rha2VzQ291bnQsXG4gICAgICBwYWlyaW5nc0NvbXBsZXRlZDogdGhpcy5wYWlyaW5nc0NvbXBsZXRlZCxcbiAgICAgIHRvdGFsUXVlc3Rpb25zOiBSRVNFQVJDSF9RVUVTVElPTlMubGVuZ3RoLFxuICAgICAgdW5sb2NrZWRFcmFzOiBbLi4udGhpcy51bmxvY2tlZEVyYXNdLFxuICAgICAgY3VycmVudEVyYUlkOiBjdXJFcmEsXG4gICAgICBtYWduaWZ5aW5nR2xhc3NBY3RpdmU6IHRoaXMubWFnbmlmeWluZ0dsYXNzQWN0aXZlLFxuICAgICAgY2hyb25vbG9neVNlYWxVbmxvY2tlZDogdGhpcy5jaHJvbm9sb2d5U2VhbFVubG9ja2VkLFxuICAgICAgY2hyb25vbG9neVNlYWxBY3RpdmU6IHRoaXMuY2hyb25vbG9neVNlYWxBY3RpdmUsXG4gICAgICBzZWxlY3RlZEFydGlmYWN0SWQ6IHRoaXMuc2VsZWN0ZWRBcnRpZmFjdElkLFxuICAgICAgc2VsZWN0ZWRQcmltYXJ5SWQ6IHRoaXMuc2VsZWN0ZWRQcmltYXJ5SWQsXG4gICAgICBzZWxlY3RlZFNlY29uZGFyeUlkOiB0aGlzLnNlbGVjdGVkU2Vjb25kYXJ5SWQsXG4gICAgICBhY3RpdmVRdWVzdGlvbixcbiAgICAgIHByaW1hcnlCaW46IFsuLi50aGlzLnByaW1hcnlCaW5dLFxuICAgICAgc2Vjb25kYXJ5QmluOiBbLi4udGhpcy5zZWNvbmRhcnlCaW5dLFxuICAgICAgY29udmV5b3JDb3VudDogdGhpcy5jb252ZXlvckl0ZW1zLmxlbmd0aCxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMudGltZUxlZnQpKSxcbiAgICAgIHBsYXllcjogeyB4OiBNYXRoLnJvdW5kKCh0aGlzLnNjYWxlPy53aWR0aCA/PyB3aW5kb3cuaW5uZXJXaWR0aCkgLyAyKSwgeTogTWF0aC5yb3VuZCh0aGlzLmJlbHRZKSB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICBnYW1lQnVzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIGdldEVyYU5hbWUoZXJhSWQ6IEVyYUlkKTogc3RyaW5nIHtcbiAgICByZXR1cm4gZ2V0RXJhQnlJZChlcmFJZCkubmFtZTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQXJ0aWZhY3REZWYsIEVyYURlZiwgRXJhSWQsIFJlc2VhcmNoUXVlc3Rpb25EZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBFUkFTOiBFcmFEZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnbWFyaXRpbWUnLFxuICAgIG5hbWU6ICdNYXJpdGltZSBUcmFkZSAmIFRyZWF0aWVzJyxcbiAgICB5ZWFyczogJzE3NTBcdTIwMTMxODMwJyxcbiAgICB1bmxvY2tQYWlyaW5nczogMCxcbiAgICBiYWRnZUNvbG9yOiAnI2M4OGQzYScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2luZHVzdHJpYWwnLFxuICAgIG5hbWU6ICdJbmR1c3RyaWFsIE1pbGxzICYgTGFib3InLFxuICAgIHllYXJzOiAnMTg0MFx1MjAxMzE5MTAnLFxuICAgIHVubG9ja1BhaXJpbmdzOiAyLFxuICAgIGJhZGdlQ29sb3I6ICcjYTY2MjM4JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2l2aWMnLFxuICAgIG5hbWU6ICdDaXZpYyBWb2ljZXMgJiBIb21lZnJvbnQnLFxuICAgIHllYXJzOiAnMTkxNVx1MjAxMzE5NjUnLFxuICAgIHVubG9ja1BhaXJpbmdzOiA0LFxuICAgIGJhZGdlQ29sb3I6ICcjM2Y3Yzc4JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBSRVNFQVJDSF9RVUVTVElPTlM6IFJlc2VhcmNoUXVlc3Rpb25EZWZbXSA9IFtcbiAgLy8gRXJhIDE6IE1hcml0aW1lXG4gIHtcbiAgICBpZDogJ3JxX2hhcmJvcl90cmVhdHknLFxuICAgIGVyYUlkOiAnbWFyaXRpbWUnLFxuICAgIHRvcGljS2V5OiAnaGFyYm9yX3RyZWF0eScsXG4gICAgcXVlc3Rpb246ICdXaHkgZGlkIHRoZSAxNzkxIE9ha2hhdmVuIFBvcnQgVHJlYXR5IHNwYXJrIGRlYmF0ZSBhbW9uZyBsb2NhbCBkb2Nrd29ya2Vycz8nLFxuICAgIGhpbnQ6ICdQYWlyIGEgMTc5MSBwb3J0IHRyZWF0eSBvciBleWV3aXRuZXNzIGhhcmJvciByZWNvcmQgd2l0aCBhIGxhdGVyIHRyYWRlIGhpc3RvcnkgYW5hbHlzaXMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncnFfbGlnaHRob3VzZV9sb2cnLFxuICAgIGVyYUlkOiAnbWFyaXRpbWUnLFxuICAgIHRvcGljS2V5OiAnbGlnaHRob3VzZV9sb2cnLFxuICAgIHF1ZXN0aW9uOiAnSG93IGRpZCB3aW50ZXIgZ2FsZXMgdGVzdCBjb2FzdGFsIHNoaXBwaW5nIHJvdXRlcyBhbG9uZyBDYXBlIE1hcnJvdyBpbiAxODE0PycsXG4gICAgaGludDogJ1BhaXIgYSBmaXJzdGhhbmQga2VlcGVyIGRpYXJ5L2xvZyBmcm9tIDE4MTQgd2l0aCBhIG1vZGVybiBtYXJpdGltZSBzdW1tYXJ5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JxX3NwaWNlX2xlZGdlcicsXG4gICAgZXJhSWQ6ICdtYXJpdGltZScsXG4gICAgdG9waWNLZXk6ICdzcGljZV9sZWRnZXInLFxuICAgIHF1ZXN0aW9uOiAnV2hhdCBnb29kcyBkcm92ZSB0aGUgMTc4NCBtZXJjaGFudCBib29tIGF0IFNhbHR3aW5kIFdoYXJmPycsXG4gICAgaGludDogJ1BhaXIgYW4gb3JpZ2luYWwgMTc4NCBtZXJjaGFudCBsZXR0ZXIgd2l0aCBhIGxhdGVyIGVjb25vbWljIHRleHRib29rIGNoYXB0ZXIuJyxcbiAgfSxcbiAgLy8gRXJhIDI6IEluZHVzdHJpYWxcbiAge1xuICAgIGlkOiAncnFfbWlsbF9hcHByZW50aWNlJyxcbiAgICBlcmFJZDogJ2luZHVzdHJpYWwnLFxuICAgIHRvcGljS2V5OiAnbWlsbF9hcHByZW50aWNlJyxcbiAgICBxdWVzdGlvbjogJ0hvdyBkaWQgc3RlYW0tcG93ZXJlZCBsb29tcyBjaGFuZ2UgZGFpbHkgbGlmZSBmb3IgeW91bmcgbWlsbCB3b3JrZXJzIGluIDE4ODI/JyxcbiAgICBoaW50OiAnUGFpciBhbiAxODgyIHdvcmtlciBsZXR0ZXIgd2l0aCBhIG1vZGVybiBsYWJvci1oaXN0b3J5IGFuYWx5c2lzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JxX3JhaWxfY2hhcnRlcicsXG4gICAgZXJhSWQ6ICdpbmR1c3RyaWFsJyxcbiAgICB0b3BpY0tleTogJ3JhaWxfY2hhcnRlcicsXG4gICAgcXVlc3Rpb246ICdIb3cgZGlkIHRoZSAxODY5IElyb25yaWRnZSBSYWlsIENoYXJ0ZXIgcmVzaGFwZSBzbWFsbCBmYXJtaW5nIHRvd25zPycsXG4gICAgaGludDogJ1BhaXIgdGhlIDE4NjkgcmFpbCBhZ3JlZW1lbnQgd2l0aCBhIGxhdGVyIGRvY3VtZW50YXJ5IG9yIHRleHRib29rIG92ZXJ2aWV3LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JxX2ZvdW5kcnlfZGlhcnknLFxuICAgIGVyYUlkOiAnaW5kdXN0cmlhbCcsXG4gICAgdG9waWNLZXk6ICdmb3VuZHJ5X2RpYXJ5JyxcbiAgICBxdWVzdGlvbjogJ1doYXQgc2FmZXR5IGhhemFyZHMgbGVkIGZvdW5kcnkgY3Jld3MgdG8gb3JnYW5pemUgaW4gMTg5Nz8nLFxuICAgIGhpbnQ6ICdQYWlyIGFuIDE4OTcgd29ya2VyIGpvdXJuYWwgd2l0aCBhIG1vZGVybiBpbmR1c3RyaWFsIHJlZm9ybSBzdHVkeS4nLFxuICB9LFxuICAvLyBFcmEgMzogQ2l2aWMgJiBIb21lZnJvbnRcbiAge1xuICAgIGlkOiAncnFfaG9tZWZyb250X2RpYXJ5JyxcbiAgICBlcmFJZDogJ2NpdmljJyxcbiAgICB0b3BpY0tleTogJ2hvbWVmcm9udF9kaWFyeScsXG4gICAgcXVlc3Rpb246ICdIb3cgZGlkIDE5NDMgbmVpZ2hib3Job29kIHJhdGlvbiBib2FyZHMgYWZmZWN0IGZhbWlseSBraXRjaGVucyBvbiB0aGUgaG9tZWZyb250PycsXG4gICAgaGludDogJ1BhaXIgYSAxOTQzIHdhcnRpbWUgZGlhcnkgd2l0aCBhIGxhdGVyIHNvY2lhbC1oaXN0b3J5IGRvY3VtZW50YXJ5IHRyYW5zY3JpcHQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncnFfdHJhbnNpdF9sZXR0ZXInLFxuICAgIGVyYUlkOiAnY2l2aWMnLFxuICAgIHRvcGljS2V5OiAndHJhbnNpdF9sZXR0ZXInLFxuICAgIHF1ZXN0aW9uOiAnSG93IGRpZCByaWRlcnMgY29vcmRpbmF0ZSB0aGUgMTk1NiBDZWRhcmxpbmUgQ2l2aWMgVHJhbnNpdCBCb3ljb3R0PycsXG4gICAgaGludDogJ1BhaXIgYSAxOTU2IGV5ZXdpdG5lc3Mgb3JnYW5pemVyIGxldHRlciB3aXRoIGEgbW9kZXJuIGNpdmljLWhpc3RvcnkgY2hhcHRlci4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdycV9hcm1pc3RpY2VfYWNjb3JkJyxcbiAgICBlcmFJZDogJ2NpdmljJyxcbiAgICB0b3BpY0tleTogJ2FybWlzdGljZV9hY2NvcmQnLFxuICAgIHF1ZXN0aW9uOiAnV2hhdCByZWxpZWYgdGVybXMgd2VyZSBwcm9taXNlZCBpbiB0aGUgMTkxOSBSaXZlcmJlbmQgUmVjb25zdHJ1Y3Rpb24gQWNjb3JkPycsXG4gICAgaGludDogJ1BhaXIgdGhlIHNpZ25lZCAxOTE5IGFjY29yZCB3aXRoIGEgbW9kZXJuIGRpcGxvbWF0aWMgaGlzdG9yaWFuIHJldmlldy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEFSVElGQUNUUzogQXJ0aWZhY3REZWZbXSA9IFtcbiAgLy8gLS0tIFRvcGljOiBoYXJib3JfdHJlYXR5IC0tLVxuICB7XG4gICAgaWQ6ICdhcnRfaGFyYm9yX3RyZWF0eV9wJyxcbiAgICB0aXRsZTogJ1RyZWF0eSBvZiBPYWtoYXZlbiBQb3J0JyxcbiAgICBzaG9ydExhYmVsOiAnMTc5MSBQb3J0IFRyZWF0eScsXG4gICAgdHlwZTogJ3ByaW1hcnknLFxuICAgIGVyYUlkOiAnbWFyaXRpbWUnLFxuICAgIHRvcGljS2V5OiAnaGFyYm9yX3RyZWF0eScsXG4gICAgc3ByaXRlS2V5OiAndHJlYXR5X3Njcm9sbCcsXG4gICAgYXV0aG9yOiAnT2FraGF2ZW4gVHJhZGUgQ291bmNpbCAmIEd1aWxkIEVudm95cycsXG4gICAgZGF0ZTogJ0p1bmUgMTIsIDE3OTEnLFxuICAgIHByb3hpbWl0eTogJ09yaWdpbmFsIHNpZ25lZCBhZ3JlZW1lbnQgZHJhZnRlZCBhdCB0aGUgcG9ydCBhc3NlbWJseScsXG4gICAgcHVycG9zZTogJ1NldCB0YXJpZmYgcmF0ZXMgYW5kIGZvcmVpZ24gZG9ja2luZyByaWdodHMgZm9yIGZpdmUgeWVhcnMnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJBbGwgdmlzaXRpbmcgbWVyY2hhbnQgc2xvb3BzIHNoYWxsIHBheSBoYWxmLXRvbGwgYXQgT2FraGF2ZW4gUXVheSwgd2hpbGUgZ3VpbGQgc3Rld2FyZHMgb3ZlcnNlZSBjYXJnbyB3ZWlnaGluZy5cIicsXG4gICAgYmxpbmRTcG90OlxuICAgICAgJ1JlZmxlY3RzIG1lcmNoYW50IGNvdW5jaWwgcHJpb3JpdGllczsgb21pdHMgZ3JpZXZhbmNlcyBmcm9tIHVucGFpZCBkb2NrIGxhYm9yZXJzLicsXG4gICAgbGVuc0N1ZTogJ0VZRVdJVE5FU1MgUkVDT1JEIFx1MjAxNCBDcmVhdGVkIGRpcmVjdGx5IGR1cmluZyB0aGUgMTc5MSBuZWdvdGlhdGlvbnMuJyxcbiAgICBzb3J0UmVhc29uOlxuICAgICAgJ1NpZ25lZCBpbiAxNzkxIGFzIHRoZSBvcmlnaW5hbCBsZWdhbCBhZ3JlZW1lbnRcdTIwMTR0aGlzIGlzIGEgUHJpbWFyeSBXaXRuZXNzIHNvdXJjZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcnRfaGFyYm9yX3RyZWF0eV9zJyxcbiAgICB0aXRsZTogJ1BvcnRzICYgVGFyaWZmczogQW4gRWNvbm9taWMgUmV2aWV3JyxcbiAgICBzaG9ydExhYmVsOiAnMjAxOCBUcmFkZSBSZXZpZXcnLFxuICAgIHR5cGU6ICdzZWNvbmRhcnknLFxuICAgIGVyYUlkOiAnbWFyaXRpbWUnLFxuICAgIHRvcGljS2V5OiAnaGFyYm9yX3RyZWF0eScsXG4gICAgc3ByaXRlS2V5OiAndGV4dGJvb2tfY2hhcHRlcicsXG4gICAgYXV0aG9yOiAnRHIuIEhlbGVuYSBNYXJsb3dlLCBNYXJpdGltZSBIaXN0b3JpYW4nLFxuICAgIGRhdGU6ICdQdWJsaXNoZWQgMjAxOCAoMjI3IHllYXJzIGxhdGVyKScsXG4gICAgcHJveGltaXR5OiAnTGF0ZXIgc2Nob2xhciBpbnRlcnByZXRpbmcgcG9ydCBsZWRnZXJzIGFuZCB0b3duIHBldGl0aW9ucycsXG4gICAgcHVycG9zZTogJ1RleHRib29rIGNoYXB0ZXIgZXhwbGFpbmluZyBob3cgMTc5MHMgdGFyaWZmIGRlYWxzIGFmZmVjdGVkIGNvYXN0YWwgd2FnZXMnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJIaXN0b3JpYW5zIG5vdyBvYnNlcnZlIHRoYXQgdGhlIDE3OTEgT2FraGF2ZW4gVHJlYXR5IGJvb3N0ZWQgaW1wb3J0IHZvbHVtZSwgeWV0IHNwYXJrZWQgcHJvdGVzdHMgYW1vbmcgbG9jYWwgc3RldmVkb3Jlcy5cIicsXG4gICAgYmxpbmRTcG90OlxuICAgICAgJ0NvbmRlbnNlcyBjb21wbGV4IGxvY2FsIGRlYmF0ZXMgaW50byBhIGJyaWVmIHN1bW1hcnkgZm9yIG1pZGRsZS1zY2hvb2wgcmVhZGVycy4nLFxuICAgIGxlbnNDdWU6ICdSRVRST1NQRUNUSVZFIEFOQUxZU0lTIFx1MjAxNCBXcml0dGVuIDIyNyB5ZWFycyBsYXRlciBieSBhIGhpc3Rvcmlhbi4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnV3JpdHRlbiBpbiAyMDE4IGJ5IGEgaGlzdG9yaWFuIGFuYWx5emluZyBwYXN0IHRyZWF0aWVzXHUyMDE0dGhpcyBpcyBTZWNvbmRhcnkgQW5hbHlzaXMuJyxcbiAgfSxcblxuICAvLyAtLS0gVG9waWM6IGxpZ2h0aG91c2VfbG9nIC0tLVxuICB7XG4gICAgaWQ6ICdhcnRfbGlnaHRob3VzZV9sb2dfcCcsXG4gICAgdGl0bGU6ICdDYXBlIE1hcnJvdyBLZWVwZXJcdTIwMTlzIFN0b3JtIERpYXJ5JyxcbiAgICBzaG9ydExhYmVsOiAnMTgxNCBLZWVwZXIgRGlhcnknLFxuICAgIHR5cGU6ICdwcmltYXJ5JyxcbiAgICBlcmFJZDogJ21hcml0aW1lJyxcbiAgICB0b3BpY0tleTogJ2xpZ2h0aG91c2VfbG9nJyxcbiAgICBzcHJpdGVLZXk6ICd3YXJ0aW1lX2RpYXJ5JyxcbiAgICBhdXRob3I6ICdUaG9tYXMgQnJpbmUsIEhlYWQgTGlnaHRob3VzZSBLZWVwZXInLFxuICAgIGRhdGU6ICdOb3ZlbWJlciAxOSwgMTgxNCcsXG4gICAgcHJveGltaXR5OiAnRXlld2l0bmVzcyBzdGF0aW9uZWQgaW4gdGhlIGxhbnRlcm4gdG93ZXIgZHVyaW5nIHRoZSBnYWxlJyxcbiAgICBwdXJwb3NlOiAnRGFpbHkgb3BlcmF0aW9uYWwgam91cm5hbCByZWNvcmRpbmcgbGFtcCBvaWwgdXNlIGFuZCBzaGlwIHNpZ2h0aW5ncycsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIldhdmVzIHN0cnVjayB0aGUgbG93ZXIgZ2FsbGVyeSBhdCBtaWRuaWdodDsgd2UgdHJpbW1lZCB0aGUgd2hhbGUtb2lsIHdpY2tzIHR3aWNlIHRvIGd1aWRlIHR3byBicmlnYW50aW5lcyBjbGVhciBvZiB0aGUgc2hvYWxzLlwiJyxcbiAgICBibGluZFNwb3Q6XG4gICAgICAnT25seSBjYXB0dXJlcyB3aGF0IHdhcyB2aXNpYmxlIGZyb20gb25lIGhlYWRsYW5kOyBjYW5ub3QgY29uZmlybSBvdXRjb21lcyBhdCBzZWEuJyxcbiAgICBsZW5zQ3VlOiAnRVlFV0lUTkVTUyBSRUNPUkQgXHUyMDE0IEhhbmR3cml0dGVuIG9uIHRoZSBuaWdodCBvZiB0aGUgMTgxNCBzdG9ybS4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnV3JpdHRlbiBmaXJzdGhhbmQgaW4gMTgxNCBieSB0aGUgbGlnaHRob3VzZSBrZWVwZXIgb24gZHV0eVx1MjAxNHRoaXMgaXMgYSBQcmltYXJ5IFdpdG5lc3Mgc291cmNlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FydF9saWdodGhvdXNlX2xvZ19zJyxcbiAgICB0aXRsZTogJ01pY3JvZmljaGU6IE5vcnRoZXJuIEdhbGUgUm91dGVzJyxcbiAgICBzaG9ydExhYmVsOiAnMjAwOSBTdG9ybSBTdHVkeScsXG4gICAgdHlwZTogJ3NlY29uZGFyeScsXG4gICAgZXJhSWQ6ICdtYXJpdGltZScsXG4gICAgdG9waWNLZXk6ICdsaWdodGhvdXNlX2xvZycsXG4gICAgc3ByaXRlS2V5OiAnbWljcm9maWNoZV9jYXJkJyxcbiAgICBhdXRob3I6ICdDb2FzdGFsIEFyY2hpdmUgRG9jdW1lbnRhcnkgVW5pdCcsXG4gICAgZGF0ZTogJ1JlY29yZGVkIDIwMDkgKDE5NSB5ZWFycyBsYXRlciknLFxuICAgIHByb3hpbWl0eTogJ01vZGVybiBkb2N1bWVudGFyeSB0cmFuc2NyaXB0IGNvbXBhcmluZyAxODAwcyBzaGlwd3JlY2tzJyxcbiAgICBwdXJwb3NlOiAnRWR1Y2F0ZSBtdXNldW0gdmlzaXRvcnMgb24gaG93IGVhcmx5IGxpZ2h0aG91c2VzIGN1dCB3aW50ZXIgbG9zc2VzJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiQnkgY3Jvc3MtcmVmZXJlbmNpbmcgMTgxNCBoYXJib3IgbG9ncyB3aXRoIGluc3VyZXIgY2xhaW1zLCByZXNlYXJjaGVycyBlc3RpbWF0ZSBDYXBlIE1hcnJvd1x1MjAxOXMgYmVhbSBzYXZlZCBzaXggaHVsbHMgdGhhdCBzZWFzb24uXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdSZWxpZXMgb24gc3Vydml2aW5nIGluc3VyYW5jZSBjbGFpbXMsIHdoaWNoIG1heSB1bmRlcmNvdW50IHNtYWxsZXIgZmlzaGluZyBib2F0cy4nLFxuICAgIGxlbnNDdWU6ICdSRVRST1NQRUNUSVZFIEFOQUxZU0lTIFx1MjAxNCBEb2N1bWVudGFyeSBjb21waWxlZCAxOTUgeWVhcnMgbGF0ZXIuJyxcbiAgICBzb3J0UmVhc29uOlxuICAgICAgJ1Byb2R1Y2VkIGluIDIwMDkgZnJvbSBtdWx0aXBsZSBoaXN0b3JpY2FsIHJlY29yZHNcdTIwMTR0aGlzIGlzIFNlY29uZGFyeSBBbmFseXNpcy4nLFxuICB9LFxuXG4gIC8vIC0tLSBUb3BpYzogc3BpY2VfbGVkZ2VyIC0tLVxuICB7XG4gICAgaWQ6ICdhcnRfc3BpY2VfbGVkZ2VyX3AnLFxuICAgIHRpdGxlOiAnTGV0dGVyIGZyb20gU2FsdHdpbmQgV2hhcmYnLFxuICAgIHNob3J0TGFiZWw6ICcxNzg0IFdoYXJmIExldHRlcicsXG4gICAgdHlwZTogJ3ByaW1hcnknLFxuICAgIGVyYUlkOiAnbWFyaXRpbWUnLFxuICAgIHRvcGljS2V5OiAnc3BpY2VfbGVkZ2VyJyxcbiAgICBzcHJpdGVLZXk6ICdsZXR0ZXJfZW52ZWxvcGUnLFxuICAgIGF1dGhvcjogJ05hZGlhIEFsdmFyZXosIENhcmdvIENsZXJrJyxcbiAgICBkYXRlOiAnQXByaWwgNCwgMTc4NCcsXG4gICAgcHJveGltaXR5OiAnRmlyc3RoYW5kIGNsZXJrIGluc3BlY3RpbmcgY3JhdGVzIHVubG9hZGVkIG9uIHRoZSBwaWVyJyxcbiAgICBwdXJwb3NlOiAnUHJpdmF0ZSBsZXR0ZXIgYWR2aXNpbmcgaGVyIGNvdXNpbiBvbiB3aGljaCBnb29kcyBzZWxsIGZhc3Rlc3QnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJDYXNrcyBvZiBzYWx0IGNvZCBhbmQgYm9sdHMgb2YgaW5kaWdvIGxpbmVuIHNvbGQgYmVmb3JlIG5vb247IHdhcmVob3VzZSBzcGFjZSBuZWFyIHRoZSBiZWxsIHRvd2VyIGhhcyBkb3VibGVkIGluIHJlbnQuXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdPZmZlcnMgb25lIGNsZXJrXHUyMDE5cyBwZXJzb25hbCBpbXByZXNzaW9uIG9mIGEgc2luZ2xlIGJ1c3kgd2VlayBhdCB0aGUgd2hhcmYuJyxcbiAgICBsZW5zQ3VlOiAnRVlFV0lUTkVTUyBSRUNPUkQgXHUyMDE0IFNlbnQgZGlyZWN0bHkgZnJvbSB0aGUgd2hhcmYgaW4gMTc4NC4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnQSBwZXJzb25hbCBsZXR0ZXIgd3JpdHRlbiBieSBhbiBleWV3aXRuZXNzIGluIDE3ODRcdTIwMTR0aGlzIGlzIGEgUHJpbWFyeSBXaXRuZXNzIHNvdXJjZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcnRfc3BpY2VfbGVkZ2VyX3MnLFxuICAgIHRpdGxlOiAnQ2hhcHRlciA0OiBDb2xvbmlhbCBDb2FzdGFsIEJvb21zJyxcbiAgICBzaG9ydExhYmVsOiAnMjAyMSBIaXN0b3J5IENoLiA0JyxcbiAgICB0eXBlOiAnc2Vjb25kYXJ5JyxcbiAgICBlcmFJZDogJ21hcml0aW1lJyxcbiAgICB0b3BpY0tleTogJ3NwaWNlX2xlZGdlcicsXG4gICAgc3ByaXRlS2V5OiAndGV4dGJvb2tfY2hhcHRlcicsXG4gICAgYXV0aG9yOiAnUHJvZi4gT3dlbiBUYWthaGFzaGksIEhpc3RvcmlhbicsXG4gICAgZGF0ZTogJ1B1Ymxpc2hlZCAyMDIxICgyMzcgeWVhcnMgbGF0ZXIpJyxcbiAgICBwcm94aW1pdHk6ICdNb2Rlcm4gc2Nob2xhciBzeW50aGVzaXppbmcgMTh0aC1jZW50dXJ5IGN1c3RvbXMgdGFsbGllcycsXG4gICAgcHVycG9zZTogJ0V4cGxhaW4gYnJvYWQgcmVnaW9uYWwgdHJhZGUgc2hpZnRzIGZvciBjbGFzc3Jvb20gc3R1ZHknLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJTYWx0d2luZCBXaGFyZiBncmV3IHJhcGlkbHkgaW4gdGhlIDE3ODBzIGFzIHNhbHRlZCBmaXNoLCBpbmRpZ28sIGFuZCB0aW1iZXIgbGlua2VkIHJ1cmFsIHdvcmtzaG9wcyB0byBvdmVyc2VhcyBwb3J0cy5cIicsXG4gICAgYmxpbmRTcG90OlxuICAgICAgJ0ZvY3VzZXMgb24gbWFqb3IgZXhwb3J0IGNvbW1vZGl0aWVzIGFuZCBvdmVybG9va3Mgc21hbGwgbG9jYWwgYmFydGVyIG1hcmtldHMuJyxcbiAgICBsZW5zQ3VlOiAnUkVUUk9TUEVDVElWRSBBTkFMWVNJUyBcdTIwMTQgVGV4dGJvb2sgY2hhcHRlciB3cml0dGVuIDIzNyB5ZWFycyBsYXRlci4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnUHVibGlzaGVkIGluIDIwMjEgdG8gc3VtbWFyaXplIDE3ODBzIHRyYWRlXHUyMDE0dGhpcyBpcyBTZWNvbmRhcnkgQW5hbHlzaXMuJyxcbiAgfSxcblxuICAvLyAtLS0gVG9waWM6IG1pbGxfYXBwcmVudGljZSAtLS1cbiAge1xuICAgIGlkOiAnYXJ0X21pbGxfYXBwcmVudGljZV9wJyxcbiAgICB0aXRsZTogJ1dlYXZlclx1MjAxOXMgTGV0dGVyIEhvbWUnLFxuICAgIHNob3J0TGFiZWw6ICcxODgyIE1pbGwgTGV0dGVyJyxcbiAgICB0eXBlOiAncHJpbWFyeScsXG4gICAgZXJhSWQ6ICdpbmR1c3RyaWFsJyxcbiAgICB0b3BpY0tleTogJ21pbGxfYXBwcmVudGljZScsXG4gICAgc3ByaXRlS2V5OiAnbGV0dGVyX2VudmVsb3BlJyxcbiAgICBhdXRob3I6ICdDb3JhIFZhbmNlLCBUZXh0aWxlIE1pbGwgQXBwcmVudGljZScsXG4gICAgZGF0ZTogJ09jdG9iZXIgMTQsIDE4ODInLFxuICAgIHByb3hpbWl0eTogJ0V5ZXdpdG5lc3Mgd29ya2luZyAxMi1ob3VyIHNoaWZ0cyBiZXNpZGUgc3RlYW0gbG9vbXMnLFxuICAgIHB1cnBvc2U6ICdXYXJuIGhlciB5b3VuZ2VyIHNpc3RlciBhYm91dCBmYWN0b3J5IG5vaXNlIGFuZCBzdHJpY3QgYmVsbHMnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJUaGUgYnJhc3MgYmVsbCByaW5ncyBiZWZvcmUgZGF3biwgYW5kIHRoZSBjbGF0dGVyIG9mIGZvcnR5IHN0ZWFtIGxvb21zIGZpbGxzIG91ciBlYXJzIHVudGlsIGxhbnRlcm4tbGlnaHQuXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdSZWZsZWN0cyBvbmUgeW91bmcgd29ya2VyXHUyMDE5cyBoYXJzaCBleHBlcmllbmNlOyBtYXkgbm90IGRlc2NyaWJlIGV2ZXJ5IG1pbGwgdG93bi4nLFxuICAgIGxlbnNDdWU6ICdFWUVXSVRORVNTIFJFQ09SRCBcdTIwMTQgSGFuZHdyaXR0ZW4gYnkgYSBtaWxsIHdvcmtlciBpbiAxODgyLicsXG4gICAgc29ydFJlYXNvbjpcbiAgICAgICdXcml0dGVuIGZpcnN0aGFuZCBpbiAxODgyIGJ5IGFuIGFwcHJlbnRpY2UgaW4gdGhlIG1pbGxcdTIwMTR0aGlzIGlzIGEgUHJpbWFyeSBXaXRuZXNzIHNvdXJjZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcnRfbWlsbF9hcHByZW50aWNlX3MnLFxuICAgIHRpdGxlOiAnU3RlYW0gJiBTaHV0dGxlczogTGFib3IgSGlzdG9yeScsXG4gICAgc2hvcnRMYWJlbDogJzIwMTkgTGFib3IgQ2guJyxcbiAgICB0eXBlOiAnc2Vjb25kYXJ5JyxcbiAgICBlcmFJZDogJ2luZHVzdHJpYWwnLFxuICAgIHRvcGljS2V5OiAnbWlsbF9hcHByZW50aWNlJyxcbiAgICBzcHJpdGVLZXk6ICd0ZXh0Ym9va19jaGFwdGVyJyxcbiAgICBhdXRob3I6ICdEci4gU2FtdWVsIE9zZWksIEVjb25vbWljIEhpc3RvcmlhbicsXG4gICAgZGF0ZTogJ1B1Ymxpc2hlZCAyMDE5ICgxMzcgeWVhcnMgbGF0ZXIpJyxcbiAgICBwcm94aW1pdHk6ICdMYXRlciBoaXN0b3JpYW4gY29tcGFyaW5nIGNlbnN1cyB0YWJsZXMgYW5kIHdvcmtlciBsZXR0ZXJzJyxcbiAgICBwdXJwb3NlOiAnQW5hbHl6ZSBob3cgbWVjaGFuaXphdGlvbiBhbHRlcmVkIHlvdXRoIGxhYm9yIGluIHRoZSAxODgwcycsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIldoaWxlIHN0ZWFtIGxvb21zIHRyaXBsZWQgY2xvdGggb3V0cHV0IGJ5IDE4ODUsIGFyY2hpdmFsIGxldHRlcnMgcmV2ZWFsIGdydWVsaW5nIHNjaGVkdWxlcyB0aGF0IGV2ZW50dWFsbHkgc3B1cnJlZCBsYWJvciBsYXdzLlwiJyxcbiAgICBibGluZFNwb3Q6XG4gICAgICAnQnJvYWQgc3RhdGlzdGljYWwgdHJlbmRzIGNhbiBzbW9vdGggb3ZlciBpbmRpdmlkdWFsIHdvcmtlcnNcdTIwMTkgZGFpbHkgZW1vdGlvbnMuJyxcbiAgICBsZW5zQ3VlOiAnUkVUUk9TUEVDVElWRSBBTkFMWVNJUyBcdTIwMTQgUHVibGlzaGVkIDEzNyB5ZWFycyBhZnRlciB0aGUgZXZlbnQuJyxcbiAgICBzb3J0UmVhc29uOlxuICAgICAgJ1dyaXR0ZW4gaW4gMjAxOSBieSBhIGhpc3RvcmlhbiAxMzcgeWVhcnMgbGF0ZXJcdTIwMTR0aGlzIGlzIFNlY29uZGFyeSBBbmFseXNpcy4nLFxuICB9LFxuXG4gIC8vIC0tLSBUb3BpYzogcmFpbF9jaGFydGVyIC0tLVxuICB7XG4gICAgaWQ6ICdhcnRfcmFpbF9jaGFydGVyX3AnLFxuICAgIHRpdGxlOiAnSXJvbnJpZGdlIFJhaWwgUmlnaHQtb2YtV2F5IENoYXJ0ZXInLFxuICAgIHNob3J0TGFiZWw6ICcxODY5IFJhaWwgQ2hhcnRlcicsXG4gICAgdHlwZTogJ3ByaW1hcnknLFxuICAgIGVyYUlkOiAnaW5kdXN0cmlhbCcsXG4gICAgdG9waWNLZXk6ICdyYWlsX2NoYXJ0ZXInLFxuICAgIHNwcml0ZUtleTogJ3RyZWF0eV9zY3JvbGwnLFxuICAgIGF1dGhvcjogJ0lyb25yaWRnZSBDb3VudHkgQ29tbWlzc2lvbmVycycsXG4gICAgZGF0ZTogJ01hcmNoIDMsIDE4NjknLFxuICAgIHByb3hpbWl0eTogJ09yaWdpbmFsIGxlZ2FsIGdyYW50IGlzc3VlZCBiZWZvcmUgdHJhY2sgY29uc3RydWN0aW9uJyxcbiAgICBwdXJwb3NlOiAnQXV0aG9yaXplIGxhbmQgcGFyY2VscyBmb3IgYSBmcmVpZ2h0IGRlcG90IGFuZCBncmFpbiBzaWRpbmcnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJUaGUgVmFsbGV5IExpbmUgQ29tcGFueSBpcyBncmFudGVkIHNpeHR5IGZlZXQgb2YgZ3JhZGluZyBhY3Jvc3MgTWVhZG93IENyZWVrIGluIGV4Y2hhbmdlIGZvciBhIHB1YmxpYyBncmFpbiBwbGF0Zm9ybS5cIicsXG4gICAgYmxpbmRTcG90OlxuICAgICAgJ1dyaXR0ZW4gYnkgdG93biBib29zdGVycyB3aG8gZmF2b3JlZCByYWlsIGV4cGFuc2lvbiBvdmVyIGRpc3BsYWNlZCBwYXN0dXJlIG93bmVycy4nLFxuICAgIGxlbnNDdWU6ICdFWUVXSVRORVNTIFJFQ09SRCBcdTIwMTQgT3JpZ2luYWwgMTg2OSBtdW5pY2lwYWwgY2hhcnRlciBkb2N1bWVudC4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnQW4gb3JpZ2luYWwgbGVnYWwgY2hhcnRlciBzaWduZWQgaW4gMTg2OVx1MjAxNHRoaXMgaXMgYSBQcmltYXJ5IFdpdG5lc3Mgc291cmNlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FydF9yYWlsX2NoYXJ0ZXJfcycsXG4gICAgdGl0bGU6ICdNaWNyb2ZpY2hlOiBSYWlscyBBY3Jvc3MgdGhlIFZhbGxleScsXG4gICAgc2hvcnRMYWJlbDogJzIwMTQgUmFpbCBEb2MnLFxuICAgIHR5cGU6ICdzZWNvbmRhcnknLFxuICAgIGVyYUlkOiAnaW5kdXN0cmlhbCcsXG4gICAgdG9waWNLZXk6ICdyYWlsX2NoYXJ0ZXInLFxuICAgIHNwcml0ZUtleTogJ21pY3JvZmljaGVfY2FyZCcsXG4gICAgYXV0aG9yOiAnTWlkbGFuZCBIZXJpdGFnZSBGaWxtIFNlcmllcycsXG4gICAgZGF0ZTogJ0FpcmVkIDIwMTQgKDE0NSB5ZWFycyBsYXRlciknLFxuICAgIHByb3hpbWl0eTogJ01vZGVybiBkb2N1bWVudGFyeSBzY3JpcHQgaW50ZXJ2aWV3aW5nIHJhaWwgaGlzdG9yaWFucycsXG4gICAgcHVycG9zZTogJ1RyYWNlIGhvdyAxODY5IHJhaWwgY2hhcnRlcnMgc2hpZnRlZCBydXJhbCBmYXJtIG1hcmtldHMnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJUb3ducyBhbG9uZyB0aGUgMTg2OSBJcm9ucmlkZ2UgZGVwb3QgZG91YmxlZCB0aGVpciB3aGVhdCBzaGlwbWVudHMgd2l0aGluIGEgZGVjYWRlLCB3aGlsZSBvZmYtbGluZSB2aWxsYWdlcyBzaHJhbmsuXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdEcmFtYXRpemVzIGVjb25vbWljIHdpbm5lcnMgYW5kIGxvc2VycyBmb3IgdGVsZXZpc2lvbiBwYWNpbmcuJyxcbiAgICBsZW5zQ3VlOiAnUkVUUk9TUEVDVElWRSBBTkFMWVNJUyBcdTIwMTQgTW9kZXJuIGRvY3VtZW50YXJ5IGFpcmVkIDE0NSB5ZWFycyBsYXRlci4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnQSAyMDE0IGRvY3VtZW50YXJ5IHRyYW5zY3JpcHQgYW5hbHl6aW5nIDE4NjkgZXZlbnRzXHUyMDE0dGhpcyBpcyBTZWNvbmRhcnkgQW5hbHlzaXMuJyxcbiAgfSxcblxuICAvLyAtLS0gVG9waWM6IGZvdW5kcnlfZGlhcnkgLS0tXG4gIHtcbiAgICBpZDogJ2FydF9mb3VuZHJ5X2RpYXJ5X3AnLFxuICAgIHRpdGxlOiAnSXJvbndvcmtzIFNoaWZ0IE5vdGVib29rJyxcbiAgICBzaG9ydExhYmVsOiAnMTg5NyBTaGlmdCBEaWFyeScsXG4gICAgdHlwZTogJ3ByaW1hcnknLFxuICAgIGVyYUlkOiAnaW5kdXN0cmlhbCcsXG4gICAgdG9waWNLZXk6ICdmb3VuZHJ5X2RpYXJ5JyxcbiAgICBzcHJpdGVLZXk6ICd3YXJ0aW1lX2RpYXJ5JyxcbiAgICBhdXRob3I6ICdNYXJ0aW4gS293YWxza2ksIEZ1cm5hY2UgVGVuZGVyJyxcbiAgICBkYXRlOiAnQXVndXN0IDIyLCAxODk3JyxcbiAgICBwcm94aW1pdHk6ICdFeWV3aXRuZXNzIHdvcmtlciBsb2dnaW5nIGZsb29yIGhhemFyZHMgYWZ0ZXIgc2hpZnRzJyxcbiAgICBwdXJwb3NlOiAnUmVjb3JkIHNhZmV0eSBpbmNpZGVudHMgdG8gcHJlc2VudCB0byB0aGUgc2hvcCBjb21taXR0ZWUnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJObyBzcGFyayBzaGllbGRzIHdlcmUgaHVuZyBieSBMYWRsZSBUaHJlZSB0b2RheTsgdHdvIGFwcHJlbnRpY2VzIGJsaXN0ZXJlZCB0aGVpciBib290cyBiZWZvcmUgdGhlIGZvcmVtYW4gaGFsdGVkIHBvdXJpbmcuXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdDb21waWxlZCB0byBidWlsZCBhIGNhc2UgZm9yIHNhZmV0eSByZWZvcm1zLCBlbXBoYXNpemluZyB0aGUgd29yc3QgaW5jaWRlbnRzLicsXG4gICAgbGVuc0N1ZTogJ0VZRVdJVE5FU1MgUkVDT1JEIFx1MjAxNCBLZXB0IGRpcmVjdGx5IGJ5IGEgZm91bmRyeSB3b3JrZXIgaW4gMTg5Ny4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnQSBmaXJzdGhhbmQgd29ya3BsYWNlIG5vdGVib29rIHdyaXR0ZW4gaW4gMTg5N1x1MjAxNHRoaXMgaXMgYSBQcmltYXJ5IFdpdG5lc3Mgc291cmNlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FydF9mb3VuZHJ5X2RpYXJ5X3MnLFxuICAgIHRpdGxlOiAnRm9yZ2luZyBTYWZlciBTaG9wcyAoMTg4MFx1MjAxMzE5MTApJyxcbiAgICBzaG9ydExhYmVsOiAnMjAyMCBTYWZldHkgU3R1ZHknLFxuICAgIHR5cGU6ICdzZWNvbmRhcnknLFxuICAgIGVyYUlkOiAnaW5kdXN0cmlhbCcsXG4gICAgdG9waWNLZXk6ICdmb3VuZHJ5X2RpYXJ5JyxcbiAgICBzcHJpdGVLZXk6ICd0ZXh0Ym9va19jaGFwdGVyJyxcbiAgICBhdXRob3I6ICdEci4gUHJpeWEgTmFpciwgSW5kdXN0cmlhbCBIaXN0b3JpYW4nLFxuICAgIGRhdGU6ICdQdWJsaXNoZWQgMjAyMCAoMTIzIHllYXJzIGxhdGVyKScsXG4gICAgcHJveGltaXR5OiAnU2Nob2xhciByZXZpZXdpbmcgZmFjdG9yeSBpbnNwZWN0aW9uIHJlcG9ydHMgYW5kIGRpYXJpZXMnLFxuICAgIHB1cnBvc2U6ICdFeHBsYWluIGhvdyB3b3JrZXIgcGV0aXRpb25zIGxlZCB0byBlYXJseSBzYWZldHkgc3RhbmRhcmRzJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiTGF0ZS0xODkwcyBzaG9wIGpvdXJuYWxzIGxpa2UgS293YWxza2lcdTIwMTlzIGdhdmUgc3RhdGUgaW5zcGVjdG9ycyBjb25jcmV0ZSBldmlkZW5jZSB0byByZXF1aXJlIHByb3RlY3RpdmUgbGFkbGUgZ3VhcmRzLlwiJyxcbiAgICBibGluZFNwb3Q6XG4gICAgICAnRm9jdXNlcyBvbiBsZWdpc2xhdGl2ZSBvdXRjb21lcyByYXRoZXIgdGhhbiBldmVyeWRheSBjYW1hcmFkZXJpZSBhbW9uZyBjcmV3cy4nLFxuICAgIGxlbnNDdWU6ICdSRVRST1NQRUNUSVZFIEFOQUxZU0lTIFx1MjAxNCBTY2hvbGFybHkgYm9vayBwdWJsaXNoZWQgMTIzIHllYXJzIGxhdGVyLicsXG4gICAgc29ydFJlYXNvbjpcbiAgICAgICdBIDIwMjAgc2Nob2xhcmx5IHN0dWR5IGludGVycHJldGluZyAxODk3IGRpYXJpZXNcdTIwMTR0aGlzIGlzIFNlY29uZGFyeSBBbmFseXNpcy4nLFxuICB9LFxuXG4gIC8vIC0tLSBUb3BpYzogaG9tZWZyb250X2RpYXJ5IC0tLVxuICB7XG4gICAgaWQ6ICdhcnRfaG9tZWZyb250X2RpYXJ5X3AnLFxuICAgIHRpdGxlOiAnUmF0aW9uIEtpdGNoZW4gRmllbGQgRGlhcnknLFxuICAgIHNob3J0TGFiZWw6ICcxOTQzIEtpdGNoZW4gRGlhcnknLFxuICAgIHR5cGU6ICdwcmltYXJ5JyxcbiAgICBlcmFJZDogJ2NpdmljJyxcbiAgICB0b3BpY0tleTogJ2hvbWVmcm9udF9kaWFyeScsXG4gICAgc3ByaXRlS2V5OiAnd2FydGltZV9kaWFyeScsXG4gICAgYXV0aG9yOiAnRXZlbHluIENobywgTmVpZ2hib3Job29kIEJsb2NrIFdhcmRlbicsXG4gICAgZGF0ZTogJ0ZlYnJ1YXJ5IDksIDE5NDMnLFxuICAgIHByb3hpbWl0eTogJ0V5ZXdpdG5lc3MgcmVzaWRlbnQgbWFuYWdpbmcgcmF0aW9uIGJvb2tzIGR1cmluZyB3YXJ0aW1lJyxcbiAgICBwdXJwb3NlOiAnUGVyc29uYWwgd2FydGltZSBqb3VybmFsIG5vdGluZyByZWNpcGVzIGFuZCBuZWlnaGJvcmhvb2QgbW9yYWxlJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiVHJhZGVkIHR3byBzdWdhciBzdGFtcHMgd2l0aCBNcnMuIEhhbHZvcnNlbiBmb3IgZXh0cmEgY2FubmluZyBsaWRzOyBvdXIgc3RyZWV0IHBsYW50ZWQgc2l4IG5ldyBnYXJkZW4gcGxvdHMgYmVoaW5kIHRoZSBzY2hvb2wuXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdEZXNjcmliZXMgb25lIHRpZ2h0LWtuaXQgY2l0eSBibG9jazsgcnVyYWwgaG91c2Vob2xkcyBmYWNlZCBkaWZmZXJlbnQgc2hvcnRhZ2VzLicsXG4gICAgbGVuc0N1ZTogJ0VZRVdJVE5FU1MgUkVDT1JEIFx1MjAxNCBQZXJzb25hbCBkaWFyeSBrZXB0IGR1cmluZyAxOTQzIHJhdGlvbmluZy4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnQSB3YXJ0aW1lIGRpYXJ5IHdyaXR0ZW4gZmlyc3RoYW5kIGluIDE5NDNcdTIwMTR0aGlzIGlzIGEgUHJpbWFyeSBXaXRuZXNzIHNvdXJjZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcnRfaG9tZWZyb250X2RpYXJ5X3MnLFxuICAgIHRpdGxlOiAnTWljcm9maWNoZTogSG9tZWZyb250IFJhdGlvbmluZycsXG4gICAgc2hvcnRMYWJlbDogJzIwMTYgSG9tZWZyb250IERvYycsXG4gICAgdHlwZTogJ3NlY29uZGFyeScsXG4gICAgZXJhSWQ6ICdjaXZpYycsXG4gICAgdG9waWNLZXk6ICdob21lZnJvbnRfZGlhcnknLFxuICAgIHNwcml0ZUtleTogJ21pY3JvZmljaGVfY2FyZCcsXG4gICAgYXV0aG9yOiAnQ2l2aWMgSGlzdG9yeSBCcm9hZGNhc3QgQXJjaGl2ZScsXG4gICAgZGF0ZTogJ1Byb2R1Y2VkIDIwMTYgKDczIHllYXJzIGxhdGVyKScsXG4gICAgcHJveGltaXR5OiAnTW9kZXJuIGRvY3VtZW50YXJ5IHRyYW5zY3JpcHQgc3ludGhlc2l6aW5nIHdhcnRpbWUgYXJjaGl2ZXMnLFxuICAgIHB1cnBvc2U6ICdTaG93IHN0dWRlbnRzIGhvdyBuYXRpb25hbCByYXRpb24gcXVvdGFzIHdvcmtlZCBpbiBldmVyeWRheSBob21lcycsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIkhpc3RvcmlhbnMgaGlnaGxpZ2h0IGhvdyAxOTQzIHJhdGlvbiBzdGFtcHMgYW5kIG5laWdoYm9yaG9vZCB2aWN0b3J5IGdhcmRlbnMgdHVybmVkIGhvdXNlaG9sZCBjb29raW5nIGludG8gYSBjaXZpYyBlZmZvcnQuXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdFbXBoYXNpemVzIHBhdHJpb3RpYyBjb29wZXJhdGlvbiBhbmQgbWVudGlvbnMgYmxhY2stbWFya2V0IGZydXN0cmF0aW9uIG9ubHkgYnJpZWZseS4nLFxuICAgIGxlbnNDdWU6ICdSRVRST1NQRUNUSVZFIEFOQUxZU0lTIFx1MjAxNCBEb2N1bWVudGFyeSBwcm9kdWNlZCA3MyB5ZWFycyBsYXRlci4nLFxuICAgIHNvcnRSZWFzb246XG4gICAgICAnQSAyMDE2IGRvY3VtZW50YXJ5IHN1bW1hcml6aW5nIDE5NDMgcmF0aW9uaW5nXHUyMDE0dGhpcyBpcyBTZWNvbmRhcnkgQW5hbHlzaXMuJyxcbiAgfSxcblxuICAvLyAtLS0gVG9waWM6IHRyYW5zaXRfbGV0dGVyIC0tLVxuICB7XG4gICAgaWQ6ICdhcnRfdHJhbnNpdF9sZXR0ZXJfcCcsXG4gICAgdGl0bGU6ICdDZWRhcmxpbmUgQ2FycG9vbCBPcmdhbml6ZXIgTGV0dGVyJyxcbiAgICBzaG9ydExhYmVsOiAnMTk1NiBUcmFuc2l0IExldHRlcicsXG4gICAgdHlwZTogJ3ByaW1hcnknLFxuICAgIGVyYUlkOiAnY2l2aWMnLFxuICAgIHRvcGljS2V5OiAndHJhbnNpdF9sZXR0ZXInLFxuICAgIHNwcml0ZUtleTogJ2xldHRlcl9lbnZlbG9wZScsXG4gICAgYXV0aG9yOiAnTWFyY3VzIEJlbGwsIENvbW11bml0eSBEcml2ZXInLFxuICAgIGRhdGU6ICdNYXkgMTcsIDE5NTYnLFxuICAgIHByb3hpbWl0eTogJ0ZpcnN0aGFuZCBwYXJ0aWNpcGFudCBjb29yZGluYXRpbmcgdm9sdW50ZWVyIHJpZGVzJyxcbiAgICBwdXJwb3NlOiAnU2hhcmUgcGlja3VwIGNvcm5lcnMgYW5kIHNjaGVkdWxlcyB3aXRoIGZlbGxvdyBjb21tdXRlcnMnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnXCJNZWV0IGJ5IHRoZSBFbG0gU3RyZWV0IGJha2VyeSBhdCA2OjQwIHNoYXJwOyB0d2VsdmUgdm9sdW50ZWVyIHN0YXRpb24gd2Fnb25zIGFyZSBjb3ZlcmluZyB0aGUgbW9ybmluZyBtaWxsIHJ1bi5cIicsXG4gICAgYmxpbmRTcG90OlxuICAgICAgJ0ZvY3VzZXMgb24gbG9naXN0aWNzIGFuZCBtb3JhbGU7IGRvZXMgbm90IGluY2x1ZGUgc3RhdGVtZW50cyBmcm9tIHRyYW5zaXQgb2ZmaWNpYWxzLicsXG4gICAgbGVuc0N1ZTogJ0VZRVdJVE5FU1MgUkVDT1JEIFx1MjAxNCBXcml0dGVuIGJ5IGEgcGFydGljaXBhbnQgZHVyaW5nIHRoZSAxOTU2IGJveWNvdHQuJyxcbiAgICBzb3J0UmVhc29uOlxuICAgICAgJ0EgZmlyc3RoYW5kIG9yZ2FuaXplciBsZXR0ZXIgZnJvbSAxOTU2XHUyMDE0dGhpcyBpcyBhIFByaW1hcnkgV2l0bmVzcyBzb3VyY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYXJ0X3RyYW5zaXRfbGV0dGVyX3MnLFxuICAgIHRpdGxlOiAnQ2hhcHRlciA5OiBHcmFzc3Jvb3RzIENpdmljIEFjdGlvbicsXG4gICAgc2hvcnRMYWJlbDogJzIwMjIgQ2l2aWMgQ2guIDknLFxuICAgIHR5cGU6ICdzZWNvbmRhcnknLFxuICAgIGVyYUlkOiAnY2l2aWMnLFxuICAgIHRvcGljS2V5OiAndHJhbnNpdF9sZXR0ZXInLFxuICAgIHNwcml0ZUtleTogJ3RleHRib29rX2NoYXB0ZXInLFxuICAgIGF1dGhvcjogJ0RyLiBNaXJpYW0gRGVsZ2FkbywgQ2l2aWMgSGlzdG9yaWFuJyxcbiAgICBkYXRlOiAnUHVibGlzaGVkIDIwMjIgKDY2IHllYXJzIGxhdGVyKScsXG4gICAgcHJveGltaXR5OiAnTW9kZXJuIHRleHRib29rIGF1dGhvciByZXZpZXdpbmcgaW50ZXJ2aWV3cyBhbmQgZmx5ZXJzJyxcbiAgICBwdXJwb3NlOiAnVGVhY2ggbWlkZGxlLXNjaG9vbGVycyBob3cgY29vcmRpbmF0ZWQgY2FycG9vbHMgc3VzdGFpbmVkIGJveWNvdHRzJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1wiVGhlIDE5NTYgQ2VkYXJsaW5lIHRyYW5zaXQgYm95Y290dCBzdWNjZWVkZWQgbGFyZ2VseSBiZWNhdXNlIHZvbHVudGVlciBkaXNwYXRjaCBuZXR3b3JrcyBrZXB0IGNvbW11dGVycyBtb3ZpbmcgZm9yIGVsZXZlbiB3ZWVrcy5cIicsXG4gICAgYmxpbmRTcG90OlxuICAgICAgJ1N1bW1hcml6ZXMgZWxldmVuIHdlZWtzIG9mIGVmZm9ydCBpbiB0d28gcGFnZXMsIGxlYXZpbmcgb3V0IGluZGl2aWR1YWwgc2V0YmFja3MuJyxcbiAgICBsZW5zQ3VlOiAnUkVUUk9TUEVDVElWRSBBTkFMWVNJUyBcdTIwMTQgVGV4dGJvb2sgY2hhcHRlciBwdWJsaXNoZWQgNjYgeWVhcnMgbGF0ZXIuJyxcbiAgICBzb3J0UmVhc29uOlxuICAgICAgJ0EgMjAyMiB0ZXh0Ym9vayBjaGFwdGVyIHN1bW1hcml6aW5nIHRoZSAxOTU2IGJveWNvdHRcdTIwMTR0aGlzIGlzIFNlY29uZGFyeSBBbmFseXNpcy4nLFxuICB9LFxuXG4gIC8vIC0tLSBUb3BpYzogYXJtaXN0aWNlX2FjY29yZCAtLS1cbiAge1xuICAgIGlkOiAnYXJ0X2FybWlzdGljZV9hY2NvcmRfcCcsXG4gICAgdGl0bGU6ICdSaXZlcmJlbmQgUmVjb25zdHJ1Y3Rpb24gQWNjb3JkJyxcbiAgICBzaG9ydExhYmVsOiAnMTkxOSBSZWxpZWYgQWNjb3JkJyxcbiAgICB0eXBlOiAncHJpbWFyeScsXG4gICAgZXJhSWQ6ICdjaXZpYycsXG4gICAgdG9waWNLZXk6ICdhcm1pc3RpY2VfYWNjb3JkJyxcbiAgICBzcHJpdGVLZXk6ICd0cmVhdHlfc2Nyb2xsJyxcbiAgICBhdXRob3I6ICdKb2ludCBNdW5pY2lwYWwgUmVsaWVmIERlbGVnYXRlcycsXG4gICAgZGF0ZTogJ09jdG9iZXIgMjgsIDE5MTknLFxuICAgIHByb3hpbWl0eTogJ09mZmljaWFsIHNpZ25lZCBkb2N1bWVudCBkcmFmdGVkIGF0IHRoZSBwb3N0d2FyIGNvdW5jaWwnLFxuICAgIHB1cnBvc2U6ICdFc3RhYmxpc2ggYnJpZGdlIHJlcGFpciBmdW5kcyBhbmQgZ3JhaW4gcmVsaWVmIGFjcm9zcyB0aHJlZSBjb3VudGllcycsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIkRlbGVnYXRlcyBwbGVkZ2Ugam9pbnQgdGltYmVyIGFuZCByYWlsIHNoaXBtZW50cyB0byByZWJ1aWxkIHRoZSBSaXZlcmJlbmQgY3Jvc3NpbmcgYmVmb3JlIHRoZSBzcHJpbmcgdGhhdy5cIicsXG4gICAgYmxpbmRTcG90OlxuICAgICAgJ1N0YXRlcyBmb3JtYWwgcHJvbWlzZXMgb24gcGFwZXIsIG5vdCB3aGV0aGVyIGV2ZXJ5IHNoaXBtZW50IGFycml2ZWQgb24gdGltZS4nLFxuICAgIGxlbnNDdWU6ICdFWUVXSVRORVNTIFJFQ09SRCBcdTIwMTQgT3JpZ2luYWwgc2lnbmVkIDE5MTkgcmVjb25zdHJ1Y3Rpb24gYWNjb3JkLicsXG4gICAgc29ydFJlYXNvbjpcbiAgICAgICdUaGUgb3JpZ2luYWwgMTkxOSBhY2NvcmQgc2lnbmVkIGJ5IGRlbGVnYXRlc1x1MjAxNHRoaXMgaXMgYSBQcmltYXJ5IFdpdG5lc3Mgc291cmNlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FydF9hcm1pc3RpY2VfYWNjb3JkX3MnLFxuICAgIHRpdGxlOiAnTWljcm9maWNoZTogUmVidWlsZGluZyBBZnRlciAxOTE5JyxcbiAgICBzaG9ydExhYmVsOiAnMjAxNSBBY2NvcmQgUmV2aWV3JyxcbiAgICB0eXBlOiAnc2Vjb25kYXJ5JyxcbiAgICBlcmFJZDogJ2NpdmljJyxcbiAgICB0b3BpY0tleTogJ2FybWlzdGljZV9hY2NvcmQnLFxuICAgIHNwcml0ZUtleTogJ21pY3JvZmljaGVfY2FyZCcsXG4gICAgYXV0aG9yOiAnSW5zdGl0dXRlIGZvciBEaXBsb21hdGljIFN0dWRpZXMnLFxuICAgIGRhdGU6ICdQdWJsaXNoZWQgMjAxNSAoOTYgeWVhcnMgbGF0ZXIpJyxcbiAgICBwcm94aW1pdHk6ICdNb2Rlcm4gc2Nob2xhcnMgZXZhbHVhdGluZyBwb3N0d2FyIGJ1ZGdldCBsZWRnZXJzJyxcbiAgICBwdXJwb3NlOiAnQXNzZXNzIGhvdyBlZmZlY3RpdmVseSB0aGUgMTkxOSBhY2NvcmQgZGVsaXZlcmVkIHByb21pc2VkIGFpZCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIkF1ZGl0IHJlY29yZHMgcmV2aWV3ZWQgZGVjYWRlcyBsYXRlciBzaG93IGJyaWRnZSByZXBhaXJzIGZpbmlzaGVkIGFoZWFkIG9mIHNjaGVkdWxlLCB0aG91Z2ggZ3JhaW4gZGVsaXZlcmllcyBsYWdnZWQgaW4gbW91bnRhaW4gcGFyaXNoZXMuXCInLFxuICAgIGJsaW5kU3BvdDpcbiAgICAgICdFdmFsdWF0ZXMgc3VjY2VzcyBtYWlubHkgdGhyb3VnaCBidWRnZXQgZmlndXJlcyByYXRoZXIgdGhhbiByZXNpZGVudHNcdTIwMTkgc3Rvcmllcy4nLFxuICAgIGxlbnNDdWU6ICdSRVRST1NQRUNUSVZFIEFOQUxZU0lTIFx1MjAxNCBTY2hvbGFybHkgcmV2aWV3IHdyaXR0ZW4gOTYgeWVhcnMgbGF0ZXIuJyxcbiAgICBzb3J0UmVhc29uOlxuICAgICAgJ0EgMjAxNSBzY2hvbGFybHkgcmV2aWV3IGV2YWx1YXRpbmcgdGhlIDE5MTkgYWNjb3JkXHUyMDE0dGhpcyBpcyBTZWNvbmRhcnkgQW5hbHlzaXMuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRBcnRpZmFjdEJ5SWQoaWQ6IHN0cmluZyk6IEFydGlmYWN0RGVmIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIEFSVElGQUNUUy5maW5kKChhKSA9PiBhLmlkID09PSBpZCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRFcmFCeUlkKGlkOiBFcmFJZCk6IEVyYURlZiB7XG4gIHJldHVybiBFUkFTLmZpbmQoKGUpID0+IGUuaWQgPT09IGlkKSA/PyBFUkFTWzBdO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFydGlmYWN0RGVmLFxuICBGZWVkYmFja1BheWxvYWQsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTb3VyY2VUeXBlLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBHYW1lRXZlbnRzIHtcbiAgJ3N0YXRlOmNoYW5nZWQnOiAoc25hcHNob3Q6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB2b2lkO1xuICAnYXJ0aWZhY3Q6c2VsZWN0ZWQnOiAoYXJ0aWZhY3Q6IEFydGlmYWN0RGVmIHwgbnVsbCkgPT4gdm9pZDtcbiAgJ2ZlZWRiYWNrJzogKHBheWxvYWQ6IEZlZWRiYWNrUGF5bG9hZCkgPT4gdm9pZDtcbiAgJ3VpOnN0YXJ0JzogKCkgPT4gdm9pZDtcbiAgJ3VpOnJlc3RhcnQnOiAoKSA9PiB2b2lkO1xuICAndWk6c29ydCc6IChiaW46IFNvdXJjZVR5cGUpID0+IHZvaWQ7XG4gICd1aTpzZWxlY3QtYmluLWl0ZW0nOiAoYmluOiBTb3VyY2VUeXBlLCBhcnRpZmFjdElkOiBzdHJpbmcpID0+IHZvaWQ7XG4gICd1aTpwYWlyLXN1Ym1pdCc6ICgpID0+IHZvaWQ7XG4gICd1aTp0b2dnbGUtbGVucyc6ICgpID0+IHZvaWQ7XG4gICd1aTp0b2dnbGUtc2VhbCc6ICgpID0+IHZvaWQ7XG4gICd1aTpjeWNsZS1zZWxlY3QnOiAoKSA9PiB2b2lkO1xuICAndWk6dG9nZ2xlLXBhdXNlJzogKCkgPT4gdm9pZDtcbiAgJ3VpOnRvZ2dsZS1tdXRlJzogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVCdXMgPSBuZXcgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KCk7XG4iLCAiaW1wb3J0IHsgYXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBnZXRBcnRpZmFjdEJ5SWQsIGdldEVyYUJ5SWQgfSBmcm9tICcuLi9kYXRhL2FyY2hpdmVzJztcbmltcG9ydCB7IGdhbWVCdXMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUgeyBBcnRpZmFjdERlZiwgRmVlZGJhY2tQYXlsb2FkLCBHYW1lU3RhdGVTbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIEFyY2hpdmFsVUkge1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBhdXNlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tUb2FzdDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gSFVEIGVsZW1lbnRzXG4gIHByaXZhdGUgdGltZXJFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXJhQmFkZ2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RyZWFrRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHBhdXNlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUJlc3RFbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gUmVzZWFyY2ggUXVlc3Rpb24gcGFuZWxcbiAgcHJpdmF0ZSBycVRleHRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcnFQcm9ncmVzc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzbG90UHJpbWFyeUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzbG90U2Vjb25kYXJ5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBhaXJCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIC8vIEluc3BlY3Rpb24gQ2FyZCBlbGVtZW50c1xuICBwcml2YXRlIGluc3BlY3RDYXJkRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BlY3RUaXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0QXV0aG9yRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BlY3REYXRlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGluc3BlY3RQcm94aW1pdHlFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5zcGVjdFB1cnBvc2VFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5zcGVjdEV4Y2VycHRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5zcGVjdEJsaW5kc3BvdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0TGVuc0N1ZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Tb3J0UHJpbWFyeTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU29ydFNlY29uZGFyeTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTGVuczogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU2VhbDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTmV4dEFydGlmYWN0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAvLyBTb3J0ZWQgQmluIFRyYXlzXG4gIHByaXZhdGUgcHJpbWFyeUxpc3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2Vjb25kYXJ5TGlzdEVsOiBIVE1MRWxlbWVudDtcblxuICAvLyBTdW1tYXJ5IGVsZW1lbnRzXG4gIHByaXZhdGUgc3VtbWFyeVJhbmtFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlCZXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlTb3J0ZWRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVBhaXJzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlBY2N1cmFjeUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5RXJhc0VsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxhc3RTbmFwc2hvdDogR2FtZVN0YXRlU25hcHNob3QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnYW1lcGFkUmFmOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwcmV2R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5tdXN0RWwoJ3RpdGxlLW92ZXJsYXknKTtcbiAgICB0aGlzLmh1ZFJvb3QgPSB0aGlzLm11c3RFbCgnaHVkLXJvb3QnKTtcbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5ID0gdGhpcy5tdXN0RWwoJ3N1bW1hcnktb3ZlcmxheScpO1xuICAgIHRoaXMucGF1c2VPdmVybGF5ID0gdGhpcy5tdXN0RWwoJ3BhdXNlLW92ZXJsYXknKTtcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QgPSB0aGlzLm11c3RFbCgnZmVlZGJhY2stdG9hc3QnKTtcblxuICAgIHRoaXMudGltZXJFbCA9IHRoaXMubXVzdEVsKCdodWQtdGltZXInKTtcbiAgICB0aGlzLmVyYUJhZGdlRWwgPSB0aGlzLm11c3RFbCgnaHVkLWVyYScpO1xuICAgIHRoaXMuc2NvcmVFbCA9IHRoaXMubXVzdEVsKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLnN0cmVha0VsID0gdGhpcy5tdXN0RWwoJ2h1ZC1zdHJlYWsnKTtcbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLm11c3RFbCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnBhdXNlQnRuID0gdGhpcy5tdXN0RWwoJ2J0bi1wYXVzZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudGl0bGVCZXN0RWwgPSB0aGlzLm11c3RFbCgndGl0bGUtYmVzdC1zY29yZScpO1xuXG4gICAgdGhpcy5ycVRleHRFbCA9IHRoaXMubXVzdEVsKCdycS1xdWVzdGlvbicpO1xuICAgIHRoaXMucnFQcm9ncmVzc0VsID0gdGhpcy5tdXN0RWwoJ3JxLXByb2dyZXNzJyk7XG4gICAgdGhpcy5zbG90UHJpbWFyeUVsID0gdGhpcy5tdXN0RWwoJ3Nsb3QtcHJpbWFyeScpO1xuICAgIHRoaXMuc2xvdFNlY29uZGFyeUVsID0gdGhpcy5tdXN0RWwoJ3Nsb3Qtc2Vjb25kYXJ5Jyk7XG4gICAgdGhpcy5wYWlyQnRuID0gdGhpcy5tdXN0RWwoJ2J0bi1wYWlyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmluc3BlY3RDYXJkRWwgPSB0aGlzLm11c3RFbCgnaW5zcGVjdGlvbi1jYXJkJyk7XG4gICAgdGhpcy5pbnNwZWN0VGl0bGVFbCA9IHRoaXMubXVzdEVsKCdpbnNwZWN0LXRpdGxlJyk7XG4gICAgdGhpcy5pbnNwZWN0QXV0aG9yRWwgPSB0aGlzLm11c3RFbCgnaW5zcGVjdC1hdXRob3InKTtcbiAgICB0aGlzLmluc3BlY3REYXRlRWwgPSB0aGlzLm11c3RFbCgnaW5zcGVjdC1kYXRlJyk7XG4gICAgdGhpcy5pbnNwZWN0UHJveGltaXR5RWwgPSB0aGlzLm11c3RFbCgnaW5zcGVjdC1wcm94aW1pdHknKTtcbiAgICB0aGlzLmluc3BlY3RQdXJwb3NlRWwgPSB0aGlzLm11c3RFbCgnaW5zcGVjdC1wdXJwb3NlJyk7XG4gICAgdGhpcy5pbnNwZWN0RXhjZXJwdEVsID0gdGhpcy5tdXN0RWwoJ2luc3BlY3QtZXhjZXJwdCcpO1xuICAgIHRoaXMuaW5zcGVjdEJsaW5kc3BvdEVsID0gdGhpcy5tdXN0RWwoJ2luc3BlY3QtYmxpbmRzcG90Jyk7XG4gICAgdGhpcy5pbnNwZWN0TGVuc0N1ZUVsID0gdGhpcy5tdXN0RWwoJ2luc3BlY3QtbGVucy1jdWUnKTtcbiAgICB0aGlzLmJ0blNvcnRQcmltYXJ5ID0gdGhpcy5tdXN0RWwoJ2J0bi1zb3J0LXByaW1hcnknKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blNvcnRTZWNvbmRhcnkgPSB0aGlzLm11c3RFbCgnYnRuLXNvcnQtc2Vjb25kYXJ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5MZW5zID0gdGhpcy5tdXN0RWwoJ2J0bi10b29sLWxlbnMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blNlYWwgPSB0aGlzLm11c3RFbCgnYnRuLXRvb2wtc2VhbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuTmV4dEFydGlmYWN0ID0gdGhpcy5tdXN0RWwoJ2J0bi1uZXh0LWFydGlmYWN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnByaW1hcnlMaXN0RWwgPSB0aGlzLm11c3RFbCgndHJheS1wcmltYXJ5LWxpc3QnKTtcbiAgICB0aGlzLnNlY29uZGFyeUxpc3RFbCA9IHRoaXMubXVzdEVsKCd0cmF5LXNlY29uZGFyeS1saXN0Jyk7XG5cbiAgICB0aGlzLnN1bW1hcnlSYW5rRWwgPSB0aGlzLm11c3RFbCgnc3VtbWFyeS1yYW5rJyk7XG4gICAgdGhpcy5zdW1tYXJ5U2NvcmVFbCA9IHRoaXMubXVzdEVsKCdzdW1tYXJ5LXNjb3JlJyk7XG4gICAgdGhpcy5zdW1tYXJ5QmVzdEVsID0gdGhpcy5tdXN0RWwoJ3N1bW1hcnktYmVzdCcpO1xuICAgIHRoaXMuc3VtbWFyeVNvcnRlZEVsID0gdGhpcy5tdXN0RWwoJ3N1bW1hcnktc29ydGVkJyk7XG4gICAgdGhpcy5zdW1tYXJ5UGFpcnNFbCA9IHRoaXMubXVzdEVsKCdzdW1tYXJ5LXBhaXJzJyk7XG4gICAgdGhpcy5zdW1tYXJ5QWNjdXJhY3lFbCA9IHRoaXMubXVzdEVsKCdzdW1tYXJ5LWFjY3VyYWN5Jyk7XG4gICAgdGhpcy5zdW1tYXJ5RXJhc0VsID0gdGhpcy5tdXN0RWwoJ3N1bW1hcnktZXJhcycpO1xuXG4gICAgdGhpcy5iaW5kRE9NKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVDb250cm9sQ29weUZvclBvaW50ZXIoKTtcbiAgICB0aGlzLnN0YXJ0R2FtZXBhZFBvbGxpbmcoKTtcbiAgfVxuXG4gIHByaXZhdGUgbXVzdEVsKGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIFVJIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDb250cm9sQ29weUZvclBvaW50ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgaGludEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWhpbnQnKTtcbiAgICBpZiAoaGludEVsICYmIGlzQ29hcnNlKSB7XG4gICAgICBoaW50RWwudGV4dENvbnRlbnQgPVxuICAgICAgICAnVGFwIGFuIGFydGlmYWN0IG9uIHRoZSBiZWx0IHRvIGluc3BlY3QgaXQsIHRhcCBvciBkcmFnIGl0IGludG8gUHJpbWFyeSB2cy4gU2Vjb25kYXJ5LCB0aGVuIHRhcCBvbmUgc291cmNlIGZyb20gZWFjaCB0cmF5IHRvIHBhaXIuJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRET00oKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhcnRCdG4gPSB0aGlzLm11c3RFbCgnYnRuLXN0YXJ0Jyk7XG4gICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3VpOnN0YXJ0Jyk7XG4gICAgfSk7XG5cbiAgICBjb25zdCByZXBsYXlCdG4gPSB0aGlzLm11c3RFbCgnYnRuLXJlcGxheScpO1xuICAgIHJlcGxheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGdhbWVCdXMuZW1pdCgndWk6cmVzdGFydCcpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgcmVzdW1lQnRuID0gdGhpcy5tdXN0RWwoJ2J0bi1yZXN1bWUnKTtcbiAgICByZXN1bWVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3VpOnRvZ2dsZS1wYXVzZScpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgcGF1c2VSZXN0YXJ0QnRuID0gdGhpcy5tdXN0RWwoJ2J0bi1wYXVzZS1yZXN0YXJ0Jyk7XG4gICAgcGF1c2VSZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpyZXN0YXJ0Jyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blNvcnRQcmltYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZ2FtZUJ1cy5lbWl0KCd1aTpzb3J0JywgJ3ByaW1hcnknKSk7XG4gICAgdGhpcy5idG5Tb3J0U2Vjb25kYXJ5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZ2FtZUJ1cy5lbWl0KCd1aTpzb3J0JywgJ3NlY29uZGFyeScpKTtcbiAgICB0aGlzLmJ0bkxlbnMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lQnVzLmVtaXQoJ3VpOnRvZ2dsZS1sZW5zJykpO1xuICAgIHRoaXMuYnRuU2VhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGdhbWVCdXMuZW1pdCgndWk6dG9nZ2xlLXNlYWwnKSk7XG4gICAgdGhpcy5idG5OZXh0QXJ0aWZhY3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lQnVzLmVtaXQoJ3VpOmN5Y2xlLXNlbGVjdCcpKTtcbiAgICB0aGlzLnBhaXJCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lQnVzLmVtaXQoJ3VpOnBhaXItc3VibWl0JykpO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnQXVkaW8nO1xuICAgICAgdGhpcy5tdXRlQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLW11dGVkJywgbXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wYXVzZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGdhbWVCdXMuZW1pdCgndWk6dG9nZ2xlLXBhdXNlJykpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmxhc3RTbmFwc2hvdCkgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMubGFzdFNuYXBzaG90LnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ3VpOnN0YXJ0Jyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmxhc3RTbmFwc2hvdC5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpyZXN0YXJ0Jyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmxhc3RTbmFwc2hvdC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnIHx8IGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdwJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgndWk6dG9nZ2xlLXBhdXNlJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmxhc3RTbmFwc2hvdC5wYXVzZWQpIHJldHVybjtcblxuICAgICAgY29uc3QgayA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG4gICAgICBpZiAoayA9PT0gJzEnIHx8IGsgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ3VpOnNvcnQnLCAncHJpbWFyeScpO1xuICAgICAgfSBlbHNlIGlmIChrID09PSAnMicgfHwgayA9PT0gJ2QnIHx8IGUua2V5ID09PSAnQXJyb3dSaWdodCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ3VpOnNvcnQnLCAnc2Vjb25kYXJ5Jyk7XG4gICAgICB9IGVsc2UgaWYgKGsgPT09ICdtJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgndWk6dG9nZ2xlLWxlbnMnKTtcbiAgICAgIH0gZWxzZSBpZiAoayA9PT0gJ2MnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTp0b2dnbGUtc2VhbCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ1RhYicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ3VpOmN5Y2xlLXNlbGVjdCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGlmICh0aGlzLmxhc3RTbmFwc2hvdC5zZWxlY3RlZFByaW1hcnlJZCAmJiB0aGlzLmxhc3RTbmFwc2hvdC5zZWxlY3RlZFNlY29uZGFyeUlkKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIGdhbWVCdXMuZW1pdCgndWk6cGFpci1zdWJtaXQnKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydEdhbWVwYWRQb2xsaW5nKCk6IHZvaWQge1xuICAgIGNvbnN0IHBvbGwgPSAoKSA9PiB7XG4gICAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzID8gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCkgOiBbXTtcbiAgICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgICBpZiAocGFkICYmIHRoaXMubGFzdFNuYXBzaG90KSB7XG4gICAgICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICAgIGNvbnN0IGp1c3RQcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBwcmVzc2VkKGlkeCkgJiYgIXRoaXMucHJldkdhbWVwYWRCdXR0b25zW2lkeF07XG5cbiAgICAgICAgaWYgKHRoaXMubGFzdFNuYXBzaG90LnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpzdGFydCcpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMubGFzdFNuYXBzaG90LnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpyZXN0YXJ0Jyk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5sYXN0U25hcHNob3Quc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMubGFzdFNuYXBzaG90LnBhdXNlZCkge1xuICAgICAgICAgIGlmIChqdXN0UHJlc3NlZCgxNCkgfHwganVzdFByZXNzZWQoNCkpIGdhbWVCdXMuZW1pdCgndWk6c29ydCcsICdwcmltYXJ5Jyk7IC8vIEQtcGFkIExlZnQgLyBMQlxuICAgICAgICAgIGlmIChqdXN0UHJlc3NlZCgxNSkgfHwganVzdFByZXNzZWQoNSkpIGdhbWVCdXMuZW1pdCgndWk6c29ydCcsICdzZWNvbmRhcnknKTsgLy8gRC1wYWQgUmlnaHQgLyBSQlxuICAgICAgICAgIGlmIChqdXN0UHJlc3NlZCgyKSkgZ2FtZUJ1cy5lbWl0KCd1aTp0b2dnbGUtbGVucycpOyAvLyBYXG4gICAgICAgICAgaWYgKGp1c3RQcmVzc2VkKDMpKSBnYW1lQnVzLmVtaXQoJ3VpOmN5Y2xlLXNlbGVjdCcpOyAvLyBZXG4gICAgICAgICAgaWYgKGp1c3RQcmVzc2VkKDApKSBnYW1lQnVzLmVtaXQoJ3VpOnBhaXItc3VibWl0Jyk7IC8vIEFcbiAgICAgICAgICBpZiAoanVzdFByZXNzZWQoOSkpIGdhbWVCdXMuZW1pdCgndWk6dG9nZ2xlLXBhdXNlJyk7IC8vIFN0YXJ0XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gYi5wcmVzc2VkKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ2FtZXBhZFJhZiA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsKTtcbiAgICB9O1xuICAgIHRoaXMuZ2FtZXBhZFJhZiA9IHJlcXVlc3RBbmltYXRpb25GcmFtZShwb2xsKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBnYW1lQnVzLm9uKCdzdGF0ZTpjaGFuZ2VkJywgKHNuYXApID0+IHRoaXMucmVuZGVyKHNuYXApKTtcbiAgICBnYW1lQnVzLm9uKCdmZWVkYmFjaycsIChwYXlsb2FkKSA9PiB0aGlzLnNob3dUb2FzdChwYXlsb2FkKSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcihzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMubGFzdFNuYXBzaG90ID0gc25hcDtcblxuICAgIC8vIFNjcmVlbiB2aXNpYmlsaXR5XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QudG9nZ2xlKCdpcy1oaWRkZW4nLCBzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdpcy1oaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5wYXVzZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtaGlkZGVuJywgIShzbmFwLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHNuYXAucGF1c2VkKSk7XG5cbiAgICAvLyBUaXRsZSBiZXN0IHNjb3JlXG4gICAgdGhpcy50aXRsZUJlc3RFbC50ZXh0Q29udGVudCA9XG4gICAgICBzbmFwLmJlc3RTY29yZSA+IDAgPyBgQmVzdCBTaGlmdCBTY29yZTogJHtzbmFwLmJlc3RTY29yZS50b0xvY2FsZVN0cmluZygpfWAgOiAnUmVhZHkgZm9yIFNoaWZ0IDAxJztcblxuICAgIC8vIFRvcCBIVURcbiAgICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihzbmFwLnRpbWVMZWZ0IC8gNjApO1xuICAgIGNvbnN0IHNlY3MgPSBNYXRoLmZsb29yKHNuYXAudGltZUxlZnQgJSA2MCk7XG4gICAgdGhpcy50aW1lckVsLnRleHRDb250ZW50ID0gYCR7U3RyaW5nKG1pbnMpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHNlY3MpLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICB0aGlzLnRpbWVyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtbG93Jywgc25hcC50aW1lTGVmdCA8PSAyMCk7XG5cbiAgICBjb25zdCBlcmEgPSBnZXRFcmFCeUlkKHNuYXAuY3VycmVudEVyYUlkKTtcbiAgICB0aGlzLmVyYUJhZGdlRWwudGV4dENvbnRlbnQgPSBgJHtlcmEubmFtZX1gO1xuICAgIHRoaXMuZXJhQmFkZ2VFbC5zdHlsZS5ib3JkZXJDb2xvciA9IGVyYS5iYWRnZUNvbG9yO1xuXG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gc25hcC5zY29yZS50b0xvY2FsZVN0cmluZygpO1xuICAgIGNvbnN0IG11bHQgPSBNYXRoLm1pbig0LCAxICsgTWF0aC5mbG9vcihzbmFwLnN0cmVhayAvIDMpKTtcbiAgICB0aGlzLnN0cmVha0VsLnRleHRDb250ZW50ID0gYFN0cmVhayAke3NuYXAuc3RyZWFrfSAoXHUwMEQ3JHttdWx0fSlgO1xuXG4gICAgLy8gUmVzZWFyY2ggUXVlc3Rpb24gUGFuZWxcbiAgICB0aGlzLnJxUHJvZ3Jlc3NFbC50ZXh0Q29udGVudCA9IGBRICR7TWF0aC5taW4oc25hcC5wYWlyaW5nc0NvbXBsZXRlZCArIDEsIHNuYXAudG90YWxRdWVzdGlvbnMpfS8ke3NuYXAudG90YWxRdWVzdGlvbnN9YDtcbiAgICBpZiAoc25hcC5hY3RpdmVRdWVzdGlvbikge1xuICAgICAgdGhpcy5ycVRleHRFbC50ZXh0Q29udGVudCA9IHNuYXAuYWN0aXZlUXVlc3Rpb24ucXVlc3Rpb247XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucnFUZXh0RWwudGV4dENvbnRlbnQgPSAnQWxsIGFyY2hpdmFsIGlucXVpcmllcyBhbnN3ZXJlZCEnO1xuICAgIH1cblxuICAgIGNvbnN0IHNlbFAgPSBzbmFwLnNlbGVjdGVkUHJpbWFyeUlkID8gZ2V0QXJ0aWZhY3RCeUlkKHNuYXAuc2VsZWN0ZWRQcmltYXJ5SWQpIDogbnVsbDtcbiAgICBjb25zdCBzZWxTID0gc25hcC5zZWxlY3RlZFNlY29uZGFyeUlkID8gZ2V0QXJ0aWZhY3RCeUlkKHNuYXAuc2VsZWN0ZWRTZWNvbmRhcnlJZCkgOiBudWxsO1xuXG4gICAgdGhpcy5zbG90UHJpbWFyeUVsLnRleHRDb250ZW50ID0gc2VsUCA/IHNlbFAuc2hvcnRMYWJlbCA6ICdQaWNrIFByaW1hcnknO1xuICAgIHRoaXMuc2xvdFByaW1hcnlFbC5jbGFzc0xpc3QudG9nZ2xlKCdpcy1maWxsZWQnLCBCb29sZWFuKHNlbFApKTtcblxuICAgIHRoaXMuc2xvdFNlY29uZGFyeUVsLnRleHRDb250ZW50ID0gc2VsUyA/IHNlbFMuc2hvcnRMYWJlbCA6ICdQaWNrIFNlY29uZGFyeSc7XG4gICAgdGhpcy5zbG90U2Vjb25kYXJ5RWwuY2xhc3NMaXN0LnRvZ2dsZSgnaXMtZmlsbGVkJywgQm9vbGVhbihzZWxTKSk7XG5cbiAgICBjb25zdCByZWFkeVRvUGFpciA9IEJvb2xlYW4oc2VsUCAmJiBzZWxTKTtcbiAgICB0aGlzLnBhaXJCdG4uZGlzYWJsZWQgPSAhcmVhZHlUb1BhaXI7XG4gICAgdGhpcy5wYWlyQnRuLmNsYXNzTGlzdC50b2dnbGUoJ2lzLXJlYWR5JywgcmVhZHlUb1BhaXIpO1xuXG4gICAgLy8gSW5zcGVjdGlvbiBDYXJkXG4gICAgY29uc3Qgc2VsZWN0ZWRBcnQ6IEFydGlmYWN0RGVmIHwgbnVsbCA9IHNuYXAuc2VsZWN0ZWRBcnRpZmFjdElkXG4gICAgICA/IGdldEFydGlmYWN0QnlJZChzbmFwLnNlbGVjdGVkQXJ0aWZhY3RJZCkgPz8gbnVsbFxuICAgICAgOiBudWxsO1xuICAgIHRoaXMucmVuZGVySW5zcGVjdGlvbkNhcmQoc2VsZWN0ZWRBcnQsIHNuYXApO1xuXG4gICAgLy8gVG9vbCBCdXR0b25zXG4gICAgdGhpcy5idG5MZW5zLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWFjdGl2ZScsIHNuYXAubWFnbmlmeWluZ0dsYXNzQWN0aXZlKTtcbiAgICB0aGlzLmJ0bkxlbnMuc2V0QXR0cmlidXRlKCdhcmlhLXByZXNzZWQnLCBTdHJpbmcoc25hcC5tYWduaWZ5aW5nR2xhc3NBY3RpdmUpKTtcblxuICAgIHRoaXMuYnRuU2VhbC5kaXNhYmxlZCA9ICFzbmFwLmNocm9ub2xvZ3lTZWFsVW5sb2NrZWQ7XG4gICAgdGhpcy5idG5TZWFsLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWxvY2tlZCcsICFzbmFwLmNocm9ub2xvZ3lTZWFsVW5sb2NrZWQpO1xuICAgIHRoaXMuYnRuU2VhbC5jbGFzc0xpc3QudG9nZ2xlKCdpcy1hY3RpdmUnLCBzbmFwLmNocm9ub2xvZ3lTZWFsVW5sb2NrZWQgJiYgc25hcC5jaHJvbm9sb2d5U2VhbEFjdGl2ZSk7XG4gICAgdGhpcy5idG5TZWFsLnRleHRDb250ZW50ID0gc25hcC5jaHJvbm9sb2d5U2VhbFVubG9ja2VkXG4gICAgICA/IHNuYXAuY2hyb25vbG9neVNlYWxBY3RpdmVcbiAgICAgICAgPyAnU2VhbDogT04gW0NdJ1xuICAgICAgICA6ICdTZWFsOiBPRkYgW0NdJ1xuICAgICAgOiAnU2VhbCAoMiBQYWlycyknO1xuXG4gICAgLy8gU29ydGVkIEJpbiBUcmF5c1xuICAgIHRoaXMucmVuZGVyQmluVHJheSh0aGlzLnByaW1hcnlMaXN0RWwsIHNuYXAucHJpbWFyeUJpbiwgc25hcC5zZWxlY3RlZFByaW1hcnlJZCwgJ3ByaW1hcnknKTtcbiAgICB0aGlzLnJlbmRlckJpblRyYXkodGhpcy5zZWNvbmRhcnlMaXN0RWwsIHNuYXAuc2Vjb25kYXJ5QmluLCBzbmFwLnNlbGVjdGVkU2Vjb25kYXJ5SWQsICdzZWNvbmRhcnknKTtcblxuICAgIC8vIFN1bW1hcnkgT3ZlcmxheVxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5yZW5kZXJTdW1tYXJ5KHNuYXApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVySW5zcGVjdGlvbkNhcmQoYXJ0OiBBcnRpZmFjdERlZiB8IG51bGwsIHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgbGVuc09uID0gc25hcC5tYWduaWZ5aW5nR2xhc3NBY3RpdmU7XG4gICAgdGhpcy5pbnNwZWN0Q2FyZEVsLmNsYXNzTGlzdC50b2dnbGUoJ2xlbnMtYWN0aXZlJywgbGVuc09uKTtcblxuICAgIGlmICghYXJ0KSB7XG4gICAgICB0aGlzLmluc3BlY3RUaXRsZUVsLnRleHRDb250ZW50ID0gJ1NlbGVjdCBhbiBhcnRpZmFjdCBvbiB0aGUgY29udmV5b3JcdTIwMjYnO1xuICAgICAgdGhpcy5pbnNwZWN0QXV0aG9yRWwudGV4dENvbnRlbnQgPSAnXHUyMDE0JztcbiAgICAgIHRoaXMuaW5zcGVjdERhdGVFbC50ZXh0Q29udGVudCA9ICdcdTIwMTQnO1xuICAgICAgdGhpcy5pbnNwZWN0UHJveGltaXR5RWwudGV4dENvbnRlbnQgPSAnXHUyMDE0JztcbiAgICAgIHRoaXMuaW5zcGVjdFB1cnBvc2VFbC50ZXh0Q29udGVudCA9ICdcdTIwMTQnO1xuICAgICAgdGhpcy5pbnNwZWN0RXhjZXJwdEVsLnRleHRDb250ZW50ID0gJ0luY29taW5nIGhpc3RvcmljYWwgZG9jdW1lbnRzIGFycml2ZSBvbiB0aGUgYnJhc3MgY29udmV5b3IgYWJvdmUuJztcbiAgICAgIHRoaXMuaW5zcGVjdEJsaW5kc3BvdEVsLnRleHRDb250ZW50ID0gJ0FjdGl2YXRlIE1hZ25pZnlpbmcgR2xhc3MgW01dIHRvIGluc3BlY3QgaGlkZGVuIGJpYXNlcyAmIGRhdGUgY3Vlcy4nO1xuICAgICAgdGhpcy5pbnNwZWN0TGVuc0N1ZUVsLnRleHRDb250ZW50ID0gJyc7XG4gICAgICB0aGlzLmluc3BlY3RMZW5zQ3VlRWwuY2xhc3NMaXN0LmFkZCgnaXMtaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0blNvcnRQcmltYXJ5LmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYnRuU29ydFNlY29uZGFyeS5kaXNhYmxlZCA9IHRydWU7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5pbnNwZWN0VGl0bGVFbC50ZXh0Q29udGVudCA9IGFydC50aXRsZTtcbiAgICB0aGlzLmluc3BlY3RBdXRob3JFbC50ZXh0Q29udGVudCA9IGFydC5hdXRob3I7XG4gICAgdGhpcy5pbnNwZWN0RGF0ZUVsLnRleHRDb250ZW50ID0gYXJ0LmRhdGU7XG4gICAgdGhpcy5pbnNwZWN0UHJveGltaXR5RWwudGV4dENvbnRlbnQgPSBhcnQucHJveGltaXR5O1xuICAgIHRoaXMuaW5zcGVjdFB1cnBvc2VFbC50ZXh0Q29udGVudCA9IGFydC5wdXJwb3NlO1xuICAgIHRoaXMuaW5zcGVjdEV4Y2VycHRFbC50ZXh0Q29udGVudCA9IGFydC5leGNlcnB0O1xuICAgIHRoaXMuaW5zcGVjdEJsaW5kc3BvdEVsLnRleHRDb250ZW50ID0gYXJ0LmJsaW5kU3BvdDtcblxuICAgIGlmIChsZW5zT24pIHtcbiAgICAgIHRoaXMuaW5zcGVjdExlbnNDdWVFbC50ZXh0Q29udGVudCA9IGFydC5sZW5zQ3VlO1xuICAgICAgdGhpcy5pbnNwZWN0TGVuc0N1ZUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWhpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmluc3BlY3RMZW5zQ3VlRWwuY2xhc3NMaXN0LmFkZCgnaXMtaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5idG5Tb3J0UHJpbWFyeS5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuYnRuU29ydFNlY29uZGFyeS5kaXNhYmxlZCA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCaW5UcmF5KFxuICAgIGNvbnRhaW5lcjogSFRNTEVsZW1lbnQsXG4gICAgaXRlbXM6IEdhbWVTdGF0ZVNuYXBzaG90WydwcmltYXJ5QmluJ10sXG4gICAgc2VsZWN0ZWRJZDogc3RyaW5nIHwgbnVsbCxcbiAgICBiaW46ICdwcmltYXJ5JyB8ICdzZWNvbmRhcnknXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IG9wZW5JdGVtcyA9IGl0ZW1zLmZpbHRlcigoaSkgPT4gIWkucGFpcmVkKTtcbiAgICBpZiAob3Blbkl0ZW1zLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29udGFpbmVyLmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwidHJheS1lbXB0eVwiPlNvcnQgJHtcbiAgICAgICAgYmluID09PSAncHJpbWFyeScgPyAnUHJpbWFyeSBXaXRuZXNzJyA6ICdTZWNvbmRhcnkgQW5hbHlzaXMnXG4gICAgICB9IHNvdXJjZXMgaGVyZSB0byBwYWlyIHRoZW0uPC9kaXY+YDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb250YWluZXIuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBlbnRyeSBvZiBvcGVuSXRlbXMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgdHJheS1jaGlwIHRyYXktY2hpcC0tJHtiaW59JHtcbiAgICAgICAgZW50cnkuYXJ0aWZhY3QuaWQgPT09IHNlbGVjdGVkSWQgPyAnIGlzLXNlbGVjdGVkJyA6ICcnXG4gICAgICB9YDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjaGlwLXRpdGxlXCI+JHtlbnRyeS5hcnRpZmFjdC5zaG9ydExhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cImNoaXAtc3ViXCI+JHtlbnRyeS5hcnRpZmFjdC50aXRsZX08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCd1aTpzZWxlY3QtYmluLWl0ZW0nLCBiaW4sIGVudHJ5LmFydGlmYWN0LmlkKTtcbiAgICAgIH0pO1xuICAgICAgY29udGFpbmVyLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdW1tYXJ5KHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgdG90YWxBdHRlbXB0cyA9IHNuYXAuc29ydGVkQ291bnQgKyBzbmFwLm1pc3Rha2VzQ291bnQ7XG4gICAgY29uc3QgYWNjdXJhY3kgPSB0b3RhbEF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHNuYXAuc29ydGVkQ291bnQgLyB0b3RhbEF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG5cbiAgICBsZXQgcmFuayA9ICdKdW5pb3IgQ2F0YWxvZ2VyJztcbiAgICBpZiAoc25hcC5wYWlyaW5nc0NvbXBsZXRlZCA+PSBzbmFwLnRvdGFsUXVlc3Rpb25zKSByYW5rID0gJ01hc3RlciBWYXVsdCBDdXJhdG9yJztcbiAgICBlbHNlIGlmIChzbmFwLnBhaXJpbmdzQ29tcGxldGVkID49IDUpIHJhbmsgPSAnU2VuaW9yIEFyY2hpdmlzdCc7XG4gICAgZWxzZSBpZiAoc25hcC5wYWlyaW5nc0NvbXBsZXRlZCA+PSAyKSByYW5rID0gJ1Jlc2VhcmNoIEFyY2hpdmlzdCc7XG5cbiAgICB0aGlzLnN1bW1hcnlSYW5rRWwudGV4dENvbnRlbnQgPSByYW5rO1xuICAgIHRoaXMuc3VtbWFyeVNjb3JlRWwudGV4dENvbnRlbnQgPSBzbmFwLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgdGhpcy5zdW1tYXJ5QmVzdEVsLnRleHRDb250ZW50ID0gc25hcC5iZXN0U2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLnN1bW1hcnlTb3J0ZWRFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNvcnRlZENvdW50KTtcbiAgICB0aGlzLnN1bW1hcnlQYWlyc0VsLnRleHRDb250ZW50ID0gYCR7c25hcC5wYWlyaW5nc0NvbXBsZXRlZH0gLyAke3NuYXAudG90YWxRdWVzdGlvbnN9YDtcbiAgICB0aGlzLnN1bW1hcnlBY2N1cmFjeUVsLnRleHRDb250ZW50ID0gYCR7YWNjdXJhY3l9JWA7XG4gICAgdGhpcy5zdW1tYXJ5RXJhc0VsLnRleHRDb250ZW50ID0gYCR7c25hcC51bmxvY2tlZEVyYXMubGVuZ3RofSAvIDMgV2luZ3NgO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QocGF5bG9hZDogRmVlZGJhY2tQYXlsb2FkKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTmFtZSA9IGBmZWVkYmFjay10b2FzdCB0b2FzdC0tJHtwYXlsb2FkLmtpbmR9YDtcbiAgICBjb25zdCBkZWx0YVN0ciA9XG4gICAgICBwYXlsb2FkLnNjb3JlRGVsdGEgJiYgcGF5bG9hZC50aW1lRGVsdGFcbiAgICAgICAgPyBgICgrJHtwYXlsb2FkLnNjb3JlRGVsdGF9IHB0cywgKyR7cGF5bG9hZC50aW1lRGVsdGF9cylgXG4gICAgICAgIDogcGF5bG9hZC5zY29yZURlbHRhXG4gICAgICAgICAgPyBgICgrJHtwYXlsb2FkLnNjb3JlRGVsdGF9IHB0cylgXG4gICAgICAgICAgOiAnJztcbiAgICB0aGlzLmZlZWRiYWNrVG9hc3QuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHtwYXlsb2FkLnRpdGxlfSR7ZGVsdGFTdHJ9PC9zdHJvbmc+PHNwYW4+JHtwYXlsb2FkLmRldGFpbH08L3NwYW4+YDtcblxuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2lzLWhpZGRlbicpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCBwYXlsb2FkLmtpbmQgPT09ICdlcnJvcicgPyA0MjAwIDogMzIwMCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhbWVwYWRSYWYgIT09IG51bGwpIHtcbiAgICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMuZ2FtZXBhZFJhZik7XG4gICAgfVxuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFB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QSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsTUFDVCxTQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsTUFDVCxTQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsTUFDVCxTQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsTUFDVCxTQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsTUFDVCxTQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsTUFDVCxTQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxTQUFTO0FBQUEsTUFDVCxTQUNFO0FBQUEsTUFDRixXQUNFO0FBQUEsTUFDRixTQUFTO0FBQUEsTUFDVCxZQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFNBQVM7QUFBQSxNQUNULFNBQ0U7QUFBQSxNQUNGLFdBQ0U7QUFBQSxNQUNGLFNBQVM7QUFBQSxNQUNULFlBQ0U7QUFBQSxJQUNKO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFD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
