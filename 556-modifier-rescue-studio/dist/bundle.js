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

  // ../tmp/pf-build-phaser-shim-9fxO0B/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-9fxO0B/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/studio_bgm.mp3",
    snap: "assets/audio/sfx_snap.wav",
    pickup: "assets/audio/sfx_pickup.wav",
    bugged: "assets/audio/sfx_bugged.wav",
    fixed: "assets/audio/sfx_fixed.wav",
    hint: "assets/audio/sfx_hint.wav"
  };
  var StudioAudio = class {
    mgr;
    loadPromise = null;
    ready = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.85,
        muteStorageKey: "modifier_rescue_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async initAndUnlock() {
      this.mgr.unlock();
      if (!this.loadPromise) {
        this.loadPromise = this.mgr.load(TRACKS).then(() => {
          this.ready = true;
        });
      }
      await this.loadPromise;
      if (!this.bgmStarted && !this.mgr.isMuted()) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
    }
    playSfx(key) {
      this.mgr.unlock();
      if (!this.ready) {
        void this.initAndUnlock();
        return;
      }
      const jitter = key === "snap" || key === "pickup" ? 0.08 : 0.02;
      this.mgr.playSfx(key, { jitter });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted && this.ready) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 250 });
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/StoryboardScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var StoryboardScene = class extends import_phaser.default.Scene {
    deskBg;
    stageContainer;
    stageBackdrop;
    actorLayer;
    fxLayer;
    stampContainer;
    maskGraphics;
    stageMask;
    stageRect = { x: 140, y: 70, width: 720, height: 300 };
    currentBackdrop = "stage_street";
    currentVariant = "lvl1_absurd_rain";
    animTime = 0;
    shakeTime = 0;
    stampTimer = 0;
    // Dynamic actor references rebuilt on variant change
    actors = {};
    dynamicGfx;
    confetti = [];
    readyCallback;
    constructor() {
      super("StoryboardScene");
    }
    setOnReady(cb) {
      this.readyCallback = cb;
    }
    preload() {
      this.load.image("studio_desk", "assets/backgrounds/studio_desk.png");
      this.load.image("stage_street", "assets/backgrounds/stage_street.png");
      this.load.image("stage_kitchen", "assets/backgrounds/stage_kitchen.png");
      this.load.image("stage_city", "assets/backgrounds/stage_city.png");
      this.load.image("maya", "assets/sprites/maya.png");
      this.load.image("raincloud", "assets/sprites/raincloud.png");
      this.load.image("dog", "assets/sprites/dog.png");
      this.load.image("pizza", "assets/sprites/pizza.png");
      this.load.image("chef", "assets/sprites/chef.png");
      this.load.image("toast", "assets/sprites/toast.png");
      this.load.image("tourist", "assets/sprites/tourist.png");
      this.load.image("pigeon", "assets/sprites/pigeon.png");
      this.load.image("skyscraper", "assets/sprites/skyscraper.png");
      this.load.image("cat", "assets/sprites/cat.png");
      this.load.image("backpack", "assets/sprites/backpack.png");
    }
    create() {
      this.animTime = 0;
      this.shakeTime = 0;
      this.stampTimer = 0;
      this.confetti = [];
      this.actors = {};
      const w = this.scale.width;
      const h = this.scale.height;
      this.deskBg = this.add.image(w / 2, h / 2, "studio_desk").setOrigin(0.5);
      this.fitCover(this.deskBg, w, h);
      this.stageContainer = this.add.container(w / 2, h * 0.34);
      this.stageBackdrop = this.add.image(0, 0, this.currentBackdrop).setOrigin(0.5);
      this.actorLayer = this.add.container(0, 0);
      this.dynamicGfx = this.add.graphics();
      this.fxLayer = this.add.container(0, 0);
      this.stampContainer = this.add.container(0, 0);
      this.stageContainer.add([
        this.stageBackdrop,
        this.actorLayer,
        this.dynamicGfx,
        this.fxLayer,
        this.stampContainer
      ]);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
      this.updateStageRect({
        x: Math.max(24, (w - Math.min(860, w - 48)) / 2),
        y: Math.max(58, h * 0.1),
        width: Math.min(860, w - 48),
        height: Math.max(160, h * 0.42)
      });
      this.setSceneState("stage_street", "lvl1_absurd_rain");
      this.readyCallback?.();
    }
    handleResize(gameSize) {
      if (!this.deskBg || !this.deskBg.scene) return;
      this.fitCover(this.deskBg, gameSize.width, gameSize.height);
      this.applyStageTransform();
    }
    updateStageRect(rect) {
      if (rect.width < 40 || rect.height < 40) return;
      this.stageRect = { ...rect };
      this.applyStageTransform();
    }
    applyStageTransform() {
      if (!this.stageContainer || !this.stageBackdrop) return;
      const { x, y, width, height } = this.stageRect;
      this.stageContainer.setPosition(x + width / 2, y + height / 2);
      this.stageBackdrop.setPosition(0, 0);
      this.stageBackdrop.setDisplaySize(width, height);
      const contentScale = Math.min(width / 760, height / 330);
      this.actorLayer.setScale(contentScale);
      this.dynamicGfx.setScale(contentScale);
      this.fxLayer.setScale(contentScale);
      this.stampContainer.setScale(contentScale);
    }
    fitCover(img, w, h) {
      const tex = img.texture.getSourceImage();
      if (!tex || !tex.width || !tex.height) return;
      const scale = Math.max(w / tex.width, h / tex.height);
      img.setPosition(w / 2, h / 2);
      img.setScale(scale);
    }
    setSceneState(backdrop, variant) {
      if (!this.stageBackdrop) return;
      this.currentBackdrop = backdrop;
      this.currentVariant = variant;
      this.stageBackdrop.setTexture(backdrop);
      this.applyStageTransform();
      this.buildActorsForVariant(variant);
    }
    triggerStamp(kind, extraText) {
      if (!this.stampContainer) return;
      this.stampContainer.removeAll(true);
      this.stampTimer = kind === "fixed" ? 1.8 : 1.35;
      const isFixed = kind === "fixed";
      const bgColor = isFixed ? 3064940 : 15681391;
      const label = isFixed ? "SCENE FIXED!" : `BUGGED TAKE! ${extraText ?? "-10s"}`;
      const badge = this.add.container(0, -18);
      const bg = this.add.rectangle(0, 0, isFixed ? 340 : 390, 74, bgColor, 0.96);
      bg.setStrokeStyle(6, 1973038);
      const txt = this.add.text(0, 0, label, {
        fontFamily: "Bangers, sans-serif",
        fontSize: "42px",
        color: "#ffffff",
        stroke: "#1e1b2e",
        strokeThickness: 6,
        letterSpacing: 2
      }).setOrigin(0.5);
      badge.add([bg, txt]);
      badge.setAngle(isFixed ? -6 : 7);
      badge.setScale(2.1);
      badge.setAlpha(0);
      this.stampContainer.add(badge);
      this.tweens.add({
        targets: badge,
        scale: 1,
        alpha: 1,
        duration: 180,
        ease: "Back.easeOut"
      });
      if (isFixed) {
        this.spawnConfetti();
      } else {
        this.shakeTime = 0.36;
      }
    }
    spawnConfetti() {
      const colors = [16758531, 15681391, 3064940, 3835647, 16777215];
      for (let i = 0; i < 34; i++) {
        const rect = this.add.rectangle(
          import_phaser.default.Math.Between(-90, 90),
          import_phaser.default.Math.Between(-40, 20),
          import_phaser.default.Math.Between(8, 14),
          import_phaser.default.Math.Between(6, 10),
          colors[i % colors.length]
        );
        rect.setStrokeStyle(1.5, 1973038);
        this.fxLayer.add(rect);
        this.confetti.push({
          gfx: rect,
          vx: import_phaser.default.Math.Between(-280, 280),
          vy: import_phaser.default.Math.Between(-290, -90),
          vr: import_phaser.default.Math.Between(-360, 360),
          life: import_phaser.default.Math.FloatBetween(1.1, 1.8)
        });
      }
    }
    addSprite(key, x, y, targetHeight) {
      const sp = this.add.image(x, y, key).setOrigin(0.5, 1);
      const src = sp.texture.getSourceImage();
      const scale = src && src.height > 0 ? targetHeight / src.height : 0.5;
      sp.setScale(scale);
      this.actorLayer.add(sp);
      return sp;
    }
    buildActorsForVariant(variant) {
      this.actorLayer.removeAll(true);
      this.dynamicGfx.clear();
      this.actors = {};
      const floorY = 122;
      switch (variant) {
        case "lvl1_absurd_rain": {
          this.actors.maya = this.addSprite("maya", -170, floorY, 210);
          const cloud = this.addSprite("raincloud", 60, floorY - 38, 130);
          cloud.setOrigin(0.5, 0.5);
          this.actors.cloud = cloud;
          break;
        }
        case "lvl1_absurd_shoes": {
          this.actors.maya = this.addSprite("maya", -180, floorY, 205);
          const cloud = this.addSprite("raincloud", 70, -78, 120);
          cloud.setOrigin(0.5, 0.5);
          this.actors.cloud = cloud;
          break;
        }
        case "lvl1_fixed": {
          this.actors.maya = this.addSprite("maya", -40, floorY, 215);
          const cloud = this.addSprite("raincloud", -20, -86, 118);
          cloud.setOrigin(0.5, 0.5);
          this.actors.cloud = cloud;
          break;
        }
        case "lvl2_absurd_dog":
        case "lvl2_absurd_leo":
        case "lvl2_fixed": {
          this.actors.leo = this.addSprite("tourist", -185, floorY, 215);
          this.actors.dog = this.addSprite("dog", 10, floorY, 135);
          const pizza = this.addSprite("pizza", 180, floorY - 8, 95);
          pizza.setOrigin(0.5, 0.5);
          this.actors.pizza = pizza;
          break;
        }
        case "lvl3_absurd_chef": {
          const chef = this.addSprite("chef", -80, floorY, 225);
          chef.setTint(4866880);
          this.actors.chef = chef;
          const toast = this.addSprite("toast", 135, floorY - 24, 115);
          toast.setOrigin(0.5, 0.5);
          this.actors.toast = toast;
          break;
        }
        case "lvl3_absurd_trash": {
          this.actors.chef = this.addSprite("chef", -155, floorY, 215);
          const toast = this.addSprite("toast", 15, floorY - 20, 108);
          toast.setOrigin(0.5, 0.5);
          this.actors.toast = toast;
          break;
        }
        case "lvl3_fixed": {
          this.actors.chef = this.addSprite("chef", -115, floorY, 220);
          const toast = this.addSprite("toast", 45, floorY - 72, 95);
          toast.setOrigin(0.5, 0.5);
          toast.setTint(4864820);
          this.actors.toast = toast;
          break;
        }
        case "lvl4_absurd_building": {
          const tower = this.addSprite("skyscraper", 40, floorY - 12, 220);
          tower.setOrigin(0.5, 0.5);
          this.actors.tower = tower;
          const pigeon = this.addSprite("pigeon", -185, floorY, 105);
          this.actors.pigeon = pigeon;
          break;
        }
        case "lvl4_fixed": {
          const tower = this.addSprite("skyscraper", 120, floorY + 8, 255);
          this.actors.tower = tower;
          const pigeon = this.addSprite("pigeon", -120, -25, 110);
          pigeon.setOrigin(0.5, 0.5);
          this.actors.pigeon = pigeon;
          break;
        }
        case "lvl5_absurd_maya":
        case "lvl5_fixed": {
          this.actors.maya = this.addSprite("maya", -110, floorY, 215);
          this.actors.cat = this.addSprite("cat", 125, floorY, 118);
          break;
        }
        case "lvl6_absurd_backpack": {
          this.actors.maya = this.addSprite("maya", -195, floorY, 205);
          const bag = this.addSprite("backpack", 50, floorY - 46, 128);
          bag.setOrigin(0.5, 0.5);
          this.actors.backpack = bag;
          break;
        }
        case "lvl6_absurd_sidewalk": {
          this.actors.maya = this.addSprite("maya", -170, floorY, 205);
          break;
        }
        case "lvl6_fixed": {
          this.actors.maya = this.addSprite("maya", -30, floorY, 215);
          break;
        }
        case "lvl7_absurd_tourist":
        case "lvl7_absurd_pizza":
        case "lvl7_fixed": {
          this.actors.chef = this.addSprite("chef", -160, floorY, 220);
          const pizza = this.addSprite("pizza", 0, floorY - 46, 98);
          pizza.setOrigin(0.5, 0.5);
          this.actors.pizza = pizza;
          const tourist = this.addSprite("tourist", 175, floorY, 210);
          tourist.setFlipX(true);
          this.actors.tourist = tourist;
          break;
        }
      }
    }
    stepSimulation(dt) {
      this.animTime += dt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const mag = this.shakeTime / 0.36 * 9;
        this.stageContainer.x = this.stageRect.x + this.stageRect.width / 2 + Math.sin(this.animTime * 60) * mag;
        this.stageContainer.y = this.stageRect.y + this.stageRect.height / 2 + Math.cos(this.animTime * 52) * mag * 0.6;
      } else if (this.stageContainer) {
        this.stageContainer.x = this.stageRect.x + this.stageRect.width / 2;
        this.stageContainer.y = this.stageRect.y + this.stageRect.height / 2;
      }
      if (this.stampTimer > 0) {
        this.stampTimer -= dt;
        if (this.stampTimer <= 0 && this.stampContainer) {
          this.stampContainer.removeAll(true);
        }
      }
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.life -= dt;
        c.vy += 480 * dt;
        c.gfx.x += c.vx * dt;
        c.gfx.y += c.vy * dt;
        c.gfx.angle += c.vr * dt;
        if (c.life <= 0) {
          c.gfx.destroy();
          this.confetti.splice(i, 1);
        }
      }
      this.animateCurrentVariant();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    drawCartoonSneaker(g, x, y, angle) {
      g.save();
      g.translateCanvas(x, y);
      g.rotateCanvas(angle);
      g.lineStyle(3, 1973038, 1);
      g.fillStyle(3835647, 1);
      g.fillRoundedRect(-18, -10, 38, 18, 8);
      g.strokeRoundedRect(-18, -10, 38, 18, 8);
      g.fillStyle(16777215, 1);
      g.fillRect(-18, 4, 38, 5);
      g.strokeRect(-18, 4, 38, 5);
      g.restore();
    }
    drawCheeseDrapes(g, cx, cy, width, t) {
      g.lineStyle(3, 1973038, 1);
      g.fillStyle(16763187, 0.96);
      const half = width / 2;
      g.fillRoundedRect(cx - half, cy - 8, width, 24, 12);
      g.strokeRoundedRect(cx - half, cy - 8, width, 24, 12);
      for (let i = 0; i < 4; i++) {
        const dx = cx - half + 16 + i * ((width - 32) / 3);
        const dripLen = 20 + Math.sin(t * 4.2 + i * 1.5) * 9 + i % 2 * 12;
        g.fillRoundedRect(dx - 7, cy + 6, 14, dripLen, 7);
        g.strokeRoundedRect(dx - 7, cy + 6, 14, dripLen, 7);
      }
      g.fillStyle(16773544, 0.85);
      g.fillRoundedRect(cx - half + 10, cy - 3, width * 0.45, 6, 3);
      const dropY = cy + 32 + t * 50 % 34;
      g.lineStyle(2.5, 1973038, 1);
      g.fillStyle(16763187, 1);
      g.fillCircle(cx + 12, dropY, 6);
      g.strokeCircle(cx + 12, dropY, 6);
    }
    drawSmokePuffs(g, cx, baseY, t) {
      for (let i = 0; i < 4; i++) {
        const phase = (t * 0.9 + i * 0.25) % 1;
        const px = cx + Math.sin(t * 3 + i * 2) * 20;
        const py = baseY - phase * 95;
        const r = 10 + phase * 18;
        g.fillStyle(4935255, (1 - phase) * 0.72);
        g.fillCircle(px, py, r);
        g.lineStyle(2, 1973038, (1 - phase) * 0.55);
        g.strokeCircle(px, py, r);
      }
    }
    drawChefHat(g, cx, cy, scale) {
      g.lineStyle(3.5, 1973038, 1);
      g.fillStyle(16777215, 1);
      g.fillCircle(cx - 18 * scale, cy - 26 * scale, 18 * scale);
      g.fillCircle(cx + 18 * scale, cy - 26 * scale, 18 * scale);
      g.fillCircle(cx, cy - 34 * scale, 22 * scale);
      g.strokeCircle(cx - 18 * scale, cy - 26 * scale, 18 * scale);
      g.strokeCircle(cx + 18 * scale, cy - 26 * scale, 18 * scale);
      g.strokeCircle(cx, cy - 34 * scale, 22 * scale);
      g.fillRect(cx - 22 * scale, cy - 16 * scale, 44 * scale, 22 * scale);
      g.strokeRect(cx - 22 * scale, cy - 16 * scale, 44 * scale, 22 * scale);
    }
    drawTrashCan(g, cx, floorY, charred) {
      g.lineStyle(3.5, 1973038, 1);
      g.fillStyle(charred ? 3881016 : 9279918, 1);
      g.fillRoundedRect(cx - 34, floorY - 76, 68, 76, 6);
      g.strokeRoundedRect(cx - 34, floorY - 76, 68, 76, 6);
      for (const dx of [-16, 0, 16]) {
        g.lineBetween(cx + dx, floorY - 64, cx + dx, floorY - 10);
      }
      g.fillStyle(charred ? 2762535 : 11384253, 1);
      g.fillRoundedRect(cx - 40, floorY - 86, 80, 14, 5);
      g.strokeRoundedRect(cx - 40, floorY - 86, 80, 14, 5);
    }
    animateCurrentVariant() {
      if (!this.dynamicGfx) return;
      const g = this.dynamicGfx;
      g.clear();
      const t = this.animTime;
      const floorY = 122;
      switch (this.currentVariant) {
        case "lvl1_absurd_rain": {
          const cloud = this.actors.cloud;
          const maya = this.actors.maya;
          if (cloud) {
            const walkX = Math.sin(t * 1.4) * 75 + 55;
            const bob = Math.abs(Math.sin(t * 5.2)) * -12;
            cloud.setPosition(walkX, floorY - 86 + bob);
            const stride = Math.sin(t * 5.2) * 24;
            g.lineStyle(5, 1973038, 1);
            g.lineBetween(walkX - 18, floorY - 40 + bob, walkX - 18 + stride, floorY - 8);
            g.lineBetween(walkX + 18, floorY - 40 + bob, walkX + 18 - stride, floorY - 8);
            this.drawCartoonSneaker(g, walkX - 14 + stride, floorY - 6, Math.sin(t * 5.2) * 0.25);
            this.drawCartoonSneaker(g, walkX + 22 - stride, floorY - 6, -Math.sin(t * 5.2) * 0.25);
          }
          if (maya) {
            maya.setAngle(Math.sin(t * 2.4) * 2.5);
          }
          break;
        }
        case "lvl1_absurd_shoes": {
          const cloud = this.actors.cloud;
          if (cloud) {
            cloud.setPosition(60 + Math.sin(t * 1.2) * 30, -82 + Math.sin(t * 2.5) * 6);
          }
          const walkX = Math.sin(t * 1.6) * 85 + 65;
          const stepA = Math.sin(t * 6) * 24;
          const liftA = Math.max(0, Math.cos(t * 6)) * -18;
          const liftB = Math.max(0, -Math.cos(t * 6)) * -18;
          this.drawCartoonSneaker(g, walkX - 18 + stepA, floorY - 12 + liftA, Math.sin(t * 6) * 0.25);
          this.drawCartoonSneaker(g, walkX + 18 - stepA, floorY - 12 + liftB, -Math.sin(t * 6) * 0.25);
          break;
        }
        case "lvl1_fixed": {
          const maya = this.actors.maya;
          const cloud = this.actors.cloud;
          const walkX = Math.sin(t * 1.2) * 90;
          if (maya) {
            maya.setPosition(walkX, floorY + Math.abs(Math.sin(t * 5.5)) * -9);
            maya.setAngle(Math.sin(t * 5.5) * 3.5);
          }
          if (cloud) {
            cloud.setPosition(walkX + 12, -88 + Math.sin(t * 2.4) * 5);
          }
          g.fillStyle(3835647, 0.85);
          for (let i = 0; i < 8; i++) {
            const rx = walkX - 55 + i * 16;
            const ry = -45 + (t * 170 + i * 28) % 165;
            g.fillEllipse(rx, ry, 5, 11);
          }
          break;
        }
        case "lvl2_absurd_dog": {
          const dog = this.actors.dog;
          if (dog) {
            const bounce = Math.sin(t * 4) * 3;
            dog.setY(floorY + bounce);
            this.drawCheeseDrapes(g, dog.x - 10, floorY - 94 + bounce, 108, t);
          }
          break;
        }
        case "lvl2_absurd_leo": {
          const leo = this.actors.leo;
          if (leo) {
            const wobble = Math.sin(t * 5) * 3;
            leo.setAngle(wobble);
            this.drawCheeseDrapes(g, leo.x, floorY - 165, 86, t);
          }
          break;
        }
        case "lvl2_fixed": {
          const dog = this.actors.dog;
          const pizza = this.actors.pizza;
          if (dog) {
            dog.setPosition(48 + Math.sin(t * 3.5) * 8, floorY + Math.abs(Math.sin(t * 6)) * -6);
          }
          if (pizza) {
            pizza.setY(floorY - 14 + Math.sin(t * 3) * 3);
            g.lineStyle(3, 16777215, 0.85);
            for (let i = -1; i <= 1; i++) {
              const sx = pizza.x + i * 18;
              const sy = pizza.y - 42 - (t * 28 + (i + 1) * 12) % 28;
              g.lineBetween(sx, sy, sx + Math.sin(t * 5 + i) * 5, sy - 16);
            }
          }
          break;
        }
        case "lvl3_absurd_chef": {
          const chef = this.actors.chef;
          const toast = this.actors.toast;
          if (chef) {
            chef.setAngle(Math.sin(t * 7) * 4);
            this.drawSmokePuffs(g, chef.x, floorY - 170, t);
          }
          if (toast) {
            toast.setY(floorY - 34 + Math.sin(t * 4) * 6);
          }
          break;
        }
        case "lvl3_absurd_trash": {
          this.drawTrashCan(g, 165, floorY, true);
          this.drawSmokePuffs(g, 165, floorY - 82, t);
          const toast = this.actors.toast;
          if (toast) toast.setY(floorY - 36 + Math.sin(t * 4) * 5);
          break;
        }
        case "lvl3_fixed": {
          this.drawTrashCan(g, 165, floorY, false);
          const toast = this.actors.toast;
          if (toast) {
            const arc = t * 0.85 % 1;
            const tx = import_phaser.default.Math.Linear(-20, 165, arc);
            const ty = floorY - 88 - Math.sin(arc * Math.PI) * 75 + arc * 26;
            toast.setPosition(tx, ty);
            toast.setAngle(arc * 360);
            this.drawSmokePuffs(g, tx, ty - 22, t);
          }
          break;
        }
        case "lvl4_absurd_building": {
          const tower = this.actors.tower;
          const pigeon = this.actors.pigeon;
          if (tower) {
            const hoverY = -12 + Math.sin(t * 4.5) * 26;
            const hoverX = 45 + Math.sin(t * 1.5) * 40;
            tower.setPosition(hoverX, hoverY);
            tower.setAngle(Math.sin(t * 3.5) * 7);
            const flap = Math.sin(t * 11) * 34;
            for (const dir of [-1, 1]) {
              const rootX = hoverX + dir * 24;
              const rootY = hoverY - 8;
              g.lineStyle(3.5, 1973038, 1);
              g.fillStyle(9806776, 1);
              g.beginPath();
              g.moveTo(rootX, rootY - 12);
              g.lineTo(rootX + dir * 118, rootY - 54 + flap);
              g.lineTo(rootX + dir * 104, rootY - 18 + flap * 0.75);
              g.lineTo(rootX + dir * 110, rootY + 2 + flap * 0.6);
              g.lineTo(rootX + dir * 82, rootY + 20 + flap * 0.45);
              g.lineTo(rootX, rootY + 18);
              g.closePath();
              g.fillPath();
              g.strokePath();
              g.fillStyle(5397872, 0.9);
              g.fillCircle(rootX + dir * 48, rootY - 10 + flap * 0.35, 6);
              g.fillCircle(rootX + dir * 74, rootY - 22 + flap * 0.55, 5);
              g.fillCircle(rootX + dir * 68, rootY + 2 + flap * 0.4, 5);
            }
          }
          if (pigeon) {
            pigeon.setY(floorY + Math.abs(Math.sin(t * 5)) * -5);
          }
          break;
        }
        case "lvl4_fixed": {
          const pigeon = this.actors.pigeon;
          if (pigeon) {
            const px = t * 140 % 580 - 290;
            const py = -45 + Math.sin(t * 7) * 18;
            pigeon.setPosition(px, py);
            pigeon.setAngle(Math.sin(t * 7) * 8);
            g.lineStyle(3, 16777215, 0.8);
            g.lineBetween(px - 62, py - 8, px - 102, py - 8);
            g.lineBetween(px - 56, py + 10, px - 92, py + 10);
          }
          break;
        }
        case "lvl5_absurd_maya": {
          const maya = this.actors.maya;
          const cat = this.actors.cat;
          if (maya) {
            const bob = Math.sin(t * 4) * 3;
            maya.setY(floorY + bob);
            const nx = maya.x + 2;
            const ny = floorY - 126 + bob;
            g.lineStyle(3.5, 1973038, 1);
            g.fillStyle(15681391, 1);
            g.fillRoundedRect(nx - 26, ny - 6, 52, 13, 6);
            g.strokeRoundedRect(nx - 26, ny - 6, 52, 13, 6);
            const swing = Math.sin(t * 10) * 5;
            g.fillStyle(16758531, 1);
            g.fillCircle(nx + swing, ny + 14, 9);
            g.strokeCircle(nx + swing, ny + 14, 9);
          }
          if (cat) {
            cat.setAngle(Math.sin(t * 3) * 3);
          }
          break;
        }
        case "lvl5_fixed": {
          const maya = this.actors.maya;
          const cat = this.actors.cat;
          if (maya) maya.setY(floorY + Math.abs(Math.sin(t * 4)) * -4);
          if (cat) {
            const bob = Math.abs(Math.sin(t * 5)) * -5;
            cat.setY(floorY + bob);
            const cx = cat.x + 16;
            const cy = floorY - 62 + bob;
            g.lineStyle(2.5, 1973038, 1);
            g.fillStyle(15681391, 1);
            g.fillRoundedRect(cx - 18, cy - 4, 36, 9, 4);
            g.strokeRoundedRect(cx - 18, cy - 4, 36, 9, 4);
            g.fillStyle(16758531, 1);
            g.fillCircle(cx + 8, cy + 9, 6);
            g.strokeCircle(cx + 8, cy + 9, 6);
          }
          break;
        }
        case "lvl6_absurd_backpack": {
          const bag = this.actors.backpack;
          if (bag) {
            const sx = Math.sin(t * 2.2) * 110 + 60;
            const bounce = Math.abs(Math.sin(t * 10)) * -14;
            bag.setPosition(sx, floorY - 66 + bounce);
            bag.setAngle(12 + Math.sin(t * 10) * 8);
            const stride = Math.sin(t * 10) * 28;
            g.lineStyle(5, 1973038, 1);
            g.lineBetween(sx - 14, floorY - 26 + bounce, sx - 14 + stride, floorY - 8);
            g.lineBetween(sx + 14, floorY - 26 + bounce, sx + 14 - stride, floorY - 8);
            this.drawCartoonSneaker(g, sx - 10 + stride, floorY - 6, Math.sin(t * 10) * 0.35);
            this.drawCartoonSneaker(g, sx + 18 - stride, floorY - 6, -Math.sin(t * 10) * 0.35);
          }
          break;
        }
        case "lvl6_absurd_sidewalk": {
          const sx = Math.sin(t * 2.1) * 90 + 70;
          const bounce = Math.abs(Math.sin(t * 9)) * -12;
          g.lineStyle(3.5, 1973038, 1);
          g.fillStyle(14209733, 1);
          g.fillRoundedRect(sx - 68, floorY - 58 + bounce, 136, 30, 6);
          g.strokeRoundedRect(sx - 68, floorY - 58 + bounce, 136, 30, 6);
          const stride = Math.sin(t * 9) * 26;
          g.lineStyle(5, 1973038, 1);
          g.lineBetween(sx - 20, floorY - 28 + bounce, sx - 20 + stride, floorY - 8);
          g.lineBetween(sx + 20, floorY - 28 + bounce, sx + 20 - stride, floorY - 8);
          this.drawCartoonSneaker(g, sx - 16 + stride, floorY - 6, 0.2);
          this.drawCartoonSneaker(g, sx + 24 - stride, floorY - 6, -0.2);
          break;
        }
        case "lvl6_fixed": {
          const maya = this.actors.maya;
          if (maya) {
            const sx = Math.sin(t * 1.9) * 115;
            maya.setPosition(sx, floorY + Math.abs(Math.sin(t * 9)) * -11);
            maya.setAngle(7 + Math.sin(t * 9) * 5);
            const nx = sx - 78;
            const ny = floorY - 68 + Math.sin(t * 5) * 18;
            g.lineStyle(2.5, 1973038, 1);
            g.fillStyle(3835647, 1);
            g.fillRect(nx - 14, ny - 18, 28, 34);
            g.strokeRect(nx - 14, ny - 18, 28, 34);
          }
          break;
        }
        case "lvl7_absurd_tourist": {
          const tourist = this.actors.tourist;
          if (tourist) {
            const bob = Math.sin(t * 4) * 3;
            tourist.setY(floorY + bob);
            this.drawChefHat(g, tourist.x, floorY - 204 + bob, 1.15);
          }
          break;
        }
        case "lvl7_absurd_pizza": {
          const pizza = this.actors.pizza;
          if (pizza) {
            const bob = Math.sin(t * 4.5) * 5;
            pizza.setY(floorY - 42 + bob);
            this.drawChefHat(g, pizza.x, floorY - 76 + bob, 0.95);
          }
          break;
        }
        case "lvl7_fixed": {
          const chef = this.actors.chef;
          const pizza = this.actors.pizza;
          const tourist = this.actors.tourist;
          if (chef) chef.setY(floorY + Math.abs(Math.sin(t * 4.5)) * -5);
          if (pizza) {
            pizza.setPosition(Math.sin(t * 2.5) * 28, floorY - 58 + Math.sin(t * 5) * 4);
          }
          if (tourist) tourist.setY(floorY + Math.abs(Math.sin(t * 4.5 + 1)) * -5);
          break;
        }
      }
    }
  };

  // src/levels.ts
  function idxOf(tiles, id) {
    return tiles.findIndex((t) => t.id === id);
  }
  var LEVELS = [
    // 1. DANGLING MODIFIER — The Walking Raincloud
    {
      id: 1,
      title: "SCENE 1: THE WALKING RAINCLOUD",
      kind: "dangling",
      backdrop: "stage_street",
      directive: 'Who is "walking to school"? Supply the true subject clause from the tray!',
      initialTiles: [
        { id: "mod", text: "Walking to school,", isModifier: true, locked: true },
        { id: "subj", text: "the rain soaked Maya's shoes", isSubjectSlot: true }
      ],
      supplyOptions: [
        {
          id: "rain",
          text: "the rain soaked Maya's shoes",
          isCorrect: false,
          sceneVariant: "lvl1_absurd_rain",
          literalCaption: "LITERAL ENGINE: A grumpy raincloud walks to school in sneakers!",
          diagnosis: '"Walking to school" is right next to "the rain," so the engine thinks the raincloud is walking!'
        },
        {
          id: "maya",
          text: "Maya got her shoes soaked by the rain",
          isCorrect: true,
          sceneVariant: "lvl1_fixed",
          literalCaption: "LITERAL ENGINE: Maya walks to school while rain falls from above!",
          diagnosis: 'Nailed it! Putting Maya right after "Walking to school," fixes the dangling modifier.'
        },
        {
          id: "shoes",
          text: "Maya's shoes were soaked by the rain",
          isCorrect: false,
          sceneVariant: "lvl1_absurd_shoes",
          literalCaption: "LITERAL ENGINE: Empty blue sneakers march to school all by themselves!",
          diagnosis: `Watch out! "Maya's shoes" is right after "Walking to school," so the shoes are walking solo!`
        }
      ],
      hintText: "Ask yourself: WHO was walking to school? Pick the clause that starts with that person!",
      fixedExplanation: 'Maya is now the subject immediately following "Walking to school,"!',
      evaluate(_tiles, selectedSupplyId) {
        const choice = this.supplyOptions.find((o) => o.id === selectedSupplyId) ?? this.supplyOptions[0];
        return {
          isFixed: choice.isCorrect,
          sceneVariant: choice.sceneVariant,
          literalCaption: choice.literalCaption,
          diagnosis: choice.diagnosis,
          highlightTileId: "subj"
        };
      },
      getSolution: () => ({ tileOrder: ["mod", "subj"], supplyId: "maya" })
    },
    // 2. MISPLACED MODIFIER — Cheesy Situation
    {
      id: 2,
      title: "SCENE 2: CHEESY SITUATION",
      kind: "misplaced",
      backdrop: "stage_kitchen",
      directive: "Drag or tap to move the modifier right next to what is actually covered in cheese!",
      initialTiles: [
        { id: "leo", text: "Leo" },
        { id: "dog", text: "fed his dog" },
        { id: "mod", text: "covered in melted cheese", isModifier: true },
        { id: "pizza", text: "a slice of pizza" }
      ],
      hintText: 'Is the dog covered in melted cheese, or is the pizza? Move the yellow phrase right after "a slice of pizza"!',
      fixedExplanation: 'Moving "covered in melted cheese" next to "a slice of pizza" saves the dog from a cheese bath!',
      evaluate(tiles) {
        const modIdx = idxOf(tiles, "mod");
        const pizzaIdx = idxOf(tiles, "pizza");
        const dogIdx = idxOf(tiles, "dog");
        const leoIdx = idxOf(tiles, "leo");
        if (leoIdx === 0 && dogIdx === 1 && pizzaIdx === 2 && modIdx === 3) {
          return {
            isFixed: true,
            sceneVariant: "lvl2_fixed",
            literalCaption: "LITERAL ENGINE: Leo serves his happy dog a gooey cheesy pizza slice!",
            diagnosis: "Deliciously clear! The cheese is finally on the pizza, not the pup.",
            highlightTileId: "mod"
          };
        }
        if (modIdx === leoIdx + 1 || modIdx === 0) {
          return {
            isFixed: false,
            sceneVariant: "lvl2_absurd_leo",
            literalCaption: "LITERAL ENGINE: Leo himself is completely drenched in melted cheese!",
            diagnosis: 'Now "covered in melted cheese" sits next to Leo\u2014so Leo gets the cheese shower!',
            highlightTileId: "mod"
          };
        }
        if (modIdx === dogIdx + 1) {
          return {
            isFixed: false,
            sceneVariant: "lvl2_absurd_dog",
            literalCaption: "LITERAL ENGINE: The poor dog is draped in dripping melted cheese!",
            diagnosis: '"covered in melted cheese" is sitting right after "his dog" instead of "a slice of pizza"!',
            highlightTileId: "mod"
          };
        }
        return {
          isFixed: false,
          sceneVariant: "lvl2_absurd_dog",
          literalCaption: 'LITERAL ENGINE: Scrambled take! Keep "Leo fed his dog a slice of pizza" in order.',
          diagnosis: 'Keep the main sentence "Leo fed his dog a slice of pizza" in order, with the modifier at the end.',
          highlightTileId: "mod"
        };
      },
      getSolution: () => ({ tileOrder: ["leo", "dog", "pizza", "mod"], supplyId: null })
    },
    // 3. DANGLING MODIFIER — The Charred Chef
    {
      id: 3,
      title: "SCENE 3: THE CHARRED CHEF",
      kind: "dangling",
      backdrop: "stage_kitchen",
      directive: 'What was "burnt to a crisp"? Supply the true subject clause from the tray!',
      initialTiles: [
        { id: "mod", text: "Burnt to a crisp,", isModifier: true, locked: true },
        { id: "subj", text: "the chef tossed the toast in the trash", isSubjectSlot: true }
      ],
      supplyOptions: [
        {
          id: "chef",
          text: "the chef tossed the toast in the trash",
          isCorrect: false,
          sceneVariant: "lvl3_absurd_chef",
          literalCaption: "LITERAL ENGINE: A smoking, charred chef holds a spotless piece of toast!",
          diagnosis: '"Burnt to a crisp" modifies "the chef" right next to it\u2014poor chef!'
        },
        {
          id: "trash",
          text: "the trash can swallowed the toast",
          isCorrect: false,
          sceneVariant: "lvl3_absurd_trash",
          literalCaption: "LITERAL ENGINE: A charred, smoking trash can gulps down fresh toast!",
          diagnosis: 'Putting "the trash can" right after "Burnt to a crisp," makes the trash can burnt!'
        },
        {
          id: "toast",
          text: "the toast was tossed in the trash by the chef",
          isCorrect: true,
          sceneVariant: "lvl3_fixed",
          literalCaption: "LITERAL ENGINE: The clean chef tosses the burnt smoking toast into the bin!",
          diagnosis: 'Spot on! "the toast" now immediately follows "Burnt to a crisp,".'
        }
      ],
      hintText: "Only ONE thing in this kitchen was burnt to a crisp. Choose the clause that begins with that noun!",
      fixedExplanation: 'Starting the main clause with "the toast" connects "Burnt to a crisp," to the right subject!',
      evaluate(_tiles, selectedSupplyId) {
        const choice = this.supplyOptions.find((o) => o.id === selectedSupplyId) ?? this.supplyOptions[0];
        return {
          isFixed: choice.isCorrect,
          sceneVariant: choice.sceneVariant,
          literalCaption: choice.literalCaption,
          diagnosis: choice.diagnosis,
          highlightTileId: "subj"
        };
      },
      getSolution: () => ({ tileOrder: ["mod", "subj"], supplyId: "toast" })
    },
    // 4. MISPLACED MODIFIER — Flying Skyscrapers
    {
      id: 4,
      title: "SCENE 4: FLYING SKYSCRAPERS",
      kind: "misplaced",
      backdrop: "stage_city",
      directive: "Drag or tap to place the wing modifier next to the creature that actually has wings!",
      initialTiles: [
        { id: "pigeon", text: "A pigeon" },
        { id: "flew", text: "flew past" },
        { id: "tower", text: "the tall skyscraper" },
        { id: "mod", text: "with speckled gray wings", isModifier: true }
      ],
      hintText: `Skyscrapers don't have feathers! Move "with speckled gray wings" right next to "A pigeon".`,
      fixedExplanation: 'Placing "with speckled gray wings" right next to "A pigeon" keeps the skyscraper firmly on the ground!',
      evaluate(tiles) {
        const pIdx = idxOf(tiles, "pigeon");
        const fIdx = idxOf(tiles, "flew");
        const tIdx = idxOf(tiles, "tower");
        const mIdx = idxOf(tiles, "mod");
        const validOrderA = pIdx === 0 && mIdx === 1 && fIdx === 2 && tIdx === 3;
        const validOrderB = mIdx === 0 && pIdx === 1 && fIdx === 2 && tIdx === 3;
        if (validOrderA || validOrderB) {
          return {
            isFixed: true,
            sceneVariant: "lvl4_fixed",
            literalCaption: "LITERAL ENGINE: A speckled-wing pigeon glides smoothly past the skyscraper!",
            diagnosis: "Clear skies! The wings belong to the pigeon again.",
            highlightTileId: "mod"
          };
        }
        if (mIdx === tIdx + 1) {
          return {
            isFixed: false,
            sceneVariant: "lvl4_absurd_building",
            literalCaption: "LITERAL ENGINE: The tall skyscraper sprouts giant flapping pigeon wings!",
            diagnosis: '"with speckled gray wings" sits right after "the tall skyscraper"\u2014so the building took flight!',
            highlightTileId: "mod"
          };
        }
        return {
          isFixed: false,
          sceneVariant: "lvl4_absurd_building",
          literalCaption: 'LITERAL ENGINE: Scrambled script! Put the wing phrase right next to "A pigeon".',
          diagnosis: 'Try "A pigeon with speckled gray wings flew past the tall skyscraper."',
          highlightTileId: "mod"
        };
      },
      getSolution: () => ({ tileOrder: ["pigeon", "mod", "flew", "tower"], supplyId: null })
    },
    // 5. MISPLACED MODIFIER — The Collar Mix-Up
    {
      id: 5,
      title: "SCENE 5: THE COLLAR MIX-UP",
      kind: "misplaced",
      backdrop: "stage_street",
      directive: "Who is wearing a tiny red collar? Move the modifier to the right spot!",
      initialTiles: [
        { id: "mod", text: "wearing a tiny red collar", isModifier: true },
        { id: "maya", text: "Maya" },
        { id: "searched", text: "searched the street for" },
        { id: "cat", text: "her lost cat" }
      ],
      hintText: 'Right now "wearing a tiny red collar" sits next to Maya! Move it right after "her lost cat".',
      fixedExplanation: 'Putting "wearing a tiny red collar" after "her lost cat" puts the collar back on the tabby!',
      evaluate(tiles) {
        const mIdx = idxOf(tiles, "mod");
        const mayaIdx = idxOf(tiles, "maya");
        const sIdx = idxOf(tiles, "searched");
        const catIdx = idxOf(tiles, "cat");
        if (mayaIdx === 0 && sIdx === 1 && catIdx === 2 && mIdx === 3) {
          return {
            isFixed: true,
            sceneVariant: "lvl5_fixed",
            literalCaption: "LITERAL ENGINE: Maya spots her lost tabby cat wearing a cute red collar!",
            diagnosis: "Purr-fect! Now the cat is wearing the tiny red collar, not Maya.",
            highlightTileId: "mod"
          };
        }
        if (mIdx === 0 || mIdx === mayaIdx + 1) {
          return {
            isFixed: false,
            sceneVariant: "lvl5_absurd_maya",
            literalCaption: "LITERAL ENGINE: Maya is wearing a giant jingling red cat collar!",
            diagnosis: '"wearing a tiny red collar" is next to Maya, so the studio put the collar on her!',
            highlightTileId: "mod"
          };
        }
        return {
          isFixed: false,
          sceneVariant: "lvl5_absurd_maya",
          literalCaption: 'LITERAL ENGINE: Mixed-up tiles! Keep "Maya searched the street for her lost cat" in order.',
          diagnosis: 'Place "wearing a tiny red collar" at the very end, right after "her lost cat".',
          highlightTileId: "mod"
        };
      },
      getSolution: () => ({ tileOrder: ["maya", "searched", "cat", "mod"], supplyId: null })
    },
    // 6. DANGLING MODIFIER — Speeding Backpack
    {
      id: 6,
      title: "SCENE 6: SPEEDING BACKPACK",
      kind: "dangling",
      backdrop: "stage_street",
      directive: 'Who is "rushing to catch the bus"? Supply the true subject clause from the tray!',
      initialTiles: [
        { id: "mod", text: "Rushing to catch the bus,", isModifier: true, locked: true },
        { id: "subj", text: "the backpack spilled notebooks onto the sidewalk", isSubjectSlot: true }
      ],
      supplyOptions: [
        {
          id: "backpack",
          text: "the backpack spilled notebooks onto the sidewalk",
          isCorrect: false,
          sceneVariant: "lvl6_absurd_backpack",
          literalCaption: "LITERAL ENGINE: A purple backpack sprints down the sidewalk on tiny legs!",
          diagnosis: 'Because "the backpack" follows "Rushing to catch the bus," the backpack is doing the sprinting!'
        },
        {
          id: "sidewalk",
          text: "the sidewalk tripped Maya's sneakers",
          isCorrect: false,
          sceneVariant: "lvl6_absurd_sidewalk",
          literalCaption: "LITERAL ENGINE: A concrete sidewalk slab grows legs and runs for the bus!",
          diagnosis: 'Uh-oh! Now "the sidewalk" is rushing to catch the bus!'
        },
        {
          id: "maya",
          text: "Maya spilled notebooks from her backpack",
          isCorrect: true,
          sceneVariant: "lvl6_fixed",
          literalCaption: "LITERAL ENGINE: Maya dashes for the bus while a notebook flutters out!",
          diagnosis: 'Awesome! Maya is the subject right after "Rushing to catch the bus,".'
        }
      ],
      hintText: "Backpacks and sidewalks can't ride the bus! Pick the clause that starts with the person rushing.",
      fixedExplanation: 'Putting Maya right after "Rushing to catch the bus," fixes the dangling modifier!',
      evaluate(_tiles, selectedSupplyId) {
        const choice = this.supplyOptions.find((o) => o.id === selectedSupplyId) ?? this.supplyOptions[0];
        return {
          isFixed: choice.isCorrect,
          sceneVariant: choice.sceneVariant,
          literalCaption: choice.literalCaption,
          diagnosis: choice.diagnosis,
          highlightTileId: "subj"
        };
      },
      getSolution: () => ({ tileOrder: ["mod", "subj"], supplyId: "maya" })
    },
    // 7. MISPLACED MODIFIER — The Chef's Hat Switch (Grand Finale!)
    {
      id: 7,
      title: "SCENE 7: THE CHEF'S HAT SWITCH",
      kind: "misplaced",
      backdrop: "stage_kitchen",
      directive: 'Grand Finale! Put "wearing a tall white hat" next to the person who should wear it!',
      initialTiles: [
        { id: "chef", text: "The chef" },
        { id: "served", text: "served a giant pizza" },
        { id: "tourist", text: "to the hungry tourist" },
        { id: "mod", text: "wearing a tall white hat", isModifier: true }
      ],
      hintText: `Right now the tourist is wearing the chef's hat! Move the yellow modifier right after "The chef".`,
      fixedExplanation: 'Moving "wearing a tall white hat" next to "The chef" restores order to the diner!',
      evaluate(tiles) {
        const cIdx = idxOf(tiles, "chef");
        const sIdx = idxOf(tiles, "served");
        const tIdx = idxOf(tiles, "tourist");
        const mIdx = idxOf(tiles, "mod");
        const validA = cIdx === 0 && mIdx === 1 && sIdx === 2 && tIdx === 3;
        const validB = mIdx === 0 && cIdx === 1 && sIdx === 2 && tIdx === 3;
        if (validA || validB) {
          return {
            isFixed: true,
            sceneVariant: "lvl7_fixed",
            literalCaption: "LITERAL ENGINE: The chef in his tall white hat serves hot pizza to the tourist!",
            diagnosis: "Standing ovation! Every modifier in the studio is crystal clear!",
            highlightTileId: "mod"
          };
        }
        if (mIdx === sIdx + 1) {
          return {
            isFixed: false,
            sceneVariant: "lvl7_absurd_pizza",
            literalCaption: "LITERAL ENGINE: The pepperoni pizza slice is wearing a giant chef hat!",
            diagnosis: 'Haha! Placing the modifier right after "a giant pizza" puts the chef hat on the pizza!',
            highlightTileId: "mod"
          };
        }
        return {
          isFixed: false,
          sceneVariant: "lvl7_absurd_tourist",
          literalCaption: "LITERAL ENGINE: The tourist wears a towering chef hat over their sun hat!",
          diagnosis: '"wearing a tall white hat" sits next to "the hungry tourist"\u2014move it next to "The chef"!',
          highlightTileId: "mod"
        };
      },
      getSolution: () => ({ tileOrder: ["chef", "mod", "served", "tourist"], supplyId: null })
    }
  ];

  // src/ui/StudioUI.ts
  var StudioUI = class {
    audio;
    scene;
    screen = "title";
    levelIndex = 0;
    score = 0;
    timeRemaining = 180;
    // 3:00 studio clock
    buggedTakes = 0;
    scenesFixed = 0;
    hintsUsed = 0;
    levelHintsUsed = 0;
    paused = false;
    advancing = false;
    tiles = [];
    selectedSupplyId = null;
    selectedTileIndex = null;
    highlightTileId = null;
    lastEval;
    // Pointer drag state
    dragSource = null;
    dragMoved = false;
    dragStartX = 0;
    dragStartY = 0;
    // DOM elements
    uiLayer = document.getElementById("ui-layer");
    titleOverlay = document.getElementById("title-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    stageFrame = document.getElementById("stage-frame");
    stageTitle = document.getElementById("stage-title");
    literalBanner = document.getElementById("literal-banner");
    hudTake = document.getElementById("hud-take");
    hudType = document.getElementById("hud-type");
    hudScore = document.getElementById("hud-score");
    hudClock = document.getElementById("hud-clock");
    directiveText = document.getElementById("directive-text");
    sentenceGrid = document.getElementById("sentence-grid");
    supplyTray = document.getElementById("supply-tray");
    supplyOptionsEl = document.getElementById("supply-options");
    assistantAvatar = document.getElementById("assistant-avatar");
    assistantText = document.getElementById("assistant-text");
    dragGhost = document.getElementById("drag-ghost");
    btnStart = document.getElementById("btn-start");
    btnReplay = document.getElementById("btn-replay");
    btnAction = document.getElementById("btn-action");
    btnReset = document.getElementById("btn-reset");
    btnHint = document.getElementById("btn-hint");
    btnAssistSwap = document.getElementById("btn-assist-swap");
    btnMute = document.getElementById("btn-mute");
    clockInterval = null;
    advanceTimeout = null;
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      this.bindEvents();
      this.syncMuteButton();
      this.syncStageRect();
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.audio.playSfx("snap");
        this.startGame();
      });
      this.btnReplay.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.audio.playSfx("snap");
        this.startGame();
      });
      this.btnAction.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.submitAction();
      });
      this.btnReset.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.audio.playSfx("pickup");
        this.loadLevel(this.levelIndex);
      });
      this.btnHint.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.triggerHint();
      });
      this.btnAssistSwap.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.audio.playSfx("snap");
        this.applySolutionTiles();
        this.setAssistant(
          "eureka",
          "I slid the phrase into place! Now hit ACTION! to roll the fixed take!"
        );
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.audio.toggleMute();
        this.syncMuteButton();
      });
      window.addEventListener("resize", () => this.syncStageRect());
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onPointerUp(e));
      window.addEventListener("pointercancel", () => this.cancelDrag());
      this.clockInterval = window.setInterval(() => {
        if (this.screen === "playing" && !this.paused && !this.advancing) {
          this.tickClock(1);
        }
      }, 1e3);
    }
    syncStageRect() {
      if (!this.stageFrame) return;
      const rect = this.stageFrame.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        this.scene.updateStageRect({
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height
        });
      }
    }
    startGame() {
      this.screen = "playing";
      this.levelIndex = 0;
      this.score = 0;
      this.timeRemaining = 180;
      this.buggedTakes = 0;
      this.scenesFixed = 0;
      this.hintsUsed = 0;
      this.advancing = false;
      if (this.advanceTimeout !== null) {
        window.clearTimeout(this.advanceTimeout);
        this.advanceTimeout = null;
      }
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.uiLayer.style.visibility = "visible";
      this.loadLevel(0);
      window.requestAnimationFrame(() => this.syncStageRect());
    }
    loadLevel(idx) {
      const clamped = Math.max(0, Math.min(LEVELS.length - 1, idx));
      this.levelIndex = clamped;
      this.levelHintsUsed = 0;
      this.selectedTileIndex = null;
      this.highlightTileId = null;
      this.advancing = false;
      this.btnAssistSwap.classList.remove("visible");
      const level = this.currentLevel();
      this.tiles = level.initialTiles.map((t) => ({ ...t }));
      this.selectedSupplyId = level.supplyOptions ? level.supplyOptions[0].id : null;
      this.hudTake.textContent = `TAKE ${this.levelIndex + 1} / ${LEVELS.length}`;
      this.hudType.textContent = level.kind === "dangling" ? "DANGLING MODIFIER" : "MISPLACED MODIFIER";
      this.hudType.classList.toggle("dangling", level.kind === "dangling");
      this.stageTitle.textContent = level.title;
      this.directiveText.textContent = level.directive;
      this.setAssistant(
        "helpful",
        level.kind === "dangling" ? "That opening modifier is dangling! Pick the true subject from the tray below." : "Drag or tap tiles to move the yellow modifier next to what it actually describes!"
      );
      this.updateClockDisplay();
      this.updateScoreDisplay();
      this.renderWorkspace();
      this.evaluateAndSyncStage();
      window.requestAnimationFrame(() => this.syncStageRect());
    }
    currentLevel() {
      return LEVELS[this.levelIndex];
    }
    renderWorkspace() {
      const level = this.currentLevel();
      this.sentenceGrid.innerHTML = "";
      this.tiles.forEach((tile, index) => {
        const slot = document.createElement("div");
        slot.className = "phrase-slot";
        slot.dataset.slotIndex = String(index);
        const tileEl = document.createElement("div");
        tileEl.className = "phrase-tile";
        if (tile.isModifier) tileEl.classList.add("modifier-tile");
        if (tile.locked) tileEl.classList.add("locked-tile");
        if (tile.isSubjectSlot) tileEl.classList.add("subject-slot-tile");
        if (this.selectedTileIndex === index) tileEl.classList.add("selected");
        if (this.highlightTileId === tile.id) tileEl.classList.add("hint-glow");
        let displayText = tile.text;
        if (index === 0) {
          displayText = displayText.charAt(0).toUpperCase() + displayText.slice(1);
        } else if (displayText.startsWith("The ") || displayText.startsWith("A ") || displayText.startsWith("Wearing ")) {
          displayText = displayText.charAt(0).toLowerCase() + displayText.slice(1);
        }
        if (tile.isModifier) {
          const tag = document.createElement("span");
          tag.className = "tile-tag";
          tag.textContent = "MOD";
          tileEl.appendChild(tag);
        }
        const txt = document.createElement("span");
        txt.textContent = displayText;
        tileEl.appendChild(txt);
        if (!tile.locked && level.kind === "misplaced") {
          tileEl.addEventListener("pointerdown", (e) => {
            this.audio.initAndUnlock();
            this.startTileDrag(e, index, displayText, Boolean(tile.isModifier));
          });
        } else if (tile.isSubjectSlot) {
          slot.dataset.subjectDrop = "true";
        }
        slot.appendChild(tileEl);
        this.sentenceGrid.appendChild(slot);
      });
      const period = document.createElement("span");
      period.className = "sentence-period";
      period.textContent = ".";
      this.sentenceGrid.appendChild(period);
      if (level.kind === "dangling" && level.supplyOptions) {
        this.supplyTray.classList.add("visible");
        this.supplyOptionsEl.innerHTML = "";
        level.supplyOptions.forEach((opt) => {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "supply-chip";
          if (this.selectedSupplyId === opt.id) chip.classList.add("active-choice");
          chip.textContent = opt.text;
          chip.addEventListener("pointerdown", (e) => {
            this.audio.initAndUnlock();
            this.startSupplyDrag(e, opt.id, opt.text);
          });
          this.supplyOptionsEl.appendChild(chip);
        });
      } else {
        this.supplyTray.classList.remove("visible");
      }
    }
    startTileDrag(e, index, text, isModifier) {
      if (this.advancing) return;
      e.preventDefault();
      this.dragSource = { kind: "tile", index, text, isModifier };
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.audio.playSfx("pickup");
    }
    startSupplyDrag(e, supplyId, text) {
      if (this.advancing) return;
      e.preventDefault();
      this.dragSource = { kind: "supply", supplyId, text };
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.audio.playSfx("pickup");
    }
    onPointerMove(e) {
      if (!this.dragSource) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (!this.dragMoved && Math.hypot(dx, dy) > 8) {
        this.dragMoved = true;
        this.dragGhost.textContent = this.dragSource.text;
        this.dragGhost.className = "phrase-tile" + (this.dragSource.kind === "tile" && this.dragSource.isModifier ? " modifier-tile" : "");
        this.dragGhost.style.display = "inline-flex";
      }
      if (this.dragMoved) {
        this.dragGhost.style.left = `${e.clientX}px`;
        this.dragGhost.style.top = `${e.clientY}px`;
        this.highlightDropTarget(e.clientX, e.clientY);
      }
    }
    highlightDropTarget(cx, cy) {
      const slots = this.sentenceGrid.querySelectorAll(".phrase-slot");
      slots.forEach((el) => {
        const r = el.getBoundingClientRect();
        const hit = cx >= r.left - 8 && cx <= r.right + 8 && cy >= r.top - 12 && cy <= r.bottom + 12;
        el.classList.toggle("drop-hover", hit);
      });
    }
    onPointerUp(e) {
      if (!this.dragSource) return;
      const source = this.dragSource;
      const moved = this.dragMoved;
      this.cancelDrag();
      if (source.kind === "supply") {
        this.applySupplyChoice(source.supplyId);
        return;
      }
      if (moved) {
        const targetIndex = this.findDropSlotIndex(e.clientX, e.clientY);
        if (targetIndex !== null && targetIndex !== source.index) {
          this.moveTile(source.index, targetIndex);
        }
        this.selectedTileIndex = null;
      } else {
        if (this.selectedTileIndex === null) {
          this.selectedTileIndex = source.index;
          this.renderWorkspace();
        } else if (this.selectedTileIndex === source.index) {
          this.selectedTileIndex = null;
          this.renderWorkspace();
        } else {
          this.moveTile(this.selectedTileIndex, source.index);
          this.selectedTileIndex = null;
        }
      }
    }
    cancelDrag() {
      this.dragSource = null;
      this.dragMoved = false;
      this.dragGhost.style.display = "none";
      this.sentenceGrid.querySelectorAll(".drop-hover").forEach((el) => el.classList.remove("drop-hover"));
    }
    findDropSlotIndex(cx, cy) {
      const slots = Array.from(this.sentenceGrid.querySelectorAll(".phrase-slot"));
      for (const slot of slots) {
        const r = slot.getBoundingClientRect();
        if (cx >= r.left - 10 && cx <= r.right + 10 && cy >= r.top - 18 && cy <= r.bottom + 18) {
          const idx = Number(slot.dataset.slotIndex);
          if (!Number.isNaN(idx) && !this.tiles[idx]?.locked) return idx;
        }
      }
      return null;
    }
    moveTile(fromIndex, toIndex) {
      if (this.tiles[fromIndex]?.locked || this.tiles[toIndex]?.locked) return;
      const [moved] = this.tiles.splice(fromIndex, 1);
      this.tiles.splice(toIndex, 0, moved);
      this.highlightTileId = null;
      this.audio.playSfx("snap");
      this.renderWorkspace();
      this.evaluateAndSyncStage();
    }
    applySupplyChoice(supplyId) {
      const level = this.currentLevel();
      const opt = level.supplyOptions?.find((o) => o.id === supplyId);
      if (!opt) return;
      this.selectedSupplyId = supplyId;
      const subjTile = this.tiles.find((t) => t.isSubjectSlot);
      if (subjTile) subjTile.text = opt.text;
      this.highlightTileId = null;
      this.audio.playSfx("snap");
      this.renderWorkspace();
      this.evaluateAndSyncStage();
    }
    evaluateAndSyncStage() {
      const level = this.currentLevel();
      this.lastEval = level.evaluate(this.tiles, this.selectedSupplyId);
      this.scene.setSceneState(level.backdrop, this.lastEval.sceneVariant);
      this.literalBanner.textContent = this.lastEval.literalCaption;
      this.literalBanner.classList.toggle("fixed", this.lastEval.isFixed);
      this.literalBanner.classList.toggle("bugged", !this.lastEval.isFixed);
    }
    submitAction() {
      if (this.screen !== "playing" || this.advancing) return;
      const result = this.lastEval;
      if (result.isFixed) {
        this.advancing = true;
        this.scenesFixed += 1;
        const bonus = Math.max(100, 250 - this.levelHintsUsed * 50);
        this.score += bonus;
        this.updateScoreDisplay();
        this.audio.playSfx("fixed");
        this.scene.triggerStamp("fixed");
        this.setAssistant("eureka", this.currentLevel().fixedExplanation);
        this.advanceTimeout = window.setTimeout(() => {
          if (this.levelIndex + 1 < LEVELS.length) {
            this.loadLevel(this.levelIndex + 1);
          } else {
            this.finishGame(true);
          }
        }, 1550);
      } else {
        this.buggedTakes += 1;
        this.tickClock(10);
        this.flashClockPenalty();
        this.highlightTileId = result.highlightTileId;
        this.renderWorkspace();
        this.audio.playSfx("bugged");
        this.scene.triggerStamp("bugged", "-10s");
        this.setAssistant("shocked", result.diagnosis);
      }
    }
    triggerHint() {
      if (this.screen !== "playing" || this.advancing) return;
      this.hintsUsed += 1;
      this.levelHintsUsed += 1;
      this.highlightTileId = this.lastEval.highlightTileId;
      this.audio.playSfx("hint");
      this.setAssistant("eureka", this.currentLevel().hintText);
      if (this.levelHintsUsed >= 2) {
        this.btnAssistSwap.classList.add("visible");
      }
      this.renderWorkspace();
    }
    applySolutionTiles() {
      const level = this.currentLevel();
      const sol = level.getSolution();
      if (level.kind === "dangling" && sol.supplyId) {
        this.applySupplyChoice(sol.supplyId);
        return;
      }
      const byId = new Map(this.tiles.map((t) => [t.id, t]));
      this.tiles = sol.tileOrder.map((id) => byId.get(id)).filter(Boolean);
      this.highlightTileId = null;
      this.renderWorkspace();
      this.evaluateAndSyncStage();
    }
    setAssistant(mood, text) {
      this.assistantAvatar.className = "assistant-avatar" + (mood === "helpful" ? "" : ` ${mood}`);
      this.assistantText.textContent = `SKETCH: ${text}`;
    }
    tickClock(seconds) {
      this.timeRemaining = Math.max(0, this.timeRemaining - seconds);
      this.updateClockDisplay();
      if (this.timeRemaining <= 0 && this.screen === "playing") {
        this.finishGame(false);
      }
    }
    flashClockPenalty() {
      this.hudClock.classList.add("penalty");
      window.setTimeout(() => this.hudClock.classList.remove("penalty"), 550);
    }
    formatClock(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    }
    updateClockDisplay() {
      this.hudClock.textContent = this.formatClock(this.timeRemaining);
    }
    updateScoreDisplay() {
      this.hudScore.textContent = `\u2605 ${this.score}`;
    }
    syncMuteButton() {
      this.btnMute.textContent = this.audio.isMuted() ? "\u{1F507} MUTE" : "\u{1F50A} SFX";
    }
    finishGame(won) {
      this.screen = "gameover";
      this.advancing = false;
      const heading = document.getElementById("summary-heading");
      const sub = document.getElementById("summary-sub");
      const statFixed = document.getElementById("stat-fixed");
      const statScore = document.getElementById("stat-score");
      const statTime = document.getElementById("stat-time");
      heading.textContent = won ? "THAT'S A WRAP!" : "STUDIO CLOCK EXPIRED!";
      sub.textContent = won ? "Every misplaced and dangling modifier is right next to its true subject\u2014bravo, Clarity Director!" : "Great effort! Give the studio another run to rescue every animated scene.";
      statFixed.textContent = `${this.scenesFixed} / ${LEVELS.length}`;
      statScore.textContent = String(this.score);
      statTime.textContent = this.formatClock(this.timeRemaining);
      this.summaryOverlay.classList.remove("hidden");
    }
    setPaused(p) {
      this.paused = p;
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        levelIndex: this.levelIndex,
        totalLevels: LEVELS.length,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.timeRemaining / 30)),
        timeRemaining: this.timeRemaining,
        buggedTakes: this.buggedTakes,
        scenesFixed: this.scenesFixed,
        currentVariant: this.lastEval?.sceneVariant ?? "lvl1_absurd_rain",
        isCurrentSentenceFixed: this.lastEval?.isFixed ?? false,
        player: {
          role: "Clarity Director",
          hintsUsed: this.hintsUsed
        }
      };
    }
    dispose() {
      if (this.clockInterval !== null) window.clearInterval(this.clockInterval);
      if (this.advanceTimeout !== null) window.clearTimeout(this.advanceTimeout);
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
    const audio = new StudioAudio();
    const storyboardScene = new StoryboardScene();
    let ui = null;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#f5e6c8",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [storyboardScene]
    });
    storyboardScene.setOnReady(() => {
      if (!ui) {
        ui = new StudioUI(storyboardScene, audio);
      } else {
        ui.syncStageRect();
      }
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        if (!ui) {
          return {
            screen: "title",
            levelIndex: 0,
            totalLevels: 7,
            score: 0,
            lives: 6,
            timeRemaining: 180,
            buggedTakes: 0,
            scenesFixed: 0,
            currentVariant: "lvl1_absurd_rain",
            isCurrentSentenceFixed: false,
            player: { role: "Clarity Director", hintsUsed: 0 }
          };
        }
        return ui.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          storyboardScene.stepSimulation(dt);
        }
      },
      pause() {
        ui?.setPaused(true);
        game.scene.pause("StoryboardScene");
      },
      resume() {
        ui?.setPaused(false);
        game.scene.resume("StoryboardScene");
      },
      startGame() {
        ui?.startGame();
      },
      selectLevel(index) {
        if (ui) {
          if (ui.getStateSnapshot().screen !== "playing") {
            ui.startGame();
          }
          ui.loadLevel(index);
        }
      },
      solveCurrentLevel() {
        ui?.applySolutionTiles();
      },
      submitAction() {
        ui?.submitAction();
      }
    };
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTlmeE8wQi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9TdG9yeWJvYXJkU2NlbmUudHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvdWkvU3R1ZGlvVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFN0b3J5Ym9hcmRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1N0b3J5Ym9hcmRTY2VuZSc7XG5pbXBvcnQgeyBTdHVkaW9VSSB9IGZyb20gJy4vdWkvU3R1ZGlvVUknO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgZm9udCBsb2FkIHJlamVjdGlvbnMgYW5kIHByb2NlZWQgd2l0aCBmYWxsYmFja1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IFN0dWRpb0F1ZGlvKCk7XG4gIGNvbnN0IHN0b3J5Ym9hcmRTY2VuZSA9IG5ldyBTdG9yeWJvYXJkU2NlbmUoKTtcbiAgbGV0IHVpOiBTdHVkaW9VSSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjZjVlNmM4JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3N0b3J5Ym9hcmRTY2VuZV0sXG4gIH0pO1xuXG4gIHN0b3J5Ym9hcmRTY2VuZS5zZXRPblJlYWR5KCgpID0+IHtcbiAgICBpZiAoIXVpKSB7XG4gICAgICB1aSA9IG5ldyBTdHVkaW9VSShzdG9yeWJvYXJkU2NlbmUsIGF1ZGlvKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdWkuc3luY1N0YWdlUmVjdCgpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIGlmICghdWkpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBzY3JlZW46ICd0aXRsZScgYXMgY29uc3QsXG4gICAgICAgICAgbGV2ZWxJbmRleDogMCxcbiAgICAgICAgICB0b3RhbExldmVsczogNyxcbiAgICAgICAgICBzY29yZTogMCxcbiAgICAgICAgICBsaXZlczogNixcbiAgICAgICAgICB0aW1lUmVtYWluaW5nOiAxODAsXG4gICAgICAgICAgYnVnZ2VkVGFrZXM6IDAsXG4gICAgICAgICAgc2NlbmVzRml4ZWQ6IDAsXG4gICAgICAgICAgY3VycmVudFZhcmlhbnQ6ICdsdmwxX2Fic3VyZF9yYWluJyxcbiAgICAgICAgICBpc0N1cnJlbnRTZW50ZW5jZUZpeGVkOiBmYWxzZSxcbiAgICAgICAgICBwbGF5ZXI6IHsgcm9sZTogJ0NsYXJpdHkgRGlyZWN0b3InLCBoaW50c1VzZWQ6IDAgfSxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB1aS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzdG9yeWJvYXJkU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICB1aT8uc2V0UGF1c2VkKHRydWUpO1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnU3Rvcnlib2FyZFNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICB1aT8uc2V0UGF1c2VkKGZhbHNlKTtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdTdG9yeWJvYXJkU2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIHVpPy5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdExldmVsKGluZGV4OiBudW1iZXIpIHtcbiAgICAgIGlmICh1aSkge1xuICAgICAgICBpZiAodWkuZ2V0U3RhdGVTbmFwc2hvdCgpLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdWkuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgdWkubG9hZExldmVsKGluZGV4KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHNvbHZlQ3VycmVudExldmVsKCkge1xuICAgICAgdWk/LmFwcGx5U29sdXRpb25UaWxlcygpO1xuICAgIH0sXG4gICAgc3VibWl0QWN0aW9uKCkge1xuICAgICAgdWk/LnN1Ym1pdEFjdGlvbigpO1xuICAgIH0sXG4gIH07XG59XG5cbmJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUyA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL3N0dWRpb19iZ20ubXAzJyxcbiAgc25hcDogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcC53YXYnLFxuICBwaWNrdXA6ICdhc3NldHMvYXVkaW8vc2Z4X3BpY2t1cC53YXYnLFxuICBidWdnZWQ6ICdhc3NldHMvYXVkaW8vc2Z4X2J1Z2dlZC53YXYnLFxuICBmaXhlZDogJ2Fzc2V0cy9hdWRpby9zZnhfZml4ZWQud2F2JyxcbiAgaGludDogJ2Fzc2V0cy9hdWRpby9zZnhfaGludC53YXYnLFxufSBhcyBjb25zdDtcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID0gRXhjbHVkZTxrZXlvZiB0eXBlb2YgVFJBQ0tTLCAnYmdtJz47XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9BdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZFByb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC44NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbW9kaWZpZXJfcmVzY3VlX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkUHJvbWlzZSA9IHRoaXMubWdyLmxvYWQoVFJBQ0tTKS50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5yZWFkeSA9IHRydWU7XG4gICAgICB9KTtcbiAgICB9XG4gICAgYXdhaXQgdGhpcy5sb2FkUHJvbWlzZTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5tZ3IuaXNNdXRlZCgpKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNDAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXkpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMucmVhZHkpIHtcbiAgICAgIC8vIFRyaWdnZXIgbG9hZCBpbiBiYWNrZ3JvdW5kOyBhdm9pZCBmaXJpbmcgYW4gdW5tYXBwZWQga2V5IGJlZm9yZSBsb2FkIGNvbXBsZXRlc1xuICAgICAgdm9pZCB0aGlzLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgaml0dGVyID0ga2V5ID09PSAnc25hcCcgfHwga2V5ID09PSAncGlja3VwJyA/IDAuMDggOiAwLjAyO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7IGppdHRlciB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkICYmIHRoaXMucmVhZHkpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiAyNTAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFN0YWdlQmFja2Ryb3BLZXksIFN0YWdlUmVjdCB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIENvbmZldHRpUGllY2Uge1xuICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHZyOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFN0b3J5Ym9hcmRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgZGVza0JnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0YWdlQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBzdGFnZUJhY2tkcm9wITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFjdG9yTGF5ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGZ4TGF5ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHN0YW1wQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBtYXNrR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhZ2VNYXNrITogUGhhc2VyLkRpc3BsYXkuTWFza3MuR2VvbWV0cnlNYXNrO1xuXG4gIHByaXZhdGUgc3RhZ2VSZWN0OiBTdGFnZVJlY3QgPSB7IHg6IDE0MCwgeTogNzAsIHdpZHRoOiA3MjAsIGhlaWdodDogMzAwIH07XG4gIHByaXZhdGUgY3VycmVudEJhY2tkcm9wOiBTdGFnZUJhY2tkcm9wS2V5ID0gJ3N0YWdlX3N0cmVldCc7XG4gIHByaXZhdGUgY3VycmVudFZhcmlhbnQgPSAnbHZsMV9hYnN1cmRfcmFpbic7XG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZSA9IDA7XG4gIHByaXZhdGUgc3RhbXBUaW1lciA9IDA7XG5cbiAgLy8gRHluYW1pYyBhY3RvciByZWZlcmVuY2VzIHJlYnVpbHQgb24gdmFyaWFudCBjaGFuZ2VcbiAgcHJpdmF0ZSBhY3RvcnM6IFJlY29yZDxzdHJpbmcsIFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0PiA9IHt9O1xuICBwcml2YXRlIGR5bmFtaWNHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29uZmV0dGk6IENvbmZldHRpUGllY2VbXSA9IFtdO1xuICBwcml2YXRlIHJlYWR5Q2FsbGJhY2s/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdTdG9yeWJvYXJkU2NlbmUnKTtcbiAgfVxuXG4gIHNldE9uUmVhZHkoY2I6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnJlYWR5Q2FsbGJhY2sgPSBjYjtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdHVkaW9fZGVzaycsICdhc3NldHMvYmFja2dyb3VuZHMvc3R1ZGlvX2Rlc2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGFnZV9zdHJlZXQnLCAnYXNzZXRzL2JhY2tncm91bmRzL3N0YWdlX3N0cmVldC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YWdlX2tpdGNoZW4nLCAnYXNzZXRzL2JhY2tncm91bmRzL3N0YWdlX2tpdGNoZW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGFnZV9jaXR5JywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9zdGFnZV9jaXR5LnBuZycpO1xuXG4gICAgdGhpcy5sb2FkLmltYWdlKCdtYXlhJywgJ2Fzc2V0cy9zcHJpdGVzL21heWEucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyYWluY2xvdWQnLCAnYXNzZXRzL3Nwcml0ZXMvcmFpbmNsb3VkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZG9nJywgJ2Fzc2V0cy9zcHJpdGVzL2RvZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BpenphJywgJ2Fzc2V0cy9zcHJpdGVzL3BpenphLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2hlZicsICdhc3NldHMvc3ByaXRlcy9jaGVmLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndG9hc3QnLCAnYXNzZXRzL3Nwcml0ZXMvdG9hc3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0b3VyaXN0JywgJ2Fzc2V0cy9zcHJpdGVzL3RvdXJpc3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwaWdlb24nLCAnYXNzZXRzL3Nwcml0ZXMvcGlnZW9uLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2t5c2NyYXBlcicsICdhc3NldHMvc3ByaXRlcy9za3lzY3JhcGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2F0JywgJ2Fzc2V0cy9zcHJpdGVzL2NhdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhY2twYWNrJywgJ2Fzc2V0cy9zcHJpdGVzL2JhY2twYWNrLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYW5pbVRpbWUgPSAwO1xuICAgIHRoaXMuc2hha2VUaW1lID0gMDtcbiAgICB0aGlzLnN0YW1wVGltZXIgPSAwO1xuICAgIHRoaXMuY29uZmV0dGkgPSBbXTtcbiAgICB0aGlzLmFjdG9ycyA9IHt9O1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gV2FybSBzdHVkaW8gZHJhZnRpbmcgZGVzayBiYWNrZ3JvdW5kIGZpbGxpbmcgdGhlIGZ1bGwgdmlld3BvcnRcbiAgICB0aGlzLmRlc2tCZyA9IHRoaXMuYWRkLmltYWdlKHcgLyAyLCBoIC8gMiwgJ3N0dWRpb19kZXNrJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5maXRDb3Zlcih0aGlzLmRlc2tCZywgdywgaCk7XG5cbiAgICAvLyBTdGFnZSBjb250YWluZXIgKG9yaWdpbiA9IGNlbnRlciBvZiBzdGFnZVJlY3QpXG4gICAgdGhpcy5zdGFnZUNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcih3IC8gMiwgaCAqIDAuMzQpO1xuICAgIHRoaXMuc3RhZ2VCYWNrZHJvcCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIHRoaXMuY3VycmVudEJhY2tkcm9wKS5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmFjdG9yTGF5ZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG4gICAgdGhpcy5keW5hbWljR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmZ4TGF5ZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCk7XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLnN0YWdlQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLnN0YWdlQmFja2Ryb3AsXG4gICAgICB0aGlzLmFjdG9yTGF5ZXIsXG4gICAgICB0aGlzLmR5bmFtaWNHZngsXG4gICAgICB0aGlzLmZ4TGF5ZXIsXG4gICAgICB0aGlzLnN0YW1wQ29udGFpbmVyLFxuICAgIF0pO1xuXG4gICAgLy8gQmFja2Ryb3AgaXMgc2l6ZWQgZGlyZWN0bHkgdG8gc3RhZ2VSZWN0XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMudXBkYXRlU3RhZ2VSZWN0KHtcbiAgICAgIHg6IE1hdGgubWF4KDI0LCAodyAtIE1hdGgubWluKDg2MCwgdyAtIDQ4KSkgLyAyKSxcbiAgICAgIHk6IE1hdGgubWF4KDU4LCBoICogMC4xKSxcbiAgICAgIHdpZHRoOiBNYXRoLm1pbig4NjAsIHcgLSA0OCksXG4gICAgICBoZWlnaHQ6IE1hdGgubWF4KDE2MCwgaCAqIDAuNDIpLFxuICAgIH0pO1xuXG4gICAgdGhpcy5zZXRTY2VuZVN0YXRlKCdzdGFnZV9zdHJlZXQnLCAnbHZsMV9hYnN1cmRfcmFpbicpO1xuICAgIHRoaXMucmVhZHlDYWxsYmFjaz8uKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kZXNrQmcgfHwgIXRoaXMuZGVza0JnLnNjZW5lKSByZXR1cm47XG4gICAgdGhpcy5maXRDb3Zlcih0aGlzLmRlc2tCZywgZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgdGhpcy5hcHBseVN0YWdlVHJhbnNmb3JtKCk7XG4gIH1cblxuICB1cGRhdGVTdGFnZVJlY3QocmVjdDogU3RhZ2VSZWN0KTogdm9pZCB7XG4gICAgaWYgKHJlY3Qud2lkdGggPCA0MCB8fCByZWN0LmhlaWdodCA8IDQwKSByZXR1cm47XG4gICAgdGhpcy5zdGFnZVJlY3QgPSB7IC4uLnJlY3QgfTtcbiAgICB0aGlzLmFwcGx5U3RhZ2VUcmFuc2Zvcm0oKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlTdGFnZVRyYW5zZm9ybSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3RhZ2VDb250YWluZXIgfHwgIXRoaXMuc3RhZ2VCYWNrZHJvcCkgcmV0dXJuO1xuICAgIGNvbnN0IHsgeCwgeSwgd2lkdGgsIGhlaWdodCB9ID0gdGhpcy5zdGFnZVJlY3Q7XG4gICAgdGhpcy5zdGFnZUNvbnRhaW5lci5zZXRQb3NpdGlvbih4ICsgd2lkdGggLyAyLCB5ICsgaGVpZ2h0IC8gMik7XG5cbiAgICAvLyBGaXQgc3RhZ2VCYWNrZHJvcCBjbGVhbmx5IGluc2lkZSB0aGUgY29taWMgcGFuZWwgd2l0aG91dCBzZXRDcm9wXG4gICAgdGhpcy5zdGFnZUJhY2tkcm9wLnNldFBvc2l0aW9uKDAsIDApO1xuICAgIHRoaXMuc3RhZ2VCYWNrZHJvcC5zZXREaXNwbGF5U2l6ZSh3aWR0aCwgaGVpZ2h0KTtcblxuICAgIGNvbnN0IGNvbnRlbnRTY2FsZSA9IE1hdGgubWluKHdpZHRoIC8gNzYwLCBoZWlnaHQgLyAzMzApO1xuICAgIHRoaXMuYWN0b3JMYXllci5zZXRTY2FsZShjb250ZW50U2NhbGUpO1xuICAgIHRoaXMuZHluYW1pY0dmeC5zZXRTY2FsZShjb250ZW50U2NhbGUpO1xuICAgIHRoaXMuZnhMYXllci5zZXRTY2FsZShjb250ZW50U2NhbGUpO1xuICAgIHRoaXMuc3RhbXBDb250YWluZXIuc2V0U2NhbGUoY29udGVudFNjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgZml0Q292ZXIoaW1nOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UsIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdGV4ID0gaW1nLnRleHR1cmUuZ2V0U291cmNlSW1hZ2UoKSBhcyBIVE1MSW1hZ2VFbGVtZW50IHwgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgaWYgKCF0ZXggfHwgIXRleC53aWR0aCB8fCAhdGV4LmhlaWdodCkgcmV0dXJuO1xuICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRleC53aWR0aCwgaCAvIHRleC5oZWlnaHQpO1xuICAgIGltZy5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpO1xuICAgIGltZy5zZXRTY2FsZShzY2FsZSk7XG4gIH1cblxuICBzZXRTY2VuZVN0YXRlKGJhY2tkcm9wOiBTdGFnZUJhY2tkcm9wS2V5LCB2YXJpYW50OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc3RhZ2VCYWNrZHJvcCkgcmV0dXJuO1xuICAgIHRoaXMuY3VycmVudEJhY2tkcm9wID0gYmFja2Ryb3A7XG4gICAgdGhpcy5jdXJyZW50VmFyaWFudCA9IHZhcmlhbnQ7XG4gICAgdGhpcy5zdGFnZUJhY2tkcm9wLnNldFRleHR1cmUoYmFja2Ryb3ApO1xuICAgIHRoaXMuYXBwbHlTdGFnZVRyYW5zZm9ybSgpO1xuICAgIHRoaXMuYnVpbGRBY3RvcnNGb3JWYXJpYW50KHZhcmlhbnQpO1xuICB9XG5cbiAgdHJpZ2dlclN0YW1wKGtpbmQ6ICdmaXhlZCcgfCAnYnVnZ2VkJywgZXh0cmFUZXh0Pzogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YW1wQ29udGFpbmVyKSByZXR1cm47XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgdGhpcy5zdGFtcFRpbWVyID0ga2luZCA9PT0gJ2ZpeGVkJyA/IDEuOCA6IDEuMzU7XG5cbiAgICBjb25zdCBpc0ZpeGVkID0ga2luZCA9PT0gJ2ZpeGVkJztcbiAgICBjb25zdCBiZ0NvbG9yID0gaXNGaXhlZCA/IDB4MmVjNDZjIDogMHhlZjQ3NmY7XG4gICAgY29uc3QgbGFiZWwgPSBpc0ZpeGVkID8gJ1NDRU5FIEZJWEVEIScgOiBgQlVHR0VEIFRBS0UhICR7ZXh0cmFUZXh0ID8/ICctMTBzJ31gO1xuXG4gICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgLTE4KTtcbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCBpc0ZpeGVkID8gMzQwIDogMzkwLCA3NCwgYmdDb2xvciwgMC45Nik7XG4gICAgYmcuc2V0U3Ryb2tlU3R5bGUoNiwgMHgxZTFiMmUpO1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgbGFiZWwsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdCYW5nZXJzLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnNDJweCcsXG4gICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgc3Ryb2tlOiAnIzFlMWIyZScsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDYsXG4gICAgICBsZXR0ZXJTcGFjaW5nOiAyLFxuICAgIH0pLnNldE9yaWdpbigwLjUpO1xuXG4gICAgYmFkZ2UuYWRkKFtiZywgdHh0XSk7XG4gICAgYmFkZ2Uuc2V0QW5nbGUoaXNGaXhlZCA/IC02IDogNyk7XG4gICAgYmFkZ2Uuc2V0U2NhbGUoMi4xKTtcbiAgICBiYWRnZS5zZXRBbHBoYSgwKTtcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyLmFkZChiYWRnZSk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogYmFkZ2UsXG4gICAgICBzY2FsZTogMSxcbiAgICAgIGFscGhhOiAxLFxuICAgICAgZHVyYXRpb246IDE4MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgaWYgKGlzRml4ZWQpIHtcbiAgICAgIHRoaXMuc3Bhd25Db25mZXR0aSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNoYWtlVGltZSA9IDAuMzY7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNvbmZldHRpKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9ycyA9IFsweGZmYjcwMywgMHhlZjQ3NmYsIDB4MmVjNDZjLCAweDNhODZmZiwgMHhmZmZmZmZdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzQ7IGkrKykge1xuICAgICAgY29uc3QgcmVjdCA9IHRoaXMuYWRkLnJlY3RhbmdsZShcbiAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigtOTAsIDkwKSxcbiAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigtNDAsIDIwKSxcbiAgICAgICAgUGhhc2VyLk1hdGguQmV0d2Vlbig4LCAxNCksXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNiwgMTApLFxuICAgICAgICBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdXG4gICAgICApO1xuICAgICAgcmVjdC5zZXRTdHJva2VTdHlsZSgxLjUsIDB4MWUxYjJlKTtcbiAgICAgIHRoaXMuZnhMYXllci5hZGQocmVjdCk7XG4gICAgICB0aGlzLmNvbmZldHRpLnB1c2goe1xuICAgICAgICBnZng6IHJlY3QsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0yODAsIDI4MCksXG4gICAgICAgIHZ5OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0yOTAsIC05MCksXG4gICAgICAgIHZyOiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0zNjAsIDM2MCksXG4gICAgICAgIGxpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxLjEsIDEuOCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZFNwcml0ZShrZXk6IHN0cmluZywgeDogbnVtYmVyLCB5OiBudW1iZXIsIHRhcmdldEhlaWdodDogbnVtYmVyKTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHtcbiAgICBjb25zdCBzcCA9IHRoaXMuYWRkLmltYWdlKHgsIHksIGtleSkuc2V0T3JpZ2luKDAuNSwgMSk7XG4gICAgY29uc3Qgc3JjID0gc3AudGV4dHVyZS5nZXRTb3VyY2VJbWFnZSgpIGFzIEhUTUxJbWFnZUVsZW1lbnQ7XG4gICAgY29uc3Qgc2NhbGUgPSBzcmMgJiYgc3JjLmhlaWdodCA+IDAgPyB0YXJnZXRIZWlnaHQgLyBzcmMuaGVpZ2h0IDogMC41O1xuICAgIHNwLnNldFNjYWxlKHNjYWxlKTtcbiAgICB0aGlzLmFjdG9yTGF5ZXIuYWRkKHNwKTtcbiAgICByZXR1cm4gc3A7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQWN0b3JzRm9yVmFyaWFudCh2YXJpYW50OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmFjdG9yTGF5ZXIucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMuZHluYW1pY0dmeC5jbGVhcigpO1xuICAgIHRoaXMuYWN0b3JzID0ge307XG5cbiAgICBjb25zdCBmbG9vclkgPSAxMjI7XG5cbiAgICBzd2l0Y2ggKHZhcmlhbnQpIHtcbiAgICAgIGNhc2UgJ2x2bDFfYWJzdXJkX3JhaW4nOiB7XG4gICAgICAgIHRoaXMuYWN0b3JzLm1heWEgPSB0aGlzLmFkZFNwcml0ZSgnbWF5YScsIC0xNzAsIGZsb29yWSwgMjEwKTtcbiAgICAgICAgY29uc3QgY2xvdWQgPSB0aGlzLmFkZFNwcml0ZSgncmFpbmNsb3VkJywgNjAsIGZsb29yWSAtIDM4LCAxMzApO1xuICAgICAgICBjbG91ZC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgICB0aGlzLmFjdG9ycy5jbG91ZCA9IGNsb3VkO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2x2bDFfYWJzdXJkX3Nob2VzJzoge1xuICAgICAgICB0aGlzLmFjdG9ycy5tYXlhID0gdGhpcy5hZGRTcHJpdGUoJ21heWEnLCAtMTgwLCBmbG9vclksIDIwNSk7XG4gICAgICAgIGNvbnN0IGNsb3VkID0gdGhpcy5hZGRTcHJpdGUoJ3JhaW5jbG91ZCcsIDcwLCAtNzgsIDEyMCk7XG4gICAgICAgIGNsb3VkLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICAgIHRoaXMuYWN0b3JzLmNsb3VkID0gY2xvdWQ7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbHZsMV9maXhlZCc6IHtcbiAgICAgICAgdGhpcy5hY3RvcnMubWF5YSA9IHRoaXMuYWRkU3ByaXRlKCdtYXlhJywgLTQwLCBmbG9vclksIDIxNSk7XG4gICAgICAgIGNvbnN0IGNsb3VkID0gdGhpcy5hZGRTcHJpdGUoJ3JhaW5jbG91ZCcsIC0yMCwgLTg2LCAxMTgpO1xuICAgICAgICBjbG91ZC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgICB0aGlzLmFjdG9ycy5jbG91ZCA9IGNsb3VkO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsMl9hYnN1cmRfZG9nJzpcbiAgICAgIGNhc2UgJ2x2bDJfYWJzdXJkX2xlbyc6XG4gICAgICBjYXNlICdsdmwyX2ZpeGVkJzoge1xuICAgICAgICB0aGlzLmFjdG9ycy5sZW8gPSB0aGlzLmFkZFNwcml0ZSgndG91cmlzdCcsIC0xODUsIGZsb29yWSwgMjE1KTtcbiAgICAgICAgdGhpcy5hY3RvcnMuZG9nID0gdGhpcy5hZGRTcHJpdGUoJ2RvZycsIDEwLCBmbG9vclksIDEzNSk7XG4gICAgICAgIGNvbnN0IHBpenphID0gdGhpcy5hZGRTcHJpdGUoJ3BpenphJywgMTgwLCBmbG9vclkgLSA4LCA5NSk7XG4gICAgICAgIHBpenphLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICAgIHRoaXMuYWN0b3JzLnBpenphID0gcGl6emE7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdsdmwzX2Fic3VyZF9jaGVmJzoge1xuICAgICAgICBjb25zdCBjaGVmID0gdGhpcy5hZGRTcHJpdGUoJ2NoZWYnLCAtODAsIGZsb29yWSwgMjI1KTtcbiAgICAgICAgY2hlZi5zZXRUaW50KDB4NGE0MzQwKTtcbiAgICAgICAgdGhpcy5hY3RvcnMuY2hlZiA9IGNoZWY7XG4gICAgICAgIGNvbnN0IHRvYXN0ID0gdGhpcy5hZGRTcHJpdGUoJ3RvYXN0JywgMTM1LCBmbG9vclkgLSAyNCwgMTE1KTtcbiAgICAgICAgdG9hc3Quc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgICAgdGhpcy5hY3RvcnMudG9hc3QgPSB0b2FzdDtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdsdmwzX2Fic3VyZF90cmFzaCc6IHtcbiAgICAgICAgdGhpcy5hY3RvcnMuY2hlZiA9IHRoaXMuYWRkU3ByaXRlKCdjaGVmJywgLTE1NSwgZmxvb3JZLCAyMTUpO1xuICAgICAgICBjb25zdCB0b2FzdCA9IHRoaXMuYWRkU3ByaXRlKCd0b2FzdCcsIDE1LCBmbG9vclkgLSAyMCwgMTA4KTtcbiAgICAgICAgdG9hc3Quc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgICAgdGhpcy5hY3RvcnMudG9hc3QgPSB0b2FzdDtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdsdmwzX2ZpeGVkJzoge1xuICAgICAgICB0aGlzLmFjdG9ycy5jaGVmID0gdGhpcy5hZGRTcHJpdGUoJ2NoZWYnLCAtMTE1LCBmbG9vclksIDIyMCk7XG4gICAgICAgIGNvbnN0IHRvYXN0ID0gdGhpcy5hZGRTcHJpdGUoJ3RvYXN0JywgNDUsIGZsb29yWSAtIDcyLCA5NSk7XG4gICAgICAgIHRvYXN0LnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICAgIHRvYXN0LnNldFRpbnQoMHg0YTNiMzQpO1xuICAgICAgICB0aGlzLmFjdG9ycy50b2FzdCA9IHRvYXN0O1xuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsNF9hYnN1cmRfYnVpbGRpbmcnOiB7XG4gICAgICAgIGNvbnN0IHRvd2VyID0gdGhpcy5hZGRTcHJpdGUoJ3NreXNjcmFwZXInLCA0MCwgZmxvb3JZIC0gMTIsIDIyMCk7XG4gICAgICAgIHRvd2VyLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICAgIHRoaXMuYWN0b3JzLnRvd2VyID0gdG93ZXI7XG4gICAgICAgIGNvbnN0IHBpZ2VvbiA9IHRoaXMuYWRkU3ByaXRlKCdwaWdlb24nLCAtMTg1LCBmbG9vclksIDEwNSk7XG4gICAgICAgIHRoaXMuYWN0b3JzLnBpZ2VvbiA9IHBpZ2VvbjtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdsdmw0X2ZpeGVkJzoge1xuICAgICAgICBjb25zdCB0b3dlciA9IHRoaXMuYWRkU3ByaXRlKCdza3lzY3JhcGVyJywgMTIwLCBmbG9vclkgKyA4LCAyNTUpO1xuICAgICAgICB0aGlzLmFjdG9ycy50b3dlciA9IHRvd2VyO1xuICAgICAgICBjb25zdCBwaWdlb24gPSB0aGlzLmFkZFNwcml0ZSgncGlnZW9uJywgLTEyMCwgLTI1LCAxMTApO1xuICAgICAgICBwaWdlb24uc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgICAgdGhpcy5hY3RvcnMucGlnZW9uID0gcGlnZW9uO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsNV9hYnN1cmRfbWF5YSc6XG4gICAgICBjYXNlICdsdmw1X2ZpeGVkJzoge1xuICAgICAgICB0aGlzLmFjdG9ycy5tYXlhID0gdGhpcy5hZGRTcHJpdGUoJ21heWEnLCAtMTEwLCBmbG9vclksIDIxNSk7XG4gICAgICAgIHRoaXMuYWN0b3JzLmNhdCA9IHRoaXMuYWRkU3ByaXRlKCdjYXQnLCAxMjUsIGZsb29yWSwgMTE4KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDZfYWJzdXJkX2JhY2twYWNrJzoge1xuICAgICAgICB0aGlzLmFjdG9ycy5tYXlhID0gdGhpcy5hZGRTcHJpdGUoJ21heWEnLCAtMTk1LCBmbG9vclksIDIwNSk7XG4gICAgICAgIGNvbnN0IGJhZyA9IHRoaXMuYWRkU3ByaXRlKCdiYWNrcGFjaycsIDUwLCBmbG9vclkgLSA0NiwgMTI4KTtcbiAgICAgICAgYmFnLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgICAgIHRoaXMuYWN0b3JzLmJhY2twYWNrID0gYmFnO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2x2bDZfYWJzdXJkX3NpZGV3YWxrJzoge1xuICAgICAgICB0aGlzLmFjdG9ycy5tYXlhID0gdGhpcy5hZGRTcHJpdGUoJ21heWEnLCAtMTcwLCBmbG9vclksIDIwNSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbHZsNl9maXhlZCc6IHtcbiAgICAgICAgdGhpcy5hY3RvcnMubWF5YSA9IHRoaXMuYWRkU3ByaXRlKCdtYXlhJywgLTMwLCBmbG9vclksIDIxNSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdsdmw3X2Fic3VyZF90b3VyaXN0JzpcbiAgICAgIGNhc2UgJ2x2bDdfYWJzdXJkX3BpenphJzpcbiAgICAgIGNhc2UgJ2x2bDdfZml4ZWQnOiB7XG4gICAgICAgIHRoaXMuYWN0b3JzLmNoZWYgPSB0aGlzLmFkZFNwcml0ZSgnY2hlZicsIC0xNjAsIGZsb29yWSwgMjIwKTtcbiAgICAgICAgY29uc3QgcGl6emEgPSB0aGlzLmFkZFNwcml0ZSgncGl6emEnLCAwLCBmbG9vclkgLSA0NiwgOTgpO1xuICAgICAgICBwaXp6YS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgICAgICB0aGlzLmFjdG9ycy5waXp6YSA9IHBpenphO1xuICAgICAgICBjb25zdCB0b3VyaXN0ID0gdGhpcy5hZGRTcHJpdGUoJ3RvdXJpc3QnLCAxNzUsIGZsb29yWSwgMjEwKTtcbiAgICAgICAgdG91cmlzdC5zZXRGbGlwWCh0cnVlKTtcbiAgICAgICAgdGhpcy5hY3RvcnMudG91cmlzdCA9IHRvdXJpc3Q7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmFuaW1UaW1lICs9IGR0O1xuXG4gICAgLy8gU2NyZWVuIHNoYWtlIG9uIGJ1Z2dlZCB0YWtlXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWUgPSBNYXRoLm1heCgwLCB0aGlzLnNoYWtlVGltZSAtIGR0KTtcbiAgICAgIGNvbnN0IG1hZyA9ICh0aGlzLnNoYWtlVGltZSAvIDAuMzYpICogOTtcbiAgICAgIHRoaXMuc3RhZ2VDb250YWluZXIueCA9IHRoaXMuc3RhZ2VSZWN0LnggKyB0aGlzLnN0YWdlUmVjdC53aWR0aCAvIDIgKyBNYXRoLnNpbih0aGlzLmFuaW1UaW1lICogNjApICogbWFnO1xuICAgICAgdGhpcy5zdGFnZUNvbnRhaW5lci55ID0gdGhpcy5zdGFnZVJlY3QueSArIHRoaXMuc3RhZ2VSZWN0LmhlaWdodCAvIDIgKyBNYXRoLmNvcyh0aGlzLmFuaW1UaW1lICogNTIpICogbWFnICogMC42O1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGFnZUNvbnRhaW5lcikge1xuICAgICAgdGhpcy5zdGFnZUNvbnRhaW5lci54ID0gdGhpcy5zdGFnZVJlY3QueCArIHRoaXMuc3RhZ2VSZWN0LndpZHRoIC8gMjtcbiAgICAgIHRoaXMuc3RhZ2VDb250YWluZXIueSA9IHRoaXMuc3RhZ2VSZWN0LnkgKyB0aGlzLnN0YWdlUmVjdC5oZWlnaHQgLyAyO1xuICAgIH1cblxuICAgIC8vIEZhZGUgb3V0IHN0YW1wIGFmdGVyIHRpbWVyXG4gICAgaWYgKHRoaXMuc3RhbXBUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3RhbXBUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0YW1wVGltZXIgPD0gMCAmJiB0aGlzLnN0YW1wQ29udGFpbmVyKSB7XG4gICAgICAgIHRoaXMuc3RhbXBDb250YWluZXIucmVtb3ZlQWxsKHRydWUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBjb25mZXR0aVxuICAgIGZvciAobGV0IGkgPSB0aGlzLmNvbmZldHRpLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jb25mZXR0aVtpXTtcbiAgICAgIGMubGlmZSAtPSBkdDtcbiAgICAgIGMudnkgKz0gNDgwICogZHQ7XG4gICAgICBjLmdmeC54ICs9IGMudnggKiBkdDtcbiAgICAgIGMuZ2Z4LnkgKz0gYy52eSAqIGR0O1xuICAgICAgYy5nZnguYW5nbGUgKz0gYy52ciAqIGR0O1xuICAgICAgaWYgKGMubGlmZSA8PSAwKSB7XG4gICAgICAgIGMuZ2Z4LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jb25mZXR0aS5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5hbmltYXRlQ3VycmVudFZhcmlhbnQoKTtcbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2FydG9vblNuZWFrZXIoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCB4OiBudW1iZXIsIHk6IG51bWJlciwgYW5nbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGcuc2F2ZSgpO1xuICAgIGcudHJhbnNsYXRlQ2FudmFzKHgsIHkpO1xuICAgIGcucm90YXRlQ2FudmFzKGFuZ2xlKTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweDFlMWIyZSwgMSk7XG4gICAgZy5maWxsU3R5bGUoMHgzYTg2ZmYsIDEpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KC0xOCwgLTEwLCAzOCwgMTgsIDgpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLTE4LCAtMTAsIDM4LCAxOCwgOCk7XG4gICAgZy5maWxsU3R5bGUoMHhmZmZmZmYsIDEpO1xuICAgIGcuZmlsbFJlY3QoLTE4LCA0LCAzOCwgNSk7XG4gICAgZy5zdHJva2VSZWN0KC0xOCwgNCwgMzgsIDUpO1xuICAgIGcucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hlZXNlRHJhcGVzKGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgY3g6IG51bWJlciwgY3k6IG51bWJlciwgd2lkdGg6IG51bWJlciwgdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZy5saW5lU3R5bGUoMywgMHgxZTFiMmUsIDEpO1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZjOTMzLCAwLjk2KTtcbiAgICBjb25zdCBoYWxmID0gd2lkdGggLyAyO1xuICAgIC8vIFJvdW5kZWQgbWVsdGVkIGNoZWVzZSBibGFua2V0IGFjcm9zcyB0aGUgdG9wXG4gICAgZy5maWxsUm91bmRlZFJlY3QoY3ggLSBoYWxmLCBjeSAtIDgsIHdpZHRoLCAyNCwgMTIpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoY3ggLSBoYWxmLCBjeSAtIDgsIHdpZHRoLCAyNCwgMTIpO1xuXG4gICAgLy8gU21vb3RoIGdvb2V5IGhhbmdpbmcgY2hlZXNlIGRyaXBzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IGR4ID0gY3ggLSBoYWxmICsgMTYgKyBpICogKCh3aWR0aCAtIDMyKSAvIDMpO1xuICAgICAgY29uc3QgZHJpcExlbiA9IDIwICsgTWF0aC5zaW4odCAqIDQuMiArIGkgKiAxLjUpICogOSArIChpICUgMikgKiAxMjtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KGR4IC0gNywgY3kgKyA2LCAxNCwgZHJpcExlbiwgNyk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGR4IC0gNywgY3kgKyA2LCAxNCwgZHJpcExlbiwgNyk7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0IHNoaW5lXG4gICAgZy5maWxsU3R5bGUoMHhmZmYxYTgsIDAuODUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGN4IC0gaGFsZiArIDEwLCBjeSAtIDMsIHdpZHRoICogMC40NSwgNiwgMyk7XG5cbiAgICAvLyBGYWxsaW5nIGNoZWVzZSBkcm9wbGV0XG4gICAgY29uc3QgZHJvcFkgPSBjeSArIDMyICsgKCh0ICogNTApICUgMzQpO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHgxZTFiMmUsIDEpO1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZjOTMzLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUoY3ggKyAxMiwgZHJvcFksIDYpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4ICsgMTIsIGRyb3BZLCA2KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1Ntb2tlUHVmZnMoZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCBjeDogbnVtYmVyLCBiYXNlWTogbnVtYmVyLCB0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgcGhhc2UgPSAodCAqIDAuOSArIGkgKiAwLjI1KSAlIDE7XG4gICAgICBjb25zdCBweCA9IGN4ICsgTWF0aC5zaW4odCAqIDMgKyBpICogMikgKiAyMDtcbiAgICAgIGNvbnN0IHB5ID0gYmFzZVkgLSBwaGFzZSAqIDk1O1xuICAgICAgY29uc3QgciA9IDEwICsgcGhhc2UgKiAxODtcbiAgICAgIGcuZmlsbFN0eWxlKDB4NGI0ZTU3LCAoMSAtIHBoYXNlKSAqIDAuNzIpO1xuICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgcik7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweDFlMWIyZSwgKDEgLSBwaGFzZSkgKiAwLjU1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHB4LCBweSwgcik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hlZkhhdChnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsIGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIHNjYWxlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBnLmxpbmVTdHlsZSgzLjUsIDB4MWUxYjJlLCAxKTtcbiAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMSk7XG4gICAgLy8gUHVmZnkgdG9wXG4gICAgZy5maWxsQ2lyY2xlKGN4IC0gMTggKiBzY2FsZSwgY3kgLSAyNiAqIHNjYWxlLCAxOCAqIHNjYWxlKTtcbiAgICBnLmZpbGxDaXJjbGUoY3ggKyAxOCAqIHNjYWxlLCBjeSAtIDI2ICogc2NhbGUsIDE4ICogc2NhbGUpO1xuICAgIGcuZmlsbENpcmNsZShjeCwgY3kgLSAzNCAqIHNjYWxlLCAyMiAqIHNjYWxlKTtcbiAgICBnLnN0cm9rZUNpcmNsZShjeCAtIDE4ICogc2NhbGUsIGN5IC0gMjYgKiBzY2FsZSwgMTggKiBzY2FsZSk7XG4gICAgZy5zdHJva2VDaXJjbGUoY3ggKyAxOCAqIHNjYWxlLCBjeSAtIDI2ICogc2NhbGUsIDE4ICogc2NhbGUpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSAtIDM0ICogc2NhbGUsIDIyICogc2NhbGUpO1xuICAgIC8vIEJhbmRcbiAgICBnLmZpbGxSZWN0KGN4IC0gMjIgKiBzY2FsZSwgY3kgLSAxNiAqIHNjYWxlLCA0NCAqIHNjYWxlLCAyMiAqIHNjYWxlKTtcbiAgICBnLnN0cm9rZVJlY3QoY3ggLSAyMiAqIHNjYWxlLCBjeSAtIDE2ICogc2NhbGUsIDQ0ICogc2NhbGUsIDIyICogc2NhbGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHJhc2hDYW4oZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLCBjeDogbnVtYmVyLCBmbG9vclk6IG51bWJlciwgY2hhcnJlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIGcubGluZVN0eWxlKDMuNSwgMHgxZTFiMmUsIDEpO1xuICAgIGcuZmlsbFN0eWxlKGNoYXJyZWQgPyAweDNiMzgzOCA6IDB4OGQ5OWFlLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChjeCAtIDM0LCBmbG9vclkgLSA3NiwgNjgsIDc2LCA2KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gMzQsIGZsb29yWSAtIDc2LCA2OCwgNzYsIDYpO1xuICAgIC8vIFZlcnRpY2FsIHJpYnNcbiAgICBmb3IgKGNvbnN0IGR4IG9mIFstMTYsIDAsIDE2XSkge1xuICAgICAgZy5saW5lQmV0d2VlbihjeCArIGR4LCBmbG9vclkgLSA2NCwgY3ggKyBkeCwgZmxvb3JZIC0gMTApO1xuICAgIH1cbiAgICAvLyBSaW1cbiAgICBnLmZpbGxTdHlsZShjaGFycmVkID8gMHgyYTI3MjcgOiAweGFkYjViZCwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoY3ggLSA0MCwgZmxvb3JZIC0gODYsIDgwLCAxNCwgNSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIDQwLCBmbG9vclkgLSA4NiwgODAsIDE0LCA1KTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZUN1cnJlbnRWYXJpYW50KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5keW5hbWljR2Z4KSByZXR1cm47XG4gICAgY29uc3QgZyA9IHRoaXMuZHluYW1pY0dmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgdCA9IHRoaXMuYW5pbVRpbWU7XG4gICAgY29uc3QgZmxvb3JZID0gMTIyO1xuXG4gICAgc3dpdGNoICh0aGlzLmN1cnJlbnRWYXJpYW50KSB7XG4gICAgICBjYXNlICdsdmwxX2Fic3VyZF9yYWluJzoge1xuICAgICAgICBjb25zdCBjbG91ZCA9IHRoaXMuYWN0b3JzLmNsb3VkIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgY29uc3QgbWF5YSA9IHRoaXMuYWN0b3JzLm1heWEgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAoY2xvdWQpIHtcbiAgICAgICAgICBjb25zdCB3YWxrWCA9IE1hdGguc2luKHQgKiAxLjQpICogNzUgKyA1NTtcbiAgICAgICAgICBjb25zdCBib2IgPSBNYXRoLmFicyhNYXRoLnNpbih0ICogNS4yKSkgKiAtMTI7XG4gICAgICAgICAgY2xvdWQuc2V0UG9zaXRpb24od2Fsa1gsIGZsb29yWSAtIDg2ICsgYm9iKTtcblxuICAgICAgICAgIC8vIEdvb2Z5IGNhcnRvb24gc3RpY2sgbGVncyAmIHNuZWFrZXJzIHdhbGtpbmcgdW5kZXIgdGhlIHJhaW5jbG91ZCFcbiAgICAgICAgICBjb25zdCBzdHJpZGUgPSBNYXRoLnNpbih0ICogNS4yKSAqIDI0O1xuICAgICAgICAgIGcubGluZVN0eWxlKDUsIDB4MWUxYjJlLCAxKTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHdhbGtYIC0gMTgsIGZsb29yWSAtIDQwICsgYm9iLCB3YWxrWCAtIDE4ICsgc3RyaWRlLCBmbG9vclkgLSA4KTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHdhbGtYICsgMTgsIGZsb29yWSAtIDQwICsgYm9iLCB3YWxrWCArIDE4IC0gc3RyaWRlLCBmbG9vclkgLSA4KTtcbiAgICAgICAgICB0aGlzLmRyYXdDYXJ0b29uU25lYWtlcihnLCB3YWxrWCAtIDE0ICsgc3RyaWRlLCBmbG9vclkgLSA2LCBNYXRoLnNpbih0ICogNS4yKSAqIDAuMjUpO1xuICAgICAgICAgIHRoaXMuZHJhd0NhcnRvb25TbmVha2VyKGcsIHdhbGtYICsgMjIgLSBzdHJpZGUsIGZsb29yWSAtIDYsIC1NYXRoLnNpbih0ICogNS4yKSAqIDAuMjUpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChtYXlhKSB7XG4gICAgICAgICAgbWF5YS5zZXRBbmdsZShNYXRoLnNpbih0ICogMi40KSAqIDIuNSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDFfYWJzdXJkX3Nob2VzJzoge1xuICAgICAgICBjb25zdCBjbG91ZCA9IHRoaXMuYWN0b3JzLmNsb3VkIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGNsb3VkKSB7XG4gICAgICAgICAgY2xvdWQuc2V0UG9zaXRpb24oNjAgKyBNYXRoLnNpbih0ICogMS4yKSAqIDMwLCAtODIgKyBNYXRoLnNpbih0ICogMi41KSAqIDYpO1xuICAgICAgICB9XG4gICAgICAgIC8vIEVtcHR5IHNuZWFrZXJzIG1hcmNoaW5nIGJ5IHRoZW1zZWx2ZXMhXG4gICAgICAgIGNvbnN0IHdhbGtYID0gTWF0aC5zaW4odCAqIDEuNikgKiA4NSArIDY1O1xuICAgICAgICBjb25zdCBzdGVwQSA9IE1hdGguc2luKHQgKiA2KSAqIDI0O1xuICAgICAgICBjb25zdCBsaWZ0QSA9IE1hdGgubWF4KDAsIE1hdGguY29zKHQgKiA2KSkgKiAtMTg7XG4gICAgICAgIGNvbnN0IGxpZnRCID0gTWF0aC5tYXgoMCwgLU1hdGguY29zKHQgKiA2KSkgKiAtMTg7XG4gICAgICAgIHRoaXMuZHJhd0NhcnRvb25TbmVha2VyKGcsIHdhbGtYIC0gMTggKyBzdGVwQSwgZmxvb3JZIC0gMTIgKyBsaWZ0QSwgTWF0aC5zaW4odCAqIDYpICogMC4yNSk7XG4gICAgICAgIHRoaXMuZHJhd0NhcnRvb25TbmVha2VyKGcsIHdhbGtYICsgMTggLSBzdGVwQSwgZmxvb3JZIC0gMTIgKyBsaWZ0QiwgLU1hdGguc2luKHQgKiA2KSAqIDAuMjUpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsMV9maXhlZCc6IHtcbiAgICAgICAgY29uc3QgbWF5YSA9IHRoaXMuYWN0b3JzLm1heWEgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgICAgICBjb25zdCBjbG91ZCA9IHRoaXMuYWN0b3JzLmNsb3VkIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgY29uc3Qgd2Fsa1ggPSBNYXRoLnNpbih0ICogMS4yKSAqIDkwO1xuICAgICAgICBpZiAobWF5YSkge1xuICAgICAgICAgIG1heWEuc2V0UG9zaXRpb24od2Fsa1gsIGZsb29yWSArIE1hdGguYWJzKE1hdGguc2luKHQgKiA1LjUpKSAqIC05KTtcbiAgICAgICAgICBtYXlhLnNldEFuZ2xlKE1hdGguc2luKHQgKiA1LjUpICogMy41KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoY2xvdWQpIHtcbiAgICAgICAgICBjbG91ZC5zZXRQb3NpdGlvbih3YWxrWCArIDEyLCAtODggKyBNYXRoLnNpbih0ICogMi40KSAqIDUpO1xuICAgICAgICB9XG4gICAgICAgIC8vIFJhaW5kcm9wcyBmYWxsaW5nIGNsZWFubHkgb250byB0aGUgc2lkZXdhbGtcbiAgICAgICAgZy5maWxsU3R5bGUoMHgzYTg2ZmYsIDAuODUpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHJ4ID0gd2Fsa1ggLSA1NSArIGkgKiAxNjtcbiAgICAgICAgICBjb25zdCByeSA9IC00NSArICgodCAqIDE3MCArIGkgKiAyOCkgJSAxNjUpO1xuICAgICAgICAgIGcuZmlsbEVsbGlwc2UocngsIHJ5LCA1LCAxMSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDJfYWJzdXJkX2RvZyc6IHtcbiAgICAgICAgY29uc3QgZG9nID0gdGhpcy5hY3RvcnMuZG9nIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGRvZykge1xuICAgICAgICAgIGNvbnN0IGJvdW5jZSA9IE1hdGguc2luKHQgKiA0KSAqIDM7XG4gICAgICAgICAgZG9nLnNldFkoZmxvb3JZICsgYm91bmNlKTtcbiAgICAgICAgICB0aGlzLmRyYXdDaGVlc2VEcmFwZXMoZywgZG9nLnggLSAxMCwgZmxvb3JZIC0gOTQgKyBib3VuY2UsIDEwOCwgdCk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDJfYWJzdXJkX2xlbyc6IHtcbiAgICAgICAgY29uc3QgbGVvID0gdGhpcy5hY3RvcnMubGVvIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGxlbykge1xuICAgICAgICAgIGNvbnN0IHdvYmJsZSA9IE1hdGguc2luKHQgKiA1KSAqIDM7XG4gICAgICAgICAgbGVvLnNldEFuZ2xlKHdvYmJsZSk7XG4gICAgICAgICAgdGhpcy5kcmF3Q2hlZXNlRHJhcGVzKGcsIGxlby54LCBmbG9vclkgLSAxNjUsIDg2LCB0KTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsMl9maXhlZCc6IHtcbiAgICAgICAgY29uc3QgZG9nID0gdGhpcy5hY3RvcnMuZG9nIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgY29uc3QgcGl6emEgPSB0aGlzLmFjdG9ycy5waXp6YSBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChkb2cpIHtcbiAgICAgICAgICBkb2cuc2V0UG9zaXRpb24oNDggKyBNYXRoLnNpbih0ICogMy41KSAqIDgsIGZsb29yWSArIE1hdGguYWJzKE1hdGguc2luKHQgKiA2KSkgKiAtNik7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHBpenphKSB7XG4gICAgICAgICAgcGl6emEuc2V0WShmbG9vclkgLSAxNCArIE1hdGguc2luKHQgKiAzKSAqIDMpO1xuICAgICAgICAgIC8vIFdhcm0gc3RlYW0gbGluZXMgcmlzaW5nIGZyb20gY2hlZXN5IHBpenphXG4gICAgICAgICAgZy5saW5lU3R5bGUoMywgMHhmZmZmZmYsIDAuODUpO1xuICAgICAgICAgIGZvciAobGV0IGkgPSAtMTsgaSA8PSAxOyBpKyspIHtcbiAgICAgICAgICAgIGNvbnN0IHN4ID0gcGl6emEueCArIGkgKiAxODtcbiAgICAgICAgICAgIGNvbnN0IHN5ID0gcGl6emEueSAtIDQyIC0gKCh0ICogMjggKyAoaSArIDEpICogMTIpICUgMjgpO1xuICAgICAgICAgICAgZy5saW5lQmV0d2VlbihzeCwgc3ksIHN4ICsgTWF0aC5zaW4odCAqIDUgKyBpKSAqIDUsIHN5IC0gMTYpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsM19hYnN1cmRfY2hlZic6IHtcbiAgICAgICAgY29uc3QgY2hlZiA9IHRoaXMuYWN0b3JzLmNoZWYgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgICAgICBjb25zdCB0b2FzdCA9IHRoaXMuYWN0b3JzLnRvYXN0IGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGNoZWYpIHtcbiAgICAgICAgICBjaGVmLnNldEFuZ2xlKE1hdGguc2luKHQgKiA3KSAqIDQpO1xuICAgICAgICAgIHRoaXMuZHJhd1Ntb2tlUHVmZnMoZywgY2hlZi54LCBmbG9vclkgLSAxNzAsIHQpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0b2FzdCkge1xuICAgICAgICAgIHRvYXN0LnNldFkoZmxvb3JZIC0gMzQgKyBNYXRoLnNpbih0ICogNCkgKiA2KTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsM19hYnN1cmRfdHJhc2gnOiB7XG4gICAgICAgIHRoaXMuZHJhd1RyYXNoQ2FuKGcsIDE2NSwgZmxvb3JZLCB0cnVlKTtcbiAgICAgICAgdGhpcy5kcmF3U21va2VQdWZmcyhnLCAxNjUsIGZsb29yWSAtIDgyLCB0KTtcbiAgICAgICAgY29uc3QgdG9hc3QgPSB0aGlzLmFjdG9ycy50b2FzdCBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICh0b2FzdCkgdG9hc3Quc2V0WShmbG9vclkgLSAzNiArIE1hdGguc2luKHQgKiA0KSAqIDUpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsM19maXhlZCc6IHtcbiAgICAgICAgdGhpcy5kcmF3VHJhc2hDYW4oZywgMTY1LCBmbG9vclksIGZhbHNlKTtcbiAgICAgICAgY29uc3QgdG9hc3QgPSB0aGlzLmFjdG9ycy50b2FzdCBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICh0b2FzdCkge1xuICAgICAgICAgIGNvbnN0IGFyYyA9ICh0ICogMC44NSkgJSAxO1xuICAgICAgICAgIGNvbnN0IHR4ID0gUGhhc2VyLk1hdGguTGluZWFyKC0yMCwgMTY1LCBhcmMpO1xuICAgICAgICAgIGNvbnN0IHR5ID0gZmxvb3JZIC0gODggLSBNYXRoLnNpbihhcmMgKiBNYXRoLlBJKSAqIDc1ICsgYXJjICogMjY7XG4gICAgICAgICAgdG9hc3Quc2V0UG9zaXRpb24odHgsIHR5KTtcbiAgICAgICAgICB0b2FzdC5zZXRBbmdsZShhcmMgKiAzNjApO1xuICAgICAgICAgIHRoaXMuZHJhd1Ntb2tlUHVmZnMoZywgdHgsIHR5IC0gMjIsIHQpO1xuICAgICAgICB9XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdsdmw0X2Fic3VyZF9idWlsZGluZyc6IHtcbiAgICAgICAgY29uc3QgdG93ZXIgPSB0aGlzLmFjdG9ycy50b3dlciBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGNvbnN0IHBpZ2VvbiA9IHRoaXMuYWN0b3JzLnBpZ2VvbiBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmICh0b3dlcikge1xuICAgICAgICAgIGNvbnN0IGhvdmVyWSA9IC0xMiArIE1hdGguc2luKHQgKiA0LjUpICogMjY7XG4gICAgICAgICAgY29uc3QgaG92ZXJYID0gNDUgKyBNYXRoLnNpbih0ICogMS41KSAqIDQwO1xuICAgICAgICAgIHRvd2VyLnNldFBvc2l0aW9uKGhvdmVyWCwgaG92ZXJZKTtcbiAgICAgICAgICB0b3dlci5zZXRBbmdsZShNYXRoLnNpbih0ICogMy41KSAqIDcpO1xuXG4gICAgICAgICAgLy8gR2lhbnQgZmxhcHBpbmcgY2FydG9vbiBzcGVja2xlZCBncmF5IHBpZ2VvbiB3aW5ncyBhdHRhY2hlZCB0byB0aGUgc2t5c2NyYXBlciFcbiAgICAgICAgICBjb25zdCBmbGFwID0gTWF0aC5zaW4odCAqIDExKSAqIDM0O1xuICAgICAgICAgIGZvciAoY29uc3QgZGlyIG9mIFstMSwgMV0pIHtcbiAgICAgICAgICAgIGNvbnN0IHJvb3RYID0gaG92ZXJYICsgZGlyICogMjQ7XG4gICAgICAgICAgICBjb25zdCByb290WSA9IGhvdmVyWSAtIDg7XG4gICAgICAgICAgICBnLmxpbmVTdHlsZSgzLjUsIDB4MWUxYjJlLCAxKTtcbiAgICAgICAgICAgIGcuZmlsbFN0eWxlKDB4OTVhM2I4LCAxKTtcbiAgICAgICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgICAgICBnLm1vdmVUbyhyb290WCwgcm9vdFkgLSAxMik7XG4gICAgICAgICAgICBnLmxpbmVUbyhyb290WCArIGRpciAqIDExOCwgcm9vdFkgLSA1NCArIGZsYXApO1xuICAgICAgICAgICAgZy5saW5lVG8ocm9vdFggKyBkaXIgKiAxMDQsIHJvb3RZIC0gMTggKyBmbGFwICogMC43NSk7XG4gICAgICAgICAgICBnLmxpbmVUbyhyb290WCArIGRpciAqIDExMCwgcm9vdFkgKyAyICsgZmxhcCAqIDAuNik7XG4gICAgICAgICAgICBnLmxpbmVUbyhyb290WCArIGRpciAqIDgyLCByb290WSArIDIwICsgZmxhcCAqIDAuNDUpO1xuICAgICAgICAgICAgZy5saW5lVG8ocm9vdFgsIHJvb3RZICsgMTgpO1xuICAgICAgICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgICAgICAgIGcuZmlsbFBhdGgoKTtcbiAgICAgICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgICAgICAgLy8gRGFyayBncmF5IHNwZWNrbGVzIG9uIHRoZSB3aW5nc1xuICAgICAgICAgICAgZy5maWxsU3R5bGUoMHg1MjVkNzAsIDAuOSk7XG4gICAgICAgICAgICBnLmZpbGxDaXJjbGUocm9vdFggKyBkaXIgKiA0OCwgcm9vdFkgLSAxMCArIGZsYXAgKiAwLjM1LCA2KTtcbiAgICAgICAgICAgIGcuZmlsbENpcmNsZShyb290WCArIGRpciAqIDc0LCByb290WSAtIDIyICsgZmxhcCAqIDAuNTUsIDUpO1xuICAgICAgICAgICAgZy5maWxsQ2lyY2xlKHJvb3RYICsgZGlyICogNjgsIHJvb3RZICsgMiArIGZsYXAgKiAwLjQsIDUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICBpZiAocGlnZW9uKSB7XG4gICAgICAgICAgcGlnZW9uLnNldFkoZmxvb3JZICsgTWF0aC5hYnMoTWF0aC5zaW4odCAqIDUpKSAqIC01KTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsNF9maXhlZCc6IHtcbiAgICAgICAgY29uc3QgcGlnZW9uID0gdGhpcy5hY3RvcnMucGlnZW9uIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKHBpZ2Vvbikge1xuICAgICAgICAgIGNvbnN0IHB4ID0gKCh0ICogMTQwKSAlIDU4MCkgLSAyOTA7XG4gICAgICAgICAgY29uc3QgcHkgPSAtNDUgKyBNYXRoLnNpbih0ICogNykgKiAxODtcbiAgICAgICAgICBwaWdlb24uc2V0UG9zaXRpb24ocHgsIHB5KTtcbiAgICAgICAgICBwaWdlb24uc2V0QW5nbGUoTWF0aC5zaW4odCAqIDcpICogOCk7XG4gICAgICAgICAgLy8gU3BlZWQgbGluZXMgYmVoaW5kIGZseWluZyBwaWdlb25cbiAgICAgICAgICBnLmxpbmVTdHlsZSgzLCAweGZmZmZmZiwgMC44KTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHB4IC0gNjIsIHB5IC0gOCwgcHggLSAxMDIsIHB5IC0gOCk7XG4gICAgICAgICAgZy5saW5lQmV0d2VlbihweCAtIDU2LCBweSArIDEwLCBweCAtIDkyLCBweSArIDEwKTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsNV9hYnN1cmRfbWF5YSc6IHtcbiAgICAgICAgY29uc3QgbWF5YSA9IHRoaXMuYWN0b3JzLm1heWEgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgICAgICBjb25zdCBjYXQgPSB0aGlzLmFjdG9ycy5jYXQgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAobWF5YSkge1xuICAgICAgICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHQgKiA0KSAqIDM7XG4gICAgICAgICAgbWF5YS5zZXRZKGZsb29yWSArIGJvYik7XG4gICAgICAgICAgLy8gR2lhbnQgcmVkIGNhdCBjb2xsYXIgd2l0aCBqaW5nbGluZyBnb2xkIGJlbGwgb24gTWF5YSdzIG5lY2shXG4gICAgICAgICAgY29uc3QgbnggPSBtYXlhLnggKyAyO1xuICAgICAgICAgIGNvbnN0IG55ID0gZmxvb3JZIC0gMTI2ICsgYm9iO1xuICAgICAgICAgIGcubGluZVN0eWxlKDMuNSwgMHgxZTFiMmUsIDEpO1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4ZWY0NzZmLCAxKTtcbiAgICAgICAgICBnLmZpbGxSb3VuZGVkUmVjdChueCAtIDI2LCBueSAtIDYsIDUyLCAxMywgNik7XG4gICAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChueCAtIDI2LCBueSAtIDYsIDUyLCAxMywgNik7XG4gICAgICAgICAgLy8gSmluZ2xpbmcgYmVsbFxuICAgICAgICAgIGNvbnN0IHN3aW5nID0gTWF0aC5zaW4odCAqIDEwKSAqIDU7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHhmZmI3MDMsIDEpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShueCArIHN3aW5nLCBueSArIDE0LCA5KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShueCArIHN3aW5nLCBueSArIDE0LCA5KTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoY2F0KSB7XG4gICAgICAgICAgY2F0LnNldEFuZ2xlKE1hdGguc2luKHQgKiAzKSAqIDMpO1xuICAgICAgICB9XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdsdmw1X2ZpeGVkJzoge1xuICAgICAgICBjb25zdCBtYXlhID0gdGhpcy5hY3RvcnMubWF5YSBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGNvbnN0IGNhdCA9IHRoaXMuYWN0b3JzLmNhdCBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChtYXlhKSBtYXlhLnNldFkoZmxvb3JZICsgTWF0aC5hYnMoTWF0aC5zaW4odCAqIDQpKSAqIC00KTtcbiAgICAgICAgaWYgKGNhdCkge1xuICAgICAgICAgIGNvbnN0IGJvYiA9IE1hdGguYWJzKE1hdGguc2luKHQgKiA1KSkgKiAtNTtcbiAgICAgICAgICBjYXQuc2V0WShmbG9vclkgKyBib2IpO1xuICAgICAgICAgIC8vIEN1dGUgcmVkIGNvbGxhciArIGJlbGwgb24gdGhlIHRhYmJ5IGNhdCFcbiAgICAgICAgICBjb25zdCBjeCA9IGNhdC54ICsgMTY7XG4gICAgICAgICAgY29uc3QgY3kgPSBmbG9vclkgLSA2MiArIGJvYjtcbiAgICAgICAgICBnLmxpbmVTdHlsZSgyLjUsIDB4MWUxYjJlLCAxKTtcbiAgICAgICAgICBnLmZpbGxTdHlsZSgweGVmNDc2ZiwgMSk7XG4gICAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoY3ggLSAxOCwgY3kgLSA0LCAzNiwgOSwgNCk7XG4gICAgICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIDE4LCBjeSAtIDQsIDM2LCA5LCA0KTtcbiAgICAgICAgICBnLmZpbGxTdHlsZSgweGZmYjcwMywgMSk7XG4gICAgICAgICAgZy5maWxsQ2lyY2xlKGN4ICsgOCwgY3kgKyA5LCA2KTtcbiAgICAgICAgICBnLnN0cm9rZUNpcmNsZShjeCArIDgsIGN5ICsgOSwgNik7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDZfYWJzdXJkX2JhY2twYWNrJzoge1xuICAgICAgICBjb25zdCBiYWcgPSB0aGlzLmFjdG9ycy5iYWNrcGFjayBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChiYWcpIHtcbiAgICAgICAgICBjb25zdCBzeCA9IE1hdGguc2luKHQgKiAyLjIpICogMTEwICsgNjA7XG4gICAgICAgICAgY29uc3QgYm91bmNlID0gTWF0aC5hYnMoTWF0aC5zaW4odCAqIDEwKSkgKiAtMTQ7XG4gICAgICAgICAgYmFnLnNldFBvc2l0aW9uKHN4LCBmbG9vclkgLSA2NiArIGJvdW5jZSk7XG4gICAgICAgICAgYmFnLnNldEFuZ2xlKDEyICsgTWF0aC5zaW4odCAqIDEwKSAqIDgpO1xuICAgICAgICAgIGNvbnN0IHN0cmlkZSA9IE1hdGguc2luKHQgKiAxMCkgKiAyODtcbiAgICAgICAgICBnLmxpbmVTdHlsZSg1LCAweDFlMWIyZSwgMSk7XG4gICAgICAgICAgZy5saW5lQmV0d2VlbihzeCAtIDE0LCBmbG9vclkgLSAyNiArIGJvdW5jZSwgc3ggLSAxNCArIHN0cmlkZSwgZmxvb3JZIC0gOCk7XG4gICAgICAgICAgZy5saW5lQmV0d2VlbihzeCArIDE0LCBmbG9vclkgLSAyNiArIGJvdW5jZSwgc3ggKyAxNCAtIHN0cmlkZSwgZmxvb3JZIC0gOCk7XG4gICAgICAgICAgdGhpcy5kcmF3Q2FydG9vblNuZWFrZXIoZywgc3ggLSAxMCArIHN0cmlkZSwgZmxvb3JZIC0gNiwgTWF0aC5zaW4odCAqIDEwKSAqIDAuMzUpO1xuICAgICAgICAgIHRoaXMuZHJhd0NhcnRvb25TbmVha2VyKGcsIHN4ICsgMTggLSBzdHJpZGUsIGZsb29yWSAtIDYsIC1NYXRoLnNpbih0ICogMTApICogMC4zNSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDZfYWJzdXJkX3NpZGV3YWxrJzoge1xuICAgICAgICBjb25zdCBzeCA9IE1hdGguc2luKHQgKiAyLjEpICogOTAgKyA3MDtcbiAgICAgICAgY29uc3QgYm91bmNlID0gTWF0aC5hYnMoTWF0aC5zaW4odCAqIDkpKSAqIC0xMjtcbiAgICAgICAgZy5saW5lU3R5bGUoMy41LCAweDFlMWIyZSwgMSk7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZDhkMmM1LCAxKTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3Qoc3ggLSA2OCwgZmxvb3JZIC0gNTggKyBib3VuY2UsIDEzNiwgMzAsIDYpO1xuICAgICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHN4IC0gNjgsIGZsb29yWSAtIDU4ICsgYm91bmNlLCAxMzYsIDMwLCA2KTtcbiAgICAgICAgY29uc3Qgc3RyaWRlID0gTWF0aC5zaW4odCAqIDkpICogMjY7XG4gICAgICAgIGcubGluZVN0eWxlKDUsIDB4MWUxYjJlLCAxKTtcbiAgICAgICAgZy5saW5lQmV0d2VlbihzeCAtIDIwLCBmbG9vclkgLSAyOCArIGJvdW5jZSwgc3ggLSAyMCArIHN0cmlkZSwgZmxvb3JZIC0gOCk7XG4gICAgICAgIGcubGluZUJldHdlZW4oc3ggKyAyMCwgZmxvb3JZIC0gMjggKyBib3VuY2UsIHN4ICsgMjAgLSBzdHJpZGUsIGZsb29yWSAtIDgpO1xuICAgICAgICB0aGlzLmRyYXdDYXJ0b29uU25lYWtlcihnLCBzeCAtIDE2ICsgc3RyaWRlLCBmbG9vclkgLSA2LCAwLjIpO1xuICAgICAgICB0aGlzLmRyYXdDYXJ0b29uU25lYWtlcihnLCBzeCArIDI0IC0gc3RyaWRlLCBmbG9vclkgLSA2LCAtMC4yKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDZfZml4ZWQnOiB7XG4gICAgICAgIGNvbnN0IG1heWEgPSB0aGlzLmFjdG9ycy5tYXlhIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKG1heWEpIHtcbiAgICAgICAgICBjb25zdCBzeCA9IE1hdGguc2luKHQgKiAxLjkpICogMTE1O1xuICAgICAgICAgIG1heWEuc2V0UG9zaXRpb24oc3gsIGZsb29yWSArIE1hdGguYWJzKE1hdGguc2luKHQgKiA5KSkgKiAtMTEpO1xuICAgICAgICAgIG1heWEuc2V0QW5nbGUoNyArIE1hdGguc2luKHQgKiA5KSAqIDUpO1xuICAgICAgICAgIC8vIEZsdXR0ZXJpbmcgbm90ZWJvb2sgZmFsbGluZyBiZWhpbmQgTWF5YVxuICAgICAgICAgIGNvbnN0IG54ID0gc3ggLSA3ODtcbiAgICAgICAgICBjb25zdCBueSA9IGZsb29yWSAtIDY4ICsgTWF0aC5zaW4odCAqIDUpICogMTg7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMi41LCAweDFlMWIyZSwgMSk7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHgzYTg2ZmYsIDEpO1xuICAgICAgICAgIGcuZmlsbFJlY3QobnggLSAxNCwgbnkgLSAxOCwgMjgsIDM0KTtcbiAgICAgICAgICBnLnN0cm9rZVJlY3QobnggLSAxNCwgbnkgLSAxOCwgMjgsIDM0KTtcbiAgICAgICAgfVxuICAgICAgICBicmVhaztcbiAgICAgIH1cblxuICAgICAgY2FzZSAnbHZsN19hYnN1cmRfdG91cmlzdCc6IHtcbiAgICAgICAgY29uc3QgdG91cmlzdCA9IHRoaXMuYWN0b3JzLnRvdXJpc3QgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgICAgICBpZiAodG91cmlzdCkge1xuICAgICAgICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHQgKiA0KSAqIDM7XG4gICAgICAgICAgdG91cmlzdC5zZXRZKGZsb29yWSArIGJvYik7XG4gICAgICAgICAgdGhpcy5kcmF3Q2hlZkhhdChnLCB0b3VyaXN0LngsIGZsb29yWSAtIDIwNCArIGJvYiwgMS4xNSk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIGNhc2UgJ2x2bDdfYWJzdXJkX3BpenphJzoge1xuICAgICAgICBjb25zdCBwaXp6YSA9IHRoaXMuYWN0b3JzLnBpenphIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKHBpenphKSB7XG4gICAgICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odCAqIDQuNSkgKiA1O1xuICAgICAgICAgIHBpenphLnNldFkoZmxvb3JZIC0gNDIgKyBib2IpO1xuICAgICAgICAgIHRoaXMuZHJhd0NoZWZIYXQoZywgcGl6emEueCwgZmxvb3JZIC0gNzYgKyBib2IsIDAuOTUpO1xuICAgICAgICB9XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICBjYXNlICdsdmw3X2ZpeGVkJzoge1xuICAgICAgICBjb25zdCBjaGVmID0gdGhpcy5hY3RvcnMuY2hlZiBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGNvbnN0IHBpenphID0gdGhpcy5hY3RvcnMucGl6emEgYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlIHwgdW5kZWZpbmVkO1xuICAgICAgICBjb25zdCB0b3VyaXN0ID0gdGhpcy5hY3RvcnMudG91cmlzdCBhcyBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UgfCB1bmRlZmluZWQ7XG4gICAgICAgIGlmIChjaGVmKSBjaGVmLnNldFkoZmxvb3JZICsgTWF0aC5hYnMoTWF0aC5zaW4odCAqIDQuNSkpICogLTUpO1xuICAgICAgICBpZiAocGl6emEpIHtcbiAgICAgICAgICBwaXp6YS5zZXRQb3NpdGlvbihNYXRoLnNpbih0ICogMi41KSAqIDI4LCBmbG9vclkgLSA1OCArIE1hdGguc2luKHQgKiA1KSAqIDQpO1xuICAgICAgICB9XG4gICAgICAgIGlmICh0b3VyaXN0KSB0b3VyaXN0LnNldFkoZmxvb3JZICsgTWF0aC5hYnMoTWF0aC5zaW4odCAqIDQuNSArIDEpKSAqIC01KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgTGV2ZWxEZWYsIExpdGVyYWxFdmFsUmVzdWx0LCBQaHJhc2VUaWxlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGlkeE9mKHRpbGVzOiBQaHJhc2VUaWxlW10sIGlkOiBzdHJpbmcpOiBudW1iZXIge1xuICByZXR1cm4gdGlsZXMuZmluZEluZGV4KCh0KSA9PiB0LmlkID09PSBpZCk7XG59XG5cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsRGVmW10gPSBbXG4gIC8vIDEuIERBTkdMSU5HIE1PRElGSUVSIFx1MjAxNCBUaGUgV2Fsa2luZyBSYWluY2xvdWRcbiAge1xuICAgIGlkOiAxLFxuICAgIHRpdGxlOiAnU0NFTkUgMTogVEhFIFdBTEtJTkcgUkFJTkNMT1VEJyxcbiAgICBraW5kOiAnZGFuZ2xpbmcnLFxuICAgIGJhY2tkcm9wOiAnc3RhZ2Vfc3RyZWV0JyxcbiAgICBkaXJlY3RpdmU6ICdXaG8gaXMgXCJ3YWxraW5nIHRvIHNjaG9vbFwiPyBTdXBwbHkgdGhlIHRydWUgc3ViamVjdCBjbGF1c2UgZnJvbSB0aGUgdHJheSEnLFxuICAgIGluaXRpYWxUaWxlczogW1xuICAgICAgeyBpZDogJ21vZCcsIHRleHQ6ICdXYWxraW5nIHRvIHNjaG9vbCwnLCBpc01vZGlmaWVyOiB0cnVlLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdzdWJqJywgdGV4dDogJ3RoZSByYWluIHNvYWtlZCBNYXlhXFwncyBzaG9lcycsIGlzU3ViamVjdFNsb3Q6IHRydWUgfSxcbiAgICBdLFxuICAgIHN1cHBseU9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyYWluJyxcbiAgICAgICAgdGV4dDogJ3RoZSByYWluIHNvYWtlZCBNYXlhXFwncyBzaG9lcycsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDFfYWJzdXJkX3JhaW4nLFxuICAgICAgICBsaXRlcmFsQ2FwdGlvbjogJ0xJVEVSQUwgRU5HSU5FOiBBIGdydW1weSByYWluY2xvdWQgd2Fsa3MgdG8gc2Nob29sIGluIHNuZWFrZXJzIScsXG4gICAgICAgIGRpYWdub3NpczogJ1wiV2Fsa2luZyB0byBzY2hvb2xcIiBpcyByaWdodCBuZXh0IHRvIFwidGhlIHJhaW4sXCIgc28gdGhlIGVuZ2luZSB0aGlua3MgdGhlIHJhaW5jbG91ZCBpcyB3YWxraW5nIScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ21heWEnLFxuICAgICAgICB0ZXh0OiAnTWF5YSBnb3QgaGVyIHNob2VzIHNvYWtlZCBieSB0aGUgcmFpbicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgc2NlbmVWYXJpYW50OiAnbHZsMV9maXhlZCcsXG4gICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IE1heWEgd2Fsa3MgdG8gc2Nob29sIHdoaWxlIHJhaW4gZmFsbHMgZnJvbSBhYm92ZSEnLFxuICAgICAgICBkaWFnbm9zaXM6ICdOYWlsZWQgaXQhIFB1dHRpbmcgTWF5YSByaWdodCBhZnRlciBcIldhbGtpbmcgdG8gc2Nob29sLFwiIGZpeGVzIHRoZSBkYW5nbGluZyBtb2RpZmllci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzaG9lcycsXG4gICAgICAgIHRleHQ6ICdNYXlhXFwncyBzaG9lcyB3ZXJlIHNvYWtlZCBieSB0aGUgcmFpbicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDFfYWJzdXJkX3Nob2VzJyxcbiAgICAgICAgbGl0ZXJhbENhcHRpb246ICdMSVRFUkFMIEVOR0lORTogRW1wdHkgYmx1ZSBzbmVha2VycyBtYXJjaCB0byBzY2hvb2wgYWxsIGJ5IHRoZW1zZWx2ZXMhJyxcbiAgICAgICAgZGlhZ25vc2lzOiAnV2F0Y2ggb3V0ISBcIk1heWFcXCdzIHNob2VzXCIgaXMgcmlnaHQgYWZ0ZXIgXCJXYWxraW5nIHRvIHNjaG9vbCxcIiBzbyB0aGUgc2hvZXMgYXJlIHdhbGtpbmcgc29sbyEnLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGhpbnRUZXh0OiAnQXNrIHlvdXJzZWxmOiBXSE8gd2FzIHdhbGtpbmcgdG8gc2Nob29sPyBQaWNrIHRoZSBjbGF1c2UgdGhhdCBzdGFydHMgd2l0aCB0aGF0IHBlcnNvbiEnLFxuICAgIGZpeGVkRXhwbGFuYXRpb246ICdNYXlhIGlzIG5vdyB0aGUgc3ViamVjdCBpbW1lZGlhdGVseSBmb2xsb3dpbmcgXCJXYWxraW5nIHRvIHNjaG9vbCxcIiEnLFxuICAgIGV2YWx1YXRlKF90aWxlcywgc2VsZWN0ZWRTdXBwbHlJZCk6IExpdGVyYWxFdmFsUmVzdWx0IHtcbiAgICAgIGNvbnN0IGNob2ljZSA9IHRoaXMuc3VwcGx5T3B0aW9ucyEuZmluZCgobykgPT4gby5pZCA9PT0gc2VsZWN0ZWRTdXBwbHlJZCkgPz8gdGhpcy5zdXBwbHlPcHRpb25zIVswXTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGlzRml4ZWQ6IGNob2ljZS5pc0NvcnJlY3QsXG4gICAgICAgIHNjZW5lVmFyaWFudDogY2hvaWNlLnNjZW5lVmFyaWFudCxcbiAgICAgICAgbGl0ZXJhbENhcHRpb246IGNob2ljZS5saXRlcmFsQ2FwdGlvbixcbiAgICAgICAgZGlhZ25vc2lzOiBjaG9pY2UuZGlhZ25vc2lzLFxuICAgICAgICBoaWdobGlnaHRUaWxlSWQ6ICdzdWJqJyxcbiAgICAgIH07XG4gICAgfSxcbiAgICBnZXRTb2x1dGlvbjogKCkgPT4gKHsgdGlsZU9yZGVyOiBbJ21vZCcsICdzdWJqJ10sIHN1cHBseUlkOiAnbWF5YScgfSksXG4gIH0sXG5cbiAgLy8gMi4gTUlTUExBQ0VEIE1PRElGSUVSIFx1MjAxNCBDaGVlc3kgU2l0dWF0aW9uXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1NDRU5FIDI6IENIRUVTWSBTSVRVQVRJT04nLFxuICAgIGtpbmQ6ICdtaXNwbGFjZWQnLFxuICAgIGJhY2tkcm9wOiAnc3RhZ2Vfa2l0Y2hlbicsXG4gICAgZGlyZWN0aXZlOiAnRHJhZyBvciB0YXAgdG8gbW92ZSB0aGUgbW9kaWZpZXIgcmlnaHQgbmV4dCB0byB3aGF0IGlzIGFjdHVhbGx5IGNvdmVyZWQgaW4gY2hlZXNlIScsXG4gICAgaW5pdGlhbFRpbGVzOiBbXG4gICAgICB7IGlkOiAnbGVvJywgdGV4dDogJ0xlbycgfSxcbiAgICAgIHsgaWQ6ICdkb2cnLCB0ZXh0OiAnZmVkIGhpcyBkb2cnIH0sXG4gICAgICB7IGlkOiAnbW9kJywgdGV4dDogJ2NvdmVyZWQgaW4gbWVsdGVkIGNoZWVzZScsIGlzTW9kaWZpZXI6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdwaXp6YScsIHRleHQ6ICdhIHNsaWNlIG9mIHBpenphJyB9LFxuICAgIF0sXG4gICAgaGludFRleHQ6ICdJcyB0aGUgZG9nIGNvdmVyZWQgaW4gbWVsdGVkIGNoZWVzZSwgb3IgaXMgdGhlIHBpenphPyBNb3ZlIHRoZSB5ZWxsb3cgcGhyYXNlIHJpZ2h0IGFmdGVyIFwiYSBzbGljZSBvZiBwaXp6YVwiIScsXG4gICAgZml4ZWRFeHBsYW5hdGlvbjogJ01vdmluZyBcImNvdmVyZWQgaW4gbWVsdGVkIGNoZWVzZVwiIG5leHQgdG8gXCJhIHNsaWNlIG9mIHBpenphXCIgc2F2ZXMgdGhlIGRvZyBmcm9tIGEgY2hlZXNlIGJhdGghJyxcbiAgICBldmFsdWF0ZSh0aWxlcyk6IExpdGVyYWxFdmFsUmVzdWx0IHtcbiAgICAgIGNvbnN0IG1vZElkeCA9IGlkeE9mKHRpbGVzLCAnbW9kJyk7XG4gICAgICBjb25zdCBwaXp6YUlkeCA9IGlkeE9mKHRpbGVzLCAncGl6emEnKTtcbiAgICAgIGNvbnN0IGRvZ0lkeCA9IGlkeE9mKHRpbGVzLCAnZG9nJyk7XG4gICAgICBjb25zdCBsZW9JZHggPSBpZHhPZih0aWxlcywgJ2xlbycpO1xuXG4gICAgICBpZiAobGVvSWR4ID09PSAwICYmIGRvZ0lkeCA9PT0gMSAmJiBwaXp6YUlkeCA9PT0gMiAmJiBtb2RJZHggPT09IDMpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpc0ZpeGVkOiB0cnVlLFxuICAgICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDJfZml4ZWQnLFxuICAgICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IExlbyBzZXJ2ZXMgaGlzIGhhcHB5IGRvZyBhIGdvb2V5IGNoZWVzeSBwaXp6YSBzbGljZSEnLFxuICAgICAgICAgIGRpYWdub3NpczogJ0RlbGljaW91c2x5IGNsZWFyISBUaGUgY2hlZXNlIGlzIGZpbmFsbHkgb24gdGhlIHBpenphLCBub3QgdGhlIHB1cC4nLFxuICAgICAgICAgIGhpZ2hsaWdodFRpbGVJZDogJ21vZCcsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICBpZiAobW9kSWR4ID09PSBsZW9JZHggKyAxIHx8IG1vZElkeCA9PT0gMCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGlzRml4ZWQ6IGZhbHNlLFxuICAgICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDJfYWJzdXJkX2xlbycsXG4gICAgICAgICAgbGl0ZXJhbENhcHRpb246ICdMSVRFUkFMIEVOR0lORTogTGVvIGhpbXNlbGYgaXMgY29tcGxldGVseSBkcmVuY2hlZCBpbiBtZWx0ZWQgY2hlZXNlIScsXG4gICAgICAgICAgZGlhZ25vc2lzOiAnTm93IFwiY292ZXJlZCBpbiBtZWx0ZWQgY2hlZXNlXCIgc2l0cyBuZXh0IHRvIExlb1x1MjAxNHNvIExlbyBnZXRzIHRoZSBjaGVlc2Ugc2hvd2VyIScsXG4gICAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnbW9kJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIGlmIChtb2RJZHggPT09IGRvZ0lkeCArIDEpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpc0ZpeGVkOiBmYWxzZSxcbiAgICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmwyX2Fic3VyZF9kb2cnLFxuICAgICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IFRoZSBwb29yIGRvZyBpcyBkcmFwZWQgaW4gZHJpcHBpbmcgbWVsdGVkIGNoZWVzZSEnLFxuICAgICAgICAgIGRpYWdub3NpczogJ1wiY292ZXJlZCBpbiBtZWx0ZWQgY2hlZXNlXCIgaXMgc2l0dGluZyByaWdodCBhZnRlciBcImhpcyBkb2dcIiBpbnN0ZWFkIG9mIFwiYSBzbGljZSBvZiBwaXp6YVwiIScsXG4gICAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnbW9kJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7XG4gICAgICAgIGlzRml4ZWQ6IGZhbHNlLFxuICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmwyX2Fic3VyZF9kb2cnLFxuICAgICAgICBsaXRlcmFsQ2FwdGlvbjogJ0xJVEVSQUwgRU5HSU5FOiBTY3JhbWJsZWQgdGFrZSEgS2VlcCBcIkxlbyBmZWQgaGlzIGRvZyBhIHNsaWNlIG9mIHBpenphXCIgaW4gb3JkZXIuJyxcbiAgICAgICAgZGlhZ25vc2lzOiAnS2VlcCB0aGUgbWFpbiBzZW50ZW5jZSBcIkxlbyBmZWQgaGlzIGRvZyBhIHNsaWNlIG9mIHBpenphXCIgaW4gb3JkZXIsIHdpdGggdGhlIG1vZGlmaWVyIGF0IHRoZSBlbmQuJyxcbiAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnbW9kJyxcbiAgICAgIH07XG4gICAgfSxcbiAgICBnZXRTb2x1dGlvbjogKCkgPT4gKHsgdGlsZU9yZGVyOiBbJ2xlbycsICdkb2cnLCAncGl6emEnLCAnbW9kJ10sIHN1cHBseUlkOiBudWxsIH0pLFxuICB9LFxuXG4gIC8vIDMuIERBTkdMSU5HIE1PRElGSUVSIFx1MjAxNCBUaGUgQ2hhcnJlZCBDaGVmXG4gIHtcbiAgICBpZDogMyxcbiAgICB0aXRsZTogJ1NDRU5FIDM6IFRIRSBDSEFSUkVEIENIRUYnLFxuICAgIGtpbmQ6ICdkYW5nbGluZycsXG4gICAgYmFja2Ryb3A6ICdzdGFnZV9raXRjaGVuJyxcbiAgICBkaXJlY3RpdmU6ICdXaGF0IHdhcyBcImJ1cm50IHRvIGEgY3Jpc3BcIj8gU3VwcGx5IHRoZSB0cnVlIHN1YmplY3QgY2xhdXNlIGZyb20gdGhlIHRyYXkhJyxcbiAgICBpbml0aWFsVGlsZXM6IFtcbiAgICAgIHsgaWQ6ICdtb2QnLCB0ZXh0OiAnQnVybnQgdG8gYSBjcmlzcCwnLCBpc01vZGlmaWVyOiB0cnVlLCBsb2NrZWQ6IHRydWUgfSxcbiAgICAgIHsgaWQ6ICdzdWJqJywgdGV4dDogJ3RoZSBjaGVmIHRvc3NlZCB0aGUgdG9hc3QgaW4gdGhlIHRyYXNoJywgaXNTdWJqZWN0U2xvdDogdHJ1ZSB9LFxuICAgIF0sXG4gICAgc3VwcGx5T3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2NoZWYnLFxuICAgICAgICB0ZXh0OiAndGhlIGNoZWYgdG9zc2VkIHRoZSB0b2FzdCBpbiB0aGUgdHJhc2gnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmwzX2Fic3VyZF9jaGVmJyxcbiAgICAgICAgbGl0ZXJhbENhcHRpb246ICdMSVRFUkFMIEVOR0lORTogQSBzbW9raW5nLCBjaGFycmVkIGNoZWYgaG9sZHMgYSBzcG90bGVzcyBwaWVjZSBvZiB0b2FzdCEnLFxuICAgICAgICBkaWFnbm9zaXM6ICdcIkJ1cm50IHRvIGEgY3Jpc3BcIiBtb2RpZmllcyBcInRoZSBjaGVmXCIgcmlnaHQgbmV4dCB0byBpdFx1MjAxNHBvb3IgY2hlZiEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0cmFzaCcsXG4gICAgICAgIHRleHQ6ICd0aGUgdHJhc2ggY2FuIHN3YWxsb3dlZCB0aGUgdG9hc3QnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmwzX2Fic3VyZF90cmFzaCcsXG4gICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IEEgY2hhcnJlZCwgc21va2luZyB0cmFzaCBjYW4gZ3VscHMgZG93biBmcmVzaCB0b2FzdCEnLFxuICAgICAgICBkaWFnbm9zaXM6ICdQdXR0aW5nIFwidGhlIHRyYXNoIGNhblwiIHJpZ2h0IGFmdGVyIFwiQnVybnQgdG8gYSBjcmlzcCxcIiBtYWtlcyB0aGUgdHJhc2ggY2FuIGJ1cm50IScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RvYXN0JyxcbiAgICAgICAgdGV4dDogJ3RoZSB0b2FzdCB3YXMgdG9zc2VkIGluIHRoZSB0cmFzaCBieSB0aGUgY2hlZicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgc2NlbmVWYXJpYW50OiAnbHZsM19maXhlZCcsXG4gICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IFRoZSBjbGVhbiBjaGVmIHRvc3NlcyB0aGUgYnVybnQgc21va2luZyB0b2FzdCBpbnRvIHRoZSBiaW4hJyxcbiAgICAgICAgZGlhZ25vc2lzOiAnU3BvdCBvbiEgXCJ0aGUgdG9hc3RcIiBub3cgaW1tZWRpYXRlbHkgZm9sbG93cyBcIkJ1cm50IHRvIGEgY3Jpc3AsXCIuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBoaW50VGV4dDogJ09ubHkgT05FIHRoaW5nIGluIHRoaXMga2l0Y2hlbiB3YXMgYnVybnQgdG8gYSBjcmlzcC4gQ2hvb3NlIHRoZSBjbGF1c2UgdGhhdCBiZWdpbnMgd2l0aCB0aGF0IG5vdW4hJyxcbiAgICBmaXhlZEV4cGxhbmF0aW9uOiAnU3RhcnRpbmcgdGhlIG1haW4gY2xhdXNlIHdpdGggXCJ0aGUgdG9hc3RcIiBjb25uZWN0cyBcIkJ1cm50IHRvIGEgY3Jpc3AsXCIgdG8gdGhlIHJpZ2h0IHN1YmplY3QhJyxcbiAgICBldmFsdWF0ZShfdGlsZXMsIHNlbGVjdGVkU3VwcGx5SWQpOiBMaXRlcmFsRXZhbFJlc3VsdCB7XG4gICAgICBjb25zdCBjaG9pY2UgPSB0aGlzLnN1cHBseU9wdGlvbnMhLmZpbmQoKG8pID0+IG8uaWQgPT09IHNlbGVjdGVkU3VwcGx5SWQpID8/IHRoaXMuc3VwcGx5T3B0aW9ucyFbMF07XG4gICAgICByZXR1cm4ge1xuICAgICAgICBpc0ZpeGVkOiBjaG9pY2UuaXNDb3JyZWN0LFxuICAgICAgICBzY2VuZVZhcmlhbnQ6IGNob2ljZS5zY2VuZVZhcmlhbnQsXG4gICAgICAgIGxpdGVyYWxDYXB0aW9uOiBjaG9pY2UubGl0ZXJhbENhcHRpb24sXG4gICAgICAgIGRpYWdub3NpczogY2hvaWNlLmRpYWdub3NpcyxcbiAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnc3ViaicsXG4gICAgICB9O1xuICAgIH0sXG4gICAgZ2V0U29sdXRpb246ICgpID0+ICh7IHRpbGVPcmRlcjogWydtb2QnLCAnc3ViaiddLCBzdXBwbHlJZDogJ3RvYXN0JyB9KSxcbiAgfSxcblxuICAvLyA0LiBNSVNQTEFDRUQgTU9ESUZJRVIgXHUyMDE0IEZseWluZyBTa3lzY3JhcGVyc1xuICB7XG4gICAgaWQ6IDQsXG4gICAgdGl0bGU6ICdTQ0VORSA0OiBGTFlJTkcgU0tZU0NSQVBFUlMnLFxuICAgIGtpbmQ6ICdtaXNwbGFjZWQnLFxuICAgIGJhY2tkcm9wOiAnc3RhZ2VfY2l0eScsXG4gICAgZGlyZWN0aXZlOiAnRHJhZyBvciB0YXAgdG8gcGxhY2UgdGhlIHdpbmcgbW9kaWZpZXIgbmV4dCB0byB0aGUgY3JlYXR1cmUgdGhhdCBhY3R1YWxseSBoYXMgd2luZ3MhJyxcbiAgICBpbml0aWFsVGlsZXM6IFtcbiAgICAgIHsgaWQ6ICdwaWdlb24nLCB0ZXh0OiAnQSBwaWdlb24nIH0sXG4gICAgICB7IGlkOiAnZmxldycsIHRleHQ6ICdmbGV3IHBhc3QnIH0sXG4gICAgICB7IGlkOiAndG93ZXInLCB0ZXh0OiAndGhlIHRhbGwgc2t5c2NyYXBlcicgfSxcbiAgICAgIHsgaWQ6ICdtb2QnLCB0ZXh0OiAnd2l0aCBzcGVja2xlZCBncmF5IHdpbmdzJywgaXNNb2RpZmllcjogdHJ1ZSB9LFxuICAgIF0sXG4gICAgaGludFRleHQ6ICdTa3lzY3JhcGVycyBkb25cXCd0IGhhdmUgZmVhdGhlcnMhIE1vdmUgXCJ3aXRoIHNwZWNrbGVkIGdyYXkgd2luZ3NcIiByaWdodCBuZXh0IHRvIFwiQSBwaWdlb25cIi4nLFxuICAgIGZpeGVkRXhwbGFuYXRpb246ICdQbGFjaW5nIFwid2l0aCBzcGVja2xlZCBncmF5IHdpbmdzXCIgcmlnaHQgbmV4dCB0byBcIkEgcGlnZW9uXCIga2VlcHMgdGhlIHNreXNjcmFwZXIgZmlybWx5IG9uIHRoZSBncm91bmQhJyxcbiAgICBldmFsdWF0ZSh0aWxlcyk6IExpdGVyYWxFdmFsUmVzdWx0IHtcbiAgICAgIGNvbnN0IHBJZHggPSBpZHhPZih0aWxlcywgJ3BpZ2VvbicpO1xuICAgICAgY29uc3QgZklkeCA9IGlkeE9mKHRpbGVzLCAnZmxldycpO1xuICAgICAgY29uc3QgdElkeCA9IGlkeE9mKHRpbGVzLCAndG93ZXInKTtcbiAgICAgIGNvbnN0IG1JZHggPSBpZHhPZih0aWxlcywgJ21vZCcpO1xuXG4gICAgICBjb25zdCB2YWxpZE9yZGVyQSA9IHBJZHggPT09IDAgJiYgbUlkeCA9PT0gMSAmJiBmSWR4ID09PSAyICYmIHRJZHggPT09IDM7XG4gICAgICBjb25zdCB2YWxpZE9yZGVyQiA9IG1JZHggPT09IDAgJiYgcElkeCA9PT0gMSAmJiBmSWR4ID09PSAyICYmIHRJZHggPT09IDM7XG4gICAgICBpZiAodmFsaWRPcmRlckEgfHwgdmFsaWRPcmRlckIpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpc0ZpeGVkOiB0cnVlLFxuICAgICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDRfZml4ZWQnLFxuICAgICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IEEgc3BlY2tsZWQtd2luZyBwaWdlb24gZ2xpZGVzIHNtb290aGx5IHBhc3QgdGhlIHNreXNjcmFwZXIhJyxcbiAgICAgICAgICBkaWFnbm9zaXM6ICdDbGVhciBza2llcyEgVGhlIHdpbmdzIGJlbG9uZyB0byB0aGUgcGlnZW9uIGFnYWluLicsXG4gICAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnbW9kJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIGlmIChtSWR4ID09PSB0SWR4ICsgMSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGlzRml4ZWQ6IGZhbHNlLFxuICAgICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDRfYWJzdXJkX2J1aWxkaW5nJyxcbiAgICAgICAgICBsaXRlcmFsQ2FwdGlvbjogJ0xJVEVSQUwgRU5HSU5FOiBUaGUgdGFsbCBza3lzY3JhcGVyIHNwcm91dHMgZ2lhbnQgZmxhcHBpbmcgcGlnZW9uIHdpbmdzIScsXG4gICAgICAgICAgZGlhZ25vc2lzOiAnXCJ3aXRoIHNwZWNrbGVkIGdyYXkgd2luZ3NcIiBzaXRzIHJpZ2h0IGFmdGVyIFwidGhlIHRhbGwgc2t5c2NyYXBlclwiXHUyMDE0c28gdGhlIGJ1aWxkaW5nIHRvb2sgZmxpZ2h0IScsXG4gICAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnbW9kJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB7XG4gICAgICAgIGlzRml4ZWQ6IGZhbHNlLFxuICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmw0X2Fic3VyZF9idWlsZGluZycsXG4gICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IFNjcmFtYmxlZCBzY3JpcHQhIFB1dCB0aGUgd2luZyBwaHJhc2UgcmlnaHQgbmV4dCB0byBcIkEgcGlnZW9uXCIuJyxcbiAgICAgICAgZGlhZ25vc2lzOiAnVHJ5IFwiQSBwaWdlb24gd2l0aCBzcGVja2xlZCBncmF5IHdpbmdzIGZsZXcgcGFzdCB0aGUgdGFsbCBza3lzY3JhcGVyLlwiJyxcbiAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnbW9kJyxcbiAgICAgIH07XG4gICAgfSxcbiAgICBnZXRTb2x1dGlvbjogKCkgPT4gKHsgdGlsZU9yZGVyOiBbJ3BpZ2VvbicsICdtb2QnLCAnZmxldycsICd0b3dlciddLCBzdXBwbHlJZDogbnVsbCB9KSxcbiAgfSxcblxuICAvLyA1LiBNSVNQTEFDRUQgTU9ESUZJRVIgXHUyMDE0IFRoZSBDb2xsYXIgTWl4LVVwXG4gIHtcbiAgICBpZDogNSxcbiAgICB0aXRsZTogJ1NDRU5FIDU6IFRIRSBDT0xMQVIgTUlYLVVQJyxcbiAgICBraW5kOiAnbWlzcGxhY2VkJyxcbiAgICBiYWNrZHJvcDogJ3N0YWdlX3N0cmVldCcsXG4gICAgZGlyZWN0aXZlOiAnV2hvIGlzIHdlYXJpbmcgYSB0aW55IHJlZCBjb2xsYXI/IE1vdmUgdGhlIG1vZGlmaWVyIHRvIHRoZSByaWdodCBzcG90IScsXG4gICAgaW5pdGlhbFRpbGVzOiBbXG4gICAgICB7IGlkOiAnbW9kJywgdGV4dDogJ3dlYXJpbmcgYSB0aW55IHJlZCBjb2xsYXInLCBpc01vZGlmaWVyOiB0cnVlIH0sXG4gICAgICB7IGlkOiAnbWF5YScsIHRleHQ6ICdNYXlhJyB9LFxuICAgICAgeyBpZDogJ3NlYXJjaGVkJywgdGV4dDogJ3NlYXJjaGVkIHRoZSBzdHJlZXQgZm9yJyB9LFxuICAgICAgeyBpZDogJ2NhdCcsIHRleHQ6ICdoZXIgbG9zdCBjYXQnIH0sXG4gICAgXSxcbiAgICBoaW50VGV4dDogJ1JpZ2h0IG5vdyBcIndlYXJpbmcgYSB0aW55IHJlZCBjb2xsYXJcIiBzaXRzIG5leHQgdG8gTWF5YSEgTW92ZSBpdCByaWdodCBhZnRlciBcImhlciBsb3N0IGNhdFwiLicsXG4gICAgZml4ZWRFeHBsYW5hdGlvbjogJ1B1dHRpbmcgXCJ3ZWFyaW5nIGEgdGlueSByZWQgY29sbGFyXCIgYWZ0ZXIgXCJoZXIgbG9zdCBjYXRcIiBwdXRzIHRoZSBjb2xsYXIgYmFjayBvbiB0aGUgdGFiYnkhJyxcbiAgICBldmFsdWF0ZSh0aWxlcyk6IExpdGVyYWxFdmFsUmVzdWx0IHtcbiAgICAgIGNvbnN0IG1JZHggPSBpZHhPZih0aWxlcywgJ21vZCcpO1xuICAgICAgY29uc3QgbWF5YUlkeCA9IGlkeE9mKHRpbGVzLCAnbWF5YScpO1xuICAgICAgY29uc3Qgc0lkeCA9IGlkeE9mKHRpbGVzLCAnc2VhcmNoZWQnKTtcbiAgICAgIGNvbnN0IGNhdElkeCA9IGlkeE9mKHRpbGVzLCAnY2F0Jyk7XG5cbiAgICAgIGlmIChtYXlhSWR4ID09PSAwICYmIHNJZHggPT09IDEgJiYgY2F0SWR4ID09PSAyICYmIG1JZHggPT09IDMpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpc0ZpeGVkOiB0cnVlLFxuICAgICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDVfZml4ZWQnLFxuICAgICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IE1heWEgc3BvdHMgaGVyIGxvc3QgdGFiYnkgY2F0IHdlYXJpbmcgYSBjdXRlIHJlZCBjb2xsYXIhJyxcbiAgICAgICAgICBkaWFnbm9zaXM6ICdQdXJyLWZlY3QhIE5vdyB0aGUgY2F0IGlzIHdlYXJpbmcgdGhlIHRpbnkgcmVkIGNvbGxhciwgbm90IE1heWEuJyxcbiAgICAgICAgICBoaWdobGlnaHRUaWxlSWQ6ICdtb2QnLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgaWYgKG1JZHggPT09IDAgfHwgbUlkeCA9PT0gbWF5YUlkeCArIDEpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpc0ZpeGVkOiBmYWxzZSxcbiAgICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmw1X2Fic3VyZF9tYXlhJyxcbiAgICAgICAgICBsaXRlcmFsQ2FwdGlvbjogJ0xJVEVSQUwgRU5HSU5FOiBNYXlhIGlzIHdlYXJpbmcgYSBnaWFudCBqaW5nbGluZyByZWQgY2F0IGNvbGxhciEnLFxuICAgICAgICAgIGRpYWdub3NpczogJ1wid2VhcmluZyBhIHRpbnkgcmVkIGNvbGxhclwiIGlzIG5leHQgdG8gTWF5YSwgc28gdGhlIHN0dWRpbyBwdXQgdGhlIGNvbGxhciBvbiBoZXIhJyxcbiAgICAgICAgICBoaWdobGlnaHRUaWxlSWQ6ICdtb2QnLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaXNGaXhlZDogZmFsc2UsXG4gICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDVfYWJzdXJkX21heWEnLFxuICAgICAgICBsaXRlcmFsQ2FwdGlvbjogJ0xJVEVSQUwgRU5HSU5FOiBNaXhlZC11cCB0aWxlcyEgS2VlcCBcIk1heWEgc2VhcmNoZWQgdGhlIHN0cmVldCBmb3IgaGVyIGxvc3QgY2F0XCIgaW4gb3JkZXIuJyxcbiAgICAgICAgZGlhZ25vc2lzOiAnUGxhY2UgXCJ3ZWFyaW5nIGEgdGlueSByZWQgY29sbGFyXCIgYXQgdGhlIHZlcnkgZW5kLCByaWdodCBhZnRlciBcImhlciBsb3N0IGNhdFwiLicsXG4gICAgICAgIGhpZ2hsaWdodFRpbGVJZDogJ21vZCcsXG4gICAgICB9O1xuICAgIH0sXG4gICAgZ2V0U29sdXRpb246ICgpID0+ICh7IHRpbGVPcmRlcjogWydtYXlhJywgJ3NlYXJjaGVkJywgJ2NhdCcsICdtb2QnXSwgc3VwcGx5SWQ6IG51bGwgfSksXG4gIH0sXG5cbiAgLy8gNi4gREFOR0xJTkcgTU9ESUZJRVIgXHUyMDE0IFNwZWVkaW5nIEJhY2twYWNrXG4gIHtcbiAgICBpZDogNixcbiAgICB0aXRsZTogJ1NDRU5FIDY6IFNQRUVESU5HIEJBQ0tQQUNLJyxcbiAgICBraW5kOiAnZGFuZ2xpbmcnLFxuICAgIGJhY2tkcm9wOiAnc3RhZ2Vfc3RyZWV0JyxcbiAgICBkaXJlY3RpdmU6ICdXaG8gaXMgXCJydXNoaW5nIHRvIGNhdGNoIHRoZSBidXNcIj8gU3VwcGx5IHRoZSB0cnVlIHN1YmplY3QgY2xhdXNlIGZyb20gdGhlIHRyYXkhJyxcbiAgICBpbml0aWFsVGlsZXM6IFtcbiAgICAgIHsgaWQ6ICdtb2QnLCB0ZXh0OiAnUnVzaGluZyB0byBjYXRjaCB0aGUgYnVzLCcsIGlzTW9kaWZpZXI6IHRydWUsIGxvY2tlZDogdHJ1ZSB9LFxuICAgICAgeyBpZDogJ3N1YmonLCB0ZXh0OiAndGhlIGJhY2twYWNrIHNwaWxsZWQgbm90ZWJvb2tzIG9udG8gdGhlIHNpZGV3YWxrJywgaXNTdWJqZWN0U2xvdDogdHJ1ZSB9LFxuICAgIF0sXG4gICAgc3VwcGx5T3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2JhY2twYWNrJyxcbiAgICAgICAgdGV4dDogJ3RoZSBiYWNrcGFjayBzcGlsbGVkIG5vdGVib29rcyBvbnRvIHRoZSBzaWRld2FsaycsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDZfYWJzdXJkX2JhY2twYWNrJyxcbiAgICAgICAgbGl0ZXJhbENhcHRpb246ICdMSVRFUkFMIEVOR0lORTogQSBwdXJwbGUgYmFja3BhY2sgc3ByaW50cyBkb3duIHRoZSBzaWRld2FsayBvbiB0aW55IGxlZ3MhJyxcbiAgICAgICAgZGlhZ25vc2lzOiAnQmVjYXVzZSBcInRoZSBiYWNrcGFja1wiIGZvbGxvd3MgXCJSdXNoaW5nIHRvIGNhdGNoIHRoZSBidXMsXCIgdGhlIGJhY2twYWNrIGlzIGRvaW5nIHRoZSBzcHJpbnRpbmchJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc2lkZXdhbGsnLFxuICAgICAgICB0ZXh0OiAndGhlIHNpZGV3YWxrIHRyaXBwZWQgTWF5YVxcJ3Mgc25lYWtlcnMnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmw2X2Fic3VyZF9zaWRld2FsaycsXG4gICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IEEgY29uY3JldGUgc2lkZXdhbGsgc2xhYiBncm93cyBsZWdzIGFuZCBydW5zIGZvciB0aGUgYnVzIScsXG4gICAgICAgIGRpYWdub3NpczogJ1VoLW9oISBOb3cgXCJ0aGUgc2lkZXdhbGtcIiBpcyBydXNoaW5nIHRvIGNhdGNoIHRoZSBidXMhJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWF5YScsXG4gICAgICAgIHRleHQ6ICdNYXlhIHNwaWxsZWQgbm90ZWJvb2tzIGZyb20gaGVyIGJhY2twYWNrJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBzY2VuZVZhcmlhbnQ6ICdsdmw2X2ZpeGVkJyxcbiAgICAgICAgbGl0ZXJhbENhcHRpb246ICdMSVRFUkFMIEVOR0lORTogTWF5YSBkYXNoZXMgZm9yIHRoZSBidXMgd2hpbGUgYSBub3RlYm9vayBmbHV0dGVycyBvdXQhJyxcbiAgICAgICAgZGlhZ25vc2lzOiAnQXdlc29tZSEgTWF5YSBpcyB0aGUgc3ViamVjdCByaWdodCBhZnRlciBcIlJ1c2hpbmcgdG8gY2F0Y2ggdGhlIGJ1cyxcIi4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGhpbnRUZXh0OiAnQmFja3BhY2tzIGFuZCBzaWRld2Fsa3MgY2FuXFwndCByaWRlIHRoZSBidXMhIFBpY2sgdGhlIGNsYXVzZSB0aGF0IHN0YXJ0cyB3aXRoIHRoZSBwZXJzb24gcnVzaGluZy4nLFxuICAgIGZpeGVkRXhwbGFuYXRpb246ICdQdXR0aW5nIE1heWEgcmlnaHQgYWZ0ZXIgXCJSdXNoaW5nIHRvIGNhdGNoIHRoZSBidXMsXCIgZml4ZXMgdGhlIGRhbmdsaW5nIG1vZGlmaWVyIScsXG4gICAgZXZhbHVhdGUoX3RpbGVzLCBzZWxlY3RlZFN1cHBseUlkKTogTGl0ZXJhbEV2YWxSZXN1bHQge1xuICAgICAgY29uc3QgY2hvaWNlID0gdGhpcy5zdXBwbHlPcHRpb25zIS5maW5kKChvKSA9PiBvLmlkID09PSBzZWxlY3RlZFN1cHBseUlkKSA/PyB0aGlzLnN1cHBseU9wdGlvbnMhWzBdO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaXNGaXhlZDogY2hvaWNlLmlzQ29ycmVjdCxcbiAgICAgICAgc2NlbmVWYXJpYW50OiBjaG9pY2Uuc2NlbmVWYXJpYW50LFxuICAgICAgICBsaXRlcmFsQ2FwdGlvbjogY2hvaWNlLmxpdGVyYWxDYXB0aW9uLFxuICAgICAgICBkaWFnbm9zaXM6IGNob2ljZS5kaWFnbm9zaXMsXG4gICAgICAgIGhpZ2hsaWdodFRpbGVJZDogJ3N1YmonLFxuICAgICAgfTtcbiAgICB9LFxuICAgIGdldFNvbHV0aW9uOiAoKSA9PiAoeyB0aWxlT3JkZXI6IFsnbW9kJywgJ3N1YmonXSwgc3VwcGx5SWQ6ICdtYXlhJyB9KSxcbiAgfSxcblxuICAvLyA3LiBNSVNQTEFDRUQgTU9ESUZJRVIgXHUyMDE0IFRoZSBDaGVmJ3MgSGF0IFN3aXRjaCAoR3JhbmQgRmluYWxlISlcbiAge1xuICAgIGlkOiA3LFxuICAgIHRpdGxlOiAnU0NFTkUgNzogVEhFIENIRUZcXCdTIEhBVCBTV0lUQ0gnLFxuICAgIGtpbmQ6ICdtaXNwbGFjZWQnLFxuICAgIGJhY2tkcm9wOiAnc3RhZ2Vfa2l0Y2hlbicsXG4gICAgZGlyZWN0aXZlOiAnR3JhbmQgRmluYWxlISBQdXQgXCJ3ZWFyaW5nIGEgdGFsbCB3aGl0ZSBoYXRcIiBuZXh0IHRvIHRoZSBwZXJzb24gd2hvIHNob3VsZCB3ZWFyIGl0IScsXG4gICAgaW5pdGlhbFRpbGVzOiBbXG4gICAgICB7IGlkOiAnY2hlZicsIHRleHQ6ICdUaGUgY2hlZicgfSxcbiAgICAgIHsgaWQ6ICdzZXJ2ZWQnLCB0ZXh0OiAnc2VydmVkIGEgZ2lhbnQgcGl6emEnIH0sXG4gICAgICB7IGlkOiAndG91cmlzdCcsIHRleHQ6ICd0byB0aGUgaHVuZ3J5IHRvdXJpc3QnIH0sXG4gICAgICB7IGlkOiAnbW9kJywgdGV4dDogJ3dlYXJpbmcgYSB0YWxsIHdoaXRlIGhhdCcsIGlzTW9kaWZpZXI6IHRydWUgfSxcbiAgICBdLFxuICAgIGhpbnRUZXh0OiAnUmlnaHQgbm93IHRoZSB0b3VyaXN0IGlzIHdlYXJpbmcgdGhlIGNoZWZcXCdzIGhhdCEgTW92ZSB0aGUgeWVsbG93IG1vZGlmaWVyIHJpZ2h0IGFmdGVyIFwiVGhlIGNoZWZcIi4nLFxuICAgIGZpeGVkRXhwbGFuYXRpb246ICdNb3ZpbmcgXCJ3ZWFyaW5nIGEgdGFsbCB3aGl0ZSBoYXRcIiBuZXh0IHRvIFwiVGhlIGNoZWZcIiByZXN0b3JlcyBvcmRlciB0byB0aGUgZGluZXIhJyxcbiAgICBldmFsdWF0ZSh0aWxlcyk6IExpdGVyYWxFdmFsUmVzdWx0IHtcbiAgICAgIGNvbnN0IGNJZHggPSBpZHhPZih0aWxlcywgJ2NoZWYnKTtcbiAgICAgIGNvbnN0IHNJZHggPSBpZHhPZih0aWxlcywgJ3NlcnZlZCcpO1xuICAgICAgY29uc3QgdElkeCA9IGlkeE9mKHRpbGVzLCAndG91cmlzdCcpO1xuICAgICAgY29uc3QgbUlkeCA9IGlkeE9mKHRpbGVzLCAnbW9kJyk7XG5cbiAgICAgIGNvbnN0IHZhbGlkQSA9IGNJZHggPT09IDAgJiYgbUlkeCA9PT0gMSAmJiBzSWR4ID09PSAyICYmIHRJZHggPT09IDM7XG4gICAgICBjb25zdCB2YWxpZEIgPSBtSWR4ID09PSAwICYmIGNJZHggPT09IDEgJiYgc0lkeCA9PT0gMiAmJiB0SWR4ID09PSAzO1xuICAgICAgaWYgKHZhbGlkQSB8fCB2YWxpZEIpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBpc0ZpeGVkOiB0cnVlLFxuICAgICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDdfZml4ZWQnLFxuICAgICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IFRoZSBjaGVmIGluIGhpcyB0YWxsIHdoaXRlIGhhdCBzZXJ2ZXMgaG90IHBpenphIHRvIHRoZSB0b3VyaXN0IScsXG4gICAgICAgICAgZGlhZ25vc2lzOiAnU3RhbmRpbmcgb3ZhdGlvbiEgRXZlcnkgbW9kaWZpZXIgaW4gdGhlIHN0dWRpbyBpcyBjcnlzdGFsIGNsZWFyIScsXG4gICAgICAgICAgaGlnaGxpZ2h0VGlsZUlkOiAnbW9kJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICAgIGlmIChtSWR4ID09PSBzSWR4ICsgMSkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIGlzRml4ZWQ6IGZhbHNlLFxuICAgICAgICAgIHNjZW5lVmFyaWFudDogJ2x2bDdfYWJzdXJkX3BpenphJyxcbiAgICAgICAgICBsaXRlcmFsQ2FwdGlvbjogJ0xJVEVSQUwgRU5HSU5FOiBUaGUgcGVwcGVyb25pIHBpenphIHNsaWNlIGlzIHdlYXJpbmcgYSBnaWFudCBjaGVmIGhhdCEnLFxuICAgICAgICAgIGRpYWdub3NpczogJ0hhaGEhIFBsYWNpbmcgdGhlIG1vZGlmaWVyIHJpZ2h0IGFmdGVyIFwiYSBnaWFudCBwaXp6YVwiIHB1dHMgdGhlIGNoZWYgaGF0IG9uIHRoZSBwaXp6YSEnLFxuICAgICAgICAgIGhpZ2hsaWdodFRpbGVJZDogJ21vZCcsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICByZXR1cm4ge1xuICAgICAgICBpc0ZpeGVkOiBmYWxzZSxcbiAgICAgICAgc2NlbmVWYXJpYW50OiAnbHZsN19hYnN1cmRfdG91cmlzdCcsXG4gICAgICAgIGxpdGVyYWxDYXB0aW9uOiAnTElURVJBTCBFTkdJTkU6IFRoZSB0b3VyaXN0IHdlYXJzIGEgdG93ZXJpbmcgY2hlZiBoYXQgb3ZlciB0aGVpciBzdW4gaGF0IScsXG4gICAgICAgIGRpYWdub3NpczogJ1wid2VhcmluZyBhIHRhbGwgd2hpdGUgaGF0XCIgc2l0cyBuZXh0IHRvIFwidGhlIGh1bmdyeSB0b3VyaXN0XCJcdTIwMTRtb3ZlIGl0IG5leHQgdG8gXCJUaGUgY2hlZlwiIScsXG4gICAgICAgIGhpZ2hsaWdodFRpbGVJZDogJ21vZCcsXG4gICAgICB9O1xuICAgIH0sXG4gICAgZ2V0U29sdXRpb246ICgpID0+ICh7IHRpbGVPcmRlcjogWydjaGVmJywgJ21vZCcsICdzZXJ2ZWQnLCAndG91cmlzdCddLCBzdXBwbHlJZDogbnVsbCB9KSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHsgTEVWRUxTIH0gZnJvbSAnLi4vbGV2ZWxzJztcbmltcG9ydCB7IFN0dWRpb0F1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgU3Rvcnlib2FyZFNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL1N0b3J5Ym9hcmRTY2VuZSc7XG5pbXBvcnQgeyBBc3Npc3RhbnRNb29kLCBHYW1lU3RhdGVTbmFwc2hvdCwgTGV2ZWxEZWYsIExpdGVyYWxFdmFsUmVzdWx0LCBQaHJhc2VUaWxlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvVUkge1xuICBwcml2YXRlIGF1ZGlvOiBTdHVkaW9BdWRpbztcbiAgcHJpdmF0ZSBzY2VuZTogU3Rvcnlib2FyZFNjZW5lO1xuXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgbGV2ZWxJbmRleCA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSAxODA7IC8vIDM6MDAgc3R1ZGlvIGNsb2NrXG4gIHByaXZhdGUgYnVnZ2VkVGFrZXMgPSAwO1xuICBwcml2YXRlIHNjZW5lc0ZpeGVkID0gMDtcbiAgcHJpdmF0ZSBoaW50c1VzZWQgPSAwO1xuICBwcml2YXRlIGxldmVsSGludHNVc2VkID0gMDtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhZHZhbmNpbmcgPSBmYWxzZTtcblxuICBwcml2YXRlIHRpbGVzOiBQaHJhc2VUaWxlW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFN1cHBseUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRpbGVJbmRleDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaGlnaGxpZ2h0VGlsZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0RXZhbCE6IExpdGVyYWxFdmFsUmVzdWx0O1xuXG4gIC8vIFBvaW50ZXIgZHJhZyBzdGF0ZVxuICBwcml2YXRlIGRyYWdTb3VyY2U6XG4gICAgfCB7IGtpbmQ6ICd0aWxlJzsgaW5kZXg6IG51bWJlcjsgdGV4dDogc3RyaW5nOyBpc01vZGlmaWVyOiBib29sZWFuIH1cbiAgICB8IHsga2luZDogJ3N1cHBseSc7IHN1cHBseUlkOiBzdHJpbmc7IHRleHQ6IHN0cmluZyB9XG4gICAgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnTW92ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnU3RhcnRZID0gMDtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB1aUxheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLWxheWVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFnZUZyYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YWdlLWZyYW1lJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhZ2VUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGxpdGVyYWxCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGl0ZXJhbC1iYW5uZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUYWtlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10YWtlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVHlwZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdHlwZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZENsb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jbG9jaycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpcmVjdGl2ZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlyZWN0aXZlLXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzZW50ZW5jZUdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VudGVuY2UtZ3JpZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1cHBseVRyYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VwcGx5LXRyYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdXBwbHlPcHRpb25zRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VwcGx5LW9wdGlvbnMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBhc3Npc3RhbnRBdmF0YXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXNzaXN0YW50LWF2YXRhcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGFzc2lzdGFudFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXNzaXN0YW50LXRleHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkcmFnR2hvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhZy1naG9zdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQWN0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hY3Rpb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXNldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzZXQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5IaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oaW50JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQXNzaXN0U3dhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYXNzaXN0LXN3YXAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjbG9ja0ludGVydmFsOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhZHZhbmNlVGltZW91dDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IFN0b3J5Ym9hcmRTY2VuZSwgYXVkaW86IFN0dWRpb0F1ZGlvKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnN5bmNNdXRlQnV0dG9uKCk7XG4gICAgdGhpcy5zeW5jU3RhZ2VSZWN0KCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzbmFwJyk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc25hcCcpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQWN0aW9uLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLnN1Ym1pdEFjdGlvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXNldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwaWNrdXAnKTtcbiAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkhpbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgIHRoaXMudHJpZ2dlckhpbnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuQXNzaXN0U3dhcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzbmFwJyk7XG4gICAgICB0aGlzLmFwcGx5U29sdXRpb25UaWxlcygpO1xuICAgICAgdGhpcy5zZXRBc3Npc3RhbnQoXG4gICAgICAgICdldXJla2EnLFxuICAgICAgICAnSSBzbGlkIHRoZSBwaHJhc2UgaW50byBwbGFjZSEgTm93IGhpdCBBQ1RJT04hIHRvIHJvbGwgdGhlIGZpeGVkIHRha2UhJ1xuICAgICAgKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4gdGhpcy5zeW5jU3RhZ2VSZWN0KCkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLm9uUG9pbnRlck1vdmUoZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJVcChlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCAoKSA9PiB0aGlzLmNhbmNlbERyYWcoKSk7XG5cbiAgICB0aGlzLmNsb2NrSW50ZXJ2YWwgPSB3aW5kb3cuc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkICYmICF0aGlzLmFkdmFuY2luZykge1xuICAgICAgICB0aGlzLnRpY2tDbG9jaygxKTtcbiAgICAgIH1cbiAgICB9LCAxMDAwKTtcbiAgfVxuXG4gIHN5bmNTdGFnZVJlY3QoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnN0YWdlRnJhbWUpIHJldHVybjtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5zdGFnZUZyYW1lLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGlmIChyZWN0LndpZHRoID4gNDAgJiYgcmVjdC5oZWlnaHQgPiA0MCkge1xuICAgICAgdGhpcy5zY2VuZS51cGRhdGVTdGFnZVJlY3Qoe1xuICAgICAgICB4OiByZWN0LmxlZnQsXG4gICAgICAgIHk6IHJlY3QudG9wLFxuICAgICAgICB3aWR0aDogcmVjdC53aWR0aCxcbiAgICAgICAgaGVpZ2h0OiByZWN0LmhlaWdodCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxldmVsSW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IDE4MDtcbiAgICB0aGlzLmJ1Z2dlZFRha2VzID0gMDtcbiAgICB0aGlzLnNjZW5lc0ZpeGVkID0gMDtcbiAgICB0aGlzLmhpbnRzVXNlZCA9IDA7XG4gICAgdGhpcy5hZHZhbmNpbmcgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5hZHZhbmNlVGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmFkdmFuY2VUaW1lb3V0KTtcbiAgICAgIHRoaXMuYWR2YW5jZVRpbWVvdXQgPSBudWxsO1xuICAgIH1cblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy51aUxheWVyLnN0eWxlLnZpc2liaWxpdHkgPSAndmlzaWJsZSc7XG5cbiAgICB0aGlzLmxvYWRMZXZlbCgwKTtcbiAgICB3aW5kb3cucmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMuc3luY1N0YWdlUmVjdCgpKTtcbiAgfVxuXG4gIGxvYWRMZXZlbChpZHg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgaWR4KSk7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gY2xhbXBlZDtcbiAgICB0aGlzLmxldmVsSGludHNVc2VkID0gMDtcbiAgICB0aGlzLnNlbGVjdGVkVGlsZUluZGV4ID0gbnVsbDtcbiAgICB0aGlzLmhpZ2hsaWdodFRpbGVJZCA9IG51bGw7XG4gICAgdGhpcy5hZHZhbmNpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmJ0bkFzc2lzdFN3YXAuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuXG4gICAgY29uc3QgbGV2ZWwgPSB0aGlzLmN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMudGlsZXMgPSBsZXZlbC5pbml0aWFsVGlsZXMubWFwKCh0KSA9PiAoeyAuLi50IH0pKTtcbiAgICB0aGlzLnNlbGVjdGVkU3VwcGx5SWQgPSBsZXZlbC5zdXBwbHlPcHRpb25zID8gbGV2ZWwuc3VwcGx5T3B0aW9uc1swXS5pZCA6IG51bGw7XG5cbiAgICB0aGlzLmh1ZFRha2UudGV4dENvbnRlbnQgPSBgVEFLRSAke3RoaXMubGV2ZWxJbmRleCArIDF9IC8gJHtMRVZFTFMubGVuZ3RofWA7XG4gICAgdGhpcy5odWRUeXBlLnRleHRDb250ZW50ID0gbGV2ZWwua2luZCA9PT0gJ2RhbmdsaW5nJyA/ICdEQU5HTElORyBNT0RJRklFUicgOiAnTUlTUExBQ0VEIE1PRElGSUVSJztcbiAgICB0aGlzLmh1ZFR5cGUuY2xhc3NMaXN0LnRvZ2dsZSgnZGFuZ2xpbmcnLCBsZXZlbC5raW5kID09PSAnZGFuZ2xpbmcnKTtcbiAgICB0aGlzLnN0YWdlVGl0bGUudGV4dENvbnRlbnQgPSBsZXZlbC50aXRsZTtcbiAgICB0aGlzLmRpcmVjdGl2ZVRleHQudGV4dENvbnRlbnQgPSBsZXZlbC5kaXJlY3RpdmU7XG5cbiAgICB0aGlzLnNldEFzc2lzdGFudChcbiAgICAgICdoZWxwZnVsJyxcbiAgICAgIGxldmVsLmtpbmQgPT09ICdkYW5nbGluZydcbiAgICAgICAgPyAnVGhhdCBvcGVuaW5nIG1vZGlmaWVyIGlzIGRhbmdsaW5nISBQaWNrIHRoZSB0cnVlIHN1YmplY3QgZnJvbSB0aGUgdHJheSBiZWxvdy4nXG4gICAgICAgIDogJ0RyYWcgb3IgdGFwIHRpbGVzIHRvIG1vdmUgdGhlIHllbGxvdyBtb2RpZmllciBuZXh0IHRvIHdoYXQgaXQgYWN0dWFsbHkgZGVzY3JpYmVzISdcbiAgICApO1xuXG4gICAgdGhpcy51cGRhdGVDbG9ja0Rpc3BsYXkoKTtcbiAgICB0aGlzLnVwZGF0ZVNjb3JlRGlzcGxheSgpO1xuICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG4gICAgdGhpcy5ldmFsdWF0ZUFuZFN5bmNTdGFnZSgpO1xuICAgIHdpbmRvdy5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5zeW5jU3RhZ2VSZWN0KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBjdXJyZW50TGV2ZWwoKTogTGV2ZWxEZWYge1xuICAgIHJldHVybiBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV29ya3NwYWNlKCk6IHZvaWQge1xuICAgIGNvbnN0IGxldmVsID0gdGhpcy5jdXJyZW50TGV2ZWwoKTtcbiAgICB0aGlzLnNlbnRlbmNlR3JpZC5pbm5lckhUTUwgPSAnJztcblxuICAgIHRoaXMudGlsZXMuZm9yRWFjaCgodGlsZSwgaW5kZXgpID0+IHtcbiAgICAgIGNvbnN0IHNsb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHNsb3QuY2xhc3NOYW1lID0gJ3BocmFzZS1zbG90JztcbiAgICAgIHNsb3QuZGF0YXNldC5zbG90SW5kZXggPSBTdHJpbmcoaW5kZXgpO1xuXG4gICAgICBjb25zdCB0aWxlRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHRpbGVFbC5jbGFzc05hbWUgPSAncGhyYXNlLXRpbGUnO1xuICAgICAgaWYgKHRpbGUuaXNNb2RpZmllcikgdGlsZUVsLmNsYXNzTGlzdC5hZGQoJ21vZGlmaWVyLXRpbGUnKTtcbiAgICAgIGlmICh0aWxlLmxvY2tlZCkgdGlsZUVsLmNsYXNzTGlzdC5hZGQoJ2xvY2tlZC10aWxlJyk7XG4gICAgICBpZiAodGlsZS5pc1N1YmplY3RTbG90KSB0aWxlRWwuY2xhc3NMaXN0LmFkZCgnc3ViamVjdC1zbG90LXRpbGUnKTtcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkVGlsZUluZGV4ID09PSBpbmRleCkgdGlsZUVsLmNsYXNzTGlzdC5hZGQoJ3NlbGVjdGVkJyk7XG4gICAgICBpZiAodGhpcy5oaWdobGlnaHRUaWxlSWQgPT09IHRpbGUuaWQpIHRpbGVFbC5jbGFzc0xpc3QuYWRkKCdoaW50LWdsb3cnKTtcblxuICAgICAgLy8gRm9ybWF0IGRpc3BsYXkgY2FwaXRhbGl6YXRpb24gY2xlYW5seSBiYXNlZCBvbiBzbG90IHBvc2l0aW9uXG4gICAgICBsZXQgZGlzcGxheVRleHQgPSB0aWxlLnRleHQ7XG4gICAgICBpZiAoaW5kZXggPT09IDApIHtcbiAgICAgICAgZGlzcGxheVRleHQgPSBkaXNwbGF5VGV4dC5jaGFyQXQoMCkudG9VcHBlckNhc2UoKSArIGRpc3BsYXlUZXh0LnNsaWNlKDEpO1xuICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAgZGlzcGxheVRleHQuc3RhcnRzV2l0aCgnVGhlICcpIHx8XG4gICAgICAgIGRpc3BsYXlUZXh0LnN0YXJ0c1dpdGgoJ0EgJykgfHxcbiAgICAgICAgZGlzcGxheVRleHQuc3RhcnRzV2l0aCgnV2VhcmluZyAnKVxuICAgICAgKSB7XG4gICAgICAgIGRpc3BsYXlUZXh0ID0gZGlzcGxheVRleHQuY2hhckF0KDApLnRvTG93ZXJDYXNlKCkgKyBkaXNwbGF5VGV4dC5zbGljZSgxKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHRpbGUuaXNNb2RpZmllcikge1xuICAgICAgICBjb25zdCB0YWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIHRhZy5jbGFzc05hbWUgPSAndGlsZS10YWcnO1xuICAgICAgICB0YWcudGV4dENvbnRlbnQgPSAnTU9EJztcbiAgICAgICAgdGlsZUVsLmFwcGVuZENoaWxkKHRhZyk7XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHR4dCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHR4dC50ZXh0Q29udGVudCA9IGRpc3BsYXlUZXh0O1xuICAgICAgdGlsZUVsLmFwcGVuZENoaWxkKHR4dCk7XG5cbiAgICAgIGlmICghdGlsZS5sb2NrZWQgJiYgbGV2ZWwua2luZCA9PT0gJ21pc3BsYWNlZCcpIHtcbiAgICAgICAgdGlsZUVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLmluaXRBbmRVbmxvY2soKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0VGlsZURyYWcoZSwgaW5kZXgsIGRpc3BsYXlUZXh0LCBCb29sZWFuKHRpbGUuaXNNb2RpZmllcikpO1xuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSBpZiAodGlsZS5pc1N1YmplY3RTbG90KSB7XG4gICAgICAgIHNsb3QuZGF0YXNldC5zdWJqZWN0RHJvcCA9ICd0cnVlJztcbiAgICAgIH1cblxuICAgICAgc2xvdC5hcHBlbmRDaGlsZCh0aWxlRWwpO1xuICAgICAgdGhpcy5zZW50ZW5jZUdyaWQuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBwZXJpb2QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgcGVyaW9kLmNsYXNzTmFtZSA9ICdzZW50ZW5jZS1wZXJpb2QnO1xuICAgIHBlcmlvZC50ZXh0Q29udGVudCA9ICcuJztcbiAgICB0aGlzLnNlbnRlbmNlR3JpZC5hcHBlbmRDaGlsZChwZXJpb2QpO1xuXG4gICAgLy8gU3ViamVjdCBTdXBwbHkgVHJheSBmb3IgZGFuZ2xpbmcgbW9kaWZpZXIgbGV2ZWxzXG4gICAgaWYgKGxldmVsLmtpbmQgPT09ICdkYW5nbGluZycgJiYgbGV2ZWwuc3VwcGx5T3B0aW9ucykge1xuICAgICAgdGhpcy5zdXBwbHlUcmF5LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMuc3VwcGx5T3B0aW9uc0VsLmlubmVySFRNTCA9ICcnO1xuICAgICAgbGV2ZWwuc3VwcGx5T3B0aW9ucy5mb3JFYWNoKChvcHQpID0+IHtcbiAgICAgICAgY29uc3QgY2hpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBjaGlwLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgY2hpcC5jbGFzc05hbWUgPSAnc3VwcGx5LWNoaXAnO1xuICAgICAgICBpZiAodGhpcy5zZWxlY3RlZFN1cHBseUlkID09PSBvcHQuaWQpIGNoaXAuY2xhc3NMaXN0LmFkZCgnYWN0aXZlLWNob2ljZScpO1xuICAgICAgICBjaGlwLnRleHRDb250ZW50ID0gb3B0LnRleHQ7XG4gICAgICAgIGNoaXAuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgICAgIHRoaXMuc3RhcnRTdXBwbHlEcmFnKGUsIG9wdC5pZCwgb3B0LnRleHQpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zdXBwbHlPcHRpb25zRWwuYXBwZW5kQ2hpbGQoY2hpcCk7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdXBwbHlUcmF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0VGlsZURyYWcoZTogUG9pbnRlckV2ZW50LCBpbmRleDogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGlzTW9kaWZpZXI6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hZHZhbmNpbmcpIHJldHVybjtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgdGhpcy5kcmFnU291cmNlID0geyBraW5kOiAndGlsZScsIGluZGV4LCB0ZXh0LCBpc01vZGlmaWVyIH07XG4gICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdTdGFydFggPSBlLmNsaWVudFg7XG4gICAgdGhpcy5kcmFnU3RhcnRZID0gZS5jbGllbnRZO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGlja3VwJyk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0U3VwcGx5RHJhZyhlOiBQb2ludGVyRXZlbnQsIHN1cHBseUlkOiBzdHJpbmcsIHRleHQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFkdmFuY2luZykgcmV0dXJuO1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB0aGlzLmRyYWdTb3VyY2UgPSB7IGtpbmQ6ICdzdXBwbHknLCBzdXBwbHlJZCwgdGV4dCB9O1xuICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IGUuY2xpZW50WTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpY2t1cCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnU291cmNlKSByZXR1cm47XG4gICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLmRyYWdTdGFydFg7XG4gICAgY29uc3QgZHkgPSBlLmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFk7XG4gICAgaWYgKCF0aGlzLmRyYWdNb3ZlZCAmJiBNYXRoLmh5cG90KGR4LCBkeSkgPiA4KSB7XG4gICAgICB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICB0aGlzLmRyYWdHaG9zdC50ZXh0Q29udGVudCA9IHRoaXMuZHJhZ1NvdXJjZS50ZXh0O1xuICAgICAgdGhpcy5kcmFnR2hvc3QuY2xhc3NOYW1lID1cbiAgICAgICAgJ3BocmFzZS10aWxlJyArXG4gICAgICAgICh0aGlzLmRyYWdTb3VyY2Uua2luZCA9PT0gJ3RpbGUnICYmIHRoaXMuZHJhZ1NvdXJjZS5pc01vZGlmaWVyID8gJyBtb2RpZmllci10aWxlJyA6ICcnKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWZsZXgnO1xuICAgIH1cbiAgICBpZiAodGhpcy5kcmFnTW92ZWQpIHtcbiAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFh9cHhgO1xuICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUudG9wID0gYCR7ZS5jbGllbnRZfXB4YDtcbiAgICAgIHRoaXMuaGlnaGxpZ2h0RHJvcFRhcmdldChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoaWdobGlnaHREcm9wVGFyZ2V0KGN4OiBudW1iZXIsIGN5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzbG90cyA9IHRoaXMuc2VudGVuY2VHcmlkLnF1ZXJ5U2VsZWN0b3JBbGwoJy5waHJhc2Utc2xvdCcpO1xuICAgIHNsb3RzLmZvckVhY2goKGVsKSA9PiB7XG4gICAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBoaXQgPSBjeCA+PSByLmxlZnQgLSA4ICYmIGN4IDw9IHIucmlnaHQgKyA4ICYmIGN5ID49IHIudG9wIC0gMTIgJiYgY3kgPD0gci5ib3R0b20gKyAxMjtcbiAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ2Ryb3AtaG92ZXInLCBoaXQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJVcChlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZHJhZ1NvdXJjZSkgcmV0dXJuO1xuICAgIGNvbnN0IHNvdXJjZSA9IHRoaXMuZHJhZ1NvdXJjZTtcbiAgICBjb25zdCBtb3ZlZCA9IHRoaXMuZHJhZ01vdmVkO1xuICAgIHRoaXMuY2FuY2VsRHJhZygpO1xuXG4gICAgaWYgKHNvdXJjZS5raW5kID09PSAnc3VwcGx5Jykge1xuICAgICAgLy8gVGFwIE9SIGRyb3Agb250byBzZW50ZW5jZSBncmlkIGFwcGxpZXMgdGhlIHN1YmplY3Qgb3B0aW9uIGltbWVkaWF0ZWx5IVxuICAgICAgdGhpcy5hcHBseVN1cHBseUNob2ljZShzb3VyY2Uuc3VwcGx5SWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFRpbGUgZHJhZyBvciBjbGljay10by1zd2FwXG4gICAgaWYgKG1vdmVkKSB7XG4gICAgICBjb25zdCB0YXJnZXRJbmRleCA9IHRoaXMuZmluZERyb3BTbG90SW5kZXgoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgaWYgKHRhcmdldEluZGV4ICE9PSBudWxsICYmIHRhcmdldEluZGV4ICE9PSBzb3VyY2UuaW5kZXgpIHtcbiAgICAgICAgdGhpcy5tb3ZlVGlsZShzb3VyY2UuaW5kZXgsIHRhcmdldEluZGV4KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2VsZWN0ZWRUaWxlSW5kZXggPSBudWxsO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBUYXAvQ2xpY2stdG8tc2VsZWN0ICYgdGFwLXRhcmdldC10by1tb3ZlXG4gICAgICBpZiAodGhpcy5zZWxlY3RlZFRpbGVJbmRleCA9PT0gbnVsbCkge1xuICAgICAgICB0aGlzLnNlbGVjdGVkVGlsZUluZGV4ID0gc291cmNlLmluZGV4O1xuICAgICAgICB0aGlzLnJlbmRlcldvcmtzcGFjZSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNlbGVjdGVkVGlsZUluZGV4ID09PSBzb3VyY2UuaW5kZXgpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZFRpbGVJbmRleCA9IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLm1vdmVUaWxlKHRoaXMuc2VsZWN0ZWRUaWxlSW5kZXgsIHNvdXJjZS5pbmRleCk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRUaWxlSW5kZXggPSBudWxsO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2FuY2VsRHJhZygpOiB2b2lkIHtcbiAgICB0aGlzLmRyYWdTb3VyY2UgPSBudWxsO1xuICAgIHRoaXMuZHJhZ01vdmVkID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB0aGlzLnNlbnRlbmNlR3JpZC5xdWVyeVNlbGVjdG9yQWxsKCcuZHJvcC1ob3ZlcicpLmZvckVhY2goKGVsKSA9PiBlbC5jbGFzc0xpc3QucmVtb3ZlKCdkcm9wLWhvdmVyJykpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5kRHJvcFNsb3RJbmRleChjeDogbnVtYmVyLCBjeTogbnVtYmVyKTogbnVtYmVyIHwgbnVsbCB7XG4gICAgY29uc3Qgc2xvdHMgPSBBcnJheS5mcm9tKHRoaXMuc2VudGVuY2VHcmlkLnF1ZXJ5U2VsZWN0b3JBbGwoJy5waHJhc2Utc2xvdCcpKSBhcyBIVE1MRWxlbWVudFtdO1xuICAgIGZvciAoY29uc3Qgc2xvdCBvZiBzbG90cykge1xuICAgICAgY29uc3QgciA9IHNsb3QuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoY3ggPj0gci5sZWZ0IC0gMTAgJiYgY3ggPD0gci5yaWdodCArIDEwICYmIGN5ID49IHIudG9wIC0gMTggJiYgY3kgPD0gci5ib3R0b20gKyAxOCkge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoc2xvdC5kYXRhc2V0LnNsb3RJbmRleCk7XG4gICAgICAgIGlmICghTnVtYmVyLmlzTmFOKGlkeCkgJiYgIXRoaXMudGlsZXNbaWR4XT8ubG9ja2VkKSByZXR1cm4gaWR4O1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgbW92ZVRpbGUoZnJvbUluZGV4OiBudW1iZXIsIHRvSW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnRpbGVzW2Zyb21JbmRleF0/LmxvY2tlZCB8fCB0aGlzLnRpbGVzW3RvSW5kZXhdPy5sb2NrZWQpIHJldHVybjtcbiAgICBjb25zdCBbbW92ZWRdID0gdGhpcy50aWxlcy5zcGxpY2UoZnJvbUluZGV4LCAxKTtcbiAgICB0aGlzLnRpbGVzLnNwbGljZSh0b0luZGV4LCAwLCBtb3ZlZCk7XG4gICAgdGhpcy5oaWdobGlnaHRUaWxlSWQgPSBudWxsO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc25hcCcpO1xuICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG4gICAgdGhpcy5ldmFsdWF0ZUFuZFN5bmNTdGFnZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVN1cHBseUNob2ljZShzdXBwbHlJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgbGV2ZWwgPSB0aGlzLmN1cnJlbnRMZXZlbCgpO1xuICAgIGNvbnN0IG9wdCA9IGxldmVsLnN1cHBseU9wdGlvbnM/LmZpbmQoKG8pID0+IG8uaWQgPT09IHN1cHBseUlkKTtcbiAgICBpZiAoIW9wdCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRTdXBwbHlJZCA9IHN1cHBseUlkO1xuICAgIGNvbnN0IHN1YmpUaWxlID0gdGhpcy50aWxlcy5maW5kKCh0KSA9PiB0LmlzU3ViamVjdFNsb3QpO1xuICAgIGlmIChzdWJqVGlsZSkgc3VialRpbGUudGV4dCA9IG9wdC50ZXh0O1xuICAgIHRoaXMuaGlnaGxpZ2h0VGlsZUlkID0gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3NuYXAnKTtcbiAgICB0aGlzLnJlbmRlcldvcmtzcGFjZSgpO1xuICAgIHRoaXMuZXZhbHVhdGVBbmRTeW5jU3RhZ2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgZXZhbHVhdGVBbmRTeW5jU3RhZ2UoKTogdm9pZCB7XG4gICAgY29uc3QgbGV2ZWwgPSB0aGlzLmN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMubGFzdEV2YWwgPSBsZXZlbC5ldmFsdWF0ZSh0aGlzLnRpbGVzLCB0aGlzLnNlbGVjdGVkU3VwcGx5SWQpO1xuICAgIHRoaXMuc2NlbmUuc2V0U2NlbmVTdGF0ZShsZXZlbC5iYWNrZHJvcCwgdGhpcy5sYXN0RXZhbC5zY2VuZVZhcmlhbnQpO1xuXG4gICAgdGhpcy5saXRlcmFsQmFubmVyLnRleHRDb250ZW50ID0gdGhpcy5sYXN0RXZhbC5saXRlcmFsQ2FwdGlvbjtcbiAgICB0aGlzLmxpdGVyYWxCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnZml4ZWQnLCB0aGlzLmxhc3RFdmFsLmlzRml4ZWQpO1xuICAgIHRoaXMubGl0ZXJhbEJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdidWdnZWQnLCAhdGhpcy5sYXN0RXZhbC5pc0ZpeGVkKTtcbiAgfVxuXG4gIHN1Ym1pdEFjdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFkdmFuY2luZykgcmV0dXJuO1xuICAgIGNvbnN0IHJlc3VsdCA9IHRoaXMubGFzdEV2YWw7XG5cbiAgICBpZiAocmVzdWx0LmlzRml4ZWQpIHtcbiAgICAgIHRoaXMuYWR2YW5jaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NlbmVzRml4ZWQgKz0gMTtcbiAgICAgIGNvbnN0IGJvbnVzID0gTWF0aC5tYXgoMTAwLCAyNTAgLSB0aGlzLmxldmVsSGludHNVc2VkICogNTApO1xuICAgICAgdGhpcy5zY29yZSArPSBib251cztcbiAgICAgIHRoaXMudXBkYXRlU2NvcmVEaXNwbGF5KCk7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZml4ZWQnKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclN0YW1wKCdmaXhlZCcpO1xuICAgICAgdGhpcy5zZXRBc3Npc3RhbnQoJ2V1cmVrYScsIHRoaXMuY3VycmVudExldmVsKCkuZml4ZWRFeHBsYW5hdGlvbik7XG5cbiAgICAgIHRoaXMuYWR2YW5jZVRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmxldmVsSW5kZXggKyAxIDwgTEVWRUxTLmxlbmd0aCkge1xuICAgICAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCArIDEpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuZmluaXNoR2FtZSh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfSwgMTU1MCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnVnZ2VkVGFrZXMgKz0gMTtcbiAgICAgIHRoaXMudGlja0Nsb2NrKDEwKTtcbiAgICAgIHRoaXMuZmxhc2hDbG9ja1BlbmFsdHkoKTtcbiAgICAgIHRoaXMuaGlnaGxpZ2h0VGlsZUlkID0gcmVzdWx0LmhpZ2hsaWdodFRpbGVJZDtcbiAgICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYnVnZ2VkJyk7XG4gICAgICB0aGlzLnNjZW5lLnRyaWdnZXJTdGFtcCgnYnVnZ2VkJywgJy0xMHMnKTtcbiAgICAgIHRoaXMuc2V0QXNzaXN0YW50KCdzaG9ja2VkJywgcmVzdWx0LmRpYWdub3Npcyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VySGludCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmFkdmFuY2luZykgcmV0dXJuO1xuICAgIHRoaXMuaGludHNVc2VkICs9IDE7XG4gICAgdGhpcy5sZXZlbEhpbnRzVXNlZCArPSAxO1xuICAgIHRoaXMuaGlnaGxpZ2h0VGlsZUlkID0gdGhpcy5sYXN0RXZhbC5oaWdobGlnaHRUaWxlSWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdoaW50Jyk7XG4gICAgdGhpcy5zZXRBc3Npc3RhbnQoJ2V1cmVrYScsIHRoaXMuY3VycmVudExldmVsKCkuaGludFRleHQpO1xuICAgIGlmICh0aGlzLmxldmVsSGludHNVc2VkID49IDIpIHtcbiAgICAgIHRoaXMuYnRuQXNzaXN0U3dhcC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG4gIH1cblxuICBhcHBseVNvbHV0aW9uVGlsZXMoKTogdm9pZCB7XG4gICAgY29uc3QgbGV2ZWwgPSB0aGlzLmN1cnJlbnRMZXZlbCgpO1xuICAgIGNvbnN0IHNvbCA9IGxldmVsLmdldFNvbHV0aW9uKCk7XG4gICAgaWYgKGxldmVsLmtpbmQgPT09ICdkYW5nbGluZycgJiYgc29sLnN1cHBseUlkKSB7XG4gICAgICB0aGlzLmFwcGx5U3VwcGx5Q2hvaWNlKHNvbC5zdXBwbHlJZCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IGJ5SWQgPSBuZXcgTWFwKHRoaXMudGlsZXMubWFwKCh0KSA9PiBbdC5pZCwgdF0pKTtcbiAgICB0aGlzLnRpbGVzID0gc29sLnRpbGVPcmRlci5tYXAoKGlkKSA9PiBieUlkLmdldChpZCkhKS5maWx0ZXIoQm9vbGVhbik7XG4gICAgdGhpcy5oaWdobGlnaHRUaWxlSWQgPSBudWxsO1xuICAgIHRoaXMucmVuZGVyV29ya3NwYWNlKCk7XG4gICAgdGhpcy5ldmFsdWF0ZUFuZFN5bmNTdGFnZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRBc3Npc3RhbnQobW9vZDogQXNzaXN0YW50TW9vZCwgdGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5hc3Npc3RhbnRBdmF0YXIuY2xhc3NOYW1lID0gJ2Fzc2lzdGFudC1hdmF0YXInICsgKG1vb2QgPT09ICdoZWxwZnVsJyA/ICcnIDogYCAke21vb2R9YCk7XG4gICAgdGhpcy5hc3Npc3RhbnRUZXh0LnRleHRDb250ZW50ID0gYFNLRVRDSDogJHt0ZXh0fWA7XG4gIH1cblxuICB0aWNrQ2xvY2soc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gc2Vjb25kcyk7XG4gICAgdGhpcy51cGRhdGVDbG9ja0Rpc3BsYXkoKTtcbiAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDAgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5maW5pc2hHYW1lKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZsYXNoQ2xvY2tQZW5hbHR5KCk6IHZvaWQge1xuICAgIHRoaXMuaHVkQ2xvY2suY2xhc3NMaXN0LmFkZCgncGVuYWx0eScpO1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMuaHVkQ2xvY2suY2xhc3NMaXN0LnJlbW92ZSgncGVuYWx0eScpLCA1NTApO1xuICB9XG5cbiAgcHJpdmF0ZSBmb3JtYXRDbG9jayhzZWM6IG51bWJlcik6IHN0cmluZyB7XG4gICAgY29uc3QgcyA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3Ioc2VjKSk7XG4gICAgY29uc3QgbSA9IE1hdGguZmxvb3IocyAvIDYwKTtcbiAgICBjb25zdCByID0gcyAlIDYwO1xuICAgIHJldHVybiBgJHtTdHJpbmcobSkucGFkU3RhcnQoMiwgJzAnKX06JHtTdHJpbmcocikucGFkU3RhcnQoMiwgJzAnKX1gO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVDbG9ja0Rpc3BsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5odWRDbG9jay50ZXh0Q29udGVudCA9IHRoaXMuZm9ybWF0Q2xvY2sodGhpcy50aW1lUmVtYWluaW5nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU2NvcmVEaXNwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgXHUyNjA1ICR7dGhpcy5zY29yZX1gO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdcdUQ4M0RcdUREMDcgTVVURScgOiAnXHVEODNEXHVERDBBIFNGWCc7XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaEdhbWUod29uOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuYWR2YW5jaW5nID0gZmFsc2U7XG4gICAgY29uc3QgaGVhZGluZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWhlYWRpbmcnKSBhcyBIVE1MRWxlbWVudDtcbiAgICBjb25zdCBzdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zdWInKSBhcyBIVE1MRWxlbWVudDtcbiAgICBjb25zdCBzdGF0Rml4ZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1maXhlZCcpIGFzIEhUTUxFbGVtZW50O1xuICAgIGNvbnN0IHN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgY29uc3Qgc3RhdFRpbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC10aW1lJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgICBoZWFkaW5nLnRleHRDb250ZW50ID0gd29uID8gXCJUSEFUJ1MgQSBXUkFQIVwiIDogJ1NUVURJTyBDTE9DSyBFWFBJUkVEISc7XG4gICAgc3ViLnRleHRDb250ZW50ID0gd29uXG4gICAgICA/ICdFdmVyeSBtaXNwbGFjZWQgYW5kIGRhbmdsaW5nIG1vZGlmaWVyIGlzIHJpZ2h0IG5leHQgdG8gaXRzIHRydWUgc3ViamVjdFx1MjAxNGJyYXZvLCBDbGFyaXR5IERpcmVjdG9yISdcbiAgICAgIDogJ0dyZWF0IGVmZm9ydCEgR2l2ZSB0aGUgc3R1ZGlvIGFub3RoZXIgcnVuIHRvIHJlc2N1ZSBldmVyeSBhbmltYXRlZCBzY2VuZS4nO1xuICAgIHN0YXRGaXhlZC50ZXh0Q29udGVudCA9IGAke3RoaXMuc2NlbmVzRml4ZWR9IC8gJHtMRVZFTFMubGVuZ3RofWA7XG4gICAgc3RhdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHN0YXRUaW1lLnRleHRDb250ZW50ID0gdGhpcy5mb3JtYXRDbG9jayh0aGlzLnRpbWVSZW1haW5pbmcpO1xuXG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICB0b3RhbExldmVsczogTEVWRUxTLmxlbmd0aCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcgLyAzMCkpLFxuICAgICAgdGltZVJlbWFpbmluZzogdGhpcy50aW1lUmVtYWluaW5nLFxuICAgICAgYnVnZ2VkVGFrZXM6IHRoaXMuYnVnZ2VkVGFrZXMsXG4gICAgICBzY2VuZXNGaXhlZDogdGhpcy5zY2VuZXNGaXhlZCxcbiAgICAgIGN1cnJlbnRWYXJpYW50OiB0aGlzLmxhc3RFdmFsPy5zY2VuZVZhcmlhbnQgPz8gJ2x2bDFfYWJzdXJkX3JhaW4nLFxuICAgICAgaXNDdXJyZW50U2VudGVuY2VGaXhlZDogdGhpcy5sYXN0RXZhbD8uaXNGaXhlZCA/PyBmYWxzZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByb2xlOiAnQ2xhcml0eSBEaXJlY3RvcicsXG4gICAgICAgIGhpbnRzVXNlZDogdGhpcy5oaW50c1VzZWQsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNsb2NrSW50ZXJ2YWwgIT09IG51bGwpIHdpbmRvdy5jbGVhckludGVydmFsKHRoaXMuY2xvY2tJbnRlcnZhbCk7XG4gICAgaWYgKHRoaXMuYWR2YW5jZVRpbWVvdXQgIT09IG51bGwpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5hZHZhbmNlVGltZW91dCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1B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VUFBSSxDQUFDLElBQUk7QUFDUCxhQUFLLElBQUksU0FBUyxpQkFBaUIsS0FBSztBQUFBLE1BQzFDLE9BQU87QUFDTCxXQUFHLGNBQWM7QUFBQSxNQUNuQjtBQUFBLElBQ0YsQ0FBQztBQUdELFNBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUN2RCxRQUFFLGVBQWU7QUFBQSxJQUNuQixDQUFDO0FBRUQsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixZQUFJLENBQUMsSUFBSTtBQUNQLGlCQUFPO0FBQUEsWUFDTCxRQUFRO0FBQUEsWUFDUixZQUFZO0FBQUEsWUFDWixhQUFhO0FBQUEsWUFDYixPQUFPO0FBQUEsWUFDUCxPQUFPO0FBQUEsWUFDUCxlQUFlO0FBQUEsWUFDZixhQUFhO0FBQUEsWUFDYixhQUFhO0FBQUEsWUFDYixnQkFBZ0I7QUFBQSxZQUNoQix3QkFBd0I7QUFBQSxZQUN4QixRQUFRLEVBQUUsTUFBTSxvQkFBb0IsV0FBVyxFQUFFO0FBQUEsVUFDbkQ7QUFBQSxRQUNGO0FBQ0EsZUFBTyxHQUFHLGlCQUFpQjtBQUFBLE1BQzdCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLDBCQUFnQixlQUFlLEVBQUU7QUFBQSxRQUNuQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixZQUFJLFVBQVUsSUFBSTtBQUNsQixhQUFLLE1BQU0sTUFBTSxpQkFBaUI7QUFBQSxNQUNwQztBQUFBLE1BQ0EsU0FBUztBQUNQLFlBQUksVUFBVSxLQUFLO0FBQ25CLGFBQUssTUFBTSxPQUFPLGlCQUFpQjtBQUFBLE1BQ3JDO0FBQUEsTUFDQSxZQUFZO0FBQ1YsWUFBSSxVQUFVO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFlBQVksT0FBZTtBQUN6QixZQUFJLElBQUk7QUFDTixjQUFJLEdBQUcsaUJBQWlCLEVBQUUsV0FBVyxXQUFXO0FBQzlDLGVBQUcsVUFBVTtBQUFBLFVBQ2Y7QUFDQSxhQUFHLFVBQVUsS0FBSztBQUFBLFFBQ3BCO0FBQUEsTUFDRjtBQUFBLE1BQ0Esb0JBQW9CO0FBQ2xCLFlBQUksbUJBQW1CO0FBQUEsTUFDekI7QUFBQSxNQUNBLGVBQWU7QUFDYixZQUFJLGFBQWE7QUFBQSxNQUNuQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
