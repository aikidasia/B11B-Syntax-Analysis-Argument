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

  // ../tmp/pf-build-phaser-shim-yjlm3P/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-yjlm3P/phaser-global-shim.cjs"(exports, module) {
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
  var VaultAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "analogy_vault_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/vault_bgm.mp3",
        tumbler_click: "assets/audio/tumbler_click.wav",
        bridge_snap: "assets/audio/bridge_snap.wav",
        vault_unlock: "assets/audio/vault_unlock.wav",
        error_clank: "assets/audio/error_clank.wav",
        rust_crack: "assets/audio/rust_crack.wav",
        rust_scramble: "assets/audio/rust_scramble.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    playSfx(key, rate = 1) {
      this.manager.unlock();
      this.manager.playSfx(key, {
        rate,
        jitter: key === "tumbler_click" ? 0.05 : 0.02,
        minGapMs: key === "tumbler_click" ? 35 : 80
      });
    }
    toggleMute() {
      const next = !this.manager.isMuted();
      this.manager.setMuted(next);
      return next;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/analogies.ts
  var ANALOGY_TYPES = {
    tool_user: {
      id: "tool_user",
      label: "Tool : User",
      shortLabel: "Tool : User",
      description: "Instrument used by a professional",
      directional: true,
      accentHex: "#ffbe4f",
      accentColor: 16760399
    },
    part_whole: {
      id: "part_whole",
      label: "Part : Whole",
      shortLabel: "Part : Whole",
      description: "Component belonging to a larger whole",
      directional: true,
      accentHex: "#f5a642",
      accentColor: 16098882
    },
    cause_effect: {
      id: "cause_effect",
      label: "Cause : Effect",
      shortLabel: "Cause : Effect",
      description: "Action or event that produces a result",
      directional: true,
      accentHex: "#ff8a5c",
      accentColor: 16747100
    },
    degree: {
      id: "degree",
      label: "Degree : Intensity",
      shortLabel: "Degree",
      description: "Milder form scaling to an extreme",
      directional: true,
      accentHex: "#57e2ff",
      accentColor: 5759743
    },
    function: {
      id: "function",
      label: "Function : Purpose",
      shortLabel: "Function",
      description: "Object paired with what it measures or does",
      directional: true,
      accentHex: "#4be3c1",
      accentColor: 4973505
    },
    antonym: {
      id: "antonym",
      label: "Antonym",
      shortLabel: "Antonym",
      description: "Words with opposite meanings",
      directional: false,
      accentHex: "#ff7fa8",
      accentColor: 16744360
    },
    synonym: {
      id: "synonym",
      label: "Synonym",
      shortLabel: "Synonym",
      description: "Words with nearly the same meaning",
      directional: false,
      accentHex: "#52f09c",
      accentColor: 5435548
    },
    category_example: {
      id: "category_example",
      label: "Category : Example",
      shortLabel: "Category",
      description: "Broad class paired with a specific member",
      directional: true,
      accentHex: "#c7a4ff",
      accentColor: 13083903
    }
  };
  var ALL_ANALOGY_TYPE_IDS = [
    "tool_user",
    "part_whole",
    "cause_effect",
    "degree",
    "function",
    "antonym",
    "synonym",
    "category_example"
  ];
  var WORD_PAIR_BANK = [
    // 1. Tool : User
    { first: "scalpel", second: "surgeon", type: "tool_user", hint: "Instrument" },
    { first: "brush", second: "painter", type: "tool_user", hint: "Instrument" },
    { first: "telescope", second: "astronomer", type: "tool_user", hint: "Instrument" },
    { first: "gavel", second: "judge", type: "tool_user", hint: "Instrument" },
    { first: "stethoscope", second: "physician", type: "tool_user", hint: "Instrument" },
    { first: "chisel", second: "sculptor", type: "tool_user", hint: "Instrument" },
    { first: "anvil", second: "blacksmith", type: "tool_user", hint: "Instrument" },
    { first: "baton", second: "conductor", type: "tool_user", hint: "Instrument" },
    { first: "trowel", second: "gardener", type: "tool_user", hint: "Instrument" },
    { first: "sextant", second: "navigator", type: "tool_user", hint: "Instrument" },
    { first: "wrench", second: "mechanic", type: "tool_user", hint: "Instrument" },
    // 2. Part : Whole
    { first: "petal", second: "flower", type: "part_whole", hint: "Piece" },
    { first: "spoke", second: "wheel", type: "part_whole", hint: "Piece" },
    { first: "stanza", second: "poem", type: "part_whole", hint: "Piece" },
    { first: "chapter", second: "novel", type: "part_whole", hint: "Piece" },
    { first: "rung", second: "ladder", type: "part_whole", hint: "Piece" },
    { first: "constellation", second: "galaxy", type: "part_whole", hint: "Piece" },
    { first: "nucleus", second: "cell", type: "part_whole", hint: "Piece" },
    { first: "arch", second: "bridge", type: "part_whole", hint: "Piece" },
    { first: "pendulum", second: "clock", type: "part_whole", hint: "Piece" },
    { first: "hull", second: "ship", type: "part_whole", hint: "Piece" },
    { first: "blade", second: "turbine", type: "part_whole", hint: "Piece" },
    // 3. Cause : Effect
    { first: "spark", second: "fire", type: "cause_effect", hint: "Trigger" },
    { first: "drought", second: "famine", type: "cause_effect", hint: "Trigger" },
    { first: "friction", second: "heat", type: "cause_effect", hint: "Trigger" },
    { first: "earthquake", second: "tsunami", type: "cause_effect", hint: "Trigger" },
    { first: "virus", second: "infection", type: "cause_effect", hint: "Trigger" },
    { first: "erosion", second: "canyon", type: "cause_effect", hint: "Trigger" },
    { first: "negligence", second: "accident", type: "cause_effect", hint: "Trigger" },
    { first: "gravity", second: "orbit", type: "cause_effect", hint: "Trigger" },
    { first: "practice", second: "mastery", type: "cause_effect", hint: "Trigger" },
    { first: "moisture", second: "rust", type: "cause_effect", hint: "Trigger" },
    { first: "frost", second: "wither", type: "cause_effect", hint: "Trigger" },
    // 4. Degree / Intensity
    { first: "drizzle", second: "downpour", type: "degree", hint: "Intensity" },
    { first: "breeze", second: "hurricane", type: "degree", hint: "Intensity" },
    { first: "chuckle", second: "roar", type: "degree", hint: "Intensity" },
    { first: "warm", second: "scorching", type: "degree", hint: "Intensity" },
    { first: "chilly", second: "frigid", type: "degree", hint: "Intensity" },
    { first: "annoyed", second: "furious", type: "degree", hint: "Intensity" },
    { first: "pebble", second: "boulder", type: "degree", hint: "Intensity" },
    { first: "whisper", second: "bellow", type: "degree", hint: "Intensity" },
    { first: "jog", second: "sprint", type: "degree", hint: "Intensity" },
    { first: "ripple", second: "tidal wave", type: "degree", hint: "Intensity" },
    { first: "sip", second: "gulp", type: "degree", hint: "Intensity" },
    // 5. Function / Purpose
    { first: "thermometer", second: "temperature", type: "function", hint: "Purpose" },
    { first: "compass", second: "direction", type: "function", hint: "Purpose" },
    { first: "barometer", second: "pressure", type: "function", hint: "Purpose" },
    { first: "anchor", second: "stability", type: "function", hint: "Purpose" },
    { first: "shield", second: "protection", type: "function", hint: "Purpose" },
    { first: "sieve", second: "filtering", type: "function", hint: "Purpose" },
    { first: "glossary", second: "definitions", type: "function", hint: "Purpose" },
    { first: "lighthouse", second: "guidance", type: "function", hint: "Purpose" },
    { first: "odometer", second: "distance", type: "function", hint: "Purpose" },
    { first: "prism", second: "refraction", type: "function", hint: "Purpose" },
    { first: "furnace", second: "heating", type: "function", hint: "Purpose" },
    // 6. Antonym
    { first: "scarce", second: "abundant", type: "antonym", hint: "Opposite" },
    { first: "fragile", second: "sturdy", type: "antonym", hint: "Opposite" },
    { first: "ancient", second: "modern", type: "antonym", hint: "Opposite" },
    { first: "opaque", second: "transparent", type: "antonym", hint: "Opposite" },
    { first: "cautious", second: "reckless", type: "antonym", hint: "Opposite" },
    { first: "expand", second: "contract", type: "antonym", hint: "Opposite" },
    { first: "humble", second: "arrogant", type: "antonym", hint: "Opposite" },
    { first: "vivid", second: "faded", type: "antonym", hint: "Opposite" },
    { first: "ascend", second: "descend", type: "antonym", hint: "Opposite" },
    { first: "permanent", second: "temporary", type: "antonym", hint: "Opposite" },
    { first: "chaos", second: "order", type: "antonym", hint: "Opposite" },
    // 7. Synonym
    { first: "tranquil", second: "peaceful", type: "synonym", hint: "Alike" },
    { first: "swift", second: "rapid", type: "synonym", hint: "Alike" },
    { first: "keen", second: "sharp", type: "synonym", hint: "Alike" },
    { first: "peculiar", second: "unusual", type: "synonym", hint: "Alike" },
    { first: "resilient", second: "tough", type: "synonym", hint: "Alike" },
    { first: "luminous", second: "radiant", type: "synonym", hint: "Alike" },
    { first: "reluctant", second: "hesitant", type: "synonym", hint: "Alike" },
    { first: "vast", second: "immense", type: "synonym", hint: "Alike" },
    { first: "clever", second: "ingenious", type: "synonym", hint: "Alike" },
    { first: "weary", second: "exhausted", type: "synonym", hint: "Alike" },
    { first: "precise", second: "exact", type: "synonym", hint: "Alike" },
    // 8. Category : Example
    { first: "mammal", second: "whale", type: "category_example", hint: "Group" },
    { first: "reptile", second: "iguana", type: "category_example", hint: "Group" },
    { first: "metal", second: "copper", type: "category_example", hint: "Group" },
    { first: "polygon", second: "hexagon", type: "category_example", hint: "Group" },
    { first: "citrus", second: "tangerine", type: "category_example", hint: "Group" },
    { first: "gemstone", second: "emerald", type: "category_example", hint: "Group" },
    { first: "currency", second: "euro", type: "category_example", hint: "Group" },
    { first: "planet", second: "neptune", type: "category_example", hint: "Group" },
    { first: "herb", second: "rosemary", type: "category_example", hint: "Group" },
    { first: "constellation", second: "orion", type: "category_example", hint: "Group" },
    { first: "woodwind", second: "clarinet", type: "category_example", hint: "Group" }
  ];
  function shuffle(items) {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function buildRightOptions(targetType, excludePair, excludeRightFirst) {
    const sameType = WORD_PAIR_BANK.filter(
      (p) => p.type === targetType && p.first !== excludePair.first && p.first !== excludeRightFirst
    );
    const pickedCorrect = sameType[Math.floor(Math.random() * sameType.length)];
    const options = [
      {
        first: pickedCorrect.first,
        second: pickedCorrect.second,
        isCorrect: true,
        isReversedDistractor: false,
        actualType: targetType
      }
    ];
    const meta = ANALOGY_TYPES[targetType];
    if (meta.directional) {
      const remainingSame = shuffle(sameType.filter((p) => p.first !== pickedCorrect.first));
      const revSource1 = remainingSame[0] ?? pickedCorrect;
      options.push({
        first: revSource1.second,
        second: revSource1.first,
        isCorrect: false,
        isReversedDistractor: true,
        actualType: targetType
      });
      if (remainingSame[1]) {
        options.push({
          first: remainingSame[1].second,
          second: remainingSame[1].first,
          isCorrect: false,
          isReversedDistractor: true,
          actualType: targetType
        });
      }
    }
    const otherPairs = shuffle(WORD_PAIR_BANK.filter((p) => p.type !== targetType));
    for (const op of otherPairs) {
      if (options.length >= 5) break;
      options.push({
        first: op.first,
        second: op.second,
        isCorrect: false,
        isReversedDistractor: false,
        actualType: op.type
      });
    }
    const shuffled = shuffle(options);
    if (shuffled[0].isCorrect && shuffled.length > 1) {
      const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
      [shuffled[0], shuffled[swapIdx]] = [shuffled[swapIdx], shuffled[0]];
    }
    return shuffled;
  }
  function generateVaultPuzzle(vaultNumber, tutorialEnabled, recentKeys) {
    if (tutorialEnabled && vaultNumber === 1) {
      const leftPair2 = WORD_PAIR_BANK[0];
      const bridgeOptions2 = ["tool_user", "part_whole", "cause_effect", "antonym"];
      const rightOptions2 = [
        { first: "painter", second: "brush", isCorrect: false, isReversedDistractor: true, actualType: "tool_user" },
        { first: "petal", second: "flower", isCorrect: false, isReversedDistractor: false, actualType: "part_whole" },
        { first: "brush", second: "painter", isCorrect: true, isReversedDistractor: false, actualType: "tool_user" },
        { first: "spark", second: "fire", isCorrect: false, isReversedDistractor: false, actualType: "cause_effect" },
        { first: "scarce", second: "abundant", isCorrect: false, isReversedDistractor: false, actualType: "antonym" }
      ];
      return {
        vaultNumber,
        isTutorial: true,
        isRusted: false,
        rustStage: 0,
        rustTotal: 1,
        leftPair: leftPair2,
        bridgeOptions: bridgeOptions2,
        rightOptions: rightOptions2,
        tutorialHint: leftPair2.hint
      };
    }
    if (tutorialEnabled && vaultNumber === 2) {
      const leftPair2 = WORD_PAIR_BANK.find((p) => p.first === "petal");
      const bridgeOptions2 = ["part_whole", "degree", "synonym", "function"];
      const rightOptions2 = [
        { first: "wheel", second: "spoke", isCorrect: false, isReversedDistractor: true, actualType: "part_whole" },
        { first: "drizzle", second: "downpour", isCorrect: false, isReversedDistractor: false, actualType: "degree" },
        { first: "spoke", second: "wheel", isCorrect: true, isReversedDistractor: false, actualType: "part_whole" },
        { first: "tranquil", second: "peaceful", isCorrect: false, isReversedDistractor: false, actualType: "synonym" },
        { first: "compass", second: "direction", isCorrect: false, isReversedDistractor: false, actualType: "function" }
      ];
      return {
        vaultNumber,
        isTutorial: true,
        isRusted: false,
        rustStage: 0,
        rustTotal: 1,
        leftPair: leftPair2,
        bridgeOptions: bridgeOptions2,
        rightOptions: rightOptions2,
        tutorialHint: leftPair2.hint
      };
    }
    const targetType = ALL_ANALOGY_TYPE_IDS[(vaultNumber - 1) % ALL_ANALOGY_TYPE_IDS.length];
    let candidates = WORD_PAIR_BANK.filter(
      (p) => p.type === targetType && !recentKeys.has(`${p.first}:${p.second}`)
    );
    if (candidates.length === 0) {
      candidates = WORD_PAIR_BANK.filter((p) => p.type === targetType);
    }
    const leftPair = candidates[Math.floor(Math.random() * candidates.length)];
    const bridgeCount = vaultNumber <= 3 ? 4 : vaultNumber <= 6 ? 6 : 8;
    const otherTypes = shuffle(ALL_ANALOGY_TYPE_IDS.filter((id) => id !== targetType)).slice(
      0,
      bridgeCount - 1
    );
    const bridgeOptions = shuffle([targetType, ...otherTypes]);
    const isRusted = vaultNumber >= 3 && (vaultNumber % 3 === 0 || vaultNumber >= 7 && Math.random() < 0.35);
    const rustTotal = isRusted ? 2 : 1;
    const rightOptions = buildRightOptions(targetType, leftPair);
    return {
      vaultNumber,
      isTutorial: tutorialEnabled && vaultNumber <= 2,
      isRusted,
      rustStage: 0,
      rustTotal,
      leftPair,
      bridgeOptions,
      rightOptions,
      tutorialHint: leftPair.hint
    };
  }

  // src/game/VaultController.ts
  var DEFAULT_RECORDS = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    totalVaultsOpened: 0,
    bestAvgSpeedSec: 0
  };
  var VaultController = class extends eventemitter3_default {
    audio;
    screen = "title";
    score = 0;
    highScore = 0;
    vaultsOpened = 0;
    streak = 0;
    bestStreak = 0;
    elapsedSec = 0;
    vaultStartElapsed = 0;
    totalVaultSolveSec = 0;
    step = "bridge";
    tutorialMode = true;
    selectedBridge = null;
    tumblerIndex = 0;
    puzzle = null;
    feedbackText = "Lock the relationship bridge on the fulcrum first.";
    feedbackKind = "neutral";
    wrongBridgeId = null;
    paused = false;
    // Deterministic timers advanced by update/sim
    errorTimer = 0;
    unlockTimer = 0;
    scrambleCooldown = 0;
    recentKeys = /* @__PURE__ */ new Set();
    records = { ...DEFAULT_RECORDS };
    unsubAutoSave = null;
    constructor(audio) {
      super();
      this.audio = audio;
    }
    async loadRecords() {
      const loaded = await loadState("analogy_vault_records", DEFAULT_RECORDS);
      this.records = {
        schemaVersion: 1,
        highScore: Number.isFinite(loaded?.highScore) ? Math.max(0, Number(loaded.highScore)) : 0,
        bestStreak: Number.isFinite(loaded?.bestStreak) ? Math.max(0, Number(loaded.bestStreak)) : 0,
        totalVaultsOpened: Number.isFinite(loaded?.totalVaultsOpened) ? Math.max(0, Number(loaded.totalVaultsOpened)) : 0,
        bestAvgSpeedSec: Number.isFinite(loaded?.bestAvgSpeedSec) ? Math.max(0, Number(loaded.bestAvgSpeedSec)) : 0
      };
      this.highScore = this.records.highScore;
      this.bestStreak = Math.max(this.bestStreak, this.records.bestStreak);
      this.unsubAutoSave?.();
      this.unsubAutoSave = registerAutoSave(
        () => ({
          analogy_vault_records: this.buildRecordsPayload()
        }),
        { intervalMs: 12e3 }
      );
      this.emitChange();
    }
    buildRecordsPayload() {
      const avgSpeed = this.getAvgSpeedSec();
      const bestAvg = avgSpeed > 0 && (this.records.bestAvgSpeedSec === 0 || avgSpeed < this.records.bestAvgSpeedSec) ? Number(avgSpeed.toFixed(1)) : this.records.bestAvgSpeedSec;
      return {
        schemaVersion: 1,
        highScore: Math.max(this.records.highScore, this.score, this.highScore),
        bestStreak: Math.max(this.records.bestStreak, this.bestStreak),
        totalVaultsOpened: this.records.totalVaultsOpened,
        bestAvgSpeedSec: bestAvg
      };
    }
    persistRecords() {
      this.records = this.buildRecordsPayload();
      this.highScore = this.records.highScore;
      void saveState("analogy_vault_records", this.records);
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.screen = "playing";
      this.score = 0;
      this.vaultsOpened = 0;
      this.streak = 0;
      this.elapsedSec = 0;
      this.totalVaultSolveSec = 0;
      this.errorTimer = 0;
      this.unlockTimer = 0;
      this.recentKeys.clear();
      this.loadNextVault(1);
      this.emitChange();
    }
    endSession() {
      if (this.screen !== "playing") return;
      this.screen = "gameover";
      this.persistRecords();
      this.emitChange();
    }
    continueSession() {
      this.audio.unlockAndStartBgm();
      if (!this.puzzle) {
        this.startGame();
        return;
      }
      this.screen = "playing";
      this.emitChange();
    }
    toggleTutorial() {
      this.tutorialMode = !this.tutorialMode;
      this.audio.playSfx("tumbler_click", 1.15);
      if (this.screen === "playing" && this.puzzle) {
        this.puzzle = {
          ...this.puzzle,
          isTutorial: this.tutorialMode && this.puzzle.vaultNumber <= 2
        };
        if (this.step === "bridge") {
          this.feedbackText = this.tutorialMode ? `Step 1: Pick the relationship bridge for "${this.puzzle.leftPair.first} : ${this.puzzle.leftPair.second}".` : "Step 1: Lock the matching relationship bridge on the fulcrum.";
        }
      }
      this.emitChange();
    }
    toggleMute() {
      this.audio.toggleMute();
      this.emitChange();
    }
    setPaused(flag) {
      this.paused = flag;
    }
    loadNextVault(vaultNumber) {
      const puzzle = generateVaultPuzzle(vaultNumber, this.tutorialMode, this.recentKeys);
      this.recentKeys.add(`${puzzle.leftPair.first}:${puzzle.leftPair.second}`);
      if (this.recentKeys.size > 24) {
        const firstKey = this.recentKeys.values().next().value;
        if (firstKey) this.recentKeys.delete(firstKey);
      }
      this.puzzle = puzzle;
      this.step = "bridge";
      this.selectedBridge = null;
      this.wrongBridgeId = null;
      this.tumblerIndex = 0;
      this.errorTimer = 0;
      this.unlockTimer = 0;
      this.vaultStartElapsed = this.elapsedSec;
      this.scrambleCooldown = puzzle.vaultNumber >= 4 ? 14 : 0;
      if (puzzle.isRusted) {
        this.feedbackKind = "rusted";
        this.feedbackText = "Rusted Vault! Lock the bridge, then match TWO right-tumbler pairs in a row.";
      } else if (puzzle.isTutorial) {
        this.feedbackKind = "neutral";
        this.feedbackText = `Step 1: Identify how "${puzzle.leftPair.first}" relates to "${puzzle.leftPair.second}", then click its Bridge Card.`;
      } else {
        this.feedbackKind = "neutral";
        this.feedbackText = "Step 1: Lock the matching relationship bridge onto the balance fulcrum.";
      }
      this.emit("vaultLoaded", puzzle);
    }
    selectBridge(typeId) {
      if (this.screen !== "playing" || !this.puzzle || this.step !== "bridge") return;
      this.audio.unlockAndStartBgm();
      if (typeId === this.puzzle.leftPair.type) {
        const meta = ANALOGY_TYPES[typeId];
        this.selectedBridge = typeId;
        this.wrongBridgeId = null;
        this.step = "tumbler";
        this.score += 50;
        this.highScore = Math.max(this.highScore, this.score);
        this.feedbackKind = this.puzzle.isRusted ? "rusted" : "success";
        this.feedbackText = this.puzzle.isRusted ? `Bridge locked (${meta.label})! Match pair 1 of ${this.puzzle.rustTotal} in the exact same order.` : `Bridge locked (${meta.label})! Rotate the right tumbler to a matching pair in the same order.`;
        this.audio.playSfx("bridge_snap");
        this.emit("bridgeLocked", meta.accentColor);
        this.emitChange();
      } else {
        this.wrongBridgeId = typeId;
        this.score = Math.max(0, this.score - 25);
        this.streak = 0;
        this.step = "error_delay";
        this.errorTimer = 0.72;
        this.feedbackKind = "error";
        this.feedbackText = `Clank! "${ANALOGY_TYPES[typeId].label}" does not match "${this.puzzle.leftPair.first} : ${this.puzzle.leftPair.second}" (-25 pts).`;
        this.audio.playSfx("error_clank");
        this.emit("errorClank", "bridge");
        this.emitChange();
      }
    }
    rotateTumbler(delta) {
      if (this.screen !== "playing" || !this.puzzle) return;
      if (this.step !== "tumbler" && this.step !== "bridge") return;
      const len = this.puzzle.rightOptions.length;
      if (len === 0) return;
      this.tumblerIndex = (this.tumblerIndex + delta + len * 10) % len;
      this.audio.playSfx("tumbler_click", delta > 0 ? 1.04 : 0.96);
      this.emit("tumblerTurn", delta);
      this.emitChange();
    }
    lockTumbler() {
      if (this.screen !== "playing" || !this.puzzle || this.step !== "tumbler") return;
      this.audio.unlockAndStartBgm();
      const chosen = this.puzzle.rightOptions[this.tumblerIndex];
      if (!chosen) return;
      if (chosen.isCorrect) {
        const nextStage = this.puzzle.rustStage + 1;
        if (nextStage < this.puzzle.rustTotal) {
          this.puzzle = {
            ...this.puzzle,
            rustStage: nextStage,
            rightOptions: buildRightOptions(
              this.puzzle.leftPair.type,
              this.puzzle.leftPair,
              chosen.first
            )
          };
          this.tumblerIndex = 0;
          this.score += 80;
          this.highScore = Math.max(this.highScore, this.score);
          this.feedbackKind = "rusted";
          this.feedbackText = `Rust cracked (${nextStage}/${this.puzzle.rustTotal})! Match ONE more pair in the same order to clear the lock!`;
          this.audio.playSfx("rust_crack");
          this.emit("rustCrack");
          this.emitChange();
          return;
        }
        this.puzzle = { ...this.puzzle, rustStage: this.puzzle.rustTotal };
        const solveDuration = Math.max(0.5, this.elapsedSec - this.vaultStartElapsed);
        this.totalVaultSolveSec += solveDuration;
        this.vaultsOpened += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.records.totalVaultsOpened += 1;
        const speedBonus = Math.max(0, Math.round((15 - solveDuration) * 8));
        const rustBonus = this.puzzle.isRusted ? 100 : 0;
        const streakBonus = Math.min(120, this.streak * 15);
        const earned = 120 + speedBonus + rustBonus + streakBonus;
        this.score += earned;
        this.highScore = Math.max(this.highScore, this.score);
        this.step = "unlocking";
        this.unlockTimer = 1.25;
        this.feedbackKind = "success";
        this.feedbackText = `Vault #${this.puzzle.vaultNumber} Unlocked! +${earned} pts (${solveDuration.toFixed(1)}s)`;
        this.audio.playSfx("vault_unlock");
        this.persistRecords();
        this.emit("vaultUnlock", ANALOGY_TYPES[this.puzzle.leftPair.type].accentColor);
        this.emitChange();
      } else {
        const penalty = chosen.isReversedDistractor ? 40 : 35;
        this.score = Math.max(0, this.score - penalty);
        this.streak = 0;
        this.step = "error_delay";
        this.errorTimer = 0.8;
        this.feedbackKind = "error";
        if (chosen.isReversedDistractor) {
          const meta = ANALOGY_TYPES[this.puzzle.leftPair.type];
          this.feedbackText = `Reversed Order! "${chosen.first} : ${chosen.second}" is backwards for ${meta.label} (-${penalty} pts).`;
          this.emit("errorClank", "reversed");
        } else {
          this.feedbackText = `Jam! "${chosen.first} : ${chosen.second}" is ${ANALOGY_TYPES[chosen.actualType].label}, not ${ANALOGY_TYPES[this.puzzle.leftPair.type].label} (-${penalty} pts).`;
          this.emit("errorClank", "mismatch");
        }
        this.audio.playSfx("error_clank");
        if (this.puzzle.isRusted || this.puzzle.vaultNumber >= 5) {
          this.triggerRustScramble(false);
        }
        this.emitChange();
      }
    }
    triggerRustScramble(announce) {
      if (!this.puzzle) return;
      const opts = [...this.puzzle.rightOptions];
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      this.puzzle = { ...this.puzzle, rightOptions: opts };
      this.tumblerIndex = (this.tumblerIndex + 2) % opts.length;
      this.audio.playSfx("rust_scramble");
      this.emit("rustScramble");
      if (announce) {
        this.feedbackKind = "rusted";
        this.feedbackText = "Rust-Lock Scramble! The right tumbler slipped\u2014re-check your alignment!";
      }
    }
    stepTime(dtSec) {
      if (this.paused || this.screen !== "playing" || !this.puzzle) return;
      const dt = Math.min(Math.max(dtSec, 0), 0.25);
      this.elapsedSec += dt;
      if (this.step === "error_delay") {
        this.errorTimer -= dt;
        if (this.errorTimer <= 0) {
          this.errorTimer = 0;
          this.wrongBridgeId = null;
          this.step = this.selectedBridge ? "tumbler" : "bridge";
          this.emitChange();
        }
        return;
      }
      if (this.step === "unlocking") {
        this.unlockTimer -= dt;
        if (this.unlockTimer <= 0) {
          this.unlockTimer = 0;
          this.loadNextVault(this.puzzle.vaultNumber + 1);
          this.emitChange();
        }
        return;
      }
      if (this.step === "tumbler" && this.puzzle.vaultNumber >= 4 && this.scrambleCooldown > 0) {
        this.scrambleCooldown -= dt;
        if (this.scrambleCooldown <= 0) {
          this.scrambleCooldown = 16;
          this.triggerRustScramble(true);
          this.emitChange();
        }
      }
    }
    getAvgSpeedSec() {
      if (this.vaultsOpened <= 0) return 0;
      return this.totalVaultSolveSec / this.vaultsOpened;
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: 99,
        // Infinite tries
        vaultsOpened: this.vaultsOpened,
        streak: this.streak,
        bestStreak: this.bestStreak,
        elapsedSec: Number(this.elapsedSec.toFixed(2)),
        avgSpeedSec: Number(this.getAvgSpeedSec().toFixed(1)),
        step: this.step,
        tutorialMode: this.tutorialMode,
        selectedBridge: this.selectedBridge,
        tumblerIndex: this.tumblerIndex,
        puzzle: this.puzzle,
        feedbackText: this.feedbackText,
        feedbackKind: this.feedbackKind,
        wrongBridgeId: this.wrongBridgeId,
        muted: this.audio.isMuted(),
        player: {
          vaultsOpened: this.vaultsOpened,
          streak: this.streak,
          step: this.step
        }
      };
    }
    emitChange() {
      this.emit("change", this.getSnapshot());
    }
  };

  // src/scene/VaultScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var VaultScene = class extends import_phaser.default.Scene {
    controller;
    bg;
    leftGearLarge;
    leftGearSmall;
    rightGearLarge;
    rightGearSmall;
    fulcrumBase;
    leftBolt;
    rightBolt;
    rustBadge;
    beamContainer;
    beamGlow;
    pivotHalo;
    sparkEmitter;
    rustEmitter;
    gearBoost = 0;
    targetBeamAngle = -8;
    currentBeamAngle = -8;
    boltRetract = 0;
    targetBoltRetract = 0;
    isRustedVisual = false;
    activeAccent = 16760399;
    boundResize;
    unsubEvents = [];
    constructor() {
      super({ key: "VaultScene" });
    }
    setController(controller) {
      this.controller = controller;
    }
    preload() {
      if (!this.textures.exists("vault_bg")) {
        this.load.image("vault_bg", "assets/backgrounds/vault_bg.png");
      }
      if (!this.textures.exists("gear_brass")) {
        this.load.image("gear_brass", "assets/sprites/gear_brass.png");
      }
      if (!this.textures.exists("bolt_brass")) {
        this.load.image("bolt_brass", "assets/sprites/bolt_brass.png");
      }
      if (!this.textures.exists("fulcrum_base")) {
        this.load.image("fulcrum_base", "assets/sprites/fulcrum_base.png");
      }
      if (!this.textures.exists("rust_badge")) {
        this.load.image("rust_badge", "assets/sprites/rust_badge.png");
      }
    }
    create() {
      this.gearBoost = 0;
      this.targetBeamAngle = -7;
      this.currentBeamAngle = -7;
      this.boltRetract = 0;
      this.targetBoltRetract = 0;
      this.isRustedVisual = false;
      this.activeAccent = 16760399;
      if (!this.textures.exists("spark_dot")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16777215, 1);
        g.fillCircle(8, 8, 7);
        g.generateTexture("spark_dot", 16, 16);
        g.destroy();
      }
      this.bg = this.add.image(0, 0, "vault_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.leftGearLarge = this.add.image(0, 0, "gear_brass").setDepth(2).setAlpha(0.52);
      this.leftGearSmall = this.add.image(0, 0, "gear_brass").setDepth(2).setAlpha(0.42);
      this.rightGearLarge = this.add.image(0, 0, "gear_brass").setDepth(2).setAlpha(0.52);
      this.rightGearSmall = this.add.image(0, 0, "gear_brass").setDepth(2).setAlpha(0.42);
      this.leftBolt = this.add.image(0, 0, "bolt_brass").setOrigin(0.5, 0.5).setDepth(4);
      this.rightBolt = this.add.image(0, 0, "bolt_brass").setOrigin(0.5, 0.5).setFlipX(true).setDepth(4);
      this.beamContainer = this.add.container(0, 0).setDepth(5);
      const beamGraphic = this.add.graphics();
      beamGraphic.fillStyle(2891280, 0.95);
      beamGraphic.fillRoundedRect(-270, -14, 540, 28, 10);
      beamGraphic.fillStyle(13013562, 1);
      beamGraphic.fillRoundedRect(-264, -10, 528, 20, 8);
      beamGraphic.fillStyle(15979141, 0.85);
      beamGraphic.fillRoundedRect(-256, -7, 512, 6, 3);
      beamGraphic.fillStyle(5059092, 1);
      for (let x = -230; x <= 230; x += 46) {
        beamGraphic.fillCircle(x, 0, 3.2);
      }
      this.beamGlow = this.add.graphics();
      this.beamContainer.add([beamGraphic, this.beamGlow]);
      this.redrawBeamGlow(16760399, 0.35);
      this.fulcrumBase = this.add.image(0, 0, "fulcrum_base").setOrigin(0.5, 0.25).setDepth(6);
      this.pivotHalo = this.add.circle(0, 0, 26, 5759743, 0.22).setDepth(7);
      this.rustBadge = this.add.image(0, 0, "rust_badge").setOrigin(0.5, 0.5).setDepth(8).setVisible(false);
      this.sparkEmitter = this.add.particles(0, 0, "spark_dot", {
        speed: { min: 60, max: 240 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.75, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 320, max: 680 },
        gravityY: 160,
        blendMode: "ADD",
        emitting: false
      }).setDepth(12);
      this.rustEmitter = this.add.particles(0, 0, "spark_dot", {
        speed: { min: 50, max: 180 },
        angle: { min: 190, max: 350 },
        scale: { start: 0.9, end: 0.1 },
        alpha: { start: 0.95, end: 0 },
        tint: [14181682, 10173976, 15900504],
        lifespan: { min: 400, max: 760 },
        gravityY: 320,
        emitting: false
      }).setDepth(12);
      this.layout(this.scale.width, this.scale.height);
      this.boundResize = (size) => {
        this.layout(size.width, size.height);
      };
      this.scale.on("resize", this.boundResize);
      this.bindControllerEvents();
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
        for (const unsub of this.unsubEvents) {
          unsub();
        }
        this.unsubEvents = [];
      });
    }
    bindControllerEvents() {
      if (!this.controller) return;
      const onTumblerTurn = (delta) => {
        this.gearBoost = delta > 0 ? 3.2 : -3.2;
      };
      const onBridgeLocked = (accentColor) => {
        this.activeAccent = accentColor;
        this.targetBeamAngle = 0;
        this.gearBoost = 4.5;
        this.redrawBeamGlow(accentColor, 0.85);
        this.pivotHalo.setFillStyle(accentColor, 0.42);
        this.sparkEmitter.setParticleTint(accentColor);
        this.sparkEmitter.explode(22, this.fulcrumBase.x, this.fulcrumBase.y);
      };
      const onErrorClank = () => {
        this.cameras.main.shake(220, 6e-3);
        this.targetBeamAngle = this.controller.getSnapshot().selectedBridge ? 5 : -10;
        this.gearBoost = -5.5;
        this.redrawBeamGlow(16735324, 0.8);
        this.sparkEmitter.setParticleTint(16739146);
        this.sparkEmitter.explode(16, this.scale.width * 0.68, this.scale.height * 0.48);
        this.time.delayedCall(520, () => {
          if (!this.scene?.isActive()) return;
          const snap = this.controller.getSnapshot();
          this.targetBeamAngle = snap.selectedBridge ? 0 : -7;
          this.redrawBeamGlow(this.activeAccent, snap.selectedBridge ? 0.8 : 0.35);
        });
      };
      const onRustCrack = () => {
        this.cameras.main.shake(180, 45e-4);
        this.gearBoost = 5;
        this.rustEmitter.explode(26, this.rustBadge.x, this.rustBadge.y);
        this.tweens.add({
          targets: this.rustBadge,
          angle: { from: -12, to: 12 },
          scaleX: this.rustBadge.scaleX * 0.88,
          scaleY: this.rustBadge.scaleY * 0.88,
          duration: 180,
          yoyo: true
        });
      };
      const onRustScramble = () => {
        this.gearBoost = -8.5;
        this.rustEmitter.explode(14, this.scale.width * 0.72, this.scale.height * 0.48);
      };
      const onVaultUnlock = (accentColor) => {
        this.activeAccent = 5435548;
        this.targetBeamAngle = 0;
        this.targetBoltRetract = 1;
        this.gearBoost = 9;
        this.redrawBeamGlow(5435548, 0.95);
        this.pivotHalo.setFillStyle(5435548, 0.55);
        if (this.isRustedVisual) {
          this.rustEmitter.explode(34, this.rustBadge.x, this.rustBadge.y);
          this.rustBadge.setVisible(false);
        }
        this.sparkEmitter.setParticleTint([16769154, accentColor, 5435548]);
        this.sparkEmitter.explode(34, this.fulcrumBase.x, this.fulcrumBase.y);
        this.sparkEmitter.explode(20, this.leftBolt.x, this.leftBolt.y);
        this.sparkEmitter.explode(20, this.rightBolt.x, this.rightBolt.y);
      };
      const onVaultLoaded = (puzzle) => {
        this.isRustedVisual = puzzle.isRusted;
        this.targetBoltRetract = 0;
        this.targetBeamAngle = -7;
        this.activeAccent = puzzle.isRusted ? 14181682 : 16760399;
        this.redrawBeamGlow(this.activeAccent, 0.35);
        this.pivotHalo.setFillStyle(5759743, 0.24);
        this.rustBadge.setVisible(puzzle.isRusted);
        this.layout(this.scale.width, this.scale.height);
      };
      this.controller.on("tumblerTurn", onTumblerTurn);
      this.controller.on("bridgeLocked", onBridgeLocked);
      this.controller.on("errorClank", onErrorClank);
      this.controller.on("rustCrack", onRustCrack);
      this.controller.on("rustScramble", onRustScramble);
      this.controller.on("vaultUnlock", onVaultUnlock);
      this.controller.on("vaultLoaded", onVaultLoaded);
      this.unsubEvents.push(
        () => this.controller.off("tumblerTurn", onTumblerTurn),
        () => this.controller.off("bridgeLocked", onBridgeLocked),
        () => this.controller.off("errorClank", onErrorClank),
        () => this.controller.off("rustCrack", onRustCrack),
        () => this.controller.off("rustScramble", onRustScramble),
        () => this.controller.off("vaultUnlock", onVaultUnlock),
        () => this.controller.off("vaultLoaded", onVaultLoaded)
      );
    }
    redrawBeamGlow(color, alpha) {
      this.beamGlow.clear();
      this.beamGlow.fillStyle(color, alpha);
      this.beamGlow.fillRoundedRect(-248, -3, 496, 6, 3);
    }
    layout(w, h) {
      if (!this.bg) return;
      const cx = w * 0.5;
      const cy = h * 0.48;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(cx, h * 0.5).setScale(bgScale);
      const unit = Math.min(w / 1280, h / 720);
      const gearScale = Math.max(0.42, unit * 0.92);
      this.leftGearLarge.setPosition(cx - w * 0.28, cy + h * 0.02).setScale(gearScale);
      this.leftGearSmall.setPosition(cx - w * 0.16, cy - h * 0.14).setScale(gearScale * 0.58);
      this.rightGearLarge.setPosition(cx + w * 0.28, cy + h * 0.02).setScale(gearScale);
      this.rightGearSmall.setPosition(cx + w * 0.16, cy - h * 0.14).setScale(gearScale * 0.58);
      const fulcrumScale = Math.max(0.32, unit * 0.62);
      const pivotY = cy + h * 0.03;
      this.fulcrumBase.setPosition(cx, pivotY).setScale(fulcrumScale);
      this.pivotHalo.setPosition(cx, pivotY).setScale(Math.max(0.55, unit));
      const beamScale = Math.max(0.52, Math.min(1.15, w * 0.56 / 540));
      this.beamContainer.setPosition(cx, pivotY).setScale(beamScale);
      const boltScale = Math.max(0.28, unit * 0.52);
      const boltY = cy - h * 0.22;
      const retractPx = this.boltRetract * Math.max(46, w * 0.085);
      this.leftBolt.setPosition(cx - w * 0.24 - retractPx, boltY).setScale(boltScale);
      this.rightBolt.setPosition(cx + w * 0.24 + retractPx, boltY).setScale(boltScale);
      const rustScale = Math.max(0.22, unit * 0.34);
      this.rustBadge.setPosition(cx + w * 0.36, cy - h * 0.22).setScale(rustScale);
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      this.controller?.stepTime(dt);
      this.gearBoost *= Math.pow(0.06, dt);
      const baseSpeed = 0.22 + this.gearBoost;
      this.leftGearLarge.rotation += baseSpeed * dt;
      this.leftGearSmall.rotation -= baseSpeed * 1.65 * dt;
      this.rightGearLarge.rotation -= baseSpeed * dt;
      this.rightGearSmall.rotation += baseSpeed * 1.65 * dt;
      this.currentBeamAngle += (this.targetBeamAngle - this.currentBeamAngle) * Math.min(1, dt * 8);
      this.beamContainer.setAngle(this.currentBeamAngle);
      const pulse = 0.22 + 0.12 * Math.sin(_time * 4e-3);
      this.pivotHalo.setAlpha(pulse + (this.targetBoltRetract > 0 ? 0.28 : 0));
      const prevRetract = this.boltRetract;
      this.boltRetract += (this.targetBoltRetract - this.boltRetract) * Math.min(1, dt * 6.5);
      if (Math.abs(this.boltRetract - prevRetract) > 1e-3) {
        const w = this.scale.width;
        const cx = w * 0.5;
        const retractPx = this.boltRetract * Math.max(46, w * 0.085);
        this.leftBolt.x = cx - w * 0.24 - retractPx;
        this.rightBolt.x = cx + w * 0.24 + retractPx;
      }
    }
  };

  // src/ui/VaultUI.ts
  var VaultUI = class {
    root;
    controller;
    // Persistent DOM elements updated cleanly without rebuilding listeners unnecessarily
    hudBar;
    vaultVal;
    scoreVal;
    streakVal;
    speedVal;
    tutorialBtn;
    muteBtn;
    finishBtn;
    statusStrip;
    vaultStage;
    leftCard;
    leftPairText;
    leftSubnote;
    fulcrumSocket;
    fulcrumKicker;
    fulcrumTitle;
    fulcrumDesc;
    rightCard;
    rightHeaderBadge;
    tumblerDrum;
    prevSlot;
    currSlot;
    nextSlot;
    upBtn;
    downBtn;
    lockBtn;
    tumblerIdxLabel;
    bridgeTrayWrap;
    bridgeTrayHint;
    bridgeGrid;
    titleModal;
    titleBestBadge;
    titleTutorialToggle;
    startBtn;
    endModal;
    endStatsGrid;
    keepPlayingBtn;
    restartBtn;
    dragStartY = null;
    lastVaultNumber = -1;
    lastBridgeKey = "";
    constructor(root, controller) {
      this.root = root;
      this.controller = controller;
      this.buildDom();
      this.bindInputs();
      this.controller.on("change", (snap) => this.render(snap));
      this.render(this.controller.getSnapshot());
    }
    buildDom() {
      this.root.innerHTML = "";
      this.hudBar = document.createElement("header");
      this.hudBar.className = "hud-bar";
      const stats = document.createElement("div");
      stats.className = "hud-stats";
      stats.innerHTML = `
      <div class="gauge-pill"><span class="gauge-label">Vault</span><span class="gauge-val" id="hud-vault">#1</span></div>
      <div class="gauge-pill"><span class="gauge-label">Score</span><span class="gauge-val emerald" id="hud-score">0</span></div>
      <div class="gauge-pill"><span class="gauge-label">Streak</span><span class="gauge-val cyan" id="hud-streak">0</span></div>
      <div class="gauge-pill"><span class="gauge-label">Speed</span><span class="gauge-val" id="hud-speed">--</span></div>
    `;
      this.vaultVal = stats.querySelector("#hud-vault");
      this.scoreVal = stats.querySelector("#hud-score");
      this.streakVal = stats.querySelector("#hud-streak");
      this.speedVal = stats.querySelector("#hud-speed");
      const controls = document.createElement("div");
      controls.className = "hud-controls";
      this.tutorialBtn = document.createElement("button");
      this.tutorialBtn.type = "button";
      this.tutorialBtn.className = "brass-btn active";
      this.tutorialBtn.textContent = "Hints: ON";
      this.muteBtn = document.createElement("button");
      this.muteBtn.type = "button";
      this.muteBtn.className = "brass-btn";
      this.muteBtn.textContent = "Sound: ON";
      this.finishBtn = document.createElement("button");
      this.finishBtn.type = "button";
      this.finishBtn.className = "brass-btn";
      this.finishBtn.textContent = "Summary";
      controls.append(this.tutorialBtn, this.muteBtn, this.finishBtn);
      this.hudBar.append(stats, controls);
      this.statusStrip = document.createElement("div");
      this.statusStrip.className = "status-strip";
      this.vaultStage = document.createElement("main");
      this.vaultStage.className = "vault-stage";
      this.leftCard = document.createElement("section");
      this.leftCard.className = "cylinder-card";
      this.leftCard.innerHTML = `
      <div class="cylinder-header"><span>Left Cylinder</span><span>Anchor Pair</span></div>
      <div class="anchor-window">
        <div class="pair-text" id="left-pair">scalpel <span class="pair-colon">:</span> surgeon</div>
        <div class="pair-subnote" id="left-subnote">First term \u2192 Second term</div>
      </div>
    `;
      this.leftPairText = this.leftCard.querySelector("#left-pair");
      this.leftSubnote = this.leftCard.querySelector("#left-subnote");
      const fulcrumCol = document.createElement("div");
      fulcrumCol.className = "fulcrum-column";
      this.fulcrumSocket = document.createElement("div");
      this.fulcrumSocket.className = "fulcrum-socket";
      this.fulcrumSocket.innerHTML = `
      <div class="fulcrum-socket-kicker" id="fulcrum-kicker">Balance Fulcrum</div>
      <div class="fulcrum-socket-title" id="fulcrum-title">Select Bridge \u2193</div>
      <div class="fulcrum-socket-desc" id="fulcrum-desc">Lock relationship first</div>
    `;
      this.fulcrumKicker = this.fulcrumSocket.querySelector("#fulcrum-kicker");
      this.fulcrumTitle = this.fulcrumSocket.querySelector("#fulcrum-title");
      this.fulcrumDesc = this.fulcrumSocket.querySelector("#fulcrum-desc");
      fulcrumCol.append(this.fulcrumSocket);
      this.rightCard = document.createElement("section");
      this.rightCard.className = "cylinder-card";
      this.rightCard.innerHTML = `
      <div class="cylinder-header"><span>Right Tumbler</span><span id="right-badge">Same Order</span></div>
    `;
      this.rightHeaderBadge = this.rightCard.querySelector("#right-badge");
      const tumblerBody = document.createElement("div");
      tumblerBody.className = "tumbler-body";
      this.tumblerDrum = document.createElement("div");
      this.tumblerDrum.className = "tumbler-drum";
      this.prevSlot = document.createElement("div");
      this.prevSlot.className = "tumbler-slot ghost";
      this.currSlot = document.createElement("div");
      this.currSlot.className = "tumbler-slot current";
      this.nextSlot = document.createElement("div");
      this.nextSlot.className = "tumbler-slot ghost";
      this.tumblerDrum.append(this.prevSlot, this.currSlot, this.nextSlot);
      const arrows = document.createElement("div");
      arrows.className = "tumbler-arrows";
      this.upBtn = document.createElement("button");
      this.upBtn.type = "button";
      this.upBtn.className = "arrow-btn";
      this.upBtn.setAttribute("aria-label", "Rotate tumbler up");
      this.upBtn.textContent = "\u25B2";
      this.downBtn = document.createElement("button");
      this.downBtn.type = "button";
      this.downBtn.className = "arrow-btn";
      this.downBtn.setAttribute("aria-label", "Rotate tumbler down");
      this.downBtn.textContent = "\u25BC";
      arrows.append(this.upBtn, this.downBtn);
      tumblerBody.append(this.tumblerDrum, arrows);
      const lockRow = document.createElement("div");
      lockRow.className = "lock-action-row";
      this.tumblerIdxLabel = document.createElement("span");
      this.tumblerIdxLabel.className = "tumbler-index";
      this.tumblerIdxLabel.textContent = "Dial 1 / 5";
      this.lockBtn = document.createElement("button");
      this.lockBtn.type = "button";
      this.lockBtn.className = "brass-btn primary lock-btn";
      this.lockBtn.textContent = "Lock Tumbler";
      lockRow.append(this.tumblerIdxLabel, this.lockBtn);
      this.rightCard.append(tumblerBody, lockRow);
      this.vaultStage.append(this.leftCard, fulcrumCol, this.rightCard);
      this.bridgeTrayWrap = document.createElement("section");
      this.bridgeTrayWrap.className = "bridge-tray-wrap";
      this.bridgeTrayWrap.innerHTML = `
      <div class="bridge-tray-header">
        <span>Relationship Bridge Cards</span>
        <span id="bridge-tray-hint" class="desktop-only">Keys 1\u20138 \xB7 Arrows Rotate \xB7 Enter Lock</span>
      </div>
      <div class="bridge-grid" id="bridge-grid"></div>
    `;
      this.bridgeTrayHint = this.bridgeTrayWrap.querySelector("#bridge-tray-hint");
      this.bridgeGrid = this.bridgeTrayWrap.querySelector("#bridge-grid");
      this.root.append(this.hudBar, this.statusStrip, this.vaultStage, this.bridgeTrayWrap);
      this.titleModal = document.createElement("div");
      this.titleModal.className = "modal-overlay";
      this.titleModal.id = "title-overlay";
      this.titleModal.innerHTML = `
      <div class="vault-plaque">
        <div class="plaque-kicker">Brass Clockwork Word-Logic Vault</div>
        <h1 class="plaque-title">Analogy Vault Locksmith</h1>
        <p class="plaque-desc">Crack twin-cylinder brass vaults across 8 analogy types. Lock the hidden bridge on the balance fulcrum, then align the right tumbler in the exact same order.</p>
        <div class="plaque-steps">
          <div class="plaque-step">
            <strong>1. Lock the Bridge</strong>
            Study the Left Cylinder pair and snap its relationship card onto the fulcrum.
          </div>
          <div class="plaque-step">
            <strong>2. Match Exact Order</strong>
            Rotate the Right Tumbler to a matching pair\u2014watch out for reversed traps and rusted locks!
          </div>
        </div>
        <div id="title-best-badge" class="hint-chip" style="display:none;"></div>
        <div class="plaque-actions">
          <button type="button" class="brass-btn active" id="title-tutorial-btn">Tutorial Hints: ON</button>
          <button type="button" class="brass-btn primary" id="start-game-btn">Enter Vault</button>
        </div>
      </div>
    `;
      this.titleBestBadge = this.titleModal.querySelector("#title-best-badge");
      this.titleTutorialToggle = this.titleModal.querySelector("#title-tutorial-btn");
      this.startBtn = this.titleModal.querySelector("#start-game-btn");
      document.body.append(this.titleModal);
      this.endModal = document.createElement("div");
      this.endModal.className = "modal-overlay hidden";
      this.endModal.id = "end-overlay";
      this.endModal.innerHTML = `
      <div class="vault-plaque">
        <div class="plaque-kicker">Locksmith Shift Ledger</div>
        <h2 class="plaque-title">Vault Shift Complete</h2>
        <div class="plaque-stats-grid" id="end-stats-grid"></div>
        <div class="plaque-actions">
          <button type="button" class="brass-btn" id="keep-playing-btn">Keep Unlocking</button>
          <button type="button" class="brass-btn primary" id="restart-game-btn">New Shift</button>
        </div>
      </div>
    `;
      this.endStatsGrid = this.endModal.querySelector("#end-stats-grid");
      this.keepPlayingBtn = this.endModal.querySelector("#keep-playing-btn");
      this.restartBtn = this.endModal.querySelector("#restart-game-btn");
      document.body.append(this.endModal);
    }
    bindInputs() {
      this.startBtn.addEventListener("click", () => this.controller.startGame());
      this.titleTutorialToggle.addEventListener("click", () => this.controller.toggleTutorial());
      this.tutorialBtn.addEventListener("click", () => this.controller.toggleTutorial());
      this.muteBtn.addEventListener("click", () => this.controller.toggleMute());
      this.finishBtn.addEventListener("click", () => this.controller.endSession());
      this.keepPlayingBtn.addEventListener("click", () => this.controller.continueSession());
      this.restartBtn.addEventListener("click", () => this.controller.startGame());
      this.upBtn.addEventListener("click", () => this.controller.rotateTumbler(-1));
      this.downBtn.addEventListener("click", () => this.controller.rotateTumbler(1));
      this.prevSlot.addEventListener("click", () => this.controller.rotateTumbler(-1));
      this.nextSlot.addEventListener("click", () => this.controller.rotateTumbler(1));
      this.currSlot.addEventListener("click", () => this.controller.lockTumbler());
      this.lockBtn.addEventListener("click", () => this.controller.lockTumbler());
      this.tumblerDrum.addEventListener(
        "wheel",
        (ev) => {
          ev.preventDefault();
          if (Math.abs(ev.deltaY) < 4) return;
          this.controller.rotateTumbler(ev.deltaY > 0 ? 1 : -1);
        },
        { passive: false }
      );
      this.tumblerDrum.addEventListener("pointerdown", (ev) => {
        this.dragStartY = ev.clientY;
      });
      this.tumblerDrum.addEventListener("pointermove", (ev) => {
        if (this.dragStartY === null) return;
        const dy = ev.clientY - this.dragStartY;
        if (Math.abs(dy) >= 26) {
          this.controller.rotateTumbler(dy > 0 ? -1 : 1);
          this.dragStartY = ev.clientY;
        }
      });
      const clearDrag = () => {
        this.dragStartY = null;
      };
      this.tumblerDrum.addEventListener("pointerup", clearDrag);
      this.tumblerDrum.addEventListener("pointercancel", clearDrag);
      window.addEventListener("keydown", (ev) => {
        const snap = this.controller.getSnapshot();
        if (snap.screen === "title") {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            this.controller.startGame();
          }
          return;
        }
        if (snap.screen === "gameover") {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            this.controller.startGame();
          }
          return;
        }
        if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
          ev.preventDefault();
          this.controller.rotateTumbler(-1);
        } else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
          ev.preventDefault();
          this.controller.rotateTumbler(1);
        } else if (ev.key === "Enter" || ev.key === " ") {
          if (snap.step === "tumbler") {
            ev.preventDefault();
            this.controller.lockTumbler();
          }
        } else if (ev.key >= "1" && ev.key <= "8" && snap.step === "bridge" && snap.puzzle) {
          const idx = Number(ev.key) - 1;
          const typeId = snap.puzzle.bridgeOptions[idx];
          if (typeId) {
            ev.preventDefault();
            this.controller.selectBridge(typeId);
          }
        } else if (ev.key === "m" || ev.key === "M") {
          this.controller.toggleMute();
        } else if (ev.key === "t" || ev.key === "T") {
          this.controller.toggleTutorial();
        }
      });
    }
    render(snap) {
      this.titleModal.classList.toggle("hidden", snap.screen !== "title");
      this.endModal.classList.toggle("hidden", snap.screen !== "gameover");
      const gameplayVisible = snap.screen === "playing";
      this.root.style.visibility = gameplayVisible ? "visible" : "hidden";
      if (snap.highScore > 0) {
        this.titleBestBadge.style.display = "inline-flex";
        this.titleBestBadge.textContent = `Best Score: ${snap.highScore} \xB7 Best Streak: ${snap.bestStreak}`;
      } else {
        this.titleBestBadge.style.display = "none";
      }
      this.titleTutorialToggle.textContent = snap.tutorialMode ? "Tutorial Hints: ON" : "Tutorial Hints: OFF";
      this.titleTutorialToggle.classList.toggle("active", snap.tutorialMode);
      if (snap.screen === "gameover") {
        this.endStatsGrid.innerHTML = `
        <div class="plaque-stat"><div class="plaque-stat-label">Vaults Opened</div><div class="plaque-stat-val">${snap.vaultsOpened}</div></div>
        <div class="plaque-stat"><div class="plaque-stat-label">Score (Best ${snap.highScore})</div><div class="plaque-stat-val">${snap.score}</div></div>
        <div class="plaque-stat"><div class="plaque-stat-label">Best Streak</div><div class="plaque-stat-val">${snap.bestStreak}</div></div>
        <div class="plaque-stat"><div class="plaque-stat-label">Avg Speed</div><div class="plaque-stat-val">${snap.avgSpeedSec > 0 ? `${snap.avgSpeedSec}s` : "--"}</div></div>
      `;
      }
      this.tutorialBtn.textContent = snap.tutorialMode ? "Hints: ON" : "Hints: OFF";
      this.tutorialBtn.classList.toggle("active", snap.tutorialMode);
      this.muteBtn.textContent = snap.muted ? "Sound: OFF" : "Sound: ON";
      if (!snap.puzzle) return;
      const p = snap.puzzle;
      this.vaultVal.textContent = `#${p.vaultNumber}`;
      this.scoreVal.textContent = String(snap.score);
      this.streakVal.textContent = String(snap.streak);
      this.speedVal.textContent = snap.avgSpeedSec > 0 ? `${snap.avgSpeedSec}s/v` : "--";
      this.statusStrip.className = "status-strip";
      if (snap.feedbackKind === "error") this.statusStrip.classList.add("error");
      else if (snap.feedbackKind === "success") this.statusStrip.classList.add("success");
      else if (snap.feedbackKind === "rusted") this.statusStrip.classList.add("rusted");
      const chips = [];
      if (snap.tutorialMode) {
        const hintWord = snap.step === "bridge" ? p.tutorialHint : "Same Order";
        chips.push(`<span class="hint-chip">Hint: ${hintWord}</span>`);
      }
      if (p.isRusted) {
        chips.push(`<span class="rust-chip">Rusted ${p.rustStage}/${p.rustTotal}</span>`);
      }
      this.statusStrip.innerHTML = `${chips.join("")}<span>${snap.feedbackText}</span>`;
      this.leftPairText.innerHTML = `${p.leftPair.first} <span class="pair-colon">:</span> ${p.leftPair.second}`;
      this.leftSubnote.textContent = snap.step === "bridge" ? "Find the relationship bridge below" : "Match this exact order \u2192";
      this.leftCard.className = "cylinder-card";
      if (snap.step === "bridge") this.leftCard.classList.add("step-active");
      if (snap.step === "unlocking") this.leftCard.classList.add("locked-win");
      if (snap.selectedBridge) {
        const meta = ANALOGY_TYPES[snap.selectedBridge];
        this.fulcrumSocket.classList.add("locked");
        this.fulcrumKicker.textContent = "Bridge Locked";
        this.fulcrumTitle.textContent = meta.label;
        this.fulcrumDesc.textContent = meta.description;
      } else {
        this.fulcrumSocket.classList.remove("locked");
        this.fulcrumKicker.textContent = "Step 1 \xB7 Fulcrum";
        this.fulcrumTitle.textContent = "Select Bridge \u2193";
        this.fulcrumDesc.textContent = "Tap a card below to level scale";
      }
      this.rightCard.className = "cylinder-card";
      if (p.isRusted) this.rightCard.classList.add("rusted");
      if (snap.step === "tumbler") this.rightCard.classList.add("step-active");
      if (snap.step === "unlocking") this.rightCard.classList.add("locked-win");
      if (snap.step === "error_delay" && snap.selectedBridge) this.rightCard.classList.add("shake");
      this.rightHeaderBadge.textContent = p.isRusted ? `Rusted (${p.rustStage}/${p.rustTotal})` : "Match Order";
      const opts = p.rightOptions;
      const len = opts.length;
      const prevOpt = opts[(snap.tumblerIndex - 1 + len) % len];
      const currOpt = opts[snap.tumblerIndex];
      const nextOpt = opts[(snap.tumblerIndex + 1) % len];
      this.prevSlot.textContent = `${prevOpt.first} : ${prevOpt.second}`;
      this.currSlot.innerHTML = `<div class="pair-text">${currOpt.first} <span class="pair-colon">:</span> ${currOpt.second}</div>`;
      this.nextSlot.textContent = `${nextOpt.first} : ${nextOpt.second}`;
      const tumblerEnabled = snap.step === "tumbler";
      this.tumblerDrum.classList.toggle("disabled", snap.step === "bridge");
      this.upBtn.disabled = snap.step === "unlocking" || snap.step === "error_delay";
      this.downBtn.disabled = snap.step === "unlocking" || snap.step === "error_delay";
      this.lockBtn.disabled = !tumblerEnabled;
      this.lockBtn.textContent = p.isRusted && p.rustStage === 0 ? "Crack Rust (1/2)" : "Lock Tumbler";
      this.tumblerIdxLabel.textContent = `Dial ${snap.tumblerIndex + 1} / ${len}`;
      const bridgeKey = `${p.vaultNumber}:${p.bridgeOptions.join(",")}`;
      if (bridgeKey !== this.lastBridgeKey || p.vaultNumber !== this.lastVaultNumber) {
        this.lastBridgeKey = bridgeKey;
        this.lastVaultNumber = p.vaultNumber;
        this.bridgeGrid.innerHTML = "";
        p.bridgeOptions.forEach((typeId, i) => {
          const meta = ANALOGY_TYPES[typeId];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "bridge-card";
          btn.dataset.typeId = typeId;
          btn.style.setProperty("--card-accent", meta.accentHex);
          btn.innerHTML = `
          <div class="bridge-card-top">
            <span class="bridge-card-name">${meta.label}</span>
            <span class="bridge-card-key">${i + 1}</span>
          </div>
          <div class="bridge-card-desc">${meta.description}</div>
        `;
          btn.addEventListener("click", () => this.controller.selectBridge(typeId));
          this.bridgeGrid.append(btn);
        });
      }
      this.bridgeTrayHint.textContent = snap.step === "bridge" ? "Keys 1\u20138 Select Bridge" : "Arrows / Scroll Rotate \xB7 Enter Lock";
      const cardEls = this.bridgeGrid.querySelectorAll(".bridge-card");
      cardEls.forEach((btn) => {
        const tid = btn.dataset.typeId;
        btn.disabled = snap.step !== "bridge";
        btn.classList.toggle("selected", snap.selectedBridge === tid);
        btn.classList.toggle("wrong-flash", snap.wrongBridgeId === tid);
      });
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {
      });
    }
    const audio = new VaultAudio();
    void audio.init();
    const controller = new VaultController(audio);
    void controller.loadRecords();
    const vaultScene = new VaultScene();
    vaultScene.setController(controller);
    const container = document.getElementById("game-container");
    const uiRoot = document.getElementById("ui-root");
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#120f0c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [vaultScene]
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    new VaultUI(uiRoot, controller);
    let prevButtons = [];
    const pollGamepad = () => {
      const pads = navigator.getGamepads?.();
      const gp = pads ? pads[0] : null;
      if (gp) {
        const pressed = gp.buttons.map((b) => b.pressed);
        const justPressed = (idx) => pressed[idx] && !prevButtons[idx];
        const snap = controller.getSnapshot();
        if (snap.screen === "title" && (justPressed(0) || justPressed(9))) {
          controller.startGame();
        } else if (snap.screen === "playing") {
          if (justPressed(12)) controller.rotateTumbler(-1);
          if (justPressed(13)) controller.rotateTumbler(1);
          if (justPressed(0)) {
            if (snap.step === "tumbler") controller.lockTumbler();
          }
          if (justPressed(3)) controller.toggleTutorial();
        } else if (snap.screen === "gameover" && justPressed(0)) {
          controller.startGame();
        }
        prevButtons = pressed;
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
    window.game = {
      get state() {
        return controller.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          controller.stepTime(dt);
        }
      },
      pause() {
        controller.setPaused(true);
        phaserGame.scene.pause("VaultScene");
      },
      resume() {
        controller.setPaused(false);
        phaserGame.scene.resume("VaultScene");
      },
      startGame() {
        controller.startGame();
      },
      selectBridge(typeId) {
        controller.selectBridge(typeId);
      },
      rotateTumbler(delta) {
        controller.rotateTumbler(delta);
      },
      lockTumbler() {
        controller.lockTumbler();
      },
      toggleTutorial() {
        controller.toggleTutorial();
      },
      toggleMute() {
        controller.toggleMute();
      },
      endSession() {
        controller.endSession();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXlqbG0zUC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvYW5hbG9naWVzLnRzIiwgIi4uL3NyYy9nYW1lL1ZhdWx0Q29udHJvbGxlci50cyIsICIuLi9zcmMvc2NlbmUvVmF1bHRTY2VuZS50cyIsICIuLi9zcmMvdWkvVmF1bHRVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgVmF1bHRBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgVmF1bHRDb250cm9sbGVyIH0gZnJvbSAnLi9nYW1lL1ZhdWx0Q29udHJvbGxlcic7XG5pbXBvcnQgeyBWYXVsdFNjZW5lIH0gZnJvbSAnLi9zY2VuZS9WYXVsdFNjZW5lJztcbmltcG9ydCB7IFZhdWx0VUkgfSBmcm9tICcuL3VpL1ZhdWx0VUknO1xuaW1wb3J0IHR5cGUgeyBBbmFsb2d5VHlwZUlkIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEF3YWl0IG9mZmxpbmUgQGZvbnQtZmFjZSBmb250cyBzbyB0eXBvZ3JhcGh5IHJlbmRlcnMgY3Jpc3BseSBpbW1lZGlhdGVseVxuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgVmF1bHRBdWRpbygpO1xuICB2b2lkIGF1ZGlvLmluaXQoKTtcblxuICBjb25zdCBjb250cm9sbGVyID0gbmV3IFZhdWx0Q29udHJvbGxlcihhdWRpbyk7XG4gIHZvaWQgY29udHJvbGxlci5sb2FkUmVjb3JkcygpO1xuXG4gIGNvbnN0IHZhdWx0U2NlbmUgPSBuZXcgVmF1bHRTY2VuZSgpO1xuICB2YXVsdFNjZW5lLnNldENvbnRyb2xsZXIoY29udHJvbGxlcik7XG5cbiAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJykhO1xuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpITtcblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzEyMGYwYycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3ZhdWx0U2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgcGhhc2VyR2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBNb3VudCBkaWVnZXRpYyBicmFzcy12YXVsdCBVSVxuICBuZXcgVmF1bHRVSSh1aVJvb3QsIGNvbnRyb2xsZXIpO1xuXG4gIC8vIE9wdGlvbmFsIGhhcmR3YXJlIGdhbWVwYWQgcG9sbGluZyAoRC1wYWQgdXAvZG93biByb3RhdGVzIHR1bWJsZXIsIEEgbG9ja3MsIEIgdG9nZ2xlcyBoaW50cylcbiAgbGV0IHByZXZCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKSA9PiB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgY29uc3QgZ3AgPSBwYWRzID8gcGFkc1swXSA6IG51bGw7XG4gICAgaWYgKGdwKSB7XG4gICAgICBjb25zdCBwcmVzc2VkID0gZ3AuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gICAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4gcHJlc3NlZFtpZHhdICYmICFwcmV2QnV0dG9uc1tpZHhdO1xuICAgICAgY29uc3Qgc25hcCA9IGNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKTtcbiAgICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICAgIGNvbnRyb2xsZXIuc3RhcnRHYW1lKCk7XG4gICAgICB9IGVsc2UgaWYgKHNuYXAuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgaWYgKGp1c3RQcmVzc2VkKDEyKSkgY29udHJvbGxlci5yb3RhdGVUdW1ibGVyKC0xKTtcbiAgICAgICAgaWYgKGp1c3RQcmVzc2VkKDEzKSkgY29udHJvbGxlci5yb3RhdGVUdW1ibGVyKDEpO1xuICAgICAgICBpZiAoanVzdFByZXNzZWQoMCkpIHtcbiAgICAgICAgICBpZiAoc25hcC5zdGVwID09PSAndHVtYmxlcicpIGNvbnRyb2xsZXIubG9ja1R1bWJsZXIoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoanVzdFByZXNzZWQoMykpIGNvbnRyb2xsZXIudG9nZ2xlVHV0b3JpYWwoKTtcbiAgICAgIH0gZWxzZSBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYganVzdFByZXNzZWQoMCkpIHtcbiAgICAgICAgY29udHJvbGxlci5zdGFydEdhbWUoKTtcbiAgICAgIH1cbiAgICAgIHByZXZCdXR0b25zID0gcHJlc3NlZDtcbiAgICB9XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcblxuICAvLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgaGFuZGxlIGZvciBkZXRlcm1pbmlzdGljIHRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBjb250cm9sbGVyLnN0ZXBUaW1lKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgY29udHJvbGxlci5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgICBwaGFzZXJHYW1lLnNjZW5lLnBhdXNlKCdWYXVsdFNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBjb250cm9sbGVyLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICBwaGFzZXJHYW1lLnNjZW5lLnJlc3VtZSgnVmF1bHRTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgY29udHJvbGxlci5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdEJyaWRnZSh0eXBlSWQ6IEFuYWxvZ3lUeXBlSWQpIHtcbiAgICAgIGNvbnRyb2xsZXIuc2VsZWN0QnJpZGdlKHR5cGVJZCk7XG4gICAgfSxcbiAgICByb3RhdGVUdW1ibGVyKGRlbHRhOiBudW1iZXIpIHtcbiAgICAgIGNvbnRyb2xsZXIucm90YXRlVHVtYmxlcihkZWx0YSk7XG4gICAgfSxcbiAgICBsb2NrVHVtYmxlcigpIHtcbiAgICAgIGNvbnRyb2xsZXIubG9ja1R1bWJsZXIoKTtcbiAgICB9LFxuICAgIHRvZ2dsZVR1dG9yaWFsKCkge1xuICAgICAgY29udHJvbGxlci50b2dnbGVUdXRvcmlhbCgpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIGNvbnRyb2xsZXIudG9nZ2xlTXV0ZSgpO1xuICAgIH0sXG4gICAgZW5kU2Vzc2lvbigpIHtcbiAgICAgIGNvbnRyb2xsZXIuZW5kU2Vzc2lvbigpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAndHVtYmxlcl9jbGljaydcbiAgfCAnYnJpZGdlX3NuYXAnXG4gIHwgJ3ZhdWx0X3VubG9jaydcbiAgfCAnZXJyb3JfY2xhbmsnXG4gIHwgJ3J1c3RfY3JhY2snXG4gIHwgJ3J1c3Rfc2NyYW1ibGUnO1xuXG5leHBvcnQgY2xhc3MgVmF1bHRBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMjgsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2FuYWxvZ3lfdmF1bHRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby92YXVsdF9iZ20ubXAzJyxcbiAgICAgIHR1bWJsZXJfY2xpY2s6ICdhc3NldHMvYXVkaW8vdHVtYmxlcl9jbGljay53YXYnLFxuICAgICAgYnJpZGdlX3NuYXA6ICdhc3NldHMvYXVkaW8vYnJpZGdlX3NuYXAud2F2JyxcbiAgICAgIHZhdWx0X3VubG9jazogJ2Fzc2V0cy9hdWRpby92YXVsdF91bmxvY2sud2F2JyxcbiAgICAgIGVycm9yX2NsYW5rOiAnYXNzZXRzL2F1ZGlvL2Vycm9yX2NsYW5rLndhdicsXG4gICAgICBydXN0X2NyYWNrOiAnYXNzZXRzL2F1ZGlvL3J1c3RfY3JhY2sud2F2JyxcbiAgICAgIHJ1c3Rfc2NyYW1ibGU6ICdhc3NldHMvYXVkaW8vcnVzdF9zY3JhbWJsZS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5U2Z4KGtleTogU2Z4S2V5LCByYXRlID0gMS4wKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwge1xuICAgICAgcmF0ZSxcbiAgICAgIGppdHRlcjoga2V5ID09PSAndHVtYmxlcl9jbGljaycgPyAwLjA1IDogMC4wMixcbiAgICAgIG1pbkdhcE1zOiBrZXkgPT09ICd0dW1ibGVyX2NsaWNrJyA/IDM1IDogODAsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSAhdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgICB0aGlzLm1hbmFnZXIuc2V0TXV0ZWQobmV4dCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IHR5cGUgeyBBbmFsb2d5VHlwZUlkLCBBbmFsb2d5VHlwZU1ldGEsIFR1bWJsZXJPcHRpb24sIFZhdWx0UHV6emxlLCBXb3JkUGFpciB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEFOQUxPR1lfVFlQRVM6IFJlY29yZDxBbmFsb2d5VHlwZUlkLCBBbmFsb2d5VHlwZU1ldGE+ID0ge1xuICB0b29sX3VzZXI6IHtcbiAgICBpZDogJ3Rvb2xfdXNlcicsXG4gICAgbGFiZWw6ICdUb29sIDogVXNlcicsXG4gICAgc2hvcnRMYWJlbDogJ1Rvb2wgOiBVc2VyJyxcbiAgICBkZXNjcmlwdGlvbjogJ0luc3RydW1lbnQgdXNlZCBieSBhIHByb2Zlc3Npb25hbCcsXG4gICAgZGlyZWN0aW9uYWw6IHRydWUsXG4gICAgYWNjZW50SGV4OiAnI2ZmYmU0ZicsXG4gICAgYWNjZW50Q29sb3I6IDB4ZmZiZTRmLFxuICB9LFxuICBwYXJ0X3dob2xlOiB7XG4gICAgaWQ6ICdwYXJ0X3dob2xlJyxcbiAgICBsYWJlbDogJ1BhcnQgOiBXaG9sZScsXG4gICAgc2hvcnRMYWJlbDogJ1BhcnQgOiBXaG9sZScsXG4gICAgZGVzY3JpcHRpb246ICdDb21wb25lbnQgYmVsb25naW5nIHRvIGEgbGFyZ2VyIHdob2xlJyxcbiAgICBkaXJlY3Rpb25hbDogdHJ1ZSxcbiAgICBhY2NlbnRIZXg6ICcjZjVhNjQyJyxcbiAgICBhY2NlbnRDb2xvcjogMHhmNWE2NDIsXG4gIH0sXG4gIGNhdXNlX2VmZmVjdDoge1xuICAgIGlkOiAnY2F1c2VfZWZmZWN0JyxcbiAgICBsYWJlbDogJ0NhdXNlIDogRWZmZWN0JyxcbiAgICBzaG9ydExhYmVsOiAnQ2F1c2UgOiBFZmZlY3QnLFxuICAgIGRlc2NyaXB0aW9uOiAnQWN0aW9uIG9yIGV2ZW50IHRoYXQgcHJvZHVjZXMgYSByZXN1bHQnLFxuICAgIGRpcmVjdGlvbmFsOiB0cnVlLFxuICAgIGFjY2VudEhleDogJyNmZjhhNWMnLFxuICAgIGFjY2VudENvbG9yOiAweGZmOGE1YyxcbiAgfSxcbiAgZGVncmVlOiB7XG4gICAgaWQ6ICdkZWdyZWUnLFxuICAgIGxhYmVsOiAnRGVncmVlIDogSW50ZW5zaXR5JyxcbiAgICBzaG9ydExhYmVsOiAnRGVncmVlJyxcbiAgICBkZXNjcmlwdGlvbjogJ01pbGRlciBmb3JtIHNjYWxpbmcgdG8gYW4gZXh0cmVtZScsXG4gICAgZGlyZWN0aW9uYWw6IHRydWUsXG4gICAgYWNjZW50SGV4OiAnIzU3ZTJmZicsXG4gICAgYWNjZW50Q29sb3I6IDB4NTdlMmZmLFxuICB9LFxuICBmdW5jdGlvbjoge1xuICAgIGlkOiAnZnVuY3Rpb24nLFxuICAgIGxhYmVsOiAnRnVuY3Rpb24gOiBQdXJwb3NlJyxcbiAgICBzaG9ydExhYmVsOiAnRnVuY3Rpb24nLFxuICAgIGRlc2NyaXB0aW9uOiAnT2JqZWN0IHBhaXJlZCB3aXRoIHdoYXQgaXQgbWVhc3VyZXMgb3IgZG9lcycsXG4gICAgZGlyZWN0aW9uYWw6IHRydWUsXG4gICAgYWNjZW50SGV4OiAnIzRiZTNjMScsXG4gICAgYWNjZW50Q29sb3I6IDB4NGJlM2MxLFxuICB9LFxuICBhbnRvbnltOiB7XG4gICAgaWQ6ICdhbnRvbnltJyxcbiAgICBsYWJlbDogJ0FudG9ueW0nLFxuICAgIHNob3J0TGFiZWw6ICdBbnRvbnltJyxcbiAgICBkZXNjcmlwdGlvbjogJ1dvcmRzIHdpdGggb3Bwb3NpdGUgbWVhbmluZ3MnLFxuICAgIGRpcmVjdGlvbmFsOiBmYWxzZSxcbiAgICBhY2NlbnRIZXg6ICcjZmY3ZmE4JyxcbiAgICBhY2NlbnRDb2xvcjogMHhmZjdmYTgsXG4gIH0sXG4gIHN5bm9ueW06IHtcbiAgICBpZDogJ3N5bm9ueW0nLFxuICAgIGxhYmVsOiAnU3lub255bScsXG4gICAgc2hvcnRMYWJlbDogJ1N5bm9ueW0nLFxuICAgIGRlc2NyaXB0aW9uOiAnV29yZHMgd2l0aCBuZWFybHkgdGhlIHNhbWUgbWVhbmluZycsXG4gICAgZGlyZWN0aW9uYWw6IGZhbHNlLFxuICAgIGFjY2VudEhleDogJyM1MmYwOWMnLFxuICAgIGFjY2VudENvbG9yOiAweDUyZjA5YyxcbiAgfSxcbiAgY2F0ZWdvcnlfZXhhbXBsZToge1xuICAgIGlkOiAnY2F0ZWdvcnlfZXhhbXBsZScsXG4gICAgbGFiZWw6ICdDYXRlZ29yeSA6IEV4YW1wbGUnLFxuICAgIHNob3J0TGFiZWw6ICdDYXRlZ29yeScsXG4gICAgZGVzY3JpcHRpb246ICdCcm9hZCBjbGFzcyBwYWlyZWQgd2l0aCBhIHNwZWNpZmljIG1lbWJlcicsXG4gICAgZGlyZWN0aW9uYWw6IHRydWUsXG4gICAgYWNjZW50SGV4OiAnI2M3YTRmZicsXG4gICAgYWNjZW50Q29sb3I6IDB4YzdhNGZmLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IEFMTF9BTkFMT0dZX1RZUEVfSURTOiBBbmFsb2d5VHlwZUlkW10gPSBbXG4gICd0b29sX3VzZXInLFxuICAncGFydF93aG9sZScsXG4gICdjYXVzZV9lZmZlY3QnLFxuICAnZGVncmVlJyxcbiAgJ2Z1bmN0aW9uJyxcbiAgJ2FudG9ueW0nLFxuICAnc3lub255bScsXG4gICdjYXRlZ29yeV9leGFtcGxlJyxcbl07XG5cbmV4cG9ydCBjb25zdCBXT1JEX1BBSVJfQkFOSzogV29yZFBhaXJbXSA9IFtcbiAgLy8gMS4gVG9vbCA6IFVzZXJcbiAgeyBmaXJzdDogJ3NjYWxwZWwnLCBzZWNvbmQ6ICdzdXJnZW9uJywgdHlwZTogJ3Rvb2xfdXNlcicsIGhpbnQ6ICdJbnN0cnVtZW50JyB9LFxuICB7IGZpcnN0OiAnYnJ1c2gnLCBzZWNvbmQ6ICdwYWludGVyJywgdHlwZTogJ3Rvb2xfdXNlcicsIGhpbnQ6ICdJbnN0cnVtZW50JyB9LFxuICB7IGZpcnN0OiAndGVsZXNjb3BlJywgc2Vjb25kOiAnYXN0cm9ub21lcicsIHR5cGU6ICd0b29sX3VzZXInLCBoaW50OiAnSW5zdHJ1bWVudCcgfSxcbiAgeyBmaXJzdDogJ2dhdmVsJywgc2Vjb25kOiAnanVkZ2UnLCB0eXBlOiAndG9vbF91c2VyJywgaGludDogJ0luc3RydW1lbnQnIH0sXG4gIHsgZmlyc3Q6ICdzdGV0aG9zY29wZScsIHNlY29uZDogJ3BoeXNpY2lhbicsIHR5cGU6ICd0b29sX3VzZXInLCBoaW50OiAnSW5zdHJ1bWVudCcgfSxcbiAgeyBmaXJzdDogJ2NoaXNlbCcsIHNlY29uZDogJ3NjdWxwdG9yJywgdHlwZTogJ3Rvb2xfdXNlcicsIGhpbnQ6ICdJbnN0cnVtZW50JyB9LFxuICB7IGZpcnN0OiAnYW52aWwnLCBzZWNvbmQ6ICdibGFja3NtaXRoJywgdHlwZTogJ3Rvb2xfdXNlcicsIGhpbnQ6ICdJbnN0cnVtZW50JyB9LFxuICB7IGZpcnN0OiAnYmF0b24nLCBzZWNvbmQ6ICdjb25kdWN0b3InLCB0eXBlOiAndG9vbF91c2VyJywgaGludDogJ0luc3RydW1lbnQnIH0sXG4gIHsgZmlyc3Q6ICd0cm93ZWwnLCBzZWNvbmQ6ICdnYXJkZW5lcicsIHR5cGU6ICd0b29sX3VzZXInLCBoaW50OiAnSW5zdHJ1bWVudCcgfSxcbiAgeyBmaXJzdDogJ3NleHRhbnQnLCBzZWNvbmQ6ICduYXZpZ2F0b3InLCB0eXBlOiAndG9vbF91c2VyJywgaGludDogJ0luc3RydW1lbnQnIH0sXG4gIHsgZmlyc3Q6ICd3cmVuY2gnLCBzZWNvbmQ6ICdtZWNoYW5pYycsIHR5cGU6ICd0b29sX3VzZXInLCBoaW50OiAnSW5zdHJ1bWVudCcgfSxcblxuICAvLyAyLiBQYXJ0IDogV2hvbGVcbiAgeyBmaXJzdDogJ3BldGFsJywgc2Vjb25kOiAnZmxvd2VyJywgdHlwZTogJ3BhcnRfd2hvbGUnLCBoaW50OiAnUGllY2UnIH0sXG4gIHsgZmlyc3Q6ICdzcG9rZScsIHNlY29uZDogJ3doZWVsJywgdHlwZTogJ3BhcnRfd2hvbGUnLCBoaW50OiAnUGllY2UnIH0sXG4gIHsgZmlyc3Q6ICdzdGFuemEnLCBzZWNvbmQ6ICdwb2VtJywgdHlwZTogJ3BhcnRfd2hvbGUnLCBoaW50OiAnUGllY2UnIH0sXG4gIHsgZmlyc3Q6ICdjaGFwdGVyJywgc2Vjb25kOiAnbm92ZWwnLCB0eXBlOiAncGFydF93aG9sZScsIGhpbnQ6ICdQaWVjZScgfSxcbiAgeyBmaXJzdDogJ3J1bmcnLCBzZWNvbmQ6ICdsYWRkZXInLCB0eXBlOiAncGFydF93aG9sZScsIGhpbnQ6ICdQaWVjZScgfSxcbiAgeyBmaXJzdDogJ2NvbnN0ZWxsYXRpb24nLCBzZWNvbmQ6ICdnYWxheHknLCB0eXBlOiAncGFydF93aG9sZScsIGhpbnQ6ICdQaWVjZScgfSxcbiAgeyBmaXJzdDogJ251Y2xldXMnLCBzZWNvbmQ6ICdjZWxsJywgdHlwZTogJ3BhcnRfd2hvbGUnLCBoaW50OiAnUGllY2UnIH0sXG4gIHsgZmlyc3Q6ICdhcmNoJywgc2Vjb25kOiAnYnJpZGdlJywgdHlwZTogJ3BhcnRfd2hvbGUnLCBoaW50OiAnUGllY2UnIH0sXG4gIHsgZmlyc3Q6ICdwZW5kdWx1bScsIHNlY29uZDogJ2Nsb2NrJywgdHlwZTogJ3BhcnRfd2hvbGUnLCBoaW50OiAnUGllY2UnIH0sXG4gIHsgZmlyc3Q6ICdodWxsJywgc2Vjb25kOiAnc2hpcCcsIHR5cGU6ICdwYXJ0X3dob2xlJywgaGludDogJ1BpZWNlJyB9LFxuICB7IGZpcnN0OiAnYmxhZGUnLCBzZWNvbmQ6ICd0dXJiaW5lJywgdHlwZTogJ3BhcnRfd2hvbGUnLCBoaW50OiAnUGllY2UnIH0sXG5cbiAgLy8gMy4gQ2F1c2UgOiBFZmZlY3RcbiAgeyBmaXJzdDogJ3NwYXJrJywgc2Vjb25kOiAnZmlyZScsIHR5cGU6ICdjYXVzZV9lZmZlY3QnLCBoaW50OiAnVHJpZ2dlcicgfSxcbiAgeyBmaXJzdDogJ2Ryb3VnaHQnLCBzZWNvbmQ6ICdmYW1pbmUnLCB0eXBlOiAnY2F1c2VfZWZmZWN0JywgaGludDogJ1RyaWdnZXInIH0sXG4gIHsgZmlyc3Q6ICdmcmljdGlvbicsIHNlY29uZDogJ2hlYXQnLCB0eXBlOiAnY2F1c2VfZWZmZWN0JywgaGludDogJ1RyaWdnZXInIH0sXG4gIHsgZmlyc3Q6ICdlYXJ0aHF1YWtlJywgc2Vjb25kOiAndHN1bmFtaScsIHR5cGU6ICdjYXVzZV9lZmZlY3QnLCBoaW50OiAnVHJpZ2dlcicgfSxcbiAgeyBmaXJzdDogJ3ZpcnVzJywgc2Vjb25kOiAnaW5mZWN0aW9uJywgdHlwZTogJ2NhdXNlX2VmZmVjdCcsIGhpbnQ6ICdUcmlnZ2VyJyB9LFxuICB7IGZpcnN0OiAnZXJvc2lvbicsIHNlY29uZDogJ2NhbnlvbicsIHR5cGU6ICdjYXVzZV9lZmZlY3QnLCBoaW50OiAnVHJpZ2dlcicgfSxcbiAgeyBmaXJzdDogJ25lZ2xpZ2VuY2UnLCBzZWNvbmQ6ICdhY2NpZGVudCcsIHR5cGU6ICdjYXVzZV9lZmZlY3QnLCBoaW50OiAnVHJpZ2dlcicgfSxcbiAgeyBmaXJzdDogJ2dyYXZpdHknLCBzZWNvbmQ6ICdvcmJpdCcsIHR5cGU6ICdjYXVzZV9lZmZlY3QnLCBoaW50OiAnVHJpZ2dlcicgfSxcbiAgeyBmaXJzdDogJ3ByYWN0aWNlJywgc2Vjb25kOiAnbWFzdGVyeScsIHR5cGU6ICdjYXVzZV9lZmZlY3QnLCBoaW50OiAnVHJpZ2dlcicgfSxcbiAgeyBmaXJzdDogJ21vaXN0dXJlJywgc2Vjb25kOiAncnVzdCcsIHR5cGU6ICdjYXVzZV9lZmZlY3QnLCBoaW50OiAnVHJpZ2dlcicgfSxcbiAgeyBmaXJzdDogJ2Zyb3N0Jywgc2Vjb25kOiAnd2l0aGVyJywgdHlwZTogJ2NhdXNlX2VmZmVjdCcsIGhpbnQ6ICdUcmlnZ2VyJyB9LFxuXG4gIC8vIDQuIERlZ3JlZSAvIEludGVuc2l0eVxuICB7IGZpcnN0OiAnZHJpenpsZScsIHNlY29uZDogJ2Rvd25wb3VyJywgdHlwZTogJ2RlZ3JlZScsIGhpbnQ6ICdJbnRlbnNpdHknIH0sXG4gIHsgZmlyc3Q6ICdicmVlemUnLCBzZWNvbmQ6ICdodXJyaWNhbmUnLCB0eXBlOiAnZGVncmVlJywgaGludDogJ0ludGVuc2l0eScgfSxcbiAgeyBmaXJzdDogJ2NodWNrbGUnLCBzZWNvbmQ6ICdyb2FyJywgdHlwZTogJ2RlZ3JlZScsIGhpbnQ6ICdJbnRlbnNpdHknIH0sXG4gIHsgZmlyc3Q6ICd3YXJtJywgc2Vjb25kOiAnc2NvcmNoaW5nJywgdHlwZTogJ2RlZ3JlZScsIGhpbnQ6ICdJbnRlbnNpdHknIH0sXG4gIHsgZmlyc3Q6ICdjaGlsbHknLCBzZWNvbmQ6ICdmcmlnaWQnLCB0eXBlOiAnZGVncmVlJywgaGludDogJ0ludGVuc2l0eScgfSxcbiAgeyBmaXJzdDogJ2Fubm95ZWQnLCBzZWNvbmQ6ICdmdXJpb3VzJywgdHlwZTogJ2RlZ3JlZScsIGhpbnQ6ICdJbnRlbnNpdHknIH0sXG4gIHsgZmlyc3Q6ICdwZWJibGUnLCBzZWNvbmQ6ICdib3VsZGVyJywgdHlwZTogJ2RlZ3JlZScsIGhpbnQ6ICdJbnRlbnNpdHknIH0sXG4gIHsgZmlyc3Q6ICd3aGlzcGVyJywgc2Vjb25kOiAnYmVsbG93JywgdHlwZTogJ2RlZ3JlZScsIGhpbnQ6ICdJbnRlbnNpdHknIH0sXG4gIHsgZmlyc3Q6ICdqb2cnLCBzZWNvbmQ6ICdzcHJpbnQnLCB0eXBlOiAnZGVncmVlJywgaGludDogJ0ludGVuc2l0eScgfSxcbiAgeyBmaXJzdDogJ3JpcHBsZScsIHNlY29uZDogJ3RpZGFsIHdhdmUnLCB0eXBlOiAnZGVncmVlJywgaGludDogJ0ludGVuc2l0eScgfSxcbiAgeyBmaXJzdDogJ3NpcCcsIHNlY29uZDogJ2d1bHAnLCB0eXBlOiAnZGVncmVlJywgaGludDogJ0ludGVuc2l0eScgfSxcblxuICAvLyA1LiBGdW5jdGlvbiAvIFB1cnBvc2VcbiAgeyBmaXJzdDogJ3RoZXJtb21ldGVyJywgc2Vjb25kOiAndGVtcGVyYXR1cmUnLCB0eXBlOiAnZnVuY3Rpb24nLCBoaW50OiAnUHVycG9zZScgfSxcbiAgeyBmaXJzdDogJ2NvbXBhc3MnLCBzZWNvbmQ6ICdkaXJlY3Rpb24nLCB0eXBlOiAnZnVuY3Rpb24nLCBoaW50OiAnUHVycG9zZScgfSxcbiAgeyBmaXJzdDogJ2Jhcm9tZXRlcicsIHNlY29uZDogJ3ByZXNzdXJlJywgdHlwZTogJ2Z1bmN0aW9uJywgaGludDogJ1B1cnBvc2UnIH0sXG4gIHsgZmlyc3Q6ICdhbmNob3InLCBzZWNvbmQ6ICdzdGFiaWxpdHknLCB0eXBlOiAnZnVuY3Rpb24nLCBoaW50OiAnUHVycG9zZScgfSxcbiAgeyBmaXJzdDogJ3NoaWVsZCcsIHNlY29uZDogJ3Byb3RlY3Rpb24nLCB0eXBlOiAnZnVuY3Rpb24nLCBoaW50OiAnUHVycG9zZScgfSxcbiAgeyBmaXJzdDogJ3NpZXZlJywgc2Vjb25kOiAnZmlsdGVyaW5nJywgdHlwZTogJ2Z1bmN0aW9uJywgaGludDogJ1B1cnBvc2UnIH0sXG4gIHsgZmlyc3Q6ICdnbG9zc2FyeScsIHNlY29uZDogJ2RlZmluaXRpb25zJywgdHlwZTogJ2Z1bmN0aW9uJywgaGludDogJ1B1cnBvc2UnIH0sXG4gIHsgZmlyc3Q6ICdsaWdodGhvdXNlJywgc2Vjb25kOiAnZ3VpZGFuY2UnLCB0eXBlOiAnZnVuY3Rpb24nLCBoaW50OiAnUHVycG9zZScgfSxcbiAgeyBmaXJzdDogJ29kb21ldGVyJywgc2Vjb25kOiAnZGlzdGFuY2UnLCB0eXBlOiAnZnVuY3Rpb24nLCBoaW50OiAnUHVycG9zZScgfSxcbiAgeyBmaXJzdDogJ3ByaXNtJywgc2Vjb25kOiAncmVmcmFjdGlvbicsIHR5cGU6ICdmdW5jdGlvbicsIGhpbnQ6ICdQdXJwb3NlJyB9LFxuICB7IGZpcnN0OiAnZnVybmFjZScsIHNlY29uZDogJ2hlYXRpbmcnLCB0eXBlOiAnZnVuY3Rpb24nLCBoaW50OiAnUHVycG9zZScgfSxcblxuICAvLyA2LiBBbnRvbnltXG4gIHsgZmlyc3Q6ICdzY2FyY2UnLCBzZWNvbmQ6ICdhYnVuZGFudCcsIHR5cGU6ICdhbnRvbnltJywgaGludDogJ09wcG9zaXRlJyB9LFxuICB7IGZpcnN0OiAnZnJhZ2lsZScsIHNlY29uZDogJ3N0dXJkeScsIHR5cGU6ICdhbnRvbnltJywgaGludDogJ09wcG9zaXRlJyB9LFxuICB7IGZpcnN0OiAnYW5jaWVudCcsIHNlY29uZDogJ21vZGVybicsIHR5cGU6ICdhbnRvbnltJywgaGludDogJ09wcG9zaXRlJyB9LFxuICB7IGZpcnN0OiAnb3BhcXVlJywgc2Vjb25kOiAndHJhbnNwYXJlbnQnLCB0eXBlOiAnYW50b255bScsIGhpbnQ6ICdPcHBvc2l0ZScgfSxcbiAgeyBmaXJzdDogJ2NhdXRpb3VzJywgc2Vjb25kOiAncmVja2xlc3MnLCB0eXBlOiAnYW50b255bScsIGhpbnQ6ICdPcHBvc2l0ZScgfSxcbiAgeyBmaXJzdDogJ2V4cGFuZCcsIHNlY29uZDogJ2NvbnRyYWN0JywgdHlwZTogJ2FudG9ueW0nLCBoaW50OiAnT3Bwb3NpdGUnIH0sXG4gIHsgZmlyc3Q6ICdodW1ibGUnLCBzZWNvbmQ6ICdhcnJvZ2FudCcsIHR5cGU6ICdhbnRvbnltJywgaGludDogJ09wcG9zaXRlJyB9LFxuICB7IGZpcnN0OiAndml2aWQnLCBzZWNvbmQ6ICdmYWRlZCcsIHR5cGU6ICdhbnRvbnltJywgaGludDogJ09wcG9zaXRlJyB9LFxuICB7IGZpcnN0OiAnYXNjZW5kJywgc2Vjb25kOiAnZGVzY2VuZCcsIHR5cGU6ICdhbnRvbnltJywgaGludDogJ09wcG9zaXRlJyB9LFxuICB7IGZpcnN0OiAncGVybWFuZW50Jywgc2Vjb25kOiAndGVtcG9yYXJ5JywgdHlwZTogJ2FudG9ueW0nLCBoaW50OiAnT3Bwb3NpdGUnIH0sXG4gIHsgZmlyc3Q6ICdjaGFvcycsIHNlY29uZDogJ29yZGVyJywgdHlwZTogJ2FudG9ueW0nLCBoaW50OiAnT3Bwb3NpdGUnIH0sXG5cbiAgLy8gNy4gU3lub255bVxuICB7IGZpcnN0OiAndHJhbnF1aWwnLCBzZWNvbmQ6ICdwZWFjZWZ1bCcsIHR5cGU6ICdzeW5vbnltJywgaGludDogJ0FsaWtlJyB9LFxuICB7IGZpcnN0OiAnc3dpZnQnLCBzZWNvbmQ6ICdyYXBpZCcsIHR5cGU6ICdzeW5vbnltJywgaGludDogJ0FsaWtlJyB9LFxuICB7IGZpcnN0OiAna2VlbicsIHNlY29uZDogJ3NoYXJwJywgdHlwZTogJ3N5bm9ueW0nLCBoaW50OiAnQWxpa2UnIH0sXG4gIHsgZmlyc3Q6ICdwZWN1bGlhcicsIHNlY29uZDogJ3VudXN1YWwnLCB0eXBlOiAnc3lub255bScsIGhpbnQ6ICdBbGlrZScgfSxcbiAgeyBmaXJzdDogJ3Jlc2lsaWVudCcsIHNlY29uZDogJ3RvdWdoJywgdHlwZTogJ3N5bm9ueW0nLCBoaW50OiAnQWxpa2UnIH0sXG4gIHsgZmlyc3Q6ICdsdW1pbm91cycsIHNlY29uZDogJ3JhZGlhbnQnLCB0eXBlOiAnc3lub255bScsIGhpbnQ6ICdBbGlrZScgfSxcbiAgeyBmaXJzdDogJ3JlbHVjdGFudCcsIHNlY29uZDogJ2hlc2l0YW50JywgdHlwZTogJ3N5bm9ueW0nLCBoaW50OiAnQWxpa2UnIH0sXG4gIHsgZmlyc3Q6ICd2YXN0Jywgc2Vjb25kOiAnaW1tZW5zZScsIHR5cGU6ICdzeW5vbnltJywgaGludDogJ0FsaWtlJyB9LFxuICB7IGZpcnN0OiAnY2xldmVyJywgc2Vjb25kOiAnaW5nZW5pb3VzJywgdHlwZTogJ3N5bm9ueW0nLCBoaW50OiAnQWxpa2UnIH0sXG4gIHsgZmlyc3Q6ICd3ZWFyeScsIHNlY29uZDogJ2V4aGF1c3RlZCcsIHR5cGU6ICdzeW5vbnltJywgaGludDogJ0FsaWtlJyB9LFxuICB7IGZpcnN0OiAncHJlY2lzZScsIHNlY29uZDogJ2V4YWN0JywgdHlwZTogJ3N5bm9ueW0nLCBoaW50OiAnQWxpa2UnIH0sXG5cbiAgLy8gOC4gQ2F0ZWdvcnkgOiBFeGFtcGxlXG4gIHsgZmlyc3Q6ICdtYW1tYWwnLCBzZWNvbmQ6ICd3aGFsZScsIHR5cGU6ICdjYXRlZ29yeV9leGFtcGxlJywgaGludDogJ0dyb3VwJyB9LFxuICB7IGZpcnN0OiAncmVwdGlsZScsIHNlY29uZDogJ2lndWFuYScsIHR5cGU6ICdjYXRlZ29yeV9leGFtcGxlJywgaGludDogJ0dyb3VwJyB9LFxuICB7IGZpcnN0OiAnbWV0YWwnLCBzZWNvbmQ6ICdjb3BwZXInLCB0eXBlOiAnY2F0ZWdvcnlfZXhhbXBsZScsIGhpbnQ6ICdHcm91cCcgfSxcbiAgeyBmaXJzdDogJ3BvbHlnb24nLCBzZWNvbmQ6ICdoZXhhZ29uJywgdHlwZTogJ2NhdGVnb3J5X2V4YW1wbGUnLCBoaW50OiAnR3JvdXAnIH0sXG4gIHsgZmlyc3Q6ICdjaXRydXMnLCBzZWNvbmQ6ICd0YW5nZXJpbmUnLCB0eXBlOiAnY2F0ZWdvcnlfZXhhbXBsZScsIGhpbnQ6ICdHcm91cCcgfSxcbiAgeyBmaXJzdDogJ2dlbXN0b25lJywgc2Vjb25kOiAnZW1lcmFsZCcsIHR5cGU6ICdjYXRlZ29yeV9leGFtcGxlJywgaGludDogJ0dyb3VwJyB9LFxuICB7IGZpcnN0OiAnY3VycmVuY3knLCBzZWNvbmQ6ICdldXJvJywgdHlwZTogJ2NhdGVnb3J5X2V4YW1wbGUnLCBoaW50OiAnR3JvdXAnIH0sXG4gIHsgZmlyc3Q6ICdwbGFuZXQnLCBzZWNvbmQ6ICduZXB0dW5lJywgdHlwZTogJ2NhdGVnb3J5X2V4YW1wbGUnLCBoaW50OiAnR3JvdXAnIH0sXG4gIHsgZmlyc3Q6ICdoZXJiJywgc2Vjb25kOiAncm9zZW1hcnknLCB0eXBlOiAnY2F0ZWdvcnlfZXhhbXBsZScsIGhpbnQ6ICdHcm91cCcgfSxcbiAgeyBmaXJzdDogJ2NvbnN0ZWxsYXRpb24nLCBzZWNvbmQ6ICdvcmlvbicsIHR5cGU6ICdjYXRlZ29yeV9leGFtcGxlJywgaGludDogJ0dyb3VwJyB9LFxuICB7IGZpcnN0OiAnd29vZHdpbmQnLCBzZWNvbmQ6ICdjbGFyaW5ldCcsIHR5cGU6ICdjYXRlZ29yeV9leGFtcGxlJywgaGludDogJ0dyb3VwJyB9LFxuXTtcblxuZnVuY3Rpb24gc2h1ZmZsZTxUPihpdGVtczogVFtdKTogVFtdIHtcbiAgY29uc3QgYXJyID0gWy4uLml0ZW1zXTtcbiAgZm9yIChsZXQgaSA9IGFyci5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgY29uc3QgaiA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChpICsgMSkpO1xuICAgIFthcnJbaV0sIGFycltqXV0gPSBbYXJyW2pdLCBhcnJbaV1dO1xuICB9XG4gIHJldHVybiBhcnI7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFJpZ2h0T3B0aW9ucyhcbiAgdGFyZ2V0VHlwZTogQW5hbG9neVR5cGVJZCxcbiAgZXhjbHVkZVBhaXI6IFdvcmRQYWlyLFxuICBleGNsdWRlUmlnaHRGaXJzdD86IHN0cmluZ1xuKTogVHVtYmxlck9wdGlvbltdIHtcbiAgY29uc3Qgc2FtZVR5cGUgPSBXT1JEX1BBSVJfQkFOSy5maWx0ZXIoXG4gICAgKHApID0+XG4gICAgICBwLnR5cGUgPT09IHRhcmdldFR5cGUgJiZcbiAgICAgIHAuZmlyc3QgIT09IGV4Y2x1ZGVQYWlyLmZpcnN0ICYmXG4gICAgICBwLmZpcnN0ICE9PSBleGNsdWRlUmlnaHRGaXJzdFxuICApO1xuICBjb25zdCBwaWNrZWRDb3JyZWN0ID0gc2FtZVR5cGVbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogc2FtZVR5cGUubGVuZ3RoKV07XG5cbiAgY29uc3Qgb3B0aW9uczogVHVtYmxlck9wdGlvbltdID0gW1xuICAgIHtcbiAgICAgIGZpcnN0OiBwaWNrZWRDb3JyZWN0LmZpcnN0LFxuICAgICAgc2Vjb25kOiBwaWNrZWRDb3JyZWN0LnNlY29uZCxcbiAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIGlzUmV2ZXJzZWREaXN0cmFjdG9yOiBmYWxzZSxcbiAgICAgIGFjdHVhbFR5cGU6IHRhcmdldFR5cGUsXG4gICAgfSxcbiAgXTtcblxuICAvLyBBZGQgcmV2ZXJzZWQtb3JkZXIgZGlzdHJhY3RvcnMgZm9yIGRpcmVjdGlvbmFsIGFuYWxvZ3kgdHlwZXNcbiAgY29uc3QgbWV0YSA9IEFOQUxPR1lfVFlQRVNbdGFyZ2V0VHlwZV07XG4gIGlmIChtZXRhLmRpcmVjdGlvbmFsKSB7XG4gICAgY29uc3QgcmVtYWluaW5nU2FtZSA9IHNodWZmbGUoc2FtZVR5cGUuZmlsdGVyKChwKSA9PiBwLmZpcnN0ICE9PSBwaWNrZWRDb3JyZWN0LmZpcnN0KSk7XG4gICAgLy8gUmV2ZXJzZWQgdmVyc2lvbiBvZiB0aGUgY29ycmVjdCBwYWlyIG9yIGFub3RoZXIgcGFpciBvZiB0aGUgc2FtZSB0eXBlXG4gICAgY29uc3QgcmV2U291cmNlMSA9IHJlbWFpbmluZ1NhbWVbMF0gPz8gcGlja2VkQ29ycmVjdDtcbiAgICBvcHRpb25zLnB1c2goe1xuICAgICAgZmlyc3Q6IHJldlNvdXJjZTEuc2Vjb25kLFxuICAgICAgc2Vjb25kOiByZXZTb3VyY2UxLmZpcnN0LFxuICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgIGlzUmV2ZXJzZWREaXN0cmFjdG9yOiB0cnVlLFxuICAgICAgYWN0dWFsVHlwZTogdGFyZ2V0VHlwZSxcbiAgICB9KTtcbiAgICBpZiAocmVtYWluaW5nU2FtZVsxXSkge1xuICAgICAgb3B0aW9ucy5wdXNoKHtcbiAgICAgICAgZmlyc3Q6IHJlbWFpbmluZ1NhbWVbMV0uc2Vjb25kLFxuICAgICAgICBzZWNvbmQ6IHJlbWFpbmluZ1NhbWVbMV0uZmlyc3QsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGlzUmV2ZXJzZWREaXN0cmFjdG9yOiB0cnVlLFxuICAgICAgICBhY3R1YWxUeXBlOiB0YXJnZXRUeXBlLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gRmlsbCByZW1haW5pbmcgc2xvdHMgdXAgdG8gNSB0b3RhbCB0dW1ibGVyIGZhY2VzIHdpdGggb3RoZXIgYW5hbG9neSB0eXBlc1xuICBjb25zdCBvdGhlclBhaXJzID0gc2h1ZmZsZShXT1JEX1BBSVJfQkFOSy5maWx0ZXIoKHApID0+IHAudHlwZSAhPT0gdGFyZ2V0VHlwZSkpO1xuICBmb3IgKGNvbnN0IG9wIG9mIG90aGVyUGFpcnMpIHtcbiAgICBpZiAob3B0aW9ucy5sZW5ndGggPj0gNSkgYnJlYWs7XG4gICAgb3B0aW9ucy5wdXNoKHtcbiAgICAgIGZpcnN0OiBvcC5maXJzdCxcbiAgICAgIHNlY29uZDogb3Auc2Vjb25kLFxuICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgIGlzUmV2ZXJzZWREaXN0cmFjdG9yOiBmYWxzZSxcbiAgICAgIGFjdHVhbFR5cGU6IG9wLnR5cGUsXG4gICAgfSk7XG4gIH1cblxuICAvLyBTaHVmZmxlIHNvIHRoZSBjb3JyZWN0IG9wdGlvbiBpc24ndCBhbHdheXMgYXQgaW5kZXggMFxuICBjb25zdCBzaHVmZmxlZCA9IHNodWZmbGUob3B0aW9ucyk7XG4gIGlmIChzaHVmZmxlZFswXS5pc0NvcnJlY3QgJiYgc2h1ZmZsZWQubGVuZ3RoID4gMSkge1xuICAgIGNvbnN0IHN3YXBJZHggPSAxICsgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKHNodWZmbGVkLmxlbmd0aCAtIDEpKTtcbiAgICBbc2h1ZmZsZWRbMF0sIHNodWZmbGVkW3N3YXBJZHhdXSA9IFtzaHVmZmxlZFtzd2FwSWR4XSwgc2h1ZmZsZWRbMF1dO1xuICB9XG4gIHJldHVybiBzaHVmZmxlZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlVmF1bHRQdXp6bGUoXG4gIHZhdWx0TnVtYmVyOiBudW1iZXIsXG4gIHR1dG9yaWFsRW5hYmxlZDogYm9vbGVhbixcbiAgcmVjZW50S2V5czogU2V0PHN0cmluZz5cbik6IFZhdWx0UHV6emxlIHtcbiAgLy8gR3VpZGVkIFR1dG9yaWFsIFZhdWx0cyAxICYgMlxuICBpZiAodHV0b3JpYWxFbmFibGVkICYmIHZhdWx0TnVtYmVyID09PSAxKSB7XG4gICAgY29uc3QgbGVmdFBhaXIgPSBXT1JEX1BBSVJfQkFOS1swXTsgLy8gc2NhbHBlbCA6IHN1cmdlb25cbiAgICBjb25zdCBicmlkZ2VPcHRpb25zOiBBbmFsb2d5VHlwZUlkW10gPSBbJ3Rvb2xfdXNlcicsICdwYXJ0X3dob2xlJywgJ2NhdXNlX2VmZmVjdCcsICdhbnRvbnltJ107XG4gICAgY29uc3QgcmlnaHRPcHRpb25zOiBUdW1ibGVyT3B0aW9uW10gPSBbXG4gICAgICB7IGZpcnN0OiAncGFpbnRlcicsIHNlY29uZDogJ2JydXNoJywgaXNDb3JyZWN0OiBmYWxzZSwgaXNSZXZlcnNlZERpc3RyYWN0b3I6IHRydWUsIGFjdHVhbFR5cGU6ICd0b29sX3VzZXInIH0sXG4gICAgICB7IGZpcnN0OiAncGV0YWwnLCBzZWNvbmQ6ICdmbG93ZXInLCBpc0NvcnJlY3Q6IGZhbHNlLCBpc1JldmVyc2VkRGlzdHJhY3RvcjogZmFsc2UsIGFjdHVhbFR5cGU6ICdwYXJ0X3dob2xlJyB9LFxuICAgICAgeyBmaXJzdDogJ2JydXNoJywgc2Vjb25kOiAncGFpbnRlcicsIGlzQ29ycmVjdDogdHJ1ZSwgaXNSZXZlcnNlZERpc3RyYWN0b3I6IGZhbHNlLCBhY3R1YWxUeXBlOiAndG9vbF91c2VyJyB9LFxuICAgICAgeyBmaXJzdDogJ3NwYXJrJywgc2Vjb25kOiAnZmlyZScsIGlzQ29ycmVjdDogZmFsc2UsIGlzUmV2ZXJzZWREaXN0cmFjdG9yOiBmYWxzZSwgYWN0dWFsVHlwZTogJ2NhdXNlX2VmZmVjdCcgfSxcbiAgICAgIHsgZmlyc3Q6ICdzY2FyY2UnLCBzZWNvbmQ6ICdhYnVuZGFudCcsIGlzQ29ycmVjdDogZmFsc2UsIGlzUmV2ZXJzZWREaXN0cmFjdG9yOiBmYWxzZSwgYWN0dWFsVHlwZTogJ2FudG9ueW0nIH0sXG4gICAgXTtcbiAgICByZXR1cm4ge1xuICAgICAgdmF1bHROdW1iZXIsXG4gICAgICBpc1R1dG9yaWFsOiB0cnVlLFxuICAgICAgaXNSdXN0ZWQ6IGZhbHNlLFxuICAgICAgcnVzdFN0YWdlOiAwLFxuICAgICAgcnVzdFRvdGFsOiAxLFxuICAgICAgbGVmdFBhaXIsXG4gICAgICBicmlkZ2VPcHRpb25zLFxuICAgICAgcmlnaHRPcHRpb25zLFxuICAgICAgdHV0b3JpYWxIaW50OiBsZWZ0UGFpci5oaW50LFxuICAgIH07XG4gIH1cblxuICBpZiAodHV0b3JpYWxFbmFibGVkICYmIHZhdWx0TnVtYmVyID09PSAyKSB7XG4gICAgY29uc3QgbGVmdFBhaXIgPSBXT1JEX1BBSVJfQkFOSy5maW5kKChwKSA9PiBwLmZpcnN0ID09PSAncGV0YWwnKSE7IC8vIHBldGFsIDogZmxvd2VyXG4gICAgY29uc3QgYnJpZGdlT3B0aW9uczogQW5hbG9neVR5cGVJZFtdID0gWydwYXJ0X3dob2xlJywgJ2RlZ3JlZScsICdzeW5vbnltJywgJ2Z1bmN0aW9uJ107XG4gICAgY29uc3QgcmlnaHRPcHRpb25zOiBUdW1ibGVyT3B0aW9uW10gPSBbXG4gICAgICB7IGZpcnN0OiAnd2hlZWwnLCBzZWNvbmQ6ICdzcG9rZScsIGlzQ29ycmVjdDogZmFsc2UsIGlzUmV2ZXJzZWREaXN0cmFjdG9yOiB0cnVlLCBhY3R1YWxUeXBlOiAncGFydF93aG9sZScgfSxcbiAgICAgIHsgZmlyc3Q6ICdkcml6emxlJywgc2Vjb25kOiAnZG93bnBvdXInLCBpc0NvcnJlY3Q6IGZhbHNlLCBpc1JldmVyc2VkRGlzdHJhY3RvcjogZmFsc2UsIGFjdHVhbFR5cGU6ICdkZWdyZWUnIH0sXG4gICAgICB7IGZpcnN0OiAnc3Bva2UnLCBzZWNvbmQ6ICd3aGVlbCcsIGlzQ29ycmVjdDogdHJ1ZSwgaXNSZXZlcnNlZERpc3RyYWN0b3I6IGZhbHNlLCBhY3R1YWxUeXBlOiAncGFydF93aG9sZScgfSxcbiAgICAgIHsgZmlyc3Q6ICd0cmFucXVpbCcsIHNlY29uZDogJ3BlYWNlZnVsJywgaXNDb3JyZWN0OiBmYWxzZSwgaXNSZXZlcnNlZERpc3RyYWN0b3I6IGZhbHNlLCBhY3R1YWxUeXBlOiAnc3lub255bScgfSxcbiAgICAgIHsgZmlyc3Q6ICdjb21wYXNzJywgc2Vjb25kOiAnZGlyZWN0aW9uJywgaXNDb3JyZWN0OiBmYWxzZSwgaXNSZXZlcnNlZERpc3RyYWN0b3I6IGZhbHNlLCBhY3R1YWxUeXBlOiAnZnVuY3Rpb24nIH0sXG4gICAgXTtcbiAgICByZXR1cm4ge1xuICAgICAgdmF1bHROdW1iZXIsXG4gICAgICBpc1R1dG9yaWFsOiB0cnVlLFxuICAgICAgaXNSdXN0ZWQ6IGZhbHNlLFxuICAgICAgcnVzdFN0YWdlOiAwLFxuICAgICAgcnVzdFRvdGFsOiAxLFxuICAgICAgbGVmdFBhaXIsXG4gICAgICBicmlkZ2VPcHRpb25zLFxuICAgICAgcmlnaHRPcHRpb25zLFxuICAgICAgdHV0b3JpYWxIaW50OiBsZWZ0UGFpci5oaW50LFxuICAgIH07XG4gIH1cblxuICAvLyBSb3RhdGUgdGhyb3VnaCBhbGwgOCBhbmFsb2d5IHR5cGVzIGNsZWFubHkgc28gZXZlcnkgcGxheWVyIGV4cGVyaWVuY2VzIGFsbCA4XG4gIGNvbnN0IHRhcmdldFR5cGUgPSBBTExfQU5BTE9HWV9UWVBFX0lEU1sodmF1bHROdW1iZXIgLSAxKSAlIEFMTF9BTkFMT0dZX1RZUEVfSURTLmxlbmd0aF07XG4gIGxldCBjYW5kaWRhdGVzID0gV09SRF9QQUlSX0JBTksuZmlsdGVyKFxuICAgIChwKSA9PiBwLnR5cGUgPT09IHRhcmdldFR5cGUgJiYgIXJlY2VudEtleXMuaGFzKGAke3AuZmlyc3R9OiR7cC5zZWNvbmR9YClcbiAgKTtcbiAgaWYgKGNhbmRpZGF0ZXMubGVuZ3RoID09PSAwKSB7XG4gICAgY2FuZGlkYXRlcyA9IFdPUkRfUEFJUl9CQU5LLmZpbHRlcigocCkgPT4gcC50eXBlID09PSB0YXJnZXRUeXBlKTtcbiAgfVxuICBjb25zdCBsZWZ0UGFpciA9IGNhbmRpZGF0ZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY2FuZGlkYXRlcy5sZW5ndGgpXTtcblxuICAvLyBTY2FsZSBicmlkZ2UgY2hvaWNlczogNCBvbiB2YXVsdHMgMS0zLCA2IG9uIHZhdWx0cyA0LTYsIGFsbCA4IG9uIHZhdWx0cyA3K1xuICBjb25zdCBicmlkZ2VDb3VudCA9IHZhdWx0TnVtYmVyIDw9IDMgPyA0IDogdmF1bHROdW1iZXIgPD0gNiA/IDYgOiA4O1xuICBjb25zdCBvdGhlclR5cGVzID0gc2h1ZmZsZShBTExfQU5BTE9HWV9UWVBFX0lEUy5maWx0ZXIoKGlkKSA9PiBpZCAhPT0gdGFyZ2V0VHlwZSkpLnNsaWNlKFxuICAgIDAsXG4gICAgYnJpZGdlQ291bnQgLSAxXG4gICk7XG4gIGNvbnN0IGJyaWRnZU9wdGlvbnMgPSBzaHVmZmxlKFt0YXJnZXRUeXBlLCAuLi5vdGhlclR5cGVzXSk7XG5cbiAgLy8gUnVzdGVkIHR1bWJsZXJzIGFwcGVhciBldmVyeSAzcmQgdmF1bHQgc3RhcnRpbmcgYXQgVmF1bHQgM1xuICBjb25zdCBpc1J1c3RlZCA9IHZhdWx0TnVtYmVyID49IDMgJiYgKHZhdWx0TnVtYmVyICUgMyA9PT0gMCB8fCAodmF1bHROdW1iZXIgPj0gNyAmJiBNYXRoLnJhbmRvbSgpIDwgMC4zNSkpO1xuICBjb25zdCBydXN0VG90YWwgPSBpc1J1c3RlZCA/IDIgOiAxO1xuXG4gIGNvbnN0IHJpZ2h0T3B0aW9ucyA9IGJ1aWxkUmlnaHRPcHRpb25zKHRhcmdldFR5cGUsIGxlZnRQYWlyKTtcblxuICByZXR1cm4ge1xuICAgIHZhdWx0TnVtYmVyLFxuICAgIGlzVHV0b3JpYWw6IHR1dG9yaWFsRW5hYmxlZCAmJiB2YXVsdE51bWJlciA8PSAyLFxuICAgIGlzUnVzdGVkLFxuICAgIHJ1c3RTdGFnZTogMCxcbiAgICBydXN0VG90YWwsXG4gICAgbGVmdFBhaXIsXG4gICAgYnJpZGdlT3B0aW9ucyxcbiAgICByaWdodE9wdGlvbnMsXG4gICAgdHV0b3JpYWxIaW50OiBsZWZ0UGFpci5oaW50LFxuICB9O1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQU5BTE9HWV9UWVBFUywgYnVpbGRSaWdodE9wdGlvbnMsIGdlbmVyYXRlVmF1bHRQdXp6bGUgfSBmcm9tICcuLi9kYXRhL2FuYWxvZ2llcyc7XG5pbXBvcnQgdHlwZSB7IFZhdWx0QXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFuYWxvZ3lUeXBlSWQsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTbmFwc2hvdCxcbiAgUGVyc2lzdGVkUmVjb3JkcyxcbiAgVmF1bHRQdXp6bGUsXG4gIFZhdWx0U3RlcCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1JFQ09SRFM6IFBlcnNpc3RlZFJlY29yZHMgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbiAgdG90YWxWYXVsdHNPcGVuZWQ6IDAsXG4gIGJlc3RBdmdTcGVlZFNlYzogMCxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgVmF1bHRFdmVudE1hcCB7XG4gIGNoYW5nZTogKHNuYXBzaG90OiBHYW1lU25hcHNob3QpID0+IHZvaWQ7XG4gIHR1bWJsZXJUdXJuOiAoZGVsdGE6IG51bWJlcikgPT4gdm9pZDtcbiAgYnJpZGdlTG9ja2VkOiAoYWNjZW50Q29sb3I6IG51bWJlcikgPT4gdm9pZDtcbiAgZXJyb3JDbGFuazogKHJlYXNvbjogJ2JyaWRnZScgfCAncmV2ZXJzZWQnIHwgJ21pc21hdGNoJykgPT4gdm9pZDtcbiAgcnVzdENyYWNrOiAoKSA9PiB2b2lkO1xuICBydXN0U2NyYW1ibGU6ICgpID0+IHZvaWQ7XG4gIHZhdWx0VW5sb2NrOiAoYWNjZW50Q29sb3I6IG51bWJlcikgPT4gdm9pZDtcbiAgdmF1bHRMb2FkZWQ6IChwdXp6bGU6IFZhdWx0UHV6emxlKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgVmF1bHRDb250cm9sbGVyIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFZhdWx0RXZlbnRNYXA+IHtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbzogVmF1bHRBdWRpbztcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoU2NvcmUgPSAwO1xuICBwcml2YXRlIHZhdWx0c09wZW5lZCA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkU2VjID0gMDtcbiAgcHJpdmF0ZSB2YXVsdFN0YXJ0RWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgdG90YWxWYXVsdFNvbHZlU2VjID0gMDtcbiAgcHJpdmF0ZSBzdGVwOiBWYXVsdFN0ZXAgPSAnYnJpZGdlJztcbiAgcHJpdmF0ZSB0dXRvcmlhbE1vZGUgPSB0cnVlO1xuICBwcml2YXRlIHNlbGVjdGVkQnJpZGdlOiBBbmFsb2d5VHlwZUlkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdHVtYmxlckluZGV4ID0gMDtcbiAgcHJpdmF0ZSBwdXp6bGU6IFZhdWx0UHV6emxlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJ0xvY2sgdGhlIHJlbGF0aW9uc2hpcCBicmlkZ2Ugb24gdGhlIGZ1bGNydW0gZmlyc3QuJztcbiAgcHJpdmF0ZSBmZWVkYmFja0tpbmQ6ICduZXV0cmFsJyB8ICdzdWNjZXNzJyB8ICdlcnJvcicgfCAncnVzdGVkJyA9ICduZXV0cmFsJztcbiAgcHJpdmF0ZSB3cm9uZ0JyaWRnZUlkOiBBbmFsb2d5VHlwZUlkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyB0aW1lcnMgYWR2YW5jZWQgYnkgdXBkYXRlL3NpbVxuICBwcml2YXRlIGVycm9yVGltZXIgPSAwO1xuICBwcml2YXRlIHVubG9ja1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBzY3JhbWJsZUNvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSByZWNlbnRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgcmVjb3JkczogUGVyc2lzdGVkUmVjb3JkcyA9IHsgLi4uREVGQVVMVF9SRUNPUkRTIH07XG4gIHByaXZhdGUgdW5zdWJBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoYXVkaW86IFZhdWx0QXVkaW8pIHtcbiAgICBzdXBlcigpO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgfVxuXG4gIGFzeW5jIGxvYWRSZWNvcmRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFBlcnNpc3RlZFJlY29yZHM+PignYW5hbG9neV92YXVsdF9yZWNvcmRzJywgREVGQVVMVF9SRUNPUkRTKTtcbiAgICB0aGlzLnJlY29yZHMgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKGxvYWRlZC5oaWdoU2NvcmUpKSA6IDAsXG4gICAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5iZXN0U3RyZWFrKSA/IE1hdGgubWF4KDAsIE51bWJlcihsb2FkZWQuYmVzdFN0cmVhaykpIDogMCxcbiAgICAgIHRvdGFsVmF1bHRzT3BlbmVkOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy50b3RhbFZhdWx0c09wZW5lZClcbiAgICAgICAgPyBNYXRoLm1heCgwLCBOdW1iZXIobG9hZGVkLnRvdGFsVmF1bHRzT3BlbmVkKSlcbiAgICAgICAgOiAwLFxuICAgICAgYmVzdEF2Z1NwZWVkU2VjOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5iZXN0QXZnU3BlZWRTZWMpXG4gICAgICAgID8gTWF0aC5tYXgoMCwgTnVtYmVyKGxvYWRlZC5iZXN0QXZnU3BlZWRTZWMpKVxuICAgICAgICA6IDAsXG4gICAgfTtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMucmVjb3Jkcy5oaWdoU2NvcmU7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0U3RyZWFrLCB0aGlzLnJlY29yZHMuYmVzdFN0cmVhayk7XG5cbiAgICB0aGlzLnVuc3ViQXV0b1NhdmU/LigpO1xuICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBhbmFsb2d5X3ZhdWx0X3JlY29yZHM6IHRoaXMuYnVpbGRSZWNvcmRzUGF5bG9hZCgpLFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFJlY29yZHNQYXlsb2FkKCk6IFBlcnNpc3RlZFJlY29yZHMge1xuICAgIGNvbnN0IGF2Z1NwZWVkID0gdGhpcy5nZXRBdmdTcGVlZFNlYygpO1xuICAgIGNvbnN0IGJlc3RBdmcgPVxuICAgICAgYXZnU3BlZWQgPiAwICYmICh0aGlzLnJlY29yZHMuYmVzdEF2Z1NwZWVkU2VjID09PSAwIHx8IGF2Z1NwZWVkIDwgdGhpcy5yZWNvcmRzLmJlc3RBdmdTcGVlZFNlYylcbiAgICAgICAgPyBOdW1iZXIoYXZnU3BlZWQudG9GaXhlZCgxKSlcbiAgICAgICAgOiB0aGlzLnJlY29yZHMuYmVzdEF2Z1NwZWVkU2VjO1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnJlY29yZHMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlLCB0aGlzLmhpZ2hTY29yZSksXG4gICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnJlY29yZHMuYmVzdFN0cmVhaywgdGhpcy5iZXN0U3RyZWFrKSxcbiAgICAgIHRvdGFsVmF1bHRzT3BlbmVkOiB0aGlzLnJlY29yZHMudG90YWxWYXVsdHNPcGVuZWQsXG4gICAgICBiZXN0QXZnU3BlZWRTZWM6IGJlc3RBdmcsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFJlY29yZHMoKTogdm9pZCB7XG4gICAgdGhpcy5yZWNvcmRzID0gdGhpcy5idWlsZFJlY29yZHNQYXlsb2FkKCk7XG4gICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnJlY29yZHMuaGlnaFNjb3JlO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdhbmFsb2d5X3ZhdWx0X3JlY29yZHMnLCB0aGlzLnJlY29yZHMpO1xuICB9XG5cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnZhdWx0c09wZW5lZCA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuZWxhcHNlZFNlYyA9IDA7XG4gICAgdGhpcy50b3RhbFZhdWx0U29sdmVTZWMgPSAwO1xuICAgIHRoaXMuZXJyb3JUaW1lciA9IDA7XG4gICAgdGhpcy51bmxvY2tUaW1lciA9IDA7XG4gICAgdGhpcy5yZWNlbnRLZXlzLmNsZWFyKCk7XG4gICAgdGhpcy5sb2FkTmV4dFZhdWx0KDEpO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgZW5kU2Vzc2lvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnBlcnNpc3RSZWNvcmRzKCk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBjb250aW51ZVNlc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmICghdGhpcy5wdXp6bGUpIHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICB9XG5cbiAgdG9nZ2xlVHV0b3JpYWwoKTogdm9pZCB7XG4gICAgdGhpcy50dXRvcmlhbE1vZGUgPSAhdGhpcy50dXRvcmlhbE1vZGU7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0dW1ibGVyX2NsaWNrJywgMS4xNSk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5wdXp6bGUpIHtcbiAgICAgIHRoaXMucHV6emxlID0ge1xuICAgICAgICAuLi50aGlzLnB1enpsZSxcbiAgICAgICAgaXNUdXRvcmlhbDogdGhpcy50dXRvcmlhbE1vZGUgJiYgdGhpcy5wdXp6bGUudmF1bHROdW1iZXIgPD0gMixcbiAgICAgIH07XG4gICAgICBpZiAodGhpcy5zdGVwID09PSAnYnJpZGdlJykge1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IHRoaXMudHV0b3JpYWxNb2RlXG4gICAgICAgICAgPyBgU3RlcCAxOiBQaWNrIHRoZSByZWxhdGlvbnNoaXAgYnJpZGdlIGZvciBcIiR7dGhpcy5wdXp6bGUubGVmdFBhaXIuZmlyc3R9IDogJHt0aGlzLnB1enpsZS5sZWZ0UGFpci5zZWNvbmR9XCIuYFxuICAgICAgICAgIDogJ1N0ZXAgMTogTG9jayB0aGUgbWF0Y2hpbmcgcmVsYXRpb25zaGlwIGJyaWRnZSBvbiB0aGUgZnVsY3J1bS4nO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy5lbWl0Q2hhbmdlKCk7XG4gIH1cblxuICBzZXRQYXVzZWQoZmxhZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gZmxhZztcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE5leHRWYXVsdCh2YXVsdE51bWJlcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcHV6emxlID0gZ2VuZXJhdGVWYXVsdFB1enpsZSh2YXVsdE51bWJlciwgdGhpcy50dXRvcmlhbE1vZGUsIHRoaXMucmVjZW50S2V5cyk7XG4gICAgdGhpcy5yZWNlbnRLZXlzLmFkZChgJHtwdXp6bGUubGVmdFBhaXIuZmlyc3R9OiR7cHV6emxlLmxlZnRQYWlyLnNlY29uZH1gKTtcbiAgICBpZiAodGhpcy5yZWNlbnRLZXlzLnNpemUgPiAyNCkge1xuICAgICAgY29uc3QgZmlyc3RLZXkgPSB0aGlzLnJlY2VudEtleXMudmFsdWVzKCkubmV4dCgpLnZhbHVlO1xuICAgICAgaWYgKGZpcnN0S2V5KSB0aGlzLnJlY2VudEtleXMuZGVsZXRlKGZpcnN0S2V5KTtcbiAgICB9XG5cbiAgICB0aGlzLnB1enpsZSA9IHB1enpsZTtcbiAgICB0aGlzLnN0ZXAgPSAnYnJpZGdlJztcbiAgICB0aGlzLnNlbGVjdGVkQnJpZGdlID0gbnVsbDtcbiAgICB0aGlzLndyb25nQnJpZGdlSWQgPSBudWxsO1xuICAgIHRoaXMudHVtYmxlckluZGV4ID0gMDtcbiAgICB0aGlzLmVycm9yVGltZXIgPSAwO1xuICAgIHRoaXMudW5sb2NrVGltZXIgPSAwO1xuICAgIHRoaXMudmF1bHRTdGFydEVsYXBzZWQgPSB0aGlzLmVsYXBzZWRTZWM7XG4gICAgdGhpcy5zY3JhbWJsZUNvb2xkb3duID0gcHV6emxlLnZhdWx0TnVtYmVyID49IDQgPyAxNCA6IDA7XG5cbiAgICBpZiAocHV6emxlLmlzUnVzdGVkKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICdydXN0ZWQnO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSAnUnVzdGVkIFZhdWx0ISBMb2NrIHRoZSBicmlkZ2UsIHRoZW4gbWF0Y2ggVFdPIHJpZ2h0LXR1bWJsZXIgcGFpcnMgaW4gYSByb3cuJztcbiAgICB9IGVsc2UgaWYgKHB1enpsZS5pc1R1dG9yaWFsKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICduZXV0cmFsJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gYFN0ZXAgMTogSWRlbnRpZnkgaG93IFwiJHtwdXp6bGUubGVmdFBhaXIuZmlyc3R9XCIgcmVsYXRlcyB0byBcIiR7cHV6emxlLmxlZnRQYWlyLnNlY29uZH1cIiwgdGhlbiBjbGljayBpdHMgQnJpZGdlIENhcmQuYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mZWVkYmFja0tpbmQgPSAnbmV1dHJhbCc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICdTdGVwIDE6IExvY2sgdGhlIG1hdGNoaW5nIHJlbGF0aW9uc2hpcCBicmlkZ2Ugb250byB0aGUgYmFsYW5jZSBmdWxjcnVtLic7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0KCd2YXVsdExvYWRlZCcsIHB1enpsZSk7XG4gIH1cblxuICBzZWxlY3RCcmlkZ2UodHlwZUlkOiBBbmFsb2d5VHlwZUlkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMucHV6emxlIHx8IHRoaXMuc3RlcCAhPT0gJ2JyaWRnZScpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAodHlwZUlkID09PSB0aGlzLnB1enpsZS5sZWZ0UGFpci50eXBlKSB7XG4gICAgICBjb25zdCBtZXRhID0gQU5BTE9HWV9UWVBFU1t0eXBlSWRdO1xuICAgICAgdGhpcy5zZWxlY3RlZEJyaWRnZSA9IHR5cGVJZDtcbiAgICAgIHRoaXMud3JvbmdCcmlkZ2VJZCA9IG51bGw7XG4gICAgICB0aGlzLnN0ZXAgPSAndHVtYmxlcic7XG4gICAgICB0aGlzLnNjb3JlICs9IDUwO1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICB0aGlzLmZlZWRiYWNrS2luZCA9IHRoaXMucHV6emxlLmlzUnVzdGVkID8gJ3J1c3RlZCcgOiAnc3VjY2Vzcyc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IHRoaXMucHV6emxlLmlzUnVzdGVkXG4gICAgICAgID8gYEJyaWRnZSBsb2NrZWQgKCR7bWV0YS5sYWJlbH0pISBNYXRjaCBwYWlyIDEgb2YgJHt0aGlzLnB1enpsZS5ydXN0VG90YWx9IGluIHRoZSBleGFjdCBzYW1lIG9yZGVyLmBcbiAgICAgICAgOiBgQnJpZGdlIGxvY2tlZCAoJHttZXRhLmxhYmVsfSkhIFJvdGF0ZSB0aGUgcmlnaHQgdHVtYmxlciB0byBhIG1hdGNoaW5nIHBhaXIgaW4gdGhlIHNhbWUgb3JkZXIuYDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYnJpZGdlX3NuYXAnKTtcbiAgICAgIHRoaXMuZW1pdCgnYnJpZGdlTG9ja2VkJywgbWV0YS5hY2NlbnRDb2xvcik7XG4gICAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53cm9uZ0JyaWRnZUlkID0gdHlwZUlkO1xuICAgICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2NvcmUgLSAyNSk7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnN0ZXAgPSAnZXJyb3JfZGVsYXknO1xuICAgICAgdGhpcy5lcnJvclRpbWVyID0gMC43MjtcbiAgICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ2Vycm9yJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gYENsYW5rISBcIiR7QU5BTE9HWV9UWVBFU1t0eXBlSWRdLmxhYmVsfVwiIGRvZXMgbm90IG1hdGNoIFwiJHt0aGlzLnB1enpsZS5sZWZ0UGFpci5maXJzdH0gOiAke3RoaXMucHV6emxlLmxlZnRQYWlyLnNlY29uZH1cIiAoLTI1IHB0cykuYDtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZXJyb3JfY2xhbmsnKTtcbiAgICAgIHRoaXMuZW1pdCgnZXJyb3JDbGFuaycsICdicmlkZ2UnKTtcbiAgICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICAgIH1cbiAgfVxuXG4gIHJvdGF0ZVR1bWJsZXIoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLnB1enpsZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnN0ZXAgIT09ICd0dW1ibGVyJyAmJiB0aGlzLnN0ZXAgIT09ICdicmlkZ2UnKSByZXR1cm47XG4gICAgY29uc3QgbGVuID0gdGhpcy5wdXp6bGUucmlnaHRPcHRpb25zLmxlbmd0aDtcbiAgICBpZiAobGVuID09PSAwKSByZXR1cm47XG4gICAgdGhpcy50dW1ibGVySW5kZXggPSAodGhpcy50dW1ibGVySW5kZXggKyBkZWx0YSArIGxlbiAqIDEwKSAlIGxlbjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3R1bWJsZXJfY2xpY2snLCBkZWx0YSA+IDAgPyAxLjA0IDogMC45Nik7XG4gICAgdGhpcy5lbWl0KCd0dW1ibGVyVHVybicsIGRlbHRhKTtcbiAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgfVxuXG4gIGxvY2tUdW1ibGVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLnB1enpsZSB8fCB0aGlzLnN0ZXAgIT09ICd0dW1ibGVyJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IGNob3NlbiA9IHRoaXMucHV6emxlLnJpZ2h0T3B0aW9uc1t0aGlzLnR1bWJsZXJJbmRleF07XG4gICAgaWYgKCFjaG9zZW4pIHJldHVybjtcblxuICAgIGlmIChjaG9zZW4uaXNDb3JyZWN0KSB7XG4gICAgICBjb25zdCBuZXh0U3RhZ2UgPSB0aGlzLnB1enpsZS5ydXN0U3RhZ2UgKyAxO1xuICAgICAgaWYgKG5leHRTdGFnZSA8IHRoaXMucHV6emxlLnJ1c3RUb3RhbCkge1xuICAgICAgICAvLyBSdXN0ZWQgdmF1bHQ6IGZpcnN0IHBhaXIgY3JhY2tlZCEgTG9hZCBhIGZyZXNoIHNlY29uZCB0dW1ibGVyIHNldCBmb3IgdGhlIHNhbWUgYnJpZGdlXG4gICAgICAgIHRoaXMucHV6emxlID0ge1xuICAgICAgICAgIC4uLnRoaXMucHV6emxlLFxuICAgICAgICAgIHJ1c3RTdGFnZTogbmV4dFN0YWdlLFxuICAgICAgICAgIHJpZ2h0T3B0aW9uczogYnVpbGRSaWdodE9wdGlvbnMoXG4gICAgICAgICAgICB0aGlzLnB1enpsZS5sZWZ0UGFpci50eXBlLFxuICAgICAgICAgICAgdGhpcy5wdXp6bGUubGVmdFBhaXIsXG4gICAgICAgICAgICBjaG9zZW4uZmlyc3RcbiAgICAgICAgICApLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnR1bWJsZXJJbmRleCA9IDA7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gODA7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgICB0aGlzLmZlZWRiYWNrS2luZCA9ICdydXN0ZWQnO1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBSdXN0IGNyYWNrZWQgKCR7bmV4dFN0YWdlfS8ke3RoaXMucHV6emxlLnJ1c3RUb3RhbH0pISBNYXRjaCBPTkUgbW9yZSBwYWlyIGluIHRoZSBzYW1lIG9yZGVyIHRvIGNsZWFyIHRoZSBsb2NrIWA7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncnVzdF9jcmFjaycpO1xuICAgICAgICB0aGlzLmVtaXQoJ3J1c3RDcmFjaycpO1xuICAgICAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBGdWxsIFZhdWx0IFVubG9jayFcbiAgICAgIHRoaXMucHV6emxlID0geyAuLi50aGlzLnB1enpsZSwgcnVzdFN0YWdlOiB0aGlzLnB1enpsZS5ydXN0VG90YWwgfTtcbiAgICAgIGNvbnN0IHNvbHZlRHVyYXRpb24gPSBNYXRoLm1heCgwLjUsIHRoaXMuZWxhcHNlZFNlYyAtIHRoaXMudmF1bHRTdGFydEVsYXBzZWQpO1xuICAgICAgdGhpcy50b3RhbFZhdWx0U29sdmVTZWMgKz0gc29sdmVEdXJhdGlvbjtcbiAgICAgIHRoaXMudmF1bHRzT3BlbmVkICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICB0aGlzLnJlY29yZHMudG90YWxWYXVsdHNPcGVuZWQgKz0gMTtcblxuICAgICAgY29uc3Qgc3BlZWRCb251cyA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQoKDE1IC0gc29sdmVEdXJhdGlvbikgKiA4KSk7XG4gICAgICBjb25zdCBydXN0Qm9udXMgPSB0aGlzLnB1enpsZS5pc1J1c3RlZCA/IDEwMCA6IDA7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDEyMCwgdGhpcy5zdHJlYWsgKiAxNSk7XG4gICAgICBjb25zdCBlYXJuZWQgPSAxMjAgKyBzcGVlZEJvbnVzICsgcnVzdEJvbnVzICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IGVhcm5lZDtcbiAgICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuXG4gICAgICB0aGlzLnN0ZXAgPSAndW5sb2NraW5nJztcbiAgICAgIHRoaXMudW5sb2NrVGltZXIgPSAxLjI1O1xuICAgICAgdGhpcy5mZWVkYmFja0tpbmQgPSAnc3VjY2Vzcyc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBWYXVsdCAjJHt0aGlzLnB1enpsZS52YXVsdE51bWJlcn0gVW5sb2NrZWQhICske2Vhcm5lZH0gcHRzICgke3NvbHZlRHVyYXRpb24udG9GaXhlZCgxKX1zKWA7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndmF1bHRfdW5sb2NrJyk7XG4gICAgICB0aGlzLnBlcnNpc3RSZWNvcmRzKCk7XG4gICAgICB0aGlzLmVtaXQoJ3ZhdWx0VW5sb2NrJywgQU5BTE9HWV9UWVBFU1t0aGlzLnB1enpsZS5sZWZ0UGFpci50eXBlXS5hY2NlbnRDb2xvcik7XG4gICAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV3JvbmcgdHVtYmxlciBsb2NrOiBkaXN0aW5ndWlzaCByZXZlcnNlZC1vcmRlciBkaXN0cmFjdG9yIVxuICAgICAgY29uc3QgcGVuYWx0eSA9IGNob3Nlbi5pc1JldmVyc2VkRGlzdHJhY3RvciA/IDQwIDogMzU7XG4gICAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgoMCwgdGhpcy5zY29yZSAtIHBlbmFsdHkpO1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy5zdGVwID0gJ2Vycm9yX2RlbGF5JztcbiAgICAgIHRoaXMuZXJyb3JUaW1lciA9IDAuODtcbiAgICAgIHRoaXMuZmVlZGJhY2tLaW5kID0gJ2Vycm9yJztcblxuICAgICAgaWYgKGNob3Nlbi5pc1JldmVyc2VkRGlzdHJhY3Rvcikge1xuICAgICAgICBjb25zdCBtZXRhID0gQU5BTE9HWV9UWVBFU1t0aGlzLnB1enpsZS5sZWZ0UGFpci50eXBlXTtcbiAgICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgUmV2ZXJzZWQgT3JkZXIhIFwiJHtjaG9zZW4uZmlyc3R9IDogJHtjaG9zZW4uc2Vjb25kfVwiIGlzIGJhY2t3YXJkcyBmb3IgJHttZXRhLmxhYmVsfSAoLSR7cGVuYWx0eX0gcHRzKS5gO1xuICAgICAgICB0aGlzLmVtaXQoJ2Vycm9yQ2xhbmsnLCAncmV2ZXJzZWQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gYEphbSEgXCIke2Nob3Nlbi5maXJzdH0gOiAke2Nob3Nlbi5zZWNvbmR9XCIgaXMgJHtBTkFMT0dZX1RZUEVTW2Nob3Nlbi5hY3R1YWxUeXBlXS5sYWJlbH0sIG5vdCAke0FOQUxPR1lfVFlQRVNbdGhpcy5wdXp6bGUubGVmdFBhaXIudHlwZV0ubGFiZWx9ICgtJHtwZW5hbHR5fSBwdHMpLmA7XG4gICAgICAgIHRoaXMuZW1pdCgnZXJyb3JDbGFuaycsICdtaXNtYXRjaCcpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Vycm9yX2NsYW5rJyk7XG5cbiAgICAgIC8vIE9uIHJ1c3RlZCBvciBoaWdoZXIgdmF1bHRzLCBhIHdyb25nIGxvY2sgY2FuIHRyaWdnZXIgYSBydXN0LWxvY2sgc2NyYW1ibGVcbiAgICAgIGlmICh0aGlzLnB1enpsZS5pc1J1c3RlZCB8fCB0aGlzLnB1enpsZS52YXVsdE51bWJlciA+PSA1KSB7XG4gICAgICAgIHRoaXMudHJpZ2dlclJ1c3RTY3JhbWJsZShmYWxzZSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclJ1c3RTY3JhbWJsZShhbm5vdW5jZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5wdXp6bGUpIHJldHVybjtcbiAgICBjb25zdCBvcHRzID0gWy4uLnRoaXMucHV6emxlLnJpZ2h0T3B0aW9uc107XG4gICAgZm9yIChsZXQgaSA9IG9wdHMubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgICAgY29uc3QgaiA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChpICsgMSkpO1xuICAgICAgW29wdHNbaV0sIG9wdHNbal1dID0gW29wdHNbal0sIG9wdHNbaV1dO1xuICAgIH1cbiAgICB0aGlzLnB1enpsZSA9IHsgLi4udGhpcy5wdXp6bGUsIHJpZ2h0T3B0aW9uczogb3B0cyB9O1xuICAgIHRoaXMudHVtYmxlckluZGV4ID0gKHRoaXMudHVtYmxlckluZGV4ICsgMikgJSBvcHRzLmxlbmd0aDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3J1c3Rfc2NyYW1ibGUnKTtcbiAgICB0aGlzLmVtaXQoJ3J1c3RTY3JhbWJsZScpO1xuICAgIGlmIChhbm5vdW5jZSkge1xuICAgICAgdGhpcy5mZWVkYmFja0tpbmQgPSAncnVzdGVkJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gJ1J1c3QtTG9jayBTY3JhbWJsZSEgVGhlIHJpZ2h0IHR1bWJsZXIgc2xpcHBlZFx1MjAxNHJlLWNoZWNrIHlvdXIgYWxpZ25tZW50ISc7XG4gICAgfVxuICB9XG5cbiAgc3RlcFRpbWUoZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLnB1enpsZSkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHRTZWMsIDApLCAwLjI1KTtcbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zdGVwID09PSAnZXJyb3JfZGVsYXknKSB7XG4gICAgICB0aGlzLmVycm9yVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5lcnJvclRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5lcnJvclRpbWVyID0gMDtcbiAgICAgICAgdGhpcy53cm9uZ0JyaWRnZUlkID0gbnVsbDtcbiAgICAgICAgdGhpcy5zdGVwID0gdGhpcy5zZWxlY3RlZEJyaWRnZSA/ICd0dW1ibGVyJyA6ICdicmlkZ2UnO1xuICAgICAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGVwID09PSAndW5sb2NraW5nJykge1xuICAgICAgdGhpcy51bmxvY2tUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnVubG9ja1RpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy51bmxvY2tUaW1lciA9IDA7XG4gICAgICAgIHRoaXMubG9hZE5leHRWYXVsdCh0aGlzLnB1enpsZS52YXVsdE51bWJlciArIDEpO1xuICAgICAgICB0aGlzLmVtaXRDaGFuZ2UoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBQZXJpb2RpYyBydXN0LWxvY2sgc2NyYW1ibGUgb24gaGlnaGVyIHZhdWx0cyBkdXJpbmcgU3RlcCAyXG4gICAgaWYgKHRoaXMuc3RlcCA9PT0gJ3R1bWJsZXInICYmIHRoaXMucHV6emxlLnZhdWx0TnVtYmVyID49IDQgJiYgdGhpcy5zY3JhbWJsZUNvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5zY3JhbWJsZUNvb2xkb3duIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc2NyYW1ibGVDb29sZG93biA8PSAwKSB7XG4gICAgICAgIHRoaXMuc2NyYW1ibGVDb29sZG93biA9IDE2O1xuICAgICAgICB0aGlzLnRyaWdnZXJSdXN0U2NyYW1ibGUodHJ1ZSk7XG4gICAgICAgIHRoaXMuZW1pdENoYW5nZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGdldEF2Z1NwZWVkU2VjKCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMudmF1bHRzT3BlbmVkIDw9IDApIHJldHVybiAwO1xuICAgIHJldHVybiB0aGlzLnRvdGFsVmF1bHRTb2x2ZVNlYyAvIHRoaXMudmF1bHRzT3BlbmVkO1xuICB9XG5cbiAgZ2V0U25hcHNob3QoKTogR2FtZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGxpdmVzOiA5OSwgLy8gSW5maW5pdGUgdHJpZXNcbiAgICAgIHZhdWx0c09wZW5lZDogdGhpcy52YXVsdHNPcGVuZWQsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgZWxhcHNlZFNlYzogTnVtYmVyKHRoaXMuZWxhcHNlZFNlYy50b0ZpeGVkKDIpKSxcbiAgICAgIGF2Z1NwZWVkU2VjOiBOdW1iZXIodGhpcy5nZXRBdmdTcGVlZFNlYygpLnRvRml4ZWQoMSkpLFxuICAgICAgc3RlcDogdGhpcy5zdGVwLFxuICAgICAgdHV0b3JpYWxNb2RlOiB0aGlzLnR1dG9yaWFsTW9kZSxcbiAgICAgIHNlbGVjdGVkQnJpZGdlOiB0aGlzLnNlbGVjdGVkQnJpZGdlLFxuICAgICAgdHVtYmxlckluZGV4OiB0aGlzLnR1bWJsZXJJbmRleCxcbiAgICAgIHB1enpsZTogdGhpcy5wdXp6bGUsXG4gICAgICBmZWVkYmFja1RleHQ6IHRoaXMuZmVlZGJhY2tUZXh0LFxuICAgICAgZmVlZGJhY2tLaW5kOiB0aGlzLmZlZWRiYWNrS2luZCxcbiAgICAgIHdyb25nQnJpZGdlSWQ6IHRoaXMud3JvbmdCcmlkZ2VJZCxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB2YXVsdHNPcGVuZWQ6IHRoaXMudmF1bHRzT3BlbmVkLFxuICAgICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgICBzdGVwOiB0aGlzLnN0ZXAsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRDaGFuZ2UoKTogdm9pZCB7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUgeyBWYXVsdENvbnRyb2xsZXIgfSBmcm9tICcuLi9nYW1lL1ZhdWx0Q29udHJvbGxlcic7XG5pbXBvcnQgdHlwZSB7IFZhdWx0UHV6emxlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgVmF1bHRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgY29udHJvbGxlciE6IFZhdWx0Q29udHJvbGxlcjtcbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsZWZ0R2VhckxhcmdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxlZnRHZWFyU21hbGwhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRHZWFyTGFyZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRHZWFyU21hbGwhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZnVsY3J1bUJhc2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGVmdEJvbHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRCb2x0ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJ1c3RCYWRnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZWFtQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBiZWFtR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBwaXZvdEhhbG8hOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIHNwYXJrRW1pdHRlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5QYXJ0aWNsZXMuUGFydGljbGVFbWl0dGVyO1xuICBwcml2YXRlIHJ1c3RFbWl0dGVyITogUGhhc2VyLkdhbWVPYmplY3RzLlBhcnRpY2xlcy5QYXJ0aWNsZUVtaXR0ZXI7XG5cbiAgcHJpdmF0ZSBnZWFyQm9vc3QgPSAwO1xuICBwcml2YXRlIHRhcmdldEJlYW1BbmdsZSA9IC04O1xuICBwcml2YXRlIGN1cnJlbnRCZWFtQW5nbGUgPSAtODtcbiAgcHJpdmF0ZSBib2x0UmV0cmFjdCA9IDA7XG4gIHByaXZhdGUgdGFyZ2V0Qm9sdFJldHJhY3QgPSAwO1xuICBwcml2YXRlIGlzUnVzdGVkVmlzdWFsID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlQWNjZW50ID0gMHhmZmJlNGY7XG4gIHByaXZhdGUgYm91bmRSZXNpemU/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgdW5zdWJFdmVudHM6IEFycmF5PCgpID0+IHZvaWQ+ID0gW107XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdWYXVsdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHNldENvbnRyb2xsZXIoY29udHJvbGxlcjogVmF1bHRDb250cm9sbGVyKTogdm9pZCB7XG4gICAgdGhpcy5jb250cm9sbGVyID0gY29udHJvbGxlcjtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygndmF1bHRfYmcnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCd2YXVsdF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvdmF1bHRfYmcucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2dlYXJfYnJhc3MnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdnZWFyX2JyYXNzJywgJ2Fzc2V0cy9zcHJpdGVzL2dlYXJfYnJhc3MucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2JvbHRfYnJhc3MnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdib2x0X2JyYXNzJywgJ2Fzc2V0cy9zcHJpdGVzL2JvbHRfYnJhc3MucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2Z1bGNydW1fYmFzZScpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Z1bGNydW1fYmFzZScsICdhc3NldHMvc3ByaXRlcy9mdWxjcnVtX2Jhc2UucG5nJyk7XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3J1c3RfYmFkZ2UnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdydXN0X2JhZGdlJywgJ2Fzc2V0cy9zcHJpdGVzL3J1c3RfYmFkZ2UucG5nJyk7XG4gICAgfVxuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZ2VhckJvb3N0ID0gMDtcbiAgICB0aGlzLnRhcmdldEJlYW1BbmdsZSA9IC03O1xuICAgIHRoaXMuY3VycmVudEJlYW1BbmdsZSA9IC03O1xuICAgIHRoaXMuYm9sdFJldHJhY3QgPSAwO1xuICAgIHRoaXMudGFyZ2V0Qm9sdFJldHJhY3QgPSAwO1xuICAgIHRoaXMuaXNSdXN0ZWRWaXN1YWwgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZUFjY2VudCA9IDB4ZmZiZTRmO1xuXG4gICAgLy8gQ3JlYXRlIGNyaXNwIHNwYXJrIHRleHR1cmUgb25jZVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3NwYXJrX2RvdCcpKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5tYWtlLmdyYXBoaWNzKHsgeDogMCwgeTogMCB9KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZSg4LCA4LCA3KTtcbiAgICAgIGcuZ2VuZXJhdGVUZXh0dXJlKCdzcGFya19kb3QnLCAxNiwgMTYpO1xuICAgICAgZy5kZXN0cm95KCk7XG4gICAgfVxuXG4gICAgLy8gMS4gRnVsbC1ibGVlZCBiYWNrZ3JvdW5kXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd2YXVsdF9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyAyLiBBbWJpZW50IGludGVybG9ja2luZyBicmFzcyBjbG9ja3dvcmsgZ2VhcnMgYmVoaW5kIHRoZSBjeWxpbmRlcnNcbiAgICB0aGlzLmxlZnRHZWFyTGFyZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZ2Vhcl9icmFzcycpLnNldERlcHRoKDIpLnNldEFscGhhKDAuNTIpO1xuICAgIHRoaXMubGVmdEdlYXJTbWFsbCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdnZWFyX2JyYXNzJykuc2V0RGVwdGgoMikuc2V0QWxwaGEoMC40Mik7XG4gICAgdGhpcy5yaWdodEdlYXJMYXJnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdnZWFyX2JyYXNzJykuc2V0RGVwdGgoMikuc2V0QWxwaGEoMC41Mik7XG4gICAgdGhpcy5yaWdodEdlYXJTbWFsbCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdnZWFyX2JyYXNzJykuc2V0RGVwdGgoMikuc2V0QWxwaGEoMC40Mik7XG5cbiAgICAvLyAzLiBIZWF2eSBzbGlkaW5nIGJyYXNzIGxvY2tpbmcgYm9sdHMgKGxlZnQgJiByaWdodClcbiAgICB0aGlzLmxlZnRCb2x0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JvbHRfYnJhc3MnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDQpO1xuICAgIHRoaXMucmlnaHRCb2x0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JvbHRfYnJhc3MnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldEZsaXBYKHRydWUpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gNC4gQmFsYW5jZSBTY2FsZSBCZWFtICh0aWx0cyBsZWZ0IHdoZW4gd2FpdGluZyBmb3IgYnJpZGdlLCBsZXZlbHMgd2hlbiBsb2NrZWQpXG4gICAgdGhpcy5iZWFtQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDUpO1xuICAgIGNvbnN0IGJlYW1HcmFwaGljID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAvLyBEcmF3IG1hY2hpbmVkIGJyYXNzIGJhbGFuY2UgYmFyIGNlbnRlcmVkIGF0ICgwLDApXG4gICAgYmVhbUdyYXBoaWMuZmlsbFN0eWxlKDB4MmMxZTEwLCAwLjk1KTtcbiAgICBiZWFtR3JhcGhpYy5maWxsUm91bmRlZFJlY3QoLTI3MCwgLTE0LCA1NDAsIDI4LCAxMCk7XG4gICAgYmVhbUdyYXBoaWMuZmlsbFN0eWxlKDB4YzY5MjNhLCAxKTtcbiAgICBiZWFtR3JhcGhpYy5maWxsUm91bmRlZFJlY3QoLTI2NCwgLTEwLCA1MjgsIDIwLCA4KTtcbiAgICBiZWFtR3JhcGhpYy5maWxsU3R5bGUoMHhmM2QyODUsIDAuODUpO1xuICAgIGJlYW1HcmFwaGljLmZpbGxSb3VuZGVkUmVjdCgtMjU2LCAtNywgNTEyLCA2LCAzKTtcbiAgICAvLyBSaXZldHMgYWxvbmcgdGhlIGJlYW1cbiAgICBiZWFtR3JhcGhpYy5maWxsU3R5bGUoMHg0ZDMyMTQsIDEpO1xuICAgIGZvciAobGV0IHggPSAtMjMwOyB4IDw9IDIzMDsgeCArPSA0Nikge1xuICAgICAgYmVhbUdyYXBoaWMuZmlsbENpcmNsZSh4LCAwLCAzLjIpO1xuICAgIH1cbiAgICB0aGlzLmJlYW1HbG93ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmJlYW1Db250YWluZXIuYWRkKFtiZWFtR3JhcGhpYywgdGhpcy5iZWFtR2xvd10pO1xuICAgIHRoaXMucmVkcmF3QmVhbUdsb3coMHhmZmJlNGYsIDAuMzUpO1xuXG4gICAgLy8gNS4gQ2VudHJhbCBCYWxhbmNlIFNjYWxlIEZ1bGNydW0gUGVkZXN0YWxcbiAgICB0aGlzLmZ1bGNydW1CYXNlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Z1bGNydW1fYmFzZScpLnNldE9yaWdpbigwLjUsIDAuMjUpLnNldERlcHRoKDYpO1xuICAgIHRoaXMucGl2b3RIYWxvID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDI2LCAweDU3ZTJmZiwgMC4yMikuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyA2LiBSdXN0ZWQgUGFkbG9jayBFbWJsZW0gKHNob3duIG9uIHJ1c3RlZCB2YXVsdHMpXG4gICAgdGhpcy5ydXN0QmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdydXN0X2JhZGdlJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoOClcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIDcuIFBhcnRpY2xlIGVtaXR0ZXJzIGZvciBicmFzcyBzcGFya3MgYW5kIHJ1c3QgZmxha2VzXG4gICAgdGhpcy5zcGFya0VtaXR0ZXIgPSB0aGlzLmFkZFxuICAgICAgLnBhcnRpY2xlcygwLCAwLCAnc3BhcmtfZG90Jywge1xuICAgICAgICBzcGVlZDogeyBtaW46IDYwLCBtYXg6IDI0MCB9LFxuICAgICAgICBhbmdsZTogeyBtaW46IDAsIG1heDogMzYwIH0sXG4gICAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjc1LCBlbmQ6IDAgfSxcbiAgICAgICAgYWxwaGE6IHsgc3RhcnQ6IDEsIGVuZDogMCB9LFxuICAgICAgICBsaWZlc3BhbjogeyBtaW46IDMyMCwgbWF4OiA2ODAgfSxcbiAgICAgICAgZ3Jhdml0eVk6IDE2MCxcbiAgICAgICAgYmxlbmRNb2RlOiAnQUREJyxcbiAgICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgICAgfSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICB0aGlzLnJ1c3RFbWl0dGVyID0gdGhpcy5hZGRcbiAgICAgIC5wYXJ0aWNsZXMoMCwgMCwgJ3NwYXJrX2RvdCcsIHtcbiAgICAgICAgc3BlZWQ6IHsgbWluOiA1MCwgbWF4OiAxODAgfSxcbiAgICAgICAgYW5nbGU6IHsgbWluOiAxOTAsIG1heDogMzUwIH0sXG4gICAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjksIGVuZDogMC4xIH0sXG4gICAgICAgIGFscGhhOiB7IHN0YXJ0OiAwLjk1LCBlbmQ6IDAgfSxcbiAgICAgICAgdGludDogWzB4ZDg2NTMyLCAweDliM2UxOCwgMHhmMjlmNThdLFxuICAgICAgICBsaWZlc3BhbjogeyBtaW46IDQwMCwgbWF4OiA3NjAgfSxcbiAgICAgICAgZ3Jhdml0eVk6IDMyMCxcbiAgICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgICAgfSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICAvLyBJbml0aWFsIGxheW91dCAmIHJlc2l6ZSBsaXN0ZW5lclxuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLmJvdW5kUmVzaXplID0gKHNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KHNpemUud2lkdGgsIHNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuXG4gICAgdGhpcy5iaW5kQ29udHJvbGxlckV2ZW50cygpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5ib3VuZFJlc2l6ZSkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IHVuc3ViIG9mIHRoaXMudW5zdWJFdmVudHMpIHtcbiAgICAgICAgdW5zdWIoKTtcbiAgICAgIH1cbiAgICAgIHRoaXMudW5zdWJFdmVudHMgPSBbXTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZENvbnRyb2xsZXJFdmVudHMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNvbnRyb2xsZXIpIHJldHVybjtcblxuICAgIGNvbnN0IG9uVHVtYmxlclR1cm4gPSAoZGVsdGE6IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy5nZWFyQm9vc3QgPSBkZWx0YSA+IDAgPyAzLjIgOiAtMy4yO1xuICAgIH07XG5cbiAgICBjb25zdCBvbkJyaWRnZUxvY2tlZCA9IChhY2NlbnRDb2xvcjogbnVtYmVyKSA9PiB7XG4gICAgICB0aGlzLmFjdGl2ZUFjY2VudCA9IGFjY2VudENvbG9yO1xuICAgICAgdGhpcy50YXJnZXRCZWFtQW5nbGUgPSAwO1xuICAgICAgdGhpcy5nZWFyQm9vc3QgPSA0LjU7XG4gICAgICB0aGlzLnJlZHJhd0JlYW1HbG93KGFjY2VudENvbG9yLCAwLjg1KTtcbiAgICAgIHRoaXMucGl2b3RIYWxvLnNldEZpbGxTdHlsZShhY2NlbnRDb2xvciwgMC40Mik7XG4gICAgICB0aGlzLnNwYXJrRW1pdHRlci5zZXRQYXJ0aWNsZVRpbnQoYWNjZW50Q29sb3IpO1xuICAgICAgdGhpcy5zcGFya0VtaXR0ZXIuZXhwbG9kZSgyMiwgdGhpcy5mdWxjcnVtQmFzZS54LCB0aGlzLmZ1bGNydW1CYXNlLnkpO1xuICAgIH07XG5cbiAgICBjb25zdCBvbkVycm9yQ2xhbmsgPSAoKSA9PiB7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMjAsIDAuMDA2KTtcbiAgICAgIHRoaXMudGFyZ2V0QmVhbUFuZ2xlID0gdGhpcy5jb250cm9sbGVyLmdldFNuYXBzaG90KCkuc2VsZWN0ZWRCcmlkZ2UgPyA1IDogLTEwO1xuICAgICAgdGhpcy5nZWFyQm9vc3QgPSAtNS41O1xuICAgICAgdGhpcy5yZWRyYXdCZWFtR2xvdygweGZmNWM1YywgMC44KTtcbiAgICAgIHRoaXMuc3BhcmtFbWl0dGVyLnNldFBhcnRpY2xlVGludCgweGZmNmI0YSk7XG4gICAgICB0aGlzLnNwYXJrRW1pdHRlci5leHBsb2RlKDE2LCB0aGlzLnNjYWxlLndpZHRoICogMC42OCwgdGhpcy5zY2FsZS5oZWlnaHQgKiAwLjQ4KTtcbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg1MjAsICgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLnNjZW5lPy5pc0FjdGl2ZSgpKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNuYXAgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKTtcbiAgICAgICAgdGhpcy50YXJnZXRCZWFtQW5nbGUgPSBzbmFwLnNlbGVjdGVkQnJpZGdlID8gMCA6IC03O1xuICAgICAgICB0aGlzLnJlZHJhd0JlYW1HbG93KHRoaXMuYWN0aXZlQWNjZW50LCBzbmFwLnNlbGVjdGVkQnJpZGdlID8gMC44IDogMC4zNSk7XG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25SdXN0Q3JhY2sgPSAoKSA9PiB7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0NSk7XG4gICAgICB0aGlzLmdlYXJCb29zdCA9IDUuMDtcbiAgICAgIHRoaXMucnVzdEVtaXR0ZXIuZXhwbG9kZSgyNiwgdGhpcy5ydXN0QmFkZ2UueCwgdGhpcy5ydXN0QmFkZ2UueSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLnJ1c3RCYWRnZSxcbiAgICAgICAgYW5nbGU6IHsgZnJvbTogLTEyLCB0bzogMTIgfSxcbiAgICAgICAgc2NhbGVYOiB0aGlzLnJ1c3RCYWRnZS5zY2FsZVggKiAwLjg4LFxuICAgICAgICBzY2FsZVk6IHRoaXMucnVzdEJhZGdlLnNjYWxlWSAqIDAuODgsXG4gICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25SdXN0U2NyYW1ibGUgPSAoKSA9PiB7XG4gICAgICB0aGlzLmdlYXJCb29zdCA9IC04LjU7XG4gICAgICB0aGlzLnJ1c3RFbWl0dGVyLmV4cGxvZGUoMTQsIHRoaXMuc2NhbGUud2lkdGggKiAwLjcyLCB0aGlzLnNjYWxlLmhlaWdodCAqIDAuNDgpO1xuICAgIH07XG5cbiAgICBjb25zdCBvblZhdWx0VW5sb2NrID0gKGFjY2VudENvbG9yOiBudW1iZXIpID0+IHtcbiAgICAgIHRoaXMuYWN0aXZlQWNjZW50ID0gMHg1MmYwOWM7XG4gICAgICB0aGlzLnRhcmdldEJlYW1BbmdsZSA9IDA7XG4gICAgICB0aGlzLnRhcmdldEJvbHRSZXRyYWN0ID0gMTtcbiAgICAgIHRoaXMuZ2VhckJvb3N0ID0gOS4wO1xuICAgICAgdGhpcy5yZWRyYXdCZWFtR2xvdygweDUyZjA5YywgMC45NSk7XG4gICAgICB0aGlzLnBpdm90SGFsby5zZXRGaWxsU3R5bGUoMHg1MmYwOWMsIDAuNTUpO1xuXG4gICAgICBpZiAodGhpcy5pc1J1c3RlZFZpc3VhbCkge1xuICAgICAgICB0aGlzLnJ1c3RFbWl0dGVyLmV4cGxvZGUoMzQsIHRoaXMucnVzdEJhZGdlLngsIHRoaXMucnVzdEJhZGdlLnkpO1xuICAgICAgICB0aGlzLnJ1c3RCYWRnZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5zcGFya0VtaXR0ZXIuc2V0UGFydGljbGVUaW50KFsweGZmZTA4MiwgYWNjZW50Q29sb3IsIDB4NTJmMDljXSk7XG4gICAgICB0aGlzLnNwYXJrRW1pdHRlci5leHBsb2RlKDM0LCB0aGlzLmZ1bGNydW1CYXNlLngsIHRoaXMuZnVsY3J1bUJhc2UueSk7XG4gICAgICB0aGlzLnNwYXJrRW1pdHRlci5leHBsb2RlKDIwLCB0aGlzLmxlZnRCb2x0LngsIHRoaXMubGVmdEJvbHQueSk7XG4gICAgICB0aGlzLnNwYXJrRW1pdHRlci5leHBsb2RlKDIwLCB0aGlzLnJpZ2h0Qm9sdC54LCB0aGlzLnJpZ2h0Qm9sdC55KTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb25WYXVsdExvYWRlZCA9IChwdXp6bGU6IFZhdWx0UHV6emxlKSA9PiB7XG4gICAgICB0aGlzLmlzUnVzdGVkVmlzdWFsID0gcHV6emxlLmlzUnVzdGVkO1xuICAgICAgdGhpcy50YXJnZXRCb2x0UmV0cmFjdCA9IDA7XG4gICAgICB0aGlzLnRhcmdldEJlYW1BbmdsZSA9IC03O1xuICAgICAgdGhpcy5hY3RpdmVBY2NlbnQgPSBwdXp6bGUuaXNSdXN0ZWQgPyAweGQ4NjUzMiA6IDB4ZmZiZTRmO1xuICAgICAgdGhpcy5yZWRyYXdCZWFtR2xvdyh0aGlzLmFjdGl2ZUFjY2VudCwgMC4zNSk7XG4gICAgICB0aGlzLnBpdm90SGFsby5zZXRGaWxsU3R5bGUoMHg1N2UyZmYsIDAuMjQpO1xuICAgICAgdGhpcy5ydXN0QmFkZ2Uuc2V0VmlzaWJsZShwdXp6bGUuaXNSdXN0ZWQpO1xuICAgICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIH07XG5cbiAgICB0aGlzLmNvbnRyb2xsZXIub24oJ3R1bWJsZXJUdXJuJywgb25UdW1ibGVyVHVybik7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKCdicmlkZ2VMb2NrZWQnLCBvbkJyaWRnZUxvY2tlZCk7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKCdlcnJvckNsYW5rJywgb25FcnJvckNsYW5rKTtcbiAgICB0aGlzLmNvbnRyb2xsZXIub24oJ3J1c3RDcmFjaycsIG9uUnVzdENyYWNrKTtcbiAgICB0aGlzLmNvbnRyb2xsZXIub24oJ3J1c3RTY3JhbWJsZScsIG9uUnVzdFNjcmFtYmxlKTtcbiAgICB0aGlzLmNvbnRyb2xsZXIub24oJ3ZhdWx0VW5sb2NrJywgb25WYXVsdFVubG9jayk7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKCd2YXVsdExvYWRlZCcsIG9uVmF1bHRMb2FkZWQpO1xuXG4gICAgdGhpcy51bnN1YkV2ZW50cy5wdXNoKFxuICAgICAgKCkgPT4gdGhpcy5jb250cm9sbGVyLm9mZigndHVtYmxlclR1cm4nLCBvblR1bWJsZXJUdXJuKSxcbiAgICAgICgpID0+IHRoaXMuY29udHJvbGxlci5vZmYoJ2JyaWRnZUxvY2tlZCcsIG9uQnJpZGdlTG9ja2VkKSxcbiAgICAgICgpID0+IHRoaXMuY29udHJvbGxlci5vZmYoJ2Vycm9yQ2xhbmsnLCBvbkVycm9yQ2xhbmspLFxuICAgICAgKCkgPT4gdGhpcy5jb250cm9sbGVyLm9mZigncnVzdENyYWNrJywgb25SdXN0Q3JhY2spLFxuICAgICAgKCkgPT4gdGhpcy5jb250cm9sbGVyLm9mZigncnVzdFNjcmFtYmxlJywgb25SdXN0U2NyYW1ibGUpLFxuICAgICAgKCkgPT4gdGhpcy5jb250cm9sbGVyLm9mZigndmF1bHRVbmxvY2snLCBvblZhdWx0VW5sb2NrKSxcbiAgICAgICgpID0+IHRoaXMuY29udHJvbGxlci5vZmYoJ3ZhdWx0TG9hZGVkJywgb25WYXVsdExvYWRlZClcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdCZWFtR2xvdyhjb2xvcjogbnVtYmVyLCBhbHBoYTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5iZWFtR2xvdy5jbGVhcigpO1xuICAgIHRoaXMuYmVhbUdsb3cuZmlsbFN0eWxlKGNvbG9yLCBhbHBoYSk7XG4gICAgdGhpcy5iZWFtR2xvdy5maWxsUm91bmRlZFJlY3QoLTI0OCwgLTMsIDQ5NiwgNiwgMyk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZykgcmV0dXJuO1xuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGggKiAwLjQ4O1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24oY3gsIGggKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzcG9uc2l2ZSBzY2FsZSBmYWN0b3IgZm9yIG1lY2hhbmljYWwgYXNzZW1ibHlcbiAgICBjb25zdCB1bml0ID0gTWF0aC5taW4odyAvIDEyODAsIGggLyA3MjApO1xuICAgIGNvbnN0IGdlYXJTY2FsZSA9IE1hdGgubWF4KDAuNDIsIHVuaXQgKiAwLjkyKTtcblxuICAgIHRoaXMubGVmdEdlYXJMYXJnZS5zZXRQb3NpdGlvbihjeCAtIHcgKiAwLjI4LCBjeSArIGggKiAwLjAyKS5zZXRTY2FsZShnZWFyU2NhbGUpO1xuICAgIHRoaXMubGVmdEdlYXJTbWFsbC5zZXRQb3NpdGlvbihjeCAtIHcgKiAwLjE2LCBjeSAtIGggKiAwLjE0KS5zZXRTY2FsZShnZWFyU2NhbGUgKiAwLjU4KTtcbiAgICB0aGlzLnJpZ2h0R2VhckxhcmdlLnNldFBvc2l0aW9uKGN4ICsgdyAqIDAuMjgsIGN5ICsgaCAqIDAuMDIpLnNldFNjYWxlKGdlYXJTY2FsZSk7XG4gICAgdGhpcy5yaWdodEdlYXJTbWFsbC5zZXRQb3NpdGlvbihjeCArIHcgKiAwLjE2LCBjeSAtIGggKiAwLjE0KS5zZXRTY2FsZShnZWFyU2NhbGUgKiAwLjU4KTtcblxuICAgIC8vIEZ1bGNydW0gJiBiYWxhbmNlIGJlYW0gY2VudGVyZWQgaW4gdmF1bHQgc3RhZ2VcbiAgICBjb25zdCBmdWxjcnVtU2NhbGUgPSBNYXRoLm1heCgwLjMyLCB1bml0ICogMC42Mik7XG4gICAgY29uc3QgcGl2b3RZID0gY3kgKyBoICogMC4wMztcbiAgICB0aGlzLmZ1bGNydW1CYXNlLnNldFBvc2l0aW9uKGN4LCBwaXZvdFkpLnNldFNjYWxlKGZ1bGNydW1TY2FsZSk7XG4gICAgdGhpcy5waXZvdEhhbG8uc2V0UG9zaXRpb24oY3gsIHBpdm90WSkuc2V0U2NhbGUoTWF0aC5tYXgoMC41NSwgdW5pdCkpO1xuXG4gICAgY29uc3QgYmVhbVNjYWxlID0gTWF0aC5tYXgoMC41MiwgTWF0aC5taW4oMS4xNSwgKHcgKiAwLjU2KSAvIDU0MCkpO1xuICAgIHRoaXMuYmVhbUNvbnRhaW5lci5zZXRQb3NpdGlvbihjeCwgcGl2b3RZKS5zZXRTY2FsZShiZWFtU2NhbGUpO1xuXG4gICAgLy8gSGVhdnkgaG9yaXpvbnRhbCBsb2NraW5nIGJvbHRzIGF0IGxlZnQvcmlnaHQgZmxhbmtzIG9mIHRoZSBjZW50cmFsIHZhdWx0XG4gICAgY29uc3QgYm9sdFNjYWxlID0gTWF0aC5tYXgoMC4yOCwgdW5pdCAqIDAuNTIpO1xuICAgIGNvbnN0IGJvbHRZID0gY3kgLSBoICogMC4yMjtcbiAgICBjb25zdCByZXRyYWN0UHggPSB0aGlzLmJvbHRSZXRyYWN0ICogTWF0aC5tYXgoNDYsIHcgKiAwLjA4NSk7XG4gICAgdGhpcy5sZWZ0Qm9sdC5zZXRQb3NpdGlvbihjeCAtIHcgKiAwLjI0IC0gcmV0cmFjdFB4LCBib2x0WSkuc2V0U2NhbGUoYm9sdFNjYWxlKTtcbiAgICB0aGlzLnJpZ2h0Qm9sdC5zZXRQb3NpdGlvbihjeCArIHcgKiAwLjI0ICsgcmV0cmFjdFB4LCBib2x0WSkuc2V0U2NhbGUoYm9sdFNjYWxlKTtcblxuICAgIC8vIFJ1c3QgcGFkbG9jayBiYWRnZSBuZWFyIHVwcGVyLXJpZ2h0IHR1bWJsZXIgZmxhbmtcbiAgICBjb25zdCBydXN0U2NhbGUgPSBNYXRoLm1heCgwLjIyLCB1bml0ICogMC4zNCk7XG4gICAgdGhpcy5ydXN0QmFkZ2Uuc2V0UG9zaXRpb24oY3ggKyB3ICogMC4zNiwgY3kgLSBoICogMC4yMikuc2V0U2NhbGUocnVzdFNjYWxlKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhTXMgLyAxMDAwLCAwLjA1KTtcblxuICAgIC8vIEFkdmFuY2UgY29udHJvbGxlciB0aW1lcnMgZHVyaW5nIGxpdmUgcGxheVxuICAgIHRoaXMuY29udHJvbGxlcj8uc3RlcFRpbWUoZHQpO1xuXG4gICAgLy8gU21vb3RoIGdlYXIgcm90YXRpb24gd2l0aCBtZWNoYW5pY2FsIGJvb3N0IGRlY2F5XG4gICAgdGhpcy5nZWFyQm9vc3QgKj0gTWF0aC5wb3coMC4wNiwgZHQpO1xuICAgIGNvbnN0IGJhc2VTcGVlZCA9IDAuMjIgKyB0aGlzLmdlYXJCb29zdDtcbiAgICB0aGlzLmxlZnRHZWFyTGFyZ2Uucm90YXRpb24gKz0gYmFzZVNwZWVkICogZHQ7XG4gICAgdGhpcy5sZWZ0R2VhclNtYWxsLnJvdGF0aW9uIC09IGJhc2VTcGVlZCAqIDEuNjUgKiBkdDtcbiAgICB0aGlzLnJpZ2h0R2VhckxhcmdlLnJvdGF0aW9uIC09IGJhc2VTcGVlZCAqIGR0O1xuICAgIHRoaXMucmlnaHRHZWFyU21hbGwucm90YXRpb24gKz0gYmFzZVNwZWVkICogMS42NSAqIGR0O1xuXG4gICAgLy8gU21vb3RoIGJhbGFuY2UgYmVhbSB0aWx0L2xldmVsaW5nXG4gICAgdGhpcy5jdXJyZW50QmVhbUFuZ2xlICs9ICh0aGlzLnRhcmdldEJlYW1BbmdsZSAtIHRoaXMuY3VycmVudEJlYW1BbmdsZSkgKiBNYXRoLm1pbigxLCBkdCAqIDgpO1xuICAgIHRoaXMuYmVhbUNvbnRhaW5lci5zZXRBbmdsZSh0aGlzLmN1cnJlbnRCZWFtQW5nbGUpO1xuXG4gICAgLy8gU3VidGxlIHBpdm90IGhhbG8gcHVsc2VcbiAgICBjb25zdCBwdWxzZSA9IDAuMjIgKyAwLjEyICogTWF0aC5zaW4oX3RpbWUgKiAwLjAwNCk7XG4gICAgdGhpcy5waXZvdEhhbG8uc2V0QWxwaGEocHVsc2UgKyAodGhpcy50YXJnZXRCb2x0UmV0cmFjdCA+IDAgPyAwLjI4IDogMCkpO1xuXG4gICAgLy8gU21vb3RoIGhlYXZ5IGJvbHQgcmV0cmFjdGlvbiB3aGVuIHZhdWx0IHVubG9ja3NcbiAgICBjb25zdCBwcmV2UmV0cmFjdCA9IHRoaXMuYm9sdFJldHJhY3Q7XG4gICAgdGhpcy5ib2x0UmV0cmFjdCArPSAodGhpcy50YXJnZXRCb2x0UmV0cmFjdCAtIHRoaXMuYm9sdFJldHJhY3QpICogTWF0aC5taW4oMSwgZHQgKiA2LjUpO1xuICAgIGlmIChNYXRoLmFicyh0aGlzLmJvbHRSZXRyYWN0IC0gcHJldlJldHJhY3QpID4gMC4wMDEpIHtcbiAgICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgICAgY29uc3QgcmV0cmFjdFB4ID0gdGhpcy5ib2x0UmV0cmFjdCAqIE1hdGgubWF4KDQ2LCB3ICogMC4wODUpO1xuICAgICAgdGhpcy5sZWZ0Qm9sdC54ID0gY3ggLSB3ICogMC4yNCAtIHJldHJhY3RQeDtcbiAgICAgIHRoaXMucmlnaHRCb2x0LnggPSBjeCArIHcgKiAwLjI0ICsgcmV0cmFjdFB4O1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IEFOQUxPR1lfVFlQRVMgfSBmcm9tICcuLi9kYXRhL2FuYWxvZ2llcyc7XG5pbXBvcnQgdHlwZSB7IFZhdWx0Q29udHJvbGxlciB9IGZyb20gJy4uL2dhbWUvVmF1bHRDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHsgR2FtZVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgVmF1bHRVSSB7XG4gIHByaXZhdGUgcmVhZG9ubHkgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY29udHJvbGxlcjogVmF1bHRDb250cm9sbGVyO1xuXG4gIC8vIFBlcnNpc3RlbnQgRE9NIGVsZW1lbnRzIHVwZGF0ZWQgY2xlYW5seSB3aXRob3V0IHJlYnVpbGRpbmcgbGlzdGVuZXJzIHVubmVjZXNzYXJpbHlcbiAgcHJpdmF0ZSBodWRCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YXVsdFZhbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjb3JlVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RyZWFrVmFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3BlZWRWYWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dXRvcmlhbEJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBmaW5pc2hCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN0YXR1c1N0cmlwITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmF1bHRTdGFnZSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxlZnRDYXJkITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVmdFBhaXJUZXh0ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVmdFN1Ym5vdGUhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGZ1bGNydW1Tb2NrZXQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmdWxjcnVtS2lja2VyITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZnVsY3J1bVRpdGxlITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZnVsY3J1bURlc2MhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJpZ2h0Q2FyZCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJpZ2h0SGVhZGVyQmFkZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0dW1ibGVyRHJ1bSE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByZXZTbG90ITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY3VyclNsb3QhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBuZXh0U2xvdCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHVwQnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZG93bkJ0biE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGxvY2tCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0dW1ibGVySWR4TGFiZWwhOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGJyaWRnZVRyYXlXcmFwITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnJpZGdlVHJheUhpbnQhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBicmlkZ2VHcmlkITogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZU1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0QmFkZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZVR1dG9yaWFsVG9nZ2xlITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVuZE1vZGFsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kU3RhdHNHcmlkITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUga2VlcFBsYXlpbmdCdG4hOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZXN0YXJ0QnRuITogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBkcmFnU3RhcnRZOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0VmF1bHROdW1iZXIgPSAtMTtcbiAgcHJpdmF0ZSBsYXN0QnJpZGdlS2V5ID0gJyc7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNvbnRyb2xsZXI6IFZhdWx0Q29udHJvbGxlcikge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5jb250cm9sbGVyID0gY29udHJvbGxlcjtcbiAgICB0aGlzLmJ1aWxkRG9tKCk7XG4gICAgdGhpcy5iaW5kSW5wdXRzKCk7XG4gICAgdGhpcy5jb250cm9sbGVyLm9uKCdjaGFuZ2UnLCAoc25hcCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICAgIHRoaXMucmVuZGVyKHRoaXMuY29udHJvbGxlci5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGREb20oKTogdm9pZCB7XG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9ICcnO1xuXG4gICAgLy8gMS4gVG9wIEhVRCBCYXJcbiAgICB0aGlzLmh1ZEJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2hlYWRlcicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTmFtZSA9ICdodWQtYmFyJztcblxuICAgIGNvbnN0IHN0YXRzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgc3RhdHMuY2xhc3NOYW1lID0gJ2h1ZC1zdGF0cyc7XG4gICAgc3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLXBpbGxcIj48c3BhbiBjbGFzcz1cImdhdWdlLWxhYmVsXCI+VmF1bHQ8L3NwYW4+PHNwYW4gY2xhc3M9XCJnYXVnZS12YWxcIiBpZD1cImh1ZC12YXVsdFwiPiMxPC9zcGFuPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImdhdWdlLXBpbGxcIj48c3BhbiBjbGFzcz1cImdhdWdlLWxhYmVsXCI+U2NvcmU8L3NwYW4+PHNwYW4gY2xhc3M9XCJnYXVnZS12YWwgZW1lcmFsZFwiIGlkPVwiaHVkLXNjb3JlXCI+MDwvc3Bhbj48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS1waWxsXCI+PHNwYW4gY2xhc3M9XCJnYXVnZS1sYWJlbFwiPlN0cmVhazwvc3Bhbj48c3BhbiBjbGFzcz1cImdhdWdlLXZhbCBjeWFuXCIgaWQ9XCJodWQtc3RyZWFrXCI+MDwvc3Bhbj48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJnYXVnZS1waWxsXCI+PHNwYW4gY2xhc3M9XCJnYXVnZS1sYWJlbFwiPlNwZWVkPC9zcGFuPjxzcGFuIGNsYXNzPVwiZ2F1Z2UtdmFsXCIgaWQ9XCJodWQtc3BlZWRcIj4tLTwvc3Bhbj48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMudmF1bHRWYWwgPSBzdGF0cy5xdWVyeVNlbGVjdG9yKCcjaHVkLXZhdWx0JykhO1xuICAgIHRoaXMuc2NvcmVWYWwgPSBzdGF0cy5xdWVyeVNlbGVjdG9yKCcjaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuc3RyZWFrVmFsID0gc3RhdHMucXVlcnlTZWxlY3RvcignI2h1ZC1zdHJlYWsnKSE7XG4gICAgdGhpcy5zcGVlZFZhbCA9IHN0YXRzLnF1ZXJ5U2VsZWN0b3IoJyNodWQtc3BlZWQnKSE7XG5cbiAgICBjb25zdCBjb250cm9scyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGNvbnRyb2xzLmNsYXNzTmFtZSA9ICdodWQtY29udHJvbHMnO1xuXG4gICAgdGhpcy50dXRvcmlhbEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIHRoaXMudHV0b3JpYWxCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIHRoaXMudHV0b3JpYWxCdG4uY2xhc3NOYW1lID0gJ2JyYXNzLWJ0biBhY3RpdmUnO1xuICAgIHRoaXMudHV0b3JpYWxCdG4udGV4dENvbnRlbnQgPSAnSGludHM6IE9OJztcblxuICAgIHRoaXMubXV0ZUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIHRoaXMubXV0ZUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgdGhpcy5tdXRlQnRuLmNsYXNzTmFtZSA9ICdicmFzcy1idG4nO1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9ICdTb3VuZDogT04nO1xuXG4gICAgdGhpcy5maW5pc2hCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICB0aGlzLmZpbmlzaEJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgdGhpcy5maW5pc2hCdG4uY2xhc3NOYW1lID0gJ2JyYXNzLWJ0bic7XG4gICAgdGhpcy5maW5pc2hCdG4udGV4dENvbnRlbnQgPSAnU3VtbWFyeSc7XG5cbiAgICBjb250cm9scy5hcHBlbmQodGhpcy50dXRvcmlhbEJ0biwgdGhpcy5tdXRlQnRuLCB0aGlzLmZpbmlzaEJ0bik7XG4gICAgdGhpcy5odWRCYXIuYXBwZW5kKHN0YXRzLCBjb250cm9scyk7XG5cbiAgICAvLyAyLiBTdGF0dXMgLyBUdXRvcmlhbCBTdHJpcFxuICAgIHRoaXMuc3RhdHVzU3RyaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aGlzLnN0YXR1c1N0cmlwLmNsYXNzTmFtZSA9ICdzdGF0dXMtc3RyaXAnO1xuXG4gICAgLy8gMy4gVHdpbi1DeWxpbmRlciBWYXVsdCBTdGFnZVxuICAgIHRoaXMudmF1bHRTdGFnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ21haW4nKTtcbiAgICB0aGlzLnZhdWx0U3RhZ2UuY2xhc3NOYW1lID0gJ3ZhdWx0LXN0YWdlJztcblxuICAgIC8vIExlZnQgQW5jaG9yIEN5bGluZGVyXG4gICAgdGhpcy5sZWZ0Q2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NlY3Rpb24nKTtcbiAgICB0aGlzLmxlZnRDYXJkLmNsYXNzTmFtZSA9ICdjeWxpbmRlci1jYXJkJztcbiAgICB0aGlzLmxlZnRDYXJkLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJjeWxpbmRlci1oZWFkZXJcIj48c3Bhbj5MZWZ0IEN5bGluZGVyPC9zcGFuPjxzcGFuPkFuY2hvciBQYWlyPC9zcGFuPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImFuY2hvci13aW5kb3dcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBhaXItdGV4dFwiIGlkPVwibGVmdC1wYWlyXCI+c2NhbHBlbCA8c3BhbiBjbGFzcz1cInBhaXItY29sb25cIj46PC9zcGFuPiBzdXJnZW9uPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwYWlyLXN1Ym5vdGVcIiBpZD1cImxlZnQtc3Vibm90ZVwiPkZpcnN0IHRlcm0gXHUyMTkyIFNlY29uZCB0ZXJtPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubGVmdFBhaXJUZXh0ID0gdGhpcy5sZWZ0Q2FyZC5xdWVyeVNlbGVjdG9yKCcjbGVmdC1wYWlyJykhO1xuICAgIHRoaXMubGVmdFN1Ym5vdGUgPSB0aGlzLmxlZnRDYXJkLnF1ZXJ5U2VsZWN0b3IoJyNsZWZ0LXN1Ym5vdGUnKSE7XG5cbiAgICAvLyBDZW50ZXIgQmFsYW5jZSBGdWxjcnVtIFNvY2tldFxuICAgIGNvbnN0IGZ1bGNydW1Db2wgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBmdWxjcnVtQ29sLmNsYXNzTmFtZSA9ICdmdWxjcnVtLWNvbHVtbic7XG4gICAgdGhpcy5mdWxjcnVtU29ja2V0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy5mdWxjcnVtU29ja2V0LmNsYXNzTmFtZSA9ICdmdWxjcnVtLXNvY2tldCc7XG4gICAgdGhpcy5mdWxjcnVtU29ja2V0LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJmdWxjcnVtLXNvY2tldC1raWNrZXJcIiBpZD1cImZ1bGNydW0ta2lja2VyXCI+QmFsYW5jZSBGdWxjcnVtPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZnVsY3J1bS1zb2NrZXQtdGl0bGVcIiBpZD1cImZ1bGNydW0tdGl0bGVcIj5TZWxlY3QgQnJpZGdlIFx1MjE5MzwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImZ1bGNydW0tc29ja2V0LWRlc2NcIiBpZD1cImZ1bGNydW0tZGVzY1wiPkxvY2sgcmVsYXRpb25zaGlwIGZpcnN0PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLmZ1bGNydW1LaWNrZXIgPSB0aGlzLmZ1bGNydW1Tb2NrZXQucXVlcnlTZWxlY3RvcignI2Z1bGNydW0ta2lja2VyJykhO1xuICAgIHRoaXMuZnVsY3J1bVRpdGxlID0gdGhpcy5mdWxjcnVtU29ja2V0LnF1ZXJ5U2VsZWN0b3IoJyNmdWxjcnVtLXRpdGxlJykhO1xuICAgIHRoaXMuZnVsY3J1bURlc2MgPSB0aGlzLmZ1bGNydW1Tb2NrZXQucXVlcnlTZWxlY3RvcignI2Z1bGNydW0tZGVzYycpITtcbiAgICBmdWxjcnVtQ29sLmFwcGVuZCh0aGlzLmZ1bGNydW1Tb2NrZXQpO1xuXG4gICAgLy8gUmlnaHQgUm90YXRhYmxlIFR1bWJsZXIgQ3lsaW5kZXJcbiAgICB0aGlzLnJpZ2h0Q2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NlY3Rpb24nKTtcbiAgICB0aGlzLnJpZ2h0Q2FyZC5jbGFzc05hbWUgPSAnY3lsaW5kZXItY2FyZCc7XG4gICAgdGhpcy5yaWdodENhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImN5bGluZGVyLWhlYWRlclwiPjxzcGFuPlJpZ2h0IFR1bWJsZXI8L3NwYW4+PHNwYW4gaWQ9XCJyaWdodC1iYWRnZVwiPlNhbWUgT3JkZXI8L3NwYW4+PC9kaXY+XG4gICAgYDtcbiAgICB0aGlzLnJpZ2h0SGVhZGVyQmFkZ2UgPSB0aGlzLnJpZ2h0Q2FyZC5xdWVyeVNlbGVjdG9yKCcjcmlnaHQtYmFkZ2UnKSE7XG5cbiAgICBjb25zdCB0dW1ibGVyQm9keSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHR1bWJsZXJCb2R5LmNsYXNzTmFtZSA9ICd0dW1ibGVyLWJvZHknO1xuXG4gICAgdGhpcy50dW1ibGVyRHJ1bSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudHVtYmxlckRydW0uY2xhc3NOYW1lID0gJ3R1bWJsZXItZHJ1bSc7XG4gICAgdGhpcy5wcmV2U2xvdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMucHJldlNsb3QuY2xhc3NOYW1lID0gJ3R1bWJsZXItc2xvdCBnaG9zdCc7XG4gICAgdGhpcy5jdXJyU2xvdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMuY3VyclNsb3QuY2xhc3NOYW1lID0gJ3R1bWJsZXItc2xvdCBjdXJyZW50JztcbiAgICB0aGlzLm5leHRTbG90ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy5uZXh0U2xvdC5jbGFzc05hbWUgPSAndHVtYmxlci1zbG90IGdob3N0JztcbiAgICB0aGlzLnR1bWJsZXJEcnVtLmFwcGVuZCh0aGlzLnByZXZTbG90LCB0aGlzLmN1cnJTbG90LCB0aGlzLm5leHRTbG90KTtcblxuICAgIGNvbnN0IGFycm93cyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGFycm93cy5jbGFzc05hbWUgPSAndHVtYmxlci1hcnJvd3MnO1xuICAgIHRoaXMudXBCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICB0aGlzLnVwQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICB0aGlzLnVwQnRuLmNsYXNzTmFtZSA9ICdhcnJvdy1idG4nO1xuICAgIHRoaXMudXBCdG4uc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgJ1JvdGF0ZSB0dW1ibGVyIHVwJyk7XG4gICAgdGhpcy51cEJ0bi50ZXh0Q29udGVudCA9ICdcdTI1QjInO1xuXG4gICAgdGhpcy5kb3duQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgdGhpcy5kb3duQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICB0aGlzLmRvd25CdG4uY2xhc3NOYW1lID0gJ2Fycm93LWJ0bic7XG4gICAgdGhpcy5kb3duQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsICdSb3RhdGUgdHVtYmxlciBkb3duJyk7XG4gICAgdGhpcy5kb3duQnRuLnRleHRDb250ZW50ID0gJ1x1MjVCQyc7XG4gICAgYXJyb3dzLmFwcGVuZCh0aGlzLnVwQnRuLCB0aGlzLmRvd25CdG4pO1xuXG4gICAgdHVtYmxlckJvZHkuYXBwZW5kKHRoaXMudHVtYmxlckRydW0sIGFycm93cyk7XG5cbiAgICBjb25zdCBsb2NrUm93ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbG9ja1Jvdy5jbGFzc05hbWUgPSAnbG9jay1hY3Rpb24tcm93JztcbiAgICB0aGlzLnR1bWJsZXJJZHhMYWJlbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICB0aGlzLnR1bWJsZXJJZHhMYWJlbC5jbGFzc05hbWUgPSAndHVtYmxlci1pbmRleCc7XG4gICAgdGhpcy50dW1ibGVySWR4TGFiZWwudGV4dENvbnRlbnQgPSAnRGlhbCAxIC8gNSc7XG5cbiAgICB0aGlzLmxvY2tCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICB0aGlzLmxvY2tCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIHRoaXMubG9ja0J0bi5jbGFzc05hbWUgPSAnYnJhc3MtYnRuIHByaW1hcnkgbG9jay1idG4nO1xuICAgIHRoaXMubG9ja0J0bi50ZXh0Q29udGVudCA9ICdMb2NrIFR1bWJsZXInO1xuICAgIGxvY2tSb3cuYXBwZW5kKHRoaXMudHVtYmxlcklkeExhYmVsLCB0aGlzLmxvY2tCdG4pO1xuXG4gICAgdGhpcy5yaWdodENhcmQuYXBwZW5kKHR1bWJsZXJCb2R5LCBsb2NrUm93KTtcbiAgICB0aGlzLnZhdWx0U3RhZ2UuYXBwZW5kKHRoaXMubGVmdENhcmQsIGZ1bGNydW1Db2wsIHRoaXMucmlnaHRDYXJkKTtcblxuICAgIC8vIDQuIEJvdHRvbSBSZWxhdGlvbnNoaXAgQnJpZGdlIFRyYXlcbiAgICB0aGlzLmJyaWRnZVRyYXlXcmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc2VjdGlvbicpO1xuICAgIHRoaXMuYnJpZGdlVHJheVdyYXAuY2xhc3NOYW1lID0gJ2JyaWRnZS10cmF5LXdyYXAnO1xuICAgIHRoaXMuYnJpZGdlVHJheVdyYXAuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImJyaWRnZS10cmF5LWhlYWRlclwiPlxuICAgICAgICA8c3Bhbj5SZWxhdGlvbnNoaXAgQnJpZGdlIENhcmRzPC9zcGFuPlxuICAgICAgICA8c3BhbiBpZD1cImJyaWRnZS10cmF5LWhpbnRcIiBjbGFzcz1cImRlc2t0b3Atb25seVwiPktleXMgMVx1MjAxMzggXHUwMEI3IEFycm93cyBSb3RhdGUgXHUwMEI3IEVudGVyIExvY2s8L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJicmlkZ2UtZ3JpZFwiIGlkPVwiYnJpZGdlLWdyaWRcIj48L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuYnJpZGdlVHJheUhpbnQgPSB0aGlzLmJyaWRnZVRyYXlXcmFwLnF1ZXJ5U2VsZWN0b3IoJyNicmlkZ2UtdHJheS1oaW50JykhO1xuICAgIHRoaXMuYnJpZGdlR3JpZCA9IHRoaXMuYnJpZGdlVHJheVdyYXAucXVlcnlTZWxlY3RvcignI2JyaWRnZS1ncmlkJykhO1xuXG4gICAgdGhpcy5yb290LmFwcGVuZCh0aGlzLmh1ZEJhciwgdGhpcy5zdGF0dXNTdHJpcCwgdGhpcy52YXVsdFN0YWdlLCB0aGlzLmJyaWRnZVRyYXlXcmFwKTtcblxuICAgIC8vIDUuIFRpdGxlIE92ZXJsYXkgKG92ZXIgbGl2ZSBhbmltYXRlZCBQaGFzZXIgYnJhc3MgdmF1bHQpXG4gICAgdGhpcy50aXRsZU1vZGFsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTmFtZSA9ICdtb2RhbC1vdmVybGF5JztcbiAgICB0aGlzLnRpdGxlTW9kYWwuaWQgPSAndGl0bGUtb3ZlcmxheSc7XG4gICAgdGhpcy50aXRsZU1vZGFsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ2YXVsdC1wbGFxdWVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBsYXF1ZS1raWNrZXJcIj5CcmFzcyBDbG9ja3dvcmsgV29yZC1Mb2dpYyBWYXVsdDwvZGl2PlxuICAgICAgICA8aDEgY2xhc3M9XCJwbGFxdWUtdGl0bGVcIj5BbmFsb2d5IFZhdWx0IExvY2tzbWl0aDwvaDE+XG4gICAgICAgIDxwIGNsYXNzPVwicGxhcXVlLWRlc2NcIj5DcmFjayB0d2luLWN5bGluZGVyIGJyYXNzIHZhdWx0cyBhY3Jvc3MgOCBhbmFsb2d5IHR5cGVzLiBMb2NrIHRoZSBoaWRkZW4gYnJpZGdlIG9uIHRoZSBiYWxhbmNlIGZ1bGNydW0sIHRoZW4gYWxpZ24gdGhlIHJpZ2h0IHR1bWJsZXIgaW4gdGhlIGV4YWN0IHNhbWUgb3JkZXIuPC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwicGxhcXVlLXN0ZXBzXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBsYXF1ZS1zdGVwXCI+XG4gICAgICAgICAgICA8c3Ryb25nPjEuIExvY2sgdGhlIEJyaWRnZTwvc3Ryb25nPlxuICAgICAgICAgICAgU3R1ZHkgdGhlIExlZnQgQ3lsaW5kZXIgcGFpciBhbmQgc25hcCBpdHMgcmVsYXRpb25zaGlwIGNhcmQgb250byB0aGUgZnVsY3J1bS5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGxhcXVlLXN0ZXBcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+Mi4gTWF0Y2ggRXhhY3QgT3JkZXI8L3N0cm9uZz5cbiAgICAgICAgICAgIFJvdGF0ZSB0aGUgUmlnaHQgVHVtYmxlciB0byBhIG1hdGNoaW5nIHBhaXJcdTIwMTR3YXRjaCBvdXQgZm9yIHJldmVyc2VkIHRyYXBzIGFuZCBydXN0ZWQgbG9ja3MhXG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGlkPVwidGl0bGUtYmVzdC1iYWRnZVwiIGNsYXNzPVwiaGludC1jaGlwXCIgc3R5bGU9XCJkaXNwbGF5Om5vbmU7XCI+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwbGFxdWUtYWN0aW9uc1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnJhc3MtYnRuIGFjdGl2ZVwiIGlkPVwidGl0bGUtdHV0b3JpYWwtYnRuXCI+VHV0b3JpYWwgSGludHM6IE9OPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJicmFzcy1idG4gcHJpbWFyeVwiIGlkPVwic3RhcnQtZ2FtZS1idG5cIj5FbnRlciBWYXVsdDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgdGhpcy50aXRsZUJlc3RCYWRnZSA9IHRoaXMudGl0bGVNb2RhbC5xdWVyeVNlbGVjdG9yKCcjdGl0bGUtYmVzdC1iYWRnZScpITtcbiAgICB0aGlzLnRpdGxlVHV0b3JpYWxUb2dnbGUgPSB0aGlzLnRpdGxlTW9kYWwucXVlcnlTZWxlY3RvcignI3RpdGxlLXR1dG9yaWFsLWJ0bicpITtcbiAgICB0aGlzLnN0YXJ0QnRuID0gdGhpcy50aXRsZU1vZGFsLnF1ZXJ5U2VsZWN0b3IoJyNzdGFydC1nYW1lLWJ0bicpITtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZCh0aGlzLnRpdGxlTW9kYWwpO1xuXG4gICAgLy8gNi4gU3VtbWFyeSAvIEVuZCBTaGlmdCBNb2RhbFxuICAgIHRoaXMuZW5kTW9kYWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0aGlzLmVuZE1vZGFsLmNsYXNzTmFtZSA9ICdtb2RhbC1vdmVybGF5IGhpZGRlbic7XG4gICAgdGhpcy5lbmRNb2RhbC5pZCA9ICdlbmQtb3ZlcmxheSc7XG4gICAgdGhpcy5lbmRNb2RhbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwidmF1bHQtcGxhcXVlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwbGFxdWUta2lja2VyXCI+TG9ja3NtaXRoIFNoaWZ0IExlZGdlcjwvZGl2PlxuICAgICAgICA8aDIgY2xhc3M9XCJwbGFxdWUtdGl0bGVcIj5WYXVsdCBTaGlmdCBDb21wbGV0ZTwvaDI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwbGFxdWUtc3RhdHMtZ3JpZFwiIGlkPVwiZW5kLXN0YXRzLWdyaWRcIj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBsYXF1ZS1hY3Rpb25zXCI+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJicmFzcy1idG5cIiBpZD1cImtlZXAtcGxheWluZy1idG5cIj5LZWVwIFVubG9ja2luZzwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnJhc3MtYnRuIHByaW1hcnlcIiBpZD1cInJlc3RhcnQtZ2FtZS1idG5cIj5OZXcgU2hpZnQ8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMuZW5kU3RhdHNHcmlkID0gdGhpcy5lbmRNb2RhbC5xdWVyeVNlbGVjdG9yKCcjZW5kLXN0YXRzLWdyaWQnKSE7XG4gICAgdGhpcy5rZWVwUGxheWluZ0J0biA9IHRoaXMuZW5kTW9kYWwucXVlcnlTZWxlY3RvcignI2tlZXAtcGxheWluZy1idG4nKSE7XG4gICAgdGhpcy5yZXN0YXJ0QnRuID0gdGhpcy5lbmRNb2RhbC5xdWVyeVNlbGVjdG9yKCcjcmVzdGFydC1nYW1lLWJ0bicpITtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZCh0aGlzLmVuZE1vZGFsKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZElucHV0cygpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jb250cm9sbGVyLnN0YXJ0R2FtZSgpKTtcbiAgICB0aGlzLnRpdGxlVHV0b3JpYWxUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIudG9nZ2xlVHV0b3JpYWwoKSk7XG4gICAgdGhpcy50dXRvcmlhbEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci50b2dnbGVUdXRvcmlhbCgpKTtcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIudG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmZpbmlzaEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5lbmRTZXNzaW9uKCkpO1xuICAgIHRoaXMua2VlcFBsYXlpbmdCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIuY29udGludWVTZXNzaW9uKCkpO1xuICAgIHRoaXMucmVzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5zdGFydEdhbWUoKSk7XG5cbiAgICB0aGlzLnVwQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jb250cm9sbGVyLnJvdGF0ZVR1bWJsZXIoLTEpKTtcbiAgICB0aGlzLmRvd25CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNvbnRyb2xsZXIucm90YXRlVHVtYmxlcigxKSk7XG4gICAgdGhpcy5wcmV2U2xvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5yb3RhdGVUdW1ibGVyKC0xKSk7XG4gICAgdGhpcy5uZXh0U2xvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5yb3RhdGVUdW1ibGVyKDEpKTtcbiAgICB0aGlzLmN1cnJTbG90LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jb250cm9sbGVyLmxvY2tUdW1ibGVyKCkpO1xuICAgIHRoaXMubG9ja0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5sb2NrVHVtYmxlcigpKTtcblxuICAgIC8vIFdoZWVsIHNjcm9sbCBvbiByaWdodCB0dW1ibGVyXG4gICAgdGhpcy50dW1ibGVyRHJ1bS5hZGRFdmVudExpc3RlbmVyKFxuICAgICAgJ3doZWVsJyxcbiAgICAgIChldikgPT4ge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAoTWF0aC5hYnMoZXYuZGVsdGFZKSA8IDQpIHJldHVybjtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnJvdGF0ZVR1bWJsZXIoZXYuZGVsdGFZID4gMCA/IDEgOiAtMSk7XG4gICAgICB9LFxuICAgICAgeyBwYXNzaXZlOiBmYWxzZSB9XG4gICAgKTtcblxuICAgIC8vIFRvdWNoIC8gcG9pbnRlciBzd2lwZSBvbiByaWdodCB0dW1ibGVyXG4gICAgdGhpcy50dW1ibGVyRHJ1bS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChldikgPT4ge1xuICAgICAgdGhpcy5kcmFnU3RhcnRZID0gZXYuY2xpZW50WTtcbiAgICB9KTtcbiAgICB0aGlzLnR1bWJsZXJEcnVtLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGV2KSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnU3RhcnRZID09PSBudWxsKSByZXR1cm47XG4gICAgICBjb25zdCBkeSA9IGV2LmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFk7XG4gICAgICBpZiAoTWF0aC5hYnMoZHkpID49IDI2KSB7XG4gICAgICAgIHRoaXMuY29udHJvbGxlci5yb3RhdGVUdW1ibGVyKGR5ID4gMCA/IC0xIDogMSk7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IGV2LmNsaWVudFk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgY29uc3QgY2xlYXJEcmFnID0gKCkgPT4ge1xuICAgICAgdGhpcy5kcmFnU3RhcnRZID0gbnVsbDtcbiAgICB9O1xuICAgIHRoaXMudHVtYmxlckRydW0uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgY2xlYXJEcmFnKTtcbiAgICB0aGlzLnR1bWJsZXJEcnVtLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBjbGVhckRyYWcpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZXYpID0+IHtcbiAgICAgIGNvbnN0IHNuYXAgPSB0aGlzLmNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKTtcbiAgICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNvbnRyb2xsZXIuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIGlmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY29udHJvbGxlci5zdGFydEdhbWUoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChldi5rZXkgPT09ICdBcnJvd1VwJyB8fCBldi5rZXkgPT09ICd3JyB8fCBldi5rZXkgPT09ICdXJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmNvbnRyb2xsZXIucm90YXRlVHVtYmxlcigtMSk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93RG93bicgfHwgZXYua2V5ID09PSAncycgfHwgZXYua2V5ID09PSAnUycpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnJvdGF0ZVR1bWJsZXIoMSk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0VudGVyJyB8fCBldi5rZXkgPT09ICcgJykge1xuICAgICAgICBpZiAoc25hcC5zdGVwID09PSAndHVtYmxlcicpIHtcbiAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY29udHJvbGxlci5sb2NrVHVtYmxlcigpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA+PSAnMScgJiYgZXYua2V5IDw9ICc4JyAmJiBzbmFwLnN0ZXAgPT09ICdicmlkZ2UnICYmIHNuYXAucHV6emxlKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihldi5rZXkpIC0gMTtcbiAgICAgICAgY29uc3QgdHlwZUlkID0gc25hcC5wdXp6bGUuYnJpZGdlT3B0aW9uc1tpZHhdO1xuICAgICAgICBpZiAodHlwZUlkKSB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNvbnRyb2xsZXIuc2VsZWN0QnJpZGdlKHR5cGVJZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnbScgfHwgZXYua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnRvZ2dsZU11dGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAndCcgfHwgZXYua2V5ID09PSAnVCcpIHtcbiAgICAgICAgdGhpcy5jb250cm9sbGVyLnRvZ2dsZVR1dG9yaWFsKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcihzbmFwOiBHYW1lU25hcHNob3QpOiB2b2lkIHtcbiAgICAvLyBNb2RhbCB2aXNpYmlsaXR5XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmVuZE1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcblxuICAgIGNvbnN0IGdhbWVwbGF5VmlzaWJsZSA9IHNuYXAuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgdGhpcy5yb290LnN0eWxlLnZpc2liaWxpdHkgPSBnYW1lcGxheVZpc2libGUgPyAndmlzaWJsZScgOiAnaGlkZGVuJztcblxuICAgIC8vIFRpdGxlIG1vZGFsIHJlY29yZHMgJiB0dXRvcmlhbCB0b2dnbGVcbiAgICBpZiAoc25hcC5oaWdoU2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdEJhZGdlLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWZsZXgnO1xuICAgICAgdGhpcy50aXRsZUJlc3RCYWRnZS50ZXh0Q29udGVudCA9IGBCZXN0IFNjb3JlOiAke3NuYXAuaGlnaFNjb3JlfSBcdTAwQjcgQmVzdCBTdHJlYWs6ICR7c25hcC5iZXN0U3RyZWFrfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0QmFkZ2Uuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB9XG4gICAgdGhpcy50aXRsZVR1dG9yaWFsVG9nZ2xlLnRleHRDb250ZW50ID0gc25hcC50dXRvcmlhbE1vZGUgPyAnVHV0b3JpYWwgSGludHM6IE9OJyA6ICdUdXRvcmlhbCBIaW50czogT0ZGJztcbiAgICB0aGlzLnRpdGxlVHV0b3JpYWxUb2dnbGUuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC50dXRvcmlhbE1vZGUpO1xuXG4gICAgLy8gRW5kIG1vZGFsIHN0YXRzXG4gICAgaWYgKHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICB0aGlzLmVuZFN0YXRzR3JpZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJwbGFxdWUtc3RhdFwiPjxkaXYgY2xhc3M9XCJwbGFxdWUtc3RhdC1sYWJlbFwiPlZhdWx0cyBPcGVuZWQ8L2Rpdj48ZGl2IGNsYXNzPVwicGxhcXVlLXN0YXQtdmFsXCI+JHtzbmFwLnZhdWx0c09wZW5lZH08L2Rpdj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBsYXF1ZS1zdGF0XCI+PGRpdiBjbGFzcz1cInBsYXF1ZS1zdGF0LWxhYmVsXCI+U2NvcmUgKEJlc3QgJHtzbmFwLmhpZ2hTY29yZX0pPC9kaXY+PGRpdiBjbGFzcz1cInBsYXF1ZS1zdGF0LXZhbFwiPiR7c25hcC5zY29yZX08L2Rpdj48L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInBsYXF1ZS1zdGF0XCI+PGRpdiBjbGFzcz1cInBsYXF1ZS1zdGF0LWxhYmVsXCI+QmVzdCBTdHJlYWs8L2Rpdj48ZGl2IGNsYXNzPVwicGxhcXVlLXN0YXQtdmFsXCI+JHtzbmFwLmJlc3RTdHJlYWt9PC9kaXY+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJwbGFxdWUtc3RhdFwiPjxkaXYgY2xhc3M9XCJwbGFxdWUtc3RhdC1sYWJlbFwiPkF2ZyBTcGVlZDwvZGl2PjxkaXYgY2xhc3M9XCJwbGFxdWUtc3RhdC12YWxcIj4ke3NuYXAuYXZnU3BlZWRTZWMgPiAwID8gYCR7c25hcC5hdmdTcGVlZFNlY31zYCA6ICctLSd9PC9kaXY+PC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIC8vIEhVRCBidXR0b25zXG4gICAgdGhpcy50dXRvcmlhbEJ0bi50ZXh0Q29udGVudCA9IHNuYXAudHV0b3JpYWxNb2RlID8gJ0hpbnRzOiBPTicgOiAnSGludHM6IE9GRic7XG4gICAgdGhpcy50dXRvcmlhbEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnR1dG9yaWFsTW9kZSk7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gc25hcC5tdXRlZCA/ICdTb3VuZDogT0ZGJyA6ICdTb3VuZDogT04nO1xuXG4gICAgaWYgKCFzbmFwLnB1enpsZSkgcmV0dXJuO1xuICAgIGNvbnN0IHAgPSBzbmFwLnB1enpsZTtcblxuICAgIC8vIFRvcCBIVUQgZ2F1Z2VzXG4gICAgdGhpcy52YXVsdFZhbC50ZXh0Q29udGVudCA9IGAjJHtwLnZhdWx0TnVtYmVyfWA7XG4gICAgdGhpcy5zY29yZVZhbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICB0aGlzLnN0cmVha1ZhbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnN0cmVhayk7XG4gICAgdGhpcy5zcGVlZFZhbC50ZXh0Q29udGVudCA9IHNuYXAuYXZnU3BlZWRTZWMgPiAwID8gYCR7c25hcC5hdmdTcGVlZFNlY31zL3ZgIDogJy0tJztcblxuICAgIC8vIFN0YXR1cyBTdHJpcFxuICAgIHRoaXMuc3RhdHVzU3RyaXAuY2xhc3NOYW1lID0gJ3N0YXR1cy1zdHJpcCc7XG4gICAgaWYgKHNuYXAuZmVlZGJhY2tLaW5kID09PSAnZXJyb3InKSB0aGlzLnN0YXR1c1N0cmlwLmNsYXNzTGlzdC5hZGQoJ2Vycm9yJyk7XG4gICAgZWxzZSBpZiAoc25hcC5mZWVkYmFja0tpbmQgPT09ICdzdWNjZXNzJykgdGhpcy5zdGF0dXNTdHJpcC5jbGFzc0xpc3QuYWRkKCdzdWNjZXNzJyk7XG4gICAgZWxzZSBpZiAoc25hcC5mZWVkYmFja0tpbmQgPT09ICdydXN0ZWQnKSB0aGlzLnN0YXR1c1N0cmlwLmNsYXNzTGlzdC5hZGQoJ3J1c3RlZCcpO1xuXG4gICAgY29uc3QgY2hpcHM6IHN0cmluZ1tdID0gW107XG4gICAgaWYgKHNuYXAudHV0b3JpYWxNb2RlKSB7XG4gICAgICBjb25zdCBoaW50V29yZCA9IHNuYXAuc3RlcCA9PT0gJ2JyaWRnZScgPyBwLnR1dG9yaWFsSGludCA6ICdTYW1lIE9yZGVyJztcbiAgICAgIGNoaXBzLnB1c2goYDxzcGFuIGNsYXNzPVwiaGludC1jaGlwXCI+SGludDogJHtoaW50V29yZH08L3NwYW4+YCk7XG4gICAgfVxuICAgIGlmIChwLmlzUnVzdGVkKSB7XG4gICAgICBjaGlwcy5wdXNoKGA8c3BhbiBjbGFzcz1cInJ1c3QtY2hpcFwiPlJ1c3RlZCAke3AucnVzdFN0YWdlfS8ke3AucnVzdFRvdGFsfTwvc3Bhbj5gKTtcbiAgICB9XG4gICAgdGhpcy5zdGF0dXNTdHJpcC5pbm5lckhUTUwgPSBgJHtjaGlwcy5qb2luKCcnKX08c3Bhbj4ke3NuYXAuZmVlZGJhY2tUZXh0fTwvc3Bhbj5gO1xuXG4gICAgLy8gTGVmdCBDeWxpbmRlclxuICAgIHRoaXMubGVmdFBhaXJUZXh0LmlubmVySFRNTCA9IGAke3AubGVmdFBhaXIuZmlyc3R9IDxzcGFuIGNsYXNzPVwicGFpci1jb2xvblwiPjo8L3NwYW4+ICR7cC5sZWZ0UGFpci5zZWNvbmR9YDtcbiAgICB0aGlzLmxlZnRTdWJub3RlLnRleHRDb250ZW50ID1cbiAgICAgIHNuYXAuc3RlcCA9PT0gJ2JyaWRnZScgPyAnRmluZCB0aGUgcmVsYXRpb25zaGlwIGJyaWRnZSBiZWxvdycgOiAnTWF0Y2ggdGhpcyBleGFjdCBvcmRlciBcdTIxOTInO1xuICAgIHRoaXMubGVmdENhcmQuY2xhc3NOYW1lID0gJ2N5bGluZGVyLWNhcmQnO1xuICAgIGlmIChzbmFwLnN0ZXAgPT09ICdicmlkZ2UnKSB0aGlzLmxlZnRDYXJkLmNsYXNzTGlzdC5hZGQoJ3N0ZXAtYWN0aXZlJyk7XG4gICAgaWYgKHNuYXAuc3RlcCA9PT0gJ3VubG9ja2luZycpIHRoaXMubGVmdENhcmQuY2xhc3NMaXN0LmFkZCgnbG9ja2VkLXdpbicpO1xuXG4gICAgLy8gQ2VudGVyIEZ1bGNydW0gU29ja2V0XG4gICAgaWYgKHNuYXAuc2VsZWN0ZWRCcmlkZ2UpIHtcbiAgICAgIGNvbnN0IG1ldGEgPSBBTkFMT0dZX1RZUEVTW3NuYXAuc2VsZWN0ZWRCcmlkZ2VdO1xuICAgICAgdGhpcy5mdWxjcnVtU29ja2V0LmNsYXNzTGlzdC5hZGQoJ2xvY2tlZCcpO1xuICAgICAgdGhpcy5mdWxjcnVtS2lja2VyLnRleHRDb250ZW50ID0gJ0JyaWRnZSBMb2NrZWQnO1xuICAgICAgdGhpcy5mdWxjcnVtVGl0bGUudGV4dENvbnRlbnQgPSBtZXRhLmxhYmVsO1xuICAgICAgdGhpcy5mdWxjcnVtRGVzYy50ZXh0Q29udGVudCA9IG1ldGEuZGVzY3JpcHRpb247XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZnVsY3J1bVNvY2tldC5jbGFzc0xpc3QucmVtb3ZlKCdsb2NrZWQnKTtcbiAgICAgIHRoaXMuZnVsY3J1bUtpY2tlci50ZXh0Q29udGVudCA9ICdTdGVwIDEgXHUwMEI3IEZ1bGNydW0nO1xuICAgICAgdGhpcy5mdWxjcnVtVGl0bGUudGV4dENvbnRlbnQgPSAnU2VsZWN0IEJyaWRnZSBcdTIxOTMnO1xuICAgICAgdGhpcy5mdWxjcnVtRGVzYy50ZXh0Q29udGVudCA9ICdUYXAgYSBjYXJkIGJlbG93IHRvIGxldmVsIHNjYWxlJztcbiAgICB9XG5cbiAgICAvLyBSaWdodCBUdW1ibGVyIEN5bGluZGVyXG4gICAgdGhpcy5yaWdodENhcmQuY2xhc3NOYW1lID0gJ2N5bGluZGVyLWNhcmQnO1xuICAgIGlmIChwLmlzUnVzdGVkKSB0aGlzLnJpZ2h0Q2FyZC5jbGFzc0xpc3QuYWRkKCdydXN0ZWQnKTtcbiAgICBpZiAoc25hcC5zdGVwID09PSAndHVtYmxlcicpIHRoaXMucmlnaHRDYXJkLmNsYXNzTGlzdC5hZGQoJ3N0ZXAtYWN0aXZlJyk7XG4gICAgaWYgKHNuYXAuc3RlcCA9PT0gJ3VubG9ja2luZycpIHRoaXMucmlnaHRDYXJkLmNsYXNzTGlzdC5hZGQoJ2xvY2tlZC13aW4nKTtcbiAgICBpZiAoc25hcC5zdGVwID09PSAnZXJyb3JfZGVsYXknICYmIHNuYXAuc2VsZWN0ZWRCcmlkZ2UpIHRoaXMucmlnaHRDYXJkLmNsYXNzTGlzdC5hZGQoJ3NoYWtlJyk7XG5cbiAgICB0aGlzLnJpZ2h0SGVhZGVyQmFkZ2UudGV4dENvbnRlbnQgPSBwLmlzUnVzdGVkXG4gICAgICA/IGBSdXN0ZWQgKCR7cC5ydXN0U3RhZ2V9LyR7cC5ydXN0VG90YWx9KWBcbiAgICAgIDogJ01hdGNoIE9yZGVyJztcblxuICAgIGNvbnN0IG9wdHMgPSBwLnJpZ2h0T3B0aW9ucztcbiAgICBjb25zdCBsZW4gPSBvcHRzLmxlbmd0aDtcbiAgICBjb25zdCBwcmV2T3B0ID0gb3B0c1soc25hcC50dW1ibGVySW5kZXggLSAxICsgbGVuKSAlIGxlbl07XG4gICAgY29uc3QgY3Vyck9wdCA9IG9wdHNbc25hcC50dW1ibGVySW5kZXhdO1xuICAgIGNvbnN0IG5leHRPcHQgPSBvcHRzWyhzbmFwLnR1bWJsZXJJbmRleCArIDEpICUgbGVuXTtcblxuICAgIHRoaXMucHJldlNsb3QudGV4dENvbnRlbnQgPSBgJHtwcmV2T3B0LmZpcnN0fSA6ICR7cHJldk9wdC5zZWNvbmR9YDtcbiAgICB0aGlzLmN1cnJTbG90LmlubmVySFRNTCA9IGA8ZGl2IGNsYXNzPVwicGFpci10ZXh0XCI+JHtjdXJyT3B0LmZpcnN0fSA8c3BhbiBjbGFzcz1cInBhaXItY29sb25cIj46PC9zcGFuPiAke2N1cnJPcHQuc2Vjb25kfTwvZGl2PmA7XG4gICAgdGhpcy5uZXh0U2xvdC50ZXh0Q29udGVudCA9IGAke25leHRPcHQuZmlyc3R9IDogJHtuZXh0T3B0LnNlY29uZH1gO1xuXG4gICAgY29uc3QgdHVtYmxlckVuYWJsZWQgPSBzbmFwLnN0ZXAgPT09ICd0dW1ibGVyJztcbiAgICB0aGlzLnR1bWJsZXJEcnVtLmNsYXNzTGlzdC50b2dnbGUoJ2Rpc2FibGVkJywgc25hcC5zdGVwID09PSAnYnJpZGdlJyk7XG4gICAgdGhpcy51cEJ0bi5kaXNhYmxlZCA9IHNuYXAuc3RlcCA9PT0gJ3VubG9ja2luZycgfHwgc25hcC5zdGVwID09PSAnZXJyb3JfZGVsYXknO1xuICAgIHRoaXMuZG93bkJ0bi5kaXNhYmxlZCA9IHNuYXAuc3RlcCA9PT0gJ3VubG9ja2luZycgfHwgc25hcC5zdGVwID09PSAnZXJyb3JfZGVsYXknO1xuICAgIHRoaXMubG9ja0J0bi5kaXNhYmxlZCA9ICF0dW1ibGVyRW5hYmxlZDtcbiAgICB0aGlzLmxvY2tCdG4udGV4dENvbnRlbnQgPVxuICAgICAgcC5pc1J1c3RlZCAmJiBwLnJ1c3RTdGFnZSA9PT0gMCA/ICdDcmFjayBSdXN0ICgxLzIpJyA6ICdMb2NrIFR1bWJsZXInO1xuICAgIHRoaXMudHVtYmxlcklkeExhYmVsLnRleHRDb250ZW50ID0gYERpYWwgJHtzbmFwLnR1bWJsZXJJbmRleCArIDF9IC8gJHtsZW59YDtcblxuICAgIC8vIEJyaWRnZSBDYXJkIFRyYXkgKHJlYnVpbGQgb25seSB3aGVuIHZhdWx0L29wdGlvbnMgY2hhbmdlLCB0aGVuIHVwZGF0ZSBzdGF0ZXMpXG4gICAgY29uc3QgYnJpZGdlS2V5ID0gYCR7cC52YXVsdE51bWJlcn06JHtwLmJyaWRnZU9wdGlvbnMuam9pbignLCcpfWA7XG4gICAgaWYgKGJyaWRnZUtleSAhPT0gdGhpcy5sYXN0QnJpZGdlS2V5IHx8IHAudmF1bHROdW1iZXIgIT09IHRoaXMubGFzdFZhdWx0TnVtYmVyKSB7XG4gICAgICB0aGlzLmxhc3RCcmlkZ2VLZXkgPSBicmlkZ2VLZXk7XG4gICAgICB0aGlzLmxhc3RWYXVsdE51bWJlciA9IHAudmF1bHROdW1iZXI7XG4gICAgICB0aGlzLmJyaWRnZUdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgICBwLmJyaWRnZU9wdGlvbnMuZm9yRWFjaCgodHlwZUlkLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IG1ldGEgPSBBTkFMT0dZX1RZUEVTW3R5cGVJZF07XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ2JyaWRnZS1jYXJkJztcbiAgICAgICAgYnRuLmRhdGFzZXQudHlwZUlkID0gdHlwZUlkO1xuICAgICAgICBidG4uc3R5bGUuc2V0UHJvcGVydHkoJy0tY2FyZC1hY2NlbnQnLCBtZXRhLmFjY2VudEhleCk7XG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJyaWRnZS1jYXJkLXRvcFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJicmlkZ2UtY2FyZC1uYW1lXCI+JHttZXRhLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYnJpZGdlLWNhcmQta2V5XCI+JHtpICsgMX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJyaWRnZS1jYXJkLWRlc2NcIj4ke21ldGEuZGVzY3JpcHRpb259PC9kaXY+XG4gICAgICAgIGA7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY29udHJvbGxlci5zZWxlY3RCcmlkZ2UodHlwZUlkKSk7XG4gICAgICAgIHRoaXMuYnJpZGdlR3JpZC5hcHBlbmQoYnRuKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYnJpZGdlVHJheUhpbnQudGV4dENvbnRlbnQgPVxuICAgICAgc25hcC5zdGVwID09PSAnYnJpZGdlJ1xuICAgICAgICA/ICdLZXlzIDFcdTIwMTM4IFNlbGVjdCBCcmlkZ2UnXG4gICAgICAgIDogJ0Fycm93cyAvIFNjcm9sbCBSb3RhdGUgXHUwMEI3IEVudGVyIExvY2snO1xuXG4gICAgY29uc3QgY2FyZEVscyA9IHRoaXMuYnJpZGdlR3JpZC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmJyaWRnZS1jYXJkJyk7XG4gICAgY2FyZEVscy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IHRpZCA9IGJ0bi5kYXRhc2V0LnR5cGVJZDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IHNuYXAuc3RlcCAhPT0gJ2JyaWRnZSc7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBzbmFwLnNlbGVjdGVkQnJpZGdlID09PSB0aWQpO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3dyb25nLWZsYXNoJywgc25hcC53cm9uZ0JyaWRnZUlkID09PSB0aWQpO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFBLGlCQUMzRCxDQUFDLFFBQVEsUUFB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SyxTQUFTLFVBQVcsWUFBVyxZQUFZO0FBQUEsVUFDdEQ7QUFDQSxjQUFJLFlBQVksQ0FBQyxFQUFHLFlBQVcsZUFBZTtBQUFBLFFBQ2hELFdBQVcsS0FBSyxXQUFXLGNBQWMsWUFBWSxDQUFDLEdBQUc7QUFDdkQscUJBQVcsVUFBVTtBQUFBLFFBQ3ZCO0FBQ0Esc0JBQWM7QUFBQSxNQUNoQjtBQUNBLDRCQUFzQixXQUFXO0FBQUEsSUFDbkM7QUFDQSwwQkFBc0IsV0FBVztBQUdqQyxXQUFPLE9BQU87QUFBQSxNQUNaLElBQUksUUFBUTtBQUNWLGVBQU8sV0FBVyxZQUFZO0FBQUEsTUFDaEM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxVQUFVLElBQUksQ0FBQztBQUNuRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIscUJBQVcsU0FBUyxFQUFFO0FBQUEsUUFDeEI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sbUJBQVcsVUFBVSxJQUFJO0FBQ3pCLG1CQUFXLE1BQU0sTUFBTSxZQUFZO0FBQUEsTUFDckM7QUFBQSxNQUNBLFNBQVM7QUFDUCxtQkFBVyxVQUFVLEtBQUs7QUFDMUIsbUJBQVcsTUFBTSxPQUFPLFlBQVk7QUFBQSxNQUN0QztBQUFBLE1BQ0EsWUFBWTtBQUNWLG1CQUFXLFVBQVU7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsYUFBYSxRQUF1QjtBQUNsQyxtQkFBVyxhQUFhLE1BQU07QUFBQSxNQUNoQztBQUFBLE1BQ0EsY0FBYyxPQUFlO0FBQzNCLG1CQUFXLGNBQWMsS0FBSztBQUFBLE1BQ2hDO0FBQUEsTUFDQSxjQUFjO0FBQ1osbUJBQVcsWUFBWTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxpQkFBaUI7QUFDZixtQkFBVyxlQUFlO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGFBQWE7QUFDWCxtQkFBVyxXQUFXO0FBQUEsTUFDeEI7QUFBQSxNQUNBLGFBQWE7QUFDWCxtQkFBVyxXQUFXO0FBQUEsTUFDeEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgImxlZnRQYWlyIiwgImJyaWRnZU9wdGlvbnMiLCAicmlnaHRPcHRpb25zIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
