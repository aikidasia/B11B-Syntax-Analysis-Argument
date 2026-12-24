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

  // ../tmp/pf-build-phaser-shim-rA4dPK/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-rA4dPK/phaser-global-shim.cjs"(exports, module) {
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
  var SFX_URLS = {
    tick: "assets/audio/sfx_tick.wav",
    page_turn: "assets/audio/sfx_page_turn.wav",
    highlight: "assets/audio/sfx_highlight.wav",
    shelf_thud: "assets/audio/sfx_shelf_thud.wav",
    cat_meow: "assets/audio/sfx_cat_meow.wav",
    streak: "assets/audio/sfx_streak.wav",
    error: "assets/audio/sfx_error.wav",
    magnet: "assets/audio/sfx_magnet.wav",
    gate_switch: "assets/audio/sfx_gate_switch.wav"
  };
  var BGM_URL = "assets/audio/bookshop_bgm.mp3";
  var BookshopAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "curators_rail_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: BGM_URL,
        ...SFX_URLS
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      if (!next && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenes/BookshopScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/books.ts
  var GENRES = [
    {
      id: "memoir",
      name: "Memoir",
      shortName: "Memoir",
      keyNumber: 1,
      accentHex: 11024971,
      accentCss: "#a83a4b",
      row: "top",
      col: 0,
      hallmark: "First-person lived memories & personal reflection"
    },
    {
      id: "allegory",
      name: "Allegory",
      shortName: "Allegory",
      keyNumber: 2,
      accentHex: 7293852,
      accentCss: "#6f4b9c",
      row: "top",
      col: 1,
      hallmark: "Symbolic characters & settings standing for deeper truths"
    },
    {
      id: "satire",
      name: "Satire",
      shortName: "Satire",
      keyNumber: 3,
      accentHex: 13204254,
      accentCss: "#c97b1e",
      row: "top",
      col: 2,
      hallmark: "Exaggerated irony & humor critiquing folly"
    },
    {
      id: "editorial",
      name: "Editorial",
      shortName: "Editorial",
      keyNumber: 4,
      accentHex: 2911832,
      accentCss: "#2c6e58",
      row: "bottom",
      col: 0,
      hallmark: "Persuasive civic opinion backed by reasons & calls to action"
    },
    {
      id: "technical_manual",
      name: "Technical Manual",
      shortName: "Tech Manual",
      keyNumber: 5,
      accentHex: 3497085,
      accentCss: "#355c7d",
      row: "bottom",
      col: 1,
      hallmark: "Step-by-step instructions, tolerances & safety specs"
    },
    {
      id: "biography",
      name: "Biography",
      shortName: "Biography",
      keyNumber: 6,
      accentHex: 10375979,
      accentCss: "#9e532b",
      row: "bottom",
      col: 2,
      hallmark: "Third-person researched account of another person\u2019s life"
    }
  ];
  var GENRE_MAP = Object.fromEntries(
    GENRES.map((g) => [g.id, g])
  );
  var BOOK_LIBRARY = [
    // ======================== MEMOIR ========================
    {
      id: "mem-1",
      title: "Salt on the Porch Steps",
      author: "Clara Holloway",
      genre: "memoir",
      tier: 1,
      coverKey: "book_burgundy",
      excerpt: "Every July of my childhood, I sat on my grandmother\u2019s creaking porch listening to freight trains rattle past the orchard. Looking back now, I realize those humid evenings taught me how to wait without impatience. My grandfather would hand me a chipped mug of cider and ask what I had noticed that day. Even decades later, the scent of warm cedar still pulls me straight back to that wooden bench.",
      clues: [
        { id: "c1", phrase: "my childhood", label: "1st-person memory" },
        { id: "c2", phrase: "Looking back now, I realize", label: "Personal reflection" }
      ]
    },
    {
      id: "mem-2",
      title: "Notes from the Practice Room",
      author: "Devon Alvarez",
      genre: "memoir",
      tier: 1,
      coverKey: "book_emerald",
      excerpt: "When I first carried my borrowed cello up the school stairwell, the case bumped every concrete step. My fingers ached after twenty minutes, and I nearly quit before October ended. What changed my mind was the afternoon I finally played a clean scale without glancing at the tape marks. That small victory stayed with me long after I left middle school behind.",
      clues: [
        { id: "c1", phrase: "When I first carried", label: "1st-person experience" },
        { id: "c2", phrase: "stayed with me long after", label: "Reflective hindsight" }
      ]
    },
    {
      id: "mem-3",
      title: "The Bakery Before Dawn",
      author: "Mina Park",
      genre: "memoir",
      tier: 2,
      coverKey: "book_navy",
      excerpt: "At four in the morning, the flour dust hung like snow beneath our shop\u2019s yellow lamps. I used to resent waking while the whole neighborhood slept, though I never said so aloud. Watching my father score each sourdough loaf with steady hands slowly reshaped my own sense of craft. Now, whenever I begin a difficult project, I still hear the quiet rhythm of his kneading table.",
      clues: [
        { id: "c1", phrase: "I used to resent waking", label: "Intimate 1st-person voice" },
        { id: "c2", phrase: "slowly reshaped my own sense of craft", label: "Growth & reflection" }
      ]
    },
    {
      id: "mem-4",
      title: "Two Winters in the North Wing",
      author: "Arthur Pendelton",
      genre: "memoir",
      tier: 2,
      coverKey: "book_burgundy",
      excerpt: "My family moved to the lighthouse station in November, just as the harbor froze solid. For weeks I measured time by the sweep of the beacon across my bedroom ceiling. Isolation felt heavy at twelve years old, yet it also sharpened my curiosity for every passing ship. Today I keep that weathered brass logbook on my desk to remind myself where my writing began.",
      clues: [
        { id: "c1", phrase: "My family moved", label: "Autobiographical event" },
        { id: "c2", phrase: "Today I keep that weathered brass logbook", label: "Present-day reflection" }
      ]
    },
    {
      id: "mem-5",
      title: "Drafting Table Memories",
      author: "Nadia Okafor",
      genre: "memoir",
      tier: 3,
      coverKey: "book_emerald",
      blendedNote: "Mentions technical tools, yet centers on personal memory.",
      excerpt: "My mother\u2019s workshop smelled of graphite, pine shavings, and brass calipers lined up to the millimeter. I still remember sneaking onto her tall stool to trace bridge blueprints after supper. Years later, I understood that she wasn\u2019t only measuring steel beams\u2014she was showing me how patience holds a life together. Every sketch I make still begins with the crooked triangle she gave me.",
      clues: [
        { id: "rh1", phrase: "brass calipers lined up to the millimeter", label: "Red Herring (Tech detail)", isRedHerring: true },
        { id: "c1", phrase: "I still remember sneaking", label: "1st-person recollection" },
        { id: "c2", phrase: "Years later, I understood", label: "Memoir reflection" }
      ]
    },
    {
      id: "mem-6",
      title: "Postcards from the Ferry Dock",
      author: "Owen Takahashi",
      genre: "memoir",
      tier: 3,
      coverKey: "book_navy",
      blendedNote: "Mentions town debate, yet focuses on personal coming-of-age.",
      excerpt: "The town council argued for months over whether the wooden ferry pier should be replaced with steel. To me, that creaking dock was simply where I learned to tie a bowline knot beside my older sister. We spent entire Saturdays dropping crab lines and trading terrible riddles over the tide. Even now, the clang of harbor bells brings back the exact sound of her laugh.",
      clues: [
        { id: "rh1", phrase: "The town council argued for months", label: "Red Herring (Civic tone)", isRedHerring: true },
        { id: "c1", phrase: "where I learned to tie a bowline", label: "Lived personal memory" },
        { id: "c2", phrase: "Even now, the clang of harbor bells brings back", label: "Nostalgic reflection" }
      ]
    },
    // ======================== ALLEGORY ========================
    {
      id: "all-1",
      title: "The Valley of Glass Mirrors",
      author: "Eleanor Vance",
      genre: "allegory",
      tier: 1,
      coverKey: "book_navy",
      excerpt: "In the Kingdom of Pride, every citizen carried a polished mirror instead of a lantern. When the Great Fog rolled down from the mountain of Doubt, no one could see the road ahead because they only stared at their own reflections. Only a small traveler named Humility set her mirror down and felt for the cobblestones with her boots. One by one, the lost villagers followed the tap of her staff out of the mist.",
      clues: [
        { id: "c1", phrase: "Kingdom of Pride", label: "Symbolic setting" },
        { id: "c2", phrase: "a small traveler named Humility", label: "Personified virtue" }
      ]
    },
    {
      id: "all-2",
      title: "The Clockwork Orchard",
      author: "Bramwell Finch",
      genre: "allegory",
      tier: 1,
      coverKey: "book_emerald",
      excerpt: "A greedy merchant replaced every living apple tree in the valley with golden clockwork trees that chimed on the hour. At first the townsfolk applauded the glittering leaves, which represented wealth without labor. Yet when winter arrived, the brass branches offered neither fruit nor warmth, and the people grew hungry beneath the shining canopy. In the end, they melted a single golden gear to buy back real seeds.",
      clues: [
        { id: "c1", phrase: "which represented wealth without labor", label: "Explicit moral symbol" },
        { id: "c2", phrase: "brass branches offered neither fruit nor warmth", label: "Extended metaphor" }
      ]
    },
    {
      id: "all-3",
      title: "The Bridge of Two Tides",
      author: "Soren Lindqvist",
      genre: "allegory",
      tier: 2,
      coverKey: "book_burgundy",
      excerpt: "Two rival villages, Haste and Patience, built separate halves of a bridge across the River of Time. Haste hammered soft pine planks overnight and mocked the slow stonemasons on the opposite bank. When the autumn flood surged, the wooden span splintered into foam while the stone arches stood firm. Across the roaring water, Haste finally asked Patience for the blueprint of enduring craft.",
      clues: [
        { id: "c1", phrase: "Two rival villages, Haste and Patience", label: "Abstract personification" },
        { id: "c2", phrase: "across the River of Time", label: "Allegorical geography" }
      ]
    },
    {
      id: "all-4",
      title: "The Weaver of Borrowed Shadows",
      author: "Tamsin Reid",
      genre: "allegory",
      tier: 2,
      coverKey: "book_navy",
      excerpt: "Inside the City of Rumor, a shadowy weaver stitched whispers into heavy cloaks that grew darker with each telling. Anyone who wore one forgot the face of their neighbor and saw only monsters in the square. A young lantern-keeper named Candor opened the shutters at noon, and the woven shadows unraveled into harmless thread. The citizens marveled at how easily bright truth undid a loom of fear.",
      clues: [
        { id: "c1", phrase: "Inside the City of Rumor", label: "Symbolic realm" },
        { id: "c2", phrase: "bright truth undid a loom of fear", label: "Moral symbolism" }
      ]
    },
    {
      id: "all-5",
      title: "The Chronicle of the Iron Beehives",
      author: "Gideon Marsh",
      genre: "allegory",
      tier: 3,
      coverKey: "book_emerald",
      blendedNote: "Reads like a historical tale, but represents a deeper moral lesson.",
      excerpt: "In the year of the Great Silence, the Queen of the Meadow ordered all bees to build identical iron hives with no windows. Though the metal walls kept out the wind, the colony soon forgot the colors of the wildflowers beyond. Each locked chamber stood for a mind closed to new ideas, growing colder as the seasons passed. Only when a single worker pried open a skylight did the meadow return to bloom.",
      clues: [
        { id: "rh1", phrase: "In the year of the Great Silence", label: "Red Herring (Historical cue)", isRedHerring: true },
        { id: "c1", phrase: "stood for a mind closed to new ideas", label: "Symbolic meaning" },
        { id: "c2", phrase: "pried open a skylight did the meadow return to bloom", label: "Allegorical resolution" }
      ]
    },
    {
      id: "all-6",
      title: "The Lanterns of the Dry Harbor",
      author: "Beatrice Sterling",
      genre: "allegory",
      tier: 3,
      coverKey: "book_burgundy",
      blendedNote: "Includes ship terms, yet the entire voyage is a symbolic parable.",
      excerpt: "Captain Envy steered his gilded vessel across a desert of dust, insisting the dunes were an ocean. His crew, named Boast and Grudge, rowed furiously with silver oars that never moved the hull an inch. Nearby, a humble skiff called Goodwill drifted effortlessly down a narrow stream they had been too proud to notice. The dry harbor remains a monument to those who chase illusion instead of water.",
      clues: [
        { id: "rh1", phrase: "steered his gilded vessel", label: "Red Herring (Adventure cue)", isRedHerring: true },
        { id: "c1", phrase: "His crew, named Boast and Grudge", label: "Personified traits" },
        { id: "c2", phrase: "a monument to those who chase illusion", label: "Moral parable" }
      ]
    },
    // ======================== SATIRE ========================
    {
      id: "sat-1",
      title: "A Modest Plan to Ban Mondays",
      author: "Percival Snark",
      genre: "satire",
      tier: 1,
      coverKey: "book_burgundy",
      excerpt: 'After exhaustive research conducted during three afternoon naps, the Committee on Productivity proudly proposes eliminating Monday altogether. Clearly, if we simply rename Monday "Second Sunday," every citizen will leap out of bed whistling opera tunes. Critics worry that Tuesday might become equally unpopular, so we recommend scheduling Tuesday only in leap years. Surely no serious problem in modern life cannot be solved by printing a friendlier calendar.',
      clues: [
        { id: "c1", phrase: "conducted during three afternoon naps", label: "Absurd irony" },
        { id: "c2", phrase: "scheduling Tuesday only in leap years", label: "Exaggerated critique" }
      ]
    },
    {
      id: "sat-2",
      title: "The Luxury Umbrella for Indoor Use",
      author: "Willa Quip",
      genre: "satire",
      tier: 1,
      coverKey: "book_navy",
      excerpt: "Why settle for a plain ceiling when you can purchase our diamond-stitched Indoor Umbrella for only nine hundred dollars? Fashion experts agree that carrying a velvet canopy from the sofa to the refrigerator signals effortless sophistication. Should a stray crumb fall from the ceiling fan, you will remain triumphantly unbothered while your neighbors look on in envy. After all, nothing proves common sense quite like paying a fortune to solve a problem that does not exist.",
      clues: [
        { id: "c1", phrase: "diamond-stitched Indoor Umbrella for only nine hundred dollars", label: "Ridiculous exaggeration" },
        { id: "c2", phrase: "paying a fortune to solve a problem that does not exist", label: "Mocking consumer folly" }
      ]
    },
    {
      id: "sat-3",
      title: "Minutes of the Committee on Committees",
      author: "Barnaby Quibble",
      genre: "satire",
      tier: 2,
      coverKey: "book_emerald",
      excerpt: 'To address the alarming delay in repairing one loose park bench, Town Hall has heroically formed seven new subcommittees. The first panel will spend six months debating whether the bench is technically "wobbly" or merely "enthusiastically tilted." Meanwhile, three consultants have been hired to design a commemorative plaque honoring the future tightening of the bolt. Progress, as any seasoned bureaucrat knows, is best measured in binders rather than screwdrivers.',
      clues: [
        { id: "c1", phrase: "heroically formed seven new subcommittees", label: "Ironic praise" },
        { id: "c2", phrase: "best measured in binders rather than screwdrivers", label: "Witty social critique" }
      ]
    },
    {
      id: "sat-4",
      title: "Guide to Looking Busy at All Costs",
      author: "Felix Droll",
      genre: "satire",
      tier: 2,
      coverKey: "book_burgundy",
      excerpt: 'In our tireless age, actually finishing a task is far less impressive than sighing loudly while carrying a thick clipboard. Walk briskly down every hallway as though rescuing a priceless painting, even if you are merely heading for a muffin. Whenever someone asks how your project is going, frown thoughtfully and murmur "synergy" until they back away. True mastery lies in turning five minutes of work into an epic three-hour performance.',
      clues: [
        { id: "c1", phrase: "even if you are merely heading for a muffin", label: "Comic deflation" },
        { id: "c2", phrase: "turning five minutes of work into an epic three-hour performance", label: "Satirical exaggeration" }
      ]
    },
    {
      id: "sat-5",
      title: "Step-by-Step Care for Your Pet Rock Pro",
      author: "Clarissa Wry",
      genre: "satire",
      tier: 3,
      coverKey: "book_navy",
      blendedNote: "Mimics a technical manual format, but mocks absurd gadget trends!",
      excerpt: 'Step 1: Connect your Smart Granite Companion to Wi-Fi so it can send hourly alerts confirming it is still a rock. Step 2: Subscribe to the Platinum Pebble Plan to unlock advanced features such as "sitting quietly on a shelf." If the device fails to bark or fetch, do not panic\u2014simply upgrade to the Titanium Boulder Edition for twice the price. Modern innovation truly shines when it charges monthly fees for geology.',
      clues: [
        { id: "rh1", phrase: "Step 1: Connect your Smart Granite Companion", label: "Red Herring (Manual format)", isRedHerring: true },
        { id: "c1", phrase: "send hourly alerts confirming it is still a rock", label: "Absurd parody" },
        { id: "c2", phrase: "charges monthly fees for geology", label: "Satirical punchline" }
      ]
    },
    {
      id: "sat-6",
      title: "Why Homework Should Be Assigned to Pets",
      author: "Hector Irony",
      genre: "satire",
      tier: 3,
      coverKey: "book_emerald",
      blendedNote: "Uses persuasive editorial framing to make an absurd joke.",
      excerpt: "Our community must immediately pass a bylaw requiring household golden retrievers to complete middle-school algebra worksheets. Dogs lounge on sunny rugs for fourteen hours a day while students toil over fractions, a glaring injustice no fair society can ignore. Critics claim a beagle cannot hold a pencil, yet we have never once tested their graphing skills with peanut-butter ink. Clearly, equal academic responsibility for every paw is the only sensible path forward.",
      clues: [
        { id: "rh1", phrase: "Our community must immediately pass a bylaw", label: "Red Herring (Editorial tone)", isRedHerring: true },
        { id: "c1", phrase: "golden retrievers to complete middle-school algebra", label: "Absurd proposal" },
        { id: "c2", phrase: "tested their graphing skills with peanut-butter ink", label: "Comedic exaggeration" }
      ]
    },
    // ======================== EDITORIAL ========================
    {
      id: "ed-1",
      title: "Keep the Neighborhood Library Open Late",
      author: "The Oakridge Chronicle Board",
      genre: "editorial",
      tier: 1,
      coverKey: "book_emerald",
      excerpt: "Closing our branch library at five o\u2019clock cuts off working families and students just when they need quiet study space most. Surveys from neighboring towns show that extending evening hours by just two hours boosts youth reading programs by thirty percent. While utility costs are a fair concern, modest volunteer staffing can easily keep budgets balanced. The city council should vote yes this Thursday to keep the reading lamps shining until eight.",
      clues: [
        { id: "c1", phrase: "Surveys from neighboring towns show", label: "Supporting evidence" },
        { id: "c2", phrase: "The city council should vote yes", label: "Civic call to action" }
      ]
    },
    {
      id: "ed-2",
      title: "Shade Trees Belong on Every Schoolyard",
      author: "Elena Morales, Opinion Desk",
      genre: "editorial",
      tier: 1,
      coverKey: "book_burgundy",
      excerpt: "Too many local playgrounds remain wide slabs of dark asphalt that radiate sweltering heat each spring. Planting native oaks and maples along recess borders lowers surface temperatures and gives students healthier places to gather. Some argue trees require pruning budgets, yet the long-term savings in cooling nearby classrooms far outweigh maintenance costs. Our school board must prioritize green canopies in next year\u2019s facilities plan.",
      clues: [
        { id: "c1", phrase: "Some argue trees require pruning budgets, yet", label: "Counterargument rebuttal" },
        { id: "c2", phrase: "Our school board must prioritize", label: "Persuasive claim" }
      ]
    },
    {
      id: "ed-3",
      title: "Safer Crosswalks Before Faster Roads",
      author: "Marcus Vance, Civic Column",
      genre: "editorial",
      tier: 2,
      coverKey: "book_navy",
      excerpt: "Widening Elm Avenue to shave ninety seconds off commuter traffic is a shortsighted trade if it endangers children walking to school. Raised crosswalks and timed pedestrian signals have cut intersection accidents in half across comparable districts. Convenience for drivers should never outrank basic safety for cyclists and families on foot. Residents ought to attend Tuesday\u2019s planning hearing and demand pedestrian-first streets.",
      clues: [
        { id: "c1", phrase: "is a shortsighted trade if it endangers", label: "Value judgment stance" },
        { id: "c2", phrase: "Residents ought to attend Tuesday\u2019s planning hearing", label: "Call to civic action" }
      ]
    },
    {
      id: "ed-4",
      title: "Why Repair Cafes Deserve Public Grants",
      author: "Priya Nair, Guest Columnist",
      genre: "editorial",
      tier: 2,
      coverKey: "book_emerald",
      excerpt: "Every month, tons of fixable toasters, bicycles, and lamps end up in landfills simply because replacement feels easier than repair. Community repair cafes pair skilled volunteers with neighbors, teaching practical troubleshooting while cutting municipal waste. Critics worry these workshops compete with retail stores, but most repaired items are older models no longer sold. Funding one tool library per district is a smart, sustainable investment for our city.",
      clues: [
        { id: "c1", phrase: "Critics worry these workshops compete", label: "Addresses opposing view" },
        { id: "c2", phrase: "is a smart, sustainable investment for our city", label: "Editorial thesis" }
      ]
    },
    {
      id: "ed-5",
      title: "Restore the Riverfront Trail",
      author: "Samuel Cho, Opinion",
      genre: "editorial",
      tier: 3,
      coverKey: "book_burgundy",
      blendedNote: "Opens with a personal memory, then pivots into a public policy argument.",
      excerpt: "I still remember riding my bicycle along the old cedar boardwalk beside the river before the storm washed it out. Today, however, that broken footpath represents a missed economic and health opportunity for the entire county. Restoring the trail with permeable stone would connect three neighborhoods to downtown shops without adding a single car to Main Street. Commissioners should approve the trail grant immediately so every family can reclaim the waterfront.",
      clues: [
        { id: "rh1", phrase: "I still remember riding my bicycle", label: "Red Herring (Memoir hook)", isRedHerring: true },
        { id: "c1", phrase: "a missed economic and health opportunity", label: "Civic argument" },
        { id: "c2", phrase: "Commissioners should approve the trail grant immediately", label: "Editorial call to action" }
      ]
    },
    {
      id: "ed-6",
      title: "Keep Music Classes in the Core Schedule",
      author: "The Harbor Gazette Editorial",
      genre: "editorial",
      tier: 3,
      coverKey: "book_navy",
      blendedNote: "Cites a famous composer\u2019s life, yet argues for a school policy change.",
      excerpt: "History reminds us that composer Clara Schumann began practicing at five years old and performed across Europe by her teens. While not every student will tour concert halls, cutting middle-school band to add extra test-prep blocks is a serious mistake. Studies consistently link ensemble music training with stronger focus, teamwork, and math fluency. District leaders should protect arts funding rather than treating music as an optional luxury.",
      clues: [
        { id: "rh1", phrase: "composer Clara Schumann began practicing at five", label: "Red Herring (Bio fact)", isRedHerring: true },
        { id: "c1", phrase: "is a serious mistake", label: "Opinion thesis" },
        { id: "c2", phrase: "District leaders should protect arts funding", label: "Policy recommendation" }
      ]
    },
    // ======================== TECHNICAL MANUAL ========================
    {
      id: "tech-1",
      title: "Model 4B Espresso Valve Servicing",
      author: "Brassworks Engineering Dept.",
      genre: "technical_manual",
      tier: 1,
      coverKey: "book_navy",
      excerpt: "CAUTION: Disconnect the main power cord and verify boiler pressure reads 0.0 bar before removing the top housing. Step 1: Loosen the four M4 hex bolts counterclockwise using a 3 mm Allen wrench. Step 2: Inspect the silicone gasket for cracks exceeding 0.5 mm and replace if worn. Reassemble the flange to a torque specification of 4.2 N\xB7m before restoring power.",
      clues: [
        { id: "c1", phrase: "CAUTION: Disconnect the main power cord", label: "Safety protocol" },
        { id: "c2", phrase: "torque specification of 4.2 N\xB7m", label: "Precise technical spec" }
      ]
    },
    {
      id: "tech-2",
      title: "Brass Sorting Conveyor Maintenance Guide",
      author: "Railcraft Industrial Systems",
      genre: "technical_manual",
      tier: 1,
      coverKey: "book_emerald",
      excerpt: "Operate the conveyor belt only within an ambient temperature range of 10\xB0C to 35\xB0C. To adjust belt tension, turn the rear brass alignment screw in quarter-turn increments until belt deflection measures 6 mm at mid-span. Apply two drops of synthetic light machine oil to each roller bearing every 250 operating hours. If the drive motor stalls, inspect Fuse F2 (5A slow-blow) inside the lower control panel.",
      clues: [
        { id: "c1", phrase: "turn the rear brass alignment screw in quarter-turn increments", label: "Procedural instruction" },
        { id: "c2", phrase: "Fuse F2 (5A slow-blow)", label: "Component specification" }
      ]
    },
    {
      id: "tech-3",
      title: "Solar Weather Station Calibration v2.4",
      author: "AeroMetric Instruments",
      genre: "technical_manual",
      tier: 2,
      coverKey: "book_burgundy",
      excerpt: "Mount the anemometer mast vertically using the included spirit level so tilt error remains below 1.5 degrees. Connect the shielded RJ-11 sensor cable to Port B until the retention clip clicks securely. Press and hold the CAL button for 3 seconds to zero the barometric pressure sensor against local sea-level data. Refer to Appendix C for troubleshooting Error Codes E01 through E09.",
      clues: [
        { id: "c1", phrase: "tilt error remains below 1.5 degrees", label: "Tolerance spec" },
        { id: "c2", phrase: "troubleshooting Error Codes E01 through E09", label: "Diagnostic reference" }
      ]
    },
    {
      id: "tech-4",
      title: "Hydraulic Bookbinding Press Operations",
      author: "Folio Press Machinery",
      genre: "technical_manual",
      tier: 2,
      coverKey: "book_navy",
      excerpt: "Verify that the platen surface is free of dried adhesive and metal staples prior to loading signatures. Center the book block within the alignment guides so clamping force distributes evenly across the spine. Pump the lever steadily until the pressure gauge enters the green zone (12\u201315 PSI); never exceed 18 PSI. Open the brass release valve slowly counterclockwise to retract the ram safely.",
      clues: [
        { id: "c1", phrase: "pressure gauge enters the green zone (12\u201315 PSI)", label: "Operating range" },
        { id: "c2", phrase: "Open the brass release valve slowly counterclockwise", label: "Step-by-step operation" }
      ]
    },
    {
      id: "tech-5",
      title: "Vintage Gramophone Spring Replacement",
      author: "Acoustica Repair Archive",
      genre: "technical_manual",
      tier: 3,
      coverKey: "book_emerald",
      blendedNote: "Mentions vintage history, but gives strict repair procedures & safety specs.",
      excerpt: "Though brass-horn gramophones delighted parlors over a century ago, their coiled mainsprings store hazardous mechanical energy. WARNING: Wear leather gloves and eye protection before opening the steel spring barrel. Release all tension by allowing the turntable to spin freely until completely stopped, then unscrew the three slotted retaining pins. Pack the replacement 19 mm steel spring with graphite grease before sealing the barrel lid.",
      clues: [
        { id: "rh1", phrase: "delighted parlors over a century ago", label: "Red Herring (Historical hook)", isRedHerring: true },
        { id: "c1", phrase: "WARNING: Wear leather gloves and eye protection", label: "Safety warning" },
        { id: "c2", phrase: "replacement 19 mm steel spring with graphite grease", label: "Technical repair spec" }
      ]
    },
    {
      id: "tech-6",
      title: "Observatory Refractor Lens Alignment",
      author: "OptiCore Manuals",
      genre: "technical_manual",
      tier: 3,
      coverKey: "book_burgundy",
      blendedNote: "Uses poetic stargazing phrasing in sentence 1, then strict calibration steps.",
      excerpt: "Clear autumn skies invite astronomers to peer deep into distant star clusters, provided the optics are properly collimated. Step 1: Insert the 1.25-inch laser collimator into the focuser drawtube and tighten the thumbscrew lightly. Step 2: Adjust the three push-pull cell screws in 1/8-turn increments until the return beam centers on the target reticle. Clean exterior glass only with 70% isopropyl solution and lint-free lens tissue.",
      clues: [
        { id: "rh1", phrase: "peer deep into distant star clusters", label: "Red Herring (Poetic opener)", isRedHerring: true },
        { id: "c1", phrase: "Step 1: Insert the 1.25-inch laser collimator", label: "Numbered procedure" },
        { id: "c2", phrase: "in 1/8-turn increments until the return beam centers", label: "Calibration spec" }
      ]
    },
    // ======================== BIOGRAPHY ========================
    {
      id: "bio-1",
      title: "Charting the Deep: The Life of Dr. Mae Lin",
      author: "Jonathan Brooks",
      genre: "biography",
      tier: 1,
      coverKey: "book_navy",
      excerpt: "Born in a coastal fishing village in 1948, Mae Lin spent her youth sketching tide-pool creatures in borrowed notebooks. After earning her doctorate in oceanography at age twenty-six, she designed the first lightweight sonar buoy for reef mapping. Colleagues recalled her calm resolve during the stormy 1982 Pacific expedition that doubled known coral habitats. By the time she retired, her charts had guided three generations of marine biologists.",
      clues: [
        { id: "c1", phrase: "Born in a coastal fishing village in 1948", label: "Biographical timeline" },
        { id: "c2", phrase: "Colleagues recalled her calm resolve", label: "3rd-person researched account" }
      ]
    },
    {
      id: "bio-2",
      title: "The Bridge Builder of Cedar Falls",
      author: "Hannah Lindholm",
      genre: "biography",
      tier: 1,
      coverKey: "book_burgundy",
      excerpt: "When civil engineer Tomas Delgado arrived in Cedar Falls in 1912, spring floods routinely washed away the town\u2019s timber crossings. Drawing on years of apprenticeship in railway yards, he drafted a cantilevered stone-and-steel span that skeptics called impossible. Newspapers from 1915 documented crowds cheering as the first locomotive rolled safely across his completed bridge. His notebooks remain preserved today in the state engineering museum.",
      clues: [
        { id: "c1", phrase: "arrived in Cedar Falls in 1912", label: "3rd-person life milestone" },
        { id: "c2", phrase: "Newspapers from 1915 documented", label: "Archival source evidence" }
      ]
    },
    {
      id: "bio-3",
      title: "Seeds Across the Prairie: Ruth K. Vance",
      author: "David Osei",
      genre: "biography",
      tier: 2,
      coverKey: "book_emerald",
      excerpt: "Botanist Ruth K. Vance began her career cataloging wild grasses from the back of a dusty mail wagon in 1931. Over four decades, she collected more than twelve thousand pressed specimens and corresponded with universities on three continents. Historians credit her drought-resistant seed archive with saving dozens of regional farms during the dry years of the 1950s. Her lifelong dedication earned her the National Botanical Medal in 1974.",
      clues: [
        { id: "c1", phrase: "Over four decades, she collected", label: "3rd-person career arc" },
        { id: "c2", phrase: "Historians credit her drought-resistant seed archive", label: "External historical perspective" }
      ]
    },
    {
      id: "bio-4",
      title: "Ink and Courage: Printer Elias Thorne",
      author: "Miriam K. Sato",
      genre: "biography",
      tier: 2,
      coverKey: "book_navy",
      excerpt: "Elias Thorne learned to set lead type at fourteen, sweeping the floor of a crowded Boston print shop before sunrise. In 1869, he founded an independent weekly paper dedicated to reporting factory safety conditions and public school budgets. Letters archived by his family reveal that he often worked through the night to verify every statistic before going to press. Readers across New England remembered him as a tireless voice for accuracy.",
      clues: [
        { id: "c1", phrase: "Elias Thorne learned to set lead type at fourteen", label: "Subject\u2019s early life" },
        { id: "c2", phrase: "Letters archived by his family reveal", label: "Researched primary sources" }
      ]
    },
    {
      id: "bio-5",
      title: "Wings Over the Ridge: Aviator Nora Bell",
      author: "Caleb Mercer",
      genre: "biography",
      tier: 3,
      coverKey: "book_burgundy",
      blendedNote: "Quotes a first-person diary line, but the narrator is a third-person biographer.",
      excerpt: '"I knew the wind would lift me if I trusted the rudder," pioneer aviator Nora Bell wrote in her 1929 flight journal. Born in rural Kansas, she repaired farm tractors to fund her first flying lessons at nineteen. Biographers note that her solo winter mail route across the Rockies set an endurance record that stood for eleven years. Even after grounding her biplane in 1945, she mentored over eighty young pilots.',
      clues: [
        { id: "rh1", phrase: '"I knew the wind would lift me if I trusted the rudder,"', label: "Red Herring (Quoted 1st-person)", isRedHerring: true },
        { id: "c1", phrase: "Born in rural Kansas, she repaired farm tractors", label: "3rd-person biography" },
        { id: "c2", phrase: "Biographers note that her solo winter mail route", label: "Researched life record" }
      ]
    },
    {
      id: "bio-6",
      title: "The Clockmaker\u2019s Daughter: Sofia Conti",
      author: "Rachel Whitman",
      genre: "biography",
      tier: 3,
      coverKey: "book_emerald",
      blendedNote: "Mentions precision gears, yet tells the researched life story of an inventor.",
      excerpt: "Sofia Conti grew up surrounded by brass escapements and 2 mm balance wheels in her father\u2019s Milan repair shop. In 1904, she patented a self-lubricating marine chronometer that resisted salt air on long ocean voyages. Patent office records show she defended her designs in court twice before opening her own workshop employing twenty apprentices. Her inventions transformed navigation accuracy throughout the early twentieth century.",
      clues: [
        { id: "rh1", phrase: "brass escapements and 2 mm balance wheels", label: "Red Herring (Tech detail)", isRedHerring: true },
        { id: "c1", phrase: "In 1904, she patented a self-lubricating marine chronometer", label: "Biographical achievement" },
        { id: "c2", phrase: "Patent office records show she defended her designs", label: "Historical documentation" }
      ]
    }
  ];
  function pickBookForWave(wave, recentIds) {
    const maxTier = wave <= 1 ? 1 : wave === 2 ? 2 : 3;
    let pool = BOOK_LIBRARY.filter((b) => b.tier <= maxTier && !recentIds.includes(b.id));
    if (pool.length === 0) {
      pool = BOOK_LIBRARY.filter((b) => b.tier <= maxTier);
    }
    if (wave >= 3) {
      const weighted = [];
      for (const b of pool) {
        const weight = b.tier === 3 ? 3 : b.tier === 2 ? 2 : 1;
        for (let i = 0; i < weight; i++) weighted.push(b);
      }
      return weighted[Math.floor(Math.random() * weighted.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // src/scenes/BookshopScene.ts
  var BookshopScene = class extends import_phaser.default.Scene {
    audio;
    callbacks;
    // World display objects
    floorBg;
    railGroup;
    conveyorTiles = [];
    beltTickGraphics;
    gateRing;
    gatePointer;
    chuteWarningGraphics;
    overflowBarBg;
    overflowBarFill;
    overflowLabel;
    catSprite;
    magnetFxSprite;
    fxGraphics;
    shelves = /* @__PURE__ */ new Map();
    railBooks = [];
    titleDemoBooks = [];
    // Layout geometry (recomputed on resize)
    floorWidth = 800;
    floorHeight = 720;
    railY = 360;
    railLeftX = 70;
    railRightX = 690;
    gateX = 630;
    bookSpacing = 98;
    bookScale = 0.27;
    beltOffset = 0;
    // Gameplay state
    screen = "title";
    score = 0;
    bestScore = 0;
    streak = 0;
    bestStreak = 0;
    wave = 1;
    lives = 5;
    maxLives = 5;
    shelvedCount = 0;
    mistakesCount = 0;
    selectedGenre = "memoir";
    nextBookInstanceId = 1;
    recentBookIds = [];
    spawnTimer = 0;
    overflowSeconds = 0;
    maxOverflowSeconds = 11;
    pauseLockSeconds = 0;
    isPaused = false;
    powerUps = {
      cat: 1,
      magnify: 1,
      magnet: 1,
      catActiveSeconds: 0
    };
    catRouteCooldown = 0;
    catBobPhase = 0;
    // Gamepad edge-trigger state
    lastGamepadButtons = [];
    gamepadDirCooldown = 0;
    constructor() {
      super({ key: "BookshopScene" });
    }
    configure(audio, callbacks, initialBestScore) {
      this.audio = audio;
      this.callbacks = callbacks;
      this.bestScore = initialBestScore;
    }
    setBestScore(best) {
      this.bestScore = Math.max(this.bestScore, best);
    }
    preload() {
      this.load.image("bookshop_floor", "assets/backgrounds/bookshop_floor.png");
      this.load.image("conveyor_segment", "assets/sprites/conveyor_segment.png");
      this.load.image("bookshelf_unit", "assets/sprites/bookshelf_unit.png");
      this.load.image("book_burgundy", "assets/sprites/book_burgundy.png");
      this.load.image("book_emerald", "assets/sprites/book_emerald.png");
      this.load.image("book_navy", "assets/sprites/book_navy.png");
      this.load.image("cat_companion", "assets/sprites/cat_companion.png");
      this.load.image("icon_magnifying_glass", "assets/sprites/icon_magnifying_glass.png");
      this.load.image("icon_magnet", "assets/sprites/icon_magnet.png");
    }
    create() {
      this.shelves.clear();
      this.railBooks = [];
      this.titleDemoBooks = [];
      this.conveyorTiles = [];
      this.createSparkTexture();
      this.floorBg = this.add.image(0, 0, "bookshop_floor").setOrigin(0.5, 0.5).setDepth(0);
      this.railGroup = this.add.container(0, 0).setDepth(5);
      for (let i = 0; i < 4; i++) {
        const seg = this.add.image(0, 0, "conveyor_segment").setOrigin(0.5, 0.5);
        this.conveyorTiles.push(seg);
        this.railGroup.add(seg);
      }
      this.beltTickGraphics = this.add.graphics().setDepth(6);
      this.gateRing = this.add.graphics().setDepth(7);
      this.gatePointer = this.add.container(0, 0).setDepth(14);
      const pointerGfx = this.add.graphics();
      pointerGfx.fillStyle(13936211, 1);
      pointerGfx.lineStyle(2.5, 3809296, 1);
      pointerGfx.fillCircle(0, 0, 14);
      pointerGfx.strokeCircle(0, 0, 14);
      pointerGfx.fillStyle(16110724, 1);
      pointerGfx.fillTriangle(12, -8, 12, 8, 34, 0);
      pointerGfx.strokeTriangle(12, -8, 12, 8, 34, 0);
      this.gatePointer.add(pointerGfx);
      this.chuteWarningGraphics = this.add.graphics().setDepth(15);
      this.overflowBarBg = this.add.rectangle(0, 0, 120, 10, 2495499, 0.92).setStrokeStyle(1.5, 13936211).setDepth(16).setVisible(false);
      this.overflowBarFill = this.add.rectangle(0, 0, 116, 6, 14240573, 1).setOrigin(0, 0.5).setDepth(17).setVisible(false);
      this.overflowLabel = this.add.text(0, 0, "SHELF OVERFLOW!", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#ffe29a",
        stroke: "#3a140c",
        strokeThickness: 3
      }).setOrigin(0.5, 1).setDepth(17).setVisible(false);
      for (const cfg of GENRES) {
        this.createShelf(cfg);
      }
      this.catSprite = this.add.image(-200, -200, "cat_companion").setDepth(28).setVisible(false);
      this.magnetFxSprite = this.add.image(-200, -200, "icon_magnet").setDepth(29).setVisible(false);
      this.fxGraphics = this.add.graphics().setDepth(26);
      const covers = [
        "book_burgundy",
        "book_emerald",
        "book_navy"
      ];
      for (let i = 0; i < 4; i++) {
        const b = this.add.image(0, 0, covers[i % covers.length]).setDepth(12).setAlpha(0.95);
        this.titleDemoBooks.push(b);
      }
      this.bindKeyboard();
      this.layoutScene(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.emitHud();
    }
    createSparkTexture() {
      if (this.textures.exists("gold_spark")) return;
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(16770708, 1);
      g.fillCircle(8, 8, 6);
      g.fillStyle(16777215, 1);
      g.fillCircle(8, 8, 3);
      g.generateTexture("gold_spark", 16, 16);
      g.destroy();
    }
    createShelf(cfg) {
      const container = this.add.container(0, 0).setDepth(8);
      const shelfImg = this.add.image(0, 0, "bookshelf_unit").setOrigin(0.5, 0.5);
      const highlightFrame = this.add.rectangle(0, 0, 180, 120, cfg.accentHex, 0.14).setStrokeStyle(3, 15912830, 0.9).setVisible(false);
      const miniBooksGroup = this.add.graphics();
      const plaqueBg = this.add.rectangle(0, 0, 152, 30, 2758669, 0.96).setStrokeStyle(2, cfg.accentHex, 1);
      const plaqueText = this.add.text(0, 0, `${cfg.keyNumber} \xB7 ${cfg.shortName}`, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#f8ecd0"
      }).setOrigin(0.5, 0.5);
      const countText = this.add.text(0, 0, "0", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f2cf7e",
        backgroundColor: "#26140a",
        padding: { x: 5, y: 1 }
      }).setOrigin(1, 0.5);
      container.add([shelfImg, miniBooksGroup, highlightFrame, plaqueBg, plaqueText, countText]);
      shelfImg.setInteractive({ useHandCursor: true });
      shelfImg.on("pointerover", () => {
        if (this.screen !== "playing") return;
        highlightFrame.setVisible(true);
        this.selectGate(cfg.id, false);
      });
      shelfImg.on("pointerout", () => {
        if (this.selectedGenre !== cfg.id) {
          highlightFrame.setVisible(false);
        }
      });
      shelfImg.on("pointerdown", () => {
        if (this.screen !== "playing") return;
        this.audio.unlockAndStartBgm();
        this.routeActiveBookTo(cfg.id);
      });
      this.shelves.set(cfg.id, {
        config: cfg,
        container,
        shelfImg,
        highlightFrame,
        plaqueBg,
        plaqueText,
        countText,
        miniBooksGroup,
        x: 0,
        y: 0,
        width: 180,
        height: 120,
        shelvedCount: 0
      });
    }
    bindKeyboard() {
      const kb = this.input.keyboard;
      if (!kb) return;
      const genreKeys = [
        ["ONE", "memoir"],
        ["TWO", "allegory"],
        ["THREE", "satire"],
        ["FOUR", "editorial"],
        ["FIVE", "technical_manual"],
        ["SIX", "biography"]
      ];
      for (const [keyName, genreId] of genreKeys) {
        kb.on(`keydown-${keyName}`, () => {
          if (this.screen !== "playing") return;
          this.audio.unlockAndStartBgm();
          this.routeActiveBookTo(genreId);
        });
      }
      kb.on("keydown-SPACE", () => {
        if (this.screen === "title") {
          this.startNewShift();
        } else if (this.screen === "playing") {
          this.routeActiveBookTo(this.selectedGenre);
        }
      });
      kb.on("keydown-ENTER", () => {
        if (this.screen === "title") {
          this.startNewShift();
        } else if (this.screen === "playing") {
          this.routeActiveBookTo(this.selectedGenre);
        }
      });
      kb.on("keydown-Q", () => {
        if (this.screen === "playing") this.triggerPowerUp("cat");
      });
      kb.on("keydown-W", () => {
        if (this.screen === "playing") this.triggerPowerUp("magnify");
      });
      kb.on("keydown-E", () => {
        if (this.screen === "playing") this.triggerPowerUp("magnet");
      });
    }
    layoutScene(w, h) {
      const floorScale = Math.max(w / 2048, h / 1024);
      this.floorBg.setPosition(w * 0.5, h * 0.5).setScale(floorScale);
      const deskWidth = w <= 900 || h <= 460 ? Math.min(320, w * 0.39) : Math.min(390, w * 0.36);
      const playRight = Math.max(320, w - deskWidth - 22);
      const playLeft = 18;
      const playTop = h <= 460 ? 58 : 74;
      const playBottom = h - 16;
      this.floorWidth = playRight - playLeft;
      this.floorHeight = playBottom - playTop;
      this.railY = playTop + this.floorHeight * 0.5;
      this.railLeftX = playLeft + 24;
      this.railRightX = playRight - 28;
      this.gateX = this.railRightX - Math.min(68, this.floorWidth * 0.1);
      const railLen = this.railRightX - this.railLeftX;
      const railHeight = import_phaser.default.Math.Clamp(this.floorHeight * 0.19, 64, 108);
      const segScaleY = railHeight / 171;
      const segCount = 3;
      const segDisplayW = railLen / segCount;
      const segScaleX = (segDisplayW + 8) / 500;
      this.conveyorTiles.forEach((seg, idx) => {
        if (idx < segCount) {
          const cx = this.railLeftX + segDisplayW * 0.5 + idx * segDisplayW;
          seg.setPosition(cx, this.railY).setScale(segScaleX, segScaleY).setVisible(true);
        } else {
          seg.setVisible(false);
        }
      });
      this.gatePointer.setPosition(this.gateX, this.railY);
      this.gatePointer.setScale(import_phaser.default.Math.Clamp(railHeight / 95, 0.72, 1.05));
      this.drawGateRing(railHeight);
      this.overflowBarBg.setPosition(this.railLeftX + 70, this.railY - railHeight * 0.65);
      this.overflowBarFill.setPosition(this.railLeftX + 12, this.railY - railHeight * 0.65);
      this.overflowLabel.setPosition(this.railLeftX + 70, this.railY - railHeight * 0.65 - 8);
      this.bookScale = import_phaser.default.Math.Clamp(railHeight * 0.78 / 290, 0.19, 0.31);
      this.bookSpacing = import_phaser.default.Math.Clamp(railLen / 5.4, 70, 114);
      const colGap = 12;
      const shelfW = Math.min(220, (this.floorWidth - colGap * 4) / 3);
      const availHalfH = (this.floorHeight - railHeight) * 0.5 - 16;
      const shelfH = import_phaser.default.Math.Clamp(availHalfH * 0.88, 86, 154);
      const topRowY = playTop + availHalfH * 0.52;
      const botRowY = playBottom - availHalfH * 0.52;
      for (const shelf of this.shelves.values()) {
        const colCenter = playLeft + (this.floorWidth - (shelfW * 3 + colGap * 2)) * 0.5 + shelf.config.col * (shelfW + colGap) + shelfW * 0.5;
        const rowY = shelf.config.row === "top" ? topRowY : botRowY;
        shelf.x = colCenter;
        shelf.y = rowY;
        shelf.width = shelfW;
        shelf.height = shelfH;
        shelf.container.setPosition(colCenter, rowY);
        const scaleX = shelfW / 340;
        const scaleY = shelfH / 215;
        const s = Math.min(scaleX, scaleY);
        shelf.shelfImg.setScale(s);
        shelf.highlightFrame.setSize(340 * s + 8, 215 * s + 8);
        const plaqueW = Math.min(shelfW - 8, 172);
        const plaqueH = h <= 460 ? 24 : 30;
        const plaqueOffsetY = shelf.config.row === "top" ? 215 * s * 0.44 : -(215 * s) * 0.44;
        shelf.plaqueBg.setPosition(0, plaqueOffsetY).setSize(plaqueW, plaqueH);
        shelf.plaqueText.setPosition(-8, plaqueOffsetY).setFontSize(h <= 460 || w <= 900 ? "12px" : "15px");
        shelf.countText.setPosition(plaqueW * 0.5 - 6, plaqueOffsetY);
        this.redrawMiniBooks(shelf);
      }
      this.railBooks.forEach((b) => {
        if (!b.isDragging && !b.isRouting) {
          b.y = this.railY;
          b.sprite.setY(this.railY);
          b.bookImg.setScale(this.bookScale);
        }
      });
      this.pointGateAt(this.selectedGenre, true);
    }
    drawGateRing(railHeight) {
      this.gateRing.clear();
      const r = railHeight * 0.46;
      this.gateRing.lineStyle(3, 13936211, 0.85);
      this.gateRing.fillStyle(2955790, 0.42);
      this.gateRing.fillCircle(this.gateX, this.railY, r);
      this.gateRing.strokeCircle(this.gateX, this.railY, r);
    }
    redrawMiniBooks(shelf) {
      const g = shelf.miniBooksGroup;
      g.clear();
      const count = Math.min(shelf.shelvedCount, 12);
      if (count <= 0) return;
      const s = shelf.shelfImg.scaleX;
      const innerW = 290 * s;
      const innerH = 165 * s;
      const startX = -innerW * 0.42;
      const yBase = shelf.config.row === "top" ? -innerH * 0.14 : innerH * 0.14;
      const spineW = Math.max(7, innerW * 0.78 / 12);
      const spineH = Math.max(18, innerH * 0.44);
      for (let i = 0; i < count; i++) {
        const bx = startX + i * (spineW + 2);
        const color = i % 2 === 0 ? shelf.config.accentHex : 13212233;
        g.fillStyle(color, 0.92);
        g.fillRoundedRect(bx, yBase - spineH * 0.5, spineW, spineH, 2);
        g.lineStyle(1, 2495242, 0.7);
        g.strokeRoundedRect(bx, yBase - spineH * 0.5, spineW, spineH, 2);
      }
    }
    // ==================== PUBLIC CONTROLS ====================
    startNewShift() {
      this.audio.unlockAndStartBgm();
      this.audio.play("page_turn", { volume: 0.9 });
      for (const b of this.railBooks) {
        b.sprite.destroy();
      }
      this.railBooks = [];
      for (const db of this.titleDemoBooks) {
        db.setVisible(false);
      }
      for (const shelf of this.shelves.values()) {
        shelf.shelvedCount = 0;
        shelf.countText.setText("0");
        this.redrawMiniBooks(shelf);
      }
      this.screen = "playing";
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.wave = 1;
      this.lives = this.maxLives;
      this.shelvedCount = 0;
      this.mistakesCount = 0;
      this.recentBookIds = [];
      this.spawnTimer = 0.25;
      this.overflowSeconds = 0;
      this.pauseLockSeconds = 0;
      this.isPaused = false;
      this.powerUps = {
        cat: 1,
        magnify: 1,
        magnet: 1,
        catActiveSeconds: 0
      };
      this.catRouteCooldown = 0;
      this.catSprite.setVisible(false);
      this.magnetFxSprite.setVisible(false);
      this.overflowBarBg.setVisible(false);
      this.overflowBarFill.setVisible(false);
      this.overflowLabel.setVisible(false);
      this.selectGate("memoir", true);
      this.spawnBook();
      this.spawnTimer = 2.4;
      this.emitHud();
    }
    setPaused(paused) {
      this.isPaused = paused;
    }
    handleClueClick(clueId) {
      if (this.screen !== "playing") return;
      const active = this.getActiveBook();
      if (!active) return;
      const clue = active.entry.clues.find((c) => c.id === clueId);
      if (!clue) return;
      this.audio.unlockAndStartBgm();
      if (clue.isRedHerring) {
        if (!active.hitRedHerringIds.includes(clueId)) {
          active.hitRedHerringIds.push(clueId);
          this.audio.play("tick", { rate: 0.72, volume: 0.8 });
          this.callbacks.onToast(`Red Herring! "${clue.label}" is a decoy clue.`, "info", 1800);
          this.emitHud();
        }
        return;
      }
      if (!active.foundClueIds.includes(clueId)) {
        active.foundClueIds.push(clueId);
        const bonus = 25 * this.getMultiplier();
        this.score += bonus;
        this.updateBestScore();
        this.audio.play("highlight", { rate: 1 + active.foundClueIds.length * 0.08 });
        this.spawnFloatingText(active.x, active.y - 42, `+${bonus} Clue!`, "#ffe27a");
        this.spawnGoldSparks(active.x, active.y, 10);
        this.emitHud();
      }
    }
    triggerPowerUp(id) {
      if (this.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (id === "cat") {
        if (this.powerUps.cat <= 0 || this.powerUps.catActiveSeconds > 0) return;
        this.powerUps.cat -= 1;
        this.powerUps.catActiveSeconds = 8.5;
        this.catRouteCooldown = 0.5;
        this.catSprite.setVisible(true).setPosition(this.railLeftX + 40, this.railY - 36).setScale(import_phaser.default.Math.Clamp(this.bookScale * 1.15, 0.24, 0.38));
        this.audio.play("cat_meow", { volume: 0.95 });
        this.callbacks.onToast("Sorting Cat on duty! Auto-routing volumes...", "success", 2e3);
        this.emitHud();
        return;
      }
      if (id === "magnify") {
        const active = this.getActiveBook();
        if (this.powerUps.magnify <= 0 || !active || active.magnified) return;
        this.powerUps.magnify -= 1;
        active.magnified = true;
        for (const c of active.entry.clues) {
          if (!c.isRedHerring && !active.foundClueIds.includes(c.id)) {
            active.foundClueIds.push(c.id);
          }
        }
        this.audio.play("highlight", { rate: 1.15, volume: 0.95 });
        this.spawnGoldSparks(active.x, active.y, 18);
        this.spawnFloatingText(active.x, active.y - 48, "Clues Revealed!", "#ffe694");
        this.callbacks.onToast("Magnifying Glass revealed all signature genre clues!", "success", 1900);
        this.emitHud();
        return;
      }
      if (id === "magnet") {
        const waiting = this.railBooks.filter((b) => !b.isRouting);
        if (this.powerUps.magnet <= 0 || waiting.length === 0) return;
        this.powerUps.magnet -= 1;
        this.audio.play("magnet", { volume: 0.95 });
        this.magnetFxSprite.setVisible(true).setPosition(this.gateX, this.railY - 40).setScale(0.32).setAlpha(1);
        this.tweens.add({
          targets: this.magnetFxSprite,
          alpha: 0,
          scale: 0.48,
          duration: 750,
          onComplete: () => this.magnetFxSprite.setVisible(false)
        });
        this.callbacks.onToast(`Shelf Magnet sorted ${waiting.length} volume${waiting.length > 1 ? "s" : ""}!`, "success", 2e3);
        waiting.forEach((b, idx) => {
          this.routeSpecificBook(b, b.entry.genre, true, idx * 70);
        });
        this.overflowSeconds = 0;
        this.emitHud();
      }
    }
    selectGate(genreId, silent = false) {
      const changed = this.selectedGenre !== genreId;
      this.selectedGenre = genreId;
      for (const [id, shelf] of this.shelves.entries()) {
        shelf.highlightFrame.setVisible(id === genreId);
      }
      this.pointGateAt(genreId, false);
      if (changed && !silent) {
        this.audio.play("gate_switch", { volume: 0.65 });
      }
    }
    pointGateAt(genreId, instant) {
      const shelf = this.shelves.get(genreId);
      if (!shelf || !this.gatePointer) return;
      const angle = import_phaser.default.Math.Angle.Between(this.gateX, this.railY, shelf.x, shelf.y);
      if (instant) {
        this.gatePointer.setRotation(angle);
      } else {
        this.tweens.killTweensOf(this.gatePointer);
        this.tweens.add({
          targets: this.gatePointer,
          rotation: angle,
          duration: 130,
          ease: "Back.easeOut"
        });
      }
    }
    routeActiveBookTo(genreId) {
      if (this.screen !== "playing") return;
      this.selectGate(genreId, false);
      if (this.pauseLockSeconds > 0) {
        this.audio.play("tick", { rate: 0.65 });
        return;
      }
      const active = this.getActiveBook();
      if (!active) return;
      this.routeSpecificBook(active, genreId, false, 0);
    }
    routeSpecificBook(book, targetGenre, autoAssisted, delayMs) {
      if (book.isRouting) return;
      book.isRouting = true;
      book.isDragging = false;
      book.glowRing.setVisible(false);
      const shelf = this.shelves.get(targetGenre);
      if (!shelf) return;
      const isCorrect = autoAssisted || book.entry.genre === targetGenre;
      this.railBooks = this.railBooks.filter((b) => b.instanceId !== book.instanceId);
      this.reassignBookSlots();
      if (isCorrect) {
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.shelvedCount += 1;
        const mult = this.getMultiplier();
        const clueBonus = book.foundClueIds.length * 15;
        const pts = (100 + clueBonus) * mult;
        this.score += pts;
        this.updateBestScore();
        const nextWave = 1 + Math.floor(this.shelvedCount / 6);
        if (nextWave > this.wave) {
          this.wave = nextWave;
          const waveMsg = this.wave === 2 ? "Wave 2: Nuanced Literary Excerpts!" : this.wave === 3 ? "Wave 3: Watch for Red-Herring Blended Clues!" : `Wave ${this.wave}: Master Curator Rush!`;
          this.callbacks.onToast(waveMsg, "success", 2400);
          this.audio.play("streak", { volume: 0.9 });
        }
        if (this.shelvedCount % 4 === 0 && !autoAssisted) {
          const choices = ["cat", "magnify", "magnet"];
          const reward = choices[Math.floor(Math.random() * choices.length)];
          this.powerUps[reward] = Math.min(3, this.powerUps[reward] + 1);
          const label = reward === "cat" ? "Sorting Cat" : reward === "magnify" ? "Magnifying Glass" : "Shelf Magnet";
          this.callbacks.onToast(`Milestone! +1 ${label} earned`, "success", 1900);
        }
        if (this.streak > 0 && this.streak % 3 === 0 && !autoAssisted) {
          this.audio.play("streak", { volume: 0.8 });
        }
        this.tweens.add({
          targets: book.sprite,
          x: shelf.x,
          y: shelf.y,
          scaleX: 0.55,
          scaleY: 0.55,
          angle: import_phaser.default.Math.Between(-14, 14),
          duration: 340,
          delay: delayMs,
          ease: "Cubic.easeInOut",
          onComplete: () => {
            book.sprite.destroy();
            shelf.shelvedCount += 1;
            shelf.countText.setText(`${shelf.shelvedCount}`);
            this.redrawMiniBooks(shelf);
            this.audio.play("shelf_thud", { volume: 0.85 });
            this.spawnGoldSparks(shelf.x, shelf.y, 12);
            this.spawnFloatingText(shelf.x, shelf.y - 24, `+${pts}`, "#ffe694");
            this.tweens.add({
              targets: shelf.container,
              scaleX: 1.05,
              scaleY: 1.05,
              duration: 90,
              yoyo: true
            });
          }
        });
      } else {
        this.mistakesCount += 1;
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.pauseLockSeconds = 1.3;
        this.audio.play("error", { volume: 0.95 });
        const correctName = GENRE_MAP[book.entry.genre].name;
        const chosenName = GENRE_MAP[targetGenre].name;
        this.callbacks.onToast(
          `Streak Reset! "${book.entry.title}" belongs in ${correctName}, not ${chosenName}.`,
          "error",
          2600
        );
        this.tweens.add({
          targets: book.sprite,
          x: shelf.x,
          y: shelf.y,
          duration: 210,
          ease: "Quad.easeOut",
          onComplete: () => {
            this.spawnFloatingText(shelf.x, shelf.y - 24, `\u2192 ${correctName}`, "#ff9b8e");
            this.tweens.add({
              targets: book.sprite,
              alpha: 0,
              y: shelf.y + 24,
              angle: 28,
              duration: 280,
              onComplete: () => book.sprite.destroy()
            });
          }
        });
        this.cameras.main.shake(180, 4e-3);
        if (this.lives <= 0) {
          this.triggerGameOver();
          return;
        }
      }
      if (this.railBooks.length === 0 && this.spawnTimer > 0.65) {
        this.spawnTimer = 0.65;
      }
      this.emitHud();
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.updateBestScore();
      this.catSprite.setVisible(false);
      this.overflowBarBg.setVisible(false);
      this.overflowBarFill.setVisible(false);
      this.overflowLabel.setVisible(false);
      this.emitHud();
    }
    spawnBook() {
      const entry = pickBookForWave(this.wave, this.recentBookIds);
      this.recentBookIds.push(entry.id);
      if (this.recentBookIds.length > 10) {
        this.recentBookIds.shift();
      }
      const startX = this.railLeftX + 18;
      const startY = this.railY;
      const container = this.add.container(startX, startY).setDepth(13);
      const glowRing = this.add.rectangle(0, 0, 224 * this.bookScale, 304 * this.bookScale, 16767083, 0.24).setStrokeStyle(2.5, 16770708, 0.95).setVisible(false);
      const bookImg = this.add.image(0, 0, entry.coverKey).setScale(this.bookScale);
      container.add([glowRing, bookImg]);
      const hitW = 240 * this.bookScale;
      const hitH = 310 * this.bookScale;
      container.setSize(hitW, hitH);
      container.setInteractive({ draggable: true, useHandCursor: true });
      const rb = {
        instanceId: this.nextBookInstanceId++,
        entry,
        sprite: container,
        bookImg,
        glowRing,
        x: startX,
        y: startY,
        slotIndex: this.railBooks.length,
        foundClueIds: [],
        hitRedHerringIds: [],
        magnified: false,
        isDragging: false,
        isRouting: false
      };
      container.on("dragstart", () => {
        if (this.screen !== "playing" || rb.isRouting || this.pauseLockSeconds > 0) return;
        this.audio.unlockAndStartBgm();
        rb.isDragging = true;
        container.setDepth(25);
        bookImg.setScale(this.bookScale * 1.12);
        this.audio.play("page_turn", { volume: 0.65 });
      });
      container.on("drag", (_pointer, dragX, dragY) => {
        if (!rb.isDragging) return;
        container.setPosition(dragX, dragY);
        rb.x = dragX;
        rb.y = dragY;
        const hovered = this.findShelfAtPoint(dragX, dragY);
        if (hovered) {
          this.selectGate(hovered, true);
        }
      });
      container.on("dragend", () => {
        if (!rb.isDragging) return;
        rb.isDragging = false;
        container.setDepth(13);
        bookImg.setScale(this.bookScale);
        const target = this.findShelfAtPoint(container.x, container.y);
        if (target) {
          this.routeSpecificBook(rb, target, false, 0);
        } else {
          this.tweens.add({
            targets: container,
            x: this.getSlotTargetX(rb.slotIndex),
            y: this.railY,
            duration: 180,
            ease: "Back.easeOut"
          });
        }
      });
      this.railBooks.push(rb);
      this.reassignBookSlots();
      this.audio.play("tick", { volume: 0.45 });
      this.emitHud();
    }
    findShelfAtPoint(px, py) {
      for (const [id, shelf] of this.shelves.entries()) {
        const halfW = shelf.width * 0.56;
        const halfH = shelf.height * 0.58;
        if (px >= shelf.x - halfW && px <= shelf.x + halfW && py >= shelf.y - halfH && py <= shelf.y + halfH) {
          return id;
        }
      }
      return null;
    }
    reassignBookSlots() {
      this.railBooks.forEach((b, idx) => {
        b.slotIndex = idx;
        b.glowRing.setVisible(idx === 0 && !b.isRouting);
      });
    }
    getSlotTargetX(slotIndex) {
      return Math.max(this.railLeftX + 26, this.gateX - 10 - slotIndex * this.bookSpacing);
    }
    getActiveBook() {
      return this.railBooks.find((b) => !b.isRouting) ?? null;
    }
    getMultiplier() {
      return Math.min(5, 1 + Math.floor(this.streak / 3));
    }
    updateBestScore() {
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.callbacks.onBestScore(this.bestScore);
      }
    }
    // ==================== SIMULATION & UPDATE ====================
    update(_time, delta) {
      if (this.isPaused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.pollGamepad(dt);
      this.stepSimulation(dt);
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
    }
    stepSimulation(dt) {
      const beltSpeed = this.screen === "playing" && this.pauseLockSeconds > 0 ? 12 : 48;
      this.beltOffset = (this.beltOffset + beltSpeed * dt) % 28;
      this.drawBeltTicks();
      if (this.screen === "title") {
        const span = Math.max(240, this.railRightX - this.railLeftX);
        this.titleDemoBooks.forEach((img, i) => {
          img.setVisible(true).setScale(this.bookScale);
          const phase = (this.time.now * 0.045 + i * (span / this.titleDemoBooks.length)) % span;
          img.setPosition(this.railLeftX + phase, this.railY);
        });
        return;
      }
      if (this.screen !== "playing") return;
      if (this.pauseLockSeconds > 0) {
        this.pauseLockSeconds = Math.max(0, this.pauseLockSeconds - dt);
        if (this.pauseLockSeconds === 0) {
          this.emitHud();
        }
      }
      const spawnInterval = Math.max(3.6, 6.4 - (this.wave - 1) * 0.65);
      this.spawnTimer -= dt;
      const maxQueue = 5;
      if (this.spawnTimer <= 0) {
        if (this.railBooks.length < maxQueue) {
          this.spawnBook();
          this.spawnTimer = spawnInterval;
        } else {
          this.spawnTimer = 0.8;
        }
      }
      const railSpeed = 190;
      for (const b of this.railBooks) {
        if (b.isDragging || b.isRouting) continue;
        const targetX = this.getSlotTargetX(b.slotIndex);
        if (b.x < targetX) {
          b.x = Math.min(targetX, b.x + railSpeed * dt);
        } else if (b.x > targetX) {
          b.x = Math.max(targetX, b.x - railSpeed * dt);
        }
        b.y = this.railY;
        b.sprite.setPosition(b.x, b.y);
      }
      const isOverflowing = this.railBooks.length >= maxQueue;
      if (isOverflowing) {
        this.overflowSeconds += dt;
        this.overflowBarBg.setVisible(true);
        this.overflowBarFill.setVisible(true);
        this.overflowLabel.setVisible(true);
        const ratio = import_phaser.default.Math.Clamp(this.overflowSeconds / this.maxOverflowSeconds, 0, 1);
        this.overflowBarFill.setSize(116 * ratio, 6);
        if (this.overflowSeconds >= this.maxOverflowSeconds) {
          this.overflowSeconds = 0;
          this.lives = Math.max(0, this.lives - 1);
          this.streak = 0;
          this.audio.play("error", { volume: 0.95 });
          this.cameras.main.shake(220, 5e-3);
          this.callbacks.onToast("Shelf Overflow! Lost 1 Curator Seal \u2014 clearing the front book!", "error", 2400);
          const front = this.getActiveBook();
          if (front) {
            this.railBooks = this.railBooks.filter((b) => b.instanceId !== front.instanceId);
            front.sprite.destroy();
            this.reassignBookSlots();
          }
          if (this.lives <= 0) {
            this.triggerGameOver();
            return;
          }
          this.emitHud();
        }
      } else if (this.overflowSeconds > 0) {
        this.overflowSeconds = Math.max(0, this.overflowSeconds - dt * 2.2);
        if (this.overflowSeconds <= 0.01) {
          this.overflowBarBg.setVisible(false);
          this.overflowBarFill.setVisible(false);
          this.overflowLabel.setVisible(false);
        } else {
          const ratio = import_phaser.default.Math.Clamp(this.overflowSeconds / this.maxOverflowSeconds, 0, 1);
          this.overflowBarFill.setSize(116 * ratio, 6);
        }
      }
      if (this.powerUps.catActiveSeconds > 0) {
        this.powerUps.catActiveSeconds = Math.max(0, this.powerUps.catActiveSeconds - dt);
        this.catBobPhase += dt * 7;
        const targetCatX = this.gateX - 54 + Math.sin(this.catBobPhase * 0.5) * 28;
        const targetCatY = this.railY - 40 + Math.abs(Math.sin(this.catBobPhase)) * -8;
        this.catSprite.x = import_phaser.default.Math.Linear(this.catSprite.x, targetCatX, Math.min(1, dt * 6));
        this.catSprite.y = import_phaser.default.Math.Linear(this.catSprite.y, targetCatY, Math.min(1, dt * 6));
        this.catRouteCooldown -= dt;
        if (this.catRouteCooldown <= 0) {
          const active = this.getActiveBook();
          if (active && active.x >= this.gateX - 130) {
            this.selectGate(active.entry.genre, true);
            this.routeSpecificBook(active, active.entry.genre, true, 0);
            this.catRouteCooldown = 1.15;
          }
        }
        if (this.powerUps.catActiveSeconds <= 0) {
          this.catSprite.setVisible(false);
          this.callbacks.onToast("Sorting Cat took a well-earned nap!", "info", 1600);
          this.emitHud();
        }
      }
    }
    drawBeltTicks() {
      const g = this.beltTickGraphics;
      g.clear();
      g.lineStyle(2, 3892042, 0.55);
      const left = this.railLeftX + 12;
      const right = this.railRightX - 12;
      for (let x = left + this.beltOffset; x < right; x += 28) {
        g.lineBetween(x, this.railY - 14, x, this.railY + 14);
      }
    }
    spawnGoldSparks(x, y, count) {
      const emitter = this.add.particles(x, y, "gold_spark", {
        speed: { min: 40, max: 135 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.7, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: 480,
        quantity: count,
        emitting: false
      });
      emitter.setDepth(30);
      emitter.explode(count);
      this.time.delayedCall(550, () => emitter.destroy());
    }
    spawnFloatingText(x, y, label, color) {
      const txt = this.add.text(x, y, label, {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "18px",
        fontStyle: "bold",
        color,
        stroke: "#241208",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(32);
      this.tweens.add({
        targets: txt,
        y: y - 34,
        alpha: 0,
        duration: 850,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    pollGamepad(dt) {
      if (!navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      this.gamepadDirCooldown = Math.max(0, this.gamepadDirCooldown - dt);
      const buttons = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => Boolean(buttons[idx] && !this.lastGamepadButtons[idx]);
      if (this.screen === "title" && (justPressed(0) || justPressed(9))) {
        this.startNewShift();
      } else if (this.screen === "playing") {
        const idx = GENRES.findIndex((g) => g.id === this.selectedGenre);
        const axX = pad.axes[0] ?? 0;
        const axY = pad.axes[1] ?? 0;
        if (this.gamepadDirCooldown <= 0) {
          let nextIdx = idx;
          if (axX > 0.55 || justPressed(15)) nextIdx = (idx + 1) % GENRES.length;
          else if (axX < -0.55 || justPressed(14)) nextIdx = (idx - 1 + GENRES.length) % GENRES.length;
          else if (axY > 0.55 || justPressed(13)) nextIdx = (idx + 3) % GENRES.length;
          else if (axY < -0.55 || justPressed(12)) nextIdx = (idx + 3) % GENRES.length;
          if (nextIdx !== idx) {
            this.selectGate(GENRES[nextIdx].id, false);
            this.gamepadDirCooldown = 0.22;
          }
        }
        if (justPressed(0)) this.routeActiveBookTo(this.selectedGenre);
        if (justPressed(2)) this.triggerPowerUp("cat");
        if (justPressed(3)) this.triggerPowerUp("magnify");
        if (justPressed(1)) this.triggerPowerUp("magnet");
      }
      this.lastGamepadButtons = buttons;
    }
    // ==================== STATE SNAPSHOT ====================
    getHudSnapshot() {
      const active = this.getActiveBook();
      const activeInspection = active ? {
        instanceId: active.instanceId,
        entry: active.entry,
        foundClueIds: [...active.foundClueIds],
        hitRedHerringIds: [...active.hitRedHerringIds],
        magnified: active.magnified
      } : null;
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        streak: this.streak,
        multiplier: this.getMultiplier(),
        bestStreak: this.bestStreak,
        wave: this.wave,
        lives: this.lives,
        maxLives: this.maxLives,
        shelvedCount: this.shelvedCount,
        mistakesCount: this.mistakesCount,
        queueCount: this.railBooks.length,
        overflowRatio: import_phaser.default.Math.Clamp(this.overflowSeconds / this.maxOverflowSeconds, 0, 1),
        pauseLockSeconds: this.pauseLockSeconds,
        selectedGenre: this.selectedGenre,
        powerUps: { ...this.powerUps },
        activeBook: activeInspection
      };
    }
    getGatePosition() {
      return { x: Math.round(this.gateX), y: Math.round(this.railY) };
    }
    emitHud() {
      this.callbacks?.onHudUpdate(this.getHudSnapshot());
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/ui/OverlayUI.ts
  var OverlayUI = class extends eventemitter3_default {
    hudTop;
    deskColumn;
    scoreEl;
    waveEl;
    streakEl;
    sealsEl;
    muteBtn;
    restartBtn;
    toastEl;
    bookTitleEl;
    bookAuthorEl;
    cluePillEl;
    excerptBodyEl;
    clueNotesEl;
    cardHintEl;
    pwrCatBtn;
    pwrMagnifyBtn;
    pwrMagnetBtn;
    pwrCatCount;
    pwrMagnifyCount;
    pwrMagnetCount;
    titleModal;
    gameoverModal;
    startBtn;
    playAgainBtn;
    titleControlsCaption;
    sumRankEl;
    sumScoreEl;
    sumBestEl;
    sumShelvedEl;
    sumStreakEl;
    toastTimer = null;
    lastRenderedBookKey = "";
    isCoarsePointer = false;
    constructor() {
      super();
      this.hudTop = document.getElementById("hud-top");
      this.deskColumn = document.getElementById("desk-column");
      this.scoreEl = document.getElementById("hud-score");
      this.waveEl = document.getElementById("hud-wave");
      this.streakEl = document.getElementById("hud-streak");
      this.sealsEl = document.getElementById("hud-seals");
      this.muteBtn = document.getElementById("btn-mute");
      this.restartBtn = document.getElementById("btn-restart");
      this.toastEl = document.getElementById("toast-banner");
      this.bookTitleEl = document.getElementById("book-title");
      this.bookAuthorEl = document.getElementById("book-author");
      this.cluePillEl = document.getElementById("clue-pill");
      this.excerptBodyEl = document.getElementById("excerpt-body");
      this.clueNotesEl = document.getElementById("clue-notes");
      this.cardHintEl = document.getElementById("card-hint-text");
      this.pwrCatBtn = document.getElementById("pwr-cat");
      this.pwrMagnifyBtn = document.getElementById("pwr-magnify");
      this.pwrMagnetBtn = document.getElementById("pwr-magnet");
      this.pwrCatCount = document.getElementById("pwr-cat-count");
      this.pwrMagnifyCount = document.getElementById("pwr-magnify-count");
      this.pwrMagnetCount = document.getElementById("pwr-magnet-count");
      this.titleModal = document.getElementById("title-modal");
      this.gameoverModal = document.getElementById("gameover-modal");
      this.startBtn = document.getElementById("btn-start");
      this.playAgainBtn = document.getElementById("btn-play-again");
      this.titleControlsCaption = document.getElementById("title-controls-caption");
      this.sumRankEl = document.getElementById("summary-rank");
      this.sumScoreEl = document.getElementById("sum-score");
      this.sumBestEl = document.getElementById("sum-best");
      this.sumShelvedEl = document.getElementById("sum-shelved");
      this.sumStreakEl = document.getElementById("sum-streak");
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.applyDeviceCopy();
      this.bindEvents();
    }
    applyDeviceCopy() {
      if (this.isCoarsePointer) {
        this.titleControlsCaption.textContent = "Tap genre shelves or drag books to route \xB7 Tap clue phrases to highlight";
        this.cardHintEl.textContent = "Tap clues to highlight \xB7 Tap a shelf to route";
      } else {
        this.titleControlsCaption.textContent = "Click shelves or press 1\u20136 to route \xB7 Drag books directly \xB7 Q/W/E for Power-Ups";
        this.cardHintEl.textContent = "Click clue phrases (+bonus) \xB7 Press 1\u20136 or click a shelf";
      }
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => this.emit("start"));
      this.playAgainBtn.addEventListener("click", () => this.emit("restart"));
      this.restartBtn.addEventListener("click", () => this.emit("restart"));
      this.muteBtn.addEventListener("click", () => this.emit("toggleMute"));
      this.pwrCatBtn.addEventListener("click", () => this.emit("powerUp", "cat"));
      this.pwrMagnifyBtn.addEventListener("click", () => this.emit("powerUp", "magnify"));
      this.pwrMagnetBtn.addEventListener("click", () => this.emit("powerUp", "magnet"));
      this.titleModal.addEventListener("click", (e) => {
        if (e.target === this.titleModal) {
          this.emit("start");
        }
      });
    }
    setMutedLabel(muted) {
      this.muteBtn.textContent = muted ? "Sound: Off" : "Sound: On";
    }
    showToast(message, kind = "info", durationMs = 2100) {
      this.toastEl.textContent = message;
      this.toastEl.className = `toast-banner visible ${kind === "info" ? "" : kind}`;
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
        this.toastTimer = null;
      }, durationMs);
    }
    render(snap) {
      const isPlaying = snap.screen === "playing";
      const isTitle = snap.screen === "title";
      const isGameOver = snap.screen === "gameover";
      this.hudTop.classList.toggle("visible", isPlaying);
      this.deskColumn.classList.toggle("visible", isPlaying);
      this.titleModal.classList.toggle("hidden", !isTitle);
      this.gameoverModal.classList.toggle("hidden", !isGameOver);
      this.scoreEl.textContent = snap.score.toLocaleString();
      this.waveEl.textContent = `${snap.wave}`;
      this.streakEl.textContent = `x${snap.multiplier} Streak (${snap.streak})`;
      this.streakEl.classList.toggle("hot", snap.multiplier >= 3);
      if (this.sealsEl.childElementCount !== snap.maxLives) {
        this.sealsEl.innerHTML = "";
        for (let i = 0; i < snap.maxLives; i++) {
          const pip = document.createElement("span");
          pip.className = "seal-pip";
          this.sealsEl.appendChild(pip);
        }
      }
      for (let i = 0; i < snap.maxLives; i++) {
        const pip = this.sealsEl.children[i];
        if (pip) {
          pip.classList.toggle("lost", i >= snap.lives);
        }
      }
      this.pwrCatCount.textContent = snap.powerUps.catActiveSeconds > 0 ? `${Math.ceil(snap.powerUps.catActiveSeconds)}s` : `${snap.powerUps.cat}`;
      this.pwrCatBtn.classList.toggle("active", snap.powerUps.catActiveSeconds > 0);
      this.pwrCatBtn.disabled = snap.powerUps.cat <= 0 && snap.powerUps.catActiveSeconds <= 0;
      this.pwrMagnifyCount.textContent = `${snap.powerUps.magnify}`;
      this.pwrMagnifyBtn.disabled = snap.powerUps.magnify <= 0 || !snap.activeBook || snap.activeBook.magnified;
      this.pwrMagnetCount.textContent = `${snap.powerUps.magnet}`;
      this.pwrMagnetBtn.disabled = snap.powerUps.magnet <= 0 || snap.queueCount <= 0;
      this.renderBookInspection(snap.activeBook, snap.pauseLockSeconds > 0);
      if (isGameOver) {
        this.sumScoreEl.textContent = snap.score.toLocaleString();
        this.sumBestEl.textContent = snap.bestScore.toLocaleString();
        this.sumShelvedEl.textContent = `${snap.shelvedCount}`;
        this.sumStreakEl.textContent = `x${Math.min(5, 1 + Math.floor(snap.bestStreak / 3))} (${snap.bestStreak})`;
        if (snap.shelvedCount >= 20) {
          this.sumRankEl.textContent = "Master Literary Curator! Every wing of the bookshop shines.";
        } else if (snap.shelvedCount >= 10) {
          this.sumRankEl.textContent = "Seasoned Bookseller! Sharp eye for subtle genre clues.";
        } else {
          this.sumRankEl.textContent = "Apprentice Curator! Spot the signature clues and build your streak.";
        }
      }
    }
    renderBookInspection(book, isPaused) {
      const key = book ? `${book.instanceId}:${book.foundClueIds.join(",")}:${book.hitRedHerringIds.join(",")}:${book.magnified ? 1 : 0}:${isPaused ? 1 : 0}` : "empty";
      if (key === this.lastRenderedBookKey) return;
      this.lastRenderedBookKey = key;
      if (!book) {
        this.bookTitleEl.textContent = "Awaiting Volume...";
        this.bookAuthorEl.textContent = "Next book arriving on the brass rail";
        this.cluePillEl.textContent = "Clues 0/0";
        this.cluePillEl.className = "clue-pill";
        this.excerptBodyEl.innerHTML = '<div class="excerpt-empty">Next volume gliding onto the sorting gate...</div>';
        this.clueNotesEl.innerHTML = "";
        return;
      }
      const { entry, foundClueIds, hitRedHerringIds, magnified } = book;
      const trueClues = entry.clues.filter((c) => !c.isRedHerring);
      const hasRedHerring = entry.clues.some((c) => c.isRedHerring);
      this.bookTitleEl.textContent = entry.title;
      this.bookAuthorEl.textContent = `by ${entry.author}`;
      if (hasRedHerring && !magnified) {
        this.cluePillEl.textContent = `Tricky \xB7 ${foundClueIds.length}/${trueClues.length}`;
        this.cluePillEl.className = "clue-pill tricky";
      } else {
        this.cluePillEl.textContent = `Clues ${foundClueIds.length}/${trueClues.length}`;
        this.cluePillEl.className = "clue-pill";
      }
      const text = entry.excerpt;
      const matches = [];
      for (const clue of entry.clues) {
        const idx = text.indexOf(clue.phrase);
        if (idx !== -1) {
          matches.push({
            start: idx,
            end: idx + clue.phrase.length,
            clueId: clue.id,
            isRedHerring: Boolean(clue.isRedHerring)
          });
        }
      }
      matches.sort((a, b) => a.start - b.start);
      this.excerptBodyEl.innerHTML = "";
      let cursor = 0;
      for (const m of matches) {
        if (m.start < cursor) continue;
        if (m.start > cursor) {
          this.excerptBodyEl.appendChild(document.createTextNode(text.slice(cursor, m.start)));
        }
        const span = document.createElement("span");
        span.className = "clue-phrase";
        span.textContent = text.slice(m.start, m.end);
        const isFound = foundClueIds.includes(m.clueId);
        const isHitHerring = hitRedHerringIds.includes(m.clueId);
        if (isFound) {
          span.classList.add("found");
        } else if (isHitHerring) {
          span.classList.add("red-herring-hit");
        } else if (magnified && m.isRedHerring) {
          span.classList.add("red-herring-dimmed");
        }
        span.addEventListener("click", (ev) => {
          ev.stopPropagation();
          this.emit("clueClick", m.clueId);
        });
        this.excerptBodyEl.appendChild(span);
        cursor = m.end;
      }
      if (cursor < text.length) {
        this.excerptBodyEl.appendChild(document.createTextNode(text.slice(cursor)));
      }
      this.clueNotesEl.innerHTML = "";
      for (const clue of entry.clues) {
        if (foundClueIds.includes(clue.id)) {
          const tag = document.createElement("span");
          tag.className = "clue-tag";
          tag.textContent = `\u2726 ${clue.label}`;
          this.clueNotesEl.appendChild(tag);
        } else if (hitRedHerringIds.includes(clue.id)) {
          const tag = document.createElement("span");
          tag.className = "clue-tag herring";
          tag.textContent = `\u2715 ${clue.label}`;
          this.clueNotesEl.appendChild(tag);
        }
      }
      if (this.clueNotesEl.childElementCount === 0 && isPaused) {
        const tag = document.createElement("span");
        tag.className = "clue-tag herring";
        tag.textContent = "Gate resetting...";
        this.clueNotesEl.appendChild(tag);
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new BookshopAudio();
    void audio.preload();
    const overlay = new OverlayUI();
    overlay.setMutedLabel(audio.isMuted());
    let bestScore = await loadState("curators_rail_best_score", 0);
    if (!Number.isFinite(bestScore) || bestScore < 0) {
      bestScore = 0;
    }
    const scene = new BookshopScene();
    let latestSnapshot = {
      screen: "title",
      score: 0,
      bestScore,
      streak: 0,
      multiplier: 1,
      bestStreak: 0,
      wave: 1,
      lives: 5,
      maxLives: 5,
      shelvedCount: 0,
      mistakesCount: 0,
      queueCount: 0,
      overflowRatio: 0,
      pauseLockSeconds: 0,
      selectedGenre: "memoir",
      powerUps: { cat: 1, magnify: 1, magnet: 1, catActiveSeconds: 0 },
      activeBook: null
    };
    scene.configure(
      audio,
      {
        onHudUpdate: (snap) => {
          latestSnapshot = snap;
          overlay.render(snap);
          syncWindowGame();
        },
        onToast: (msg, kind, durationMs) => {
          overlay.showToast(msg, kind, durationMs);
        },
        onBestScore: (nextBest) => {
          bestScore = Math.max(bestScore, nextBest);
          void saveState("curators_rail_best_score", bestScore);
        }
      },
      bestScore
    );
    overlay.on("start", () => {
      scene.startNewShift();
    });
    overlay.on("restart", () => {
      scene.startNewShift();
    });
    overlay.on("toggleMute", () => {
      const muted = audio.toggleMute();
      overlay.setMutedLabel(muted);
    });
    overlay.on("clueClick", (clueId) => {
      scene.handleClueClick(clueId);
    });
    overlay.on("powerUp", (id) => {
      scene.triggerPowerUp(id);
    });
    overlay.on("routeGenre", (genre) => {
      scene.routeActiveBookTo(genre);
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#23140c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          scene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          scene.setPaused(false);
        });
      }
    });
    registerAutoSave(
      () => ({
        curators_rail_best_score: Math.max(bestScore, latestSnapshot.bestScore)
      }),
      { intervalMs: 12e3 }
    );
    const handle = {
      state: {
        screen: "title",
        score: 0,
        bestScore,
        lives: 5,
        streak: 0,
        multiplier: 1,
        wave: 1,
        shelvedCount: 0,
        queueCount: 0,
        selectedGenre: "memoir",
        activeBookGenre: null,
        player: { x: 400, y: 360 },
        powerUps: { cat: 1, magnify: 1, magnet: 1, catActiveSeconds: 0 }
      },
      sim(seconds) {
        scene.sim(seconds);
        syncWindowGame();
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      routeTo(genre) {
        scene.routeActiveBookTo(genre);
        syncWindowGame();
      },
      triggerPowerUp(id) {
        scene.triggerPowerUp(id);
        syncWindowGame();
      },
      startGame() {
        scene.startNewShift();
        syncWindowGame();
      }
    };
    function syncWindowGame() {
      handle.state.screen = latestSnapshot.screen;
      handle.state.score = latestSnapshot.score;
      handle.state.bestScore = latestSnapshot.bestScore;
      handle.state.lives = latestSnapshot.lives;
      handle.state.streak = latestSnapshot.streak;
      handle.state.multiplier = latestSnapshot.multiplier;
      handle.state.wave = latestSnapshot.wave;
      handle.state.shelvedCount = latestSnapshot.shelvedCount;
      handle.state.queueCount = latestSnapshot.queueCount;
      handle.state.selectedGenre = latestSnapshot.selectedGenre;
      handle.state.activeBookGenre = latestSnapshot.activeBook?.entry.genre ?? null;
      handle.state.player = scene.getGatePosition();
      handle.state.powerUps = { ...latestSnapshot.powerUps };
    }
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXJBNGRQSy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9va3Nob3BTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9ib29rcy50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy91aS9PdmVybGF5VUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBCb29rc2hvcEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCb29rc2hvcFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQm9va3Nob3BTY2VuZSc7XG5pbXBvcnQgeyBPdmVybGF5VUkgfSBmcm9tICcuL3VpL092ZXJsYXlVSSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUsIEdlbnJlSWQsIEh1ZFNuYXBzaG90LCBQb3dlclVwSWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBTcGVjdHJhbCBmb250cyB0byBsb2FkIGJlZm9yZSByZW5kZXJpbmcgY2FudmFzIHR5cG9ncmFwaHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IHJlYWRpbmVzcyBmYWxsYmFja1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IEJvb2tzaG9wQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5wcmVsb2FkKCk7XG5cbiAgY29uc3Qgb3ZlcmxheSA9IG5ldyBPdmVybGF5VUkoKTtcbiAgb3ZlcmxheS5zZXRNdXRlZExhYmVsKGF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgbGV0IGJlc3RTY29yZSA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KCdjdXJhdG9yc19yYWlsX2Jlc3Rfc2NvcmUnLCAwKTtcbiAgaWYgKCFOdW1iZXIuaXNGaW5pdGUoYmVzdFNjb3JlKSB8fCBiZXN0U2NvcmUgPCAwKSB7XG4gICAgYmVzdFNjb3JlID0gMDtcbiAgfVxuXG4gIGNvbnN0IHNjZW5lID0gbmV3IEJvb2tzaG9wU2NlbmUoKTtcblxuICBsZXQgbGF0ZXN0U25hcHNob3Q6IEh1ZFNuYXBzaG90ID0ge1xuICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICBzY29yZTogMCxcbiAgICBiZXN0U2NvcmUsXG4gICAgc3RyZWFrOiAwLFxuICAgIG11bHRpcGxpZXI6IDEsXG4gICAgYmVzdFN0cmVhazogMCxcbiAgICB3YXZlOiAxLFxuICAgIGxpdmVzOiA1LFxuICAgIG1heExpdmVzOiA1LFxuICAgIHNoZWx2ZWRDb3VudDogMCxcbiAgICBtaXN0YWtlc0NvdW50OiAwLFxuICAgIHF1ZXVlQ291bnQ6IDAsXG4gICAgb3ZlcmZsb3dSYXRpbzogMCxcbiAgICBwYXVzZUxvY2tTZWNvbmRzOiAwLFxuICAgIHNlbGVjdGVkR2VucmU6ICdtZW1vaXInLFxuICAgIHBvd2VyVXBzOiB7IGNhdDogMSwgbWFnbmlmeTogMSwgbWFnbmV0OiAxLCBjYXRBY3RpdmVTZWNvbmRzOiAwIH0sXG4gICAgYWN0aXZlQm9vazogbnVsbCxcbiAgfTtcblxuICBzY2VuZS5jb25maWd1cmUoXG4gICAgYXVkaW8sXG4gICAge1xuICAgICAgb25IdWRVcGRhdGU6IChzbmFwKSA9PiB7XG4gICAgICAgIGxhdGVzdFNuYXBzaG90ID0gc25hcDtcbiAgICAgICAgb3ZlcmxheS5yZW5kZXIoc25hcCk7XG4gICAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgICB9LFxuICAgICAgb25Ub2FzdDogKG1zZywga2luZCwgZHVyYXRpb25NcykgPT4ge1xuICAgICAgICBvdmVybGF5LnNob3dUb2FzdChtc2csIGtpbmQsIGR1cmF0aW9uTXMpO1xuICAgICAgfSxcbiAgICAgIG9uQmVzdFNjb3JlOiAobmV4dEJlc3QpID0+IHtcbiAgICAgICAgYmVzdFNjb3JlID0gTWF0aC5tYXgoYmVzdFNjb3JlLCBuZXh0QmVzdCk7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKCdjdXJhdG9yc19yYWlsX2Jlc3Rfc2NvcmUnLCBiZXN0U2NvcmUpO1xuICAgICAgfSxcbiAgICB9LFxuICAgIGJlc3RTY29yZSxcbiAgKTtcblxuICAvLyBXaXJlIFVJIG92ZXJsYXkgZXZlbnRzIHRvIHNjZW5lXG4gIG92ZXJsYXkub24oJ3N0YXJ0JywgKCkgPT4ge1xuICAgIHNjZW5lLnN0YXJ0TmV3U2hpZnQoKTtcbiAgfSk7XG4gIG92ZXJsYXkub24oJ3Jlc3RhcnQnLCAoKSA9PiB7XG4gICAgc2NlbmUuc3RhcnROZXdTaGlmdCgpO1xuICB9KTtcbiAgb3ZlcmxheS5vbigndG9nZ2xlTXV0ZScsICgpID0+IHtcbiAgICBjb25zdCBtdXRlZCA9IGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBvdmVybGF5LnNldE11dGVkTGFiZWwobXV0ZWQpO1xuICB9KTtcbiAgb3ZlcmxheS5vbignY2x1ZUNsaWNrJywgKGNsdWVJZCkgPT4ge1xuICAgIHNjZW5lLmhhbmRsZUNsdWVDbGljayhjbHVlSWQpO1xuICB9KTtcbiAgb3ZlcmxheS5vbigncG93ZXJVcCcsIChpZDogUG93ZXJVcElkKSA9PiB7XG4gICAgc2NlbmUudHJpZ2dlclBvd2VyVXAoaWQpO1xuICB9KTtcbiAgb3ZlcmxheS5vbigncm91dGVHZW5yZScsIChnZW5yZTogR2VucmVJZCkgPT4ge1xuICAgIHNjZW5lLnJvdXRlQWN0aXZlQm9va1RvKGdlbnJlKTtcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMyMzE0MGMnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIFBlcmlvZGljICYgdGFiLWNsb3NlIGF1dG8tc2F2ZSBvZiBsaWZldGltZSBiZXN0IHNjb3JlXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4gKHtcbiAgICAgIGN1cmF0b3JzX3JhaWxfYmVzdF9zY29yZTogTWF0aC5tYXgoYmVzdFNjb3JlLCBsYXRlc3RTbmFwc2hvdC5iZXN0U2NvcmUpLFxuICAgIH0pLFxuICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgKTtcblxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgc3RhdGU6IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgYmVzdFNjb3JlLFxuICAgICAgbGl2ZXM6IDUsXG4gICAgICBzdHJlYWs6IDAsXG4gICAgICBtdWx0aXBsaWVyOiAxLFxuICAgICAgd2F2ZTogMSxcbiAgICAgIHNoZWx2ZWRDb3VudDogMCxcbiAgICAgIHF1ZXVlQ291bnQ6IDAsXG4gICAgICBzZWxlY3RlZEdlbnJlOiAnbWVtb2lyJyxcbiAgICAgIGFjdGl2ZUJvb2tHZW5yZTogbnVsbCxcbiAgICAgIHBsYXllcjogeyB4OiA0MDAsIHk6IDM2MCB9LFxuICAgICAgcG93ZXJVcHM6IHsgY2F0OiAxLCBtYWduaWZ5OiAxLCBtYWduZXQ6IDEsIGNhdEFjdGl2ZVNlY29uZHM6IDAgfSxcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNpbShzZWNvbmRzKTtcbiAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICByb3V0ZVRvKGdlbnJlOiBHZW5yZUlkKSB7XG4gICAgICBzY2VuZS5yb3V0ZUFjdGl2ZUJvb2tUbyhnZW5yZSk7XG4gICAgICBzeW5jV2luZG93R2FtZSgpO1xuICAgIH0sXG4gICAgdHJpZ2dlclBvd2VyVXAoaWQ6IFBvd2VyVXBJZCkge1xuICAgICAgc2NlbmUudHJpZ2dlclBvd2VyVXAoaWQpO1xuICAgICAgc3luY1dpbmRvd0dhbWUoKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIHNjZW5lLnN0YXJ0TmV3U2hpZnQoKTtcbiAgICAgIHN5bmNXaW5kb3dHYW1lKCk7XG4gICAgfSxcbiAgfTtcblxuICBmdW5jdGlvbiBzeW5jV2luZG93R2FtZSgpOiB2b2lkIHtcbiAgICBoYW5kbGUuc3RhdGUuc2NyZWVuID0gbGF0ZXN0U25hcHNob3Quc2NyZWVuO1xuICAgIGhhbmRsZS5zdGF0ZS5zY29yZSA9IGxhdGVzdFNuYXBzaG90LnNjb3JlO1xuICAgIGhhbmRsZS5zdGF0ZS5iZXN0U2NvcmUgPSBsYXRlc3RTbmFwc2hvdC5iZXN0U2NvcmU7XG4gICAgaGFuZGxlLnN0YXRlLmxpdmVzID0gbGF0ZXN0U25hcHNob3QubGl2ZXM7XG4gICAgaGFuZGxlLnN0YXRlLnN0cmVhayA9IGxhdGVzdFNuYXBzaG90LnN0cmVhaztcbiAgICBoYW5kbGUuc3RhdGUubXVsdGlwbGllciA9IGxhdGVzdFNuYXBzaG90Lm11bHRpcGxpZXI7XG4gICAgaGFuZGxlLnN0YXRlLndhdmUgPSBsYXRlc3RTbmFwc2hvdC53YXZlO1xuICAgIGhhbmRsZS5zdGF0ZS5zaGVsdmVkQ291bnQgPSBsYXRlc3RTbmFwc2hvdC5zaGVsdmVkQ291bnQ7XG4gICAgaGFuZGxlLnN0YXRlLnF1ZXVlQ291bnQgPSBsYXRlc3RTbmFwc2hvdC5xdWV1ZUNvdW50O1xuICAgIGhhbmRsZS5zdGF0ZS5zZWxlY3RlZEdlbnJlID0gbGF0ZXN0U25hcHNob3Quc2VsZWN0ZWRHZW5yZTtcbiAgICBoYW5kbGUuc3RhdGUuYWN0aXZlQm9va0dlbnJlID0gbGF0ZXN0U25hcHNob3QuYWN0aXZlQm9vaz8uZW50cnkuZ2VucmUgPz8gbnVsbDtcbiAgICBoYW5kbGUuc3RhdGUucGxheWVyID0gc2NlbmUuZ2V0R2F0ZVBvc2l0aW9uKCk7XG4gICAgaGFuZGxlLnN0YXRlLnBvd2VyVXBzID0geyAuLi5sYXRlc3RTbmFwc2hvdC5wb3dlclVwcyB9O1xuICB9XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICd0aWNrJ1xuICB8ICdwYWdlX3R1cm4nXG4gIHwgJ2hpZ2hsaWdodCdcbiAgfCAnc2hlbGZfdGh1ZCdcbiAgfCAnY2F0X21lb3cnXG4gIHwgJ3N0cmVhaydcbiAgfCAnZXJyb3InXG4gIHwgJ21hZ25ldCdcbiAgfCAnZ2F0ZV9zd2l0Y2gnO1xuXG5jb25zdCBTRlhfVVJMUzogUmVjb3JkPFNmeEtleSwgc3RyaW5nPiA9IHtcbiAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxuICBwYWdlX3R1cm46ICdhc3NldHMvYXVkaW8vc2Z4X3BhZ2VfdHVybi53YXYnLFxuICBoaWdobGlnaHQ6ICdhc3NldHMvYXVkaW8vc2Z4X2hpZ2hsaWdodC53YXYnLFxuICBzaGVsZl90aHVkOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaGVsZl90aHVkLndhdicsXG4gIGNhdF9tZW93OiAnYXNzZXRzL2F1ZGlvL3NmeF9jYXRfbWVvdy53YXYnLFxuICBzdHJlYWs6ICdhc3NldHMvYXVkaW8vc2Z4X3N0cmVhay53YXYnLFxuICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgbWFnbmV0OiAnYXNzZXRzL2F1ZGlvL3NmeF9tYWduZXQud2F2JyxcbiAgZ2F0ZV9zd2l0Y2g6ICdhc3NldHMvYXVkaW8vc2Z4X2dhdGVfc3dpdGNoLndhdicsXG59O1xuXG5jb25zdCBCR01fVVJMID0gJ2Fzc2V0cy9hdWRpby9ib29rc2hvcF9iZ20ubXAzJztcblxuZXhwb3J0IGNsYXNzIEJvb2tzaG9wQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2N1cmF0b3JzX3JhaWxfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiBCR01fVVJMLFxuICAgICAgLi4uU0ZYX1VSTFMsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuODUsXG4gICAgICByYXRlOiBvcHRzPy5yYXRlID8/IDEsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA0LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbmV4dCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBCT09LX0xJQlJBUlksIEdFTlJFUywgR0VOUkVfTUFQLCBwaWNrQm9va0ZvcldhdmUgfSBmcm9tICcuLi9kYXRhL2Jvb2tzJztcbmltcG9ydCB0eXBlIHsgQm9va3Nob3BBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgQWN0aXZlQm9va0luc3BlY3Rpb24sXG4gIEJvb2tFbnRyeSxcbiAgR2FtZVNjcmVlbixcbiAgR2VucmVDb25maWcsXG4gIEdlbnJlSWQsXG4gIEh1ZFNuYXBzaG90LFxuICBQb3dlclVwSWQsXG4gIFBvd2VyVXBTdGF0ZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUmFpbEJvb2sge1xuICBpbnN0YW5jZUlkOiBudW1iZXI7XG4gIGVudHJ5OiBCb29rRW50cnk7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYm9va0ltZzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBnbG93UmluZzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHNsb3RJbmRleDogbnVtYmVyO1xuICBmb3VuZENsdWVJZHM6IHN0cmluZ1tdO1xuICBoaXRSZWRIZXJyaW5nSWRzOiBzdHJpbmdbXTtcbiAgbWFnbmlmaWVkOiBib29sZWFuO1xuICBpc0RyYWdnaW5nOiBib29sZWFuO1xuICBpc1JvdXRpbmc6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBTaGVsZkRpc3BsYXkge1xuICBjb25maWc6IEdlbnJlQ29uZmlnO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNoZWxmSW1nOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGhpZ2hsaWdodEZyYW1lOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwbGFxdWVCZzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcGxhcXVlVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGNvdW50VGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIG1pbmlCb29rc0dyb3VwOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgc2hlbHZlZENvdW50OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgQm9va3Nob3BTY2VuZUNhbGxiYWNrcyB7XG4gIG9uSHVkVXBkYXRlOiAoc25hcDogSHVkU25hcHNob3QpID0+IHZvaWQ7XG4gIG9uVG9hc3Q6IChtc2c6IHN0cmluZywga2luZD86ICdpbmZvJyB8ICdzdWNjZXNzJyB8ICdlcnJvcicsIGR1cmF0aW9uTXM/OiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uQmVzdFNjb3JlOiAoc2NvcmU6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIEJvb2tzaG9wU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogQm9va3Nob3BBdWRpbztcbiAgcHJpdmF0ZSBjYWxsYmFja3MhOiBCb29rc2hvcFNjZW5lQ2FsbGJhY2tzO1xuXG4gIC8vIFdvcmxkIGRpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIGZsb29yQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmFpbEdyb3VwITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBjb252ZXlvclRpbGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIGJlbHRUaWNrR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2F0ZVJpbmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2F0ZVBvaW50ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGNodXRlV2FybmluZ0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG92ZXJmbG93QmFyQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIG92ZXJmbG93QmFyRmlsbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgb3ZlcmZsb3dMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNhdFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBtYWduZXRGeFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBmeEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgc2hlbHZlczogTWFwPEdlbnJlSWQsIFNoZWxmRGlzcGxheT4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgcmFpbEJvb2tzOiBSYWlsQm9va1tdID0gW107XG4gIHByaXZhdGUgdGl0bGVEZW1vQm9va3M6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5IChyZWNvbXB1dGVkIG9uIHJlc2l6ZSlcbiAgcHJpdmF0ZSBmbG9vcldpZHRoID0gODAwO1xuICBwcml2YXRlIGZsb29ySGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIHJhaWxZID0gMzYwO1xuICBwcml2YXRlIHJhaWxMZWZ0WCA9IDcwO1xuICBwcml2YXRlIHJhaWxSaWdodFggPSA2OTA7XG4gIHByaXZhdGUgZ2F0ZVggPSA2MzA7XG4gIHByaXZhdGUgYm9va1NwYWNpbmcgPSA5ODtcbiAgcHJpdmF0ZSBib29rU2NhbGUgPSAwLjI3O1xuICBwcml2YXRlIGJlbHRPZmZzZXQgPSAwO1xuXG4gIC8vIEdhbWVwbGF5IHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIHdhdmUgPSAxO1xuICBwcml2YXRlIGxpdmVzID0gNTtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhMaXZlcyA9IDU7XG4gIHByaXZhdGUgc2hlbHZlZENvdW50ID0gMDtcbiAgcHJpdmF0ZSBtaXN0YWtlc0NvdW50ID0gMDtcbiAgcHJpdmF0ZSBzZWxlY3RlZEdlbnJlOiBHZW5yZUlkID0gJ21lbW9pcic7XG4gIHByaXZhdGUgbmV4dEJvb2tJbnN0YW5jZUlkID0gMTtcbiAgcHJpdmF0ZSByZWNlbnRCb29rSWRzOiBzdHJpbmdbXSA9IFtdO1xuXG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgb3ZlcmZsb3dTZWNvbmRzID0gMDtcbiAgcHJpdmF0ZSByZWFkb25seSBtYXhPdmVyZmxvd1NlY29uZHMgPSAxMS4wO1xuICBwcml2YXRlIHBhdXNlTG9ja1NlY29uZHMgPSAwO1xuICBwcml2YXRlIGlzUGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBwb3dlclVwczogUG93ZXJVcFN0YXRlID0ge1xuICAgIGNhdDogMSxcbiAgICBtYWduaWZ5OiAxLFxuICAgIG1hZ25ldDogMSxcbiAgICBjYXRBY3RpdmVTZWNvbmRzOiAwLFxuICB9O1xuICBwcml2YXRlIGNhdFJvdXRlQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIGNhdEJvYlBoYXNlID0gMDtcblxuICAvLyBHYW1lcGFkIGVkZ2UtdHJpZ2dlciBzdGF0ZVxuICBwcml2YXRlIGxhc3RHYW1lcGFkQnV0dG9uczogYm9vbGVhbltdID0gW107XG4gIHByaXZhdGUgZ2FtZXBhZERpckNvb2xkb3duID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0Jvb2tzaG9wU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZShhdWRpbzogQm9va3Nob3BBdWRpbywgY2FsbGJhY2tzOiBCb29rc2hvcFNjZW5lQ2FsbGJhY2tzLCBpbml0aWFsQmVzdFNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBpbml0aWFsQmVzdFNjb3JlO1xuICB9XG5cbiAgcHVibGljIHNldEJlc3RTY29yZShiZXN0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJlc3RTY29yZSA9IE1hdGgubWF4KHRoaXMuYmVzdFNjb3JlLCBiZXN0KTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm9va3Nob3BfZmxvb3InLCAnYXNzZXRzL2JhY2tncm91bmRzL2Jvb2tzaG9wX2Zsb29yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29udmV5b3Jfc2VnbWVudCcsICdhc3NldHMvc3ByaXRlcy9jb252ZXlvcl9zZWdtZW50LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm9va3NoZWxmX3VuaXQnLCAnYXNzZXRzL3Nwcml0ZXMvYm9va3NoZWxmX3VuaXQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdib29rX2J1cmd1bmR5JywgJ2Fzc2V0cy9zcHJpdGVzL2Jvb2tfYnVyZ3VuZHkucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdib29rX2VtZXJhbGQnLCAnYXNzZXRzL3Nwcml0ZXMvYm9va19lbWVyYWxkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYm9va19uYXZ5JywgJ2Fzc2V0cy9zcHJpdGVzL2Jvb2tfbmF2eS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NhdF9jb21wYW5pb24nLCAnYXNzZXRzL3Nwcml0ZXMvY2F0X2NvbXBhbmlvbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2ljb25fbWFnbmlmeWluZ19nbGFzcycsICdhc3NldHMvc3ByaXRlcy9pY29uX21hZ25pZnlpbmdfZ2xhc3MucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdpY29uX21hZ25ldCcsICdhc3NldHMvc3ByaXRlcy9pY29uX21hZ25ldC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBjb2xsZWN0aW9ucyBvbiBzY2VuZSBjcmVhdGUvcmVzdGFydFxuICAgIHRoaXMuc2hlbHZlcy5jbGVhcigpO1xuICAgIHRoaXMucmFpbEJvb2tzID0gW107XG4gICAgdGhpcy50aXRsZURlbW9Cb29rcyA9IFtdO1xuICAgIHRoaXMuY29udmV5b3JUaWxlcyA9IFtdO1xuXG4gICAgdGhpcy5jcmVhdGVTcGFya1RleHR1cmUoKTtcblxuICAgIC8vIEJhY2tncm91bmQgZmxvb3JcbiAgICB0aGlzLmZsb29yQmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYm9va3Nob3BfZmxvb3InKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gQ29udmV5b3IgcmFpbCBjb250YWluZXJcbiAgICB0aGlzLnJhaWxHcm91cCA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg1KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3Qgc2VnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NvbnZleW9yX3NlZ21lbnQnKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgdGhpcy5jb252ZXlvclRpbGVzLnB1c2goc2VnKTtcbiAgICAgIHRoaXMucmFpbEdyb3VwLmFkZChzZWcpO1xuICAgIH1cbiAgICB0aGlzLmJlbHRUaWNrR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIHRoaXMuZ2F0ZVJpbmcgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuXG4gICAgLy8gQnJhc3MgZGlyZWN0aW9uYWwgZ2F0ZSBwb2ludGVyXG4gICAgdGhpcy5nYXRlUG9pbnRlciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxNCk7XG4gICAgY29uc3QgcG9pbnRlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgcG9pbnRlckdmeC5maWxsU3R5bGUoMHhkNGE2NTMsIDEpO1xuICAgIHBvaW50ZXJHZngubGluZVN0eWxlKDIuNSwgMHgzYTIwMTAsIDEpO1xuICAgIHBvaW50ZXJHZnguZmlsbENpcmNsZSgwLCAwLCAxNCk7XG4gICAgcG9pbnRlckdmeC5zdHJva2VDaXJjbGUoMCwgMCwgMTQpO1xuICAgIHBvaW50ZXJHZnguZmlsbFN0eWxlKDB4ZjVkNDg0LCAxKTtcbiAgICBwb2ludGVyR2Z4LmZpbGxUcmlhbmdsZSgxMiwgLTgsIDEyLCA4LCAzNCwgMCk7XG4gICAgcG9pbnRlckdmeC5zdHJva2VUcmlhbmdsZSgxMiwgLTgsIDEyLCA4LCAzNCwgMCk7XG4gICAgdGhpcy5nYXRlUG9pbnRlci5hZGQocG9pbnRlckdmeCk7XG5cbiAgICAvLyBPdmVyZmxvdyBpbmRpY2F0b3IgbmVhciBsZWZ0IGNodXRlXG4gICAgdGhpcy5jaHV0ZVdhcm5pbmdHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTUpO1xuICAgIHRoaXMub3ZlcmZsb3dCYXJCZyA9IHRoaXMuYWRkXG4gICAgICAucmVjdGFuZ2xlKDAsIDAsIDEyMCwgMTAsIDB4MjYxNDBiLCAwLjkyKVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDEuNSwgMHhkNGE2NTMpXG4gICAgICAuc2V0RGVwdGgoMTYpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5vdmVyZmxvd0JhckZpbGwgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxMTYsIDYsIDB4ZDk0YjNkLCAxKVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTcpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5vdmVyZmxvd0xhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTSEVMRiBPVkVSRkxPVyEnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZlMjlhJyxcbiAgICAgICAgc3Ryb2tlOiAnIzNhMTQwYycsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCgxNylcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIEJ1aWxkIDYgZ2VucmUgc2hlbHZlc1xuICAgIGZvciAoY29uc3QgY2ZnIG9mIEdFTlJFUykge1xuICAgICAgdGhpcy5jcmVhdGVTaGVsZihjZmcpO1xuICAgIH1cblxuICAgIC8vIENhdCBjb21wYW5pb24gc3ByaXRlIChoaWRkZW4gdW50aWwgYWN0aXZhdGVkKVxuICAgIHRoaXMuY2F0U3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgtMjAwLCAtMjAwLCAnY2F0X2NvbXBhbmlvbicpXG4gICAgICAuc2V0RGVwdGgoMjgpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBNYWduZXQgdmlzdWFsIHByb3AgKGhpZGRlbiB1bnRpbCBhY3RpdmF0ZWQpXG4gICAgdGhpcy5tYWduZXRGeFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoLTIwMCwgLTIwMCwgJ2ljb25fbWFnbmV0JylcbiAgICAgIC5zZXREZXB0aCgyOSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjYpO1xuXG4gICAgLy8gVGl0bGUgc2NyZWVuIGFtYmllbnQgYm9va3MgZ2xpZGluZyBvbiB0aGUgcmFpbFxuICAgIGNvbnN0IGNvdmVyczogQXJyYXk8J2Jvb2tfYnVyZ3VuZHknIHwgJ2Jvb2tfZW1lcmFsZCcgfCAnYm9va19uYXZ5Jz4gPSBbXG4gICAgICAnYm9va19idXJndW5keScsXG4gICAgICAnYm9va19lbWVyYWxkJyxcbiAgICAgICdib29rX25hdnknLFxuICAgIF07XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoMCwgMCwgY292ZXJzW2kgJSBjb3ZlcnMubGVuZ3RoXSlcbiAgICAgICAgLnNldERlcHRoKDEyKVxuICAgICAgICAuc2V0QWxwaGEoMC45NSk7XG4gICAgICB0aGlzLnRpdGxlRGVtb0Jvb2tzLnB1c2goYik7XG4gICAgfVxuXG4gICAgLy8gQmluZCBrZXlib2FyZCBpbnB1dHNcbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuXG4gICAgLy8gUmVzcG9uc2l2ZSBsYXlvdXRcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlU3BhcmtUZXh0dXJlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cygnZ29sZF9zcGFyaycpKSByZXR1cm47XG4gICAgY29uc3QgZyA9IHRoaXMubWFrZS5ncmFwaGljcyh7IHg6IDAsIHk6IDAgfSwgZmFsc2UpO1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZlNjk0LCAxKTtcbiAgICBnLmZpbGxDaXJjbGUoOCwgOCwgNik7XG4gICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDEpO1xuICAgIGcuZmlsbENpcmNsZSg4LCA4LCAzKTtcbiAgICBnLmdlbmVyYXRlVGV4dHVyZSgnZ29sZF9zcGFyaycsIDE2LCAxNik7XG4gICAgZy5kZXN0cm95KCk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVNoZWxmKGNmZzogR2VucmVDb25maWcpOiB2b2lkIHtcbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoOCk7XG5cbiAgICBjb25zdCBzaGVsZkltZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdib29rc2hlbGZfdW5pdCcpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgY29uc3QgaGlnaGxpZ2h0RnJhbWUgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxODAsIDEyMCwgY2ZnLmFjY2VudEhleCwgMC4xNClcbiAgICAgIC5zZXRTdHJva2VTdHlsZSgzLCAweGYyY2Y3ZSwgMC45KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgY29uc3QgbWluaUJvb2tzR3JvdXAgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgLy8gRW5ncmF2ZWQgYnJhc3MgZ2VucmUgcGxhcXVlXG4gICAgY29uc3QgcGxhcXVlQmcgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxNTIsIDMwLCAweDJhMTgwZCwgMC45NilcbiAgICAgIC5zZXRTdHJva2VTdHlsZSgyLCBjZmcuYWNjZW50SGV4LCAxKTtcblxuICAgIGNvbnN0IHBsYXF1ZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgYCR7Y2ZnLmtleU51bWJlcn0gXHUwMEI3ICR7Y2ZnLnNob3J0TmFtZX1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjhlY2QwJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIGNvbnN0IGNvdW50VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmMmNmN2UnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMjYxNDBhJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAxIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgY29udGFpbmVyLmFkZChbc2hlbGZJbWcsIG1pbmlCb29rc0dyb3VwLCBoaWdobGlnaHRGcmFtZSwgcGxhcXVlQmcsIHBsYXF1ZVRleHQsIGNvdW50VGV4dF0pO1xuXG4gICAgLy8gSW50ZXJhY3RpdmUgY2xpY2svdGFwIHRhcmdldFxuICAgIHNoZWxmSW1nLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBzaGVsZkltZy5vbigncG9pbnRlcm92ZXInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaGlnaGxpZ2h0RnJhbWUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHRoaXMuc2VsZWN0R2F0ZShjZmcuaWQsIGZhbHNlKTtcbiAgICB9KTtcbiAgICBzaGVsZkltZy5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkR2VucmUgIT09IGNmZy5pZCkge1xuICAgICAgICBoaWdobGlnaHRGcmFtZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICBzaGVsZkltZy5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5yb3V0ZUFjdGl2ZUJvb2tUbyhjZmcuaWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zaGVsdmVzLnNldChjZmcuaWQsIHtcbiAgICAgIGNvbmZpZzogY2ZnLFxuICAgICAgY29udGFpbmVyLFxuICAgICAgc2hlbGZJbWcsXG4gICAgICBoaWdobGlnaHRGcmFtZSxcbiAgICAgIHBsYXF1ZUJnLFxuICAgICAgcGxhcXVlVGV4dCxcbiAgICAgIGNvdW50VGV4dCxcbiAgICAgIG1pbmlCb29rc0dyb3VwLFxuICAgICAgeDogMCxcbiAgICAgIHk6IDAsXG4gICAgICB3aWR0aDogMTgwLFxuICAgICAgaGVpZ2h0OiAxMjAsXG4gICAgICBzaGVsdmVkQ291bnQ6IDAsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICBjb25zdCBrYiA9IHRoaXMuaW5wdXQua2V5Ym9hcmQ7XG4gICAgaWYgKCFrYikgcmV0dXJuO1xuXG4gICAgY29uc3QgZ2VucmVLZXlzOiBBcnJheTxbc3RyaW5nLCBHZW5yZUlkXT4gPSBbXG4gICAgICBbJ09ORScsICdtZW1vaXInXSxcbiAgICAgIFsnVFdPJywgJ2FsbGVnb3J5J10sXG4gICAgICBbJ1RIUkVFJywgJ3NhdGlyZSddLFxuICAgICAgWydGT1VSJywgJ2VkaXRvcmlhbCddLFxuICAgICAgWydGSVZFJywgJ3RlY2huaWNhbF9tYW51YWwnXSxcbiAgICAgIFsnU0lYJywgJ2Jpb2dyYXBoeSddLFxuICAgIF07XG5cbiAgICBmb3IgKGNvbnN0IFtrZXlOYW1lLCBnZW5yZUlkXSBvZiBnZW5yZUtleXMpIHtcbiAgICAgIGtiLm9uKGBrZXlkb3duLSR7a2V5TmFtZX1gLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5yb3V0ZUFjdGl2ZUJvb2tUbyhnZW5yZUlkKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGtiLm9uKCdrZXlkb3duLVNQQUNFJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc3RhcnROZXdTaGlmdCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMucm91dGVBY3RpdmVCb29rVG8odGhpcy5zZWxlY3RlZEdlbnJlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGtiLm9uKCdrZXlkb3duLUVOVEVSJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc3RhcnROZXdTaGlmdCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMucm91dGVBY3RpdmVCb29rVG8odGhpcy5zZWxlY3RlZEdlbnJlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGtiLm9uKCdrZXlkb3duLVEnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykgdGhpcy50cmlnZ2VyUG93ZXJVcCgnY2F0Jyk7XG4gICAgfSk7XG4gICAga2Iub24oJ2tleWRvd24tVycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJQb3dlclVwKCdtYWduaWZ5Jyk7XG4gICAgfSk7XG4gICAga2Iub24oJ2tleWRvd24tRScsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB0aGlzLnRyaWdnZXJQb3dlclVwKCdtYWduZXQnKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBGbG9vciBmaWxscyBlbnRpcmUgdmlld3BvcnQgd2l0aCBjb3ZlciBhc3BlY3QgcmF0aW9cbiAgICBjb25zdCBmbG9vclNjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmZsb29yQmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoZmxvb3JTY2FsZSk7XG5cbiAgICAvLyBSZXNlcnZlIHJpZ2h0IHNpZGUgZm9yIHRoZSBwYXJjaG1lbnQgZXhjZXJwdCBkZXNrIChtYXRjaGVzIENTUyBkZXNrLWNvbHVtbiB3aWR0aClcbiAgICBjb25zdCBkZXNrV2lkdGggPSB3IDw9IDkwMCB8fCBoIDw9IDQ2MCA/IE1hdGgubWluKDMyMCwgdyAqIDAuMzkpIDogTWF0aC5taW4oMzkwLCB3ICogMC4zNik7XG4gICAgY29uc3QgcGxheVJpZ2h0ID0gTWF0aC5tYXgoMzIwLCB3IC0gZGVza1dpZHRoIC0gMjIpO1xuICAgIGNvbnN0IHBsYXlMZWZ0ID0gMTg7XG4gICAgY29uc3QgcGxheVRvcCA9IGggPD0gNDYwID8gNTggOiA3NDtcbiAgICBjb25zdCBwbGF5Qm90dG9tID0gaCAtIDE2O1xuXG4gICAgdGhpcy5mbG9vcldpZHRoID0gcGxheVJpZ2h0IC0gcGxheUxlZnQ7XG4gICAgdGhpcy5mbG9vckhlaWdodCA9IHBsYXlCb3R0b20gLSBwbGF5VG9wO1xuICAgIHRoaXMucmFpbFkgPSBwbGF5VG9wICsgdGhpcy5mbG9vckhlaWdodCAqIDAuNTtcbiAgICB0aGlzLnJhaWxMZWZ0WCA9IHBsYXlMZWZ0ICsgMjQ7XG4gICAgdGhpcy5yYWlsUmlnaHRYID0gcGxheVJpZ2h0IC0gMjg7XG4gICAgdGhpcy5nYXRlWCA9IHRoaXMucmFpbFJpZ2h0WCAtIE1hdGgubWluKDY4LCB0aGlzLmZsb29yV2lkdGggKiAwLjEpO1xuXG4gICAgY29uc3QgcmFpbExlbiA9IHRoaXMucmFpbFJpZ2h0WCAtIHRoaXMucmFpbExlZnRYO1xuICAgIGNvbnN0IHJhaWxIZWlnaHQgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmZsb29ySGVpZ2h0ICogMC4xOSwgNjQsIDEwOCk7XG4gICAgY29uc3Qgc2VnU2NhbGVZID0gcmFpbEhlaWdodCAvIDE3MTtcbiAgICAvLyBGaXQgZXhhY3RseSAzIHNlYW1sZXNzIHNlZ21lbnRzIGFjcm9zcyByYWlsTGVuIHNvIG5vdGhpbmcgcGVla3MgdW5kZXIgdGhlIHBhcmNobWVudCBjYXJkXG4gICAgY29uc3Qgc2VnQ291bnQgPSAzO1xuICAgIGNvbnN0IHNlZ0Rpc3BsYXlXID0gcmFpbExlbiAvIHNlZ0NvdW50O1xuICAgIGNvbnN0IHNlZ1NjYWxlWCA9IChzZWdEaXNwbGF5VyArIDgpIC8gNTAwO1xuXG4gICAgdGhpcy5jb252ZXlvclRpbGVzLmZvckVhY2goKHNlZywgaWR4KSA9PiB7XG4gICAgICBpZiAoaWR4IDwgc2VnQ291bnQpIHtcbiAgICAgICAgY29uc3QgY3ggPSB0aGlzLnJhaWxMZWZ0WCArIHNlZ0Rpc3BsYXlXICogMC41ICsgaWR4ICogc2VnRGlzcGxheVc7XG4gICAgICAgIHNlZy5zZXRQb3NpdGlvbihjeCwgdGhpcy5yYWlsWSkuc2V0U2NhbGUoc2VnU2NhbGVYLCBzZWdTY2FsZVkpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBHYXRlIHBvaW50ZXIgc2l0cyBhdCB0aGUgcmlnaHQgZW5kIG9mIHRoZSByYWlsXG4gICAgdGhpcy5nYXRlUG9pbnRlci5zZXRQb3NpdGlvbih0aGlzLmdhdGVYLCB0aGlzLnJhaWxZKTtcbiAgICB0aGlzLmdhdGVQb2ludGVyLnNldFNjYWxlKFBoYXNlci5NYXRoLkNsYW1wKHJhaWxIZWlnaHQgLyA5NSwgMC43MiwgMS4wNSkpO1xuICAgIHRoaXMuZHJhd0dhdGVSaW5nKHJhaWxIZWlnaHQpO1xuXG4gICAgLy8gT3ZlcmZsb3cgZ2F1Z2UgYXQgbGVmdCBjaHV0ZVxuICAgIHRoaXMub3ZlcmZsb3dCYXJCZy5zZXRQb3NpdGlvbih0aGlzLnJhaWxMZWZ0WCArIDcwLCB0aGlzLnJhaWxZIC0gcmFpbEhlaWdodCAqIDAuNjUpO1xuICAgIHRoaXMub3ZlcmZsb3dCYXJGaWxsLnNldFBvc2l0aW9uKHRoaXMucmFpbExlZnRYICsgMTIsIHRoaXMucmFpbFkgLSByYWlsSGVpZ2h0ICogMC42NSk7XG4gICAgdGhpcy5vdmVyZmxvd0xhYmVsLnNldFBvc2l0aW9uKHRoaXMucmFpbExlZnRYICsgNzAsIHRoaXMucmFpbFkgLSByYWlsSGVpZ2h0ICogMC42NSAtIDgpO1xuXG4gICAgLy8gQm9vayBzaXppbmdcbiAgICB0aGlzLmJvb2tTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKChyYWlsSGVpZ2h0ICogMC43OCkgLyAyOTAsIDAuMTksIDAuMzEpO1xuICAgIHRoaXMuYm9va1NwYWNpbmcgPSBQaGFzZXIuTWF0aC5DbGFtcChyYWlsTGVuIC8gNS40LCA3MCwgMTE0KTtcblxuICAgIC8vIFBvc2l0aW9uIHRoZSA2IGdlbnJlIHNoZWx2ZXMgKDMgdG9wLCAzIGJvdHRvbSlcbiAgICBjb25zdCBjb2xHYXAgPSAxMjtcbiAgICBjb25zdCBzaGVsZlcgPSBNYXRoLm1pbigyMjAsICh0aGlzLmZsb29yV2lkdGggLSBjb2xHYXAgKiA0KSAvIDMpO1xuICAgIGNvbnN0IGF2YWlsSGFsZkggPSAodGhpcy5mbG9vckhlaWdodCAtIHJhaWxIZWlnaHQpICogMC41IC0gMTY7XG4gICAgY29uc3Qgc2hlbGZIID0gUGhhc2VyLk1hdGguQ2xhbXAoYXZhaWxIYWxmSCAqIDAuODgsIDg2LCAxNTQpO1xuXG4gICAgY29uc3QgdG9wUm93WSA9IHBsYXlUb3AgKyBhdmFpbEhhbGZIICogMC41MjtcbiAgICBjb25zdCBib3RSb3dZID0gcGxheUJvdHRvbSAtIGF2YWlsSGFsZkggKiAwLjUyO1xuXG4gICAgZm9yIChjb25zdCBzaGVsZiBvZiB0aGlzLnNoZWx2ZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGNvbENlbnRlciA9XG4gICAgICAgIHBsYXlMZWZ0ICtcbiAgICAgICAgKHRoaXMuZmxvb3JXaWR0aCAtIChzaGVsZlcgKiAzICsgY29sR2FwICogMikpICogMC41ICtcbiAgICAgICAgc2hlbGYuY29uZmlnLmNvbCAqIChzaGVsZlcgKyBjb2xHYXApICtcbiAgICAgICAgc2hlbGZXICogMC41O1xuICAgICAgY29uc3Qgcm93WSA9IHNoZWxmLmNvbmZpZy5yb3cgPT09ICd0b3AnID8gdG9wUm93WSA6IGJvdFJvd1k7XG4gICAgICBzaGVsZi54ID0gY29sQ2VudGVyO1xuICAgICAgc2hlbGYueSA9IHJvd1k7XG4gICAgICBzaGVsZi53aWR0aCA9IHNoZWxmVztcbiAgICAgIHNoZWxmLmhlaWdodCA9IHNoZWxmSDtcblxuICAgICAgc2hlbGYuY29udGFpbmVyLnNldFBvc2l0aW9uKGNvbENlbnRlciwgcm93WSk7XG5cbiAgICAgIGNvbnN0IHNjYWxlWCA9IHNoZWxmVyAvIDM0MDtcbiAgICAgIGNvbnN0IHNjYWxlWSA9IHNoZWxmSCAvIDIxNTtcbiAgICAgIGNvbnN0IHMgPSBNYXRoLm1pbihzY2FsZVgsIHNjYWxlWSk7XG4gICAgICBzaGVsZi5zaGVsZkltZy5zZXRTY2FsZShzKTtcbiAgICAgIHNoZWxmLmhpZ2hsaWdodEZyYW1lLnNldFNpemUoMzQwICogcyArIDgsIDIxNSAqIHMgKyA4KTtcblxuICAgICAgY29uc3QgcGxhcXVlVyA9IE1hdGgubWluKHNoZWxmVyAtIDgsIDE3Mik7XG4gICAgICBjb25zdCBwbGFxdWVIID0gaCA8PSA0NjAgPyAyNCA6IDMwO1xuICAgICAgY29uc3QgcGxhcXVlT2Zmc2V0WSA9IHNoZWxmLmNvbmZpZy5yb3cgPT09ICd0b3AnID8gKDIxNSAqIHMpICogMC40NCA6IC0oMjE1ICogcykgKiAwLjQ0O1xuICAgICAgc2hlbGYucGxhcXVlQmcuc2V0UG9zaXRpb24oMCwgcGxhcXVlT2Zmc2V0WSkuc2V0U2l6ZShwbGFxdWVXLCBwbGFxdWVIKTtcbiAgICAgIHNoZWxmLnBsYXF1ZVRleHRcbiAgICAgICAgLnNldFBvc2l0aW9uKC04LCBwbGFxdWVPZmZzZXRZKVxuICAgICAgICAuc2V0Rm9udFNpemUoaCA8PSA0NjAgfHwgdyA8PSA5MDAgPyAnMTJweCcgOiAnMTVweCcpO1xuICAgICAgc2hlbGYuY291bnRUZXh0LnNldFBvc2l0aW9uKHBsYXF1ZVcgKiAwLjUgLSA2LCBwbGFxdWVPZmZzZXRZKTtcblxuICAgICAgdGhpcy5yZWRyYXdNaW5pQm9va3Moc2hlbGYpO1xuICAgIH1cblxuICAgIC8vIFJlLXBvc2l0aW9uIGFjdGl2ZSBib29rcyBjbGVhbmx5XG4gICAgdGhpcy5yYWlsQm9va3MuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgaWYgKCFiLmlzRHJhZ2dpbmcgJiYgIWIuaXNSb3V0aW5nKSB7XG4gICAgICAgIGIueSA9IHRoaXMucmFpbFk7XG4gICAgICAgIGIuc3ByaXRlLnNldFkodGhpcy5yYWlsWSk7XG4gICAgICAgIGIuYm9va0ltZy5zZXRTY2FsZSh0aGlzLmJvb2tTY2FsZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBVcGRhdGUgcG9pbnRlciBhbmdsZVxuICAgIHRoaXMucG9pbnRHYXRlQXQodGhpcy5zZWxlY3RlZEdlbnJlLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dhdGVSaW5nKHJhaWxIZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZ2F0ZVJpbmcuY2xlYXIoKTtcbiAgICBjb25zdCByID0gcmFpbEhlaWdodCAqIDAuNDY7XG4gICAgdGhpcy5nYXRlUmluZy5saW5lU3R5bGUoMywgMHhkNGE2NTMsIDAuODUpO1xuICAgIHRoaXMuZ2F0ZVJpbmcuZmlsbFN0eWxlKDB4MmQxYTBlLCAwLjQyKTtcbiAgICB0aGlzLmdhdGVSaW5nLmZpbGxDaXJjbGUodGhpcy5nYXRlWCwgdGhpcy5yYWlsWSwgcik7XG4gICAgdGhpcy5nYXRlUmluZy5zdHJva2VDaXJjbGUodGhpcy5nYXRlWCwgdGhpcy5yYWlsWSwgcik7XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd01pbmlCb29rcyhzaGVsZjogU2hlbGZEaXNwbGF5KTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHNoZWxmLm1pbmlCb29rc0dyb3VwO1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBjb3VudCA9IE1hdGgubWluKHNoZWxmLnNoZWx2ZWRDb3VudCwgMTIpO1xuICAgIGlmIChjb3VudCA8PSAwKSByZXR1cm47XG4gICAgY29uc3QgcyA9IHNoZWxmLnNoZWxmSW1nLnNjYWxlWDtcbiAgICBjb25zdCBpbm5lclcgPSAyOTAgKiBzO1xuICAgIGNvbnN0IGlubmVySCA9IDE2NSAqIHM7XG4gICAgY29uc3Qgc3RhcnRYID0gLWlubmVyVyAqIDAuNDI7XG4gICAgY29uc3QgeUJhc2UgPSBzaGVsZi5jb25maWcucm93ID09PSAndG9wJyA/IC1pbm5lckggKiAwLjE0IDogaW5uZXJIICogMC4xNDtcbiAgICBjb25zdCBzcGluZVcgPSBNYXRoLm1heCg3LCAoaW5uZXJXICogMC43OCkgLyAxMik7XG4gICAgY29uc3Qgc3BpbmVIID0gTWF0aC5tYXgoMTgsIGlubmVySCAqIDAuNDQpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBieCA9IHN0YXJ0WCArIGkgKiAoc3BpbmVXICsgMik7XG4gICAgICBjb25zdCBjb2xvciA9IGkgJSAyID09PSAwID8gc2hlbGYuY29uZmlnLmFjY2VudEhleCA6IDB4Yzk5YTQ5O1xuICAgICAgZy5maWxsU3R5bGUoY29sb3IsIDAuOTIpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoYngsIHlCYXNlIC0gc3BpbmVIICogMC41LCBzcGluZVcsIHNwaW5lSCwgMik7XG4gICAgICBnLmxpbmVTdHlsZSgxLCAweDI2MTMwYSwgMC43KTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoYngsIHlCYXNlIC0gc3BpbmVIICogMC41LCBzcGluZVcsIHNwaW5lSCwgMik7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gUFVCTElDIENPTlRST0xTID09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIHN0YXJ0TmV3U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncGFnZV90dXJuJywgeyB2b2x1bWU6IDAuOSB9KTtcblxuICAgIC8vIENsZWFyIGV4aXN0aW5nIHJhaWwgYm9va3NcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5yYWlsQm9va3MpIHtcbiAgICAgIGIuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5yYWlsQm9va3MgPSBbXTtcblxuICAgIC8vIEhpZGUgdGl0bGUgZGVtbyBib29rc1xuICAgIGZvciAoY29uc3QgZGIgb2YgdGhpcy50aXRsZURlbW9Cb29rcykge1xuICAgICAgZGIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuXG4gICAgLy8gUmVzZXQgc2hlbHZlc1xuICAgIGZvciAoY29uc3Qgc2hlbGYgb2YgdGhpcy5zaGVsdmVzLnZhbHVlcygpKSB7XG4gICAgICBzaGVsZi5zaGVsdmVkQ291bnQgPSAwO1xuICAgICAgc2hlbGYuY291bnRUZXh0LnNldFRleHQoJzAnKTtcbiAgICAgIHRoaXMucmVkcmF3TWluaUJvb2tzKHNoZWxmKTtcbiAgICB9XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLndhdmUgPSAxO1xuICAgIHRoaXMubGl2ZXMgPSB0aGlzLm1heExpdmVzO1xuICAgIHRoaXMuc2hlbHZlZENvdW50ID0gMDtcbiAgICB0aGlzLm1pc3Rha2VzQ291bnQgPSAwO1xuICAgIHRoaXMucmVjZW50Qm9va0lkcyA9IFtdO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDAuMjU7XG4gICAgdGhpcy5vdmVyZmxvd1NlY29uZHMgPSAwO1xuICAgIHRoaXMucGF1c2VMb2NrU2Vjb25kcyA9IDA7XG4gICAgdGhpcy5pc1BhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMucG93ZXJVcHMgPSB7XG4gICAgICBjYXQ6IDEsXG4gICAgICBtYWduaWZ5OiAxLFxuICAgICAgbWFnbmV0OiAxLFxuICAgICAgY2F0QWN0aXZlU2Vjb25kczogMCxcbiAgICB9O1xuICAgIHRoaXMuY2F0Um91dGVDb29sZG93biA9IDA7XG4gICAgdGhpcy5jYXRTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5tYWduZXRGeFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLm92ZXJmbG93QmFyQmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5vdmVyZmxvd0JhckZpbGwuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5vdmVyZmxvd0xhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5zZWxlY3RHYXRlKCdtZW1vaXInLCB0cnVlKTtcblxuICAgIC8vIFNwYXduIGZpcnN0IHR3byBib29rcyBwcm9tcHRseSBzbyB0aGUgcGxheWVyIGhhcyBpbW1lZGlhdGUgYWN0aW9uXG4gICAgdGhpcy5zcGF3bkJvb2soKTtcbiAgICB0aGlzLnNwYXduVGltZXIgPSAyLjQ7XG5cbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pc1BhdXNlZCA9IHBhdXNlZDtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVDbHVlQ2xpY2soY2x1ZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0QWN0aXZlQm9vaygpO1xuICAgIGlmICghYWN0aXZlKSByZXR1cm47XG4gICAgY29uc3QgY2x1ZSA9IGFjdGl2ZS5lbnRyeS5jbHVlcy5maW5kKChjKSA9PiBjLmlkID09PSBjbHVlSWQpO1xuICAgIGlmICghY2x1ZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgaWYgKGNsdWUuaXNSZWRIZXJyaW5nKSB7XG4gICAgICBpZiAoIWFjdGl2ZS5oaXRSZWRIZXJyaW5nSWRzLmluY2x1ZGVzKGNsdWVJZCkpIHtcbiAgICAgICAgYWN0aXZlLmhpdFJlZEhlcnJpbmdJZHMucHVzaChjbHVlSWQpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCB7IHJhdGU6IDAuNzIsIHZvbHVtZTogMC44IH0pO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0KGBSZWQgSGVycmluZyEgXCIke2NsdWUubGFiZWx9XCIgaXMgYSBkZWNveSBjbHVlLmAsICdpbmZvJywgMTgwMCk7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICghYWN0aXZlLmZvdW5kQ2x1ZUlkcy5pbmNsdWRlcyhjbHVlSWQpKSB7XG4gICAgICBhY3RpdmUuZm91bmRDbHVlSWRzLnB1c2goY2x1ZUlkKTtcbiAgICAgIGNvbnN0IGJvbnVzID0gMjUgKiB0aGlzLmdldE11bHRpcGxpZXIoKTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gYm9udXM7XG4gICAgICB0aGlzLnVwZGF0ZUJlc3RTY29yZSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdoaWdobGlnaHQnLCB7IHJhdGU6IDEgKyBhY3RpdmUuZm91bmRDbHVlSWRzLmxlbmd0aCAqIDAuMDggfSk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGFjdGl2ZS54LCBhY3RpdmUueSAtIDQyLCBgKyR7Ym9udXN9IENsdWUhYCwgJyNmZmUyN2EnKTtcbiAgICAgIHRoaXMuc3Bhd25Hb2xkU3BhcmtzKGFjdGl2ZS54LCBhY3RpdmUueSwgMTApO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJQb3dlclVwKGlkOiBQb3dlclVwSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGlmIChpZCA9PT0gJ2NhdCcpIHtcbiAgICAgIGlmICh0aGlzLnBvd2VyVXBzLmNhdCA8PSAwIHx8IHRoaXMucG93ZXJVcHMuY2F0QWN0aXZlU2Vjb25kcyA+IDApIHJldHVybjtcbiAgICAgIHRoaXMucG93ZXJVcHMuY2F0IC09IDE7XG4gICAgICB0aGlzLnBvd2VyVXBzLmNhdEFjdGl2ZVNlY29uZHMgPSA4LjU7XG4gICAgICB0aGlzLmNhdFJvdXRlQ29vbGRvd24gPSAwLjU7XG4gICAgICB0aGlzLmNhdFNwcml0ZVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAuc2V0UG9zaXRpb24odGhpcy5yYWlsTGVmdFggKyA0MCwgdGhpcy5yYWlsWSAtIDM2KVxuICAgICAgICAuc2V0U2NhbGUoUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5ib29rU2NhbGUgKiAxLjE1LCAwLjI0LCAwLjM4KSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NhdF9tZW93JywgeyB2b2x1bWU6IDAuOTUgfSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0KCdTb3J0aW5nIENhdCBvbiBkdXR5ISBBdXRvLXJvdXRpbmcgdm9sdW1lcy4uLicsICdzdWNjZXNzJywgMjAwMCk7XG4gICAgICB0aGlzLmVtaXRIdWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoaWQgPT09ICdtYWduaWZ5Jykge1xuICAgICAgY29uc3QgYWN0aXZlID0gdGhpcy5nZXRBY3RpdmVCb29rKCk7XG4gICAgICBpZiAodGhpcy5wb3dlclVwcy5tYWduaWZ5IDw9IDAgfHwgIWFjdGl2ZSB8fCBhY3RpdmUubWFnbmlmaWVkKSByZXR1cm47XG4gICAgICB0aGlzLnBvd2VyVXBzLm1hZ25pZnkgLT0gMTtcbiAgICAgIGFjdGl2ZS5tYWduaWZpZWQgPSB0cnVlO1xuICAgICAgZm9yIChjb25zdCBjIG9mIGFjdGl2ZS5lbnRyeS5jbHVlcykge1xuICAgICAgICBpZiAoIWMuaXNSZWRIZXJyaW5nICYmICFhY3RpdmUuZm91bmRDbHVlSWRzLmluY2x1ZGVzKGMuaWQpKSB7XG4gICAgICAgICAgYWN0aXZlLmZvdW5kQ2x1ZUlkcy5wdXNoKGMuaWQpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2hpZ2hsaWdodCcsIHsgcmF0ZTogMS4xNSwgdm9sdW1lOiAwLjk1IH0pO1xuICAgICAgdGhpcy5zcGF3bkdvbGRTcGFya3MoYWN0aXZlLngsIGFjdGl2ZS55LCAxOCk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGFjdGl2ZS54LCBhY3RpdmUueSAtIDQ4LCAnQ2x1ZXMgUmV2ZWFsZWQhJywgJyNmZmU2OTQnKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9hc3QoJ01hZ25pZnlpbmcgR2xhc3MgcmV2ZWFsZWQgYWxsIHNpZ25hdHVyZSBnZW5yZSBjbHVlcyEnLCAnc3VjY2VzcycsIDE5MDApO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGlkID09PSAnbWFnbmV0Jykge1xuICAgICAgY29uc3Qgd2FpdGluZyA9IHRoaXMucmFpbEJvb2tzLmZpbHRlcigoYikgPT4gIWIuaXNSb3V0aW5nKTtcbiAgICAgIGlmICh0aGlzLnBvd2VyVXBzLm1hZ25ldCA8PSAwIHx8IHdhaXRpbmcubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgICB0aGlzLnBvd2VyVXBzLm1hZ25ldCAtPSAxO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdtYWduZXQnLCB7IHZvbHVtZTogMC45NSB9KTtcbiAgICAgIHRoaXMubWFnbmV0RnhTcHJpdGVcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMuZ2F0ZVgsIHRoaXMucmFpbFkgLSA0MClcbiAgICAgICAgLnNldFNjYWxlKDAuMzIpXG4gICAgICAgIC5zZXRBbHBoYSgxKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMubWFnbmV0RnhTcHJpdGUsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBzY2FsZTogMC40OCxcbiAgICAgICAgZHVyYXRpb246IDc1MCxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5tYWduZXRGeFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKSxcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0KGBTaGVsZiBNYWduZXQgc29ydGVkICR7d2FpdGluZy5sZW5ndGh9IHZvbHVtZSR7d2FpdGluZy5sZW5ndGggPiAxID8gJ3MnIDogJyd9IWAsICdzdWNjZXNzJywgMjAwMCk7XG4gICAgICB3YWl0aW5nLmZvckVhY2goKGIsIGlkeCkgPT4ge1xuICAgICAgICB0aGlzLnJvdXRlU3BlY2lmaWNCb29rKGIsIGIuZW50cnkuZ2VucmUsIHRydWUsIGlkeCAqIDcwKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5vdmVyZmxvd1NlY29uZHMgPSAwO1xuICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNlbGVjdEdhdGUoZ2VucmVJZDogR2VucmVJZCwgc2lsZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBjaGFuZ2VkID0gdGhpcy5zZWxlY3RlZEdlbnJlICE9PSBnZW5yZUlkO1xuICAgIHRoaXMuc2VsZWN0ZWRHZW5yZSA9IGdlbnJlSWQ7XG4gICAgZm9yIChjb25zdCBbaWQsIHNoZWxmXSBvZiB0aGlzLnNoZWx2ZXMuZW50cmllcygpKSB7XG4gICAgICBzaGVsZi5oaWdobGlnaHRGcmFtZS5zZXRWaXNpYmxlKGlkID09PSBnZW5yZUlkKTtcbiAgICB9XG4gICAgdGhpcy5wb2ludEdhdGVBdChnZW5yZUlkLCBmYWxzZSk7XG4gICAgaWYgKGNoYW5nZWQgJiYgIXNpbGVudCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdnYXRlX3N3aXRjaCcsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9pbnRHYXRlQXQoZ2VucmVJZDogR2VucmVJZCwgaW5zdGFudDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHNoZWxmID0gdGhpcy5zaGVsdmVzLmdldChnZW5yZUlkKTtcbiAgICBpZiAoIXNoZWxmIHx8ICF0aGlzLmdhdGVQb2ludGVyKSByZXR1cm47XG4gICAgY29uc3QgYW5nbGUgPSBQaGFzZXIuTWF0aC5BbmdsZS5CZXR3ZWVuKHRoaXMuZ2F0ZVgsIHRoaXMucmFpbFksIHNoZWxmLngsIHNoZWxmLnkpO1xuICAgIGlmIChpbnN0YW50KSB7XG4gICAgICB0aGlzLmdhdGVQb2ludGVyLnNldFJvdGF0aW9uKGFuZ2xlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuZ2F0ZVBvaW50ZXIpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy5nYXRlUG9pbnRlcixcbiAgICAgICAgcm90YXRpb246IGFuZ2xlLFxuICAgICAgICBkdXJhdGlvbjogMTMwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyByb3V0ZUFjdGl2ZUJvb2tUbyhnZW5yZUlkOiBHZW5yZUlkKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNlbGVjdEdhdGUoZ2VucmVJZCwgZmFsc2UpO1xuXG4gICAgaWYgKHRoaXMucGF1c2VMb2NrU2Vjb25kcyA+IDApIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycsIHsgcmF0ZTogMC42NSB9KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmdldEFjdGl2ZUJvb2soKTtcbiAgICBpZiAoIWFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMucm91dGVTcGVjaWZpY0Jvb2soYWN0aXZlLCBnZW5yZUlkLCBmYWxzZSwgMCk7XG4gIH1cblxuICBwcml2YXRlIHJvdXRlU3BlY2lmaWNCb29rKGJvb2s6IFJhaWxCb29rLCB0YXJnZXRHZW5yZTogR2VucmVJZCwgYXV0b0Fzc2lzdGVkOiBib29sZWFuLCBkZWxheU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoYm9vay5pc1JvdXRpbmcpIHJldHVybjtcbiAgICBib29rLmlzUm91dGluZyA9IHRydWU7XG4gICAgYm9vay5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgYm9vay5nbG93UmluZy5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIGNvbnN0IHNoZWxmID0gdGhpcy5zaGVsdmVzLmdldCh0YXJnZXRHZW5yZSk7XG4gICAgaWYgKCFzaGVsZikgcmV0dXJuO1xuXG4gICAgY29uc3QgaXNDb3JyZWN0ID0gYXV0b0Fzc2lzdGVkIHx8IGJvb2suZW50cnkuZ2VucmUgPT09IHRhcmdldEdlbnJlO1xuXG4gICAgLy8gUmVtb3ZlIGZyb20gd2FpdGluZyByYWlsQm9va3MgaW1tZWRpYXRlbHkgc28gbmV4dCBib29rIHNsaWRlcyB1cFxuICAgIHRoaXMucmFpbEJvb2tzID0gdGhpcy5yYWlsQm9va3MuZmlsdGVyKChiKSA9PiBiLmluc3RhbmNlSWQgIT09IGJvb2suaW5zdGFuY2VJZCk7XG4gICAgdGhpcy5yZWFzc2lnbkJvb2tTbG90cygpO1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgdGhpcy5zaGVsdmVkQ291bnQgKz0gMTtcblxuICAgICAgY29uc3QgbXVsdCA9IHRoaXMuZ2V0TXVsdGlwbGllcigpO1xuICAgICAgY29uc3QgY2x1ZUJvbnVzID0gYm9vay5mb3VuZENsdWVJZHMubGVuZ3RoICogMTU7XG4gICAgICBjb25zdCBwdHMgPSAoMTAwICsgY2x1ZUJvbnVzKSAqIG11bHQ7XG4gICAgICB0aGlzLnNjb3JlICs9IHB0cztcbiAgICAgIHRoaXMudXBkYXRlQmVzdFNjb3JlKCk7XG5cbiAgICAgIC8vIFdhdmUgcHJvZ3Jlc3Npb25cbiAgICAgIGNvbnN0IG5leHRXYXZlID0gMSArIE1hdGguZmxvb3IodGhpcy5zaGVsdmVkQ291bnQgLyA2KTtcbiAgICAgIGlmIChuZXh0V2F2ZSA+IHRoaXMud2F2ZSkge1xuICAgICAgICB0aGlzLndhdmUgPSBuZXh0V2F2ZTtcbiAgICAgICAgY29uc3Qgd2F2ZU1zZyA9XG4gICAgICAgICAgdGhpcy53YXZlID09PSAyXG4gICAgICAgICAgICA/ICdXYXZlIDI6IE51YW5jZWQgTGl0ZXJhcnkgRXhjZXJwdHMhJ1xuICAgICAgICAgICAgOiB0aGlzLndhdmUgPT09IDNcbiAgICAgICAgICAgICAgPyAnV2F2ZSAzOiBXYXRjaCBmb3IgUmVkLUhlcnJpbmcgQmxlbmRlZCBDbHVlcyEnXG4gICAgICAgICAgICAgIDogYFdhdmUgJHt0aGlzLndhdmV9OiBNYXN0ZXIgQ3VyYXRvciBSdXNoIWA7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9hc3Qod2F2ZU1zZywgJ3N1Y2Nlc3MnLCAyNDAwKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdzdHJlYWsnLCB7IHZvbHVtZTogMC45IH0pO1xuICAgICAgfVxuXG4gICAgICAvLyBBd2FyZCBwb3dlci11cCBldmVyeSA0IGJvb2tzIHNoZWx2ZWRcbiAgICAgIGlmICh0aGlzLnNoZWx2ZWRDb3VudCAlIDQgPT09IDAgJiYgIWF1dG9Bc3Npc3RlZCkge1xuICAgICAgICBjb25zdCBjaG9pY2VzOiBQb3dlclVwSWRbXSA9IFsnY2F0JywgJ21hZ25pZnknLCAnbWFnbmV0J107XG4gICAgICAgIGNvbnN0IHJld2FyZCA9IGNob2ljZXNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY2hvaWNlcy5sZW5ndGgpXTtcbiAgICAgICAgdGhpcy5wb3dlclVwc1tyZXdhcmRdID0gTWF0aC5taW4oMywgdGhpcy5wb3dlclVwc1tyZXdhcmRdICsgMSk7XG4gICAgICAgIGNvbnN0IGxhYmVsID1cbiAgICAgICAgICByZXdhcmQgPT09ICdjYXQnID8gJ1NvcnRpbmcgQ2F0JyA6IHJld2FyZCA9PT0gJ21hZ25pZnknID8gJ01hZ25pZnlpbmcgR2xhc3MnIDogJ1NoZWxmIE1hZ25ldCc7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9hc3QoYE1pbGVzdG9uZSEgKzEgJHtsYWJlbH0gZWFybmVkYCwgJ3N1Y2Nlc3MnLCAxOTAwKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc3RyZWFrID4gMCAmJiB0aGlzLnN0cmVhayAlIDMgPT09IDAgJiYgIWF1dG9Bc3Npc3RlZCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N0cmVhaycsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgICB9XG5cbiAgICAgIC8vIEZseSBib29rIHRvIG1hdGNoaW5nIHNoZWxmXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBib29rLnNwcml0ZSxcbiAgICAgICAgeDogc2hlbGYueCxcbiAgICAgICAgeTogc2hlbGYueSxcbiAgICAgICAgc2NhbGVYOiAwLjU1LFxuICAgICAgICBzY2FsZVk6IDAuNTUsXG4gICAgICAgIGFuZ2xlOiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0xNCwgMTQpLFxuICAgICAgICBkdXJhdGlvbjogMzQwLFxuICAgICAgICBkZWxheTogZGVsYXlNcyxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbk91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICBib29rLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgICAgc2hlbGYuc2hlbHZlZENvdW50ICs9IDE7XG4gICAgICAgICAgc2hlbGYuY291bnRUZXh0LnNldFRleHQoYCR7c2hlbGYuc2hlbHZlZENvdW50fWApO1xuICAgICAgICAgIHRoaXMucmVkcmF3TWluaUJvb2tzKHNoZWxmKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NoZWxmX3RodWQnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgICAgICB0aGlzLnNwYXduR29sZFNwYXJrcyhzaGVsZi54LCBzaGVsZi55LCAxMik7XG4gICAgICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChzaGVsZi54LCBzaGVsZi55IC0gMjQsIGArJHtwdHN9YCwgJyNmZmU2OTQnKTtcbiAgICAgICAgICAvLyBTdWJ0bGUgc2hlbGYgYm91bmNlXG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgIHRhcmdldHM6IHNoZWxmLmNvbnRhaW5lcixcbiAgICAgICAgICAgIHNjYWxlWDogMS4wNSxcbiAgICAgICAgICAgIHNjYWxlWTogMS4wNSxcbiAgICAgICAgICAgIGR1cmF0aW9uOiA5MCxcbiAgICAgICAgICAgIHlveW86IHRydWUsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWlzLXNoZWx2ZWQ6IFN0cmVhayBSZXNldCArIGJyaWVmIHNvcnRpbmcgcGF1c2UgKyBsb3NlIDEgQ3VyYXRvciBTZWFsXG4gICAgICB0aGlzLm1pc3Rha2VzQ291bnQgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICB0aGlzLnBhdXNlTG9ja1NlY29uZHMgPSAxLjM7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJywgeyB2b2x1bWU6IDAuOTUgfSk7XG5cbiAgICAgIGNvbnN0IGNvcnJlY3ROYW1lID0gR0VOUkVfTUFQW2Jvb2suZW50cnkuZ2VucmVdLm5hbWU7XG4gICAgICBjb25zdCBjaG9zZW5OYW1lID0gR0VOUkVfTUFQW3RhcmdldEdlbnJlXS5uYW1lO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdChcbiAgICAgICAgYFN0cmVhayBSZXNldCEgXCIke2Jvb2suZW50cnkudGl0bGV9XCIgYmVsb25ncyBpbiAke2NvcnJlY3ROYW1lfSwgbm90ICR7Y2hvc2VuTmFtZX0uYCxcbiAgICAgICAgJ2Vycm9yJyxcbiAgICAgICAgMjYwMCxcbiAgICAgICk7XG5cbiAgICAgIC8vIFZpc3VhbCBib3VuY2Ugb2ZmIHdyb25nIHNoZWxmIGFuZCBmYWRlXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBib29rLnNwcml0ZSxcbiAgICAgICAgeDogc2hlbGYueCxcbiAgICAgICAgeTogc2hlbGYueSxcbiAgICAgICAgZHVyYXRpb246IDIxMCxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHNoZWxmLngsIHNoZWxmLnkgLSAyNCwgYFx1MjE5MiAke2NvcnJlY3ROYW1lfWAsICcjZmY5YjhlJyk7XG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgIHRhcmdldHM6IGJvb2suc3ByaXRlLFxuICAgICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgICB5OiBzaGVsZi55ICsgMjQsXG4gICAgICAgICAgICBhbmdsZTogMjgsXG4gICAgICAgICAgICBkdXJhdGlvbjogMjgwLFxuICAgICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gYm9vay5zcHJpdGUuZGVzdHJveSgpLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9LFxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDQpO1xuXG4gICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBJZiByYWlsIGJlY2FtZSBlbXB0eSwgcXVldWUgbmV4dCBib29rIHByb21wdGx5XG4gICAgaWYgKHRoaXMucmFpbEJvb2tzLmxlbmd0aCA9PT0gMCAmJiB0aGlzLnNwYXduVGltZXIgPiAwLjY1KSB7XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSAwLjY1O1xuICAgIH1cblxuICAgIHRoaXMuZW1pdEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMudXBkYXRlQmVzdFNjb3JlKCk7XG4gICAgdGhpcy5jYXRTcHJpdGUuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5vdmVyZmxvd0JhckJnLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMub3ZlcmZsb3dCYXJGaWxsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMub3ZlcmZsb3dMYWJlbC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Cb29rKCk6IHZvaWQge1xuICAgIGNvbnN0IGVudHJ5ID0gcGlja0Jvb2tGb3JXYXZlKHRoaXMud2F2ZSwgdGhpcy5yZWNlbnRCb29rSWRzKTtcbiAgICB0aGlzLnJlY2VudEJvb2tJZHMucHVzaChlbnRyeS5pZCk7XG4gICAgaWYgKHRoaXMucmVjZW50Qm9va0lkcy5sZW5ndGggPiAxMCkge1xuICAgICAgdGhpcy5yZWNlbnRCb29rSWRzLnNoaWZ0KCk7XG4gICAgfVxuXG4gICAgY29uc3Qgc3RhcnRYID0gdGhpcy5yYWlsTGVmdFggKyAxODtcbiAgICBjb25zdCBzdGFydFkgPSB0aGlzLnJhaWxZO1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihzdGFydFgsIHN0YXJ0WSkuc2V0RGVwdGgoMTMpO1xuXG4gICAgY29uc3QgZ2xvd1JpbmcgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAyMjQgKiB0aGlzLmJvb2tTY2FsZSwgMzA0ICogdGhpcy5ib29rU2NhbGUsIDB4ZmZkODZiLCAwLjI0KVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDIuNSwgMHhmZmU2OTQsIDAuOTUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBjb25zdCBib29rSW1nID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgZW50cnkuY292ZXJLZXkpLnNldFNjYWxlKHRoaXMuYm9va1NjYWxlKTtcbiAgICBjb250YWluZXIuYWRkKFtnbG93UmluZywgYm9va0ltZ10pO1xuXG4gICAgLy8gRW5hYmxlIGRyYWcgJiBmbGljayBvbnRvIHNoZWx2ZXNcbiAgICBjb25zdCBoaXRXID0gMjQwICogdGhpcy5ib29rU2NhbGU7XG4gICAgY29uc3QgaGl0SCA9IDMxMCAqIHRoaXMuYm9va1NjYWxlO1xuICAgIGNvbnRhaW5lci5zZXRTaXplKGhpdFcsIGhpdEgpO1xuICAgIGNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZSh7IGRyYWdnYWJsZTogdHJ1ZSwgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIGNvbnN0IHJiOiBSYWlsQm9vayA9IHtcbiAgICAgIGluc3RhbmNlSWQ6IHRoaXMubmV4dEJvb2tJbnN0YW5jZUlkKyssXG4gICAgICBlbnRyeSxcbiAgICAgIHNwcml0ZTogY29udGFpbmVyLFxuICAgICAgYm9va0ltZyxcbiAgICAgIGdsb3dSaW5nLFxuICAgICAgeDogc3RhcnRYLFxuICAgICAgeTogc3RhcnRZLFxuICAgICAgc2xvdEluZGV4OiB0aGlzLnJhaWxCb29rcy5sZW5ndGgsXG4gICAgICBmb3VuZENsdWVJZHM6IFtdLFxuICAgICAgaGl0UmVkSGVycmluZ0lkczogW10sXG4gICAgICBtYWduaWZpZWQ6IGZhbHNlLFxuICAgICAgaXNEcmFnZ2luZzogZmFsc2UsXG4gICAgICBpc1JvdXRpbmc6IGZhbHNlLFxuICAgIH07XG5cbiAgICBjb250YWluZXIub24oJ2RyYWdzdGFydCcsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHJiLmlzUm91dGluZyB8fCB0aGlzLnBhdXNlTG9ja1NlY29uZHMgPiAwKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICByYi5pc0RyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIGNvbnRhaW5lci5zZXREZXB0aCgyNSk7XG4gICAgICBib29rSW1nLnNldFNjYWxlKHRoaXMuYm9va1NjYWxlICogMS4xMik7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BhZ2VfdHVybicsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLm9uKCdkcmFnJywgKF9wb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlciwgZHJhZ1g6IG51bWJlciwgZHJhZ1k6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCFyYi5pc0RyYWdnaW5nKSByZXR1cm47XG4gICAgICBjb250YWluZXIuc2V0UG9zaXRpb24oZHJhZ1gsIGRyYWdZKTtcbiAgICAgIHJiLnggPSBkcmFnWDtcbiAgICAgIHJiLnkgPSBkcmFnWTtcbiAgICAgIGNvbnN0IGhvdmVyZWQgPSB0aGlzLmZpbmRTaGVsZkF0UG9pbnQoZHJhZ1gsIGRyYWdZKTtcbiAgICAgIGlmIChob3ZlcmVkKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0R2F0ZShob3ZlcmVkLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbignZHJhZ2VuZCcsICgpID0+IHtcbiAgICAgIGlmICghcmIuaXNEcmFnZ2luZykgcmV0dXJuO1xuICAgICAgcmIuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgY29udGFpbmVyLnNldERlcHRoKDEzKTtcbiAgICAgIGJvb2tJbWcuc2V0U2NhbGUodGhpcy5ib29rU2NhbGUpO1xuICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5maW5kU2hlbGZBdFBvaW50KGNvbnRhaW5lci54LCBjb250YWluZXIueSk7XG4gICAgICBpZiAodGFyZ2V0KSB7XG4gICAgICAgIHRoaXMucm91dGVTcGVjaWZpY0Jvb2socmIsIHRhcmdldCwgZmFsc2UsIDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU25hcCBzbW9vdGhseSBiYWNrIG9udG8gcmFpbFxuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgICB4OiB0aGlzLmdldFNsb3RUYXJnZXRYKHJiLnNsb3RJbmRleCksXG4gICAgICAgICAgeTogdGhpcy5yYWlsWSxcbiAgICAgICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMucmFpbEJvb2tzLnB1c2gocmIpO1xuICAgIHRoaXMucmVhc3NpZ25Cb29rU2xvdHMoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB0aGlzLmVtaXRIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZFNoZWxmQXRQb2ludChweDogbnVtYmVyLCBweTogbnVtYmVyKTogR2VucmVJZCB8IG51bGwge1xuICAgIGZvciAoY29uc3QgW2lkLCBzaGVsZl0gb2YgdGhpcy5zaGVsdmVzLmVudHJpZXMoKSkge1xuICAgICAgY29uc3QgaGFsZlcgPSBzaGVsZi53aWR0aCAqIDAuNTY7XG4gICAgICBjb25zdCBoYWxmSCA9IHNoZWxmLmhlaWdodCAqIDAuNTg7XG4gICAgICBpZiAocHggPj0gc2hlbGYueCAtIGhhbGZXICYmIHB4IDw9IHNoZWxmLnggKyBoYWxmVyAmJiBweSA+PSBzaGVsZi55IC0gaGFsZkggJiYgcHkgPD0gc2hlbGYueSArIGhhbGZIKSB7XG4gICAgICAgIHJldHVybiBpZDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHJlYXNzaWduQm9va1Nsb3RzKCk6IHZvaWQge1xuICAgIHRoaXMucmFpbEJvb2tzLmZvckVhY2goKGIsIGlkeCkgPT4ge1xuICAgICAgYi5zbG90SW5kZXggPSBpZHg7XG4gICAgICBiLmdsb3dSaW5nLnNldFZpc2libGUoaWR4ID09PSAwICYmICFiLmlzUm91dGluZyk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGdldFNsb3RUYXJnZXRYKHNsb3RJbmRleDogbnVtYmVyKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5tYXgodGhpcy5yYWlsTGVmdFggKyAyNiwgdGhpcy5nYXRlWCAtIDEwIC0gc2xvdEluZGV4ICogdGhpcy5ib29rU3BhY2luZyk7XG4gIH1cblxuICBwcml2YXRlIGdldEFjdGl2ZUJvb2soKTogUmFpbEJvb2sgfCBudWxsIHtcbiAgICByZXR1cm4gdGhpcy5yYWlsQm9va3MuZmluZCgoYikgPT4gIWIuaXNSb3V0aW5nKSA/PyBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRNdWx0aXBsaWVyKCk6IG51bWJlciB7XG4gICAgcmV0dXJuIE1hdGgubWluKDUsIDEgKyBNYXRoLmZsb29yKHRoaXMuc3RyZWFrIC8gMykpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCZXN0U2NvcmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25CZXN0U2NvcmUodGhpcy5iZXN0U2NvcmUpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFNJTVVMQVRJT04gJiBVUERBVEUgPT09PT09PT09PT09PT09PT09PT1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IDEgLyA2MDtcbiAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgd2hpbGUgKHJlbWFpbmluZyA+IDAuMDAwMSkge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbihzdGVwLCByZW1haW5pbmcpO1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICByZW1haW5pbmcgLT0gZHQ7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQW5pbWF0ZSBjb252ZXlvciBiZWx0IHRpY2tzIGNvbnRpbnVvdXNseSAoZXZlbiBvbiB0aXRsZSBzY3JlZW4gZm9yIGxpdmluZyB3b3JsZClcbiAgICBjb25zdCBiZWx0U3BlZWQgPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMucGF1c2VMb2NrU2Vjb25kcyA+IDAgPyAxMiA6IDQ4O1xuICAgIHRoaXMuYmVsdE9mZnNldCA9ICh0aGlzLmJlbHRPZmZzZXQgKyBiZWx0U3BlZWQgKiBkdCkgJSAyODtcbiAgICB0aGlzLmRyYXdCZWx0VGlja3MoKTtcblxuICAgIC8vIFRpdGxlIHNjcmVlbiBsaXZlIGdsaWRpbmcgYm9va3NcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGNvbnN0IHNwYW4gPSBNYXRoLm1heCgyNDAsIHRoaXMucmFpbFJpZ2h0WCAtIHRoaXMucmFpbExlZnRYKTtcbiAgICAgIHRoaXMudGl0bGVEZW1vQm9va3MuZm9yRWFjaCgoaW1nLCBpKSA9PiB7XG4gICAgICAgIGltZy5zZXRWaXNpYmxlKHRydWUpLnNldFNjYWxlKHRoaXMuYm9va1NjYWxlKTtcbiAgICAgICAgY29uc3QgcGhhc2UgPSAoKHRoaXMudGltZS5ub3cgKiAwLjA0NSArIGkgKiAoc3BhbiAvIHRoaXMudGl0bGVEZW1vQm9va3MubGVuZ3RoKSkgJSBzcGFuKTtcbiAgICAgICAgaW1nLnNldFBvc2l0aW9uKHRoaXMucmFpbExlZnRYICsgcGhhc2UsIHRoaXMucmFpbFkpO1xuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIFBhdXNlIGxvY2sgY291bnRkb3duIGFmdGVyIFN0cmVhayBSZXNldFxuICAgIGlmICh0aGlzLnBhdXNlTG9ja1NlY29uZHMgPiAwKSB7XG4gICAgICB0aGlzLnBhdXNlTG9ja1NlY29uZHMgPSBNYXRoLm1heCgwLCB0aGlzLnBhdXNlTG9ja1NlY29uZHMgLSBkdCk7XG4gICAgICBpZiAodGhpcy5wYXVzZUxvY2tTZWNvbmRzID09PSAwKSB7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIGNhZGVuY2VcbiAgICBjb25zdCBzcGF3bkludGVydmFsID0gTWF0aC5tYXgoMy42LCA2LjQgLSAodGhpcy53YXZlIC0gMSkgKiAwLjY1KTtcbiAgICB0aGlzLnNwYXduVGltZXIgLT0gZHQ7XG4gICAgY29uc3QgbWF4UXVldWUgPSA1O1xuICAgIGlmICh0aGlzLnNwYXduVGltZXIgPD0gMCkge1xuICAgICAgaWYgKHRoaXMucmFpbEJvb2tzLmxlbmd0aCA8IG1heFF1ZXVlKSB7XG4gICAgICAgIHRoaXMuc3Bhd25Cb29rKCk7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IHNwYXduSW50ZXJ2YWw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBCbG9ja2VkIGJ5IHNoZWxmIG92ZXJmbG93IVxuICAgICAgICB0aGlzLnNwYXduVGltZXIgPSAwLjg7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTW92ZSBib29rcyBzbW9vdGhseSBhbG9uZyByYWlsIHRvd2FyZCB0aGVpciBxdWV1ZSBzbG90c1xuICAgIGNvbnN0IHJhaWxTcGVlZCA9IDE5MDtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5yYWlsQm9va3MpIHtcbiAgICAgIGlmIChiLmlzRHJhZ2dpbmcgfHwgYi5pc1JvdXRpbmcpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgdGFyZ2V0WCA9IHRoaXMuZ2V0U2xvdFRhcmdldFgoYi5zbG90SW5kZXgpO1xuICAgICAgaWYgKGIueCA8IHRhcmdldFgpIHtcbiAgICAgICAgYi54ID0gTWF0aC5taW4odGFyZ2V0WCwgYi54ICsgcmFpbFNwZWVkICogZHQpO1xuICAgICAgfSBlbHNlIGlmIChiLnggPiB0YXJnZXRYKSB7XG4gICAgICAgIGIueCA9IE1hdGgubWF4KHRhcmdldFgsIGIueCAtIHJhaWxTcGVlZCAqIGR0KTtcbiAgICAgIH1cbiAgICAgIGIueSA9IHRoaXMucmFpbFk7XG4gICAgICBiLnNwcml0ZS5zZXRQb3NpdGlvbihiLngsIGIueSk7XG4gICAgfVxuXG4gICAgLy8gU2hlbGYgT3ZlcmZsb3cgY2hlY2sgKDUgYm9va3MgcGlsZWQgdXAgYmxvY2tzIGluY29taW5nIGNodXRlKVxuICAgIGNvbnN0IGlzT3ZlcmZsb3dpbmcgPSB0aGlzLnJhaWxCb29rcy5sZW5ndGggPj0gbWF4UXVldWU7XG4gICAgaWYgKGlzT3ZlcmZsb3dpbmcpIHtcbiAgICAgIHRoaXMub3ZlcmZsb3dTZWNvbmRzICs9IGR0O1xuICAgICAgdGhpcy5vdmVyZmxvd0JhckJnLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLm92ZXJmbG93QmFyRmlsbC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5vdmVyZmxvd0xhYmVsLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICBjb25zdCByYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMub3ZlcmZsb3dTZWNvbmRzIC8gdGhpcy5tYXhPdmVyZmxvd1NlY29uZHMsIDAsIDEpO1xuICAgICAgdGhpcy5vdmVyZmxvd0JhckZpbGwuc2V0U2l6ZSgxMTYgKiByYXRpbywgNik7XG5cbiAgICAgIGlmICh0aGlzLm92ZXJmbG93U2Vjb25kcyA+PSB0aGlzLm1heE92ZXJmbG93U2Vjb25kcykge1xuICAgICAgICB0aGlzLm92ZXJmbG93U2Vjb25kcyA9IDA7XG4gICAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicsIHsgdm9sdW1lOiAwLjk1IH0pO1xuICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMjAsIDAuMDA1KTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25Ub2FzdCgnU2hlbGYgT3ZlcmZsb3chIExvc3QgMSBDdXJhdG9yIFNlYWwgXHUyMDE0IGNsZWFyaW5nIHRoZSBmcm9udCBib29rIScsICdlcnJvcicsIDI0MDApO1xuICAgICAgICAvLyBSZWxpZXZlIGphbSBieSBhdXRvLWNsZWFyaW5nIHRoZSBvbGRlc3QgYm9vayB3aXRob3V0IHBvaW50c1xuICAgICAgICBjb25zdCBmcm9udCA9IHRoaXMuZ2V0QWN0aXZlQm9vaygpO1xuICAgICAgICBpZiAoZnJvbnQpIHtcbiAgICAgICAgICB0aGlzLnJhaWxCb29rcyA9IHRoaXMucmFpbEJvb2tzLmZpbHRlcigoYikgPT4gYi5pbnN0YW5jZUlkICE9PSBmcm9udC5pbnN0YW5jZUlkKTtcbiAgICAgICAgICBmcm9udC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICAgIHRoaXMucmVhc3NpZ25Cb29rU2xvdHMoKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lbWl0SHVkKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLm92ZXJmbG93U2Vjb25kcyA+IDApIHtcbiAgICAgIHRoaXMub3ZlcmZsb3dTZWNvbmRzID0gTWF0aC5tYXgoMCwgdGhpcy5vdmVyZmxvd1NlY29uZHMgLSBkdCAqIDIuMik7XG4gICAgICBpZiAodGhpcy5vdmVyZmxvd1NlY29uZHMgPD0gMC4wMSkge1xuICAgICAgICB0aGlzLm92ZXJmbG93QmFyQmcuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIHRoaXMub3ZlcmZsb3dCYXJGaWxsLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICB0aGlzLm92ZXJmbG93TGFiZWwuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMub3ZlcmZsb3dTZWNvbmRzIC8gdGhpcy5tYXhPdmVyZmxvd1NlY29uZHMsIDAsIDEpO1xuICAgICAgICB0aGlzLm92ZXJmbG93QmFyRmlsbC5zZXRTaXplKDExNiAqIHJhdGlvLCA2KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTb3J0aW5nIENhdCBDb21wYW5pb24gYmVoYXZpb3JcbiAgICBpZiAodGhpcy5wb3dlclVwcy5jYXRBY3RpdmVTZWNvbmRzID4gMCkge1xuICAgICAgdGhpcy5wb3dlclVwcy5jYXRBY3RpdmVTZWNvbmRzID0gTWF0aC5tYXgoMCwgdGhpcy5wb3dlclVwcy5jYXRBY3RpdmVTZWNvbmRzIC0gZHQpO1xuICAgICAgdGhpcy5jYXRCb2JQaGFzZSArPSBkdCAqIDc7XG4gICAgICBjb25zdCB0YXJnZXRDYXRYID0gdGhpcy5nYXRlWCAtIDU0ICsgTWF0aC5zaW4odGhpcy5jYXRCb2JQaGFzZSAqIDAuNSkgKiAyODtcbiAgICAgIGNvbnN0IHRhcmdldENhdFkgPSB0aGlzLnJhaWxZIC0gNDAgKyBNYXRoLmFicyhNYXRoLnNpbih0aGlzLmNhdEJvYlBoYXNlKSkgKiAtODtcbiAgICAgIHRoaXMuY2F0U3ByaXRlLnggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5jYXRTcHJpdGUueCwgdGFyZ2V0Q2F0WCwgTWF0aC5taW4oMSwgZHQgKiA2KSk7XG4gICAgICB0aGlzLmNhdFNwcml0ZS55ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuY2F0U3ByaXRlLnksIHRhcmdldENhdFksIE1hdGgubWluKDEsIGR0ICogNikpO1xuXG4gICAgICB0aGlzLmNhdFJvdXRlQ29vbGRvd24gLT0gZHQ7XG4gICAgICBpZiAodGhpcy5jYXRSb3V0ZUNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgY29uc3QgYWN0aXZlID0gdGhpcy5nZXRBY3RpdmVCb29rKCk7XG4gICAgICAgIGlmIChhY3RpdmUgJiYgYWN0aXZlLnggPj0gdGhpcy5nYXRlWCAtIDEzMCkge1xuICAgICAgICAgIHRoaXMuc2VsZWN0R2F0ZShhY3RpdmUuZW50cnkuZ2VucmUsIHRydWUpO1xuICAgICAgICAgIHRoaXMucm91dGVTcGVjaWZpY0Jvb2soYWN0aXZlLCBhY3RpdmUuZW50cnkuZ2VucmUsIHRydWUsIDApO1xuICAgICAgICAgIHRoaXMuY2F0Um91dGVDb29sZG93biA9IDEuMTU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMucG93ZXJVcHMuY2F0QWN0aXZlU2Vjb25kcyA8PSAwKSB7XG4gICAgICAgIHRoaXMuY2F0U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRvYXN0KCdTb3J0aW5nIENhdCB0b29rIGEgd2VsbC1lYXJuZWQgbmFwIScsICdpbmZvJywgMTYwMCk7XG4gICAgICAgIHRoaXMuZW1pdEh1ZCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JlbHRUaWNrcygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5iZWx0VGlja0dyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDNiNjM0YSwgMC41NSk7XG4gICAgY29uc3QgbGVmdCA9IHRoaXMucmFpbExlZnRYICsgMTI7XG4gICAgY29uc3QgcmlnaHQgPSB0aGlzLnJhaWxSaWdodFggLSAxMjtcbiAgICBmb3IgKGxldCB4ID0gbGVmdCArIHRoaXMuYmVsdE9mZnNldDsgeCA8IHJpZ2h0OyB4ICs9IDI4KSB7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHgsIHRoaXMucmFpbFkgLSAxNCwgeCwgdGhpcy5yYWlsWSArIDE0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduR29sZFNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGVtaXR0ZXIgPSB0aGlzLmFkZC5wYXJ0aWNsZXMoeCwgeSwgJ2dvbGRfc3BhcmsnLCB7XG4gICAgICBzcGVlZDogeyBtaW46IDQwLCBtYXg6IDEzNSB9LFxuICAgICAgYW5nbGU6IHsgbWluOiAwLCBtYXg6IDM2MCB9LFxuICAgICAgc2NhbGU6IHsgc3RhcnQ6IDAuNywgZW5kOiAwIH0sXG4gICAgICBhbHBoYTogeyBzdGFydDogMSwgZW5kOiAwIH0sXG4gICAgICBsaWZlc3BhbjogNDgwLFxuICAgICAgcXVhbnRpdHk6IGNvdW50LFxuICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgIH0pO1xuICAgIGVtaXR0ZXIuc2V0RGVwdGgoMzApO1xuICAgIGVtaXR0ZXIuZXhwbG9kZShjb3VudCk7XG4gICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDU1MCwgKCkgPT4gZW1pdHRlci5kZXN0cm95KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMjQxMjA4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMzIpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSAzNCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDg1MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHR4dC5kZXN0cm95KCksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIHRoaXMuZ2FtZXBhZERpckNvb2xkb3duID0gTWF0aC5tYXgoMCwgdGhpcy5nYW1lcGFkRGlyQ29vbGRvd24gLSBkdCk7XG5cbiAgICBjb25zdCBidXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICAgIGNvbnN0IGp1c3RQcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBCb29sZWFuKGJ1dHRvbnNbaWR4XSAmJiAhdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnNbaWR4XSk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGp1c3RQcmVzc2VkKDApIHx8IGp1c3RQcmVzc2VkKDkpKSkge1xuICAgICAgdGhpcy5zdGFydE5ld1NoaWZ0KCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBpZHggPSBHRU5SRVMuZmluZEluZGV4KChnKSA9PiBnLmlkID09PSB0aGlzLnNlbGVjdGVkR2VucmUpO1xuICAgICAgY29uc3QgYXhYID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICAgIGNvbnN0IGF4WSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgICBpZiAodGhpcy5nYW1lcGFkRGlyQ29vbGRvd24gPD0gMCkge1xuICAgICAgICBsZXQgbmV4dElkeCA9IGlkeDtcbiAgICAgICAgaWYgKGF4WCA+IDAuNTUgfHwganVzdFByZXNzZWQoMTUpKSBuZXh0SWR4ID0gKGlkeCArIDEpICUgR0VOUkVTLmxlbmd0aDtcbiAgICAgICAgZWxzZSBpZiAoYXhYIDwgLTAuNTUgfHwganVzdFByZXNzZWQoMTQpKSBuZXh0SWR4ID0gKGlkeCAtIDEgKyBHRU5SRVMubGVuZ3RoKSAlIEdFTlJFUy5sZW5ndGg7XG4gICAgICAgIGVsc2UgaWYgKGF4WSA+IDAuNTUgfHwganVzdFByZXNzZWQoMTMpKSBuZXh0SWR4ID0gKGlkeCArIDMpICUgR0VOUkVTLmxlbmd0aDtcbiAgICAgICAgZWxzZSBpZiAoYXhZIDwgLTAuNTUgfHwganVzdFByZXNzZWQoMTIpKSBuZXh0SWR4ID0gKGlkeCArIDMpICUgR0VOUkVTLmxlbmd0aDtcblxuICAgICAgICBpZiAobmV4dElkeCAhPT0gaWR4KSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RHYXRlKEdFTlJFU1tuZXh0SWR4XS5pZCwgZmFsc2UpO1xuICAgICAgICAgIHRoaXMuZ2FtZXBhZERpckNvb2xkb3duID0gMC4yMjtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkpIHRoaXMucm91dGVBY3RpdmVCb29rVG8odGhpcy5zZWxlY3RlZEdlbnJlKTtcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgyKSkgdGhpcy50cmlnZ2VyUG93ZXJVcCgnY2F0Jyk7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMykpIHRoaXMudHJpZ2dlclBvd2VyVXAoJ21hZ25pZnknKTtcbiAgICAgIGlmIChqdXN0UHJlc3NlZCgxKSkgdGhpcy50cmlnZ2VyUG93ZXJVcCgnbWFnbmV0Jyk7XG4gICAgfVxuXG4gICAgdGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnMgPSBidXR0b25zO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gU1RBVEUgU05BUFNIT1QgPT09PT09PT09PT09PT09PT09PT1cblxuICBwdWJsaWMgZ2V0SHVkU25hcHNob3QoKTogSHVkU25hcHNob3Qge1xuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuZ2V0QWN0aXZlQm9vaygpO1xuICAgIGNvbnN0IGFjdGl2ZUluc3BlY3Rpb246IEFjdGl2ZUJvb2tJbnNwZWN0aW9uIHwgbnVsbCA9IGFjdGl2ZVxuICAgICAgPyB7XG4gICAgICAgICAgaW5zdGFuY2VJZDogYWN0aXZlLmluc3RhbmNlSWQsXG4gICAgICAgICAgZW50cnk6IGFjdGl2ZS5lbnRyeSxcbiAgICAgICAgICBmb3VuZENsdWVJZHM6IFsuLi5hY3RpdmUuZm91bmRDbHVlSWRzXSxcbiAgICAgICAgICBoaXRSZWRIZXJyaW5nSWRzOiBbLi4uYWN0aXZlLmhpdFJlZEhlcnJpbmdJZHNdLFxuICAgICAgICAgIG1hZ25pZmllZDogYWN0aXZlLm1hZ25pZmllZCxcbiAgICAgICAgfVxuICAgICAgOiBudWxsO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgbXVsdGlwbGllcjogdGhpcy5nZXRNdWx0aXBsaWVyKCksXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICB3YXZlOiB0aGlzLndhdmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIG1heExpdmVzOiB0aGlzLm1heExpdmVzLFxuICAgICAgc2hlbHZlZENvdW50OiB0aGlzLnNoZWx2ZWRDb3VudCxcbiAgICAgIG1pc3Rha2VzQ291bnQ6IHRoaXMubWlzdGFrZXNDb3VudCxcbiAgICAgIHF1ZXVlQ291bnQ6IHRoaXMucmFpbEJvb2tzLmxlbmd0aCxcbiAgICAgIG92ZXJmbG93UmF0aW86IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMub3ZlcmZsb3dTZWNvbmRzIC8gdGhpcy5tYXhPdmVyZmxvd1NlY29uZHMsIDAsIDEpLFxuICAgICAgcGF1c2VMb2NrU2Vjb25kczogdGhpcy5wYXVzZUxvY2tTZWNvbmRzLFxuICAgICAgc2VsZWN0ZWRHZW5yZTogdGhpcy5zZWxlY3RlZEdlbnJlLFxuICAgICAgcG93ZXJVcHM6IHsgLi4udGhpcy5wb3dlclVwcyB9LFxuICAgICAgYWN0aXZlQm9vazogYWN0aXZlSW5zcGVjdGlvbixcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldEdhdGVQb3NpdGlvbigpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7IHg6IE1hdGgucm91bmQodGhpcy5nYXRlWCksIHk6IE1hdGgucm91bmQodGhpcy5yYWlsWSkgfTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25IdWRVcGRhdGUodGhpcy5nZXRIdWRTbmFwc2hvdCgpKTtcbiAgfVxufVxuXG5leHBvcnQgeyBCT09LX0xJQlJBUlkgfTtcbiIsICJpbXBvcnQgdHlwZSB7IEJvb2tFbnRyeSwgR2VucmVDb25maWcsIEdlbnJlSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHRU5SRVM6IEdlbnJlQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ21lbW9pcicsXG4gICAgbmFtZTogJ01lbW9pcicsXG4gICAgc2hvcnROYW1lOiAnTWVtb2lyJyxcbiAgICBrZXlOdW1iZXI6IDEsXG4gICAgYWNjZW50SGV4OiAweGE4M2E0YixcbiAgICBhY2NlbnRDc3M6ICcjYTgzYTRiJyxcbiAgICByb3c6ICd0b3AnLFxuICAgIGNvbDogMCxcbiAgICBoYWxsbWFyazogJ0ZpcnN0LXBlcnNvbiBsaXZlZCBtZW1vcmllcyAmIHBlcnNvbmFsIHJlZmxlY3Rpb24nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhbGxlZ29yeScsXG4gICAgbmFtZTogJ0FsbGVnb3J5JyxcbiAgICBzaG9ydE5hbWU6ICdBbGxlZ29yeScsXG4gICAga2V5TnVtYmVyOiAyLFxuICAgIGFjY2VudEhleDogMHg2ZjRiOWMsXG4gICAgYWNjZW50Q3NzOiAnIzZmNGI5YycsXG4gICAgcm93OiAndG9wJyxcbiAgICBjb2w6IDEsXG4gICAgaGFsbG1hcms6ICdTeW1ib2xpYyBjaGFyYWN0ZXJzICYgc2V0dGluZ3Mgc3RhbmRpbmcgZm9yIGRlZXBlciB0cnV0aHMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYXRpcmUnLFxuICAgIG5hbWU6ICdTYXRpcmUnLFxuICAgIHNob3J0TmFtZTogJ1NhdGlyZScsXG4gICAga2V5TnVtYmVyOiAzLFxuICAgIGFjY2VudEhleDogMHhjOTdiMWUsXG4gICAgYWNjZW50Q3NzOiAnI2M5N2IxZScsXG4gICAgcm93OiAndG9wJyxcbiAgICBjb2w6IDIsXG4gICAgaGFsbG1hcms6ICdFeGFnZ2VyYXRlZCBpcm9ueSAmIGh1bW9yIGNyaXRpcXVpbmcgZm9sbHknLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlZGl0b3JpYWwnLFxuICAgIG5hbWU6ICdFZGl0b3JpYWwnLFxuICAgIHNob3J0TmFtZTogJ0VkaXRvcmlhbCcsXG4gICAga2V5TnVtYmVyOiA0LFxuICAgIGFjY2VudEhleDogMHgyYzZlNTgsXG4gICAgYWNjZW50Q3NzOiAnIzJjNmU1OCcsXG4gICAgcm93OiAnYm90dG9tJyxcbiAgICBjb2w6IDAsXG4gICAgaGFsbG1hcms6ICdQZXJzdWFzaXZlIGNpdmljIG9waW5pb24gYmFja2VkIGJ5IHJlYXNvbnMgJiBjYWxscyB0byBhY3Rpb24nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0ZWNobmljYWxfbWFudWFsJyxcbiAgICBuYW1lOiAnVGVjaG5pY2FsIE1hbnVhbCcsXG4gICAgc2hvcnROYW1lOiAnVGVjaCBNYW51YWwnLFxuICAgIGtleU51bWJlcjogNSxcbiAgICBhY2NlbnRIZXg6IDB4MzU1YzdkLFxuICAgIGFjY2VudENzczogJyMzNTVjN2QnLFxuICAgIHJvdzogJ2JvdHRvbScsXG4gICAgY29sOiAxLFxuICAgIGhhbGxtYXJrOiAnU3RlcC1ieS1zdGVwIGluc3RydWN0aW9ucywgdG9sZXJhbmNlcyAmIHNhZmV0eSBzcGVjcycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Jpb2dyYXBoeScsXG4gICAgbmFtZTogJ0Jpb2dyYXBoeScsXG4gICAgc2hvcnROYW1lOiAnQmlvZ3JhcGh5JyxcbiAgICBrZXlOdW1iZXI6IDYsXG4gICAgYWNjZW50SGV4OiAweDllNTMyYixcbiAgICBhY2NlbnRDc3M6ICcjOWU1MzJiJyxcbiAgICByb3c6ICdib3R0b20nLFxuICAgIGNvbDogMixcbiAgICBoYWxsbWFyazogJ1RoaXJkLXBlcnNvbiByZXNlYXJjaGVkIGFjY291bnQgb2YgYW5vdGhlciBwZXJzb25cdTIwMTlzIGxpZmUnLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdFTlJFX01BUDogUmVjb3JkPEdlbnJlSWQsIEdlbnJlQ29uZmlnPiA9IE9iamVjdC5mcm9tRW50cmllcyhcbiAgR0VOUkVTLm1hcCgoZykgPT4gW2cuaWQsIGddKSxcbikgYXMgUmVjb3JkPEdlbnJlSWQsIEdlbnJlQ29uZmlnPjtcblxuZXhwb3J0IGNvbnN0IEJPT0tfTElCUkFSWTogQm9va0VudHJ5W10gPSBbXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PSBNRU1PSVIgPT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ21lbS0xJyxcbiAgICB0aXRsZTogJ1NhbHQgb24gdGhlIFBvcmNoIFN0ZXBzJyxcbiAgICBhdXRob3I6ICdDbGFyYSBIb2xsb3dheScsXG4gICAgZ2VucmU6ICdtZW1vaXInLFxuICAgIHRpZXI6IDEsXG4gICAgY292ZXJLZXk6ICdib29rX2J1cmd1bmR5JyxcbiAgICBleGNlcnB0OlxuICAgICAgJ0V2ZXJ5IEp1bHkgb2YgbXkgY2hpbGRob29kLCBJIHNhdCBvbiBteSBncmFuZG1vdGhlclx1MjAxOXMgY3JlYWtpbmcgcG9yY2ggbGlzdGVuaW5nIHRvIGZyZWlnaHQgdHJhaW5zIHJhdHRsZSBwYXN0IHRoZSBvcmNoYXJkLiBMb29raW5nIGJhY2sgbm93LCBJIHJlYWxpemUgdGhvc2UgaHVtaWQgZXZlbmluZ3MgdGF1Z2h0IG1lIGhvdyB0byB3YWl0IHdpdGhvdXQgaW1wYXRpZW5jZS4gTXkgZ3JhbmRmYXRoZXIgd291bGQgaGFuZCBtZSBhIGNoaXBwZWQgbXVnIG9mIGNpZGVyIGFuZCBhc2sgd2hhdCBJIGhhZCBub3RpY2VkIHRoYXQgZGF5LiBFdmVuIGRlY2FkZXMgbGF0ZXIsIHRoZSBzY2VudCBvZiB3YXJtIGNlZGFyIHN0aWxsIHB1bGxzIG1lIHN0cmFpZ2h0IGJhY2sgdG8gdGhhdCB3b29kZW4gYmVuY2guJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnbXkgY2hpbGRob29kJywgbGFiZWw6ICcxc3QtcGVyc29uIG1lbW9yeScgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ0xvb2tpbmcgYmFjayBub3csIEkgcmVhbGl6ZScsIGxhYmVsOiAnUGVyc29uYWwgcmVmbGVjdGlvbicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtZW0tMicsXG4gICAgdGl0bGU6ICdOb3RlcyBmcm9tIHRoZSBQcmFjdGljZSBSb29tJyxcbiAgICBhdXRob3I6ICdEZXZvbiBBbHZhcmV6JyxcbiAgICBnZW5yZTogJ21lbW9pcicsXG4gICAgdGllcjogMSxcbiAgICBjb3ZlcktleTogJ2Jvb2tfZW1lcmFsZCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdXaGVuIEkgZmlyc3QgY2FycmllZCBteSBib3Jyb3dlZCBjZWxsbyB1cCB0aGUgc2Nob29sIHN0YWlyd2VsbCwgdGhlIGNhc2UgYnVtcGVkIGV2ZXJ5IGNvbmNyZXRlIHN0ZXAuIE15IGZpbmdlcnMgYWNoZWQgYWZ0ZXIgdHdlbnR5IG1pbnV0ZXMsIGFuZCBJIG5lYXJseSBxdWl0IGJlZm9yZSBPY3RvYmVyIGVuZGVkLiBXaGF0IGNoYW5nZWQgbXkgbWluZCB3YXMgdGhlIGFmdGVybm9vbiBJIGZpbmFsbHkgcGxheWVkIGEgY2xlYW4gc2NhbGUgd2l0aG91dCBnbGFuY2luZyBhdCB0aGUgdGFwZSBtYXJrcy4gVGhhdCBzbWFsbCB2aWN0b3J5IHN0YXllZCB3aXRoIG1lIGxvbmcgYWZ0ZXIgSSBsZWZ0IG1pZGRsZSBzY2hvb2wgYmVoaW5kLicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ1doZW4gSSBmaXJzdCBjYXJyaWVkJywgbGFiZWw6ICcxc3QtcGVyc29uIGV4cGVyaWVuY2UnIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdzdGF5ZWQgd2l0aCBtZSBsb25nIGFmdGVyJywgbGFiZWw6ICdSZWZsZWN0aXZlIGhpbmRzaWdodCcgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtZW0tMycsXG4gICAgdGl0bGU6ICdUaGUgQmFrZXJ5IEJlZm9yZSBEYXduJyxcbiAgICBhdXRob3I6ICdNaW5hIFBhcmsnLFxuICAgIGdlbnJlOiAnbWVtb2lyJyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19uYXZ5JyxcbiAgICBleGNlcnB0OlxuICAgICAgJ0F0IGZvdXIgaW4gdGhlIG1vcm5pbmcsIHRoZSBmbG91ciBkdXN0IGh1bmcgbGlrZSBzbm93IGJlbmVhdGggb3VyIHNob3BcdTIwMTlzIHllbGxvdyBsYW1wcy4gSSB1c2VkIHRvIHJlc2VudCB3YWtpbmcgd2hpbGUgdGhlIHdob2xlIG5laWdoYm9yaG9vZCBzbGVwdCwgdGhvdWdoIEkgbmV2ZXIgc2FpZCBzbyBhbG91ZC4gV2F0Y2hpbmcgbXkgZmF0aGVyIHNjb3JlIGVhY2ggc291cmRvdWdoIGxvYWYgd2l0aCBzdGVhZHkgaGFuZHMgc2xvd2x5IHJlc2hhcGVkIG15IG93biBzZW5zZSBvZiBjcmFmdC4gTm93LCB3aGVuZXZlciBJIGJlZ2luIGEgZGlmZmljdWx0IHByb2plY3QsIEkgc3RpbGwgaGVhciB0aGUgcXVpZXQgcmh5dGhtIG9mIGhpcyBrbmVhZGluZyB0YWJsZS4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdJIHVzZWQgdG8gcmVzZW50IHdha2luZycsIGxhYmVsOiAnSW50aW1hdGUgMXN0LXBlcnNvbiB2b2ljZScgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ3Nsb3dseSByZXNoYXBlZCBteSBvd24gc2Vuc2Ugb2YgY3JhZnQnLCBsYWJlbDogJ0dyb3d0aCAmIHJlZmxlY3Rpb24nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWVtLTQnLFxuICAgIHRpdGxlOiAnVHdvIFdpbnRlcnMgaW4gdGhlIE5vcnRoIFdpbmcnLFxuICAgIGF1dGhvcjogJ0FydGh1ciBQZW5kZWx0b24nLFxuICAgIGdlbnJlOiAnbWVtb2lyJyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19idXJndW5keScsXG4gICAgZXhjZXJwdDpcbiAgICAgICdNeSBmYW1pbHkgbW92ZWQgdG8gdGhlIGxpZ2h0aG91c2Ugc3RhdGlvbiBpbiBOb3ZlbWJlciwganVzdCBhcyB0aGUgaGFyYm9yIGZyb3plIHNvbGlkLiBGb3Igd2Vla3MgSSBtZWFzdXJlZCB0aW1lIGJ5IHRoZSBzd2VlcCBvZiB0aGUgYmVhY29uIGFjcm9zcyBteSBiZWRyb29tIGNlaWxpbmcuIElzb2xhdGlvbiBmZWx0IGhlYXZ5IGF0IHR3ZWx2ZSB5ZWFycyBvbGQsIHlldCBpdCBhbHNvIHNoYXJwZW5lZCBteSBjdXJpb3NpdHkgZm9yIGV2ZXJ5IHBhc3Npbmcgc2hpcC4gVG9kYXkgSSBrZWVwIHRoYXQgd2VhdGhlcmVkIGJyYXNzIGxvZ2Jvb2sgb24gbXkgZGVzayB0byByZW1pbmQgbXlzZWxmIHdoZXJlIG15IHdyaXRpbmcgYmVnYW4uJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnTXkgZmFtaWx5IG1vdmVkJywgbGFiZWw6ICdBdXRvYmlvZ3JhcGhpY2FsIGV2ZW50JyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAnVG9kYXkgSSBrZWVwIHRoYXQgd2VhdGhlcmVkIGJyYXNzIGxvZ2Jvb2snLCBsYWJlbDogJ1ByZXNlbnQtZGF5IHJlZmxlY3Rpb24nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWVtLTUnLFxuICAgIHRpdGxlOiAnRHJhZnRpbmcgVGFibGUgTWVtb3JpZXMnLFxuICAgIGF1dGhvcjogJ05hZGlhIE9rYWZvcicsXG4gICAgZ2VucmU6ICdtZW1vaXInLFxuICAgIHRpZXI6IDMsXG4gICAgY292ZXJLZXk6ICdib29rX2VtZXJhbGQnLFxuICAgIGJsZW5kZWROb3RlOiAnTWVudGlvbnMgdGVjaG5pY2FsIHRvb2xzLCB5ZXQgY2VudGVycyBvbiBwZXJzb25hbCBtZW1vcnkuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ015IG1vdGhlclx1MjAxOXMgd29ya3Nob3Agc21lbGxlZCBvZiBncmFwaGl0ZSwgcGluZSBzaGF2aW5ncywgYW5kIGJyYXNzIGNhbGlwZXJzIGxpbmVkIHVwIHRvIHRoZSBtaWxsaW1ldGVyLiBJIHN0aWxsIHJlbWVtYmVyIHNuZWFraW5nIG9udG8gaGVyIHRhbGwgc3Rvb2wgdG8gdHJhY2UgYnJpZGdlIGJsdWVwcmludHMgYWZ0ZXIgc3VwcGVyLiBZZWFycyBsYXRlciwgSSB1bmRlcnN0b29kIHRoYXQgc2hlIHdhc25cdTIwMTl0IG9ubHkgbWVhc3VyaW5nIHN0ZWVsIGJlYW1zXHUyMDE0c2hlIHdhcyBzaG93aW5nIG1lIGhvdyBwYXRpZW5jZSBob2xkcyBhIGxpZmUgdG9nZXRoZXIuIEV2ZXJ5IHNrZXRjaCBJIG1ha2Ugc3RpbGwgYmVnaW5zIHdpdGggdGhlIGNyb29rZWQgdHJpYW5nbGUgc2hlIGdhdmUgbWUuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ2JyYXNzIGNhbGlwZXJzIGxpbmVkIHVwIHRvIHRoZSBtaWxsaW1ldGVyJywgbGFiZWw6ICdSZWQgSGVycmluZyAoVGVjaCBkZXRhaWwpJywgaXNSZWRIZXJyaW5nOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdJIHN0aWxsIHJlbWVtYmVyIHNuZWFraW5nJywgbGFiZWw6ICcxc3QtcGVyc29uIHJlY29sbGVjdGlvbicgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ1llYXJzIGxhdGVyLCBJIHVuZGVyc3Rvb2QnLCBsYWJlbDogJ01lbW9pciByZWZsZWN0aW9uJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ21lbS02JyxcbiAgICB0aXRsZTogJ1Bvc3RjYXJkcyBmcm9tIHRoZSBGZXJyeSBEb2NrJyxcbiAgICBhdXRob3I6ICdPd2VuIFRha2FoYXNoaScsXG4gICAgZ2VucmU6ICdtZW1vaXInLFxuICAgIHRpZXI6IDMsXG4gICAgY292ZXJLZXk6ICdib29rX25hdnknLFxuICAgIGJsZW5kZWROb3RlOiAnTWVudGlvbnMgdG93biBkZWJhdGUsIHlldCBmb2N1c2VzIG9uIHBlcnNvbmFsIGNvbWluZy1vZi1hZ2UuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1RoZSB0b3duIGNvdW5jaWwgYXJndWVkIGZvciBtb250aHMgb3ZlciB3aGV0aGVyIHRoZSB3b29kZW4gZmVycnkgcGllciBzaG91bGQgYmUgcmVwbGFjZWQgd2l0aCBzdGVlbC4gVG8gbWUsIHRoYXQgY3JlYWtpbmcgZG9jayB3YXMgc2ltcGx5IHdoZXJlIEkgbGVhcm5lZCB0byB0aWUgYSBib3dsaW5lIGtub3QgYmVzaWRlIG15IG9sZGVyIHNpc3Rlci4gV2Ugc3BlbnQgZW50aXJlIFNhdHVyZGF5cyBkcm9wcGluZyBjcmFiIGxpbmVzIGFuZCB0cmFkaW5nIHRlcnJpYmxlIHJpZGRsZXMgb3ZlciB0aGUgdGlkZS4gRXZlbiBub3csIHRoZSBjbGFuZyBvZiBoYXJib3IgYmVsbHMgYnJpbmdzIGJhY2sgdGhlIGV4YWN0IHNvdW5kIG9mIGhlciBsYXVnaC4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAncmgxJywgcGhyYXNlOiAnVGhlIHRvd24gY291bmNpbCBhcmd1ZWQgZm9yIG1vbnRocycsIGxhYmVsOiAnUmVkIEhlcnJpbmcgKENpdmljIHRvbmUpJywgaXNSZWRIZXJyaW5nOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICd3aGVyZSBJIGxlYXJuZWQgdG8gdGllIGEgYm93bGluZScsIGxhYmVsOiAnTGl2ZWQgcGVyc29uYWwgbWVtb3J5JyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAnRXZlbiBub3csIHRoZSBjbGFuZyBvZiBoYXJib3IgYmVsbHMgYnJpbmdzIGJhY2snLCBsYWJlbDogJ05vc3RhbGdpYyByZWZsZWN0aW9uJyB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09IEFMTEVHT1JZID09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdhbGwtMScsXG4gICAgdGl0bGU6ICdUaGUgVmFsbGV5IG9mIEdsYXNzIE1pcnJvcnMnLFxuICAgIGF1dGhvcjogJ0VsZWFub3IgVmFuY2UnLFxuICAgIGdlbnJlOiAnYWxsZWdvcnknLFxuICAgIHRpZXI6IDEsXG4gICAgY292ZXJLZXk6ICdib29rX25hdnknLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnSW4gdGhlIEtpbmdkb20gb2YgUHJpZGUsIGV2ZXJ5IGNpdGl6ZW4gY2FycmllZCBhIHBvbGlzaGVkIG1pcnJvciBpbnN0ZWFkIG9mIGEgbGFudGVybi4gV2hlbiB0aGUgR3JlYXQgRm9nIHJvbGxlZCBkb3duIGZyb20gdGhlIG1vdW50YWluIG9mIERvdWJ0LCBubyBvbmUgY291bGQgc2VlIHRoZSByb2FkIGFoZWFkIGJlY2F1c2UgdGhleSBvbmx5IHN0YXJlZCBhdCB0aGVpciBvd24gcmVmbGVjdGlvbnMuIE9ubHkgYSBzbWFsbCB0cmF2ZWxlciBuYW1lZCBIdW1pbGl0eSBzZXQgaGVyIG1pcnJvciBkb3duIGFuZCBmZWx0IGZvciB0aGUgY29iYmxlc3RvbmVzIHdpdGggaGVyIGJvb3RzLiBPbmUgYnkgb25lLCB0aGUgbG9zdCB2aWxsYWdlcnMgZm9sbG93ZWQgdGhlIHRhcCBvZiBoZXIgc3RhZmYgb3V0IG9mIHRoZSBtaXN0LicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ0tpbmdkb20gb2YgUHJpZGUnLCBsYWJlbDogJ1N5bWJvbGljIHNldHRpbmcnIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdhIHNtYWxsIHRyYXZlbGVyIG5hbWVkIEh1bWlsaXR5JywgbGFiZWw6ICdQZXJzb25pZmllZCB2aXJ0dWUnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWxsLTInLFxuICAgIHRpdGxlOiAnVGhlIENsb2Nrd29yayBPcmNoYXJkJyxcbiAgICBhdXRob3I6ICdCcmFtd2VsbCBGaW5jaCcsXG4gICAgZ2VucmU6ICdhbGxlZ29yeScsXG4gICAgdGllcjogMSxcbiAgICBjb3ZlcktleTogJ2Jvb2tfZW1lcmFsZCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdBIGdyZWVkeSBtZXJjaGFudCByZXBsYWNlZCBldmVyeSBsaXZpbmcgYXBwbGUgdHJlZSBpbiB0aGUgdmFsbGV5IHdpdGggZ29sZGVuIGNsb2Nrd29yayB0cmVlcyB0aGF0IGNoaW1lZCBvbiB0aGUgaG91ci4gQXQgZmlyc3QgdGhlIHRvd25zZm9sayBhcHBsYXVkZWQgdGhlIGdsaXR0ZXJpbmcgbGVhdmVzLCB3aGljaCByZXByZXNlbnRlZCB3ZWFsdGggd2l0aG91dCBsYWJvci4gWWV0IHdoZW4gd2ludGVyIGFycml2ZWQsIHRoZSBicmFzcyBicmFuY2hlcyBvZmZlcmVkIG5laXRoZXIgZnJ1aXQgbm9yIHdhcm10aCwgYW5kIHRoZSBwZW9wbGUgZ3JldyBodW5ncnkgYmVuZWF0aCB0aGUgc2hpbmluZyBjYW5vcHkuIEluIHRoZSBlbmQsIHRoZXkgbWVsdGVkIGEgc2luZ2xlIGdvbGRlbiBnZWFyIHRvIGJ1eSBiYWNrIHJlYWwgc2VlZHMuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnd2hpY2ggcmVwcmVzZW50ZWQgd2VhbHRoIHdpdGhvdXQgbGFib3InLCBsYWJlbDogJ0V4cGxpY2l0IG1vcmFsIHN5bWJvbCcgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ2JyYXNzIGJyYW5jaGVzIG9mZmVyZWQgbmVpdGhlciBmcnVpdCBub3Igd2FybXRoJywgbGFiZWw6ICdFeHRlbmRlZCBtZXRhcGhvcicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhbGwtMycsXG4gICAgdGl0bGU6ICdUaGUgQnJpZGdlIG9mIFR3byBUaWRlcycsXG4gICAgYXV0aG9yOiAnU29yZW4gTGluZHF2aXN0JyxcbiAgICBnZW5yZTogJ2FsbGVnb3J5JyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19idXJndW5keScsXG4gICAgZXhjZXJwdDpcbiAgICAgICdUd28gcml2YWwgdmlsbGFnZXMsIEhhc3RlIGFuZCBQYXRpZW5jZSwgYnVpbHQgc2VwYXJhdGUgaGFsdmVzIG9mIGEgYnJpZGdlIGFjcm9zcyB0aGUgUml2ZXIgb2YgVGltZS4gSGFzdGUgaGFtbWVyZWQgc29mdCBwaW5lIHBsYW5rcyBvdmVybmlnaHQgYW5kIG1vY2tlZCB0aGUgc2xvdyBzdG9uZW1hc29ucyBvbiB0aGUgb3Bwb3NpdGUgYmFuay4gV2hlbiB0aGUgYXV0dW1uIGZsb29kIHN1cmdlZCwgdGhlIHdvb2RlbiBzcGFuIHNwbGludGVyZWQgaW50byBmb2FtIHdoaWxlIHRoZSBzdG9uZSBhcmNoZXMgc3Rvb2QgZmlybS4gQWNyb3NzIHRoZSByb2FyaW5nIHdhdGVyLCBIYXN0ZSBmaW5hbGx5IGFza2VkIFBhdGllbmNlIGZvciB0aGUgYmx1ZXByaW50IG9mIGVuZHVyaW5nIGNyYWZ0LicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ1R3byByaXZhbCB2aWxsYWdlcywgSGFzdGUgYW5kIFBhdGllbmNlJywgbGFiZWw6ICdBYnN0cmFjdCBwZXJzb25pZmljYXRpb24nIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdhY3Jvc3MgdGhlIFJpdmVyIG9mIFRpbWUnLCBsYWJlbDogJ0FsbGVnb3JpY2FsIGdlb2dyYXBoeScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhbGwtNCcsXG4gICAgdGl0bGU6ICdUaGUgV2VhdmVyIG9mIEJvcnJvd2VkIFNoYWRvd3MnLFxuICAgIGF1dGhvcjogJ1RhbXNpbiBSZWlkJyxcbiAgICBnZW5yZTogJ2FsbGVnb3J5JyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19uYXZ5JyxcbiAgICBleGNlcnB0OlxuICAgICAgJ0luc2lkZSB0aGUgQ2l0eSBvZiBSdW1vciwgYSBzaGFkb3d5IHdlYXZlciBzdGl0Y2hlZCB3aGlzcGVycyBpbnRvIGhlYXZ5IGNsb2FrcyB0aGF0IGdyZXcgZGFya2VyIHdpdGggZWFjaCB0ZWxsaW5nLiBBbnlvbmUgd2hvIHdvcmUgb25lIGZvcmdvdCB0aGUgZmFjZSBvZiB0aGVpciBuZWlnaGJvciBhbmQgc2F3IG9ubHkgbW9uc3RlcnMgaW4gdGhlIHNxdWFyZS4gQSB5b3VuZyBsYW50ZXJuLWtlZXBlciBuYW1lZCBDYW5kb3Igb3BlbmVkIHRoZSBzaHV0dGVycyBhdCBub29uLCBhbmQgdGhlIHdvdmVuIHNoYWRvd3MgdW5yYXZlbGVkIGludG8gaGFybWxlc3MgdGhyZWFkLiBUaGUgY2l0aXplbnMgbWFydmVsZWQgYXQgaG93IGVhc2lseSBicmlnaHQgdHJ1dGggdW5kaWQgYSBsb29tIG9mIGZlYXIuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnSW5zaWRlIHRoZSBDaXR5IG9mIFJ1bW9yJywgbGFiZWw6ICdTeW1ib2xpYyByZWFsbScgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ2JyaWdodCB0cnV0aCB1bmRpZCBhIGxvb20gb2YgZmVhcicsIGxhYmVsOiAnTW9yYWwgc3ltYm9saXNtJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FsbC01JyxcbiAgICB0aXRsZTogJ1RoZSBDaHJvbmljbGUgb2YgdGhlIElyb24gQmVlaGl2ZXMnLFxuICAgIGF1dGhvcjogJ0dpZGVvbiBNYXJzaCcsXG4gICAgZ2VucmU6ICdhbGxlZ29yeScsXG4gICAgdGllcjogMyxcbiAgICBjb3ZlcktleTogJ2Jvb2tfZW1lcmFsZCcsXG4gICAgYmxlbmRlZE5vdGU6ICdSZWFkcyBsaWtlIGEgaGlzdG9yaWNhbCB0YWxlLCBidXQgcmVwcmVzZW50cyBhIGRlZXBlciBtb3JhbCBsZXNzb24uJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ0luIHRoZSB5ZWFyIG9mIHRoZSBHcmVhdCBTaWxlbmNlLCB0aGUgUXVlZW4gb2YgdGhlIE1lYWRvdyBvcmRlcmVkIGFsbCBiZWVzIHRvIGJ1aWxkIGlkZW50aWNhbCBpcm9uIGhpdmVzIHdpdGggbm8gd2luZG93cy4gVGhvdWdoIHRoZSBtZXRhbCB3YWxscyBrZXB0IG91dCB0aGUgd2luZCwgdGhlIGNvbG9ueSBzb29uIGZvcmdvdCB0aGUgY29sb3JzIG9mIHRoZSB3aWxkZmxvd2VycyBiZXlvbmQuIEVhY2ggbG9ja2VkIGNoYW1iZXIgc3Rvb2QgZm9yIGEgbWluZCBjbG9zZWQgdG8gbmV3IGlkZWFzLCBncm93aW5nIGNvbGRlciBhcyB0aGUgc2Vhc29ucyBwYXNzZWQuIE9ubHkgd2hlbiBhIHNpbmdsZSB3b3JrZXIgcHJpZWQgb3BlbiBhIHNreWxpZ2h0IGRpZCB0aGUgbWVhZG93IHJldHVybiB0byBibG9vbS4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAncmgxJywgcGhyYXNlOiAnSW4gdGhlIHllYXIgb2YgdGhlIEdyZWF0IFNpbGVuY2UnLCBsYWJlbDogJ1JlZCBIZXJyaW5nIChIaXN0b3JpY2FsIGN1ZSknLCBpc1JlZEhlcnJpbmc6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ3N0b29kIGZvciBhIG1pbmQgY2xvc2VkIHRvIG5ldyBpZGVhcycsIGxhYmVsOiAnU3ltYm9saWMgbWVhbmluZycgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ3ByaWVkIG9wZW4gYSBza3lsaWdodCBkaWQgdGhlIG1lYWRvdyByZXR1cm4gdG8gYmxvb20nLCBsYWJlbDogJ0FsbGVnb3JpY2FsIHJlc29sdXRpb24nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWxsLTYnLFxuICAgIHRpdGxlOiAnVGhlIExhbnRlcm5zIG9mIHRoZSBEcnkgSGFyYm9yJyxcbiAgICBhdXRob3I6ICdCZWF0cmljZSBTdGVybGluZycsXG4gICAgZ2VucmU6ICdhbGxlZ29yeScsXG4gICAgdGllcjogMyxcbiAgICBjb3ZlcktleTogJ2Jvb2tfYnVyZ3VuZHknLFxuICAgIGJsZW5kZWROb3RlOiAnSW5jbHVkZXMgc2hpcCB0ZXJtcywgeWV0IHRoZSBlbnRpcmUgdm95YWdlIGlzIGEgc3ltYm9saWMgcGFyYWJsZS4nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnQ2FwdGFpbiBFbnZ5IHN0ZWVyZWQgaGlzIGdpbGRlZCB2ZXNzZWwgYWNyb3NzIGEgZGVzZXJ0IG9mIGR1c3QsIGluc2lzdGluZyB0aGUgZHVuZXMgd2VyZSBhbiBvY2Vhbi4gSGlzIGNyZXcsIG5hbWVkIEJvYXN0IGFuZCBHcnVkZ2UsIHJvd2VkIGZ1cmlvdXNseSB3aXRoIHNpbHZlciBvYXJzIHRoYXQgbmV2ZXIgbW92ZWQgdGhlIGh1bGwgYW4gaW5jaC4gTmVhcmJ5LCBhIGh1bWJsZSBza2lmZiBjYWxsZWQgR29vZHdpbGwgZHJpZnRlZCBlZmZvcnRsZXNzbHkgZG93biBhIG5hcnJvdyBzdHJlYW0gdGhleSBoYWQgYmVlbiB0b28gcHJvdWQgdG8gbm90aWNlLiBUaGUgZHJ5IGhhcmJvciByZW1haW5zIGEgbW9udW1lbnQgdG8gdGhvc2Ugd2hvIGNoYXNlIGlsbHVzaW9uIGluc3RlYWQgb2Ygd2F0ZXIuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ3N0ZWVyZWQgaGlzIGdpbGRlZCB2ZXNzZWwnLCBsYWJlbDogJ1JlZCBIZXJyaW5nIChBZHZlbnR1cmUgY3VlKScsIGlzUmVkSGVycmluZzogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnSGlzIGNyZXcsIG5hbWVkIEJvYXN0IGFuZCBHcnVkZ2UnLCBsYWJlbDogJ1BlcnNvbmlmaWVkIHRyYWl0cycgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ2EgbW9udW1lbnQgdG8gdGhvc2Ugd2hvIGNoYXNlIGlsbHVzaW9uJywgbGFiZWw6ICdNb3JhbCBwYXJhYmxlJyB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09IFNBVElSRSA9PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnc2F0LTEnLFxuICAgIHRpdGxlOiAnQSBNb2Rlc3QgUGxhbiB0byBCYW4gTW9uZGF5cycsXG4gICAgYXV0aG9yOiAnUGVyY2l2YWwgU25hcmsnLFxuICAgIGdlbnJlOiAnc2F0aXJlJyxcbiAgICB0aWVyOiAxLFxuICAgIGNvdmVyS2V5OiAnYm9va19idXJndW5keScsXG4gICAgZXhjZXJwdDpcbiAgICAgICdBZnRlciBleGhhdXN0aXZlIHJlc2VhcmNoIGNvbmR1Y3RlZCBkdXJpbmcgdGhyZWUgYWZ0ZXJub29uIG5hcHMsIHRoZSBDb21taXR0ZWUgb24gUHJvZHVjdGl2aXR5IHByb3VkbHkgcHJvcG9zZXMgZWxpbWluYXRpbmcgTW9uZGF5IGFsdG9nZXRoZXIuIENsZWFybHksIGlmIHdlIHNpbXBseSByZW5hbWUgTW9uZGF5IFwiU2Vjb25kIFN1bmRheSxcIiBldmVyeSBjaXRpemVuIHdpbGwgbGVhcCBvdXQgb2YgYmVkIHdoaXN0bGluZyBvcGVyYSB0dW5lcy4gQ3JpdGljcyB3b3JyeSB0aGF0IFR1ZXNkYXkgbWlnaHQgYmVjb21lIGVxdWFsbHkgdW5wb3B1bGFyLCBzbyB3ZSByZWNvbW1lbmQgc2NoZWR1bGluZyBUdWVzZGF5IG9ubHkgaW4gbGVhcCB5ZWFycy4gU3VyZWx5IG5vIHNlcmlvdXMgcHJvYmxlbSBpbiBtb2Rlcm4gbGlmZSBjYW5ub3QgYmUgc29sdmVkIGJ5IHByaW50aW5nIGEgZnJpZW5kbGllciBjYWxlbmRhci4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdjb25kdWN0ZWQgZHVyaW5nIHRocmVlIGFmdGVybm9vbiBuYXBzJywgbGFiZWw6ICdBYnN1cmQgaXJvbnknIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdzY2hlZHVsaW5nIFR1ZXNkYXkgb25seSBpbiBsZWFwIHllYXJzJywgbGFiZWw6ICdFeGFnZ2VyYXRlZCBjcml0aXF1ZScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYXQtMicsXG4gICAgdGl0bGU6ICdUaGUgTHV4dXJ5IFVtYnJlbGxhIGZvciBJbmRvb3IgVXNlJyxcbiAgICBhdXRob3I6ICdXaWxsYSBRdWlwJyxcbiAgICBnZW5yZTogJ3NhdGlyZScsXG4gICAgdGllcjogMSxcbiAgICBjb3ZlcktleTogJ2Jvb2tfbmF2eScsXG4gICAgZXhjZXJwdDpcbiAgICAgICdXaHkgc2V0dGxlIGZvciBhIHBsYWluIGNlaWxpbmcgd2hlbiB5b3UgY2FuIHB1cmNoYXNlIG91ciBkaWFtb25kLXN0aXRjaGVkIEluZG9vciBVbWJyZWxsYSBmb3Igb25seSBuaW5lIGh1bmRyZWQgZG9sbGFycz8gRmFzaGlvbiBleHBlcnRzIGFncmVlIHRoYXQgY2FycnlpbmcgYSB2ZWx2ZXQgY2Fub3B5IGZyb20gdGhlIHNvZmEgdG8gdGhlIHJlZnJpZ2VyYXRvciBzaWduYWxzIGVmZm9ydGxlc3Mgc29waGlzdGljYXRpb24uIFNob3VsZCBhIHN0cmF5IGNydW1iIGZhbGwgZnJvbSB0aGUgY2VpbGluZyBmYW4sIHlvdSB3aWxsIHJlbWFpbiB0cml1bXBoYW50bHkgdW5ib3RoZXJlZCB3aGlsZSB5b3VyIG5laWdoYm9ycyBsb29rIG9uIGluIGVudnkuIEFmdGVyIGFsbCwgbm90aGluZyBwcm92ZXMgY29tbW9uIHNlbnNlIHF1aXRlIGxpa2UgcGF5aW5nIGEgZm9ydHVuZSB0byBzb2x2ZSBhIHByb2JsZW0gdGhhdCBkb2VzIG5vdCBleGlzdC4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdkaWFtb25kLXN0aXRjaGVkIEluZG9vciBVbWJyZWxsYSBmb3Igb25seSBuaW5lIGh1bmRyZWQgZG9sbGFycycsIGxhYmVsOiAnUmlkaWN1bG91cyBleGFnZ2VyYXRpb24nIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdwYXlpbmcgYSBmb3J0dW5lIHRvIHNvbHZlIGEgcHJvYmxlbSB0aGF0IGRvZXMgbm90IGV4aXN0JywgbGFiZWw6ICdNb2NraW5nIGNvbnN1bWVyIGZvbGx5JyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NhdC0zJyxcbiAgICB0aXRsZTogJ01pbnV0ZXMgb2YgdGhlIENvbW1pdHRlZSBvbiBDb21taXR0ZWVzJyxcbiAgICBhdXRob3I6ICdCYXJuYWJ5IFF1aWJibGUnLFxuICAgIGdlbnJlOiAnc2F0aXJlJyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19lbWVyYWxkJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1RvIGFkZHJlc3MgdGhlIGFsYXJtaW5nIGRlbGF5IGluIHJlcGFpcmluZyBvbmUgbG9vc2UgcGFyayBiZW5jaCwgVG93biBIYWxsIGhhcyBoZXJvaWNhbGx5IGZvcm1lZCBzZXZlbiBuZXcgc3ViY29tbWl0dGVlcy4gVGhlIGZpcnN0IHBhbmVsIHdpbGwgc3BlbmQgc2l4IG1vbnRocyBkZWJhdGluZyB3aGV0aGVyIHRoZSBiZW5jaCBpcyB0ZWNobmljYWxseSBcIndvYmJseVwiIG9yIG1lcmVseSBcImVudGh1c2lhc3RpY2FsbHkgdGlsdGVkLlwiIE1lYW53aGlsZSwgdGhyZWUgY29uc3VsdGFudHMgaGF2ZSBiZWVuIGhpcmVkIHRvIGRlc2lnbiBhIGNvbW1lbW9yYXRpdmUgcGxhcXVlIGhvbm9yaW5nIHRoZSBmdXR1cmUgdGlnaHRlbmluZyBvZiB0aGUgYm9sdC4gUHJvZ3Jlc3MsIGFzIGFueSBzZWFzb25lZCBidXJlYXVjcmF0IGtub3dzLCBpcyBiZXN0IG1lYXN1cmVkIGluIGJpbmRlcnMgcmF0aGVyIHRoYW4gc2NyZXdkcml2ZXJzLicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ2hlcm9pY2FsbHkgZm9ybWVkIHNldmVuIG5ldyBzdWJjb21taXR0ZWVzJywgbGFiZWw6ICdJcm9uaWMgcHJhaXNlJyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAnYmVzdCBtZWFzdXJlZCBpbiBiaW5kZXJzIHJhdGhlciB0aGFuIHNjcmV3ZHJpdmVycycsIGxhYmVsOiAnV2l0dHkgc29jaWFsIGNyaXRpcXVlJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NhdC00JyxcbiAgICB0aXRsZTogJ0d1aWRlIHRvIExvb2tpbmcgQnVzeSBhdCBBbGwgQ29zdHMnLFxuICAgIGF1dGhvcjogJ0ZlbGl4IERyb2xsJyxcbiAgICBnZW5yZTogJ3NhdGlyZScsXG4gICAgdGllcjogMixcbiAgICBjb3ZlcktleTogJ2Jvb2tfYnVyZ3VuZHknLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnSW4gb3VyIHRpcmVsZXNzIGFnZSwgYWN0dWFsbHkgZmluaXNoaW5nIGEgdGFzayBpcyBmYXIgbGVzcyBpbXByZXNzaXZlIHRoYW4gc2lnaGluZyBsb3VkbHkgd2hpbGUgY2FycnlpbmcgYSB0aGljayBjbGlwYm9hcmQuIFdhbGsgYnJpc2tseSBkb3duIGV2ZXJ5IGhhbGx3YXkgYXMgdGhvdWdoIHJlc2N1aW5nIGEgcHJpY2VsZXNzIHBhaW50aW5nLCBldmVuIGlmIHlvdSBhcmUgbWVyZWx5IGhlYWRpbmcgZm9yIGEgbXVmZmluLiBXaGVuZXZlciBzb21lb25lIGFza3MgaG93IHlvdXIgcHJvamVjdCBpcyBnb2luZywgZnJvd24gdGhvdWdodGZ1bGx5IGFuZCBtdXJtdXIgXCJzeW5lcmd5XCIgdW50aWwgdGhleSBiYWNrIGF3YXkuIFRydWUgbWFzdGVyeSBsaWVzIGluIHR1cm5pbmcgZml2ZSBtaW51dGVzIG9mIHdvcmsgaW50byBhbiBlcGljIHRocmVlLWhvdXIgcGVyZm9ybWFuY2UuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnZXZlbiBpZiB5b3UgYXJlIG1lcmVseSBoZWFkaW5nIGZvciBhIG11ZmZpbicsIGxhYmVsOiAnQ29taWMgZGVmbGF0aW9uJyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAndHVybmluZyBmaXZlIG1pbnV0ZXMgb2Ygd29yayBpbnRvIGFuIGVwaWMgdGhyZWUtaG91ciBwZXJmb3JtYW5jZScsIGxhYmVsOiAnU2F0aXJpY2FsIGV4YWdnZXJhdGlvbicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYXQtNScsXG4gICAgdGl0bGU6ICdTdGVwLWJ5LVN0ZXAgQ2FyZSBmb3IgWW91ciBQZXQgUm9jayBQcm8nLFxuICAgIGF1dGhvcjogJ0NsYXJpc3NhIFdyeScsXG4gICAgZ2VucmU6ICdzYXRpcmUnLFxuICAgIHRpZXI6IDMsXG4gICAgY292ZXJLZXk6ICdib29rX25hdnknLFxuICAgIGJsZW5kZWROb3RlOiAnTWltaWNzIGEgdGVjaG5pY2FsIG1hbnVhbCBmb3JtYXQsIGJ1dCBtb2NrcyBhYnN1cmQgZ2FkZ2V0IHRyZW5kcyEnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnU3RlcCAxOiBDb25uZWN0IHlvdXIgU21hcnQgR3Jhbml0ZSBDb21wYW5pb24gdG8gV2ktRmkgc28gaXQgY2FuIHNlbmQgaG91cmx5IGFsZXJ0cyBjb25maXJtaW5nIGl0IGlzIHN0aWxsIGEgcm9jay4gU3RlcCAyOiBTdWJzY3JpYmUgdG8gdGhlIFBsYXRpbnVtIFBlYmJsZSBQbGFuIHRvIHVubG9jayBhZHZhbmNlZCBmZWF0dXJlcyBzdWNoIGFzIFwic2l0dGluZyBxdWlldGx5IG9uIGEgc2hlbGYuXCIgSWYgdGhlIGRldmljZSBmYWlscyB0byBiYXJrIG9yIGZldGNoLCBkbyBub3QgcGFuaWNcdTIwMTRzaW1wbHkgdXBncmFkZSB0byB0aGUgVGl0YW5pdW0gQm91bGRlciBFZGl0aW9uIGZvciB0d2ljZSB0aGUgcHJpY2UuIE1vZGVybiBpbm5vdmF0aW9uIHRydWx5IHNoaW5lcyB3aGVuIGl0IGNoYXJnZXMgbW9udGhseSBmZWVzIGZvciBnZW9sb2d5LicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdyaDEnLCBwaHJhc2U6ICdTdGVwIDE6IENvbm5lY3QgeW91ciBTbWFydCBHcmFuaXRlIENvbXBhbmlvbicsIGxhYmVsOiAnUmVkIEhlcnJpbmcgKE1hbnVhbCBmb3JtYXQpJywgaXNSZWRIZXJyaW5nOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdzZW5kIGhvdXJseSBhbGVydHMgY29uZmlybWluZyBpdCBpcyBzdGlsbCBhIHJvY2snLCBsYWJlbDogJ0Fic3VyZCBwYXJvZHknIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdjaGFyZ2VzIG1vbnRobHkgZmVlcyBmb3IgZ2VvbG9neScsIGxhYmVsOiAnU2F0aXJpY2FsIHB1bmNobGluZScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzYXQtNicsXG4gICAgdGl0bGU6ICdXaHkgSG9tZXdvcmsgU2hvdWxkIEJlIEFzc2lnbmVkIHRvIFBldHMnLFxuICAgIGF1dGhvcjogJ0hlY3RvciBJcm9ueScsXG4gICAgZ2VucmU6ICdzYXRpcmUnLFxuICAgIHRpZXI6IDMsXG4gICAgY292ZXJLZXk6ICdib29rX2VtZXJhbGQnLFxuICAgIGJsZW5kZWROb3RlOiAnVXNlcyBwZXJzdWFzaXZlIGVkaXRvcmlhbCBmcmFtaW5nIHRvIG1ha2UgYW4gYWJzdXJkIGpva2UuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ091ciBjb21tdW5pdHkgbXVzdCBpbW1lZGlhdGVseSBwYXNzIGEgYnlsYXcgcmVxdWlyaW5nIGhvdXNlaG9sZCBnb2xkZW4gcmV0cmlldmVycyB0byBjb21wbGV0ZSBtaWRkbGUtc2Nob29sIGFsZ2VicmEgd29ya3NoZWV0cy4gRG9ncyBsb3VuZ2Ugb24gc3VubnkgcnVncyBmb3IgZm91cnRlZW4gaG91cnMgYSBkYXkgd2hpbGUgc3R1ZGVudHMgdG9pbCBvdmVyIGZyYWN0aW9ucywgYSBnbGFyaW5nIGluanVzdGljZSBubyBmYWlyIHNvY2lldHkgY2FuIGlnbm9yZS4gQ3JpdGljcyBjbGFpbSBhIGJlYWdsZSBjYW5ub3QgaG9sZCBhIHBlbmNpbCwgeWV0IHdlIGhhdmUgbmV2ZXIgb25jZSB0ZXN0ZWQgdGhlaXIgZ3JhcGhpbmcgc2tpbGxzIHdpdGggcGVhbnV0LWJ1dHRlciBpbmsuIENsZWFybHksIGVxdWFsIGFjYWRlbWljIHJlc3BvbnNpYmlsaXR5IGZvciBldmVyeSBwYXcgaXMgdGhlIG9ubHkgc2Vuc2libGUgcGF0aCBmb3J3YXJkLicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdyaDEnLCBwaHJhc2U6ICdPdXIgY29tbXVuaXR5IG11c3QgaW1tZWRpYXRlbHkgcGFzcyBhIGJ5bGF3JywgbGFiZWw6ICdSZWQgSGVycmluZyAoRWRpdG9yaWFsIHRvbmUpJywgaXNSZWRIZXJyaW5nOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdnb2xkZW4gcmV0cmlldmVycyB0byBjb21wbGV0ZSBtaWRkbGUtc2Nob29sIGFsZ2VicmEnLCBsYWJlbDogJ0Fic3VyZCBwcm9wb3NhbCcgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ3Rlc3RlZCB0aGVpciBncmFwaGluZyBza2lsbHMgd2l0aCBwZWFudXQtYnV0dGVyIGluaycsIGxhYmVsOiAnQ29tZWRpYyBleGFnZ2VyYXRpb24nIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT0gRURJVE9SSUFMID09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdlZC0xJyxcbiAgICB0aXRsZTogJ0tlZXAgdGhlIE5laWdoYm9yaG9vZCBMaWJyYXJ5IE9wZW4gTGF0ZScsXG4gICAgYXV0aG9yOiAnVGhlIE9ha3JpZGdlIENocm9uaWNsZSBCb2FyZCcsXG4gICAgZ2VucmU6ICdlZGl0b3JpYWwnLFxuICAgIHRpZXI6IDEsXG4gICAgY292ZXJLZXk6ICdib29rX2VtZXJhbGQnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnQ2xvc2luZyBvdXIgYnJhbmNoIGxpYnJhcnkgYXQgZml2ZSBvXHUyMDE5Y2xvY2sgY3V0cyBvZmYgd29ya2luZyBmYW1pbGllcyBhbmQgc3R1ZGVudHMganVzdCB3aGVuIHRoZXkgbmVlZCBxdWlldCBzdHVkeSBzcGFjZSBtb3N0LiBTdXJ2ZXlzIGZyb20gbmVpZ2hib3JpbmcgdG93bnMgc2hvdyB0aGF0IGV4dGVuZGluZyBldmVuaW5nIGhvdXJzIGJ5IGp1c3QgdHdvIGhvdXJzIGJvb3N0cyB5b3V0aCByZWFkaW5nIHByb2dyYW1zIGJ5IHRoaXJ0eSBwZXJjZW50LiBXaGlsZSB1dGlsaXR5IGNvc3RzIGFyZSBhIGZhaXIgY29uY2VybiwgbW9kZXN0IHZvbHVudGVlciBzdGFmZmluZyBjYW4gZWFzaWx5IGtlZXAgYnVkZ2V0cyBiYWxhbmNlZC4gVGhlIGNpdHkgY291bmNpbCBzaG91bGQgdm90ZSB5ZXMgdGhpcyBUaHVyc2RheSB0byBrZWVwIHRoZSByZWFkaW5nIGxhbXBzIHNoaW5pbmcgdW50aWwgZWlnaHQuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnU3VydmV5cyBmcm9tIG5laWdoYm9yaW5nIHRvd25zIHNob3cnLCBsYWJlbDogJ1N1cHBvcnRpbmcgZXZpZGVuY2UnIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdUaGUgY2l0eSBjb3VuY2lsIHNob3VsZCB2b3RlIHllcycsIGxhYmVsOiAnQ2l2aWMgY2FsbCB0byBhY3Rpb24nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZWQtMicsXG4gICAgdGl0bGU6ICdTaGFkZSBUcmVlcyBCZWxvbmcgb24gRXZlcnkgU2Nob29seWFyZCcsXG4gICAgYXV0aG9yOiAnRWxlbmEgTW9yYWxlcywgT3BpbmlvbiBEZXNrJyxcbiAgICBnZW5yZTogJ2VkaXRvcmlhbCcsXG4gICAgdGllcjogMSxcbiAgICBjb3ZlcktleTogJ2Jvb2tfYnVyZ3VuZHknLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnVG9vIG1hbnkgbG9jYWwgcGxheWdyb3VuZHMgcmVtYWluIHdpZGUgc2xhYnMgb2YgZGFyayBhc3BoYWx0IHRoYXQgcmFkaWF0ZSBzd2VsdGVyaW5nIGhlYXQgZWFjaCBzcHJpbmcuIFBsYW50aW5nIG5hdGl2ZSBvYWtzIGFuZCBtYXBsZXMgYWxvbmcgcmVjZXNzIGJvcmRlcnMgbG93ZXJzIHN1cmZhY2UgdGVtcGVyYXR1cmVzIGFuZCBnaXZlcyBzdHVkZW50cyBoZWFsdGhpZXIgcGxhY2VzIHRvIGdhdGhlci4gU29tZSBhcmd1ZSB0cmVlcyByZXF1aXJlIHBydW5pbmcgYnVkZ2V0cywgeWV0IHRoZSBsb25nLXRlcm0gc2F2aW5ncyBpbiBjb29saW5nIG5lYXJieSBjbGFzc3Jvb21zIGZhciBvdXR3ZWlnaCBtYWludGVuYW5jZSBjb3N0cy4gT3VyIHNjaG9vbCBib2FyZCBtdXN0IHByaW9yaXRpemUgZ3JlZW4gY2Fub3BpZXMgaW4gbmV4dCB5ZWFyXHUyMDE5cyBmYWNpbGl0aWVzIHBsYW4uJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnU29tZSBhcmd1ZSB0cmVlcyByZXF1aXJlIHBydW5pbmcgYnVkZ2V0cywgeWV0JywgbGFiZWw6ICdDb3VudGVyYXJndW1lbnQgcmVidXR0YWwnIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdPdXIgc2Nob29sIGJvYXJkIG11c3QgcHJpb3JpdGl6ZScsIGxhYmVsOiAnUGVyc3Vhc2l2ZSBjbGFpbScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlZC0zJyxcbiAgICB0aXRsZTogJ1NhZmVyIENyb3Nzd2Fsa3MgQmVmb3JlIEZhc3RlciBSb2FkcycsXG4gICAgYXV0aG9yOiAnTWFyY3VzIFZhbmNlLCBDaXZpYyBDb2x1bW4nLFxuICAgIGdlbnJlOiAnZWRpdG9yaWFsJyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19uYXZ5JyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1dpZGVuaW5nIEVsbSBBdmVudWUgdG8gc2hhdmUgbmluZXR5IHNlY29uZHMgb2ZmIGNvbW11dGVyIHRyYWZmaWMgaXMgYSBzaG9ydHNpZ2h0ZWQgdHJhZGUgaWYgaXQgZW5kYW5nZXJzIGNoaWxkcmVuIHdhbGtpbmcgdG8gc2Nob29sLiBSYWlzZWQgY3Jvc3N3YWxrcyBhbmQgdGltZWQgcGVkZXN0cmlhbiBzaWduYWxzIGhhdmUgY3V0IGludGVyc2VjdGlvbiBhY2NpZGVudHMgaW4gaGFsZiBhY3Jvc3MgY29tcGFyYWJsZSBkaXN0cmljdHMuIENvbnZlbmllbmNlIGZvciBkcml2ZXJzIHNob3VsZCBuZXZlciBvdXRyYW5rIGJhc2ljIHNhZmV0eSBmb3IgY3ljbGlzdHMgYW5kIGZhbWlsaWVzIG9uIGZvb3QuIFJlc2lkZW50cyBvdWdodCB0byBhdHRlbmQgVHVlc2RheVx1MjAxOXMgcGxhbm5pbmcgaGVhcmluZyBhbmQgZGVtYW5kIHBlZGVzdHJpYW4tZmlyc3Qgc3RyZWV0cy4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdpcyBhIHNob3J0c2lnaHRlZCB0cmFkZSBpZiBpdCBlbmRhbmdlcnMnLCBsYWJlbDogJ1ZhbHVlIGp1ZGdtZW50IHN0YW5jZScgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ1Jlc2lkZW50cyBvdWdodCB0byBhdHRlbmQgVHVlc2RheVx1MjAxOXMgcGxhbm5pbmcgaGVhcmluZycsIGxhYmVsOiAnQ2FsbCB0byBjaXZpYyBhY3Rpb24nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZWQtNCcsXG4gICAgdGl0bGU6ICdXaHkgUmVwYWlyIENhZmVzIERlc2VydmUgUHVibGljIEdyYW50cycsXG4gICAgYXV0aG9yOiAnUHJpeWEgTmFpciwgR3Vlc3QgQ29sdW1uaXN0JyxcbiAgICBnZW5yZTogJ2VkaXRvcmlhbCcsXG4gICAgdGllcjogMixcbiAgICBjb3ZlcktleTogJ2Jvb2tfZW1lcmFsZCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdFdmVyeSBtb250aCwgdG9ucyBvZiBmaXhhYmxlIHRvYXN0ZXJzLCBiaWN5Y2xlcywgYW5kIGxhbXBzIGVuZCB1cCBpbiBsYW5kZmlsbHMgc2ltcGx5IGJlY2F1c2UgcmVwbGFjZW1lbnQgZmVlbHMgZWFzaWVyIHRoYW4gcmVwYWlyLiBDb21tdW5pdHkgcmVwYWlyIGNhZmVzIHBhaXIgc2tpbGxlZCB2b2x1bnRlZXJzIHdpdGggbmVpZ2hib3JzLCB0ZWFjaGluZyBwcmFjdGljYWwgdHJvdWJsZXNob290aW5nIHdoaWxlIGN1dHRpbmcgbXVuaWNpcGFsIHdhc3RlLiBDcml0aWNzIHdvcnJ5IHRoZXNlIHdvcmtzaG9wcyBjb21wZXRlIHdpdGggcmV0YWlsIHN0b3JlcywgYnV0IG1vc3QgcmVwYWlyZWQgaXRlbXMgYXJlIG9sZGVyIG1vZGVscyBubyBsb25nZXIgc29sZC4gRnVuZGluZyBvbmUgdG9vbCBsaWJyYXJ5IHBlciBkaXN0cmljdCBpcyBhIHNtYXJ0LCBzdXN0YWluYWJsZSBpbnZlc3RtZW50IGZvciBvdXIgY2l0eS4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdDcml0aWNzIHdvcnJ5IHRoZXNlIHdvcmtzaG9wcyBjb21wZXRlJywgbGFiZWw6ICdBZGRyZXNzZXMgb3Bwb3NpbmcgdmlldycgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ2lzIGEgc21hcnQsIHN1c3RhaW5hYmxlIGludmVzdG1lbnQgZm9yIG91ciBjaXR5JywgbGFiZWw6ICdFZGl0b3JpYWwgdGhlc2lzJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2VkLTUnLFxuICAgIHRpdGxlOiAnUmVzdG9yZSB0aGUgUml2ZXJmcm9udCBUcmFpbCcsXG4gICAgYXV0aG9yOiAnU2FtdWVsIENobywgT3BpbmlvbicsXG4gICAgZ2VucmU6ICdlZGl0b3JpYWwnLFxuICAgIHRpZXI6IDMsXG4gICAgY292ZXJLZXk6ICdib29rX2J1cmd1bmR5JyxcbiAgICBibGVuZGVkTm90ZTogJ09wZW5zIHdpdGggYSBwZXJzb25hbCBtZW1vcnksIHRoZW4gcGl2b3RzIGludG8gYSBwdWJsaWMgcG9saWN5IGFyZ3VtZW50LicsXG4gICAgZXhjZXJwdDpcbiAgICAgICdJIHN0aWxsIHJlbWVtYmVyIHJpZGluZyBteSBiaWN5Y2xlIGFsb25nIHRoZSBvbGQgY2VkYXIgYm9hcmR3YWxrIGJlc2lkZSB0aGUgcml2ZXIgYmVmb3JlIHRoZSBzdG9ybSB3YXNoZWQgaXQgb3V0LiBUb2RheSwgaG93ZXZlciwgdGhhdCBicm9rZW4gZm9vdHBhdGggcmVwcmVzZW50cyBhIG1pc3NlZCBlY29ub21pYyBhbmQgaGVhbHRoIG9wcG9ydHVuaXR5IGZvciB0aGUgZW50aXJlIGNvdW50eS4gUmVzdG9yaW5nIHRoZSB0cmFpbCB3aXRoIHBlcm1lYWJsZSBzdG9uZSB3b3VsZCBjb25uZWN0IHRocmVlIG5laWdoYm9yaG9vZHMgdG8gZG93bnRvd24gc2hvcHMgd2l0aG91dCBhZGRpbmcgYSBzaW5nbGUgY2FyIHRvIE1haW4gU3RyZWV0LiBDb21taXNzaW9uZXJzIHNob3VsZCBhcHByb3ZlIHRoZSB0cmFpbCBncmFudCBpbW1lZGlhdGVseSBzbyBldmVyeSBmYW1pbHkgY2FuIHJlY2xhaW0gdGhlIHdhdGVyZnJvbnQuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ0kgc3RpbGwgcmVtZW1iZXIgcmlkaW5nIG15IGJpY3ljbGUnLCBsYWJlbDogJ1JlZCBIZXJyaW5nIChNZW1vaXIgaG9vayknLCBpc1JlZEhlcnJpbmc6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ2EgbWlzc2VkIGVjb25vbWljIGFuZCBoZWFsdGggb3Bwb3J0dW5pdHknLCBsYWJlbDogJ0NpdmljIGFyZ3VtZW50JyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAnQ29tbWlzc2lvbmVycyBzaG91bGQgYXBwcm92ZSB0aGUgdHJhaWwgZ3JhbnQgaW1tZWRpYXRlbHknLCBsYWJlbDogJ0VkaXRvcmlhbCBjYWxsIHRvIGFjdGlvbicgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdlZC02JyxcbiAgICB0aXRsZTogJ0tlZXAgTXVzaWMgQ2xhc3NlcyBpbiB0aGUgQ29yZSBTY2hlZHVsZScsXG4gICAgYXV0aG9yOiAnVGhlIEhhcmJvciBHYXpldHRlIEVkaXRvcmlhbCcsXG4gICAgZ2VucmU6ICdlZGl0b3JpYWwnLFxuICAgIHRpZXI6IDMsXG4gICAgY292ZXJLZXk6ICdib29rX25hdnknLFxuICAgIGJsZW5kZWROb3RlOiAnQ2l0ZXMgYSBmYW1vdXMgY29tcG9zZXJcdTIwMTlzIGxpZmUsIHlldCBhcmd1ZXMgZm9yIGEgc2Nob29sIHBvbGljeSBjaGFuZ2UuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ0hpc3RvcnkgcmVtaW5kcyB1cyB0aGF0IGNvbXBvc2VyIENsYXJhIFNjaHVtYW5uIGJlZ2FuIHByYWN0aWNpbmcgYXQgZml2ZSB5ZWFycyBvbGQgYW5kIHBlcmZvcm1lZCBhY3Jvc3MgRXVyb3BlIGJ5IGhlciB0ZWVucy4gV2hpbGUgbm90IGV2ZXJ5IHN0dWRlbnQgd2lsbCB0b3VyIGNvbmNlcnQgaGFsbHMsIGN1dHRpbmcgbWlkZGxlLXNjaG9vbCBiYW5kIHRvIGFkZCBleHRyYSB0ZXN0LXByZXAgYmxvY2tzIGlzIGEgc2VyaW91cyBtaXN0YWtlLiBTdHVkaWVzIGNvbnNpc3RlbnRseSBsaW5rIGVuc2VtYmxlIG11c2ljIHRyYWluaW5nIHdpdGggc3Ryb25nZXIgZm9jdXMsIHRlYW13b3JrLCBhbmQgbWF0aCBmbHVlbmN5LiBEaXN0cmljdCBsZWFkZXJzIHNob3VsZCBwcm90ZWN0IGFydHMgZnVuZGluZyByYXRoZXIgdGhhbiB0cmVhdGluZyBtdXNpYyBhcyBhbiBvcHRpb25hbCBsdXh1cnkuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ2NvbXBvc2VyIENsYXJhIFNjaHVtYW5uIGJlZ2FuIHByYWN0aWNpbmcgYXQgZml2ZScsIGxhYmVsOiAnUmVkIEhlcnJpbmcgKEJpbyBmYWN0KScsIGlzUmVkSGVycmluZzogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnaXMgYSBzZXJpb3VzIG1pc3Rha2UnLCBsYWJlbDogJ09waW5pb24gdGhlc2lzJyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAnRGlzdHJpY3QgbGVhZGVycyBzaG91bGQgcHJvdGVjdCBhcnRzIGZ1bmRpbmcnLCBsYWJlbDogJ1BvbGljeSByZWNvbW1lbmRhdGlvbicgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PSBURUNITklDQUwgTUFOVUFMID09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICd0ZWNoLTEnLFxuICAgIHRpdGxlOiAnTW9kZWwgNEIgRXNwcmVzc28gVmFsdmUgU2VydmljaW5nJyxcbiAgICBhdXRob3I6ICdCcmFzc3dvcmtzIEVuZ2luZWVyaW5nIERlcHQuJyxcbiAgICBnZW5yZTogJ3RlY2huaWNhbF9tYW51YWwnLFxuICAgIHRpZXI6IDEsXG4gICAgY292ZXJLZXk6ICdib29rX25hdnknLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnQ0FVVElPTjogRGlzY29ubmVjdCB0aGUgbWFpbiBwb3dlciBjb3JkIGFuZCB2ZXJpZnkgYm9pbGVyIHByZXNzdXJlIHJlYWRzIDAuMCBiYXIgYmVmb3JlIHJlbW92aW5nIHRoZSB0b3AgaG91c2luZy4gU3RlcCAxOiBMb29zZW4gdGhlIGZvdXIgTTQgaGV4IGJvbHRzIGNvdW50ZXJjbG9ja3dpc2UgdXNpbmcgYSAzIG1tIEFsbGVuIHdyZW5jaC4gU3RlcCAyOiBJbnNwZWN0IHRoZSBzaWxpY29uZSBnYXNrZXQgZm9yIGNyYWNrcyBleGNlZWRpbmcgMC41IG1tIGFuZCByZXBsYWNlIGlmIHdvcm4uIFJlYXNzZW1ibGUgdGhlIGZsYW5nZSB0byBhIHRvcnF1ZSBzcGVjaWZpY2F0aW9uIG9mIDQuMiBOXHUwMEI3bSBiZWZvcmUgcmVzdG9yaW5nIHBvd2VyLicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ0NBVVRJT046IERpc2Nvbm5lY3QgdGhlIG1haW4gcG93ZXIgY29yZCcsIGxhYmVsOiAnU2FmZXR5IHByb3RvY29sJyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAndG9ycXVlIHNwZWNpZmljYXRpb24gb2YgNC4yIE5cdTAwQjdtJywgbGFiZWw6ICdQcmVjaXNlIHRlY2huaWNhbCBzcGVjJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RlY2gtMicsXG4gICAgdGl0bGU6ICdCcmFzcyBTb3J0aW5nIENvbnZleW9yIE1haW50ZW5hbmNlIEd1aWRlJyxcbiAgICBhdXRob3I6ICdSYWlsY3JhZnQgSW5kdXN0cmlhbCBTeXN0ZW1zJyxcbiAgICBnZW5yZTogJ3RlY2huaWNhbF9tYW51YWwnLFxuICAgIHRpZXI6IDEsXG4gICAgY292ZXJLZXk6ICdib29rX2VtZXJhbGQnLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnT3BlcmF0ZSB0aGUgY29udmV5b3IgYmVsdCBvbmx5IHdpdGhpbiBhbiBhbWJpZW50IHRlbXBlcmF0dXJlIHJhbmdlIG9mIDEwXHUwMEIwQyB0byAzNVx1MDBCMEMuIFRvIGFkanVzdCBiZWx0IHRlbnNpb24sIHR1cm4gdGhlIHJlYXIgYnJhc3MgYWxpZ25tZW50IHNjcmV3IGluIHF1YXJ0ZXItdHVybiBpbmNyZW1lbnRzIHVudGlsIGJlbHQgZGVmbGVjdGlvbiBtZWFzdXJlcyA2IG1tIGF0IG1pZC1zcGFuLiBBcHBseSB0d28gZHJvcHMgb2Ygc3ludGhldGljIGxpZ2h0IG1hY2hpbmUgb2lsIHRvIGVhY2ggcm9sbGVyIGJlYXJpbmcgZXZlcnkgMjUwIG9wZXJhdGluZyBob3Vycy4gSWYgdGhlIGRyaXZlIG1vdG9yIHN0YWxscywgaW5zcGVjdCBGdXNlIEYyICg1QSBzbG93LWJsb3cpIGluc2lkZSB0aGUgbG93ZXIgY29udHJvbCBwYW5lbC4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICd0dXJuIHRoZSByZWFyIGJyYXNzIGFsaWdubWVudCBzY3JldyBpbiBxdWFydGVyLXR1cm4gaW5jcmVtZW50cycsIGxhYmVsOiAnUHJvY2VkdXJhbCBpbnN0cnVjdGlvbicgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ0Z1c2UgRjIgKDVBIHNsb3ctYmxvdyknLCBsYWJlbDogJ0NvbXBvbmVudCBzcGVjaWZpY2F0aW9uJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RlY2gtMycsXG4gICAgdGl0bGU6ICdTb2xhciBXZWF0aGVyIFN0YXRpb24gQ2FsaWJyYXRpb24gdjIuNCcsXG4gICAgYXV0aG9yOiAnQWVyb01ldHJpYyBJbnN0cnVtZW50cycsXG4gICAgZ2VucmU6ICd0ZWNobmljYWxfbWFudWFsJyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19idXJndW5keScsXG4gICAgZXhjZXJwdDpcbiAgICAgICdNb3VudCB0aGUgYW5lbW9tZXRlciBtYXN0IHZlcnRpY2FsbHkgdXNpbmcgdGhlIGluY2x1ZGVkIHNwaXJpdCBsZXZlbCBzbyB0aWx0IGVycm9yIHJlbWFpbnMgYmVsb3cgMS41IGRlZ3JlZXMuIENvbm5lY3QgdGhlIHNoaWVsZGVkIFJKLTExIHNlbnNvciBjYWJsZSB0byBQb3J0IEIgdW50aWwgdGhlIHJldGVudGlvbiBjbGlwIGNsaWNrcyBzZWN1cmVseS4gUHJlc3MgYW5kIGhvbGQgdGhlIENBTCBidXR0b24gZm9yIDMgc2Vjb25kcyB0byB6ZXJvIHRoZSBiYXJvbWV0cmljIHByZXNzdXJlIHNlbnNvciBhZ2FpbnN0IGxvY2FsIHNlYS1sZXZlbCBkYXRhLiBSZWZlciB0byBBcHBlbmRpeCBDIGZvciB0cm91Ymxlc2hvb3RpbmcgRXJyb3IgQ29kZXMgRTAxIHRocm91Z2ggRTA5LicsXG4gICAgY2x1ZXM6IFtcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ3RpbHQgZXJyb3IgcmVtYWlucyBiZWxvdyAxLjUgZGVncmVlcycsIGxhYmVsOiAnVG9sZXJhbmNlIHNwZWMnIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICd0cm91Ymxlc2hvb3RpbmcgRXJyb3IgQ29kZXMgRTAxIHRocm91Z2ggRTA5JywgbGFiZWw6ICdEaWFnbm9zdGljIHJlZmVyZW5jZScgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0ZWNoLTQnLFxuICAgIHRpdGxlOiAnSHlkcmF1bGljIEJvb2tiaW5kaW5nIFByZXNzIE9wZXJhdGlvbnMnLFxuICAgIGF1dGhvcjogJ0ZvbGlvIFByZXNzIE1hY2hpbmVyeScsXG4gICAgZ2VucmU6ICd0ZWNobmljYWxfbWFudWFsJyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19uYXZ5JyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1ZlcmlmeSB0aGF0IHRoZSBwbGF0ZW4gc3VyZmFjZSBpcyBmcmVlIG9mIGRyaWVkIGFkaGVzaXZlIGFuZCBtZXRhbCBzdGFwbGVzIHByaW9yIHRvIGxvYWRpbmcgc2lnbmF0dXJlcy4gQ2VudGVyIHRoZSBib29rIGJsb2NrIHdpdGhpbiB0aGUgYWxpZ25tZW50IGd1aWRlcyBzbyBjbGFtcGluZyBmb3JjZSBkaXN0cmlidXRlcyBldmVubHkgYWNyb3NzIHRoZSBzcGluZS4gUHVtcCB0aGUgbGV2ZXIgc3RlYWRpbHkgdW50aWwgdGhlIHByZXNzdXJlIGdhdWdlIGVudGVycyB0aGUgZ3JlZW4gem9uZSAoMTJcdTIwMTMxNSBQU0kpOyBuZXZlciBleGNlZWQgMTggUFNJLiBPcGVuIHRoZSBicmFzcyByZWxlYXNlIHZhbHZlIHNsb3dseSBjb3VudGVyY2xvY2t3aXNlIHRvIHJldHJhY3QgdGhlIHJhbSBzYWZlbHkuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAncHJlc3N1cmUgZ2F1Z2UgZW50ZXJzIHRoZSBncmVlbiB6b25lICgxMlx1MjAxMzE1IFBTSSknLCBsYWJlbDogJ09wZXJhdGluZyByYW5nZScgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ09wZW4gdGhlIGJyYXNzIHJlbGVhc2UgdmFsdmUgc2xvd2x5IGNvdW50ZXJjbG9ja3dpc2UnLCBsYWJlbDogJ1N0ZXAtYnktc3RlcCBvcGVyYXRpb24nIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAndGVjaC01JyxcbiAgICB0aXRsZTogJ1ZpbnRhZ2UgR3JhbW9waG9uZSBTcHJpbmcgUmVwbGFjZW1lbnQnLFxuICAgIGF1dGhvcjogJ0Fjb3VzdGljYSBSZXBhaXIgQXJjaGl2ZScsXG4gICAgZ2VucmU6ICd0ZWNobmljYWxfbWFudWFsJyxcbiAgICB0aWVyOiAzLFxuICAgIGNvdmVyS2V5OiAnYm9va19lbWVyYWxkJyxcbiAgICBibGVuZGVkTm90ZTogJ01lbnRpb25zIHZpbnRhZ2UgaGlzdG9yeSwgYnV0IGdpdmVzIHN0cmljdCByZXBhaXIgcHJvY2VkdXJlcyAmIHNhZmV0eSBzcGVjcy4nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnVGhvdWdoIGJyYXNzLWhvcm4gZ3JhbW9waG9uZXMgZGVsaWdodGVkIHBhcmxvcnMgb3ZlciBhIGNlbnR1cnkgYWdvLCB0aGVpciBjb2lsZWQgbWFpbnNwcmluZ3Mgc3RvcmUgaGF6YXJkb3VzIG1lY2hhbmljYWwgZW5lcmd5LiBXQVJOSU5HOiBXZWFyIGxlYXRoZXIgZ2xvdmVzIGFuZCBleWUgcHJvdGVjdGlvbiBiZWZvcmUgb3BlbmluZyB0aGUgc3RlZWwgc3ByaW5nIGJhcnJlbC4gUmVsZWFzZSBhbGwgdGVuc2lvbiBieSBhbGxvd2luZyB0aGUgdHVybnRhYmxlIHRvIHNwaW4gZnJlZWx5IHVudGlsIGNvbXBsZXRlbHkgc3RvcHBlZCwgdGhlbiB1bnNjcmV3IHRoZSB0aHJlZSBzbG90dGVkIHJldGFpbmluZyBwaW5zLiBQYWNrIHRoZSByZXBsYWNlbWVudCAxOSBtbSBzdGVlbCBzcHJpbmcgd2l0aCBncmFwaGl0ZSBncmVhc2UgYmVmb3JlIHNlYWxpbmcgdGhlIGJhcnJlbCBsaWQuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ2RlbGlnaHRlZCBwYXJsb3JzIG92ZXIgYSBjZW50dXJ5IGFnbycsIGxhYmVsOiAnUmVkIEhlcnJpbmcgKEhpc3RvcmljYWwgaG9vayknLCBpc1JlZEhlcnJpbmc6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ1dBUk5JTkc6IFdlYXIgbGVhdGhlciBnbG92ZXMgYW5kIGV5ZSBwcm90ZWN0aW9uJywgbGFiZWw6ICdTYWZldHkgd2FybmluZycgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ3JlcGxhY2VtZW50IDE5IG1tIHN0ZWVsIHNwcmluZyB3aXRoIGdyYXBoaXRlIGdyZWFzZScsIGxhYmVsOiAnVGVjaG5pY2FsIHJlcGFpciBzcGVjJyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3RlY2gtNicsXG4gICAgdGl0bGU6ICdPYnNlcnZhdG9yeSBSZWZyYWN0b3IgTGVucyBBbGlnbm1lbnQnLFxuICAgIGF1dGhvcjogJ09wdGlDb3JlIE1hbnVhbHMnLFxuICAgIGdlbnJlOiAndGVjaG5pY2FsX21hbnVhbCcsXG4gICAgdGllcjogMyxcbiAgICBjb3ZlcktleTogJ2Jvb2tfYnVyZ3VuZHknLFxuICAgIGJsZW5kZWROb3RlOiAnVXNlcyBwb2V0aWMgc3RhcmdhemluZyBwaHJhc2luZyBpbiBzZW50ZW5jZSAxLCB0aGVuIHN0cmljdCBjYWxpYnJhdGlvbiBzdGVwcy4nLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnQ2xlYXIgYXV0dW1uIHNraWVzIGludml0ZSBhc3Ryb25vbWVycyB0byBwZWVyIGRlZXAgaW50byBkaXN0YW50IHN0YXIgY2x1c3RlcnMsIHByb3ZpZGVkIHRoZSBvcHRpY3MgYXJlIHByb3Blcmx5IGNvbGxpbWF0ZWQuIFN0ZXAgMTogSW5zZXJ0IHRoZSAxLjI1LWluY2ggbGFzZXIgY29sbGltYXRvciBpbnRvIHRoZSBmb2N1c2VyIGRyYXd0dWJlIGFuZCB0aWdodGVuIHRoZSB0aHVtYnNjcmV3IGxpZ2h0bHkuIFN0ZXAgMjogQWRqdXN0IHRoZSB0aHJlZSBwdXNoLXB1bGwgY2VsbCBzY3Jld3MgaW4gMS84LXR1cm4gaW5jcmVtZW50cyB1bnRpbCB0aGUgcmV0dXJuIGJlYW0gY2VudGVycyBvbiB0aGUgdGFyZ2V0IHJldGljbGUuIENsZWFuIGV4dGVyaW9yIGdsYXNzIG9ubHkgd2l0aCA3MCUgaXNvcHJvcHlsIHNvbHV0aW9uIGFuZCBsaW50LWZyZWUgbGVucyB0aXNzdWUuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ3BlZXIgZGVlcCBpbnRvIGRpc3RhbnQgc3RhciBjbHVzdGVycycsIGxhYmVsOiAnUmVkIEhlcnJpbmcgKFBvZXRpYyBvcGVuZXIpJywgaXNSZWRIZXJyaW5nOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdTdGVwIDE6IEluc2VydCB0aGUgMS4yNS1pbmNoIGxhc2VyIGNvbGxpbWF0b3InLCBsYWJlbDogJ051bWJlcmVkIHByb2NlZHVyZScgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ2luIDEvOC10dXJuIGluY3JlbWVudHMgdW50aWwgdGhlIHJldHVybiBiZWFtIGNlbnRlcnMnLCBsYWJlbDogJ0NhbGlicmF0aW9uIHNwZWMnIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT0gQklPR1JBUEhZID09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdiaW8tMScsXG4gICAgdGl0bGU6ICdDaGFydGluZyB0aGUgRGVlcDogVGhlIExpZmUgb2YgRHIuIE1hZSBMaW4nLFxuICAgIGF1dGhvcjogJ0pvbmF0aGFuIEJyb29rcycsXG4gICAgZ2VucmU6ICdiaW9ncmFwaHknLFxuICAgIHRpZXI6IDEsXG4gICAgY292ZXJLZXk6ICdib29rX25hdnknLFxuICAgIGV4Y2VycHQ6XG4gICAgICAnQm9ybiBpbiBhIGNvYXN0YWwgZmlzaGluZyB2aWxsYWdlIGluIDE5NDgsIE1hZSBMaW4gc3BlbnQgaGVyIHlvdXRoIHNrZXRjaGluZyB0aWRlLXBvb2wgY3JlYXR1cmVzIGluIGJvcnJvd2VkIG5vdGVib29rcy4gQWZ0ZXIgZWFybmluZyBoZXIgZG9jdG9yYXRlIGluIG9jZWFub2dyYXBoeSBhdCBhZ2UgdHdlbnR5LXNpeCwgc2hlIGRlc2lnbmVkIHRoZSBmaXJzdCBsaWdodHdlaWdodCBzb25hciBidW95IGZvciByZWVmIG1hcHBpbmcuIENvbGxlYWd1ZXMgcmVjYWxsZWQgaGVyIGNhbG0gcmVzb2x2ZSBkdXJpbmcgdGhlIHN0b3JteSAxOTgyIFBhY2lmaWMgZXhwZWRpdGlvbiB0aGF0IGRvdWJsZWQga25vd24gY29yYWwgaGFiaXRhdHMuIEJ5IHRoZSB0aW1lIHNoZSByZXRpcmVkLCBoZXIgY2hhcnRzIGhhZCBndWlkZWQgdGhyZWUgZ2VuZXJhdGlvbnMgb2YgbWFyaW5lIGJpb2xvZ2lzdHMuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnQm9ybiBpbiBhIGNvYXN0YWwgZmlzaGluZyB2aWxsYWdlIGluIDE5NDgnLCBsYWJlbDogJ0Jpb2dyYXBoaWNhbCB0aW1lbGluZScgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ0NvbGxlYWd1ZXMgcmVjYWxsZWQgaGVyIGNhbG0gcmVzb2x2ZScsIGxhYmVsOiAnM3JkLXBlcnNvbiByZXNlYXJjaGVkIGFjY291bnQnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmlvLTInLFxuICAgIHRpdGxlOiAnVGhlIEJyaWRnZSBCdWlsZGVyIG9mIENlZGFyIEZhbGxzJyxcbiAgICBhdXRob3I6ICdIYW5uYWggTGluZGhvbG0nLFxuICAgIGdlbnJlOiAnYmlvZ3JhcGh5JyxcbiAgICB0aWVyOiAxLFxuICAgIGNvdmVyS2V5OiAnYm9va19idXJndW5keScsXG4gICAgZXhjZXJwdDpcbiAgICAgICdXaGVuIGNpdmlsIGVuZ2luZWVyIFRvbWFzIERlbGdhZG8gYXJyaXZlZCBpbiBDZWRhciBGYWxscyBpbiAxOTEyLCBzcHJpbmcgZmxvb2RzIHJvdXRpbmVseSB3YXNoZWQgYXdheSB0aGUgdG93blx1MjAxOXMgdGltYmVyIGNyb3NzaW5ncy4gRHJhd2luZyBvbiB5ZWFycyBvZiBhcHByZW50aWNlc2hpcCBpbiByYWlsd2F5IHlhcmRzLCBoZSBkcmFmdGVkIGEgY2FudGlsZXZlcmVkIHN0b25lLWFuZC1zdGVlbCBzcGFuIHRoYXQgc2tlcHRpY3MgY2FsbGVkIGltcG9zc2libGUuIE5ld3NwYXBlcnMgZnJvbSAxOTE1IGRvY3VtZW50ZWQgY3Jvd2RzIGNoZWVyaW5nIGFzIHRoZSBmaXJzdCBsb2NvbW90aXZlIHJvbGxlZCBzYWZlbHkgYWNyb3NzIGhpcyBjb21wbGV0ZWQgYnJpZGdlLiBIaXMgbm90ZWJvb2tzIHJlbWFpbiBwcmVzZXJ2ZWQgdG9kYXkgaW4gdGhlIHN0YXRlIGVuZ2luZWVyaW5nIG11c2V1bS4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdhcnJpdmVkIGluIENlZGFyIEZhbGxzIGluIDE5MTInLCBsYWJlbDogJzNyZC1wZXJzb24gbGlmZSBtaWxlc3RvbmUnIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdOZXdzcGFwZXJzIGZyb20gMTkxNSBkb2N1bWVudGVkJywgbGFiZWw6ICdBcmNoaXZhbCBzb3VyY2UgZXZpZGVuY2UnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmlvLTMnLFxuICAgIHRpdGxlOiAnU2VlZHMgQWNyb3NzIHRoZSBQcmFpcmllOiBSdXRoIEsuIFZhbmNlJyxcbiAgICBhdXRob3I6ICdEYXZpZCBPc2VpJyxcbiAgICBnZW5yZTogJ2Jpb2dyYXBoeScsXG4gICAgdGllcjogMixcbiAgICBjb3ZlcktleTogJ2Jvb2tfZW1lcmFsZCcsXG4gICAgZXhjZXJwdDpcbiAgICAgICdCb3RhbmlzdCBSdXRoIEsuIFZhbmNlIGJlZ2FuIGhlciBjYXJlZXIgY2F0YWxvZ2luZyB3aWxkIGdyYXNzZXMgZnJvbSB0aGUgYmFjayBvZiBhIGR1c3R5IG1haWwgd2Fnb24gaW4gMTkzMS4gT3ZlciBmb3VyIGRlY2FkZXMsIHNoZSBjb2xsZWN0ZWQgbW9yZSB0aGFuIHR3ZWx2ZSB0aG91c2FuZCBwcmVzc2VkIHNwZWNpbWVucyBhbmQgY29ycmVzcG9uZGVkIHdpdGggdW5pdmVyc2l0aWVzIG9uIHRocmVlIGNvbnRpbmVudHMuIEhpc3RvcmlhbnMgY3JlZGl0IGhlciBkcm91Z2h0LXJlc2lzdGFudCBzZWVkIGFyY2hpdmUgd2l0aCBzYXZpbmcgZG96ZW5zIG9mIHJlZ2lvbmFsIGZhcm1zIGR1cmluZyB0aGUgZHJ5IHllYXJzIG9mIHRoZSAxOTUwcy4gSGVyIGxpZmVsb25nIGRlZGljYXRpb24gZWFybmVkIGhlciB0aGUgTmF0aW9uYWwgQm90YW5pY2FsIE1lZGFsIGluIDE5NzQuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ2MxJywgcGhyYXNlOiAnT3ZlciBmb3VyIGRlY2FkZXMsIHNoZSBjb2xsZWN0ZWQnLCBsYWJlbDogJzNyZC1wZXJzb24gY2FyZWVyIGFyYycgfSxcbiAgICAgIHsgaWQ6ICdjMicsIHBocmFzZTogJ0hpc3RvcmlhbnMgY3JlZGl0IGhlciBkcm91Z2h0LXJlc2lzdGFudCBzZWVkIGFyY2hpdmUnLCBsYWJlbDogJ0V4dGVybmFsIGhpc3RvcmljYWwgcGVyc3BlY3RpdmUnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmlvLTQnLFxuICAgIHRpdGxlOiAnSW5rIGFuZCBDb3VyYWdlOiBQcmludGVyIEVsaWFzIFRob3JuZScsXG4gICAgYXV0aG9yOiAnTWlyaWFtIEsuIFNhdG8nLFxuICAgIGdlbnJlOiAnYmlvZ3JhcGh5JyxcbiAgICB0aWVyOiAyLFxuICAgIGNvdmVyS2V5OiAnYm9va19uYXZ5JyxcbiAgICBleGNlcnB0OlxuICAgICAgJ0VsaWFzIFRob3JuZSBsZWFybmVkIHRvIHNldCBsZWFkIHR5cGUgYXQgZm91cnRlZW4sIHN3ZWVwaW5nIHRoZSBmbG9vciBvZiBhIGNyb3dkZWQgQm9zdG9uIHByaW50IHNob3AgYmVmb3JlIHN1bnJpc2UuIEluIDE4NjksIGhlIGZvdW5kZWQgYW4gaW5kZXBlbmRlbnQgd2Vla2x5IHBhcGVyIGRlZGljYXRlZCB0byByZXBvcnRpbmcgZmFjdG9yeSBzYWZldHkgY29uZGl0aW9ucyBhbmQgcHVibGljIHNjaG9vbCBidWRnZXRzLiBMZXR0ZXJzIGFyY2hpdmVkIGJ5IGhpcyBmYW1pbHkgcmV2ZWFsIHRoYXQgaGUgb2Z0ZW4gd29ya2VkIHRocm91Z2ggdGhlIG5pZ2h0IHRvIHZlcmlmeSBldmVyeSBzdGF0aXN0aWMgYmVmb3JlIGdvaW5nIHRvIHByZXNzLiBSZWFkZXJzIGFjcm9zcyBOZXcgRW5nbGFuZCByZW1lbWJlcmVkIGhpbSBhcyBhIHRpcmVsZXNzIHZvaWNlIGZvciBhY2N1cmFjeS4nLFxuICAgIGNsdWVzOiBbXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdFbGlhcyBUaG9ybmUgbGVhcm5lZCB0byBzZXQgbGVhZCB0eXBlIGF0IGZvdXJ0ZWVuJywgbGFiZWw6ICdTdWJqZWN0XHUyMDE5cyBlYXJseSBsaWZlJyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAnTGV0dGVycyBhcmNoaXZlZCBieSBoaXMgZmFtaWx5IHJldmVhbCcsIGxhYmVsOiAnUmVzZWFyY2hlZCBwcmltYXJ5IHNvdXJjZXMnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmlvLTUnLFxuICAgIHRpdGxlOiAnV2luZ3MgT3ZlciB0aGUgUmlkZ2U6IEF2aWF0b3IgTm9yYSBCZWxsJyxcbiAgICBhdXRob3I6ICdDYWxlYiBNZXJjZXInLFxuICAgIGdlbnJlOiAnYmlvZ3JhcGh5JyxcbiAgICB0aWVyOiAzLFxuICAgIGNvdmVyS2V5OiAnYm9va19idXJndW5keScsXG4gICAgYmxlbmRlZE5vdGU6ICdRdW90ZXMgYSBmaXJzdC1wZXJzb24gZGlhcnkgbGluZSwgYnV0IHRoZSBuYXJyYXRvciBpcyBhIHRoaXJkLXBlcnNvbiBiaW9ncmFwaGVyLicsXG4gICAgZXhjZXJwdDpcbiAgICAgICdcIkkga25ldyB0aGUgd2luZCB3b3VsZCBsaWZ0IG1lIGlmIEkgdHJ1c3RlZCB0aGUgcnVkZGVyLFwiIHBpb25lZXIgYXZpYXRvciBOb3JhIEJlbGwgd3JvdGUgaW4gaGVyIDE5MjkgZmxpZ2h0IGpvdXJuYWwuIEJvcm4gaW4gcnVyYWwgS2Fuc2FzLCBzaGUgcmVwYWlyZWQgZmFybSB0cmFjdG9ycyB0byBmdW5kIGhlciBmaXJzdCBmbHlpbmcgbGVzc29ucyBhdCBuaW5ldGVlbi4gQmlvZ3JhcGhlcnMgbm90ZSB0aGF0IGhlciBzb2xvIHdpbnRlciBtYWlsIHJvdXRlIGFjcm9zcyB0aGUgUm9ja2llcyBzZXQgYW4gZW5kdXJhbmNlIHJlY29yZCB0aGF0IHN0b29kIGZvciBlbGV2ZW4geWVhcnMuIEV2ZW4gYWZ0ZXIgZ3JvdW5kaW5nIGhlciBiaXBsYW5lIGluIDE5NDUsIHNoZSBtZW50b3JlZCBvdmVyIGVpZ2h0eSB5b3VuZyBwaWxvdHMuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ1wiSSBrbmV3IHRoZSB3aW5kIHdvdWxkIGxpZnQgbWUgaWYgSSB0cnVzdGVkIHRoZSBydWRkZXIsXCInLCBsYWJlbDogJ1JlZCBIZXJyaW5nIChRdW90ZWQgMXN0LXBlcnNvbiknLCBpc1JlZEhlcnJpbmc6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdjMScsIHBocmFzZTogJ0Jvcm4gaW4gcnVyYWwgS2Fuc2FzLCBzaGUgcmVwYWlyZWQgZmFybSB0cmFjdG9ycycsIGxhYmVsOiAnM3JkLXBlcnNvbiBiaW9ncmFwaHknIH0sXG4gICAgICB7IGlkOiAnYzInLCBwaHJhc2U6ICdCaW9ncmFwaGVycyBub3RlIHRoYXQgaGVyIHNvbG8gd2ludGVyIG1haWwgcm91dGUnLCBsYWJlbDogJ1Jlc2VhcmNoZWQgbGlmZSByZWNvcmQnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYmlvLTYnLFxuICAgIHRpdGxlOiAnVGhlIENsb2NrbWFrZXJcdTIwMTlzIERhdWdodGVyOiBTb2ZpYSBDb250aScsXG4gICAgYXV0aG9yOiAnUmFjaGVsIFdoaXRtYW4nLFxuICAgIGdlbnJlOiAnYmlvZ3JhcGh5JyxcbiAgICB0aWVyOiAzLFxuICAgIGNvdmVyS2V5OiAnYm9va19lbWVyYWxkJyxcbiAgICBibGVuZGVkTm90ZTogJ01lbnRpb25zIHByZWNpc2lvbiBnZWFycywgeWV0IHRlbGxzIHRoZSByZXNlYXJjaGVkIGxpZmUgc3Rvcnkgb2YgYW4gaW52ZW50b3IuJyxcbiAgICBleGNlcnB0OlxuICAgICAgJ1NvZmlhIENvbnRpIGdyZXcgdXAgc3Vycm91bmRlZCBieSBicmFzcyBlc2NhcGVtZW50cyBhbmQgMiBtbSBiYWxhbmNlIHdoZWVscyBpbiBoZXIgZmF0aGVyXHUyMDE5cyBNaWxhbiByZXBhaXIgc2hvcC4gSW4gMTkwNCwgc2hlIHBhdGVudGVkIGEgc2VsZi1sdWJyaWNhdGluZyBtYXJpbmUgY2hyb25vbWV0ZXIgdGhhdCByZXNpc3RlZCBzYWx0IGFpciBvbiBsb25nIG9jZWFuIHZveWFnZXMuIFBhdGVudCBvZmZpY2UgcmVjb3JkcyBzaG93IHNoZSBkZWZlbmRlZCBoZXIgZGVzaWducyBpbiBjb3VydCB0d2ljZSBiZWZvcmUgb3BlbmluZyBoZXIgb3duIHdvcmtzaG9wIGVtcGxveWluZyB0d2VudHkgYXBwcmVudGljZXMuIEhlciBpbnZlbnRpb25zIHRyYW5zZm9ybWVkIG5hdmlnYXRpb24gYWNjdXJhY3kgdGhyb3VnaG91dCB0aGUgZWFybHkgdHdlbnRpZXRoIGNlbnR1cnkuJyxcbiAgICBjbHVlczogW1xuICAgICAgeyBpZDogJ3JoMScsIHBocmFzZTogJ2JyYXNzIGVzY2FwZW1lbnRzIGFuZCAyIG1tIGJhbGFuY2Ugd2hlZWxzJywgbGFiZWw6ICdSZWQgSGVycmluZyAoVGVjaCBkZXRhaWwpJywgaXNSZWRIZXJyaW5nOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnYzEnLCBwaHJhc2U6ICdJbiAxOTA0LCBzaGUgcGF0ZW50ZWQgYSBzZWxmLWx1YnJpY2F0aW5nIG1hcmluZSBjaHJvbm9tZXRlcicsIGxhYmVsOiAnQmlvZ3JhcGhpY2FsIGFjaGlldmVtZW50JyB9LFxuICAgICAgeyBpZDogJ2MyJywgcGhyYXNlOiAnUGF0ZW50IG9mZmljZSByZWNvcmRzIHNob3cgc2hlIGRlZmVuZGVkIGhlciBkZXNpZ25zJywgbGFiZWw6ICdIaXN0b3JpY2FsIGRvY3VtZW50YXRpb24nIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBwaWNrQm9va0ZvcldhdmUod2F2ZTogbnVtYmVyLCByZWNlbnRJZHM6IHN0cmluZ1tdKTogQm9va0VudHJ5IHtcbiAgY29uc3QgbWF4VGllciA9IHdhdmUgPD0gMSA/IDEgOiB3YXZlID09PSAyID8gMiA6IDM7XG4gIGxldCBwb29sID0gQk9PS19MSUJSQVJZLmZpbHRlcigoYikgPT4gYi50aWVyIDw9IG1heFRpZXIgJiYgIXJlY2VudElkcy5pbmNsdWRlcyhiLmlkKSk7XG4gIGlmIChwb29sLmxlbmd0aCA9PT0gMCkge1xuICAgIHBvb2wgPSBCT09LX0xJQlJBUlkuZmlsdGVyKChiKSA9PiBiLnRpZXIgPD0gbWF4VGllcik7XG4gIH1cbiAgLy8gSW4gd2F2ZSAzKywgYmlhcyBzbGlnaHRseSB0b3dhcmQgdGllciAyIGFuZCAzIHNvIGJsZW5kZWQgcmVkLWhlcnJpbmcgZXhjZXJwdHMgYXBwZWFyIG9mdGVuXG4gIGlmICh3YXZlID49IDMpIHtcbiAgICBjb25zdCB3ZWlnaHRlZDogQm9va0VudHJ5W10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IGIgb2YgcG9vbCkge1xuICAgICAgY29uc3Qgd2VpZ2h0ID0gYi50aWVyID09PSAzID8gMyA6IGIudGllciA9PT0gMiA/IDIgOiAxO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB3ZWlnaHQ7IGkrKykgd2VpZ2h0ZWQucHVzaChiKTtcbiAgICB9XG4gICAgcmV0dXJuIHdlaWdodGVkW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHdlaWdodGVkLmxlbmd0aCldO1xuICB9XG4gIHJldHVybiBwb29sW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHBvb2wubGVuZ3RoKV07XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB0eXBlIHsgQWN0aXZlQm9va0luc3BlY3Rpb24sIEdlbnJlSWQsIEh1ZFNuYXBzaG90LCBQb3dlclVwSWQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgT3ZlcmxheUV2ZW50cyB7XG4gIHN0YXJ0OiAoKSA9PiB2b2lkO1xuICByZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICB0b2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xuICBjbHVlQ2xpY2s6IChjbHVlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgcG93ZXJVcDogKGlkOiBQb3dlclVwSWQpID0+IHZvaWQ7XG4gIHJvdXRlR2VucmU6IChnZW5yZTogR2VucmVJZCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNsYXNzIE92ZXJsYXlVSSBleHRlbmRzIEV2ZW50RW1pdHRlcjxPdmVybGF5RXZlbnRzPiB7XG4gIHByaXZhdGUgaHVkVG9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZXNrQ29sdW1uOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3YXZlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0cmVha0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzZWFsc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZXN0YXJ0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0b2FzdEVsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGJvb2tUaXRsZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBib29rQXV0aG9yRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsdWVQaWxsRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGV4Y2VycHRCb2R5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsdWVOb3Rlc0VsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkSGludEVsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHB3ckNhdEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcHdyTWFnbmlmeUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcHdyTWFnbmV0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBwd3JDYXRDb3VudDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHdyTWFnbmlmeUNvdW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwd3JNYWduZXRDb3VudDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZU1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnYW1lb3Zlck1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcGxheUFnYWluQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUNvbnRyb2xzQ2FwdGlvbjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1SYW5rRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNjb3JlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bUJlc3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtU2hlbHZlZEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1TdHJlYWtFbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0b2FzdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0UmVuZGVyZWRCb29rS2V5ID0gJyc7XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLmh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICAgIHRoaXMuZGVza0NvbHVtbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLWNvbHVtbicpITtcbiAgICB0aGlzLnNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMud2F2ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13YXZlJykhO1xuICAgIHRoaXMuc3RyZWFrRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpITtcbiAgICB0aGlzLnNlYWxzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNlYWxzJykhO1xuICAgIHRoaXMubXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMucmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMudG9hc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSE7XG5cbiAgICB0aGlzLmJvb2tUaXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvb2stdGl0bGUnKSE7XG4gICAgdGhpcy5ib29rQXV0aG9yRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYm9vay1hdXRob3InKSE7XG4gICAgdGhpcy5jbHVlUGlsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsdWUtcGlsbCcpITtcbiAgICB0aGlzLmV4Y2VycHRCb2R5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhjZXJwdC1ib2R5JykhO1xuICAgIHRoaXMuY2x1ZU5vdGVzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2x1ZS1ub3RlcycpITtcbiAgICB0aGlzLmNhcmRIaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC1oaW50LXRleHQnKSE7XG5cbiAgICB0aGlzLnB3ckNhdEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwd3ItY2F0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5wd3JNYWduaWZ5QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3B3ci1tYWduaWZ5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5wd3JNYWduZXRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHdyLW1hZ25ldCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMucHdyQ2F0Q291bnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHdyLWNhdC1jb3VudCcpITtcbiAgICB0aGlzLnB3ck1hZ25pZnlDb3VudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwd3ItbWFnbmlmeS1jb3VudCcpITtcbiAgICB0aGlzLnB3ck1hZ25ldENvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3B3ci1tYWduZXQtY291bnQnKSE7XG5cbiAgICB0aGlzLnRpdGxlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtbW9kYWwnKSE7XG4gICAgdGhpcy5nYW1lb3Zlck1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW1vZGFsJykhO1xuICAgIHRoaXMuc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5wbGF5QWdhaW5CdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnRpdGxlQ29udHJvbHNDYXB0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWNhcHRpb24nKSE7XG5cbiAgICB0aGlzLnN1bVJhbmtFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXJhbmsnKSE7XG4gICAgdGhpcy5zdW1TY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zY29yZScpITtcbiAgICB0aGlzLnN1bUJlc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYmVzdCcpITtcbiAgICB0aGlzLnN1bVNoZWx2ZWRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2hlbHZlZCcpITtcbiAgICB0aGlzLnN1bVN0cmVha0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zdHJlYWsnKSE7XG5cbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLmFwcGx5RGV2aWNlQ29weSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseURldmljZUNvcHkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaXNDb2Fyc2VQb2ludGVyKSB7XG4gICAgICB0aGlzLnRpdGxlQ29udHJvbHNDYXB0aW9uLnRleHRDb250ZW50ID1cbiAgICAgICAgJ1RhcCBnZW5yZSBzaGVsdmVzIG9yIGRyYWcgYm9va3MgdG8gcm91dGUgXHUwMEI3IFRhcCBjbHVlIHBocmFzZXMgdG8gaGlnaGxpZ2h0JztcbiAgICAgIHRoaXMuY2FyZEhpbnRFbC50ZXh0Q29udGVudCA9ICdUYXAgY2x1ZXMgdG8gaGlnaGxpZ2h0IFx1MDBCNyBUYXAgYSBzaGVsZiB0byByb3V0ZSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9sc0NhcHRpb24udGV4dENvbnRlbnQgPVxuICAgICAgICAnQ2xpY2sgc2hlbHZlcyBvciBwcmVzcyAxXHUyMDEzNiB0byByb3V0ZSBcdTAwQjcgRHJhZyBib29rcyBkaXJlY3RseSBcdTAwQjcgUS9XL0UgZm9yIFBvd2VyLVVwcyc7XG4gICAgICB0aGlzLmNhcmRIaW50RWwudGV4dENvbnRlbnQgPSAnQ2xpY2sgY2x1ZSBwaHJhc2VzICgrYm9udXMpIFx1MDBCNyBQcmVzcyAxXHUyMDEzNiBvciBjbGljayBhIHNoZWxmJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgnc3RhcnQnKSk7XG4gICAgdGhpcy5wbGF5QWdhaW5CdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmVtaXQoJ3Jlc3RhcnQnKSk7XG4gICAgdGhpcy5yZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbWl0KCdyZXN0YXJ0JykpO1xuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgndG9nZ2xlTXV0ZScpKTtcblxuICAgIHRoaXMucHdyQ2F0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5lbWl0KCdwb3dlclVwJywgJ2NhdCcpKTtcbiAgICB0aGlzLnB3ck1hZ25pZnlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmVtaXQoJ3Bvd2VyVXAnLCAnbWFnbmlmeScpKTtcbiAgICB0aGlzLnB3ck1hZ25ldEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuZW1pdCgncG93ZXJVcCcsICdtYWduZXQnKSk7XG5cbiAgICAvLyBBbHNvIGFsbG93IHRhcHBpbmcgYW55d2hlcmUgb24gdGhlIHRpdGxlIGJhY2tkcm9wIHRvIHN0YXJ0XG4gICAgdGhpcy50aXRsZU1vZGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy50aXRsZU1vZGFsKSB7XG4gICAgICAgIHRoaXMuZW1pdCgnc3RhcnQnKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZExhYmVsKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnU291bmQ6IE9mZicgOiAnU291bmQ6IE9uJztcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBraW5kOiAnaW5mbycgfCAnc3VjY2VzcycgfCAnZXJyb3InID0gJ2luZm8nLCBkdXJhdGlvbk1zID0gMjEwMCk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RFbC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTmFtZSA9IGB0b2FzdC1iYW5uZXIgdmlzaWJsZSAke2tpbmQgPT09ICdpbmZvJyA/ICcnIDoga2luZH1gO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMudG9hc3RUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHNuYXA6IEh1ZFNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICBjb25zdCBpc1RpdGxlID0gc25hcC5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3QgaXNHYW1lT3ZlciA9IHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInO1xuXG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgndmlzaWJsZScsIGlzUGxheWluZyk7XG4gICAgdGhpcy5kZXNrQ29sdW1uLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBpc1BsYXlpbmcpO1xuICAgIHRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5nYW1lb3Zlck1vZGFsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc0dhbWVPdmVyKTtcblxuICAgIHRoaXMuc2NvcmVFbC50ZXh0Q29udGVudCA9IHNuYXAuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLndhdmVFbC50ZXh0Q29udGVudCA9IGAke3NuYXAud2F2ZX1gO1xuICAgIHRoaXMuc3RyZWFrRWwudGV4dENvbnRlbnQgPSBgeCR7c25hcC5tdWx0aXBsaWVyfSBTdHJlYWsgKCR7c25hcC5zdHJlYWt9KWA7XG4gICAgdGhpcy5zdHJlYWtFbC5jbGFzc0xpc3QudG9nZ2xlKCdob3QnLCBzbmFwLm11bHRpcGxpZXIgPj0gMyk7XG5cbiAgICAvLyBDdXJhdG9yIFNlYWxzIChsaXZlcylcbiAgICBpZiAodGhpcy5zZWFsc0VsLmNoaWxkRWxlbWVudENvdW50ICE9PSBzbmFwLm1heExpdmVzKSB7XG4gICAgICB0aGlzLnNlYWxzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNuYXAubWF4TGl2ZXM7IGkrKykge1xuICAgICAgICBjb25zdCBwaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIHBpcC5jbGFzc05hbWUgPSAnc2VhbC1waXAnO1xuICAgICAgICB0aGlzLnNlYWxzRWwuYXBwZW5kQ2hpbGQocGlwKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzbmFwLm1heExpdmVzOyBpKyspIHtcbiAgICAgIGNvbnN0IHBpcCA9IHRoaXMuc2VhbHNFbC5jaGlsZHJlbltpXTtcbiAgICAgIGlmIChwaXApIHtcbiAgICAgICAgcGlwLmNsYXNzTGlzdC50b2dnbGUoJ2xvc3QnLCBpID49IHNuYXAubGl2ZXMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBvd2VyLXVwc1xuICAgIHRoaXMucHdyQ2F0Q291bnQudGV4dENvbnRlbnQgPVxuICAgICAgc25hcC5wb3dlclVwcy5jYXRBY3RpdmVTZWNvbmRzID4gMFxuICAgICAgICA/IGAke01hdGguY2VpbChzbmFwLnBvd2VyVXBzLmNhdEFjdGl2ZVNlY29uZHMpfXNgXG4gICAgICAgIDogYCR7c25hcC5wb3dlclVwcy5jYXR9YDtcbiAgICB0aGlzLnB3ckNhdEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnBvd2VyVXBzLmNhdEFjdGl2ZVNlY29uZHMgPiAwKTtcbiAgICB0aGlzLnB3ckNhdEJ0bi5kaXNhYmxlZCA9IHNuYXAucG93ZXJVcHMuY2F0IDw9IDAgJiYgc25hcC5wb3dlclVwcy5jYXRBY3RpdmVTZWNvbmRzIDw9IDA7XG5cbiAgICB0aGlzLnB3ck1hZ25pZnlDb3VudC50ZXh0Q29udGVudCA9IGAke3NuYXAucG93ZXJVcHMubWFnbmlmeX1gO1xuICAgIHRoaXMucHdyTWFnbmlmeUJ0bi5kaXNhYmxlZCA9XG4gICAgICBzbmFwLnBvd2VyVXBzLm1hZ25pZnkgPD0gMCB8fCAhc25hcC5hY3RpdmVCb29rIHx8IHNuYXAuYWN0aXZlQm9vay5tYWduaWZpZWQ7XG5cbiAgICB0aGlzLnB3ck1hZ25ldENvdW50LnRleHRDb250ZW50ID0gYCR7c25hcC5wb3dlclVwcy5tYWduZXR9YDtcbiAgICB0aGlzLnB3ck1hZ25ldEJ0bi5kaXNhYmxlZCA9IHNuYXAucG93ZXJVcHMubWFnbmV0IDw9IDAgfHwgc25hcC5xdWV1ZUNvdW50IDw9IDA7XG5cbiAgICAvLyBSZW5kZXIgYWN0aXZlIGJvb2sgZXhjZXJwdCBvbmx5IHdoZW4gaXRzIGluc3BlY3Rpb24gc3RhdGUgY2hhbmdlc1xuICAgIHRoaXMucmVuZGVyQm9va0luc3BlY3Rpb24oc25hcC5hY3RpdmVCb29rLCBzbmFwLnBhdXNlTG9ja1NlY29uZHMgPiAwKTtcblxuICAgIC8vIEdhbWUgT3ZlciBzdW1tYXJ5XG4gICAgaWYgKGlzR2FtZU92ZXIpIHtcbiAgICAgIHRoaXMuc3VtU2NvcmVFbC50ZXh0Q29udGVudCA9IHNuYXAuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICAgIHRoaXMuc3VtQmVzdEVsLnRleHRDb250ZW50ID0gc25hcC5iZXN0U2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICAgIHRoaXMuc3VtU2hlbHZlZEVsLnRleHRDb250ZW50ID0gYCR7c25hcC5zaGVsdmVkQ291bnR9YDtcbiAgICAgIHRoaXMuc3VtU3RyZWFrRWwudGV4dENvbnRlbnQgPSBgeCR7TWF0aC5taW4oNSwgMSArIE1hdGguZmxvb3Ioc25hcC5iZXN0U3RyZWFrIC8gMykpfSAoJHtzbmFwLmJlc3RTdHJlYWt9KWA7XG4gICAgICBpZiAoc25hcC5zaGVsdmVkQ291bnQgPj0gMjApIHtcbiAgICAgICAgdGhpcy5zdW1SYW5rRWwudGV4dENvbnRlbnQgPSAnTWFzdGVyIExpdGVyYXJ5IEN1cmF0b3IhIEV2ZXJ5IHdpbmcgb2YgdGhlIGJvb2tzaG9wIHNoaW5lcy4nO1xuICAgICAgfSBlbHNlIGlmIChzbmFwLnNoZWx2ZWRDb3VudCA+PSAxMCkge1xuICAgICAgICB0aGlzLnN1bVJhbmtFbC50ZXh0Q29udGVudCA9ICdTZWFzb25lZCBCb29rc2VsbGVyISBTaGFycCBleWUgZm9yIHN1YnRsZSBnZW5yZSBjbHVlcy4nO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdW1SYW5rRWwudGV4dENvbnRlbnQgPSAnQXBwcmVudGljZSBDdXJhdG9yISBTcG90IHRoZSBzaWduYXR1cmUgY2x1ZXMgYW5kIGJ1aWxkIHlvdXIgc3RyZWFrLic7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCb29rSW5zcGVjdGlvbihib29rOiBBY3RpdmVCb29rSW5zcGVjdGlvbiB8IG51bGwsIGlzUGF1c2VkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qga2V5ID0gYm9va1xuICAgICAgPyBgJHtib29rLmluc3RhbmNlSWR9OiR7Ym9vay5mb3VuZENsdWVJZHMuam9pbignLCcpfToke2Jvb2suaGl0UmVkSGVycmluZ0lkcy5qb2luKCcsJyl9OiR7Ym9vay5tYWduaWZpZWQgPyAxIDogMH06JHtpc1BhdXNlZCA/IDEgOiAwfWBcbiAgICAgIDogJ2VtcHR5JztcblxuICAgIGlmIChrZXkgPT09IHRoaXMubGFzdFJlbmRlcmVkQm9va0tleSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFJlbmRlcmVkQm9va0tleSA9IGtleTtcblxuICAgIGlmICghYm9vaykge1xuICAgICAgdGhpcy5ib29rVGl0bGVFbC50ZXh0Q29udGVudCA9ICdBd2FpdGluZyBWb2x1bWUuLi4nO1xuICAgICAgdGhpcy5ib29rQXV0aG9yRWwudGV4dENvbnRlbnQgPSAnTmV4dCBib29rIGFycml2aW5nIG9uIHRoZSBicmFzcyByYWlsJztcbiAgICAgIHRoaXMuY2x1ZVBpbGxFbC50ZXh0Q29udGVudCA9ICdDbHVlcyAwLzAnO1xuICAgICAgdGhpcy5jbHVlUGlsbEVsLmNsYXNzTmFtZSA9ICdjbHVlLXBpbGwnO1xuICAgICAgdGhpcy5leGNlcnB0Qm9keUVsLmlubmVySFRNTCA9XG4gICAgICAgICc8ZGl2IGNsYXNzPVwiZXhjZXJwdC1lbXB0eVwiPk5leHQgdm9sdW1lIGdsaWRpbmcgb250byB0aGUgc29ydGluZyBnYXRlLi4uPC9kaXY+JztcbiAgICAgIHRoaXMuY2x1ZU5vdGVzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgeyBlbnRyeSwgZm91bmRDbHVlSWRzLCBoaXRSZWRIZXJyaW5nSWRzLCBtYWduaWZpZWQgfSA9IGJvb2s7XG4gICAgY29uc3QgdHJ1ZUNsdWVzID0gZW50cnkuY2x1ZXMuZmlsdGVyKChjKSA9PiAhYy5pc1JlZEhlcnJpbmcpO1xuICAgIGNvbnN0IGhhc1JlZEhlcnJpbmcgPSBlbnRyeS5jbHVlcy5zb21lKChjKSA9PiBjLmlzUmVkSGVycmluZyk7XG5cbiAgICB0aGlzLmJvb2tUaXRsZUVsLnRleHRDb250ZW50ID0gZW50cnkudGl0bGU7XG4gICAgdGhpcy5ib29rQXV0aG9yRWwudGV4dENvbnRlbnQgPSBgYnkgJHtlbnRyeS5hdXRob3J9YDtcblxuICAgIGlmIChoYXNSZWRIZXJyaW5nICYmICFtYWduaWZpZWQpIHtcbiAgICAgIHRoaXMuY2x1ZVBpbGxFbC50ZXh0Q29udGVudCA9IGBUcmlja3kgXHUwMEI3ICR7Zm91bmRDbHVlSWRzLmxlbmd0aH0vJHt0cnVlQ2x1ZXMubGVuZ3RofWA7XG4gICAgICB0aGlzLmNsdWVQaWxsRWwuY2xhc3NOYW1lID0gJ2NsdWUtcGlsbCB0cmlja3knO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNsdWVQaWxsRWwudGV4dENvbnRlbnQgPSBgQ2x1ZXMgJHtmb3VuZENsdWVJZHMubGVuZ3RofS8ke3RydWVDbHVlcy5sZW5ndGh9YDtcbiAgICAgIHRoaXMuY2x1ZVBpbGxFbC5jbGFzc05hbWUgPSAnY2x1ZS1waWxsJztcbiAgICB9XG5cbiAgICAvLyBCdWlsZCBjbGlja2FibGUgZXhjZXJwdCBzZWdtZW50c1xuICAgIGNvbnN0IHRleHQgPSBlbnRyeS5leGNlcnB0O1xuICAgIHR5cGUgU3Bhbk1hdGNoID0geyBzdGFydDogbnVtYmVyOyBlbmQ6IG51bWJlcjsgY2x1ZUlkOiBzdHJpbmc7IGlzUmVkSGVycmluZzogYm9vbGVhbiB9O1xuICAgIGNvbnN0IG1hdGNoZXM6IFNwYW5NYXRjaFtdID0gW107XG4gICAgZm9yIChjb25zdCBjbHVlIG9mIGVudHJ5LmNsdWVzKSB7XG4gICAgICBjb25zdCBpZHggPSB0ZXh0LmluZGV4T2YoY2x1ZS5waHJhc2UpO1xuICAgICAgaWYgKGlkeCAhPT0gLTEpIHtcbiAgICAgICAgbWF0Y2hlcy5wdXNoKHtcbiAgICAgICAgICBzdGFydDogaWR4LFxuICAgICAgICAgIGVuZDogaWR4ICsgY2x1ZS5waHJhc2UubGVuZ3RoLFxuICAgICAgICAgIGNsdWVJZDogY2x1ZS5pZCxcbiAgICAgICAgICBpc1JlZEhlcnJpbmc6IEJvb2xlYW4oY2x1ZS5pc1JlZEhlcnJpbmcpLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgbWF0Y2hlcy5zb3J0KChhLCBiKSA9PiBhLnN0YXJ0IC0gYi5zdGFydCk7XG5cbiAgICB0aGlzLmV4Y2VycHRCb2R5RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgbGV0IGN1cnNvciA9IDA7XG4gICAgZm9yIChjb25zdCBtIG9mIG1hdGNoZXMpIHtcbiAgICAgIGlmIChtLnN0YXJ0IDwgY3Vyc29yKSBjb250aW51ZTsgLy8gc2tpcCBvdmVybGFwXG4gICAgICBpZiAobS5zdGFydCA+IGN1cnNvcikge1xuICAgICAgICB0aGlzLmV4Y2VycHRCb2R5RWwuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUodGV4dC5zbGljZShjdXJzb3IsIG0uc3RhcnQpKSk7XG4gICAgICB9XG4gICAgICBjb25zdCBzcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgc3Bhbi5jbGFzc05hbWUgPSAnY2x1ZS1waHJhc2UnO1xuICAgICAgc3Bhbi50ZXh0Q29udGVudCA9IHRleHQuc2xpY2UobS5zdGFydCwgbS5lbmQpO1xuXG4gICAgICBjb25zdCBpc0ZvdW5kID0gZm91bmRDbHVlSWRzLmluY2x1ZGVzKG0uY2x1ZUlkKTtcbiAgICAgIGNvbnN0IGlzSGl0SGVycmluZyA9IGhpdFJlZEhlcnJpbmdJZHMuaW5jbHVkZXMobS5jbHVlSWQpO1xuXG4gICAgICBpZiAoaXNGb3VuZCkge1xuICAgICAgICBzcGFuLmNsYXNzTGlzdC5hZGQoJ2ZvdW5kJyk7XG4gICAgICB9IGVsc2UgaWYgKGlzSGl0SGVycmluZykge1xuICAgICAgICBzcGFuLmNsYXNzTGlzdC5hZGQoJ3JlZC1oZXJyaW5nLWhpdCcpO1xuICAgICAgfSBlbHNlIGlmIChtYWduaWZpZWQgJiYgbS5pc1JlZEhlcnJpbmcpIHtcbiAgICAgICAgc3Bhbi5jbGFzc0xpc3QuYWRkKCdyZWQtaGVycmluZy1kaW1tZWQnKTtcbiAgICAgIH1cblxuICAgICAgc3Bhbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChldikgPT4ge1xuICAgICAgICBldi5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy5lbWl0KCdjbHVlQ2xpY2snLCBtLmNsdWVJZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZXhjZXJwdEJvZHlFbC5hcHBlbmRDaGlsZChzcGFuKTtcbiAgICAgIGN1cnNvciA9IG0uZW5kO1xuICAgIH1cbiAgICBpZiAoY3Vyc29yIDwgdGV4dC5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZXhjZXJwdEJvZHlFbC5hcHBlbmRDaGlsZChkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZSh0ZXh0LnNsaWNlKGN1cnNvcikpKTtcbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgZGlzY292ZXJlZCBjbHVlIHRhZ3NcbiAgICB0aGlzLmNsdWVOb3Rlc0VsLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgY2x1ZSBvZiBlbnRyeS5jbHVlcykge1xuICAgICAgaWYgKGZvdW5kQ2x1ZUlkcy5pbmNsdWRlcyhjbHVlLmlkKSkge1xuICAgICAgICBjb25zdCB0YWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIHRhZy5jbGFzc05hbWUgPSAnY2x1ZS10YWcnO1xuICAgICAgICB0YWcudGV4dENvbnRlbnQgPSBgXHUyNzI2ICR7Y2x1ZS5sYWJlbH1gO1xuICAgICAgICB0aGlzLmNsdWVOb3Rlc0VsLmFwcGVuZENoaWxkKHRhZyk7XG4gICAgICB9IGVsc2UgaWYgKGhpdFJlZEhlcnJpbmdJZHMuaW5jbHVkZXMoY2x1ZS5pZCkpIHtcbiAgICAgICAgY29uc3QgdGFnID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICB0YWcuY2xhc3NOYW1lID0gJ2NsdWUtdGFnIGhlcnJpbmcnO1xuICAgICAgICB0YWcudGV4dENvbnRlbnQgPSBgXHUyNzE1ICR7Y2x1ZS5sYWJlbH1gO1xuICAgICAgICB0aGlzLmNsdWVOb3Rlc0VsLmFwcGVuZENoaWxkKHRhZyk7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICh0aGlzLmNsdWVOb3Rlc0VsLmNoaWxkRWxlbWVudENvdW50ID09PSAwICYmIGlzUGF1c2VkKSB7XG4gICAgICBjb25zdCB0YWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB0YWcuY2xhc3NOYW1lID0gJ2NsdWUtdGFnIGhlcnJpbmcnO1xuICAgICAgdGFnLnRleHRDb250ZW50ID0gJ0dhdGUgcmVzZXR0aW5nLi4uJztcbiAgICAgIHRoaXMuY2x1ZU5vdGVzRWwuYXBwZW5kQ2hpbGQodGFnKTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEdBQUcsUUFBUTtBQUUzRCxlQUFPO0FBQUEsTUFDVDtBQVNBLGVBQVMsV0FBVyxTQUFTLEtBQUs7QUFDaEMsWUFBSSxFQUFFLFFBQVEsaUJBQWlCLEVBQUcsU0FBUSxVQUFVLElBQUksT0FBTztBQUFBLFlBQzFELFFBQU8sUUFBUSxRQUFRLEdBQUc7QUFBQSxNQUNqQztBQVNBLGVBQVNBLGdCQUFlO0FBQ3RCLGFBQUssVUFBVSxJQUFJLE9BQU87QUFDMUIsYUFBSyxlQUFlO0FBQUEsTUFDdEI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsYUFBYSxTQUFTLGFBQWE7QUFDeEQsWUFBSSxRQUFRLENBQUMsR0FDVCxRQUNBO0FBRUosWUFBSSxLQUFLLGlCQUFpQixFQUFHLFFBQU87QUFFcEMsYUFBSyxRQUFTLFNBQVMsS0FBSyxTQUFVO0FBQ3BDLGNBQUksSUFBSSxLQUFLLFFBQVEsSUFBSSxFQUFHLE9BQU0sS0FBSyxTQUFTLEtBQUssTUFBTSxDQUFDLElBQUksSUFBSTtBQUFBLFFBQ3RFO0FBRUEsWUFBSSxPQUFPLHVCQUF1QjtBQUNoQyxpQkFBTyxNQUFNLE9BQU8sT0FBTyxzQkFBc0IsTUFBTSxDQUFDO0FBQUEsUUFDMUQ7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVNBLE1BQUFBLGNBQWEsVUFBVSxZQUFZLFNBQVMsVUFBVSxPQUFPO0FBQzNELFlBQUksTUFBTSxTQUFTLFNBQVMsUUFBUSxPQUNoQyxXQUFXLEtBQUssUUFBUSxHQUFHO0FBRS9CLFlBQUksQ0FBQyxTQUFVLFFBQU8sQ0FBQztBQUN2QixZQUFJLFNBQVMsR0FBSSxRQUFPLENBQUMsU0FBUyxFQUFFO0FBRXBDLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsUUFBUSxLQUFLLElBQUksTUFBTSxDQUFDLEdBQUcsSUFBSSxHQUFHLEtBQUs7QUFDbEUsYUFBRyxDQUFDLElBQUksU0FBUyxDQUFDLEVBQUU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLGdCQUFnQixTQUFTLGNBQWMsT0FBTztBQUNuRSxZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVEsT0FDaEMsWUFBWSxLQUFLLFFBQVEsR0FBRztBQUVoQyxZQUFJLENBQUMsVUFBVyxRQUFPO0FBQ3ZCLFlBQUksVUFBVSxHQUFJLFFBQU87QUFDekIsZUFBTyxVQUFVO0FBQUEsTUFDbkI7QUFTQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLElBQUksSUFBSSxJQUFJLElBQUk7QUFDckUsWUFBSSxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxLQUFLLFFBQVEsR0FBRyxFQUFHLFFBQU87QUFFL0IsWUFBSSxZQUFZLEtBQUssUUFBUSxHQUFHLEdBQzVCLE1BQU0sVUFBVSxRQUNoQixNQUNBO0FBRUosWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FBSSxVQUFVLEtBQU0sTUFBSyxlQUFlLE9BQU8sVUFBVSxJQUFJLFFBQVcsSUFBSTtBQUU1RSxrQkFBUSxLQUFLO0FBQUEsWUFDWCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxPQUFPLEdBQUc7QUFBQSxZQUNyRCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLEVBQUUsR0FBRztBQUFBLFlBQ3pELEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUM3RCxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxZQUNqRSxLQUFLO0FBQUcscUJBQU8sVUFBVSxHQUFHLEtBQUssVUFBVSxTQUFTLElBQUksSUFBSSxJQUFJLEVBQUUsR0FBRztBQUFBLFlBQ3JFLEtBQUs7QUFBRyxxQkFBTyxVQUFVLEdBQUcsS0FBSyxVQUFVLFNBQVMsSUFBSSxJQUFJLElBQUksSUFBSSxFQUFFLEdBQUc7QUFBQSxVQUMzRTtBQUVBLGVBQUssSUFBSSxHQUFHLE9BQU8sSUFBSSxNQUFNLE1BQUssQ0FBQyxHQUFHLElBQUksS0FBSyxLQUFLO0FBQ2xELGlCQUFLLElBQUksQ0FBQyxJQUFJLFVBQVUsQ0FBQztBQUFBLFVBQzNCO0FBRUEsb0JBQVUsR0FBRyxNQUFNLFVBQVUsU0FBUyxJQUFJO0FBQUEsUUFDNUMsT0FBTztBQUNMLGNBQUksU0FBUyxVQUFVLFFBQ25CO0FBRUosZUFBSyxJQUFJLEdBQUcsSUFBSSxRQUFRLEtBQUs7QUFDM0IsZ0JBQUksVUFBVSxDQUFDLEVBQUUsS0FBTSxNQUFLLGVBQWUsT0FBTyxVQUFVLENBQUMsRUFBRSxJQUFJLFFBQVcsSUFBSTtBQUVsRixvQkFBUSxLQUFLO0FBQUEsY0FDWCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxPQUFPO0FBQUc7QUFBQSxjQUNwRCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFBRztBQUFBLGNBQ3hELEtBQUs7QUFBRywwQkFBVSxDQUFDLEVBQUUsR0FBRyxLQUFLLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUM1RCxLQUFLO0FBQUcsMEJBQVUsQ0FBQyxFQUFFLEdBQUcsS0FBSyxVQUFVLENBQUMsRUFBRSxTQUFTLElBQUksSUFBSSxFQUFFO0FBQUc7QUFBQSxjQUNoRTtBQUNFLG9CQUFJLENBQUMsS0FBTSxNQUFLLElBQUksR0FBRyxPQUFPLElBQUksTUFBTSxNQUFLLENBQUMsR0FBRyxJQUFJLEtBQUssS0FBSztBQUM3RCx1QkFBSyxJQUFJLENBQUMsSUFBSSxVQUFVLENBQUM7QUFBQSxnQkFDM0I7QUFFQSwwQkFBVSxDQUFDLEVBQUUsR0FBRyxNQUFNLFVBQVUsQ0FBQyxFQUFFLFNBQVMsSUFBSTtBQUFBLFlBQ3BEO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFFQSxlQUFPO0FBQUEsTUFDVDtBQVdBLE1BQUFBLGNBQWEsVUFBVSxLQUFLLFNBQVMsR0FBRyxPQUFPLElBQUksU0FBUztBQUMxRCxlQUFPLFlBQVksTUFBTSxPQUFPLElBQUksU0FBUyxLQUFLO0FBQUEsTUFDcEQ7QUFXQSxNQUFBQSxjQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssT0FBTyxJQUFJLFNBQVM7QUFDOUQsZUFBTyxZQUFZLE1BQU0sT0FBTyxJQUFJLFNBQVMsSUFBSTtBQUFBLE1BQ25EO0FBWUEsTUFBQUEsY0FBYSxVQUFVLGlCQUFpQixTQUFTLGVBQWUsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN4RixZQUFJLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLEtBQUssUUFBUSxHQUFHLEVBQUcsUUFBTztBQUMvQixZQUFJLENBQUMsSUFBSTtBQUNQLHFCQUFXLE1BQU0sR0FBRztBQUNwQixpQkFBTztBQUFBLFFBQ1Q7QUFFQSxZQUFJLFlBQVksS0FBSyxRQUFRLEdBQUc7QUFFaEMsWUFBSSxVQUFVLElBQUk7QUFDaEIsY0FDRSxVQUFVLE9BQU8sT0FDaEIsQ0FBQyxRQUFRLFVBQVUsVUFDbkIsQ0FBQyxXQUFXLFVBQVUsWUFBWSxVQUNuQztBQUNBLHVCQUFXLE1BQU0sR0FBRztBQUFBLFVBQ3RCO0FBQUEsUUFDRixPQUFPO0FBQ0wsbUJBQVMsSUFBSSxHQUFHLFNBQVMsQ0FBQyxHQUFHLFNBQVMsVUFBVSxRQUFRLElBQUksUUFBUSxLQUFLO0FBQ3ZFLGdCQUNFLFVBQVUsQ0FBQyxFQUFFLE9BQU8sTUFDbkIsUUFBUSxDQUFDLFVBQVUsQ0FBQyxFQUFFLFFBQ3RCLFdBQVcsVUFBVSxDQUFDLEVBQUUsWUFBWSxTQUNyQztBQUNBLHFCQUFPLEtBQUssVUFBVSxDQUFDLENBQUM7QUFBQSxZQUMxQjtBQUFBLFVBQ0Y7QUFLQSxjQUFJLE9BQU8sT0FBUSxNQUFLLFFBQVEsR0FBRyxJQUFJLE9BQU8sV0FBVyxJQUFJLE9BQU8sQ0FBQyxJQUFJO0FBQUEsY0FDcEUsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUMzQjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBU0EsTUFBQUEsY0FBYSxVQUFVLHFCQUFxQixTQUFTLG1CQUFtQixPQUFPO0FBQzdFLFlBQUk7QUFFSixZQUFJLE9BQU87QUFDVCxnQkFBTSxTQUFTLFNBQVMsUUFBUTtBQUNoQyxjQUFJLEtBQUssUUFBUSxHQUFHLEVBQUcsWUFBVyxNQUFNLEdBQUc7QUFBQSxRQUM3QyxPQUFPO0FBQ0wsZUFBSyxVQUFVLElBQUksT0FBTztBQUMxQixlQUFLLGVBQWU7QUFBQSxRQUN0QjtBQUVBLGVBQU87QUFBQSxNQUNUO0FBS0EsTUFBQUEsY0FBYSxVQUFVLE1BQU1BLGNBQWEsVUFBVTtBQUNwRCxNQUFBQSxjQUFhLFVBQVUsY0FBY0EsY0FBYSxVQUFVO0FBSzVELE1BQUFBLGNBQWEsV0FBVztBQUt4QixNQUFBQSxjQUFhLGVBQWVBO0FBSzVCLFVBQUksZ0JBQWdCLE9BQU8sUUFBUTtBQUNqQyxlQUFPLFVBQVVBO0FBQUEsTUFDbkI7QUFBQTtBQUFBOzs7QUMvVUEsTUFBQUMsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUO0FBb0JBLFdBQVMsNkJBQ1AsTUFDQSxTQUNNO0FBQ04sUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2Ysd0JBQWtCLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDckMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsaUJBQVcsQ0FBQyxHQUFHLENBQUMsS0FBSyxPQUFPLFFBQVEsSUFBK0IsR0FBRztBQUNwRSxZQUFJLE1BQU0sT0FBVyxtQkFBa0IsR0FBRyxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLHNCQUNiLE1BQ0EsU0FDZTtBQUNmLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLFlBQU0sVUFBVSxRQUFRLEtBQUssSUFBSTtBQUFBLElBQ25DLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELFlBQU0sUUFBUTtBQUFBLFFBQ1osT0FBTyxRQUFRLElBQStCLEVBQzNDLE9BQU8sQ0FBQyxDQUFDLEVBQUUsQ0FBQyxNQUFNLE1BQU0sTUFBUyxFQUNqQyxJQUFJLENBQUMsQ0FBQyxHQUFHLENBQUMsTUFBTSxVQUFVLEdBQUcsQ0FBQyxDQUFDO0FBQUEsTUFDcEM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQU9PLFdBQVMsaUJBQ2QsVUFDQSxVQUEyQixDQUFDLEdBQ2hCO0FBQ1osVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsY0FBYyxDQUFDLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUN6RCxhQUFPLFFBQVEsV0FBVyxPQUFPLFdBQVc7QUFDMUMsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLFlBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGdCQUFNLHNCQUFzQixNQUFNLE9BQU87QUFDekMsaUJBQU87QUFBQSxRQUNUO0FBSUEscUNBQTZCLE1BQU0sT0FBTztBQUMxQyxlQUFPO0FBQUEsTUFDVCxHQUFHLE9BQU87QUFBQSxJQUNaO0FBRUEsUUFBSSxXQUFXO0FBQ2YsVUFBTSxNQUFNLE9BQU8sV0FBbUI7QUFDcEMsVUFBSSxTQUFVO0FBQ2QsVUFBSTtBQUNGLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxjQUFNLHNCQUFzQixNQUFNLE9BQU87QUFBQSxNQUMzQyxTQUFTLE9BQU87QUFDZCxnQkFBUSxNQUFNLHdCQUF3QixLQUFLO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sZUFBZSxFQUFDLFFBQVEsTUFBTSxPQUFNO0FBQzFDLFVBQU0sTUFBTyxXQUFxQztBQUNsRCxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsU0FBSztBQUFBLE1BQ0g7QUFBQSxNQUNBLE1BQU07QUFDSixZQUFJLEtBQUssb0JBQW9CLFNBQVUsTUFBSyxJQUFJLGtCQUFrQjtBQUFBLE1BQ3BFO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFDQSxTQUFLLGlCQUFpQixZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxZQUFZO0FBRTFFLFVBQU0sY0FBYyxRQUFRLGNBQWM7QUFDMUMsUUFBSSxRQUErQztBQUNuRCxRQUFJLE9BQU8sU0FBUyxXQUFXLEtBQUssY0FBYyxHQUFHO0FBQ25ELFlBQU0sWUFBWSxLQUFLLElBQUksS0FBTSxXQUFXO0FBQzVDLGNBQVEsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsU0FBUztBQUFBLElBQzNEO0FBRUEsV0FBTyxNQUFNO0FBQ1gsaUJBQVc7QUFDWCxZQUFNLE1BQU07QUFDWixVQUFJLFVBQVUsS0FBTSxlQUFjLEtBQUs7QUFBQSxJQUN6QztBQUFBLEVBQ0Y7OztBQ3ZNQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMvYUEsTUFBTSxXQUFtQztBQUFBLElBQ3ZDLE1BQU07QUFBQSxJQUNOLFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxJQUNYLFlBQVk7QUFBQSxJQUNaLFVBQVU7QUFBQSxJQUNWLFFBQVE7QUFBQSxJQUNSLE9BQU87QUFBQSxJQUNQLFFBQVE7QUFBQSxJQUNSLGFBQWE7QUFBQSxFQUNmO0FBRUEsTUFBTSxVQUFVO0FBRVQsTUFBTSxnQkFBTixNQUFvQjtBQUFBLElBQ2pCO0FBQUEsSUFDQSxTQUFTO0FBQUEsSUFDVCxhQUFhO0FBQUEsSUFFckIsY0FBYztBQUNaLFdBQUssUUFBUSxZQUFZO0FBQUEsUUFDdkIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsUUFDaEIsb0JBQW9CO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLE1BQWEsVUFBeUI7QUFDcEMsVUFBSSxLQUFLLE9BQVE7QUFDakIsV0FBSyxTQUFTO0FBQ2QsWUFBTSxLQUFLLE1BQU0sS0FBSztBQUFBLFFBQ3BCLEtBQUs7QUFBQSxRQUNMLEdBQUc7QUFBQSxNQUNMLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxvQkFBMEI7QUFDL0IsV0FBSyxNQUFNLE9BQU87QUFDbEIsVUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNyRTtBQUFBLElBQ0Y7QUFBQSxJQUVPLEtBQUssS0FBYSxNQUFrRTtBQUN6RixVQUFJLENBQUMsS0FBSyxPQUFRO0FBQ2xCLFdBQUssTUFBTSxRQUFRLEtBQUs7QUFBQSxRQUN0QixRQUFRLE1BQU0sVUFBVTtBQUFBLFFBQ3hCLE1BQU0sTUFBTSxRQUFRO0FBQUEsUUFDcEIsUUFBUSxNQUFNLFVBQVU7QUFBQSxNQUMxQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sYUFBc0I7QUFDM0IsWUFBTSxPQUFPLEtBQUssTUFBTSxXQUFXO0FBQ25DLFVBQUksQ0FBQyxRQUFRLENBQUMsS0FBSyxZQUFZO0FBQzdCLGFBQUssa0JBQWtCO0FBQUEsTUFDekI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sVUFBbUI7QUFDeEIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsSUFFTyxVQUFnQjtBQUNyQixXQUFLLE1BQU0sUUFBUTtBQUFBLElBQ3JCO0FBQUEsRUFDRjs7O0FDbEZBLHNCQUFtQjs7O0FDRVosTUFBTSxTQUF3QjtBQUFBLElBQ25DO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQSxNQUNMLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsS0FBSztBQUFBLE1BQ0wsS0FBSztBQUFBLE1BQ0wsVUFBVTtBQUFBLElBQ1o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxLQUFLO0FBQUEsTUFDTCxLQUFLO0FBQUEsTUFDTCxVQUFVO0FBQUEsSUFDWjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLEtBQUs7QUFBQSxNQUNMLEtBQUs7QUFBQSxNQUNMLFVBQVU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsS0FBSztBQUFBLE1BQ0wsS0FBSztBQUFBLE1BQ0wsVUFBVTtBQUFBLElBQ1o7QUFBQSxFQUNGO0FBRU8sTUFBTSxZQUEwQyxPQUFPO0FBQUEsSUFDNUQsT0FBTyxJQUFJLENBQUMsTUFBTSxDQUFDLEVBQUUsSUFBSSxDQUFDLENBQUM7QUFBQSxFQUM3QjtBQUVPLE1BQU0sZUFBNEI7QUFBQTtBQUFBLElBRXZDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLGdCQUFnQixPQUFPLG9CQUFvQjtBQUFBLFFBQy9ELEVBQUUsSUFBSSxNQUFNLFFBQVEsK0JBQStCLE9BQU8sc0JBQXNCO0FBQUEsTUFDbEY7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSx3QkFBd0IsT0FBTyx3QkFBd0I7QUFBQSxRQUMzRSxFQUFFLElBQUksTUFBTSxRQUFRLDZCQUE2QixPQUFPLHVCQUF1QjtBQUFBLE1BQ2pGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEsMkJBQTJCLE9BQU8sNEJBQTRCO0FBQUEsUUFDbEYsRUFBRSxJQUFJLE1BQU0sUUFBUSx5Q0FBeUMsT0FBTyxzQkFBc0I7QUFBQSxNQUM1RjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLG1CQUFtQixPQUFPLHlCQUF5QjtBQUFBLFFBQ3ZFLEVBQUUsSUFBSSxNQUFNLFFBQVEsNkNBQTZDLE9BQU8seUJBQXlCO0FBQUEsTUFDbkc7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE9BQU8sUUFBUSw2Q0FBNkMsT0FBTyw2QkFBNkIsY0FBYyxLQUFLO0FBQUEsUUFDekgsRUFBRSxJQUFJLE1BQU0sUUFBUSw2QkFBNkIsT0FBTywwQkFBMEI7QUFBQSxRQUNsRixFQUFFLElBQUksTUFBTSxRQUFRLDZCQUE2QixPQUFPLG9CQUFvQjtBQUFBLE1BQzlFO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGFBQWE7QUFBQSxNQUNiLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxPQUFPLFFBQVEsc0NBQXNDLE9BQU8sNEJBQTRCLGNBQWMsS0FBSztBQUFBLFFBQ2pILEVBQUUsSUFBSSxNQUFNLFFBQVEsb0NBQW9DLE9BQU8sd0JBQXdCO0FBQUEsUUFDdkYsRUFBRSxJQUFJLE1BQU0sUUFBUSxtREFBbUQsT0FBTyx1QkFBdUI7QUFBQSxNQUN2RztBQUFBLElBQ0Y7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEsb0JBQW9CLE9BQU8sbUJBQW1CO0FBQUEsUUFDbEUsRUFBRSxJQUFJLE1BQU0sUUFBUSxtQ0FBbUMsT0FBTyxxQkFBcUI7QUFBQSxNQUNyRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLDBDQUEwQyxPQUFPLHdCQUF3QjtBQUFBLFFBQzdGLEVBQUUsSUFBSSxNQUFNLFFBQVEsbURBQW1ELE9BQU8sb0JBQW9CO0FBQUEsTUFDcEc7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSwwQ0FBMEMsT0FBTywyQkFBMkI7QUFBQSxRQUNoRyxFQUFFLElBQUksTUFBTSxRQUFRLDRCQUE0QixPQUFPLHdCQUF3QjtBQUFBLE1BQ2pGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEsNEJBQTRCLE9BQU8saUJBQWlCO0FBQUEsUUFDeEUsRUFBRSxJQUFJLE1BQU0sUUFBUSxxQ0FBcUMsT0FBTyxrQkFBa0I7QUFBQSxNQUNwRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksT0FBTyxRQUFRLG9DQUFvQyxPQUFPLGdDQUFnQyxjQUFjLEtBQUs7QUFBQSxRQUNuSCxFQUFFLElBQUksTUFBTSxRQUFRLHdDQUF3QyxPQUFPLG1CQUFtQjtBQUFBLFFBQ3RGLEVBQUUsSUFBSSxNQUFNLFFBQVEsd0RBQXdELE9BQU8seUJBQXlCO0FBQUEsTUFDOUc7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE9BQU8sUUFBUSw2QkFBNkIsT0FBTywrQkFBK0IsY0FBYyxLQUFLO0FBQUEsUUFDM0csRUFBRSxJQUFJLE1BQU0sUUFBUSxvQ0FBb0MsT0FBTyxxQkFBcUI7QUFBQSxRQUNwRixFQUFFLElBQUksTUFBTSxRQUFRLDBDQUEwQyxPQUFPLGdCQUFnQjtBQUFBLE1BQ3ZGO0FBQUEsSUFDRjtBQUFBO0FBQUEsSUFHQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSx5Q0FBeUMsT0FBTyxlQUFlO0FBQUEsUUFDbkYsRUFBRSxJQUFJLE1BQU0sUUFBUSx5Q0FBeUMsT0FBTyx1QkFBdUI7QUFBQSxNQUM3RjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLGtFQUFrRSxPQUFPLDBCQUEwQjtBQUFBLFFBQ3ZILEVBQUUsSUFBSSxNQUFNLFFBQVEsMkRBQTJELE9BQU8seUJBQXlCO0FBQUEsTUFDakg7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSw2Q0FBNkMsT0FBTyxnQkFBZ0I7QUFBQSxRQUN4RixFQUFFLElBQUksTUFBTSxRQUFRLHFEQUFxRCxPQUFPLHdCQUF3QjtBQUFBLE1BQzFHO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEsK0NBQStDLE9BQU8sa0JBQWtCO0FBQUEsUUFDNUYsRUFBRSxJQUFJLE1BQU0sUUFBUSxvRUFBb0UsT0FBTyx5QkFBeUI7QUFBQSxNQUMxSDtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksT0FBTyxRQUFRLGdEQUFnRCxPQUFPLCtCQUErQixjQUFjLEtBQUs7QUFBQSxRQUM5SCxFQUFFLElBQUksTUFBTSxRQUFRLG9EQUFvRCxPQUFPLGdCQUFnQjtBQUFBLFFBQy9GLEVBQUUsSUFBSSxNQUFNLFFBQVEsb0NBQW9DLE9BQU8sc0JBQXNCO0FBQUEsTUFDdkY7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE9BQU8sUUFBUSwrQ0FBK0MsT0FBTyxnQ0FBZ0MsY0FBYyxLQUFLO0FBQUEsUUFDOUgsRUFBRSxJQUFJLE1BQU0sUUFBUSx1REFBdUQsT0FBTyxrQkFBa0I7QUFBQSxRQUNwRyxFQUFFLElBQUksTUFBTSxRQUFRLHVEQUF1RCxPQUFPLHVCQUF1QjtBQUFBLE1BQzNHO0FBQUEsSUFDRjtBQUFBO0FBQUEsSUFHQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSx1Q0FBdUMsT0FBTyxzQkFBc0I7QUFBQSxRQUN4RixFQUFFLElBQUksTUFBTSxRQUFRLG9DQUFvQyxPQUFPLHVCQUF1QjtBQUFBLE1BQ3hGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEsaURBQWlELE9BQU8sMkJBQTJCO0FBQUEsUUFDdkcsRUFBRSxJQUFJLE1BQU0sUUFBUSxvQ0FBb0MsT0FBTyxtQkFBbUI7QUFBQSxNQUNwRjtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLDJDQUEyQyxPQUFPLHdCQUF3QjtBQUFBLFFBQzlGLEVBQUUsSUFBSSxNQUFNLFFBQVEsNkRBQXdELE9BQU8sdUJBQXVCO0FBQUEsTUFDNUc7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSx5Q0FBeUMsT0FBTywwQkFBMEI7QUFBQSxRQUM5RixFQUFFLElBQUksTUFBTSxRQUFRLG1EQUFtRCxPQUFPLG1CQUFtQjtBQUFBLE1BQ25HO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGFBQWE7QUFBQSxNQUNiLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxPQUFPLFFBQVEsc0NBQXNDLE9BQU8sNkJBQTZCLGNBQWMsS0FBSztBQUFBLFFBQ2xILEVBQUUsSUFBSSxNQUFNLFFBQVEsNENBQTRDLE9BQU8saUJBQWlCO0FBQUEsUUFDeEYsRUFBRSxJQUFJLE1BQU0sUUFBUSw0REFBNEQsT0FBTywyQkFBMkI7QUFBQSxNQUNwSDtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksT0FBTyxRQUFRLG9EQUFvRCxPQUFPLDBCQUEwQixjQUFjLEtBQUs7QUFBQSxRQUM3SCxFQUFFLElBQUksTUFBTSxRQUFRLHdCQUF3QixPQUFPLGlCQUFpQjtBQUFBLFFBQ3BFLEVBQUUsSUFBSSxNQUFNLFFBQVEsZ0RBQWdELE9BQU8sd0JBQXdCO0FBQUEsTUFDckc7QUFBQSxJQUNGO0FBQUE7QUFBQSxJQUdBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLDJDQUEyQyxPQUFPLGtCQUFrQjtBQUFBLFFBQ3hGLEVBQUUsSUFBSSxNQUFNLFFBQVEsc0NBQW1DLE9BQU8seUJBQXlCO0FBQUEsTUFDekY7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSxrRUFBa0UsT0FBTyx5QkFBeUI7QUFBQSxRQUN0SCxFQUFFLElBQUksTUFBTSxRQUFRLDBCQUEwQixPQUFPLDBCQUEwQjtBQUFBLE1BQ2pGO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEsd0NBQXdDLE9BQU8saUJBQWlCO0FBQUEsUUFDcEYsRUFBRSxJQUFJLE1BQU0sUUFBUSwrQ0FBK0MsT0FBTyx1QkFBdUI7QUFBQSxNQUNuRztBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLHlEQUFvRCxPQUFPLGtCQUFrQjtBQUFBLFFBQ2pHLEVBQUUsSUFBSSxNQUFNLFFBQVEsd0RBQXdELE9BQU8seUJBQXlCO0FBQUEsTUFDOUc7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE9BQU8sUUFBUSx3Q0FBd0MsT0FBTyxpQ0FBaUMsY0FBYyxLQUFLO0FBQUEsUUFDeEgsRUFBRSxJQUFJLE1BQU0sUUFBUSxtREFBbUQsT0FBTyxpQkFBaUI7QUFBQSxRQUMvRixFQUFFLElBQUksTUFBTSxRQUFRLHVEQUF1RCxPQUFPLHdCQUF3QjtBQUFBLE1BQzVHO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLGFBQWE7QUFBQSxNQUNiLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxPQUFPLFFBQVEsd0NBQXdDLE9BQU8sK0JBQStCLGNBQWMsS0FBSztBQUFBLFFBQ3RILEVBQUUsSUFBSSxNQUFNLFFBQVEsaURBQWlELE9BQU8scUJBQXFCO0FBQUEsUUFDakcsRUFBRSxJQUFJLE1BQU0sUUFBUSx3REFBd0QsT0FBTyxtQkFBbUI7QUFBQSxNQUN4RztBQUFBLElBQ0Y7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEsNkNBQTZDLE9BQU8sd0JBQXdCO0FBQUEsUUFDaEcsRUFBRSxJQUFJLE1BQU0sUUFBUSx3Q0FBd0MsT0FBTyxnQ0FBZ0M7QUFBQSxNQUNyRztBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksTUFBTSxRQUFRLGtDQUFrQyxPQUFPLDRCQUE0QjtBQUFBLFFBQ3pGLEVBQUUsSUFBSSxNQUFNLFFBQVEsbUNBQW1DLE9BQU8sMkJBQTJCO0FBQUEsTUFDM0Y7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE1BQU0sUUFBUSxvQ0FBb0MsT0FBTyx3QkFBd0I7QUFBQSxRQUN2RixFQUFFLElBQUksTUFBTSxRQUFRLHdEQUF3RCxPQUFPLGtDQUFrQztBQUFBLE1BQ3ZIO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFNBQ0U7QUFBQSxNQUNGLE9BQU87QUFBQSxRQUNMLEVBQUUsSUFBSSxNQUFNLFFBQVEscURBQXFELE9BQU8sNEJBQXVCO0FBQUEsUUFDdkcsRUFBRSxJQUFJLE1BQU0sUUFBUSx5Q0FBeUMsT0FBTyw2QkFBNkI7QUFBQSxNQUNuRztBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsTUFDUCxNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixTQUNFO0FBQUEsTUFDRixPQUFPO0FBQUEsUUFDTCxFQUFFLElBQUksT0FBTyxRQUFRLDREQUE0RCxPQUFPLG1DQUFtQyxjQUFjLEtBQUs7QUFBQSxRQUM5SSxFQUFFLElBQUksTUFBTSxRQUFRLG9EQUFvRCxPQUFPLHVCQUF1QjtBQUFBLFFBQ3RHLEVBQUUsSUFBSSxNQUFNLFFBQVEsb0RBQW9ELE9BQU8seUJBQXlCO0FBQUEsTUFDMUc7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsU0FDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLFFBQ0wsRUFBRSxJQUFJLE9BQU8sUUFBUSw2Q0FBNkMsT0FBTyw2QkFBNkIsY0FBYyxLQUFLO0FBQUEsUUFDekgsRUFBRSxJQUFJLE1BQU0sUUFBUSwrREFBK0QsT0FBTywyQkFBMkI7QUFBQSxRQUNySCxFQUFFLElBQUksTUFBTSxRQUFRLHVEQUF1RCxPQUFPLDJCQUEyQjtBQUFBLE1BQy9HO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFTyxXQUFTLGdCQUFnQixNQUFjLFdBQWdDO0FBQzVFLFVBQU0sVUFBVSxRQUFRLElBQUksSUFBSSxTQUFTLElBQUksSUFBSTtBQUNqRCxRQUFJLE9BQU8sYUFBYSxPQUFPLENBQUMsTUFBTSxFQUFFLFFBQVEsV0FBVyxDQUFDLFVBQVUsU0FBUyxFQUFFLEVBQUUsQ0FBQztBQUNwRixRQUFJLEtBQUssV0FBVyxHQUFHO0FBQ3JCLGFBQU8sYUFBYSxPQUFPLENBQUMsTUFBTSxFQUFFLFFBQVEsT0FBTztBQUFBLElBQ3JEO0FBRUEsUUFBSSxRQUFRLEdBQUc7QUFDYixZQUFNLFdBQXdCLENBQUM7QUFDL0IsaUJBQVcsS0FBSyxNQUFNO0FBQ3BCLGNBQU0sU0FBUyxFQUFFLFNBQVMsSUFBSSxJQUFJLEVBQUUsU0FBUyxJQUFJLElBQUk7QUFDckQsaUJBQVMsSUFBSSxHQUFHLElBQUksUUFBUSxJQUFLLFVBQVMsS0FBSyxDQUFDO0FBQUEsTUFDbEQ7QUFDQSxhQUFPLFNBQVMsS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLFNBQVMsTUFBTSxDQUFDO0FBQUEsSUFDN0Q7QUFDQSxXQUFPLEtBQUssS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLEtBQUssTUFBTSxDQUFDO0FBQUEsRUFDckQ7OztBRHJrQk8sTUFBTSxnQkFBTixjQUE0QixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUN0QztBQUFBLElBQ0E7QUFBQTtBQUFBLElBR0E7QUFBQSxJQUNBO0FBQUEsSUFDQSxnQkFBNEMsQ0FBQztBQUFBLElBQzdDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxVQUFzQyxvQkFBSSxJQUFJO0FBQUEsSUFDOUMsWUFBd0IsQ0FBQztBQUFBLElBQ3pCLGlCQUE2QyxDQUFDO0FBQUE7QUFBQSxJQUc5QyxhQUFhO0FBQUEsSUFDYixjQUFjO0FBQUEsSUFDZCxRQUFRO0FBQUEsSUFDUixZQUFZO0FBQUEsSUFDWixhQUFhO0FBQUEsSUFDYixRQUFRO0FBQUEsSUFDUixjQUFjO0FBQUEsSUFDZCxZQUFZO0FBQUEsSUFDWixhQUFhO0FBQUE7QUFBQSxJQUdiLFNBQXFCO0FBQUEsSUFDckIsUUFBUTtBQUFBLElBQ1IsWUFBWTtBQUFBLElBQ1osU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBQ2IsT0FBTztBQUFBLElBQ1AsUUFBUTtBQUFBLElBQ0MsV0FBVztBQUFBLElBQ3BCLGVBQWU7QUFBQSxJQUNmLGdCQUFnQjtBQUFBLElBQ2hCLGdCQUF5QjtBQUFBLElBQ3pCLHFCQUFxQjtBQUFBLElBQ3JCLGdCQUEwQixDQUFDO0FBQUEsSUFFM0IsYUFBYTtBQUFBLElBQ2Isa0JBQWtCO0FBQUEsSUFDVCxxQkFBcUI7QUFBQSxJQUM5QixtQkFBbUI7QUFBQSxJQUNuQixXQUFXO0FBQUEsSUFFWCxXQUF5QjtBQUFBLE1BQy9CLEtBQUs7QUFBQSxNQUNMLFNBQVM7QUFBQSxNQUNULFFBQVE7QUFBQSxNQUNSLGtCQUFrQjtBQUFBLElBQ3BCO0FBQUEsSUFDUSxtQkFBbUI7QUFBQSxJQUNuQixjQUFjO0FBQUE7QUFBQSxJQUdkLHFCQUFnQyxDQUFDO0FBQUEsSUFDakMscUJBQXFCO0FBQUEsSUFFN0IsY0FBYztBQUNaLFlBQU0sRUFBRSxLQUFLLGdCQUFnQixDQUFDO0FBQUEsSUFDaEM7QUFBQSxJQUVPLFVBQVUsT0FBc0IsV0FBbUMsa0JBQWdDO0FBQ3hHLFdBQUssUUFBUTtBQUNiLFdBQUssWUFBWTtBQUNqQixXQUFLLFlBQVk7QUFBQSxJQUNuQjtBQUFBLElBRU8sYUFBYSxNQUFvQjtBQUN0QyxXQUFLLFlBQVksS0FBSyxJQUFJLEtBQUssV0FBVyxJQUFJO0FBQUEsSUFDaEQ7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLFdBQUssS0FBSyxNQUFNLGtCQUFrQix1Q0FBdUM7QUFDekUsV0FBSyxLQUFLLE1BQU0sb0JBQW9CLHFDQUFxQztBQUN6RSxXQUFLLEtBQUssTUFBTSxrQkFBa0IsbUNBQW1DO0FBQ3JFLFdBQUssS0FBSyxNQUFNLGlCQUFpQixrQ0FBa0M7QUFDbkUsV0FBSyxLQUFLLE1BQU0sZ0JBQWdCLGlDQUFpQztBQUNqRSxXQUFLLEtBQUssTUFBTSxhQUFhLDhCQUE4QjtBQUMzRCxXQUFLLEtBQUssTUFBTSxpQkFBaUIsa0NBQWtDO0FBQ25FLFdBQUssS0FBSyxNQUFNLHlCQUF5QiwwQ0FBMEM7QUFDbkYsV0FBSyxLQUFLLE1BQU0sZUFBZSxnQ0FBZ0M7QUFBQSxJQUNqRTtBQUFBLElBRU8sU0FBZTtBQUVwQixXQUFLLFFBQVEsTUFBTTtBQUNuQixXQUFLLFlBQVksQ0FBQztBQUNsQixXQUFLLGlCQUFpQixDQUFDO0FBQ3ZCLFdBQUssZ0JBQWdCLENBQUM7QUFFdEIsV0FBSyxtQkFBbUI7QUFHeEIsV0FBSyxVQUFVLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxnQkFBZ0IsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQztBQUdwRixXQUFLLFlBQVksS0FBSyxJQUFJLFVBQVUsR0FBRyxDQUFDLEVBQUUsU0FBUyxDQUFDO0FBQ3BELGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGNBQU0sTUFBTSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsa0JBQWtCLEVBQUUsVUFBVSxLQUFLLEdBQUc7QUFDdkUsYUFBSyxjQUFjLEtBQUssR0FBRztBQUMzQixhQUFLLFVBQVUsSUFBSSxHQUFHO0FBQUEsTUFDeEI7QUFDQSxXQUFLLG1CQUFtQixLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUN0RCxXQUFLLFdBQVcsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFHOUMsV0FBSyxjQUFjLEtBQUssSUFBSSxVQUFVLEdBQUcsQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUN2RCxZQUFNLGFBQWEsS0FBSyxJQUFJLFNBQVM7QUFDckMsaUJBQVcsVUFBVSxVQUFVLENBQUM7QUFDaEMsaUJBQVcsVUFBVSxLQUFLLFNBQVUsQ0FBQztBQUNyQyxpQkFBVyxXQUFXLEdBQUcsR0FBRyxFQUFFO0FBQzlCLGlCQUFXLGFBQWEsR0FBRyxHQUFHLEVBQUU7QUFDaEMsaUJBQVcsVUFBVSxVQUFVLENBQUM7QUFDaEMsaUJBQVcsYUFBYSxJQUFJLElBQUksSUFBSSxHQUFHLElBQUksQ0FBQztBQUM1QyxpQkFBVyxlQUFlLElBQUksSUFBSSxJQUFJLEdBQUcsSUFBSSxDQUFDO0FBQzlDLFdBQUssWUFBWSxJQUFJLFVBQVU7QUFHL0IsV0FBSyx1QkFBdUIsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFDM0QsV0FBSyxnQkFBZ0IsS0FBSyxJQUN2QixVQUFVLEdBQUcsR0FBRyxLQUFLLElBQUksU0FBVSxJQUFJLEVBQ3ZDLGVBQWUsS0FBSyxRQUFRLEVBQzVCLFNBQVMsRUFBRSxFQUNYLFdBQVcsS0FBSztBQUNuQixXQUFLLGtCQUFrQixLQUFLLElBQ3pCLFVBQVUsR0FBRyxHQUFHLEtBQUssR0FBRyxVQUFVLENBQUMsRUFDbkMsVUFBVSxHQUFHLEdBQUcsRUFDaEIsU0FBUyxFQUFFLEVBQ1gsV0FBVyxLQUFLO0FBQ25CLFdBQUssZ0JBQWdCLEtBQUssSUFDdkIsS0FBSyxHQUFHLEdBQUcsbUJBQW1CO0FBQUEsUUFDN0IsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsTUFDbkIsQ0FBQyxFQUNBLFVBQVUsS0FBSyxDQUFDLEVBQ2hCLFNBQVMsRUFBRSxFQUNYLFdBQVcsS0FBSztBQUduQixpQkFBVyxPQUFPLFFBQVE7QUFDeEIsYUFBSyxZQUFZLEdBQUc7QUFBQSxNQUN0QjtBQUdBLFdBQUssWUFBWSxLQUFLLElBQ25CLE1BQU0sTUFBTSxNQUFNLGVBQWUsRUFDakMsU0FBUyxFQUFFLEVBQ1gsV0FBVyxLQUFLO0FBR25CLFdBQUssaUJBQWlCLEtBQUssSUFDeEIsTUFBTSxNQUFNLE1BQU0sYUFBYSxFQUMvQixTQUFTLEVBQUUsRUFDWCxXQUFXLEtBQUs7QUFFbkIsV0FBSyxhQUFhLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxFQUFFO0FBR2pELFlBQU0sU0FBZ0U7QUFBQSxRQUNwRTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUNBLGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGNBQU0sSUFBSSxLQUFLLElBQ1osTUFBTSxHQUFHLEdBQUcsT0FBTyxJQUFJLE9BQU8sTUFBTSxDQUFDLEVBQ3JDLFNBQVMsRUFBRSxFQUNYLFNBQVMsSUFBSTtBQUNoQixhQUFLLGVBQWUsS0FBSyxDQUFDO0FBQUEsTUFDNUI7QUFHQSxXQUFLLGFBQWE7QUFHbEIsV0FBSyxZQUFZLEtBQUssTUFBTSxPQUFPLEtBQUssTUFBTSxNQUFNO0FBQ3BELFlBQU0sV0FBVyxDQUFDLGFBQWtDO0FBQ2xELGFBQUssWUFBWSxTQUFTLE9BQU8sU0FBUyxNQUFNO0FBQUEsTUFDbEQ7QUFDQSxXQUFLLE1BQU0sR0FBRyxVQUFVLFFBQVE7QUFDaEMsV0FBSyxPQUFPLEtBQUssWUFBWSxNQUFNO0FBQ2pDLGFBQUssTUFBTSxJQUFJLFVBQVUsUUFBUTtBQUFBLE1BQ25DLENBQUM7QUFFRCxXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsVUFBSSxLQUFLLFNBQVMsT0FBTyxZQUFZLEVBQUc7QUFDeEMsWUFBTSxJQUFJLEtBQUssS0FBSyxTQUFTLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRSxHQUFHLEtBQUs7QUFDbEQsUUFBRSxVQUFVLFVBQVUsQ0FBQztBQUN2QixRQUFFLFdBQVcsR0FBRyxHQUFHLENBQUM7QUFDcEIsUUFBRSxVQUFVLFVBQVUsQ0FBQztBQUN2QixRQUFFLFdBQVcsR0FBRyxHQUFHLENBQUM7QUFDcEIsUUFBRSxnQkFBZ0IsY0FBYyxJQUFJLEVBQUU7QUFDdEMsUUFBRSxRQUFRO0FBQUEsSUFDWjtBQUFBLElBRVEsWUFBWSxLQUF3QjtBQUMxQyxZQUFNLFlBQVksS0FBSyxJQUFJLFVBQVUsR0FBRyxDQUFDLEVBQUUsU0FBUyxDQUFDO0FBRXJELFlBQU0sV0FBVyxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsZ0JBQWdCLEVBQUUsVUFBVSxLQUFLLEdBQUc7QUFDMUUsWUFBTSxpQkFBaUIsS0FBSyxJQUN6QixVQUFVLEdBQUcsR0FBRyxLQUFLLEtBQUssSUFBSSxXQUFXLElBQUksRUFDN0MsZUFBZSxHQUFHLFVBQVUsR0FBRyxFQUMvQixXQUFXLEtBQUs7QUFFbkIsWUFBTSxpQkFBaUIsS0FBSyxJQUFJLFNBQVM7QUFHekMsWUFBTSxXQUFXLEtBQUssSUFDbkIsVUFBVSxHQUFHLEdBQUcsS0FBSyxJQUFJLFNBQVUsSUFBSSxFQUN2QyxlQUFlLEdBQUcsSUFBSSxXQUFXLENBQUM7QUFFckMsWUFBTSxhQUFhLEtBQUssSUFDckIsS0FBSyxHQUFHLEdBQUcsR0FBRyxJQUFJLFNBQVMsU0FBTSxJQUFJLFNBQVMsSUFBSTtBQUFBLFFBQ2pELFlBQVk7QUFBQSxRQUNaLFVBQVU7QUFBQSxRQUNWLFdBQVc7QUFBQSxRQUNYLE9BQU87QUFBQSxNQUNULENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRztBQUVyQixZQUFNLFlBQVksS0FBSyxJQUNwQixLQUFLLEdBQUcsR0FBRyxLQUFLO0FBQUEsUUFDZixZQUFZO0FBQUEsUUFDWixVQUFVO0FBQUEsUUFDVixXQUFXO0FBQUEsUUFDWCxPQUFPO0FBQUEsUUFDUCxpQkFBaUI7QUFBQSxRQUNqQixTQUFTLEVBQUUsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLE1BQ3hCLENBQUMsRUFDQSxVQUFVLEdBQUcsR0FBRztBQUVuQixnQkFBVSxJQUFJLENBQUMsVUFBVSxnQkFBZ0IsZ0JBQWdCLFVBQVUsWUFBWSxTQUFTLENBQUM7QUFHekYsZUFBUyxlQUFlLEVBQUUsZUFBZSxLQUFLLENBQUM7QUFDL0MsZUFBUyxHQUFHLGVBQWUsTUFBTTtBQUMvQixZQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLHVCQUFlLFdBQVcsSUFBSTtBQUM5QixhQUFLLFdBQVcsSUFBSSxJQUFJLEtBQUs7QUFBQSxNQUMvQixDQUFDO0FBQ0QsZUFBUyxHQUFHLGNBQWMsTUFBTTtBQUM5QixZQUFJLEtBQUssa0JBQWtCLElBQUksSUFBSTtBQUNqQyx5QkFBZSxXQUFXLEtBQUs7QUFBQSxRQUNqQztBQUFBLE1BQ0YsQ0FBQztBQUNELGVBQVMsR0FBRyxlQUFlLE1BQU07QUFDL0IsWUFBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixhQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGFBQUssa0JBQWtCLElBQUksRUFBRTtBQUFBLE1BQy9CLENBQUM7QUFFRCxXQUFLLFFBQVEsSUFBSSxJQUFJLElBQUk7QUFBQSxRQUN2QixRQUFRO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0EsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0gsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsY0FBYztBQUFBLE1BQ2hCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFUSxlQUFxQjtBQUMzQixZQUFNLEtBQUssS0FBSyxNQUFNO0FBQ3RCLFVBQUksQ0FBQyxHQUFJO0FBRVQsWUFBTSxZQUFzQztBQUFBLFFBQzFDLENBQUMsT0FBTyxRQUFRO0FBQUEsUUFDaEIsQ0FBQyxPQUFPLFVBQVU7QUFBQSxRQUNsQixDQUFDLFNBQVMsUUFBUTtBQUFBLFFBQ2xCLENBQUMsUUFBUSxXQUFXO0FBQUEsUUFDcEIsQ0FBQyxRQUFRLGtCQUFrQjtBQUFBLFFBQzNCLENBQUMsT0FBTyxXQUFXO0FBQUEsTUFDckI7QUFFQSxpQkFBVyxDQUFDLFNBQVMsT0FBTyxLQUFLLFdBQVc7QUFDMUMsV0FBRyxHQUFHLFdBQVcsT0FBTyxJQUFJLE1BQU07QUFDaEMsY0FBSSxLQUFLLFdBQVcsVUFBVztBQUMvQixlQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGVBQUssa0JBQWtCLE9BQU87QUFBQSxRQUNoQyxDQUFDO0FBQUEsTUFDSDtBQUVBLFNBQUcsR0FBRyxpQkFBaUIsTUFBTTtBQUMzQixZQUFJLEtBQUssV0FBVyxTQUFTO0FBQzNCLGVBQUssY0FBYztBQUFBLFFBQ3JCLFdBQVcsS0FBSyxXQUFXLFdBQVc7QUFDcEMsZUFBSyxrQkFBa0IsS0FBSyxhQUFhO0FBQUEsUUFDM0M7QUFBQSxNQUNGLENBQUM7QUFFRCxTQUFHLEdBQUcsaUJBQWlCLE1BQU07QUFDM0IsWUFBSSxLQUFLLFdBQVcsU0FBUztBQUMzQixlQUFLLGNBQWM7QUFBQSxRQUNyQixXQUFXLEtBQUssV0FBVyxXQUFXO0FBQ3BDLGVBQUssa0JBQWtCLEtBQUssYUFBYTtBQUFBLFFBQzNDO0FBQUEsTUFDRixDQUFDO0FBRUQsU0FBRyxHQUFHLGFBQWEsTUFBTTtBQUN2QixZQUFJLEtBQUssV0FBVyxVQUFXLE1BQUssZUFBZSxLQUFLO0FBQUEsTUFDMUQsQ0FBQztBQUNELFNBQUcsR0FBRyxhQUFhLE1BQU07QUFDdkIsWUFBSSxLQUFLLFdBQVcsVUFBVyxNQUFLLGVBQWUsU0FBUztBQUFBLE1BQzlELENBQUM7QUFDRCxTQUFHLEdBQUcsYUFBYSxNQUFNO0FBQ3ZCLFlBQUksS0FBSyxXQUFXLFVBQVcsTUFBSyxlQUFlLFFBQVE7QUFBQSxNQUM3RCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsWUFBWSxHQUFXLEdBQWlCO0FBRTlDLFlBQU0sYUFBYSxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksSUFBSTtBQUM5QyxXQUFLLFFBQVEsWUFBWSxJQUFJLEtBQUssSUFBSSxHQUFHLEVBQUUsU0FBUyxVQUFVO0FBRzlELFlBQU0sWUFBWSxLQUFLLE9BQU8sS0FBSyxNQUFNLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLEtBQUssSUFBSSxLQUFLLElBQUksSUFBSTtBQUN6RixZQUFNLFlBQVksS0FBSyxJQUFJLEtBQUssSUFBSSxZQUFZLEVBQUU7QUFDbEQsWUFBTSxXQUFXO0FBQ2pCLFlBQU0sVUFBVSxLQUFLLE1BQU0sS0FBSztBQUNoQyxZQUFNLGFBQWEsSUFBSTtBQUV2QixXQUFLLGFBQWEsWUFBWTtBQUM5QixXQUFLLGNBQWMsYUFBYTtBQUNoQyxXQUFLLFFBQVEsVUFBVSxLQUFLLGNBQWM7QUFDMUMsV0FBSyxZQUFZLFdBQVc7QUFDNUIsV0FBSyxhQUFhLFlBQVk7QUFDOUIsV0FBSyxRQUFRLEtBQUssYUFBYSxLQUFLLElBQUksSUFBSSxLQUFLLGFBQWEsR0FBRztBQUVqRSxZQUFNLFVBQVUsS0FBSyxhQUFhLEtBQUs7QUFDdkMsWUFBTSxhQUFhLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssY0FBYyxNQUFNLElBQUksR0FBRztBQUNyRSxZQUFNLFlBQVksYUFBYTtBQUUvQixZQUFNLFdBQVc7QUFDakIsWUFBTSxjQUFjLFVBQVU7QUFDOUIsWUFBTSxhQUFhLGNBQWMsS0FBSztBQUV0QyxXQUFLLGNBQWMsUUFBUSxDQUFDLEtBQUssUUFBUTtBQUN2QyxZQUFJLE1BQU0sVUFBVTtBQUNsQixnQkFBTSxLQUFLLEtBQUssWUFBWSxjQUFjLE1BQU0sTUFBTTtBQUN0RCxjQUFJLFlBQVksSUFBSSxLQUFLLEtBQUssRUFBRSxTQUFTLFdBQVcsU0FBUyxFQUFFLFdBQVcsSUFBSTtBQUFBLFFBQ2hGLE9BQU87QUFDTCxjQUFJLFdBQVcsS0FBSztBQUFBLFFBQ3RCO0FBQUEsTUFDRixDQUFDO0FBR0QsV0FBSyxZQUFZLFlBQVksS0FBSyxPQUFPLEtBQUssS0FBSztBQUNuRCxXQUFLLFlBQVksU0FBUyxjQUFBQSxRQUFPLEtBQUssTUFBTSxhQUFhLElBQUksTUFBTSxJQUFJLENBQUM7QUFDeEUsV0FBSyxhQUFhLFVBQVU7QUFHNUIsV0FBSyxjQUFjLFlBQVksS0FBSyxZQUFZLElBQUksS0FBSyxRQUFRLGFBQWEsSUFBSTtBQUNsRixXQUFLLGdCQUFnQixZQUFZLEtBQUssWUFBWSxJQUFJLEtBQUssUUFBUSxhQUFhLElBQUk7QUFDcEYsV0FBSyxjQUFjLFlBQVksS0FBSyxZQUFZLElBQUksS0FBSyxRQUFRLGFBQWEsT0FBTyxDQUFDO0FBR3RGLFdBQUssWUFBWSxjQUFBQSxRQUFPLEtBQUssTUFBTyxhQUFhLE9BQVEsS0FBSyxNQUFNLElBQUk7QUFDeEUsV0FBSyxjQUFjLGNBQUFBLFFBQU8sS0FBSyxNQUFNLFVBQVUsS0FBSyxJQUFJLEdBQUc7QUFHM0QsWUFBTSxTQUFTO0FBQ2YsWUFBTSxTQUFTLEtBQUssSUFBSSxNQUFNLEtBQUssYUFBYSxTQUFTLEtBQUssQ0FBQztBQUMvRCxZQUFNLGNBQWMsS0FBSyxjQUFjLGNBQWMsTUFBTTtBQUMzRCxZQUFNLFNBQVMsY0FBQUEsUUFBTyxLQUFLLE1BQU0sYUFBYSxNQUFNLElBQUksR0FBRztBQUUzRCxZQUFNLFVBQVUsVUFBVSxhQUFhO0FBQ3ZDLFlBQU0sVUFBVSxhQUFhLGFBQWE7QUFFMUMsaUJBQVcsU0FBUyxLQUFLLFFBQVEsT0FBTyxHQUFHO0FBQ3pDLGNBQU0sWUFDSixZQUNDLEtBQUssY0FBYyxTQUFTLElBQUksU0FBUyxNQUFNLE1BQ2hELE1BQU0sT0FBTyxPQUFPLFNBQVMsVUFDN0IsU0FBUztBQUNYLGNBQU0sT0FBTyxNQUFNLE9BQU8sUUFBUSxRQUFRLFVBQVU7QUFDcEQsY0FBTSxJQUFJO0FBQ1YsY0FBTSxJQUFJO0FBQ1YsY0FBTSxRQUFRO0FBQ2QsY0FBTSxTQUFTO0FBRWYsY0FBTSxVQUFVLFlBQVksV0FBVyxJQUFJO0FBRTNDLGNBQU0sU0FBUyxTQUFTO0FBQ3hCLGNBQU0sU0FBUyxTQUFTO0FBQ3hCLGNBQU0sSUFBSSxLQUFLLElBQUksUUFBUSxNQUFNO0FBQ2pDLGNBQU0sU0FBUyxTQUFTLENBQUM7QUFDekIsY0FBTSxlQUFlLFFBQVEsTUFBTSxJQUFJLEdBQUcsTUFBTSxJQUFJLENBQUM7QUFFckQsY0FBTSxVQUFVLEtBQUssSUFBSSxTQUFTLEdBQUcsR0FBRztBQUN4QyxjQUFNLFVBQVUsS0FBSyxNQUFNLEtBQUs7QUFDaEMsY0FBTSxnQkFBZ0IsTUFBTSxPQUFPLFFBQVEsUUFBUyxNQUFNLElBQUssT0FBTyxFQUFFLE1BQU0sS0FBSztBQUNuRixjQUFNLFNBQVMsWUFBWSxHQUFHLGFBQWEsRUFBRSxRQUFRLFNBQVMsT0FBTztBQUNyRSxjQUFNLFdBQ0gsWUFBWSxJQUFJLGFBQWEsRUFDN0IsWUFBWSxLQUFLLE9BQU8sS0FBSyxNQUFNLFNBQVMsTUFBTTtBQUNyRCxjQUFNLFVBQVUsWUFBWSxVQUFVLE1BQU0sR0FBRyxhQUFhO0FBRTVELGFBQUssZ0JBQWdCLEtBQUs7QUFBQSxNQUM1QjtBQUdBLFdBQUssVUFBVSxRQUFRLENBQUMsTUFBTTtBQUM1QixZQUFJLENBQUMsRUFBRSxjQUFjLENBQUMsRUFBRSxXQUFXO0FBQ2pDLFlBQUUsSUFBSSxLQUFLO0FBQ1gsWUFBRSxPQUFPLEtBQUssS0FBSyxLQUFLO0FBQ3hCLFlBQUUsUUFBUSxTQUFTLEtBQUssU0FBUztBQUFBLFFBQ25DO0FBQUEsTUFDRixDQUFDO0FBR0QsV0FBSyxZQUFZLEtBQUssZUFBZSxJQUFJO0FBQUEsSUFDM0M7QUFBQSxJQUVRLGFBQWEsWUFBMEI7QUFDN0MsV0FBSyxTQUFTLE1BQU07QUFDcEIsWUFBTSxJQUFJLGFBQWE7QUFDdkIsV0FBSyxTQUFTLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDekMsV0FBSyxTQUFTLFVBQVUsU0FBVSxJQUFJO0FBQ3RDLFdBQUssU0FBUyxXQUFXLEtBQUssT0FBTyxLQUFLLE9BQU8sQ0FBQztBQUNsRCxXQUFLLFNBQVMsYUFBYSxLQUFLLE9BQU8sS0FBSyxPQUFPLENBQUM7QUFBQSxJQUN0RDtBQUFBLElBRVEsZ0JBQWdCLE9BQTJCO0FBQ2pELFlBQU0sSUFBSSxNQUFNO0FBQ2hCLFFBQUUsTUFBTTtBQUNSLFlBQU0sUUFBUSxLQUFLLElBQUksTUFBTSxjQUFjLEVBQUU7QUFDN0MsVUFBSSxTQUFTLEVBQUc7QUFDaEIsWUFBTSxJQUFJLE1BQU0sU0FBUztBQUN6QixZQUFNLFNBQVMsTUFBTTtBQUNyQixZQUFNLFNBQVMsTUFBTTtBQUNyQixZQUFNLFNBQVMsQ0FBQyxTQUFTO0FBQ3pCLFlBQU0sUUFBUSxNQUFNLE9BQU8sUUFBUSxRQUFRLENBQUMsU0FBUyxPQUFPLFNBQVM7QUFDckUsWUFBTSxTQUFTLEtBQUssSUFBSSxHQUFJLFNBQVMsT0FBUSxFQUFFO0FBQy9DLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxTQUFTLElBQUk7QUFFekMsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBTSxLQUFLLFNBQVMsS0FBSyxTQUFTO0FBQ2xDLGNBQU0sUUFBUSxJQUFJLE1BQU0sSUFBSSxNQUFNLE9BQU8sWUFBWTtBQUNyRCxVQUFFLFVBQVUsT0FBTyxJQUFJO0FBQ3ZCLFVBQUUsZ0JBQWdCLElBQUksUUFBUSxTQUFTLEtBQUssUUFBUSxRQUFRLENBQUM7QUFDN0QsVUFBRSxVQUFVLEdBQUcsU0FBVSxHQUFHO0FBQzVCLFVBQUUsa0JBQWtCLElBQUksUUFBUSxTQUFTLEtBQUssUUFBUSxRQUFRLENBQUM7QUFBQSxNQUNqRTtBQUFBLElBQ0Y7QUFBQTtBQUFBLElBSU8sZ0JBQXNCO0FBQzNCLFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSyxNQUFNLEtBQUssYUFBYSxFQUFFLFFBQVEsSUFBSSxDQUFDO0FBRzVDLGlCQUFXLEtBQUssS0FBSyxXQUFXO0FBQzlCLFVBQUUsT0FBTyxRQUFRO0FBQUEsTUFDbkI7QUFDQSxXQUFLLFlBQVksQ0FBQztBQUdsQixpQkFBVyxNQUFNLEtBQUssZ0JBQWdCO0FBQ3BDLFdBQUcsV0FBVyxLQUFLO0FBQUEsTUFDckI7QUFHQSxpQkFBVyxTQUFTLEtBQUssUUFBUSxPQUFPLEdBQUc7QUFDekMsY0FBTSxlQUFlO0FBQ3JCLGNBQU0sVUFBVSxRQUFRLEdBQUc7QUFDM0IsYUFBSyxnQkFBZ0IsS0FBSztBQUFBLE1BQzVCO0FBRUEsV0FBSyxTQUFTO0FBQ2QsV0FBSyxRQUFRO0FBQ2IsV0FBSyxTQUFTO0FBQ2QsV0FBSyxhQUFhO0FBQ2xCLFdBQUssT0FBTztBQUNaLFdBQUssUUFBUSxLQUFLO0FBQ2xCLFdBQUssZUFBZTtBQUNwQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGdCQUFnQixDQUFDO0FBQ3RCLFdBQUssYUFBYTtBQUNsQixXQUFLLGtCQUFrQjtBQUN2QixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFdBQVc7QUFDaEIsV0FBSyxXQUFXO0FBQUEsUUFDZCxLQUFLO0FBQUEsUUFDTCxTQUFTO0FBQUEsUUFDVCxRQUFRO0FBQUEsUUFDUixrQkFBa0I7QUFBQSxNQUNwQjtBQUNBLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssVUFBVSxXQUFXLEtBQUs7QUFDL0IsV0FBSyxlQUFlLFdBQVcsS0FBSztBQUNwQyxXQUFLLGNBQWMsV0FBVyxLQUFLO0FBQ25DLFdBQUssZ0JBQWdCLFdBQVcsS0FBSztBQUNyQyxXQUFLLGNBQWMsV0FBVyxLQUFLO0FBRW5DLFdBQUssV0FBVyxVQUFVLElBQUk7QUFHOUIsV0FBSyxVQUFVO0FBQ2YsV0FBSyxhQUFhO0FBRWxCLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVPLFVBQVUsUUFBdUI7QUFDdEMsV0FBSyxXQUFXO0FBQUEsSUFDbEI7QUFBQSxJQUVPLGdCQUFnQixRQUFzQjtBQUMzQyxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFlBQU0sU0FBUyxLQUFLLGNBQWM7QUFDbEMsVUFBSSxDQUFDLE9BQVE7QUFDYixZQUFNLE9BQU8sT0FBTyxNQUFNLE1BQU0sS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLE1BQU07QUFDM0QsVUFBSSxDQUFDLEtBQU07QUFFWCxXQUFLLE1BQU0sa0JBQWtCO0FBRTdCLFVBQUksS0FBSyxjQUFjO0FBQ3JCLFlBQUksQ0FBQyxPQUFPLGlCQUFpQixTQUFTLE1BQU0sR0FBRztBQUM3QyxpQkFBTyxpQkFBaUIsS0FBSyxNQUFNO0FBQ25DLGVBQUssTUFBTSxLQUFLLFFBQVEsRUFBRSxNQUFNLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFDbkQsZUFBSyxVQUFVLFFBQVEsaUJBQWlCLEtBQUssS0FBSyxzQkFBc0IsUUFBUSxJQUFJO0FBQ3BGLGVBQUssUUFBUTtBQUFBLFFBQ2Y7QUFDQTtBQUFBLE1BQ0Y7QUFFQSxVQUFJLENBQUMsT0FBTyxhQUFhLFNBQVMsTUFBTSxHQUFHO0FBQ3pDLGVBQU8sYUFBYSxLQUFLLE1BQU07QUFDL0IsY0FBTSxRQUFRLEtBQUssS0FBSyxjQUFjO0FBQ3RDLGFBQUssU0FBUztBQUNkLGFBQUssZ0JBQWdCO0FBQ3JCLGFBQUssTUFBTSxLQUFLLGFBQWEsRUFBRSxNQUFNLElBQUksT0FBTyxhQUFhLFNBQVMsS0FBSyxDQUFDO0FBQzVFLGFBQUssa0JBQWtCLE9BQU8sR0FBRyxPQUFPLElBQUksSUFBSSxJQUFJLEtBQUssVUFBVSxTQUFTO0FBQzVFLGFBQUssZ0JBQWdCLE9BQU8sR0FBRyxPQUFPLEdBQUcsRUFBRTtBQUMzQyxhQUFLLFFBQVE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBRU8sZUFBZSxJQUFxQjtBQUN6QyxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFdBQUssTUFBTSxrQkFBa0I7QUFFN0IsVUFBSSxPQUFPLE9BQU87QUFDaEIsWUFBSSxLQUFLLFNBQVMsT0FBTyxLQUFLLEtBQUssU0FBUyxtQkFBbUIsRUFBRztBQUNsRSxhQUFLLFNBQVMsT0FBTztBQUNyQixhQUFLLFNBQVMsbUJBQW1CO0FBQ2pDLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssVUFDRixXQUFXLElBQUksRUFDZixZQUFZLEtBQUssWUFBWSxJQUFJLEtBQUssUUFBUSxFQUFFLEVBQ2hELFNBQVMsY0FBQUEsUUFBTyxLQUFLLE1BQU0sS0FBSyxZQUFZLE1BQU0sTUFBTSxJQUFJLENBQUM7QUFDaEUsYUFBSyxNQUFNLEtBQUssWUFBWSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQzVDLGFBQUssVUFBVSxRQUFRLGdEQUFnRCxXQUFXLEdBQUk7QUFDdEYsYUFBSyxRQUFRO0FBQ2I7QUFBQSxNQUNGO0FBRUEsVUFBSSxPQUFPLFdBQVc7QUFDcEIsY0FBTSxTQUFTLEtBQUssY0FBYztBQUNsQyxZQUFJLEtBQUssU0FBUyxXQUFXLEtBQUssQ0FBQyxVQUFVLE9BQU8sVUFBVztBQUMvRCxhQUFLLFNBQVMsV0FBVztBQUN6QixlQUFPLFlBQVk7QUFDbkIsbUJBQVcsS0FBSyxPQUFPLE1BQU0sT0FBTztBQUNsQyxjQUFJLENBQUMsRUFBRSxnQkFBZ0IsQ0FBQyxPQUFPLGFBQWEsU0FBUyxFQUFFLEVBQUUsR0FBRztBQUMxRCxtQkFBTyxhQUFhLEtBQUssRUFBRSxFQUFFO0FBQUEsVUFDL0I7QUFBQSxRQUNGO0FBQ0EsYUFBSyxNQUFNLEtBQUssYUFBYSxFQUFFLE1BQU0sTUFBTSxRQUFRLEtBQUssQ0FBQztBQUN6RCxhQUFLLGdCQUFnQixPQUFPLEdBQUcsT0FBTyxHQUFHLEVBQUU7QUFDM0MsYUFBSyxrQkFBa0IsT0FBTyxHQUFHLE9BQU8sSUFBSSxJQUFJLG1CQUFtQixTQUFTO0FBQzVFLGFBQUssVUFBVSxRQUFRLHdEQUF3RCxXQUFXLElBQUk7QUFDOUYsYUFBSyxRQUFRO0FBQ2I7QUFBQSxNQUNGO0FBRUEsVUFBSSxPQUFPLFVBQVU7QUFDbkIsY0FBTSxVQUFVLEtBQUssVUFBVSxPQUFPLENBQUMsTUFBTSxDQUFDLEVBQUUsU0FBUztBQUN6RCxZQUFJLEtBQUssU0FBUyxVQUFVLEtBQUssUUFBUSxXQUFXLEVBQUc7QUFDdkQsYUFBSyxTQUFTLFVBQVU7QUFDeEIsYUFBSyxNQUFNLEtBQUssVUFBVSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQzFDLGFBQUssZUFDRixXQUFXLElBQUksRUFDZixZQUFZLEtBQUssT0FBTyxLQUFLLFFBQVEsRUFBRSxFQUN2QyxTQUFTLElBQUksRUFDYixTQUFTLENBQUM7QUFDYixhQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ2QsU0FBUyxLQUFLO0FBQUEsVUFDZCxPQUFPO0FBQUEsVUFDUCxPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixZQUFZLE1BQU0sS0FBSyxlQUFlLFdBQVcsS0FBSztBQUFBLFFBQ3hELENBQUM7QUFFRCxhQUFLLFVBQVUsUUFBUSx1QkFBdUIsUUFBUSxNQUFNLFVBQVUsUUFBUSxTQUFTLElBQUksTUFBTSxFQUFFLEtBQUssV0FBVyxHQUFJO0FBQ3ZILGdCQUFRLFFBQVEsQ0FBQyxHQUFHLFFBQVE7QUFDMUIsZUFBSyxrQkFBa0IsR0FBRyxFQUFFLE1BQU0sT0FBTyxNQUFNLE1BQU0sRUFBRTtBQUFBLFFBQ3pELENBQUM7QUFDRCxhQUFLLGtCQUFrQjtBQUN2QixhQUFLLFFBQVE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBRU8sV0FBVyxTQUFrQixTQUFTLE9BQWE7QUFDeEQsWUFBTSxVQUFVLEtBQUssa0JBQWtCO0FBQ3ZDLFdBQUssZ0JBQWdCO0FBQ3JCLGlCQUFXLENBQUMsSUFBSSxLQUFLLEtBQUssS0FBSyxRQUFRLFFBQVEsR0FBRztBQUNoRCxjQUFNLGVBQWUsV0FBVyxPQUFPLE9BQU87QUFBQSxNQUNoRDtBQUNBLFdBQUssWUFBWSxTQUFTLEtBQUs7QUFDL0IsVUFBSSxXQUFXLENBQUMsUUFBUTtBQUN0QixhQUFLLE1BQU0sS0FBSyxlQUFlLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxNQUNqRDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQVksU0FBa0IsU0FBd0I7QUFDNUQsWUFBTSxRQUFRLEtBQUssUUFBUSxJQUFJLE9BQU87QUFDdEMsVUFBSSxDQUFDLFNBQVMsQ0FBQyxLQUFLLFlBQWE7QUFDakMsWUFBTSxRQUFRLGNBQUFBLFFBQU8sS0FBSyxNQUFNLFFBQVEsS0FBSyxPQUFPLEtBQUssT0FBTyxNQUFNLEdBQUcsTUFBTSxDQUFDO0FBQ2hGLFVBQUksU0FBUztBQUNYLGFBQUssWUFBWSxZQUFZLEtBQUs7QUFBQSxNQUNwQyxPQUFPO0FBQ0wsYUFBSyxPQUFPLGFBQWEsS0FBSyxXQUFXO0FBQ3pDLGFBQUssT0FBTyxJQUFJO0FBQUEsVUFDZCxTQUFTLEtBQUs7QUFBQSxVQUNkLFVBQVU7QUFBQSxVQUNWLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxRQUNSLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRU8sa0JBQWtCLFNBQXdCO0FBQy9DLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxXQUFXLFNBQVMsS0FBSztBQUU5QixVQUFJLEtBQUssbUJBQW1CLEdBQUc7QUFDN0IsYUFBSyxNQUFNLEtBQUssUUFBUSxFQUFFLE1BQU0sS0FBSyxDQUFDO0FBQ3RDO0FBQUEsTUFDRjtBQUVBLFlBQU0sU0FBUyxLQUFLLGNBQWM7QUFDbEMsVUFBSSxDQUFDLE9BQVE7QUFDYixXQUFLLGtCQUFrQixRQUFRLFNBQVMsT0FBTyxDQUFDO0FBQUEsSUFDbEQ7QUFBQSxJQUVRLGtCQUFrQixNQUFnQixhQUFzQixjQUF1QixTQUF1QjtBQUM1RyxVQUFJLEtBQUssVUFBVztBQUNwQixXQUFLLFlBQVk7QUFDakIsV0FBSyxhQUFhO0FBQ2xCLFdBQUssU0FBUyxXQUFXLEtBQUs7QUFFOUIsWUFBTSxRQUFRLEtBQUssUUFBUSxJQUFJLFdBQVc7QUFDMUMsVUFBSSxDQUFDLE1BQU87QUFFWixZQUFNLFlBQVksZ0JBQWdCLEtBQUssTUFBTSxVQUFVO0FBR3ZELFdBQUssWUFBWSxLQUFLLFVBQVUsT0FBTyxDQUFDLE1BQU0sRUFBRSxlQUFlLEtBQUssVUFBVTtBQUM5RSxXQUFLLGtCQUFrQjtBQUV2QixVQUFJLFdBQVc7QUFDYixhQUFLLFVBQVU7QUFDZixhQUFLLGFBQWEsS0FBSyxJQUFJLEtBQUssWUFBWSxLQUFLLE1BQU07QUFDdkQsYUFBSyxnQkFBZ0I7QUFFckIsY0FBTSxPQUFPLEtBQUssY0FBYztBQUNoQyxjQUFNLFlBQVksS0FBSyxhQUFhLFNBQVM7QUFDN0MsY0FBTSxPQUFPLE1BQU0sYUFBYTtBQUNoQyxhQUFLLFNBQVM7QUFDZCxhQUFLLGdCQUFnQjtBQUdyQixjQUFNLFdBQVcsSUFBSSxLQUFLLE1BQU0sS0FBSyxlQUFlLENBQUM7QUFDckQsWUFBSSxXQUFXLEtBQUssTUFBTTtBQUN4QixlQUFLLE9BQU87QUFDWixnQkFBTSxVQUNKLEtBQUssU0FBUyxJQUNWLHVDQUNBLEtBQUssU0FBUyxJQUNaLGlEQUNBLFFBQVEsS0FBSyxJQUFJO0FBQ3pCLGVBQUssVUFBVSxRQUFRLFNBQVMsV0FBVyxJQUFJO0FBQy9DLGVBQUssTUFBTSxLQUFLLFVBQVUsRUFBRSxRQUFRLElBQUksQ0FBQztBQUFBLFFBQzNDO0FBR0EsWUFBSSxLQUFLLGVBQWUsTUFBTSxLQUFLLENBQUMsY0FBYztBQUNoRCxnQkFBTSxVQUF1QixDQUFDLE9BQU8sV0FBVyxRQUFRO0FBQ3hELGdCQUFNLFNBQVMsUUFBUSxLQUFLLE1BQU0sS0FBSyxPQUFPLElBQUksUUFBUSxNQUFNLENBQUM7QUFDakUsZUFBSyxTQUFTLE1BQU0sSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLFNBQVMsTUFBTSxJQUFJLENBQUM7QUFDN0QsZ0JBQU0sUUFDSixXQUFXLFFBQVEsZ0JBQWdCLFdBQVcsWUFBWSxxQkFBcUI7QUFDakYsZUFBSyxVQUFVLFFBQVEsaUJBQWlCLEtBQUssV0FBVyxXQUFXLElBQUk7QUFBQSxRQUN6RTtBQUVBLFlBQUksS0FBSyxTQUFTLEtBQUssS0FBSyxTQUFTLE1BQU0sS0FBSyxDQUFDLGNBQWM7QUFDN0QsZUFBSyxNQUFNLEtBQUssVUFBVSxFQUFFLFFBQVEsSUFBSSxDQUFDO0FBQUEsUUFDM0M7QUFHQSxhQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ2QsU0FBUyxLQUFLO0FBQUEsVUFDZCxHQUFHLE1BQU07QUFBQSxVQUNULEdBQUcsTUFBTTtBQUFBLFVBQ1QsUUFBUTtBQUFBLFVBQ1IsUUFBUTtBQUFBLFVBQ1IsT0FBTyxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLEVBQUU7QUFBQSxVQUNsQyxVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxNQUFNO0FBQUEsVUFDTixZQUFZLE1BQU07QUFDaEIsaUJBQUssT0FBTyxRQUFRO0FBQ3BCLGtCQUFNLGdCQUFnQjtBQUN0QixrQkFBTSxVQUFVLFFBQVEsR0FBRyxNQUFNLFlBQVksRUFBRTtBQUMvQyxpQkFBSyxnQkFBZ0IsS0FBSztBQUMxQixpQkFBSyxNQUFNLEtBQUssY0FBYyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQzlDLGlCQUFLLGdCQUFnQixNQUFNLEdBQUcsTUFBTSxHQUFHLEVBQUU7QUFDekMsaUJBQUssa0JBQWtCLE1BQU0sR0FBRyxNQUFNLElBQUksSUFBSSxJQUFJLEdBQUcsSUFBSSxTQUFTO0FBRWxFLGlCQUFLLE9BQU8sSUFBSTtBQUFBLGNBQ2QsU0FBUyxNQUFNO0FBQUEsY0FDZixRQUFRO0FBQUEsY0FDUixRQUFRO0FBQUEsY0FDUixVQUFVO0FBQUEsY0FDVixNQUFNO0FBQUEsWUFDUixDQUFDO0FBQUEsVUFDSDtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0gsT0FBTztBQUVMLGFBQUssaUJBQWlCO0FBQ3RCLGFBQUssU0FBUztBQUNkLGFBQUssUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLFFBQVEsQ0FBQztBQUN2QyxhQUFLLG1CQUFtQjtBQUN4QixhQUFLLE1BQU0sS0FBSyxTQUFTLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFFekMsY0FBTSxjQUFjLFVBQVUsS0FBSyxNQUFNLEtBQUssRUFBRTtBQUNoRCxjQUFNLGFBQWEsVUFBVSxXQUFXLEVBQUU7QUFDMUMsYUFBSyxVQUFVO0FBQUEsVUFDYixrQkFBa0IsS0FBSyxNQUFNLEtBQUssZ0JBQWdCLFdBQVcsU0FBUyxVQUFVO0FBQUEsVUFDaEY7QUFBQSxVQUNBO0FBQUEsUUFDRjtBQUdBLGFBQUssT0FBTyxJQUFJO0FBQUEsVUFDZCxTQUFTLEtBQUs7QUFBQSxVQUNkLEdBQUcsTUFBTTtBQUFBLFVBQ1QsR0FBRyxNQUFNO0FBQUEsVUFDVCxVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsVUFDTixZQUFZLE1BQU07QUFDaEIsaUJBQUssa0JBQWtCLE1BQU0sR0FBRyxNQUFNLElBQUksSUFBSSxVQUFLLFdBQVcsSUFBSSxTQUFTO0FBQzNFLGlCQUFLLE9BQU8sSUFBSTtBQUFBLGNBQ2QsU0FBUyxLQUFLO0FBQUEsY0FDZCxPQUFPO0FBQUEsY0FDUCxHQUFHLE1BQU0sSUFBSTtBQUFBLGNBQ2IsT0FBTztBQUFBLGNBQ1AsVUFBVTtBQUFBLGNBQ1YsWUFBWSxNQUFNLEtBQUssT0FBTyxRQUFRO0FBQUEsWUFDeEMsQ0FBQztBQUFBLFVBQ0g7QUFBQSxRQUNGLENBQUM7QUFFRCxhQUFLLFFBQVEsS0FBSyxNQUFNLEtBQUssSUFBSztBQUVsQyxZQUFJLEtBQUssU0FBUyxHQUFHO0FBQ25CLGVBQUssZ0JBQWdCO0FBQ3JCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFHQSxVQUFJLEtBQUssVUFBVSxXQUFXLEtBQUssS0FBSyxhQUFhLE1BQU07QUFDekQsYUFBSyxhQUFhO0FBQUEsTUFDcEI7QUFFQSxXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFUSxrQkFBd0I7QUFDOUIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxVQUFVLFdBQVcsS0FBSztBQUMvQixXQUFLLGNBQWMsV0FBVyxLQUFLO0FBQ25DLFdBQUssZ0JBQWdCLFdBQVcsS0FBSztBQUNyQyxXQUFLLGNBQWMsV0FBVyxLQUFLO0FBQ25DLFdBQUssUUFBUTtBQUFBLElBQ2Y7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFlBQU0sUUFBUSxnQkFBZ0IsS0FBSyxNQUFNLEtBQUssYUFBYTtBQUMzRCxXQUFLLGNBQWMsS0FBSyxNQUFNLEVBQUU7QUFDaEMsVUFBSSxLQUFLLGNBQWMsU0FBUyxJQUFJO0FBQ2xDLGFBQUssY0FBYyxNQUFNO0FBQUEsTUFDM0I7QUFFQSxZQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFlBQU0sWUFBWSxLQUFLLElBQUksVUFBVSxRQUFRLE1BQU0sRUFBRSxTQUFTLEVBQUU7QUFFaEUsWUFBTSxXQUFXLEtBQUssSUFDbkIsVUFBVSxHQUFHLEdBQUcsTUFBTSxLQUFLLFdBQVcsTUFBTSxLQUFLLFdBQVcsVUFBVSxJQUFJLEVBQzFFLGVBQWUsS0FBSyxVQUFVLElBQUksRUFDbEMsV0FBVyxLQUFLO0FBRW5CLFlBQU0sVUFBVSxLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsTUFBTSxRQUFRLEVBQUUsU0FBUyxLQUFLLFNBQVM7QUFDNUUsZ0JBQVUsSUFBSSxDQUFDLFVBQVUsT0FBTyxDQUFDO0FBR2pDLFlBQU0sT0FBTyxNQUFNLEtBQUs7QUFDeEIsWUFBTSxPQUFPLE1BQU0sS0FBSztBQUN4QixnQkFBVSxRQUFRLE1BQU0sSUFBSTtBQUM1QixnQkFBVSxlQUFlLEVBQUUsV0FBVyxNQUFNLGVBQWUsS0FBSyxDQUFDO0FBRWpFLFlBQU0sS0FBZTtBQUFBLFFBQ25CLFlBQVksS0FBSztBQUFBLFFBQ2pCO0FBQUEsUUFDQSxRQUFRO0FBQUEsUUFDUjtBQUFBLFFBQ0E7QUFBQSxRQUNBLEdBQUc7QUFBQSxRQUNILEdBQUc7QUFBQSxRQUNILFdBQVcsS0FBSyxVQUFVO0FBQUEsUUFDMUIsY0FBYyxDQUFDO0FBQUEsUUFDZixrQkFBa0IsQ0FBQztBQUFBLFFBQ25CLFdBQVc7QUFBQSxRQUNYLFlBQVk7QUFBQSxRQUNaLFdBQVc7QUFBQSxNQUNiO0FBRUEsZ0JBQVUsR0FBRyxhQUFhLE1BQU07QUFDOUIsWUFBSSxLQUFLLFdBQVcsYUFBYSxHQUFHLGFBQWEsS0FBSyxtQkFBbUIsRUFBRztBQUM1RSxhQUFLLE1BQU0sa0JBQWtCO0FBQzdCLFdBQUcsYUFBYTtBQUNoQixrQkFBVSxTQUFTLEVBQUU7QUFDckIsZ0JBQVEsU0FBUyxLQUFLLFlBQVksSUFBSTtBQUN0QyxhQUFLLE1BQU0sS0FBSyxhQUFhLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFBQSxNQUMvQyxDQUFDO0FBRUQsZ0JBQVUsR0FBRyxRQUFRLENBQUMsVUFBZ0MsT0FBZSxVQUFrQjtBQUNyRixZQUFJLENBQUMsR0FBRyxXQUFZO0FBQ3BCLGtCQUFVLFlBQVksT0FBTyxLQUFLO0FBQ2xDLFdBQUcsSUFBSTtBQUNQLFdBQUcsSUFBSTtBQUNQLGNBQU0sVUFBVSxLQUFLLGlCQUFpQixPQUFPLEtBQUs7QUFDbEQsWUFBSSxTQUFTO0FBQ1gsZUFBSyxXQUFXLFNBQVMsSUFBSTtBQUFBLFFBQy9CO0FBQUEsTUFDRixDQUFDO0FBRUQsZ0JBQVUsR0FBRyxXQUFXLE1BQU07QUFDNUIsWUFBSSxDQUFDLEdBQUcsV0FBWTtBQUNwQixXQUFHLGFBQWE7QUFDaEIsa0JBQVUsU0FBUyxFQUFFO0FBQ3JCLGdCQUFRLFNBQVMsS0FBSyxTQUFTO0FBQy9CLGNBQU0sU0FBUyxLQUFLLGlCQUFpQixVQUFVLEdBQUcsVUFBVSxDQUFDO0FBQzdELFlBQUksUUFBUTtBQUNWLGVBQUssa0JBQWtCLElBQUksUUFBUSxPQUFPLENBQUM7QUFBQSxRQUM3QyxPQUFPO0FBRUwsZUFBSyxPQUFPLElBQUk7QUFBQSxZQUNkLFNBQVM7QUFBQSxZQUNULEdBQUcsS0FBSyxlQUFlLEdBQUcsU0FBUztBQUFBLFlBQ25DLEdBQUcsS0FBSztBQUFBLFlBQ1IsVUFBVTtBQUFBLFlBQ1YsTUFBTTtBQUFBLFVBQ1IsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGLENBQUM7QUFFRCxXQUFLLFVBQVUsS0FBSyxFQUFFO0FBQ3RCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssTUFBTSxLQUFLLFFBQVEsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUN4QyxXQUFLLFFBQVE7QUFBQSxJQUNmO0FBQUEsSUFFUSxpQkFBaUIsSUFBWSxJQUE0QjtBQUMvRCxpQkFBVyxDQUFDLElBQUksS0FBSyxLQUFLLEtBQUssUUFBUSxRQUFRLEdBQUc7QUFDaEQsY0FBTSxRQUFRLE1BQU0sUUFBUTtBQUM1QixjQUFNLFFBQVEsTUFBTSxTQUFTO0FBQzdCLFlBQUksTUFBTSxNQUFNLElBQUksU0FBUyxNQUFNLE1BQU0sSUFBSSxTQUFTLE1BQU0sTUFBTSxJQUFJLFNBQVMsTUFBTSxNQUFNLElBQUksT0FBTztBQUNwRyxpQkFBTztBQUFBLFFBQ1Q7QUFBQSxNQUNGO0FBQ0EsYUFBTztBQUFBLElBQ1Q7QUFBQSxJQUVRLG9CQUEwQjtBQUNoQyxXQUFLLFVBQVUsUUFBUSxDQUFDLEdBQUcsUUFBUTtBQUNqQyxVQUFFLFlBQVk7QUFDZCxVQUFFLFNBQVMsV0FBVyxRQUFRLEtBQUssQ0FBQyxFQUFFLFNBQVM7QUFBQSxNQUNqRCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsZUFBZSxXQUEyQjtBQUNoRCxhQUFPLEtBQUssSUFBSSxLQUFLLFlBQVksSUFBSSxLQUFLLFFBQVEsS0FBSyxZQUFZLEtBQUssV0FBVztBQUFBLElBQ3JGO0FBQUEsSUFFUSxnQkFBaUM7QUFDdkMsYUFBTyxLQUFLLFVBQVUsS0FBSyxDQUFDLE1BQU0sQ0FBQyxFQUFFLFNBQVMsS0FBSztBQUFBLElBQ3JEO0FBQUEsSUFFUSxnQkFBd0I7QUFDOUIsYUFBTyxLQUFLLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLLFNBQVMsQ0FBQyxDQUFDO0FBQUEsSUFDcEQ7QUFBQSxJQUVRLGtCQUF3QjtBQUM5QixVQUFJLEtBQUssUUFBUSxLQUFLLFdBQVc7QUFDL0IsYUFBSyxZQUFZLEtBQUs7QUFDdEIsYUFBSyxVQUFVLFlBQVksS0FBSyxTQUFTO0FBQUEsTUFDM0M7QUFBQSxJQUNGO0FBQUE7QUFBQSxJQUlPLE9BQU8sT0FBZSxPQUFxQjtBQUNoRCxVQUFJLEtBQUssU0FBVTtBQUNuQixZQUFNLEtBQUssS0FBSyxJQUFJLFFBQVEsS0FBTSxJQUFJO0FBQ3RDLFdBQUssWUFBWSxFQUFFO0FBQ25CLFdBQUssZUFBZSxFQUFFO0FBQUEsSUFDeEI7QUFBQSxJQUVPLElBQUksU0FBdUI7QUFDaEMsWUFBTSxPQUFPLElBQUk7QUFDakIsVUFBSSxZQUFZLEtBQUssSUFBSSxHQUFHLE9BQU87QUFDbkMsYUFBTyxZQUFZLE1BQVE7QUFDekIsY0FBTSxLQUFLLEtBQUssSUFBSSxNQUFNLFNBQVM7QUFDbkMsYUFBSyxlQUFlLEVBQUU7QUFDdEIscUJBQWE7QUFBQSxNQUNmO0FBQUEsSUFDRjtBQUFBLElBRVEsZUFBZSxJQUFrQjtBQUV2QyxZQUFNLFlBQVksS0FBSyxXQUFXLGFBQWEsS0FBSyxtQkFBbUIsSUFBSSxLQUFLO0FBQ2hGLFdBQUssY0FBYyxLQUFLLGFBQWEsWUFBWSxNQUFNO0FBQ3ZELFdBQUssY0FBYztBQUduQixVQUFJLEtBQUssV0FBVyxTQUFTO0FBQzNCLGNBQU0sT0FBTyxLQUFLLElBQUksS0FBSyxLQUFLLGFBQWEsS0FBSyxTQUFTO0FBQzNELGFBQUssZUFBZSxRQUFRLENBQUMsS0FBSyxNQUFNO0FBQ3RDLGNBQUksV0FBVyxJQUFJLEVBQUUsU0FBUyxLQUFLLFNBQVM7QUFDNUMsZ0JBQU0sU0FBVSxLQUFLLEtBQUssTUFBTSxRQUFRLEtBQUssT0FBTyxLQUFLLGVBQWUsV0FBVztBQUNuRixjQUFJLFlBQVksS0FBSyxZQUFZLE9BQU8sS0FBSyxLQUFLO0FBQUEsUUFDcEQsQ0FBQztBQUNEO0FBQUEsTUFDRjtBQUVBLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFHL0IsVUFBSSxLQUFLLG1CQUFtQixHQUFHO0FBQzdCLGFBQUssbUJBQW1CLEtBQUssSUFBSSxHQUFHLEtBQUssbUJBQW1CLEVBQUU7QUFDOUQsWUFBSSxLQUFLLHFCQUFxQixHQUFHO0FBQy9CLGVBQUssUUFBUTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBR0EsWUFBTSxnQkFBZ0IsS0FBSyxJQUFJLEtBQUssT0FBTyxLQUFLLE9BQU8sS0FBSyxJQUFJO0FBQ2hFLFdBQUssY0FBYztBQUNuQixZQUFNLFdBQVc7QUFDakIsVUFBSSxLQUFLLGNBQWMsR0FBRztBQUN4QixZQUFJLEtBQUssVUFBVSxTQUFTLFVBQVU7QUFDcEMsZUFBSyxVQUFVO0FBQ2YsZUFBSyxhQUFhO0FBQUEsUUFDcEIsT0FBTztBQUVMLGVBQUssYUFBYTtBQUFBLFFBQ3BCO0FBQUEsTUFDRjtBQUdBLFlBQU0sWUFBWTtBQUNsQixpQkFBVyxLQUFLLEtBQUssV0FBVztBQUM5QixZQUFJLEVBQUUsY0FBYyxFQUFFLFVBQVc7QUFDakMsY0FBTSxVQUFVLEtBQUssZUFBZSxFQUFFLFNBQVM7QUFDL0MsWUFBSSxFQUFFLElBQUksU0FBUztBQUNqQixZQUFFLElBQUksS0FBSyxJQUFJLFNBQVMsRUFBRSxJQUFJLFlBQVksRUFBRTtBQUFBLFFBQzlDLFdBQVcsRUFBRSxJQUFJLFNBQVM7QUFDeEIsWUFBRSxJQUFJLEtBQUssSUFBSSxTQUFTLEVBQUUsSUFBSSxZQUFZLEVBQUU7QUFBQSxRQUM5QztBQUNBLFVBQUUsSUFBSSxLQUFLO0FBQ1gsVUFBRSxPQUFPLFlBQVksRUFBRSxHQUFHLEVBQUUsQ0FBQztBQUFBLE1BQy9CO0FBR0EsWUFBTSxnQkFBZ0IsS0FBSyxVQUFVLFVBQVU7QUFDL0MsVUFBSSxlQUFlO0FBQ2pCLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssY0FBYyxXQUFXLElBQUk7QUFDbEMsYUFBSyxnQkFBZ0IsV0FBVyxJQUFJO0FBQ3BDLGFBQUssY0FBYyxXQUFXLElBQUk7QUFDbEMsY0FBTSxRQUFRLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssa0JBQWtCLEtBQUssb0JBQW9CLEdBQUcsQ0FBQztBQUNwRixhQUFLLGdCQUFnQixRQUFRLE1BQU0sT0FBTyxDQUFDO0FBRTNDLFlBQUksS0FBSyxtQkFBbUIsS0FBSyxvQkFBb0I7QUFDbkQsZUFBSyxrQkFBa0I7QUFDdkIsZUFBSyxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssUUFBUSxDQUFDO0FBQ3ZDLGVBQUssU0FBUztBQUNkLGVBQUssTUFBTSxLQUFLLFNBQVMsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUN6QyxlQUFLLFFBQVEsS0FBSyxNQUFNLEtBQUssSUFBSztBQUNsQyxlQUFLLFVBQVUsUUFBUSx1RUFBa0UsU0FBUyxJQUFJO0FBRXRHLGdCQUFNLFFBQVEsS0FBSyxjQUFjO0FBQ2pDLGNBQUksT0FBTztBQUNULGlCQUFLLFlBQVksS0FBSyxVQUFVLE9BQU8sQ0FBQyxNQUFNLEVBQUUsZUFBZSxNQUFNLFVBQVU7QUFDL0Usa0JBQU0sT0FBTyxRQUFRO0FBQ3JCLGlCQUFLLGtCQUFrQjtBQUFBLFVBQ3pCO0FBQ0EsY0FBSSxLQUFLLFNBQVMsR0FBRztBQUNuQixpQkFBSyxnQkFBZ0I7QUFDckI7QUFBQSxVQUNGO0FBQ0EsZUFBSyxRQUFRO0FBQUEsUUFDZjtBQUFBLE1BQ0YsV0FBVyxLQUFLLGtCQUFrQixHQUFHO0FBQ25DLGFBQUssa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssa0JBQWtCLEtBQUssR0FBRztBQUNsRSxZQUFJLEtBQUssbUJBQW1CLE1BQU07QUFDaEMsZUFBSyxjQUFjLFdBQVcsS0FBSztBQUNuQyxlQUFLLGdCQUFnQixXQUFXLEtBQUs7QUFDckMsZUFBSyxjQUFjLFdBQVcsS0FBSztBQUFBLFFBQ3JDLE9BQU87QUFDTCxnQkFBTSxRQUFRLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssa0JBQWtCLEtBQUssb0JBQW9CLEdBQUcsQ0FBQztBQUNwRixlQUFLLGdCQUFnQixRQUFRLE1BQU0sT0FBTyxDQUFDO0FBQUEsUUFDN0M7QUFBQSxNQUNGO0FBR0EsVUFBSSxLQUFLLFNBQVMsbUJBQW1CLEdBQUc7QUFDdEMsYUFBSyxTQUFTLG1CQUFtQixLQUFLLElBQUksR0FBRyxLQUFLLFNBQVMsbUJBQW1CLEVBQUU7QUFDaEYsYUFBSyxlQUFlLEtBQUs7QUFDekIsY0FBTSxhQUFhLEtBQUssUUFBUSxLQUFLLEtBQUssSUFBSSxLQUFLLGNBQWMsR0FBRyxJQUFJO0FBQ3hFLGNBQU0sYUFBYSxLQUFLLFFBQVEsS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssV0FBVyxDQUFDLElBQUk7QUFDNUUsYUFBSyxVQUFVLElBQUksY0FBQUEsUUFBTyxLQUFLLE9BQU8sS0FBSyxVQUFVLEdBQUcsWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLENBQUMsQ0FBQztBQUN2RixhQUFLLFVBQVUsSUFBSSxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLFVBQVUsR0FBRyxZQUFZLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBRXZGLGFBQUssb0JBQW9CO0FBQ3pCLFlBQUksS0FBSyxvQkFBb0IsR0FBRztBQUM5QixnQkFBTSxTQUFTLEtBQUssY0FBYztBQUNsQyxjQUFJLFVBQVUsT0FBTyxLQUFLLEtBQUssUUFBUSxLQUFLO0FBQzFDLGlCQUFLLFdBQVcsT0FBTyxNQUFNLE9BQU8sSUFBSTtBQUN4QyxpQkFBSyxrQkFBa0IsUUFBUSxPQUFPLE1BQU0sT0FBTyxNQUFNLENBQUM7QUFDMUQsaUJBQUssbUJBQW1CO0FBQUEsVUFDMUI7QUFBQSxRQUNGO0FBRUEsWUFBSSxLQUFLLFNBQVMsb0JBQW9CLEdBQUc7QUFDdkMsZUFBSyxVQUFVLFdBQVcsS0FBSztBQUMvQixlQUFLLFVBQVUsUUFBUSx1Q0FBdUMsUUFBUSxJQUFJO0FBQzFFLGVBQUssUUFBUTtBQUFBLFFBQ2Y7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsUUFBRSxNQUFNO0FBQ1IsUUFBRSxVQUFVLEdBQUcsU0FBVSxJQUFJO0FBQzdCLFlBQU0sT0FBTyxLQUFLLFlBQVk7QUFDOUIsWUFBTSxRQUFRLEtBQUssYUFBYTtBQUNoQyxlQUFTLElBQUksT0FBTyxLQUFLLFlBQVksSUFBSSxPQUFPLEtBQUssSUFBSTtBQUN2RCxVQUFFLFlBQVksR0FBRyxLQUFLLFFBQVEsSUFBSSxHQUFHLEtBQUssUUFBUSxFQUFFO0FBQUEsTUFDdEQ7QUFBQSxJQUNGO0FBQUEsSUFFUSxnQkFBZ0IsR0FBVyxHQUFXLE9BQXFCO0FBQ2pFLFlBQU0sVUFBVSxLQUFLLElBQUksVUFBVSxHQUFHLEdBQUcsY0FBYztBQUFBLFFBQ3JELE9BQU8sRUFBRSxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsUUFDM0IsT0FBTyxFQUFFLEtBQUssR0FBRyxLQUFLLElBQUk7QUFBQSxRQUMxQixPQUFPLEVBQUUsT0FBTyxLQUFLLEtBQUssRUFBRTtBQUFBLFFBQzVCLE9BQU8sRUFBRSxPQUFPLEdBQUcsS0FBSyxFQUFFO0FBQUEsUUFDMUIsVUFBVTtBQUFBLFFBQ1YsVUFBVTtBQUFBLFFBQ1YsVUFBVTtBQUFBLE1BQ1osQ0FBQztBQUNELGNBQVEsU0FBUyxFQUFFO0FBQ25CLGNBQVEsUUFBUSxLQUFLO0FBQ3JCLFdBQUssS0FBSyxZQUFZLEtBQUssTUFBTSxRQUFRLFFBQVEsQ0FBQztBQUFBLElBQ3BEO0FBQUEsSUFFUSxrQkFBa0IsR0FBVyxHQUFXLE9BQWUsT0FBcUI7QUFDbEYsWUFBTSxNQUFNLEtBQUssSUFDZCxLQUFLLEdBQUcsR0FBRyxPQUFPO0FBQUEsUUFDakIsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsV0FBVztBQUFBLFFBQ1g7QUFBQSxRQUNBLFFBQVE7QUFBQSxRQUNSLGlCQUFpQjtBQUFBLE1BQ25CLENBQUMsRUFDQSxVQUFVLEtBQUssR0FBRyxFQUNsQixTQUFTLEVBQUU7QUFFZCxXQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ2QsU0FBUztBQUFBLFFBQ1QsR0FBRyxJQUFJO0FBQUEsUUFDUCxPQUFPO0FBQUEsUUFDUCxVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixZQUFZLE1BQU0sSUFBSSxRQUFRO0FBQUEsTUFDaEMsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVRLFlBQVksSUFBa0I7QUFDcEMsVUFBSSxDQUFDLFVBQVUsWUFBYTtBQUM1QixZQUFNLE9BQU8sVUFBVSxZQUFZO0FBQ25DLFlBQU0sTUFBTSxPQUFPLENBQUM7QUFDcEIsVUFBSSxDQUFDLElBQUs7QUFFVixXQUFLLHFCQUFxQixLQUFLLElBQUksR0FBRyxLQUFLLHFCQUFxQixFQUFFO0FBRWxFLFlBQU0sVUFBVSxJQUFJLFFBQVEsSUFBSSxDQUFDLE1BQU0sRUFBRSxPQUFPO0FBQ2hELFlBQU0sY0FBYyxDQUFDLFFBQWdCLFFBQVEsUUFBUSxHQUFHLEtBQUssQ0FBQyxLQUFLLG1CQUFtQixHQUFHLENBQUM7QUFFMUYsVUFBSSxLQUFLLFdBQVcsWUFBWSxZQUFZLENBQUMsS0FBSyxZQUFZLENBQUMsSUFBSTtBQUNqRSxhQUFLLGNBQWM7QUFBQSxNQUNyQixXQUFXLEtBQUssV0FBVyxXQUFXO0FBQ3BDLGNBQU0sTUFBTSxPQUFPLFVBQVUsQ0FBQyxNQUFNLEVBQUUsT0FBTyxLQUFLLGFBQWE7QUFDL0QsY0FBTSxNQUFNLElBQUksS0FBSyxDQUFDLEtBQUs7QUFDM0IsY0FBTSxNQUFNLElBQUksS0FBSyxDQUFDLEtBQUs7QUFDM0IsWUFBSSxLQUFLLHNCQUFzQixHQUFHO0FBQ2hDLGNBQUksVUFBVTtBQUNkLGNBQUksTUFBTSxRQUFRLFlBQVksRUFBRSxFQUFHLFlBQVcsTUFBTSxLQUFLLE9BQU87QUFBQSxtQkFDdkQsTUFBTSxTQUFTLFlBQVksRUFBRSxFQUFHLFlBQVcsTUFBTSxJQUFJLE9BQU8sVUFBVSxPQUFPO0FBQUEsbUJBQzdFLE1BQU0sUUFBUSxZQUFZLEVBQUUsRUFBRyxZQUFXLE1BQU0sS0FBSyxPQUFPO0FBQUEsbUJBQzVELE1BQU0sU0FBUyxZQUFZLEVBQUUsRUFBRyxZQUFXLE1BQU0sS0FBSyxPQUFPO0FBRXRFLGNBQUksWUFBWSxLQUFLO0FBQ25CLGlCQUFLLFdBQVcsT0FBTyxPQUFPLEVBQUUsSUFBSSxLQUFLO0FBQ3pDLGlCQUFLLHFCQUFxQjtBQUFBLFVBQzVCO0FBQUEsUUFDRjtBQUVBLFlBQUksWUFBWSxDQUFDLEVBQUcsTUFBSyxrQkFBa0IsS0FBSyxhQUFhO0FBQzdELFlBQUksWUFBWSxDQUFDLEVBQUcsTUFBSyxlQUFlLEtBQUs7QUFDN0MsWUFBSSxZQUFZLENBQUMsRUFBRyxNQUFLLGVBQWUsU0FBUztBQUNqRCxZQUFJLFlBQVksQ0FBQyxFQUFHLE1BQUssZUFBZSxRQUFRO0FBQUEsTUFDbEQ7QUFFQSxXQUFLLHFCQUFxQjtBQUFBLElBQzVCO0FBQUE7QUFBQSxJQUlPLGlCQUE4QjtBQUNuQyxZQUFNLFNBQVMsS0FBSyxjQUFjO0FBQ2xDLFlBQU0sbUJBQWdELFNBQ2xEO0FBQUEsUUFDRSxZQUFZLE9BQU87QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLGNBQWMsQ0FBQyxHQUFHLE9BQU8sWUFBWTtBQUFBLFFBQ3JDLGtCQUFrQixDQUFDLEdBQUcsT0FBTyxnQkFBZ0I7QUFBQSxRQUM3QyxXQUFXLE9BQU87QUFBQSxNQUNwQixJQUNBO0FBRUosYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixPQUFPLEtBQUs7QUFBQSxRQUNaLFdBQVcsS0FBSztBQUFBLFFBQ2hCLFFBQVEsS0FBSztBQUFBLFFBQ2IsWUFBWSxLQUFLLGNBQWM7QUFBQSxRQUMvQixZQUFZLEtBQUs7QUFBQSxRQUNqQixNQUFNLEtBQUs7QUFBQSxRQUNYLE9BQU8sS0FBSztBQUFBLFFBQ1osVUFBVSxLQUFLO0FBQUEsUUFDZixjQUFjLEtBQUs7QUFBQSxRQUNuQixlQUFlLEtBQUs7QUFBQSxRQUNwQixZQUFZLEtBQUssVUFBVTtBQUFBLFFBQzNCLGVBQWUsY0FBQUEsUUFBTyxLQUFLLE1BQU0sS0FBSyxrQkFBa0IsS0FBSyxvQkFBb0IsR0FBRyxDQUFDO0FBQUEsUUFDckYsa0JBQWtCLEtBQUs7QUFBQSxRQUN2QixlQUFlLEtBQUs7QUFBQSxRQUNwQixVQUFVLEVBQUUsR0FBRyxLQUFLLFNBQVM7QUFBQSxRQUM3QixZQUFZO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxJQUVPLGtCQUE0QztBQUNqRCxhQUFPLEVBQUUsR0FBRyxLQUFLLE1BQU0sS0FBSyxLQUFLLEdBQUcsR0FBRyxLQUFLLE1BQU0sS0FBSyxLQUFLLEVBQUU7QUFBQSxJQUNoRTtBQUFBLElBRVEsVUFBZ0I7QUFDdEIsV0FBSyxXQUFXLFlBQVksS0FBSyxlQUFlLENBQUM7QUFBQSxJQUNuRDtBQUFBLEVBQ0Y7OztBRWp2Q0EscUJBQXlCO0FBR3pCLE1BQU8sd0JBQVEsYUFBQUM7OztBQ1NSLE1BQU0sWUFBTixjQUF3QixzQkFBNEI7QUFBQSxJQUNqRDtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsYUFBNEI7QUFBQSxJQUM1QixzQkFBc0I7QUFBQSxJQUN0QixrQkFBa0I7QUFBQSxJQUUxQixjQUFjO0FBQ1osWUFBTTtBQUNOLFdBQUssU0FBUyxTQUFTLGVBQWUsU0FBUztBQUMvQyxXQUFLLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFDdkQsV0FBSyxVQUFVLFNBQVMsZUFBZSxXQUFXO0FBQ2xELFdBQUssU0FBUyxTQUFTLGVBQWUsVUFBVTtBQUNoRCxXQUFLLFdBQVcsU0FBUyxlQUFlLFlBQVk7QUFDcEQsV0FBSyxVQUFVLFNBQVMsZUFBZSxXQUFXO0FBQ2xELFdBQUssVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNqRCxXQUFLLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFDdkQsV0FBSyxVQUFVLFNBQVMsZUFBZSxjQUFjO0FBRXJELFdBQUssY0FBYyxTQUFTLGVBQWUsWUFBWTtBQUN2RCxXQUFLLGVBQWUsU0FBUyxlQUFlLGFBQWE7QUFDekQsV0FBSyxhQUFhLFNBQVMsZUFBZSxXQUFXO0FBQ3JELFdBQUssZ0JBQWdCLFNBQVMsZUFBZSxjQUFjO0FBQzNELFdBQUssY0FBYyxTQUFTLGVBQWUsWUFBWTtBQUN2RCxXQUFLLGFBQWEsU0FBUyxlQUFlLGdCQUFnQjtBQUUxRCxXQUFLLFlBQVksU0FBUyxlQUFlLFNBQVM7QUFDbEQsV0FBSyxnQkFBZ0IsU0FBUyxlQUFlLGFBQWE7QUFDMUQsV0FBSyxlQUFlLFNBQVMsZUFBZSxZQUFZO0FBQ3hELFdBQUssY0FBYyxTQUFTLGVBQWUsZUFBZTtBQUMxRCxXQUFLLGtCQUFrQixTQUFTLGVBQWUsbUJBQW1CO0FBQ2xFLFdBQUssaUJBQWlCLFNBQVMsZUFBZSxrQkFBa0I7QUFFaEUsV0FBSyxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQ3ZELFdBQUssZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFDN0QsV0FBSyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ25ELFdBQUssZUFBZSxTQUFTLGVBQWUsZ0JBQWdCO0FBQzVELFdBQUssdUJBQXVCLFNBQVMsZUFBZSx3QkFBd0I7QUFFNUUsV0FBSyxZQUFZLFNBQVMsZUFBZSxjQUFjO0FBQ3ZELFdBQUssYUFBYSxTQUFTLGVBQWUsV0FBVztBQUNyRCxXQUFLLFlBQVksU0FBUyxlQUFlLFVBQVU7QUFDbkQsV0FBSyxlQUFlLFNBQVMsZUFBZSxhQUFhO0FBQ3pELFdBQUssY0FBYyxTQUFTLGVBQWUsWUFBWTtBQUV2RCxXQUFLLGtCQUFrQixPQUFPLGFBQWEsbUJBQW1CLEVBQUUsV0FBVztBQUMzRSxXQUFLLGdCQUFnQjtBQUNyQixXQUFLLFdBQVc7QUFBQSxJQUNsQjtBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFVBQUksS0FBSyxpQkFBaUI7QUFDeEIsYUFBSyxxQkFBcUIsY0FDeEI7QUFDRixhQUFLLFdBQVcsY0FBYztBQUFBLE1BQ2hDLE9BQU87QUFDTCxhQUFLLHFCQUFxQixjQUN4QjtBQUNGLGFBQUssV0FBVyxjQUFjO0FBQUEsTUFDaEM7QUFBQSxJQUNGO0FBQUEsSUFFUSxhQUFtQjtBQUN6QixXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQ2hFLFdBQUssYUFBYSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssS0FBSyxTQUFTLENBQUM7QUFDdEUsV0FBSyxXQUFXLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxLQUFLLFNBQVMsQ0FBQztBQUNwRSxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEtBQUssWUFBWSxDQUFDO0FBRXBFLFdBQUssVUFBVSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssS0FBSyxXQUFXLEtBQUssQ0FBQztBQUMxRSxXQUFLLGNBQWMsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLEtBQUssV0FBVyxTQUFTLENBQUM7QUFDbEYsV0FBSyxhQUFhLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxLQUFLLFdBQVcsUUFBUSxDQUFDO0FBR2hGLFdBQUssV0FBVyxpQkFBaUIsU0FBUyxDQUFDLE1BQU07QUFDL0MsWUFBSSxFQUFFLFdBQVcsS0FBSyxZQUFZO0FBQ2hDLGVBQUssS0FBSyxPQUFPO0FBQUEsUUFDbkI7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxjQUFjLE9BQXNCO0FBQ3pDLFdBQUssUUFBUSxjQUFjLFFBQVEsZUFBZTtBQUFBLElBQ3BEO0FBQUEsSUFFTyxVQUFVLFNBQWlCLE9BQXFDLFFBQVEsYUFBYSxNQUFZO0FBQ3RHLFdBQUssUUFBUSxjQUFjO0FBQzNCLFdBQUssUUFBUSxZQUFZLHdCQUF3QixTQUFTLFNBQVMsS0FBSyxJQUFJO0FBQzVFLFVBQUksS0FBSyxlQUFlLE1BQU07QUFDNUIsZUFBTyxhQUFhLEtBQUssVUFBVTtBQUFBLE1BQ3JDO0FBQ0EsV0FBSyxhQUFhLE9BQU8sV0FBVyxNQUFNO0FBQ3hDLGFBQUssUUFBUSxVQUFVLE9BQU8sU0FBUztBQUN2QyxhQUFLLGFBQWE7QUFBQSxNQUNwQixHQUFHLFVBQVU7QUFBQSxJQUNmO0FBQUEsSUFFTyxPQUFPLE1BQXlCO0FBQ3JDLFlBQU0sWUFBWSxLQUFLLFdBQVc7QUFDbEMsWUFBTSxVQUFVLEtBQUssV0FBVztBQUNoQyxZQUFNLGFBQWEsS0FBSyxXQUFXO0FBRW5DLFdBQUssT0FBTyxVQUFVLE9BQU8sV0FBVyxTQUFTO0FBQ2pELFdBQUssV0FBVyxVQUFVLE9BQU8sV0FBVyxTQUFTO0FBQ3JELFdBQUssV0FBVyxVQUFVLE9BQU8sVUFBVSxDQUFDLE9BQU87QUFDbkQsV0FBSyxjQUFjLFVBQVUsT0FBTyxVQUFVLENBQUMsVUFBVTtBQUV6RCxXQUFLLFFBQVEsY0FBYyxLQUFLLE1BQU0sZUFBZTtBQUNyRCxXQUFLLE9BQU8sY0FBYyxHQUFHLEtBQUssSUFBSTtBQUN0QyxXQUFLLFNBQVMsY0FBYyxJQUFJLEtBQUssVUFBVSxZQUFZLEtBQUssTUFBTTtBQUN0RSxXQUFLLFNBQVMsVUFBVSxPQUFPLE9BQU8sS0FBSyxjQUFjLENBQUM7QUFHMUQsVUFBSSxLQUFLLFFBQVEsc0JBQXNCLEtBQUssVUFBVTtBQUNwRCxhQUFLLFFBQVEsWUFBWTtBQUN6QixpQkFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFVBQVUsS0FBSztBQUN0QyxnQkFBTSxNQUFNLFNBQVMsY0FBYyxNQUFNO0FBQ3pDLGNBQUksWUFBWTtBQUNoQixlQUFLLFFBQVEsWUFBWSxHQUFHO0FBQUEsUUFDOUI7QUFBQSxNQUNGO0FBQ0EsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLFVBQVUsS0FBSztBQUN0QyxjQUFNLE1BQU0sS0FBSyxRQUFRLFNBQVMsQ0FBQztBQUNuQyxZQUFJLEtBQUs7QUFDUCxjQUFJLFVBQVUsT0FBTyxRQUFRLEtBQUssS0FBSyxLQUFLO0FBQUEsUUFDOUM7QUFBQSxNQUNGO0FBR0EsV0FBSyxZQUFZLGNBQ2YsS0FBSyxTQUFTLG1CQUFtQixJQUM3QixHQUFHLEtBQUssS0FBSyxLQUFLLFNBQVMsZ0JBQWdCLENBQUMsTUFDNUMsR0FBRyxLQUFLLFNBQVMsR0FBRztBQUMxQixXQUFLLFVBQVUsVUFBVSxPQUFPLFVBQVUsS0FBSyxTQUFTLG1CQUFtQixDQUFDO0FBQzVFLFdBQUssVUFBVSxXQUFXLEtBQUssU0FBUyxPQUFPLEtBQUssS0FBSyxTQUFTLG9CQUFvQjtBQUV0RixXQUFLLGdCQUFnQixjQUFjLEdBQUcsS0FBSyxTQUFTLE9BQU87QUFDM0QsV0FBSyxjQUFjLFdBQ2pCLEtBQUssU0FBUyxXQUFXLEtBQUssQ0FBQyxLQUFLLGNBQWMsS0FBSyxXQUFXO0FBRXBFLFdBQUssZUFBZSxjQUFjLEdBQUcsS0FBSyxTQUFTLE1BQU07QUFDekQsV0FBSyxhQUFhLFdBQVcsS0FBSyxTQUFTLFVBQVUsS0FBSyxLQUFLLGNBQWM7QUFHN0UsV0FBSyxxQkFBcUIsS0FBSyxZQUFZLEtBQUssbUJBQW1CLENBQUM7QUFHcEUsVUFBSSxZQUFZO0FBQ2QsYUFBSyxXQUFXLGNBQWMsS0FBSyxNQUFNLGVBQWU7QUFDeEQsYUFBSyxVQUFVLGNBQWMsS0FBSyxVQUFVLGVBQWU7QUFDM0QsYUFBSyxhQUFhLGNBQWMsR0FBRyxLQUFLLFlBQVk7QUFDcEQsYUFBSyxZQUFZLGNBQWMsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLEtBQUssTUFBTSxLQUFLLGFBQWEsQ0FBQyxDQUFDLENBQUMsS0FBSyxLQUFLLFVBQVU7QUFDdkcsWUFBSSxLQUFLLGdCQUFnQixJQUFJO0FBQzNCLGVBQUssVUFBVSxjQUFjO0FBQUEsUUFDL0IsV0FBVyxLQUFLLGdCQUFnQixJQUFJO0FBQ2xDLGVBQUssVUFBVSxjQUFjO0FBQUEsUUFDL0IsT0FBTztBQUNMLGVBQUssVUFBVSxjQUFjO0FBQUEsUUFDL0I7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRVEscUJBQXFCLE1BQW1DLFVBQXlCO0FBQ3ZGLFlBQU0sTUFBTSxPQUNSLEdBQUcsS0FBSyxVQUFVLElBQUksS0FBSyxhQUFhLEtBQUssR0FBRyxDQUFDLElBQUksS0FBSyxpQkFBaUIsS0FBSyxHQUFHLENBQUMsSUFBSSxLQUFLLFlBQVksSUFBSSxDQUFDLElBQUksV0FBVyxJQUFJLENBQUMsS0FDbEk7QUFFSixVQUFJLFFBQVEsS0FBSyxvQkFBcUI7QUFDdEMsV0FBSyxzQkFBc0I7QUFFM0IsVUFBSSxDQUFDLE1BQU07QUFDVCxhQUFLLFlBQVksY0FBYztBQUMvQixhQUFLLGFBQWEsY0FBYztBQUNoQyxhQUFLLFdBQVcsY0FBYztBQUM5QixhQUFLLFdBQVcsWUFBWTtBQUM1QixhQUFLLGNBQWMsWUFDakI7QUFDRixhQUFLLFlBQVksWUFBWTtBQUM3QjtBQUFBLE1BQ0Y7QUFFQSxZQUFNLEVBQUUsT0FBTyxjQUFjLGtCQUFrQixVQUFVLElBQUk7QUFDN0QsWUFBTSxZQUFZLE1BQU0sTUFBTSxPQUFPLENBQUMsTUFBTSxDQUFDLEVBQUUsWUFBWTtBQUMzRCxZQUFNLGdCQUFnQixNQUFNLE1BQU0sS0FBSyxDQUFDLE1BQU0sRUFBRSxZQUFZO0FBRTVELFdBQUssWUFBWSxjQUFjLE1BQU07QUFDckMsV0FBSyxhQUFhLGNBQWMsTUFBTSxNQUFNLE1BQU07QUFFbEQsVUFBSSxpQkFBaUIsQ0FBQyxXQUFXO0FBQy9CLGFBQUssV0FBVyxjQUFjLGVBQVksYUFBYSxNQUFNLElBQUksVUFBVSxNQUFNO0FBQ2pGLGFBQUssV0FBVyxZQUFZO0FBQUEsTUFDOUIsT0FBTztBQUNMLGFBQUssV0FBVyxjQUFjLFNBQVMsYUFBYSxNQUFNLElBQUksVUFBVSxNQUFNO0FBQzlFLGFBQUssV0FBVyxZQUFZO0FBQUEsTUFDOUI7QUFHQSxZQUFNLE9BQU8sTUFBTTtBQUVuQixZQUFNLFVBQXVCLENBQUM7QUFDOUIsaUJBQVcsUUFBUSxNQUFNLE9BQU87QUFDOUIsY0FBTSxNQUFNLEtBQUssUUFBUSxLQUFLLE1BQU07QUFDcEMsWUFBSSxRQUFRLElBQUk7QUFDZCxrQkFBUSxLQUFLO0FBQUEsWUFDWCxPQUFPO0FBQUEsWUFDUCxLQUFLLE1BQU0sS0FBSyxPQUFPO0FBQUEsWUFDdkIsUUFBUSxLQUFLO0FBQUEsWUFDYixjQUFjLFFBQVEsS0FBSyxZQUFZO0FBQUEsVUFDekMsQ0FBQztBQUFBLFFBQ0g7QUFBQSxNQUNGO0FBQ0EsY0FBUSxLQUFLLENBQUMsR0FBRyxNQUFNLEVBQUUsUUFBUSxFQUFFLEtBQUs7QUFFeEMsV0FBSyxjQUFjLFlBQVk7QUFDL0IsVUFBSSxTQUFTO0FBQ2IsaUJBQVcsS0FBSyxTQUFTO0FBQ3ZCLFlBQUksRUFBRSxRQUFRLE9BQVE7QUFDdEIsWUFBSSxFQUFFLFFBQVEsUUFBUTtBQUNwQixlQUFLLGNBQWMsWUFBWSxTQUFTLGVBQWUsS0FBSyxNQUFNLFFBQVEsRUFBRSxLQUFLLENBQUMsQ0FBQztBQUFBLFFBQ3JGO0FBQ0EsY0FBTSxPQUFPLFNBQVMsY0FBYyxNQUFNO0FBQzFDLGFBQUssWUFBWTtBQUNqQixhQUFLLGNBQWMsS0FBSyxNQUFNLEVBQUUsT0FBTyxFQUFFLEdBQUc7QUFFNUMsY0FBTSxVQUFVLGFBQWEsU0FBUyxFQUFFLE1BQU07QUFDOUMsY0FBTSxlQUFlLGlCQUFpQixTQUFTLEVBQUUsTUFBTTtBQUV2RCxZQUFJLFNBQVM7QUFDWCxlQUFLLFVBQVUsSUFBSSxPQUFPO0FBQUEsUUFDNUIsV0FBVyxjQUFjO0FBQ3ZCLGVBQUssVUFBVSxJQUFJLGlCQUFpQjtBQUFBLFFBQ3RDLFdBQVcsYUFBYSxFQUFFLGNBQWM7QUFDdEMsZUFBSyxVQUFVLElBQUksb0JBQW9CO0FBQUEsUUFDekM7QUFFQSxhQUFLLGlCQUFpQixTQUFTLENBQUMsT0FBTztBQUNyQyxhQUFHLGdCQUFnQjtBQUNuQixlQUFLLEtBQUssYUFBYSxFQUFFLE1BQU07QUFBQSxRQUNqQyxDQUFDO0FBQ0QsYUFBSyxjQUFjLFlBQVksSUFBSTtBQUNuQyxpQkFBUyxFQUFFO0FBQUEsTUFDYjtBQUNBLFVBQUksU0FBUyxLQUFLLFFBQVE7QUFDeEIsYUFBSyxjQUFjLFlBQVksU0FBUyxlQUFlLEtBQUssTUFBTSxNQUFNLENBQUMsQ0FBQztBQUFBLE1BQzVFO0FBR0EsV0FBSyxZQUFZLFlBQVk7QUFDN0IsaUJBQVcsUUFBUSxNQUFNLE9BQU87QUFDOUIsWUFBSSxhQUFhLFNBQVMsS0FBSyxFQUFFLEdBQUc7QUFDbEMsZ0JBQU0sTUFBTSxTQUFTLGNBQWMsTUFBTTtBQUN6QyxjQUFJLFlBQVk7QUFDaEIsY0FBSSxjQUFjLFVBQUssS0FBSyxLQUFLO0FBQ2pDLGVBQUssWUFBWSxZQUFZLEdBQUc7QUFBQSxRQUNsQyxXQUFXLGlCQUFpQixTQUFTLEtBQUssRUFBRSxHQUFHO0FBQzdDLGdCQUFNLE1BQU0sU0FBUyxjQUFjLE1BQU07QUFDekMsY0FBSSxZQUFZO0FBQ2hCLGNBQUksY0FBYyxVQUFLLEtBQUssS0FBSztBQUNqQyxlQUFLLFlBQVksWUFBWSxHQUFHO0FBQUEsUUFDbEM7QUFBQSxNQUNGO0FBQ0EsVUFBSSxLQUFLLFlBQVksc0JBQXNCLEtBQUssVUFBVTtBQUN4RCxjQUFNLE1BQU0sU0FBUyxjQUFjLE1BQU07QUFDekMsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYztBQUNsQixhQUFLLFlBQVksWUFBWSxHQUFHO0FBQUEsTUFDbEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FQbFRBLGlCQUFlLFlBQTJCO0FBRXhDLFFBQUksU0FBUyxPQUFPLE9BQU87QUFDekIsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksY0FBYztBQUNoQyxTQUFLLE1BQU0sUUFBUTtBQUVuQixVQUFNLFVBQVUsSUFBSSxVQUFVO0FBQzlCLFlBQVEsY0FBYyxNQUFNLFFBQVEsQ0FBQztBQUVyQyxRQUFJLFlBQVksTUFBTSxVQUFrQiw0QkFBNEIsQ0FBQztBQUNyRSxRQUFJLENBQUMsT0FBTyxTQUFTLFNBQVMsS0FBSyxZQUFZLEdBQUc7QUFDaEQsa0JBQVk7QUFBQSxJQUNkO0FBRUEsVUFBTSxRQUFRLElBQUksY0FBYztBQUVoQyxRQUFJLGlCQUE4QjtBQUFBLE1BQ2hDLFFBQVE7QUFBQSxNQUNSLE9BQU87QUFBQSxNQUNQO0FBQUEsTUFDQSxRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixPQUFPO0FBQUEsTUFDUCxVQUFVO0FBQUEsTUFDVixjQUFjO0FBQUEsTUFDZCxlQUFlO0FBQUEsTUFDZixZQUFZO0FBQUEsTUFDWixlQUFlO0FBQUEsTUFDZixrQkFBa0I7QUFBQSxNQUNsQixlQUFlO0FBQUEsTUFDZixVQUFVLEVBQUUsS0FBSyxHQUFHLFNBQVMsR0FBRyxRQUFRLEdBQUcsa0JBQWtCLEVBQUU7QUFBQSxNQUMvRCxZQUFZO0FBQUEsSUFDZDtBQUVBLFVBQU07QUFBQSxNQUNKO0FBQUEsTUFDQTtBQUFBLFFBQ0UsYUFBYSxDQUFDLFNBQVM7QUFDckIsMkJBQWlCO0FBQ2pCLGtCQUFRLE9BQU8sSUFBSTtBQUNuQix5QkFBZTtBQUFBLFFBQ2pCO0FBQUEsUUFDQSxTQUFTLENBQUMsS0FBSyxNQUFNLGVBQWU7QUFDbEMsa0JBQVEsVUFBVSxLQUFLLE1BQU0sVUFBVTtBQUFBLFFBQ3pDO0FBQUEsUUFDQSxhQUFhLENBQUMsYUFBYTtBQUN6QixzQkFBWSxLQUFLLElBQUksV0FBVyxRQUFRO0FBQ3hDLGVBQUssVUFBVSw0QkFBNEIsU0FBUztBQUFBLFFBQ3REO0FBQUEsTUFDRjtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBR0EsWUFBUSxHQUFHLFNBQVMsTUFBTTtBQUN4QixZQUFNLGNBQWM7QUFBQSxJQUN0QixDQUFDO0FBQ0QsWUFBUSxHQUFHLFdBQVcsTUFBTTtBQUMxQixZQUFNLGNBQWM7QUFBQSxJQUN0QixDQUFDO0FBQ0QsWUFBUSxHQUFHLGNBQWMsTUFBTTtBQUM3QixZQUFNLFFBQVEsTUFBTSxXQUFXO0FBQy9CLGNBQVEsY0FBYyxLQUFLO0FBQUEsSUFDN0IsQ0FBQztBQUNELFlBQVEsR0FBRyxhQUFhLENBQUMsV0FBVztBQUNsQyxZQUFNLGdCQUFnQixNQUFNO0FBQUEsSUFDOUIsQ0FBQztBQUNELFlBQVEsR0FBRyxXQUFXLENBQUMsT0FBa0I7QUFDdkMsWUFBTSxlQUFlLEVBQUU7QUFBQSxJQUN6QixDQUFDO0FBQ0QsWUFBUSxHQUFHLGNBQWMsQ0FBQyxVQUFtQjtBQUMzQyxZQUFNLGtCQUFrQixLQUFLO0FBQUEsSUFDL0IsQ0FBQztBQUVELFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBR0QsU0FBSyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQzlCLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLE9BQU87QUFDbEQsYUFBRyxlQUFlO0FBQ2xCLGdCQUFNLFVBQVUsSUFBSTtBQUFBLFFBQ3RCLENBQUM7QUFDRCxlQUFPLGlCQUFpQix3QkFBd0IsTUFBTTtBQUNwRCxnQkFBTSxVQUFVLEtBQUs7QUFBQSxRQUN2QixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0YsQ0FBQztBQUdEO0FBQUEsTUFDRSxPQUFPO0FBQUEsUUFDTCwwQkFBMEIsS0FBSyxJQUFJLFdBQVcsZUFBZSxTQUFTO0FBQUEsTUFDeEU7QUFBQSxNQUNBLEVBQUUsWUFBWSxLQUFNO0FBQUEsSUFDdEI7QUFFQSxVQUFNLFNBQXFCO0FBQUEsTUFDekIsT0FBTztBQUFBLFFBQ0wsUUFBUTtBQUFBLFFBQ1IsT0FBTztBQUFBLFFBQ1A7QUFBQSxRQUNBLE9BQU87QUFBQSxRQUNQLFFBQVE7QUFBQSxRQUNSLFlBQVk7QUFBQSxRQUNaLE1BQU07QUFBQSxRQUNOLGNBQWM7QUFBQSxRQUNkLFlBQVk7QUFBQSxRQUNaLGVBQWU7QUFBQSxRQUNmLGlCQUFpQjtBQUFBLFFBQ2pCLFFBQVEsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsUUFDekIsVUFBVSxFQUFFLEtBQUssR0FBRyxTQUFTLEdBQUcsUUFBUSxHQUFHLGtCQUFrQixFQUFFO0FBQUEsTUFDakU7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxJQUFJLE9BQU87QUFDakIsdUJBQWU7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGNBQU0sVUFBVSxJQUFJO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxjQUFNLFVBQVUsS0FBSztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxRQUFRLE9BQWdCO0FBQ3RCLGNBQU0sa0JBQWtCLEtBQUs7QUFDN0IsdUJBQWU7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsZUFBZSxJQUFlO0FBQzVCLGNBQU0sZUFBZSxFQUFFO0FBQ3ZCLHVCQUFlO0FBQUEsTUFDakI7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLGNBQWM7QUFDcEIsdUJBQWU7QUFBQSxNQUNqQjtBQUFBLElBQ0Y7QUFFQSxhQUFTLGlCQUF1QjtBQUM5QixhQUFPLE1BQU0sU0FBUyxlQUFlO0FBQ3JDLGFBQU8sTUFBTSxRQUFRLGVBQWU7QUFDcEMsYUFBTyxNQUFNLFlBQVksZUFBZTtBQUN4QyxhQUFPLE1BQU0sUUFBUSxlQUFlO0FBQ3BDLGFBQU8sTUFBTSxTQUFTLGVBQWU7QUFDckMsYUFBTyxNQUFNLGFBQWEsZUFBZTtBQUN6QyxhQUFPLE1BQU0sT0FBTyxlQUFlO0FBQ25DLGFBQU8sTUFBTSxlQUFlLGVBQWU7QUFDM0MsYUFBTyxNQUFNLGFBQWEsZUFBZTtBQUN6QyxhQUFPLE1BQU0sZ0JBQWdCLGVBQWU7QUFDNUMsYUFBTyxNQUFNLGtCQUFrQixlQUFlLFlBQVksTUFBTSxTQUFTO0FBQ3pFLGFBQU8sTUFBTSxTQUFTLE1BQU0sZ0JBQWdCO0FBQzVDLGFBQU8sTUFBTSxXQUFXLEVBQUUsR0FBRyxlQUFlLFNBQVM7QUFBQSxJQUN2RDtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciJdCn0K
