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

  // ../tmp/pf-build-phaser-shim-lk2V0q/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-lk2V0q/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/soundManager.ts
  var SFX_TRACKS = {
    bgm: "assets/audio/newsroom_bgm.mp3",
    click: "assets/audio/sfx_click.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    correct: "assets/audio/sfx_correct.wav",
    error: "assets/audio/sfx_error.wav",
    page_flip: "assets/audio/sfx_page_flip.wav",
    tick: "assets/audio/sfx_tick.wav",
    publish: "assets/audio/sfx_publish.wav"
  };
  var SoundManager = class {
    audio;
    loadingPromise = null;
    ready = false;
    startedBgm = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "newsroom_special_issue_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async unlockAndStart() {
      try {
        await this.audio.unlock();
        if (!this.loadingPromise) {
          this.loadingPromise = this.audio.load(SFX_TRACKS).then(() => {
            this.ready = true;
          });
        }
        await this.loadingPromise;
        if (!this.startedBgm) {
          this.startedBgm = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    play(name, opts) {
      if (!this.ready) {
        void this.unlockAndStart();
        return;
      }
      try {
        this.audio.playSfx(name, {
          volume: opts?.volume ?? 0.75,
          rate: opts?.rate ?? 1,
          jitter: opts?.jitter ?? 0.04
        });
      } catch {
      }
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/editorialContent.ts
  var DESK_ORDER = ["literary", "oped", "syntax", "citations"];
  var DESK_CONFIGS = {
    literary: {
      id: "literary",
      shortLabel: "LIT",
      name: "Literary Desk",
      roleSubtitle: "Close Reading & Literary Analysis",
      accentHex: "#D97706",
      accentInt: 14251782,
      spriteKey: "desk_literary",
      articleKicker: "FICTION SPOTLIGHT",
      articleHeadline: "The Glass Tide",
      articleByline: "By Maya Lin, Grade 8 Literary Contributor",
      spreadSlotTitle: "Cover Feature \u2014 Literary Spotlight",
      spreadSlotBlurb: "Original short fiction with close-reading notes on symbolism and theme.",
      spreadSummary: "Mara climbs the rain-slick breakwater to reset her grandfather\u2019s stalled brass tide-clock\u2014discovering that facing hard truths matters more than keeping fragile illusions intact.",
      paragraphs: [
        {
          segments: [
            {
              text: "All autumn, the brass tide-clock above the kitchen sink had pointed to slack water. "
            },
            {
              id: "lit-1",
              text: "Its single blued-steel hand rested stubbornly at noon even as October squalls rattled the harbor pilings, as though Grandfather had ordered the ocean itself to pause the afternoon he packed his sea chest."
            }
          ]
        },
        {
          segments: [
            {
              text: "When the radio warned of a king tide rolling into Heron Cove, Mara slid the rusted wrench into her raincoat pocket. Her older brother called from the porch that the harbor master would handle the seawall gates. "
            },
            {
              id: "lit-2",
              text: "Yet Mara knew the tide-gauge at the end of the breakwater had been misreading by two feet since August\u2014and nobody else had checked the ledger where Grandfather recorded the real high-water marks."
            }
          ]
        },
        {
          segments: [
            {
              text: "Spray stung her cheeks as she balanced along the wet granite blocks. "
            },
            {
              id: "lit-3",
              text: "\u201CA broken dial feels kinder than a rising flood,\u201D she muttered, wiping salt from the glass face, \u201Cuntil the water reaches the doorstep.\u201D"
            },
            {
              text: " With two sharp turns of the wrench, she freed the jammed gear. The needle swung forward with a bright metallic click, matching the dark swell surging below."
            }
          ]
        }
      ],
      challenges: [
        {
          id: "lit-q1",
          skillLabel: "Symbolism & Figurative Language",
          focusSegmentId: "lit-1",
          prompt: "In paragraph 1, what does the stalled brass tide-clock most strongly symbolize?",
          options: [
            "The family\u2019s wish to freeze time and avoid confronting change after Grandfather left",
            "Grandfather\u2019s lack of skill as a harbor carpenter and clockmaker",
            "The town\u2019s excitement about the upcoming October fishing festival",
            "A scientific proof that ocean tides stop moving during autumn storms"
          ],
          correctIndex: 0,
          correctFeedback: "Spot on! The frozen needle mirrors the family\u2019s emotional urge to pause life as it was before Grandfather departed, even while real storms gather outside.",
          wrongFeedback: 'Re-read the highlighted clause: "as though Grandfather had ordered the ocean itself to pause the afternoon he packed his sea chest." Think about what a frozen clock represents emotionally.'
        },
        {
          id: "lit-q2",
          skillLabel: "Inferring Character Motivation",
          focusSegmentId: "lit-2",
          prompt: "Why does Mara climb the slick breakwater despite her brother\u2019s warning?",
          options: [
            "She wants to prove she is faster at climbing granite than her brother.",
            "She knows the harbor tide-gauge is inaccurate and feels responsible for reporting the true water level.",
            "She hopes to find Grandfather\u2019s lost sea chest wedged between the rocks.",
            "She is trying to avoid listening to the weather forecast on the kitchen radio."
          ],
          correctIndex: 1,
          correctFeedback: "Exactly right. Mara acts out of quiet civic responsibility because she alone knows the gauge is off by two feet.",
          wrongFeedback: "Check paragraph 2 closely\u2014what specific knowledge does Mara have about the tide-gauge and Grandfather\u2019s ledger?"
        },
        {
          id: "lit-q3",
          skillLabel: "Selecting Textual Evidence",
          focusSegmentId: "lit-3",
          prompt: "Which line from the story best supports the claim that Mara chooses uncomfortable truth over comforting denial?",
          options: [
            "\u201CAll autumn, the brass tide-clock above the kitchen sink had pointed to slack water.\u201D",
            "\u201CHer older brother called from the porch that the harbor master would handle the seawall gates.\u201D",
            "\u201C\u2018A broken dial feels kinder than a rising flood,\u2019 she muttered... \u2018until the water reaches the doorstep.\u2019\u201D",
            "\u201CSpray stung her cheeks as she balanced along the wet granite blocks.\u201D"
          ],
          correctIndex: 2,
          correctFeedback: 'Strong textual evidence! Mara explicitly contrasts the false comfort of a "broken dial" with the real danger of ignoring a rising flood.',
          wrongFeedback: "Look for dialogue or reflection where Mara directly compares comfort/denial against facing reality."
        },
        {
          id: "lit-q4",
          skillLabel: "Central Theme",
          prompt: "Which statement best expresses the central theme of \u201CThe Glass Tide\u201D?",
          options: [
            "Antique brass instruments should be replaced with digital sensors.",
            "Ignoring warning signs may feel comforting at first, but courage means facing reality before harm arrives.",
            "Older siblings rarely understand coastal weather patterns.",
            "Storms in Heron Cove are more dangerous in October than in winter."
          ],
          correctIndex: 1,
          correctFeedback: "Approved! A universal theme captures the story\u2019s deeper insight about courage and confronting uncomfortable truths.",
          wrongFeedback: "Remember: a central theme is a universal message about life or human nature, not just a literal plot detail."
        }
      ]
    },
    oped: {
      id: "oped",
      shortLabel: "OP-ED",
      name: "Op-Ed Audit Desk",
      roleSubtitle: "Argument Analysis & Logical Fallacies",
      accentHex: "#E11D48",
      accentInt: 14753096,
      spriteKey: "desk_oped",
      articleKicker: "VOICES & DEBATE",
      articleHeadline: "Hallways Aren't Scroll Zones",
      articleByline: "By Devon Patel, Opinion Columnist (Draft Under Audit)",
      spreadSlotTitle: "Voices & Debate \u2014 Op-Ed Column",
      spreadSlotBlurb: "Audited student opinion piece with fallacy corrections and evidence notes.",
      spreadSummary: "A spirited campus argument for phone-free passing periods\u2014now audited to remove strawman claims, ad hominem jabs, and false dilemmas.",
      paragraphs: [
        {
          segments: [
            {
              id: "op-1",
              text: "According to our school attendance office, hallway tardies rose by 18% during the first semester after bell-to-bell phone rules were relaxed."
            },
            {
              text: " Students deserve a calm, connected campus between classes."
            }
          ]
        },
        {
          segments: [
            {
              text: "Some classmates argue we should keep phones available in hallways for quick parent messages. "
            },
            {
              id: "op-2",
              text: "In other words, opponents clearly want students staring at screens and crashing into lockers like zombies all day."
            }
          ]
        },
        {
          segments: [
            {
              text: "Face-to-face greetings build real trust in a middle school. "
            },
            {
              id: "op-3",
              text: "Honestly, anyone who disagrees with a hallway ban is just addicted to likes and too insecure to hold a real conversation."
            }
          ]
        },
        {
          segments: [
            {
              text: "The student council must vote this Friday. "
            },
            {
              id: "op-4",
              text: "Either we lock every phone in a pouch at the front door, or school community dies forever."
            }
          ]
        }
      ],
      challenges: [
        {
          id: "op-q1",
          skillLabel: "Logical Fallacy: Strawman",
          focusSegmentId: "op-2",
          prompt: "What logical fallacy weakens the highlighted sentence in paragraph 2?",
          options: [
            "Strawman \u2014 exaggerating and distorting the opponents\u2019 reasonable point so it is easier to attack",
            "Appeal to Authority \u2014 citing a famous scientist without explaining their research",
            "Circular Reasoning \u2014 repeating the conclusion as its own proof",
            "Bandwagon \u2014 arguing something is true just because everyone does it"
          ],
          correctIndex: 0,
          correctFeedback: 'Sharp audit! Opponents only asked for quick parent messages; claiming they want "zombies crashing into lockers" builds a classic strawman.',
          wrongFeedback: 'Notice how the writer twists "quick parent messages" into an absurd extreme ("crashing into lockers like zombies"). What fallacy distorts an opponent\u2019s position?'
        },
        {
          id: "op-q2",
          skillLabel: "Logical Fallacy: Ad Hominem",
          focusSegmentId: "op-3",
          prompt: "Identify the logical fallacy in paragraph 3\u2019s highlighted attack.",
          options: [
            "Slippery Slope \u2014 predicting a chain of unlikely disasters",
            "Ad Hominem \u2014 attacking the character of people who disagree instead of addressing their argument",
            "Red Herring \u2014 changing the subject to an unrelated school policy",
            "Hasty Generalization \u2014 drawing a broad rule from one tiny example"
          ],
          correctIndex: 1,
          correctFeedback: 'Correct! Calling critics "addicted to likes and too insecure" attacks the person rather than evaluating their reasoning.',
          wrongFeedback: "Look at who is being targeted: instead of answering the argument, the writer insults anyone who disagrees."
        },
        {
          id: "op-q3",
          skillLabel: "Distinguishing Fact from Opinion",
          focusSegmentId: "op-1",
          prompt: "Which statement from the op-ed is a verifiable factual claim rather than an opinion?",
          options: [
            "\u201CHallway tardies rose by 18% during the first semester after bell-to-bell phone rules were relaxed.\u201D",
            "\u201CStudents deserve a calm, connected campus between classes.\u201D",
            "\u201CAnyone who disagrees with a hallway ban is too insecure to hold a real conversation.\u201D",
            "\u201CSchool community dies forever without front-door pouches.\u201D"
          ],
          correctIndex: 0,
          correctFeedback: 'Verified! Attendance-office tardy data can be checked and proven true or false, whereas "deserve" and "dies forever" are value judgments.',
          wrongFeedback: "A factual claim can be verified with records, data, or observation. Which option cites measurable school records?"
        },
        {
          id: "op-q4",
          skillLabel: "Flagging False Dilemma",
          focusSegmentId: "op-4",
          prompt: "Why should the editor flag the closing sentence in paragraph 4?",
          options: [
            "It uses an overly formal academic tone for a student newspaper.",
            "It presents a False Dilemma by pretending only two extreme outcomes exist while ignoring middle-ground solutions.",
            "It relies too heavily on statistical charts from the attendance office.",
            "It fails to state when the student council plans to vote."
          ],
          correctIndex: 1,
          correctFeedback: 'Audit complete! Saying "either lock every phone... or community dies forever" ignores practical compromises like designated phone zones.',
          wrongFeedback: 'Look at the "Either... or..." structure. Are locking every phone and losing all community truly the only two possibilities?'
        }
      ]
    },
    syntax: {
      id: "syntax",
      shortLabel: "COPY",
      name: "Copy & Syntax Desk",
      roleSubtitle: "Grammar, Concision & Sentence Craft",
      accentHex: "#0D9488",
      accentInt: 889992,
      spriteKey: "desk_syntax",
      articleKicker: "CAMPUS SCIENCE FEATURE",
      articleHeadline: "Rooftop Pollinators Take Flight",
      articleByline: "By Jordan Reyes, Science Beat Reporter (Rough Draft)",
      spreadSlotTitle: "Campus Science \u2014 Feature Story",
      spreadSlotBlurb: "Polished feature on the school\u2019s rooftop pollinator garden, tightened for active syntax.",
      spreadSummary: "Science club volunteers transformed our sun-baked gym roof into a thriving native milkweed sanctuary\u2014cutting roof heat and brewing fresh cafeteria mint tea.",
      paragraphs: [
        {
          segments: [
            { text: "Three floors above the bustling gymnasium, bees hum across wooden planter beds. " },
            {
              id: "syn-1",
              isRough: true,
              text: "It was decided by the science club that native milkweed would be planted by volunteers on the roof.",
              revisedText: "Science club volunteers planted native milkweed on the roof."
            }
          ]
        },
        {
          segments: [
            {
              id: "syn-2",
              isRough: true,
              text: "Buzzing loudly over the solar panels, the seventh-graders watched the mason bees.",
              revisedText: "The seventh-graders watched the mason bees buzzing loudly over the solar panels."
            },
            { text: " Clipboards in hand, they tallied forty visits in ten minutes." }
          ]
        },
        {
          segments: [
            {
              id: "syn-3",
              isRough: true,
              text: "The cluster of heirloom wildflowers near the skylights have attracted three monarch species.",
              revisedText: "The cluster of heirloom wildflowers near the skylights has attracted three monarch species."
            }
          ]
        },
        {
          segments: [
            {
              id: "syn-4",
              isRough: true,
              text: "The harvest was small. It was the first season. The cafeteria still served fresh mint tea.",
              revisedText: "Although the first-season harvest was small, the cafeteria still served fresh mint tea."
            }
          ]
        }
      ],
      challenges: [
        {
          id: "syn-q1",
          skillLabel: "Active Voice & Concision",
          focusSegmentId: "syn-1",
          prompt: "Revise the highlighted passive, wordy sentence for crisp active voice:",
          options: [
            "Science club volunteers planted native milkweed on the roof.",
            "On the roof, native milkweed was being planted by the volunteers of the science club.",
            "It was planted by volunteers from the science club that native milkweed grew on the roof.",
            "The roof was decided to have native milkweed planted by science club volunteers."
          ],
          correctIndex: 0,
          correctFeedback: 'Clean copy! Putting the actor ("Science club volunteers") first eliminates two passive verbs and cuts 8 unnecessary words.',
          wrongFeedback: 'Watch out for passive helpers like "was decided" and "was being planted." Choose the option where the subject directly performs the action.'
        },
        {
          id: "syn-q2",
          skillLabel: "Misplaced Modifier",
          focusSegmentId: "syn-2",
          prompt: "Fix the misplaced modifier so the bees\u2014not the students\u2014are buzzing over the solar panels:",
          options: [
            "Watching the mason bees, the solar panels buzzed loudly over the seventh-graders.",
            "The seventh-graders watched the mason bees buzzing loudly over the solar panels.",
            "Buzzing loudly, the seventh-graders over the solar panels watched the mason bees.",
            "The mason bees over the solar panels were watched buzzing loudly by seventh-graders."
          ],
          correctIndex: 1,
          correctFeedback: 'Nicely fixed! Placing "buzzing loudly over the solar panels" right beside "the mason bees" removes the comical image of buzzing seventh-graders.',
          wrongFeedback: "A modifier must sit right next to the noun it describes. Who is actually buzzing over the solar panels?"
        },
        {
          id: "syn-q3",
          skillLabel: "Subject-Verb Agreement",
          focusSegmentId: "syn-3",
          prompt: "Correct the subject-verb agreement error in the highlighted sentence:",
          options: [
            "The cluster of heirloom wildflowers near the skylights has attracted three monarch species.",
            "The cluster of heirloom wildflowers near the skylights are attracting three monarch species.",
            "The cluster of heirloom wildflowers near the skylights were attracting three monarch species.",
            "The cluster of heirloom wildflowers near the skylights have been attracting three monarch species."
          ],
          correctIndex: 0,
          correctFeedback: 'Precision grammar! The simple subject is the singular noun "cluster" (not the prepositional objects "wildflowers" or "skylights"), so it takes "has."',
          wrongFeedback: 'Cross out the prepositional phrases ("of heirloom wildflowers", "near the skylights") to find the true subject: is "cluster" singular or plural?'
        },
        {
          id: "syn-q4",
          skillLabel: "Sentence Combining & Syntax",
          focusSegmentId: "syn-4",
          prompt: "Combine the three choppy sentences into one smooth, well-structured complex sentence:",
          options: [
            "The harvest was small, it was the first season, the cafeteria still served fresh mint tea.",
            "Although the first-season harvest was small, the cafeteria still served fresh mint tea.",
            "The harvest was small and it was the first season and the cafeteria still served fresh mint tea.",
            "Because the cafeteria served fresh mint tea, the first-season harvest was small."
          ],
          correctIndex: 1,
          correctFeedback: 'Editorial perfection! "Although" cleanly signals contrast while avoiding comma splices and stringy "and... and..." syntax.',
          wrongFeedback: 'Avoid comma splices or reversing cause-and-effect. Look for a subordinating conjunction ("Although") that highlights the contrast.'
        }
      ]
    },
    citations: {
      id: "citations",
      shortLabel: "FACT",
      name: "Fact-Check & Citations Desk",
      roleSubtitle: "Source Credibility & Attribution",
      accentHex: "#4F46E5",
      accentInt: 5195493,
      spriteKey: "desk_citations",
      articleKicker: "EDITORIAL VERIFICATION",
      articleHeadline: "Sources, Data & Masthead",
      articleByline: "Compiled by the Meridian Fact-Check Desk",
      spreadSlotTitle: "Editorial Verification \u2014 Sources & Masthead",
      spreadSlotBlurb: "Verified primary data, MLA citations, and campus accuracy seal.",
      spreadSummary: "Every statistic and direct quotation in the Special Issue\u2014from print readership surveys to rooftop thermal logs\u2014cross-checked against primary sources.",
      paragraphs: [
        {
          segments: [
            {
              id: "cit-1",
              text: "Claim A: \u201C42% of eighth-graders at Oakridge Middle read a print school magazine at least once a month.\u201D"
            }
          ]
        },
        {
          segments: [
            {
              id: "cit-2",
              text: "Claim B: \u201C99% of middle-schoolers throw away paper magazines immediately without opening them.\u201D"
            }
          ]
        },
        {
          segments: [
            {
              id: "cit-3",
              text: "Claim C: Principal Rosa Alvarez stated in an interview: \u201CStudent journalism teaches young writers to verify before they amplify.\u201D"
            }
          ]
        },
        {
          segments: [
            {
              id: "cit-4",
              text: "Claim D (Draft): \u201CThermal sensors showed the pollinator beds cooled the gym roof surface by 35\xB0F on sunny afternoons.\u201D"
            }
          ]
        }
      ],
      sourceCards: [
        {
          id: "SRC-1",
          label: "Primary Survey",
          title: "Oakridge Library Annual Media Readership Survey (n = 240 Grade 8 students)",
          authorAndDate: "Oakridge Media Center, Oct. 2025",
          type: "Primary Source",
          excerpt: "Table 3: 42% of Grade 8 respondents reported reading print student magazines at least monthly."
        },
        {
          id: "SRC-2",
          label: "Anonymous Blog",
          title: "\u201CPrint Is Totally Dead LOL\u201D \u2014 Uncredited Forum Post",
          authorAndDate: "Posted by @skater99, No Date, No Sources Listed",
          type: "Unverified Blog",
          excerpt: "\u201CPretty sure like 99% of kids toss paper zines in the trash immediately lol.\u201D"
        },
        {
          id: "SRC-3",
          label: "Direct Interview",
          title: "Recorded Interview with Principal Rosa Alvarez",
          authorAndDate: "Conducted by Maya Lin, Nov. 4, 2025 (Transcript p. 2)",
          type: "Primary Source",
          excerpt: "Exact quote: \u201CStudent journalism teaches young writers to verify before they amplify.\u201D"
        },
        {
          id: "SRC-4",
          label: "Facilities Log",
          title: "Oakridge Facilities & Science Dept. Rooftop Thermal Log",
          authorAndDate: "Dr. Kenji Sato, Facilities Engineer, Sept. 2025",
          type: "Facilities Log",
          excerpt: "Mean afternoon roof surface temperature under planter beds was 3.5\xB0F cooler than bare membrane."
        }
      ],
      challenges: [
        {
          id: "cit-q1",
          skillLabel: "Primary Source Matching",
          focusSegmentId: "cit-1",
          prompt: "Which source card credibly verifies Claim A (\u201C42% of eighth-graders read print magazines monthly\u201D)?",
          options: [
            "SRC-1 \u2014 Oakridge Library Annual Media Readership Survey (primary data with sample size n = 240)",
            "SRC-2 \u2014 @skater99\u2019s forum post",
            "SRC-3 \u2014 Principal Alvarez\u2019s interview transcript",
            "SRC-4 \u2014 Rooftop Thermal Log"
          ],
          correctIndex: 0,
          correctFeedback: "Verified! SRC-1 is a dated primary survey conducted by the school library with a documented sample size.",
          wrongFeedback: "Check the Source-Card Drawer on the left. Which card directly reports the 42% Grade 8 print readership statistic?"
        },
        {
          id: "cit-q2",
          skillLabel: "Spotting Unreliable Citations",
          focusSegmentId: "cit-2",
          prompt: "Why must the Fact-Check Desk reject Claim B and its source (SRC-2)?",
          options: [
            "Because online articles can never be cited in student journalism",
            "Because SRC-2 is an anonymous, undated forum post offering an exaggerated guess with zero evidence",
            "Because the percentage is an odd number instead of an even number",
            "Because it was not written by the school facilities engineer"
          ],
          correctIndex: 1,
          correctFeedback: 'Good catch! Anonymous authorship, missing publication date, and unverified hyperbole ("Pretty sure like 99%") fail basic credibility checks.',
          wrongFeedback: 'Inspect SRC-2 closely: who wrote it, when was it published, and what evidence backs up the "99%" figure?'
        },
        {
          id: "cit-q3",
          skillLabel: "Proper MLA Attribution",
          focusSegmentId: "cit-3",
          prompt: "Which citation properly formats and attributes Principal Alvarez\u2019s direct quote from SRC-3?",
          options: [
            "Principal Rosa Alvarez explained that \u201Cstudent journalism teaches young writers to verify before they amplify\u201D (Alvarez).",
            "\u201CStudent journalism teaches young writers to verify before they amplify\u201D \u2014 some principal, sometime.",
            "Alvarez said journalism teaches kids to verify stuff (SRC-2).",
            "Principal Alvarez noted, \u201CStudent journalism teaches young writers to verify before they amplify.\u201D (www.google.com)."
          ],
          correctIndex: 0,
          correctFeedback: "Publication-ready! It integrates the exact quotation smoothly, names the speaker accurately, and closes with a clean parenthetical citation.",
          wrongFeedback: "Check for exact quotation marks, accurate attribution to the speaker, and a clean MLA parenthetical reference (no vague labels or search-engine URLs)."
        },
        {
          id: "cit-q4",
          skillLabel: "Cross-Checking Numerical Data",
          focusSegmentId: "cit-4",
          prompt: "Compare Claim D against SRC-4 (Facilities Thermal Log). What error must be corrected before print?",
          options: [
            "No error \u2014 35\xB0F matches the thermal log exactly.",
            "The decimal point was dropped: the actual cooling drop is 3.5\xB0F, not 35\xB0F.",
            "The garden actually warmed the roof by 3.5\xB0F.",
            "The measurements were taken at midnight instead of afternoon."
          ],
          correctIndex: 1,
          correctFeedback: "Fact-check saved the issue! Catching a missing decimal (3.5\xB0F vs. 35\xB0F) is classic newsroom precision.",
          wrongFeedback: 'Compare the number in Claim D ("35\xB0F") with the exact number recorded in SRC-4.'
        }
      ]
    }
  };
  var SPREAD_SLOTS = [
    {
      slotDeskId: "literary",
      pageSide: "left",
      slotNumber: 1,
      label: "Page 2 \xB7 Literary Spotlight",
      hint: "Place the approved Literary Fiction feature here"
    },
    {
      slotDeskId: "oped",
      pageSide: "left",
      slotNumber: 2,
      label: "Page 2 \xB7 Voices & Debate",
      hint: "Place the audited Op-Ed column here"
    },
    {
      slotDeskId: "syntax",
      pageSide: "right",
      slotNumber: 3,
      label: "Page 3 \xB7 Campus Science",
      hint: "Place the revised Science Feature here"
    },
    {
      slotDeskId: "citations",
      pageSide: "right",
      slotNumber: 4,
      label: "Page 3 \xB7 Sources & Masthead",
      hint: "Place the Fact-Check & Citations ledger here"
    }
  ];

  // src/state/gameStore.ts
  var DEADLINE_SECONDS = 45;
  function createInitialDeskProgress() {
    return {
      literary: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 },
      oped: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 },
      syntax: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 },
      citations: { completed: false, currentIndex: 0, solvedIds: [], firstTryCorrect: 0, attempts: 0 }
    };
  }
  var GameStore = class extends eventemitter3_default {
    state;
    questionTriedWrong = /* @__PURE__ */ new Set();
    lastTickSecond = DEADLINE_SECONDS;
    onTickCallback;
    constructor(initialMuted = false) {
      super();
      this.state = this.buildFreshState(initialMuted);
    }
    setOnTick(cb) {
      this.onTickCallback = cb;
    }
    buildFreshState(muted) {
      return {
        screen: "title",
        phase: "title",
        score: 0,
        lives: 4,
        activeDesk: null,
        approvedDesks: [],
        deskProgress: createInitialDeskProgress(),
        deadlineRemaining: DEADLINE_SECONDS,
        deadlineTotal: DEADLINE_SECONDS,
        placedSlots: {},
        selectedProof: null,
        publishedPage: 0,
        accuracy: 100,
        deadlineBonus: 0,
        rankTitle: "Editor-in-Chief",
        muted,
        player: {
          role: "Editor-in-Chief",
          desksCompleted: 0,
          totalDesks: DESK_ORDER.length
        }
      };
    }
    reset() {
      const muted = this.state.muted;
      this.questionTriedWrong.clear();
      this.lastTickSecond = DEADLINE_SECONDS;
      this.state = this.buildFreshState(muted);
      this.state.screen = "playing";
      this.state.phase = "hub";
      this.emit("change", this.state);
    }
    enterNewsroom() {
      if (this.state.phase !== "title") return;
      this.state.screen = "playing";
      this.state.phase = "hub";
      this.emit("change", this.state);
    }
    openDesk(deskId) {
      if (this.state.phase !== "hub" && this.state.phase !== "desk") return;
      this.state.activeDesk = deskId;
      this.state.phase = "desk";
      this.state.screen = "playing";
      this.emit("change", this.state);
    }
    closeDesk() {
      if (this.state.phase !== "desk") return;
      this.state.activeDesk = null;
      this.state.phase = "hub";
      this.emit("change", this.state);
    }
    submitAnswer(deskId, optionIndex) {
      const config = DESK_CONFIGS[deskId];
      const prog = this.state.deskProgress[deskId];
      const challenge = config.challenges[prog.currentIndex];
      if (!challenge) {
        return { correct: true, feedback: "", deskJustCompleted: false };
      }
      prog.attempts += 1;
      const isCorrect = optionIndex === challenge.correctIndex;
      if (isCorrect) {
        if (!prog.solvedIds.includes(challenge.id)) {
          prog.solvedIds.push(challenge.id);
          const firstTry = !this.questionTriedWrong.has(challenge.id);
          if (firstTry) {
            prog.firstTryCorrect += 1;
            this.state.score += 100;
          } else {
            this.state.score += 60;
          }
        }
        this.recomputeAccuracy();
        const allSolved = prog.solvedIds.length >= config.challenges.length;
        if (allSolved && !prog.completed) {
          prog.completed = true;
          if (!this.state.approvedDesks.includes(deskId)) {
            this.state.approvedDesks.push(deskId);
            this.state.score += 150;
          }
          this.state.player.desksCompleted = this.state.approvedDesks.length;
          this.emit("deskApproved", deskId);
        }
        this.emit("change", this.state);
        return {
          correct: true,
          feedback: challenge.correctFeedback,
          deskJustCompleted: allSolved
        };
      } else {
        this.questionTriedWrong.add(challenge.id);
        this.recomputeAccuracy();
        this.emit("change", this.state);
        return {
          correct: false,
          feedback: challenge.wrongFeedback,
          deskJustCompleted: false
        };
      }
    }
    advanceDeskQuestion(deskId) {
      const config = DESK_CONFIGS[deskId];
      const prog = this.state.deskProgress[deskId];
      if (prog.currentIndex < config.challenges.length - 1) {
        prog.currentIndex += 1;
        this.emit("change", this.state);
      }
    }
    allDesksApproved() {
      return this.state.approvedDesks.length >= DESK_ORDER.length;
    }
    startDeadlineRush() {
      if (!this.allDesksApproved()) return;
      this.state.activeDesk = null;
      this.state.phase = "deadline";
      this.state.screen = "playing";
      this.state.deadlineRemaining = DEADLINE_SECONDS;
      this.lastTickSecond = DEADLINE_SECONDS;
      this.state.placedSlots = {};
      this.state.selectedProof = null;
      this.emit("change", this.state);
    }
    selectProof(deskId) {
      if (this.state.phase !== "deadline") return;
      if (this.state.placedSlots[deskId]) return;
      this.state.selectedProof = this.state.selectedProof === deskId ? null : deskId;
      this.emit("change", this.state);
    }
    placeProofInSlot(slotDeskId, proofDeskId) {
      if (this.state.phase !== "deadline") return false;
      const chosen = proofDeskId ?? this.state.selectedProof;
      if (!chosen) return false;
      if (this.state.placedSlots[slotDeskId]) return false;
      if (chosen === slotDeskId) {
        this.state.placedSlots[slotDeskId] = chosen;
        this.state.selectedProof = null;
        this.state.score += 125;
        this.emit("slotPlaced", slotDeskId);
        this.emit("change", this.state);
        return true;
      } else {
        this.state.deadlineRemaining = Math.max(0, this.state.deadlineRemaining - 2);
        this.emit("change", this.state);
        return false;
      }
    }
    allSlotsPlaced() {
      return DESK_ORDER.every((id) => Boolean(this.state.placedSlots[id]));
    }
    tick(dtSeconds) {
      if (this.state.phase !== "deadline") return;
      if (this.allSlotsPlaced()) return;
      this.state.deadlineRemaining = Math.max(0, this.state.deadlineRemaining - dtSeconds);
      const wholeSec = Math.ceil(this.state.deadlineRemaining);
      if (wholeSec < this.lastTickSecond) {
        this.lastTickSecond = wholeSec;
        if (wholeSec <= 10 && wholeSec > 0) {
          this.onTickCallback?.();
        }
        this.emit("change", this.state);
      }
    }
    publishIssue() {
      if (!this.allSlotsPlaced()) return;
      const bonus = Math.round(this.state.deadlineRemaining * 10);
      this.state.deadlineBonus = bonus;
      this.state.score += bonus;
      this.recomputeAccuracy();
      this.state.rankTitle = this.computeRank(this.state.accuracy, this.state.deadlineRemaining);
      this.state.phase = "published";
      this.state.screen = "gameover";
      this.state.publishedPage = 0;
      this.emit("published", this.state);
      this.emit("change", this.state);
    }
    setPublishedPage(pageIndex) {
      const clamped = Math.max(0, Math.min(3, pageIndex));
      if (clamped !== this.state.publishedPage) {
        this.state.publishedPage = clamped;
        this.emit("change", this.state);
      }
    }
    setMuted(muted) {
      this.state.muted = muted;
      this.emit("change", this.state);
    }
    recomputeAccuracy() {
      let solved = 0;
      let firstTry = 0;
      for (const id of DESK_ORDER) {
        const p = this.state.deskProgress[id];
        solved += p.solvedIds.length;
        firstTry += p.firstTryCorrect;
      }
      this.state.accuracy = solved > 0 ? Math.round(firstTry / solved * 100) : 100;
    }
    computeRank(accuracy, timeLeft) {
      if (accuracy >= 90 && timeLeft >= 15) return "Pulitzer-Bound Editor-in-Chief";
      if (accuracy >= 80) return "Star Managing Editor";
      if (accuracy >= 65) return "Senior Copy Chief";
      return "Rising Newsroom Editor";
    }
  };

  // src/scenes/NewsroomScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var NewsroomScene = class extends import_phaser.default.Scene {
    store;
    sfx;
    bg;
    vignette;
    tableContainer;
    tableGlow;
    tableSprite;
    tableStatusText;
    tableSlotCards = {};
    deskNodes = {};
    dustMotes = [];
    elapsed = 0;
    storeListener;
    approvedListener;
    resizeHandler;
    constructor() {
      super({ key: "NewsroomScene" });
    }
    setDependencies(store, sfx) {
      this.store = store;
      this.sfx = sfx;
    }
    preload() {
      this.load.image("newsroom_floor", "assets/backgrounds/newsroom_floor.png");
      this.load.image("desk_literary", "assets/sprites/desk_literary.png");
      this.load.image("desk_oped", "assets/sprites/desk_oped.png");
      this.load.image("desk_syntax", "assets/sprites/desk_syntax.png");
      this.load.image("desk_citations", "assets/sprites/desk_citations.png");
      this.load.image("layout_table", "assets/sprites/layout_table.png");
    }
    create() {
      this.elapsed = 0;
      this.dustMotes = [];
      this.deskNodes = {};
      this.tableSlotCards = {};
      this.bg = this.add.image(0, 0, "newsroom_floor").setOrigin(0.5, 0.5).setDepth(0);
      this.vignette = this.add.graphics().setDepth(1);
      this.createLayoutTable();
      for (const id of DESK_ORDER) {
        this.createDeskNode(id);
      }
      for (let i = 0; i < 22; i++) {
        const arc = this.add.circle(
          import_phaser.default.Math.Between(40, Math.max(120, this.scale.width - 40)),
          import_phaser.default.Math.Between(60, Math.max(140, this.scale.height - 60)),
          import_phaser.default.Math.FloatBetween(1.4, 3.2),
          16774877,
          0.35
        ).setDepth(25);
        this.dustMotes.push({
          gfx: arc,
          vx: import_phaser.default.Math.FloatBetween(-8, 12),
          vy: import_phaser.default.Math.FloatBetween(-10, -3),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.18, 0.48),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.layoutWorld(this.scale.width, this.scale.height);
      if (this.store) {
        this.syncFromState(this.store.state);
        this.storeListener = (state) => this.syncFromState(state);
        this.approvedListener = (deskId) => this.celebrateDeskApproval(deskId);
        this.store.on("change", this.storeListener);
        this.store.on("deskApproved", this.approvedListener);
      }
      this.resizeHandler = (gameSize) => {
        this.layoutWorld(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        if (this.store && this.storeListener) {
          this.store.off("change", this.storeListener);
        }
        if (this.store && this.approvedListener) {
          this.store.off("deskApproved", this.approvedListener);
        }
      });
    }
    createLayoutTable() {
      this.tableContainer = this.add.container(0, 0).setDepth(10);
      this.tableGlow = this.add.circle(0, 68, 175, 16096779, 0.14);
      this.tableSprite = this.add.image(0, 0, "layout_table").setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      this.tableContainer.add([this.tableGlow, this.tableSprite]);
      const slotOffsets = {
        literary: { x: -56, y: 12 },
        oped: { x: -56, y: 54 },
        syntax: { x: 52, y: 12 },
        citations: { x: 52, y: 54 }
      };
      for (const id of DESK_ORDER) {
        const cfg = DESK_CONFIGS[id];
        const pos = slotOffsets[id];
        const card = this.add.container(pos.x, pos.y);
        const rect = this.add.graphics();
        rect.fillStyle(16776696, 0.96);
        rect.lineStyle(2.5, cfg.accentInt, 1);
        rect.fillRoundedRect(-44, -17, 88, 34, 4);
        rect.strokeRoundedRect(-44, -17, 88, 34, 4);
        rect.fillStyle(cfg.accentInt, 0.9);
        rect.fillRect(-38, -12, 46, 5);
        rect.fillStyle(7893356, 0.55);
        rect.fillRect(-38, -2, 74, 3);
        rect.fillRect(-38, 4, 62, 3);
        rect.fillRect(-38, 10, 50, 3);
        const label = this.add.text(26, -10, cfg.shortLabel, {
          fontFamily: "monospace",
          fontSize: "9px",
          fontStyle: "bold",
          color: cfg.accentHex
        }).setOrigin(0.5, 0.5);
        card.add([rect, label]);
        card.setVisible(false);
        this.tableContainer.add(card);
        this.tableSlotCards[id] = card;
      }
      const plateBg = this.add.graphics();
      plateBg.fillStyle(1841431, 0.94);
      plateBg.lineStyle(2, 14251782, 0.95);
      plateBg.fillRoundedRect(-158, 198, 316, 38, 6);
      plateBg.strokeRoundedRect(-158, 198, 316, 38, 6);
      this.tableStatusText = this.add.text(0, 217, "LIVE PRINT PREVIEW \xB7 0/4", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#FAF6EE"
      }).setOrigin(0.5, 0.5);
      this.tableContainer.add([plateBg, this.tableStatusText]);
      this.tableSprite.on("pointerover", () => {
        if (this.store?.state.phase !== "hub") return;
        this.tweens.add({
          targets: this.tableSprite,
          scaleX: 1.04,
          scaleY: 1.04,
          duration: 140,
          ease: "Quad.easeOut"
        });
      });
      this.tableSprite.on("pointerout", () => {
        this.tweens.add({
          targets: this.tableSprite,
          scaleX: 1,
          scaleY: 1,
          duration: 140,
          ease: "Quad.easeOut"
        });
      });
      this.tableSprite.on("pointerdown", () => {
        if (!this.store || this.store.state.phase !== "hub") return;
        void this.sfx?.unlockAndStart();
        if (this.store.allDesksApproved()) {
          this.sfx?.play("page_flip");
          this.store.startDeadlineRush();
        } else {
          this.sfx?.play("click");
          this.tweens.add({
            targets: this.tableContainer,
            y: this.tableContainer.y - 6,
            duration: 100,
            yoyo: true
          });
        }
      });
    }
    createDeskNode(id) {
      const cfg = DESK_CONFIGS[id];
      const container = this.add.container(0, 0).setDepth(12);
      const glow = this.add.circle(0, 74, 146, cfg.accentInt, 0.22);
      const sprite = this.add.image(0, 0, cfg.spriteKey).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      const badgeBg = this.add.graphics();
      this.drawBadgeBg(badgeBg, cfg.accentInt, false);
      const badgeTitle = this.add.text(0, 210, cfg.name.toUpperCase(), {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#1C1917"
      }).setOrigin(0.5, 0.5);
      const badgeStatus = this.add.text(0, 231, cfg.roleSubtitle, {
        fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
        fontSize: "11px",
        fontStyle: "600",
        color: "#57534E"
      }).setOrigin(0.5, 0.5);
      const seal = this.add.container(84, -18).setVisible(false);
      const sealBg = this.add.graphics();
      sealBg.fillStyle(14482663, 0.96);
      sealBg.lineStyle(3, 1409085, 1);
      sealBg.fillRoundedRect(-54, -16, 108, 32, 5);
      sealBg.strokeRoundedRect(-54, -16, 108, 32, 5);
      const sealTxt = this.add.text(0, 0, "APPROVED \u2713", {
        fontFamily: "monospace",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#15803D"
      }).setOrigin(0.5, 0.5);
      seal.add([sealBg, sealTxt]);
      seal.setAngle(-8);
      container.add([glow, sprite, badgeBg, badgeTitle, badgeStatus, seal]);
      const node = {
        id,
        container,
        sprite,
        glow,
        badgeBg,
        badgeTitle,
        badgeStatus,
        seal,
        baseScale: 1,
        hovered: false
      };
      this.deskNodes[id] = node;
      sprite.on("pointerover", () => {
        if (this.store?.state.phase !== "hub") return;
        node.hovered = true;
        this.tweens.add({
          targets: sprite,
          scaleX: 1.06,
          scaleY: 1.06,
          y: -6,
          duration: 150,
          ease: "Quad.easeOut"
        });
      });
      sprite.on("pointerout", () => {
        node.hovered = false;
        this.tweens.add({
          targets: sprite,
          scaleX: 1,
          scaleY: 1,
          y: 0,
          duration: 150,
          ease: "Quad.easeOut"
        });
      });
      sprite.on("pointerdown", () => {
        if (!this.store || this.store.state.phase !== "hub") return;
        void this.sfx?.unlockAndStart();
        this.sfx?.play("click");
        this.store.openDesk(id);
      });
    }
    drawBadgeBg(g, accentInt, approved) {
      g.clear();
      g.fillStyle(approved ? 15793652 : 16447214, 0.96);
      g.lineStyle(2, approved ? 1409085 : 1841431, 1);
      g.fillRoundedRect(-142, 194, 284, 50, 6);
      g.strokeRoundedRect(-142, 194, 284, 50, 6);
      g.fillStyle(approved ? 1409085 : accentInt, 1);
      g.fillRect(-142, 194, 284, 5);
    }
    layoutWorld(width, height) {
      if (!this.bg || !this.tableContainer) return;
      const bgTex = this.textures.get("newsroom_floor").getSourceImage();
      const bgW = bgTex?.width || 2048;
      const bgH = bgTex?.height || 1024;
      const coverScale = Math.max(width / bgW, height / bgH);
      this.bg.setPosition(width / 2, height / 2).setScale(coverScale);
      this.vignette.clear();
      this.vignette.fillStyle(1841431, 0.16);
      this.vignette.fillRect(0, 0, width, height);
      const safeTop = Math.max(66, height * 0.11);
      const safeBottom = Math.max(54, height * 0.09);
      const usableH = Math.max(220, height - safeTop - safeBottom);
      const centerY = safeTop + usableH * 0.45;
      const centerX = width * 0.5;
      const refScale = Math.min(width / 1280, usableH / 600);
      const deskScale = import_phaser.default.Math.Clamp(refScale * 0.58, 0.32, 0.68);
      const tableScale = import_phaser.default.Math.Clamp(refScale * 0.7, 0.38, 0.82);
      this.tableContainer.setPosition(centerX, centerY).setScale(tableScale);
      const dx = Math.min(width * 0.31, 410 * refScale + 65);
      const dy = Math.min(usableH * 0.27, 152 * refScale + 20);
      const positions = {
        literary: { x: centerX - dx, y: centerY - dy },
        oped: { x: centerX + dx, y: centerY - dy },
        syntax: { x: centerX - dx, y: centerY + dy * 0.92 },
        citations: { x: centerX + dx, y: centerY + dy * 0.92 }
      };
      for (const id of DESK_ORDER) {
        const node = this.deskNodes[id];
        if (!node) continue;
        node.baseScale = deskScale;
        node.container.setPosition(positions[id].x, positions[id].y).setScale(deskScale);
      }
    }
    syncFromState(state) {
      if (!this.tableStatusText) return;
      const count = state.approvedDesks.length;
      if (count >= DESK_ORDER.length) {
        this.tableStatusText.setText("\u2605 READY \xB7 CLICK TO PUBLISH \u2605");
        this.tableStatusText.setColor("#FDE68A");
        this.tableGlow.setFillStyle(16096779, 0.36);
      } else {
        this.tableStatusText.setText(`LIVE PRINT PREVIEW \xB7 ${count}/4 APPROVED`);
        this.tableStatusText.setColor("#FAF6EE");
        this.tableGlow.setFillStyle(16096779, 0.14);
      }
      for (const id of DESK_ORDER) {
        const approved = state.approvedDesks.includes(id);
        const node = this.deskNodes[id];
        const cfg = DESK_CONFIGS[id];
        if (node) {
          node.seal.setVisible(approved);
          this.drawBadgeBg(node.badgeBg, cfg.accentInt, approved);
          const solved = state.deskProgress[id].solvedIds.length;
          const total = cfg.challenges.length;
          node.badgeStatus.setText(
            approved ? "Approved for Print \xB7 Click to Review" : `${cfg.roleSubtitle} (${solved}/${total})`
          );
        }
        const card = this.tableSlotCards[id];
        if (card) {
          card.setVisible(approved);
        }
      }
    }
    celebrateDeskApproval(deskId) {
      const card = this.tableSlotCards[deskId];
      if (card) {
        card.setVisible(true);
        card.setScale(0.2);
        card.setAlpha(0);
        this.tweens.add({
          targets: card,
          scaleX: 1,
          scaleY: 1,
          alpha: 1,
          duration: 420,
          ease: "Back.easeOut"
        });
      }
      const node = this.deskNodes[deskId];
      if (node) {
        node.seal.setVisible(true);
        node.seal.setScale(2);
        this.tweens.add({
          targets: node.seal,
          scaleX: 1,
          scaleY: 1,
          duration: 340,
          ease: "Back.easeOut"
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta, 50) / 1e3;
      this.elapsed += dt;
      this.store?.tick(dt);
      const readyToPublish = this.store?.allDesksApproved() ?? false;
      if (this.tableGlow) {
        const base = readyToPublish ? 0.34 : 0.14;
        const amp = readyToPublish ? 0.14 : 0.05;
        this.tableGlow.setAlpha(base + Math.sin(this.elapsed * (readyToPublish ? 4.2 : 1.8)) * amp);
        const s = 1 + Math.sin(this.elapsed * (readyToPublish ? 3.4 : 1.4)) * 0.04;
        this.tableGlow.setScale(s);
      }
      DESK_ORDER.forEach((id, idx) => {
        const node = this.deskNodes[id];
        if (!node) return;
        const approved = this.store?.state.approvedDesks.includes(id) ?? false;
        const pulse = Math.sin(this.elapsed * 2.1 + idx * 1.4);
        const baseAlpha = approved ? 0.12 : node.hovered ? 0.38 : 0.22;
        node.glow.setAlpha(baseAlpha + pulse * 0.06);
        node.glow.setScale(1 + pulse * 0.04);
      });
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.dustMotes) {
        m.gfx.x += m.vx * dt;
        m.gfx.y += m.vy * dt;
        m.gfx.setAlpha(m.baseAlpha + Math.sin(this.elapsed * 1.8 + m.phase) * 0.14);
        if (m.gfx.y < -10) m.gfx.y = h + 10;
        if (m.gfx.x < -10) m.gfx.x = w + 10;
        if (m.gfx.x > w + 10) m.gfx.x = -10;
      }
    }
  };

  // src/ui/OverlayController.ts
  var OverlayController = class {
    root;
    store;
    sfx;
    // Per-question transient UI state inside Desk panel
    lastFeedback = null;
    showingStampForDesk = null;
    wrongSlotShake = null;
    constructor(root, store, sfx) {
      this.root = root;
      this.store = store;
      this.sfx = sfx;
      this.store.on("change", (state) => {
        this.render(state);
      });
      this.render(this.store.state);
    }
    clearTransient() {
      this.lastFeedback = null;
      this.showingStampForDesk = null;
      this.wrongSlotShake = null;
    }
    render(state) {
      this.root.innerHTML = "";
      if (state.phase === "title") {
        this.renderTitle(state);
        return;
      }
      if (state.phase === "hub") {
        this.renderTopHud(state);
      }
      if (state.phase === "hub") {
        const hint = document.createElement("div");
        hint.className = "bottom-hint";
        hint.textContent = this.store.allDesksApproved() ? 'All 4 desks approved! Click the glowing central Layout Table or "Go to Layout" to begin Deadline Rush.' : "Click any glowing editorial desk to edit its story and unlock its slot on the Live Print Preview.";
        this.root.appendChild(hint);
      } else if (state.phase === "desk" && state.activeDesk) {
        this.renderDeskModal(state, state.activeDesk);
      } else if (state.phase === "deadline") {
        this.renderDeadlineRush(state);
      } else if (state.phase === "published") {
        this.renderPublishedIssue(state);
      }
    }
    renderTitle(_state) {
      const backdrop = document.createElement("div");
      backdrop.className = "title-backdrop";
      const card = document.createElement("div");
      card.className = "masthead-card";
      card.innerHTML = `
      <div class="masthead-kicker">THE MERIDIAN \xB7 GRADE 8 ELA CAPSTONE</div>
      <h1 class="masthead-title">Newsroom: Special Issue</h1>
      <p class="masthead-subtitle">
        You are Editor-in-Chief. Rotate across four editorial desks, stamp every article
        publication-ready, and beat the Deadline Rush to print the award-winning issue.
      </p>
      <div class="desk-preview-strip">
        <div class="desk-preview-pill" style="--accent: #D97706">
          <strong>1. Literary Desk</strong>
          <span>Close reading, symbolism &amp; theme</span>
        </div>
        <div class="desk-preview-pill" style="--accent: #E11D48">
          <strong>2. Op-Ed Audit</strong>
          <span>Fallacies &amp; fact vs. opinion</span>
        </div>
        <div class="desk-preview-pill" style="--accent: #0D9488">
          <strong>3. Copy &amp; Syntax</strong>
          <span>Active voice, modifiers &amp; craft</span>
        </div>
        <div class="desk-preview-pill" style="--accent: #4F46E5">
          <strong>4. Fact-Check</strong>
          <span>Primary sources &amp; citations</span>
        </div>
      </div>
    `;
      const startBtn = document.createElement("button");
      startBtn.type = "button";
      startBtn.className = "primary-cta";
      startBtn.textContent = "Enter Newsroom";
      startBtn.addEventListener("click", () => {
        void this.sfx.unlockAndStart();
        this.sfx.play("click");
        this.store.enterNewsroom();
      });
      card.appendChild(startBtn);
      backdrop.appendChild(card);
      this.root.appendChild(backdrop);
    }
    renderTopHud(state) {
      const bar = document.createElement("div");
      bar.className = "top-hud";
      const leftGroup = document.createElement("div");
      leftGroup.className = "hud-group";
      const brand = document.createElement("div");
      brand.className = "hud-brand";
      brand.textContent = "THE MERIDIAN";
      leftGroup.appendChild(brand);
      const chips = document.createElement("div");
      chips.className = "hud-desk-chips";
      for (const id of DESK_ORDER) {
        const cfg = DESK_CONFIGS[id];
        const approved = state.approvedDesks.includes(id);
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `hud-chip ${approved ? "approved" : ""}`;
        chip.style.setProperty("--chip-color", cfg.accentHex);
        chip.title = `Open ${cfg.name}`;
        chip.innerHTML = `<span class="dot"></span><span>${cfg.shortLabel}${approved ? " \u2713" : ""}</span>`;
        chip.addEventListener("click", () => {
          void this.sfx.unlockAndStart();
          this.sfx.play("click");
          this.clearTransient();
          this.store.openDesk(id);
        });
        chips.appendChild(chip);
      }
      leftGroup.appendChild(chips);
      const rightGroup = document.createElement("div");
      rightGroup.className = "hud-group";
      rightGroup.innerHTML = `
      <div class="hud-stat">
        <span class="hud-stat-label">Accuracy</span>
        <span class="hud-stat-val">${state.accuracy}%</span>
      </div>
      <div class="hud-stat">
        <span class="hud-stat-label">Score</span>
        <span class="hud-stat-val">${state.score}</span>
      </div>
    `;
      if (this.store.allDesksApproved()) {
        const layoutBtn = document.createElement("button");
        layoutBtn.type = "button";
        layoutBtn.className = "hud-btn publish-ready";
        layoutBtn.textContent = "Go to Layout \u2192";
        layoutBtn.addEventListener("click", () => {
          void this.sfx.unlockAndStart();
          this.sfx.play("page_flip");
          this.clearTransient();
          this.store.startDeadlineRush();
        });
        rightGroup.appendChild(layoutBtn);
      }
      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.className = "hud-btn";
      muteBtn.setAttribute("aria-label", state.muted ? "Unmute audio" : "Mute audio");
      muteBtn.textContent = state.muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
      muteBtn.addEventListener("click", () => {
        void this.sfx.unlockAndStart();
        const nextMuted = this.sfx.toggleMute();
        this.store.setMuted(nextMuted);
      });
      rightGroup.appendChild(muteBtn);
      bar.appendChild(leftGroup);
      bar.appendChild(rightGroup);
      this.root.appendChild(bar);
    }
    renderDeskModal(state, deskId) {
      const cfg = DESK_CONFIGS[deskId];
      const prog = state.deskProgress[deskId];
      const challenge = cfg.challenges[prog.currentIndex];
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      const panel = document.createElement("div");
      panel.className = "desk-panel";
      panel.style.setProperty("--desk-accent", cfg.accentHex);
      const header = document.createElement("div");
      header.className = "desk-header";
      header.innerHTML = `
      <div class="desk-header-left">
        <span class="desk-tag">${cfg.shortLabel} DESK</span>
        <div class="desk-title-wrap">
          <h2>${cfg.name}</h2>
          <p>${cfg.roleSubtitle}</p>
        </div>
      </div>
      <div class="desk-header-right">
        <span class="step-badge">Task ${Math.min(prog.currentIndex + 1, cfg.challenges.length)} / ${cfg.challenges.length}</span>
      </div>
    `;
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "close-btn";
      closeBtn.textContent = "\u2190 Newsroom";
      closeBtn.addEventListener("click", () => {
        this.sfx.play("click");
        this.clearTransient();
        this.store.closeDesk();
      });
      header.querySelector(".desk-header-right")?.appendChild(closeBtn);
      panel.appendChild(header);
      const body = document.createElement("div");
      body.className = "desk-body";
      const passagePane = document.createElement("div");
      passagePane.className = "passage-pane";
      const passageHtmlParts = [
        `<div class="article-kicker">${cfg.articleKicker}</div>`,
        `<h3 class="article-headline">${cfg.articleHeadline}</h3>`,
        `<div class="article-byline">${cfg.articleByline}</div>`,
        `<div class="passage-text">`
      ];
      for (const para of cfg.paragraphs) {
        passageHtmlParts.push("<p>");
        for (const seg of para.segments) {
          const isFocus = Boolean(seg.id && challenge?.focusSegmentId === seg.id);
          const solvedChallengeForSeg = seg.id ? cfg.challenges.find((c) => c.focusSegmentId === seg.id && prog.solvedIds.includes(c.id)) : void 0;
          if (seg.isRough && solvedChallengeForSeg && seg.revisedText) {
            passageHtmlParts.push(
              `<span class="hl-span revised-ok">${this.escapeHtml(seg.revisedText)}</span>`
            );
          } else if (seg.id) {
            const classes = ["hl-span"];
            if (isFocus) classes.push("active-focus");
            else if (seg.isRough) classes.push("draft-rough");
            passageHtmlParts.push(
              `<span class="${classes.join(" ")}">${this.escapeHtml(seg.text)}</span>`
            );
          } else {
            passageHtmlParts.push(this.escapeHtml(seg.text));
          }
        }
        passageHtmlParts.push("</p>");
      }
      passageHtmlParts.push("</div>");
      if (cfg.sourceCards && cfg.sourceCards.length > 0) {
        passageHtmlParts.push(
          `<div class="source-drawer-title"><span>SOURCE-CARD DRAWER</span><span>4 FILED CARDS</span></div>`
        );
        passageHtmlParts.push('<div class="source-cards-grid">');
        for (const card of cfg.sourceCards) {
          passageHtmlParts.push(`
          <div class="source-card">
            <div class="source-card-head">
              <span class="source-card-id">${card.id} \xB7 ${card.label}</span>
              <span class="source-card-meta">${card.authorAndDate}</span>
            </div>
            <strong>${this.escapeHtml(card.title)}</strong>
            <div>${this.escapeHtml(card.excerpt)}</div>
          </div>
        `);
        }
        passageHtmlParts.push("</div>");
      }
      passagePane.innerHTML = passageHtmlParts.join("");
      body.appendChild(passagePane);
      const notebookPane = document.createElement("div");
      notebookPane.className = "notebook-pane";
      if (prog.completed && this.showingStampForDesk !== deskId) {
        notebookPane.innerHTML = `
        <span class="skill-pill">DESK APPROVED \u2713</span>
        <h3 class="challenge-prompt">${cfg.articleHeadline} is cleared for publication!</h3>
        <div class="feedback-box">
          <strong>Editorial Summary:</strong> ${this.escapeHtml(cfg.spreadSummary)}
        </div>
        <p style="font-size:14px; color:var(--ink-muted); margin:4px 0;">
          First-try accuracy on this desk: <strong>${prog.firstTryCorrect} / ${cfg.challenges.length}</strong>.
        </p>
      `;
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "primary-cta";
        backBtn.textContent = "Return to Newsroom";
        backBtn.addEventListener("click", () => {
          this.sfx.play("click");
          this.clearTransient();
          this.store.closeDesk();
        });
        const footer = document.createElement("div");
        footer.className = "notebook-footer";
        footer.appendChild(backBtn);
        notebookPane.appendChild(footer);
      } else if (challenge) {
        const skillPill = document.createElement("span");
        skillPill.className = "skill-pill";
        skillPill.textContent = challenge.skillLabel;
        notebookPane.appendChild(skillPill);
        const promptEl = document.createElement("h3");
        promptEl.className = "challenge-prompt";
        promptEl.textContent = challenge.prompt;
        notebookPane.appendChild(promptEl);
        const optionsList = document.createElement("div");
        optionsList.className = "options-list";
        const alreadySolvedThis = prog.solvedIds.includes(challenge.id);
        const letters = ["A", "B", "C", "D"];
        challenge.options.forEach((opt, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "option-btn";
          if (alreadySolvedThis && idx === challenge.correctIndex) {
            btn.classList.add("correct");
          } else if (this.lastFeedback && !this.lastFeedback.correct && this.lastFeedback.selectedIdx === idx) {
            btn.classList.add("wrong");
          }
          btn.disabled = alreadySolvedThis;
          btn.innerHTML = `<span class="option-key">${letters[idx]}</span><span>${this.escapeHtml(opt)}</span>`;
          btn.addEventListener("click", () => {
            void this.sfx.unlockAndStart();
            const res = this.store.submitAnswer(deskId, idx);
            this.lastFeedback = { correct: res.correct, text: res.feedback, selectedIdx: idx };
            if (res.correct) {
              if (res.deskJustCompleted) {
                this.showingStampForDesk = deskId;
                this.sfx.play("stamp");
              } else {
                this.sfx.play("correct");
              }
            } else {
              this.sfx.play("error");
            }
            this.render(this.store.state);
          });
          optionsList.appendChild(btn);
        });
        notebookPane.appendChild(optionsList);
        if (this.lastFeedback) {
          const fb = document.createElement("div");
          fb.className = `feedback-box ${this.lastFeedback.correct ? "" : "error"}`;
          fb.innerHTML = `<strong>${this.lastFeedback.correct ? "Editor\u2019s Note: " : "Try Again: "}</strong>${this.escapeHtml(this.lastFeedback.text)}`;
          notebookPane.appendChild(fb);
        }
        if (alreadySolvedThis && !prog.completed) {
          const footer = document.createElement("div");
          footer.className = "notebook-footer";
          const nextBtn = document.createElement("button");
          nextBtn.type = "button";
          nextBtn.className = "primary-cta";
          nextBtn.textContent = "Next Editorial Check \u2192";
          nextBtn.addEventListener("click", () => {
            this.sfx.play("click");
            this.lastFeedback = null;
            this.store.advanceDeskQuestion(deskId);
          });
          footer.appendChild(nextBtn);
          notebookPane.appendChild(footer);
        }
      }
      body.appendChild(notebookPane);
      panel.appendChild(body);
      if (this.showingStampForDesk === deskId) {
        const stampOv = document.createElement("div");
        stampOv.className = "stamp-overlay";
        stampOv.innerHTML = `
        <div class="approved-stamp-badge">APPROVED</div>
        <h3 style="font-family:var(--font-serif); font-size:24px; margin:0 0 8px;">
          ${this.escapeHtml(cfg.articleHeadline)} Cleared for Print!
        </h3>
        <p style="max-width:480px; color:var(--ink-muted); font-size:15px; margin:0 0 20px;">
          ${this.escapeHtml(cfg.spreadSummary)}
        </p>
      `;
        const continueBtn = document.createElement("button");
        continueBtn.type = "button";
        continueBtn.className = "primary-cta gold";
        continueBtn.textContent = this.store.allDesksApproved() ? "All 4 Approved! Return to Publish \u2192" : "Send Proof to Layout Table \u2192";
        continueBtn.addEventListener("click", () => {
          this.sfx.play("page_flip");
          this.clearTransient();
          this.store.closeDesk();
        });
        stampOv.appendChild(continueBtn);
        panel.appendChild(stampOv);
      }
      backdrop.appendChild(panel);
      this.root.appendChild(backdrop);
    }
    renderDeadlineRush(state) {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      const panel = document.createElement("div");
      panel.className = "deadline-panel";
      const secs = Math.ceil(state.deadlineRemaining);
      const urgent = secs <= 10 && !this.store.allSlotsPlaced();
      const header = document.createElement("div");
      header.className = "deadline-header";
      header.innerHTML = `
      <div>
        <div style="font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#FDE68A; font-weight:700;">
          FINAL LAYOUT \xB7 DEADLINE RUSH
        </div>
        <div style="font-family:var(--font-serif); font-size:21px; font-weight:700;">
          Assemble the Special Issue Spread Before Press Lock
        </div>
      </div>
      <div class="deadline-timer ${urgent ? "urgent" : ""}">
        ${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}
      </div>
    `;
      panel.appendChild(header);
      const body = document.createElement("div");
      body.className = "deadline-body";
      const tray = document.createElement("div");
      tray.className = "proof-tray";
      tray.innerHTML = `
      <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; color:var(--ink-muted);">
        APPROVED PROOFS (SELECT OR DRAG)
      </div>
    `;
      const proofDisplayOrder = ["syntax", "literary", "citations", "oped"];
      for (const id of proofDisplayOrder) {
        const cfg = DESK_CONFIGS[id];
        const isPlaced = Boolean(state.placedSlots[id]);
        const isSelected = state.selectedProof === id;
        const card = document.createElement("div");
        card.className = `proof-card ${isSelected ? "selected" : ""} ${isPlaced ? "placed" : ""}`;
        card.style.setProperty("--accent", cfg.accentHex);
        card.draggable = !isPlaced;
        card.innerHTML = `
        <div class="proof-card-tag">${cfg.articleKicker}</div>
        <h4>${this.escapeHtml(cfg.articleHeadline)}</h4>
        <p>${this.escapeHtml(cfg.spreadSlotBlurb)}</p>
      `;
        card.addEventListener("click", () => {
          if (isPlaced) return;
          this.sfx.play("click");
          this.store.selectProof(id);
        });
        card.addEventListener("dragstart", (ev) => {
          ev.dataTransfer?.setData("text/plain", id);
          if (state.selectedProof !== id) {
            this.store.selectProof(id);
          }
        });
        tray.appendChild(card);
      }
      body.appendChild(tray);
      const wrap = document.createElement("div");
      wrap.className = "spread-canvas-wrap";
      const board = document.createElement("div");
      board.className = "magazine-spread-board";
      const leftPage = document.createElement("div");
      leftPage.className = "spread-page";
      leftPage.innerHTML = `<div class="spread-folio"><span>THE MERIDIAN \xB7 SPECIAL ISSUE</span><span>PAGE 2</span></div>`;
      const rightPage = document.createElement("div");
      rightPage.className = "spread-page";
      rightPage.innerHTML = `<div class="spread-folio"><span>CAMPUS &amp; VERIFICATION</span><span>PAGE 3</span></div>`;
      for (const slot of SPREAD_SLOTS) {
        const filledId = state.placedSlots[slot.slotDeskId];
        const slotEl = document.createElement("div");
        slotEl.className = "spread-slot";
        if (filledId) {
          const cfg = DESK_CONFIGS[filledId];
          slotEl.classList.add("filled");
          slotEl.style.setProperty("--slot-accent", cfg.accentHex);
          slotEl.innerHTML = `
          <div style="font-size:10px; font-weight:700; letter-spacing:0.12em; color:${cfg.accentHex}; text-transform:uppercase;">
            ${cfg.articleKicker} \xB7 LOCKED \u2713
          </div>
          <div style="font-family:var(--font-serif); font-weight:700; font-size:18px; margin:3px 0 4px;">
            ${this.escapeHtml(cfg.articleHeadline)}
          </div>
          <div style="font-size:12.5px; color:var(--ink-muted); line-height:1.38;">
            ${this.escapeHtml(cfg.spreadSummary)}
          </div>
        `;
        } else {
          if (state.selectedProof) {
            slotEl.classList.add("highlight-target");
          }
          if (this.wrongSlotShake === slot.slotDeskId) {
            slotEl.classList.add("wrong-shake");
          }
          slotEl.innerHTML = `
          <div style="font-size:11px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:var(--ink-muted);">
            SLOT ${slot.slotNumber} \xB7 ${slot.label}
          </div>
          <div style="font-family:var(--font-serif); font-size:15px; color:var(--ink); margin-top:4px;">
            ${slot.hint}
          </div>
          <div style="font-size:11.5px; color:var(--ink-light); margin-top:6px;">
            ${state.selectedProof ? "Tap here to snap selected proof into place" : "Select a proof on the left, then tap its matching slot"}
          </div>
        `;
          const tryPlace = (incoming) => {
            const ok = this.store.placeProofInSlot(slot.slotDeskId, incoming);
            if (ok) {
              this.wrongSlotShake = null;
              this.sfx.play("page_flip");
            } else if (incoming || this.store.state.selectedProof) {
              this.wrongSlotShake = slot.slotDeskId;
              this.sfx.play("error");
              this.render(this.store.state);
              setTimeout(() => {
                this.wrongSlotShake = null;
              }, 380);
            }
          };
          slotEl.addEventListener("click", () => tryPlace());
          slotEl.addEventListener("dragover", (ev) => ev.preventDefault());
          slotEl.addEventListener("drop", (ev) => {
            ev.preventDefault();
            const dragged = ev.dataTransfer?.getData("text/plain");
            if (dragged) tryPlace(dragged);
          });
        }
        if (slot.pageSide === "left") {
          leftPage.appendChild(slotEl);
        } else {
          rightPage.appendChild(slotEl);
        }
      }
      board.appendChild(leftPage);
      board.appendChild(rightPage);
      wrap.appendChild(board);
      const publishBtn = document.createElement("button");
      publishBtn.type = "button";
      publishBtn.className = "primary-cta gold";
      publishBtn.disabled = !this.store.allSlotsPlaced();
      publishBtn.textContent = this.store.allSlotsPlaced() ? "GO TO PRINT! Publish Special Issue \u2192" : `Place All 4 Proofs (${Object.keys(state.placedSlots).length}/4)`;
      publishBtn.addEventListener("click", () => {
        if (!this.store.allSlotsPlaced()) return;
        this.sfx.play("publish");
        this.store.publishIssue();
      });
      wrap.appendChild(publishBtn);
      body.appendChild(wrap);
      panel.appendChild(body);
      backdrop.appendChild(panel);
      this.root.appendChild(backdrop);
    }
    renderPublishedIssue(state) {
      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop";
      const panel = document.createElement("div");
      panel.className = "published-panel";
      const pageLabels = [
        "Cover \xB7 Special Issue",
        "Spread 1 \xB7 Literary & Op-Ed",
        "Spread 2 \xB7 Science & Verification",
        "Editor-in-Chief Scorecard"
      ];
      const topbar = document.createElement("div");
      topbar.className = "published-topbar";
      topbar.innerHTML = `
      <div>
        <span style="font-size:11px; letter-spacing:0.14em; text-transform:uppercase; color:#FDE68A; font-weight:700;">
          HOT OFF THE PRESS
        </span>
        <div style="font-family:var(--font-serif); font-size:19px; font-weight:700;">
          THE MERIDIAN \u2014 ${pageLabels[state.publishedPage]}
        </div>
      </div>
      <span style="font-family:var(--font-mono); font-size:13px; color:#D6D3D1;">
        Page ${state.publishedPage + 1} / 4
      </span>
    `;
      panel.appendChild(topbar);
      const stage = document.createElement("div");
      stage.className = "magazine-stage";
      const sheet = document.createElement("div");
      sheet.className = "mag-sheet";
      if (state.publishedPage === 0) {
        sheet.innerHTML = `
        <div style="border-top:3px solid var(--ink); border-bottom:1px solid var(--rule); padding:6px 0; display:flex; justify-content:space-between; font-size:11px; font-weight:700; letter-spacing:0.14em; text-transform:uppercase; color:var(--ink-muted);">
          <span>OAKRIDGE MIDDLE SCHOOL PRESS</span>
          <span>SPECIAL CAPSTONE ISSUE</span>
          <span>VOL. VIII</span>
        </div>
        <div style="text-align:center; padding:18px 0 12px;">
          <h1 style="font-family:var(--font-serif); font-size:clamp(34px, 5vw, 54px); margin:0; letter-spacing:-0.02em; line-height:1;">
            THE MERIDIAN
          </h1>
          <p style="font-family:var(--font-serif); font-size:17px; color:var(--ink-muted); margin:6px 0 18px;">
            Edited &amp; Published by the Grade 8 Editor-in-Chief \xB7 All 4 Desks Verified
          </p>
        </div>
        <div class="mag-cover-grid">
          <div style="background:var(--paper-card); border:1.5px solid var(--ink); border-top:5px solid #D97706; padding:16px; border-radius:4px;">
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#D97706;">COVER FEATURE</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">The Glass Tide</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.5; margin:0; color:var(--ink-muted);">
              ${this.escapeHtml(DESK_CONFIGS.literary.spreadSummary)}
            </p>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div style="border-left:4px solid #E11D48; padding-left:10px;">
              <strong style="font-size:13px; display:block;">Voices &amp; Debate</strong>
              <span style="font-size:13px; color:var(--ink-muted);">Hallways Aren't Scroll Zones (Fallacy-Audited)</span>
            </div>
            <div style="border-left:4px solid #0D9488; padding-left:10px;">
              <strong style="font-size:13px; display:block;">Campus Science</strong>
              <span style="font-size:13px; color:var(--ink-muted);">Rooftop Pollinators Take Flight (Copy-Revised)</span>
            </div>
            <div style="border-left:4px solid #4F46E5; padding-left:10px;">
              <strong style="font-size:13px; display:block;">Fact-Check Ledger</strong>
              <span style="font-size:13px; color:var(--ink-muted);">100% Primary Source &amp; MLA Citation Verified</span>
            </div>
          </div>
        </div>
      `;
      } else if (state.publishedPage === 1) {
        sheet.innerHTML = `
        <div class="mag-spread-grid">
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#D97706;">PAGE 2 \xB7 FICTION SPOTLIGHT</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">The Glass Tide</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.55;">
              \u201CA broken dial feels kinder than a rising flood,\u201D Mara muttered, wiping salt from the glass face,
              \u201Cuntil the water reaches the doorstep.\u201D With two sharp turns of the wrench, she freed the jammed gear.
            </p>
            <div style="background:#FEF3C7; border-left:4px solid #D97706; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Literary Desk Note:</strong> Symbolism of the stalled tide-clock and Mara\u2019s choice of truth over denial verified.
            </div>
          </div>
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#E11D48;">PAGE 2 \xB7 VOICES &amp; DEBATE</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">Hallways Aren't Scroll Zones</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.55;">
              Attendance office records show hallway tardies rose 18% after phone rules were relaxed. Rather than
              extreme bans, our audited op-ed proposes balanced phone-free passing zones.
            </p>
            <div style="background:#FFE4E6; border-left:4px solid #E11D48; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Op-Ed Audit Seal:</strong> Strawman, ad hominem, and false dilemma claims flagged and corrected.
            </div>
          </div>
        </div>
      `;
      } else if (state.publishedPage === 2) {
        sheet.innerHTML = `
        <div class="mag-spread-grid">
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#0D9488;">PAGE 3 \xB7 CAMPUS SCIENCE</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">Rooftop Pollinators Take Flight</h2>
            <p style="font-family:var(--font-serif); font-size:14.5px; line-height:1.55;">
              Science club volunteers planted native milkweed on the roof. The seventh-graders watched the mason bees
              buzzing loudly over the solar panels. Although the first-season harvest was small, the cafeteria still
              served fresh mint tea.
            </p>
            <div style="background:#CCFBF1; border-left:4px solid #0D9488; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Copy Desk Seal:</strong> Active voice, modifier placement, subject-verb agreement, and syntax polished.
            </div>
          </div>
          <div>
            <div style="font-size:11px; font-weight:700; letter-spacing:0.12em; color:#4F46E5;">PAGE 3 \xB7 SOURCES &amp; MASTHEAD</div>
            <h2 style="font-family:var(--font-serif); font-size:24px; margin:4px 0 6px;">Verified Citations</h2>
            <ul style="font-size:13.5px; line-height:1.55; padding-left:18px; margin:8px 0;">
              <li>Oakridge Library Annual Media Survey (n = 240): 42% monthly print readership.</li>
              <li>Principal Rosa Alvarez interview: \u201Cverify before they amplify\u201D (Alvarez).</li>
              <li>Facilities Thermal Log: Confirmed 3.5\xB0F rooftop cooling under planter beds.</li>
            </ul>
            <div style="background:#E0E7FF; border-left:4px solid #4F46E5; padding:10px 12px; font-size:13px; border-radius:4px;">
              <strong>Fact-Check Seal:</strong> Unreliable blog rejected; decimal typo corrected prior to press.
            </div>
          </div>
        </div>
      `;
      } else {
        sheet.innerHTML = `
        <div style="text-align:center;">
          <div style="font-size:12px; font-weight:700; letter-spacing:0.16em; text-transform:uppercase; color:#B45309;">
            EDITOR-IN-CHIEF SCORECARD
          </div>
          <h2 style="font-family:var(--font-serif); font-size:clamp(26px, 4vw, 38px); margin:6px 0 4px;">
            ${this.escapeHtml(state.rankTitle)}
          </h2>
          <p style="font-size:14.5px; color:var(--ink-muted); margin:0 0 14px;">
            The Meridian Special Issue is officially published and hitting campus newsstands!
          </p>
        </div>
        <div class="scorecard-grid">
          <div class="score-box">
            <div class="label">First-Try ELA Accuracy</div>
            <div class="val">${state.accuracy}%</div>
          </div>
          <div class="score-box">
            <div class="label">Deadline Rush Bonus</div>
            <div class="val">+${state.deadlineBonus}</div>
          </div>
          <div class="score-box">
            <div class="label">Total Editorial Score</div>
            <div class="val" style="color:#B45309;">${state.score}</div>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:8px; margin-top:10px;">
          ${DESK_ORDER.map((id) => {
          const cfg = DESK_CONFIGS[id];
          const p = state.deskProgress[id];
          return `
              <div style="background:var(--paper-card); border:1px solid var(--rule); border-top:3px solid ${cfg.accentHex}; border-radius:4px; padding:8px 10px; text-align:center;">
                <div style="font-size:11px; font-weight:700; color:var(--ink);">${cfg.name}</div>
                <div style="font-family:var(--font-mono); font-size:13px; color:#15803D; font-weight:700; margin-top:3px;">
                  ${p.firstTryCorrect}/${cfg.challenges.length} First-Try
                </div>
              </div>
            `;
        }).join("")}
        </div>
      `;
      }
      stage.appendChild(sheet);
      panel.appendChild(stage);
      const footer = document.createElement("div");
      footer.className = "published-footer";
      const prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "hud-btn";
      prevBtn.disabled = state.publishedPage === 0;
      prevBtn.textContent = "\u2190 Flip Back";
      prevBtn.addEventListener("click", () => {
        this.sfx.play("page_flip");
        this.store.setPublishedPage(state.publishedPage - 1);
      });
      const rightControls = document.createElement("div");
      rightControls.style.display = "flex";
      rightControls.style.gap = "10px";
      if (state.publishedPage < 3) {
        const nextBtn = document.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "primary-cta gold";
        nextBtn.style.minHeight = "42px";
        nextBtn.style.fontSize = "16px";
        nextBtn.textContent = state.publishedPage === 2 ? "View Scorecard \u2192" : "Flip Page \u2192";
        nextBtn.addEventListener("click", () => {
          this.sfx.play("page_flip");
          this.store.setPublishedPage(state.publishedPage + 1);
        });
        rightControls.appendChild(nextBtn);
      } else {
        const replayBtn = document.createElement("button");
        replayBtn.type = "button";
        replayBtn.className = "primary-cta gold";
        replayBtn.style.minHeight = "42px";
        replayBtn.style.fontSize = "16px";
        replayBtn.textContent = "Publish Another Issue (Replay)";
        replayBtn.addEventListener("click", () => {
          this.sfx.play("click");
          this.clearTransient();
          this.store.reset();
        });
        rightControls.appendChild(replayBtn);
      }
      footer.appendChild(prevBtn);
      footer.appendChild(rightControls);
      panel.appendChild(footer);
      backdrop.appendChild(panel);
      this.root.appendChild(backdrop);
    }
    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sfx = new SoundManager();
    const store = new GameStore(sfx.isMuted());
    store.setOnTick(() => sfx.play("tick", { volume: 0.45 }));
    const uiRoot = document.getElementById("ui-root");
    if (!uiRoot) {
      throw new Error("Missing #ui-root element");
    }
    const overlay = new OverlayController(uiRoot, store, sfx);
    const newsroomScene = new NewsroomScene();
    newsroomScene.setDependencies(store, sfx);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1E1A16",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [newsroomScene]
    };
    const phaserGame = new import_phaser2.default.Game(config);
    phaserGame.events.once("ready", () => {
      const canvas = phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.addEventListener("keydown", (e) => {
      const phase = store.state.phase;
      if (e.key === "Escape" && phase === "desk") {
        sfx.play("click");
        overlay.clearTransient();
        store.closeDesk();
      } else if (phase === "published") {
        if (e.key === "ArrowRight" && store.state.publishedPage < 3) {
          sfx.play("page_flip");
          store.setPublishedPage(store.state.publishedPage + 1);
        } else if (e.key === "ArrowLeft" && store.state.publishedPage > 0) {
          sfx.play("page_flip");
          store.setPublishedPage(store.state.publishedPage - 1);
        }
      }
    });
    window.game = {
      get state() {
        return store.state;
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          store.tick(dt);
        }
      },
      pause() {
        phaserGame.scene.pause("NewsroomScene");
      },
      resume() {
        phaserGame.scene.resume("NewsroomScene");
      },
      openDesk(deskId) {
        overlay.clearTransient();
        store.openDesk(deskId);
      },
      startDeadlineRush() {
        overlay.clearTransient();
        store.startDeadlineRush();
      },
      resetGame() {
        overlay.clearTransient();
        store.reset();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWxrMlYwcS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvL3NvdW5kTWFuYWdlci50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL2VkaXRvcmlhbENvbnRlbnQudHMiLCAiLi4vc3JjL3N0YXRlL2dhbWVTdG9yZS50cyIsICIuLi9zcmMvc2NlbmVzL05ld3Nyb29tU2NlbmUudHMiLCAiLi4vc3JjL3VpL092ZXJsYXlDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuL2F1ZGlvL3NvdW5kTWFuYWdlcic7XG5pbXBvcnQgeyBHYW1lU3RvcmUgfSBmcm9tICcuL3N0YXRlL2dhbWVTdG9yZSc7XG5pbXBvcnQgeyBOZXdzcm9vbVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTmV3c3Jvb21TY2VuZSc7XG5pbXBvcnQgeyBPdmVybGF5Q29udHJvbGxlciB9IGZyb20gJy4vdWkvT3ZlcmxheUNvbnRyb2xsZXInO1xuaW1wb3J0IHR5cGUgeyBEZXNrSWQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBzZnggPSBuZXcgU291bmRNYW5hZ2VyKCk7XG4gIGNvbnN0IHN0b3JlID0gbmV3IEdhbWVTdG9yZShzZnguaXNNdXRlZCgpKTtcbiAgc3RvcmUuc2V0T25UaWNrKCgpID0+IHNmeC5wbGF5KCd0aWNrJywgeyB2b2x1bWU6IDAuNDUgfSkpO1xuXG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290Jyk7XG4gIGlmICghdWlSb290KSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICN1aS1yb290IGVsZW1lbnQnKTtcbiAgfVxuXG4gIGNvbnN0IG92ZXJsYXkgPSBuZXcgT3ZlcmxheUNvbnRyb2xsZXIodWlSb290LCBzdG9yZSwgc2Z4KTtcblxuICBjb25zdCBuZXdzcm9vbVNjZW5lID0gbmV3IE5ld3Nyb29tU2NlbmUoKTtcbiAgbmV3c3Jvb21TY2VuZS5zZXREZXBlbmRlbmNpZXMoc3RvcmUsIHNmeCk7XG5cbiAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFFMUExNicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW25ld3Nyb29tU2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBXZWJHTCBjb250ZXh0IGxvc3MgcmVzaWxpZW5jZVxuICBwaGFzZXJHYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBwaGFzZXJHYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBzbmFwcHkgZGVza3RvcCBwbGF5XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBjb25zdCBwaGFzZSA9IHN0b3JlLnN0YXRlLnBoYXNlO1xuICAgIGlmIChlLmtleSA9PT0gJ0VzY2FwZScgJiYgcGhhc2UgPT09ICdkZXNrJykge1xuICAgICAgc2Z4LnBsYXkoJ2NsaWNrJyk7XG4gICAgICBvdmVybGF5LmNsZWFyVHJhbnNpZW50KCk7XG4gICAgICBzdG9yZS5jbG9zZURlc2soKTtcbiAgICB9IGVsc2UgaWYgKHBoYXNlID09PSAncHVibGlzaGVkJykge1xuICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgJiYgc3RvcmUuc3RhdGUucHVibGlzaGVkUGFnZSA8IDMpIHtcbiAgICAgICAgc2Z4LnBsYXkoJ3BhZ2VfZmxpcCcpO1xuICAgICAgICBzdG9yZS5zZXRQdWJsaXNoZWRQYWdlKHN0b3JlLnN0YXRlLnB1Ymxpc2hlZFBhZ2UgKyAxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnICYmIHN0b3JlLnN0YXRlLnB1Ymxpc2hlZFBhZ2UgPiAwKSB7XG4gICAgICAgIHNmeC5wbGF5KCdwYWdlX2ZsaXAnKTtcbiAgICAgICAgc3RvcmUuc2V0UHVibGlzaGVkUGFnZShzdG9yZS5zdGF0ZS5wdWJsaXNoZWRQYWdlIC0gMSk7XG4gICAgICB9XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBkZWJ1Zy9zdGF0ZSBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHN0b3JlLnN0YXRlO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc3RvcmUudGljayhkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHBoYXNlckdhbWUuc2NlbmUucGF1c2UoJ05ld3Nyb29tU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHBoYXNlckdhbWUuc2NlbmUucmVzdW1lKCdOZXdzcm9vbVNjZW5lJyk7XG4gICAgfSxcbiAgICBvcGVuRGVzayhkZXNrSWQ6IERlc2tJZCkge1xuICAgICAgb3ZlcmxheS5jbGVhclRyYW5zaWVudCgpO1xuICAgICAgc3RvcmUub3BlbkRlc2soZGVza0lkKTtcbiAgICB9LFxuICAgIHN0YXJ0RGVhZGxpbmVSdXNoKCkge1xuICAgICAgb3ZlcmxheS5jbGVhclRyYW5zaWVudCgpO1xuICAgICAgc3RvcmUuc3RhcnREZWFkbGluZVJ1c2goKTtcbiAgICB9LFxuICAgIHJlc2V0R2FtZSgpIHtcbiAgICAgIG92ZXJsYXkuY2xlYXJUcmFuc2llbnQoKTtcbiAgICAgIHN0b3JlLnJlc2V0KCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhOYW1lID1cbiAgfCAnY2xpY2snXG4gIHwgJ3N0YW1wJ1xuICB8ICdjb3JyZWN0J1xuICB8ICdlcnJvcidcbiAgfCAncGFnZV9mbGlwJ1xuICB8ICd0aWNrJ1xuICB8ICdwdWJsaXNoJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL25ld3Nyb29tX2JnbS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIGNvcnJlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2NvcnJlY3Qud2F2JyxcbiAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gIHBhZ2VfZmxpcDogJ2Fzc2V0cy9hdWRpby9zZnhfcGFnZV9mbGlwLndhdicsXG4gIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgcHVibGlzaDogJ2Fzc2V0cy9hdWRpby9zZnhfcHVibGlzaC53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFNvdW5kTWFuYWdlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhcnRlZEJnbSA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ25ld3Nyb29tX3NwZWNpYWxfaXNzdWVfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHVubG9ja0FuZFN0YXJ0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLmF1ZGlvLmxvYWQoU0ZYX1RSQUNLUykudGhlbigoKSA9PiB7XG4gICAgICAgICAgdGhpcy5yZWFkeSA9IHRydWU7XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgYXdhaXQgdGhpcy5sb2FkaW5nUHJvbWlzZTtcbiAgICAgIGlmICghdGhpcy5zdGFydGVkQmdtKSB7XG4gICAgICAgIHRoaXMuc3RhcnRlZEJnbSA9IHRydWU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1ZGlvIHVubG9jayBlcnJvcnMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcGxheShuYW1lOiBTZnhOYW1lLCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnJlYWR5KSB7XG4gICAgICB2b2lkIHRoaXMudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeChuYW1lLCB7XG4gICAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNzUsXG4gICAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU2FmZSBuby1vcCBpZiBhdWRpbyBub3QgeWV0IHVubG9ja2VkXG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBuZXh0ID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgdHlwZSB7IERlc2tDb25maWcsIERlc2tJZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IERFU0tfT1JERVI6IERlc2tJZFtdID0gWydsaXRlcmFyeScsICdvcGVkJywgJ3N5bnRheCcsICdjaXRhdGlvbnMnXTtcblxuZXhwb3J0IGNvbnN0IERFU0tfQ09ORklHUzogUmVjb3JkPERlc2tJZCwgRGVza0NvbmZpZz4gPSB7XG4gIGxpdGVyYXJ5OiB7XG4gICAgaWQ6ICdsaXRlcmFyeScsXG4gICAgc2hvcnRMYWJlbDogJ0xJVCcsXG4gICAgbmFtZTogJ0xpdGVyYXJ5IERlc2snLFxuICAgIHJvbGVTdWJ0aXRsZTogJ0Nsb3NlIFJlYWRpbmcgJiBMaXRlcmFyeSBBbmFseXNpcycsXG4gICAgYWNjZW50SGV4OiAnI0Q5NzcwNicsXG4gICAgYWNjZW50SW50OiAweGQ5NzcwNixcbiAgICBzcHJpdGVLZXk6ICdkZXNrX2xpdGVyYXJ5JyxcbiAgICBhcnRpY2xlS2lja2VyOiAnRklDVElPTiBTUE9UTElHSFQnLFxuICAgIGFydGljbGVIZWFkbGluZTogJ1RoZSBHbGFzcyBUaWRlJyxcbiAgICBhcnRpY2xlQnlsaW5lOiAnQnkgTWF5YSBMaW4sIEdyYWRlIDggTGl0ZXJhcnkgQ29udHJpYnV0b3InLFxuICAgIHNwcmVhZFNsb3RUaXRsZTogJ0NvdmVyIEZlYXR1cmUgXHUyMDE0IExpdGVyYXJ5IFNwb3RsaWdodCcsXG4gICAgc3ByZWFkU2xvdEJsdXJiOiAnT3JpZ2luYWwgc2hvcnQgZmljdGlvbiB3aXRoIGNsb3NlLXJlYWRpbmcgbm90ZXMgb24gc3ltYm9saXNtIGFuZCB0aGVtZS4nLFxuICAgIHNwcmVhZFN1bW1hcnk6XG4gICAgICAnTWFyYSBjbGltYnMgdGhlIHJhaW4tc2xpY2sgYnJlYWt3YXRlciB0byByZXNldCBoZXIgZ3JhbmRmYXRoZXJcdTIwMTlzIHN0YWxsZWQgYnJhc3MgdGlkZS1jbG9ja1x1MjAxNGRpc2NvdmVyaW5nIHRoYXQgZmFjaW5nIGhhcmQgdHJ1dGhzIG1hdHRlcnMgbW9yZSB0aGFuIGtlZXBpbmcgZnJhZ2lsZSBpbGx1c2lvbnMgaW50YWN0LicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAge1xuICAgICAgICBzZWdtZW50czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHRleHQ6ICdBbGwgYXV0dW1uLCB0aGUgYnJhc3MgdGlkZS1jbG9jayBhYm92ZSB0aGUga2l0Y2hlbiBzaW5rIGhhZCBwb2ludGVkIHRvIHNsYWNrIHdhdGVyLiAnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdsaXQtMScsXG4gICAgICAgICAgICB0ZXh0OiAnSXRzIHNpbmdsZSBibHVlZC1zdGVlbCBoYW5kIHJlc3RlZCBzdHViYm9ybmx5IGF0IG5vb24gZXZlbiBhcyBPY3RvYmVyIHNxdWFsbHMgcmF0dGxlZCB0aGUgaGFyYm9yIHBpbGluZ3MsIGFzIHRob3VnaCBHcmFuZGZhdGhlciBoYWQgb3JkZXJlZCB0aGUgb2NlYW4gaXRzZWxmIHRvIHBhdXNlIHRoZSBhZnRlcm5vb24gaGUgcGFja2VkIGhpcyBzZWEgY2hlc3QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgc2VnbWVudHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICB0ZXh0OiAnV2hlbiB0aGUgcmFkaW8gd2FybmVkIG9mIGEga2luZyB0aWRlIHJvbGxpbmcgaW50byBIZXJvbiBDb3ZlLCBNYXJhIHNsaWQgdGhlIHJ1c3RlZCB3cmVuY2ggaW50byBoZXIgcmFpbmNvYXQgcG9ja2V0LiBIZXIgb2xkZXIgYnJvdGhlciBjYWxsZWQgZnJvbSB0aGUgcG9yY2ggdGhhdCB0aGUgaGFyYm9yIG1hc3RlciB3b3VsZCBoYW5kbGUgdGhlIHNlYXdhbGwgZ2F0ZXMuICcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2xpdC0yJyxcbiAgICAgICAgICAgIHRleHQ6ICdZZXQgTWFyYSBrbmV3IHRoZSB0aWRlLWdhdWdlIGF0IHRoZSBlbmQgb2YgdGhlIGJyZWFrd2F0ZXIgaGFkIGJlZW4gbWlzcmVhZGluZyBieSB0d28gZmVldCBzaW5jZSBBdWd1c3RcdTIwMTRhbmQgbm9ib2R5IGVsc2UgaGFkIGNoZWNrZWQgdGhlIGxlZGdlciB3aGVyZSBHcmFuZGZhdGhlciByZWNvcmRlZCB0aGUgcmVhbCBoaWdoLXdhdGVyIG1hcmtzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNlZ21lbnRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgdGV4dDogJ1NwcmF5IHN0dW5nIGhlciBjaGVla3MgYXMgc2hlIGJhbGFuY2VkIGFsb25nIHRoZSB3ZXQgZ3Jhbml0ZSBibG9ja3MuICcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2xpdC0zJyxcbiAgICAgICAgICAgIHRleHQ6ICdcdTIwMUNBIGJyb2tlbiBkaWFsIGZlZWxzIGtpbmRlciB0aGFuIGEgcmlzaW5nIGZsb29kLFx1MjAxRCBzaGUgbXV0dGVyZWQsIHdpcGluZyBzYWx0IGZyb20gdGhlIGdsYXNzIGZhY2UsIFx1MjAxQ3VudGlsIHRoZSB3YXRlciByZWFjaGVzIHRoZSBkb29yc3RlcC5cdTIwMUQnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgdGV4dDogJyBXaXRoIHR3byBzaGFycCB0dXJucyBvZiB0aGUgd3JlbmNoLCBzaGUgZnJlZWQgdGhlIGphbW1lZCBnZWFyLiBUaGUgbmVlZGxlIHN3dW5nIGZvcndhcmQgd2l0aCBhIGJyaWdodCBtZXRhbGxpYyBjbGljaywgbWF0Y2hpbmcgdGhlIGRhcmsgc3dlbGwgc3VyZ2luZyBiZWxvdy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2hhbGxlbmdlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2xpdC1xMScsXG4gICAgICAgIHNraWxsTGFiZWw6ICdTeW1ib2xpc20gJiBGaWd1cmF0aXZlIExhbmd1YWdlJyxcbiAgICAgICAgZm9jdXNTZWdtZW50SWQ6ICdsaXQtMScsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnSW4gcGFyYWdyYXBoIDEsIHdoYXQgZG9lcyB0aGUgc3RhbGxlZCBicmFzcyB0aWRlLWNsb2NrIG1vc3Qgc3Ryb25nbHkgc3ltYm9saXplPycsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAnVGhlIGZhbWlseVx1MjAxOXMgd2lzaCB0byBmcmVlemUgdGltZSBhbmQgYXZvaWQgY29uZnJvbnRpbmcgY2hhbmdlIGFmdGVyIEdyYW5kZmF0aGVyIGxlZnQnLFxuICAgICAgICAgICdHcmFuZGZhdGhlclx1MjAxOXMgbGFjayBvZiBza2lsbCBhcyBhIGhhcmJvciBjYXJwZW50ZXIgYW5kIGNsb2NrbWFrZXInLFxuICAgICAgICAgICdUaGUgdG93blx1MjAxOXMgZXhjaXRlbWVudCBhYm91dCB0aGUgdXBjb21pbmcgT2N0b2JlciBmaXNoaW5nIGZlc3RpdmFsJyxcbiAgICAgICAgICAnQSBzY2llbnRpZmljIHByb29mIHRoYXQgb2NlYW4gdGlkZXMgc3RvcCBtb3ZpbmcgZHVyaW5nIGF1dHVtbiBzdG9ybXMnLFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICAgICAnU3BvdCBvbiEgVGhlIGZyb3plbiBuZWVkbGUgbWlycm9ycyB0aGUgZmFtaWx5XHUyMDE5cyBlbW90aW9uYWwgdXJnZSB0byBwYXVzZSBsaWZlIGFzIGl0IHdhcyBiZWZvcmUgR3JhbmRmYXRoZXIgZGVwYXJ0ZWQsIGV2ZW4gd2hpbGUgcmVhbCBzdG9ybXMgZ2F0aGVyIG91dHNpZGUuJyxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnUmUtcmVhZCB0aGUgaGlnaGxpZ2h0ZWQgY2xhdXNlOiBcImFzIHRob3VnaCBHcmFuZGZhdGhlciBoYWQgb3JkZXJlZCB0aGUgb2NlYW4gaXRzZWxmIHRvIHBhdXNlIHRoZSBhZnRlcm5vb24gaGUgcGFja2VkIGhpcyBzZWEgY2hlc3QuXCIgVGhpbmsgYWJvdXQgd2hhdCBhIGZyb3plbiBjbG9jayByZXByZXNlbnRzIGVtb3Rpb25hbGx5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2xpdC1xMicsXG4gICAgICAgIHNraWxsTGFiZWw6ICdJbmZlcnJpbmcgQ2hhcmFjdGVyIE1vdGl2YXRpb24nLFxuICAgICAgICBmb2N1c1NlZ21lbnRJZDogJ2xpdC0yJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdXaHkgZG9lcyBNYXJhIGNsaW1iIHRoZSBzbGljayBicmVha3dhdGVyIGRlc3BpdGUgaGVyIGJyb3RoZXJcdTIwMTlzIHdhcm5pbmc/JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdTaGUgd2FudHMgdG8gcHJvdmUgc2hlIGlzIGZhc3RlciBhdCBjbGltYmluZyBncmFuaXRlIHRoYW4gaGVyIGJyb3RoZXIuJyxcbiAgICAgICAgICAnU2hlIGtub3dzIHRoZSBoYXJib3IgdGlkZS1nYXVnZSBpcyBpbmFjY3VyYXRlIGFuZCBmZWVscyByZXNwb25zaWJsZSBmb3IgcmVwb3J0aW5nIHRoZSB0cnVlIHdhdGVyIGxldmVsLicsXG4gICAgICAgICAgJ1NoZSBob3BlcyB0byBmaW5kIEdyYW5kZmF0aGVyXHUyMDE5cyBsb3N0IHNlYSBjaGVzdCB3ZWRnZWQgYmV0d2VlbiB0aGUgcm9ja3MuJyxcbiAgICAgICAgICAnU2hlIGlzIHRyeWluZyB0byBhdm9pZCBsaXN0ZW5pbmcgdG8gdGhlIHdlYXRoZXIgZm9yZWNhc3Qgb24gdGhlIGtpdGNoZW4gcmFkaW8uJyxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAgICAgJ0V4YWN0bHkgcmlnaHQuIE1hcmEgYWN0cyBvdXQgb2YgcXVpZXQgY2l2aWMgcmVzcG9uc2liaWxpdHkgYmVjYXVzZSBzaGUgYWxvbmUga25vd3MgdGhlIGdhdWdlIGlzIG9mZiBieSB0d28gZmVldC4nLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdDaGVjayBwYXJhZ3JhcGggMiBjbG9zZWx5XHUyMDE0d2hhdCBzcGVjaWZpYyBrbm93bGVkZ2UgZG9lcyBNYXJhIGhhdmUgYWJvdXQgdGhlIHRpZGUtZ2F1Z2UgYW5kIEdyYW5kZmF0aGVyXHUyMDE5cyBsZWRnZXI/JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbGl0LXEzJyxcbiAgICAgICAgc2tpbGxMYWJlbDogJ1NlbGVjdGluZyBUZXh0dWFsIEV2aWRlbmNlJyxcbiAgICAgICAgZm9jdXNTZWdtZW50SWQ6ICdsaXQtMycsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnV2hpY2ggbGluZSBmcm9tIHRoZSBzdG9yeSBiZXN0IHN1cHBvcnRzIHRoZSBjbGFpbSB0aGF0IE1hcmEgY2hvb3NlcyB1bmNvbWZvcnRhYmxlIHRydXRoIG92ZXIgY29tZm9ydGluZyBkZW5pYWw/JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdcdTIwMUNBbGwgYXV0dW1uLCB0aGUgYnJhc3MgdGlkZS1jbG9jayBhYm92ZSB0aGUga2l0Y2hlbiBzaW5rIGhhZCBwb2ludGVkIHRvIHNsYWNrIHdhdGVyLlx1MjAxRCcsXG4gICAgICAgICAgJ1x1MjAxQ0hlciBvbGRlciBicm90aGVyIGNhbGxlZCBmcm9tIHRoZSBwb3JjaCB0aGF0IHRoZSBoYXJib3IgbWFzdGVyIHdvdWxkIGhhbmRsZSB0aGUgc2Vhd2FsbCBnYXRlcy5cdTIwMUQnLFxuICAgICAgICAgICdcdTIwMUNcdTIwMThBIGJyb2tlbiBkaWFsIGZlZWxzIGtpbmRlciB0aGFuIGEgcmlzaW5nIGZsb29kLFx1MjAxOSBzaGUgbXV0dGVyZWQuLi4gXHUyMDE4dW50aWwgdGhlIHdhdGVyIHJlYWNoZXMgdGhlIGRvb3JzdGVwLlx1MjAxOVx1MjAxRCcsXG4gICAgICAgICAgJ1x1MjAxQ1NwcmF5IHN0dW5nIGhlciBjaGVla3MgYXMgc2hlIGJhbGFuY2VkIGFsb25nIHRoZSB3ZXQgZ3Jhbml0ZSBibG9ja3MuXHUyMDFEJyxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAyLFxuICAgICAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAgICAgJ1N0cm9uZyB0ZXh0dWFsIGV2aWRlbmNlISBNYXJhIGV4cGxpY2l0bHkgY29udHJhc3RzIHRoZSBmYWxzZSBjb21mb3J0IG9mIGEgXCJicm9rZW4gZGlhbFwiIHdpdGggdGhlIHJlYWwgZGFuZ2VyIG9mIGlnbm9yaW5nIGEgcmlzaW5nIGZsb29kLicsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0xvb2sgZm9yIGRpYWxvZ3VlIG9yIHJlZmxlY3Rpb24gd2hlcmUgTWFyYSBkaXJlY3RseSBjb21wYXJlcyBjb21mb3J0L2RlbmlhbCBhZ2FpbnN0IGZhY2luZyByZWFsaXR5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2xpdC1xNCcsXG4gICAgICAgIHNraWxsTGFiZWw6ICdDZW50cmFsIFRoZW1lJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdXaGljaCBzdGF0ZW1lbnQgYmVzdCBleHByZXNzZXMgdGhlIGNlbnRyYWwgdGhlbWUgb2YgXHUyMDFDVGhlIEdsYXNzIFRpZGVcdTIwMUQ/JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdBbnRpcXVlIGJyYXNzIGluc3RydW1lbnRzIHNob3VsZCBiZSByZXBsYWNlZCB3aXRoIGRpZ2l0YWwgc2Vuc29ycy4nLFxuICAgICAgICAgICdJZ25vcmluZyB3YXJuaW5nIHNpZ25zIG1heSBmZWVsIGNvbWZvcnRpbmcgYXQgZmlyc3QsIGJ1dCBjb3VyYWdlIG1lYW5zIGZhY2luZyByZWFsaXR5IGJlZm9yZSBoYXJtIGFycml2ZXMuJyxcbiAgICAgICAgICAnT2xkZXIgc2libGluZ3MgcmFyZWx5IHVuZGVyc3RhbmQgY29hc3RhbCB3ZWF0aGVyIHBhdHRlcm5zLicsXG4gICAgICAgICAgJ1N0b3JtcyBpbiBIZXJvbiBDb3ZlIGFyZSBtb3JlIGRhbmdlcm91cyBpbiBPY3RvYmVyIHRoYW4gaW4gd2ludGVyLicsXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgICAgY29ycmVjdEZlZWRiYWNrOlxuICAgICAgICAgICdBcHByb3ZlZCEgQSB1bml2ZXJzYWwgdGhlbWUgY2FwdHVyZXMgdGhlIHN0b3J5XHUyMDE5cyBkZWVwZXIgaW5zaWdodCBhYm91dCBjb3VyYWdlIGFuZCBjb25mcm9udGluZyB1bmNvbWZvcnRhYmxlIHRydXRocy4nLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdSZW1lbWJlcjogYSBjZW50cmFsIHRoZW1lIGlzIGEgdW5pdmVyc2FsIG1lc3NhZ2UgYWJvdXQgbGlmZSBvciBodW1hbiBuYXR1cmUsIG5vdCBqdXN0IGEgbGl0ZXJhbCBwbG90IGRldGFpbC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIG9wZWQ6IHtcbiAgICBpZDogJ29wZWQnLFxuICAgIHNob3J0TGFiZWw6ICdPUC1FRCcsXG4gICAgbmFtZTogJ09wLUVkIEF1ZGl0IERlc2snLFxuICAgIHJvbGVTdWJ0aXRsZTogJ0FyZ3VtZW50IEFuYWx5c2lzICYgTG9naWNhbCBGYWxsYWNpZXMnLFxuICAgIGFjY2VudEhleDogJyNFMTFENDgnLFxuICAgIGFjY2VudEludDogMHhlMTFkNDgsXG4gICAgc3ByaXRlS2V5OiAnZGVza19vcGVkJyxcbiAgICBhcnRpY2xlS2lja2VyOiAnVk9JQ0VTICYgREVCQVRFJyxcbiAgICBhcnRpY2xlSGVhZGxpbmU6IFwiSGFsbHdheXMgQXJlbid0IFNjcm9sbCBab25lc1wiLFxuICAgIGFydGljbGVCeWxpbmU6ICdCeSBEZXZvbiBQYXRlbCwgT3BpbmlvbiBDb2x1bW5pc3QgKERyYWZ0IFVuZGVyIEF1ZGl0KScsXG4gICAgc3ByZWFkU2xvdFRpdGxlOiAnVm9pY2VzICYgRGViYXRlIFx1MjAxNCBPcC1FZCBDb2x1bW4nLFxuICAgIHNwcmVhZFNsb3RCbHVyYjogJ0F1ZGl0ZWQgc3R1ZGVudCBvcGluaW9uIHBpZWNlIHdpdGggZmFsbGFjeSBjb3JyZWN0aW9ucyBhbmQgZXZpZGVuY2Ugbm90ZXMuJyxcbiAgICBzcHJlYWRTdW1tYXJ5OlxuICAgICAgJ0Egc3Bpcml0ZWQgY2FtcHVzIGFyZ3VtZW50IGZvciBwaG9uZS1mcmVlIHBhc3NpbmcgcGVyaW9kc1x1MjAxNG5vdyBhdWRpdGVkIHRvIHJlbW92ZSBzdHJhd21hbiBjbGFpbXMsIGFkIGhvbWluZW0gamFicywgYW5kIGZhbHNlIGRpbGVtbWFzLicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAge1xuICAgICAgICBzZWdtZW50czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3AtMScsXG4gICAgICAgICAgICB0ZXh0OiAnQWNjb3JkaW5nIHRvIG91ciBzY2hvb2wgYXR0ZW5kYW5jZSBvZmZpY2UsIGhhbGx3YXkgdGFyZGllcyByb3NlIGJ5IDE4JSBkdXJpbmcgdGhlIGZpcnN0IHNlbWVzdGVyIGFmdGVyIGJlbGwtdG8tYmVsbCBwaG9uZSBydWxlcyB3ZXJlIHJlbGF4ZWQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHRleHQ6ICcgU3R1ZGVudHMgZGVzZXJ2ZSBhIGNhbG0sIGNvbm5lY3RlZCBjYW1wdXMgYmV0d2VlbiBjbGFzc2VzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNlZ21lbnRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgdGV4dDogJ1NvbWUgY2xhc3NtYXRlcyBhcmd1ZSB3ZSBzaG91bGQga2VlcCBwaG9uZXMgYXZhaWxhYmxlIGluIGhhbGx3YXlzIGZvciBxdWljayBwYXJlbnQgbWVzc2FnZXMuICcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wLTInLFxuICAgICAgICAgICAgdGV4dDogJ0luIG90aGVyIHdvcmRzLCBvcHBvbmVudHMgY2xlYXJseSB3YW50IHN0dWRlbnRzIHN0YXJpbmcgYXQgc2NyZWVucyBhbmQgY3Jhc2hpbmcgaW50byBsb2NrZXJzIGxpa2Ugem9tYmllcyBhbGwgZGF5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNlZ21lbnRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgdGV4dDogJ0ZhY2UtdG8tZmFjZSBncmVldGluZ3MgYnVpbGQgcmVhbCB0cnVzdCBpbiBhIG1pZGRsZSBzY2hvb2wuICcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ29wLTMnLFxuICAgICAgICAgICAgdGV4dDogJ0hvbmVzdGx5LCBhbnlvbmUgd2hvIGRpc2FncmVlcyB3aXRoIGEgaGFsbHdheSBiYW4gaXMganVzdCBhZGRpY3RlZCB0byBsaWtlcyBhbmQgdG9vIGluc2VjdXJlIHRvIGhvbGQgYSByZWFsIGNvbnZlcnNhdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzZWdtZW50czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgc3R1ZGVudCBjb3VuY2lsIG11c3Qgdm90ZSB0aGlzIEZyaWRheS4gJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnb3AtNCcsXG4gICAgICAgICAgICB0ZXh0OiAnRWl0aGVyIHdlIGxvY2sgZXZlcnkgcGhvbmUgaW4gYSBwb3VjaCBhdCB0aGUgZnJvbnQgZG9vciwgb3Igc2Nob29sIGNvbW11bml0eSBkaWVzIGZvcmV2ZXIuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNoYWxsZW5nZXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdvcC1xMScsXG4gICAgICAgIHNraWxsTGFiZWw6ICdMb2dpY2FsIEZhbGxhY3k6IFN0cmF3bWFuJyxcbiAgICAgICAgZm9jdXNTZWdtZW50SWQ6ICdvcC0yJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdXaGF0IGxvZ2ljYWwgZmFsbGFjeSB3ZWFrZW5zIHRoZSBoaWdobGlnaHRlZCBzZW50ZW5jZSBpbiBwYXJhZ3JhcGggMj8nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgJ1N0cmF3bWFuIFx1MjAxNCBleGFnZ2VyYXRpbmcgYW5kIGRpc3RvcnRpbmcgdGhlIG9wcG9uZW50c1x1MjAxOSByZWFzb25hYmxlIHBvaW50IHNvIGl0IGlzIGVhc2llciB0byBhdHRhY2snLFxuICAgICAgICAgICdBcHBlYWwgdG8gQXV0aG9yaXR5IFx1MjAxNCBjaXRpbmcgYSBmYW1vdXMgc2NpZW50aXN0IHdpdGhvdXQgZXhwbGFpbmluZyB0aGVpciByZXNlYXJjaCcsXG4gICAgICAgICAgJ0NpcmN1bGFyIFJlYXNvbmluZyBcdTIwMTQgcmVwZWF0aW5nIHRoZSBjb25jbHVzaW9uIGFzIGl0cyBvd24gcHJvb2YnLFxuICAgICAgICAgICdCYW5kd2Fnb24gXHUyMDE0IGFyZ3Vpbmcgc29tZXRoaW5nIGlzIHRydWUganVzdCBiZWNhdXNlIGV2ZXJ5b25lIGRvZXMgaXQnLFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICAgICAnU2hhcnAgYXVkaXQhIE9wcG9uZW50cyBvbmx5IGFza2VkIGZvciBxdWljayBwYXJlbnQgbWVzc2FnZXM7IGNsYWltaW5nIHRoZXkgd2FudCBcInpvbWJpZXMgY3Jhc2hpbmcgaW50byBsb2NrZXJzXCIgYnVpbGRzIGEgY2xhc3NpYyBzdHJhd21hbi4nLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdOb3RpY2UgaG93IHRoZSB3cml0ZXIgdHdpc3RzIFwicXVpY2sgcGFyZW50IG1lc3NhZ2VzXCIgaW50byBhbiBhYnN1cmQgZXh0cmVtZSAoXCJjcmFzaGluZyBpbnRvIGxvY2tlcnMgbGlrZSB6b21iaWVzXCIpLiBXaGF0IGZhbGxhY3kgZGlzdG9ydHMgYW4gb3Bwb25lbnRcdTIwMTlzIHBvc2l0aW9uPycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ29wLXEyJyxcbiAgICAgICAgc2tpbGxMYWJlbDogJ0xvZ2ljYWwgRmFsbGFjeTogQWQgSG9taW5lbScsXG4gICAgICAgIGZvY3VzU2VnbWVudElkOiAnb3AtMycsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnSWRlbnRpZnkgdGhlIGxvZ2ljYWwgZmFsbGFjeSBpbiBwYXJhZ3JhcGggM1x1MjAxOXMgaGlnaGxpZ2h0ZWQgYXR0YWNrLicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAnU2xpcHBlcnkgU2xvcGUgXHUyMDE0IHByZWRpY3RpbmcgYSBjaGFpbiBvZiB1bmxpa2VseSBkaXNhc3RlcnMnLFxuICAgICAgICAgICdBZCBIb21pbmVtIFx1MjAxNCBhdHRhY2tpbmcgdGhlIGNoYXJhY3RlciBvZiBwZW9wbGUgd2hvIGRpc2FncmVlIGluc3RlYWQgb2YgYWRkcmVzc2luZyB0aGVpciBhcmd1bWVudCcsXG4gICAgICAgICAgJ1JlZCBIZXJyaW5nIFx1MjAxNCBjaGFuZ2luZyB0aGUgc3ViamVjdCB0byBhbiB1bnJlbGF0ZWQgc2Nob29sIHBvbGljeScsXG4gICAgICAgICAgJ0hhc3R5IEdlbmVyYWxpemF0aW9uIFx1MjAxNCBkcmF3aW5nIGEgYnJvYWQgcnVsZSBmcm9tIG9uZSB0aW55IGV4YW1wbGUnLFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICAgICAnQ29ycmVjdCEgQ2FsbGluZyBjcml0aWNzIFwiYWRkaWN0ZWQgdG8gbGlrZXMgYW5kIHRvbyBpbnNlY3VyZVwiIGF0dGFja3MgdGhlIHBlcnNvbiByYXRoZXIgdGhhbiBldmFsdWF0aW5nIHRoZWlyIHJlYXNvbmluZy4nLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdMb29rIGF0IHdobyBpcyBiZWluZyB0YXJnZXRlZDogaW5zdGVhZCBvZiBhbnN3ZXJpbmcgdGhlIGFyZ3VtZW50LCB0aGUgd3JpdGVyIGluc3VsdHMgYW55b25lIHdobyBkaXNhZ3JlZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3AtcTMnLFxuICAgICAgICBza2lsbExhYmVsOiAnRGlzdGluZ3Vpc2hpbmcgRmFjdCBmcm9tIE9waW5pb24nLFxuICAgICAgICBmb2N1c1NlZ21lbnRJZDogJ29wLTEnLFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ1doaWNoIHN0YXRlbWVudCBmcm9tIHRoZSBvcC1lZCBpcyBhIHZlcmlmaWFibGUgZmFjdHVhbCBjbGFpbSByYXRoZXIgdGhhbiBhbiBvcGluaW9uPycsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAnXHUyMDFDSGFsbHdheSB0YXJkaWVzIHJvc2UgYnkgMTglIGR1cmluZyB0aGUgZmlyc3Qgc2VtZXN0ZXIgYWZ0ZXIgYmVsbC10by1iZWxsIHBob25lIHJ1bGVzIHdlcmUgcmVsYXhlZC5cdTIwMUQnLFxuICAgICAgICAgICdcdTIwMUNTdHVkZW50cyBkZXNlcnZlIGEgY2FsbSwgY29ubmVjdGVkIGNhbXB1cyBiZXR3ZWVuIGNsYXNzZXMuXHUyMDFEJyxcbiAgICAgICAgICAnXHUyMDFDQW55b25lIHdobyBkaXNhZ3JlZXMgd2l0aCBhIGhhbGx3YXkgYmFuIGlzIHRvbyBpbnNlY3VyZSB0byBob2xkIGEgcmVhbCBjb252ZXJzYXRpb24uXHUyMDFEJyxcbiAgICAgICAgICAnXHUyMDFDU2Nob29sIGNvbW11bml0eSBkaWVzIGZvcmV2ZXIgd2l0aG91dCBmcm9udC1kb29yIHBvdWNoZXMuXHUyMDFEJyxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAgICAgJ1ZlcmlmaWVkISBBdHRlbmRhbmNlLW9mZmljZSB0YXJkeSBkYXRhIGNhbiBiZSBjaGVja2VkIGFuZCBwcm92ZW4gdHJ1ZSBvciBmYWxzZSwgd2hlcmVhcyBcImRlc2VydmVcIiBhbmQgXCJkaWVzIGZvcmV2ZXJcIiBhcmUgdmFsdWUganVkZ21lbnRzLicsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0EgZmFjdHVhbCBjbGFpbSBjYW4gYmUgdmVyaWZpZWQgd2l0aCByZWNvcmRzLCBkYXRhLCBvciBvYnNlcnZhdGlvbi4gV2hpY2ggb3B0aW9uIGNpdGVzIG1lYXN1cmFibGUgc2Nob29sIHJlY29yZHM/JyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnb3AtcTQnLFxuICAgICAgICBza2lsbExhYmVsOiAnRmxhZ2dpbmcgRmFsc2UgRGlsZW1tYScsXG4gICAgICAgIGZvY3VzU2VnbWVudElkOiAnb3AtNCcsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnV2h5IHNob3VsZCB0aGUgZWRpdG9yIGZsYWcgdGhlIGNsb3Npbmcgc2VudGVuY2UgaW4gcGFyYWdyYXBoIDQ/JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdJdCB1c2VzIGFuIG92ZXJseSBmb3JtYWwgYWNhZGVtaWMgdG9uZSBmb3IgYSBzdHVkZW50IG5ld3NwYXBlci4nLFxuICAgICAgICAgICdJdCBwcmVzZW50cyBhIEZhbHNlIERpbGVtbWEgYnkgcHJldGVuZGluZyBvbmx5IHR3byBleHRyZW1lIG91dGNvbWVzIGV4aXN0IHdoaWxlIGlnbm9yaW5nIG1pZGRsZS1ncm91bmQgc29sdXRpb25zLicsXG4gICAgICAgICAgJ0l0IHJlbGllcyB0b28gaGVhdmlseSBvbiBzdGF0aXN0aWNhbCBjaGFydHMgZnJvbSB0aGUgYXR0ZW5kYW5jZSBvZmZpY2UuJyxcbiAgICAgICAgICAnSXQgZmFpbHMgdG8gc3RhdGUgd2hlbiB0aGUgc3R1ZGVudCBjb3VuY2lsIHBsYW5zIHRvIHZvdGUuJyxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAgICAgJ0F1ZGl0IGNvbXBsZXRlISBTYXlpbmcgXCJlaXRoZXIgbG9jayBldmVyeSBwaG9uZS4uLiBvciBjb21tdW5pdHkgZGllcyBmb3JldmVyXCIgaWdub3JlcyBwcmFjdGljYWwgY29tcHJvbWlzZXMgbGlrZSBkZXNpZ25hdGVkIHBob25lIHpvbmVzLicsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0xvb2sgYXQgdGhlIFwiRWl0aGVyLi4uIG9yLi4uXCIgc3RydWN0dXJlLiBBcmUgbG9ja2luZyBldmVyeSBwaG9uZSBhbmQgbG9zaW5nIGFsbCBjb21tdW5pdHkgdHJ1bHkgdGhlIG9ubHkgdHdvIHBvc3NpYmlsaXRpZXM/JyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICBzeW50YXg6IHtcbiAgICBpZDogJ3N5bnRheCcsXG4gICAgc2hvcnRMYWJlbDogJ0NPUFknLFxuICAgIG5hbWU6ICdDb3B5ICYgU3ludGF4IERlc2snLFxuICAgIHJvbGVTdWJ0aXRsZTogJ0dyYW1tYXIsIENvbmNpc2lvbiAmIFNlbnRlbmNlIENyYWZ0JyxcbiAgICBhY2NlbnRIZXg6ICcjMEQ5NDg4JyxcbiAgICBhY2NlbnRJbnQ6IDB4MGQ5NDg4LFxuICAgIHNwcml0ZUtleTogJ2Rlc2tfc3ludGF4JyxcbiAgICBhcnRpY2xlS2lja2VyOiAnQ0FNUFVTIFNDSUVOQ0UgRkVBVFVSRScsXG4gICAgYXJ0aWNsZUhlYWRsaW5lOiAnUm9vZnRvcCBQb2xsaW5hdG9ycyBUYWtlIEZsaWdodCcsXG4gICAgYXJ0aWNsZUJ5bGluZTogJ0J5IEpvcmRhbiBSZXllcywgU2NpZW5jZSBCZWF0IFJlcG9ydGVyIChSb3VnaCBEcmFmdCknLFxuICAgIHNwcmVhZFNsb3RUaXRsZTogJ0NhbXB1cyBTY2llbmNlIFx1MjAxNCBGZWF0dXJlIFN0b3J5JyxcbiAgICBzcHJlYWRTbG90Qmx1cmI6ICdQb2xpc2hlZCBmZWF0dXJlIG9uIHRoZSBzY2hvb2xcdTIwMTlzIHJvb2Z0b3AgcG9sbGluYXRvciBnYXJkZW4sIHRpZ2h0ZW5lZCBmb3IgYWN0aXZlIHN5bnRheC4nLFxuICAgIHNwcmVhZFN1bW1hcnk6XG4gICAgICAnU2NpZW5jZSBjbHViIHZvbHVudGVlcnMgdHJhbnNmb3JtZWQgb3VyIHN1bi1iYWtlZCBneW0gcm9vZiBpbnRvIGEgdGhyaXZpbmcgbmF0aXZlIG1pbGt3ZWVkIHNhbmN0dWFyeVx1MjAxNGN1dHRpbmcgcm9vZiBoZWF0IGFuZCBicmV3aW5nIGZyZXNoIGNhZmV0ZXJpYSBtaW50IHRlYS4nLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIHtcbiAgICAgICAgc2VnbWVudHM6IFtcbiAgICAgICAgICB7IHRleHQ6ICdUaHJlZSBmbG9vcnMgYWJvdmUgdGhlIGJ1c3RsaW5nIGd5bW5hc2l1bSwgYmVlcyBodW0gYWNyb3NzIHdvb2RlbiBwbGFudGVyIGJlZHMuICcgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3N5bi0xJyxcbiAgICAgICAgICAgIGlzUm91Z2g6IHRydWUsXG4gICAgICAgICAgICB0ZXh0OiAnSXQgd2FzIGRlY2lkZWQgYnkgdGhlIHNjaWVuY2UgY2x1YiB0aGF0IG5hdGl2ZSBtaWxrd2VlZCB3b3VsZCBiZSBwbGFudGVkIGJ5IHZvbHVudGVlcnMgb24gdGhlIHJvb2YuJyxcbiAgICAgICAgICAgIHJldmlzZWRUZXh0OiAnU2NpZW5jZSBjbHViIHZvbHVudGVlcnMgcGxhbnRlZCBuYXRpdmUgbWlsa3dlZWQgb24gdGhlIHJvb2YuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgc2VnbWVudHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3N5bi0yJyxcbiAgICAgICAgICAgIGlzUm91Z2g6IHRydWUsXG4gICAgICAgICAgICB0ZXh0OiAnQnV6emluZyBsb3VkbHkgb3ZlciB0aGUgc29sYXIgcGFuZWxzLCB0aGUgc2V2ZW50aC1ncmFkZXJzIHdhdGNoZWQgdGhlIG1hc29uIGJlZXMuJyxcbiAgICAgICAgICAgIHJldmlzZWRUZXh0OiAnVGhlIHNldmVudGgtZ3JhZGVycyB3YXRjaGVkIHRoZSBtYXNvbiBiZWVzIGJ1enppbmcgbG91ZGx5IG92ZXIgdGhlIHNvbGFyIHBhbmVscy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgeyB0ZXh0OiAnIENsaXBib2FyZHMgaW4gaGFuZCwgdGhleSB0YWxsaWVkIGZvcnR5IHZpc2l0cyBpbiB0ZW4gbWludXRlcy4nIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzZWdtZW50czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc3luLTMnLFxuICAgICAgICAgICAgaXNSb3VnaDogdHJ1ZSxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgY2x1c3RlciBvZiBoZWlybG9vbSB3aWxkZmxvd2VycyBuZWFyIHRoZSBza3lsaWdodHMgaGF2ZSBhdHRyYWN0ZWQgdGhyZWUgbW9uYXJjaCBzcGVjaWVzLicsXG4gICAgICAgICAgICByZXZpc2VkVGV4dDogJ1RoZSBjbHVzdGVyIG9mIGhlaXJsb29tIHdpbGRmbG93ZXJzIG5lYXIgdGhlIHNreWxpZ2h0cyBoYXMgYXR0cmFjdGVkIHRocmVlIG1vbmFyY2ggc3BlY2llcy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzZWdtZW50czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc3luLTQnLFxuICAgICAgICAgICAgaXNSb3VnaDogdHJ1ZSxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgaGFydmVzdCB3YXMgc21hbGwuIEl0IHdhcyB0aGUgZmlyc3Qgc2Vhc29uLiBUaGUgY2FmZXRlcmlhIHN0aWxsIHNlcnZlZCBmcmVzaCBtaW50IHRlYS4nLFxuICAgICAgICAgICAgcmV2aXNlZFRleHQ6ICdBbHRob3VnaCB0aGUgZmlyc3Qtc2Vhc29uIGhhcnZlc3Qgd2FzIHNtYWxsLCB0aGUgY2FmZXRlcmlhIHN0aWxsIHNlcnZlZCBmcmVzaCBtaW50IHRlYS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2hhbGxlbmdlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N5bi1xMScsXG4gICAgICAgIHNraWxsTGFiZWw6ICdBY3RpdmUgVm9pY2UgJiBDb25jaXNpb24nLFxuICAgICAgICBmb2N1c1NlZ21lbnRJZDogJ3N5bi0xJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdSZXZpc2UgdGhlIGhpZ2hsaWdodGVkIHBhc3NpdmUsIHdvcmR5IHNlbnRlbmNlIGZvciBjcmlzcCBhY3RpdmUgdm9pY2U6JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdTY2llbmNlIGNsdWIgdm9sdW50ZWVycyBwbGFudGVkIG5hdGl2ZSBtaWxrd2VlZCBvbiB0aGUgcm9vZi4nLFxuICAgICAgICAgICdPbiB0aGUgcm9vZiwgbmF0aXZlIG1pbGt3ZWVkIHdhcyBiZWluZyBwbGFudGVkIGJ5IHRoZSB2b2x1bnRlZXJzIG9mIHRoZSBzY2llbmNlIGNsdWIuJyxcbiAgICAgICAgICAnSXQgd2FzIHBsYW50ZWQgYnkgdm9sdW50ZWVycyBmcm9tIHRoZSBzY2llbmNlIGNsdWIgdGhhdCBuYXRpdmUgbWlsa3dlZWQgZ3JldyBvbiB0aGUgcm9vZi4nLFxuICAgICAgICAgICdUaGUgcm9vZiB3YXMgZGVjaWRlZCB0byBoYXZlIG5hdGl2ZSBtaWxrd2VlZCBwbGFudGVkIGJ5IHNjaWVuY2UgY2x1YiB2b2x1bnRlZXJzLicsXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgICAgY29ycmVjdEZlZWRiYWNrOlxuICAgICAgICAgICdDbGVhbiBjb3B5ISBQdXR0aW5nIHRoZSBhY3RvciAoXCJTY2llbmNlIGNsdWIgdm9sdW50ZWVyc1wiKSBmaXJzdCBlbGltaW5hdGVzIHR3byBwYXNzaXZlIHZlcmJzIGFuZCBjdXRzIDggdW5uZWNlc3Nhcnkgd29yZHMuJyxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnV2F0Y2ggb3V0IGZvciBwYXNzaXZlIGhlbHBlcnMgbGlrZSBcIndhcyBkZWNpZGVkXCIgYW5kIFwid2FzIGJlaW5nIHBsYW50ZWQuXCIgQ2hvb3NlIHRoZSBvcHRpb24gd2hlcmUgdGhlIHN1YmplY3QgZGlyZWN0bHkgcGVyZm9ybXMgdGhlIGFjdGlvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzeW4tcTInLFxuICAgICAgICBza2lsbExhYmVsOiAnTWlzcGxhY2VkIE1vZGlmaWVyJyxcbiAgICAgICAgZm9jdXNTZWdtZW50SWQ6ICdzeW4tMicsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnRml4IHRoZSBtaXNwbGFjZWQgbW9kaWZpZXIgc28gdGhlIGJlZXNcdTIwMTRub3QgdGhlIHN0dWRlbnRzXHUyMDE0YXJlIGJ1enppbmcgb3ZlciB0aGUgc29sYXIgcGFuZWxzOicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAnV2F0Y2hpbmcgdGhlIG1hc29uIGJlZXMsIHRoZSBzb2xhciBwYW5lbHMgYnV6emVkIGxvdWRseSBvdmVyIHRoZSBzZXZlbnRoLWdyYWRlcnMuJyxcbiAgICAgICAgICAnVGhlIHNldmVudGgtZ3JhZGVycyB3YXRjaGVkIHRoZSBtYXNvbiBiZWVzIGJ1enppbmcgbG91ZGx5IG92ZXIgdGhlIHNvbGFyIHBhbmVscy4nLFxuICAgICAgICAgICdCdXp6aW5nIGxvdWRseSwgdGhlIHNldmVudGgtZ3JhZGVycyBvdmVyIHRoZSBzb2xhciBwYW5lbHMgd2F0Y2hlZCB0aGUgbWFzb24gYmVlcy4nLFxuICAgICAgICAgICdUaGUgbWFzb24gYmVlcyBvdmVyIHRoZSBzb2xhciBwYW5lbHMgd2VyZSB3YXRjaGVkIGJ1enppbmcgbG91ZGx5IGJ5IHNldmVudGgtZ3JhZGVycy4nLFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICAgICAnTmljZWx5IGZpeGVkISBQbGFjaW5nIFwiYnV6emluZyBsb3VkbHkgb3ZlciB0aGUgc29sYXIgcGFuZWxzXCIgcmlnaHQgYmVzaWRlIFwidGhlIG1hc29uIGJlZXNcIiByZW1vdmVzIHRoZSBjb21pY2FsIGltYWdlIG9mIGJ1enppbmcgc2V2ZW50aC1ncmFkZXJzLicsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0EgbW9kaWZpZXIgbXVzdCBzaXQgcmlnaHQgbmV4dCB0byB0aGUgbm91biBpdCBkZXNjcmliZXMuIFdobyBpcyBhY3R1YWxseSBidXp6aW5nIG92ZXIgdGhlIHNvbGFyIHBhbmVscz8nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzeW4tcTMnLFxuICAgICAgICBza2lsbExhYmVsOiAnU3ViamVjdC1WZXJiIEFncmVlbWVudCcsXG4gICAgICAgIGZvY3VzU2VnbWVudElkOiAnc3luLTMnLFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ0NvcnJlY3QgdGhlIHN1YmplY3QtdmVyYiBhZ3JlZW1lbnQgZXJyb3IgaW4gdGhlIGhpZ2hsaWdodGVkIHNlbnRlbmNlOicsXG4gICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAnVGhlIGNsdXN0ZXIgb2YgaGVpcmxvb20gd2lsZGZsb3dlcnMgbmVhciB0aGUgc2t5bGlnaHRzIGhhcyBhdHRyYWN0ZWQgdGhyZWUgbW9uYXJjaCBzcGVjaWVzLicsXG4gICAgICAgICAgJ1RoZSBjbHVzdGVyIG9mIGhlaXJsb29tIHdpbGRmbG93ZXJzIG5lYXIgdGhlIHNreWxpZ2h0cyBhcmUgYXR0cmFjdGluZyB0aHJlZSBtb25hcmNoIHNwZWNpZXMuJyxcbiAgICAgICAgICAnVGhlIGNsdXN0ZXIgb2YgaGVpcmxvb20gd2lsZGZsb3dlcnMgbmVhciB0aGUgc2t5bGlnaHRzIHdlcmUgYXR0cmFjdGluZyB0aHJlZSBtb25hcmNoIHNwZWNpZXMuJyxcbiAgICAgICAgICAnVGhlIGNsdXN0ZXIgb2YgaGVpcmxvb20gd2lsZGZsb3dlcnMgbmVhciB0aGUgc2t5bGlnaHRzIGhhdmUgYmVlbiBhdHRyYWN0aW5nIHRocmVlIG1vbmFyY2ggc3BlY2llcy4nLFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICAgICAnUHJlY2lzaW9uIGdyYW1tYXIhIFRoZSBzaW1wbGUgc3ViamVjdCBpcyB0aGUgc2luZ3VsYXIgbm91biBcImNsdXN0ZXJcIiAobm90IHRoZSBwcmVwb3NpdGlvbmFsIG9iamVjdHMgXCJ3aWxkZmxvd2Vyc1wiIG9yIFwic2t5bGlnaHRzXCIpLCBzbyBpdCB0YWtlcyBcImhhcy5cIicsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0Nyb3NzIG91dCB0aGUgcHJlcG9zaXRpb25hbCBwaHJhc2VzIChcIm9mIGhlaXJsb29tIHdpbGRmbG93ZXJzXCIsIFwibmVhciB0aGUgc2t5bGlnaHRzXCIpIHRvIGZpbmQgdGhlIHRydWUgc3ViamVjdDogaXMgXCJjbHVzdGVyXCIgc2luZ3VsYXIgb3IgcGx1cmFsPycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N5bi1xNCcsXG4gICAgICAgIHNraWxsTGFiZWw6ICdTZW50ZW5jZSBDb21iaW5pbmcgJiBTeW50YXgnLFxuICAgICAgICBmb2N1c1NlZ21lbnRJZDogJ3N5bi00JyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdDb21iaW5lIHRoZSB0aHJlZSBjaG9wcHkgc2VudGVuY2VzIGludG8gb25lIHNtb290aCwgd2VsbC1zdHJ1Y3R1cmVkIGNvbXBsZXggc2VudGVuY2U6JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdUaGUgaGFydmVzdCB3YXMgc21hbGwsIGl0IHdhcyB0aGUgZmlyc3Qgc2Vhc29uLCB0aGUgY2FmZXRlcmlhIHN0aWxsIHNlcnZlZCBmcmVzaCBtaW50IHRlYS4nLFxuICAgICAgICAgICdBbHRob3VnaCB0aGUgZmlyc3Qtc2Vhc29uIGhhcnZlc3Qgd2FzIHNtYWxsLCB0aGUgY2FmZXRlcmlhIHN0aWxsIHNlcnZlZCBmcmVzaCBtaW50IHRlYS4nLFxuICAgICAgICAgICdUaGUgaGFydmVzdCB3YXMgc21hbGwgYW5kIGl0IHdhcyB0aGUgZmlyc3Qgc2Vhc29uIGFuZCB0aGUgY2FmZXRlcmlhIHN0aWxsIHNlcnZlZCBmcmVzaCBtaW50IHRlYS4nLFxuICAgICAgICAgICdCZWNhdXNlIHRoZSBjYWZldGVyaWEgc2VydmVkIGZyZXNoIG1pbnQgdGVhLCB0aGUgZmlyc3Qtc2Vhc29uIGhhcnZlc3Qgd2FzIHNtYWxsLicsXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgICAgY29ycmVjdEZlZWRiYWNrOlxuICAgICAgICAgICdFZGl0b3JpYWwgcGVyZmVjdGlvbiEgXCJBbHRob3VnaFwiIGNsZWFubHkgc2lnbmFscyBjb250cmFzdCB3aGlsZSBhdm9pZGluZyBjb21tYSBzcGxpY2VzIGFuZCBzdHJpbmd5IFwiYW5kLi4uIGFuZC4uLlwiIHN5bnRheC4nLFxuICAgICAgICB3cm9uZ0ZlZWRiYWNrOlxuICAgICAgICAgICdBdm9pZCBjb21tYSBzcGxpY2VzIG9yIHJldmVyc2luZyBjYXVzZS1hbmQtZWZmZWN0LiBMb29rIGZvciBhIHN1Ym9yZGluYXRpbmcgY29uanVuY3Rpb24gKFwiQWx0aG91Z2hcIikgdGhhdCBoaWdobGlnaHRzIHRoZSBjb250cmFzdC4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIGNpdGF0aW9uczoge1xuICAgIGlkOiAnY2l0YXRpb25zJyxcbiAgICBzaG9ydExhYmVsOiAnRkFDVCcsXG4gICAgbmFtZTogJ0ZhY3QtQ2hlY2sgJiBDaXRhdGlvbnMgRGVzaycsXG4gICAgcm9sZVN1YnRpdGxlOiAnU291cmNlIENyZWRpYmlsaXR5ICYgQXR0cmlidXRpb24nLFxuICAgIGFjY2VudEhleDogJyM0RjQ2RTUnLFxuICAgIGFjY2VudEludDogMHg0ZjQ2ZTUsXG4gICAgc3ByaXRlS2V5OiAnZGVza19jaXRhdGlvbnMnLFxuICAgIGFydGljbGVLaWNrZXI6ICdFRElUT1JJQUwgVkVSSUZJQ0FUSU9OJyxcbiAgICBhcnRpY2xlSGVhZGxpbmU6ICdTb3VyY2VzLCBEYXRhICYgTWFzdGhlYWQnLFxuICAgIGFydGljbGVCeWxpbmU6ICdDb21waWxlZCBieSB0aGUgTWVyaWRpYW4gRmFjdC1DaGVjayBEZXNrJyxcbiAgICBzcHJlYWRTbG90VGl0bGU6ICdFZGl0b3JpYWwgVmVyaWZpY2F0aW9uIFx1MjAxNCBTb3VyY2VzICYgTWFzdGhlYWQnLFxuICAgIHNwcmVhZFNsb3RCbHVyYjogJ1ZlcmlmaWVkIHByaW1hcnkgZGF0YSwgTUxBIGNpdGF0aW9ucywgYW5kIGNhbXB1cyBhY2N1cmFjeSBzZWFsLicsXG4gICAgc3ByZWFkU3VtbWFyeTpcbiAgICAgICdFdmVyeSBzdGF0aXN0aWMgYW5kIGRpcmVjdCBxdW90YXRpb24gaW4gdGhlIFNwZWNpYWwgSXNzdWVcdTIwMTRmcm9tIHByaW50IHJlYWRlcnNoaXAgc3VydmV5cyB0byByb29mdG9wIHRoZXJtYWwgbG9nc1x1MjAxNGNyb3NzLWNoZWNrZWQgYWdhaW5zdCBwcmltYXJ5IHNvdXJjZXMuJyxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICB7XG4gICAgICAgIHNlZ21lbnRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjaXQtMScsXG4gICAgICAgICAgICB0ZXh0OiAnQ2xhaW0gQTogXHUyMDFDNDIlIG9mIGVpZ2h0aC1ncmFkZXJzIGF0IE9ha3JpZGdlIE1pZGRsZSByZWFkIGEgcHJpbnQgc2Nob29sIG1hZ2F6aW5lIGF0IGxlYXN0IG9uY2UgYSBtb250aC5cdTIwMUQnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBzZWdtZW50czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnY2l0LTInLFxuICAgICAgICAgICAgdGV4dDogJ0NsYWltIEI6IFx1MjAxQzk5JSBvZiBtaWRkbGUtc2Nob29sZXJzIHRocm93IGF3YXkgcGFwZXIgbWFnYXppbmVzIGltbWVkaWF0ZWx5IHdpdGhvdXQgb3BlbmluZyB0aGVtLlx1MjAxRCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNlZ21lbnRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjaXQtMycsXG4gICAgICAgICAgICB0ZXh0OiAnQ2xhaW0gQzogUHJpbmNpcGFsIFJvc2EgQWx2YXJleiBzdGF0ZWQgaW4gYW4gaW50ZXJ2aWV3OiBcdTIwMUNTdHVkZW50IGpvdXJuYWxpc20gdGVhY2hlcyB5b3VuZyB3cml0ZXJzIHRvIHZlcmlmeSBiZWZvcmUgdGhleSBhbXBsaWZ5Llx1MjAxRCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHNlZ21lbnRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjaXQtNCcsXG4gICAgICAgICAgICB0ZXh0OiAnQ2xhaW0gRCAoRHJhZnQpOiBcdTIwMUNUaGVybWFsIHNlbnNvcnMgc2hvd2VkIHRoZSBwb2xsaW5hdG9yIGJlZHMgY29vbGVkIHRoZSBneW0gcm9vZiBzdXJmYWNlIGJ5IDM1XHUwMEIwRiBvbiBzdW5ueSBhZnRlcm5vb25zLlx1MjAxRCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzb3VyY2VDYXJkczogW1xuICAgICAge1xuICAgICAgICBpZDogJ1NSQy0xJyxcbiAgICAgICAgbGFiZWw6ICdQcmltYXJ5IFN1cnZleScsXG4gICAgICAgIHRpdGxlOiAnT2FrcmlkZ2UgTGlicmFyeSBBbm51YWwgTWVkaWEgUmVhZGVyc2hpcCBTdXJ2ZXkgKG4gPSAyNDAgR3JhZGUgOCBzdHVkZW50cyknLFxuICAgICAgICBhdXRob3JBbmREYXRlOiAnT2FrcmlkZ2UgTWVkaWEgQ2VudGVyLCBPY3QuIDIwMjUnLFxuICAgICAgICB0eXBlOiAnUHJpbWFyeSBTb3VyY2UnLFxuICAgICAgICBleGNlcnB0OiAnVGFibGUgMzogNDIlIG9mIEdyYWRlIDggcmVzcG9uZGVudHMgcmVwb3J0ZWQgcmVhZGluZyBwcmludCBzdHVkZW50IG1hZ2F6aW5lcyBhdCBsZWFzdCBtb250aGx5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ1NSQy0yJyxcbiAgICAgICAgbGFiZWw6ICdBbm9ueW1vdXMgQmxvZycsXG4gICAgICAgIHRpdGxlOiAnXHUyMDFDUHJpbnQgSXMgVG90YWxseSBEZWFkIExPTFx1MjAxRCBcdTIwMTQgVW5jcmVkaXRlZCBGb3J1bSBQb3N0JyxcbiAgICAgICAgYXV0aG9yQW5kRGF0ZTogJ1Bvc3RlZCBieSBAc2thdGVyOTksIE5vIERhdGUsIE5vIFNvdXJjZXMgTGlzdGVkJyxcbiAgICAgICAgdHlwZTogJ1VudmVyaWZpZWQgQmxvZycsXG4gICAgICAgIGV4Y2VycHQ6ICdcdTIwMUNQcmV0dHkgc3VyZSBsaWtlIDk5JSBvZiBraWRzIHRvc3MgcGFwZXIgemluZXMgaW4gdGhlIHRyYXNoIGltbWVkaWF0ZWx5IGxvbC5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdTUkMtMycsXG4gICAgICAgIGxhYmVsOiAnRGlyZWN0IEludGVydmlldycsXG4gICAgICAgIHRpdGxlOiAnUmVjb3JkZWQgSW50ZXJ2aWV3IHdpdGggUHJpbmNpcGFsIFJvc2EgQWx2YXJleicsXG4gICAgICAgIGF1dGhvckFuZERhdGU6ICdDb25kdWN0ZWQgYnkgTWF5YSBMaW4sIE5vdi4gNCwgMjAyNSAoVHJhbnNjcmlwdCBwLiAyKScsXG4gICAgICAgIHR5cGU6ICdQcmltYXJ5IFNvdXJjZScsXG4gICAgICAgIGV4Y2VycHQ6ICdFeGFjdCBxdW90ZTogXHUyMDFDU3R1ZGVudCBqb3VybmFsaXNtIHRlYWNoZXMgeW91bmcgd3JpdGVycyB0byB2ZXJpZnkgYmVmb3JlIHRoZXkgYW1wbGlmeS5cdTIwMUQnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdTUkMtNCcsXG4gICAgICAgIGxhYmVsOiAnRmFjaWxpdGllcyBMb2cnLFxuICAgICAgICB0aXRsZTogJ09ha3JpZGdlIEZhY2lsaXRpZXMgJiBTY2llbmNlIERlcHQuIFJvb2Z0b3AgVGhlcm1hbCBMb2cnLFxuICAgICAgICBhdXRob3JBbmREYXRlOiAnRHIuIEtlbmppIFNhdG8sIEZhY2lsaXRpZXMgRW5naW5lZXIsIFNlcHQuIDIwMjUnLFxuICAgICAgICB0eXBlOiAnRmFjaWxpdGllcyBMb2cnLFxuICAgICAgICBleGNlcnB0OiAnTWVhbiBhZnRlcm5vb24gcm9vZiBzdXJmYWNlIHRlbXBlcmF0dXJlIHVuZGVyIHBsYW50ZXIgYmVkcyB3YXMgMy41XHUwMEIwRiBjb29sZXIgdGhhbiBiYXJlIG1lbWJyYW5lLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2hhbGxlbmdlczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NpdC1xMScsXG4gICAgICAgIHNraWxsTGFiZWw6ICdQcmltYXJ5IFNvdXJjZSBNYXRjaGluZycsXG4gICAgICAgIGZvY3VzU2VnbWVudElkOiAnY2l0LTEnLFxuICAgICAgICBwcm9tcHQ6XG4gICAgICAgICAgJ1doaWNoIHNvdXJjZSBjYXJkIGNyZWRpYmx5IHZlcmlmaWVzIENsYWltIEEgKFx1MjAxQzQyJSBvZiBlaWdodGgtZ3JhZGVycyByZWFkIHByaW50IG1hZ2F6aW5lcyBtb250aGx5XHUyMDFEKT8nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgJ1NSQy0xIFx1MjAxNCBPYWtyaWRnZSBMaWJyYXJ5IEFubnVhbCBNZWRpYSBSZWFkZXJzaGlwIFN1cnZleSAocHJpbWFyeSBkYXRhIHdpdGggc2FtcGxlIHNpemUgbiA9IDI0MCknLFxuICAgICAgICAgICdTUkMtMiBcdTIwMTQgQHNrYXRlcjk5XHUyMDE5cyBmb3J1bSBwb3N0JyxcbiAgICAgICAgICAnU1JDLTMgXHUyMDE0IFByaW5jaXBhbCBBbHZhcmV6XHUyMDE5cyBpbnRlcnZpZXcgdHJhbnNjcmlwdCcsXG4gICAgICAgICAgJ1NSQy00IFx1MjAxNCBSb29mdG9wIFRoZXJtYWwgTG9nJyxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAgICAgJ1ZlcmlmaWVkISBTUkMtMSBpcyBhIGRhdGVkIHByaW1hcnkgc3VydmV5IGNvbmR1Y3RlZCBieSB0aGUgc2Nob29sIGxpYnJhcnkgd2l0aCBhIGRvY3VtZW50ZWQgc2FtcGxlIHNpemUuJyxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnQ2hlY2sgdGhlIFNvdXJjZS1DYXJkIERyYXdlciBvbiB0aGUgbGVmdC4gV2hpY2ggY2FyZCBkaXJlY3RseSByZXBvcnRzIHRoZSA0MiUgR3JhZGUgOCBwcmludCByZWFkZXJzaGlwIHN0YXRpc3RpYz8nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjaXQtcTInLFxuICAgICAgICBza2lsbExhYmVsOiAnU3BvdHRpbmcgVW5yZWxpYWJsZSBDaXRhdGlvbnMnLFxuICAgICAgICBmb2N1c1NlZ21lbnRJZDogJ2NpdC0yJyxcbiAgICAgICAgcHJvbXB0OlxuICAgICAgICAgICdXaHkgbXVzdCB0aGUgRmFjdC1DaGVjayBEZXNrIHJlamVjdCBDbGFpbSBCIGFuZCBpdHMgc291cmNlIChTUkMtMik/JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdCZWNhdXNlIG9ubGluZSBhcnRpY2xlcyBjYW4gbmV2ZXIgYmUgY2l0ZWQgaW4gc3R1ZGVudCBqb3VybmFsaXNtJyxcbiAgICAgICAgICAnQmVjYXVzZSBTUkMtMiBpcyBhbiBhbm9ueW1vdXMsIHVuZGF0ZWQgZm9ydW0gcG9zdCBvZmZlcmluZyBhbiBleGFnZ2VyYXRlZCBndWVzcyB3aXRoIHplcm8gZXZpZGVuY2UnLFxuICAgICAgICAgICdCZWNhdXNlIHRoZSBwZXJjZW50YWdlIGlzIGFuIG9kZCBudW1iZXIgaW5zdGVhZCBvZiBhbiBldmVuIG51bWJlcicsXG4gICAgICAgICAgJ0JlY2F1c2UgaXQgd2FzIG5vdCB3cml0dGVuIGJ5IHRoZSBzY2hvb2wgZmFjaWxpdGllcyBlbmdpbmVlcicsXG4gICAgICAgIF0sXG4gICAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgICAgY29ycmVjdEZlZWRiYWNrOlxuICAgICAgICAgICdHb29kIGNhdGNoISBBbm9ueW1vdXMgYXV0aG9yc2hpcCwgbWlzc2luZyBwdWJsaWNhdGlvbiBkYXRlLCBhbmQgdW52ZXJpZmllZCBoeXBlcmJvbGUgKFwiUHJldHR5IHN1cmUgbGlrZSA5OSVcIikgZmFpbCBiYXNpYyBjcmVkaWJpbGl0eSBjaGVja3MuJyxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnSW5zcGVjdCBTUkMtMiBjbG9zZWx5OiB3aG8gd3JvdGUgaXQsIHdoZW4gd2FzIGl0IHB1Ymxpc2hlZCwgYW5kIHdoYXQgZXZpZGVuY2UgYmFja3MgdXAgdGhlIFwiOTklXCIgZmlndXJlPycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2NpdC1xMycsXG4gICAgICAgIHNraWxsTGFiZWw6ICdQcm9wZXIgTUxBIEF0dHJpYnV0aW9uJyxcbiAgICAgICAgZm9jdXNTZWdtZW50SWQ6ICdjaXQtMycsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnV2hpY2ggY2l0YXRpb24gcHJvcGVybHkgZm9ybWF0cyBhbmQgYXR0cmlidXRlcyBQcmluY2lwYWwgQWx2YXJlelx1MjAxOXMgZGlyZWN0IHF1b3RlIGZyb20gU1JDLTM/JyxcbiAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICdQcmluY2lwYWwgUm9zYSBBbHZhcmV6IGV4cGxhaW5lZCB0aGF0IFx1MjAxQ3N0dWRlbnQgam91cm5hbGlzbSB0ZWFjaGVzIHlvdW5nIHdyaXRlcnMgdG8gdmVyaWZ5IGJlZm9yZSB0aGV5IGFtcGxpZnlcdTIwMUQgKEFsdmFyZXopLicsXG4gICAgICAgICAgJ1x1MjAxQ1N0dWRlbnQgam91cm5hbGlzbSB0ZWFjaGVzIHlvdW5nIHdyaXRlcnMgdG8gdmVyaWZ5IGJlZm9yZSB0aGV5IGFtcGxpZnlcdTIwMUQgXHUyMDE0IHNvbWUgcHJpbmNpcGFsLCBzb21ldGltZS4nLFxuICAgICAgICAgICdBbHZhcmV6IHNhaWQgam91cm5hbGlzbSB0ZWFjaGVzIGtpZHMgdG8gdmVyaWZ5IHN0dWZmIChTUkMtMikuJyxcbiAgICAgICAgICAnUHJpbmNpcGFsIEFsdmFyZXogbm90ZWQsIFx1MjAxQ1N0dWRlbnQgam91cm5hbGlzbSB0ZWFjaGVzIHlvdW5nIHdyaXRlcnMgdG8gdmVyaWZ5IGJlZm9yZSB0aGV5IGFtcGxpZnkuXHUyMDFEICh3d3cuZ29vZ2xlLmNvbSkuJyxcbiAgICAgICAgXSxcbiAgICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgICBjb3JyZWN0RmVlZGJhY2s6XG4gICAgICAgICAgJ1B1YmxpY2F0aW9uLXJlYWR5ISBJdCBpbnRlZ3JhdGVzIHRoZSBleGFjdCBxdW90YXRpb24gc21vb3RobHksIG5hbWVzIHRoZSBzcGVha2VyIGFjY3VyYXRlbHksIGFuZCBjbG9zZXMgd2l0aCBhIGNsZWFuIHBhcmVudGhldGljYWwgY2l0YXRpb24uJyxcbiAgICAgICAgd3JvbmdGZWVkYmFjazpcbiAgICAgICAgICAnQ2hlY2sgZm9yIGV4YWN0IHF1b3RhdGlvbiBtYXJrcywgYWNjdXJhdGUgYXR0cmlidXRpb24gdG8gdGhlIHNwZWFrZXIsIGFuZCBhIGNsZWFuIE1MQSBwYXJlbnRoZXRpY2FsIHJlZmVyZW5jZSAobm8gdmFndWUgbGFiZWxzIG9yIHNlYXJjaC1lbmdpbmUgVVJMcykuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnY2l0LXE0JyxcbiAgICAgICAgc2tpbGxMYWJlbDogJ0Nyb3NzLUNoZWNraW5nIE51bWVyaWNhbCBEYXRhJyxcbiAgICAgICAgZm9jdXNTZWdtZW50SWQ6ICdjaXQtNCcsXG4gICAgICAgIHByb21wdDpcbiAgICAgICAgICAnQ29tcGFyZSBDbGFpbSBEIGFnYWluc3QgU1JDLTQgKEZhY2lsaXRpZXMgVGhlcm1hbCBMb2cpLiBXaGF0IGVycm9yIG11c3QgYmUgY29ycmVjdGVkIGJlZm9yZSBwcmludD8nLFxuICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgJ05vIGVycm9yIFx1MjAxNCAzNVx1MDBCMEYgbWF0Y2hlcyB0aGUgdGhlcm1hbCBsb2cgZXhhY3RseS4nLFxuICAgICAgICAgICdUaGUgZGVjaW1hbCBwb2ludCB3YXMgZHJvcHBlZDogdGhlIGFjdHVhbCBjb29saW5nIGRyb3AgaXMgMy41XHUwMEIwRiwgbm90IDM1XHUwMEIwRi4nLFxuICAgICAgICAgICdUaGUgZ2FyZGVuIGFjdHVhbGx5IHdhcm1lZCB0aGUgcm9vZiBieSAzLjVcdTAwQjBGLicsXG4gICAgICAgICAgJ1RoZSBtZWFzdXJlbWVudHMgd2VyZSB0YWtlbiBhdCBtaWRuaWdodCBpbnN0ZWFkIG9mIGFmdGVybm9vbi4nLFxuICAgICAgICBdLFxuICAgICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICAgIGNvcnJlY3RGZWVkYmFjazpcbiAgICAgICAgICAnRmFjdC1jaGVjayBzYXZlZCB0aGUgaXNzdWUhIENhdGNoaW5nIGEgbWlzc2luZyBkZWNpbWFsICgzLjVcdTAwQjBGIHZzLiAzNVx1MDBCMEYpIGlzIGNsYXNzaWMgbmV3c3Jvb20gcHJlY2lzaW9uLicsXG4gICAgICAgIHdyb25nRmVlZGJhY2s6XG4gICAgICAgICAgJ0NvbXBhcmUgdGhlIG51bWJlciBpbiBDbGFpbSBEIChcIjM1XHUwMEIwRlwiKSB3aXRoIHRoZSBleGFjdCBudW1iZXIgcmVjb3JkZWQgaW4gU1JDLTQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3ByZWFkU2xvdFNwZWMge1xuICBzbG90RGVza0lkOiBEZXNrSWQ7XG4gIHBhZ2VTaWRlOiAnbGVmdCcgfCAncmlnaHQnO1xuICBzbG90TnVtYmVyOiBudW1iZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG4gIGhpbnQ6IHN0cmluZztcbn1cblxuZXhwb3J0IGNvbnN0IFNQUkVBRF9TTE9UUzogU3ByZWFkU2xvdFNwZWNbXSA9IFtcbiAge1xuICAgIHNsb3REZXNrSWQ6ICdsaXRlcmFyeScsXG4gICAgcGFnZVNpZGU6ICdsZWZ0JyxcbiAgICBzbG90TnVtYmVyOiAxLFxuICAgIGxhYmVsOiAnUGFnZSAyIFx1MDBCNyBMaXRlcmFyeSBTcG90bGlnaHQnLFxuICAgIGhpbnQ6ICdQbGFjZSB0aGUgYXBwcm92ZWQgTGl0ZXJhcnkgRmljdGlvbiBmZWF0dXJlIGhlcmUnLFxuICB9LFxuICB7XG4gICAgc2xvdERlc2tJZDogJ29wZWQnLFxuICAgIHBhZ2VTaWRlOiAnbGVmdCcsXG4gICAgc2xvdE51bWJlcjogMixcbiAgICBsYWJlbDogJ1BhZ2UgMiBcdTAwQjcgVm9pY2VzICYgRGViYXRlJyxcbiAgICBoaW50OiAnUGxhY2UgdGhlIGF1ZGl0ZWQgT3AtRWQgY29sdW1uIGhlcmUnLFxuICB9LFxuICB7XG4gICAgc2xvdERlc2tJZDogJ3N5bnRheCcsXG4gICAgcGFnZVNpZGU6ICdyaWdodCcsXG4gICAgc2xvdE51bWJlcjogMyxcbiAgICBsYWJlbDogJ1BhZ2UgMyBcdTAwQjcgQ2FtcHVzIFNjaWVuY2UnLFxuICAgIGhpbnQ6ICdQbGFjZSB0aGUgcmV2aXNlZCBTY2llbmNlIEZlYXR1cmUgaGVyZScsXG4gIH0sXG4gIHtcbiAgICBzbG90RGVza0lkOiAnY2l0YXRpb25zJyxcbiAgICBwYWdlU2lkZTogJ3JpZ2h0JyxcbiAgICBzbG90TnVtYmVyOiA0LFxuICAgIGxhYmVsOiAnUGFnZSAzIFx1MDBCNyBTb3VyY2VzICYgTWFzdGhlYWQnLFxuICAgIGhpbnQ6ICdQbGFjZSB0aGUgRmFjdC1DaGVjayAmIENpdGF0aW9ucyBsZWRnZXIgaGVyZScsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBERVNLX0NPTkZJR1MsIERFU0tfT1JERVIgfSBmcm9tICcuLi9kYXRhL2VkaXRvcmlhbENvbnRlbnQnO1xuaW1wb3J0IHR5cGUgeyBEZXNrSWQsIERlc2tQcm9ncmVzcywgTmV3c3Jvb21TdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBHYW1lRXZlbnRzIHtcbiAgY2hhbmdlOiAoc3RhdGU6IE5ld3Nyb29tU3RhdGUpID0+IHZvaWQ7XG4gIGRlc2tBcHByb3ZlZDogKGRlc2tJZDogRGVza0lkKSA9PiB2b2lkO1xuICBzbG90UGxhY2VkOiAoZGVza0lkOiBEZXNrSWQpID0+IHZvaWQ7XG4gIHB1Ymxpc2hlZDogKHN0YXRlOiBOZXdzcm9vbVN0YXRlKSA9PiB2b2lkO1xufVxuXG5jb25zdCBERUFETElORV9TRUNPTkRTID0gNDU7XG5cbmZ1bmN0aW9uIGNyZWF0ZUluaXRpYWxEZXNrUHJvZ3Jlc3MoKTogUmVjb3JkPERlc2tJZCwgRGVza1Byb2dyZXNzPiB7XG4gIHJldHVybiB7XG4gICAgbGl0ZXJhcnk6IHsgY29tcGxldGVkOiBmYWxzZSwgY3VycmVudEluZGV4OiAwLCBzb2x2ZWRJZHM6IFtdLCBmaXJzdFRyeUNvcnJlY3Q6IDAsIGF0dGVtcHRzOiAwIH0sXG4gICAgb3BlZDogeyBjb21wbGV0ZWQ6IGZhbHNlLCBjdXJyZW50SW5kZXg6IDAsIHNvbHZlZElkczogW10sIGZpcnN0VHJ5Q29ycmVjdDogMCwgYXR0ZW1wdHM6IDAgfSxcbiAgICBzeW50YXg6IHsgY29tcGxldGVkOiBmYWxzZSwgY3VycmVudEluZGV4OiAwLCBzb2x2ZWRJZHM6IFtdLCBmaXJzdFRyeUNvcnJlY3Q6IDAsIGF0dGVtcHRzOiAwIH0sXG4gICAgY2l0YXRpb25zOiB7IGNvbXBsZXRlZDogZmFsc2UsIGN1cnJlbnRJbmRleDogMCwgc29sdmVkSWRzOiBbXSwgZmlyc3RUcnlDb3JyZWN0OiAwLCBhdHRlbXB0czogMCB9LFxuICB9O1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVN0b3JlIGV4dGVuZHMgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+IHtcbiAgcHVibGljIHN0YXRlOiBOZXdzcm9vbVN0YXRlO1xuICBwcml2YXRlIHF1ZXN0aW9uVHJpZWRXcm9uZzogU2V0PHN0cmluZz4gPSBuZXcgU2V0KCk7XG4gIHByaXZhdGUgbGFzdFRpY2tTZWNvbmQgPSBERUFETElORV9TRUNPTkRTO1xuICBwcml2YXRlIG9uVGlja0NhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3Rvcihpbml0aWFsTXV0ZWQgPSBmYWxzZSkge1xuICAgIHN1cGVyKCk7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuYnVpbGRGcmVzaFN0YXRlKGluaXRpYWxNdXRlZCk7XG4gIH1cblxuICBwdWJsaWMgc2V0T25UaWNrKGNiOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5vblRpY2tDYWxsYmFjayA9IGNiO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEZyZXNoU3RhdGUobXV0ZWQ6IGJvb2xlYW4pOiBOZXdzcm9vbVN0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgcGhhc2U6ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGxpdmVzOiA0LFxuICAgICAgYWN0aXZlRGVzazogbnVsbCxcbiAgICAgIGFwcHJvdmVkRGVza3M6IFtdLFxuICAgICAgZGVza1Byb2dyZXNzOiBjcmVhdGVJbml0aWFsRGVza1Byb2dyZXNzKCksXG4gICAgICBkZWFkbGluZVJlbWFpbmluZzogREVBRExJTkVfU0VDT05EUyxcbiAgICAgIGRlYWRsaW5lVG90YWw6IERFQURMSU5FX1NFQ09ORFMsXG4gICAgICBwbGFjZWRTbG90czoge30sXG4gICAgICBzZWxlY3RlZFByb29mOiBudWxsLFxuICAgICAgcHVibGlzaGVkUGFnZTogMCxcbiAgICAgIGFjY3VyYWN5OiAxMDAsXG4gICAgICBkZWFkbGluZUJvbnVzOiAwLFxuICAgICAgcmFua1RpdGxlOiAnRWRpdG9yLWluLUNoaWVmJyxcbiAgICAgIG11dGVkLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJvbGU6ICdFZGl0b3ItaW4tQ2hpZWYnLFxuICAgICAgICBkZXNrc0NvbXBsZXRlZDogMCxcbiAgICAgICAgdG90YWxEZXNrczogREVTS19PUkRFUi5sZW5ndGgsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgcmVzZXQoKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLnN0YXRlLm11dGVkO1xuICAgIHRoaXMucXVlc3Rpb25UcmllZFdyb25nLmNsZWFyKCk7XG4gICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IERFQURMSU5FX1NFQ09ORFM7XG4gICAgdGhpcy5zdGF0ZSA9IHRoaXMuYnVpbGRGcmVzaFN0YXRlKG11dGVkKTtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN0YXRlLnBoYXNlID0gJ2h1Yic7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBlbnRlck5ld3Nyb29tKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnBoYXNlICE9PSAndGl0bGUnKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGF0ZS5waGFzZSA9ICdodWInO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgb3BlbkRlc2soZGVza0lkOiBEZXNrSWQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSAhPT0gJ2h1YicgJiYgdGhpcy5zdGF0ZS5waGFzZSAhPT0gJ2Rlc2snKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5hY3RpdmVEZXNrID0gZGVza0lkO1xuICAgIHRoaXMuc3RhdGUucGhhc2UgPSAnZGVzayc7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBjbG9zZURlc2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUucGhhc2UgIT09ICdkZXNrJykgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlRGVzayA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5waGFzZSA9ICdodWInO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0QW5zd2VyKFxuICAgIGRlc2tJZDogRGVza0lkLFxuICAgIG9wdGlvbkluZGV4OiBudW1iZXJcbiAgKTogeyBjb3JyZWN0OiBib29sZWFuOyBmZWVkYmFjazogc3RyaW5nOyBkZXNrSnVzdENvbXBsZXRlZDogYm9vbGVhbiB9IHtcbiAgICBjb25zdCBjb25maWcgPSBERVNLX0NPTkZJR1NbZGVza0lkXTtcbiAgICBjb25zdCBwcm9nID0gdGhpcy5zdGF0ZS5kZXNrUHJvZ3Jlc3NbZGVza0lkXTtcbiAgICBjb25zdCBjaGFsbGVuZ2UgPSBjb25maWcuY2hhbGxlbmdlc1twcm9nLmN1cnJlbnRJbmRleF07XG4gICAgaWYgKCFjaGFsbGVuZ2UpIHtcbiAgICAgIHJldHVybiB7IGNvcnJlY3Q6IHRydWUsIGZlZWRiYWNrOiAnJywgZGVza0p1c3RDb21wbGV0ZWQ6IGZhbHNlIH07XG4gICAgfVxuXG4gICAgcHJvZy5hdHRlbXB0cyArPSAxO1xuICAgIGNvbnN0IGlzQ29ycmVjdCA9IG9wdGlvbkluZGV4ID09PSBjaGFsbGVuZ2UuY29ycmVjdEluZGV4O1xuXG4gICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgaWYgKCFwcm9nLnNvbHZlZElkcy5pbmNsdWRlcyhjaGFsbGVuZ2UuaWQpKSB7XG4gICAgICAgIHByb2cuc29sdmVkSWRzLnB1c2goY2hhbGxlbmdlLmlkKTtcbiAgICAgICAgY29uc3QgZmlyc3RUcnkgPSAhdGhpcy5xdWVzdGlvblRyaWVkV3JvbmcuaGFzKGNoYWxsZW5nZS5pZCk7XG4gICAgICAgIGlmIChmaXJzdFRyeSkge1xuICAgICAgICAgIHByb2cuZmlyc3RUcnlDb3JyZWN0ICs9IDE7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSAxMDA7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSA2MDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5yZWNvbXB1dGVBY2N1cmFjeSgpO1xuICAgICAgY29uc3QgYWxsU29sdmVkID0gcHJvZy5zb2x2ZWRJZHMubGVuZ3RoID49IGNvbmZpZy5jaGFsbGVuZ2VzLmxlbmd0aDtcbiAgICAgIGlmIChhbGxTb2x2ZWQgJiYgIXByb2cuY29tcGxldGVkKSB7XG4gICAgICAgIHByb2cuY29tcGxldGVkID0gdHJ1ZTtcbiAgICAgICAgaWYgKCF0aGlzLnN0YXRlLmFwcHJvdmVkRGVza3MuaW5jbHVkZXMoZGVza0lkKSkge1xuICAgICAgICAgIHRoaXMuc3RhdGUuYXBwcm92ZWREZXNrcy5wdXNoKGRlc2tJZCk7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSAxNTA7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zdGF0ZS5wbGF5ZXIuZGVza3NDb21wbGV0ZWQgPSB0aGlzLnN0YXRlLmFwcHJvdmVkRGVza3MubGVuZ3RoO1xuICAgICAgICB0aGlzLmVtaXQoJ2Rlc2tBcHByb3ZlZCcsIGRlc2tJZCk7XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgY29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6IGNoYWxsZW5nZS5jb3JyZWN0RmVlZGJhY2ssXG4gICAgICAgIGRlc2tKdXN0Q29tcGxldGVkOiBhbGxTb2x2ZWQsXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnF1ZXN0aW9uVHJpZWRXcm9uZy5hZGQoY2hhbGxlbmdlLmlkKTtcbiAgICAgIHRoaXMucmVjb21wdXRlQWNjdXJhY3koKTtcbiAgICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6IGNoYWxsZW5nZS53cm9uZ0ZlZWRiYWNrLFxuICAgICAgICBkZXNrSnVzdENvbXBsZXRlZDogZmFsc2UsXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlRGVza1F1ZXN0aW9uKGRlc2tJZDogRGVza0lkKTogdm9pZCB7XG4gICAgY29uc3QgY29uZmlnID0gREVTS19DT05GSUdTW2Rlc2tJZF07XG4gICAgY29uc3QgcHJvZyA9IHRoaXMuc3RhdGUuZGVza1Byb2dyZXNzW2Rlc2tJZF07XG4gICAgaWYgKHByb2cuY3VycmVudEluZGV4IDwgY29uZmlnLmNoYWxsZW5nZXMubGVuZ3RoIC0gMSkge1xuICAgICAgcHJvZy5jdXJyZW50SW5kZXggKz0gMTtcbiAgICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFsbERlc2tzQXBwcm92ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuc3RhdGUuYXBwcm92ZWREZXNrcy5sZW5ndGggPj0gREVTS19PUkRFUi5sZW5ndGg7XG4gIH1cblxuICBwdWJsaWMgc3RhcnREZWFkbGluZVJ1c2goKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFsbERlc2tzQXBwcm92ZWQoKSkgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuYWN0aXZlRGVzayA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5waGFzZSA9ICdkZWFkbGluZSc7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGF0ZS5kZWFkbGluZVJlbWFpbmluZyA9IERFQURMSU5FX1NFQ09ORFM7XG4gICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IERFQURMSU5FX1NFQ09ORFM7XG4gICAgdGhpcy5zdGF0ZS5wbGFjZWRTbG90cyA9IHt9O1xuICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRQcm9vZiA9IG51bGw7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RQcm9vZihkZXNrSWQ6IERlc2tJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnBoYXNlICE9PSAnZGVhZGxpbmUnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RhdGUucGxhY2VkU2xvdHNbZGVza0lkXSkgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuc2VsZWN0ZWRQcm9vZiA9IHRoaXMuc3RhdGUuc2VsZWN0ZWRQcm9vZiA9PT0gZGVza0lkID8gbnVsbCA6IGRlc2tJZDtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScsIHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHBsYWNlUHJvb2ZJblNsb3Qoc2xvdERlc2tJZDogRGVza0lkLCBwcm9vZkRlc2tJZD86IERlc2tJZCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnN0YXRlLnBoYXNlICE9PSAnZGVhZGxpbmUnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY2hvc2VuID0gcHJvb2ZEZXNrSWQgPz8gdGhpcy5zdGF0ZS5zZWxlY3RlZFByb29mO1xuICAgIGlmICghY2hvc2VuKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuc3RhdGUucGxhY2VkU2xvdHNbc2xvdERlc2tJZF0pIHJldHVybiBmYWxzZTtcblxuICAgIGlmIChjaG9zZW4gPT09IHNsb3REZXNrSWQpIHtcbiAgICAgIHRoaXMuc3RhdGUucGxhY2VkU2xvdHNbc2xvdERlc2tJZF0gPSBjaG9zZW47XG4gICAgICB0aGlzLnN0YXRlLnNlbGVjdGVkUHJvb2YgPSBudWxsO1xuICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSAxMjU7XG4gICAgICB0aGlzLmVtaXQoJ3Nsb3RQbGFjZWQnLCBzbG90RGVza0lkKTtcbiAgICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5kZWFkbGluZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZGVhZGxpbmVSZW1haW5pbmcgLSAyKTtcbiAgICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFsbFNsb3RzUGxhY2VkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiBERVNLX09SREVSLmV2ZXJ5KChpZCkgPT4gQm9vbGVhbih0aGlzLnN0YXRlLnBsYWNlZFNsb3RzW2lkXSkpO1xuICB9XG5cbiAgcHVibGljIHRpY2soZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5waGFzZSAhPT0gJ2RlYWRsaW5lJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLmFsbFNsb3RzUGxhY2VkKCkpIHJldHVybjtcblxuICAgIHRoaXMuc3RhdGUuZGVhZGxpbmVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmRlYWRsaW5lUmVtYWluaW5nIC0gZHRTZWNvbmRzKTtcbiAgICBjb25zdCB3aG9sZVNlYyA9IE1hdGguY2VpbCh0aGlzLnN0YXRlLmRlYWRsaW5lUmVtYWluaW5nKTtcbiAgICBpZiAod2hvbGVTZWMgPCB0aGlzLmxhc3RUaWNrU2Vjb25kKSB7XG4gICAgICB0aGlzLmxhc3RUaWNrU2Vjb25kID0gd2hvbGVTZWM7XG4gICAgICBpZiAod2hvbGVTZWMgPD0gMTAgJiYgd2hvbGVTZWMgPiAwKSB7XG4gICAgICAgIHRoaXMub25UaWNrQ2FsbGJhY2s/LigpO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcHVibGlzaElzc3VlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hbGxTbG90c1BsYWNlZCgpKSByZXR1cm47XG4gICAgY29uc3QgYm9udXMgPSBNYXRoLnJvdW5kKHRoaXMuc3RhdGUuZGVhZGxpbmVSZW1haW5pbmcgKiAxMCk7XG4gICAgdGhpcy5zdGF0ZS5kZWFkbGluZUJvbnVzID0gYm9udXM7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSArPSBib251cztcbiAgICB0aGlzLnJlY29tcHV0ZUFjY3VyYWN5KCk7XG4gICAgdGhpcy5zdGF0ZS5yYW5rVGl0bGUgPSB0aGlzLmNvbXB1dGVSYW5rKHRoaXMuc3RhdGUuYWNjdXJhY3ksIHRoaXMuc3RhdGUuZGVhZGxpbmVSZW1haW5pbmcpO1xuICAgIHRoaXMuc3RhdGUucGhhc2UgPSAncHVibGlzaGVkJztcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zdGF0ZS5wdWJsaXNoZWRQYWdlID0gMDtcbiAgICB0aGlzLmVtaXQoJ3B1Ymxpc2hlZCcsIHRoaXMuc3RhdGUpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJywgdGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UHVibGlzaGVkUGFnZShwYWdlSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigzLCBwYWdlSW5kZXgpKTtcbiAgICBpZiAoY2xhbXBlZCAhPT0gdGhpcy5zdGF0ZS5wdWJsaXNoZWRQYWdlKSB7XG4gICAgICB0aGlzLnN0YXRlLnB1Ymxpc2hlZFBhZ2UgPSBjbGFtcGVkO1xuICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLm11dGVkID0gbXV0ZWQ7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnLCB0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlQWNjdXJhY3koKTogdm9pZCB7XG4gICAgbGV0IHNvbHZlZCA9IDA7XG4gICAgbGV0IGZpcnN0VHJ5ID0gMDtcbiAgICBmb3IgKGNvbnN0IGlkIG9mIERFU0tfT1JERVIpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnN0YXRlLmRlc2tQcm9ncmVzc1tpZF07XG4gICAgICBzb2x2ZWQgKz0gcC5zb2x2ZWRJZHMubGVuZ3RoO1xuICAgICAgZmlyc3RUcnkgKz0gcC5maXJzdFRyeUNvcnJlY3Q7XG4gICAgfVxuICAgIHRoaXMuc3RhdGUuYWNjdXJhY3kgPSBzb2x2ZWQgPiAwID8gTWF0aC5yb3VuZCgoZmlyc3RUcnkgLyBzb2x2ZWQpICogMTAwKSA6IDEwMDtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVJhbmsoYWNjdXJhY3k6IG51bWJlciwgdGltZUxlZnQ6IG51bWJlcik6IHN0cmluZyB7XG4gICAgaWYgKGFjY3VyYWN5ID49IDkwICYmIHRpbWVMZWZ0ID49IDE1KSByZXR1cm4gJ1B1bGl0emVyLUJvdW5kIEVkaXRvci1pbi1DaGllZic7XG4gICAgaWYgKGFjY3VyYWN5ID49IDgwKSByZXR1cm4gJ1N0YXIgTWFuYWdpbmcgRWRpdG9yJztcbiAgICBpZiAoYWNjdXJhY3kgPj0gNjUpIHJldHVybiAnU2VuaW9yIENvcHkgQ2hpZWYnO1xuICAgIHJldHVybiAnUmlzaW5nIE5ld3Nyb29tIEVkaXRvcic7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBERVNLX0NPTkZJR1MsIERFU0tfT1JERVIgfSBmcm9tICcuLi9kYXRhL2VkaXRvcmlhbENvbnRlbnQnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RvcmUgfSBmcm9tICcuLi9zdGF0ZS9nYW1lU3RvcmUnO1xuaW1wb3J0IHR5cGUgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuLi9hdWRpby9zb3VuZE1hbmFnZXInO1xuaW1wb3J0IHR5cGUgeyBEZXNrSWQsIE5ld3Nyb29tU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBEZXNrTm9kZSB7XG4gIGlkOiBEZXNrSWQ7XG4gIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGdsb3c6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGJhZGdlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYmFkZ2VUaXRsZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGJhZGdlU3RhdHVzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgc2VhbDogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG4gIGhvdmVyZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBEdXN0TW90ZSB7XG4gIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYmFzZUFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBOZXdzcm9vbVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzdG9yZSE6IEdhbWVTdG9yZTtcbiAgcHJpdmF0ZSBzZnghOiBTb3VuZE1hbmFnZXI7XG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdmlnbmV0dGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGFibGVDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHRhYmxlR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHByaXZhdGUgdGFibGVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdGFibGVTdGF0dXNUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGFibGVTbG90Q2FyZHM6IFJlY29yZDxEZXNrSWQsIFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI+ID0ge30gYXMgUmVjb3JkPFxuICAgIERlc2tJZCxcbiAgICBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyXG4gID47XG4gIHByaXZhdGUgZGVza05vZGVzOiBSZWNvcmQ8RGVza0lkLCBEZXNrTm9kZT4gPSB7fSBhcyBSZWNvcmQ8RGVza0lkLCBEZXNrTm9kZT47XG4gIHByaXZhdGUgZHVzdE1vdGVzOiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgc3RvcmVMaXN0ZW5lcj86IChzdGF0ZTogTmV3c3Jvb21TdGF0ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBhcHByb3ZlZExpc3RlbmVyPzogKGRlc2tJZDogRGVza0lkKSA9PiB2b2lkO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdOZXdzcm9vbVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXREZXBlbmRlbmNpZXMoc3RvcmU6IEdhbWVTdG9yZSwgc2Z4OiBTb3VuZE1hbmFnZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0b3JlID0gc3RvcmU7XG4gICAgdGhpcy5zZnggPSBzZng7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbmV3c3Jvb21fZmxvb3InLCAnYXNzZXRzL2JhY2tncm91bmRzL25ld3Nyb29tX2Zsb29yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19saXRlcmFyeScsICdhc3NldHMvc3ByaXRlcy9kZXNrX2xpdGVyYXJ5LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19vcGVkJywgJ2Fzc2V0cy9zcHJpdGVzL2Rlc2tfb3BlZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Rlc2tfc3ludGF4JywgJ2Fzc2V0cy9zcHJpdGVzL2Rlc2tfc3ludGF4LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19jaXRhdGlvbnMnLCAnYXNzZXRzL3Nwcml0ZXMvZGVza19jaXRhdGlvbnMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsYXlvdXRfdGFibGUnLCAnYXNzZXRzL3Nwcml0ZXMvbGF5b3V0X3RhYmxlLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcbiAgICB0aGlzLmRlc2tOb2RlcyA9IHt9IGFzIFJlY29yZDxEZXNrSWQsIERlc2tOb2RlPjtcbiAgICB0aGlzLnRhYmxlU2xvdENhcmRzID0ge30gYXMgUmVjb3JkPERlc2tJZCwgUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcj47XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGZsb29yXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICduZXdzcm9vbV9mbG9vcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBTdWJ0bGUgd2FybSBhcmNoaXRlY3R1cmFsIHZpZ25ldHRlXG4gICAgdGhpcy52aWduZXR0ZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG5cbiAgICAvLyBDZW50cmFsIExpdmUgUHJpbnQgUHJldmlldyBUYWJsZVxuICAgIHRoaXMuY3JlYXRlTGF5b3V0VGFibGUoKTtcblxuICAgIC8vIEZvdXIgR2xvd2luZyBFZGl0b3JpYWwgV29ya3N0YXRpb25zXG4gICAgZm9yIChjb25zdCBpZCBvZiBERVNLX09SREVSKSB7XG4gICAgICB0aGlzLmNyZWF0ZURlc2tOb2RlKGlkKTtcbiAgICB9XG5cbiAgICAvLyBGbG9hdGluZyBzdW5saXQgbmV3c3Jvb20gZHVzdCBtb3Rlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjI7IGkrKykge1xuICAgICAgY29uc3QgYXJjID0gdGhpcy5hZGRcbiAgICAgICAgLmNpcmNsZShcbiAgICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKDQwLCBNYXRoLm1heCgxMjAsIHRoaXMuc2NhbGUud2lkdGggLSA0MCkpLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNjAsIE1hdGgubWF4KDE0MCwgdGhpcy5zY2FsZS5oZWlnaHQgLSA2MCkpLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxLjQsIDMuMiksXG4gICAgICAgICAgMHhmZmY2ZGQsXG4gICAgICAgICAgMC4zNVxuICAgICAgICApXG4gICAgICAgIC5zZXREZXB0aCgyNSk7XG4gICAgICB0aGlzLmR1c3RNb3Rlcy5wdXNoKHtcbiAgICAgICAgZ2Z4OiBhcmMsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTgsIDEyKSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTAsIC0zKSxcbiAgICAgICAgYmFzZUFscGhhOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4xOCwgMC40OCksXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gSW5pdGlhbCByZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMubGF5b3V0V29ybGQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gU3luYyB3aXRoIGN1cnJlbnQgc3RvcmUgc3RhdGVcbiAgICBpZiAodGhpcy5zdG9yZSkge1xuICAgICAgdGhpcy5zeW5jRnJvbVN0YXRlKHRoaXMuc3RvcmUuc3RhdGUpO1xuICAgICAgdGhpcy5zdG9yZUxpc3RlbmVyID0gKHN0YXRlKSA9PiB0aGlzLnN5bmNGcm9tU3RhdGUoc3RhdGUpO1xuICAgICAgdGhpcy5hcHByb3ZlZExpc3RlbmVyID0gKGRlc2tJZCkgPT4gdGhpcy5jZWxlYnJhdGVEZXNrQXBwcm92YWwoZGVza0lkKTtcbiAgICAgIHRoaXMuc3RvcmUub24oJ2NoYW5nZScsIHRoaXMuc3RvcmVMaXN0ZW5lcik7XG4gICAgICB0aGlzLnN0b3JlLm9uKCdkZXNrQXBwcm92ZWQnLCB0aGlzLmFwcHJvdmVkTGlzdGVuZXIpO1xuICAgIH1cblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRXb3JsZChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zdG9yZSAmJiB0aGlzLnN0b3JlTGlzdGVuZXIpIHtcbiAgICAgICAgdGhpcy5zdG9yZS5vZmYoJ2NoYW5nZScsIHRoaXMuc3RvcmVMaXN0ZW5lcik7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zdG9yZSAmJiB0aGlzLmFwcHJvdmVkTGlzdGVuZXIpIHtcbiAgICAgICAgdGhpcy5zdG9yZS5vZmYoJ2Rlc2tBcHByb3ZlZCcsIHRoaXMuYXBwcm92ZWRMaXN0ZW5lcik7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUxheW91dFRhYmxlKCk6IHZvaWQge1xuICAgIHRoaXMudGFibGVDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuXG4gICAgdGhpcy50YWJsZUdsb3cgPSB0aGlzLmFkZC5jaXJjbGUoMCwgNjgsIDE3NSwgMHhmNTllMGIsIDAuMTQpO1xuICAgIHRoaXMudGFibGVTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdsYXlvdXRfdGFibGUnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICB0aGlzLnRhYmxlQ29udGFpbmVyLmFkZChbdGhpcy50YWJsZUdsb3csIHRoaXMudGFibGVTcHJpdGVdKTtcblxuICAgIC8vIDQgbWluaWF0dXJlIGxpdmUgcHJvb2YgY2FyZHMgb24gdG9wIG9mIHRoZSBsaWdodC10YWJsZSBzcHJlYWRcbiAgICBjb25zdCBzbG90T2Zmc2V0czogUmVjb3JkPERlc2tJZCwgeyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IHtcbiAgICAgIGxpdGVyYXJ5OiB7IHg6IC01NiwgeTogMTIgfSxcbiAgICAgIG9wZWQ6IHsgeDogLTU2LCB5OiA1NCB9LFxuICAgICAgc3ludGF4OiB7IHg6IDUyLCB5OiAxMiB9LFxuICAgICAgY2l0YXRpb25zOiB7IHg6IDUyLCB5OiA1NCB9LFxuICAgIH07XG5cbiAgICBmb3IgKGNvbnN0IGlkIG9mIERFU0tfT1JERVIpIHtcbiAgICAgIGNvbnN0IGNmZyA9IERFU0tfQ09ORklHU1tpZF07XG4gICAgICBjb25zdCBwb3MgPSBzbG90T2Zmc2V0c1tpZF07XG4gICAgICBjb25zdCBjYXJkID0gdGhpcy5hZGQuY29udGFpbmVyKHBvcy54LCBwb3MueSk7XG5cbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgcmVjdC5maWxsU3R5bGUoMHhmZmZkZjgsIDAuOTYpO1xuICAgICAgcmVjdC5saW5lU3R5bGUoMi41LCBjZmcuYWNjZW50SW50LCAxKTtcbiAgICAgIHJlY3QuZmlsbFJvdW5kZWRSZWN0KC00NCwgLTE3LCA4OCwgMzQsIDQpO1xuICAgICAgcmVjdC5zdHJva2VSb3VuZGVkUmVjdCgtNDQsIC0xNywgODgsIDM0LCA0KTtcbiAgICAgIC8vIFRpbnkgaGVhZGxpbmUgYmFyXG4gICAgICByZWN0LmZpbGxTdHlsZShjZmcuYWNjZW50SW50LCAwLjkpO1xuICAgICAgcmVjdC5maWxsUmVjdCgtMzgsIC0xMiwgNDYsIDUpO1xuICAgICAgLy8gVGlueSBjb3B5IGxpbmVzXG4gICAgICByZWN0LmZpbGxTdHlsZSgweDc4NzE2YywgMC41NSk7XG4gICAgICByZWN0LmZpbGxSZWN0KC0zOCwgLTIsIDc0LCAzKTtcbiAgICAgIHJlY3QuZmlsbFJlY3QoLTM4LCA0LCA2MiwgMyk7XG4gICAgICByZWN0LmZpbGxSZWN0KC0zOCwgMTAsIDUwLCAzKTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgyNiwgLTEwLCBjZmcuc2hvcnRMYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnOXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogY2ZnLmFjY2VudEhleCxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNhcmQuYWRkKFtyZWN0LCBsYWJlbF0pO1xuICAgICAgY2FyZC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMudGFibGVDb250YWluZXIuYWRkKGNhcmQpO1xuICAgICAgdGhpcy50YWJsZVNsb3RDYXJkc1tpZF0gPSBjYXJkO1xuICAgIH1cblxuICAgIC8vIENlbnRlciB0YWJsZSBiYWRnZSBjbGVhbmx5IGJlbG93IHRhYmxlIGxlZ3NcbiAgICBjb25zdCBwbGF0ZUJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBwbGF0ZUJnLmZpbGxTdHlsZSgweDFjMTkxNywgMC45NCk7XG4gICAgcGxhdGVCZy5saW5lU3R5bGUoMiwgMHhkOTc3MDYsIDAuOTUpO1xuICAgIHBsYXRlQmcuZmlsbFJvdW5kZWRSZWN0KC0xNTgsIDE5OCwgMzE2LCAzOCwgNik7XG4gICAgcGxhdGVCZy5zdHJva2VSb3VuZGVkUmVjdCgtMTU4LCAxOTgsIDMxNiwgMzgsIDYpO1xuXG4gICAgdGhpcy50YWJsZVN0YXR1c1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMjE3LCAnTElWRSBQUklOVCBQUkVWSUVXIFx1MDBCNyAwLzQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjRkFGNkVFJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMudGFibGVDb250YWluZXIuYWRkKFtwbGF0ZUJnLCB0aGlzLnRhYmxlU3RhdHVzVGV4dF0pO1xuXG4gICAgdGhpcy50YWJsZVNwcml0ZS5vbigncG9pbnRlcm92ZXInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdG9yZT8uc3RhdGUucGhhc2UgIT09ICdodWInKSByZXR1cm47XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLnRhYmxlU3ByaXRlLFxuICAgICAgICBzY2FsZVg6IDEuMDQsXG4gICAgICAgIHNjYWxlWTogMS4wNCxcbiAgICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMudGFibGVTcHJpdGUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLnRhYmxlU3ByaXRlLFxuICAgICAgICBzY2FsZVg6IDEsXG4gICAgICAgIHNjYWxlWTogMSxcbiAgICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMudGFibGVTcHJpdGUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnN0b3JlIHx8IHRoaXMuc3RvcmUuc3RhdGUucGhhc2UgIT09ICdodWInKSByZXR1cm47XG4gICAgICB2b2lkIHRoaXMuc2Z4Py51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgaWYgKHRoaXMuc3RvcmUuYWxsRGVza3NBcHByb3ZlZCgpKSB7XG4gICAgICAgIHRoaXMuc2Z4Py5wbGF5KCdwYWdlX2ZsaXAnKTtcbiAgICAgICAgdGhpcy5zdG9yZS5zdGFydERlYWRsaW5lUnVzaCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZng/LnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogdGhpcy50YWJsZUNvbnRhaW5lcixcbiAgICAgICAgICB5OiB0aGlzLnRhYmxlQ29udGFpbmVyLnkgLSA2LFxuICAgICAgICAgIGR1cmF0aW9uOiAxMDAsXG4gICAgICAgICAgeW95bzogdHJ1ZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZURlc2tOb2RlKGlkOiBEZXNrSWQpOiB2b2lkIHtcbiAgICBjb25zdCBjZmcgPSBERVNLX0NPTkZJR1NbaWRdO1xuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMik7XG5cbiAgICBjb25zdCBnbG93ID0gdGhpcy5hZGQuY2lyY2xlKDAsIDc0LCAxNDYsIGNmZy5hY2NlbnRJbnQsIDAuMjIpO1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgY2ZnLnNwcml0ZUtleSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgLy8gRGllZ2V0aWMgbmFtZXBsYXRlIGNsZWFubHkgYmVsb3cgZGVzayBsZWdzXG4gICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5kcmF3QmFkZ2VCZyhiYWRnZUJnLCBjZmcuYWNjZW50SW50LCBmYWxzZSk7XG5cbiAgICBjb25zdCBiYWRnZVRpdGxlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDIxMCwgY2ZnLm5hbWUudG9VcHBlckNhc2UoKSwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzFDMTkxNycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICBjb25zdCBiYWRnZVN0YXR1cyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAyMzEsIGNmZy5yb2xlU3VidGl0bGUsIHtcbiAgICAgICAgZm9udEZhbWlseTogJy1hcHBsZS1zeXN0ZW0sIEJsaW5rTWFjU3lzdGVtRm9udCwgU2Vnb2UgVUksIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICc2MDAnLFxuICAgICAgICBjb2xvcjogJyM1NzUzNEUnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgLy8gQXBwcm92ZWQgc3RhbXAgc2VhbCBvbiBjb3JuZXIgb2YgZGVza1xuICAgIGNvbnN0IHNlYWwgPSB0aGlzLmFkZC5jb250YWluZXIoODQsIC0xOCkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgY29uc3Qgc2VhbEJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBzZWFsQmcuZmlsbFN0eWxlKDB4ZGNmY2U3LCAwLjk2KTtcbiAgICBzZWFsQmcubGluZVN0eWxlKDMsIDB4MTU4MDNkLCAxKTtcbiAgICBzZWFsQmcuZmlsbFJvdW5kZWRSZWN0KC01NCwgLTE2LCAxMDgsIDMyLCA1KTtcbiAgICBzZWFsQmcuc3Ryb2tlUm91bmRlZFJlY3QoLTU0LCAtMTYsIDEwOCwgMzIsIDUpO1xuICAgIGNvbnN0IHNlYWxUeHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0FQUFJPVkVEIFx1MjcxMycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ21vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMxNTgwM0QnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHNlYWwuYWRkKFtzZWFsQmcsIHNlYWxUeHRdKTtcbiAgICBzZWFsLnNldEFuZ2xlKC04KTtcblxuICAgIGNvbnRhaW5lci5hZGQoW2dsb3csIHNwcml0ZSwgYmFkZ2VCZywgYmFkZ2VUaXRsZSwgYmFkZ2VTdGF0dXMsIHNlYWxdKTtcblxuICAgIGNvbnN0IG5vZGU6IERlc2tOb2RlID0ge1xuICAgICAgaWQsXG4gICAgICBjb250YWluZXIsXG4gICAgICBzcHJpdGUsXG4gICAgICBnbG93LFxuICAgICAgYmFkZ2VCZyxcbiAgICAgIGJhZGdlVGl0bGUsXG4gICAgICBiYWRnZVN0YXR1cyxcbiAgICAgIHNlYWwsXG4gICAgICBiYXNlU2NhbGU6IDEsXG4gICAgICBob3ZlcmVkOiBmYWxzZSxcbiAgICB9O1xuICAgIHRoaXMuZGVza05vZGVzW2lkXSA9IG5vZGU7XG5cbiAgICBzcHJpdGUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RvcmU/LnN0YXRlLnBoYXNlICE9PSAnaHViJykgcmV0dXJuO1xuICAgICAgbm9kZS5ob3ZlcmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHNwcml0ZSxcbiAgICAgICAgc2NhbGVYOiAxLjA2LFxuICAgICAgICBzY2FsZVk6IDEuMDYsXG4gICAgICAgIHk6IC02LFxuICAgICAgICBkdXJhdGlvbjogMTUwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgc3ByaXRlLm9uKCdwb2ludGVyb3V0JywgKCkgPT4ge1xuICAgICAgbm9kZS5ob3ZlcmVkID0gZmFsc2U7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICAgIHNjYWxlWDogMSxcbiAgICAgICAgc2NhbGVZOiAxLFxuICAgICAgICB5OiAwLFxuICAgICAgICBkdXJhdGlvbjogMTUwLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgc3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5zdG9yZSB8fCB0aGlzLnN0b3JlLnN0YXRlLnBoYXNlICE9PSAnaHViJykgcmV0dXJuO1xuICAgICAgdm9pZCB0aGlzLnNmeD8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuc2Z4Py5wbGF5KCdjbGljaycpO1xuICAgICAgdGhpcy5zdG9yZS5vcGVuRGVzayhpZCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCYWRnZUJnKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgYWNjZW50SW50OiBudW1iZXIsIGFwcHJvdmVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgZy5jbGVhcigpO1xuICAgIGcuZmlsbFN0eWxlKGFwcHJvdmVkID8gMHhmMGZkZjQgOiAweGZhZjZlZSwgMC45Nik7XG4gICAgZy5saW5lU3R5bGUoMiwgYXBwcm92ZWQgPyAweDE1ODAzZCA6IDB4MWMxOTE3LCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCgtMTQyLCAxOTQsIDI4NCwgNTAsIDYpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLTE0MiwgMTk0LCAyODQsIDUwLCA2KTtcbiAgICBnLmZpbGxTdHlsZShhcHByb3ZlZCA/IDB4MTU4MDNkIDogYWNjZW50SW50LCAxKTtcbiAgICBnLmZpbGxSZWN0KC0xNDIsIDE5NCwgMjg0LCA1KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0V29ybGQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmcgfHwgIXRoaXMudGFibGVDb250YWluZXIpIHJldHVybjtcblxuICAgIC8vIENvdmVyLXNjYWxlIGJhY2tncm91bmRcbiAgICBjb25zdCBiZ1RleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCduZXdzcm9vbV9mbG9vcicpLmdldFNvdXJjZUltYWdlKCkgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICBjb25zdCBiZ1cgPSBiZ1RleD8ud2lkdGggfHwgMjA0ODtcbiAgICBjb25zdCBiZ0ggPSBiZ1RleD8uaGVpZ2h0IHx8IDEwMjQ7XG4gICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gYmdXLCBoZWlnaHQgLyBiZ0gpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24od2lkdGggLyAyLCBoZWlnaHQgLyAyKS5zZXRTY2FsZShjb3ZlclNjYWxlKTtcblxuICAgIC8vIFZpZ25ldHRlIGZyYW1lXG4gICAgdGhpcy52aWduZXR0ZS5jbGVhcigpO1xuICAgIHRoaXMudmlnbmV0dGUuZmlsbFN0eWxlKDB4MWMxOTE3LCAwLjE2KTtcbiAgICB0aGlzLnZpZ25ldHRlLmZpbGxSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuXG4gICAgLy8gQ29tcHV0ZSBjb21mb3J0YWJsZSBzY2FsZSBmb3IgZGVza3MgJiBjZW50ZXIgdGFibGUgYmFzZWQgb24gdmlld3BvcnRcbiAgICBjb25zdCBzYWZlVG9wID0gTWF0aC5tYXgoNjYsIGhlaWdodCAqIDAuMTEpO1xuICAgIGNvbnN0IHNhZmVCb3R0b20gPSBNYXRoLm1heCg1NCwgaGVpZ2h0ICogMC4wOSk7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDIyMCwgaGVpZ2h0IC0gc2FmZVRvcCAtIHNhZmVCb3R0b20pO1xuICAgIGNvbnN0IGNlbnRlclkgPSBzYWZlVG9wICsgdXNhYmxlSCAqIDAuNDU7XG4gICAgY29uc3QgY2VudGVyWCA9IHdpZHRoICogMC41O1xuXG4gICAgY29uc3QgcmVmU2NhbGUgPSBNYXRoLm1pbih3aWR0aCAvIDEyODAsIHVzYWJsZUggLyA2MDApO1xuICAgIGNvbnN0IGRlc2tTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHJlZlNjYWxlICogMC41OCwgMC4zMiwgMC42OCk7XG4gICAgY29uc3QgdGFibGVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHJlZlNjYWxlICogMC43MCwgMC4zOCwgMC44Mik7XG5cbiAgICB0aGlzLnRhYmxlQ29udGFpbmVyLnNldFBvc2l0aW9uKGNlbnRlclgsIGNlbnRlclkpLnNldFNjYWxlKHRhYmxlU2NhbGUpO1xuXG4gICAgY29uc3QgZHggPSBNYXRoLm1pbih3aWR0aCAqIDAuMzEsIDQxMCAqIHJlZlNjYWxlICsgNjUpO1xuICAgIGNvbnN0IGR5ID0gTWF0aC5taW4odXNhYmxlSCAqIDAuMjcsIDE1MiAqIHJlZlNjYWxlICsgMjApO1xuXG4gICAgY29uc3QgcG9zaXRpb25zOiBSZWNvcmQ8RGVza0lkLCB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0ge1xuICAgICAgbGl0ZXJhcnk6IHsgeDogY2VudGVyWCAtIGR4LCB5OiBjZW50ZXJZIC0gZHkgfSxcbiAgICAgIG9wZWQ6IHsgeDogY2VudGVyWCArIGR4LCB5OiBjZW50ZXJZIC0gZHkgfSxcbiAgICAgIHN5bnRheDogeyB4OiBjZW50ZXJYIC0gZHgsIHk6IGNlbnRlclkgKyBkeSAqIDAuOTIgfSxcbiAgICAgIGNpdGF0aW9uczogeyB4OiBjZW50ZXJYICsgZHgsIHk6IGNlbnRlclkgKyBkeSAqIDAuOTIgfSxcbiAgICB9O1xuXG4gICAgZm9yIChjb25zdCBpZCBvZiBERVNLX09SREVSKSB7XG4gICAgICBjb25zdCBub2RlID0gdGhpcy5kZXNrTm9kZXNbaWRdO1xuICAgICAgaWYgKCFub2RlKSBjb250aW51ZTtcbiAgICAgIG5vZGUuYmFzZVNjYWxlID0gZGVza1NjYWxlO1xuICAgICAgbm9kZS5jb250YWluZXIuc2V0UG9zaXRpb24ocG9zaXRpb25zW2lkXS54LCBwb3NpdGlvbnNbaWRdLnkpLnNldFNjYWxlKGRlc2tTY2FsZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzeW5jRnJvbVN0YXRlKHN0YXRlOiBOZXdzcm9vbVN0YXRlKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRhYmxlU3RhdHVzVGV4dCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY291bnQgPSBzdGF0ZS5hcHByb3ZlZERlc2tzLmxlbmd0aDtcbiAgICBpZiAoY291bnQgPj0gREVTS19PUkRFUi5sZW5ndGgpIHtcbiAgICAgIHRoaXMudGFibGVTdGF0dXNUZXh0LnNldFRleHQoJ1x1MjYwNSBSRUFEWSBcdTAwQjcgQ0xJQ0sgVE8gUFVCTElTSCBcdTI2MDUnKTtcbiAgICAgIHRoaXMudGFibGVTdGF0dXNUZXh0LnNldENvbG9yKCcjRkRFNjhBJyk7XG4gICAgICB0aGlzLnRhYmxlR2xvdy5zZXRGaWxsU3R5bGUoMHhmNTllMGIsIDAuMzYpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRhYmxlU3RhdHVzVGV4dC5zZXRUZXh0KGBMSVZFIFBSSU5UIFBSRVZJRVcgXHUwMEI3ICR7Y291bnR9LzQgQVBQUk9WRURgKTtcbiAgICAgIHRoaXMudGFibGVTdGF0dXNUZXh0LnNldENvbG9yKCcjRkFGNkVFJyk7XG4gICAgICB0aGlzLnRhYmxlR2xvdy5zZXRGaWxsU3R5bGUoMHhmNTllMGIsIDAuMTQpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgaWQgb2YgREVTS19PUkRFUikge1xuICAgICAgY29uc3QgYXBwcm92ZWQgPSBzdGF0ZS5hcHByb3ZlZERlc2tzLmluY2x1ZGVzKGlkKTtcbiAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLmRlc2tOb2Rlc1tpZF07XG4gICAgICBjb25zdCBjZmcgPSBERVNLX0NPTkZJR1NbaWRdO1xuICAgICAgaWYgKG5vZGUpIHtcbiAgICAgICAgbm9kZS5zZWFsLnNldFZpc2libGUoYXBwcm92ZWQpO1xuICAgICAgICB0aGlzLmRyYXdCYWRnZUJnKG5vZGUuYmFkZ2VCZywgY2ZnLmFjY2VudEludCwgYXBwcm92ZWQpO1xuICAgICAgICBjb25zdCBzb2x2ZWQgPSBzdGF0ZS5kZXNrUHJvZ3Jlc3NbaWRdLnNvbHZlZElkcy5sZW5ndGg7XG4gICAgICAgIGNvbnN0IHRvdGFsID0gY2ZnLmNoYWxsZW5nZXMubGVuZ3RoO1xuICAgICAgICBub2RlLmJhZGdlU3RhdHVzLnNldFRleHQoXG4gICAgICAgICAgYXBwcm92ZWQgPyAnQXBwcm92ZWQgZm9yIFByaW50IFx1MDBCNyBDbGljayB0byBSZXZpZXcnIDogYCR7Y2ZnLnJvbGVTdWJ0aXRsZX0gKCR7c29sdmVkfS8ke3RvdGFsfSlgXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLnRhYmxlU2xvdENhcmRzW2lkXTtcbiAgICAgIGlmIChjYXJkKSB7XG4gICAgICAgIGNhcmQuc2V0VmlzaWJsZShhcHByb3ZlZCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjZWxlYnJhdGVEZXNrQXBwcm92YWwoZGVza0lkOiBEZXNrSWQpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkID0gdGhpcy50YWJsZVNsb3RDYXJkc1tkZXNrSWRdO1xuICAgIGlmIChjYXJkKSB7XG4gICAgICBjYXJkLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICBjYXJkLnNldFNjYWxlKDAuMik7XG4gICAgICBjYXJkLnNldEFscGhhKDApO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY2FyZCxcbiAgICAgICAgc2NhbGVYOiAxLFxuICAgICAgICBzY2FsZVk6IDEsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IG5vZGUgPSB0aGlzLmRlc2tOb2Rlc1tkZXNrSWRdO1xuICAgIGlmIChub2RlKSB7XG4gICAgICBub2RlLnNlYWwuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIG5vZGUuc2VhbC5zZXRTY2FsZSgyLjApO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogbm9kZS5zZWFsLFxuICAgICAgICBzY2FsZVg6IDEsXG4gICAgICAgIHNjYWxlWTogMSxcbiAgICAgICAgZHVyYXRpb246IDM0MCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEsIDUwKSAvIDEwMDA7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuXG4gICAgLy8gQWR2YW5jZSBzdG9yZSB0aW1lciBkdXJpbmcgRGVhZGxpbmUgUnVzaFxuICAgIHRoaXMuc3RvcmU/LnRpY2soZHQpO1xuXG4gICAgLy8gU3VidGxlIHB1bHNpbmcgd29ya3N0YXRpb24gZ2xvdyBoYWxvc1xuICAgIGNvbnN0IHJlYWR5VG9QdWJsaXNoID0gdGhpcy5zdG9yZT8uYWxsRGVza3NBcHByb3ZlZCgpID8/IGZhbHNlO1xuICAgIGlmICh0aGlzLnRhYmxlR2xvdykge1xuICAgICAgY29uc3QgYmFzZSA9IHJlYWR5VG9QdWJsaXNoID8gMC4zNCA6IDAuMTQ7XG4gICAgICBjb25zdCBhbXAgPSByZWFkeVRvUHVibGlzaCA/IDAuMTQgOiAwLjA1O1xuICAgICAgdGhpcy50YWJsZUdsb3cuc2V0QWxwaGEoYmFzZSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIChyZWFkeVRvUHVibGlzaCA/IDQuMiA6IDEuOCkpICogYW1wKTtcbiAgICAgIGNvbnN0IHMgPSAxICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogKHJlYWR5VG9QdWJsaXNoID8gMy40IDogMS40KSkgKiAwLjA0O1xuICAgICAgdGhpcy50YWJsZUdsb3cuc2V0U2NhbGUocyk7XG4gICAgfVxuXG4gICAgREVTS19PUkRFUi5mb3JFYWNoKChpZCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBub2RlID0gdGhpcy5kZXNrTm9kZXNbaWRdO1xuICAgICAgaWYgKCFub2RlKSByZXR1cm47XG4gICAgICBjb25zdCBhcHByb3ZlZCA9IHRoaXMuc3RvcmU/LnN0YXRlLmFwcHJvdmVkRGVza3MuaW5jbHVkZXMoaWQpID8/IGZhbHNlO1xuICAgICAgY29uc3QgcHVsc2UgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjEgKyBpZHggKiAxLjQpO1xuICAgICAgY29uc3QgYmFzZUFscGhhID0gYXBwcm92ZWQgPyAwLjEyIDogbm9kZS5ob3ZlcmVkID8gMC4zOCA6IDAuMjI7XG4gICAgICBub2RlLmdsb3cuc2V0QWxwaGEoYmFzZUFscGhhICsgcHVsc2UgKiAwLjA2KTtcbiAgICAgIG5vZGUuZ2xvdy5zZXRTY2FsZSgxICsgcHVsc2UgKiAwLjA0KTtcbiAgICB9KTtcblxuICAgIC8vIEFtYmllbnQgZmxvYXRpbmcgZHVzdCBtb3Rlc1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG0uZ2Z4LnggKz0gbS52eCAqIGR0O1xuICAgICAgbS5nZngueSArPSBtLnZ5ICogZHQ7XG4gICAgICBtLmdmeC5zZXRBbHBoYShtLmJhc2VBbHBoYSArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuOCArIG0ucGhhc2UpICogMC4xNCk7XG4gICAgICBpZiAobS5nZngueSA8IC0xMCkgbS5nZngueSA9IGggKyAxMDtcbiAgICAgIGlmIChtLmdmeC54IDwgLTEwKSBtLmdmeC54ID0gdyArIDEwO1xuICAgICAgaWYgKG0uZ2Z4LnggPiB3ICsgMTApIG0uZ2Z4LnggPSAtMTA7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgREVTS19DT05GSUdTLCBERVNLX09SREVSLCBTUFJFQURfU0xPVFMgfSBmcm9tICcuLi9kYXRhL2VkaXRvcmlhbENvbnRlbnQnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RvcmUgfSBmcm9tICcuLi9zdGF0ZS9nYW1lU3RvcmUnO1xuaW1wb3J0IHR5cGUgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuLi9hdWRpby9zb3VuZE1hbmFnZXInO1xuaW1wb3J0IHR5cGUgeyBEZXNrSWQsIE5ld3Nyb29tU3RhdGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBPdmVybGF5Q29udHJvbGxlciB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RvcmU6IEdhbWVTdG9yZTtcbiAgcHJpdmF0ZSBzZng6IFNvdW5kTWFuYWdlcjtcblxuICAvLyBQZXItcXVlc3Rpb24gdHJhbnNpZW50IFVJIHN0YXRlIGluc2lkZSBEZXNrIHBhbmVsXG4gIHByaXZhdGUgbGFzdEZlZWRiYWNrOiB7IGNvcnJlY3Q6IGJvb2xlYW47IHRleHQ6IHN0cmluZzsgc2VsZWN0ZWRJZHg6IG51bWJlciB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hvd2luZ1N0YW1wRm9yRGVzazogRGVza0lkIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgd3JvbmdTbG90U2hha2U6IERlc2tJZCB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHJvb3Q6IEhUTUxFbGVtZW50LCBzdG9yZTogR2FtZVN0b3JlLCBzZng6IFNvdW5kTWFuYWdlcikge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5zdG9yZSA9IHN0b3JlO1xuICAgIHRoaXMuc2Z4ID0gc2Z4O1xuXG4gICAgdGhpcy5zdG9yZS5vbignY2hhbmdlJywgKHN0YXRlKSA9PiB7XG4gICAgICB0aGlzLnJlbmRlcihzdGF0ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlbmRlcih0aGlzLnN0b3JlLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhclRyYW5zaWVudCgpOiB2b2lkIHtcbiAgICB0aGlzLmxhc3RGZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5zaG93aW5nU3RhbXBGb3JEZXNrID0gbnVsbDtcbiAgICB0aGlzLndyb25nU2xvdFNoYWtlID0gbnVsbDtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoc3RhdGU6IE5ld3Nyb29tU3RhdGUpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBpZiAoc3RhdGUucGhhc2UgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucmVuZGVyVGl0bGUoc3RhdGUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFJlbmRlciBUb3AgSFVEIG9ubHkgb24gdGhlIE5ld3Nyb29tIEh1YiAoZGVzay9kZWFkbGluZS9wdWJsaXNoZWQgbW9kYWxzIGhhdmUgdGhlaXIgb3duIGhlYWRlcnMpXG4gICAgaWYgKHN0YXRlLnBoYXNlID09PSAnaHViJykge1xuICAgICAgdGhpcy5yZW5kZXJUb3BIdWQoc3RhdGUpO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5waGFzZSA9PT0gJ2h1YicpIHtcbiAgICAgIGNvbnN0IGhpbnQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGhpbnQuY2xhc3NOYW1lID0gJ2JvdHRvbS1oaW50JztcbiAgICAgIGhpbnQudGV4dENvbnRlbnQgPSB0aGlzLnN0b3JlLmFsbERlc2tzQXBwcm92ZWQoKVxuICAgICAgICA/ICdBbGwgNCBkZXNrcyBhcHByb3ZlZCEgQ2xpY2sgdGhlIGdsb3dpbmcgY2VudHJhbCBMYXlvdXQgVGFibGUgb3IgXCJHbyB0byBMYXlvdXRcIiB0byBiZWdpbiBEZWFkbGluZSBSdXNoLidcbiAgICAgICAgOiAnQ2xpY2sgYW55IGdsb3dpbmcgZWRpdG9yaWFsIGRlc2sgdG8gZWRpdCBpdHMgc3RvcnkgYW5kIHVubG9jayBpdHMgc2xvdCBvbiB0aGUgTGl2ZSBQcmludCBQcmV2aWV3Lic7XG4gICAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQoaGludCk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5waGFzZSA9PT0gJ2Rlc2snICYmIHN0YXRlLmFjdGl2ZURlc2spIHtcbiAgICAgIHRoaXMucmVuZGVyRGVza01vZGFsKHN0YXRlLCBzdGF0ZS5hY3RpdmVEZXNrKTtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnBoYXNlID09PSAnZGVhZGxpbmUnKSB7XG4gICAgICB0aGlzLnJlbmRlckRlYWRsaW5lUnVzaChzdGF0ZSk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5waGFzZSA9PT0gJ3B1Ymxpc2hlZCcpIHtcbiAgICAgIHRoaXMucmVuZGVyUHVibGlzaGVkSXNzdWUoc3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGUoX3N0YXRlOiBOZXdzcm9vbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgYmFja2Ryb3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBiYWNrZHJvcC5jbGFzc05hbWUgPSAndGl0bGUtYmFja2Ryb3AnO1xuXG4gICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGNhcmQuY2xhc3NOYW1lID0gJ21hc3RoZWFkLWNhcmQnO1xuICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1hc3RoZWFkLWtpY2tlclwiPlRIRSBNRVJJRElBTiBcdTAwQjcgR1JBREUgOCBFTEEgQ0FQU1RPTkU8L2Rpdj5cbiAgICAgIDxoMSBjbGFzcz1cIm1hc3RoZWFkLXRpdGxlXCI+TmV3c3Jvb206IFNwZWNpYWwgSXNzdWU8L2gxPlxuICAgICAgPHAgY2xhc3M9XCJtYXN0aGVhZC1zdWJ0aXRsZVwiPlxuICAgICAgICBZb3UgYXJlIEVkaXRvci1pbi1DaGllZi4gUm90YXRlIGFjcm9zcyBmb3VyIGVkaXRvcmlhbCBkZXNrcywgc3RhbXAgZXZlcnkgYXJ0aWNsZVxuICAgICAgICBwdWJsaWNhdGlvbi1yZWFkeSwgYW5kIGJlYXQgdGhlIERlYWRsaW5lIFJ1c2ggdG8gcHJpbnQgdGhlIGF3YXJkLXdpbm5pbmcgaXNzdWUuXG4gICAgICA8L3A+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGVzay1wcmV2aWV3LXN0cmlwXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkZXNrLXByZXZpZXctcGlsbFwiIHN0eWxlPVwiLS1hY2NlbnQ6ICNEOTc3MDZcIj5cbiAgICAgICAgICA8c3Ryb25nPjEuIExpdGVyYXJ5IERlc2s8L3N0cm9uZz5cbiAgICAgICAgICA8c3Bhbj5DbG9zZSByZWFkaW5nLCBzeW1ib2xpc20gJmFtcDsgdGhlbWU8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay1wcmV2aWV3LXBpbGxcIiBzdHlsZT1cIi0tYWNjZW50OiAjRTExRDQ4XCI+XG4gICAgICAgICAgPHN0cm9uZz4yLiBPcC1FZCBBdWRpdDwvc3Ryb25nPlxuICAgICAgICAgIDxzcGFuPkZhbGxhY2llcyAmYW1wOyBmYWN0IHZzLiBvcGluaW9uPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlc2stcHJldmlldy1waWxsXCIgc3R5bGU9XCItLWFjY2VudDogIzBEOTQ4OFwiPlxuICAgICAgICAgIDxzdHJvbmc+My4gQ29weSAmYW1wOyBTeW50YXg8L3N0cm9uZz5cbiAgICAgICAgICA8c3Bhbj5BY3RpdmUgdm9pY2UsIG1vZGlmaWVycyAmYW1wOyBjcmFmdDwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkZXNrLXByZXZpZXctcGlsbFwiIHN0eWxlPVwiLS1hY2NlbnQ6ICM0RjQ2RTVcIj5cbiAgICAgICAgICA8c3Ryb25nPjQuIEZhY3QtQ2hlY2s8L3N0cm9uZz5cbiAgICAgICAgICA8c3Bhbj5QcmltYXJ5IHNvdXJjZXMgJmFtcDsgY2l0YXRpb25zPC9zcGFuPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIHN0YXJ0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBzdGFydEJ0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1jdGEnO1xuICAgIHN0YXJ0QnRuLnRleHRDb250ZW50ID0gJ0VudGVyIE5ld3Nyb29tJztcbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zZngudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIHRoaXMuc2Z4LnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLnN0b3JlLmVudGVyTmV3c3Jvb20oKTtcbiAgICB9KTtcblxuICAgIGNhcmQuYXBwZW5kQ2hpbGQoc3RhcnRCdG4pO1xuICAgIGJhY2tkcm9wLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChiYWNrZHJvcCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvcEh1ZChzdGF0ZTogTmV3c3Jvb21TdGF0ZSk6IHZvaWQge1xuICAgIGNvbnN0IGJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJhci5jbGFzc05hbWUgPSAndG9wLWh1ZCc7XG5cbiAgICAvLyBMZWZ0IEhVRCBncm91cDogQnJhbmQgKyA0IERlc2sgcHJvZ3Jlc3MgY2hpcHNcbiAgICBjb25zdCBsZWZ0R3JvdXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBsZWZ0R3JvdXAuY2xhc3NOYW1lID0gJ2h1ZC1ncm91cCc7XG5cbiAgICBjb25zdCBicmFuZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJyYW5kLmNsYXNzTmFtZSA9ICdodWQtYnJhbmQnO1xuICAgIGJyYW5kLnRleHRDb250ZW50ID0gJ1RIRSBNRVJJRElBTic7XG4gICAgbGVmdEdyb3VwLmFwcGVuZENoaWxkKGJyYW5kKTtcblxuICAgIGNvbnN0IGNoaXBzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgY2hpcHMuY2xhc3NOYW1lID0gJ2h1ZC1kZXNrLWNoaXBzJztcblxuICAgIGZvciAoY29uc3QgaWQgb2YgREVTS19PUkRFUikge1xuICAgICAgY29uc3QgY2ZnID0gREVTS19DT05GSUdTW2lkXTtcbiAgICAgIGNvbnN0IGFwcHJvdmVkID0gc3RhdGUuYXBwcm92ZWREZXNrcy5pbmNsdWRlcyhpZCk7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjaGlwLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gYGh1ZC1jaGlwICR7YXBwcm92ZWQgPyAnYXBwcm92ZWQnIDogJyd9YDtcbiAgICAgIGNoaXAuc3R5bGUuc2V0UHJvcGVydHkoJy0tY2hpcC1jb2xvcicsIGNmZy5hY2NlbnRIZXgpO1xuICAgICAgY2hpcC50aXRsZSA9IGBPcGVuICR7Y2ZnLm5hbWV9YDtcbiAgICAgIGNoaXAuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiZG90XCI+PC9zcGFuPjxzcGFuPiR7Y2ZnLnNob3J0TGFiZWx9JHthcHByb3ZlZCA/ICcgXHUyNzEzJyA6ICcnfTwvc3Bhbj5gO1xuICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdm9pZCB0aGlzLnNmeC51bmxvY2tBbmRTdGFydCgpO1xuICAgICAgICB0aGlzLnNmeC5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLmNsZWFyVHJhbnNpZW50KCk7XG4gICAgICAgIHRoaXMuc3RvcmUub3BlbkRlc2soaWQpO1xuICAgICAgfSk7XG4gICAgICBjaGlwcy5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG5cbiAgICBsZWZ0R3JvdXAuYXBwZW5kQ2hpbGQoY2hpcHMpO1xuXG4gICAgLy8gUmlnaHQgSFVEIGdyb3VwOiBTdGF0cyArIEdvIHRvIExheW91dCBDVEEgKyBNdXRlXG4gICAgY29uc3QgcmlnaHRHcm91cCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHJpZ2h0R3JvdXAuY2xhc3NOYW1lID0gJ2h1ZC1ncm91cCc7XG5cbiAgICByaWdodEdyb3VwLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RhdFwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGF0LWxhYmVsXCI+QWNjdXJhY3k8L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLXN0YXQtdmFsXCI+JHtzdGF0ZS5hY2N1cmFjeX0lPC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtc3RhdC1sYWJlbFwiPlNjb3JlPC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1zdGF0LXZhbFwiPiR7c3RhdGUuc2NvcmV9PC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGlmICh0aGlzLnN0b3JlLmFsbERlc2tzQXBwcm92ZWQoKSkge1xuICAgICAgY29uc3QgbGF5b3V0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBsYXlvdXRCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgbGF5b3V0QnRuLmNsYXNzTmFtZSA9ICdodWQtYnRuIHB1Ymxpc2gtcmVhZHknO1xuICAgICAgbGF5b3V0QnRuLnRleHRDb250ZW50ID0gJ0dvIHRvIExheW91dCBcdTIxOTInO1xuICAgICAgbGF5b3V0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB2b2lkIHRoaXMuc2Z4LnVubG9ja0FuZFN0YXJ0KCk7XG4gICAgICAgIHRoaXMuc2Z4LnBsYXkoJ3BhZ2VfZmxpcCcpO1xuICAgICAgICB0aGlzLmNsZWFyVHJhbnNpZW50KCk7XG4gICAgICAgIHRoaXMuc3RvcmUuc3RhcnREZWFkbGluZVJ1c2goKTtcbiAgICAgIH0pO1xuICAgICAgcmlnaHRHcm91cC5hcHBlbmRDaGlsZChsYXlvdXRCdG4pO1xuICAgIH1cblxuICAgIGNvbnN0IG11dGVCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBtdXRlQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICBtdXRlQnRuLmNsYXNzTmFtZSA9ICdodWQtYnRuJztcbiAgICBtdXRlQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIHN0YXRlLm11dGVkID8gJ1VubXV0ZSBhdWRpbycgOiAnTXV0ZSBhdWRpbycpO1xuICAgIG11dGVCdG4udGV4dENvbnRlbnQgPSBzdGF0ZS5tdXRlZCA/ICdcdUQ4M0RcdUREMDcgTXV0ZWQnIDogJ1x1RDgzRFx1REQwQSBTb3VuZCc7XG4gICAgbXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHZvaWQgdGhpcy5zZngudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgIGNvbnN0IG5leHRNdXRlZCA9IHRoaXMuc2Z4LnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc3RvcmUuc2V0TXV0ZWQobmV4dE11dGVkKTtcbiAgICB9KTtcbiAgICByaWdodEdyb3VwLmFwcGVuZENoaWxkKG11dGVCdG4pO1xuXG4gICAgYmFyLmFwcGVuZENoaWxkKGxlZnRHcm91cCk7XG4gICAgYmFyLmFwcGVuZENoaWxkKHJpZ2h0R3JvdXApO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChiYXIpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEZXNrTW9kYWwoc3RhdGU6IE5ld3Nyb29tU3RhdGUsIGRlc2tJZDogRGVza0lkKTogdm9pZCB7XG4gICAgY29uc3QgY2ZnID0gREVTS19DT05GSUdTW2Rlc2tJZF07XG4gICAgY29uc3QgcHJvZyA9IHN0YXRlLmRlc2tQcm9ncmVzc1tkZXNrSWRdO1xuICAgIGNvbnN0IGNoYWxsZW5nZSA9IGNmZy5jaGFsbGVuZ2VzW3Byb2cuY3VycmVudEluZGV4XTtcblxuICAgIGNvbnN0IGJhY2tkcm9wID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgYmFja2Ryb3AuY2xhc3NOYW1lID0gJ21vZGFsLWJhY2tkcm9wJztcblxuICAgIGNvbnN0IHBhbmVsID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgcGFuZWwuY2xhc3NOYW1lID0gJ2Rlc2stcGFuZWwnO1xuICAgIHBhbmVsLnN0eWxlLnNldFByb3BlcnR5KCctLWRlc2stYWNjZW50JywgY2ZnLmFjY2VudEhleCk7XG5cbiAgICAvLyBIZWFkZXJcbiAgICBjb25zdCBoZWFkZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBoZWFkZXIuY2xhc3NOYW1lID0gJ2Rlc2staGVhZGVyJztcbiAgICBoZWFkZXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImRlc2staGVhZGVyLWxlZnRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJkZXNrLXRhZ1wiPiR7Y2ZnLnNob3J0TGFiZWx9IERFU0s8L3NwYW4+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkZXNrLXRpdGxlLXdyYXBcIj5cbiAgICAgICAgICA8aDI+JHtjZmcubmFtZX08L2gyPlxuICAgICAgICAgIDxwPiR7Y2ZnLnJvbGVTdWJ0aXRsZX08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGVzay1oZWFkZXItcmlnaHRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJzdGVwLWJhZGdlXCI+VGFzayAke01hdGgubWluKHByb2cuY3VycmVudEluZGV4ICsgMSwgY2ZnLmNoYWxsZW5nZXMubGVuZ3RoKX0gLyAke2NmZy5jaGFsbGVuZ2VzLmxlbmd0aH08L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3QgY2xvc2VCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBjbG9zZUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgY2xvc2VCdG4uY2xhc3NOYW1lID0gJ2Nsb3NlLWJ0bic7XG4gICAgY2xvc2VCdG4udGV4dENvbnRlbnQgPSAnXHUyMTkwIE5ld3Nyb29tJztcbiAgICBjbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2Z4LnBsYXkoJ2NsaWNrJyk7XG4gICAgICB0aGlzLmNsZWFyVHJhbnNpZW50KCk7XG4gICAgICB0aGlzLnN0b3JlLmNsb3NlRGVzaygpO1xuICAgIH0pO1xuICAgIGhlYWRlci5xdWVyeVNlbGVjdG9yKCcuZGVzay1oZWFkZXItcmlnaHQnKT8uYXBwZW5kQ2hpbGQoY2xvc2VCdG4pO1xuICAgIHBhbmVsLmFwcGVuZENoaWxkKGhlYWRlcik7XG5cbiAgICAvLyBCb2R5OiBMZWZ0IFBhc3NhZ2UgKyBSaWdodCBOb3RlYm9va1xuICAgIGNvbnN0IGJvZHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBib2R5LmNsYXNzTmFtZSA9ICdkZXNrLWJvZHknO1xuXG4gICAgLy8gTGVmdCBQYW5lOiBBcnRpY2xlIC8gRHJhZnQgLyBTb3VyY2UgRHJhd2VyXG4gICAgY29uc3QgcGFzc2FnZVBhbmUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBwYXNzYWdlUGFuZS5jbGFzc05hbWUgPSAncGFzc2FnZS1wYW5lJztcblxuICAgIGNvbnN0IHBhc3NhZ2VIdG1sUGFydHM6IHN0cmluZ1tdID0gW1xuICAgICAgYDxkaXYgY2xhc3M9XCJhcnRpY2xlLWtpY2tlclwiPiR7Y2ZnLmFydGljbGVLaWNrZXJ9PC9kaXY+YCxcbiAgICAgIGA8aDMgY2xhc3M9XCJhcnRpY2xlLWhlYWRsaW5lXCI+JHtjZmcuYXJ0aWNsZUhlYWRsaW5lfTwvaDM+YCxcbiAgICAgIGA8ZGl2IGNsYXNzPVwiYXJ0aWNsZS1ieWxpbmVcIj4ke2NmZy5hcnRpY2xlQnlsaW5lfTwvZGl2PmAsXG4gICAgICBgPGRpdiBjbGFzcz1cInBhc3NhZ2UtdGV4dFwiPmAsXG4gICAgXTtcblxuICAgIGZvciAoY29uc3QgcGFyYSBvZiBjZmcucGFyYWdyYXBocykge1xuICAgICAgcGFzc2FnZUh0bWxQYXJ0cy5wdXNoKCc8cD4nKTtcbiAgICAgIGZvciAoY29uc3Qgc2VnIG9mIHBhcmEuc2VnbWVudHMpIHtcbiAgICAgICAgY29uc3QgaXNGb2N1cyA9IEJvb2xlYW4oc2VnLmlkICYmIGNoYWxsZW5nZT8uZm9jdXNTZWdtZW50SWQgPT09IHNlZy5pZCk7XG4gICAgICAgIC8vIENoZWNrIGlmIGNvcnJlc3BvbmRpbmcgY2hhbGxlbmdlIHdhcyBzb2x2ZWQgKGZvciBDb3B5ICYgU3ludGF4IGxpdmUgcmV2aXNpb24pXG4gICAgICAgIGNvbnN0IHNvbHZlZENoYWxsZW5nZUZvclNlZyA9IHNlZy5pZFxuICAgICAgICAgID8gY2ZnLmNoYWxsZW5nZXMuZmluZCgoYykgPT4gYy5mb2N1c1NlZ21lbnRJZCA9PT0gc2VnLmlkICYmIHByb2cuc29sdmVkSWRzLmluY2x1ZGVzKGMuaWQpKVxuICAgICAgICAgIDogdW5kZWZpbmVkO1xuXG4gICAgICAgIGlmIChzZWcuaXNSb3VnaCAmJiBzb2x2ZWRDaGFsbGVuZ2VGb3JTZWcgJiYgc2VnLnJldmlzZWRUZXh0KSB7XG4gICAgICAgICAgcGFzc2FnZUh0bWxQYXJ0cy5wdXNoKFxuICAgICAgICAgICAgYDxzcGFuIGNsYXNzPVwiaGwtc3BhbiByZXZpc2VkLW9rXCI+JHt0aGlzLmVzY2FwZUh0bWwoc2VnLnJldmlzZWRUZXh0KX08L3NwYW4+YFxuICAgICAgICAgICk7XG4gICAgICAgIH0gZWxzZSBpZiAoc2VnLmlkKSB7XG4gICAgICAgICAgY29uc3QgY2xhc3NlcyA9IFsnaGwtc3BhbiddO1xuICAgICAgICAgIGlmIChpc0ZvY3VzKSBjbGFzc2VzLnB1c2goJ2FjdGl2ZS1mb2N1cycpO1xuICAgICAgICAgIGVsc2UgaWYgKHNlZy5pc1JvdWdoKSBjbGFzc2VzLnB1c2goJ2RyYWZ0LXJvdWdoJyk7XG4gICAgICAgICAgcGFzc2FnZUh0bWxQYXJ0cy5wdXNoKFxuICAgICAgICAgICAgYDxzcGFuIGNsYXNzPVwiJHtjbGFzc2VzLmpvaW4oJyAnKX1cIj4ke3RoaXMuZXNjYXBlSHRtbChzZWcudGV4dCl9PC9zcGFuPmBcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHBhc3NhZ2VIdG1sUGFydHMucHVzaCh0aGlzLmVzY2FwZUh0bWwoc2VnLnRleHQpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgcGFzc2FnZUh0bWxQYXJ0cy5wdXNoKCc8L3A+Jyk7XG4gICAgfVxuICAgIHBhc3NhZ2VIdG1sUGFydHMucHVzaCgnPC9kaXY+Jyk7XG5cbiAgICAvLyBTb3VyY2UtQ2FyZCBEcmF3ZXIgZm9yIEZhY3QtQ2hlY2sgRGVza1xuICAgIGlmIChjZmcuc291cmNlQ2FyZHMgJiYgY2ZnLnNvdXJjZUNhcmRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHBhc3NhZ2VIdG1sUGFydHMucHVzaChcbiAgICAgICAgYDxkaXYgY2xhc3M9XCJzb3VyY2UtZHJhd2VyLXRpdGxlXCI+PHNwYW4+U09VUkNFLUNBUkQgRFJBV0VSPC9zcGFuPjxzcGFuPjQgRklMRUQgQ0FSRFM8L3NwYW4+PC9kaXY+YFxuICAgICAgKTtcbiAgICAgIHBhc3NhZ2VIdG1sUGFydHMucHVzaCgnPGRpdiBjbGFzcz1cInNvdXJjZS1jYXJkcy1ncmlkXCI+Jyk7XG4gICAgICBmb3IgKGNvbnN0IGNhcmQgb2YgY2ZnLnNvdXJjZUNhcmRzKSB7XG4gICAgICAgIHBhc3NhZ2VIdG1sUGFydHMucHVzaChgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNvdXJjZS1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic291cmNlLWNhcmQtaGVhZFwiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNvdXJjZS1jYXJkLWlkXCI+JHtjYXJkLmlkfSBcdTAwQjcgJHtjYXJkLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzb3VyY2UtY2FyZC1tZXRhXCI+JHtjYXJkLmF1dGhvckFuZERhdGV9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8c3Ryb25nPiR7dGhpcy5lc2NhcGVIdG1sKGNhcmQudGl0bGUpfTwvc3Ryb25nPlxuICAgICAgICAgICAgPGRpdj4ke3RoaXMuZXNjYXBlSHRtbChjYXJkLmV4Y2VycHQpfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgKTtcbiAgICAgIH1cbiAgICAgIHBhc3NhZ2VIdG1sUGFydHMucHVzaCgnPC9kaXY+Jyk7XG4gICAgfVxuXG4gICAgcGFzc2FnZVBhbmUuaW5uZXJIVE1MID0gcGFzc2FnZUh0bWxQYXJ0cy5qb2luKCcnKTtcbiAgICBib2R5LmFwcGVuZENoaWxkKHBhc3NhZ2VQYW5lKTtcblxuICAgIC8vIFJpZ2h0IFBhbmU6IEludGVyYWN0aXZlIENoYWxsZW5nZSBOb3RlYm9va1xuICAgIGNvbnN0IG5vdGVib29rUGFuZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIG5vdGVib29rUGFuZS5jbGFzc05hbWUgPSAnbm90ZWJvb2stcGFuZSc7XG5cbiAgICBpZiAocHJvZy5jb21wbGV0ZWQgJiYgdGhpcy5zaG93aW5nU3RhbXBGb3JEZXNrICE9PSBkZXNrSWQpIHtcbiAgICAgIC8vIFJldmlldyBtb2RlIHdoZW4gcmVvcGVuaW5nIGFuIGFscmVhZHktYXBwcm92ZWQgZGVza1xuICAgICAgbm90ZWJvb2tQYW5lLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHNwYW4gY2xhc3M9XCJza2lsbC1waWxsXCI+REVTSyBBUFBST1ZFRCBcdTI3MTM8L3NwYW4+XG4gICAgICAgIDxoMyBjbGFzcz1cImNoYWxsZW5nZS1wcm9tcHRcIj4ke2NmZy5hcnRpY2xlSGVhZGxpbmV9IGlzIGNsZWFyZWQgZm9yIHB1YmxpY2F0aW9uITwvaDM+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1ib3hcIj5cbiAgICAgICAgICA8c3Ryb25nPkVkaXRvcmlhbCBTdW1tYXJ5Ojwvc3Ryb25nPiAke3RoaXMuZXNjYXBlSHRtbChjZmcuc3ByZWFkU3VtbWFyeSl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxNHB4OyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpOyBtYXJnaW46NHB4IDA7XCI+XG4gICAgICAgICAgRmlyc3QtdHJ5IGFjY3VyYWN5IG9uIHRoaXMgZGVzazogPHN0cm9uZz4ke3Byb2cuZmlyc3RUcnlDb3JyZWN0fSAvICR7Y2ZnLmNoYWxsZW5nZXMubGVuZ3RofTwvc3Ryb25nPi5cbiAgICAgICAgPC9wPlxuICAgICAgYDtcbiAgICAgIGNvbnN0IGJhY2tCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJhY2tCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYmFja0J0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1jdGEnO1xuICAgICAgYmFja0J0bi50ZXh0Q29udGVudCA9ICdSZXR1cm4gdG8gTmV3c3Jvb20nO1xuICAgICAgYmFja0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZngucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5jbGVhclRyYW5zaWVudCgpO1xuICAgICAgICB0aGlzLnN0b3JlLmNsb3NlRGVzaygpO1xuICAgICAgfSk7XG4gICAgICBjb25zdCBmb290ZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGZvb3Rlci5jbGFzc05hbWUgPSAnbm90ZWJvb2stZm9vdGVyJztcbiAgICAgIGZvb3Rlci5hcHBlbmRDaGlsZChiYWNrQnRuKTtcbiAgICAgIG5vdGVib29rUGFuZS5hcHBlbmRDaGlsZChmb290ZXIpO1xuICAgIH0gZWxzZSBpZiAoY2hhbGxlbmdlKSB7XG4gICAgICBjb25zdCBza2lsbFBpbGwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBza2lsbFBpbGwuY2xhc3NOYW1lID0gJ3NraWxsLXBpbGwnO1xuICAgICAgc2tpbGxQaWxsLnRleHRDb250ZW50ID0gY2hhbGxlbmdlLnNraWxsTGFiZWw7XG4gICAgICBub3RlYm9va1BhbmUuYXBwZW5kQ2hpbGQoc2tpbGxQaWxsKTtcblxuICAgICAgY29uc3QgcHJvbXB0RWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdoMycpO1xuICAgICAgcHJvbXB0RWwuY2xhc3NOYW1lID0gJ2NoYWxsZW5nZS1wcm9tcHQnO1xuICAgICAgcHJvbXB0RWwudGV4dENvbnRlbnQgPSBjaGFsbGVuZ2UucHJvbXB0O1xuICAgICAgbm90ZWJvb2tQYW5lLmFwcGVuZENoaWxkKHByb21wdEVsKTtcblxuICAgICAgY29uc3Qgb3B0aW9uc0xpc3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIG9wdGlvbnNMaXN0LmNsYXNzTmFtZSA9ICdvcHRpb25zLWxpc3QnO1xuXG4gICAgICBjb25zdCBhbHJlYWR5U29sdmVkVGhpcyA9IHByb2cuc29sdmVkSWRzLmluY2x1ZGVzKGNoYWxsZW5nZS5pZCk7XG4gICAgICBjb25zdCBsZXR0ZXJzID0gWydBJywgJ0InLCAnQycsICdEJ107XG5cbiAgICAgIGNoYWxsZW5nZS5vcHRpb25zLmZvckVhY2goKG9wdCwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gJ29wdGlvbi1idG4nO1xuXG4gICAgICAgIGlmIChhbHJlYWR5U29sdmVkVGhpcyAmJiBpZHggPT09IGNoYWxsZW5nZS5jb3JyZWN0SW5kZXgpIHtcbiAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnY29ycmVjdCcpO1xuICAgICAgICB9IGVsc2UgaWYgKFxuICAgICAgICAgIHRoaXMubGFzdEZlZWRiYWNrICYmXG4gICAgICAgICAgIXRoaXMubGFzdEZlZWRiYWNrLmNvcnJlY3QgJiZcbiAgICAgICAgICB0aGlzLmxhc3RGZWVkYmFjay5zZWxlY3RlZElkeCA9PT0gaWR4XG4gICAgICAgICkge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgICB9XG5cbiAgICAgICAgYnRuLmRpc2FibGVkID0gYWxyZWFkeVNvbHZlZFRoaXM7XG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJvcHRpb24ta2V5XCI+JHtsZXR0ZXJzW2lkeF19PC9zcGFuPjxzcGFuPiR7dGhpcy5lc2NhcGVIdG1sKG9wdCl9PC9zcGFuPmA7XG5cbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHZvaWQgdGhpcy5zZngudW5sb2NrQW5kU3RhcnQoKTtcbiAgICAgICAgICBjb25zdCByZXMgPSB0aGlzLnN0b3JlLnN1Ym1pdEFuc3dlcihkZXNrSWQsIGlkeCk7XG4gICAgICAgICAgdGhpcy5sYXN0RmVlZGJhY2sgPSB7IGNvcnJlY3Q6IHJlcy5jb3JyZWN0LCB0ZXh0OiByZXMuZmVlZGJhY2ssIHNlbGVjdGVkSWR4OiBpZHggfTtcbiAgICAgICAgICBpZiAocmVzLmNvcnJlY3QpIHtcbiAgICAgICAgICAgIGlmIChyZXMuZGVza0p1c3RDb21wbGV0ZWQpIHtcbiAgICAgICAgICAgICAgdGhpcy5zaG93aW5nU3RhbXBGb3JEZXNrID0gZGVza0lkO1xuICAgICAgICAgICAgICB0aGlzLnNmeC5wbGF5KCdzdGFtcCcpO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgdGhpcy5zZngucGxheSgnY29ycmVjdCcpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnNmeC5wbGF5KCdlcnJvcicpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLnJlbmRlcih0aGlzLnN0b3JlLnN0YXRlKTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgb3B0aW9uc0xpc3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH0pO1xuXG4gICAgICBub3RlYm9va1BhbmUuYXBwZW5kQ2hpbGQob3B0aW9uc0xpc3QpO1xuXG4gICAgICBpZiAodGhpcy5sYXN0RmVlZGJhY2spIHtcbiAgICAgICAgY29uc3QgZmIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgZmIuY2xhc3NOYW1lID0gYGZlZWRiYWNrLWJveCAke3RoaXMubGFzdEZlZWRiYWNrLmNvcnJlY3QgPyAnJyA6ICdlcnJvcid9YDtcbiAgICAgICAgZmIuaW5uZXJIVE1MID0gYDxzdHJvbmc+JHt0aGlzLmxhc3RGZWVkYmFjay5jb3JyZWN0ID8gJ0VkaXRvclx1MjAxOXMgTm90ZTogJyA6ICdUcnkgQWdhaW46ICd9PC9zdHJvbmc+JHt0aGlzLmVzY2FwZUh0bWwodGhpcy5sYXN0RmVlZGJhY2sudGV4dCl9YDtcbiAgICAgICAgbm90ZWJvb2tQYW5lLmFwcGVuZENoaWxkKGZiKTtcbiAgICAgIH1cblxuICAgICAgaWYgKGFscmVhZHlTb2x2ZWRUaGlzICYmICFwcm9nLmNvbXBsZXRlZCkge1xuICAgICAgICBjb25zdCBmb290ZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgZm9vdGVyLmNsYXNzTmFtZSA9ICdub3RlYm9vay1mb290ZXInO1xuICAgICAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIG5leHRCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBuZXh0QnRuLmNsYXNzTmFtZSA9ICdwcmltYXJ5LWN0YSc7XG4gICAgICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSAnTmV4dCBFZGl0b3JpYWwgQ2hlY2sgXHUyMTkyJztcbiAgICAgICAgbmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNmeC5wbGF5KCdjbGljaycpO1xuICAgICAgICAgIHRoaXMubGFzdEZlZWRiYWNrID0gbnVsbDtcbiAgICAgICAgICB0aGlzLnN0b3JlLmFkdmFuY2VEZXNrUXVlc3Rpb24oZGVza0lkKTtcbiAgICAgICAgfSk7XG4gICAgICAgIGZvb3Rlci5hcHBlbmRDaGlsZChuZXh0QnRuKTtcbiAgICAgICAgbm90ZWJvb2tQYW5lLmFwcGVuZENoaWxkKGZvb3Rlcik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgYm9keS5hcHBlbmRDaGlsZChub3RlYm9va1BhbmUpO1xuICAgIHBhbmVsLmFwcGVuZENoaWxkKGJvZHkpO1xuXG4gICAgLy8gQXBwcm92ZWQgU3RhbXAgQ2VsZWJyYXRpb24gT3ZlcmxheVxuICAgIGlmICh0aGlzLnNob3dpbmdTdGFtcEZvckRlc2sgPT09IGRlc2tJZCkge1xuICAgICAgY29uc3Qgc3RhbXBPdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc3RhbXBPdi5jbGFzc05hbWUgPSAnc3RhbXAtb3ZlcmxheSc7XG4gICAgICBzdGFtcE92LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImFwcHJvdmVkLXN0YW1wLWJhZGdlXCI+QVBQUk9WRUQ8L2Rpdj5cbiAgICAgICAgPGgzIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1zZXJpZik7IGZvbnQtc2l6ZToyNHB4OyBtYXJnaW46MCAwIDhweDtcIj5cbiAgICAgICAgICAke3RoaXMuZXNjYXBlSHRtbChjZmcuYXJ0aWNsZUhlYWRsaW5lKX0gQ2xlYXJlZCBmb3IgUHJpbnQhXG4gICAgICAgIDwvaDM+XG4gICAgICAgIDxwIHN0eWxlPVwibWF4LXdpZHRoOjQ4MHB4OyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpOyBmb250LXNpemU6MTVweDsgbWFyZ2luOjAgMCAyMHB4O1wiPlxuICAgICAgICAgICR7dGhpcy5lc2NhcGVIdG1sKGNmZy5zcHJlYWRTdW1tYXJ5KX1cbiAgICAgICAgPC9wPlxuICAgICAgYDtcbiAgICAgIGNvbnN0IGNvbnRpbnVlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjb250aW51ZUJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjb250aW51ZUJ0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1jdGEgZ29sZCc7XG4gICAgICBjb250aW51ZUJ0bi50ZXh0Q29udGVudCA9IHRoaXMuc3RvcmUuYWxsRGVza3NBcHByb3ZlZCgpXG4gICAgICAgID8gJ0FsbCA0IEFwcHJvdmVkISBSZXR1cm4gdG8gUHVibGlzaCBcdTIxOTInXG4gICAgICAgIDogJ1NlbmQgUHJvb2YgdG8gTGF5b3V0IFRhYmxlIFx1MjE5Mic7XG4gICAgICBjb250aW51ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZngucGxheSgncGFnZV9mbGlwJyk7XG4gICAgICAgIHRoaXMuY2xlYXJUcmFuc2llbnQoKTtcbiAgICAgICAgdGhpcy5zdG9yZS5jbG9zZURlc2soKTtcbiAgICAgIH0pO1xuICAgICAgc3RhbXBPdi5hcHBlbmRDaGlsZChjb250aW51ZUJ0bik7XG4gICAgICBwYW5lbC5hcHBlbmRDaGlsZChzdGFtcE92KTtcbiAgICB9XG5cbiAgICBiYWNrZHJvcC5hcHBlbmRDaGlsZChwYW5lbCk7XG4gICAgdGhpcy5yb290LmFwcGVuZENoaWxkKGJhY2tkcm9wKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGVhZGxpbmVSdXNoKHN0YXRlOiBOZXdzcm9vbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgYmFja2Ryb3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBiYWNrZHJvcC5jbGFzc05hbWUgPSAnbW9kYWwtYmFja2Ryb3AnO1xuXG4gICAgY29uc3QgcGFuZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBwYW5lbC5jbGFzc05hbWUgPSAnZGVhZGxpbmUtcGFuZWwnO1xuXG4gICAgY29uc3Qgc2VjcyA9IE1hdGguY2VpbChzdGF0ZS5kZWFkbGluZVJlbWFpbmluZyk7XG4gICAgY29uc3QgdXJnZW50ID0gc2VjcyA8PSAxMCAmJiAhdGhpcy5zdG9yZS5hbGxTbG90c1BsYWNlZCgpO1xuXG4gICAgY29uc3QgaGVhZGVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgaGVhZGVyLmNsYXNzTmFtZSA9ICdkZWFkbGluZS1oZWFkZXInO1xuICAgIGhlYWRlci5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExcHg7IGxldHRlci1zcGFjaW5nOjAuMTRlbTsgdGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlOyBjb2xvcjojRkRFNjhBOyBmb250LXdlaWdodDo3MDA7XCI+XG4gICAgICAgICAgRklOQUwgTEFZT1VUIFx1MDBCNyBERUFETElORSBSVVNIXG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1zZXJpZik7IGZvbnQtc2l6ZToyMXB4OyBmb250LXdlaWdodDo3MDA7XCI+XG4gICAgICAgICAgQXNzZW1ibGUgdGhlIFNwZWNpYWwgSXNzdWUgU3ByZWFkIEJlZm9yZSBQcmVzcyBMb2NrXG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGVhZGxpbmUtdGltZXIgJHt1cmdlbnQgPyAndXJnZW50JyA6ICcnfVwiPlxuICAgICAgICAke1N0cmluZyhNYXRoLmZsb29yKHNlY3MgLyA2MCkpLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHNlY3MgJSA2MCkucGFkU3RhcnQoMiwgJzAnKX1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gICAgcGFuZWwuYXBwZW5kQ2hpbGQoaGVhZGVyKTtcblxuICAgIGNvbnN0IGJvZHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBib2R5LmNsYXNzTmFtZSA9ICdkZWFkbGluZS1ib2R5JztcblxuICAgIC8vIExlZnQ6IEFwcHJvdmVkIFByb29mcyBUcmF5XG4gICAgY29uc3QgdHJheSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRyYXkuY2xhc3NOYW1lID0gJ3Byb29mLXRyYXknO1xuICAgIHRyYXkuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4OyBmb250LXdlaWdodDo3MDA7IGxldHRlci1zcGFjaW5nOjAuMTJlbTsgdGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlOyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO1wiPlxuICAgICAgICBBUFBST1ZFRCBQUk9PRlMgKFNFTEVDVCBPUiBEUkFHKVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIC8vIFByZXNlbnQgcHJvb2ZzIGluIGEgc2xpZ2h0bHkgc2h1ZmZsZWQgZGV0ZXJtaW5pc3RpYyBvcmRlciBzbyBtYXRjaGluZyBpcyBlbmdhZ2luZ1xuICAgIGNvbnN0IHByb29mRGlzcGxheU9yZGVyOiBEZXNrSWRbXSA9IFsnc3ludGF4JywgJ2xpdGVyYXJ5JywgJ2NpdGF0aW9ucycsICdvcGVkJ107XG4gICAgZm9yIChjb25zdCBpZCBvZiBwcm9vZkRpc3BsYXlPcmRlcikge1xuICAgICAgY29uc3QgY2ZnID0gREVTS19DT05GSUdTW2lkXTtcbiAgICAgIGNvbnN0IGlzUGxhY2VkID0gQm9vbGVhbihzdGF0ZS5wbGFjZWRTbG90c1tpZF0pO1xuICAgICAgY29uc3QgaXNTZWxlY3RlZCA9IHN0YXRlLnNlbGVjdGVkUHJvb2YgPT09IGlkO1xuXG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBwcm9vZi1jYXJkICR7aXNTZWxlY3RlZCA/ICdzZWxlY3RlZCcgOiAnJ30gJHtpc1BsYWNlZCA/ICdwbGFjZWQnIDogJyd9YDtcbiAgICAgIGNhcmQuc3R5bGUuc2V0UHJvcGVydHkoJy0tYWNjZW50JywgY2ZnLmFjY2VudEhleCk7XG4gICAgICBjYXJkLmRyYWdnYWJsZSA9ICFpc1BsYWNlZDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwicHJvb2YtY2FyZC10YWdcIj4ke2NmZy5hcnRpY2xlS2lja2VyfTwvZGl2PlxuICAgICAgICA8aDQ+JHt0aGlzLmVzY2FwZUh0bWwoY2ZnLmFydGljbGVIZWFkbGluZSl9PC9oND5cbiAgICAgICAgPHA+JHt0aGlzLmVzY2FwZUh0bWwoY2ZnLnNwcmVhZFNsb3RCbHVyYil9PC9wPlxuICAgICAgYDtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKGlzUGxhY2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuc2Z4LnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuc3RvcmUuc2VsZWN0UHJvb2YoaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGV2KSA9PiB7XG4gICAgICAgIGV2LmRhdGFUcmFuc2Zlcj8uc2V0RGF0YSgndGV4dC9wbGFpbicsIGlkKTtcbiAgICAgICAgaWYgKHN0YXRlLnNlbGVjdGVkUHJvb2YgIT09IGlkKSB7XG4gICAgICAgICAgdGhpcy5zdG9yZS5zZWxlY3RQcm9vZihpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICB0cmF5LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cblxuICAgIGJvZHkuYXBwZW5kQ2hpbGQodHJheSk7XG5cbiAgICAvLyBSaWdodDogSW50ZXJhY3RpdmUgMi1QYWdlIFNwcmVhZCBCb2FyZFxuICAgIGNvbnN0IHdyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB3cmFwLmNsYXNzTmFtZSA9ICdzcHJlYWQtY2FudmFzLXdyYXAnO1xuXG4gICAgY29uc3QgYm9hcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBib2FyZC5jbGFzc05hbWUgPSAnbWFnYXppbmUtc3ByZWFkLWJvYXJkJztcblxuICAgIGNvbnN0IGxlZnRQYWdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbGVmdFBhZ2UuY2xhc3NOYW1lID0gJ3NwcmVhZC1wYWdlJztcbiAgICBsZWZ0UGFnZS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cInNwcmVhZC1mb2xpb1wiPjxzcGFuPlRIRSBNRVJJRElBTiBcdTAwQjcgU1BFQ0lBTCBJU1NVRTwvc3Bhbj48c3Bhbj5QQUdFIDI8L3NwYW4+PC9kaXY+YDtcblxuICAgIGNvbnN0IHJpZ2h0UGFnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHJpZ2h0UGFnZS5jbGFzc05hbWUgPSAnc3ByZWFkLXBhZ2UnO1xuICAgIHJpZ2h0UGFnZS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cInNwcmVhZC1mb2xpb1wiPjxzcGFuPkNBTVBVUyAmYW1wOyBWRVJJRklDQVRJT048L3NwYW4+PHNwYW4+UEFHRSAzPC9zcGFuPjwvZGl2PmA7XG5cbiAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgU1BSRUFEX1NMT1RTKSB7XG4gICAgICBjb25zdCBmaWxsZWRJZCA9IHN0YXRlLnBsYWNlZFNsb3RzW3Nsb3Quc2xvdERlc2tJZF07XG4gICAgICBjb25zdCBzbG90RWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHNsb3RFbC5jbGFzc05hbWUgPSAnc3ByZWFkLXNsb3QnO1xuXG4gICAgICBpZiAoZmlsbGVkSWQpIHtcbiAgICAgICAgY29uc3QgY2ZnID0gREVTS19DT05GSUdTW2ZpbGxlZElkXTtcbiAgICAgICAgc2xvdEVsLmNsYXNzTGlzdC5hZGQoJ2ZpbGxlZCcpO1xuICAgICAgICBzbG90RWwuc3R5bGUuc2V0UHJvcGVydHkoJy0tc2xvdC1hY2NlbnQnLCBjZmcuYWNjZW50SGV4KTtcbiAgICAgICAgc2xvdEVsLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEwcHg7IGZvbnQtd2VpZ2h0OjcwMDsgbGV0dGVyLXNwYWNpbmc6MC4xMmVtOyBjb2xvcjoke2NmZy5hY2NlbnRIZXh9OyB0ZXh0LXRyYW5zZm9ybTp1cHBlcmNhc2U7XCI+XG4gICAgICAgICAgICAke2NmZy5hcnRpY2xlS2lja2VyfSBcdTAwQjcgTE9DS0VEIFx1MjcxM1xuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LXNlcmlmKTsgZm9udC13ZWlnaHQ6NzAwOyBmb250LXNpemU6MThweDsgbWFyZ2luOjNweCAwIDRweDtcIj5cbiAgICAgICAgICAgICR7dGhpcy5lc2NhcGVIdG1sKGNmZy5hcnRpY2xlSGVhZGxpbmUpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTIuNXB4OyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpOyBsaW5lLWhlaWdodDoxLjM4O1wiPlxuICAgICAgICAgICAgJHt0aGlzLmVzY2FwZUh0bWwoY2ZnLnNwcmVhZFN1bW1hcnkpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKHN0YXRlLnNlbGVjdGVkUHJvb2YpIHtcbiAgICAgICAgICBzbG90RWwuY2xhc3NMaXN0LmFkZCgnaGlnaGxpZ2h0LXRhcmdldCcpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0aGlzLndyb25nU2xvdFNoYWtlID09PSBzbG90LnNsb3REZXNrSWQpIHtcbiAgICAgICAgICBzbG90RWwuY2xhc3NMaXN0LmFkZCgnd3Jvbmctc2hha2UnKTtcbiAgICAgICAgfVxuICAgICAgICBzbG90RWwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTFweDsgZm9udC13ZWlnaHQ6NzAwOyBsZXR0ZXItc3BhY2luZzowLjA4ZW07IHRleHQtdHJhbnNmb3JtOnVwcGVyY2FzZTsgY29sb3I6dmFyKC0taW5rLW11dGVkKTtcIj5cbiAgICAgICAgICAgIFNMT1QgJHtzbG90LnNsb3ROdW1iZXJ9IFx1MDBCNyAke3Nsb3QubGFiZWx9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtc2VyaWYpOyBmb250LXNpemU6MTVweDsgY29sb3I6dmFyKC0taW5rKTsgbWFyZ2luLXRvcDo0cHg7XCI+XG4gICAgICAgICAgICAke3Nsb3QuaGludH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExLjVweDsgY29sb3I6dmFyKC0taW5rLWxpZ2h0KTsgbWFyZ2luLXRvcDo2cHg7XCI+XG4gICAgICAgICAgICAke3N0YXRlLnNlbGVjdGVkUHJvb2YgPyAnVGFwIGhlcmUgdG8gc25hcCBzZWxlY3RlZCBwcm9vZiBpbnRvIHBsYWNlJyA6ICdTZWxlY3QgYSBwcm9vZiBvbiB0aGUgbGVmdCwgdGhlbiB0YXAgaXRzIG1hdGNoaW5nIHNsb3QnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuXG4gICAgICAgIGNvbnN0IHRyeVBsYWNlID0gKGluY29taW5nPzogRGVza0lkKSA9PiB7XG4gICAgICAgICAgY29uc3Qgb2sgPSB0aGlzLnN0b3JlLnBsYWNlUHJvb2ZJblNsb3Qoc2xvdC5zbG90RGVza0lkLCBpbmNvbWluZyk7XG4gICAgICAgICAgaWYgKG9rKSB7XG4gICAgICAgICAgICB0aGlzLndyb25nU2xvdFNoYWtlID0gbnVsbDtcbiAgICAgICAgICAgIHRoaXMuc2Z4LnBsYXkoJ3BhZ2VfZmxpcCcpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoaW5jb21pbmcgfHwgdGhpcy5zdG9yZS5zdGF0ZS5zZWxlY3RlZFByb29mKSB7XG4gICAgICAgICAgICB0aGlzLndyb25nU2xvdFNoYWtlID0gc2xvdC5zbG90RGVza0lkO1xuICAgICAgICAgICAgdGhpcy5zZngucGxheSgnZXJyb3InKTtcbiAgICAgICAgICAgIHRoaXMucmVuZGVyKHRoaXMuc3RvcmUuc3RhdGUpO1xuICAgICAgICAgICAgc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgICAgICAgIHRoaXMud3JvbmdTbG90U2hha2UgPSBudWxsO1xuICAgICAgICAgICAgfSwgMzgwKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgc2xvdEVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdHJ5UGxhY2UoKSk7XG4gICAgICAgIHNsb3RFbC5hZGRFdmVudExpc3RlbmVyKCdkcmFnb3ZlcicsIChldikgPT4gZXYucHJldmVudERlZmF1bHQoKSk7XG4gICAgICAgIHNsb3RFbC5hZGRFdmVudExpc3RlbmVyKCdkcm9wJywgKGV2KSA9PiB7XG4gICAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBkcmFnZ2VkID0gZXYuZGF0YVRyYW5zZmVyPy5nZXREYXRhKCd0ZXh0L3BsYWluJykgYXMgRGVza0lkIHwgdW5kZWZpbmVkO1xuICAgICAgICAgIGlmIChkcmFnZ2VkKSB0cnlQbGFjZShkcmFnZ2VkKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChzbG90LnBhZ2VTaWRlID09PSAnbGVmdCcpIHtcbiAgICAgICAgbGVmdFBhZ2UuYXBwZW5kQ2hpbGQoc2xvdEVsKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHJpZ2h0UGFnZS5hcHBlbmRDaGlsZChzbG90RWwpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGJvYXJkLmFwcGVuZENoaWxkKGxlZnRQYWdlKTtcbiAgICBib2FyZC5hcHBlbmRDaGlsZChyaWdodFBhZ2UpO1xuICAgIHdyYXAuYXBwZW5kQ2hpbGQoYm9hcmQpO1xuXG4gICAgY29uc3QgcHVibGlzaEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIHB1Ymxpc2hCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIHB1Ymxpc2hCdG4uY2xhc3NOYW1lID0gJ3ByaW1hcnktY3RhIGdvbGQnO1xuICAgIHB1Ymxpc2hCdG4uZGlzYWJsZWQgPSAhdGhpcy5zdG9yZS5hbGxTbG90c1BsYWNlZCgpO1xuICAgIHB1Ymxpc2hCdG4udGV4dENvbnRlbnQgPSB0aGlzLnN0b3JlLmFsbFNsb3RzUGxhY2VkKClcbiAgICAgID8gJ0dPIFRPIFBSSU5UISBQdWJsaXNoIFNwZWNpYWwgSXNzdWUgXHUyMTkyJ1xuICAgICAgOiBgUGxhY2UgQWxsIDQgUHJvb2ZzICgke09iamVjdC5rZXlzKHN0YXRlLnBsYWNlZFNsb3RzKS5sZW5ndGh9LzQpYDtcbiAgICBwdWJsaXNoQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnN0b3JlLmFsbFNsb3RzUGxhY2VkKCkpIHJldHVybjtcbiAgICAgIHRoaXMuc2Z4LnBsYXkoJ3B1Ymxpc2gnKTtcbiAgICAgIHRoaXMuc3RvcmUucHVibGlzaElzc3VlKCk7XG4gICAgfSk7XG4gICAgd3JhcC5hcHBlbmRDaGlsZChwdWJsaXNoQnRuKTtcblxuICAgIGJvZHkuYXBwZW5kQ2hpbGQod3JhcCk7XG4gICAgcGFuZWwuYXBwZW5kQ2hpbGQoYm9keSk7XG4gICAgYmFja2Ryb3AuYXBwZW5kQ2hpbGQocGFuZWwpO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChiYWNrZHJvcCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclB1Ymxpc2hlZElzc3VlKHN0YXRlOiBOZXdzcm9vbVN0YXRlKTogdm9pZCB7XG4gICAgY29uc3QgYmFja2Ryb3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBiYWNrZHJvcC5jbGFzc05hbWUgPSAnbW9kYWwtYmFja2Ryb3AnO1xuXG4gICAgY29uc3QgcGFuZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBwYW5lbC5jbGFzc05hbWUgPSAncHVibGlzaGVkLXBhbmVsJztcblxuICAgIGNvbnN0IHBhZ2VMYWJlbHMgPSBbXG4gICAgICAnQ292ZXIgXHUwMEI3IFNwZWNpYWwgSXNzdWUnLFxuICAgICAgJ1NwcmVhZCAxIFx1MDBCNyBMaXRlcmFyeSAmIE9wLUVkJyxcbiAgICAgICdTcHJlYWQgMiBcdTAwQjcgU2NpZW5jZSAmIFZlcmlmaWNhdGlvbicsXG4gICAgICAnRWRpdG9yLWluLUNoaWVmIFNjb3JlY2FyZCcsXG4gICAgXTtcblxuICAgIGNvbnN0IHRvcGJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRvcGJhci5jbGFzc05hbWUgPSAncHVibGlzaGVkLXRvcGJhcic7XG4gICAgdG9wYmFyLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXY+XG4gICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjExcHg7IGxldHRlci1zcGFjaW5nOjAuMTRlbTsgdGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlOyBjb2xvcjojRkRFNjhBOyBmb250LXdlaWdodDo3MDA7XCI+XG4gICAgICAgICAgSE9UIE9GRiBUSEUgUFJFU1NcbiAgICAgICAgPC9zcGFuPlxuICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1zZXJpZik7IGZvbnQtc2l6ZToxOXB4OyBmb250LXdlaWdodDo3MDA7XCI+XG4gICAgICAgICAgVEhFIE1FUklESUFOIFx1MjAxNCAke3BhZ2VMYWJlbHNbc3RhdGUucHVibGlzaGVkUGFnZV19XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8c3BhbiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtbW9ubyk7IGZvbnQtc2l6ZToxM3B4OyBjb2xvcjojRDZEM0QxO1wiPlxuICAgICAgICBQYWdlICR7c3RhdGUucHVibGlzaGVkUGFnZSArIDF9IC8gNFxuICAgICAgPC9zcGFuPlxuICAgIGA7XG4gICAgcGFuZWwuYXBwZW5kQ2hpbGQodG9wYmFyKTtcblxuICAgIGNvbnN0IHN0YWdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgc3RhZ2UuY2xhc3NOYW1lID0gJ21hZ2F6aW5lLXN0YWdlJztcblxuICAgIGNvbnN0IHNoZWV0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgc2hlZXQuY2xhc3NOYW1lID0gJ21hZy1zaGVldCc7XG5cbiAgICBpZiAoc3RhdGUucHVibGlzaGVkUGFnZSA9PT0gMCkge1xuICAgICAgc2hlZXQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IHN0eWxlPVwiYm9yZGVyLXRvcDozcHggc29saWQgdmFyKC0taW5rKTsgYm9yZGVyLWJvdHRvbToxcHggc29saWQgdmFyKC0tcnVsZSk7IHBhZGRpbmc6NnB4IDA7IGRpc3BsYXk6ZmxleDsganVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47IGZvbnQtc2l6ZToxMXB4OyBmb250LXdlaWdodDo3MDA7IGxldHRlci1zcGFjaW5nOjAuMTRlbTsgdGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlOyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO1wiPlxuICAgICAgICAgIDxzcGFuPk9BS1JJREdFIE1JRERMRSBTQ0hPT0wgUFJFU1M8L3NwYW4+XG4gICAgICAgICAgPHNwYW4+U1BFQ0lBTCBDQVBTVE9ORSBJU1NVRTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj5WT0wuIFZJSUk8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwidGV4dC1hbGlnbjpjZW50ZXI7IHBhZGRpbmc6MThweCAwIDEycHg7XCI+XG4gICAgICAgICAgPGgxIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1zZXJpZik7IGZvbnQtc2l6ZTpjbGFtcCgzNHB4LCA1dncsIDU0cHgpOyBtYXJnaW46MDsgbGV0dGVyLXNwYWNpbmc6LTAuMDJlbTsgbGluZS1oZWlnaHQ6MTtcIj5cbiAgICAgICAgICAgIFRIRSBNRVJJRElBTlxuICAgICAgICAgIDwvaDE+XG4gICAgICAgICAgPHAgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LXNlcmlmKTsgZm9udC1zaXplOjE3cHg7IGNvbG9yOnZhcigtLWluay1tdXRlZCk7IG1hcmdpbjo2cHggMCAxOHB4O1wiPlxuICAgICAgICAgICAgRWRpdGVkICZhbXA7IFB1Ymxpc2hlZCBieSB0aGUgR3JhZGUgOCBFZGl0b3ItaW4tQ2hpZWYgXHUwMEI3IEFsbCA0IERlc2tzIFZlcmlmaWVkXG4gICAgICAgICAgPC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1hZy1jb3Zlci1ncmlkXCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImJhY2tncm91bmQ6dmFyKC0tcGFwZXItY2FyZCk7IGJvcmRlcjoxLjVweCBzb2xpZCB2YXIoLS1pbmspOyBib3JkZXItdG9wOjVweCBzb2xpZCAjRDk3NzA2OyBwYWRkaW5nOjE2cHg7IGJvcmRlci1yYWRpdXM6NHB4O1wiPlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4OyBmb250LXdlaWdodDo3MDA7IGxldHRlci1zcGFjaW5nOjAuMTJlbTsgY29sb3I6I0Q5NzcwNjtcIj5DT1ZFUiBGRUFUVVJFPC9kaXY+XG4gICAgICAgICAgICA8aDIgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LXNlcmlmKTsgZm9udC1zaXplOjI0cHg7IG1hcmdpbjo0cHggMCA2cHg7XCI+VGhlIEdsYXNzIFRpZGU8L2gyPlxuICAgICAgICAgICAgPHAgc3R5bGU9XCJmb250LWZhbWlseTp2YXIoLS1mb250LXNlcmlmKTsgZm9udC1zaXplOjE0LjVweDsgbGluZS1oZWlnaHQ6MS41OyBtYXJnaW46MDsgY29sb3I6dmFyKC0taW5rLW11dGVkKTtcIj5cbiAgICAgICAgICAgICAgJHt0aGlzLmVzY2FwZUh0bWwoREVTS19DT05GSUdTLmxpdGVyYXJ5LnNwcmVhZFN1bW1hcnkpfVxuICAgICAgICAgICAgPC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7IGZsZXgtZGlyZWN0aW9uOmNvbHVtbjsgZ2FwOjEwcHg7XCI+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiYm9yZGVyLWxlZnQ6NHB4IHNvbGlkICNFMTFENDg7IHBhZGRpbmctbGVmdDoxMHB4O1wiPlxuICAgICAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiZm9udC1zaXplOjEzcHg7IGRpc3BsYXk6YmxvY2s7XCI+Vm9pY2VzICZhbXA7IERlYmF0ZTwvc3Ryb25nPlxuICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4OyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO1wiPkhhbGx3YXlzIEFyZW4ndCBTY3JvbGwgWm9uZXMgKEZhbGxhY3ktQXVkaXRlZCk8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJib3JkZXItbGVmdDo0cHggc29saWQgIzBEOTQ4ODsgcGFkZGluZy1sZWZ0OjEwcHg7XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJmb250LXNpemU6MTNweDsgZGlzcGxheTpibG9jaztcIj5DYW1wdXMgU2NpZW5jZTwvc3Ryb25nPlxuICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4OyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO1wiPlJvb2Z0b3AgUG9sbGluYXRvcnMgVGFrZSBGbGlnaHQgKENvcHktUmV2aXNlZCk8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJib3JkZXItbGVmdDo0cHggc29saWQgIzRGNDZFNTsgcGFkZGluZy1sZWZ0OjEwcHg7XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJmb250LXNpemU6MTNweDsgZGlzcGxheTpibG9jaztcIj5GYWN0LUNoZWNrIExlZGdlcjwvc3Ryb25nPlxuICAgICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4OyBjb2xvcjp2YXIoLS1pbmstbXV0ZWQpO1wiPjEwMCUgUHJpbWFyeSBTb3VyY2UgJmFtcDsgTUxBIENpdGF0aW9uIFZlcmlmaWVkPC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnB1Ymxpc2hlZFBhZ2UgPT09IDEpIHtcbiAgICAgIHNoZWV0LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1hZy1zcHJlYWQtZ3JpZFwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExcHg7IGZvbnQtd2VpZ2h0OjcwMDsgbGV0dGVyLXNwYWNpbmc6MC4xMmVtOyBjb2xvcjojRDk3NzA2O1wiPlBBR0UgMiBcdTAwQjcgRklDVElPTiBTUE9UTElHSFQ8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtc2VyaWYpOyBmb250LXNpemU6MjRweDsgbWFyZ2luOjRweCAwIDZweDtcIj5UaGUgR2xhc3MgVGlkZTwvaDI+XG4gICAgICAgICAgICA8cCBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtc2VyaWYpOyBmb250LXNpemU6MTQuNXB4OyBsaW5lLWhlaWdodDoxLjU1O1wiPlxuICAgICAgICAgICAgICBcdTIwMUNBIGJyb2tlbiBkaWFsIGZlZWxzIGtpbmRlciB0aGFuIGEgcmlzaW5nIGZsb29kLFx1MjAxRCBNYXJhIG11dHRlcmVkLCB3aXBpbmcgc2FsdCBmcm9tIHRoZSBnbGFzcyBmYWNlLFxuICAgICAgICAgICAgICBcdTIwMUN1bnRpbCB0aGUgd2F0ZXIgcmVhY2hlcyB0aGUgZG9vcnN0ZXAuXHUyMDFEIFdpdGggdHdvIHNoYXJwIHR1cm5zIG9mIHRoZSB3cmVuY2gsIHNoZSBmcmVlZCB0aGUgamFtbWVkIGdlYXIuXG4gICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiYmFja2dyb3VuZDojRkVGM0M3OyBib3JkZXItbGVmdDo0cHggc29saWQgI0Q5NzcwNjsgcGFkZGluZzoxMHB4IDEycHg7IGZvbnQtc2l6ZToxM3B4OyBib3JkZXItcmFkaXVzOjRweDtcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5MaXRlcmFyeSBEZXNrIE5vdGU6PC9zdHJvbmc+IFN5bWJvbGlzbSBvZiB0aGUgc3RhbGxlZCB0aWRlLWNsb2NrIGFuZCBNYXJhXHUyMDE5cyBjaG9pY2Ugb2YgdHJ1dGggb3ZlciBkZW5pYWwgdmVyaWZpZWQuXG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4OyBmb250LXdlaWdodDo3MDA7IGxldHRlci1zcGFjaW5nOjAuMTJlbTsgY29sb3I6I0UxMUQ0ODtcIj5QQUdFIDIgXHUwMEI3IFZPSUNFUyAmYW1wOyBERUJBVEU8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtc2VyaWYpOyBmb250LXNpemU6MjRweDsgbWFyZ2luOjRweCAwIDZweDtcIj5IYWxsd2F5cyBBcmVuJ3QgU2Nyb2xsIFpvbmVzPC9oMj5cbiAgICAgICAgICAgIDxwIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1zZXJpZik7IGZvbnQtc2l6ZToxNC41cHg7IGxpbmUtaGVpZ2h0OjEuNTU7XCI+XG4gICAgICAgICAgICAgIEF0dGVuZGFuY2Ugb2ZmaWNlIHJlY29yZHMgc2hvdyBoYWxsd2F5IHRhcmRpZXMgcm9zZSAxOCUgYWZ0ZXIgcGhvbmUgcnVsZXMgd2VyZSByZWxheGVkLiBSYXRoZXIgdGhhblxuICAgICAgICAgICAgICBleHRyZW1lIGJhbnMsIG91ciBhdWRpdGVkIG9wLWVkIHByb3Bvc2VzIGJhbGFuY2VkIHBob25lLWZyZWUgcGFzc2luZyB6b25lcy5cbiAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJiYWNrZ3JvdW5kOiNGRkU0RTY7IGJvcmRlci1sZWZ0OjRweCBzb2xpZCAjRTExRDQ4OyBwYWRkaW5nOjEwcHggMTJweDsgZm9udC1zaXplOjEzcHg7IGJvcmRlci1yYWRpdXM6NHB4O1wiPlxuICAgICAgICAgICAgICA8c3Ryb25nPk9wLUVkIEF1ZGl0IFNlYWw6PC9zdHJvbmc+IFN0cmF3bWFuLCBhZCBob21pbmVtLCBhbmQgZmFsc2UgZGlsZW1tYSBjbGFpbXMgZmxhZ2dlZCBhbmQgY29ycmVjdGVkLlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9IGVsc2UgaWYgKHN0YXRlLnB1Ymxpc2hlZFBhZ2UgPT09IDIpIHtcbiAgICAgIHNoZWV0LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIm1hZy1zcHJlYWQtZ3JpZFwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExcHg7IGZvbnQtd2VpZ2h0OjcwMDsgbGV0dGVyLXNwYWNpbmc6MC4xMmVtOyBjb2xvcjojMEQ5NDg4O1wiPlBBR0UgMyBcdTAwQjcgQ0FNUFVTIFNDSUVOQ0U8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtc2VyaWYpOyBmb250LXNpemU6MjRweDsgbWFyZ2luOjRweCAwIDZweDtcIj5Sb29mdG9wIFBvbGxpbmF0b3JzIFRha2UgRmxpZ2h0PC9oMj5cbiAgICAgICAgICAgIDxwIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1zZXJpZik7IGZvbnQtc2l6ZToxNC41cHg7IGxpbmUtaGVpZ2h0OjEuNTU7XCI+XG4gICAgICAgICAgICAgIFNjaWVuY2UgY2x1YiB2b2x1bnRlZXJzIHBsYW50ZWQgbmF0aXZlIG1pbGt3ZWVkIG9uIHRoZSByb29mLiBUaGUgc2V2ZW50aC1ncmFkZXJzIHdhdGNoZWQgdGhlIG1hc29uIGJlZXNcbiAgICAgICAgICAgICAgYnV6emluZyBsb3VkbHkgb3ZlciB0aGUgc29sYXIgcGFuZWxzLiBBbHRob3VnaCB0aGUgZmlyc3Qtc2Vhc29uIGhhcnZlc3Qgd2FzIHNtYWxsLCB0aGUgY2FmZXRlcmlhIHN0aWxsXG4gICAgICAgICAgICAgIHNlcnZlZCBmcmVzaCBtaW50IHRlYS5cbiAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJiYWNrZ3JvdW5kOiNDQ0ZCRjE7IGJvcmRlci1sZWZ0OjRweCBzb2xpZCAjMEQ5NDg4OyBwYWRkaW5nOjEwcHggMTJweDsgZm9udC1zaXplOjEzcHg7IGJvcmRlci1yYWRpdXM6NHB4O1wiPlxuICAgICAgICAgICAgICA8c3Ryb25nPkNvcHkgRGVzayBTZWFsOjwvc3Ryb25nPiBBY3RpdmUgdm9pY2UsIG1vZGlmaWVyIHBsYWNlbWVudCwgc3ViamVjdC12ZXJiIGFncmVlbWVudCwgYW5kIHN5bnRheCBwb2xpc2hlZC5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjExcHg7IGZvbnQtd2VpZ2h0OjcwMDsgbGV0dGVyLXNwYWNpbmc6MC4xMmVtOyBjb2xvcjojNEY0NkU1O1wiPlBBR0UgMyBcdTAwQjcgU09VUkNFUyAmYW1wOyBNQVNUSEVBRDwvZGl2PlxuICAgICAgICAgICAgPGgyIHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1zZXJpZik7IGZvbnQtc2l6ZToyNHB4OyBtYXJnaW46NHB4IDAgNnB4O1wiPlZlcmlmaWVkIENpdGF0aW9uczwvaDI+XG4gICAgICAgICAgICA8dWwgc3R5bGU9XCJmb250LXNpemU6MTMuNXB4OyBsaW5lLWhlaWdodDoxLjU1OyBwYWRkaW5nLWxlZnQ6MThweDsgbWFyZ2luOjhweCAwO1wiPlxuICAgICAgICAgICAgICA8bGk+T2FrcmlkZ2UgTGlicmFyeSBBbm51YWwgTWVkaWEgU3VydmV5IChuID0gMjQwKTogNDIlIG1vbnRobHkgcHJpbnQgcmVhZGVyc2hpcC48L2xpPlxuICAgICAgICAgICAgICA8bGk+UHJpbmNpcGFsIFJvc2EgQWx2YXJleiBpbnRlcnZpZXc6IFx1MjAxQ3ZlcmlmeSBiZWZvcmUgdGhleSBhbXBsaWZ5XHUyMDFEIChBbHZhcmV6KS48L2xpPlxuICAgICAgICAgICAgICA8bGk+RmFjaWxpdGllcyBUaGVybWFsIExvZzogQ29uZmlybWVkIDMuNVx1MDBCMEYgcm9vZnRvcCBjb29saW5nIHVuZGVyIHBsYW50ZXIgYmVkcy48L2xpPlxuICAgICAgICAgICAgPC91bD5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJiYWNrZ3JvdW5kOiNFMEU3RkY7IGJvcmRlci1sZWZ0OjRweCBzb2xpZCAjNEY0NkU1OyBwYWRkaW5nOjEwcHggMTJweDsgZm9udC1zaXplOjEzcHg7IGJvcmRlci1yYWRpdXM6NHB4O1wiPlxuICAgICAgICAgICAgICA8c3Ryb25nPkZhY3QtQ2hlY2sgU2VhbDo8L3N0cm9uZz4gVW5yZWxpYWJsZSBibG9nIHJlamVjdGVkOyBkZWNpbWFsIHR5cG8gY29ycmVjdGVkIHByaW9yIHRvIHByZXNzLlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9IGVsc2Uge1xuICAgICAgc2hlZXQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IHN0eWxlPVwidGV4dC1hbGlnbjpjZW50ZXI7XCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4OyBmb250LXdlaWdodDo3MDA7IGxldHRlci1zcGFjaW5nOjAuMTZlbTsgdGV4dC10cmFuc2Zvcm06dXBwZXJjYXNlOyBjb2xvcjojQjQ1MzA5O1wiPlxuICAgICAgICAgICAgRURJVE9SLUlOLUNISUVGIFNDT1JFQ0FSRFxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxoMiBzdHlsZT1cImZvbnQtZmFtaWx5OnZhcigtLWZvbnQtc2VyaWYpOyBmb250LXNpemU6Y2xhbXAoMjZweCwgNHZ3LCAzOHB4KTsgbWFyZ2luOjZweCAwIDRweDtcIj5cbiAgICAgICAgICAgICR7dGhpcy5lc2NhcGVIdG1sKHN0YXRlLnJhbmtUaXRsZSl9XG4gICAgICAgICAgPC9oMj5cbiAgICAgICAgICA8cCBzdHlsZT1cImZvbnQtc2l6ZToxNC41cHg7IGNvbG9yOnZhcigtLWluay1tdXRlZCk7IG1hcmdpbjowIDAgMTRweDtcIj5cbiAgICAgICAgICAgIFRoZSBNZXJpZGlhbiBTcGVjaWFsIElzc3VlIGlzIG9mZmljaWFsbHkgcHVibGlzaGVkIGFuZCBoaXR0aW5nIGNhbXB1cyBuZXdzc3RhbmRzIVxuICAgICAgICAgIDwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZWNhcmQtZ3JpZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS1ib3hcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsYWJlbFwiPkZpcnN0LVRyeSBFTEEgQWNjdXJhY3k8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2YWxcIj4ke3N0YXRlLmFjY3VyYWN5fSU8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2NvcmUtYm94XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGFiZWxcIj5EZWFkbGluZSBSdXNoIEJvbnVzPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidmFsXCI+KyR7c3RhdGUuZGVhZGxpbmVCb251c308L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2NvcmUtYm94XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibGFiZWxcIj5Ub3RhbCBFZGl0b3JpYWwgU2NvcmU8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2YWxcIiBzdHlsZT1cImNvbG9yOiNCNDUzMDk7XCI+JHtzdGF0ZS5zY29yZX08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmdyaWQ7IGdyaWQtdGVtcGxhdGUtY29sdW1uczpyZXBlYXQoNCwgbWlubWF4KDAsIDFmcikpOyBnYXA6OHB4OyBtYXJnaW4tdG9wOjEwcHg7XCI+XG4gICAgICAgICAgJHtERVNLX09SREVSLm1hcCgoaWQpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGNmZyA9IERFU0tfQ09ORklHU1tpZF07XG4gICAgICAgICAgICBjb25zdCBwID0gc3RhdGUuZGVza1Byb2dyZXNzW2lkXTtcbiAgICAgICAgICAgIHJldHVybiBgXG4gICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJiYWNrZ3JvdW5kOnZhcigtLXBhcGVyLWNhcmQpOyBib3JkZXI6MXB4IHNvbGlkIHZhcigtLXJ1bGUpOyBib3JkZXItdG9wOjNweCBzb2xpZCAke2NmZy5hY2NlbnRIZXh9OyBib3JkZXItcmFkaXVzOjRweDsgcGFkZGluZzo4cHggMTBweDsgdGV4dC1hbGlnbjpjZW50ZXI7XCI+XG4gICAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMXB4OyBmb250LXdlaWdodDo3MDA7IGNvbG9yOnZhcigtLWluayk7XCI+JHtjZmcubmFtZX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1mYW1pbHk6dmFyKC0tZm9udC1tb25vKTsgZm9udC1zaXplOjEzcHg7IGNvbG9yOiMxNTgwM0Q7IGZvbnQtd2VpZ2h0OjcwMDsgbWFyZ2luLXRvcDozcHg7XCI+XG4gICAgICAgICAgICAgICAgICAke3AuZmlyc3RUcnlDb3JyZWN0fS8ke2NmZy5jaGFsbGVuZ2VzLmxlbmd0aH0gRmlyc3QtVHJ5XG4gICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYDtcbiAgICAgICAgICB9KS5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIHN0YWdlLmFwcGVuZENoaWxkKHNoZWV0KTtcbiAgICBwYW5lbC5hcHBlbmRDaGlsZChzdGFnZSk7XG5cbiAgICAvLyBGb290ZXIgd2l0aCBGbGlwIFBhZ2UgY29udHJvbHMgJiBSZXBsYXlcbiAgICBjb25zdCBmb290ZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBmb290ZXIuY2xhc3NOYW1lID0gJ3B1Ymxpc2hlZC1mb290ZXInO1xuXG4gICAgY29uc3QgcHJldkJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIHByZXZCdG4udHlwZSA9ICdidXR0b24nO1xuICAgIHByZXZCdG4uY2xhc3NOYW1lID0gJ2h1ZC1idG4nO1xuICAgIHByZXZCdG4uZGlzYWJsZWQgPSBzdGF0ZS5wdWJsaXNoZWRQYWdlID09PSAwO1xuICAgIHByZXZCdG4udGV4dENvbnRlbnQgPSAnXHUyMTkwIEZsaXAgQmFjayc7XG4gICAgcHJldkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2Z4LnBsYXkoJ3BhZ2VfZmxpcCcpO1xuICAgICAgdGhpcy5zdG9yZS5zZXRQdWJsaXNoZWRQYWdlKHN0YXRlLnB1Ymxpc2hlZFBhZ2UgLSAxKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHJpZ2h0Q29udHJvbHMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICByaWdodENvbnRyb2xzLnN0eWxlLmRpc3BsYXkgPSAnZmxleCc7XG4gICAgcmlnaHRDb250cm9scy5zdHlsZS5nYXAgPSAnMTBweCc7XG5cbiAgICBpZiAoc3RhdGUucHVibGlzaGVkUGFnZSA8IDMpIHtcbiAgICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIG5leHRCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgbmV4dEJ0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1jdGEgZ29sZCc7XG4gICAgICBuZXh0QnRuLnN0eWxlLm1pbkhlaWdodCA9ICc0MnB4JztcbiAgICAgIG5leHRCdG4uc3R5bGUuZm9udFNpemUgPSAnMTZweCc7XG4gICAgICBuZXh0QnRuLnRleHRDb250ZW50ID0gc3RhdGUucHVibGlzaGVkUGFnZSA9PT0gMiA/ICdWaWV3IFNjb3JlY2FyZCBcdTIxOTInIDogJ0ZsaXAgUGFnZSBcdTIxOTInO1xuICAgICAgbmV4dEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZngucGxheSgncGFnZV9mbGlwJyk7XG4gICAgICAgIHRoaXMuc3RvcmUuc2V0UHVibGlzaGVkUGFnZShzdGF0ZS5wdWJsaXNoZWRQYWdlICsgMSk7XG4gICAgICB9KTtcbiAgICAgIHJpZ2h0Q29udHJvbHMuYXBwZW5kQ2hpbGQobmV4dEJ0bik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJlcGxheUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgcmVwbGF5QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIHJlcGxheUJ0bi5jbGFzc05hbWUgPSAncHJpbWFyeS1jdGEgZ29sZCc7XG4gICAgICByZXBsYXlCdG4uc3R5bGUubWluSGVpZ2h0ID0gJzQycHgnO1xuICAgICAgcmVwbGF5QnRuLnN0eWxlLmZvbnRTaXplID0gJzE2cHgnO1xuICAgICAgcmVwbGF5QnRuLnRleHRDb250ZW50ID0gJ1B1Ymxpc2ggQW5vdGhlciBJc3N1ZSAoUmVwbGF5KSc7XG4gICAgICByZXBsYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2Z4LnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMuY2xlYXJUcmFuc2llbnQoKTtcbiAgICAgICAgdGhpcy5zdG9yZS5yZXNldCgpO1xuICAgICAgfSk7XG4gICAgICByaWdodENvbnRyb2xzLmFwcGVuZENoaWxkKHJlcGxheUJ0bik7XG4gICAgfVxuXG4gICAgZm9vdGVyLmFwcGVuZENoaWxkKHByZXZCdG4pO1xuICAgIGZvb3Rlci5hcHBlbmRDaGlsZChyaWdodENvbnRyb2xzKTtcbiAgICBwYW5lbC5hcHBlbmRDaGlsZChmb290ZXIpO1xuXG4gICAgYmFja2Ryb3AuYXBwZW5kQ2hpbGQocGFuZWwpO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChiYWNrZHJvcCk7XG4gIH1cblxuICBwcml2YXRlIGVzY2FwZUh0bWwoc3RyOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIHJldHVybiBzdHJcbiAgICAgIC5yZXBsYWNlKC8mL2csICcmYW1wOycpXG4gICAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgICAucmVwbGFjZSgvPi9nLCAnJmd0OycpXG4gICAgICAucmVwbGFjZSgvXCIvZywgJyZxdW90OycpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8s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SSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxLQUFLLEVBQUU7QUFBQSxRQUNmO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLG1CQUFXLE1BQU0sTUFBTSxlQUFlO0FBQUEsTUFDeEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxtQkFBVyxNQUFNLE9BQU8sZUFBZTtBQUFBLE1BQ3pDO0FBQUEsTUFDQSxTQUFTLFFBQWdCO0FBQ3ZCLGdCQUFRLGVBQWU7QUFDdkIsY0FBTSxTQUFTLE1BQU07QUFBQSxNQUN2QjtBQUFBLE1BQ0Esb0JBQW9CO0FBQ2xCLGdCQUFRLGVBQWU7QUFDdkIsY0FBTSxrQkFBa0I7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGdCQUFRLGVBQWU7QUFDdkIsY0FBTSxNQUFNO0FBQUEsTUFDZDtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
