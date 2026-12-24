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

  // ../tmp/pf-build-phaser-shim-tIMb7J/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-tIMb7J/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser4 = __toESM(require_phaser_global_shim());

  // src/scenes/NewsroomScene.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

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
  var SFX_TRACKS = {
    bgm: "assets/audio/bgm_newsroom.mp3",
    plug: "assets/audio/sfx_plug.wav",
    select: "assets/audio/sfx_select.wav",
    correct: "assets/audio/sfx_correct.wav",
    mishap: "assets/audio/sfx_mishap.wav",
    alarm: "assets/audio/sfx_alarm.wav",
    calm: "assets/audio/sfx_calm.wav",
    fanfare: "assets/audio/sfx_fanfare.wav"
  };
  var NewsroomAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    normalBgmVol = 0.28;
    calmBgmVol = 0.11;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: this.normalBgmVol,
        sfxVolume: 0.72,
        muteStorageKey: "nvs_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.mgr.load(SFX_TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: this.normalBgmVol, fadeMs: 600 });
      } else if (!this.bgmStarted) {
        this.preload().then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, volume: this.normalBgmVol, fadeMs: 600 });
          }
        });
      }
    }
    setCalmDuck(isCalm) {
      this.mgr.setBgmVolume(isCalm ? this.calmBgmVol : this.normalBgmVol);
    }
    playPlug() {
      this.mgr.unlock();
      this.mgr.playSfx("plug", { volume: 0.85, jitter: 0.04 });
    }
    playSelect() {
      this.mgr.unlock();
      this.mgr.playSfx("select", { volume: 0.55, jitter: 0.05 });
    }
    playCorrect() {
      this.mgr.unlock();
      this.mgr.playSfx("correct", { volume: 0.85 });
    }
    playMishap() {
      this.mgr.unlock();
      this.mgr.playSfx("mishap", { volume: 0.9 });
    }
    playAlarm() {
      this.mgr.unlock();
      this.mgr.playSfx("alarm", { volume: 0.65, minGapMs: 320 });
    }
    playCalm() {
      this.mgr.unlock();
      this.mgr.playSfx("calm", { volume: 0.75 });
    }
    playFanfare() {
      this.mgr.unlock();
      this.mgr.playSfx("fanfare", { volume: 0.85 });
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/components/StudioMonitor.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var PROP_MAP = {
    mic: { key: "props_a", frame: 0, baseScale: 0.42 },
    folder: { key: "props_a", frame: 1, baseScale: 0.42 },
    calendar: { key: "props_a", frame: 2, baseScale: 0.42 },
    extinguisher: { key: "props_a", frame: 3, baseScale: 0.42 },
    magnifier: { key: "props_b", frame: 0, baseScale: 0.22 },
    rulebook: { key: "props_b", frame: 1, baseScale: 0.22 },
    megaphone: { key: "props_b", frame: 2, baseScale: 0.22 },
    phone: { key: "props_b", frame: 3, baseScale: 0.22 }
  };
  var StudioMonitor = class extends import_phaser.default.GameObjects.Container {
    bgGfx;
    stageGfx;
    fxGfx;
    scanlineGfx;
    reporter;
    propMain;
    propExtra;
    deskTagBg;
    deskTagText;
    statusBadgeBg;
    statusBadgeText;
    speechBubbleBg;
    speechText;
    cueBarBg;
    cueText;
    monitorW = 420;
    monitorH = 260;
    activeStyle = "refuse_quit";
    isMishapMode = false;
    isSuccessMode = false;
    animTime = 0;
    constructor(scene, x, y) {
      super(scene, x, y);
      this.bgGfx = scene.add.graphics();
      this.stageGfx = scene.add.graphics();
      this.fxGfx = scene.add.graphics();
      this.scanlineGfx = scene.add.graphics();
      this.reporter = scene.add.sprite(0, 12, "reporter", 0);
      this.propMain = scene.add.sprite(65, 18, "props_a", 0);
      this.propExtra = scene.add.sprite(-70, 20, "props_a", 1).setVisible(false);
      this.deskTagBg = scene.add.graphics();
      this.deskTagText = scene.add.text(0, 0, "TOKYO DESK", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#fef3c7"
      }).setOrigin(0, 0.5);
      this.statusBadgeBg = scene.add.graphics();
      this.statusBadgeText = scene.add.text(0, 0, "LIVE BRIEF", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        color: "#ffffff"
      }).setOrigin(1, 0.5);
      this.speechBubbleBg = scene.add.graphics();
      this.speechText = scene.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#0f172a",
        align: "center"
      }).setOrigin(0.5);
      this.cueBarBg = scene.add.graphics();
      this.cueText = scene.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "14px",
        color: "#e2e8f0",
        align: "center"
      }).setOrigin(0.5);
      this.add([
        this.bgGfx,
        this.stageGfx,
        this.reporter,
        this.propMain,
        this.propExtra,
        this.fxGfx,
        this.speechBubbleBg,
        this.speechText,
        this.scanlineGfx,
        this.deskTagBg,
        this.deskTagText,
        this.statusBadgeBg,
        this.statusBadgeText,
        this.cueBarBg,
        this.cueText
      ]);
    }
    setMonitorSize(w, h) {
      this.monitorW = Math.max(260, Math.round(w));
      this.monitorH = Math.max(170, Math.round(h));
      this.redrawFrame();
    }
    redrawFrame() {
      const w = this.monitorW;
      const h = this.monitorH;
      const hw = w / 2;
      const hh = h / 2;
      this.bgGfx.clear();
      this.bgGfx.fillStyle(725532, 0.96);
      this.bgGfx.fillRoundedRect(-hw - 8, -hh - 8, w + 16, h + 16, 16);
      this.bgGfx.lineStyle(3, this.isMishapMode ? 16347926 : this.isSuccessMode ? 1096065 : 13142613, 1);
      this.bgGfx.strokeRoundedRect(-hw - 8, -hh - 8, w + 16, h + 16, 16);
      this.stageGfx.clear();
      const bgTop = this.isMishapMode ? 3872792 : this.isSuccessMode ? 1061673 : 1518402;
      const bgBot = this.isMishapMode ? 2363414 : this.isSuccessMode ? 729630 : 990510;
      this.stageGfx.fillGradientStyle(bgTop, bgTop, bgBot, bgBot, 1);
      this.stageGfx.fillRoundedRect(-hw, -hh, w, h, 10);
      this.stageGfx.lineStyle(1, this.isMishapMode ? 16486972 : 3718648, 0.14);
      for (let gx = -hw + 24; gx < hw; gx += 32) {
        this.stageGfx.lineBetween(gx, -hh + 30, gx, hh - 32);
      }
      for (let gy = -hh + 36; gy < hh - 30; gy += 28) {
        this.stageGfx.lineBetween(-hw + 8, gy, hw - 8, gy);
      }
      const cueH = Math.max(36, Math.round(h * 0.145));
      const ledgeY = hh - cueH - 22;
      this.stageGfx.fillStyle(4139292, 0.94);
      this.stageGfx.fillRect(-hw + 2, ledgeY, w - 4, 22);
      this.stageGfx.lineStyle(2, 13142613, 0.75);
      this.stageGfx.lineBetween(-hw + 2, ledgeY, hw - 2, ledgeY);
      this.scanlineGfx.clear();
      this.scanlineGfx.fillStyle(0, 0.07);
      for (let sy = -hh + 4; sy < hh - cueH - 6; sy += 6) {
        this.scanlineGfx.fillRect(-hw + 2, sy, w - 4, 2);
      }
      this.deskTagBg.clear();
      this.deskTagBg.fillStyle(988970, 0.88);
      this.deskTagBg.fillRoundedRect(-hw + 8, -hh + 8, 134, 24, 6);
      this.deskTagBg.lineStyle(1.5, 3718648, 0.8);
      this.deskTagBg.strokeRoundedRect(-hw + 8, -hh + 8, 134, 24, 6);
      this.deskTagText.setPosition(-hw + 16, -hh + 20);
      const badgeColor = this.isMishapMode ? 15357964 : this.isSuccessMode ? 366185 : 14427686;
      this.statusBadgeBg.clear();
      this.statusBadgeBg.fillStyle(badgeColor, 0.95);
      this.statusBadgeBg.fillRoundedRect(hw - 116, -hh + 8, 108, 24, 6);
      this.statusBadgeText.setPosition(hw - 16, -hh + 20);
      this.cueBarBg.clear();
      this.cueBarBg.fillStyle(this.isMishapMode ? 8138002 : this.isSuccessMode ? 413243 : 988970, 0.95);
      this.cueBarBg.fillRoundedRect(-hw + 4, hh - cueH - 4, w - 8, cueH, 6);
      this.cueBarBg.lineStyle(1, this.isMishapMode ? 16486972 : this.isSuccessMode ? 3462041 : 3718648, 0.45);
      this.cueBarBg.strokeRoundedRect(-hw + 4, hh - cueH - 4, w - 8, cueH, 6);
      this.cueText.setPosition(0, hh - cueH / 2 - 4).setStyle({
        fontSize: `${Math.max(12, Math.min(15, Math.round(w * 0.033)))}px`,
        wordWrap: { width: w - 24 }
      });
      const unitScale = Math.min(1.42, Math.max(0.65, (h - cueH - 50) / 215));
      this.reporter.setScale(0.76 * unitScale);
      this.applyPropScale(this.propMain, unitScale);
      this.applyPropScale(this.propExtra, unitScale);
    }
    applyPropScale(sprite, unitScale) {
      const texKey = sprite.texture.key;
      const base = texKey === "props_b" ? 0.28 : 0.54;
      sprite.setScale(base * unitScale);
    }
    showBrief(region, cue, style, prop, pose) {
      this.isMishapMode = false;
      this.isSuccessMode = false;
      this.activeStyle = style;
      this.animTime = 0;
      this.deskTagText.setText(region);
      this.statusBadgeText.setText("\u25CF BRIEF");
      this.cueText.setText(cue).setColor("#e0f2fe");
      this.reporter.setFrame(pose).setRotation(0).setFlipX(false).setAlpha(1);
      const pInfo = PROP_MAP[prop];
      this.propMain.setTexture(pInfo.key, pInfo.frame).setVisible(true).setRotation(0).setAlpha(1);
      this.propExtra.setVisible(false).setRotation(0).setAlpha(1);
      this.setSpeechBubble(this.getBriefBubbleText(style), false);
      this.redrawFrame();
    }
    showMishap(mishapAnim, prop, caption, particleLabel) {
      this.isMishapMode = true;
      this.isSuccessMode = false;
      this.activeStyle = mishapAnim;
      this.animTime = 0;
      this.statusBadgeText.setText("! MISHAP");
      this.cueText.setText(caption).setColor("#fed7aa");
      this.reporter.setFrame(1).setRotation(0).setFlipX(false).setAlpha(1);
      const pInfo = PROP_MAP[prop];
      this.propMain.setTexture(pInfo.key, pInfo.frame).setVisible(true).setRotation(0).setAlpha(1);
      this.propExtra.setVisible(false).setRotation(0).setAlpha(1);
      if (mishapAnim === "mishap_handout_secrets" || mishapAnim === "mishap_stack_boxes") {
        this.propExtra.setTexture(pInfo.key, pInfo.frame).setVisible(true);
      } else if (mishapAnim === "mishap_spray_calendar") {
        this.propExtra.setTexture("props_a", 2).setVisible(true);
      }
      this.setSpeechBubble(particleLabel, true);
      this.redrawFrame();
    }
    showSuccess(caption, verbPhrase, prop) {
      this.isMishapMode = false;
      this.isSuccessMode = true;
      this.animTime = 0;
      this.statusBadgeText.setText("\u2713 ON AIR");
      this.cueText.setText(caption).setColor("#a7f3d0");
      this.reporter.setFrame(3).setRotation(0).setFlipX(false).setAlpha(1);
      const pInfo = PROP_MAP[prop];
      this.propMain.setTexture(pInfo.key, pInfo.frame).setVisible(true).setRotation(0).setAlpha(1);
      this.propExtra.setVisible(false);
      this.setSpeechBubble(`${verbPhrase}!`, false);
      this.redrawFrame();
    }
    getBriefBubbleText(style) {
      switch (style) {
        case "refuse_quit":
          return "NEVER QUIT!";
        case "surrender_stamp":
          return "OKAY, APPROVED!";
        case "leak_secret":
          return "OOPS! SECRET!";
        case "postpone_calendar":
          return "MOVE TO MONDAY";
        case "extinguish_fire":
          return "PUT OUT FIRE!";
        case "inspect_clue":
          return "INVESTIGATING...";
        case "lookup_book":
          return "CHECKING ATLAS...";
        case "execute_plan":
          return "LAUNCHING TEST!";
        case "keep_broadcasting":
          return "STAYING LIVE!";
        case "follow_rules":
          return "RULES CHECKED!";
        case "cancel_event":
          return "MATCH CANCELED!";
        case "reject_offer":
          return "NO THANKS!";
        default:
          return "LIVE BRIEF";
      }
    }
    setSpeechBubble(label, isAlert) {
      this.speechText.setText(label);
      const padX = 12;
      const bw = Math.max(92, this.speechText.width + padX * 2);
      const bh = 26;
      const bx = this.monitorW * 0.14;
      const by = -this.monitorH * 0.28;
      this.speechText.setPosition(bx, by).setColor(isAlert ? "#7c2d12" : "#0f172a");
      this.speechBubbleBg.clear();
      this.speechBubbleBg.fillStyle(isAlert ? 16707722 : 16317180, 0.96);
      this.speechBubbleBg.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
      this.speechBubbleBg.lineStyle(2, isAlert ? 15357964 : 165063, 0.9);
      this.speechBubbleBg.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 8);
    }
    tick(dt) {
      this.animTime += dt;
      const t = this.animTime;
      const hw = this.monitorW / 2;
      const hh = this.monitorH / 2;
      const cueH = Math.max(36, Math.round(this.monitorH * 0.145));
      const baseY = hh - cueH - 22 - this.reporter.displayHeight * 0.42;
      const repX = -hw * 0.26;
      const propX = hw * 0.28;
      this.fxGfx.clear();
      if (this.isSuccessMode) {
        this.reporter.setPosition(repX, baseY - Math.abs(Math.sin(t * 7)) * 12);
        this.reporter.setRotation(Math.sin(t * 7) * 0.06);
        this.propMain.setPosition(propX, baseY - 6 + Math.sin(t * 5) * 6);
        this.propMain.setRotation(Math.sin(t * 5) * 0.1);
        for (let i = 0; i < 6; i++) {
          const ang = t * 2.5 + i * Math.PI * 2 / 6;
          const r = 34 + Math.sin(t * 4 + i) * 8;
          this.fxGfx.fillStyle(i % 2 === 0 ? 3462041 : 16498468, 0.85);
          this.fxGfx.fillCircle(repX + Math.cos(ang) * r, baseY - 12 + Math.sin(ang) * (r * 0.6), 4);
        }
        return;
      }
      this.reporter.setPosition(repX, baseY + Math.sin(t * 3.5) * 3);
      this.reporter.setRotation(Math.sin(t * 2.5) * 0.03);
      this.propMain.setPosition(propX, baseY + Math.cos(t * 3.5) * 4);
      this.propMain.setRotation(0);
      switch (this.activeStyle) {
        // --- BRIEF ANIMATIONS ---
        case "refuse_quit": {
          this.reporter.setPosition(repX + Math.sin(t * 8) * 4, baseY - Math.abs(Math.sin(t * 8)) * 7);
          this.propMain.setPosition(propX, baseY - Math.abs(Math.sin(t * 6)) * 6);
          this.drawSweatDrops(repX + 26, baseY - 30, t);
          break;
        }
        case "postpone_calendar": {
          const slide = t * 0.9 % 1;
          this.propMain.setPosition(propX - 18 + slide * 36, baseY);
          this.fxGfx.lineStyle(3, 3718648, 0.9);
          this.fxGfx.lineBetween(propX - 30, baseY + 28, propX + 26, baseY + 28);
          this.fxGfx.fillStyle(3718648, 0.9);
          this.fxGfx.fillTriangle(propX + 34, baseY + 28, propX + 22, baseY + 21, propX + 22, baseY + 35);
          break;
        }
        case "extinguish_fire": {
          this.propMain.setPosition(propX - 18, baseY);
          this.propMain.setRotation(-0.25 + Math.sin(t * 10) * 0.12);
          this.drawFlames(propX + 34, baseY + 18, t, 1);
          this.drawFoamStream(propX - 6, baseY - 8, propX + 30, baseY + 12, t);
          break;
        }
        case "inspect_clue": {
          this.reporter.setPosition(repX + 10, baseY + 4);
          this.propMain.setPosition(propX - 10 + Math.cos(t * 3) * 16, baseY + Math.sin(t * 3) * 10);
          this.propMain.setRotation(Math.sin(t * 3) * 0.18);
          this.fxGfx.fillStyle(3718648, 0.65);
          this.fxGfx.fillEllipse(propX - 18, baseY + 24, 14, 7);
          this.fxGfx.fillEllipse(propX + 6, baseY + 18, 14, 7);
          break;
        }
        case "lookup_book": {
          this.propMain.setPosition(propX, baseY + 4);
          this.propMain.setRotation(Math.sin(t * 6) * 0.08);
          this.fxGfx.lineStyle(2, 16498468, 0.8);
          const pageY = baseY - 10 + Math.sin(t * 8) * 6;
          this.fxGfx.lineBetween(propX - 16, pageY, propX + 16, pageY);
          break;
        }
        case "execute_plan": {
          const lift = t * 0.7 % 1 * 32;
          this.propMain.setPosition(propX, baseY + 8);
          this.fxGfx.fillStyle(3718648, 0.9);
          this.fxGfx.fillCircle(propX + 26, baseY + 14 - lift, 11);
          this.fxGfx.lineStyle(2, 16708551, 0.85);
          this.fxGfx.lineBetween(propX + 26, baseY + 25 - lift, propX + 26, baseY + 35 - lift);
          break;
        }
        case "keep_broadcasting": {
          this.drawSoundWaves(propX, baseY - 12, t, 3718648);
          break;
        }
        case "follow_rules": {
          this.propMain.setPosition(propX, baseY + 2);
          this.fxGfx.lineStyle(4, 3462041, 0.95);
          this.fxGfx.lineBetween(propX - 14, baseY - 26, propX - 4, baseY - 16);
          this.fxGfx.lineBetween(propX - 4, baseY - 16, propX + 14, baseY - 34);
          break;
        }
        case "cancel_event": {
          this.propMain.setPosition(propX, baseY + Math.sin(t * 16) * 3);
          this.propMain.setRotation(Math.sin(t * 16) * 0.1);
          const a = 0.55 + Math.sin(t * 6) * 0.4;
          this.fxGfx.lineStyle(4, 15680580, a);
          this.fxGfx.lineBetween(propX - 18, baseY - 26, propX + 18, baseY + 6);
          this.fxGfx.lineBetween(propX + 18, baseY - 26, propX - 18, baseY + 6);
          break;
        }
        case "reject_offer": {
          const push = Math.sin(t * 5) * 14;
          this.propMain.setPosition(propX + Math.max(0, push), baseY);
          this.propMain.setRotation(push * 0.02);
          break;
        }
        case "leak_secret": {
          this.propMain.setPosition(propX - 12, baseY - 6 + Math.sin(t * 9) * 5);
          this.propMain.setRotation(Math.sin(t * 9) * 0.16);
          this.fxGfx.fillStyle(15680580, 0.85);
          this.fxGfx.fillCircle(propX + 18, baseY - 22, 6 + Math.sin(t * 12) * 2);
          break;
        }
        case "surrender_stamp": {
          this.propMain.setPosition(propX, baseY + Math.abs(Math.sin(t * 5)) * 8);
          break;
        }
        // --- FUNNY MISHAP ANIMATIONS ---
        case "mishap_handout_secrets": {
          const toss = t * 1.4 % 1;
          this.reporter.setPosition(repX, baseY - Math.abs(Math.sin(t * 10)) * 8);
          this.propMain.setPosition(repX + 20 + toss * 130, baseY - Math.sin(toss * Math.PI) * 54);
          this.propMain.setRotation(toss * 4.5);
          const toss2 = (t * 1.4 + 0.5) % 1;
          this.propExtra.setPosition(repX + 20 + toss2 * 130, baseY - Math.sin(toss2 * Math.PI) * 46);
          this.propExtra.setRotation(-toss2 * 4);
          break;
        }
        case "mishap_spray_calendar": {
          this.reporter.setPosition(repX, baseY + Math.sin(t * 14) * 4);
          this.propMain.setPosition(repX + 54, baseY);
          this.propMain.setRotation(-0.35 + Math.sin(t * 18) * 0.08);
          this.propExtra.setPosition(propX + 18, baseY + Math.sin(t * 20) * 3);
          this.drawFoamStream(repX + 74, baseY - 12, propX + 16, baseY - 4, t);
          break;
        }
        case "mishap_wear_calendar": {
          this.reporter.setPosition(repX + 18, baseY + 6);
          this.propMain.setPosition(repX + 18, baseY - 44 + Math.sin(t * 9) * 3);
          this.propMain.setRotation(Math.sin(t * 7) * 0.18);
          break;
        }
        case "mishap_hang_high": {
          this.propMain.setPosition(propX, -hh + 58 + Math.sin(t * 5) * 4);
          this.propMain.setRotation(Math.sin(t * 5) * 0.2);
          break;
        }
        case "mishap_delay_fire": {
          this.propMain.setPosition(propX - 18, baseY);
          this.drawFlames(propX + 34, baseY + 14, t, 1.35);
          break;
        }
        case "mishap_stare_ceiling": {
          this.reporter.setPosition(repX + Math.sin(t * 6) * 14, baseY + 8);
          this.reporter.setRotation(-0.35);
          this.propMain.setPosition(propX, baseY + 22);
          this.drawStars(repX + 10, baseY - 40, t);
          break;
        }
        case "mishap_duck_danger": {
          this.reporter.setPosition(repX, baseY + 26 + Math.sin(t * 14) * 3);
          this.propMain.setPosition(propX, baseY - 20 + Math.sin(t * 12) * 12);
          break;
        }
        case "mishap_tuck_baby": {
          this.propMain.setPosition(propX, baseY + 10);
          this.propMain.setRotation(Math.sin(t * 4) * 0.14);
          this.drawZzz(propX + 16, baseY - 16, t);
          break;
        }
        case "mishap_nap_desk": {
          this.reporter.setPosition(repX, baseY + 16);
          this.reporter.setRotation(0.32);
          this.drawZzz(repX + 26, baseY - 24, t);
          break;
        }
        case "mishap_blast_speaker":
        case "mishap_shout_megaphone": {
          this.reporter.setPosition(repX - Math.abs(Math.sin(t * 16)) * 8, baseY);
          this.propMain.setPosition(propX - 16, baseY - 4);
          this.propMain.setRotation(Math.sin(t * 22) * 0.15);
          this.drawSoundWaves(propX + 14, baseY - 6, t * 2, 16347926);
          break;
        }
        case "mishap_walk_off":
        case "mishap_carry_mic_out": {
          const walk = t * 0.8 % 1;
          this.reporter.setPosition(repX - walk * 90, baseY + Math.abs(Math.sin(t * 12)) * 5);
          this.reporter.setAlpha(1 - walk * 0.75);
          this.propMain.setPosition(propX, baseY + 10);
          break;
        }
        case "mishap_wave_flag": {
          this.reporter.setPosition(repX, baseY);
          const wave = Math.sin(t * 10) * 10;
          this.fxGfx.lineStyle(3, 16317180, 0.95);
          this.fxGfx.lineBetween(propX - 10, baseY + 24, propX - 10, baseY - 34);
          this.fxGfx.fillStyle(16317180, 0.95);
          this.fxGfx.fillRect(propX - 10, baseY - 34 + wave * 0.25, 36, 22);
          break;
        }
        case "mishap_power_out":
        case "mishap_talk_dark": {
          this.fxGfx.fillStyle(132631, 0.55 + Math.sin(t * 12) * 0.15);
          this.fxGfx.fillRect(-hw + 2, -hh + 34, this.monitorW - 4, this.monitorH - 68);
          this.drawStars(propX, baseY - 12, t);
          break;
        }
        case "mishap_stink_mug": {
          this.fxGfx.lineStyle(4, 8702998, 0.85);
          for (let i = -1; i <= 1; i++) {
            const sx = propX + i * 16;
            const sy = baseY - (t * 36 + (i + 1) * 14) % 44;
            this.fxGfx.strokeCircle(sx + Math.sin(t * 6 + i) * 5, sy, 8);
          }
          break;
        }
        case "mishap_party_wild": {
          this.reporter.setPosition(repX + Math.sin(t * 12) * 18, baseY - Math.abs(Math.sin(t * 12)) * 16);
          this.reporter.setRotation(Math.sin(t * 12) * 0.28);
          this.drawStars(0, baseY - 26, t * 2);
          break;
        }
        case "mishap_stand_book": {
          this.propMain.setPosition(repX + 10, baseY + 26);
          this.reporter.setPosition(repX + 10, baseY - 16);
          this.reporter.setRotation(Math.sin(t * 10) * 0.26);
          break;
        }
        default: {
          this.reporter.setPosition(repX + Math.sin(t * 14) * 6, baseY);
          this.reporter.setRotation(Math.sin(t * 10) * 0.14);
          this.propMain.setPosition(propX + Math.cos(t * 10) * 12, baseY - Math.abs(Math.sin(t * 10)) * 18);
          this.propMain.setRotation(Math.sin(t * 12) * 0.45);
          this.drawStars(propX, baseY - 30, t);
          break;
        }
      }
    }
    drawSweatDrops(x, y, t) {
      const drop = t * 24 % 18;
      this.fxGfx.fillStyle(3718648, 0.9);
      this.fxGfx.fillCircle(x, y + drop, 4);
      this.fxGfx.fillCircle(x + 12, y + (drop + 9) % 18, 3);
    }
    drawFlames(x, y, t, scale) {
      const flick = Math.sin(t * 22) * 4 * scale;
      this.fxGfx.fillStyle(15680580, 0.92);
      this.fxGfx.fillTriangle(x - 16 * scale, y, x + 16 * scale, y, x + flick * 0.5, y - 34 * scale - flick);
      this.fxGfx.fillStyle(16498468, 0.95);
      this.fxGfx.fillTriangle(x - 9 * scale, y, x + 9 * scale, y, x - flick * 0.4, y - 22 * scale + flick * 0.5);
    }
    drawFoamStream(x1, y1, x2, y2, t) {
      for (let i = 0; i < 7; i++) {
        const p = (t * 2.4 + i / 7) % 1;
        const px = import_phaser.default.Math.Linear(x1, x2, p);
        const py = import_phaser.default.Math.Linear(y1, y2, p) + Math.sin(p * 10 + t * 8) * 5;
        this.fxGfx.fillStyle(16317180, 0.92 - p * 0.2);
        this.fxGfx.fillCircle(px, py, 5 + p * 8);
      }
    }
    drawSoundWaves(x, y, t, color) {
      for (let i = 0; i < 3; i++) {
        const p = (t * 1.4 + i / 3) % 1;
        this.fxGfx.lineStyle(3, color, 1 - p);
        this.fxGfx.strokeCircle(x, y, 10 + p * 36);
      }
    }
    drawStars(x, y, t) {
      for (let i = 0; i < 4; i++) {
        const a = t * 5 + i * Math.PI / 2;
        this.fxGfx.fillStyle(i % 2 === 0 ? 16498468 : 16347926, 0.95);
        this.fxGfx.fillCircle(x + Math.cos(a) * 20, y + Math.sin(a) * 10, 4.5);
      }
    }
    drawZzz(x, y, t) {
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.8 + i / 3) % 1;
        this.fxGfx.fillStyle(9684477, 1 - p);
        this.fxGfx.fillCircle(x + i * 8, y - p * 26, 4 + i);
      }
    }
  };

  // src/components/SwitchboardPanel.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());
  var SwitchboardPanel = class extends import_phaser2.default.GameObjects.Container {
    callbacks;
    boardGfx;
    wireGfx;
    sparkGfx;
    verbTitleText;
    verbCoreText;
    dragHintText;
    verbHitZone;
    panelW = 540;
    panelH = 260;
    verbJackX = -170;
    verbJackY = 0;
    verbBoxW = 148;
    verbBoxH = 88;
    terminals = [];
    isDragging = false;
    dragX = 0;
    dragY = 0;
    connectedTerminal = null;
    pulseTime = 0;
    locked = false;
    pointerMoveHandler;
    pointerUpHandler;
    constructor(scene, x, y, callbacks) {
      super(scene, x, y);
      this.callbacks = callbacks;
      this.boardGfx = scene.add.graphics();
      this.wireGfx = scene.add.graphics();
      this.sparkGfx = scene.add.graphics();
      this.verbTitleText = scene.add.text(0, 0, "BASE VERB CORE", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        color: "#f59e0b"
      }).setOrigin(0.5);
      this.verbCoreText = scene.add.text(0, 0, "GIVE", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "30px",
        color: "#fef3c7"
      }).setOrigin(0.5);
      this.dragHintText = scene.add.text(0, 0, "Drag cable or tap terminal", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "12px",
        color: "#94a3b8"
      }).setOrigin(0.5);
      this.verbHitZone = scene.add.zone(0, 0, 150, 90).setInteractive({ useHandCursor: true });
      this.verbHitZone.on("pointerdown", (pointer) => {
        if (this.locked) return;
        this.isDragging = true;
        const local = this.worldToLocal(pointer.x, pointer.y);
        this.dragX = local.x;
        this.dragY = local.y;
        this.callbacks.onCablePickup();
      });
      this.add([
        this.boardGfx,
        this.verbTitleText,
        this.verbCoreText,
        this.dragHintText,
        this.verbHitZone,
        this.wireGfx,
        this.sparkGfx
      ]);
      this.pointerMoveHandler = (pointer) => {
        if (!this.isDragging) return;
        const local = this.worldToLocal(pointer.x, pointer.y);
        this.dragX = local.x;
        this.dragY = local.y;
        this.updateHoverFromPoint(local.x, local.y);
      };
      this.pointerUpHandler = (pointer) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        const local = this.worldToLocal(pointer.x, pointer.y);
        const hit = this.findTerminalAt(local.x, local.y);
        if (hit && !this.locked) {
          this.connectToTerminal(hit);
        }
        this.clearHovers();
      };
      scene.input.on("pointermove", this.pointerMoveHandler);
      scene.input.on("pointerup", this.pointerUpHandler);
    }
    destroy(fromScene) {
      this.scene?.input?.off("pointermove", this.pointerMoveHandler);
      this.scene?.input?.off("pointerup", this.pointerUpHandler);
      this.clearTerminals();
      super.destroy(fromScene);
    }
    worldToLocal(wx, wy) {
      return { x: wx - this.x, y: wy - this.y };
    }
    setLocked(locked) {
      this.locked = locked;
      if (locked) {
        this.isDragging = false;
      }
    }
    setPanelSize(w, h) {
      this.panelW = Math.max(300, Math.round(w));
      this.panelH = Math.max(175, Math.round(h));
      this.layoutNodes();
      this.redrawBoard();
    }
    loadDispatch(baseVerb, options) {
      this.clearTerminals();
      this.connectedTerminal = null;
      this.isDragging = false;
      this.locked = false;
      this.verbCoreText.setText(baseVerb);
      const isCoarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.dragHintText.setText(isCoarse ? "Tap a particle or drag wire" : "Drag wire or click [1\u20134]");
      options.forEach((opt, idx) => {
        const hitZone = this.scene.add.zone(0, 0, 140, 48).setInteractive({ useHandCursor: true });
        const labelText = this.scene.add.text(0, 0, opt.particle, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "21px",
          color: "#f8fafc"
        }).setOrigin(0.5);
        const keyBadge = this.scene.add.text(0, 0, `${idx + 1}`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "12px",
          color: "#94a3b8"
        }).setOrigin(0.5);
        const node = {
          option: opt,
          x: 0,
          y: 0,
          w: 140,
          h: 46,
          jackX: 0,
          jackY: 0,
          hitZone,
          labelText,
          keyBadge,
          hovered: false,
          state: "idle"
        };
        hitZone.on("pointerover", () => {
          if (!this.locked) {
            node.hovered = true;
            this.redrawBoard();
          }
        });
        hitZone.on("pointerout", () => {
          node.hovered = false;
          this.redrawBoard();
        });
        hitZone.on("pointerdown", () => {
          if (this.locked) return;
          this.connectToTerminal(node);
        });
        this.terminals.push(node);
        this.add([hitZone, labelText, keyBadge]);
      });
      this.bringToTop(this.wireGfx);
      this.bringToTop(this.sparkGfx);
      this.layoutNodes();
      this.redrawBoard();
    }
    triggerByIndex(index) {
      if (this.locked) return;
      const node = this.terminals[index];
      if (node) {
        this.connectToTerminal(node);
      }
    }
    triggerByParticle(particle) {
      if (this.locked) return;
      const node = this.terminals.find((t) => t.option.particle.toUpperCase() === particle.toUpperCase());
      if (node) {
        this.connectToTerminal(node);
      }
    }
    connectToTerminal(node) {
      this.connectedTerminal = node;
      this.terminals.forEach((t) => {
        if (t !== node && t.state !== "wrong") t.state = "idle";
      });
      node.state = node.option.isCorrect ? "correct" : "wrong";
      this.redrawBoard();
      this.callbacks.onWireSelect(node.option);
    }
    clearTerminals() {
      this.terminals.forEach((t) => {
        t.hitZone.destroy();
        t.labelText.destroy();
        t.keyBadge.destroy();
      });
      this.terminals = [];
    }
    clearHovers() {
      this.terminals.forEach((t) => {
        t.hovered = false;
      });
      this.redrawBoard();
    }
    updateHoverFromPoint(lx, ly) {
      let changed = false;
      this.terminals.forEach((t) => {
        const hit = Math.abs(lx - t.x) <= t.w / 2 + 16 && Math.abs(ly - t.y) <= t.h / 2 + 6;
        if (t.hovered !== hit) {
          t.hovered = hit;
          changed = true;
        }
      });
      if (changed) this.redrawBoard();
    }
    findTerminalAt(lx, ly) {
      for (const t of this.terminals) {
        if (Math.abs(lx - t.x) <= t.w / 2 + 22 && Math.abs(ly - t.y) <= t.h / 2 + 10) {
          return t;
        }
      }
      return null;
    }
    layoutNodes() {
      const w = this.panelW;
      const h = this.panelH;
      const hw = w / 2;
      this.verbBoxW = Math.max(108, Math.min(156, Math.round(w * 0.29)));
      this.verbBoxH = Math.max(76, Math.min(106, Math.round(h * 0.42)));
      const verbCenterX = -hw + 20 + this.verbBoxW / 2;
      this.verbJackX = verbCenterX + this.verbBoxW / 2 + 6;
      this.verbJackY = 0;
      this.verbTitleText.setPosition(verbCenterX, -this.verbBoxH / 2 - 14);
      this.verbCoreText.setPosition(verbCenterX, 0).setFontSize(`${Math.max(22, Math.min(32, Math.round(this.verbBoxW * 0.22)))}px`);
      this.dragHintText.setPosition(verbCenterX, this.verbBoxH / 2 + 18);
      this.verbHitZone.setPosition(verbCenterX + 8, 0).setSize(this.verbBoxW + 24, this.verbBoxH + 20);
      const count = this.terminals.length;
      if (count === 0) return;
      const termW = Math.max(116, Math.min(176, Math.round(w * 0.34)));
      const availH = h - 26;
      const gap = Math.max(6, Math.min(12, Math.round(h * 0.035)));
      const termH = Math.max(40, Math.min(54, Math.floor((availH - gap * (count - 1)) / count)));
      const totalStackH = termH * count + gap * (count - 1);
      const startY = -totalStackH / 2 + termH / 2;
      const termX = hw - 18 - termW / 2;
      this.terminals.forEach((node, idx) => {
        node.w = termW;
        node.h = termH;
        node.x = termX;
        node.y = startY + idx * (termH + gap);
        node.jackX = termX - termW / 2 - 6;
        node.jackY = node.y;
        node.hitZone.setPosition(node.x - 6, node.y).setSize(termW + 20, Math.max(44, termH));
        node.labelText.setPosition(node.x + 6, node.y).setFontSize(`${Math.max(17, Math.min(22, Math.round(termH * 0.45)))}px`);
        node.keyBadge.setPosition(node.x + termW / 2 - 14, node.y);
      });
    }
    redrawBoard() {
      const w = this.panelW;
      const h = this.panelH;
      const hw = w / 2;
      const hh = h / 2;
      this.boardGfx.clear();
      this.boardGfx.fillStyle(1120806, 0.94);
      this.boardGfx.fillRoundedRect(-hw, -hh, w, h, 14);
      this.boardGfx.lineStyle(2.5, 13142613, 0.9);
      this.boardGfx.strokeRoundedRect(-hw, -hh, w, h, 14);
      const rivets = [
        [-hw + 10, -hh + 10],
        [hw - 10, -hh + 10],
        [-hw + 10, hh - 10],
        [hw - 10, hh - 10]
      ];
      this.boardGfx.fillStyle(14261094, 0.8);
      rivets.forEach(([rx, ry]) => this.boardGfx.fillCircle(rx, ry, 3.5));
      this.boardGfx.lineStyle(2, 3359061, 0.55);
      this.terminals.forEach((t) => {
        const midX = (this.verbJackX + t.jackX) * 0.5;
        this.boardGfx.lineBetween(this.verbJackX, this.verbJackY, midX, this.verbJackY);
        this.boardGfx.lineBetween(midX, this.verbJackY, midX, t.jackY);
        this.boardGfx.lineBetween(midX, t.jackY, t.jackX, t.jackY);
      });
      const vx = this.verbJackX - this.verbBoxW / 2 - 6;
      this.boardGfx.fillStyle(1976635, 1);
      this.boardGfx.fillRoundedRect(vx - this.verbBoxW / 2, -this.verbBoxH / 2, this.verbBoxW, this.verbBoxH, 10);
      this.boardGfx.lineStyle(2.5, 16096779, 0.95);
      this.boardGfx.strokeRoundedRect(vx - this.verbBoxW / 2, -this.verbBoxH / 2, this.verbBoxW, this.verbBoxH, 10);
      this.boardGfx.fillStyle(14251782, 1);
      this.boardGfx.fillCircle(this.verbJackX, this.verbJackY, 11);
      this.boardGfx.fillStyle(988970, 1);
      this.boardGfx.fillCircle(this.verbJackX, this.verbJackY, 6);
      this.boardGfx.lineStyle(2, 16708551, 0.8);
      this.boardGfx.strokeCircle(this.verbJackX, this.verbJackY, 11);
      this.terminals.forEach((t) => {
        let fill = 1976635;
        let stroke = 3718648;
        let ledColor = 4674921;
        if (t.state === "correct") {
          fill = 417606;
          stroke = 3462041;
          ledColor = 3462041;
        } else if (t.state === "wrong") {
          fill = 8138002;
          stroke = 16347926;
          ledColor = 16347926;
        } else if (t.hovered) {
          fill = 1461859;
          stroke = 6809849;
          ledColor = 3718648;
        }
        this.boardGfx.fillStyle(fill, 0.98);
        this.boardGfx.fillRoundedRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, 9);
        this.boardGfx.lineStyle(t.hovered || t.state !== "idle" ? 2.5 : 1.5, stroke, 0.95);
        this.boardGfx.strokeRoundedRect(t.x - t.w / 2, t.y - t.h / 2, t.w, t.h, 9);
        this.boardGfx.fillStyle(13142613, 1);
        this.boardGfx.fillCircle(t.jackX, t.jackY, 9);
        this.boardGfx.fillStyle(988970, 1);
        this.boardGfx.fillCircle(t.jackX, t.jackY, 4.5);
        this.boardGfx.fillStyle(ledColor, 1);
        this.boardGfx.fillCircle(t.x - t.w / 2 + 14, t.y, 4.5);
      });
    }
    tick(dt) {
      this.pulseTime += dt;
      this.wireGfx.clear();
      this.sparkGfx.clear();
      let endX = this.verbJackX + 22;
      let endY = this.verbJackY + 18;
      let wireColor = 3718648;
      let glowColor = 6809849;
      let hasActiveWire = false;
      if (this.isDragging) {
        endX = this.dragX;
        endY = this.dragY;
        wireColor = 3718648;
        glowColor = 12248829;
        hasActiveWire = true;
      } else if (this.connectedTerminal) {
        endX = this.connectedTerminal.jackX;
        endY = this.connectedTerminal.jackY;
        if (this.connectedTerminal.state === "correct") {
          wireColor = 1096065;
          glowColor = 7268279;
        } else {
          wireColor = 16347926;
          glowColor = 16701354;
        }
        hasActiveWire = true;
      }
      if (!hasActiveWire) {
        const r = 12 + Math.sin(this.pulseTime * 5) * 3;
        this.sparkGfx.lineStyle(2, 16498468, 0.55 + Math.sin(this.pulseTime * 5) * 0.35);
        this.sparkGfx.strokeCircle(this.verbJackX, this.verbJackY, r);
        return;
      }
      const sag = Math.min(48, Math.abs(endX - this.verbJackX) * 0.22 + 14);
      const ctrlX = (this.verbJackX + endX) * 0.5;
      const ctrlY = (this.verbJackY + endY) * 0.5 + sag;
      const pts = [];
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const omt = 1 - t;
        const px = omt * omt * this.verbJackX + 2 * omt * t * ctrlX + t * t * endX;
        const py = omt * omt * this.verbJackY + 2 * omt * t * ctrlY + t * t * endY;
        pts.push({ x: px, y: py });
      }
      this.wireGfx.lineStyle(10, wireColor, 0.28);
      this.wireGfx.beginPath();
      this.wireGfx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) this.wireGfx.lineTo(pts[i].x, pts[i].y);
      this.wireGfx.strokePath();
      this.wireGfx.lineStyle(4.5, wireColor, 0.98);
      this.wireGfx.beginPath();
      this.wireGfx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) this.wireGfx.lineTo(pts[i].x, pts[i].y);
      this.wireGfx.strokePath();
      const pulsePos = this.pulseTime * 1.9 % 1;
      const idx = Math.min(pts.length - 1, Math.floor(pulsePos * pts.length));
      this.sparkGfx.fillStyle(glowColor, 0.95);
      this.sparkGfx.fillCircle(pts[idx].x, pts[idx].y, 5.5);
      this.sparkGfx.fillStyle(16708551, 1);
      this.sparkGfx.fillCircle(this.verbJackX, this.verbJackY, 5);
      this.sparkGfx.fillStyle(glowColor, 1);
      this.sparkGfx.fillCircle(endX, endY, 6);
      if (this.connectedTerminal && this.connectedTerminal.state === "wrong") {
        for (let i = 0; i < 4; i++) {
          const ang = this.pulseTime * 12 + i * Math.PI / 2;
          const dist = 10 + (this.pulseTime * 40 + i * 7) % 12;
          this.sparkGfx.lineStyle(2, 16707722, 0.9);
          this.sparkGfx.lineBetween(
            endX + Math.cos(ang) * 6,
            endY + Math.sin(ang) * 6,
            endX + Math.cos(ang) * dist,
            endY + Math.sin(ang) * dist
          );
        }
      }
    }
  };

  // src/data/dispatches.ts
  var DISPATCHES = [
    // SHIFT 1: GIVE & PUT core pairs
    {
      id: "give_up",
      shift: 1,
      region: "TOKYO DESK",
      headlineTag: "MARATHON UPDATE",
      baseVerb: "GIVE",
      targetParticle: "UP",
      sentenceBefore: "Even in pouring rain, the runner refused to ",
      sentenceAfter: " before the finish line.",
      briefCue: "INTENDED: Stop trying / quit",
      briefAnim: "refuse_quit",
      briefProp: "mic",
      briefPose: 0,
      successCaption: 'ON AIR! "Give up" = stop trying or quit.',
      meaningTip: "GIVE UP = quit trying",
      options: [
        {
          particle: "UP",
          isCorrect: true,
          mishapAnim: "refuse_quit",
          mishapProp: "mic",
          mishapCaption: "Clear dispatch!",
          explanation: '"Give up" means to stop trying or quit.'
        },
        {
          particle: "AWAY",
          isCorrect: false,
          mishapAnim: "mishap_handout_secrets",
          mishapProp: "folder",
          mishapCaption: "WHOA! Handing out TOP SECRET files for free!",
          explanation: '"Give away" means to hand out for free or reveal a secret \u2014 not quit!'
        },
        {
          particle: "IN",
          isCorrect: false,
          mishapAnim: "mishap_wave_flag",
          mishapProp: "mic",
          mishapCaption: "OOPS! Waving a surrender flag to demands!",
          explanation: '"Give in" means to finally agree after resisting pressure.'
        },
        {
          particle: "OUT",
          isCorrect: false,
          mishapAnim: "mishap_power_out",
          mishapProp: "mic",
          mishapCaption: "ZAP! The studio mic ran out of power!",
          explanation: '"Give out" means to stop working or run out of energy.'
        }
      ]
    },
    {
      id: "give_away",
      shift: 1,
      region: "LONDON DESK",
      headlineTag: "PRESS LEAK",
      baseVerb: "GIVE",
      targetParticle: "AWAY",
      sentenceBefore: "Be careful not to ",
      sentenceAfter: " the surprise ending of the festival!",
      briefCue: "INTENDED: Reveal a secret accidentally",
      briefAnim: "leak_secret",
      briefProp: "folder",
      briefPose: 1,
      successCaption: 'ON AIR! "Give away" = reveal a secret (or donate).',
      meaningTip: "GIVE AWAY = reveal a secret",
      options: [
        {
          particle: "UP",
          isCorrect: false,
          mishapAnim: "mishap_walk_off",
          mishapProp: "mic",
          mishapCaption: "WAIT! The reporter just quit and walked off set!",
          explanation: '"Give up" means to quit trying, not reveal a secret.'
        },
        {
          particle: "AWAY",
          isCorrect: true,
          mishapAnim: "leak_secret",
          mishapProp: "folder",
          mishapCaption: "Clear dispatch!",
          explanation: '"Give away" means to reveal a secret or hand out for free.'
        },
        {
          particle: "IN",
          isCorrect: false,
          mishapAnim: "mishap_wave_flag",
          mishapProp: "folder",
          mishapCaption: "OOPS! Surrendering to the crowd!",
          explanation: '"Give in" means to cave to pressure after arguing.'
        },
        {
          particle: "BACK",
          isCorrect: false,
          mishapAnim: "mishap_return_mic",
          mishapProp: "mic",
          mishapCaption: "HMM! Politely returning a borrowed mic!",
          explanation: '"Give back" means to return something to its owner.'
        }
      ]
    },
    {
      id: "put_off",
      shift: 1,
      region: "PARIS DESK",
      headlineTag: "SUMMIT SCHEDULE",
      baseVerb: "PUT",
      targetParticle: "OFF",
      sentenceBefore: "Due to heavy snow, officials had to ",
      sentenceAfter: " the outdoor summit until Monday.",
      briefCue: "INTENDED: Postpone to a later date",
      briefAnim: "postpone_calendar",
      briefProp: "calendar",
      briefPose: 2,
      successCaption: 'ON AIR! "Put off" = postpone or delay.',
      meaningTip: "PUT OFF = postpone / delay",
      options: [
        {
          particle: "OUT",
          isCorrect: false,
          mishapAnim: "mishap_spray_calendar",
          mishapProp: "extinguisher",
          mishapCaption: "FOOOAM! Spraying the calendar with an extinguisher!",
          explanation: '"Put out" means to extinguish a fire, not delay a date!'
        },
        {
          particle: "ON",
          isCorrect: false,
          mishapAnim: "mishap_wear_calendar",
          mishapProp: "calendar",
          mishapCaption: "HAHA! Wearing the wall calendar like a hat!",
          explanation: '"Put on" means to wear clothes or accessories.'
        },
        {
          particle: "OFF",
          isCorrect: true,
          mishapAnim: "postpone_calendar",
          mishapProp: "calendar",
          mishapCaption: "Clear dispatch!",
          explanation: '"Put off" means to postpone something to a later time.'
        },
        {
          particle: "UP",
          isCorrect: false,
          mishapAnim: "mishap_hang_high",
          mishapProp: "calendar",
          mishapCaption: "WHOA! Nailing the calendar up on the ceiling!",
          explanation: '"Put up" means to hang, raise, or build something.'
        }
      ]
    },
    {
      id: "put_out",
      shift: 1,
      region: "SYDNEY DESK",
      headlineTag: "STUDIO SAFETY",
      baseVerb: "PUT",
      targetParticle: "OUT",
      sentenceBefore: "Quick firefighters arrived to ",
      sentenceAfter: " the small brush fire near the park.",
      briefCue: "INTENDED: Extinguish a fire",
      briefAnim: "extinguish_fire",
      briefProp: "extinguisher",
      briefPose: 0,
      successCaption: 'ON AIR! "Put out" = extinguish flames.',
      meaningTip: "PUT OUT = extinguish a fire",
      options: [
        {
          particle: "OFF",
          isCorrect: false,
          mishapAnim: "mishap_delay_fire",
          mishapProp: "calendar",
          mishapCaption: "OH NO! Scheduling the fire for next Tuesday!",
          explanation: '"Put off" means to postpone \u2014 you cannot reschedule a fire!'
        },
        {
          particle: "OUT",
          isCorrect: true,
          mishapAnim: "extinguish_fire",
          mishapProp: "extinguisher",
          mishapCaption: "Clear dispatch!",
          explanation: '"Put out" means to extinguish a fire or light.'
        },
        {
          particle: "DOWN",
          isCorrect: false,
          mishapAnim: "mishap_set_down",
          mishapProp: "extinguisher",
          mishapCaption: "WAIT! Gently setting the extinguisher on the floor!",
          explanation: '"Put down" means to place something onto a surface.'
        },
        {
          particle: "AWAY",
          isCorrect: false,
          mishapAnim: "mishap_stuff_drawer",
          mishapProp: "extinguisher",
          mishapCaption: "YIKES! Trying to store the fire in a drawer!",
          explanation: '"Put away" means to tidy up or store something in its place.'
        }
      ]
    },
    // SHIFT 2: LOOK & CARRY pairs
    {
      id: "look_into",
      shift: 2,
      region: "NAIROBI DESK",
      headlineTag: "SCIENCE MYSTERY",
      baseVerb: "LOOK",
      targetParticle: "INTO",
      sentenceBefore: "Marine biologists will ",
      sentenceAfter: " why the coral reef started glowing.",
      briefCue: "INTENDED: Investigate carefully",
      briefAnim: "inspect_clue",
      briefProp: "magnifier",
      briefPose: 2,
      successCaption: 'ON AIR! "Look into" = investigate or examine.',
      meaningTip: "LOOK INTO = investigate",
      options: [
        {
          particle: "UP",
          isCorrect: false,
          mishapAnim: "mishap_stare_ceiling",
          mishapProp: "magnifier",
          mishapCaption: "BONK! Staring at the ceiling and tripping over the clue!",
          explanation: '"Look up" means to gaze upward or search a reference book.'
        },
        {
          particle: "INTO",
          isCorrect: true,
          mishapAnim: "inspect_clue",
          mishapProp: "magnifier",
          mishapCaption: "Clear dispatch!",
          explanation: '"Look into" means to investigate a mystery or problem.'
        },
        {
          particle: "OUT",
          isCorrect: false,
          mishapAnim: "mishap_duck_danger",
          mishapProp: "magnifier",
          mishapCaption: 'DUCK! Yelling "WATCH OUT!" and diving under the desk!',
          explanation: '"Look out" is a warning for sudden danger.'
        },
        {
          particle: "AFTER",
          isCorrect: false,
          mishapAnim: "mishap_tuck_baby",
          mishapProp: "magnifier",
          mishapCaption: "AWW! Tucking the clue in for a cozy nap!",
          explanation: '"Look after" means to take care of someone or something.'
        }
      ]
    },
    {
      id: "look_up",
      shift: 2,
      region: "CAIRO DESK",
      headlineTag: "FACT CHECK",
      baseVerb: "LOOK",
      targetParticle: "UP",
      sentenceBefore: "Before going live, the editor stopped to ",
      sentenceAfter: " the exact spelling in the atlas.",
      briefCue: "INTENDED: Search for a fact in a book",
      briefAnim: "lookup_book",
      briefProp: "rulebook",
      briefPose: 2,
      successCaption: 'ON AIR! "Look up" = search for info in a reference.',
      meaningTip: "LOOK UP = search a reference",
      options: [
        {
          particle: "INTO",
          isCorrect: false,
          mishapAnim: "mishap_head_inside",
          mishapProp: "magnifier",
          mishapCaption: "WHOA! Investigating the inside of the desk!",
          explanation: '"Look into" means to investigate an event or problem.'
        },
        {
          particle: "OVER",
          isCorrect: false,
          mishapAnim: "mishap_glance_over",
          mishapProp: "rulebook",
          mishapCaption: "ZOOM! Skimming right past the word!",
          explanation: '"Look over" means to quickly inspect or glance across.'
        },
        {
          particle: "UP",
          isCorrect: true,
          mishapAnim: "lookup_book",
          mishapProp: "rulebook",
          mishapCaption: "Clear dispatch!",
          explanation: '"Look up" means to find a specific fact in a book or database.'
        },
        {
          particle: "DOWN",
          isCorrect: false,
          mishapAnim: "mishap_stare_shoes",
          mishapProp: "rulebook",
          mishapCaption: "HMM! Staring glumly at their own shoes!",
          explanation: '"Look down" means to gaze downward toward the floor.'
        }
      ]
    },
    {
      id: "carry_out",
      shift: 2,
      region: "LIMA DESK",
      headlineTag: "WEATHER LAUNCH",
      baseVerb: "CARRY",
      targetParticle: "OUT",
      sentenceBefore: "The engineering crew will ",
      sentenceAfter: " the solar-balloon test at dawn.",
      briefCue: "INTENDED: Perform / complete a plan",
      briefAnim: "execute_plan",
      briefProp: "rulebook",
      briefPose: 0,
      successCaption: 'ON AIR! "Carry out" = execute a plan or experiment.',
      meaningTip: "CARRY OUT = perform a plan",
      options: [
        {
          particle: "OUT",
          isCorrect: true,
          mishapAnim: "execute_plan",
          mishapProp: "rulebook",
          mishapCaption: "Clear dispatch!",
          explanation: '"Carry out" means to perform or complete a task or plan.'
        },
        {
          particle: "ON",
          isCorrect: false,
          mishapAnim: "mishap_talk_dark",
          mishapProp: "mic",
          mishapCaption: "BLAH BLAH! Still talking after the lights turn off!",
          explanation: '"Carry on" means to keep continuing an activity.'
        },
        {
          particle: "OFF",
          isCorrect: false,
          mishapAnim: "mishap_lift_desk",
          mishapProp: "folder",
          mishapCaption: "HEAVE! Lifting the whole news desk away!",
          explanation: '"Carry off" means to lift something away or pull off a bold feat.'
        },
        {
          particle: "OVER",
          isCorrect: false,
          mishapAnim: "mishap_stack_boxes",
          mishapProp: "folder",
          mishapCaption: "TOWER! Stacking yesterday's boxes onto today!",
          explanation: '"Carry over" means to transfer something to a later period.'
        }
      ]
    },
    {
      id: "carry_on",
      shift: 2,
      region: "TORONTO DESK",
      headlineTag: "LIVE BROADCAST",
      baseVerb: "CARRY",
      targetParticle: "ON",
      sentenceBefore: "Even when a phone rang backstage, the host decided to ",
      sentenceAfter: " calmly with the interview.",
      briefCue: "INTENDED: Continue without stopping",
      briefAnim: "keep_broadcasting",
      briefProp: "mic",
      briefPose: 0,
      successCaption: 'ON AIR! "Carry on" = keep going steadily.',
      meaningTip: "CARRY ON = continue",
      options: [
        {
          particle: "OUT",
          isCorrect: false,
          mishapAnim: "mishap_carry_mic_out",
          mishapProp: "mic",
          mishapCaption: "WAIT! Boxing up the mic and hauling it outside!",
          explanation: '"Carry out" means to execute a plan or literally carry outside.'
        },
        {
          particle: "AWAY",
          isCorrect: false,
          mishapAnim: "mishap_party_wild",
          mishapProp: "megaphone",
          mishapCaption: "WOOHOO! Getting wildly carried away dancing!",
          explanation: '"Get carried away" means to lose self-control from excitement.'
        },
        {
          particle: "ON",
          isCorrect: true,
          mishapAnim: "keep_broadcasting",
          mishapProp: "mic",
          mishapCaption: "Clear dispatch!",
          explanation: '"Carry on" means to continue doing something.'
        },
        {
          particle: "THROUGH",
          isCorrect: false,
          mishapAnim: "mishap_squeeze_door",
          mishapProp: "folder",
          mishapCaption: "SQUEEZE! Wedging giant props through the door!",
          explanation: '"Carry through" means to finish a tough promise to the end.'
        }
      ]
    },
    // SHIFT 3: Idiomatic prepositions & high-value G5–G8 verbs
    {
      id: "comply_with",
      shift: 3,
      region: "SEOUL DESK",
      headlineTag: "AVIATION RULES",
      baseVerb: "COMPLY",
      targetParticle: "WITH",
      sentenceBefore: "All drone pilots must ",
      sentenceAfter: " the new airport safety rules.",
      briefCue: "INTENDED: Obey / follow regulations",
      briefAnim: "follow_rules",
      briefProp: "rulebook",
      briefPose: 3,
      successCaption: 'ON AIR! "Comply with" = obey rules or standards.',
      meaningTip: "COMPLY WITH = obey rules",
      options: [
        {
          particle: "TO",
          isCorrect: false,
          mishapAnim: "mishap_glue_wall",
          mishapProp: "rulebook",
          mishapCaption: "SPLAT! Gluing the rulebook onto the studio wall!",
          explanation: 'In English, "comply" always takes the preposition "with", never "to"!'
        },
        {
          particle: "WITH",
          isCorrect: true,
          mishapAnim: "follow_rules",
          mishapProp: "rulebook",
          mishapCaption: "Clear dispatch!",
          explanation: '"Comply with" is the exact idiomatic pair meaning to obey rules.'
        },
        {
          particle: "FOR",
          isCorrect: false,
          mishapAnim: "mishap_bow_book",
          mishapProp: "rulebook",
          mishapCaption: "TA-DA! Bowing dramatically to the rulebook!",
          explanation: 'We "comply with" regulations \u2014 "for" does not pair with comply.'
        },
        {
          particle: "ON",
          isCorrect: false,
          mishapAnim: "mishap_stand_book",
          mishapProp: "rulebook",
          mishapCaption: "WOBBLE! Balancing on top of the rulebook!",
          explanation: '"Comply with" means to follow rules, not stand on them!'
        }
      ]
    },
    {
      id: "give_in",
      shift: 3,
      region: "MADRID DESK",
      headlineTag: "CITY COUNCIL",
      baseVerb: "GIVE",
      targetParticle: "IN",
      sentenceBefore: "After hours of debate, the committee finally had to ",
      sentenceAfter: " to the students' bike-lane request.",
      briefCue: "INTENDED: Agree after resisting pressure",
      briefAnim: "surrender_stamp",
      briefProp: "folder",
      briefPose: 2,
      successCaption: 'ON AIR! "Give in" = finally yield after resisting.',
      meaningTip: "GIVE IN = yield to pressure",
      options: [
        {
          particle: "IN",
          isCorrect: true,
          mishapAnim: "surrender_stamp",
          mishapProp: "folder",
          mishapCaption: "Clear dispatch!",
          explanation: '"Give in" means to stop resisting and agree.'
        },
        {
          particle: "AWAY",
          isCorrect: false,
          mishapAnim: "mishap_handout_secrets",
          mishapProp: "folder",
          mishapCaption: "FREEBIES! Tossing city blueprints into the street!",
          explanation: '"Give away" means to donate for free or reveal a secret.'
        },
        {
          particle: "OFF",
          isCorrect: false,
          mishapAnim: "mishap_stink_mug",
          mishapProp: "mic",
          mishapCaption: "PHEW! Sending out giant clouds of mystery steam!",
          explanation: '"Give off" means to emit a smell, heat, or light.'
        },
        {
          particle: "UP",
          isCorrect: false,
          mishapAnim: "mishap_walk_off",
          mishapProp: "mic",
          mishapCaption: "BYE! Quitting the whole meeting and leaving!",
          explanation: '"Give up" means to quit a task, not yield to a request.'
        }
      ]
    },
    {
      id: "call_off",
      shift: 3,
      region: "MUMBAI DESK",
      headlineTag: "STADIUM ALERT",
      baseVerb: "CALL",
      targetParticle: "OFF",
      sentenceBefore: "Because of the lightning storm, referees decided to ",
      sentenceAfter: " tonight's cricket match.",
      briefCue: "INTENDED: Cancel a planned event",
      briefAnim: "cancel_event",
      briefProp: "phone",
      briefPose: 0,
      successCaption: 'ON AIR! "Call off" = cancel a planned event.',
      meaningTip: "CALL OFF = cancel an event",
      options: [
        {
          particle: "OUT",
          isCorrect: false,
          mishapAnim: "mishap_shout_megaphone",
          mishapProp: "megaphone",
          mishapCaption: "HEY YOU! Shouting random names with a bullhorn!",
          explanation: '"Call out" means to shout loudly or challenge someone.'
        },
        {
          particle: "IN",
          isCorrect: false,
          mishapAnim: "mishap_call_sick",
          mishapProp: "phone",
          mishapCaption: "ACHOO! Phoning the office to call in sick!",
          explanation: '"Call in" means to phone work or summon an expert.'
        },
        {
          particle: "OFF",
          isCorrect: true,
          mishapAnim: "cancel_event",
          mishapProp: "phone",
          mishapCaption: "Clear dispatch!",
          explanation: '"Call off" means to cancel a scheduled event.'
        },
        {
          particle: "UP",
          isCorrect: false,
          mishapAnim: "mishap_chat_lunch",
          mishapProp: "phone",
          mishapCaption: "HI MOM! Chatting casually on the studio hotline!",
          explanation: '"Call up" means to telephone someone for a conversation.'
        }
      ]
    },
    {
      id: "turn_down",
      shift: 3,
      region: "REYKJAVIK DESK",
      headlineTag: "FINAL SCOOP",
      baseVerb: "TURN",
      targetParticle: "DOWN",
      sentenceBefore: "The honest mayor chose to ",
      sentenceAfter: " the shady sponsor's offer right away.",
      briefCue: "INTENDED: Politely reject an offer",
      briefAnim: "reject_offer",
      briefProp: "folder",
      briefPose: 0,
      successCaption: 'ON AIR! "Turn down" = refuse or reject an offer.',
      meaningTip: "TURN DOWN = reject an offer",
      options: [
        {
          particle: "UP",
          isCorrect: false,
          mishapAnim: "mishap_blast_speaker",
          mishapProp: "megaphone",
          mishapCaption: "BOOM! Blasting the studio volume to maximum!",
          explanation: '"Turn up" means to raise volume or arrive unexpectedly.'
        },
        {
          particle: "IN",
          isCorrect: false,
          mishapAnim: "mishap_nap_desk",
          mishapProp: "folder",
          mishapCaption: "ZZZ! Putting on a nightcap to go to sleep!",
          explanation: '"Turn in" means to go to bed or hand in an assignment.'
        },
        {
          particle: "OUT",
          isCorrect: false,
          mishapAnim: "mishap_empty_pockets",
          mishapProp: "folder",
          mishapCaption: "HUH? Flipping pockets inside out in confusion!",
          explanation: '"Turn out" means to end up a certain way or attend.'
        },
        {
          particle: "DOWN",
          isCorrect: true,
          mishapAnim: "reject_offer",
          mishapProp: "folder",
          mishapCaption: "Clear dispatch!",
          explanation: '"Turn down" means to refuse or reject an offer.'
        }
      ]
    }
  ];
  var ANCHOR_TIPS = [
    {
      title: "CALM ANCHOR PAUSE \u2014 SHIFT 1 CLEAR!",
      subtitle: "Take a deep breath. The broadcast clock is paused.",
      tip: "Notice how one tiny particle flips a verb's entire meaning: GIVE UP (quit) vs. GIVE AWAY (reveal a secret), and PUT OFF (postpone) vs. PUT OUT (extinguish).",
      example: "Coach Tip: Picture the action in the studio monitor before plugging the wire!"
    },
    {
      title: "CALM ANCHOR PAUSE \u2014 SHIFT 2 CLEAR!",
      subtitle: "Great wiring! Catch your breath before the final headline rush.",
      tip: "LOOK INTO means investigate deeply, while LOOK UP means search a reference. CARRY OUT executes a plan, while CARRY ON keeps going!",
      example: 'Up Next: Final Shift \u2014 Watch out for "COMPLY WITH", "CALL OFF", and "TURN DOWN"!'
    }
  ];

  // src/scenes/NewsroomScene.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestScore: 0,
    bestAccuracy: 0,
    broadcastsCompleted: 0
  };
  var SHIFT_DURATION_SEC = 48;
  var OVERTIME_DURATION_SEC = 28;
  var LOW_TIME_THRESHOLD = 10;
  var NewsroomScene = class extends import_phaser3.default.Scene {
    audio;
    saveData = { ...DEFAULT_SAVE };
    // Core game state
    screenMode = "title";
    score = 0;
    lives = 3;
    streak = 0;
    bestStreak = 0;
    dispatchIndex = 0;
    correctCount = 0;
    attemptsCount = 0;
    timeRemaining = SHIFT_DURATION_SEC;
    maxTime = SHIFT_DURATION_SEC;
    alarmAccum = 0;
    successAdvanceTimer = 0;
    inMishap = false;
    lastWiredParticle = null;
    currentCalmTipIdx = 0;
    globalTime = 0;
    paused = false;
    // Background & ambient
    bgImage;
    bgDimmer;
    alarmBorderGfx;
    // Gameplay HUD & workspace
    playLayer;
    hudBarGfx;
    onAirDot;
    onAirLabel;
    progressText;
    clockBg;
    clockText;
    livesText;
    scoreText;
    streakText;
    muteBtnBg;
    muteBtnText;
    muteHitZone;
    sentenceCardGfx;
    sentenceText;
    feedbackBannerGfx;
    feedbackText;
    studioMonitor;
    switchboard;
    // Title overlay
    titleLayer;
    titleCardGfx;
    titleAnchor;
    titleHeading;
    titleBadge;
    titleSub;
    titleBestText;
    startBtnGfx;
    startBtnText;
    startBtnZone;
    // Calm Anchor Pause overlay
    calmLayer;
    calmCardGfx;
    calmAnchor;
    calmSteamGfx;
    calmHeading;
    calmSub;
    calmTipText;
    calmExampleText;
    calmStatsText;
    nextBtnGfx;
    nextBtnText;
    nextBtnZone;
    // Game Over / Summary overlay
    overLayer;
    overCardGfx;
    overHeading;
    overGradeText;
    overStatsText;
    overBestText;
    replayBtnGfx;
    replayBtnText;
    replayBtnZone;
    resizeHandler;
    keyHandler;
    constructor() {
      super("NewsroomScene");
    }
    init() {
      this.screenMode = "title";
      this.score = 0;
      this.lives = 3;
      this.streak = 0;
      this.bestStreak = 0;
      this.dispatchIndex = 0;
      this.correctCount = 0;
      this.attemptsCount = 0;
      this.timeRemaining = SHIFT_DURATION_SEC;
      this.maxTime = SHIFT_DURATION_SEC;
      this.alarmAccum = 0;
      this.successAdvanceTimer = 0;
      this.inMishap = false;
      this.lastWiredParticle = null;
      this.currentCalmTipIdx = 0;
      this.globalTime = 0;
      this.paused = false;
    }
    preload() {
      this.load.image("newsroom_desk", "assets/backgrounds/newsroom_desk.png");
      this.load.image("anchor_calm", "assets/sprites/anchor_calm.png");
      this.load.spritesheet("reporter", "assets/sprites/reporter_sheet_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.spritesheet("props_a", "assets/sprites/props_a_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.spritesheet("props_b", "assets/sprites/props_b_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      this.audio = new NewsroomAudio();
      this.audio.preload();
      loadState("nvs_progress_v1", DEFAULT_SAVE).then((loaded) => {
        if (loaded && typeof loaded === "object") {
          this.saveData = {
            ...DEFAULT_SAVE,
            ...loaded,
            bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
            bestAccuracy: Number.isFinite(loaded.bestAccuracy) ? loaded.bestAccuracy : 0,
            broadcastsCompleted: Number.isFinite(loaded.broadcastsCompleted) ? loaded.broadcastsCompleted : 0
          };
          this.updateBestScoreLabels();
        }
      });
      this.bgImage = this.add.image(0, 0, "newsroom_desk").setOrigin(0.5);
      this.bgDimmer = this.add.rectangle(0, 0, 1280, 720, 593688, 0.32).setOrigin(0.5);
      this.alarmBorderGfx = this.add.graphics().setDepth(90);
      this.buildPlayLayer();
      this.buildTitleLayer();
      this.buildCalmLayer();
      this.buildOverLayer();
      this.setScreenMode("title");
      this.layout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.keyHandler = (event) => {
        if (event.repeat) return;
        const key = event.key;
        if (key === "m" || key === "M") {
          this.handleToggleMute();
          return;
        }
        if (this.screenMode === "title" && (key === "Enter" || key === " ")) {
          this.startBroadcast();
        } else if (this.screenMode === "calm" && (key === "Enter" || key === " ")) {
          this.nextFromCalm();
        } else if (this.screenMode === "gameover" && (key === "Enter" || key === " ")) {
          this.startBroadcast();
        } else if (this.screenMode === "playing") {
          if (key >= "1" && key <= "4") {
            this.switchboard.triggerByIndex(Number(key) - 1);
          }
        }
      };
      this.input.keyboard?.on("keydown", this.keyHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) this.scale.off("resize", this.resizeHandler);
        if (this.keyHandler) this.input.keyboard?.off("keydown", this.keyHandler);
        this.audio?.dispose();
      });
    }
    buildPlayLayer() {
      this.playLayer = this.add.container(0, 0).setDepth(10);
      this.hudBarGfx = this.add.graphics();
      this.onAirDot = this.add.circle(0, 0, 6, 15680580);
      this.onAirLabel = this.add.text(0, 0, "ON AIR", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#fecaca"
      }).setOrigin(0, 0.5);
      this.progressText = this.add.text(0, 0, "DISPATCH 1/12", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#e2e8f0"
      }).setOrigin(0, 0.5);
      this.clockBg = this.add.graphics();
      this.clockText = this.add.text(0, 0, "00:48", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "20px",
        color: "#38bdf8"
      }).setOrigin(0.5);
      this.livesText = this.add.text(0, 0, "SIGNAL \u25CF\u25CF\u25CF", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#34d399"
      }).setOrigin(0.5);
      this.scoreText = this.add.text(0, 0, "SCORE 0", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        color: "#fde68a"
      }).setOrigin(1, 0.5);
      this.streakText = this.add.text(0, 0, "STREAK 0", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#7dd3fc"
      }).setOrigin(1, 0.5);
      this.muteBtnBg = this.add.graphics();
      this.muteBtnText = this.add.text(0, 0, "SFX ON", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        color: "#e2e8f0"
      }).setOrigin(0.5);
      this.muteHitZone = this.add.zone(0, 0, 72, 44).setInteractive({ useHandCursor: true });
      this.muteHitZone.on("pointerdown", () => this.handleToggleMute());
      this.sentenceCardGfx = this.add.graphics();
      this.sentenceText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "20px",
        color: "#f8fafc",
        align: "center"
      }).setOrigin(0.5);
      this.feedbackBannerGfx = this.add.graphics();
      this.feedbackText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        color: "#fef3c7",
        align: "center"
      }).setOrigin(0.5);
      this.studioMonitor = new StudioMonitor(this, 0, 0);
      this.switchboard = new SwitchboardPanel(this, 0, 0, {
        onCablePickup: () => {
          this.audio.unlockAndStartBgm();
          this.audio.playSelect();
        },
        onWireSelect: (option) => this.handleWireSelection(option)
      });
      this.playLayer.add([
        this.hudBarGfx,
        this.onAirDot,
        this.onAirLabel,
        this.progressText,
        this.clockBg,
        this.clockText,
        this.livesText,
        this.scoreText,
        this.streakText,
        this.muteBtnBg,
        this.muteBtnText,
        this.muteHitZone,
        this.sentenceCardGfx,
        this.sentenceText,
        this.studioMonitor,
        this.switchboard,
        this.feedbackBannerGfx,
        this.feedbackText
      ]);
    }
    buildTitleLayer() {
      this.titleLayer = this.add.container(0, 0).setDepth(40);
      this.titleCardGfx = this.add.graphics();
      this.titleAnchor = this.add.image(0, 0, "anchor_calm").setOrigin(0.5);
      this.titleBadge = this.add.text(0, 0, "\u25CF INTERNATIONAL DESK \u2014 GRADES 5\u20138 ENGLISH LAB", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#38bdf8"
      }).setOrigin(0.5);
      this.titleHeading = this.add.text(0, 0, "NEWSROOM VERB SWITCHBOARD", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "40px",
        color: "#fef3c7",
        align: "center"
      }).setOrigin(0.5).setShadow(0, 3, "#000000", 6);
      this.titleSub = this.add.text(
        0,
        0,
        "Wire the exact particle onto each base verb so live dispatches say what reporters mean \u2014 wrong wires spark hilarious studio mishaps!",
        {
          fontFamily: "VarelaRound, sans-serif",
          fontSize: "17px",
          color: "#e2e8f0",
          align: "center"
        }
      ).setOrigin(0.5);
      this.titleBestText = this.add.text(0, 0, "BEST BROADCAST SCORE: 0", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#fbbf24"
      }).setOrigin(0.5);
      this.startBtnGfx = this.add.graphics();
      this.startBtnText = this.add.text(0, 0, "START BROADCAST", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "22px",
        color: "#0f172a"
      }).setOrigin(0.5);
      this.startBtnZone = this.add.zone(0, 0, 260, 56).setInteractive({ useHandCursor: true });
      this.startBtnZone.on("pointerdown", () => this.startBroadcast());
      this.titleLayer.add([
        this.titleCardGfx,
        this.titleAnchor,
        this.titleBadge,
        this.titleHeading,
        this.titleSub,
        this.titleBestText,
        this.startBtnGfx,
        this.startBtnText,
        this.startBtnZone
      ]);
    }
    buildCalmLayer() {
      this.calmLayer = this.add.container(0, 0).setDepth(50);
      this.calmCardGfx = this.add.graphics();
      this.calmAnchor = this.add.image(0, 0, "anchor_calm").setOrigin(0.5);
      this.calmSteamGfx = this.add.graphics();
      this.calmHeading = this.add.text(0, 0, "CALM ANCHOR PAUSE", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "28px",
        color: "#fde68a",
        align: "center"
      }).setOrigin(0.5);
      this.calmSub = this.add.text(0, 0, "Take a breath. Broadcast clock paused.", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        color: "#93c5fd",
        align: "center"
      }).setOrigin(0.5);
      this.calmTipText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "16px",
        color: "#f8fafc",
        align: "center"
      }).setOrigin(0.5);
      this.calmExampleText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#34d399",
        align: "center"
      }).setOrigin(0.5);
      this.calmStatsText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#fbbf24",
        align: "center"
      }).setOrigin(0.5);
      this.nextBtnGfx = this.add.graphics();
      this.nextBtnText = this.add.text(0, 0, "NEXT DISPATCH", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "20px",
        color: "#0f172a"
      }).setOrigin(0.5);
      this.nextBtnZone = this.add.zone(0, 0, 240, 52).setInteractive({ useHandCursor: true });
      this.nextBtnZone.on("pointerdown", () => this.nextFromCalm());
      this.calmLayer.add([
        this.calmCardGfx,
        this.calmAnchor,
        this.calmSteamGfx,
        this.calmHeading,
        this.calmSub,
        this.calmTipText,
        this.calmExampleText,
        this.calmStatsText,
        this.nextBtnGfx,
        this.nextBtnText,
        this.nextBtnZone
      ]);
    }
    buildOverLayer() {
      this.overLayer = this.add.container(0, 0).setDepth(60);
      this.overCardGfx = this.add.graphics();
      this.overHeading = this.add.text(0, 0, "BROADCAST COMPLETE!", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "34px",
        color: "#fde68a",
        align: "center"
      }).setOrigin(0.5);
      this.overGradeText = this.add.text(0, 0, "COACH GRADE: A", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "24px",
        color: "#34d399",
        align: "center"
      }).setOrigin(0.5);
      this.overStatsText = this.add.text(0, 0, "", {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "18px",
        color: "#f8fafc",
        align: "center",
        lineSpacing: 8
      }).setOrigin(0.5);
      this.overBestText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#38bdf8",
        align: "center"
      }).setOrigin(0.5);
      this.replayBtnGfx = this.add.graphics();
      this.replayBtnText = this.add.text(0, 0, "NEW BROADCAST", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "21px",
        color: "#0f172a"
      }).setOrigin(0.5);
      this.replayBtnZone = this.add.zone(0, 0, 248, 54).setInteractive({ useHandCursor: true });
      this.replayBtnZone.on("pointerdown", () => this.startBroadcast());
      this.overLayer.add([
        this.overCardGfx,
        this.overHeading,
        this.overGradeText,
        this.overStatsText,
        this.overBestText,
        this.replayBtnGfx,
        this.replayBtnText,
        this.replayBtnZone
      ]);
    }
    setScreenMode(mode) {
      this.screenMode = mode;
      this.titleLayer.setVisible(mode === "title");
      this.playLayer.setVisible(mode === "playing");
      this.calmLayer.setVisible(mode === "calm");
      this.overLayer.setVisible(mode === "gameover");
      this.audio?.setCalmDuck(mode === "calm" || mode === "title");
      if (mode !== "playing") {
        this.alarmBorderGfx.clear();
      }
    }
    startBroadcast() {
      this.audio.unlockAndStartBgm();
      this.audio.playPlug();
      this.score = 0;
      this.lives = 3;
      this.streak = 0;
      this.bestStreak = 0;
      this.dispatchIndex = 0;
      this.correctCount = 0;
      this.attemptsCount = 0;
      this.timeRemaining = SHIFT_DURATION_SEC;
      this.maxTime = SHIFT_DURATION_SEC;
      this.alarmAccum = 0;
      this.successAdvanceTimer = 0;
      this.inMishap = false;
      this.lastWiredParticle = null;
      this.setScreenMode("playing");
      this.loadCurrentDispatch();
      this.layout(this.scale.width, this.scale.height);
    }
    getCurrentDispatch() {
      return DISPATCHES[this.dispatchIndex] ?? null;
    }
    loadCurrentDispatch() {
      const d = this.getCurrentDispatch();
      if (!d) {
        this.finishBroadcast(true);
        return;
      }
      this.inMishap = false;
      this.lastWiredParticle = null;
      this.successAdvanceTimer = 0;
      this.studioMonitor.showBrief(d.region, d.briefCue, d.briefAnim, d.briefProp, d.briefPose);
      this.switchboard.loadDispatch(d.baseVerb, d.options);
      this.updateSentenceDisplay(d, null, "idle");
      this.setFeedbackBanner(
        `${d.headlineTag}: Patch ${d.baseVerb} to the particle that matches the monitor!`,
        "neutral"
      );
      this.updateHudTexts();
    }
    updateSentenceDisplay(d, particle, status) {
      const slot = particle ? `[ ${d.baseVerb} ${particle} ]` : `[ ${d.baseVerb} _____ ]`;
      this.sentenceText.setText(`${d.sentenceBefore}${slot}${d.sentenceAfter}`);
      if (status === "correct") {
        this.sentenceText.setColor("#6ee7b7");
      } else if (status === "wrong") {
        this.sentenceText.setColor("#fdba74");
      } else {
        this.sentenceText.setColor("#f8fafc");
      }
    }
    setFeedbackBanner(msg, tone) {
      this.feedbackText.setText(msg);
      if (tone === "correct") {
        this.feedbackText.setColor("#a7f3d0");
      } else if (tone === "mishap") {
        this.feedbackText.setColor("#fed7aa");
      } else {
        this.feedbackText.setColor("#cbd5e1");
      }
      this.redrawFeedbackBanner(tone);
    }
    feedbackTone = "neutral";
    feedbackRect = { x: 0, y: 0, w: 600, h: 46 };
    redrawFeedbackBanner(tone) {
      this.feedbackTone = tone;
      const { x, y, w, h } = this.feedbackRect;
      this.feedbackBannerGfx.clear();
      const fill = tone === "mishap" ? 8138002 : tone === "correct" ? 413243 : 988970;
      const stroke = tone === "mishap" ? 16347926 : tone === "correct" ? 3462041 : 4674921;
      this.feedbackBannerGfx.fillStyle(fill, 0.94);
      this.feedbackBannerGfx.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
      this.feedbackBannerGfx.lineStyle(2, stroke, 0.9);
      this.feedbackBannerGfx.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    }
    wireParticleByName(particle) {
      if (this.screenMode !== "playing" || this.successAdvanceTimer > 0) return;
      this.switchboard.triggerByParticle(particle);
    }
    handleWireSelection(option) {
      const d = this.getCurrentDispatch();
      if (!d || this.screenMode !== "playing" || this.successAdvanceTimer > 0) return;
      this.audio.unlockAndStartBgm();
      this.audio.playPlug();
      this.attemptsCount += 1;
      this.lastWiredParticle = option.particle;
      if (option.isCorrect) {
        this.inMishap = false;
        this.correctCount += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const timeBonus = Math.round(this.timeRemaining * 4);
        const streakBonus = this.streak * 25;
        this.score += 100 + timeBonus + streakBonus;
        this.switchboard.setLocked(true);
        this.audio.playCorrect();
        this.studioMonitor.showSuccess(d.successCaption, `${d.baseVerb} ${option.particle}`, d.briefProp);
        this.updateSentenceDisplay(d, option.particle, "correct");
        this.setFeedbackBanner(
          `\u2713 ${d.baseVerb} ${option.particle}: ${option.explanation} (+${100 + timeBonus + streakBonus} pts)`,
          "correct"
        );
        this.updateHudTexts();
        this.successAdvanceTimer = 1.55;
        if (typeof navigator !== "undefined") navigator.vibrate?.(18);
      } else {
        this.inMishap = true;
        this.streak = 0;
        this.audio.playMishap();
        this.studioMonitor.showMishap(
          option.mishapAnim,
          option.mishapProp,
          option.mishapCaption,
          `${d.baseVerb} ${option.particle}?!`
        );
        this.updateSentenceDisplay(d, option.particle, "wrong");
        this.setFeedbackBanner(`MISHAP! ${option.explanation} Try another wire!`, "mishap");
        this.updateHudTexts();
        this.cameras.main.shake(150, 4e-3);
        if (typeof navigator !== "undefined") navigator.vibrate?.([20, 30, 20]);
      }
    }
    advanceAfterSuccess() {
      this.dispatchIndex += 1;
      if (this.dispatchIndex >= DISPATCHES.length) {
        this.finishBroadcast(true);
        return;
      }
      if (this.dispatchIndex === 4 || this.dispatchIndex === 8) {
        this.currentCalmTipIdx = this.dispatchIndex === 4 ? 0 : 1;
        this.enterCalmPause();
        return;
      }
      this.loadCurrentDispatch();
    }
    enterCalmPause() {
      this.audio.playCalm();
      this.lives = Math.min(3, this.lives + 1);
      const tip = ANCHOR_TIPS[this.currentCalmTipIdx] ?? ANCHOR_TIPS[0];
      this.calmHeading.setText(tip.title);
      this.calmSub.setText(tip.subtitle);
      this.calmTipText.setText(tip.tip);
      this.calmExampleText.setText(tip.example);
      const acc = this.attemptsCount > 0 ? Math.round(this.correctCount / this.attemptsCount * 100) : 100;
      this.calmStatsText.setText(`SCORE: ${this.score}   |   ACCURACY: ${acc}%   |   STREAK: ${this.streak}`);
      this.setScreenMode("calm");
      this.layout(this.scale.width, this.scale.height);
    }
    nextFromCalm() {
      if (this.screenMode !== "calm") return;
      this.audio.playSelect();
      this.timeRemaining = SHIFT_DURATION_SEC;
      this.maxTime = SHIFT_DURATION_SEC;
      this.alarmAccum = 0;
      this.setScreenMode("playing");
      this.loadCurrentDispatch();
      this.layout(this.scale.width, this.scale.height);
    }
    finishBroadcast(completedAll) {
      this.audio.playFanfare();
      const acc = this.attemptsCount > 0 ? Math.round(this.correctCount / this.attemptsCount * 100) : 0;
      const grade = completedAll && acc >= 90 ? "S \u2014 CHIEF LANGUAGE COACH" : completedAll && acc >= 75 ? "A \u2014 SENIOR DESK EDITOR" : completedAll && acc >= 60 ? "B \u2014 LIVE PRODUCER" : "C \u2014 JUNIOR DISPATCHER";
      this.overHeading.setText(completedAll ? "BROADCAST COMPLETE!" : "SIGNAL LOST \u2014 SIGN OFF");
      this.overGradeText.setText(`COACH GRADE: ${grade}`);
      this.overStatsText.setText(
        `Dispatches Aired: ${this.correctCount} / ${DISPATCHES.length}
Final Score: ${this.score}   \u2022   Accuracy: ${acc}%
Best Streak: ${this.bestStreak}`
      );
      if (this.score > this.saveData.bestScore) {
        this.saveData.bestScore = this.score;
      }
      if (acc > this.saveData.bestAccuracy) {
        this.saveData.bestAccuracy = acc;
      }
      if (completedAll) {
        this.saveData.broadcastsCompleted += 1;
      }
      saveState("nvs_progress_v1", this.saveData);
      this.updateBestScoreLabels();
      this.setScreenMode("gameover");
      this.layout(this.scale.width, this.scale.height);
    }
    updateBestScoreLabels() {
      this.titleBestText.setText(
        `BEST SCORE: ${this.saveData.bestScore}   \u2022   BEST ACCURACY: ${this.saveData.bestAccuracy}%`
      );
      this.overBestText.setText(
        `ALL-TIME BEST SCORE: ${this.saveData.bestScore}   \u2022   BROADCASTS AIRED: ${this.saveData.broadcastsCompleted}`
      );
    }
    handleToggleMute() {
      const muted = this.audio.toggleMute();
      this.muteBtnText.setText(muted ? "SFX OFF" : "SFX ON");
      this.muteBtnText.setColor(muted ? "#f87171" : "#e2e8f0");
    }
    updateHudTexts() {
      const idx = Math.min(this.dispatchIndex + 1, DISPATCHES.length);
      this.progressText.setText(`DISPATCH ${idx}/${DISPATCHES.length}`);
      const secs = Math.max(0, Math.ceil(this.timeRemaining));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      this.clockText.setText(`${mm}:${ss}`);
      const isLow = this.timeRemaining <= LOW_TIME_THRESHOLD;
      this.clockText.setColor(isLow ? "#f87171" : this.timeRemaining <= 20 ? "#fbbf24" : "#38bdf8");
      const dots = "\u25CF".repeat(Math.max(0, this.lives)) + "\u25CB".repeat(Math.max(0, 3 - this.lives));
      this.livesText.setText(`SIGNAL ${dots}`);
      this.livesText.setColor(this.lives <= 1 ? "#f87171" : "#34d399");
      this.scoreText.setText(`SCORE ${this.score}`);
      this.streakText.setText(`STREAK ${this.streak}`);
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.globalTime += dt;
      if (this.screenMode === "playing") {
        this.studioMonitor.tick(dt);
        this.switchboard.tick(dt);
        this.onAirDot.setAlpha(0.55 + Math.sin(this.globalTime * 5.5) * 0.45);
        if (this.successAdvanceTimer > 0) {
          this.successAdvanceTimer -= dt;
          if (this.successAdvanceTimer <= 0) {
            this.advanceAfterSuccess();
          }
        } else {
          this.timeRemaining -= dt;
          if (this.timeRemaining <= LOW_TIME_THRESHOLD && this.timeRemaining > 0) {
            const interval = this.timeRemaining <= 4 ? 0.45 : 0.85;
            this.alarmAccum += dt;
            if (this.alarmAccum >= interval) {
              this.alarmAccum = 0;
              this.audio.playAlarm();
            }
            this.drawLowTimeBorder();
          } else {
            this.alarmBorderGfx.clear();
          }
          if (this.timeRemaining <= 0) {
            this.lives -= 1;
            this.streak = 0;
            this.audio.playMishap();
            this.cameras.main.shake(220, 8e-3);
            if (this.lives <= 0) {
              this.finishBroadcast(false);
              return;
            }
            this.timeRemaining = OVERTIME_DURATION_SEC;
            this.maxTime = OVERTIME_DURATION_SEC;
            this.setFeedbackBanner(
              "DEADLINE BUZZER! -1 Signal Bar \u2014 Overtime clock started (+28s). Wire it fast!",
              "mishap"
            );
          }
          this.updateHudTexts();
        }
      } else if (this.screenMode === "calm") {
        this.calmSteamGfx.clear();
        const ax = this.calmAnchor.x - this.calmAnchor.displayWidth * 0.25;
        const ay = this.calmAnchor.y + this.calmAnchor.displayHeight * 0.02;
        for (let i = 0; i < 3; i++) {
          const p = (this.globalTime * 0.65 + i / 3) % 1;
          this.calmSteamGfx.lineStyle(2.5, 16708551, (1 - p) * 0.65);
          this.calmSteamGfx.strokeCircle(ax + Math.sin(this.globalTime * 3 + i) * 5, ay - p * 26, 3 + p * 5);
        }
      }
    }
    drawLowTimeBorder() {
      const w = this.scale.width;
      const h = this.scale.height;
      const pulse = 0.25 + Math.abs(Math.sin(this.globalTime * 9)) * 0.55;
      this.alarmBorderGfx.clear();
      this.alarmBorderGfx.lineStyle(12, 15680580, pulse);
      this.alarmBorderGfx.strokeRect(6, 6, w - 12, h - 12);
      this.alarmBorderGfx.fillStyle(15680580, pulse);
      this.alarmBorderGfx.fillCircle(20, 20, 7);
      this.alarmBorderGfx.fillCircle(w - 20, 20, 7);
      this.alarmBorderGfx.fillCircle(20, h - 20, 7);
      this.alarmBorderGfx.fillCircle(w - 20, h - 20, 7);
    }
    layout(w, h) {
      const width = Math.max(320, w);
      const height = Math.max(320, h);
      const isPortrait = height > width * 1.05;
      const isCompact = height < 460 || width < 760;
      this.bgImage.setPosition(width / 2, height / 2);
      const bgScale = Math.max(width / this.bgImage.width, height / this.bgImage.height);
      this.bgImage.setScale(bgScale);
      this.bgDimmer.setPosition(width / 2, height / 2).setSize(width, height);
      const topBarH = isCompact ? 48 : 56;
      const margin = isCompact ? 10 : 18;
      this.hudBarGfx.clear();
      this.hudBarGfx.fillStyle(725532, 0.94);
      this.hudBarGfx.fillRect(0, 0, width, topBarH);
      this.hudBarGfx.lineStyle(2, 13142613, 0.85);
      this.hudBarGfx.lineBetween(0, topBarH, width, topBarH);
      const leftSafe = width < 900 ? 54 : 18;
      const cy = topBarH / 2;
      this.onAirDot.setPosition(leftSafe + 6, cy);
      this.onAirLabel.setPosition(leftSafe + 18, cy).setFontSize(isCompact ? "13px" : "15px");
      this.progressText.setPosition(leftSafe + (isCompact ? 76 : 92), cy).setFontSize(isCompact ? "13px" : "15px");
      const clockX = width * 0.5;
      this.clockBg.clear();
      this.clockBg.fillStyle(1976635, 1);
      this.clockBg.fillRoundedRect(clockX - 46, cy - 17, 92, 34, 8);
      this.clockBg.lineStyle(1.5, 3718648, 0.7);
      this.clockBg.strokeRoundedRect(clockX - 46, cy - 17, 92, 34, 8);
      this.clockText.setPosition(clockX, cy).setFontSize(isCompact ? "17px" : "20px");
      this.livesText.setPosition(clockX + (isCompact ? 96 : 120), cy).setFontSize(isCompact ? "12px" : "14px").setVisible(width >= 600);
      const muteW = 66;
      const muteX = width - margin - muteW / 2;
      this.muteBtnBg.clear();
      this.muteBtnBg.fillStyle(1976635, 1);
      this.muteBtnBg.fillRoundedRect(muteX - muteW / 2, cy - 16, muteW, 32, 7);
      this.muteBtnBg.lineStyle(1.5, 6583435, 0.9);
      this.muteBtnBg.strokeRoundedRect(muteX - muteW / 2, cy - 16, muteW, 32, 7);
      this.muteBtnText.setPosition(muteX, cy);
      this.muteHitZone.setPosition(muteX, cy).setSize(Math.max(44, muteW), 44);
      this.scoreText.setPosition(muteX - muteW / 2 - 12, isCompact ? cy - 8 : cy - 9).setFontSize(isCompact ? "13px" : "15px");
      this.streakText.setPosition(muteX - muteW / 2 - 12, isCompact ? cy + 9 : cy + 10).setFontSize(isCompact ? "11px" : "13px");
      const sentW = Math.min(width - margin * 2, 1080);
      const sentH = isCompact ? 50 : 62;
      const sentY = topBarH + margin * 0.7 + sentH / 2;
      this.sentenceCardGfx.clear();
      this.sentenceCardGfx.fillStyle(988970, 0.94);
      this.sentenceCardGfx.fillRoundedRect(width / 2 - sentW / 2, sentY - sentH / 2, sentW, sentH, 12);
      this.sentenceCardGfx.lineStyle(2, 3718648, 0.75);
      this.sentenceCardGfx.strokeRoundedRect(width / 2 - sentW / 2, sentY - sentH / 2, sentW, sentH, 12);
      this.sentenceText.setPosition(width / 2, sentY).setStyle({
        fontSize: `${isCompact ? 15 : 20}px`,
        wordWrap: { width: sentW - 28 }
      });
      const fbW = Math.min(width - margin * 2, 1080);
      const fbH = isCompact ? 42 : 48;
      const fbY = height - margin * 0.7 - fbH / 2;
      this.feedbackRect = { x: width / 2, y: fbY, w: fbW, h: fbH };
      this.redrawFeedbackBanner(this.feedbackTone);
      this.feedbackText.setPosition(width / 2, fbY).setStyle({
        fontSize: `${isCompact ? 13 : 15}px`,
        wordWrap: { width: fbW - 24 }
      });
      const workTop = sentY + sentH / 2 + (isCompact ? 10 : 14);
      const workBot = fbY - fbH / 2 - (isCompact ? 10 : 14);
      const workH = Math.max(170, workBot - workTop);
      const workCy = (workTop + workBot) / 2;
      const workW = Math.min(width - margin * 2, 1100);
      if (isPortrait) {
        const monH = Math.round(workH * 0.44);
        const swH = Math.round(workH * 0.52);
        this.studioMonitor.setPosition(width / 2, workTop + monH / 2);
        this.studioMonitor.setMonitorSize(workW, monH);
        this.switchboard.setPosition(width / 2, workBot - swH / 2);
        this.switchboard.setPanelSize(workW, swH);
      } else {
        const gap = isCompact ? 14 : 22;
        const monW = Math.round((workW - gap) * 0.46);
        const swW = Math.round((workW - gap) * 0.54);
        const leftX = width / 2 - workW / 2;
        this.studioMonitor.setPosition(leftX + monW / 2, workCy);
        this.studioMonitor.setMonitorSize(monW, workH);
        this.switchboard.setPosition(leftX + monW + gap + swW / 2, workCy);
        this.switchboard.setPanelSize(swW, workH);
      }
      const tCardW = Math.min(width - 28, 720);
      const tCardH = Math.min(height - 24, isCompact ? 340 : 470);
      const cx = width / 2;
      const cyMid = height / 2;
      this.titleCardGfx.clear();
      this.titleCardGfx.fillStyle(725532, 0.93);
      this.titleCardGfx.fillRoundedRect(cx - tCardW / 2, cyMid - tCardH / 2, tCardW, tCardH, 20);
      this.titleCardGfx.lineStyle(3, 13142613, 0.95);
      this.titleCardGfx.strokeRoundedRect(cx - tCardW / 2, cyMid - tCardH / 2, tCardW, tCardH, 20);
      const anchorScale = isCompact ? 0.25 : 0.36;
      this.titleAnchor.setScale(anchorScale).setPosition(cx, cyMid - tCardH * 0.24);
      this.titleBadge.setPosition(cx, cyMid - tCardH * 0.44).setFontSize(isCompact ? "11px" : "14px");
      this.titleHeading.setPosition(cx, cyMid + tCardH * 0.05).setFontSize(isCompact ? "26px" : "38px").setWordWrapWidth(tCardW - 36);
      this.titleSub.setPosition(cx, cyMid + tCardH * 0.19).setFontSize(isCompact ? "13px" : "16px").setWordWrapWidth(tCardW - 56);
      this.titleBestText.setPosition(cx, cyMid + tCardH * 0.3).setFontSize(isCompact ? "12px" : "14px");
      const btnW = 248;
      const btnH = isCompact ? 46 : 54;
      const startBtnY = cyMid + tCardH * 0.41;
      this.drawPrimaryButton(this.startBtnGfx, cx, startBtnY, btnW, btnH, 16498468, 16708551);
      this.startBtnText.setPosition(cx, startBtnY).setFontSize(isCompact ? "18px" : "21px");
      this.startBtnZone.setPosition(cx, startBtnY).setSize(btnW, Math.max(44, btnH));
      const cCardW = Math.min(width - 28, 720);
      const cCardH = Math.min(height - 24, isCompact ? 348 : 490);
      this.calmCardGfx.clear();
      this.calmCardGfx.fillStyle(989737, 0.95);
      this.calmCardGfx.fillRoundedRect(cx - cCardW / 2, cyMid - cCardH / 2, cCardW, cCardH, 20);
      this.calmCardGfx.lineStyle(3, 16498468, 0.95);
      this.calmCardGfx.strokeRoundedRect(cx - cCardW / 2, cyMid - cCardH / 2, cCardW, cCardH, 20);
      this.calmHeading.setPosition(cx, cyMid - cCardH * 0.41).setFontSize(isCompact ? "20px" : "26px").setWordWrapWidth(cCardW - 36);
      this.calmSub.setPosition(cx, cyMid - cCardH * 0.33).setFontSize(isCompact ? "13px" : "15px");
      this.calmAnchor.setScale(isCompact ? 0.25 : 0.38).setPosition(cx, cyMid - cCardH * 0.13);
      this.calmTipText.setPosition(cx, cyMid + cCardH * 0.11).setFontSize(isCompact ? "13px" : "16px").setWordWrapWidth(cCardW - 60);
      this.calmExampleText.setPosition(cx, cyMid + cCardH * 0.22).setFontSize(isCompact ? "12px" : "14px").setWordWrapWidth(cCardW - 60);
      this.calmStatsText.setPosition(cx, cyMid + cCardH * 0.3).setFontSize(isCompact ? "12px" : "14px");
      const nextBtnY = cyMid + cCardH * 0.41;
      this.drawPrimaryButton(this.nextBtnGfx, cx, nextBtnY, 236, btnH, 3462041, 13761253);
      this.nextBtnText.setPosition(cx, nextBtnY).setFontSize(isCompact ? "17px" : "20px");
      this.nextBtnZone.setPosition(cx, nextBtnY).setSize(236, Math.max(44, btnH));
      const oCardW = Math.min(width - 28, 620);
      const oCardH = Math.min(height - 24, isCompact ? 320 : 400);
      this.overCardGfx.clear();
      this.overCardGfx.fillStyle(725532, 0.95);
      this.overCardGfx.fillRoundedRect(cx - oCardW / 2, cyMid - oCardH / 2, oCardW, oCardH, 20);
      this.overCardGfx.lineStyle(3, 3718648, 0.95);
      this.overCardGfx.strokeRoundedRect(cx - oCardW / 2, cyMid - oCardH / 2, oCardW, oCardH, 20);
      this.overHeading.setPosition(cx, cyMid - oCardH * 0.34).setFontSize(isCompact ? "26px" : "34px");
      this.overGradeText.setPosition(cx, cyMid - oCardH * 0.18).setFontSize(isCompact ? "18px" : "22px");
      this.overStatsText.setPosition(cx, cyMid + oCardH * 0.04).setFontSize(isCompact ? "15px" : "18px");
      this.overBestText.setPosition(cx, cyMid + oCardH * 0.24).setFontSize(isCompact ? "12px" : "14px");
      const repBtnY = cyMid + oCardH * 0.38;
      this.drawPrimaryButton(this.replayBtnGfx, cx, repBtnY, 240, btnH, 16498468, 16708551);
      this.replayBtnText.setPosition(cx, repBtnY).setFontSize(isCompact ? "18px" : "20px");
      this.replayBtnZone.setPosition(cx, repBtnY).setSize(240, Math.max(44, btnH));
    }
    drawPrimaryButton(gfx, x, y, w, h, fill, highlight) {
      gfx.clear();
      gfx.fillStyle(fill, 1);
      gfx.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
      gfx.lineStyle(2.5, highlight, 0.95);
      gfx.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    }
    getSnapshot() {
      const d = this.getCurrentDispatch();
      return {
        screen: this.screenMode,
        score: this.score,
        lives: this.lives,
        streak: this.streak,
        bestStreak: this.bestStreak,
        dispatchIndex: this.dispatchIndex,
        totalDispatches: DISPATCHES.length,
        correctCount: this.correctCount,
        attemptsCount: this.attemptsCount,
        timeRemaining: Math.round(this.timeRemaining * 100) / 100,
        maxTime: this.maxTime,
        lowTimeAlert: this.screenMode === "playing" && this.timeRemaining <= LOW_TIME_THRESHOLD,
        muted: this.audio?.isMuted() ?? false,
        activeDispatchId: d?.id ?? null,
        player: {
          selectedVerb: d?.baseVerb ?? "",
          lastWiredParticle: this.lastWiredParticle,
          inMishap: this.inMishap
        }
      };
    }
    setPaused(p) {
      this.paused = p;
    }
  };

  // src/main.ts
  async function boot() {
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    } catch {
    }
    const parent = document.getElementById("game-root") ?? document.body;
    const scene = new NewsroomScene();
    const game = new import_phaser4.default.Game({
      type: import_phaser4.default.AUTO,
      parent,
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: "#141b24",
      scale: {
        mode: import_phaser4.default.Scale.RESIZE,
        autoCenter: import_phaser4.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [scene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          scene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          scene.setPaused(false);
        });
      }
    });
    const handle = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startBroadcast() {
        scene.startBroadcast();
      },
      wireParticle(particle) {
        scene.wireParticleByName(particle);
      },
      nextFromCalm() {
        scene.nextFromCalm();
      }
    };
    window.game = handle;
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXRJTWI3Si9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvTmV3c3Jvb21TY2VuZS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9jb21wb25lbnRzL1N0dWRpb01vbml0b3IudHMiLCAiLi4vc3JjL2NvbXBvbmVudHMvU3dpdGNoYm9hcmRQYW5lbC50cyIsICIuLi9zcmMvZGF0YS9kaXNwYXRjaGVzLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IE5ld3Nyb29tU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9OZXdzcm9vbVNjZW5lJztcbmltcG9ydCB0eXBlIHsgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gQ29udGludWUgaWYgRm9udEZhY2VTZXQgaXMgdW5hdmFpbGFibGVcbiAgfVxuXG4gIGNvbnN0IHBhcmVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLXJvb3QnKSA/PyBkb2N1bWVudC5ib2R5O1xuICBjb25zdCBzY2VuZSA9IG5ldyBOZXdzcm9vbVNjZW5lKCk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50LFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0IHx8IDcyMCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTQxYjI0JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVJcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcm91bmRQaXhlbHM6IGZhbHNlXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXVxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICAgIH0pO1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgICAgICBzY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydEJyb2FkY2FzdCgpIHtcbiAgICAgIHNjZW5lLnN0YXJ0QnJvYWRjYXN0KCk7XG4gICAgfSxcbiAgICB3aXJlUGFydGljbGUocGFydGljbGU6IHN0cmluZykge1xuICAgICAgc2NlbmUud2lyZVBhcnRpY2xlQnlOYW1lKHBhcnRpY2xlKTtcbiAgICB9LFxuICAgIG5leHRGcm9tQ2FsbSgpIHtcbiAgICAgIHNjZW5lLm5leHRGcm9tQ2FsbSgpO1xuICAgIH1cbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxuYm9vdCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBOZXdzcm9vbUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgU3R1ZGlvTW9uaXRvciB9IGZyb20gJy4uL2NvbXBvbmVudHMvU3R1ZGlvTW9uaXRvcic7XG5pbXBvcnQgeyBTd2l0Y2hib2FyZFBhbmVsIH0gZnJvbSAnLi4vY29tcG9uZW50cy9Td2l0Y2hib2FyZFBhbmVsJztcbmltcG9ydCB7IEFOQ0hPUl9USVBTLCBESVNQQVRDSEVTIH0gZnJvbSAnLi4vZGF0YS9kaXNwYXRjaGVzJztcbmltcG9ydCB0eXBlIHtcbiAgRGlzcGF0Y2hTY2VuYXJpbyxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBhcnRpY2xlT3B0aW9uLFxuICBTYXZlUHJvZ3Jlc3MsXG4gIFNjcmVlbk1vZGVcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICBiZXN0QWNjdXJhY3k6IDAsXG4gIGJyb2FkY2FzdHNDb21wbGV0ZWQ6IDBcbn07XG5cbmNvbnN0IFNISUZUX0RVUkFUSU9OX1NFQyA9IDQ4O1xuY29uc3QgT1ZFUlRJTUVfRFVSQVRJT05fU0VDID0gMjg7XG5jb25zdCBMT1dfVElNRV9USFJFU0hPTEQgPSAxMDtcblxuZXhwb3J0IGNsYXNzIE5ld3Nyb29tU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogTmV3c3Jvb21BdWRpbztcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZVByb2dyZXNzID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcblxuICAvLyBDb3JlIGdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW5Nb2RlOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgZGlzcGF0Y2hJbmRleCA9IDA7XG4gIHByaXZhdGUgY29ycmVjdENvdW50ID0gMDtcbiAgcHJpdmF0ZSBhdHRlbXB0c0NvdW50ID0gMDtcbiAgcHJpdmF0ZSB0aW1lUmVtYWluaW5nID0gU0hJRlRfRFVSQVRJT05fU0VDO1xuICBwcml2YXRlIG1heFRpbWUgPSBTSElGVF9EVVJBVElPTl9TRUM7XG4gIHByaXZhdGUgYWxhcm1BY2N1bSA9IDA7XG4gIHByaXZhdGUgc3VjY2Vzc0FkdmFuY2VUaW1lciA9IDA7XG4gIHByaXZhdGUgaW5NaXNoYXAgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0V2lyZWRQYXJ0aWNsZTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY3VycmVudENhbG1UaXBJZHggPSAwO1xuICBwcml2YXRlIGdsb2JhbFRpbWUgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIC8vIEJhY2tncm91bmQgJiBhbWJpZW50XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZ0RpbW1lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgYWxhcm1Cb3JkZXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgLy8gR2FtZXBsYXkgSFVEICYgd29ya3NwYWNlXG4gIHByaXZhdGUgcGxheUxheWVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBodWRCYXJHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb25BaXJEb3QhOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBwcml2YXRlIG9uQWlyTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBwcm9ncmVzc1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjbG9ja0JnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNsb2NrVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxpdmVzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHNjb3JlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0cmVha1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBtdXRlQnRuQmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbXV0ZUJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBtdXRlSGl0Wm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIHByaXZhdGUgc2VudGVuY2VDYXJkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNlbnRlbmNlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZlZWRiYWNrQmFubmVyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZlZWRiYWNrVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgc3R1ZGlvTW9uaXRvciE6IFN0dWRpb01vbml0b3I7XG4gIHByaXZhdGUgc3dpdGNoYm9hcmQhOiBTd2l0Y2hib2FyZFBhbmVsO1xuXG4gIC8vIFRpdGxlIG92ZXJsYXlcbiAgcHJpdmF0ZSB0aXRsZUxheWVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0aXRsZUNhcmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGl0bGVBbmNob3IhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdGl0bGVIZWFkaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGl0bGVCYWRnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRpdGxlU3ViITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0YXJ0QnRuR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0YXJ0QnRuVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0YXJ0QnRuWm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIC8vIENhbG0gQW5jaG9yIFBhdXNlIG92ZXJsYXlcbiAgcHJpdmF0ZSBjYWxtTGF5ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGNhbG1DYXJkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNhbG1BbmNob3IhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2FsbVN0ZWFtR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNhbG1IZWFkaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY2FsbVN1YiE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNhbG1UaXBUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY2FsbUV4YW1wbGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY2FsbVN0YXRzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIG5leHRCdG5HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbmV4dEJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBuZXh0QnRuWm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIC8vIEdhbWUgT3ZlciAvIFN1bW1hcnkgb3ZlcmxheVxuICBwcml2YXRlIG92ZXJMYXllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgb3ZlckNhcmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlckhlYWRpbmchOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBvdmVyR3JhZGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgb3ZlclN0YXRzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIG92ZXJCZXN0VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJlcGxheUJ0bkdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByZXBsYXlCdG5UZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcmVwbGF5QnRuWm9uZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBrZXlIYW5kbGVyPzogKGV2ZW50OiBLZXlib2FyZEV2ZW50KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKCdOZXdzcm9vbVNjZW5lJyk7XG4gIH1cblxuICBwdWJsaWMgaW5pdCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuZGlzcGF0Y2hJbmRleCA9IDA7XG4gICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMuYXR0ZW1wdHNDb3VudCA9IDA7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gU0hJRlRfRFVSQVRJT05fU0VDO1xuICAgIHRoaXMubWF4VGltZSA9IFNISUZUX0RVUkFUSU9OX1NFQztcbiAgICB0aGlzLmFsYXJtQWNjdW0gPSAwO1xuICAgIHRoaXMuc3VjY2Vzc0FkdmFuY2VUaW1lciA9IDA7XG4gICAgdGhpcy5pbk1pc2hhcCA9IGZhbHNlO1xuICAgIHRoaXMubGFzdFdpcmVkUGFydGljbGUgPSBudWxsO1xuICAgIHRoaXMuY3VycmVudENhbG1UaXBJZHggPSAwO1xuICAgIHRoaXMuZ2xvYmFsVGltZSA9IDA7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbmV3c3Jvb21fZGVzaycsICdhc3NldHMvYmFja2dyb3VuZHMvbmV3c3Jvb21fZGVzay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FuY2hvcl9jYWxtJywgJ2Fzc2V0cy9zcHJpdGVzL2FuY2hvcl9jYWxtLnBuZycpO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgncmVwb3J0ZXInLCAnYXNzZXRzL3Nwcml0ZXMvcmVwb3J0ZXJfc2hlZXRfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTZcbiAgICB9KTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ3Byb3BzX2EnLCAnYXNzZXRzL3Nwcml0ZXMvcHJvcHNfYV80eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogMjU2LFxuICAgICAgZnJhbWVIZWlnaHQ6IDI1NlxuICAgIH0pO1xuICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgncHJvcHNfYicsICdhc3NldHMvc3ByaXRlcy9wcm9wc19iXzR4MS5wbmcnLCB7XG4gICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICBmcmFtZUhlaWdodDogNTEyXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgTmV3c3Jvb21BdWRpbygpO1xuICAgIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuXG4gICAgbG9hZFN0YXRlPFNhdmVQcm9ncmVzcz4oJ252c19wcm9ncmVzc192MScsIERFRkFVTFRfU0FWRSkudGhlbigobG9hZGVkKSA9PiB7XG4gICAgICBpZiAobG9hZGVkICYmIHR5cGVvZiBsb2FkZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgICAgLi4uREVGQVVMVF9TQVZFLFxuICAgICAgICAgIC4uLmxvYWRlZCxcbiAgICAgICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuYmVzdFNjb3JlKSA/IGxvYWRlZC5iZXN0U2NvcmUgOiAwLFxuICAgICAgICAgIGJlc3RBY2N1cmFjeTogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5iZXN0QWNjdXJhY3kpID8gbG9hZGVkLmJlc3RBY2N1cmFjeSA6IDAsXG4gICAgICAgICAgYnJvYWRjYXN0c0NvbXBsZXRlZDogTnVtYmVyLmlzRmluaXRlKGxvYWRlZC5icm9hZGNhc3RzQ29tcGxldGVkKSA/IGxvYWRlZC5icm9hZGNhc3RzQ29tcGxldGVkIDogMFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnVwZGF0ZUJlc3RTY29yZUxhYmVscygpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQmFja2dyb3VuZCBpbWFnZVxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICduZXdzcm9vbV9kZXNrJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5iZ0RpbW1lciA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCAxMjgwLCA3MjAsIDB4MDkwZjE4LCAwLjMyKS5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmFsYXJtQm9yZGVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg5MCk7XG5cbiAgICB0aGlzLmJ1aWxkUGxheUxheWVyKCk7XG4gICAgdGhpcy5idWlsZFRpdGxlTGF5ZXIoKTtcbiAgICB0aGlzLmJ1aWxkQ2FsbUxheWVyKCk7XG4gICAgdGhpcy5idWlsZE92ZXJMYXllcigpO1xuXG4gICAgdGhpcy5zZXRTY3JlZW5Nb2RlKCd0aXRsZScpO1xuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuXG4gICAgdGhpcy5rZXlIYW5kbGVyID0gKGV2ZW50OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAoZXZlbnQucmVwZWF0KSByZXR1cm47XG4gICAgICBjb25zdCBrZXkgPSBldmVudC5rZXk7XG4gICAgICBpZiAoa2V5ID09PSAnbScgfHwga2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVUb2dnbGVNdXRlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICd0aXRsZScgJiYgKGtleSA9PT0gJ0VudGVyJyB8fCBrZXkgPT09ICcgJykpIHtcbiAgICAgICAgdGhpcy5zdGFydEJyb2FkY2FzdCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdjYWxtJyAmJiAoa2V5ID09PSAnRW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgICB0aGlzLm5leHRGcm9tQ2FsbSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdnYW1lb3ZlcicgJiYgKGtleSA9PT0gJ0VudGVyJyB8fCBrZXkgPT09ICcgJykpIHtcbiAgICAgICAgdGhpcy5zdGFydEJyb2FkY2FzdCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgICBpZiAoa2V5ID49ICcxJyAmJiBrZXkgPD0gJzQnKSB7XG4gICAgICAgICAgdGhpcy5zd2l0Y2hib2FyZC50cmlnZ2VyQnlJbmRleChOdW1iZXIoa2V5KSAtIDEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfTtcbiAgICB0aGlzLmlucHV0LmtleWJvYXJkPy5vbigna2V5ZG93bicsIHRoaXMua2V5SGFuZGxlcik7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgaWYgKHRoaXMua2V5SGFuZGxlcikgdGhpcy5pbnB1dC5rZXlib2FyZD8ub2ZmKCdrZXlkb3duJywgdGhpcy5rZXlIYW5kbGVyKTtcbiAgICAgIHRoaXMuYXVkaW8/LmRpc3Bvc2UoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRQbGF5TGF5ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5wbGF5TGF5ZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuXG4gICAgdGhpcy5odWRCYXJHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMub25BaXJEb3QgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgNiwgMHhlZjQ0NDQpO1xuICAgIHRoaXMub25BaXJMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnT04gQUlSJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyNmZWNhY2EnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgdGhpcy5wcm9ncmVzc1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0RJU1BBVENIIDEvMTInLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2UyZThmMCdcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG5cbiAgICB0aGlzLmNsb2NrQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuY2xvY2tUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcwMDo0OCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhiZGY4J1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMubGl2ZXNUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTSUdOQUwgXHUyNUNGXHUyNUNGXHUyNUNGJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5zY29yZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NDT1JFIDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTZweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZkZTY4YSdcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSk7XG5cbiAgICB0aGlzLnN0cmVha1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NUUkVBSyAwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyM3ZGQzZmMnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgdGhpcy5tdXRlQnRuQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubXV0ZUJ0blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NGWCBPTicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZTJlOGYwJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLm11dGVIaXRab25lID0gdGhpcy5hZGQuem9uZSgwLCAwLCA3MiwgNDQpLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLm11dGVIaXRab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMuaGFuZGxlVG9nZ2xlTXV0ZSgpKTtcblxuICAgIHRoaXMuc2VudGVuY2VDYXJkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnNlbnRlbmNlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBjb2xvcjogJyNmOGZhZmMnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcidcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyNmZWYzYzcnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcidcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnN0dWRpb01vbml0b3IgPSBuZXcgU3R1ZGlvTW9uaXRvcih0aGlzLCAwLCAwKTtcbiAgICB0aGlzLnN3aXRjaGJvYXJkID0gbmV3IFN3aXRjaGJvYXJkUGFuZWwodGhpcywgMCwgMCwge1xuICAgICAgb25DYWJsZVBpY2t1cDogKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgICAgfSxcbiAgICAgIG9uV2lyZVNlbGVjdDogKG9wdGlvbikgPT4gdGhpcy5oYW5kbGVXaXJlU2VsZWN0aW9uKG9wdGlvbilcbiAgICB9KTtcblxuICAgIHRoaXMucGxheUxheWVyLmFkZChbXG4gICAgICB0aGlzLmh1ZEJhckdmeCxcbiAgICAgIHRoaXMub25BaXJEb3QsXG4gICAgICB0aGlzLm9uQWlyTGFiZWwsXG4gICAgICB0aGlzLnByb2dyZXNzVGV4dCxcbiAgICAgIHRoaXMuY2xvY2tCZyxcbiAgICAgIHRoaXMuY2xvY2tUZXh0LFxuICAgICAgdGhpcy5saXZlc1RleHQsXG4gICAgICB0aGlzLnNjb3JlVGV4dCxcbiAgICAgIHRoaXMuc3RyZWFrVGV4dCxcbiAgICAgIHRoaXMubXV0ZUJ0bkJnLFxuICAgICAgdGhpcy5tdXRlQnRuVGV4dCxcbiAgICAgIHRoaXMubXV0ZUhpdFpvbmUsXG4gICAgICB0aGlzLnNlbnRlbmNlQ2FyZEdmeCxcbiAgICAgIHRoaXMuc2VudGVuY2VUZXh0LFxuICAgICAgdGhpcy5zdHVkaW9Nb25pdG9yLFxuICAgICAgdGhpcy5zd2l0Y2hib2FyZCxcbiAgICAgIHRoaXMuZmVlZGJhY2tCYW5uZXJHZngsXG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dFxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRpdGxlTGF5ZXIoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZUxheWVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDQwKTtcbiAgICB0aGlzLnRpdGxlQ2FyZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy50aXRsZUFuY2hvciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdhbmNob3JfY2FsbScpLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy50aXRsZUJhZGdlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdcdTI1Q0YgSU5URVJOQVRJT05BTCBERVNLIFx1MjAxNCBHUkFERVMgNVx1MjAxMzggRU5HTElTSCBMQUInLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCdcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnRpdGxlSGVhZGluZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnTkVXU1JPT00gVkVSQiBTV0lUQ0hCT0FSRCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICc0MHB4JyxcbiAgICAgICAgY29sb3I6ICcjZmVmM2M3JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0U2hhZG93KDAsIDMsICcjMDAwMDAwJywgNik7XG5cbiAgICB0aGlzLnRpdGxlU3ViID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KFxuICAgICAgICAwLFxuICAgICAgICAwLFxuICAgICAgICAnV2lyZSB0aGUgZXhhY3QgcGFydGljbGUgb250byBlYWNoIGJhc2UgdmVyYiBzbyBsaXZlIGRpc3BhdGNoZXMgc2F5IHdoYXQgcmVwb3J0ZXJzIG1lYW4gXHUyMDE0IHdyb25nIHdpcmVzIHNwYXJrIGhpbGFyaW91cyBzdHVkaW8gbWlzaGFwcyEnLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2UyZThmMCcsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICAgIH1cbiAgICAgIClcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMudGl0bGVCZXN0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQkVTVCBCUk9BRENBU1QgU0NPUkU6IDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZiYmYyNCdcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnN0YXJ0QnRuR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnN0YXJ0QnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU1RBUlQgQlJPQURDQVNUJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIycHgnLFxuICAgICAgICBjb2xvcjogJyMwZjE3MmEnXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5zdGFydEJ0blpvbmUgPSB0aGlzLmFkZC56b25lKDAsIDAsIDI2MCwgNTYpLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLnN0YXJ0QnRuWm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB0aGlzLnN0YXJ0QnJvYWRjYXN0KCkpO1xuXG4gICAgdGhpcy50aXRsZUxheWVyLmFkZChbXG4gICAgICB0aGlzLnRpdGxlQ2FyZEdmeCxcbiAgICAgIHRoaXMudGl0bGVBbmNob3IsXG4gICAgICB0aGlzLnRpdGxlQmFkZ2UsXG4gICAgICB0aGlzLnRpdGxlSGVhZGluZyxcbiAgICAgIHRoaXMudGl0bGVTdWIsXG4gICAgICB0aGlzLnRpdGxlQmVzdFRleHQsXG4gICAgICB0aGlzLnN0YXJ0QnRuR2Z4LFxuICAgICAgdGhpcy5zdGFydEJ0blRleHQsXG4gICAgICB0aGlzLnN0YXJ0QnRuWm9uZVxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZENhbG1MYXllcigpOiB2b2lkIHtcbiAgICB0aGlzLmNhbG1MYXllciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg1MCk7XG4gICAgdGhpcy5jYWxtQ2FyZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5jYWxtQW5jaG9yID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2FuY2hvcl9jYWxtJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5jYWxtU3RlYW1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgdGhpcy5jYWxtSGVhZGluZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ0FMTSBBTkNIT1IgUEFVU0UnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjhweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZkZTY4YScsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuY2FsbVN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnVGFrZSBhIGJyZWF0aC4gQnJvYWRjYXN0IGNsb2NrIHBhdXNlZC4nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnIzkzYzVmZCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuY2FsbVRpcFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjZjhmYWZjJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5jYWxtRXhhbXBsZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5jYWxtU3RhdHNUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMubmV4dEJ0bkdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5uZXh0QnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnTkVYVCBESVNQQVRDSCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgY29sb3I6ICcjMGYxNzJhJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMubmV4dEJ0blpvbmUgPSB0aGlzLmFkZC56b25lKDAsIDAsIDI0MCwgNTIpLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLm5leHRCdG5ab25lLm9uKCdwb2ludGVyZG93bicsICgpID0+IHRoaXMubmV4dEZyb21DYWxtKCkpO1xuXG4gICAgdGhpcy5jYWxtTGF5ZXIuYWRkKFtcbiAgICAgIHRoaXMuY2FsbUNhcmRHZngsXG4gICAgICB0aGlzLmNhbG1BbmNob3IsXG4gICAgICB0aGlzLmNhbG1TdGVhbUdmeCxcbiAgICAgIHRoaXMuY2FsbUhlYWRpbmcsXG4gICAgICB0aGlzLmNhbG1TdWIsXG4gICAgICB0aGlzLmNhbG1UaXBUZXh0LFxuICAgICAgdGhpcy5jYWxtRXhhbXBsZVRleHQsXG4gICAgICB0aGlzLmNhbG1TdGF0c1RleHQsXG4gICAgICB0aGlzLm5leHRCdG5HZngsXG4gICAgICB0aGlzLm5leHRCdG5UZXh0LFxuICAgICAgdGhpcy5uZXh0QnRuWm9uZVxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZE92ZXJMYXllcigpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJMYXllciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg2MCk7XG4gICAgdGhpcy5vdmVyQ2FyZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLm92ZXJIZWFkaW5nID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdCUk9BRENBU1QgQ09NUExFVEUhJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzM0cHgnLFxuICAgICAgICBjb2xvcjogJyNmZGU2OGEnLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcidcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLm92ZXJHcmFkZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0NPQUNIIEdSQURFOiBBJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzI0cHgnLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcidcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLm92ZXJTdGF0c1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgY29sb3I6ICcjZjhmYWZjJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICBsaW5lU3BhY2luZzogOFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMub3ZlckJlc3RUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMucmVwbGF5QnRuR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnJlcGxheUJ0blRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ05FVyBCUk9BRENBU1QnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjFweCcsXG4gICAgICAgIGNvbG9yOiAnIzBmMTcyYSdcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnJlcGxheUJ0blpvbmUgPSB0aGlzLmFkZC56b25lKDAsIDAsIDI0OCwgNTQpLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLnJlcGxheUJ0blpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4gdGhpcy5zdGFydEJyb2FkY2FzdCgpKTtcblxuICAgIHRoaXMub3ZlckxheWVyLmFkZChbXG4gICAgICB0aGlzLm92ZXJDYXJkR2Z4LFxuICAgICAgdGhpcy5vdmVySGVhZGluZyxcbiAgICAgIHRoaXMub3ZlckdyYWRlVGV4dCxcbiAgICAgIHRoaXMub3ZlclN0YXRzVGV4dCxcbiAgICAgIHRoaXMub3ZlckJlc3RUZXh0LFxuICAgICAgdGhpcy5yZXBsYXlCdG5HZngsXG4gICAgICB0aGlzLnJlcGxheUJ0blRleHQsXG4gICAgICB0aGlzLnJlcGxheUJ0blpvbmVcbiAgICBdKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0U2NyZWVuTW9kZShtb2RlOiBTY3JlZW5Nb2RlKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gbW9kZTtcbiAgICB0aGlzLnRpdGxlTGF5ZXIuc2V0VmlzaWJsZShtb2RlID09PSAndGl0bGUnKTtcbiAgICB0aGlzLnBsYXlMYXllci5zZXRWaXNpYmxlKG1vZGUgPT09ICdwbGF5aW5nJyk7XG4gICAgdGhpcy5jYWxtTGF5ZXIuc2V0VmlzaWJsZShtb2RlID09PSAnY2FsbScpO1xuICAgIHRoaXMub3ZlckxheWVyLnNldFZpc2libGUobW9kZSA9PT0gJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5hdWRpbz8uc2V0Q2FsbUR1Y2sobW9kZSA9PT0gJ2NhbG0nIHx8IG1vZGUgPT09ICd0aXRsZScpO1xuICAgIGlmIChtb2RlICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuYWxhcm1Cb3JkZXJHZnguY2xlYXIoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnRCcm9hZGNhc3QoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBsdWcoKTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLmRpc3BhdGNoSW5kZXggPSAwO1xuICAgIHRoaXMuY29ycmVjdENvdW50ID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzQ291bnQgPSAwO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IFNISUZUX0RVUkFUSU9OX1NFQztcbiAgICB0aGlzLm1heFRpbWUgPSBTSElGVF9EVVJBVElPTl9TRUM7XG4gICAgdGhpcy5hbGFybUFjY3VtID0gMDtcbiAgICB0aGlzLnN1Y2Nlc3NBZHZhbmNlVGltZXIgPSAwO1xuICAgIHRoaXMuaW5NaXNoYXAgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RXaXJlZFBhcnRpY2xlID0gbnVsbDtcblxuICAgIHRoaXMuc2V0U2NyZWVuTW9kZSgncGxheWluZycpO1xuICAgIHRoaXMubG9hZEN1cnJlbnREaXNwYXRjaCgpO1xuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudERpc3BhdGNoKCk6IERpc3BhdGNoU2NlbmFyaW8gfCBudWxsIHtcbiAgICByZXR1cm4gRElTUEFUQ0hFU1t0aGlzLmRpc3BhdGNoSW5kZXhdID8/IG51bGw7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDdXJyZW50RGlzcGF0Y2goKTogdm9pZCB7XG4gICAgY29uc3QgZCA9IHRoaXMuZ2V0Q3VycmVudERpc3BhdGNoKCk7XG4gICAgaWYgKCFkKSB7XG4gICAgICB0aGlzLmZpbmlzaEJyb2FkY2FzdCh0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmluTWlzaGFwID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0V2lyZWRQYXJ0aWNsZSA9IG51bGw7XG4gICAgdGhpcy5zdWNjZXNzQWR2YW5jZVRpbWVyID0gMDtcblxuICAgIHRoaXMuc3R1ZGlvTW9uaXRvci5zaG93QnJpZWYoZC5yZWdpb24sIGQuYnJpZWZDdWUsIGQuYnJpZWZBbmltLCBkLmJyaWVmUHJvcCwgZC5icmllZlBvc2UpO1xuICAgIHRoaXMuc3dpdGNoYm9hcmQubG9hZERpc3BhdGNoKGQuYmFzZVZlcmIsIGQub3B0aW9ucyk7XG4gICAgdGhpcy51cGRhdGVTZW50ZW5jZURpc3BsYXkoZCwgbnVsbCwgJ2lkbGUnKTtcbiAgICB0aGlzLnNldEZlZWRiYWNrQmFubmVyKFxuICAgICAgYCR7ZC5oZWFkbGluZVRhZ306IFBhdGNoICR7ZC5iYXNlVmVyYn0gdG8gdGhlIHBhcnRpY2xlIHRoYXQgbWF0Y2hlcyB0aGUgbW9uaXRvciFgLFxuICAgICAgJ25ldXRyYWwnXG4gICAgKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZFRleHRzKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNlbnRlbmNlRGlzcGxheShcbiAgICBkOiBEaXNwYXRjaFNjZW5hcmlvLFxuICAgIHBhcnRpY2xlOiBzdHJpbmcgfCBudWxsLFxuICAgIHN0YXR1czogJ2lkbGUnIHwgJ2NvcnJlY3QnIHwgJ3dyb25nJ1xuICApOiB2b2lkIHtcbiAgICBjb25zdCBzbG90ID0gcGFydGljbGUgPyBgWyAke2QuYmFzZVZlcmJ9ICR7cGFydGljbGV9IF1gIDogYFsgJHtkLmJhc2VWZXJifSBfX19fXyBdYDtcbiAgICB0aGlzLnNlbnRlbmNlVGV4dC5zZXRUZXh0KGAke2Quc2VudGVuY2VCZWZvcmV9JHtzbG90fSR7ZC5zZW50ZW5jZUFmdGVyfWApO1xuICAgIGlmIChzdGF0dXMgPT09ICdjb3JyZWN0Jykge1xuICAgICAgdGhpcy5zZW50ZW5jZVRleHQuc2V0Q29sb3IoJyM2ZWU3YjcnKTtcbiAgICB9IGVsc2UgaWYgKHN0YXR1cyA9PT0gJ3dyb25nJykge1xuICAgICAgdGhpcy5zZW50ZW5jZVRleHQuc2V0Q29sb3IoJyNmZGJhNzQnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZW50ZW5jZVRleHQuc2V0Q29sb3IoJyNmOGZhZmMnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldEZlZWRiYWNrQmFubmVyKG1zZzogc3RyaW5nLCB0b25lOiAnbmV1dHJhbCcgfCAnY29ycmVjdCcgfCAnbWlzaGFwJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0LnNldFRleHQobXNnKTtcbiAgICBpZiAodG9uZSA9PT0gJ2NvcnJlY3QnKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dC5zZXRDb2xvcignI2E3ZjNkMCcpO1xuICAgIH0gZWxzZSBpZiAodG9uZSA9PT0gJ21pc2hhcCcpIHtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0LnNldENvbG9yKCcjZmVkN2FhJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0LnNldENvbG9yKCcjY2JkNWUxJyk7XG4gICAgfVxuICAgIHRoaXMucmVkcmF3RmVlZGJhY2tCYW5uZXIodG9uZSk7XG4gIH1cblxuICBwcml2YXRlIGZlZWRiYWNrVG9uZTogJ25ldXRyYWwnIHwgJ2NvcnJlY3QnIHwgJ21pc2hhcCcgPSAnbmV1dHJhbCc7XG4gIHByaXZhdGUgZmVlZGJhY2tSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiA2MDAsIGg6IDQ2IH07XG5cbiAgcHJpdmF0ZSByZWRyYXdGZWVkYmFja0Jhbm5lcih0b25lOiAnbmV1dHJhbCcgfCAnY29ycmVjdCcgfCAnbWlzaGFwJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gdG9uZTtcbiAgICBjb25zdCB7IHgsIHksIHcsIGggfSA9IHRoaXMuZmVlZGJhY2tSZWN0O1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXJHZnguY2xlYXIoKTtcbiAgICBjb25zdCBmaWxsID0gdG9uZSA9PT0gJ21pc2hhcCcgPyAweDdjMmQxMiA6IHRvbmUgPT09ICdjb3JyZWN0JyA/IDB4MDY0ZTNiIDogMHgwZjE3MmE7XG4gICAgY29uc3Qgc3Ryb2tlID0gdG9uZSA9PT0gJ21pc2hhcCcgPyAweGY5NzMxNiA6IHRvbmUgPT09ICdjb3JyZWN0JyA/IDB4MzRkMzk5IDogMHg0NzU1Njk7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lckdmeC5maWxsU3R5bGUoZmlsbCwgMC45NCk7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lckdmeC5maWxsUm91bmRlZFJlY3QoeCAtIHcgLyAyLCB5IC0gaCAvIDIsIHcsIGgsIDEwKTtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyR2Z4LmxpbmVTdHlsZSgyLCBzdHJva2UsIDAuOSk7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lckdmeC5zdHJva2VSb3VuZGVkUmVjdCh4IC0gdyAvIDIsIHkgLSBoIC8gMiwgdywgaCwgMTApO1xuICB9XG5cbiAgcHVibGljIHdpcmVQYXJ0aWNsZUJ5TmFtZShwYXJ0aWNsZTogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3VjY2Vzc0FkdmFuY2VUaW1lciA+IDApIHJldHVybjtcbiAgICB0aGlzLnN3aXRjaGJvYXJkLnRyaWdnZXJCeVBhcnRpY2xlKHBhcnRpY2xlKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlV2lyZVNlbGVjdGlvbihvcHRpb246IFBhcnRpY2xlT3B0aW9uKTogdm9pZCB7XG4gICAgY29uc3QgZCA9IHRoaXMuZ2V0Q3VycmVudERpc3BhdGNoKCk7XG4gICAgaWYgKCFkIHx8IHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3VjY2Vzc0FkdmFuY2VUaW1lciA+IDApIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQbHVnKCk7XG4gICAgdGhpcy5hdHRlbXB0c0NvdW50ICs9IDE7XG4gICAgdGhpcy5sYXN0V2lyZWRQYXJ0aWNsZSA9IG9wdGlvbi5wYXJ0aWNsZTtcblxuICAgIGlmIChvcHRpb24uaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmluTWlzaGFwID0gZmFsc2U7XG4gICAgICB0aGlzLmNvcnJlY3RDb3VudCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgY29uc3QgdGltZUJvbnVzID0gTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiA0KTtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gdGhpcy5zdHJlYWsgKiAyNTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTAwICsgdGltZUJvbnVzICsgc3RyZWFrQm9udXM7XG5cbiAgICAgIHRoaXMuc3dpdGNoYm9hcmQuc2V0TG9ja2VkKHRydWUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q29ycmVjdCgpO1xuICAgICAgdGhpcy5zdHVkaW9Nb25pdG9yLnNob3dTdWNjZXNzKGQuc3VjY2Vzc0NhcHRpb24sIGAke2QuYmFzZVZlcmJ9ICR7b3B0aW9uLnBhcnRpY2xlfWAsIGQuYnJpZWZQcm9wKTtcbiAgICAgIHRoaXMudXBkYXRlU2VudGVuY2VEaXNwbGF5KGQsIG9wdGlvbi5wYXJ0aWNsZSwgJ2NvcnJlY3QnKTtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2tCYW5uZXIoXG4gICAgICAgIGBcdTI3MTMgJHtkLmJhc2VWZXJifSAke29wdGlvbi5wYXJ0aWNsZX06ICR7b3B0aW9uLmV4cGxhbmF0aW9ufSAoKyR7MTAwICsgdGltZUJvbnVzICsgc3RyZWFrQm9udXN9IHB0cylgLFxuICAgICAgICAnY29ycmVjdCdcbiAgICAgICk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZFRleHRzKCk7XG4gICAgICB0aGlzLnN1Y2Nlc3NBZHZhbmNlVGltZXIgPSAxLjU1O1xuICAgICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnKSBuYXZpZ2F0b3IudmlicmF0ZT8uKDE4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5pbk1pc2hhcCA9IHRydWU7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlNaXNoYXAoKTtcbiAgICAgIHRoaXMuc3R1ZGlvTW9uaXRvci5zaG93TWlzaGFwKFxuICAgICAgICBvcHRpb24ubWlzaGFwQW5pbSxcbiAgICAgICAgb3B0aW9uLm1pc2hhcFByb3AsXG4gICAgICAgIG9wdGlvbi5taXNoYXBDYXB0aW9uLFxuICAgICAgICBgJHtkLmJhc2VWZXJifSAke29wdGlvbi5wYXJ0aWNsZX0/IWBcbiAgICAgICk7XG4gICAgICB0aGlzLnVwZGF0ZVNlbnRlbmNlRGlzcGxheShkLCBvcHRpb24ucGFydGljbGUsICd3cm9uZycpO1xuICAgICAgdGhpcy5zZXRGZWVkYmFja0Jhbm5lcihgTUlTSEFQISAke29wdGlvbi5leHBsYW5hdGlvbn0gVHJ5IGFub3RoZXIgd2lyZSFgLCAnbWlzaGFwJyk7XG4gICAgICB0aGlzLnVwZGF0ZUh1ZFRleHRzKCk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNTAsIDAuMDA0KTtcbiAgICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJykgbmF2aWdhdG9yLnZpYnJhdGU/LihbMjAsIDMwLCAyMF0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZUFmdGVyU3VjY2VzcygpOiB2b2lkIHtcbiAgICB0aGlzLmRpc3BhdGNoSW5kZXggKz0gMTtcbiAgICBpZiAodGhpcy5kaXNwYXRjaEluZGV4ID49IERJU1BBVENIRVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmZpbmlzaEJyb2FkY2FzdCh0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBUcmlnZ2VyIENhbG0gQW5jaG9yIFBhdXNlIGJldHdlZW4gc2hpZnRzIChhZnRlciBkaXNwYXRjaCA0IGFuZCA4KVxuICAgIGlmICh0aGlzLmRpc3BhdGNoSW5kZXggPT09IDQgfHwgdGhpcy5kaXNwYXRjaEluZGV4ID09PSA4KSB7XG4gICAgICB0aGlzLmN1cnJlbnRDYWxtVGlwSWR4ID0gdGhpcy5kaXNwYXRjaEluZGV4ID09PSA0ID8gMCA6IDE7XG4gICAgICB0aGlzLmVudGVyQ2FsbVBhdXNlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkQ3VycmVudERpc3BhdGNoKCk7XG4gIH1cblxuICBwcml2YXRlIGVudGVyQ2FsbVBhdXNlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheUNhbG0oKTtcbiAgICAvLyBSZWZpbGwgMSBzaWduYWwgYmFyIG9uIGNhbG0gcGF1c2UgYXMgYSBmcmllbmRseSBncmFjZSByZXdhcmRcbiAgICB0aGlzLmxpdmVzID0gTWF0aC5taW4oMywgdGhpcy5saXZlcyArIDEpO1xuICAgIGNvbnN0IHRpcCA9IEFOQ0hPUl9USVBTW3RoaXMuY3VycmVudENhbG1UaXBJZHhdID8/IEFOQ0hPUl9USVBTWzBdO1xuICAgIHRoaXMuY2FsbUhlYWRpbmcuc2V0VGV4dCh0aXAudGl0bGUpO1xuICAgIHRoaXMuY2FsbVN1Yi5zZXRUZXh0KHRpcC5zdWJ0aXRsZSk7XG4gICAgdGhpcy5jYWxtVGlwVGV4dC5zZXRUZXh0KHRpcC50aXApO1xuICAgIHRoaXMuY2FsbUV4YW1wbGVUZXh0LnNldFRleHQodGlwLmV4YW1wbGUpO1xuICAgIGNvbnN0IGFjYyA9IHRoaXMuYXR0ZW1wdHNDb3VudCA+IDAgPyBNYXRoLnJvdW5kKCh0aGlzLmNvcnJlY3RDb3VudCAvIHRoaXMuYXR0ZW1wdHNDb3VudCkgKiAxMDApIDogMTAwO1xuICAgIHRoaXMuY2FsbVN0YXRzVGV4dC5zZXRUZXh0KGBTQ09SRTogJHt0aGlzLnNjb3JlfSAgIHwgICBBQ0NVUkFDWTogJHthY2N9JSAgIHwgICBTVFJFQUs6ICR7dGhpcy5zdHJlYWt9YCk7XG4gICAgdGhpcy5zZXRTY3JlZW5Nb2RlKCdjYWxtJyk7XG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICB9XG5cbiAgcHVibGljIG5leHRGcm9tQ2FsbSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAnY2FsbScpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBTSElGVF9EVVJBVElPTl9TRUM7XG4gICAgdGhpcy5tYXhUaW1lID0gU0hJRlRfRFVSQVRJT05fU0VDO1xuICAgIHRoaXMuYWxhcm1BY2N1bSA9IDA7XG4gICAgdGhpcy5zZXRTY3JlZW5Nb2RlKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5sb2FkQ3VycmVudERpc3BhdGNoKCk7XG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hCcm9hZGNhc3QoY29tcGxldGVkQWxsOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5RmFuZmFyZSgpO1xuICAgIGNvbnN0IGFjYyA9IHRoaXMuYXR0ZW1wdHNDb3VudCA+IDAgPyBNYXRoLnJvdW5kKCh0aGlzLmNvcnJlY3RDb3VudCAvIHRoaXMuYXR0ZW1wdHNDb3VudCkgKiAxMDApIDogMDtcbiAgICBjb25zdCBncmFkZSA9XG4gICAgICBjb21wbGV0ZWRBbGwgJiYgYWNjID49IDkwXG4gICAgICAgID8gJ1MgXHUyMDE0IENISUVGIExBTkdVQUdFIENPQUNIJ1xuICAgICAgICA6IGNvbXBsZXRlZEFsbCAmJiBhY2MgPj0gNzVcbiAgICAgICAgICA/ICdBIFx1MjAxNCBTRU5JT1IgREVTSyBFRElUT1InXG4gICAgICAgICAgOiBjb21wbGV0ZWRBbGwgJiYgYWNjID49IDYwXG4gICAgICAgICAgICA/ICdCIFx1MjAxNCBMSVZFIFBST0RVQ0VSJ1xuICAgICAgICAgICAgOiAnQyBcdTIwMTQgSlVOSU9SIERJU1BBVENIRVInO1xuXG4gICAgdGhpcy5vdmVySGVhZGluZy5zZXRUZXh0KGNvbXBsZXRlZEFsbCA/ICdCUk9BRENBU1QgQ09NUExFVEUhJyA6ICdTSUdOQUwgTE9TVCBcdTIwMTQgU0lHTiBPRkYnKTtcbiAgICB0aGlzLm92ZXJHcmFkZVRleHQuc2V0VGV4dChgQ09BQ0ggR1JBREU6ICR7Z3JhZGV9YCk7XG4gICAgdGhpcy5vdmVyU3RhdHNUZXh0LnNldFRleHQoXG4gICAgICBgRGlzcGF0Y2hlcyBBaXJlZDogJHt0aGlzLmNvcnJlY3RDb3VudH0gLyAke0RJU1BBVENIRVMubGVuZ3RofVxcbmAgK1xuICAgICAgICBgRmluYWwgU2NvcmU6ICR7dGhpcy5zY29yZX0gICBcdTIwMjIgICBBY2N1cmFjeTogJHthY2N9JVxcbmAgK1xuICAgICAgICBgQmVzdCBTdHJlYWs6ICR7dGhpcy5iZXN0U3RyZWFrfWBcbiAgICApO1xuXG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLnNhdmVEYXRhLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5zYXZlRGF0YS5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIH1cbiAgICBpZiAoYWNjID4gdGhpcy5zYXZlRGF0YS5iZXN0QWNjdXJhY3kpIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEuYmVzdEFjY3VyYWN5ID0gYWNjO1xuICAgIH1cbiAgICBpZiAoY29tcGxldGVkQWxsKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmJyb2FkY2FzdHNDb21wbGV0ZWQgKz0gMTtcbiAgICB9XG4gICAgc2F2ZVN0YXRlKCdudnNfcHJvZ3Jlc3NfdjEnLCB0aGlzLnNhdmVEYXRhKTtcbiAgICB0aGlzLnVwZGF0ZUJlc3RTY29yZUxhYmVscygpO1xuXG4gICAgdGhpcy5zZXRTY3JlZW5Nb2RlKCdnYW1lb3ZlcicpO1xuICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQmVzdFNjb3JlTGFiZWxzKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVCZXN0VGV4dC5zZXRUZXh0KFxuICAgICAgYEJFU1QgU0NPUkU6ICR7dGhpcy5zYXZlRGF0YS5iZXN0U2NvcmV9ICAgXHUyMDIyICAgQkVTVCBBQ0NVUkFDWTogJHt0aGlzLnNhdmVEYXRhLmJlc3RBY2N1cmFjeX0lYFxuICAgICk7XG4gICAgdGhpcy5vdmVyQmVzdFRleHQuc2V0VGV4dChcbiAgICAgIGBBTEwtVElNRSBCRVNUIFNDT1JFOiAke3RoaXMuc2F2ZURhdGEuYmVzdFNjb3JlfSAgIFx1MjAyMiAgIEJST0FEQ0FTVFMgQUlSRUQ6ICR7dGhpcy5zYXZlRGF0YS5icm9hZGNhc3RzQ29tcGxldGVkfWBcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUb2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy5tdXRlQnRuVGV4dC5zZXRUZXh0KG11dGVkID8gJ1NGWCBPRkYnIDogJ1NGWCBPTicpO1xuICAgIHRoaXMubXV0ZUJ0blRleHQuc2V0Q29sb3IobXV0ZWQgPyAnI2Y4NzE3MScgOiAnI2UyZThmMCcpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWRUZXh0cygpOiB2b2lkIHtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1pbih0aGlzLmRpc3BhdGNoSW5kZXggKyAxLCBESVNQQVRDSEVTLmxlbmd0aCk7XG4gICAgdGhpcy5wcm9ncmVzc1RleHQuc2V0VGV4dChgRElTUEFUQ0ggJHtpZHh9LyR7RElTUEFUQ0hFUy5sZW5ndGh9YCk7XG5cbiAgICBjb25zdCBzZWNzID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZykpO1xuICAgIGNvbnN0IG1tID0gU3RyaW5nKE1hdGguZmxvb3Ioc2VjcyAvIDYwKSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICBjb25zdCBzcyA9IFN0cmluZyhzZWNzICUgNjApLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgdGhpcy5jbG9ja1RleHQuc2V0VGV4dChgJHttbX06JHtzc31gKTtcblxuICAgIGNvbnN0IGlzTG93ID0gdGhpcy50aW1lUmVtYWluaW5nIDw9IExPV19USU1FX1RIUkVTSE9MRDtcbiAgICB0aGlzLmNsb2NrVGV4dC5zZXRDb2xvcihpc0xvdyA/ICcjZjg3MTcxJyA6IHRoaXMudGltZVJlbWFpbmluZyA8PSAyMCA/ICcjZmJiZjI0JyA6ICcjMzhiZGY4Jyk7XG5cbiAgICBjb25zdCBkb3RzID0gJ1x1MjVDRicucmVwZWF0KE1hdGgubWF4KDAsIHRoaXMubGl2ZXMpKSArICdcdTI1Q0InLnJlcGVhdChNYXRoLm1heCgwLCAzIC0gdGhpcy5saXZlcykpO1xuICAgIHRoaXMubGl2ZXNUZXh0LnNldFRleHQoYFNJR05BTCAke2RvdHN9YCk7XG4gICAgdGhpcy5saXZlc1RleHQuc2V0Q29sb3IodGhpcy5saXZlcyA8PSAxID8gJyNmODcxNzEnIDogJyMzNGQzOTknKTtcblxuICAgIHRoaXMuc2NvcmVUZXh0LnNldFRleHQoYFNDT1JFICR7dGhpcy5zY29yZX1gKTtcbiAgICB0aGlzLnN0cmVha1RleHQuc2V0VGV4dChgU1RSRUFLICR7dGhpcy5zdHJlYWt9YCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZ2xvYmFsVGltZSArPSBkdDtcblxuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zdHVkaW9Nb25pdG9yLnRpY2soZHQpO1xuICAgICAgdGhpcy5zd2l0Y2hib2FyZC50aWNrKGR0KTtcblxuICAgICAgLy8gUHVsc2UgT04gQUlSIHJlZCBkb3RcbiAgICAgIHRoaXMub25BaXJEb3Quc2V0QWxwaGEoMC41NSArIE1hdGguc2luKHRoaXMuZ2xvYmFsVGltZSAqIDUuNSkgKiAwLjQ1KTtcblxuICAgICAgaWYgKHRoaXMuc3VjY2Vzc0FkdmFuY2VUaW1lciA+IDApIHtcbiAgICAgICAgdGhpcy5zdWNjZXNzQWR2YW5jZVRpbWVyIC09IGR0O1xuICAgICAgICBpZiAodGhpcy5zdWNjZXNzQWR2YW5jZVRpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLmFkdmFuY2VBZnRlclN1Y2Nlc3MoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy50aW1lUmVtYWluaW5nIC09IGR0O1xuICAgICAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IExPV19USU1FX1RIUkVTSE9MRCAmJiB0aGlzLnRpbWVSZW1haW5pbmcgPiAwKSB7XG4gICAgICAgICAgY29uc3QgaW50ZXJ2YWwgPSB0aGlzLnRpbWVSZW1haW5pbmcgPD0gNCA/IDAuNDUgOiAwLjg1O1xuICAgICAgICAgIHRoaXMuYWxhcm1BY2N1bSArPSBkdDtcbiAgICAgICAgICBpZiAodGhpcy5hbGFybUFjY3VtID49IGludGVydmFsKSB7XG4gICAgICAgICAgICB0aGlzLmFsYXJtQWNjdW0gPSAwO1xuICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5QWxhcm0oKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5kcmF3TG93VGltZUJvcmRlcigpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYWxhcm1Cb3JkZXJHZnguY2xlYXIoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICAgIHRoaXMubGl2ZXMgLT0gMTtcbiAgICAgICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5TWlzaGFwKCk7XG4gICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwOCk7XG4gICAgICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICAgICAgdGhpcy5maW5pc2hCcm9hZGNhc3QoZmFsc2UpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBPVkVSVElNRV9EVVJBVElPTl9TRUM7XG4gICAgICAgICAgdGhpcy5tYXhUaW1lID0gT1ZFUlRJTUVfRFVSQVRJT05fU0VDO1xuICAgICAgICAgIHRoaXMuc2V0RmVlZGJhY2tCYW5uZXIoXG4gICAgICAgICAgICAnREVBRExJTkUgQlVaWkVSISAtMSBTaWduYWwgQmFyIFx1MjAxNCBPdmVydGltZSBjbG9jayBzdGFydGVkICgrMjhzKS4gV2lyZSBpdCBmYXN0IScsXG4gICAgICAgICAgICAnbWlzaGFwJ1xuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy51cGRhdGVIdWRUZXh0cygpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAnY2FsbScpIHtcbiAgICAgIC8vIEdlbnRsZSByaXNpbmcgY29mZmVlIHN0ZWFtIGFuaW1hdGlvbiBvbiBhbmNob3IgZGVza1xuICAgICAgdGhpcy5jYWxtU3RlYW1HZnguY2xlYXIoKTtcbiAgICAgIGNvbnN0IGF4ID0gdGhpcy5jYWxtQW5jaG9yLnggLSB0aGlzLmNhbG1BbmNob3IuZGlzcGxheVdpZHRoICogMC4yNTtcbiAgICAgIGNvbnN0IGF5ID0gdGhpcy5jYWxtQW5jaG9yLnkgKyB0aGlzLmNhbG1BbmNob3IuZGlzcGxheUhlaWdodCAqIDAuMDI7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgICBjb25zdCBwID0gKHRoaXMuZ2xvYmFsVGltZSAqIDAuNjUgKyBpIC8gMykgJSAxO1xuICAgICAgICB0aGlzLmNhbG1TdGVhbUdmeC5saW5lU3R5bGUoMi41LCAweGZlZjNjNywgKDEgLSBwKSAqIDAuNjUpO1xuICAgICAgICB0aGlzLmNhbG1TdGVhbUdmeC5zdHJva2VDaXJjbGUoYXggKyBNYXRoLnNpbih0aGlzLmdsb2JhbFRpbWUgKiAzICsgaSkgKiA1LCBheSAtIHAgKiAyNiwgMyArIHAgKiA1KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdMb3dUaW1lQm9yZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBwdWxzZSA9IDAuMjUgKyBNYXRoLmFicyhNYXRoLnNpbih0aGlzLmdsb2JhbFRpbWUgKiA5KSkgKiAwLjU1O1xuICAgIHRoaXMuYWxhcm1Cb3JkZXJHZnguY2xlYXIoKTtcbiAgICB0aGlzLmFsYXJtQm9yZGVyR2Z4LmxpbmVTdHlsZSgxMiwgMHhlZjQ0NDQsIHB1bHNlKTtcbiAgICB0aGlzLmFsYXJtQm9yZGVyR2Z4LnN0cm9rZVJlY3QoNiwgNiwgdyAtIDEyLCBoIC0gMTIpO1xuICAgIC8vIENvcm5lciByZWQgc3R1ZGlvIHdhcm5pbmcgbGFtcHNcbiAgICB0aGlzLmFsYXJtQm9yZGVyR2Z4LmZpbGxTdHlsZSgweGVmNDQ0NCwgcHVsc2UpO1xuICAgIHRoaXMuYWxhcm1Cb3JkZXJHZnguZmlsbENpcmNsZSgyMCwgMjAsIDcpO1xuICAgIHRoaXMuYWxhcm1Cb3JkZXJHZnguZmlsbENpcmNsZSh3IC0gMjAsIDIwLCA3KTtcbiAgICB0aGlzLmFsYXJtQm9yZGVyR2Z4LmZpbGxDaXJjbGUoMjAsIGggLSAyMCwgNyk7XG4gICAgdGhpcy5hbGFybUJvcmRlckdmeC5maWxsQ2lyY2xlKHcgLSAyMCwgaCAtIDIwLCA3KTtcbiAgfVxuXG4gIHB1YmxpYyBsYXlvdXQodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3aWR0aCA9IE1hdGgubWF4KDMyMCwgdyk7XG4gICAgY29uc3QgaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCBoKTtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gaGVpZ2h0ID4gd2lkdGggKiAxLjA1O1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IGhlaWdodCA8IDQ2MCB8fCB3aWR0aCA8IDc2MDtcblxuICAgIC8vIENvdmVyIGJhY2tncm91bmQgbmljZWx5XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHdpZHRoIC8gMiwgaGVpZ2h0IC8gMik7XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gdGhpcy5iZ0ltYWdlLndpZHRoLCBoZWlnaHQgLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0U2NhbGUoYmdTY2FsZSk7XG4gICAgdGhpcy5iZ0RpbW1lci5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNpemUod2lkdGgsIGhlaWdodCk7XG5cbiAgICAvLyAtLS0gUExBWSBMQVlFUiBMQVlPVVQgLS0tXG4gICAgY29uc3QgdG9wQmFySCA9IGlzQ29tcGFjdCA/IDQ4IDogNTY7XG4gICAgY29uc3QgbWFyZ2luID0gaXNDb21wYWN0ID8gMTAgOiAxODtcblxuICAgIHRoaXMuaHVkQmFyR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5odWRCYXJHZnguZmlsbFN0eWxlKDB4MGIxMjFjLCAwLjk0KTtcbiAgICB0aGlzLmh1ZEJhckdmeC5maWxsUmVjdCgwLCAwLCB3aWR0aCwgdG9wQmFySCk7XG4gICAgdGhpcy5odWRCYXJHZngubGluZVN0eWxlKDIsIDB4Yzg4YTU1LCAwLjg1KTtcbiAgICB0aGlzLmh1ZEJhckdmeC5saW5lQmV0d2VlbigwLCB0b3BCYXJILCB3aWR0aCwgdG9wQmFySCk7XG5cbiAgICAvLyBLZWVwIHRvcC1sZWZ0IGNsZWFyIG9mIGhvc3QgUGxheSBtZW51IG9uIHBob25lcyAoZXh0cmEgbGVmdCBpbnNldClcbiAgICBjb25zdCBsZWZ0U2FmZSA9IHdpZHRoIDwgOTAwID8gNTQgOiAxODtcbiAgICBjb25zdCBjeSA9IHRvcEJhckggLyAyO1xuXG4gICAgdGhpcy5vbkFpckRvdC5zZXRQb3NpdGlvbihsZWZ0U2FmZSArIDYsIGN5KTtcbiAgICB0aGlzLm9uQWlyTGFiZWxcbiAgICAgIC5zZXRQb3NpdGlvbihsZWZ0U2FmZSArIDE4LCBjeSlcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTNweCcgOiAnMTVweCcpO1xuICAgIHRoaXMucHJvZ3Jlc3NUZXh0XG4gICAgICAuc2V0UG9zaXRpb24obGVmdFNhZmUgKyAoaXNDb21wYWN0ID8gNzYgOiA5MiksIGN5KVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxM3B4JyA6ICcxNXB4Jyk7XG5cbiAgICAvLyBDZW50ZXIgY2xvY2sgJiBzaWduYWxcbiAgICBjb25zdCBjbG9ja1ggPSB3aWR0aCAqIDAuNTtcbiAgICB0aGlzLmNsb2NrQmcuY2xlYXIoKTtcbiAgICB0aGlzLmNsb2NrQmcuZmlsbFN0eWxlKDB4MWUyOTNiLCAxKTtcbiAgICB0aGlzLmNsb2NrQmcuZmlsbFJvdW5kZWRSZWN0KGNsb2NrWCAtIDQ2LCBjeSAtIDE3LCA5MiwgMzQsIDgpO1xuICAgIHRoaXMuY2xvY2tCZy5saW5lU3R5bGUoMS41LCAweDM4YmRmOCwgMC43KTtcbiAgICB0aGlzLmNsb2NrQmcuc3Ryb2tlUm91bmRlZFJlY3QoY2xvY2tYIC0gNDYsIGN5IC0gMTcsIDkyLCAzNCwgOCk7XG4gICAgdGhpcy5jbG9ja1RleHQuc2V0UG9zaXRpb24oY2xvY2tYLCBjeSkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzE3cHgnIDogJzIwcHgnKTtcblxuICAgIHRoaXMubGl2ZXNUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oY2xvY2tYICsgKGlzQ29tcGFjdCA/IDk2IDogMTIwKSwgY3kpXG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEycHgnIDogJzE0cHgnKVxuICAgICAgLnNldFZpc2libGUod2lkdGggPj0gNjAwKTtcblxuICAgIC8vIFJpZ2h0IHNjb3JlLCBzdHJlYWssIG11dGVcbiAgICBjb25zdCBtdXRlVyA9IDY2O1xuICAgIGNvbnN0IG11dGVYID0gd2lkdGggLSBtYXJnaW4gLSBtdXRlVyAvIDI7XG4gICAgdGhpcy5tdXRlQnRuQmcuY2xlYXIoKTtcbiAgICB0aGlzLm11dGVCdG5CZy5maWxsU3R5bGUoMHgxZTI5M2IsIDEpO1xuICAgIHRoaXMubXV0ZUJ0bkJnLmZpbGxSb3VuZGVkUmVjdChtdXRlWCAtIG11dGVXIC8gMiwgY3kgLSAxNiwgbXV0ZVcsIDMyLCA3KTtcbiAgICB0aGlzLm11dGVCdG5CZy5saW5lU3R5bGUoMS41LCAweDY0NzQ4YiwgMC45KTtcbiAgICB0aGlzLm11dGVCdG5CZy5zdHJva2VSb3VuZGVkUmVjdChtdXRlWCAtIG11dGVXIC8gMiwgY3kgLSAxNiwgbXV0ZVcsIDMyLCA3KTtcbiAgICB0aGlzLm11dGVCdG5UZXh0LnNldFBvc2l0aW9uKG11dGVYLCBjeSk7XG4gICAgdGhpcy5tdXRlSGl0Wm9uZS5zZXRQb3NpdGlvbihtdXRlWCwgY3kpLnNldFNpemUoTWF0aC5tYXgoNDQsIG11dGVXKSwgNDQpO1xuXG4gICAgdGhpcy5zY29yZVRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihtdXRlWCAtIG11dGVXIC8gMiAtIDEyLCBpc0NvbXBhY3QgPyBjeSAtIDggOiBjeSAtIDkpXG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEzcHgnIDogJzE1cHgnKTtcbiAgICB0aGlzLnN0cmVha1RleHRcbiAgICAgIC5zZXRQb3NpdGlvbihtdXRlWCAtIG11dGVXIC8gMiAtIDEyLCBpc0NvbXBhY3QgPyBjeSArIDkgOiBjeSArIDEwKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMXB4JyA6ICcxM3B4Jyk7XG5cbiAgICAvLyBTZW50ZW5jZSBiYW5uZXIgZGlyZWN0bHkgYmVsb3cgdG9wIGJhclxuICAgIGNvbnN0IHNlbnRXID0gTWF0aC5taW4od2lkdGggLSBtYXJnaW4gKiAyLCAxMDgwKTtcbiAgICBjb25zdCBzZW50SCA9IGlzQ29tcGFjdCA/IDUwIDogNjI7XG4gICAgY29uc3Qgc2VudFkgPSB0b3BCYXJIICsgbWFyZ2luICogMC43ICsgc2VudEggLyAyO1xuICAgIHRoaXMuc2VudGVuY2VDYXJkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5zZW50ZW5jZUNhcmRHZnguZmlsbFN0eWxlKDB4MGYxNzJhLCAwLjk0KTtcbiAgICB0aGlzLnNlbnRlbmNlQ2FyZEdmeC5maWxsUm91bmRlZFJlY3Qod2lkdGggLyAyIC0gc2VudFcgLyAyLCBzZW50WSAtIHNlbnRIIC8gMiwgc2VudFcsIHNlbnRILCAxMik7XG4gICAgdGhpcy5zZW50ZW5jZUNhcmRHZngubGluZVN0eWxlKDIsIDB4MzhiZGY4LCAwLjc1KTtcbiAgICB0aGlzLnNlbnRlbmNlQ2FyZEdmeC5zdHJva2VSb3VuZGVkUmVjdCh3aWR0aCAvIDIgLSBzZW50VyAvIDIsIHNlbnRZIC0gc2VudEggLyAyLCBzZW50Vywgc2VudEgsIDEyKTtcbiAgICB0aGlzLnNlbnRlbmNlVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHdpZHRoIC8gMiwgc2VudFkpXG4gICAgICAuc2V0U3R5bGUoe1xuICAgICAgICBmb250U2l6ZTogYCR7aXNDb21wYWN0ID8gMTUgOiAyMH1weGAsXG4gICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiBzZW50VyAtIDI4IH1cbiAgICAgIH0pO1xuXG4gICAgLy8gQm90dG9tIGZlZWRiYWNrIGJhbm5lclxuICAgIGNvbnN0IGZiVyA9IE1hdGgubWluKHdpZHRoIC0gbWFyZ2luICogMiwgMTA4MCk7XG4gICAgY29uc3QgZmJIID0gaXNDb21wYWN0ID8gNDIgOiA0ODtcbiAgICBjb25zdCBmYlkgPSBoZWlnaHQgLSBtYXJnaW4gKiAwLjcgLSBmYkggLyAyO1xuICAgIHRoaXMuZmVlZGJhY2tSZWN0ID0geyB4OiB3aWR0aCAvIDIsIHk6IGZiWSwgdzogZmJXLCBoOiBmYkggfTtcbiAgICB0aGlzLnJlZHJhd0ZlZWRiYWNrQmFubmVyKHRoaXMuZmVlZGJhY2tUb25lKTtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHdpZHRoIC8gMiwgZmJZKVxuICAgICAgLnNldFN0eWxlKHtcbiAgICAgICAgZm9udFNpemU6IGAke2lzQ29tcGFjdCA/IDEzIDogMTV9cHhgLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogZmJXIC0gMjQgfVxuICAgICAgfSk7XG5cbiAgICAvLyBXb3Jrc3BhY2UgYXJlYSBiZXR3ZWVuIHNlbnRlbmNlIGJhbm5lciBhbmQgZmVlZGJhY2sgYmFubmVyXG4gICAgY29uc3Qgd29ya1RvcCA9IHNlbnRZICsgc2VudEggLyAyICsgKGlzQ29tcGFjdCA/IDEwIDogMTQpO1xuICAgIGNvbnN0IHdvcmtCb3QgPSBmYlkgLSBmYkggLyAyIC0gKGlzQ29tcGFjdCA/IDEwIDogMTQpO1xuICAgIGNvbnN0IHdvcmtIID0gTWF0aC5tYXgoMTcwLCB3b3JrQm90IC0gd29ya1RvcCk7XG4gICAgY29uc3Qgd29ya0N5ID0gKHdvcmtUb3AgKyB3b3JrQm90KSAvIDI7XG4gICAgY29uc3Qgd29ya1cgPSBNYXRoLm1pbih3aWR0aCAtIG1hcmdpbiAqIDIsIDExMDApO1xuXG4gICAgaWYgKGlzUG9ydHJhaXQpIHtcbiAgICAgIGNvbnN0IG1vbkggPSBNYXRoLnJvdW5kKHdvcmtIICogMC40NCk7XG4gICAgICBjb25zdCBzd0ggPSBNYXRoLnJvdW5kKHdvcmtIICogMC41Mik7XG4gICAgICB0aGlzLnN0dWRpb01vbml0b3Iuc2V0UG9zaXRpb24od2lkdGggLyAyLCB3b3JrVG9wICsgbW9uSCAvIDIpO1xuICAgICAgdGhpcy5zdHVkaW9Nb25pdG9yLnNldE1vbml0b3JTaXplKHdvcmtXLCBtb25IKTtcbiAgICAgIHRoaXMuc3dpdGNoYm9hcmQuc2V0UG9zaXRpb24od2lkdGggLyAyLCB3b3JrQm90IC0gc3dIIC8gMik7XG4gICAgICB0aGlzLnN3aXRjaGJvYXJkLnNldFBhbmVsU2l6ZSh3b3JrVywgc3dIKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZ2FwID0gaXNDb21wYWN0ID8gMTQgOiAyMjtcbiAgICAgIGNvbnN0IG1vblcgPSBNYXRoLnJvdW5kKCh3b3JrVyAtIGdhcCkgKiAwLjQ2KTtcbiAgICAgIGNvbnN0IHN3VyA9IE1hdGgucm91bmQoKHdvcmtXIC0gZ2FwKSAqIDAuNTQpO1xuICAgICAgY29uc3QgbGVmdFggPSB3aWR0aCAvIDIgLSB3b3JrVyAvIDI7XG4gICAgICB0aGlzLnN0dWRpb01vbml0b3Iuc2V0UG9zaXRpb24obGVmdFggKyBtb25XIC8gMiwgd29ya0N5KTtcbiAgICAgIHRoaXMuc3R1ZGlvTW9uaXRvci5zZXRNb25pdG9yU2l6ZShtb25XLCB3b3JrSCk7XG4gICAgICB0aGlzLnN3aXRjaGJvYXJkLnNldFBvc2l0aW9uKGxlZnRYICsgbW9uVyArIGdhcCArIHN3VyAvIDIsIHdvcmtDeSk7XG4gICAgICB0aGlzLnN3aXRjaGJvYXJkLnNldFBhbmVsU2l6ZShzd1csIHdvcmtIKTtcbiAgICB9XG5cbiAgICAvLyAtLS0gVElUTEUgTEFZRVIgTEFZT1VUIC0tLVxuICAgIGNvbnN0IHRDYXJkVyA9IE1hdGgubWluKHdpZHRoIC0gMjgsIDcyMCk7XG4gICAgY29uc3QgdENhcmRIID0gTWF0aC5taW4oaGVpZ2h0IC0gMjQsIGlzQ29tcGFjdCA/IDM0MCA6IDQ3MCk7XG4gICAgY29uc3QgY3ggPSB3aWR0aCAvIDI7XG4gICAgY29uc3QgY3lNaWQgPSBoZWlnaHQgLyAyO1xuXG4gICAgdGhpcy50aXRsZUNhcmRHZnguY2xlYXIoKTtcbiAgICB0aGlzLnRpdGxlQ2FyZEdmeC5maWxsU3R5bGUoMHgwYjEyMWMsIDAuOTMpO1xuICAgIHRoaXMudGl0bGVDYXJkR2Z4LmZpbGxSb3VuZGVkUmVjdChjeCAtIHRDYXJkVyAvIDIsIGN5TWlkIC0gdENhcmRIIC8gMiwgdENhcmRXLCB0Q2FyZEgsIDIwKTtcbiAgICB0aGlzLnRpdGxlQ2FyZEdmeC5saW5lU3R5bGUoMywgMHhjODhhNTUsIDAuOTUpO1xuICAgIHRoaXMudGl0bGVDYXJkR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gdENhcmRXIC8gMiwgY3lNaWQgLSB0Q2FyZEggLyAyLCB0Q2FyZFcsIHRDYXJkSCwgMjApO1xuXG4gICAgY29uc3QgYW5jaG9yU2NhbGUgPSBpc0NvbXBhY3QgPyAwLjI1IDogMC4zNjtcbiAgICB0aGlzLnRpdGxlQW5jaG9yLnNldFNjYWxlKGFuY2hvclNjYWxlKS5zZXRQb3NpdGlvbihjeCwgY3lNaWQgLSB0Q2FyZEggKiAwLjI0KTtcbiAgICB0aGlzLnRpdGxlQmFkZ2VcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3lNaWQgLSB0Q2FyZEggKiAwLjQ0KVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMXB4JyA6ICcxNHB4Jyk7XG4gICAgdGhpcy50aXRsZUhlYWRpbmdcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3lNaWQgKyB0Q2FyZEggKiAwLjA1KVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcyNnB4JyA6ICczOHB4JylcbiAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKHRDYXJkVyAtIDM2KTtcbiAgICB0aGlzLnRpdGxlU3ViXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5TWlkICsgdENhcmRIICogMC4xOSlcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTNweCcgOiAnMTZweCcpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aCh0Q2FyZFcgLSA1Nik7XG4gICAgdGhpcy50aXRsZUJlc3RUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5TWlkICsgdENhcmRIICogMC4zKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4Jyk7XG5cbiAgICBjb25zdCBidG5XID0gMjQ4O1xuICAgIGNvbnN0IGJ0bkggPSBpc0NvbXBhY3QgPyA0NiA6IDU0O1xuICAgIGNvbnN0IHN0YXJ0QnRuWSA9IGN5TWlkICsgdENhcmRIICogMC40MTtcbiAgICB0aGlzLmRyYXdQcmltYXJ5QnV0dG9uKHRoaXMuc3RhcnRCdG5HZngsIGN4LCBzdGFydEJ0blksIGJ0blcsIGJ0bkgsIDB4ZmJiZjI0LCAweGZlZjNjNyk7XG4gICAgdGhpcy5zdGFydEJ0blRleHQuc2V0UG9zaXRpb24oY3gsIHN0YXJ0QnRuWSkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzE4cHgnIDogJzIxcHgnKTtcbiAgICB0aGlzLnN0YXJ0QnRuWm9uZS5zZXRQb3NpdGlvbihjeCwgc3RhcnRCdG5ZKS5zZXRTaXplKGJ0blcsIE1hdGgubWF4KDQ0LCBidG5IKSk7XG5cbiAgICAvLyAtLS0gQ0FMTSBBTkNIT1IgUEFVU0UgTEFZRVIgTEFZT1VUIC0tLVxuICAgIGNvbnN0IGNDYXJkVyA9IE1hdGgubWluKHdpZHRoIC0gMjgsIDcyMCk7XG4gICAgY29uc3QgY0NhcmRIID0gTWF0aC5taW4oaGVpZ2h0IC0gMjQsIGlzQ29tcGFjdCA/IDM0OCA6IDQ5MCk7XG4gICAgdGhpcy5jYWxtQ2FyZEdmeC5jbGVhcigpO1xuICAgIHRoaXMuY2FsbUNhcmRHZnguZmlsbFN0eWxlKDB4MGYxYTI5LCAwLjk1KTtcbiAgICB0aGlzLmNhbG1DYXJkR2Z4LmZpbGxSb3VuZGVkUmVjdChjeCAtIGNDYXJkVyAvIDIsIGN5TWlkIC0gY0NhcmRIIC8gMiwgY0NhcmRXLCBjQ2FyZEgsIDIwKTtcbiAgICB0aGlzLmNhbG1DYXJkR2Z4LmxpbmVTdHlsZSgzLCAweGZiYmYyNCwgMC45NSk7XG4gICAgdGhpcy5jYWxtQ2FyZEdmeC5zdHJva2VSb3VuZGVkUmVjdChjeCAtIGNDYXJkVyAvIDIsIGN5TWlkIC0gY0NhcmRIIC8gMiwgY0NhcmRXLCBjQ2FyZEgsIDIwKTtcblxuICAgIHRoaXMuY2FsbUhlYWRpbmdcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3lNaWQgLSBjQ2FyZEggKiAwLjQxKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcyMHB4JyA6ICcyNnB4JylcbiAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGNDYXJkVyAtIDM2KTtcbiAgICB0aGlzLmNhbG1TdWIuc2V0UG9zaXRpb24oY3gsIGN5TWlkIC0gY0NhcmRIICogMC4zMykuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEzcHgnIDogJzE1cHgnKTtcbiAgICB0aGlzLmNhbG1BbmNob3Iuc2V0U2NhbGUoaXNDb21wYWN0ID8gMC4yNSA6IDAuMzgpLnNldFBvc2l0aW9uKGN4LCBjeU1pZCAtIGNDYXJkSCAqIDAuMTMpO1xuICAgIHRoaXMuY2FsbVRpcFRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihjeCwgY3lNaWQgKyBjQ2FyZEggKiAwLjExKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxM3B4JyA6ICcxNnB4JylcbiAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGNDYXJkVyAtIDYwKTtcbiAgICB0aGlzLmNhbG1FeGFtcGxlVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeU1pZCArIGNDYXJkSCAqIDAuMjIpXG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzEycHgnIDogJzE0cHgnKVxuICAgICAgLnNldFdvcmRXcmFwV2lkdGgoY0NhcmRXIC0gNjApO1xuICAgIHRoaXMuY2FsbVN0YXRzVGV4dC5zZXRQb3NpdGlvbihjeCwgY3lNaWQgKyBjQ2FyZEggKiAwLjMpLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4Jyk7XG5cbiAgICBjb25zdCBuZXh0QnRuWSA9IGN5TWlkICsgY0NhcmRIICogMC40MTtcbiAgICB0aGlzLmRyYXdQcmltYXJ5QnV0dG9uKHRoaXMubmV4dEJ0bkdmeCwgY3gsIG5leHRCdG5ZLCAyMzYsIGJ0bkgsIDB4MzRkMzk5LCAweGQxZmFlNSk7XG4gICAgdGhpcy5uZXh0QnRuVGV4dC5zZXRQb3NpdGlvbihjeCwgbmV4dEJ0blkpLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxN3B4JyA6ICcyMHB4Jyk7XG4gICAgdGhpcy5uZXh0QnRuWm9uZS5zZXRQb3NpdGlvbihjeCwgbmV4dEJ0blkpLnNldFNpemUoMjM2LCBNYXRoLm1heCg0NCwgYnRuSCkpO1xuXG4gICAgLy8gLS0tIEdBTUUgT1ZFUiAvIFNVTU1BUlkgTEFZRVIgTEFZT1VUIC0tLVxuICAgIGNvbnN0IG9DYXJkVyA9IE1hdGgubWluKHdpZHRoIC0gMjgsIDYyMCk7XG4gICAgY29uc3Qgb0NhcmRIID0gTWF0aC5taW4oaGVpZ2h0IC0gMjQsIGlzQ29tcGFjdCA/IDMyMCA6IDQwMCk7XG4gICAgdGhpcy5vdmVyQ2FyZEdmeC5jbGVhcigpO1xuICAgIHRoaXMub3ZlckNhcmRHZnguZmlsbFN0eWxlKDB4MGIxMjFjLCAwLjk1KTtcbiAgICB0aGlzLm92ZXJDYXJkR2Z4LmZpbGxSb3VuZGVkUmVjdChjeCAtIG9DYXJkVyAvIDIsIGN5TWlkIC0gb0NhcmRIIC8gMiwgb0NhcmRXLCBvQ2FyZEgsIDIwKTtcbiAgICB0aGlzLm92ZXJDYXJkR2Z4LmxpbmVTdHlsZSgzLCAweDM4YmRmOCwgMC45NSk7XG4gICAgdGhpcy5vdmVyQ2FyZEdmeC5zdHJva2VSb3VuZGVkUmVjdChjeCAtIG9DYXJkVyAvIDIsIGN5TWlkIC0gb0NhcmRIIC8gMiwgb0NhcmRXLCBvQ2FyZEgsIDIwKTtcblxuICAgIHRoaXMub3ZlckhlYWRpbmcuc2V0UG9zaXRpb24oY3gsIGN5TWlkIC0gb0NhcmRIICogMC4zNCkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzI2cHgnIDogJzM0cHgnKTtcbiAgICB0aGlzLm92ZXJHcmFkZVRleHQuc2V0UG9zaXRpb24oY3gsIGN5TWlkIC0gb0NhcmRIICogMC4xOCkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzE4cHgnIDogJzIycHgnKTtcbiAgICB0aGlzLm92ZXJTdGF0c1RleHQuc2V0UG9zaXRpb24oY3gsIGN5TWlkICsgb0NhcmRIICogMC4wNCkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzE1cHgnIDogJzE4cHgnKTtcbiAgICB0aGlzLm92ZXJCZXN0VGV4dC5zZXRQb3NpdGlvbihjeCwgY3lNaWQgKyBvQ2FyZEggKiAwLjI0KS5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcpO1xuXG4gICAgY29uc3QgcmVwQnRuWSA9IGN5TWlkICsgb0NhcmRIICogMC4zODtcbiAgICB0aGlzLmRyYXdQcmltYXJ5QnV0dG9uKHRoaXMucmVwbGF5QnRuR2Z4LCBjeCwgcmVwQnRuWSwgMjQwLCBidG5ILCAweGZiYmYyNCwgMHhmZWYzYzcpO1xuICAgIHRoaXMucmVwbGF5QnRuVGV4dC5zZXRQb3NpdGlvbihjeCwgcmVwQnRuWSkuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gJzE4cHgnIDogJzIwcHgnKTtcbiAgICB0aGlzLnJlcGxheUJ0blpvbmUuc2V0UG9zaXRpb24oY3gsIHJlcEJ0blkpLnNldFNpemUoMjQwLCBNYXRoLm1heCg0NCwgYnRuSCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UHJpbWFyeUJ1dHRvbihcbiAgICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHc6IG51bWJlcixcbiAgICBoOiBudW1iZXIsXG4gICAgZmlsbDogbnVtYmVyLFxuICAgIGhpZ2hsaWdodDogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGdmeC5jbGVhcigpO1xuICAgIGdmeC5maWxsU3R5bGUoZmlsbCwgMSk7XG4gICAgZ2Z4LmZpbGxSb3VuZGVkUmVjdCh4IC0gdyAvIDIsIHkgLSBoIC8gMiwgdywgaCwgMTIpO1xuICAgIGdmeC5saW5lU3R5bGUoMi41LCBoaWdobGlnaHQsIDAuOTUpO1xuICAgIGdmeC5zdHJva2VSb3VuZGVkUmVjdCh4IC0gdyAvIDIsIHkgLSBoIC8gMiwgdywgaCwgMTIpO1xuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBkID0gdGhpcy5nZXRDdXJyZW50RGlzcGF0Y2goKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbk1vZGUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIGRpc3BhdGNoSW5kZXg6IHRoaXMuZGlzcGF0Y2hJbmRleCxcbiAgICAgIHRvdGFsRGlzcGF0Y2hlczogRElTUEFUQ0hFUy5sZW5ndGgsXG4gICAgICBjb3JyZWN0Q291bnQ6IHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgYXR0ZW1wdHNDb3VudDogdGhpcy5hdHRlbXB0c0NvdW50LFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiAxMDApIC8gMTAwLFxuICAgICAgbWF4VGltZTogdGhpcy5tYXhUaW1lLFxuICAgICAgbG93VGltZUFsZXJ0OiB0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJyAmJiB0aGlzLnRpbWVSZW1haW5pbmcgPD0gTE9XX1RJTUVfVEhSRVNIT0xELFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8/LmlzTXV0ZWQoKSA/PyBmYWxzZSxcbiAgICAgIGFjdGl2ZURpc3BhdGNoSWQ6IGQ/LmlkID8/IG51bGwsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgc2VsZWN0ZWRWZXJiOiBkPy5iYXNlVmVyYiA/PyAnJyxcbiAgICAgICAgbGFzdFdpcmVkUGFydGljbGU6IHRoaXMubGFzdFdpcmVkUGFydGljbGUsXG4gICAgICAgIGluTWlzaGFwOiB0aGlzLmluTWlzaGFwXG4gICAgICB9XG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9uZXdzcm9vbS5tcDMnLFxuICBwbHVnOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbHVnLndhdicsXG4gIHNlbGVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfc2VsZWN0LndhdicsXG4gIGNvcnJlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2NvcnJlY3Qud2F2JyxcbiAgbWlzaGFwOiAnYXNzZXRzL2F1ZGlvL3NmeF9taXNoYXAud2F2JyxcbiAgYWxhcm06ICdhc3NldHMvYXVkaW8vc2Z4X2FsYXJtLndhdicsXG4gIGNhbG06ICdhc3NldHMvYXVkaW8vc2Z4X2NhbG0ud2F2JyxcbiAgZmFuZmFyZTogJ2Fzc2V0cy9hdWRpby9zZnhfZmFuZmFyZS53YXYnXG59O1xuXG5leHBvcnQgY2xhc3MgTmV3c3Jvb21BdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIG5vcm1hbEJnbVZvbCA9IDAuMjg7XG4gIHByaXZhdGUgY2FsbUJnbVZvbCA9IDAuMTE7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IHRoaXMubm9ybWFsQmdtVm9sLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdudnNfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoU0ZYX1RSQUNLUyk7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgbG9hZCBlcnJvcnMgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IHRoaXMubm9ybWFsQmdtVm9sLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMucHJlbG9hZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IHRoaXMubm9ybWFsQmdtVm9sLCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldENhbG1EdWNrKGlzQ2FsbTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubWdyLnNldEJnbVZvbHVtZShpc0NhbG0gPyB0aGlzLmNhbG1CZ21Wb2wgOiB0aGlzLm5vcm1hbEJnbVZvbCk7XG4gIH1cblxuICBwdWJsaWMgcGxheVBsdWcoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgncGx1ZycsIHsgdm9sdW1lOiAwLjg1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNlbGVjdCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdzZWxlY3QnLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDb3JyZWN0KCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2NvcnJlY3QnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5TWlzaGFwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ21pc2hhcCcsIHsgdm9sdW1lOiAwLjkgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFsYXJtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2FsYXJtJywgeyB2b2x1bWU6IDAuNjUsIG1pbkdhcE1zOiAzMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNhbG0oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnY2FsbScsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlGYW5mYXJlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2ZhbmZhcmUnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUgeyBBbmltTW90aW9uU3R5bGUsIFByb3BLZXksIFJlcG9ydGVyUG9zZSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFByb3BUZXh0dXJlSW5mbyB7XG4gIGtleTogJ3Byb3BzX2EnIHwgJ3Byb3BzX2InO1xuICBmcmFtZTogbnVtYmVyO1xuICBiYXNlU2NhbGU6IG51bWJlcjtcbn1cblxuY29uc3QgUFJPUF9NQVA6IFJlY29yZDxQcm9wS2V5LCBQcm9wVGV4dHVyZUluZm8+ID0ge1xuICBtaWM6IHsga2V5OiAncHJvcHNfYScsIGZyYW1lOiAwLCBiYXNlU2NhbGU6IDAuNDIgfSxcbiAgZm9sZGVyOiB7IGtleTogJ3Byb3BzX2EnLCBmcmFtZTogMSwgYmFzZVNjYWxlOiAwLjQyIH0sXG4gIGNhbGVuZGFyOiB7IGtleTogJ3Byb3BzX2EnLCBmcmFtZTogMiwgYmFzZVNjYWxlOiAwLjQyIH0sXG4gIGV4dGluZ3Vpc2hlcjogeyBrZXk6ICdwcm9wc19hJywgZnJhbWU6IDMsIGJhc2VTY2FsZTogMC40MiB9LFxuICBtYWduaWZpZXI6IHsga2V5OiAncHJvcHNfYicsIGZyYW1lOiAwLCBiYXNlU2NhbGU6IDAuMjIgfSxcbiAgcnVsZWJvb2s6IHsga2V5OiAncHJvcHNfYicsIGZyYW1lOiAxLCBiYXNlU2NhbGU6IDAuMjIgfSxcbiAgbWVnYXBob25lOiB7IGtleTogJ3Byb3BzX2InLCBmcmFtZTogMiwgYmFzZVNjYWxlOiAwLjIyIH0sXG4gIHBob25lOiB7IGtleTogJ3Byb3BzX2InLCBmcmFtZTogMywgYmFzZVNjYWxlOiAwLjIyIH1cbn07XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9Nb25pdG9yIGV4dGVuZHMgUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lciB7XG4gIHByaXZhdGUgYmdHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdGFnZUdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc2NhbmxpbmVHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByZXBvcnRlcjogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBwcm9wTWFpbjogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBwcm9wRXh0cmE6IFBoYXNlci5HYW1lT2JqZWN0cy5TcHJpdGU7XG4gIHByaXZhdGUgZGVza1RhZ0JnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZGVza1RhZ1RleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0YXR1c0JhZGdlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdGF0dXNCYWRnZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHNwZWVjaEJ1YmJsZUJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3BlZWNoVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY3VlQmFyQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjdWVUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIG1vbml0b3JXID0gNDIwO1xuICBwcml2YXRlIG1vbml0b3JIID0gMjYwO1xuICBwcml2YXRlIGFjdGl2ZVN0eWxlOiBBbmltTW90aW9uU3R5bGUgPSAncmVmdXNlX3F1aXQnO1xuICBwcml2YXRlIGlzTWlzaGFwTW9kZSA9IGZhbHNlO1xuICBwcml2YXRlIGlzU3VjY2Vzc01vZGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhbmltVGltZSA9IDA7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IFBoYXNlci5TY2VuZSwgeDogbnVtYmVyLCB5OiBudW1iZXIpIHtcbiAgICBzdXBlcihzY2VuZSwgeCwgeSk7XG5cbiAgICB0aGlzLmJnR2Z4ID0gc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5zdGFnZUdmeCA9IHNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuZnhHZnggPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnNjYW5saW5lR2Z4ID0gc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLnJlcG9ydGVyID0gc2NlbmUuYWRkLnNwcml0ZSgwLCAxMiwgJ3JlcG9ydGVyJywgMCk7XG4gICAgdGhpcy5wcm9wTWFpbiA9IHNjZW5lLmFkZC5zcHJpdGUoNjUsIDE4LCAncHJvcHNfYScsIDApO1xuICAgIHRoaXMucHJvcEV4dHJhID0gc2NlbmUuYWRkLnNwcml0ZSgtNzAsIDIwLCAncHJvcHNfYScsIDEpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5kZXNrVGFnQmcgPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmRlc2tUYWdUZXh0ID0gc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnVE9LWU8gREVTSycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgY29sb3I6ICcjZmVmM2M3J1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgIHRoaXMuc3RhdHVzQmFkZ2VCZyA9IHNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuc3RhdHVzQmFkZ2VUZXh0ID0gc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnTElWRSBCUklFRicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KTtcblxuICAgIHRoaXMuc3BlZWNoQnViYmxlQmcgPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnNwZWVjaFRleHQgPSBzY2VuZS5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnIzBmMTcyYScsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuY3VlQmFyQmcgPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmN1ZVRleHQgPSBzY2VuZS5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnI2UyZThmMCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuYWRkKFtcbiAgICAgIHRoaXMuYmdHZngsXG4gICAgICB0aGlzLnN0YWdlR2Z4LFxuICAgICAgdGhpcy5yZXBvcnRlcixcbiAgICAgIHRoaXMucHJvcE1haW4sXG4gICAgICB0aGlzLnByb3BFeHRyYSxcbiAgICAgIHRoaXMuZnhHZngsXG4gICAgICB0aGlzLnNwZWVjaEJ1YmJsZUJnLFxuICAgICAgdGhpcy5zcGVlY2hUZXh0LFxuICAgICAgdGhpcy5zY2FubGluZUdmeCxcbiAgICAgIHRoaXMuZGVza1RhZ0JnLFxuICAgICAgdGhpcy5kZXNrVGFnVGV4dCxcbiAgICAgIHRoaXMuc3RhdHVzQmFkZ2VCZyxcbiAgICAgIHRoaXMuc3RhdHVzQmFkZ2VUZXh0LFxuICAgICAgdGhpcy5jdWVCYXJCZyxcbiAgICAgIHRoaXMuY3VlVGV4dFxuICAgIF0pO1xuICB9XG5cbiAgcHVibGljIHNldE1vbml0b3JTaXplKHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5tb25pdG9yVyA9IE1hdGgubWF4KDI2MCwgTWF0aC5yb3VuZCh3KSk7XG4gICAgdGhpcy5tb25pdG9ySCA9IE1hdGgubWF4KDE3MCwgTWF0aC5yb3VuZChoKSk7XG4gICAgdGhpcy5yZWRyYXdGcmFtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdGcmFtZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5tb25pdG9yVztcbiAgICBjb25zdCBoID0gdGhpcy5tb25pdG9ySDtcbiAgICBjb25zdCBodyA9IHcgLyAyO1xuICAgIGNvbnN0IGhoID0gaCAvIDI7XG5cbiAgICB0aGlzLmJnR2Z4LmNsZWFyKCk7XG4gICAgLy8gT3V0ZXIgYnJ1c2hlZCBjb3BwZXIgJiBkYXJrIHNsYXRlIG1vbml0b3IgYmV6ZWxcbiAgICB0aGlzLmJnR2Z4LmZpbGxTdHlsZSgweDBiMTIxYywgMC45Nik7XG4gICAgdGhpcy5iZ0dmeC5maWxsUm91bmRlZFJlY3QoLWh3IC0gOCwgLWhoIC0gOCwgdyArIDE2LCBoICsgMTYsIDE2KTtcbiAgICB0aGlzLmJnR2Z4LmxpbmVTdHlsZSgzLCB0aGlzLmlzTWlzaGFwTW9kZSA/IDB4Zjk3MzE2IDogdGhpcy5pc1N1Y2Nlc3NNb2RlID8gMHgxMGI5ODEgOiAweGM4OGE1NSwgMSk7XG4gICAgdGhpcy5iZ0dmeC5zdHJva2VSb3VuZGVkUmVjdCgtaHcgLSA4LCAtaGggLSA4LCB3ICsgMTYsIGggKyAxNiwgMTYpO1xuXG4gICAgLy8gSW5uZXIgc2NyZWVuIGJhY2tkcm9wXG4gICAgdGhpcy5zdGFnZUdmeC5jbGVhcigpO1xuICAgIGNvbnN0IGJnVG9wID0gdGhpcy5pc01pc2hhcE1vZGUgPyAweDNiMTgxOCA6IHRoaXMuaXNTdWNjZXNzTW9kZSA/IDB4MTAzMzI5IDogMHgxNzJiNDI7XG4gICAgY29uc3QgYmdCb3QgPSB0aGlzLmlzTWlzaGFwTW9kZSA/IDB4MjQxMDE2IDogdGhpcy5pc1N1Y2Nlc3NNb2RlID8gMHgwYjIyMWUgOiAweDBmMWQyZTtcbiAgICB0aGlzLnN0YWdlR2Z4LmZpbGxHcmFkaWVudFN0eWxlKGJnVG9wLCBiZ1RvcCwgYmdCb3QsIGJnQm90LCAxKTtcbiAgICB0aGlzLnN0YWdlR2Z4LmZpbGxSb3VuZGVkUmVjdCgtaHcsIC1oaCwgdywgaCwgMTApO1xuXG4gICAgLy8gU3VidGxlIG5ld3Nyb29tIGJhY2tkcm9wIGdyaWQgbGluZXNcbiAgICB0aGlzLnN0YWdlR2Z4LmxpbmVTdHlsZSgxLCB0aGlzLmlzTWlzaGFwTW9kZSA/IDB4ZmI5MjNjIDogMHgzOGJkZjgsIDAuMTQpO1xuICAgIGZvciAobGV0IGd4ID0gLWh3ICsgMjQ7IGd4IDwgaHc7IGd4ICs9IDMyKSB7XG4gICAgICB0aGlzLnN0YWdlR2Z4LmxpbmVCZXR3ZWVuKGd4LCAtaGggKyAzMCwgZ3gsIGhoIC0gMzIpO1xuICAgIH1cbiAgICBmb3IgKGxldCBneSA9IC1oaCArIDM2OyBneSA8IGhoIC0gMzA7IGd5ICs9IDI4KSB7XG4gICAgICB0aGlzLnN0YWdlR2Z4LmxpbmVCZXR3ZWVuKC1odyArIDgsIGd5LCBodyAtIDgsIGd5KTtcbiAgICB9XG5cbiAgICAvLyBTdHVkaW8gZmxvb3IgLyBuZXdzZGVzayBsZWRnZSBpbnNpZGUgbW9uaXRvclxuICAgIGNvbnN0IGN1ZUggPSBNYXRoLm1heCgzNiwgTWF0aC5yb3VuZChoICogMC4xNDUpKTtcbiAgICBjb25zdCBsZWRnZVkgPSBoaCAtIGN1ZUggLSAyMjtcbiAgICB0aGlzLnN0YWdlR2Z4LmZpbGxTdHlsZSgweDNmMjkxYywgMC45NCk7XG4gICAgdGhpcy5zdGFnZUdmeC5maWxsUmVjdCgtaHcgKyAyLCBsZWRnZVksIHcgLSA0LCAyMik7XG4gICAgdGhpcy5zdGFnZUdmeC5saW5lU3R5bGUoMiwgMHhjODhhNTUsIDAuNzUpO1xuICAgIHRoaXMuc3RhZ2VHZngubGluZUJldHdlZW4oLWh3ICsgMiwgbGVkZ2VZLCBodyAtIDIsIGxlZGdlWSk7XG5cbiAgICAvLyBTdWJ0bGUgc2NhbmxpbmVzXG4gICAgdGhpcy5zY2FubGluZUdmeC5jbGVhcigpO1xuICAgIHRoaXMuc2NhbmxpbmVHZnguZmlsbFN0eWxlKDB4MDAwMDAwLCAwLjA3KTtcbiAgICBmb3IgKGxldCBzeSA9IC1oaCArIDQ7IHN5IDwgaGggLSBjdWVIIC0gNjsgc3kgKz0gNikge1xuICAgICAgdGhpcy5zY2FubGluZUdmeC5maWxsUmVjdCgtaHcgKyAyLCBzeSwgdyAtIDQsIDIpO1xuICAgIH1cblxuICAgIC8vIFRvcC1sZWZ0IGRlc2sgdGFnXG4gICAgdGhpcy5kZXNrVGFnQmcuY2xlYXIoKTtcbiAgICB0aGlzLmRlc2tUYWdCZy5maWxsU3R5bGUoMHgwZjE3MmEsIDAuODgpO1xuICAgIHRoaXMuZGVza1RhZ0JnLmZpbGxSb3VuZGVkUmVjdCgtaHcgKyA4LCAtaGggKyA4LCAxMzQsIDI0LCA2KTtcbiAgICB0aGlzLmRlc2tUYWdCZy5saW5lU3R5bGUoMS41LCAweDM4YmRmOCwgMC44KTtcbiAgICB0aGlzLmRlc2tUYWdCZy5zdHJva2VSb3VuZGVkUmVjdCgtaHcgKyA4LCAtaGggKyA4LCAxMzQsIDI0LCA2KTtcbiAgICB0aGlzLmRlc2tUYWdUZXh0LnNldFBvc2l0aW9uKC1odyArIDE2LCAtaGggKyAyMCk7XG5cbiAgICAvLyBUb3AtcmlnaHQgTElWRSAvIE1JU0hBUCAvIE9OIEFJUiBiYWRnZVxuICAgIGNvbnN0IGJhZGdlQ29sb3IgPSB0aGlzLmlzTWlzaGFwTW9kZSA/IDB4ZWE1ODBjIDogdGhpcy5pc1N1Y2Nlc3NNb2RlID8gMHgwNTk2NjkgOiAweGRjMjYyNjtcbiAgICB0aGlzLnN0YXR1c0JhZGdlQmcuY2xlYXIoKTtcbiAgICB0aGlzLnN0YXR1c0JhZGdlQmcuZmlsbFN0eWxlKGJhZGdlQ29sb3IsIDAuOTUpO1xuICAgIHRoaXMuc3RhdHVzQmFkZ2VCZy5maWxsUm91bmRlZFJlY3QoaHcgLSAxMTYsIC1oaCArIDgsIDEwOCwgMjQsIDYpO1xuICAgIHRoaXMuc3RhdHVzQmFkZ2VUZXh0LnNldFBvc2l0aW9uKGh3IC0gMTYsIC1oaCArIDIwKTtcblxuICAgIC8vIEJvdHRvbSBjdWUgYmFyIGluc2lkZSBtb25pdG9yXG4gICAgdGhpcy5jdWVCYXJCZy5jbGVhcigpO1xuICAgIHRoaXMuY3VlQmFyQmcuZmlsbFN0eWxlKHRoaXMuaXNNaXNoYXBNb2RlID8gMHg3YzJkMTIgOiB0aGlzLmlzU3VjY2Vzc01vZGUgPyAweDA2NGUzYiA6IDB4MGYxNzJhLCAwLjk1KTtcbiAgICB0aGlzLmN1ZUJhckJnLmZpbGxSb3VuZGVkUmVjdCgtaHcgKyA0LCBoaCAtIGN1ZUggLSA0LCB3IC0gOCwgY3VlSCwgNik7XG4gICAgdGhpcy5jdWVCYXJCZy5saW5lU3R5bGUoMSwgdGhpcy5pc01pc2hhcE1vZGUgPyAweGZiOTIzYyA6IHRoaXMuaXNTdWNjZXNzTW9kZSA/IDB4MzRkMzk5IDogMHgzOGJkZjgsIDAuNDUpO1xuICAgIHRoaXMuY3VlQmFyQmcuc3Ryb2tlUm91bmRlZFJlY3QoLWh3ICsgNCwgaGggLSBjdWVIIC0gNCwgdyAtIDgsIGN1ZUgsIDYpO1xuICAgIHRoaXMuY3VlVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKDAsIGhoIC0gY3VlSCAvIDIgLSA0KVxuICAgICAgLnNldFN0eWxlKHtcbiAgICAgICAgZm9udFNpemU6IGAke01hdGgubWF4KDEyLCBNYXRoLm1pbigxNSwgTWF0aC5yb3VuZCh3ICogMC4wMzMpKSl9cHhgLFxuICAgICAgICB3b3JkV3JhcDogeyB3aWR0aDogdyAtIDI0IH1cbiAgICAgIH0pO1xuXG4gICAgLy8gU2NhbGUgcmVwb3J0ZXIgJiBwcm9wcyBnZW5lcm91c2x5IHJlbGF0aXZlIHRvIG1vbml0b3IgaGVpZ2h0XG4gICAgY29uc3QgdW5pdFNjYWxlID0gTWF0aC5taW4oMS40MiwgTWF0aC5tYXgoMC42NSwgKGggLSBjdWVIIC0gNTApIC8gMjE1KSk7XG4gICAgdGhpcy5yZXBvcnRlci5zZXRTY2FsZSgwLjc2ICogdW5pdFNjYWxlKTtcbiAgICB0aGlzLmFwcGx5UHJvcFNjYWxlKHRoaXMucHJvcE1haW4sIHVuaXRTY2FsZSk7XG4gICAgdGhpcy5hcHBseVByb3BTY2FsZSh0aGlzLnByb3BFeHRyYSwgdW5pdFNjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlQcm9wU2NhbGUoc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlLCB1bml0U2NhbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHRleEtleSA9IHNwcml0ZS50ZXh0dXJlLmtleTtcbiAgICBjb25zdCBiYXNlID0gdGV4S2V5ID09PSAncHJvcHNfYicgPyAwLjI4IDogMC41NDtcbiAgICBzcHJpdGUuc2V0U2NhbGUoYmFzZSAqIHVuaXRTY2FsZSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0JyaWVmKFxuICAgIHJlZ2lvbjogc3RyaW5nLFxuICAgIGN1ZTogc3RyaW5nLFxuICAgIHN0eWxlOiBBbmltTW90aW9uU3R5bGUsXG4gICAgcHJvcDogUHJvcEtleSxcbiAgICBwb3NlOiBSZXBvcnRlclBvc2VcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5pc01pc2hhcE1vZGUgPSBmYWxzZTtcbiAgICB0aGlzLmlzU3VjY2Vzc01vZGUgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZVN0eWxlID0gc3R5bGU7XG4gICAgdGhpcy5hbmltVGltZSA9IDA7XG5cbiAgICB0aGlzLmRlc2tUYWdUZXh0LnNldFRleHQocmVnaW9uKTtcbiAgICB0aGlzLnN0YXR1c0JhZGdlVGV4dC5zZXRUZXh0KCdcdTI1Q0YgQlJJRUYnKTtcbiAgICB0aGlzLmN1ZVRleHQuc2V0VGV4dChjdWUpLnNldENvbG9yKCcjZTBmMmZlJyk7XG5cbiAgICB0aGlzLnJlcG9ydGVyLnNldEZyYW1lKHBvc2UpLnNldFJvdGF0aW9uKDApLnNldEZsaXBYKGZhbHNlKS5zZXRBbHBoYSgxKTtcbiAgICBjb25zdCBwSW5mbyA9IFBST1BfTUFQW3Byb3BdO1xuICAgIHRoaXMucHJvcE1haW4uc2V0VGV4dHVyZShwSW5mby5rZXksIHBJbmZvLmZyYW1lKS5zZXRWaXNpYmxlKHRydWUpLnNldFJvdGF0aW9uKDApLnNldEFscGhhKDEpO1xuICAgIHRoaXMucHJvcEV4dHJhLnNldFZpc2libGUoZmFsc2UpLnNldFJvdGF0aW9uKDApLnNldEFscGhhKDEpO1xuXG4gICAgdGhpcy5zZXRTcGVlY2hCdWJibGUodGhpcy5nZXRCcmllZkJ1YmJsZVRleHQoc3R5bGUpLCBmYWxzZSk7XG4gICAgdGhpcy5yZWRyYXdGcmFtZSgpO1xuICB9XG5cbiAgcHVibGljIHNob3dNaXNoYXAoXG4gICAgbWlzaGFwQW5pbTogQW5pbU1vdGlvblN0eWxlLFxuICAgIHByb3A6IFByb3BLZXksXG4gICAgY2FwdGlvbjogc3RyaW5nLFxuICAgIHBhcnRpY2xlTGFiZWw6IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICB0aGlzLmlzTWlzaGFwTW9kZSA9IHRydWU7XG4gICAgdGhpcy5pc1N1Y2Nlc3NNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5hY3RpdmVTdHlsZSA9IG1pc2hhcEFuaW07XG4gICAgdGhpcy5hbmltVGltZSA9IDA7XG5cbiAgICB0aGlzLnN0YXR1c0JhZGdlVGV4dC5zZXRUZXh0KCchIE1JU0hBUCcpO1xuICAgIHRoaXMuY3VlVGV4dC5zZXRUZXh0KGNhcHRpb24pLnNldENvbG9yKCcjZmVkN2FhJyk7XG5cbiAgICB0aGlzLnJlcG9ydGVyLnNldEZyYW1lKDEpLnNldFJvdGF0aW9uKDApLnNldEZsaXBYKGZhbHNlKS5zZXRBbHBoYSgxKTtcbiAgICBjb25zdCBwSW5mbyA9IFBST1BfTUFQW3Byb3BdO1xuICAgIHRoaXMucHJvcE1haW4uc2V0VGV4dHVyZShwSW5mby5rZXksIHBJbmZvLmZyYW1lKS5zZXRWaXNpYmxlKHRydWUpLnNldFJvdGF0aW9uKDApLnNldEFscGhhKDEpO1xuICAgIHRoaXMucHJvcEV4dHJhLnNldFZpc2libGUoZmFsc2UpLnNldFJvdGF0aW9uKDApLnNldEFscGhhKDEpO1xuXG4gICAgaWYgKG1pc2hhcEFuaW0gPT09ICdtaXNoYXBfaGFuZG91dF9zZWNyZXRzJyB8fCBtaXNoYXBBbmltID09PSAnbWlzaGFwX3N0YWNrX2JveGVzJykge1xuICAgICAgdGhpcy5wcm9wRXh0cmEuc2V0VGV4dHVyZShwSW5mby5rZXksIHBJbmZvLmZyYW1lKS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSBpZiAobWlzaGFwQW5pbSA9PT0gJ21pc2hhcF9zcHJheV9jYWxlbmRhcicpIHtcbiAgICAgIHRoaXMucHJvcEV4dHJhLnNldFRleHR1cmUoJ3Byb3BzX2EnLCAyKS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cblxuICAgIHRoaXMuc2V0U3BlZWNoQnViYmxlKHBhcnRpY2xlTGFiZWwsIHRydWUpO1xuICAgIHRoaXMucmVkcmF3RnJhbWUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93U3VjY2VzcyhjYXB0aW9uOiBzdHJpbmcsIHZlcmJQaHJhc2U6IHN0cmluZywgcHJvcDogUHJvcEtleSk6IHZvaWQge1xuICAgIHRoaXMuaXNNaXNoYXBNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5pc1N1Y2Nlc3NNb2RlID0gdHJ1ZTtcbiAgICB0aGlzLmFuaW1UaW1lID0gMDtcblxuICAgIHRoaXMuc3RhdHVzQmFkZ2VUZXh0LnNldFRleHQoJ1x1MjcxMyBPTiBBSVInKTtcbiAgICB0aGlzLmN1ZVRleHQuc2V0VGV4dChjYXB0aW9uKS5zZXRDb2xvcignI2E3ZjNkMCcpO1xuICAgIHRoaXMucmVwb3J0ZXIuc2V0RnJhbWUoMykuc2V0Um90YXRpb24oMCkuc2V0RmxpcFgoZmFsc2UpLnNldEFscGhhKDEpO1xuICAgIGNvbnN0IHBJbmZvID0gUFJPUF9NQVBbcHJvcF07XG4gICAgdGhpcy5wcm9wTWFpbi5zZXRUZXh0dXJlKHBJbmZvLmtleSwgcEluZm8uZnJhbWUpLnNldFZpc2libGUodHJ1ZSkuc2V0Um90YXRpb24oMCkuc2V0QWxwaGEoMSk7XG4gICAgdGhpcy5wcm9wRXh0cmEuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5zZXRTcGVlY2hCdWJibGUoYCR7dmVyYlBocmFzZX0hYCwgZmFsc2UpO1xuICAgIHRoaXMucmVkcmF3RnJhbWUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0QnJpZWZCdWJibGVUZXh0KHN0eWxlOiBBbmltTW90aW9uU3R5bGUpOiBzdHJpbmcge1xuICAgIHN3aXRjaCAoc3R5bGUpIHtcbiAgICAgIGNhc2UgJ3JlZnVzZV9xdWl0JzpcbiAgICAgICAgcmV0dXJuICdORVZFUiBRVUlUISc7XG4gICAgICBjYXNlICdzdXJyZW5kZXJfc3RhbXAnOlxuICAgICAgICByZXR1cm4gJ09LQVksIEFQUFJPVkVEISc7XG4gICAgICBjYXNlICdsZWFrX3NlY3JldCc6XG4gICAgICAgIHJldHVybiAnT09QUyEgU0VDUkVUISc7XG4gICAgICBjYXNlICdwb3N0cG9uZV9jYWxlbmRhcic6XG4gICAgICAgIHJldHVybiAnTU9WRSBUTyBNT05EQVknO1xuICAgICAgY2FzZSAnZXh0aW5ndWlzaF9maXJlJzpcbiAgICAgICAgcmV0dXJuICdQVVQgT1VUIEZJUkUhJztcbiAgICAgIGNhc2UgJ2luc3BlY3RfY2x1ZSc6XG4gICAgICAgIHJldHVybiAnSU5WRVNUSUdBVElORy4uLic7XG4gICAgICBjYXNlICdsb29rdXBfYm9vayc6XG4gICAgICAgIHJldHVybiAnQ0hFQ0tJTkcgQVRMQVMuLi4nO1xuICAgICAgY2FzZSAnZXhlY3V0ZV9wbGFuJzpcbiAgICAgICAgcmV0dXJuICdMQVVOQ0hJTkcgVEVTVCEnO1xuICAgICAgY2FzZSAna2VlcF9icm9hZGNhc3RpbmcnOlxuICAgICAgICByZXR1cm4gJ1NUQVlJTkcgTElWRSEnO1xuICAgICAgY2FzZSAnZm9sbG93X3J1bGVzJzpcbiAgICAgICAgcmV0dXJuICdSVUxFUyBDSEVDS0VEISc7XG4gICAgICBjYXNlICdjYW5jZWxfZXZlbnQnOlxuICAgICAgICByZXR1cm4gJ01BVENIIENBTkNFTEVEISc7XG4gICAgICBjYXNlICdyZWplY3Rfb2ZmZXInOlxuICAgICAgICByZXR1cm4gJ05PIFRIQU5LUyEnO1xuICAgICAgZGVmYXVsdDpcbiAgICAgICAgcmV0dXJuICdMSVZFIEJSSUVGJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldFNwZWVjaEJ1YmJsZShsYWJlbDogc3RyaW5nLCBpc0FsZXJ0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zcGVlY2hUZXh0LnNldFRleHQobGFiZWwpO1xuICAgIGNvbnN0IHBhZFggPSAxMjtcbiAgICBjb25zdCBidyA9IE1hdGgubWF4KDkyLCB0aGlzLnNwZWVjaFRleHQud2lkdGggKyBwYWRYICogMik7XG4gICAgY29uc3QgYmggPSAyNjtcbiAgICBjb25zdCBieCA9IHRoaXMubW9uaXRvclcgKiAwLjE0O1xuICAgIGNvbnN0IGJ5ID0gLXRoaXMubW9uaXRvckggKiAwLjI4O1xuXG4gICAgdGhpcy5zcGVlY2hUZXh0LnNldFBvc2l0aW9uKGJ4LCBieSkuc2V0Q29sb3IoaXNBbGVydCA/ICcjN2MyZDEyJyA6ICcjMGYxNzJhJyk7XG4gICAgdGhpcy5zcGVlY2hCdWJibGVCZy5jbGVhcigpO1xuICAgIHRoaXMuc3BlZWNoQnViYmxlQmcuZmlsbFN0eWxlKGlzQWxlcnQgPyAweGZlZjA4YSA6IDB4ZjhmYWZjLCAwLjk2KTtcbiAgICB0aGlzLnNwZWVjaEJ1YmJsZUJnLmZpbGxSb3VuZGVkUmVjdChieCAtIGJ3IC8gMiwgYnkgLSBiaCAvIDIsIGJ3LCBiaCwgOCk7XG4gICAgdGhpcy5zcGVlY2hCdWJibGVCZy5saW5lU3R5bGUoMiwgaXNBbGVydCA/IDB4ZWE1ODBjIDogMHgwMjg0YzcsIDAuOSk7XG4gICAgdGhpcy5zcGVlY2hCdWJibGVCZy5zdHJva2VSb3VuZGVkUmVjdChieCAtIGJ3IC8gMiwgYnkgLSBiaCAvIDIsIGJ3LCBiaCwgOCk7XG4gIH1cblxuICBwdWJsaWMgdGljayhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hbmltVGltZSArPSBkdDtcbiAgICBjb25zdCB0ID0gdGhpcy5hbmltVGltZTtcbiAgICBjb25zdCBodyA9IHRoaXMubW9uaXRvclcgLyAyO1xuICAgIGNvbnN0IGhoID0gdGhpcy5tb25pdG9ySCAvIDI7XG4gICAgY29uc3QgY3VlSCA9IE1hdGgubWF4KDM2LCBNYXRoLnJvdW5kKHRoaXMubW9uaXRvckggKiAwLjE0NSkpO1xuICAgIGNvbnN0IGJhc2VZID0gaGggLSBjdWVIIC0gMjIgLSB0aGlzLnJlcG9ydGVyLmRpc3BsYXlIZWlnaHQgKiAwLjQyO1xuICAgIGNvbnN0IHJlcFggPSAtaHcgKiAwLjI2O1xuICAgIGNvbnN0IHByb3BYID0gaHcgKiAwLjI4O1xuXG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuXG4gICAgaWYgKHRoaXMuaXNTdWNjZXNzTW9kZSkge1xuICAgICAgdGhpcy5yZXBvcnRlci5zZXRQb3NpdGlvbihyZXBYLCBiYXNlWSAtIE1hdGguYWJzKE1hdGguc2luKHQgKiA3KSkgKiAxMik7XG4gICAgICB0aGlzLnJlcG9ydGVyLnNldFJvdGF0aW9uKE1hdGguc2luKHQgKiA3KSAqIDAuMDYpO1xuICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihwcm9wWCwgYmFzZVkgLSA2ICsgTWF0aC5zaW4odCAqIDUpICogNik7XG4gICAgICB0aGlzLnByb3BNYWluLnNldFJvdGF0aW9uKE1hdGguc2luKHQgKiA1KSAqIDAuMSk7XG4gICAgICAvLyBDZWxlYnJhdG9yeSBjeWFuL2dvbGQgYnJvYWRjYXN0IHN0YXJzXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDY7IGkrKykge1xuICAgICAgICBjb25zdCBhbmcgPSB0ICogMi41ICsgKGkgKiBNYXRoLlBJICogMikgLyA2O1xuICAgICAgICBjb25zdCByID0gMzQgKyBNYXRoLnNpbih0ICogNCArIGkpICogODtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoaSAlIDIgPT09IDAgPyAweDM0ZDM5OSA6IDB4ZmJiZjI0LCAwLjg1KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHJlcFggKyBNYXRoLmNvcyhhbmcpICogciwgYmFzZVkgLSAxMiArIE1hdGguc2luKGFuZykgKiAociAqIDAuNiksIDQpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIERlZmF1bHQgZ2VudGxlIGlkbGUgYmFzZVxuICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCwgYmFzZVkgKyBNYXRoLnNpbih0ICogMy41KSAqIDMpO1xuICAgIHRoaXMucmVwb3J0ZXIuc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDIuNSkgKiAwLjAzKTtcbiAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYLCBiYXNlWSArIE1hdGguY29zKHQgKiAzLjUpICogNCk7XG4gICAgdGhpcy5wcm9wTWFpbi5zZXRSb3RhdGlvbigwKTtcblxuICAgIHN3aXRjaCAodGhpcy5hY3RpdmVTdHlsZSkge1xuICAgICAgLy8gLS0tIEJSSUVGIEFOSU1BVElPTlMgLS0tXG4gICAgICBjYXNlICdyZWZ1c2VfcXVpdCc6IHtcbiAgICAgICAgdGhpcy5yZXBvcnRlci5zZXRQb3NpdGlvbihyZXBYICsgTWF0aC5zaW4odCAqIDgpICogNCwgYmFzZVkgLSBNYXRoLmFicyhNYXRoLnNpbih0ICogOCkpICogNyk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0UG9zaXRpb24ocHJvcFgsIGJhc2VZIC0gTWF0aC5hYnMoTWF0aC5zaW4odCAqIDYpKSAqIDYpO1xuICAgICAgICB0aGlzLmRyYXdTd2VhdERyb3BzKHJlcFggKyAyNiwgYmFzZVkgLSAzMCwgdCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAncG9zdHBvbmVfY2FsZW5kYXInOiB7XG4gICAgICAgIGNvbnN0IHNsaWRlID0gKHQgKiAwLjkpICUgMTtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihwcm9wWCAtIDE4ICsgc2xpZGUgKiAzNiwgYmFzZVkpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLCAweDM4YmRmOCwgMC45KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2Vlbihwcm9wWCAtIDMwLCBiYXNlWSArIDI4LCBwcm9wWCArIDI2LCBiYXNlWSArIDI4KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoMHgzOGJkZjgsIDAuOSk7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbFRyaWFuZ2xlKHByb3BYICsgMzQsIGJhc2VZICsgMjgsIHByb3BYICsgMjIsIGJhc2VZICsgMjEsIHByb3BYICsgMjIsIGJhc2VZICsgMzUpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2V4dGluZ3Vpc2hfZmlyZSc6IHtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihwcm9wWCAtIDE4LCBiYXNlWSk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oLTAuMjUgKyBNYXRoLnNpbih0ICogMTApICogMC4xMik7XG4gICAgICAgIHRoaXMuZHJhd0ZsYW1lcyhwcm9wWCArIDM0LCBiYXNlWSArIDE4LCB0LCAxLjApO1xuICAgICAgICB0aGlzLmRyYXdGb2FtU3RyZWFtKHByb3BYIC0gNiwgYmFzZVkgLSA4LCBwcm9wWCArIDMwLCBiYXNlWSArIDEyLCB0KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdpbnNwZWN0X2NsdWUnOiB7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCArIDEwLCBiYXNlWSArIDQpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYIC0gMTAgKyBNYXRoLmNvcyh0ICogMykgKiAxNiwgYmFzZVkgKyBNYXRoLnNpbih0ICogMykgKiAxMCk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDMpICogMC4xOCk7XG4gICAgICAgIC8vIEdsb3dpbmcgY2x1ZSBmb290cHJpbnRzXG4gICAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4MzhiZGY4LCAwLjY1KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsRWxsaXBzZShwcm9wWCAtIDE4LCBiYXNlWSArIDI0LCAxNCwgNyk7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbEVsbGlwc2UocHJvcFggKyA2LCBiYXNlWSArIDE4LCAxNCwgNyk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbG9va3VwX2Jvb2snOiB7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0UG9zaXRpb24ocHJvcFgsIGJhc2VZICsgNCk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDYpICogMC4wOCk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIDB4ZmJiZjI0LCAwLjgpO1xuICAgICAgICBjb25zdCBwYWdlWSA9IGJhc2VZIC0gMTAgKyBNYXRoLnNpbih0ICogOCkgKiA2O1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHByb3BYIC0gMTYsIHBhZ2VZLCBwcm9wWCArIDE2LCBwYWdlWSk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnZXhlY3V0ZV9wbGFuJzoge1xuICAgICAgICBjb25zdCBsaWZ0ID0gKCh0ICogMC43KSAlIDEpICogMzI7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0UG9zaXRpb24ocHJvcFgsIGJhc2VZICsgOCk7XG4gICAgICAgIC8vIFJpc2luZyBtaW5pIHdlYXRoZXIgYmFsbG9vblxuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweDM4YmRmOCwgMC45KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHByb3BYICsgMjYsIGJhc2VZICsgMTQgLSBsaWZ0LCAxMSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIDB4ZmVmM2M3LCAwLjg1KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2Vlbihwcm9wWCArIDI2LCBiYXNlWSArIDI1IC0gbGlmdCwgcHJvcFggKyAyNiwgYmFzZVkgKyAzNSAtIGxpZnQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2tlZXBfYnJvYWRjYXN0aW5nJzoge1xuICAgICAgICB0aGlzLmRyYXdTb3VuZFdhdmVzKHByb3BYLCBiYXNlWSAtIDEyLCB0LCAweDM4YmRmOCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnZm9sbG93X3J1bGVzJzoge1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYLCBiYXNlWSArIDIpO1xuICAgICAgICAvLyBHbG93aW5nIGdyZWVuIGNoZWNrbWFya3MgcG9wcGluZ1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSg0LCAweDM0ZDM5OSwgMC45NSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4ocHJvcFggLSAxNCwgYmFzZVkgLSAyNiwgcHJvcFggLSA0LCBiYXNlWSAtIDE2KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2Vlbihwcm9wWCAtIDQsIGJhc2VZIC0gMTYsIHByb3BYICsgMTQsIGJhc2VZIC0gMzQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2NhbmNlbF9ldmVudCc6IHtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihwcm9wWCwgYmFzZVkgKyBNYXRoLnNpbih0ICogMTYpICogMyk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDE2KSAqIDAuMSk7XG4gICAgICAgIC8vIEJpZyByZWQgWCBzdGFtcCBwdWxzaW5nXG4gICAgICAgIGNvbnN0IGEgPSAwLjU1ICsgTWF0aC5zaW4odCAqIDYpICogMC40O1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSg0LCAweGVmNDQ0NCwgYSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4ocHJvcFggLSAxOCwgYmFzZVkgLSAyNiwgcHJvcFggKyAxOCwgYmFzZVkgKyA2KTtcbiAgICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2Vlbihwcm9wWCArIDE4LCBiYXNlWSAtIDI2LCBwcm9wWCAtIDE4LCBiYXNlWSArIDYpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ3JlamVjdF9vZmZlcic6IHtcbiAgICAgICAgY29uc3QgcHVzaCA9IE1hdGguc2luKHQgKiA1KSAqIDE0O1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYICsgTWF0aC5tYXgoMCwgcHVzaCksIGJhc2VZKTtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRSb3RhdGlvbihwdXNoICogMC4wMik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbGVha19zZWNyZXQnOiB7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0UG9zaXRpb24ocHJvcFggLSAxMiwgYmFzZVkgLSA2ICsgTWF0aC5zaW4odCAqIDkpICogNSk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDkpICogMC4xNik7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZWY0NDQ0LCAwLjg1KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHByb3BYICsgMTgsIGJhc2VZIC0gMjIsIDYgKyBNYXRoLnNpbih0ICogMTIpICogMik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnc3VycmVuZGVyX3N0YW1wJzoge1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYLCBiYXNlWSArIE1hdGguYWJzKE1hdGguc2luKHQgKiA1KSkgKiA4KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG5cbiAgICAgIC8vIC0tLSBGVU5OWSBNSVNIQVAgQU5JTUFUSU9OUyAtLS1cbiAgICAgIGNhc2UgJ21pc2hhcF9oYW5kb3V0X3NlY3JldHMnOiB7XG4gICAgICAgIGNvbnN0IHRvc3MgPSAodCAqIDEuNCkgJSAxO1xuICAgICAgICB0aGlzLnJlcG9ydGVyLnNldFBvc2l0aW9uKHJlcFgsIGJhc2VZIC0gTWF0aC5hYnMoTWF0aC5zaW4odCAqIDEwKSkgKiA4KTtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihyZXBYICsgMjAgKyB0b3NzICogMTMwLCBiYXNlWSAtIE1hdGguc2luKHRvc3MgKiBNYXRoLlBJKSAqIDU0KTtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRSb3RhdGlvbih0b3NzICogNC41KTtcbiAgICAgICAgY29uc3QgdG9zczIgPSAoKHQgKiAxLjQgKyAwLjUpICUgMSk7XG4gICAgICAgIHRoaXMucHJvcEV4dHJhLnNldFBvc2l0aW9uKHJlcFggKyAyMCArIHRvc3MyICogMTMwLCBiYXNlWSAtIE1hdGguc2luKHRvc3MyICogTWF0aC5QSSkgKiA0Nik7XG4gICAgICAgIHRoaXMucHJvcEV4dHJhLnNldFJvdGF0aW9uKC10b3NzMiAqIDQuMCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbWlzaGFwX3NwcmF5X2NhbGVuZGFyJzoge1xuICAgICAgICB0aGlzLnJlcG9ydGVyLnNldFBvc2l0aW9uKHJlcFgsIGJhc2VZICsgTWF0aC5zaW4odCAqIDE0KSAqIDQpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHJlcFggKyA1NCwgYmFzZVkpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFJvdGF0aW9uKC0wLjM1ICsgTWF0aC5zaW4odCAqIDE4KSAqIDAuMDgpO1xuICAgICAgICB0aGlzLnByb3BFeHRyYS5zZXRQb3NpdGlvbihwcm9wWCArIDE4LCBiYXNlWSArIE1hdGguc2luKHQgKiAyMCkgKiAzKTtcbiAgICAgICAgdGhpcy5kcmF3Rm9hbVN0cmVhbShyZXBYICsgNzQsIGJhc2VZIC0gMTIsIHByb3BYICsgMTYsIGJhc2VZIC0gNCwgdCk7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbWlzaGFwX3dlYXJfY2FsZW5kYXInOiB7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCArIDE4LCBiYXNlWSArIDYpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHJlcFggKyAxOCwgYmFzZVkgLSA0NCArIE1hdGguc2luKHQgKiA5KSAqIDMpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFJvdGF0aW9uKE1hdGguc2luKHQgKiA3KSAqIDAuMTgpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ21pc2hhcF9oYW5nX2hpZ2gnOiB7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0UG9zaXRpb24ocHJvcFgsIC1oaCArIDU4ICsgTWF0aC5zaW4odCAqIDUpICogNCk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDUpICogMC4yKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfZGVsYXlfZmlyZSc6IHtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihwcm9wWCAtIDE4LCBiYXNlWSk7XG4gICAgICAgIHRoaXMuZHJhd0ZsYW1lcyhwcm9wWCArIDM0LCBiYXNlWSArIDE0LCB0LCAxLjM1KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfc3RhcmVfY2VpbGluZyc6IHtcbiAgICAgICAgdGhpcy5yZXBvcnRlci5zZXRQb3NpdGlvbihyZXBYICsgTWF0aC5zaW4odCAqIDYpICogMTQsIGJhc2VZICsgOCk7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0Um90YXRpb24oLTAuMzUpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYLCBiYXNlWSArIDIyKTtcbiAgICAgICAgLy8gRGl6enkgc3RhcnMgb3ZlcmhlYWRcbiAgICAgICAgdGhpcy5kcmF3U3RhcnMocmVwWCArIDEwLCBiYXNlWSAtIDQwLCB0KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfZHVja19kYW5nZXInOiB7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCwgYmFzZVkgKyAyNiArIE1hdGguc2luKHQgKiAxNCkgKiAzKTtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihwcm9wWCwgYmFzZVkgLSAyMCArIE1hdGguc2luKHQgKiAxMikgKiAxMik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbWlzaGFwX3R1Y2tfYmFieSc6IHtcbiAgICAgICAgdGhpcy5wcm9wTWFpbi5zZXRQb3NpdGlvbihwcm9wWCwgYmFzZVkgKyAxMCk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDQpICogMC4xNCk7XG4gICAgICAgIHRoaXMuZHJhd1p6eihwcm9wWCArIDE2LCBiYXNlWSAtIDE2LCB0KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfbmFwX2Rlc2snOiB7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCwgYmFzZVkgKyAxNik7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0Um90YXRpb24oMC4zMik7XG4gICAgICAgIHRoaXMuZHJhd1p6eihyZXBYICsgMjYsIGJhc2VZIC0gMjQsIHQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ21pc2hhcF9ibGFzdF9zcGVha2VyJzpcbiAgICAgIGNhc2UgJ21pc2hhcF9zaG91dF9tZWdhcGhvbmUnOiB7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCAtIE1hdGguYWJzKE1hdGguc2luKHQgKiAxNikpICogOCwgYmFzZVkpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYIC0gMTYsIGJhc2VZIC0gNCk7XG4gICAgICAgIHRoaXMucHJvcE1haW4uc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDIyKSAqIDAuMTUpO1xuICAgICAgICB0aGlzLmRyYXdTb3VuZFdhdmVzKHByb3BYICsgMTQsIGJhc2VZIC0gNiwgdCAqIDIsIDB4Zjk3MzE2KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfd2Fsa19vZmYnOlxuICAgICAgY2FzZSAnbWlzaGFwX2NhcnJ5X21pY19vdXQnOiB7XG4gICAgICAgIGNvbnN0IHdhbGsgPSAodCAqIDAuOCkgJSAxO1xuICAgICAgICB0aGlzLnJlcG9ydGVyLnNldFBvc2l0aW9uKHJlcFggLSB3YWxrICogOTAsIGJhc2VZICsgTWF0aC5hYnMoTWF0aC5zaW4odCAqIDEyKSkgKiA1KTtcbiAgICAgICAgdGhpcy5yZXBvcnRlci5zZXRBbHBoYSgxIC0gd2FsayAqIDAuNzUpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYLCBiYXNlWSArIDEwKTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfd2F2ZV9mbGFnJzoge1xuICAgICAgICB0aGlzLnJlcG9ydGVyLnNldFBvc2l0aW9uKHJlcFgsIGJhc2VZKTtcbiAgICAgICAgLy8gRHJhdyB3YXZpbmcgd2hpdGUgZmxhZ1xuICAgICAgICBjb25zdCB3YXZlID0gTWF0aC5zaW4odCAqIDEwKSAqIDEwO1xuICAgICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgzLCAweGY4ZmFmYywgMC45NSk7XG4gICAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4ocHJvcFggLSAxMCwgYmFzZVkgKyAyNCwgcHJvcFggLSAxMCwgYmFzZVkgLSAzNCk7XG4gICAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZjhmYWZjLCAwLjk1KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsUmVjdChwcm9wWCAtIDEwLCBiYXNlWSAtIDM0ICsgd2F2ZSAqIDAuMjUsIDM2LCAyMik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgY2FzZSAnbWlzaGFwX3Bvd2VyX291dCc6XG4gICAgICBjYXNlICdtaXNoYXBfdGFsa19kYXJrJzoge1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweDAyMDYxNywgMC41NSArIE1hdGguc2luKHQgKiAxMikgKiAwLjE1KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsUmVjdCgtaHcgKyAyLCAtaGggKyAzNCwgdGhpcy5tb25pdG9yVyAtIDQsIHRoaXMubW9uaXRvckggLSA2OCk7XG4gICAgICAgIHRoaXMuZHJhd1N0YXJzKHByb3BYLCBiYXNlWSAtIDEyLCB0KTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfc3RpbmtfbXVnJzoge1xuICAgICAgICAvLyBXYXZ5IGdyZWVuIHN0aW5rIGZ1bWVzXG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDQsIDB4ODRjYzE2LCAwLjg1KTtcbiAgICAgICAgZm9yIChsZXQgaSA9IC0xOyBpIDw9IDE7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHN4ID0gcHJvcFggKyBpICogMTY7XG4gICAgICAgICAgY29uc3Qgc3kgPSBiYXNlWSAtICgodCAqIDM2ICsgKGkgKyAxKSAqIDE0KSAlIDQ0KTtcbiAgICAgICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShzeCArIE1hdGguc2luKHQgKiA2ICsgaSkgKiA1LCBzeSwgOCk7XG4gICAgICAgIH1cbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgICBjYXNlICdtaXNoYXBfcGFydHlfd2lsZCc6IHtcbiAgICAgICAgdGhpcy5yZXBvcnRlci5zZXRQb3NpdGlvbihyZXBYICsgTWF0aC5zaW4odCAqIDEyKSAqIDE4LCBiYXNlWSAtIE1hdGguYWJzKE1hdGguc2luKHQgKiAxMikpICogMTYpO1xuICAgICAgICB0aGlzLnJlcG9ydGVyLnNldFJvdGF0aW9uKE1hdGguc2luKHQgKiAxMikgKiAwLjI4KTtcbiAgICAgICAgdGhpcy5kcmF3U3RhcnMoMCwgYmFzZVkgLSAyNiwgdCAqIDIpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICAgIGNhc2UgJ21pc2hhcF9zdGFuZF9ib29rJzoge1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHJlcFggKyAxMCwgYmFzZVkgKyAyNik7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCArIDEwLCBiYXNlWSAtIDE2KTtcbiAgICAgICAgdGhpcy5yZXBvcnRlci5zZXRSb3RhdGlvbihNYXRoLnNpbih0ICogMTApICogMC4yNik7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgICAgZGVmYXVsdDoge1xuICAgICAgICAvLyBFeHByZXNzaXZlIGNvbWljIHdvYmJsZSAmIHNwaW4gbWlzaGFwIGZhbGxiYWNrXG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0UG9zaXRpb24ocmVwWCArIE1hdGguc2luKHQgKiAxNCkgKiA2LCBiYXNlWSk7XG4gICAgICAgIHRoaXMucmVwb3J0ZXIuc2V0Um90YXRpb24oTWF0aC5zaW4odCAqIDEwKSAqIDAuMTQpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFBvc2l0aW9uKHByb3BYICsgTWF0aC5jb3ModCAqIDEwKSAqIDEyLCBiYXNlWSAtIE1hdGguYWJzKE1hdGguc2luKHQgKiAxMCkpICogMTgpO1xuICAgICAgICB0aGlzLnByb3BNYWluLnNldFJvdGF0aW9uKE1hdGguc2luKHQgKiAxMikgKiAwLjQ1KTtcbiAgICAgICAgdGhpcy5kcmF3U3RhcnMocHJvcFgsIGJhc2VZIC0gMzAsIHQpO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdTd2VhdERyb3BzKHg6IG51bWJlciwgeTogbnVtYmVyLCB0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkcm9wID0gKHQgKiAyNCkgJSAxODtcbiAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweDM4YmRmOCwgMC45KTtcbiAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUoeCwgeSArIGRyb3AsIDQpO1xuICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZSh4ICsgMTIsIHkgKyAoKGRyb3AgKyA5KSAlIDE4KSwgMyk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGbGFtZXMoeDogbnVtYmVyLCB5OiBudW1iZXIsIHQ6IG51bWJlciwgc2NhbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGZsaWNrID0gTWF0aC5zaW4odCAqIDIyKSAqIDQgKiBzY2FsZTtcbiAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweGVmNDQ0NCwgMC45Mik7XG4gICAgdGhpcy5meEdmeC5maWxsVHJpYW5nbGUoeCAtIDE2ICogc2NhbGUsIHksIHggKyAxNiAqIHNjYWxlLCB5LCB4ICsgZmxpY2sgKiAwLjUsIHkgLSAzNCAqIHNjYWxlIC0gZmxpY2spO1xuICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZmJiZjI0LCAwLjk1KTtcbiAgICB0aGlzLmZ4R2Z4LmZpbGxUcmlhbmdsZSh4IC0gOSAqIHNjYWxlLCB5LCB4ICsgOSAqIHNjYWxlLCB5LCB4IC0gZmxpY2sgKiAwLjQsIHkgLSAyMiAqIHNjYWxlICsgZmxpY2sgKiAwLjUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Rm9hbVN0cmVhbSh4MTogbnVtYmVyLCB5MTogbnVtYmVyLCB4MjogbnVtYmVyLCB5MjogbnVtYmVyLCB0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDc7IGkrKykge1xuICAgICAgY29uc3QgcCA9ICgodCAqIDIuNCArIGkgLyA3KSAlIDEpO1xuICAgICAgY29uc3QgcHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoeDEsIHgyLCBwKTtcbiAgICAgIGNvbnN0IHB5ID0gUGhhc2VyLk1hdGguTGluZWFyKHkxLCB5MiwgcCkgKyBNYXRoLnNpbihwICogMTAgKyB0ICogOCkgKiA1O1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoMHhmOGZhZmMsIDAuOTIgLSBwICogMC4yKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShweCwgcHksIDUgKyBwICogOCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U291bmRXYXZlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgdDogbnVtYmVyLCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSAoKHQgKiAxLjQgKyBpIC8gMykgJSAxKTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIGNvbG9yLCAxIC0gcCk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZSh4LCB5LCAxMCArIHAgKiAzNik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhcnMoeDogbnVtYmVyLCB5OiBudW1iZXIsIHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdCAqIDUgKyAoaSAqIE1hdGguUEkpIC8gMjtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKGkgJSAyID09PSAwID8gMHhmYmJmMjQgOiAweGY5NzMxNiwgMC45NSk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUoeCArIE1hdGguY29zKGEpICogMjAsIHkgKyBNYXRoLnNpbihhKSAqIDEwLCA0LjUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1p6eih4OiBudW1iZXIsIHk6IG51bWJlciwgdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IHAgPSAoKHQgKiAwLjggKyBpIC8gMykgJSAxKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4OTNjNWZkLCAxIC0gcCk7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUoeCArIGkgKiA4LCB5IC0gcCAqIDI2LCA0ICsgaSk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHR5cGUgeyBQYXJ0aWNsZU9wdGlvbiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTd2l0Y2hib2FyZENhbGxiYWNrcyB7XG4gIG9uV2lyZVNlbGVjdDogKG9wdGlvbjogUGFydGljbGVPcHRpb24pID0+IHZvaWQ7XG4gIG9uQ2FibGVQaWNrdXA6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBUZXJtaW5hbE5vZGUge1xuICBvcHRpb246IFBhcnRpY2xlT3B0aW9uO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIGphY2tYOiBudW1iZXI7XG4gIGphY2tZOiBudW1iZXI7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBsYWJlbFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBrZXlCYWRnZTogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGhvdmVyZWQ6IGJvb2xlYW47XG4gIHN0YXRlOiAnaWRsZScgfCAnY29ycmVjdCcgfCAnd3JvbmcnO1xufVxuXG5leHBvcnQgY2xhc3MgU3dpdGNoYm9hcmRQYW5lbCBleHRlbmRzIFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIge1xuICBwcml2YXRlIGNhbGxiYWNrczogU3dpdGNoYm9hcmRDYWxsYmFja3M7XG4gIHByaXZhdGUgYm9hcmRHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3aXJlR2Z4OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3BhcmtHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB2ZXJiVGl0bGVUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB2ZXJiQ29yZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGRyYWdIaW50VGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdmVyYkhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuXG4gIHByaXZhdGUgcGFuZWxXID0gNTQwO1xuICBwcml2YXRlIHBhbmVsSCA9IDI2MDtcbiAgcHJpdmF0ZSB2ZXJiSmFja1ggPSAtMTcwO1xuICBwcml2YXRlIHZlcmJKYWNrWSA9IDA7XG4gIHByaXZhdGUgdmVyYkJveFcgPSAxNDg7XG4gIHByaXZhdGUgdmVyYkJveEggPSA4ODtcblxuICBwcml2YXRlIHRlcm1pbmFsczogVGVybWluYWxOb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1ggPSAwO1xuICBwcml2YXRlIGRyYWdZID0gMDtcbiAgcHJpdmF0ZSBjb25uZWN0ZWRUZXJtaW5hbDogVGVybWluYWxOb2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcHVsc2VUaW1lID0gMDtcbiAgcHJpdmF0ZSBsb2NrZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHBvaW50ZXJNb3ZlSGFuZGxlcjogKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB2b2lkO1xuICBwcml2YXRlIHBvaW50ZXJVcEhhbmRsZXI6IChwOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogUGhhc2VyLlNjZW5lLCB4OiBudW1iZXIsIHk6IG51bWJlciwgY2FsbGJhY2tzOiBTd2l0Y2hib2FyZENhbGxiYWNrcykge1xuICAgIHN1cGVyKHNjZW5lLCB4LCB5KTtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcblxuICAgIHRoaXMuYm9hcmRHZnggPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLndpcmVHZnggPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnNwYXJrR2Z4ID0gc2NlbmUuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICB0aGlzLnZlcmJUaXRsZVRleHQgPSBzY2VuZS5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdCQVNFIFZFUkIgQ09SRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjZjU5ZTBiJ1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMudmVyYkNvcmVUZXh0ID0gc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnR0lWRScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICczMHB4JyxcbiAgICAgICAgY29sb3I6ICcjZmVmM2M3J1xuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuZHJhZ0hpbnRUZXh0ID0gc2NlbmUuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnRHJhZyBjYWJsZSBvciB0YXAgdGVybWluYWwnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnIzk0YTNiOCdcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLnZlcmJIaXRab25lID0gc2NlbmUuYWRkLnpvbmUoMCwgMCwgMTUwLCA5MCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgIHRoaXMudmVyYkhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5sb2NrZWQpIHJldHVybjtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IHRydWU7XG4gICAgICBjb25zdCBsb2NhbCA9IHRoaXMud29ybGRUb0xvY2FsKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIHRoaXMuZHJhZ1ggPSBsb2NhbC54O1xuICAgICAgdGhpcy5kcmFnWSA9IGxvY2FsLnk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNhYmxlUGlja3VwKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFkZChbXG4gICAgICB0aGlzLmJvYXJkR2Z4LFxuICAgICAgdGhpcy52ZXJiVGl0bGVUZXh0LFxuICAgICAgdGhpcy52ZXJiQ29yZVRleHQsXG4gICAgICB0aGlzLmRyYWdIaW50VGV4dCxcbiAgICAgIHRoaXMudmVyYkhpdFpvbmUsXG4gICAgICB0aGlzLndpcmVHZngsXG4gICAgICB0aGlzLnNwYXJrR2Z4XG4gICAgXSk7XG5cbiAgICB0aGlzLnBvaW50ZXJNb3ZlSGFuZGxlciA9IChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIGNvbnN0IGxvY2FsID0gdGhpcy53b3JsZFRvTG9jYWwocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgdGhpcy5kcmFnWCA9IGxvY2FsLng7XG4gICAgICB0aGlzLmRyYWdZID0gbG9jYWwueTtcbiAgICAgIHRoaXMudXBkYXRlSG92ZXJGcm9tUG9pbnQobG9jYWwueCwgbG9jYWwueSk7XG4gICAgfTtcblxuICAgIHRoaXMucG9pbnRlclVwSGFuZGxlciA9IChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmcpIHJldHVybjtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgY29uc3QgbG9jYWwgPSB0aGlzLndvcmxkVG9Mb2NhbChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICBjb25zdCBoaXQgPSB0aGlzLmZpbmRUZXJtaW5hbEF0KGxvY2FsLngsIGxvY2FsLnkpO1xuICAgICAgaWYgKGhpdCAmJiAhdGhpcy5sb2NrZWQpIHtcbiAgICAgICAgdGhpcy5jb25uZWN0VG9UZXJtaW5hbChoaXQpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhckhvdmVycygpO1xuICAgIH07XG5cbiAgICBzY2VuZS5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCB0aGlzLnBvaW50ZXJNb3ZlSGFuZGxlcik7XG4gICAgc2NlbmUuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIHRoaXMucG9pbnRlclVwSGFuZGxlcik7XG4gIH1cblxuICBwdWJsaWMgZGVzdHJveShmcm9tU2NlbmU/OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY2VuZT8uaW5wdXQ/Lm9mZigncG9pbnRlcm1vdmUnLCB0aGlzLnBvaW50ZXJNb3ZlSGFuZGxlcik7XG4gICAgdGhpcy5zY2VuZT8uaW5wdXQ/Lm9mZigncG9pbnRlcnVwJywgdGhpcy5wb2ludGVyVXBIYW5kbGVyKTtcbiAgICB0aGlzLmNsZWFyVGVybWluYWxzKCk7XG4gICAgc3VwZXIuZGVzdHJveShmcm9tU2NlbmUpO1xuICB9XG5cbiAgcHJpdmF0ZSB3b3JsZFRvTG9jYWwod3g6IG51bWJlciwgd3k6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHsgeDogd3ggLSB0aGlzLngsIHk6IHd5IC0gdGhpcy55IH07XG4gIH1cblxuICBwdWJsaWMgc2V0TG9ja2VkKGxvY2tlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubG9ja2VkID0gbG9ja2VkO1xuICAgIGlmIChsb2NrZWQpIHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZyA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRQYW5lbFNpemUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBhbmVsVyA9IE1hdGgubWF4KDMwMCwgTWF0aC5yb3VuZCh3KSk7XG4gICAgdGhpcy5wYW5lbEggPSBNYXRoLm1heCgxNzUsIE1hdGgucm91bmQoaCkpO1xuICAgIHRoaXMubGF5b3V0Tm9kZXMoKTtcbiAgICB0aGlzLnJlZHJhd0JvYXJkKCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZERpc3BhdGNoKGJhc2VWZXJiOiBzdHJpbmcsIG9wdGlvbnM6IFBhcnRpY2xlT3B0aW9uW10pOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyVGVybWluYWxzKCk7XG4gICAgdGhpcy5jb25uZWN0ZWRUZXJtaW5hbCA9IG51bGw7XG4gICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5sb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLnZlcmJDb3JlVGV4dC5zZXRUZXh0KGJhc2VWZXJiKTtcblxuICAgIGNvbnN0IGlzQ29hcnNlID0gdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiYgd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIHRoaXMuZHJhZ0hpbnRUZXh0LnNldFRleHQoaXNDb2Fyc2UgPyAnVGFwIGEgcGFydGljbGUgb3IgZHJhZyB3aXJlJyA6ICdEcmFnIHdpcmUgb3IgY2xpY2sgWzFcdTIwMTM0XScpO1xuXG4gICAgb3B0aW9ucy5mb3JFYWNoKChvcHQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuc2NlbmUuYWRkLnpvbmUoMCwgMCwgMTQwLCA0OCkuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgY29uc3QgbGFiZWxUZXh0ID0gdGhpcy5zY2VuZS5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgb3B0LnBhcnRpY2xlLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzIxcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2Y4ZmFmYydcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgY29uc3Qga2V5QmFkZ2UgPSB0aGlzLnNjZW5lLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBgJHtpZHggKyAxfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjOTRhM2I4J1xuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnN0IG5vZGU6IFRlcm1pbmFsTm9kZSA9IHtcbiAgICAgICAgb3B0aW9uOiBvcHQsXG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIHc6IDE0MCxcbiAgICAgICAgaDogNDYsXG4gICAgICAgIGphY2tYOiAwLFxuICAgICAgICBqYWNrWTogMCxcbiAgICAgICAgaGl0Wm9uZSxcbiAgICAgICAgbGFiZWxUZXh0LFxuICAgICAgICBrZXlCYWRnZSxcbiAgICAgICAgaG92ZXJlZDogZmFsc2UsXG4gICAgICAgIHN0YXRlOiAnaWRsZSdcbiAgICAgIH07XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMubG9ja2VkKSB7XG4gICAgICAgICAgbm9kZS5ob3ZlcmVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnJlZHJhd0JvYXJkKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgICAgbm9kZS5ob3ZlcmVkID0gZmFsc2U7XG4gICAgICAgIHRoaXMucmVkcmF3Qm9hcmQoKTtcbiAgICAgIH0pO1xuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmxvY2tlZCkgcmV0dXJuO1xuICAgICAgICB0aGlzLmNvbm5lY3RUb1Rlcm1pbmFsKG5vZGUpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMudGVybWluYWxzLnB1c2gobm9kZSk7XG4gICAgICB0aGlzLmFkZChbaGl0Wm9uZSwgbGFiZWxUZXh0LCBrZXlCYWRnZV0pO1xuICAgIH0pO1xuXG4gICAgLy8gRW5zdXJlIHdpcmVzICYgc3BhcmtzIHN0YXkgb24gdG9wIG9mIGJvYXJkIGxhYmVsc1xuICAgIHRoaXMuYnJpbmdUb1RvcCh0aGlzLndpcmVHZngpO1xuICAgIHRoaXMuYnJpbmdUb1RvcCh0aGlzLnNwYXJrR2Z4KTtcblxuICAgIHRoaXMubGF5b3V0Tm9kZXMoKTtcbiAgICB0aGlzLnJlZHJhd0JvYXJkKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckJ5SW5kZXgoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmxvY2tlZCkgcmV0dXJuO1xuICAgIGNvbnN0IG5vZGUgPSB0aGlzLnRlcm1pbmFsc1tpbmRleF07XG4gICAgaWYgKG5vZGUpIHtcbiAgICAgIHRoaXMuY29ubmVjdFRvVGVybWluYWwobm9kZSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJCeVBhcnRpY2xlKHBhcnRpY2xlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5sb2NrZWQpIHJldHVybjtcbiAgICBjb25zdCBub2RlID0gdGhpcy50ZXJtaW5hbHMuZmluZCgodCkgPT4gdC5vcHRpb24ucGFydGljbGUudG9VcHBlckNhc2UoKSA9PT0gcGFydGljbGUudG9VcHBlckNhc2UoKSk7XG4gICAgaWYgKG5vZGUpIHtcbiAgICAgIHRoaXMuY29ubmVjdFRvVGVybWluYWwobm9kZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjb25uZWN0VG9UZXJtaW5hbChub2RlOiBUZXJtaW5hbE5vZGUpOiB2b2lkIHtcbiAgICB0aGlzLmNvbm5lY3RlZFRlcm1pbmFsID0gbm9kZTtcbiAgICB0aGlzLnRlcm1pbmFscy5mb3JFYWNoKCh0KSA9PiB7XG4gICAgICBpZiAodCAhPT0gbm9kZSAmJiB0LnN0YXRlICE9PSAnd3JvbmcnKSB0LnN0YXRlID0gJ2lkbGUnO1xuICAgIH0pO1xuICAgIG5vZGUuc3RhdGUgPSBub2RlLm9wdGlvbi5pc0NvcnJlY3QgPyAnY29ycmVjdCcgOiAnd3JvbmcnO1xuICAgIHRoaXMucmVkcmF3Qm9hcmQoKTtcbiAgICB0aGlzLmNhbGxiYWNrcy5vbldpcmVTZWxlY3Qobm9kZS5vcHRpb24pO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclRlcm1pbmFscygpOiB2b2lkIHtcbiAgICB0aGlzLnRlcm1pbmFscy5mb3JFYWNoKCh0KSA9PiB7XG4gICAgICB0LmhpdFpvbmUuZGVzdHJveSgpO1xuICAgICAgdC5sYWJlbFRleHQuZGVzdHJveSgpO1xuICAgICAgdC5rZXlCYWRnZS5kZXN0cm95KCk7XG4gICAgfSk7XG4gICAgdGhpcy50ZXJtaW5hbHMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJIb3ZlcnMoKTogdm9pZCB7XG4gICAgdGhpcy50ZXJtaW5hbHMuZm9yRWFjaCgodCkgPT4ge1xuICAgICAgdC5ob3ZlcmVkID0gZmFsc2U7XG4gICAgfSk7XG4gICAgdGhpcy5yZWRyYXdCb2FyZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIb3ZlckZyb21Qb2ludChseDogbnVtYmVyLCBseTogbnVtYmVyKTogdm9pZCB7XG4gICAgbGV0IGNoYW5nZWQgPSBmYWxzZTtcbiAgICB0aGlzLnRlcm1pbmFscy5mb3JFYWNoKCh0KSA9PiB7XG4gICAgICBjb25zdCBoaXQgPVxuICAgICAgICBNYXRoLmFicyhseCAtIHQueCkgPD0gdC53IC8gMiArIDE2ICYmIE1hdGguYWJzKGx5IC0gdC55KSA8PSB0LmggLyAyICsgNjtcbiAgICAgIGlmICh0LmhvdmVyZWQgIT09IGhpdCkge1xuICAgICAgICB0LmhvdmVyZWQgPSBoaXQ7XG4gICAgICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgICAgfVxuICAgIH0pO1xuICAgIGlmIChjaGFuZ2VkKSB0aGlzLnJlZHJhd0JvYXJkKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmRUZXJtaW5hbEF0KGx4OiBudW1iZXIsIGx5OiBudW1iZXIpOiBUZXJtaW5hbE5vZGUgfCBudWxsIHtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50ZXJtaW5hbHMpIHtcbiAgICAgIGlmIChNYXRoLmFicyhseCAtIHQueCkgPD0gdC53IC8gMiArIDIyICYmIE1hdGguYWJzKGx5IC0gdC55KSA8PSB0LmggLyAyICsgMTApIHtcbiAgICAgICAgcmV0dXJuIHQ7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXROb2RlcygpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5wYW5lbFc7XG4gICAgY29uc3QgaCA9IHRoaXMucGFuZWxIO1xuICAgIGNvbnN0IGh3ID0gdyAvIDI7XG5cbiAgICB0aGlzLnZlcmJCb3hXID0gTWF0aC5tYXgoMTA4LCBNYXRoLm1pbigxNTYsIE1hdGgucm91bmQodyAqIDAuMjkpKSk7XG4gICAgdGhpcy52ZXJiQm94SCA9IE1hdGgubWF4KDc2LCBNYXRoLm1pbigxMDYsIE1hdGgucm91bmQoaCAqIDAuNDIpKSk7XG4gICAgY29uc3QgdmVyYkNlbnRlclggPSAtaHcgKyAyMCArIHRoaXMudmVyYkJveFcgLyAyO1xuICAgIHRoaXMudmVyYkphY2tYID0gdmVyYkNlbnRlclggKyB0aGlzLnZlcmJCb3hXIC8gMiArIDY7XG4gICAgdGhpcy52ZXJiSmFja1kgPSAwO1xuXG4gICAgdGhpcy52ZXJiVGl0bGVUZXh0LnNldFBvc2l0aW9uKHZlcmJDZW50ZXJYLCAtdGhpcy52ZXJiQm94SCAvIDIgLSAxNCk7XG4gICAgdGhpcy52ZXJiQ29yZVRleHRcbiAgICAgIC5zZXRQb3NpdGlvbih2ZXJiQ2VudGVyWCwgMClcbiAgICAgIC5zZXRGb250U2l6ZShgJHtNYXRoLm1heCgyMiwgTWF0aC5taW4oMzIsIE1hdGgucm91bmQodGhpcy52ZXJiQm94VyAqIDAuMjIpKSl9cHhgKTtcbiAgICB0aGlzLmRyYWdIaW50VGV4dC5zZXRQb3NpdGlvbih2ZXJiQ2VudGVyWCwgdGhpcy52ZXJiQm94SCAvIDIgKyAxOCk7XG4gICAgdGhpcy52ZXJiSGl0Wm9uZS5zZXRQb3NpdGlvbih2ZXJiQ2VudGVyWCArIDgsIDApLnNldFNpemUodGhpcy52ZXJiQm94VyArIDI0LCB0aGlzLnZlcmJCb3hIICsgMjApO1xuXG4gICAgY29uc3QgY291bnQgPSB0aGlzLnRlcm1pbmFscy5sZW5ndGg7XG4gICAgaWYgKGNvdW50ID09PSAwKSByZXR1cm47XG5cbiAgICBjb25zdCB0ZXJtVyA9IE1hdGgubWF4KDExNiwgTWF0aC5taW4oMTc2LCBNYXRoLnJvdW5kKHcgKiAwLjM0KSkpO1xuICAgIGNvbnN0IGF2YWlsSCA9IGggLSAyNjtcbiAgICBjb25zdCBnYXAgPSBNYXRoLm1heCg2LCBNYXRoLm1pbigxMiwgTWF0aC5yb3VuZChoICogMC4wMzUpKSk7XG4gICAgY29uc3QgdGVybUggPSBNYXRoLm1heCg0MCwgTWF0aC5taW4oNTQsIE1hdGguZmxvb3IoKGF2YWlsSCAtIGdhcCAqIChjb3VudCAtIDEpKSAvIGNvdW50KSkpO1xuICAgIGNvbnN0IHRvdGFsU3RhY2tIID0gdGVybUggKiBjb3VudCArIGdhcCAqIChjb3VudCAtIDEpO1xuICAgIGNvbnN0IHN0YXJ0WSA9IC10b3RhbFN0YWNrSCAvIDIgKyB0ZXJtSCAvIDI7XG4gICAgY29uc3QgdGVybVggPSBodyAtIDE4IC0gdGVybVcgLyAyO1xuXG4gICAgdGhpcy50ZXJtaW5hbHMuZm9yRWFjaCgobm9kZSwgaWR4KSA9PiB7XG4gICAgICBub2RlLncgPSB0ZXJtVztcbiAgICAgIG5vZGUuaCA9IHRlcm1IO1xuICAgICAgbm9kZS54ID0gdGVybVg7XG4gICAgICBub2RlLnkgPSBzdGFydFkgKyBpZHggKiAodGVybUggKyBnYXApO1xuICAgICAgbm9kZS5qYWNrWCA9IHRlcm1YIC0gdGVybVcgLyAyIC0gNjtcbiAgICAgIG5vZGUuamFja1kgPSBub2RlLnk7XG5cbiAgICAgIG5vZGUuaGl0Wm9uZS5zZXRQb3NpdGlvbihub2RlLnggLSA2LCBub2RlLnkpLnNldFNpemUodGVybVcgKyAyMCwgTWF0aC5tYXgoNDQsIHRlcm1IKSk7XG4gICAgICBub2RlLmxhYmVsVGV4dFxuICAgICAgICAuc2V0UG9zaXRpb24obm9kZS54ICsgNiwgbm9kZS55KVxuICAgICAgICAuc2V0Rm9udFNpemUoYCR7TWF0aC5tYXgoMTcsIE1hdGgubWluKDIyLCBNYXRoLnJvdW5kKHRlcm1IICogMC40NSkpKX1weGApO1xuICAgICAgbm9kZS5rZXlCYWRnZS5zZXRQb3NpdGlvbihub2RlLnggKyB0ZXJtVyAvIDIgLSAxNCwgbm9kZS55KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3Qm9hcmQoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMucGFuZWxXO1xuICAgIGNvbnN0IGggPSB0aGlzLnBhbmVsSDtcbiAgICBjb25zdCBodyA9IHcgLyAyO1xuICAgIGNvbnN0IGhoID0gaCAvIDI7XG5cbiAgICB0aGlzLmJvYXJkR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBCcnVzaGVkIHNsYXRlIHN3aXRjaGJvYXJkIGNoYXNzaXNcbiAgICB0aGlzLmJvYXJkR2Z4LmZpbGxTdHlsZSgweDExMWEyNiwgMC45NCk7XG4gICAgdGhpcy5ib2FyZEdmeC5maWxsUm91bmRlZFJlY3QoLWh3LCAtaGgsIHcsIGgsIDE0KTtcbiAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZSgyLjUsIDB4Yzg4YTU1LCAwLjkpO1xuICAgIHRoaXMuYm9hcmRHZnguc3Ryb2tlUm91bmRlZFJlY3QoLWh3LCAtaGgsIHcsIGgsIDE0KTtcblxuICAgIC8vIFN1YnRsZSBicmFzcyBjb3JuZXIgcml2ZXRzXG4gICAgY29uc3Qgcml2ZXRzID0gW1xuICAgICAgWy1odyArIDEwLCAtaGggKyAxMF0sXG4gICAgICBbaHcgLSAxMCwgLWhoICsgMTBdLFxuICAgICAgWy1odyArIDEwLCBoaCAtIDEwXSxcbiAgICAgIFtodyAtIDEwLCBoaCAtIDEwXVxuICAgIF07XG4gICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHhkOTliNjYsIDAuOCk7XG4gICAgcml2ZXRzLmZvckVhY2goKFtyeCwgcnldKSA9PiB0aGlzLmJvYXJkR2Z4LmZpbGxDaXJjbGUocngsIHJ5LCAzLjUpKTtcblxuICAgIC8vIEZhaW50IGNpcmN1aXQgdHJhY2UgZ3VpZGUgbGluZXMgYmV0d2VlbiB2ZXJiIGphY2sgYW5kIHRlcm1pbmFsIGphY2tzXG4gICAgdGhpcy5ib2FyZEdmeC5saW5lU3R5bGUoMiwgMHgzMzQxNTUsIDAuNTUpO1xuICAgIHRoaXMudGVybWluYWxzLmZvckVhY2goKHQpID0+IHtcbiAgICAgIGNvbnN0IG1pZFggPSAodGhpcy52ZXJiSmFja1ggKyB0LmphY2tYKSAqIDAuNTtcbiAgICAgIHRoaXMuYm9hcmRHZngubGluZUJldHdlZW4odGhpcy52ZXJiSmFja1gsIHRoaXMudmVyYkphY2tZLCBtaWRYLCB0aGlzLnZlcmJKYWNrWSk7XG4gICAgICB0aGlzLmJvYXJkR2Z4LmxpbmVCZXR3ZWVuKG1pZFgsIHRoaXMudmVyYkphY2tZLCBtaWRYLCB0LmphY2tZKTtcbiAgICAgIHRoaXMuYm9hcmRHZngubGluZUJldHdlZW4obWlkWCwgdC5qYWNrWSwgdC5qYWNrWCwgdC5qYWNrWSk7XG4gICAgfSk7XG5cbiAgICAvLyBCYXNlIFZlcmIgQ29yZSBib3hcbiAgICBjb25zdCB2eCA9IHRoaXMudmVyYkphY2tYIC0gdGhpcy52ZXJiQm94VyAvIDIgLSA2O1xuICAgIHRoaXMuYm9hcmRHZnguZmlsbFN0eWxlKDB4MWUyOTNiLCAxKTtcbiAgICB0aGlzLmJvYXJkR2Z4LmZpbGxSb3VuZGVkUmVjdCh2eCAtIHRoaXMudmVyYkJveFcgLyAyLCAtdGhpcy52ZXJiQm94SCAvIDIsIHRoaXMudmVyYkJveFcsIHRoaXMudmVyYkJveEgsIDEwKTtcbiAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZSgyLjUsIDB4ZjU5ZTBiLCAwLjk1KTtcbiAgICB0aGlzLmJvYXJkR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KHZ4IC0gdGhpcy52ZXJiQm94VyAvIDIsIC10aGlzLnZlcmJCb3hIIC8gMiwgdGhpcy52ZXJiQm94VywgdGhpcy52ZXJiQm94SCwgMTApO1xuXG4gICAgLy8gQ29wcGVyIFZlcmIgSmFjayBzb2NrZXRcbiAgICB0aGlzLmJvYXJkR2Z4LmZpbGxTdHlsZSgweGQ5NzcwNiwgMSk7XG4gICAgdGhpcy5ib2FyZEdmeC5maWxsQ2lyY2xlKHRoaXMudmVyYkphY2tYLCB0aGlzLnZlcmJKYWNrWSwgMTEpO1xuICAgIHRoaXMuYm9hcmRHZnguZmlsbFN0eWxlKDB4MGYxNzJhLCAxKTtcbiAgICB0aGlzLmJvYXJkR2Z4LmZpbGxDaXJjbGUodGhpcy52ZXJiSmFja1gsIHRoaXMudmVyYkphY2tZLCA2KTtcbiAgICB0aGlzLmJvYXJkR2Z4LmxpbmVTdHlsZSgyLCAweGZlZjNjNywgMC44KTtcbiAgICB0aGlzLmJvYXJkR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLnZlcmJKYWNrWCwgdGhpcy52ZXJiSmFja1ksIDExKTtcblxuICAgIC8vIFBhcnRpY2xlIFRlcm1pbmFsIGJveGVzXG4gICAgdGhpcy50ZXJtaW5hbHMuZm9yRWFjaCgodCkgPT4ge1xuICAgICAgbGV0IGZpbGwgPSAweDFlMjkzYjtcbiAgICAgIGxldCBzdHJva2UgPSAweDM4YmRmODtcbiAgICAgIGxldCBsZWRDb2xvciA9IDB4NDc1NTY5O1xuXG4gICAgICBpZiAodC5zdGF0ZSA9PT0gJ2NvcnJlY3QnKSB7XG4gICAgICAgIGZpbGwgPSAweDA2NWY0NjtcbiAgICAgICAgc3Ryb2tlID0gMHgzNGQzOTk7XG4gICAgICAgIGxlZENvbG9yID0gMHgzNGQzOTk7XG4gICAgICB9IGVsc2UgaWYgKHQuc3RhdGUgPT09ICd3cm9uZycpIHtcbiAgICAgICAgZmlsbCA9IDB4N2MyZDEyO1xuICAgICAgICBzdHJva2UgPSAweGY5NzMxNjtcbiAgICAgICAgbGVkQ29sb3IgPSAweGY5NzMxNjtcbiAgICAgIH0gZWxzZSBpZiAodC5ob3ZlcmVkKSB7XG4gICAgICAgIGZpbGwgPSAweDE2NGU2MztcbiAgICAgICAgc3Ryb2tlID0gMHg2N2U4Zjk7XG4gICAgICAgIGxlZENvbG9yID0gMHgzOGJkZjg7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuYm9hcmRHZnguZmlsbFN0eWxlKGZpbGwsIDAuOTgpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsUm91bmRlZFJlY3QodC54IC0gdC53IC8gMiwgdC55IC0gdC5oIC8gMiwgdC53LCB0LmgsIDkpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5saW5lU3R5bGUodC5ob3ZlcmVkIHx8IHQuc3RhdGUgIT09ICdpZGxlJyA/IDIuNSA6IDEuNSwgc3Ryb2tlLCAwLjk1KTtcbiAgICAgIHRoaXMuYm9hcmRHZnguc3Ryb2tlUm91bmRlZFJlY3QodC54IC0gdC53IC8gMiwgdC55IC0gdC5oIC8gMiwgdC53LCB0LmgsIDkpO1xuXG4gICAgICAvLyBMZWZ0IGNvcHBlciBqYWNrIHNvY2tldFxuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHhjODhhNTUsIDEpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsQ2lyY2xlKHQuamFja1gsIHQuamFja1ksIDkpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsU3R5bGUoMHgwZjE3MmEsIDEpO1xuICAgICAgdGhpcy5ib2FyZEdmeC5maWxsQ2lyY2xlKHQuamFja1gsIHQuamFja1ksIDQuNSk7XG5cbiAgICAgIC8vIFN0YXR1cyBMRUQgZG90XG4gICAgICB0aGlzLmJvYXJkR2Z4LmZpbGxTdHlsZShsZWRDb2xvciwgMSk7XG4gICAgICB0aGlzLmJvYXJkR2Z4LmZpbGxDaXJjbGUodC54IC0gdC53IC8gMiArIDE0LCB0LnksIDQuNSk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdGljayhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZVRpbWUgKz0gZHQ7XG4gICAgdGhpcy53aXJlR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5zcGFya0dmeC5jbGVhcigpO1xuXG4gICAgbGV0IGVuZFggPSB0aGlzLnZlcmJKYWNrWCArIDIyO1xuICAgIGxldCBlbmRZID0gdGhpcy52ZXJiSmFja1kgKyAxODtcbiAgICBsZXQgd2lyZUNvbG9yID0gMHgzOGJkZjg7XG4gICAgbGV0IGdsb3dDb2xvciA9IDB4NjdlOGY5O1xuICAgIGxldCBoYXNBY3RpdmVXaXJlID0gZmFsc2U7XG5cbiAgICBpZiAodGhpcy5pc0RyYWdnaW5nKSB7XG4gICAgICBlbmRYID0gdGhpcy5kcmFnWDtcbiAgICAgIGVuZFkgPSB0aGlzLmRyYWdZO1xuICAgICAgd2lyZUNvbG9yID0gMHgzOGJkZjg7XG4gICAgICBnbG93Q29sb3IgPSAweGJhZTZmZDtcbiAgICAgIGhhc0FjdGl2ZVdpcmUgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jb25uZWN0ZWRUZXJtaW5hbCkge1xuICAgICAgZW5kWCA9IHRoaXMuY29ubmVjdGVkVGVybWluYWwuamFja1g7XG4gICAgICBlbmRZID0gdGhpcy5jb25uZWN0ZWRUZXJtaW5hbC5qYWNrWTtcbiAgICAgIGlmICh0aGlzLmNvbm5lY3RlZFRlcm1pbmFsLnN0YXRlID09PSAnY29ycmVjdCcpIHtcbiAgICAgICAgd2lyZUNvbG9yID0gMHgxMGI5ODE7XG4gICAgICAgIGdsb3dDb2xvciA9IDB4NmVlN2I3O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgd2lyZUNvbG9yID0gMHhmOTczMTY7XG4gICAgICAgIGdsb3dDb2xvciA9IDB4ZmVkN2FhO1xuICAgICAgfVxuICAgICAgaGFzQWN0aXZlV2lyZSA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKCFoYXNBY3RpdmVXaXJlKSB7XG4gICAgICAvLyBHZW50bGUgcHVsc2luZyBpbnZpdGF0aW9uIHJpbmcgb24gdmVyYiBqYWNrXG4gICAgICBjb25zdCByID0gMTIgKyBNYXRoLnNpbih0aGlzLnB1bHNlVGltZSAqIDUpICogMztcbiAgICAgIHRoaXMuc3BhcmtHZngubGluZVN0eWxlKDIsIDB4ZmJiZjI0LCAwLjU1ICsgTWF0aC5zaW4odGhpcy5wdWxzZVRpbWUgKiA1KSAqIDAuMzUpO1xuICAgICAgdGhpcy5zcGFya0dmeC5zdHJva2VDaXJjbGUodGhpcy52ZXJiSmFja1gsIHRoaXMudmVyYkphY2tZLCByKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEcmF3IHNtb290aCBzYWdnaW5nIHBhdGNoIGNhYmxlIHVzaW5nIHF1YWRyYXRpYyBiZXppZXIgc2FtcGxlZCBwb2ludHNcbiAgICBjb25zdCBzYWcgPSBNYXRoLm1pbig0OCwgTWF0aC5hYnMoZW5kWCAtIHRoaXMudmVyYkphY2tYKSAqIDAuMjIgKyAxNCk7XG4gICAgY29uc3QgY3RybFggPSAodGhpcy52ZXJiSmFja1ggKyBlbmRYKSAqIDAuNTtcbiAgICBjb25zdCBjdHJsWSA9ICh0aGlzLnZlcmJKYWNrWSArIGVuZFkpICogMC41ICsgc2FnO1xuXG4gICAgY29uc3QgcHRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+ID0gW107XG4gICAgY29uc3Qgc3RlcHMgPSAxODtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3Qgb210ID0gMSAtIHQ7XG4gICAgICBjb25zdCBweCA9IG9tdCAqIG9tdCAqIHRoaXMudmVyYkphY2tYICsgMiAqIG9tdCAqIHQgKiBjdHJsWCArIHQgKiB0ICogZW5kWDtcbiAgICAgIGNvbnN0IHB5ID0gb210ICogb210ICogdGhpcy52ZXJiSmFja1kgKyAyICogb210ICogdCAqIGN0cmxZICsgdCAqIHQgKiBlbmRZO1xuICAgICAgcHRzLnB1c2goeyB4OiBweCwgeTogcHkgfSk7XG4gICAgfVxuXG4gICAgLy8gT3V0ZXIgZ2xvd1xuICAgIHRoaXMud2lyZUdmeC5saW5lU3R5bGUoMTAsIHdpcmVDb2xvciwgMC4yOCk7XG4gICAgdGhpcy53aXJlR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMud2lyZUdmeC5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykgdGhpcy53aXJlR2Z4LmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgIHRoaXMud2lyZUdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBDb3JlIGNhYmxlXG4gICAgdGhpcy53aXJlR2Z4LmxpbmVTdHlsZSg0LjUsIHdpcmVDb2xvciwgMC45OCk7XG4gICAgdGhpcy53aXJlR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMud2lyZUdmeC5tb3ZlVG8ocHRzWzBdLngsIHB0c1swXS55KTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8IHB0cy5sZW5ndGg7IGkrKykgdGhpcy53aXJlR2Z4LmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgIHRoaXMud2lyZUdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBUcmF2ZWxpbmcgZWxlY3RyaWMgc2lnbmFsIHB1bHNlIGFsb25nIHRoZSB3aXJlXG4gICAgY29uc3QgcHVsc2VQb3MgPSAodGhpcy5wdWxzZVRpbWUgKiAxLjkpICUgMTtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1pbihwdHMubGVuZ3RoIC0gMSwgTWF0aC5mbG9vcihwdWxzZVBvcyAqIHB0cy5sZW5ndGgpKTtcbiAgICB0aGlzLnNwYXJrR2Z4LmZpbGxTdHlsZShnbG93Q29sb3IsIDAuOTUpO1xuICAgIHRoaXMuc3BhcmtHZnguZmlsbENpcmNsZShwdHNbaWR4XS54LCBwdHNbaWR4XS55LCA1LjUpO1xuXG4gICAgLy8gUGx1ZyBjYXBzIGF0IGJvdGggZW5kc1xuICAgIHRoaXMuc3BhcmtHZnguZmlsbFN0eWxlKDB4ZmVmM2M3LCAxKTtcbiAgICB0aGlzLnNwYXJrR2Z4LmZpbGxDaXJjbGUodGhpcy52ZXJiSmFja1gsIHRoaXMudmVyYkphY2tZLCA1KTtcbiAgICB0aGlzLnNwYXJrR2Z4LmZpbGxTdHlsZShnbG93Q29sb3IsIDEpO1xuICAgIHRoaXMuc3BhcmtHZnguZmlsbENpcmNsZShlbmRYLCBlbmRZLCA2KTtcblxuICAgIC8vIElmIHdyb25nIG1pc2hhcCwgZHJhdyBjcmFja2xpbmcgb3JhbmdlIHNwYXJrcyBhdCB0ZXJtaW5hbFxuICAgIGlmICh0aGlzLmNvbm5lY3RlZFRlcm1pbmFsICYmIHRoaXMuY29ubmVjdGVkVGVybWluYWwuc3RhdGUgPT09ICd3cm9uZycpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZyA9IHRoaXMucHVsc2VUaW1lICogMTIgKyAoaSAqIE1hdGguUEkpIC8gMjtcbiAgICAgICAgY29uc3QgZGlzdCA9IDEwICsgKCh0aGlzLnB1bHNlVGltZSAqIDQwICsgaSAqIDcpICUgMTIpO1xuICAgICAgICB0aGlzLnNwYXJrR2Z4LmxpbmVTdHlsZSgyLCAweGZlZjA4YSwgMC45KTtcbiAgICAgICAgdGhpcy5zcGFya0dmeC5saW5lQmV0d2VlbihcbiAgICAgICAgICBlbmRYICsgTWF0aC5jb3MoYW5nKSAqIDYsXG4gICAgICAgICAgZW5kWSArIE1hdGguc2luKGFuZykgKiA2LFxuICAgICAgICAgIGVuZFggKyBNYXRoLmNvcyhhbmcpICogZGlzdCxcbiAgICAgICAgICBlbmRZICsgTWF0aC5zaW4oYW5nKSAqIGRpc3RcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEFuY2hvclRpcCwgRGlzcGF0Y2hTY2VuYXJpbyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IERJU1BBVENIRVM6IERpc3BhdGNoU2NlbmFyaW9bXSA9IFtcbiAgLy8gU0hJRlQgMTogR0lWRSAmIFBVVCBjb3JlIHBhaXJzXG4gIHtcbiAgICBpZDogJ2dpdmVfdXAnLFxuICAgIHNoaWZ0OiAxLFxuICAgIHJlZ2lvbjogJ1RPS1lPIERFU0snLFxuICAgIGhlYWRsaW5lVGFnOiAnTUFSQVRIT04gVVBEQVRFJyxcbiAgICBiYXNlVmVyYjogJ0dJVkUnLFxuICAgIHRhcmdldFBhcnRpY2xlOiAnVVAnLFxuICAgIHNlbnRlbmNlQmVmb3JlOiAnRXZlbiBpbiBwb3VyaW5nIHJhaW4sIHRoZSBydW5uZXIgcmVmdXNlZCB0byAnLFxuICAgIHNlbnRlbmNlQWZ0ZXI6ICcgYmVmb3JlIHRoZSBmaW5pc2ggbGluZS4nLFxuICAgIGJyaWVmQ3VlOiAnSU5URU5ERUQ6IFN0b3AgdHJ5aW5nIC8gcXVpdCcsXG4gICAgYnJpZWZBbmltOiAncmVmdXNlX3F1aXQnLFxuICAgIGJyaWVmUHJvcDogJ21pYycsXG4gICAgYnJpZWZQb3NlOiAwLFxuICAgIHN1Y2Nlc3NDYXB0aW9uOiAnT04gQUlSISBcIkdpdmUgdXBcIiA9IHN0b3AgdHJ5aW5nIG9yIHF1aXQuJyxcbiAgICBtZWFuaW5nVGlwOiAnR0lWRSBVUCA9IHF1aXQgdHJ5aW5nJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnVVAnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIG1pc2hhcEFuaW06ICdyZWZ1c2VfcXVpdCcsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtaWMnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQ2xlYXIgZGlzcGF0Y2ghJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkdpdmUgdXBcIiBtZWFucyB0byBzdG9wIHRyeWluZyBvciBxdWl0LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnQVdBWScsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfaGFuZG91dF9zZWNyZXRzJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ2ZvbGRlcicsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdXSE9BISBIYW5kaW5nIG91dCBUT1AgU0VDUkVUIGZpbGVzIGZvciBmcmVlIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJHaXZlIGF3YXlcIiBtZWFucyB0byBoYW5kIG91dCBmb3IgZnJlZSBvciByZXZlYWwgYSBzZWNyZXQgXHUyMDE0IG5vdCBxdWl0ISdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnSU4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3dhdmVfZmxhZycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtaWMnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnT09QUyEgV2F2aW5nIGEgc3VycmVuZGVyIGZsYWcgdG8gZGVtYW5kcyEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiR2l2ZSBpblwiIG1lYW5zIHRvIGZpbmFsbHkgYWdyZWUgYWZ0ZXIgcmVzaXN0aW5nIHByZXNzdXJlLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnT1VUJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9wb3dlcl9vdXQnLFxuICAgICAgICBtaXNoYXBQcm9wOiAnbWljJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ1pBUCEgVGhlIHN0dWRpbyBtaWMgcmFuIG91dCBvZiBwb3dlciEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiR2l2ZSBvdXRcIiBtZWFucyB0byBzdG9wIHdvcmtpbmcgb3IgcnVuIG91dCBvZiBlbmVyZ3kuJ1xuICAgICAgfVxuICAgIF1cbiAgfSxcbiAge1xuICAgIGlkOiAnZ2l2ZV9hd2F5JyxcbiAgICBzaGlmdDogMSxcbiAgICByZWdpb246ICdMT05ET04gREVTSycsXG4gICAgaGVhZGxpbmVUYWc6ICdQUkVTUyBMRUFLJyxcbiAgICBiYXNlVmVyYjogJ0dJVkUnLFxuICAgIHRhcmdldFBhcnRpY2xlOiAnQVdBWScsXG4gICAgc2VudGVuY2VCZWZvcmU6ICdCZSBjYXJlZnVsIG5vdCB0byAnLFxuICAgIHNlbnRlbmNlQWZ0ZXI6ICcgdGhlIHN1cnByaXNlIGVuZGluZyBvZiB0aGUgZmVzdGl2YWwhJyxcbiAgICBicmllZkN1ZTogJ0lOVEVOREVEOiBSZXZlYWwgYSBzZWNyZXQgYWNjaWRlbnRhbGx5JyxcbiAgICBicmllZkFuaW06ICdsZWFrX3NlY3JldCcsXG4gICAgYnJpZWZQcm9wOiAnZm9sZGVyJyxcbiAgICBicmllZlBvc2U6IDEsXG4gICAgc3VjY2Vzc0NhcHRpb246ICdPTiBBSVIhIFwiR2l2ZSBhd2F5XCIgPSByZXZlYWwgYSBzZWNyZXQgKG9yIGRvbmF0ZSkuJyxcbiAgICBtZWFuaW5nVGlwOiAnR0lWRSBBV0FZID0gcmV2ZWFsIGEgc2VjcmV0JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnVVAnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3dhbGtfb2ZmJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ21pYycsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdXQUlUISBUaGUgcmVwb3J0ZXIganVzdCBxdWl0IGFuZCB3YWxrZWQgb2ZmIHNldCEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiR2l2ZSB1cFwiIG1lYW5zIHRvIHF1aXQgdHJ5aW5nLCBub3QgcmV2ZWFsIGEgc2VjcmV0LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnQVdBWScsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ2xlYWtfc2VjcmV0JyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ2ZvbGRlcicsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdDbGVhciBkaXNwYXRjaCEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiR2l2ZSBhd2F5XCIgbWVhbnMgdG8gcmV2ZWFsIGEgc2VjcmV0IG9yIGhhbmQgb3V0IGZvciBmcmVlLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnSU4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3dhdmVfZmxhZycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdmb2xkZXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnT09QUyEgU3VycmVuZGVyaW5nIHRvIHRoZSBjcm93ZCEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiR2l2ZSBpblwiIG1lYW5zIHRvIGNhdmUgdG8gcHJlc3N1cmUgYWZ0ZXIgYXJndWluZy4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ0JBQ0snLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3JldHVybl9taWMnLFxuICAgICAgICBtaXNoYXBQcm9wOiAnbWljJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0hNTSEgUG9saXRlbHkgcmV0dXJuaW5nIGEgYm9ycm93ZWQgbWljIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJHaXZlIGJhY2tcIiBtZWFucyB0byByZXR1cm4gc29tZXRoaW5nIHRvIGl0cyBvd25lci4nXG4gICAgICB9XG4gICAgXVxuICB9LFxuICB7XG4gICAgaWQ6ICdwdXRfb2ZmJyxcbiAgICBzaGlmdDogMSxcbiAgICByZWdpb246ICdQQVJJUyBERVNLJyxcbiAgICBoZWFkbGluZVRhZzogJ1NVTU1JVCBTQ0hFRFVMRScsXG4gICAgYmFzZVZlcmI6ICdQVVQnLFxuICAgIHRhcmdldFBhcnRpY2xlOiAnT0ZGJyxcbiAgICBzZW50ZW5jZUJlZm9yZTogJ0R1ZSB0byBoZWF2eSBzbm93LCBvZmZpY2lhbHMgaGFkIHRvICcsXG4gICAgc2VudGVuY2VBZnRlcjogJyB0aGUgb3V0ZG9vciBzdW1taXQgdW50aWwgTW9uZGF5LicsXG4gICAgYnJpZWZDdWU6ICdJTlRFTkRFRDogUG9zdHBvbmUgdG8gYSBsYXRlciBkYXRlJyxcbiAgICBicmllZkFuaW06ICdwb3N0cG9uZV9jYWxlbmRhcicsXG4gICAgYnJpZWZQcm9wOiAnY2FsZW5kYXInLFxuICAgIGJyaWVmUG9zZTogMixcbiAgICBzdWNjZXNzQ2FwdGlvbjogJ09OIEFJUiEgXCJQdXQgb2ZmXCIgPSBwb3N0cG9uZSBvciBkZWxheS4nLFxuICAgIG1lYW5pbmdUaXA6ICdQVVQgT0ZGID0gcG9zdHBvbmUgLyBkZWxheScsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09VVCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfc3ByYXlfY2FsZW5kYXInLFxuICAgICAgICBtaXNoYXBQcm9wOiAnZXh0aW5ndWlzaGVyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0ZPT09BTSEgU3ByYXlpbmcgdGhlIGNhbGVuZGFyIHdpdGggYW4gZXh0aW5ndWlzaGVyIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJQdXQgb3V0XCIgbWVhbnMgdG8gZXh0aW5ndWlzaCBhIGZpcmUsIG5vdCBkZWxheSBhIGRhdGUhJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdPTicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfd2Vhcl9jYWxlbmRhcicsXG4gICAgICAgIG1pc2hhcFByb3A6ICdjYWxlbmRhcicsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdIQUhBISBXZWFyaW5nIHRoZSB3YWxsIGNhbGVuZGFyIGxpa2UgYSBoYXQhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIlB1dCBvblwiIG1lYW5zIHRvIHdlYXIgY2xvdGhlcyBvciBhY2Nlc3Nvcmllcy4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09GRicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ3Bvc3Rwb25lX2NhbGVuZGFyJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ2NhbGVuZGFyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0NsZWFyIGRpc3BhdGNoIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJQdXQgb2ZmXCIgbWVhbnMgdG8gcG9zdHBvbmUgc29tZXRoaW5nIHRvIGEgbGF0ZXIgdGltZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ1VQJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9oYW5nX2hpZ2gnLFxuICAgICAgICBtaXNoYXBQcm9wOiAnY2FsZW5kYXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnV0hPQSEgTmFpbGluZyB0aGUgY2FsZW5kYXIgdXAgb24gdGhlIGNlaWxpbmchJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIlB1dCB1cFwiIG1lYW5zIHRvIGhhbmcsIHJhaXNlLCBvciBidWlsZCBzb21ldGhpbmcuJ1xuICAgICAgfVxuICAgIF1cbiAgfSxcbiAge1xuICAgIGlkOiAncHV0X291dCcsXG4gICAgc2hpZnQ6IDEsXG4gICAgcmVnaW9uOiAnU1lETkVZIERFU0snLFxuICAgIGhlYWRsaW5lVGFnOiAnU1RVRElPIFNBRkVUWScsXG4gICAgYmFzZVZlcmI6ICdQVVQnLFxuICAgIHRhcmdldFBhcnRpY2xlOiAnT1VUJyxcbiAgICBzZW50ZW5jZUJlZm9yZTogJ1F1aWNrIGZpcmVmaWdodGVycyBhcnJpdmVkIHRvICcsXG4gICAgc2VudGVuY2VBZnRlcjogJyB0aGUgc21hbGwgYnJ1c2ggZmlyZSBuZWFyIHRoZSBwYXJrLicsXG4gICAgYnJpZWZDdWU6ICdJTlRFTkRFRDogRXh0aW5ndWlzaCBhIGZpcmUnLFxuICAgIGJyaWVmQW5pbTogJ2V4dGluZ3Vpc2hfZmlyZScsXG4gICAgYnJpZWZQcm9wOiAnZXh0aW5ndWlzaGVyJyxcbiAgICBicmllZlBvc2U6IDAsXG4gICAgc3VjY2Vzc0NhcHRpb246ICdPTiBBSVIhIFwiUHV0IG91dFwiID0gZXh0aW5ndWlzaCBmbGFtZXMuJyxcbiAgICBtZWFuaW5nVGlwOiAnUFVUIE9VVCA9IGV4dGluZ3Vpc2ggYSBmaXJlJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnT0ZGJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9kZWxheV9maXJlJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ2NhbGVuZGFyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ09IIE5PISBTY2hlZHVsaW5nIHRoZSBmaXJlIGZvciBuZXh0IFR1ZXNkYXkhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIlB1dCBvZmZcIiBtZWFucyB0byBwb3N0cG9uZSBcdTIwMTQgeW91IGNhbm5vdCByZXNjaGVkdWxlIGEgZmlyZSEnXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09VVCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ2V4dGluZ3Vpc2hfZmlyZScsXG4gICAgICAgIG1pc2hhcFByb3A6ICdleHRpbmd1aXNoZXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQ2xlYXIgZGlzcGF0Y2ghJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIlB1dCBvdXRcIiBtZWFucyB0byBleHRpbmd1aXNoIGEgZmlyZSBvciBsaWdodC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ0RPV04nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3NldF9kb3duJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ2V4dGluZ3Vpc2hlcicsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdXQUlUISBHZW50bHkgc2V0dGluZyB0aGUgZXh0aW5ndWlzaGVyIG9uIHRoZSBmbG9vciEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiUHV0IGRvd25cIiBtZWFucyB0byBwbGFjZSBzb21ldGhpbmcgb250byBhIHN1cmZhY2UuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdBV0FZJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9zdHVmZl9kcmF3ZXInLFxuICAgICAgICBtaXNoYXBQcm9wOiAnZXh0aW5ndWlzaGVyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ1lJS0VTISBUcnlpbmcgdG8gc3RvcmUgdGhlIGZpcmUgaW4gYSBkcmF3ZXIhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIlB1dCBhd2F5XCIgbWVhbnMgdG8gdGlkeSB1cCBvciBzdG9yZSBzb21ldGhpbmcgaW4gaXRzIHBsYWNlLidcbiAgICAgIH1cbiAgICBdXG4gIH0sXG5cbiAgLy8gU0hJRlQgMjogTE9PSyAmIENBUlJZIHBhaXJzXG4gIHtcbiAgICBpZDogJ2xvb2tfaW50bycsXG4gICAgc2hpZnQ6IDIsXG4gICAgcmVnaW9uOiAnTkFJUk9CSSBERVNLJyxcbiAgICBoZWFkbGluZVRhZzogJ1NDSUVOQ0UgTVlTVEVSWScsXG4gICAgYmFzZVZlcmI6ICdMT09LJyxcbiAgICB0YXJnZXRQYXJ0aWNsZTogJ0lOVE8nLFxuICAgIHNlbnRlbmNlQmVmb3JlOiAnTWFyaW5lIGJpb2xvZ2lzdHMgd2lsbCAnLFxuICAgIHNlbnRlbmNlQWZ0ZXI6ICcgd2h5IHRoZSBjb3JhbCByZWVmIHN0YXJ0ZWQgZ2xvd2luZy4nLFxuICAgIGJyaWVmQ3VlOiAnSU5URU5ERUQ6IEludmVzdGlnYXRlIGNhcmVmdWxseScsXG4gICAgYnJpZWZBbmltOiAnaW5zcGVjdF9jbHVlJyxcbiAgICBicmllZlByb3A6ICdtYWduaWZpZXInLFxuICAgIGJyaWVmUG9zZTogMixcbiAgICBzdWNjZXNzQ2FwdGlvbjogJ09OIEFJUiEgXCJMb29rIGludG9cIiA9IGludmVzdGlnYXRlIG9yIGV4YW1pbmUuJyxcbiAgICBtZWFuaW5nVGlwOiAnTE9PSyBJTlRPID0gaW52ZXN0aWdhdGUnLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdVUCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfc3RhcmVfY2VpbGluZycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtYWduaWZpZXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQk9OSyEgU3RhcmluZyBhdCB0aGUgY2VpbGluZyBhbmQgdHJpcHBpbmcgb3ZlciB0aGUgY2x1ZSEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiTG9vayB1cFwiIG1lYW5zIHRvIGdhemUgdXB3YXJkIG9yIHNlYXJjaCBhIHJlZmVyZW5jZSBib29rLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnSU5UTycsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ2luc3BlY3RfY2x1ZScsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtYWduaWZpZXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQ2xlYXIgZGlzcGF0Y2ghJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkxvb2sgaW50b1wiIG1lYW5zIHRvIGludmVzdGlnYXRlIGEgbXlzdGVyeSBvciBwcm9ibGVtLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnT1VUJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9kdWNrX2RhbmdlcicsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtYWduaWZpZXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnRFVDSyEgWWVsbGluZyBcIldBVENIIE9VVCFcIiBhbmQgZGl2aW5nIHVuZGVyIHRoZSBkZXNrIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJMb29rIG91dFwiIGlzIGEgd2FybmluZyBmb3Igc3VkZGVuIGRhbmdlci4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ0FGVEVSJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF90dWNrX2JhYnknLFxuICAgICAgICBtaXNoYXBQcm9wOiAnbWFnbmlmaWVyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0FXVyEgVHVja2luZyB0aGUgY2x1ZSBpbiBmb3IgYSBjb3p5IG5hcCEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiTG9vayBhZnRlclwiIG1lYW5zIHRvIHRha2UgY2FyZSBvZiBzb21lb25lIG9yIHNvbWV0aGluZy4nXG4gICAgICB9XG4gICAgXVxuICB9LFxuICB7XG4gICAgaWQ6ICdsb29rX3VwJyxcbiAgICBzaGlmdDogMixcbiAgICByZWdpb246ICdDQUlSTyBERVNLJyxcbiAgICBoZWFkbGluZVRhZzogJ0ZBQ1QgQ0hFQ0snLFxuICAgIGJhc2VWZXJiOiAnTE9PSycsXG4gICAgdGFyZ2V0UGFydGljbGU6ICdVUCcsXG4gICAgc2VudGVuY2VCZWZvcmU6ICdCZWZvcmUgZ29pbmcgbGl2ZSwgdGhlIGVkaXRvciBzdG9wcGVkIHRvICcsXG4gICAgc2VudGVuY2VBZnRlcjogJyB0aGUgZXhhY3Qgc3BlbGxpbmcgaW4gdGhlIGF0bGFzLicsXG4gICAgYnJpZWZDdWU6ICdJTlRFTkRFRDogU2VhcmNoIGZvciBhIGZhY3QgaW4gYSBib29rJyxcbiAgICBicmllZkFuaW06ICdsb29rdXBfYm9vaycsXG4gICAgYnJpZWZQcm9wOiAncnVsZWJvb2snLFxuICAgIGJyaWVmUG9zZTogMixcbiAgICBzdWNjZXNzQ2FwdGlvbjogJ09OIEFJUiEgXCJMb29rIHVwXCIgPSBzZWFyY2ggZm9yIGluZm8gaW4gYSByZWZlcmVuY2UuJyxcbiAgICBtZWFuaW5nVGlwOiAnTE9PSyBVUCA9IHNlYXJjaCBhIHJlZmVyZW5jZScsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ0lOVE8nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX2hlYWRfaW5zaWRlJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ21hZ25pZmllcicsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdXSE9BISBJbnZlc3RpZ2F0aW5nIHRoZSBpbnNpZGUgb2YgdGhlIGRlc2shJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkxvb2sgaW50b1wiIG1lYW5zIHRvIGludmVzdGlnYXRlIGFuIGV2ZW50IG9yIHByb2JsZW0uJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdPVkVSJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9nbGFuY2Vfb3ZlcicsXG4gICAgICAgIG1pc2hhcFByb3A6ICdydWxlYm9vaycsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdaT09NISBTa2ltbWluZyByaWdodCBwYXN0IHRoZSB3b3JkIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJMb29rIG92ZXJcIiBtZWFucyB0byBxdWlja2x5IGluc3BlY3Qgb3IgZ2xhbmNlIGFjcm9zcy4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ1VQJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbG9va3VwX2Jvb2snLFxuICAgICAgICBtaXNoYXBQcm9wOiAncnVsZWJvb2snLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQ2xlYXIgZGlzcGF0Y2ghJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkxvb2sgdXBcIiBtZWFucyB0byBmaW5kIGEgc3BlY2lmaWMgZmFjdCBpbiBhIGJvb2sgb3IgZGF0YWJhc2UuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdET1dOJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9zdGFyZV9zaG9lcycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdydWxlYm9vaycsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdITU0hIFN0YXJpbmcgZ2x1bWx5IGF0IHRoZWlyIG93biBzaG9lcyEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiTG9vayBkb3duXCIgbWVhbnMgdG8gZ2F6ZSBkb3dud2FyZCB0b3dhcmQgdGhlIGZsb29yLidcbiAgICAgIH1cbiAgICBdXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhcnJ5X291dCcsXG4gICAgc2hpZnQ6IDIsXG4gICAgcmVnaW9uOiAnTElNQSBERVNLJyxcbiAgICBoZWFkbGluZVRhZzogJ1dFQVRIRVIgTEFVTkNIJyxcbiAgICBiYXNlVmVyYjogJ0NBUlJZJyxcbiAgICB0YXJnZXRQYXJ0aWNsZTogJ09VVCcsXG4gICAgc2VudGVuY2VCZWZvcmU6ICdUaGUgZW5naW5lZXJpbmcgY3JldyB3aWxsICcsXG4gICAgc2VudGVuY2VBZnRlcjogJyB0aGUgc29sYXItYmFsbG9vbiB0ZXN0IGF0IGRhd24uJyxcbiAgICBicmllZkN1ZTogJ0lOVEVOREVEOiBQZXJmb3JtIC8gY29tcGxldGUgYSBwbGFuJyxcbiAgICBicmllZkFuaW06ICdleGVjdXRlX3BsYW4nLFxuICAgIGJyaWVmUHJvcDogJ3J1bGVib29rJyxcbiAgICBicmllZlBvc2U6IDAsXG4gICAgc3VjY2Vzc0NhcHRpb246ICdPTiBBSVIhIFwiQ2Fycnkgb3V0XCIgPSBleGVjdXRlIGEgcGxhbiBvciBleHBlcmltZW50LicsXG4gICAgbWVhbmluZ1RpcDogJ0NBUlJZIE9VVCA9IHBlcmZvcm0gYSBwbGFuJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnT1VUJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBtaXNoYXBBbmltOiAnZXhlY3V0ZV9wbGFuJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ3J1bGVib29rJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0NsZWFyIGRpc3BhdGNoIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJDYXJyeSBvdXRcIiBtZWFucyB0byBwZXJmb3JtIG9yIGNvbXBsZXRlIGEgdGFzayBvciBwbGFuLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnT04nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3RhbGtfZGFyaycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtaWMnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQkxBSCBCTEFIISBTdGlsbCB0YWxraW5nIGFmdGVyIHRoZSBsaWdodHMgdHVybiBvZmYhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkNhcnJ5IG9uXCIgbWVhbnMgdG8ga2VlcCBjb250aW51aW5nIGFuIGFjdGl2aXR5LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnT0ZGJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9saWZ0X2Rlc2snLFxuICAgICAgICBtaXNoYXBQcm9wOiAnZm9sZGVyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0hFQVZFISBMaWZ0aW5nIHRoZSB3aG9sZSBuZXdzIGRlc2sgYXdheSEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiQ2Fycnkgb2ZmXCIgbWVhbnMgdG8gbGlmdCBzb21ldGhpbmcgYXdheSBvciBwdWxsIG9mZiBhIGJvbGQgZmVhdC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09WRVInLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3N0YWNrX2JveGVzJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ2ZvbGRlcicsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdUT1dFUiEgU3RhY2tpbmcgeWVzdGVyZGF5XFwncyBib3hlcyBvbnRvIHRvZGF5IScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJDYXJyeSBvdmVyXCIgbWVhbnMgdG8gdHJhbnNmZXIgc29tZXRoaW5nIHRvIGEgbGF0ZXIgcGVyaW9kLidcbiAgICAgIH1cbiAgICBdXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhcnJ5X29uJyxcbiAgICBzaGlmdDogMixcbiAgICByZWdpb246ICdUT1JPTlRPIERFU0snLFxuICAgIGhlYWRsaW5lVGFnOiAnTElWRSBCUk9BRENBU1QnLFxuICAgIGJhc2VWZXJiOiAnQ0FSUlknLFxuICAgIHRhcmdldFBhcnRpY2xlOiAnT04nLFxuICAgIHNlbnRlbmNlQmVmb3JlOiAnRXZlbiB3aGVuIGEgcGhvbmUgcmFuZyBiYWNrc3RhZ2UsIHRoZSBob3N0IGRlY2lkZWQgdG8gJyxcbiAgICBzZW50ZW5jZUFmdGVyOiAnIGNhbG1seSB3aXRoIHRoZSBpbnRlcnZpZXcuJyxcbiAgICBicmllZkN1ZTogJ0lOVEVOREVEOiBDb250aW51ZSB3aXRob3V0IHN0b3BwaW5nJyxcbiAgICBicmllZkFuaW06ICdrZWVwX2Jyb2FkY2FzdGluZycsXG4gICAgYnJpZWZQcm9wOiAnbWljJyxcbiAgICBicmllZlBvc2U6IDAsXG4gICAgc3VjY2Vzc0NhcHRpb246ICdPTiBBSVIhIFwiQ2Fycnkgb25cIiA9IGtlZXAgZ29pbmcgc3RlYWRpbHkuJyxcbiAgICBtZWFuaW5nVGlwOiAnQ0FSUlkgT04gPSBjb250aW51ZScsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09VVCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfY2FycnlfbWljX291dCcsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtaWMnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnV0FJVCEgQm94aW5nIHVwIHRoZSBtaWMgYW5kIGhhdWxpbmcgaXQgb3V0c2lkZSEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiQ2Fycnkgb3V0XCIgbWVhbnMgdG8gZXhlY3V0ZSBhIHBsYW4gb3IgbGl0ZXJhbGx5IGNhcnJ5IG91dHNpZGUuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdBV0FZJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9wYXJ0eV93aWxkJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ21lZ2FwaG9uZScsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdXT09IT08hIEdldHRpbmcgd2lsZGx5IGNhcnJpZWQgYXdheSBkYW5jaW5nIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJHZXQgY2FycmllZCBhd2F5XCIgbWVhbnMgdG8gbG9zZSBzZWxmLWNvbnRyb2wgZnJvbSBleGNpdGVtZW50LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnT04nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIG1pc2hhcEFuaW06ICdrZWVwX2Jyb2FkY2FzdGluZycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtaWMnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQ2xlYXIgZGlzcGF0Y2ghJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkNhcnJ5IG9uXCIgbWVhbnMgdG8gY29udGludWUgZG9pbmcgc29tZXRoaW5nLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnVEhST1VHSCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfc3F1ZWV6ZV9kb29yJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ2ZvbGRlcicsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdTUVVFRVpFISBXZWRnaW5nIGdpYW50IHByb3BzIHRocm91Z2ggdGhlIGRvb3IhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkNhcnJ5IHRocm91Z2hcIiBtZWFucyB0byBmaW5pc2ggYSB0b3VnaCBwcm9taXNlIHRvIHRoZSBlbmQuJ1xuICAgICAgfVxuICAgIF1cbiAgfSxcblxuICAvLyBTSElGVCAzOiBJZGlvbWF0aWMgcHJlcG9zaXRpb25zICYgaGlnaC12YWx1ZSBHNVx1MjAxM0c4IHZlcmJzXG4gIHtcbiAgICBpZDogJ2NvbXBseV93aXRoJyxcbiAgICBzaGlmdDogMyxcbiAgICByZWdpb246ICdTRU9VTCBERVNLJyxcbiAgICBoZWFkbGluZVRhZzogJ0FWSUFUSU9OIFJVTEVTJyxcbiAgICBiYXNlVmVyYjogJ0NPTVBMWScsXG4gICAgdGFyZ2V0UGFydGljbGU6ICdXSVRIJyxcbiAgICBzZW50ZW5jZUJlZm9yZTogJ0FsbCBkcm9uZSBwaWxvdHMgbXVzdCAnLFxuICAgIHNlbnRlbmNlQWZ0ZXI6ICcgdGhlIG5ldyBhaXJwb3J0IHNhZmV0eSBydWxlcy4nLFxuICAgIGJyaWVmQ3VlOiAnSU5URU5ERUQ6IE9iZXkgLyBmb2xsb3cgcmVndWxhdGlvbnMnLFxuICAgIGJyaWVmQW5pbTogJ2ZvbGxvd19ydWxlcycsXG4gICAgYnJpZWZQcm9wOiAncnVsZWJvb2snLFxuICAgIGJyaWVmUG9zZTogMyxcbiAgICBzdWNjZXNzQ2FwdGlvbjogJ09OIEFJUiEgXCJDb21wbHkgd2l0aFwiID0gb2JleSBydWxlcyBvciBzdGFuZGFyZHMuJyxcbiAgICBtZWFuaW5nVGlwOiAnQ09NUExZIFdJVEggPSBvYmV5IHJ1bGVzJyxcbiAgICBvcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnVE8nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX2dsdWVfd2FsbCcsXG4gICAgICAgIG1pc2hhcFByb3A6ICdydWxlYm9vaycsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdTUExBVCEgR2x1aW5nIHRoZSBydWxlYm9vayBvbnRvIHRoZSBzdHVkaW8gd2FsbCEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ0luIEVuZ2xpc2gsIFwiY29tcGx5XCIgYWx3YXlzIHRha2VzIHRoZSBwcmVwb3NpdGlvbiBcIndpdGhcIiwgbmV2ZXIgXCJ0b1wiISdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnV0lUSCcsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ2ZvbGxvd19ydWxlcycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdydWxlYm9vaycsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdDbGVhciBkaXNwYXRjaCEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiQ29tcGx5IHdpdGhcIiBpcyB0aGUgZXhhY3QgaWRpb21hdGljIHBhaXIgbWVhbmluZyB0byBvYmV5IHJ1bGVzLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnRk9SJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9ib3dfYm9vaycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdydWxlYm9vaycsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdUQS1EQSEgQm93aW5nIGRyYW1hdGljYWxseSB0byB0aGUgcnVsZWJvb2shJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdXZSBcImNvbXBseSB3aXRoXCIgcmVndWxhdGlvbnMgXHUyMDE0IFwiZm9yXCIgZG9lcyBub3QgcGFpciB3aXRoIGNvbXBseS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09OJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9zdGFuZF9ib29rJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ3J1bGVib29rJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ1dPQkJMRSEgQmFsYW5jaW5nIG9uIHRvcCBvZiB0aGUgcnVsZWJvb2shJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkNvbXBseSB3aXRoXCIgbWVhbnMgdG8gZm9sbG93IHJ1bGVzLCBub3Qgc3RhbmQgb24gdGhlbSEnXG4gICAgICB9XG4gICAgXVxuICB9LFxuICB7XG4gICAgaWQ6ICdnaXZlX2luJyxcbiAgICBzaGlmdDogMyxcbiAgICByZWdpb246ICdNQURSSUQgREVTSycsXG4gICAgaGVhZGxpbmVUYWc6ICdDSVRZIENPVU5DSUwnLFxuICAgIGJhc2VWZXJiOiAnR0lWRScsXG4gICAgdGFyZ2V0UGFydGljbGU6ICdJTicsXG4gICAgc2VudGVuY2VCZWZvcmU6ICdBZnRlciBob3VycyBvZiBkZWJhdGUsIHRoZSBjb21taXR0ZWUgZmluYWxseSBoYWQgdG8gJyxcbiAgICBzZW50ZW5jZUFmdGVyOiAnIHRvIHRoZSBzdHVkZW50c1xcJyBiaWtlLWxhbmUgcmVxdWVzdC4nLFxuICAgIGJyaWVmQ3VlOiAnSU5URU5ERUQ6IEFncmVlIGFmdGVyIHJlc2lzdGluZyBwcmVzc3VyZScsXG4gICAgYnJpZWZBbmltOiAnc3VycmVuZGVyX3N0YW1wJyxcbiAgICBicmllZlByb3A6ICdmb2xkZXInLFxuICAgIGJyaWVmUG9zZTogMixcbiAgICBzdWNjZXNzQ2FwdGlvbjogJ09OIEFJUiEgXCJHaXZlIGluXCIgPSBmaW5hbGx5IHlpZWxkIGFmdGVyIHJlc2lzdGluZy4nLFxuICAgIG1lYW5pbmdUaXA6ICdHSVZFIElOID0geWllbGQgdG8gcHJlc3N1cmUnLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdJTicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ3N1cnJlbmRlcl9zdGFtcCcsXG4gICAgICAgIG1pc2hhcFByb3A6ICdmb2xkZXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQ2xlYXIgZGlzcGF0Y2ghJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkdpdmUgaW5cIiBtZWFucyB0byBzdG9wIHJlc2lzdGluZyBhbmQgYWdyZWUuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdBV0FZJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9oYW5kb3V0X3NlY3JldHMnLFxuICAgICAgICBtaXNoYXBQcm9wOiAnZm9sZGVyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0ZSRUVCSUVTISBUb3NzaW5nIGNpdHkgYmx1ZXByaW50cyBpbnRvIHRoZSBzdHJlZXQhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkdpdmUgYXdheVwiIG1lYW5zIHRvIGRvbmF0ZSBmb3IgZnJlZSBvciByZXZlYWwgYSBzZWNyZXQuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdPRkYnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX3N0aW5rX211ZycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtaWMnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnUEhFVyEgU2VuZGluZyBvdXQgZ2lhbnQgY2xvdWRzIG9mIG15c3Rlcnkgc3RlYW0hJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkdpdmUgb2ZmXCIgbWVhbnMgdG8gZW1pdCBhIHNtZWxsLCBoZWF0LCBvciBsaWdodC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ1VQJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF93YWxrX29mZicsXG4gICAgICAgIG1pc2hhcFByb3A6ICdtaWMnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQllFISBRdWl0dGluZyB0aGUgd2hvbGUgbWVldGluZyBhbmQgbGVhdmluZyEnLFxuICAgICAgICBleHBsYW5hdGlvbjogJ1wiR2l2ZSB1cFwiIG1lYW5zIHRvIHF1aXQgYSB0YXNrLCBub3QgeWllbGQgdG8gYSByZXF1ZXN0LidcbiAgICAgIH1cbiAgICBdXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NhbGxfb2ZmJyxcbiAgICBzaGlmdDogMyxcbiAgICByZWdpb246ICdNVU1CQUkgREVTSycsXG4gICAgaGVhZGxpbmVUYWc6ICdTVEFESVVNIEFMRVJUJyxcbiAgICBiYXNlVmVyYjogJ0NBTEwnLFxuICAgIHRhcmdldFBhcnRpY2xlOiAnT0ZGJyxcbiAgICBzZW50ZW5jZUJlZm9yZTogJ0JlY2F1c2Ugb2YgdGhlIGxpZ2h0bmluZyBzdG9ybSwgcmVmZXJlZXMgZGVjaWRlZCB0byAnLFxuICAgIHNlbnRlbmNlQWZ0ZXI6ICcgdG9uaWdodFxcJ3MgY3JpY2tldCBtYXRjaC4nLFxuICAgIGJyaWVmQ3VlOiAnSU5URU5ERUQ6IENhbmNlbCBhIHBsYW5uZWQgZXZlbnQnLFxuICAgIGJyaWVmQW5pbTogJ2NhbmNlbF9ldmVudCcsXG4gICAgYnJpZWZQcm9wOiAncGhvbmUnLFxuICAgIGJyaWVmUG9zZTogMCxcbiAgICBzdWNjZXNzQ2FwdGlvbjogJ09OIEFJUiEgXCJDYWxsIG9mZlwiID0gY2FuY2VsIGEgcGxhbm5lZCBldmVudC4nLFxuICAgIG1lYW5pbmdUaXA6ICdDQUxMIE9GRiA9IGNhbmNlbCBhbiBldmVudCcsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09VVCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfc2hvdXRfbWVnYXBob25lJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ21lZ2FwaG9uZScsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdIRVkgWU9VISBTaG91dGluZyByYW5kb20gbmFtZXMgd2l0aCBhIGJ1bGxob3JuIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJDYWxsIG91dFwiIG1lYW5zIHRvIHNob3V0IGxvdWRseSBvciBjaGFsbGVuZ2Ugc29tZW9uZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ0lOJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9jYWxsX3NpY2snLFxuICAgICAgICBtaXNoYXBQcm9wOiAncGhvbmUnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQUNIT08hIFBob25pbmcgdGhlIG9mZmljZSB0byBjYWxsIGluIHNpY2shJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkNhbGwgaW5cIiBtZWFucyB0byBwaG9uZSB3b3JrIG9yIHN1bW1vbiBhbiBleHBlcnQuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdPRkYnLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIG1pc2hhcEFuaW06ICdjYW5jZWxfZXZlbnQnLFxuICAgICAgICBtaXNoYXBQcm9wOiAncGhvbmUnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnQ2xlYXIgZGlzcGF0Y2ghJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkNhbGwgb2ZmXCIgbWVhbnMgdG8gY2FuY2VsIGEgc2NoZWR1bGVkIGV2ZW50LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHBhcnRpY2xlOiAnVVAnLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBtaXNoYXBBbmltOiAnbWlzaGFwX2NoYXRfbHVuY2gnLFxuICAgICAgICBtaXNoYXBQcm9wOiAncGhvbmUnLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnSEkgTU9NISBDaGF0dGluZyBjYXN1YWxseSBvbiB0aGUgc3R1ZGlvIGhvdGxpbmUhJyxcbiAgICAgICAgZXhwbGFuYXRpb246ICdcIkNhbGwgdXBcIiBtZWFucyB0byB0ZWxlcGhvbmUgc29tZW9uZSBmb3IgYSBjb252ZXJzYXRpb24uJ1xuICAgICAgfVxuICAgIF1cbiAgfSxcbiAge1xuICAgIGlkOiAndHVybl9kb3duJyxcbiAgICBzaGlmdDogMyxcbiAgICByZWdpb246ICdSRVlLSkFWSUsgREVTSycsXG4gICAgaGVhZGxpbmVUYWc6ICdGSU5BTCBTQ09PUCcsXG4gICAgYmFzZVZlcmI6ICdUVVJOJyxcbiAgICB0YXJnZXRQYXJ0aWNsZTogJ0RPV04nLFxuICAgIHNlbnRlbmNlQmVmb3JlOiAnVGhlIGhvbmVzdCBtYXlvciBjaG9zZSB0byAnLFxuICAgIHNlbnRlbmNlQWZ0ZXI6ICcgdGhlIHNoYWR5IHNwb25zb3JcXCdzIG9mZmVyIHJpZ2h0IGF3YXkuJyxcbiAgICBicmllZkN1ZTogJ0lOVEVOREVEOiBQb2xpdGVseSByZWplY3QgYW4gb2ZmZXInLFxuICAgIGJyaWVmQW5pbTogJ3JlamVjdF9vZmZlcicsXG4gICAgYnJpZWZQcm9wOiAnZm9sZGVyJyxcbiAgICBicmllZlBvc2U6IDAsXG4gICAgc3VjY2Vzc0NhcHRpb246ICdPTiBBSVIhIFwiVHVybiBkb3duXCIgPSByZWZ1c2Ugb3IgcmVqZWN0IGFuIG9mZmVyLicsXG4gICAgbWVhbmluZ1RpcDogJ1RVUk4gRE9XTiA9IHJlamVjdCBhbiBvZmZlcicsXG4gICAgb3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ1VQJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgbWlzaGFwQW5pbTogJ21pc2hhcF9ibGFzdF9zcGVha2VyJyxcbiAgICAgICAgbWlzaGFwUHJvcDogJ21lZ2FwaG9uZScsXG4gICAgICAgIG1pc2hhcENhcHRpb246ICdCT09NISBCbGFzdGluZyB0aGUgc3R1ZGlvIHZvbHVtZSB0byBtYXhpbXVtIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJUdXJuIHVwXCIgbWVhbnMgdG8gcmFpc2Ugdm9sdW1lIG9yIGFycml2ZSB1bmV4cGVjdGVkbHkuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgcGFydGljbGU6ICdJTicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfbmFwX2Rlc2snLFxuICAgICAgICBtaXNoYXBQcm9wOiAnZm9sZGVyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ1paWiEgUHV0dGluZyBvbiBhIG5pZ2h0Y2FwIHRvIGdvIHRvIHNsZWVwIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJUdXJuIGluXCIgbWVhbnMgdG8gZ28gdG8gYmVkIG9yIGhhbmQgaW4gYW4gYXNzaWdubWVudC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ09VVCcsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIG1pc2hhcEFuaW06ICdtaXNoYXBfZW1wdHlfcG9ja2V0cycsXG4gICAgICAgIG1pc2hhcFByb3A6ICdmb2xkZXInLFxuICAgICAgICBtaXNoYXBDYXB0aW9uOiAnSFVIPyBGbGlwcGluZyBwb2NrZXRzIGluc2lkZSBvdXQgaW4gY29uZnVzaW9uIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJUdXJuIG91dFwiIG1lYW5zIHRvIGVuZCB1cCBhIGNlcnRhaW4gd2F5IG9yIGF0dGVuZC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBwYXJ0aWNsZTogJ0RPV04nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIG1pc2hhcEFuaW06ICdyZWplY3Rfb2ZmZXInLFxuICAgICAgICBtaXNoYXBQcm9wOiAnZm9sZGVyJyxcbiAgICAgICAgbWlzaGFwQ2FwdGlvbjogJ0NsZWFyIGRpc3BhdGNoIScsXG4gICAgICAgIGV4cGxhbmF0aW9uOiAnXCJUdXJuIGRvd25cIiBtZWFucyB0byByZWZ1c2Ugb3IgcmVqZWN0IGFuIG9mZmVyLidcbiAgICAgIH1cbiAgICBdXG4gIH1cbl07XG5cbmV4cG9ydCBjb25zdCBBTkNIT1JfVElQUzogQW5jaG9yVGlwW10gPSBbXG4gIHtcbiAgICB0aXRsZTogJ0NBTE0gQU5DSE9SIFBBVVNFIFx1MjAxNCBTSElGVCAxIENMRUFSIScsXG4gICAgc3VidGl0bGU6ICdUYWtlIGEgZGVlcCBicmVhdGguIFRoZSBicm9hZGNhc3QgY2xvY2sgaXMgcGF1c2VkLicsXG4gICAgdGlwOiAnTm90aWNlIGhvdyBvbmUgdGlueSBwYXJ0aWNsZSBmbGlwcyBhIHZlcmJcXCdzIGVudGlyZSBtZWFuaW5nOiBHSVZFIFVQIChxdWl0KSB2cy4gR0lWRSBBV0FZIChyZXZlYWwgYSBzZWNyZXQpLCBhbmQgUFVUIE9GRiAocG9zdHBvbmUpIHZzLiBQVVQgT1VUIChleHRpbmd1aXNoKS4nLFxuICAgIGV4YW1wbGU6ICdDb2FjaCBUaXA6IFBpY3R1cmUgdGhlIGFjdGlvbiBpbiB0aGUgc3R1ZGlvIG1vbml0b3IgYmVmb3JlIHBsdWdnaW5nIHRoZSB3aXJlISdcbiAgfSxcbiAge1xuICAgIHRpdGxlOiAnQ0FMTSBBTkNIT1IgUEFVU0UgXHUyMDE0IFNISUZUIDIgQ0xFQVIhJyxcbiAgICBzdWJ0aXRsZTogJ0dyZWF0IHdpcmluZyEgQ2F0Y2ggeW91ciBicmVhdGggYmVmb3JlIHRoZSBmaW5hbCBoZWFkbGluZSBydXNoLicsXG4gICAgdGlwOiAnTE9PSyBJTlRPIG1lYW5zIGludmVzdGlnYXRlIGRlZXBseSwgd2hpbGUgTE9PSyBVUCBtZWFucyBzZWFyY2ggYSByZWZlcmVuY2UuIENBUlJZIE9VVCBleGVjdXRlcyBhIHBsYW4sIHdoaWxlIENBUlJZIE9OIGtlZXBzIGdvaW5nIScsXG4gICAgZXhhbXBsZTogJ1VwIE5leHQ6IEZpbmFsIFNoaWZ0IFx1MjAxNCBXYXRjaCBvdXQgZm9yIFwiQ09NUExZIFdJVEhcIiwgXCJDQUxMIE9GRlwiLCBhbmQgXCJUVVJOIERPV05cIiEnXG4gIH1cbl07XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQ0FuQixNQUFBQyxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdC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
