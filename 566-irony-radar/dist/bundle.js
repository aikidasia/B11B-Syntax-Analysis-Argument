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

  // ../tmp/pf-build-phaser-shim-D1K42U/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-D1K42U/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/theater_groove.mp3",
    scan: "assets/audio/sfx_scan.wav",
    correct: "assets/audio/sfx_correct.wav",
    wrong: "assets/audio/sfx_wrong.wav",
    spotlight: "assets/audio/sfx_spotlight.wav",
    tick: "assets/audio/sfx_tick.wav",
    curtain: "assets/audio/sfx_curtain.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var SoundController = class {
    audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.68,
      muteStorageKey: "irony_radar_muted",
      defaultSfxMinGapMs: 40
    });
    loaded = false;
    loadingPromise = null;
    bgmWanted = false;
    unlockAndPreload() {
      this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(TRACKS).then(() => {
          this.loaded = true;
          if (this.bgmWanted) {
            this.audio.playBgm("bgm", { loop: true, fadeMs: 350 });
          }
        }).catch(() => {
        });
      }
    }
    startBgm() {
      this.bgmWanted = true;
      this.unlockAndPreload();
      if (this.loaded) {
        this.audio.playBgm("bgm", { loop: true, fadeMs: 350 });
      }
    }
    stopBgm() {
      this.bgmWanted = false;
      this.audio.stopBgm();
    }
    playScan() {
      this.unlockAndPreload();
      this.audio.playSfx("scan", { volume: 0.72, jitter: 0.04 });
    }
    playCorrect(streak) {
      this.unlockAndPreload();
      const pitchBoost = Math.min(1.22, 1 + Math.max(0, streak - 1) * 0.035);
      this.audio.playSfx("correct", { volume: 0.85, rate: pitchBoost });
    }
    playWrong() {
      this.unlockAndPreload();
      this.audio.playSfx("wrong", { volume: 0.88, jitter: 0.05 });
    }
    playSpotlight() {
      this.unlockAndPreload();
      this.audio.playSfx("spotlight", { volume: 0.8 });
    }
    playTick(urgent) {
      if (!this.loaded) return;
      this.audio.playSfx("tick", {
        volume: urgent ? 0.55 : 0.28,
        rate: urgent ? 1.18 : 0.95,
        minGapMs: 250
      });
    }
    playCurtain() {
      this.unlockAndPreload();
      this.audio.playSfx("curtain", { volume: 0.85 });
    }
    playClick() {
      this.unlockAndPreload();
      this.audio.playSfx("click", { volume: 0.55, jitter: 0.03 });
    }
    toggleMute() {
      this.unlockAndPreload();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/game/StageScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/scenes.ts
  var SCENE_BANK = [
    // ===================== VERBAL IRONY (6) =====================
    {
      id: "v-01",
      title: "DELUGE AT THE PICNIC",
      ironyType: "verbal",
      propFrame: 0,
      sceneText: 'Rain dumps sideways through the torn canopy as hail rattles the picnic basket. Maya wrings out her soaking sweater and beams, "Well, thank goodness we picked such a dry, sunny afternoon!"',
      expectation: "Maya praises the weather as dry and sunny.",
      reality: "She is drenched in a hailstorm and means the exact opposite.",
      effect: "Comedic understatement highlights how miserably the outing went wrong."
    },
    {
      id: "v-02",
      title: "THE CRUMBLING CASTLE",
      ironyType: "verbal",
      propFrame: 2,
      sceneText: 'Stepping into the drafty attic filled with cobwebs and a leaking ceiling, Baron Vance sighs, "Ah, truly the finest five-star penthouse in the kingdom."',
      expectation: "He calls the room a luxurious five-star penthouse.",
      reality: "He is mocking a damp, dilapidated attic.",
      effect: "Dry sarcasm adds sharp humor and reveals the Baron\u2019s snooty disgust."
    },
    {
      id: "v-03",
      title: "SILENT REHEARSAL",
      ironyType: "verbal",
      propFrame: 1,
      sceneText: 'A trumpet blares off-key while two stagehands drop a stack of metal folding chairs. The director rubs her temples and murmurs, "Please, keep it down\u2014this library-like silence is deafening."',
      expectation: "The director describes the hall as library-quiet.",
      reality: "The backstage noise is chaotic and ear-splitting.",
      effect: "Wry exaggeration lampoons the noisy chaos with deadpan comedy."
    },
    {
      id: "v-04",
      title: "SPEEDY DELIVERY",
      ironyType: "verbal",
      propFrame: 1,
      sceneText: 'After waiting ninety minutes for a single bowl of lukewarm soup, Eli glances at his watch and tells the waiter, "Careful\u2014service this lightning-fast might break the sound barrier."',
      expectation: "Eli compliments the service as lightning-fast.",
      reality: "The meal took an eternity and arrived cold.",
      effect: "Playful sarcasm vents frustration while keeping the tone witty."
    },
    {
      id: "v-05",
      title: "FEATHERWEIGHT TRUNK",
      ironyType: "verbal",
      propFrame: 3,
      sceneText: 'Groaning under an ironbound prop chest packed with brass bells, Leo gasps to his co-star, "No need to help\u2014it\u2019s practically as light as a soap bubble."',
      expectation: "Leo claims the trunk weighs as little as a bubble.",
      reality: "It is crushingly heavy and he desperately wants help.",
      effect: "Ironic exaggeration creates comedic contrast with his strained effort."
    },
    {
      id: "v-06",
      title: "MASTERPIECE OF NEATNESS",
      ironyType: "verbal",
      propFrame: 0,
      sceneText: 'Opening the costume closet, an avalanche of feathered hats and tangled scarves buries Nora\u2019s boots. "I just adore how organized this theater is," she deadpans.',
      expectation: "Nora praises the closet\u2019s spotless organization.",
      reality: "The closet is a hilarious disaster zone.",
      effect: "Deadpan verbal irony underscores the backstage mess for laughs."
    },
    // ===================== SITUATIONAL IRONY (6) =====================
    {
      id: "s-01",
      title: "THE FIRE SAFETY AWARD",
      ironyType: "situational",
      propFrame: 3,
      sceneText: "At the annual Fire Prevention Banquet, the chief proudly lights a towering celebratory sparkler beside the velvet banner\u2014immediately setting off every sprinkler in the hall.",
      expectation: "A fire-safety expert should prevent fire hazards.",
      reality: "His own celebration triggers the fire sprinklers.",
      effect: "The unexpected reversal creates slapstick satire of overconfidence."
    },
    {
      id: "s-02",
      title: "THE UNBREAKABLE WATCH",
      ironyType: "situational",
      propFrame: 1,
      sceneText: 'Master clockmaker Henri spends ten years inventing a "guaranteed punctual" pocket watch, only to arrive forty minutes late to its unveiling because the watch jammed.',
      expectation: "A master clockmaker\u2019s pride-and-joy watch should keep perfect time.",
      reality: "The watch malfunctions and makes him embarrassingly late.",
      effect: "Poetic reversal delivers a punchy, humbling comedic twist."
    },
    {
      id: "s-03",
      title: "THE GREAT LOCKSMITH",
      ironyType: "situational",
      propFrame: 2,
      sceneText: "After boasting that no vault on Earth can outsmart her, renowned locksmith Clara steps outside to check the mail and accidentally locks herself out of her own workshop.",
      expectation: "A master locksmith should never be defeated by a lock.",
      reality: "Her own front door traps her outside in slippers.",
      effect: "The abrupt flip deflates her pride for crisp comedic irony."
    },
    {
      id: "s-04",
      title: "THE WEATHERMAN\u2019S UMBRELLA",
      ironyType: "situational",
      propFrame: 0,
      sceneText: "Meteorologist Julian cancels the town\u2019s outdoor play, guaranteeing a historic monsoon\u2014yet the afternoon turns out to be the clearest, calmest blue sky of the entire decade.",
      expectation: "The expert weather forecaster\u2019s storm warning should come true.",
      reality: "The sky stays completely cloudless and calm.",
      effect: "The flipped outcome playfully mocks blind faith in predictions."
    },
    {
      id: "s-05",
      title: "THE CHAMPION\u2019S TROPHY",
      ironyType: "situational",
      propFrame: 3,
      sceneText: 'To protect his prized "Graceful Balance" ballet trophy from clumsy guests, Devon builds a velvet pedestal\u2014then trips over his own shoelace and knocks it flat.',
      expectation: "A balance champion guarding a trophy should keep it safe.",
      reality: "His own clumsiness topples the award for grace.",
      effect: "The sharp contrast between title and outcome creates wry humor."
    },
    {
      id: "s-06",
      title: "THE SECRET SHORTCUT",
      ironyType: "situational",
      propFrame: 1,
      sceneText: 'Determined to beat traffic to the theater audition, Sam ignores the main boulevard for a "clever" back alley\u2014which dead-ends behind a parade of slow-moving marching tubas.',
      expectation: "A shortcut should save time and avoid delays.",
      reality: "It traps Sam behind the slowest parade in town.",
      effect: "The backfiring plan builds amusing frustration and comic payoff."
    },
    // ===================== DRAMATIC IRONY (6) =====================
    {
      id: "d-01",
      title: "THE TRAPDOOR KEY",
      ironyType: "dramatic",
      propFrame: 2,
      sceneText: 'In Act I, the audience watches the scheming butler hide the royal key beneath the chandelier. In Act II, the young detective searches the garden, declaring, "It couldn\u2019t possibly be indoors!"',
      expectation: "The detective assumes the key is hidden outside in the garden.",
      reality: "Audience knows the butler already hid it indoors under the chandelier.",
      effect: "Knowing the secret creates playful tension as the detective looks in the wrong spot."
    },
    {
      id: "d-02",
      title: "THE SWAPPED SCRIPT",
      ironyType: "dramatic",
      propFrame: 1,
      sceneText: 'Viewers see the prankster replace the tragic monologue with a pancake recipe. Striding onto center stage, the pompous lead actor announces, "Prepare to weep at my most solemn lines!"',
      expectation: "The actor believes he is about to read a tear-jerking speech.",
      reality: "Audience knows he is holding a recipe for buttermilk pancakes.",
      effect: "Anticipating his shock generates delicious comedic suspense."
    },
    {
      id: "d-03",
      title: "THE PAINTED BENCH",
      ironyType: "dramatic",
      propFrame: 0,
      sceneText: 'The audience sees a painter hang a "WET BLUE PAINT" sign that immediately blows away in the wind. Moments later, the Duchess in her snow-white gown sighs, "What a spotless bench to rest on!"',
      expectation: "The Duchess thinks the park bench is clean and dry.",
      reality: "Audience knows the bench is coated in wet blue paint.",
      effect: "Foreknowledge creates classic comic dread right before she sits."
    },
    {
      id: "d-04",
      title: "THE RIVAL IN DISGUISE",
      ironyType: "dramatic",
      propFrame: 2,
      sceneText: 'Earlier, the audience watched Countess Mira put on a stagehand\u2019s cap and fake mustache. Now the gullible playwright hands her his secret finale, whispering, "Guard this from Mira at all costs!"',
      expectation: "The playwright thinks he is trusting a loyal stagehand.",
      reality: 'Audience knows the "stagehand" is Countess Mira herself.',
      effect: "This secret knowledge spikes dramatic suspense and intrigue."
    },
    {
      id: "d-05",
      title: "THE SURPRISE PARTY",
      ironyType: "dramatic",
      propFrame: 3,
      sceneText: 'The audience watches twenty friends duck behind the velvet curtains holding confetti cannons. Unlocking the dark theater, Theo mutters sadly, "Guess nobody remembered my opening night."',
      expectation: "Theo believes his friends completely forgot his big night.",
      reality: "Audience knows twenty friends are hiding ready to celebrate.",
      effect: "Shared audience knowledge turns his loneliness into warm anticipation."
    },
    {
      id: "d-06",
      title: "THE SILENCED BELL",
      ironyType: "dramatic",
      propFrame: 3,
      sceneText: 'Viewers see the mischievous cat untie the clapper from the backstage warning bell. Confidently pacing the wings, the stage manager boasts, "Don\u2019t worry\u2014that bell will warn us the second the curtain drops!"',
      expectation: "The stage manager relies on the bell to ring in time.",
      reality: "Audience knows the bell has no clapper and cannot make a sound.",
      effect: "The gap in knowledge builds suspenseful comic countdown energy."
    }
  ];
  function buildShuffledDeck(count) {
    const verbal = shuffle(SCENE_BANK.filter((s) => s.ironyType === "verbal"));
    const situational = shuffle(SCENE_BANK.filter((s) => s.ironyType === "situational"));
    const dramatic = shuffle(SCENE_BANK.filter((s) => s.ironyType === "dramatic"));
    const perType = Math.ceil(count / 3);
    const selected = [
      ...verbal.slice(0, perType),
      ...situational.slice(0, perType),
      ...dramatic.slice(0, perType)
    ];
    const deck = shuffle(selected).slice(0, count);
    for (let i = 2; i < deck.length; i++) {
      if (deck[i].ironyType === deck[i - 1].ironyType && deck[i].ironyType === deck[i - 2].ironyType) {
        const swapIdx = deck.findIndex(
          (item, idx) => idx > i && item.ironyType !== deck[i].ironyType
        );
        if (swapIdx !== -1) {
          const tmp = deck[i];
          deck[i] = deck[swapIdx];
          deck[swapIdx] = tmp;
        }
      }
    }
    return deck;
  }
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // src/game/StageScene.ts
  var TOTAL_SCENES = 12;
  var MAX_LIVES = 5;
  var BASE_TIME_LIMIT = 18;
  var MIN_TIME_LIMIT = 11.5;
  var SPOTLIGHT_DURATION = 5.5;
  var SPOTLIGHT_SLOW_FACTOR = 0.35;
  var TRANSITION_DELAY = 1.25;
  var TYPE_META = {
    verbal: { label: "VERBAL", color: 3718648, frame: 0 },
    situational: { label: "SITUATIONAL", color: 16498468, frame: 1 },
    dramatic: { label: "DRAMATIC", color: 12616956, frame: 2 }
  };
  var StageScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    soundCtrl;
    bestScore = 0;
    onBestScoreChanged;
    // Core simulation state
    screen = "title";
    score = 0;
    streak = 0;
    maxStreak = 0;
    lives = MAX_LIVES;
    deck = [];
    sceneIndex = 0;
    currentScene = null;
    timeRemaining = BASE_TIME_LIMIT;
    timeLimit = BASE_TIME_LIMIT;
    radarOpen = false;
    spotlightActive = false;
    spotlightTimeRemaining = 0;
    spotlightCharge = 100;
    transitionTimer = 0;
    feedbackTimer = 0;
    lastFeedback = null;
    victory = false;
    paused = false;
    lastWholeTick = -1;
    stats = {
      verbal: { correct: 0, total: 0 },
      situational: { correct: 0, total: 0 },
      dramatic: { correct: 0, total: 0 }
    };
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    beltY = 460;
    beltH = 132;
    beltLeft = 64;
    beltRight = 980;
    gateX = 1045;
    // Visual objects
    bgImage;
    radarGraphics;
    conveyorBelt;
    beltFrameGraphics;
    curtainGraphics;
    spotlightGraphics;
    audienceGraphics;
    sparkGraphics;
    trayContainer;
    trayBaseGraphics;
    trayPropSprite;
    trayCueText;
    trayX = 180;
    trayY = 460;
    trayRouting = false;
    trayRouteTargetX = 1050;
    trayRouteTargetY = 460;
    trayScale = 1;
    gateLanes = [];
    playbills = [];
    sparks = [];
    heckleTexts = [];
    radarAngle = 0;
    beltScroll = 0;
    audienceBounce = 0;
    curtainSlamFlash = 0;
    resizeBound;
    constructor() {
      super({ key: "StageScene" });
    }
    configure(soundCtrl, initialBestScore, onBestScoreChanged) {
      this.soundCtrl = soundCtrl;
      this.bestScore = initialBestScore;
      this.onBestScoreChanged = onBestScoreChanged;
    }
    preload() {
      this.load.image("stage_blueprint", "assets/backgrounds/stage_blueprint.png");
      this.load.image("conveyor_tile", "assets/backgrounds/conveyor_tile.png");
      this.load.image("playbill_wad", "assets/sprites/playbill_wad.png");
      this.load.spritesheet("irony_emblems", "assets/sprites/irony_emblems_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.spritesheet("diorama_props", "assets/sprites/scene_diorama_props_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.gateLanes = [];
      this.playbills = [];
      this.sparks = [];
      this.heckleTexts = [];
      this.radarAngle = 0;
      this.beltScroll = 0;
      this.audienceBounce = 0;
      this.curtainSlamFlash = 0;
      this.paused = false;
      this.viewW = this.scale.width || 1280;
      this.viewH = this.scale.height || 720;
      this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, "stage_blueprint").setDepth(0);
      this.radarGraphics = this.add.graphics().setDepth(2);
      this.conveyorBelt = this.add.tileSprite(
        this.viewW / 2,
        this.beltY,
        this.viewW,
        this.beltH,
        "conveyor_tile"
      ).setDepth(4);
      this.beltFrameGraphics = this.add.graphics().setDepth(5);
      const types = ["verbal", "situational", "dramatic"];
      for (const type of types) {
        const meta = TYPE_META[type];
        const glow = this.add.rectangle(0, 0, 120, 44, meta.color, 0.14).setStrokeStyle(2, meta.color, 0.7).setDepth(6);
        const emblem = this.add.sprite(0, 0, "irony_emblems", meta.frame).setDepth(7);
        const label = this.add.text(0, 0, meta.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: "12px",
          fontStyle: "bold",
          color: "#e2e8f0"
        }).setOrigin(0, 0.5).setDepth(7);
        this.gateLanes.push({
          type,
          y: 0,
          color: meta.color,
          glow,
          emblem,
          label,
          flashAlpha: 0
        });
      }
      this.trayBaseGraphics = this.add.graphics();
      this.trayPropSprite = this.add.sprite(0, -4, "diorama_props", 0);
      this.trayCueText = this.add.text(0, 42, "CUE #01", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#38bdf8"
      }).setOrigin(0.5);
      this.trayContainer = this.add.container(this.beltLeft, this.beltY, [
        this.trayBaseGraphics,
        this.trayPropSprite,
        this.trayCueText
      ]).setDepth(9);
      this.curtainGraphics = this.add.graphics().setDepth(12);
      this.spotlightGraphics = this.add.graphics().setDepth(14);
      this.audienceGraphics = this.add.graphics().setDepth(15);
      this.sparkGraphics = this.add.graphics().setDepth(18);
      this.applyLayout(this.viewW, this.viewH);
      this.resizeBound = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeBound);
      this.events.once("shutdown", () => {
        if (this.resizeBound) {
          this.scale.off("resize", this.resizeBound);
        }
      });
      this.drawTrayVisual(false);
      this.trayContainer.setVisible(false);
      this.emitSnapshot();
      this.bus.emit("ready");
    }
    applyLayout(width, height) {
      this.viewW = Math.max(320, width);
      this.viewH = Math.max(280, height);
      const compact = this.viewH < 480;
      const bgScale = Math.max(this.viewW / 2048, this.viewH / 1024);
      this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(bgScale);
      this.beltY = compact ? Math.round(this.viewH * 0.64) : Math.round(this.viewH * 0.65);
      this.beltH = compact ? Math.round(Math.min(82, this.viewH * 0.21)) : Math.round(Math.min(138, this.viewH * 0.195));
      this.beltLeft = Math.round(this.viewW * 0.08);
      const gateAreaW = compact ? 132 : Math.min(195, Math.round(this.viewW * 0.17));
      this.beltRight = Math.max(this.beltLeft + 180, this.viewW - gateAreaW - 24);
      this.gateX = this.beltRight + Math.round(gateAreaW * 0.52);
      const beltSpan = this.beltRight - this.beltLeft;
      this.conveyorBelt.setPosition(this.beltLeft + beltSpan / 2, this.beltY).setSize(beltSpan, this.beltH);
      const tileScale = this.beltH / 1024;
      this.conveyorBelt.setTileScale(tileScale, tileScale);
      const laneSpacing = compact ? Math.round(this.beltH * 0.36) : Math.round(this.beltH * 0.44);
      const laneH = compact ? 26 : 38;
      const laneW = Math.max(106, gateAreaW - 14);
      const emblemSize = compact ? 22 : 32;
      this.gateLanes.forEach((lane, idx) => {
        const offsetY = (idx - 1) * laneSpacing;
        lane.y = this.beltY + offsetY;
        lane.glow.setPosition(this.gateX, lane.y).setSize(laneW, laneH);
        lane.emblem.setPosition(this.gateX - laneW / 2 + emblemSize * 0.62, lane.y).setDisplaySize(emblemSize, emblemSize);
        lane.label.setPosition(this.gateX - laneW / 2 + emblemSize * 1.25, lane.y).setFontSize(compact ? "10px" : "12px");
      });
      this.trayScale = compact ? 0.66 : 1;
      this.trayContainer.setScale(this.trayScale);
      if (!this.trayRouting) {
        this.trayY = this.beltY;
      }
      this.drawStaticBeltFrame();
    }
    drawStaticBeltFrame() {
      const g = this.beltFrameGraphics;
      g.clear();
      const left = this.beltLeft;
      const right = this.beltRight;
      const top = this.beltY - this.beltH / 2;
      const bottom = this.beltY + this.beltH / 2;
      g.lineStyle(2, 3718648, 0.55);
      g.strokeRect(left - 2, top - 2, right - left + 4, this.beltH + 4);
      g.fillStyle(988970, 0.92);
      g.fillRect(left - 14, top - 6, 14, this.beltH + 12);
      g.lineStyle(2, 16498468, 0.85);
      g.strokeRect(left - 14, top - 6, 14, this.beltH + 12);
      for (const lane of this.gateLanes) {
        g.lineStyle(2, lane.color, 0.4);
        g.beginPath();
        g.moveTo(right, this.beltY);
        g.lineTo(right + 16, lane.y);
        g.lineTo(this.gateX - lane.glow.width / 2, lane.y);
        g.strokePath();
      }
      g.lineStyle(1, 3718648, 0.35);
      const ticks = 12;
      for (let i = 0; i <= ticks; i++) {
        const tx = left + (right - left) * i / ticks;
        const th = i % 3 === 0 ? 10 : 5;
        g.beginPath();
        g.moveTo(tx, top - 4);
        g.lineTo(tx, top - 4 - th);
        g.strokePath();
      }
    }
    drawTrayVisual(radarActive) {
      const g = this.trayBaseGraphics;
      g.clear();
      const w = 104;
      const h = 92;
      g.fillStyle(726312, 0.92);
      g.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
      g.lineStyle(2.5, radarActive ? 16498468 : 3718648, 0.95);
      g.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);
      if (radarActive) {
        g.lineStyle(2, 3718648, 0.7);
        g.strokeCircle(0, -4, 42);
        g.lineStyle(2, 16498468, 0.7);
        g.strokeCircle(0, -4, 34);
      }
      g.fillStyle(16498468, 0.9);
      for (const [rx, ry] of [
        [-w / 2 + 8, -h / 2 + 8],
        [w / 2 - 8, -h / 2 + 8],
        [-w / 2 + 8, h / 2 - 8],
        [w / 2 - 8, h / 2 - 8]
      ]) {
        g.fillCircle(rx, ry, 2.5);
      }
      this.trayPropSprite.setDisplaySize(66, 66);
    }
    // ===================== PUBLIC GAME ACTIONS =====================
    startNewShow() {
      this.soundCtrl.playClick();
      this.soundCtrl.startBgm();
      this.screen = "playing";
      this.score = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.lives = MAX_LIVES;
      this.deck = buildShuffledDeck(TOTAL_SCENES);
      this.sceneIndex = 0;
      this.spotlightCharge = 100;
      this.spotlightActive = false;
      this.spotlightTimeRemaining = 0;
      this.lastFeedback = null;
      this.feedbackTimer = 0;
      this.victory = false;
      this.paused = false;
      this.stats = {
        verbal: { correct: 0, total: 0 },
        situational: { correct: 0, total: 0 },
        dramatic: { correct: 0, total: 0 }
      };
      this.clearPlaybills();
      this.loadSceneAtIndex(0);
      this.emitSnapshot();
    }
    loadSceneAtIndex(idx) {
      if (idx >= this.deck.length) {
        this.finishShow(true);
        return;
      }
      this.sceneIndex = idx;
      this.currentScene = this.deck[idx];
      this.timeLimit = Math.max(MIN_TIME_LIMIT, BASE_TIME_LIMIT - idx * 0.55);
      this.timeRemaining = this.timeLimit;
      this.radarOpen = this.spotlightActive;
      this.transitionTimer = 0;
      this.trayRouting = false;
      this.lastWholeTick = Math.ceil(this.timeRemaining);
      this.trayX = this.beltLeft + 46;
      this.trayY = this.beltY;
      this.trayContainer.setPosition(this.trayX, this.trayY).setAlpha(1).setVisible(true);
      this.trayPropSprite.setFrame(this.currentScene.propFrame);
      this.trayCueText.setText(`CUE #${String(idx + 1).padStart(2, "0")}`);
      this.drawTrayVisual(this.radarOpen);
    }
    toggleRadar() {
      if (this.screen !== "playing" || !this.currentScene || this.transitionTimer > 0) return;
      this.radarOpen = !this.radarOpen;
      this.soundCtrl.playScan();
      this.drawTrayVisual(this.radarOpen);
      this.emitSnapshot();
    }
    triggerSpotlight() {
      if (this.screen !== "playing" || !this.currentScene || this.transitionTimer > 0) return;
      if (this.spotlightActive || this.spotlightCharge < 100) return;
      this.spotlightCharge = 0;
      this.spotlightActive = true;
      this.spotlightTimeRemaining = SPOTLIGHT_DURATION;
      this.radarOpen = true;
      this.soundCtrl.playSpotlight();
      this.drawTrayVisual(true);
      this.spawnSparks(this.trayX, this.trayY, 16498468, 18);
      this.emitSnapshot();
    }
    classify(chosenType) {
      if (this.screen !== "playing" || !this.currentScene || this.transitionTimer > 0) return;
      const scene = this.currentScene;
      const isCorrect = chosenType === scene.ironyType;
      this.stats[scene.ironyType].total += 1;
      if (isCorrect) {
        this.stats[scene.ironyType].correct += 1;
        this.streak += 1;
        if (this.streak > this.maxStreak) this.maxStreak = this.streak;
        const timeBonus = Math.round(this.timeRemaining / this.timeLimit * 60);
        const streakBonus = Math.min(150, (this.streak - 1) * 25);
        const points = 100 + timeBonus + streakBonus;
        this.score += points;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          this.onBestScoreChanged?.(this.bestScore);
        }
        this.spotlightCharge = Math.min(100, this.spotlightCharge + 26);
        this.soundCtrl.playCorrect(this.streak);
        const lane = this.gateLanes.find((l) => l.type === chosenType);
        if (lane) {
          lane.flashAlpha = 1;
          this.trayRouting = true;
          this.trayRouteTargetX = this.gateX;
          this.trayRouteTargetY = lane.y;
          this.spawnSparks(this.gateX - 30, lane.y, lane.color, 20);
        }
        this.lastFeedback = {
          correct: true,
          expectedType: scene.ironyType,
          chosenType,
          pointsDelta: points,
          effect: scene.effect,
          headline: `${TYPE_META[scene.ironyType].label} IRONY! +${points}`
        };
        this.feedbackTimer = 2.6;
        this.transitionTimer = TRANSITION_DELAY;
      } else {
        this.triggerHeckle(chosenType, scene);
      }
      this.emitSnapshot();
    }
    triggerHeckle(chosenType, scene) {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.curtainSlamFlash = 1;
      this.audienceBounce = 1;
      this.soundCtrl.playWrong();
      this.launchPlaybills(5);
      this.spawnHeckleCallout(chosenType === "timeout" ? "CURTAIN!" : "GROAN!");
      if (this.cameras?.main) {
        this.cameras.main.shake(180, 45e-4);
      }
      const prefix = chosenType === "timeout" ? "CURTAIN DROPPED!" : "HECKLED!";
      this.lastFeedback = {
        correct: false,
        expectedType: scene.ironyType,
        chosenType,
        pointsDelta: 0,
        effect: scene.effect,
        headline: `${prefix} It was ${TYPE_META[scene.ironyType].label} IRONY`
      };
      this.feedbackTimer = 3.1;
      this.transitionTimer = TRANSITION_DELAY + 0.35;
    }
    finishShow(victory) {
      this.screen = "gameover";
      this.victory = victory;
      this.currentScene = null;
      this.spotlightActive = false;
      this.trayContainer.setVisible(false);
      this.soundCtrl.playCurtain();
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.onBestScoreChanged?.(this.bestScore);
      }
      this.emitSnapshot();
    }
    setPaused(p) {
      this.paused = p;
      this.emitSnapshot();
    }
    toggleMute() {
      this.soundCtrl.toggleMute();
      this.emitSnapshot();
    }
    // ===================== SIMULATION LOOP =====================
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      if (this.paused || dt <= 0) return;
      this.radarAngle = (this.radarAngle + dt * 0.85) % (Math.PI * 2);
      const speedFactor = this.spotlightActive ? SPOTLIGHT_SLOW_FACTOR : 1;
      const scrollPxPerSec = this.screen === "playing" ? 78 * speedFactor : 38;
      this.beltScroll += scrollPxPerSec * dt;
      this.conveyorBelt.tilePositionX = -this.beltScroll / Math.max(0.05, this.conveyorBelt.tileScaleX);
      if (this.feedbackTimer > 0) {
        this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
        if (this.feedbackTimer === 0 && this.lastFeedback) {
          this.lastFeedback = null;
          this.emitSnapshot();
        }
      }
      if (this.screen === "playing") {
        if (this.spotlightActive) {
          this.spotlightTimeRemaining = Math.max(0, this.spotlightTimeRemaining - dt);
          if (this.spotlightTimeRemaining <= 0) {
            this.spotlightActive = false;
          }
        } else if (this.spotlightCharge < 100) {
          this.spotlightCharge = Math.min(100, this.spotlightCharge + dt * 8.5);
        }
        if (this.transitionTimer > 0) {
          this.transitionTimer = Math.max(0, this.transitionTimer - dt);
          if (this.trayRouting) {
            const lerp = Math.min(1, dt * 10);
            this.trayX = import_phaser.default.Math.Linear(this.trayX, this.trayRouteTargetX, lerp);
            this.trayY = import_phaser.default.Math.Linear(this.trayY, this.trayRouteTargetY, lerp);
            this.trayContainer.setPosition(this.trayX, this.trayY);
            if (Math.abs(this.trayX - this.trayRouteTargetX) < 18) {
              this.trayContainer.setAlpha(Math.max(0, this.trayContainer.alpha - dt * 4));
            }
          }
          if (this.transitionTimer <= 0) {
            if (this.lives <= 0) {
              this.finishShow(false);
            } else {
              this.loadSceneAtIndex(this.sceneIndex + 1);
              this.emitSnapshot();
            }
          }
        } else if (this.currentScene) {
          this.timeRemaining = Math.max(0, this.timeRemaining - dt * speedFactor);
          const progress = 1 - this.timeRemaining / this.timeLimit;
          const startX = this.beltLeft + 54;
          const endX = this.beltRight - 44;
          this.trayX = import_phaser.default.Math.Linear(startX, endX, Math.min(1, Math.max(0, progress)));
          this.trayY = this.beltY + Math.sin(this.beltScroll * 0.08) * 1.5;
          this.trayContainer.setPosition(this.trayX, this.trayY);
          const wholeSec = Math.ceil(this.timeRemaining);
          if (wholeSec !== this.lastWholeTick && wholeSec <= 5 && wholeSec > 0) {
            this.lastWholeTick = wholeSec;
            this.soundCtrl.playTick(wholeSec <= 3);
          }
          if (this.timeRemaining <= 0) {
            this.stats[this.currentScene.ironyType].total += 1;
            this.triggerHeckle("timeout", this.currentScene);
            this.emitSnapshot();
          }
        }
      }
      this.curtainSlamFlash = Math.max(0, this.curtainSlamFlash - dt * 2.4);
      this.audienceBounce = Math.max(0, this.audienceBounce - dt * 2.2);
      for (const lane of this.gateLanes) {
        if (lane.flashAlpha > 0) {
          lane.flashAlpha = Math.max(0, lane.flashAlpha - dt * 2.2);
          lane.glow.setFillStyle(lane.color, 0.14 + lane.flashAlpha * 0.45);
        }
      }
      this.updatePlaybills(dt);
      this.updateSparks(dt);
      this.updateHeckleTexts(dt);
      this.drawRadarSweep();
      this.drawFallingCurtain();
      this.drawSpotlights();
      this.drawAudience();
    }
    // ===================== DYNAMIC GRAPHICS =====================
    drawRadarSweep() {
      const g = this.radarGraphics;
      g.clear();
      const cx = this.beltLeft + (this.beltRight - this.beltLeft) * 0.5;
      const cy = this.beltY;
      const maxR = Math.min(this.viewW * 0.36, this.viewH * 0.42);
      g.lineStyle(1, 3718648, 0.16);
      g.strokeCircle(cx, cy, maxR * 0.45);
      g.strokeCircle(cx, cy, maxR * 0.78);
      g.strokeCircle(cx, cy, maxR);
      g.beginPath();
      g.moveTo(cx - maxR, cy);
      g.lineTo(cx + maxR, cy);
      g.moveTo(cx, cy - maxR * 0.65);
      g.lineTo(cx, cy + maxR * 0.65);
      g.strokePath();
      const sweepColor = this.spotlightActive ? 16498468 : 3718648;
      g.fillStyle(sweepColor, 0.08);
      g.slice(cx, cy, maxR, this.radarAngle - 0.32, this.radarAngle, false);
      g.fillPath();
      g.lineStyle(2, sweepColor, 0.45);
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(this.radarAngle) * maxR, cy + Math.sin(this.radarAngle) * maxR);
      g.strokePath();
    }
    drawFallingCurtain() {
      const g = this.curtainGraphics;
      g.clear();
      const x = this.beltRight - 4;
      const top = this.beltY - this.beltH / 2 - 6;
      const totalH = this.beltH + 12;
      let dropRatio = 0.12;
      if (this.screen === "playing" && this.currentScene) {
        dropRatio = Math.min(1, Math.max(0.08, 1 - this.timeRemaining / this.timeLimit));
      }
      if (this.curtainSlamFlash > 0.2) {
        dropRatio = 1;
      }
      const curtainH = totalH * dropRatio;
      g.fillStyle(10033947, 0.92);
      g.fillRoundedRect(x - 10, top, 20, curtainH, 4);
      g.lineStyle(2, 16498468, 0.9);
      g.strokeRoundedRect(x - 10, top, 20, curtainH, 4);
      g.fillStyle(16498468, 0.95);
      g.fillRect(x - 11, top + curtainH - 5, 22, 5);
      if (this.curtainSlamFlash > 0) {
        g.fillStyle(15680580, this.curtainSlamFlash * 0.35);
        g.fillRect(this.beltLeft, this.beltY - this.beltH / 2, this.beltRight - this.beltLeft, this.beltH);
      }
    }
    drawSpotlights() {
      const g = this.spotlightGraphics;
      g.clear();
      if (!this.spotlightActive || this.screen !== "playing") return;
      const tx = this.trayX;
      const ty = this.trayY;
      const pulse = 0.17 + Math.sin(this.radarAngle * 5) * 0.04;
      g.fillStyle(16498468, pulse);
      g.beginPath();
      g.moveTo(this.viewW * 0.14, 0);
      g.lineTo(tx - 68, ty + 40);
      g.lineTo(tx + 68, ty + 40);
      g.closePath();
      g.fillPath();
      g.beginPath();
      g.moveTo(this.viewW * 0.86, 0);
      g.lineTo(tx - 68, ty + 40);
      g.lineTo(tx + 68, ty + 40);
      g.closePath();
      g.fillPath();
      g.fillStyle(16707722, 0.18);
      g.fillCircle(tx, ty, 74);
      g.lineStyle(2.5, 16498468, 0.75);
      g.strokeCircle(tx, ty, 74);
    }
    drawAudience() {
      const g = this.audienceGraphics;
      g.clear();
      const baseY = this.viewH - 4;
      const bounce = Math.sin(this.audienceBounce * Math.PI * 3) * 9 * this.audienceBounce;
      const headCount = Math.max(8, Math.floor(this.viewW / 92));
      const step = this.viewW / headCount;
      g.fillStyle(396054, 0.72);
      for (let i = 0; i < headCount; i++) {
        const hx = step * (i + 0.5);
        const hy = baseY - 12 - Math.abs(bounce) * (i % 2 === 0 ? 1 : 0.65);
        g.fillCircle(hx, hy - 14, 13);
        g.fillEllipse(hx, hy + 6, 40, 24);
      }
    }
    // ===================== PLAYBILL HECKLING & PARTICLES =====================
    launchPlaybills(count) {
      for (let i = 0; i < count; i++) {
        const startX = import_phaser.default.Math.Between(Math.round(this.viewW * 0.15), Math.round(this.viewW * 0.82));
        const startY = this.viewH - 12;
        const targetX = import_phaser.default.Math.Clamp(
          this.trayX + import_phaser.default.Math.Between(-150, 150),
          this.beltLeft + 30,
          this.beltRight - 30
        );
        const targetY = this.beltY + import_phaser.default.Math.Between(-Math.round(this.beltH * 0.34), Math.round(this.beltH * 0.34));
        const sprite = this.add.image(startX, startY, "playbill_wad").setDisplaySize(34, 34).setDepth(16).setRotation(Math.random() * Math.PI * 2);
        const flightTime = 0.45 + Math.random() * 0.22;
        this.playbills.push({
          sprite,
          vx: (targetX - startX) / flightTime,
          vy: (targetY - startY - 0.5 * 980 * flightTime * flightTime) / flightTime,
          rotSpeed: (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 6),
          targetY,
          bounced: false,
          life: 2.2 + Math.random() * 0.5
        });
      }
    }
    updatePlaybills(dt) {
      for (let i = this.playbills.length - 1; i >= 0; i--) {
        const p = this.playbills[i];
        p.life -= dt;
        if (p.life <= 0) {
          p.sprite.destroy();
          this.playbills.splice(i, 1);
          continue;
        }
        if (!p.bounced) {
          p.vy += 980 * dt;
          p.sprite.x += p.vx * dt;
          p.sprite.y += p.vy * dt;
          p.sprite.rotation += p.rotSpeed * dt;
          if (p.vy > 0 && p.sprite.y >= p.targetY) {
            p.sprite.y = p.targetY;
            p.bounced = true;
            p.vx *= 0.25;
            p.vy = -120;
            p.rotSpeed *= 0.4;
          }
        } else {
          p.sprite.x += (38 + p.vx) * dt;
          p.vx *= 0.92;
          if (p.sprite.y < p.targetY) {
            p.vy += 650 * dt;
            p.sprite.y = Math.min(p.targetY, p.sprite.y + p.vy * dt);
          }
          p.sprite.rotation += p.rotSpeed * dt * 0.3;
          if (p.life < 0.5) {
            p.sprite.setAlpha(p.life / 0.5);
          }
        }
      }
    }
    clearPlaybills() {
      for (const p of this.playbills) {
        p.sprite.destroy();
      }
      this.playbills = [];
    }
    spawnHeckleCallout(label) {
      const t = this.add.text(this.trayX, this.beltY - 46, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "20px",
        fontStyle: "bold",
        color: "#fca5a5",
        stroke: "#450a0a",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(19);
      this.heckleTexts.push({ text: t, vy: -42, life: 1 });
    }
    updateHeckleTexts(dt) {
      for (let i = this.heckleTexts.length - 1; i >= 0; i--) {
        const h = this.heckleTexts[i];
        h.life -= dt;
        h.text.y += h.vy * dt;
        h.text.setAlpha(Math.max(0, h.life));
        if (h.life <= 0) {
          h.text.destroy();
          this.heckleTexts.splice(i, 1);
        }
      }
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 170;
        const maxLife = 0.35 + Math.random() * 0.3;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          life: maxLife,
          maxLife
        });
      }
    }
    updateSparks(dt) {
      const g = this.sparkGraphics;
      g.clear();
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        const alpha = s.life / s.maxLife;
        g.fillStyle(s.color, alpha);
        g.fillCircle(s.x, s.y, 3.5 * alpha + 1);
      }
    }
    // ===================== SNAPSHOT =====================
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        streak: this.streak,
        maxStreak: this.maxStreak,
        lives: this.lives,
        maxLives: MAX_LIVES,
        sceneIndex: this.sceneIndex,
        totalScenes: TOTAL_SCENES,
        timeRemaining: Number(this.timeRemaining.toFixed(2)),
        timeLimit: Number(this.timeLimit.toFixed(2)),
        radarOpen: this.radarOpen,
        spotlightActive: this.spotlightActive,
        spotlightTimeRemaining: Number(this.spotlightTimeRemaining.toFixed(2)),
        spotlightCharge: Math.round(this.spotlightCharge),
        currentScene: this.currentScene,
        lastFeedback: this.lastFeedback,
        victory: this.victory,
        stats: {
          verbal: { ...this.stats.verbal },
          situational: { ...this.stats.situational },
          dramatic: { ...this.stats.dramatic }
        },
        muted: this.soundCtrl ? this.soundCtrl.isMuted() : false,
        paused: this.paused,
        player: { x: Math.round(this.trayX), y: Math.round(this.trayY) }
      };
    }
    emitSnapshot() {
      this.bus.emit("stateChange", this.getSnapshot());
    }
  };

  // src/ui/HudController.ts
  var HudController = class {
    scene;
    isTouch = false;
    lastSceneId = null;
    lastScreen = null;
    rafId = 0;
    prevGamepadButtons = [];
    // Cached DOM references
    titleScreen = document.getElementById("title-screen");
    startBtn = document.getElementById("btn-start");
    titleBestEl = document.getElementById("title-best");
    hudRoot = document.getElementById("hud-root");
    sceneCounterEl = document.getElementById("hud-scene-counter");
    starsEl = document.getElementById("hud-stars");
    timerFillEl = document.getElementById("hud-timer-fill");
    timerTextEl = document.getElementById("hud-timer-text");
    scoreEl = document.getElementById("hud-score");
    streakEl = document.getElementById("hud-streak");
    muteBtn = document.getElementById("btn-mute");
    sceneCard = document.getElementById("scene-card");
    cueTagEl = document.getElementById("card-cue-tag");
    scanBtn = document.getElementById("btn-scan");
    sceneTextEl = document.getElementById("card-scene-text");
    radarOverlay = document.getElementById("radar-overlay");
    expectationEl = document.getElementById("radar-expectation");
    realityEl = document.getElementById("radar-reality");
    spotlightCueEl = document.getElementById("spotlight-cue");
    feedbackToast = document.getElementById("feedback-toast");
    feedbackHeadEl = document.getElementById("feedback-headline");
    feedbackEffectEl = document.getElementById("feedback-effect");
    gateButtons = {
      verbal: document.getElementById("btn-gate-verbal"),
      situational: document.getElementById("btn-gate-situational"),
      dramatic: document.getElementById("btn-gate-dramatic")
    };
    spotlightBtn = document.getElementById("btn-spotlight");
    spotlightFillEl = document.getElementById("spotlight-charge-fill");
    spotlightLabelEl = document.getElementById("spotlight-label");
    gameoverScreen = document.getElementById("gameover-screen");
    goTitleEl = document.getElementById("go-title");
    goSubtitleEl = document.getElementById("go-subtitle");
    goScoreEl = document.getElementById("go-score");
    goBestEl = document.getElementById("go-best");
    goStreakEl = document.getElementById("go-streak");
    goBreakdownEl = document.getElementById("go-breakdown");
    restartBtn = document.getElementById("btn-restart");
    constructor(scene) {
      this.scene = scene;
      this.isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.bindEvents();
      this.startTimerSyncLoop();
    }
    bindEvents() {
      this.startBtn.disabled = false;
      this.startBtn.addEventListener("click", () => {
        this.scene.startNewShow();
      });
      this.restartBtn.addEventListener("click", () => {
        this.scene.startNewShow();
      });
      this.scanBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.scene.toggleRadar();
      });
      this.sceneCard.addEventListener("click", () => {
        this.scene.toggleRadar();
      });
      this.gateButtons.verbal.addEventListener("click", () => this.scene.classify("verbal"));
      this.gateButtons.situational.addEventListener("click", () => this.scene.classify("situational"));
      this.gateButtons.dramatic.addEventListener("click", () => this.scene.classify("dramatic"));
      this.spotlightBtn.addEventListener("click", () => this.scene.triggerSpotlight());
      this.muteBtn.addEventListener("click", () => this.scene.toggleMute());
      window.addEventListener("keydown", (e) => {
        const snap = this.scene.getSnapshot();
        if (snap.screen === "title" || snap.screen === "gameover") {
          if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.scene.startNewShow();
          }
          return;
        }
        if (e.code === "Digit1" || e.code === "Numpad1") {
          e.preventDefault();
          this.scene.classify("verbal");
        } else if (e.code === "Digit2" || e.code === "Numpad2") {
          e.preventDefault();
          this.scene.classify("situational");
        } else if (e.code === "Digit3" || e.code === "Numpad3") {
          e.preventDefault();
          this.scene.classify("dramatic");
        } else if (e.code === "KeyR" || e.code === "Tab") {
          e.preventDefault();
          this.scene.toggleRadar();
        } else if (e.code === "Space") {
          e.preventDefault();
          this.scene.triggerSpotlight();
        } else if (e.code === "KeyM") {
          e.preventDefault();
          this.scene.toggleMute();
        }
      });
      this.scene.bus.on("stateChange", (snap) => this.render(snap));
    }
    startTimerSyncLoop() {
      const tick = () => {
        const snap = this.scene.getSnapshot();
        if (snap.screen === "playing") {
          this.updateLiveMeters(snap);
        }
        this.pollGamepad(snap);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    pollGamepad(snap) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGamepadButtons[idx]);
        return now && !prev;
      };
      if (snap.screen === "title" || snap.screen === "gameover") {
        if (pressed(0) || pressed(9)) {
          this.scene.startNewShow();
        }
      } else if (snap.screen === "playing") {
        if (pressed(2)) this.scene.classify("verbal");
        else if (pressed(0)) this.scene.classify("situational");
        else if (pressed(1)) this.scene.classify("dramatic");
        else if (pressed(3)) this.scene.toggleRadar();
        else if (pressed(4) || pressed(5)) this.scene.triggerSpotlight();
      }
      this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
    }
    updateLiveMeters(snap) {
      const pct = snap.timeLimit > 0 ? Math.max(0, Math.min(100, snap.timeRemaining / snap.timeLimit * 100)) : 0;
      this.timerFillEl.style.width = `${pct.toFixed(1)}%`;
      this.timerTextEl.textContent = `${snap.timeRemaining.toFixed(1)}s`;
      const urgent = snap.timeRemaining <= 5 && !snap.spotlightActive;
      this.timerFillEl.classList.toggle("urgent", urgent);
      this.timerFillEl.classList.toggle("spotlight", snap.spotlightActive);
      this.timerTextEl.classList.toggle("urgent", urgent);
      const chargePct = snap.spotlightActive ? Math.max(0, snap.spotlightTimeRemaining / 5.5 * 100) : snap.spotlightCharge;
      this.spotlightFillEl.style.width = `${chargePct.toFixed(0)}%`;
      const ready = !snap.spotlightActive && snap.spotlightCharge >= 100;
      this.spotlightBtn.classList.toggle("ready", ready);
      this.spotlightBtn.classList.toggle("active", snap.spotlightActive);
      this.spotlightBtn.disabled = !ready && !snap.spotlightActive;
      if (snap.spotlightActive) {
        this.spotlightLabelEl.textContent = `SPOTLIGHT ${snap.spotlightTimeRemaining.toFixed(1)}s`;
      } else if (ready) {
        this.spotlightLabelEl.textContent = this.isTouch ? "SPOTLIGHT READY" : "SPOTLIGHT [SPACE]";
      } else {
        this.spotlightLabelEl.textContent = `CHARGING ${snap.spotlightCharge}%`;
      }
    }
    render(snap) {
      if (snap.screen !== this.lastScreen) {
        this.lastScreen = snap.screen;
        this.titleScreen.classList.toggle("hidden", snap.screen !== "title");
        this.hudRoot.classList.toggle("hidden", snap.screen !== "playing");
        this.gameoverScreen.classList.toggle("hidden", snap.screen !== "gameover");
        if (snap.screen === "gameover") {
          this.renderGameOver(snap);
        }
      }
      if (snap.bestScore > 0) {
        this.titleBestEl.textContent = `BEST CRITIC SCORE: ${snap.bestScore}`;
        this.titleBestEl.classList.remove("hidden");
      } else {
        this.titleBestEl.classList.add("hidden");
      }
      this.muteBtn.innerHTML = snap.muted ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
      this.muteBtn.setAttribute("aria-label", snap.muted ? "Unmute audio" : "Mute audio");
      if (snap.screen !== "playing") return;
      this.sceneCounterEl.textContent = `SCENE ${Math.min(snap.sceneIndex + 1, snap.totalScenes)}/${snap.totalScenes}`;
      this.scoreEl.textContent = String(snap.score);
      this.streakEl.textContent = snap.streak > 0 ? `${snap.streak}x STREAK` : "0x STREAK";
      this.streakEl.classList.toggle("hot", snap.streak >= 3);
      let starsHtml = "";
      for (let i = 0; i < snap.maxLives; i++) {
        starsHtml += `<span class="star ${i < snap.lives ? "lit" : "dim"}">\u2605</span>`;
      }
      this.starsEl.innerHTML = starsHtml;
      if (snap.currentScene) {
        if (snap.currentScene.id !== this.lastSceneId) {
          this.lastSceneId = snap.currentScene.id;
          this.cueTagEl.textContent = `CUE #${String(snap.sceneIndex + 1).padStart(2, "0")} \u2022 ${snap.currentScene.title}`;
          this.sceneTextEl.textContent = snap.currentScene.sceneText;
          this.expectationEl.textContent = snap.currentScene.expectation;
          this.realityEl.textContent = snap.currentScene.reality;
          this.sceneCard.classList.remove("card-enter");
          void this.sceneCard.offsetWidth;
          this.sceneCard.classList.add("card-enter");
        }
        this.radarOverlay.classList.toggle("open", snap.radarOpen);
        this.sceneCard.classList.toggle("radar-active", snap.radarOpen);
        this.sceneCard.classList.toggle("spotlight-active", snap.spotlightActive);
        this.spotlightCueEl.classList.toggle("hidden", !snap.spotlightActive);
        this.scanBtn.textContent = snap.radarOpen ? "RADAR ACTIVE" : this.isTouch ? "TAP TO SCAN" : "RADAR SCAN [R]";
        this.scanBtn.classList.toggle("active", snap.radarOpen);
      }
      if (snap.lastFeedback) {
        this.feedbackToast.classList.remove("hidden", "good", "bad");
        this.feedbackToast.classList.add(snap.lastFeedback.correct ? "good" : "bad");
        this.feedbackHeadEl.textContent = snap.lastFeedback.headline;
        this.feedbackEffectEl.textContent = snap.lastFeedback.effect;
      } else {
        this.feedbackToast.classList.add("hidden");
      }
      this.updateLiveMeters(snap);
    }
    renderGameOver(snap) {
      this.goTitleEl.textContent = snap.victory ? "STANDING OVATION!" : "CURTAIN CALL!";
      this.goTitleEl.classList.toggle("victory", snap.victory);
      this.goSubtitleEl.textContent = snap.victory ? "All 12 narrative expectation gaps scanned and routed." : "The audience ran out of patience and pelted the stage with playbills!";
      this.goScoreEl.textContent = String(snap.score);
      this.goBestEl.textContent = String(snap.bestScore);
      this.goStreakEl.textContent = `${snap.maxStreak}x`;
      const rows = [
        { key: "verbal", name: "Verbal Irony", colorClass: "cyan" },
        { key: "situational", name: "Situational Irony", colorClass: "amber" },
        { key: "dramatic", name: "Dramatic Irony", colorClass: "violet" }
      ];
      this.goBreakdownEl.innerHTML = rows.map((r) => {
        const st = snap.stats[r.key];
        const pct = st.total > 0 ? Math.round(st.correct / st.total * 100) : 0;
        const ratio = st.total > 0 ? `${st.correct}/${st.total} (${pct}%)` : "\u2014";
        return `
          <div class="breakdown-row">
            <div class="breakdown-meta">
              <span class="breakdown-name ${r.colorClass}">${r.name}</span>
              <span class="breakdown-val">${ratio}</span>
            </div>
            <div class="breakdown-bar">
              <div class="breakdown-fill ${r.colorClass}" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      }).join("");
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
    }
  };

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
      const isCropped = Boolean(go?.isCropped);
      const hwRepeat = !isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f?.u0 === 0 && f?.v0 === 1 && f?.u1 === 1 && f?.v1 === 0;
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
  async function waitForFonts() {
    if (!document.fonts?.ready) return;
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 600))
    ]);
  }
  async function bootstrap() {
    await waitForFonts();
    const savedBest = await loadState("irony_radar_best_score", 0);
    const initialBest = Number.isFinite(savedBest) && savedBest > 0 ? savedBest : 0;
    const soundCtrl = new SoundController();
    const stageScene = new StageScene();
    stageScene.configure(soundCtrl, initialBest, (newBest) => {
      void saveState("irony_radar_best_score", newBest);
    });
    const hud = new HudController(stageScene);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070f1e",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [stageScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return stageScene.getSnapshot();
      },
      sim(seconds) {
        const step = 1 / 60;
        let remaining = Math.max(0, seconds);
        while (remaining > 1e-4) {
          const dt = Math.min(step, remaining);
          stageScene.stepSimulation(dt);
          remaining -= dt;
        }
        hud.render(stageScene.getSnapshot());
      },
      pause() {
        stageScene.setPaused(true);
      },
      resume() {
        stageScene.setPaused(false);
      },
      start() {
        stageScene.startNewShow();
      },
      classify(type) {
        stageScene.classify(type);
      },
      toggleRadar() {
        stageScene.toggleRadar();
      },
      triggerSpotlight() {
        stageScene.triggerSpotlight();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUQxSzQyVS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9nYW1lL1N0YWdlU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvZGF0YS9zY2VuZXMudHMiLCAiLi4vc3JjL3VpL0h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFN0YWdlU2NlbmUgfSBmcm9tICcuL2dhbWUvU3RhZ2VTY2VuZSc7XG5pbXBvcnQgeyBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9IdWRDb250cm9sbGVyJztcbmltcG9ydCB0eXBlIHsgSXJvbnlUeXBlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMge1xuICAgIHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKG5hbWU6IHN0cmluZykgPT4gUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmRlZmluZWQgfTtcbiAgfSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM/OiB7IHdyYXBGcmFtZT86IGJvb2xlYW4gfSB9XG4gICAgfCB1bmRlZmluZWQ7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHtcbiAgICAgICAgX2h3UmVwZWF0UGF0Y2hlZD86IGJvb2xlYW47XG4gICAgICAgIHJ1bj86IChjdHg6IHVua25vd24sIGdvOiB1bmtub3duLCBlbDogdW5rbm93bikgPT4gdm9pZDtcbiAgICAgICAgZnJhbWU/OiB7XG4gICAgICAgICAgc291cmNlPzogeyBnbFRleHR1cmU/OiB7IHdyYXBTPzogbnVtYmVyOyB3cmFwVD86IG51bWJlciB9IH07XG4gICAgICAgICAgdTA/OiBudW1iZXI7XG4gICAgICAgICAgdjA/OiBudW1iZXI7XG4gICAgICAgICAgdTE/OiBudW1iZXI7XG4gICAgICAgICAgdjE/OiBudW1iZXI7XG4gICAgICAgIH07XG4gICAgICAgIHV2TWF0cml4PzogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCB8fCAhdGV4dHVyZXIucnVuKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAoY3R4OiB1bmtub3duLCBnbzogdW5rbm93biwgZWw6IHVua25vd24pIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaXNDcm9wcGVkID0gQm9vbGVhbigoZ28gYXMgeyBpc0Nyb3BwZWQ/OiBib29sZWFuIH0pPy5pc0Nyb3BwZWQpO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFpc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmPy51MCA9PT0gMCAmJlxuICAgICAgZj8udjAgPT09IDEgJiZcbiAgICAgIGY/LnUxID09PSAxICYmXG4gICAgICBmPy52MSA9PT0gMDtcbiAgICBpZiAoc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zKSB7XG4gICAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIH1cbiAgICBpZiAoaHdSZXBlYXQgJiYgdGhpcy51dk1hdHJpeD8ucXVhZCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHdhaXRGb3JGb250cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKCFkb2N1bWVudC5mb250cz8ucmVhZHkpIHJldHVybjtcbiAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCA2MDApKSxcbiAgXSk7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYXdhaXQgd2FpdEZvckZvbnRzKCk7XG5cbiAgY29uc3Qgc2F2ZWRCZXN0ID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oJ2lyb255X3JhZGFyX2Jlc3Rfc2NvcmUnLCAwKTtcbiAgY29uc3QgaW5pdGlhbEJlc3QgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWRCZXN0KSAmJiBzYXZlZEJlc3QgPiAwID8gc2F2ZWRCZXN0IDogMDtcblxuICBjb25zdCBzb3VuZEN0cmwgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHN0YWdlU2NlbmUgPSBuZXcgU3RhZ2VTY2VuZSgpO1xuICBzdGFnZVNjZW5lLmNvbmZpZ3VyZShzb3VuZEN0cmwsIGluaXRpYWxCZXN0LCAobmV3QmVzdCkgPT4ge1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdpcm9ueV9yYWRhcl9iZXN0X3Njb3JlJywgbmV3QmVzdCk7XG4gIH0pO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHN0YWdlU2NlbmUpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwZjFlJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsXG4gICAgfSxcbiAgICBzY2VuZTogW3N0YWdlU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIHR5cGVkIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyBwbGF5dGVzdCAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHN0YWdlU2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgICB3aGlsZSAocmVtYWluaW5nID4gMC4wMDAxKSB7XG4gICAgICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oc3RlcCwgcmVtYWluaW5nKTtcbiAgICAgICAgc3RhZ2VTY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIHJlbWFpbmluZyAtPSBkdDtcbiAgICAgIH1cbiAgICAgIGh1ZC5yZW5kZXIoc3RhZ2VTY2VuZS5nZXRTbmFwc2hvdCgpKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgc3RhZ2VTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBzdGFnZVNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydCgpIHtcbiAgICAgIHN0YWdlU2NlbmUuc3RhcnROZXdTaG93KCk7XG4gICAgfSxcbiAgICBjbGFzc2lmeSh0eXBlOiBJcm9ueVR5cGUpIHtcbiAgICAgIHN0YWdlU2NlbmUuY2xhc3NpZnkodHlwZSk7XG4gICAgfSxcbiAgICB0b2dnbGVSYWRhcigpIHtcbiAgICAgIHN0YWdlU2NlbmUudG9nZ2xlUmFkYXIoKTtcbiAgICB9LFxuICAgIHRyaWdnZXJTcG90bGlnaHQoKSB7XG4gICAgICBzdGFnZVNjZW5lLnRyaWdnZXJTcG90bGlnaHQoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1MgPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby90aGVhdGVyX2dyb292ZS5tcDMnLFxuICBzY2FuOiAnYXNzZXRzL2F1ZGlvL3NmeF9zY2FuLndhdicsXG4gIGNvcnJlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2NvcnJlY3Qud2F2JyxcbiAgd3Jvbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dyb25nLndhdicsXG4gIHNwb3RsaWdodDogJ2Fzc2V0cy9hdWRpby9zZnhfc3BvdGxpZ2h0LndhdicsXG4gIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgY3VydGFpbjogJ2Fzc2V0cy9hdWRpby9zZnhfY3VydGFpbi53YXYnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2Jyxcbn0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICBzZnhWb2x1bWU6IDAuNjgsXG4gICAgbXV0ZVN0b3JhZ2VLZXk6ICdpcm9ueV9yYWRhcl9tdXRlZCcsXG4gICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgfSk7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21XYW50ZWQgPSBmYWxzZTtcblxuICB1bmxvY2tBbmRQcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5hdWRpb1xuICAgICAgICAubG9hZChUUkFDS1MpXG4gICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgICAgaWYgKHRoaXMuYmdtV2FudGVkKSB7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgZmFkZU1zOiAzNTAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIC8vIElnbm9yZSBhdWRpbyBkZWNvZGUgZmFpbHVyZXMgaW4gcmVzdHJpY3RlZCBlbnZpcm9ubWVudHNcbiAgICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgc3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5iZ21XYW50ZWQgPSB0cnVlO1xuICAgIHRoaXMudW5sb2NrQW5kUHJlbG9hZCgpO1xuICAgIGlmICh0aGlzLmxvYWRlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIGZhZGVNczogMzUwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHN0b3BCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5iZ21XYW50ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmF1ZGlvLnN0b3BCZ20oKTtcbiAgfVxuXG4gIHBsYXlTY2FuKCk6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQW5kUHJlbG9hZCgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2NhbicsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwbGF5Q29ycmVjdChzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudW5sb2NrQW5kUHJlbG9hZCgpO1xuICAgIGNvbnN0IHBpdGNoQm9vc3QgPSBNYXRoLm1pbigxLjIyLCAxLjAgKyBNYXRoLm1heCgwLCBzdHJlYWsgLSAxKSAqIDAuMDM1KTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NvcnJlY3QnLCB7IHZvbHVtZTogMC44NSwgcmF0ZTogcGl0Y2hCb29zdCB9KTtcbiAgfVxuXG4gIHBsYXlXcm9uZygpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFByZWxvYWQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dyb25nJywgeyB2b2x1bWU6IDAuODgsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHBsYXlTcG90bGlnaHQoKTogdm9pZCB7XG4gICAgdGhpcy51bmxvY2tBbmRQcmVsb2FkKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzcG90bGlnaHQnLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgcGxheVRpY2sodXJnZW50OiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGljaycsIHtcbiAgICAgIHZvbHVtZTogdXJnZW50ID8gMC41NSA6IDAuMjgsXG4gICAgICByYXRlOiB1cmdlbnQgPyAxLjE4IDogMC45NSxcbiAgICAgIG1pbkdhcE1zOiAyNTAsXG4gICAgfSk7XG4gIH1cblxuICBwbGF5Q3VydGFpbigpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFByZWxvYWQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2N1cnRhaW4nLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgfVxuXG4gIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLnVubG9ja0FuZFByZWxvYWQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy51bmxvY2tBbmRQcmVsb2FkKCk7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgYnVpbGRTaHVmZmxlZERlY2sgfSBmcm9tICcuLi9kYXRhL3NjZW5lcyc7XG5pbXBvcnQgdHlwZSB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgRmVlZGJhY2tCYW5uZXIsXG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBJcm9ueVR5cGUsXG4gIFNjZW5lUHJvbXB0LFxuICBUeXBlQnJlYWtkb3duLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RhZ2VFdmVudHMge1xuICBzdGF0ZUNoYW5nZTogKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbiAgcmVhZHk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQbGF5YmlsbFByb2plY3RpbGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcm90U3BlZWQ6IG51bWJlcjtcbiAgdGFyZ2V0WTogbnVtYmVyO1xuICBib3VuY2VkOiBib29sZWFuO1xuICBsaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBHYXRlTGFuZVZpc3VhbCB7XG4gIHR5cGU6IElyb255VHlwZTtcbiAgeTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBnbG93OiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBlbWJsZW06IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgZmxhc2hBbHBoYTogbnVtYmVyO1xufVxuXG5jb25zdCBUT1RBTF9TQ0VORVMgPSAxMjtcbmNvbnN0IE1BWF9MSVZFUyA9IDU7XG5jb25zdCBCQVNFX1RJTUVfTElNSVQgPSAxODtcbmNvbnN0IE1JTl9USU1FX0xJTUlUID0gMTEuNTtcbmNvbnN0IFNQT1RMSUdIVF9EVVJBVElPTiA9IDUuNTtcbmNvbnN0IFNQT1RMSUdIVF9TTE9XX0ZBQ1RPUiA9IDAuMzU7XG5jb25zdCBUUkFOU0lUSU9OX0RFTEFZID0gMS4yNTtcblxuY29uc3QgVFlQRV9NRVRBOiBSZWNvcmQ8SXJvbnlUeXBlLCB7IGxhYmVsOiBzdHJpbmc7IGNvbG9yOiBudW1iZXI7IGZyYW1lOiBudW1iZXIgfT4gPSB7XG4gIHZlcmJhbDogeyBsYWJlbDogJ1ZFUkJBTCcsIGNvbG9yOiAweDM4YmRmOCwgZnJhbWU6IDAgfSxcbiAgc2l0dWF0aW9uYWw6IHsgbGFiZWw6ICdTSVRVQVRJT05BTCcsIGNvbG9yOiAweGZiYmYyNCwgZnJhbWU6IDEgfSxcbiAgZHJhbWF0aWM6IHsgbGFiZWw6ICdEUkFNQVRJQycsIGNvbG9yOiAweGMwODRmYywgZnJhbWU6IDIgfSxcbn07XG5cbmV4cG9ydCBjbGFzcyBTdGFnZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIHJlYWRvbmx5IGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXI8U3RhZ2VFdmVudHM+KCk7XG4gIHByaXZhdGUgc291bmRDdHJsITogU291bmRDb250cm9sbGVyO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgb25CZXN0U2NvcmVDaGFuZ2VkPzogKHNjb3JlOiBudW1iZXIpID0+IHZvaWQ7XG5cbiAgLy8gQ29yZSBzaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBtYXhTdHJlYWsgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gTUFYX0xJVkVTO1xuICBwcml2YXRlIGRlY2s6IFNjZW5lUHJvbXB0W10gPSBbXTtcbiAgcHJpdmF0ZSBzY2VuZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBjdXJyZW50U2NlbmU6IFNjZW5lUHJvbXB0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGltZVJlbWFpbmluZyA9IEJBU0VfVElNRV9MSU1JVDtcbiAgcHJpdmF0ZSB0aW1lTGltaXQgPSBCQVNFX1RJTUVfTElNSVQ7XG4gIHByaXZhdGUgcmFkYXJPcGVuID0gZmFsc2U7XG4gIHByaXZhdGUgc3BvdGxpZ2h0QWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgc3BvdGxpZ2h0VGltZVJlbWFpbmluZyA9IDA7XG4gIHByaXZhdGUgc3BvdGxpZ2h0Q2hhcmdlID0gMTAwO1xuICBwcml2YXRlIHRyYW5zaXRpb25UaW1lciA9IDA7XG4gIHByaXZhdGUgZmVlZGJhY2tUaW1lciA9IDA7XG4gIHByaXZhdGUgbGFzdEZlZWRiYWNrOiBGZWVkYmFja0Jhbm5lciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHZpY3RvcnkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0V2hvbGVUaWNrID0gLTE7XG4gIHByaXZhdGUgc3RhdHM6IFJlY29yZDxJcm9ueVR5cGUsIFR5cGVCcmVha2Rvd24+ID0ge1xuICAgIHZlcmJhbDogeyBjb3JyZWN0OiAwLCB0b3RhbDogMCB9LFxuICAgIHNpdHVhdGlvbmFsOiB7IGNvcnJlY3Q6IDAsIHRvdGFsOiAwIH0sXG4gICAgZHJhbWF0aWM6IHsgY29ycmVjdDogMCwgdG90YWw6IDAgfSxcbiAgfTtcblxuICAvLyBMYXlvdXQgbWV0cmljc1xuICBwcml2YXRlIHZpZXdXID0gMTI4MDtcbiAgcHJpdmF0ZSB2aWV3SCA9IDcyMDtcbiAgcHJpdmF0ZSBiZWx0WSA9IDQ2MDtcbiAgcHJpdmF0ZSBiZWx0SCA9IDEzMjtcbiAgcHJpdmF0ZSBiZWx0TGVmdCA9IDY0O1xuICBwcml2YXRlIGJlbHRSaWdodCA9IDk4MDtcbiAgcHJpdmF0ZSBnYXRlWCA9IDEwNDU7XG5cbiAgLy8gVmlzdWFsIG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJhZGFyR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29udmV5b3JCZWx0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgYmVsdEZyYW1lR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY3VydGFpbkdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNwb3RsaWdodEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGF1ZGllbmNlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3BhcmtHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHRyYXlDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHRyYXlCYXNlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHJheVByb3BTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIHRyYXlDdWVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdHJheVggPSAxODA7XG4gIHByaXZhdGUgdHJheVkgPSA0NjA7XG4gIHByaXZhdGUgdHJheVJvdXRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cmF5Um91dGVUYXJnZXRYID0gMTA1MDtcbiAgcHJpdmF0ZSB0cmF5Um91dGVUYXJnZXRZID0gNDYwO1xuICBwcml2YXRlIHRyYXlTY2FsZSA9IDE7XG5cbiAgcHJpdmF0ZSBnYXRlTGFuZXM6IEdhdGVMYW5lVmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBwbGF5YmlsbHM6IFBsYXliaWxsUHJvamVjdGlsZVtdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB2eDogbnVtYmVyOyB2eTogbnVtYmVyOyBjb2xvcjogbnVtYmVyOyBsaWZlOiBudW1iZXI7IG1heExpZmU6IG51bWJlciB9PiA9IFtdO1xuICBwcml2YXRlIGhlY2tsZVRleHRzOiBBcnJheTx7IHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0OyB2eTogbnVtYmVyOyBsaWZlOiBudW1iZXIgfT4gPSBbXTtcblxuICBwcml2YXRlIHJhZGFyQW5nbGUgPSAwO1xuICBwcml2YXRlIGJlbHRTY3JvbGwgPSAwO1xuICBwcml2YXRlIGF1ZGllbmNlQm91bmNlID0gMDtcbiAgcHJpdmF0ZSBjdXJ0YWluU2xhbUZsYXNoID0gMDtcbiAgcHJpdmF0ZSByZXNpemVCb3VuZD86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1N0YWdlU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZShcbiAgICBzb3VuZEN0cmw6IFNvdW5kQ29udHJvbGxlcixcbiAgICBpbml0aWFsQmVzdFNjb3JlOiBudW1iZXIsXG4gICAgb25CZXN0U2NvcmVDaGFuZ2VkOiAoc2NvcmU6IG51bWJlcikgPT4gdm9pZCxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZEN0cmwgPSBzb3VuZEN0cmw7XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBpbml0aWFsQmVzdFNjb3JlO1xuICAgIHRoaXMub25CZXN0U2NvcmVDaGFuZ2VkID0gb25CZXN0U2NvcmVDaGFuZ2VkO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YWdlX2JsdWVwcmludCcsICdhc3NldHMvYmFja2dyb3VuZHMvc3RhZ2VfYmx1ZXByaW50LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29udmV5b3JfdGlsZScsICdhc3NldHMvYmFja2dyb3VuZHMvY29udmV5b3JfdGlsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BsYXliaWxsX3dhZCcsICdhc3NldHMvc3ByaXRlcy9wbGF5YmlsbF93YWQucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdpcm9ueV9lbWJsZW1zJywgJ2Fzc2V0cy9zcHJpdGVzL2lyb255X2VtYmxlbXNfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdkaW9yYW1hX3Byb3BzJywgJ2Fzc2V0cy9zcHJpdGVzL3NjZW5lX2Rpb3JhbWFfcHJvcHNfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgdHJhbnNpZW50IHZpc3VhbCBhcnJheXMgZm9yIHNhZmUgcmVzdGFydFxuICAgIHRoaXMuZ2F0ZUxhbmVzID0gW107XG4gICAgdGhpcy5wbGF5YmlsbHMgPSBbXTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMuaGVja2xlVGV4dHMgPSBbXTtcbiAgICB0aGlzLnJhZGFyQW5nbGUgPSAwO1xuICAgIHRoaXMuYmVsdFNjcm9sbCA9IDA7XG4gICAgdGhpcy5hdWRpZW5jZUJvdW5jZSA9IDA7XG4gICAgdGhpcy5jdXJ0YWluU2xhbUZsYXNoID0gMDtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy52aWV3VyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICB0aGlzLnZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQgfHwgNzIwO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBzdGFnZSBibHVlcHJpbnRcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLnZpZXdXIC8gMiwgdGhpcy52aWV3SCAvIDIsICdzdGFnZV9ibHVlcHJpbnQnKS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIEFuaW1hdGVkIHJhZGFyIHN3ZWVwICYgYmx1ZXByaW50IGdyaWQgb3ZlcmxheVxuICAgIHRoaXMucmFkYXJHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyAzLiBUaWxlYWJsZSBjb252ZXlvciBiZWx0XG4gICAgdGhpcy5jb252ZXlvckJlbHQgPSB0aGlzLmFkZC50aWxlU3ByaXRlKFxuICAgICAgdGhpcy52aWV3VyAvIDIsXG4gICAgICB0aGlzLmJlbHRZLFxuICAgICAgdGhpcy52aWV3VyxcbiAgICAgIHRoaXMuYmVsdEgsXG4gICAgICAnY29udmV5b3JfdGlsZScsXG4gICAgKS5zZXREZXB0aCg0KTtcblxuICAgIC8vIDQuIEJlbHQgcmFpbHMsIGFycm93cywgZ2F0ZSBkaXZpZGVyIGxpbmVzXG4gICAgdGhpcy5iZWx0RnJhbWVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyA1LiBTb3J0ZXIgZ2F0ZSBsYW5lcyAoMyB2ZXJ0aWNhbCBjaHV0ZXMgb24gcmlnaHQgc2lkZSlcbiAgICBjb25zdCB0eXBlczogSXJvbnlUeXBlW10gPSBbJ3ZlcmJhbCcsICdzaXR1YXRpb25hbCcsICdkcmFtYXRpYyddO1xuICAgIGZvciAoY29uc3QgdHlwZSBvZiB0eXBlcykge1xuICAgICAgY29uc3QgbWV0YSA9IFRZUEVfTUVUQVt0eXBlXTtcbiAgICAgIGNvbnN0IGdsb3cgPSB0aGlzLmFkZFxuICAgICAgICAucmVjdGFuZ2xlKDAsIDAsIDEyMCwgNDQsIG1ldGEuY29sb3IsIDAuMTQpXG4gICAgICAgIC5zZXRTdHJva2VTdHlsZSgyLCBtZXRhLmNvbG9yLCAwLjcpXG4gICAgICAgIC5zZXREZXB0aCg2KTtcbiAgICAgIGNvbnN0IGVtYmxlbSA9IHRoaXMuYWRkXG4gICAgICAgIC5zcHJpdGUoMCwgMCwgJ2lyb255X2VtYmxlbXMnLCBtZXRhLmZyYW1lKVxuICAgICAgICAuc2V0RGVwdGgoNyk7XG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIG1ldGEubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNlMmU4ZjAnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDcpO1xuICAgICAgdGhpcy5nYXRlTGFuZXMucHVzaCh7XG4gICAgICAgIHR5cGUsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIGNvbG9yOiBtZXRhLmNvbG9yLFxuICAgICAgICBnbG93LFxuICAgICAgICBlbWJsZW0sXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBmbGFzaEFscGhhOiAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gNi4gTW92aW5nIGRpb3JhbWEgdHJheSBvbiB0aGUgY29udmV5b3JcbiAgICB0aGlzLnRyYXlCYXNlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMudHJheVByb3BTcHJpdGUgPSB0aGlzLmFkZC5zcHJpdGUoMCwgLTQsICdkaW9yYW1hX3Byb3BzJywgMCk7XG4gICAgdGhpcy50cmF5Q3VlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA0MiwgJ0NVRSAjMDEnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy50cmF5Q29udGFpbmVyID0gdGhpcy5hZGRcbiAgICAgIC5jb250YWluZXIodGhpcy5iZWx0TGVmdCwgdGhpcy5iZWx0WSwgW1xuICAgICAgICB0aGlzLnRyYXlCYXNlR3JhcGhpY3MsXG4gICAgICAgIHRoaXMudHJheVByb3BTcHJpdGUsXG4gICAgICAgIHRoaXMudHJheUN1ZVRleHQsXG4gICAgICBdKVxuICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgLy8gNy4gRmFsbGluZyBjdXJ0YWluIHRocmVzaG9sZCBiYXJcbiAgICB0aGlzLmN1cnRhaW5HcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTIpO1xuXG4gICAgLy8gOC4gVm9sdW1ldHJpYyBzcG90bGlnaHQgY29uZXNcbiAgICB0aGlzLnNwb3RsaWdodEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNCk7XG5cbiAgICAvLyA5LiBBdWRpZW5jZSBzaWxob3VldHRlIHJvdyBhdCBib3R0b20gZWRnZVxuICAgIHRoaXMuYXVkaWVuY2VHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTUpO1xuXG4gICAgLy8gMTAuIFNwYXJrcyBsYXllclxuICAgIHRoaXMuc3BhcmtHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTgpO1xuXG4gICAgLy8gTGF5b3V0ICYgcmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICB0aGlzLnJlc2l6ZUJvdW5kID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVCb3VuZCk7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVCb3VuZCkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVCb3VuZCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmRyYXdUcmF5VmlzdWFsKGZhbHNlKTtcbiAgICB0aGlzLnRyYXlDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdyZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHdpZHRoKTtcbiAgICB0aGlzLnZpZXdIID0gTWF0aC5tYXgoMjgwLCBoZWlnaHQpO1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLnZpZXdIIDwgNDgwO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh0aGlzLnZpZXdXIC8gMjA0OCwgdGhpcy52aWV3SCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih0aGlzLnZpZXdXIC8gMiwgdGhpcy52aWV3SCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gQ29udmV5b3IgZ2VvbWV0cnkgXHUyMDE0IHBvc2l0aW9uZWQgY2xlYW5seSBiZXR3ZWVuIGNlbnRlciBjYXJkIGFuZCBib3R0b20gZ2F0ZSBjb25zb2xlXG4gICAgdGhpcy5iZWx0WSA9IGNvbXBhY3QgPyBNYXRoLnJvdW5kKHRoaXMudmlld0ggKiAwLjY0KSA6IE1hdGgucm91bmQodGhpcy52aWV3SCAqIDAuNjUpO1xuICAgIHRoaXMuYmVsdEggPSBjb21wYWN0ID8gTWF0aC5yb3VuZChNYXRoLm1pbig4MiwgdGhpcy52aWV3SCAqIDAuMjEpKSA6IE1hdGgucm91bmQoTWF0aC5taW4oMTM4LCB0aGlzLnZpZXdIICogMC4xOTUpKTtcbiAgICB0aGlzLmJlbHRMZWZ0ID0gTWF0aC5yb3VuZCh0aGlzLnZpZXdXICogMC4wOCk7XG4gICAgY29uc3QgZ2F0ZUFyZWFXID0gY29tcGFjdCA/IDEzMiA6IE1hdGgubWluKDE5NSwgTWF0aC5yb3VuZCh0aGlzLnZpZXdXICogMC4xNykpO1xuICAgIHRoaXMuYmVsdFJpZ2h0ID0gTWF0aC5tYXgodGhpcy5iZWx0TGVmdCArIDE4MCwgdGhpcy52aWV3VyAtIGdhdGVBcmVhVyAtIDI0KTtcbiAgICB0aGlzLmdhdGVYID0gdGhpcy5iZWx0UmlnaHQgKyBNYXRoLnJvdW5kKGdhdGVBcmVhVyAqIDAuNTIpO1xuXG4gICAgY29uc3QgYmVsdFNwYW4gPSB0aGlzLmJlbHRSaWdodCAtIHRoaXMuYmVsdExlZnQ7XG4gICAgdGhpcy5jb252ZXlvckJlbHRcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmJlbHRMZWZ0ICsgYmVsdFNwYW4gLyAyLCB0aGlzLmJlbHRZKVxuICAgICAgLnNldFNpemUoYmVsdFNwYW4sIHRoaXMuYmVsdEgpO1xuXG4gICAgLy8gVGlsZSBzY2FsZSBzbyB0aGUgMTAyNHgxMDI0IGNvbnZleW9yIGJlbHQgZml0cyB2ZXJ0aWNhbGx5IHdpdGggaXRzIHJhaWxzIGFsaWduZWRcbiAgICBjb25zdCB0aWxlU2NhbGUgPSB0aGlzLmJlbHRIIC8gMTAyNDtcbiAgICB0aGlzLmNvbnZleW9yQmVsdC5zZXRUaWxlU2NhbGUodGlsZVNjYWxlLCB0aWxlU2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gMyBnYXRlIGNodXRlcyBhbG9uZyB0aGUgcmlnaHQgc2lkZSBvZiB0aGUgY29udmV5b3JcbiAgICBjb25zdCBsYW5lU3BhY2luZyA9IGNvbXBhY3QgPyBNYXRoLnJvdW5kKHRoaXMuYmVsdEggKiAwLjM2KSA6IE1hdGgucm91bmQodGhpcy5iZWx0SCAqIDAuNDQpO1xuICAgIGNvbnN0IGxhbmVIID0gY29tcGFjdCA/IDI2IDogMzg7XG4gICAgY29uc3QgbGFuZVcgPSBNYXRoLm1heCgxMDYsIGdhdGVBcmVhVyAtIDE0KTtcbiAgICBjb25zdCBlbWJsZW1TaXplID0gY29tcGFjdCA/IDIyIDogMzI7XG5cbiAgICB0aGlzLmdhdGVMYW5lcy5mb3JFYWNoKChsYW5lLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IG9mZnNldFkgPSAoaWR4IC0gMSkgKiBsYW5lU3BhY2luZztcbiAgICAgIGxhbmUueSA9IHRoaXMuYmVsdFkgKyBvZmZzZXRZO1xuICAgICAgbGFuZS5nbG93LnNldFBvc2l0aW9uKHRoaXMuZ2F0ZVgsIGxhbmUueSkuc2V0U2l6ZShsYW5lVywgbGFuZUgpO1xuICAgICAgbGFuZS5lbWJsZW1cbiAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMuZ2F0ZVggLSBsYW5lVyAvIDIgKyBlbWJsZW1TaXplICogMC42MiwgbGFuZS55KVxuICAgICAgICAuc2V0RGlzcGxheVNpemUoZW1ibGVtU2l6ZSwgZW1ibGVtU2l6ZSk7XG4gICAgICBsYW5lLmxhYmVsXG4gICAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmdhdGVYIC0gbGFuZVcgLyAyICsgZW1ibGVtU2l6ZSAqIDEuMjUsIGxhbmUueSlcbiAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTBweCcgOiAnMTJweCcpO1xuICAgIH0pO1xuXG4gICAgLy8gU2NhbGUgZGlvcmFtYSB0cmF5IHByb3BvcnRpb25hbGx5IHRvIGJlbHQgaGVpZ2h0XG4gICAgdGhpcy50cmF5U2NhbGUgPSBjb21wYWN0ID8gMC42NiA6IDEuMDtcbiAgICB0aGlzLnRyYXlDb250YWluZXIuc2V0U2NhbGUodGhpcy50cmF5U2NhbGUpO1xuICAgIGlmICghdGhpcy50cmF5Um91dGluZykge1xuICAgICAgdGhpcy50cmF5WSA9IHRoaXMuYmVsdFk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3U3RhdGljQmVsdEZyYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdGF0aWNCZWx0RnJhbWUoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmVsdEZyYW1lR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgY29uc3QgbGVmdCA9IHRoaXMuYmVsdExlZnQ7XG4gICAgY29uc3QgcmlnaHQgPSB0aGlzLmJlbHRSaWdodDtcbiAgICBjb25zdCB0b3AgPSB0aGlzLmJlbHRZIC0gdGhpcy5iZWx0SCAvIDI7XG4gICAgY29uc3QgYm90dG9tID0gdGhpcy5iZWx0WSArIHRoaXMuYmVsdEggLyAyO1xuXG4gICAgLy8gT3V0ZXIgY3lhbiBibHVlcHJpbnQgdGVjaG5pY2FsIGJvcmRlciBhcm91bmQgY29udmV5b3JcbiAgICBnLmxpbmVTdHlsZSgyLCAweDM4YmRmOCwgMC41NSk7XG4gICAgZy5zdHJva2VSZWN0KGxlZnQgLSAyLCB0b3AgLSAyLCByaWdodCAtIGxlZnQgKyA0LCB0aGlzLmJlbHRIICsgNCk7XG5cbiAgICAvLyBFbnRyYW5jZSAmIGV4aXQgYnJhY2tldHNcbiAgICBnLmZpbGxTdHlsZSgweDBmMTcyYSwgMC45Mik7XG4gICAgZy5maWxsUmVjdChsZWZ0IC0gMTQsIHRvcCAtIDYsIDE0LCB0aGlzLmJlbHRIICsgMTIpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4ZmJiZjI0LCAwLjg1KTtcbiAgICBnLnN0cm9rZVJlY3QobGVmdCAtIDE0LCB0b3AgLSA2LCAxNCwgdGhpcy5iZWx0SCArIDEyKTtcblxuICAgIC8vIFJvdXRpbmcgY29ubmVjdG9yIGxpbmVzIGZyb20gY29udmV5b3IgZXhpdCB0byBlYWNoIG9mIHRoZSAzIGNodXRlc1xuICAgIGZvciAoY29uc3QgbGFuZSBvZiB0aGlzLmdhdGVMYW5lcykge1xuICAgICAgZy5saW5lU3R5bGUoMiwgbGFuZS5jb2xvciwgMC40KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhyaWdodCwgdGhpcy5iZWx0WSk7XG4gICAgICBnLmxpbmVUbyhyaWdodCArIDE2LCBsYW5lLnkpO1xuICAgICAgZy5saW5lVG8odGhpcy5nYXRlWCAtIGxhbmUuZ2xvdy53aWR0aCAvIDIsIGxhbmUueSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBUZWNobmljYWwgdGljayBtYXJrcyBhYm92ZSBiZWx0XG4gICAgZy5saW5lU3R5bGUoMSwgMHgzOGJkZjgsIDAuMzUpO1xuICAgIGNvbnN0IHRpY2tzID0gMTI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gdGlja3M7IGkrKykge1xuICAgICAgY29uc3QgdHggPSBsZWZ0ICsgKChyaWdodCAtIGxlZnQpICogaSkgLyB0aWNrcztcbiAgICAgIGNvbnN0IHRoID0gaSAlIDMgPT09IDAgPyAxMCA6IDU7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8odHgsIHRvcCAtIDQpO1xuICAgICAgZy5saW5lVG8odHgsIHRvcCAtIDQgLSB0aCk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUcmF5VmlzdWFsKHJhZGFyQWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMudHJheUJhc2VHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBNZXRhbGxpYyBibHVlcHJpbnQgc3RhZ2UgdHJheVxuICAgIGNvbnN0IHcgPSAxMDQ7XG4gICAgY29uc3QgaCA9IDkyO1xuICAgIGcuZmlsbFN0eWxlKDB4MGIxNTI4LCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgMTIpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgcmFkYXJBY3RpdmUgPyAweGZiYmYyNCA6IDB4MzhiZGY4LCAwLjk1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KC13IC8gMiwgLWggLyAyLCB3LCBoLCAxMik7XG5cbiAgICAvLyBEdWFsLWxheWVyIGdsb3dpbmcgcmFkYXIgcmluZ3MgYXJvdW5kIGRpb3JhbWEgcHJvcFxuICAgIGlmIChyYWRhckFjdGl2ZSkge1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHgzOGJkZjgsIDAuNyk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSgwLCAtNCwgNDIpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHhmYmJmMjQsIDAuNyk7XG4gICAgICBnLnN0cm9rZUNpcmNsZSgwLCAtNCwgMzQpO1xuICAgIH1cblxuICAgIC8vIENvcm5lciByaXZldHNcbiAgICBnLmZpbGxTdHlsZSgweGZiYmYyNCwgMC45KTtcbiAgICBmb3IgKGNvbnN0IFtyeCwgcnldIG9mIFtcbiAgICAgIFstdyAvIDIgKyA4LCAtaCAvIDIgKyA4XSxcbiAgICAgIFt3IC8gMiAtIDgsIC1oIC8gMiArIDhdLFxuICAgICAgWy13IC8gMiArIDgsIGggLyAyIC0gOF0sXG4gICAgICBbdyAvIDIgLSA4LCBoIC8gMiAtIDhdLFxuICAgIF0pIHtcbiAgICAgIGcuZmlsbENpcmNsZShyeCwgcnksIDIuNSk7XG4gICAgfVxuXG4gICAgdGhpcy50cmF5UHJvcFNwcml0ZS5zZXREaXNwbGF5U2l6ZSg2NiwgNjYpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IFBVQkxJQyBHQU1FIEFDVElPTlMgPT09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIHN0YXJ0TmV3U2hvdygpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNvdW5kQ3RybC5zdGFydEJnbSgpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMubWF4U3RyZWFrID0gMDtcbiAgICB0aGlzLmxpdmVzID0gTUFYX0xJVkVTO1xuICAgIHRoaXMuZGVjayA9IGJ1aWxkU2h1ZmZsZWREZWNrKFRPVEFMX1NDRU5FUyk7XG4gICAgdGhpcy5zY2VuZUluZGV4ID0gMDtcbiAgICB0aGlzLnNwb3RsaWdodENoYXJnZSA9IDEwMDtcbiAgICB0aGlzLnNwb3RsaWdodEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuc3BvdGxpZ2h0VGltZVJlbWFpbmluZyA9IDA7XG4gICAgdGhpcy5sYXN0RmVlZGJhY2sgPSBudWxsO1xuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IDA7XG4gICAgdGhpcy52aWN0b3J5ID0gZmFsc2U7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXRzID0ge1xuICAgICAgdmVyYmFsOiB7IGNvcnJlY3Q6IDAsIHRvdGFsOiAwIH0sXG4gICAgICBzaXR1YXRpb25hbDogeyBjb3JyZWN0OiAwLCB0b3RhbDogMCB9LFxuICAgICAgZHJhbWF0aWM6IHsgY29ycmVjdDogMCwgdG90YWw6IDAgfSxcbiAgICB9O1xuXG4gICAgLy8gQ2xlYXIgb2xkIHByb2plY3RpbGVzXG4gICAgdGhpcy5jbGVhclBsYXliaWxscygpO1xuICAgIHRoaXMubG9hZFNjZW5lQXRJbmRleCgwKTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkU2NlbmVBdEluZGV4KGlkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGlkeCA+PSB0aGlzLmRlY2subGVuZ3RoKSB7XG4gICAgICB0aGlzLmZpbmlzaFNob3codHJ1ZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5zY2VuZUluZGV4ID0gaWR4O1xuICAgIHRoaXMuY3VycmVudFNjZW5lID0gdGhpcy5kZWNrW2lkeF07XG4gICAgLy8gR2VudGx5IHRpZ2h0ZW4gY2xvY2sgYXMgc2hvdyBwcm9ncmVzc2VzXG4gICAgdGhpcy50aW1lTGltaXQgPSBNYXRoLm1heChNSU5fVElNRV9MSU1JVCwgQkFTRV9USU1FX0xJTUlUIC0gaWR4ICogMC41NSk7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gdGhpcy50aW1lTGltaXQ7XG4gICAgdGhpcy5yYWRhck9wZW4gPSB0aGlzLnNwb3RsaWdodEFjdGl2ZTtcbiAgICB0aGlzLnRyYW5zaXRpb25UaW1lciA9IDA7XG4gICAgdGhpcy50cmF5Um91dGluZyA9IGZhbHNlO1xuICAgIHRoaXMubGFzdFdob2xlVGljayA9IE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpO1xuXG4gICAgdGhpcy50cmF5WCA9IHRoaXMuYmVsdExlZnQgKyA0NjtcbiAgICB0aGlzLnRyYXlZID0gdGhpcy5iZWx0WTtcbiAgICB0aGlzLnRyYXlDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy50cmF5WCwgdGhpcy50cmF5WSkuc2V0QWxwaGEoMSkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLnRyYXlQcm9wU3ByaXRlLnNldEZyYW1lKHRoaXMuY3VycmVudFNjZW5lLnByb3BGcmFtZSk7XG4gICAgdGhpcy50cmF5Q3VlVGV4dC5zZXRUZXh0KGBDVUUgIyR7U3RyaW5nKGlkeCArIDEpLnBhZFN0YXJ0KDIsICcwJyl9YCk7XG4gICAgdGhpcy5kcmF3VHJheVZpc3VhbCh0aGlzLnJhZGFyT3Blbik7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlUmFkYXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuY3VycmVudFNjZW5lIHx8IHRoaXMudHJhbnNpdGlvblRpbWVyID4gMCkgcmV0dXJuO1xuICAgIHRoaXMucmFkYXJPcGVuID0gIXRoaXMucmFkYXJPcGVuO1xuICAgIHRoaXMuc291bmRDdHJsLnBsYXlTY2FuKCk7XG4gICAgdGhpcy5kcmF3VHJheVZpc3VhbCh0aGlzLnJhZGFyT3Blbik7XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU3BvdGxpZ2h0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmN1cnJlbnRTY2VuZSB8fCB0aGlzLnRyYW5zaXRpb25UaW1lciA+IDApIHJldHVybjtcbiAgICBpZiAodGhpcy5zcG90bGlnaHRBY3RpdmUgfHwgdGhpcy5zcG90bGlnaHRDaGFyZ2UgPCAxMDApIHJldHVybjtcblxuICAgIHRoaXMuc3BvdGxpZ2h0Q2hhcmdlID0gMDtcbiAgICB0aGlzLnNwb3RsaWdodEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5zcG90bGlnaHRUaW1lUmVtYWluaW5nID0gU1BPVExJR0hUX0RVUkFUSU9OO1xuICAgIHRoaXMucmFkYXJPcGVuID0gdHJ1ZTtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5U3BvdGxpZ2h0KCk7XG4gICAgdGhpcy5kcmF3VHJheVZpc3VhbCh0cnVlKTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKHRoaXMudHJheVgsIHRoaXMudHJheVksIDB4ZmJiZjI0LCAxOCk7XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGFzc2lmeShjaG9zZW5UeXBlOiBJcm9ueVR5cGUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5jdXJyZW50U2NlbmUgfHwgdGhpcy50cmFuc2l0aW9uVGltZXIgPiAwKSByZXR1cm47XG5cbiAgICBjb25zdCBzY2VuZSA9IHRoaXMuY3VycmVudFNjZW5lO1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IGNob3NlblR5cGUgPT09IHNjZW5lLmlyb255VHlwZTtcbiAgICB0aGlzLnN0YXRzW3NjZW5lLmlyb255VHlwZV0udG90YWwgKz0gMTtcblxuICAgIGlmIChpc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuc3RhdHNbc2NlbmUuaXJvbnlUeXBlXS5jb3JyZWN0ICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgaWYgKHRoaXMuc3RyZWFrID4gdGhpcy5tYXhTdHJlYWspIHRoaXMubWF4U3RyZWFrID0gdGhpcy5zdHJlYWs7XG5cbiAgICAgIGNvbnN0IHRpbWVCb251cyA9IE1hdGgucm91bmQoKHRoaXMudGltZVJlbWFpbmluZyAvIHRoaXMudGltZUxpbWl0KSAqIDYwKTtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4oMTUwLCAodGhpcy5zdHJlYWsgLSAxKSAqIDI1KTtcbiAgICAgIGNvbnN0IHBvaW50cyA9IDEwMCArIHRpbWVCb251cyArIHN0cmVha0JvbnVzO1xuICAgICAgdGhpcy5zY29yZSArPSBwb2ludHM7XG5cbiAgICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgICB0aGlzLm9uQmVzdFNjb3JlQ2hhbmdlZD8uKHRoaXMuYmVzdFNjb3JlKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5zcG90bGlnaHRDaGFyZ2UgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3BvdGxpZ2h0Q2hhcmdlICsgMjYpO1xuICAgICAgdGhpcy5zb3VuZEN0cmwucGxheUNvcnJlY3QodGhpcy5zdHJlYWspO1xuXG4gICAgICAvLyBSb3V0ZSB0cmF5IGNsZWFubHkgaW50byBtYXRjaGluZyBjaHV0ZVxuICAgICAgY29uc3QgbGFuZSA9IHRoaXMuZ2F0ZUxhbmVzLmZpbmQoKGwpID0+IGwudHlwZSA9PT0gY2hvc2VuVHlwZSk7XG4gICAgICBpZiAobGFuZSkge1xuICAgICAgICBsYW5lLmZsYXNoQWxwaGEgPSAxLjA7XG4gICAgICAgIHRoaXMudHJheVJvdXRpbmcgPSB0cnVlO1xuICAgICAgICB0aGlzLnRyYXlSb3V0ZVRhcmdldFggPSB0aGlzLmdhdGVYO1xuICAgICAgICB0aGlzLnRyYXlSb3V0ZVRhcmdldFkgPSBsYW5lLnk7XG4gICAgICAgIHRoaXMuc3Bhd25TcGFya3ModGhpcy5nYXRlWCAtIDMwLCBsYW5lLnksIGxhbmUuY29sb3IsIDIwKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5sYXN0RmVlZGJhY2sgPSB7XG4gICAgICAgIGNvcnJlY3Q6IHRydWUsXG4gICAgICAgIGV4cGVjdGVkVHlwZTogc2NlbmUuaXJvbnlUeXBlLFxuICAgICAgICBjaG9zZW5UeXBlLFxuICAgICAgICBwb2ludHNEZWx0YTogcG9pbnRzLFxuICAgICAgICBlZmZlY3Q6IHNjZW5lLmVmZmVjdCxcbiAgICAgICAgaGVhZGxpbmU6IGAke1RZUEVfTUVUQVtzY2VuZS5pcm9ueVR5cGVdLmxhYmVsfSBJUk9OWSEgKyR7cG9pbnRzfWAsXG4gICAgICB9O1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMi42O1xuICAgICAgdGhpcy50cmFuc2l0aW9uVGltZXIgPSBUUkFOU0lUSU9OX0RFTEFZO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRyaWdnZXJIZWNrbGUoY2hvc2VuVHlwZSwgc2NlbmUpO1xuICAgIH1cblxuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJIZWNrbGUoY2hvc2VuVHlwZTogSXJvbnlUeXBlIHwgJ3RpbWVvdXQnLCBzY2VuZTogU2NlbmVQcm9tcHQpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICB0aGlzLmN1cnRhaW5TbGFtRmxhc2ggPSAxLjA7XG4gICAgdGhpcy5hdWRpZW5jZUJvdW5jZSA9IDEuMDtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5V3JvbmcoKTtcblxuICAgIC8vIExhdW5jaCBwbGF5ZnVsIHdhZGRlZCBwbGF5YmlsbHMgZnJvbSB0aGUgYXVkaWVuY2Ugb250byB0aGUgY29udmV5b3Igc3RhZ2VcbiAgICB0aGlzLmxhdW5jaFBsYXliaWxscyg1KTtcbiAgICB0aGlzLnNwYXduSGVja2xlQ2FsbG91dChjaG9zZW5UeXBlID09PSAndGltZW91dCcgPyAnQ1VSVEFJTiEnIDogJ0dST0FOIScpO1xuXG4gICAgaWYgKHRoaXMuY2FtZXJhcz8ubWFpbikge1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwNDUpO1xuICAgIH1cblxuICAgIGNvbnN0IHByZWZpeCA9IGNob3NlblR5cGUgPT09ICd0aW1lb3V0JyA/ICdDVVJUQUlOIERST1BQRUQhJyA6ICdIRUNLTEVEISc7XG4gICAgdGhpcy5sYXN0RmVlZGJhY2sgPSB7XG4gICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgIGV4cGVjdGVkVHlwZTogc2NlbmUuaXJvbnlUeXBlLFxuICAgICAgY2hvc2VuVHlwZSxcbiAgICAgIHBvaW50c0RlbHRhOiAwLFxuICAgICAgZWZmZWN0OiBzY2VuZS5lZmZlY3QsXG4gICAgICBoZWFkbGluZTogYCR7cHJlZml4fSBJdCB3YXMgJHtUWVBFX01FVEFbc2NlbmUuaXJvbnlUeXBlXS5sYWJlbH0gSVJPTllgLFxuICAgIH07XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMy4xO1xuICAgIHRoaXMudHJhbnNpdGlvblRpbWVyID0gVFJBTlNJVElPTl9ERUxBWSArIDAuMzU7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNob3codmljdG9yeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnZpY3RvcnkgPSB2aWN0b3J5O1xuICAgIHRoaXMuY3VycmVudFNjZW5lID0gbnVsbDtcbiAgICB0aGlzLnNwb3RsaWdodEFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMudHJheUNvbnRhaW5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q3VydGFpbigpO1xuXG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdGhpcy5vbkJlc3RTY29yZUNoYW5nZWQ/Lih0aGlzLmJlc3RTY29yZSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc291bmRDdHJsLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLmVtaXRTbmFwc2hvdCgpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IFNJTVVMQVRJT04gTE9PUCA9PT09PT09PT09PT09PT09PT09PT1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkIHx8IGR0IDw9IDApIHJldHVybjtcblxuICAgIHRoaXMucmFkYXJBbmdsZSA9ICh0aGlzLnJhZGFyQW5nbGUgKyBkdCAqIDAuODUpICUgKE1hdGguUEkgKiAyKTtcbiAgICBjb25zdCBzcGVlZEZhY3RvciA9IHRoaXMuc3BvdGxpZ2h0QWN0aXZlID8gU1BPVExJR0hUX1NMT1dfRkFDVE9SIDogMS4wO1xuXG4gICAgLy8gQ29udmV5b3Igc2Nyb2xsaW5nIGV2ZW4gb24gdGl0bGUgc2NyZWVuIGZvciBsaXZlIGFuaW1hdGVkIHdvcmxkXG4gICAgY29uc3Qgc2Nyb2xsUHhQZXJTZWMgPSB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnID8gNzggKiBzcGVlZEZhY3RvciA6IDM4O1xuICAgIHRoaXMuYmVsdFNjcm9sbCArPSBzY3JvbGxQeFBlclNlYyAqIGR0O1xuICAgIHRoaXMuY29udmV5b3JCZWx0LnRpbGVQb3NpdGlvblggPSAtdGhpcy5iZWx0U2Nyb2xsIC8gTWF0aC5tYXgoMC4wNSwgdGhpcy5jb252ZXlvckJlbHQudGlsZVNjYWxlWCk7XG5cbiAgICAvLyBVcGRhdGUgZmVlZGJhY2sgdG9hc3QgbGlmZXRpbWVcbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5mZWVkYmFja1RpbWVyIC0gZHQpO1xuICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA9PT0gMCAmJiB0aGlzLmxhc3RGZWVkYmFjaykge1xuICAgICAgICB0aGlzLmxhc3RGZWVkYmFjayA9IG51bGw7XG4gICAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGdhbWVwbGF5IHRpbWVyc1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAodGhpcy5zcG90bGlnaHRBY3RpdmUpIHtcbiAgICAgICAgdGhpcy5zcG90bGlnaHRUaW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5zcG90bGlnaHRUaW1lUmVtYWluaW5nIC0gZHQpO1xuICAgICAgICBpZiAodGhpcy5zcG90bGlnaHRUaW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnNwb3RsaWdodEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc3BvdGxpZ2h0Q2hhcmdlIDwgMTAwKSB7XG4gICAgICAgIHRoaXMuc3BvdGxpZ2h0Q2hhcmdlID0gTWF0aC5taW4oMTAwLCB0aGlzLnNwb3RsaWdodENoYXJnZSArIGR0ICogOC41KTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMudHJhbnNpdGlvblRpbWVyID4gMCkge1xuICAgICAgICB0aGlzLnRyYW5zaXRpb25UaW1lciA9IE1hdGgubWF4KDAsIHRoaXMudHJhbnNpdGlvblRpbWVyIC0gZHQpO1xuICAgICAgICBpZiAodGhpcy50cmF5Um91dGluZykge1xuICAgICAgICAgIGNvbnN0IGxlcnAgPSBNYXRoLm1pbigxLCBkdCAqIDEwKTtcbiAgICAgICAgICB0aGlzLnRyYXlYID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMudHJheVgsIHRoaXMudHJheVJvdXRlVGFyZ2V0WCwgbGVycCk7XG4gICAgICAgICAgdGhpcy50cmF5WSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnRyYXlZLCB0aGlzLnRyYXlSb3V0ZVRhcmdldFksIGxlcnApO1xuICAgICAgICAgIHRoaXMudHJheUNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLnRyYXlYLCB0aGlzLnRyYXlZKTtcbiAgICAgICAgICBpZiAoTWF0aC5hYnModGhpcy50cmF5WCAtIHRoaXMudHJheVJvdXRlVGFyZ2V0WCkgPCAxOCkge1xuICAgICAgICAgICAgdGhpcy50cmF5Q29udGFpbmVyLnNldEFscGhhKE1hdGgubWF4KDAsIHRoaXMudHJheUNvbnRhaW5lci5hbHBoYSAtIGR0ICogNCkpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAodGhpcy50cmFuc2l0aW9uVGltZXIgPD0gMCkge1xuICAgICAgICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgICAgICAgIHRoaXMuZmluaXNoU2hvdyhmYWxzZSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMubG9hZFNjZW5lQXRJbmRleCh0aGlzLnNjZW5lSW5kZXggKyAxKTtcbiAgICAgICAgICAgIHRoaXMuZW1pdFNuYXBzaG90KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuY3VycmVudFNjZW5lKSB7XG4gICAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0ICogc3BlZWRGYWN0b3IpO1xuICAgICAgICBjb25zdCBwcm9ncmVzcyA9IDEgLSB0aGlzLnRpbWVSZW1haW5pbmcgLyB0aGlzLnRpbWVMaW1pdDtcbiAgICAgICAgY29uc3Qgc3RhcnRYID0gdGhpcy5iZWx0TGVmdCArIDU0O1xuICAgICAgICBjb25zdCBlbmRYID0gdGhpcy5iZWx0UmlnaHQgLSA0NDtcbiAgICAgICAgdGhpcy50cmF5WCA9IFBoYXNlci5NYXRoLkxpbmVhcihzdGFydFgsIGVuZFgsIE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHByb2dyZXNzKSkpO1xuICAgICAgICB0aGlzLnRyYXlZID0gdGhpcy5iZWx0WSArIE1hdGguc2luKHRoaXMuYmVsdFNjcm9sbCAqIDAuMDgpICogMS41O1xuICAgICAgICB0aGlzLnRyYXlDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy50cmF5WCwgdGhpcy50cmF5WSk7XG5cbiAgICAgICAgLy8gVXJnZW50IGNsb2NrIHRpY2sgdW5kZXIgNSBzZWNvbmRzXG4gICAgICAgIGNvbnN0IHdob2xlU2VjID0gTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZyk7XG4gICAgICAgIGlmICh3aG9sZVNlYyAhPT0gdGhpcy5sYXN0V2hvbGVUaWNrICYmIHdob2xlU2VjIDw9IDUgJiYgd2hvbGVTZWMgPiAwKSB7XG4gICAgICAgICAgdGhpcy5sYXN0V2hvbGVUaWNrID0gd2hvbGVTZWM7XG4gICAgICAgICAgdGhpcy5zb3VuZEN0cmwucGxheVRpY2sod2hvbGVTZWMgPD0gMyk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnN0YXRzW3RoaXMuY3VycmVudFNjZW5lLmlyb255VHlwZV0udG90YWwgKz0gMTtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJIZWNrbGUoJ3RpbWVvdXQnLCB0aGlzLmN1cnJlbnRTY2VuZSk7XG4gICAgICAgICAgdGhpcy5lbWl0U25hcHNob3QoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERlY2F5IHZpc3VhbCBwdWxzZXNcbiAgICB0aGlzLmN1cnRhaW5TbGFtRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmN1cnRhaW5TbGFtRmxhc2ggLSBkdCAqIDIuNCk7XG4gICAgdGhpcy5hdWRpZW5jZUJvdW5jZSA9IE1hdGgubWF4KDAsIHRoaXMuYXVkaWVuY2VCb3VuY2UgLSBkdCAqIDIuMik7XG4gICAgZm9yIChjb25zdCBsYW5lIG9mIHRoaXMuZ2F0ZUxhbmVzKSB7XG4gICAgICBpZiAobGFuZS5mbGFzaEFscGhhID4gMCkge1xuICAgICAgICBsYW5lLmZsYXNoQWxwaGEgPSBNYXRoLm1heCgwLCBsYW5lLmZsYXNoQWxwaGEgLSBkdCAqIDIuMik7XG4gICAgICAgIGxhbmUuZ2xvdy5zZXRGaWxsU3R5bGUobGFuZS5jb2xvciwgMC4xNCArIGxhbmUuZmxhc2hBbHBoYSAqIDAuNDUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlUGxheWJpbGxzKGR0KTtcbiAgICB0aGlzLnVwZGF0ZVNwYXJrcyhkdCk7XG4gICAgdGhpcy51cGRhdGVIZWNrbGVUZXh0cyhkdCk7XG5cbiAgICAvLyBSZWRyYXcgZHluYW1pYyBibHVlcHJpbnQgb3ZlcmxheXNcbiAgICB0aGlzLmRyYXdSYWRhclN3ZWVwKCk7XG4gICAgdGhpcy5kcmF3RmFsbGluZ0N1cnRhaW4oKTtcbiAgICB0aGlzLmRyYXdTcG90bGlnaHRzKCk7XG4gICAgdGhpcy5kcmF3QXVkaWVuY2UoKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBEWU5BTUlDIEdSQVBISUNTID09PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgZHJhd1JhZGFyU3dlZXAoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucmFkYXJHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBjeCA9IHRoaXMuYmVsdExlZnQgKyAodGhpcy5iZWx0UmlnaHQgLSB0aGlzLmJlbHRMZWZ0KSAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuYmVsdFk7XG4gICAgY29uc3QgbWF4UiA9IE1hdGgubWluKHRoaXMudmlld1cgKiAwLjM2LCB0aGlzLnZpZXdIICogMC40Mik7XG5cbiAgICAvLyBTdWJ0bGUgY29uY2VudHJpYyBibHVlcHJpbnQgcmFkYXIgcmluZ3NcbiAgICBnLmxpbmVTdHlsZSgxLCAweDM4YmRmOCwgMC4xNik7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBtYXhSICogMC40NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBtYXhSICogMC43OCk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3gsIGN5LCBtYXhSKTtcblxuICAgIC8vIENyb3NzaGFpcnNcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKGN4IC0gbWF4UiwgY3kpO1xuICAgIGcubGluZVRvKGN4ICsgbWF4UiwgY3kpO1xuICAgIGcubW92ZVRvKGN4LCBjeSAtIG1heFIgKiAwLjY1KTtcbiAgICBnLmxpbmVUbyhjeCwgY3kgKyBtYXhSICogMC42NSk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBTd2VlcGluZyByYWRhciB3ZWRnZVxuICAgIGNvbnN0IHN3ZWVwQ29sb3IgPSB0aGlzLnNwb3RsaWdodEFjdGl2ZSA/IDB4ZmJiZjI0IDogMHgzOGJkZjg7XG4gICAgZy5maWxsU3R5bGUoc3dlZXBDb2xvciwgMC4wOCk7XG4gICAgZy5zbGljZShjeCwgY3ksIG1heFIsIHRoaXMucmFkYXJBbmdsZSAtIDAuMzIsIHRoaXMucmFkYXJBbmdsZSwgZmFsc2UpO1xuICAgIGcuZmlsbFBhdGgoKTtcblxuICAgIGcubGluZVN0eWxlKDIsIHN3ZWVwQ29sb3IsIDAuNDUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8oY3gsIGN5KTtcbiAgICBnLmxpbmVUbyhjeCArIE1hdGguY29zKHRoaXMucmFkYXJBbmdsZSkgKiBtYXhSLCBjeSArIE1hdGguc2luKHRoaXMucmFkYXJBbmdsZSkgKiBtYXhSKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ZhbGxpbmdDdXJ0YWluKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmN1cnRhaW5HcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB4ID0gdGhpcy5iZWx0UmlnaHQgLSA0O1xuICAgIGNvbnN0IHRvcCA9IHRoaXMuYmVsdFkgLSB0aGlzLmJlbHRIIC8gMiAtIDY7XG4gICAgY29uc3QgdG90YWxIID0gdGhpcy5iZWx0SCArIDEyO1xuXG4gICAgLy8gUHJvZ3Jlc3Mgb2YgY3VydGFpbiBkcm9wIGJhc2VkIG9uIHJlbWFpbmluZyB0aW1lXG4gICAgbGV0IGRyb3BSYXRpbyA9IDAuMTI7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5jdXJyZW50U2NlbmUpIHtcbiAgICAgIGRyb3BSYXRpbyA9IE1hdGgubWluKDEsIE1hdGgubWF4KDAuMDgsIDEgLSB0aGlzLnRpbWVSZW1haW5pbmcgLyB0aGlzLnRpbWVMaW1pdCkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5jdXJ0YWluU2xhbUZsYXNoID4gMC4yKSB7XG4gICAgICBkcm9wUmF0aW8gPSAxLjA7XG4gICAgfVxuXG4gICAgY29uc3QgY3VydGFpbkggPSB0b3RhbEggKiBkcm9wUmF0aW87XG5cbiAgICAvLyBDcmltc29uIHZlbHZldCBjdXJ0YWluIGdhdGUgYmFyIGRlc2NlbmRpbmcgZnJvbSB0b3Agb2YgY29udmV5b3IgZXhpdFxuICAgIGcuZmlsbFN0eWxlKDB4OTkxYjFiLCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh4IC0gMTAsIHRvcCwgMjAsIGN1cnRhaW5ILCA0KTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweGZiYmYyNCwgMC45KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHggLSAxMCwgdG9wLCAyMCwgY3VydGFpbkgsIDQpO1xuXG4gICAgLy8gR29sZCB0YXNzZWwgZnJpbmdlIGFsb25nIGJvdHRvbSBlZGdlIG9mIGZhbGxpbmcgY3VydGFpblxuICAgIGcuZmlsbFN0eWxlKDB4ZmJiZjI0LCAwLjk1KTtcbiAgICBnLmZpbGxSZWN0KHggLSAxMSwgdG9wICsgY3VydGFpbkggLSA1LCAyMiwgNSk7XG5cbiAgICAvLyBGbGFzaCByZWQgaGF6YXJkIGJlYW0gd2hlbiBzbGFtbWVkXG4gICAgaWYgKHRoaXMuY3VydGFpblNsYW1GbGFzaCA+IDApIHtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZWY0NDQ0LCB0aGlzLmN1cnRhaW5TbGFtRmxhc2ggKiAwLjM1KTtcbiAgICAgIGcuZmlsbFJlY3QodGhpcy5iZWx0TGVmdCwgdGhpcy5iZWx0WSAtIHRoaXMuYmVsdEggLyAyLCB0aGlzLmJlbHRSaWdodCAtIHRoaXMuYmVsdExlZnQsIHRoaXMuYmVsdEgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Nwb3RsaWdodHMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuc3BvdGxpZ2h0R3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmICghdGhpcy5zcG90bGlnaHRBY3RpdmUgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3QgdHggPSB0aGlzLnRyYXlYO1xuICAgIGNvbnN0IHR5ID0gdGhpcy50cmF5WTtcbiAgICBjb25zdCBwdWxzZSA9IDAuMTcgKyBNYXRoLnNpbih0aGlzLnJhZGFyQW5nbGUgKiA1KSAqIDAuMDQ7XG5cbiAgICAvLyBMZWZ0ICYgcmlnaHQgZ29sZGVuIHZvbHVtZXRyaWMgc3BvdGxpZ2h0IGJlYW1zIGZyb20gdG9wIHN0YWdlIGNvcm5lcnNcbiAgICBnLmZpbGxTdHlsZSgweGZiYmYyNCwgcHVsc2UpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8odGhpcy52aWV3VyAqIDAuMTQsIDApO1xuICAgIGcubGluZVRvKHR4IC0gNjgsIHR5ICsgNDApO1xuICAgIGcubGluZVRvKHR4ICsgNjgsIHR5ICsgNDApO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuXG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh0aGlzLnZpZXdXICogMC44NiwgMCk7XG4gICAgZy5saW5lVG8odHggLSA2OCwgdHkgKyA0MCk7XG4gICAgZy5saW5lVG8odHggKyA2OCwgdHkgKyA0MCk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICAvLyBJbGx1bWluYXRlZCBzcG90bGlnaHQgcG9vbCBvbiB0aGUgY29udmV5b3IgdHJheVxuICAgIGcuZmlsbFN0eWxlKDB4ZmVmMDhhLCAwLjE4KTtcbiAgICBnLmZpbGxDaXJjbGUodHgsIHR5LCA3NCk7XG4gICAgZy5saW5lU3R5bGUoMi41LCAweGZiYmYyNCwgMC43NSk7XG4gICAgZy5zdHJva2VDaXJjbGUodHgsIHR5LCA3NCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdBdWRpZW5jZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5hdWRpZW5jZUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGJhc2VZID0gdGhpcy52aWV3SCAtIDQ7XG4gICAgY29uc3QgYm91bmNlID0gTWF0aC5zaW4odGhpcy5hdWRpZW5jZUJvdW5jZSAqIE1hdGguUEkgKiAzKSAqIDkgKiB0aGlzLmF1ZGllbmNlQm91bmNlO1xuICAgIGNvbnN0IGhlYWRDb3VudCA9IE1hdGgubWF4KDgsIE1hdGguZmxvb3IodGhpcy52aWV3VyAvIDkyKSk7XG4gICAgY29uc3Qgc3RlcCA9IHRoaXMudmlld1cgLyBoZWFkQ291bnQ7XG5cbiAgICBnLmZpbGxTdHlsZSgweDA2MGIxNiwgMC43Mik7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBoZWFkQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgaHggPSBzdGVwICogKGkgKyAwLjUpO1xuICAgICAgY29uc3QgaHkgPSBiYXNlWSAtIDEyIC0gTWF0aC5hYnMoYm91bmNlKSAqIChpICUgMiA9PT0gMCA/IDEgOiAwLjY1KTtcbiAgICAgIGcuZmlsbENpcmNsZShoeCwgaHkgLSAxNCwgMTMpO1xuICAgICAgZy5maWxsRWxsaXBzZShoeCwgaHkgKyA2LCA0MCwgMjQpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBQTEFZQklMTCBIRUNLTElORyAmIFBBUlRJQ0xFUyA9PT09PT09PT09PT09PT09PT09PT1cblxuICBwcml2YXRlIGxhdW5jaFBsYXliaWxscyhjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBzdGFydFggPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKE1hdGgucm91bmQodGhpcy52aWV3VyAqIDAuMTUpLCBNYXRoLnJvdW5kKHRoaXMudmlld1cgKiAwLjgyKSk7XG4gICAgICBjb25zdCBzdGFydFkgPSB0aGlzLnZpZXdIIC0gMTI7XG4gICAgICBjb25zdCB0YXJnZXRYID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgIHRoaXMudHJheVggKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0xNTAsIDE1MCksXG4gICAgICAgIHRoaXMuYmVsdExlZnQgKyAzMCxcbiAgICAgICAgdGhpcy5iZWx0UmlnaHQgLSAzMCxcbiAgICAgICk7XG4gICAgICBjb25zdCB0YXJnZXRZID0gdGhpcy5iZWx0WSArIFBoYXNlci5NYXRoLkJldHdlZW4oLU1hdGgucm91bmQodGhpcy5iZWx0SCAqIDAuMzQpLCBNYXRoLnJvdW5kKHRoaXMuYmVsdEggKiAwLjM0KSk7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShzdGFydFgsIHN0YXJ0WSwgJ3BsYXliaWxsX3dhZCcpXG4gICAgICAgIC5zZXREaXNwbGF5U2l6ZSgzNCwgMzQpXG4gICAgICAgIC5zZXREZXB0aCgxNilcbiAgICAgICAgLnNldFJvdGF0aW9uKE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMik7XG5cbiAgICAgIGNvbnN0IGZsaWdodFRpbWUgPSAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjI7XG4gICAgICB0aGlzLnBsYXliaWxscy5wdXNoKHtcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICB2eDogKHRhcmdldFggLSBzdGFydFgpIC8gZmxpZ2h0VGltZSxcbiAgICAgICAgdnk6ICh0YXJnZXRZIC0gc3RhcnRZIC0gMC41ICogOTgwICogZmxpZ2h0VGltZSAqIGZsaWdodFRpbWUpIC8gZmxpZ2h0VGltZSxcbiAgICAgICAgcm90U3BlZWQ6IChNYXRoLnJhbmRvbSgpID4gMC41ID8gMSA6IC0xKSAqICg2ICsgTWF0aC5yYW5kb20oKSAqIDYpLFxuICAgICAgICB0YXJnZXRZLFxuICAgICAgICBib3VuY2VkOiBmYWxzZSxcbiAgICAgICAgbGlmZTogMi4yICsgTWF0aC5yYW5kb20oKSAqIDAuNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGxheWJpbGxzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wbGF5YmlsbHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBsYXliaWxsc1tpXTtcbiAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkge1xuICAgICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGxheWJpbGxzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIGlmICghcC5ib3VuY2VkKSB7XG4gICAgICAgIHAudnkgKz0gOTgwICogZHQ7XG4gICAgICAgIHAuc3ByaXRlLnggKz0gcC52eCAqIGR0O1xuICAgICAgICBwLnNwcml0ZS55ICs9IHAudnkgKiBkdDtcbiAgICAgICAgcC5zcHJpdGUucm90YXRpb24gKz0gcC5yb3RTcGVlZCAqIGR0O1xuICAgICAgICBpZiAocC52eSA+IDAgJiYgcC5zcHJpdGUueSA+PSBwLnRhcmdldFkpIHtcbiAgICAgICAgICBwLnNwcml0ZS55ID0gcC50YXJnZXRZO1xuICAgICAgICAgIHAuYm91bmNlZCA9IHRydWU7XG4gICAgICAgICAgcC52eCAqPSAwLjI1O1xuICAgICAgICAgIHAudnkgPSAtMTIwO1xuICAgICAgICAgIHAucm90U3BlZWQgKj0gMC40O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBHZW50bGUgc2V0dGxlIGFuZCByaWRlIGFsb25nIGNvbnZleW9yXG4gICAgICAgIHAuc3ByaXRlLnggKz0gKDM4ICsgcC52eCkgKiBkdDtcbiAgICAgICAgcC52eCAqPSAwLjkyO1xuICAgICAgICBpZiAocC5zcHJpdGUueSA8IHAudGFyZ2V0WSkge1xuICAgICAgICAgIHAudnkgKz0gNjUwICogZHQ7XG4gICAgICAgICAgcC5zcHJpdGUueSA9IE1hdGgubWluKHAudGFyZ2V0WSwgcC5zcHJpdGUueSArIHAudnkgKiBkdCk7XG4gICAgICAgIH1cbiAgICAgICAgcC5zcHJpdGUucm90YXRpb24gKz0gcC5yb3RTcGVlZCAqIGR0ICogMC4zO1xuICAgICAgICBpZiAocC5saWZlIDwgMC41KSB7XG4gICAgICAgICAgcC5zcHJpdGUuc2V0QWxwaGEocC5saWZlIC8gMC41KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJQbGF5YmlsbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGxheWJpbGxzKSB7XG4gICAgICBwLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMucGxheWJpbGxzID0gW107XG4gIH1cblxuICBwcml2YXRlIHNwYXduSGVja2xlQ2FsbG91dChsYWJlbDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh0aGlzLnRyYXlYLCB0aGlzLmJlbHRZIC0gNDYsIGxhYmVsLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZjYTVhNScsXG4gICAgICAgIHN0cm9rZTogJyM0NTBhMGEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTkpO1xuICAgIHRoaXMuaGVja2xlVGV4dHMucHVzaCh7IHRleHQ6IHQsIHZ5OiAtNDIsIGxpZmU6IDEuMCB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSGVja2xlVGV4dHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmhlY2tsZVRleHRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBoID0gdGhpcy5oZWNrbGVUZXh0c1tpXTtcbiAgICAgIGgubGlmZSAtPSBkdDtcbiAgICAgIGgudGV4dC55ICs9IGgudnkgKiBkdDtcbiAgICAgIGgudGV4dC5zZXRBbHBoYShNYXRoLm1heCgwLCBoLmxpZmUpKTtcbiAgICAgIGlmIChoLmxpZmUgPD0gMCkge1xuICAgICAgICBoLnRleHQuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLmhlY2tsZVRleHRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNzA7XG4gICAgICBjb25zdCBtYXhMaWZlID0gMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjM7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGlmZTogbWF4TGlmZSxcbiAgICAgICAgbWF4TGlmZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU3BhcmtzKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zcGFya0dyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSAtPSBkdDtcbiAgICAgIGlmIChzLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICBzLnZ4ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgICBjb25zdCBhbHBoYSA9IHMubGlmZSAvIHMubWF4TGlmZTtcbiAgICAgIGcuZmlsbFN0eWxlKHMuY29sb3IsIGFscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShzLngsIHMueSwgMy41ICogYWxwaGEgKyAxKTtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT0gU05BUFNIT1QgPT09PT09PT09PT09PT09PT09PT09XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBtYXhTdHJlYWs6IHRoaXMubWF4U3RyZWFrLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBtYXhMaXZlczogTUFYX0xJVkVTLFxuICAgICAgc2NlbmVJbmRleDogdGhpcy5zY2VuZUluZGV4LFxuICAgICAgdG90YWxTY2VuZXM6IFRPVEFMX1NDRU5FUyxcbiAgICAgIHRpbWVSZW1haW5pbmc6IE51bWJlcih0aGlzLnRpbWVSZW1haW5pbmcudG9GaXhlZCgyKSksXG4gICAgICB0aW1lTGltaXQ6IE51bWJlcih0aGlzLnRpbWVMaW1pdC50b0ZpeGVkKDIpKSxcbiAgICAgIHJhZGFyT3BlbjogdGhpcy5yYWRhck9wZW4sXG4gICAgICBzcG90bGlnaHRBY3RpdmU6IHRoaXMuc3BvdGxpZ2h0QWN0aXZlLFxuICAgICAgc3BvdGxpZ2h0VGltZVJlbWFpbmluZzogTnVtYmVyKHRoaXMuc3BvdGxpZ2h0VGltZVJlbWFpbmluZy50b0ZpeGVkKDIpKSxcbiAgICAgIHNwb3RsaWdodENoYXJnZTogTWF0aC5yb3VuZCh0aGlzLnNwb3RsaWdodENoYXJnZSksXG4gICAgICBjdXJyZW50U2NlbmU6IHRoaXMuY3VycmVudFNjZW5lLFxuICAgICAgbGFzdEZlZWRiYWNrOiB0aGlzLmxhc3RGZWVkYmFjayxcbiAgICAgIHZpY3Rvcnk6IHRoaXMudmljdG9yeSxcbiAgICAgIHN0YXRzOiB7XG4gICAgICAgIHZlcmJhbDogeyAuLi50aGlzLnN0YXRzLnZlcmJhbCB9LFxuICAgICAgICBzaXR1YXRpb25hbDogeyAuLi50aGlzLnN0YXRzLnNpdHVhdGlvbmFsIH0sXG4gICAgICAgIGRyYW1hdGljOiB7IC4uLnRoaXMuc3RhdHMuZHJhbWF0aWMgfSxcbiAgICAgIH0sXG4gICAgICBtdXRlZDogdGhpcy5zb3VuZEN0cmwgPyB0aGlzLnNvdW5kQ3RybC5pc011dGVkKCkgOiBmYWxzZSxcbiAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLnRyYXlYKSwgeTogTWF0aC5yb3VuZCh0aGlzLnRyYXlZKSB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTbmFwc2hvdCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZUNoYW5nZScsIHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgdHlwZSB7IFNjZW5lUHJvbXB0IH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0NFTkVfQkFOSzogU2NlbmVQcm9tcHRbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IFZFUkJBTCBJUk9OWSAoNikgPT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3YtMDEnLFxuICAgIHRpdGxlOiAnREVMVUdFIEFUIFRIRSBQSUNOSUMnLFxuICAgIGlyb255VHlwZTogJ3ZlcmJhbCcsXG4gICAgcHJvcEZyYW1lOiAwLFxuICAgIHNjZW5lVGV4dDpcbiAgICAgICdSYWluIGR1bXBzIHNpZGV3YXlzIHRocm91Z2ggdGhlIHRvcm4gY2Fub3B5IGFzIGhhaWwgcmF0dGxlcyB0aGUgcGljbmljIGJhc2tldC4gTWF5YSB3cmluZ3Mgb3V0IGhlciBzb2FraW5nIHN3ZWF0ZXIgYW5kIGJlYW1zLCBcIldlbGwsIHRoYW5rIGdvb2RuZXNzIHdlIHBpY2tlZCBzdWNoIGEgZHJ5LCBzdW5ueSBhZnRlcm5vb24hXCInLFxuICAgIGV4cGVjdGF0aW9uOiAnTWF5YSBwcmFpc2VzIHRoZSB3ZWF0aGVyIGFzIGRyeSBhbmQgc3VubnkuJyxcbiAgICByZWFsaXR5OiAnU2hlIGlzIGRyZW5jaGVkIGluIGEgaGFpbHN0b3JtIGFuZCBtZWFucyB0aGUgZXhhY3Qgb3Bwb3NpdGUuJyxcbiAgICBlZmZlY3Q6ICdDb21lZGljIHVuZGVyc3RhdGVtZW50IGhpZ2hsaWdodHMgaG93IG1pc2VyYWJseSB0aGUgb3V0aW5nIHdlbnQgd3JvbmcuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndi0wMicsXG4gICAgdGl0bGU6ICdUSEUgQ1JVTUJMSU5HIENBU1RMRScsXG4gICAgaXJvbnlUeXBlOiAndmVyYmFsJyxcbiAgICBwcm9wRnJhbWU6IDIsXG4gICAgc2NlbmVUZXh0OlxuICAgICAgJ1N0ZXBwaW5nIGludG8gdGhlIGRyYWZ0eSBhdHRpYyBmaWxsZWQgd2l0aCBjb2J3ZWJzIGFuZCBhIGxlYWtpbmcgY2VpbGluZywgQmFyb24gVmFuY2Ugc2lnaHMsIFwiQWgsIHRydWx5IHRoZSBmaW5lc3QgZml2ZS1zdGFyIHBlbnRob3VzZSBpbiB0aGUga2luZ2RvbS5cIicsXG4gICAgZXhwZWN0YXRpb246ICdIZSBjYWxscyB0aGUgcm9vbSBhIGx1eHVyaW91cyBmaXZlLXN0YXIgcGVudGhvdXNlLicsXG4gICAgcmVhbGl0eTogJ0hlIGlzIG1vY2tpbmcgYSBkYW1wLCBkaWxhcGlkYXRlZCBhdHRpYy4nLFxuICAgIGVmZmVjdDogJ0RyeSBzYXJjYXNtIGFkZHMgc2hhcnAgaHVtb3IgYW5kIHJldmVhbHMgdGhlIEJhcm9uXHUyMDE5cyBzbm9vdHkgZGlzZ3VzdC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICd2LTAzJyxcbiAgICB0aXRsZTogJ1NJTEVOVCBSRUhFQVJTQUwnLFxuICAgIGlyb255VHlwZTogJ3ZlcmJhbCcsXG4gICAgcHJvcEZyYW1lOiAxLFxuICAgIHNjZW5lVGV4dDpcbiAgICAgICdBIHRydW1wZXQgYmxhcmVzIG9mZi1rZXkgd2hpbGUgdHdvIHN0YWdlaGFuZHMgZHJvcCBhIHN0YWNrIG9mIG1ldGFsIGZvbGRpbmcgY2hhaXJzLiBUaGUgZGlyZWN0b3IgcnVicyBoZXIgdGVtcGxlcyBhbmQgbXVybXVycywgXCJQbGVhc2UsIGtlZXAgaXQgZG93blx1MjAxNHRoaXMgbGlicmFyeS1saWtlIHNpbGVuY2UgaXMgZGVhZmVuaW5nLlwiJyxcbiAgICBleHBlY3RhdGlvbjogJ1RoZSBkaXJlY3RvciBkZXNjcmliZXMgdGhlIGhhbGwgYXMgbGlicmFyeS1xdWlldC4nLFxuICAgIHJlYWxpdHk6ICdUaGUgYmFja3N0YWdlIG5vaXNlIGlzIGNoYW90aWMgYW5kIGVhci1zcGxpdHRpbmcuJyxcbiAgICBlZmZlY3Q6ICdXcnkgZXhhZ2dlcmF0aW9uIGxhbXBvb25zIHRoZSBub2lzeSBjaGFvcyB3aXRoIGRlYWRwYW4gY29tZWR5LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3YtMDQnLFxuICAgIHRpdGxlOiAnU1BFRURZIERFTElWRVJZJyxcbiAgICBpcm9ueVR5cGU6ICd2ZXJiYWwnLFxuICAgIHByb3BGcmFtZTogMSxcbiAgICBzY2VuZVRleHQ6XG4gICAgICAnQWZ0ZXIgd2FpdGluZyBuaW5ldHkgbWludXRlcyBmb3IgYSBzaW5nbGUgYm93bCBvZiBsdWtld2FybSBzb3VwLCBFbGkgZ2xhbmNlcyBhdCBoaXMgd2F0Y2ggYW5kIHRlbGxzIHRoZSB3YWl0ZXIsIFwiQ2FyZWZ1bFx1MjAxNHNlcnZpY2UgdGhpcyBsaWdodG5pbmctZmFzdCBtaWdodCBicmVhayB0aGUgc291bmQgYmFycmllci5cIicsXG4gICAgZXhwZWN0YXRpb246ICdFbGkgY29tcGxpbWVudHMgdGhlIHNlcnZpY2UgYXMgbGlnaHRuaW5nLWZhc3QuJyxcbiAgICByZWFsaXR5OiAnVGhlIG1lYWwgdG9vayBhbiBldGVybml0eSBhbmQgYXJyaXZlZCBjb2xkLicsXG4gICAgZWZmZWN0OiAnUGxheWZ1bCBzYXJjYXNtIHZlbnRzIGZydXN0cmF0aW9uIHdoaWxlIGtlZXBpbmcgdGhlIHRvbmUgd2l0dHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndi0wNScsXG4gICAgdGl0bGU6ICdGRUFUSEVSV0VJR0hUIFRSVU5LJyxcbiAgICBpcm9ueVR5cGU6ICd2ZXJiYWwnLFxuICAgIHByb3BGcmFtZTogMyxcbiAgICBzY2VuZVRleHQ6XG4gICAgICAnR3JvYW5pbmcgdW5kZXIgYW4gaXJvbmJvdW5kIHByb3AgY2hlc3QgcGFja2VkIHdpdGggYnJhc3MgYmVsbHMsIExlbyBnYXNwcyB0byBoaXMgY28tc3RhciwgXCJObyBuZWVkIHRvIGhlbHBcdTIwMTRpdFx1MjAxOXMgcHJhY3RpY2FsbHkgYXMgbGlnaHQgYXMgYSBzb2FwIGJ1YmJsZS5cIicsXG4gICAgZXhwZWN0YXRpb246ICdMZW8gY2xhaW1zIHRoZSB0cnVuayB3ZWlnaHMgYXMgbGl0dGxlIGFzIGEgYnViYmxlLicsXG4gICAgcmVhbGl0eTogJ0l0IGlzIGNydXNoaW5nbHkgaGVhdnkgYW5kIGhlIGRlc3BlcmF0ZWx5IHdhbnRzIGhlbHAuJyxcbiAgICBlZmZlY3Q6ICdJcm9uaWMgZXhhZ2dlcmF0aW9uIGNyZWF0ZXMgY29tZWRpYyBjb250cmFzdCB3aXRoIGhpcyBzdHJhaW5lZCBlZmZvcnQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAndi0wNicsXG4gICAgdGl0bGU6ICdNQVNURVJQSUVDRSBPRiBORUFUTkVTUycsXG4gICAgaXJvbnlUeXBlOiAndmVyYmFsJyxcbiAgICBwcm9wRnJhbWU6IDAsXG4gICAgc2NlbmVUZXh0OlxuICAgICAgJ09wZW5pbmcgdGhlIGNvc3R1bWUgY2xvc2V0LCBhbiBhdmFsYW5jaGUgb2YgZmVhdGhlcmVkIGhhdHMgYW5kIHRhbmdsZWQgc2NhcnZlcyBidXJpZXMgTm9yYVx1MjAxOXMgYm9vdHMuIFwiSSBqdXN0IGFkb3JlIGhvdyBvcmdhbml6ZWQgdGhpcyB0aGVhdGVyIGlzLFwiIHNoZSBkZWFkcGFucy4nLFxuICAgIGV4cGVjdGF0aW9uOiAnTm9yYSBwcmFpc2VzIHRoZSBjbG9zZXRcdTIwMTlzIHNwb3RsZXNzIG9yZ2FuaXphdGlvbi4nLFxuICAgIHJlYWxpdHk6ICdUaGUgY2xvc2V0IGlzIGEgaGlsYXJpb3VzIGRpc2FzdGVyIHpvbmUuJyxcbiAgICBlZmZlY3Q6ICdEZWFkcGFuIHZlcmJhbCBpcm9ueSB1bmRlcnNjb3JlcyB0aGUgYmFja3N0YWdlIG1lc3MgZm9yIGxhdWdocy4nLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBTSVRVQVRJT05BTCBJUk9OWSAoNikgPT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ3MtMDEnLFxuICAgIHRpdGxlOiAnVEhFIEZJUkUgU0FGRVRZIEFXQVJEJyxcbiAgICBpcm9ueVR5cGU6ICdzaXR1YXRpb25hbCcsXG4gICAgcHJvcEZyYW1lOiAzLFxuICAgIHNjZW5lVGV4dDpcbiAgICAgICdBdCB0aGUgYW5udWFsIEZpcmUgUHJldmVudGlvbiBCYW5xdWV0LCB0aGUgY2hpZWYgcHJvdWRseSBsaWdodHMgYSB0b3dlcmluZyBjZWxlYnJhdG9yeSBzcGFya2xlciBiZXNpZGUgdGhlIHZlbHZldCBiYW5uZXJcdTIwMTRpbW1lZGlhdGVseSBzZXR0aW5nIG9mZiBldmVyeSBzcHJpbmtsZXIgaW4gdGhlIGhhbGwuJyxcbiAgICBleHBlY3RhdGlvbjogJ0EgZmlyZS1zYWZldHkgZXhwZXJ0IHNob3VsZCBwcmV2ZW50IGZpcmUgaGF6YXJkcy4nLFxuICAgIHJlYWxpdHk6ICdIaXMgb3duIGNlbGVicmF0aW9uIHRyaWdnZXJzIHRoZSBmaXJlIHNwcmlua2xlcnMuJyxcbiAgICBlZmZlY3Q6ICdUaGUgdW5leHBlY3RlZCByZXZlcnNhbCBjcmVhdGVzIHNsYXBzdGljayBzYXRpcmUgb2Ygb3ZlcmNvbmZpZGVuY2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncy0wMicsXG4gICAgdGl0bGU6ICdUSEUgVU5CUkVBS0FCTEUgV0FUQ0gnLFxuICAgIGlyb255VHlwZTogJ3NpdHVhdGlvbmFsJyxcbiAgICBwcm9wRnJhbWU6IDEsXG4gICAgc2NlbmVUZXh0OlxuICAgICAgJ01hc3RlciBjbG9ja21ha2VyIEhlbnJpIHNwZW5kcyB0ZW4geWVhcnMgaW52ZW50aW5nIGEgXCJndWFyYW50ZWVkIHB1bmN0dWFsXCIgcG9ja2V0IHdhdGNoLCBvbmx5IHRvIGFycml2ZSBmb3J0eSBtaW51dGVzIGxhdGUgdG8gaXRzIHVudmVpbGluZyBiZWNhdXNlIHRoZSB3YXRjaCBqYW1tZWQuJyxcbiAgICBleHBlY3RhdGlvbjogJ0EgbWFzdGVyIGNsb2NrbWFrZXJcdTIwMTlzIHByaWRlLWFuZC1qb3kgd2F0Y2ggc2hvdWxkIGtlZXAgcGVyZmVjdCB0aW1lLicsXG4gICAgcmVhbGl0eTogJ1RoZSB3YXRjaCBtYWxmdW5jdGlvbnMgYW5kIG1ha2VzIGhpbSBlbWJhcnJhc3NpbmdseSBsYXRlLicsXG4gICAgZWZmZWN0OiAnUG9ldGljIHJldmVyc2FsIGRlbGl2ZXJzIGEgcHVuY2h5LCBodW1ibGluZyBjb21lZGljIHR3aXN0LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MtMDMnLFxuICAgIHRpdGxlOiAnVEhFIEdSRUFUIExPQ0tTTUlUSCcsXG4gICAgaXJvbnlUeXBlOiAnc2l0dWF0aW9uYWwnLFxuICAgIHByb3BGcmFtZTogMixcbiAgICBzY2VuZVRleHQ6XG4gICAgICAnQWZ0ZXIgYm9hc3RpbmcgdGhhdCBubyB2YXVsdCBvbiBFYXJ0aCBjYW4gb3V0c21hcnQgaGVyLCByZW5vd25lZCBsb2Nrc21pdGggQ2xhcmEgc3RlcHMgb3V0c2lkZSB0byBjaGVjayB0aGUgbWFpbCBhbmQgYWNjaWRlbnRhbGx5IGxvY2tzIGhlcnNlbGYgb3V0IG9mIGhlciBvd24gd29ya3Nob3AuJyxcbiAgICBleHBlY3RhdGlvbjogJ0EgbWFzdGVyIGxvY2tzbWl0aCBzaG91bGQgbmV2ZXIgYmUgZGVmZWF0ZWQgYnkgYSBsb2NrLicsXG4gICAgcmVhbGl0eTogJ0hlciBvd24gZnJvbnQgZG9vciB0cmFwcyBoZXIgb3V0c2lkZSBpbiBzbGlwcGVycy4nLFxuICAgIGVmZmVjdDogJ1RoZSBhYnJ1cHQgZmxpcCBkZWZsYXRlcyBoZXIgcHJpZGUgZm9yIGNyaXNwIGNvbWVkaWMgaXJvbnkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncy0wNCcsXG4gICAgdGl0bGU6ICdUSEUgV0VBVEhFUk1BTlx1MjAxOVMgVU1CUkVMTEEnLFxuICAgIGlyb255VHlwZTogJ3NpdHVhdGlvbmFsJyxcbiAgICBwcm9wRnJhbWU6IDAsXG4gICAgc2NlbmVUZXh0OlxuICAgICAgJ01ldGVvcm9sb2dpc3QgSnVsaWFuIGNhbmNlbHMgdGhlIHRvd25cdTIwMTlzIG91dGRvb3IgcGxheSwgZ3VhcmFudGVlaW5nIGEgaGlzdG9yaWMgbW9uc29vblx1MjAxNHlldCB0aGUgYWZ0ZXJub29uIHR1cm5zIG91dCB0byBiZSB0aGUgY2xlYXJlc3QsIGNhbG1lc3QgYmx1ZSBza3kgb2YgdGhlIGVudGlyZSBkZWNhZGUuJyxcbiAgICBleHBlY3RhdGlvbjogJ1RoZSBleHBlcnQgd2VhdGhlciBmb3JlY2FzdGVyXHUyMDE5cyBzdG9ybSB3YXJuaW5nIHNob3VsZCBjb21lIHRydWUuJyxcbiAgICByZWFsaXR5OiAnVGhlIHNreSBzdGF5cyBjb21wbGV0ZWx5IGNsb3VkbGVzcyBhbmQgY2FsbS4nLFxuICAgIGVmZmVjdDogJ1RoZSBmbGlwcGVkIG91dGNvbWUgcGxheWZ1bGx5IG1vY2tzIGJsaW5kIGZhaXRoIGluIHByZWRpY3Rpb25zLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3MtMDUnLFxuICAgIHRpdGxlOiAnVEhFIENIQU1QSU9OXHUyMDE5UyBUUk9QSFknLFxuICAgIGlyb255VHlwZTogJ3NpdHVhdGlvbmFsJyxcbiAgICBwcm9wRnJhbWU6IDMsXG4gICAgc2NlbmVUZXh0OlxuICAgICAgJ1RvIHByb3RlY3QgaGlzIHByaXplZCBcIkdyYWNlZnVsIEJhbGFuY2VcIiBiYWxsZXQgdHJvcGh5IGZyb20gY2x1bXN5IGd1ZXN0cywgRGV2b24gYnVpbGRzIGEgdmVsdmV0IHBlZGVzdGFsXHUyMDE0dGhlbiB0cmlwcyBvdmVyIGhpcyBvd24gc2hvZWxhY2UgYW5kIGtub2NrcyBpdCBmbGF0LicsXG4gICAgZXhwZWN0YXRpb246ICdBIGJhbGFuY2UgY2hhbXBpb24gZ3VhcmRpbmcgYSB0cm9waHkgc2hvdWxkIGtlZXAgaXQgc2FmZS4nLFxuICAgIHJlYWxpdHk6ICdIaXMgb3duIGNsdW1zaW5lc3MgdG9wcGxlcyB0aGUgYXdhcmQgZm9yIGdyYWNlLicsXG4gICAgZWZmZWN0OiAnVGhlIHNoYXJwIGNvbnRyYXN0IGJldHdlZW4gdGl0bGUgYW5kIG91dGNvbWUgY3JlYXRlcyB3cnkgaHVtb3IuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncy0wNicsXG4gICAgdGl0bGU6ICdUSEUgU0VDUkVUIFNIT1JUQ1VUJyxcbiAgICBpcm9ueVR5cGU6ICdzaXR1YXRpb25hbCcsXG4gICAgcHJvcEZyYW1lOiAxLFxuICAgIHNjZW5lVGV4dDpcbiAgICAgICdEZXRlcm1pbmVkIHRvIGJlYXQgdHJhZmZpYyB0byB0aGUgdGhlYXRlciBhdWRpdGlvbiwgU2FtIGlnbm9yZXMgdGhlIG1haW4gYm91bGV2YXJkIGZvciBhIFwiY2xldmVyXCIgYmFjayBhbGxleVx1MjAxNHdoaWNoIGRlYWQtZW5kcyBiZWhpbmQgYSBwYXJhZGUgb2Ygc2xvdy1tb3ZpbmcgbWFyY2hpbmcgdHViYXMuJyxcbiAgICBleHBlY3RhdGlvbjogJ0Egc2hvcnRjdXQgc2hvdWxkIHNhdmUgdGltZSBhbmQgYXZvaWQgZGVsYXlzLicsXG4gICAgcmVhbGl0eTogJ0l0IHRyYXBzIFNhbSBiZWhpbmQgdGhlIHNsb3dlc3QgcGFyYWRlIGluIHRvd24uJyxcbiAgICBlZmZlY3Q6ICdUaGUgYmFja2ZpcmluZyBwbGFuIGJ1aWxkcyBhbXVzaW5nIGZydXN0cmF0aW9uIGFuZCBjb21pYyBwYXlvZmYuJyxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT0gRFJBTUFUSUMgSVJPTlkgKDYpID09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdkLTAxJyxcbiAgICB0aXRsZTogJ1RIRSBUUkFQRE9PUiBLRVknLFxuICAgIGlyb255VHlwZTogJ2RyYW1hdGljJyxcbiAgICBwcm9wRnJhbWU6IDIsXG4gICAgc2NlbmVUZXh0OlxuICAgICAgJ0luIEFjdCBJLCB0aGUgYXVkaWVuY2Ugd2F0Y2hlcyB0aGUgc2NoZW1pbmcgYnV0bGVyIGhpZGUgdGhlIHJveWFsIGtleSBiZW5lYXRoIHRoZSBjaGFuZGVsaWVyLiBJbiBBY3QgSUksIHRoZSB5b3VuZyBkZXRlY3RpdmUgc2VhcmNoZXMgdGhlIGdhcmRlbiwgZGVjbGFyaW5nLCBcIkl0IGNvdWxkblx1MjAxOXQgcG9zc2libHkgYmUgaW5kb29ycyFcIicsXG4gICAgZXhwZWN0YXRpb246ICdUaGUgZGV0ZWN0aXZlIGFzc3VtZXMgdGhlIGtleSBpcyBoaWRkZW4gb3V0c2lkZSBpbiB0aGUgZ2FyZGVuLicsXG4gICAgcmVhbGl0eTogJ0F1ZGllbmNlIGtub3dzIHRoZSBidXRsZXIgYWxyZWFkeSBoaWQgaXQgaW5kb29ycyB1bmRlciB0aGUgY2hhbmRlbGllci4nLFxuICAgIGVmZmVjdDogJ0tub3dpbmcgdGhlIHNlY3JldCBjcmVhdGVzIHBsYXlmdWwgdGVuc2lvbiBhcyB0aGUgZGV0ZWN0aXZlIGxvb2tzIGluIHRoZSB3cm9uZyBzcG90LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2QtMDInLFxuICAgIHRpdGxlOiAnVEhFIFNXQVBQRUQgU0NSSVBUJyxcbiAgICBpcm9ueVR5cGU6ICdkcmFtYXRpYycsXG4gICAgcHJvcEZyYW1lOiAxLFxuICAgIHNjZW5lVGV4dDpcbiAgICAgICdWaWV3ZXJzIHNlZSB0aGUgcHJhbmtzdGVyIHJlcGxhY2UgdGhlIHRyYWdpYyBtb25vbG9ndWUgd2l0aCBhIHBhbmNha2UgcmVjaXBlLiBTdHJpZGluZyBvbnRvIGNlbnRlciBzdGFnZSwgdGhlIHBvbXBvdXMgbGVhZCBhY3RvciBhbm5vdW5jZXMsIFwiUHJlcGFyZSB0byB3ZWVwIGF0IG15IG1vc3Qgc29sZW1uIGxpbmVzIVwiJyxcbiAgICBleHBlY3RhdGlvbjogJ1RoZSBhY3RvciBiZWxpZXZlcyBoZSBpcyBhYm91dCB0byByZWFkIGEgdGVhci1qZXJraW5nIHNwZWVjaC4nLFxuICAgIHJlYWxpdHk6ICdBdWRpZW5jZSBrbm93cyBoZSBpcyBob2xkaW5nIGEgcmVjaXBlIGZvciBidXR0ZXJtaWxrIHBhbmNha2VzLicsXG4gICAgZWZmZWN0OiAnQW50aWNpcGF0aW5nIGhpcyBzaG9jayBnZW5lcmF0ZXMgZGVsaWNpb3VzIGNvbWVkaWMgc3VzcGVuc2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZC0wMycsXG4gICAgdGl0bGU6ICdUSEUgUEFJTlRFRCBCRU5DSCcsXG4gICAgaXJvbnlUeXBlOiAnZHJhbWF0aWMnLFxuICAgIHByb3BGcmFtZTogMCxcbiAgICBzY2VuZVRleHQ6XG4gICAgICAnVGhlIGF1ZGllbmNlIHNlZXMgYSBwYWludGVyIGhhbmcgYSBcIldFVCBCTFVFIFBBSU5UXCIgc2lnbiB0aGF0IGltbWVkaWF0ZWx5IGJsb3dzIGF3YXkgaW4gdGhlIHdpbmQuIE1vbWVudHMgbGF0ZXIsIHRoZSBEdWNoZXNzIGluIGhlciBzbm93LXdoaXRlIGdvd24gc2lnaHMsIFwiV2hhdCBhIHNwb3RsZXNzIGJlbmNoIHRvIHJlc3Qgb24hXCInLFxuICAgIGV4cGVjdGF0aW9uOiAnVGhlIER1Y2hlc3MgdGhpbmtzIHRoZSBwYXJrIGJlbmNoIGlzIGNsZWFuIGFuZCBkcnkuJyxcbiAgICByZWFsaXR5OiAnQXVkaWVuY2Uga25vd3MgdGhlIGJlbmNoIGlzIGNvYXRlZCBpbiB3ZXQgYmx1ZSBwYWludC4nLFxuICAgIGVmZmVjdDogJ0ZvcmVrbm93bGVkZ2UgY3JlYXRlcyBjbGFzc2ljIGNvbWljIGRyZWFkIHJpZ2h0IGJlZm9yZSBzaGUgc2l0cy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkLTA0JyxcbiAgICB0aXRsZTogJ1RIRSBSSVZBTCBJTiBESVNHVUlTRScsXG4gICAgaXJvbnlUeXBlOiAnZHJhbWF0aWMnLFxuICAgIHByb3BGcmFtZTogMixcbiAgICBzY2VuZVRleHQ6XG4gICAgICAnRWFybGllciwgdGhlIGF1ZGllbmNlIHdhdGNoZWQgQ291bnRlc3MgTWlyYSBwdXQgb24gYSBzdGFnZWhhbmRcdTIwMTlzIGNhcCBhbmQgZmFrZSBtdXN0YWNoZS4gTm93IHRoZSBndWxsaWJsZSBwbGF5d3JpZ2h0IGhhbmRzIGhlciBoaXMgc2VjcmV0IGZpbmFsZSwgd2hpc3BlcmluZywgXCJHdWFyZCB0aGlzIGZyb20gTWlyYSBhdCBhbGwgY29zdHMhXCInLFxuICAgIGV4cGVjdGF0aW9uOiAnVGhlIHBsYXl3cmlnaHQgdGhpbmtzIGhlIGlzIHRydXN0aW5nIGEgbG95YWwgc3RhZ2VoYW5kLicsXG4gICAgcmVhbGl0eTogJ0F1ZGllbmNlIGtub3dzIHRoZSBcInN0YWdlaGFuZFwiIGlzIENvdW50ZXNzIE1pcmEgaGVyc2VsZi4nLFxuICAgIGVmZmVjdDogJ1RoaXMgc2VjcmV0IGtub3dsZWRnZSBzcGlrZXMgZHJhbWF0aWMgc3VzcGVuc2UgYW5kIGludHJpZ3VlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2QtMDUnLFxuICAgIHRpdGxlOiAnVEhFIFNVUlBSSVNFIFBBUlRZJyxcbiAgICBpcm9ueVR5cGU6ICdkcmFtYXRpYycsXG4gICAgcHJvcEZyYW1lOiAzLFxuICAgIHNjZW5lVGV4dDpcbiAgICAgICdUaGUgYXVkaWVuY2Ugd2F0Y2hlcyB0d2VudHkgZnJpZW5kcyBkdWNrIGJlaGluZCB0aGUgdmVsdmV0IGN1cnRhaW5zIGhvbGRpbmcgY29uZmV0dGkgY2Fubm9ucy4gVW5sb2NraW5nIHRoZSBkYXJrIHRoZWF0ZXIsIFRoZW8gbXV0dGVycyBzYWRseSwgXCJHdWVzcyBub2JvZHkgcmVtZW1iZXJlZCBteSBvcGVuaW5nIG5pZ2h0LlwiJyxcbiAgICBleHBlY3RhdGlvbjogJ1RoZW8gYmVsaWV2ZXMgaGlzIGZyaWVuZHMgY29tcGxldGVseSBmb3Jnb3QgaGlzIGJpZyBuaWdodC4nLFxuICAgIHJlYWxpdHk6ICdBdWRpZW5jZSBrbm93cyB0d2VudHkgZnJpZW5kcyBhcmUgaGlkaW5nIHJlYWR5IHRvIGNlbGVicmF0ZS4nLFxuICAgIGVmZmVjdDogJ1NoYXJlZCBhdWRpZW5jZSBrbm93bGVkZ2UgdHVybnMgaGlzIGxvbmVsaW5lc3MgaW50byB3YXJtIGFudGljaXBhdGlvbi4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdkLTA2JyxcbiAgICB0aXRsZTogJ1RIRSBTSUxFTkNFRCBCRUxMJyxcbiAgICBpcm9ueVR5cGU6ICdkcmFtYXRpYycsXG4gICAgcHJvcEZyYW1lOiAzLFxuICAgIHNjZW5lVGV4dDpcbiAgICAgICdWaWV3ZXJzIHNlZSB0aGUgbWlzY2hpZXZvdXMgY2F0IHVudGllIHRoZSBjbGFwcGVyIGZyb20gdGhlIGJhY2tzdGFnZSB3YXJuaW5nIGJlbGwuIENvbmZpZGVudGx5IHBhY2luZyB0aGUgd2luZ3MsIHRoZSBzdGFnZSBtYW5hZ2VyIGJvYXN0cywgXCJEb25cdTIwMTl0IHdvcnJ5XHUyMDE0dGhhdCBiZWxsIHdpbGwgd2FybiB1cyB0aGUgc2Vjb25kIHRoZSBjdXJ0YWluIGRyb3BzIVwiJyxcbiAgICBleHBlY3RhdGlvbjogJ1RoZSBzdGFnZSBtYW5hZ2VyIHJlbGllcyBvbiB0aGUgYmVsbCB0byByaW5nIGluIHRpbWUuJyxcbiAgICByZWFsaXR5OiAnQXVkaWVuY2Uga25vd3MgdGhlIGJlbGwgaGFzIG5vIGNsYXBwZXIgYW5kIGNhbm5vdCBtYWtlIGEgc291bmQuJyxcbiAgICBlZmZlY3Q6ICdUaGUgZ2FwIGluIGtub3dsZWRnZSBidWlsZHMgc3VzcGVuc2VmdWwgY29taWMgY291bnRkb3duIGVuZXJneS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkU2h1ZmZsZWREZWNrKGNvdW50OiBudW1iZXIpOiBTY2VuZVByb21wdFtdIHtcbiAgLy8gRW5zdXJlIGJhbGFuY2VkIG1peCBhY3Jvc3MgYWxsIDMgaXJvbnkgdHlwZXNcbiAgY29uc3QgdmVyYmFsID0gc2h1ZmZsZShTQ0VORV9CQU5LLmZpbHRlcigocykgPT4gcy5pcm9ueVR5cGUgPT09ICd2ZXJiYWwnKSk7XG4gIGNvbnN0IHNpdHVhdGlvbmFsID0gc2h1ZmZsZShTQ0VORV9CQU5LLmZpbHRlcigocykgPT4gcy5pcm9ueVR5cGUgPT09ICdzaXR1YXRpb25hbCcpKTtcbiAgY29uc3QgZHJhbWF0aWMgPSBzaHVmZmxlKFNDRU5FX0JBTksuZmlsdGVyKChzKSA9PiBzLmlyb255VHlwZSA9PT0gJ2RyYW1hdGljJykpO1xuXG4gIGNvbnN0IHBlclR5cGUgPSBNYXRoLmNlaWwoY291bnQgLyAzKTtcbiAgY29uc3Qgc2VsZWN0ZWQ6IFNjZW5lUHJvbXB0W10gPSBbXG4gICAgLi4udmVyYmFsLnNsaWNlKDAsIHBlclR5cGUpLFxuICAgIC4uLnNpdHVhdGlvbmFsLnNsaWNlKDAsIHBlclR5cGUpLFxuICAgIC4uLmRyYW1hdGljLnNsaWNlKDAsIHBlclR5cGUpLFxuICBdO1xuXG4gIC8vIFNodWZmbGUgd2hpbGUgYXZvaWRpbmcgMyBpZGVudGljYWwgdHlwZXMgaW4gYSByb3dcbiAgY29uc3QgZGVjayA9IHNodWZmbGUoc2VsZWN0ZWQpLnNsaWNlKDAsIGNvdW50KTtcbiAgZm9yIChsZXQgaSA9IDI7IGkgPCBkZWNrLmxlbmd0aDsgaSsrKSB7XG4gICAgaWYgKFxuICAgICAgZGVja1tpXS5pcm9ueVR5cGUgPT09IGRlY2tbaSAtIDFdLmlyb255VHlwZSAmJlxuICAgICAgZGVja1tpXS5pcm9ueVR5cGUgPT09IGRlY2tbaSAtIDJdLmlyb255VHlwZVxuICAgICkge1xuICAgICAgY29uc3Qgc3dhcElkeCA9IGRlY2suZmluZEluZGV4KFxuICAgICAgICAoaXRlbSwgaWR4KSA9PiBpZHggPiBpICYmIGl0ZW0uaXJvbnlUeXBlICE9PSBkZWNrW2ldLmlyb255VHlwZSxcbiAgICAgICk7XG4gICAgICBpZiAoc3dhcElkeCAhPT0gLTEpIHtcbiAgICAgICAgY29uc3QgdG1wID0gZGVja1tpXTtcbiAgICAgICAgZGVja1tpXSA9IGRlY2tbc3dhcElkeF07XG4gICAgICAgIGRlY2tbc3dhcElkeF0gPSB0bXA7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiBkZWNrO1xufVxuXG5mdW5jdGlvbiBzaHVmZmxlPFQ+KGFycjogVFtdKTogVFtdIHtcbiAgY29uc3QgY29weSA9IFsuLi5hcnJdO1xuICBmb3IgKGxldCBpID0gY29weS5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgY29uc3QgaiA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChpICsgMSkpO1xuICAgIFtjb3B5W2ldLCBjb3B5W2pdXSA9IFtjb3B5W2pdLCBjb3B5W2ldXTtcbiAgfVxuICByZXR1cm4gY29weTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IFN0YWdlU2NlbmUgfSBmcm9tICcuLi9nYW1lL1N0YWdlU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCwgSXJvbnlUeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2NlbmU6IFN0YWdlU2NlbmU7XG4gIHByaXZhdGUgaXNUb3VjaCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RTY2VuZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0U2NyZWVuOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUJlc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0JykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yb290JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NlbmVDb3VudGVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjZW5lLWNvdW50ZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFyc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFycycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpbWVyRmlsbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lci1maWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGltZXJUZXh0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyLXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0cmVha0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzY2VuZUNhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2NlbmUtY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGN1ZVRhZ0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtY3VlLXRhZycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNjYW5CdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXNjYW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzY2VuZVRleHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLXNjZW5lLXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByYWRhck92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmFkYXItb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGV4cGVjdGF0aW9uRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmFkYXItZXhwZWN0YXRpb24nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFsaXR5RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmFkYXItcmVhbGl0eScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNwb3RsaWdodEN1ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Nwb3RsaWdodC1jdWUnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stdG9hc3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja0hlYWRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1oZWFkbGluZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrRWZmZWN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stZWZmZWN0JykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBnYXRlQnV0dG9uczogUmVjb3JkPElyb255VHlwZSwgSFRNTEJ1dHRvbkVsZW1lbnQ+ID0ge1xuICAgIHZlcmJhbDogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYXRlLXZlcmJhbCcpIGFzIEhUTUxCdXR0b25FbGVtZW50LFxuICAgIHNpdHVhdGlvbmFsOiBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWdhdGUtc2l0dWF0aW9uYWwnKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICBkcmFtYXRpYzogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1nYXRlLWRyYW1hdGljJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gIH07XG4gIHByaXZhdGUgc3BvdGxpZ2h0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zcG90bGlnaHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzcG90bGlnaHRGaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3BvdGxpZ2h0LWNoYXJnZS1maWxsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3BvdGxpZ2h0TGFiZWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcG90bGlnaHQtbGFiZWwnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGdhbWVvdmVyU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLXNjcmVlbicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvVGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvU3VidGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zdWJ0aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvU2NvcmVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvQmVzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWJlc3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1N0cmVha0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXN0cmVhaycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGdvQnJlYWtkb3duRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYnJlYWtkb3duJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBTdGFnZVNjZW5lKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnN0YXJ0VGltZXJTeW5jTG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIC8vIEVuYWJsZSBTdGFydCBvbmNlIFBoYXNlciBzY2VuZSBpcyByZWFkeVxuICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSBmYWxzZTtcblxuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3U2hvdygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zdGFydE5ld1Nob3coKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NhbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5zY2VuZS50b2dnbGVSYWRhcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZUNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnRvZ2dsZVJhZGFyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmdhdGVCdXR0b25zLnZlcmJhbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuY2xhc3NpZnkoJ3ZlcmJhbCcpKTtcbiAgICB0aGlzLmdhdGVCdXR0b25zLnNpdHVhdGlvbmFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5jbGFzc2lmeSgnc2l0dWF0aW9uYWwnKSk7XG4gICAgdGhpcy5nYXRlQnV0dG9ucy5kcmFtYXRpYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuY2xhc3NpZnkoJ2RyYW1hdGljJykpO1xuXG4gICAgdGhpcy5zcG90bGlnaHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLnRyaWdnZXJTcG90bGlnaHQoKSk7XG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS50b2dnbGVNdXRlKCkpO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzICgxLzIvMywgUi9UYWIsIFNwYWNlLCBNLCBFbnRlcilcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBjb25zdCBzbmFwID0gdGhpcy5zY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgICAgaWYgKHNuYXAuc2NyZWVuID09PSAndGl0bGUnIHx8IHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdTaG93KCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZS5jb2RlID09PSAnRGlnaXQxJyB8fCBlLmNvZGUgPT09ICdOdW1wYWQxJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2NlbmUuY2xhc3NpZnkoJ3ZlcmJhbCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdEaWdpdDInIHx8IGUuY29kZSA9PT0gJ051bXBhZDInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zY2VuZS5jbGFzc2lmeSgnc2l0dWF0aW9uYWwnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQzJyB8fCBlLmNvZGUgPT09ICdOdW1wYWQzJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2NlbmUuY2xhc3NpZnkoJ2RyYW1hdGljJyk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleVInIHx8IGUuY29kZSA9PT0gJ1RhYicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNjZW5lLnRvZ2dsZVJhZGFyKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclNwb3RsaWdodCgpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2NlbmUudG9nZ2xlTXV0ZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ3N0YXRlQ2hhbmdlJywgKHNuYXApID0+IHRoaXMucmVuZGVyKHNuYXApKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRUaW1lclN5bmNMb29wKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpY2sgPSAoKSA9PiB7XG4gICAgICBjb25zdCBzbmFwID0gdGhpcy5zY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgICAgaWYgKHNuYXAuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy51cGRhdGVMaXZlTWV0ZXJzKHNuYXApO1xuICAgICAgfVxuICAgICAgdGhpcy5wb2xsR2FtZXBhZChzbmFwKTtcbiAgICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHMuZmluZCgocCkgPT4gcCAmJiBwLmNvbm5lY3RlZCk7XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IHtcbiAgICAgIGNvbnN0IG5vdyA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBwcmV2ID0gQm9vbGVhbih0aGlzLnByZXZHYW1lcGFkQnV0dG9uc1tpZHhdKTtcbiAgICAgIHJldHVybiBub3cgJiYgIXByZXY7XG4gICAgfTtcblxuICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCBzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgaWYgKHByZXNzZWQoMCkgfHwgcHJlc3NlZCg5KSkge1xuICAgICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3U2hvdygpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoc25hcC5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHByZXNzZWQoMikpIHRoaXMuc2NlbmUuY2xhc3NpZnkoJ3ZlcmJhbCcpOyAvLyBYXG4gICAgICBlbHNlIGlmIChwcmVzc2VkKDApKSB0aGlzLnNjZW5lLmNsYXNzaWZ5KCdzaXR1YXRpb25hbCcpOyAvLyBBXG4gICAgICBlbHNlIGlmIChwcmVzc2VkKDEpKSB0aGlzLnNjZW5lLmNsYXNzaWZ5KCdkcmFtYXRpYycpOyAvLyBCXG4gICAgICBlbHNlIGlmIChwcmVzc2VkKDMpKSB0aGlzLnNjZW5lLnRvZ2dsZVJhZGFyKCk7IC8vIFlcbiAgICAgIGVsc2UgaWYgKHByZXNzZWQoNCkgfHwgcHJlc3NlZCg1KSkgdGhpcy5zY2VuZS50cmlnZ2VyU3BvdGxpZ2h0KCk7IC8vIExCL1JCXG4gICAgfVxuXG4gICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IEJvb2xlYW4oYi5wcmVzc2VkKSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUxpdmVNZXRlcnMoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBwY3QgPSBzbmFwLnRpbWVMaW1pdCA+IDAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChzbmFwLnRpbWVSZW1haW5pbmcgLyBzbmFwLnRpbWVMaW1pdCkgKiAxMDApKSA6IDA7XG4gICAgdGhpcy50aW1lckZpbGxFbC5zdHlsZS53aWR0aCA9IGAke3BjdC50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMudGltZXJUZXh0RWwudGV4dENvbnRlbnQgPSBgJHtzbmFwLnRpbWVSZW1haW5pbmcudG9GaXhlZCgxKX1zYDtcblxuICAgIGNvbnN0IHVyZ2VudCA9IHNuYXAudGltZVJlbWFpbmluZyA8PSA1ICYmICFzbmFwLnNwb3RsaWdodEFjdGl2ZTtcbiAgICB0aGlzLnRpbWVyRmlsbEVsLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHVyZ2VudCk7XG4gICAgdGhpcy50aW1lckZpbGxFbC5jbGFzc0xpc3QudG9nZ2xlKCdzcG90bGlnaHQnLCBzbmFwLnNwb3RsaWdodEFjdGl2ZSk7XG4gICAgdGhpcy50aW1lclRleHRFbC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCB1cmdlbnQpO1xuXG4gICAgLy8gU3BvdGxpZ2h0IGNoYXJnZSBiYXJcbiAgICBjb25zdCBjaGFyZ2VQY3QgPSBzbmFwLnNwb3RsaWdodEFjdGl2ZVxuICAgICAgPyBNYXRoLm1heCgwLCAoc25hcC5zcG90bGlnaHRUaW1lUmVtYWluaW5nIC8gNS41KSAqIDEwMClcbiAgICAgIDogc25hcC5zcG90bGlnaHRDaGFyZ2U7XG4gICAgdGhpcy5zcG90bGlnaHRGaWxsRWwuc3R5bGUud2lkdGggPSBgJHtjaGFyZ2VQY3QudG9GaXhlZCgwKX0lYDtcblxuICAgIGNvbnN0IHJlYWR5ID0gIXNuYXAuc3BvdGxpZ2h0QWN0aXZlICYmIHNuYXAuc3BvdGxpZ2h0Q2hhcmdlID49IDEwMDtcbiAgICB0aGlzLnNwb3RsaWdodEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIHJlYWR5KTtcbiAgICB0aGlzLnNwb3RsaWdodEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzbmFwLnNwb3RsaWdodEFjdGl2ZSk7XG4gICAgdGhpcy5zcG90bGlnaHRCdG4uZGlzYWJsZWQgPSAhcmVhZHkgJiYgIXNuYXAuc3BvdGxpZ2h0QWN0aXZlO1xuXG4gICAgaWYgKHNuYXAuc3BvdGxpZ2h0QWN0aXZlKSB7XG4gICAgICB0aGlzLnNwb3RsaWdodExhYmVsRWwudGV4dENvbnRlbnQgPSBgU1BPVExJR0hUICR7c25hcC5zcG90bGlnaHRUaW1lUmVtYWluaW5nLnRvRml4ZWQoMSl9c2A7XG4gICAgfSBlbHNlIGlmIChyZWFkeSkge1xuICAgICAgdGhpcy5zcG90bGlnaHRMYWJlbEVsLnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoID8gJ1NQT1RMSUdIVCBSRUFEWScgOiAnU1BPVExJR0hUIFtTUEFDRV0nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNwb3RsaWdodExhYmVsRWwudGV4dENvbnRlbnQgPSBgQ0hBUkdJTkcgJHtzbmFwLnNwb3RsaWdodENoYXJnZX0lYDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgLy8gU2NyZWVuIHZpc2liaWxpdHkgdHJhbnNpdGlvbnNcbiAgICBpZiAoc25hcC5zY3JlZW4gIT09IHRoaXMubGFzdFNjcmVlbikge1xuICAgICAgdGhpcy5sYXN0U2NyZWVuID0gc25hcC5zY3JlZW47XG4gICAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNuYXAuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzbmFwLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKTtcbiAgICAgIHRoaXMuZ2FtZW92ZXJTY3JlZW4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc25hcC5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuXG4gICAgICBpZiAoc25hcC5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5yZW5kZXJHYW1lT3ZlcihzbmFwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBCZXN0IHNjb3JlIG9uIHRpdGxlXG4gICAgaWYgKHNuYXAuYmVzdFNjb3JlID4gMCkge1xuICAgICAgdGhpcy50aXRsZUJlc3RFbC50ZXh0Q29udGVudCA9IGBCRVNUIENSSVRJQyBTQ09SRTogJHtzbmFwLmJlc3RTY29yZX1gO1xuICAgICAgdGhpcy50aXRsZUJlc3RFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZUJlc3RFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBNdXRlIGJ1dHRvbiBpY29uIChjcmlzcCBTVkcpXG4gICAgdGhpcy5tdXRlQnRuLmlubmVySFRNTCA9IHNuYXAubXV0ZWRcbiAgICAgID8gJzxzdmcgdmlld0JveD1cIjAgMCAyNCAyNFwiIHdpZHRoPVwiMThcIiBoZWlnaHQ9XCIxOFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiPjxwb2x5Z29uIHBvaW50cz1cIjExIDUgNiA5IDIgOSAyIDE1IDYgMTUgMTEgMTkgMTEgNVwiPjwvcG9seWdvbj48bGluZSB4MT1cIjIzXCIgeTE9XCI5XCIgeDI9XCIxN1wiIHkyPVwiMTVcIj48L2xpbmU+PGxpbmUgeDE9XCIxN1wiIHkxPVwiOVwiIHgyPVwiMjNcIiB5Mj1cIjE1XCI+PC9saW5lPjwvc3ZnPidcbiAgICAgIDogJzxzdmcgdmlld0JveD1cIjAgMCAyNCAyNFwiIHdpZHRoPVwiMThcIiBoZWlnaHQ9XCIxOFwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiY3VycmVudENvbG9yXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiBzdHJva2UtbGluZWpvaW49XCJyb3VuZFwiPjxwb2x5Z29uIHBvaW50cz1cIjExIDUgNiA5IDIgOSAyIDE1IDYgMTUgMTEgMTkgMTEgNVwiPjwvcG9seWdvbj48cGF0aCBkPVwiTTE1LjU0IDguNDZhNSA1IDAgMCAxIDAgNy4wN1wiPjwvcGF0aD48cGF0aCBkPVwiTTE5LjA3IDQuOTNhMTAgMTAgMCAwIDEgMCAxNC4xNFwiPjwvcGF0aD48L3N2Zz4nO1xuICAgIHRoaXMubXV0ZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBzbmFwLm11dGVkID8gJ1VubXV0ZSBhdWRpbycgOiAnTXV0ZSBhdWRpbycpO1xuXG4gICAgaWYgKHNuYXAuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIC8vIFRvcCBIVUQgc3RhdHNcbiAgICB0aGlzLnNjZW5lQ291bnRlckVsLnRleHRDb250ZW50ID0gYFNDRU5FICR7TWF0aC5taW4oc25hcC5zY2VuZUluZGV4ICsgMSwgc25hcC50b3RhbFNjZW5lcyl9LyR7c25hcC50b3RhbFNjZW5lc31gO1xuICAgIHRoaXMuc2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICB0aGlzLnN0cmVha0VsLnRleHRDb250ZW50ID0gc25hcC5zdHJlYWsgPiAwID8gYCR7c25hcC5zdHJlYWt9eCBTVFJFQUtgIDogJzB4IFNUUkVBSyc7XG4gICAgdGhpcy5zdHJlYWtFbC5jbGFzc0xpc3QudG9nZ2xlKCdob3QnLCBzbmFwLnN0cmVhayA+PSAzKTtcblxuICAgIC8vIFJldmlldyBzdGFyc1xuICAgIGxldCBzdGFyc0h0bWwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNuYXAubWF4TGl2ZXM7IGkrKykge1xuICAgICAgc3RhcnNIdG1sICs9IGA8c3BhbiBjbGFzcz1cInN0YXIgJHtpIDwgc25hcC5saXZlcyA/ICdsaXQnIDogJ2RpbSd9XCI+XHUyNjA1PC9zcGFuPmA7XG4gICAgfVxuICAgIHRoaXMuc3RhcnNFbC5pbm5lckhUTUwgPSBzdGFyc0h0bWw7XG5cbiAgICAvLyBTY2VuZSBjYXJkIGNvbnRlbnRcbiAgICBpZiAoc25hcC5jdXJyZW50U2NlbmUpIHtcbiAgICAgIGlmIChzbmFwLmN1cnJlbnRTY2VuZS5pZCAhPT0gdGhpcy5sYXN0U2NlbmVJZCkge1xuICAgICAgICB0aGlzLmxhc3RTY2VuZUlkID0gc25hcC5jdXJyZW50U2NlbmUuaWQ7XG4gICAgICAgIHRoaXMuY3VlVGFnRWwudGV4dENvbnRlbnQgPSBgQ1VFICMke1N0cmluZyhzbmFwLnNjZW5lSW5kZXggKyAxKS5wYWRTdGFydCgyLCAnMCcpfSBcdTIwMjIgJHtzbmFwLmN1cnJlbnRTY2VuZS50aXRsZX1gO1xuICAgICAgICB0aGlzLnNjZW5lVGV4dEVsLnRleHRDb250ZW50ID0gc25hcC5jdXJyZW50U2NlbmUuc2NlbmVUZXh0O1xuICAgICAgICB0aGlzLmV4cGVjdGF0aW9uRWwudGV4dENvbnRlbnQgPSBzbmFwLmN1cnJlbnRTY2VuZS5leHBlY3RhdGlvbjtcbiAgICAgICAgdGhpcy5yZWFsaXR5RWwudGV4dENvbnRlbnQgPSBzbmFwLmN1cnJlbnRTY2VuZS5yZWFsaXR5O1xuICAgICAgICB0aGlzLnNjZW5lQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdjYXJkLWVudGVyJyk7XG4gICAgICAgIHZvaWQgdGhpcy5zY2VuZUNhcmQub2Zmc2V0V2lkdGg7XG4gICAgICAgIHRoaXMuc2NlbmVDYXJkLmNsYXNzTGlzdC5hZGQoJ2NhcmQtZW50ZXInKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5yYWRhck92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnb3BlbicsIHNuYXAucmFkYXJPcGVuKTtcbiAgICAgIHRoaXMuc2NlbmVDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ3JhZGFyLWFjdGl2ZScsIHNuYXAucmFkYXJPcGVuKTtcbiAgICAgIHRoaXMuc2NlbmVDYXJkLmNsYXNzTGlzdC50b2dnbGUoJ3Nwb3RsaWdodC1hY3RpdmUnLCBzbmFwLnNwb3RsaWdodEFjdGl2ZSk7XG4gICAgICB0aGlzLnNwb3RsaWdodEN1ZUVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzbmFwLnNwb3RsaWdodEFjdGl2ZSk7XG5cbiAgICAgIHRoaXMuc2NhbkJ0bi50ZXh0Q29udGVudCA9IHNuYXAucmFkYXJPcGVuXG4gICAgICAgID8gJ1JBREFSIEFDVElWRSdcbiAgICAgICAgOiB0aGlzLmlzVG91Y2hcbiAgICAgICAgICA/ICdUQVAgVE8gU0NBTidcbiAgICAgICAgICA6ICdSQURBUiBTQ0FOIFtSXSc7XG4gICAgICB0aGlzLnNjYW5CdG4uY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgc25hcC5yYWRhck9wZW4pO1xuICAgIH1cblxuICAgIC8vIEZlZWRiYWNrIHRvYXN0XG4gICAgaWYgKHNuYXAubGFzdEZlZWRiYWNrKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ2dvb2QnLCAnYmFkJyk7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZChzbmFwLmxhc3RGZWVkYmFjay5jb3JyZWN0ID8gJ2dvb2QnIDogJ2JhZCcpO1xuICAgICAgdGhpcy5mZWVkYmFja0hlYWRFbC50ZXh0Q29udGVudCA9IHNuYXAubGFzdEZlZWRiYWNrLmhlYWRsaW5lO1xuICAgICAgdGhpcy5mZWVkYmFja0VmZmVjdEVsLnRleHRDb250ZW50ID0gc25hcC5sYXN0RmVlZGJhY2suZWZmZWN0O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVMaXZlTWV0ZXJzKHNuYXApO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYW1lT3ZlcihzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQge1xuICAgIHRoaXMuZ29UaXRsZUVsLnRleHRDb250ZW50ID0gc25hcC52aWN0b3J5ID8gJ1NUQU5ESU5HIE9WQVRJT04hJyA6ICdDVVJUQUlOIENBTEwhJztcbiAgICB0aGlzLmdvVGl0bGVFbC5jbGFzc0xpc3QudG9nZ2xlKCd2aWN0b3J5Jywgc25hcC52aWN0b3J5KTtcbiAgICB0aGlzLmdvU3VidGl0bGVFbC50ZXh0Q29udGVudCA9IHNuYXAudmljdG9yeVxuICAgICAgPyAnQWxsIDEyIG5hcnJhdGl2ZSBleHBlY3RhdGlvbiBnYXBzIHNjYW5uZWQgYW5kIHJvdXRlZC4nXG4gICAgICA6ICdUaGUgYXVkaWVuY2UgcmFuIG91dCBvZiBwYXRpZW5jZSBhbmQgcGVsdGVkIHRoZSBzdGFnZSB3aXRoIHBsYXliaWxscyEnO1xuXG4gICAgdGhpcy5nb1Njb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgdGhpcy5nb0Jlc3RFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLmJlc3RTY29yZSk7XG4gICAgdGhpcy5nb1N0cmVha0VsLnRleHRDb250ZW50ID0gYCR7c25hcC5tYXhTdHJlYWt9eGA7XG5cbiAgICBjb25zdCByb3dzOiBBcnJheTx7IGtleTogSXJvbnlUeXBlOyBuYW1lOiBzdHJpbmc7IGNvbG9yQ2xhc3M6IHN0cmluZyB9PiA9IFtcbiAgICAgIHsga2V5OiAndmVyYmFsJywgbmFtZTogJ1ZlcmJhbCBJcm9ueScsIGNvbG9yQ2xhc3M6ICdjeWFuJyB9LFxuICAgICAgeyBrZXk6ICdzaXR1YXRpb25hbCcsIG5hbWU6ICdTaXR1YXRpb25hbCBJcm9ueScsIGNvbG9yQ2xhc3M6ICdhbWJlcicgfSxcbiAgICAgIHsga2V5OiAnZHJhbWF0aWMnLCBuYW1lOiAnRHJhbWF0aWMgSXJvbnknLCBjb2xvckNsYXNzOiAndmlvbGV0JyB9LFxuICAgIF07XG5cbiAgICB0aGlzLmdvQnJlYWtkb3duRWwuaW5uZXJIVE1MID0gcm93c1xuICAgICAgLm1hcCgocikgPT4ge1xuICAgICAgICBjb25zdCBzdCA9IHNuYXAuc3RhdHNbci5rZXldO1xuICAgICAgICBjb25zdCBwY3QgPSBzdC50b3RhbCA+IDAgPyBNYXRoLnJvdW5kKChzdC5jb3JyZWN0IC8gc3QudG90YWwpICogMTAwKSA6IDA7XG4gICAgICAgIGNvbnN0IHJhdGlvID0gc3QudG90YWwgPiAwID8gYCR7c3QuY29ycmVjdH0vJHtzdC50b3RhbH0gKCR7cGN0fSUpYCA6ICdcdTIwMTQnO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJicmVha2Rvd24tcm93XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnJlYWtkb3duLW1ldGFcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJicmVha2Rvd24tbmFtZSAke3IuY29sb3JDbGFzc31cIj4ke3IubmFtZX08L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYnJlYWtkb3duLXZhbFwiPiR7cmF0aW99PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnJlYWtkb3duLWJhclwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnJlYWtkb3duLWZpbGwgJHtyLmNvbG9yQ2xhc3N9XCIgc3R5bGU9XCJ3aWR0aDogJHtwY3R9JVwiPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJLE9BQU8sT0FBTyxZQUFZO0FBQzVCLGdCQUFNLElBQUksVUFBVSxpQ0FBaUM7QUFBQSxRQUN2RDtBQUVBLFlBQUksV0FBVyxJQUFJLEdBQUcsSUFBSSxXQUFXLFNBQVMsSUFBSSxHQUM5QyxNQUFNLFNBQVMsU0FBUyxRQUFRO0FBRXBDLFlBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFHLFNBQVEsUUFBUSxHQUFHLElBQUksVUFBVSxRQUFRO0FBQUEsaUJBQzNELENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRSxHQUFJLFNBQVEsUUFBUSxHQUFHLEVBQUUsS0FBSyxRQUFRO0FBQUEsWUFDaEUsU0FBUSxRQUFRLEdBQUcsSUFBSSxDQUFDLFFBQVEsUUFBUSxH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
