(() => {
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
  var GameAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "lexicon_lens_sprint_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_sprint.mp3",
        lens_skim: "assets/audio/sfx_lens_skim.wav",
        lens_scan: "assets/audio/sfx_lens_scan.wav",
        lens_close: "assets/audio/sfx_lens_close.wav",
        correct: "assets/audio/sfx_correct.wav",
        streak: "assets/audio/sfx_streak.wav",
        wrong: "assets/audio/sfx_wrong.wav",
        tick: "assets/audio/sfx_tick.wav",
        complete: "assets/audio/sfx_complete.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 450 });
      }
    }
    playLensShift(lens) {
      this.audio.unlock();
      const key = lens === "skim" ? "lens_skim" : lens === "scan" ? "lens_scan" : "lens_close";
      this.audio.playSfx(key, { volume: 0.78, jitter: 0.03 });
    }
    playCorrect(streakLevelUp) {
      this.audio.unlock();
      if (streakLevelUp) {
        this.audio.playSfx("streak", { volume: 0.85 });
      } else {
        this.audio.playSfx("correct", { volume: 0.8 });
      }
    }
    playWrong() {
      this.audio.unlock();
      this.audio.playSfx("wrong", { volume: 0.82 });
    }
    playTick() {
      this.audio.unlock();
      this.audio.playSfx("tick", { volume: 0.55, minGapMs: 400 });
    }
    playComplete() {
      this.audio.unlock();
      this.audio.playSfx("complete", { volume: 0.85 });
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/canvasHud.ts
  var LENS_RGB = {
    skim: [56, 189, 248],
    scan: [245, 158, 11],
    close: [52, 211, 153]
  };
  var ScannerCanvasHUD = class {
    canvas;
    ctx;
    bgImg;
    emblemImg;
    bgReady = false;
    emblemReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    elapsed = 0;
    activeLens = "skim";
    screen = "title";
    lensPulse = 0;
    // 0..1 burst on lens switch
    feedbackFlash = 0;
    // >0 green/cyan, <0 red
    urgency = 0;
    // 0..1 when timer is low
    particles = [];
    // Smoothly interpolated RGB accent
    curR = 56;
    curG = 189;
    curB = 248;
    onResizeBound;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/backgrounds/scanner_desk.png";
      this.emblemImg = new Image();
      this.emblemImg.onload = () => {
        this.emblemReady = true;
      };
      this.emblemImg.src = "assets/sprites/lens_emblem.png";
      this.onResizeBound = () => this.resize();
      window.addEventListener("resize", this.onResizeBound);
      this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(320, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }
    setScreen(screen) {
      this.screen = screen;
    }
    setLens(lens, triggerPulse = true) {
      this.activeLens = lens;
      if (triggerPulse) {
        this.lensPulse = 1;
      }
    }
    setUrgency(u) {
      this.urgency = Math.max(0, Math.min(1, u));
    }
    triggerFeedback(positive, streakBoost = false) {
      this.feedbackFlash = positive ? 1 : -1;
      const count = streakBoost ? 28 : positive ? 16 : 12;
      const color = positive ? streakBoost ? "#fde047" : `rgb(${LENS_RGB[this.activeLens].join(",")})` : "#fb7185";
      const cx = this.width * 0.5;
      const cy = this.height * 0.45;
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 90 + Math.random() * (streakBoost ? 240 : 160);
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 140,
          y: cy + (Math.random() - 0.5) * 60,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.45,
          size: 2 + Math.random() * 3.5,
          color
        });
      }
    }
    step(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += safeDt;
      const [tr, tg, tb] = LENS_RGB[this.activeLens];
      const lerp = Math.min(1, safeDt * 10);
      this.curR += (tr - this.curR) * lerp;
      this.curG += (tg - this.curG) * lerp;
      this.curB += (tb - this.curB) * lerp;
      if (this.lensPulse > 0) {
        this.lensPulse = Math.max(0, this.lensPulse - safeDt * 2.8);
      }
      if (this.feedbackFlash > 0) {
        this.feedbackFlash = Math.max(0, this.feedbackFlash - safeDt * 2.4);
      } else if (this.feedbackFlash < 0) {
        this.feedbackFlash = Math.min(0, this.feedbackFlash + safeDt * 2.4);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += safeDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * safeDt;
        p.y += p.vy * safeDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.fillStyle = "#080e1a";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady) {
        const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewRatio = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (viewRatio > imgRatio) {
          drawH = w / imgRatio;
          oy = (h - drawH) * 0.5;
        } else {
          drawW = h * imgRatio;
          ox = (w - drawW) * 0.5;
        }
        ctx.globalAlpha = 0.88;
        ctx.drawImage(this.bgImg, ox, oy, drawW, drawH);
        ctx.globalAlpha = 1;
      }
      const accent = `${Math.round(this.curR)}, ${Math.round(this.curG)}, ${Math.round(this.curB)}`;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.hypot(w, h) * 0.55;
      const grad = ctx.createRadialGradient(cx, cy, maxR * 0.15, cx, cy, maxR);
      grad.addColorStop(0, `rgba(${accent}, 0.03)`);
      grad.addColorStop(0.65, `rgba(6, 11, 22, 0.28)`);
      grad.addColorStop(
        1,
        this.activeLens === "close" ? `rgba(4, 18, 16, 0.78)` : `rgba(5, 9, 18, 0.65)`
      );
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      if (this.activeLens === "skim") {
        const sweepY = this.elapsed * 95 % (h + 120) - 60;
        const barGrad = ctx.createLinearGradient(0, sweepY - 36, 0, sweepY + 36);
        barGrad.addColorStop(0, "rgba(56,189,248,0)");
        barGrad.addColorStop(0.5, "rgba(56,189,248,0.12)");
        barGrad.addColorStop(1, "rgba(56,189,248,0)");
        ctx.fillStyle = barGrad;
        ctx.fillRect(0, sweepY - 36, w, 72);
        ctx.strokeStyle = `rgba(${accent}, 0.18)`;
        ctx.lineWidth = 1.5;
        const r = Math.min(w, h) * 0.44;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -0.45, 0.45);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI - 0.45, Math.PI + 0.45);
        ctx.stroke();
      } else if (this.activeLens === "scan") {
        const sweepX = this.elapsed * 220 % (w + 160) - 80;
        const beamGrad = ctx.createLinearGradient(sweepX - 48, 0, sweepX + 12, 0);
        beamGrad.addColorStop(0, "rgba(245,158,11,0)");
        beamGrad.addColorStop(0.85, "rgba(245,158,11,0.13)");
        beamGrad.addColorStop(1, "rgba(245,158,11,0)");
        ctx.fillStyle = beamGrad;
        ctx.fillRect(sweepX - 48, 0, 60, h);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.elapsed * 0.22);
        ctx.strokeStyle = `rgba(${accent}, 0.2)`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w, h) * 0.36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        const baseR = Math.min(w, h) * 0.32;
        const pulse = Math.sin(this.elapsed * 3.2) * 5;
        ctx.strokeStyle = `rgba(${accent}, 0.24)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(${accent}, 0.14)`;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.18 - pulse * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      if (this.screen === "title" && this.emblemReady) {
        const size = Math.min(w, h) * 0.52;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.elapsed * 0.12);
        ctx.globalAlpha = 0.24;
        ctx.drawImage(this.emblemImg, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();
      }
      if (this.lensPulse > 0.01) {
        const r = (1 - this.lensPulse) * Math.min(w, h) * 0.65 + 40;
        ctx.strokeStyle = `rgba(${accent}, ${this.lensPulse * 0.55})`;
        ctx.lineWidth = 3 * this.lensPulse + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (this.urgency > 0.01 && this.screen === "playing") {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 10);
        const alpha = this.urgency * (0.14 + 0.14 * pulse);
        const uGrad = ctx.createRadialGradient(cx, cy, maxR * 0.45, cx, cy, maxR);
        uGrad.addColorStop(0, "rgba(244,63,94,0)");
        uGrad.addColorStop(1, `rgba(244,63,94,${alpha.toFixed(3)})`);
        ctx.fillStyle = uGrad;
        ctx.fillRect(0, 0, w, h);
      }
      if (Math.abs(this.feedbackFlash) > 0.01) {
        const pos = this.feedbackFlash > 0;
        const a = Math.abs(this.feedbackFlash) * 0.16;
        ctx.fillStyle = pos ? `rgba(52,211,153,${a})` : `rgba(244,63,94,${a})`;
        ctx.fillRect(0, 0, w, h);
      }
      for (const p of this.particles) {
        const t = 1 - p.life / p.maxLife;
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    dispose() {
      window.removeEventListener("resize", this.onResizeBound);
    }
  };

  // src/data/dossiers.ts
  var LENS_CONFIGS = {
    skim: {
      id: "skim",
      label: "SKIM",
      shortLabel: "Wide / Gist",
      keyHint: "1",
      tagline: "Headings & Topic Sentences",
      drainMultiplier: 0.75,
      drainLabel: "0.75\xD7 CLOCK",
      accentHex: "#38bdf8"
    },
    scan: {
      id: "scan",
      label: "SCAN",
      shortLabel: "Target / Specifics",
      keyHint: "2",
      tagline: "Dates, Names & Figures",
      drainMultiplier: 1,
      drainLabel: "1.0\xD7 CLOCK",
      accentHex: "#f59e0b"
    },
    close: {
      id: "close",
      label: "CLOSE READ",
      shortLabel: "Macro / Nuance",
      keyHint: "3",
      tagline: "Qualifiers, Tone & Irony",
      drainMultiplier: 2.1,
      drainLabel: "2.1\xD7 DRAIN",
      accentHex: "#34d399"
    }
  };
  var DOSSIERS = [
    // 1. SKIM — Big-picture gist
    {
      id: "harbor-charter",
      archiveCode: "ARC-1742-A",
      sector: "SECTOR I \xB7 CIVIC ARCHIVES",
      title: "The Third Pier Charter of Port Verdan",
      subtitle: "Municipal Trade Ledger & Guild Commentary",
      optimalLens: "skim",
      timeLimit: 16,
      question: "What is the central argument of this historical essay?",
      options: [
        "Expanding the harbor piers solved congestion only after the city reformed how unloading fees were shared.",
        "Storm damage in 1742 forced Port Verdan to abandon maritime trade in favor of overland caravans.",
        "Local shipwrights protested the charter because timber imports exceeded 900 tons per season.",
        "The Harbor Master secretly owned all three stone warehouses along the eastern quay."
      ],
      correctIndex: 0,
      evidenceCue: "Headings + Topic Sentences: Building new stone piers failed until the 1742 fee-sharing charter cleared dockside delays.",
      tacticalNote: "SKIM highlights headings and opening topic sentences while dimming dense tonnage figures\u2014ideal for main-idea gist.",
      paragraphs: [
        {
          heading: "I. Limits of Physical Expansion",
          topic: "Constructing two longer granite piers in the 1730s failed to relieve Port Verdan\u2019s notorious shipping bottlenecks.",
          body: "Between [[scan:1731]] and [[scan:1738]], city masons laid [[scan:4,200]] dressed blocks along [[scan:East Basin]], extending berths by [[scan:180 paces]]. Merchants celebrated the extra moorings, [[qual:yet]] cargo brigs still waited six days at anchor while cranes stood idle behind tangled customs ledgers and rival wharfingers argued over ballast permits."
        },
        {
          heading: "II. The Fee-Sharing Turning Point",
          topic: "True efficiency arrived only when the Charter of 1742 unified dockyard tariffs and paid porters by completed turnaround.",
          body: "Drafted by Magistrate [[scan:Clara Holt]] on [[scan:October 14, 1742]], the compact replaced [[scan:eleven]] overlapping pier tolls with a single harbor assessment. Within [[scan:nine months]], average unloading times fell from [[scan:118 hours]] to [[scan:29 hours]], proving that administrative reform\u2014[[qual:not]] stonework alone\u2014unlocked the port\u2019s prosperity."
        }
      ]
    },
    // 2. SCAN — Rapid date / specific fact extraction
    {
      id: "meridian-clock",
      archiveCode: "ARC-1819-C",
      sector: "SECTOR I \xB7 CIVIC ARCHIVES",
      title: "The Brass Meridian Clock of Belltower Square",
      subtitle: "Observatory Inspection Minutes",
      optimalLens: "scan",
      timeLimit: 12,
      question: "In what year was the clock\u2019s mercury-compensated pendulum installed?",
      options: [
        "1804",
        "1819",
        "1827",
        "1833"
      ],
      correctIndex: 2,
      evidenceCue: 'Target Scan: "...installed a mercury-compensated pendulum in [1827]..."',
      tacticalNote: "SCAN snaps directly to dates and numbers in seconds; Close Read drains this tight 12-second clock far too rapidly.",
      paragraphs: [
        {
          heading: "I. Early Synchronization Trials",
          topic: "Civic timekeeping in Northbridge originally relied on a single iron turret clock exposed to winter frosts.",
          body: "Commissioned in [[scan:1804]] by the [[scan:Northbridge Watch Council]], the original gear train drifted by nearly [[scan:four minutes]] each week. When Master Horologist [[scan:Gideon Marsh]] surveyed the belfry in [[scan:1819]], he cataloged [[scan:34]] worn pinion teeth and drafted a blueprint for a temperature-stable escapement."
        },
        {
          heading: "II. Calibration & Public Adoption",
          topic: "Subsequent upgrades turned the square\u2019s dial into the standard reference for regional stagecoaches.",
          body: "After funding stalled during the [[scan:1822]] grain shortage, workshop apprentices finally installed a mercury-compensated pendulum in [[scan:1827]], cutting seasonal drift to [[scan:3.5 seconds]] per month. By [[scan:1833]], [[scan:fourteen]] neighboring post towns set their dispatch horns to Belltower Square."
        }
      ]
    },
    // 3. CLOSE READ — Crucial qualifier word flips meaning
    {
      id: "salt-road-relay",
      archiveCode: "ARC-1688-F",
      sector: "SECTOR I \xB7 CIVIC ARCHIVES",
      title: "Dispatch Riders of the Salt-Road Relay",
      subtitle: "Inspector-General\u2019s Field Report",
      optimalLens: "close",
      timeLimit: 24,
      question: "According to the report, how effective were the new iron-shod relay carts along the high pass?",
      options: [
        "They consistently outperformed pack mules in every season, including winter blizzards.",
        "They rarely completed the steep pass without unloading half their satchels onto pack mules.",
        "They were banned by the Guild of Wayfarers after a single bridge collapsed in 1688.",
        "They doubled the speed of dispatches once the eastern tollgate was widened."
      ],
      correctIndex: 1,
      evidenceCue: 'Qualifier Word: "...iron-shod carts [rarely] cleared the switchbacks without transferring half their leather satchels back onto pack mules."',
      tacticalNote: 'CLOSE READ reveals the buried qualifier "rarely" that reverses the glowing opening praise; SKIM blurs that exact sentence.',
      paragraphs: [
        {
          heading: "I. The Commissioner\u2019s Showcase",
          topic: "On flat valley cobbles, the brightly painted iron-shod relay carts drew enthusiastic applause from treasury officials.",
          body: "Ordered in [[scan:1688]] from the [[scan:Kestrel Foundry]] at a cost of [[scan:640 silver crowns]], the [[scan:twelve]] spring-mounted carriages gleamed during the summer parade through [[scan:Oakhaven]]. Pamphlets boasted that wheeled couriers would soon retire every highland mule team along the [[scan:210-mile]] salt corridor."
        },
        {
          heading: "II. Field Reality on the Switchbacks",
          topic: "Station logs from the upper ridge tell a markedly less triumphant story about mountain operations.",
          body: 'Once autumn sleet glazed the [[scan:Slate Ridge]] grades, the heavy iron-shod carts [[qual:rarely]] cleared the switchbacks without transferring half their leather satchels back onto pack mules. Waystation keepers noted\u2014[[qual:ironically]]\u2014that the boasted "mule-replacing" carriages required two extra teams of mules just to haul their empty frames downhill.'
        }
      ]
    },
    // 4. SCAN — Proper noun / figure extraction under tight clock
    {
      id: "canal-lock-system",
      archiveCode: "ARC-1788-M",
      sector: "SECTOR II \xB7 MARITIME & ENGINEERING",
      title: "The Northern Canal Lock Staircase",
      subtitle: "Chief Surveyor\u2019s Construction Dossier",
      optimalLens: "scan",
      timeLimit: 11,
      question: "Which engineer designed the counterweighted sluice valves at Ashmere Rise?",
      options: [
        "Alden Pike",
        "Miriam Vance",
        "Tomas Lind",
        "Corin Bell"
      ],
      correctIndex: 1,
      evidenceCue: 'Target Scan: "...counterweighted sluice valves engineered by [Miriam Vance]..."',
      tacticalNote: "SCAN illuminates every proper noun in glowing amber brackets so you can isolate Miriam Vance before the 11-second timer expires.",
      paragraphs: [
        {
          heading: "I. Surveying the Ridge",
          topic: "Lifting grain barges over Ashmere Rise required five stepped basins carved directly into limestone.",
          body: "In [[scan:1785]], Parliamentary Commissioner [[scan:Alden Pike]] rejected two tunnel proposals drafted by [[scan:Tomas Lind]] as too costly. Excavation began under foreman [[scan:Corin Bell]] with [[scan:380]] laborers working in alternating lantern shifts along the [[scan:Ashmere Rise]] cut."
        },
        {
          heading: "II. Hydraulic Valves & Opening Day",
          topic: "Rapid chamber filling depended on low-friction iron gates that a single lockkeeper could crank.",
          body: "Water transfer sped up dramatically thanks to counterweighted sluice valves engineered by [[scan:Miriam Vance]] in [[scan:1788]], which flooded each [[scan:74-foot]] basin in [[scan:six minutes]]. The inaugural wheat barge cleared all [[scan:five]] chambers on [[scan:June 3, 1789]]."
        }
      ]
    },
    // 5. CLOSE READ — Subtle irony & tone detection
    {
      id: "signal-tower-telegraph",
      archiveCode: "ARC-1794-S",
      sector: "SECTOR II \xB7 MARITIME & ENGINEERING",
      title: "Shutter Towers of the Coastal Signal Line",
      subtitle: "Admiralty Clerk\u2019s Marginalia",
      optimalLens: "close",
      timeLimit: 25,
      question: 'What is the author\u2019s attitude toward the committee\u2019s "economical" decision to omit oiled-glass shutters?',
      options: [
        "Admiring\u2014the author praises the committee for saving 1,400 florins during wartime.",
        "Skeptical and ironic\u2014the author hints that the cheap shortcut crippled the towers whenever mist rolled in.",
        "Indifferent\u2014the author believes coastal fog had no measurable impact on semaphore visibility.",
        "Enthusiastic\u2014the author recommends adopting unpainted pine louvers on every inland hill."
      ],
      correctIndex: 1,
      evidenceCue: 'Nuance & Irony: "[Supposedly] an economical triumph... [except] that coastal mist blinded the unglazed frames nearly half the year."',
      tacticalNote: 'CLOSE READ catches the ironic qualifiers "supposedly" and "except", exposing the clerk\u2019s sharp criticism beneath polite language.',
      paragraphs: [
        {
          heading: "I. Rapid Relay Along the Cliffs",
          topic: "On cloudless afternoons, the chain of hilltop semaphore towers flashed fleet orders eighty miles in twelve minutes.",
          body: "Built between [[scan:1792]] and [[scan:1794]], the [[scan:eighteen]] timber stations used six hinged wooden louvers read through brass spyglasses. In dry July air, operators along [[scan:Cape Harrow]] transmitted [[scan:42]] coded dispatches before a courier horse could saddle."
        },
        {
          heading: 'II. The Cost of "Economy"',
          topic: "Budget revisions from the Treasury Board reshaped the final fittings of every coastal station.",
          body: 'Dropping the oiled-glass lantern shutters was [[qual:supposedly]] an "economical triumph" that shaved [[scan:1,400 florins]] off the ledger\u2014[[qual:except]] that coastal mist blinded the unglazed frames [[qual:nearly]] half the year. The admiralty thus saved a modest sum on glass while paying [[scan:three times]] as much to hire emergency dispatch sloops every autumn.'
        }
      ]
    },
    // 6. SKIM — Big-picture synthesis across 3 sections
    {
      id: "glasshouse-archive",
      archiveCode: "ARC-1864-B",
      sector: "SECTOR II \xB7 MARITIME & ENGINEERING",
      title: "The Glasshouse Botanical Archive",
      subtitle: "Curatorial Retrospective",
      optimalLens: "skim",
      timeLimit: 15,
      question: "How is this essay organized to present its main idea?",
      options: [
        "It contrasts early decorative glasshouses with the archive\u2019s later shift toward preserving medicinal and crop specimens.",
        "It gives a chronological biography of a single head gardener from childhood to retirement.",
        "It argues that iron-framed conservatories should be dismantled to recover coal fuel.",
        "It lists every orchid species cataloged between 1864 and 1871 in alphabetical order."
      ],
      correctIndex: 0,
      evidenceCue: "Structure via SKIM: Section I (ornamental curiosity) \u2192 Section II (shift to hardy medicinal & crop preservation).",
      tacticalNote: "SKIM lets you read all headings and topic sentences in 4 seconds to map the essay\u2019s contrast structure without getting bogged down in details.",
      paragraphs: [
        {
          heading: "I. Pavilions of Ornamental Rarity",
          topic: "When the Royal Glasshouse first opened in 1848, patrons treated it largely as a fashionable salon for exotic blooms.",
          body: "Coal-fired boilers maintained [[scan:78 degrees]] beneath [[scan:3,600]] curved panes so aristocrats from [[scan:Valecrest]] could stroll past towering ferns and crimson orchids. Curators tracked visitor ticket counts more closely than seed viability, [[qual:merely]] pressing spare petals into velvet souvenir albums."
        },
        {
          heading: "II. Pivot to Agricultural Preservation",
          topic: "Following the blight winters of the 1860s, directors transformed the conservatory into a living seed bank for resilient crops and medicinal herbs.",
          body: "Under botanist [[scan:Dr. Helena Orlov]], the [[scan:1864]] charter dedicated [[scan:seventy percent]] of heated benches to frost-tolerant barley strains, quinine bark saplings, and blight-resistant tubers. Free packets distributed to [[scan:240]] provincial farms turned an elite showpiece into a public lifeline."
        }
      ]
    },
    // 7. SCAN — Fast numerical comparison
    {
      id: "silver-press-almanac",
      archiveCode: "ARC-1695-P",
      sector: "SECTOR III \xB7 GUILD & SCIENTIFIC CHRONICLES",
      title: "The Silver-Press Almanac of 1695",
      subtitle: "Printshop Ledger & Circulation Audit",
      optimalLens: "scan",
      timeLimit: 11,
      question: "How many copies of the revised tide-table edition were printed in the winter run?",
      options: [
        "1,250 copies",
        "3,800 copies",
        "6,400 copies",
        "9,100 copies"
      ],
      correctIndex: 2,
      evidenceCue: 'Target Scan: "...winter run of [6,400] stitched copies of the revised tide-table edition..."',
      tacticalNote: 'SCAN spotlights all four numbers cleanly so you can match "winter run / revised tide-table" immediately under the 11-second clock.',
      paragraphs: [
        {
          heading: "I. Foundry Type & Paper Supply",
          topic: "High-volume almanac printing depended on durable alloy type and steady rag-paper shipments.",
          body: "In [[scan:1693]], [[scan:Bramwell Press]] issued an initial autumn batch of [[scan:1,250]] pocket calendars using soft lead letters that blurred after [[scan:two weeks]]. After importing tin-hardened matrices from [[scan:Lindenburg]], foreman [[scan:Soren Vale]] expanded the spring broadsheet output to [[scan:3,800]] sheets."
        },
        {
          heading: "II. The 1695 Winter Surge",
          topic: "Mariners\u2019 demand for corrected lunar tables drove the workshop\u2019s largest press run of the decade.",
          body: "Working two oak screw presses around the clock in [[scan:January 1695]], journeymen completed a winter run of [[scan:6,400]] stitched copies of the revised tide-table edition, outpacing the rival [[scan:Mercer Guild]]\u2019s annual total of [[scan:9,100]] mixed pamphlets."
        }
      ]
    },
    // 8. CLOSE READ — Negation / exception qualifier trap
    {
      id: "steam-loom-petition",
      archiveCode: "ARC-1831-G",
      sector: "SECTOR III \xB7 GUILD & SCIENTIFIC CHRONICLES",
      title: "The Weavers\u2019 Cooperative Petition of 1831",
      subtitle: "Mill-District Parliamentary Testimony",
      optimalLens: "close",
      timeLimit: 25,
      question: "Which statement accurately reflects the cooperative\u2019s position on mechanical power looms?",
      options: [
        "They demanded the complete destruction of all steam-driven looms across the valley.",
        "They did not oppose steam looms outright, provided mills funded safety guards and apprenticeship stipends.",
        "They claimed handlooms were faster than steam machinery for weaving coarse sailcloth.",
        "They agreed to lower wages by thirty percent in exchange for shorter winter hours."
      ],
      correctIndex: 1,
      evidenceCue: 'Qualifier Words: "...petitioners did [not] call for banning steam looms... [despite] newspaper caricatures..."',
      tacticalNote: 'CLOSE READ uncovers "not" and "despite", defeating the trick option that repeats the sensational newspaper caricature.',
      paragraphs: [
        {
          heading: "I. Headlines Versus Testimony",
          topic: "City broadsheets portrayed the 1831 mill-district march as a reckless crusade to smash every new engine.",
          body: "Cartoonists in [[scan:Redford]] sketched angry guild elders hurling shuttles at brass boilers after [[scan:four]] workshops installed [[scan:28]] steam looms along [[scan:River Mill Lane]]. Readers who saw only the front-page woodcuts assumed the weavers rejected all industrial change."
        },
        {
          heading: "II. The Actual Clauses of the Petition",
          topic: "The signed parchment delivered to the assembly reveals a far more measured set of conditions.",
          body: "[[qual:Despite]] newspaper caricatures, the [[scan:412]] petitioners did [[qual:not]] call for banning steam looms; rather, they welcomed mechanized weaving for heavy sailcloth [[qual:provided]] mill owners installed iron shuttle guards and reserved [[scan:five percent]] of profits for displaced-apprentice retraining."
        }
      ]
    },
    // 9. SKIM — Final high-speed synthesis
    {
      id: "polar-barometer-network",
      archiveCode: "ARC-1879-W",
      sector: "SECTOR III \xB7 GUILD & SCIENTIFIC CHRONICLES",
      title: "The Boreal Barometer Station Network",
      subtitle: "Meteorological Congress Final Brief",
      optimalLens: "skim",
      timeLimit: 15,
      question: "What is the overall takeaway of the Meteorological Congress brief?",
      options: [
        "Coordinating simultaneous daily readings across scattered stations made storm forecasting possible for the first time.",
        "Mercury barometers broke too frequently in sub-zero weather to be used anywhere north of 55 degrees.",
        "Only coastal lighthouses contributed useful wind measurements during the 1879 winter season.",
        "The Congress voted to replace telegraph wires with carrier pigeons in mountain valleys."
      ],
      correctIndex: 0,
      evidenceCue: "Headings + Topic Sentences: Isolated logs were useless; synchronized 07:00 readings across stations turned raw pressure drops into storm warnings.",
      tacticalNote: "SKIM immediately surfaces the two-step arc from isolated diaries to synchronized network forecasting\u2014maximum speed multiplier!",
      paragraphs: [
        {
          heading: "I. The Blindness of Isolated Logs",
          topic: "For decades, solitary weather observers recorded meticulous pressure readings that could never warn anyone of an approaching gale.",
          body: "Between [[scan:1840]] and [[scan:1872]], lighthouse keepers at [[scan:Cape Fen]] and schoolmasters in [[scan:Varn]] filled [[scan:190]] leather notebooks with mercury heights. Because each ledger traveled by monthly mail coach, scientists could [[qual:only]] analyze storms weeks after roofs had already blown away."
        },
        {
          heading: "II. Synchronized Forecasting at Dawn",
          topic: "Linking thirty-two stations to wire simultaneous morning readings finally let mapmakers track storm fronts in real time.",
          body: "Launched in [[scan:November 1879]], the [[scan:Boreal Compact]] required every observer to telegraph barometric pressure and wind bearing at exactly [[scan:07:00]]. Within [[scan:one winter]], coastal ports received [[scan:eighteen hours]] of advance gale warning, slashing fishing-fleet losses by [[scan:forty-two percent]]."
        }
      ]
    }
  ];

  // src/main.ts
  var HIGH_SCORE_KEY = "lexicon_lens_sprint_high_score";
  var OPTION_LETTERS = ["A", "B", "C", "D"];
  function escapeHtml(raw) {
    return raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function renderTaggedText(raw) {
    const escaped = escapeHtml(raw);
    return escaped.replace(/\[\[scan:(.*?)\]\]/g, '<span class="token-scan">$1</span>').replace(/\[\[qual:(.*?)\]\]/g, '<span class="token-qual">$1</span>');
  }
  var LexiconLensGame = class {
    audio = new GameAudio();
    canvasHud;
    screen = "title";
    paused = false;
    activeLens = "skim";
    roundIndex = 0;
    timeLeft = DOSSIERS[0].timeLimit;
    timeLimit = DOSSIERS[0].timeLimit;
    awaitingNext = false;
    lastTickSecond = -1;
    rafId = 0;
    lastFrameTs = 0;
    prevGamepadButtons = [];
    stats = {
      score: 0,
      highScore: 0,
      streak: 0,
      bestStreak: 0,
      multiplier: 1,
      progress: 0,
      correctCount: 0,
      optimalLensCount: 0,
      totalCompleted: 0,
      outcomes: []
    };
    // DOM elements
    elTitle;
    elPlay;
    elSummary;
    elTitleHighScore;
    elControlHint;
    elScore;
    elStreak;
    elRound;
    elProgressPct;
    elProgressFill;
    elDrainTag;
    elTimer;
    elTimerFill;
    elMuteBtn;
    elDossierPanel;
    elDossierSector;
    elDossierTitle;
    elLensStatusBadge;
    elPassageViewport;
    elPromptTag;
    elPromptQuestion;
    elAnswersList;
    elDebriefCard;
    elDebriefHeadline;
    elDebriefPoints;
    elDebriefNote;
    elBtnNext;
    elLensBtns;
    constructor() {
      const canvas = document.getElementById("scanner-canvas");
      this.canvasHud = new ScannerCanvasHUD(canvas);
      this.elTitle = document.getElementById("title-screen");
      this.elPlay = document.getElementById("play-screen");
      this.elSummary = document.getElementById("summary-screen");
      this.elTitleHighScore = document.getElementById("title-high-score");
      this.elControlHint = document.getElementById("control-hint");
      this.elScore = document.getElementById("hud-score");
      this.elStreak = document.getElementById("hud-streak");
      this.elRound = document.getElementById("hud-round");
      this.elProgressPct = document.getElementById("hud-progress-pct");
      this.elProgressFill = document.getElementById("hud-progress-fill");
      this.elDrainTag = document.getElementById("hud-drain-tag");
      this.elTimer = document.getElementById("hud-timer");
      this.elTimerFill = document.getElementById("hud-timer-fill");
      this.elMuteBtn = document.getElementById("btn-mute");
      this.elDossierPanel = document.getElementById("dossier-panel");
      this.elDossierSector = document.getElementById("dossier-sector");
      this.elDossierTitle = document.getElementById("dossier-title");
      this.elLensStatusBadge = document.getElementById("lens-status-badge");
      this.elPassageViewport = document.getElementById("passage-viewport");
      this.elPromptTag = document.getElementById("prompt-tag");
      this.elPromptQuestion = document.getElementById("prompt-question");
      this.elAnswersList = document.getElementById("answers-list");
      this.elDebriefCard = document.getElementById("debrief-card");
      this.elDebriefHeadline = document.getElementById("debrief-headline");
      this.elDebriefPoints = document.getElementById("debrief-points");
      this.elDebriefNote = document.getElementById("debrief-note");
      this.elBtnNext = document.getElementById("btn-next");
      this.elLensBtns = {
        skim: document.getElementById("lens-btn-skim"),
        scan: document.getElementById("lens-btn-scan"),
        close: document.getElementById("lens-btn-close")
      };
      this.bindEvents();
      this.updateDeviceCopy();
      this.registerWindowHandle();
      void this.initAsync();
      this.lastFrameTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }
    async initAsync() {
      await this.audio.preload();
      const savedHigh = await loadState(HIGH_SCORE_KEY, 0);
      if (Number.isFinite(savedHigh) && savedHigh > this.stats.highScore) {
        this.stats.highScore = Math.floor(savedHigh);
        this.elTitleHighScore.textContent = String(this.stats.highScore);
      }
      this.updateMuteLabel();
    }
    updateDeviceCopy() {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (coarse) {
        this.elControlHint.innerHTML = "TAP <strong>LENS</strong> BELOW \xB7 TAP <strong>ANSWER</strong> TO LOCK";
      }
    }
    bindEvents() {
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.startSprint();
      });
      document.getElementById("btn-replay")?.addEventListener("click", () => {
        this.startSprint();
      });
      this.elBtnNext.addEventListener("click", () => {
        this.nextDossier();
      });
      this.elMuteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      ["skim", "scan", "close"].forEach((mode) => {
        this.elLensBtns[mode].addEventListener("click", () => {
          this.setLens(mode);
        });
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (key === "m") {
          this.audio.toggleMute();
          this.updateMuteLabel();
          return;
        }
        if (this.screen === "title") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.startSprint();
          }
          return;
        }
        if (this.screen === "gameover") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.startSprint();
          }
          return;
        }
        if (key === "1") {
          this.setLens("skim");
        } else if (key === "2") {
          this.setLens("scan");
        } else if (key === "3") {
          this.setLens("close");
        } else if (!this.awaitingNext) {
          const idx = OPTION_LETTERS.indexOf(key.toUpperCase());
          if (idx >= 0) {
            this.selectAnswer(idx);
          }
        } else if (key === "enter" || key === " ") {
          e.preventDefault();
          this.nextDossier();
        }
      });
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGamepadButtons[idx]);
        return now && !prev;
      };
      if (this.screen === "title" || this.screen === "gameover") {
        if (pressed(0) || pressed(9)) {
          this.startSprint();
        }
      } else if (this.screen === "playing") {
        const order = ["skim", "scan", "close"];
        const curIdx = order.indexOf(this.activeLens);
        if (pressed(4)) {
          this.setLens(order[(curIdx + 2) % 3]);
        } else if (pressed(5)) {
          this.setLens(order[(curIdx + 1) % 3]);
        } else if (this.awaitingNext && pressed(0)) {
          this.nextDossier();
        } else if (!this.awaitingNext) {
          if (pressed(0)) this.selectAnswer(0);
          else if (pressed(1)) this.selectAnswer(1);
          else if (pressed(2)) this.selectAnswer(2);
          else if (pressed(3)) this.selectAnswer(3);
        }
      }
      this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
    }
    startSprint() {
      this.audio.unlockAndStartBgm();
      this.screen = "playing";
      this.roundIndex = 0;
      this.awaitingNext = false;
      this.stats = {
        score: 0,
        highScore: this.stats.highScore,
        streak: 0,
        bestStreak: 0,
        multiplier: 1,
        progress: 0,
        correctCount: 0,
        optimalLensCount: 0,
        totalCompleted: 0,
        outcomes: []
      };
      this.elTitle.classList.add("hidden");
      this.elSummary.classList.add("hidden");
      this.elPlay.classList.remove("hidden");
      this.canvasHud.setScreen("playing");
      this.setLens("skim", false);
      this.loadDossier(0);
      this.updateHud();
    }
    getCurrentTask() {
      return DOSSIERS[Math.min(this.roundIndex, DOSSIERS.length - 1)];
    }
    loadDossier(index) {
      const task = DOSSIERS[index];
      this.roundIndex = index;
      this.timeLimit = task.timeLimit;
      this.timeLeft = task.timeLimit;
      this.awaitingNext = false;
      this.lastTickSecond = -1;
      this.elDossierPanel.dataset.reveal = "false";
      this.elDossierPanel.dataset.optimal = task.optimalLens;
      this.elDossierSector.textContent = `${task.sector} \xB7 ${task.archiveCode}`;
      this.elDossierTitle.textContent = task.title;
      this.elPromptTag.textContent = `DOSSIER ${index + 1} OF ${DOSSIERS.length} \xB7 SHIFT LENS & ANALYZE`;
      this.elPromptQuestion.textContent = task.question;
      this.elPassageViewport.innerHTML = task.paragraphs.map((p) => {
        const headingHtml = p.heading ? `<h3 class="passage-heading">${escapeHtml(p.heading)}</h3>` : "";
        return `
          <div class="passage-section">
            ${headingHtml}
            <p class="topic-sentence">${renderTaggedText(p.topic)}</p>
            <p class="body-prose">${renderTaggedText(p.body)}</p>
          </div>
        `;
      }).join("");
      this.elPassageViewport.scrollTop = 0;
      this.elAnswersList.innerHTML = "";
      task.options.forEach((opt, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "answer-btn";
        btn.dataset.index = String(i);
        btn.innerHTML = `<span class="answer-key">${OPTION_LETTERS[i]}</span><span>${escapeHtml(opt)}</span>`;
        btn.addEventListener("click", () => this.selectAnswer(i));
        this.elAnswersList.appendChild(btn);
      });
      this.elDebriefCard.classList.add("hidden");
      this.canvasHud.setUrgency(0);
      this.updateHud();
    }
    setLens(mode, playSound = true) {
      if (this.activeLens === mode && playSound) return;
      this.activeLens = mode;
      document.body.dataset.lens = mode;
      this.canvasHud.setLens(mode, playSound);
      const cfg = LENS_CONFIGS[mode];
      this.elLensStatusBadge.textContent = `${cfg.label} \xB7 ${cfg.shortLabel.toUpperCase()}`;
      this.elDrainTag.textContent = cfg.drainLabel;
      this.elDrainTag.classList.toggle("drain-high", mode === "close");
      ["skim", "scan", "close"].forEach((m) => {
        this.elLensBtns[m].classList.toggle("active", m === mode);
      });
      if (playSound && this.screen === "playing") {
        this.audio.playLensShift(mode);
        navigator.vibrate?.(10);
      }
    }
    selectAnswer(optionIndex) {
      if (this.screen !== "playing" || this.awaitingNext) return;
      this.resolveRound(optionIndex, false);
    }
    resolveRound(chosenIndex, timedOut) {
      const task = this.getCurrentTask();
      this.awaitingNext = true;
      this.canvasHud.setUrgency(0);
      this.elDossierPanel.dataset.reveal = "true";
      const correct = !timedOut && chosenIndex === task.correctIndex;
      const optimalMatch = this.activeLens === task.optimalLens;
      let pointsEarned = 0;
      let streakLevelUp = false;
      if (correct) {
        this.stats.correctCount += 1;
        const speedBonus = Math.round(this.timeLeft / this.timeLimit * 120);
        if (optimalMatch) {
          this.stats.optimalLensCount += 1;
          this.stats.streak += 1;
          this.stats.bestStreak = Math.max(this.stats.bestStreak, this.stats.streak);
          const newMult = Math.min(5, 1 + Math.floor(this.stats.streak / 1));
          streakLevelUp = newMult > this.stats.multiplier;
          this.stats.multiplier = newMult;
          pointsEarned = (200 + speedBonus) * this.stats.multiplier;
          const progressBoost = 11 + Math.min(8, this.stats.multiplier * 2);
          this.stats.progress = Math.min(100, this.stats.progress + progressBoost);
        } else {
          pointsEarned = Math.round((120 + speedBonus * 0.5) * this.stats.multiplier);
          this.stats.progress = Math.min(100, this.stats.progress + 9);
        }
        this.stats.score += pointsEarned;
        this.audio.playCorrect(streakLevelUp);
        this.canvasHud.triggerFeedback(true, optimalMatch && this.stats.multiplier >= 2);
        navigator.vibrate?.(optimalMatch ? 18 : 10);
      } else {
        this.stats.streak = 0;
        this.stats.multiplier = 1;
        this.audio.playWrong();
        this.canvasHud.triggerFeedback(false, false);
        navigator.vibrate?.([25, 40, 25]);
      }
      this.stats.totalCompleted += 1;
      const outcome = {
        taskId: task.id,
        optimalLens: task.optimalLens,
        usedLens: this.activeLens,
        correct,
        timedOut,
        optimalMatch,
        pointsEarned,
        timeRemaining: Math.max(0, this.timeLeft)
      };
      this.stats.outcomes.push(outcome);
      const buttons = Array.from(this.elAnswersList.querySelectorAll(".answer-btn"));
      buttons.forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === task.correctIndex) {
          btn.classList.add("correct");
        } else if (!timedOut && idx === chosenIndex) {
          btn.classList.add("wrong");
        }
      });
      this.elDebriefCard.classList.remove("hidden", "status-perfect", "status-suboptimal", "status-error");
      const optLabel = LENS_CONFIGS[task.optimalLens].label;
      if (correct && optimalMatch) {
        this.elDebriefCard.classList.add("status-perfect");
        this.elDebriefHeadline.textContent = `PERFECT LENS SYNC \xB7 ${optLabel} (x${this.stats.multiplier})`;
        this.elDebriefPoints.textContent = `+${pointsEarned} PTS`;
        this.elDebriefNote.textContent = `${task.evidenceCue} ${task.tacticalNote}`;
      } else if (correct) {
        this.elDebriefCard.classList.add("status-suboptimal");
        this.elDebriefHeadline.textContent = `CORRECT \xB7 OPTIMAL LENS WAS ${optLabel}`;
        this.elDebriefPoints.textContent = `+${pointsEarned} PTS`;
        this.elDebriefNote.textContent = task.tacticalNote;
      } else if (timedOut) {
        this.elDebriefCard.classList.add("status-error");
        this.elDebriefHeadline.textContent = `CLOCK EXPIRED \xB7 USE ${optLabel}`;
        this.elDebriefPoints.textContent = "STREAK RESET";
        this.elDebriefNote.textContent = `${task.evidenceCue} ${task.tacticalNote}`;
      } else {
        this.elDebriefCard.classList.add("status-error");
        this.elDebriefHeadline.textContent = `ANALYSIS MISS \xB7 OPTIMAL LENS: ${optLabel}`;
        this.elDebriefPoints.textContent = "STREAK RESET";
        this.elDebriefNote.textContent = `${task.evidenceCue} ${task.tacticalNote}`;
      }
      this.elBtnNext.textContent = this.roundIndex + 1 >= DOSSIERS.length ? "View Telemetry" : "Next Dossier";
      this.updateHud();
    }
    nextDossier() {
      if (this.screen !== "playing" || !this.awaitingNext) return;
      if (this.roundIndex + 1 >= DOSSIERS.length) {
        this.finishSprint();
      } else {
        this.loadDossier(this.roundIndex + 1);
      }
    }
    finishSprint() {
      this.screen = "gameover";
      this.awaitingNext = false;
      this.canvasHud.setScreen("gameover");
      this.canvasHud.setUrgency(0);
      this.audio.playComplete();
      if (this.stats.score > this.stats.highScore) {
        this.stats.highScore = this.stats.score;
        void saveState(HIGH_SCORE_KEY, this.stats.highScore);
      }
      const total = DOSSIERS.length;
      const accuracyPct = Math.round(this.stats.correctCount / total * 100);
      const efficiencyPct = Math.round(this.stats.optimalLensCount / total * 100);
      let rank = "C";
      if (accuracyPct >= 88 && efficiencyPct >= 75) rank = "S";
      else if (accuracyPct >= 75 && efficiencyPct >= 55) rank = "A";
      else if (accuracyPct >= 55) rank = "B";
      const byLens = (m) => {
        const subset = this.stats.outcomes.filter((o) => o.optimalLens === m);
        const hits = subset.filter((o) => o.correct && o.optimalMatch).length;
        return `${hits}/${subset.length}`;
      };
      document.getElementById("summary-rank").textContent = rank;
      document.getElementById("sum-score").textContent = String(this.stats.score);
      document.getElementById("sum-accuracy").textContent = `${accuracyPct}%`;
      document.getElementById("sum-efficiency").textContent = `${efficiencyPct}%`;
      document.getElementById("sum-streak").textContent = `x${Math.max(1, this.stats.bestStreak + 1 > 5 ? 5 : Math.max(1, this.stats.bestStreak))}`;
      document.getElementById("sum-skim").textContent = byLens("skim");
      document.getElementById("sum-scan").textContent = byLens("scan");
      document.getElementById("sum-close").textContent = byLens("close");
      document.getElementById("sum-high-score").textContent = String(this.stats.highScore);
      this.elTitleHighScore.textContent = String(this.stats.highScore);
      this.elPlay.classList.add("hidden");
      this.elSummary.classList.remove("hidden");
    }
    updateHud() {
      this.elScore.textContent = String(this.stats.score);
      this.elStreak.textContent = `x${this.stats.multiplier}`;
      this.elStreak.classList.toggle("streak-hot", this.stats.multiplier >= 3);
      this.elRound.textContent = `${Math.min(this.roundIndex + 1, DOSSIERS.length)}/${DOSSIERS.length}`;
      const pct = Math.round(this.stats.progress);
      this.elProgressPct.textContent = `${pct}%`;
      this.elProgressFill.style.width = `${pct}%`;
      this.updateTimerDom();
    }
    updateTimerDom() {
      const clamped = Math.max(0, this.timeLeft);
      const ratio = this.timeLimit > 0 ? clamped / this.timeLimit : 0;
      const urgent = clamped <= 4 && !this.awaitingNext;
      this.elTimer.textContent = `${clamped.toFixed(1)}s`;
      this.elTimer.classList.toggle("urgent", urgent);
      this.elTimerFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
      this.elTimerFill.classList.toggle("urgent", urgent);
    }
    updateMuteLabel() {
      this.elMuteBtn.textContent = this.audio.isMuted() ? "MUTE" : "SFX";
    }
    step(dt) {
      this.pollGamepad();
      if (!this.paused && this.screen === "playing" && !this.awaitingNext) {
        const drain = LENS_CONFIGS[this.activeLens].drainMultiplier;
        this.timeLeft = Math.max(0, this.timeLeft - dt * drain);
        if (this.timeLeft <= 4 && this.timeLeft > 0) {
          const sec = Math.ceil(this.timeLeft);
          if (sec !== this.lastTickSecond) {
            this.lastTickSecond = sec;
            this.audio.playTick();
          }
          this.canvasHud.setUrgency(1 - this.timeLeft / 4);
        } else {
          this.canvasHud.setUrgency(0);
        }
        this.updateTimerDom();
        if (this.timeLeft <= 0) {
          this.resolveRound(-1, true);
        }
      }
      this.canvasHud.step(dt);
    }
    loop(ts) {
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastFrameTs) / 1e3));
      this.lastFrameTs = ts;
      this.step(dt);
      this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.stats.score,
        highScore: this.stats.highScore,
        lives: Math.max(0, DOSSIERS.length - this.roundIndex),
        streak: this.stats.streak,
        multiplier: this.stats.multiplier,
        progress: Math.round(this.stats.progress),
        activeLens: this.activeLens,
        roundIndex: this.roundIndex,
        totalRounds: DOSSIERS.length,
        timeLeft: Math.round(this.timeLeft * 100) / 100,
        timeLimit: this.timeLimit,
        awaitingNext: this.awaitingNext,
        player: {
          lens: this.activeLens,
          streak: this.stats.streak,
          multiplier: this.stats.multiplier
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startSprint() {
          self.startSprint();
        },
        setLens(lens) {
          self.setLens(lens);
        },
        selectAnswer(optionIndex) {
          self.selectAnswer(optionIndex);
        },
        nextDossier() {
          self.nextDossier();
        }
      };
      window.game = handle;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.canvasHud.dispose();
    }
  };
  document.addEventListener("DOMContentLoaded", () => {
    new LexiconLensGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY2FudmFzSHVkLnRzIiwgIi4uL3NyYy9kYXRhL2Rvc3NpZXJzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgeyBMZW5zTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgR2FtZUF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdsZXhpY29uX2xlbnNfc3ByaW50X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fc3ByaW50Lm1wMycsXG4gICAgICBsZW5zX3NraW06ICdhc3NldHMvYXVkaW8vc2Z4X2xlbnNfc2tpbS53YXYnLFxuICAgICAgbGVuc19zY2FuOiAnYXNzZXRzL2F1ZGlvL3NmeF9sZW5zX3NjYW4ud2F2JyxcbiAgICAgIGxlbnNfY2xvc2U6ICdhc3NldHMvYXVkaW8vc2Z4X2xlbnNfY2xvc2Uud2F2JyxcbiAgICAgIGNvcnJlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2NvcnJlY3Qud2F2JyxcbiAgICAgIHN0cmVhazogJ2Fzc2V0cy9hdWRpby9zZnhfc3RyZWFrLndhdicsXG4gICAgICB3cm9uZzogJ2Fzc2V0cy9hdWRpby9zZnhfd3Jvbmcud2F2JyxcbiAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgICAgIGNvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21wbGV0ZS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDQ1MCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheUxlbnNTaGlmdChsZW5zOiBMZW5zTW9kZSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3Qga2V5ID1cbiAgICAgIGxlbnMgPT09ICdza2ltJyA/ICdsZW5zX3NraW0nIDogbGVucyA9PT0gJ3NjYW4nID8gJ2xlbnNfc2NhbicgOiAnbGVuc19jbG9zZSc7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KGtleSwgeyB2b2x1bWU6IDAuNzgsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29ycmVjdChzdHJlYWtMZXZlbFVwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoc3RyZWFrTGV2ZWxVcCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdHJlYWsnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjb3JyZWN0JywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVdyb25nKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3cm9uZycsIHsgdm9sdW1lOiAwLjgyIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlUaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWNrJywgeyB2b2x1bWU6IDAuNTUsIG1pbkdhcE1zOiA0MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNvbXBsZXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjb21wbGV0ZScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBHYW1lU2NyZWVuLCBMZW5zTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbn1cblxuY29uc3QgTEVOU19SR0I6IFJlY29yZDxMZW5zTW9kZSwgW251bWJlciwgbnVtYmVyLCBudW1iZXJdPiA9IHtcbiAgc2tpbTogWzU2LCAxODksIDI0OF0sXG4gIHNjYW46IFsyNDUsIDE1OCwgMTFdLFxuICBjbG9zZTogWzUyLCAyMTEsIDE1M10sXG59O1xuXG5leHBvcnQgY2xhc3MgU2Nhbm5lckNhbnZhc0hVRCB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSBiZ0ltZzogSFRNTEltYWdlRWxlbWVudDtcbiAgcHJpdmF0ZSBlbWJsZW1JbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIGVtYmxlbVJlYWR5ID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG5cbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBhY3RpdmVMZW5zOiBMZW5zTW9kZSA9ICdza2ltJztcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIGxlbnNQdWxzZSA9IDA7IC8vIDAuLjEgYnVyc3Qgb24gbGVucyBzd2l0Y2hcbiAgcHJpdmF0ZSBmZWVkYmFja0ZsYXNoID0gMDsgLy8gPjAgZ3JlZW4vY3lhbiwgPDAgcmVkXG4gIHByaXZhdGUgdXJnZW5jeSA9IDA7IC8vIDAuLjEgd2hlbiB0aW1lciBpcyBsb3dcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcblxuICAvLyBTbW9vdGhseSBpbnRlcnBvbGF0ZWQgUkdCIGFjY2VudFxuICBwcml2YXRlIGN1clIgPSA1NjtcbiAgcHJpdmF0ZSBjdXJHID0gMTg5O1xuICBwcml2YXRlIGN1ckIgPSAyNDg7XG5cbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNhbnZhcyBjb250ZXh0Jyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvc2Nhbm5lcl9kZXNrLnBuZyc7XG5cbiAgICB0aGlzLmVtYmxlbUltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuZW1ibGVtSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuZW1ibGVtUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5lbWJsZW1JbWcuc3JjID0gJ2Fzc2V0cy9zcHJpdGVzL2xlbnNfZW1ibGVtLnBuZyc7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzaXplKCk6IHZvaWQge1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy53aWR0aCA9IE1hdGgubWF4KDMyMCwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJIZWlnaHQpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5yb3VuZCh0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGgucm91bmQodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gIH1cblxuICBwdWJsaWMgc2V0U2NyZWVuKHNjcmVlbjogR2FtZVNjcmVlbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gc2NyZWVuO1xuICB9XG5cbiAgcHVibGljIHNldExlbnMobGVuczogTGVuc01vZGUsIHRyaWdnZXJQdWxzZSA9IHRydWUpOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUxlbnMgPSBsZW5zO1xuICAgIGlmICh0cmlnZ2VyUHVsc2UpIHtcbiAgICAgIHRoaXMubGVuc1B1bHNlID0gMS4wO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRVcmdlbmN5KHU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudXJnZW5jeSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIHUpKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRmVlZGJhY2socG9zaXRpdmU6IGJvb2xlYW4sIHN0cmVha0Jvb3N0ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrRmxhc2ggPSBwb3NpdGl2ZSA/IDEuMCA6IC0xLjA7XG4gICAgY29uc3QgY291bnQgPSBzdHJlYWtCb29zdCA/IDI4IDogcG9zaXRpdmUgPyAxNiA6IDEyO1xuICAgIGNvbnN0IGNvbG9yID0gcG9zaXRpdmVcbiAgICAgID8gc3RyZWFrQm9vc3RcbiAgICAgICAgPyAnI2ZkZTA0NydcbiAgICAgICAgOiBgcmdiKCR7TEVOU19SR0JbdGhpcy5hY3RpdmVMZW5zXS5qb2luKCcsJyl9KWBcbiAgICAgIDogJyNmYjcxODUnO1xuICAgIGNvbnN0IGN4ID0gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogMC40NTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMzU7XG4gICAgICBjb25zdCBzcGVlZCA9IDkwICsgTWF0aC5yYW5kb20oKSAqIChzdHJlYWtCb29zdCA/IDI0MCA6IDE2MCk7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3ggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNDAsXG4gICAgICAgIHk6IGN5ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjAsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIHNpemU6IDIgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzYWZlRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IHNhZmVEdDtcblxuICAgIGNvbnN0IFt0ciwgdGcsIHRiXSA9IExFTlNfUkdCW3RoaXMuYWN0aXZlTGVuc107XG4gICAgY29uc3QgbGVycCA9IE1hdGgubWluKDEsIHNhZmVEdCAqIDEwKTtcbiAgICB0aGlzLmN1clIgKz0gKHRyIC0gdGhpcy5jdXJSKSAqIGxlcnA7XG4gICAgdGhpcy5jdXJHICs9ICh0ZyAtIHRoaXMuY3VyRykgKiBsZXJwO1xuICAgIHRoaXMuY3VyQiArPSAodGIgLSB0aGlzLmN1ckIpICogbGVycDtcblxuICAgIGlmICh0aGlzLmxlbnNQdWxzZSA+IDApIHtcbiAgICAgIHRoaXMubGVuc1B1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5sZW5zUHVsc2UgLSBzYWZlRHQgKiAyLjgpO1xuICAgIH1cbiAgICBpZiAodGhpcy5mZWVkYmFja0ZsYXNoID4gMCkge1xuICAgICAgdGhpcy5mZWVkYmFja0ZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5mZWVkYmFja0ZsYXNoIC0gc2FmZUR0ICogMi40KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuZmVlZGJhY2tGbGFzaCA8IDApIHtcbiAgICAgIHRoaXMuZmVlZGJhY2tGbGFzaCA9IE1hdGgubWluKDAsIHRoaXMuZmVlZGJhY2tGbGFzaCArIHNhZmVEdCAqIDIuNCk7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gc2FmZUR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogc2FmZUR0O1xuICAgICAgcC55ICs9IHAudnkgKiBzYWZlRHQ7XG4gICAgICBwLnZ4ICo9IDAuOTQ7XG4gICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHcgPSB0aGlzLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLmhlaWdodDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zY2FsZSh0aGlzLmRwciwgdGhpcy5kcHIpO1xuXG4gICAgLy8gMS4gQmFzZSBkYXJrIHNsYXRlIGZpbGxcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwODBlMWEnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIDIuIENvdmVyLWZpdCByYXN0ZXIgc2Nhbm5lcl9kZXNrLnBuZyBiYWNrZ3JvdW5kXG4gICAgaWYgKHRoaXMuYmdSZWFkeSkge1xuICAgICAgY29uc3QgaW1nUmF0aW8gPSB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCAvIHRoaXMuYmdJbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdSYXRpbyA9IHcgLyBoO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgb3ggPSAwO1xuICAgICAgbGV0IG95ID0gMDtcbiAgICAgIGlmICh2aWV3UmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdSYXRpbztcbiAgICAgICAgb3kgPSAoaCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ1JhdGlvO1xuICAgICAgICBveCA9ICh3IC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC44ODtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5iZ0ltZywgb3gsIG95LCBkcmF3VywgZHJhd0gpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcbiAgICB9XG5cbiAgICBjb25zdCBhY2NlbnQgPSBgJHtNYXRoLnJvdW5kKHRoaXMuY3VyUil9LCAke01hdGgucm91bmQodGhpcy5jdXJHKX0sICR7TWF0aC5yb3VuZCh0aGlzLmN1ckIpfWA7XG5cbiAgICAvLyAzLiBPcHRpY2FsIGxlbnMgYW1iaWVudCB2aWduZXR0ZSAmIG1vZGUtc3BlY2lmaWMgc2Nhbm5lciBnZW9tZXRyeVxuICAgIGNvbnN0IGN4ID0gdyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IGggKiAwLjU7XG4gICAgY29uc3QgbWF4UiA9IE1hdGguaHlwb3QodywgaCkgKiAwLjU1O1xuXG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIG1heFIgKiAwLjE1LCBjeCwgY3ksIG1heFIpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKCR7YWNjZW50fSwgMC4wMylgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjY1LCBgcmdiYSg2LCAxMSwgMjIsIDAuMjgpYCk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoXG4gICAgICAxLFxuICAgICAgdGhpcy5hY3RpdmVMZW5zID09PSAnY2xvc2UnXG4gICAgICAgID8gYHJnYmEoNCwgMTgsIDE2LCAwLjc4KWBcbiAgICAgICAgOiBgcmdiYSg1LCA5LCAxOCwgMC42NSlgXG4gICAgKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyA0LiBNb2RlLXNwZWNpZmljIGFuaW1hdGVkIG9wdGljYWwgc2Nhbm5lciBsaW5lc1xuICAgIGN0eC5zYXZlKCk7XG4gICAgaWYgKHRoaXMuYWN0aXZlTGVucyA9PT0gJ3NraW0nKSB7XG4gICAgICAvLyBXaWRlIGhvcml6b250YWwgc3dlZXAgYmFyICsgYnJvYWQgYXBlcnR1cmUgYXJjc1xuICAgICAgY29uc3Qgc3dlZXBZID0gKCh0aGlzLmVsYXBzZWQgKiA5NSkgJSAoaCArIDEyMCkpIC0gNjA7XG4gICAgICBjb25zdCBiYXJHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHN3ZWVwWSAtIDM2LCAwLCBzd2VlcFkgKyAzNik7XG4gICAgICBiYXJHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg1NiwxODksMjQ4LDApJyk7XG4gICAgICBiYXJHcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDU2LDE4OSwyNDgsMC4xMiknKTtcbiAgICAgIGJhckdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDU2LDE4OSwyNDgsMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBiYXJHcmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIHN3ZWVwWSAtIDM2LCB3LCA3Mik7XG5cbiAgICAgIC8vIFdpZGUgb3V0ZXIgYXJjc1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoJHthY2NlbnR9LCAwLjE4KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY29uc3QgciA9IE1hdGgubWluKHcsIGgpICogMC40NDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoY3gsIGN5LCByLCAtMC40NSwgMC40NSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgciwgTWF0aC5QSSAtIDAuNDUsIE1hdGguUEkgKyAwLjQ1KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlTGVucyA9PT0gJ3NjYW4nKSB7XG4gICAgICAvLyBDcmlzcCB0YXJnZXRpbmcgcmV0aWNsZSBncmlkICsgc3dlZXBpbmcgdmVydGljYWwgcmFkYXIgYmVhbVxuICAgICAgY29uc3Qgc3dlZXBYID0gKCh0aGlzLmVsYXBzZWQgKiAyMjApICUgKHcgKyAxNjApKSAtIDgwO1xuICAgICAgY29uc3QgYmVhbUdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoc3dlZXBYIC0gNDgsIDAsIHN3ZWVwWCArIDEyLCAwKTtcbiAgICAgIGJlYW1HcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDUsMTU4LDExLDApJyk7XG4gICAgICBiZWFtR3JhZC5hZGRDb2xvclN0b3AoMC44NSwgJ3JnYmEoMjQ1LDE1OCwxMSwwLjEzKScpO1xuICAgICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0NSwxNTgsMTEsMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBiZWFtR3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdChzd2VlcFggLSA0OCwgMCwgNjAsIGgpO1xuXG4gICAgICAvLyBSb3RhdGluZyBkYXNoZWQgdGFyZ2V0IHJpbmdcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgICBjdHgucm90YXRlKHRoaXMuZWxhcHNlZCAqIDAuMjIpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoJHthY2NlbnR9LCAwLjIpYDtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICBjdHguc2V0TGluZURhc2goWzEyLCAxMF0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCBNYXRoLm1pbih3LCBoKSAqIDAuMzYsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIENMT1NFIFJFQUQ6IFRpZ2h0IGNvbmNlbnRyaWMgbWFjcm8gaXJpcyByaW5ncyArIHByZWNpc2lvbiB0aWNrc1xuICAgICAgY29uc3QgYmFzZVIgPSBNYXRoLm1pbih3LCBoKSAqIDAuMzI7XG4gICAgICBjb25zdCBwdWxzZSA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMikgKiA1O1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoJHthY2NlbnR9LCAwLjI0KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhjeCwgY3ksIGJhc2VSICsgcHVsc2UsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoJHthY2NlbnR9LCAwLjE0KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgYmFzZVIgKiAxLjE4IC0gcHVsc2UgKiAwLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIDUuIFRpdGxlIHNjcmVlbiByb3RhdGluZyBvcHRpY2FsIGVtYmxlbSB3YXRlcm1hcmsgYmVoaW5kIHRpdGxlIGNhcmRcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgdGhpcy5lbWJsZW1SZWFkeSkge1xuICAgICAgY29uc3Qgc2l6ZSA9IE1hdGgubWluKHcsIGgpICogMC41MjtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHgudHJhbnNsYXRlKGN4LCBjeSk7XG4gICAgICBjdHgucm90YXRlKHRoaXMuZWxhcHNlZCAqIDAuMTIpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gMC4yNDtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5lbWJsZW1JbWcsIC1zaXplICogMC41LCAtc2l6ZSAqIDAuNSwgc2l6ZSwgc2l6ZSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDYuIExlbnMtc2hpZnQgYXBlcnR1cmUgc2hvY2t3YXZlXG4gICAgaWYgKHRoaXMubGVuc1B1bHNlID4gMC4wMSkge1xuICAgICAgY29uc3QgciA9ICgxIC0gdGhpcy5sZW5zUHVsc2UpICogTWF0aC5taW4odywgaCkgKiAwLjY1ICsgNDA7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBgcmdiYSgke2FjY2VudH0sICR7dGhpcy5sZW5zUHVsc2UgKiAwLjU1fSlgO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDMgKiB0aGlzLmxlbnNQdWxzZSArIDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGN4LCBjeSwgciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIC8vIDcuIFVyZ2VuY3kgcmVkIGVkZ2UgcHVsc2Ugd2hlbiBjb3VudGRvd24gPCA0c1xuICAgIGlmICh0aGlzLnVyZ2VuY3kgPiAwLjAxICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTApO1xuICAgICAgY29uc3QgYWxwaGEgPSB0aGlzLnVyZ2VuY3kgKiAoMC4xNCArIDAuMTQgKiBwdWxzZSk7XG4gICAgICBjb25zdCB1R3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIG1heFIgKiAwLjQ1LCBjeCwgY3ksIG1heFIpO1xuICAgICAgdUdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI0NCw2Myw5NCwwKScpO1xuICAgICAgdUdyYWQuYWRkQ29sb3JTdG9wKDEsIGByZ2JhKDI0NCw2Myw5NCwke2FscGhhLnRvRml4ZWQoMyl9KWApO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHVHcmFkO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIDguIEZlZWRiYWNrIGZsYXNoXG4gICAgaWYgKE1hdGguYWJzKHRoaXMuZmVlZGJhY2tGbGFzaCkgPiAwLjAxKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLmZlZWRiYWNrRmxhc2ggPiAwO1xuICAgICAgY29uc3QgYSA9IE1hdGguYWJzKHRoaXMuZmVlZGJhY2tGbGFzaCkgKiAwLjE2O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHBvcyA/IGByZ2JhKDUyLDIxMSwxNTMsJHthfSlgIDogYHJnYmEoMjQ0LDYzLDk0LCR7YX0pYDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG5cbiAgICAvLyA5LiBQYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IHQgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gdDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgcC5zaXplICogdCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG4gICAgY3R4Lmdsb2JhbEFscGhhID0gMTtcblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IERvc3NpZXJUYXNrLCBMZW5zQ29uZmlnLCBMZW5zTW9kZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IExFTlNfQ09ORklHUzogUmVjb3JkPExlbnNNb2RlLCBMZW5zQ29uZmlnPiA9IHtcbiAgc2tpbToge1xuICAgIGlkOiAnc2tpbScsXG4gICAgbGFiZWw6ICdTS0lNJyxcbiAgICBzaG9ydExhYmVsOiAnV2lkZSAvIEdpc3QnLFxuICAgIGtleUhpbnQ6ICcxJyxcbiAgICB0YWdsaW5lOiAnSGVhZGluZ3MgJiBUb3BpYyBTZW50ZW5jZXMnLFxuICAgIGRyYWluTXVsdGlwbGllcjogMC43NSxcbiAgICBkcmFpbkxhYmVsOiAnMC43NVx1MDBENyBDTE9DSycsXG4gICAgYWNjZW50SGV4OiAnIzM4YmRmOCcsXG4gIH0sXG4gIHNjYW46IHtcbiAgICBpZDogJ3NjYW4nLFxuICAgIGxhYmVsOiAnU0NBTicsXG4gICAgc2hvcnRMYWJlbDogJ1RhcmdldCAvIFNwZWNpZmljcycsXG4gICAga2V5SGludDogJzInLFxuICAgIHRhZ2xpbmU6ICdEYXRlcywgTmFtZXMgJiBGaWd1cmVzJyxcbiAgICBkcmFpbk11bHRpcGxpZXI6IDEuMCxcbiAgICBkcmFpbkxhYmVsOiAnMS4wXHUwMEQ3IENMT0NLJyxcbiAgICBhY2NlbnRIZXg6ICcjZjU5ZTBiJyxcbiAgfSxcbiAgY2xvc2U6IHtcbiAgICBpZDogJ2Nsb3NlJyxcbiAgICBsYWJlbDogJ0NMT1NFIFJFQUQnLFxuICAgIHNob3J0TGFiZWw6ICdNYWNybyAvIE51YW5jZScsXG4gICAga2V5SGludDogJzMnLFxuICAgIHRhZ2xpbmU6ICdRdWFsaWZpZXJzLCBUb25lICYgSXJvbnknLFxuICAgIGRyYWluTXVsdGlwbGllcjogMi4xLFxuICAgIGRyYWluTGFiZWw6ICcyLjFcdTAwRDcgRFJBSU4nLFxuICAgIGFjY2VudEhleDogJyMzNGQzOTknLFxuICB9LFxufTtcblxuZXhwb3J0IGNvbnN0IERPU1NJRVJTOiBEb3NzaWVyVGFza1tdID0gW1xuICAvLyAxLiBTS0lNIFx1MjAxNCBCaWctcGljdHVyZSBnaXN0XG4gIHtcbiAgICBpZDogJ2hhcmJvci1jaGFydGVyJyxcbiAgICBhcmNoaXZlQ29kZTogJ0FSQy0xNzQyLUEnLFxuICAgIHNlY3RvcjogJ1NFQ1RPUiBJIFx1MDBCNyBDSVZJQyBBUkNISVZFUycsXG4gICAgdGl0bGU6ICdUaGUgVGhpcmQgUGllciBDaGFydGVyIG9mIFBvcnQgVmVyZGFuJyxcbiAgICBzdWJ0aXRsZTogJ011bmljaXBhbCBUcmFkZSBMZWRnZXIgJiBHdWlsZCBDb21tZW50YXJ5JyxcbiAgICBvcHRpbWFsTGVuczogJ3NraW0nLFxuICAgIHRpbWVMaW1pdDogMTYsXG4gICAgcXVlc3Rpb246ICdXaGF0IGlzIHRoZSBjZW50cmFsIGFyZ3VtZW50IG9mIHRoaXMgaGlzdG9yaWNhbCBlc3NheT8nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgICdFeHBhbmRpbmcgdGhlIGhhcmJvciBwaWVycyBzb2x2ZWQgY29uZ2VzdGlvbiBvbmx5IGFmdGVyIHRoZSBjaXR5IHJlZm9ybWVkIGhvdyB1bmxvYWRpbmcgZmVlcyB3ZXJlIHNoYXJlZC4nLFxuICAgICAgJ1N0b3JtIGRhbWFnZSBpbiAxNzQyIGZvcmNlZCBQb3J0IFZlcmRhbiB0byBhYmFuZG9uIG1hcml0aW1lIHRyYWRlIGluIGZhdm9yIG9mIG92ZXJsYW5kIGNhcmF2YW5zLicsXG4gICAgICAnTG9jYWwgc2hpcHdyaWdodHMgcHJvdGVzdGVkIHRoZSBjaGFydGVyIGJlY2F1c2UgdGltYmVyIGltcG9ydHMgZXhjZWVkZWQgOTAwIHRvbnMgcGVyIHNlYXNvbi4nLFxuICAgICAgJ1RoZSBIYXJib3IgTWFzdGVyIHNlY3JldGx5IG93bmVkIGFsbCB0aHJlZSBzdG9uZSB3YXJlaG91c2VzIGFsb25nIHRoZSBlYXN0ZXJuIHF1YXkuJyxcbiAgICBdLFxuICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICBldmlkZW5jZUN1ZTogJ0hlYWRpbmdzICsgVG9waWMgU2VudGVuY2VzOiBCdWlsZGluZyBuZXcgc3RvbmUgcGllcnMgZmFpbGVkIHVudGlsIHRoZSAxNzQyIGZlZS1zaGFyaW5nIGNoYXJ0ZXIgY2xlYXJlZCBkb2Nrc2lkZSBkZWxheXMuJyxcbiAgICB0YWN0aWNhbE5vdGU6ICdTS0lNIGhpZ2hsaWdodHMgaGVhZGluZ3MgYW5kIG9wZW5pbmcgdG9waWMgc2VudGVuY2VzIHdoaWxlIGRpbW1pbmcgZGVuc2UgdG9ubmFnZSBmaWd1cmVzXHUyMDE0aWRlYWwgZm9yIG1haW4taWRlYSBnaXN0LicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnSS4gTGltaXRzIG9mIFBoeXNpY2FsIEV4cGFuc2lvbicsXG4gICAgICAgIHRvcGljOiAnQ29uc3RydWN0aW5nIHR3byBsb25nZXIgZ3Jhbml0ZSBwaWVycyBpbiB0aGUgMTczMHMgZmFpbGVkIHRvIHJlbGlldmUgUG9ydCBWZXJkYW5cdTIwMTlzIG5vdG9yaW91cyBzaGlwcGluZyBib3R0bGVuZWNrcy4nLFxuICAgICAgICBib2R5OiAnQmV0d2VlbiBbW3NjYW46MTczMV1dIGFuZCBbW3NjYW46MTczOF1dLCBjaXR5IG1hc29ucyBsYWlkIFtbc2Nhbjo0LDIwMF1dIGRyZXNzZWQgYmxvY2tzIGFsb25nIFtbc2NhbjpFYXN0IEJhc2luXV0sIGV4dGVuZGluZyBiZXJ0aHMgYnkgW1tzY2FuOjE4MCBwYWNlc11dLiBNZXJjaGFudHMgY2VsZWJyYXRlZCB0aGUgZXh0cmEgbW9vcmluZ3MsIFtbcXVhbDp5ZXRdXSBjYXJnbyBicmlncyBzdGlsbCB3YWl0ZWQgc2l4IGRheXMgYXQgYW5jaG9yIHdoaWxlIGNyYW5lcyBzdG9vZCBpZGxlIGJlaGluZCB0YW5nbGVkIGN1c3RvbXMgbGVkZ2VycyBhbmQgcml2YWwgd2hhcmZpbmdlcnMgYXJndWVkIG92ZXIgYmFsbGFzdCBwZXJtaXRzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnSUkuIFRoZSBGZWUtU2hhcmluZyBUdXJuaW5nIFBvaW50JyxcbiAgICAgICAgdG9waWM6ICdUcnVlIGVmZmljaWVuY3kgYXJyaXZlZCBvbmx5IHdoZW4gdGhlIENoYXJ0ZXIgb2YgMTc0MiB1bmlmaWVkIGRvY2t5YXJkIHRhcmlmZnMgYW5kIHBhaWQgcG9ydGVycyBieSBjb21wbGV0ZWQgdHVybmFyb3VuZC4nLFxuICAgICAgICBib2R5OiAnRHJhZnRlZCBieSBNYWdpc3RyYXRlIFtbc2NhbjpDbGFyYSBIb2x0XV0gb24gW1tzY2FuOk9jdG9iZXIgMTQsIDE3NDJdXSwgdGhlIGNvbXBhY3QgcmVwbGFjZWQgW1tzY2FuOmVsZXZlbl1dIG92ZXJsYXBwaW5nIHBpZXIgdG9sbHMgd2l0aCBhIHNpbmdsZSBoYXJib3IgYXNzZXNzbWVudC4gV2l0aGluIFtbc2NhbjpuaW5lIG1vbnRoc11dLCBhdmVyYWdlIHVubG9hZGluZyB0aW1lcyBmZWxsIGZyb20gW1tzY2FuOjExOCBob3Vyc11dIHRvIFtbc2NhbjoyOSBob3Vyc11dLCBwcm92aW5nIHRoYXQgYWRtaW5pc3RyYXRpdmUgcmVmb3JtXHUyMDE0W1txdWFsOm5vdF1dIHN0b25ld29yayBhbG9uZVx1MjAxNHVubG9ja2VkIHRoZSBwb3J0XHUyMDE5cyBwcm9zcGVyaXR5LicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gMi4gU0NBTiBcdTIwMTQgUmFwaWQgZGF0ZSAvIHNwZWNpZmljIGZhY3QgZXh0cmFjdGlvblxuICB7XG4gICAgaWQ6ICdtZXJpZGlhbi1jbG9jaycsXG4gICAgYXJjaGl2ZUNvZGU6ICdBUkMtMTgxOS1DJyxcbiAgICBzZWN0b3I6ICdTRUNUT1IgSSBcdTAwQjcgQ0lWSUMgQVJDSElWRVMnLFxuICAgIHRpdGxlOiAnVGhlIEJyYXNzIE1lcmlkaWFuIENsb2NrIG9mIEJlbGx0b3dlciBTcXVhcmUnLFxuICAgIHN1YnRpdGxlOiAnT2JzZXJ2YXRvcnkgSW5zcGVjdGlvbiBNaW51dGVzJyxcbiAgICBvcHRpbWFsTGVuczogJ3NjYW4nLFxuICAgIHRpbWVMaW1pdDogMTIsXG4gICAgcXVlc3Rpb246ICdJbiB3aGF0IHllYXIgd2FzIHRoZSBjbG9ja1x1MjAxOXMgbWVyY3VyeS1jb21wZW5zYXRlZCBwZW5kdWx1bSBpbnN0YWxsZWQ/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnMTgwNCcsXG4gICAgICAnMTgxOScsXG4gICAgICAnMTgyNycsXG4gICAgICAnMTgzMycsXG4gICAgXSxcbiAgICBjb3JyZWN0SW5kZXg6IDIsXG4gICAgZXZpZGVuY2VDdWU6ICdUYXJnZXQgU2NhbjogXCIuLi5pbnN0YWxsZWQgYSBtZXJjdXJ5LWNvbXBlbnNhdGVkIHBlbmR1bHVtIGluIFsxODI3XS4uLlwiJyxcbiAgICB0YWN0aWNhbE5vdGU6ICdTQ0FOIHNuYXBzIGRpcmVjdGx5IHRvIGRhdGVzIGFuZCBudW1iZXJzIGluIHNlY29uZHM7IENsb3NlIFJlYWQgZHJhaW5zIHRoaXMgdGlnaHQgMTItc2Vjb25kIGNsb2NrIGZhciB0b28gcmFwaWRseS4nLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0kuIEVhcmx5IFN5bmNocm9uaXphdGlvbiBUcmlhbHMnLFxuICAgICAgICB0b3BpYzogJ0NpdmljIHRpbWVrZWVwaW5nIGluIE5vcnRoYnJpZGdlIG9yaWdpbmFsbHkgcmVsaWVkIG9uIGEgc2luZ2xlIGlyb24gdHVycmV0IGNsb2NrIGV4cG9zZWQgdG8gd2ludGVyIGZyb3N0cy4nLFxuICAgICAgICBib2R5OiAnQ29tbWlzc2lvbmVkIGluIFtbc2NhbjoxODA0XV0gYnkgdGhlIFtbc2NhbjpOb3J0aGJyaWRnZSBXYXRjaCBDb3VuY2lsXV0sIHRoZSBvcmlnaW5hbCBnZWFyIHRyYWluIGRyaWZ0ZWQgYnkgbmVhcmx5IFtbc2Nhbjpmb3VyIG1pbnV0ZXNdXSBlYWNoIHdlZWsuIFdoZW4gTWFzdGVyIEhvcm9sb2dpc3QgW1tzY2FuOkdpZGVvbiBNYXJzaF1dIHN1cnZleWVkIHRoZSBiZWxmcnkgaW4gW1tzY2FuOjE4MTldXSwgaGUgY2F0YWxvZ2VkIFtbc2NhbjozNF1dIHdvcm4gcGluaW9uIHRlZXRoIGFuZCBkcmFmdGVkIGEgYmx1ZXByaW50IGZvciBhIHRlbXBlcmF0dXJlLXN0YWJsZSBlc2NhcGVtZW50LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnSUkuIENhbGlicmF0aW9uICYgUHVibGljIEFkb3B0aW9uJyxcbiAgICAgICAgdG9waWM6ICdTdWJzZXF1ZW50IHVwZ3JhZGVzIHR1cm5lZCB0aGUgc3F1YXJlXHUyMDE5cyBkaWFsIGludG8gdGhlIHN0YW5kYXJkIHJlZmVyZW5jZSBmb3IgcmVnaW9uYWwgc3RhZ2Vjb2FjaGVzLicsXG4gICAgICAgIGJvZHk6ICdBZnRlciBmdW5kaW5nIHN0YWxsZWQgZHVyaW5nIHRoZSBbW3NjYW46MTgyMl1dIGdyYWluIHNob3J0YWdlLCB3b3Jrc2hvcCBhcHByZW50aWNlcyBmaW5hbGx5IGluc3RhbGxlZCBhIG1lcmN1cnktY29tcGVuc2F0ZWQgcGVuZHVsdW0gaW4gW1tzY2FuOjE4MjddXSwgY3V0dGluZyBzZWFzb25hbCBkcmlmdCB0byBbW3NjYW46My41IHNlY29uZHNdXSBwZXIgbW9udGguIEJ5IFtbc2NhbjoxODMzXV0sIFtbc2Nhbjpmb3VydGVlbl1dIG5laWdoYm9yaW5nIHBvc3QgdG93bnMgc2V0IHRoZWlyIGRpc3BhdGNoIGhvcm5zIHRvIEJlbGx0b3dlciBTcXVhcmUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyAzLiBDTE9TRSBSRUFEIFx1MjAxNCBDcnVjaWFsIHF1YWxpZmllciB3b3JkIGZsaXBzIG1lYW5pbmdcbiAge1xuICAgIGlkOiAnc2FsdC1yb2FkLXJlbGF5JyxcbiAgICBhcmNoaXZlQ29kZTogJ0FSQy0xNjg4LUYnLFxuICAgIHNlY3RvcjogJ1NFQ1RPUiBJIFx1MDBCNyBDSVZJQyBBUkNISVZFUycsXG4gICAgdGl0bGU6ICdEaXNwYXRjaCBSaWRlcnMgb2YgdGhlIFNhbHQtUm9hZCBSZWxheScsXG4gICAgc3VidGl0bGU6ICdJbnNwZWN0b3ItR2VuZXJhbFx1MjAxOXMgRmllbGQgUmVwb3J0JyxcbiAgICBvcHRpbWFsTGVuczogJ2Nsb3NlJyxcbiAgICB0aW1lTGltaXQ6IDI0LFxuICAgIHF1ZXN0aW9uOiAnQWNjb3JkaW5nIHRvIHRoZSByZXBvcnQsIGhvdyBlZmZlY3RpdmUgd2VyZSB0aGUgbmV3IGlyb24tc2hvZCByZWxheSBjYXJ0cyBhbG9uZyB0aGUgaGlnaCBwYXNzPycsXG4gICAgb3B0aW9uczogW1xuICAgICAgJ1RoZXkgY29uc2lzdGVudGx5IG91dHBlcmZvcm1lZCBwYWNrIG11bGVzIGluIGV2ZXJ5IHNlYXNvbiwgaW5jbHVkaW5nIHdpbnRlciBibGl6emFyZHMuJyxcbiAgICAgICdUaGV5IHJhcmVseSBjb21wbGV0ZWQgdGhlIHN0ZWVwIHBhc3Mgd2l0aG91dCB1bmxvYWRpbmcgaGFsZiB0aGVpciBzYXRjaGVscyBvbnRvIHBhY2sgbXVsZXMuJyxcbiAgICAgICdUaGV5IHdlcmUgYmFubmVkIGJ5IHRoZSBHdWlsZCBvZiBXYXlmYXJlcnMgYWZ0ZXIgYSBzaW5nbGUgYnJpZGdlIGNvbGxhcHNlZCBpbiAxNjg4LicsXG4gICAgICAnVGhleSBkb3VibGVkIHRoZSBzcGVlZCBvZiBkaXNwYXRjaGVzIG9uY2UgdGhlIGVhc3Rlcm4gdG9sbGdhdGUgd2FzIHdpZGVuZWQuJyxcbiAgICBdLFxuICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICBldmlkZW5jZUN1ZTogJ1F1YWxpZmllciBXb3JkOiBcIi4uLmlyb24tc2hvZCBjYXJ0cyBbcmFyZWx5XSBjbGVhcmVkIHRoZSBzd2l0Y2hiYWNrcyB3aXRob3V0IHRyYW5zZmVycmluZyBoYWxmIHRoZWlyIGxlYXRoZXIgc2F0Y2hlbHMgYmFjayBvbnRvIHBhY2sgbXVsZXMuXCInLFxuICAgIHRhY3RpY2FsTm90ZTogJ0NMT1NFIFJFQUQgcmV2ZWFscyB0aGUgYnVyaWVkIHF1YWxpZmllciBcInJhcmVseVwiIHRoYXQgcmV2ZXJzZXMgdGhlIGdsb3dpbmcgb3BlbmluZyBwcmFpc2U7IFNLSU0gYmx1cnMgdGhhdCBleGFjdCBzZW50ZW5jZS4nLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0kuIFRoZSBDb21taXNzaW9uZXJcdTIwMTlzIFNob3djYXNlJyxcbiAgICAgICAgdG9waWM6ICdPbiBmbGF0IHZhbGxleSBjb2JibGVzLCB0aGUgYnJpZ2h0bHkgcGFpbnRlZCBpcm9uLXNob2QgcmVsYXkgY2FydHMgZHJldyBlbnRodXNpYXN0aWMgYXBwbGF1c2UgZnJvbSB0cmVhc3VyeSBvZmZpY2lhbHMuJyxcbiAgICAgICAgYm9keTogJ09yZGVyZWQgaW4gW1tzY2FuOjE2ODhdXSBmcm9tIHRoZSBbW3NjYW46S2VzdHJlbCBGb3VuZHJ5XV0gYXQgYSBjb3N0IG9mIFtbc2Nhbjo2NDAgc2lsdmVyIGNyb3duc11dLCB0aGUgW1tzY2FuOnR3ZWx2ZV1dIHNwcmluZy1tb3VudGVkIGNhcnJpYWdlcyBnbGVhbWVkIGR1cmluZyB0aGUgc3VtbWVyIHBhcmFkZSB0aHJvdWdoIFtbc2NhbjpPYWtoYXZlbl1dLiBQYW1waGxldHMgYm9hc3RlZCB0aGF0IHdoZWVsZWQgY291cmllcnMgd291bGQgc29vbiByZXRpcmUgZXZlcnkgaGlnaGxhbmQgbXVsZSB0ZWFtIGFsb25nIHRoZSBbW3NjYW46MjEwLW1pbGVdXSBzYWx0IGNvcnJpZG9yLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnSUkuIEZpZWxkIFJlYWxpdHkgb24gdGhlIFN3aXRjaGJhY2tzJyxcbiAgICAgICAgdG9waWM6ICdTdGF0aW9uIGxvZ3MgZnJvbSB0aGUgdXBwZXIgcmlkZ2UgdGVsbCBhIG1hcmtlZGx5IGxlc3MgdHJpdW1waGFudCBzdG9yeSBhYm91dCBtb3VudGFpbiBvcGVyYXRpb25zLicsXG4gICAgICAgIGJvZHk6ICdPbmNlIGF1dHVtbiBzbGVldCBnbGF6ZWQgdGhlIFtbc2NhbjpTbGF0ZSBSaWRnZV1dIGdyYWRlcywgdGhlIGhlYXZ5IGlyb24tc2hvZCBjYXJ0cyBbW3F1YWw6cmFyZWx5XV0gY2xlYXJlZCB0aGUgc3dpdGNoYmFja3Mgd2l0aG91dCB0cmFuc2ZlcnJpbmcgaGFsZiB0aGVpciBsZWF0aGVyIHNhdGNoZWxzIGJhY2sgb250byBwYWNrIG11bGVzLiBXYXlzdGF0aW9uIGtlZXBlcnMgbm90ZWRcdTIwMTRbW3F1YWw6aXJvbmljYWxseV1dXHUyMDE0dGhhdCB0aGUgYm9hc3RlZCBcIm11bGUtcmVwbGFjaW5nXCIgY2FycmlhZ2VzIHJlcXVpcmVkIHR3byBleHRyYSB0ZWFtcyBvZiBtdWxlcyBqdXN0IHRvIGhhdWwgdGhlaXIgZW1wdHkgZnJhbWVzIGRvd25oaWxsLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gNC4gU0NBTiBcdTIwMTQgUHJvcGVyIG5vdW4gLyBmaWd1cmUgZXh0cmFjdGlvbiB1bmRlciB0aWdodCBjbG9ja1xuICB7XG4gICAgaWQ6ICdjYW5hbC1sb2NrLXN5c3RlbScsXG4gICAgYXJjaGl2ZUNvZGU6ICdBUkMtMTc4OC1NJyxcbiAgICBzZWN0b3I6ICdTRUNUT1IgSUkgXHUwMEI3IE1BUklUSU1FICYgRU5HSU5FRVJJTkcnLFxuICAgIHRpdGxlOiAnVGhlIE5vcnRoZXJuIENhbmFsIExvY2sgU3RhaXJjYXNlJyxcbiAgICBzdWJ0aXRsZTogJ0NoaWVmIFN1cnZleW9yXHUyMDE5cyBDb25zdHJ1Y3Rpb24gRG9zc2llcicsXG4gICAgb3B0aW1hbExlbnM6ICdzY2FuJyxcbiAgICB0aW1lTGltaXQ6IDExLFxuICAgIHF1ZXN0aW9uOiAnV2hpY2ggZW5naW5lZXIgZGVzaWduZWQgdGhlIGNvdW50ZXJ3ZWlnaHRlZCBzbHVpY2UgdmFsdmVzIGF0IEFzaG1lcmUgUmlzZT8nLFxuICAgIG9wdGlvbnM6IFtcbiAgICAgICdBbGRlbiBQaWtlJyxcbiAgICAgICdNaXJpYW0gVmFuY2UnLFxuICAgICAgJ1RvbWFzIExpbmQnLFxuICAgICAgJ0NvcmluIEJlbGwnLFxuICAgIF0sXG4gICAgY29ycmVjdEluZGV4OiAxLFxuICAgIGV2aWRlbmNlQ3VlOiAnVGFyZ2V0IFNjYW46IFwiLi4uY291bnRlcndlaWdodGVkIHNsdWljZSB2YWx2ZXMgZW5naW5lZXJlZCBieSBbTWlyaWFtIFZhbmNlXS4uLlwiJyxcbiAgICB0YWN0aWNhbE5vdGU6ICdTQ0FOIGlsbHVtaW5hdGVzIGV2ZXJ5IHByb3BlciBub3VuIGluIGdsb3dpbmcgYW1iZXIgYnJhY2tldHMgc28geW91IGNhbiBpc29sYXRlIE1pcmlhbSBWYW5jZSBiZWZvcmUgdGhlIDExLXNlY29uZCB0aW1lciBleHBpcmVzLicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnSS4gU3VydmV5aW5nIHRoZSBSaWRnZScsXG4gICAgICAgIHRvcGljOiAnTGlmdGluZyBncmFpbiBiYXJnZXMgb3ZlciBBc2htZXJlIFJpc2UgcmVxdWlyZWQgZml2ZSBzdGVwcGVkIGJhc2lucyBjYXJ2ZWQgZGlyZWN0bHkgaW50byBsaW1lc3RvbmUuJyxcbiAgICAgICAgYm9keTogJ0luIFtbc2NhbjoxNzg1XV0sIFBhcmxpYW1lbnRhcnkgQ29tbWlzc2lvbmVyIFtbc2NhbjpBbGRlbiBQaWtlXV0gcmVqZWN0ZWQgdHdvIHR1bm5lbCBwcm9wb3NhbHMgZHJhZnRlZCBieSBbW3NjYW46VG9tYXMgTGluZF1dIGFzIHRvbyBjb3N0bHkuIEV4Y2F2YXRpb24gYmVnYW4gdW5kZXIgZm9yZW1hbiBbW3NjYW46Q29yaW4gQmVsbF1dIHdpdGggW1tzY2FuOjM4MF1dIGxhYm9yZXJzIHdvcmtpbmcgaW4gYWx0ZXJuYXRpbmcgbGFudGVybiBzaGlmdHMgYWxvbmcgdGhlIFtbc2NhbjpBc2htZXJlIFJpc2VdXSBjdXQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGhlYWRpbmc6ICdJSS4gSHlkcmF1bGljIFZhbHZlcyAmIE9wZW5pbmcgRGF5JyxcbiAgICAgICAgdG9waWM6ICdSYXBpZCBjaGFtYmVyIGZpbGxpbmcgZGVwZW5kZWQgb24gbG93LWZyaWN0aW9uIGlyb24gZ2F0ZXMgdGhhdCBhIHNpbmdsZSBsb2Nra2VlcGVyIGNvdWxkIGNyYW5rLicsXG4gICAgICAgIGJvZHk6ICdXYXRlciB0cmFuc2ZlciBzcGVkIHVwIGRyYW1hdGljYWxseSB0aGFua3MgdG8gY291bnRlcndlaWdodGVkIHNsdWljZSB2YWx2ZXMgZW5naW5lZXJlZCBieSBbW3NjYW46TWlyaWFtIFZhbmNlXV0gaW4gW1tzY2FuOjE3ODhdXSwgd2hpY2ggZmxvb2RlZCBlYWNoIFtbc2Nhbjo3NC1mb290XV0gYmFzaW4gaW4gW1tzY2FuOnNpeCBtaW51dGVzXV0uIFRoZSBpbmF1Z3VyYWwgd2hlYXQgYmFyZ2UgY2xlYXJlZCBhbGwgW1tzY2FuOmZpdmVdXSBjaGFtYmVycyBvbiBbW3NjYW46SnVuZSAzLCAxNzg5XV0uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA1LiBDTE9TRSBSRUFEIFx1MjAxNCBTdWJ0bGUgaXJvbnkgJiB0b25lIGRldGVjdGlvblxuICB7XG4gICAgaWQ6ICdzaWduYWwtdG93ZXItdGVsZWdyYXBoJyxcbiAgICBhcmNoaXZlQ29kZTogJ0FSQy0xNzk0LVMnLFxuICAgIHNlY3RvcjogJ1NFQ1RPUiBJSSBcdTAwQjcgTUFSSVRJTUUgJiBFTkdJTkVFUklORycsXG4gICAgdGl0bGU6ICdTaHV0dGVyIFRvd2VycyBvZiB0aGUgQ29hc3RhbCBTaWduYWwgTGluZScsXG4gICAgc3VidGl0bGU6ICdBZG1pcmFsdHkgQ2xlcmtcdTIwMTlzIE1hcmdpbmFsaWEnLFxuICAgIG9wdGltYWxMZW5zOiAnY2xvc2UnLFxuICAgIHRpbWVMaW1pdDogMjUsXG4gICAgcXVlc3Rpb246ICdXaGF0IGlzIHRoZSBhdXRob3JcdTIwMTlzIGF0dGl0dWRlIHRvd2FyZCB0aGUgY29tbWl0dGVlXHUyMDE5cyBcImVjb25vbWljYWxcIiBkZWNpc2lvbiB0byBvbWl0IG9pbGVkLWdsYXNzIHNodXR0ZXJzPycsXG4gICAgb3B0aW9uczogW1xuICAgICAgJ0FkbWlyaW5nXHUyMDE0dGhlIGF1dGhvciBwcmFpc2VzIHRoZSBjb21taXR0ZWUgZm9yIHNhdmluZyAxLDQwMCBmbG9yaW5zIGR1cmluZyB3YXJ0aW1lLicsXG4gICAgICAnU2tlcHRpY2FsIGFuZCBpcm9uaWNcdTIwMTR0aGUgYXV0aG9yIGhpbnRzIHRoYXQgdGhlIGNoZWFwIHNob3J0Y3V0IGNyaXBwbGVkIHRoZSB0b3dlcnMgd2hlbmV2ZXIgbWlzdCByb2xsZWQgaW4uJyxcbiAgICAgICdJbmRpZmZlcmVudFx1MjAxNHRoZSBhdXRob3IgYmVsaWV2ZXMgY29hc3RhbCBmb2cgaGFkIG5vIG1lYXN1cmFibGUgaW1wYWN0IG9uIHNlbWFwaG9yZSB2aXNpYmlsaXR5LicsXG4gICAgICAnRW50aHVzaWFzdGljXHUyMDE0dGhlIGF1dGhvciByZWNvbW1lbmRzIGFkb3B0aW5nIHVucGFpbnRlZCBwaW5lIGxvdXZlcnMgb24gZXZlcnkgaW5sYW5kIGhpbGwuJyxcbiAgICBdLFxuICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICBldmlkZW5jZUN1ZTogJ051YW5jZSAmIElyb255OiBcIltTdXBwb3NlZGx5XSBhbiBlY29ub21pY2FsIHRyaXVtcGguLi4gW2V4Y2VwdF0gdGhhdCBjb2FzdGFsIG1pc3QgYmxpbmRlZCB0aGUgdW5nbGF6ZWQgZnJhbWVzIG5lYXJseSBoYWxmIHRoZSB5ZWFyLlwiJyxcbiAgICB0YWN0aWNhbE5vdGU6ICdDTE9TRSBSRUFEIGNhdGNoZXMgdGhlIGlyb25pYyBxdWFsaWZpZXJzIFwic3VwcG9zZWRseVwiIGFuZCBcImV4Y2VwdFwiLCBleHBvc2luZyB0aGUgY2xlcmtcdTIwMTlzIHNoYXJwIGNyaXRpY2lzbSBiZW5lYXRoIHBvbGl0ZSBsYW5ndWFnZS4nLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0kuIFJhcGlkIFJlbGF5IEFsb25nIHRoZSBDbGlmZnMnLFxuICAgICAgICB0b3BpYzogJ09uIGNsb3VkbGVzcyBhZnRlcm5vb25zLCB0aGUgY2hhaW4gb2YgaGlsbHRvcCBzZW1hcGhvcmUgdG93ZXJzIGZsYXNoZWQgZmxlZXQgb3JkZXJzIGVpZ2h0eSBtaWxlcyBpbiB0d2VsdmUgbWludXRlcy4nLFxuICAgICAgICBib2R5OiAnQnVpbHQgYmV0d2VlbiBbW3NjYW46MTc5Ml1dIGFuZCBbW3NjYW46MTc5NF1dLCB0aGUgW1tzY2FuOmVpZ2h0ZWVuXV0gdGltYmVyIHN0YXRpb25zIHVzZWQgc2l4IGhpbmdlZCB3b29kZW4gbG91dmVycyByZWFkIHRocm91Z2ggYnJhc3Mgc3B5Z2xhc3Nlcy4gSW4gZHJ5IEp1bHkgYWlyLCBvcGVyYXRvcnMgYWxvbmcgW1tzY2FuOkNhcGUgSGFycm93XV0gdHJhbnNtaXR0ZWQgW1tzY2FuOjQyXV0gY29kZWQgZGlzcGF0Y2hlcyBiZWZvcmUgYSBjb3VyaWVyIGhvcnNlIGNvdWxkIHNhZGRsZS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0lJLiBUaGUgQ29zdCBvZiBcIkVjb25vbXlcIicsXG4gICAgICAgIHRvcGljOiAnQnVkZ2V0IHJldmlzaW9ucyBmcm9tIHRoZSBUcmVhc3VyeSBCb2FyZCByZXNoYXBlZCB0aGUgZmluYWwgZml0dGluZ3Mgb2YgZXZlcnkgY29hc3RhbCBzdGF0aW9uLicsXG4gICAgICAgIGJvZHk6ICdEcm9wcGluZyB0aGUgb2lsZWQtZ2xhc3MgbGFudGVybiBzaHV0dGVycyB3YXMgW1txdWFsOnN1cHBvc2VkbHldXSBhbiBcImVjb25vbWljYWwgdHJpdW1waFwiIHRoYXQgc2hhdmVkIFtbc2NhbjoxLDQwMCBmbG9yaW5zXV0gb2ZmIHRoZSBsZWRnZXJcdTIwMTRbW3F1YWw6ZXhjZXB0XV0gdGhhdCBjb2FzdGFsIG1pc3QgYmxpbmRlZCB0aGUgdW5nbGF6ZWQgZnJhbWVzIFtbcXVhbDpuZWFybHldXSBoYWxmIHRoZSB5ZWFyLiBUaGUgYWRtaXJhbHR5IHRodXMgc2F2ZWQgYSBtb2Rlc3Qgc3VtIG9uIGdsYXNzIHdoaWxlIHBheWluZyBbW3NjYW46dGhyZWUgdGltZXNdXSBhcyBtdWNoIHRvIGhpcmUgZW1lcmdlbmN5IGRpc3BhdGNoIHNsb29wcyBldmVyeSBhdXR1bW4uJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA2LiBTS0lNIFx1MjAxNCBCaWctcGljdHVyZSBzeW50aGVzaXMgYWNyb3NzIDMgc2VjdGlvbnNcbiAge1xuICAgIGlkOiAnZ2xhc3Nob3VzZS1hcmNoaXZlJyxcbiAgICBhcmNoaXZlQ29kZTogJ0FSQy0xODY0LUInLFxuICAgIHNlY3RvcjogJ1NFQ1RPUiBJSSBcdTAwQjcgTUFSSVRJTUUgJiBFTkdJTkVFUklORycsXG4gICAgdGl0bGU6ICdUaGUgR2xhc3Nob3VzZSBCb3RhbmljYWwgQXJjaGl2ZScsXG4gICAgc3VidGl0bGU6ICdDdXJhdG9yaWFsIFJldHJvc3BlY3RpdmUnLFxuICAgIG9wdGltYWxMZW5zOiAnc2tpbScsXG4gICAgdGltZUxpbWl0OiAxNSxcbiAgICBxdWVzdGlvbjogJ0hvdyBpcyB0aGlzIGVzc2F5IG9yZ2FuaXplZCB0byBwcmVzZW50IGl0cyBtYWluIGlkZWE/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnSXQgY29udHJhc3RzIGVhcmx5IGRlY29yYXRpdmUgZ2xhc3Nob3VzZXMgd2l0aCB0aGUgYXJjaGl2ZVx1MjAxOXMgbGF0ZXIgc2hpZnQgdG93YXJkIHByZXNlcnZpbmcgbWVkaWNpbmFsIGFuZCBjcm9wIHNwZWNpbWVucy4nLFxuICAgICAgJ0l0IGdpdmVzIGEgY2hyb25vbG9naWNhbCBiaW9ncmFwaHkgb2YgYSBzaW5nbGUgaGVhZCBnYXJkZW5lciBmcm9tIGNoaWxkaG9vZCB0byByZXRpcmVtZW50LicsXG4gICAgICAnSXQgYXJndWVzIHRoYXQgaXJvbi1mcmFtZWQgY29uc2VydmF0b3JpZXMgc2hvdWxkIGJlIGRpc21hbnRsZWQgdG8gcmVjb3ZlciBjb2FsIGZ1ZWwuJyxcbiAgICAgICdJdCBsaXN0cyBldmVyeSBvcmNoaWQgc3BlY2llcyBjYXRhbG9nZWQgYmV0d2VlbiAxODY0IGFuZCAxODcxIGluIGFscGhhYmV0aWNhbCBvcmRlci4nLFxuICAgIF0sXG4gICAgY29ycmVjdEluZGV4OiAwLFxuICAgIGV2aWRlbmNlQ3VlOiAnU3RydWN0dXJlIHZpYSBTS0lNOiBTZWN0aW9uIEkgKG9ybmFtZW50YWwgY3VyaW9zaXR5KSBcdTIxOTIgU2VjdGlvbiBJSSAoc2hpZnQgdG8gaGFyZHkgbWVkaWNpbmFsICYgY3JvcCBwcmVzZXJ2YXRpb24pLicsXG4gICAgdGFjdGljYWxOb3RlOiAnU0tJTSBsZXRzIHlvdSByZWFkIGFsbCBoZWFkaW5ncyBhbmQgdG9waWMgc2VudGVuY2VzIGluIDQgc2Vjb25kcyB0byBtYXAgdGhlIGVzc2F5XHUyMDE5cyBjb250cmFzdCBzdHJ1Y3R1cmUgd2l0aG91dCBnZXR0aW5nIGJvZ2dlZCBkb3duIGluIGRldGFpbHMuJyxcbiAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICB7XG4gICAgICAgIGhlYWRpbmc6ICdJLiBQYXZpbGlvbnMgb2YgT3JuYW1lbnRhbCBSYXJpdHknLFxuICAgICAgICB0b3BpYzogJ1doZW4gdGhlIFJveWFsIEdsYXNzaG91c2UgZmlyc3Qgb3BlbmVkIGluIDE4NDgsIHBhdHJvbnMgdHJlYXRlZCBpdCBsYXJnZWx5IGFzIGEgZmFzaGlvbmFibGUgc2Fsb24gZm9yIGV4b3RpYyBibG9vbXMuJyxcbiAgICAgICAgYm9keTogJ0NvYWwtZmlyZWQgYm9pbGVycyBtYWludGFpbmVkIFtbc2Nhbjo3OCBkZWdyZWVzXV0gYmVuZWF0aCBbW3NjYW46Myw2MDBdXSBjdXJ2ZWQgcGFuZXMgc28gYXJpc3RvY3JhdHMgZnJvbSBbW3NjYW46VmFsZWNyZXN0XV0gY291bGQgc3Ryb2xsIHBhc3QgdG93ZXJpbmcgZmVybnMgYW5kIGNyaW1zb24gb3JjaGlkcy4gQ3VyYXRvcnMgdHJhY2tlZCB2aXNpdG9yIHRpY2tldCBjb3VudHMgbW9yZSBjbG9zZWx5IHRoYW4gc2VlZCB2aWFiaWxpdHksIFtbcXVhbDptZXJlbHldXSBwcmVzc2luZyBzcGFyZSBwZXRhbHMgaW50byB2ZWx2ZXQgc291dmVuaXIgYWxidW1zLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnSUkuIFBpdm90IHRvIEFncmljdWx0dXJhbCBQcmVzZXJ2YXRpb24nLFxuICAgICAgICB0b3BpYzogJ0ZvbGxvd2luZyB0aGUgYmxpZ2h0IHdpbnRlcnMgb2YgdGhlIDE4NjBzLCBkaXJlY3RvcnMgdHJhbnNmb3JtZWQgdGhlIGNvbnNlcnZhdG9yeSBpbnRvIGEgbGl2aW5nIHNlZWQgYmFuayBmb3IgcmVzaWxpZW50IGNyb3BzIGFuZCBtZWRpY2luYWwgaGVyYnMuJyxcbiAgICAgICAgYm9keTogJ1VuZGVyIGJvdGFuaXN0IFtbc2NhbjpEci4gSGVsZW5hIE9ybG92XV0sIHRoZSBbW3NjYW46MTg2NF1dIGNoYXJ0ZXIgZGVkaWNhdGVkIFtbc2NhbjpzZXZlbnR5IHBlcmNlbnRdXSBvZiBoZWF0ZWQgYmVuY2hlcyB0byBmcm9zdC10b2xlcmFudCBiYXJsZXkgc3RyYWlucywgcXVpbmluZSBiYXJrIHNhcGxpbmdzLCBhbmQgYmxpZ2h0LXJlc2lzdGFudCB0dWJlcnMuIEZyZWUgcGFja2V0cyBkaXN0cmlidXRlZCB0byBbW3NjYW46MjQwXV0gcHJvdmluY2lhbCBmYXJtcyB0dXJuZWQgYW4gZWxpdGUgc2hvd3BpZWNlIGludG8gYSBwdWJsaWMgbGlmZWxpbmUuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcblxuICAvLyA3LiBTQ0FOIFx1MjAxNCBGYXN0IG51bWVyaWNhbCBjb21wYXJpc29uXG4gIHtcbiAgICBpZDogJ3NpbHZlci1wcmVzcy1hbG1hbmFjJyxcbiAgICBhcmNoaXZlQ29kZTogJ0FSQy0xNjk1LVAnLFxuICAgIHNlY3RvcjogJ1NFQ1RPUiBJSUkgXHUwMEI3IEdVSUxEICYgU0NJRU5USUZJQyBDSFJPTklDTEVTJyxcbiAgICB0aXRsZTogJ1RoZSBTaWx2ZXItUHJlc3MgQWxtYW5hYyBvZiAxNjk1JyxcbiAgICBzdWJ0aXRsZTogJ1ByaW50c2hvcCBMZWRnZXIgJiBDaXJjdWxhdGlvbiBBdWRpdCcsXG4gICAgb3B0aW1hbExlbnM6ICdzY2FuJyxcbiAgICB0aW1lTGltaXQ6IDExLFxuICAgIHF1ZXN0aW9uOiAnSG93IG1hbnkgY29waWVzIG9mIHRoZSByZXZpc2VkIHRpZGUtdGFibGUgZWRpdGlvbiB3ZXJlIHByaW50ZWQgaW4gdGhlIHdpbnRlciBydW4/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnMSwyNTAgY29waWVzJyxcbiAgICAgICczLDgwMCBjb3BpZXMnLFxuICAgICAgJzYsNDAwIGNvcGllcycsXG4gICAgICAnOSwxMDAgY29waWVzJyxcbiAgICBdLFxuICAgIGNvcnJlY3RJbmRleDogMixcbiAgICBldmlkZW5jZUN1ZTogJ1RhcmdldCBTY2FuOiBcIi4uLndpbnRlciBydW4gb2YgWzYsNDAwXSBzdGl0Y2hlZCBjb3BpZXMgb2YgdGhlIHJldmlzZWQgdGlkZS10YWJsZSBlZGl0aW9uLi4uXCInLFxuICAgIHRhY3RpY2FsTm90ZTogJ1NDQU4gc3BvdGxpZ2h0cyBhbGwgZm91ciBudW1iZXJzIGNsZWFubHkgc28geW91IGNhbiBtYXRjaCBcIndpbnRlciBydW4gLyByZXZpc2VkIHRpZGUtdGFibGVcIiBpbW1lZGlhdGVseSB1bmRlciB0aGUgMTEtc2Vjb25kIGNsb2NrLicsXG4gICAgcGFyYWdyYXBoczogW1xuICAgICAge1xuICAgICAgICBoZWFkaW5nOiAnSS4gRm91bmRyeSBUeXBlICYgUGFwZXIgU3VwcGx5JyxcbiAgICAgICAgdG9waWM6ICdIaWdoLXZvbHVtZSBhbG1hbmFjIHByaW50aW5nIGRlcGVuZGVkIG9uIGR1cmFibGUgYWxsb3kgdHlwZSBhbmQgc3RlYWR5IHJhZy1wYXBlciBzaGlwbWVudHMuJyxcbiAgICAgICAgYm9keTogJ0luIFtbc2NhbjoxNjkzXV0sIFtbc2NhbjpCcmFtd2VsbCBQcmVzc11dIGlzc3VlZCBhbiBpbml0aWFsIGF1dHVtbiBiYXRjaCBvZiBbW3NjYW46MSwyNTBdXSBwb2NrZXQgY2FsZW5kYXJzIHVzaW5nIHNvZnQgbGVhZCBsZXR0ZXJzIHRoYXQgYmx1cnJlZCBhZnRlciBbW3NjYW46dHdvIHdlZWtzXV0uIEFmdGVyIGltcG9ydGluZyB0aW4taGFyZGVuZWQgbWF0cmljZXMgZnJvbSBbW3NjYW46TGluZGVuYnVyZ11dLCBmb3JlbWFuIFtbc2NhbjpTb3JlbiBWYWxlXV0gZXhwYW5kZWQgdGhlIHNwcmluZyBicm9hZHNoZWV0IG91dHB1dCB0byBbW3NjYW46Myw4MDBdXSBzaGVldHMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGhlYWRpbmc6ICdJSS4gVGhlIDE2OTUgV2ludGVyIFN1cmdlJyxcbiAgICAgICAgdG9waWM6ICdNYXJpbmVyc1x1MjAxOSBkZW1hbmQgZm9yIGNvcnJlY3RlZCBsdW5hciB0YWJsZXMgZHJvdmUgdGhlIHdvcmtzaG9wXHUyMDE5cyBsYXJnZXN0IHByZXNzIHJ1biBvZiB0aGUgZGVjYWRlLicsXG4gICAgICAgIGJvZHk6ICdXb3JraW5nIHR3byBvYWsgc2NyZXcgcHJlc3NlcyBhcm91bmQgdGhlIGNsb2NrIGluIFtbc2NhbjpKYW51YXJ5IDE2OTVdXSwgam91cm5leW1lbiBjb21wbGV0ZWQgYSB3aW50ZXIgcnVuIG9mIFtbc2Nhbjo2LDQwMF1dIHN0aXRjaGVkIGNvcGllcyBvZiB0aGUgcmV2aXNlZCB0aWRlLXRhYmxlIGVkaXRpb24sIG91dHBhY2luZyB0aGUgcml2YWwgW1tzY2FuOk1lcmNlciBHdWlsZF1dXHUyMDE5cyBhbm51YWwgdG90YWwgb2YgW1tzY2FuOjksMTAwXV0gbWl4ZWQgcGFtcGhsZXRzLicsXG4gICAgICB9LFxuICAgIF0sXG4gIH0sXG5cbiAgLy8gOC4gQ0xPU0UgUkVBRCBcdTIwMTQgTmVnYXRpb24gLyBleGNlcHRpb24gcXVhbGlmaWVyIHRyYXBcbiAge1xuICAgIGlkOiAnc3RlYW0tbG9vbS1wZXRpdGlvbicsXG4gICAgYXJjaGl2ZUNvZGU6ICdBUkMtMTgzMS1HJyxcbiAgICBzZWN0b3I6ICdTRUNUT1IgSUlJIFx1MDBCNyBHVUlMRCAmIFNDSUVOVElGSUMgQ0hST05JQ0xFUycsXG4gICAgdGl0bGU6ICdUaGUgV2VhdmVyc1x1MjAxOSBDb29wZXJhdGl2ZSBQZXRpdGlvbiBvZiAxODMxJyxcbiAgICBzdWJ0aXRsZTogJ01pbGwtRGlzdHJpY3QgUGFybGlhbWVudGFyeSBUZXN0aW1vbnknLFxuICAgIG9wdGltYWxMZW5zOiAnY2xvc2UnLFxuICAgIHRpbWVMaW1pdDogMjUsXG4gICAgcXVlc3Rpb246ICdXaGljaCBzdGF0ZW1lbnQgYWNjdXJhdGVseSByZWZsZWN0cyB0aGUgY29vcGVyYXRpdmVcdTIwMTlzIHBvc2l0aW9uIG9uIG1lY2hhbmljYWwgcG93ZXIgbG9vbXM/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnVGhleSBkZW1hbmRlZCB0aGUgY29tcGxldGUgZGVzdHJ1Y3Rpb24gb2YgYWxsIHN0ZWFtLWRyaXZlbiBsb29tcyBhY3Jvc3MgdGhlIHZhbGxleS4nLFxuICAgICAgJ1RoZXkgZGlkIG5vdCBvcHBvc2Ugc3RlYW0gbG9vbXMgb3V0cmlnaHQsIHByb3ZpZGVkIG1pbGxzIGZ1bmRlZCBzYWZldHkgZ3VhcmRzIGFuZCBhcHByZW50aWNlc2hpcCBzdGlwZW5kcy4nLFxuICAgICAgJ1RoZXkgY2xhaW1lZCBoYW5kbG9vbXMgd2VyZSBmYXN0ZXIgdGhhbiBzdGVhbSBtYWNoaW5lcnkgZm9yIHdlYXZpbmcgY29hcnNlIHNhaWxjbG90aC4nLFxuICAgICAgJ1RoZXkgYWdyZWVkIHRvIGxvd2VyIHdhZ2VzIGJ5IHRoaXJ0eSBwZXJjZW50IGluIGV4Y2hhbmdlIGZvciBzaG9ydGVyIHdpbnRlciBob3Vycy4nLFxuICAgIF0sXG4gICAgY29ycmVjdEluZGV4OiAxLFxuICAgIGV2aWRlbmNlQ3VlOiAnUXVhbGlmaWVyIFdvcmRzOiBcIi4uLnBldGl0aW9uZXJzIGRpZCBbbm90XSBjYWxsIGZvciBiYW5uaW5nIHN0ZWFtIGxvb21zLi4uIFtkZXNwaXRlXSBuZXdzcGFwZXIgY2FyaWNhdHVyZXMuLi5cIicsXG4gICAgdGFjdGljYWxOb3RlOiAnQ0xPU0UgUkVBRCB1bmNvdmVycyBcIm5vdFwiIGFuZCBcImRlc3BpdGVcIiwgZGVmZWF0aW5nIHRoZSB0cmljayBvcHRpb24gdGhhdCByZXBlYXRzIHRoZSBzZW5zYXRpb25hbCBuZXdzcGFwZXIgY2FyaWNhdHVyZS4nLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0kuIEhlYWRsaW5lcyBWZXJzdXMgVGVzdGltb255JyxcbiAgICAgICAgdG9waWM6ICdDaXR5IGJyb2Fkc2hlZXRzIHBvcnRyYXllZCB0aGUgMTgzMSBtaWxsLWRpc3RyaWN0IG1hcmNoIGFzIGEgcmVja2xlc3MgY3J1c2FkZSB0byBzbWFzaCBldmVyeSBuZXcgZW5naW5lLicsXG4gICAgICAgIGJvZHk6ICdDYXJ0b29uaXN0cyBpbiBbW3NjYW46UmVkZm9yZF1dIHNrZXRjaGVkIGFuZ3J5IGd1aWxkIGVsZGVycyBodXJsaW5nIHNodXR0bGVzIGF0IGJyYXNzIGJvaWxlcnMgYWZ0ZXIgW1tzY2FuOmZvdXJdXSB3b3Jrc2hvcHMgaW5zdGFsbGVkIFtbc2NhbjoyOF1dIHN0ZWFtIGxvb21zIGFsb25nIFtbc2NhbjpSaXZlciBNaWxsIExhbmVdXS4gUmVhZGVycyB3aG8gc2F3IG9ubHkgdGhlIGZyb250LXBhZ2Ugd29vZGN1dHMgYXNzdW1lZCB0aGUgd2VhdmVycyByZWplY3RlZCBhbGwgaW5kdXN0cmlhbCBjaGFuZ2UuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGhlYWRpbmc6ICdJSS4gVGhlIEFjdHVhbCBDbGF1c2VzIG9mIHRoZSBQZXRpdGlvbicsXG4gICAgICAgIHRvcGljOiAnVGhlIHNpZ25lZCBwYXJjaG1lbnQgZGVsaXZlcmVkIHRvIHRoZSBhc3NlbWJseSByZXZlYWxzIGEgZmFyIG1vcmUgbWVhc3VyZWQgc2V0IG9mIGNvbmRpdGlvbnMuJyxcbiAgICAgICAgYm9keTogJ1tbcXVhbDpEZXNwaXRlXV0gbmV3c3BhcGVyIGNhcmljYXR1cmVzLCB0aGUgW1tzY2FuOjQxMl1dIHBldGl0aW9uZXJzIGRpZCBbW3F1YWw6bm90XV0gY2FsbCBmb3IgYmFubmluZyBzdGVhbSBsb29tczsgcmF0aGVyLCB0aGV5IHdlbGNvbWVkIG1lY2hhbml6ZWQgd2VhdmluZyBmb3IgaGVhdnkgc2FpbGNsb3RoIFtbcXVhbDpwcm92aWRlZF1dIG1pbGwgb3duZXJzIGluc3RhbGxlZCBpcm9uIHNodXR0bGUgZ3VhcmRzIGFuZCByZXNlcnZlZCBbW3NjYW46Zml2ZSBwZXJjZW50XV0gb2YgcHJvZml0cyBmb3IgZGlzcGxhY2VkLWFwcHJlbnRpY2UgcmV0cmFpbmluZy4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXG4gIC8vIDkuIFNLSU0gXHUyMDE0IEZpbmFsIGhpZ2gtc3BlZWQgc3ludGhlc2lzXG4gIHtcbiAgICBpZDogJ3BvbGFyLWJhcm9tZXRlci1uZXR3b3JrJyxcbiAgICBhcmNoaXZlQ29kZTogJ0FSQy0xODc5LVcnLFxuICAgIHNlY3RvcjogJ1NFQ1RPUiBJSUkgXHUwMEI3IEdVSUxEICYgU0NJRU5USUZJQyBDSFJPTklDTEVTJyxcbiAgICB0aXRsZTogJ1RoZSBCb3JlYWwgQmFyb21ldGVyIFN0YXRpb24gTmV0d29yaycsXG4gICAgc3VidGl0bGU6ICdNZXRlb3JvbG9naWNhbCBDb25ncmVzcyBGaW5hbCBCcmllZicsXG4gICAgb3B0aW1hbExlbnM6ICdza2ltJyxcbiAgICB0aW1lTGltaXQ6IDE1LFxuICAgIHF1ZXN0aW9uOiAnV2hhdCBpcyB0aGUgb3ZlcmFsbCB0YWtlYXdheSBvZiB0aGUgTWV0ZW9yb2xvZ2ljYWwgQ29uZ3Jlc3MgYnJpZWY/JyxcbiAgICBvcHRpb25zOiBbXG4gICAgICAnQ29vcmRpbmF0aW5nIHNpbXVsdGFuZW91cyBkYWlseSByZWFkaW5ncyBhY3Jvc3Mgc2NhdHRlcmVkIHN0YXRpb25zIG1hZGUgc3Rvcm0gZm9yZWNhc3RpbmcgcG9zc2libGUgZm9yIHRoZSBmaXJzdCB0aW1lLicsXG4gICAgICAnTWVyY3VyeSBiYXJvbWV0ZXJzIGJyb2tlIHRvbyBmcmVxdWVudGx5IGluIHN1Yi16ZXJvIHdlYXRoZXIgdG8gYmUgdXNlZCBhbnl3aGVyZSBub3J0aCBvZiA1NSBkZWdyZWVzLicsXG4gICAgICAnT25seSBjb2FzdGFsIGxpZ2h0aG91c2VzIGNvbnRyaWJ1dGVkIHVzZWZ1bCB3aW5kIG1lYXN1cmVtZW50cyBkdXJpbmcgdGhlIDE4Nzkgd2ludGVyIHNlYXNvbi4nLFxuICAgICAgJ1RoZSBDb25ncmVzcyB2b3RlZCB0byByZXBsYWNlIHRlbGVncmFwaCB3aXJlcyB3aXRoIGNhcnJpZXIgcGlnZW9ucyBpbiBtb3VudGFpbiB2YWxsZXlzLicsXG4gICAgXSxcbiAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgZXZpZGVuY2VDdWU6ICdIZWFkaW5ncyArIFRvcGljIFNlbnRlbmNlczogSXNvbGF0ZWQgbG9ncyB3ZXJlIHVzZWxlc3M7IHN5bmNocm9uaXplZCAwNzowMCByZWFkaW5ncyBhY3Jvc3Mgc3RhdGlvbnMgdHVybmVkIHJhdyBwcmVzc3VyZSBkcm9wcyBpbnRvIHN0b3JtIHdhcm5pbmdzLicsXG4gICAgdGFjdGljYWxOb3RlOiAnU0tJTSBpbW1lZGlhdGVseSBzdXJmYWNlcyB0aGUgdHdvLXN0ZXAgYXJjIGZyb20gaXNvbGF0ZWQgZGlhcmllcyB0byBzeW5jaHJvbml6ZWQgbmV0d29yayBmb3JlY2FzdGluZ1x1MjAxNG1heGltdW0gc3BlZWQgbXVsdGlwbGllciEnLFxuICAgIHBhcmFncmFwaHM6IFtcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0kuIFRoZSBCbGluZG5lc3Mgb2YgSXNvbGF0ZWQgTG9ncycsXG4gICAgICAgIHRvcGljOiAnRm9yIGRlY2FkZXMsIHNvbGl0YXJ5IHdlYXRoZXIgb2JzZXJ2ZXJzIHJlY29yZGVkIG1ldGljdWxvdXMgcHJlc3N1cmUgcmVhZGluZ3MgdGhhdCBjb3VsZCBuZXZlciB3YXJuIGFueW9uZSBvZiBhbiBhcHByb2FjaGluZyBnYWxlLicsXG4gICAgICAgIGJvZHk6ICdCZXR3ZWVuIFtbc2NhbjoxODQwXV0gYW5kIFtbc2NhbjoxODcyXV0sIGxpZ2h0aG91c2Uga2VlcGVycyBhdCBbW3NjYW46Q2FwZSBGZW5dXSBhbmQgc2Nob29sbWFzdGVycyBpbiBbW3NjYW46VmFybl1dIGZpbGxlZCBbW3NjYW46MTkwXV0gbGVhdGhlciBub3RlYm9va3Mgd2l0aCBtZXJjdXJ5IGhlaWdodHMuIEJlY2F1c2UgZWFjaCBsZWRnZXIgdHJhdmVsZWQgYnkgbW9udGhseSBtYWlsIGNvYWNoLCBzY2llbnRpc3RzIGNvdWxkIFtbcXVhbDpvbmx5XV0gYW5hbHl6ZSBzdG9ybXMgd2Vla3MgYWZ0ZXIgcm9vZnMgaGFkIGFscmVhZHkgYmxvd24gYXdheS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaGVhZGluZzogJ0lJLiBTeW5jaHJvbml6ZWQgRm9yZWNhc3RpbmcgYXQgRGF3bicsXG4gICAgICAgIHRvcGljOiAnTGlua2luZyB0aGlydHktdHdvIHN0YXRpb25zIHRvIHdpcmUgc2ltdWx0YW5lb3VzIG1vcm5pbmcgcmVhZGluZ3MgZmluYWxseSBsZXQgbWFwbWFrZXJzIHRyYWNrIHN0b3JtIGZyb250cyBpbiByZWFsIHRpbWUuJyxcbiAgICAgICAgYm9keTogJ0xhdW5jaGVkIGluIFtbc2NhbjpOb3ZlbWJlciAxODc5XV0sIHRoZSBbW3NjYW46Qm9yZWFsIENvbXBhY3RdXSByZXF1aXJlZCBldmVyeSBvYnNlcnZlciB0byB0ZWxlZ3JhcGggYmFyb21ldHJpYyBwcmVzc3VyZSBhbmQgd2luZCBiZWFyaW5nIGF0IGV4YWN0bHkgW1tzY2FuOjA3OjAwXV0uIFdpdGhpbiBbW3NjYW46b25lIHdpbnRlcl1dLCBjb2FzdGFsIHBvcnRzIHJlY2VpdmVkIFtbc2NhbjplaWdodGVlbiBob3Vyc11dIG9mIGFkdmFuY2UgZ2FsZSB3YXJuaW5nLCBzbGFzaGluZyBmaXNoaW5nLWZsZWV0IGxvc3NlcyBieSBbW3NjYW46Zm9ydHktdHdvIHBlcmNlbnRdXS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBTY2FubmVyQ2FudmFzSFVEIH0gZnJvbSAnLi9jYW52YXNIdWQnO1xuaW1wb3J0IHsgRE9TU0lFUlMsIExFTlNfQ09ORklHUyB9IGZyb20gJy4vZGF0YS9kb3NzaWVycyc7XG5pbXBvcnQge1xuICBEb3NzaWVyVGFzayxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExlbnNNb2RlLFxuICBSb3VuZE91dGNvbWUsXG4gIFNwcmludFN0YXRzLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgSElHSF9TQ09SRV9LRVkgPSAnbGV4aWNvbl9sZW5zX3NwcmludF9oaWdoX3Njb3JlJztcbmNvbnN0IE9QVElPTl9MRVRURVJTID0gWydBJywgJ0InLCAnQycsICdEJ10gYXMgY29uc3Q7XG5cbmZ1bmN0aW9uIGVzY2FwZUh0bWwocmF3OiBzdHJpbmcpOiBzdHJpbmcge1xuICByZXR1cm4gcmF3XG4gICAgLnJlcGxhY2UoLyYvZywgJyZhbXA7JylcbiAgICAucmVwbGFjZSgvPC9nLCAnJmx0OycpXG4gICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgIC5yZXBsYWNlKC9cIi9nLCAnJnF1b3Q7Jyk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlclRhZ2dlZFRleHQocmF3OiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCBlc2NhcGVkID0gZXNjYXBlSHRtbChyYXcpO1xuICByZXR1cm4gZXNjYXBlZFxuICAgIC5yZXBsYWNlKC9cXFtcXFtzY2FuOiguKj8pXFxdXFxdL2csICc8c3BhbiBjbGFzcz1cInRva2VuLXNjYW5cIj4kMTwvc3Bhbj4nKVxuICAgIC5yZXBsYWNlKC9cXFtcXFtxdWFsOiguKj8pXFxdXFxdL2csICc8c3BhbiBjbGFzcz1cInRva2VuLXF1YWxcIj4kMTwvc3Bhbj4nKTtcbn1cblxuY2xhc3MgTGV4aWNvbkxlbnNHYW1lIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBHYW1lQXVkaW8oKTtcbiAgcHJpdmF0ZSBjYW52YXNIdWQ6IFNjYW5uZXJDYW52YXNIVUQ7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZUxlbnM6IExlbnNNb2RlID0gJ3NraW0nO1xuICBwcml2YXRlIHJvdW5kSW5kZXggPSAwO1xuICBwcml2YXRlIHRpbWVMZWZ0ID0gRE9TU0lFUlNbMF0udGltZUxpbWl0O1xuICBwcml2YXRlIHRpbWVMaW1pdCA9IERPU1NJRVJTWzBdLnRpbWVMaW1pdDtcbiAgcHJpdmF0ZSBhd2FpdGluZ05leHQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0VGlja1NlY29uZCA9IC0xO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0RnJhbWVUcyA9IDA7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcblxuICBwcml2YXRlIHN0YXRzOiBTcHJpbnRTdGF0cyA9IHtcbiAgICBzY29yZTogMCxcbiAgICBoaWdoU2NvcmU6IDAsXG4gICAgc3RyZWFrOiAwLFxuICAgIGJlc3RTdHJlYWs6IDAsXG4gICAgbXVsdGlwbGllcjogMSxcbiAgICBwcm9ncmVzczogMCxcbiAgICBjb3JyZWN0Q291bnQ6IDAsXG4gICAgb3B0aW1hbExlbnNDb3VudDogMCxcbiAgICB0b3RhbENvbXBsZXRlZDogMCxcbiAgICBvdXRjb21lczogW10sXG4gIH07XG5cbiAgLy8gRE9NIGVsZW1lbnRzXG4gIHByaXZhdGUgZWxUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxQbGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN1bW1hcnk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsVGl0bGVIaWdoU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQ29udHJvbEhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsU3RyZWFrOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJvdW5kOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFByb2dyZXNzUGN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFByb2dyZXNzRmlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEcmFpblRhZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaW1lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaW1lckZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEb3NzaWVyUGFuZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRG9zc2llclNlY3RvcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxEb3NzaWVyVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsTGVuc1N0YXR1c0JhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFBhc3NhZ2VWaWV3cG9ydDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxQcm9tcHRUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsUHJvbXB0UXVlc3Rpb246IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQW5zd2Vyc0xpc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRGVicmllZkNhcmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRGVicmllZkhlYWRsaW5lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbERlYnJpZWZQb2ludHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsRGVicmllZk5vdGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVsQnRuTmV4dDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxMZW5zQnRuczogUmVjb3JkPExlbnNNb2RlLCBIVE1MQnV0dG9uRWxlbWVudD47XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgY29uc3QgY2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYW5uZXItY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgdGhpcy5jYW52YXNIdWQgPSBuZXcgU2Nhbm5lckNhbnZhc0hVRChjYW52YXMpO1xuXG4gICAgdGhpcy5lbFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpITtcbiAgICB0aGlzLmVsUGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwbGF5LXNjcmVlbicpITtcbiAgICB0aGlzLmVsU3VtbWFyeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXNjcmVlbicpITtcbiAgICB0aGlzLmVsVGl0bGVIaWdoU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtaGlnaC1zY29yZScpITtcbiAgICB0aGlzLmVsQ29udHJvbEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50JykhO1xuICAgIHRoaXMuZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5lbFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICAgIHRoaXMuZWxSb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm91bmQnKSE7XG4gICAgdGhpcy5lbFByb2dyZXNzUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcy1wY3QnKSE7XG4gICAgdGhpcy5lbFByb2dyZXNzRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MtZmlsbCcpITtcbiAgICB0aGlzLmVsRHJhaW5UYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWRyYWluLXRhZycpITtcbiAgICB0aGlzLmVsVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICAgIHRoaXMuZWxUaW1lckZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyLWZpbGwnKSE7XG4gICAgdGhpcy5lbE11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmVsRG9zc2llclBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rvc3NpZXItcGFuZWwnKSE7XG4gICAgdGhpcy5lbERvc3NpZXJTZWN0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG9zc2llci1zZWN0b3InKSE7XG4gICAgdGhpcy5lbERvc3NpZXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkb3NzaWVyLXRpdGxlJykhO1xuICAgIHRoaXMuZWxMZW5zU3RhdHVzQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVucy1zdGF0dXMtYmFkZ2UnKSE7XG4gICAgdGhpcy5lbFBhc3NhZ2VWaWV3cG9ydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwYXNzYWdlLXZpZXdwb3J0JykhO1xuICAgIHRoaXMuZWxQcm9tcHRUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvbXB0LXRhZycpITtcbiAgICB0aGlzLmVsUHJvbXB0UXVlc3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJvbXB0LXF1ZXN0aW9uJykhO1xuICAgIHRoaXMuZWxBbnN3ZXJzTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbnN3ZXJzLWxpc3QnKSE7XG4gICAgdGhpcy5lbERlYnJpZWZDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtY2FyZCcpITtcbiAgICB0aGlzLmVsRGVicmllZkhlYWRsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtaGVhZGxpbmUnKSE7XG4gICAgdGhpcy5lbERlYnJpZWZQb2ludHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVicmllZi1wb2ludHMnKSE7XG4gICAgdGhpcy5lbERlYnJpZWZOb3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYnJpZWYtbm90ZScpITtcbiAgICB0aGlzLmVsQnRuTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5lbExlbnNCdG5zID0ge1xuICAgICAgc2tpbTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlbnMtYnRuLXNraW0nKSBhcyBIVE1MQnV0dG9uRWxlbWVudCxcbiAgICAgIHNjYW46IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZW5zLWJ0bi1zY2FuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgICBjbG9zZTogZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xlbnMtYnRuLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQsXG4gICAgfTtcblxuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlRGV2aWNlQ29weSgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB2b2lkIHRoaXMuaW5pdEFzeW5jKCk7XG5cbiAgICB0aGlzLmxhc3RGcmFtZVRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodHMpID0+IHRoaXMubG9vcCh0cykpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBpbml0QXN5bmMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG4gICAgY29uc3Qgc2F2ZWRIaWdoID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oSElHSF9TQ09SRV9LRVksIDApO1xuICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoc2F2ZWRIaWdoKSAmJiBzYXZlZEhpZ2ggPiB0aGlzLnN0YXRzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zdGF0cy5oaWdoU2NvcmUgPSBNYXRoLmZsb29yKHNhdmVkSGlnaCk7XG4gICAgICB0aGlzLmVsVGl0bGVIaWdoU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdGF0cy5oaWdoU2NvcmUpO1xuICAgIH1cbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZXZpY2VDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGNvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoY29hcnNlKSB7XG4gICAgICB0aGlzLmVsQ29udHJvbEhpbnQuaW5uZXJIVE1MID1cbiAgICAgICAgJ1RBUCA8c3Ryb25nPkxFTlM8L3N0cm9uZz4gQkVMT1cgXHUwMEI3IFRBUCA8c3Ryb25nPkFOU1dFUjwvc3Ryb25nPiBUTyBMT0NLJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRTcHJpbnQoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRTcHJpbnQoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsQnRuTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMubmV4dERvc3NpZXIoKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsTXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIChbJ3NraW0nLCAnc2NhbicsICdjbG9zZSddIGFzIExlbnNNb2RlW10pLmZvckVhY2goKG1vZGUpID0+IHtcbiAgICAgIHRoaXMuZWxMZW5zQnRuc1ttb2RlXS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5zZXRMZW5zKG1vZGUpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG5cbiAgICAgIGlmIChrZXkgPT09ICdtJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0U3ByaW50KCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0U3ByaW50KCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBQbGF5aW5nIHNjcmVlblxuICAgICAgaWYgKGtleSA9PT0gJzEnKSB7XG4gICAgICAgIHRoaXMuc2V0TGVucygnc2tpbScpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICcyJykge1xuICAgICAgICB0aGlzLnNldExlbnMoJ3NjYW4nKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnMycpIHtcbiAgICAgICAgdGhpcy5zZXRMZW5zKCdjbG9zZScpO1xuICAgICAgfSBlbHNlIGlmICghdGhpcy5hd2FpdGluZ05leHQpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gT1BUSU9OX0xFVFRFUlMuaW5kZXhPZihrZXkudG9VcHBlckNhc2UoKSBhcyAodHlwZW9mIE9QVElPTl9MRVRURVJTKVtudW1iZXJdKTtcbiAgICAgICAgaWYgKGlkeCA+PSAwKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RBbnN3ZXIoaWR4KTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLm5leHREb3NzaWVyKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHMuZmluZCgocCkgPT4gcCAmJiBwLmNvbm5lY3RlZCk7XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IHtcbiAgICAgIGNvbnN0IG5vdyA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBwcmV2ID0gQm9vbGVhbih0aGlzLnByZXZHYW1lcGFkQnV0dG9uc1tpZHhdKTtcbiAgICAgIHJldHVybiBub3cgJiYgIXByZXY7XG4gICAgfTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgaWYgKHByZXNzZWQoMCkgfHwgcHJlc3NlZCg5KSkge1xuICAgICAgICB0aGlzLnN0YXJ0U3ByaW50KCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBvcmRlcjogTGVuc01vZGVbXSA9IFsnc2tpbScsICdzY2FuJywgJ2Nsb3NlJ107XG4gICAgICBjb25zdCBjdXJJZHggPSBvcmRlci5pbmRleE9mKHRoaXMuYWN0aXZlTGVucyk7XG4gICAgICBpZiAocHJlc3NlZCg0KSkge1xuICAgICAgICAvLyBMQlxuICAgICAgICB0aGlzLnNldExlbnMob3JkZXJbKGN1cklkeCArIDIpICUgM10pO1xuICAgICAgfSBlbHNlIGlmIChwcmVzc2VkKDUpKSB7XG4gICAgICAgIC8vIFJCXG4gICAgICAgIHRoaXMuc2V0TGVucyhvcmRlclsoY3VySWR4ICsgMSkgJSAzXSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuYXdhaXRpbmdOZXh0ICYmIHByZXNzZWQoMCkpIHtcbiAgICAgICAgdGhpcy5uZXh0RG9zc2llcigpO1xuICAgICAgfSBlbHNlIGlmICghdGhpcy5hd2FpdGluZ05leHQpIHtcbiAgICAgICAgaWYgKHByZXNzZWQoMCkpIHRoaXMuc2VsZWN0QW5zd2VyKDApO1xuICAgICAgICBlbHNlIGlmIChwcmVzc2VkKDEpKSB0aGlzLnNlbGVjdEFuc3dlcigxKTtcbiAgICAgICAgZWxzZSBpZiAocHJlc3NlZCgyKSkgdGhpcy5zZWxlY3RBbnN3ZXIoMik7XG4gICAgICAgIGVsc2UgaWYgKHByZXNzZWQoMykpIHRoaXMuc2VsZWN0QW5zd2VyKDMpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U3ByaW50KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnJvdW5kSW5kZXggPSAwO1xuICAgIHRoaXMuYXdhaXRpbmdOZXh0ID0gZmFsc2U7XG4gICAgdGhpcy5zdGF0cyA9IHtcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLnN0YXRzLmhpZ2hTY29yZSxcbiAgICAgIHN0cmVhazogMCxcbiAgICAgIGJlc3RTdHJlYWs6IDAsXG4gICAgICBtdWx0aXBsaWVyOiAxLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBjb3JyZWN0Q291bnQ6IDAsXG4gICAgICBvcHRpbWFsTGVuc0NvdW50OiAwLFxuICAgICAgdG90YWxDb21wbGV0ZWQ6IDAsXG4gICAgICBvdXRjb21lczogW10sXG4gICAgfTtcblxuICAgIHRoaXMuZWxUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsU3VtbWFyeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsUGxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNhbnZhc0h1ZC5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcblxuICAgIHRoaXMuc2V0TGVucygnc2tpbScsIGZhbHNlKTtcbiAgICB0aGlzLmxvYWREb3NzaWVyKDApO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRUYXNrKCk6IERvc3NpZXJUYXNrIHtcbiAgICByZXR1cm4gRE9TU0lFUlNbTWF0aC5taW4odGhpcy5yb3VuZEluZGV4LCBET1NTSUVSUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGxvYWREb3NzaWVyKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB0YXNrID0gRE9TU0lFUlNbaW5kZXhdO1xuICAgIHRoaXMucm91bmRJbmRleCA9IGluZGV4O1xuICAgIHRoaXMudGltZUxpbWl0ID0gdGFzay50aW1lTGltaXQ7XG4gICAgdGhpcy50aW1lTGVmdCA9IHRhc2sudGltZUxpbWl0O1xuICAgIHRoaXMuYXdhaXRpbmdOZXh0ID0gZmFsc2U7XG4gICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IC0xO1xuXG4gICAgdGhpcy5lbERvc3NpZXJQYW5lbC5kYXRhc2V0LnJldmVhbCA9ICdmYWxzZSc7XG4gICAgdGhpcy5lbERvc3NpZXJQYW5lbC5kYXRhc2V0Lm9wdGltYWwgPSB0YXNrLm9wdGltYWxMZW5zO1xuICAgIHRoaXMuZWxEb3NzaWVyU2VjdG9yLnRleHRDb250ZW50ID0gYCR7dGFzay5zZWN0b3J9IFx1MDBCNyAke3Rhc2suYXJjaGl2ZUNvZGV9YDtcbiAgICB0aGlzLmVsRG9zc2llclRpdGxlLnRleHRDb250ZW50ID0gdGFzay50aXRsZTtcbiAgICB0aGlzLmVsUHJvbXB0VGFnLnRleHRDb250ZW50ID0gYERPU1NJRVIgJHtpbmRleCArIDF9IE9GICR7RE9TU0lFUlMubGVuZ3RofSBcdTAwQjcgU0hJRlQgTEVOUyAmIEFOQUxZWkVgO1xuICAgIHRoaXMuZWxQcm9tcHRRdWVzdGlvbi50ZXh0Q29udGVudCA9IHRhc2sucXVlc3Rpb247XG5cbiAgICAvLyBSZW5kZXIgc3RydWN0dXJlZCBwYXNzYWdlIHdpdGggdG9waWMgc2VudGVuY2VzICYgaW5saW5lIHNjYW4vcXVhbCB0b2tlbnNcbiAgICB0aGlzLmVsUGFzc2FnZVZpZXdwb3J0LmlubmVySFRNTCA9IHRhc2sucGFyYWdyYXBoc1xuICAgICAgLm1hcCgocCkgPT4ge1xuICAgICAgICBjb25zdCBoZWFkaW5nSHRtbCA9IHAuaGVhZGluZ1xuICAgICAgICAgID8gYDxoMyBjbGFzcz1cInBhc3NhZ2UtaGVhZGluZ1wiPiR7ZXNjYXBlSHRtbChwLmhlYWRpbmcpfTwvaDM+YFxuICAgICAgICAgIDogJyc7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBhc3NhZ2Utc2VjdGlvblwiPlxuICAgICAgICAgICAgJHtoZWFkaW5nSHRtbH1cbiAgICAgICAgICAgIDxwIGNsYXNzPVwidG9waWMtc2VudGVuY2VcIj4ke3JlbmRlclRhZ2dlZFRleHQocC50b3BpYyl9PC9wPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJib2R5LXByb3NlXCI+JHtyZW5kZXJUYWdnZWRUZXh0KHAuYm9keSl9PC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcbiAgICB0aGlzLmVsUGFzc2FnZVZpZXdwb3J0LnNjcm9sbFRvcCA9IDA7XG5cbiAgICAvLyBSZW5kZXIgNCBhbnN3ZXIgYnV0dG9uc1xuICAgIHRoaXMuZWxBbnN3ZXJzTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICB0YXNrLm9wdGlvbnMuZm9yRWFjaCgob3B0LCBpKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2Fuc3dlci1idG4nO1xuICAgICAgYnRuLmRhdGFzZXQuaW5kZXggPSBTdHJpbmcoaSk7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiYW5zd2VyLWtleVwiPiR7T1BUSU9OX0xFVFRFUlNbaV19PC9zcGFuPjxzcGFuPiR7ZXNjYXBlSHRtbChvcHQpfTwvc3Bhbj5gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zZWxlY3RBbnN3ZXIoaSkpO1xuICAgICAgdGhpcy5lbEFuc3dlcnNMaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsRGVicmllZkNhcmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jYW52YXNIdWQuc2V0VXJnZW5jeSgwKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHVibGljIHNldExlbnMobW9kZTogTGVuc01vZGUsIHBsYXlTb3VuZCA9IHRydWUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVMZW5zID09PSBtb2RlICYmIHBsYXlTb3VuZCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlTGVucyA9IG1vZGU7XG4gICAgZG9jdW1lbnQuYm9keS5kYXRhc2V0LmxlbnMgPSBtb2RlO1xuICAgIHRoaXMuY2FudmFzSHVkLnNldExlbnMobW9kZSwgcGxheVNvdW5kKTtcblxuICAgIGNvbnN0IGNmZyA9IExFTlNfQ09ORklHU1ttb2RlXTtcbiAgICB0aGlzLmVsTGVuc1N0YXR1c0JhZGdlLnRleHRDb250ZW50ID0gYCR7Y2ZnLmxhYmVsfSBcdTAwQjcgJHtjZmcuc2hvcnRMYWJlbC50b1VwcGVyQ2FzZSgpfWA7XG4gICAgdGhpcy5lbERyYWluVGFnLnRleHRDb250ZW50ID0gY2ZnLmRyYWluTGFiZWw7XG4gICAgdGhpcy5lbERyYWluVGFnLmNsYXNzTGlzdC50b2dnbGUoJ2RyYWluLWhpZ2gnLCBtb2RlID09PSAnY2xvc2UnKTtcblxuICAgIChbJ3NraW0nLCAnc2NhbicsICdjbG9zZSddIGFzIExlbnNNb2RlW10pLmZvckVhY2goKG0pID0+IHtcbiAgICAgIHRoaXMuZWxMZW5zQnRuc1ttXS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBtID09PSBtb2RlKTtcbiAgICB9KTtcblxuICAgIGlmIChwbGF5U291bmQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5TGVuc1NoaWZ0KG1vZGUpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNlbGVjdEFuc3dlcihvcHRpb25JbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hd2FpdGluZ05leHQpIHJldHVybjtcbiAgICB0aGlzLnJlc29sdmVSb3VuZChvcHRpb25JbmRleCwgZmFsc2UpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlUm91bmQoY2hvc2VuSW5kZXg6IG51bWJlciwgdGltZWRPdXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB0YXNrID0gdGhpcy5nZXRDdXJyZW50VGFzaygpO1xuICAgIHRoaXMuYXdhaXRpbmdOZXh0ID0gdHJ1ZTtcbiAgICB0aGlzLmNhbnZhc0h1ZC5zZXRVcmdlbmN5KDApO1xuICAgIHRoaXMuZWxEb3NzaWVyUGFuZWwuZGF0YXNldC5yZXZlYWwgPSAndHJ1ZSc7XG5cbiAgICBjb25zdCBjb3JyZWN0ID0gIXRpbWVkT3V0ICYmIGNob3NlbkluZGV4ID09PSB0YXNrLmNvcnJlY3RJbmRleDtcbiAgICBjb25zdCBvcHRpbWFsTWF0Y2ggPSB0aGlzLmFjdGl2ZUxlbnMgPT09IHRhc2sub3B0aW1hbExlbnM7XG5cbiAgICBsZXQgcG9pbnRzRWFybmVkID0gMDtcbiAgICBsZXQgc3RyZWFrTGV2ZWxVcCA9IGZhbHNlO1xuXG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRoaXMuc3RhdHMuY29ycmVjdENvdW50ICs9IDE7XG4gICAgICBjb25zdCBzcGVlZEJvbnVzID0gTWF0aC5yb3VuZCgodGhpcy50aW1lTGVmdCAvIHRoaXMudGltZUxpbWl0KSAqIDEyMCk7XG4gICAgICBpZiAob3B0aW1hbE1hdGNoKSB7XG4gICAgICAgIHRoaXMuc3RhdHMub3B0aW1hbExlbnNDb3VudCArPSAxO1xuICAgICAgICB0aGlzLnN0YXRzLnN0cmVhayArPSAxO1xuICAgICAgICB0aGlzLnN0YXRzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLnN0YXRzLmJlc3RTdHJlYWssIHRoaXMuc3RhdHMuc3RyZWFrKTtcbiAgICAgICAgY29uc3QgbmV3TXVsdCA9IE1hdGgubWluKDUsIDEgKyBNYXRoLmZsb29yKHRoaXMuc3RhdHMuc3RyZWFrIC8gMSkpO1xuICAgICAgICBzdHJlYWtMZXZlbFVwID0gbmV3TXVsdCA+IHRoaXMuc3RhdHMubXVsdGlwbGllcjtcbiAgICAgICAgdGhpcy5zdGF0cy5tdWx0aXBsaWVyID0gbmV3TXVsdDtcbiAgICAgICAgcG9pbnRzRWFybmVkID0gKDIwMCArIHNwZWVkQm9udXMpICogdGhpcy5zdGF0cy5tdWx0aXBsaWVyO1xuICAgICAgICAvLyBTcGVlZCBtdWx0aXBsaWVyIGFjY2VsZXJhdGVzIHJlc2VhcmNoIHByb2dyZXNzXG4gICAgICAgIGNvbnN0IHByb2dyZXNzQm9vc3QgPSAxMSArIE1hdGgubWluKDgsIHRoaXMuc3RhdHMubXVsdGlwbGllciAqIDIpO1xuICAgICAgICB0aGlzLnN0YXRzLnByb2dyZXNzID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRzLnByb2dyZXNzICsgcHJvZ3Jlc3NCb29zdCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDb3JyZWN0IGFuc3dlciwgc3Vib3B0aW1hbCBsZW5zXG4gICAgICAgIHBvaW50c0Vhcm5lZCA9IE1hdGgucm91bmQoKDEyMCArIHNwZWVkQm9udXMgKiAwLjUpICogdGhpcy5zdGF0cy5tdWx0aXBsaWVyKTtcbiAgICAgICAgdGhpcy5zdGF0cy5wcm9ncmVzcyA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGF0cy5wcm9ncmVzcyArIDkpO1xuICAgICAgfVxuICAgICAgdGhpcy5zdGF0cy5zY29yZSArPSBwb2ludHNFYXJuZWQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDb3JyZWN0KHN0cmVha0xldmVsVXApO1xuICAgICAgdGhpcy5jYW52YXNIdWQudHJpZ2dlckZlZWRiYWNrKHRydWUsIG9wdGltYWxNYXRjaCAmJiB0aGlzLnN0YXRzLm11bHRpcGxpZXIgPj0gMik7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKG9wdGltYWxNYXRjaCA/IDE4IDogMTApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXRzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnN0YXRzLm11bHRpcGxpZXIgPSAxO1xuICAgICAgdGhpcy5hdWRpby5wbGF5V3JvbmcoKTtcbiAgICAgIHRoaXMuY2FudmFzSHVkLnRyaWdnZXJGZWVkYmFjayhmYWxzZSwgZmFsc2UpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMjUsIDQwLCAyNV0pO1xuICAgIH1cblxuICAgIHRoaXMuc3RhdHMudG90YWxDb21wbGV0ZWQgKz0gMTtcbiAgICBjb25zdCBvdXRjb21lOiBSb3VuZE91dGNvbWUgPSB7XG4gICAgICB0YXNrSWQ6IHRhc2suaWQsXG4gICAgICBvcHRpbWFsTGVuczogdGFzay5vcHRpbWFsTGVucyxcbiAgICAgIHVzZWRMZW5zOiB0aGlzLmFjdGl2ZUxlbnMsXG4gICAgICBjb3JyZWN0LFxuICAgICAgdGltZWRPdXQsXG4gICAgICBvcHRpbWFsTWF0Y2gsXG4gICAgICBwb2ludHNFYXJuZWQsXG4gICAgICB0aW1lUmVtYWluaW5nOiBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0KSxcbiAgICB9O1xuICAgIHRoaXMuc3RhdHMub3V0Y29tZXMucHVzaChvdXRjb21lKTtcblxuICAgIC8vIEhpZ2hsaWdodCBhbnN3ZXIgYnV0dG9uc1xuICAgIGNvbnN0IGJ1dHRvbnMgPSBBcnJheS5mcm9tKHRoaXMuZWxBbnN3ZXJzTGlzdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmFuc3dlci1idG4nKSk7XG4gICAgYnV0dG9ucy5mb3JFYWNoKChidG4sIGlkeCkgPT4ge1xuICAgICAgYnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIGlmIChpZHggPT09IHRhc2suY29ycmVjdEluZGV4KSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdjb3JyZWN0Jyk7XG4gICAgICB9IGVsc2UgaWYgKCF0aW1lZE91dCAmJiBpZHggPT09IGNob3NlbkluZGV4KSB7XG4gICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU2hvdyB0YWN0aWNhbCBkZWJyaWVmXG4gICAgdGhpcy5lbERlYnJpZWZDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicsICdzdGF0dXMtcGVyZmVjdCcsICdzdGF0dXMtc3Vib3B0aW1hbCcsICdzdGF0dXMtZXJyb3InKTtcbiAgICBjb25zdCBvcHRMYWJlbCA9IExFTlNfQ09ORklHU1t0YXNrLm9wdGltYWxMZW5zXS5sYWJlbDtcblxuICAgIGlmIChjb3JyZWN0ICYmIG9wdGltYWxNYXRjaCkge1xuICAgICAgdGhpcy5lbERlYnJpZWZDYXJkLmNsYXNzTGlzdC5hZGQoJ3N0YXR1cy1wZXJmZWN0Jyk7XG4gICAgICB0aGlzLmVsRGVicmllZkhlYWRsaW5lLnRleHRDb250ZW50ID0gYFBFUkZFQ1QgTEVOUyBTWU5DIFx1MDBCNyAke29wdExhYmVsfSAoeCR7dGhpcy5zdGF0cy5tdWx0aXBsaWVyfSlgO1xuICAgICAgdGhpcy5lbERlYnJpZWZQb2ludHMudGV4dENvbnRlbnQgPSBgKyR7cG9pbnRzRWFybmVkfSBQVFNgO1xuICAgICAgdGhpcy5lbERlYnJpZWZOb3RlLnRleHRDb250ZW50ID0gYCR7dGFzay5ldmlkZW5jZUN1ZX0gJHt0YXNrLnRhY3RpY2FsTm90ZX1gO1xuICAgIH0gZWxzZSBpZiAoY29ycmVjdCkge1xuICAgICAgdGhpcy5lbERlYnJpZWZDYXJkLmNsYXNzTGlzdC5hZGQoJ3N0YXR1cy1zdWJvcHRpbWFsJyk7XG4gICAgICB0aGlzLmVsRGVicmllZkhlYWRsaW5lLnRleHRDb250ZW50ID0gYENPUlJFQ1QgXHUwMEI3IE9QVElNQUwgTEVOUyBXQVMgJHtvcHRMYWJlbH1gO1xuICAgICAgdGhpcy5lbERlYnJpZWZQb2ludHMudGV4dENvbnRlbnQgPSBgKyR7cG9pbnRzRWFybmVkfSBQVFNgO1xuICAgICAgdGhpcy5lbERlYnJpZWZOb3RlLnRleHRDb250ZW50ID0gdGFzay50YWN0aWNhbE5vdGU7XG4gICAgfSBlbHNlIGlmICh0aW1lZE91dCkge1xuICAgICAgdGhpcy5lbERlYnJpZWZDYXJkLmNsYXNzTGlzdC5hZGQoJ3N0YXR1cy1lcnJvcicpO1xuICAgICAgdGhpcy5lbERlYnJpZWZIZWFkbGluZS50ZXh0Q29udGVudCA9IGBDTE9DSyBFWFBJUkVEIFx1MDBCNyBVU0UgJHtvcHRMYWJlbH1gO1xuICAgICAgdGhpcy5lbERlYnJpZWZQb2ludHMudGV4dENvbnRlbnQgPSAnU1RSRUFLIFJFU0VUJztcbiAgICAgIHRoaXMuZWxEZWJyaWVmTm90ZS50ZXh0Q29udGVudCA9IGAke3Rhc2suZXZpZGVuY2VDdWV9ICR7dGFzay50YWN0aWNhbE5vdGV9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbERlYnJpZWZDYXJkLmNsYXNzTGlzdC5hZGQoJ3N0YXR1cy1lcnJvcicpO1xuICAgICAgdGhpcy5lbERlYnJpZWZIZWFkbGluZS50ZXh0Q29udGVudCA9IGBBTkFMWVNJUyBNSVNTIFx1MDBCNyBPUFRJTUFMIExFTlM6ICR7b3B0TGFiZWx9YDtcbiAgICAgIHRoaXMuZWxEZWJyaWVmUG9pbnRzLnRleHRDb250ZW50ID0gJ1NUUkVBSyBSRVNFVCc7XG4gICAgICB0aGlzLmVsRGVicmllZk5vdGUudGV4dENvbnRlbnQgPSBgJHt0YXNrLmV2aWRlbmNlQ3VlfSAke3Rhc2sudGFjdGljYWxOb3RlfWA7XG4gICAgfVxuXG4gICAgdGhpcy5lbEJ0bk5leHQudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5yb3VuZEluZGV4ICsgMSA+PSBET1NTSUVSUy5sZW5ndGggPyAnVmlldyBUZWxlbWV0cnknIDogJ05leHQgRG9zc2llcic7XG5cbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHVibGljIG5leHREb3NzaWVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmF3YWl0aW5nTmV4dCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLnJvdW5kSW5kZXggKyAxID49IERPU1NJRVJTLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hTcHJpbnQoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2FkRG9zc2llcih0aGlzLnJvdW5kSW5kZXggKyAxKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFNwcmludCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5hd2FpdGluZ05leHQgPSBmYWxzZTtcbiAgICB0aGlzLmNhbnZhc0h1ZC5zZXRTY3JlZW4oJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5jYW52YXNIdWQuc2V0VXJnZW5jeSgwKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlDb21wbGV0ZSgpO1xuXG4gICAgaWYgKHRoaXMuc3RhdHMuc2NvcmUgPiB0aGlzLnN0YXRzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5zdGF0cy5oaWdoU2NvcmUgPSB0aGlzLnN0YXRzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoSElHSF9TQ09SRV9LRVksIHRoaXMuc3RhdHMuaGlnaFNjb3JlKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b3RhbCA9IERPU1NJRVJTLmxlbmd0aDtcbiAgICBjb25zdCBhY2N1cmFjeVBjdCA9IE1hdGgucm91bmQoKHRoaXMuc3RhdHMuY29ycmVjdENvdW50IC8gdG90YWwpICogMTAwKTtcbiAgICBjb25zdCBlZmZpY2llbmN5UGN0ID0gTWF0aC5yb3VuZCgodGhpcy5zdGF0cy5vcHRpbWFsTGVuc0NvdW50IC8gdG90YWwpICogMTAwKTtcblxuICAgIGxldCByYW5rID0gJ0MnO1xuICAgIGlmIChhY2N1cmFjeVBjdCA+PSA4OCAmJiBlZmZpY2llbmN5UGN0ID49IDc1KSByYW5rID0gJ1MnO1xuICAgIGVsc2UgaWYgKGFjY3VyYWN5UGN0ID49IDc1ICYmIGVmZmljaWVuY3lQY3QgPj0gNTUpIHJhbmsgPSAnQSc7XG4gICAgZWxzZSBpZiAoYWNjdXJhY3lQY3QgPj0gNTUpIHJhbmsgPSAnQic7XG5cbiAgICBjb25zdCBieUxlbnMgPSAobTogTGVuc01vZGUpID0+IHtcbiAgICAgIGNvbnN0IHN1YnNldCA9IHRoaXMuc3RhdHMub3V0Y29tZXMuZmlsdGVyKChvKSA9PiBvLm9wdGltYWxMZW5zID09PSBtKTtcbiAgICAgIGNvbnN0IGhpdHMgPSBzdWJzZXQuZmlsdGVyKChvKSA9PiBvLmNvcnJlY3QgJiYgby5vcHRpbWFsTWF0Y2gpLmxlbmd0aDtcbiAgICAgIHJldHVybiBgJHtoaXRzfS8ke3N1YnNldC5sZW5ndGh9YDtcbiAgICB9O1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktcmFuaycpIS50ZXh0Q29udGVudCA9IHJhbms7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zY29yZScpIS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnN0YXRzLnNjb3JlKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFjY3VyYWN5JykhLnRleHRDb250ZW50ID0gYCR7YWNjdXJhY3lQY3R9JWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1lZmZpY2llbmN5JykhLnRleHRDb250ZW50ID0gYCR7ZWZmaWNpZW5jeVBjdH0lYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXN0cmVhaycpIS50ZXh0Q29udGVudCA9IGB4JHtNYXRoLm1heCgxLCB0aGlzLnN0YXRzLmJlc3RTdHJlYWsgKyAxID4gNSA/IDUgOiBNYXRoLm1heCgxLCB0aGlzLnN0YXRzLmJlc3RTdHJlYWspKX1gO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2tpbScpIS50ZXh0Q29udGVudCA9IGJ5TGVucygnc2tpbScpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2NhbicpIS50ZXh0Q29udGVudCA9IGJ5TGVucygnc2NhbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tY2xvc2UnKSEudGV4dENvbnRlbnQgPSBieUxlbnMoJ2Nsb3NlJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1oaWdoLXNjb3JlJykhLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RhdHMuaGlnaFNjb3JlKTtcbiAgICB0aGlzLmVsVGl0bGVIaWdoU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdGF0cy5oaWdoU2NvcmUpO1xuXG4gICAgdGhpcy5lbFBsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFN1bW1hcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmVsU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdGF0cy5zY29yZSk7XG4gICAgdGhpcy5lbFN0cmVhay50ZXh0Q29udGVudCA9IGB4JHt0aGlzLnN0YXRzLm11bHRpcGxpZXJ9YDtcbiAgICB0aGlzLmVsU3RyZWFrLmNsYXNzTGlzdC50b2dnbGUoJ3N0cmVhay1ob3QnLCB0aGlzLnN0YXRzLm11bHRpcGxpZXIgPj0gMyk7XG4gICAgdGhpcy5lbFJvdW5kLnRleHRDb250ZW50ID0gYCR7TWF0aC5taW4odGhpcy5yb3VuZEluZGV4ICsgMSwgRE9TU0lFUlMubGVuZ3RoKX0vJHtET1NTSUVSUy5sZW5ndGh9YDtcblxuICAgIGNvbnN0IHBjdCA9IE1hdGgucm91bmQodGhpcy5zdGF0cy5wcm9ncmVzcyk7XG4gICAgdGhpcy5lbFByb2dyZXNzUGN0LnRleHRDb250ZW50ID0gYCR7cGN0fSVgO1xuICAgIHRoaXMuZWxQcm9ncmVzc0ZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG5cbiAgICB0aGlzLnVwZGF0ZVRpbWVyRG9tKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpbWVyRG9tKCk6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0KTtcbiAgICBjb25zdCByYXRpbyA9IHRoaXMudGltZUxpbWl0ID4gMCA/IGNsYW1wZWQgLyB0aGlzLnRpbWVMaW1pdCA6IDA7XG4gICAgY29uc3QgdXJnZW50ID0gY2xhbXBlZCA8PSA0LjAgJiYgIXRoaXMuYXdhaXRpbmdOZXh0O1xuXG4gICAgdGhpcy5lbFRpbWVyLnRleHRDb250ZW50ID0gYCR7Y2xhbXBlZC50b0ZpeGVkKDEpfXNgO1xuICAgIHRoaXMuZWxUaW1lci5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCB1cmdlbnQpO1xuICAgIHRoaXMuZWxUaW1lckZpbGwuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIHJhdGlvICogMTAwKSl9JWA7XG4gICAgdGhpcy5lbFRpbWVyRmlsbC5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCB1cmdlbnQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVNdXRlTGFiZWwoKTogdm9pZCB7XG4gICAgdGhpcy5lbE11dGVCdG4udGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdNVVRFJyA6ICdTRlgnO1xuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcblxuICAgIGlmICghdGhpcy5wYXVzZWQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5hd2FpdGluZ05leHQpIHtcbiAgICAgIGNvbnN0IGRyYWluID0gTEVOU19DT05GSUdTW3RoaXMuYWN0aXZlTGVuc10uZHJhaW5NdWx0aXBsaWVyO1xuICAgICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSBkdCAqIGRyYWluKTtcblxuICAgICAgaWYgKHRoaXMudGltZUxlZnQgPD0gNC4wICYmIHRoaXMudGltZUxlZnQgPiAwKSB7XG4gICAgICAgIGNvbnN0IHNlYyA9IE1hdGguY2VpbCh0aGlzLnRpbWVMZWZ0KTtcbiAgICAgICAgaWYgKHNlYyAhPT0gdGhpcy5sYXN0VGlja1NlY29uZCkge1xuICAgICAgICAgIHRoaXMubGFzdFRpY2tTZWNvbmQgPSBzZWM7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuY2FudmFzSHVkLnNldFVyZ2VuY3koMSAtIHRoaXMudGltZUxlZnQgLyA0LjApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jYW52YXNIdWQuc2V0VXJnZW5jeSgwKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy51cGRhdGVUaW1lckRvbSgpO1xuXG4gICAgICBpZiAodGhpcy50aW1lTGVmdCA8PSAwKSB7XG4gICAgICAgIHRoaXMucmVzb2x2ZVJvdW5kKC0xLCB0cnVlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmNhbnZhc0h1ZC5zdGVwKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCh0czogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAodHMgLSB0aGlzLmxhc3RGcmFtZVRzKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RGcmFtZVRzID0gdHM7XG4gICAgdGhpcy5zdGVwKGR0KTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKChuZXh0VHMpID0+IHRoaXMubG9vcChuZXh0VHMpKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc3RhdHMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IHRoaXMuc3RhdHMuaGlnaFNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIERPU1NJRVJTLmxlbmd0aCAtIHRoaXMucm91bmRJbmRleCksXG4gICAgICBzdHJlYWs6IHRoaXMuc3RhdHMuc3RyZWFrLFxuICAgICAgbXVsdGlwbGllcjogdGhpcy5zdGF0cy5tdWx0aXBsaWVyLFxuICAgICAgcHJvZ3Jlc3M6IE1hdGgucm91bmQodGhpcy5zdGF0cy5wcm9ncmVzcyksXG4gICAgICBhY3RpdmVMZW5zOiB0aGlzLmFjdGl2ZUxlbnMsXG4gICAgICByb3VuZEluZGV4OiB0aGlzLnJvdW5kSW5kZXgsXG4gICAgICB0b3RhbFJvdW5kczogRE9TU0lFUlMubGVuZ3RoLFxuICAgICAgdGltZUxlZnQ6IE1hdGgucm91bmQodGhpcy50aW1lTGVmdCAqIDEwMCkgLyAxMDAsXG4gICAgICB0aW1lTGltaXQ6IHRoaXMudGltZUxpbWl0LFxuICAgICAgYXdhaXRpbmdOZXh0OiB0aGlzLmF3YWl0aW5nTmV4dCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBsZW5zOiB0aGlzLmFjdGl2ZUxlbnMsXG4gICAgICAgIHN0cmVhazogdGhpcy5zdGF0cy5zdHJlYWssXG4gICAgICAgIG11bHRpcGxpZXI6IHRoaXMuc3RhdHMubXVsdGlwbGllcixcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvIDAuMDUpKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydFNwcmludCgpIHtcbiAgICAgICAgc2VsZi5zdGFydFNwcmludCgpO1xuICAgICAgfSxcbiAgICAgIHNldExlbnMobGVuczogTGVuc01vZGUpIHtcbiAgICAgICAgc2VsZi5zZXRMZW5zKGxlbnMpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdEFuc3dlcihvcHRpb25JbmRleDogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuc2VsZWN0QW5zd2VyKG9wdGlvbkluZGV4KTtcbiAgICAgIH0sXG4gICAgICBuZXh0RG9zc2llcigpIHtcbiAgICAgICAgc2VsZi5uZXh0RG9zc2llcigpO1xuICAgICAgfSxcbiAgICB9O1xuICAgIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgdGhpcy5jYW52YXNIdWQuZGlzcG9zZSgpO1xuICB9XG59XG5cbmRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gIG5ldyBMZXhpY29uTGVuc0dhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFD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
