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

  // ../tmp/pf-build-phaser-shim-ZFoGkN/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ZFoGkN/phaser-global-shim.cjs"(exports, module) {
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
  var ExpeditionAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "root_shard_constellations_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_expedition.mp3",
        chisel: "assets/audio/sfx_chisel.wav",
        slot: "assets/audio/sfx_slot.wav",
        unslot: "assets/audio/sfx_unslot.wav",
        bloom: "assets/audio/sfx_bloom.wav",
        constellation: "assets/audio/sfx_constellation.wav",
        mixup: "assets/audio/sfx_mixup.wav",
        compass: "assets/audio/sfx_compass.wav",
        click: "assets/audio/sfx_click.wav",
        headline_ok: "assets/audio/sfx_headline_ok.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 900 });
      }
    }
    playSfx(key, jitter = 0.04) {
      this.manager.unlock();
      this.manager.playSfx(key, { jitter });
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var audio = new ExpeditionAudio();

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameBus = new eventemitter3_default();

  // src/scenes/DigSiteScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/rootsData.ts
  var DIG_SITES = [
    {
      id: "chron",
      root: "chron",
      origin: "Greek",
      meaning: "time",
      siteName: "Sundial Vault",
      accentColor: 16042347,
      shards: [
        { id: "c-root", text: "chron", kind: "root", meaning: "time" },
        { id: "c-p1", text: "syn-", kind: "prefix", meaning: "together / same", encrusted: true },
        { id: "c-p2", text: "pre-", kind: "prefix", meaning: "before" },
        { id: "c-s1", text: "-ological", kind: "suffix", meaning: "in the order/study of", encrusted: true },
        { id: "c-s2", text: "-ize", kind: "suffix", meaning: "to make or cause" },
        { id: "c-s3", text: "-icle", kind: "suffix", meaning: "written record / small part", encrusted: true },
        { id: "c-s4", text: "-ology", kind: "suffix", meaning: "study of" },
        { id: "c-s5", text: "-phone", kind: "suffix", meaning: "sound" }
      ],
      targetWords: [
        {
          word: "chronological",
          prefix: null,
          root: "chron",
          suffix: "-ological",
          definition: "Arranged in the order that events happened in time.",
          breakdown: "chron (time) + -ological (in the order of)",
          starX: 0.24,
          starY: 0.44
        },
        {
          word: "synchronize",
          prefix: "syn-",
          root: "chron",
          suffix: "-ize",
          definition: "To cause two or more events to happen at the exact same time.",
          breakdown: "syn- (together) + chron (time) + -ize (to make)",
          starX: 0.5,
          starY: 0.22
        },
        {
          word: "chronicle",
          prefix: null,
          root: "chron",
          suffix: "-icle",
          definition: "A written historical account of events recorded over time.",
          breakdown: "chron (time) + -icle (record)",
          starX: 0.76,
          starY: 0.44
        }
      ],
      bonusWords: [
        {
          word: "chronology",
          prefix: null,
          root: "chron",
          suffix: "-ology",
          definition: "The science of arranging events in their order of occurrence in time."
        }
      ],
      headline: {
        publication: "Royal Archeological Gazette",
        headline: "Chronological records reveal ancient trade routes across the mountain pass.",
        targetWord: "Chronological",
        choices: [
          "Arranged in the order of time from earliest to latest",
          "Carved into volcanic stone tablets by travelers",
          "Sent across long distances using signal fires"
        ],
        correctIndex: 0,
        explanation: 'chron means "time" and -ological means "ordered/relating to", so chronological records follow time order.'
      }
    },
    {
      id: "rupt",
      root: "rupt",
      origin: "Latin",
      meaning: "break, burst",
      siteName: "Basalt Quarry",
      accentColor: 15900504,
      shards: [
        { id: "r-root", text: "rupt", kind: "root", meaning: "break / burst" },
        { id: "r-p1", text: "inter-", kind: "prefix", meaning: "between / among", encrusted: true },
        { id: "r-p2", text: "e-", kind: "prefix", meaning: "out / forth" },
        { id: "r-p3", text: "dis-", kind: "prefix", meaning: "apart / away", encrusted: true },
        { id: "r-p4", text: "trans-", kind: "prefix", meaning: "across" },
        { id: "r-s1", text: "-ion", kind: "suffix", meaning: "act or state of" },
        { id: "r-s2", text: "-ive", kind: "suffix", meaning: "tending to cause", encrusted: true },
        { id: "r-s3", text: "-scope", kind: "suffix", meaning: "viewing tool" }
      ],
      targetWords: [
        {
          word: "interruption",
          prefix: "inter-",
          root: "rupt",
          suffix: "-ion",
          definition: "A break or pause inserted into the middle of an ongoing activity.",
          breakdown: "inter- (between) + rupt (break) + -ion (act of)",
          starX: 0.23,
          starY: 0.46
        },
        {
          word: "eruption",
          prefix: "e-",
          root: "rupt",
          suffix: "-ion",
          definition: "A sudden bursting out of lava, ash, or steam from a volcano.",
          breakdown: "e- (out) + rupt (burst) + -ion (act of)",
          starX: 0.5,
          starY: 0.21
        },
        {
          word: "disruptive",
          prefix: "dis-",
          root: "rupt",
          suffix: "-ive",
          definition: "Tending to break apart normal order or cause disturbance.",
          breakdown: "dis- (apart) + rupt (break) + -ive (tending to)",
          starX: 0.77,
          starY: 0.46
        }
      ],
      bonusWords: [
        { word: "interrupt", prefix: "inter-", root: "rupt", suffix: null, definition: "To break into a conversation or process." },
        { word: "erupt", prefix: "e-", root: "rupt", suffix: null, definition: "To burst out suddenly." },
        { word: "disrupt", prefix: "dis-", root: "rupt", suffix: null, definition: "To break apart or disturb normal flow." },
        { word: "disruption", prefix: "dis-", root: "rupt", suffix: "-ion", definition: "An act of breaking apart normal order." }
      ],
      headline: {
        publication: "Pacific Science Chronicle",
        headline: "Volcanic eruption disrupts regional telegraph lines across the coastal ridge.",
        targetWord: "eruption",
        choices: [
          "A slow underground cooling of ancient minerals",
          "A sudden bursting out of lava and ash from the earth",
          "A careful measurement of ocean depth"
        ],
        correctIndex: 1,
        explanation: 'e- ("out") + rupt ("burst") + -ion ("act of") literally means a bursting out.'
      }
    },
    {
      id: "bio",
      root: "bio",
      origin: "Greek",
      meaning: "life",
      siteName: "Amber Conservatory",
      accentColor: 8051100,
      shards: [
        { id: "b-root", text: "bio", kind: "root", meaning: "life" },
        { id: "b-p1", text: "anti-", kind: "prefix", meaning: "against", encrusted: true },
        { id: "b-p2", text: "re-", kind: "prefix", meaning: "again" },
        { id: "b-s1", text: "-luminescent", kind: "suffix", meaning: "giving off light", encrusted: true },
        { id: "b-s2", text: "-graphy", kind: "suffix", meaning: "written account" },
        { id: "b-s3", text: "-tic", kind: "suffix", meaning: "relating to", encrusted: true },
        { id: "b-s4", text: "-logy", kind: "suffix", meaning: "scientific study of" },
        { id: "b-s5", text: "-thermal", kind: "suffix", meaning: "heat" }
      ],
      targetWords: [
        {
          word: "bioluminescent",
          prefix: null,
          root: "bio",
          suffix: "-luminescent",
          definition: "Describing living organisms that produce and emit their own light.",
          breakdown: "bio (life) + -luminescent (glowing with light)",
          starX: 0.24,
          starY: 0.44
        },
        {
          word: "biography",
          prefix: null,
          root: "bio",
          suffix: "-graphy",
          definition: "A detailed written story of a person\u2019s life.",
          breakdown: "bio (life) + -graphy (writing)",
          starX: 0.5,
          starY: 0.22
        },
        {
          word: "antibiotic",
          prefix: "anti-",
          root: "bio",
          suffix: "-tic",
          definition: "A medicine that works against harmful living bacteria.",
          breakdown: "anti- (against) + bio (life) + -tic (relating to)",
          starX: 0.76,
          starY: 0.44
        }
      ],
      bonusWords: [
        { word: "biology", prefix: null, root: "bio", suffix: "-logy", definition: "The scientific study of living organisms." }
      ],
      headline: {
        publication: "Deep Ocean Explorer",
        headline: "Bioluminescent creatures illuminate deep-sea trenches miles below sunlight.",
        targetWord: "Bioluminescent",
        choices: [
          "Living organisms capable of producing their own light",
          "Ancient fossils preserved inside deep canyon rock",
          "Mechanical submersibles controlled from a distant ship"
        ],
        correctIndex: 0,
        explanation: 'bio ("life") + luminescent ("producing light") describes living creatures that glow.'
      }
    },
    {
      id: "geo",
      root: "geo",
      origin: "Greek",
      meaning: "earth",
      siteName: "Cartographer\u2019s Terrace",
      accentColor: 7259608,
      shards: [
        { id: "g-root", text: "geo", kind: "root", meaning: "earth" },
        { id: "g-p1", text: "pre-", kind: "prefix", meaning: "before" },
        { id: "g-s1", text: "-graphy", kind: "suffix", meaning: "writing / mapping", encrusted: true },
        { id: "g-s2", text: "-logy", kind: "suffix", meaning: "scientific study of" },
        { id: "g-s3", text: "-thermal", kind: "suffix", meaning: "relating to heat", encrusted: true },
        { id: "g-s4", text: "-logical", kind: "suffix", meaning: "relating to study of", encrusted: true },
        { id: "g-s5", text: "-phone", kind: "suffix", meaning: "sound" },
        { id: "g-s6", text: "-able", kind: "suffix", meaning: "capable of" }
      ],
      targetWords: [
        {
          word: "geography",
          prefix: null,
          root: "geo",
          suffix: "-graphy",
          definition: "The study and mapping of Earth\u2019s landscapes, regions, and features.",
          breakdown: "geo (earth) + -graphy (mapping/writing)",
          starX: 0.24,
          starY: 0.46
        },
        {
          word: "geology",
          prefix: null,
          root: "geo",
          suffix: "-logy",
          definition: "The scientific study of Earth\u2019s rocks, strata, and physical history.",
          breakdown: "geo (earth) + -logy (study of)",
          starX: 0.5,
          starY: 0.22
        },
        {
          word: "geothermal",
          prefix: null,
          root: "geo",
          suffix: "-thermal",
          definition: "Relating to natural heat energy produced deep within the Earth.",
          breakdown: "geo (earth) + -thermal (heat)",
          starX: 0.76,
          starY: 0.46
        }
      ],
      bonusWords: [
        { word: "geological", prefix: null, root: "geo", suffix: "-logical", definition: "Relating to the study of Earth\u2019s physical structure." }
      ],
      headline: {
        publication: "Northern Observatory Bulletin",
        headline: "Geothermal vents power an entire coastal research station without fossil fuels.",
        targetWord: "Geothermal",
        choices: [
          "Powered by wind currents high above the ocean",
          "Generated from natural heat deep inside the Earth",
          "Recorded in time-stamped daily weather journals"
        ],
        correctIndex: 1,
        explanation: 'geo ("earth") + thermal ("heat") refers to heat energy rising from inside the Earth.'
      }
    },
    {
      id: "tele",
      root: "tele",
      origin: "Greek",
      meaning: "far, distant",
      siteName: "Brass Observatory",
      accentColor: 10137855,
      shards: [
        { id: "t-root", text: "tele", kind: "root", meaning: "far / distant" },
        { id: "t-p1", text: "un-", kind: "prefix", meaning: "not" },
        { id: "t-s1", text: "-scope", kind: "suffix", meaning: "instrument for viewing", encrusted: true },
        { id: "t-s2", text: "-graph", kind: "suffix", meaning: "writing / message", encrusted: true },
        { id: "t-s3", text: "-phone", kind: "suffix", meaning: "sound / voice" },
        { id: "t-s4", text: "-vision", kind: "suffix", meaning: "sight / image", encrusted: true },
        { id: "t-s5", text: "-ion", kind: "suffix", meaning: "act of" },
        { id: "t-s6", text: "-thermal", kind: "suffix", meaning: "heat" }
      ],
      targetWords: [
        {
          word: "telescope",
          prefix: null,
          root: "tele",
          suffix: "-scope",
          definition: "An optical instrument designed to view distant stars and planets.",
          breakdown: "tele (far) + -scope (viewing instrument)",
          starX: 0.23,
          starY: 0.45
        },
        {
          word: "telegraph",
          prefix: null,
          root: "tele",
          suffix: "-graph",
          definition: "A historic system for transmitting written messages over long distances.",
          breakdown: "tele (far) + -graph (writing)",
          starX: 0.5,
          starY: 0.21
        },
        {
          word: "telephone",
          prefix: null,
          root: "tele",
          suffix: "-phone",
          definition: "A device that carries spoken sound across a great distance.",
          breakdown: "tele (far) + -phone (sound/voice)",
          starX: 0.77,
          starY: 0.45
        }
      ],
      bonusWords: [
        { word: "television", prefix: null, root: "tele", suffix: "-vision", definition: "A system for transmitting visual images from afar." }
      ],
      headline: {
        publication: "Celestial Dispatch",
        headline: "New orbital telescope captures faint starlight from a distant spiral galaxy.",
        targetWord: "telescope",
        choices: [
          "An instrument built to observe faraway objects",
          "A vessel built to carry heavy cargo across oceans",
          "A spoken forecast announced before a storm"
        ],
        correctIndex: 0,
        explanation: 'tele ("far") + -scope ("instrument for looking") means a tool for viewing distant objects.'
      }
    },
    {
      id: "dict",
      root: "dict",
      origin: "Latin",
      meaning: "say, speak, declare",
      siteName: "Scribe\u2019s Rotunda",
      accentColor: 15250804,
      shards: [
        { id: "d-root", text: "dict", kind: "root", meaning: "say / speak" },
        { id: "d-p1", text: "pre-", kind: "prefix", meaning: "before", encrusted: true },
        { id: "d-p2", text: "contra-", kind: "prefix", meaning: "against / opposite", encrusted: true },
        { id: "d-p3", text: "ex-", kind: "prefix", meaning: "out" },
        { id: "d-s1", text: "-ion", kind: "suffix", meaning: "act or state of" },
        { id: "d-s2", text: "-ionary", kind: "suffix", meaning: "collection/book of", encrusted: true },
        { id: "d-s3", text: "-or", kind: "suffix", meaning: "one who" },
        { id: "d-s4", text: "-scope", kind: "suffix", meaning: "viewing tool" }
      ],
      targetWords: [
        {
          word: "predict",
          prefix: "pre-",
          root: "dict",
          suffix: null,
          definition: "To say or declare what will happen before it actually occurs.",
          breakdown: "pre- (before) + dict (say)",
          starX: 0.24,
          starY: 0.45
        },
        {
          word: "contradiction",
          prefix: "contra-",
          root: "dict",
          suffix: "-ion",
          definition: "A statement that speaks directly against or opposes another claim.",
          breakdown: "contra- (against) + dict (speak) + -ion (state of)",
          starX: 0.5,
          starY: 0.22
        },
        {
          word: "dictionary",
          prefix: null,
          root: "dict",
          suffix: "-ionary",
          definition: "A reference book that collects and explains spoken and written words.",
          breakdown: "dict (speak/words) + -ionary (collection of)",
          starX: 0.76,
          starY: 0.45
        }
      ],
      bonusWords: [
        { word: "prediction", prefix: "pre-", root: "dict", suffix: "-ion", definition: "A forecast spoken before an event happens." },
        { word: "contradict", prefix: "contra-", root: "dict", suffix: null, definition: "To speak against or deny a statement." }
      ],
      headline: {
        publication: "Solar Almanac Weekly",
        headline: "Astronomers predict a rare total solar eclipse will cross the northern valley.",
        targetWord: "predict",
        choices: [
          "To build a stone observatory on a hilltop",
          "To declare ahead of time what will happen",
          "To break an old scientific record"
        ],
        correctIndex: 1,
        explanation: 'pre- ("before") + dict ("say") means to say or announce something before it happens.'
      }
    },
    {
      id: "struct",
      root: "struct",
      origin: "Latin",
      meaning: "build",
      siteName: "Archway Forum",
      accentColor: 14461038,
      shards: [
        { id: "s-root", text: "struct", kind: "root", meaning: "build" },
        { id: "s-p1", text: "con-", kind: "prefix", meaning: "together / with", encrusted: true },
        { id: "s-p2", text: "re-", kind: "prefix", meaning: "again / anew", encrusted: true },
        { id: "s-p3", text: "in-", kind: "prefix", meaning: "into / within" },
        { id: "s-p4", text: "anti-", kind: "prefix", meaning: "against" },
        { id: "s-s1", text: "-ion", kind: "suffix", meaning: "act or process of" },
        { id: "s-s2", text: "-ure", kind: "suffix", meaning: "result / arrangement", encrusted: true },
        { id: "s-s3", text: "-or", kind: "suffix", meaning: "person who does" }
      ],
      targetWords: [
        {
          word: "construction",
          prefix: "con-",
          root: "struct",
          suffix: "-ion",
          definition: "The act or process of building a structure together.",
          breakdown: "con- (together) + struct (build) + -ion (process of)",
          starX: 0.24,
          starY: 0.45
        },
        {
          word: "restructure",
          prefix: "re-",
          root: "struct",
          suffix: "-ure",
          definition: "To build or organize something again in a stronger new form.",
          breakdown: "re- (again) + struct (build) + -ure (arrangement)",
          starX: 0.5,
          starY: 0.21
        },
        {
          word: "instructor",
          prefix: "in-",
          root: "struct",
          suffix: "-or",
          definition: "A teacher who builds knowledge and skill inside learners.",
          breakdown: "in- (within) + struct (build) + -or (person who)",
          starX: 0.76,
          starY: 0.45
        }
      ],
      bonusWords: [
        { word: "construct", prefix: "con-", root: "struct", suffix: null, definition: "To build or assemble." },
        { word: "instruct", prefix: "in-", root: "struct", suffix: null, definition: "To teach or build understanding." },
        { word: "instruction", prefix: "in-", root: "struct", suffix: "-ion", definition: "The act of teaching or guiding." },
        { word: "structure", prefix: null, root: "struct", suffix: "-ure", definition: "Something built or arranged in a definite pattern." },
        { word: "reconstruct", prefix: "re-", root: "struct", suffix: null, definition: "To build again." }
      ],
      headline: {
        publication: "Civic Engineering Herald",
        headline: "Engineers restructure the century-old stone viaduct to withstand winter quakes.",
        targetWord: "restructure",
        choices: [
          "To carry stones away from a collapsed bridge",
          "To build or organize again in a new way",
          "To record the exact date a bridge opened"
        ],
        correctIndex: 1,
        explanation: 're- ("again") + struct ("build") + -ure ("form") means to build or organize again.'
      }
    },
    {
      id: "port",
      root: "port",
      origin: "Latin",
      meaning: "carry",
      siteName: "Harbor Archive",
      accentColor: 8112089,
      shards: [
        { id: "p-root", text: "port", kind: "root", meaning: "carry" },
        { id: "p-p1", text: "trans-", kind: "prefix", meaning: "across", encrusted: true },
        { id: "p-p2", text: "ex-", kind: "prefix", meaning: "out / away", encrusted: true },
        { id: "p-p3", text: "im-", kind: "prefix", meaning: "into / in" },
        { id: "p-s1", text: "-able", kind: "suffix", meaning: "able to be", encrusted: true },
        { id: "p-s2", text: "-er", kind: "suffix", meaning: "one who" },
        { id: "p-s3", text: "-ation", kind: "suffix", meaning: "act or system of" },
        { id: "p-s4", text: "-logy", kind: "suffix", meaning: "study of" }
      ],
      targetWords: [
        {
          word: "transport",
          prefix: "trans-",
          root: "port",
          suffix: null,
          definition: "To carry people or goods across from one place to another.",
          breakdown: "trans- (across) + port (carry)",
          starX: 0.24,
          starY: 0.45
        },
        {
          word: "portable",
          prefix: null,
          root: "port",
          suffix: "-able",
          definition: "Light and compact enough to be carried easily.",
          breakdown: "port (carry) + -able (able to be)",
          starX: 0.5,
          starY: 0.22
        },
        {
          word: "exporter",
          prefix: "ex-",
          root: "port",
          suffix: "-er",
          definition: "A merchant or nation that carries and sends goods out to other lands.",
          breakdown: "ex- (out) + port (carry) + -er (one who)",
          starX: 0.76,
          starY: 0.45
        }
      ],
      bonusWords: [
        { word: "export", prefix: "ex-", root: "port", suffix: null, definition: "To carry or send goods out to another country." },
        { word: "import", prefix: "im-", root: "port", suffix: null, definition: "To carry or bring goods into a country." },
        { word: "importer", prefix: "im-", root: "port", suffix: "-er", definition: "One who brings goods in from abroad." },
        { word: "transportation", prefix: "trans-", root: "port", suffix: "-ation", definition: "The system of carrying goods or people across distances." }
      ],
      headline: {
        publication: "Expedition Field Journal",
        headline: "Portable solar stills allow desert archeologists to travel miles from base camp.",
        targetWord: "Portable",
        choices: [
          "Able to be carried easily from place to place",
          "Powered by underground earth heat",
          "Spoken aloud in multiple ancient languages"
        ],
        correctIndex: 0,
        explanation: 'port ("carry") + -able ("able to be") means able to be carried easily.'
      }
    }
  ];
  function synthesizeBogusWord(prefix, root, suffix) {
    const clean = (s) => s ? s.replace(/^-|-$/g, "") : "";
    return `${clean(prefix)}${clean(root)}${clean(suffix)}`.toUpperCase();
  }

  // src/scenes/DigSiteScene.ts
  var DigSiteScene = class extends import_phaser.default.Scene {
    // Persistent progression state
    screen = "title";
    siteIndex = 0;
    score = 0;
    highScore = 0;
    lives = 3;
    stability = 3;
    toolMode = "slot";
    completedSites = /* @__PURE__ */ new Set();
    decodedHeadlines = /* @__PURE__ */ new Set();
    foundWordsBySite = {};
    bonusFoundInSite = /* @__PURE__ */ new Set();
    // Display objects
    bgImage;
    dustMotes = [];
    constellationLines;
    rootStarContainer;
    rootStarRing;
    rootStarGlow;
    rootStarTitle;
    rootStarMeaning;
    starNodes = [];
    anvilContainer;
    anvilImg;
    slotBoxesGraphics;
    slotLabels = {};
    previewPlateBg;
    previewText;
    stabilityGraphics;
    stabilityLabel;
    shards = [];
    slotted = {
      prefix: null,
      root: null,
      suffix: null
    };
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    anvilX = 640;
    anvilY = 390;
    slotPositions = {
      prefix: { x: 520, y: 375 },
      root: { x: 640, y: 375 },
      suffix: { x: 760, y: 375 }
    };
    tileW = 126;
    tileH = 74;
    rootStarX = 640;
    rootStarY = 230;
    elapsedSec = 0;
    paused = false;
    isForgingAnim = false;
    isCreated = false;
    lastGamepadButtons = [];
    constructor() {
      super("DigSiteScene");
    }
    preload() {
      this.load.image("dig_workbench", "assets/backgrounds/dig_workbench.png");
      this.load.image("translation_anvil", "assets/sprites/translation_anvil.png");
      this.load.image("stone_tablet", "assets/sprites/stone_tablet.png");
      this.load.image("stone_crust", "assets/sprites/stone_crust.png");
      this.load.image("tool_chisel", "assets/sprites/tool_chisel.png");
      this.load.image("tool_compass", "assets/sprites/tool_compass.png");
    }
    create() {
      this.elapsedSec = 0;
      this.paused = false;
      this.isForgingAnim = false;
      this.dustMotes = [];
      this.starNodes = [];
      this.shards = [];
      this.slotted = { prefix: null, root: null, suffix: null };
      this.ensureParticleTextures();
      this.viewW = this.scale.width || 1280;
      this.viewH = this.scale.height || 720;
      this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, "dig_workbench").setDepth(0);
      for (let i = 0; i < 24; i++) {
        const sprite = this.add.image(
          import_phaser.default.Math.Between(20, this.viewW - 20),
          import_phaser.default.Math.Between(20, this.viewH - 20),
          "soft_glow"
        ).setDepth(2).setTint(i % 3 === 0 ? 16772016 : 14989406).setScale(import_phaser.default.Math.FloatBetween(0.14, 0.34));
        const baseAlpha = import_phaser.default.Math.FloatBetween(0.18, 0.52);
        sprite.setAlpha(baseAlpha);
        this.dustMotes.push({
          sprite,
          vx: import_phaser.default.Math.FloatBetween(-7, 7),
          vy: import_phaser.default.Math.FloatBetween(-10, -3),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2),
          baseAlpha
        });
      }
      this.constellationLines = this.add.graphics().setDepth(4);
      this.buildRootStar();
      this.buildAnvil();
      this.loadDigSite(this.siteIndex, false);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.isCreated = false;
        this.scale.off("resize", this.handleResize, this);
      });
      this.input.keyboard?.on("keydown-ONE", () => this.selectTool("slot"));
      this.input.keyboard?.on("keydown-TWO", () => this.selectTool("chisel"));
      this.input.keyboard?.on("keydown-THREE", () => this.triggerCompassTool());
      this.input.keyboard?.on("keydown-ENTER", () => {
        if (this.screen === "playing") this.forgeCurrentAnvil();
      });
      this.input.keyboard?.on("keydown-BACKSPACE", () => {
        if (this.screen === "playing") this.clearAnvil();
      });
      this.isCreated = true;
      this.layout(this.viewW, this.viewH);
      this.emitState();
      gameBus.emit("scene:ready");
    }
    ensureParticleTextures() {
      if (!this.textures.exists("soft_glow")) {
        const canvas = this.textures.createCanvas("soft_glow", 32, 32);
        if (canvas) {
          const ctx = canvas.getContext();
          const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
          grad.addColorStop(0, "rgba(255, 248, 215, 1)");
          grad.addColorStop(0.45, "rgba(242, 203, 108, 0.55)");
          grad.addColorStop(1, "rgba(242, 203, 108, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          canvas.refresh();
        }
      }
      if (!this.textures.exists("stone_chip")) {
        const canvas = this.textures.createCanvas("stone_chip", 12, 12);
        if (canvas) {
          const ctx = canvas.getContext();
          ctx.fillStyle = "#d7ad76";
          ctx.beginPath();
          ctx.moveTo(2, 1);
          ctx.lineTo(10, 3);
          ctx.lineTo(11, 9);
          ctx.lineTo(4, 11);
          ctx.lineTo(1, 6);
          ctx.closePath();
          ctx.fill();
          canvas.refresh();
        }
      }
    }
    buildRootStar() {
      this.rootStarContainer = this.add.container(0, 0).setDepth(6);
      this.rootStarGlow = this.add.image(0, 0, "soft_glow").setScale(2.7).setAlpha(0.7).setTint(16174964);
      this.rootStarRing = this.add.graphics();
      this.rootStarTitle = this.add.text(0, -8, "CHRON", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#fff5d6"
      }).setOrigin(0.5);
      this.rootStarMeaning = this.add.text(0, 12, '"time"', {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "13px",
        color: "#f2cb6c"
      }).setOrigin(0.5);
      this.rootStarContainer.add([
        this.rootStarGlow,
        this.rootStarRing,
        this.rootStarTitle,
        this.rootStarMeaning
      ]);
    }
    buildAnvil() {
      this.anvilContainer = this.add.container(0, 0).setDepth(8);
      this.anvilImg = this.add.image(0, 10, "translation_anvil");
      this.slotBoxesGraphics = this.add.graphics();
      const kinds = ["prefix", "root", "suffix"];
      const labels = {
        prefix: "PREFIX",
        root: "ROOT",
        suffix: "SUFFIX"
      };
      this.anvilContainer.add([this.anvilImg, this.slotBoxesGraphics]);
      for (const kind of kinds) {
        const txt = this.add.text(0, 0, labels[kind], {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#d8bc88"
        }).setOrigin(0.5);
        this.slotLabels[kind] = txt;
        this.anvilContainer.add(txt);
      }
      this.previewPlateBg = this.add.graphics();
      this.previewText = this.add.text(0, 0, "Slot shards onto the Translation Anvil", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#fff2cc"
      }).setOrigin(0.5);
      this.stabilityGraphics = this.add.graphics();
      this.stabilityLabel = this.add.text(0, 0, "Stability", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#cbb48b"
      }).setOrigin(0.5);
      this.anvilContainer.add([
        this.previewPlateBg,
        this.previewText,
        this.stabilityGraphics,
        this.stabilityLabel
      ]);
    }
    // ---------- PUBLIC API FOR UI / MAIN ----------
    hydrateSave(save, highScore) {
      this.highScore = Number.isFinite(highScore) ? highScore : 0;
      this.siteIndex = import_phaser.default.Math.Clamp(
        Number.isFinite(save.siteIndex) ? save.siteIndex : 0,
        0,
        DIG_SITES.length - 1
      );
      this.score = Number.isFinite(save.score) ? save.score : 0;
      this.lives = Number.isFinite(save.lives) && save.lives > 0 ? save.lives : 3;
      this.completedSites = new Set(Array.isArray(save.completedSites) ? save.completedSites : []);
      this.decodedHeadlines = new Set(Array.isArray(save.decodedHeadlines) ? save.decodedHeadlines : []);
      this.foundWordsBySite = {};
      if (save.foundWordsBySite && typeof save.foundWordsBySite === "object") {
        for (const [k, v] of Object.entries(save.foundWordsBySite)) {
          if (Array.isArray(v)) this.foundWordsBySite[k] = [...v];
        }
      }
      if (this.isCreated) {
        this.loadDigSite(this.siteIndex, false);
        this.emitState();
      }
    }
    exportSave() {
      return {
        schemaVersion: 1,
        siteIndex: this.siteIndex,
        score: this.score,
        lives: this.lives,
        completedSites: Array.from(this.completedSites),
        decodedHeadlines: Array.from(this.decodedHeadlines),
        foundWordsBySite: structuredClone(this.foundWordsBySite)
      };
    }
    startNewExpedition() {
      audio.unlockAndStartBgm();
      audio.playSfx("click");
      this.siteIndex = 0;
      this.score = 0;
      this.lives = 3;
      this.stability = 3;
      this.completedSites.clear();
      this.decodedHeadlines.clear();
      this.foundWordsBySite = {};
      this.toolMode = "slot";
      this.screen = "playing";
      this.loadDigSite(0, true);
      this.emitState();
      gameBus.emit("toast:show", {
        message: "Chip encrusted tablets with Etch Chisel, then slot shards on the Anvil!",
        tone: "info",
        durationMs: 3600
      });
    }
    continueExpedition() {
      audio.unlockAndStartBgm();
      audio.playSfx("click");
      this.screen = "playing";
      this.stability = 3;
      this.toolMode = "slot";
      this.loadDigSite(this.siteIndex, false);
      this.emitState();
    }
    openSite(index) {
      if (index < 0 || index >= DIG_SITES.length) return;
      audio.playSfx("click");
      this.siteIndex = index;
      this.stability = 3;
      this.toolMode = "slot";
      this.screen = "playing";
      this.loadDigSite(index, false);
      this.emitState();
    }
    selectTool(mode) {
      if (this.screen !== "playing") return;
      if (mode === "compass") {
        this.triggerCompassTool();
        return;
      }
      audio.playSfx("click");
      this.toolMode = mode;
      this.emitState();
      if (mode === "chisel") {
        gameBus.emit("toast:show", {
          message: "Etch Chisel active \u2014 tap encrusted sandstone tablets to uncover them.",
          tone: "info",
          durationMs: 2400
        });
      }
    }
    triggerCompassTool() {
      if (this.screen !== "playing") return;
      this.toolMode = "compass";
      audio.playSfx("compass");
      const site = this.getCurrentSite();
      const found = this.getFoundWords(site.id);
      const nextTarget = site.targetWords.find((t) => !found.includes(t.word));
      const targetTexts = /* @__PURE__ */ new Set();
      if (nextTarget) {
        if (nextTarget.prefix) targetTexts.add(nextTarget.prefix);
        targetTexts.add(nextTarget.root);
        if (nextTarget.suffix) targetTexts.add(nextTarget.suffix);
      }
      for (const shard of this.shards) {
        if (!shard.encrusted) {
          shard.meaningRevealed = true;
        }
        shard.compassHighlighted = targetTexts.has(shard.config.text);
        this.refreshShardVisual(shard);
      }
      const ring = this.add.circle(this.anvilX, this.anvilY, 18, 15911788, 0).setDepth(20);
      ring.setStrokeStyle(3, 16768898, 0.9);
      this.tweens.add({
        targets: ring,
        scale: 9.5,
        alpha: 0,
        duration: 650,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
      if (nextTarget) {
        const hintParts = [
          nextTarget.prefix ? "Prefix" : null,
          "Root",
          nextTarget.suffix ? "Suffix" : null
        ].filter(Boolean).join(" + ");
        gameBus.emit("toast:show", {
          message: `Root Compass: Highlighted shards form a word (${hintParts}) \u2014 "${nextTarget.definition}"`,
          tone: "info",
          durationMs: 4200
        });
      } else {
        gameBus.emit("toast:show", {
          message: "Root Compass: All meanings revealed!",
          tone: "info",
          durationMs: 2200
        });
      }
      this.time.delayedCall(200, () => {
        if (this.toolMode === "compass") {
          this.toolMode = "slot";
          this.emitState();
        }
      });
      this.emitState();
    }
    clearAnvil() {
      if (this.screen !== "playing" || this.isForgingAnim) return;
      let moved = false;
      ["prefix", "root", "suffix"].forEach((kind) => {
        const shard = this.slotted[kind];
        if (shard) {
          this.returnShardToTray(shard, true);
          moved = true;
        }
      });
      if (moved) {
        audio.playSfx("unslot");
        this.updatePreviewText();
        this.emitState();
      }
    }
    forgeCurrentAnvil() {
      if (this.screen !== "playing" || this.isForgingAnim) return;
      const p = this.slotted.prefix?.config.text ?? null;
      const r = this.slotted.root?.config.text ?? null;
      const s = this.slotted.suffix?.config.text ?? null;
      if (!r || !p && !s) {
        gameBus.emit("toast:show", {
          message: "Slot the Root plus at least one Prefix or Suffix to forge!",
          tone: "info",
          durationMs: 2200
        });
        return;
      }
      const site = this.getCurrentSite();
      const matchedTarget = site.targetWords.find(
        (t) => t.prefix === p && t.root === r && t.suffix === s
      );
      if (matchedTarget) {
        const found = this.getFoundWords(site.id);
        if (found.includes(matchedTarget.word)) {
          audio.playSfx("click");
          gameBus.emit("toast:show", {
            message: `"${matchedTarget.word}" is already lit in this constellation! Try another combination.`,
            tone: "info",
            durationMs: 2400
          });
          return;
        }
        found.push(matchedTarget.word);
        this.foundWordsBySite[site.id] = found;
        this.score += 150;
        this.highScore = Math.max(this.highScore, this.score);
        this.stability = Math.min(3, this.stability + 1);
        const starIdx = site.targetWords.indexOf(matchedTarget);
        this.playValidForgeCelebration(matchedTarget.word, matchedTarget.breakdown, starIdx);
        this.clearAnvilSilent();
        if (found.length >= site.targetWords.length) {
          this.completedSites.add(site.id);
          this.isForgingAnim = true;
          this.time.delayedCall(950, () => {
            audio.playSfx("constellation", 0);
            this.spawnGoldenBurst(this.rootStarX, this.rootStarY, 34);
            gameBus.emit("toast:show", {
              message: `${site.root.toUpperCase()} Constellation Complete! Decoding Expedition Headline\u2026`,
              tone: "success",
              durationMs: 2200
            });
          });
          this.time.delayedCall(1850, () => {
            this.isForgingAnim = false;
            if (!this.decodedHeadlines.has(site.id)) {
              this.screen = "headline";
              this.emitState();
              gameBus.emit("headline:open", site);
            } else {
              this.advanceToNextSiteOrVictory();
            }
          });
        }
        this.emitState();
        return;
      }
      const matchedBonus = site.bonusWords.find(
        (b) => b.prefix === p && b.root === r && b.suffix === s
      );
      if (matchedBonus) {
        audio.playSfx("bloom");
        this.spawnGoldenBurst(this.anvilX, this.anvilY - 12, 16);
        if (!this.bonusFoundInSite.has(matchedBonus.word)) {
          this.bonusFoundInSite.add(matchedBonus.word);
          this.score += 75;
          this.highScore = Math.max(this.highScore, this.score);
          gameBus.emit("toast:show", {
            message: `Bonus Discovery: "${matchedBonus.word}" (+75 pts) \u2014 ${matchedBonus.definition}`,
            tone: "success",
            durationMs: 3600
          });
        } else {
          gameBus.emit("toast:show", {
            message: `"${matchedBonus.word}" is a valid bonus word! Keep hunting the 3 constellation stars.`,
            tone: "info",
            durationMs: 2600
          });
        }
        this.clearAnvilSilent();
        this.emitState();
        return;
      }
      this.handleUnstableMixup(p, r, s);
    }
    resolveHeadlineResult(correct) {
      const site = this.getCurrentSite();
      if (correct) {
        audio.playSfx("headline_ok", 0);
        if (!this.decodedHeadlines.has(site.id)) {
          this.decodedHeadlines.add(site.id);
          this.score += 250;
          this.highScore = Math.max(this.highScore, this.score);
        }
      } else {
        audio.playSfx("mixup", 0);
      }
      this.emitState();
    }
    finishHeadlineModal() {
      audio.playSfx("click");
      this.advanceToNextSiteOrVictory();
    }
    advanceToNextSiteOrVictory() {
      const nextIncomplete = DIG_SITES.findIndex(
        (s) => !this.completedSites.has(s.id) || !this.decodedHeadlines.has(s.id)
      );
      if (nextIncomplete === -1) {
        this.screen = "victory";
        this.emitState();
        gameBus.emit("end:show", {
          victory: true,
          score: this.score,
          constellations: this.completedSites.size,
          headlines: this.decodedHeadlines.size
        });
        return;
      }
      this.siteIndex = nextIncomplete;
      this.stability = 3;
      this.screen = "playing";
      this.loadDigSite(this.siteIndex, false);
      this.emitState();
      const site = this.getCurrentSite();
      gameBus.emit("toast:show", {
        message: `Arrived at ${site.siteName} \u2014 Root "${site.root.toUpperCase()}" (${site.meaning})`,
        tone: "info",
        durationMs: 3e3
      });
    }
    // ---------- DIG SITE BUILDING ----------
    loadDigSite(index, resetProgressForSite) {
      this.siteIndex = index;
      const site = this.getCurrentSite();
      this.bonusFoundInSite.clear();
      if (resetProgressForSite) {
        this.foundWordsBySite[site.id] = [];
      }
      for (const node of this.starNodes) {
        node.container.destroy();
      }
      this.starNodes = [];
      for (const s of this.shards) {
        s.container.destroy();
      }
      this.shards = [];
      this.slotted = { prefix: null, root: null, suffix: null };
      this.rootStarTitle.setText(site.root.toUpperCase());
      this.rootStarMeaning.setText(`"${site.meaning}"`);
      this.rootStarGlow.setTint(site.accentColor);
      site.targetWords.forEach((tw, idx) => {
        const container = this.add.container(0, 0).setDepth(6);
        const glow = this.add.image(0, 0, "soft_glow").setScale(1.8).setTint(16176506);
        const ring = this.add.graphics();
        const labelBg = this.add.graphics();
        const labelText = this.add.text(0, 22, "???", {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#d8c59e"
        }).setOrigin(0.5);
        container.add([glow, ring, labelBg, labelText]);
        this.starNodes.push({
          wordIndex: idx,
          container,
          ring,
          glow,
          labelBg,
          labelText,
          x: 0,
          y: 0
        });
      });
      const siteCompleted = this.completedSites.has(site.id);
      site.shards.forEach((cfg) => {
        const entity = this.createShardEntity(cfg, siteCompleted ? false : Boolean(cfg.encrusted));
        this.shards.push(entity);
      });
      this.layout(this.viewW, this.viewH);
      this.redrawConstellation();
      this.redrawStabilityCrystals();
      this.updatePreviewText();
    }
    createShardEntity(config, encrusted) {
      const container = this.add.container(0, 0).setDepth(12);
      const haloGraphics = this.add.graphics();
      const tabletImg = this.add.image(0, 0, "stone_tablet");
      const kindBadgeBg = this.add.graphics();
      const kindChar = config.kind === "prefix" ? "P" : config.kind === "root" ? "R" : "S";
      const kindBadgeText = this.add.text(0, 0, kindChar, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#fff6de"
      }).setOrigin(0.5);
      const labelText = this.add.text(0, -4, config.text, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#23160a"
      }).setOrigin(0.5);
      const meaningText = this.add.text(0, 16, config.meaning, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "10px",
        color: "#5a3d1e"
      }).setOrigin(0.5).setVisible(false);
      const crustImg = this.add.image(0, 0, "stone_crust").setVisible(encrusted);
      container.add([
        haloGraphics,
        tabletImg,
        kindBadgeBg,
        kindBadgeText,
        labelText,
        meaningText,
        crustImg
      ]);
      const entity = {
        config,
        container,
        tabletImg,
        crustImg,
        haloGraphics,
        kindBadgeBg,
        kindBadgeText,
        labelText,
        meaningText,
        encrusted,
        meaningRevealed: config.kind === "root",
        compassHighlighted: false,
        slottedIn: null,
        homeX: 0,
        homeY: 0,
        isDragging: false,
        dragStartX: 0,
        dragStartY: 0
      };
      container.setSize(this.tileW, this.tileH);
      container.setInteractive({ useHandCursor: true, draggable: true });
      container.on("pointerover", () => {
        if (this.screen !== "playing" || entity.isDragging) return;
        this.tweens.add({
          targets: container,
          scale: 1.05,
          duration: 90,
          ease: "Quad.easeOut"
        });
      });
      container.on("pointerout", () => {
        if (entity.isDragging) return;
        this.tweens.add({
          targets: container,
          scale: 1,
          duration: 90,
          ease: "Quad.easeOut"
        });
      });
      container.on("dragstart", (pointer) => {
        if (this.screen !== "playing" || this.isForgingAnim) return;
        entity.dragStartX = pointer.x;
        entity.dragStartY = pointer.y;
        entity.isDragging = false;
      });
      container.on("drag", (pointer, dragX, dragY) => {
        if (this.screen !== "playing" || this.isForgingAnim || entity.encrusted || this.toolMode === "chisel") return;
        const dist = import_phaser.default.Math.Distance.Between(entity.dragStartX, entity.dragStartY, pointer.x, pointer.y);
        if (dist > 10) {
          entity.isDragging = true;
          container.setDepth(24);
          container.setPosition(dragX, dragY);
        }
      });
      container.on("dragend", (pointer) => {
        if (this.screen !== "playing" || this.isForgingAnim) return;
        if (entity.isDragging) {
          entity.isDragging = false;
          container.setDepth(12);
          const distToAnvil = import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, this.anvilX, this.anvilY);
          if (distToAnvil < Math.max(this.tileW * 1.9, 175)) {
            this.slotShard(entity);
          } else if (entity.slottedIn) {
            this.returnShardToTray(entity, true);
            audio.playSfx("unslot");
            this.updatePreviewText();
            this.emitState();
          } else {
            this.returnShardToTray(entity, true);
          }
          return;
        }
        this.handleShardClick(entity);
      });
      this.refreshShardVisual(entity);
      return entity;
    }
    handleShardClick(entity) {
      audio.unlockAndStartBgm();
      if (entity.encrusted) {
        if (this.toolMode === "chisel") {
          this.chipEncrustedShard(entity);
        } else {
          audio.playSfx("click");
          this.tweens.add({
            targets: entity.container,
            x: entity.container.x + 5,
            duration: 45,
            yoyo: true,
            repeat: 2,
            onComplete: () => {
              entity.container.x = entity.homeX;
            }
          });
          gameBus.emit("tool:pulse", "chisel");
          gameBus.emit("toast:show", {
            message: "Tablet is encrusted in sandstone! Select Etch Chisel (2) to chip it clean.",
            tone: "info",
            durationMs: 2600
          });
        }
        return;
      }
      if (this.toolMode === "chisel") {
        this.toolMode = "slot";
      }
      if (entity.slottedIn) {
        this.returnShardToTray(entity, true);
        audio.playSfx("unslot");
        this.updatePreviewText();
        this.emitState();
      } else {
        this.slotShard(entity);
      }
    }
    chipEncrustedShard(entity) {
      entity.encrusted = false;
      audio.playSfx("chisel");
      this.score += 25;
      this.highScore = Math.max(this.highScore, this.score);
      const emitter = this.add.particles(entity.container.x, entity.container.y, "stone_chip", {
        speed: { min: 70, max: 190 },
        angle: { min: 0, max: 360 },
        scale: { start: 1, end: 0.2 },
        alpha: { start: 1, end: 0 },
        lifespan: 420,
        gravityY: 260,
        quantity: 14,
        emitting: false
      }).setDepth(26);
      emitter.explode(14);
      this.time.delayedCall(500, () => emitter.destroy());
      entity.tabletImg.setTint(16773572).setTintMode(import_phaser.default.TintModes.FILL);
      this.time.delayedCall(90, () => {
        if (entity.tabletImg.active) {
          entity.tabletImg.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
      });
      this.refreshShardVisual(entity);
      gameBus.emit("toast:show", {
        message: `Uncovered "${entity.config.text}" (+25 pts)!`,
        tone: "success",
        durationMs: 1700
      });
      const anyLeft = this.shards.some((s) => s.encrusted);
      if (!anyLeft) {
        this.toolMode = "slot";
      }
      this.emitState();
    }
    slotShard(entity) {
      const kind = entity.config.kind;
      const existing = this.slotted[kind];
      if (existing && existing !== entity) {
        this.returnShardToTray(existing, true);
      }
      this.slotted[kind] = entity;
      entity.slottedIn = kind;
      audio.playSfx("slot");
      const target = this.slotPositions[kind];
      entity.container.setDepth(15);
      this.tweens.add({
        targets: entity.container,
        x: target.x,
        y: target.y,
        scale: 0.94,
        duration: 180,
        ease: "Back.easeOut"
      });
      this.updatePreviewText();
      this.emitState();
    }
    returnShardToTray(entity, animate) {
      if (entity.slottedIn) {
        if (this.slotted[entity.slottedIn] === entity) {
          this.slotted[entity.slottedIn] = null;
        }
        entity.slottedIn = null;
      }
      entity.container.setDepth(12);
      if (animate) {
        this.tweens.add({
          targets: entity.container,
          x: entity.homeX,
          y: entity.homeY,
          scale: 1,
          duration: 180,
          ease: "Quad.easeOut"
        });
      } else {
        entity.container.setPosition(entity.homeX, entity.homeY).setScale(1);
      }
    }
    clearAnvilSilent() {
      ["prefix", "root", "suffix"].forEach((kind) => {
        const shard = this.slotted[kind];
        if (shard) {
          this.returnShardToTray(shard, true);
        }
      });
      this.updatePreviewText();
    }
    // ---------- FORGE CELEBRATION & UNSTABLE MIXUPS ----------
    playValidForgeCelebration(word, breakdown, starIndex) {
      audio.playSfx("bloom");
      this.spawnGoldenBurst(this.anvilX, this.anvilY - 14, 24);
      const node = this.starNodes[starIndex];
      if (node) {
        const orb = this.add.image(this.anvilX, this.anvilY - 12, "soft_glow").setDepth(25).setScale(1.1).setTint(16770444);
        this.tweens.add({
          targets: orb,
          x: node.x,
          y: node.y,
          duration: 420,
          ease: "Cubic.easeOut",
          onComplete: () => {
            orb.destroy();
            this.redrawConstellation();
            this.spawnGoldenBurst(node.x, node.y, 26);
          }
        });
      } else {
        this.redrawConstellation();
      }
      for (const s of this.shards) {
        s.compassHighlighted = false;
        this.refreshShardVisual(s);
      }
      this.redrawStabilityCrystals();
      gameBus.emit("toast:show", {
        message: `Forged "${word.toUpperCase()}" (+150) \u2022 ${breakdown}`,
        tone: "success",
        durationMs: 3600
      });
    }
    handleUnstableMixup(p, r, s) {
      audio.playSfx("mixup");
      const bogus = synthesizeBogusWord(p, r, s);
      this.stability = Math.max(0, this.stability - 1);
      this.tweens.add({
        targets: this.anvilContainer,
        x: this.anvilX + 9,
        duration: 45,
        yoyo: true,
        repeat: 4,
        onComplete: () => {
          this.anvilContainer.x = this.anvilX;
        }
      });
      const emitter = this.add.particles(this.anvilX, this.anvilY - 12, "soft_glow", {
        speed: { min: 60, max: 170 },
        angle: { min: 190, max: 350 },
        scale: { start: 0.7, end: 0 },
        tint: [16739154, 16755268, 13908780],
        lifespan: 480,
        quantity: 18,
        emitting: false
      }).setDepth(26);
      emitter.explode(18);
      this.time.delayedCall(550, () => emitter.destroy());
      const bogusTxt = this.add.text(this.anvilX, this.anvilY - 46, `\u26A1 ${bogus}? \u26A1`, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ff9682",
        stroke: "#2c0c08",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(28);
      this.tweens.add({
        targets: bogusTxt,
        y: this.anvilY - 88,
        alpha: 0,
        duration: 1050,
        ease: "Cubic.easeOut",
        onComplete: () => bogusTxt.destroy()
      });
      if (this.stability <= 0) {
        const site = this.getCurrentSite();
        const found = this.getFoundWords(site.id);
        let collapsedMsg = "";
        if (found.length > 0 && !this.completedSites.has(site.id)) {
          const lostWord = found.pop();
          this.foundWordsBySite[site.id] = found;
          collapsedMsg = ` Constellation link "${lostWord}" collapsed!`;
          this.redrawConstellation();
        }
        this.lives = Math.max(0, this.lives - 1);
        this.stability = 3;
        this.clearAnvilSilent();
        this.redrawStabilityCrystals();
        if (this.lives <= 0) {
          this.screen = "gameover";
          this.emitState();
          gameBus.emit("end:show", {
            victory: false,
            score: this.score,
            constellations: this.completedSites.size,
            headlines: this.decodedHeadlines.size
          });
          return;
        }
        gameBus.emit("toast:show", {
          message: `Unstable Mixup "${bogus}"!${collapsedMsg} Integrity lost \u2014 use Root Compass (3) for clues!`,
          tone: "danger",
          durationMs: 3800
        });
      } else {
        this.redrawStabilityCrystals();
        gameBus.emit("toast:show", {
          message: `Unstable Mixup: "${bogus}" is not a real word! Stability ${this.stability}/3.`,
          tone: "danger",
          durationMs: 2800
        });
      }
      this.emitState();
    }
    spawnGoldenBurst(x, y, count) {
      const emitter = this.add.particles(x, y, "soft_glow", {
        speed: { min: 40, max: 180 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0 },
        tint: [16774594, 16174955, 14459195],
        lifespan: { min: 450, max: 850 },
        quantity: count,
        emitting: false
      }).setDepth(26);
      emitter.explode(count);
      this.time.delayedCall(950, () => emitter.destroy());
    }
    // ---------- DRAWING & LAYOUT ----------
    handleResize(gameSize) {
      if (!this.scene || !this.scene.isActive()) return;
      this.layout(gameSize.width, gameSize.height);
    }
    layout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(240, height);
      const compact = this.viewH < 480 || this.viewW < 860;
      const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
      this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(bgScale);
      const topSafe = compact ? 38 : 58;
      const bottomSafe = compact ? 58 : 66;
      const domeTop = topSafe + (compact ? 6 : 18);
      const domeBottom = this.viewH * (compact ? 0.34 : 0.41);
      const domeH = Math.max(70, domeBottom - domeTop);
      this.rootStarX = this.viewW * 0.5;
      this.rootStarY = domeBottom - (compact ? 14 : domeH * 0.16);
      this.rootStarContainer.setPosition(this.rootStarX, this.rootStarY);
      this.rootStarTitle.setFontSize(compact ? "13px" : "19px");
      this.rootStarMeaning.setFontSize(compact ? "10px" : "13px");
      this.rootStarTitle.setY(compact ? -5 : -8);
      this.rootStarMeaning.setY(compact ? 8 : 11);
      const site = this.getCurrentSite();
      this.starNodes.forEach((node, idx) => {
        const tw = site.targetWords[idx];
        if (!tw) return;
        node.x = this.viewW * tw.starX;
        const ny = compact ? idx === 1 ? 0.24 : 0.48 : idx === 1 ? 0.32 : 0.54;
        node.y = domeTop + domeH * ny;
        node.container.setPosition(node.x, node.y);
        node.labelText.setFontSize(compact ? "10px" : "13px");
        node.labelText.setY(compact ? 14 : 21);
      });
      this.anvilX = this.viewW * 0.5;
      this.anvilY = this.viewH * (compact ? 0.495 : 0.545);
      this.anvilContainer.setPosition(this.anvilX, this.anvilY);
      const anvilTargetW = import_phaser.default.Math.Clamp(this.viewW * (compact ? 0.48 : 0.44), 280, 520);
      const anvilScaleX = anvilTargetW / 332;
      const anvilScaleY = anvilScaleX * (compact ? 0.4 : 0.66);
      this.anvilImg.setScale(anvilScaleX, anvilScaleY).setPosition(0, compact ? 10 : 26);
      const trayAvailW = Math.min(this.viewW * 0.86, 860);
      const trayTop = this.viewH * (compact ? 0.61 : 0.675);
      const trayBottom = this.viewH - bottomSafe - (compact ? 4 : 8);
      const trayAvailH = Math.max(76, trayBottom - trayTop);
      const cols = 4;
      const rows = Math.ceil(this.shards.length / cols);
      const gapX = compact ? 8 : 14;
      const gapY = compact ? 5 : 10;
      this.tileW = import_phaser.default.Math.Clamp(Math.floor((trayAvailW - gapX * (cols - 1)) / cols), 84, 152);
      this.tileH = import_phaser.default.Math.Clamp(
        Math.floor((trayAvailH - gapY * (rows - 1)) / rows),
        compact ? 32 : 44,
        compact ? 48 : 76
      );
      const slotSpacing = Math.max(this.tileW * 0.96, anvilTargetW * 0.3);
      const slotOffsetY = compact ? -14 : -30;
      const slotXOffsets = {
        prefix: -slotSpacing,
        root: 0,
        suffix: slotSpacing
      };
      this.slotBoxesGraphics.clear();
      const boxW = this.tileW * 0.92;
      const boxH = this.tileH * 0.88;
      ["prefix", "root", "suffix"].forEach((kind) => {
        const ox = slotXOffsets[kind];
        this.slotPositions[kind] = { x: this.anvilX + ox, y: this.anvilY + slotOffsetY };
        this.slotBoxesGraphics.fillStyle(1577228, 0.72);
        this.slotBoxesGraphics.fillRoundedRect(ox - boxW / 2, slotOffsetY - boxH / 2, boxW, boxH, 8);
        this.slotBoxesGraphics.lineStyle(2, kind === "root" ? 16174955 : 13212229, 0.92);
        this.slotBoxesGraphics.strokeRoundedRect(ox - boxW / 2, slotOffsetY - boxH / 2, boxW, boxH, 8);
        this.slotLabels[kind].setPosition(ox, slotOffsetY).setFontSize(compact ? "10px" : "12px").setColor(kind === "root" ? "#f6d57a" : "#d7be90");
      });
      const previewY = slotOffsetY + boxH / 2 + (compact ? 14 : 22);
      this.previewText.setPosition(0, previewY).setFontSize(compact ? "11px" : "14px");
      this.updatePreviewText();
      const stabX = slotSpacing + boxW / 2 + (compact ? 38 : 54);
      const stabY = slotOffsetY;
      this.stabilityLabel.setPosition(stabX, stabY - 12).setFontSize(compact ? "9px" : "11px").setColor("#f0d8a8");
      this.stabilityGraphics.setPosition(stabX, stabY + 8);
      this.redrawStabilityCrystals();
      const gridW = cols * this.tileW + (cols - 1) * gapX;
      const gridH = rows * this.tileH + (rows - 1) * gapY;
      const startX = (this.viewW - gridW) / 2 + this.tileW / 2;
      const startY = trayTop + (trayAvailH - gridH) / 2 + this.tileH / 2;
      this.shards.forEach((shard, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        shard.homeX = startX + c * (this.tileW + gapX);
        shard.homeY = startY + r * (this.tileH + gapY);
        const scaleX = this.tileW / 339;
        const scaleY = this.tileH / 225;
        shard.tabletImg.setScale(scaleX, scaleY);
        shard.crustImg.setScale(this.tileW / 339, this.tileH / 235);
        shard.container.setSize(this.tileW, this.tileH);
        shard.labelText.setFontSize(compact ? "14px" : "17px");
        shard.meaningText.setFontSize(compact ? "9px" : "10px");
        shard.labelText.setY(shard.meaningRevealed ? compact ? -6 : -8 : 0);
        shard.meaningText.setY(compact ? 11 : 14);
        const badgeX = -this.tileW / 2 + (compact ? 12 : 14);
        const badgeY = -this.tileH / 2 + (compact ? 11 : 13);
        shard.kindBadgeText.setPosition(badgeX, badgeY).setFontSize(compact ? "8px" : "10px");
        if (shard.slottedIn) {
          const sp = this.slotPositions[shard.slottedIn];
          shard.container.setPosition(sp.x, sp.y).setScale(0.94);
        } else {
          shard.container.setPosition(shard.homeX, shard.homeY).setScale(1);
        }
        this.refreshShardVisual(shard);
      });
      this.redrawConstellation();
    }
    refreshShardVisual(shard) {
      const compact = this.viewH < 480 || this.viewW < 860;
      shard.crustImg.setVisible(shard.encrusted);
      shard.labelText.setVisible(!shard.encrusted);
      shard.meaningText.setVisible(!shard.encrusted && shard.meaningRevealed);
      shard.labelText.setY(!shard.encrusted && shard.meaningRevealed ? compact ? -6 : -8 : 0);
      shard.kindBadgeBg.clear();
      const badgeColor = shard.config.kind === "root" ? 12091428 : shard.config.kind === "prefix" ? 8211501 : 2776939;
      const bx = -this.tileW / 2 + (compact ? 12 : 14);
      const by = -this.tileH / 2 + (compact ? 11 : 13);
      shard.kindBadgeBg.fillStyle(badgeColor, shard.encrusted ? 0.55 : 0.95);
      shard.kindBadgeBg.fillCircle(bx, by, compact ? 7 : 9);
      shard.kindBadgeBg.lineStyle(1, 16046220, 0.8);
      shard.kindBadgeBg.strokeCircle(bx, by, compact ? 7 : 9);
      shard.kindBadgeText.setVisible(true);
      shard.haloGraphics.clear();
      if (shard.compassHighlighted) {
        shard.haloGraphics.lineStyle(3, 16770180, 0.95);
        shard.haloGraphics.strokeRoundedRect(
          -this.tileW / 2 - 4,
          -this.tileH / 2 - 4,
          this.tileW + 8,
          this.tileH + 8,
          10
        );
      }
    }
    redrawConstellation() {
      const site = this.getCurrentSite();
      const found = this.getFoundWords(site.id);
      const compact = this.viewH < 480 || this.viewW < 860;
      this.rootStarRing.clear();
      const rw = compact ? 104 : 130;
      const rh = compact ? 38 : 46;
      this.rootStarRing.fillStyle(1253177, 0.92);
      this.rootStarRing.fillRoundedRect(-rw / 2, -rh / 2, rw, rh, 12);
      this.rootStarRing.lineStyle(2, 16042347, 0.95);
      this.rootStarRing.strokeRoundedRect(-rw / 2, -rh / 2, rw, rh, 12);
      this.constellationLines.clear();
      this.starNodes.forEach((node, idx) => {
        const tw = site.targetWords[idx];
        if (!tw) return;
        const isLit = found.includes(tw.word);
        if (isLit) {
          this.constellationLines.lineStyle(5, 15911788, 0.28);
          this.constellationLines.lineBetween(this.rootStarX, this.rootStarY, node.x, node.y);
          this.constellationLines.lineStyle(2.2, 16771228, 0.96);
          this.constellationLines.lineBetween(this.rootStarX, this.rootStarY, node.x, node.y);
        } else {
          this.constellationLines.lineStyle(1.5, 8361412, 0.35);
          this.drawDashedLine(this.constellationLines, this.rootStarX, this.rootStarY, node.x, node.y, 7, 6);
        }
        node.ring.clear();
        node.glow.setVisible(isLit);
        if (isLit) {
          node.ring.fillStyle(16773557, 1);
          node.ring.fillCircle(0, 0, compact ? 7 : 9);
          node.ring.lineStyle(2, 15911788, 0.95);
          node.ring.strokeCircle(0, 0, compact ? 11 : 14);
        } else {
          node.ring.fillStyle(1846607, 0.85);
          node.ring.fillCircle(0, 0, compact ? 6 : 8);
          node.ring.lineStyle(1.5, 9348046, 0.6);
          node.ring.strokeCircle(0, 0, compact ? 9 : 11);
        }
        const displayStr = isLit ? tw.word.toUpperCase() : "\u2022 UNFORGED \u2022";
        node.labelText.setText(displayStr);
        node.labelText.setColor(isLit ? "#fff2c2" : "#9fb0d4");
        const padX = compact ? 8 : 10;
        const pw = Math.max(node.labelText.width + padX * 2, compact ? 76 : 96);
        const ph = compact ? 18 : 22;
        const py = node.labelText.y;
        node.labelBg.clear();
        node.labelBg.fillStyle(isLit ? 1714244 : 1055019, isLit ? 0.92 : 0.72);
        node.labelBg.fillRoundedRect(-pw / 2, py - ph / 2, pw, ph, 6);
        node.labelBg.lineStyle(1.2, isLit ? 15911788 : 6058652, isLit ? 0.9 : 0.45);
        node.labelBg.strokeRoundedRect(-pw / 2, py - ph / 2, pw, ph, 6);
      });
    }
    drawDashedLine(g, x1, y1, x2, y2, dashLen, gapLen) {
      const dist = import_phaser.default.Math.Distance.Between(x1, y1, x2, y2);
      const steps = Math.floor(dist / (dashLen + gapLen));
      const dx = (x2 - x1) / dist;
      const dy = (y2 - y1) / dist;
      for (let i = 0; i < steps; i++) {
        const s = i * (dashLen + gapLen);
        const e = Math.min(dist, s + dashLen);
        g.lineBetween(x1 + dx * s, y1 + dy * s, x1 + dx * e, y1 + dy * e);
      }
    }
    redrawStabilityCrystals() {
      this.stabilityGraphics.clear();
      this.stabilityGraphics.fillStyle(1643020, 0.86);
      this.stabilityGraphics.fillRoundedRect(-32, -28, 64, 42, 8);
      this.stabilityGraphics.lineStyle(1.2, 13212229, 0.75);
      this.stabilityGraphics.strokeRoundedRect(-32, -28, 64, 42, 8);
      for (let i = 0; i < 3; i++) {
        const cx = (i - 1) * 16;
        const active = i < this.stability;
        this.stabilityGraphics.fillStyle(active ? 15976031 : 3877920, active ? 0.98 : 0.65);
        this.stabilityGraphics.beginPath();
        this.stabilityGraphics.moveTo(cx, -7);
        this.stabilityGraphics.lineTo(cx + 5, 0);
        this.stabilityGraphics.lineTo(cx, 7);
        this.stabilityGraphics.lineTo(cx - 5, 0);
        this.stabilityGraphics.closePath();
        this.stabilityGraphics.fillPath();
        this.stabilityGraphics.lineStyle(1.2, active ? 16773310 : 7559488, 0.9);
        this.stabilityGraphics.strokePath();
      }
    }
    updatePreviewText() {
      const parts = [
        this.slotted.prefix?.config.text ?? null,
        this.slotted.root?.config.text ?? null,
        this.slotted.suffix?.config.text ?? null
      ].filter(Boolean);
      if (parts.length === 0) {
        this.previewText.setText("Slot Prefix + Root + Suffix shards onto the Anvil");
        this.previewText.setColor("#cbb68c");
      } else {
        this.previewText.setText(parts.join("  +  "));
        this.previewText.setColor("#ffe89c");
      }
      const pw = Math.max(this.previewText.width + 24, 180);
      const ph = 24;
      const py = this.previewText.y;
      this.previewPlateBg.clear();
      this.previewPlateBg.fillStyle(1643020, 0.86);
      this.previewPlateBg.fillRoundedRect(-pw / 2, py - ph / 2, pw, ph, 7);
      this.previewPlateBg.lineStyle(1, 13212229, 0.65);
      this.previewPlateBg.strokeRoundedRect(-pw / 2, py - ph / 2, pw, ph, 7);
    }
    // ---------- UPDATE & SIM ----------
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
      this.pollGamepad();
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 0) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
    }
    stepSimulation(dt) {
      this.elapsedSec += dt;
      for (const mote of this.dustMotes) {
        mote.sprite.x += mote.vx * dt;
        mote.sprite.y += mote.vy * dt;
        mote.sprite.alpha = mote.baseAlpha + Math.sin(this.elapsedSec * 1.8 + mote.phase) * 0.14;
        if (mote.sprite.y < -12) {
          mote.sprite.y = this.viewH + 10;
          mote.sprite.x = import_phaser.default.Math.Between(16, Math.max(32, this.viewW - 16));
        }
        if (mote.sprite.x < -12) mote.sprite.x = this.viewW + 10;
        if (mote.sprite.x > this.viewW + 12) mote.sprite.x = -10;
      }
      if (this.rootStarGlow) {
        this.rootStarGlow.setScale(2.55 + Math.sin(this.elapsedSec * 2.2) * 0.22);
      }
      for (let i = 0; i < this.starNodes.length; i++) {
        const node = this.starNodes[i];
        if (node.glow.visible) {
          node.glow.setScale(1.65 + Math.sin(this.elapsedSec * 2.8 + i) * 0.18);
        }
      }
    }
    pollGamepad() {
      if (this.screen !== "playing" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.lastGamepadButtons[idx]);
        this.lastGamepadButtons[idx] = now;
        return now && !prev;
      };
      if (pressed(0)) this.forgeCurrentAnvil();
      if (pressed(1)) this.clearAnvil();
      if (pressed(2)) this.selectTool("chisel");
      if (pressed(3)) this.triggerCompassTool();
    }
    setPaused(val) {
      this.paused = val;
    }
    getCurrentSite() {
      return DIG_SITES[this.siteIndex] ?? DIG_SITES[0];
    }
    getFoundWords(siteId) {
      if (!this.foundWordsBySite[siteId]) {
        this.foundWordsBySite[siteId] = [];
      }
      return this.foundWordsBySite[siteId];
    }
    getCompletedSiteIds() {
      return this.completedSites;
    }
    getStateSnapshot() {
      const site = this.getCurrentSite();
      const found = this.getFoundWords(site.id);
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        stability: this.stability,
        siteIndex: this.siteIndex,
        siteId: site.id,
        activeRoot: site.root,
        toolMode: this.toolMode,
        constellationsCompleted: this.completedSites.size,
        headlinesDecoded: this.decodedHeadlines.size,
        forgedWordsInSite: found.length,
        totalWordsInSite: site.targetWords.length,
        slotted: {
          prefix: this.slotted.prefix?.config.text ?? null,
          root: this.slotted.root?.config.text ?? null,
          suffix: this.slotted.suffix?.config.text ?? null
        },
        player: {
          x: Math.round(this.anvilX),
          y: Math.round(this.anvilY)
        }
      };
    }
    emitState() {
      gameBus.emit("state:changed", this.getStateSnapshot());
    }
  };

  // src/ui.ts
  var MuseumUIController = class {
    scene;
    toastTimer = null;
    // DOM refs
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    hudRootPill = document.getElementById("hud-root-pill");
    hudSiteLabel = document.getElementById("hud-site-label");
    hudConstellations = document.getElementById("hud-constellations");
    hudScore = document.getElementById("hud-score");
    hudLives = document.getElementById("hud-lives");
    btnGuide = document.getElementById("btn-guide");
    btnMute = document.getElementById("btn-mute");
    toolSlot = document.getElementById("tool-slot");
    toolChisel = document.getElementById("tool-chisel");
    toolCompass = document.getElementById("tool-compass");
    btnClear = document.getElementById("btn-clear");
    btnForge = document.getElementById("btn-forge");
    toastBanner = document.getElementById("toast-banner");
    screenTitle = document.getElementById("screen-title");
    btnStart = document.getElementById("btn-start");
    btnContinue = document.getElementById("btn-continue");
    titleHint = document.getElementById("title-controls-hint");
    modalHeadline = document.getElementById("modal-headline");
    headlinePub = document.getElementById("headline-pub");
    headlineRootBadge = document.getElementById("headline-root-badge");
    headlineText = document.getElementById("headline-text");
    headlineChoices = document.getElementById("headline-choices");
    headlineFeedback = document.getElementById("headline-feedback");
    btnHeadlineNext = document.getElementById("btn-headline-next");
    modalGuide = document.getElementById("modal-guide");
    guideGrid = document.getElementById("guide-grid");
    btnGuideClose = document.getElementById("btn-guide-close");
    screenEnd = document.getElementById("screen-end");
    endKicker = document.getElementById("end-kicker");
    endTitle = document.getElementById("end-title");
    endSubtitle = document.getElementById("end-subtitle");
    endScore = document.getElementById("end-score");
    endConstellations = document.getElementById("end-constellations");
    endHeadlines = document.getElementById("end-headlines");
    btnRestart = document.getElementById("btn-restart");
    constructor(scene) {
      this.scene = scene;
      this.bindEvents();
      this.updateDeviceHint();
      this.syncMuteLabel();
    }
    setHasSavedProgress(hasSave) {
      this.btnContinue.classList.toggle("hidden", !hasSave);
    }
    updateDeviceHint() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      this.titleHint.textContent = isCoarse ? "Tap Etch Chisel on encrusted tablets \u2022 Tap or drag shards to the Anvil \u2022 Tap Forge Word" : "Use Etch Chisel (2) on encrusted tablets \u2022 Click or drag shards to the Anvil \u2022 Forge Word (Enter)";
    }
    bindEvents() {
      this.btnStart.disabled = true;
      this.btnContinue.disabled = true;
      gameBus.on("scene:ready", () => {
        this.btnStart.disabled = false;
        this.btnContinue.disabled = false;
      });
      this.btnStart.addEventListener("click", () => {
        this.screenTitle.classList.add("hidden");
        this.screenEnd.classList.add("hidden");
        this.scene.startNewExpedition();
      });
      this.btnContinue.addEventListener("click", () => {
        this.screenTitle.classList.add("hidden");
        this.screenEnd.classList.add("hidden");
        this.scene.continueExpedition();
      });
      this.btnRestart.addEventListener("click", () => {
        this.screenEnd.classList.add("hidden");
        this.scene.startNewExpedition();
      });
      this.toolSlot.addEventListener("click", () => this.scene.selectTool("slot"));
      this.toolChisel.addEventListener("click", () => this.scene.selectTool("chisel"));
      this.toolCompass.addEventListener("click", () => this.scene.triggerCompassTool());
      this.btnClear.addEventListener("click", () => this.scene.clearAnvil());
      this.btnForge.addEventListener("click", () => this.scene.forgeCurrentAnvil());
      this.btnMute.addEventListener("click", () => {
        audio.toggleMute();
        this.syncMuteLabel();
      });
      this.btnGuide.addEventListener("click", () => {
        audio.playSfx("click");
        this.openFieldGuide();
      });
      this.btnGuideClose.addEventListener("click", () => {
        audio.playSfx("click");
        this.modalGuide.classList.add("hidden");
      });
      this.btnHeadlineNext.addEventListener("click", () => {
        this.modalHeadline.classList.add("hidden");
        this.scene.finishHeadlineModal();
      });
      gameBus.on("state:changed", (snap) => this.renderState(snap));
      gameBus.on("toast:show", (payload) => this.showToast(payload.message, payload.tone ?? "info", payload.durationMs ?? 2800));
      gameBus.on("tool:pulse", (mode) => this.pulseTool(mode));
      gameBus.on("headline:open", (site) => this.openHeadlineModal(site));
      gameBus.on("end:show", (payload) => this.showEndScreen(payload));
    }
    renderState(snap) {
      const inGame = snap.screen === "playing" || snap.screen === "headline";
      this.hudTop.classList.toggle("hidden", !inGame);
      this.hudBottom.classList.toggle("hidden", snap.screen !== "playing");
      this.hudRootPill.textContent = snap.activeRoot.toUpperCase();
      this.hudSiteLabel.textContent = `Site ${snap.siteIndex + 1}/${DIG_SITES.length}`;
      this.hudConstellations.textContent = `${snap.constellationsCompleted}/${DIG_SITES.length}`;
      this.hudScore.textContent = String(snap.score);
      let heartsHtml = "";
      for (let i = 0; i < 3; i++) {
        heartsHtml += `<span class="heart-pip ${i < snap.lives ? "" : "lost"}">\u2666</span>`;
      }
      this.hudLives.innerHTML = heartsHtml;
      this.toolSlot.classList.toggle("active", snap.toolMode === "slot");
      this.toolChisel.classList.toggle("active", snap.toolMode === "chisel");
      this.toolCompass.classList.toggle("active", snap.toolMode === "compass");
      const canForge = Boolean(snap.slotted.root && (snap.slotted.prefix || snap.slotted.suffix));
      this.btnForge.disabled = !canForge;
    }
    pulseTool(mode) {
      const btn = mode === "chisel" ? this.toolChisel : mode === "compass" ? this.toolCompass : this.toolSlot;
      btn.classList.remove("pulse-attention");
      void btn.offsetWidth;
      btn.classList.add("pulse-attention");
    }
    showToast(message, tone, durationMs) {
      this.toastBanner.textContent = message;
      this.toastBanner.className = `visible ${tone === "info" ? "" : tone}`;
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("visible");
      }, durationMs);
    }
    openHeadlineModal(site) {
      const hl = site.headline;
      this.headlinePub.textContent = hl.publication;
      this.headlineRootBadge.textContent = `ROOT: ${site.root.toUpperCase()} (${site.meaning})`;
      const escaped = hl.targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(${escaped})`, "i");
      this.headlineText.innerHTML = hl.headline.replace(regex, '<span class="dispatch-highlight">$1</span>');
      this.headlineFeedback.classList.add("hidden");
      this.btnHeadlineNext.classList.add("hidden");
      this.headlineChoices.innerHTML = "";
      let answered = false;
      hl.choices.forEach((choiceText, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.textContent = choiceText;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isCorrect = idx === hl.correctIndex;
          const allBtns = Array.from(this.headlineChoices.querySelectorAll("button"));
          allBtns.forEach((b, bIdx) => {
            b.disabled = true;
            if (bIdx === hl.correctIndex) b.classList.add("correct");
            else if (bIdx === idx && !isCorrect) b.classList.add("wrong");
          });
          this.scene.resolveHeadlineResult(isCorrect);
          this.headlineFeedback.innerHTML = `<strong>${isCorrect ? "Decoded! (+250 pts)" : "Close \u2014 check the root clue:"}</strong> ${hl.explanation}`;
          this.headlineFeedback.classList.remove("hidden");
          this.btnHeadlineNext.classList.remove("hidden");
        });
        this.headlineChoices.appendChild(btn);
      });
      this.modalHeadline.classList.remove("hidden");
    }
    openFieldGuide() {
      const snap = this.scene.getStateSnapshot();
      const completed = this.scene.getCompletedSiteIds();
      this.guideGrid.innerHTML = "";
      DIG_SITES.forEach((site, idx) => {
        const found = this.scene.getFoundWords(site.id);
        const isDone = completed.has(site.id);
        const card = document.createElement("div");
        card.className = `guide-card ${isDone ? "completed" : ""} ${idx === snap.siteIndex ? "active-site" : ""}`;
        card.innerHTML = `
        <div class="guide-card-head">
          <span class="guide-root">${site.root}</span>
          <span class="guide-origin">${site.origin} \u2022 ${found.length}/${site.targetWords.length} \u2605</span>
        </div>
        <div class="guide-meaning">Meaning: <strong>"${site.meaning}"</strong></div>
        <div class="guide-words">${found.length > 0 ? found.join(", ") : "Not yet excavated"}</div>
      `;
        card.addEventListener("click", () => {
          this.modalGuide.classList.add("hidden");
          this.scene.openSite(idx);
        });
        this.guideGrid.appendChild(card);
      });
      this.modalGuide.classList.remove("hidden");
    }
    showEndScreen(payload) {
      this.modalHeadline.classList.add("hidden");
      this.modalGuide.classList.add("hidden");
      this.endKicker.textContent = payload.victory ? "Expedition Complete" : "Constellation Collapsed";
      this.endTitle.textContent = payload.victory ? "Master Etymologist!" : "Expedition Interrupted";
      this.endSubtitle.textContent = payload.victory ? "You reconstructed all 8 Greek & Latin root constellations and decoded every museum dispatch!" : "Repeated unstable root mixups drained your expedition integrity. Ready to excavate again?";
      this.endScore.textContent = String(payload.score);
      this.endConstellations.textContent = `${payload.constellations}/${DIG_SITES.length}`;
      this.endHeadlines.textContent = `${payload.headlines}/${DIG_SITES.length}`;
      this.screenEnd.classList.remove("hidden");
    }
    syncMuteLabel() {
      this.btnMute.textContent = audio.isMuted() ? "Sound Off" : "Sound On";
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    siteIndex: 0,
    score: 0,
    lives: 3,
    completedSites: [],
    decodedHeadlines: [],
    foundWordsBySite: {}
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void audio.preload();
    const digScene = new DigSiteScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "phaser-container",
      backgroundColor: "#17100b",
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
      scene: [digScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const ui = new MuseumUIController(digScene);
    const [saved, highScore] = await Promise.all([
      loadState("save_slot_1", DEFAULT_SAVE),
      loadState("high_score", 0)
    ]);
    const hasProgress = Boolean(saved) && ((saved.score ?? 0) > 0 || (saved.completedSites?.length ?? 0) > 0);
    ui.setHasSavedProgress(hasProgress);
    digScene.hydrateSave(saved ?? DEFAULT_SAVE, Number.isFinite(highScore) ? highScore : 0);
    gameBus.on("state:changed", (snap) => {
      if (snap.screen === "playing" || snap.screen === "victory") {
        void saveState("high_score", snap.highScore);
      }
    });
    registerAutoSave(
      () => {
        const snap = digScene.getStateSnapshot();
        return {
          high_score: snap.highScore,
          save_slot_1: digScene.exportSave()
        };
      },
      { intervalMs: 12e3 }
    );
    window.game = {
      get state() {
        return digScene.getStateSnapshot();
      },
      sim(seconds) {
        digScene.sim(seconds);
      },
      pause() {
        digScene.setPaused(true);
      },
      resume() {
        digScene.setPaused(false);
      },
      startGame() {
        const titleEl = document.getElementById("screen-title");
        titleEl?.classList.add("hidden");
        digScene.startNewExpedition();
      },
      selectTool(mode) {
        digScene.selectTool(mode);
      },
      forgeCurrentAnvil() {
        digScene.forgeCurrentAnvil();
      },
      clearAnvil() {
        digScene.clearAnvil();
      },
      openSite(index) {
        digScene.openSite(index);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVpGb0drTi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi9zcmMvc2NlbmVzL0RpZ1NpdGVTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9yb290c0RhdGEudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgYXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGdhbWVCdXMgfSBmcm9tICcuL2V2ZW50cyc7XG5pbXBvcnQgeyBEaWdTaXRlU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9EaWdTaXRlU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBTYXZlRGF0YSwgVG9vbE1vZGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IE11c2V1bVVJQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBzaXRlSW5kZXg6IDAsXG4gIHNjb3JlOiAwLFxuICBsaXZlczogMyxcbiAgY29tcGxldGVkU2l0ZXM6IFtdLFxuICBkZWNvZGVkSGVhZGxpbmVzOiBbXSxcbiAgZm91bmRXb3Jkc0J5U2l0ZToge30sXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIFNwZWN0cmFsIGZvbnRzIHRvIGxvYWQgYmVmb3JlIGRyYXdpbmcgQ2FudmFzL1dlYkdMIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgY2xlYW5seSBpZiBmb250IEFQSSB1bmF2YWlsYWJsZVxuICAgIH1cbiAgfVxuXG4gIC8vIFByZWxvYWQgYXVkaW8gYnVmZmVycyBpbiBiYWNrZ3JvdW5kIChwbGF5YmFjayBzdGFydHMgb25seSBvbiBmaXJzdCB1c2VyIGdlc3R1cmUpXG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGRpZ1NjZW5lID0gbmV3IERpZ1NpdGVTY2VuZSgpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ3BoYXNlci1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMxNzEwMGInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2RpZ1NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCB1aSA9IG5ldyBNdXNldW1VSUNvbnRyb2xsZXIoZGlnU2NlbmUpO1xuXG4gIC8vIEh5ZHJhdGUgcGVyc2lzdGVudCBzYXZlIHZpYSBAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtXG4gIGNvbnN0IFtzYXZlZCwgaGlnaFNjb3JlXSA9IGF3YWl0IFByb21pc2UuYWxsKFtcbiAgICBsb2FkU3RhdGU8U2F2ZURhdGE+KCdzYXZlX3Nsb3RfMScsIERFRkFVTFRfU0FWRSksXG4gICAgbG9hZFN0YXRlPG51bWJlcj4oJ2hpZ2hfc2NvcmUnLCAwKSxcbiAgXSk7XG5cbiAgY29uc3QgaGFzUHJvZ3Jlc3MgPVxuICAgIEJvb2xlYW4oc2F2ZWQpICYmXG4gICAgKChzYXZlZC5zY29yZSA/PyAwKSA+IDAgfHwgKHNhdmVkLmNvbXBsZXRlZFNpdGVzPy5sZW5ndGggPz8gMCkgPiAwKTtcbiAgdWkuc2V0SGFzU2F2ZWRQcm9ncmVzcyhoYXNQcm9ncmVzcyk7XG4gIGRpZ1NjZW5lLmh5ZHJhdGVTYXZlKHNhdmVkID8/IERFRkFVTFRfU0FWRSwgTnVtYmVyLmlzRmluaXRlKGhpZ2hTY29yZSkgPyBoaWdoU2NvcmUgOiAwKTtcblxuICAvLyBFdmVudC1kcml2ZW4gY2hlY2twb2ludCBzYXZlICsgdGFiLWNsb3NlIGF1dG8tc2F2ZVxuICBnYW1lQnVzLm9uKCdzdGF0ZTpjaGFuZ2VkJywgKHNuYXApID0+IHtcbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJyB8fCBzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknKSB7XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnaGlnaF9zY29yZScsIHNuYXAuaGlnaFNjb3JlKTtcbiAgICB9XG4gIH0pO1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IGRpZ1NjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGhpZ2hfc2NvcmU6IHNuYXAuaGlnaFNjb3JlLFxuICAgICAgICBzYXZlX3Nsb3RfMTogZGlnU2NlbmUuZXhwb3J0U2F2ZSgpLFxuICAgICAgfTtcbiAgICB9LFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgKTtcblxuICAvLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgaGFuZGxlIGZvciBkZXRlcm1pbmlzdGljIHRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGRpZ1NjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGRpZ1NjZW5lLnNpbShzZWNvbmRzKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZGlnU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZGlnU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGNvbnN0IHRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NyZWVuLXRpdGxlJyk7XG4gICAgICB0aXRsZUVsPy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGRpZ1NjZW5lLnN0YXJ0TmV3RXhwZWRpdGlvbigpO1xuICAgIH0sXG4gICAgc2VsZWN0VG9vbChtb2RlOiBUb29sTW9kZSkge1xuICAgICAgZGlnU2NlbmUuc2VsZWN0VG9vbChtb2RlKTtcbiAgICB9LFxuICAgIGZvcmdlQ3VycmVudEFudmlsKCkge1xuICAgICAgZGlnU2NlbmUuZm9yZ2VDdXJyZW50QW52aWwoKTtcbiAgICB9LFxuICAgIGNsZWFyQW52aWwoKSB7XG4gICAgICBkaWdTY2VuZS5jbGVhckFudmlsKCk7XG4gICAgfSxcbiAgICBvcGVuU2l0ZShpbmRleDogbnVtYmVyKSB7XG4gICAgICBkaWdTY2VuZS5vcGVuU2l0ZShpbmRleCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2NoaXNlbCdcbiAgfCAnc2xvdCdcbiAgfCAndW5zbG90J1xuICB8ICdibG9vbSdcbiAgfCAnY29uc3RlbGxhdGlvbidcbiAgfCAnbWl4dXAnXG4gIHwgJ2NvbXBhc3MnXG4gIHwgJ2NsaWNrJ1xuICB8ICdoZWFkbGluZV9vayc7XG5cbmNsYXNzIEV4cGVkaXRpb25BdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3Jvb3Rfc2hhcmRfY29uc3RlbGxhdGlvbnNfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZXhwZWRpdGlvbi5tcDMnLFxuICAgICAgY2hpc2VsOiAnYXNzZXRzL2F1ZGlvL3NmeF9jaGlzZWwud2F2JyxcbiAgICAgIHNsb3Q6ICdhc3NldHMvYXVkaW8vc2Z4X3Nsb3Qud2F2JyxcbiAgICAgIHVuc2xvdDogJ2Fzc2V0cy9hdWRpby9zZnhfdW5zbG90LndhdicsXG4gICAgICBibG9vbTogJ2Fzc2V0cy9hdWRpby9zZnhfYmxvb20ud2F2JyxcbiAgICAgIGNvbnN0ZWxsYXRpb246ICdhc3NldHMvYXVkaW8vc2Z4X2NvbnN0ZWxsYXRpb24ud2F2JyxcbiAgICAgIG1peHVwOiAnYXNzZXRzL2F1ZGlvL3NmeF9taXh1cC53YXYnLFxuICAgICAgY29tcGFzczogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcGFzcy53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgICBoZWFkbGluZV9vazogJ2Fzc2V0cy9hdWRpby9zZnhfaGVhZGxpbmVfb2sud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA5MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgaml0dGVyID0gMC4wNCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgaml0dGVyIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgYXVkaW8gPSBuZXcgRXhwZWRpdGlvbkF1ZGlvKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB0eXBlIHsgRGlnU2l0ZUNvbmZpZywgR2FtZVN0YXRlU25hcHNob3QsIFRvb2xNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZUV2ZW50cyB7XG4gICdzY2VuZTpyZWFkeSc6ICgpID0+IHZvaWQ7XG4gICdzdGF0ZTpjaGFuZ2VkJzogKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbiAgJ3RvYXN0OnNob3cnOiAocGF5bG9hZDogeyBtZXNzYWdlOiBzdHJpbmc7IHRvbmU/OiAnaW5mbycgfCAnc3VjY2VzcycgfCAnZGFuZ2VyJzsgZHVyYXRpb25Ncz86IG51bWJlciB9KSA9PiB2b2lkO1xuICAndG9vbDpwdWxzZSc6IChtb2RlOiBUb29sTW9kZSkgPT4gdm9pZDtcbiAgJ2hlYWRsaW5lOm9wZW4nOiAoc2l0ZTogRGlnU2l0ZUNvbmZpZykgPT4gdm9pZDtcbiAgJ2VuZDpzaG93JzogKHBheWxvYWQ6IHsgdmljdG9yeTogYm9vbGVhbjsgc2NvcmU6IG51bWJlcjsgY29uc3RlbGxhdGlvbnM6IG51bWJlcjsgaGVhZGxpbmVzOiBudW1iZXIgfSkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVCdXMgPSBuZXcgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgYXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBESUdfU0lURVMsIHN5bnRoZXNpemVCb2d1c1dvcmQgfSBmcm9tICcuLi9kYXRhL3Jvb3RzRGF0YSc7XG5pbXBvcnQgeyBnYW1lQnVzIH0gZnJvbSAnLi4vZXZlbnRzJztcbmltcG9ydCB0eXBlIHtcbiAgRGlnU2l0ZUNvbmZpZyxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIE1vcnBoZW1lS2luZCxcbiAgTW9ycGhlbWVTaGFyZENvbmZpZyxcbiAgU2F2ZURhdGEsXG4gIFRvb2xNb2RlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBTaGFyZEVudGl0eSB7XG4gIGNvbmZpZzogTW9ycGhlbWVTaGFyZENvbmZpZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICB0YWJsZXRJbWc6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgY3J1c3RJbWc6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgaGFsb0dyYXBoaWNzOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGtpbmRCYWRnZUJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGtpbmRCYWRnZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBsYWJlbFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBtZWFuaW5nVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGVuY3J1c3RlZDogYm9vbGVhbjtcbiAgbWVhbmluZ1JldmVhbGVkOiBib29sZWFuO1xuICBjb21wYXNzSGlnaGxpZ2h0ZWQ6IGJvb2xlYW47XG4gIHNsb3R0ZWRJbjogTW9ycGhlbWVLaW5kIHwgbnVsbDtcbiAgaG9tZVg6IG51bWJlcjtcbiAgaG9tZVk6IG51bWJlcjtcbiAgaXNEcmFnZ2luZzogYm9vbGVhbjtcbiAgZHJhZ1N0YXJ0WDogbnVtYmVyO1xuICBkcmFnU3RhcnRZOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTdGFyTm9kZVZpc3VhbCB7XG4gIHdvcmRJbmRleDogbnVtYmVyO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgZ2xvdzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBsYWJlbEJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGxhYmVsVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgYmFzZUFscGhhOiBudW1iZXI7XG59XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHNpdGVJbmRleDogMCxcbiAgc2NvcmU6IDAsXG4gIGxpdmVzOiAzLFxuICBjb21wbGV0ZWRTaXRlczogW10sXG4gIGRlY29kZWRIZWFkbGluZXM6IFtdLFxuICBmb3VuZFdvcmRzQnlTaXRlOiB7fSxcbn07XG5cbmV4cG9ydCBjbGFzcyBEaWdTaXRlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICAvLyBQZXJzaXN0ZW50IHByb2dyZXNzaW9uIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzaXRlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoU2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBzdGFiaWxpdHkgPSAzO1xuICBwcml2YXRlIHRvb2xNb2RlOiBUb29sTW9kZSA9ICdzbG90JztcblxuICBwcml2YXRlIGNvbXBsZXRlZFNpdGVzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgZGVjb2RlZEhlYWRsaW5lcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGZvdW5kV29yZHNCeVNpdGU6IFJlY29yZDxzdHJpbmcsIHN0cmluZ1tdPiA9IHt9O1xuICBwcml2YXRlIGJvbnVzRm91bmRJblNpdGUgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGR1c3RNb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIGNvbnN0ZWxsYXRpb25MaW5lcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByb290U3RhckNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgcm9vdFN0YXJSaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJvb3RTdGFyR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSByb290U3RhclRpdGxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcm9vdFN0YXJNZWFuaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3Rhck5vZGVzOiBTdGFyTm9kZVZpc3VhbFtdID0gW107XG5cbiAgcHJpdmF0ZSBhbnZpbENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgYW52aWxJbWchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2xvdEJveGVzR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc2xvdExhYmVsczogUmVjb3JkPE1vcnBoZW1lS2luZCwgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+ID0ge30gYXMgUmVjb3JkPE1vcnBoZW1lS2luZCwgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ+O1xuICBwcml2YXRlIHByZXZpZXdQbGF0ZUJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHByZXZpZXdUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3RhYmlsaXR5R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhYmlsaXR5TGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHNoYXJkczogU2hhcmRFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIHNsb3R0ZWQ6IFJlY29yZDxNb3JwaGVtZUtpbmQsIFNoYXJkRW50aXR5IHwgbnVsbD4gPSB7XG4gICAgcHJlZml4OiBudWxsLFxuICAgIHJvb3Q6IG51bGwsXG4gICAgc3VmZml4OiBudWxsLFxuICB9O1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIGFudmlsWCA9IDY0MDtcbiAgcHJpdmF0ZSBhbnZpbFkgPSAzOTA7XG4gIHByaXZhdGUgc2xvdFBvc2l0aW9uczogUmVjb3JkPE1vcnBoZW1lS2luZCwgeyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IHtcbiAgICBwcmVmaXg6IHsgeDogNTIwLCB5OiAzNzUgfSxcbiAgICByb290OiB7IHg6IDY0MCwgeTogMzc1IH0sXG4gICAgc3VmZml4OiB7IHg6IDc2MCwgeTogMzc1IH0sXG4gIH07XG4gIHByaXZhdGUgdGlsZVcgPSAxMjY7XG4gIHByaXZhdGUgdGlsZUggPSA3NDtcbiAgcHJpdmF0ZSByb290U3RhclggPSA2NDA7XG4gIHByaXZhdGUgcm9vdFN0YXJZID0gMjMwO1xuICBwcml2YXRlIGVsYXBzZWRTZWMgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGlzRm9yZ2luZ0FuaW0gPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0NyZWF0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdEaWdTaXRlU2NlbmUnKTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkaWdfd29ya2JlbmNoJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9kaWdfd29ya2JlbmNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndHJhbnNsYXRpb25fYW52aWwnLCAnYXNzZXRzL3Nwcml0ZXMvdHJhbnNsYXRpb25fYW52aWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdG9uZV90YWJsZXQnLCAnYXNzZXRzL3Nwcml0ZXMvc3RvbmVfdGFibGV0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RvbmVfY3J1c3QnLCAnYXNzZXRzL3Nwcml0ZXMvc3RvbmVfY3J1c3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0b29sX2NoaXNlbCcsICdhc3NldHMvc3ByaXRlcy90b29sX2NoaXNlbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Rvb2xfY29tcGFzcycsICdhc3NldHMvc3ByaXRlcy90b29sX2NvbXBhc3MucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkU2VjID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuaXNGb3JnaW5nQW5pbSA9IGZhbHNlO1xuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG4gICAgdGhpcy5zdGFyTm9kZXMgPSBbXTtcbiAgICB0aGlzLnNoYXJkcyA9IFtdO1xuICAgIHRoaXMuc2xvdHRlZCA9IHsgcHJlZml4OiBudWxsLCByb290OiBudWxsLCBzdWZmaXg6IG51bGwgfTtcblxuICAgIHRoaXMuZW5zdXJlUGFydGljbGVUZXh0dXJlcygpO1xuXG4gICAgdGhpcy52aWV3VyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICB0aGlzLnZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQgfHwgNzIwO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKHRoaXMudmlld1cgLyAyLCB0aGlzLnZpZXdIIC8gMiwgJ2RpZ193b3JrYmVuY2gnKS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIEFtYmllbnQgZHVzdCBtb3Rlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMjAsIHRoaXMudmlld1cgLSAyMCksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigyMCwgdGhpcy52aWV3SCAtIDIwKSxcbiAgICAgICAgICAnc29mdF9nbG93JyxcbiAgICAgICAgKVxuICAgICAgICAuc2V0RGVwdGgoMilcbiAgICAgICAgLnNldFRpbnQoaSAlIDMgPT09IDAgPyAweGZmZWJiMCA6IDB4ZTRiODVlKVxuICAgICAgICAuc2V0U2NhbGUoUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTQsIDAuMzQpKTtcbiAgICAgIGNvbnN0IGJhc2VBbHBoYSA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjE4LCAwLjUyKTtcbiAgICAgIHNwcml0ZS5zZXRBbHBoYShiYXNlQWxwaGEpO1xuICAgICAgdGhpcy5kdXN0TW90ZXMucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgdng6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNywgNyksXG4gICAgICAgIHZ5OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTEwLCAtMyksXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgICBiYXNlQWxwaGEsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyAzLiBDb25zdGVsbGF0aW9uIGxheWVyXG4gICAgdGhpcy5jb25zdGVsbGF0aW9uTGluZXMgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuYnVpbGRSb290U3RhcigpO1xuXG4gICAgLy8gNC4gVHJhbnNsYXRpb24gQW52aWwgbGF5ZXJcbiAgICB0aGlzLmJ1aWxkQW52aWwoKTtcblxuICAgIC8vIDUuIExvYWQgaW5pdGlhbCBkaWcgc2l0ZVxuICAgIHRoaXMubG9hZERpZ1NpdGUodGhpcy5zaXRlSW5kZXgsIGZhbHNlKTtcblxuICAgIC8vIDYuIFJlc3BvbnNpdmUgcmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0NyZWF0ZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSwgdGhpcyk7XG4gICAgfSk7XG5cbiAgICAvLyA3LiBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1PTkUnLCAoKSA9PiB0aGlzLnNlbGVjdFRvb2woJ3Nsb3QnKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tVFdPJywgKCkgPT4gdGhpcy5zZWxlY3RUb29sKCdjaGlzZWwnKSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tVEhSRUUnLCAoKSA9PiB0aGlzLnRyaWdnZXJDb21wYXNzVG9vbCgpKTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bi1FTlRFUicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLmZvcmdlQ3VycmVudEFudmlsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tQkFDS1NQQUNFJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHRoaXMuY2xlYXJBbnZpbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pc0NyZWF0ZWQgPSB0cnVlO1xuICAgIHRoaXMubGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgZ2FtZUJ1cy5lbWl0KCdzY2VuZTpyZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVQYXJ0aWNsZVRleHR1cmVzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3NvZnRfZ2xvdycpKSB7XG4gICAgICBjb25zdCBjYW52YXMgPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnc29mdF9nbG93JywgMzIsIDMyKTtcbiAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gY2FudmFzLmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgxNiwgMTYsIDEsIDE2LCAxNiwgMTYpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDI0OCwgMjE1LCAxKScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAncmdiYSgyNDIsIDIwMywgMTA4LCAwLjU1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNDIsIDIwMywgMTA4LCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDMyLCAzMik7XG4gICAgICAgIGNhbnZhcy5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3N0b25lX2NoaXAnKSkge1xuICAgICAgY29uc3QgY2FudmFzID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ3N0b25lX2NoaXAnLCAxMiwgMTIpO1xuICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNkN2FkNzYnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oMiwgMSk7XG4gICAgICAgIGN0eC5saW5lVG8oMTAsIDMpO1xuICAgICAgICBjdHgubGluZVRvKDExLCA5KTtcbiAgICAgICAgY3R4LmxpbmVUbyg0LCAxMSk7XG4gICAgICAgIGN0eC5saW5lVG8oMSwgNik7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgY2FudmFzLnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUm9vdFN0YXIoKTogdm9pZCB7XG4gICAgdGhpcy5yb290U3RhckNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLnJvb3RTdGFyR2xvdyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3NvZnRfZ2xvdycpXG4gICAgICAuc2V0U2NhbGUoMi43KVxuICAgICAgLnNldEFscGhhKDAuNylcbiAgICAgIC5zZXRUaW50KDB4ZjZjZjc0KTtcbiAgICB0aGlzLnJvb3RTdGFyUmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5yb290U3RhclRpdGxlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC04LCAnQ0hST04nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmNWQ2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5yb290U3Rhck1lYW5pbmcgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMTIsICdcInRpbWVcIicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2YyY2I2YycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5yb290U3RhckNvbnRhaW5lci5hZGQoW1xuICAgICAgdGhpcy5yb290U3Rhckdsb3csXG4gICAgICB0aGlzLnJvb3RTdGFyUmluZyxcbiAgICAgIHRoaXMucm9vdFN0YXJUaXRsZSxcbiAgICAgIHRoaXMucm9vdFN0YXJNZWFuaW5nLFxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEFudmlsKCk6IHZvaWQge1xuICAgIHRoaXMuYW52aWxDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5hbnZpbEltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDEwLCAndHJhbnNsYXRpb25fYW52aWwnKTtcbiAgICB0aGlzLnNsb3RCb3hlc0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIGNvbnN0IGtpbmRzOiBNb3JwaGVtZUtpbmRbXSA9IFsncHJlZml4JywgJ3Jvb3QnLCAnc3VmZml4J107XG4gICAgY29uc3QgbGFiZWxzOiBSZWNvcmQ8TW9ycGhlbWVLaW5kLCBzdHJpbmc+ID0ge1xuICAgICAgcHJlZml4OiAnUFJFRklYJyxcbiAgICAgIHJvb3Q6ICdST09UJyxcbiAgICAgIHN1ZmZpeDogJ1NVRkZJWCcsXG4gICAgfTtcblxuICAgIHRoaXMuYW52aWxDb250YWluZXIuYWRkKFt0aGlzLmFudmlsSW1nLCB0aGlzLnNsb3RCb3hlc0dyYXBoaWNzXSk7XG5cbiAgICBmb3IgKGNvbnN0IGtpbmQgb2Yga2luZHMpIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGxhYmVsc1traW5kXSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZDhiYzg4JyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgdGhpcy5zbG90TGFiZWxzW2tpbmRdID0gdHh0O1xuICAgICAgdGhpcy5hbnZpbENvbnRhaW5lci5hZGQodHh0KTtcbiAgICB9XG5cbiAgICB0aGlzLnByZXZpZXdQbGF0ZUJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnByZXZpZXdUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTbG90IHNoYXJkcyBvbnRvIHRoZSBUcmFuc2xhdGlvbiBBbnZpbCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmYyY2MnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuc3RhYmlsaXR5TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1N0YWJpbGl0eScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNjYmI0OGInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuYW52aWxDb250YWluZXIuYWRkKFtcbiAgICAgIHRoaXMucHJldmlld1BsYXRlQmcsXG4gICAgICB0aGlzLnByZXZpZXdUZXh0LFxuICAgICAgdGhpcy5zdGFiaWxpdHlHcmFwaGljcyxcbiAgICAgIHRoaXMuc3RhYmlsaXR5TGFiZWwsXG4gICAgXSk7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tIFBVQkxJQyBBUEkgRk9SIFVJIC8gTUFJTiAtLS0tLS0tLS0tXG5cbiAgcHVibGljIGh5ZHJhdGVTYXZlKHNhdmU6IFNhdmVEYXRhLCBoaWdoU2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKGhpZ2hTY29yZSkgPyBoaWdoU2NvcmUgOiAwO1xuICAgIHRoaXMuc2l0ZUluZGV4ID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICBOdW1iZXIuaXNGaW5pdGUoc2F2ZS5zaXRlSW5kZXgpID8gc2F2ZS5zaXRlSW5kZXggOiAwLFxuICAgICAgMCxcbiAgICAgIERJR19TSVRFUy5sZW5ndGggLSAxLFxuICAgICk7XG4gICAgdGhpcy5zY29yZSA9IE51bWJlci5pc0Zpbml0ZShzYXZlLnNjb3JlKSA/IHNhdmUuc2NvcmUgOiAwO1xuICAgIHRoaXMubGl2ZXMgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZS5saXZlcykgJiYgc2F2ZS5saXZlcyA+IDAgPyBzYXZlLmxpdmVzIDogMztcbiAgICB0aGlzLmNvbXBsZXRlZFNpdGVzID0gbmV3IFNldChBcnJheS5pc0FycmF5KHNhdmUuY29tcGxldGVkU2l0ZXMpID8gc2F2ZS5jb21wbGV0ZWRTaXRlcyA6IFtdKTtcbiAgICB0aGlzLmRlY29kZWRIZWFkbGluZXMgPSBuZXcgU2V0KEFycmF5LmlzQXJyYXkoc2F2ZS5kZWNvZGVkSGVhZGxpbmVzKSA/IHNhdmUuZGVjb2RlZEhlYWRsaW5lcyA6IFtdKTtcbiAgICB0aGlzLmZvdW5kV29yZHNCeVNpdGUgPSB7fTtcbiAgICBpZiAoc2F2ZS5mb3VuZFdvcmRzQnlTaXRlICYmIHR5cGVvZiBzYXZlLmZvdW5kV29yZHNCeVNpdGUgPT09ICdvYmplY3QnKSB7XG4gICAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhzYXZlLmZvdW5kV29yZHNCeVNpdGUpKSB7XG4gICAgICAgIGlmIChBcnJheS5pc0FycmF5KHYpKSB0aGlzLmZvdW5kV29yZHNCeVNpdGVba10gPSBbLi4udl07XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLmlzQ3JlYXRlZCkge1xuICAgICAgdGhpcy5sb2FkRGlnU2l0ZSh0aGlzLnNpdGVJbmRleCwgZmFsc2UpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZXhwb3J0U2F2ZSgpOiBTYXZlRGF0YSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBzaXRlSW5kZXg6IHRoaXMuc2l0ZUluZGV4LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIGNvbXBsZXRlZFNpdGVzOiBBcnJheS5mcm9tKHRoaXMuY29tcGxldGVkU2l0ZXMpLFxuICAgICAgZGVjb2RlZEhlYWRsaW5lczogQXJyYXkuZnJvbSh0aGlzLmRlY29kZWRIZWFkbGluZXMpLFxuICAgICAgZm91bmRXb3Jkc0J5U2l0ZTogc3RydWN0dXJlZENsb25lKHRoaXMuZm91bmRXb3Jkc0J5U2l0ZSksXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld0V4cGVkaXRpb24oKTogdm9pZCB7XG4gICAgYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMuc2l0ZUluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnN0YWJpbGl0eSA9IDM7XG4gICAgdGhpcy5jb21wbGV0ZWRTaXRlcy5jbGVhcigpO1xuICAgIHRoaXMuZGVjb2RlZEhlYWRsaW5lcy5jbGVhcigpO1xuICAgIHRoaXMuZm91bmRXb3Jkc0J5U2l0ZSA9IHt9O1xuICAgIHRoaXMudG9vbE1vZGUgPSAnc2xvdCc7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkRGlnU2l0ZSgwLCB0cnVlKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIGdhbWVCdXMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgIG1lc3NhZ2U6ICdDaGlwIGVuY3J1c3RlZCB0YWJsZXRzIHdpdGggRXRjaCBDaGlzZWwsIHRoZW4gc2xvdCBzaGFyZHMgb24gdGhlIEFudmlsIScsXG4gICAgICB0b25lOiAnaW5mbycsXG4gICAgICBkdXJhdGlvbk1zOiAzNjAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbnRpbnVlRXhwZWRpdGlvbigpOiB2b2lkIHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSAzO1xuICAgIHRoaXMudG9vbE1vZGUgPSAnc2xvdCc7XG4gICAgdGhpcy5sb2FkRGlnU2l0ZSh0aGlzLnNpdGVJbmRleCwgZmFsc2UpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgb3BlblNpdGUoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPj0gRElHX1NJVEVTLmxlbmd0aCkgcmV0dXJuO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5zaXRlSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IDM7XG4gICAgdGhpcy50b29sTW9kZSA9ICdzbG90JztcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWREaWdTaXRlKGluZGV4LCBmYWxzZSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RUb29sKG1vZGU6IFRvb2xNb2RlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAobW9kZSA9PT0gJ2NvbXBhc3MnKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb21wYXNzVG9vbCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMudG9vbE1vZGUgPSBtb2RlO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgaWYgKG1vZGUgPT09ICdjaGlzZWwnKSB7XG4gICAgICBnYW1lQnVzLmVtaXQoJ3RvYXN0OnNob3cnLCB7XG4gICAgICAgIG1lc3NhZ2U6ICdFdGNoIENoaXNlbCBhY3RpdmUgXHUyMDE0IHRhcCBlbmNydXN0ZWQgc2FuZHN0b25lIHRhYmxldHMgdG8gdW5jb3ZlciB0aGVtLicsXG4gICAgICAgIHRvbmU6ICdpbmZvJyxcbiAgICAgICAgZHVyYXRpb25NczogMjQwMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyQ29tcGFzc1Rvb2woKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnRvb2xNb2RlID0gJ2NvbXBhc3MnO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2NvbXBhc3MnKTtcblxuICAgIGNvbnN0IHNpdGUgPSB0aGlzLmdldEN1cnJlbnRTaXRlKCk7XG4gICAgY29uc3QgZm91bmQgPSB0aGlzLmdldEZvdW5kV29yZHMoc2l0ZS5pZCk7XG4gICAgY29uc3QgbmV4dFRhcmdldCA9IHNpdGUudGFyZ2V0V29yZHMuZmluZCgodCkgPT4gIWZvdW5kLmluY2x1ZGVzKHQud29yZCkpO1xuXG4gICAgY29uc3QgdGFyZ2V0VGV4dHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICBpZiAobmV4dFRhcmdldCkge1xuICAgICAgaWYgKG5leHRUYXJnZXQucHJlZml4KSB0YXJnZXRUZXh0cy5hZGQobmV4dFRhcmdldC5wcmVmaXgpO1xuICAgICAgdGFyZ2V0VGV4dHMuYWRkKG5leHRUYXJnZXQucm9vdCk7XG4gICAgICBpZiAobmV4dFRhcmdldC5zdWZmaXgpIHRhcmdldFRleHRzLmFkZChuZXh0VGFyZ2V0LnN1ZmZpeCk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBzaGFyZCBvZiB0aGlzLnNoYXJkcykge1xuICAgICAgaWYgKCFzaGFyZC5lbmNydXN0ZWQpIHtcbiAgICAgICAgc2hhcmQubWVhbmluZ1JldmVhbGVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHNoYXJkLmNvbXBhc3NIaWdobGlnaHRlZCA9IHRhcmdldFRleHRzLmhhcyhzaGFyZC5jb25maWcudGV4dCk7XG4gICAgICB0aGlzLnJlZnJlc2hTaGFyZFZpc3VhbChzaGFyZCk7XG4gICAgfVxuXG4gICAgLy8gR29sZGVuIHJhZGFyIHJpbmcgZXhwYW5kaW5nIGZyb20gYW52aWxcbiAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuY2lyY2xlKHRoaXMuYW52aWxYLCB0aGlzLmFudmlsWSwgMTgsIDB4ZjJjYjZjLCAwKS5zZXREZXB0aCgyMCk7XG4gICAgcmluZy5zZXRTdHJva2VTdHlsZSgzLCAweGZmZGY4MiwgMC45KTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogcmluZyxcbiAgICAgIHNjYWxlOiA5LjUsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA2NTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiByaW5nLmRlc3Ryb3koKSxcbiAgICB9KTtcblxuICAgIGlmIChuZXh0VGFyZ2V0KSB7XG4gICAgICBjb25zdCBoaW50UGFydHMgPSBbXG4gICAgICAgIG5leHRUYXJnZXQucHJlZml4ID8gJ1ByZWZpeCcgOiBudWxsLFxuICAgICAgICAnUm9vdCcsXG4gICAgICAgIG5leHRUYXJnZXQuc3VmZml4ID8gJ1N1ZmZpeCcgOiBudWxsLFxuICAgICAgXVxuICAgICAgICAuZmlsdGVyKEJvb2xlYW4pXG4gICAgICAgIC5qb2luKCcgKyAnKTtcbiAgICAgIGdhbWVCdXMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAgbWVzc2FnZTogYFJvb3QgQ29tcGFzczogSGlnaGxpZ2h0ZWQgc2hhcmRzIGZvcm0gYSB3b3JkICgke2hpbnRQYXJ0c30pIFx1MjAxNCBcIiR7bmV4dFRhcmdldC5kZWZpbml0aW9ufVwiYCxcbiAgICAgICAgdG9uZTogJ2luZm8nLFxuICAgICAgICBkdXJhdGlvbk1zOiA0MjAwLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGdhbWVCdXMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAgbWVzc2FnZTogJ1Jvb3QgQ29tcGFzczogQWxsIG1lYW5pbmdzIHJldmVhbGVkIScsXG4gICAgICAgIHRvbmU6ICdpbmZvJyxcbiAgICAgICAgZHVyYXRpb25NczogMjIwMCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEF1dG9tYXRpY2FsbHkgcmV0dXJuIHRvIHNsb3QgbW9kZSBhZnRlciByZXZlYWxpbmcgc28gcGxheWVyIGNhbiBzbG90IHJpZ2h0IGF3YXlcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMjAwLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy50b29sTW9kZSA9PT0gJ2NvbXBhc3MnKSB7XG4gICAgICAgIHRoaXMudG9vbE1vZGUgPSAnc2xvdCc7XG4gICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICB9XG4gICAgfSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhckFudmlsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNGb3JnaW5nQW5pbSkgcmV0dXJuO1xuICAgIGxldCBtb3ZlZCA9IGZhbHNlO1xuICAgIChbJ3ByZWZpeCcsICdyb290JywgJ3N1ZmZpeCddIGFzIE1vcnBoZW1lS2luZFtdKS5mb3JFYWNoKChraW5kKSA9PiB7XG4gICAgICBjb25zdCBzaGFyZCA9IHRoaXMuc2xvdHRlZFtraW5kXTtcbiAgICAgIGlmIChzaGFyZCkge1xuICAgICAgICB0aGlzLnJldHVyblNoYXJkVG9UcmF5KHNoYXJkLCB0cnVlKTtcbiAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH0pO1xuICAgIGlmIChtb3ZlZCkge1xuICAgICAgYXVkaW8ucGxheVNmeCgndW5zbG90Jyk7XG4gICAgICB0aGlzLnVwZGF0ZVByZXZpZXdUZXh0KCk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBmb3JnZUN1cnJlbnRBbnZpbCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzRm9yZ2luZ0FuaW0pIHJldHVybjtcbiAgICBjb25zdCBwID0gdGhpcy5zbG90dGVkLnByZWZpeD8uY29uZmlnLnRleHQgPz8gbnVsbDtcbiAgICBjb25zdCByID0gdGhpcy5zbG90dGVkLnJvb3Q/LmNvbmZpZy50ZXh0ID8/IG51bGw7XG4gICAgY29uc3QgcyA9IHRoaXMuc2xvdHRlZC5zdWZmaXg/LmNvbmZpZy50ZXh0ID8/IG51bGw7XG5cbiAgICBpZiAoIXIgfHwgKCFwICYmICFzKSkge1xuICAgICAgZ2FtZUJ1cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAgICBtZXNzYWdlOiAnU2xvdCB0aGUgUm9vdCBwbHVzIGF0IGxlYXN0IG9uZSBQcmVmaXggb3IgU3VmZml4IHRvIGZvcmdlIScsXG4gICAgICAgIHRvbmU6ICdpbmZvJyxcbiAgICAgICAgZHVyYXRpb25NczogMjIwMCxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHNpdGUgPSB0aGlzLmdldEN1cnJlbnRTaXRlKCk7XG4gICAgY29uc3QgbWF0Y2hlZFRhcmdldCA9IHNpdGUudGFyZ2V0V29yZHMuZmluZChcbiAgICAgICh0KSA9PiB0LnByZWZpeCA9PT0gcCAmJiB0LnJvb3QgPT09IHIgJiYgdC5zdWZmaXggPT09IHMsXG4gICAgKTtcblxuICAgIGlmIChtYXRjaGVkVGFyZ2V0KSB7XG4gICAgICBjb25zdCBmb3VuZCA9IHRoaXMuZ2V0Rm91bmRXb3JkcyhzaXRlLmlkKTtcbiAgICAgIGlmIChmb3VuZC5pbmNsdWRlcyhtYXRjaGVkVGFyZ2V0LndvcmQpKSB7XG4gICAgICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAgICBtZXNzYWdlOiBgXCIke21hdGNoZWRUYXJnZXQud29yZH1cIiBpcyBhbHJlYWR5IGxpdCBpbiB0aGlzIGNvbnN0ZWxsYXRpb24hIFRyeSBhbm90aGVyIGNvbWJpbmF0aW9uLmAsXG4gICAgICAgICAgdG9uZTogJ2luZm8nLFxuICAgICAgICAgIGR1cmF0aW9uTXM6IDI0MDAsXG4gICAgICAgIH0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIFZhbGlkIHRhcmdldCB3b3JkIGZvcmdlZCFcbiAgICAgIGZvdW5kLnB1c2gobWF0Y2hlZFRhcmdldC53b3JkKTtcbiAgICAgIHRoaXMuZm91bmRXb3Jkc0J5U2l0ZVtzaXRlLmlkXSA9IGZvdW5kO1xuICAgICAgdGhpcy5zY29yZSArPSAxNTA7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgIHRoaXMuc3RhYmlsaXR5ID0gTWF0aC5taW4oMywgdGhpcy5zdGFiaWxpdHkgKyAxKTtcblxuICAgICAgY29uc3Qgc3RhcklkeCA9IHNpdGUudGFyZ2V0V29yZHMuaW5kZXhPZihtYXRjaGVkVGFyZ2V0KTtcbiAgICAgIHRoaXMucGxheVZhbGlkRm9yZ2VDZWxlYnJhdGlvbihtYXRjaGVkVGFyZ2V0LndvcmQsIG1hdGNoZWRUYXJnZXQuYnJlYWtkb3duLCBzdGFySWR4KTtcbiAgICAgIHRoaXMuY2xlYXJBbnZpbFNpbGVudCgpO1xuXG4gICAgICBpZiAoZm91bmQubGVuZ3RoID49IHNpdGUudGFyZ2V0V29yZHMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMuY29tcGxldGVkU2l0ZXMuYWRkKHNpdGUuaWQpO1xuICAgICAgICB0aGlzLmlzRm9yZ2luZ0FuaW0gPSB0cnVlO1xuICAgICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoOTUwLCAoKSA9PiB7XG4gICAgICAgICAgYXVkaW8ucGxheVNmeCgnY29uc3RlbGxhdGlvbicsIDApO1xuICAgICAgICAgIHRoaXMuc3Bhd25Hb2xkZW5CdXJzdCh0aGlzLnJvb3RTdGFyWCwgdGhpcy5yb290U3RhclksIDM0KTtcbiAgICAgICAgICBnYW1lQnVzLmVtaXQoJ3RvYXN0OnNob3cnLCB7XG4gICAgICAgICAgICBtZXNzYWdlOiBgJHtzaXRlLnJvb3QudG9VcHBlckNhc2UoKX0gQ29uc3RlbGxhdGlvbiBDb21wbGV0ZSEgRGVjb2RpbmcgRXhwZWRpdGlvbiBIZWFkbGluZVx1MjAyNmAsXG4gICAgICAgICAgICB0b25lOiAnc3VjY2VzcycsXG4gICAgICAgICAgICBkdXJhdGlvbk1zOiAyMjAwLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDE4NTAsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmlzRm9yZ2luZ0FuaW0gPSBmYWxzZTtcbiAgICAgICAgICBpZiAoIXRoaXMuZGVjb2RlZEhlYWRsaW5lcy5oYXMoc2l0ZS5pZCkpIHtcbiAgICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ2hlYWRsaW5lJztcbiAgICAgICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICAgICAgICBnYW1lQnVzLmVtaXQoJ2hlYWRsaW5lOm9wZW4nLCBzaXRlKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0U2l0ZU9yVmljdG9yeSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGJvbnVzIHZhbGlkIHdvcmRzXG4gICAgY29uc3QgbWF0Y2hlZEJvbnVzID0gc2l0ZS5ib251c1dvcmRzLmZpbmQoXG4gICAgICAoYikgPT4gYi5wcmVmaXggPT09IHAgJiYgYi5yb290ID09PSByICYmIGIuc3VmZml4ID09PSBzLFxuICAgICk7XG4gICAgaWYgKG1hdGNoZWRCb251cykge1xuICAgICAgYXVkaW8ucGxheVNmeCgnYmxvb20nKTtcbiAgICAgIHRoaXMuc3Bhd25Hb2xkZW5CdXJzdCh0aGlzLmFudmlsWCwgdGhpcy5hbnZpbFkgLSAxMiwgMTYpO1xuICAgICAgaWYgKCF0aGlzLmJvbnVzRm91bmRJblNpdGUuaGFzKG1hdGNoZWRCb251cy53b3JkKSkge1xuICAgICAgICB0aGlzLmJvbnVzRm91bmRJblNpdGUuYWRkKG1hdGNoZWRCb251cy53b3JkKTtcbiAgICAgICAgdGhpcy5zY29yZSArPSA3NTtcbiAgICAgICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAgICBtZXNzYWdlOiBgQm9udXMgRGlzY292ZXJ5OiBcIiR7bWF0Y2hlZEJvbnVzLndvcmR9XCIgKCs3NSBwdHMpIFx1MjAxNCAke21hdGNoZWRCb251cy5kZWZpbml0aW9ufWAsXG4gICAgICAgICAgdG9uZTogJ3N1Y2Nlc3MnLFxuICAgICAgICAgIGR1cmF0aW9uTXM6IDM2MDAsXG4gICAgICAgIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAgICAgIG1lc3NhZ2U6IGBcIiR7bWF0Y2hlZEJvbnVzLndvcmR9XCIgaXMgYSB2YWxpZCBib251cyB3b3JkISBLZWVwIGh1bnRpbmcgdGhlIDMgY29uc3RlbGxhdGlvbiBzdGFycy5gLFxuICAgICAgICAgIHRvbmU6ICdpbmZvJyxcbiAgICAgICAgICBkdXJhdGlvbk1zOiAyNjAwLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2xlYXJBbnZpbFNpbGVudCgpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBVbnN0YWJsZSBSb290IE1peHVwIC0+IEJvZ3VzIHdvcmQhXG4gICAgdGhpcy5oYW5kbGVVbnN0YWJsZU1peHVwKHAsIHIsIHMpO1xuICB9XG5cbiAgcHVibGljIHJlc29sdmVIZWFkbGluZVJlc3VsdChjb3JyZWN0OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc2l0ZSA9IHRoaXMuZ2V0Q3VycmVudFNpdGUoKTtcbiAgICBpZiAoY29ycmVjdCkge1xuICAgICAgYXVkaW8ucGxheVNmeCgnaGVhZGxpbmVfb2snLCAwKTtcbiAgICAgIGlmICghdGhpcy5kZWNvZGVkSGVhZGxpbmVzLmhhcyhzaXRlLmlkKSkge1xuICAgICAgICB0aGlzLmRlY29kZWRIZWFkbGluZXMuYWRkKHNpdGUuaWQpO1xuICAgICAgICB0aGlzLnNjb3JlICs9IDI1MDtcbiAgICAgICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ21peHVwJywgMCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgZmluaXNoSGVhZGxpbmVNb2RhbCgpOiB2b2lkIHtcbiAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgIHRoaXMuYWR2YW5jZVRvTmV4dFNpdGVPclZpY3RvcnkoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVRvTmV4dFNpdGVPclZpY3RvcnkoKTogdm9pZCB7XG4gICAgY29uc3QgbmV4dEluY29tcGxldGUgPSBESUdfU0lURVMuZmluZEluZGV4KFxuICAgICAgKHMpID0+ICF0aGlzLmNvbXBsZXRlZFNpdGVzLmhhcyhzLmlkKSB8fCAhdGhpcy5kZWNvZGVkSGVhZGxpbmVzLmhhcyhzLmlkKSxcbiAgICApO1xuICAgIGlmIChuZXh0SW5jb21wbGV0ZSA9PT0gLTEpIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIGdhbWVCdXMuZW1pdCgnZW5kOnNob3cnLCB7XG4gICAgICAgIHZpY3Rvcnk6IHRydWUsXG4gICAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgICBjb25zdGVsbGF0aW9uczogdGhpcy5jb21wbGV0ZWRTaXRlcy5zaXplLFxuICAgICAgICBoZWFkbGluZXM6IHRoaXMuZGVjb2RlZEhlYWRsaW5lcy5zaXplLFxuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2l0ZUluZGV4ID0gbmV4dEluY29tcGxldGU7XG4gICAgdGhpcy5zdGFiaWxpdHkgPSAzO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubG9hZERpZ1NpdGUodGhpcy5zaXRlSW5kZXgsIGZhbHNlKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIGNvbnN0IHNpdGUgPSB0aGlzLmdldEN1cnJlbnRTaXRlKCk7XG4gICAgZ2FtZUJ1cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAgbWVzc2FnZTogYEFycml2ZWQgYXQgJHtzaXRlLnNpdGVOYW1lfSBcdTIwMTQgUm9vdCBcIiR7c2l0ZS5yb290LnRvVXBwZXJDYXNlKCl9XCIgKCR7c2l0ZS5tZWFuaW5nfSlgLFxuICAgICAgdG9uZTogJ2luZm8nLFxuICAgICAgZHVyYXRpb25NczogMzAwMCxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0gRElHIFNJVEUgQlVJTERJTkcgLS0tLS0tLS0tLVxuXG4gIHByaXZhdGUgbG9hZERpZ1NpdGUoaW5kZXg6IG51bWJlciwgcmVzZXRQcm9ncmVzc0ZvclNpdGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNpdGVJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IHNpdGUgPSB0aGlzLmdldEN1cnJlbnRTaXRlKCk7XG4gICAgdGhpcy5ib251c0ZvdW5kSW5TaXRlLmNsZWFyKCk7XG4gICAgaWYgKHJlc2V0UHJvZ3Jlc3NGb3JTaXRlKSB7XG4gICAgICB0aGlzLmZvdW5kV29yZHNCeVNpdGVbc2l0ZS5pZF0gPSBbXTtcbiAgICB9XG5cbiAgICAvLyBEZXN0cm95IG9sZCBzdGFyIG5vZGVzXG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuc3Rhck5vZGVzKSB7XG4gICAgICBub2RlLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuc3Rhck5vZGVzID0gW107XG5cbiAgICAvLyBEZXN0cm95IG9sZCBzaGFyZHNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zaGFyZHMpIHtcbiAgICAgIHMuY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5zaGFyZHMgPSBbXTtcbiAgICB0aGlzLnNsb3R0ZWQgPSB7IHByZWZpeDogbnVsbCwgcm9vdDogbnVsbCwgc3VmZml4OiBudWxsIH07XG5cbiAgICAvLyBVcGRhdGUgY2VudHJhbCByb290IHN0YXJcbiAgICB0aGlzLnJvb3RTdGFyVGl0bGUuc2V0VGV4dChzaXRlLnJvb3QudG9VcHBlckNhc2UoKSk7XG4gICAgdGhpcy5yb290U3Rhck1lYW5pbmcuc2V0VGV4dChgXCIke3NpdGUubWVhbmluZ31cImApO1xuICAgIHRoaXMucm9vdFN0YXJHbG93LnNldFRpbnQoc2l0ZS5hY2NlbnRDb2xvcik7XG5cbiAgICAvLyBCdWlsZCAzIGNvbnN0ZWxsYXRpb24gd29yZCBub2Rlc1xuICAgIHNpdGUudGFyZ2V0V29yZHMuZm9yRWFjaCgodHcsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDYpO1xuICAgICAgY29uc3QgZ2xvdyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzb2Z0X2dsb3cnKS5zZXRTY2FsZSgxLjgpLnNldFRpbnQoMHhmNmQ1N2EpO1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBsYWJlbEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IGxhYmVsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDIyLCAnPz8/Jywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZDhjNTllJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtnbG93LCByaW5nLCBsYWJlbEJnLCBsYWJlbFRleHRdKTtcbiAgICAgIHRoaXMuc3Rhck5vZGVzLnB1c2goe1xuICAgICAgICB3b3JkSW5kZXg6IGlkeCxcbiAgICAgICAgY29udGFpbmVyLFxuICAgICAgICByaW5nLFxuICAgICAgICBnbG93LFxuICAgICAgICBsYWJlbEJnLFxuICAgICAgICBsYWJlbFRleHQsXG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEJ1aWxkIHN0b25lIHNoYXJkc1xuICAgIGNvbnN0IHNpdGVDb21wbGV0ZWQgPSB0aGlzLmNvbXBsZXRlZFNpdGVzLmhhcyhzaXRlLmlkKTtcbiAgICBzaXRlLnNoYXJkcy5mb3JFYWNoKChjZmcpID0+IHtcbiAgICAgIGNvbnN0IGVudGl0eSA9IHRoaXMuY3JlYXRlU2hhcmRFbnRpdHkoY2ZnLCBzaXRlQ29tcGxldGVkID8gZmFsc2UgOiBCb29sZWFuKGNmZy5lbmNydXN0ZWQpKTtcbiAgICAgIHRoaXMuc2hhcmRzLnB1c2goZW50aXR5KTtcbiAgICB9KTtcblxuICAgIHRoaXMubGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgIHRoaXMucmVkcmF3Q29uc3RlbGxhdGlvbigpO1xuICAgIHRoaXMucmVkcmF3U3RhYmlsaXR5Q3J5c3RhbHMoKTtcbiAgICB0aGlzLnVwZGF0ZVByZXZpZXdUZXh0KCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNoYXJkRW50aXR5KGNvbmZpZzogTW9ycGhlbWVTaGFyZENvbmZpZywgZW5jcnVzdGVkOiBib29sZWFuKTogU2hhcmRFbnRpdHkge1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMik7XG4gICAgY29uc3QgaGFsb0dyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBjb25zdCB0YWJsZXRJbWcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc3RvbmVfdGFibGV0Jyk7XG4gICAgY29uc3Qga2luZEJhZGdlQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGtpbmRDaGFyID0gY29uZmlnLmtpbmQgPT09ICdwcmVmaXgnID8gJ1AnIDogY29uZmlnLmtpbmQgPT09ICdyb290JyA/ICdSJyA6ICdTJztcbiAgICBjb25zdCBraW5kQmFkZ2VUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIGtpbmRDaGFyLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmNmRlJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBsYWJlbFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTQsIGNvbmZpZy50ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMjMxNjBhJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBtZWFuaW5nVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAxNiwgY29uZmlnLm1lYW5pbmcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTBweCcsXG4gICAgICAgIGNvbG9yOiAnIzVhM2QxZScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBjb25zdCBjcnVzdEltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdG9uZV9jcnVzdCcpLnNldFZpc2libGUoZW5jcnVzdGVkKTtcblxuICAgIGNvbnRhaW5lci5hZGQoW1xuICAgICAgaGFsb0dyYXBoaWNzLFxuICAgICAgdGFibGV0SW1nLFxuICAgICAga2luZEJhZGdlQmcsXG4gICAgICBraW5kQmFkZ2VUZXh0LFxuICAgICAgbGFiZWxUZXh0LFxuICAgICAgbWVhbmluZ1RleHQsXG4gICAgICBjcnVzdEltZyxcbiAgICBdKTtcblxuICAgIGNvbnN0IGVudGl0eTogU2hhcmRFbnRpdHkgPSB7XG4gICAgICBjb25maWcsXG4gICAgICBjb250YWluZXIsXG4gICAgICB0YWJsZXRJbWcsXG4gICAgICBjcnVzdEltZyxcbiAgICAgIGhhbG9HcmFwaGljcyxcbiAgICAgIGtpbmRCYWRnZUJnLFxuICAgICAga2luZEJhZGdlVGV4dCxcbiAgICAgIGxhYmVsVGV4dCxcbiAgICAgIG1lYW5pbmdUZXh0LFxuICAgICAgZW5jcnVzdGVkLFxuICAgICAgbWVhbmluZ1JldmVhbGVkOiBjb25maWcua2luZCA9PT0gJ3Jvb3QnLFxuICAgICAgY29tcGFzc0hpZ2hsaWdodGVkOiBmYWxzZSxcbiAgICAgIHNsb3R0ZWRJbjogbnVsbCxcbiAgICAgIGhvbWVYOiAwLFxuICAgICAgaG9tZVk6IDAsXG4gICAgICBpc0RyYWdnaW5nOiBmYWxzZSxcbiAgICAgIGRyYWdTdGFydFg6IDAsXG4gICAgICBkcmFnU3RhcnRZOiAwLFxuICAgIH07XG5cbiAgICBjb250YWluZXIuc2V0U2l6ZSh0aGlzLnRpbGVXLCB0aGlzLnRpbGVIKTtcbiAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlLCBkcmFnZ2FibGU6IHRydWUgfSk7XG5cbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgZW50aXR5LmlzRHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgc2NhbGU6IDEuMDUsXG4gICAgICAgIGR1cmF0aW9uOiA5MCxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgIGlmIChlbnRpdHkuaXNEcmFnZ2luZykgcmV0dXJuO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY29udGFpbmVyLFxuICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgZHVyYXRpb246IDkwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLm9uKCdkcmFnc3RhcnQnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNGb3JnaW5nQW5pbSkgcmV0dXJuO1xuICAgICAgZW50aXR5LmRyYWdTdGFydFggPSBwb2ludGVyLng7XG4gICAgICBlbnRpdHkuZHJhZ1N0YXJ0WSA9IHBvaW50ZXIueTtcbiAgICAgIGVudGl0eS5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICBjb250YWluZXIub24oJ2RyYWcnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIsIGRyYWdYOiBudW1iZXIsIGRyYWdZOiBudW1iZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNGb3JnaW5nQW5pbSB8fCBlbnRpdHkuZW5jcnVzdGVkIHx8IHRoaXMudG9vbE1vZGUgPT09ICdjaGlzZWwnKSByZXR1cm47XG4gICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihlbnRpdHkuZHJhZ1N0YXJ0WCwgZW50aXR5LmRyYWdTdGFydFksIHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmIChkaXN0ID4gMTApIHtcbiAgICAgICAgZW50aXR5LmlzRHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgICBjb250YWluZXIuc2V0RGVwdGgoMjQpO1xuICAgICAgICBjb250YWluZXIuc2V0UG9zaXRpb24oZHJhZ1gsIGRyYWdZKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbignZHJhZ2VuZCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc0ZvcmdpbmdBbmltKSByZXR1cm47XG4gICAgICBpZiAoZW50aXR5LmlzRHJhZ2dpbmcpIHtcbiAgICAgICAgZW50aXR5LmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgICAgY29udGFpbmVyLnNldERlcHRoKDEyKTtcbiAgICAgICAgY29uc3QgZGlzdFRvQW52aWwgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLmFudmlsWCwgdGhpcy5hbnZpbFkpO1xuICAgICAgICBpZiAoZGlzdFRvQW52aWwgPCBNYXRoLm1heCh0aGlzLnRpbGVXICogMS45LCAxNzUpKSB7XG4gICAgICAgICAgdGhpcy5zbG90U2hhcmQoZW50aXR5KTtcbiAgICAgICAgfSBlbHNlIGlmIChlbnRpdHkuc2xvdHRlZEluKSB7XG4gICAgICAgICAgdGhpcy5yZXR1cm5TaGFyZFRvVHJheShlbnRpdHksIHRydWUpO1xuICAgICAgICAgIGF1ZGlvLnBsYXlTZngoJ3Vuc2xvdCcpO1xuICAgICAgICAgIHRoaXMudXBkYXRlUHJldmlld1RleHQoKTtcbiAgICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMucmV0dXJuU2hhcmRUb1RyYXkoZW50aXR5LCB0cnVlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICAvLyBUcmVhdCBhcyB0YXAvY2xpY2tcbiAgICAgIHRoaXMuaGFuZGxlU2hhcmRDbGljayhlbnRpdHkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWZyZXNoU2hhcmRWaXN1YWwoZW50aXR5KTtcbiAgICByZXR1cm4gZW50aXR5O1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTaGFyZENsaWNrKGVudGl0eTogU2hhcmRFbnRpdHkpOiB2b2lkIHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgaWYgKGVudGl0eS5lbmNydXN0ZWQpIHtcbiAgICAgIGlmICh0aGlzLnRvb2xNb2RlID09PSAnY2hpc2VsJykge1xuICAgICAgICB0aGlzLmNoaXBFbmNydXN0ZWRTaGFyZChlbnRpdHkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gR2VudGxlIGZlZWRiYWNrICsgcHVsc2UgdGhlIEV0Y2ggQ2hpc2VsIGJ1dHRvbiBzbyB0aGUgdG9vbCBmZWVscyBwdXJwb3NlZnVsXG4gICAgICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogZW50aXR5LmNvbnRhaW5lcixcbiAgICAgICAgICB4OiBlbnRpdHkuY29udGFpbmVyLnggKyA1LFxuICAgICAgICAgIGR1cmF0aW9uOiA0NSxcbiAgICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICAgIHJlcGVhdDogMixcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgICBlbnRpdHkuY29udGFpbmVyLnggPSBlbnRpdHkuaG9tZVg7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSk7XG4gICAgICAgIGdhbWVCdXMuZW1pdCgndG9vbDpwdWxzZScsICdjaGlzZWwnKTtcbiAgICAgICAgZ2FtZUJ1cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAgICAgIG1lc3NhZ2U6ICdUYWJsZXQgaXMgZW5jcnVzdGVkIGluIHNhbmRzdG9uZSEgU2VsZWN0IEV0Y2ggQ2hpc2VsICgyKSB0byBjaGlwIGl0IGNsZWFuLicsXG4gICAgICAgICAgdG9uZTogJ2luZm8nLFxuICAgICAgICAgIGR1cmF0aW9uTXM6IDI2MDAsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRvb2xNb2RlID09PSAnY2hpc2VsJykge1xuICAgICAgLy8gQWxyZWFkeSBjbGVhbiBcdTIwMTQgc21vb3RobHkgc3dpdGNoIGJhY2sgdG8gc2xvdCBhbmQgc2xvdCBpdCFcbiAgICAgIHRoaXMudG9vbE1vZGUgPSAnc2xvdCc7XG4gICAgfVxuXG4gICAgaWYgKGVudGl0eS5zbG90dGVkSW4pIHtcbiAgICAgIHRoaXMucmV0dXJuU2hhcmRUb1RyYXkoZW50aXR5LCB0cnVlKTtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ3Vuc2xvdCcpO1xuICAgICAgdGhpcy51cGRhdGVQcmV2aWV3VGV4dCgpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zbG90U2hhcmQoZW50aXR5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoaXBFbmNydXN0ZWRTaGFyZChlbnRpdHk6IFNoYXJkRW50aXR5KTogdm9pZCB7XG4gICAgZW50aXR5LmVuY3J1c3RlZCA9IGZhbHNlO1xuICAgIGF1ZGlvLnBsYXlTZngoJ2NoaXNlbCcpO1xuICAgIHRoaXMuc2NvcmUgKz0gMjU7XG4gICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG5cbiAgICAvLyBCdXJzdCBzYW5kc3RvbmUgY2hpcHNcbiAgICBjb25zdCBlbWl0dGVyID0gdGhpcy5hZGRcbiAgICAgIC5wYXJ0aWNsZXMoZW50aXR5LmNvbnRhaW5lci54LCBlbnRpdHkuY29udGFpbmVyLnksICdzdG9uZV9jaGlwJywge1xuICAgICAgICBzcGVlZDogeyBtaW46IDcwLCBtYXg6IDE5MCB9LFxuICAgICAgICBhbmdsZTogeyBtaW46IDAsIG1heDogMzYwIH0sXG4gICAgICAgIHNjYWxlOiB7IHN0YXJ0OiAxLjAsIGVuZDogMC4yIH0sXG4gICAgICAgIGFscGhhOiB7IHN0YXJ0OiAxLCBlbmQ6IDAgfSxcbiAgICAgICAgbGlmZXNwYW46IDQyMCxcbiAgICAgICAgZ3Jhdml0eVk6IDI2MCxcbiAgICAgICAgcXVhbnRpdHk6IDE0LFxuICAgICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgICB9KVxuICAgICAgLnNldERlcHRoKDI2KTtcbiAgICBlbWl0dGVyLmV4cGxvZGUoMTQpO1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg1MDAsICgpID0+IGVtaXR0ZXIuZGVzdHJveSgpKTtcblxuICAgIC8vIEJyaWVmIGZsYXNoIG9uIHRhYmxldFxuICAgIGVudGl0eS50YWJsZXRJbWcuc2V0VGludCgweGZmZjFjNCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoOTAsICgpID0+IHtcbiAgICAgIGlmIChlbnRpdHkudGFibGV0SW1nLmFjdGl2ZSkge1xuICAgICAgICBlbnRpdHkudGFibGV0SW1nLmNsZWFyVGludCgpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5yZWZyZXNoU2hhcmRWaXN1YWwoZW50aXR5KTtcbiAgICBnYW1lQnVzLmVtaXQoJ3RvYXN0OnNob3cnLCB7XG4gICAgICBtZXNzYWdlOiBgVW5jb3ZlcmVkIFwiJHtlbnRpdHkuY29uZmlnLnRleHR9XCIgKCsyNSBwdHMpIWAsXG4gICAgICB0b25lOiAnc3VjY2VzcycsXG4gICAgICBkdXJhdGlvbk1zOiAxNzAwLFxuICAgIH0pO1xuXG4gICAgLy8gSWYgbm8gbW9yZSBlbmNydXN0ZWQgc2hhcmRzIHJlbWFpbiwgcmV0dXJuIHNtb290aGx5IHRvIFNsb3QgbW9kZVxuICAgIGNvbnN0IGFueUxlZnQgPSB0aGlzLnNoYXJkcy5zb21lKChzKSA9PiBzLmVuY3J1c3RlZCk7XG4gICAgaWYgKCFhbnlMZWZ0KSB7XG4gICAgICB0aGlzLnRvb2xNb2RlID0gJ3Nsb3QnO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzbG90U2hhcmQoZW50aXR5OiBTaGFyZEVudGl0eSk6IHZvaWQge1xuICAgIGNvbnN0IGtpbmQgPSBlbnRpdHkuY29uZmlnLmtpbmQ7XG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLnNsb3R0ZWRba2luZF07XG4gICAgaWYgKGV4aXN0aW5nICYmIGV4aXN0aW5nICE9PSBlbnRpdHkpIHtcbiAgICAgIHRoaXMucmV0dXJuU2hhcmRUb1RyYXkoZXhpc3RpbmcsIHRydWUpO1xuICAgIH1cblxuICAgIHRoaXMuc2xvdHRlZFtraW5kXSA9IGVudGl0eTtcbiAgICBlbnRpdHkuc2xvdHRlZEluID0ga2luZDtcbiAgICBhdWRpby5wbGF5U2Z4KCdzbG90Jyk7XG5cbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLnNsb3RQb3NpdGlvbnNba2luZF07XG4gICAgZW50aXR5LmNvbnRhaW5lci5zZXREZXB0aCgxNSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGVudGl0eS5jb250YWluZXIsXG4gICAgICB4OiB0YXJnZXQueCxcbiAgICAgIHk6IHRhcmdldC55LFxuICAgICAgc2NhbGU6IDAuOTQsXG4gICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLnVwZGF0ZVByZXZpZXdUZXh0KCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmV0dXJuU2hhcmRUb1RyYXkoZW50aXR5OiBTaGFyZEVudGl0eSwgYW5pbWF0ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmIChlbnRpdHkuc2xvdHRlZEluKSB7XG4gICAgICBpZiAodGhpcy5zbG90dGVkW2VudGl0eS5zbG90dGVkSW5dID09PSBlbnRpdHkpIHtcbiAgICAgICAgdGhpcy5zbG90dGVkW2VudGl0eS5zbG90dGVkSW5dID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGVudGl0eS5zbG90dGVkSW4gPSBudWxsO1xuICAgIH1cbiAgICBlbnRpdHkuY29udGFpbmVyLnNldERlcHRoKDEyKTtcbiAgICBpZiAoYW5pbWF0ZSkge1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogZW50aXR5LmNvbnRhaW5lcixcbiAgICAgICAgeDogZW50aXR5LmhvbWVYLFxuICAgICAgICB5OiBlbnRpdHkuaG9tZVksXG4gICAgICAgIHNjYWxlOiAxLFxuICAgICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBlbnRpdHkuY29udGFpbmVyLnNldFBvc2l0aW9uKGVudGl0eS5ob21lWCwgZW50aXR5LmhvbWVZKS5zZXRTY2FsZSgxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQW52aWxTaWxlbnQoKTogdm9pZCB7XG4gICAgKFsncHJlZml4JywgJ3Jvb3QnLCAnc3VmZml4J10gYXMgTW9ycGhlbWVLaW5kW10pLmZvckVhY2goKGtpbmQpID0+IHtcbiAgICAgIGNvbnN0IHNoYXJkID0gdGhpcy5zbG90dGVkW2tpbmRdO1xuICAgICAgaWYgKHNoYXJkKSB7XG4gICAgICAgIHRoaXMucmV0dXJuU2hhcmRUb1RyYXkoc2hhcmQsIHRydWUpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMudXBkYXRlUHJldmlld1RleHQoKTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0gRk9SR0UgQ0VMRUJSQVRJT04gJiBVTlNUQUJMRSBNSVhVUFMgLS0tLS0tLS0tLVxuXG4gIHByaXZhdGUgcGxheVZhbGlkRm9yZ2VDZWxlYnJhdGlvbih3b3JkOiBzdHJpbmcsIGJyZWFrZG93bjogc3RyaW5nLCBzdGFySW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGF1ZGlvLnBsYXlTZngoJ2Jsb29tJyk7XG4gICAgdGhpcy5zcGF3bkdvbGRlbkJ1cnN0KHRoaXMuYW52aWxYLCB0aGlzLmFudmlsWSAtIDE0LCAyNCk7XG5cbiAgICBjb25zdCBub2RlID0gdGhpcy5zdGFyTm9kZXNbc3RhckluZGV4XTtcbiAgICBpZiAobm9kZSkge1xuICAgICAgLy8gR29sZGVuIHNob290aW5nIHNwYXJrIGZyb20gYW52aWwgdG8gdGhlIGNvbnN0ZWxsYXRpb24gc3RhclxuICAgICAgY29uc3Qgb3JiID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHRoaXMuYW52aWxYLCB0aGlzLmFudmlsWSAtIDEyLCAnc29mdF9nbG93JylcbiAgICAgICAgLnNldERlcHRoKDI1KVxuICAgICAgICAuc2V0U2NhbGUoMS4xKVxuICAgICAgICAuc2V0VGludCgweGZmZTU4Yyk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBvcmIsXG4gICAgICAgIHg6IG5vZGUueCxcbiAgICAgICAgeTogbm9kZS55LFxuICAgICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICBvcmIuZGVzdHJveSgpO1xuICAgICAgICAgIHRoaXMucmVkcmF3Q29uc3RlbGxhdGlvbigpO1xuICAgICAgICAgIHRoaXMuc3Bhd25Hb2xkZW5CdXJzdChub2RlLngsIG5vZGUueSwgMjYpO1xuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVkcmF3Q29uc3RlbGxhdGlvbigpO1xuICAgIH1cblxuICAgIC8vIENsZWFyIGNvbXBhc3MgaGlnaGxpZ2h0IGFmdGVyIGZpbmRpbmcgYSB3b3JkIHNvIHBsYXllciBjYW4gcmUtc2NhbiBmb3IgbmV4dCB3b3JkXG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc2hhcmRzKSB7XG4gICAgICBzLmNvbXBhc3NIaWdobGlnaHRlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5yZWZyZXNoU2hhcmRWaXN1YWwocyk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWRyYXdTdGFiaWxpdHlDcnlzdGFscygpO1xuICAgIGdhbWVCdXMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgIG1lc3NhZ2U6IGBGb3JnZWQgXCIke3dvcmQudG9VcHBlckNhc2UoKX1cIiAoKzE1MCkgXHUyMDIyICR7YnJlYWtkb3dufWAsXG4gICAgICB0b25lOiAnc3VjY2VzcycsXG4gICAgICBkdXJhdGlvbk1zOiAzNjAwLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVVbnN0YWJsZU1peHVwKHA6IHN0cmluZyB8IG51bGwsIHI6IHN0cmluZyB8IG51bGwsIHM6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICBhdWRpby5wbGF5U2Z4KCdtaXh1cCcpO1xuICAgIGNvbnN0IGJvZ3VzID0gc3ludGhlc2l6ZUJvZ3VzV29yZChwLCByLCBzKTtcbiAgICB0aGlzLnN0YWJpbGl0eSA9IE1hdGgubWF4KDAsIHRoaXMuc3RhYmlsaXR5IC0gMSk7XG5cbiAgICAvLyBTaGFrZSBhbnZpbFxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmFudmlsQ29udGFpbmVyLFxuICAgICAgeDogdGhpcy5hbnZpbFggKyA5LFxuICAgICAgZHVyYXRpb246IDQ1LFxuICAgICAgeW95bzogdHJ1ZSxcbiAgICAgIHJlcGVhdDogNCxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hbnZpbENvbnRhaW5lci54ID0gdGhpcy5hbnZpbFg7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gUmVkLWFtYmVyIHNwYXJrc1xuICAgIGNvbnN0IGVtaXR0ZXIgPSB0aGlzLmFkZFxuICAgICAgLnBhcnRpY2xlcyh0aGlzLmFudmlsWCwgdGhpcy5hbnZpbFkgLSAxMiwgJ3NvZnRfZ2xvdycsIHtcbiAgICAgICAgc3BlZWQ6IHsgbWluOiA2MCwgbWF4OiAxNzAgfSxcbiAgICAgICAgYW5nbGU6IHsgbWluOiAxOTAsIG1heDogMzUwIH0sXG4gICAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjcsIGVuZDogMCB9LFxuICAgICAgICB0aW50OiBbMHhmZjZiNTIsIDB4ZmZhYTQ0LCAweGQ0M2IyY10sXG4gICAgICAgIGxpZmVzcGFuOiA0ODAsXG4gICAgICAgIHF1YW50aXR5OiAxOCxcbiAgICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgICAgfSlcbiAgICAgIC5zZXREZXB0aCgyNik7XG4gICAgZW1pdHRlci5leHBsb2RlKDE4KTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNTUwLCAoKSA9PiBlbWl0dGVyLmRlc3Ryb3koKSk7XG5cbiAgICAvLyBGbG9hdGluZyBjcmFja2VkIGJvZ3VzIHdvcmRcbiAgICBjb25zdCBib2d1c1R4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh0aGlzLmFudmlsWCwgdGhpcy5hbnZpbFkgLSA0NiwgYFx1MjZBMSAke2JvZ3VzfT8gXHUyNkExYCwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmOTY4MicsXG4gICAgICAgIHN0cm9rZTogJyMyYzBjMDgnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMjgpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBib2d1c1R4dCxcbiAgICAgIHk6IHRoaXMuYW52aWxZIC0gODgsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxMDUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gYm9ndXNUeHQuZGVzdHJveSgpLFxuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMuc3RhYmlsaXR5IDw9IDApIHtcbiAgICAgIC8vIENvbGxhcHNlIG5ld2VzdCBsaW5rICYgbG9zZSAxIEV4cGVkaXRpb24gSW50ZWdyaXR5XG4gICAgICBjb25zdCBzaXRlID0gdGhpcy5nZXRDdXJyZW50U2l0ZSgpO1xuICAgICAgY29uc3QgZm91bmQgPSB0aGlzLmdldEZvdW5kV29yZHMoc2l0ZS5pZCk7XG4gICAgICBsZXQgY29sbGFwc2VkTXNnID0gJyc7XG4gICAgICBpZiAoZm91bmQubGVuZ3RoID4gMCAmJiAhdGhpcy5jb21wbGV0ZWRTaXRlcy5oYXMoc2l0ZS5pZCkpIHtcbiAgICAgICAgY29uc3QgbG9zdFdvcmQgPSBmb3VuZC5wb3AoKTtcbiAgICAgICAgdGhpcy5mb3VuZFdvcmRzQnlTaXRlW3NpdGUuaWRdID0gZm91bmQ7XG4gICAgICAgIGNvbGxhcHNlZE1zZyA9IGAgQ29uc3RlbGxhdGlvbiBsaW5rIFwiJHtsb3N0V29yZH1cIiBjb2xsYXBzZWQhYDtcbiAgICAgICAgdGhpcy5yZWRyYXdDb25zdGVsbGF0aW9uKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgdGhpcy5zdGFiaWxpdHkgPSAzO1xuICAgICAgdGhpcy5jbGVhckFudmlsU2lsZW50KCk7XG4gICAgICB0aGlzLnJlZHJhd1N0YWJpbGl0eUNyeXN0YWxzKCk7XG5cbiAgICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICBnYW1lQnVzLmVtaXQoJ2VuZDpzaG93Jywge1xuICAgICAgICAgIHZpY3Rvcnk6IGZhbHNlLFxuICAgICAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgICAgIGNvbnN0ZWxsYXRpb25zOiB0aGlzLmNvbXBsZXRlZFNpdGVzLnNpemUsXG4gICAgICAgICAgaGVhZGxpbmVzOiB0aGlzLmRlY29kZWRIZWFkbGluZXMuc2l6ZSxcbiAgICAgICAgfSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgZ2FtZUJ1cy5lbWl0KCd0b2FzdDpzaG93Jywge1xuICAgICAgICBtZXNzYWdlOiBgVW5zdGFibGUgTWl4dXAgXCIke2JvZ3VzfVwiISR7Y29sbGFwc2VkTXNnfSBJbnRlZ3JpdHkgbG9zdCBcdTIwMTQgdXNlIFJvb3QgQ29tcGFzcyAoMykgZm9yIGNsdWVzIWAsXG4gICAgICAgIHRvbmU6ICdkYW5nZXInLFxuICAgICAgICBkdXJhdGlvbk1zOiAzODAwLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmVkcmF3U3RhYmlsaXR5Q3J5c3RhbHMoKTtcbiAgICAgIGdhbWVCdXMuZW1pdCgndG9hc3Q6c2hvdycsIHtcbiAgICAgICAgbWVzc2FnZTogYFVuc3RhYmxlIE1peHVwOiBcIiR7Ym9ndXN9XCIgaXMgbm90IGEgcmVhbCB3b3JkISBTdGFiaWxpdHkgJHt0aGlzLnN0YWJpbGl0eX0vMy5gLFxuICAgICAgICB0b25lOiAnZGFuZ2VyJyxcbiAgICAgICAgZHVyYXRpb25NczogMjgwMCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduR29sZGVuQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBlbWl0dGVyID0gdGhpcy5hZGRcbiAgICAgIC5wYXJ0aWNsZXMoeCwgeSwgJ3NvZnRfZ2xvdycsIHtcbiAgICAgICAgc3BlZWQ6IHsgbWluOiA0MCwgbWF4OiAxODAgfSxcbiAgICAgICAgYW5nbGU6IHsgbWluOiAwLCBtYXg6IDM2MCB9LFxuICAgICAgICBzY2FsZTogeyBzdGFydDogMC45LCBlbmQ6IDAgfSxcbiAgICAgICAgdGludDogWzB4ZmZmNWMyLCAweGY2Y2Y2YiwgMHhkY2ExM2JdLFxuICAgICAgICBsaWZlc3BhbjogeyBtaW46IDQ1MCwgbWF4OiA4NTAgfSxcbiAgICAgICAgcXVhbnRpdHk6IGNvdW50LFxuICAgICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgICB9KVxuICAgICAgLnNldERlcHRoKDI2KTtcbiAgICBlbWl0dGVyLmV4cGxvZGUoY291bnQpO1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg5NTAsICgpID0+IGVtaXR0ZXIuZGVzdHJveSgpKTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0gRFJBV0lORyAmIExBWU9VVCAtLS0tLS0tLS0tXG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmUgfHwgIXRoaXMuc2NlbmUuaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnZpZXdXID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgdGhpcy52aWV3SCA9IE1hdGgubWF4KDI0MCwgaGVpZ2h0KTtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy52aWV3SCA8IDQ4MCB8fCB0aGlzLnZpZXdXIDwgODYwO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBjb3ZlclxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh0aGlzLnZpZXdXIC8gMjA0OCwgdGhpcy52aWV3SCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih0aGlzLnZpZXdXIC8gMiwgdGhpcy52aWV3SCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgY29uc3QgdG9wU2FmZSA9IGNvbXBhY3QgPyAzOCA6IDU4O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBjb21wYWN0ID8gNTggOiA2NjtcblxuICAgIC8vIDIuIENvbnN0ZWxsYXRpb24gZG9tZSByZWdpb25cbiAgICBjb25zdCBkb21lVG9wID0gdG9wU2FmZSArIChjb21wYWN0ID8gNiA6IDE4KTtcbiAgICBjb25zdCBkb21lQm90dG9tID0gdGhpcy52aWV3SCAqIChjb21wYWN0ID8gMC4zNCA6IDAuNDEpO1xuICAgIGNvbnN0IGRvbWVIID0gTWF0aC5tYXgoNzAsIGRvbWVCb3R0b20gLSBkb21lVG9wKTtcblxuICAgIHRoaXMucm9vdFN0YXJYID0gdGhpcy52aWV3VyAqIDAuNTtcbiAgICB0aGlzLnJvb3RTdGFyWSA9IGRvbWVCb3R0b20gLSAoY29tcGFjdCA/IDE0IDogZG9tZUggKiAwLjE2KTtcbiAgICB0aGlzLnJvb3RTdGFyQ29udGFpbmVyLnNldFBvc2l0aW9uKHRoaXMucm9vdFN0YXJYLCB0aGlzLnJvb3RTdGFyWSk7XG4gICAgdGhpcy5yb290U3RhclRpdGxlLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTNweCcgOiAnMTlweCcpO1xuICAgIHRoaXMucm9vdFN0YXJNZWFuaW5nLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTBweCcgOiAnMTNweCcpO1xuICAgIHRoaXMucm9vdFN0YXJUaXRsZS5zZXRZKGNvbXBhY3QgPyAtNSA6IC04KTtcbiAgICB0aGlzLnJvb3RTdGFyTWVhbmluZy5zZXRZKGNvbXBhY3QgPyA4IDogMTEpO1xuXG4gICAgY29uc3Qgc2l0ZSA9IHRoaXMuZ2V0Q3VycmVudFNpdGUoKTtcbiAgICB0aGlzLnN0YXJOb2Rlcy5mb3JFYWNoKChub2RlLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHR3ID0gc2l0ZS50YXJnZXRXb3Jkc1tpZHhdO1xuICAgICAgaWYgKCF0dykgcmV0dXJuO1xuICAgICAgbm9kZS54ID0gdGhpcy52aWV3VyAqIHR3LnN0YXJYO1xuICAgICAgLy8gS2VlcCB0b3Agc3RhciBjb21mb3J0YWJseSBiZWxvdyB0b2FzdCBiYW5uZXIgem9uZVxuICAgICAgY29uc3QgbnkgPSBjb21wYWN0ID8gKGlkeCA9PT0gMSA/IDAuMjQgOiAwLjQ4KSA6IChpZHggPT09IDEgPyAwLjMyIDogMC41NCk7XG4gICAgICBub2RlLnkgPSBkb21lVG9wICsgZG9tZUggKiBueTtcbiAgICAgIG5vZGUuY29udGFpbmVyLnNldFBvc2l0aW9uKG5vZGUueCwgbm9kZS55KTtcbiAgICAgIG5vZGUubGFiZWxUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTBweCcgOiAnMTNweCcpO1xuICAgICAgbm9kZS5sYWJlbFRleHQuc2V0WShjb21wYWN0ID8gMTQgOiAyMSk7XG4gICAgfSk7XG5cbiAgICAvLyAzLiBUcmFuc2xhdGlvbiBBbnZpbFxuICAgIHRoaXMuYW52aWxYID0gdGhpcy52aWV3VyAqIDAuNTtcbiAgICB0aGlzLmFudmlsWSA9IHRoaXMudmlld0ggKiAoY29tcGFjdCA/IDAuNDk1IDogMC41NDUpO1xuICAgIHRoaXMuYW52aWxDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5hbnZpbFgsIHRoaXMuYW52aWxZKTtcblxuICAgIGNvbnN0IGFudmlsVGFyZ2V0VyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMudmlld1cgKiAoY29tcGFjdCA/IDAuNDggOiAwLjQ0KSwgMjgwLCA1MjApO1xuICAgIGNvbnN0IGFudmlsU2NhbGVYID0gYW52aWxUYXJnZXRXIC8gMzMyO1xuICAgIGNvbnN0IGFudmlsU2NhbGVZID0gYW52aWxTY2FsZVggKiAoY29tcGFjdCA/IDAuNDAgOiAwLjY2KTtcbiAgICB0aGlzLmFudmlsSW1nLnNldFNjYWxlKGFudmlsU2NhbGVYLCBhbnZpbFNjYWxlWSkuc2V0UG9zaXRpb24oMCwgY29tcGFjdCA/IDEwIDogMjYpO1xuXG4gICAgLy8gVGlsZSBzaXppbmdcbiAgICBjb25zdCB0cmF5QXZhaWxXID0gTWF0aC5taW4odGhpcy52aWV3VyAqIDAuODYsIDg2MCk7XG4gICAgY29uc3QgdHJheVRvcCA9IHRoaXMudmlld0ggKiAoY29tcGFjdCA/IDAuNjEgOiAwLjY3NSk7XG4gICAgY29uc3QgdHJheUJvdHRvbSA9IHRoaXMudmlld0ggLSBib3R0b21TYWZlIC0gKGNvbXBhY3QgPyA0IDogOCk7XG4gICAgY29uc3QgdHJheUF2YWlsSCA9IE1hdGgubWF4KDc2LCB0cmF5Qm90dG9tIC0gdHJheVRvcCk7XG5cbiAgICBjb25zdCBjb2xzID0gNDtcbiAgICBjb25zdCByb3dzID0gTWF0aC5jZWlsKHRoaXMuc2hhcmRzLmxlbmd0aCAvIGNvbHMpO1xuICAgIGNvbnN0IGdhcFggPSBjb21wYWN0ID8gOCA6IDE0O1xuICAgIGNvbnN0IGdhcFkgPSBjb21wYWN0ID8gNSA6IDEwO1xuXG4gICAgdGhpcy50aWxlVyA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGguZmxvb3IoKHRyYXlBdmFpbFcgLSBnYXBYICogKGNvbHMgLSAxKSkgLyBjb2xzKSwgODQsIDE1Mik7XG4gICAgdGhpcy50aWxlSCA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgTWF0aC5mbG9vcigodHJheUF2YWlsSCAtIGdhcFkgKiAocm93cyAtIDEpKSAvIHJvd3MpLFxuICAgICAgY29tcGFjdCA/IDMyIDogNDQsXG4gICAgICBjb21wYWN0ID8gNDggOiA3NixcbiAgICApO1xuXG4gICAgLy8gQW52aWwgc2xvdCBjZW50ZXJzIGFsaWduZWQgb250byB0aGUgdXBwZXIgc3RvbmUgdGFibGV0b3AgcmVjZXNzZXNcbiAgICBjb25zdCBzbG90U3BhY2luZyA9IE1hdGgubWF4KHRoaXMudGlsZVcgKiAwLjk2LCBhbnZpbFRhcmdldFcgKiAwLjMwKTtcbiAgICBjb25zdCBzbG90T2Zmc2V0WSA9IGNvbXBhY3QgPyAtMTQgOiAtMzA7XG4gICAgY29uc3Qgc2xvdFhPZmZzZXRzOiBSZWNvcmQ8TW9ycGhlbWVLaW5kLCBudW1iZXI+ID0ge1xuICAgICAgcHJlZml4OiAtc2xvdFNwYWNpbmcsXG4gICAgICByb290OiAwLFxuICAgICAgc3VmZml4OiBzbG90U3BhY2luZyxcbiAgICB9O1xuXG4gICAgdGhpcy5zbG90Qm94ZXNHcmFwaGljcy5jbGVhcigpO1xuICAgIGNvbnN0IGJveFcgPSB0aGlzLnRpbGVXICogMC45MjtcbiAgICBjb25zdCBib3hIID0gdGhpcy50aWxlSCAqIDAuODg7XG4gICAgKFsncHJlZml4JywgJ3Jvb3QnLCAnc3VmZml4J10gYXMgTW9ycGhlbWVLaW5kW10pLmZvckVhY2goKGtpbmQpID0+IHtcbiAgICAgIGNvbnN0IG94ID0gc2xvdFhPZmZzZXRzW2tpbmRdO1xuICAgICAgdGhpcy5zbG90UG9zaXRpb25zW2tpbmRdID0geyB4OiB0aGlzLmFudmlsWCArIG94LCB5OiB0aGlzLmFudmlsWSArIHNsb3RPZmZzZXRZIH07XG5cbiAgICAgIHRoaXMuc2xvdEJveGVzR3JhcGhpY3MuZmlsbFN0eWxlKDB4MTgxMTBjLCAwLjcyKTtcbiAgICAgIHRoaXMuc2xvdEJveGVzR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KG94IC0gYm94VyAvIDIsIHNsb3RPZmZzZXRZIC0gYm94SCAvIDIsIGJveFcsIGJveEgsIDgpO1xuICAgICAgdGhpcy5zbG90Qm94ZXNHcmFwaGljcy5saW5lU3R5bGUoMiwga2luZCA9PT0gJ3Jvb3QnID8gMHhmNmNmNmIgOiAweGM5OWE0NSwgMC45Mik7XG4gICAgICB0aGlzLnNsb3RCb3hlc0dyYXBoaWNzLnN0cm9rZVJvdW5kZWRSZWN0KG94IC0gYm94VyAvIDIsIHNsb3RPZmZzZXRZIC0gYm94SCAvIDIsIGJveFcsIGJveEgsIDgpO1xuXG4gICAgICB0aGlzLnNsb3RMYWJlbHNba2luZF1cbiAgICAgICAgLnNldFBvc2l0aW9uKG94LCBzbG90T2Zmc2V0WSlcbiAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTBweCcgOiAnMTJweCcpXG4gICAgICAgIC5zZXRDb2xvcihraW5kID09PSAncm9vdCcgPyAnI2Y2ZDU3YScgOiAnI2Q3YmU5MCcpO1xuICAgIH0pO1xuXG4gICAgLy8gUHJldmlldyBwbGF0ZSBjbGVhbmx5IG9uIGZyb250IG9mIGFudmlsIHBlZGVzdGFsXG4gICAgY29uc3QgcHJldmlld1kgPSBzbG90T2Zmc2V0WSArIGJveEggLyAyICsgKGNvbXBhY3QgPyAxNCA6IDIyKTtcbiAgICB0aGlzLnByZXZpZXdUZXh0LnNldFBvc2l0aW9uKDAsIHByZXZpZXdZKS5zZXRGb250U2l6ZShjb21wYWN0ID8gJzExcHgnIDogJzE0cHgnKTtcbiAgICB0aGlzLnVwZGF0ZVByZXZpZXdUZXh0KCk7XG5cbiAgICAvLyBTdGFiaWxpdHkgY3J5c3RhbHMgd2l0aCBkYXJrIG1haG9nYW55IHBsYXRlIHRvIHRoZSByaWdodCBvZiBhbnZpbFxuICAgIGNvbnN0IHN0YWJYID0gc2xvdFNwYWNpbmcgKyBib3hXIC8gMiArIChjb21wYWN0ID8gMzggOiA1NCk7XG4gICAgY29uc3Qgc3RhYlkgPSBzbG90T2Zmc2V0WTtcbiAgICB0aGlzLnN0YWJpbGl0eUxhYmVsXG4gICAgICAuc2V0UG9zaXRpb24oc3RhYlgsIHN0YWJZIC0gMTIpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICc5cHgnIDogJzExcHgnKVxuICAgICAgLnNldENvbG9yKCcjZjBkOGE4Jyk7XG4gICAgdGhpcy5zdGFiaWxpdHlHcmFwaGljcy5zZXRQb3NpdGlvbihzdGFiWCwgc3RhYlkgKyA4KTtcbiAgICB0aGlzLnJlZHJhd1N0YWJpbGl0eUNyeXN0YWxzKCk7XG5cbiAgICAvLyA0LiBMYXlvdXQgc2hhcmRzIGluIHRoZSBzYW5kIHRyYXlcbiAgICBjb25zdCBncmlkVyA9IGNvbHMgKiB0aGlzLnRpbGVXICsgKGNvbHMgLSAxKSAqIGdhcFg7XG4gICAgY29uc3QgZ3JpZEggPSByb3dzICogdGhpcy50aWxlSCArIChyb3dzIC0gMSkgKiBnYXBZO1xuICAgIGNvbnN0IHN0YXJ0WCA9ICh0aGlzLnZpZXdXIC0gZ3JpZFcpIC8gMiArIHRoaXMudGlsZVcgLyAyO1xuICAgIGNvbnN0IHN0YXJ0WSA9IHRyYXlUb3AgKyAodHJheUF2YWlsSCAtIGdyaWRIKSAvIDIgKyB0aGlzLnRpbGVIIC8gMjtcblxuICAgIHRoaXMuc2hhcmRzLmZvckVhY2goKHNoYXJkLCBpKSA9PiB7XG4gICAgICBjb25zdCByID0gTWF0aC5mbG9vcihpIC8gY29scyk7XG4gICAgICBjb25zdCBjID0gaSAlIGNvbHM7XG4gICAgICBzaGFyZC5ob21lWCA9IHN0YXJ0WCArIGMgKiAodGhpcy50aWxlVyArIGdhcFgpO1xuICAgICAgc2hhcmQuaG9tZVkgPSBzdGFydFkgKyByICogKHRoaXMudGlsZUggKyBnYXBZKTtcblxuICAgICAgY29uc3Qgc2NhbGVYID0gdGhpcy50aWxlVyAvIDMzOTtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IHRoaXMudGlsZUggLyAyMjU7XG4gICAgICBzaGFyZC50YWJsZXRJbWcuc2V0U2NhbGUoc2NhbGVYLCBzY2FsZVkpO1xuICAgICAgc2hhcmQuY3J1c3RJbWcuc2V0U2NhbGUodGhpcy50aWxlVyAvIDMzOSwgdGhpcy50aWxlSCAvIDIzNSk7XG4gICAgICBzaGFyZC5jb250YWluZXIuc2V0U2l6ZSh0aGlzLnRpbGVXLCB0aGlzLnRpbGVIKTtcblxuICAgICAgc2hhcmQubGFiZWxUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTRweCcgOiAnMTdweCcpO1xuICAgICAgc2hhcmQubWVhbmluZ1RleHQuc2V0Rm9udFNpemUoY29tcGFjdCA/ICc5cHgnIDogJzEwcHgnKTtcbiAgICAgIHNoYXJkLmxhYmVsVGV4dC5zZXRZKHNoYXJkLm1lYW5pbmdSZXZlYWxlZCA/IChjb21wYWN0ID8gLTYgOiAtOCkgOiAwKTtcbiAgICAgIHNoYXJkLm1lYW5pbmdUZXh0LnNldFkoY29tcGFjdCA/IDExIDogMTQpO1xuXG4gICAgICBjb25zdCBiYWRnZVggPSAtdGhpcy50aWxlVyAvIDIgKyAoY29tcGFjdCA/IDEyIDogMTQpO1xuICAgICAgY29uc3QgYmFkZ2VZID0gLXRoaXMudGlsZUggLyAyICsgKGNvbXBhY3QgPyAxMSA6IDEzKTtcbiAgICAgIHNoYXJkLmtpbmRCYWRnZVRleHQuc2V0UG9zaXRpb24oYmFkZ2VYLCBiYWRnZVkpLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnOHB4JyA6ICcxMHB4Jyk7XG5cbiAgICAgIGlmIChzaGFyZC5zbG90dGVkSW4pIHtcbiAgICAgICAgY29uc3Qgc3AgPSB0aGlzLnNsb3RQb3NpdGlvbnNbc2hhcmQuc2xvdHRlZEluXTtcbiAgICAgICAgc2hhcmQuY29udGFpbmVyLnNldFBvc2l0aW9uKHNwLngsIHNwLnkpLnNldFNjYWxlKDAuOTQpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc2hhcmQuY29udGFpbmVyLnNldFBvc2l0aW9uKHNoYXJkLmhvbWVYLCBzaGFyZC5ob21lWSkuc2V0U2NhbGUoMSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMucmVmcmVzaFNoYXJkVmlzdWFsKHNoYXJkKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVkcmF3Q29uc3RlbGxhdGlvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoU2hhcmRWaXN1YWwoc2hhcmQ6IFNoYXJkRW50aXR5KTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA0ODAgfHwgdGhpcy52aWV3VyA8IDg2MDtcbiAgICBzaGFyZC5jcnVzdEltZy5zZXRWaXNpYmxlKHNoYXJkLmVuY3J1c3RlZCk7XG4gICAgc2hhcmQubGFiZWxUZXh0LnNldFZpc2libGUoIXNoYXJkLmVuY3J1c3RlZCk7XG4gICAgc2hhcmQubWVhbmluZ1RleHQuc2V0VmlzaWJsZSghc2hhcmQuZW5jcnVzdGVkICYmIHNoYXJkLm1lYW5pbmdSZXZlYWxlZCk7XG4gICAgc2hhcmQubGFiZWxUZXh0LnNldFkoIXNoYXJkLmVuY3J1c3RlZCAmJiBzaGFyZC5tZWFuaW5nUmV2ZWFsZWQgPyAoY29tcGFjdCA/IC02IDogLTgpIDogMCk7XG5cbiAgICAvLyBLaW5kIGJhZGdlXG4gICAgc2hhcmQua2luZEJhZGdlQmcuY2xlYXIoKTtcbiAgICBjb25zdCBiYWRnZUNvbG9yID1cbiAgICAgIHNoYXJkLmNvbmZpZy5raW5kID09PSAncm9vdCdcbiAgICAgICAgPyAweGI4ODAyNFxuICAgICAgICA6IHNoYXJkLmNvbmZpZy5raW5kID09PSAncHJlZml4J1xuICAgICAgICAgID8gMHg3ZDRjMmRcbiAgICAgICAgICA6IDB4MmE1ZjZiO1xuICAgIGNvbnN0IGJ4ID0gLXRoaXMudGlsZVcgLyAyICsgKGNvbXBhY3QgPyAxMiA6IDE0KTtcbiAgICBjb25zdCBieSA9IC10aGlzLnRpbGVIIC8gMiArIChjb21wYWN0ID8gMTEgOiAxMyk7XG4gICAgc2hhcmQua2luZEJhZGdlQmcuZmlsbFN0eWxlKGJhZGdlQ29sb3IsIHNoYXJkLmVuY3J1c3RlZCA/IDAuNTUgOiAwLjk1KTtcbiAgICBzaGFyZC5raW5kQmFkZ2VCZy5maWxsQ2lyY2xlKGJ4LCBieSwgY29tcGFjdCA/IDcgOiA5KTtcbiAgICBzaGFyZC5raW5kQmFkZ2VCZy5saW5lU3R5bGUoMSwgMHhmNGQ4OGMsIDAuOCk7XG4gICAgc2hhcmQua2luZEJhZGdlQmcuc3Ryb2tlQ2lyY2xlKGJ4LCBieSwgY29tcGFjdCA/IDcgOiA5KTtcbiAgICBzaGFyZC5raW5kQmFkZ2VUZXh0LnNldFZpc2libGUodHJ1ZSk7XG5cbiAgICAvLyBDb21wYXNzIGhhbG9cbiAgICBzaGFyZC5oYWxvR3JhcGhpY3MuY2xlYXIoKTtcbiAgICBpZiAoc2hhcmQuY29tcGFzc0hpZ2hsaWdodGVkKSB7XG4gICAgICBzaGFyZC5oYWxvR3JhcGhpY3MubGluZVN0eWxlKDMsIDB4ZmZlNDg0LCAwLjk1KTtcbiAgICAgIHNoYXJkLmhhbG9HcmFwaGljcy5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgICAgLXRoaXMudGlsZVcgLyAyIC0gNCxcbiAgICAgICAgLXRoaXMudGlsZUggLyAyIC0gNCxcbiAgICAgICAgdGhpcy50aWxlVyArIDgsXG4gICAgICAgIHRoaXMudGlsZUggKyA4LFxuICAgICAgICAxMCxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdDb25zdGVsbGF0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHNpdGUgPSB0aGlzLmdldEN1cnJlbnRTaXRlKCk7XG4gICAgY29uc3QgZm91bmQgPSB0aGlzLmdldEZvdW5kV29yZHMoc2l0ZS5pZCk7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA0ODAgfHwgdGhpcy52aWV3VyA8IDg2MDtcblxuICAgIC8vIFJvb3Qgc3RhciBwbGFxdWVcbiAgICB0aGlzLnJvb3RTdGFyUmluZy5jbGVhcigpO1xuICAgIGNvbnN0IHJ3ID0gY29tcGFjdCA/IDEwNCA6IDEzMDtcbiAgICBjb25zdCByaCA9IGNvbXBhY3QgPyAzOCA6IDQ2O1xuICAgIHRoaXMucm9vdFN0YXJSaW5nLmZpbGxTdHlsZSgweDEzMWYzOSwgMC45Mik7XG4gICAgdGhpcy5yb290U3RhclJpbmcuZmlsbFJvdW5kZWRSZWN0KC1ydyAvIDIsIC1yaCAvIDIsIHJ3LCByaCwgMTIpO1xuICAgIHRoaXMucm9vdFN0YXJSaW5nLmxpbmVTdHlsZSgyLCAweGY0Yzk2YiwgMC45NSk7XG4gICAgdGhpcy5yb290U3RhclJpbmcuc3Ryb2tlUm91bmRlZFJlY3QoLXJ3IC8gMiwgLXJoIC8gMiwgcncsIHJoLCAxMik7XG5cbiAgICB0aGlzLmNvbnN0ZWxsYXRpb25MaW5lcy5jbGVhcigpO1xuXG4gICAgdGhpcy5zdGFyTm9kZXMuZm9yRWFjaCgobm9kZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB0dyA9IHNpdGUudGFyZ2V0V29yZHNbaWR4XTtcbiAgICAgIGlmICghdHcpIHJldHVybjtcbiAgICAgIGNvbnN0IGlzTGl0ID0gZm91bmQuaW5jbHVkZXModHcud29yZCk7XG5cbiAgICAgIC8vIERyYXcgbGluayBmcm9tIGNlbnRyYWwgcm9vdCBzdGFyIHRvIHdvcmQgc3RhclxuICAgICAgaWYgKGlzTGl0KSB7XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkxpbmVzLmxpbmVTdHlsZSg1LCAweGYyY2I2YywgMC4yOCk7XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkxpbmVzLmxpbmVCZXR3ZWVuKHRoaXMucm9vdFN0YXJYLCB0aGlzLnJvb3RTdGFyWSwgbm9kZS54LCBub2RlLnkpO1xuICAgICAgICB0aGlzLmNvbnN0ZWxsYXRpb25MaW5lcy5saW5lU3R5bGUoMi4yLCAweGZmZTg5YywgMC45Nik7XG4gICAgICAgIHRoaXMuY29uc3RlbGxhdGlvbkxpbmVzLmxpbmVCZXR3ZWVuKHRoaXMucm9vdFN0YXJYLCB0aGlzLnJvb3RTdGFyWSwgbm9kZS54LCBub2RlLnkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jb25zdGVsbGF0aW9uTGluZXMubGluZVN0eWxlKDEuNSwgMHg3Zjk1YzQsIDAuMzUpO1xuICAgICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKHRoaXMuY29uc3RlbGxhdGlvbkxpbmVzLCB0aGlzLnJvb3RTdGFyWCwgdGhpcy5yb290U3RhclksIG5vZGUueCwgbm9kZS55LCA3LCA2KTtcbiAgICAgIH1cblxuICAgICAgLy8gU3RhciBub2RlIGNpcmNsZVxuICAgICAgbm9kZS5yaW5nLmNsZWFyKCk7XG4gICAgICBub2RlLmdsb3cuc2V0VmlzaWJsZShpc0xpdCk7XG4gICAgICBpZiAoaXNMaXQpIHtcbiAgICAgICAgbm9kZS5yaW5nLmZpbGxTdHlsZSgweGZmZjFiNSwgMSk7XG4gICAgICAgIG5vZGUucmluZy5maWxsQ2lyY2xlKDAsIDAsIGNvbXBhY3QgPyA3IDogOSk7XG4gICAgICAgIG5vZGUucmluZy5saW5lU3R5bGUoMiwgMHhmMmNiNmMsIDAuOTUpO1xuICAgICAgICBub2RlLnJpbmcuc3Ryb2tlQ2lyY2xlKDAsIDAsIGNvbXBhY3QgPyAxMSA6IDE0KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG5vZGUucmluZy5maWxsU3R5bGUoMHgxYzJkNGYsIDAuODUpO1xuICAgICAgICBub2RlLnJpbmcuZmlsbENpcmNsZSgwLCAwLCBjb21wYWN0ID8gNiA6IDgpO1xuICAgICAgICBub2RlLnJpbmcubGluZVN0eWxlKDEuNSwgMHg4ZWEzY2UsIDAuNik7XG4gICAgICAgIG5vZGUucmluZy5zdHJva2VDaXJjbGUoMCwgMCwgY29tcGFjdCA/IDkgOiAxMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIExhYmVsIHBsYXF1ZVxuICAgICAgY29uc3QgZGlzcGxheVN0ciA9IGlzTGl0ID8gdHcud29yZC50b1VwcGVyQ2FzZSgpIDogJ1x1MjAyMiBVTkZPUkdFRCBcdTIwMjInO1xuICAgICAgbm9kZS5sYWJlbFRleHQuc2V0VGV4dChkaXNwbGF5U3RyKTtcbiAgICAgIG5vZGUubGFiZWxUZXh0LnNldENvbG9yKGlzTGl0ID8gJyNmZmYyYzInIDogJyM5ZmIwZDQnKTtcblxuICAgICAgY29uc3QgcGFkWCA9IGNvbXBhY3QgPyA4IDogMTA7XG4gICAgICBjb25zdCBwdyA9IE1hdGgubWF4KG5vZGUubGFiZWxUZXh0LndpZHRoICsgcGFkWCAqIDIsIGNvbXBhY3QgPyA3NiA6IDk2KTtcbiAgICAgIGNvbnN0IHBoID0gY29tcGFjdCA/IDE4IDogMjI7XG4gICAgICBjb25zdCBweSA9IG5vZGUubGFiZWxUZXh0Lnk7XG4gICAgICBub2RlLmxhYmVsQmcuY2xlYXIoKTtcbiAgICAgIG5vZGUubGFiZWxCZy5maWxsU3R5bGUoaXNMaXQgPyAweDFhMjg0NCA6IDB4MTAxOTJiLCBpc0xpdCA/IDAuOTIgOiAwLjcyKTtcbiAgICAgIG5vZGUubGFiZWxCZy5maWxsUm91bmRlZFJlY3QoLXB3IC8gMiwgcHkgLSBwaCAvIDIsIHB3LCBwaCwgNik7XG4gICAgICBub2RlLmxhYmVsQmcubGluZVN0eWxlKDEuMiwgaXNMaXQgPyAweGYyY2I2YyA6IDB4NWM3MjljLCBpc0xpdCA/IDAuOSA6IDAuNDUpO1xuICAgICAgbm9kZS5sYWJlbEJnLnN0cm9rZVJvdW5kZWRSZWN0KC1wdyAvIDIsIHB5IC0gcGggLyAyLCBwdywgcGgsIDYpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGFzaGVkTGluZShcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgeDE6IG51bWJlcixcbiAgICB5MTogbnVtYmVyLFxuICAgIHgyOiBudW1iZXIsXG4gICAgeTI6IG51bWJlcixcbiAgICBkYXNoTGVuOiBudW1iZXIsXG4gICAgZ2FwTGVuOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHgxLCB5MSwgeDIsIHkyKTtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGguZmxvb3IoZGlzdCAvIChkYXNoTGVuICsgZ2FwTGVuKSk7XG4gICAgY29uc3QgZHggPSAoeDIgLSB4MSkgLyBkaXN0O1xuICAgIGNvbnN0IGR5ID0gKHkyIC0geTEpIC8gZGlzdDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIGNvbnN0IHMgPSBpICogKGRhc2hMZW4gKyBnYXBMZW4pO1xuICAgICAgY29uc3QgZSA9IE1hdGgubWluKGRpc3QsIHMgKyBkYXNoTGVuKTtcbiAgICAgIGcubGluZUJldHdlZW4oeDEgKyBkeCAqIHMsIHkxICsgZHkgKiBzLCB4MSArIGR4ICogZSwgeTEgKyBkeSAqIGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3U3RhYmlsaXR5Q3J5c3RhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFiaWxpdHlHcmFwaGljcy5jbGVhcigpO1xuICAgIC8vIERhcmsgYmFja2luZyBwbGF0ZSBmb3IgY3Jpc3AgY29udHJhc3Qgb3ZlciBzYW5kXG4gICAgdGhpcy5zdGFiaWxpdHlHcmFwaGljcy5maWxsU3R5bGUoMHgxOTEyMGMsIDAuODYpO1xuICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KC0zMiwgLTI4LCA2NCwgNDIsIDgpO1xuICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3MubGluZVN0eWxlKDEuMiwgMHhjOTlhNDUsIDAuNzUpO1xuICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoLTMyLCAtMjgsIDY0LCA0MiwgOCk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgY3ggPSAoaSAtIDEpICogMTY7XG4gICAgICBjb25zdCBhY3RpdmUgPSBpIDwgdGhpcy5zdGFiaWxpdHk7XG4gICAgICB0aGlzLnN0YWJpbGl0eUdyYXBoaWNzLmZpbGxTdHlsZShhY3RpdmUgPyAweGYzYzY1ZiA6IDB4M2IyYzIwLCBhY3RpdmUgPyAwLjk4IDogMC42NSk7XG4gICAgICB0aGlzLnN0YWJpbGl0eUdyYXBoaWNzLmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5zdGFiaWxpdHlHcmFwaGljcy5tb3ZlVG8oY3gsIC03KTtcbiAgICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3MubGluZVRvKGN4ICsgNSwgMCk7XG4gICAgICB0aGlzLnN0YWJpbGl0eUdyYXBoaWNzLmxpbmVUbyhjeCwgNyk7XG4gICAgICB0aGlzLnN0YWJpbGl0eUdyYXBoaWNzLmxpbmVUbyhjeCAtIDUsIDApO1xuICAgICAgdGhpcy5zdGFiaWxpdHlHcmFwaGljcy5jbG9zZVBhdGgoKTtcbiAgICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3MuZmlsbFBhdGgoKTtcbiAgICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3MubGluZVN0eWxlKDEuMiwgYWN0aXZlID8gMHhmZmYwYmUgOiAweDczNTk0MCwgMC45KTtcbiAgICAgIHRoaXMuc3RhYmlsaXR5R3JhcGhpY3Muc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUHJldmlld1RleHQoKTogdm9pZCB7XG4gICAgY29uc3QgcGFydHMgPSBbXG4gICAgICB0aGlzLnNsb3R0ZWQucHJlZml4Py5jb25maWcudGV4dCA/PyBudWxsLFxuICAgICAgdGhpcy5zbG90dGVkLnJvb3Q/LmNvbmZpZy50ZXh0ID8/IG51bGwsXG4gICAgICB0aGlzLnNsb3R0ZWQuc3VmZml4Py5jb25maWcudGV4dCA/PyBudWxsLFxuICAgIF0uZmlsdGVyKEJvb2xlYW4pIGFzIHN0cmluZ1tdO1xuXG4gICAgaWYgKHBhcnRzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgdGhpcy5wcmV2aWV3VGV4dC5zZXRUZXh0KCdTbG90IFByZWZpeCArIFJvb3QgKyBTdWZmaXggc2hhcmRzIG9udG8gdGhlIEFudmlsJyk7XG4gICAgICB0aGlzLnByZXZpZXdUZXh0LnNldENvbG9yKCcjY2JiNjhjJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucHJldmlld1RleHQuc2V0VGV4dChwYXJ0cy5qb2luKCcgICsgICcpKTtcbiAgICAgIHRoaXMucHJldmlld1RleHQuc2V0Q29sb3IoJyNmZmU4OWMnKTtcbiAgICB9XG5cbiAgICBjb25zdCBwdyA9IE1hdGgubWF4KHRoaXMucHJldmlld1RleHQud2lkdGggKyAyNCwgMTgwKTtcbiAgICBjb25zdCBwaCA9IDI0O1xuICAgIGNvbnN0IHB5ID0gdGhpcy5wcmV2aWV3VGV4dC55O1xuICAgIHRoaXMucHJldmlld1BsYXRlQmcuY2xlYXIoKTtcbiAgICB0aGlzLnByZXZpZXdQbGF0ZUJnLmZpbGxTdHlsZSgweDE5MTIwYywgMC44Nik7XG4gICAgdGhpcy5wcmV2aWV3UGxhdGVCZy5maWxsUm91bmRlZFJlY3QoLXB3IC8gMiwgcHkgLSBwaCAvIDIsIHB3LCBwaCwgNyk7XG4gICAgdGhpcy5wcmV2aWV3UGxhdGVCZy5saW5lU3R5bGUoMSwgMHhjOTlhNDUsIDAuNjUpO1xuICAgIHRoaXMucHJldmlld1BsYXRlQmcuc3Ryb2tlUm91bmRlZFJlY3QoLXB3IC8gMiwgcHkgLSBwaCAvIDIsIHB3LCBwaCwgNyk7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tIFVQREFURSAmIFNJTSAtLS0tLS0tLS0tXG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMCkge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbihzdGVwLCByZW1haW5pbmcpO1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICByZW1haW5pbmcgLT0gZHQ7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkU2VjICs9IGR0O1xuXG4gICAgLy8gR2VudGxlIGR1c3QgbW90ZSBkcmlmdFxuICAgIGZvciAoY29uc3QgbW90ZSBvZiB0aGlzLmR1c3RNb3Rlcykge1xuICAgICAgbW90ZS5zcHJpdGUueCArPSBtb3RlLnZ4ICogZHQ7XG4gICAgICBtb3RlLnNwcml0ZS55ICs9IG1vdGUudnkgKiBkdDtcbiAgICAgIG1vdGUuc3ByaXRlLmFscGhhID0gbW90ZS5iYXNlQWxwaGEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAxLjggKyBtb3RlLnBoYXNlKSAqIDAuMTQ7XG4gICAgICBpZiAobW90ZS5zcHJpdGUueSA8IC0xMikge1xuICAgICAgICBtb3RlLnNwcml0ZS55ID0gdGhpcy52aWV3SCArIDEwO1xuICAgICAgICBtb3RlLnNwcml0ZS54ID0gUGhhc2VyLk1hdGguQmV0d2VlbigxNiwgTWF0aC5tYXgoMzIsIHRoaXMudmlld1cgLSAxNikpO1xuICAgICAgfVxuICAgICAgaWYgKG1vdGUuc3ByaXRlLnggPCAtMTIpIG1vdGUuc3ByaXRlLnggPSB0aGlzLnZpZXdXICsgMTA7XG4gICAgICBpZiAobW90ZS5zcHJpdGUueCA+IHRoaXMudmlld1cgKyAxMikgbW90ZS5zcHJpdGUueCA9IC0xMDtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgY29uc3RlbGxhdGlvbiBwdWxzZVxuICAgIGlmICh0aGlzLnJvb3RTdGFyR2xvdykge1xuICAgICAgdGhpcy5yb290U3Rhckdsb3cuc2V0U2NhbGUoMi41NSArIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDIuMikgKiAwLjIyKTtcbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnN0YXJOb2Rlcy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3Qgbm9kZSA9IHRoaXMuc3Rhck5vZGVzW2ldO1xuICAgICAgaWYgKG5vZGUuZ2xvdy52aXNpYmxlKSB7XG4gICAgICAgIG5vZGUuZ2xvdy5zZXRTY2FsZSgxLjY1ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMi44ICsgaSkgKiAwLjE4KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG4gICAgY29uc3QgcHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3Qgbm93ID0gQm9vbGVhbihwYWQuYnV0dG9uc1tpZHhdPy5wcmVzc2VkKTtcbiAgICAgIGNvbnN0IHByZXYgPSBCb29sZWFuKHRoaXMubGFzdEdhbWVwYWRCdXR0b25zW2lkeF0pO1xuICAgICAgdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnNbaWR4XSA9IG5vdztcbiAgICAgIHJldHVybiBub3cgJiYgIXByZXY7XG4gICAgfTtcbiAgICBpZiAocHJlc3NlZCgwKSkgdGhpcy5mb3JnZUN1cnJlbnRBbnZpbCgpOyAvLyBBXG4gICAgaWYgKHByZXNzZWQoMSkpIHRoaXMuY2xlYXJBbnZpbCgpOyAvLyBCXG4gICAgaWYgKHByZXNzZWQoMikpIHRoaXMuc2VsZWN0VG9vbCgnY2hpc2VsJyk7IC8vIFhcbiAgICBpZiAocHJlc3NlZCgzKSkgdGhpcy50cmlnZ2VyQ29tcGFzc1Rvb2woKTsgLy8gWVxuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZCh2YWw6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHZhbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50U2l0ZSgpOiBEaWdTaXRlQ29uZmlnIHtcbiAgICByZXR1cm4gRElHX1NJVEVTW3RoaXMuc2l0ZUluZGV4XSA/PyBESUdfU0lURVNbMF07XG4gIH1cblxuICBwdWJsaWMgZ2V0Rm91bmRXb3JkcyhzaXRlSWQ6IHN0cmluZyk6IHN0cmluZ1tdIHtcbiAgICBpZiAoIXRoaXMuZm91bmRXb3Jkc0J5U2l0ZVtzaXRlSWRdKSB7XG4gICAgICB0aGlzLmZvdW5kV29yZHNCeVNpdGVbc2l0ZUlkXSA9IFtdO1xuICAgIH1cbiAgICByZXR1cm4gdGhpcy5mb3VuZFdvcmRzQnlTaXRlW3NpdGVJZF07XG4gIH1cblxuICBwdWJsaWMgZ2V0Q29tcGxldGVkU2l0ZUlkcygpOiBTZXQ8c3RyaW5nPiB7XG4gICAgcmV0dXJuIHRoaXMuY29tcGxldGVkU2l0ZXM7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3Qgc2l0ZSA9IHRoaXMuZ2V0Q3VycmVudFNpdGUoKTtcbiAgICBjb25zdCBmb3VuZCA9IHRoaXMuZ2V0Rm91bmRXb3JkcyhzaXRlLmlkKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc3RhYmlsaXR5OiB0aGlzLnN0YWJpbGl0eSxcbiAgICAgIHNpdGVJbmRleDogdGhpcy5zaXRlSW5kZXgsXG4gICAgICBzaXRlSWQ6IHNpdGUuaWQsXG4gICAgICBhY3RpdmVSb290OiBzaXRlLnJvb3QsXG4gICAgICB0b29sTW9kZTogdGhpcy50b29sTW9kZSxcbiAgICAgIGNvbnN0ZWxsYXRpb25zQ29tcGxldGVkOiB0aGlzLmNvbXBsZXRlZFNpdGVzLnNpemUsXG4gICAgICBoZWFkbGluZXNEZWNvZGVkOiB0aGlzLmRlY29kZWRIZWFkbGluZXMuc2l6ZSxcbiAgICAgIGZvcmdlZFdvcmRzSW5TaXRlOiBmb3VuZC5sZW5ndGgsXG4gICAgICB0b3RhbFdvcmRzSW5TaXRlOiBzaXRlLnRhcmdldFdvcmRzLmxlbmd0aCxcbiAgICAgIHNsb3R0ZWQ6IHtcbiAgICAgICAgcHJlZml4OiB0aGlzLnNsb3R0ZWQucHJlZml4Py5jb25maWcudGV4dCA/PyBudWxsLFxuICAgICAgICByb290OiB0aGlzLnNsb3R0ZWQucm9vdD8uY29uZmlnLnRleHQgPz8gbnVsbCxcbiAgICAgICAgc3VmZml4OiB0aGlzLnNsb3R0ZWQuc3VmZml4Py5jb25maWcudGV4dCA/PyBudWxsLFxuICAgICAgfSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuYW52aWxYKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmFudmlsWSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICBnYW1lQnVzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnLCB0aGlzLmdldFN0YXRlU25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IERpZ1NpdGVDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBESUdfU0lURVM6IERpZ1NpdGVDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAnY2hyb24nLFxuICAgIHJvb3Q6ICdjaHJvbicsXG4gICAgb3JpZ2luOiAnR3JlZWsnLFxuICAgIG1lYW5pbmc6ICd0aW1lJyxcbiAgICBzaXRlTmFtZTogJ1N1bmRpYWwgVmF1bHQnLFxuICAgIGFjY2VudENvbG9yOiAweGY0Yzk2YixcbiAgICBzaGFyZHM6IFtcbiAgICAgIHsgaWQ6ICdjLXJvb3QnLCB0ZXh0OiAnY2hyb24nLCBraW5kOiAncm9vdCcsIG1lYW5pbmc6ICd0aW1lJyB9LFxuICAgICAgeyBpZDogJ2MtcDEnLCB0ZXh0OiAnc3luLScsIGtpbmQ6ICdwcmVmaXgnLCBtZWFuaW5nOiAndG9nZXRoZXIgLyBzYW1lJywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYy1wMicsIHRleHQ6ICdwcmUtJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdiZWZvcmUnIH0sXG4gICAgICB7IGlkOiAnYy1zMScsIHRleHQ6ICctb2xvZ2ljYWwnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ2luIHRoZSBvcmRlci9zdHVkeSBvZicsIGVuY3J1c3RlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2MtczInLCB0ZXh0OiAnLWl6ZScsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAndG8gbWFrZSBvciBjYXVzZScgfSxcbiAgICAgIHsgaWQ6ICdjLXMzJywgdGV4dDogJy1pY2xlJywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICd3cml0dGVuIHJlY29yZCAvIHNtYWxsIHBhcnQnLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdjLXM0JywgdGV4dDogJy1vbG9neScsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnc3R1ZHkgb2YnIH0sXG4gICAgICB7IGlkOiAnYy1zNScsIHRleHQ6ICctcGhvbmUnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3NvdW5kJyB9LFxuICAgIF0sXG4gICAgdGFyZ2V0V29yZHM6IFtcbiAgICAgIHtcbiAgICAgICAgd29yZDogJ2Nocm9ub2xvZ2ljYWwnLFxuICAgICAgICBwcmVmaXg6IG51bGwsXG4gICAgICAgIHJvb3Q6ICdjaHJvbicsXG4gICAgICAgIHN1ZmZpeDogJy1vbG9naWNhbCcsXG4gICAgICAgIGRlZmluaXRpb246ICdBcnJhbmdlZCBpbiB0aGUgb3JkZXIgdGhhdCBldmVudHMgaGFwcGVuZWQgaW4gdGltZS4nLFxuICAgICAgICBicmVha2Rvd246ICdjaHJvbiAodGltZSkgKyAtb2xvZ2ljYWwgKGluIHRoZSBvcmRlciBvZiknLFxuICAgICAgICBzdGFyWDogMC4yNCxcbiAgICAgICAgc3Rhclk6IDAuNDQsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnc3luY2hyb25pemUnLFxuICAgICAgICBwcmVmaXg6ICdzeW4tJyxcbiAgICAgICAgcm9vdDogJ2Nocm9uJyxcbiAgICAgICAgc3VmZml4OiAnLWl6ZScsXG4gICAgICAgIGRlZmluaXRpb246ICdUbyBjYXVzZSB0d28gb3IgbW9yZSBldmVudHMgdG8gaGFwcGVuIGF0IHRoZSBleGFjdCBzYW1lIHRpbWUuJyxcbiAgICAgICAgYnJlYWtkb3duOiAnc3luLSAodG9nZXRoZXIpICsgY2hyb24gKHRpbWUpICsgLWl6ZSAodG8gbWFrZSknLFxuICAgICAgICBzdGFyWDogMC41MCxcbiAgICAgICAgc3Rhclk6IDAuMjIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnY2hyb25pY2xlJyxcbiAgICAgICAgcHJlZml4OiBudWxsLFxuICAgICAgICByb290OiAnY2hyb24nLFxuICAgICAgICBzdWZmaXg6ICctaWNsZScsXG4gICAgICAgIGRlZmluaXRpb246ICdBIHdyaXR0ZW4gaGlzdG9yaWNhbCBhY2NvdW50IG9mIGV2ZW50cyByZWNvcmRlZCBvdmVyIHRpbWUuJyxcbiAgICAgICAgYnJlYWtkb3duOiAnY2hyb24gKHRpbWUpICsgLWljbGUgKHJlY29yZCknLFxuICAgICAgICBzdGFyWDogMC43NixcbiAgICAgICAgc3Rhclk6IDAuNDQsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYm9udXNXb3JkczogW1xuICAgICAge1xuICAgICAgICB3b3JkOiAnY2hyb25vbG9neScsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ2Nocm9uJyxcbiAgICAgICAgc3VmZml4OiAnLW9sb2d5JyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ1RoZSBzY2llbmNlIG9mIGFycmFuZ2luZyBldmVudHMgaW4gdGhlaXIgb3JkZXIgb2Ygb2NjdXJyZW5jZSBpbiB0aW1lLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgaGVhZGxpbmU6IHtcbiAgICAgIHB1YmxpY2F0aW9uOiAnUm95YWwgQXJjaGVvbG9naWNhbCBHYXpldHRlJyxcbiAgICAgIGhlYWRsaW5lOiAnQ2hyb25vbG9naWNhbCByZWNvcmRzIHJldmVhbCBhbmNpZW50IHRyYWRlIHJvdXRlcyBhY3Jvc3MgdGhlIG1vdW50YWluIHBhc3MuJyxcbiAgICAgIHRhcmdldFdvcmQ6ICdDaHJvbm9sb2dpY2FsJyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgJ0FycmFuZ2VkIGluIHRoZSBvcmRlciBvZiB0aW1lIGZyb20gZWFybGllc3QgdG8gbGF0ZXN0JyxcbiAgICAgICAgJ0NhcnZlZCBpbnRvIHZvbGNhbmljIHN0b25lIHRhYmxldHMgYnkgdHJhdmVsZXJzJyxcbiAgICAgICAgJ1NlbnQgYWNyb3NzIGxvbmcgZGlzdGFuY2VzIHVzaW5nIHNpZ25hbCBmaXJlcycsXG4gICAgICBdLFxuICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgZXhwbGFuYXRpb246ICdjaHJvbiBtZWFucyBcInRpbWVcIiBhbmQgLW9sb2dpY2FsIG1lYW5zIFwib3JkZXJlZC9yZWxhdGluZyB0b1wiLCBzbyBjaHJvbm9sb2dpY2FsIHJlY29yZHMgZm9sbG93IHRpbWUgb3JkZXIuJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdydXB0JyxcbiAgICByb290OiAncnVwdCcsXG4gICAgb3JpZ2luOiAnTGF0aW4nLFxuICAgIG1lYW5pbmc6ICdicmVhaywgYnVyc3QnLFxuICAgIHNpdGVOYW1lOiAnQmFzYWx0IFF1YXJyeScsXG4gICAgYWNjZW50Q29sb3I6IDB4ZjI5ZjU4LFxuICAgIHNoYXJkczogW1xuICAgICAgeyBpZDogJ3Itcm9vdCcsIHRleHQ6ICdydXB0Jywga2luZDogJ3Jvb3QnLCBtZWFuaW5nOiAnYnJlYWsgLyBidXJzdCcgfSxcbiAgICAgIHsgaWQ6ICdyLXAxJywgdGV4dDogJ2ludGVyLScsIGtpbmQ6ICdwcmVmaXgnLCBtZWFuaW5nOiAnYmV0d2VlbiAvIGFtb25nJywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnci1wMicsIHRleHQ6ICdlLScsIGtpbmQ6ICdwcmVmaXgnLCBtZWFuaW5nOiAnb3V0IC8gZm9ydGgnIH0sXG4gICAgICB7IGlkOiAnci1wMycsIHRleHQ6ICdkaXMtJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdhcGFydCAvIGF3YXknLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdyLXA0JywgdGV4dDogJ3RyYW5zLScsIGtpbmQ6ICdwcmVmaXgnLCBtZWFuaW5nOiAnYWNyb3NzJyB9LFxuICAgICAgeyBpZDogJ3ItczEnLCB0ZXh0OiAnLWlvbicsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnYWN0IG9yIHN0YXRlIG9mJyB9LFxuICAgICAgeyBpZDogJ3ItczInLCB0ZXh0OiAnLWl2ZScsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAndGVuZGluZyB0byBjYXVzZScsIGVuY3J1c3RlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3ItczMnLCB0ZXh0OiAnLXNjb3BlJywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICd2aWV3aW5nIHRvb2wnIH0sXG4gICAgXSxcbiAgICB0YXJnZXRXb3JkczogW1xuICAgICAge1xuICAgICAgICB3b3JkOiAnaW50ZXJydXB0aW9uJyxcbiAgICAgICAgcHJlZml4OiAnaW50ZXItJyxcbiAgICAgICAgcm9vdDogJ3J1cHQnLFxuICAgICAgICBzdWZmaXg6ICctaW9uJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0EgYnJlYWsgb3IgcGF1c2UgaW5zZXJ0ZWQgaW50byB0aGUgbWlkZGxlIG9mIGFuIG9uZ29pbmcgYWN0aXZpdHkuJyxcbiAgICAgICAgYnJlYWtkb3duOiAnaW50ZXItIChiZXR3ZWVuKSArIHJ1cHQgKGJyZWFrKSArIC1pb24gKGFjdCBvZiknLFxuICAgICAgICBzdGFyWDogMC4yMyxcbiAgICAgICAgc3Rhclk6IDAuNDYsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnZXJ1cHRpb24nLFxuICAgICAgICBwcmVmaXg6ICdlLScsXG4gICAgICAgIHJvb3Q6ICdydXB0JyxcbiAgICAgICAgc3VmZml4OiAnLWlvbicsXG4gICAgICAgIGRlZmluaXRpb246ICdBIHN1ZGRlbiBidXJzdGluZyBvdXQgb2YgbGF2YSwgYXNoLCBvciBzdGVhbSBmcm9tIGEgdm9sY2Fuby4nLFxuICAgICAgICBicmVha2Rvd246ICdlLSAob3V0KSArIHJ1cHQgKGJ1cnN0KSArIC1pb24gKGFjdCBvZiknLFxuICAgICAgICBzdGFyWDogMC41MCxcbiAgICAgICAgc3Rhclk6IDAuMjEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnZGlzcnVwdGl2ZScsXG4gICAgICAgIHByZWZpeDogJ2Rpcy0nLFxuICAgICAgICByb290OiAncnVwdCcsXG4gICAgICAgIHN1ZmZpeDogJy1pdmUnLFxuICAgICAgICBkZWZpbml0aW9uOiAnVGVuZGluZyB0byBicmVhayBhcGFydCBub3JtYWwgb3JkZXIgb3IgY2F1c2UgZGlzdHVyYmFuY2UuJyxcbiAgICAgICAgYnJlYWtkb3duOiAnZGlzLSAoYXBhcnQpICsgcnVwdCAoYnJlYWspICsgLWl2ZSAodGVuZGluZyB0byknLFxuICAgICAgICBzdGFyWDogMC43NyxcbiAgICAgICAgc3Rhclk6IDAuNDYsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYm9udXNXb3JkczogW1xuICAgICAgeyB3b3JkOiAnaW50ZXJydXB0JywgcHJlZml4OiAnaW50ZXItJywgcm9vdDogJ3J1cHQnLCBzdWZmaXg6IG51bGwsIGRlZmluaXRpb246ICdUbyBicmVhayBpbnRvIGEgY29udmVyc2F0aW9uIG9yIHByb2Nlc3MuJyB9LFxuICAgICAgeyB3b3JkOiAnZXJ1cHQnLCBwcmVmaXg6ICdlLScsIHJvb3Q6ICdydXB0Jywgc3VmZml4OiBudWxsLCBkZWZpbml0aW9uOiAnVG8gYnVyc3Qgb3V0IHN1ZGRlbmx5LicgfSxcbiAgICAgIHsgd29yZDogJ2Rpc3J1cHQnLCBwcmVmaXg6ICdkaXMtJywgcm9vdDogJ3J1cHQnLCBzdWZmaXg6IG51bGwsIGRlZmluaXRpb246ICdUbyBicmVhayBhcGFydCBvciBkaXN0dXJiIG5vcm1hbCBmbG93LicgfSxcbiAgICAgIHsgd29yZDogJ2Rpc3J1cHRpb24nLCBwcmVmaXg6ICdkaXMtJywgcm9vdDogJ3J1cHQnLCBzdWZmaXg6ICctaW9uJywgZGVmaW5pdGlvbjogJ0FuIGFjdCBvZiBicmVha2luZyBhcGFydCBub3JtYWwgb3JkZXIuJyB9LFxuICAgIF0sXG4gICAgaGVhZGxpbmU6IHtcbiAgICAgIHB1YmxpY2F0aW9uOiAnUGFjaWZpYyBTY2llbmNlIENocm9uaWNsZScsXG4gICAgICBoZWFkbGluZTogJ1ZvbGNhbmljIGVydXB0aW9uIGRpc3J1cHRzIHJlZ2lvbmFsIHRlbGVncmFwaCBsaW5lcyBhY3Jvc3MgdGhlIGNvYXN0YWwgcmlkZ2UuJyxcbiAgICAgIHRhcmdldFdvcmQ6ICdlcnVwdGlvbicsXG4gICAgICBjaG9pY2VzOiBbXG4gICAgICAgICdBIHNsb3cgdW5kZXJncm91bmQgY29vbGluZyBvZiBhbmNpZW50IG1pbmVyYWxzJyxcbiAgICAgICAgJ0Egc3VkZGVuIGJ1cnN0aW5nIG91dCBvZiBsYXZhIGFuZCBhc2ggZnJvbSB0aGUgZWFydGgnLFxuICAgICAgICAnQSBjYXJlZnVsIG1lYXN1cmVtZW50IG9mIG9jZWFuIGRlcHRoJyxcbiAgICAgIF0sXG4gICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICBleHBsYW5hdGlvbjogJ2UtIChcIm91dFwiKSArIHJ1cHQgKFwiYnVyc3RcIikgKyAtaW9uIChcImFjdCBvZlwiKSBsaXRlcmFsbHkgbWVhbnMgYSBidXJzdGluZyBvdXQuJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdiaW8nLFxuICAgIHJvb3Q6ICdiaW8nLFxuICAgIG9yaWdpbjogJ0dyZWVrJyxcbiAgICBtZWFuaW5nOiAnbGlmZScsXG4gICAgc2l0ZU5hbWU6ICdBbWJlciBDb25zZXJ2YXRvcnknLFxuICAgIGFjY2VudENvbG9yOiAweDdhZDk5YyxcbiAgICBzaGFyZHM6IFtcbiAgICAgIHsgaWQ6ICdiLXJvb3QnLCB0ZXh0OiAnYmlvJywga2luZDogJ3Jvb3QnLCBtZWFuaW5nOiAnbGlmZScgfSxcbiAgICAgIHsgaWQ6ICdiLXAxJywgdGV4dDogJ2FudGktJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdhZ2FpbnN0JywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYi1wMicsIHRleHQ6ICdyZS0nLCBraW5kOiAncHJlZml4JywgbWVhbmluZzogJ2FnYWluJyB9LFxuICAgICAgeyBpZDogJ2ItczEnLCB0ZXh0OiAnLWx1bWluZXNjZW50Jywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICdnaXZpbmcgb2ZmIGxpZ2h0JywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYi1zMicsIHRleHQ6ICctZ3JhcGh5Jywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICd3cml0dGVuIGFjY291bnQnIH0sXG4gICAgICB7IGlkOiAnYi1zMycsIHRleHQ6ICctdGljJywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICdyZWxhdGluZyB0bycsIGVuY3J1c3RlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2ItczQnLCB0ZXh0OiAnLWxvZ3knLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3NjaWVudGlmaWMgc3R1ZHkgb2YnIH0sXG4gICAgICB7IGlkOiAnYi1zNScsIHRleHQ6ICctdGhlcm1hbCcsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnaGVhdCcgfSxcbiAgICBdLFxuICAgIHRhcmdldFdvcmRzOiBbXG4gICAgICB7XG4gICAgICAgIHdvcmQ6ICdiaW9sdW1pbmVzY2VudCcsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ2JpbycsXG4gICAgICAgIHN1ZmZpeDogJy1sdW1pbmVzY2VudCcsXG4gICAgICAgIGRlZmluaXRpb246ICdEZXNjcmliaW5nIGxpdmluZyBvcmdhbmlzbXMgdGhhdCBwcm9kdWNlIGFuZCBlbWl0IHRoZWlyIG93biBsaWdodC4nLFxuICAgICAgICBicmVha2Rvd246ICdiaW8gKGxpZmUpICsgLWx1bWluZXNjZW50IChnbG93aW5nIHdpdGggbGlnaHQpJyxcbiAgICAgICAgc3Rhclg6IDAuMjQsXG4gICAgICAgIHN0YXJZOiAwLjQ0LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgd29yZDogJ2Jpb2dyYXBoeScsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ2JpbycsXG4gICAgICAgIHN1ZmZpeDogJy1ncmFwaHknLFxuICAgICAgICBkZWZpbml0aW9uOiAnQSBkZXRhaWxlZCB3cml0dGVuIHN0b3J5IG9mIGEgcGVyc29uXHUyMDE5cyBsaWZlLicsXG4gICAgICAgIGJyZWFrZG93bjogJ2JpbyAobGlmZSkgKyAtZ3JhcGh5ICh3cml0aW5nKScsXG4gICAgICAgIHN0YXJYOiAwLjUwLFxuICAgICAgICBzdGFyWTogMC4yMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHdvcmQ6ICdhbnRpYmlvdGljJyxcbiAgICAgICAgcHJlZml4OiAnYW50aS0nLFxuICAgICAgICByb290OiAnYmlvJyxcbiAgICAgICAgc3VmZml4OiAnLXRpYycsXG4gICAgICAgIGRlZmluaXRpb246ICdBIG1lZGljaW5lIHRoYXQgd29ya3MgYWdhaW5zdCBoYXJtZnVsIGxpdmluZyBiYWN0ZXJpYS4nLFxuICAgICAgICBicmVha2Rvd246ICdhbnRpLSAoYWdhaW5zdCkgKyBiaW8gKGxpZmUpICsgLXRpYyAocmVsYXRpbmcgdG8pJyxcbiAgICAgICAgc3Rhclg6IDAuNzYsXG4gICAgICAgIHN0YXJZOiAwLjQ0LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGJvbnVzV29yZHM6IFtcbiAgICAgIHsgd29yZDogJ2Jpb2xvZ3knLCBwcmVmaXg6IG51bGwsIHJvb3Q6ICdiaW8nLCBzdWZmaXg6ICctbG9neScsIGRlZmluaXRpb246ICdUaGUgc2NpZW50aWZpYyBzdHVkeSBvZiBsaXZpbmcgb3JnYW5pc21zLicgfSxcbiAgICBdLFxuICAgIGhlYWRsaW5lOiB7XG4gICAgICBwdWJsaWNhdGlvbjogJ0RlZXAgT2NlYW4gRXhwbG9yZXInLFxuICAgICAgaGVhZGxpbmU6ICdCaW9sdW1pbmVzY2VudCBjcmVhdHVyZXMgaWxsdW1pbmF0ZSBkZWVwLXNlYSB0cmVuY2hlcyBtaWxlcyBiZWxvdyBzdW5saWdodC4nLFxuICAgICAgdGFyZ2V0V29yZDogJ0Jpb2x1bWluZXNjZW50JyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgJ0xpdmluZyBvcmdhbmlzbXMgY2FwYWJsZSBvZiBwcm9kdWNpbmcgdGhlaXIgb3duIGxpZ2h0JyxcbiAgICAgICAgJ0FuY2llbnQgZm9zc2lscyBwcmVzZXJ2ZWQgaW5zaWRlIGRlZXAgY2FueW9uIHJvY2snLFxuICAgICAgICAnTWVjaGFuaWNhbCBzdWJtZXJzaWJsZXMgY29udHJvbGxlZCBmcm9tIGEgZGlzdGFudCBzaGlwJyxcbiAgICAgIF0sXG4gICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICBleHBsYW5hdGlvbjogJ2JpbyAoXCJsaWZlXCIpICsgbHVtaW5lc2NlbnQgKFwicHJvZHVjaW5nIGxpZ2h0XCIpIGRlc2NyaWJlcyBsaXZpbmcgY3JlYXR1cmVzIHRoYXQgZ2xvdy4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dlbycsXG4gICAgcm9vdDogJ2dlbycsXG4gICAgb3JpZ2luOiAnR3JlZWsnLFxuICAgIG1lYW5pbmc6ICdlYXJ0aCcsXG4gICAgc2l0ZU5hbWU6ICdDYXJ0b2dyYXBoZXJcdTIwMTlzIFRlcnJhY2UnLFxuICAgIGFjY2VudENvbG9yOiAweDZlYzVkOCxcbiAgICBzaGFyZHM6IFtcbiAgICAgIHsgaWQ6ICdnLXJvb3QnLCB0ZXh0OiAnZ2VvJywga2luZDogJ3Jvb3QnLCBtZWFuaW5nOiAnZWFydGgnIH0sXG4gICAgICB7IGlkOiAnZy1wMScsIHRleHQ6ICdwcmUtJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdiZWZvcmUnIH0sXG4gICAgICB7IGlkOiAnZy1zMScsIHRleHQ6ICctZ3JhcGh5Jywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICd3cml0aW5nIC8gbWFwcGluZycsIGVuY3J1c3RlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2ctczInLCB0ZXh0OiAnLWxvZ3knLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3NjaWVudGlmaWMgc3R1ZHkgb2YnIH0sXG4gICAgICB7IGlkOiAnZy1zMycsIHRleHQ6ICctdGhlcm1hbCcsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAncmVsYXRpbmcgdG8gaGVhdCcsIGVuY3J1c3RlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2ctczQnLCB0ZXh0OiAnLWxvZ2ljYWwnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3JlbGF0aW5nIHRvIHN0dWR5IG9mJywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnZy1zNScsIHRleHQ6ICctcGhvbmUnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3NvdW5kJyB9LFxuICAgICAgeyBpZDogJ2ctczYnLCB0ZXh0OiAnLWFibGUnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ2NhcGFibGUgb2YnIH0sXG4gICAgXSxcbiAgICB0YXJnZXRXb3JkczogW1xuICAgICAge1xuICAgICAgICB3b3JkOiAnZ2VvZ3JhcGh5JyxcbiAgICAgICAgcHJlZml4OiBudWxsLFxuICAgICAgICByb290OiAnZ2VvJyxcbiAgICAgICAgc3VmZml4OiAnLWdyYXBoeScsXG4gICAgICAgIGRlZmluaXRpb246ICdUaGUgc3R1ZHkgYW5kIG1hcHBpbmcgb2YgRWFydGhcdTIwMTlzIGxhbmRzY2FwZXMsIHJlZ2lvbnMsIGFuZCBmZWF0dXJlcy4nLFxuICAgICAgICBicmVha2Rvd246ICdnZW8gKGVhcnRoKSArIC1ncmFwaHkgKG1hcHBpbmcvd3JpdGluZyknLFxuICAgICAgICBzdGFyWDogMC4yNCxcbiAgICAgICAgc3Rhclk6IDAuNDYsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnZ2VvbG9neScsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ2dlbycsXG4gICAgICAgIHN1ZmZpeDogJy1sb2d5JyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ1RoZSBzY2llbnRpZmljIHN0dWR5IG9mIEVhcnRoXHUyMDE5cyByb2Nrcywgc3RyYXRhLCBhbmQgcGh5c2ljYWwgaGlzdG9yeS4nLFxuICAgICAgICBicmVha2Rvd246ICdnZW8gKGVhcnRoKSArIC1sb2d5IChzdHVkeSBvZiknLFxuICAgICAgICBzdGFyWDogMC41MCxcbiAgICAgICAgc3Rhclk6IDAuMjIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnZ2VvdGhlcm1hbCcsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ2dlbycsXG4gICAgICAgIHN1ZmZpeDogJy10aGVybWFsJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ1JlbGF0aW5nIHRvIG5hdHVyYWwgaGVhdCBlbmVyZ3kgcHJvZHVjZWQgZGVlcCB3aXRoaW4gdGhlIEVhcnRoLicsXG4gICAgICAgIGJyZWFrZG93bjogJ2dlbyAoZWFydGgpICsgLXRoZXJtYWwgKGhlYXQpJyxcbiAgICAgICAgc3Rhclg6IDAuNzYsXG4gICAgICAgIHN0YXJZOiAwLjQ2LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGJvbnVzV29yZHM6IFtcbiAgICAgIHsgd29yZDogJ2dlb2xvZ2ljYWwnLCBwcmVmaXg6IG51bGwsIHJvb3Q6ICdnZW8nLCBzdWZmaXg6ICctbG9naWNhbCcsIGRlZmluaXRpb246ICdSZWxhdGluZyB0byB0aGUgc3R1ZHkgb2YgRWFydGhcdTIwMTlzIHBoeXNpY2FsIHN0cnVjdHVyZS4nIH0sXG4gICAgXSxcbiAgICBoZWFkbGluZToge1xuICAgICAgcHVibGljYXRpb246ICdOb3J0aGVybiBPYnNlcnZhdG9yeSBCdWxsZXRpbicsXG4gICAgICBoZWFkbGluZTogJ0dlb3RoZXJtYWwgdmVudHMgcG93ZXIgYW4gZW50aXJlIGNvYXN0YWwgcmVzZWFyY2ggc3RhdGlvbiB3aXRob3V0IGZvc3NpbCBmdWVscy4nLFxuICAgICAgdGFyZ2V0V29yZDogJ0dlb3RoZXJtYWwnLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICAnUG93ZXJlZCBieSB3aW5kIGN1cnJlbnRzIGhpZ2ggYWJvdmUgdGhlIG9jZWFuJyxcbiAgICAgICAgJ0dlbmVyYXRlZCBmcm9tIG5hdHVyYWwgaGVhdCBkZWVwIGluc2lkZSB0aGUgRWFydGgnLFxuICAgICAgICAnUmVjb3JkZWQgaW4gdGltZS1zdGFtcGVkIGRhaWx5IHdlYXRoZXIgam91cm5hbHMnLFxuICAgICAgXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgIGV4cGxhbmF0aW9uOiAnZ2VvIChcImVhcnRoXCIpICsgdGhlcm1hbCAoXCJoZWF0XCIpIHJlZmVycyB0byBoZWF0IGVuZXJneSByaXNpbmcgZnJvbSBpbnNpZGUgdGhlIEVhcnRoLicsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAndGVsZScsXG4gICAgcm9vdDogJ3RlbGUnLFxuICAgIG9yaWdpbjogJ0dyZWVrJyxcbiAgICBtZWFuaW5nOiAnZmFyLCBkaXN0YW50JyxcbiAgICBzaXRlTmFtZTogJ0JyYXNzIE9ic2VydmF0b3J5JyxcbiAgICBhY2NlbnRDb2xvcjogMHg5YWIwZmYsXG4gICAgc2hhcmRzOiBbXG4gICAgICB7IGlkOiAndC1yb290JywgdGV4dDogJ3RlbGUnLCBraW5kOiAncm9vdCcsIG1lYW5pbmc6ICdmYXIgLyBkaXN0YW50JyB9LFxuICAgICAgeyBpZDogJ3QtcDEnLCB0ZXh0OiAndW4tJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdub3QnIH0sXG4gICAgICB7IGlkOiAndC1zMScsIHRleHQ6ICctc2NvcGUnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ2luc3RydW1lbnQgZm9yIHZpZXdpbmcnLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0LXMyJywgdGV4dDogJy1ncmFwaCcsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnd3JpdGluZyAvIG1lc3NhZ2UnLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0LXMzJywgdGV4dDogJy1waG9uZScsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnc291bmQgLyB2b2ljZScgfSxcbiAgICAgIHsgaWQ6ICd0LXM0JywgdGV4dDogJy12aXNpb24nLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3NpZ2h0IC8gaW1hZ2UnLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICd0LXM1JywgdGV4dDogJy1pb24nLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ2FjdCBvZicgfSxcbiAgICAgIHsgaWQ6ICd0LXM2JywgdGV4dDogJy10aGVybWFsJywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICdoZWF0JyB9LFxuICAgIF0sXG4gICAgdGFyZ2V0V29yZHM6IFtcbiAgICAgIHtcbiAgICAgICAgd29yZDogJ3RlbGVzY29wZScsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ3RlbGUnLFxuICAgICAgICBzdWZmaXg6ICctc2NvcGUnLFxuICAgICAgICBkZWZpbml0aW9uOiAnQW4gb3B0aWNhbCBpbnN0cnVtZW50IGRlc2lnbmVkIHRvIHZpZXcgZGlzdGFudCBzdGFycyBhbmQgcGxhbmV0cy4nLFxuICAgICAgICBicmVha2Rvd246ICd0ZWxlIChmYXIpICsgLXNjb3BlICh2aWV3aW5nIGluc3RydW1lbnQpJyxcbiAgICAgICAgc3Rhclg6IDAuMjMsXG4gICAgICAgIHN0YXJZOiAwLjQ1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgd29yZDogJ3RlbGVncmFwaCcsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ3RlbGUnLFxuICAgICAgICBzdWZmaXg6ICctZ3JhcGgnLFxuICAgICAgICBkZWZpbml0aW9uOiAnQSBoaXN0b3JpYyBzeXN0ZW0gZm9yIHRyYW5zbWl0dGluZyB3cml0dGVuIG1lc3NhZ2VzIG92ZXIgbG9uZyBkaXN0YW5jZXMuJyxcbiAgICAgICAgYnJlYWtkb3duOiAndGVsZSAoZmFyKSArIC1ncmFwaCAod3JpdGluZyknLFxuICAgICAgICBzdGFyWDogMC41MCxcbiAgICAgICAgc3Rhclk6IDAuMjEsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAndGVsZXBob25lJyxcbiAgICAgICAgcHJlZml4OiBudWxsLFxuICAgICAgICByb290OiAndGVsZScsXG4gICAgICAgIHN1ZmZpeDogJy1waG9uZScsXG4gICAgICAgIGRlZmluaXRpb246ICdBIGRldmljZSB0aGF0IGNhcnJpZXMgc3Bva2VuIHNvdW5kIGFjcm9zcyBhIGdyZWF0IGRpc3RhbmNlLicsXG4gICAgICAgIGJyZWFrZG93bjogJ3RlbGUgKGZhcikgKyAtcGhvbmUgKHNvdW5kL3ZvaWNlKScsXG4gICAgICAgIHN0YXJYOiAwLjc3LFxuICAgICAgICBzdGFyWTogMC40NSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBib251c1dvcmRzOiBbXG4gICAgICB7IHdvcmQ6ICd0ZWxldmlzaW9uJywgcHJlZml4OiBudWxsLCByb290OiAndGVsZScsIHN1ZmZpeDogJy12aXNpb24nLCBkZWZpbml0aW9uOiAnQSBzeXN0ZW0gZm9yIHRyYW5zbWl0dGluZyB2aXN1YWwgaW1hZ2VzIGZyb20gYWZhci4nIH0sXG4gICAgXSxcbiAgICBoZWFkbGluZToge1xuICAgICAgcHVibGljYXRpb246ICdDZWxlc3RpYWwgRGlzcGF0Y2gnLFxuICAgICAgaGVhZGxpbmU6ICdOZXcgb3JiaXRhbCB0ZWxlc2NvcGUgY2FwdHVyZXMgZmFpbnQgc3RhcmxpZ2h0IGZyb20gYSBkaXN0YW50IHNwaXJhbCBnYWxheHkuJyxcbiAgICAgIHRhcmdldFdvcmQ6ICd0ZWxlc2NvcGUnLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICAnQW4gaW5zdHJ1bWVudCBidWlsdCB0byBvYnNlcnZlIGZhcmF3YXkgb2JqZWN0cycsXG4gICAgICAgICdBIHZlc3NlbCBidWlsdCB0byBjYXJyeSBoZWF2eSBjYXJnbyBhY3Jvc3Mgb2NlYW5zJyxcbiAgICAgICAgJ0Egc3Bva2VuIGZvcmVjYXN0IGFubm91bmNlZCBiZWZvcmUgYSBzdG9ybScsXG4gICAgICBdLFxuICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgZXhwbGFuYXRpb246ICd0ZWxlIChcImZhclwiKSArIC1zY29wZSAoXCJpbnN0cnVtZW50IGZvciBsb29raW5nXCIpIG1lYW5zIGEgdG9vbCBmb3Igdmlld2luZyBkaXN0YW50IG9iamVjdHMuJyxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdkaWN0JyxcbiAgICByb290OiAnZGljdCcsXG4gICAgb3JpZ2luOiAnTGF0aW4nLFxuICAgIG1lYW5pbmc6ICdzYXksIHNwZWFrLCBkZWNsYXJlJyxcbiAgICBzaXRlTmFtZTogJ1NjcmliZVx1MjAxOXMgUm90dW5kYScsXG4gICAgYWNjZW50Q29sb3I6IDB4ZThiNTc0LFxuICAgIHNoYXJkczogW1xuICAgICAgeyBpZDogJ2Qtcm9vdCcsIHRleHQ6ICdkaWN0Jywga2luZDogJ3Jvb3QnLCBtZWFuaW5nOiAnc2F5IC8gc3BlYWsnIH0sXG4gICAgICB7IGlkOiAnZC1wMScsIHRleHQ6ICdwcmUtJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdiZWZvcmUnLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdkLXAyJywgdGV4dDogJ2NvbnRyYS0nLCBraW5kOiAncHJlZml4JywgbWVhbmluZzogJ2FnYWluc3QgLyBvcHBvc2l0ZScsIGVuY3J1c3RlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2QtcDMnLCB0ZXh0OiAnZXgtJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdvdXQnIH0sXG4gICAgICB7IGlkOiAnZC1zMScsIHRleHQ6ICctaW9uJywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICdhY3Qgb3Igc3RhdGUgb2YnIH0sXG4gICAgICB7IGlkOiAnZC1zMicsIHRleHQ6ICctaW9uYXJ5Jywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICdjb2xsZWN0aW9uL2Jvb2sgb2YnLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdkLXMzJywgdGV4dDogJy1vcicsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnb25lIHdobycgfSxcbiAgICAgIHsgaWQ6ICdkLXM0JywgdGV4dDogJy1zY29wZScsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAndmlld2luZyB0b29sJyB9LFxuICAgIF0sXG4gICAgdGFyZ2V0V29yZHM6IFtcbiAgICAgIHtcbiAgICAgICAgd29yZDogJ3ByZWRpY3QnLFxuICAgICAgICBwcmVmaXg6ICdwcmUtJyxcbiAgICAgICAgcm9vdDogJ2RpY3QnLFxuICAgICAgICBzdWZmaXg6IG51bGwsXG4gICAgICAgIGRlZmluaXRpb246ICdUbyBzYXkgb3IgZGVjbGFyZSB3aGF0IHdpbGwgaGFwcGVuIGJlZm9yZSBpdCBhY3R1YWxseSBvY2N1cnMuJyxcbiAgICAgICAgYnJlYWtkb3duOiAncHJlLSAoYmVmb3JlKSArIGRpY3QgKHNheSknLFxuICAgICAgICBzdGFyWDogMC4yNCxcbiAgICAgICAgc3Rhclk6IDAuNDUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnY29udHJhZGljdGlvbicsXG4gICAgICAgIHByZWZpeDogJ2NvbnRyYS0nLFxuICAgICAgICByb290OiAnZGljdCcsXG4gICAgICAgIHN1ZmZpeDogJy1pb24nLFxuICAgICAgICBkZWZpbml0aW9uOiAnQSBzdGF0ZW1lbnQgdGhhdCBzcGVha3MgZGlyZWN0bHkgYWdhaW5zdCBvciBvcHBvc2VzIGFub3RoZXIgY2xhaW0uJyxcbiAgICAgICAgYnJlYWtkb3duOiAnY29udHJhLSAoYWdhaW5zdCkgKyBkaWN0IChzcGVhaykgKyAtaW9uIChzdGF0ZSBvZiknLFxuICAgICAgICBzdGFyWDogMC41MCxcbiAgICAgICAgc3Rhclk6IDAuMjIsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAnZGljdGlvbmFyeScsXG4gICAgICAgIHByZWZpeDogbnVsbCxcbiAgICAgICAgcm9vdDogJ2RpY3QnLFxuICAgICAgICBzdWZmaXg6ICctaW9uYXJ5JyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0EgcmVmZXJlbmNlIGJvb2sgdGhhdCBjb2xsZWN0cyBhbmQgZXhwbGFpbnMgc3Bva2VuIGFuZCB3cml0dGVuIHdvcmRzLicsXG4gICAgICAgIGJyZWFrZG93bjogJ2RpY3QgKHNwZWFrL3dvcmRzKSArIC1pb25hcnkgKGNvbGxlY3Rpb24gb2YpJyxcbiAgICAgICAgc3Rhclg6IDAuNzYsXG4gICAgICAgIHN0YXJZOiAwLjQ1LFxuICAgICAgfSxcbiAgICBdLFxuICAgIGJvbnVzV29yZHM6IFtcbiAgICAgIHsgd29yZDogJ3ByZWRpY3Rpb24nLCBwcmVmaXg6ICdwcmUtJywgcm9vdDogJ2RpY3QnLCBzdWZmaXg6ICctaW9uJywgZGVmaW5pdGlvbjogJ0EgZm9yZWNhc3Qgc3Bva2VuIGJlZm9yZSBhbiBldmVudCBoYXBwZW5zLicgfSxcbiAgICAgIHsgd29yZDogJ2NvbnRyYWRpY3QnLCBwcmVmaXg6ICdjb250cmEtJywgcm9vdDogJ2RpY3QnLCBzdWZmaXg6IG51bGwsIGRlZmluaXRpb246ICdUbyBzcGVhayBhZ2FpbnN0IG9yIGRlbnkgYSBzdGF0ZW1lbnQuJyB9LFxuICAgIF0sXG4gICAgaGVhZGxpbmU6IHtcbiAgICAgIHB1YmxpY2F0aW9uOiAnU29sYXIgQWxtYW5hYyBXZWVrbHknLFxuICAgICAgaGVhZGxpbmU6ICdBc3Ryb25vbWVycyBwcmVkaWN0IGEgcmFyZSB0b3RhbCBzb2xhciBlY2xpcHNlIHdpbGwgY3Jvc3MgdGhlIG5vcnRoZXJuIHZhbGxleS4nLFxuICAgICAgdGFyZ2V0V29yZDogJ3ByZWRpY3QnLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICAnVG8gYnVpbGQgYSBzdG9uZSBvYnNlcnZhdG9yeSBvbiBhIGhpbGx0b3AnLFxuICAgICAgICAnVG8gZGVjbGFyZSBhaGVhZCBvZiB0aW1lIHdoYXQgd2lsbCBoYXBwZW4nLFxuICAgICAgICAnVG8gYnJlYWsgYW4gb2xkIHNjaWVudGlmaWMgcmVjb3JkJyxcbiAgICAgIF0sXG4gICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICBleHBsYW5hdGlvbjogJ3ByZS0gKFwiYmVmb3JlXCIpICsgZGljdCAoXCJzYXlcIikgbWVhbnMgdG8gc2F5IG9yIGFubm91bmNlIHNvbWV0aGluZyBiZWZvcmUgaXQgaGFwcGVucy4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3N0cnVjdCcsXG4gICAgcm9vdDogJ3N0cnVjdCcsXG4gICAgb3JpZ2luOiAnTGF0aW4nLFxuICAgIG1lYW5pbmc6ICdidWlsZCcsXG4gICAgc2l0ZU5hbWU6ICdBcmNod2F5IEZvcnVtJyxcbiAgICBhY2NlbnRDb2xvcjogMHhkY2E4NmUsXG4gICAgc2hhcmRzOiBbXG4gICAgICB7IGlkOiAncy1yb290JywgdGV4dDogJ3N0cnVjdCcsIGtpbmQ6ICdyb290JywgbWVhbmluZzogJ2J1aWxkJyB9LFxuICAgICAgeyBpZDogJ3MtcDEnLCB0ZXh0OiAnY29uLScsIGtpbmQ6ICdwcmVmaXgnLCBtZWFuaW5nOiAndG9nZXRoZXIgLyB3aXRoJywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAncy1wMicsIHRleHQ6ICdyZS0nLCBraW5kOiAncHJlZml4JywgbWVhbmluZzogJ2FnYWluIC8gYW5ldycsIGVuY3J1c3RlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3MtcDMnLCB0ZXh0OiAnaW4tJywga2luZDogJ3ByZWZpeCcsIG1lYW5pbmc6ICdpbnRvIC8gd2l0aGluJyB9LFxuICAgICAgeyBpZDogJ3MtcDQnLCB0ZXh0OiAnYW50aS0nLCBraW5kOiAncHJlZml4JywgbWVhbmluZzogJ2FnYWluc3QnIH0sXG4gICAgICB7IGlkOiAncy1zMScsIHRleHQ6ICctaW9uJywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICdhY3Qgb3IgcHJvY2VzcyBvZicgfSxcbiAgICAgIHsgaWQ6ICdzLXMyJywgdGV4dDogJy11cmUnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3Jlc3VsdCAvIGFycmFuZ2VtZW50JywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAncy1zMycsIHRleHQ6ICctb3InLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ3BlcnNvbiB3aG8gZG9lcycgfSxcbiAgICBdLFxuICAgIHRhcmdldFdvcmRzOiBbXG4gICAgICB7XG4gICAgICAgIHdvcmQ6ICdjb25zdHJ1Y3Rpb24nLFxuICAgICAgICBwcmVmaXg6ICdjb24tJyxcbiAgICAgICAgcm9vdDogJ3N0cnVjdCcsXG4gICAgICAgIHN1ZmZpeDogJy1pb24nLFxuICAgICAgICBkZWZpbml0aW9uOiAnVGhlIGFjdCBvciBwcm9jZXNzIG9mIGJ1aWxkaW5nIGEgc3RydWN0dXJlIHRvZ2V0aGVyLicsXG4gICAgICAgIGJyZWFrZG93bjogJ2Nvbi0gKHRvZ2V0aGVyKSArIHN0cnVjdCAoYnVpbGQpICsgLWlvbiAocHJvY2VzcyBvZiknLFxuICAgICAgICBzdGFyWDogMC4yNCxcbiAgICAgICAgc3Rhclk6IDAuNDUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAncmVzdHJ1Y3R1cmUnLFxuICAgICAgICBwcmVmaXg6ICdyZS0nLFxuICAgICAgICByb290OiAnc3RydWN0JyxcbiAgICAgICAgc3VmZml4OiAnLXVyZScsXG4gICAgICAgIGRlZmluaXRpb246ICdUbyBidWlsZCBvciBvcmdhbml6ZSBzb21ldGhpbmcgYWdhaW4gaW4gYSBzdHJvbmdlciBuZXcgZm9ybS4nLFxuICAgICAgICBicmVha2Rvd246ICdyZS0gKGFnYWluKSArIHN0cnVjdCAoYnVpbGQpICsgLXVyZSAoYXJyYW5nZW1lbnQpJyxcbiAgICAgICAgc3Rhclg6IDAuNTAsXG4gICAgICAgIHN0YXJZOiAwLjIxLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgd29yZDogJ2luc3RydWN0b3InLFxuICAgICAgICBwcmVmaXg6ICdpbi0nLFxuICAgICAgICByb290OiAnc3RydWN0JyxcbiAgICAgICAgc3VmZml4OiAnLW9yJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0EgdGVhY2hlciB3aG8gYnVpbGRzIGtub3dsZWRnZSBhbmQgc2tpbGwgaW5zaWRlIGxlYXJuZXJzLicsXG4gICAgICAgIGJyZWFrZG93bjogJ2luLSAod2l0aGluKSArIHN0cnVjdCAoYnVpbGQpICsgLW9yIChwZXJzb24gd2hvKScsXG4gICAgICAgIHN0YXJYOiAwLjc2LFxuICAgICAgICBzdGFyWTogMC40NSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBib251c1dvcmRzOiBbXG4gICAgICB7IHdvcmQ6ICdjb25zdHJ1Y3QnLCBwcmVmaXg6ICdjb24tJywgcm9vdDogJ3N0cnVjdCcsIHN1ZmZpeDogbnVsbCwgZGVmaW5pdGlvbjogJ1RvIGJ1aWxkIG9yIGFzc2VtYmxlLicgfSxcbiAgICAgIHsgd29yZDogJ2luc3RydWN0JywgcHJlZml4OiAnaW4tJywgcm9vdDogJ3N0cnVjdCcsIHN1ZmZpeDogbnVsbCwgZGVmaW5pdGlvbjogJ1RvIHRlYWNoIG9yIGJ1aWxkIHVuZGVyc3RhbmRpbmcuJyB9LFxuICAgICAgeyB3b3JkOiAnaW5zdHJ1Y3Rpb24nLCBwcmVmaXg6ICdpbi0nLCByb290OiAnc3RydWN0Jywgc3VmZml4OiAnLWlvbicsIGRlZmluaXRpb246ICdUaGUgYWN0IG9mIHRlYWNoaW5nIG9yIGd1aWRpbmcuJyB9LFxuICAgICAgeyB3b3JkOiAnc3RydWN0dXJlJywgcHJlZml4OiBudWxsLCByb290OiAnc3RydWN0Jywgc3VmZml4OiAnLXVyZScsIGRlZmluaXRpb246ICdTb21ldGhpbmcgYnVpbHQgb3IgYXJyYW5nZWQgaW4gYSBkZWZpbml0ZSBwYXR0ZXJuLicgfSxcbiAgICAgIHsgd29yZDogJ3JlY29uc3RydWN0JywgcHJlZml4OiAncmUtJywgcm9vdDogJ3N0cnVjdCcsIHN1ZmZpeDogbnVsbCwgZGVmaW5pdGlvbjogJ1RvIGJ1aWxkIGFnYWluLicgfSxcbiAgICBdLFxuICAgIGhlYWRsaW5lOiB7XG4gICAgICBwdWJsaWNhdGlvbjogJ0NpdmljIEVuZ2luZWVyaW5nIEhlcmFsZCcsXG4gICAgICBoZWFkbGluZTogJ0VuZ2luZWVycyByZXN0cnVjdHVyZSB0aGUgY2VudHVyeS1vbGQgc3RvbmUgdmlhZHVjdCB0byB3aXRoc3RhbmQgd2ludGVyIHF1YWtlcy4nLFxuICAgICAgdGFyZ2V0V29yZDogJ3Jlc3RydWN0dXJlJyxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgJ1RvIGNhcnJ5IHN0b25lcyBhd2F5IGZyb20gYSBjb2xsYXBzZWQgYnJpZGdlJyxcbiAgICAgICAgJ1RvIGJ1aWxkIG9yIG9yZ2FuaXplIGFnYWluIGluIGEgbmV3IHdheScsXG4gICAgICAgICdUbyByZWNvcmQgdGhlIGV4YWN0IGRhdGUgYSBicmlkZ2Ugb3BlbmVkJyxcbiAgICAgIF0sXG4gICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICBleHBsYW5hdGlvbjogJ3JlLSAoXCJhZ2FpblwiKSArIHN0cnVjdCAoXCJidWlsZFwiKSArIC11cmUgKFwiZm9ybVwiKSBtZWFucyB0byBidWlsZCBvciBvcmdhbml6ZSBhZ2Fpbi4nLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3BvcnQnLFxuICAgIHJvb3Q6ICdwb3J0JyxcbiAgICBvcmlnaW46ICdMYXRpbicsXG4gICAgbWVhbmluZzogJ2NhcnJ5JyxcbiAgICBzaXRlTmFtZTogJ0hhcmJvciBBcmNoaXZlJyxcbiAgICBhY2NlbnRDb2xvcjogMHg3YmM3ZDksXG4gICAgc2hhcmRzOiBbXG4gICAgICB7IGlkOiAncC1yb290JywgdGV4dDogJ3BvcnQnLCBraW5kOiAncm9vdCcsIG1lYW5pbmc6ICdjYXJyeScgfSxcbiAgICAgIHsgaWQ6ICdwLXAxJywgdGV4dDogJ3RyYW5zLScsIGtpbmQ6ICdwcmVmaXgnLCBtZWFuaW5nOiAnYWNyb3NzJywgZW5jcnVzdGVkOiB0cnVlIH0sXG4gICAgICB7IGlkOiAncC1wMicsIHRleHQ6ICdleC0nLCBraW5kOiAncHJlZml4JywgbWVhbmluZzogJ291dCAvIGF3YXknLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdwLXAzJywgdGV4dDogJ2ltLScsIGtpbmQ6ICdwcmVmaXgnLCBtZWFuaW5nOiAnaW50byAvIGluJyB9LFxuICAgICAgeyBpZDogJ3AtczEnLCB0ZXh0OiAnLWFibGUnLCBraW5kOiAnc3VmZml4JywgbWVhbmluZzogJ2FibGUgdG8gYmUnLCBlbmNydXN0ZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdwLXMyJywgdGV4dDogJy1lcicsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnb25lIHdobycgfSxcbiAgICAgIHsgaWQ6ICdwLXMzJywgdGV4dDogJy1hdGlvbicsIGtpbmQ6ICdzdWZmaXgnLCBtZWFuaW5nOiAnYWN0IG9yIHN5c3RlbSBvZicgfSxcbiAgICAgIHsgaWQ6ICdwLXM0JywgdGV4dDogJy1sb2d5Jywga2luZDogJ3N1ZmZpeCcsIG1lYW5pbmc6ICdzdHVkeSBvZicgfSxcbiAgICBdLFxuICAgIHRhcmdldFdvcmRzOiBbXG4gICAgICB7XG4gICAgICAgIHdvcmQ6ICd0cmFuc3BvcnQnLFxuICAgICAgICBwcmVmaXg6ICd0cmFucy0nLFxuICAgICAgICByb290OiAncG9ydCcsXG4gICAgICAgIHN1ZmZpeDogbnVsbCxcbiAgICAgICAgZGVmaW5pdGlvbjogJ1RvIGNhcnJ5IHBlb3BsZSBvciBnb29kcyBhY3Jvc3MgZnJvbSBvbmUgcGxhY2UgdG8gYW5vdGhlci4nLFxuICAgICAgICBicmVha2Rvd246ICd0cmFucy0gKGFjcm9zcykgKyBwb3J0IChjYXJyeSknLFxuICAgICAgICBzdGFyWDogMC4yNCxcbiAgICAgICAgc3Rhclk6IDAuNDUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB3b3JkOiAncG9ydGFibGUnLFxuICAgICAgICBwcmVmaXg6IG51bGwsXG4gICAgICAgIHJvb3Q6ICdwb3J0JyxcbiAgICAgICAgc3VmZml4OiAnLWFibGUnLFxuICAgICAgICBkZWZpbml0aW9uOiAnTGlnaHQgYW5kIGNvbXBhY3QgZW5vdWdoIHRvIGJlIGNhcnJpZWQgZWFzaWx5LicsXG4gICAgICAgIGJyZWFrZG93bjogJ3BvcnQgKGNhcnJ5KSArIC1hYmxlIChhYmxlIHRvIGJlKScsXG4gICAgICAgIHN0YXJYOiAwLjUwLFxuICAgICAgICBzdGFyWTogMC4yMixcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHdvcmQ6ICdleHBvcnRlcicsXG4gICAgICAgIHByZWZpeDogJ2V4LScsXG4gICAgICAgIHJvb3Q6ICdwb3J0JyxcbiAgICAgICAgc3VmZml4OiAnLWVyJyxcbiAgICAgICAgZGVmaW5pdGlvbjogJ0EgbWVyY2hhbnQgb3IgbmF0aW9uIHRoYXQgY2FycmllcyBhbmQgc2VuZHMgZ29vZHMgb3V0IHRvIG90aGVyIGxhbmRzLicsXG4gICAgICAgIGJyZWFrZG93bjogJ2V4LSAob3V0KSArIHBvcnQgKGNhcnJ5KSArIC1lciAob25lIHdobyknLFxuICAgICAgICBzdGFyWDogMC43NixcbiAgICAgICAgc3Rhclk6IDAuNDUsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYm9udXNXb3JkczogW1xuICAgICAgeyB3b3JkOiAnZXhwb3J0JywgcHJlZml4OiAnZXgtJywgcm9vdDogJ3BvcnQnLCBzdWZmaXg6IG51bGwsIGRlZmluaXRpb246ICdUbyBjYXJyeSBvciBzZW5kIGdvb2RzIG91dCB0byBhbm90aGVyIGNvdW50cnkuJyB9LFxuICAgICAgeyB3b3JkOiAnaW1wb3J0JywgcHJlZml4OiAnaW0tJywgcm9vdDogJ3BvcnQnLCBzdWZmaXg6IG51bGwsIGRlZmluaXRpb246ICdUbyBjYXJyeSBvciBicmluZyBnb29kcyBpbnRvIGEgY291bnRyeS4nIH0sXG4gICAgICB7IHdvcmQ6ICdpbXBvcnRlcicsIHByZWZpeDogJ2ltLScsIHJvb3Q6ICdwb3J0Jywgc3VmZml4OiAnLWVyJywgZGVmaW5pdGlvbjogJ09uZSB3aG8gYnJpbmdzIGdvb2RzIGluIGZyb20gYWJyb2FkLicgfSxcbiAgICAgIHsgd29yZDogJ3RyYW5zcG9ydGF0aW9uJywgcHJlZml4OiAndHJhbnMtJywgcm9vdDogJ3BvcnQnLCBzdWZmaXg6ICctYXRpb24nLCBkZWZpbml0aW9uOiAnVGhlIHN5c3RlbSBvZiBjYXJyeWluZyBnb29kcyBvciBwZW9wbGUgYWNyb3NzIGRpc3RhbmNlcy4nIH0sXG4gICAgXSxcbiAgICBoZWFkbGluZToge1xuICAgICAgcHVibGljYXRpb246ICdFeHBlZGl0aW9uIEZpZWxkIEpvdXJuYWwnLFxuICAgICAgaGVhZGxpbmU6ICdQb3J0YWJsZSBzb2xhciBzdGlsbHMgYWxsb3cgZGVzZXJ0IGFyY2hlb2xvZ2lzdHMgdG8gdHJhdmVsIG1pbGVzIGZyb20gYmFzZSBjYW1wLicsXG4gICAgICB0YXJnZXRXb3JkOiAnUG9ydGFibGUnLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICAnQWJsZSB0byBiZSBjYXJyaWVkIGVhc2lseSBmcm9tIHBsYWNlIHRvIHBsYWNlJyxcbiAgICAgICAgJ1Bvd2VyZWQgYnkgdW5kZXJncm91bmQgZWFydGggaGVhdCcsXG4gICAgICAgICdTcG9rZW4gYWxvdWQgaW4gbXVsdGlwbGUgYW5jaWVudCBsYW5ndWFnZXMnLFxuICAgICAgXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgIGV4cGxhbmF0aW9uOiAncG9ydCAoXCJjYXJyeVwiKSArIC1hYmxlIChcImFibGUgdG8gYmVcIikgbWVhbnMgYWJsZSB0byBiZSBjYXJyaWVkIGVhc2lseS4nLFxuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gc3ludGhlc2l6ZUJvZ3VzV29yZChcbiAgcHJlZml4OiBzdHJpbmcgfCBudWxsLFxuICByb290OiBzdHJpbmcgfCBudWxsLFxuICBzdWZmaXg6IHN0cmluZyB8IG51bGwsXG4pOiBzdHJpbmcge1xuICBjb25zdCBjbGVhbiA9IChzOiBzdHJpbmcgfCBudWxsKSA9PiAocyA/IHMucmVwbGFjZSgvXi18LSQvZywgJycpIDogJycpO1xuICByZXR1cm4gYCR7Y2xlYW4ocHJlZml4KX0ke2NsZWFuKHJvb3QpfSR7Y2xlYW4oc3VmZml4KX1gLnRvVXBwZXJDYXNlKCk7XG59XG4iLCAiaW1wb3J0IHsgYXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERJR19TSVRFUyB9IGZyb20gJy4vZGF0YS9yb290c0RhdGEnO1xuaW1wb3J0IHsgZ2FtZUJ1cyB9IGZyb20gJy4vZXZlbnRzJztcbmltcG9ydCB0eXBlIHsgRGlnU2l0ZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRGlnU2l0ZVNjZW5lJztcbmltcG9ydCB0eXBlIHsgRGlnU2l0ZUNvbmZpZywgR2FtZVN0YXRlU25hcHNob3QsIFRvb2xNb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBNdXNldW1VSUNvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBEaWdTaXRlU2NlbmU7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSBodWRSb290UGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm9vdC1waWxsJykhO1xuICBwcml2YXRlIGh1ZFNpdGVMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2l0ZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSBodWRDb25zdGVsbGF0aW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY29uc3RlbGxhdGlvbnMnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGh1ZExpdmVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1saXZlcycpITtcblxuICBwcml2YXRlIGJ0bkd1aWRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ndWlkZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvb2xTbG90ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Rvb2wtc2xvdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRvb2xDaGlzZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9vbC1jaGlzZWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0b29sQ29tcGFzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b29sLWNvbXBhc3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Gb3JnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZm9yZ2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0QmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvYXN0LWJhbm5lcicpITtcblxuICBwcml2YXRlIHNjcmVlblRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmVlbi10aXRsZScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Db250aW51ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY29udGludWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMtaGludCcpITtcblxuICBwcml2YXRlIG1vZGFsSGVhZGxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtaGVhZGxpbmUnKSE7XG4gIHByaXZhdGUgaGVhZGxpbmVQdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVhZGxpbmUtcHViJykhO1xuICBwcml2YXRlIGhlYWRsaW5lUm9vdEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlYWRsaW5lLXJvb3QtYmFkZ2UnKSE7XG4gIHByaXZhdGUgaGVhZGxpbmVUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlYWRsaW5lLXRleHQnKSE7XG4gIHByaXZhdGUgaGVhZGxpbmVDaG9pY2VzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlYWRsaW5lLWNob2ljZXMnKSE7XG4gIHByaXZhdGUgaGVhZGxpbmVGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoZWFkbGluZS1mZWVkYmFjaycpITtcbiAgcHJpdmF0ZSBidG5IZWFkbGluZU5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlYWRsaW5lLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG1vZGFsR3VpZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtZ3VpZGUnKSE7XG4gIHByaXZhdGUgZ3VpZGVHcmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2d1aWRlLWdyaWQnKSE7XG4gIHByaXZhdGUgYnRuR3VpZGVDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZ3VpZGUtY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHNjcmVlbkVuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY3JlZW4tZW5kJykhO1xuICBwcml2YXRlIGVuZEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhO1xuICBwcml2YXRlIGVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgcHJpdmF0ZSBlbmRTdWJ0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc3VidGl0bGUnKSE7XG4gIHByaXZhdGUgZW5kU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykhO1xuICBwcml2YXRlIGVuZENvbnN0ZWxsYXRpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1jb25zdGVsbGF0aW9ucycpITtcbiAgcHJpdmF0ZSBlbmRIZWFkbGluZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWhlYWRsaW5lcycpITtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IERpZ1NpdGVTY2VuZSkge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZURldmljZUhpbnQoKTtcbiAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIYXNTYXZlZFByb2dyZXNzKGhhc1NhdmU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFoYXNTYXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlSGludCgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLnRpdGxlSGludC50ZXh0Q29udGVudCA9IGlzQ29hcnNlXG4gICAgICA/ICdUYXAgRXRjaCBDaGlzZWwgb24gZW5jcnVzdGVkIHRhYmxldHMgXHUyMDIyIFRhcCBvciBkcmFnIHNoYXJkcyB0byB0aGUgQW52aWwgXHUyMDIyIFRhcCBGb3JnZSBXb3JkJ1xuICAgICAgOiAnVXNlIEV0Y2ggQ2hpc2VsICgyKSBvbiBlbmNydXN0ZWQgdGFibGV0cyBcdTIwMjIgQ2xpY2sgb3IgZHJhZyBzaGFyZHMgdG8gdGhlIEFudmlsIFx1MjAyMiBGb3JnZSBXb3JkIChFbnRlciknO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIC8vIEdhdGUgc3RhcnQgYnV0dG9ucyB1bnRpbCBzY2VuZSBpcyByZWFkeVxuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuYnRuQ29udGludWUuZGlzYWJsZWQgPSB0cnVlO1xuXG4gICAgZ2FtZUJ1cy5vbignc2NlbmU6cmVhZHknLCAoKSA9PiB7XG4gICAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgICB0aGlzLmJ0bkNvbnRpbnVlLmRpc2FibGVkID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY3JlZW5UaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NyZWVuRW5kLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5zdGFydE5ld0V4cGVkaXRpb24oKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQ29udGludWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjcmVlblRpdGxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY3JlZW5FbmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLmNvbnRpbnVlRXhwZWRpdGlvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY3JlZW5FbmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3RXhwZWRpdGlvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50b29sU2xvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuc2VsZWN0VG9vbCgnc2xvdCcpKTtcbiAgICB0aGlzLnRvb2xDaGlzZWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLnNlbGVjdFRvb2woJ2NoaXNlbCcpKTtcbiAgICB0aGlzLnRvb2xDb21wYXNzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS50cmlnZ2VyQ29tcGFzc1Rvb2woKSk7XG4gICAgdGhpcy5idG5DbGVhci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuY2xlYXJBbnZpbCgpKTtcbiAgICB0aGlzLmJ0bkZvcmdlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5mb3JnZUN1cnJlbnRBbnZpbCgpKTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3luY011dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5HdWlkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgICB0aGlzLm9wZW5GaWVsZEd1aWRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkd1aWRlQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBhdWRpby5wbGF5U2Z4KCdjbGljaycpO1xuICAgICAgdGhpcy5tb2RhbEd1aWRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5IZWFkbGluZU5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm1vZGFsSGVhZGxpbmUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLmZpbmlzaEhlYWRsaW5lTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIGdhbWVCdXMub24oJ3N0YXRlOmNoYW5nZWQnLCAoc25hcCkgPT4gdGhpcy5yZW5kZXJTdGF0ZShzbmFwKSk7XG4gICAgZ2FtZUJ1cy5vbigndG9hc3Q6c2hvdycsIChwYXlsb2FkKSA9PiB0aGlzLnNob3dUb2FzdChwYXlsb2FkLm1lc3NhZ2UsIHBheWxvYWQudG9uZSA/PyAnaW5mbycsIHBheWxvYWQuZHVyYXRpb25NcyA/PyAyODAwKSk7XG4gICAgZ2FtZUJ1cy5vbigndG9vbDpwdWxzZScsIChtb2RlKSA9PiB0aGlzLnB1bHNlVG9vbChtb2RlKSk7XG4gICAgZ2FtZUJ1cy5vbignaGVhZGxpbmU6b3BlbicsIChzaXRlKSA9PiB0aGlzLm9wZW5IZWFkbGluZU1vZGFsKHNpdGUpKTtcbiAgICBnYW1lQnVzLm9uKCdlbmQ6c2hvdycsIChwYXlsb2FkKSA9PiB0aGlzLnNob3dFbmRTY3JlZW4ocGF5bG9hZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdGF0ZShzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IGluR2FtZSA9IHNuYXAuc2NyZWVuID09PSAncGxheWluZycgfHwgc25hcC5zY3JlZW4gPT09ICdoZWFkbGluZSc7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWluR2FtZSk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJyk7XG5cbiAgICB0aGlzLmh1ZFJvb3RQaWxsLnRleHRDb250ZW50ID0gc25hcC5hY3RpdmVSb290LnRvVXBwZXJDYXNlKCk7XG4gICAgdGhpcy5odWRTaXRlTGFiZWwudGV4dENvbnRlbnQgPSBgU2l0ZSAke3NuYXAuc2l0ZUluZGV4ICsgMX0vJHtESUdfU0lURVMubGVuZ3RofWA7XG4gICAgdGhpcy5odWRDb25zdGVsbGF0aW9ucy50ZXh0Q29udGVudCA9IGAke3NuYXAuY29uc3RlbGxhdGlvbnNDb21wbGV0ZWR9LyR7RElHX1NJVEVTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG5cbiAgICAvLyBJbnRlZ3JpdHkgaGVhcnRzXG4gICAgbGV0IGhlYXJ0c0h0bWwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgaGVhcnRzSHRtbCArPSBgPHNwYW4gY2xhc3M9XCJoZWFydC1waXAgJHtpIDwgc25hcC5saXZlcyA/ICcnIDogJ2xvc3QnfVwiPlx1MjY2Njwvc3Bhbj5gO1xuICAgIH1cbiAgICB0aGlzLmh1ZExpdmVzLmlubmVySFRNTCA9IGhlYXJ0c0h0bWw7XG5cbiAgICAvLyBUb29sIGFjdGl2ZSBoaWdobGlnaHRzXG4gICAgdGhpcy50b29sU2xvdC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnRvb2xNb2RlID09PSAnc2xvdCcpO1xuICAgIHRoaXMudG9vbENoaXNlbC5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnRvb2xNb2RlID09PSAnY2hpc2VsJyk7XG4gICAgdGhpcy50b29sQ29tcGFzcy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnRvb2xNb2RlID09PSAnY29tcGFzcycpO1xuXG4gICAgLy8gRm9yZ2UgYnV0dG9uIGVuYWJsZWQgd2hlbiByb290ICsgYXQgbGVhc3Qgb25lIGFmZml4IGFyZSBzbG90dGVkXG4gICAgY29uc3QgY2FuRm9yZ2UgPSBCb29sZWFuKHNuYXAuc2xvdHRlZC5yb290ICYmIChzbmFwLnNsb3R0ZWQucHJlZml4IHx8IHNuYXAuc2xvdHRlZC5zdWZmaXgpKTtcbiAgICB0aGlzLmJ0bkZvcmdlLmRpc2FibGVkID0gIWNhbkZvcmdlO1xuICB9XG5cbiAgcHJpdmF0ZSBwdWxzZVRvb2wobW9kZTogVG9vbE1vZGUpOiB2b2lkIHtcbiAgICBjb25zdCBidG4gPSBtb2RlID09PSAnY2hpc2VsJyA/IHRoaXMudG9vbENoaXNlbCA6IG1vZGUgPT09ICdjb21wYXNzJyA/IHRoaXMudG9vbENvbXBhc3MgOiB0aGlzLnRvb2xTbG90O1xuICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdwdWxzZS1hdHRlbnRpb24nKTtcbiAgICB2b2lkIGJ0bi5vZmZzZXRXaWR0aDtcbiAgICBidG4uY2xhc3NMaXN0LmFkZCgncHVsc2UtYXR0ZW50aW9uJyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIHRvbmU6ICdpbmZvJyB8ICdzdWNjZXNzJyB8ICdkYW5nZXInLCBkdXJhdGlvbk1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0QmFubmVyLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7dG9uZSA9PT0gJ2luZm8nID8gJycgOiB0b25lfWA7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkhlYWRsaW5lTW9kYWwoc2l0ZTogRGlnU2l0ZUNvbmZpZyk6IHZvaWQge1xuICAgIGNvbnN0IGhsID0gc2l0ZS5oZWFkbGluZTtcbiAgICB0aGlzLmhlYWRsaW5lUHViLnRleHRDb250ZW50ID0gaGwucHVibGljYXRpb247XG4gICAgdGhpcy5oZWFkbGluZVJvb3RCYWRnZS50ZXh0Q29udGVudCA9IGBST09UOiAke3NpdGUucm9vdC50b1VwcGVyQ2FzZSgpfSAoJHtzaXRlLm1lYW5pbmd9KWA7XG5cbiAgICAvLyBIaWdobGlnaHQgdGFyZ2V0IHdvcmQgY2xlYW5seSBpbiB0aGUgaGVhZGxpbmVcbiAgICBjb25zdCBlc2NhcGVkID0gaGwudGFyZ2V0V29yZC5yZXBsYWNlKC9bLiorP14ke30oKXxbXFxdXFxcXF0vZywgJ1xcXFwkJicpO1xuICAgIGNvbnN0IHJlZ2V4ID0gbmV3IFJlZ0V4cChgKCR7ZXNjYXBlZH0pYCwgJ2knKTtcbiAgICB0aGlzLmhlYWRsaW5lVGV4dC5pbm5lckhUTUwgPSBobC5oZWFkbGluZS5yZXBsYWNlKHJlZ2V4LCAnPHNwYW4gY2xhc3M9XCJkaXNwYXRjaC1oaWdobGlnaHRcIj4kMTwvc3Bhbj4nKTtcblxuICAgIHRoaXMuaGVhZGxpbmVGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJ0bkhlYWRsaW5lTmV4dC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmhlYWRsaW5lQ2hvaWNlcy5pbm5lckhUTUwgPSAnJztcblxuICAgIGxldCBhbnN3ZXJlZCA9IGZhbHNlO1xuICAgIGhsLmNob2ljZXMuZm9yRWFjaCgoY2hvaWNlVGV4dCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2Nob2ljZS1idG4nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gY2hvaWNlVGV4dDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGFuc3dlcmVkKSByZXR1cm47XG4gICAgICAgIGFuc3dlcmVkID0gdHJ1ZTtcbiAgICAgICAgY29uc3QgaXNDb3JyZWN0ID0gaWR4ID09PSBobC5jb3JyZWN0SW5kZXg7XG4gICAgICAgIGNvbnN0IGFsbEJ0bnMgPSBBcnJheS5mcm9tKHRoaXMuaGVhZGxpbmVDaG9pY2VzLnF1ZXJ5U2VsZWN0b3JBbGwoJ2J1dHRvbicpKTtcbiAgICAgICAgYWxsQnRucy5mb3JFYWNoKChiLCBiSWR4KSA9PiB7XG4gICAgICAgICAgYi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICAgICAgaWYgKGJJZHggPT09IGhsLmNvcnJlY3RJbmRleCkgYi5jbGFzc0xpc3QuYWRkKCdjb3JyZWN0Jyk7XG4gICAgICAgICAgZWxzZSBpZiAoYklkeCA9PT0gaWR4ICYmICFpc0NvcnJlY3QpIGIuY2xhc3NMaXN0LmFkZCgnd3JvbmcnKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgdGhpcy5zY2VuZS5yZXNvbHZlSGVhZGxpbmVSZXN1bHQoaXNDb3JyZWN0KTtcbiAgICAgICAgdGhpcy5oZWFkbGluZUZlZWRiYWNrLmlubmVySFRNTCA9IGA8c3Ryb25nPiR7aXNDb3JyZWN0ID8gJ0RlY29kZWQhICgrMjUwIHB0cyknIDogJ0Nsb3NlIFx1MjAxNCBjaGVjayB0aGUgcm9vdCBjbHVlOid9PC9zdHJvbmc+ICR7aGwuZXhwbGFuYXRpb259YDtcbiAgICAgICAgdGhpcy5oZWFkbGluZUZlZWRiYWNrLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmJ0bkhlYWRsaW5lTmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5oZWFkbGluZUNob2ljZXMuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kYWxIZWFkbGluZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgb3BlbkZpZWxkR3VpZGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IHRoaXMuc2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgIGNvbnN0IGNvbXBsZXRlZCA9IHRoaXMuc2NlbmUuZ2V0Q29tcGxldGVkU2l0ZUlkcygpO1xuICAgIHRoaXMuZ3VpZGVHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgRElHX1NJVEVTLmZvckVhY2goKHNpdGUsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgZm91bmQgPSB0aGlzLnNjZW5lLmdldEZvdW5kV29yZHMoc2l0ZS5pZCk7XG4gICAgICBjb25zdCBpc0RvbmUgPSBjb21wbGV0ZWQuaGFzKHNpdGUuaWQpO1xuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY2FyZC5jbGFzc05hbWUgPSBgZ3VpZGUtY2FyZCAke2lzRG9uZSA/ICdjb21wbGV0ZWQnIDogJyd9ICR7aWR4ID09PSBzbmFwLnNpdGVJbmRleCA/ICdhY3RpdmUtc2l0ZScgOiAnJ31gO1xuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1jYXJkLWhlYWRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImd1aWRlLXJvb3RcIj4ke3NpdGUucm9vdH08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJndWlkZS1vcmlnaW5cIj4ke3NpdGUub3JpZ2lufSBcdTIwMjIgJHtmb3VuZC5sZW5ndGh9LyR7c2l0ZS50YXJnZXRXb3Jkcy5sZW5ndGh9IFx1MjYwNTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS1tZWFuaW5nXCI+TWVhbmluZzogPHN0cm9uZz5cIiR7c2l0ZS5tZWFuaW5nfVwiPC9zdHJvbmc+PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJndWlkZS13b3Jkc1wiPiR7Zm91bmQubGVuZ3RoID4gMCA/IGZvdW5kLmpvaW4oJywgJykgOiAnTm90IHlldCBleGNhdmF0ZWQnfTwvZGl2PlxuICAgICAgYDtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMubW9kYWxHdWlkZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5zY2VuZS5vcGVuU2l0ZShpZHgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmd1aWRlR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9KTtcblxuICAgIHRoaXMubW9kYWxHdWlkZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd0VuZFNjcmVlbihwYXlsb2FkOiB7IHZpY3Rvcnk6IGJvb2xlYW47IHNjb3JlOiBudW1iZXI7IGNvbnN0ZWxsYXRpb25zOiBudW1iZXI7IGhlYWRsaW5lczogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsSGVhZGxpbmUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbEd1aWRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW5kS2lja2VyLnRleHRDb250ZW50ID0gcGF5bG9hZC52aWN0b3J5ID8gJ0V4cGVkaXRpb24gQ29tcGxldGUnIDogJ0NvbnN0ZWxsYXRpb24gQ29sbGFwc2VkJztcbiAgICB0aGlzLmVuZFRpdGxlLnRleHRDb250ZW50ID0gcGF5bG9hZC52aWN0b3J5ID8gJ01hc3RlciBFdHltb2xvZ2lzdCEnIDogJ0V4cGVkaXRpb24gSW50ZXJydXB0ZWQnO1xuICAgIHRoaXMuZW5kU3VidGl0bGUudGV4dENvbnRlbnQgPSBwYXlsb2FkLnZpY3RvcnlcbiAgICAgID8gJ1lvdSByZWNvbnN0cnVjdGVkIGFsbCA4IEdyZWVrICYgTGF0aW4gcm9vdCBjb25zdGVsbGF0aW9ucyBhbmQgZGVjb2RlZCBldmVyeSBtdXNldW0gZGlzcGF0Y2ghJ1xuICAgICAgOiAnUmVwZWF0ZWQgdW5zdGFibGUgcm9vdCBtaXh1cHMgZHJhaW5lZCB5b3VyIGV4cGVkaXRpb24gaW50ZWdyaXR5LiBSZWFkeSB0byBleGNhdmF0ZSBhZ2Fpbj8nO1xuICAgIHRoaXMuZW5kU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcocGF5bG9hZC5zY29yZSk7XG4gICAgdGhpcy5lbmRDb25zdGVsbGF0aW9ucy50ZXh0Q29udGVudCA9IGAke3BheWxvYWQuY29uc3RlbGxhdGlvbnN9LyR7RElHX1NJVEVTLmxlbmd0aH1gO1xuICAgIHRoaXMuZW5kSGVhZGxpbmVzLnRleHRDb250ZW50ID0gYCR7cGF5bG9hZC5oZWFkbGluZXN9LyR7RElHX1NJVEVTLmxlbmd0aH1gO1xuICAgIHRoaXMuc2NyZWVuRW5kLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IGF1ZGlvLmlzTXV0ZWQoKSA/ICdTb3VuZCBPZmYnIDogJ1NvdW5kIE9uJztcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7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QUFTO0FBQUEsTUFDN0M7QUFBQSxJQUNGLENBQUM7QUFFRDtBQUFBLE1BQ0UsTUFBTTtBQUNKLGNBQU0sT0FBTyxTQUFTLGlCQUFpQjtBQUN2QyxlQUFPO0FBQUEsVUFDTCxZQUFZLEtBQUs7QUFBQSxVQUNqQixhQUFhLFNBQVMsV0FBVztBQUFBLFFBQ25DO0FBQUEsTUFDRjtBQUFBLE1BQ0EsRUFBRSxZQUFZLEtBQU07QUFBQSxJQUN0QjtBQUdBLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxTQUFTLGlCQUFpQjtBQUFBLE1BQ25DO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGlCQUFTLElBQUksT0FBTztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxRQUFRO0FBQ04saUJBQVMsVUFBVSxJQUFJO0FBQUEsTUFDekI7QUFBQSxNQUNBLFNBQVM7QUFDUCxpQkFBUyxVQUFVLEtBQUs7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGNBQU0sVUFBVSxTQUFTLGVBQWUsY0FBYztBQUN0RCxpQkFBUyxVQUFVLElBQUksUUFBUTtBQUMvQixpQkFBUyxtQkFBbUI7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsV0FBVyxNQUFnQjtBQUN6QixpQkFBUyxXQUFXLElBQUk7QUFBQSxNQUMxQjtBQUFBLE1BQ0Esb0JBQW9CO0FBQ2xCLGlCQUFTLGtCQUFrQjtBQUFBLE1BQzdCO0FBQUEsTUFDQSxhQUFhO0FBQ1gsaUJBQVMsV0FBVztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxTQUFTLE9BQWU7QUFDdEIsaUJBQVMsU0FBUyxLQUFLO0FBQUEsTUFDekI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
