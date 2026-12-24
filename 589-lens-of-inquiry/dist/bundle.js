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

  // ../tmp/pf-build-phaser-shim-XDSZ1u/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-XDSZ1u/phaser-global-shim.cjs"(exports, module) {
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
  var ObservatoryAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "lens_of_inquiry_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/observatory_bgm.mp3",
          lensClick: "assets/audio/lens_click.wav",
          dialTick: "assets/audio/dial_tick.wav",
          glitchFuzz: "assets/audio/glitch_fuzz.wav",
          lockIn: "assets/audio/lock_in.wav",
          uiClick: "assets/audio/ui_click.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playLensClick() {
      this.audio.unlock();
      this.audio.playSfx("lensClick", { volume: 0.78, jitter: 0.04 });
    }
    playDialTick() {
      this.audio.unlock();
      this.audio.playSfx("dialTick", { volume: 0.52, jitter: 0.05 });
    }
    playGlitchFuzz() {
      this.audio.unlock();
      this.audio.playSfx("glitchFuzz", { volume: 0.72, jitter: 0.03 });
    }
    playLockIn() {
      this.audio.unlock();
      this.audio.playSfx("lockIn", { volume: 0.84 });
    }
    playUiClick() {
      this.audio.unlock();
      this.audio.playSfx("uiClick", { volume: 0.55, jitter: 0.03 });
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/ObservatoryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ObservatoryScene = class extends import_phaser.default.Scene {
    bg;
    vignette;
    telescopeRing;
    opticsGfx;
    glitchGfx;
    dustGfx;
    dustMotes = [];
    lockPulses = [];
    simTime = 0;
    opticalState = "too_broad";
    focusProgress = 0.18;
    targetFocusProgress = 0.18;
    glitchTimer = 0;
    lockFlashTimer = 0;
    ringAngle = 0;
    lensCenterX = 360;
    lensCenterY = 340;
    lensRadius = 155;
    isPlaying = false;
    onReadyCallback;
    constructor() {
      super({ key: "ObservatoryScene" });
    }
    setOnReady(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      if (!this.textures.exists("observatory_bg")) {
        this.load.image("observatory_bg", "assets/backgrounds/observatory_bg.png");
      }
      if (!this.textures.exists("telescope_ring")) {
        this.load.image("telescope_ring", "assets/sprites/telescope_ring.png");
      }
    }
    create() {
      this.simTime = 0;
      this.glitchTimer = 0;
      this.lockFlashTimer = 0;
      this.lockPulses = [];
      this.bg = this.add.image(0, 0, "observatory_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.vignette = this.add.graphics().setDepth(1);
      this.dustGfx = this.add.graphics().setDepth(2);
      this.initDustMotes();
      this.telescopeRing = this.add.image(0, 0, "telescope_ring").setOrigin(0.5, 0.5).setDepth(4);
      this.opticsGfx = this.add.graphics().setDepth(5);
      this.glitchGfx = this.add.graphics().setDepth(6);
      this.layoutScene(this.scale.width, this.scale.height);
      const handleResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", handleResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", handleResize);
      });
      this.onReadyCallback?.();
    }
    initDustMotes() {
      this.dustMotes = [];
      const w = Math.max(320, this.scale.width);
      const h = Math.max(240, this.scale.height);
      for (let i = 0; i < 36; i++) {
        this.dustMotes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 10,
          vy: -4 - Math.random() * 10,
          r: 1.1 + Math.random() * 2.1,
          alpha: 0.16 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    setPlayingLayout(playing) {
      this.isPlaying = playing;
      this.layoutScene(this.scale.width, this.scale.height);
    }
    setOpticalTelemetry(state, focusPercent) {
      this.opticalState = state;
      this.targetFocusProgress = import_phaser.default.Math.Clamp(focusPercent / 100, 0.1, 1);
    }
    triggerGlitchFuzz() {
      this.glitchTimer = 0.44;
    }
    triggerLockInBurst() {
      this.lockFlashTimer = 0.85;
      this.lockPulses.push(
        { radius: this.lensRadius * 0.45, alpha: 0.95, color: 6217888 },
        { radius: this.lensRadius * 0.3, alpha: 0.85, color: 15912834 }
      );
    }
    layoutScene(width, height) {
      if (!this.bg || !this.telescopeRing) return;
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      const bgScale = Math.max(w / this.bg.width, h / this.bg.height) * 1.03;
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.vignette.clear();
      this.vignette.fillStyle(659226, 0.42);
      this.vignette.fillRect(0, 0, w, h);
      const zone = document.getElementById("lens-target-zone");
      if (this.isPlaying && zone) {
        const rect = zone.getBoundingClientRect();
        if (rect.width > 40 && rect.height > 40) {
          this.lensCenterX = rect.left + rect.width * 0.5;
          this.lensCenterY = rect.top + rect.height * 0.5;
          const maxDia = Math.min(rect.width * 0.94, rect.height * 0.96, 420);
          this.lensRadius = Math.max(82, maxDia * 0.46);
        } else {
          this.lensCenterX = w * 0.28;
          this.lensCenterY = h * 0.48;
          this.lensRadius = Math.min(w * 0.22, h * 0.34, 185);
        }
      } else {
        this.lensCenterX = w * 0.5;
        this.lensCenterY = h * 0.5;
        this.lensRadius = Math.min(w * 0.32, h * 0.4, 215);
      }
      const ringTargetDiameter = this.lensRadius * 2.25;
      const ringScale = ringTargetDiameter / 512;
      this.telescopeRing.setPosition(this.lensCenterX, this.lensCenterY).setScale(ringScale);
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSim(dt);
    }
    stepSim(dt) {
      this.simTime += dt;
      this.focusProgress += (this.targetFocusProgress - this.focusProgress) * Math.min(1, dt * 6.5);
      if (this.glitchTimer > 0) {
        this.glitchTimer = Math.max(0, this.glitchTimer - dt);
      }
      if (this.lockFlashTimer > 0) {
        this.lockFlashTimer = Math.max(0, this.lockFlashTimer - dt);
      }
      const rotSpeed = this.opticalState === "locked" ? 0.04 : this.glitchTimer > 0 ? -0.9 : 0.12;
      this.ringAngle += rotSpeed * dt;
      const shakeX = this.glitchTimer > 0 ? Math.sin(this.simTime * 95) * 6 * (this.glitchTimer / 0.44) : 0;
      const shakeY = this.glitchTimer > 0 ? Math.cos(this.simTime * 115) * 4 * (this.glitchTimer / 0.44) : 0;
      if (this.telescopeRing) {
        this.telescopeRing.setPosition(this.lensCenterX + shakeX, this.lensCenterY + shakeY);
        this.telescopeRing.setRotation(Math.sin(this.ringAngle) * 0.08);
      }
      this.drawDust(dt);
      this.drawOptics(this.lensCenterX + shakeX, this.lensCenterY + shakeY, dt);
      this.drawGlitch(this.lensCenterX + shakeX, this.lensCenterY + shakeY);
    }
    drawDust(dt) {
      if (!this.dustGfx) return;
      const w = this.scale.width;
      const h = this.scale.height;
      this.dustGfx.clear();
      for (const m of this.dustMotes) {
        m.x += (m.vx + Math.sin(this.simTime * 0.7 + m.phase) * 5) * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = h + 10;
          m.x = Math.random() * w;
        }
        if (m.x < -10) m.x = w + 10;
        if (m.x > w + 10) m.x = -10;
        const twinkle = 0.65 + 0.35 * Math.sin(this.simTime * 1.6 + m.phase);
        this.dustGfx.fillStyle(16113581, m.alpha * twinkle);
        this.dustGfx.fillCircle(m.x, m.y, m.r);
      }
    }
    getAccentColor() {
      if (this.glitchTimer > 0) return 16739179;
      switch (this.opticalState) {
        case "too_broad":
          return 15760726;
        case "too_narrow":
          return 6469877;
        case "calibrating":
          return 15912834;
        case "locked":
          return 6217888;
      }
    }
    drawOptics(cx, cy, dt) {
      if (!this.opticsGfx) return;
      this.opticsGfx.clear();
      const r = this.lensRadius * 0.78;
      const accent = this.getAccentColor();
      this.opticsGfx.fillStyle(593946, 0.72);
      this.opticsGfx.fillCircle(cx, cy, r * 1.02);
      this.opticsGfx.lineStyle(1, 13936727, 0.16);
      this.opticsGfx.strokeCircle(cx, cy, r * 0.35);
      this.opticsGfx.strokeCircle(cx, cy, r * 0.68);
      this.opticsGfx.lineBetween(cx - r * 0.94, cy, cx + r * 0.94, cy);
      this.opticsGfx.lineBetween(cx, cy - r * 0.94, cx, cy + r * 0.94);
      const spread = this.opticalState === "too_broad" ? 1.18 : this.opticalState === "too_narrow" ? 0.42 : import_phaser.default.Math.Linear(1.08, 0.88, this.focusProgress);
      for (let i = 0; i < 3; i++) {
        const pulse = Math.sin(this.simTime * (2.2 - i * 0.4) + i * 1.4) * (this.opticalState === "locked" ? 2 : 5);
        const ringR = r * (0.56 + i * 0.18) * Math.min(1.05, spread) + pulse;
        const alpha = this.opticalState === "locked" ? 0.75 - i * 0.15 : 0.52 - i * 0.11;
        this.opticsGfx.lineStyle(i === 0 ? 2.5 : 1.6, accent, alpha);
        this.opticsGfx.strokeCircle(cx, cy, Math.max(18, ringR));
        const arcStart = this.simTime * (i % 2 === 0 ? 0.45 : -0.35) + i * 2.1;
        this.opticsGfx.lineStyle(3, 15912834, 0.48);
        this.opticsGfx.beginPath();
        this.opticsGfx.arc(cx, cy, Math.max(22, ringR + 4), arcStart, arcStart + 0.55);
        this.opticsGfx.strokePath();
      }
      const waveY = cy - r * 0.42;
      const waveWidth = r * 1.46;
      const startX = cx - waveWidth * 0.5;
      const samples = 54;
      this.opticsGfx.lineStyle(1, accent, 0.24);
      this.opticsGfx.lineBetween(startX, waveY, startX + waveWidth, waveY);
      const drawWave = (color, alpha, phaseOffset, thickness) => {
        this.opticsGfx.lineStyle(thickness, color, alpha);
        this.opticsGfx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = startX + u * waveWidth;
          const env = Math.sin(u * Math.PI);
          let yOffset = 0;
          if (this.glitchTimer > 0) {
            yOffset = (Math.sin(u * 38 + this.simTime * 42) * 18 + Math.cos(u * 67 - this.simTime * 55) * 12) * env;
          } else if (this.opticalState === "too_broad") {
            yOffset = (Math.sin(u * 22 + this.simTime * 5.4 + phaseOffset) * 18 + Math.sin(u * 41 - this.simTime * 8.1) * 10 + Math.cos(u * 13 + this.simTime * 3.1) * 6) * env;
          } else if (this.opticalState === "too_narrow") {
            const pinch = Math.exp(-Math.pow((u - 0.5) * 9, 2));
            yOffset = Math.sin(u * 30 + this.simTime * 3 + phaseOffset) * 15 * pinch;
          } else if (this.opticalState === "calibrating") {
            const noiseMix = 1 - this.focusProgress;
            const clean = Math.sin(u * Math.PI * 4 + this.simTime * 3.2 + phaseOffset) * 18;
            const chaos = Math.sin(u * 29 - this.simTime * 6.5) * 11 * noiseMix;
            yOffset = (clean + chaos) * env;
          } else {
            yOffset = Math.sin(u * Math.PI * 4 + this.simTime * 2.8 + phaseOffset) * 19 * env;
          }
          const y = waveY + yOffset;
          if (i === 0) this.opticsGfx.moveTo(x, y);
          else this.opticsGfx.lineTo(x, y);
        }
        this.opticsGfx.strokePath();
      };
      drawWave(accent, 0.28, 0.25, 6);
      drawWave(accent, 0.9, 0, 2.2);
      if (this.opticalState === "locked") {
        drawWave(15912834, 0.55, Math.PI, 1.5);
      }
      for (let i = this.lockPulses.length - 1; i >= 0; i--) {
        const p = this.lockPulses[i];
        p.radius += dt * 210;
        p.alpha -= dt * 1.15;
        if (p.alpha <= 0) {
          this.lockPulses.splice(i, 1);
          continue;
        }
        this.opticsGfx.lineStyle(3, p.color, p.alpha);
        this.opticsGfx.strokeCircle(cx, cy, p.radius);
      }
      if (this.lockFlashTimer > 0) {
        const flashAlpha = this.lockFlashTimer / 0.85 * 0.24;
        this.opticsGfx.fillStyle(6217888, flashAlpha);
        this.opticsGfx.fillCircle(cx, cy, r * 1.05);
      }
    }
    drawGlitch(cx, cy) {
      if (!this.glitchGfx) return;
      this.glitchGfx.clear();
      if (this.glitchTimer <= 0) return;
      const intensity = this.glitchTimer / 0.44;
      const r = this.lensRadius * 0.84;
      this.glitchGfx.lineStyle(2.5, 16731501, 0.72 * intensity);
      this.glitchGfx.strokeCircle(cx - 5 * intensity, cy + 2, r * 0.76);
      this.glitchGfx.lineStyle(2.5, 5032432, 0.72 * intensity);
      this.glitchGfx.strokeCircle(cx + 5 * intensity, cy - 2, r * 0.76);
      for (let i = 0; i < 14; i++) {
        const seed = Math.sin(this.simTime * 130 + i * 17.3);
        const yOff = seed * r * 0.72;
        const halfSpan = Math.sqrt(Math.max(0, r * r - yOff * yOff)) * 0.85;
        const barW = halfSpan * (0.45 + 0.55 * Math.abs(Math.cos(this.simTime * 90 + i)));
        const barH = 2 + i % 3 * 2;
        const barX = cx - barW * 0.5 + Math.sin(this.simTime * 110 + i * 9) * 14;
        const col = i % 3 === 0 ? 16739179 : i % 3 === 1 ? 15912834 : 14218239;
        this.glitchGfx.fillStyle(col, 0.35 * intensity);
        this.glitchGfx.fillRect(barX, cy + yOff, barW, barH);
      }
    }
  };

  // src/puzzles.ts
  var CATEGORY_META = {
    time: { label: "Time Period", short: "Time", icon: "\u25F7" },
    region: { label: "Region / Population", short: "Region", icon: "\u25CE" },
    causal: { label: "Causal Variable", short: "Cause", icon: "\u26A1" },
    broaden: { label: "Broaden Lens", short: "Broaden", icon: "\u2922" }
  };
  var PUZZLES = [
    {
      id: "climate-coastal",
      subject: "Earth Science",
      startingPrompt: "Climate change",
      diagnosis: "too_broad",
      requiredCategories: ["time", "region", "causal"],
      filters: [
        {
          id: "p1-time",
          category: "time",
          label: "Between 2010 and 2025",
          slotText: "2010\u20132025",
          isCorrect: true
        },
        {
          id: "p1-region",
          category: "region",
          label: "Pacific coastal cities",
          slotText: "Pacific coast cities",
          isCorrect: true
        },
        {
          id: "p1-causal",
          category: "causal",
          label: "Rising sea levels \u2192 stormwater drains",
          slotText: "Sea level \u2192 drains",
          isCorrect: true
        },
        {
          id: "p1-bad-broad",
          category: "time",
          label: "All of Earth\u2019s geological history",
          slotText: "All of history",
          isCorrect: false,
          glitchHint: "Glitch! Spanning billions of years makes a broad topic even more overexposed."
        },
        {
          id: "p1-bad-yesno",
          category: "causal",
          label: "Is climate change real? (Yes/No)",
          slotText: "Yes / No check",
          isCorrect: false,
          glitchHint: "Glitch! A yes/no prompt shuts down deep evidence-based investigation."
        },
        {
          id: "p1-bad-off",
          category: "region",
          label: "Ancient Roman aqueducts",
          slotText: "Ancient Rome",
          isCorrect: false,
          glitchHint: "Glitch! Off-target spectrum \u2014 keep the region aligned with modern climate."
        }
      ],
      buildDraft: (ids) => {
        const parts = [];
        if (ids.has("p1-causal")) parts.push("How rising sea levels affect stormwater drains");
        else parts.push("Climate change");
        if (ids.has("p1-region")) parts.push("in Pacific coastal cities");
        if (ids.has("p1-time")) parts.push("between 2010 and 2025");
        return parts.join(" ") + (ids.has("p1-causal") ? "?" : "\u2026");
      },
      finalQuestion: "How have rising sea levels affected stormwater drainage systems in Pacific coastal cities between 2010 and 2025?",
      lockInExplanation: "Anchored to a specific 15-year window, a defined coastal region, and a measurable cause-and-effect relationship."
    },
    {
      id: "mars-dust",
      subject: "Space Science",
      startingPrompt: "Is Mars red?",
      diagnosis: "too_narrow",
      requiredCategories: ["broaden", "time", "causal"],
      filters: [
        {
          id: "p2-broaden",
          category: "broaden",
          label: "Shift Yes/No \u2192 \u201CHow & Why\u201D mechanism",
          slotText: "Open \u201CHow/Why\u201D",
          isCorrect: true
        },
        {
          id: "p2-time",
          category: "time",
          label: "2004\u20132024 Mars rover missions",
          slotText: "2004\u20132024 rovers",
          isCorrect: true
        },
        {
          id: "p2-causal",
          category: "causal",
          label: "Iron-oxide dust storms \u2192 surface geology",
          slotText: "Dust \u2192 geology",
          isCorrect: true
        },
        {
          id: "p2-bad-narrow",
          category: "causal",
          label: "Exact color code of one Martian pebble",
          slotText: "One pebble",
          isCorrect: false,
          glitchHint: "Glitch! This prompt is already too narrow \u2014 zooming in further starves your sources."
        },
        {
          id: "p2-bad-broad",
          category: "broaden",
          label: "Everything in outer space",
          slotText: "All of space",
          isCorrect: false,
          glitchHint: "Glitch! Jumping to all of space floods the lens \u2014 widen with a focused angle."
        },
        {
          id: "p2-bad-fact",
          category: "region",
          label: "Name Mars\u2019s two moons",
          slotText: "List moons",
          isCorrect: false,
          glitchHint: "Glitch! A quick trivia fact still leaves no room for scientific analysis."
        }
      ],
      buildDraft: (ids) => {
        if (!ids.has("p2-broaden") && !ids.has("p2-causal") && !ids.has("p2-time")) {
          return "Is Mars red?";
        }
        const lead = ids.has("p2-broaden") ? "How do " : "Mars: ";
        const core = ids.has("p2-causal") ? "iron-oxide dust storms shape surface geology" : "red surface dust";
        const time = ids.has("p2-time") ? " (2004\u20132024 rover data)" : "";
        return `${lead}${core}${time}?`;
      },
      finalQuestion: "How do iron-oxide dust storms observed by 2004\u20132024 Mars rovers reshape the planet\u2019s surface geology?",
      lockInExplanation: "Opened from a 1-word yes/no fact into an evidence-rich mechanism backed by two decades of rover observations."
    },
    {
      id: "social-media-sleep",
      subject: "Media & Society",
      startingPrompt: "Social media",
      diagnosis: "too_broad",
      requiredCategories: ["region", "time", "causal"],
      filters: [
        {
          id: "p3-region",
          category: "region",
          label: "U.S. middle school students",
          slotText: "Middle schoolers",
          isCorrect: true
        },
        {
          id: "p3-time",
          category: "time",
          label: "Over the past 5 years",
          slotText: "Past 5 years",
          isCorrect: true
        },
        {
          id: "p3-causal",
          category: "causal",
          label: "Late-night scrolling \u2192 sleep quality",
          slotText: "Scrolling \u2192 sleep",
          isCorrect: true
        },
        {
          id: "p3-bad-broad",
          category: "region",
          label: "Everyone on the internet",
          slotText: "Everyone online",
          isCorrect: false,
          glitchHint: "Glitch! Too wide \u2014 pick a specific population you can study with data."
        },
        {
          id: "p3-bad-narrow",
          category: "time",
          label: "What year was the first app launched?",
          slotText: "Single date",
          isCorrect: false,
          glitchHint: "Glitch! A single lookup date turns inquiry into a dead-end trivia question."
        },
        {
          id: "p3-bad-off",
          category: "causal",
          label: "Deep-sea coral reef bleaching",
          slotText: "Coral reefs",
          isCorrect: false,
          glitchHint: "Glitch! Signal mismatch \u2014 that variable belongs to marine biology, not media habits."
        }
      ],
      buildDraft: (ids) => {
        const parts = [];
        if (ids.has("p3-causal")) parts.push("How late-night social media scrolling affects sleep quality");
        else parts.push("Social media");
        if (ids.has("p3-region")) parts.push("among U.S. middle school students");
        if (ids.has("p3-time")) parts.push("over the past 5 years");
        return parts.join(" ") + (ids.has("p3-causal") ? "?" : "\u2026");
      },
      finalQuestion: "How has late-night social media scrolling affected sleep quality among U.S. middle school students over the past 5 years?",
      lockInExplanation: "Focuses on a clear age group, a recent 5-year timeframe, and a testable link between screen habits and rest."
    },
    {
      id: "printing-press",
      subject: "World History",
      startingPrompt: "When was the printing press invented?",
      diagnosis: "too_narrow",
      requiredCategories: ["broaden", "region", "causal"],
      filters: [
        {
          id: "p4-broaden",
          category: "broaden",
          label: "Open date lookup \u2192 cause & impact",
          slotText: "Open to impact",
          isCorrect: true
        },
        {
          id: "p4-region",
          category: "region",
          label: "15th\u201316th century European towns",
          slotText: "15th\u201316th c. Europe",
          isCorrect: true
        },
        {
          id: "p4-causal",
          category: "causal",
          label: "Cheaper books \u2192 public literacy rates",
          slotText: "Books \u2192 literacy",
          isCorrect: true
        },
        {
          id: "p4-bad-narrow",
          category: "time",
          label: "Exact day the first workshop opened",
          slotText: "One exact day",
          isCorrect: false,
          glitchHint: "Glitch! Another single-date lookup \u2014 use a Broaden lens to open the question up."
        },
        {
          id: "p4-bad-broad",
          category: "broaden",
          label: "All human inventions ever made",
          slotText: "All inventions",
          isCorrect: false,
          glitchHint: "Glitch! Way too broad \u2014 keep the focus anchored on the printing press era."
        },
        {
          id: "p4-bad-off",
          category: "causal",
          label: "Modern e-reader battery life",
          slotText: "E-reader battery",
          isCorrect: false,
          glitchHint: "Glitch! Wrong century \u2014 align your causal angle with historical printing."
        }
      ],
      buildDraft: (ids) => {
        if (!ids.has("p4-broaden") && !ids.has("p4-causal") && !ids.has("p4-region")) {
          return "When was the printing press invented?";
        }
        const lead = ids.has("p4-broaden") ? "How did " : "Printing press: ";
        const core = ids.has("p4-causal") ? "affordable printed books change public literacy rates" : "the printing press";
        const reg = ids.has("p4-region") ? " in 15th\u201316th century European towns" : "";
        return `${lead}${core}${reg}?`;
      },
      finalQuestion: "How did the spread of affordable printed books change public literacy rates in 15th\u201316th century European towns?",
      lockInExplanation: "Transforms a 1-second lookup date into a rich historical investigation of cause, region, and societal change."
    },
    {
      id: "ancient-rome",
      subject: "Ancient History",
      startingPrompt: "Ancient Rome",
      diagnosis: "too_broad",
      requiredCategories: ["time", "region", "causal"],
      filters: [
        {
          id: "p5-time",
          category: "time",
          label: "1st\u20132nd century CE (Pax Romana)",
          slotText: "1st\u20132nd c. CE",
          isCorrect: true
        },
        {
          id: "p5-region",
          category: "region",
          label: "Roman urban neighborhoods",
          slotText: "Roman cities",
          isCorrect: true
        },
        {
          id: "p5-causal",
          category: "causal",
          label: "Aqueduct engineering \u2192 public health",
          slotText: "Aqueducts \u2192 health",
          isCorrect: true
        },
        {
          id: "p5-bad-yesno",
          category: "causal",
          label: "Was Rome a powerful empire? (Yes/No)",
          slotText: "Yes / No check",
          isCorrect: false,
          glitchHint: "Glitch! Yes/no questions stall historical analysis \u2014 look for how or why."
        },
        {
          id: "p5-bad-broad",
          category: "region",
          label: "Every ancient empire worldwide",
          slotText: "All empires",
          isCorrect: false,
          glitchHint: "Glitch! Expanding to every empire floods the lens with millions of sources."
        },
        {
          id: "p5-bad-off",
          category: "time",
          label: "21st-century high-speed rail",
          slotText: "Modern rail",
          isCorrect: false,
          glitchHint: "Glitch! Out of era \u2014 pick a timeframe inside Ancient Rome."
        }
      ],
      buildDraft: (ids) => {
        const parts = [];
        if (ids.has("p5-causal")) parts.push("How aqueduct engineering improved public health");
        else parts.push("Ancient Rome");
        if (ids.has("p5-region")) parts.push("in Roman urban neighborhoods");
        if (ids.has("p5-time")) parts.push("during the 1st\u20132nd century CE");
        return parts.join(" ") + (ids.has("p5-causal") ? "?" : "\u2026");
      },
      finalQuestion: "How did aqueduct engineering during the Pax Romana (1st\u20132nd century CE) improve public health in Roman urban neighborhoods?",
      lockInExplanation: "Narrows a thousand-year empire down to one era, city life, and a concrete engineering-to-health impact."
    },
    {
      id: "school-recycling",
      subject: "Environmental Studies",
      startingPrompt: "Recycling",
      diagnosis: "too_broad",
      requiredCategories: ["region", "time", "causal"],
      filters: [
        {
          id: "p6-region",
          category: "region",
          label: "Suburban school cafeterias",
          slotText: "School cafeterias",
          isCorrect: true
        },
        {
          id: "p6-time",
          category: "time",
          label: "Over one full school year",
          slotText: "One school year",
          isCorrect: true
        },
        {
          id: "p6-causal",
          category: "causal",
          label: "Color-coded sorting bins \u2192 plastic waste",
          slotText: "Bins \u2192 less waste",
          isCorrect: true
        },
        {
          id: "p6-bad-yesno",
          category: "causal",
          label: "Do students recycle? (Yes/No)",
          slotText: "Yes / No check",
          isCorrect: false,
          glitchHint: "Glitch! A simple yes/no won\u2019t produce an evidence-rich comparison."
        },
        {
          id: "p6-bad-broad",
          category: "region",
          label: "All global waste everywhere",
          slotText: "All global waste",
          isCorrect: false,
          glitchHint: "Glitch! Still way too huge \u2014 choose a manageable setting to measure."
        },
        {
          id: "p6-bad-off",
          category: "time",
          label: "Volcanic eruptions on Jupiter\u2019s moon",
          slotText: "Space volcanoes",
          isCorrect: false,
          glitchHint: "Glitch! Off-topic lens \u2014 stay grounded in school recycling."
        }
      ],
      buildDraft: (ids) => {
        const parts = [];
        if (ids.has("p6-causal")) parts.push("How color-coded sorting bins affect plastic waste");
        else parts.push("Recycling");
        if (ids.has("p6-region")) parts.push("in suburban school cafeterias");
        if (ids.has("p6-time")) parts.push("over one full school year");
        return parts.join(" ") + (ids.has("p6-causal") ? "?" : "\u2026");
      },
      finalQuestion: "How do color-coded sorting bins affect plastic waste reduction in suburban school cafeterias over one full school year?",
      lockInExplanation: "Turns a massive global concept into a measurable, local investigation with clear timeframe and evidence."
    }
  ];
  function computeMeters(puzzle, activeIds) {
    const activeFilters = puzzle.filters.filter((f) => f.isCorrect && activeIds.has(f.id));
    const count = activeFilters.length;
    const hasCausal = activeFilters.some((f) => f.category === "causal");
    const hasBroaden = activeFilters.some((f) => f.category === "broaden");
    let focus = 18;
    let sourceDepth = puzzle.diagnosis === "too_broad" ? 96 : 10;
    let openEnded = puzzle.diagnosis === "too_broad" ? 40 : 12;
    if (count === 1) {
      focus = 48;
      sourceDepth = puzzle.diagnosis === "too_broad" ? 88 : 38;
      openEnded = puzzle.diagnosis === "too_broad" ? hasCausal ? 76 : 54 : hasBroaden ? 68 : 34;
    } else if (count === 2) {
      focus = 76;
      sourceDepth = puzzle.diagnosis === "too_broad" ? 82 : 62;
      openEnded = puzzle.diagnosis === "too_broad" ? hasCausal ? 88 : 66 : hasBroaden ? 84 : 58;
    } else if (count >= 3) {
      focus = 98;
      sourceDepth = 76;
      openEnded = 96;
    }
    let opticalState;
    if (count >= 3) {
      opticalState = "locked";
    } else if (count === 0) {
      opticalState = puzzle.diagnosis;
    } else {
      opticalState = "calibrating";
    }
    const focusLabel = count >= 3 ? `${focus}% \xB7 Sharp Lock-In` : count === 0 ? `${focus}% \xB7 ${puzzle.diagnosis === "too_broad" ? "Overexposed" : "Pinched"}` : `${focus}% \xB7 Sharpening (${count}/3)`;
    const depthLabel = sourceDepth > 86 ? `${sourceDepth}% \xB7 Flooded (10M+ hits)` : sourceDepth < 35 ? `${sourceDepth}% \xB7 Starved (1 fact)` : count >= 3 ? `${sourceDepth}% \xB7 Rich Evidence Sweet Spot` : `${sourceDepth}% \xB7 Converging`;
    const openLabel = openEnded >= 90 ? `${openEnded}% \xB7 Evidence-Rich Inquiry` : openEnded < 30 ? `${openEnded}% \xB7 Dead-End Fact / Yes-No` : `${openEnded}% \xB7 Building Inquiry Angle`;
    return {
      focus,
      sourceDepth,
      openEnded,
      focusLabel,
      depthLabel,
      openLabel,
      opticalState
    };
  }

  // src/ui/HudController.ts
  var HudController = class {
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      this.bindEvents();
      this.syncMuteLabel();
    }
    scene;
    audio;
    screen = "title";
    puzzleIndex = 0;
    score = 0;
    glitches = 0;
    totalAttempts = 0;
    correctAttempts = 0;
    activeFilterIds = /* @__PURE__ */ new Set();
    isLocked = false;
    solvedQuestions = [];
    hintTimeout = null;
    draggedFilterId = null;
    // DOM refs
    titleOverlay = document.getElementById("title-overlay");
    startBtn = document.getElementById("start-btn");
    topBar = document.getElementById("top-bar");
    playGrid = document.getElementById("play-grid");
    hudProgress = document.getElementById("hud-progress");
    hudSubject = document.getElementById("hud-subject");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    muteBtn = document.getElementById("mute-btn");
    lensDropZone = document.getElementById("lens-target-zone");
    statusChip = document.getElementById("status-chip");
    questionPlate = document.getElementById("question-plate");
    questionLabel = document.getElementById("question-label");
    questionText = document.getElementById("question-text");
    hintToast = document.getElementById("hint-toast");
    lensSlots = document.getElementById("lens-slots");
    readoutFocus = document.getElementById("readout-focus");
    readoutDepth = document.getElementById("readout-depth");
    readoutOpen = document.getElementById("readout-open");
    barFocus = document.getElementById("bar-focus");
    barDepth = document.getElementById("bar-depth");
    barOpen = document.getElementById("bar-open");
    trayTitle = document.getElementById("tray-title");
    trayHint = document.getElementById("tray-hint");
    filterTray = document.getElementById("filter-tray");
    lockInPanel = document.getElementById("lockin-panel");
    lockInWhy = document.getElementById("lockin-why");
    nextBtn = document.getElementById("next-btn");
    summaryOverlay = document.getElementById("summary-overlay");
    summaryRank = document.getElementById("summary-rank");
    statScore = document.getElementById("stat-score");
    statAccuracy = document.getElementById("stat-accuracy");
    statSolved = document.getElementById("stat-solved");
    summaryLog = document.getElementById("summary-log");
    replayBtn = document.getElementById("replay-btn");
    get currentPuzzle() {
      return PUZZLES[Math.min(this.puzzleIndex, PUZZLES.length - 1)];
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        this.startGame();
      });
      this.nextBtn.addEventListener("click", () => {
        this.audio.playUiClick();
        this.nextPuzzle();
      });
      this.replayBtn.addEventListener("click", () => {
        this.audio.playUiClick();
        this.restartGame();
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.syncMuteLabel();
      });
      this.lensDropZone.addEventListener("dragover", (e) => {
        e.preventDefault();
        this.lensDropZone.classList.add("drag-over");
      });
      this.lensDropZone.addEventListener("dragleave", () => {
        this.lensDropZone.classList.remove("drag-over");
      });
      this.lensDropZone.addEventListener("drop", (e) => {
        e.preventDefault();
        this.lensDropZone.classList.remove("drag-over");
        const id = e.dataTransfer?.getData("text/plain") || this.draggedFilterId;
        if (id) this.applyFilter(id);
        this.draggedFilterId = null;
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.syncMuteLabel();
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startGame();
          return;
        }
        if (this.screen === "playing") {
          if (this.isLocked && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            this.audio.playUiClick();
            this.nextPuzzle();
            return;
          }
          const num = Number(e.key);
          if (num >= 1 && num <= 6 && !this.isLocked) {
            const chips = this.filterTray.querySelectorAll(".filter-chip");
            const chip = chips[num - 1];
            if (chip && !chip.classList.contains("used")) {
              const id = chip.dataset.filterId;
              if (id) this.applyFilter(id);
            }
          }
        }
        if (this.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.playUiClick();
          this.restartGame();
        }
      });
      window.addEventListener("resize", () => {
        requestAnimationFrame(() => {
          this.scene.layoutScene(this.scene.scale.width, this.scene.scale.height);
        });
      });
    }
    syncMuteLabel() {
      const muted = this.audio.isMuted();
      this.muteBtn.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
    }
    startGame() {
      if (this.screen === "playing") return;
      this.audio.unlockAndStartBgm();
      this.audio.playUiClick();
      this.screen = "playing";
      this.puzzleIndex = 0;
      this.score = 0;
      this.glitches = 0;
      this.totalAttempts = 0;
      this.correctAttempts = 0;
      this.solvedQuestions = [];
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.remove("visible");
      this.topBar.classList.add("visible");
      this.playGrid.classList.add("visible");
      this.loadPuzzle(0);
      requestAnimationFrame(() => {
        this.scene.setPlayingLayout(true);
      });
    }
    restartGame() {
      this.screen = "title";
      this.startGame();
    }
    loadPuzzle(index) {
      this.puzzleIndex = index;
      this.activeFilterIds.clear();
      this.isLocked = false;
      this.questionPlate.classList.remove("glitch");
      this.hideToast();
      const puzzle = this.currentPuzzle;
      this.hudProgress.textContent = `${index + 1} / ${PUZZLES.length}`;
      this.hudSubject.textContent = puzzle.subject;
      this.updateScoreHud();
      this.lockInPanel.classList.remove("visible");
      this.filterTray.style.display = "grid";
      this.trayTitle.textContent = "Scope Filters";
      const isCoarse = window.matchMedia("(pointer: coarse)").matches;
      this.trayHint.textContent = isCoarse ? "Tap a lens filter to slot" : "Click or drag into lens";
      this.renderFilterTray(puzzle);
      this.renderLensState();
    }
    renderFilterTray(puzzle) {
      this.filterTray.innerHTML = "";
      const ordered = [...puzzle.filters];
      const swapOrder = [0, 3, 1, 4, 2, 5];
      const arranged = swapOrder.map((i) => ordered[(i + this.puzzleIndex) % ordered.length]).filter((v, idx, arr) => arr.indexOf(v) === idx);
      for (const f of ordered) {
        if (!arranged.includes(f)) arranged.push(f);
      }
      for (const filter of arranged) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "filter-chip";
        btn.draggable = true;
        btn.dataset.filterId = filter.id;
        const meta = CATEGORY_META[filter.category];
        btn.innerHTML = `
        <span class="chip-tag ${filter.category}">${meta.icon} ${meta.label}</span>
        <span class="chip-label">${filter.label}</span>
      `;
        btn.addEventListener("click", () => {
          this.applyFilter(filter.id);
        });
        btn.addEventListener("dragstart", (e) => {
          this.draggedFilterId = filter.id;
          e.dataTransfer?.setData("text/plain", filter.id);
        });
        btn.addEventListener("dragend", () => {
          this.draggedFilterId = null;
          this.lensDropZone.classList.remove("drag-over");
        });
        this.filterTray.appendChild(btn);
      }
    }
    applyFilter(filterId) {
      if (this.screen !== "playing" || this.isLocked) return false;
      const puzzle = this.currentPuzzle;
      const filter = puzzle.filters.find((f) => f.id === filterId);
      if (!filter) return false;
      if (this.activeFilterIds.has(filter.id)) return false;
      this.totalAttempts += 1;
      if (!filter.isCorrect) {
        this.glitches += 1;
        this.audio.playGlitchFuzz();
        this.scene.triggerGlitchFuzz();
        navigator.vibrate?.(25);
        this.questionPlate.classList.remove("glitch");
        void this.questionPlate.offsetWidth;
        this.questionPlate.classList.add("glitch");
        window.setTimeout(() => {
          this.questionPlate.classList.remove("glitch");
        }, 450);
        const chip2 = this.filterTray.querySelector(`[data-filter-id="${filter.id}"]`);
        if (chip2) {
          chip2.classList.remove("rejected");
          void chip2.offsetWidth;
          chip2.classList.add("rejected");
          window.setTimeout(() => {
            chip2.classList.remove("rejected");
          }, 450);
        }
        this.showToast(
          filter.glitchHint || "Glitch! That filter pulls the inquiry out of focus \u2014 try a sharper scope.",
          false
        );
        this.updateScoreHud();
        return false;
      }
      this.correctAttempts += 1;
      this.activeFilterIds.add(filter.id);
      this.score += 100;
      this.audio.playLensClick();
      navigator.vibrate?.(12);
      const chip = this.filterTray.querySelector(`[data-filter-id="${filter.id}"]`);
      chip?.classList.add("used");
      const meters = computeMeters(puzzle, this.activeFilterIds);
      if (meters.opticalState === "locked") {
        this.handleLockIn(puzzle);
      } else {
        this.showToast(
          `Lens calibrated: ${CATEGORY_META[filter.category].label} locked. Add ${3 - this.activeFilterIds.size} more filter${3 - this.activeFilterIds.size === 1 ? "" : "s"}.`,
          true
        );
        this.renderLensState();
      }
      this.updateScoreHud();
      return true;
    }
    removeSlottedFilter(filterId) {
      if (this.isLocked || !this.activeFilterIds.has(filterId)) return;
      this.activeFilterIds.delete(filterId);
      this.score = Math.max(0, this.score - 100);
      this.audio.playDialTick();
      const chip = this.filterTray.querySelector(`[data-filter-id="${filterId}"]`);
      chip?.classList.remove("used");
      this.renderLensState();
      this.updateScoreHud();
    }
    handleLockIn(puzzle) {
      this.isLocked = true;
      this.questionPlate.classList.remove("glitch");
      const bonus = this.glitches === 0 ? 150 : 100;
      this.score += bonus;
      this.solvedQuestions.push({
        subject: puzzle.subject,
        question: puzzle.finalQuestion
      });
      this.audio.playLockIn();
      this.scene.triggerLockInBurst();
      this.hideToast();
      this.renderLensState();
      this.filterTray.style.display = "none";
      this.trayTitle.textContent = "Resonance Locked";
      this.trayHint.textContent = `+${bonus} calibration bonus`;
      this.lockInWhy.textContent = puzzle.lockInExplanation;
      this.nextBtn.textContent = this.puzzleIndex + 1 >= PUZZLES.length ? "View Research Summary \u2192" : "Next Inquiry \u2192";
      this.lockInPanel.classList.add("visible");
    }
    nextPuzzle() {
      if (this.screen !== "playing") return;
      if (this.puzzleIndex + 1 >= PUZZLES.length) {
        this.showSummary();
      } else {
        this.loadPuzzle(this.puzzleIndex + 1);
      }
    }
    showSummary() {
      this.screen = "gameover";
      const accuracy = this.getAccuracy();
      const rank = this.getRank(accuracy);
      this.summaryRank.textContent = rank;
      this.statScore.textContent = String(this.score);
      this.statAccuracy.textContent = `${accuracy}%`;
      this.statSolved.textContent = `${this.solvedQuestions.length} / ${PUZZLES.length}`;
      this.summaryLog.innerHTML = this.solvedQuestions.map(
        (item, i) => `
          <div class="summary-log-item">
            <span>${i + 1}. ${item.subject}</span>
            \u201C${item.question}\u201D
          </div>
        `
      ).join("");
      this.summaryOverlay.classList.add("visible");
    }
    renderLensState() {
      const puzzle = this.currentPuzzle;
      const meters = computeMeters(puzzle, this.activeFilterIds);
      this.scene.setOpticalTelemetry(meters.opticalState, meters.focus);
      this.statusChip.className = "status-chip";
      if (meters.opticalState === "too_broad") {
        this.statusChip.classList.add("broad");
        this.statusChip.textContent = "TOO BROAD \xB7 OVEREXPOSED";
      } else if (meters.opticalState === "too_narrow") {
        this.statusChip.classList.add("narrow");
        this.statusChip.textContent = "TOO NARROW \xB7 FLATLINE";
      } else if (meters.opticalState === "calibrating") {
        this.statusChip.classList.add("calibrating");
        this.statusChip.textContent = `CALIBRATING \xB7 ${this.activeFilterIds.size} / 3 LENSES`;
      } else {
        this.statusChip.classList.add("locked");
        this.statusChip.textContent = "JUST RIGHT \xB7 LOCKED IN";
      }
      this.questionPlate.classList.toggle("locked", meters.opticalState === "locked");
      this.questionLabel.textContent = meters.opticalState === "locked" ? "Focused Inquiry Question" : this.activeFilterIds.size === 0 ? "Starting Prompt" : "Live Draft Inquiry";
      const displayPrompt = meters.opticalState === "locked" ? puzzle.finalQuestion : this.activeFilterIds.size === 0 ? puzzle.startingPrompt : puzzle.buildDraft(this.activeFilterIds);
      this.questionText.textContent = `\u201C${displayPrompt}\u201D`;
      this.questionText.classList.toggle("fuzzy", this.activeFilterIds.size === 0);
      this.lensSlots.innerHTML = "";
      for (const cat of puzzle.requiredCategories) {
        const active = puzzle.filters.find(
          (f) => f.isCorrect && f.category === cat && this.activeFilterIds.has(f.id)
        );
        const slot = document.createElement("div");
        slot.className = active ? "lens-slot filled" : "lens-slot";
        const meta = CATEGORY_META[cat];
        slot.innerHTML = `
        <div class="slot-cat">${meta.icon} ${meta.short}</div>
        <div class="slot-val">${active ? active.slotText : "Empty lens"}</div>
      `;
        if (active && !this.isLocked) {
          slot.title = "Click to remove filter";
          slot.addEventListener("click", () => this.removeSlottedFilter(active.id));
        }
        this.lensSlots.appendChild(slot);
      }
      this.readoutFocus.textContent = meters.focusLabel;
      this.barFocus.style.width = `${meters.focus}%`;
      this.barFocus.className = `meter-fill ${meters.opticalState === "locked" ? "good" : meters.opticalState === "too_narrow" ? "narrow" : "broad"}`;
      this.readoutDepth.textContent = meters.depthLabel;
      this.barDepth.style.width = `${meters.sourceDepth}%`;
      this.barDepth.className = `meter-fill ${meters.sourceDepth >= 62 && meters.sourceDepth <= 86 ? "good" : meters.sourceDepth > 86 ? "broad" : "narrow"}`;
      this.readoutOpen.textContent = meters.openLabel;
      this.barOpen.style.width = `${meters.openEnded}%`;
      this.barOpen.className = `meter-fill ${meters.openEnded >= 84 ? "good" : meters.openEnded < 35 ? "narrow" : "broad"}`;
    }
    showToast(message, isInfo) {
      if (this.hintTimeout !== null) {
        window.clearTimeout(this.hintTimeout);
        this.hintTimeout = null;
      }
      this.hintToast.textContent = message;
      this.hintToast.classList.toggle("info", isInfo);
      this.hintToast.classList.add("visible");
      this.hintTimeout = window.setTimeout(() => {
        this.hideToast();
      }, 3600);
    }
    hideToast() {
      this.hintToast.classList.remove("visible");
    }
    getAccuracy() {
      if (this.totalAttempts === 0) return 100;
      return Math.round(this.correctAttempts / this.totalAttempts * 100);
    }
    getRank(accuracy) {
      if (accuracy >= 90) return "Master Astronomer of Inquiry";
      if (accuracy >= 72) return "Senior Observatory Fellow";
      return "Junior Optics Researcher";
    }
    updateScoreHud() {
      this.hudScore.textContent = String(this.score);
      this.hudStreak.textContent = `${this.getAccuracy()}%`;
    }
    getStateSnapshot() {
      const puzzle = this.currentPuzzle;
      const meters = computeMeters(puzzle, this.activeFilterIds);
      const accuracy = this.getAccuracy();
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        puzzleIndex: this.puzzleIndex,
        totalPuzzles: PUZZLES.length,
        puzzleId: puzzle.id,
        opticalState: meters.opticalState,
        slottedCount: this.activeFilterIds.size,
        glitches: this.glitches,
        isLocked: this.isLocked,
        meters,
        player: {
          rank: this.getRank(accuracy),
          accuracy
        }
      };
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new ObservatoryAudio();
    void audio.preload();
    const scene = new ObservatoryScene();
    const hud = new HudController(scene, audio);
    const startBtn = document.getElementById("start-btn");
    if (startBtn) startBtn.disabled = true;
    scene.setOnReady(() => {
      if (startBtn) startBtn.disabled = false;
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0e1420",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.game = {
      get state() {
        return hud.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSim(dt);
        }
      },
      pause() {
        game.scene.pause("ObservatoryScene");
      },
      resume() {
        game.scene.resume("ObservatoryScene");
      },
      startGame() {
        hud.startGame();
      },
      selectFilter(filterId) {
        return hud.applyFilter(filterId);
      },
      nextPuzzle() {
        hud.nextPuzzle();
      },
      restartGame() {
        hud.restartGame();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVhEU1oxdS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9PYnNlcnZhdG9yeVNjZW5lLnRzIiwgIi4uL3NyYy9wdXp6bGVzLnRzIiwgIi4uL3NyYy91aS9IdWRDb250cm9sbGVyLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IE9ic2VydmF0b3J5QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IE9ic2VydmF0b3J5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9PYnNlcnZhdG9yeVNjZW5lJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL0h1ZENvbnRyb2xsZXInO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIGxvY2FsIG9mZmxpbmUgT0ZMIGZvbnRzIGJlZm9yZSByZW5kZXJpbmdcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBncmFjZWZ1bGx5IGlmIGZvbnQgQVBJIGlzIHVuYXZhaWxhYmxlXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgT2JzZXJ2YXRvcnlBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzY2VuZSA9IG5ldyBPYnNlcnZhdG9yeVNjZW5lKCk7XG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNjZW5lLCBhdWRpbyk7XG5cbiAgY29uc3Qgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICBpZiAoc3RhcnRCdG4pIHN0YXJ0QnRuLmRpc2FibGVkID0gdHJ1ZTtcblxuICBzY2VuZS5zZXRPblJlYWR5KCgpID0+IHtcbiAgICBpZiAoc3RhcnRCdG4pIHN0YXJ0QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gIH0pO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwZTE0MjAnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKFBoYXNlci5Db3JlLkV2ZW50cy5SRUFEWSwgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgZGVidWcgJiBwbGF5dGVzdCBoYW5kbGVcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGh1ZC5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnT2JzZXJ2YXRvcnlTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ09ic2VydmF0b3J5U2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGh1ZC5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdEZpbHRlcihmaWx0ZXJJZDogc3RyaW5nKSB7XG4gICAgICByZXR1cm4gaHVkLmFwcGx5RmlsdGVyKGZpbHRlcklkKTtcbiAgICB9LFxuICAgIG5leHRQdXp6bGUoKSB7XG4gICAgICBodWQubmV4dFB1enpsZSgpO1xuICAgIH0sXG4gICAgcmVzdGFydEdhbWUoKSB7XG4gICAgICBodWQucmVzdGFydEdhbWUoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIE9ic2VydmF0b3J5QXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2xlbnNfb2ZfaW5xdWlyeV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9vYnNlcnZhdG9yeV9iZ20ubXAzJyxcbiAgICAgICAgbGVuc0NsaWNrOiAnYXNzZXRzL2F1ZGlvL2xlbnNfY2xpY2sud2F2JyxcbiAgICAgICAgZGlhbFRpY2s6ICdhc3NldHMvYXVkaW8vZGlhbF90aWNrLndhdicsXG4gICAgICAgIGdsaXRjaEZ1eno6ICdhc3NldHMvYXVkaW8vZ2xpdGNoX2Z1enoud2F2JyxcbiAgICAgICAgbG9ja0luOiAnYXNzZXRzL2F1ZGlvL2xvY2tfaW4ud2F2JyxcbiAgICAgICAgdWlDbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBBdWRpbyBmYWlsdXJlIG11c3QgbmV2ZXIgYmxvY2sgZ2FtZXBsYXlcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUxlbnNDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbGVuc0NsaWNrJywgeyB2b2x1bWU6IDAuNzgsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlEaWFsVGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGlhbFRpY2snLCB7IHZvbHVtZTogMC41Miwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheUdsaXRjaEZ1enooKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dsaXRjaEZ1enonLCB7IHZvbHVtZTogMC43Miwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgcGxheUxvY2tJbigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbG9ja0luJywgeyB2b2x1bWU6IDAuODQgfSk7XG4gIH1cblxuICBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlDbGljaycsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSB7IE9wdGljYWxTdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIExvY2tQdWxzZSB7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgT2JzZXJ2YXRvcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdmlnbmV0dGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGVsZXNjb3BlUmluZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBvcHRpY3NHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZ2xpdGNoR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGR1c3RHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBkdXN0TW90ZXM6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBsb2NrUHVsc2VzOiBMb2NrUHVsc2VbXSA9IFtdO1xuXG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgb3B0aWNhbFN0YXRlOiBPcHRpY2FsU3RhdGUgPSAndG9vX2Jyb2FkJztcbiAgcHJpdmF0ZSBmb2N1c1Byb2dyZXNzID0gMC4xODtcbiAgcHJpdmF0ZSB0YXJnZXRGb2N1c1Byb2dyZXNzID0gMC4xODtcbiAgcHJpdmF0ZSBnbGl0Y2hUaW1lciA9IDA7XG4gIHByaXZhdGUgbG9ja0ZsYXNoVGltZXIgPSAwO1xuICBwcml2YXRlIHJpbmdBbmdsZSA9IDA7XG5cbiAgcHJpdmF0ZSBsZW5zQ2VudGVyWCA9IDM2MDtcbiAgcHJpdmF0ZSBsZW5zQ2VudGVyWSA9IDM0MDtcbiAgcHJpdmF0ZSBsZW5zUmFkaXVzID0gMTU1O1xuICBwcml2YXRlIGlzUGxheWluZyA9IGZhbHNlO1xuXG4gIHByaXZhdGUgb25SZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ09ic2VydmF0b3J5U2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0T25SZWFkeShjYjogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrID0gY2I7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ29ic2VydmF0b3J5X2JnJykpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZSgnb2JzZXJ2YXRvcnlfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL29ic2VydmF0b3J5X2JnLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCd0ZWxlc2NvcGVfcmluZycpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RlbGVzY29wZV9yaW5nJywgJ2Fzc2V0cy9zcHJpdGVzL3RlbGVzY29wZV9yaW5nLnBuZycpO1xuICAgIH1cbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuICAgIHRoaXMuZ2xpdGNoVGltZXIgPSAwO1xuICAgIHRoaXMubG9ja0ZsYXNoVGltZXIgPSAwO1xuICAgIHRoaXMubG9ja1B1bHNlcyA9IFtdO1xuXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdvYnNlcnZhdG9yeV9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy52aWduZXR0ZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG5cbiAgICB0aGlzLmR1c3RHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuaW5pdER1c3RNb3RlcygpO1xuXG4gICAgdGhpcy50ZWxlc2NvcGVSaW5nID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3RlbGVzY29wZV9yaW5nJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLm9wdGljc0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5nbGl0Y2hHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICBjb25zdCBoYW5kbGVSZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBoYW5kbGVSZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIGhhbmRsZVJlc2l6ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjaz8uKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXREdXN0TW90ZXMoKTogdm9pZCB7XG4gICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCB0aGlzLnNjYWxlLndpZHRoKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMjQwLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICB0aGlzLmR1c3RNb3Rlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSAqIHcsXG4gICAgICAgIHk6IE1hdGgucmFuZG9tKCkgKiBoLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTAsXG4gICAgICAgIHZ5OiAtNCAtIE1hdGgucmFuZG9tKCkgKiAxMCxcbiAgICAgICAgcjogMS4xICsgTWF0aC5yYW5kb20oKSAqIDIuMSxcbiAgICAgICAgYWxwaGE6IDAuMTYgKyBNYXRoLnJhbmRvbSgpICogMC4zNCxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHNldFBsYXlpbmdMYXlvdXQocGxheWluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNQbGF5aW5nID0gcGxheWluZztcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgfVxuXG4gIHNldE9wdGljYWxUZWxlbWV0cnkoc3RhdGU6IE9wdGljYWxTdGF0ZSwgZm9jdXNQZXJjZW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLm9wdGljYWxTdGF0ZSA9IHN0YXRlO1xuICAgIHRoaXMudGFyZ2V0Rm9jdXNQcm9ncmVzcyA9IFBoYXNlci5NYXRoLkNsYW1wKGZvY3VzUGVyY2VudCAvIDEwMCwgMC4xLCAxKTtcbiAgfVxuXG4gIHRyaWdnZXJHbGl0Y2hGdXp6KCk6IHZvaWQge1xuICAgIHRoaXMuZ2xpdGNoVGltZXIgPSAwLjQ0O1xuICB9XG5cbiAgdHJpZ2dlckxvY2tJbkJ1cnN0KCk6IHZvaWQge1xuICAgIHRoaXMubG9ja0ZsYXNoVGltZXIgPSAwLjg1O1xuICAgIHRoaXMubG9ja1B1bHNlcy5wdXNoKFxuICAgICAgeyByYWRpdXM6IHRoaXMubGVuc1JhZGl1cyAqIDAuNDUsIGFscGhhOiAwLjk1LCBjb2xvcjogMHg1ZWUwYTAgfSxcbiAgICAgIHsgcmFkaXVzOiB0aGlzLmxlbnNSYWRpdXMgKiAwLjMsIGFscGhhOiAwLjg1LCBjb2xvcjogMHhmMmNmODIgfSxcbiAgICApO1xuICB9XG5cbiAgbGF5b3V0U2NlbmUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmcgfHwgIXRoaXMudGVsZXNjb3BlUmluZykgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxLCB3aWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDEsIGhlaWdodCk7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmcud2lkdGgsIGggLyB0aGlzLmJnLmhlaWdodCkgKiAxLjAzO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyBTb2Z0IGF0bW9zcGhlcmljIHZpZ25ldHRlXG4gICAgdGhpcy52aWduZXR0ZS5jbGVhcigpO1xuICAgIHRoaXMudmlnbmV0dGUuZmlsbFN0eWxlKDB4MGEwZjFhLCAwLjQyKTtcbiAgICB0aGlzLnZpZ25ldHRlLmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQWxpZ24gYnJhc3MgdGVsZXNjb3BlIHJpbmcgYmVoaW5kIHRoZSBIVE1MIGxlbnMgZHJvcCB6b25lIGR1cmluZyBnYW1lcGxheVxuICAgIGNvbnN0IHpvbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVucy10YXJnZXQtem9uZScpO1xuICAgIGlmICh0aGlzLmlzUGxheWluZyAmJiB6b25lKSB7XG4gICAgICBjb25zdCByZWN0ID0gem9uZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGlmIChyZWN0LndpZHRoID4gNDAgJiYgcmVjdC5oZWlnaHQgPiA0MCkge1xuICAgICAgICB0aGlzLmxlbnNDZW50ZXJYID0gcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIDAuNTtcbiAgICAgICAgdGhpcy5sZW5zQ2VudGVyWSA9IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjU7XG4gICAgICAgIGNvbnN0IG1heERpYSA9IE1hdGgubWluKHJlY3Qud2lkdGggKiAwLjk0LCByZWN0LmhlaWdodCAqIDAuOTYsIDQyMCk7XG4gICAgICAgIHRoaXMubGVuc1JhZGl1cyA9IE1hdGgubWF4KDgyLCBtYXhEaWEgKiAwLjQ2KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMubGVuc0NlbnRlclggPSB3ICogMC4yODtcbiAgICAgICAgdGhpcy5sZW5zQ2VudGVyWSA9IGggKiAwLjQ4O1xuICAgICAgICB0aGlzLmxlbnNSYWRpdXMgPSBNYXRoLm1pbih3ICogMC4yMiwgaCAqIDAuMzQsIDE4NSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFRpdGxlIHNjcmVlbjogY2VudGVyZWQgZHJhbWF0aWMgZnJhbWluZ1xuICAgICAgdGhpcy5sZW5zQ2VudGVyWCA9IHcgKiAwLjU7XG4gICAgICB0aGlzLmxlbnNDZW50ZXJZID0gaCAqIDAuNTtcbiAgICAgIHRoaXMubGVuc1JhZGl1cyA9IE1hdGgubWluKHcgKiAwLjMyLCBoICogMC40LCAyMTUpO1xuICAgIH1cblxuICAgIGNvbnN0IHJpbmdUYXJnZXREaWFtZXRlciA9IHRoaXMubGVuc1JhZGl1cyAqIDIuMjU7XG4gICAgY29uc3QgcmluZ1NjYWxlID0gcmluZ1RhcmdldERpYW1ldGVyIC8gNTEyO1xuICAgIHRoaXMudGVsZXNjb3BlUmluZy5zZXRQb3NpdGlvbih0aGlzLmxlbnNDZW50ZXJYLCB0aGlzLmxlbnNDZW50ZXJZKS5zZXRTY2FsZShyaW5nU2NhbGUpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltKGR0KTtcbiAgfVxuXG4gIHN0ZXBTaW0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdDtcbiAgICB0aGlzLmZvY3VzUHJvZ3Jlc3MgKz0gKHRoaXMudGFyZ2V0Rm9jdXNQcm9ncmVzcyAtIHRoaXMuZm9jdXNQcm9ncmVzcykgKiBNYXRoLm1pbigxLCBkdCAqIDYuNSk7XG5cbiAgICBpZiAodGhpcy5nbGl0Y2hUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuZ2xpdGNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmdsaXRjaFRpbWVyIC0gZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5sb2NrRmxhc2hUaW1lciA+IDApIHtcbiAgICAgIHRoaXMubG9ja0ZsYXNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmxvY2tGbGFzaFRpbWVyIC0gZHQpO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSBicmFzcyB2ZXJuaWVyIHJvdGF0aW9uXG4gICAgY29uc3Qgcm90U3BlZWQgPSB0aGlzLm9wdGljYWxTdGF0ZSA9PT0gJ2xvY2tlZCcgPyAwLjA0IDogdGhpcy5nbGl0Y2hUaW1lciA+IDAgPyAtMC45IDogMC4xMjtcbiAgICB0aGlzLnJpbmdBbmdsZSArPSByb3RTcGVlZCAqIGR0O1xuXG4gICAgLy8gTWljcm8tc2hha2Ugb24gZ2xpdGNoIGZ1enpcbiAgICBjb25zdCBzaGFrZVggPSB0aGlzLmdsaXRjaFRpbWVyID4gMCA/IChNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA5NSkgKiA2ICogKHRoaXMuZ2xpdGNoVGltZXIgLyAwLjQ0KSkgOiAwO1xuICAgIGNvbnN0IHNoYWtlWSA9IHRoaXMuZ2xpdGNoVGltZXIgPiAwID8gKE1hdGguY29zKHRoaXMuc2ltVGltZSAqIDExNSkgKiA0ICogKHRoaXMuZ2xpdGNoVGltZXIgLyAwLjQ0KSkgOiAwO1xuXG4gICAgaWYgKHRoaXMudGVsZXNjb3BlUmluZykge1xuICAgICAgdGhpcy50ZWxlc2NvcGVSaW5nLnNldFBvc2l0aW9uKHRoaXMubGVuc0NlbnRlclggKyBzaGFrZVgsIHRoaXMubGVuc0NlbnRlclkgKyBzaGFrZVkpO1xuICAgICAgdGhpcy50ZWxlc2NvcGVSaW5nLnNldFJvdGF0aW9uKE1hdGguc2luKHRoaXMucmluZ0FuZ2xlKSAqIDAuMDgpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0R1c3QoZHQpO1xuICAgIHRoaXMuZHJhd09wdGljcyh0aGlzLmxlbnNDZW50ZXJYICsgc2hha2VYLCB0aGlzLmxlbnNDZW50ZXJZICsgc2hha2VZLCBkdCk7XG4gICAgdGhpcy5kcmF3R2xpdGNoKHRoaXMubGVuc0NlbnRlclggKyBzaGFrZVgsIHRoaXMubGVuc0NlbnRlclkgKyBzaGFrZVkpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RHVzdChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmR1c3RHZngpIHJldHVybjtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgdGhpcy5kdXN0R2Z4LmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG0ueCArPSAobS52eCArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDAuNyArIG0ucGhhc2UpICogNSkgKiBkdDtcbiAgICAgIG0ueSArPSBtLnZ5ICogZHQ7XG4gICAgICBpZiAobS55IDwgLTEwKSB7XG4gICAgICAgIG0ueSA9IGggKyAxMDtcbiAgICAgICAgbS54ID0gTWF0aC5yYW5kb20oKSAqIHc7XG4gICAgICB9XG4gICAgICBpZiAobS54IDwgLTEwKSBtLnggPSB3ICsgMTA7XG4gICAgICBpZiAobS54ID4gdyArIDEwKSBtLnggPSAtMTA7XG5cbiAgICAgIGNvbnN0IHR3aW5rbGUgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEuNiArIG0ucGhhc2UpO1xuICAgICAgdGhpcy5kdXN0R2Z4LmZpbGxTdHlsZSgweGY1ZGZhZCwgbS5hbHBoYSAqIHR3aW5rbGUpO1xuICAgICAgdGhpcy5kdXN0R2Z4LmZpbGxDaXJjbGUobS54LCBtLnksIG0ucik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY2NlbnRDb2xvcigpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLmdsaXRjaFRpbWVyID4gMCkgcmV0dXJuIDB4ZmY2YjZiO1xuICAgIHN3aXRjaCAodGhpcy5vcHRpY2FsU3RhdGUpIHtcbiAgICAgIGNhc2UgJ3Rvb19icm9hZCc6XG4gICAgICAgIHJldHVybiAweGYwN2Q1NjtcbiAgICAgIGNhc2UgJ3Rvb19uYXJyb3cnOlxuICAgICAgICByZXR1cm4gMHg2MmI4ZjU7XG4gICAgICBjYXNlICdjYWxpYnJhdGluZyc6XG4gICAgICAgIHJldHVybiAweGYyY2Y4MjtcbiAgICAgIGNhc2UgJ2xvY2tlZCc6XG4gICAgICAgIHJldHVybiAweDVlZTBhMDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdPcHRpY3MoY3g6IG51bWJlciwgY3k6IG51bWJlciwgZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5vcHRpY3NHZngpIHJldHVybjtcbiAgICB0aGlzLm9wdGljc0dmeC5jbGVhcigpO1xuXG4gICAgY29uc3QgciA9IHRoaXMubGVuc1JhZGl1cyAqIDAuNzg7XG4gICAgY29uc3QgYWNjZW50ID0gdGhpcy5nZXRBY2NlbnRDb2xvcigpO1xuXG4gICAgLy8gU3VidGxlIGRhcmsgb3B0aWNhbCBnbGFzcyBiYWNraW5nIGluc2lkZSB0aGUgYnJhc3MgYmV6ZWxcbiAgICB0aGlzLm9wdGljc0dmeC5maWxsU3R5bGUoMHgwOTEwMWEsIDAuNzIpO1xuICAgIHRoaXMub3B0aWNzR2Z4LmZpbGxDaXJjbGUoY3gsIGN5LCByICogMS4wMik7XG5cbiAgICAvLyBTdWJ0bGUgcG9sYXIgcmV0aWNsZSBncmlkXG4gICAgdGhpcy5vcHRpY3NHZngubGluZVN0eWxlKDEsIDB4ZDRhODU3LCAwLjE2KTtcbiAgICB0aGlzLm9wdGljc0dmeC5zdHJva2VDaXJjbGUoY3gsIGN5LCByICogMC4zNSk7XG4gICAgdGhpcy5vcHRpY3NHZnguc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgciAqIDAuNjgpO1xuICAgIHRoaXMub3B0aWNzR2Z4LmxpbmVCZXR3ZWVuKGN4IC0gciAqIDAuOTQsIGN5LCBjeCArIHIgKiAwLjk0LCBjeSk7XG4gICAgdGhpcy5vcHRpY3NHZngubGluZUJldHdlZW4oY3gsIGN5IC0gciAqIDAuOTQsIGN4LCBjeSArIHIgKiAwLjk0KTtcblxuICAgIC8vIEdsb3dpbmcgY29uY2VudHJpYyBmb2N1cyByaW5ncyAodGlnaHRlbi9leHBhbmQgYmFzZWQgb24gZm9jdXNQcm9ncmVzcylcbiAgICBjb25zdCBzcHJlYWQgPVxuICAgICAgdGhpcy5vcHRpY2FsU3RhdGUgPT09ICd0b29fYnJvYWQnXG4gICAgICAgID8gMS4xOFxuICAgICAgICA6IHRoaXMub3B0aWNhbFN0YXRlID09PSAndG9vX25hcnJvdydcbiAgICAgICAgPyAwLjQyXG4gICAgICAgIDogUGhhc2VyLk1hdGguTGluZWFyKDEuMDgsIDAuODgsIHRoaXMuZm9jdXNQcm9ncmVzcyk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgcHVsc2UgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAoMi4yIC0gaSAqIDAuNCkgKyBpICogMS40KSAqICh0aGlzLm9wdGljYWxTdGF0ZSA9PT0gJ2xvY2tlZCcgPyAyIDogNSk7XG4gICAgICBjb25zdCByaW5nUiA9IHIgKiAoMC41NiArIGkgKiAwLjE4KSAqIE1hdGgubWluKDEuMDUsIHNwcmVhZCkgKyBwdWxzZTtcbiAgICAgIGNvbnN0IGFscGhhID0gdGhpcy5vcHRpY2FsU3RhdGUgPT09ICdsb2NrZWQnID8gMC43NSAtIGkgKiAwLjE1IDogMC41MiAtIGkgKiAwLjExO1xuICAgICAgdGhpcy5vcHRpY3NHZngubGluZVN0eWxlKGkgPT09IDAgPyAyLjUgOiAxLjYsIGFjY2VudCwgYWxwaGEpO1xuICAgICAgdGhpcy5vcHRpY3NHZnguc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgTWF0aC5tYXgoMTgsIHJpbmdSKSk7XG5cbiAgICAgIC8vIFJvdGF0aW5nIHZlcm5pZXIgYXJjIHRpY2tzXG4gICAgICBjb25zdCBhcmNTdGFydCA9IHRoaXMuc2ltVGltZSAqIChpICUgMiA9PT0gMCA/IDAuNDUgOiAtMC4zNSkgKyBpICogMi4xO1xuICAgICAgdGhpcy5vcHRpY3NHZngubGluZVN0eWxlKDMsIDB4ZjJjZjgyLCAwLjQ4KTtcbiAgICAgIHRoaXMub3B0aWNzR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5vcHRpY3NHZnguYXJjKGN4LCBjeSwgTWF0aC5tYXgoMjIsIHJpbmdSICsgNCksIGFyY1N0YXJ0LCBhcmNTdGFydCArIDAuNTUpO1xuICAgICAgdGhpcy5vcHRpY3NHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIE9wdGljcyBXYXZlIE9zY2lsbG9zY29wZSB3YXZlZm9ybSBhY3Jvc3MgdGhlIHVwcGVyLWNlbnRlciBhcGVydHVyZSBiYW5kXG4gICAgY29uc3Qgd2F2ZVkgPSBjeSAtIHIgKiAwLjQyO1xuICAgIGNvbnN0IHdhdmVXaWR0aCA9IHIgKiAxLjQ2O1xuICAgIGNvbnN0IHN0YXJ0WCA9IGN4IC0gd2F2ZVdpZHRoICogMC41O1xuICAgIGNvbnN0IHNhbXBsZXMgPSA1NDtcblxuICAgIC8vIEZhaW50IG9zY2lsbG9zY29wZSBiYXNlbGluZVxuICAgIHRoaXMub3B0aWNzR2Z4LmxpbmVTdHlsZSgxLCBhY2NlbnQsIDAuMjQpO1xuICAgIHRoaXMub3B0aWNzR2Z4LmxpbmVCZXR3ZWVuKHN0YXJ0WCwgd2F2ZVksIHN0YXJ0WCArIHdhdmVXaWR0aCwgd2F2ZVkpO1xuXG4gICAgY29uc3QgZHJhd1dhdmUgPSAoY29sb3I6IG51bWJlciwgYWxwaGE6IG51bWJlciwgcGhhc2VPZmZzZXQ6IG51bWJlciwgdGhpY2tuZXNzOiBudW1iZXIpID0+IHtcbiAgICAgIHRoaXMub3B0aWNzR2Z4LmxpbmVTdHlsZSh0aGlja25lc3MsIGNvbG9yLCBhbHBoYSk7XG4gICAgICB0aGlzLm9wdGljc0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgICBjb25zdCB1ID0gaSAvIHNhbXBsZXM7IC8vIDAuLjFcbiAgICAgICAgY29uc3QgeCA9IHN0YXJ0WCArIHUgKiB3YXZlV2lkdGg7XG4gICAgICAgIGNvbnN0IGVudiA9IE1hdGguc2luKHUgKiBNYXRoLlBJKTsgLy8gVGFwZXIgY2xlYW5seSBhdCBhcGVydHVyZSBlZGdlc1xuICAgICAgICBsZXQgeU9mZnNldCA9IDA7XG5cbiAgICAgICAgaWYgKHRoaXMuZ2xpdGNoVGltZXIgPiAwKSB7XG4gICAgICAgICAgLy8gSmFnZ2VkIHN0YXRpYyB3YXZlIGR1cmluZyBnbGl0Y2hcbiAgICAgICAgICB5T2Zmc2V0ID1cbiAgICAgICAgICAgIChNYXRoLnNpbih1ICogMzggKyB0aGlzLnNpbVRpbWUgKiA0MikgKiAxOCArXG4gICAgICAgICAgICAgIE1hdGguY29zKHUgKiA2NyAtIHRoaXMuc2ltVGltZSAqIDU1KSAqIDEyKSAqXG4gICAgICAgICAgICBlbnY7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5vcHRpY2FsU3RhdGUgPT09ICd0b29fYnJvYWQnKSB7XG4gICAgICAgICAgLy8gT3ZlcmV4cG9zZWQgbm9pc3kgbXVsdGktZnJlcXVlbmN5IHdhdmVcbiAgICAgICAgICB5T2Zmc2V0ID1cbiAgICAgICAgICAgIChNYXRoLnNpbih1ICogMjIgKyB0aGlzLnNpbVRpbWUgKiA1LjQgKyBwaGFzZU9mZnNldCkgKiAxOCArXG4gICAgICAgICAgICAgIE1hdGguc2luKHUgKiA0MSAtIHRoaXMuc2ltVGltZSAqIDguMSkgKiAxMCArXG4gICAgICAgICAgICAgIE1hdGguY29zKHUgKiAxMyArIHRoaXMuc2ltVGltZSAqIDMuMSkgKiA2KSAqXG4gICAgICAgICAgICBlbnY7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5vcHRpY2FsU3RhdGUgPT09ICd0b29fbmFycm93Jykge1xuICAgICAgICAgIC8vIFBpbmNoZWQgbG93LWFtcGxpdHVkZSBmbGF0bGluZSBwdWxzZVxuICAgICAgICAgIGNvbnN0IHBpbmNoID0gTWF0aC5leHAoLU1hdGgucG93KCh1IC0gMC41KSAqIDksIDIpKTtcbiAgICAgICAgICB5T2Zmc2V0ID0gTWF0aC5zaW4odSAqIDMwICsgdGhpcy5zaW1UaW1lICogMy4wICsgcGhhc2VPZmZzZXQpICogMTUgKiBwaW5jaDtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLm9wdGljYWxTdGF0ZSA9PT0gJ2NhbGlicmF0aW5nJykge1xuICAgICAgICAgIC8vIENvbnZlcmdpbmcgaGFybW9uaWNcbiAgICAgICAgICBjb25zdCBub2lzZU1peCA9IDEgLSB0aGlzLmZvY3VzUHJvZ3Jlc3M7XG4gICAgICAgICAgY29uc3QgY2xlYW4gPSBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDQgKyB0aGlzLnNpbVRpbWUgKiAzLjIgKyBwaGFzZU9mZnNldCkgKiAxODtcbiAgICAgICAgICBjb25zdCBjaGFvcyA9IE1hdGguc2luKHUgKiAyOSAtIHRoaXMuc2ltVGltZSAqIDYuNSkgKiAxMSAqIG5vaXNlTWl4O1xuICAgICAgICAgIHlPZmZzZXQgPSAoY2xlYW4gKyBjaGFvcykgKiBlbnY7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gTG9ja2VkLWluIGx1bWlub3VzIGdvbGRlbi1lbWVyYWxkIHN0YW5kaW5nIGhhcm1vbmljXG4gICAgICAgICAgeU9mZnNldCA9XG4gICAgICAgICAgICBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDQgKyB0aGlzLnNpbVRpbWUgKiAyLjggKyBwaGFzZU9mZnNldCkgKiAxOSAqIGVudjtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHkgPSB3YXZlWSArIHlPZmZzZXQ7XG4gICAgICAgIGlmIChpID09PSAwKSB0aGlzLm9wdGljc0dmeC5tb3ZlVG8oeCwgeSk7XG4gICAgICAgIGVsc2UgdGhpcy5vcHRpY3NHZngubGluZVRvKHgsIHkpO1xuICAgICAgfVxuICAgICAgdGhpcy5vcHRpY3NHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH07XG5cbiAgICAvLyBHbG93IHBhc3MgKyBjcmlzcCBjb3JlIHBhc3NcbiAgICBkcmF3V2F2ZShhY2NlbnQsIDAuMjgsIDAuMjUsIDYpO1xuICAgIGRyYXdXYXZlKGFjY2VudCwgMC45LCAwLCAyLjIpO1xuICAgIGlmICh0aGlzLm9wdGljYWxTdGF0ZSA9PT0gJ2xvY2tlZCcpIHtcbiAgICAgIGRyYXdXYXZlKDB4ZjJjZjgyLCAwLjU1LCBNYXRoLlBJLCAxLjUpO1xuICAgIH1cblxuICAgIC8vIEV4cGFuZGluZyBMb2NrLUluIFJlc29uYW5jZSBQdWxzZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5sb2NrUHVsc2VzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5sb2NrUHVsc2VzW2ldO1xuICAgICAgcC5yYWRpdXMgKz0gZHQgKiAyMTA7XG4gICAgICBwLmFscGhhIC09IGR0ICogMS4xNTtcbiAgICAgIGlmIChwLmFscGhhIDw9IDApIHtcbiAgICAgICAgdGhpcy5sb2NrUHVsc2VzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICB0aGlzLm9wdGljc0dmeC5saW5lU3R5bGUoMywgcC5jb2xvciwgcC5hbHBoYSk7XG4gICAgICB0aGlzLm9wdGljc0dmeC5zdHJva2VDaXJjbGUoY3gsIGN5LCBwLnJhZGl1cyk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMubG9ja0ZsYXNoVGltZXIgPiAwKSB7XG4gICAgICBjb25zdCBmbGFzaEFscGhhID0gKHRoaXMubG9ja0ZsYXNoVGltZXIgLyAwLjg1KSAqIDAuMjQ7XG4gICAgICB0aGlzLm9wdGljc0dmeC5maWxsU3R5bGUoMHg1ZWUwYTAsIGZsYXNoQWxwaGEpO1xuICAgICAgdGhpcy5vcHRpY3NHZnguZmlsbENpcmNsZShjeCwgY3ksIHIgKiAxLjA1KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdHbGl0Y2goY3g6IG51bWJlciwgY3k6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5nbGl0Y2hHZngpIHJldHVybjtcbiAgICB0aGlzLmdsaXRjaEdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLmdsaXRjaFRpbWVyIDw9IDApIHJldHVybjtcblxuICAgIGNvbnN0IGludGVuc2l0eSA9IHRoaXMuZ2xpdGNoVGltZXIgLyAwLjQ0O1xuICAgIGNvbnN0IHIgPSB0aGlzLmxlbnNSYWRpdXMgKiAwLjg0O1xuXG4gICAgLy8gUkdCIGNocm9tYXRpYyBhYmVycmF0aW9uIHJpbmdzXG4gICAgdGhpcy5nbGl0Y2hHZngubGluZVN0eWxlKDIuNSwgMHhmZjRkNmQsIDAuNzIgKiBpbnRlbnNpdHkpO1xuICAgIHRoaXMuZ2xpdGNoR2Z4LnN0cm9rZUNpcmNsZShjeCAtIDUgKiBpbnRlbnNpdHksIGN5ICsgMiwgciAqIDAuNzYpO1xuICAgIHRoaXMuZ2xpdGNoR2Z4LmxpbmVTdHlsZSgyLjUsIDB4NGNjOWYwLCAwLjcyICogaW50ZW5zaXR5KTtcbiAgICB0aGlzLmdsaXRjaEdmeC5zdHJva2VDaXJjbGUoY3ggKyA1ICogaW50ZW5zaXR5LCBjeSAtIDIsIHIgKiAwLjc2KTtcblxuICAgIC8vIEhvcml6b250YWwgZ2xpdGNoIHN0YXRpYyBiYXJzIGluc2lkZSB0aGUgbGVuc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTQ7IGkrKykge1xuICAgICAgY29uc3Qgc2VlZCA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDEzMCArIGkgKiAxNy4zKTtcbiAgICAgIGNvbnN0IHlPZmYgPSBzZWVkICogciAqIDAuNzI7XG4gICAgICBjb25zdCBoYWxmU3BhbiA9IE1hdGguc3FydChNYXRoLm1heCgwLCByICogciAtIHlPZmYgKiB5T2ZmKSkgKiAwLjg1O1xuICAgICAgY29uc3QgYmFyVyA9IGhhbGZTcGFuICogKDAuNDUgKyAwLjU1ICogTWF0aC5hYnMoTWF0aC5jb3ModGhpcy5zaW1UaW1lICogOTAgKyBpKSkpO1xuICAgICAgY29uc3QgYmFySCA9IDIgKyAoaSAlIDMpICogMjtcbiAgICAgIGNvbnN0IGJhclggPSBjeCAtIGJhclcgKiAwLjUgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAxMTAgKyBpICogOSkgKiAxNDtcbiAgICAgIGNvbnN0IGNvbCA9IGkgJSAzID09PSAwID8gMHhmZjZiNmIgOiBpICUgMyA9PT0gMSA/IDB4ZjJjZjgyIDogMHhkOGYzZmY7XG4gICAgICB0aGlzLmdsaXRjaEdmeC5maWxsU3R5bGUoY29sLCAwLjM1ICogaW50ZW5zaXR5KTtcbiAgICAgIHRoaXMuZ2xpdGNoR2Z4LmZpbGxSZWN0KGJhclgsIGN5ICsgeU9mZiwgYmFyVywgYmFySCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBGaWx0ZXJDYXRlZ29yeSwgSW5xdWlyeVB1enpsZSwgTWV0ZXJTbmFwc2hvdCwgT3B0aWNhbFN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDQVRFR09SWV9NRVRBOiBSZWNvcmQ8RmlsdGVyQ2F0ZWdvcnksIHsgbGFiZWw6IHN0cmluZzsgc2hvcnQ6IHN0cmluZzsgaWNvbjogc3RyaW5nIH0+ID0ge1xuICB0aW1lOiB7IGxhYmVsOiAnVGltZSBQZXJpb2QnLCBzaG9ydDogJ1RpbWUnLCBpY29uOiAnXHUyNUY3JyB9LFxuICByZWdpb246IHsgbGFiZWw6ICdSZWdpb24gLyBQb3B1bGF0aW9uJywgc2hvcnQ6ICdSZWdpb24nLCBpY29uOiAnXHUyNUNFJyB9LFxuICBjYXVzYWw6IHsgbGFiZWw6ICdDYXVzYWwgVmFyaWFibGUnLCBzaG9ydDogJ0NhdXNlJywgaWNvbjogJ1x1MjZBMScgfSxcbiAgYnJvYWRlbjogeyBsYWJlbDogJ0Jyb2FkZW4gTGVucycsIHNob3J0OiAnQnJvYWRlbicsIGljb246ICdcdTI5MjInIH0sXG59O1xuXG5leHBvcnQgY29uc3QgUFVaWkxFUzogSW5xdWlyeVB1enpsZVtdID0gW1xuICB7XG4gICAgaWQ6ICdjbGltYXRlLWNvYXN0YWwnLFxuICAgIHN1YmplY3Q6ICdFYXJ0aCBTY2llbmNlJyxcbiAgICBzdGFydGluZ1Byb21wdDogJ0NsaW1hdGUgY2hhbmdlJyxcbiAgICBkaWFnbm9zaXM6ICd0b29fYnJvYWQnLFxuICAgIHJlcXVpcmVkQ2F0ZWdvcmllczogWyd0aW1lJywgJ3JlZ2lvbicsICdjYXVzYWwnXSxcbiAgICBmaWx0ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncDEtdGltZScsXG4gICAgICAgIGNhdGVnb3J5OiAndGltZScsXG4gICAgICAgIGxhYmVsOiAnQmV0d2VlbiAyMDEwIGFuZCAyMDI1JyxcbiAgICAgICAgc2xvdFRleHQ6ICcyMDEwXHUyMDEzMjAyNScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDEtcmVnaW9uJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdyZWdpb24nLFxuICAgICAgICBsYWJlbDogJ1BhY2lmaWMgY29hc3RhbCBjaXRpZXMnLFxuICAgICAgICBzbG90VGV4dDogJ1BhY2lmaWMgY29hc3QgY2l0aWVzJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMS1jYXVzYWwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NhdXNhbCcsXG4gICAgICAgIGxhYmVsOiAnUmlzaW5nIHNlYSBsZXZlbHMgXHUyMTkyIHN0b3Jtd2F0ZXIgZHJhaW5zJyxcbiAgICAgICAgc2xvdFRleHQ6ICdTZWEgbGV2ZWwgXHUyMTkyIGRyYWlucycsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDEtYmFkLWJyb2FkJyxcbiAgICAgICAgY2F0ZWdvcnk6ICd0aW1lJyxcbiAgICAgICAgbGFiZWw6ICdBbGwgb2YgRWFydGhcdTIwMTlzIGdlb2xvZ2ljYWwgaGlzdG9yeScsXG4gICAgICAgIHNsb3RUZXh0OiAnQWxsIG9mIGhpc3RvcnknLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBnbGl0Y2hIaW50OiAnR2xpdGNoISBTcGFubmluZyBiaWxsaW9ucyBvZiB5ZWFycyBtYWtlcyBhIGJyb2FkIHRvcGljIGV2ZW4gbW9yZSBvdmVyZXhwb3NlZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMS1iYWQteWVzbm8nLFxuICAgICAgICBjYXRlZ29yeTogJ2NhdXNhbCcsXG4gICAgICAgIGxhYmVsOiAnSXMgY2xpbWF0ZSBjaGFuZ2UgcmVhbD8gKFllcy9ObyknLFxuICAgICAgICBzbG90VGV4dDogJ1llcyAvIE5vIGNoZWNrJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZ2xpdGNoSGludDogJ0dsaXRjaCEgQSB5ZXMvbm8gcHJvbXB0IHNodXRzIGRvd24gZGVlcCBldmlkZW5jZS1iYXNlZCBpbnZlc3RpZ2F0aW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AxLWJhZC1vZmYnLFxuICAgICAgICBjYXRlZ29yeTogJ3JlZ2lvbicsXG4gICAgICAgIGxhYmVsOiAnQW5jaWVudCBSb21hbiBhcXVlZHVjdHMnLFxuICAgICAgICBzbG90VGV4dDogJ0FuY2llbnQgUm9tZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGdsaXRjaEhpbnQ6ICdHbGl0Y2ghIE9mZi10YXJnZXQgc3BlY3RydW0gXHUyMDE0IGtlZXAgdGhlIHJlZ2lvbiBhbGlnbmVkIHdpdGggbW9kZXJuIGNsaW1hdGUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBidWlsZERyYWZ0OiAoaWRzKSA9PiB7XG4gICAgICBjb25zdCBwYXJ0czogc3RyaW5nW10gPSBbXTtcbiAgICAgIGlmIChpZHMuaGFzKCdwMS1jYXVzYWwnKSkgcGFydHMucHVzaCgnSG93IHJpc2luZyBzZWEgbGV2ZWxzIGFmZmVjdCBzdG9ybXdhdGVyIGRyYWlucycpO1xuICAgICAgZWxzZSBwYXJ0cy5wdXNoKCdDbGltYXRlIGNoYW5nZScpO1xuICAgICAgaWYgKGlkcy5oYXMoJ3AxLXJlZ2lvbicpKSBwYXJ0cy5wdXNoKCdpbiBQYWNpZmljIGNvYXN0YWwgY2l0aWVzJyk7XG4gICAgICBpZiAoaWRzLmhhcygncDEtdGltZScpKSBwYXJ0cy5wdXNoKCdiZXR3ZWVuIDIwMTAgYW5kIDIwMjUnKTtcbiAgICAgIHJldHVybiBwYXJ0cy5qb2luKCcgJykgKyAoaWRzLmhhcygncDEtY2F1c2FsJykgPyAnPycgOiAnXHUyMDI2Jyk7XG4gICAgfSxcbiAgICBmaW5hbFF1ZXN0aW9uOlxuICAgICAgJ0hvdyBoYXZlIHJpc2luZyBzZWEgbGV2ZWxzIGFmZmVjdGVkIHN0b3Jtd2F0ZXIgZHJhaW5hZ2Ugc3lzdGVtcyBpbiBQYWNpZmljIGNvYXN0YWwgY2l0aWVzIGJldHdlZW4gMjAxMCBhbmQgMjAyNT8nLFxuICAgIGxvY2tJbkV4cGxhbmF0aW9uOlxuICAgICAgJ0FuY2hvcmVkIHRvIGEgc3BlY2lmaWMgMTUteWVhciB3aW5kb3csIGEgZGVmaW5lZCBjb2FzdGFsIHJlZ2lvbiwgYW5kIGEgbWVhc3VyYWJsZSBjYXVzZS1hbmQtZWZmZWN0IHJlbGF0aW9uc2hpcC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtYXJzLWR1c3QnLFxuICAgIHN1YmplY3Q6ICdTcGFjZSBTY2llbmNlJyxcbiAgICBzdGFydGluZ1Byb21wdDogJ0lzIE1hcnMgcmVkPycsXG4gICAgZGlhZ25vc2lzOiAndG9vX25hcnJvdycsXG4gICAgcmVxdWlyZWRDYXRlZ29yaWVzOiBbJ2Jyb2FkZW4nLCAndGltZScsICdjYXVzYWwnXSxcbiAgICBmaWx0ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncDItYnJvYWRlbicsXG4gICAgICAgIGNhdGVnb3J5OiAnYnJvYWRlbicsXG4gICAgICAgIGxhYmVsOiAnU2hpZnQgWWVzL05vIFx1MjE5MiBcdTIwMUNIb3cgJiBXaHlcdTIwMUQgbWVjaGFuaXNtJyxcbiAgICAgICAgc2xvdFRleHQ6ICdPcGVuIFx1MjAxQ0hvdy9XaHlcdTIwMUQnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AyLXRpbWUnLFxuICAgICAgICBjYXRlZ29yeTogJ3RpbWUnLFxuICAgICAgICBsYWJlbDogJzIwMDRcdTIwMTMyMDI0IE1hcnMgcm92ZXIgbWlzc2lvbnMnLFxuICAgICAgICBzbG90VGV4dDogJzIwMDRcdTIwMTMyMDI0IHJvdmVycycsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDItY2F1c2FsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzYWwnLFxuICAgICAgICBsYWJlbDogJ0lyb24tb3hpZGUgZHVzdCBzdG9ybXMgXHUyMTkyIHN1cmZhY2UgZ2VvbG9neScsXG4gICAgICAgIHNsb3RUZXh0OiAnRHVzdCBcdTIxOTIgZ2VvbG9neScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDItYmFkLW5hcnJvdycsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2FsJyxcbiAgICAgICAgbGFiZWw6ICdFeGFjdCBjb2xvciBjb2RlIG9mIG9uZSBNYXJ0aWFuIHBlYmJsZScsXG4gICAgICAgIHNsb3RUZXh0OiAnT25lIHBlYmJsZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGdsaXRjaEhpbnQ6ICdHbGl0Y2ghIFRoaXMgcHJvbXB0IGlzIGFscmVhZHkgdG9vIG5hcnJvdyBcdTIwMTQgem9vbWluZyBpbiBmdXJ0aGVyIHN0YXJ2ZXMgeW91ciBzb3VyY2VzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AyLWJhZC1icm9hZCcsXG4gICAgICAgIGNhdGVnb3J5OiAnYnJvYWRlbicsXG4gICAgICAgIGxhYmVsOiAnRXZlcnl0aGluZyBpbiBvdXRlciBzcGFjZScsXG4gICAgICAgIHNsb3RUZXh0OiAnQWxsIG9mIHNwYWNlJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZ2xpdGNoSGludDogJ0dsaXRjaCEgSnVtcGluZyB0byBhbGwgb2Ygc3BhY2UgZmxvb2RzIHRoZSBsZW5zIFx1MjAxNCB3aWRlbiB3aXRoIGEgZm9jdXNlZCBhbmdsZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMi1iYWQtZmFjdCcsXG4gICAgICAgIGNhdGVnb3J5OiAncmVnaW9uJyxcbiAgICAgICAgbGFiZWw6ICdOYW1lIE1hcnNcdTIwMTlzIHR3byBtb29ucycsXG4gICAgICAgIHNsb3RUZXh0OiAnTGlzdCBtb29ucycsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGdsaXRjaEhpbnQ6ICdHbGl0Y2ghIEEgcXVpY2sgdHJpdmlhIGZhY3Qgc3RpbGwgbGVhdmVzIG5vIHJvb20gZm9yIHNjaWVudGlmaWMgYW5hbHlzaXMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBidWlsZERyYWZ0OiAoaWRzKSA9PiB7XG4gICAgICBpZiAoIWlkcy5oYXMoJ3AyLWJyb2FkZW4nKSAmJiAhaWRzLmhhcygncDItY2F1c2FsJykgJiYgIWlkcy5oYXMoJ3AyLXRpbWUnKSkge1xuICAgICAgICByZXR1cm4gJ0lzIE1hcnMgcmVkPyc7XG4gICAgICB9XG4gICAgICBjb25zdCBsZWFkID0gaWRzLmhhcygncDItYnJvYWRlbicpID8gJ0hvdyBkbyAnIDogJ01hcnM6ICc7XG4gICAgICBjb25zdCBjb3JlID0gaWRzLmhhcygncDItY2F1c2FsJykgPyAnaXJvbi1veGlkZSBkdXN0IHN0b3JtcyBzaGFwZSBzdXJmYWNlIGdlb2xvZ3knIDogJ3JlZCBzdXJmYWNlIGR1c3QnO1xuICAgICAgY29uc3QgdGltZSA9IGlkcy5oYXMoJ3AyLXRpbWUnKSA/ICcgKDIwMDRcdTIwMTMyMDI0IHJvdmVyIGRhdGEpJyA6ICcnO1xuICAgICAgcmV0dXJuIGAke2xlYWR9JHtjb3JlfSR7dGltZX0/YDtcbiAgICB9LFxuICAgIGZpbmFsUXVlc3Rpb246XG4gICAgICAnSG93IGRvIGlyb24tb3hpZGUgZHVzdCBzdG9ybXMgb2JzZXJ2ZWQgYnkgMjAwNFx1MjAxMzIwMjQgTWFycyByb3ZlcnMgcmVzaGFwZSB0aGUgcGxhbmV0XHUyMDE5cyBzdXJmYWNlIGdlb2xvZ3k/JyxcbiAgICBsb2NrSW5FeHBsYW5hdGlvbjpcbiAgICAgICdPcGVuZWQgZnJvbSBhIDEtd29yZCB5ZXMvbm8gZmFjdCBpbnRvIGFuIGV2aWRlbmNlLXJpY2ggbWVjaGFuaXNtIGJhY2tlZCBieSB0d28gZGVjYWRlcyBvZiByb3ZlciBvYnNlcnZhdGlvbnMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc29jaWFsLW1lZGlhLXNsZWVwJyxcbiAgICBzdWJqZWN0OiAnTWVkaWEgJiBTb2NpZXR5JyxcbiAgICBzdGFydGluZ1Byb21wdDogJ1NvY2lhbCBtZWRpYScsXG4gICAgZGlhZ25vc2lzOiAndG9vX2Jyb2FkJyxcbiAgICByZXF1aXJlZENhdGVnb3JpZXM6IFsncmVnaW9uJywgJ3RpbWUnLCAnY2F1c2FsJ10sXG4gICAgZmlsdGVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3AzLXJlZ2lvbicsXG4gICAgICAgIGNhdGVnb3J5OiAncmVnaW9uJyxcbiAgICAgICAgbGFiZWw6ICdVLlMuIG1pZGRsZSBzY2hvb2wgc3R1ZGVudHMnLFxuICAgICAgICBzbG90VGV4dDogJ01pZGRsZSBzY2hvb2xlcnMnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AzLXRpbWUnLFxuICAgICAgICBjYXRlZ29yeTogJ3RpbWUnLFxuICAgICAgICBsYWJlbDogJ092ZXIgdGhlIHBhc3QgNSB5ZWFycycsXG4gICAgICAgIHNsb3RUZXh0OiAnUGFzdCA1IHllYXJzJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMy1jYXVzYWwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NhdXNhbCcsXG4gICAgICAgIGxhYmVsOiAnTGF0ZS1uaWdodCBzY3JvbGxpbmcgXHUyMTkyIHNsZWVwIHF1YWxpdHknLFxuICAgICAgICBzbG90VGV4dDogJ1Njcm9sbGluZyBcdTIxOTIgc2xlZXAnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3AzLWJhZC1icm9hZCcsXG4gICAgICAgIGNhdGVnb3J5OiAncmVnaW9uJyxcbiAgICAgICAgbGFiZWw6ICdFdmVyeW9uZSBvbiB0aGUgaW50ZXJuZXQnLFxuICAgICAgICBzbG90VGV4dDogJ0V2ZXJ5b25lIG9ubGluZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGdsaXRjaEhpbnQ6ICdHbGl0Y2ghIFRvbyB3aWRlIFx1MjAxNCBwaWNrIGEgc3BlY2lmaWMgcG9wdWxhdGlvbiB5b3UgY2FuIHN0dWR5IHdpdGggZGF0YS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMy1iYWQtbmFycm93JyxcbiAgICAgICAgY2F0ZWdvcnk6ICd0aW1lJyxcbiAgICAgICAgbGFiZWw6ICdXaGF0IHllYXIgd2FzIHRoZSBmaXJzdCBhcHAgbGF1bmNoZWQ/JyxcbiAgICAgICAgc2xvdFRleHQ6ICdTaW5nbGUgZGF0ZScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGdsaXRjaEhpbnQ6ICdHbGl0Y2ghIEEgc2luZ2xlIGxvb2t1cCBkYXRlIHR1cm5zIGlucXVpcnkgaW50byBhIGRlYWQtZW5kIHRyaXZpYSBxdWVzdGlvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwMy1iYWQtb2ZmJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzYWwnLFxuICAgICAgICBsYWJlbDogJ0RlZXAtc2VhIGNvcmFsIHJlZWYgYmxlYWNoaW5nJyxcbiAgICAgICAgc2xvdFRleHQ6ICdDb3JhbCByZWVmcycsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGdsaXRjaEhpbnQ6ICdHbGl0Y2ghIFNpZ25hbCBtaXNtYXRjaCBcdTIwMTQgdGhhdCB2YXJpYWJsZSBiZWxvbmdzIHRvIG1hcmluZSBiaW9sb2d5LCBub3QgbWVkaWEgaGFiaXRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgYnVpbGREcmFmdDogKGlkcykgPT4ge1xuICAgICAgY29uc3QgcGFydHM6IHN0cmluZ1tdID0gW107XG4gICAgICBpZiAoaWRzLmhhcygncDMtY2F1c2FsJykpIHBhcnRzLnB1c2goJ0hvdyBsYXRlLW5pZ2h0IHNvY2lhbCBtZWRpYSBzY3JvbGxpbmcgYWZmZWN0cyBzbGVlcCBxdWFsaXR5Jyk7XG4gICAgICBlbHNlIHBhcnRzLnB1c2goJ1NvY2lhbCBtZWRpYScpO1xuICAgICAgaWYgKGlkcy5oYXMoJ3AzLXJlZ2lvbicpKSBwYXJ0cy5wdXNoKCdhbW9uZyBVLlMuIG1pZGRsZSBzY2hvb2wgc3R1ZGVudHMnKTtcbiAgICAgIGlmIChpZHMuaGFzKCdwMy10aW1lJykpIHBhcnRzLnB1c2goJ292ZXIgdGhlIHBhc3QgNSB5ZWFycycpO1xuICAgICAgcmV0dXJuIHBhcnRzLmpvaW4oJyAnKSArIChpZHMuaGFzKCdwMy1jYXVzYWwnKSA/ICc/JyA6ICdcdTIwMjYnKTtcbiAgICB9LFxuICAgIGZpbmFsUXVlc3Rpb246XG4gICAgICAnSG93IGhhcyBsYXRlLW5pZ2h0IHNvY2lhbCBtZWRpYSBzY3JvbGxpbmcgYWZmZWN0ZWQgc2xlZXAgcXVhbGl0eSBhbW9uZyBVLlMuIG1pZGRsZSBzY2hvb2wgc3R1ZGVudHMgb3ZlciB0aGUgcGFzdCA1IHllYXJzPycsXG4gICAgbG9ja0luRXhwbGFuYXRpb246XG4gICAgICAnRm9jdXNlcyBvbiBhIGNsZWFyIGFnZSBncm91cCwgYSByZWNlbnQgNS15ZWFyIHRpbWVmcmFtZSwgYW5kIGEgdGVzdGFibGUgbGluayBiZXR3ZWVuIHNjcmVlbiBoYWJpdHMgYW5kIHJlc3QuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncHJpbnRpbmctcHJlc3MnLFxuICAgIHN1YmplY3Q6ICdXb3JsZCBIaXN0b3J5JyxcbiAgICBzdGFydGluZ1Byb21wdDogJ1doZW4gd2FzIHRoZSBwcmludGluZyBwcmVzcyBpbnZlbnRlZD8nLFxuICAgIGRpYWdub3NpczogJ3Rvb19uYXJyb3cnLFxuICAgIHJlcXVpcmVkQ2F0ZWdvcmllczogWydicm9hZGVuJywgJ3JlZ2lvbicsICdjYXVzYWwnXSxcbiAgICBmaWx0ZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncDQtYnJvYWRlbicsXG4gICAgICAgIGNhdGVnb3J5OiAnYnJvYWRlbicsXG4gICAgICAgIGxhYmVsOiAnT3BlbiBkYXRlIGxvb2t1cCBcdTIxOTIgY2F1c2UgJiBpbXBhY3QnLFxuICAgICAgICBzbG90VGV4dDogJ09wZW4gdG8gaW1wYWN0JyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNC1yZWdpb24nLFxuICAgICAgICBjYXRlZ29yeTogJ3JlZ2lvbicsXG4gICAgICAgIGxhYmVsOiAnMTV0aFx1MjAxMzE2dGggY2VudHVyeSBFdXJvcGVhbiB0b3ducycsXG4gICAgICAgIHNsb3RUZXh0OiAnMTV0aFx1MjAxMzE2dGggYy4gRXVyb3BlJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNC1jYXVzYWwnLFxuICAgICAgICBjYXRlZ29yeTogJ2NhdXNhbCcsXG4gICAgICAgIGxhYmVsOiAnQ2hlYXBlciBib29rcyBcdTIxOTIgcHVibGljIGxpdGVyYWN5IHJhdGVzJyxcbiAgICAgICAgc2xvdFRleHQ6ICdCb29rcyBcdTIxOTIgbGl0ZXJhY3knLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3A0LWJhZC1uYXJyb3cnLFxuICAgICAgICBjYXRlZ29yeTogJ3RpbWUnLFxuICAgICAgICBsYWJlbDogJ0V4YWN0IGRheSB0aGUgZmlyc3Qgd29ya3Nob3Agb3BlbmVkJyxcbiAgICAgICAgc2xvdFRleHQ6ICdPbmUgZXhhY3QgZGF5JyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZ2xpdGNoSGludDogJ0dsaXRjaCEgQW5vdGhlciBzaW5nbGUtZGF0ZSBsb29rdXAgXHUyMDE0IHVzZSBhIEJyb2FkZW4gbGVucyB0byBvcGVuIHRoZSBxdWVzdGlvbiB1cC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNC1iYWQtYnJvYWQnLFxuICAgICAgICBjYXRlZ29yeTogJ2Jyb2FkZW4nLFxuICAgICAgICBsYWJlbDogJ0FsbCBodW1hbiBpbnZlbnRpb25zIGV2ZXIgbWFkZScsXG4gICAgICAgIHNsb3RUZXh0OiAnQWxsIGludmVudGlvbnMnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBnbGl0Y2hIaW50OiAnR2xpdGNoISBXYXkgdG9vIGJyb2FkIFx1MjAxNCBrZWVwIHRoZSBmb2N1cyBhbmNob3JlZCBvbiB0aGUgcHJpbnRpbmcgcHJlc3MgZXJhLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3A0LWJhZC1vZmYnLFxuICAgICAgICBjYXRlZ29yeTogJ2NhdXNhbCcsXG4gICAgICAgIGxhYmVsOiAnTW9kZXJuIGUtcmVhZGVyIGJhdHRlcnkgbGlmZScsXG4gICAgICAgIHNsb3RUZXh0OiAnRS1yZWFkZXIgYmF0dGVyeScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGdsaXRjaEhpbnQ6ICdHbGl0Y2ghIFdyb25nIGNlbnR1cnkgXHUyMDE0IGFsaWduIHlvdXIgY2F1c2FsIGFuZ2xlIHdpdGggaGlzdG9yaWNhbCBwcmludGluZy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGJ1aWxkRHJhZnQ6IChpZHMpID0+IHtcbiAgICAgIGlmICghaWRzLmhhcygncDQtYnJvYWRlbicpICYmICFpZHMuaGFzKCdwNC1jYXVzYWwnKSAmJiAhaWRzLmhhcygncDQtcmVnaW9uJykpIHtcbiAgICAgICAgcmV0dXJuICdXaGVuIHdhcyB0aGUgcHJpbnRpbmcgcHJlc3MgaW52ZW50ZWQ/JztcbiAgICAgIH1cbiAgICAgIGNvbnN0IGxlYWQgPSBpZHMuaGFzKCdwNC1icm9hZGVuJykgPyAnSG93IGRpZCAnIDogJ1ByaW50aW5nIHByZXNzOiAnO1xuICAgICAgY29uc3QgY29yZSA9IGlkcy5oYXMoJ3A0LWNhdXNhbCcpID8gJ2FmZm9yZGFibGUgcHJpbnRlZCBib29rcyBjaGFuZ2UgcHVibGljIGxpdGVyYWN5IHJhdGVzJyA6ICd0aGUgcHJpbnRpbmcgcHJlc3MnO1xuICAgICAgY29uc3QgcmVnID0gaWRzLmhhcygncDQtcmVnaW9uJykgPyAnIGluIDE1dGhcdTIwMTMxNnRoIGNlbnR1cnkgRXVyb3BlYW4gdG93bnMnIDogJyc7XG4gICAgICByZXR1cm4gYCR7bGVhZH0ke2NvcmV9JHtyZWd9P2A7XG4gICAgfSxcbiAgICBmaW5hbFF1ZXN0aW9uOlxuICAgICAgJ0hvdyBkaWQgdGhlIHNwcmVhZCBvZiBhZmZvcmRhYmxlIHByaW50ZWQgYm9va3MgY2hhbmdlIHB1YmxpYyBsaXRlcmFjeSByYXRlcyBpbiAxNXRoXHUyMDEzMTZ0aCBjZW50dXJ5IEV1cm9wZWFuIHRvd25zPycsXG4gICAgbG9ja0luRXhwbGFuYXRpb246XG4gICAgICAnVHJhbnNmb3JtcyBhIDEtc2Vjb25kIGxvb2t1cCBkYXRlIGludG8gYSByaWNoIGhpc3RvcmljYWwgaW52ZXN0aWdhdGlvbiBvZiBjYXVzZSwgcmVnaW9uLCBhbmQgc29jaWV0YWwgY2hhbmdlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FuY2llbnQtcm9tZScsXG4gICAgc3ViamVjdDogJ0FuY2llbnQgSGlzdG9yeScsXG4gICAgc3RhcnRpbmdQcm9tcHQ6ICdBbmNpZW50IFJvbWUnLFxuICAgIGRpYWdub3NpczogJ3Rvb19icm9hZCcsXG4gICAgcmVxdWlyZWRDYXRlZ29yaWVzOiBbJ3RpbWUnLCAncmVnaW9uJywgJ2NhdXNhbCddLFxuICAgIGZpbHRlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNS10aW1lJyxcbiAgICAgICAgY2F0ZWdvcnk6ICd0aW1lJyxcbiAgICAgICAgbGFiZWw6ICcxc3RcdTIwMTMybmQgY2VudHVyeSBDRSAoUGF4IFJvbWFuYSknLFxuICAgICAgICBzbG90VGV4dDogJzFzdFx1MjAxMzJuZCBjLiBDRScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDUtcmVnaW9uJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdyZWdpb24nLFxuICAgICAgICBsYWJlbDogJ1JvbWFuIHVyYmFuIG5laWdoYm9yaG9vZHMnLFxuICAgICAgICBzbG90VGV4dDogJ1JvbWFuIGNpdGllcycsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDUtY2F1c2FsJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzYWwnLFxuICAgICAgICBsYWJlbDogJ0FxdWVkdWN0IGVuZ2luZWVyaW5nIFx1MjE5MiBwdWJsaWMgaGVhbHRoJyxcbiAgICAgICAgc2xvdFRleHQ6ICdBcXVlZHVjdHMgXHUyMTkyIGhlYWx0aCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDUtYmFkLXllc25vJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjYXVzYWwnLFxuICAgICAgICBsYWJlbDogJ1dhcyBSb21lIGEgcG93ZXJmdWwgZW1waXJlPyAoWWVzL05vKScsXG4gICAgICAgIHNsb3RUZXh0OiAnWWVzIC8gTm8gY2hlY2snLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBnbGl0Y2hIaW50OiAnR2xpdGNoISBZZXMvbm8gcXVlc3Rpb25zIHN0YWxsIGhpc3RvcmljYWwgYW5hbHlzaXMgXHUyMDE0IGxvb2sgZm9yIGhvdyBvciB3aHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDUtYmFkLWJyb2FkJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdyZWdpb24nLFxuICAgICAgICBsYWJlbDogJ0V2ZXJ5IGFuY2llbnQgZW1waXJlIHdvcmxkd2lkZScsXG4gICAgICAgIHNsb3RUZXh0OiAnQWxsIGVtcGlyZXMnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBnbGl0Y2hIaW50OiAnR2xpdGNoISBFeHBhbmRpbmcgdG8gZXZlcnkgZW1waXJlIGZsb29kcyB0aGUgbGVucyB3aXRoIG1pbGxpb25zIG9mIHNvdXJjZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncDUtYmFkLW9mZicsXG4gICAgICAgIGNhdGVnb3J5OiAndGltZScsXG4gICAgICAgIGxhYmVsOiAnMjFzdC1jZW50dXJ5IGhpZ2gtc3BlZWQgcmFpbCcsXG4gICAgICAgIHNsb3RUZXh0OiAnTW9kZXJuIHJhaWwnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBnbGl0Y2hIaW50OiAnR2xpdGNoISBPdXQgb2YgZXJhIFx1MjAxNCBwaWNrIGEgdGltZWZyYW1lIGluc2lkZSBBbmNpZW50IFJvbWUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBidWlsZERyYWZ0OiAoaWRzKSA9PiB7XG4gICAgICBjb25zdCBwYXJ0czogc3RyaW5nW10gPSBbXTtcbiAgICAgIGlmIChpZHMuaGFzKCdwNS1jYXVzYWwnKSkgcGFydHMucHVzaCgnSG93IGFxdWVkdWN0IGVuZ2luZWVyaW5nIGltcHJvdmVkIHB1YmxpYyBoZWFsdGgnKTtcbiAgICAgIGVsc2UgcGFydHMucHVzaCgnQW5jaWVudCBSb21lJyk7XG4gICAgICBpZiAoaWRzLmhhcygncDUtcmVnaW9uJykpIHBhcnRzLnB1c2goJ2luIFJvbWFuIHVyYmFuIG5laWdoYm9yaG9vZHMnKTtcbiAgICAgIGlmIChpZHMuaGFzKCdwNS10aW1lJykpIHBhcnRzLnB1c2goJ2R1cmluZyB0aGUgMXN0XHUyMDEzMm5kIGNlbnR1cnkgQ0UnKTtcbiAgICAgIHJldHVybiBwYXJ0cy5qb2luKCcgJykgKyAoaWRzLmhhcygncDUtY2F1c2FsJykgPyAnPycgOiAnXHUyMDI2Jyk7XG4gICAgfSxcbiAgICBmaW5hbFF1ZXN0aW9uOlxuICAgICAgJ0hvdyBkaWQgYXF1ZWR1Y3QgZW5naW5lZXJpbmcgZHVyaW5nIHRoZSBQYXggUm9tYW5hICgxc3RcdTIwMTMybmQgY2VudHVyeSBDRSkgaW1wcm92ZSBwdWJsaWMgaGVhbHRoIGluIFJvbWFuIHVyYmFuIG5laWdoYm9yaG9vZHM/JyxcbiAgICBsb2NrSW5FeHBsYW5hdGlvbjpcbiAgICAgICdOYXJyb3dzIGEgdGhvdXNhbmQteWVhciBlbXBpcmUgZG93biB0byBvbmUgZXJhLCBjaXR5IGxpZmUsIGFuZCBhIGNvbmNyZXRlIGVuZ2luZWVyaW5nLXRvLWhlYWx0aCBpbXBhY3QuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2Nob29sLXJlY3ljbGluZycsXG4gICAgc3ViamVjdDogJ0Vudmlyb25tZW50YWwgU3R1ZGllcycsXG4gICAgc3RhcnRpbmdQcm9tcHQ6ICdSZWN5Y2xpbmcnLFxuICAgIGRpYWdub3NpczogJ3Rvb19icm9hZCcsXG4gICAgcmVxdWlyZWRDYXRlZ29yaWVzOiBbJ3JlZ2lvbicsICd0aW1lJywgJ2NhdXNhbCddLFxuICAgIGZpbHRlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNi1yZWdpb24nLFxuICAgICAgICBjYXRlZ29yeTogJ3JlZ2lvbicsXG4gICAgICAgIGxhYmVsOiAnU3VidXJiYW4gc2Nob29sIGNhZmV0ZXJpYXMnLFxuICAgICAgICBzbG90VGV4dDogJ1NjaG9vbCBjYWZldGVyaWFzJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNi10aW1lJyxcbiAgICAgICAgY2F0ZWdvcnk6ICd0aW1lJyxcbiAgICAgICAgbGFiZWw6ICdPdmVyIG9uZSBmdWxsIHNjaG9vbCB5ZWFyJyxcbiAgICAgICAgc2xvdFRleHQ6ICdPbmUgc2Nob29sIHllYXInLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3A2LWNhdXNhbCcsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2FsJyxcbiAgICAgICAgbGFiZWw6ICdDb2xvci1jb2RlZCBzb3J0aW5nIGJpbnMgXHUyMTkyIHBsYXN0aWMgd2FzdGUnLFxuICAgICAgICBzbG90VGV4dDogJ0JpbnMgXHUyMTkyIGxlc3Mgd2FzdGUnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3A2LWJhZC15ZXNubycsXG4gICAgICAgIGNhdGVnb3J5OiAnY2F1c2FsJyxcbiAgICAgICAgbGFiZWw6ICdEbyBzdHVkZW50cyByZWN5Y2xlPyAoWWVzL05vKScsXG4gICAgICAgIHNsb3RUZXh0OiAnWWVzIC8gTm8gY2hlY2snLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBnbGl0Y2hIaW50OiAnR2xpdGNoISBBIHNpbXBsZSB5ZXMvbm8gd29uXHUyMDE5dCBwcm9kdWNlIGFuIGV2aWRlbmNlLXJpY2ggY29tcGFyaXNvbi4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNi1iYWQtYnJvYWQnLFxuICAgICAgICBjYXRlZ29yeTogJ3JlZ2lvbicsXG4gICAgICAgIGxhYmVsOiAnQWxsIGdsb2JhbCB3YXN0ZSBldmVyeXdoZXJlJyxcbiAgICAgICAgc2xvdFRleHQ6ICdBbGwgZ2xvYmFsIHdhc3RlJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZ2xpdGNoSGludDogJ0dsaXRjaCEgU3RpbGwgd2F5IHRvbyBodWdlIFx1MjAxNCBjaG9vc2UgYSBtYW5hZ2VhYmxlIHNldHRpbmcgdG8gbWVhc3VyZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdwNi1iYWQtb2ZmJyxcbiAgICAgICAgY2F0ZWdvcnk6ICd0aW1lJyxcbiAgICAgICAgbGFiZWw6ICdWb2xjYW5pYyBlcnVwdGlvbnMgb24gSnVwaXRlclx1MjAxOXMgbW9vbicsXG4gICAgICAgIHNsb3RUZXh0OiAnU3BhY2Ugdm9sY2Fub2VzJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZ2xpdGNoSGludDogJ0dsaXRjaCEgT2ZmLXRvcGljIGxlbnMgXHUyMDE0IHN0YXkgZ3JvdW5kZWQgaW4gc2Nob29sIHJlY3ljbGluZy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGJ1aWxkRHJhZnQ6IChpZHMpID0+IHtcbiAgICAgIGNvbnN0IHBhcnRzOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgaWYgKGlkcy5oYXMoJ3A2LWNhdXNhbCcpKSBwYXJ0cy5wdXNoKCdIb3cgY29sb3ItY29kZWQgc29ydGluZyBiaW5zIGFmZmVjdCBwbGFzdGljIHdhc3RlJyk7XG4gICAgICBlbHNlIHBhcnRzLnB1c2goJ1JlY3ljbGluZycpO1xuICAgICAgaWYgKGlkcy5oYXMoJ3A2LXJlZ2lvbicpKSBwYXJ0cy5wdXNoKCdpbiBzdWJ1cmJhbiBzY2hvb2wgY2FmZXRlcmlhcycpO1xuICAgICAgaWYgKGlkcy5oYXMoJ3A2LXRpbWUnKSkgcGFydHMucHVzaCgnb3ZlciBvbmUgZnVsbCBzY2hvb2wgeWVhcicpO1xuICAgICAgcmV0dXJuIHBhcnRzLmpvaW4oJyAnKSArIChpZHMuaGFzKCdwNi1jYXVzYWwnKSA/ICc/JyA6ICdcdTIwMjYnKTtcbiAgICB9LFxuICAgIGZpbmFsUXVlc3Rpb246XG4gICAgICAnSG93IGRvIGNvbG9yLWNvZGVkIHNvcnRpbmcgYmlucyBhZmZlY3QgcGxhc3RpYyB3YXN0ZSByZWR1Y3Rpb24gaW4gc3VidXJiYW4gc2Nob29sIGNhZmV0ZXJpYXMgb3ZlciBvbmUgZnVsbCBzY2hvb2wgeWVhcj8nLFxuICAgIGxvY2tJbkV4cGxhbmF0aW9uOlxuICAgICAgJ1R1cm5zIGEgbWFzc2l2ZSBnbG9iYWwgY29uY2VwdCBpbnRvIGEgbWVhc3VyYWJsZSwgbG9jYWwgaW52ZXN0aWdhdGlvbiB3aXRoIGNsZWFyIHRpbWVmcmFtZSBhbmQgZXZpZGVuY2UuJyxcbiAgfSxcbl07XG5cbi8qKlxuICogQ29tcHV0ZXMgbGl2ZSBGb2N1cywgU291cmNlIERlcHRoLCBhbmQgT3Blbi1FbmRlZG5lc3MgbWV0ZXJzXG4gKiBiYXNlZCBvbiB0aGUgcHV6emxlJ3Mgc3RhcnRpbmcgZGlhZ25vc2lzIGFuZCBhY3RpdmUgdmFsaWQgZmlsdGVycy5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVNZXRlcnMocHV6emxlOiBJbnF1aXJ5UHV6emxlLCBhY3RpdmVJZHM6IFNldDxzdHJpbmc+KTogTWV0ZXJTbmFwc2hvdCB7XG4gIGNvbnN0IGFjdGl2ZUZpbHRlcnMgPSBwdXp6bGUuZmlsdGVycy5maWx0ZXIoKGYpID0+IGYuaXNDb3JyZWN0ICYmIGFjdGl2ZUlkcy5oYXMoZi5pZCkpO1xuICBjb25zdCBjb3VudCA9IGFjdGl2ZUZpbHRlcnMubGVuZ3RoO1xuICBjb25zdCBoYXNDYXVzYWwgPSBhY3RpdmVGaWx0ZXJzLnNvbWUoKGYpID0+IGYuY2F0ZWdvcnkgPT09ICdjYXVzYWwnKTtcbiAgY29uc3QgaGFzQnJvYWRlbiA9IGFjdGl2ZUZpbHRlcnMuc29tZSgoZikgPT4gZi5jYXRlZ29yeSA9PT0gJ2Jyb2FkZW4nKTtcblxuICBsZXQgZm9jdXMgPSAxODtcbiAgbGV0IHNvdXJjZURlcHRoID0gcHV6emxlLmRpYWdub3NpcyA9PT0gJ3Rvb19icm9hZCcgPyA5NiA6IDEwO1xuICBsZXQgb3BlbkVuZGVkID0gcHV6emxlLmRpYWdub3NpcyA9PT0gJ3Rvb19icm9hZCcgPyA0MCA6IDEyO1xuXG4gIGlmIChjb3VudCA9PT0gMSkge1xuICAgIGZvY3VzID0gNDg7XG4gICAgc291cmNlRGVwdGggPSBwdXp6bGUuZGlhZ25vc2lzID09PSAndG9vX2Jyb2FkJyA/IDg4IDogMzg7XG4gICAgb3BlbkVuZGVkID0gcHV6emxlLmRpYWdub3NpcyA9PT0gJ3Rvb19icm9hZCcgPyAoaGFzQ2F1c2FsID8gNzYgOiA1NCkgOiAoaGFzQnJvYWRlbiA/IDY4IDogMzQpO1xuICB9IGVsc2UgaWYgKGNvdW50ID09PSAyKSB7XG4gICAgZm9jdXMgPSA3NjtcbiAgICBzb3VyY2VEZXB0aCA9IHB1enpsZS5kaWFnbm9zaXMgPT09ICd0b29fYnJvYWQnID8gODIgOiA2MjtcbiAgICBvcGVuRW5kZWQgPSBwdXp6bGUuZGlhZ25vc2lzID09PSAndG9vX2Jyb2FkJyA/IChoYXNDYXVzYWwgPyA4OCA6IDY2KSA6IChoYXNCcm9hZGVuID8gODQgOiA1OCk7XG4gIH0gZWxzZSBpZiAoY291bnQgPj0gMykge1xuICAgIGZvY3VzID0gOTg7XG4gICAgc291cmNlRGVwdGggPSA3NjsgLy8gUmlnaHQgaW5zaWRlIHRoZSA2Mi4uODYgc3dlZXQgc3BvdCFcbiAgICBvcGVuRW5kZWQgPSA5NjtcbiAgfVxuXG4gIGxldCBvcHRpY2FsU3RhdGU6IE9wdGljYWxTdGF0ZTtcbiAgaWYgKGNvdW50ID49IDMpIHtcbiAgICBvcHRpY2FsU3RhdGUgPSAnbG9ja2VkJztcbiAgfSBlbHNlIGlmIChjb3VudCA9PT0gMCkge1xuICAgIG9wdGljYWxTdGF0ZSA9IHB1enpsZS5kaWFnbm9zaXM7XG4gIH0gZWxzZSB7XG4gICAgb3B0aWNhbFN0YXRlID0gJ2NhbGlicmF0aW5nJztcbiAgfVxuXG4gIGNvbnN0IGZvY3VzTGFiZWwgPVxuICAgIGNvdW50ID49IDNcbiAgICAgID8gYCR7Zm9jdXN9JSBcdTAwQjcgU2hhcnAgTG9jay1JbmBcbiAgICAgIDogY291bnQgPT09IDBcbiAgICAgID8gYCR7Zm9jdXN9JSBcdTAwQjcgJHtwdXp6bGUuZGlhZ25vc2lzID09PSAndG9vX2Jyb2FkJyA/ICdPdmVyZXhwb3NlZCcgOiAnUGluY2hlZCd9YFxuICAgICAgOiBgJHtmb2N1c30lIFx1MDBCNyBTaGFycGVuaW5nICgke2NvdW50fS8zKWA7XG5cbiAgY29uc3QgZGVwdGhMYWJlbCA9XG4gICAgc291cmNlRGVwdGggPiA4NlxuICAgICAgPyBgJHtzb3VyY2VEZXB0aH0lIFx1MDBCNyBGbG9vZGVkICgxME0rIGhpdHMpYFxuICAgICAgOiBzb3VyY2VEZXB0aCA8IDM1XG4gICAgICA/IGAke3NvdXJjZURlcHRofSUgXHUwMEI3IFN0YXJ2ZWQgKDEgZmFjdClgXG4gICAgICA6IGNvdW50ID49IDNcbiAgICAgID8gYCR7c291cmNlRGVwdGh9JSBcdTAwQjcgUmljaCBFdmlkZW5jZSBTd2VldCBTcG90YFxuICAgICAgOiBgJHtzb3VyY2VEZXB0aH0lIFx1MDBCNyBDb252ZXJnaW5nYDtcblxuICBjb25zdCBvcGVuTGFiZWwgPVxuICAgIG9wZW5FbmRlZCA+PSA5MFxuICAgICAgPyBgJHtvcGVuRW5kZWR9JSBcdTAwQjcgRXZpZGVuY2UtUmljaCBJbnF1aXJ5YFxuICAgICAgOiBvcGVuRW5kZWQgPCAzMFxuICAgICAgPyBgJHtvcGVuRW5kZWR9JSBcdTAwQjcgRGVhZC1FbmQgRmFjdCAvIFllcy1Ob2BcbiAgICAgIDogYCR7b3BlbkVuZGVkfSUgXHUwMEI3IEJ1aWxkaW5nIElucXVpcnkgQW5nbGVgO1xuXG4gIHJldHVybiB7XG4gICAgZm9jdXMsXG4gICAgc291cmNlRGVwdGgsXG4gICAgb3BlbkVuZGVkLFxuICAgIGZvY3VzTGFiZWwsXG4gICAgZGVwdGhMYWJlbCxcbiAgICBvcGVuTGFiZWwsXG4gICAgb3B0aWNhbFN0YXRlLFxuICB9O1xufVxuIiwgImltcG9ydCB7IENBVEVHT1JZX01FVEEsIFBVWlpMRVMsIGNvbXB1dGVNZXRlcnMgfSBmcm9tICcuLi9wdXp6bGVzJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QsIElucXVpcnlQdXp6bGUsIFNjb3BlRmlsdGVyIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBPYnNlcnZhdG9yeUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBPYnNlcnZhdG9yeVNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL09ic2VydmF0b3J5U2NlbmUnO1xuXG5leHBvcnQgY2xhc3MgSHVkQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcHV6emxlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBnbGl0Y2hlcyA9IDA7XG4gIHByaXZhdGUgdG90YWxBdHRlbXB0cyA9IDA7XG4gIHByaXZhdGUgY29ycmVjdEF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVGaWx0ZXJJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBpc0xvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNvbHZlZFF1ZXN0aW9uczogeyBzdWJqZWN0OiBzdHJpbmc7IHF1ZXN0aW9uOiBzdHJpbmcgfVtdID0gW107XG4gIHByaXZhdGUgaGludFRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdnZWRGaWx0ZXJJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRvcEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3AtYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGxheUdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGxheS1ncmlkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUHJvZ3Jlc3MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXByb2dyZXNzJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3ViamVjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3ViamVjdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbGVuc0Ryb3Bab25lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlbnMtdGFyZ2V0LXpvbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0dXNDaGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXR1cy1jaGlwJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcXVlc3Rpb25QbGF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdxdWVzdGlvbi1wbGF0ZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHF1ZXN0aW9uTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVlc3Rpb24tbGFiZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBxdWVzdGlvblRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncXVlc3Rpb24tdGV4dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhpbnRUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LXRvYXN0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbGVuc1Nsb3RzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlbnMtc2xvdHMnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvdXRGb2N1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LWZvY3VzJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG91dERlcHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRvdXQtZGVwdGgnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb3V0T3BlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LW9wZW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYXJGb2N1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItZm9jdXMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYXJEZXB0aCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYXItZGVwdGgnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYXJPcGVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhci1vcGVuJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0cmF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndHJheS10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRyYXlIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyYXktaGludCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZpbHRlclRyYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmlsdGVyLXRyYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsb2NrSW5QYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NraW4tcGFuZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBsb2NrSW5XaHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbG9ja2luLXdoeScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmV4dC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHN1bW1hcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktb3ZlcmxheScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlSYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktcmFuaycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdEFjY3VyYWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtYWNjdXJhY3knKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0U29sdmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc29sdmVkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeUxvZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWxvZycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlcGxheUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBsYXktYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcHJpdmF0ZSBzY2VuZTogT2JzZXJ2YXRvcnlTY2VuZSxcbiAgICBwcml2YXRlIGF1ZGlvOiBPYnNlcnZhdG9yeUF1ZGlvLFxuICApIHtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0IGN1cnJlbnRQdXp6bGUoKTogSW5xdWlyeVB1enpsZSB7XG4gICAgcmV0dXJuIFBVWlpMRVNbTWF0aC5taW4odGhpcy5wdXp6bGVJbmRleCwgUFVaWkxFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm5leHRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICB0aGlzLm5leHRQdXp6bGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVwbGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5yZXN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIC8vIERyYWctYW5kLWRyb3Agb250byBPcHRpY2FsIExlbnMgRHJvcCBab25lXG4gICAgdGhpcy5sZW5zRHJvcFpvbmUuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ292ZXInLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5sZW5zRHJvcFpvbmUuY2xhc3NMaXN0LmFkZCgnZHJhZy1vdmVyJyk7XG4gICAgfSk7XG4gICAgdGhpcy5sZW5zRHJvcFpvbmUuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ2xlYXZlJywgKCkgPT4ge1xuICAgICAgdGhpcy5sZW5zRHJvcFpvbmUuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgfSk7XG4gICAgdGhpcy5sZW5zRHJvcFpvbmUuYWRkRXZlbnRMaXN0ZW5lcignZHJvcCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmxlbnNEcm9wWm9uZS5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKTtcbiAgICAgIGNvbnN0IGlkID0gZS5kYXRhVHJhbnNmZXI/LmdldERhdGEoJ3RleHQvcGxhaW4nKSB8fCB0aGlzLmRyYWdnZWRGaWx0ZXJJZDtcbiAgICAgIGlmIChpZCkgdGhpcy5hcHBseUZpbHRlcihpZCk7XG4gICAgICB0aGlzLmRyYWdnZWRGaWx0ZXJJZCA9IG51bGw7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmICh0aGlzLmlzTG9ja2VkICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5uZXh0UHV6emxlKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IG51bSA9IE51bWJlcihlLmtleSk7XG4gICAgICAgIGlmIChudW0gPj0gMSAmJiBudW0gPD0gNiAmJiAhdGhpcy5pc0xvY2tlZCkge1xuICAgICAgICAgIGNvbnN0IGNoaXBzID0gdGhpcy5maWx0ZXJUcmF5LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuZmlsdGVyLWNoaXAnKTtcbiAgICAgICAgICBjb25zdCBjaGlwID0gY2hpcHNbbnVtIC0gMV07XG4gICAgICAgICAgaWYgKGNoaXAgJiYgIWNoaXAuY2xhc3NMaXN0LmNvbnRhaW5zKCd1c2VkJykpIHtcbiAgICAgICAgICAgIGNvbnN0IGlkID0gY2hpcC5kYXRhc2V0LmZpbHRlcklkO1xuICAgICAgICAgICAgaWYgKGlkKSB0aGlzLmFwcGx5RmlsdGVyKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlVaUNsaWNrKCk7XG4gICAgICAgIHRoaXMucmVzdGFydEdhbWUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEtlZXAgUGhhc2VyIHRlbGVzY29wZSByaW5nIGFsaWduZWQgb24gd2luZG93IHJlc2l6ZVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuICAgICAgICB0aGlzLnNjZW5lLmxheW91dFNjZW5lKHRoaXMuc2NlbmUuc2NhbGUud2lkdGgsIHRoaXMuc2NlbmUuc2NhbGUuaGVpZ2h0KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3IE11dGVkJyA6ICdcdUQ4M0RcdUREMEEgU291bmQnO1xuICB9XG5cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMucHV6emxlSW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuZ2xpdGNoZXMgPSAwO1xuICAgIHRoaXMudG90YWxBdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5jb3JyZWN0QXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuc29sdmVkUXVlc3Rpb25zID0gW107XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLnRvcEJhci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5wbGF5R3JpZC5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG5cbiAgICB0aGlzLmxvYWRQdXp6bGUoMCk7XG5cbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zZXRQbGF5aW5nTGF5b3V0KHRydWUpO1xuICAgIH0pO1xuICB9XG5cbiAgcmVzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRQdXp6bGUoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucHV6emxlSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLmFjdGl2ZUZpbHRlcklkcy5jbGVhcigpO1xuICAgIHRoaXMuaXNMb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLnF1ZXN0aW9uUGxhdGUuY2xhc3NMaXN0LnJlbW92ZSgnZ2xpdGNoJyk7XG4gICAgdGhpcy5oaWRlVG9hc3QoKTtcblxuICAgIGNvbnN0IHB1enpsZSA9IHRoaXMuY3VycmVudFB1enpsZTtcbiAgICB0aGlzLmh1ZFByb2dyZXNzLnRleHRDb250ZW50ID0gYCR7aW5kZXggKyAxfSAvICR7UFVaWkxFUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZFN1YmplY3QudGV4dENvbnRlbnQgPSBwdXp6bGUuc3ViamVjdDtcbiAgICB0aGlzLnVwZGF0ZVNjb3JlSHVkKCk7XG5cbiAgICB0aGlzLmxvY2tJblBhbmVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmZpbHRlclRyYXkuc3R5bGUuZGlzcGxheSA9ICdncmlkJztcbiAgICB0aGlzLnRyYXlUaXRsZS50ZXh0Q29udGVudCA9ICdTY29wZSBGaWx0ZXJzJztcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy50cmF5SGludC50ZXh0Q29udGVudCA9IGlzQ29hcnNlID8gJ1RhcCBhIGxlbnMgZmlsdGVyIHRvIHNsb3QnIDogJ0NsaWNrIG9yIGRyYWcgaW50byBsZW5zJztcblxuICAgIHRoaXMucmVuZGVyRmlsdGVyVHJheShwdXp6bGUpO1xuICAgIHRoaXMucmVuZGVyTGVuc1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZpbHRlclRyYXkocHV6emxlOiBJbnF1aXJ5UHV6emxlKTogdm9pZCB7XG4gICAgdGhpcy5maWx0ZXJUcmF5LmlubmVySFRNTCA9ICcnO1xuXG4gICAgLy8gRGV0ZXJtaW5pc3RpYyB2YXJpZWQgb3JkZXJpbmcgcGVyIHB1enpsZSBzbyBjb3JyZWN0IGZpbHRlcnMgYXJlbid0IGNsdXN0ZXJlZFxuICAgIGNvbnN0IG9yZGVyZWQgPSBbLi4ucHV6emxlLmZpbHRlcnNdO1xuICAgIGNvbnN0IHN3YXBPcmRlciA9IFswLCAzLCAxLCA0LCAyLCA1XTtcbiAgICBjb25zdCBhcnJhbmdlZCA9IHN3YXBPcmRlclxuICAgICAgLm1hcCgoaSkgPT4gb3JkZXJlZFsoaSArIHRoaXMucHV6emxlSW5kZXgpICUgb3JkZXJlZC5sZW5ndGhdKVxuICAgICAgLmZpbHRlcigodiwgaWR4LCBhcnIpID0+IGFyci5pbmRleE9mKHYpID09PSBpZHgpO1xuICAgIGZvciAoY29uc3QgZiBvZiBvcmRlcmVkKSB7XG4gICAgICBpZiAoIWFycmFuZ2VkLmluY2x1ZGVzKGYpKSBhcnJhbmdlZC5wdXNoKGYpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgZmlsdGVyIG9mIGFycmFuZ2VkKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2ZpbHRlci1jaGlwJztcbiAgICAgIGJ0bi5kcmFnZ2FibGUgPSB0cnVlO1xuICAgICAgYnRuLmRhdGFzZXQuZmlsdGVySWQgPSBmaWx0ZXIuaWQ7XG5cbiAgICAgIGNvbnN0IG1ldGEgPSBDQVRFR09SWV9NRVRBW2ZpbHRlci5jYXRlZ29yeV07XG4gICAgICBidG4uaW5uZXJIVE1MID0gYFxuICAgICAgICA8c3BhbiBjbGFzcz1cImNoaXAtdGFnICR7ZmlsdGVyLmNhdGVnb3J5fVwiPiR7bWV0YS5pY29ufSAke21ldGEubGFiZWx9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImNoaXAtbGFiZWxcIj4ke2ZpbHRlci5sYWJlbH08L3NwYW4+XG4gICAgICBgO1xuXG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXBwbHlGaWx0ZXIoZmlsdGVyLmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGUpID0+IHtcbiAgICAgICAgdGhpcy5kcmFnZ2VkRmlsdGVySWQgPSBmaWx0ZXIuaWQ7XG4gICAgICAgIGUuZGF0YVRyYW5zZmVyPy5zZXREYXRhKCd0ZXh0L3BsYWluJywgZmlsdGVyLmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignZHJhZ2VuZCcsICgpID0+IHtcbiAgICAgICAgdGhpcy5kcmFnZ2VkRmlsdGVySWQgPSBudWxsO1xuICAgICAgICB0aGlzLmxlbnNEcm9wWm9uZS5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmZpbHRlclRyYXkuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBhcHBseUZpbHRlcihmaWx0ZXJJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc0xvY2tlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHB1enpsZSA9IHRoaXMuY3VycmVudFB1enpsZTtcbiAgICBjb25zdCBmaWx0ZXIgPSBwdXp6bGUuZmlsdGVycy5maW5kKChmKSA9PiBmLmlkID09PSBmaWx0ZXJJZCk7XG4gICAgaWYgKCFmaWx0ZXIpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5hY3RpdmVGaWx0ZXJJZHMuaGFzKGZpbHRlci5pZCkpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMudG90YWxBdHRlbXB0cyArPSAxO1xuXG4gICAgaWYgKCFmaWx0ZXIuaXNDb3JyZWN0KSB7XG4gICAgICAvLyBUcmlnZ2VyIEdsaXRjaCBGdXp6IHN0YXRpYyBzdHV0dGVyICsgYm91bmNlIGJhY2shXG4gICAgICB0aGlzLmdsaXRjaGVzICs9IDE7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHbGl0Y2hGdXp6KCk7XG4gICAgICB0aGlzLnNjZW5lLnRyaWdnZXJHbGl0Y2hGdXp6KCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcblxuICAgICAgdGhpcy5xdWVzdGlvblBsYXRlLmNsYXNzTGlzdC5yZW1vdmUoJ2dsaXRjaCcpO1xuICAgICAgdm9pZCB0aGlzLnF1ZXN0aW9uUGxhdGUub2Zmc2V0V2lkdGg7XG4gICAgICB0aGlzLnF1ZXN0aW9uUGxhdGUuY2xhc3NMaXN0LmFkZCgnZ2xpdGNoJyk7XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRoaXMucXVlc3Rpb25QbGF0ZS5jbGFzc0xpc3QucmVtb3ZlKCdnbGl0Y2gnKTtcbiAgICAgIH0sIDQ1MCk7XG5cbiAgICAgIGNvbnN0IGNoaXAgPSB0aGlzLmZpbHRlclRyYXkucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYFtkYXRhLWZpbHRlci1pZD1cIiR7ZmlsdGVyLmlkfVwiXWApO1xuICAgICAgaWYgKGNoaXApIHtcbiAgICAgICAgY2hpcC5jbGFzc0xpc3QucmVtb3ZlKCdyZWplY3RlZCcpO1xuICAgICAgICB2b2lkIGNoaXAub2Zmc2V0V2lkdGg7XG4gICAgICAgIGNoaXAuY2xhc3NMaXN0LmFkZCgncmVqZWN0ZWQnKTtcbiAgICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIGNoaXAuY2xhc3NMaXN0LnJlbW92ZSgncmVqZWN0ZWQnKTtcbiAgICAgICAgfSwgNDUwKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIGZpbHRlci5nbGl0Y2hIaW50IHx8ICdHbGl0Y2ghIFRoYXQgZmlsdGVyIHB1bGxzIHRoZSBpbnF1aXJ5IG91dCBvZiBmb2N1cyBcdTIwMTQgdHJ5IGEgc2hhcnBlciBzY29wZS4nLFxuICAgICAgICBmYWxzZSxcbiAgICAgICk7XG4gICAgICB0aGlzLnVwZGF0ZVNjb3JlSHVkKCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gVmFsaWQgZmlsdGVyIHNsb3R0ZWQhXG4gICAgdGhpcy5jb3JyZWN0QXR0ZW1wdHMgKz0gMTtcbiAgICB0aGlzLmFjdGl2ZUZpbHRlcklkcy5hZGQoZmlsdGVyLmlkKTtcbiAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlMZW5zQ2xpY2soKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDEyKTtcblxuICAgIGNvbnN0IGNoaXAgPSB0aGlzLmZpbHRlclRyYXkucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYFtkYXRhLWZpbHRlci1pZD1cIiR7ZmlsdGVyLmlkfVwiXWApO1xuICAgIGNoaXA/LmNsYXNzTGlzdC5hZGQoJ3VzZWQnKTtcblxuICAgIGNvbnN0IG1ldGVycyA9IGNvbXB1dGVNZXRlcnMocHV6emxlLCB0aGlzLmFjdGl2ZUZpbHRlcklkcyk7XG4gICAgaWYgKG1ldGVycy5vcHRpY2FsU3RhdGUgPT09ICdsb2NrZWQnKSB7XG4gICAgICB0aGlzLmhhbmRsZUxvY2tJbihwdXp6bGUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dUb2FzdChcbiAgICAgICAgYExlbnMgY2FsaWJyYXRlZDogJHtDQVRFR09SWV9NRVRBW2ZpbHRlci5jYXRlZ29yeV0ubGFiZWx9IGxvY2tlZC4gQWRkICR7MyAtIHRoaXMuYWN0aXZlRmlsdGVySWRzLnNpemV9IG1vcmUgZmlsdGVyJHszIC0gdGhpcy5hY3RpdmVGaWx0ZXJJZHMuc2l6ZSA9PT0gMSA/ICcnIDogJ3MnfS5gLFxuICAgICAgICB0cnVlLFxuICAgICAgKTtcbiAgICAgIHRoaXMucmVuZGVyTGVuc1N0YXRlKCk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVTY29yZUh1ZCgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVTbG90dGVkRmlsdGVyKGZpbHRlcklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc0xvY2tlZCB8fCAhdGhpcy5hY3RpdmVGaWx0ZXJJZHMuaGFzKGZpbHRlcklkKSkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlRmlsdGVySWRzLmRlbGV0ZShmaWx0ZXJJZCk7XG4gICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2NvcmUgLSAxMDApO1xuICAgIHRoaXMuYXVkaW8ucGxheURpYWxUaWNrKCk7XG5cbiAgICBjb25zdCBjaGlwID0gdGhpcy5maWx0ZXJUcmF5LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1maWx0ZXItaWQ9XCIke2ZpbHRlcklkfVwiXWApO1xuICAgIGNoaXA/LmNsYXNzTGlzdC5yZW1vdmUoJ3VzZWQnKTtcblxuICAgIHRoaXMucmVuZGVyTGVuc1N0YXRlKCk7XG4gICAgdGhpcy51cGRhdGVTY29yZUh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVMb2NrSW4ocHV6emxlOiBJbnF1aXJ5UHV6emxlKTogdm9pZCB7XG4gICAgdGhpcy5pc0xvY2tlZCA9IHRydWU7XG4gICAgdGhpcy5xdWVzdGlvblBsYXRlLmNsYXNzTGlzdC5yZW1vdmUoJ2dsaXRjaCcpO1xuICAgIGNvbnN0IGJvbnVzID0gdGhpcy5nbGl0Y2hlcyA9PT0gMCA/IDE1MCA6IDEwMDtcbiAgICB0aGlzLnNjb3JlICs9IGJvbnVzO1xuICAgIHRoaXMuc29sdmVkUXVlc3Rpb25zLnB1c2goe1xuICAgICAgc3ViamVjdDogcHV6emxlLnN1YmplY3QsXG4gICAgICBxdWVzdGlvbjogcHV6emxlLmZpbmFsUXVlc3Rpb24sXG4gICAgfSk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlMb2NrSW4oKTtcbiAgICB0aGlzLnNjZW5lLnRyaWdnZXJMb2NrSW5CdXJzdCgpO1xuICAgIHRoaXMuaGlkZVRvYXN0KCk7XG5cbiAgICB0aGlzLnJlbmRlckxlbnNTdGF0ZSgpO1xuXG4gICAgdGhpcy5maWx0ZXJUcmF5LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy50cmF5VGl0bGUudGV4dENvbnRlbnQgPSAnUmVzb25hbmNlIExvY2tlZCc7XG4gICAgdGhpcy50cmF5SGludC50ZXh0Q29udGVudCA9IGArJHtib251c30gY2FsaWJyYXRpb24gYm9udXNgO1xuICAgIHRoaXMubG9ja0luV2h5LnRleHRDb250ZW50ID0gcHV6emxlLmxvY2tJbkV4cGxhbmF0aW9uO1xuICAgIHRoaXMubmV4dEJ0bi50ZXh0Q29udGVudCA9XG4gICAgICB0aGlzLnB1enpsZUluZGV4ICsgMSA+PSBQVVpaTEVTLmxlbmd0aCA/ICdWaWV3IFJlc2VhcmNoIFN1bW1hcnkgXHUyMTkyJyA6ICdOZXh0IElucXVpcnkgXHUyMTkyJztcbiAgICB0aGlzLmxvY2tJblBhbmVsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIG5leHRQdXp6bGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5wdXp6bGVJbmRleCArIDEgPj0gUFVaWkxFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuc2hvd1N1bW1hcnkoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2FkUHV6emxlKHRoaXMucHV6emxlSW5kZXggKyAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dTdW1tYXJ5KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBjb25zdCBhY2N1cmFjeSA9IHRoaXMuZ2V0QWNjdXJhY3koKTtcbiAgICBjb25zdCByYW5rID0gdGhpcy5nZXRSYW5rKGFjY3VyYWN5KTtcblxuICAgIHRoaXMuc3VtbWFyeVJhbmsudGV4dENvbnRlbnQgPSByYW5rO1xuICAgIHRoaXMuc3RhdFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuc3RhdEFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjdXJhY3l9JWA7XG4gICAgdGhpcy5zdGF0U29sdmVkLnRleHRDb250ZW50ID0gYCR7dGhpcy5zb2x2ZWRRdWVzdGlvbnMubGVuZ3RofSAvICR7UFVaWkxFUy5sZW5ndGh9YDtcblxuICAgIHRoaXMuc3VtbWFyeUxvZy5pbm5lckhUTUwgPSB0aGlzLnNvbHZlZFF1ZXN0aW9uc1xuICAgICAgLm1hcChcbiAgICAgICAgKGl0ZW0sIGkpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3VtbWFyeS1sb2ctaXRlbVwiPlxuICAgICAgICAgICAgPHNwYW4+JHtpICsgMX0uICR7aXRlbS5zdWJqZWN0fTwvc3Bhbj5cbiAgICAgICAgICAgIFx1MjAxQyR7aXRlbS5xdWVzdGlvbn1cdTIwMURcbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYCxcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJMZW5zU3RhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgcHV6emxlID0gdGhpcy5jdXJyZW50UHV6emxlO1xuICAgIGNvbnN0IG1ldGVycyA9IGNvbXB1dGVNZXRlcnMocHV6emxlLCB0aGlzLmFjdGl2ZUZpbHRlcklkcyk7XG5cbiAgICAvLyBVcGRhdGUgUGhhc2VyIE9wdGljc1xuICAgIHRoaXMuc2NlbmUuc2V0T3B0aWNhbFRlbGVtZXRyeShtZXRlcnMub3B0aWNhbFN0YXRlLCBtZXRlcnMuZm9jdXMpO1xuXG4gICAgLy8gU3RhdHVzIENoaXBcbiAgICB0aGlzLnN0YXR1c0NoaXAuY2xhc3NOYW1lID0gJ3N0YXR1cy1jaGlwJztcbiAgICBpZiAobWV0ZXJzLm9wdGljYWxTdGF0ZSA9PT0gJ3Rvb19icm9hZCcpIHtcbiAgICAgIHRoaXMuc3RhdHVzQ2hpcC5jbGFzc0xpc3QuYWRkKCdicm9hZCcpO1xuICAgICAgdGhpcy5zdGF0dXNDaGlwLnRleHRDb250ZW50ID0gJ1RPTyBCUk9BRCBcdTAwQjcgT1ZFUkVYUE9TRUQnO1xuICAgIH0gZWxzZSBpZiAobWV0ZXJzLm9wdGljYWxTdGF0ZSA9PT0gJ3Rvb19uYXJyb3cnKSB7XG4gICAgICB0aGlzLnN0YXR1c0NoaXAuY2xhc3NMaXN0LmFkZCgnbmFycm93Jyk7XG4gICAgICB0aGlzLnN0YXR1c0NoaXAudGV4dENvbnRlbnQgPSAnVE9PIE5BUlJPVyBcdTAwQjcgRkxBVExJTkUnO1xuICAgIH0gZWxzZSBpZiAobWV0ZXJzLm9wdGljYWxTdGF0ZSA9PT0gJ2NhbGlicmF0aW5nJykge1xuICAgICAgdGhpcy5zdGF0dXNDaGlwLmNsYXNzTGlzdC5hZGQoJ2NhbGlicmF0aW5nJyk7XG4gICAgICB0aGlzLnN0YXR1c0NoaXAudGV4dENvbnRlbnQgPSBgQ0FMSUJSQVRJTkcgXHUwMEI3ICR7dGhpcy5hY3RpdmVGaWx0ZXJJZHMuc2l6ZX0gLyAzIExFTlNFU2A7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdHVzQ2hpcC5jbGFzc0xpc3QuYWRkKCdsb2NrZWQnKTtcbiAgICAgIHRoaXMuc3RhdHVzQ2hpcC50ZXh0Q29udGVudCA9ICdKVVNUIFJJR0hUIFx1MDBCNyBMT0NLRUQgSU4nO1xuICAgIH1cblxuICAgIC8vIFF1ZXN0aW9uIFBsYXRlXG4gICAgdGhpcy5xdWVzdGlvblBsYXRlLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIG1ldGVycy5vcHRpY2FsU3RhdGUgPT09ICdsb2NrZWQnKTtcbiAgICB0aGlzLnF1ZXN0aW9uTGFiZWwudGV4dENvbnRlbnQgPVxuICAgICAgbWV0ZXJzLm9wdGljYWxTdGF0ZSA9PT0gJ2xvY2tlZCdcbiAgICAgICAgPyAnRm9jdXNlZCBJbnF1aXJ5IFF1ZXN0aW9uJ1xuICAgICAgICA6IHRoaXMuYWN0aXZlRmlsdGVySWRzLnNpemUgPT09IDBcbiAgICAgICAgPyAnU3RhcnRpbmcgUHJvbXB0J1xuICAgICAgICA6ICdMaXZlIERyYWZ0IElucXVpcnknO1xuXG4gICAgY29uc3QgZGlzcGxheVByb21wdCA9XG4gICAgICBtZXRlcnMub3B0aWNhbFN0YXRlID09PSAnbG9ja2VkJ1xuICAgICAgICA/IHB1enpsZS5maW5hbFF1ZXN0aW9uXG4gICAgICAgIDogdGhpcy5hY3RpdmVGaWx0ZXJJZHMuc2l6ZSA9PT0gMFxuICAgICAgICA/IHB1enpsZS5zdGFydGluZ1Byb21wdFxuICAgICAgICA6IHB1enpsZS5idWlsZERyYWZ0KHRoaXMuYWN0aXZlRmlsdGVySWRzKTtcblxuICAgIHRoaXMucXVlc3Rpb25UZXh0LnRleHRDb250ZW50ID0gYFx1MjAxQyR7ZGlzcGxheVByb21wdH1cdTIwMURgO1xuICAgIHRoaXMucXVlc3Rpb25UZXh0LmNsYXNzTGlzdC50b2dnbGUoJ2Z1enp5JywgdGhpcy5hY3RpdmVGaWx0ZXJJZHMuc2l6ZSA9PT0gMCk7XG5cbiAgICAvLyBSZW5kZXIgMyBPcHRpY2FsIFNsb3RzXG4gICAgdGhpcy5sZW5zU2xvdHMuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjYXQgb2YgcHV6emxlLnJlcXVpcmVkQ2F0ZWdvcmllcykge1xuICAgICAgY29uc3QgYWN0aXZlID0gcHV6emxlLmZpbHRlcnMuZmluZChcbiAgICAgICAgKGYpID0+IGYuaXNDb3JyZWN0ICYmIGYuY2F0ZWdvcnkgPT09IGNhdCAmJiB0aGlzLmFjdGl2ZUZpbHRlcklkcy5oYXMoZi5pZCksXG4gICAgICApO1xuICAgICAgY29uc3Qgc2xvdCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgc2xvdC5jbGFzc05hbWUgPSBhY3RpdmUgPyAnbGVucy1zbG90IGZpbGxlZCcgOiAnbGVucy1zbG90JztcbiAgICAgIGNvbnN0IG1ldGEgPSBDQVRFR09SWV9NRVRBW2NhdF07XG4gICAgICBzbG90LmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInNsb3QtY2F0XCI+JHttZXRhLmljb259ICR7bWV0YS5zaG9ydH08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInNsb3QtdmFsXCI+JHthY3RpdmUgPyBhY3RpdmUuc2xvdFRleHQgOiAnRW1wdHkgbGVucyd9PC9kaXY+XG4gICAgICBgO1xuICAgICAgaWYgKGFjdGl2ZSAmJiAhdGhpcy5pc0xvY2tlZCkge1xuICAgICAgICBzbG90LnRpdGxlID0gJ0NsaWNrIHRvIHJlbW92ZSBmaWx0ZXInO1xuICAgICAgICBzbG90LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5yZW1vdmVTbG90dGVkRmlsdGVyKGFjdGl2ZS5pZCkpO1xuICAgICAgfVxuICAgICAgdGhpcy5sZW5zU2xvdHMuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIExpdmUgTWV0ZXJzXG4gICAgdGhpcy5yZWFkb3V0Rm9jdXMudGV4dENvbnRlbnQgPSBtZXRlcnMuZm9jdXNMYWJlbDtcbiAgICB0aGlzLmJhckZvY3VzLnN0eWxlLndpZHRoID0gYCR7bWV0ZXJzLmZvY3VzfSVgO1xuICAgIHRoaXMuYmFyRm9jdXMuY2xhc3NOYW1lID0gYG1ldGVyLWZpbGwgJHtcbiAgICAgIG1ldGVycy5vcHRpY2FsU3RhdGUgPT09ICdsb2NrZWQnID8gJ2dvb2QnIDogbWV0ZXJzLm9wdGljYWxTdGF0ZSA9PT0gJ3Rvb19uYXJyb3cnID8gJ25hcnJvdycgOiAnYnJvYWQnXG4gICAgfWA7XG5cbiAgICB0aGlzLnJlYWRvdXREZXB0aC50ZXh0Q29udGVudCA9IG1ldGVycy5kZXB0aExhYmVsO1xuICAgIHRoaXMuYmFyRGVwdGguc3R5bGUud2lkdGggPSBgJHttZXRlcnMuc291cmNlRGVwdGh9JWA7XG4gICAgdGhpcy5iYXJEZXB0aC5jbGFzc05hbWUgPSBgbWV0ZXItZmlsbCAke1xuICAgICAgbWV0ZXJzLnNvdXJjZURlcHRoID49IDYyICYmIG1ldGVycy5zb3VyY2VEZXB0aCA8PSA4NlxuICAgICAgICA/ICdnb29kJ1xuICAgICAgICA6IG1ldGVycy5zb3VyY2VEZXB0aCA+IDg2XG4gICAgICAgID8gJ2Jyb2FkJ1xuICAgICAgICA6ICduYXJyb3cnXG4gICAgfWA7XG5cbiAgICB0aGlzLnJlYWRvdXRPcGVuLnRleHRDb250ZW50ID0gbWV0ZXJzLm9wZW5MYWJlbDtcbiAgICB0aGlzLmJhck9wZW4uc3R5bGUud2lkdGggPSBgJHttZXRlcnMub3BlbkVuZGVkfSVgO1xuICAgIHRoaXMuYmFyT3Blbi5jbGFzc05hbWUgPSBgbWV0ZXItZmlsbCAke1xuICAgICAgbWV0ZXJzLm9wZW5FbmRlZCA+PSA4NCA/ICdnb29kJyA6IG1ldGVycy5vcGVuRW5kZWQgPCAzNSA/ICduYXJyb3cnIDogJ2Jyb2FkJ1xuICAgIH1gO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBpc0luZm86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5oaW50VGltZW91dCAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmhpbnRUaW1lb3V0KTtcbiAgICAgIHRoaXMuaGludFRpbWVvdXQgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLmhpbnRUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5oaW50VG9hc3QuY2xhc3NMaXN0LnRvZ2dsZSgnaW5mbycsIGlzSW5mbyk7XG4gICAgdGhpcy5oaW50VG9hc3QuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIHRoaXMuaGludFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmhpZGVUb2FzdCgpO1xuICAgIH0sIDM2MDApO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlVG9hc3QoKTogdm9pZCB7XG4gICAgdGhpcy5oaW50VG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY2N1cmFjeSgpOiBudW1iZXIge1xuICAgIGlmICh0aGlzLnRvdGFsQXR0ZW1wdHMgPT09IDApIHJldHVybiAxMDA7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoKHRoaXMuY29ycmVjdEF0dGVtcHRzIC8gdGhpcy50b3RhbEF0dGVtcHRzKSAqIDEwMCk7XG4gIH1cblxuICBwcml2YXRlIGdldFJhbmsoYWNjdXJhY3k6IG51bWJlcik6IHN0cmluZyB7XG4gICAgaWYgKGFjY3VyYWN5ID49IDkwKSByZXR1cm4gJ01hc3RlciBBc3Ryb25vbWVyIG9mIElucXVpcnknO1xuICAgIGlmIChhY2N1cmFjeSA+PSA3MikgcmV0dXJuICdTZW5pb3IgT2JzZXJ2YXRvcnkgRmVsbG93JztcbiAgICByZXR1cm4gJ0p1bmlvciBPcHRpY3MgUmVzZWFyY2hlcic7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNjb3JlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBgJHt0aGlzLmdldEFjY3VyYWN5KCl9JWA7XG4gIH1cblxuICBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBwdXp6bGUgPSB0aGlzLmN1cnJlbnRQdXp6bGU7XG4gICAgY29uc3QgbWV0ZXJzID0gY29tcHV0ZU1ldGVycyhwdXp6bGUsIHRoaXMuYWN0aXZlRmlsdGVySWRzKTtcbiAgICBjb25zdCBhY2N1cmFjeSA9IHRoaXMuZ2V0QWNjdXJhY3koKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBwdXp6bGVJbmRleDogdGhpcy5wdXp6bGVJbmRleCxcbiAgICAgIHRvdGFsUHV6emxlczogUFVaWkxFUy5sZW5ndGgsXG4gICAgICBwdXp6bGVJZDogcHV6emxlLmlkLFxuICAgICAgb3B0aWNhbFN0YXRlOiBtZXRlcnMub3B0aWNhbFN0YXRlLFxuICAgICAgc2xvdHRlZENvdW50OiB0aGlzLmFjdGl2ZUZpbHRlcklkcy5zaXplLFxuICAgICAgZ2xpdGNoZXM6IHRoaXMuZ2xpdGNoZXMsXG4gICAgICBpc0xvY2tlZDogdGhpcy5pc0xvY2tlZCxcbiAgICAgIG1ldGVycyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICByYW5rOiB0aGlzLmdldFJhbmsoYWNjdXJhY3kpLFxuICAgICAgICBhY2N1cmFjeSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFBQVE7QUFDUCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixtQkFBTyxHQUFHO0FBQUEsVUFDWjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQUEsSUFDSixDQUFDO0FBQUEsRUFDSDtBQUVBLFdBQVMsaUJBQW9CLEtBQWEsY0FBb0I7QUFDNUQsUUFBSTtBQUNGLFlBQU0sTUFBTSxXQUFXLGNBQWMsUUFBUSxHQUFHO0FBQ2hELFVBQUksUUFBUSxRQUFRLFFBQVEsT0FBVyxRQUFPO0FBQzlDLGFBQU8sS0FBSyxNQUFNLEdBQUc7QUFBQSxJQUN2QixRQUFRO0FBQ04sYUFBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRUEsV0FBUyxrQkFBa0IsS0FBYSxPQUFzQjtBQUM1RCxRQUFJO0FBQ0YsVUFBSSxVQUFVLFFBQVc7QUFDdkIsbUJBQVcsY0FBYyxXQUFXLEdBQUc7QUFDdkM7QUFBQSxNQUNGO0FBQ0EsWUFBTSxhQUFhLEtBQUssVUFBVSxLQUFLO0FBQ3ZDLFVBQUksZUFBZSxRQUFXO0FBQzVCLG1CQUFXLGNBQWMsUUFBUSxLQUFLLFVBQVU7QUFBQSxNQUNsRDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFBQSxFQUNGO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxjQUE2QjtBQUMzRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixjQUFNLFFBQVEsTUFBTTtBQUFBLFVBQWdCO0FBQUEsVUFBUyxNQUMzQyxRQUFRLElBQU8sS0FBSyxZQUFZO0FBQUEsUUFDbEM7QUFDQSxlQUFPLFVBQVUsUUFBUSxVQUFVLFNBQVksZUFBZTtBQUFBLE1BQ2hFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFdBQU8saUJBQWlCLEtBQUssWUFBWTtBQUFBLEVBQzNDO0FBTUEsaUJBQXNCLFVBQWEsS0FBYSxPQUFzQjtBQUNwRSxVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxLQUFLO0FBQ2hCLFVBQUk7QUFDRixlQUFPLE1BQU0sZ0JBQWdCLFNBQVMsTUFBTSxRQUFRLElBQUksS0FBSyxLQUFLLENBQUM7QUFBQSxNQUNyRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxzQkFBa0IsS0FBSyxLQUFLO0FBQzVCLFdBQU87QUFBQSxFQUNUOzs7QUN4RkEsV0FBUyxRQUFRLEdBQW1CO0FBQ2xDLFdBQU8sT0FBTyxTQUFTLENBQUMsSUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLENBQUMsSUFBSTtBQUFBLEVBQzVEO0FBRUEsaUJBQWUsY0FBYyxLQUFzQztBQUNqRSxVQUFNLE1BQU0sTUFBTSxVQUEwQixLQUFLLElBQUk7QUFDckQsV0FBTyxPQUFPLFFBQVEsWUFBWSxNQUFNO0FBQUEsRUFDMUM7QUFFQSxXQUFTLGVBQWUsS0FBYSxPQUFzQjtBQUN6RCxTQUFLLFVBQVUsS0FBSyxLQUFLO0FBQUEsRUFDM0I7QUFHTyxXQUFTLFlBQVksVUFBd0IsQ0FBQyxHQUFpQjtBQUNwRSxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFlBQVksUUFBUSxRQUFRLGFBQWEsR0FBRztBQUNoRCxRQUFJLFFBQVEsUUFBUSxRQUFRLFNBQVMsS0FBSztBQUMxQyxVQUFNLGlCQUFpQixRQUFRO0FBQy9CLFVBQU0scUJBQXFCLEtBQUssSUFBSSxHQUFHLFFBQVEsc0JBQXNCLEVBQUU7QUFDdkUsVUFBTSxNQUFNLFFBQVEsUUFBUSxNQUFNLFlBQVksSUFBSTtBQUVsRCxRQUFJLE1BQTJCO0FBQy9CLFFBQUksYUFBOEI7QUFDbEMsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFVBQTJCO0FBQy9CLFFBQUksV0FBVztBQUNmLFFBQUksb0JBQW9CO0FBRXhCLFVBQU0sV0FBVyxvQkFBSSxJQUF5QjtBQUM5QyxVQUFNLFVBQVUsb0JBQUksSUFBeUI7QUFDN0MsVUFBTSxlQUFlLG9CQUFJLElBQTJCO0FBQ3BELFVBQU0saUJBQWlCLG9CQUFJLElBQVk7QUFDdkMsVUFBTSxpQkFBaUIsb0JBQUksSUFBeUM7QUFDcEUsVUFBTSxZQUFZLG9CQUFJLElBQW9CO0FBRTFDLFFBQUksYUFJTztBQUNYLFFBQUksYUFBeUQ7QUFDN0QsUUFBSSxnQkFBK0I7QUFDbkMsUUFBSSxnQkFBZ0I7QUFFcEIsUUFBSSxnQkFBZ0I7QUFDbEIsV0FBSyxjQUFjLGNBQWMsRUFBRSxLQUFLLENBQUMsVUFBVTtBQUNqRCxZQUFJLENBQUMsWUFBWSxDQUFDLHFCQUFxQixVQUFVLE1BQU07QUFDckQsa0JBQVE7QUFDUixvQkFBVTtBQUFBLFFBQ1o7QUFBQSxNQUNGLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxZQUFrQjtBQUN6QixVQUFJLFdBQVksWUFBVyxLQUFLLFFBQVEsUUFBUSxJQUFJO0FBQ3BELFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUNsQyxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFBQSxJQUNwQztBQUVBLGFBQVMsZ0JBQXFDO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFVBQUksSUFBSyxRQUFPO0FBQ2hCLFlBQU0sT0FDSixRQUFRLGtCQUNQLE1BQU07QUFDTCxjQUFNLFdBQ0osV0FBVyxnQkFDVixXQUNFO0FBQ0wsWUFBSSxDQUFDLFNBQVUsT0FBTSxJQUFJLE1BQU0sMEJBQTBCO0FBQ3pELGVBQU8sSUFBSSxTQUFTO0FBQUEsTUFDdEI7QUFDRixVQUFJO0FBQ0YsY0FBTSxLQUFLO0FBQ1gscUJBQWEsSUFBSSxXQUFXO0FBQzVCLGtCQUFVLElBQUksV0FBVztBQUN6QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixtQkFBVyxRQUFRLElBQUksV0FBVztBQUNsQyxrQkFBVTtBQUNWLGVBQU87QUFBQSxNQUNULFFBQVE7QUFDTixjQUFNO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsV0FBVyxLQUFnRDtBQUN4RSxVQUFJO0FBRUYsY0FBTSxNQUFNLE1BQU0sTUFBTSxPQUFPLEdBQUcsQ0FBQztBQUNuQyxZQUFJLENBQUMsSUFBSSxHQUFJLFFBQU87QUFDcEIsZUFBTyxNQUFNLElBQUksWUFBWTtBQUFBLE1BQy9CLFFBQVE7QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxjQUFjLFVBQStDO0FBQzFFLFVBQUksU0FBVSxRQUFPO0FBQ3JCLFlBQU0sU0FBUyxRQUFRLElBQUksUUFBUTtBQUNuQyxVQUFJLE9BQVEsUUFBTztBQUNuQixZQUFNLFdBQVcsZUFBZSxJQUFJLFFBQVE7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFFckIsWUFBTSxRQUFRLFlBQVk7QUFDeEIsWUFBSTtBQUNGLGdCQUFNLGNBQWMsYUFBYSxJQUFJLFFBQVE7QUFDN0MsY0FBSSxhQUFhO0FBQ2Ysa0JBQU07QUFDTixnQkFBSSxTQUFVLFFBQU87QUFDckIsa0JBQU0sWUFBWSxRQUFRLElBQUksUUFBUTtBQUN0QyxnQkFBSSxVQUFXLFFBQU87QUFBQSxVQUN4QjtBQUNBLGdCQUFNLFdBQVcsY0FBYztBQUMvQixjQUFJLENBQUMsU0FBVSxRQUFPO0FBQ3RCLGNBQUksUUFBUSxTQUFTLElBQUksUUFBUTtBQUNqQyxjQUFJLENBQUMsT0FBTztBQUNWLGdCQUFJLGVBQWUsSUFBSSxRQUFRLEVBQUcsUUFBTztBQUN6QyxrQkFBTSxVQUFVLE1BQU0sV0FBVyxRQUFRO0FBQ3pDLGdCQUFJLENBQUMsV0FBVyxTQUFVLFFBQU87QUFDakMsb0JBQVE7QUFBQSxVQUNWO0FBRUEsZ0JBQU0sTUFBTSxNQUFNLFNBQVMsZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDekQsY0FBSSxTQUFVLFFBQU87QUFDckIsbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGtCQUFRLElBQUksVUFBVSxHQUFHO0FBQ3pCLGlCQUFPO0FBQUEsUUFDVCxRQUFRO0FBQ04sbUJBQVMsT0FBTyxRQUFRO0FBQ3hCLGlCQUFPO0FBQUEsUUFDVCxVQUFFO0FBQ0EseUJBQWUsT0FBTyxRQUFRO0FBQUEsUUFDaEM7QUFBQSxNQUNGLEdBQUc7QUFDSCxxQkFBZSxJQUFJLFVBQVUsSUFBSTtBQUNqQyxhQUFPO0FBQUEsSUFDVDtBQUVBLGFBQVMsUUFBUSxTQUFTLEdBQVM7QUFDakM7QUFDQSxtQkFBYTtBQUNiLHNCQUFnQjtBQUNoQixVQUFJLENBQUMsV0FBWTtBQUNqQixZQUFNLFNBQVM7QUFDZixtQkFBYTtBQUNiLFVBQUk7QUFDRixZQUFJLFNBQVMsS0FBSyxPQUFPLE9BQU8sS0FBSyxLQUFLLHlCQUF5QjtBQUNqRSxnQkFBTSxJQUFJLElBQUk7QUFDZCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLENBQUM7QUFDMUMsaUJBQU8sS0FBSyxLQUFLLGlCQUFpQixPQUFPLEtBQUssS0FBSyxPQUFPLENBQUM7QUFDM0QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixHQUFHLElBQUksU0FBUyxHQUFJO0FBQzdELGlCQUFPLE9BQU8sS0FBSyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ3RDLE9BQU87QUFDTCxpQkFBTyxPQUFPLEtBQUs7QUFBQSxRQUNyQjtBQUFBLE1BQ0YsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsYUFBUyxZQUFZLEtBQWEsTUFBc0IsS0FBbUI7QUFDekUsc0JBQWdCO0FBQ2hCLFdBQUssY0FBYyxHQUFHLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDdkMsWUFBSSxRQUFRLGlCQUFpQixrQkFBa0IsS0FBSztBQUNsRCwwQkFBZ0I7QUFBQSxRQUNsQjtBQUNBLFlBQUksWUFBWSxRQUFRLGlCQUFpQixDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsU0FBUztBQUNwRTtBQUFBLFFBQ0Y7QUFDQSxZQUFJLElBQUksVUFBVSxhQUFhO0FBQzdCLHVCQUFhLEVBQUMsS0FBSyxLQUFJO0FBQ3ZCO0FBQUEsUUFDRjtBQUNBLGNBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxjQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGNBQU0sWUFBWSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGVBQU8sU0FBUztBQUNoQixlQUFPLE9BQU8sS0FBSyxRQUFRO0FBQzNCLGVBQU8sUUFBUSxJQUFJO0FBQ25CLGFBQUssUUFBUSxPQUFPO0FBQ3BCLGNBQU0sU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLFVBQVUsQ0FBQztBQUMzQyxZQUFJLFNBQVMsS0FBSyxLQUFLLEtBQUsseUJBQXlCO0FBQ25ELGdCQUFNLElBQUksSUFBSTtBQUNkLGVBQUssS0FBSyxpQkFBaUIsR0FBRyxDQUFDO0FBQy9CLGVBQUssS0FBSyx3QkFBd0IsV0FBVyxJQUFJLFNBQVMsR0FBSTtBQUFBLFFBQ2hFLE9BQU87QUFDTCxlQUFLLEtBQUssUUFBUTtBQUFBLFFBQ3BCO0FBQ0EsZUFBTyxVQUFVLE1BQU07QUFDckIsY0FBSSxZQUFZLFdBQVcsUUFBUTtBQUNqQyx5QkFBYTtBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQ0EsZUFBTyxNQUFNO0FBQ2IscUJBQWEsRUFBQyxLQUFLLFFBQVEsS0FBSTtBQUFBLE1BQ2pDLENBQUM7QUFBQSxJQUNIO0FBRUEsYUFBUyxRQUFRLFVBQWtCLE9BQXVCLENBQUMsR0FBUztBQUNsRSxVQUFJLFNBQVU7QUFDZCxVQUFJLFlBQVksUUFBUSxZQUFZLGtCQUFrQixTQUFVO0FBQ2hFLGNBQVEsS0FBSyxVQUFVLENBQUM7QUFDeEIsWUFBTSxNQUFNLEVBQUU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsYUFBYTtBQUMvQyxxQkFBYSxFQUFDLEtBQUssVUFBVSxLQUFJO0FBQ2pDO0FBQUEsTUFDRjtBQUNBLGtCQUFZLFVBQVUsTUFBTSxHQUFHO0FBQUEsSUFDakM7QUFFQSxtQkFBZSxTQUF3QjtBQUNyQyxVQUFJLFNBQVU7QUFDZCxZQUFNLFdBQVcsY0FBYztBQUMvQixVQUFJLENBQUMsU0FBVTtBQUNmLFVBQUksU0FBUyxVQUFVLGFBQWE7QUFDbEMsWUFBSTtBQUNGLGdCQUFNLFNBQVMsT0FBTztBQUFBLFFBQ3hCLFFBQVE7QUFDTjtBQUFBLFFBQ0Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxTQUFTLFVBQVUsV0FBVztBQUNoQyxjQUFNLE1BQU07QUFDWixZQUFJLGNBQWMsQ0FBQyxVQUFVO0FBQzNCLGdCQUFNLEVBQUMsS0FBSyxLQUFJLElBQUk7QUFDcEIsdUJBQWE7QUFDYixzQkFBWSxLQUFLLE1BQU0sYUFBYTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFFBQUksS0FBSyxrQkFBa0I7QUFDekIsWUFBTSxZQUFZLE1BQU07QUFDdEIsYUFBSyxPQUFPO0FBQUEsTUFDZDtBQUNBLFVBQUksaUJBQWlCLGVBQWUsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFDckUsVUFBSSxpQkFBaUIsV0FBVyxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUFBLElBQ25FO0FBRUEsV0FBTztBQUFBLE1BQ0wsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBLE1BQU0sS0FBSyxRQUFRO0FBQ2pCLFlBQUksU0FBVSxRQUFPLEVBQUMsUUFBUSxDQUFDLEdBQUcsUUFBUSxPQUFPLEtBQUssTUFBTSxFQUFDO0FBQzdELGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxRQUFRO0FBQUEsVUFDWixPQUFPLFFBQVEsTUFBTSxFQUFFLElBQUksQ0FBQyxDQUFDLEtBQUssR0FBRyxNQUFNO0FBQ3pDLDJCQUFlLElBQUksR0FBRztBQUN0QixrQkFBTSxRQUFRLFlBQVk7QUFDeEIsb0JBQU0sUUFBUSxNQUFNLFdBQVcsR0FBRztBQUNsQyxrQkFBSSxDQUFDLFNBQVMsVUFBVTtBQUN0Qix1QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGNBQ0Y7QUFDQSxrQkFBSSxLQUFLO0FBQ1Asb0JBQUk7QUFDRix3QkFBTSxNQUFNLE1BQU0sSUFBSSxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUNwRCxzQkFBSSxVQUFVO0FBQ1osMkJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxrQkFDRjtBQUNBLDBCQUFRLElBQUksS0FBSyxHQUFHO0FBQ3BCLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0YsUUFBUTtBQUNOLHlCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsZ0JBQ0Y7QUFBQSxjQUNGO0FBQ0EsdUJBQVMsSUFBSSxLQUFLLEtBQUs7QUFDdkIscUJBQU8sS0FBSyxHQUFHO0FBQUEsWUFDakIsR0FBRztBQUNILGtCQUFNLFVBQVUsS0FBSyxRQUFRLE1BQU07QUFDakMsa0JBQUksYUFBYSxJQUFJLEdBQUcsTUFBTSxTQUFTO0FBQ3JDLDZCQUFhLE9BQU8sR0FBRztBQUFBLGNBQ3pCO0FBQUEsWUFDRixDQUFDO0FBQ0QseUJBQWEsSUFBSSxLQUFLLE9BQU87QUFDN0IsbUJBQU87QUFBQSxVQUNULENBQUM7QUFBQSxRQUNIO0FBQ0EsZUFBTyxFQUFDLFFBQVEsT0FBTTtBQUFBLE1BQ3hCO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBLFFBQVEsVUFBVSxPQUFPLENBQUMsR0FBRztBQUMzQixZQUFJLFlBQVksTUFBTztBQUN2QixjQUFNLFdBQVcsY0FBYztBQUMvQixZQUFJLENBQUMsWUFBWSxTQUFTLFVBQVUsZUFBZSxDQUFDLFFBQVM7QUFDN0QsY0FBTSxTQUFTLEtBQUssWUFBWTtBQUNoQyxjQUFNLElBQUksSUFBSTtBQUNkLGNBQU0sT0FBTyxVQUFVLElBQUksUUFBUTtBQUNuQyxZQUFJLFNBQVMsS0FBSyxTQUFTLFVBQWEsSUFBSSxPQUFPLE9BQVE7QUFDM0Qsa0JBQVUsSUFBSSxVQUFVLENBQUM7QUFFekIsYUFBSyxjQUFjLFFBQVEsRUFBRSxLQUFLLENBQUMsV0FBVztBQUM1QyxjQUFJLFlBQVksU0FBUyxDQUFDLFVBQVUsQ0FBQyxPQUFPLENBQUMsUUFBUztBQUN0RCxnQkFBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGdCQUFNLE9BQU8sSUFBSSxXQUFXO0FBQzVCLGlCQUFPLFNBQVM7QUFDaEIsZ0JBQU0sV0FBVyxLQUFLLFFBQVE7QUFDOUIsZ0JBQU0sU0FBUyxLQUFLLFVBQVU7QUFDOUIsY0FBSSxPQUFPLGNBQWM7QUFDdkIsbUJBQU8sYUFBYSxRQUNsQixTQUFTLElBQ0wsS0FBSyxJQUFJLE1BQU0sWUFBWSxLQUFLLE9BQU8sSUFBSSxJQUFJLEtBQUssTUFBTSxJQUMxRDtBQUFBLFVBQ1I7QUFDQSxlQUFLLEtBQUssUUFBUSxRQUFRLEtBQUssVUFBVSxDQUFDO0FBQzFDLGlCQUFPLFFBQVEsSUFBSTtBQUNuQixlQUFLLFFBQVEsT0FBTztBQUNwQixpQkFBTyxNQUFNO0FBQUEsUUFDZixDQUFDO0FBQUEsTUFDSDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQ2IsNEJBQW9CO0FBQ3BCLGdCQUFRLFFBQVEsSUFBSTtBQUNwQixrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFBQSxNQUMxRDtBQUFBLE1BQ0EsYUFBYTtBQUNYLDRCQUFvQjtBQUNwQixnQkFBUSxDQUFDO0FBQ1Qsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQ3hELGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFBQSxNQUNmLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsVUFBVTtBQUNSLG1CQUFXO0FBQ1gsZ0JBQVE7QUFDUixjQUFNLE1BQU07QUFDWixjQUFNLFVBQVU7QUFDaEIsY0FBTTtBQUNOLHFCQUFhO0FBQ2Isa0JBQVU7QUFDVixrQkFBVTtBQUNWLGFBQUssU0FBUyxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsUUFBQyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDMWJPLE1BQU0sbUJBQU4sTUFBdUI7QUFBQSxJQUNwQjtBQUFBLElBQ0EsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFNLFVBQXlCO0FBQzdCLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFVBQUk7QUFDRixjQUFNLEtBQUssTUFBTSxLQUFLO0FBQUEsVUFDcEIsS0FBSztBQUFBLFVBQ0wsV0FBVztBQUFBLFVBQ1gsVUFBVTtBQUFBLFVBQ1YsWUFBWTtBQUFBLFVBQ1osUUFBUTtBQUFBLFVBQ1IsU0FBUztBQUFBLFFBQ1gsQ0FBQztBQUFBLE1BQ0gsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQUEsSUFFQSxvQkFBMEI7QUFDeEIsV0FBSyxNQUFNLE9BQU87QUFDbEIsVUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxNQUFNLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNyRTtBQUFBLElBQ0Y7QUFBQSxJQUVBLGdCQUFzQjtBQUNwQixXQUFLLE1BQU0sT0FBTztBQUNsQixXQUFLLE1BQU0sUUFBUSxhQUFhLEVBQUUsUUFBUSxNQUFNLFFBQVEsS0FBSyxDQUFDO0FBQUEsSUFDaEU7QUFBQSxJQUVBLGVBQXFCO0FBQ25CLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFdBQUssTUFBTSxRQUFRLFlBQVksRUFBRSxRQUFRLE1BQU0sUUFBUSxLQUFLLENBQUM7QUFBQSxJQUMvRDtBQUFBLElBRUEsaUJBQXVCO0FBQ3JCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFdBQUssTUFBTSxRQUFRLGNBQWMsRUFBRSxRQUFRLE1BQU0sUUFBUSxLQUFLLENBQUM7QUFBQSxJQUNqRTtBQUFBLElBRUEsYUFBbUI7QUFDakIsV0FBSyxNQUFNLE9BQU87QUFDbEIsV0FBSyxNQUFNLFFBQVEsVUFBVSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQUEsSUFDL0M7QUFBQSxJQUVBLGNBQW9CO0FBQ2xCLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFdBQUssTUFBTSxRQUFRLFdBQVcsRUFBRSxRQUFRLE1BQU0sUUFBUSxLQUFLLENBQUM7QUFBQSxJQUM5RDtBQUFBLElBRUEsYUFBc0I7QUFDcEIsV0FBSyxNQUFNLE9BQU87QUFDbEIsWUFBTSxRQUFRLEtBQUssTUFBTSxXQUFXO0FBQ3BDLFVBQUksQ0FBQyxTQUFTLENBQUMsS0FBSyxZQUFZO0FBQzlCLGFBQUssa0JBQWtCO0FBQUEsTUFDekI7QUFDQSxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRUEsVUFBbUI7QUFDakIsYUFBTyxLQUFLLE1BQU0sUUFBUTtBQUFBLElBQzVCO0FBQUEsRUFDRjs7O0FDOUVBLHNCQUFtQjtBQW1CWixNQUFNLG1CQUFOLGNBQStCLGNBQUFDLFFBQU8sTUFBTTtBQUFBLElBQ3pDO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBLFlBQXdCLENBQUM7QUFBQSxJQUN6QixhQUEwQixDQUFDO0FBQUEsSUFFM0IsVUFBVTtBQUFBLElBQ1YsZUFBNkI7QUFBQSxJQUM3QixnQkFBZ0I7QUFBQSxJQUNoQixzQkFBc0I7QUFBQSxJQUN0QixjQUFjO0FBQUEsSUFDZCxpQkFBaUI7QUFBQSxJQUNqQixZQUFZO0FBQUEsSUFFWixjQUFjO0FBQUEsSUFDZCxjQUFjO0FBQUEsSUFDZCxhQUFhO0FBQUEsSUFDYixZQUFZO0FBQUEsSUFFWjtBQUFBLElBRVIsY0FBYztBQUNaLFlBQU0sRUFBRSxLQUFLLG1CQUFtQixDQUFDO0FBQUEsSUFDbkM7QUFBQSxJQUVBLFdBQVcsSUFBc0I7QUFDL0IsV0FBSyxrQkFBa0I7QUFBQSxJQUN6QjtBQUFBLElBRUEsVUFBZ0I7QUFDZCxVQUFJLENBQUMsS0FBSyxTQUFTLE9BQU8sZ0JBQWdCLEdBQUc7QUFDM0MsYUFBSyxLQUFLLE1BQU0sa0JBQWtCLHVDQUF1QztBQUFBLE1BQzNFO0FBQ0EsVUFBSSxDQUFDLEtBQUssU0FBUyxPQUFPLGdCQUFnQixHQUFHO0FBQzNDLGFBQUssS0FBSyxNQUFNLGtCQUFrQixtQ0FBbUM7QUFBQSxNQUN2RTtBQUFBLElBQ0Y7QUFBQSxJQUVBLFNBQWU7QUFDYixXQUFLLFVBQVU7QUFDZixXQUFLLGNBQWM7QUFDbkIsV0FBSyxpQkFBaUI7QUFDdEIsV0FBSyxhQUFhLENBQUM7QUFFbkIsV0FBSyxLQUFLLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxnQkFBZ0IsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQztBQUMvRSxXQUFLLFdBQVcsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFFOUMsV0FBSyxVQUFVLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQzdDLFdBQUssY0FBYztBQUVuQixXQUFLLGdCQUFnQixLQUFLLElBQUksTUFBTSxHQUFHLEdBQUcsZ0JBQWdCLEVBQUUsVUFBVSxLQUFLLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDMUYsV0FBSyxZQUFZLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBQy9DLFdBQUssWUFBWSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsQ0FBQztBQUUvQyxXQUFLLFlBQVksS0FBSyxNQUFNLE9BQU8sS0FBSyxNQUFNLE1BQU07QUFFcEQsWUFBTSxlQUFlLENBQUMsYUFBa0M7QUFDdEQsYUFBSyxZQUFZLFNBQVMsT0FBTyxTQUFTLE1BQU07QUFBQSxNQUNsRDtBQUNBLFdBQUssTUFBTSxHQUFHLFVBQVUsWUFBWTtBQUNwQyxXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsYUFBSyxNQUFNLElBQUksVUFBVSxZQUFZO0FBQUEsTUFDdkMsQ0FBQztBQUVELFdBQUssa0JBQWtCO0FBQUEsSUFDekI7QUFBQSxJQUVRLGdCQUFzQjtBQUM1QixXQUFLLFlBQVksQ0FBQztBQUNsQixZQUFNLElBQUksS0FBSyxJQUFJLEtBQUssS0FBSyxNQUFNLEtBQUs7QUFDeEMsWUFBTSxJQUFJLEtBQUssSUFBSSxLQUFLLEtBQUssTUFBTSxNQUFNO0FBQ3pDLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGFBQUssVUFBVSxLQUFLO0FBQUEsVUFDbEIsR0FBRyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ25CLEdBQUcsS0FBSyxPQUFPLElBQUk7QUFBQSxVQUNuQixLQUFLLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUM1QixJQUFJLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixHQUFHLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixPQUFPLE9BQU8sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUM5QixPQUFPLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUFBLFFBQ25DLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRjtBQUFBLElBRUEsaUJBQWlCLFNBQXdCO0FBQ3ZDLFdBQUssWUFBWTtBQUNqQixXQUFLLFlBQVksS0FBSyxNQUFNLE9BQU8sS0FBSyxNQUFNLE1BQU07QUFBQSxJQUN0RDtBQUFBLElBRUEsb0JBQW9CLE9BQXFCLGNBQTRCO0FBQ25FLFdBQUssZUFBZTtBQUNwQixXQUFLLHNCQUFzQixjQUFBQSxRQUFPLEtBQUssTUFBTSxlQUFlLEtBQUssS0FBSyxDQUFDO0FBQUEsSUFDekU7QUFBQSxJQUVBLG9CQUEwQjtBQUN4QixXQUFLLGNBQWM7QUFBQSxJQUNyQjtBQUFBLElBRUEscUJBQTJCO0FBQ3pCLFdBQUssaUJBQWlCO0FBQ3RCLFdBQUssV0FBVztBQUFBLFFBQ2QsRUFBRSxRQUFRLEtBQUssYUFBYSxNQUFNLE9BQU8sTUFBTSxPQUFPLFFBQVM7QUFBQSxRQUMvRCxFQUFFLFFBQVEsS0FBSyxhQUFhLEtBQUssT0FBTyxNQUFNLE9BQU8sU0FBUztBQUFBLE1BQ2hFO0FBQUEsSUFDRjtBQUFBLElBRUEsWUFBWSxPQUFlLFFBQXNCO0FBQy9DLFVBQUksQ0FBQyxLQUFLLE1BQU0sQ0FBQyxLQUFLLGNBQWU7QUFDckMsWUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUs7QUFDM0IsWUFBTSxJQUFJLEtBQUssSUFBSSxHQUFHLE1BQU07QUFHNUIsWUFBTSxVQUFVLEtBQUssSUFBSSxJQUFJLEtBQUssR0FBRyxPQUFPLElBQUksS0FBSyxHQUFHLE1BQU0sSUFBSTtBQUNsRSxXQUFLLEdBQUcsWUFBWSxJQUFJLEtBQUssSUFBSSxHQUFHLEVBQUUsU0FBUyxPQUFPO0FBR3RELFdBQUssU0FBUyxNQUFNO0FBQ3BCLFdBQUssU0FBUyxVQUFVLFFBQVUsSUFBSTtBQUN0QyxXQUFLLFNBQVMsU0FBUyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBR2pDLFlBQU0sT0FBTyxTQUFTLGVBQWUsa0JBQWtCO0FBQ3ZELFVBQUksS0FBSyxhQUFhLE1BQU07QUFDMUIsY0FBTSxPQUFPLEtBQUssc0JBQXNCO0FBQ3hDLFlBQUksS0FBSyxRQUFRLE1BQU0sS0FBSyxTQUFTLElBQUk7QUFDdkMsZUFBSyxjQUFjLEtBQUssT0FBTyxLQUFLLFFBQVE7QUFDNUMsZUFBSyxjQUFjLEtBQUssTUFBTSxLQUFLLFNBQVM7QUFDNUMsZ0JBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxRQUFRLE1BQU0sS0FBSyxTQUFTLE1BQU0sR0FBRztBQUNsRSxlQUFLLGFBQWEsS0FBSyxJQUFJLElBQUksU0FBUyxJQUFJO0FBQUEsUUFDOUMsT0FBTztBQUNMLGVBQUssY0FBYyxJQUFJO0FBQ3ZCLGVBQUssY0FBYyxJQUFJO0FBQ3ZCLGVBQUssYUFBYSxLQUFLLElBQUksSUFBSSxNQUFNLElBQUksTUFBTSxHQUFHO0FBQUEsUUFDcEQ7QUFBQSxNQUNGLE9BQU87QUFFTCxhQUFLLGNBQWMsSUFBSTtBQUN2QixhQUFLLGNBQWMsSUFBSTtBQUN2QixhQUFLLGFBQWEsS0FBSyxJQUFJLElBQUksTUFBTSxJQUFJLEtBQUssR0FBRztBQUFBLE1BQ25EO0FBRUEsWUFBTSxxQkFBcUIsS0FBSyxhQUFhO0FBQzdDLFlBQU0sWUFBWSxxQkFBcUI7QUFDdkMsV0FBSyxjQUFjLFlBQVksS0FBSyxhQUFhLEtBQUssV0FBVyxFQUFFLFNBQVMsU0FBUztBQUFBLElBQ3ZGO0FBQUEsSUFFQSxPQUFPLE9BQWUsT0FBcUI7QUFDekMsWUFBTSxLQUFLLEtBQUssSUFBSSxRQUFRLEtBQU0sSUFBSTtBQUN0QyxXQUFLLFFBQVEsRUFBRTtBQUFBLElBQ2pCO0FBQUEsSUFFQSxRQUFRLElBQWtCO0FBQ3hCLFdBQUssV0FBVztBQUNoQixXQUFLLGtCQUFrQixLQUFLLHNCQUFzQixLQUFLLGlCQUFpQixLQUFLLElBQUksR0FBRyxLQUFLLEdBQUc7QUFFNUYsVUFBSSxLQUFLLGNBQWMsR0FBRztBQUN4QixhQUFLLGNBQWMsS0FBSyxJQUFJLEdBQUcsS0FBSyxjQUFjLEVBQUU7QUFBQSxNQUN0RDtBQUNBLFVBQUksS0FBSyxpQkFBaUIsR0FBRztBQUMzQixhQUFLLGlCQUFpQixLQUFLLElBQUksR0FBRyxLQUFLLGlCQUFpQixFQUFFO0FBQUEsTUFDNUQ7QUFHQSxZQUFNLFdBQVcsS0FBSyxpQkFBaUIsV0FBVyxPQUFPLEtBQUssY0FBYyxJQUFJLE9BQU87QUFDdkYsV0FBSyxhQUFhLFdBQVc7QUFHN0IsWUFBTSxTQUFTLEtBQUssY0FBYyxJQUFLLEtBQUssSUFBSSxLQUFLLFVBQVUsRUFBRSxJQUFJLEtBQUssS0FBSyxjQUFjLFFBQVM7QUFDdEcsWUFBTSxTQUFTLEtBQUssY0FBYyxJQUFLLEtBQUssSUFBSSxLQUFLLFVBQVUsR0FBRyxJQUFJLEtBQUssS0FBSyxjQUFjLFFBQVM7QUFFdkcsVUFBSSxLQUFLLGVBQWU7QUFDdEIsYUFBSyxjQUFjLFlBQVksS0FBSyxjQUFjLFFBQVEsS0FBSyxjQUFjLE1BQU07QUFDbkYsYUFBSyxjQUFjLFlBQVksS0FBSyxJQUFJLEtBQUssU0FBUyxJQUFJLElBQUk7QUFBQSxNQUNoRTtBQUVBLFdBQUssU0FBUyxFQUFFO0FBQ2hCLFdBQUssV0FBVyxLQUFLLGNBQWMsUUFBUSxLQUFLLGNBQWMsUUFBUSxFQUFFO0FBQ3hFLFdBQUssV0FBVyxLQUFLLGNBQWMsUUFBUSxLQUFLLGNBQWMsTUFBTTtBQUFBLElBQ3RFO0FBQUEsSUFFUSxTQUFTLElBQWtCO0FBQ2pDLFVBQUksQ0FBQyxLQUFLLFFBQVM7QUFDbkIsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixZQUFNLElBQUksS0FBSyxNQUFNO0FBQ3JCLFdBQUssUUFBUSxNQUFNO0FBRW5CLGlCQUFXLEtBQUssS0FBSyxXQUFXO0FBQzlCLFVBQUUsTUFBTSxFQUFFLEtBQUssS0FBSyxJQUFJLEtBQUssVUFBVSxNQUFNLEVBQUUsS0FBSyxJQUFJLEtBQUs7QUFDN0QsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFlBQUksRUFBRSxJQUFJLEtBQUs7QUFDYixZQUFFLElBQUksSUFBSTtBQUNWLFlBQUUsSUFBSSxLQUFLLE9BQU8sSUFBSTtBQUFBLFFBQ3hCO0FBQ0EsWUFBSSxFQUFFLElBQUksSUFBSyxHQUFFLElBQUksSUFBSTtBQUN6QixZQUFJLEVBQUUsSUFBSSxJQUFJLEdBQUksR0FBRSxJQUFJO0FBRXhCLGNBQU0sVUFBVSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssVUFBVSxNQUFNLEVBQUUsS0FBSztBQUNuRSxhQUFLLFFBQVEsVUFBVSxVQUFVLEVBQUUsUUFBUSxPQUFPO0FBQ2xELGFBQUssUUFBUSxXQUFXLEVBQUUsR0FBRyxFQUFFLEdBQUcsRUFBRSxDQUFDO0FBQUEsTUFDdkM7QUFBQSxJQUNGO0FBQUEsSUFFUSxpQkFBeUI7QUFDL0IsVUFBSSxLQUFLLGNBQWMsRUFBRyxRQUFPO0FBQ2pDLGNBQVEsS0FBSyxjQUFjO0FBQUEsUUFDekIsS0FBSztBQUNILGlCQUFPO0FBQUEsUUFDVCxLQUFLO0FBQ0gsaUJBQU87QUFBQSxRQUNULEtBQUs7QUFDSCxpQkFBTztBQUFBLFFBQ1QsS0FBSztBQUNILGlCQUFPO0FBQUEsTUFDWDtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsSUFBWSxJQUFZLElBQWtCO0FBQzNELFVBQUksQ0FBQyxLQUFLLFVBQVc7QUFDckIsV0FBSyxVQUFVLE1BQU07QUFFckIsWUFBTSxJQUFJLEtBQUssYUFBYTtBQUM1QixZQUFNLFNBQVMsS0FBSyxlQUFlO0FBR25DLFdBQUssVUFBVSxVQUFVLFFBQVUsSUFBSTtBQUN2QyxXQUFLLFVBQVUsV0FBVyxJQUFJLElBQUksSUFBSSxJQUFJO0FBRzFDLFdBQUssVUFBVSxVQUFVLEdBQUcsVUFBVSxJQUFJO0FBQzFDLFdBQUssVUFBVSxhQUFhLElBQUksSUFBSSxJQUFJLElBQUk7QUFDNUMsV0FBSyxVQUFVLGFBQWEsSUFBSSxJQUFJLElBQUksSUFBSTtBQUM1QyxXQUFLLFVBQVUsWUFBWSxLQUFLLElBQUksTUFBTSxJQUFJLEtBQUssSUFBSSxNQUFNLEVBQUU7QUFDL0QsV0FBSyxVQUFVLFlBQVksSUFBSSxLQUFLLElBQUksTUFBTSxJQUFJLEtBQUssSUFBSSxJQUFJO0FBRy9ELFlBQU0sU0FDSixLQUFLLGlCQUFpQixjQUNsQixPQUNBLEtBQUssaUJBQWlCLGVBQ3RCLE9BQ0EsY0FBQUEsUUFBTyxLQUFLLE9BQU8sTUFBTSxNQUFNLEtBQUssYUFBYTtBQUV2RCxlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLFFBQVEsS0FBSyxJQUFJLEtBQUssV0FBVyxNQUFNLElBQUksT0FBTyxJQUFJLEdBQUcsS0FBSyxLQUFLLGlCQUFpQixXQUFXLElBQUk7QUFDekcsY0FBTSxRQUFRLEtBQUssT0FBTyxJQUFJLFFBQVEsS0FBSyxJQUFJLE1BQU0sTUFBTSxJQUFJO0FBQy9ELGNBQU0sUUFBUSxLQUFLLGlCQUFpQixXQUFXLE9BQU8sSUFBSSxPQUFPLE9BQU8sSUFBSTtBQUM1RSxhQUFLLFVBQVUsVUFBVSxNQUFNLElBQUksTUFBTSxLQUFLLFFBQVEsS0FBSztBQUMzRCxhQUFLLFVBQVUsYUFBYSxJQUFJLElBQUksS0FBSyxJQUFJLElBQUksS0FBSyxDQUFDO0FBR3ZELGNBQU0sV0FBVyxLQUFLLFdBQVcsSUFBSSxNQUFNLElBQUksT0FBTyxTQUFTLElBQUk7QUFDbkUsYUFBSyxVQUFVLFVBQVUsR0FBRyxVQUFVLElBQUk7QUFDMUMsYUFBSyxVQUFVLFVBQVU7QUFDekIsYUFBSyxVQUFVLElBQUksSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLFFBQVEsQ0FBQyxHQUFHLFVBQVUsV0FBVyxJQUFJO0FBQzdFLGFBQUssVUFBVSxXQUFXO0FBQUEsTUFDNUI7QUFHQSxZQUFNLFFBQVEsS0FBSyxJQUFJO0FBQ3ZCLFlBQU0sWUFBWSxJQUFJO0FBQ3RCLFlBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsWUFBTSxVQUFVO0FBR2hCLFdBQUssVUFBVSxVQUFVLEdBQUcsUUFBUSxJQUFJO0FBQ3hDLFdBQUssVUFBVSxZQUFZLFFBQVEsT0FBTyxTQUFTLFdBQVcsS0FBSztBQUVuRSxZQUFNLFdBQVcsQ0FBQyxPQUFlLE9BQWUsYUFBcUIsY0FBc0I7QUFDekYsYUFBSyxVQUFVLFVBQVUsV0FBVyxPQUFPLEtBQUs7QUFDaEQsYUFBSyxVQUFVLFVBQVU7QUFDekIsaUJBQVMsSUFBSSxHQUFHLEtBQUssU0FBUyxLQUFLO0FBQ2pDLGdCQUFNLElBQUksSUFBSTtBQUNkLGdCQUFNLElBQUksU0FBUyxJQUFJO0FBQ3ZCLGdCQUFNLE1BQU0sS0FBSyxJQUFJLElBQUksS0FBSyxFQUFFO0FBQ2hDLGNBQUksVUFBVTtBQUVkLGNBQUksS0FBSyxjQUFjLEdBQUc7QUFFeEIsdUJBQ0csS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLFVBQVUsRUFBRSxJQUFJLEtBQ3RDLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxVQUFVLEVBQUUsSUFBSSxNQUN6QztBQUFBLFVBQ0osV0FBVyxLQUFLLGlCQUFpQixhQUFhO0FBRTVDLHVCQUNHLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxVQUFVLE1BQU0sV0FBVyxJQUFJLEtBQ3JELEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxVQUFVLEdBQUcsSUFBSSxLQUN4QyxLQUFLLElBQUksSUFBSSxLQUFLLEtBQUssVUFBVSxHQUFHLElBQUksS0FDMUM7QUFBQSxVQUNKLFdBQVcsS0FBSyxpQkFBaUIsY0FBYztBQUU3QyxrQkFBTSxRQUFRLEtBQUssSUFBSSxDQUFDLEtBQUssS0FBSyxJQUFJLE9BQU8sR0FBRyxDQUFDLENBQUM7QUFDbEQsc0JBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLFVBQVUsSUFBTSxXQUFXLElBQUksS0FBSztBQUFBLFVBQ3ZFLFdBQVcsS0FBSyxpQkFBaUIsZUFBZTtBQUU5QyxrQkFBTSxXQUFXLElBQUksS0FBSztBQUMxQixrQkFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxJQUFJLEtBQUssVUFBVSxNQUFNLFdBQVcsSUFBSTtBQUM3RSxrQkFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxVQUFVLEdBQUcsSUFBSSxLQUFLO0FBQzNELHVCQUFXLFFBQVEsU0FBUztBQUFBLFVBQzlCLE9BQU87QUFFTCxzQkFDRSxLQUFLLElBQUksSUFBSSxLQUFLLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxXQUFXLElBQUksS0FBSztBQUFBLFVBQ3hFO0FBRUEsZ0JBQU0sSUFBSSxRQUFRO0FBQ2xCLGNBQUksTUFBTSxFQUFHLE1BQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUFBLGNBQ2xDLE1BQUssVUFBVSxPQUFPLEdBQUcsQ0FBQztBQUFBLFFBQ2pDO0FBQ0EsYUFBSyxVQUFVLFdBQVc7QUFBQSxNQUM1QjtBQUdBLGVBQVMsUUFBUSxNQUFNLE1BQU0sQ0FBQztBQUM5QixlQUFTLFFBQVEsS0FBSyxHQUFHLEdBQUc7QUFDNUIsVUFBSSxLQUFLLGlCQUFpQixVQUFVO0FBQ2xDLGlCQUFTLFVBQVUsTUFBTSxLQUFLLElBQUksR0FBRztBQUFBLE1BQ3ZDO0FBR0EsZUFBUyxJQUFJLEtBQUssV0FBVyxTQUFTLEdBQUcsS0FBSyxHQUFHLEtBQUs7QUFDcEQsY0FBTSxJQUFJLEtBQUssV0FBVyxDQUFDO0FBQzNCLFVBQUUsVUFBVSxLQUFLO0FBQ2pCLFVBQUUsU0FBUyxLQUFLO0FBQ2hCLFlBQUksRUFBRSxTQUFTLEdBQUc7QUFDaEIsZUFBSyxXQUFXLE9BQU8sR0FBRyxDQUFDO0FBQzNCO0FBQUEsUUFDRjtBQUNBLGFBQUssVUFBVSxVQUFVLEdBQUcsRUFBRSxPQUFPLEVBQUUsS0FBSztBQUM1QyxhQUFLLFVBQVUsYUFBYSxJQUFJLElBQUksRUFBRSxNQUFNO0FBQUEsTUFDOUM7QUFFQSxVQUFJLEtBQUssaUJBQWlCLEdBQUc7QUFDM0IsY0FBTSxhQUFjLEtBQUssaUJBQWlCLE9BQVE7QUFDbEQsYUFBSyxVQUFVLFVBQVUsU0FBVSxVQUFVO0FBQzdDLGFBQUssVUFBVSxXQUFXLElBQUksSUFBSSxJQUFJLElBQUk7QUFBQSxNQUM1QztBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQVcsSUFBWSxJQUFrQjtBQUMvQyxVQUFJLENBQUMsS0FBSyxVQUFXO0FBQ3JCLFdBQUssVUFBVSxNQUFNO0FBQ3JCLFVBQUksS0FBSyxlQUFlLEVBQUc7QUFFM0IsWUFBTSxZQUFZLEtBQUssY0FBYztBQUNyQyxZQUFNLElBQUksS0FBSyxhQUFhO0FBRzVCLFdBQUssVUFBVSxVQUFVLEtBQUssVUFBVSxPQUFPLFNBQVM7QUFDeEQsV0FBSyxVQUFVLGFBQWEsS0FBSyxJQUFJLFdBQVcsS0FBSyxHQUFHLElBQUksSUFBSTtBQUNoRSxXQUFLLFVBQVUsVUFBVSxLQUFLLFNBQVUsT0FBTyxTQUFTO0FBQ3hELFdBQUssVUFBVSxhQUFhLEtBQUssSUFBSSxXQUFXLEtBQUssR0FBRyxJQUFJLElBQUk7QUFHaEUsZUFBUyxJQUFJLEdBQUcsSUFBSSxJQUFJLEtBQUs7QUFDM0IsY0FBTSxPQUFPLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxJQUFJLElBQUk7QUFDbkQsY0FBTSxPQUFPLE9BQU8sSUFBSTtBQUN4QixjQUFNLFdBQVcsS0FBSyxLQUFLLEtBQUssSUFBSSxHQUFHLElBQUksSUFBSSxPQUFPLElBQUksQ0FBQyxJQUFJO0FBQy9ELGNBQU0sT0FBTyxZQUFZLE9BQU8sT0FBTyxLQUFLLElBQUksS0FBSyxJQUFJLEtBQUssVUFBVSxLQUFLLENBQUMsQ0FBQztBQUMvRSxjQUFNLE9BQU8sSUFBSyxJQUFJLElBQUs7QUFDM0IsY0FBTSxPQUFPLEtBQUssT0FBTyxNQUFNLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxJQUFJLENBQUMsSUFBSTtBQUN0RSxjQUFNLE1BQU0sSUFBSSxNQUFNLElBQUksV0FBVyxJQUFJLE1BQU0sSUFBSSxXQUFXO0FBQzlELGFBQUssVUFBVSxVQUFVLEtBQUssT0FBTyxTQUFTO0FBQzlDLGFBQUssVUFBVSxTQUFTLE1BQU0sS0FBSyxNQUFNLE1BQU0sSUFBSTtBQUFBLE1BQ3JEO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ3BZTyxNQUFNLGdCQUF3RjtBQUFBLElBQ25HLE1BQU0sRUFBRSxPQUFPLGVBQWUsT0FBTyxRQUFRLE1BQU0sU0FBSTtBQUFBLElBQ3ZELFFBQVEsRUFBRSxPQUFPLHVCQUF1QixPQUFPLFVBQVUsTUFBTSxTQUFJO0FBQUEsSUFDbkUsUUFBUSxFQUFFLE9BQU8sbUJBQW1CLE9BQU8sU0FBUyxNQUFNLFNBQUk7QUFBQSxJQUM5RCxTQUFTLEVBQUUsT0FBTyxnQkFBZ0IsT0FBTyxXQUFXLE1BQU0sU0FBSTtBQUFBLEVBQ2hFO0FBRU8sTUFBTSxVQUEyQjtBQUFBLElBQ3RDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixTQUFTO0FBQUEsTUFDVCxnQkFBZ0I7QUFBQSxNQUNoQixXQUFXO0FBQUEsTUFDWCxvQkFBb0IsQ0FBQyxRQUFRLFVBQVUsUUFBUTtBQUFBLE1BQy9DLFNBQVM7QUFBQSxRQUNQO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLFlBQVk7QUFBQSxRQUNkO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBQUEsTUFDQSxZQUFZLENBQUMsUUFBUTtBQUNuQixjQUFNLFFBQWtCLENBQUM7QUFDekIsWUFBSSxJQUFJLElBQUksV0FBVyxFQUFHLE9BQU0sS0FBSyxnREFBZ0Q7QUFBQSxZQUNoRixPQUFNLEtBQUssZ0JBQWdCO0FBQ2hDLFlBQUksSUFBSSxJQUFJLFdBQVcsRUFBRyxPQUFNLEtBQUssMkJBQTJCO0FBQ2hFLFlBQUksSUFBSSxJQUFJLFNBQVMsRUFBRyxPQUFNLEtBQUssdUJBQXVCO0FBQzFELGVBQU8sTUFBTSxLQUFLLEdBQUcsS0FBSyxJQUFJLElBQUksV0FBVyxJQUFJLE1BQU07QUFBQSxNQUN6RDtBQUFBLE1BQ0EsZUFDRTtBQUFBLE1BQ0YsbUJBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osU0FBUztBQUFBLE1BQ1QsZ0JBQWdCO0FBQUEsTUFDaEIsV0FBVztBQUFBLE1BQ1gsb0JBQW9CLENBQUMsV0FBVyxRQUFRLFFBQVE7QUFBQSxNQUNoRCxTQUFTO0FBQUEsUUFDUDtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLFlBQVk7QUFBQSxRQUNkO0FBQUEsTUFDRjtBQUFBLE1BQ0EsWUFBWSxDQUFDLFFBQVE7QUFDbkIsWUFBSSxDQUFDLElBQUksSUFBSSxZQUFZLEtBQUssQ0FBQyxJQUFJLElBQUksV0FBVyxLQUFLLENBQUMsSUFBSSxJQUFJLFNBQVMsR0FBRztBQUMxRSxpQkFBTztBQUFBLFFBQ1Q7QUFDQSxjQUFNLE9BQU8sSUFBSSxJQUFJLFlBQVksSUFBSSxZQUFZO0FBQ2pELGNBQU0sT0FBTyxJQUFJLElBQUksV0FBVyxJQUFJLGlEQUFpRDtBQUNyRixjQUFNLE9BQU8sSUFBSSxJQUFJLFNBQVMsSUFBSSxpQ0FBNEI7QUFDOUQsZUFBTyxHQUFHLElBQUksR0FBRyxJQUFJLEdBQUcsSUFBSTtBQUFBLE1BQzlCO0FBQUEsTUFDQSxlQUNFO0FBQUEsTUFDRixtQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixTQUFTO0FBQUEsTUFDVCxnQkFBZ0I7QUFBQSxNQUNoQixXQUFXO0FBQUEsTUFDWCxvQkFBb0IsQ0FBQyxVQUFVLFFBQVEsUUFBUTtBQUFBLE1BQy9DLFNBQVM7QUFBQSxRQUNQO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLFlBQVk7QUFBQSxRQUNkO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBQUEsTUFDQSxZQUFZLENBQUMsUUFBUTtBQUNuQixjQUFNLFFBQWtCLENBQUM7QUFDekIsWUFBSSxJQUFJLElBQUksV0FBVyxFQUFHLE9BQU0sS0FBSyw2REFBNkQ7QUFBQSxZQUM3RixPQUFNLEtBQUssY0FBYztBQUM5QixZQUFJLElBQUksSUFBSSxXQUFXLEVBQUcsT0FBTSxLQUFLLG1DQUFtQztBQUN4RSxZQUFJLElBQUksSUFBSSxTQUFTLEVBQUcsT0FBTSxLQUFLLHVCQUF1QjtBQUMxRCxlQUFPLE1BQU0sS0FBSyxHQUFHLEtBQUssSUFBSSxJQUFJLFdBQVcsSUFBSSxNQUFNO0FBQUEsTUFDekQ7QUFBQSxNQUNBLGVBQ0U7QUFBQSxNQUNGLG1CQUNFO0FBQUEsSUFDSjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFNBQVM7QUFBQSxNQUNULGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxNQUNYLG9CQUFvQixDQUFDLFdBQVcsVUFBVSxRQUFRO0FBQUEsTUFDbEQsU0FBUztBQUFBLFFBQ1A7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLFlBQVk7QUFBQSxRQUNkO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxZQUFZO0FBQUEsUUFDZDtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFlBQVksQ0FBQyxRQUFRO0FBQ25CLFlBQUksQ0FBQyxJQUFJLElBQUksWUFBWSxLQUFLLENBQUMsSUFBSSxJQUFJLFdBQVcsS0FBSyxDQUFDLElBQUksSUFBSSxXQUFXLEdBQUc7QUFDNUUsaUJBQU87QUFBQSxRQUNUO0FBQ0EsY0FBTSxPQUFPLElBQUksSUFBSSxZQUFZLElBQUksYUFBYTtBQUNsRCxjQUFNLE9BQU8sSUFBSSxJQUFJLFdBQVcsSUFBSSwwREFBMEQ7QUFDOUYsY0FBTSxNQUFNLElBQUksSUFBSSxXQUFXLElBQUksOENBQXlDO0FBQzVFLGVBQU8sR0FBRyxJQUFJLEdBQUcsSUFBSSxHQUFHLEdBQUc7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsZUFDRTtBQUFBLE1BQ0YsbUJBQ0U7QUFBQSxJQUNKO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osU0FBUztBQUFBLE1BQ1QsZ0JBQWdCO0FBQUEsTUFDaEIsV0FBVztBQUFBLE1BQ1gsb0JBQW9CLENBQUMsUUFBUSxVQUFVLFFBQVE7QUFBQSxNQUMvQyxTQUFTO0FBQUEsUUFDUDtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLFlBQVk7QUFBQSxRQUNkO0FBQUEsTUFDRjtBQUFBLE1BQ0EsWUFBWSxDQUFDLFFBQVE7QUFDbkIsY0FBTSxRQUFrQixDQUFDO0FBQ3pCLFlBQUksSUFBSSxJQUFJLFdBQVcsRUFBRyxPQUFNLEtBQUssaURBQWlEO0FBQUEsWUFDakYsT0FBTSxLQUFLLGNBQWM7QUFDOUIsWUFBSSxJQUFJLElBQUksV0FBVyxFQUFHLE9BQU0sS0FBSyw4QkFBOEI7QUFDbkUsWUFBSSxJQUFJLElBQUksU0FBUyxFQUFHLE9BQU0sS0FBSyxvQ0FBK0I7QUFDbEUsZUFBTyxNQUFNLEtBQUssR0FBRyxLQUFLLElBQUksSUFBSSxXQUFXLElBQUksTUFBTTtBQUFBLE1BQ3pEO0FBQUEsTUFDQSxlQUNFO0FBQUEsTUFDRixtQkFDRTtBQUFBLElBQ0o7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixTQUFTO0FBQUEsTUFDVCxnQkFBZ0I7QUFBQSxNQUNoQixXQUFXO0FBQUEsTUFDWCxvQkFBb0IsQ0FBQyxVQUFVLFFBQVEsUUFBUTtBQUFBLE1BQy9DLFNBQVM7QUFBQSxRQUNQO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsUUFDYjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxRQUNiO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFFBQ2I7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixVQUFVO0FBQUEsVUFDVixPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixXQUFXO0FBQUEsVUFDWCxZQUFZO0FBQUEsUUFDZDtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLFVBQVU7QUFBQSxVQUNWLE9BQU87QUFBQSxVQUNQLFVBQVU7QUFBQSxVQUNWLFdBQVc7QUFBQSxVQUNYLFlBQVk7QUFBQSxRQUNkO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsVUFBVTtBQUFBLFVBQ1YsV0FBVztBQUFBLFVBQ1gsWUFBWTtBQUFBLFFBQ2Q7QUFBQSxNQUNGO0FBQUEsTUFDQSxZQUFZLENBQUMsUUFBUTtBQUNuQixjQUFNLFFBQWtCLENBQUM7QUFDekIsWUFBSSxJQUFJLElBQUksV0FBVyxFQUFHLE9BQU0sS0FBSyxtREFBbUQ7QUFBQSxZQUNuRixPQUFNLEtBQUssV0FBVztBQUMzQixZQUFJLElBQUksSUFBSSxXQUFXLEVBQUcsT0FBTSxLQUFLLCtCQUErQjtBQUNwRSxZQUFJLElBQUksSUFBSSxTQUFTLEVBQUcsT0FBTSxLQUFLLDJCQUEyQjtBQUM5RCxlQUFPLE1BQU0sS0FBSyxHQUFHLEtBQUssSUFBSSxJQUFJLFdBQVcsSUFBSSxNQUFNO0FBQUEsTUFDekQ7QUFBQSxNQUNBLGVBQ0U7QUFBQSxNQUNGLG1CQUNFO0FBQUEsSUFDSjtBQUFBLEVBQ0Y7QUFNTyxXQUFTLGNBQWMsUUFBdUIsV0FBdUM7QUFDMUYsVUFBTSxnQkFBZ0IsT0FBTyxRQUFRLE9BQU8sQ0FBQyxNQUFNLEVBQUUsYUFBYSxVQUFVLElBQUksRUFBRSxFQUFFLENBQUM7QUFDckYsVUFBTSxRQUFRLGNBQWM7QUFDNUIsVUFBTSxZQUFZLGNBQWMsS0FBSyxDQUFDLE1BQU0sRUFBRSxhQUFhLFFBQVE7QUFDbkUsVUFBTSxhQUFhLGNBQWMsS0FBSyxDQUFDLE1BQU0sRUFBRSxhQUFhLFNBQVM7QUFFckUsUUFBSSxRQUFRO0FBQ1osUUFBSSxjQUFjLE9BQU8sY0FBYyxjQUFjLEtBQUs7QUFDMUQsUUFBSSxZQUFZLE9BQU8sY0FBYyxjQUFjLEtBQUs7QUFFeEQsUUFBSSxVQUFVLEdBQUc7QUFDZixjQUFRO0FBQ1Isb0JBQWMsT0FBTyxjQUFjLGNBQWMsS0FBSztBQUN0RCxrQkFBWSxPQUFPLGNBQWMsY0FBZSxZQUFZLEtBQUssS0FBTyxhQUFhLEtBQUs7QUFBQSxJQUM1RixXQUFXLFVBQVUsR0FBRztBQUN0QixjQUFRO0FBQ1Isb0JBQWMsT0FBTyxjQUFjLGNBQWMsS0FBSztBQUN0RCxrQkFBWSxPQUFPLGNBQWMsY0FBZSxZQUFZLEtBQUssS0FBTyxhQUFhLEtBQUs7QUFBQSxJQUM1RixXQUFXLFNBQVMsR0FBRztBQUNyQixjQUFRO0FBQ1Isb0JBQWM7QUFDZCxrQkFBWTtBQUFBLElBQ2Q7QUFFQSxRQUFJO0FBQ0osUUFBSSxTQUFTLEdBQUc7QUFDZCxxQkFBZTtBQUFBLElBQ2pCLFdBQVcsVUFBVSxHQUFHO0FBQ3RCLHFCQUFlLE9BQU87QUFBQSxJQUN4QixPQUFPO0FBQ0wscUJBQWU7QUFBQSxJQUNqQjtBQUVBLFVBQU0sYUFDSixTQUFTLElBQ0wsR0FBRyxLQUFLLHlCQUNSLFVBQVUsSUFDVixHQUFHLEtBQUssVUFBTyxPQUFPLGNBQWMsY0FBYyxnQkFBZ0IsU0FBUyxLQUMzRSxHQUFHLEtBQUssc0JBQW1CLEtBQUs7QUFFdEMsVUFBTSxhQUNKLGNBQWMsS0FDVixHQUFHLFdBQVcsK0JBQ2QsY0FBYyxLQUNkLEdBQUcsV0FBVyw0QkFDZCxTQUFTLElBQ1QsR0FBRyxXQUFXLG9DQUNkLEdBQUcsV0FBVztBQUVwQixVQUFNLFlBQ0osYUFBYSxLQUNULEdBQUcsU0FBUyxpQ0FDWixZQUFZLEtBQ1osR0FBRyxTQUFTLGtDQUNaLEdBQUcsU0FBUztBQUVsQixXQUFPO0FBQUEsTUFDTDtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUMxZE8sTUFBTSxnQkFBTixNQUFvQjtBQUFBLElBc0R6QixZQUNVLE9BQ0EsT0FDUjtBQUZRO0FBQ0E7QUFFUixXQUFLLFdBQVc7QUFDaEIsV0FBSyxjQUFjO0FBQUEsSUFDckI7QUFBQSxJQUxVO0FBQUEsSUFDQTtBQUFBLElBdkRGLFNBQTJDO0FBQUEsSUFDM0MsY0FBYztBQUFBLElBQ2QsUUFBUTtBQUFBLElBQ1IsV0FBVztBQUFBLElBQ1gsZ0JBQWdCO0FBQUEsSUFDaEIsa0JBQWtCO0FBQUEsSUFDbEIsa0JBQWtCLG9CQUFJLElBQVk7QUFBQSxJQUNsQyxXQUFXO0FBQUEsSUFDWCxrQkFBMkQsQ0FBQztBQUFBLElBQzVELGNBQTZCO0FBQUEsSUFDN0Isa0JBQWlDO0FBQUE7QUFBQSxJQUdqQyxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsV0FBVyxTQUFTLGVBQWUsV0FBVztBQUFBLElBQzlDLFNBQVMsU0FBUyxlQUFlLFNBQVM7QUFBQSxJQUMxQyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBQ2hELFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFBQSxJQUU1QyxlQUFlLFNBQVMsZUFBZSxrQkFBa0I7QUFBQSxJQUN6RCxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQUEsSUFDbEQsZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFBQSxJQUN4RCxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUFBLElBQ3hELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUFBLElBRWhELGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFBQSxJQUN0RCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFBQSxJQUM5QyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBRTVDLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQUEsSUFDOUMsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGNBQWMsU0FBUyxlQUFlLGNBQWM7QUFBQSxJQUNwRCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFDaEQsVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUFBLElBRTVDLGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBQUEsSUFDMUQsY0FBYyxTQUFTLGVBQWUsY0FBYztBQUFBLElBQ3BELFlBQVksU0FBUyxlQUFlLFlBQVk7QUFBQSxJQUNoRCxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQUEsSUFDdEQsYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUFBLElBQ2xELGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFBQSxJQUNsRCxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQUEsSUFVeEQsSUFBWSxnQkFBK0I7QUFDekMsYUFBTyxRQUFRLEtBQUssSUFBSSxLQUFLLGFBQWEsUUFBUSxTQUFTLENBQUMsQ0FBQztBQUFBLElBQy9EO0FBQUEsSUFFUSxhQUFtQjtBQUN6QixXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxhQUFLLFVBQVU7QUFBQSxNQUNqQixDQUFDO0FBRUQsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsYUFBSyxNQUFNLFlBQVk7QUFDdkIsYUFBSyxXQUFXO0FBQUEsTUFDbEIsQ0FBQztBQUVELFdBQUssVUFBVSxpQkFBaUIsU0FBUyxNQUFNO0FBQzdDLGFBQUssTUFBTSxZQUFZO0FBQ3ZCLGFBQUssWUFBWTtBQUFBLE1BQ25CLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxhQUFLLE1BQU0sV0FBVztBQUN0QixhQUFLLGNBQWM7QUFBQSxNQUNyQixDQUFDO0FBR0QsV0FBSyxhQUFhLGlCQUFpQixZQUFZLENBQUMsTUFBTTtBQUNwRCxVQUFFLGVBQWU7QUFDakIsYUFBSyxhQUFhLFVBQVUsSUFBSSxXQUFXO0FBQUEsTUFDN0MsQ0FBQztBQUNELFdBQUssYUFBYSxpQkFBaUIsYUFBYSxNQUFNO0FBQ3BELGFBQUssYUFBYSxVQUFVLE9BQU8sV0FBVztBQUFBLE1BQ2hELENBQUM7QUFDRCxXQUFLLGFBQWEsaUJBQWlCLFFBQVEsQ0FBQyxNQUFNO0FBQ2hELFVBQUUsZUFBZTtBQUNqQixhQUFLLGFBQWEsVUFBVSxPQUFPLFdBQVc7QUFDOUMsY0FBTSxLQUFLLEVBQUUsY0FBYyxRQUFRLFlBQVksS0FBSyxLQUFLO0FBQ3pELFlBQUksR0FBSSxNQUFLLFlBQVksRUFBRTtBQUMzQixhQUFLLGtCQUFrQjtBQUFBLE1BQ3pCLENBQUM7QUFHRCxhQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxZQUFJLEVBQUUsUUFBUSxPQUFPLEVBQUUsUUFBUSxLQUFLO0FBQ2xDLGVBQUssTUFBTSxXQUFXO0FBQ3RCLGVBQUssY0FBYztBQUNuQjtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssV0FBVyxZQUFZLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxNQUFNO0FBQ25FLFlBQUUsZUFBZTtBQUNqQixlQUFLLFVBQVU7QUFDZjtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssV0FBVyxXQUFXO0FBQzdCLGNBQUksS0FBSyxhQUFhLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxNQUFNO0FBQ3pELGNBQUUsZUFBZTtBQUNqQixpQkFBSyxNQUFNLFlBQVk7QUFDdkIsaUJBQUssV0FBVztBQUNoQjtBQUFBLFVBQ0Y7QUFDQSxnQkFBTSxNQUFNLE9BQU8sRUFBRSxHQUFHO0FBQ3hCLGNBQUksT0FBTyxLQUFLLE9BQU8sS0FBSyxDQUFDLEtBQUssVUFBVTtBQUMxQyxrQkFBTSxRQUFRLEtBQUssV0FBVyxpQkFBb0MsY0FBYztBQUNoRixrQkFBTSxPQUFPLE1BQU0sTUFBTSxDQUFDO0FBQzFCLGdCQUFJLFFBQVEsQ0FBQyxLQUFLLFVBQVUsU0FBUyxNQUFNLEdBQUc7QUFDNUMsb0JBQU0sS0FBSyxLQUFLLFFBQVE7QUFDeEIsa0JBQUksR0FBSSxNQUFLLFlBQVksRUFBRTtBQUFBLFlBQzdCO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFDQSxZQUFJLEtBQUssV0FBVyxlQUFlLEVBQUUsUUFBUSxXQUFXLEVBQUUsUUFBUSxNQUFNO0FBQ3RFLFlBQUUsZUFBZTtBQUNqQixlQUFLLE1BQU0sWUFBWTtBQUN2QixlQUFLLFlBQVk7QUFBQSxRQUNuQjtBQUFBLE1BQ0YsQ0FBQztBQUdELGFBQU8saUJBQWlCLFVBQVUsTUFBTTtBQUN0Qyw4QkFBc0IsTUFBTTtBQUMxQixlQUFLLE1BQU0sWUFBWSxLQUFLLE1BQU0sTUFBTSxPQUFPLEtBQUssTUFBTSxNQUFNLE1BQU07QUFBQSxRQUN4RSxDQUFDO0FBQUEsTUFDSCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLFlBQU0sUUFBUSxLQUFLLE1BQU0sUUFBUTtBQUNqQyxXQUFLLFFBQVEsY0FBYyxRQUFRLG9CQUFhO0FBQUEsSUFDbEQ7QUFBQSxJQUVBLFlBQWtCO0FBQ2hCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsV0FBSyxNQUFNLGtCQUFrQjtBQUM3QixXQUFLLE1BQU0sWUFBWTtBQUV2QixXQUFLLFNBQVM7QUFDZCxXQUFLLGNBQWM7QUFDbkIsV0FBSyxRQUFRO0FBQ2IsV0FBSyxXQUFXO0FBQ2hCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssa0JBQWtCO0FBQ3ZCLFdBQUssa0JBQWtCLENBQUM7QUFFeEIsV0FBSyxhQUFhLFVBQVUsSUFBSSxRQUFRO0FBQ3hDLFdBQUssZUFBZSxVQUFVLE9BQU8sU0FBUztBQUM5QyxXQUFLLE9BQU8sVUFBVSxJQUFJLFNBQVM7QUFDbkMsV0FBSyxTQUFTLFVBQVUsSUFBSSxTQUFTO0FBRXJDLFdBQUssV0FBVyxDQUFDO0FBRWpCLDRCQUFzQixNQUFNO0FBQzFCLGFBQUssTUFBTSxpQkFBaUIsSUFBSTtBQUFBLE1BQ2xDLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxjQUFvQjtBQUNsQixXQUFLLFNBQVM7QUFDZCxXQUFLLFVBQVU7QUFBQSxJQUNqQjtBQUFBLElBRVEsV0FBVyxPQUFxQjtBQUN0QyxXQUFLLGNBQWM7QUFDbkIsV0FBSyxnQkFBZ0IsTUFBTTtBQUMzQixXQUFLLFdBQVc7QUFDaEIsV0FBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQzVDLFdBQUssVUFBVTtBQUVmLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFdBQUssWUFBWSxjQUFjLEdBQUcsUUFBUSxDQUFDLE1BQU0sUUFBUSxNQUFNO0FBQy9ELFdBQUssV0FBVyxjQUFjLE9BQU87QUFDckMsV0FBSyxlQUFlO0FBRXBCLFdBQUssWUFBWSxVQUFVLE9BQU8sU0FBUztBQUMzQyxXQUFLLFdBQVcsTUFBTSxVQUFVO0FBQ2hDLFdBQUssVUFBVSxjQUFjO0FBQzdCLFlBQU0sV0FBVyxPQUFPLFdBQVcsbUJBQW1CLEVBQUU7QUFDeEQsV0FBSyxTQUFTLGNBQWMsV0FBVyw4QkFBOEI7QUFFckUsV0FBSyxpQkFBaUIsTUFBTTtBQUM1QixXQUFLLGdCQUFnQjtBQUFBLElBQ3ZCO0FBQUEsSUFFUSxpQkFBaUIsUUFBNkI7QUFDcEQsV0FBSyxXQUFXLFlBQVk7QUFHNUIsWUFBTSxVQUFVLENBQUMsR0FBRyxPQUFPLE9BQU87QUFDbEMsWUFBTSxZQUFZLENBQUMsR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFDbkMsWUFBTSxXQUFXLFVBQ2QsSUFBSSxDQUFDLE1BQU0sU0FBUyxJQUFJLEtBQUssZUFBZSxRQUFRLE1BQU0sQ0FBQyxFQUMzRCxPQUFPLENBQUMsR0FBRyxLQUFLLFFBQVEsSUFBSSxRQUFRLENBQUMsTUFBTSxHQUFHO0FBQ2pELGlCQUFXLEtBQUssU0FBUztBQUN2QixZQUFJLENBQUMsU0FBUyxTQUFTLENBQUMsRUFBRyxVQUFTLEtBQUssQ0FBQztBQUFBLE1BQzVDO0FBRUEsaUJBQVcsVUFBVSxVQUFVO0FBQzdCLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxZQUFZO0FBQ2hCLFlBQUksUUFBUSxXQUFXLE9BQU87QUFFOUIsY0FBTSxPQUFPLGNBQWMsT0FBTyxRQUFRO0FBQzFDLFlBQUksWUFBWTtBQUFBLGdDQUNVLE9BQU8sUUFBUSxLQUFLLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSztBQUFBLG1DQUN4QyxPQUFPLEtBQUs7QUFBQTtBQUd6QyxZQUFJLGlCQUFpQixTQUFTLE1BQU07QUFDbEMsZUFBSyxZQUFZLE9BQU8sRUFBRTtBQUFBLFFBQzVCLENBQUM7QUFFRCxZQUFJLGlCQUFpQixhQUFhLENBQUMsTUFBTTtBQUN2QyxlQUFLLGtCQUFrQixPQUFPO0FBQzlCLFlBQUUsY0FBYyxRQUFRLGNBQWMsT0FBTyxFQUFFO0FBQUEsUUFDakQsQ0FBQztBQUVELFlBQUksaUJBQWlCLFdBQVcsTUFBTTtBQUNwQyxlQUFLLGtCQUFrQjtBQUN2QixlQUFLLGFBQWEsVUFBVSxPQUFPLFdBQVc7QUFBQSxRQUNoRCxDQUFDO0FBRUQsYUFBSyxXQUFXLFlBQVksR0FBRztBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUFBLElBRUEsWUFBWSxVQUEyQjtBQUNyQyxVQUFJLEtBQUssV0FBVyxhQUFhLEtBQUssU0FBVSxRQUFPO0FBQ3ZELFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFlBQU0sU0FBUyxPQUFPLFFBQVEsS0FBSyxDQUFDLE1BQU0sRUFBRSxPQUFPLFFBQVE7QUFDM0QsVUFBSSxDQUFDLE9BQVEsUUFBTztBQUNwQixVQUFJLEtBQUssZ0JBQWdCLElBQUksT0FBTyxFQUFFLEVBQUcsUUFBTztBQUVoRCxXQUFLLGlCQUFpQjtBQUV0QixVQUFJLENBQUMsT0FBTyxXQUFXO0FBRXJCLGFBQUssWUFBWTtBQUNqQixhQUFLLE1BQU0sZUFBZTtBQUMxQixhQUFLLE1BQU0sa0JBQWtCO0FBQzdCLGtCQUFVLFVBQVUsRUFBRTtBQUV0QixhQUFLLGNBQWMsVUFBVSxPQUFPLFFBQVE7QUFDNUMsYUFBSyxLQUFLLGNBQWM7QUFDeEIsYUFBSyxjQUFjLFVBQVUsSUFBSSxRQUFRO0FBQ3pDLGVBQU8sV0FBVyxNQUFNO0FBQ3RCLGVBQUssY0FBYyxVQUFVLE9BQU8sUUFBUTtBQUFBLFFBQzlDLEdBQUcsR0FBRztBQUVOLGNBQU1DLFFBQU8sS0FBSyxXQUFXLGNBQTJCLG9CQUFvQixPQUFPLEVBQUUsSUFBSTtBQUN6RixZQUFJQSxPQUFNO0FBQ1IsVUFBQUEsTUFBSyxVQUFVLE9BQU8sVUFBVTtBQUNoQyxlQUFLQSxNQUFLO0FBQ1YsVUFBQUEsTUFBSyxVQUFVLElBQUksVUFBVTtBQUM3QixpQkFBTyxXQUFXLE1BQU07QUFDdEIsWUFBQUEsTUFBSyxVQUFVLE9BQU8sVUFBVTtBQUFBLFVBQ2xDLEdBQUcsR0FBRztBQUFBLFFBQ1I7QUFFQSxhQUFLO0FBQUEsVUFDSCxPQUFPLGNBQWM7QUFBQSxVQUNyQjtBQUFBLFFBQ0Y7QUFDQSxhQUFLLGVBQWU7QUFDcEIsZUFBTztBQUFBLE1BQ1Q7QUFHQSxXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGdCQUFnQixJQUFJLE9BQU8sRUFBRTtBQUNsQyxXQUFLLFNBQVM7QUFDZCxXQUFLLE1BQU0sY0FBYztBQUN6QixnQkFBVSxVQUFVLEVBQUU7QUFFdEIsWUFBTSxPQUFPLEtBQUssV0FBVyxjQUEyQixvQkFBb0IsT0FBTyxFQUFFLElBQUk7QUFDekYsWUFBTSxVQUFVLElBQUksTUFBTTtBQUUxQixZQUFNLFNBQVMsY0FBYyxRQUFRLEtBQUssZUFBZTtBQUN6RCxVQUFJLE9BQU8saUJBQWlCLFVBQVU7QUFDcEMsYUFBSyxhQUFhLE1BQU07QUFBQSxNQUMxQixPQUFPO0FBQ0wsYUFBSztBQUFBLFVBQ0gsb0JBQW9CLGNBQWMsT0FBTyxRQUFRLEVBQUUsS0FBSyxnQkFBZ0IsSUFBSSxLQUFLLGdCQUFnQixJQUFJLGVBQWUsSUFBSSxLQUFLLGdCQUFnQixTQUFTLElBQUksS0FBSyxHQUFHO0FBQUEsVUFDbEs7QUFBQSxRQUNGO0FBQ0EsYUFBSyxnQkFBZ0I7QUFBQSxNQUN2QjtBQUVBLFdBQUssZUFBZTtBQUNwQixhQUFPO0FBQUEsSUFDVDtBQUFBLElBRVEsb0JBQW9CLFVBQXdCO0FBQ2xELFVBQUksS0FBSyxZQUFZLENBQUMsS0FBSyxnQkFBZ0IsSUFBSSxRQUFRLEVBQUc7QUFDMUQsV0FBSyxnQkFBZ0IsT0FBTyxRQUFRO0FBQ3BDLFdBQUssUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLFFBQVEsR0FBRztBQUN6QyxXQUFLLE1BQU0sYUFBYTtBQUV4QixZQUFNLE9BQU8sS0FBSyxXQUFXLGNBQTJCLG9CQUFvQixRQUFRLElBQUk7QUFDeEYsWUFBTSxVQUFVLE9BQU8sTUFBTTtBQUU3QixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLGVBQWU7QUFBQSxJQUN0QjtBQUFBLElBRVEsYUFBYSxRQUE2QjtBQUNoRCxXQUFLLFdBQVc7QUFDaEIsV0FBSyxjQUFjLFVBQVUsT0FBTyxRQUFRO0FBQzVDLFlBQU0sUUFBUSxLQUFLLGFBQWEsSUFBSSxNQUFNO0FBQzFDLFdBQUssU0FBUztBQUNkLFdBQUssZ0JBQWdCLEtBQUs7QUFBQSxRQUN4QixTQUFTLE9BQU87QUFBQSxRQUNoQixVQUFVLE9BQU87QUFBQSxNQUNuQixDQUFDO0FBRUQsV0FBSyxNQUFNLFdBQVc7QUFDdEIsV0FBSyxNQUFNLG1CQUFtQjtBQUM5QixXQUFLLFVBQVU7QUFFZixXQUFLLGdCQUFnQjtBQUVyQixXQUFLLFdBQVcsTUFBTSxVQUFVO0FBQ2hDLFdBQUssVUFBVSxjQUFjO0FBQzdCLFdBQUssU0FBUyxjQUFjLElBQUksS0FBSztBQUNyQyxXQUFLLFVBQVUsY0FBYyxPQUFPO0FBQ3BDLFdBQUssUUFBUSxjQUNYLEtBQUssY0FBYyxLQUFLLFFBQVEsU0FBUyxpQ0FBNEI7QUFDdkUsV0FBSyxZQUFZLFVBQVUsSUFBSSxTQUFTO0FBQUEsSUFDMUM7QUFBQSxJQUVBLGFBQW1CO0FBQ2pCLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsVUFBSSxLQUFLLGNBQWMsS0FBSyxRQUFRLFFBQVE7QUFDMUMsYUFBSyxZQUFZO0FBQUEsTUFDbkIsT0FBTztBQUNMLGFBQUssV0FBVyxLQUFLLGNBQWMsQ0FBQztBQUFBLE1BQ3RDO0FBQUEsSUFDRjtBQUFBLElBRVEsY0FBb0I7QUFDMUIsV0FBSyxTQUFTO0FBQ2QsWUFBTSxXQUFXLEtBQUssWUFBWTtBQUNsQyxZQUFNLE9BQU8sS0FBSyxRQUFRLFFBQVE7QUFFbEMsV0FBSyxZQUFZLGNBQWM7QUFDL0IsV0FBSyxVQUFVLGNBQWMsT0FBTyxLQUFLLEtBQUs7QUFDOUMsV0FBSyxhQUFhLGNBQWMsR0FBRyxRQUFRO0FBQzNDLFdBQUssV0FBVyxjQUFjLEdBQUcsS0FBSyxnQkFBZ0IsTUFBTSxNQUFNLFFBQVEsTUFBTTtBQUVoRixXQUFLLFdBQVcsWUFBWSxLQUFLLGdCQUM5QjtBQUFBLFFBQ0MsQ0FBQyxNQUFNLE1BQU07QUFBQTtBQUFBLG9CQUVELElBQUksQ0FBQyxLQUFLLEtBQUssT0FBTztBQUFBLG9CQUMzQixLQUFLLFFBQVE7QUFBQTtBQUFBO0FBQUEsTUFHdEIsRUFDQyxLQUFLLEVBQUU7QUFFVixXQUFLLGVBQWUsVUFBVSxJQUFJLFNBQVM7QUFBQSxJQUM3QztBQUFBLElBRVEsa0JBQXdCO0FBQzlCLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFlBQU0sU0FBUyxjQUFjLFFBQVEsS0FBSyxlQUFlO0FBR3pELFdBQUssTUFBTSxvQkFBb0IsT0FBTyxjQUFjLE9BQU8sS0FBSztBQUdoRSxXQUFLLFdBQVcsWUFBWTtBQUM1QixVQUFJLE9BQU8saUJBQWlCLGFBQWE7QUFDdkMsYUFBSyxXQUFXLFVBQVUsSUFBSSxPQUFPO0FBQ3JDLGFBQUssV0FBVyxjQUFjO0FBQUEsTUFDaEMsV0FBVyxPQUFPLGlCQUFpQixjQUFjO0FBQy9DLGFBQUssV0FBVyxVQUFVLElBQUksUUFBUTtBQUN0QyxhQUFLLFdBQVcsY0FBYztBQUFBLE1BQ2hDLFdBQVcsT0FBTyxpQkFBaUIsZUFBZTtBQUNoRCxhQUFLLFdBQVcsVUFBVSxJQUFJLGFBQWE7QUFDM0MsYUFBSyxXQUFXLGNBQWMsb0JBQWlCLEtBQUssZ0JBQWdCLElBQUk7QUFBQSxNQUMxRSxPQUFPO0FBQ0wsYUFBSyxXQUFXLFVBQVUsSUFBSSxRQUFRO0FBQ3RDLGFBQUssV0FBVyxjQUFjO0FBQUEsTUFDaEM7QUFHQSxXQUFLLGNBQWMsVUFBVSxPQUFPLFVBQVUsT0FBTyxpQkFBaUIsUUFBUTtBQUM5RSxXQUFLLGNBQWMsY0FDakIsT0FBTyxpQkFBaUIsV0FDcEIsNkJBQ0EsS0FBSyxnQkFBZ0IsU0FBUyxJQUM5QixvQkFDQTtBQUVOLFlBQU0sZ0JBQ0osT0FBTyxpQkFBaUIsV0FDcEIsT0FBTyxnQkFDUCxLQUFLLGdCQUFnQixTQUFTLElBQzlCLE9BQU8saUJBQ1AsT0FBTyxXQUFXLEtBQUssZUFBZTtBQUU1QyxXQUFLLGFBQWEsY0FBYyxTQUFJLGFBQWE7QUFDakQsV0FBSyxhQUFhLFVBQVUsT0FBTyxTQUFTLEtBQUssZ0JBQWdCLFNBQVMsQ0FBQztBQUczRSxXQUFLLFVBQVUsWUFBWTtBQUMzQixpQkFBVyxPQUFPLE9BQU8sb0JBQW9CO0FBQzNDLGNBQU0sU0FBUyxPQUFPLFFBQVE7QUFBQSxVQUM1QixDQUFDLE1BQU0sRUFBRSxhQUFhLEVBQUUsYUFBYSxPQUFPLEtBQUssZ0JBQWdCLElBQUksRUFBRSxFQUFFO0FBQUEsUUFDM0U7QUFDQSxjQUFNLE9BQU8sU0FBUyxjQUFjLEtBQUs7QUFDekMsYUFBSyxZQUFZLFNBQVMscUJBQXFCO0FBQy9DLGNBQU0sT0FBTyxjQUFjLEdBQUc7QUFDOUIsYUFBSyxZQUFZO0FBQUEsZ0NBQ1MsS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLO0FBQUEsZ0NBQ3ZCLFNBQVMsT0FBTyxXQUFXLFlBQVk7QUFBQTtBQUVqRSxZQUFJLFVBQVUsQ0FBQyxLQUFLLFVBQVU7QUFDNUIsZUFBSyxRQUFRO0FBQ2IsZUFBSyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssb0JBQW9CLE9BQU8sRUFBRSxDQUFDO0FBQUEsUUFDMUU7QUFDQSxhQUFLLFVBQVUsWUFBWSxJQUFJO0FBQUEsTUFDakM7QUFHQSxXQUFLLGFBQWEsY0FBYyxPQUFPO0FBQ3ZDLFdBQUssU0FBUyxNQUFNLFFBQVEsR0FBRyxPQUFPLEtBQUs7QUFDM0MsV0FBSyxTQUFTLFlBQVksY0FDeEIsT0FBTyxpQkFBaUIsV0FBVyxTQUFTLE9BQU8saUJBQWlCLGVBQWUsV0FBVyxPQUNoRztBQUVBLFdBQUssYUFBYSxjQUFjLE9BQU87QUFDdkMsV0FBSyxTQUFTLE1BQU0sUUFBUSxHQUFHLE9BQU8sV0FBVztBQUNqRCxXQUFLLFNBQVMsWUFBWSxjQUN4QixPQUFPLGVBQWUsTUFBTSxPQUFPLGVBQWUsS0FDOUMsU0FDQSxPQUFPLGNBQWMsS0FDckIsVUFDQSxRQUNOO0FBRUEsV0FBSyxZQUFZLGNBQWMsT0FBTztBQUN0QyxXQUFLLFFBQVEsTUFBTSxRQUFRLEdBQUcsT0FBTyxTQUFTO0FBQzlDLFdBQUssUUFBUSxZQUFZLGNBQ3ZCLE9BQU8sYUFBYSxLQUFLLFNBQVMsT0FBTyxZQUFZLEtBQUssV0FBVyxPQUN2RTtBQUFBLElBQ0Y7QUFBQSxJQUVRLFVBQVUsU0FBaUIsUUFBdUI7QUFDeEQsVUFBSSxLQUFLLGdCQUFnQixNQUFNO0FBQzdCLGVBQU8sYUFBYSxLQUFLLFdBQVc7QUFDcEMsYUFBSyxjQUFjO0FBQUEsTUFDckI7QUFDQSxXQUFLLFVBQVUsY0FBYztBQUM3QixXQUFLLFVBQVUsVUFBVSxPQUFPLFFBQVEsTUFBTTtBQUM5QyxXQUFLLFVBQVUsVUFBVSxJQUFJLFNBQVM7QUFDdEMsV0FBSyxjQUFjLE9BQU8sV0FBVyxNQUFNO0FBQ3pDLGFBQUssVUFBVTtBQUFBLE1BQ2pCLEdBQUcsSUFBSTtBQUFBLElBQ1Q7QUFBQSxJQUVRLFlBQWtCO0FBQ3hCLFdBQUssVUFBVSxVQUFVLE9BQU8sU0FBUztBQUFBLElBQzNDO0FBQUEsSUFFUSxjQUFzQjtBQUM1QixVQUFJLEtBQUssa0JBQWtCLEVBQUcsUUFBTztBQUNyQyxhQUFPLEtBQUssTUFBTyxLQUFLLGtCQUFrQixLQUFLLGdCQUFpQixHQUFHO0FBQUEsSUFDckU7QUFBQSxJQUVRLFFBQVEsVUFBMEI7QUFDeEMsVUFBSSxZQUFZLEdBQUksUUFBTztBQUMzQixVQUFJLFlBQVksR0FBSSxRQUFPO0FBQzNCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxpQkFBdUI7QUFDN0IsV0FBSyxTQUFTLGNBQWMsT0FBTyxLQUFLLEtBQUs7QUFDN0MsV0FBSyxVQUFVLGNBQWMsR0FBRyxLQUFLLFlBQVksQ0FBQztBQUFBLElBQ3BEO0FBQUEsSUFFQSxtQkFBc0M7QUFDcEMsWUFBTSxTQUFTLEtBQUs7QUFDcEIsWUFBTSxTQUFTLGNBQWMsUUFBUSxLQUFLLGVBQWU7QUFDekQsWUFBTSxXQUFXLEtBQUssWUFBWTtBQUNsQyxhQUFPO0FBQUEsUUFDTCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osT0FBTztBQUFBLFFBQ1AsYUFBYSxLQUFLO0FBQUEsUUFDbEIsY0FBYyxRQUFRO0FBQUEsUUFDdEIsVUFBVSxPQUFPO0FBQUEsUUFDakIsY0FBYyxPQUFPO0FBQUEsUUFDckIsY0FBYyxLQUFLLGdCQUFnQjtBQUFBLFFBQ25DLFVBQVUsS0FBSztBQUFBLFFBQ2YsVUFBVSxLQUFLO0FBQUEsUUFDZjtBQUFBLFFBQ0EsUUFBUTtBQUFBLFVBQ04sTUFBTSxLQUFLLFFBQVEsUUFBUTtBQUFBLFVBQzNCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FON2dCQSxpQkFBZSxZQUEyQjtBQUV4QyxRQUFJLFNBQVMsU0FBUyxTQUFTLE1BQU0sT0FBTztBQUMxQyxVQUFJO0FBQ0YsY0FBTSxTQUFTLE1BQU07QUFBQSxNQUN2QixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxpQkFBaUI7QUFDbkMsU0FBSyxNQUFNLFFBQVE7QUFFbkIsVUFBTSxRQUFRLElBQUksaUJBQWlCO0FBQ25DLFVBQU0sTUFBTSxJQUFJLGNBQWMsT0FBTyxLQUFLO0FBRTFDLFVBQU0sV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNwRCxRQUFJLFNBQVUsVUFBUyxXQUFXO0FBRWxDLFVBQU0sV0FBVyxNQUFNO0FBQ3JCLFVBQUksU0FBVSxVQUFTLFdBQVc7QUFBQSxJQUNwQyxDQUFDO0FBRUQsVUFBTSxTQUF1QztBQUFBLE1BQzNDLE1BQU0sZUFBQUMsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsS0FBSztBQUFBLElBQ2Y7QUFFQSxVQUFNLE9BQU8sSUFBSSxlQUFBQSxRQUFPLEtBQUssTUFBTTtBQUduQyxTQUFLLE9BQU8sS0FBSyxlQUFBQSxRQUFPLEtBQUssT0FBTyxPQUFPLE1BQU07QUFDL0MsWUFBTSxTQUFTLEtBQUs7QUFDcEIsVUFBSSxRQUFRO0FBQ1YsZUFBTyxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUNqRCxZQUFFLGVBQWU7QUFBQSxRQUNuQixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0YsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxJQUFJLGlCQUFpQjtBQUFBLE1BQzlCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGdCQUFNLFFBQVEsRUFBRTtBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssTUFBTSxNQUFNLGtCQUFrQjtBQUFBLE1BQ3JDO0FBQUEsTUFDQSxTQUFTO0FBQ1AsYUFBSyxNQUFNLE9BQU8sa0JBQWtCO0FBQUEsTUFDdEM7QUFBQSxNQUNBLFlBQVk7QUFDVixZQUFJLFVBQVU7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsYUFBYSxVQUFrQjtBQUM3QixlQUFPLElBQUksWUFBWSxRQUFRO0FBQUEsTUFDakM7QUFBQSxNQUNBLGFBQWE7QUFDWCxZQUFJLFdBQVc7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsY0FBYztBQUNaLFlBQUksWUFBWTtBQUFBLE1BQ2xCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgImNoaXAiLCAiUGhhc2VyIl0KfQo=
