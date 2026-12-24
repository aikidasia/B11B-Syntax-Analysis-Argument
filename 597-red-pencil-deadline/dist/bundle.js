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

  // ../tmp/pf-build-phaser-shim-n3OVT4/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-n3OVT4/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/deskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var DeskScene = class extends import_phaser.default.Scene {
    bg;
    rollerTop;
    propWatch;
    propInkwell;
    propWeight;
    supervisor;
    magnifier;
    dustMotes = [];
    pointerTarget = { x: 640, y: 360 };
    hasPointer = false;
    isCoarsePointer = false;
    pressSpinTime = 0;
    rollerBaseY = 48;
    supervisorTimer = 0;
    supervisorPinned = false;
    supervisorTargetX = 2e3;
    supervisorBaseY = 480;
    elapsed = 0;
    onReadyCallback;
    constructor() {
      super({ key: "DeskScene" });
    }
    setReadyCallback(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("copy_desk", "assets/backgrounds/copy_desk.png");
      this.load.image("supervisor", "assets/sprites/supervisor.png");
      this.load.image("magnifier_pencil", "assets/sprites/magnifier_pencil.png");
      this.load.image("press_roller", "assets/sprites/press_roller.png");
      this.load.spritesheet("desk_props", "assets/sprites/desk_props_sheet_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.elapsed = 0;
      this.pressSpinTime = 0;
      this.supervisorTimer = 0;
      this.supervisorPinned = false;
      this.dustMotes = [];
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches === true;
      this.ensureParticleTextures();
      const w = this.scale.width;
      const h = this.scale.height;
      this.bg = this.add.image(w / 2, h / 2, "copy_desk").setDepth(0);
      this.propWatch = this.add.sprite(0, 0, "desk_props", 0).setDepth(3).setAlpha(0.95);
      this.propInkwell = this.add.sprite(0, 0, "desk_props", 1).setDepth(3).setAlpha(0.95);
      this.propWeight = this.add.sprite(0, 0, "desk_props", 2).setDepth(3).setAlpha(0.95);
      this.rollerTop = this.add.image(w / 2, 48, "press_roller").setDepth(5);
      for (let i = 0; i < 18; i++) {
        const mote = this.add.circle(
          import_phaser.default.Math.Between(Math.round(w * 0.12), Math.round(w * 0.88)),
          import_phaser.default.Math.Between(Math.round(h * 0.1), Math.round(h * 0.85)),
          import_phaser.default.Math.FloatBetween(1.4, 3.2),
          16770723,
          0.25
        ).setDepth(4);
        this.dustMotes.push({
          sprite: mote,
          vx: import_phaser.default.Math.FloatBetween(-9, 9),
          vy: import_phaser.default.Math.FloatBetween(-5, 6),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.14, 0.36),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.supervisor = this.add.image(w + 260, h * 0.7, "supervisor").setOrigin(0.5, 1).setDepth(15);
      this.magnifier = this.add.image(w * 0.72, h * 0.65, "magnifier_pencil").setOrigin(0.28, 0.25).setDepth(20).setAlpha(this.isCoarsePointer ? 0 : 0.92);
      this.layoutScene(w, h);
      const onResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
      });
      this.onReadyCallback?.();
    }
    ensureParticleTextures() {
      if (!this.textures.exists("gold_spark")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16769405, 1);
        g.fillCircle(8, 8, 7);
        g.fillStyle(16777215, 1);
        g.fillCircle(8, 8, 3);
        g.generateTexture("gold_spark", 16, 16);
        g.destroy();
      }
      if (!this.textures.exists("red_spark")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(14232363, 1);
        g.fillCircle(6, 6, 5);
        g.generateTexture("red_spark", 12, 12);
        g.destroy();
      }
      if (!this.textures.exists("ink_mist")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(2761757, 0.75);
        g.fillCircle(10, 10, 9);
        g.generateTexture("ink_mist", 20, 20);
        g.destroy();
      }
    }
    layoutScene(w, h) {
      if (!this.bg) return;
      const scaleX = w / this.bg.width;
      const scaleY = h / this.bg.height;
      const coverScale = Math.max(scaleX, scaleY);
      this.bg.setPosition(w / 2, h / 2).setScale(coverScale);
      const rollerTargetW = Math.min(w * 0.72, 740);
      const rollerScale = rollerTargetW / this.rollerTop.width;
      this.rollerBaseY = Math.max(66, h * 0.105);
      this.rollerTop.setPosition(w / 2, this.rollerBaseY).setScale(rollerScale);
      const compact = w < 900 || h < 500;
      const propScale = compact ? 0.24 : 0.34;
      this.propWatch.setPosition(Math.max(48, w * 0.065), Math.max(115, h * 0.22)).setScale(propScale).setAngle(-10);
      this.propInkwell.setPosition(Math.max(48, w * 0.06), h - Math.max(92, h * 0.16)).setScale(propScale * 0.95).setAngle(6);
      this.propWeight.setPosition(w - Math.max(54, w * 0.065), Math.max(122, h * 0.24)).setScale(propScale * 0.96);
      const supScale = compact ? 0.38 : 0.56;
      this.supervisorBaseY = h - 42;
      this.supervisor.setScale(supScale);
      if (!this.supervisorPinned && this.supervisorTimer <= 0) {
        this.supervisorTargetX = w + 220;
        this.supervisor.setPosition(this.supervisorTargetX, this.supervisorBaseY);
      } else {
        this.supervisorTargetX = w - (compact ? 92 : 138);
        this.supervisor.setY(this.supervisorBaseY);
      }
      const magScale = compact ? 0.36 : 0.48;
      this.magnifier.setScale(magScale);
    }
    setPointerScreenPosition(clientX, clientY) {
      this.hasPointer = true;
      this.pointerTarget.x = clientX;
      this.pointerTarget.y = clientY;
    }
    setDeskMagnifierVisible(visible) {
      if (this.magnifier) {
        this.magnifier.setVisible(visible);
      }
    }
    pulseMagnifierMark() {
      if (!this.magnifier || this.isCoarsePointer) return;
      this.tweens.killTweensOf(this.magnifier);
      this.tweens.add({
        targets: this.magnifier,
        angle: -16,
        duration: 90,
        yoyo: true,
        ease: "Quad.easeOut"
      });
    }
    emitGoldBurst(x, y) {
      if (!this.textures.exists("gold_spark")) return;
      const emitter = this.add.particles(x, y, "gold_spark", {
        speed: { min: 45, max: 175 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.95, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 420, max: 820 },
        gravityY: 60,
        quantity: 20,
        emitting: false
      });
      emitter.setDepth(25);
      emitter.explode(22);
      this.time.delayedCall(900, () => emitter.destroy());
    }
    emitRedBurst(x, y) {
      if (!this.textures.exists("red_spark")) return;
      const emitter = this.add.particles(x, y, "red_spark", {
        speed: { min: 55, max: 145 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 0.95, end: 0 },
        lifespan: 420,
        quantity: 14,
        emitting: false
      });
      emitter.setDepth(25);
      emitter.explode(14);
      this.time.delayedCall(500, () => emitter.destroy());
      this.cameras.main.shake(180, 45e-4);
    }
    triggerSupervisorRush(pinOnScreen) {
      const w = this.scale.width;
      const compact = w < 900 || this.scale.height < 500;
      this.supervisorPinned = pinOnScreen;
      this.supervisorTimer = pinOnScreen ? 999 : 3.4;
      this.supervisorTargetX = w - (compact ? 92 : 138);
      this.cameras.main.shake(220, 55e-4);
    }
    dismissSupervisor() {
      this.supervisorPinned = false;
      this.supervisorTimer = 0;
      this.supervisorTargetX = this.scale.width + 240;
    }
    triggerPressRun() {
      this.pressSpinTime = 2.2;
      this.cameras.main.shake(320, 6e-3);
      const w = this.scale.width;
      const y = this.rollerBaseY + 12;
      if (this.textures.exists("ink_mist")) {
        const mist = this.add.particles(w / 2, y, "ink_mist", {
          x: { min: -w * 0.28, max: w * 0.28 },
          speedY: { min: 35, max: 115 },
          speedX: { min: -40, max: 40 },
          scale: { start: 0.7, end: 1.8 },
          alpha: { start: 0.5, end: 0 },
          lifespan: 700,
          frequency: 45,
          quantity: 3
        });
        mist.setDepth(18);
        this.time.delayedCall(1550, () => {
          mist.stop();
          this.time.delayedCall(750, () => mist.destroy());
        });
      }
      if (this.textures.exists("gold_spark")) {
        const gold = this.add.particles(w / 2, y, "gold_spark", {
          x: { min: -w * 0.25, max: w * 0.25 },
          speedY: { min: 60, max: 190 },
          speedX: { min: -70, max: 70 },
          scale: { start: 0.9, end: 0 },
          alpha: { start: 1, end: 0 },
          lifespan: 800,
          frequency: 60,
          quantity: 2
        });
        gold.setDepth(19);
        this.time.delayedCall(1450, () => {
          gold.stop();
          this.time.delayedCall(850, () => gold.destroy());
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.elapsed += dt;
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.dustMotes) {
        m.sprite.x += m.vx * dt;
        m.sprite.y += m.vy * dt;
        m.sprite.alpha = m.baseAlpha + Math.sin(this.elapsed * 1.4 + m.phase) * 0.09;
        if (m.sprite.x < -10) m.sprite.x = w + 10;
        if (m.sprite.x > w + 10) m.sprite.x = -10;
        if (m.sprite.y < -10) m.sprite.y = h + 10;
        if (m.sprite.y > h + 10) m.sprite.y = -10;
      }
      if (this.pressSpinTime > 0) {
        this.pressSpinTime = Math.max(0, this.pressSpinTime - dt);
        const jitter = Math.sin(this.elapsed * 58) * 3.5;
        const scaleYWave = 1 + Math.sin(this.elapsed * 42) * 0.045;
        this.rollerTop.setY(this.rollerBaseY + jitter);
        this.rollerTop.scaleY = Math.abs(this.rollerTop.scaleX) * scaleYWave;
      } else {
        const idleHum = Math.sin(this.elapsed * 3.2) * 0.8;
        this.rollerTop.setY(this.rollerBaseY + idleHum);
        this.rollerTop.scaleY = Math.abs(this.rollerTop.scaleX);
      }
      if (!this.supervisorPinned && this.supervisorTimer > 0) {
        this.supervisorTimer -= dt;
        if (this.supervisorTimer <= 0) {
          this.supervisorTargetX = w + 240;
        }
      }
      this.supervisor.x = import_phaser.default.Math.Linear(this.supervisor.x, this.supervisorTargetX, Math.min(1, dt * 8));
      if (this.supervisorTimer > 0 || this.supervisorPinned) {
        this.supervisor.y = this.supervisorBaseY + Math.sin(this.elapsed * 14) * 3.5;
      }
      if (this.magnifier) {
        this.magnifier.x = w - Math.max(76, w * 0.08);
        this.magnifier.y = h - Math.max(106, h * 0.17) + Math.sin(this.elapsed * 1.6) * 2;
      }
    }
  };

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
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "red_pencil_deadline_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/newsroom_bgm.mp3",
          pencil_mark: "assets/audio/pencil_mark.wav",
          paper_rustle: "assets/audio/paper_rustle.wav",
          gold_shimmer: "assets/audio/gold_shimmer.wav",
          supervisor_alert: "assets/audio/supervisor_alert.wav",
          press_roar: "assets/audio/press_roar.wav",
          ui_click: "assets/audio/ui_click.wav",
          stet_stamp: "assets/audio/stet_stamp.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.26, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.78,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/types.ts
  var ERROR_CATEGORIES = [
    { id: "homophone", label: "Homophone", shortTag: "HOM" },
    { id: "subject-verb", label: "Subject-Verb", shortTag: "S-V" },
    { id: "comma-splice", label: "Comma Splice", shortTag: "CS" },
    { id: "dangling-modifier", label: "Dangling Modifier", shortTag: "DM" },
    { id: "spelling-caps", label: "Spelling / Caps", shortTag: "SP/CAP" },
    { id: "concision", label: "Concision", shortTag: "CONC" }
  ];

  // src/data/editions.ts
  var GALLEY_EDITIONS = [
    // =========================================================================
    // EDITION 1: THE MORNING CHRONICLE (8 errors + 5 already-correct decoys)
    // =========================================================================
    {
      id: "edition-1",
      masthead: "THE MORNING CHRONICLE",
      volumeLine: "VOL. LXII \u2014 NO. 14",
      editionLine: "FINAL CITY EDITION",
      priceLine: "FIVE CENTS",
      proofCode: "GALLEY #104 \u2014 COPY DESK FINAL",
      headline: "Harbor Bridge Reopens Ahead of Schedule",
      byline: "By Clara Holloway, Metro Desk",
      dateline: "BAYSIDE \u2014",
      deadlineSeconds: 150,
      paragraphs: [
        [
          { type: "text", text: "Commuters cheered at dawn as city engineers swung open the gates of the newly reinforced Harbor Bridge. " },
          {
            type: "span",
            span: {
              id: "e1-1",
              originalText: "The crew of structural engineers have finished",
              isError: true,
              category: "subject-verb",
              options: [
                { text: "The crew of structural engineers has finished", isCorrect: true },
                { text: "The crew of structural engineers were finishing", isCorrect: false },
                { text: "The crew of structural engineers are finished", isCorrect: false }
              ],
              explanation: 'Singular subject "crew" takes the singular verb "has finished."'
            }
          },
          { type: "text", text: " the steel decking three weeks ahead of the winter timetable. " },
          {
            type: "span",
            span: {
              id: "e1-d1",
              originalText: "Ferry operators adjusted their morning schedules",
              isError: false,
              explanation: 'Already correct! "Their" properly shows possession for "Ferry operators."'
            }
          },
          { type: "text", text: " to ease downtown congestion." }
        ],
        [
          { type: "text", text: "Local merchants expect a sharp rise in foot traffic, noting that the repairs will have a lasting " },
          {
            type: "span",
            span: {
              id: "e1-2",
              originalText: "affect on waterfront shops",
              isError: true,
              category: "homophone",
              options: [
                { text: "effect on waterfront shops", isCorrect: true },
                { text: "affecting on waterfront shops", isCorrect: false },
                { text: "infect on waterfront shops", isCorrect: false }
              ],
              explanation: 'Use the noun "effect" for a result; "affect" is usually a verb.'
            }
          },
          { type: "text", text: " all winter long." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e1-3",
              originalText: "Traffic moved smoothly across the span, drivers honked in celebration.",
              isError: true,
              category: "comma-splice",
              options: [
                { text: "Traffic moved smoothly across the span, and drivers honked in celebration.", isCorrect: true },
                { text: "Traffic moved smoothly, across the span drivers honked in celebration.", isCorrect: false },
                { text: "Traffic moved smoothly across the span drivers honked in celebration.", isCorrect: false }
              ],
              explanation: "Two independent clauses cannot be joined with only a comma; add a conjunction or semicolon."
            }
          }
        ],
        [
          {
            type: "span",
            span: {
              id: "e1-4",
              originalText: "Walking along the new pedestrian lane, the harbor skyline sparkled in the mist.",
              isError: true,
              category: "dangling-modifier",
              options: [
                { text: "Walking along the new pedestrian lane, joggers watched the harbor skyline sparkle in the mist.", isCorrect: true },
                { text: "Walking along the new pedestrian lane, the mist sparkled over the skyline.", isCorrect: false },
                { text: "The harbor skyline, walking along the new pedestrian lane, sparkled.", isCorrect: false }
              ],
              explanation: 'The skyline cannot walk! Place the actual walker ("joggers") right after the introductory phrase.'
            }
          }
        ],
        [
          {
            type: "span",
            span: {
              id: "e1-d2",
              originalText: "Neither the mayor nor the council members expected",
              isError: false,
              explanation: 'Already correct! With "neither...nor," the verb agrees with the nearer subject ("members").'
            }
          },
          { type: "text", text: " such brisk progress after October storms." }
        ],
        [
          { type: "text", text: "Inspectors checked every suspension cable to verify " },
          {
            type: "span",
            span: {
              id: "e1-5",
              originalText: "it's tension rating",
              isError: true,
              category: "homophone",
              options: [
                { text: "its tension rating", isCorrect: true },
                { text: "its' tension rating", isCorrect: false },
                { text: "it is tension rating", isCorrect: false }
              ],
              explanation: `"Its" is possessive; "it's" is a contraction meaning "it is."`
            }
          },
          { type: "text", text: " before certifying the bridge for heavy transit buses." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e1-6",
              originalText: "Each of the four tollbooths are equipped",
              isError: true,
              category: "subject-verb",
              options: [
                { text: "Each of the four tollbooths is equipped", isCorrect: true },
                { text: "Each of the four tollbooths were equipped", isCorrect: false },
                { text: "Each of the four tollbooths have equipped", isCorrect: false }
              ],
              explanation: '"Each" is always singular and requires the singular verb "is equipped."'
            }
          },
          { type: "text", text: " with automated lighting sensors." }
        ],
        [
          { type: "text", text: "Officials announced that " },
          {
            type: "span",
            span: {
              id: "e1-7",
              originalText: "a seperate ribbon-cutting ceremony",
              isError: true,
              category: "spelling-caps",
              options: [
                { text: "a separate ribbon-cutting ceremony", isCorrect: true },
                { text: "a separete ribbon-cutting ceremony", isCorrect: false },
                { text: "a Seperate ribbon-cutting ceremony", isCorrect: false }
              ],
              explanation: '"Separate" is spelled with an "a" in the middle (sep-a-rate).'
            }
          },
          { type: "text", text: " will honor the ironworkers on Saturday." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e1-d3",
              originalText: "Although the wind stayed brisk, spectators lingered by the rail.",
              isError: false,
              explanation: "Already correct! Dependent clause followed by a comma and independent clause."
            }
          }
        ],
        [
          { type: "text", text: "Transit officials promised that " },
          {
            type: "span",
            span: {
              id: "e1-8",
              originalText: "at this current point in time, buses will resume",
              isError: true,
              category: "concision",
              options: [
                { text: "buses will now resume", isCorrect: true },
                { text: "at this exact present moment of time, buses will resume", isCorrect: false },
                { text: "currently at this point in time, buses will resume", isCorrect: false }
              ],
              explanation: '"At this current point in time" is wordy filler; "now" conveys the same meaning cleanly.'
            }
          },
          { type: "text", text: " regular express routes." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e1-d4",
              originalText: "The Bayside Historical Society archived blueprints",
              isError: false,
              explanation: "Already correct! Proper organization names are capitalized."
            }
          },
          { type: "text", text: " from the 1938 dedication." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e1-d5",
              originalText: "Engineers credited careful planning for the early finish.",
              isError: false,
              explanation: "Already correct! Clear, concise, and grammatically sound."
            }
          }
        ]
      ]
    },
    // =========================================================================
    // EDITION 2: THE EVENING DISPATCH (9 errors + 5 already-correct decoys)
    // =========================================================================
    {
      id: "edition-2",
      masthead: "THE EVENING DISPATCH",
      volumeLine: "VOL. XLVIII \u2014 NO. 219",
      editionLine: "LATE NIGHT EDITION",
      priceLine: "FIVE CENTS",
      proofCode: "GALLEY #209 \u2014 PRESS LOCK IN 3 MIN",
      headline: "City Observatory Tracks Rare Emerald Comet",
      byline: "By Arthur Finch, Science Desk",
      dateline: "CRESTVIEW \u2014",
      deadlineSeconds: 165,
      paragraphs: [
        [
          { type: "text", text: "Hundreds of stargazers gathered on Observatory Hill last night as astronomers aimed " },
          {
            type: "span",
            span: {
              id: "e2-1",
              originalText: "there brass telescopes toward the northern horizon",
              isError: true,
              category: "homophone",
              options: [
                { text: "their brass telescopes toward the northern horizon", isCorrect: true },
                { text: "they're brass telescopes toward the northern horizon", isCorrect: false },
                { text: "theirs brass telescopes toward the northern horizon", isCorrect: false }
              ],
              explanation: 'Use possessive "their," not location word "there."'
            }
          },
          { type: "text", text: ". " },
          {
            type: "span",
            span: {
              id: "e2-d1",
              originalText: "The comet, which orbits the sun every four centuries,",
              isError: false,
              explanation: "Already correct! Nonessential relative clause is properly set off with commas."
            }
          },
          { type: "text", text: " glowed faintly above the pine ridge." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e2-2",
              originalText: "Peering through the main lens, the glowing tail looked like spun silver.",
              isError: true,
              category: "dangling-modifier",
              options: [
                { text: "Peering through the main lens, visitors saw a glowing tail like spun silver.", isCorrect: true },
                { text: "Peering through the main lens, spun silver looked like the glowing tail.", isCorrect: false },
                { text: "The glowing tail, peering through the main lens, looked like silver.", isCorrect: false }
              ],
              explanation: `The comet's tail cannot peer through a lens; name the observers ("visitors") right after the modifier.`
            }
          },
          { type: "text", text: " " },
          {
            type: "span",
            span: {
              id: "e2-3",
              originalText: "The dome rotated slowly, the crowd fell silent.",
              isError: true,
              category: "comma-splice",
              options: [
                { text: "The dome rotated slowly; the crowd fell silent.", isCorrect: true },
                { text: "The dome rotated slowly the crowd fell silent.", isCorrect: false },
                { text: "The dome, rotated slowly, the crowd fell silent.", isCorrect: false }
              ],
              explanation: "Join two complete sentences with a semicolon or a comma plus conjunction."
            }
          }
        ],
        [
          { type: "text", text: "Director Evelyn Park noted that " },
          {
            type: "span",
            span: {
              id: "e2-4",
              originalText: "a collection of glass star plates were displayed",
              isError: true,
              category: "subject-verb",
              options: [
                { text: "a collection of glass star plates was displayed", isCorrect: true },
                { text: "a collection of glass star plates are displayed", isCorrect: false },
                { text: "a collection of glass star plates have displayed", isCorrect: false }
              ],
              explanation: 'Singular subject "collection" requires the singular verb "was displayed."'
            }
          },
          { type: "text", text: " in the rotunda for visiting students. " },
          {
            type: "span",
            span: {
              id: "e2-d2",
              originalText: "High clouds drifted east before midnight,",
              isError: false,
              explanation: "Already correct! Clear phrasing and punctuation."
            }
          },
          { type: "text", text: " leaving crisp skies until dawn." }
        ],
        [
          { type: "text", text: "Volunteers reminded families that " },
          {
            type: "span",
            span: {
              id: "e2-5",
              originalText: "the observatory is farther than",
              isError: false,
              explanation: 'Already correct! "Farther" properly refers to physical distance.'
            }
          },
          { type: "text", text: " the lower parking terrace, so flashlights were handed out. " },
          {
            type: "span",
            span: {
              id: "e2-6",
              originalText: "Local science clubs plan to meet next tuesday",
              isError: true,
              category: "spelling-caps",
              options: [
                { text: "Local science clubs plan to meet next Tuesday", isCorrect: true },
                { text: "Local Science Clubs plan to meet next tuesday", isCorrect: false },
                { text: "Local science clubs plan to meet Next Tuesday", isCorrect: false }
              ],
              explanation: 'Days of the week ("Tuesday") must always be capitalized.'
            }
          },
          { type: "text", text: " to compare sketches of the nucleus." }
        ],
        [
          { type: "text", text: "Because the comet moves " },
          {
            type: "span",
            span: {
              id: "e2-7",
              originalText: "past Jupiter quicker then earlier charts predicted",
              isError: true,
              category: "homophone",
              options: [
                { text: "past Jupiter quicker than earlier charts predicted", isCorrect: true },
                { text: "passed Jupiter quicker then earlier charts predicted", isCorrect: false },
                { text: "past Jupiter quicker there earlier charts predicted", isCorrect: false }
              ],
              explanation: 'Use "than" for comparisons; "then" refers to time.'
            }
          },
          { type: "text", text: ", staff updated the public viewing calendar. " },
          {
            type: "span",
            span: {
              id: "e2-8",
              originalText: "The viewing deck will remain completely and totally open",
              isError: true,
              category: "concision",
              options: [
                { text: "The viewing deck will remain open", isCorrect: true },
                { text: "The viewing deck will remain fully and completely open", isCorrect: false },
                { text: "The viewing deck will stay totally and utterly open", isCorrect: false }
              ],
              explanation: '"Completely and totally" are redundant modifiers; cut them for crisp newspaper copy.'
            }
          },
          { type: "text", text: " through Friday night." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e2-9",
              originalText: "Students recorded the measurements, they also photographed the horizon.",
              isError: true,
              category: "comma-splice",
              options: [
                { text: "Students recorded the measurements and photographed the horizon.", isCorrect: true },
                { text: "Students recorded, the measurements, they photographed the horizon.", isCorrect: false },
                { text: "Students recorded the measurements they also photographed the horizon.", isCorrect: false }
              ],
              explanation: "Fix the comma splice by combining into a clean compound predicate or using a semicolon."
            }
          },
          { type: "text", text: " " },
          {
            type: "span",
            span: {
              id: "e2-d4",
              originalText: "Park praised the young observers for their patience",
              isError: false,
              explanation: "Already correct! Proper verb tense and pronoun agreement."
            }
          },
          { type: "text", text: ", calling the night " },
          {
            type: "span",
            span: {
              id: "e2-10",
              originalText: "a truely unforgettable celestial show.",
              isError: true,
              category: "spelling-caps",
              options: [
                { text: "a truly unforgettable celestial show.", isCorrect: true },
                { text: "a truley unforgettable celestial show.", isCorrect: false },
                { text: "a trueley unforgettable celestial show.", isCorrect: false }
              ],
              explanation: '"Truly" drops the silent "e" from "true."'
            }
          },
          { type: "text", text: " " },
          {
            type: "span",
            span: {
              id: "e2-d5",
              originalText: "Admission remains free for all city residents.",
              isError: false,
              explanation: "Already correct! Clean, direct closing sentence."
            }
          }
        ]
      ]
    },
    // =========================================================================
    // EDITION 3: THE SUNDAY GAZETTE (10 errors + 6 already-correct decoys)
    // =========================================================================
    {
      id: "edition-3",
      masthead: "THE SUNDAY GAZETTE",
      volumeLine: "VOL. LXXX \u2014 NO. 42",
      editionLine: "SUNDAY SPECIAL EDITION",
      priceLine: "TEN CENTS",
      proofCode: "GALLEY #318 \u2014 FINAL PRESS RUN",
      headline: "Botanical Conservatory Unveils Restored Glass Dome",
      byline: "By Miriam Vance, Civic Features",
      dateline: "OAKRIDGE \u2014",
      deadlineSeconds: 180,
      paragraphs: [
        [
          { type: "text", text: "Sunlight poured through two thousand hand-fitted panes yesterday as the Civic Conservatory reopened its Victorian palm house. " },
          {
            type: "span",
            span: {
              id: "e3-1",
              originalText: "The list of rare tropical ferns are posted",
              isError: true,
              category: "subject-verb",
              options: [
                { text: "The list of rare tropical ferns is posted", isCorrect: true },
                { text: "The list of rare tropical ferns were posted", isCorrect: false },
                { text: "The list of rare tropical ferns have posted", isCorrect: false }
              ],
              explanation: 'Singular subject "list" takes the singular verb "is posted."'
            }
          },
          { type: "text", text: " beside the iron archway. " },
          {
            type: "span",
            span: {
              id: "e3-d1",
              originalText: "Botanists carefully acclimated every orchid",
              isError: false,
              explanation: "Already correct! Clear active voice and accurate spelling."
            }
          },
          { type: "text", text: " during the six-month restoration." }
        ],
        [
          { type: "text", text: "Architects designed vents so " },
          {
            type: "span",
            span: {
              id: "e3-2",
              originalText: "warm air can rise without loosing humidity",
              isError: true,
              category: "homophone",
              options: [
                { text: "warm air can rise without losing humidity", isCorrect: true },
                { text: "warm air can rise without loosed humidity", isCorrect: false },
                { text: "warm air can rise without lossing humidity", isCorrect: false }
              ],
              explanation: '"Losing" means ceasing to retain; "loosing" means untying or releasing.'
            }
          },
          { type: "text", text: " during July heat waves. " },
          {
            type: "span",
            span: {
              id: "e3-3",
              originalText: "Strolling beneath the banyan canopy, the scent of jasmine greeted every guest.",
              isError: true,
              category: "dangling-modifier",
              options: [
                { text: "Strolling beneath the banyan canopy, guests inhaled the scent of jasmine.", isCorrect: true },
                { text: "Strolling beneath the banyan canopy, jasmine greeted every guest.", isCorrect: false },
                { text: "The scent of jasmine, strolling beneath the canopy, greeted guests.", isCorrect: false }
              ],
              explanation: 'A scent cannot stroll! Place "guests" immediately after the participial phrase.'
            }
          }
        ],
        [
          {
            type: "span",
            span: {
              id: "e3-4",
              originalText: "Rainwater feeds the courtyard fountain, it also waters the citrus grove.",
              isError: true,
              category: "comma-splice",
              options: [
                { text: "Rainwater feeds the courtyard fountain, and it also waters the citrus grove.", isCorrect: true },
                { text: "Rainwater feeds, the courtyard fountain it also waters the citrus grove.", isCorrect: false },
                { text: "Rainwater feeds the courtyard fountain it also waters the citrus grove.", isCorrect: false }
              ],
              explanation: 'Add a coordinating conjunction ("and") after the comma to fix the comma splice.'
            }
          },
          { type: "text", text: " " },
          {
            type: "span",
            span: {
              id: "e3-d2",
              originalText: "Although the project required custom ironwork,",
              isError: false,
              explanation: "Already correct! Introductory subordinate clause with proper comma."
            }
          },
          { type: "text", text: " private grants covered the entire budget." }
        ],
        [
          { type: "text", text: "Head curator Thomas Reed said " },
          {
            type: "span",
            span: {
              id: "e3-5",
              originalText: "his staff will gladly recieve school tours",
              isError: true,
              category: "spelling-caps",
              options: [
                { text: "his staff will gladly receive school tours", isCorrect: true },
                { text: "his staff will gladly receve school tours", isCorrect: false },
                { text: "his staff will gladly recive school tours", isCorrect: false }
              ],
              explanation: 'Remember "i before e, except after c": "receive."'
            }
          },
          { type: "text", text: " every weekday morning. " },
          {
            type: "span",
            span: {
              id: "e3-6",
              originalText: "Everyone among the volunteers bring",
              isError: true,
              category: "subject-verb",
              options: [
                { text: "Everyone among the volunteers brings", isCorrect: true },
                { text: "Everyone among the volunteers are bringing", isCorrect: false },
                { text: "Everyone among the volunteers were bringing", isCorrect: false }
              ],
              explanation: 'Indefinite pronoun "Everyone" is singular and takes "brings."'
            }
          },
          { type: "text", text: " years of horticulture experience." }
        ],
        [
          { type: "text", text: "Visitors asked whether " },
          {
            type: "span",
            span: {
              id: "e3-7",
              originalText: "the conservatory sits near oakridge river",
              isError: true,
              category: "spelling-caps",
              options: [
                { text: "the conservatory sits near Oakridge River", isCorrect: true },
                { text: "the Conservatory sits near oakridge river", isCorrect: false },
                { text: "the conservatory sits near Oakridge river", isCorrect: false }
              ],
              explanation: 'Capitalize both words in a specific geographic proper noun ("Oakridge River").'
            }
          },
          { type: "text", text: ", and guides pointed out the shaded footpath. " },
          {
            type: "span",
            span: {
              id: "e3-d3",
              originalText: "The historic clock tower chimes on the hour.",
              isError: false,
              explanation: "Already correct! Proper subject-verb agreement and clear wording."
            }
          }
        ],
        [
          { type: "text", text: "Reed added that " },
          {
            type: "span",
            span: {
              id: "e3-8",
              originalText: "the glass panes reflect to much glare",
              isError: true,
              category: "homophone",
              options: [
                { text: "the glass panes reflect too much glare", isCorrect: true },
                { text: "the glass panes reflect two much glare", isCorrect: false },
                { text: "the glass panes reflect to many glare", isCorrect: false }
              ],
              explanation: 'Use "too" to mean "excessively"; "to" is a preposition.'
            }
          },
          { type: "text", text: " unless canvas shades are lowered at noon. " },
          {
            type: "span",
            span: {
              id: "e3-9",
              originalText: "In order to be able to protect the seedlings,",
              isError: true,
              category: "concision",
              options: [
                { text: "To protect the seedlings,", isCorrect: true },
                { text: "For the purpose of being able to protect the seedlings,", isCorrect: false },
                { text: "In order to have the ability to protect the seedlings,", isCorrect: false }
              ],
              explanation: 'Replace wordy "In order to be able to" with a crisp infinitive: "To protect."'
            }
          },
          { type: "text", text: " gardeners mist the beds twice daily." }
        ],
        [
          {
            type: "span",
            span: {
              id: "e3-10",
              originalText: "The brass plaques shine brightly, the wooden benches smell of cedar.",
              isError: true,
              category: "comma-splice",
              options: [
                { text: "The brass plaques shine brightly; the wooden benches smell of cedar.", isCorrect: true },
                { text: "The brass plaques shine brightly the wooden benches smell of cedar.", isCorrect: false },
                { text: "The brass plaques, shine brightly, the wooden benches smell of cedar.", isCorrect: false }
              ],
              explanation: "Separate the two independent clauses with a semicolon or period."
            }
          },
          { type: "text", text: " " },
          {
            type: "span",
            span: {
              id: "e3-d4",
              originalText: "Weekend concerts will begin next month,",
              isError: false,
              explanation: "Already correct! Clean grammar and punctuation."
            }
          },
          { type: "text", text: " featuring " },
          {
            type: "span",
            span: {
              id: "e3-d5",
              originalText: "musicians from the municipal chamber ensemble.",
              isError: false,
              explanation: "Already correct! No capitalization or agreement errors."
            }
          },
          { type: "text", text: " " },
          {
            type: "span",
            span: {
              id: "e3-d6",
              originalText: "Tickets may be reserved at the main gate.",
              isError: false,
              explanation: "Already correct! Clear, concise closing line."
            }
          }
        ]
      ]
    }
  ];
  function countEditionSpans(edition) {
    let errors = 0;
    let decoys = 0;
    for (const para of edition.paragraphs) {
      for (const seg of para) {
        if (seg.type === "span") {
          if (seg.span.isError) errors++;
          else decoys++;
        }
      }
    }
    return { errors, decoys };
  }

  // src/uiController.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    editionsCompleted: 0
  };
  var SUPERVISOR_WARNINGS = [
    "Watch those false marks, Chief! Presses roll in minutes!",
    "Hold the red pencil! Check the grammar before you ink!",
    "The publisher is pacing upstairs\u2014keep that proof clean!",
    "Too many slips, Chief! One more and I halt the press!"
  ];
  var UIController = class {
    sound;
    deskScene;
    screen = "title";
    paused = false;
    editionIndex = 0;
    totalScore = 0;
    bestScore = 0;
    editionsCompleted = 0;
    streak = 0;
    stress = 0;
    timeRemaining = 150;
    errorsTotal = 0;
    errorsCaught = 0;
    decoysTotal = 0;
    decoysStet = 0;
    falsePositives = 0;
    wrongAttempts = 0;
    correctAttempts = 0;
    editionScore = 0;
    spanStatuses = /* @__PURE__ */ new Map();
    spanCorrections = /* @__PURE__ */ new Map();
    spanElements = /* @__PURE__ */ new Map();
    spanLookup = /* @__PURE__ */ new Map();
    activeSpan = null;
    activeSpanEl = null;
    activeStep = 1;
    printingCountdown = 0;
    supervisorBubbleTimer = 0;
    pointerPos = { x: 640, y: 360 };
    // DOM elements
    hudBar = document.getElementById("hud-bar");
    hudEdition = document.getElementById("hud-edition");
    hudErrors = document.getElementById("hud-errors");
    hudTimer = document.getElementById("hud-timer");
    hudStressPct = document.getElementById("hud-stress-pct");
    hudStressFill = document.getElementById("hud-stress-fill");
    hudScore = document.getElementById("hud-score");
    muteBtn = document.getElementById("mute-btn");
    galleySheet = document.getElementById("galley-sheet");
    galleyProofCode = document.getElementById("galley-proof-code");
    galleyHintChip = document.getElementById("galley-hint-chip");
    galleyMasthead = document.getElementById("galley-masthead");
    galleyVol = document.getElementById("galley-vol");
    galleyDate = document.getElementById("galley-date");
    galleyPrice = document.getElementById("galley-price");
    galleyHeadline = document.getElementById("galley-headline");
    galleyByline = document.getElementById("galley-byline");
    galleyBody = document.getElementById("galley-body");
    bottomDock = document.getElementById("bottom-dock");
    feedbackToast = document.getElementById("feedback-toast");
    sendPressBtn = document.getElementById("send-press-btn");
    supervisorBubble = document.getElementById("supervisor-bubble");
    supervisorMsg = document.getElementById("supervisor-msg");
    printingBanner = document.getElementById("printing-banner");
    printingSub = document.getElementById("printing-sub");
    proofBackdrop = document.getElementById("proof-card-backdrop");
    proofQuote = document.getElementById("proof-quote");
    proofNote = document.getElementById("proof-card-note");
    proofStep1 = document.getElementById("proof-step-1");
    proofStep2 = document.getElementById("proof-step-2");
    proofStep2Label = document.getElementById("proof-step-2-label");
    proofCatGrid = document.getElementById("proof-cat-grid");
    proofFixList = document.getElementById("proof-fix-list");
    proofStetBtn = document.getElementById("proof-stet-btn");
    proofBackBtn = document.getElementById("proof-back-btn");
    proofCloseBtn = document.getElementById("proof-close-btn");
    titleOverlay = document.getElementById("title-overlay");
    startBtn = document.getElementById("start-btn");
    titleBestScore = document.getElementById("title-best-score");
    magnifierFollower = document.getElementById("magnifier-follower");
    isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches === true;
    summaryOverlay = document.getElementById("summary-overlay");
    summaryKicker = document.getElementById("summary-kicker");
    summaryTitle = document.getElementById("summary-title");
    summaryGrade = document.getElementById("summary-grade");
    summarySub = document.getElementById("summary-sub");
    sumCaught = document.getElementById("sum-caught");
    sumAccuracy = document.getElementById("sum-accuracy");
    sumFalse = document.getElementById("sum-false");
    sumTime = document.getElementById("sum-time");
    summaryPrimaryBtn = document.getElementById("summary-primary-btn");
    summarySecondaryBtn = document.getElementById("summary-secondary-btn");
    constructor(sound, deskScene) {
      this.sound = sound;
      this.deskScene = deskScene;
      this.bindEvents();
      this.updateDeviceCopy();
      this.hydrateSave();
    }
    async hydrateSave() {
      const raw = await loadState("red_pencil_save", DEFAULT_SAVE);
      this.bestScore = Number.isFinite(raw?.bestScore) ? raw.bestScore : 0;
      this.editionsCompleted = Number.isFinite(raw?.editionsCompleted) ? raw.editionsCompleted : 0;
      this.titleBestScore.textContent = `Best Shift Score: ${this.bestScore}`;
    }
    async persistBestScore() {
      if (this.totalScore > this.bestScore) {
        this.bestScore = this.totalScore;
      }
      this.titleBestScore.textContent = `Best Shift Score: ${this.bestScore}`;
      await saveState("red_pencil_save", {
        schemaVersion: 1,
        bestScore: this.bestScore,
        editionsCompleted: this.editionsCompleted
      });
    }
    updateDeviceCopy() {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches === true;
      this.galleyHintChip.textContent = isTouch ? "Tap underlined copy" : "Click underlined copy";
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        this.startShift(0);
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.sound.toggleMute();
        this.muteBtn.textContent = muted ? "SFX OFF" : "SFX ON";
      });
      this.sendPressBtn.addEventListener("click", () => {
        this.submitGalley();
      });
      this.proofCloseBtn.addEventListener("click", () => {
        this.sound.play("ui_click");
        this.closeProofCard();
      });
      this.proofBackdrop.addEventListener("click", (e) => {
        if (e.target === this.proofBackdrop) {
          this.sound.play("ui_click");
          this.closeProofCard();
        }
      });
      this.proofBackBtn.addEventListener("click", () => {
        this.sound.play("ui_click");
        this.showStep1();
      });
      this.proofStetBtn.addEventListener("click", () => {
        this.handleStetChoice();
      });
      this.summaryPrimaryBtn.addEventListener("click", () => {
        this.sound.play("ui_click");
        if (this.screen === "gameover") {
          this.startEdition(this.editionIndex);
        } else if (this.editionIndex + 1 < GALLEY_EDITIONS.length) {
          this.startEdition(this.editionIndex + 1);
        } else {
          this.startShift(0);
        }
      });
      this.summarySecondaryBtn.addEventListener("click", () => {
        this.sound.play("ui_click");
        this.startShift(0);
      });
      window.addEventListener("pointermove", (e) => {
        this.pointerPos.x = e.clientX;
        this.pointerPos.y = e.clientY;
        this.deskScene.setPointerScreenPosition(e.clientX, e.clientY);
        if (!this.isCoarsePointer && this.screen === "playing" && !this.activeSpan) {
          this.magnifierFollower.classList.remove("hidden");
          this.deskScene.setDeskMagnifierVisible(false);
          this.magnifierFollower.style.transform = `translate3d(${Math.round(e.clientX + 14)}px, ${Math.round(e.clientY + 10)}px, 0)`;
        } else {
          this.magnifierFollower.classList.add("hidden");
          this.deskScene.setDeskMagnifierVisible(true);
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startShift(0);
          return;
        }
        if (this.screen === "playing" && this.activeSpan) {
          if (e.key === "Escape") {
            this.closeProofCard();
            return;
          }
          if (e.key.toLowerCase() === "s") {
            this.handleStetChoice();
            return;
          }
          const num = Number(e.key);
          if (this.activeStep === 1 && num >= 1 && num <= ERROR_CATEGORIES.length) {
            this.handleCategoryPick(ERROR_CATEGORIES[num - 1].id);
          } else if (this.activeStep === 2 && num >= 1 && num <= 3) {
            const btn = this.proofFixList.children[num - 1];
            btn?.click();
          }
        }
      });
    }
    startShift(startIdx = 0) {
      this.sound.unlockAndStartBgm();
      this.sound.play("ui_click");
      this.totalScore = 0;
      this.streak = 0;
      this.startEdition(startIdx);
    }
    startEdition(idx) {
      this.editionIndex = Math.max(0, Math.min(idx, GALLEY_EDITIONS.length - 1));
      const edition = GALLEY_EDITIONS[this.editionIndex];
      const counts = countEditionSpans(edition);
      this.screen = "playing";
      this.stress = 0;
      this.timeRemaining = edition.deadlineSeconds;
      this.errorsTotal = counts.errors;
      this.errorsCaught = 0;
      this.decoysTotal = counts.decoys;
      this.decoysStet = 0;
      this.falsePositives = 0;
      this.wrongAttempts = 0;
      this.correctAttempts = 0;
      this.editionScore = 0;
      this.printingCountdown = 0;
      this.spanStatuses.clear();
      this.spanCorrections.clear();
      this.spanElements.clear();
      this.spanLookup.clear();
      this.closeProofCard();
      this.hideSupervisorBubble();
      this.deskScene.dismissSupervisor();
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.printingBanner.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.bottomDock.classList.remove("hidden");
      this.galleySheet.classList.remove("hidden", "rolling-out");
      this.renderGalley(edition);
      this.updateHud();
      this.setToast(
        `Edition ${this.editionIndex + 1} on desk! Catch all ${this.errorsTotal} errors and leave clean copy STET.`,
        "neutral"
      );
      this.galleySheet.classList.add("rolling-in");
      this.galleySheet.scrollTop = 0;
      requestAnimationFrame(() => {
        this.galleySheet.classList.remove("rolling-in");
      });
      this.sound.play("paper_rustle", { volume: 0.72 });
    }
    renderGalley(edition) {
      this.galleyProofCode.textContent = edition.proofCode;
      this.galleyMasthead.textContent = edition.masthead;
      this.galleyVol.textContent = edition.volumeLine;
      this.galleyDate.textContent = edition.editionLine;
      this.galleyPrice.textContent = edition.priceLine;
      this.galleyHeadline.textContent = edition.headline;
      this.galleyByline.textContent = edition.byline;
      this.galleyBody.innerHTML = "";
      edition.paragraphs.forEach((segments, pIdx) => {
        const p = document.createElement("p");
        if (pIdx === 0) {
          const dl = document.createElement("span");
          dl.className = "dateline";
          dl.textContent = edition.dateline;
          p.appendChild(dl);
        }
        for (const seg of segments) {
          if (seg.type === "text") {
            p.appendChild(document.createTextNode(seg.text));
          } else {
            const span = seg.span;
            this.spanStatuses.set(span.id, "unmarked");
            this.spanLookup.set(span.id, span);
            const el = document.createElement("span");
            el.className = "inspect-span";
            el.textContent = span.originalText;
            el.dataset.spanId = span.id;
            el.tabIndex = 0;
            const openHandler = (ev) => {
              ev.stopPropagation();
              this.openProofCard(span, el);
            };
            el.addEventListener("click", openHandler);
            el.addEventListener("keydown", (ke) => {
              if (ke.key === "Enter" || ke.key === " ") {
                ke.preventDefault();
                this.openProofCard(span, el);
              }
            });
            this.spanElements.set(span.id, el);
            p.appendChild(el);
          }
        }
        this.galleyBody.appendChild(p);
      });
    }
    openProofCard(span, el) {
      if (this.screen !== "playing") return;
      const status = this.spanStatuses.get(span.id);
      if (status && status !== "unmarked") return;
      this.sound.unlockAndStartBgm();
      this.sound.play("ui_click", { volume: 0.55 });
      this.deskScene.pulseMagnifierMark();
      if (this.activeSpanEl) {
        this.activeSpanEl.classList.remove("active-inspect");
      }
      this.activeSpan = span;
      this.activeSpanEl = el;
      el.classList.add("active-inspect");
      this.proofQuote.textContent = `\u201C${span.originalText}\u201D`;
      this.proofNote.textContent = "";
      this.buildCategoryButtons();
      this.showStep1();
      this.proofBackdrop.classList.remove("hidden");
      this.galleySheet.classList.add("modal-paused");
      this.magnifierFollower.classList.add("hidden");
    }
    closeProofCard() {
      if (this.activeSpanEl) {
        this.activeSpanEl.classList.remove("active-inspect");
      }
      this.activeSpan = null;
      this.activeSpanEl = null;
      this.proofBackdrop.classList.add("hidden");
      this.galleySheet.classList.remove("modal-paused");
    }
    buildCategoryButtons() {
      this.proofCatGrid.innerHTML = "";
      ERROR_CATEGORIES.forEach((cat, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cat-btn";
        btn.textContent = `${idx + 1}. ${cat.label}`;
        btn.addEventListener("click", () => this.handleCategoryPick(cat.id));
        this.proofCatGrid.appendChild(btn);
      });
    }
    showStep1() {
      this.activeStep = 1;
      this.proofStep1.classList.remove("hidden");
      this.proofStep2.classList.add("hidden");
      this.proofBackBtn.classList.add("hidden");
    }
    showStep2(span) {
      this.activeStep = 2;
      this.proofStep1.classList.add("hidden");
      this.proofStep2.classList.remove("hidden");
      this.proofBackBtn.classList.remove("hidden");
      const catMeta = ERROR_CATEGORIES.find((c) => c.id === span.category);
      this.proofStep2Label.textContent = `Step 2 \u2014 Tagged [${catMeta?.label ?? "Error"}]. Pick the cleanest fix:`;
      this.proofFixList.innerHTML = "";
      const options = this.shuffleOptions(span.options ?? [], span.id);
      options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fix-btn";
        btn.textContent = `${idx + 1}. ${opt.text}`;
        btn.addEventListener("click", () => this.handleFixPick(opt));
        this.proofFixList.appendChild(btn);
      });
    }
    shuffleOptions(options, seedKey) {
      const copy = [...options];
      let hash = 0;
      for (let i = 0; i < seedKey.length; i++) {
        hash = hash * 31 + seedKey.charCodeAt(i) | 0;
      }
      for (let i = copy.length - 1; i > 0; i--) {
        hash = hash * 1664525 + 1013904223 | 0;
        const j = Math.abs(hash) % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }
    getElementCenter(el) {
      if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      const rect = el.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    handleCategoryPick(picked) {
      const span = this.activeSpan;
      const el = this.activeSpanEl;
      if (!span || !el) return;
      if (!span.isError) {
        this.falsePositives++;
        this.wrongAttempts++;
        this.streak = 0;
        this.applyStress(18, `False mark! That sentence was already correct. ${span.explanation}`);
        this.flashMistake(el);
        this.closeProofCard();
        return;
      }
      if (span.category === picked) {
        this.sound.play("pencil_mark", { volume: 0.72 });
        this.proofNote.textContent = "";
        this.showStep2(span);
      } else {
        this.wrongAttempts++;
        this.streak = 0;
        this.applyStress(12, `Wrong category tag! Look closer at what makes the phrase faulty.`);
        this.proofNote.textContent = "Not quite that error type \u2014 check the sentence carefully or press STET.";
      }
    }
    handleFixPick(opt) {
      const span = this.activeSpan;
      const el = this.activeSpanEl;
      if (!span || !el) return;
      if (opt.isCorrect) {
        this.correctAttempts++;
        this.errorsCaught++;
        this.streak++;
        const streakBonus = Math.min(this.streak - 1, 5) * 20;
        const gained = 120 + streakBonus;
        this.editionScore += gained;
        this.totalScore += gained;
        this.stress = Math.max(0, this.stress - 6);
        const catMeta = ERROR_CATEGORIES.find((c) => c.id === span.category);
        const shortTag = catMeta?.shortTag ?? "FIX";
        this.spanStatuses.set(span.id, "shimmering");
        this.spanCorrections.set(span.id, { fixedText: opt.text, shortTag });
        const center = this.getElementCenter(el);
        this.closeProofCard();
        el.classList.remove("active-inspect", "mistake-flash");
        el.classList.add("shimmering");
        el.textContent = opt.text;
        this.sound.play("gold_shimmer", { volume: 0.85 });
        this.deskScene.pulseMagnifierMark();
        this.deskScene.emitGoldBurst(center.x, center.y);
        this.setToast(`+${gained} Gold Ink! ${span.explanation}`, "good");
        this.updateHud();
        window.setTimeout(() => {
          if (this.spanStatuses.get(span.id) !== "shimmering") return;
          this.spanStatuses.set(span.id, "corrected");
          el.classList.remove("shimmering");
          el.classList.add("corrected");
          el.innerHTML = "";
          const del = document.createElement("span");
          del.className = "proof-del";
          del.textContent = span.originalText;
          const caret = document.createElement("span");
          caret.className = "proof-caret";
          caret.textContent = "^";
          const ins = document.createElement("span");
          ins.className = "proof-ins";
          ins.textContent = opt.text;
          const badge = document.createElement("span");
          badge.className = "proof-tag-mini";
          badge.textContent = shortTag;
          el.append(del, caret, ins, badge);
        }, 1050);
        if (this.errorsCaught >= this.errorsTotal) {
          this.setToast("All errors caught! Hit SEND TO PRESS to roll the edition!", "good");
        }
      } else {
        this.wrongAttempts++;
        this.streak = 0;
        this.applyStress(14, "That fix still leaves a flaw. Choose the cleanest editorial correction!");
        this.proofNote.textContent = "Still not the cleanest fix \u2014 try another option.";
      }
    }
    handleStetChoice() {
      const span = this.activeSpan;
      const el = this.activeSpanEl;
      if (!span || !el) return;
      if (!span.isError) {
        this.correctAttempts++;
        this.decoysStet++;
        this.editionScore += 35;
        this.totalScore += 35;
        this.stress = Math.max(0, this.stress - 3);
        this.spanStatuses.set(span.id, "stet");
        const center = this.getElementCenter(el);
        this.closeProofCard();
        el.classList.remove("active-inspect", "mistake-flash");
        el.classList.add("stet");
        const badge = document.createElement("span");
        badge.className = "stet-badge";
        badge.textContent = "STET";
        el.appendChild(badge);
        this.sound.play("stet_stamp", { volume: 0.72 });
        this.deskScene.emitGoldBurst(center.x, center.y);
        this.setToast(`+35 Sharp Eye (STET)! ${span.explanation}`, "good");
        this.updateHud();
      } else {
        this.wrongAttempts++;
        this.streak = 0;
        this.applyStress(14, "Wait\u2014there really IS an error in that phrase! Inspect it again.");
        this.proofNote.textContent = "Not STET! This phrase contains a genuine copy error.";
        this.flashMistake(el);
      }
    }
    flashMistake(el) {
      el.classList.add("mistake-flash");
      const center = this.getElementCenter(el);
      this.deskScene.emitRedBurst(center.x, center.y);
      window.setTimeout(() => el.classList.remove("mistake-flash"), 650);
    }
    applyStress(amount, toastMsg) {
      this.stress = Math.min(100, this.stress + amount);
      this.sound.play("supervisor_alert", { volume: 0.72 });
      this.setToast(toastMsg, "bad");
      this.updateHud();
      if (this.stress >= 100) {
        this.triggerGameOver("Stress maxed out! The Managing Editor halted the press run.");
        return;
      }
      if (this.stress >= 50 || amount >= 16) {
        const warnIdx = Math.min(
          SUPERVISOR_WARNINGS.length - 1,
          Math.floor(this.stress / 100 * SUPERVISOR_WARNINGS.length)
        );
        this.showSupervisorBubble(SUPERVISOR_WARNINGS[warnIdx], false);
      }
    }
    showSupervisorBubble(message, pin) {
      this.supervisorMsg.textContent = message;
      this.supervisorBubble.classList.remove("hidden");
      this.supervisorBubbleTimer = pin ? 999 : 3.4;
      this.deskScene.triggerSupervisorRush(pin);
    }
    hideSupervisorBubble() {
      this.supervisorBubble.classList.add("hidden");
      this.supervisorBubbleTimer = 0;
    }
    setToast(msg, tone) {
      this.feedbackToast.textContent = msg;
      this.feedbackToast.classList.remove("toast-good", "toast-bad");
      if (tone === "good") this.feedbackToast.classList.add("toast-good");
      if (tone === "bad") this.feedbackToast.classList.add("toast-bad");
    }
    submitGalley() {
      if (this.screen !== "playing") return;
      this.closeProofCard();
      this.magnifierFollower.classList.add("hidden");
      this.hideSupervisorBubble();
      this.deskScene.dismissSupervisor();
      this.screen = "printing";
      this.printingCountdown = 2.05;
      this.sound.play("press_roar", { volume: 0.92, jitter: 0 });
      this.deskScene.triggerPressRun();
      this.galleySheet.classList.add("rolling-out");
      const edition = GALLEY_EDITIONS[this.editionIndex];
      this.printingSub.textContent = `Locking ${edition.masthead} plates & rolling rotary presses...`;
      this.printingBanner.classList.remove("hidden");
    }
    finishPrinting() {
      this.printingBanner.classList.add("hidden");
      this.screen = "summary";
      const timeBonus = Math.round(this.timeRemaining) * 4;
      const cleanBonus = this.falsePositives === 0 && this.errorsCaught === this.errorsTotal ? 250 : 0;
      const missedPenalty = (this.errorsTotal - this.errorsCaught) * 40;
      const roundNet = Math.max(0, timeBonus + cleanBonus - missedPenalty);
      this.editionScore += roundNet;
      this.totalScore += roundNet;
      if (this.errorsCaught === this.errorsTotal) {
        this.editionsCompleted = Math.max(this.editionsCompleted, this.editionIndex + 1);
      }
      this.persistBestScore();
      const stats = {
        editionIndex: this.editionIndex,
        errorsTotal: this.errorsTotal,
        errorsCaught: this.errorsCaught,
        decoysTotal: this.decoysTotal,
        decoysStet: this.decoysStet,
        falsePositives: this.falsePositives,
        wrongAttempts: this.wrongAttempts,
        correctAttempts: this.correctAttempts,
        timeRemaining: this.timeRemaining,
        stress: this.stress,
        editionScore: this.editionScore
      };
      this.renderSummary(stats, false);
      this.updateHud();
    }
    triggerGameOver(reason) {
      this.closeProofCard();
      this.screen = "gameover";
      this.showSupervisorBubble("STOP THE PRESSES! Take a breather and try that proof again!", true);
      this.persistBestScore();
      const stats = {
        editionIndex: this.editionIndex,
        errorsTotal: this.errorsTotal,
        errorsCaught: this.errorsCaught,
        decoysTotal: this.decoysTotal,
        decoysStet: this.decoysStet,
        falsePositives: this.falsePositives,
        wrongAttempts: this.wrongAttempts,
        correctAttempts: this.correctAttempts,
        timeRemaining: this.timeRemaining,
        stress: this.stress,
        editionScore: this.editionScore
      };
      this.renderSummary(stats, true, reason);
    }
    renderSummary(stats, isGameOver, reason) {
      const totalTries = stats.correctAttempts + stats.wrongAttempts;
      const accuracy = totalTries > 0 ? Math.round(stats.correctAttempts / totalTries * 100) : 100;
      const catchRatio = stats.errorsTotal > 0 ? stats.errorsCaught / stats.errorsTotal : 1;
      let grade = "C \u2014 LATE EDITION";
      if (isGameOver) {
        grade = "PRESS HALTED";
      } else if (catchRatio === 1 && stats.falsePositives === 0 && accuracy >= 90) {
        grade = "S \u2014 GOLD PENCIL CHIEF";
      } else if (catchRatio >= 0.85 && accuracy >= 75) {
        grade = "A \u2014 FRONT-PAGE READY";
      } else if (catchRatio >= 0.65) {
        grade = "B \u2014 CLEAN PROOF";
      }
      const isFinalEdition = this.editionIndex + 1 >= GALLEY_EDITIONS.length;
      this.summaryKicker.textContent = isGameOver ? "Supervisor Intervention" : `Edition ${this.editionIndex + 1} of ${GALLEY_EDITIONS.length} Printed`;
      this.summaryTitle.textContent = isGameOver ? "PRESS RUN HALTED" : isFinalEdition ? "FULL SHIFT COMPLETE" : "EDITION PRINTED";
      this.summaryGrade.textContent = grade;
      this.summarySub.textContent = isGameOver ? reason ?? "Stress reached maximum before the galley cleared." : stats.errorsCaught === stats.errorsTotal ? `Every copy error caught before press lock! Total Shift Score: ${this.totalScore}.` : `${stats.errorsTotal - stats.errorsCaught} error(s) slipped into print. Total Shift Score: ${this.totalScore}.`;
      this.sumCaught.textContent = `${stats.errorsCaught} / ${stats.errorsTotal}`;
      this.sumAccuracy.textContent = `${accuracy}%`;
      this.sumFalse.textContent = stats.falsePositives === 0 ? "0 False!" : `${stats.falsePositives} False`;
      this.sumTime.textContent = this.formatTime(stats.timeRemaining);
      if (isGameOver) {
        this.summaryPrimaryBtn.textContent = "Retry Edition";
      } else if (isFinalEdition) {
        this.summaryPrimaryBtn.textContent = "Play New Shift";
      } else {
        this.summaryPrimaryBtn.textContent = "Next Edition";
      }
      this.summaryOverlay.classList.remove("hidden");
    }
    formatTime(sec) {
      const clamped = Math.max(0, Math.ceil(sec));
      const m = Math.floor(clamped / 60);
      const s = clamped % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    updateHud() {
      this.hudEdition.textContent = `${this.editionIndex + 1} / ${GALLEY_EDITIONS.length}`;
      this.hudErrors.textContent = `${this.errorsCaught} / ${this.errorsTotal}`;
      this.hudTimer.textContent = this.formatTime(this.timeRemaining);
      this.hudTimer.classList.toggle("urgent", this.timeRemaining <= 30 && this.screen === "playing");
      const pct = Math.round(this.stress);
      this.hudStressPct.textContent = `${pct}%`;
      this.hudStressFill.style.width = `${pct}%`;
      this.hudStressFill.classList.toggle("danger", pct >= 70);
      this.hudScore.textContent = String(this.totalScore);
      this.sendPressBtn.classList.toggle(
        "ready-glow",
        this.screen === "playing" && this.errorsCaught >= this.errorsTotal && this.errorsTotal > 0
      );
    }
    tick(dtSeconds) {
      if (this.paused) return;
      if (this.supervisorBubbleTimer > 0 && this.supervisorBubbleTimer < 500) {
        this.supervisorBubbleTimer -= dtSeconds;
        if (this.supervisorBubbleTimer <= 0) {
          this.hideSupervisorBubble();
        }
      }
      if (this.screen === "playing") {
        this.timeRemaining = Math.max(0, this.timeRemaining - dtSeconds);
        this.updateHud();
        if (this.timeRemaining <= 0) {
          this.submitGalley();
        }
      } else if (this.screen === "printing") {
        this.printingCountdown -= dtSeconds;
        if (this.printingCountdown <= 0) {
          this.finishPrinting();
        }
      }
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
    }
    getStateSnapshot() {
      const lives = Math.max(0, Math.ceil((100 - this.stress) / 25));
      return {
        screen: this.screen,
        score: this.totalScore,
        bestScore: this.bestScore,
        lives,
        stress: Math.round(this.stress),
        editionIndex: this.editionIndex,
        totalEditions: GALLEY_EDITIONS.length,
        errorsCaught: this.errorsCaught,
        errorsTotal: this.errorsTotal,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        falsePositives: this.falsePositives,
        streak: this.streak,
        muted: this.sound.isMuted(),
        player: {
          x: Math.round(this.pointerPos.x),
          y: Math.round(this.pointerPos.y)
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const sound = new SoundController();
    void sound.preload();
    const deskScene = new DeskScene();
    const ui = new UIController(sound, deskScene);
    const parent = document.getElementById("game-canvas-wrap");
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1a120b",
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
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    let lastTs = performance.now();
    const stepLoop = (now) => {
      const dt = Math.min((now - lastTs) / 1e3, 0.1);
      lastTs = now;
      ui.tick(dt);
      requestAnimationFrame(stepLoop);
    };
    requestAnimationFrame(stepLoop);
    window.game = {
      get state() {
        return ui.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          ui.tick(dt);
        }
      },
      pause() {
        ui.pause();
      },
      resume() {
        ui.resume();
      },
      startPressRun() {
        ui.startShift(0);
      },
      submitGalley() {
        ui.submitGalley();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLW4zT1ZUNC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9kZXNrU2NlbmUudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL2RhdGEvZWRpdGlvbnMudHMiLCAiLi4vc3JjL3VpQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBEZXNrU2NlbmUgfSBmcm9tICcuL2Rlc2tTY2VuZSc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFVJQ29udHJvbGxlciB9IGZyb20gJy4vdWlDb250cm9sbGVyJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmQucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGRlc2tTY2VuZSA9IG5ldyBEZXNrU2NlbmUoKTtcbiAgY29uc3QgdWkgPSBuZXcgVUlDb250cm9sbGVyKHNvdW5kLCBkZXNrU2NlbmUpO1xuXG4gIGNvbnN0IHBhcmVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcy13cmFwJykhO1xuXG4gIGNvbnN0IHBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudCxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzFhMTIwYicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2Rlc2tTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBwaGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBNYWluIHNpbXVsYXRpb24gbG9vcCBmb3IgY291bnRkb3duLCBwcmludGluZyB0cmFuc2l0aW9uLCBhbmQgc3VwZXJ2aXNvciBjYWxsb3V0XG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3Qgc3RlcExvb3AgPSAobm93OiBudW1iZXIpID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKChub3cgLSBsYXN0VHMpIC8gMTAwMCwgMC4xKTtcbiAgICBsYXN0VHMgPSBub3c7XG4gICAgdWkudGljayhkdCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHN0ZXBMb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHN0ZXBMb29wKTtcblxuICAvLyBSZWdpc3RlciBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHVpLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICB1aS50aWNrKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgdWkucGF1c2UoKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHVpLnJlc3VtZSgpO1xuICAgIH0sXG4gICAgc3RhcnRQcmVzc1J1bigpIHtcbiAgICAgIHVpLnN0YXJ0U2hpZnQoMCk7XG4gICAgfSxcbiAgICBzdWJtaXRHYWxsZXkoKSB7XG4gICAgICB1aS5zdWJtaXRHYWxsZXkoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5cbmludGVyZmFjZSBEdXN0TW90ZSB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYmFzZUFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBEZXNrU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJvbGxlclRvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwcm9wV2F0Y2ghOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIHByb3BJbmt3ZWxsITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBwcm9wV2VpZ2h0ITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBzdXBlcnZpc29yITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG1hZ25pZmllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIGR1c3RNb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHBvaW50ZXJUYXJnZXQgPSB7IHg6IDY0MCwgeTogMzYwIH07XG4gIHByaXZhdGUgaGFzUG9pbnRlciA9IGZhbHNlO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcHJlc3NTcGluVGltZSA9IDA7XG4gIHByaXZhdGUgcm9sbGVyQmFzZVkgPSA0ODtcbiAgcHJpdmF0ZSBzdXBlcnZpc29yVGltZXIgPSAwO1xuICBwcml2YXRlIHN1cGVydmlzb3JQaW5uZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzdXBlcnZpc29yVGFyZ2V0WCA9IDIwMDA7XG4gIHByaXZhdGUgc3VwZXJ2aXNvckJhc2VZID0gNDgwO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIG9uUmVhZHlDYWxsYmFjaz86ICgpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdEZXNrU2NlbmUnIH0pO1xuICB9XG5cbiAgc2V0UmVhZHlDYWxsYmFjayhjYjogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrID0gY2I7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29weV9kZXNrJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jb3B5X2Rlc2sucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdXBlcnZpc29yJywgJ2Fzc2V0cy9zcHJpdGVzL3N1cGVydmlzb3IucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtYWduaWZpZXJfcGVuY2lsJywgJ2Fzc2V0cy9zcHJpdGVzL21hZ25pZmllcl9wZW5jaWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwcmVzc19yb2xsZXInLCAnYXNzZXRzL3Nwcml0ZXMvcHJlc3Nfcm9sbGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnZGVza19wcm9wcycsICdhc3NldHMvc3ByaXRlcy9kZXNrX3Byb3BzX3NoZWV0XzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiAyNTYsXG4gICAgICBmcmFtZUhlaWdodDogMjU2LFxuICAgIH0pO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5wcmVzc1NwaW5UaW1lID0gMDtcbiAgICB0aGlzLnN1cGVydmlzb3JUaW1lciA9IDA7XG4gICAgdGhpcy5zdXBlcnZpc29yUGlubmVkID0gZmFsc2U7XG4gICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzID09PSB0cnVlO1xuXG4gICAgdGhpcy5lbnN1cmVQYXJ0aWNsZVRleHR1cmVzKCk7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UodyAvIDIsIGggLyAyLCAnY29weV9kZXNrJykuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBEZXNrIHByb3BzIGFyb3VuZCB0aGUgd29vZGVuL2ZlbHQgYm9yZGVyXG4gICAgdGhpcy5wcm9wV2F0Y2ggPSB0aGlzLmFkZC5zcHJpdGUoMCwgMCwgJ2Rlc2tfcHJvcHMnLCAwKS5zZXREZXB0aCgzKS5zZXRBbHBoYSgwLjk1KTtcbiAgICB0aGlzLnByb3BJbmt3ZWxsID0gdGhpcy5hZGQuc3ByaXRlKDAsIDAsICdkZXNrX3Byb3BzJywgMSkuc2V0RGVwdGgoMykuc2V0QWxwaGEoMC45NSk7XG4gICAgdGhpcy5wcm9wV2VpZ2h0ID0gdGhpcy5hZGQuc3ByaXRlKDAsIDAsICdkZXNrX3Byb3BzJywgMikuc2V0RGVwdGgoMykuc2V0QWxwaGEoMC45NSk7XG5cbiAgICAvLyBUb3Agcm90YXJ5IHByZXNzIHJvbGxlciBjeWxpbmRlclxuICAgIHRoaXMucm9sbGVyVG9wID0gdGhpcy5hZGQuaW1hZ2UodyAvIDIsIDQ4LCAncHJlc3Nfcm9sbGVyJykuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyBTdWJ0bGUgZmxvYXRpbmcgZHVzdCBtb3RlcyBpbiB0aGUgd2FybSBiYW5rZXIncyBsYW1wIGdsb3dcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIGNvbnN0IG1vdGUgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oTWF0aC5yb3VuZCh3ICogMC4xMiksIE1hdGgucm91bmQodyAqIDAuODgpKSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5CZXR3ZWVuKE1hdGgucm91bmQoaCAqIDAuMSksIE1hdGgucm91bmQoaCAqIDAuODUpKSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS40LCAzLjIpLFxuICAgICAgICAgIDB4ZmZlNmEzLFxuICAgICAgICAgIDAuMjVcbiAgICAgICAgKVxuICAgICAgICAuc2V0RGVwdGgoNCk7XG4gICAgICB0aGlzLmR1c3RNb3Rlcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBtb3RlLFxuICAgICAgICB2eDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC05LCA5KSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNSwgNiksXG4gICAgICAgIGJhc2VBbHBoYTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTQsIDAuMzYpLFxuICAgICAgICBwaGFzZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAsIE1hdGguUEkgKiAyKSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIE5ld3Nyb29tIFN1cGVydmlzb3IgKHNsaWRlcyBpbiBmcm9tIHJpZ2h0IGVkZ2Ugd2hlbiBzdHJlc3MgcmlzZXMpXG4gICAgdGhpcy5zdXBlcnZpc29yID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSh3ICsgMjYwLCBoICogMC43LCAnc3VwZXJ2aXNvcicpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCgxNSk7XG5cbiAgICAvLyBSZWQtcGVuY2lsIG1hZ25pZmllciB0b29sIGZvbGxvd2luZyBwb2ludGVyXG4gICAgdGhpcy5tYWduaWZpZXIgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHcgKiAwLjcyLCBoICogMC42NSwgJ21hZ25pZmllcl9wZW5jaWwnKVxuICAgICAgLnNldE9yaWdpbigwLjI4LCAwLjI1KVxuICAgICAgLnNldERlcHRoKDIwKVxuICAgICAgLnNldEFscGhhKHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gMCA6IDAuOTIpO1xuXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh3LCBoKTtcblxuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dFNjZW5lKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgb25SZXNpemUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2s/LigpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVQYXJ0aWNsZVRleHR1cmVzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2dvbGRfc3BhcmsnKSkge1xuICAgICAgY29uc3QgZyA9IHRoaXMubWFrZS5ncmFwaGljcyh7IHg6IDAsIHk6IDAgfSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZTE3ZCwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUoOCwgOCwgNyk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmZmZmZiwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUoOCwgOCwgMyk7XG4gICAgICBnLmdlbmVyYXRlVGV4dHVyZSgnZ29sZF9zcGFyaycsIDE2LCAxNik7XG4gICAgICBnLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygncmVkX3NwYXJrJykpIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLm1ha2UuZ3JhcGhpY3MoeyB4OiAwLCB5OiAwIH0pO1xuICAgICAgZy5maWxsU3R5bGUoMHhkOTJiMmIsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKDYsIDYsIDUpO1xuICAgICAgZy5nZW5lcmF0ZVRleHR1cmUoJ3JlZF9zcGFyaycsIDEyLCAxMik7XG4gICAgICBnLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnaW5rX21pc3QnKSkge1xuICAgICAgY29uc3QgZyA9IHRoaXMubWFrZS5ncmFwaGljcyh7IHg6IDAsIHk6IDAgfSk7XG4gICAgICBnLmZpbGxTdHlsZSgweDJhMjQxZCwgMC43NSk7XG4gICAgICBnLmZpbGxDaXJjbGUoMTAsIDEwLCA5KTtcbiAgICAgIGcuZ2VuZXJhdGVUZXh0dXJlKCdpbmtfbWlzdCcsIDIwLCAyMCk7XG4gICAgICBnLmRlc3Ryb3koKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciB2aWV3cG9ydCB3aXRoIGNvcHkgZGVzayBiYWNrZ3JvdW5kXG4gICAgY29uc3Qgc2NhbGVYID0gdyAvIHRoaXMuYmcud2lkdGg7XG4gICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuYmcuaGVpZ2h0O1xuICAgIGNvbnN0IGNvdmVyU2NhbGUgPSBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSk7XG4gICAgdGhpcy5iZy5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgLy8gUm90YXJ5IHByZXNzIHJvbGxlciBjZW50ZXJlZCBuZWFyIHRoZSB0b3AgZWRnZSB1bmRlciB0aGUgSFVEXG4gICAgY29uc3Qgcm9sbGVyVGFyZ2V0VyA9IE1hdGgubWluKHcgKiAwLjcyLCA3NDApO1xuICAgIGNvbnN0IHJvbGxlclNjYWxlID0gcm9sbGVyVGFyZ2V0VyAvIHRoaXMucm9sbGVyVG9wLndpZHRoO1xuICAgIHRoaXMucm9sbGVyQmFzZVkgPSBNYXRoLm1heCg2NiwgaCAqIDAuMTA1KTtcbiAgICB0aGlzLnJvbGxlclRvcC5zZXRQb3NpdGlvbih3IC8gMiwgdGhpcy5yb2xsZXJCYXNlWSkuc2V0U2NhbGUocm9sbGVyU2NhbGUpO1xuXG4gICAgLy8gRGVzayBwcm9wcyB0dWNrZWQgZ3JhY2VmdWxseSBpbnRvIHRoZSBvdXRlciBkZXNrIG1hcmdpbnNcbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDkwMCB8fCBoIDwgNTAwO1xuICAgIGNvbnN0IHByb3BTY2FsZSA9IGNvbXBhY3QgPyAwLjI0IDogMC4zNDtcbiAgICB0aGlzLnByb3BXYXRjaC5zZXRQb3NpdGlvbihNYXRoLm1heCg0OCwgdyAqIDAuMDY1KSwgTWF0aC5tYXgoMTE1LCBoICogMC4yMikpLnNldFNjYWxlKHByb3BTY2FsZSkuc2V0QW5nbGUoLTEwKTtcbiAgICB0aGlzLnByb3BJbmt3ZWxsLnNldFBvc2l0aW9uKE1hdGgubWF4KDQ4LCB3ICogMC4wNiksIGggLSBNYXRoLm1heCg5MiwgaCAqIDAuMTYpKS5zZXRTY2FsZShwcm9wU2NhbGUgKiAwLjk1KS5zZXRBbmdsZSg2KTtcbiAgICB0aGlzLnByb3BXZWlnaHQuc2V0UG9zaXRpb24odyAtIE1hdGgubWF4KDU0LCB3ICogMC4wNjUpLCBNYXRoLm1heCgxMjIsIGggKiAwLjI0KSkuc2V0U2NhbGUocHJvcFNjYWxlICogMC45Nik7XG5cbiAgICAvLyBTdXBlcnZpc29yIGFuY2hvcmVkIGF0IGJvdHRvbS1yaWdodFxuICAgIGNvbnN0IHN1cFNjYWxlID0gY29tcGFjdCA/IDAuMzggOiAwLjU2O1xuICAgIHRoaXMuc3VwZXJ2aXNvckJhc2VZID0gaCAtIDQyO1xuICAgIHRoaXMuc3VwZXJ2aXNvci5zZXRTY2FsZShzdXBTY2FsZSk7XG4gICAgaWYgKCF0aGlzLnN1cGVydmlzb3JQaW5uZWQgJiYgdGhpcy5zdXBlcnZpc29yVGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5zdXBlcnZpc29yVGFyZ2V0WCA9IHcgKyAyMjA7XG4gICAgICB0aGlzLnN1cGVydmlzb3Iuc2V0UG9zaXRpb24odGhpcy5zdXBlcnZpc29yVGFyZ2V0WCwgdGhpcy5zdXBlcnZpc29yQmFzZVkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1cGVydmlzb3JUYXJnZXRYID0gdyAtIChjb21wYWN0ID8gOTIgOiAxMzgpO1xuICAgICAgdGhpcy5zdXBlcnZpc29yLnNldFkodGhpcy5zdXBlcnZpc29yQmFzZVkpO1xuICAgIH1cblxuICAgIC8vIE1hZ25pZmllciBzY2FsZVxuICAgIGNvbnN0IG1hZ1NjYWxlID0gY29tcGFjdCA/IDAuMzYgOiAwLjQ4O1xuICAgIHRoaXMubWFnbmlmaWVyLnNldFNjYWxlKG1hZ1NjYWxlKTtcbiAgfVxuXG4gIHNldFBvaW50ZXJTY3JlZW5Qb3NpdGlvbihjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaGFzUG9pbnRlciA9IHRydWU7XG4gICAgdGhpcy5wb2ludGVyVGFyZ2V0LnggPSBjbGllbnRYO1xuICAgIHRoaXMucG9pbnRlclRhcmdldC55ID0gY2xpZW50WTtcbiAgfVxuXG4gIHNldERlc2tNYWduaWZpZXJWaXNpYmxlKHZpc2libGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5tYWduaWZpZXIpIHtcbiAgICAgIHRoaXMubWFnbmlmaWVyLnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgfVxuICB9XG5cbiAgcHVsc2VNYWduaWZpZXJNYXJrKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5tYWduaWZpZXIgfHwgdGhpcy5pc0NvYXJzZVBvaW50ZXIpIHJldHVybjtcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5tYWduaWZpZXIpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLm1hZ25pZmllcixcbiAgICAgIGFuZ2xlOiAtMTYsXG4gICAgICBkdXJhdGlvbjogOTAsXG4gICAgICB5b3lvOiB0cnVlLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG4gIH1cblxuICBlbWl0R29sZEJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnZ29sZF9zcGFyaycpKSByZXR1cm47XG4gICAgY29uc3QgZW1pdHRlciA9IHRoaXMuYWRkLnBhcnRpY2xlcyh4LCB5LCAnZ29sZF9zcGFyaycsIHtcbiAgICAgIHNwZWVkOiB7IG1pbjogNDUsIG1heDogMTc1IH0sXG4gICAgICBhbmdsZTogeyBtaW46IDAsIG1heDogMzYwIH0sXG4gICAgICBzY2FsZTogeyBzdGFydDogMC45NSwgZW5kOiAwIH0sXG4gICAgICBhbHBoYTogeyBzdGFydDogMSwgZW5kOiAwIH0sXG4gICAgICBsaWZlc3BhbjogeyBtaW46IDQyMCwgbWF4OiA4MjAgfSxcbiAgICAgIGdyYXZpdHlZOiA2MCxcbiAgICAgIHF1YW50aXR5OiAyMCxcbiAgICAgIGVtaXR0aW5nOiBmYWxzZSxcbiAgICB9KTtcbiAgICBlbWl0dGVyLnNldERlcHRoKDI1KTtcbiAgICBlbWl0dGVyLmV4cGxvZGUoMjIpO1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg5MDAsICgpID0+IGVtaXR0ZXIuZGVzdHJveSgpKTtcbiAgfVxuXG4gIGVtaXRSZWRCdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ3JlZF9zcGFyaycpKSByZXR1cm47XG4gICAgY29uc3QgZW1pdHRlciA9IHRoaXMuYWRkLnBhcnRpY2xlcyh4LCB5LCAncmVkX3NwYXJrJywge1xuICAgICAgc3BlZWQ6IHsgbWluOiA1NSwgbWF4OiAxNDUgfSxcbiAgICAgIGFuZ2xlOiB7IG1pbjogMCwgbWF4OiAzNjAgfSxcbiAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjksIGVuZDogMCB9LFxuICAgICAgYWxwaGE6IHsgc3RhcnQ6IDAuOTUsIGVuZDogMCB9LFxuICAgICAgbGlmZXNwYW46IDQyMCxcbiAgICAgIHF1YW50aXR5OiAxNCxcbiAgICAgIGVtaXR0aW5nOiBmYWxzZSxcbiAgICB9KTtcbiAgICBlbWl0dGVyLnNldERlcHRoKDI1KTtcbiAgICBlbWl0dGVyLmV4cGxvZGUoMTQpO1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg1MDAsICgpID0+IGVtaXR0ZXIuZGVzdHJveSgpKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0NSk7XG4gIH1cblxuICB0cmlnZ2VyU3VwZXJ2aXNvclJ1c2gocGluT25TY3JlZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDkwMCB8fCB0aGlzLnNjYWxlLmhlaWdodCA8IDUwMDtcbiAgICB0aGlzLnN1cGVydmlzb3JQaW5uZWQgPSBwaW5PblNjcmVlbjtcbiAgICB0aGlzLnN1cGVydmlzb3JUaW1lciA9IHBpbk9uU2NyZWVuID8gOTk5IDogMy40O1xuICAgIHRoaXMuc3VwZXJ2aXNvclRhcmdldFggPSB3IC0gKGNvbXBhY3QgPyA5MiA6IDEzOCk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwNTUpO1xuICB9XG5cbiAgZGlzbWlzc1N1cGVydmlzb3IoKTogdm9pZCB7XG4gICAgdGhpcy5zdXBlcnZpc29yUGlubmVkID0gZmFsc2U7XG4gICAgdGhpcy5zdXBlcnZpc29yVGltZXIgPSAwO1xuICAgIHRoaXMuc3VwZXJ2aXNvclRhcmdldFggPSB0aGlzLnNjYWxlLndpZHRoICsgMjQwO1xuICB9XG5cbiAgdHJpZ2dlclByZXNzUnVuKCk6IHZvaWQge1xuICAgIHRoaXMucHJlc3NTcGluVGltZSA9IDIuMjtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgzMjAsIDAuMDA2KTtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IHkgPSB0aGlzLnJvbGxlckJhc2VZICsgMTI7XG5cbiAgICBpZiAodGhpcy50ZXh0dXJlcy5leGlzdHMoJ2lua19taXN0JykpIHtcbiAgICAgIGNvbnN0IG1pc3QgPSB0aGlzLmFkZC5wYXJ0aWNsZXModyAvIDIsIHksICdpbmtfbWlzdCcsIHtcbiAgICAgICAgeDogeyBtaW46IC13ICogMC4yOCwgbWF4OiB3ICogMC4yOCB9LFxuICAgICAgICBzcGVlZFk6IHsgbWluOiAzNSwgbWF4OiAxMTUgfSxcbiAgICAgICAgc3BlZWRYOiB7IG1pbjogLTQwLCBtYXg6IDQwIH0sXG4gICAgICAgIHNjYWxlOiB7IHN0YXJ0OiAwLjcsIGVuZDogMS44IH0sXG4gICAgICAgIGFscGhhOiB7IHN0YXJ0OiAwLjUsIGVuZDogMCB9LFxuICAgICAgICBsaWZlc3BhbjogNzAwLFxuICAgICAgICBmcmVxdWVuY3k6IDQ1LFxuICAgICAgICBxdWFudGl0eTogMyxcbiAgICAgIH0pO1xuICAgICAgbWlzdC5zZXREZXB0aCgxOCk7XG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTU1MCwgKCkgPT4ge1xuICAgICAgICBtaXN0LnN0b3AoKTtcbiAgICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDc1MCwgKCkgPT4gbWlzdC5kZXN0cm95KCkpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudGV4dHVyZXMuZXhpc3RzKCdnb2xkX3NwYXJrJykpIHtcbiAgICAgIGNvbnN0IGdvbGQgPSB0aGlzLmFkZC5wYXJ0aWNsZXModyAvIDIsIHksICdnb2xkX3NwYXJrJywge1xuICAgICAgICB4OiB7IG1pbjogLXcgKiAwLjI1LCBtYXg6IHcgKiAwLjI1IH0sXG4gICAgICAgIHNwZWVkWTogeyBtaW46IDYwLCBtYXg6IDE5MCB9LFxuICAgICAgICBzcGVlZFg6IHsgbWluOiAtNzAsIG1heDogNzAgfSxcbiAgICAgICAgc2NhbGU6IHsgc3RhcnQ6IDAuOSwgZW5kOiAwIH0sXG4gICAgICAgIGFscGhhOiB7IHN0YXJ0OiAxLCBlbmQ6IDAgfSxcbiAgICAgICAgbGlmZXNwYW46IDgwMCxcbiAgICAgICAgZnJlcXVlbmN5OiA2MCxcbiAgICAgICAgcXVhbnRpdHk6IDIsXG4gICAgICB9KTtcbiAgICAgIGdvbGQuc2V0RGVwdGgoMTkpO1xuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDE0NTAsICgpID0+IHtcbiAgICAgICAgZ29sZC5zdG9wKCk7XG4gICAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg4NTAsICgpID0+IGdvbGQuZGVzdHJveSgpKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIC8vIEdlbnRsZSBkdXN0IG1vdGUgZHJpZnRcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG0uc3ByaXRlLnggKz0gbS52eCAqIGR0O1xuICAgICAgbS5zcHJpdGUueSArPSBtLnZ5ICogZHQ7XG4gICAgICBtLnNwcml0ZS5hbHBoYSA9IG0uYmFzZUFscGhhICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS40ICsgbS5waGFzZSkgKiAwLjA5O1xuICAgICAgaWYgKG0uc3ByaXRlLnggPCAtMTApIG0uc3ByaXRlLnggPSB3ICsgMTA7XG4gICAgICBpZiAobS5zcHJpdGUueCA+IHcgKyAxMCkgbS5zcHJpdGUueCA9IC0xMDtcbiAgICAgIGlmIChtLnNwcml0ZS55IDwgLTEwKSBtLnNwcml0ZS55ID0gaCArIDEwO1xuICAgICAgaWYgKG0uc3ByaXRlLnkgPiBoICsgMTApIG0uc3ByaXRlLnkgPSAtMTA7XG4gICAgfVxuXG4gICAgLy8gUm90YXJ5IHByZXNzIHJvbGxlciBhbmltYXRpb25cbiAgICBpZiAodGhpcy5wcmVzc1NwaW5UaW1lID4gMCkge1xuICAgICAgdGhpcy5wcmVzc1NwaW5UaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5wcmVzc1NwaW5UaW1lIC0gZHQpO1xuICAgICAgY29uc3Qgaml0dGVyID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNTgpICogMy41O1xuICAgICAgY29uc3Qgc2NhbGVZV2F2ZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0MikgKiAwLjA0NTtcbiAgICAgIHRoaXMucm9sbGVyVG9wLnNldFkodGhpcy5yb2xsZXJCYXNlWSArIGppdHRlcik7XG4gICAgICB0aGlzLnJvbGxlclRvcC5zY2FsZVkgPSBNYXRoLmFicyh0aGlzLnJvbGxlclRvcC5zY2FsZVgpICogc2NhbGVZV2F2ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgaWRsZUh1bSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMikgKiAwLjg7XG4gICAgICB0aGlzLnJvbGxlclRvcC5zZXRZKHRoaXMucm9sbGVyQmFzZVkgKyBpZGxlSHVtKTtcbiAgICAgIHRoaXMucm9sbGVyVG9wLnNjYWxlWSA9IE1hdGguYWJzKHRoaXMucm9sbGVyVG9wLnNjYWxlWCk7XG4gICAgfVxuXG4gICAgLy8gU3VwZXJ2aXNvciBzbGlkZSAmIGJvYlxuICAgIGlmICghdGhpcy5zdXBlcnZpc29yUGlubmVkICYmIHRoaXMuc3VwZXJ2aXNvclRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zdXBlcnZpc29yVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5zdXBlcnZpc29yVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnN1cGVydmlzb3JUYXJnZXRYID0gdyArIDI0MDtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zdXBlcnZpc29yLnggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5zdXBlcnZpc29yLngsIHRoaXMuc3VwZXJ2aXNvclRhcmdldFgsIE1hdGgubWluKDEsIGR0ICogOCkpO1xuICAgIGlmICh0aGlzLnN1cGVydmlzb3JUaW1lciA+IDAgfHwgdGhpcy5zdXBlcnZpc29yUGlubmVkKSB7XG4gICAgICB0aGlzLnN1cGVydmlzb3IueSA9IHRoaXMuc3VwZXJ2aXNvckJhc2VZICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTQpICogMy41O1xuICAgIH1cblxuICAgIC8vIFJlc3RpbmcgZGVzayBtYWduaWZpZXIgc3VidGxlIGlkbGUgc2hlZW4gKERPTSBmb2xsb3dlciBoYW5kbGVzIGFjdGl2ZSBnYWxsZXkgaW5zcGVjdGlvbilcbiAgICBpZiAodGhpcy5tYWduaWZpZXIpIHtcbiAgICAgIHRoaXMubWFnbmlmaWVyLnggPSB3IC0gTWF0aC5tYXgoNzYsIHcgKiAwLjA4KTtcbiAgICAgIHRoaXMubWFnbmlmaWVyLnkgPSBoIC0gTWF0aC5tYXgoMTA2LCBoICogMC4xNykgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjYpICogMjtcbiAgICB9XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3BlbmNpbF9tYXJrJ1xuICB8ICdwYXBlcl9ydXN0bGUnXG4gIHwgJ2dvbGRfc2hpbW1lcidcbiAgfCAnc3VwZXJ2aXNvcl9hbGVydCdcbiAgfCAncHJlc3Nfcm9hcidcbiAgfCAndWlfY2xpY2snXG4gIHwgJ3N0ZXRfc3RhbXAnO1xuXG5leHBvcnQgY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdyZWRfcGVuY2lsX2RlYWRsaW5lX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL25ld3Nyb29tX2JnbS5tcDMnLFxuICAgICAgICBwZW5jaWxfbWFyazogJ2Fzc2V0cy9hdWRpby9wZW5jaWxfbWFyay53YXYnLFxuICAgICAgICBwYXBlcl9ydXN0bGU6ICdhc3NldHMvYXVkaW8vcGFwZXJfcnVzdGxlLndhdicsXG4gICAgICAgIGdvbGRfc2hpbW1lcjogJ2Fzc2V0cy9hdWRpby9nb2xkX3NoaW1tZXIud2F2JyxcbiAgICAgICAgc3VwZXJ2aXNvcl9hbGVydDogJ2Fzc2V0cy9hdWRpby9zdXBlcnZpc29yX2FsZXJ0LndhdicsXG4gICAgICAgIHByZXNzX3JvYXI6ICdhc3NldHMvYXVkaW8vcHJlc3Nfcm9hci53YXYnLFxuICAgICAgICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxuICAgICAgICBzdGV0X3N0YW1wOiAnYXNzZXRzL2F1ZGlvL3N0ZXRfc3RhbXAud2F2JyxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzIGVudmlyb25tZW50cyB3aXRob3V0IGF1ZGlvIGRldmljZVxuICAgIH1cbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI2LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjc4LFxuICAgICAgcmF0ZTogb3B0cz8ucmF0ZSA/PyAxLFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiZXhwb3J0IHR5cGUgRXJyb3JDYXRlZ29yeSA9XG4gIHwgJ2hvbW9waG9uZSdcbiAgfCAnc3ViamVjdC12ZXJiJ1xuICB8ICdjb21tYS1zcGxpY2UnXG4gIHwgJ2RhbmdsaW5nLW1vZGlmaWVyJ1xuICB8ICdzcGVsbGluZy1jYXBzJ1xuICB8ICdjb25jaXNpb24nO1xuXG5leHBvcnQgaW50ZXJmYWNlIENhdGVnb3J5TWV0YSB7XG4gIGlkOiBFcnJvckNhdGVnb3J5O1xuICBsYWJlbDogc3RyaW5nO1xuICBzaG9ydFRhZzogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgRVJST1JfQ0FURUdPUklFUzogQ2F0ZWdvcnlNZXRhW10gPSBbXG4gIHsgaWQ6ICdob21vcGhvbmUnLCBsYWJlbDogJ0hvbW9waG9uZScsIHNob3J0VGFnOiAnSE9NJyB9LFxuICB7IGlkOiAnc3ViamVjdC12ZXJiJywgbGFiZWw6ICdTdWJqZWN0LVZlcmInLCBzaG9ydFRhZzogJ1MtVicgfSxcbiAgeyBpZDogJ2NvbW1hLXNwbGljZScsIGxhYmVsOiAnQ29tbWEgU3BsaWNlJywgc2hvcnRUYWc6ICdDUycgfSxcbiAgeyBpZDogJ2RhbmdsaW5nLW1vZGlmaWVyJywgbGFiZWw6ICdEYW5nbGluZyBNb2RpZmllcicsIHNob3J0VGFnOiAnRE0nIH0sXG4gIHsgaWQ6ICdzcGVsbGluZy1jYXBzJywgbGFiZWw6ICdTcGVsbGluZyAvIENhcHMnLCBzaG9ydFRhZzogJ1NQL0NBUCcgfSxcbiAgeyBpZDogJ2NvbmNpc2lvbicsIGxhYmVsOiAnQ29uY2lzaW9uJywgc2hvcnRUYWc6ICdDT05DJyB9LFxuXTtcblxuZXhwb3J0IGludGVyZmFjZSBGaXhPcHRpb24ge1xuICB0ZXh0OiBzdHJpbmc7XG4gIGlzQ29ycmVjdDogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBJbnNwZWN0YWJsZVNwYW4ge1xuICBpZDogc3RyaW5nO1xuICBvcmlnaW5hbFRleHQ6IHN0cmluZztcbiAgaXNFcnJvcjogYm9vbGVhbjtcbiAgY2F0ZWdvcnk/OiBFcnJvckNhdGVnb3J5O1xuICBvcHRpb25zPzogRml4T3B0aW9uW107XG4gIGV4cGxhbmF0aW9uOiBzdHJpbmc7XG59XG5cbmV4cG9ydCB0eXBlIFBhcmFncmFwaFNlZ21lbnQgPVxuICB8IHsgdHlwZTogJ3RleHQnOyB0ZXh0OiBzdHJpbmcgfVxuICB8IHsgdHlwZTogJ3NwYW4nOyBzcGFuOiBJbnNwZWN0YWJsZVNwYW4gfTtcblxuZXhwb3J0IGludGVyZmFjZSBHYWxsZXlFZGl0aW9uIHtcbiAgaWQ6IHN0cmluZztcbiAgbWFzdGhlYWQ6IHN0cmluZztcbiAgdm9sdW1lTGluZTogc3RyaW5nO1xuICBlZGl0aW9uTGluZTogc3RyaW5nO1xuICBwcmljZUxpbmU6IHN0cmluZztcbiAgcHJvb2ZDb2RlOiBzdHJpbmc7XG4gIGhlYWRsaW5lOiBzdHJpbmc7XG4gIGJ5bGluZTogc3RyaW5nO1xuICBkYXRlbGluZTogc3RyaW5nO1xuICBkZWFkbGluZVNlY29uZHM6IG51bWJlcjtcbiAgcGFyYWdyYXBoczogUGFyYWdyYXBoU2VnbWVudFtdW107XG59XG5cbmV4cG9ydCB0eXBlIFNwYW5TdGF0dXMgPSAndW5tYXJrZWQnIHwgJ3NoaW1tZXJpbmcnIHwgJ2NvcnJlY3RlZCcgfCAnc3RldCc7XG5cbmV4cG9ydCB0eXBlIEdhbWVTY3JlZW4gPSAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ3ByaW50aW5nJyB8ICdzdW1tYXJ5JyB8ICdnYW1lb3Zlcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUm91bmRTdGF0cyB7XG4gIGVkaXRpb25JbmRleDogbnVtYmVyO1xuICBlcnJvcnNUb3RhbDogbnVtYmVyO1xuICBlcnJvcnNDYXVnaHQ6IG51bWJlcjtcbiAgZGVjb3lzVG90YWw6IG51bWJlcjtcbiAgZGVjb3lzU3RldDogbnVtYmVyO1xuICBmYWxzZVBvc2l0aXZlczogbnVtYmVyO1xuICB3cm9uZ0F0dGVtcHRzOiBudW1iZXI7XG4gIGNvcnJlY3RBdHRlbXB0czogbnVtYmVyO1xuICB0aW1lUmVtYWluaW5nOiBudW1iZXI7XG4gIHN0cmVzczogbnVtYmVyO1xuICBlZGl0aW9uU2NvcmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBTYXZlRGF0YSB7XG4gIHNjaGVtYVZlcnNpb246IG51bWJlcjtcbiAgYmVzdFNjb3JlOiBudW1iZXI7XG4gIGVkaXRpb25zQ29tcGxldGVkOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZVN0YXRlU25hcHNob3Qge1xuICBzY3JlZW46IEdhbWVTY3JlZW47XG4gIHNjb3JlOiBudW1iZXI7XG4gIGJlc3RTY29yZTogbnVtYmVyO1xuICBsaXZlczogbnVtYmVyO1xuICBzdHJlc3M6IG51bWJlcjtcbiAgZWRpdGlvbkluZGV4OiBudW1iZXI7XG4gIHRvdGFsRWRpdGlvbnM6IG51bWJlcjtcbiAgZXJyb3JzQ2F1Z2h0OiBudW1iZXI7XG4gIGVycm9yc1RvdGFsOiBudW1iZXI7XG4gIHRpbWVSZW1haW5pbmc6IG51bWJlcjtcbiAgZmFsc2VQb3NpdGl2ZXM6IG51bWJlcjtcbiAgc3RyZWFrOiBudW1iZXI7XG4gIG11dGVkOiBib29sZWFuO1xuICBwbGF5ZXI6IHtcbiAgICB4OiBudW1iZXI7XG4gICAgeTogbnVtYmVyO1xuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZTogR2FtZVN0YXRlU25hcHNob3Q7XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgc3RhcnRQcmVzc1J1bigpOiB2b2lkO1xuICBzdWJtaXRHYWxsZXkoKTogdm9pZDtcbn1cblxuZGVjbGFyZSBnbG9iYWwge1xuICBpbnRlcmZhY2UgV2luZG93IHtcbiAgICBnYW1lPzogR2FtZUhhbmRsZTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdhbGxleUVkaXRpb24gfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHQUxMRVlfRURJVElPTlM6IEdhbGxleUVkaXRpb25bXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBFRElUSU9OIDE6IFRIRSBNT1JOSU5HIENIUk9OSUNMRSAoOCBlcnJvcnMgKyA1IGFscmVhZHktY29ycmVjdCBkZWNveXMpXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnZWRpdGlvbi0xJyxcbiAgICBtYXN0aGVhZDogJ1RIRSBNT1JOSU5HIENIUk9OSUNMRScsXG4gICAgdm9sdW1lTGluZTogJ1ZPTC4gTFhJSSBcdTIwMTQgTk8uIDE0JyxcbiAgICBlZGl0aW9uTGluZTogJ0ZJTkFMIENJVFkgRURJVElPTicsXG4gICAgcHJpY2VMaW5lOiAnRklWRSBDRU5UUycsXG4gICAgcHJvb2ZDb2RlOiAnR0FMTEVZICMxMDQgXHUyMDE0IENPUFkgREVTSyBGSU5BTCcsXG4gICAgaGVhZGxpbmU6ICdIYXJib3IgQnJpZGdlIFJlb3BlbnMgQWhlYWQgb2YgU2NoZWR1bGUnLFxuICAgIGJ5bGluZTogJ0J5IENsYXJhIEhvbGxvd2F5LCBNZXRybyBEZXNrJyxcbiAgICBkYXRlbGluZTogJ0JBWVNJREUgXHUyMDE0JyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDE1MCxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICBbXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnQ29tbXV0ZXJzIGNoZWVyZWQgYXQgZGF3biBhcyBjaXR5IGVuZ2luZWVycyBzd3VuZyBvcGVuIHRoZSBnYXRlcyBvZiB0aGUgbmV3bHkgcmVpbmZvcmNlZCBIYXJib3IgQnJpZGdlLiAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMS0xJyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ1RoZSBjcmV3IG9mIHN0cnVjdHVyYWwgZW5naW5lZXJzIGhhdmUgZmluaXNoZWQnLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnc3ViamVjdC12ZXJiJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVGhlIGNyZXcgb2Ygc3RydWN0dXJhbCBlbmdpbmVlcnMgaGFzIGZpbmlzaGVkJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1RoZSBjcmV3IG9mIHN0cnVjdHVyYWwgZW5naW5lZXJzIHdlcmUgZmluaXNoaW5nJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgY3JldyBvZiBzdHJ1Y3R1cmFsIGVuZ2luZWVycyBhcmUgZmluaXNoZWQnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdTaW5ndWxhciBzdWJqZWN0IFwiY3Jld1wiIHRha2VzIHRoZSBzaW5ndWxhciB2ZXJiIFwiaGFzIGZpbmlzaGVkLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyB0aGUgc3RlZWwgZGVja2luZyB0aHJlZSB3ZWVrcyBhaGVhZCBvZiB0aGUgd2ludGVyIHRpbWV0YWJsZS4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTEtZDEnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnRmVycnkgb3BlcmF0b3JzIGFkanVzdGVkIHRoZWlyIG1vcm5pbmcgc2NoZWR1bGVzJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdBbHJlYWR5IGNvcnJlY3QhIFwiVGhlaXJcIiBwcm9wZXJseSBzaG93cyBwb3NzZXNzaW9uIGZvciBcIkZlcnJ5IG9wZXJhdG9ycy5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgdG8gZWFzZSBkb3dudG93biBjb25nZXN0aW9uLicgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnTG9jYWwgbWVyY2hhbnRzIGV4cGVjdCBhIHNoYXJwIHJpc2UgaW4gZm9vdCB0cmFmZmljLCBub3RpbmcgdGhhdCB0aGUgcmVwYWlycyB3aWxsIGhhdmUgYSBsYXN0aW5nICcgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UxLTInLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnYWZmZWN0IG9uIHdhdGVyZnJvbnQgc2hvcHMnLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnaG9tb3Bob25lJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnZWZmZWN0IG9uIHdhdGVyZnJvbnQgc2hvcHMnLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnYWZmZWN0aW5nIG9uIHdhdGVyZnJvbnQgc2hvcHMnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ2luZmVjdCBvbiB3YXRlcmZyb250IHNob3BzJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVXNlIHRoZSBub3VuIFwiZWZmZWN0XCIgZm9yIGEgcmVzdWx0OyBcImFmZmVjdFwiIGlzIHVzdWFsbHkgYSB2ZXJiLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgYWxsIHdpbnRlciBsb25nLicgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMS0zJyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ1RyYWZmaWMgbW92ZWQgc21vb3RobHkgYWNyb3NzIHRoZSBzcGFuLCBkcml2ZXJzIGhvbmtlZCBpbiBjZWxlYnJhdGlvbi4nLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnY29tbWEtc3BsaWNlJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVHJhZmZpYyBtb3ZlZCBzbW9vdGhseSBhY3Jvc3MgdGhlIHNwYW4sIGFuZCBkcml2ZXJzIGhvbmtlZCBpbiBjZWxlYnJhdGlvbi4nLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVHJhZmZpYyBtb3ZlZCBzbW9vdGhseSwgYWNyb3NzIHRoZSBzcGFuIGRyaXZlcnMgaG9ua2VkIGluIGNlbGVicmF0aW9uLicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVHJhZmZpYyBtb3ZlZCBzbW9vdGhseSBhY3Jvc3MgdGhlIHNwYW4gZHJpdmVycyBob25rZWQgaW4gY2VsZWJyYXRpb24uJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVHdvIGluZGVwZW5kZW50IGNsYXVzZXMgY2Fubm90IGJlIGpvaW5lZCB3aXRoIG9ubHkgYSBjb21tYTsgYWRkIGEgY29uanVuY3Rpb24gb3Igc2VtaWNvbG9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMS00JyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ1dhbGtpbmcgYWxvbmcgdGhlIG5ldyBwZWRlc3RyaWFuIGxhbmUsIHRoZSBoYXJib3Igc2t5bGluZSBzcGFya2xlZCBpbiB0aGUgbWlzdC4nLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnZGFuZ2xpbmctbW9kaWZpZXInLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdXYWxraW5nIGFsb25nIHRoZSBuZXcgcGVkZXN0cmlhbiBsYW5lLCBqb2dnZXJzIHdhdGNoZWQgdGhlIGhhcmJvciBza3lsaW5lIHNwYXJrbGUgaW4gdGhlIG1pc3QuJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1dhbGtpbmcgYWxvbmcgdGhlIG5ldyBwZWRlc3RyaWFuIGxhbmUsIHRoZSBtaXN0IHNwYXJrbGVkIG92ZXIgdGhlIHNreWxpbmUuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgaGFyYm9yIHNreWxpbmUsIHdhbGtpbmcgYWxvbmcgdGhlIG5ldyBwZWRlc3RyaWFuIGxhbmUsIHNwYXJrbGVkLicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1RoZSBza3lsaW5lIGNhbm5vdCB3YWxrISBQbGFjZSB0aGUgYWN0dWFsIHdhbGtlciAoXCJqb2dnZXJzXCIpIHJpZ2h0IGFmdGVyIHRoZSBpbnRyb2R1Y3RvcnkgcGhyYXNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMS1kMicsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdOZWl0aGVyIHRoZSBtYXlvciBub3IgdGhlIGNvdW5jaWwgbWVtYmVycyBleHBlY3RlZCcsXG4gICAgICAgICAgICBpc0Vycm9yOiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQWxyZWFkeSBjb3JyZWN0ISBXaXRoIFwibmVpdGhlci4uLm5vcixcIiB0aGUgdmVyYiBhZ3JlZXMgd2l0aCB0aGUgbmVhcmVyIHN1YmplY3QgKFwibWVtYmVyc1wiKS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIHN1Y2ggYnJpc2sgcHJvZ3Jlc3MgYWZ0ZXIgT2N0b2JlciBzdG9ybXMuJyB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdJbnNwZWN0b3JzIGNoZWNrZWQgZXZlcnkgc3VzcGVuc2lvbiBjYWJsZSB0byB2ZXJpZnkgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTEtNScsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6IFwiaXQncyB0ZW5zaW9uIHJhdGluZ1wiLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnaG9tb3Bob25lJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnaXRzIHRlbnNpb24gcmF0aW5nJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogXCJpdHMnIHRlbnNpb24gcmF0aW5nXCIsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnaXQgaXMgdGVuc2lvbiByYXRpbmcnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdcIkl0c1wiIGlzIHBvc3Nlc3NpdmU7IFwiaXRcXCdzXCIgaXMgYSBjb250cmFjdGlvbiBtZWFuaW5nIFwiaXQgaXMuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIGJlZm9yZSBjZXJ0aWZ5aW5nIHRoZSBicmlkZ2UgZm9yIGhlYXZ5IHRyYW5zaXQgYnVzZXMuJyB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UxLTYnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnRWFjaCBvZiB0aGUgZm91ciB0b2xsYm9vdGhzIGFyZSBlcXVpcHBlZCcsXG4gICAgICAgICAgICBpc0Vycm9yOiB0cnVlLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdzdWJqZWN0LXZlcmInLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdFYWNoIG9mIHRoZSBmb3VyIHRvbGxib290aHMgaXMgZXF1aXBwZWQnLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnRWFjaCBvZiB0aGUgZm91ciB0b2xsYm9vdGhzIHdlcmUgZXF1aXBwZWQnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ0VhY2ggb2YgdGhlIGZvdXIgdG9sbGJvb3RocyBoYXZlIGVxdWlwcGVkJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnXCJFYWNoXCIgaXMgYWx3YXlzIHNpbmd1bGFyIGFuZCByZXF1aXJlcyB0aGUgc2luZ3VsYXIgdmVyYiBcImlzIGVxdWlwcGVkLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyB3aXRoIGF1dG9tYXRlZCBsaWdodGluZyBzZW5zb3JzLicgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnT2ZmaWNpYWxzIGFubm91bmNlZCB0aGF0ICcgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UxLTcnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnYSBzZXBlcmF0ZSByaWJib24tY3V0dGluZyBjZXJlbW9ueScsXG4gICAgICAgICAgICBpc0Vycm9yOiB0cnVlLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdzcGVsbGluZy1jYXBzJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnYSBzZXBhcmF0ZSByaWJib24tY3V0dGluZyBjZXJlbW9ueScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdhIHNlcGFyZXRlIHJpYmJvbi1jdXR0aW5nIGNlcmVtb255JywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdhIFNlcGVyYXRlIHJpYmJvbi1jdXR0aW5nIGNlcmVtb255JywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnXCJTZXBhcmF0ZVwiIGlzIHNwZWxsZWQgd2l0aCBhbiBcImFcIiBpbiB0aGUgbWlkZGxlIChzZXAtYS1yYXRlKS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIHdpbGwgaG9ub3IgdGhlIGlyb253b3JrZXJzIG9uIFNhdHVyZGF5LicgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMS1kMycsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdBbHRob3VnaCB0aGUgd2luZCBzdGF5ZWQgYnJpc2ssIHNwZWN0YXRvcnMgbGluZ2VyZWQgYnkgdGhlIHJhaWwuJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdBbHJlYWR5IGNvcnJlY3QhIERlcGVuZGVudCBjbGF1c2UgZm9sbG93ZWQgYnkgYSBjb21tYSBhbmQgaW5kZXBlbmRlbnQgY2xhdXNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnVHJhbnNpdCBvZmZpY2lhbHMgcHJvbWlzZWQgdGhhdCAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMS04JyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ2F0IHRoaXMgY3VycmVudCBwb2ludCBpbiB0aW1lLCBidXNlcyB3aWxsIHJlc3VtZScsXG4gICAgICAgICAgICBpc0Vycm9yOiB0cnVlLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdjb25jaXNpb24nLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdidXNlcyB3aWxsIG5vdyByZXN1bWUnLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnYXQgdGhpcyBleGFjdCBwcmVzZW50IG1vbWVudCBvZiB0aW1lLCBidXNlcyB3aWxsIHJlc3VtZScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnY3VycmVudGx5IGF0IHRoaXMgcG9pbnQgaW4gdGltZSwgYnVzZXMgd2lsbCByZXN1bWUnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdcIkF0IHRoaXMgY3VycmVudCBwb2ludCBpbiB0aW1lXCIgaXMgd29yZHkgZmlsbGVyOyBcIm5vd1wiIGNvbnZleXMgdGhlIHNhbWUgbWVhbmluZyBjbGVhbmx5LicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgcmVndWxhciBleHByZXNzIHJvdXRlcy4nIH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTEtZDQnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnVGhlIEJheXNpZGUgSGlzdG9yaWNhbCBTb2NpZXR5IGFyY2hpdmVkIGJsdWVwcmludHMnLFxuICAgICAgICAgICAgaXNFcnJvcjogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ0FscmVhZHkgY29ycmVjdCEgUHJvcGVyIG9yZ2FuaXphdGlvbiBuYW1lcyBhcmUgY2FwaXRhbGl6ZWQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBmcm9tIHRoZSAxOTM4IGRlZGljYXRpb24uJyB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UxLWQ1JyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ0VuZ2luZWVycyBjcmVkaXRlZCBjYXJlZnVsIHBsYW5uaW5nIGZvciB0aGUgZWFybHkgZmluaXNoLicsXG4gICAgICAgICAgICBpc0Vycm9yOiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQWxyZWFkeSBjb3JyZWN0ISBDbGVhciwgY29uY2lzZSwgYW5kIGdyYW1tYXRpY2FsbHkgc291bmQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICBdLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gRURJVElPTiAyOiBUSEUgRVZFTklORyBESVNQQVRDSCAoOSBlcnJvcnMgKyA1IGFscmVhZHktY29ycmVjdCBkZWNveXMpXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnZWRpdGlvbi0yJyxcbiAgICBtYXN0aGVhZDogJ1RIRSBFVkVOSU5HIERJU1BBVENIJyxcbiAgICB2b2x1bWVMaW5lOiAnVk9MLiBYTFZJSUkgXHUyMDE0IE5PLiAyMTknLFxuICAgIGVkaXRpb25MaW5lOiAnTEFURSBOSUdIVCBFRElUSU9OJyxcbiAgICBwcmljZUxpbmU6ICdGSVZFIENFTlRTJyxcbiAgICBwcm9vZkNvZGU6ICdHQUxMRVkgIzIwOSBcdTIwMTQgUFJFU1MgTE9DSyBJTiAzIE1JTicsXG4gICAgaGVhZGxpbmU6ICdDaXR5IE9ic2VydmF0b3J5IFRyYWNrcyBSYXJlIEVtZXJhbGQgQ29tZXQnLFxuICAgIGJ5bGluZTogJ0J5IEFydGh1ciBGaW5jaCwgU2NpZW5jZSBEZXNrJyxcbiAgICBkYXRlbGluZTogJ0NSRVNUVklFVyBcdTIwMTQnLFxuICAgIGRlYWRsaW5lU2Vjb25kczogMTY1LFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIFtcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdIdW5kcmVkcyBvZiBzdGFyZ2F6ZXJzIGdhdGhlcmVkIG9uIE9ic2VydmF0b3J5IEhpbGwgbGFzdCBuaWdodCBhcyBhc3Ryb25vbWVycyBhaW1lZCAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMi0xJyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ3RoZXJlIGJyYXNzIHRlbGVzY29wZXMgdG93YXJkIHRoZSBub3J0aGVybiBob3Jpem9uJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ2hvbW9waG9uZScsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ3RoZWlyIGJyYXNzIHRlbGVzY29wZXMgdG93YXJkIHRoZSBub3J0aGVybiBob3Jpem9uJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogXCJ0aGV5J3JlIGJyYXNzIHRlbGVzY29wZXMgdG93YXJkIHRoZSBub3J0aGVybiBob3Jpem9uXCIsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAndGhlaXJzIGJyYXNzIHRlbGVzY29wZXMgdG93YXJkIHRoZSBub3J0aGVybiBob3Jpem9uJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVXNlIHBvc3Nlc3NpdmUgXCJ0aGVpcixcIiBub3QgbG9jYXRpb24gd29yZCBcInRoZXJlLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJy4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTItZDEnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnVGhlIGNvbWV0LCB3aGljaCBvcmJpdHMgdGhlIHN1biBldmVyeSBmb3VyIGNlbnR1cmllcywnLFxuICAgICAgICAgICAgaXNFcnJvcjogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ0FscmVhZHkgY29ycmVjdCEgTm9uZXNzZW50aWFsIHJlbGF0aXZlIGNsYXVzZSBpcyBwcm9wZXJseSBzZXQgb2ZmIHdpdGggY29tbWFzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgZ2xvd2VkIGZhaW50bHkgYWJvdmUgdGhlIHBpbmUgcmlkZ2UuJyB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UyLTInLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnUGVlcmluZyB0aHJvdWdoIHRoZSBtYWluIGxlbnMsIHRoZSBnbG93aW5nIHRhaWwgbG9va2VkIGxpa2Ugc3B1biBzaWx2ZXIuJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ2RhbmdsaW5nLW1vZGlmaWVyJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnUGVlcmluZyB0aHJvdWdoIHRoZSBtYWluIGxlbnMsIHZpc2l0b3JzIHNhdyBhIGdsb3dpbmcgdGFpbCBsaWtlIHNwdW4gc2lsdmVyLicsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdQZWVyaW5nIHRocm91Z2ggdGhlIG1haW4gbGVucywgc3B1biBzaWx2ZXIgbG9va2VkIGxpa2UgdGhlIGdsb3dpbmcgdGFpbC4nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1RoZSBnbG93aW5nIHRhaWwsIHBlZXJpbmcgdGhyb3VnaCB0aGUgbWFpbiBsZW5zLCBsb29rZWQgbGlrZSBzaWx2ZXIuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlIGNvbWV0XFwncyB0YWlsIGNhbm5vdCBwZWVyIHRocm91Z2ggYSBsZW5zOyBuYW1lIHRoZSBvYnNlcnZlcnMgKFwidmlzaXRvcnNcIikgcmlnaHQgYWZ0ZXIgdGhlIG1vZGlmaWVyLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTItMycsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdUaGUgZG9tZSByb3RhdGVkIHNsb3dseSwgdGhlIGNyb3dkIGZlbGwgc2lsZW50LicsXG4gICAgICAgICAgICBpc0Vycm9yOiB0cnVlLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdjb21tYS1zcGxpY2UnLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgZG9tZSByb3RhdGVkIHNsb3dseTsgdGhlIGNyb3dkIGZlbGwgc2lsZW50LicsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgZG9tZSByb3RhdGVkIHNsb3dseSB0aGUgY3Jvd2QgZmVsbCBzaWxlbnQuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgZG9tZSwgcm90YXRlZCBzbG93bHksIHRoZSBjcm93ZCBmZWxsIHNpbGVudC4nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdKb2luIHR3byBjb21wbGV0ZSBzZW50ZW5jZXMgd2l0aCBhIHNlbWljb2xvbiBvciBhIGNvbW1hIHBsdXMgY29uanVuY3Rpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdEaXJlY3RvciBFdmVseW4gUGFyayBub3RlZCB0aGF0ICcgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UyLTQnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnYSBjb2xsZWN0aW9uIG9mIGdsYXNzIHN0YXIgcGxhdGVzIHdlcmUgZGlzcGxheWVkJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ3N1YmplY3QtdmVyYicsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ2EgY29sbGVjdGlvbiBvZiBnbGFzcyBzdGFyIHBsYXRlcyB3YXMgZGlzcGxheWVkJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ2EgY29sbGVjdGlvbiBvZiBnbGFzcyBzdGFyIHBsYXRlcyBhcmUgZGlzcGxheWVkJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdhIGNvbGxlY3Rpb24gb2YgZ2xhc3Mgc3RhciBwbGF0ZXMgaGF2ZSBkaXNwbGF5ZWQnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdTaW5ndWxhciBzdWJqZWN0IFwiY29sbGVjdGlvblwiIHJlcXVpcmVzIHRoZSBzaW5ndWxhciB2ZXJiIFwid2FzIGRpc3BsYXllZC5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgaW4gdGhlIHJvdHVuZGEgZm9yIHZpc2l0aW5nIHN0dWRlbnRzLiAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMi1kMicsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdIaWdoIGNsb3VkcyBkcmlmdGVkIGVhc3QgYmVmb3JlIG1pZG5pZ2h0LCcsXG4gICAgICAgICAgICBpc0Vycm9yOiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQWxyZWFkeSBjb3JyZWN0ISBDbGVhciBwaHJhc2luZyBhbmQgcHVuY3R1YXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBsZWF2aW5nIGNyaXNwIHNraWVzIHVudGlsIGRhd24uJyB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdWb2x1bnRlZXJzIHJlbWluZGVkIGZhbWlsaWVzIHRoYXQgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTItNScsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICd0aGUgb2JzZXJ2YXRvcnkgaXMgZmFydGhlciB0aGFuJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdBbHJlYWR5IGNvcnJlY3QhIFwiRmFydGhlclwiIHByb3Blcmx5IHJlZmVycyB0byBwaHlzaWNhbCBkaXN0YW5jZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIHRoZSBsb3dlciBwYXJraW5nIHRlcnJhY2UsIHNvIGZsYXNobGlnaHRzIHdlcmUgaGFuZGVkIG91dC4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTItNicsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdMb2NhbCBzY2llbmNlIGNsdWJzIHBsYW4gdG8gbWVldCBuZXh0IHR1ZXNkYXknLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnc3BlbGxpbmctY2FwcycsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ0xvY2FsIHNjaWVuY2UgY2x1YnMgcGxhbiB0byBtZWV0IG5leHQgVHVlc2RheScsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdMb2NhbCBTY2llbmNlIENsdWJzIHBsYW4gdG8gbWVldCBuZXh0IHR1ZXNkYXknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ0xvY2FsIHNjaWVuY2UgY2x1YnMgcGxhbiB0byBtZWV0IE5leHQgVHVlc2RheScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ0RheXMgb2YgdGhlIHdlZWsgKFwiVHVlc2RheVwiKSBtdXN0IGFsd2F5cyBiZSBjYXBpdGFsaXplZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIHRvIGNvbXBhcmUgc2tldGNoZXMgb2YgdGhlIG51Y2xldXMuJyB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdCZWNhdXNlIHRoZSBjb21ldCBtb3ZlcyAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMi03JyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ3Bhc3QgSnVwaXRlciBxdWlja2VyIHRoZW4gZWFybGllciBjaGFydHMgcHJlZGljdGVkJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ2hvbW9waG9uZScsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ3Bhc3QgSnVwaXRlciBxdWlja2VyIHRoYW4gZWFybGllciBjaGFydHMgcHJlZGljdGVkJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ3Bhc3NlZCBKdXBpdGVyIHF1aWNrZXIgdGhlbiBlYXJsaWVyIGNoYXJ0cyBwcmVkaWN0ZWQnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ3Bhc3QgSnVwaXRlciBxdWlja2VyIHRoZXJlIGVhcmxpZXIgY2hhcnRzIHByZWRpY3RlZCcsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1VzZSBcInRoYW5cIiBmb3IgY29tcGFyaXNvbnM7IFwidGhlblwiIHJlZmVycyB0byB0aW1lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcsIHN0YWZmIHVwZGF0ZWQgdGhlIHB1YmxpYyB2aWV3aW5nIGNhbGVuZGFyLiAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMi04JyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ1RoZSB2aWV3aW5nIGRlY2sgd2lsbCByZW1haW4gY29tcGxldGVseSBhbmQgdG90YWxseSBvcGVuJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ2NvbmNpc2lvbicsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1RoZSB2aWV3aW5nIGRlY2sgd2lsbCByZW1haW4gb3BlbicsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgdmlld2luZyBkZWNrIHdpbGwgcmVtYWluIGZ1bGx5IGFuZCBjb21wbGV0ZWx5IG9wZW4nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1RoZSB2aWV3aW5nIGRlY2sgd2lsbCBzdGF5IHRvdGFsbHkgYW5kIHV0dGVybHkgb3BlbicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1wiQ29tcGxldGVseSBhbmQgdG90YWxseVwiIGFyZSByZWR1bmRhbnQgbW9kaWZpZXJzOyBjdXQgdGhlbSBmb3IgY3Jpc3AgbmV3c3BhcGVyIGNvcHkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyB0aHJvdWdoIEZyaWRheSBuaWdodC4nIH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTItOScsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdTdHVkZW50cyByZWNvcmRlZCB0aGUgbWVhc3VyZW1lbnRzLCB0aGV5IGFsc28gcGhvdG9ncmFwaGVkIHRoZSBob3Jpem9uLicsXG4gICAgICAgICAgICBpc0Vycm9yOiB0cnVlLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdjb21tYS1zcGxpY2UnLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdTdHVkZW50cyByZWNvcmRlZCB0aGUgbWVhc3VyZW1lbnRzIGFuZCBwaG90b2dyYXBoZWQgdGhlIGhvcml6b24uJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1N0dWRlbnRzIHJlY29yZGVkLCB0aGUgbWVhc3VyZW1lbnRzLCB0aGV5IHBob3RvZ3JhcGhlZCB0aGUgaG9yaXpvbi4nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1N0dWRlbnRzIHJlY29yZGVkIHRoZSBtZWFzdXJlbWVudHMgdGhleSBhbHNvIHBob3RvZ3JhcGhlZCB0aGUgaG9yaXpvbi4nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdGaXggdGhlIGNvbW1hIHNwbGljZSBieSBjb21iaW5pbmcgaW50byBhIGNsZWFuIGNvbXBvdW5kIHByZWRpY2F0ZSBvciB1c2luZyBhIHNlbWljb2xvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnICcgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UyLWQ0JyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ1BhcmsgcHJhaXNlZCB0aGUgeW91bmcgb2JzZXJ2ZXJzIGZvciB0aGVpciBwYXRpZW5jZScsXG4gICAgICAgICAgICBpc0Vycm9yOiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQWxyZWFkeSBjb3JyZWN0ISBQcm9wZXIgdmVyYiB0ZW5zZSBhbmQgcHJvbm91biBhZ3JlZW1lbnQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJywgY2FsbGluZyB0aGUgbmlnaHQgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTItMTAnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnYSB0cnVlbHkgdW5mb3JnZXR0YWJsZSBjZWxlc3RpYWwgc2hvdy4nLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnc3BlbGxpbmctY2FwcycsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ2EgdHJ1bHkgdW5mb3JnZXR0YWJsZSBjZWxlc3RpYWwgc2hvdy4nLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnYSB0cnVsZXkgdW5mb3JnZXR0YWJsZSBjZWxlc3RpYWwgc2hvdy4nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ2EgdHJ1ZWxleSB1bmZvcmdldHRhYmxlIGNlbGVzdGlhbCBzaG93LicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1wiVHJ1bHlcIiBkcm9wcyB0aGUgc2lsZW50IFwiZVwiIGZyb20gXCJ0cnVlLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMi1kNScsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdBZG1pc3Npb24gcmVtYWlucyBmcmVlIGZvciBhbGwgY2l0eSByZXNpZGVudHMuJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdBbHJlYWR5IGNvcnJlY3QhIENsZWFuLCBkaXJlY3QgY2xvc2luZyBzZW50ZW5jZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBFRElUSU9OIDM6IFRIRSBTVU5EQVkgR0FaRVRURSAoMTAgZXJyb3JzICsgNiBhbHJlYWR5LWNvcnJlY3QgZGVjb3lzKVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2VkaXRpb24tMycsXG4gICAgbWFzdGhlYWQ6ICdUSEUgU1VOREFZIEdBWkVUVEUnLFxuICAgIHZvbHVtZUxpbmU6ICdWT0wuIExYWFggXHUyMDE0IE5PLiA0MicsXG4gICAgZWRpdGlvbkxpbmU6ICdTVU5EQVkgU1BFQ0lBTCBFRElUSU9OJyxcbiAgICBwcmljZUxpbmU6ICdURU4gQ0VOVFMnLFxuICAgIHByb29mQ29kZTogJ0dBTExFWSAjMzE4IFx1MjAxNCBGSU5BTCBQUkVTUyBSVU4nLFxuICAgIGhlYWRsaW5lOiAnQm90YW5pY2FsIENvbnNlcnZhdG9yeSBVbnZlaWxzIFJlc3RvcmVkIEdsYXNzIERvbWUnLFxuICAgIGJ5bGluZTogJ0J5IE1pcmlhbSBWYW5jZSwgQ2l2aWMgRmVhdHVyZXMnLFxuICAgIGRhdGVsaW5lOiAnT0FLUklER0UgXHUyMDE0JyxcbiAgICBkZWFkbGluZVNlY29uZHM6IDE4MCxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICBbXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnU3VubGlnaHQgcG91cmVkIHRocm91Z2ggdHdvIHRob3VzYW5kIGhhbmQtZml0dGVkIHBhbmVzIHllc3RlcmRheSBhcyB0aGUgQ2l2aWMgQ29uc2VydmF0b3J5IHJlb3BlbmVkIGl0cyBWaWN0b3JpYW4gcGFsbSBob3VzZS4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtMScsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdUaGUgbGlzdCBvZiByYXJlIHRyb3BpY2FsIGZlcm5zIGFyZSBwb3N0ZWQnLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnc3ViamVjdC12ZXJiJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVGhlIGxpc3Qgb2YgcmFyZSB0cm9waWNhbCBmZXJucyBpcyBwb3N0ZWQnLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVGhlIGxpc3Qgb2YgcmFyZSB0cm9waWNhbCBmZXJucyB3ZXJlIHBvc3RlZCcsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVGhlIGxpc3Qgb2YgcmFyZSB0cm9waWNhbCBmZXJucyBoYXZlIHBvc3RlZCcsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1Npbmd1bGFyIHN1YmplY3QgXCJsaXN0XCIgdGFrZXMgdGhlIHNpbmd1bGFyIHZlcmIgXCJpcyBwb3N0ZWQuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIGJlc2lkZSB0aGUgaXJvbiBhcmNod2F5LiAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMy1kMScsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdCb3RhbmlzdHMgY2FyZWZ1bGx5IGFjY2xpbWF0ZWQgZXZlcnkgb3JjaGlkJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdBbHJlYWR5IGNvcnJlY3QhIENsZWFyIGFjdGl2ZSB2b2ljZSBhbmQgYWNjdXJhdGUgc3BlbGxpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBkdXJpbmcgdGhlIHNpeC1tb250aCByZXN0b3JhdGlvbi4nIH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJ0FyY2hpdGVjdHMgZGVzaWduZWQgdmVudHMgc28gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtMicsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICd3YXJtIGFpciBjYW4gcmlzZSB3aXRob3V0IGxvb3NpbmcgaHVtaWRpdHknLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnaG9tb3Bob25lJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnd2FybSBhaXIgY2FuIHJpc2Ugd2l0aG91dCBsb3NpbmcgaHVtaWRpdHknLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnd2FybSBhaXIgY2FuIHJpc2Ugd2l0aG91dCBsb29zZWQgaHVtaWRpdHknLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ3dhcm0gYWlyIGNhbiByaXNlIHdpdGhvdXQgbG9zc2luZyBodW1pZGl0eScsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1wiTG9zaW5nXCIgbWVhbnMgY2Vhc2luZyB0byByZXRhaW47IFwibG9vc2luZ1wiIG1lYW5zIHVudHlpbmcgb3IgcmVsZWFzaW5nLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgZHVyaW5nIEp1bHkgaGVhdCB3YXZlcy4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtMycsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdTdHJvbGxpbmcgYmVuZWF0aCB0aGUgYmFueWFuIGNhbm9weSwgdGhlIHNjZW50IG9mIGphc21pbmUgZ3JlZXRlZCBldmVyeSBndWVzdC4nLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnZGFuZ2xpbmctbW9kaWZpZXInLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdTdHJvbGxpbmcgYmVuZWF0aCB0aGUgYmFueWFuIGNhbm9weSwgZ3Vlc3RzIGluaGFsZWQgdGhlIHNjZW50IG9mIGphc21pbmUuJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1N0cm9sbGluZyBiZW5lYXRoIHRoZSBiYW55YW4gY2Fub3B5LCBqYXNtaW5lIGdyZWV0ZWQgZXZlcnkgZ3Vlc3QuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgc2NlbnQgb2YgamFzbWluZSwgc3Ryb2xsaW5nIGJlbmVhdGggdGhlIGNhbm9weSwgZ3JlZXRlZCBndWVzdHMuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQSBzY2VudCBjYW5ub3Qgc3Ryb2xsISBQbGFjZSBcImd1ZXN0c1wiIGltbWVkaWF0ZWx5IGFmdGVyIHRoZSBwYXJ0aWNpcGlhbCBwaHJhc2UuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UzLTQnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnUmFpbndhdGVyIGZlZWRzIHRoZSBjb3VydHlhcmQgZm91bnRhaW4sIGl0IGFsc28gd2F0ZXJzIHRoZSBjaXRydXMgZ3JvdmUuJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ2NvbW1hLXNwbGljZScsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ1JhaW53YXRlciBmZWVkcyB0aGUgY291cnR5YXJkIGZvdW50YWluLCBhbmQgaXQgYWxzbyB3YXRlcnMgdGhlIGNpdHJ1cyBncm92ZS4nLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnUmFpbndhdGVyIGZlZWRzLCB0aGUgY291cnR5YXJkIGZvdW50YWluIGl0IGFsc28gd2F0ZXJzIHRoZSBjaXRydXMgZ3JvdmUuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdSYWlud2F0ZXIgZmVlZHMgdGhlIGNvdXJ0eWFyZCBmb3VudGFpbiBpdCBhbHNvIHdhdGVycyB0aGUgY2l0cnVzIGdyb3ZlLicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgIF0sXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ0FkZCBhIGNvb3JkaW5hdGluZyBjb25qdW5jdGlvbiAoXCJhbmRcIikgYWZ0ZXIgdGhlIGNvbW1hIHRvIGZpeCB0aGUgY29tbWEgc3BsaWNlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtZDInLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnQWx0aG91Z2ggdGhlIHByb2plY3QgcmVxdWlyZWQgY3VzdG9tIGlyb253b3JrLCcsXG4gICAgICAgICAgICBpc0Vycm9yOiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQWxyZWFkeSBjb3JyZWN0ISBJbnRyb2R1Y3Rvcnkgc3Vib3JkaW5hdGUgY2xhdXNlIHdpdGggcHJvcGVyIGNvbW1hLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgcHJpdmF0ZSBncmFudHMgY292ZXJlZCB0aGUgZW50aXJlIGJ1ZGdldC4nIH0sXG4gICAgICBdLFxuICAgICAgW1xuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJ0hlYWQgY3VyYXRvciBUaG9tYXMgUmVlZCBzYWlkICcgfSxcbiAgICAgICAge1xuICAgICAgICAgIHR5cGU6ICdzcGFuJyxcbiAgICAgICAgICBzcGFuOiB7XG4gICAgICAgICAgICBpZDogJ2UzLTUnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnaGlzIHN0YWZmIHdpbGwgZ2xhZGx5IHJlY2lldmUgc2Nob29sIHRvdXJzJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ3NwZWxsaW5nLWNhcHMnLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdoaXMgc3RhZmYgd2lsbCBnbGFkbHkgcmVjZWl2ZSBzY2hvb2wgdG91cnMnLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnaGlzIHN0YWZmIHdpbGwgZ2xhZGx5IHJlY2V2ZSBzY2hvb2wgdG91cnMnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ2hpcyBzdGFmZiB3aWxsIGdsYWRseSByZWNpdmUgc2Nob29sIHRvdXJzJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnUmVtZW1iZXIgXCJpIGJlZm9yZSBlLCBleGNlcHQgYWZ0ZXIgY1wiOiBcInJlY2VpdmUuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIGV2ZXJ5IHdlZWtkYXkgbW9ybmluZy4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtNicsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdFdmVyeW9uZSBhbW9uZyB0aGUgdm9sdW50ZWVycyBicmluZycsXG4gICAgICAgICAgICBpc0Vycm9yOiB0cnVlLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdzdWJqZWN0LXZlcmInLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdFdmVyeW9uZSBhbW9uZyB0aGUgdm9sdW50ZWVycyBicmluZ3MnLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnRXZlcnlvbmUgYW1vbmcgdGhlIHZvbHVudGVlcnMgYXJlIGJyaW5naW5nJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdFdmVyeW9uZSBhbW9uZyB0aGUgdm9sdW50ZWVycyB3ZXJlIGJyaW5naW5nJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnSW5kZWZpbml0ZSBwcm9ub3VuIFwiRXZlcnlvbmVcIiBpcyBzaW5ndWxhciBhbmQgdGFrZXMgXCJicmluZ3MuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIHllYXJzIG9mIGhvcnRpY3VsdHVyZSBleHBlcmllbmNlLicgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnVmlzaXRvcnMgYXNrZWQgd2hldGhlciAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMy03JyxcbiAgICAgICAgICAgIG9yaWdpbmFsVGV4dDogJ3RoZSBjb25zZXJ2YXRvcnkgc2l0cyBuZWFyIG9ha3JpZGdlIHJpdmVyJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ3NwZWxsaW5nLWNhcHMnLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICd0aGUgY29uc2VydmF0b3J5IHNpdHMgbmVhciBPYWtyaWRnZSBSaXZlcicsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICd0aGUgQ29uc2VydmF0b3J5IHNpdHMgbmVhciBvYWtyaWRnZSByaXZlcicsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgICAgICAgICAgeyB0ZXh0OiAndGhlIGNvbnNlcnZhdG9yeSBzaXRzIG5lYXIgT2FrcmlkZ2Ugcml2ZXInLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdDYXBpdGFsaXplIGJvdGggd29yZHMgaW4gYSBzcGVjaWZpYyBnZW9ncmFwaGljIHByb3BlciBub3VuIChcIk9ha3JpZGdlIFJpdmVyXCIpLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcsIGFuZCBndWlkZXMgcG9pbnRlZCBvdXQgdGhlIHNoYWRlZCBmb290cGF0aC4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtZDMnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnVGhlIGhpc3RvcmljIGNsb2NrIHRvd2VyIGNoaW1lcyBvbiB0aGUgaG91ci4nLFxuICAgICAgICAgICAgaXNFcnJvcjogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ0FscmVhZHkgY29ycmVjdCEgUHJvcGVyIHN1YmplY3QtdmVyYiBhZ3JlZW1lbnQgYW5kIGNsZWFyIHdvcmRpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICAgIFtcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICdSZWVkIGFkZGVkIHRoYXQgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtOCcsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICd0aGUgZ2xhc3MgcGFuZXMgcmVmbGVjdCB0byBtdWNoIGdsYXJlJyxcbiAgICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgICAgICBjYXRlZ29yeTogJ2hvbW9waG9uZScsXG4gICAgICAgICAgICBvcHRpb25zOiBbXG4gICAgICAgICAgICAgIHsgdGV4dDogJ3RoZSBnbGFzcyBwYW5lcyByZWZsZWN0IHRvbyBtdWNoIGdsYXJlJywgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgICAgICAgIHsgdGV4dDogJ3RoZSBnbGFzcyBwYW5lcyByZWZsZWN0IHR3byBtdWNoIGdsYXJlJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICd0aGUgZ2xhc3MgcGFuZXMgcmVmbGVjdCB0byBtYW55IGdsYXJlJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgXSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVXNlIFwidG9vXCIgdG8gbWVhbiBcImV4Y2Vzc2l2ZWx5XCI7IFwidG9cIiBpcyBhIHByZXBvc2l0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgdW5sZXNzIGNhbnZhcyBzaGFkZXMgYXJlIGxvd2VyZWQgYXQgbm9vbi4gJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtOScsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdJbiBvcmRlciB0byBiZSBhYmxlIHRvIHByb3RlY3QgdGhlIHNlZWRsaW5ncywnLFxuICAgICAgICAgICAgaXNFcnJvcjogdHJ1ZSxcbiAgICAgICAgICAgIGNhdGVnb3J5OiAnY29uY2lzaW9uJyxcbiAgICAgICAgICAgIG9wdGlvbnM6IFtcbiAgICAgICAgICAgICAgeyB0ZXh0OiAnVG8gcHJvdGVjdCB0aGUgc2VlZGxpbmdzLCcsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdGb3IgdGhlIHB1cnBvc2Ugb2YgYmVpbmcgYWJsZSB0byBwcm90ZWN0IHRoZSBzZWVkbGluZ3MsJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdJbiBvcmRlciB0byBoYXZlIHRoZSBhYmlsaXR5IHRvIHByb3RlY3QgdGhlIHNlZWRsaW5ncywnLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdSZXBsYWNlIHdvcmR5IFwiSW4gb3JkZXIgdG8gYmUgYWJsZSB0b1wiIHdpdGggYSBjcmlzcCBpbmZpbml0aXZlOiBcIlRvIHByb3RlY3QuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICAgIHsgdHlwZTogJ3RleHQnLCB0ZXh0OiAnIGdhcmRlbmVycyBtaXN0IHRoZSBiZWRzIHR3aWNlIGRhaWx5LicgfSxcbiAgICAgIF0sXG4gICAgICBbXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMy0xMCcsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdUaGUgYnJhc3MgcGxhcXVlcyBzaGluZSBicmlnaHRseSwgdGhlIHdvb2RlbiBiZW5jaGVzIHNtZWxsIG9mIGNlZGFyLicsXG4gICAgICAgICAgICBpc0Vycm9yOiB0cnVlLFxuICAgICAgICAgICAgY2F0ZWdvcnk6ICdjb21tYS1zcGxpY2UnLFxuICAgICAgICAgICAgb3B0aW9uczogW1xuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgYnJhc3MgcGxhcXVlcyBzaGluZSBicmlnaHRseTsgdGhlIHdvb2RlbiBiZW5jaGVzIHNtZWxsIG9mIGNlZGFyLicsIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgYnJhc3MgcGxhcXVlcyBzaGluZSBicmlnaHRseSB0aGUgd29vZGVuIGJlbmNoZXMgc21lbGwgb2YgY2VkYXIuJywgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICAgICAgICB7IHRleHQ6ICdUaGUgYnJhc3MgcGxhcXVlcywgc2hpbmUgYnJpZ2h0bHksIHRoZSB3b29kZW4gYmVuY2hlcyBzbWVsbCBvZiBjZWRhci4nLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgICAgICBdLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdTZXBhcmF0ZSB0aGUgdHdvIGluZGVwZW5kZW50IGNsYXVzZXMgd2l0aCBhIHNlbWljb2xvbiBvciBwZXJpb2QuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyAnIH0sXG4gICAgICAgIHtcbiAgICAgICAgICB0eXBlOiAnc3BhbicsXG4gICAgICAgICAgc3Bhbjoge1xuICAgICAgICAgICAgaWQ6ICdlMy1kNCcsXG4gICAgICAgICAgICBvcmlnaW5hbFRleHQ6ICdXZWVrZW5kIGNvbmNlcnRzIHdpbGwgYmVnaW4gbmV4dCBtb250aCwnLFxuICAgICAgICAgICAgaXNFcnJvcjogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ0FscmVhZHkgY29ycmVjdCEgQ2xlYW4gZ3JhbW1hciBhbmQgcHVuY3R1YXRpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgICB7IHR5cGU6ICd0ZXh0JywgdGV4dDogJyBmZWF0dXJpbmcgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtZDUnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnbXVzaWNpYW5zIGZyb20gdGhlIG11bmljaXBhbCBjaGFtYmVyIGVuc2VtYmxlLicsXG4gICAgICAgICAgICBpc0Vycm9yOiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQWxyZWFkeSBjb3JyZWN0ISBObyBjYXBpdGFsaXphdGlvbiBvciBhZ3JlZW1lbnQgZXJyb3JzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAgeyB0eXBlOiAndGV4dCcsIHRleHQ6ICcgJyB9LFxuICAgICAgICB7XG4gICAgICAgICAgdHlwZTogJ3NwYW4nLFxuICAgICAgICAgIHNwYW46IHtcbiAgICAgICAgICAgIGlkOiAnZTMtZDYnLFxuICAgICAgICAgICAgb3JpZ2luYWxUZXh0OiAnVGlja2V0cyBtYXkgYmUgcmVzZXJ2ZWQgYXQgdGhlIG1haW4gZ2F0ZS4nLFxuICAgICAgICAgICAgaXNFcnJvcjogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ0FscmVhZHkgY29ycmVjdCEgQ2xlYXIsIGNvbmNpc2UgY2xvc2luZyBsaW5lLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBjb3VudEVkaXRpb25TcGFucyhlZGl0aW9uOiBHYWxsZXlFZGl0aW9uKTogeyBlcnJvcnM6IG51bWJlcjsgZGVjb3lzOiBudW1iZXIgfSB7XG4gIGxldCBlcnJvcnMgPSAwO1xuICBsZXQgZGVjb3lzID0gMDtcbiAgZm9yIChjb25zdCBwYXJhIG9mIGVkaXRpb24ucGFyYWdyYXBocykge1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIHBhcmEpIHtcbiAgICAgIGlmIChzZWcudHlwZSA9PT0gJ3NwYW4nKSB7XG4gICAgICAgIGlmIChzZWcuc3Bhbi5pc0Vycm9yKSBlcnJvcnMrKztcbiAgICAgICAgZWxzZSBkZWNveXMrKztcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHsgZXJyb3JzLCBkZWNveXMgfTtcbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgRVJST1JfQ0FURUdPUklFUyxcbiAgdHlwZSBFcnJvckNhdGVnb3J5LFxuICB0eXBlIEZpeE9wdGlvbixcbiAgdHlwZSBHYWxsZXlFZGl0aW9uLFxuICB0eXBlIEdhbWVTY3JlZW4sXG4gIHR5cGUgR2FtZVN0YXRlU25hcHNob3QsXG4gIHR5cGUgSW5zcGVjdGFibGVTcGFuLFxuICB0eXBlIFJvdW5kU3RhdHMsXG4gIHR5cGUgU2F2ZURhdGEsXG4gIHR5cGUgU3BhblN0YXR1cyxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBHQUxMRVlfRURJVElPTlMsIGNvdW50RWRpdGlvblNwYW5zIH0gZnJvbSAnLi9kYXRhL2VkaXRpb25zJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgRGVza1NjZW5lIH0gZnJvbSAnLi9kZXNrU2NlbmUnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGVkaXRpb25zQ29tcGxldGVkOiAwLFxufTtcblxuY29uc3QgU1VQRVJWSVNPUl9XQVJOSU5HUyA9IFtcbiAgJ1dhdGNoIHRob3NlIGZhbHNlIG1hcmtzLCBDaGllZiEgUHJlc3NlcyByb2xsIGluIG1pbnV0ZXMhJyxcbiAgJ0hvbGQgdGhlIHJlZCBwZW5jaWwhIENoZWNrIHRoZSBncmFtbWFyIGJlZm9yZSB5b3UgaW5rIScsXG4gICdUaGUgcHVibGlzaGVyIGlzIHBhY2luZyB1cHN0YWlyc1x1MjAxNGtlZXAgdGhhdCBwcm9vZiBjbGVhbiEnLFxuICAnVG9vIG1hbnkgc2xpcHMsIENoaWVmISBPbmUgbW9yZSBhbmQgSSBoYWx0IHRoZSBwcmVzcyEnLFxuXTtcblxuZXhwb3J0IGNsYXNzIFVJQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBkZXNrU2NlbmU6IERlc2tTY2VuZTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgZWRpdGlvbkluZGV4ID0gMDtcbiAgcHJpdmF0ZSB0b3RhbFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBiZXN0U2NvcmUgPSAwO1xuICBwcml2YXRlIGVkaXRpb25zQ29tcGxldGVkID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuXG4gIHByaXZhdGUgc3RyZXNzID0gMDtcbiAgcHJpdmF0ZSB0aW1lUmVtYWluaW5nID0gMTUwO1xuICBwcml2YXRlIGVycm9yc1RvdGFsID0gMDtcbiAgcHJpdmF0ZSBlcnJvcnNDYXVnaHQgPSAwO1xuICBwcml2YXRlIGRlY295c1RvdGFsID0gMDtcbiAgcHJpdmF0ZSBkZWNveXNTdGV0ID0gMDtcbiAgcHJpdmF0ZSBmYWxzZVBvc2l0aXZlcyA9IDA7XG4gIHByaXZhdGUgd3JvbmdBdHRlbXB0cyA9IDA7XG4gIHByaXZhdGUgY29ycmVjdEF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBlZGl0aW9uU2NvcmUgPSAwO1xuXG4gIHByaXZhdGUgc3BhblN0YXR1c2VzID0gbmV3IE1hcDxzdHJpbmcsIFNwYW5TdGF0dXM+KCk7XG4gIHByaXZhdGUgc3BhbkNvcnJlY3Rpb25zID0gbmV3IE1hcDxzdHJpbmcsIHsgZml4ZWRUZXh0OiBzdHJpbmc7IHNob3J0VGFnOiBzdHJpbmcgfT4oKTtcbiAgcHJpdmF0ZSBzcGFuRWxlbWVudHMgPSBuZXcgTWFwPHN0cmluZywgSFRNTFNwYW5FbGVtZW50PigpO1xuICBwcml2YXRlIHNwYW5Mb29rdXAgPSBuZXcgTWFwPHN0cmluZywgSW5zcGVjdGFibGVTcGFuPigpO1xuXG4gIHByaXZhdGUgYWN0aXZlU3BhbjogSW5zcGVjdGFibGVTcGFuIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aXZlU3BhbkVsOiBIVE1MU3BhbkVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhY3RpdmVTdGVwOiAxIHwgMiA9IDE7XG4gIHByaXZhdGUgcHJpbnRpbmdDb3VudGRvd24gPSAwO1xuICBwcml2YXRlIHN1cGVydmlzb3JCdWJibGVUaW1lciA9IDA7XG4gIHByaXZhdGUgcG9pbnRlclBvcyA9IHsgeDogNjQwLCB5OiAzNjAgfTtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSBodWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgcHJpdmF0ZSBodWRFZGl0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1lZGl0aW9uJykhO1xuICBwcml2YXRlIGh1ZEVycm9ycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZXJyb3JzJykhO1xuICBwcml2YXRlIGh1ZFRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgcHJpdmF0ZSBodWRTdHJlc3NQY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVzcy1wY3QnKSE7XG4gIHByaXZhdGUgaHVkU3RyZXNzRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZXNzLWZpbGwnKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIG11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1idG4nKSE7XG5cbiAgcHJpdmF0ZSBnYWxsZXlTaGVldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYWxsZXktc2hlZXQnKSE7XG4gIHByaXZhdGUgZ2FsbGV5UHJvb2ZDb2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbGxleS1wcm9vZi1jb2RlJykhO1xuICBwcml2YXRlIGdhbGxleUhpbnRDaGlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbGxleS1oaW50LWNoaXAnKSE7XG4gIHByaXZhdGUgZ2FsbGV5TWFzdGhlYWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FsbGV5LW1hc3RoZWFkJykhO1xuICBwcml2YXRlIGdhbGxleVZvbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYWxsZXktdm9sJykhO1xuICBwcml2YXRlIGdhbGxleURhdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FsbGV5LWRhdGUnKSE7XG4gIHByaXZhdGUgZ2FsbGV5UHJpY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FsbGV5LXByaWNlJykhO1xuICBwcml2YXRlIGdhbGxleUhlYWRsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbGxleS1oZWFkbGluZScpITtcbiAgcHJpdmF0ZSBnYWxsZXlCeWxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FsbGV5LWJ5bGluZScpITtcbiAgcHJpdmF0ZSBnYWxsZXlCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbGxleS1ib2R5JykhO1xuXG4gIHByaXZhdGUgYm90dG9tRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0b20tZG9jaycpITtcbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRvYXN0JykhO1xuICBwcml2YXRlIHNlbmRQcmVzc0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZW5kLXByZXNzLWJ0bicpITtcblxuICBwcml2YXRlIHN1cGVydmlzb3JCdWJibGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VwZXJ2aXNvci1idWJibGUnKSE7XG4gIHByaXZhdGUgc3VwZXJ2aXNvck1zZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdXBlcnZpc29yLW1zZycpITtcbiAgcHJpdmF0ZSBwcmludGluZ0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcmludGluZy1iYW5uZXInKSE7XG4gIHByaXZhdGUgcHJpbnRpbmdTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJpbnRpbmctc3ViJykhO1xuXG4gIHByaXZhdGUgcHJvb2ZCYWNrZHJvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi1jYXJkLWJhY2tkcm9wJykhO1xuICBwcml2YXRlIHByb29mUXVvdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvb2YtcXVvdGUnKSE7XG4gIHByaXZhdGUgcHJvb2ZOb3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb29mLWNhcmQtbm90ZScpITtcbiAgcHJpdmF0ZSBwcm9vZlN0ZXAxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb29mLXN0ZXAtMScpITtcbiAgcHJpdmF0ZSBwcm9vZlN0ZXAyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb29mLXN0ZXAtMicpITtcbiAgcHJpdmF0ZSBwcm9vZlN0ZXAyTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvb2Ytc3RlcC0yLWxhYmVsJykhO1xuICBwcml2YXRlIHByb29mQ2F0R3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi1jYXQtZ3JpZCcpITtcbiAgcHJpdmF0ZSBwcm9vZkZpeExpc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvb2YtZml4LWxpc3QnKSE7XG4gIHByaXZhdGUgcHJvb2ZTdGV0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb29mLXN0ZXQtYnRuJykhO1xuICBwcml2YXRlIHByb29mQmFja0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi1iYWNrLWJ0bicpITtcbiAgcHJpdmF0ZSBwcm9vZkNsb3NlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb29mLWNsb3NlLWJ0bicpITtcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWJ0bicpITtcbiAgcHJpdmF0ZSB0aXRsZUJlc3RTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LXNjb3JlJykhO1xuXG4gIHByaXZhdGUgbWFnbmlmaWVyRm9sbG93ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWFnbmlmaWVyLWZvbGxvd2VyJykgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPT09IHRydWU7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgc3VtbWFyeUtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWtpY2tlcicpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5R3JhZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1ncmFkZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5U3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3ViJykhO1xuICBwcml2YXRlIHN1bUNhdWdodCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tY2F1Z2h0JykhO1xuICBwcml2YXRlIHN1bUFjY3VyYWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1hY2N1cmFjeScpITtcbiAgcHJpdmF0ZSBzdW1GYWxzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tZmFsc2UnKSE7XG4gIHByaXZhdGUgc3VtVGltZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tdGltZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5UHJpbWFyeUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXByaW1hcnktYnRuJykhO1xuICBwcml2YXRlIHN1bW1hcnlTZWNvbmRhcnlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1zZWNvbmRhcnktYnRuJykhO1xuXG4gIGNvbnN0cnVjdG9yKHNvdW5kOiBTb3VuZENvbnRyb2xsZXIsIGRlc2tTY2VuZTogRGVza1NjZW5lKSB7XG4gICAgdGhpcy5zb3VuZCA9IHNvdW5kO1xuICAgIHRoaXMuZGVza1NjZW5lID0gZGVza1NjZW5lO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlQ29weSgpO1xuICAgIHRoaXMuaHlkcmF0ZVNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPigncmVkX3BlbmNpbF9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICB0aGlzLmJlc3RTY29yZSA9IE51bWJlci5pc0Zpbml0ZShyYXc/LmJlc3RTY29yZSkgPyByYXcuYmVzdFNjb3JlIDogMDtcbiAgICB0aGlzLmVkaXRpb25zQ29tcGxldGVkID0gTnVtYmVyLmlzRmluaXRlKHJhdz8uZWRpdGlvbnNDb21wbGV0ZWQpID8gcmF3LmVkaXRpb25zQ29tcGxldGVkIDogMDtcbiAgICB0aGlzLnRpdGxlQmVzdFNjb3JlLnRleHRDb250ZW50ID0gYEJlc3QgU2hpZnQgU2NvcmU6ICR7dGhpcy5iZXN0U2NvcmV9YDtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgcGVyc2lzdEJlc3RTY29yZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy50b3RhbFNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy50b3RhbFNjb3JlO1xuICAgIH1cbiAgICB0aGlzLnRpdGxlQmVzdFNjb3JlLnRleHRDb250ZW50ID0gYEJlc3QgU2hpZnQgU2NvcmU6ICR7dGhpcy5iZXN0U2NvcmV9YDtcbiAgICBhd2FpdCBzYXZlU3RhdGU8U2F2ZURhdGE+KCdyZWRfcGVuY2lsX3NhdmUnLCB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIGVkaXRpb25zQ29tcGxldGVkOiB0aGlzLmVkaXRpb25zQ29tcGxldGVkLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZXZpY2VDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMgPT09IHRydWU7XG4gICAgdGhpcy5nYWxsZXlIaW50Q2hpcC50ZXh0Q29udGVudCA9IGlzVG91Y2ggPyAnVGFwIHVuZGVybGluZWQgY29weScgOiAnQ2xpY2sgdW5kZXJsaW5lZCBjb3B5JztcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KDApO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNlbmRQcmVzc0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3VibWl0R2FsbGV5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnByb29mQ2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLmNsb3NlUHJvb2ZDYXJkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnByb29mQmFja2Ryb3AuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLnByb29mQmFja2Ryb3ApIHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgICB0aGlzLmNsb3NlUHJvb2ZDYXJkKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnByb29mQmFja0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1N0ZXAxKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnByb29mU3RldEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlU3RldENob2ljZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zdW1tYXJ5UHJpbWFyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICB0aGlzLnN0YXJ0RWRpdGlvbih0aGlzLmVkaXRpb25JbmRleCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZWRpdGlvbkluZGV4ICsgMSA8IEdBTExFWV9FRElUSU9OUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5zdGFydEVkaXRpb24odGhpcy5lZGl0aW9uSW5kZXggKyAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RhcnRTaGlmdCgwKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuc3VtbWFyeVNlY29uZGFyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmQucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCgwKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJQb3MueCA9IGUuY2xpZW50WDtcbiAgICAgIHRoaXMucG9pbnRlclBvcy55ID0gZS5jbGllbnRZO1xuICAgICAgdGhpcy5kZXNrU2NlbmUuc2V0UG9pbnRlclNjcmVlblBvc2l0aW9uKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICAgIGlmICghdGhpcy5pc0NvYXJzZVBvaW50ZXIgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5hY3RpdmVTcGFuKSB7XG4gICAgICAgIHRoaXMubWFnbmlmaWVyRm9sbG93ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZGVza1NjZW5lLnNldERlc2tNYWduaWZpZXJWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgdGhpcy5tYWduaWZpZXJGb2xsb3dlci5zdHlsZS50cmFuc2Zvcm0gPSBgdHJhbnNsYXRlM2QoJHtNYXRoLnJvdW5kKGUuY2xpZW50WCArIDE0KX1weCwgJHtNYXRoLnJvdW5kKGUuY2xpZW50WSArIDEwKX1weCwgMClgO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5tYWduaWZpZXJGb2xsb3dlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5kZXNrU2NlbmUuc2V0RGVza01hZ25pZmllclZpc2libGUodHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KDApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmFjdGl2ZVNwYW4pIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICAgIHRoaXMuY2xvc2VQcm9vZkNhcmQoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdzJykge1xuICAgICAgICAgIHRoaXMuaGFuZGxlU3RldENob2ljZSgpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBudW0gPSBOdW1iZXIoZS5rZXkpO1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVTdGVwID09PSAxICYmIG51bSA+PSAxICYmIG51bSA8PSBFUlJPUl9DQVRFR09SSUVTLmxlbmd0aCkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlQ2F0ZWdvcnlQaWNrKEVSUk9SX0NBVEVHT1JJRVNbbnVtIC0gMV0uaWQpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlU3RlcCA9PT0gMiAmJiBudW0gPj0gMSAmJiBudW0gPD0gMykge1xuICAgICAgICAgIGNvbnN0IGJ0biA9IHRoaXMucHJvb2ZGaXhMaXN0LmNoaWxkcmVuW251bSAtIDFdIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgdW5kZWZpbmVkO1xuICAgICAgICAgIGJ0bj8uY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc3RhcnRTaGlmdChzdGFydElkeCA9IDApOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5KCd1aV9jbGljaycpO1xuICAgIHRoaXMudG90YWxTY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhcnRFZGl0aW9uKHN0YXJ0SWR4KTtcbiAgfVxuXG4gIHN0YXJ0RWRpdGlvbihpZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWRpdGlvbkluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oaWR4LCBHQUxMRVlfRURJVElPTlMubGVuZ3RoIC0gMSkpO1xuICAgIGNvbnN0IGVkaXRpb24gPSBHQUxMRVlfRURJVElPTlNbdGhpcy5lZGl0aW9uSW5kZXhdO1xuICAgIGNvbnN0IGNvdW50cyA9IGNvdW50RWRpdGlvblNwYW5zKGVkaXRpb24pO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdHJlc3MgPSAwO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IGVkaXRpb24uZGVhZGxpbmVTZWNvbmRzO1xuICAgIHRoaXMuZXJyb3JzVG90YWwgPSBjb3VudHMuZXJyb3JzO1xuICAgIHRoaXMuZXJyb3JzQ2F1Z2h0ID0gMDtcbiAgICB0aGlzLmRlY295c1RvdGFsID0gY291bnRzLmRlY295cztcbiAgICB0aGlzLmRlY295c1N0ZXQgPSAwO1xuICAgIHRoaXMuZmFsc2VQb3NpdGl2ZXMgPSAwO1xuICAgIHRoaXMud3JvbmdBdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5jb3JyZWN0QXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuZWRpdGlvblNjb3JlID0gMDtcbiAgICB0aGlzLnByaW50aW5nQ291bnRkb3duID0gMDtcblxuICAgIHRoaXMuc3BhblN0YXR1c2VzLmNsZWFyKCk7XG4gICAgdGhpcy5zcGFuQ29ycmVjdGlvbnMuY2xlYXIoKTtcbiAgICB0aGlzLnNwYW5FbGVtZW50cy5jbGVhcigpO1xuICAgIHRoaXMuc3Bhbkxvb2t1cC5jbGVhcigpO1xuICAgIHRoaXMuY2xvc2VQcm9vZkNhcmQoKTtcbiAgICB0aGlzLmhpZGVTdXBlcnZpc29yQnViYmxlKCk7XG4gICAgdGhpcy5kZXNrU2NlbmUuZGlzbWlzc1N1cGVydmlzb3IoKTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5wcmludGluZ0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJvdHRvbURvY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5nYWxsZXlTaGVldC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAncm9sbGluZy1vdXQnKTtcblxuICAgIHRoaXMucmVuZGVyR2FsbGV5KGVkaXRpb24pO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5zZXRUb2FzdChcbiAgICAgIGBFZGl0aW9uICR7dGhpcy5lZGl0aW9uSW5kZXggKyAxfSBvbiBkZXNrISBDYXRjaCBhbGwgJHt0aGlzLmVycm9yc1RvdGFsfSBlcnJvcnMgYW5kIGxlYXZlIGNsZWFuIGNvcHkgU1RFVC5gLFxuICAgICAgJ25ldXRyYWwnXG4gICAgKTtcblxuICAgIC8vIFRyaWdnZXIgcm9sbC1pbiBhbmltYXRpb24gKyBwYXBlciBydXN0bGUgU0ZYXG4gICAgdGhpcy5nYWxsZXlTaGVldC5jbGFzc0xpc3QuYWRkKCdyb2xsaW5nLWluJyk7XG4gICAgdGhpcy5nYWxsZXlTaGVldC5zY3JvbGxUb3AgPSAwO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKSA9PiB7XG4gICAgICB0aGlzLmdhbGxleVNoZWV0LmNsYXNzTGlzdC5yZW1vdmUoJ3JvbGxpbmctaW4nKTtcbiAgICB9KTtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3BhcGVyX3J1c3RsZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYWxsZXkoZWRpdGlvbjogR2FsbGV5RWRpdGlvbik6IHZvaWQge1xuICAgIHRoaXMuZ2FsbGV5UHJvb2ZDb2RlLnRleHRDb250ZW50ID0gZWRpdGlvbi5wcm9vZkNvZGU7XG4gICAgdGhpcy5nYWxsZXlNYXN0aGVhZC50ZXh0Q29udGVudCA9IGVkaXRpb24ubWFzdGhlYWQ7XG4gICAgdGhpcy5nYWxsZXlWb2wudGV4dENvbnRlbnQgPSBlZGl0aW9uLnZvbHVtZUxpbmU7XG4gICAgdGhpcy5nYWxsZXlEYXRlLnRleHRDb250ZW50ID0gZWRpdGlvbi5lZGl0aW9uTGluZTtcbiAgICB0aGlzLmdhbGxleVByaWNlLnRleHRDb250ZW50ID0gZWRpdGlvbi5wcmljZUxpbmU7XG4gICAgdGhpcy5nYWxsZXlIZWFkbGluZS50ZXh0Q29udGVudCA9IGVkaXRpb24uaGVhZGxpbmU7XG4gICAgdGhpcy5nYWxsZXlCeWxpbmUudGV4dENvbnRlbnQgPSBlZGl0aW9uLmJ5bGluZTtcbiAgICB0aGlzLmdhbGxleUJvZHkuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBlZGl0aW9uLnBhcmFncmFwaHMuZm9yRWFjaCgoc2VnbWVudHMsIHBJZHgpID0+IHtcbiAgICAgIGNvbnN0IHAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICBpZiAocElkeCA9PT0gMCkge1xuICAgICAgICBjb25zdCBkbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgZGwuY2xhc3NOYW1lID0gJ2RhdGVsaW5lJztcbiAgICAgICAgZGwudGV4dENvbnRlbnQgPSBlZGl0aW9uLmRhdGVsaW5lO1xuICAgICAgICBwLmFwcGVuZENoaWxkKGRsKTtcbiAgICAgIH1cblxuICAgICAgZm9yIChjb25zdCBzZWcgb2Ygc2VnbWVudHMpIHtcbiAgICAgICAgaWYgKHNlZy50eXBlID09PSAndGV4dCcpIHtcbiAgICAgICAgICBwLmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHNlZy50ZXh0KSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29uc3Qgc3BhbiA9IHNlZy5zcGFuO1xuICAgICAgICAgIHRoaXMuc3BhblN0YXR1c2VzLnNldChzcGFuLmlkLCAndW5tYXJrZWQnKTtcbiAgICAgICAgICB0aGlzLnNwYW5Mb29rdXAuc2V0KHNwYW4uaWQsIHNwYW4pO1xuXG4gICAgICAgICAgY29uc3QgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgICAgZWwuY2xhc3NOYW1lID0gJ2luc3BlY3Qtc3Bhbic7XG4gICAgICAgICAgZWwudGV4dENvbnRlbnQgPSBzcGFuLm9yaWdpbmFsVGV4dDtcbiAgICAgICAgICBlbC5kYXRhc2V0LnNwYW5JZCA9IHNwYW4uaWQ7XG4gICAgICAgICAgZWwudGFiSW5kZXggPSAwO1xuXG4gICAgICAgICAgY29uc3Qgb3BlbkhhbmRsZXIgPSAoZXY6IEV2ZW50KSA9PiB7XG4gICAgICAgICAgICBldi5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICAgIHRoaXMub3BlblByb29mQ2FyZChzcGFuLCBlbCk7XG4gICAgICAgICAgfTtcbiAgICAgICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIG9wZW5IYW5kbGVyKTtcbiAgICAgICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGtlKSA9PiB7XG4gICAgICAgICAgICBpZiAoa2Uua2V5ID09PSAnRW50ZXInIHx8IGtlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgICAgIGtlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICAgIHRoaXMub3BlblByb29mQ2FyZChzcGFuLCBlbCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICB0aGlzLnNwYW5FbGVtZW50cy5zZXQoc3Bhbi5pZCwgZWwpO1xuICAgICAgICAgIHAuYXBwZW5kQ2hpbGQoZWwpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmdhbGxleUJvZHkuYXBwZW5kQ2hpbGQocCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5Qcm9vZkNhcmQoc3BhbjogSW5zcGVjdGFibGVTcGFuLCBlbDogSFRNTFNwYW5FbGVtZW50KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBzdGF0dXMgPSB0aGlzLnNwYW5TdGF0dXNlcy5nZXQoc3Bhbi5pZCk7XG4gICAgaWYgKHN0YXR1cyAmJiBzdGF0dXMgIT09ICd1bm1hcmtlZCcpIHJldHVybjtcblxuICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kLnBsYXkoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgdGhpcy5kZXNrU2NlbmUucHVsc2VNYWduaWZpZXJNYXJrKCk7XG5cbiAgICBpZiAodGhpcy5hY3RpdmVTcGFuRWwpIHtcbiAgICAgIHRoaXMuYWN0aXZlU3BhbkVsLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZS1pbnNwZWN0Jyk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlU3BhbiA9IHNwYW47XG4gICAgdGhpcy5hY3RpdmVTcGFuRWwgPSBlbDtcbiAgICBlbC5jbGFzc0xpc3QuYWRkKCdhY3RpdmUtaW5zcGVjdCcpO1xuXG4gICAgdGhpcy5wcm9vZlF1b3RlLnRleHRDb250ZW50ID0gYFx1MjAxQyR7c3Bhbi5vcmlnaW5hbFRleHR9XHUyMDFEYDtcbiAgICB0aGlzLnByb29mTm90ZS50ZXh0Q29udGVudCA9ICcnO1xuICAgIHRoaXMuYnVpbGRDYXRlZ29yeUJ1dHRvbnMoKTtcbiAgICB0aGlzLnNob3dTdGVwMSgpO1xuICAgIHRoaXMucHJvb2ZCYWNrZHJvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdhbGxleVNoZWV0LmNsYXNzTGlzdC5hZGQoJ21vZGFsLXBhdXNlZCcpO1xuICAgIHRoaXMubWFnbmlmaWVyRm9sbG93ZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGNsb3NlUHJvb2ZDYXJkKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmFjdGl2ZVNwYW5FbCkge1xuICAgICAgdGhpcy5hY3RpdmVTcGFuRWwuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlLWluc3BlY3QnKTtcbiAgICB9XG4gICAgdGhpcy5hY3RpdmVTcGFuID0gbnVsbDtcbiAgICB0aGlzLmFjdGl2ZVNwYW5FbCA9IG51bGw7XG4gICAgdGhpcy5wcm9vZkJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2FsbGV5U2hlZXQuY2xhc3NMaXN0LnJlbW92ZSgnbW9kYWwtcGF1c2VkJyk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkQ2F0ZWdvcnlCdXR0b25zKCk6IHZvaWQge1xuICAgIHRoaXMucHJvb2ZDYXRHcmlkLmlubmVySFRNTCA9ICcnO1xuICAgIEVSUk9SX0NBVEVHT1JJRVMuZm9yRWFjaCgoY2F0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2F0LWJ0bic7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBgJHtpZHggKyAxfS4gJHtjYXQubGFiZWx9YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaGFuZGxlQ2F0ZWdvcnlQaWNrKGNhdC5pZCkpO1xuICAgICAgdGhpcy5wcm9vZkNhdEdyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N0ZXAxKCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlU3RlcCA9IDE7XG4gICAgdGhpcy5wcm9vZlN0ZXAxLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMucHJvb2ZTdGVwMi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnByb29mQmFja0J0bi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N0ZXAyKHNwYW46IEluc3BlY3RhYmxlU3Bhbik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlU3RlcCA9IDI7XG4gICAgdGhpcy5wcm9vZlN0ZXAxLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucHJvb2ZTdGVwMi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnByb29mQmFja0J0bi5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IGNhdE1ldGEgPSBFUlJPUl9DQVRFR09SSUVTLmZpbmQoKGMpID0+IGMuaWQgPT09IHNwYW4uY2F0ZWdvcnkpO1xuICAgIHRoaXMucHJvb2ZTdGVwMkxhYmVsLnRleHRDb250ZW50ID0gYFN0ZXAgMiBcdTIwMTQgVGFnZ2VkIFske2NhdE1ldGE/LmxhYmVsID8/ICdFcnJvcid9XS4gUGljayB0aGUgY2xlYW5lc3QgZml4OmA7XG5cbiAgICB0aGlzLnByb29mRml4TGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBjb25zdCBvcHRpb25zID0gdGhpcy5zaHVmZmxlT3B0aW9ucyhzcGFuLm9wdGlvbnMgPz8gW10sIHNwYW4uaWQpO1xuICAgIG9wdGlvbnMuZm9yRWFjaCgob3B0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnZml4LWJ0bic7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBgJHtpZHggKyAxfS4gJHtvcHQudGV4dH1gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVGaXhQaWNrKG9wdCkpO1xuICAgICAgdGhpcy5wcm9vZkZpeExpc3QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc2h1ZmZsZU9wdGlvbnMob3B0aW9uczogRml4T3B0aW9uW10sIHNlZWRLZXk6IHN0cmluZyk6IEZpeE9wdGlvbltdIHtcbiAgICBjb25zdCBjb3B5ID0gWy4uLm9wdGlvbnNdO1xuICAgIGxldCBoYXNoID0gMDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZWRLZXkubGVuZ3RoOyBpKyspIHtcbiAgICAgIGhhc2ggPSAoaGFzaCAqIDMxICsgc2VlZEtleS5jaGFyQ29kZUF0KGkpKSB8IDA7XG4gICAgfVxuICAgIGZvciAobGV0IGkgPSBjb3B5Lmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICAgIGhhc2ggPSAoaGFzaCAqIDE2NjQ1MjUgKyAxMDEzOTA0MjIzKSB8IDA7XG4gICAgICBjb25zdCBqID0gTWF0aC5hYnMoaGFzaCkgJSAoaSArIDEpO1xuICAgICAgW2NvcHlbaV0sIGNvcHlbal1dID0gW2NvcHlbal0sIGNvcHlbaV1dO1xuICAgIH1cbiAgICByZXR1cm4gY29weTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RWxlbWVudENlbnRlcihlbDogSFRNTEVsZW1lbnQgfCBudWxsKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICBpZiAoIWVsKSByZXR1cm4geyB4OiB3aW5kb3cuaW5uZXJXaWR0aCAvIDIsIHk6IHdpbmRvdy5pbm5lckhlaWdodCAvIDIgfTtcbiAgICBjb25zdCByZWN0ID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHsgeDogcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAvIDIsIHk6IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgLyAyIH07XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNhdGVnb3J5UGljayhwaWNrZWQ6IEVycm9yQ2F0ZWdvcnkpOiB2b2lkIHtcbiAgICBjb25zdCBzcGFuID0gdGhpcy5hY3RpdmVTcGFuO1xuICAgIGNvbnN0IGVsID0gdGhpcy5hY3RpdmVTcGFuRWw7XG4gICAgaWYgKCFzcGFuIHx8ICFlbCkgcmV0dXJuO1xuXG4gICAgLy8gRmFsc2UgcG9zaXRpdmU6IHBsYXllciB0cmllZCB0byBmbGFnIGFuIGFscmVhZHktY29ycmVjdCBzZW50ZW5jZSFcbiAgICBpZiAoIXNwYW4uaXNFcnJvcikge1xuICAgICAgdGhpcy5mYWxzZVBvc2l0aXZlcysrO1xuICAgICAgdGhpcy53cm9uZ0F0dGVtcHRzKys7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmFwcGx5U3RyZXNzKDE4LCBgRmFsc2UgbWFyayEgVGhhdCBzZW50ZW5jZSB3YXMgYWxyZWFkeSBjb3JyZWN0LiAke3NwYW4uZXhwbGFuYXRpb259YCk7XG4gICAgICB0aGlzLmZsYXNoTWlzdGFrZShlbCk7XG4gICAgICB0aGlzLmNsb3NlUHJvb2ZDYXJkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHNwYW4uY2F0ZWdvcnkgPT09IHBpY2tlZCkge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdwZW5jaWxfbWFyaycsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgdGhpcy5wcm9vZk5vdGUudGV4dENvbnRlbnQgPSAnJztcbiAgICAgIHRoaXMuc2hvd1N0ZXAyKHNwYW4pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLndyb25nQXR0ZW1wdHMrKztcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuYXBwbHlTdHJlc3MoMTIsIGBXcm9uZyBjYXRlZ29yeSB0YWchIExvb2sgY2xvc2VyIGF0IHdoYXQgbWFrZXMgdGhlIHBocmFzZSBmYXVsdHkuYCk7XG4gICAgICB0aGlzLnByb29mTm90ZS50ZXh0Q29udGVudCA9ICdOb3QgcXVpdGUgdGhhdCBlcnJvciB0eXBlIFx1MjAxNCBjaGVjayB0aGUgc2VudGVuY2UgY2FyZWZ1bGx5IG9yIHByZXNzIFNURVQuJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUZpeFBpY2sob3B0OiBGaXhPcHRpb24pOiB2b2lkIHtcbiAgICBjb25zdCBzcGFuID0gdGhpcy5hY3RpdmVTcGFuO1xuICAgIGNvbnN0IGVsID0gdGhpcy5hY3RpdmVTcGFuRWw7XG4gICAgaWYgKCFzcGFuIHx8ICFlbCkgcmV0dXJuO1xuXG4gICAgaWYgKG9wdC5pc0NvcnJlY3QpIHtcbiAgICAgIHRoaXMuY29ycmVjdEF0dGVtcHRzKys7XG4gICAgICB0aGlzLmVycm9yc0NhdWdodCsrO1xuICAgICAgdGhpcy5zdHJlYWsrKztcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4odGhpcy5zdHJlYWsgLSAxLCA1KSAqIDIwO1xuICAgICAgY29uc3QgZ2FpbmVkID0gMTIwICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLmVkaXRpb25TY29yZSArPSBnYWluZWQ7XG4gICAgICB0aGlzLnRvdGFsU2NvcmUgKz0gZ2FpbmVkO1xuICAgICAgdGhpcy5zdHJlc3MgPSBNYXRoLm1heCgwLCB0aGlzLnN0cmVzcyAtIDYpO1xuXG4gICAgICBjb25zdCBjYXRNZXRhID0gRVJST1JfQ0FURUdPUklFUy5maW5kKChjKSA9PiBjLmlkID09PSBzcGFuLmNhdGVnb3J5KTtcbiAgICAgIGNvbnN0IHNob3J0VGFnID0gY2F0TWV0YT8uc2hvcnRUYWcgPz8gJ0ZJWCc7XG4gICAgICB0aGlzLnNwYW5TdGF0dXNlcy5zZXQoc3Bhbi5pZCwgJ3NoaW1tZXJpbmcnKTtcbiAgICAgIHRoaXMuc3BhbkNvcnJlY3Rpb25zLnNldChzcGFuLmlkLCB7IGZpeGVkVGV4dDogb3B0LnRleHQsIHNob3J0VGFnIH0pO1xuXG4gICAgICBjb25zdCBjZW50ZXIgPSB0aGlzLmdldEVsZW1lbnRDZW50ZXIoZWwpO1xuICAgICAgdGhpcy5jbG9zZVByb29mQ2FyZCgpO1xuXG4gICAgICAvLyBHb2xkIGluayBzaGltbWVyIGZpcnN0IVxuICAgICAgZWwuY2xhc3NMaXN0LnJlbW92ZSgnYWN0aXZlLWluc3BlY3QnLCAnbWlzdGFrZS1mbGFzaCcpO1xuICAgICAgZWwuY2xhc3NMaXN0LmFkZCgnc2hpbW1lcmluZycpO1xuICAgICAgZWwudGV4dENvbnRlbnQgPSBvcHQudGV4dDtcblxuICAgICAgdGhpcy5zb3VuZC5wbGF5KCdnb2xkX3NoaW1tZXInLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgIHRoaXMuZGVza1NjZW5lLnB1bHNlTWFnbmlmaWVyTWFyaygpO1xuICAgICAgdGhpcy5kZXNrU2NlbmUuZW1pdEdvbGRCdXJzdChjZW50ZXIueCwgY2VudGVyLnkpO1xuXG4gICAgICB0aGlzLnNldFRvYXN0KGArJHtnYWluZWR9IEdvbGQgSW5rISAke3NwYW4uZXhwbGFuYXRpb259YCwgJ2dvb2QnKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICAgIC8vIFNldHRsZSBpbnRvIGNyaXNwIHJlZCBlZGl0b3JpYWwgcHJvb2ZyZWFkZXIgbWFya3MgYWZ0ZXIgZ29sZCBzaGltbWVyXG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNwYW5TdGF0dXNlcy5nZXQoc3Bhbi5pZCkgIT09ICdzaGltbWVyaW5nJykgcmV0dXJuO1xuICAgICAgICB0aGlzLnNwYW5TdGF0dXNlcy5zZXQoc3Bhbi5pZCwgJ2NvcnJlY3RlZCcpO1xuICAgICAgICBlbC5jbGFzc0xpc3QucmVtb3ZlKCdzaGltbWVyaW5nJyk7XG4gICAgICAgIGVsLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3RlZCcpO1xuICAgICAgICBlbC5pbm5lckhUTUwgPSAnJztcblxuICAgICAgICBjb25zdCBkZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIGRlbC5jbGFzc05hbWUgPSAncHJvb2YtZGVsJztcbiAgICAgICAgZGVsLnRleHRDb250ZW50ID0gc3Bhbi5vcmlnaW5hbFRleHQ7XG5cbiAgICAgICAgY29uc3QgY2FyZXQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIGNhcmV0LmNsYXNzTmFtZSA9ICdwcm9vZi1jYXJldCc7XG4gICAgICAgIGNhcmV0LnRleHRDb250ZW50ID0gJ14nO1xuXG4gICAgICAgIGNvbnN0IGlucyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgaW5zLmNsYXNzTmFtZSA9ICdwcm9vZi1pbnMnO1xuICAgICAgICBpbnMudGV4dENvbnRlbnQgPSBvcHQudGV4dDtcblxuICAgICAgICBjb25zdCBiYWRnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgYmFkZ2UuY2xhc3NOYW1lID0gJ3Byb29mLXRhZy1taW5pJztcbiAgICAgICAgYmFkZ2UudGV4dENvbnRlbnQgPSBzaG9ydFRhZztcblxuICAgICAgICBlbC5hcHBlbmQoZGVsLCBjYXJldCwgaW5zLCBiYWRnZSk7XG4gICAgICB9LCAxMDUwKTtcblxuICAgICAgaWYgKHRoaXMuZXJyb3JzQ2F1Z2h0ID49IHRoaXMuZXJyb3JzVG90YWwpIHtcbiAgICAgICAgdGhpcy5zZXRUb2FzdCgnQWxsIGVycm9ycyBjYXVnaHQhIEhpdCBTRU5EIFRPIFBSRVNTIHRvIHJvbGwgdGhlIGVkaXRpb24hJywgJ2dvb2QnKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy53cm9uZ0F0dGVtcHRzKys7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmFwcGx5U3RyZXNzKDE0LCAnVGhhdCBmaXggc3RpbGwgbGVhdmVzIGEgZmxhdy4gQ2hvb3NlIHRoZSBjbGVhbmVzdCBlZGl0b3JpYWwgY29ycmVjdGlvbiEnKTtcbiAgICAgIHRoaXMucHJvb2ZOb3RlLnRleHRDb250ZW50ID0gJ1N0aWxsIG5vdCB0aGUgY2xlYW5lc3QgZml4IFx1MjAxNCB0cnkgYW5vdGhlciBvcHRpb24uJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVN0ZXRDaG9pY2UoKTogdm9pZCB7XG4gICAgY29uc3Qgc3BhbiA9IHRoaXMuYWN0aXZlU3BhbjtcbiAgICBjb25zdCBlbCA9IHRoaXMuYWN0aXZlU3BhbkVsO1xuICAgIGlmICghc3BhbiB8fCAhZWwpIHJldHVybjtcblxuICAgIGlmICghc3Bhbi5pc0Vycm9yKSB7XG4gICAgICAvLyBDb3JyZWN0bHkgaWRlbnRpZmllZCBhbiBhbHJlYWR5LWNvcnJlY3QgZGVjb3khXG4gICAgICB0aGlzLmNvcnJlY3RBdHRlbXB0cysrO1xuICAgICAgdGhpcy5kZWNveXNTdGV0Kys7XG4gICAgICB0aGlzLmVkaXRpb25TY29yZSArPSAzNTtcbiAgICAgIHRoaXMudG90YWxTY29yZSArPSAzNTtcbiAgICAgIHRoaXMuc3RyZXNzID0gTWF0aC5tYXgoMCwgdGhpcy5zdHJlc3MgLSAzKTtcbiAgICAgIHRoaXMuc3BhblN0YXR1c2VzLnNldChzcGFuLmlkLCAnc3RldCcpO1xuXG4gICAgICBjb25zdCBjZW50ZXIgPSB0aGlzLmdldEVsZW1lbnRDZW50ZXIoZWwpO1xuICAgICAgdGhpcy5jbG9zZVByb29mQ2FyZCgpO1xuXG4gICAgICBlbC5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUtaW5zcGVjdCcsICdtaXN0YWtlLWZsYXNoJyk7XG4gICAgICBlbC5jbGFzc0xpc3QuYWRkKCdzdGV0Jyk7XG4gICAgICBjb25zdCBiYWRnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGJhZGdlLmNsYXNzTmFtZSA9ICdzdGV0LWJhZGdlJztcbiAgICAgIGJhZGdlLnRleHRDb250ZW50ID0gJ1NURVQnO1xuICAgICAgZWwuYXBwZW5kQ2hpbGQoYmFkZ2UpO1xuXG4gICAgICB0aGlzLnNvdW5kLnBsYXkoJ3N0ZXRfc3RhbXAnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICAgIHRoaXMuZGVza1NjZW5lLmVtaXRHb2xkQnVyc3QoY2VudGVyLngsIGNlbnRlci55KTtcbiAgICAgIHRoaXMuc2V0VG9hc3QoYCszNSBTaGFycCBFeWUgKFNURVQpISAke3NwYW4uZXhwbGFuYXRpb259YCwgJ2dvb2QnKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIE1pc3NlZCBhIHJlYWwgZXJyb3IgYnkgc3RhbXBpbmcgU1RFVFxuICAgICAgdGhpcy53cm9uZ0F0dGVtcHRzKys7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmFwcGx5U3RyZXNzKDE0LCAnV2FpdFx1MjAxNHRoZXJlIHJlYWxseSBJUyBhbiBlcnJvciBpbiB0aGF0IHBocmFzZSEgSW5zcGVjdCBpdCBhZ2Fpbi4nKTtcbiAgICAgIHRoaXMucHJvb2ZOb3RlLnRleHRDb250ZW50ID0gJ05vdCBTVEVUISBUaGlzIHBocmFzZSBjb250YWlucyBhIGdlbnVpbmUgY29weSBlcnJvci4nO1xuICAgICAgdGhpcy5mbGFzaE1pc3Rha2UoZWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmxhc2hNaXN0YWtlKGVsOiBIVE1MRWxlbWVudCk6IHZvaWQge1xuICAgIGVsLmNsYXNzTGlzdC5hZGQoJ21pc3Rha2UtZmxhc2gnKTtcbiAgICBjb25zdCBjZW50ZXIgPSB0aGlzLmdldEVsZW1lbnRDZW50ZXIoZWwpO1xuICAgIHRoaXMuZGVza1NjZW5lLmVtaXRSZWRCdXJzdChjZW50ZXIueCwgY2VudGVyLnkpO1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IGVsLmNsYXNzTGlzdC5yZW1vdmUoJ21pc3Rha2UtZmxhc2gnKSwgNjUwKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlTdHJlc3MoYW1vdW50OiBudW1iZXIsIHRvYXN0TXNnOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmVzcyA9IE1hdGgubWluKDEwMCwgdGhpcy5zdHJlc3MgKyBhbW91bnQpO1xuICAgIHRoaXMuc291bmQucGxheSgnc3VwZXJ2aXNvcl9hbGVydCcsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIHRoaXMuc2V0VG9hc3QodG9hc3RNc2csICdiYWQnKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuXG4gICAgaWYgKHRoaXMuc3RyZXNzID49IDEwMCkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoJ1N0cmVzcyBtYXhlZCBvdXQhIFRoZSBNYW5hZ2luZyBFZGl0b3IgaGFsdGVkIHRoZSBwcmVzcyBydW4uJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RyZXNzID49IDUwIHx8IGFtb3VudCA+PSAxNikge1xuICAgICAgY29uc3Qgd2FybklkeCA9IE1hdGgubWluKFxuICAgICAgICBTVVBFUlZJU09SX1dBUk5JTkdTLmxlbmd0aCAtIDEsXG4gICAgICAgIE1hdGguZmxvb3IoKHRoaXMuc3RyZXNzIC8gMTAwKSAqIFNVUEVSVklTT1JfV0FSTklOR1MubGVuZ3RoKVxuICAgICAgKTtcbiAgICAgIHRoaXMuc2hvd1N1cGVydmlzb3JCdWJibGUoU1VQRVJWSVNPUl9XQVJOSU5HU1t3YXJuSWR4XSwgZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd1N1cGVydmlzb3JCdWJibGUobWVzc2FnZTogc3RyaW5nLCBwaW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN1cGVydmlzb3JNc2cudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMuc3VwZXJ2aXNvckJ1YmJsZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1cGVydmlzb3JCdWJibGVUaW1lciA9IHBpbiA/IDk5OSA6IDMuNDtcbiAgICB0aGlzLmRlc2tTY2VuZS50cmlnZ2VyU3VwZXJ2aXNvclJ1c2gocGluKTtcbiAgfVxuXG4gIHByaXZhdGUgaGlkZVN1cGVydmlzb3JCdWJibGUoKTogdm9pZCB7XG4gICAgdGhpcy5zdXBlcnZpc29yQnViYmxlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VwZXJ2aXNvckJ1YmJsZVRpbWVyID0gMDtcbiAgfVxuXG4gIHByaXZhdGUgc2V0VG9hc3QobXNnOiBzdHJpbmcsIHRvbmU6ICduZXV0cmFsJyB8ICdnb29kJyB8ICdiYWQnKTogdm9pZCB7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCd0b2FzdC1nb29kJywgJ3RvYXN0LWJhZCcpO1xuICAgIGlmICh0b25lID09PSAnZ29vZCcpIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QuYWRkKCd0b2FzdC1nb29kJyk7XG4gICAgaWYgKHRvbmUgPT09ICdiYWQnKSB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgndG9hc3QtYmFkJyk7XG4gIH1cblxuICBzdWJtaXRHYWxsZXkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmNsb3NlUHJvb2ZDYXJkKCk7XG4gICAgdGhpcy5tYWduaWZpZXJGb2xsb3dlci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmhpZGVTdXBlcnZpc29yQnViYmxlKCk7XG4gICAgdGhpcy5kZXNrU2NlbmUuZGlzbWlzc1N1cGVydmlzb3IoKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3ByaW50aW5nJztcbiAgICB0aGlzLnByaW50aW5nQ291bnRkb3duID0gMi4wNTtcblxuICAgIC8vIFRyaWdnZXIgcm90YXJ5IHByZXNzIHJvYXIgKyBtZWNoYW5pY2FsIGNsYW5rICsgcm9sbGluZyBzaGVldCBvdXQhXG4gICAgdGhpcy5zb3VuZC5wbGF5KCdwcmVzc19yb2FyJywgeyB2b2x1bWU6IDAuOTIsIGppdHRlcjogMCB9KTtcbiAgICB0aGlzLmRlc2tTY2VuZS50cmlnZ2VyUHJlc3NSdW4oKTtcbiAgICB0aGlzLmdhbGxleVNoZWV0LmNsYXNzTGlzdC5hZGQoJ3JvbGxpbmctb3V0Jyk7XG5cbiAgICBjb25zdCBlZGl0aW9uID0gR0FMTEVZX0VESVRJT05TW3RoaXMuZWRpdGlvbkluZGV4XTtcbiAgICB0aGlzLnByaW50aW5nU3ViLnRleHRDb250ZW50ID0gYExvY2tpbmcgJHtlZGl0aW9uLm1hc3RoZWFkfSBwbGF0ZXMgJiByb2xsaW5nIHJvdGFyeSBwcmVzc2VzLi4uYDtcbiAgICB0aGlzLnByaW50aW5nQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hQcmludGluZygpOiB2b2lkIHtcbiAgICB0aGlzLnByaW50aW5nQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3N1bW1hcnknO1xuXG4gICAgY29uc3QgdGltZUJvbnVzID0gTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcpICogNDtcbiAgICBjb25zdCBjbGVhbkJvbnVzID0gdGhpcy5mYWxzZVBvc2l0aXZlcyA9PT0gMCAmJiB0aGlzLmVycm9yc0NhdWdodCA9PT0gdGhpcy5lcnJvcnNUb3RhbCA/IDI1MCA6IDA7XG4gICAgY29uc3QgbWlzc2VkUGVuYWx0eSA9ICh0aGlzLmVycm9yc1RvdGFsIC0gdGhpcy5lcnJvcnNDYXVnaHQpICogNDA7XG4gICAgY29uc3Qgcm91bmROZXQgPSBNYXRoLm1heCgwLCB0aW1lQm9udXMgKyBjbGVhbkJvbnVzIC0gbWlzc2VkUGVuYWx0eSk7XG4gICAgdGhpcy5lZGl0aW9uU2NvcmUgKz0gcm91bmROZXQ7XG4gICAgdGhpcy50b3RhbFNjb3JlICs9IHJvdW5kTmV0O1xuXG4gICAgaWYgKHRoaXMuZXJyb3JzQ2F1Z2h0ID09PSB0aGlzLmVycm9yc1RvdGFsKSB7XG4gICAgICB0aGlzLmVkaXRpb25zQ29tcGxldGVkID0gTWF0aC5tYXgodGhpcy5lZGl0aW9uc0NvbXBsZXRlZCwgdGhpcy5lZGl0aW9uSW5kZXggKyAxKTtcbiAgICB9XG4gICAgdGhpcy5wZXJzaXN0QmVzdFNjb3JlKCk7XG5cbiAgICBjb25zdCBzdGF0czogUm91bmRTdGF0cyA9IHtcbiAgICAgIGVkaXRpb25JbmRleDogdGhpcy5lZGl0aW9uSW5kZXgsXG4gICAgICBlcnJvcnNUb3RhbDogdGhpcy5lcnJvcnNUb3RhbCxcbiAgICAgIGVycm9yc0NhdWdodDogdGhpcy5lcnJvcnNDYXVnaHQsXG4gICAgICBkZWNveXNUb3RhbDogdGhpcy5kZWNveXNUb3RhbCxcbiAgICAgIGRlY295c1N0ZXQ6IHRoaXMuZGVjb3lzU3RldCxcbiAgICAgIGZhbHNlUG9zaXRpdmVzOiB0aGlzLmZhbHNlUG9zaXRpdmVzLFxuICAgICAgd3JvbmdBdHRlbXB0czogdGhpcy53cm9uZ0F0dGVtcHRzLFxuICAgICAgY29ycmVjdEF0dGVtcHRzOiB0aGlzLmNvcnJlY3RBdHRlbXB0cyxcbiAgICAgIHRpbWVSZW1haW5pbmc6IHRoaXMudGltZVJlbWFpbmluZyxcbiAgICAgIHN0cmVzczogdGhpcy5zdHJlc3MsXG4gICAgICBlZGl0aW9uU2NvcmU6IHRoaXMuZWRpdGlvblNjb3JlLFxuICAgIH07XG5cbiAgICB0aGlzLnJlbmRlclN1bW1hcnkoc3RhdHMsIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIocmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlUHJvb2ZDYXJkKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc2hvd1N1cGVydmlzb3JCdWJibGUoJ1NUT1AgVEhFIFBSRVNTRVMhIFRha2UgYSBicmVhdGhlciBhbmQgdHJ5IHRoYXQgcHJvb2YgYWdhaW4hJywgdHJ1ZSk7XG4gICAgdGhpcy5wZXJzaXN0QmVzdFNjb3JlKCk7XG5cbiAgICBjb25zdCBzdGF0czogUm91bmRTdGF0cyA9IHtcbiAgICAgIGVkaXRpb25JbmRleDogdGhpcy5lZGl0aW9uSW5kZXgsXG4gICAgICBlcnJvcnNUb3RhbDogdGhpcy5lcnJvcnNUb3RhbCxcbiAgICAgIGVycm9yc0NhdWdodDogdGhpcy5lcnJvcnNDYXVnaHQsXG4gICAgICBkZWNveXNUb3RhbDogdGhpcy5kZWNveXNUb3RhbCxcbiAgICAgIGRlY295c1N0ZXQ6IHRoaXMuZGVjb3lzU3RldCxcbiAgICAgIGZhbHNlUG9zaXRpdmVzOiB0aGlzLmZhbHNlUG9zaXRpdmVzLFxuICAgICAgd3JvbmdBdHRlbXB0czogdGhpcy53cm9uZ0F0dGVtcHRzLFxuICAgICAgY29ycmVjdEF0dGVtcHRzOiB0aGlzLmNvcnJlY3RBdHRlbXB0cyxcbiAgICAgIHRpbWVSZW1haW5pbmc6IHRoaXMudGltZVJlbWFpbmluZyxcbiAgICAgIHN0cmVzczogdGhpcy5zdHJlc3MsXG4gICAgICBlZGl0aW9uU2NvcmU6IHRoaXMuZWRpdGlvblNjb3JlLFxuICAgIH07XG5cbiAgICB0aGlzLnJlbmRlclN1bW1hcnkoc3RhdHMsIHRydWUsIHJlYXNvbik7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN1bW1hcnkoc3RhdHM6IFJvdW5kU3RhdHMsIGlzR2FtZU92ZXI6IGJvb2xlYW4sIHJlYXNvbj86IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHRvdGFsVHJpZXMgPSBzdGF0cy5jb3JyZWN0QXR0ZW1wdHMgKyBzdGF0cy53cm9uZ0F0dGVtcHRzO1xuICAgIGNvbnN0IGFjY3VyYWN5ID0gdG90YWxUcmllcyA+IDAgPyBNYXRoLnJvdW5kKChzdGF0cy5jb3JyZWN0QXR0ZW1wdHMgLyB0b3RhbFRyaWVzKSAqIDEwMCkgOiAxMDA7XG4gICAgY29uc3QgY2F0Y2hSYXRpbyA9IHN0YXRzLmVycm9yc1RvdGFsID4gMCA/IHN0YXRzLmVycm9yc0NhdWdodCAvIHN0YXRzLmVycm9yc1RvdGFsIDogMTtcblxuICAgIGxldCBncmFkZSA9ICdDIFx1MjAxNCBMQVRFIEVESVRJT04nO1xuICAgIGlmIChpc0dhbWVPdmVyKSB7XG4gICAgICBncmFkZSA9ICdQUkVTUyBIQUxURUQnO1xuICAgIH0gZWxzZSBpZiAoY2F0Y2hSYXRpbyA9PT0gMSAmJiBzdGF0cy5mYWxzZVBvc2l0aXZlcyA9PT0gMCAmJiBhY2N1cmFjeSA+PSA5MCkge1xuICAgICAgZ3JhZGUgPSAnUyBcdTIwMTQgR09MRCBQRU5DSUwgQ0hJRUYnO1xuICAgIH0gZWxzZSBpZiAoY2F0Y2hSYXRpbyA+PSAwLjg1ICYmIGFjY3VyYWN5ID49IDc1KSB7XG4gICAgICBncmFkZSA9ICdBIFx1MjAxNCBGUk9OVC1QQUdFIFJFQURZJztcbiAgICB9IGVsc2UgaWYgKGNhdGNoUmF0aW8gPj0gMC42NSkge1xuICAgICAgZ3JhZGUgPSAnQiBcdTIwMTQgQ0xFQU4gUFJPT0YnO1xuICAgIH1cblxuICAgIGNvbnN0IGlzRmluYWxFZGl0aW9uID0gdGhpcy5lZGl0aW9uSW5kZXggKyAxID49IEdBTExFWV9FRElUSU9OUy5sZW5ndGg7XG5cbiAgICB0aGlzLnN1bW1hcnlLaWNrZXIudGV4dENvbnRlbnQgPSBpc0dhbWVPdmVyXG4gICAgICA/ICdTdXBlcnZpc29yIEludGVydmVudGlvbidcbiAgICAgIDogYEVkaXRpb24gJHt0aGlzLmVkaXRpb25JbmRleCArIDF9IG9mICR7R0FMTEVZX0VESVRJT05TLmxlbmd0aH0gUHJpbnRlZGA7XG4gICAgdGhpcy5zdW1tYXJ5VGl0bGUudGV4dENvbnRlbnQgPSBpc0dhbWVPdmVyXG4gICAgICA/ICdQUkVTUyBSVU4gSEFMVEVEJ1xuICAgICAgOiBpc0ZpbmFsRWRpdGlvblxuICAgICAgICA/ICdGVUxMIFNISUZUIENPTVBMRVRFJ1xuICAgICAgICA6ICdFRElUSU9OIFBSSU5URUQnO1xuICAgIHRoaXMuc3VtbWFyeUdyYWRlLnRleHRDb250ZW50ID0gZ3JhZGU7XG4gICAgdGhpcy5zdW1tYXJ5U3ViLnRleHRDb250ZW50ID0gaXNHYW1lT3ZlclxuICAgICAgPyByZWFzb24gPz8gJ1N0cmVzcyByZWFjaGVkIG1heGltdW0gYmVmb3JlIHRoZSBnYWxsZXkgY2xlYXJlZC4nXG4gICAgICA6IHN0YXRzLmVycm9yc0NhdWdodCA9PT0gc3RhdHMuZXJyb3JzVG90YWxcbiAgICAgICAgPyBgRXZlcnkgY29weSBlcnJvciBjYXVnaHQgYmVmb3JlIHByZXNzIGxvY2shIFRvdGFsIFNoaWZ0IFNjb3JlOiAke3RoaXMudG90YWxTY29yZX0uYFxuICAgICAgICA6IGAke3N0YXRzLmVycm9yc1RvdGFsIC0gc3RhdHMuZXJyb3JzQ2F1Z2h0fSBlcnJvcihzKSBzbGlwcGVkIGludG8gcHJpbnQuIFRvdGFsIFNoaWZ0IFNjb3JlOiAke3RoaXMudG90YWxTY29yZX0uYDtcblxuICAgIHRoaXMuc3VtQ2F1Z2h0LnRleHRDb250ZW50ID0gYCR7c3RhdHMuZXJyb3JzQ2F1Z2h0fSAvICR7c3RhdHMuZXJyb3JzVG90YWx9YDtcbiAgICB0aGlzLnN1bUFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjdXJhY3l9JWA7XG4gICAgdGhpcy5zdW1GYWxzZS50ZXh0Q29udGVudCA9IHN0YXRzLmZhbHNlUG9zaXRpdmVzID09PSAwID8gJzAgRmFsc2UhJyA6IGAke3N0YXRzLmZhbHNlUG9zaXRpdmVzfSBGYWxzZWA7XG4gICAgdGhpcy5zdW1UaW1lLnRleHRDb250ZW50ID0gdGhpcy5mb3JtYXRUaW1lKHN0YXRzLnRpbWVSZW1haW5pbmcpO1xuXG4gICAgaWYgKGlzR2FtZU92ZXIpIHtcbiAgICAgIHRoaXMuc3VtbWFyeVByaW1hcnlCdG4udGV4dENvbnRlbnQgPSAnUmV0cnkgRWRpdGlvbic7XG4gICAgfSBlbHNlIGlmIChpc0ZpbmFsRWRpdGlvbikge1xuICAgICAgdGhpcy5zdW1tYXJ5UHJpbWFyeUJ0bi50ZXh0Q29udGVudCA9ICdQbGF5IE5ldyBTaGlmdCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3VtbWFyeVByaW1hcnlCdG4udGV4dENvbnRlbnQgPSAnTmV4dCBFZGl0aW9uJztcbiAgICB9XG5cbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBmb3JtYXRUaW1lKHNlYzogbnVtYmVyKTogc3RyaW5nIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHNlYykpO1xuICAgIGNvbnN0IG0gPSBNYXRoLmZsb29yKGNsYW1wZWQgLyA2MCk7XG4gICAgY29uc3QgcyA9IGNsYW1wZWQgJSA2MDtcbiAgICByZXR1cm4gYCR7U3RyaW5nKG0pLnBhZFN0YXJ0KDIsICcwJyl9OiR7U3RyaW5nKHMpLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuaHVkRWRpdGlvbi50ZXh0Q29udGVudCA9IGAke3RoaXMuZWRpdGlvbkluZGV4ICsgMX0gLyAke0dBTExFWV9FRElUSU9OUy5sZW5ndGh9YDtcbiAgICB0aGlzLmh1ZEVycm9ycy50ZXh0Q29udGVudCA9IGAke3RoaXMuZXJyb3JzQ2F1Z2h0fSAvICR7dGhpcy5lcnJvcnNUb3RhbH1gO1xuICAgIHRoaXMuaHVkVGltZXIudGV4dENvbnRlbnQgPSB0aGlzLmZvcm1hdFRpbWUodGhpcy50aW1lUmVtYWluaW5nKTtcbiAgICB0aGlzLmh1ZFRpbWVyLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHRoaXMudGltZVJlbWFpbmluZyA8PSAzMCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcblxuICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQodGhpcy5zdHJlc3MpO1xuICAgIHRoaXMuaHVkU3RyZXNzUGN0LnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuaHVkU3RyZXNzRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLmh1ZFN0cmVzc0ZpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnZGFuZ2VyJywgcGN0ID49IDcwKTtcblxuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy50b3RhbFNjb3JlKTtcbiAgICB0aGlzLnNlbmRQcmVzc0J0bi5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgJ3JlYWR5LWdsb3cnLFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmVycm9yc0NhdWdodCA+PSB0aGlzLmVycm9yc1RvdGFsICYmIHRoaXMuZXJyb3JzVG90YWwgPiAwXG4gICAgKTtcbiAgfVxuXG4gIHRpY2soZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIGlmICh0aGlzLnN1cGVydmlzb3JCdWJibGVUaW1lciA+IDAgJiYgdGhpcy5zdXBlcnZpc29yQnViYmxlVGltZXIgPCA1MDApIHtcbiAgICAgIHRoaXMuc3VwZXJ2aXNvckJ1YmJsZVRpbWVyIC09IGR0U2Vjb25kcztcbiAgICAgIGlmICh0aGlzLnN1cGVydmlzb3JCdWJibGVUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuaGlkZVN1cGVydmlzb3JCdWJibGUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gZHRTZWNvbmRzKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgICAgdGhpcy5zdWJtaXRHYWxsZXkoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncHJpbnRpbmcnKSB7XG4gICAgICB0aGlzLnByaW50aW5nQ291bnRkb3duIC09IGR0U2Vjb25kcztcbiAgICAgIGlmICh0aGlzLnByaW50aW5nQ291bnRkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5maW5pc2hQcmludGluZygpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHBhdXNlKCk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgfVxuXG4gIHJlc3VtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICB9XG5cbiAgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgbGl2ZXMgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoKDEwMCAtIHRoaXMuc3RyZXNzKSAvIDI1KSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy50b3RhbFNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIGxpdmVzLFxuICAgICAgc3RyZXNzOiBNYXRoLnJvdW5kKHRoaXMuc3RyZXNzKSxcbiAgICAgIGVkaXRpb25JbmRleDogdGhpcy5lZGl0aW9uSW5kZXgsXG4gICAgICB0b3RhbEVkaXRpb25zOiBHQUxMRVlfRURJVElPTlMubGVuZ3RoLFxuICAgICAgZXJyb3JzQ2F1Z2h0OiB0aGlzLmVycm9yc0NhdWdodCxcbiAgICAgIGVycm9yc1RvdGFsOiB0aGlzLmVycm9yc1RvdGFsLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiAxMCkgLyAxMCxcbiAgICAgIGZhbHNlUG9zaXRpdmVzOiB0aGlzLmZhbHNlUG9zaXRpdmVzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIG11dGVkOiB0aGlzLnNvdW5kLmlzTXV0ZWQoKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlclBvcy54KSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJQb3MueSksXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjtBQVVaLE1BQU0sWUFBTixjQUF3QixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUNsQztBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUEsWUFBd0IsQ0FBQztBQUFBLElBQ3pCLGdCQUFnQixFQUFFLEdBQUcsS0FBSyxHQUFHLElBQUk7QUFBQSxJQUNqQyxhQUFhO0FBQUEsSUFDYixrQkFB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TSxTQUFTLE1BQU07QUFBQSxNQUN2QixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsU0FBSyxNQUFNLFFBQVE7QUFFbkIsVUFBTSxZQUFZLElBQUksVUFBVTtBQUNoQyxVQUFNLEtBQUssSUFBSSxhQUFhLE9BQU8sU0FBUztBQUU1QyxVQUFNLFNBQVMsU0FBUyxlQUFlLGtCQUFrQjtBQUV6RCxVQUFNLGFBQWEsSUFBSSxlQUFBQyxRQUFPLEtBQUs7QUFBQSxNQUNqQyxNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiO0FBQUEsTUFDQSxPQUFPLE9BQU87QUFBQSxNQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxTQUFTO0FBQUEsSUFDbkIsQ0FBQztBQUdELGVBQVcsUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUM3RCxRQUFFLGVBQWU7QUFBQSxJQUNuQixDQUFDO0FBR0QsUUFBSSxTQUFTLFlBQVksSUFBSTtBQUM3QixVQUFNLFdBQVcsQ0FBQyxRQUFnQjtBQUNoQyxZQUFNLEtBQUssS0FBSyxLQUFLLE1BQU0sVUFBVSxLQUFNLEdBQUc7QUFDOUMsZUFBUztBQUNULFNBQUcsS0FBSyxFQUFFO0FBQ1YsNEJBQXNCLFFBQVE7QUFBQSxJQUNoQztBQUNBLDBCQUFzQixRQUFRO0FBRzlCLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxHQUFHLGlCQUFpQjtBQUFBLE1BQzdCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssVUFBVSxJQUFJLENBQUM7QUFDbkQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGFBQUcsS0FBSyxFQUFFO0FBQUEsUUFDWjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixXQUFHLE1BQU07QUFBQSxNQUNYO0FBQUEsTUFDQSxTQUFTO0FBQ1AsV0FBRyxPQUFPO0FBQUEsTUFDWjtBQUFBLE1BQ0EsZ0JBQWdCO0FBQ2QsV0FBRyxXQUFXLENBQUM7QUFBQSxNQUNqQjtBQUFBLE1BQ0EsZUFBZTtBQUNiLFdBQUcsYUFBYTtBQUFBLE1BQ2xCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
