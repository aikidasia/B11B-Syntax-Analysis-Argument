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

  // ../tmp/pf-build-phaser-shim-Buk0Tx/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Buk0Tx/phaser-global-shim.cjs"(exports, module) {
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
  var NoirAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "unreliable_narrator_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      await this.manager.load({
        bgm: "assets/audio/noir_bgm.mp3",
        pin: "assets/audio/sfx_pin.wav",
        rustle: "assets/audio/sfx_rustle.wav",
        alarm: "assets/audio/sfx_alarm.wav",
        stamp: "assets/audio/sfx_stamp.wav",
        wrong: "assets/audio/sfx_wrong.wav",
        complete: "assets/audio/sfx_complete.wav"
      });
      this.loaded = true;
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 650 });
      }
    }
    playPin() {
      this.manager.unlock();
      this.manager.playSfx("pin", { volume: 0.65, jitter: 0.08 });
    }
    playRustle() {
      this.manager.unlock();
      this.manager.playSfx("rustle", { volume: 0.55, jitter: 0.1 });
    }
    playAlarm() {
      this.manager.unlock();
      this.manager.playSfx("alarm", { volume: 0.78 });
    }
    playStamp() {
      this.manager.unlock();
      this.manager.playSfx("stamp", { volume: 0.85 });
    }
    playWrong() {
      this.manager.unlock();
      this.manager.playSfx("wrong", { volume: 0.6 });
    }
    playComplete() {
      this.manager.unlock();
      this.manager.playSfx("complete", { volume: 0.8 });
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

  // src/scenes/DeskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var DeskScene = class extends import_phaser.default.Scene {
    callbacks;
    deskBg;
    lampGlow;
    alertOverlay;
    dustMotes = [];
    cornerPins = [];
    fxCanvas = null;
    fxCtx = null;
    polyCanvas = null;
    polyCtx = null;
    scrapImg = null;
    scraps = [];
    stampWaves = [];
    polySamples = [];
    polyPhase = 0;
    polySpike = 0;
    displayedReliability = 100;
    alertAlpha = 0;
    simTime = 0;
    paused = false;
    // Gamepad edge-detection state
    gpPrevButtons = [];
    gpAxisCooldown = 0;
    resizeHandler;
    constructor() {
      super({ key: "DeskScene" });
    }
    setCallbacks(callbacks) {
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("noir_desk", "assets/backgrounds/noir_desk.png");
      this.load.image("pin_brass", "assets/sprites/pin_brass.png");
      this.load.image("pin_red", "assets/sprites/pin_red.png");
      this.load.image("paper_scrap", "assets/sprites/paper_scrap.png");
      this.load.image("seal_stamp", "assets/sprites/seal_stamp.png");
    }
    create() {
      this.dustMotes = [];
      this.cornerPins = [];
      this.scraps = [];
      this.stampWaves = [];
      this.polySamples = new Array(90).fill(0);
      this.polySpike = 0;
      this.displayedReliability = 100;
      this.alertAlpha = 0;
      this.paused = false;
      this.fxCanvas = document.getElementById("fx-canvas");
      this.fxCtx = this.fxCanvas ? this.fxCanvas.getContext("2d") : null;
      this.polyCanvas = document.getElementById("polygraph-canvas");
      this.polyCtx = this.polyCanvas ? this.polyCanvas.getContext("2d") : null;
      if (!this.scrapImg) {
        const img = new Image();
        img.src = "assets/sprites/paper_scrap.png";
        this.scrapImg = img;
      }
      const w = this.scale.width;
      const h = this.scale.height;
      this.deskBg = this.add.image(w / 2, h / 2, "noir_desk").setDepth(0);
      this.lampGlow = this.add.graphics().setDepth(1);
      for (let i = 0; i < 4; i++) {
        const pin = this.add.image(0, 0, i % 2 === 0 ? "pin_brass" : "pin_red").setDepth(2).setAlpha(0.75).setScale(0.11);
        this.cornerPins.push(pin);
      }
      for (let i = 0; i < 24; i++) {
        const mx = import_phaser.default.Math.Between(0, Math.max(100, w));
        const my = import_phaser.default.Math.Between(0, Math.max(100, h));
        const radius = import_phaser.default.Math.FloatBetween(1.1, 2.5);
        const baseAlpha = import_phaser.default.Math.FloatBetween(0.12, 0.36);
        const sprite = this.add.circle(mx, my, radius, 16240518, baseAlpha).setDepth(3);
        this.dustMotes.push({
          sprite,
          vx: import_phaser.default.Math.FloatBetween(-8, 8),
          vy: import_phaser.default.Math.FloatBetween(-6, 5),
          baseAlpha,
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.alertOverlay = this.add.rectangle(w / 2, h / 2, w, h, 14694974, 0).setDepth(10);
      this.layoutScene(w, h);
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.dustMotes = [];
        this.cornerPins = [];
        this.scraps = [];
        this.stampWaves = [];
      });
      this.callbacks?.onSceneReady();
    }
    layoutScene(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(240, height);
      if (this.deskBg) {
        this.deskBg.setPosition(w / 2, h / 2);
        const scaleX = w / this.deskBg.width;
        const scaleY = h / this.deskBg.height;
        const coverScale = Math.max(scaleX, scaleY) * 1.04;
        this.deskBg.setScale(coverScale);
      }
      if (this.lampGlow) {
        this.lampGlow.clear();
        this.lampGlow.fillStyle(16103510, 0.08);
        this.lampGlow.fillEllipse(w * 0.5, h * 0.14, w * 0.72, h * 0.52);
        this.lampGlow.fillStyle(16098851, 0.05);
        this.lampGlow.fillEllipse(w * 0.5, h * 0.45, w * 0.85, h * 0.75);
      }
      if (this.alertOverlay) {
        this.alertOverlay.setPosition(w / 2, h / 2);
        this.alertOverlay.setSize(w, h);
      }
      const padX = Math.max(18, w * 0.025);
      const padY = Math.max(18, h * 0.04);
      const coords = [
        [padX, padY],
        [w - padX, padY],
        [padX, h - padY],
        [w - padX, h - padY]
      ];
      this.cornerPins.forEach((pin, idx) => {
        pin.setPosition(coords[idx][0], coords[idx][1]);
      });
      if (this.fxCanvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.fxCanvas.width = Math.round(w * dpr);
        this.fxCanvas.height = Math.round(h * dpr);
        if (this.fxCtx) {
          this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
    }
    triggerContradictionJolt(impactX, impactY) {
      this.polySpike = 1;
      this.alertAlpha = 0.24;
      this.cameras.main.shake(380, 0.011);
      this.stampWaves.push({
        x: impactX,
        y: impactY,
        radius: 18,
        maxRadius: 150,
        alpha: 0.95
      });
      const w = this.scale.width;
      const h = this.scale.height;
      const count = 16;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + import_phaser.default.Math.FloatBetween(-0.25, 0.25);
        const speed = import_phaser.default.Math.FloatBetween(220, 560);
        const originX = i < 10 ? impactX : import_phaser.default.Math.FloatBetween(w * 0.15, w * 0.85);
        const originY = i < 10 ? impactY : import_phaser.default.Math.FloatBetween(h * 0.2, h * 0.7);
        this.scraps.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - import_phaser.default.Math.FloatBetween(60, 180),
          angle: import_phaser.default.Math.FloatBetween(0, Math.PI * 2),
          vAngle: import_phaser.default.Math.FloatBetween(-7.5, 7.5),
          scale: import_phaser.default.Math.FloatBetween(0.16, 0.3),
          life: 0,
          maxLife: import_phaser.default.Math.FloatBetween(1.15, 1.85),
          flutterPhase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
    }
    triggerWrongPulse() {
      this.polySpike = Math.max(this.polySpike, 0.35);
      this.cameras.main.shake(150, 35e-4);
    }
    setPaused(p) {
      this.paused = p;
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
      this.pollGamepad(dt);
    }
    stepSimulation(dt) {
      this.simTime += dt;
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.dustMotes) {
        m.sprite.x += m.vx * dt;
        m.sprite.y += m.vy * dt;
        if (m.sprite.x < -10) m.sprite.x = w + 10;
        if (m.sprite.x > w + 10) m.sprite.x = -10;
        if (m.sprite.y < -10) m.sprite.y = h + 10;
        if (m.sprite.y > h + 10) m.sprite.y = -10;
        const flicker = 0.65 + 0.35 * Math.sin(this.simTime * 1.8 + m.phase);
        m.sprite.setAlpha(m.baseAlpha * flicker);
      }
      if (this.alertAlpha > 0) {
        this.alertAlpha = Math.max(0, this.alertAlpha - dt * 0.65);
      }
      if (this.alertOverlay) {
        this.alertOverlay.setFillStyle(14694974, this.alertAlpha);
      }
      const targetRel = this.callbacks?.getReliabilityTarget() ?? 100;
      this.displayedReliability += (targetRel - this.displayedReliability) * Math.min(1, dt * 8);
      this.polySpike = Math.max(0, this.polySpike - dt * 1.15);
      this.polyPhase += dt * (8 + this.polySpike * 28);
      const instability = (100 - this.displayedReliability) / 100;
      const baseWave = Math.sin(this.polyPhase) * (0.14 + instability * 0.25) + Math.sin(this.polyPhase * 2.7) * (0.06 + instability * 0.16);
      const spikeWave = this.polySpike > 0.01 ? Math.sin(this.polyPhase * 4.5) * this.polySpike * 0.92 : 0;
      const sample = Math.max(-0.96, Math.min(0.96, baseWave + spikeWave));
      this.polySamples.push(sample);
      if (this.polySamples.length > 90) {
        this.polySamples.shift();
      }
      this.renderPolygraph();
      for (let i = this.scraps.length - 1; i >= 0; i--) {
        const p = this.scraps[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.scraps.splice(i, 1);
          continue;
        }
        p.vx *= Math.pow(0.24, dt);
        p.vy += 320 * dt;
        p.vy *= Math.pow(0.45, dt);
        p.x += (p.vx + Math.sin(this.simTime * 8 + p.flutterPhase) * 32) * dt;
        p.y += p.vy * dt;
        p.angle += p.vAngle * dt;
      }
      for (let i = this.stampWaves.length - 1; i >= 0; i--) {
        const sw = this.stampWaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 7);
        sw.alpha -= dt * 1.9;
        if (sw.alpha <= 0.02) {
          this.stampWaves.splice(i, 1);
        }
      }
      this.renderFxOverlay(w, h);
    }
    renderPolygraph() {
      const ctx = this.polyCtx;
      const canvas = this.polyCanvas;
      if (!ctx || !canvas) return;
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      ctx.strokeStyle = "rgba(130, 175, 150, 0.14)";
      ctx.lineWidth = 1;
      const step = 16;
      for (let x = 0; x < cw; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ch);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, ch / 2);
      ctx.lineTo(cw, ch / 2);
      ctx.stroke();
      let stroke = "#62df8d";
      if (this.polySpike > 0.25 || this.displayedReliability <= 35) {
        stroke = "#ff4c52";
      } else if (this.displayedReliability <= 70) {
        stroke = "#f5a623";
      }
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.shadowColor = stroke;
      ctx.shadowBlur = this.polySpike > 0.15 ? 10 : 5;
      ctx.beginPath();
      const len = this.polySamples.length;
      for (let i = 0; i < len; i++) {
        const x = i / Math.max(1, len - 1) * (cw - 14);
        const y = ch / 2 + this.polySamples[i] * (ch * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const lastSample = this.polySamples[len - 1] ?? 0;
      const tipX = cw - 14;
      const tipY = ch / 2 + lastSample * (ch * 0.42);
      ctx.fillStyle = "#fff3d6";
      ctx.beginPath();
      ctx.arc(tipX, tipY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    renderFxOverlay(w, h) {
      const ctx = this.fxCtx;
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      const links = this.callbacks?.getLinks() ?? [];
      for (const link of links) {
        this.drawRedString(ctx, link.x1, link.y1, link.x2, link.y2, "#e03a3e", 3, false);
      }
      const drag = this.callbacks?.getDragString();
      if (drag && drag.active) {
        const color = drag.errorFlash > 0 ? "#ff6b6b" : "#f5a623";
        this.drawRedString(ctx, drag.x1, drag.y1, drag.x2, drag.y2, color, 2.8, true);
      }
      for (const sw of this.stampWaves) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 118, 92, ${sw.alpha})`;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = "#ff4c52";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (this.scrapImg && this.scrapImg.complete && this.scrapImg.naturalWidth > 0) {
        for (const p of this.scraps) {
          const t = p.life / p.maxLife;
          const alpha = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
          const size = 256 * p.scale;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 5;
          ctx.drawImage(this.scrapImg, -size / 2, -size / 2, size, size);
          ctx.restore();
        }
      }
    }
    drawRedString(ctx, x1, y1, x2, y2, color, width, dashed) {
      const midX = (x1 + x2) / 2;
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const sag = Math.min(48, dist * 0.14);
      const midY = (y1 + y2) / 2 + sag;
      ctx.save();
      ctx.strokeStyle = "rgba(0, 0, 0, 0.48)";
      ctx.lineWidth = width + 2;
      ctx.lineCap = "round";
      if (dashed) ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 5);
      ctx.quadraticCurveTo(midX, midY + 7, x2, y2 + 5);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(midX, midY, x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffe3a8";
      ctx.beginPath();
      ctx.arc(x1, y1, 4.2, 0, Math.PI * 2);
      ctx.arc(x2, y2, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    pollGamepad(dt) {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads?.[0];
      if (!gp) return;
      this.gpAxisCooldown = Math.max(0, this.gpAxisCooldown - dt);
      const isPressed = (idx) => Boolean(gp.buttons[idx]?.pressed);
      const justPressed = (idx) => isPressed(idx) && !this.gpPrevButtons[idx];
      if (justPressed(0)) this.callbacks?.onGamepadAction("confirm");
      if (justPressed(1)) this.callbacks?.onGamepadAction("cancel");
      if (justPressed(12) || justPressed(13)) this.callbacks?.onGamepadAction("claimNext");
      if (justPressed(14) || justPressed(15)) this.callbacks?.onGamepadAction("evNext");
      if (this.gpAxisCooldown <= 0) {
        if (Math.abs(gp.axes[1] ?? 0) > 0.65) {
          this.callbacks?.onGamepadAction("claimNext");
          this.gpAxisCooldown = 0.25;
        } else if (Math.abs(gp.axes[0] ?? 0) > 0.65) {
          this.callbacks?.onGamepadAction("evNext");
          this.gpAxisCooldown = 0.25;
        }
      }
      this.gpPrevButtons = gp.buttons.map((b) => b.pressed);
    }
  };

  // src/cases.ts
  var CASES = [
    {
      id: "case_01_trophy",
      numberLabel: "CASE 01 / 03",
      title: "The Silver Trophy Incident",
      narratorName: "MARCUS VANCE",
      narratorRole: "Debate Captain",
      documentType: "SWORN STATEMENT",
      segments: [
        { text: "After Tuesday\u2019s meeting, " },
        {
          text: "I stayed in Room 204 completely alone to polish the glass trophy case.",
          claimId: "c1_alone",
          claimCode: "A"
        },
        { text: " I barely touched the frame, yet " },
        {
          text: "the latch was already rusted shut, so the top shelf collapsed all by itself.",
          claimId: "c1_latch",
          claimCode: "B"
        },
        { text: " I caught the silver cup before it hit the linoleum, and " },
        {
          text: "everyone on the team thanked me for saving the championship trophy.",
          claimId: "c1_thanked",
          claimCode: "C"
        }
      ],
      claims: [
        {
          id: "c1_alone",
          code: "A",
          shortLabel: "Claim A: Completely alone",
          matchingEvidenceId: "e1_log",
          sealText: "OMISSION EXPOSED",
          citationText: "Cited: The Custodian\u2019s Sign-In Log proves Devon entered Room 204 with Marcus\u2014contradicting his claim of being alone.",
          wrongHint: "Check who was actually in Room 204 with Marcus\u2014look for a record of room entry."
        },
        {
          id: "c1_latch",
          code: "B",
          shortLabel: "Claim B: Rusted latch",
          matchingEvidenceId: "e1_hinge",
          sealText: "CONTRADICTION VERIFIED",
          citationText: "Cited: Fresh wrench scratches and an unrusted latch show the case was tampered with, not broken by rust.",
          wrongHint: "Look closely at the physical condition of the trophy case hardware."
        },
        {
          id: "c1_thanked",
          code: "C",
          shortLabel: "Claim C: Team thanked him",
          matchingEvidenceId: "e1_priya",
          sealText: "BIAS EXPOSED",
          citationText: "Cited: Priya\u2019s reaction reveals teammates were upset about a stunt gone wrong\u2014nobody thanked him.",
          wrongHint: "Compare Marcus\u2019s boast about praise against how a teammate actually reacted."
        }
      ],
      evidence: [
        {
          id: "e1_hinge",
          source: "PHYSICAL CLUE // CASE HINGE",
          category: "PHYSICAL CLUE",
          text: "Fresh metal wrench scratches mark the brass hinge; zero rust appears anywhere on the unbroken latch.",
          tiltDeg: -1.1,
          pinVariant: "red"
        },
        {
          id: "e1_priya",
          source: "MARGIN REACTION // PRIYA",
          category: "WITNESS REACTION",
          text: 'Priya crossed her arms and muttered, "He dropped the cup while filming a stunt\u2014nobody applauded."',
          tiltDeg: 0.9,
          pinVariant: "brass"
        },
        {
          id: "e1_log",
          source: "CUSTODIAN SIGN-IN LOG",
          category: "MARGIN RECORD",
          text: "Hallway log records Marcus Vance and Devon Park unlocking Room 204 together at 3:40 PM.",
          tiltDeg: -0.7,
          pinVariant: "red"
        }
      ],
      biasType: "Self-Serving Bias & Selective Omission",
      biasSummary: "Marcus reshapes an embarrassing mistake into a heroic rescue. By omitting his accomplice, blaming phantom rust, and inventing applause, he proves himself an unreliable narrator protecting his own image."
    },
    {
      id: "case_02_greenhouse",
      numberLabel: "CASE 02 / 03",
      title: "The Midnight Greenhouse",
      narratorName: "CLARA OSEI",
      narratorRole: "Visiting Cousin",
      documentType: "DIARY ENTRY",
      segments: [
        { text: "At 11:30 PM, " },
        {
          text: "from the attic window in thick fog, I clearly saw Mr. Hale tearing up Aunt Mae\u2019s rare orchids.",
          claimId: "c2_orchids",
          claimCode: "A"
        },
        { text: " I raced downstairs to stop him, and " },
        {
          text: "he fled the greenhouse the instant he heard my footsteps on the wooden porch.",
          claimId: "c2_footsteps",
          claimCode: "B"
        },
        { text: " The next morning, " },
        {
          text: "Aunt Mae was furious when she found the greenhouse door standing open.",
          claimId: "c2_aunt",
          claimCode: "C"
        }
      ],
      claims: [
        {
          id: "c2_orchids",
          code: "A",
          shortLabel: "Claim A: Tearing up orchids",
          matchingEvidenceId: "e2_cloth",
          sealText: "PERSPECTIVE LIMIT",
          citationText: "Cited: Frost-cover cloth and intact pots prove Mr. Hale was shielding the orchids from a freeze, not destroying them.",
          wrongHint: "What physical evidence inside the greenhouse shows what Mr. Hale actually did to the plants?"
        },
        {
          id: "c2_footsteps",
          code: "B",
          shortLabel: "Claim B: Heard footsteps",
          matchingEvidenceId: "e2_distance",
          sealText: "CONTRADICTION VERIFIED",
          citationText: "Cited: At 90 yards away without his hearing aid, Mr. Hale could not possibly have heard footsteps on the porch.",
          wrongHint: "Check whether Mr. Hale could physically hear Clara from the porch."
        },
        {
          id: "c2_aunt",
          code: "C",
          shortLabel: "Claim C: Aunt Mae furious",
          matchingEvidenceId: "e2_mae",
          sealText: "MISREAD REACTION",
          citationText: "Cited: Aunt Mae\u2019s warm smile and gratitude directly contradict Clara\u2019s assumption that she was furious.",
          wrongHint: "Check Aunt Mae\u2019s actual words and expression in the margin note."
        }
      ],
      evidence: [
        {
          id: "e2_mae",
          source: "MARGIN REACTION // AUNT MAE",
          category: "WITNESS REACTION",
          text: 'Aunt Mae smiled warmly at the open latch: "Bless Arthur for rushing over before the frost hit."',
          tiltDeg: 1,
          pinVariant: "brass"
        },
        {
          id: "e2_almanac",
          source: "WEATHER ALMANAC CLIPPING",
          category: "BACKGROUND NOTE",
          text: "Overnight temperature dropped to 29\xB0F with dense valley fog rolling in after 11:00 PM.",
          isRedHerring: true,
          redHerringHint: "Careful! The weather clipping confirms the fog and freeze\u2014it does not contradict Clara\u2019s claims.",
          tiltDeg: -0.9,
          pinVariant: "brass"
        },
        {
          id: "e2_distance",
          source: "ESTATE MAP & KITCHEN NOTE",
          category: "MARGIN RECORD",
          text: "The greenhouse sits 90 yards from the porch; Mr. Hale\u2019s hearing aid was left charging on his kitchen counter.",
          tiltDeg: 0.7,
          pinVariant: "red"
        },
        {
          id: "e2_cloth",
          source: "PHYSICAL CLUE // GREENHOUSE BENCH",
          category: "PHYSICAL CLUE",
          text: "Neatly draped thermal frost-cloths cover every rare orchid; zero torn petals or broken stems exist.",
          tiltDeg: -1.2,
          pinVariant: "red"
        }
      ],
      biasType: "Limited Perspective & Confirmation Bias",
      biasSummary: "Clara is not deliberately lying, yet her narration is still unreliable. Viewing a foggy yard from a distant attic window, she misinterprets a neighbor\u2019s rescue as sabotage and projects her suspicion onto Aunt Mae."
    },
    {
      id: "case_03_audition",
      numberLabel: "CASE 03 / 03",
      title: "The Audition Ledger",
      narratorName: "JULIAN REYES",
      narratorRole: "Lead Violinist",
      documentType: "REHEARSAL JOURNAL",
      segments: [
        { text: "During chair auditions, " },
        {
          text: "my solo sailed effortlessly without a single missed beat or tempo slip.",
          claimId: "c3_tempo",
          claimCode: "A"
        },
        { text: " Yet the decision was rigged: " },
        {
          text: "Conductor Lin only praised Elena because they share the same conservatory.",
          claimId: "c3_school",
          claimCode: "B"
        },
        { text: " Unlike them, I stayed gracious\u2014" },
        {
          text: "I offered Elena my spare rosin out of pure sportsmanship before she went onstage.",
          claimId: "c3_rosin",
          claimCode: "C"
        }
      ],
      claims: [
        {
          id: "c3_tempo",
          code: "A",
          shortLabel: "Claim A: Flawless tempo",
          matchingEvidenceId: "e3_tape",
          sealText: "SELF-BIAS EXPOSED",
          citationText: "Cited: The metronome log and marked score document three rushed measures at Bar 18\u2014contradicting a flawless solo.",
          wrongHint: "Look for an objective recording or score measurement of Julian\u2019s tempo."
        },
        {
          id: "c3_school",
          code: "B",
          shortLabel: "Claim B: Shared conservatory",
          matchingEvidenceId: "e3_directory",
          sealText: "FALSE MOTIVE EXPOSED",
          citationText: "Cited: The Faculty Directory confirms Conductor Lin and Elena attended completely different schools.",
          wrongHint: "Verify whether Conductor Lin and Elena actually share a conservatory background."
        },
        {
          id: "c3_rosin",
          code: "C",
          shortLabel: "Claim C: Pure sportsmanship",
          matchingEvidenceId: "e3_sam",
          sealText: "CONTRADICTION VERIFIED",
          citationText: "Cited: Sam witnessed Julian hiding his good rosin and handing Elena a cracked block\u2014undermining his claim of sportsmanship.",
          wrongHint: "Check what a backstage witness actually saw Julian hand to Elena."
        }
      ],
      evidence: [
        {
          id: "e3_program",
          source: "SPRING SHOWCASE PROGRAM",
          category: "BACKGROUND NOTE",
          text: "Act I features two back-to-back solo violin pieces adjudicated by the orchestra faculty.",
          isRedHerring: true,
          redHerringHint: "That program only lists the concert schedule\u2014it doesn\u2019t contradict Julian\u2019s testimony.",
          tiltDeg: 0.8,
          pinVariant: "brass"
        },
        {
          id: "e3_directory",
          source: "FACULTY & STUDENT DIRECTORY",
          category: "MARGIN RECORD",
          text: "Conductor Lin graduated from Harbor Conservatory; Elena transferred from Northwind Arts last fall.",
          tiltDeg: -1,
          pinVariant: "red"
        },
        {
          id: "e3_sam",
          source: "BACKSTAGE WITNESS // SAM",
          category: "WITNESS REACTION",
          text: 'Sam whispered to the stagehand, "Julian pocketed his good rosin and gave her the cracked block right before curtain."',
          tiltDeg: 1.1,
          pinVariant: "red"
        },
        {
          id: "e3_tape",
          source: "PHYSICAL CLUE // METRONOME LOG",
          category: "PHYSICAL CLUE",
          text: 'Rehearsal tape flags three rushed measures in Bar 18; the conductor\u2019s pencil circles "4 BPM too fast."',
          tiltDeg: -0.8,
          pinVariant: "brass"
        }
      ],
      biasType: "Emotional Bias & Defensive Rationalization",
      biasSummary: "Threatened by a skilled rival, Julian inflates his own performance, invents favoritism to explain losing first chair, and disguises sabotage as noble sportsmanship."
    }
  ];

  // src/ui/DeskController.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    casesCleared: 0
  };
  var DeskController = class {
    audio;
    scene;
    screen = "title";
    caseIndex = 0;
    score = 0;
    attempts = 0;
    correctCount = 0;
    matchedClaims = /* @__PURE__ */ new Map();
    // claimId -> evidenceId
    selectedClaimId = null;
    selectedEvidenceId = null;
    reliability = 100;
    saveData = { ...DEFAULT_SAVE };
    dragState = {
      active: false,
      sourceType: null,
      sourceId: null,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      errorFlash: 0
    };
    // Cached DOM references
    deskUi = document.getElementById("desk-ui");
    titleOverlay = document.getElementById("title-overlay");
    titleBest = document.getElementById("title-best");
    verdictOverlay = document.getElementById("verdict-overlay");
    verdictKicker = document.getElementById("verdict-kicker");
    verdictTitle = document.getElementById("verdict-title");
    verdictBias = document.getElementById("verdict-bias");
    verdictSummary = document.getElementById("verdict-summary");
    statReliability = document.getElementById("stat-reliability");
    statAccuracy = document.getElementById("stat-accuracy");
    statScore = document.getElementById("stat-score");
    btnStart = document.getElementById("btn-start");
    btnNextCase = document.getElementById("btn-next-case");
    btnMute = document.getElementById("btn-mute");
    btnReset = document.getElementById("btn-reset");
    hudCaseNum = document.getElementById("hud-case-num");
    hudCaseTitle = document.getElementById("hud-case-title");
    hudProgress = document.getElementById("hud-progress");
    hudScore = document.getElementById("hud-score");
    polyBox = document.getElementById("polygraph-box");
    polyLed = document.getElementById("poly-led");
    polyValue = document.getElementById("poly-value");
    polyStatus = document.getElementById("poly-status");
    narratorName = document.getElementById("narrator-name");
    docTag = document.getElementById("doc-tag");
    testimonyBody = document.getElementById("testimony-body");
    evidenceList = document.getElementById("evidence-list");
    citationStrip = document.getElementById("citation-strip");
    citationBadge = document.getElementById("citation-badge");
    citationText = document.getElementById("citation-text");
    controlHint = document.getElementById("control-hint");
    claimElements = /* @__PURE__ */ new Map();
    evidenceElements = /* @__PURE__ */ new Map();
    verdictTimer = null;
    joltTimer = null;
    unsubscribeAutoSave;
    constructor(audio, scene) {
      this.audio = audio;
      this.scene = scene;
      this.bindStaticControls();
      this.updateDeviceCopy();
      this.loadCase(0, false);
      this.hydrateSave();
    }
    async hydrateSave() {
      try {
        const raw = await loadState("unreliable_narrator_save", DEFAULT_SAVE);
        this.saveData = {
          schemaVersion: 1,
          bestScore: Number.isFinite(raw?.bestScore) ? raw.bestScore : 0,
          casesCleared: Number.isFinite(raw?.casesCleared) ? raw.casesCleared : 0
        };
        this.refreshBestRecordText();
      } catch {
        this.saveData = { ...DEFAULT_SAVE };
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          schemaVersion: 1,
          bestScore: Math.max(this.saveData.bestScore, this.score),
          casesCleared: this.saveData.casesCleared
        }),
        { intervalMs: 12e3, key: "unreliable_narrator_save" }
      );
    }
    refreshBestRecordText() {
      if (this.saveData.bestScore > 0) {
        this.titleBest.textContent = `BEST RECORD: ${this.saveData.bestScore} PTS // CASES SOLVED: ${this.saveData.casesCleared}`;
      } else {
        this.titleBest.textContent = "";
      }
    }
    updateDeviceCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches;
      this.controlHint.textContent = isCoarse ? "TAP OR DRAG TO LINK" : "CLICK OR DRAG TO LINK";
    }
    bindStaticControls() {
      this.btnStart.addEventListener("click", () => this.startInvestigation());
      this.btnNextCase.addEventListener("click", () => this.advanceAfterVerdict());
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "MUTED" : "SOUND ON";
      });
      this.btnReset.addEventListener("click", () => {
        this.audio.playRustle();
        this.loadCase(this.caseIndex, true);
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.dragState.active) return;
        this.dragState.x2 = e.clientX;
        this.dragState.y2 = e.clientY;
        this.highlightDropTarget(e.clientX, e.clientY);
      });
      window.addEventListener("pointerup", (e) => {
        if (!this.dragState.active) return;
        const dist = Math.hypot(e.clientX - this.dragState.x1, e.clientY - this.dragState.y1);
        const srcType = this.dragState.sourceType;
        const srcId = this.dragState.sourceId;
        this.dragState.active = false;
        this.clearDropHighlights();
        if (dist > 28 && srcType && srcId) {
          const target = this.findDropTarget(e.clientX, e.clientY, srcType);
          if (target) {
            if (srcType === "claim") {
              this.attemptPair(srcId, target);
            } else {
              this.attemptPair(target, srcId);
            }
          }
        }
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "MUTED" : "SOUND ON";
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startInvestigation();
          return;
        }
        if ((this.screen === "verdict" || this.screen === "gameover") && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.advanceAfterVerdict();
          return;
        }
        if (this.screen !== "playing") return;
        const c = this.currentCase();
        if (e.key === "1" || e.key === "2" || e.key === "3") {
          const idx = Number(e.key) - 1;
          const claim = c.claims[idx];
          if (claim) this.handleClaimClick(claim.id);
        } else if (["q", "w", "e", "r", "Q", "W", "E", "R"].includes(e.key)) {
          const idx = "qwer".indexOf(e.key.toLowerCase());
          const ev = c.evidence[idx];
          if (ev) this.handleEvidenceClick(ev.id);
        } else if (e.key === "Escape") {
          this.selectedClaimId = null;
          this.selectedEvidenceId = null;
          this.refreshSelectionStyles();
        }
      });
    }
    startInvestigation() {
      this.audio.unlockAndStartBgm();
      this.audio.playRustle();
      this.score = 0;
      this.attempts = 0;
      this.correctCount = 0;
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.verdictOverlay.classList.add("hidden");
      this.deskUi.classList.remove("hidden");
      this.loadCase(0, false);
      this.updateHud();
    }
    startCaseByIndex(index) {
      const safeIdx = Math.max(0, Math.min(CASES.length - 1, index));
      this.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.verdictOverlay.classList.add("hidden");
      this.deskUi.classList.remove("hidden");
      this.loadCase(safeIdx, false);
    }
    currentCase() {
      return CASES[this.caseIndex];
    }
    loadCase(index, keepScore) {
      if (this.verdictTimer !== null) {
        window.clearTimeout(this.verdictTimer);
        this.verdictTimer = null;
      }
      this.caseIndex = index;
      if (!keepScore && index === 0) {
        this.score = 0;
      }
      this.matchedClaims.clear();
      this.selectedClaimId = null;
      this.selectedEvidenceId = null;
      this.reliability = 100;
      this.claimElements.clear();
      this.evidenceElements.clear();
      const c = this.currentCase();
      this.hudCaseNum.textContent = c.numberLabel;
      this.hudCaseTitle.textContent = c.title;
      this.narratorName.textContent = `${c.narratorName} \u2014 ${c.narratorRole}`;
      this.docTag.textContent = c.documentType;
      this.testimonyBody.innerHTML = "";
      for (const seg of c.segments) {
        if (!seg.claimId) {
          this.testimonyBody.appendChild(document.createTextNode(seg.text));
        } else {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "claim-btn";
          btn.dataset.claimId = seg.claimId;
          btn.innerHTML = `<span class="claim-tag">${seg.claimCode ?? "\u2022"}</span>${seg.text}`;
          btn.addEventListener("click", () => this.handleClaimClick(seg.claimId));
          btn.addEventListener("pointerdown", (e) => {
            if (this.screen !== "playing" || this.matchedClaims.has(seg.claimId)) return;
            const rect = btn.getBoundingClientRect();
            this.dragState = {
              active: true,
              sourceType: "claim",
              sourceId: seg.claimId,
              x1: rect.right - 10,
              y1: rect.top + rect.height / 2,
              x2: e.clientX,
              y2: e.clientY,
              errorFlash: 0
            };
          });
          this.testimonyBody.appendChild(btn);
          this.claimElements.set(seg.claimId, btn);
        }
      }
      this.evidenceList.innerHTML = "";
      for (const ev of c.evidence) {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "evidence-card";
        card.dataset.evidenceId = ev.id;
        card.style.transform = `rotate(${ev.tiltDeg}deg)`;
        const pinSrc = ev.pinVariant === "red" ? "assets/sprites/pin_red.png" : "assets/sprites/pin_brass.png";
        card.innerHTML = `
        <img class="card-pin" src="${pinSrc}" alt="" />
        <div class="card-top">
          <span class="card-source">${ev.source}</span>
          <span class="card-type">${ev.category}</span>
        </div>
        <div class="card-text">${ev.text}</div>
        <div class="seal-badge">
          <span class="seal-label">VERIFIED</span>
          <img src="assets/sprites/seal_stamp.png" alt="" />
        </div>
      `;
        card.addEventListener("click", () => this.handleEvidenceClick(ev.id));
        card.addEventListener("pointerdown", (e) => {
          if (this.screen !== "playing" || this.isEvidenceMatched(ev.id)) return;
          const rect = card.getBoundingClientRect();
          this.dragState = {
            active: true,
            sourceType: "evidence",
            sourceId: ev.id,
            x1: rect.left + 22,
            y1: rect.top + 8,
            x2: e.clientX,
            y2: e.clientY,
            errorFlash: 0
          };
        });
        this.evidenceList.appendChild(card);
        this.evidenceElements.set(ev.id, card);
      }
      this.setCitation(
        "default",
        "INVESTIGATE",
        "Select a glowing claim, then click or drag to the margin clue that contradicts it."
      );
      this.updateHud();
    }
    isEvidenceMatched(evId) {
      for (const matchedEv of this.matchedClaims.values()) {
        if (matchedEv === evId) return true;
      }
      return false;
    }
    handleClaimClick(claimId) {
      if (this.screen !== "playing" || this.matchedClaims.has(claimId)) return;
      this.audio.unlockAndStartBgm();
      this.audio.playPin();
      if (this.selectedClaimId === claimId) {
        this.selectedClaimId = null;
        this.refreshSelectionStyles();
        return;
      }
      this.selectedClaimId = claimId;
      if (this.selectedEvidenceId) {
        this.attemptPair(claimId, this.selectedEvidenceId);
      } else {
        const claim = this.currentCase().claims.find((cl) => cl.id === claimId);
        if (claim) {
          this.setCitation(
            "default",
            `CLAIM ${claim.code}`,
            "Now pick the margin clue or witness reaction that directly contradicts this statement."
          );
        }
        this.refreshSelectionStyles();
      }
    }
    handleEvidenceClick(evidenceId) {
      if (this.screen !== "playing" || this.isEvidenceMatched(evidenceId)) return;
      this.audio.unlockAndStartBgm();
      this.audio.playPin();
      if (this.selectedClaimId) {
        this.attemptPair(this.selectedClaimId, evidenceId);
        return;
      }
      this.selectedEvidenceId = this.selectedEvidenceId === evidenceId ? null : evidenceId;
      if (this.selectedEvidenceId) {
        this.setCitation(
          "default",
          "CLUE PINNED",
          "Now click the highlighted claim in the testimony that this clue contradicts."
        );
      }
      this.refreshSelectionStyles();
    }
    attemptPair(claimId, evidenceId) {
      if (this.matchedClaims.has(claimId) || this.isEvidenceMatched(evidenceId)) return;
      const c = this.currentCase();
      const claim = c.claims.find((cl) => cl.id === claimId);
      const ev = c.evidence.find((e) => e.id === evidenceId);
      if (!claim || !ev) return;
      this.attempts += 1;
      if (claim.matchingEvidenceId === ev.id) {
        this.correctCount += 1;
        this.matchedClaims.set(claim.id, ev.id);
        this.selectedClaimId = null;
        this.selectedEvidenceId = null;
        const total = c.claims.length;
        const found = this.matchedClaims.size;
        this.reliability = Math.max(0, Math.round((total - found) / total * 100));
        this.score += 150;
        const claimEl = this.claimElements.get(claim.id);
        const evEl = this.evidenceElements.get(ev.id);
        claimEl?.classList.remove("selected");
        claimEl?.classList.add("verified");
        if (evEl) {
          evEl.classList.remove("selected");
          evEl.classList.add("verified");
          const label = evEl.querySelector(".seal-label");
          if (label) label.textContent = claim.sealText;
        }
        this.audio.playAlarm();
        window.setTimeout(() => this.audio.playStamp(), 140);
        if (navigator.vibrate) navigator.vibrate([25, 30, 40]);
        const impactRect = evEl?.getBoundingClientRect();
        const ix = impactRect ? impactRect.left + impactRect.width * 0.72 : window.innerWidth * 0.7;
        const iy = impactRect ? impactRect.top + impactRect.height * 0.5 : window.innerHeight * 0.5;
        this.scene.triggerContradictionJolt(ix, iy);
        this.triggerWorkspaceJolt();
        this.setCitation("verified", claim.sealText, claim.citationText);
        this.updateHud();
        if (found >= total) {
          this.saveProgress();
          this.verdictTimer = window.setTimeout(() => this.showCaseVerdict(), 1150);
        }
      } else {
        this.audio.playWrong();
        this.scene.triggerWrongPulse();
        this.selectedClaimId = null;
        this.selectedEvidenceId = null;
        this.refreshSelectionStyles();
        const evEl = this.evidenceElements.get(ev.id);
        if (evEl) {
          evEl.classList.remove("wrong-shake");
          void evEl.offsetWidth;
          evEl.classList.add("wrong-shake");
        }
        const hintMsg = ev.isRedHerring && ev.redHerringHint ? ev.redHerringHint : claim.wrongHint;
        this.setCitation("hint", "CHECK CLUE", hintMsg);
      }
    }
    triggerWorkspaceJolt() {
      this.deskUi.classList.remove("workspace-jolt");
      this.polyBox.classList.remove("alarm-flash");
      void this.deskUi.offsetWidth;
      this.deskUi.classList.add("workspace-jolt");
      this.polyBox.classList.add("alarm-flash");
      if (this.joltTimer !== null) window.clearTimeout(this.joltTimer);
      this.joltTimer = window.setTimeout(() => {
        this.deskUi.classList.remove("workspace-jolt");
        this.polyBox.classList.remove("alarm-flash");
      }, 520);
    }
    showCaseVerdict() {
      const c = this.currentCase();
      const isFinal = this.caseIndex >= CASES.length - 1;
      this.screen = isFinal ? "gameover" : "verdict";
      this.audio.playComplete();
      const accuracy = this.attempts > 0 ? Math.round(this.correctCount / this.attempts * 100) : 100;
      this.verdictKicker.textContent = isFinal ? "ALL CASES CLOSED // FINAL DOSSIER" : `${c.numberLabel} VERIFIED // POLYGRAPH LOCKED`;
      this.verdictTitle.textContent = isFinal ? "INVESTIGATION COMPLETE" : `${c.narratorName}: UNRELIABLE`;
      this.verdictBias.textContent = c.biasType;
      this.verdictSummary.textContent = c.biasSummary;
      this.statReliability.textContent = `RELIABILITY: ${this.reliability}%`;
      this.statAccuracy.textContent = `ACCURACY: ${accuracy}%`;
      this.statScore.textContent = `TOTAL SCORE: ${this.score}`;
      this.btnNextCase.textContent = isFinal ? "PLAY AGAIN" : "NEXT CASE";
      this.verdictOverlay.classList.remove("hidden");
    }
    advanceAfterVerdict() {
      this.audio.playRustle();
      this.verdictOverlay.classList.add("hidden");
      if (this.caseIndex < CASES.length - 1) {
        this.screen = "playing";
        this.loadCase(this.caseIndex + 1, true);
      } else {
        this.score = 0;
        this.attempts = 0;
        this.correctCount = 0;
        this.screen = "playing";
        this.loadCase(0, false);
      }
    }
    async saveProgress() {
      const updatedBest = Math.max(this.saveData.bestScore, this.score);
      const updatedCleared = Math.max(this.saveData.casesCleared, this.caseIndex + 1);
      this.saveData = {
        schemaVersion: 1,
        bestScore: updatedBest,
        casesCleared: updatedCleared
      };
      this.refreshBestRecordText();
      try {
        await saveState("unreliable_narrator_save", this.saveData);
      } catch {
      }
    }
    setCitation(mode, badge, text) {
      this.citationStrip.classList.remove("hint", "verified");
      if (mode !== "default") this.citationStrip.classList.add(mode);
      this.citationBadge.textContent = badge;
      this.citationText.textContent = text;
    }
    refreshSelectionStyles() {
      for (const [id, el] of this.claimElements) {
        el.classList.toggle("selected", id === this.selectedClaimId);
      }
      for (const [id, el] of this.evidenceElements) {
        el.classList.toggle("selected", id === this.selectedEvidenceId);
      }
    }
    updateHud() {
      const c = this.currentCase();
      const found = this.matchedClaims.size;
      const total = c.claims.length;
      this.hudProgress.textContent = `${found} / ${total} FLAGGED`;
      this.hudScore.textContent = `SCORE ${this.score}`;
      this.polyValue.textContent = `${this.reliability}%`;
      this.polyLed.classList.remove("warn", "danger");
      this.polyValue.classList.remove("warn", "danger");
      if (this.reliability <= 35) {
        this.polyLed.classList.add("danger");
        this.polyValue.classList.add("danger");
        this.polyStatus.textContent = this.reliability === 0 ? "UNRELIABLE" : "HIGH BIAS";
      } else if (this.reliability <= 70) {
        this.polyLed.classList.add("warn");
        this.polyValue.classList.add("warn");
        this.polyStatus.textContent = "SUSPECT";
      } else {
        this.polyStatus.textContent = "RELIABLE?";
      }
    }
    findDropTarget(x, y, srcType) {
      const map = srcType === "claim" ? this.evidenceElements : this.claimElements;
      for (const [id, el] of map) {
        const r = el.getBoundingClientRect();
        if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
          return id;
        }
      }
      return null;
    }
    highlightDropTarget(x, y) {
      this.clearDropHighlights();
      if (!this.dragState.sourceType) return;
      const targetId = this.findDropTarget(x, y, this.dragState.sourceType);
      if (!targetId) return;
      const map = this.dragState.sourceType === "claim" ? this.evidenceElements : this.claimElements;
      map.get(targetId)?.classList.add("drop-target");
    }
    clearDropHighlights() {
      for (const el of this.evidenceElements.values()) el.classList.remove("drop-target");
      for (const el of this.claimElements.values()) el.classList.remove("drop-target");
    }
    // Geometry bridge for DeskScene red strings
    getLinkedPinCoords() {
      if (this.screen === "title") return [];
      const list = [];
      for (const [claimId, evId] of this.matchedClaims) {
        const cEl = this.claimElements.get(claimId);
        const eEl = this.evidenceElements.get(evId);
        if (!cEl || !eEl) continue;
        const cr = cEl.getBoundingClientRect();
        const er = eEl.getBoundingClientRect();
        list.push({
          x1: cr.right - 8,
          y1: cr.top + cr.height * 0.5,
          x2: er.left + 22,
          y2: er.top + 8,
          verified: true
        });
      }
      return list;
    }
    getDragStringState() {
      return {
        active: this.dragState.active,
        x1: this.dragState.x1,
        y1: this.dragState.y1,
        x2: this.dragState.x2,
        y2: this.dragState.y2,
        errorFlash: this.dragState.errorFlash
      };
    }
    getReliability() {
      return this.reliability;
    }
    handleGamepadAction(action) {
      if (this.screen === "title" && action === "confirm") {
        this.startInvestigation();
        return;
      }
      if ((this.screen === "verdict" || this.screen === "gameover") && action === "confirm") {
        this.advanceAfterVerdict();
        return;
      }
      if (this.screen !== "playing") return;
      const c = this.currentCase();
      const openClaims = c.claims.filter((cl) => !this.matchedClaims.has(cl.id));
      const openEv = c.evidence.filter((ev) => !this.isEvidenceMatched(ev.id));
      if (action === "claimNext" && openClaims.length > 0) {
        const idx = openClaims.findIndex((cl) => cl.id === this.selectedClaimId);
        this.selectedClaimId = openClaims[(idx + 1) % openClaims.length].id;
        this.audio.playPin();
        this.refreshSelectionStyles();
      } else if (action === "evNext" && openEv.length > 0) {
        const idx = openEv.findIndex((ev) => ev.id === this.selectedEvidenceId);
        this.selectedEvidenceId = openEv[(idx + 1) % openEv.length].id;
        this.audio.playPin();
        this.refreshSelectionStyles();
      } else if (action === "confirm" && this.selectedClaimId && this.selectedEvidenceId) {
        this.attemptPair(this.selectedClaimId, this.selectedEvidenceId);
      } else if (action === "cancel") {
        this.selectedClaimId = null;
        this.selectedEvidenceId = null;
        this.refreshSelectionStyles();
      }
    }
    getStateSnapshot() {
      const c = this.currentCase();
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        caseIndex: this.caseIndex,
        totalCases: CASES.length,
        reliability: this.reliability,
        matchedCount: this.matchedClaims.size,
        totalContradictions: c.claims.length,
        attempts: this.attempts,
        correctCount: this.correctCount,
        selectedClaimId: this.selectedClaimId,
        selectedEvidenceId: this.selectedEvidenceId,
        player: { x: 0, y: 0 }
      };
    }
    dispose() {
      this.unsubscribeAutoSave?.();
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
    const audio = new NoirAudio();
    void audio.preload();
    const deskScene = new DeskScene();
    const controller = new DeskController(audio, deskScene);
    deskScene.setCallbacks({
      onSceneReady: () => {
      },
      getLinks: () => controller.getLinkedPinCoords(),
      getDragString: () => controller.getDragStringState(),
      getReliabilityTarget: () => controller.getReliability(),
      onGamepadAction: (action) => controller.handleGamepadAction(action)
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0e0b0a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [deskScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          deskScene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          deskScene.setPaused(false);
        });
      }
    });
    window.game = {
      get state() {
        return controller.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          deskScene.stepSimulation(dt);
        }
      },
      pause() {
        deskScene.setPaused(true);
      },
      resume() {
        deskScene.setPaused(false);
      },
      startCase(index) {
        controller.startCaseByIndex(index);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUJ1azBUeC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9EZXNrU2NlbmUudHMiLCAiLi4vc3JjL2Nhc2VzLnRzIiwgIi4uL3NyYy91aS9EZXNrQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBOb2lyQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERlc2tTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Rlc2tTY2VuZSc7XG5pbXBvcnQgeyBEZXNrQ29udHJvbGxlciB9IGZyb20gJy4vdWkvRGVza0NvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IE5vaXJBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBkZXNrU2NlbmUgPSBuZXcgRGVza1NjZW5lKCk7XG4gIGNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgRGVza0NvbnRyb2xsZXIoYXVkaW8sIGRlc2tTY2VuZSk7XG5cbiAgZGVza1NjZW5lLnNldENhbGxiYWNrcyh7XG4gICAgb25TY2VuZVJlYWR5OiAoKSA9PiB7XG4gICAgICAvLyBSZWFkeSB0byBpbnRlcmFjdFxuICAgIH0sXG4gICAgZ2V0TGlua3M6ICgpID0+IGNvbnRyb2xsZXIuZ2V0TGlua2VkUGluQ29vcmRzKCksXG4gICAgZ2V0RHJhZ1N0cmluZzogKCkgPT4gY29udHJvbGxlci5nZXREcmFnU3RyaW5nU3RhdGUoKSxcbiAgICBnZXRSZWxpYWJpbGl0eVRhcmdldDogKCkgPT4gY29udHJvbGxlci5nZXRSZWxpYWJpbGl0eSgpLFxuICAgIG9uR2FtZXBhZEFjdGlvbjogKGFjdGlvbikgPT4gY29udHJvbGxlci5oYW5kbGVHYW1lcGFkQWN0aW9uKGFjdGlvbiksXG4gIH0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwZTBiMGEnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtkZXNrU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBnYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZGVza1NjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIH0pO1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgICBkZXNrU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nIGFuZCBpbnNwZWN0aW9uXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBjb250cm9sbGVyLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGRlc2tTY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGRlc2tTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBkZXNrU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0Q2FzZShpbmRleDogbnVtYmVyKSB7XG4gICAgICBjb250cm9sbGVyLnN0YXJ0Q2FzZUJ5SW5kZXgoaW5kZXgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgTm9pckF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAndW5yZWxpYWJsZV9uYXJyYXRvcl9tdXRlJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9ub2lyX2JnbS5tcDMnLFxuICAgICAgcGluOiAnYXNzZXRzL2F1ZGlvL3NmeF9waW4ud2F2JyxcbiAgICAgIHJ1c3RsZTogJ2Fzc2V0cy9hdWRpby9zZnhfcnVzdGxlLndhdicsXG4gICAgICBhbGFybTogJ2Fzc2V0cy9hdWRpby9zZnhfYWxhcm0ud2F2JyxcbiAgICAgIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcC53YXYnLFxuICAgICAgd3Jvbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dyb25nLndhdicsXG4gICAgICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcGxldGUud2F2JyxcbiAgICB9KTtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQgJiYgdGhpcy5sb2FkZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjUwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlQaW4oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdwaW4nLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcGxheVJ1c3RsZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3J1c3RsZScsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMSB9KTtcbiAgfVxuXG4gIHBsYXlBbGFybSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2FsYXJtJywgeyB2b2x1bWU6IDAuNzggfSk7XG4gIH1cblxuICBwbGF5U3RhbXAoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdzdGFtcCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9XG5cbiAgcGxheVdyb25nKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnd3JvbmcnLCB7IHZvbHVtZTogMC42IH0pO1xuICB9XG5cbiAgcGxheUNvbXBsZXRlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY29tcGxldGUnLCB7IHZvbHVtZTogMC44IH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGlua2VkUGluQ29vcmRzIHtcbiAgeDE6IG51bWJlcjtcbiAgeTE6IG51bWJlcjtcbiAgeDI6IG51bWJlcjtcbiAgeTI6IG51bWJlcjtcbiAgdmVyaWZpZWQ6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRHJhZ1N0cmluZ1N0YXRlIHtcbiAgYWN0aXZlOiBib29sZWFuO1xuICB4MTogbnVtYmVyO1xuICB5MTogbnVtYmVyO1xuICB4MjogbnVtYmVyO1xuICB5MjogbnVtYmVyO1xuICBlcnJvckZsYXNoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBEdXN0TW90ZSB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYmFzZUFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQYXBlclNjcmFwUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYW5nbGU6IG51bWJlcjtcbiAgdkFuZ2xlOiBudW1iZXI7XG4gIHNjYWxlOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBmbHV0dGVyUGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFN0YW1wV2F2ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRGVza1NjZW5lQ2FsbGJhY2tzIHtcbiAgb25TY2VuZVJlYWR5OiAoKSA9PiB2b2lkO1xuICBnZXRMaW5rczogKCkgPT4gTGlua2VkUGluQ29vcmRzW107XG4gIGdldERyYWdTdHJpbmc6ICgpID0+IERyYWdTdHJpbmdTdGF0ZTtcbiAgZ2V0UmVsaWFiaWxpdHlUYXJnZXQ6ICgpID0+IG51bWJlcjtcbiAgb25HYW1lcGFkQWN0aW9uOiAoYWN0aW9uOiAnY2xhaW1OZXh0JyB8ICdldk5leHQnIHwgJ2NvbmZpcm0nIHwgJ2NhbmNlbCcpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBEZXNrU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrcz86IERlc2tTY2VuZUNhbGxiYWNrcztcbiAgcHJpdmF0ZSBkZXNrQmc/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGFtcEdsb3c/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYWxlcnRPdmVybGF5PzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBkdXN0TW90ZXM6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBjb3JuZXJQaW5zOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuXG4gIHByaXZhdGUgZnhDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZnhDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHBvbHlDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9seUN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2NyYXBJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHNjcmFwczogUGFwZXJTY3JhcFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGFtcFdhdmVzOiBTdGFtcFdhdmVbXSA9IFtdO1xuXG4gIHByaXZhdGUgcG9seVNhbXBsZXM6IG51bWJlcltdID0gW107XG4gIHByaXZhdGUgcG9seVBoYXNlID0gMDtcbiAgcHJpdmF0ZSBwb2x5U3Bpa2UgPSAwO1xuICBwcml2YXRlIGRpc3BsYXllZFJlbGlhYmlsaXR5ID0gMTAwO1xuICBwcml2YXRlIGFsZXJ0QWxwaGEgPSAwO1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIEdhbWVwYWQgZWRnZS1kZXRlY3Rpb24gc3RhdGVcbiAgcHJpdmF0ZSBncFByZXZCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgcHJpdmF0ZSBncEF4aXNDb29sZG93biA9IDA7XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRGVza1NjZW5lJyB9KTtcbiAgfVxuXG4gIHNldENhbGxiYWNrcyhjYWxsYmFja3M6IERlc2tTY2VuZUNhbGxiYWNrcyk6IHZvaWQge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ25vaXJfZGVzaycsICdhc3NldHMvYmFja2dyb3VuZHMvbm9pcl9kZXNrLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGluX2JyYXNzJywgJ2Fzc2V0cy9zcHJpdGVzL3Bpbl9icmFzcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Bpbl9yZWQnLCAnYXNzZXRzL3Nwcml0ZXMvcGluX3JlZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BhcGVyX3NjcmFwJywgJ2Fzc2V0cy9zcHJpdGVzL3BhcGVyX3NjcmFwLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2VhbF9zdGFtcCcsICdhc3NldHMvc3ByaXRlcy9zZWFsX3N0YW1wLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG4gICAgdGhpcy5jb3JuZXJQaW5zID0gW107XG4gICAgdGhpcy5zY3JhcHMgPSBbXTtcbiAgICB0aGlzLnN0YW1wV2F2ZXMgPSBbXTtcbiAgICB0aGlzLnBvbHlTYW1wbGVzID0gbmV3IEFycmF5KDkwKS5maWxsKDApO1xuICAgIHRoaXMucG9seVNwaWtlID0gMDtcbiAgICB0aGlzLmRpc3BsYXllZFJlbGlhYmlsaXR5ID0gMTAwO1xuICAgIHRoaXMuYWxlcnRBbHBoYSA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcblxuICAgIHRoaXMuZnhDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZngtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICAgIHRoaXMuZnhDdHggPSB0aGlzLmZ4Q2FudmFzID8gdGhpcy5meENhbnZhcy5nZXRDb250ZXh0KCcyZCcpIDogbnVsbDtcbiAgICB0aGlzLnBvbHlDYW52YXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9seWdyYXBoLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgICB0aGlzLnBvbHlDdHggPSB0aGlzLnBvbHlDYW52YXMgPyB0aGlzLnBvbHlDYW52YXMuZ2V0Q29udGV4dCgnMmQnKSA6IG51bGw7XG5cbiAgICBpZiAoIXRoaXMuc2NyYXBJbWcpIHtcbiAgICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgICAgaW1nLnNyYyA9ICdhc3NldHMvc3ByaXRlcy9wYXBlcl9zY3JhcC5wbmcnO1xuICAgICAgdGhpcy5zY3JhcEltZyA9IGltZztcbiAgICB9XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICB0aGlzLmRlc2tCZyA9IHRoaXMuYWRkLmltYWdlKHcgLyAyLCBoIC8gMiwgJ25vaXJfZGVzaycpLnNldERlcHRoKDApO1xuICAgIHRoaXMubGFtcEdsb3cgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuXG4gICAgLy8gU3VidGxlIGJyYXNzIGRlc2sgcGlucyBvbiB0aGUgYmxvdHRlciBjb3JuZXJzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHBpbiA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCBpICUgMiA9PT0gMCA/ICdwaW5fYnJhc3MnIDogJ3Bpbl9yZWQnKVxuICAgICAgICAuc2V0RGVwdGgoMilcbiAgICAgICAgLnNldEFscGhhKDAuNzUpXG4gICAgICAgIC5zZXRTY2FsZSgwLjExKTtcbiAgICAgIHRoaXMuY29ybmVyUGlucy5wdXNoKHBpbik7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgd2FybSBkdXN0IG1vdGVzIGluIHRoZSBub2lyIGRlc2sgbGFtcCBiZWFtXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCBteCA9IFBoYXNlci5NYXRoLkJldHdlZW4oMCwgTWF0aC5tYXgoMTAwLCB3KSk7XG4gICAgICBjb25zdCBteSA9IFBoYXNlci5NYXRoLkJldHdlZW4oMCwgTWF0aC5tYXgoMTAwLCBoKSk7XG4gICAgICBjb25zdCByYWRpdXMgPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS4xLCAyLjUpO1xuICAgICAgY29uc3QgYmFzZUFscGhhID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTIsIDAuMzYpO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuY2lyY2xlKG14LCBteSwgcmFkaXVzLCAweGY3Y2Y4NiwgYmFzZUFscGhhKS5zZXREZXB0aCgzKTtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTgsIDgpLFxuICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC02LCA1KSxcbiAgICAgICAgYmFzZUFscGhhLFxuICAgICAgICBwaGFzZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAsIE1hdGguUEkgKiAyKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuYWxlcnRPdmVybGF5ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUodyAvIDIsIGggLyAyLCB3LCBoLCAweGUwM2EzZSwgMClcbiAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHcsIGgpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcbiAgICAgIHRoaXMuY29ybmVyUGlucyA9IFtdO1xuICAgICAgdGhpcy5zY3JhcHMgPSBbXTtcbiAgICAgIHRoaXMuc3RhbXBXYXZlcyA9IFtdO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uU2NlbmVSZWFkeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgzMjAsIHdpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMjQwLCBoZWlnaHQpO1xuXG4gICAgaWYgKHRoaXMuZGVza0JnKSB7XG4gICAgICB0aGlzLmRlc2tCZy5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuZGVza0JnLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuZGVza0JnLmhlaWdodDtcbiAgICAgIGNvbnN0IGNvdmVyU2NhbGUgPSBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSkgKiAxLjA0O1xuICAgICAgdGhpcy5kZXNrQmcuc2V0U2NhbGUoY292ZXJTY2FsZSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubGFtcEdsb3cpIHtcbiAgICAgIHRoaXMubGFtcEdsb3cuY2xlYXIoKTtcbiAgICAgIHRoaXMubGFtcEdsb3cuZmlsbFN0eWxlKDB4ZjViODU2LCAwLjA4KTtcbiAgICAgIHRoaXMubGFtcEdsb3cuZmlsbEVsbGlwc2UodyAqIDAuNSwgaCAqIDAuMTQsIHcgKiAwLjcyLCBoICogMC41Mik7XG4gICAgICB0aGlzLmxhbXBHbG93LmZpbGxTdHlsZSgweGY1YTYyMywgMC4wNSk7XG4gICAgICB0aGlzLmxhbXBHbG93LmZpbGxFbGxpcHNlKHcgKiAwLjUsIGggKiAwLjQ1LCB3ICogMC44NSwgaCAqIDAuNzUpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmFsZXJ0T3ZlcmxheSkge1xuICAgICAgdGhpcy5hbGVydE92ZXJsYXkuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKTtcbiAgICAgIHRoaXMuYWxlcnRPdmVybGF5LnNldFNpemUodywgaCk7XG4gICAgfVxuXG4gICAgY29uc3QgcGFkWCA9IE1hdGgubWF4KDE4LCB3ICogMC4wMjUpO1xuICAgIGNvbnN0IHBhZFkgPSBNYXRoLm1heCgxOCwgaCAqIDAuMDQpO1xuICAgIGNvbnN0IGNvb3JkcyA9IFtcbiAgICAgIFtwYWRYLCBwYWRZXSxcbiAgICAgIFt3IC0gcGFkWCwgcGFkWV0sXG4gICAgICBbcGFkWCwgaCAtIHBhZFldLFxuICAgICAgW3cgLSBwYWRYLCBoIC0gcGFkWV0sXG4gICAgXTtcbiAgICB0aGlzLmNvcm5lclBpbnMuZm9yRWFjaCgocGluLCBpZHgpID0+IHtcbiAgICAgIHBpbi5zZXRQb3NpdGlvbihjb29yZHNbaWR4XVswXSwgY29vcmRzW2lkeF1bMV0pO1xuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMuZnhDYW52YXMpIHtcbiAgICAgIGNvbnN0IGRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgICAgdGhpcy5meENhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodyAqIGRwcik7XG4gICAgICB0aGlzLmZ4Q2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQoaCAqIGRwcik7XG4gICAgICBpZiAodGhpcy5meEN0eCkge1xuICAgICAgICB0aGlzLmZ4Q3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlckNvbnRyYWRpY3Rpb25Kb2x0KGltcGFjdFg6IG51bWJlciwgaW1wYWN0WTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wb2x5U3Bpa2UgPSAxLjA7XG4gICAgdGhpcy5hbGVydEFscGhhID0gMC4yNDtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzODAsIDAuMDExKTtcblxuICAgIC8vIEdsb3dpbmcgc3RhbXAgc2hvY2t3YXZlIHJpbmdcbiAgICB0aGlzLnN0YW1wV2F2ZXMucHVzaCh7XG4gICAgICB4OiBpbXBhY3RYLFxuICAgICAgeTogaW1wYWN0WSxcbiAgICAgIHJhZGl1czogMTgsXG4gICAgICBtYXhSYWRpdXM6IDE1MCxcbiAgICAgIGFscGhhOiAwLjk1LFxuICAgIH0pO1xuXG4gICAgLy8gU2NhdHRlciBsb29zZSBwYXBlciBzY3JhcHMgYWNyb3NzIHRoZSB3b3Jrc3BhY2VcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgY291bnQgPSAxNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMC4yNSwgMC4yNSk7XG4gICAgICBjb25zdCBzcGVlZCA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigyMjAsIDU2MCk7XG4gICAgICBjb25zdCBvcmlnaW5YID0gaSA8IDEwID8gaW1wYWN0WCA6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2Vlbih3ICogMC4xNSwgdyAqIDAuODUpO1xuICAgICAgY29uc3Qgb3JpZ2luWSA9IGkgPCAxMCA/IGltcGFjdFkgOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oaCAqIDAuMiwgaCAqIDAuNyk7XG4gICAgICB0aGlzLnNjcmFwcy5wdXNoKHtcbiAgICAgICAgeDogb3JpZ2luWCxcbiAgICAgICAgeTogb3JpZ2luWSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oNjAsIDE4MCksXG4gICAgICAgIGFuZ2xlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgICB2QW5nbGU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNy41LCA3LjUpLFxuICAgICAgICBzY2FsZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTYsIDAuMyksXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxLjE1LCAxLjg1KSxcbiAgICAgICAgZmx1dHRlclBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdHJpZ2dlcldyb25nUHVsc2UoKTogdm9pZCB7XG4gICAgdGhpcy5wb2x5U3Bpa2UgPSBNYXRoLm1heCh0aGlzLnBvbHlTcGlrZSwgMC4zNSk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTUwLCAwLjAwMzUpO1xuICB9XG5cbiAgc2V0UGF1c2VkKHA6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHA7XG4gIH1cblxuICBvdmVycmlkZSB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgfVxuXG4gIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgKz0gZHQ7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gMS4gRHVzdCBtb3RlcyBkcmlmdFxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3RNb3Rlcykge1xuICAgICAgbS5zcHJpdGUueCArPSBtLnZ4ICogZHQ7XG4gICAgICBtLnNwcml0ZS55ICs9IG0udnkgKiBkdDtcbiAgICAgIGlmIChtLnNwcml0ZS54IDwgLTEwKSBtLnNwcml0ZS54ID0gdyArIDEwO1xuICAgICAgaWYgKG0uc3ByaXRlLnggPiB3ICsgMTApIG0uc3ByaXRlLnggPSAtMTA7XG4gICAgICBpZiAobS5zcHJpdGUueSA8IC0xMCkgbS5zcHJpdGUueSA9IGggKyAxMDtcbiAgICAgIGlmIChtLnNwcml0ZS55ID4gaCArIDEwKSBtLnNwcml0ZS55ID0gLTEwO1xuICAgICAgY29uc3QgZmxpY2tlciA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMS44ICsgbS5waGFzZSk7XG4gICAgICBtLnNwcml0ZS5zZXRBbHBoYShtLmJhc2VBbHBoYSAqIGZsaWNrZXIpO1xuICAgIH1cblxuICAgIC8vIDIuIENyaW1zb24gd2FybmluZyBmbGFzaCBkZWNheVxuICAgIGlmICh0aGlzLmFsZXJ0QWxwaGEgPiAwKSB7XG4gICAgICB0aGlzLmFsZXJ0QWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmFsZXJ0QWxwaGEgLSBkdCAqIDAuNjUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5hbGVydE92ZXJsYXkpIHtcbiAgICAgIHRoaXMuYWxlcnRPdmVybGF5LnNldEZpbGxTdHlsZSgweGUwM2EzZSwgdGhpcy5hbGVydEFscGhhKTtcbiAgICB9XG5cbiAgICAvLyAzLiBQb2x5Z3JhcGggbmVlZGxlICYgc2Vpc21vZ3JhcGggdXBkYXRlXG4gICAgY29uc3QgdGFyZ2V0UmVsID0gdGhpcy5jYWxsYmFja3M/LmdldFJlbGlhYmlsaXR5VGFyZ2V0KCkgPz8gMTAwO1xuICAgIHRoaXMuZGlzcGxheWVkUmVsaWFiaWxpdHkgKz0gKHRhcmdldFJlbCAtIHRoaXMuZGlzcGxheWVkUmVsaWFiaWxpdHkpICogTWF0aC5taW4oMSwgZHQgKiA4KTtcbiAgICB0aGlzLnBvbHlTcGlrZSA9IE1hdGgubWF4KDAsIHRoaXMucG9seVNwaWtlIC0gZHQgKiAxLjE1KTtcbiAgICB0aGlzLnBvbHlQaGFzZSArPSBkdCAqICg4ICsgdGhpcy5wb2x5U3Bpa2UgKiAyOCk7XG5cbiAgICBjb25zdCBpbnN0YWJpbGl0eSA9ICgxMDAgLSB0aGlzLmRpc3BsYXllZFJlbGlhYmlsaXR5KSAvIDEwMDtcbiAgICBjb25zdCBiYXNlV2F2ZSA9XG4gICAgICBNYXRoLnNpbih0aGlzLnBvbHlQaGFzZSkgKiAoMC4xNCArIGluc3RhYmlsaXR5ICogMC4yNSkgK1xuICAgICAgTWF0aC5zaW4odGhpcy5wb2x5UGhhc2UgKiAyLjcpICogKDAuMDYgKyBpbnN0YWJpbGl0eSAqIDAuMTYpO1xuICAgIGNvbnN0IHNwaWtlV2F2ZSA9XG4gICAgICB0aGlzLnBvbHlTcGlrZSA+IDAuMDFcbiAgICAgICAgPyBNYXRoLnNpbih0aGlzLnBvbHlQaGFzZSAqIDQuNSkgKiB0aGlzLnBvbHlTcGlrZSAqIDAuOTJcbiAgICAgICAgOiAwO1xuICAgIGNvbnN0IHNhbXBsZSA9IE1hdGgubWF4KC0wLjk2LCBNYXRoLm1pbigwLjk2LCBiYXNlV2F2ZSArIHNwaWtlV2F2ZSkpO1xuICAgIHRoaXMucG9seVNhbXBsZXMucHVzaChzYW1wbGUpO1xuICAgIGlmICh0aGlzLnBvbHlTYW1wbGVzLmxlbmd0aCA+IDkwKSB7XG4gICAgICB0aGlzLnBvbHlTYW1wbGVzLnNoaWZ0KCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJQb2x5Z3JhcGgoKTtcblxuICAgIC8vIDQuIFVwZGF0ZSBwYXBlciBzY3JhcHMgJiBzdGFtcCBzaG9ja3dhdmVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2NyYXBzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zY3JhcHNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNjcmFwcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC52eCAqPSBNYXRoLnBvdygwLjI0LCBkdCk7XG4gICAgICBwLnZ5ICs9IDMyMCAqIGR0O1xuICAgICAgcC52eSAqPSBNYXRoLnBvdygwLjQ1LCBkdCk7XG4gICAgICBwLnggKz0gKHAudnggKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA4ICsgcC5mbHV0dGVyUGhhc2UpICogMzIpICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC5hbmdsZSArPSBwLnZBbmdsZSAqIGR0O1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnN0YW1wV2F2ZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHN3ID0gdGhpcy5zdGFtcFdhdmVzW2ldO1xuICAgICAgc3cucmFkaXVzICs9IChzdy5tYXhSYWRpdXMgLSBzdy5yYWRpdXMpICogTWF0aC5taW4oMSwgZHQgKiA3KTtcbiAgICAgIHN3LmFscGhhIC09IGR0ICogMS45O1xuICAgICAgaWYgKHN3LmFscGhhIDw9IDAuMDIpIHtcbiAgICAgICAgdGhpcy5zdGFtcFdhdmVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckZ4T3ZlcmxheSh3LCBoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyUG9seWdyYXBoKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMucG9seUN0eDtcbiAgICBjb25zdCBjYW52YXMgPSB0aGlzLnBvbHlDYW52YXM7XG4gICAgaWYgKCFjdHggfHwgIWNhbnZhcykgcmV0dXJuO1xuICAgIGNvbnN0IGN3ID0gY2FudmFzLndpZHRoO1xuICAgIGNvbnN0IGNoID0gY2FudmFzLmhlaWdodDtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgY3csIGNoKTtcblxuICAgIC8vIFN1YnRsZSBvc2NpbGxvc2NvcGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDEzMCwgMTc1LCAxNTAsIDAuMTQpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwID0gMTY7XG4gICAgZm9yIChsZXQgeCA9IDA7IHggPCBjdzsgeCArPSBzdGVwKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHgsIDApO1xuICAgICAgY3R4LmxpbmVUbyh4LCBjaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKDAsIGNoIC8gMik7XG4gICAgY3R4LmxpbmVUbyhjdywgY2ggLyAyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBXYXZlZm9ybSBjb2xvciBzaGlmdHMgZ3JlZW4gLT4gYW1iZXIgLT4gY3JpbXNvblxuICAgIGxldCBzdHJva2UgPSAnIzYyZGY4ZCc7XG4gICAgaWYgKHRoaXMucG9seVNwaWtlID4gMC4yNSB8fCB0aGlzLmRpc3BsYXllZFJlbGlhYmlsaXR5IDw9IDM1KSB7XG4gICAgICBzdHJva2UgPSAnI2ZmNGM1Mic7XG4gICAgfSBlbHNlIGlmICh0aGlzLmRpc3BsYXllZFJlbGlhYmlsaXR5IDw9IDcwKSB7XG4gICAgICBzdHJva2UgPSAnI2Y1YTYyMyc7XG4gICAgfVxuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBzdHJva2U7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gc3Ryb2tlO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gdGhpcy5wb2x5U3Bpa2UgPiAwLjE1ID8gMTAgOiA1O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBsZW4gPSB0aGlzLnBvbHlTYW1wbGVzLmxlbmd0aDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gKGkgLyBNYXRoLm1heCgxLCBsZW4gLSAxKSkgKiAoY3cgLSAxNCk7XG4gICAgICBjb25zdCB5ID0gY2ggLyAyICsgdGhpcy5wb2x5U2FtcGxlc1tpXSAqIChjaCAqIDAuNDIpO1xuICAgICAgaWYgKGkgPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEdsb3dpbmcgc3R5bHVzIHRpcFxuICAgIGNvbnN0IGxhc3RTYW1wbGUgPSB0aGlzLnBvbHlTYW1wbGVzW2xlbiAtIDFdID8/IDA7XG4gICAgY29uc3QgdGlwWCA9IGN3IC0gMTQ7XG4gICAgY29uc3QgdGlwWSA9IGNoIC8gMiArIGxhc3RTYW1wbGUgKiAoY2ggKiAwLjQyKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmZmYzZDYnO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHRpcFgsIHRpcFksIDMuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnhPdmVybGF5KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5meEN0eDtcbiAgICBpZiAoIWN0eCkgcmV0dXJuO1xuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyAxLiBEcmF3IGxvY2tlZCAmIGFjdGl2ZSByZWQgZXZpZGVuY2Ugc3RyaW5nc1xuICAgIGNvbnN0IGxpbmtzID0gdGhpcy5jYWxsYmFja3M/LmdldExpbmtzKCkgPz8gW107XG4gICAgZm9yIChjb25zdCBsaW5rIG9mIGxpbmtzKSB7XG4gICAgICB0aGlzLmRyYXdSZWRTdHJpbmcoY3R4LCBsaW5rLngxLCBsaW5rLnkxLCBsaW5rLngyLCBsaW5rLnkyLCAnI2UwM2EzZScsIDMuMCwgZmFsc2UpO1xuICAgIH1cblxuICAgIGNvbnN0IGRyYWcgPSB0aGlzLmNhbGxiYWNrcz8uZ2V0RHJhZ1N0cmluZygpO1xuICAgIGlmIChkcmFnICYmIGRyYWcuYWN0aXZlKSB7XG4gICAgICBjb25zdCBjb2xvciA9IGRyYWcuZXJyb3JGbGFzaCA+IDAgPyAnI2ZmNmI2YicgOiAnI2Y1YTYyMyc7XG4gICAgICB0aGlzLmRyYXdSZWRTdHJpbmcoY3R4LCBkcmFnLngxLCBkcmFnLnkxLCBkcmFnLngyLCBkcmFnLnkyLCBjb2xvciwgMi44LCB0cnVlKTtcbiAgICB9XG5cbiAgICAvLyAyLiBHbG93aW5nIHN0YW1wIHNob2Nrd2F2ZXNcbiAgICBmb3IgKGNvbnN0IHN3IG9mIHRoaXMuc3RhbXBXYXZlcykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDI1NSwgMTE4LCA5MiwgJHtzdy5hbHBoYX0pYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAnI2ZmNGM1Mic7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhzdy54LCBzdy55LCBzdy5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gMy4gU2NhdHRlcmluZyBsb29zZSBwYXBlciBzY3JhcHNcbiAgICBpZiAodGhpcy5zY3JhcEltZyAmJiB0aGlzLnNjcmFwSW1nLmNvbXBsZXRlICYmIHRoaXMuc2NyYXBJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgZm9yIChjb25zdCBwIG9mIHRoaXMuc2NyYXBzKSB7XG4gICAgICAgIGNvbnN0IHQgPSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgICAgIGNvbnN0IGFscGhhID0gdCA8IDAuNzIgPyAxIDogTWF0aC5tYXgoMCwgMSAtICh0IC0gMC43MikgLyAwLjI4KTtcbiAgICAgICAgY29uc3Qgc2l6ZSA9IDI1NiAqIHAuc2NhbGU7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgICBjdHgudHJhbnNsYXRlKHAueCwgcC55KTtcbiAgICAgICAgY3R4LnJvdGF0ZShwLmFuZ2xlKTtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwgMCwgMCwgMC40NSknO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDg7XG4gICAgICAgIGN0eC5zaGFkb3dPZmZzZXRZID0gNTtcbiAgICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLnNjcmFwSW1nLCAtc2l6ZSAvIDIsIC1zaXplIC8gMiwgc2l6ZSwgc2l6ZSk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UmVkU3RyaW5nKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgY29sb3I6IHN0cmluZyxcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGRhc2hlZDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBtaWRYID0gKHgxICsgeDIpIC8gMjtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh4MiAtIHgxLCB5MiAtIHkxKTtcbiAgICBjb25zdCBzYWcgPSBNYXRoLm1pbig0OCwgZGlzdCAqIDAuMTQpO1xuICAgIGNvbnN0IG1pZFkgPSAoeTEgKyB5MikgLyAyICsgc2FnO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBTb2Z0IGRyb3Agc2hhZG93IG9uIGRlc2tcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgwLCAwLCAwLCAwLjQ4KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHdpZHRoICsgMjtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgaWYgKGRhc2hlZCkgY3R4LnNldExpbmVEYXNoKFs4LCA2XSk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeDEsIHkxICsgNSk7XG4gICAgY3R4LnF1YWRyYXRpY0N1cnZlVG8obWlkWCwgbWlkWSArIDcsIHgyLCB5MiArIDUpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEdsb3dpbmcgY3JpbXNvbi9hbWJlciBjb3JkXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sb3I7XG4gICAgY3R4LmxpbmVXaWR0aCA9IHdpZHRoO1xuICAgIGN0eC5zaGFkb3dDb2xvciA9IGNvbG9yO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oeDEsIHkxKTtcbiAgICBjdHgucXVhZHJhdGljQ3VydmVUbyhtaWRYLCBtaWRZLCB4MiwgeTIpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFBpbiBhbmNob3Iga25vdHNcbiAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZmZTNhOCc7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoeDEsIHkxLCA0LjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICBjdHguYXJjKHgyLCB5MiwgNC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgPT09ICd1bmRlZmluZWQnIHx8ICFuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKCk7XG4gICAgY29uc3QgZ3AgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFncCkgcmV0dXJuO1xuXG4gICAgdGhpcy5ncEF4aXNDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ3BBeGlzQ29vbGRvd24gLSBkdCk7XG4gICAgY29uc3QgaXNQcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBCb29sZWFuKGdwLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IGlzUHJlc3NlZChpZHgpICYmICF0aGlzLmdwUHJldkJ1dHRvbnNbaWR4XTtcblxuICAgIGlmIChqdXN0UHJlc3NlZCgwKSkgdGhpcy5jYWxsYmFja3M/Lm9uR2FtZXBhZEFjdGlvbignY29uZmlybScpO1xuICAgIGlmIChqdXN0UHJlc3NlZCgxKSkgdGhpcy5jYWxsYmFja3M/Lm9uR2FtZXBhZEFjdGlvbignY2FuY2VsJyk7XG4gICAgaWYgKGp1c3RQcmVzc2VkKDEyKSB8fCBqdXN0UHJlc3NlZCgxMykpIHRoaXMuY2FsbGJhY2tzPy5vbkdhbWVwYWRBY3Rpb24oJ2NsYWltTmV4dCcpO1xuICAgIGlmIChqdXN0UHJlc3NlZCgxNCkgfHwganVzdFByZXNzZWQoMTUpKSB0aGlzLmNhbGxiYWNrcz8ub25HYW1lcGFkQWN0aW9uKCdldk5leHQnKTtcblxuICAgIGlmICh0aGlzLmdwQXhpc0Nvb2xkb3duIDw9IDApIHtcbiAgICAgIGlmIChNYXRoLmFicyhncC5heGVzWzFdID8/IDApID4gMC42NSkge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25HYW1lcGFkQWN0aW9uKCdjbGFpbU5leHQnKTtcbiAgICAgICAgdGhpcy5ncEF4aXNDb29sZG93biA9IDAuMjU7XG4gICAgICB9IGVsc2UgaWYgKE1hdGguYWJzKGdwLmF4ZXNbMF0gPz8gMCkgPiAwLjY1KSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vbkdhbWVwYWRBY3Rpb24oJ2V2TmV4dCcpO1xuICAgICAgICB0aGlzLmdwQXhpc0Nvb2xkb3duID0gMC4yNTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmdwUHJldkJ1dHRvbnMgPSBncC5idXR0b25zLm1hcCgoYikgPT4gYi5wcmVzc2VkKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ2FzZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENBU0VTOiBDYXNlRGF0YVtdID0gW1xuICB7XG4gICAgaWQ6ICdjYXNlXzAxX3Ryb3BoeScsXG4gICAgbnVtYmVyTGFiZWw6ICdDQVNFIDAxIC8gMDMnLFxuICAgIHRpdGxlOiAnVGhlIFNpbHZlciBUcm9waHkgSW5jaWRlbnQnLFxuICAgIG5hcnJhdG9yTmFtZTogJ01BUkNVUyBWQU5DRScsXG4gICAgbmFycmF0b3JSb2xlOiAnRGViYXRlIENhcHRhaW4nLFxuICAgIGRvY3VtZW50VHlwZTogJ1NXT1JOIFNUQVRFTUVOVCcsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdGV4dDogJ0FmdGVyIFR1ZXNkYXlcdTIwMTlzIG1lZXRpbmcsICcgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ0kgc3RheWVkIGluIFJvb20gMjA0IGNvbXBsZXRlbHkgYWxvbmUgdG8gcG9saXNoIHRoZSBnbGFzcyB0cm9waHkgY2FzZS4nLFxuICAgICAgICBjbGFpbUlkOiAnYzFfYWxvbmUnLFxuICAgICAgICBjbGFpbUNvZGU6ICdBJyxcbiAgICAgIH0sXG4gICAgICB7IHRleHQ6ICcgSSBiYXJlbHkgdG91Y2hlZCB0aGUgZnJhbWUsIHlldCAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICd0aGUgbGF0Y2ggd2FzIGFscmVhZHkgcnVzdGVkIHNodXQsIHNvIHRoZSB0b3Agc2hlbGYgY29sbGFwc2VkIGFsbCBieSBpdHNlbGYuJyxcbiAgICAgICAgY2xhaW1JZDogJ2MxX2xhdGNoJyxcbiAgICAgICAgY2xhaW1Db2RlOiAnQicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIEkgY2F1Z2h0IHRoZSBzaWx2ZXIgY3VwIGJlZm9yZSBpdCBoaXQgdGhlIGxpbm9sZXVtLCBhbmQgJyB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnZXZlcnlvbmUgb24gdGhlIHRlYW0gdGhhbmtlZCBtZSBmb3Igc2F2aW5nIHRoZSBjaGFtcGlvbnNoaXAgdHJvcGh5LicsXG4gICAgICAgIGNsYWltSWQ6ICdjMV90aGFua2VkJyxcbiAgICAgICAgY2xhaW1Db2RlOiAnQycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2xhaW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfYWxvbmUnLFxuICAgICAgICBjb2RlOiAnQScsXG4gICAgICAgIHNob3J0TGFiZWw6ICdDbGFpbSBBOiBDb21wbGV0ZWx5IGFsb25lJyxcbiAgICAgICAgbWF0Y2hpbmdFdmlkZW5jZUlkOiAnZTFfbG9nJyxcbiAgICAgICAgc2VhbFRleHQ6ICdPTUlTU0lPTiBFWFBPU0VEJyxcbiAgICAgICAgY2l0YXRpb25UZXh0OlxuICAgICAgICAgICdDaXRlZDogVGhlIEN1c3RvZGlhblx1MjAxOXMgU2lnbi1JbiBMb2cgcHJvdmVzIERldm9uIGVudGVyZWQgUm9vbSAyMDQgd2l0aCBNYXJjdXNcdTIwMTRjb250cmFkaWN0aW5nIGhpcyBjbGFpbSBvZiBiZWluZyBhbG9uZS4nLFxuICAgICAgICB3cm9uZ0hpbnQ6XG4gICAgICAgICAgJ0NoZWNrIHdobyB3YXMgYWN0dWFsbHkgaW4gUm9vbSAyMDQgd2l0aCBNYXJjdXNcdTIwMTRsb29rIGZvciBhIHJlY29yZCBvZiByb29tIGVudHJ5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxX2xhdGNoJyxcbiAgICAgICAgY29kZTogJ0InLFxuICAgICAgICBzaG9ydExhYmVsOiAnQ2xhaW0gQjogUnVzdGVkIGxhdGNoJyxcbiAgICAgICAgbWF0Y2hpbmdFdmlkZW5jZUlkOiAnZTFfaGluZ2UnLFxuICAgICAgICBzZWFsVGV4dDogJ0NPTlRSQURJQ1RJT04gVkVSSUZJRUQnLFxuICAgICAgICBjaXRhdGlvblRleHQ6XG4gICAgICAgICAgJ0NpdGVkOiBGcmVzaCB3cmVuY2ggc2NyYXRjaGVzIGFuZCBhbiB1bnJ1c3RlZCBsYXRjaCBzaG93IHRoZSBjYXNlIHdhcyB0YW1wZXJlZCB3aXRoLCBub3QgYnJva2VuIGJ5IHJ1c3QuJyxcbiAgICAgICAgd3JvbmdIaW50OlxuICAgICAgICAgICdMb29rIGNsb3NlbHkgYXQgdGhlIHBoeXNpY2FsIGNvbmRpdGlvbiBvZiB0aGUgdHJvcGh5IGNhc2UgaGFyZHdhcmUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfdGhhbmtlZCcsXG4gICAgICAgIGNvZGU6ICdDJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0NsYWltIEM6IFRlYW0gdGhhbmtlZCBoaW0nLFxuICAgICAgICBtYXRjaGluZ0V2aWRlbmNlSWQ6ICdlMV9wcml5YScsXG4gICAgICAgIHNlYWxUZXh0OiAnQklBUyBFWFBPU0VEJyxcbiAgICAgICAgY2l0YXRpb25UZXh0OlxuICAgICAgICAgICdDaXRlZDogUHJpeWFcdTIwMTlzIHJlYWN0aW9uIHJldmVhbHMgdGVhbW1hdGVzIHdlcmUgdXBzZXQgYWJvdXQgYSBzdHVudCBnb25lIHdyb25nXHUyMDE0bm9ib2R5IHRoYW5rZWQgaGltLicsXG4gICAgICAgIHdyb25nSGludDpcbiAgICAgICAgICAnQ29tcGFyZSBNYXJjdXNcdTIwMTlzIGJvYXN0IGFib3V0IHByYWlzZSBhZ2FpbnN0IGhvdyBhIHRlYW1tYXRlIGFjdHVhbGx5IHJlYWN0ZWQuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBldmlkZW5jZTogW1xuICAgICAge1xuICAgICAgICBpZDogJ2UxX2hpbmdlJyxcbiAgICAgICAgc291cmNlOiAnUEhZU0lDQUwgQ0xVRSAvLyBDQVNFIEhJTkdFJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdQSFlTSUNBTCBDTFVFJyxcbiAgICAgICAgdGV4dDogJ0ZyZXNoIG1ldGFsIHdyZW5jaCBzY3JhdGNoZXMgbWFyayB0aGUgYnJhc3MgaGluZ2U7IHplcm8gcnVzdCBhcHBlYXJzIGFueXdoZXJlIG9uIHRoZSB1bmJyb2tlbiBsYXRjaC4nLFxuICAgICAgICB0aWx0RGVnOiAtMS4xLFxuICAgICAgICBwaW5WYXJpYW50OiAncmVkJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZTFfcHJpeWEnLFxuICAgICAgICBzb3VyY2U6ICdNQVJHSU4gUkVBQ1RJT04gLy8gUFJJWUEnLFxuICAgICAgICBjYXRlZ29yeTogJ1dJVE5FU1MgUkVBQ1RJT04nLFxuICAgICAgICB0ZXh0OiAnUHJpeWEgY3Jvc3NlZCBoZXIgYXJtcyBhbmQgbXV0dGVyZWQsIFwiSGUgZHJvcHBlZCB0aGUgY3VwIHdoaWxlIGZpbG1pbmcgYSBzdHVudFx1MjAxNG5vYm9keSBhcHBsYXVkZWQuXCInLFxuICAgICAgICB0aWx0RGVnOiAwLjksXG4gICAgICAgIHBpblZhcmlhbnQ6ICdicmFzcycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2UxX2xvZycsXG4gICAgICAgIHNvdXJjZTogJ0NVU1RPRElBTiBTSUdOLUlOIExPRycsXG4gICAgICAgIGNhdGVnb3J5OiAnTUFSR0lOIFJFQ09SRCcsXG4gICAgICAgIHRleHQ6ICdIYWxsd2F5IGxvZyByZWNvcmRzIE1hcmN1cyBWYW5jZSBhbmQgRGV2b24gUGFyayB1bmxvY2tpbmcgUm9vbSAyMDQgdG9nZXRoZXIgYXQgMzo0MCBQTS4nLFxuICAgICAgICB0aWx0RGVnOiAtMC43LFxuICAgICAgICBwaW5WYXJpYW50OiAncmVkJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBiaWFzVHlwZTogJ1NlbGYtU2VydmluZyBCaWFzICYgU2VsZWN0aXZlIE9taXNzaW9uJyxcbiAgICBiaWFzU3VtbWFyeTpcbiAgICAgICdNYXJjdXMgcmVzaGFwZXMgYW4gZW1iYXJyYXNzaW5nIG1pc3Rha2UgaW50byBhIGhlcm9pYyByZXNjdWUuIEJ5IG9taXR0aW5nIGhpcyBhY2NvbXBsaWNlLCBibGFtaW5nIHBoYW50b20gcnVzdCwgYW5kIGludmVudGluZyBhcHBsYXVzZSwgaGUgcHJvdmVzIGhpbXNlbGYgYW4gdW5yZWxpYWJsZSBuYXJyYXRvciBwcm90ZWN0aW5nIGhpcyBvd24gaW1hZ2UuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8wMl9ncmVlbmhvdXNlJyxcbiAgICBudW1iZXJMYWJlbDogJ0NBU0UgMDIgLyAwMycsXG4gICAgdGl0bGU6ICdUaGUgTWlkbmlnaHQgR3JlZW5ob3VzZScsXG4gICAgbmFycmF0b3JOYW1lOiAnQ0xBUkEgT1NFSScsXG4gICAgbmFycmF0b3JSb2xlOiAnVmlzaXRpbmcgQ291c2luJyxcbiAgICBkb2N1bWVudFR5cGU6ICdESUFSWSBFTlRSWScsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgIHsgdGV4dDogJ0F0IDExOjMwIFBNLCAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdmcm9tIHRoZSBhdHRpYyB3aW5kb3cgaW4gdGhpY2sgZm9nLCBJIGNsZWFybHkgc2F3IE1yLiBIYWxlIHRlYXJpbmcgdXAgQXVudCBNYWVcdTIwMTlzIHJhcmUgb3JjaGlkcy4nLFxuICAgICAgICBjbGFpbUlkOiAnYzJfb3JjaGlkcycsXG4gICAgICAgIGNsYWltQ29kZTogJ0EnLFxuICAgICAgfSxcbiAgICAgIHsgdGV4dDogJyBJIHJhY2VkIGRvd25zdGFpcnMgdG8gc3RvcCBoaW0sIGFuZCAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdoZSBmbGVkIHRoZSBncmVlbmhvdXNlIHRoZSBpbnN0YW50IGhlIGhlYXJkIG15IGZvb3RzdGVwcyBvbiB0aGUgd29vZGVuIHBvcmNoLicsXG4gICAgICAgIGNsYWltSWQ6ICdjMl9mb290c3RlcHMnLFxuICAgICAgICBjbGFpbUNvZGU6ICdCJyxcbiAgICAgIH0sXG4gICAgICB7IHRleHQ6ICcgVGhlIG5leHQgbW9ybmluZywgJyB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnQXVudCBNYWUgd2FzIGZ1cmlvdXMgd2hlbiBzaGUgZm91bmQgdGhlIGdyZWVuaG91c2UgZG9vciBzdGFuZGluZyBvcGVuLicsXG4gICAgICAgIGNsYWltSWQ6ICdjMl9hdW50JyxcbiAgICAgICAgY2xhaW1Db2RlOiAnQycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY2xhaW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfb3JjaGlkcycsXG4gICAgICAgIGNvZGU6ICdBJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0NsYWltIEE6IFRlYXJpbmcgdXAgb3JjaGlkcycsXG4gICAgICAgIG1hdGNoaW5nRXZpZGVuY2VJZDogJ2UyX2Nsb3RoJyxcbiAgICAgICAgc2VhbFRleHQ6ICdQRVJTUEVDVElWRSBMSU1JVCcsXG4gICAgICAgIGNpdGF0aW9uVGV4dDpcbiAgICAgICAgICAnQ2l0ZWQ6IEZyb3N0LWNvdmVyIGNsb3RoIGFuZCBpbnRhY3QgcG90cyBwcm92ZSBNci4gSGFsZSB3YXMgc2hpZWxkaW5nIHRoZSBvcmNoaWRzIGZyb20gYSBmcmVlemUsIG5vdCBkZXN0cm95aW5nIHRoZW0uJyxcbiAgICAgICAgd3JvbmdIaW50OlxuICAgICAgICAgICdXaGF0IHBoeXNpY2FsIGV2aWRlbmNlIGluc2lkZSB0aGUgZ3JlZW5ob3VzZSBzaG93cyB3aGF0IE1yLiBIYWxlIGFjdHVhbGx5IGRpZCB0byB0aGUgcGxhbnRzPycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX2Zvb3RzdGVwcycsXG4gICAgICAgIGNvZGU6ICdCJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0NsYWltIEI6IEhlYXJkIGZvb3RzdGVwcycsXG4gICAgICAgIG1hdGNoaW5nRXZpZGVuY2VJZDogJ2UyX2Rpc3RhbmNlJyxcbiAgICAgICAgc2VhbFRleHQ6ICdDT05UUkFESUNUSU9OIFZFUklGSUVEJyxcbiAgICAgICAgY2l0YXRpb25UZXh0OlxuICAgICAgICAgICdDaXRlZDogQXQgOTAgeWFyZHMgYXdheSB3aXRob3V0IGhpcyBoZWFyaW5nIGFpZCwgTXIuIEhhbGUgY291bGQgbm90IHBvc3NpYmx5IGhhdmUgaGVhcmQgZm9vdHN0ZXBzIG9uIHRoZSBwb3JjaC4nLFxuICAgICAgICB3cm9uZ0hpbnQ6XG4gICAgICAgICAgJ0NoZWNrIHdoZXRoZXIgTXIuIEhhbGUgY291bGQgcGh5c2ljYWxseSBoZWFyIENsYXJhIGZyb20gdGhlIHBvcmNoLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX2F1bnQnLFxuICAgICAgICBjb2RlOiAnQycsXG4gICAgICAgIHNob3J0TGFiZWw6ICdDbGFpbSBDOiBBdW50IE1hZSBmdXJpb3VzJyxcbiAgICAgICAgbWF0Y2hpbmdFdmlkZW5jZUlkOiAnZTJfbWFlJyxcbiAgICAgICAgc2VhbFRleHQ6ICdNSVNSRUFEIFJFQUNUSU9OJyxcbiAgICAgICAgY2l0YXRpb25UZXh0OlxuICAgICAgICAgICdDaXRlZDogQXVudCBNYWVcdTIwMTlzIHdhcm0gc21pbGUgYW5kIGdyYXRpdHVkZSBkaXJlY3RseSBjb250cmFkaWN0IENsYXJhXHUyMDE5cyBhc3N1bXB0aW9uIHRoYXQgc2hlIHdhcyBmdXJpb3VzLicsXG4gICAgICAgIHdyb25nSGludDpcbiAgICAgICAgICAnQ2hlY2sgQXVudCBNYWVcdTIwMTlzIGFjdHVhbCB3b3JkcyBhbmQgZXhwcmVzc2lvbiBpbiB0aGUgbWFyZ2luIG5vdGUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBldmlkZW5jZTogW1xuICAgICAge1xuICAgICAgICBpZDogJ2UyX21hZScsXG4gICAgICAgIHNvdXJjZTogJ01BUkdJTiBSRUFDVElPTiAvLyBBVU5UIE1BRScsXG4gICAgICAgIGNhdGVnb3J5OiAnV0lUTkVTUyBSRUFDVElPTicsXG4gICAgICAgIHRleHQ6ICdBdW50IE1hZSBzbWlsZWQgd2FybWx5IGF0IHRoZSBvcGVuIGxhdGNoOiBcIkJsZXNzIEFydGh1ciBmb3IgcnVzaGluZyBvdmVyIGJlZm9yZSB0aGUgZnJvc3QgaGl0LlwiJyxcbiAgICAgICAgdGlsdERlZzogMS4wLFxuICAgICAgICBwaW5WYXJpYW50OiAnYnJhc3MnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlMl9hbG1hbmFjJyxcbiAgICAgICAgc291cmNlOiAnV0VBVEhFUiBBTE1BTkFDIENMSVBQSU5HJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdCQUNLR1JPVU5EIE5PVEUnLFxuICAgICAgICB0ZXh0OiAnT3Zlcm5pZ2h0IHRlbXBlcmF0dXJlIGRyb3BwZWQgdG8gMjlcdTAwQjBGIHdpdGggZGVuc2UgdmFsbGV5IGZvZyByb2xsaW5nIGluIGFmdGVyIDExOjAwIFBNLicsXG4gICAgICAgIGlzUmVkSGVycmluZzogdHJ1ZSxcbiAgICAgICAgcmVkSGVycmluZ0hpbnQ6XG4gICAgICAgICAgJ0NhcmVmdWwhIFRoZSB3ZWF0aGVyIGNsaXBwaW5nIGNvbmZpcm1zIHRoZSBmb2cgYW5kIGZyZWV6ZVx1MjAxNGl0IGRvZXMgbm90IGNvbnRyYWRpY3QgQ2xhcmFcdTIwMTlzIGNsYWltcy4nLFxuICAgICAgICB0aWx0RGVnOiAtMC45LFxuICAgICAgICBwaW5WYXJpYW50OiAnYnJhc3MnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlMl9kaXN0YW5jZScsXG4gICAgICAgIHNvdXJjZTogJ0VTVEFURSBNQVAgJiBLSVRDSEVOIE5PVEUnLFxuICAgICAgICBjYXRlZ29yeTogJ01BUkdJTiBSRUNPUkQnLFxuICAgICAgICB0ZXh0OiAnVGhlIGdyZWVuaG91c2Ugc2l0cyA5MCB5YXJkcyBmcm9tIHRoZSBwb3JjaDsgTXIuIEhhbGVcdTIwMTlzIGhlYXJpbmcgYWlkIHdhcyBsZWZ0IGNoYXJnaW5nIG9uIGhpcyBraXRjaGVuIGNvdW50ZXIuJyxcbiAgICAgICAgdGlsdERlZzogMC43LFxuICAgICAgICBwaW5WYXJpYW50OiAncmVkJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZTJfY2xvdGgnLFxuICAgICAgICBzb3VyY2U6ICdQSFlTSUNBTCBDTFVFIC8vIEdSRUVOSE9VU0UgQkVOQ0gnLFxuICAgICAgICBjYXRlZ29yeTogJ1BIWVNJQ0FMIENMVUUnLFxuICAgICAgICB0ZXh0OiAnTmVhdGx5IGRyYXBlZCB0aGVybWFsIGZyb3N0LWNsb3RocyBjb3ZlciBldmVyeSByYXJlIG9yY2hpZDsgemVybyB0b3JuIHBldGFscyBvciBicm9rZW4gc3RlbXMgZXhpc3QuJyxcbiAgICAgICAgdGlsdERlZzogLTEuMixcbiAgICAgICAgcGluVmFyaWFudDogJ3JlZCcsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYmlhc1R5cGU6ICdMaW1pdGVkIFBlcnNwZWN0aXZlICYgQ29uZmlybWF0aW9uIEJpYXMnLFxuICAgIGJpYXNTdW1tYXJ5OlxuICAgICAgJ0NsYXJhIGlzIG5vdCBkZWxpYmVyYXRlbHkgbHlpbmcsIHlldCBoZXIgbmFycmF0aW9uIGlzIHN0aWxsIHVucmVsaWFibGUuIFZpZXdpbmcgYSBmb2dneSB5YXJkIGZyb20gYSBkaXN0YW50IGF0dGljIHdpbmRvdywgc2hlIG1pc2ludGVycHJldHMgYSBuZWlnaGJvclx1MjAxOXMgcmVzY3VlIGFzIHNhYm90YWdlIGFuZCBwcm9qZWN0cyBoZXIgc3VzcGljaW9uIG9udG8gQXVudCBNYWUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8wM19hdWRpdGlvbicsXG4gICAgbnVtYmVyTGFiZWw6ICdDQVNFIDAzIC8gMDMnLFxuICAgIHRpdGxlOiAnVGhlIEF1ZGl0aW9uIExlZGdlcicsXG4gICAgbmFycmF0b3JOYW1lOiAnSlVMSUFOIFJFWUVTJyxcbiAgICBuYXJyYXRvclJvbGU6ICdMZWFkIFZpb2xpbmlzdCcsXG4gICAgZG9jdW1lbnRUeXBlOiAnUkVIRUFSU0FMIEpPVVJOQUwnLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICB7IHRleHQ6ICdEdXJpbmcgY2hhaXIgYXVkaXRpb25zLCAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdteSBzb2xvIHNhaWxlZCBlZmZvcnRsZXNzbHkgd2l0aG91dCBhIHNpbmdsZSBtaXNzZWQgYmVhdCBvciB0ZW1wbyBzbGlwLicsXG4gICAgICAgIGNsYWltSWQ6ICdjM190ZW1wbycsXG4gICAgICAgIGNsYWltQ29kZTogJ0EnLFxuICAgICAgfSxcbiAgICAgIHsgdGV4dDogJyBZZXQgdGhlIGRlY2lzaW9uIHdhcyByaWdnZWQ6ICcgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ0NvbmR1Y3RvciBMaW4gb25seSBwcmFpc2VkIEVsZW5hIGJlY2F1c2UgdGhleSBzaGFyZSB0aGUgc2FtZSBjb25zZXJ2YXRvcnkuJyxcbiAgICAgICAgY2xhaW1JZDogJ2MzX3NjaG9vbCcsXG4gICAgICAgIGNsYWltQ29kZTogJ0InLFxuICAgICAgfSxcbiAgICAgIHsgdGV4dDogJyBVbmxpa2UgdGhlbSwgSSBzdGF5ZWQgZ3JhY2lvdXNcdTIwMTQnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdJIG9mZmVyZWQgRWxlbmEgbXkgc3BhcmUgcm9zaW4gb3V0IG9mIHB1cmUgc3BvcnRzbWFuc2hpcCBiZWZvcmUgc2hlIHdlbnQgb25zdGFnZS4nLFxuICAgICAgICBjbGFpbUlkOiAnYzNfcm9zaW4nLFxuICAgICAgICBjbGFpbUNvZGU6ICdDJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjbGFpbXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM190ZW1wbycsXG4gICAgICAgIGNvZGU6ICdBJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0NsYWltIEE6IEZsYXdsZXNzIHRlbXBvJyxcbiAgICAgICAgbWF0Y2hpbmdFdmlkZW5jZUlkOiAnZTNfdGFwZScsXG4gICAgICAgIHNlYWxUZXh0OiAnU0VMRi1CSUFTIEVYUE9TRUQnLFxuICAgICAgICBjaXRhdGlvblRleHQ6XG4gICAgICAgICAgJ0NpdGVkOiBUaGUgbWV0cm9ub21lIGxvZyBhbmQgbWFya2VkIHNjb3JlIGRvY3VtZW50IHRocmVlIHJ1c2hlZCBtZWFzdXJlcyBhdCBCYXIgMThcdTIwMTRjb250cmFkaWN0aW5nIGEgZmxhd2xlc3Mgc29sby4nLFxuICAgICAgICB3cm9uZ0hpbnQ6XG4gICAgICAgICAgJ0xvb2sgZm9yIGFuIG9iamVjdGl2ZSByZWNvcmRpbmcgb3Igc2NvcmUgbWVhc3VyZW1lbnQgb2YgSnVsaWFuXHUyMDE5cyB0ZW1wby4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19zY2hvb2wnLFxuICAgICAgICBjb2RlOiAnQicsXG4gICAgICAgIHNob3J0TGFiZWw6ICdDbGFpbSBCOiBTaGFyZWQgY29uc2VydmF0b3J5JyxcbiAgICAgICAgbWF0Y2hpbmdFdmlkZW5jZUlkOiAnZTNfZGlyZWN0b3J5JyxcbiAgICAgICAgc2VhbFRleHQ6ICdGQUxTRSBNT1RJVkUgRVhQT1NFRCcsXG4gICAgICAgIGNpdGF0aW9uVGV4dDpcbiAgICAgICAgICAnQ2l0ZWQ6IFRoZSBGYWN1bHR5IERpcmVjdG9yeSBjb25maXJtcyBDb25kdWN0b3IgTGluIGFuZCBFbGVuYSBhdHRlbmRlZCBjb21wbGV0ZWx5IGRpZmZlcmVudCBzY2hvb2xzLicsXG4gICAgICAgIHdyb25nSGludDpcbiAgICAgICAgICAnVmVyaWZ5IHdoZXRoZXIgQ29uZHVjdG9yIExpbiBhbmQgRWxlbmEgYWN0dWFsbHkgc2hhcmUgYSBjb25zZXJ2YXRvcnkgYmFja2dyb3VuZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19yb3NpbicsXG4gICAgICAgIGNvZGU6ICdDJyxcbiAgICAgICAgc2hvcnRMYWJlbDogJ0NsYWltIEM6IFB1cmUgc3BvcnRzbWFuc2hpcCcsXG4gICAgICAgIG1hdGNoaW5nRXZpZGVuY2VJZDogJ2UzX3NhbScsXG4gICAgICAgIHNlYWxUZXh0OiAnQ09OVFJBRElDVElPTiBWRVJJRklFRCcsXG4gICAgICAgIGNpdGF0aW9uVGV4dDpcbiAgICAgICAgICAnQ2l0ZWQ6IFNhbSB3aXRuZXNzZWQgSnVsaWFuIGhpZGluZyBoaXMgZ29vZCByb3NpbiBhbmQgaGFuZGluZyBFbGVuYSBhIGNyYWNrZWQgYmxvY2tcdTIwMTR1bmRlcm1pbmluZyBoaXMgY2xhaW0gb2Ygc3BvcnRzbWFuc2hpcC4nLFxuICAgICAgICB3cm9uZ0hpbnQ6XG4gICAgICAgICAgJ0NoZWNrIHdoYXQgYSBiYWNrc3RhZ2Ugd2l0bmVzcyBhY3R1YWxseSBzYXcgSnVsaWFuIGhhbmQgdG8gRWxlbmEuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBldmlkZW5jZTogW1xuICAgICAge1xuICAgICAgICBpZDogJ2UzX3Byb2dyYW0nLFxuICAgICAgICBzb3VyY2U6ICdTUFJJTkcgU0hPV0NBU0UgUFJPR1JBTScsXG4gICAgICAgIGNhdGVnb3J5OiAnQkFDS0dST1VORCBOT1RFJyxcbiAgICAgICAgdGV4dDogJ0FjdCBJIGZlYXR1cmVzIHR3byBiYWNrLXRvLWJhY2sgc29sbyB2aW9saW4gcGllY2VzIGFkanVkaWNhdGVkIGJ5IHRoZSBvcmNoZXN0cmEgZmFjdWx0eS4nLFxuICAgICAgICBpc1JlZEhlcnJpbmc6IHRydWUsXG4gICAgICAgIHJlZEhlcnJpbmdIaW50OlxuICAgICAgICAgICdUaGF0IHByb2dyYW0gb25seSBsaXN0cyB0aGUgY29uY2VydCBzY2hlZHVsZVx1MjAxNGl0IGRvZXNuXHUyMDE5dCBjb250cmFkaWN0IEp1bGlhblx1MjAxOXMgdGVzdGltb255LicsXG4gICAgICAgIHRpbHREZWc6IDAuOCxcbiAgICAgICAgcGluVmFyaWFudDogJ2JyYXNzJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZTNfZGlyZWN0b3J5JyxcbiAgICAgICAgc291cmNlOiAnRkFDVUxUWSAmIFNUVURFTlQgRElSRUNUT1JZJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdNQVJHSU4gUkVDT1JEJyxcbiAgICAgICAgdGV4dDogJ0NvbmR1Y3RvciBMaW4gZ3JhZHVhdGVkIGZyb20gSGFyYm9yIENvbnNlcnZhdG9yeTsgRWxlbmEgdHJhbnNmZXJyZWQgZnJvbSBOb3J0aHdpbmQgQXJ0cyBsYXN0IGZhbGwuJyxcbiAgICAgICAgdGlsdERlZzogLTEuMCxcbiAgICAgICAgcGluVmFyaWFudDogJ3JlZCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2UzX3NhbScsXG4gICAgICAgIHNvdXJjZTogJ0JBQ0tTVEFHRSBXSVRORVNTIC8vIFNBTScsXG4gICAgICAgIGNhdGVnb3J5OiAnV0lUTkVTUyBSRUFDVElPTicsXG4gICAgICAgIHRleHQ6ICdTYW0gd2hpc3BlcmVkIHRvIHRoZSBzdGFnZWhhbmQsIFwiSnVsaWFuIHBvY2tldGVkIGhpcyBnb29kIHJvc2luIGFuZCBnYXZlIGhlciB0aGUgY3JhY2tlZCBibG9jayByaWdodCBiZWZvcmUgY3VydGFpbi5cIicsXG4gICAgICAgIHRpbHREZWc6IDEuMSxcbiAgICAgICAgcGluVmFyaWFudDogJ3JlZCcsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2UzX3RhcGUnLFxuICAgICAgICBzb3VyY2U6ICdQSFlTSUNBTCBDTFVFIC8vIE1FVFJPTk9NRSBMT0cnLFxuICAgICAgICBjYXRlZ29yeTogJ1BIWVNJQ0FMIENMVUUnLFxuICAgICAgICB0ZXh0OiAnUmVoZWFyc2FsIHRhcGUgZmxhZ3MgdGhyZWUgcnVzaGVkIG1lYXN1cmVzIGluIEJhciAxODsgdGhlIGNvbmR1Y3Rvclx1MjAxOXMgcGVuY2lsIGNpcmNsZXMgXCI0IEJQTSB0b28gZmFzdC5cIicsXG4gICAgICAgIHRpbHREZWc6IC0wLjgsXG4gICAgICAgIHBpblZhcmlhbnQ6ICdicmFzcycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYmlhc1R5cGU6ICdFbW90aW9uYWwgQmlhcyAmIERlZmVuc2l2ZSBSYXRpb25hbGl6YXRpb24nLFxuICAgIGJpYXNTdW1tYXJ5OlxuICAgICAgJ1RocmVhdGVuZWQgYnkgYSBza2lsbGVkIHJpdmFsLCBKdWxpYW4gaW5mbGF0ZXMgaGlzIG93biBwZXJmb3JtYW5jZSwgaW52ZW50cyBmYXZvcml0aXNtIHRvIGV4cGxhaW4gbG9zaW5nIGZpcnN0IGNoYWlyLCBhbmQgZGlzZ3Vpc2VzIHNhYm90YWdlIGFzIG5vYmxlIHNwb3J0c21hbnNoaXAuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IENBU0VTIH0gZnJvbSAnLi4vY2FzZXMnO1xuaW1wb3J0IHR5cGUgeyBOb2lyQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IERlc2tTY2VuZSwgRHJhZ1N0cmluZ1N0YXRlLCBMaW5rZWRQaW5Db29yZHMgfSBmcm9tICcuLi9zY2VuZXMvRGVza1NjZW5lJztcbmltcG9ydCB0eXBlIHsgQ2FzZURhdGEsIEdhbWVTY3JlZW4sIEdhbWVTdGF0ZVNuYXBzaG90LCBTYXZlRGF0YSB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBjYXNlc0NsZWFyZWQ6IDAsXG59O1xuXG5leHBvcnQgY2xhc3MgRGVza0NvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBOb2lyQXVkaW87XG4gIHByaXZhdGUgc2NlbmU6IERlc2tTY2VuZTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgY2FzZUluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIGNvcnJlY3RDb3VudCA9IDA7XG4gIHByaXZhdGUgbWF0Y2hlZENsYWltcyA9IG5ldyBNYXA8c3RyaW5nLCBzdHJpbmc+KCk7IC8vIGNsYWltSWQgLT4gZXZpZGVuY2VJZFxuICBwcml2YXRlIHNlbGVjdGVkQ2xhaW1JZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2VsZWN0ZWRFdmlkZW5jZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZWxpYWJpbGl0eSA9IDEwMDtcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuXG4gIHByaXZhdGUgZHJhZ1N0YXRlOiB7XG4gICAgYWN0aXZlOiBib29sZWFuO1xuICAgIHNvdXJjZVR5cGU6ICdjbGFpbScgfCAnZXZpZGVuY2UnIHwgbnVsbDtcbiAgICBzb3VyY2VJZDogc3RyaW5nIHwgbnVsbDtcbiAgICB4MTogbnVtYmVyO1xuICAgIHkxOiBudW1iZXI7XG4gICAgeDI6IG51bWJlcjtcbiAgICB5MjogbnVtYmVyO1xuICAgIGVycm9yRmxhc2g6IG51bWJlcjtcbiAgfSA9IHtcbiAgICBhY3RpdmU6IGZhbHNlLFxuICAgIHNvdXJjZVR5cGU6IG51bGwsXG4gICAgc291cmNlSWQ6IG51bGwsXG4gICAgeDE6IDAsXG4gICAgeTE6IDAsXG4gICAgeDI6IDAsXG4gICAgeTI6IDAsXG4gICAgZXJyb3JGbGFzaDogMCxcbiAgfTtcblxuICAvLyBDYWNoZWQgRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBkZXNrVWkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVzay11aScpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSB0aXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdmVyZGljdEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LWtpY2tlcicpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyZGljdC10aXRsZScpITtcbiAgcHJpdmF0ZSB2ZXJkaWN0QmlhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZXJkaWN0LWJpYXMnKSE7XG4gIHByaXZhdGUgdmVyZGljdFN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyZGljdC1zdW1tYXJ5JykhO1xuICBwcml2YXRlIHN0YXRSZWxpYWJpbGl0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXJlbGlhYmlsaXR5JykhO1xuICBwcml2YXRlIHN0YXRBY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykhO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk5leHRDYXNlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWNhc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRDYXNlTnVtID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jYXNlLW51bScpITtcbiAgcHJpdmF0ZSBodWRDYXNlVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNhc2UtdGl0bGUnKSE7XG4gIHByaXZhdGUgaHVkUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzJykhO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBwb2x5Qm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvbHlncmFwaC1ib3gnKSE7XG4gIHByaXZhdGUgcG9seUxlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwb2x5LWxlZCcpITtcbiAgcHJpdmF0ZSBwb2x5VmFsdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG9seS12YWx1ZScpITtcbiAgcHJpdmF0ZSBwb2x5U3RhdHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BvbHktc3RhdHVzJykhO1xuXG4gIHByaXZhdGUgbmFycmF0b3JOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25hcnJhdG9yLW5hbWUnKSE7XG4gIHByaXZhdGUgZG9jVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvYy10YWcnKSE7XG4gIHByaXZhdGUgdGVzdGltb255Qm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0ZXN0aW1vbnktYm9keScpITtcbiAgcHJpdmF0ZSBldmlkZW5jZUxpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZpZGVuY2UtbGlzdCcpITtcbiAgcHJpdmF0ZSBjaXRhdGlvblN0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NpdGF0aW9uLXN0cmlwJykhO1xuICBwcml2YXRlIGNpdGF0aW9uQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2l0YXRpb24tYmFkZ2UnKSE7XG4gIHByaXZhdGUgY2l0YXRpb25UZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NpdGF0aW9uLXRleHQnKSE7XG4gIHByaXZhdGUgY29udHJvbEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50JykhO1xuXG4gIHByaXZhdGUgY2xhaW1FbGVtZW50cyA9IG5ldyBNYXA8c3RyaW5nLCBIVE1MRWxlbWVudD4oKTtcbiAgcHJpdmF0ZSBldmlkZW5jZUVsZW1lbnRzID0gbmV3IE1hcDxzdHJpbmcsIEhUTUxFbGVtZW50PigpO1xuICBwcml2YXRlIHZlcmRpY3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgam9sdFRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB1bnN1YnNjcmliZUF1dG9TYXZlPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihhdWRpbzogTm9pckF1ZGlvLCBzY2VuZTogRGVza1NjZW5lKSB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmJpbmRTdGF0aWNDb250cm9scygpO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlQ29weSgpO1xuICAgIHRoaXMubG9hZENhc2UoMCwgZmFsc2UpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ3VucmVsaWFibGVfbmFycmF0b3Jfc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gICAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXc/LmJlc3RTY29yZSkgPyByYXcuYmVzdFNjb3JlIDogMCxcbiAgICAgICAgY2FzZXNDbGVhcmVkOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5jYXNlc0NsZWFyZWQpID8gcmF3LmNhc2VzQ2xlYXJlZCA6IDAsXG4gICAgICB9O1xuICAgICAgdGhpcy5yZWZyZXNoQmVzdFJlY29yZFRleHQoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICAgIH1cblxuICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICBiZXN0U2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgY2FzZXNDbGVhcmVkOiB0aGlzLnNhdmVEYXRhLmNhc2VzQ2xlYXJlZCxcbiAgICAgIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMjAwMCwga2V5OiAndW5yZWxpYWJsZV9uYXJyYXRvcl9zYXZlJyB9XG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEJlc3RSZWNvcmRUZXh0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNhdmVEYXRhLmJlc3RTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0LnRleHRDb250ZW50ID0gYEJFU1QgUkVDT1JEOiAke3RoaXMuc2F2ZURhdGEuYmVzdFNjb3JlfSBQVFMgLy8gQ0FTRVMgU09MVkVEOiAke3RoaXMuc2F2ZURhdGEuY2FzZXNDbGVhcmVkfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVCZXN0LnRleHRDb250ZW50ID0gJyc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZXZpY2VDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcztcbiAgICB0aGlzLmNvbnRyb2xIaW50LnRleHRDb250ZW50ID0gaXNDb2Fyc2UgPyAnVEFQIE9SIERSQUcgVE8gTElOSycgOiAnQ0xJQ0sgT1IgRFJBRyBUTyBMSU5LJztcbiAgfVxuXG4gIHByaXZhdGUgYmluZFN0YXRpY0NvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0SW52ZXN0aWdhdGlvbigpKTtcbiAgICB0aGlzLmJ0bk5leHRDYXNlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hZHZhbmNlQWZ0ZXJWZXJkaWN0KCkpO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTT1VORCBPTic7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc2V0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5UnVzdGxlKCk7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4LCB0cnVlKTtcbiAgICB9KTtcblxuICAgIC8vIEdsb2JhbCBwb2ludGVyIG1vdmUgJiB1cCBmb3Igc21vb3RoIGRyYWctdG8tbGluayByZWQgc3RyaW5nXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnU3RhdGUuYWN0aXZlKSByZXR1cm47XG4gICAgICB0aGlzLmRyYWdTdGF0ZS54MiA9IGUuY2xpZW50WDtcbiAgICAgIHRoaXMuZHJhZ1N0YXRlLnkyID0gZS5jbGllbnRZO1xuICAgICAgdGhpcy5oaWdobGlnaHREcm9wVGFyZ2V0KGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdTdGF0ZS5hY3RpdmUpIHJldHVybjtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGUuY2xpZW50WCAtIHRoaXMuZHJhZ1N0YXRlLngxLCBlLmNsaWVudFkgLSB0aGlzLmRyYWdTdGF0ZS55MSk7XG4gICAgICBjb25zdCBzcmNUeXBlID0gdGhpcy5kcmFnU3RhdGUuc291cmNlVHlwZTtcbiAgICAgIGNvbnN0IHNyY0lkID0gdGhpcy5kcmFnU3RhdGUuc291cmNlSWQ7XG4gICAgICB0aGlzLmRyYWdTdGF0ZS5hY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuY2xlYXJEcm9wSGlnaGxpZ2h0cygpO1xuXG4gICAgICBpZiAoZGlzdCA+IDI4ICYmIHNyY1R5cGUgJiYgc3JjSWQpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5maW5kRHJvcFRhcmdldChlLmNsaWVudFgsIGUuY2xpZW50WSwgc3JjVHlwZSk7XG4gICAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgICBpZiAoc3JjVHlwZSA9PT0gJ2NsYWltJykge1xuICAgICAgICAgICAgdGhpcy5hdHRlbXB0UGFpcihzcmNJZCwgdGFyZ2V0KTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5hdHRlbXB0UGFpcih0YXJnZXQsIHNyY0lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzIGZvciBhY2Nlc3NpYmlsaXR5IGFuZCBkZXNrdG9wIHNwZWVkXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU09VTkQgT04nO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0SW52ZXN0aWdhdGlvbigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICgodGhpcy5zY3JlZW4gPT09ICd2ZXJkaWN0JyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hZHZhbmNlQWZ0ZXJWZXJkaWN0KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJzEnIHx8IGUua2V5ID09PSAnMicgfHwgZS5rZXkgPT09ICczJykge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoZS5rZXkpIC0gMTtcbiAgICAgICAgY29uc3QgY2xhaW0gPSBjLmNsYWltc1tpZHhdO1xuICAgICAgICBpZiAoY2xhaW0pIHRoaXMuaGFuZGxlQ2xhaW1DbGljayhjbGFpbS5pZCk7XG4gICAgICB9IGVsc2UgaWYgKFsncScsICd3JywgJ2UnLCAncicsICdRJywgJ1cnLCAnRScsICdSJ10uaW5jbHVkZXMoZS5rZXkpKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9ICdxd2VyJy5pbmRleE9mKGUua2V5LnRvTG93ZXJDYXNlKCkpO1xuICAgICAgICBjb25zdCBldiA9IGMuZXZpZGVuY2VbaWR4XTtcbiAgICAgICAgaWYgKGV2KSB0aGlzLmhhbmRsZUV2aWRlbmNlQ2xpY2soZXYuaWQpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZENsYWltSWQgPSBudWxsO1xuICAgICAgICB0aGlzLnNlbGVjdGVkRXZpZGVuY2VJZCA9IG51bGw7XG4gICAgICAgIHRoaXMucmVmcmVzaFNlbGVjdGlvblN0eWxlcygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc3RhcnRJbnZlc3RpZ2F0aW9uKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlSdXN0bGUoKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy52ZXJkaWN0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlc2tVaS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxvYWRDYXNlKDAsIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgc3RhcnRDYXNlQnlJbmRleChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUlkeCA9IE1hdGgubWF4KDAsIE1hdGgubWluKENBU0VTLmxlbmd0aCAtIDEsIGluZGV4KSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy52ZXJkaWN0T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlc2tVaS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmxvYWRDYXNlKHNhZmVJZHgsIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgY3VycmVudENhc2UoKTogQ2FzZURhdGEge1xuICAgIHJldHVybiBDQVNFU1t0aGlzLmNhc2VJbmRleF07XG4gIH1cblxuICBwcml2YXRlIGxvYWRDYXNlKGluZGV4OiBudW1iZXIsIGtlZXBTY29yZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnZlcmRpY3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnZlcmRpY3RUaW1lcik7XG4gICAgICB0aGlzLnZlcmRpY3RUaW1lciA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuY2FzZUluZGV4ID0gaW5kZXg7XG4gICAgaWYgKCFrZWVwU2NvcmUgJiYgaW5kZXggPT09IDApIHtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIH1cbiAgICB0aGlzLm1hdGNoZWRDbGFpbXMuY2xlYXIoKTtcbiAgICB0aGlzLnNlbGVjdGVkQ2xhaW1JZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZEV2aWRlbmNlSWQgPSBudWxsO1xuICAgIHRoaXMucmVsaWFiaWxpdHkgPSAxMDA7XG4gICAgdGhpcy5jbGFpbUVsZW1lbnRzLmNsZWFyKCk7XG4gICAgdGhpcy5ldmlkZW5jZUVsZW1lbnRzLmNsZWFyKCk7XG5cbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZSgpO1xuICAgIHRoaXMuaHVkQ2FzZU51bS50ZXh0Q29udGVudCA9IGMubnVtYmVyTGFiZWw7XG4gICAgdGhpcy5odWRDYXNlVGl0bGUudGV4dENvbnRlbnQgPSBjLnRpdGxlO1xuICAgIHRoaXMubmFycmF0b3JOYW1lLnRleHRDb250ZW50ID0gYCR7Yy5uYXJyYXRvck5hbWV9IFx1MjAxNCAke2MubmFycmF0b3JSb2xlfWA7XG4gICAgdGhpcy5kb2NUYWcudGV4dENvbnRlbnQgPSBjLmRvY3VtZW50VHlwZTtcblxuICAgIC8vIFJlbmRlciBUZXN0aW1vbnkgUGFyYWdyYXBoIHdpdGggY2xpY2thYmxlIGdsb3dpbmcgY2xhaW1zXG4gICAgdGhpcy50ZXN0aW1vbnlCb2R5LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIGMuc2VnbWVudHMpIHtcbiAgICAgIGlmICghc2VnLmNsYWltSWQpIHtcbiAgICAgICAgdGhpcy50ZXN0aW1vbnlCb2R5LmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHNlZy50ZXh0KSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjbGFpbS1idG4nO1xuICAgICAgICBidG4uZGF0YXNldC5jbGFpbUlkID0gc2VnLmNsYWltSWQ7XG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjbGFpbS10YWdcIj4ke3NlZy5jbGFpbUNvZGUgPz8gJ1x1MjAyMid9PC9zcGFuPiR7c2VnLnRleHR9YDtcblxuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZUNsYWltQ2xpY2soc2VnLmNsYWltSWQhKSk7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5tYXRjaGVkQ2xhaW1zLmhhcyhzZWcuY2xhaW1JZCEpKSByZXR1cm47XG4gICAgICAgICAgY29uc3QgcmVjdCA9IGJ0bi5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgICB0aGlzLmRyYWdTdGF0ZSA9IHtcbiAgICAgICAgICAgIGFjdGl2ZTogdHJ1ZSxcbiAgICAgICAgICAgIHNvdXJjZVR5cGU6ICdjbGFpbScsXG4gICAgICAgICAgICBzb3VyY2VJZDogc2VnLmNsYWltSWQhLFxuICAgICAgICAgICAgeDE6IHJlY3QucmlnaHQgLSAxMCxcbiAgICAgICAgICAgIHkxOiByZWN0LnRvcCArIHJlY3QuaGVpZ2h0IC8gMixcbiAgICAgICAgICAgIHgyOiBlLmNsaWVudFgsXG4gICAgICAgICAgICB5MjogZS5jbGllbnRZLFxuICAgICAgICAgICAgZXJyb3JGbGFzaDogMCxcbiAgICAgICAgICB9O1xuICAgICAgICB9KTtcblxuICAgICAgICB0aGlzLnRlc3RpbW9ueUJvZHkuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgICAgdGhpcy5jbGFpbUVsZW1lbnRzLnNldChzZWcuY2xhaW1JZCwgYnRuKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgTWFyZ2luIEV2aWRlbmNlIENhcmRzXG4gICAgdGhpcy5ldmlkZW5jZUxpc3QuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBldiBvZiBjLmV2aWRlbmNlKSB7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjYXJkLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ2V2aWRlbmNlLWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0LmV2aWRlbmNlSWQgPSBldi5pZDtcbiAgICAgIGNhcmQuc3R5bGUudHJhbnNmb3JtID0gYHJvdGF0ZSgke2V2LnRpbHREZWd9ZGVnKWA7XG5cbiAgICAgIGNvbnN0IHBpblNyYyA9XG4gICAgICAgIGV2LnBpblZhcmlhbnQgPT09ICdyZWQnXG4gICAgICAgICAgPyAnYXNzZXRzL3Nwcml0ZXMvcGluX3JlZC5wbmcnXG4gICAgICAgICAgOiAnYXNzZXRzL3Nwcml0ZXMvcGluX2JyYXNzLnBuZyc7XG5cbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8aW1nIGNsYXNzPVwiY2FyZC1waW5cIiBzcmM9XCIke3BpblNyY31cIiBhbHQ9XCJcIiAvPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtc291cmNlXCI+JHtldi5zb3VyY2V9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC10eXBlXCI+JHtldi5jYXRlZ29yeX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC10ZXh0XCI+JHtldi50ZXh0fTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwic2VhbC1iYWRnZVwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwic2VhbC1sYWJlbFwiPlZFUklGSUVEPC9zcGFuPlxuICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvc2VhbF9zdGFtcC5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZUV2aWRlbmNlQ2xpY2soZXYuaWQpKTtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzRXZpZGVuY2VNYXRjaGVkKGV2LmlkKSkgcmV0dXJuO1xuICAgICAgICBjb25zdCByZWN0ID0gY2FyZC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgdGhpcy5kcmFnU3RhdGUgPSB7XG4gICAgICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgICAgIHNvdXJjZVR5cGU6ICdldmlkZW5jZScsXG4gICAgICAgICAgc291cmNlSWQ6IGV2LmlkLFxuICAgICAgICAgIHgxOiByZWN0LmxlZnQgKyAyMixcbiAgICAgICAgICB5MTogcmVjdC50b3AgKyA4LFxuICAgICAgICAgIHgyOiBlLmNsaWVudFgsXG4gICAgICAgICAgeTI6IGUuY2xpZW50WSxcbiAgICAgICAgICBlcnJvckZsYXNoOiAwLFxuICAgICAgICB9O1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZXZpZGVuY2VMaXN0LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgICAgdGhpcy5ldmlkZW5jZUVsZW1lbnRzLnNldChldi5pZCwgY2FyZCk7XG4gICAgfVxuXG4gICAgdGhpcy5zZXRDaXRhdGlvbihcbiAgICAgICdkZWZhdWx0JyxcbiAgICAgICdJTlZFU1RJR0FURScsXG4gICAgICAnU2VsZWN0IGEgZ2xvd2luZyBjbGFpbSwgdGhlbiBjbGljayBvciBkcmFnIHRvIHRoZSBtYXJnaW4gY2x1ZSB0aGF0IGNvbnRyYWRpY3RzIGl0LidcbiAgICApO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGlzRXZpZGVuY2VNYXRjaGVkKGV2SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGZvciAoY29uc3QgbWF0Y2hlZEV2IG9mIHRoaXMubWF0Y2hlZENsYWltcy52YWx1ZXMoKSkge1xuICAgICAgaWYgKG1hdGNoZWRFdiA9PT0gZXZJZCkgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2xhaW1DbGljayhjbGFpbUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLm1hdGNoZWRDbGFpbXMuaGFzKGNsYWltSWQpKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBpbigpO1xuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRDbGFpbUlkID09PSBjbGFpbUlkKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkQ2xhaW1JZCA9IG51bGw7XG4gICAgICB0aGlzLnJlZnJlc2hTZWxlY3Rpb25TdHlsZXMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnNlbGVjdGVkQ2xhaW1JZCA9IGNsYWltSWQ7XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkKSB7XG4gICAgICB0aGlzLmF0dGVtcHRQYWlyKGNsYWltSWQsIHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgY2xhaW0gPSB0aGlzLmN1cnJlbnRDYXNlKCkuY2xhaW1zLmZpbmQoKGNsKSA9PiBjbC5pZCA9PT0gY2xhaW1JZCk7XG4gICAgICBpZiAoY2xhaW0pIHtcbiAgICAgICAgdGhpcy5zZXRDaXRhdGlvbihcbiAgICAgICAgICAnZGVmYXVsdCcsXG4gICAgICAgICAgYENMQUlNICR7Y2xhaW0uY29kZX1gLFxuICAgICAgICAgICdOb3cgcGljayB0aGUgbWFyZ2luIGNsdWUgb3Igd2l0bmVzcyByZWFjdGlvbiB0aGF0IGRpcmVjdGx5IGNvbnRyYWRpY3RzIHRoaXMgc3RhdGVtZW50LidcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVmcmVzaFNlbGVjdGlvblN0eWxlcygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRXZpZGVuY2VDbGljayhldmlkZW5jZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzRXZpZGVuY2VNYXRjaGVkKGV2aWRlbmNlSWQpKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBpbigpO1xuXG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRDbGFpbUlkKSB7XG4gICAgICB0aGlzLmF0dGVtcHRQYWlyKHRoaXMuc2VsZWN0ZWRDbGFpbUlkLCBldmlkZW5jZUlkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnNlbGVjdGVkRXZpZGVuY2VJZCA9IHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkID09PSBldmlkZW5jZUlkID8gbnVsbCA6IGV2aWRlbmNlSWQ7XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkKSB7XG4gICAgICB0aGlzLnNldENpdGF0aW9uKFxuICAgICAgICAnZGVmYXVsdCcsXG4gICAgICAgICdDTFVFIFBJTk5FRCcsXG4gICAgICAgICdOb3cgY2xpY2sgdGhlIGhpZ2hsaWdodGVkIGNsYWltIGluIHRoZSB0ZXN0aW1vbnkgdGhhdCB0aGlzIGNsdWUgY29udHJhZGljdHMuJ1xuICAgICAgKTtcbiAgICB9XG4gICAgdGhpcy5yZWZyZXNoU2VsZWN0aW9uU3R5bGVzKCk7XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRQYWlyKGNsYWltSWQ6IHN0cmluZywgZXZpZGVuY2VJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWF0Y2hlZENsYWltcy5oYXMoY2xhaW1JZCkgfHwgdGhpcy5pc0V2aWRlbmNlTWF0Y2hlZChldmlkZW5jZUlkKSkgcmV0dXJuO1xuXG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENhc2UoKTtcbiAgICBjb25zdCBjbGFpbSA9IGMuY2xhaW1zLmZpbmQoKGNsKSA9PiBjbC5pZCA9PT0gY2xhaW1JZCk7XG4gICAgY29uc3QgZXYgPSBjLmV2aWRlbmNlLmZpbmQoKGUpID0+IGUuaWQgPT09IGV2aWRlbmNlSWQpO1xuICAgIGlmICghY2xhaW0gfHwgIWV2KSByZXR1cm47XG5cbiAgICB0aGlzLmF0dGVtcHRzICs9IDE7XG5cbiAgICBpZiAoY2xhaW0ubWF0Y2hpbmdFdmlkZW5jZUlkID09PSBldi5pZCkge1xuICAgICAgLy8gQ29ycmVjdCBjb250cmFkaWN0aW9uIVxuICAgICAgdGhpcy5jb3JyZWN0Q291bnQgKz0gMTtcbiAgICAgIHRoaXMubWF0Y2hlZENsYWltcy5zZXQoY2xhaW0uaWQsIGV2LmlkKTtcbiAgICAgIHRoaXMuc2VsZWN0ZWRDbGFpbUlkID0gbnVsbDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkID0gbnVsbDtcblxuICAgICAgY29uc3QgdG90YWwgPSBjLmNsYWltcy5sZW5ndGg7XG4gICAgICBjb25zdCBmb3VuZCA9IHRoaXMubWF0Y2hlZENsYWltcy5zaXplO1xuICAgICAgdGhpcy5yZWxpYWJpbGl0eSA9IE1hdGgubWF4KDAsIE1hdGgucm91bmQoKCh0b3RhbCAtIGZvdW5kKSAvIHRvdGFsKSAqIDEwMCkpO1xuICAgICAgdGhpcy5zY29yZSArPSAxNTA7XG5cbiAgICAgIC8vIEFwcGx5IHZlcmlmaWVkIGNsYXNzZXMgJiBjdXN0b20gc2VhbCB0ZXh0XG4gICAgICBjb25zdCBjbGFpbUVsID0gdGhpcy5jbGFpbUVsZW1lbnRzLmdldChjbGFpbS5pZCk7XG4gICAgICBjb25zdCBldkVsID0gdGhpcy5ldmlkZW5jZUVsZW1lbnRzLmdldChldi5pZCk7XG4gICAgICBjbGFpbUVsPy5jbGFzc0xpc3QucmVtb3ZlKCdzZWxlY3RlZCcpO1xuICAgICAgY2xhaW1FbD8uY2xhc3NMaXN0LmFkZCgndmVyaWZpZWQnKTtcbiAgICAgIGlmIChldkVsKSB7XG4gICAgICAgIGV2RWwuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnKTtcbiAgICAgICAgZXZFbC5jbGFzc0xpc3QuYWRkKCd2ZXJpZmllZCcpO1xuICAgICAgICBjb25zdCBsYWJlbCA9IGV2RWwucXVlcnlTZWxlY3RvcignLnNlYWwtbGFiZWwnKTtcbiAgICAgICAgaWYgKGxhYmVsKSBsYWJlbC50ZXh0Q29udGVudCA9IGNsYWltLnNlYWxUZXh0O1xuICAgICAgfVxuXG4gICAgICAvLyBUYWN0aWxlIGpvbHQ6IGFsYXJtICsgc3RhbXAgKyB3b3Jrc3BhY2UgdmlicmF0aW9uICsgcGFwZXIgc2NyYXBzIHNjYXR0ZXJcbiAgICAgIHRoaXMuYXVkaW8ucGxheUFsYXJtKCk7XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlTdGFtcCgpLCAxNDApO1xuICAgICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSBuYXZpZ2F0b3IudmlicmF0ZShbMjUsIDMwLCA0MF0pO1xuXG4gICAgICBjb25zdCBpbXBhY3RSZWN0ID0gZXZFbD8uZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBpeCA9IGltcGFjdFJlY3QgPyBpbXBhY3RSZWN0LmxlZnQgKyBpbXBhY3RSZWN0LndpZHRoICogMC43MiA6IHdpbmRvdy5pbm5lcldpZHRoICogMC43O1xuICAgICAgY29uc3QgaXkgPSBpbXBhY3RSZWN0ID8gaW1wYWN0UmVjdC50b3AgKyBpbXBhY3RSZWN0LmhlaWdodCAqIDAuNSA6IHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlckNvbnRyYWRpY3Rpb25Kb2x0KGl4LCBpeSk7XG4gICAgICB0aGlzLnRyaWdnZXJXb3Jrc3BhY2VKb2x0KCk7XG5cbiAgICAgIHRoaXMuc2V0Q2l0YXRpb24oJ3ZlcmlmaWVkJywgY2xhaW0uc2VhbFRleHQsIGNsYWltLmNpdGF0aW9uVGV4dCk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuXG4gICAgICBpZiAoZm91bmQgPj0gdG90YWwpIHtcbiAgICAgICAgdGhpcy5zYXZlUHJvZ3Jlc3MoKTtcbiAgICAgICAgdGhpcy52ZXJkaWN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB0aGlzLnNob3dDYXNlVmVyZGljdCgpLCAxMTUwKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV3JvbmcgcGFpcmluZyBcdTIwMTQgZ2VudGxlIGZlZWRiYWNrICsgaGVscGZ1bCBsaXRlcmFyeSBoaW50XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlXcm9uZygpO1xuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyV3JvbmdQdWxzZSgpO1xuICAgICAgdGhpcy5zZWxlY3RlZENsYWltSWQgPSBudWxsO1xuICAgICAgdGhpcy5zZWxlY3RlZEV2aWRlbmNlSWQgPSBudWxsO1xuICAgICAgdGhpcy5yZWZyZXNoU2VsZWN0aW9uU3R5bGVzKCk7XG5cbiAgICAgIGNvbnN0IGV2RWwgPSB0aGlzLmV2aWRlbmNlRWxlbWVudHMuZ2V0KGV2LmlkKTtcbiAgICAgIGlmIChldkVsKSB7XG4gICAgICAgIGV2RWwuY2xhc3NMaXN0LnJlbW92ZSgnd3Jvbmctc2hha2UnKTtcbiAgICAgICAgdm9pZCBldkVsLm9mZnNldFdpZHRoO1xuICAgICAgICBldkVsLmNsYXNzTGlzdC5hZGQoJ3dyb25nLXNoYWtlJyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGhpbnRNc2cgPSBldi5pc1JlZEhlcnJpbmcgJiYgZXYucmVkSGVycmluZ0hpbnQgPyBldi5yZWRIZXJyaW5nSGludCA6IGNsYWltLndyb25nSGludDtcbiAgICAgIHRoaXMuc2V0Q2l0YXRpb24oJ2hpbnQnLCAnQ0hFQ0sgQ0xVRScsIGhpbnRNc2cpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlcldvcmtzcGFjZUpvbHQoKTogdm9pZCB7XG4gICAgdGhpcy5kZXNrVWkuY2xhc3NMaXN0LnJlbW92ZSgnd29ya3NwYWNlLWpvbHQnKTtcbiAgICB0aGlzLnBvbHlCb3guY2xhc3NMaXN0LnJlbW92ZSgnYWxhcm0tZmxhc2gnKTtcbiAgICB2b2lkIHRoaXMuZGVza1VpLm9mZnNldFdpZHRoO1xuICAgIHRoaXMuZGVza1VpLmNsYXNzTGlzdC5hZGQoJ3dvcmtzcGFjZS1qb2x0Jyk7XG4gICAgdGhpcy5wb2x5Qm94LmNsYXNzTGlzdC5hZGQoJ2FsYXJtLWZsYXNoJyk7XG5cbiAgICBpZiAodGhpcy5qb2x0VGltZXIgIT09IG51bGwpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5qb2x0VGltZXIpO1xuICAgIHRoaXMuam9sdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5kZXNrVWkuY2xhc3NMaXN0LnJlbW92ZSgnd29ya3NwYWNlLWpvbHQnKTtcbiAgICAgIHRoaXMucG9seUJveC5jbGFzc0xpc3QucmVtb3ZlKCdhbGFybS1mbGFzaCcpO1xuICAgIH0sIDUyMCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dDYXNlVmVyZGljdCgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IGlzRmluYWwgPSB0aGlzLmNhc2VJbmRleCA+PSBDQVNFUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuc2NyZWVuID0gaXNGaW5hbCA/ICdnYW1lb3ZlcicgOiAndmVyZGljdCc7XG4gICAgdGhpcy5hdWRpby5wbGF5Q29tcGxldGUoKTtcblxuICAgIGNvbnN0IGFjY3VyYWN5ID1cbiAgICAgIHRoaXMuYXR0ZW1wdHMgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5jb3JyZWN0Q291bnQgLyB0aGlzLmF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG5cbiAgICB0aGlzLnZlcmRpY3RLaWNrZXIudGV4dENvbnRlbnQgPSBpc0ZpbmFsXG4gICAgICA/ICdBTEwgQ0FTRVMgQ0xPU0VEIC8vIEZJTkFMIERPU1NJRVInXG4gICAgICA6IGAke2MubnVtYmVyTGFiZWx9IFZFUklGSUVEIC8vIFBPTFlHUkFQSCBMT0NLRURgO1xuICAgIHRoaXMudmVyZGljdFRpdGxlLnRleHRDb250ZW50ID0gaXNGaW5hbFxuICAgICAgPyAnSU5WRVNUSUdBVElPTiBDT01QTEVURSdcbiAgICAgIDogYCR7Yy5uYXJyYXRvck5hbWV9OiBVTlJFTElBQkxFYDtcbiAgICB0aGlzLnZlcmRpY3RCaWFzLnRleHRDb250ZW50ID0gYy5iaWFzVHlwZTtcbiAgICB0aGlzLnZlcmRpY3RTdW1tYXJ5LnRleHRDb250ZW50ID0gYy5iaWFzU3VtbWFyeTtcbiAgICB0aGlzLnN0YXRSZWxpYWJpbGl0eS50ZXh0Q29udGVudCA9IGBSRUxJQUJJTElUWTogJHt0aGlzLnJlbGlhYmlsaXR5fSVgO1xuICAgIHRoaXMuc3RhdEFjY3VyYWN5LnRleHRDb250ZW50ID0gYEFDQ1VSQUNZOiAke2FjY3VyYWN5fSVgO1xuICAgIHRoaXMuc3RhdFNjb3JlLnRleHRDb250ZW50ID0gYFRPVEFMIFNDT1JFOiAke3RoaXMuc2NvcmV9YDtcbiAgICB0aGlzLmJ0bk5leHRDYXNlLnRleHRDb250ZW50ID0gaXNGaW5hbCA/ICdQTEFZIEFHQUlOJyA6ICdORVhUIENBU0UnO1xuXG4gICAgdGhpcy52ZXJkaWN0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZUFmdGVyVmVyZGljdCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlSdXN0bGUoKTtcbiAgICB0aGlzLnZlcmRpY3RPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgaWYgKHRoaXMuY2FzZUluZGV4IDwgQ0FTRVMubGVuZ3RoIC0gMSkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4ICsgMSwgdHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgICAgdGhpcy5hdHRlbXB0cyA9IDA7XG4gICAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICAgIHRoaXMubG9hZENhc2UoMCwgZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgc2F2ZVByb2dyZXNzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHVwZGF0ZWRCZXN0ID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIGNvbnN0IHVwZGF0ZWRDbGVhcmVkID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5jYXNlc0NsZWFyZWQsIHRoaXMuY2FzZUluZGV4ICsgMSk7XG4gICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBiZXN0U2NvcmU6IHVwZGF0ZWRCZXN0LFxuICAgICAgY2FzZXNDbGVhcmVkOiB1cGRhdGVkQ2xlYXJlZCxcbiAgICB9O1xuICAgIHRoaXMucmVmcmVzaEJlc3RSZWNvcmRUZXh0KCk7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHNhdmVTdGF0ZSgndW5yZWxpYWJsZV9uYXJyYXRvcl9zYXZlJywgdGhpcy5zYXZlRGF0YSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgc3RvcmFnZSBlcnJvcnMgaW4gcmVzdHJpY3RlZCBwcmV2aWV3c1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2V0Q2l0YXRpb24obW9kZTogJ2RlZmF1bHQnIHwgJ2hpbnQnIHwgJ3ZlcmlmaWVkJywgYmFkZ2U6IHN0cmluZywgdGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5jaXRhdGlvblN0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2hpbnQnLCAndmVyaWZpZWQnKTtcbiAgICBpZiAobW9kZSAhPT0gJ2RlZmF1bHQnKSB0aGlzLmNpdGF0aW9uU3RyaXAuY2xhc3NMaXN0LmFkZChtb2RlKTtcbiAgICB0aGlzLmNpdGF0aW9uQmFkZ2UudGV4dENvbnRlbnQgPSBiYWRnZTtcbiAgICB0aGlzLmNpdGF0aW9uVGV4dC50ZXh0Q29udGVudCA9IHRleHQ7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hTZWxlY3Rpb25TdHlsZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBbaWQsIGVsXSBvZiB0aGlzLmNsYWltRWxlbWVudHMpIHtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaWQgPT09IHRoaXMuc2VsZWN0ZWRDbGFpbUlkKTtcbiAgICB9XG4gICAgZm9yIChjb25zdCBbaWQsIGVsXSBvZiB0aGlzLmV2aWRlbmNlRWxlbWVudHMpIHtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaWQgPT09IHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q2FzZSgpO1xuICAgIGNvbnN0IGZvdW5kID0gdGhpcy5tYXRjaGVkQ2xhaW1zLnNpemU7XG4gICAgY29uc3QgdG90YWwgPSBjLmNsYWltcy5sZW5ndGg7XG5cbiAgICB0aGlzLmh1ZFByb2dyZXNzLnRleHRDb250ZW50ID0gYCR7Zm91bmR9IC8gJHt0b3RhbH0gRkxBR0dFRGA7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IGBTQ09SRSAke3RoaXMuc2NvcmV9YDtcbiAgICB0aGlzLnBvbHlWYWx1ZS50ZXh0Q29udGVudCA9IGAke3RoaXMucmVsaWFiaWxpdHl9JWA7XG5cbiAgICB0aGlzLnBvbHlMZWQuY2xhc3NMaXN0LnJlbW92ZSgnd2FybicsICdkYW5nZXInKTtcbiAgICB0aGlzLnBvbHlWYWx1ZS5jbGFzc0xpc3QucmVtb3ZlKCd3YXJuJywgJ2RhbmdlcicpO1xuXG4gICAgaWYgKHRoaXMucmVsaWFiaWxpdHkgPD0gMzUpIHtcbiAgICAgIHRoaXMucG9seUxlZC5jbGFzc0xpc3QuYWRkKCdkYW5nZXInKTtcbiAgICAgIHRoaXMucG9seVZhbHVlLmNsYXNzTGlzdC5hZGQoJ2RhbmdlcicpO1xuICAgICAgdGhpcy5wb2x5U3RhdHVzLnRleHRDb250ZW50ID0gdGhpcy5yZWxpYWJpbGl0eSA9PT0gMCA/ICdVTlJFTElBQkxFJyA6ICdISUdIIEJJQVMnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5yZWxpYWJpbGl0eSA8PSA3MCkge1xuICAgICAgdGhpcy5wb2x5TGVkLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICAgIHRoaXMucG9seVZhbHVlLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICAgIHRoaXMucG9seVN0YXR1cy50ZXh0Q29udGVudCA9ICdTVVNQRUNUJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wb2x5U3RhdHVzLnRleHRDb250ZW50ID0gJ1JFTElBQkxFPyc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5kRHJvcFRhcmdldCh4OiBudW1iZXIsIHk6IG51bWJlciwgc3JjVHlwZTogJ2NsYWltJyB8ICdldmlkZW5jZScpOiBzdHJpbmcgfCBudWxsIHtcbiAgICBjb25zdCBtYXAgPSBzcmNUeXBlID09PSAnY2xhaW0nID8gdGhpcy5ldmlkZW5jZUVsZW1lbnRzIDogdGhpcy5jbGFpbUVsZW1lbnRzO1xuICAgIGZvciAoY29uc3QgW2lkLCBlbF0gb2YgbWFwKSB7XG4gICAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoeCA+PSByLmxlZnQgLSA4ICYmIHggPD0gci5yaWdodCArIDggJiYgeSA+PSByLnRvcCAtIDggJiYgeSA8PSByLmJvdHRvbSArIDgpIHtcbiAgICAgICAgcmV0dXJuIGlkO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgaGlnaGxpZ2h0RHJvcFRhcmdldCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJEcm9wSGlnaGxpZ2h0cygpO1xuICAgIGlmICghdGhpcy5kcmFnU3RhdGUuc291cmNlVHlwZSkgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldElkID0gdGhpcy5maW5kRHJvcFRhcmdldCh4LCB5LCB0aGlzLmRyYWdTdGF0ZS5zb3VyY2VUeXBlKTtcbiAgICBpZiAoIXRhcmdldElkKSByZXR1cm47XG4gICAgY29uc3QgbWFwID1cbiAgICAgIHRoaXMuZHJhZ1N0YXRlLnNvdXJjZVR5cGUgPT09ICdjbGFpbScgPyB0aGlzLmV2aWRlbmNlRWxlbWVudHMgOiB0aGlzLmNsYWltRWxlbWVudHM7XG4gICAgbWFwLmdldCh0YXJnZXRJZCk/LmNsYXNzTGlzdC5hZGQoJ2Ryb3AtdGFyZ2V0Jyk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRHJvcEhpZ2hsaWdodHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBlbCBvZiB0aGlzLmV2aWRlbmNlRWxlbWVudHMudmFsdWVzKCkpIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ2Ryb3AtdGFyZ2V0Jyk7XG4gICAgZm9yIChjb25zdCBlbCBvZiB0aGlzLmNsYWltRWxlbWVudHMudmFsdWVzKCkpIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ2Ryb3AtdGFyZ2V0Jyk7XG4gIH1cblxuICAvLyBHZW9tZXRyeSBicmlkZ2UgZm9yIERlc2tTY2VuZSByZWQgc3RyaW5nc1xuICBnZXRMaW5rZWRQaW5Db29yZHMoKTogTGlua2VkUGluQ29vcmRzW10ge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykgcmV0dXJuIFtdO1xuICAgIGNvbnN0IGxpc3Q6IExpbmtlZFBpbkNvb3Jkc1tdID0gW107XG4gICAgZm9yIChjb25zdCBbY2xhaW1JZCwgZXZJZF0gb2YgdGhpcy5tYXRjaGVkQ2xhaW1zKSB7XG4gICAgICBjb25zdCBjRWwgPSB0aGlzLmNsYWltRWxlbWVudHMuZ2V0KGNsYWltSWQpO1xuICAgICAgY29uc3QgZUVsID0gdGhpcy5ldmlkZW5jZUVsZW1lbnRzLmdldChldklkKTtcbiAgICAgIGlmICghY0VsIHx8ICFlRWwpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgY3IgPSBjRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBlciA9IGVFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGxpc3QucHVzaCh7XG4gICAgICAgIHgxOiBjci5yaWdodCAtIDgsXG4gICAgICAgIHkxOiBjci50b3AgKyBjci5oZWlnaHQgKiAwLjUsXG4gICAgICAgIHgyOiBlci5sZWZ0ICsgMjIsXG4gICAgICAgIHkyOiBlci50b3AgKyA4LFxuICAgICAgICB2ZXJpZmllZDogdHJ1ZSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4gbGlzdDtcbiAgfVxuXG4gIGdldERyYWdTdHJpbmdTdGF0ZSgpOiBEcmFnU3RyaW5nU3RhdGUge1xuICAgIHJldHVybiB7XG4gICAgICBhY3RpdmU6IHRoaXMuZHJhZ1N0YXRlLmFjdGl2ZSxcbiAgICAgIHgxOiB0aGlzLmRyYWdTdGF0ZS54MSxcbiAgICAgIHkxOiB0aGlzLmRyYWdTdGF0ZS55MSxcbiAgICAgIHgyOiB0aGlzLmRyYWdTdGF0ZS54MixcbiAgICAgIHkyOiB0aGlzLmRyYWdTdGF0ZS55MixcbiAgICAgIGVycm9yRmxhc2g6IHRoaXMuZHJhZ1N0YXRlLmVycm9yRmxhc2gsXG4gICAgfTtcbiAgfVxuXG4gIGdldFJlbGlhYmlsaXR5KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMucmVsaWFiaWxpdHk7XG4gIH1cblxuICBoYW5kbGVHYW1lcGFkQWN0aW9uKGFjdGlvbjogJ2NsYWltTmV4dCcgfCAnZXZOZXh0JyB8ICdjb25maXJtJyB8ICdjYW5jZWwnKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIGFjdGlvbiA9PT0gJ2NvbmZpcm0nKSB7XG4gICAgICB0aGlzLnN0YXJ0SW52ZXN0aWdhdGlvbigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoKHRoaXMuc2NyZWVuID09PSAndmVyZGljdCcgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpICYmIGFjdGlvbiA9PT0gJ2NvbmZpcm0nKSB7XG4gICAgICB0aGlzLmFkdmFuY2VBZnRlclZlcmRpY3QoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG4gICAgY29uc3Qgb3BlbkNsYWltcyA9IGMuY2xhaW1zLmZpbHRlcigoY2wpID0+ICF0aGlzLm1hdGNoZWRDbGFpbXMuaGFzKGNsLmlkKSk7XG4gICAgY29uc3Qgb3BlbkV2ID0gYy5ldmlkZW5jZS5maWx0ZXIoKGV2KSA9PiAhdGhpcy5pc0V2aWRlbmNlTWF0Y2hlZChldi5pZCkpO1xuXG4gICAgaWYgKGFjdGlvbiA9PT0gJ2NsYWltTmV4dCcgJiYgb3BlbkNsYWltcy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCBpZHggPSBvcGVuQ2xhaW1zLmZpbmRJbmRleCgoY2wpID0+IGNsLmlkID09PSB0aGlzLnNlbGVjdGVkQ2xhaW1JZCk7XG4gICAgICB0aGlzLnNlbGVjdGVkQ2xhaW1JZCA9IG9wZW5DbGFpbXNbKGlkeCArIDEpICUgb3BlbkNsYWltcy5sZW5ndGhdLmlkO1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGluKCk7XG4gICAgICB0aGlzLnJlZnJlc2hTZWxlY3Rpb25TdHlsZXMoKTtcbiAgICB9IGVsc2UgaWYgKGFjdGlvbiA9PT0gJ2V2TmV4dCcgJiYgb3BlbkV2Lmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGlkeCA9IG9wZW5Fdi5maW5kSW5kZXgoKGV2KSA9PiBldi5pZCA9PT0gdGhpcy5zZWxlY3RlZEV2aWRlbmNlSWQpO1xuICAgICAgdGhpcy5zZWxlY3RlZEV2aWRlbmNlSWQgPSBvcGVuRXZbKGlkeCArIDEpICUgb3BlbkV2Lmxlbmd0aF0uaWQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQaW4oKTtcbiAgICAgIHRoaXMucmVmcmVzaFNlbGVjdGlvblN0eWxlcygpO1xuICAgIH0gZWxzZSBpZiAoYWN0aW9uID09PSAnY29uZmlybScgJiYgdGhpcy5zZWxlY3RlZENsYWltSWQgJiYgdGhpcy5zZWxlY3RlZEV2aWRlbmNlSWQpIHtcbiAgICAgIHRoaXMuYXR0ZW1wdFBhaXIodGhpcy5zZWxlY3RlZENsYWltSWQsIHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkKTtcbiAgICB9IGVsc2UgaWYgKGFjdGlvbiA9PT0gJ2NhbmNlbCcpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRDbGFpbUlkID0gbnVsbDtcbiAgICAgIHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkID0gbnVsbDtcbiAgICAgIHRoaXMucmVmcmVzaFNlbGVjdGlvblN0eWxlcygpO1xuICAgIH1cbiAgfVxuXG4gIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlKCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgY2FzZUluZGV4OiB0aGlzLmNhc2VJbmRleCxcbiAgICAgIHRvdGFsQ2FzZXM6IENBU0VTLmxlbmd0aCxcbiAgICAgIHJlbGlhYmlsaXR5OiB0aGlzLnJlbGlhYmlsaXR5LFxuICAgICAgbWF0Y2hlZENvdW50OiB0aGlzLm1hdGNoZWRDbGFpbXMuc2l6ZSxcbiAgICAgIHRvdGFsQ29udHJhZGljdGlvbnM6IGMuY2xhaW1zLmxlbmd0aCxcbiAgICAgIGF0dGVtcHRzOiB0aGlzLmF0dGVtcHRzLFxuICAgICAgY29ycmVjdENvdW50OiB0aGlzLmNvcnJlY3RDb3VudCxcbiAgICAgIHNlbGVjdGVkQ2xhaW1JZDogdGhpcy5zZWxlY3RlZENsYWltSWQsXG4gICAgICBzZWxlY3RlZEV2aWRlbmNlSWQ6IHRoaXMuc2VsZWN0ZWRFdmlkZW5jZUlkLFxuICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAgfSxcbiAgICB9O1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmU/LigpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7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
