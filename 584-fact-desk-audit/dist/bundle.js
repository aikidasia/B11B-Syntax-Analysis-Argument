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
  var TRACKS = {
    bgm: "assets/audio/bgm_newsroom.mp3",
    paper: "assets/audio/sfx_paper.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    tick: "assets/audio/sfx_tick.wav",
    toggle: "assets/audio/sfx_toggle.wav",
    correct: "assets/audio/sfx_correct.wav",
    error: "assets/audio/sfx_error.wav",
    deadline: "assets/audio/sfx_deadline.wav",
    press: "assets/audio/sfx_press.wav"
  };
  var DeskAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "fact_desk_audit_muted",
        defaultSfxMinGapMs: 35
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load(TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 500 });
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      this.manager.unlock();
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/backdropCanvas.ts
  var BackdropCanvas = class {
    canvas;
    ctx;
    img;
    imgLoaded = false;
    elapsed = 0;
    width = 0;
    height = 0;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for backdrop canvas");
      }
      this.ctx = ctx;
      this.img = new Image();
      this.img.onload = () => {
        this.imgLoaded = true;
        this.render();
      };
      this.img.src = "assets/editorial_desk_bg.jpg";
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render();
    }
    update(dt) {
      this.elapsed += dt;
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      if (w <= 0 || h <= 0) return;
      ctx.fillStyle = "#f5f0e6";
      ctx.fillRect(0, 0, w, h);
      if (this.imgLoaded && this.img.naturalWidth > 0) {
        const imgAspect = this.img.naturalWidth / this.img.naturalHeight;
        const viewAspect = w / h;
        let drawW = w;
        let drawH = h;
        let ox = 0;
        let oy = 0;
        if (viewAspect > imgAspect) {
          drawH = w / imgAspect;
          oy = (h - drawH) * 0.5;
        } else {
          drawW = h * imgAspect;
          ox = (w - drawW) * 0.5;
        }
        ctx.save();
        ctx.globalAlpha = 0.52;
        ctx.drawImage(this.img, ox, oy, drawW, drawH);
        ctx.restore();
      }
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.14,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      grad.addColorStop(0, "rgba(248, 244, 236, 0.88)");
      grad.addColorStop(0.62, "rgba(245, 240, 230, 0.72)");
      grad.addColorStop(1, "rgba(229, 221, 206, 0.55)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.strokeStyle = "rgba(30, 41, 59, 0.055)";
      ctx.lineWidth = 1;
      const step = 48;
      const shiftX = this.elapsed * 6 % step;
      for (let x = -step + shiftX; x < w + step; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const baseY = h * 0.84;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const wave = Math.sin(x * 0.012 + this.elapsed * 0.9) * 16 + Math.cos(x * 0.029 - this.elapsed * 0.55) * 9;
        const y = baseY + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(29, 107, 109, 0.18)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.setLineDash([6, 6]);
      for (let x = 0; x <= w; x += 14) {
        const wave = Math.cos(x * 0.011 - this.elapsed * 0.65) * 14 + Math.sin(x * 0.023 + this.elapsed * 0.4) * 7;
        const y = baseY - 22 + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(209, 73, 59, 0.16)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      const m = 20;
      const len = 14;
      ctx.strokeStyle = "rgba(26, 26, 26, 0.25)";
      ctx.lineWidth = 1.25;
      const corners = [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1]
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * len);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * len, cy);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // src/cases.ts
  var AUDIT_CASES = [
    {
      id: "case-truncated-axis",
      issueNumber: "PROOF 01",
      deskSection: "CIVIC DESK \xB7 EDUCATION",
      headline: "Weekend Hours Drive Modest Library Gains\u2014Or a Surge?",
      byline: "By M. Alvarez \xB7 Metro Desk",
      leadContext: "Four neighborhood branches piloted Sunday afternoon hours last quarter to give middle-school students extra study access.",
      claims: [
        {
          id: "A",
          label: "A",
          text: "Four neighborhood branches tested Sunday hours during the spring quarter."
        },
        {
          id: "B",
          label: "B",
          text: "Checkouts at Oakridge surged nearly four times higher than last winter, as the bar chart dramatically shows."
        },
        {
          id: "C",
          label: "C",
          text: "Branch librarians reported that Sunday afternoons drew the largest share of student study groups."
        }
      ],
      correctVerdict: "B",
      mediumPrompt: "Which medium best explains WHY Sunday afternoons drew more visitors?",
      correctMedium: "text",
      flawTag: "Truncated Y-Axis",
      verdictExplanation: "Claim B is contradicted by the true numbers! The Y-axis starts at 800 instead of 0, making 960 look 4\xD7 taller than 840. In reality, checkouts rose by +120 books (+14.3%), not 4\xD7.",
      mediumExplanation: "Article Text is best here: the bar chart only shows total checkout counts, while the written prose explains the reason behind the Sunday increase (student study groups).",
      graphic: {
        kind: "bar",
        title: "Oakridge Branch Quarterly Checkouts",
        subtitle: "Total books borrowed per quarter (Hover or tap bars for hidden math)",
        yAxisLabel: "Books Borrowed",
        truncatedMin: 800,
        trueMin: 0,
        maxVal: 1e3,
        tool1Label: "Toggle 0-Baseline",
        tool2Label: "Show Exact Math",
        data: [
          {
            label: "Fall",
            value: 830,
            displayValue: "830",
            mathNote: "Baseline quarter: 830 books"
          },
          {
            label: "Winter",
            value: 840,
            displayValue: "840",
            mathNote: "Pre-pilot winter: 840 books"
          },
          {
            label: "Early Spr",
            value: 905,
            displayValue: "905",
            mathNote: "+65 vs Winter (+7.7%)"
          },
          {
            label: "Spring",
            value: 960,
            displayValue: "960",
            mathNote: "+120 vs Winter (+14.3% \u2014 NOT 4\xD7!)",
            highlight: true
          }
        ]
      }
    },
    {
      id: "case-swapped-map",
      issueNumber: "PROOF 02",
      deskSection: "CLIMATE & ENERGY",
      headline: "Citywide Solar Rooftop Permits Climb Across Five Districts",
      byline: "By D. Okafor \xB7 Urban Infrastructure",
      leadContext: "New municipal rebates encouraged homeowners across all five city districts to install rooftop solar arrays this year.",
      claims: [
        {
          id: "A",
          label: "A",
          text: "Residential solar permits increased in every city district compared with the previous year."
        },
        {
          id: "B",
          label: "B",
          text: "Northside leads the entire city with 42% of eligible homes now running rooftop solar."
        },
        {
          id: "C",
          label: "C",
          text: "City rebates covered up to 25% of installation costs for qualifying households."
        }
      ],
      correctVerdict: "B",
      mediumPrompt: "Which medium communicates WHERE solar adoption is concentrated across districts best?",
      correctMedium: "graphic",
      flawTag: "Swapped Map Legend",
      verdictExplanation: "Claim B contradicts the real district dataset! The map shaded Northside in the darkest teal, but the color legend was inverted\u2014Northside is only at 14%, while Southport actually leads at 42%.",
      mediumExplanation: "Chart / Map is best here: once the color ramp matches the data, a choropleth map lets readers compare geographic clusters across districts at a glance.",
      graphic: {
        kind: "map",
        title: "Solar Rooftop Adoption by City District",
        subtitle: "Share of eligible homes with solar permits (Inspect regions & legend)",
        legendTitle: "Adoption Rate",
        legendBuckets: ["< 15%", "15\u201322%", "23\u201330%", "31\u201338%", "39%+"],
        palette: ["#e9ece6", "#b7d4ce", "#6fa8a1", "#2f7a78", "#154c4e"],
        tool1Label: "Verify Map Legend",
        tool2Label: "Pin Region Data",
        districts: [
          {
            id: "northside",
            name: "Northside",
            points: [
              [0.14, 0.1],
              [0.56, 0.08],
              [0.64, 0.34],
              [0.24, 0.36]
            ],
            center: [0.39, 0.22],
            actualValue: 14,
            shownLevel: 4,
            // Mislabeled darkest!
            trueLevel: 0,
            displayValue: "14%",
            mathNote: "Actual: 14% (Lowest! Legend color swapped)"
          },
          {
            id: "westbrook",
            name: "Westbrook",
            points: [
              [0.08, 0.36],
              [0.34, 0.37],
              [0.36, 0.68],
              [0.11, 0.66]
            ],
            center: [0.22, 0.52],
            actualValue: 26,
            shownLevel: 2,
            trueLevel: 2,
            displayValue: "26%",
            mathNote: "Actual: 26% (Mid-tier adoption)"
          },
          {
            id: "midtown",
            name: "Midtown",
            points: [
              [0.35, 0.36],
              [0.66, 0.35],
              [0.68, 0.64],
              [0.37, 0.65]
            ],
            center: [0.51, 0.5],
            actualValue: 33,
            shownLevel: 1,
            // Swapped!
            trueLevel: 3,
            displayValue: "33%",
            mathNote: "Actual: 33% (2nd highest district)"
          },
          {
            id: "eastbay",
            name: "Eastbay",
            points: [
              [0.65, 0.14],
              [0.92, 0.2],
              [0.9, 0.64],
              [0.68, 0.62]
            ],
            center: [0.79, 0.4],
            actualValue: 20,
            shownLevel: 3,
            // Swapped!
            trueLevel: 1,
            displayValue: "20%",
            mathNote: "Actual: 20% (Shaded too dark)"
          },
          {
            id: "southport",
            name: "Southport",
            points: [
              [0.18, 0.68],
              [0.84, 0.66],
              [0.78, 0.91],
              [0.24, 0.9]
            ],
            center: [0.51, 0.79],
            actualValue: 42,
            shownLevel: 0,
            // Mislabeled lightest!
            trueLevel: 4,
            displayValue: "42%",
            mathNote: "Actual: 42% (True #1 leader!)"
          }
        ]
      }
    },
    {
      id: "case-cherry-picked",
      issueNumber: "PROOF 03",
      deskSection: "ENVIRONMENT \xB7 WATER",
      headline: "Cedar Basin Reservoir Faces Seasonal Dip or Full-Year Collapse?",
      byline: "By R. Sato \xB7 Science Desk",
      leadContext: "State hydrologists recorded water depth at Cedar Basin Gauge on the first of each month throughout 2025.",
      claims: [
        {
          id: "A",
          label: "A",
          text: "Hydrologists logged reservoir depth every month across the 2025 calendar year."
        },
        {
          id: "B",
          label: "B",
          text: "Cedar Basin suffered a relentless, year-long collapse with no recovery in sight."
        },
        {
          id: "C",
          label: "C",
          text: "Even at its summer low, depth stayed above the 60-foot municipal drought trigger."
        }
      ],
      correctVerdict: "B",
      mediumPrompt: "To evaluate both the seasonal water curve AND the 60-ft drought policy rule, which medium is needed?",
      correctMedium: "both",
      flawTag: "Cherry-Picked Window",
      verdictExplanation: "Claim B relies on a cherry-picked 4-month slice (May\u2013Aug)! Expanding the full 12-month timeframe shows autumn and winter rains refilled the basin back to 83 ft\u2014a normal seasonal cycle.",
      mediumExplanation: "Both Needed: the full-year line graph reveals the seasonal recovery pattern, while the article explains what the 60-foot municipal drought trigger means for residents.",
      graphic: {
        kind: "line",
        title: "Cedar Basin Reservoir Depth (2025)",
        subtitle: "Feet above gauge floor (Use tools to inspect full timeframe)",
        yAxisLabel: "Depth (ft)",
        unitSuffix: " ft",
        minVal: 55,
        maxVal: 90,
        thresholdValue: 60,
        thresholdLabel: "60 ft Drought Trigger",
        tool1Label: "Expand Full Year",
        tool2Label: "Show Exact Math",
        data: [
          { label: "Jan", value: 82, displayValue: "82 ft", mathNote: "Winter peak: 82 ft", inCherryPickedWindow: false },
          { label: "Feb", value: 84, displayValue: "84 ft", mathNote: "Snowpack inflow: 84 ft", inCherryPickedWindow: false },
          { label: "Mar", value: 85, displayValue: "85 ft", mathNote: "Spring high: 85 ft", inCherryPickedWindow: false },
          { label: "Apr", value: 83, displayValue: "83 ft", mathNote: "Spring steady: 83 ft", inCherryPickedWindow: false },
          { label: "May", value: 80, displayValue: "80 ft", mathNote: "Cherry-pick start: 80 ft", inCherryPickedWindow: true },
          { label: "Jun", value: 75, displayValue: "75 ft", mathNote: "Summer draw: 75 ft", inCherryPickedWindow: true },
          { label: "Jul", value: 70, displayValue: "70 ft", mathNote: "Dry spell: 70 ft", inCherryPickedWindow: true },
          { label: "Aug", value: 66, displayValue: "66 ft", mathNote: "Summer low: 66 ft (still > 60 ft)", inCherryPickedWindow: true },
          { label: "Sep", value: 71, displayValue: "71 ft", mathNote: "Early rains: +5 ft recovery", inCherryPickedWindow: false },
          { label: "Oct", value: 76, displayValue: "76 ft", mathNote: "Autumn refill: 76 ft", inCherryPickedWindow: false },
          { label: "Nov", value: 80, displayValue: "80 ft", mathNote: "Near normal: 80 ft", inCherryPickedWindow: false },
          { label: "Dec", value: 83, displayValue: "83 ft", mathNote: "Full recovery: 83 ft (+1 ft vs Jan)", inCherryPickedWindow: false }
        ]
      }
    },
    {
      id: "case-aligned-clean",
      issueNumber: "PROOF 04",
      deskSection: "TRANSIT \xB7 METRO",
      headline: "Free Student Rail Passes Lift Weekday Ridership 30%",
      byline: "By K. Mensah \xB7 Transit Beat",
      leadContext: "Metro Rail introduced fare-free youth cards in September across three commuter lines serving local middle and high schools.",
      claims: [
        {
          id: "A",
          label: "A",
          text: "Fare-free student passes rolled out in September across three metro lines."
        },
        {
          id: "B",
          label: "B",
          text: "Average weekday student trips rose 30%, climbing from 4,000 in August to 5,200 in October."
        },
        {
          id: "C",
          label: "C",
          text: "Morning school-bell trains accounted for the biggest jump in new student boardings."
        }
      ],
      correctVerdict: "aligned",
      mediumPrompt: "Which medium communicates the exact monthly ridership totals across all four months fastest?",
      correctMedium: "graphic",
      flawTag: "Verified \xB7 Aligned",
      verdictExplanation: "Good eye\u2014no mismatch! The Y-axis starts honestly at 0, and the math checks out: 4,000 to 5,200 is +1,200 trips, which is exactly +30.0%. Ready for press!",
      mediumExplanation: "Chart / Map is best here: a clean 0-baseline bar chart lets readers compare all four monthly totals simultaneously far faster than reading numbers in prose.",
      graphic: {
        kind: "bar",
        title: "Weekday Student Rail Trips (Aug\u2013Nov)",
        subtitle: "Average daily trips with youth passes (Zero-based scale)",
        yAxisLabel: "Daily Trips",
        truncatedMin: 0,
        trueMin: 0,
        maxVal: 6e3,
        tool1Label: "Verify 0-Baseline",
        tool2Label: "Show Exact Math",
        data: [
          {
            label: "Aug",
            value: 4e3,
            displayValue: "4,000",
            mathNote: "Pre-launch baseline: 4,000/day"
          },
          {
            label: "Sep",
            value: 4600,
            displayValue: "4,600",
            mathNote: "Launch month: +600 (+15.0%)"
          },
          {
            label: "Oct",
            value: 5200,
            displayValue: "5,200",
            mathNote: "Oct vs Aug: +1,200 (+30.0% exact!)",
            highlight: true
          },
          {
            label: "Nov",
            value: 5150,
            displayValue: "5,150",
            mathNote: "Sustained gain: +28.8% vs Aug"
          }
        ]
      }
    },
    {
      id: "case-unit-mismatch",
      issueNumber: "PROOF 05",
      deskSection: "CITY BUDGET \xB7 FLEET",
      headline: "Electric Bus Rollout Cuts Fleet Fuel Bill in Half?",
      byline: "By T. Kowalski \xB7 Budget Watch",
      leadContext: "The transit authority retired 18 aging diesel buses this spring and deployed battery-electric coaches on crosstown routes.",
      claims: [
        {
          id: "A",
          label: "A",
          text: "Eighteen diesel coaches were replaced with battery-electric buses on crosstown lines."
        },
        {
          id: "B",
          label: "B",
          text: "Annual fuel spending fell by 50%, dropping from $120k to $60k over the year."
        },
        {
          id: "C",
          label: "C",
          text: "Depot mechanics finished high-voltage charger certification in March."
        }
      ],
      correctVerdict: "B",
      mediumPrompt: "Which medium is needed to link the 18-bus fleet upgrade with the true monthly fuel trend?",
      correctMedium: "both",
      flawTag: "Unit & Axis Mismatch",
      verdictExplanation: "Double flaw on Claim B! The chart measures MONTHLY cost (not annual), and spending fell from $120k/mo to $96k/mo (a 20% drop, not 50% to $60k). A truncated $80k baseline made the drop look twice as steep.",
      mediumExplanation: "Both Needed: the article supplies the operational context (18 new buses and mechanic training), while the corrected chart shows the actual 20% monthly cost reduction.",
      graphic: {
        kind: "bar",
        title: "Crosstown Fleet Fuel Cost (USD / Month)",
        subtitle: "Monthly spending by quarter \u2014 check units & baseline carefully!",
        yAxisLabel: "USD ($k / Month)",
        unitPrefix: "$",
        unitSuffix: "k/mo",
        truncatedMin: 80,
        trueMin: 0,
        maxVal: 130,
        tool1Label: "Toggle 0-Baseline",
        tool2Label: "Inspect Units & Math",
        unitCallout: "UNIT ALERT: Axis is MONTHLY ($k/mo), NOT Annual \u2014 Q4 is $96k (-20%), NOT $60k (-50%)!",
        data: [
          {
            label: "Q1",
            value: 120,
            displayValue: "$120k",
            mathNote: "$120k / MONTH (not annual!)"
          },
          {
            label: "Q2",
            value: 112,
            displayValue: "$112k",
            mathNote: "$112k / mo (-6.7% vs Q1)"
          },
          {
            label: "Q3",
            value: 104,
            displayValue: "$104k",
            mathNote: "$104k / mo (-13.3% vs Q1)"
          },
          {
            label: "Q4",
            value: 96,
            displayValue: "$96k",
            mathNote: "$96k / mo (-20.0% vs Q1, NOT -50%!)",
            highlight: true
          }
        ]
      }
    }
  ];

  // src/chartRenderer.ts
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function parseHex(hex) {
    const clean = hex.replace("#", "");
    const n = parseInt(clean, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function lerpHex(hexA, hexB, t) {
    const [r1, g1, b1] = parseHex(hexA);
    const [r2, g2, b2] = parseHex(hexB);
    const r = Math.round(lerp(r1, r2, t));
    const g = Math.round(lerp(g1, g2, t));
    const b = Math.round(lerp(b1, b2, t));
    return `rgb(${r}, ${g}, ${b})`;
  }
  function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      const intersect = yi > py !== yj > py && px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }
  var ChartRenderer = class {
    canvas;
    ctx;
    onHoverChange;
    config = null;
    width = 0;
    height = 0;
    tool1Target = 0;
    tool1Progress = 0;
    tool2Active = false;
    introProgress = 0;
    hitRegions = [];
    hoveredId = null;
    pointerX = -999;
    pointerY = -999;
    stamp = {
      active: false,
      text: "",
      subtext: "",
      tone: "teal",
      progress: 0
    };
    constructor(canvas, onHoverChange) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D context for chart canvas");
      }
      this.ctx = ctx;
      this.onHoverChange = onHoverChange;
      this.bindPointerEvents();
      this.resize();
    }
    bindPointerEvents() {
      const handleMove = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointerX = clientX - rect.left;
        this.pointerY = clientY - rect.top;
        this.updateHoverHit();
      };
      this.canvas.addEventListener("pointermove", (e) => {
        handleMove(e.clientX, e.clientY);
      });
      this.canvas.addEventListener("pointerdown", (e) => {
        handleMove(e.clientX, e.clientY);
      });
      this.canvas.addEventListener("pointerleave", () => {
        this.pointerX = -999;
        this.pointerY = -999;
        if (this.hoveredId !== null) {
          this.hoveredId = null;
          this.onHoverChange(null);
        }
      });
    }
    updateHoverHit() {
      let found = null;
      for (const r of this.hitRegions) {
        if (r.kind === "rect" && r.rect) {
          if (this.pointerX >= r.rect.x && this.pointerX <= r.rect.x + r.rect.w && this.pointerY >= r.rect.y && this.pointerY <= r.rect.y + r.rect.h) {
            found = r.id;
            break;
          }
        } else if (r.kind === "circle" && r.circle) {
          const dx = this.pointerX - r.circle.x;
          const dy = this.pointerY - r.circle.y;
          if (dx * dx + dy * dy <= r.circle.r * r.circle.r) {
            found = r.id;
            break;
          }
        } else if (r.kind === "poly" && r.poly) {
          if (pointInPoly(this.pointerX, this.pointerY, r.poly)) {
            found = r.id;
            break;
          }
        }
      }
      if (found !== this.hoveredId) {
        this.hoveredId = found;
        this.onHoverChange(found);
        this.canvas.style.cursor = found ? "pointer" : "crosshair";
      }
    }
    setGraphic(config) {
      this.config = config;
      this.tool1Target = 0;
      this.tool1Progress = 0;
      this.tool2Active = false;
      this.introProgress = 0;
      this.hoveredId = null;
      this.stamp.active = false;
      this.stamp.progress = 0;
      this.render();
    }
    setToolStates(tool1Active, tool2Active) {
      this.tool1Target = tool1Active ? 1 : 0;
      this.tool2Active = tool2Active;
    }
    triggerStamp(text, subtext, tone) {
      this.stamp = {
        active: true,
        text,
        subtext,
        tone,
        progress: 0
      };
    }
    clearStamp() {
      this.stamp.active = false;
      this.stamp.progress = 0;
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render();
    }
    update(dt) {
      const step = clamp(dt, 0, 0.1);
      const speed = 1 - Math.exp(-9 * step);
      this.tool1Progress = lerp(this.tool1Progress, this.tool1Target, speed);
      if (Math.abs(this.tool1Progress - this.tool1Target) < 2e-3) {
        this.tool1Progress = this.tool1Target;
      }
      if (this.introProgress < 1) {
        this.introProgress = clamp(this.introProgress + step * 2.6, 0, 1);
      }
      if (this.stamp.active && this.stamp.progress < 1) {
        this.stamp.progress = clamp(this.stamp.progress + step * 5.5, 0, 1);
      }
      this.render();
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      if (w <= 10 || h <= 10) return;
      this.hitRegions = [];
      ctx.fillStyle = "#fcfaf5";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#dcd4c4";
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
      if (!this.config) return;
      if (this.config.kind === "bar") {
        this.renderBarChart(this.config, w, h);
      } else if (this.config.kind === "line") {
        this.renderLineChart(this.config, w, h);
      } else if (this.config.kind === "map") {
        this.renderMapChart(this.config, w, h);
      }
      if (this.hoveredId) {
        const target = this.hitRegions.find((r) => r.id === this.hoveredId);
        if (target) {
          this.renderTooltip(target, w, h);
        }
      }
      if (this.stamp.active) {
        this.renderStamp(w, h);
      }
    }
    renderBarChart(cfg, w, h) {
      const ctx = this.ctx;
      const compact = h < 230 || w < 360;
      const padL = compact ? 54 : 66;
      const padR = compact ? 18 : 26;
      const padT = cfg.unitCallout && this.tool2Active ? compact ? 46 : 54 : compact ? 30 : 38;
      const padB = compact ? 38 : 46;
      const plotW = Math.max(40, w - padL - padR);
      const plotH = Math.max(40, h - padT - padB);
      const curMin = lerp(cfg.truncatedMin, cfg.trueMin, this.tool1Progress);
      const curMax = cfg.maxVal;
      const range = Math.max(1, curMax - curMin);
      if (cfg.unitCallout && this.tool2Active) {
        ctx.save();
        ctx.fillStyle = "#fdece8";
        ctx.strokeStyle = "#d1493b";
        ctx.lineWidth = 1;
        ctx.fillRect(10, 8, w - 20, compact ? 24 : 28);
        ctx.strokeRect(10, 8, w - 20, compact ? 24 : 28);
        ctx.fillStyle = "#a3281b";
        ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cfg.unitCallout, w * 0.5, 8 + (compact ? 12 : 14), w - 34);
        ctx.restore();
      }
      const tickCount = 4;
      ctx.save();
      ctx.font = `400 ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let i = 0; i <= tickCount; i++) {
        const frac = i / tickCount;
        const val = curMin + range * frac;
        const y = padT + plotH - frac * plotH;
        ctx.strokeStyle = i === 0 ? "#2b2d2f" : "#e5dfd2";
        ctx.lineWidth = i === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
        const formatted = `${cfg.unitPrefix ?? ""}${Math.round(val).toLocaleString()}${cfg.unitSuffix && !compact ? "" : ""}`;
        ctx.fillStyle = i === 0 && curMin > 0 ? "#c0392b" : "#4a5568";
        ctx.font = `${i === 0 && curMin > 0 ? "700" : "400"} ${compact ? 10 : 11}px "Space Mono", monospace`;
        ctx.fillText(formatted, padL - 8, y);
      }
      ctx.save();
      ctx.translate(15, padT + plotH * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = this.tool2Active && cfg.unitCallout ? "#c0392b" : "#5a6573";
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      ctx.fillText(cfg.yAxisLabel.toUpperCase(), 0, 0);
      ctx.restore();
      const isTruncatedNow = curMin > 0.5;
      const badgeText = isTruncatedNow ? `Y-AXIS STARTS AT ${cfg.unitPrefix ?? ""}${Math.round(curMin)}` : "TRUE 0-BASELINE";
      const badgeColor = isTruncatedNow ? "#c0392b" : "#1d6b6d";
      const badgeBg = isTruncatedNow ? "rgba(209, 73, 59, 0.11)" : "rgba(29, 107, 109, 0.11)";
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      const bw = ctx.measureText(badgeText).width + 16;
      const bh = 20;
      const bx = padL + plotW - bw;
      const by = padT - 20;
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = badgeColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, bx + bw * 0.5, by + bh * 0.5);
      const n = cfg.data.length;
      const slotW = plotW / n;
      const barW = Math.min(compact ? 46 : 64, slotW * 0.56);
      const easeIntro = 1 - Math.pow(1 - this.introProgress, 3);
      for (let i = 0; i < n; i++) {
        const d = cfg.data[i];
        const norm = clamp((d.value - curMin) / range, 0.02, 1) * easeIntro;
        const barH = norm * plotH;
        const x = padL + i * slotW + (slotW - barW) * 0.5;
        const y = padT + plotH - barH;
        const isHovered = this.hoveredId === `bar-${i}`;
        const baseFill = d.highlight ? "#d1493b" : "#1d6b6d";
        ctx.fillStyle = isHovered ? d.highlight ? "#e05b4d" : "#26878a" : baseFill;
        ctx.fillRect(x, y, barW, barH);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fillRect(x, y, barW, 3);
        if (isHovered) {
          ctx.strokeStyle = "#181a1f";
          ctx.lineWidth = 2;
          ctx.strokeRect(x - 1, y - 1, barW + 2, barH + 2);
        }
        ctx.fillStyle = "#1d242b";
        ctx.font = `700 ${compact ? 10 : 12}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(d.label, x + barW * 0.5, padT + plotH + 9);
        if (this.tool2Active || isHovered) {
          ctx.fillStyle = "#181a1f";
          ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(d.displayValue, x + barW * 0.5, y - 5);
        }
        this.hitRegions.push({
          id: `bar-${i}`,
          label: d.label,
          valueText: d.displayValue,
          mathNote: d.mathNote,
          anchorX: x + barW * 0.5,
          anchorY: y,
          kind: "rect",
          rect: { x: x - 6, y: padT, w: barW + 12, h: plotH + 14 }
        });
      }
      if (isTruncatedNow) {
        const by0 = padT + plotH;
        ctx.strokeStyle = "#c0392b";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(padL - 5, by0 - 12);
        ctx.lineTo(padL + 5, by0 - 8);
        ctx.lineTo(padL - 5, by0 - 4);
        ctx.stroke();
      }
      ctx.restore();
    }
    renderLineChart(cfg, w, h) {
      const ctx = this.ctx;
      const compact = h < 230 || w < 360;
      const padL = compact ? 52 : 62;
      const padR = compact ? 20 : 26;
      const padT = compact ? 28 : 34;
      const padB = compact ? 38 : 44;
      const plotW = Math.max(40, w - padL - padR);
      const plotH = Math.max(40, h - padT - padB);
      const total = cfg.data.length;
      const cherryIndices = cfg.data.map((d, idx) => d.inCherryPickedWindow ? idx : -1).filter((idx) => idx >= 0);
      const winStart = cherryIndices.length > 0 ? cherryIndices[0] : 0;
      const winEnd = cherryIndices.length > 0 ? cherryIndices[cherryIndices.length - 1] : total - 1;
      const curStart = lerp(winStart, 0, this.tool1Progress);
      const curEnd = lerp(winEnd, total - 1, this.tool1Progress);
      const idxSpan = Math.max(1, curEnd - curStart);
      const valRange = Math.max(1, cfg.maxVal - cfg.minVal);
      const toX = (idx) => padL + (idx - curStart) / idxSpan * plotW;
      const toY = (val) => padT + plotH - (val - cfg.minVal) / valRange * plotH;
      ctx.save();
      const tickCount = 4;
      for (let i = 0; i <= tickCount; i++) {
        const frac = i / tickCount;
        const val = cfg.minVal + valRange * frac;
        const y = padT + plotH - frac * plotH;
        ctx.strokeStyle = i === 0 ? "#2b2d2f" : "#e5dfd2";
        ctx.lineWidth = i === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(padL + plotW, y);
        ctx.stroke();
        ctx.fillStyle = "#4a5568";
        ctx.font = `400 ${compact ? 10 : 11}px "Space Mono", monospace`;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(`${Math.round(val)}${cfg.unitSuffix ?? ""}`, padL - 8, y);
      }
      const isCropped = this.tool1Progress < 0.5;
      const badgeText = isCropped ? "CROPPED: MAY\u2013AUG ONLY" : "FULL 12-MONTH RECORD";
      const badgeColor = isCropped ? "#c0392b" : "#1d6b6d";
      const badgeBg = isCropped ? "rgba(209, 73, 59, 0.11)" : "rgba(29, 107, 109, 0.11)";
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      const bw = ctx.measureText(badgeText).width + 16;
      const bx = padL + plotW - bw;
      const by = padT - 22;
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, 20);
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, 20);
      ctx.fillStyle = badgeColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, bx + bw * 0.5, by + 10);
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL - 8, padT - 12, plotW + 16, plotH + 24);
      ctx.clip();
      if (this.tool1Progress > 0.15) {
        const sx = toX(winStart);
        const ex = toX(winEnd);
        ctx.fillStyle = `rgba(209, 73, 59, ${0.09 * this.tool1Progress})`;
        ctx.fillRect(sx, padT, ex - sx, plotH);
        ctx.fillStyle = `rgba(192, 57, 43, ${0.8 * this.tool1Progress})`;
        ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.fillText("CROPPED SLICE", (sx + ex) * 0.5, padT + 12);
      }
      if (cfg.thresholdValue !== void 0) {
        const ty = toY(cfg.thresholdValue);
        ctx.strokeStyle = "#c47b1d";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(padL, ty);
        ctx.lineTo(padL + plotW, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        if (cfg.thresholdLabel) {
          ctx.fillStyle = "#9c5d0c";
          ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
          ctx.textAlign = "left";
          ctx.textBaseline = "bottom";
          ctx.fillText(cfg.thresholdLabel.toUpperCase(), padL + 6, ty - 4);
        }
      }
      const easeIntro = 1 - Math.pow(1 - this.introProgress, 3);
      ctx.beginPath();
      cfg.data.forEach((d, idx) => {
        const x = toX(idx);
        const y = lerp(padT + plotH, toY(d.value), easeIntro);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(toX(total - 1), padT + plotH);
      ctx.lineTo(toX(0), padT + plotH);
      ctx.closePath();
      ctx.fillStyle = "rgba(29, 107, 109, 0.12)";
      ctx.fill();
      ctx.beginPath();
      cfg.data.forEach((d, idx) => {
        const x = toX(idx);
        const y = lerp(padT + plotH, toY(d.value), easeIntro);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "#1d6b6d";
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.stroke();
      cfg.data.forEach((d, idx) => {
        const x = toX(idx);
        if (x < padL - 4 || x > padL + plotW + 4) return;
        const y = lerp(padT + plotH, toY(d.value), easeIntro);
        const isHovered = this.hoveredId === `pt-${idx}`;
        ctx.beginPath();
        ctx.arc(x, y, isHovered ? 7 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = d.inCherryPickedWindow ? "#d1493b" : "#1d6b6d";
        ctx.fill();
        ctx.strokeStyle = "#fcfaf5";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (this.tool2Active || isHovered) {
          ctx.fillStyle = "#181a1f";
          ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(`${d.value}`, x, y - 9);
        }
        this.hitRegions.push({
          id: `pt-${idx}`,
          label: `${d.label} 2025`,
          valueText: d.displayValue,
          mathNote: d.mathNote,
          anchorX: x,
          anchorY: y,
          kind: "circle",
          circle: { x, y, r: 16 }
        });
      });
      ctx.restore();
      cfg.data.forEach((d, idx) => {
        const x = toX(idx);
        if (x < padL - 2 || x > padL + plotW + 2) return;
        if (this.tool1Progress > 0.5 && compact && idx % 2 === 1) return;
        ctx.fillStyle = d.inCherryPickedWindow ? "#9e2a20" : "#2d3748";
        ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(d.label, x, padT + plotH + 10);
      });
      ctx.restore();
    }
    renderMapChart(cfg, w, h) {
      const ctx = this.ctx;
      const compact = h < 230 || w < 380;
      const legendH = compact ? 42 : 48;
      const padX = 16;
      const padT = 26;
      const mapW = Math.max(60, w - padX * 2);
      const mapH = Math.max(60, h - padT - legendH - 8);
      ctx.save();
      ctx.fillStyle = "#eef3f1";
      ctx.fillRect(padX, padT, mapW, mapH);
      ctx.strokeStyle = "#cfd8d4";
      ctx.lineWidth = 1;
      ctx.strokeRect(padX, padT, mapW, mapH);
      ctx.beginPath();
      ctx.moveTo(padX, padT + mapH * 0.66);
      ctx.bezierCurveTo(
        padX + mapW * 0.35,
        padT + mapH * 0.62,
        padX + mapW * 0.65,
        padT + mapH * 0.72,
        padX + mapW,
        padT + mapH * 0.6
      );
      ctx.strokeStyle = "rgba(130, 175, 185, 0.35)";
      ctx.lineWidth = 7;
      ctx.stroke();
      const verified = this.tool1Progress > 0.5;
      const badgeText = verified ? "TRUE DATA COLORS SHOWN" : "PRINTED MAP COLORS";
      const badgeColor = verified ? "#1d6b6d" : "#c47b1d";
      const badgeBg = verified ? "rgba(29, 107, 109, 0.12)" : "rgba(196, 123, 29, 0.14)";
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      const bw = ctx.measureText(badgeText).width + 14;
      const bx = padX + mapW - bw;
      const by = 4;
      ctx.fillStyle = badgeBg;
      ctx.fillRect(bx, by, bw, 18);
      ctx.strokeStyle = badgeColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, 18);
      ctx.fillStyle = badgeColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(badgeText, bx + bw * 0.5, by + 9);
      ctx.fillStyle = "#5a6573";
      ctx.font = `700 10px "Space Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("N \u2191  METRO SOLAR MAP", padX, 13);
      for (const dist of cfg.districts) {
        this.renderDistrict(cfg, dist, padX, padT, mapW, mapH, compact);
      }
      const ly = padT + mapH + 10;
      ctx.fillStyle = "#2d3748";
      ctx.font = `700 ${compact ? 9 : 10}px "Space Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(cfg.legendTitle.toUpperCase() + ":", padX, ly + 10);
      const startX = padX + (compact ? 84 : 98);
      const availW = Math.max(100, w - startX - padX);
      const itemW = availW / cfg.palette.length;
      for (let i = 0; i < cfg.palette.length; i++) {
        const ix = startX + i * itemW;
        ctx.fillStyle = cfg.palette[i];
        ctx.fillRect(ix, ly + 2, itemW - 4, 12);
        ctx.strokeStyle = "#9aa5a0";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(ix, ly + 2, itemW - 4, 12);
        ctx.fillStyle = "#3d4752";
        ctx.font = `400 ${compact ? 8.5 : 9.5}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(cfg.legendBuckets[i], ix + (itemW - 4) * 0.5, ly + 17);
      }
      ctx.restore();
    }
    renderDistrict(cfg, dist, ox, oy, mapW, mapH, compact) {
      const ctx = this.ctx;
      const pts = dist.points.map(([nx, ny]) => [
        ox + nx * mapW,
        oy + ny * mapH
      ]);
      const cx = ox + dist.center[0] * mapW;
      const cy = oy + dist.center[1] * mapH;
      const isHovered = this.hoveredId === `dist-${dist.id}`;
      const isSwapped = dist.shownLevel !== dist.trueLevel;
      const shownHex = cfg.palette[dist.shownLevel] ?? cfg.palette[0];
      const trueHex = cfg.palette[dist.trueLevel] ?? cfg.palette[0];
      const fillCol = lerpHex(shownHex, trueHex, this.tool1Progress);
      ctx.beginPath();
      pts.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = fillCol;
      ctx.fill();
      if (isHovered) {
        ctx.strokeStyle = "#181a1f";
        ctx.lineWidth = 2.6;
      } else if (isSwapped && this.tool1Progress > 0.5) {
        ctx.strokeStyle = "#d1493b";
        ctx.lineWidth = 2.2;
      } else {
        ctx.strokeStyle = "#fcfaf5";
        ctx.lineWidth = 1.8;
      }
      ctx.stroke();
      const activeLevel = this.tool1Progress > 0.5 ? dist.trueLevel : dist.shownLevel;
      const darkFill = activeLevel >= 3;
      ctx.fillStyle = darkFill ? "#fcfaf5" : "#181a1f";
      ctx.font = `700 ${compact ? 10 : 11.5}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(dist.name, cx, this.tool2Active ? cy - 7 : cy);
      if (this.tool2Active || isHovered) {
        const pillText = isSwapped && this.tool1Progress > 0.5 ? `${dist.displayValue} !` : dist.displayValue;
        ctx.font = `700 ${compact ? 9.5 : 10.5}px "Space Mono", monospace`;
        const pw = ctx.measureText(pillText).width + 10;
        ctx.fillStyle = isSwapped && this.tool1Progress > 0.5 ? "#d1493b" : "#181a1f";
        ctx.fillRect(cx - pw * 0.5, cy + 2, pw, 16);
        ctx.fillStyle = "#fcfaf5";
        ctx.fillText(pillText, cx, cy + 10);
      }
      this.hitRegions.push({
        id: `dist-${dist.id}`,
        label: `${dist.name} District`,
        valueText: dist.displayValue,
        mathNote: dist.mathNote,
        anchorX: cx,
        anchorY: cy - 10,
        kind: "poly",
        poly: pts
      });
    }
    renderTooltip(target, w, h) {
      const ctx = this.ctx;
      ctx.save();
      const title = `${target.label}: ${target.valueText}`;
      const note = target.mathNote;
      ctx.font = '700 11px "Space Mono", monospace';
      const w1 = ctx.measureText(title).width;
      ctx.font = '400 10.5px "Space Mono", monospace';
      const w2 = ctx.measureText(note).width;
      const padX = 10;
      const boxW = Math.min(w - 16, Math.max(w1, w2) + padX * 2);
      const boxH = 44;
      let tx = target.anchorX - boxW * 0.5;
      let ty = target.anchorY - boxH - 12;
      tx = clamp(tx, 8, w - boxW - 8);
      if (ty < 8) {
        ty = clamp(target.anchorY + 18, 8, h - boxH - 8);
      }
      ctx.fillStyle = "rgba(20, 24, 31, 0.22)";
      ctx.fillRect(tx + 2, ty + 3, boxW, boxH);
      ctx.fillStyle = "#1b2028";
      ctx.fillRect(tx, ty, boxW, boxH);
      ctx.strokeStyle = "#e5b869";
      ctx.lineWidth = 1.25;
      ctx.strokeRect(tx, ty, boxW, boxH);
      ctx.fillStyle = "#f8f4ec";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(title, tx + padX, ty + 7, boxW - padX * 2);
      ctx.fillStyle = "#f2c97d";
      ctx.font = '400 10px "Space Mono", monospace';
      ctx.fillText(note, tx + padX, ty + 24, boxW - padX * 2);
      ctx.restore();
    }
    renderStamp(w, h) {
      const ctx = this.ctx;
      const p = this.stamp.progress;
      const scale = 1 + (1 - p) * (1 - p) * 0.65;
      const alpha = Math.min(1, p * 2.2) * 0.9;
      const col = this.stamp.tone === "teal" ? "#166365" : "#c43427";
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(-0.14);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;
      const sw = Math.min(w * 0.72, 236);
      const sh = 64;
      ctx.fillStyle = "rgba(252, 250, 245, 0.92)";
      ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(-sw * 0.5, -sh * 0.5, sw, sh);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-sw * 0.5 + 5, -sh * 0.5 + 5, sw - 10, sh - 10);
      ctx.fillStyle = col;
      ctx.font = '700 18px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.stamp.text, 0, -8, sw - 20);
      ctx.font = '700 10.5px "Space Mono", monospace';
      ctx.fillText(this.stamp.subtext, 0, 14, sw - 20);
      ctx.restore();
    }
  };

  // src/main.ts
  var SHIFT_SECONDS = 180;
  var STORAGE_KEY = "fact_desk_audit_stats_v1";
  var FactDeskGame = class {
    audio = new DeskAudio();
    backdrop;
    chart;
    screen = "title";
    paused = false;
    inFeedback = false;
    caseIndex = 0;
    score = 0;
    streak = 0;
    lives = 3;
    timeRemaining = SHIFT_SECONDS;
    lastWholeSecond = SHIFT_SECONDS;
    selectedVerdict = null;
    selectedMedium = null;
    tool1Active = false;
    tool2Active = false;
    results = [];
    savedStats = {
      bestScore: 0,
      shiftsCompleted: 0,
      bestAccuracy: 0
    };
    lastTimestamp = 0;
    rafId = 0;
    // DOM elements
    elProofCounter = document.getElementById("proof-counter");
    elDeadlineTime = document.getElementById("deadline-time");
    elDeadlineFill = document.getElementById("deadline-fill");
    elHudScore = document.getElementById("hud-score");
    elHudStreak = document.getElementById("hud-streak");
    elBtnMute = document.getElementById("btn-mute");
    elCaseSection = document.getElementById("case-section");
    elCaseIssue = document.getElementById("case-issue");
    elCaseHeadline = document.getElementById("case-headline");
    elCaseByline = document.getElementById("case-byline");
    elCaseLead = document.getElementById("case-lead");
    elClaimsList = document.getElementById("claims-list");
    elBtnAligned = document.getElementById("btn-aligned");
    elGraphicTitle = document.getElementById("graphic-title");
    elGraphicSubtitle = document.getElementById("graphic-subtitle");
    elBtnTool1 = document.getElementById("btn-tool-1");
    elBtnTool2 = document.getElementById("btn-tool-2");
    elMediumPrompt = document.getElementById("medium-prompt");
    elMediumBtns = Array.from(
      document.querySelectorAll(".medium-btn")
    );
    elBtnSubmit = document.getElementById("btn-submit");
    elOverlayTitle = document.getElementById("overlay-title");
    elOverlayFeedback = document.getElementById("overlay-feedback");
    elOverlaySummary = document.getElementById("overlay-summary");
    elBtnStart = document.getElementById("btn-start");
    elBtnNext = document.getElementById("btn-next");
    elBtnReplay = document.getElementById("btn-replay");
    elTitleBestRecord = document.getElementById("title-best-record");
    // Feedback elements
    elFbKicker = document.getElementById("fb-kicker");
    elFbPoints = document.getElementById("fb-points");
    elFbTitle = document.getElementById("fb-title");
    elFbVerdictCard = document.getElementById("fb-verdict-card");
    elFbVerdictLabel = document.getElementById("fb-verdict-label");
    elFbVerdictBody = document.getElementById("fb-verdict-body");
    elFbMediumCard = document.getElementById("fb-medium-card");
    elFbMediumLabel = document.getElementById("fb-medium-label");
    elFbMediumBody = document.getElementById("fb-medium-body");
    elFbBonusNote = document.getElementById("fb-bonus-note");
    // Summary elements
    elSumKicker = document.getElementById("sum-kicker");
    elSumRank = document.getElementById("sum-rank");
    elSumTitle = document.getElementById("sum-title");
    elSumScore = document.getElementById("sum-score");
    elSumAccuracy = document.getElementById("sum-accuracy");
    elSumCleared = document.getElementById("sum-cleared");
    elSumLedger = document.getElementById("sum-ledger");
    elSumBestRecord = document.getElementById("sum-best-record");
    constructor() {
      const backdropCanvas = document.getElementById("backdrop-canvas");
      const chartCanvas = document.getElementById("chart-canvas");
      this.backdrop = new BackdropCanvas(backdropCanvas);
      this.chart = new ChartRenderer(chartCanvas, (hoveredId) => {
        if (hoveredId && this.screen === "playing" && !this.inFeedback) {
          this.audio.play("tick", { volume: 0.35, jitter: 0.06, minGapMs: 55 });
        }
      });
      this.bindEvents();
      this.hydrateSavedStats();
      this.loadCase(0, false);
      this.updateHud();
      this.updateMuteButton();
      this.exposeHandle();
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    async hydrateSavedStats() {
      try {
        const loaded = await loadState(STORAGE_KEY, this.savedStats);
        if (loaded && typeof loaded.bestScore === "number") {
          this.savedStats = loaded;
          this.refreshBestRecordText();
        }
      } catch {
      }
    }
    refreshBestRecordText() {
      if (this.savedStats.shiftsCompleted > 0) {
        this.elTitleBestRecord.textContent = `BEST SHIFT: ${this.savedStats.bestScore} PTS (${this.savedStats.bestAccuracy}% ACC)`;
      } else {
        this.elTitleBestRecord.textContent = "FIRST SHIFT \xB7 READY FOR PRESS";
      }
    }
    bindEvents() {
      window.addEventListener("resize", () => {
        this.backdrop.resize();
        this.chart.resize();
      });
      this.elBtnStart.addEventListener("click", () => {
        this.startShift();
      });
      this.elBtnReplay.addEventListener("click", () => {
        this.startShift();
      });
      this.elBtnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteButton();
      });
      this.elBtnAligned.addEventListener("click", () => {
        if (this.screen !== "playing" || this.inFeedback) return;
        this.audio.unlockAndStartBgm();
        this.selectVerdict("aligned");
      });
      this.elBtnTool1.addEventListener("click", () => {
        if (this.screen !== "playing" || this.inFeedback) return;
        this.audio.unlockAndStartBgm();
        this.tool1Active = !this.tool1Active;
        this.elBtnTool1.classList.toggle("active", this.tool1Active);
        this.chart.setToolStates(this.tool1Active, this.tool2Active);
        this.audio.play("toggle", { volume: 0.5 });
      });
      this.elBtnTool2.addEventListener("click", () => {
        if (this.screen !== "playing" || this.inFeedback) return;
        this.audio.unlockAndStartBgm();
        this.tool2Active = !this.tool2Active;
        this.elBtnTool2.classList.toggle("active", this.tool2Active);
        this.chart.setToolStates(this.tool1Active, this.tool2Active);
        this.audio.play("toggle", { volume: 0.5, rate: 1.1 });
      });
      for (const btn of this.elMediumBtns) {
        btn.addEventListener("click", () => {
          if (this.screen !== "playing" || this.inFeedback) return;
          this.audio.unlockAndStartBgm();
          const choice = btn.dataset.medium;
          this.selectMedium(choice);
        });
      }
      this.elBtnSubmit.addEventListener("click", () => {
        if (this.screen !== "playing" || this.inFeedback) return;
        this.submitCurrentCase();
      });
      this.elBtnNext.addEventListener("click", () => {
        if (!this.inFeedback) return;
        this.advanceToNextCase();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteButton();
          return;
        }
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startShift();
          return;
        }
        if (this.screen === "playing" && this.inFeedback && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.advanceToNextCase();
          return;
        }
        if (this.screen === "playing" && !this.inFeedback) {
          if (e.key === "1") this.selectVerdict("A");
          else if (e.key === "2") this.selectVerdict("B");
          else if (e.key === "3") this.selectVerdict("C");
          else if (e.key === "0" || e.key === "a" || e.key === "A") this.selectVerdict("aligned");
          else if (e.key === "Enter" && this.selectedVerdict && this.selectedMedium) {
            e.preventDefault();
            this.submitCurrentCase();
          }
        }
      });
    }
    startShift() {
      this.audio.unlockAndStartBgm();
      this.audio.play("paper", { volume: 0.65 });
      this.screen = "playing";
      this.inFeedback = false;
      this.caseIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.lives = 3;
      this.timeRemaining = SHIFT_SECONDS;
      this.lastWholeSecond = SHIFT_SECONDS;
      this.results = [];
      document.getElementById("app")?.classList.add("is-playing");
      document.getElementById("backdrop-canvas")?.classList.add("hidden");
      this.elOverlayTitle.classList.add("hidden");
      this.elOverlayFeedback.classList.add("hidden");
      this.elOverlaySummary.classList.add("hidden");
      this.loadCase(0, false);
      this.updateHud();
      this.chart.resize();
    }
    getCurrentCase() {
      return AUDIT_CASES[Math.min(this.caseIndex, AUDIT_CASES.length - 1)];
    }
    loadCase(index, playSfx) {
      this.caseIndex = index;
      const c = this.getCurrentCase();
      this.selectedVerdict = null;
      this.selectedMedium = null;
      this.tool1Active = false;
      this.tool2Active = false;
      this.inFeedback = false;
      this.elCaseSection.textContent = c.deskSection;
      this.elCaseIssue.textContent = c.issueNumber;
      this.elCaseHeadline.textContent = c.headline;
      this.elCaseByline.textContent = c.byline;
      this.elCaseLead.textContent = c.leadContext;
      this.elClaimsList.innerHTML = "";
      for (const claim of c.claims) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "claim-btn";
        btn.dataset.claimId = claim.id;
        const badge = document.createElement("span");
        badge.className = "claim-badge";
        badge.textContent = claim.label;
        const text = document.createElement("span");
        text.className = "claim-text";
        text.textContent = claim.text;
        const flag = document.createElement("span");
        flag.className = "claim-flag-tag";
        flag.textContent = "FLAGGED";
        btn.append(badge, text, flag);
        btn.addEventListener("click", () => {
          if (this.screen !== "playing" || this.inFeedback) return;
          this.audio.unlockAndStartBgm();
          this.selectVerdict(claim.id);
        });
        this.elClaimsList.appendChild(btn);
      }
      this.elBtnAligned.classList.remove("selected");
      this.elGraphicTitle.textContent = c.graphic.title;
      this.elGraphicSubtitle.textContent = c.graphic.subtitle;
      this.elBtnTool1.textContent = c.graphic.tool1Label;
      this.elBtnTool2.textContent = c.graphic.tool2Label;
      this.elBtnTool1.classList.remove("active");
      this.elBtnTool2.classList.remove("active");
      this.elMediumPrompt.textContent = c.mediumPrompt;
      for (const btn of this.elMediumBtns) {
        btn.classList.remove("selected");
      }
      this.updateSubmitState();
      this.chart.setGraphic(c.graphic);
      this.updateHud();
      if (playSfx) {
        this.audio.play("paper", { volume: 0.6 });
      }
    }
    selectVerdict(verdictId) {
      this.selectedVerdict = verdictId;
      const claimBtns = this.elClaimsList.querySelectorAll(".claim-btn");
      claimBtns.forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.claimId === verdictId);
      });
      this.elBtnAligned.classList.toggle("selected", verdictId === "aligned");
      this.audio.play("stamp", { volume: 0.45, rate: 1.15 });
      this.updateSubmitState();
    }
    selectMedium(choice) {
      this.selectedMedium = choice;
      for (const btn of this.elMediumBtns) {
        btn.classList.toggle("selected", btn.dataset.medium === choice);
      }
      this.audio.play("tick", { volume: 0.55, rate: 0.9 });
      this.updateSubmitState();
    }
    updateSubmitState() {
      const ready = this.selectedVerdict !== null && this.selectedMedium !== null;
      this.elBtnSubmit.disabled = !ready;
    }
    submitCurrentCase() {
      if (!this.selectedVerdict || !this.selectedMedium) return;
      const c = this.getCurrentCase();
      const verdictCorrect = this.selectedVerdict === c.correctVerdict;
      const mediumCorrect = this.selectedMedium === c.correctMedium;
      let points = 0;
      if (verdictCorrect) points += 100;
      if (mediumCorrect) points += 50;
      if (verdictCorrect && mediumCorrect) {
        this.streak += 1;
        points += Math.min(this.streak * 25, 100);
        this.timeRemaining = Math.min(SHIFT_SECONDS, this.timeRemaining + 10);
      } else if (!verdictCorrect) {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
      } else {
        this.streak = 0;
      }
      this.score += points;
      this.results.push({
        caseId: c.id,
        headline: c.headline,
        flawTag: c.flawTag,
        verdictCorrect,
        mediumCorrect,
        pointsEarned: points
      });
      if (this.selectedVerdict === "aligned") {
        this.chart.triggerStamp("APPROVED", "READY FOR PRESS", "teal");
      } else {
        this.chart.triggerStamp("HOLD PRESS", `CLAIM ${this.selectedVerdict} FLAGGED`, "coral");
      }
      this.audio.play("stamp", { volume: 0.7 });
      if (verdictCorrect && mediumCorrect) {
        this.audio.play("correct", { volume: 0.7 });
      } else if (!verdictCorrect) {
        this.audio.play("error", { volume: 0.65 });
      } else {
        this.audio.play("correct", { volume: 0.45, rate: 0.92 });
      }
      this.inFeedback = true;
      this.elFbKicker.textContent = `${c.issueNumber} \xB7 ${c.flawTag.toUpperCase()}`;
      this.elFbPoints.textContent = `+${points} PTS`;
      if (verdictCorrect && mediumCorrect) {
        this.elFbTitle.textContent = "Sharp Audit \u2014 Clean Catch!";
        this.elFbBonusNote.textContent = "+10s Press Deadline Bonus";
      } else if (verdictCorrect) {
        this.elFbTitle.textContent = "Alignment Caught \xB7 Review Best Medium";
        this.elFbBonusNote.textContent = "Verdict right, medium missed";
      } else {
        this.elFbTitle.textContent = "Editorial Miss \u2014 Check the Hidden Math";
        this.elFbBonusNote.textContent = "Review the chart evidence below";
      }
      this.elFbVerdictCard.className = `fb-card ${verdictCorrect ? "ok" : "miss"}`;
      this.elFbVerdictLabel.textContent = verdictCorrect ? "\u2713 ALIGNMENT VERDICT CORRECT" : `\u2717 EXPECTED: ${c.correctVerdict === "aligned" ? "NO MISMATCH (ALIGNED)" : `FLAG CLAIM ${c.correctVerdict}`}`;
      this.elFbVerdictBody.textContent = c.verdictExplanation;
      const mediumNames = {
        text: "Article Text",
        graphic: "Chart / Map",
        both: "Both Needed"
      };
      this.elFbMediumCard.className = `fb-card ${mediumCorrect ? "ok" : "miss"}`;
      this.elFbMediumLabel.textContent = mediumCorrect ? "\u2713 BEST MEDIUM CORRECT" : `\u2717 BEST MEDIUM: ${mediumNames[c.correctMedium].toUpperCase()}`;
      this.elFbMediumBody.textContent = c.mediumExplanation;
      const isLast = this.caseIndex >= AUDIT_CASES.length - 1;
      this.elBtnNext.textContent = isLast ? "SEND ISSUE TO PRESS \u2192" : "NEXT PROOF \u2192";
      this.elOverlayFeedback.classList.remove("hidden");
      this.updateHud();
    }
    advanceToNextCase() {
      this.elOverlayFeedback.classList.add("hidden");
      this.chart.clearStamp();
      this.inFeedback = false;
      if (this.caseIndex >= AUDIT_CASES.length - 1) {
        this.finishShift(false);
      } else {
        this.loadCase(this.caseIndex + 1, true);
      }
    }
    finishShift(timedOut) {
      this.screen = "gameover";
      this.inFeedback = false;
      this.elOverlayFeedback.classList.add("hidden");
      const totalChecks = AUDIT_CASES.length * 2;
      const correctChecks = this.results.reduce(
        (acc, r) => acc + (r.verdictCorrect ? 1 : 0) + (r.mediumCorrect ? 1 : 0),
        0
      );
      const accuracyPct = Math.round(correctChecks / totalChecks * 100);
      const cleared = this.results.length;
      const updated = {
        bestScore: Math.max(this.savedStats.bestScore, this.score),
        shiftsCompleted: this.savedStats.shiftsCompleted + 1,
        bestAccuracy: Math.max(this.savedStats.bestAccuracy, accuracyPct)
      };
      this.savedStats = updated;
      saveState(STORAGE_KEY, updated).catch(() => {
      });
      this.refreshBestRecordText();
      this.elSumKicker.textContent = timedOut ? "PRESS DEADLINE EXPIRED" : "EDITION SENT TO PRESS";
      this.elSumTitle.textContent = timedOut ? "Out of Time!" : "Shift Complete";
      this.elSumRank.textContent = accuracyPct >= 90 ? "RANK: CHIEF FACT AUDITOR" : accuracyPct >= 70 ? "RANK: SENIOR COPY EDITOR" : "RANK: JUNIOR DESK REPORTER";
      this.elSumScore.textContent = String(this.score);
      this.elSumAccuracy.textContent = `${accuracyPct}%`;
      this.elSumCleared.textContent = `${cleared} / ${AUDIT_CASES.length}`;
      this.elSumBestRecord.textContent = `ALL-TIME BEST: ${this.savedStats.bestScore} PTS`;
      this.elSumLedger.innerHTML = "";
      for (let i = 0; i < AUDIT_CASES.length; i++) {
        const c = AUDIT_CASES[i];
        const res = this.results[i];
        const row = document.createElement("div");
        row.className = "ledger-row";
        const tag = document.createElement("span");
        tag.className = "ledger-tag";
        tag.textContent = `${c.issueNumber} \xB7 ${c.flawTag}`;
        const badges = document.createElement("span");
        badges.className = "ledger-badges";
        if (res) {
          const vSpan = document.createElement("span");
          vSpan.className = res.verdictCorrect ? "ok-text" : "miss-text";
          vSpan.textContent = res.verdictCorrect ? "ALIGN \u2713" : "ALIGN \u2717";
          const mSpan = document.createElement("span");
          mSpan.className = res.mediumCorrect ? "ok-text" : "miss-text";
          mSpan.textContent = res.mediumCorrect ? "MEDIUM \u2713" : "MEDIUM \u2717";
          badges.append(vSpan, mSpan);
        } else {
          const uSpan = document.createElement("span");
          uSpan.className = "miss-text";
          uSpan.textContent = "UNAUDITED";
          badges.appendChild(uSpan);
        }
        row.append(tag, badges);
        this.elSumLedger.appendChild(row);
      }
      document.getElementById("app")?.classList.remove("is-playing");
      document.getElementById("backdrop-canvas")?.classList.remove("hidden");
      this.elOverlaySummary.classList.remove("hidden");
      this.audio.play(timedOut ? "error" : "press", { volume: 0.7 });
      this.updateHud();
    }
    updateHud() {
      this.elProofCounter.textContent = `PROOF ${Math.min(this.caseIndex + 1, AUDIT_CASES.length)} / ${AUDIT_CASES.length}`;
      this.elHudScore.textContent = String(this.score);
      this.elHudStreak.textContent = String(this.streak);
      const secs = Math.max(0, Math.ceil(this.timeRemaining));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      this.elDeadlineTime.textContent = `${mm}:${ss}`;
      const pct = Math.max(0, Math.min(100, this.timeRemaining / SHIFT_SECONDS * 100));
      this.elDeadlineFill.style.width = `${pct}%`;
      const isUrgent = this.timeRemaining <= 15;
      const isWarn = !isUrgent && this.timeRemaining <= 45;
      this.elDeadlineTime.classList.toggle("warn", isWarn);
      this.elDeadlineTime.classList.toggle("urgent", isUrgent);
      this.elDeadlineFill.classList.toggle("warn", isWarn);
      this.elDeadlineFill.classList.toggle("urgent", isUrgent);
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.elBtnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    step(dt) {
      if (this.paused) return;
      if (this.screen === "title" || this.screen === "gameover") {
        this.backdrop.update(dt);
      }
      if (this.screen === "playing") {
        this.chart.update(dt);
        if (!this.inFeedback) {
          this.timeRemaining = Math.max(0, this.timeRemaining - dt);
          const whole = Math.ceil(this.timeRemaining);
          if (whole < this.lastWholeSecond) {
            this.lastWholeSecond = whole;
            if (whole > 0 && whole <= 15) {
              this.audio.play("deadline", { volume: 0.4 });
            }
          }
          this.updateHud();
          if (this.timeRemaining <= 0) {
            this.finishShift(true);
          }
        }
      }
    }
    loop = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastTimestamp) / 1e3));
      this.lastTimestamp = now;
      this.step(dt);
      this.rafId = requestAnimationFrame(this.loop);
    };
    getSnapshot() {
      const totalChecks = Math.max(1, this.results.length * 2);
      const correctVerdicts = this.results.filter((r) => r.verdictCorrect).length;
      const correctMediums = this.results.filter((r) => r.mediumCorrect).length;
      const accuracyPct = this.results.length === 0 ? 100 : Math.round((correctVerdicts + correctMediums) / totalChecks * 100);
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        streak: this.streak,
        caseIndex: this.caseIndex,
        totalCases: AUDIT_CASES.length,
        timeRemaining: Number(this.timeRemaining.toFixed(2)),
        maxTime: SHIFT_SECONDS,
        inFeedback: this.inFeedback,
        selectedVerdict: this.selectedVerdict,
        selectedMedium: this.selectedMedium,
        tool1Active: this.tool1Active,
        tool2Active: this.tool2Active,
        accuracyPct,
        player: {
          casesCleared: this.results.length,
          correctVerdicts,
          correctMediums
        }
      };
    }
    exposeHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds * 60));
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
          self.lastTimestamp = performance.now();
        },
        startShift() {
          self.startShift();
        }
      };
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new FactDeskGame();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      void boot();
    });
  } else {
    void boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvYmFja2Ryb3BDYW52YXMudHMiLCAiLi4vc3JjL2Nhc2VzLnRzIiwgIi4uL3NyYy9jaGFydFJlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9uZXdzcm9vbS5tcDMnLFxuICBwYXBlcjogJ2Fzc2V0cy9hdWRpby9zZnhfcGFwZXIud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgdG9nZ2xlOiAnYXNzZXRzL2F1ZGlvL3NmeF90b2dnbGUud2F2JyxcbiAgY29ycmVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfY29ycmVjdC53YXYnLFxuICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgZGVhZGxpbmU6ICdhc3NldHMvYXVkaW8vc2Z4X2RlYWRsaW5lLndhdicsXG4gIHByZXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9wcmVzcy53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIERlc2tBdWRpbyB7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWFuYWdlciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZmFjdF9kZXNrX2F1ZGl0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMubWFuYWdlclxuICAgICAgICAubG9hZChUUkFDS1MpXG4gICAgICAgIC50aGVuKCgpID0+IHtcbiAgICAgICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjgsIGZhZGVNczogNjAwIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAvLyBBdWRpbyBsb2FkIGZhaWx1cmUgc2hvdWxkIG5ldmVyIGJsb2NrIGdhbWVwbGF5XG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA1MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoXG4gICAga2V5OiAncGFwZXInIHwgJ3N0YW1wJyB8ICd0aWNrJyB8ICd0b2dnbGUnIHwgJ2NvcnJlY3QnIHwgJ2Vycm9yJyB8ICdkZWFkbGluZScgfCAncHJlc3MnLFxuICAgIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyOyBtaW5HYXBNcz86IG51bWJlciB9XG4gICk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgIi8qKlxuICogU3VidGxlIGFuaW1hdGVkIGVkaXRvcmlhbCBkZXNrIGJhY2tkcm9wIGNhbnZhcyByZW5kZXJlZCBiZWhpbmQgdGhlIHRpdGxlIHNjcmVlbi5cbiAqIEJsZW5kcyB0aGUgaWxsdXN0cmF0ZWQgbmV3c3Jvb20gZGVzayBhcnR3b3JrIHdpdGggY3Jpc3AgYW5pbWF0ZWQgcHJpbnQgZ3JpZGxpbmVzLFxuICogcmVnaXN0cmF0aW9uIG1hcmtzLCBhbmQgYSBnZW50bHkgc2Nyb2xsaW5nIGRhdGEgdGlja2VyIGN1cnZlLlxuICovXG5leHBvcnQgY2xhc3MgQmFja2Ryb3BDYW52YXMge1xuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaW1nOiBIVE1MSW1hZ2VFbGVtZW50O1xuICBwcml2YXRlIGltZ0xvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHdpZHRoID0gMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjb250ZXh0IGZvciBiYWNrZHJvcCBjYW52YXMnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG5cbiAgICB0aGlzLmltZyA9IG5ldyBJbWFnZSgpO1xuICAgIHRoaXMuaW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuaW1nTG9hZGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfTtcbiAgICB0aGlzLmltZy5zcmMgPSAnYXNzZXRzL2VkaXRvcmlhbF9kZXNrX2JnLmpwZyc7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIGRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG4gICAgaWYgKHcgPD0gMCB8fCBoIDw9IDApIHJldHVybjtcblxuICAgIC8vIFdhcm0gbmV3c3ByaW50IGJhc2VcbiAgICBjdHguZmlsbFN0eWxlID0gJyNmNWYwZTYnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIERyYXcgY292ZXItZml0dGVkIGVkaXRvcmlhbCBkZXNrIGFydCBzb2Z0bHkgYmxlbmRlZCBpbnRvIHBhcGVyXG4gICAgaWYgKHRoaXMuaW1nTG9hZGVkICYmIHRoaXMuaW1nLm5hdHVyYWxXaWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IGltZ0FzcGVjdCA9IHRoaXMuaW1nLm5hdHVyYWxXaWR0aCAvIHRoaXMuaW1nLm5hdHVyYWxIZWlnaHQ7XG4gICAgICBjb25zdCB2aWV3QXNwZWN0ID0gdyAvIGg7XG4gICAgICBsZXQgZHJhd1cgPSB3O1xuICAgICAgbGV0IGRyYXdIID0gaDtcbiAgICAgIGxldCBveCA9IDA7XG4gICAgICBsZXQgb3kgPSAwO1xuICAgICAgaWYgKHZpZXdBc3BlY3QgPiBpbWdBc3BlY3QpIHtcbiAgICAgICAgZHJhd0ggPSB3IC8gaW1nQXNwZWN0O1xuICAgICAgICBveSA9IChoIC0gZHJhd0gpICogMC41O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZHJhd1cgPSBoICogaW1nQXNwZWN0O1xuICAgICAgICBveCA9ICh3IC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IDAuNTI7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuaW1nLCBveCwgb3ksIGRyYXdXLCBkcmF3SCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFNvZnQgZWRpdG9yaWFsIGNyZWFtIHZpZ25ldHRlIHNvIHRpdGxlIHR5cG9ncmFwaHkgaGFzIGVmZm9ydGxlc3MgY29udHJhc3RcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdyAqIDAuNSxcbiAgICAgIGggKiAwLjUsXG4gICAgICBNYXRoLm1pbih3LCBoKSAqIDAuMTQsXG4gICAgICB3ICogMC41LFxuICAgICAgaCAqIDAuNSxcbiAgICAgIE1hdGgubWF4KHcsIGgpICogMC43MlxuICAgICk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQ4LCAyNDQsIDIzNiwgMC44OCknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjYyLCAncmdiYSgyNDUsIDI0MCwgMjMwLCAwLjcyKScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDIyOSwgMjIxLCAyMDYsIDAuNTUpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIGVkaXRvcmlhbCBkcmFmdGluZyBncmlkbGluZXNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDMwLCA0MSwgNTksIDAuMDU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgY29uc3Qgc3RlcCA9IDQ4O1xuICAgIGNvbnN0IHNoaWZ0WCA9ICh0aGlzLmVsYXBzZWQgKiA2KSAlIHN0ZXA7XG4gICAgZm9yIChsZXQgeCA9IC1zdGVwICsgc2hpZnRYOyB4IDwgdyArIHN0ZXA7IHggKz0gc3RlcCkge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4Lm1vdmVUbyh4LCAwKTtcbiAgICAgIGN0eC5saW5lVG8oeCwgaCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDwgaDsgeSArPSBzdGVwKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKDAsIHkpO1xuICAgICAgY3R4LmxpbmVUbyh3LCB5KTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICB9XG5cbiAgICAvLyBBbmltYXRlZCBlZGl0b3JpYWwgc3BhcmtsaW5lIGFsb25nIGJvdHRvbSBtYXJnaW5cbiAgICBjb25zdCBiYXNlWSA9IGggKiAwLjg0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDEyKSB7XG4gICAgICBjb25zdCB3YXZlID1cbiAgICAgICAgTWF0aC5zaW4oeCAqIDAuMDEyICsgdGhpcy5lbGFwc2VkICogMC45KSAqIDE2ICtcbiAgICAgICAgTWF0aC5jb3MoeCAqIDAuMDI5IC0gdGhpcy5lbGFwc2VkICogMC41NSkgKiA5O1xuICAgICAgY29uc3QgeSA9IGJhc2VZICsgd2F2ZTtcbiAgICAgIGlmICh4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyOSwgMTA3LCAxMDksIDAuMTgpJztcbiAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFNlY29uZGFyeSBjb3JhbCBjb21wYXJpc29uIHRyZW5kbGluZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDZdKTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8PSB3OyB4ICs9IDE0KSB7XG4gICAgICBjb25zdCB3YXZlID1cbiAgICAgICAgTWF0aC5jb3MoeCAqIDAuMDExIC0gdGhpcy5lbGFwc2VkICogMC42NSkgKiAxNCArXG4gICAgICAgIE1hdGguc2luKHggKiAwLjAyMyArIHRoaXMuZWxhcHNlZCAqIDAuNCkgKiA3O1xuICAgICAgY29uc3QgeSA9IGJhc2VZIC0gMjIgKyB3YXZlO1xuICAgICAgaWYgKHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfVxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDIwOSwgNzMsIDU5LCAwLjE2KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgY3R4LnN0cm9rZSgpO1xuICAgIGN0eC5zZXRMaW5lRGFzaChbXSk7XG5cbiAgICAvLyBQcmludCByZWdpc3RyYXRpb24gY3JvcCBtYXJrcyBpbiBjb3JuZXJzXG4gICAgY29uc3QgbSA9IDIwO1xuICAgIGNvbnN0IGxlbiA9IDE0O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI2LCAyNiwgMjYsIDAuMjUpJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjb25zdCBjb3JuZXJzOiBBcnJheTxbbnVtYmVyLCBudW1iZXIsIG51bWJlciwgbnVtYmVyXT4gPSBbXG4gICAgICBbbSwgbSwgMSwgMV0sXG4gICAgICBbdyAtIG0sIG0sIC0xLCAxXSxcbiAgICAgIFttLCBoIC0gbSwgMSwgLTFdLFxuICAgICAgW3cgLSBtLCBoIC0gbSwgLTEsIC0xXSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgW2N4LCBjeSwgZHgsIGR5XSBvZiBjb3JuZXJzKSB7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKGN4LCBjeSArIGR5ICogbGVuKTtcbiAgICAgIGN0eC5saW5lVG8oY3gsIGN5KTtcbiAgICAgIGN0eC5saW5lVG8oY3ggKyBkeCAqIGxlbiwgY3kpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBdWRpdENhc2UgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEFVRElUX0NBU0VTOiBBdWRpdENhc2VbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZS10cnVuY2F0ZWQtYXhpcycsXG4gICAgaXNzdWVOdW1iZXI6ICdQUk9PRiAwMScsXG4gICAgZGVza1NlY3Rpb246ICdDSVZJQyBERVNLIFx1MDBCNyBFRFVDQVRJT04nLFxuICAgIGhlYWRsaW5lOiAnV2Vla2VuZCBIb3VycyBEcml2ZSBNb2Rlc3QgTGlicmFyeSBHYWluc1x1MjAxNE9yIGEgU3VyZ2U/JyxcbiAgICBieWxpbmU6ICdCeSBNLiBBbHZhcmV6IFx1MDBCNyBNZXRybyBEZXNrJyxcbiAgICBsZWFkQ29udGV4dDpcbiAgICAgICdGb3VyIG5laWdoYm9yaG9vZCBicmFuY2hlcyBwaWxvdGVkIFN1bmRheSBhZnRlcm5vb24gaG91cnMgbGFzdCBxdWFydGVyIHRvIGdpdmUgbWlkZGxlLXNjaG9vbCBzdHVkZW50cyBleHRyYSBzdHVkeSBhY2Nlc3MuJyxcbiAgICBjbGFpbXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdBJyxcbiAgICAgICAgbGFiZWw6ICdBJyxcbiAgICAgICAgdGV4dDogJ0ZvdXIgbmVpZ2hib3Job29kIGJyYW5jaGVzIHRlc3RlZCBTdW5kYXkgaG91cnMgZHVyaW5nIHRoZSBzcHJpbmcgcXVhcnRlci4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdCJyxcbiAgICAgICAgbGFiZWw6ICdCJyxcbiAgICAgICAgdGV4dDogJ0NoZWNrb3V0cyBhdCBPYWtyaWRnZSBzdXJnZWQgbmVhcmx5IGZvdXIgdGltZXMgaGlnaGVyIHRoYW4gbGFzdCB3aW50ZXIsIGFzIHRoZSBiYXIgY2hhcnQgZHJhbWF0aWNhbGx5IHNob3dzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0MnLFxuICAgICAgICBsYWJlbDogJ0MnLFxuICAgICAgICB0ZXh0OiAnQnJhbmNoIGxpYnJhcmlhbnMgcmVwb3J0ZWQgdGhhdCBTdW5kYXkgYWZ0ZXJub29ucyBkcmV3IHRoZSBsYXJnZXN0IHNoYXJlIG9mIHN0dWRlbnQgc3R1ZHkgZ3JvdXBzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdCJyxcbiAgICBtZWRpdW1Qcm9tcHQ6ICdXaGljaCBtZWRpdW0gYmVzdCBleHBsYWlucyBXSFkgU3VuZGF5IGFmdGVybm9vbnMgZHJldyBtb3JlIHZpc2l0b3JzPycsXG4gICAgY29ycmVjdE1lZGl1bTogJ3RleHQnLFxuICAgIGZsYXdUYWc6ICdUcnVuY2F0ZWQgWS1BeGlzJyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnQ2xhaW0gQiBpcyBjb250cmFkaWN0ZWQgYnkgdGhlIHRydWUgbnVtYmVycyEgVGhlIFktYXhpcyBzdGFydHMgYXQgODAwIGluc3RlYWQgb2YgMCwgbWFraW5nIDk2MCBsb29rIDRcdTAwRDcgdGFsbGVyIHRoYW4gODQwLiBJbiByZWFsaXR5LCBjaGVja291dHMgcm9zZSBieSArMTIwIGJvb2tzICgrMTQuMyUpLCBub3QgNFx1MDBENy4nLFxuICAgIG1lZGl1bUV4cGxhbmF0aW9uOlxuICAgICAgJ0FydGljbGUgVGV4dCBpcyBiZXN0IGhlcmU6IHRoZSBiYXIgY2hhcnQgb25seSBzaG93cyB0b3RhbCBjaGVja291dCBjb3VudHMsIHdoaWxlIHRoZSB3cml0dGVuIHByb3NlIGV4cGxhaW5zIHRoZSByZWFzb24gYmVoaW5kIHRoZSBTdW5kYXkgaW5jcmVhc2UgKHN0dWRlbnQgc3R1ZHkgZ3JvdXBzKS4nLFxuICAgIGdyYXBoaWM6IHtcbiAgICAgIGtpbmQ6ICdiYXInLFxuICAgICAgdGl0bGU6ICdPYWtyaWRnZSBCcmFuY2ggUXVhcnRlcmx5IENoZWNrb3V0cycsXG4gICAgICBzdWJ0aXRsZTogJ1RvdGFsIGJvb2tzIGJvcnJvd2VkIHBlciBxdWFydGVyIChIb3ZlciBvciB0YXAgYmFycyBmb3IgaGlkZGVuIG1hdGgpJyxcbiAgICAgIHlBeGlzTGFiZWw6ICdCb29rcyBCb3Jyb3dlZCcsXG4gICAgICB0cnVuY2F0ZWRNaW46IDgwMCxcbiAgICAgIHRydWVNaW46IDAsXG4gICAgICBtYXhWYWw6IDEwMDAsXG4gICAgICB0b29sMUxhYmVsOiAnVG9nZ2xlIDAtQmFzZWxpbmUnLFxuICAgICAgdG9vbDJMYWJlbDogJ1Nob3cgRXhhY3QgTWF0aCcsXG4gICAgICBkYXRhOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ0ZhbGwnLFxuICAgICAgICAgIHZhbHVlOiA4MzAsXG4gICAgICAgICAgZGlzcGxheVZhbHVlOiAnODMwJyxcbiAgICAgICAgICBtYXRoTm90ZTogJ0Jhc2VsaW5lIHF1YXJ0ZXI6IDgzMCBib29rcycsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1dpbnRlcicsXG4gICAgICAgICAgdmFsdWU6IDg0MCxcbiAgICAgICAgICBkaXNwbGF5VmFsdWU6ICc4NDAnLFxuICAgICAgICAgIG1hdGhOb3RlOiAnUHJlLXBpbG90IHdpbnRlcjogODQwIGJvb2tzJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnRWFybHkgU3ByJyxcbiAgICAgICAgICB2YWx1ZTogOTA1LFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJzkwNScsXG4gICAgICAgICAgbWF0aE5vdGU6ICcrNjUgdnMgV2ludGVyICgrNy43JSknLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdTcHJpbmcnLFxuICAgICAgICAgIHZhbHVlOiA5NjAsXG4gICAgICAgICAgZGlzcGxheVZhbHVlOiAnOTYwJyxcbiAgICAgICAgICBtYXRoTm90ZTogJysxMjAgdnMgV2ludGVyICgrMTQuMyUgXHUyMDE0IE5PVCA0XHUwMEQ3ISknLFxuICAgICAgICAgIGhpZ2hsaWdodDogdHJ1ZSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS1zd2FwcGVkLW1hcCcsXG4gICAgaXNzdWVOdW1iZXI6ICdQUk9PRiAwMicsXG4gICAgZGVza1NlY3Rpb246ICdDTElNQVRFICYgRU5FUkdZJyxcbiAgICBoZWFkbGluZTogJ0NpdHl3aWRlIFNvbGFyIFJvb2Z0b3AgUGVybWl0cyBDbGltYiBBY3Jvc3MgRml2ZSBEaXN0cmljdHMnLFxuICAgIGJ5bGluZTogJ0J5IEQuIE9rYWZvciBcdTAwQjcgVXJiYW4gSW5mcmFzdHJ1Y3R1cmUnLFxuICAgIGxlYWRDb250ZXh0OlxuICAgICAgJ05ldyBtdW5pY2lwYWwgcmViYXRlcyBlbmNvdXJhZ2VkIGhvbWVvd25lcnMgYWNyb3NzIGFsbCBmaXZlIGNpdHkgZGlzdHJpY3RzIHRvIGluc3RhbGwgcm9vZnRvcCBzb2xhciBhcnJheXMgdGhpcyB5ZWFyLicsXG4gICAgY2xhaW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnQScsXG4gICAgICAgIGxhYmVsOiAnQScsXG4gICAgICAgIHRleHQ6ICdSZXNpZGVudGlhbCBzb2xhciBwZXJtaXRzIGluY3JlYXNlZCBpbiBldmVyeSBjaXR5IGRpc3RyaWN0IGNvbXBhcmVkIHdpdGggdGhlIHByZXZpb3VzIHllYXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnQicsXG4gICAgICAgIGxhYmVsOiAnQicsXG4gICAgICAgIHRleHQ6ICdOb3J0aHNpZGUgbGVhZHMgdGhlIGVudGlyZSBjaXR5IHdpdGggNDIlIG9mIGVsaWdpYmxlIGhvbWVzIG5vdyBydW5uaW5nIHJvb2Z0b3Agc29sYXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnQycsXG4gICAgICAgIGxhYmVsOiAnQycsXG4gICAgICAgIHRleHQ6ICdDaXR5IHJlYmF0ZXMgY292ZXJlZCB1cCB0byAyNSUgb2YgaW5zdGFsbGF0aW9uIGNvc3RzIGZvciBxdWFsaWZ5aW5nIGhvdXNlaG9sZHMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0VmVyZGljdDogJ0InLFxuICAgIG1lZGl1bVByb21wdDogJ1doaWNoIG1lZGl1bSBjb21tdW5pY2F0ZXMgV0hFUkUgc29sYXIgYWRvcHRpb24gaXMgY29uY2VudHJhdGVkIGFjcm9zcyBkaXN0cmljdHMgYmVzdD8nLFxuICAgIGNvcnJlY3RNZWRpdW06ICdncmFwaGljJyxcbiAgICBmbGF3VGFnOiAnU3dhcHBlZCBNYXAgTGVnZW5kJyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnQ2xhaW0gQiBjb250cmFkaWN0cyB0aGUgcmVhbCBkaXN0cmljdCBkYXRhc2V0ISBUaGUgbWFwIHNoYWRlZCBOb3J0aHNpZGUgaW4gdGhlIGRhcmtlc3QgdGVhbCwgYnV0IHRoZSBjb2xvciBsZWdlbmQgd2FzIGludmVydGVkXHUyMDE0Tm9ydGhzaWRlIGlzIG9ubHkgYXQgMTQlLCB3aGlsZSBTb3V0aHBvcnQgYWN0dWFsbHkgbGVhZHMgYXQgNDIlLicsXG4gICAgbWVkaXVtRXhwbGFuYXRpb246XG4gICAgICAnQ2hhcnQgLyBNYXAgaXMgYmVzdCBoZXJlOiBvbmNlIHRoZSBjb2xvciByYW1wIG1hdGNoZXMgdGhlIGRhdGEsIGEgY2hvcm9wbGV0aCBtYXAgbGV0cyByZWFkZXJzIGNvbXBhcmUgZ2VvZ3JhcGhpYyBjbHVzdGVycyBhY3Jvc3MgZGlzdHJpY3RzIGF0IGEgZ2xhbmNlLicsXG4gICAgZ3JhcGhpYzoge1xuICAgICAga2luZDogJ21hcCcsXG4gICAgICB0aXRsZTogJ1NvbGFyIFJvb2Z0b3AgQWRvcHRpb24gYnkgQ2l0eSBEaXN0cmljdCcsXG4gICAgICBzdWJ0aXRsZTogJ1NoYXJlIG9mIGVsaWdpYmxlIGhvbWVzIHdpdGggc29sYXIgcGVybWl0cyAoSW5zcGVjdCByZWdpb25zICYgbGVnZW5kKScsXG4gICAgICBsZWdlbmRUaXRsZTogJ0Fkb3B0aW9uIFJhdGUnLFxuICAgICAgbGVnZW5kQnVja2V0czogWyc8IDE1JScsICcxNVx1MjAxMzIyJScsICcyM1x1MjAxMzMwJScsICczMVx1MjAxMzM4JScsICczOSUrJ10sXG4gICAgICBwYWxldHRlOiBbJyNlOWVjZTYnLCAnI2I3ZDRjZScsICcjNmZhOGExJywgJyMyZjdhNzgnLCAnIzE1NGM0ZSddLFxuICAgICAgdG9vbDFMYWJlbDogJ1ZlcmlmeSBNYXAgTGVnZW5kJyxcbiAgICAgIHRvb2wyTGFiZWw6ICdQaW4gUmVnaW9uIERhdGEnLFxuICAgICAgZGlzdHJpY3RzOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ25vcnRoc2lkZScsXG4gICAgICAgICAgbmFtZTogJ05vcnRoc2lkZScsXG4gICAgICAgICAgcG9pbnRzOiBbXG4gICAgICAgICAgICBbMC4xNCwgMC4xXSxcbiAgICAgICAgICAgIFswLjU2LCAwLjA4XSxcbiAgICAgICAgICAgIFswLjY0LCAwLjM0XSxcbiAgICAgICAgICAgIFswLjI0LCAwLjM2XSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIGNlbnRlcjogWzAuMzksIDAuMjJdLFxuICAgICAgICAgIGFjdHVhbFZhbHVlOiAxNCxcbiAgICAgICAgICBzaG93bkxldmVsOiA0LCAvLyBNaXNsYWJlbGVkIGRhcmtlc3QhXG4gICAgICAgICAgdHJ1ZUxldmVsOiAwLFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJzE0JScsXG4gICAgICAgICAgbWF0aE5vdGU6ICdBY3R1YWw6IDE0JSAoTG93ZXN0ISBMZWdlbmQgY29sb3Igc3dhcHBlZCknLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICd3ZXN0YnJvb2snLFxuICAgICAgICAgIG5hbWU6ICdXZXN0YnJvb2snLFxuICAgICAgICAgIHBvaW50czogW1xuICAgICAgICAgICAgWzAuMDgsIDAuMzZdLFxuICAgICAgICAgICAgWzAuMzQsIDAuMzddLFxuICAgICAgICAgICAgWzAuMzYsIDAuNjhdLFxuICAgICAgICAgICAgWzAuMTEsIDAuNjZdLFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY2VudGVyOiBbMC4yMiwgMC41Ml0sXG4gICAgICAgICAgYWN0dWFsVmFsdWU6IDI2LFxuICAgICAgICAgIHNob3duTGV2ZWw6IDIsXG4gICAgICAgICAgdHJ1ZUxldmVsOiAyLFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJzI2JScsXG4gICAgICAgICAgbWF0aE5vdGU6ICdBY3R1YWw6IDI2JSAoTWlkLXRpZXIgYWRvcHRpb24pJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnbWlkdG93bicsXG4gICAgICAgICAgbmFtZTogJ01pZHRvd24nLFxuICAgICAgICAgIHBvaW50czogW1xuICAgICAgICAgICAgWzAuMzUsIDAuMzZdLFxuICAgICAgICAgICAgWzAuNjYsIDAuMzVdLFxuICAgICAgICAgICAgWzAuNjgsIDAuNjRdLFxuICAgICAgICAgICAgWzAuMzcsIDAuNjVdLFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY2VudGVyOiBbMC41MSwgMC41XSxcbiAgICAgICAgICBhY3R1YWxWYWx1ZTogMzMsXG4gICAgICAgICAgc2hvd25MZXZlbDogMSwgLy8gU3dhcHBlZCFcbiAgICAgICAgICB0cnVlTGV2ZWw6IDMsXG4gICAgICAgICAgZGlzcGxheVZhbHVlOiAnMzMlJyxcbiAgICAgICAgICBtYXRoTm90ZTogJ0FjdHVhbDogMzMlICgybmQgaGlnaGVzdCBkaXN0cmljdCknLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdlYXN0YmF5JyxcbiAgICAgICAgICBuYW1lOiAnRWFzdGJheScsXG4gICAgICAgICAgcG9pbnRzOiBbXG4gICAgICAgICAgICBbMC42NSwgMC4xNF0sXG4gICAgICAgICAgICBbMC45MiwgMC4yXSxcbiAgICAgICAgICAgIFswLjksIDAuNjRdLFxuICAgICAgICAgICAgWzAuNjgsIDAuNjJdLFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY2VudGVyOiBbMC43OSwgMC40XSxcbiAgICAgICAgICBhY3R1YWxWYWx1ZTogMjAsXG4gICAgICAgICAgc2hvd25MZXZlbDogMywgLy8gU3dhcHBlZCFcbiAgICAgICAgICB0cnVlTGV2ZWw6IDEsXG4gICAgICAgICAgZGlzcGxheVZhbHVlOiAnMjAlJyxcbiAgICAgICAgICBtYXRoTm90ZTogJ0FjdHVhbDogMjAlIChTaGFkZWQgdG9vIGRhcmspJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGlkOiAnc291dGhwb3J0JyxcbiAgICAgICAgICBuYW1lOiAnU291dGhwb3J0JyxcbiAgICAgICAgICBwb2ludHM6IFtcbiAgICAgICAgICAgIFswLjE4LCAwLjY4XSxcbiAgICAgICAgICAgIFswLjg0LCAwLjY2XSxcbiAgICAgICAgICAgIFswLjc4LCAwLjkxXSxcbiAgICAgICAgICAgIFswLjI0LCAwLjldLFxuICAgICAgICAgIF0sXG4gICAgICAgICAgY2VudGVyOiBbMC41MSwgMC43OV0sXG4gICAgICAgICAgYWN0dWFsVmFsdWU6IDQyLFxuICAgICAgICAgIHNob3duTGV2ZWw6IDAsIC8vIE1pc2xhYmVsZWQgbGlnaHRlc3QhXG4gICAgICAgICAgdHJ1ZUxldmVsOiA0LFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJzQyJScsXG4gICAgICAgICAgbWF0aE5vdGU6ICdBY3R1YWw6IDQyJSAoVHJ1ZSAjMSBsZWFkZXIhKScsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2UtY2hlcnJ5LXBpY2tlZCcsXG4gICAgaXNzdWVOdW1iZXI6ICdQUk9PRiAwMycsXG4gICAgZGVza1NlY3Rpb246ICdFTlZJUk9OTUVOVCBcdTAwQjcgV0FURVInLFxuICAgIGhlYWRsaW5lOiAnQ2VkYXIgQmFzaW4gUmVzZXJ2b2lyIEZhY2VzIFNlYXNvbmFsIERpcCBvciBGdWxsLVllYXIgQ29sbGFwc2U/JyxcbiAgICBieWxpbmU6ICdCeSBSLiBTYXRvIFx1MDBCNyBTY2llbmNlIERlc2snLFxuICAgIGxlYWRDb250ZXh0OlxuICAgICAgJ1N0YXRlIGh5ZHJvbG9naXN0cyByZWNvcmRlZCB3YXRlciBkZXB0aCBhdCBDZWRhciBCYXNpbiBHYXVnZSBvbiB0aGUgZmlyc3Qgb2YgZWFjaCBtb250aCB0aHJvdWdob3V0IDIwMjUuJyxcbiAgICBjbGFpbXM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdBJyxcbiAgICAgICAgbGFiZWw6ICdBJyxcbiAgICAgICAgdGV4dDogJ0h5ZHJvbG9naXN0cyBsb2dnZWQgcmVzZXJ2b2lyIGRlcHRoIGV2ZXJ5IG1vbnRoIGFjcm9zcyB0aGUgMjAyNSBjYWxlbmRhciB5ZWFyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0InLFxuICAgICAgICBsYWJlbDogJ0InLFxuICAgICAgICB0ZXh0OiAnQ2VkYXIgQmFzaW4gc3VmZmVyZWQgYSByZWxlbnRsZXNzLCB5ZWFyLWxvbmcgY29sbGFwc2Ugd2l0aCBubyByZWNvdmVyeSBpbiBzaWdodC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdDJyxcbiAgICAgICAgbGFiZWw6ICdDJyxcbiAgICAgICAgdGV4dDogJ0V2ZW4gYXQgaXRzIHN1bW1lciBsb3csIGRlcHRoIHN0YXllZCBhYm92ZSB0aGUgNjAtZm9vdCBtdW5pY2lwYWwgZHJvdWdodCB0cmlnZ2VyLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdCJyxcbiAgICBtZWRpdW1Qcm9tcHQ6ICdUbyBldmFsdWF0ZSBib3RoIHRoZSBzZWFzb25hbCB3YXRlciBjdXJ2ZSBBTkQgdGhlIDYwLWZ0IGRyb3VnaHQgcG9saWN5IHJ1bGUsIHdoaWNoIG1lZGl1bSBpcyBuZWVkZWQ/JyxcbiAgICBjb3JyZWN0TWVkaXVtOiAnYm90aCcsXG4gICAgZmxhd1RhZzogJ0NoZXJyeS1QaWNrZWQgV2luZG93JyxcbiAgICB2ZXJkaWN0RXhwbGFuYXRpb246XG4gICAgICAnQ2xhaW0gQiByZWxpZXMgb24gYSBjaGVycnktcGlja2VkIDQtbW9udGggc2xpY2UgKE1heVx1MjAxM0F1ZykhIEV4cGFuZGluZyB0aGUgZnVsbCAxMi1tb250aCB0aW1lZnJhbWUgc2hvd3MgYXV0dW1uIGFuZCB3aW50ZXIgcmFpbnMgcmVmaWxsZWQgdGhlIGJhc2luIGJhY2sgdG8gODMgZnRcdTIwMTRhIG5vcm1hbCBzZWFzb25hbCBjeWNsZS4nLFxuICAgIG1lZGl1bUV4cGxhbmF0aW9uOlxuICAgICAgJ0JvdGggTmVlZGVkOiB0aGUgZnVsbC15ZWFyIGxpbmUgZ3JhcGggcmV2ZWFscyB0aGUgc2Vhc29uYWwgcmVjb3ZlcnkgcGF0dGVybiwgd2hpbGUgdGhlIGFydGljbGUgZXhwbGFpbnMgd2hhdCB0aGUgNjAtZm9vdCBtdW5pY2lwYWwgZHJvdWdodCB0cmlnZ2VyIG1lYW5zIGZvciByZXNpZGVudHMuJyxcbiAgICBncmFwaGljOiB7XG4gICAgICBraW5kOiAnbGluZScsXG4gICAgICB0aXRsZTogJ0NlZGFyIEJhc2luIFJlc2Vydm9pciBEZXB0aCAoMjAyNSknLFxuICAgICAgc3VidGl0bGU6ICdGZWV0IGFib3ZlIGdhdWdlIGZsb29yIChVc2UgdG9vbHMgdG8gaW5zcGVjdCBmdWxsIHRpbWVmcmFtZSknLFxuICAgICAgeUF4aXNMYWJlbDogJ0RlcHRoIChmdCknLFxuICAgICAgdW5pdFN1ZmZpeDogJyBmdCcsXG4gICAgICBtaW5WYWw6IDU1LFxuICAgICAgbWF4VmFsOiA5MCxcbiAgICAgIHRocmVzaG9sZFZhbHVlOiA2MCxcbiAgICAgIHRocmVzaG9sZExhYmVsOiAnNjAgZnQgRHJvdWdodCBUcmlnZ2VyJyxcbiAgICAgIHRvb2wxTGFiZWw6ICdFeHBhbmQgRnVsbCBZZWFyJyxcbiAgICAgIHRvb2wyTGFiZWw6ICdTaG93IEV4YWN0IE1hdGgnLFxuICAgICAgZGF0YTogW1xuICAgICAgICB7IGxhYmVsOiAnSmFuJywgdmFsdWU6IDgyLCBkaXNwbGF5VmFsdWU6ICc4MiBmdCcsIG1hdGhOb3RlOiAnV2ludGVyIHBlYWs6IDgyIGZ0JywgaW5DaGVycnlQaWNrZWRXaW5kb3c6IGZhbHNlIH0sXG4gICAgICAgIHsgbGFiZWw6ICdGZWInLCB2YWx1ZTogODQsIGRpc3BsYXlWYWx1ZTogJzg0IGZ0JywgbWF0aE5vdGU6ICdTbm93cGFjayBpbmZsb3c6IDg0IGZ0JywgaW5DaGVycnlQaWNrZWRXaW5kb3c6IGZhbHNlIH0sXG4gICAgICAgIHsgbGFiZWw6ICdNYXInLCB2YWx1ZTogODUsIGRpc3BsYXlWYWx1ZTogJzg1IGZ0JywgbWF0aE5vdGU6ICdTcHJpbmcgaGlnaDogODUgZnQnLCBpbkNoZXJyeVBpY2tlZFdpbmRvdzogZmFsc2UgfSxcbiAgICAgICAgeyBsYWJlbDogJ0FwcicsIHZhbHVlOiA4MywgZGlzcGxheVZhbHVlOiAnODMgZnQnLCBtYXRoTm90ZTogJ1NwcmluZyBzdGVhZHk6IDgzIGZ0JywgaW5DaGVycnlQaWNrZWRXaW5kb3c6IGZhbHNlIH0sXG4gICAgICAgIHsgbGFiZWw6ICdNYXknLCB2YWx1ZTogODAsIGRpc3BsYXlWYWx1ZTogJzgwIGZ0JywgbWF0aE5vdGU6ICdDaGVycnktcGljayBzdGFydDogODAgZnQnLCBpbkNoZXJyeVBpY2tlZFdpbmRvdzogdHJ1ZSB9LFxuICAgICAgICB7IGxhYmVsOiAnSnVuJywgdmFsdWU6IDc1LCBkaXNwbGF5VmFsdWU6ICc3NSBmdCcsIG1hdGhOb3RlOiAnU3VtbWVyIGRyYXc6IDc1IGZ0JywgaW5DaGVycnlQaWNrZWRXaW5kb3c6IHRydWUgfSxcbiAgICAgICAgeyBsYWJlbDogJ0p1bCcsIHZhbHVlOiA3MCwgZGlzcGxheVZhbHVlOiAnNzAgZnQnLCBtYXRoTm90ZTogJ0RyeSBzcGVsbDogNzAgZnQnLCBpbkNoZXJyeVBpY2tlZFdpbmRvdzogdHJ1ZSB9LFxuICAgICAgICB7IGxhYmVsOiAnQXVnJywgdmFsdWU6IDY2LCBkaXNwbGF5VmFsdWU6ICc2NiBmdCcsIG1hdGhOb3RlOiAnU3VtbWVyIGxvdzogNjYgZnQgKHN0aWxsID4gNjAgZnQpJywgaW5DaGVycnlQaWNrZWRXaW5kb3c6IHRydWUgfSxcbiAgICAgICAgeyBsYWJlbDogJ1NlcCcsIHZhbHVlOiA3MSwgZGlzcGxheVZhbHVlOiAnNzEgZnQnLCBtYXRoTm90ZTogJ0Vhcmx5IHJhaW5zOiArNSBmdCByZWNvdmVyeScsIGluQ2hlcnJ5UGlja2VkV2luZG93OiBmYWxzZSB9LFxuICAgICAgICB7IGxhYmVsOiAnT2N0JywgdmFsdWU6IDc2LCBkaXNwbGF5VmFsdWU6ICc3NiBmdCcsIG1hdGhOb3RlOiAnQXV0dW1uIHJlZmlsbDogNzYgZnQnLCBpbkNoZXJyeVBpY2tlZFdpbmRvdzogZmFsc2UgfSxcbiAgICAgICAgeyBsYWJlbDogJ05vdicsIHZhbHVlOiA4MCwgZGlzcGxheVZhbHVlOiAnODAgZnQnLCBtYXRoTm90ZTogJ05lYXIgbm9ybWFsOiA4MCBmdCcsIGluQ2hlcnJ5UGlja2VkV2luZG93OiBmYWxzZSB9LFxuICAgICAgICB7IGxhYmVsOiAnRGVjJywgdmFsdWU6IDgzLCBkaXNwbGF5VmFsdWU6ICc4MyBmdCcsIG1hdGhOb3RlOiAnRnVsbCByZWNvdmVyeTogODMgZnQgKCsxIGZ0IHZzIEphbiknLCBpbkNoZXJyeVBpY2tlZFdpbmRvdzogZmFsc2UgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS1hbGlnbmVkLWNsZWFuJyxcbiAgICBpc3N1ZU51bWJlcjogJ1BST09GIDA0JyxcbiAgICBkZXNrU2VjdGlvbjogJ1RSQU5TSVQgXHUwMEI3IE1FVFJPJyxcbiAgICBoZWFkbGluZTogJ0ZyZWUgU3R1ZGVudCBSYWlsIFBhc3NlcyBMaWZ0IFdlZWtkYXkgUmlkZXJzaGlwIDMwJScsXG4gICAgYnlsaW5lOiAnQnkgSy4gTWVuc2FoIFx1MDBCNyBUcmFuc2l0IEJlYXQnLFxuICAgIGxlYWRDb250ZXh0OlxuICAgICAgJ01ldHJvIFJhaWwgaW50cm9kdWNlZCBmYXJlLWZyZWUgeW91dGggY2FyZHMgaW4gU2VwdGVtYmVyIGFjcm9zcyB0aHJlZSBjb21tdXRlciBsaW5lcyBzZXJ2aW5nIGxvY2FsIG1pZGRsZSBhbmQgaGlnaCBzY2hvb2xzLicsXG4gICAgY2xhaW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnQScsXG4gICAgICAgIGxhYmVsOiAnQScsXG4gICAgICAgIHRleHQ6ICdGYXJlLWZyZWUgc3R1ZGVudCBwYXNzZXMgcm9sbGVkIG91dCBpbiBTZXB0ZW1iZXIgYWNyb3NzIHRocmVlIG1ldHJvIGxpbmVzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ0InLFxuICAgICAgICBsYWJlbDogJ0InLFxuICAgICAgICB0ZXh0OiAnQXZlcmFnZSB3ZWVrZGF5IHN0dWRlbnQgdHJpcHMgcm9zZSAzMCUsIGNsaW1iaW5nIGZyb20gNCwwMDAgaW4gQXVndXN0IHRvIDUsMjAwIGluIE9jdG9iZXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnQycsXG4gICAgICAgIGxhYmVsOiAnQycsXG4gICAgICAgIHRleHQ6ICdNb3JuaW5nIHNjaG9vbC1iZWxsIHRyYWlucyBhY2NvdW50ZWQgZm9yIHRoZSBiaWdnZXN0IGp1bXAgaW4gbmV3IHN0dWRlbnQgYm9hcmRpbmdzLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgY29ycmVjdFZlcmRpY3Q6ICdhbGlnbmVkJyxcbiAgICBtZWRpdW1Qcm9tcHQ6ICdXaGljaCBtZWRpdW0gY29tbXVuaWNhdGVzIHRoZSBleGFjdCBtb250aGx5IHJpZGVyc2hpcCB0b3RhbHMgYWNyb3NzIGFsbCBmb3VyIG1vbnRocyBmYXN0ZXN0PycsXG4gICAgY29ycmVjdE1lZGl1bTogJ2dyYXBoaWMnLFxuICAgIGZsYXdUYWc6ICdWZXJpZmllZCBcdTAwQjcgQWxpZ25lZCcsXG4gICAgdmVyZGljdEV4cGxhbmF0aW9uOlxuICAgICAgJ0dvb2QgZXllXHUyMDE0bm8gbWlzbWF0Y2ghIFRoZSBZLWF4aXMgc3RhcnRzIGhvbmVzdGx5IGF0IDAsIGFuZCB0aGUgbWF0aCBjaGVja3Mgb3V0OiA0LDAwMCB0byA1LDIwMCBpcyArMSwyMDAgdHJpcHMsIHdoaWNoIGlzIGV4YWN0bHkgKzMwLjAlLiBSZWFkeSBmb3IgcHJlc3MhJyxcbiAgICBtZWRpdW1FeHBsYW5hdGlvbjpcbiAgICAgICdDaGFydCAvIE1hcCBpcyBiZXN0IGhlcmU6IGEgY2xlYW4gMC1iYXNlbGluZSBiYXIgY2hhcnQgbGV0cyByZWFkZXJzIGNvbXBhcmUgYWxsIGZvdXIgbW9udGhseSB0b3RhbHMgc2ltdWx0YW5lb3VzbHkgZmFyIGZhc3RlciB0aGFuIHJlYWRpbmcgbnVtYmVycyBpbiBwcm9zZS4nLFxuICAgIGdyYXBoaWM6IHtcbiAgICAgIGtpbmQ6ICdiYXInLFxuICAgICAgdGl0bGU6ICdXZWVrZGF5IFN0dWRlbnQgUmFpbCBUcmlwcyAoQXVnXHUyMDEzTm92KScsXG4gICAgICBzdWJ0aXRsZTogJ0F2ZXJhZ2UgZGFpbHkgdHJpcHMgd2l0aCB5b3V0aCBwYXNzZXMgKFplcm8tYmFzZWQgc2NhbGUpJyxcbiAgICAgIHlBeGlzTGFiZWw6ICdEYWlseSBUcmlwcycsXG4gICAgICB0cnVuY2F0ZWRNaW46IDAsXG4gICAgICB0cnVlTWluOiAwLFxuICAgICAgbWF4VmFsOiA2MDAwLFxuICAgICAgdG9vbDFMYWJlbDogJ1ZlcmlmeSAwLUJhc2VsaW5lJyxcbiAgICAgIHRvb2wyTGFiZWw6ICdTaG93IEV4YWN0IE1hdGgnLFxuICAgICAgZGF0YTogW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdBdWcnLFxuICAgICAgICAgIHZhbHVlOiA0MDAwLFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJzQsMDAwJyxcbiAgICAgICAgICBtYXRoTm90ZTogJ1ByZS1sYXVuY2ggYmFzZWxpbmU6IDQsMDAwL2RheScsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1NlcCcsXG4gICAgICAgICAgdmFsdWU6IDQ2MDAsXG4gICAgICAgICAgZGlzcGxheVZhbHVlOiAnNCw2MDAnLFxuICAgICAgICAgIG1hdGhOb3RlOiAnTGF1bmNoIG1vbnRoOiArNjAwICgrMTUuMCUpJyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIGxhYmVsOiAnT2N0JyxcbiAgICAgICAgICB2YWx1ZTogNTIwMCxcbiAgICAgICAgICBkaXNwbGF5VmFsdWU6ICc1LDIwMCcsXG4gICAgICAgICAgbWF0aE5vdGU6ICdPY3QgdnMgQXVnOiArMSwyMDAgKCszMC4wJSBleGFjdCEpJyxcbiAgICAgICAgICBoaWdobGlnaHQ6IHRydWUsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ05vdicsXG4gICAgICAgICAgdmFsdWU6IDUxNTAsXG4gICAgICAgICAgZGlzcGxheVZhbHVlOiAnNSwxNTAnLFxuICAgICAgICAgIG1hdGhOb3RlOiAnU3VzdGFpbmVkIGdhaW46ICsyOC44JSB2cyBBdWcnLFxuICAgICAgICB9LFxuICAgICAgXSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlLXVuaXQtbWlzbWF0Y2gnLFxuICAgIGlzc3VlTnVtYmVyOiAnUFJPT0YgMDUnLFxuICAgIGRlc2tTZWN0aW9uOiAnQ0lUWSBCVURHRVQgXHUwMEI3IEZMRUVUJyxcbiAgICBoZWFkbGluZTogJ0VsZWN0cmljIEJ1cyBSb2xsb3V0IEN1dHMgRmxlZXQgRnVlbCBCaWxsIGluIEhhbGY/JyxcbiAgICBieWxpbmU6ICdCeSBULiBLb3dhbHNraSBcdTAwQjcgQnVkZ2V0IFdhdGNoJyxcbiAgICBsZWFkQ29udGV4dDpcbiAgICAgICdUaGUgdHJhbnNpdCBhdXRob3JpdHkgcmV0aXJlZCAxOCBhZ2luZyBkaWVzZWwgYnVzZXMgdGhpcyBzcHJpbmcgYW5kIGRlcGxveWVkIGJhdHRlcnktZWxlY3RyaWMgY29hY2hlcyBvbiBjcm9zc3Rvd24gcm91dGVzLicsXG4gICAgY2xhaW1zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnQScsXG4gICAgICAgIGxhYmVsOiAnQScsXG4gICAgICAgIHRleHQ6ICdFaWdodGVlbiBkaWVzZWwgY29hY2hlcyB3ZXJlIHJlcGxhY2VkIHdpdGggYmF0dGVyeS1lbGVjdHJpYyBidXNlcyBvbiBjcm9zc3Rvd24gbGluZXMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnQicsXG4gICAgICAgIGxhYmVsOiAnQicsXG4gICAgICAgIHRleHQ6ICdBbm51YWwgZnVlbCBzcGVuZGluZyBmZWxsIGJ5IDUwJSwgZHJvcHBpbmcgZnJvbSAkMTIwayB0byAkNjBrIG92ZXIgdGhlIHllYXIuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnQycsXG4gICAgICAgIGxhYmVsOiAnQycsXG4gICAgICAgIHRleHQ6ICdEZXBvdCBtZWNoYW5pY3MgZmluaXNoZWQgaGlnaC12b2x0YWdlIGNoYXJnZXIgY2VydGlmaWNhdGlvbiBpbiBNYXJjaC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIGNvcnJlY3RWZXJkaWN0OiAnQicsXG4gICAgbWVkaXVtUHJvbXB0OiAnV2hpY2ggbWVkaXVtIGlzIG5lZWRlZCB0byBsaW5rIHRoZSAxOC1idXMgZmxlZXQgdXBncmFkZSB3aXRoIHRoZSB0cnVlIG1vbnRobHkgZnVlbCB0cmVuZD8nLFxuICAgIGNvcnJlY3RNZWRpdW06ICdib3RoJyxcbiAgICBmbGF3VGFnOiAnVW5pdCAmIEF4aXMgTWlzbWF0Y2gnLFxuICAgIHZlcmRpY3RFeHBsYW5hdGlvbjpcbiAgICAgICdEb3VibGUgZmxhdyBvbiBDbGFpbSBCISBUaGUgY2hhcnQgbWVhc3VyZXMgTU9OVEhMWSBjb3N0IChub3QgYW5udWFsKSwgYW5kIHNwZW5kaW5nIGZlbGwgZnJvbSAkMTIway9tbyB0byAkOTZrL21vIChhIDIwJSBkcm9wLCBub3QgNTAlIHRvICQ2MGspLiBBIHRydW5jYXRlZCAkODBrIGJhc2VsaW5lIG1hZGUgdGhlIGRyb3AgbG9vayB0d2ljZSBhcyBzdGVlcC4nLFxuICAgIG1lZGl1bUV4cGxhbmF0aW9uOlxuICAgICAgJ0JvdGggTmVlZGVkOiB0aGUgYXJ0aWNsZSBzdXBwbGllcyB0aGUgb3BlcmF0aW9uYWwgY29udGV4dCAoMTggbmV3IGJ1c2VzIGFuZCBtZWNoYW5pYyB0cmFpbmluZyksIHdoaWxlIHRoZSBjb3JyZWN0ZWQgY2hhcnQgc2hvd3MgdGhlIGFjdHVhbCAyMCUgbW9udGhseSBjb3N0IHJlZHVjdGlvbi4nLFxuICAgIGdyYXBoaWM6IHtcbiAgICAgIGtpbmQ6ICdiYXInLFxuICAgICAgdGl0bGU6ICdDcm9zc3Rvd24gRmxlZXQgRnVlbCBDb3N0IChVU0QgLyBNb250aCknLFxuICAgICAgc3VidGl0bGU6ICdNb250aGx5IHNwZW5kaW5nIGJ5IHF1YXJ0ZXIgXHUyMDE0IGNoZWNrIHVuaXRzICYgYmFzZWxpbmUgY2FyZWZ1bGx5IScsXG4gICAgICB5QXhpc0xhYmVsOiAnVVNEICgkayAvIE1vbnRoKScsXG4gICAgICB1bml0UHJlZml4OiAnJCcsXG4gICAgICB1bml0U3VmZml4OiAnay9tbycsXG4gICAgICB0cnVuY2F0ZWRNaW46IDgwLFxuICAgICAgdHJ1ZU1pbjogMCxcbiAgICAgIG1heFZhbDogMTMwLFxuICAgICAgdG9vbDFMYWJlbDogJ1RvZ2dsZSAwLUJhc2VsaW5lJyxcbiAgICAgIHRvb2wyTGFiZWw6ICdJbnNwZWN0IFVuaXRzICYgTWF0aCcsXG4gICAgICB1bml0Q2FsbG91dDogJ1VOSVQgQUxFUlQ6IEF4aXMgaXMgTU9OVEhMWSAoJGsvbW8pLCBOT1QgQW5udWFsIFx1MjAxNCBRNCBpcyAkOTZrICgtMjAlKSwgTk9UICQ2MGsgKC01MCUpIScsXG4gICAgICBkYXRhOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1ExJyxcbiAgICAgICAgICB2YWx1ZTogMTIwLFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJyQxMjBrJyxcbiAgICAgICAgICBtYXRoTm90ZTogJyQxMjBrIC8gTU9OVEggKG5vdCBhbm51YWwhKScsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1EyJyxcbiAgICAgICAgICB2YWx1ZTogMTEyLFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJyQxMTJrJyxcbiAgICAgICAgICBtYXRoTm90ZTogJyQxMTJrIC8gbW8gKC02LjclIHZzIFExKScsXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBsYWJlbDogJ1EzJyxcbiAgICAgICAgICB2YWx1ZTogMTA0LFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJyQxMDRrJyxcbiAgICAgICAgICBtYXRoTm90ZTogJyQxMDRrIC8gbW8gKC0xMy4zJSB2cyBRMSknLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdRNCcsXG4gICAgICAgICAgdmFsdWU6IDk2LFxuICAgICAgICAgIGRpc3BsYXlWYWx1ZTogJyQ5NmsnLFxuICAgICAgICAgIG1hdGhOb3RlOiAnJDk2ayAvIG1vICgtMjAuMCUgdnMgUTEsIE5PVCAtNTAlISknLFxuICAgICAgICAgIGhpZ2hsaWdodDogdHJ1ZSxcbiAgICAgICAgfSxcbiAgICAgIF0sXG4gICAgfSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCYXJDaGFydENvbmZpZyxcbiAgR3JhcGhpY0NvbmZpZyxcbiAgTGluZUNoYXJ0Q29uZmlnLFxuICBNYXBDaGFydENvbmZpZyxcbiAgTWFwRGlzdHJpY3QsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgSGl0UmVnaW9uIHtcbiAgaWQ6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgdmFsdWVUZXh0OiBzdHJpbmc7XG4gIG1hdGhOb3RlOiBzdHJpbmc7XG4gIGFuY2hvclg6IG51bWJlcjtcbiAgYW5jaG9yWTogbnVtYmVyO1xuICBraW5kOiAncmVjdCcgfCAnY2lyY2xlJyB8ICdwb2x5JztcbiAgcmVjdD86IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH07XG4gIGNpcmNsZT86IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHI6IG51bWJlciB9O1xuICBwb2x5PzogQXJyYXk8W251bWJlciwgbnVtYmVyXT47XG59XG5cbmludGVyZmFjZSBTdGFtcFN0YXRlIHtcbiAgYWN0aXZlOiBib29sZWFuO1xuICB0ZXh0OiBzdHJpbmc7XG4gIHN1YnRleHQ6IHN0cmluZztcbiAgdG9uZTogJ3RlYWwnIHwgJ2NvcmFsJztcbiAgcHJvZ3Jlc3M6IG51bWJlcjtcbn1cblxuZnVuY3Rpb24gbGVycChhOiBudW1iZXIsIGI6IG51bWJlciwgdDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIGEgKyAoYiAtIGEpICogdDtcbn1cblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5tYXgobWluLCBNYXRoLm1pbihtYXgsIHYpKTtcbn1cblxuZnVuY3Rpb24gcGFyc2VIZXgoaGV4OiBzdHJpbmcpOiBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl0ge1xuICBjb25zdCBjbGVhbiA9IGhleC5yZXBsYWNlKCcjJywgJycpO1xuICBjb25zdCBuID0gcGFyc2VJbnQoY2xlYW4sIDE2KTtcbiAgcmV0dXJuIFsobiA+PiAxNikgJiAyNTUsIChuID4+IDgpICYgMjU1LCBuICYgMjU1XTtcbn1cblxuZnVuY3Rpb24gbGVycEhleChoZXhBOiBzdHJpbmcsIGhleEI6IHN0cmluZywgdDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgW3IxLCBnMSwgYjFdID0gcGFyc2VIZXgoaGV4QSk7XG4gIGNvbnN0IFtyMiwgZzIsIGIyXSA9IHBhcnNlSGV4KGhleEIpO1xuICBjb25zdCByID0gTWF0aC5yb3VuZChsZXJwKHIxLCByMiwgdCkpO1xuICBjb25zdCBnID0gTWF0aC5yb3VuZChsZXJwKGcxLCBnMiwgdCkpO1xuICBjb25zdCBiID0gTWF0aC5yb3VuZChsZXJwKGIxLCBiMiwgdCkpO1xuICByZXR1cm4gYHJnYigke3J9LCAke2d9LCAke2J9KWA7XG59XG5cbmZ1bmN0aW9uIHBvaW50SW5Qb2x5KHB4OiBudW1iZXIsIHB5OiBudW1iZXIsIHBvbHk6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+KTogYm9vbGVhbiB7XG4gIGxldCBpbnNpZGUgPSBmYWxzZTtcbiAgZm9yIChsZXQgaSA9IDAsIGogPSBwb2x5Lmxlbmd0aCAtIDE7IGkgPCBwb2x5Lmxlbmd0aDsgaiA9IGkrKykge1xuICAgIGNvbnN0IHhpID0gcG9seVtpXVswXTtcbiAgICBjb25zdCB5aSA9IHBvbHlbaV1bMV07XG4gICAgY29uc3QgeGogPSBwb2x5W2pdWzBdO1xuICAgIGNvbnN0IHlqID0gcG9seVtqXVsxXTtcbiAgICBjb25zdCBpbnRlcnNlY3QgPVxuICAgICAgeWkgPiBweSAhPT0geWogPiBweSAmJiBweCA8ICgoeGogLSB4aSkgKiAocHkgLSB5aSkpIC8gKHlqIC0geWkgKyAxZS05KSArIHhpO1xuICAgIGlmIChpbnRlcnNlY3QpIGluc2lkZSA9ICFpbnNpZGU7XG4gIH1cbiAgcmV0dXJuIGluc2lkZTtcbn1cblxuZXhwb3J0IGNsYXNzIENoYXJ0UmVuZGVyZXIge1xuICBwcml2YXRlIHJlYWRvbmx5IGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgb25Ib3ZlckNoYW5nZTogKGhvdmVyZWRJZDogc3RyaW5nIHwgbnVsbCkgPT4gdm9pZDtcblxuICBwcml2YXRlIGNvbmZpZzogR3JhcGhpY0NvbmZpZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHdpZHRoID0gMDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSAwO1xuXG4gIHByaXZhdGUgdG9vbDFUYXJnZXQgPSAwO1xuICBwcml2YXRlIHRvb2wxUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHRvb2wyQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgaW50cm9Qcm9ncmVzcyA9IDA7XG5cbiAgcHJpdmF0ZSBoaXRSZWdpb25zOiBIaXRSZWdpb25bXSA9IFtdO1xuICBwcml2YXRlIGhvdmVyZWRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlclggPSAtOTk5O1xuICBwcml2YXRlIHBvaW50ZXJZID0gLTk5OTtcblxuICBwcml2YXRlIHN0YW1wOiBTdGFtcFN0YXRlID0ge1xuICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgdGV4dDogJycsXG4gICAgc3VidGV4dDogJycsXG4gICAgdG9uZTogJ3RlYWwnLFxuICAgIHByb2dyZXNzOiAwLFxuICB9O1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIG9uSG92ZXJDaGFuZ2U6IChob3ZlcmVkSWQ6IHN0cmluZyB8IG51bGwpID0+IHZvaWQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjb250ZXh0IGZvciBjaGFydCBjYW52YXMnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjdHg7XG4gICAgdGhpcy5vbkhvdmVyQ2hhbmdlID0gb25Ib3ZlckNoYW5nZTtcblxuICAgIHRoaXMuYmluZFBvaW50ZXJFdmVudHMoKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kUG9pbnRlckV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGVNb3ZlID0gKGNsaWVudFg6IG51bWJlciwgY2xpZW50WTogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gY2xpZW50WCAtIHJlY3QubGVmdDtcbiAgICAgIHRoaXMucG9pbnRlclkgPSBjbGllbnRZIC0gcmVjdC50b3A7XG4gICAgICB0aGlzLnVwZGF0ZUhvdmVySGl0KCk7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGhhbmRsZU1vdmUoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaGFuZGxlTW92ZShlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybGVhdmUnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gLTk5OTtcbiAgICAgIHRoaXMucG9pbnRlclkgPSAtOTk5O1xuICAgICAgaWYgKHRoaXMuaG92ZXJlZElkICE9PSBudWxsKSB7XG4gICAgICAgIHRoaXMuaG92ZXJlZElkID0gbnVsbDtcbiAgICAgICAgdGhpcy5vbkhvdmVyQ2hhbmdlKG51bGwpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIb3ZlckhpdCgpOiB2b2lkIHtcbiAgICBsZXQgZm91bmQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLmhpdFJlZ2lvbnMpIHtcbiAgICAgIGlmIChyLmtpbmQgPT09ICdyZWN0JyAmJiByLnJlY3QpIHtcbiAgICAgICAgaWYgKFxuICAgICAgICAgIHRoaXMucG9pbnRlclggPj0gci5yZWN0LnggJiZcbiAgICAgICAgICB0aGlzLnBvaW50ZXJYIDw9IHIucmVjdC54ICsgci5yZWN0LncgJiZcbiAgICAgICAgICB0aGlzLnBvaW50ZXJZID49IHIucmVjdC55ICYmXG4gICAgICAgICAgdGhpcy5wb2ludGVyWSA8PSByLnJlY3QueSArIHIucmVjdC5oXG4gICAgICAgICkge1xuICAgICAgICAgIGZvdW5kID0gci5pZDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChyLmtpbmQgPT09ICdjaXJjbGUnICYmIHIuY2lyY2xlKSB7XG4gICAgICAgIGNvbnN0IGR4ID0gdGhpcy5wb2ludGVyWCAtIHIuY2lyY2xlLng7XG4gICAgICAgIGNvbnN0IGR5ID0gdGhpcy5wb2ludGVyWSAtIHIuY2lyY2xlLnk7XG4gICAgICAgIGlmIChkeCAqIGR4ICsgZHkgKiBkeSA8PSByLmNpcmNsZS5yICogci5jaXJjbGUucikge1xuICAgICAgICAgIGZvdW5kID0gci5pZDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChyLmtpbmQgPT09ICdwb2x5JyAmJiByLnBvbHkpIHtcbiAgICAgICAgaWYgKHBvaW50SW5Qb2x5KHRoaXMucG9pbnRlclgsIHRoaXMucG9pbnRlclksIHIucG9seSkpIHtcbiAgICAgICAgICBmb3VuZCA9IHIuaWQ7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZm91bmQgIT09IHRoaXMuaG92ZXJlZElkKSB7XG4gICAgICB0aGlzLmhvdmVyZWRJZCA9IGZvdW5kO1xuICAgICAgdGhpcy5vbkhvdmVyQ2hhbmdlKGZvdW5kKTtcbiAgICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IGZvdW5kID8gJ3BvaW50ZXInIDogJ2Nyb3NzaGFpcic7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldEdyYXBoaWMoY29uZmlnOiBHcmFwaGljQ29uZmlnKTogdm9pZCB7XG4gICAgdGhpcy5jb25maWcgPSBjb25maWc7XG4gICAgdGhpcy50b29sMVRhcmdldCA9IDA7XG4gICAgdGhpcy50b29sMVByb2dyZXNzID0gMDtcbiAgICB0aGlzLnRvb2wyQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5pbnRyb1Byb2dyZXNzID0gMDtcbiAgICB0aGlzLmhvdmVyZWRJZCA9IG51bGw7XG4gICAgdGhpcy5zdGFtcC5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnN0YW1wLnByb2dyZXNzID0gMDtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHNldFRvb2xTdGF0ZXModG9vbDFBY3RpdmU6IGJvb2xlYW4sIHRvb2wyQWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50b29sMVRhcmdldCA9IHRvb2wxQWN0aXZlID8gMSA6IDA7XG4gICAgdGhpcy50b29sMkFjdGl2ZSA9IHRvb2wyQWN0aXZlO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTdGFtcCh0ZXh0OiBzdHJpbmcsIHN1YnRleHQ6IHN0cmluZywgdG9uZTogJ3RlYWwnIHwgJ2NvcmFsJyk6IHZvaWQge1xuICAgIHRoaXMuc3RhbXAgPSB7XG4gICAgICBhY3RpdmU6IHRydWUsXG4gICAgICB0ZXh0LFxuICAgICAgc3VidGV4dCxcbiAgICAgIHRvbmUsXG4gICAgICBwcm9ncmVzczogMCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGNsZWFyU3RhbXAoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFtcC5hY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnN0YW1wLnByb2dyZXNzID0gMDtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHJlY3Qud2lkdGgpKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDEsIE1hdGguZmxvb3IocmVjdC5oZWlnaHQpKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIGRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIGRwcik7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKGRwciwgMCwgMCwgZHByLCAwLCAwKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IGNsYW1wKGR0LCAwLCAwLjEpO1xuICAgIGNvbnN0IHNwZWVkID0gMSAtIE1hdGguZXhwKC05ICogc3RlcCk7XG4gICAgdGhpcy50b29sMVByb2dyZXNzID0gbGVycCh0aGlzLnRvb2wxUHJvZ3Jlc3MsIHRoaXMudG9vbDFUYXJnZXQsIHNwZWVkKTtcbiAgICBpZiAoTWF0aC5hYnModGhpcy50b29sMVByb2dyZXNzIC0gdGhpcy50b29sMVRhcmdldCkgPCAwLjAwMikge1xuICAgICAgdGhpcy50b29sMVByb2dyZXNzID0gdGhpcy50b29sMVRhcmdldDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5pbnRyb1Byb2dyZXNzIDwgMSkge1xuICAgICAgdGhpcy5pbnRyb1Byb2dyZXNzID0gY2xhbXAodGhpcy5pbnRyb1Byb2dyZXNzICsgc3RlcCAqIDIuNiwgMCwgMSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhbXAuYWN0aXZlICYmIHRoaXMuc3RhbXAucHJvZ3Jlc3MgPCAxKSB7XG4gICAgICB0aGlzLnN0YW1wLnByb2dyZXNzID0gY2xhbXAodGhpcy5zdGFtcC5wcm9ncmVzcyArIHN0ZXAgKiA1LjUsIDAsIDEpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG4gICAgaWYgKHcgPD0gMTAgfHwgaCA8PSAxMCkgcmV0dXJuO1xuXG4gICAgdGhpcy5oaXRSZWdpb25zID0gW107XG5cbiAgICAvLyBDcmlzcCBlZGl0b3JpYWwgY2hhcnQgY2FyZCBwYXBlciBzdXJmYWNlXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmNmYWY1JztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgaW5zZXQgaGFpcmxpbmUgYm9yZGVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNkY2Q0YzQnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2VSZWN0KDAuNSwgMC41LCB3IC0gMSwgaCAtIDEpO1xuXG4gICAgaWYgKCF0aGlzLmNvbmZpZykgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuY29uZmlnLmtpbmQgPT09ICdiYXInKSB7XG4gICAgICB0aGlzLnJlbmRlckJhckNoYXJ0KHRoaXMuY29uZmlnLCB3LCBoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY29uZmlnLmtpbmQgPT09ICdsaW5lJykge1xuICAgICAgdGhpcy5yZW5kZXJMaW5lQ2hhcnQodGhpcy5jb25maWcsIHcsIGgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jb25maWcua2luZCA9PT0gJ21hcCcpIHtcbiAgICAgIHRoaXMucmVuZGVyTWFwQ2hhcnQodGhpcy5jb25maWcsIHcsIGgpO1xuICAgIH1cblxuICAgIC8vIERyYXcgaG92ZXIvdGFwIFwiSGlkZGVuIE1hdGhcIiB0b29sdGlwIG9uIHRvcFxuICAgIGlmICh0aGlzLmhvdmVyZWRJZCkge1xuICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5oaXRSZWdpb25zLmZpbmQoKHIpID0+IHIuaWQgPT09IHRoaXMuaG92ZXJlZElkKTtcbiAgICAgIGlmICh0YXJnZXQpIHtcbiAgICAgICAgdGhpcy5yZW5kZXJUb29sdGlwKHRhcmdldCwgdywgaCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gRHJhdyBlZGl0b3JpYWwgaW5rIHN0YW1wIHdoZW4gc3VibWl0dGVkXG4gICAgaWYgKHRoaXMuc3RhbXAuYWN0aXZlKSB7XG4gICAgICB0aGlzLnJlbmRlclN0YW1wKHcsIGgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyQmFyQ2hhcnQoY2ZnOiBCYXJDaGFydENvbmZpZywgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDIzMCB8fCB3IDwgMzYwO1xuICAgIGNvbnN0IHBhZEwgPSBjb21wYWN0ID8gNTQgOiA2NjtcbiAgICBjb25zdCBwYWRSID0gY29tcGFjdCA/IDE4IDogMjY7XG4gICAgY29uc3QgcGFkVCA9IGNmZy51bml0Q2FsbG91dCAmJiB0aGlzLnRvb2wyQWN0aXZlID8gKGNvbXBhY3QgPyA0NiA6IDU0KSA6IGNvbXBhY3QgPyAzMCA6IDM4O1xuICAgIGNvbnN0IHBhZEIgPSBjb21wYWN0ID8gMzggOiA0NjtcblxuICAgIGNvbnN0IHBsb3RXID0gTWF0aC5tYXgoNDAsIHcgLSBwYWRMIC0gcGFkUik7XG4gICAgY29uc3QgcGxvdEggPSBNYXRoLm1heCg0MCwgaCAtIHBhZFQgLSBwYWRCKTtcblxuICAgIGNvbnN0IGN1ck1pbiA9IGxlcnAoY2ZnLnRydW5jYXRlZE1pbiwgY2ZnLnRydWVNaW4sIHRoaXMudG9vbDFQcm9ncmVzcyk7XG4gICAgY29uc3QgY3VyTWF4ID0gY2ZnLm1heFZhbDtcbiAgICBjb25zdCByYW5nZSA9IE1hdGgubWF4KDEsIGN1ck1heCAtIGN1ck1pbik7XG5cbiAgICAvLyBVbml0IHdhcm5pbmcgYmFubmVyIHdoZW4gdG9vbDIgaXMgYWN0aXZlIGFuZCBjYWxsb3V0IGV4aXN0c1xuICAgIGlmIChjZmcudW5pdENhbGxvdXQgJiYgdGhpcy50b29sMkFjdGl2ZSkge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZkZWNlOCc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2QxNDkzYic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGN0eC5maWxsUmVjdCgxMCwgOCwgdyAtIDIwLCBjb21wYWN0ID8gMjQgOiAyOCk7XG4gICAgICBjdHguc3Ryb2tlUmVjdCgxMCwgOCwgdyAtIDIwLCBjb21wYWN0ID8gMjQgOiAyOCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNhMzI4MWInO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEwIDogMTF9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoY2ZnLnVuaXRDYWxsb3V0LCB3ICogMC41LCA4ICsgKGNvbXBhY3QgPyAxMiA6IDE0KSwgdyAtIDM0KTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gSG9yaXpvbnRhbCBncmlkbGluZXMgJiBZIHRpY2tzXG4gICAgY29uc3QgdGlja0NvdW50ID0gNDtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5mb250ID0gYDQwMCAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHRpY2tDb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBmcmFjID0gaSAvIHRpY2tDb3VudDtcbiAgICAgIGNvbnN0IHZhbCA9IGN1ck1pbiArIHJhbmdlICogZnJhYztcbiAgICAgIGNvbnN0IHkgPSBwYWRUICsgcGxvdEggLSBmcmFjICogcGxvdEg7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGkgPT09IDAgPyAnIzJiMmQyZicgOiAnI2U1ZGZkMic7XG4gICAgICBjdHgubGluZVdpZHRoID0gaSA9PT0gMCA/IDEuNSA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhZEwsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhwYWRMICsgcGxvdFcsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjb25zdCBmb3JtYXR0ZWQgPSBgJHtjZmcudW5pdFByZWZpeCA/PyAnJ30ke01hdGgucm91bmQodmFsKS50b0xvY2FsZVN0cmluZygpfSR7Y2ZnLnVuaXRTdWZmaXggJiYgIWNvbXBhY3QgPyAnJyA6ICcnfWA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaSA9PT0gMCAmJiBjdXJNaW4gPiAwID8gJyNjMDM5MmInIDogJyM0YTU1NjgnO1xuICAgICAgY3R4LmZvbnQgPSBgJHtpID09PSAwICYmIGN1ck1pbiA+IDAgPyAnNzAwJyA6ICc0MDAnfSAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY3R4LmZpbGxUZXh0KGZvcm1hdHRlZCwgcGFkTCAtIDgsIHkpO1xuICAgIH1cblxuICAgIC8vIFktYXhpcyBsYWJlbFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSgxNSwgcGFkVCArIHBsb3RIICogMC41KTtcbiAgICBjdHgucm90YXRlKC1NYXRoLlBJIC8gMik7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFN0eWxlID0gdGhpcy50b29sMkFjdGl2ZSAmJiBjZmcudW5pdENhbGxvdXQgPyAnI2MwMzkyYicgOiAnIzVhNjU3Myc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMH1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFRleHQoY2ZnLnlBeGlzTGFiZWwudG9VcHBlckNhc2UoKSwgMCwgMCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIEJhc2VsaW5lIHN0YXR1cyBiYWRnZSAodG9wLXJpZ2h0IGluc2lkZSBwbG90KVxuICAgIGNvbnN0IGlzVHJ1bmNhdGVkTm93ID0gY3VyTWluID4gMC41O1xuICAgIGNvbnN0IGJhZGdlVGV4dCA9IGlzVHJ1bmNhdGVkTm93XG4gICAgICA/IGBZLUFYSVMgU1RBUlRTIEFUICR7Y2ZnLnVuaXRQcmVmaXggPz8gJyd9JHtNYXRoLnJvdW5kKGN1ck1pbil9YFxuICAgICAgOiAnVFJVRSAwLUJBU0VMSU5FJztcbiAgICBjb25zdCBiYWRnZUNvbG9yID0gaXNUcnVuY2F0ZWROb3cgPyAnI2MwMzkyYicgOiAnIzFkNmI2ZCc7XG4gICAgY29uc3QgYmFkZ2VCZyA9IGlzVHJ1bmNhdGVkTm93ID8gJ3JnYmEoMjA5LCA3MywgNTksIDAuMTEpJyA6ICdyZ2JhKDI5LCAxMDcsIDEwOSwgMC4xMSknO1xuXG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMH1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjb25zdCBidyA9IGN0eC5tZWFzdXJlVGV4dChiYWRnZVRleHQpLndpZHRoICsgMTY7XG4gICAgY29uc3QgYmggPSAyMDtcbiAgICBjb25zdCBieCA9IHBhZEwgKyBwbG90VyAtIGJ3O1xuICAgIGNvbnN0IGJ5ID0gcGFkVCAtIDIwO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiYWRnZUJnO1xuICAgIGN0eC5maWxsUmVjdChieCwgYnksIGJ3LCBiaCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYmFkZ2VDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlUmVjdChieCwgYnksIGJ3LCBiaCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJhZGdlQ29sb3I7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoYmFkZ2VUZXh0LCBieCArIGJ3ICogMC41LCBieSArIGJoICogMC41KTtcblxuICAgIC8vIEJhcnNcbiAgICBjb25zdCBuID0gY2ZnLmRhdGEubGVuZ3RoO1xuICAgIGNvbnN0IHNsb3RXID0gcGxvdFcgLyBuO1xuICAgIGNvbnN0IGJhclcgPSBNYXRoLm1pbihjb21wYWN0ID8gNDYgOiA2NCwgc2xvdFcgKiAwLjU2KTtcbiAgICBjb25zdCBlYXNlSW50cm8gPSAxIC0gTWF0aC5wb3coMSAtIHRoaXMuaW50cm9Qcm9ncmVzcywgMyk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IG47IGkrKykge1xuICAgICAgY29uc3QgZCA9IGNmZy5kYXRhW2ldO1xuICAgICAgY29uc3Qgbm9ybSA9IGNsYW1wKChkLnZhbHVlIC0gY3VyTWluKSAvIHJhbmdlLCAwLjAyLCAxKSAqIGVhc2VJbnRybztcbiAgICAgIGNvbnN0IGJhckggPSBub3JtICogcGxvdEg7XG4gICAgICBjb25zdCB4ID0gcGFkTCArIGkgKiBzbG90VyArIChzbG90VyAtIGJhclcpICogMC41O1xuICAgICAgY29uc3QgeSA9IHBhZFQgKyBwbG90SCAtIGJhckg7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSB0aGlzLmhvdmVyZWRJZCA9PT0gYGJhci0ke2l9YDtcblxuICAgICAgLy8gQmFyIGZpbGxcbiAgICAgIGNvbnN0IGJhc2VGaWxsID0gZC5oaWdobGlnaHQgPyAnI2QxNDkzYicgOiAnIzFkNmI2ZCc7XG4gICAgICBjdHguZmlsbFN0eWxlID0gaXNIb3ZlcmVkID8gKGQuaGlnaGxpZ2h0ID8gJyNlMDViNGQnIDogJyMyNjg3OGEnKSA6IGJhc2VGaWxsO1xuICAgICAgY3R4LmZpbGxSZWN0KHgsIHksIGJhclcsIGJhckgpO1xuXG4gICAgICAvLyBTdWJ0bGUgcHJpbnQgaGF0Y2hpbmcgLyB0b3AgZWRnZSBoaWdobGlnaHRcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTUsMjU1LDI1NSwwLjE4KSc7XG4gICAgICBjdHguZmlsbFJlY3QoeCwgeSwgYmFyVywgMyk7XG5cbiAgICAgIGlmIChpc0hvdmVyZWQpIHtcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxODFhMWYnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgICAgY3R4LnN0cm9rZVJlY3QoeCAtIDEsIHkgLSAxLCBiYXJXICsgMiwgYmFySCArIDIpO1xuICAgICAgfVxuXG4gICAgICAvLyBYLWF4aXMgbGFiZWxcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzFkMjQyYic7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAgOiAxMn1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsVGV4dChkLmxhYmVsLCB4ICsgYmFyVyAqIDAuNSwgcGFkVCArIHBsb3RIICsgOSk7XG5cbiAgICAgIC8vIEV4YWN0IHZhbHVlIGxhYmVsIHdoZW4gdG9vbDJBY3RpdmUgb3IgaG92ZXJlZFxuICAgICAgaWYgKHRoaXMudG9vbDJBY3RpdmUgfHwgaXNIb3ZlcmVkKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzE4MWExZic7XG4gICAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGQuZGlzcGxheVZhbHVlLCB4ICsgYmFyVyAqIDAuNSwgeSAtIDUpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmhpdFJlZ2lvbnMucHVzaCh7XG4gICAgICAgIGlkOiBgYmFyLSR7aX1gLFxuICAgICAgICBsYWJlbDogZC5sYWJlbCxcbiAgICAgICAgdmFsdWVUZXh0OiBkLmRpc3BsYXlWYWx1ZSxcbiAgICAgICAgbWF0aE5vdGU6IGQubWF0aE5vdGUsXG4gICAgICAgIGFuY2hvclg6IHggKyBiYXJXICogMC41LFxuICAgICAgICBhbmNob3JZOiB5LFxuICAgICAgICBraW5kOiAncmVjdCcsXG4gICAgICAgIHJlY3Q6IHsgeDogeCAtIDYsIHk6IHBhZFQsIHc6IGJhclcgKyAxMiwgaDogcGxvdEggKyAxNCB9LFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gWmlnLXphZyBheGlzIGJyZWFrIGluZGljYXRvciBpZiB0cnVuY2F0ZWRcbiAgICBpZiAoaXNUcnVuY2F0ZWROb3cpIHtcbiAgICAgIGNvbnN0IGJ5MCA9IHBhZFQgKyBwbG90SDtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjYzAzOTJiJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjY7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhZEwgLSA1LCBieTAgLSAxMik7XG4gICAgICBjdHgubGluZVRvKHBhZEwgKyA1LCBieTAgLSA4KTtcbiAgICAgIGN0eC5saW5lVG8ocGFkTCAtIDUsIGJ5MCAtIDQpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckxpbmVDaGFydChjZmc6IExpbmVDaGFydENvbmZpZywgdzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDIzMCB8fCB3IDwgMzYwO1xuICAgIGNvbnN0IHBhZEwgPSBjb21wYWN0ID8gNTIgOiA2MjtcbiAgICBjb25zdCBwYWRSID0gY29tcGFjdCA/IDIwIDogMjY7XG4gICAgY29uc3QgcGFkVCA9IGNvbXBhY3QgPyAyOCA6IDM0O1xuICAgIGNvbnN0IHBhZEIgPSBjb21wYWN0ID8gMzggOiA0NDtcblxuICAgIGNvbnN0IHBsb3RXID0gTWF0aC5tYXgoNDAsIHcgLSBwYWRMIC0gcGFkUik7XG4gICAgY29uc3QgcGxvdEggPSBNYXRoLm1heCg0MCwgaCAtIHBhZFQgLSBwYWRCKTtcblxuICAgIGNvbnN0IHRvdGFsID0gY2ZnLmRhdGEubGVuZ3RoO1xuICAgIC8vIENoZXJyeS1waWNrZWQgaW5kaWNlc1xuICAgIGNvbnN0IGNoZXJyeUluZGljZXMgPSBjZmcuZGF0YVxuICAgICAgLm1hcCgoZCwgaWR4KSA9PiAoZC5pbkNoZXJyeVBpY2tlZFdpbmRvdyA/IGlkeCA6IC0xKSlcbiAgICAgIC5maWx0ZXIoKGlkeCkgPT4gaWR4ID49IDApO1xuICAgIGNvbnN0IHdpblN0YXJ0ID0gY2hlcnJ5SW5kaWNlcy5sZW5ndGggPiAwID8gY2hlcnJ5SW5kaWNlc1swXSA6IDA7XG4gICAgY29uc3Qgd2luRW5kID0gY2hlcnJ5SW5kaWNlcy5sZW5ndGggPiAwID8gY2hlcnJ5SW5kaWNlc1tjaGVycnlJbmRpY2VzLmxlbmd0aCAtIDFdIDogdG90YWwgLSAxO1xuXG4gICAgLy8gSW50ZXJwb2xhdGUgdmlzaWJsZSBpbmRleCByYW5nZSBzbW9vdGhseVxuICAgIGNvbnN0IGN1clN0YXJ0ID0gbGVycCh3aW5TdGFydCwgMCwgdGhpcy50b29sMVByb2dyZXNzKTtcbiAgICBjb25zdCBjdXJFbmQgPSBsZXJwKHdpbkVuZCwgdG90YWwgLSAxLCB0aGlzLnRvb2wxUHJvZ3Jlc3MpO1xuICAgIGNvbnN0IGlkeFNwYW4gPSBNYXRoLm1heCgxLCBjdXJFbmQgLSBjdXJTdGFydCk7XG5cbiAgICBjb25zdCB2YWxSYW5nZSA9IE1hdGgubWF4KDEsIGNmZy5tYXhWYWwgLSBjZmcubWluVmFsKTtcbiAgICBjb25zdCB0b1ggPSAoaWR4OiBudW1iZXIpID0+IHBhZEwgKyAoKGlkeCAtIGN1clN0YXJ0KSAvIGlkeFNwYW4pICogcGxvdFc7XG4gICAgY29uc3QgdG9ZID0gKHZhbDogbnVtYmVyKSA9PiBwYWRUICsgcGxvdEggLSAoKHZhbCAtIGNmZy5taW5WYWwpIC8gdmFsUmFuZ2UpICogcGxvdEg7XG5cbiAgICAvLyBHcmlkbGluZXNcbiAgICBjdHguc2F2ZSgpO1xuICAgIGNvbnN0IHRpY2tDb3VudCA9IDQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gdGlja0NvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGZyYWMgPSBpIC8gdGlja0NvdW50O1xuICAgICAgY29uc3QgdmFsID0gY2ZnLm1pblZhbCArIHZhbFJhbmdlICogZnJhYztcbiAgICAgIGNvbnN0IHkgPSBwYWRUICsgcGxvdEggLSBmcmFjICogcGxvdEg7XG5cbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9IGkgPT09IDAgPyAnIzJiMmQyZicgOiAnI2U1ZGZkMic7XG4gICAgICBjdHgubGluZVdpZHRoID0gaSA9PT0gMCA/IDEuNSA6IDE7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhZEwsIHkpO1xuICAgICAgY3R4LmxpbmVUbyhwYWRMICsgcGxvdFcsIHkpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyM0YTU1NjgnO1xuICAgICAgY3R4LmZvbnQgPSBgNDAwICR7Y29tcGFjdCA/IDEwIDogMTF9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ3JpZ2h0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICAgIGN0eC5maWxsVGV4dChgJHtNYXRoLnJvdW5kKHZhbCl9JHtjZmcudW5pdFN1ZmZpeCA/PyAnJ31gLCBwYWRMIC0gOCwgeSk7XG4gICAgfVxuXG4gICAgLy8gVGltZWZyYW1lIGJhZGdlXG4gICAgY29uc3QgaXNDcm9wcGVkID0gdGhpcy50b29sMVByb2dyZXNzIDwgMC41O1xuICAgIGNvbnN0IGJhZGdlVGV4dCA9IGlzQ3JvcHBlZCA/ICdDUk9QUEVEOiBNQVlcdTIwMTNBVUcgT05MWScgOiAnRlVMTCAxMi1NT05USCBSRUNPUkQnO1xuICAgIGNvbnN0IGJhZGdlQ29sb3IgPSBpc0Nyb3BwZWQgPyAnI2MwMzkyYicgOiAnIzFkNmI2ZCc7XG4gICAgY29uc3QgYmFkZ2VCZyA9IGlzQ3JvcHBlZCA/ICdyZ2JhKDIwOSwgNzMsIDU5LCAwLjExKScgOiAncmdiYSgyOSwgMTA3LCAxMDksIDAuMTEpJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGNvbnN0IGJ3ID0gY3R4Lm1lYXN1cmVUZXh0KGJhZGdlVGV4dCkud2lkdGggKyAxNjtcbiAgICBjb25zdCBieCA9IHBhZEwgKyBwbG90VyAtIGJ3O1xuICAgIGNvbnN0IGJ5ID0gcGFkVCAtIDIyO1xuICAgIGN0eC5maWxsU3R5bGUgPSBiYWRnZUJnO1xuICAgIGN0eC5maWxsUmVjdChieCwgYnksIGJ3LCAyMCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gYmFkZ2VDb2xvcjtcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlUmVjdChieCwgYnksIGJ3LCAyMCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJhZGdlQ29sb3I7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoYmFkZ2VUZXh0LCBieCArIGJ3ICogMC41LCBieSArIDEwKTtcblxuICAgIC8vIENsaXAgdG8gcGxvdCByZWdpb24gZm9yIHNtb290aCB6b29tLW91dFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5yZWN0KHBhZEwgLSA4LCBwYWRUIC0gMTIsIHBsb3RXICsgMTYsIHBsb3RIICsgMjQpO1xuICAgIGN0eC5jbGlwKCk7XG5cbiAgICAvLyBIaWdobGlnaHQgY2hlcnJ5LXBpY2tlZCBiYW5kIHdoZW4gem9vbWVkIG91dFxuICAgIGlmICh0aGlzLnRvb2wxUHJvZ3Jlc3MgPiAwLjE1KSB7XG4gICAgICBjb25zdCBzeCA9IHRvWCh3aW5TdGFydCk7XG4gICAgICBjb25zdCBleCA9IHRvWCh3aW5FbmQpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDIwOSwgNzMsIDU5LCAkezAuMDkgKiB0aGlzLnRvb2wxUHJvZ3Jlc3N9KWA7XG4gICAgICBjdHguZmlsbFJlY3Qoc3gsIHBhZFQsIGV4IC0gc3gsIHBsb3RIKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgxOTIsIDU3LCA0MywgJHswLjggKiB0aGlzLnRvb2wxUHJvZ3Jlc3N9KWA7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgICAgY3R4LmZpbGxUZXh0KCdDUk9QUEVEIFNMSUNFJywgKHN4ICsgZXgpICogMC41LCBwYWRUICsgMTIpO1xuICAgIH1cblxuICAgIC8vIFRocmVzaG9sZCBsaW5lIChlLmcuIDYwIGZ0IERyb3VnaHQgVHJpZ2dlcilcbiAgICBpZiAoY2ZnLnRocmVzaG9sZFZhbHVlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGNvbnN0IHR5ID0gdG9ZKGNmZy50aHJlc2hvbGRWYWx1ZSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2M0N2IxZCc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnNldExpbmVEYXNoKFs2LCA0XSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHgubW92ZVRvKHBhZEwsIHR5KTtcbiAgICAgIGN0eC5saW5lVG8ocGFkTCArIHBsb3RXLCB0eSk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguc2V0TGluZURhc2goW10pO1xuICAgICAgaWYgKGNmZy50aHJlc2hvbGRMYWJlbCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM5YzVkMGMnO1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ2JvdHRvbSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChjZmcudGhyZXNob2xkTGFiZWwudG9VcHBlckNhc2UoKSwgcGFkTCArIDYsIHR5IC0gNCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQXJlYSBmaWxsIHVuZGVyIGxpbmVcbiAgICBjb25zdCBlYXNlSW50cm8gPSAxIC0gTWF0aC5wb3coMSAtIHRoaXMuaW50cm9Qcm9ncmVzcywgMyk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGNmZy5kYXRhLmZvckVhY2goKGQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgeCA9IHRvWChpZHgpO1xuICAgICAgY29uc3QgeSA9IGxlcnAocGFkVCArIHBsb3RILCB0b1koZC52YWx1ZSksIGVhc2VJbnRybyk7XG4gICAgICBpZiAoaWR4ID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH0pO1xuICAgIGN0eC5saW5lVG8odG9YKHRvdGFsIC0gMSksIHBhZFQgKyBwbG90SCk7XG4gICAgY3R4LmxpbmVUbyh0b1goMCksIHBhZFQgKyBwbG90SCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyOSwgMTA3LCAxMDksIDAuMTIpJztcbiAgICBjdHguZmlsbCgpO1xuXG4gICAgLy8gUHJpbWFyeSBsaW5lIHN0cm9rZVxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjZmcuZGF0YS5mb3JFYWNoKChkLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHggPSB0b1goaWR4KTtcbiAgICAgIGNvbnN0IHkgPSBsZXJwKHBhZFQgKyBwbG90SCwgdG9ZKGQudmFsdWUpLCBlYXNlSW50cm8pO1xuICAgICAgaWYgKGlkeCA9PT0gMCkgY3R4Lm1vdmVUbyh4LCB5KTtcbiAgICAgIGVsc2UgY3R4LmxpbmVUbyh4LCB5KTtcbiAgICB9KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFkNmI2ZCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDM7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBEYXRhIHBvaW50c1xuICAgIGNmZy5kYXRhLmZvckVhY2goKGQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgeCA9IHRvWChpZHgpO1xuICAgICAgaWYgKHggPCBwYWRMIC0gNCB8fCB4ID4gcGFkTCArIHBsb3RXICsgNCkgcmV0dXJuO1xuICAgICAgY29uc3QgeSA9IGxlcnAocGFkVCArIHBsb3RILCB0b1koZC52YWx1ZSksIGVhc2VJbnRybyk7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSB0aGlzLmhvdmVyZWRJZCA9PT0gYHB0LSR7aWR4fWA7XG5cbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoeCwgeSwgaXNIb3ZlcmVkID8gNyA6IDQuNSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGQuaW5DaGVycnlQaWNrZWRXaW5kb3cgPyAnI2QxNDkzYicgOiAnIzFkNmI2ZCc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNmY2ZhZjUnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAgIGlmICh0aGlzLnRvb2wyQWN0aXZlIHx8IGlzSG92ZXJlZCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMxODFhMWYnO1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gOSA6IDEwfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnYm90dG9tJztcbiAgICAgICAgY3R4LmZpbGxUZXh0KGAke2QudmFsdWV9YCwgeCwgeSAtIDkpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmhpdFJlZ2lvbnMucHVzaCh7XG4gICAgICAgIGlkOiBgcHQtJHtpZHh9YCxcbiAgICAgICAgbGFiZWw6IGAke2QubGFiZWx9IDIwMjVgLFxuICAgICAgICB2YWx1ZVRleHQ6IGQuZGlzcGxheVZhbHVlLFxuICAgICAgICBtYXRoTm90ZTogZC5tYXRoTm90ZSxcbiAgICAgICAgYW5jaG9yWDogeCxcbiAgICAgICAgYW5jaG9yWTogeSxcbiAgICAgICAga2luZDogJ2NpcmNsZScsXG4gICAgICAgIGNpcmNsZTogeyB4LCB5LCByOiAxNiB9LFxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjdHgucmVzdG9yZSgpOyAvLyBlbmQgY2xpcFxuXG4gICAgLy8gWC1heGlzIGxhYmVsc1xuICAgIGNmZy5kYXRhLmZvckVhY2goKGQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgeCA9IHRvWChpZHgpO1xuICAgICAgaWYgKHggPCBwYWRMIC0gMiB8fCB4ID4gcGFkTCArIHBsb3RXICsgMikgcmV0dXJuO1xuICAgICAgLy8gU2tpcCBhbHRlcm5hdGluZyBsYWJlbHMgb24gbmFycm93IGZ1bGwteWVhciB2aWV3IGlmIG5lZWRlZFxuICAgICAgaWYgKHRoaXMudG9vbDFQcm9ncmVzcyA+IDAuNSAmJiBjb21wYWN0ICYmIGlkeCAlIDIgPT09IDEpIHJldHVybjtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBkLmluQ2hlcnJ5UGlja2VkV2luZG93ID8gJyM5ZTJhMjAnIDogJyMyZDM3NDgnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMH1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIGN0eC5maWxsVGV4dChkLmxhYmVsLCB4LCBwYWRUICsgcGxvdEggKyAxMCk7XG4gICAgfSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJNYXBDaGFydChjZmc6IE1hcENoYXJ0Q29uZmlnLCB3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IGNvbXBhY3QgPSBoIDwgMjMwIHx8IHcgPCAzODA7XG4gICAgY29uc3QgbGVnZW5kSCA9IGNvbXBhY3QgPyA0MiA6IDQ4O1xuICAgIGNvbnN0IHBhZFggPSAxNjtcbiAgICBjb25zdCBwYWRUID0gMjY7XG4gICAgY29uc3QgbWFwVyA9IE1hdGgubWF4KDYwLCB3IC0gcGFkWCAqIDIpO1xuICAgIGNvbnN0IG1hcEggPSBNYXRoLm1heCg2MCwgaCAtIHBhZFQgLSBsZWdlbmRIIC0gOCk7XG5cbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gU3VidGxlIHdhdGVyL2hhcmJvciBiYWNrZHJvcCBpbnNpZGUgbWFwIGZyYW1lXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZWVmM2YxJztcbiAgICBjdHguZmlsbFJlY3QocGFkWCwgcGFkVCwgbWFwVywgbWFwSCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyNjZmQ4ZDQnO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2VSZWN0KHBhZFgsIHBhZFQsIG1hcFcsIG1hcEgpO1xuXG4gICAgLy8gRGVjb3JhdGl2ZSByaXZlciBjdXJ2ZSBydW5uaW5nIHRocm91Z2ggY2l0eSBtYXBcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhwYWRYLCBwYWRUICsgbWFwSCAqIDAuNjYpO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKFxuICAgICAgcGFkWCArIG1hcFcgKiAwLjM1LFxuICAgICAgcGFkVCArIG1hcEggKiAwLjYyLFxuICAgICAgcGFkWCArIG1hcFcgKiAwLjY1LFxuICAgICAgcGFkVCArIG1hcEggKiAwLjcyLFxuICAgICAgcGFkWCArIG1hcFcsXG4gICAgICBwYWRUICsgbWFwSCAqIDAuNlxuICAgICk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTMwLCAxNzUsIDE4NSwgMC4zNSknO1xuICAgIGN0eC5saW5lV2lkdGggPSA3O1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFN0YXR1cyBiYWRnZSB0b3AtcmlnaHRcbiAgICBjb25zdCB2ZXJpZmllZCA9IHRoaXMudG9vbDFQcm9ncmVzcyA+IDAuNTtcbiAgICBjb25zdCBiYWRnZVRleHQgPSB2ZXJpZmllZCA/ICdUUlVFIERBVEEgQ09MT1JTIFNIT1dOJyA6ICdQUklOVEVEIE1BUCBDT0xPUlMnO1xuICAgIGNvbnN0IGJhZGdlQ29sb3IgPSB2ZXJpZmllZCA/ICcjMWQ2YjZkJyA6ICcjYzQ3YjFkJztcbiAgICBjb25zdCBiYWRnZUJnID0gdmVyaWZpZWQgPyAncmdiYSgyOSwgMTA3LCAxMDksIDAuMTIpJyA6ICdyZ2JhKDE5NiwgMTIzLCAyOSwgMC4xNCknO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyA5IDogMTB9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY29uc3QgYncgPSBjdHgubWVhc3VyZVRleHQoYmFkZ2VUZXh0KS53aWR0aCArIDE0O1xuICAgIGNvbnN0IGJ4ID0gcGFkWCArIG1hcFcgLSBidztcbiAgICBjb25zdCBieSA9IDQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGJhZGdlQmc7XG4gICAgY3R4LmZpbGxSZWN0KGJ4LCBieSwgYncsIDE4KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBiYWRnZUNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAxO1xuICAgIGN0eC5zdHJva2VSZWN0KGJ4LCBieSwgYncsIDE4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmFkZ2VDb2xvcjtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChiYWRnZVRleHQsIGJ4ICsgYncgKiAwLjUsIGJ5ICsgOSk7XG5cbiAgICAvLyBDb21wYXNzIHJvc2UgbWFyayB0b3AtbGVmdFxuICAgIGN0eC5maWxsU3R5bGUgPSAnIzVhNjU3Myc7XG4gICAgY3R4LmZvbnQgPSBgNzAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdOIFx1MjE5MSAgTUVUUk8gU09MQVIgTUFQJywgcGFkWCwgMTMpO1xuXG4gICAgLy8gRGlzdHJpY3RzXG4gICAgZm9yIChjb25zdCBkaXN0IG9mIGNmZy5kaXN0cmljdHMpIHtcbiAgICAgIHRoaXMucmVuZGVyRGlzdHJpY3QoY2ZnLCBkaXN0LCBwYWRYLCBwYWRULCBtYXBXLCBtYXBILCBjb21wYWN0KTtcbiAgICB9XG5cbiAgICAvLyBMZWdlbmQgc3RyaXAgYXQgYm90dG9tXG4gICAgY29uc3QgbHkgPSBwYWRUICsgbWFwSCArIDEwO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzJkMzc0OCc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkgOiAxMH1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoY2ZnLmxlZ2VuZFRpdGxlLnRvVXBwZXJDYXNlKCkgKyAnOicsIHBhZFgsIGx5ICsgMTApO1xuXG4gICAgY29uc3Qgc3RhcnRYID0gcGFkWCArIChjb21wYWN0ID8gODQgOiA5OCk7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMTAwLCB3IC0gc3RhcnRYIC0gcGFkWCk7XG4gICAgY29uc3QgaXRlbVcgPSBhdmFpbFcgLyBjZmcucGFsZXR0ZS5sZW5ndGg7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNmZy5wYWxldHRlLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBpeCA9IHN0YXJ0WCArIGkgKiBpdGVtVztcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBjZmcucGFsZXR0ZVtpXTtcbiAgICAgIGN0eC5maWxsUmVjdChpeCwgbHkgKyAyLCBpdGVtVyAtIDQsIDEyKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjOWFhNWEwJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAwLjg7XG4gICAgICBjdHguc3Ryb2tlUmVjdChpeCwgbHkgKyAyLCBpdGVtVyAtIDQsIDEyKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjM2Q0NzUyJztcbiAgICAgIGN0eC5mb250ID0gYDQwMCAke2NvbXBhY3QgPyA4LjUgOiA5LjV9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgICBjdHguZmlsbFRleHQoY2ZnLmxlZ2VuZEJ1Y2tldHNbaV0sIGl4ICsgKGl0ZW1XIC0gNCkgKiAwLjUsIGx5ICsgMTcpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckRpc3RyaWN0KFxuICAgIGNmZzogTWFwQ2hhcnRDb25maWcsXG4gICAgZGlzdDogTWFwRGlzdHJpY3QsXG4gICAgb3g6IG51bWJlcixcbiAgICBveTogbnVtYmVyLFxuICAgIG1hcFc6IG51bWJlcixcbiAgICBtYXBIOiBudW1iZXIsXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCBwdHM6IEFycmF5PFtudW1iZXIsIG51bWJlcl0+ID0gZGlzdC5wb2ludHMubWFwKChbbngsIG55XSkgPT4gW1xuICAgICAgb3ggKyBueCAqIG1hcFcsXG4gICAgICBveSArIG55ICogbWFwSCxcbiAgICBdKTtcbiAgICBjb25zdCBjeCA9IG94ICsgZGlzdC5jZW50ZXJbMF0gKiBtYXBXO1xuICAgIGNvbnN0IGN5ID0gb3kgKyBkaXN0LmNlbnRlclsxXSAqIG1hcEg7XG4gICAgY29uc3QgaXNIb3ZlcmVkID0gdGhpcy5ob3ZlcmVkSWQgPT09IGBkaXN0LSR7ZGlzdC5pZH1gO1xuICAgIGNvbnN0IGlzU3dhcHBlZCA9IGRpc3Quc2hvd25MZXZlbCAhPT0gZGlzdC50cnVlTGV2ZWw7XG5cbiAgICBjb25zdCBzaG93bkhleCA9IGNmZy5wYWxldHRlW2Rpc3Quc2hvd25MZXZlbF0gPz8gY2ZnLnBhbGV0dGVbMF07XG4gICAgY29uc3QgdHJ1ZUhleCA9IGNmZy5wYWxldHRlW2Rpc3QudHJ1ZUxldmVsXSA/PyBjZmcucGFsZXR0ZVswXTtcbiAgICBjb25zdCBmaWxsQ29sID0gbGVycEhleChzaG93bkhleCwgdHJ1ZUhleCwgdGhpcy50b29sMVByb2dyZXNzKTtcblxuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBwdHMuZm9yRWFjaCgoW3gsIHldLCBpZHgpID0+IHtcbiAgICAgIGlmIChpZHggPT09IDApIGN0eC5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGN0eC5saW5lVG8oeCwgeSk7XG4gICAgfSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuXG4gICAgY3R4LmZpbGxTdHlsZSA9IGZpbGxDb2w7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIC8vIEJvcmRlciBoaWdobGlnaHQgaWYgaG92ZXJlZCBvciBpZiBzd2FwcGVkIGFuZCB2ZXJpZmllZFxuICAgIGlmIChpc0hvdmVyZWQpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMTgxYTFmJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgfSBlbHNlIGlmIChpc1N3YXBwZWQgJiYgdGhpcy50b29sMVByb2dyZXNzID4gMC41KSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2QxNDkzYic7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2ZjZmFmNSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS44O1xuICAgIH1cbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBMYWJlbCBjb250cmFzdCBwbGF0ZVxuICAgIGNvbnN0IGFjdGl2ZUxldmVsID0gdGhpcy50b29sMVByb2dyZXNzID4gMC41ID8gZGlzdC50cnVlTGV2ZWwgOiBkaXN0LnNob3duTGV2ZWw7XG4gICAgY29uc3QgZGFya0ZpbGwgPSBhY3RpdmVMZXZlbCA+PSAzO1xuICAgIGN0eC5maWxsU3R5bGUgPSBkYXJrRmlsbCA/ICcjZmNmYWY1JyA6ICcjMTgxYTFmJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAgOiAxMS41fXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGRpc3QubmFtZSwgY3gsIHRoaXMudG9vbDJBY3RpdmUgPyBjeSAtIDcgOiBjeSk7XG5cbiAgICBpZiAodGhpcy50b29sMkFjdGl2ZSB8fCBpc0hvdmVyZWQpIHtcbiAgICAgIGNvbnN0IHBpbGxUZXh0ID0gaXNTd2FwcGVkICYmIHRoaXMudG9vbDFQcm9ncmVzcyA+IDAuNSA/IGAke2Rpc3QuZGlzcGxheVZhbHVlfSAhYCA6IGRpc3QuZGlzcGxheVZhbHVlO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDkuNSA6IDEwLjV9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjb25zdCBwdyA9IGN0eC5tZWFzdXJlVGV4dChwaWxsVGV4dCkud2lkdGggKyAxMDtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBpc1N3YXBwZWQgJiYgdGhpcy50b29sMVByb2dyZXNzID4gMC41ID8gJyNkMTQ5M2InIDogJyMxODFhMWYnO1xuICAgICAgY3R4LmZpbGxSZWN0KGN4IC0gcHcgKiAwLjUsIGN5ICsgMiwgcHcsIDE2KTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2ZjZmFmNSc7XG4gICAgICBjdHguZmlsbFRleHQocGlsbFRleHQsIGN4LCBjeSArIDEwKTtcbiAgICB9XG5cbiAgICB0aGlzLmhpdFJlZ2lvbnMucHVzaCh7XG4gICAgICBpZDogYGRpc3QtJHtkaXN0LmlkfWAsXG4gICAgICBsYWJlbDogYCR7ZGlzdC5uYW1lfSBEaXN0cmljdGAsXG4gICAgICB2YWx1ZVRleHQ6IGRpc3QuZGlzcGxheVZhbHVlLFxuICAgICAgbWF0aE5vdGU6IGRpc3QubWF0aE5vdGUsXG4gICAgICBhbmNob3JYOiBjeCxcbiAgICAgIGFuY2hvclk6IGN5IC0gMTAsXG4gICAgICBraW5kOiAncG9seScsXG4gICAgICBwb2x5OiBwdHMsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvb2x0aXAodGFyZ2V0OiBIaXRSZWdpb24sIHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjb25zdCB0aXRsZSA9IGAke3RhcmdldC5sYWJlbH06ICR7dGFyZ2V0LnZhbHVlVGV4dH1gO1xuICAgIGNvbnN0IG5vdGUgPSB0YXJnZXQubWF0aE5vdGU7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTFweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB3MSA9IGN0eC5tZWFzdXJlVGV4dCh0aXRsZSkud2lkdGg7XG4gICAgY3R4LmZvbnQgPSAnNDAwIDEwLjVweCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJztcbiAgICBjb25zdCB3MiA9IGN0eC5tZWFzdXJlVGV4dChub3RlKS53aWR0aDtcblxuICAgIGNvbnN0IHBhZFggPSAxMDtcbiAgICBjb25zdCBib3hXID0gTWF0aC5taW4odyAtIDE2LCBNYXRoLm1heCh3MSwgdzIpICsgcGFkWCAqIDIpO1xuICAgIGNvbnN0IGJveEggPSA0NDtcblxuICAgIGxldCB0eCA9IHRhcmdldC5hbmNob3JYIC0gYm94VyAqIDAuNTtcbiAgICBsZXQgdHkgPSB0YXJnZXQuYW5jaG9yWSAtIGJveEggLSAxMjtcbiAgICB0eCA9IGNsYW1wKHR4LCA4LCB3IC0gYm94VyAtIDgpO1xuICAgIGlmICh0eSA8IDgpIHtcbiAgICAgIHR5ID0gY2xhbXAodGFyZ2V0LmFuY2hvclkgKyAxOCwgOCwgaCAtIGJveEggLSA4KTtcbiAgICB9XG5cbiAgICAvLyBEcm9wIHNoYWRvd1xuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyMCwgMjQsIDMxLCAwLjIyKSc7XG4gICAgY3R4LmZpbGxSZWN0KHR4ICsgMiwgdHkgKyAzLCBib3hXLCBib3hIKTtcblxuICAgIC8vIEluayBjYXJkXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMWIyMDI4JztcbiAgICBjdHguZmlsbFJlY3QodHgsIHR5LCBib3hXLCBib3hIKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI2U1Yjg2OSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjU7XG4gICAgY3R4LnN0cm9rZVJlY3QodHgsIHR5LCBib3hXLCBib3hIKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y4ZjRlYyc7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDExcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ3RvcCc7XG4gICAgY3R4LmZpbGxUZXh0KHRpdGxlLCB0eCArIHBhZFgsIHR5ICsgNywgYm94VyAtIHBhZFggKiAyKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAnI2YyYzk3ZCc7XG4gICAgY3R4LmZvbnQgPSAnNDAwIDEwcHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LmZpbGxUZXh0KG5vdGUsIHR4ICsgcGFkWCwgdHkgKyAyNCwgYm94VyAtIHBhZFggKiAyKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdGFtcCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIGNvbnN0IHAgPSB0aGlzLnN0YW1wLnByb2dyZXNzO1xuICAgIC8vIEVsYXN0aWMgc2xhbSBzY2FsZSBmcm9tIDEuNjUgZG93biB0byAxLjBcbiAgICBjb25zdCBzY2FsZSA9IDEgKyAoMSAtIHApICogKDEgLSBwKSAqIDAuNjU7XG4gICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigxLCBwICogMi4yKSAqIDAuOTtcbiAgICBjb25zdCBjb2wgPSB0aGlzLnN0YW1wLnRvbmUgPT09ICd0ZWFsJyA/ICcjMTY2MzY1JyA6ICcjYzQzNDI3JztcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnRyYW5zbGF0ZSh3ICogMC41LCBoICogMC41KTtcbiAgICBjdHgucm90YXRlKC0wLjE0KTtcbiAgICBjdHguc2NhbGUoc2NhbGUsIHNjYWxlKTtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcblxuICAgIGNvbnN0IHN3ID0gTWF0aC5taW4odyAqIDAuNzIsIDIzNik7XG4gICAgY29uc3Qgc2ggPSA2NDtcblxuICAgIGN0eC5maWxsU3R5bGUgPSAncmdiYSgyNTIsIDI1MCwgMjQ1LCAwLjkyKSc7XG4gICAgY3R4LmZpbGxSZWN0KC1zdyAqIDAuNSwgLXNoICogMC41LCBzdywgc2gpO1xuXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gY29sO1xuICAgIGN0eC5saW5lV2lkdGggPSAzLjU7XG4gICAgY3R4LnN0cm9rZVJlY3QoLXN3ICogMC41LCAtc2ggKiAwLjUsIHN3LCBzaCk7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuMjtcbiAgICBjdHguc3Ryb2tlUmVjdCgtc3cgKiAwLjUgKyA1LCAtc2ggKiAwLjUgKyA1LCBzdyAtIDEwLCBzaCAtIDEwKTtcblxuICAgIGN0eC5maWxsU3R5bGUgPSBjb2w7XG4gICAgY3R4LmZvbnQgPSAnNzAwIDE4cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZSc7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQodGhpcy5zdGFtcC50ZXh0LCAwLCAtOCwgc3cgLSAyMCk7XG5cbiAgICBjdHguZm9udCA9ICc3MDAgMTAuNXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC5maWxsVGV4dCh0aGlzLnN0YW1wLnN1YnRleHQsIDAsIDE0LCBzdyAtIDIwKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IERlc2tBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQmFja2Ryb3BDYW52YXMgfSBmcm9tICcuL2JhY2tkcm9wQ2FudmFzJztcbmltcG9ydCB7IEFVRElUX0NBU0VTIH0gZnJvbSAnLi9jYXNlcyc7XG5pbXBvcnQgeyBDaGFydFJlbmRlcmVyIH0gZnJvbSAnLi9jaGFydFJlbmRlcmVyJztcbmltcG9ydCB0eXBlIHtcbiAgQXVkaXRDYXNlLFxuICBDYXNlUmVzdWx0LFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTWVkaXVtQ2hvaWNlLFxuICBTYXZlZFN0YXRzLFxufSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0hJRlRfU0VDT05EUyA9IDE4MDtcbmNvbnN0IFNUT1JBR0VfS0VZID0gJ2ZhY3RfZGVza19hdWRpdF9zdGF0c192MSc7XG5cbmNsYXNzIEZhY3REZXNrR2FtZSB7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW8gPSBuZXcgRGVza0F1ZGlvKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmFja2Ryb3A6IEJhY2tkcm9wQ2FudmFzO1xuICBwcml2YXRlIHJlYWRvbmx5IGNoYXJ0OiBDaGFydFJlbmRlcmVyO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpbkZlZWRiYWNrID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBjYXNlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSB0aW1lUmVtYWluaW5nID0gU0hJRlRfU0VDT05EUztcbiAgcHJpdmF0ZSBsYXN0V2hvbGVTZWNvbmQgPSBTSElGVF9TRUNPTkRTO1xuXG4gIHByaXZhdGUgc2VsZWN0ZWRWZXJkaWN0OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZWxlY3RlZE1lZGl1bTogTWVkaXVtQ2hvaWNlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdG9vbDFBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b29sMkFjdGl2ZSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcmVzdWx0czogQ2FzZVJlc3VsdFtdID0gW107XG4gIHByaXZhdGUgc2F2ZWRTdGF0czogU2F2ZWRTdGF0cyA9IHtcbiAgICBiZXN0U2NvcmU6IDAsXG4gICAgc2hpZnRzQ29tcGxldGVkOiAwLFxuICAgIGJlc3RBY2N1cmFjeTogMCxcbiAgfTtcblxuICBwcml2YXRlIGxhc3RUaW1lc3RhbXAgPSAwO1xuICBwcml2YXRlIHJhZklkID0gMDtcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSByZWFkb25seSBlbFByb29mQ291bnRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9vZi1jb3VudGVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxEZWFkbGluZVRpbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGVhZGxpbmUtdGltZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRGVhZGxpbmVGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlYWRsaW5lLWZpbGwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsSHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGVsQ2FzZVNlY3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1zZWN0aW9uJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxDYXNlSXNzdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1pc3N1ZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQ2FzZUhlYWRsaW5lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtaGVhZGxpbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbENhc2VCeWxpbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FzZS1ieWxpbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbENhc2VMZWFkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2UtbGVhZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQ2xhaW1zTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGFpbXMtbGlzdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsQnRuQWxpZ25lZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYWxpZ25lZCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxHcmFwaGljVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ3JhcGhpYy10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsR3JhcGhpY1N1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dyYXBoaWMtc3VidGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEJ0blRvb2wxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b29sLTEnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEJ0blRvb2wyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b29sLTInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGVsTWVkaXVtUHJvbXB0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21lZGl1bS1wcm9tcHQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbE1lZGl1bUJ0bnMgPSBBcnJheS5mcm9tKFxuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcubWVkaXVtLWJ0bicpXG4gICk7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxCdG5TdWJtaXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1Ym1pdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxPdmVybGF5VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3ZlcmxheS10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsT3ZlcmxheUZlZWRiYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZmVlZGJhY2snKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbE92ZXJsYXlTdW1tYXJ5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktc3VtbWFyeScpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxCdG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEJ0bk5leHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxUaXRsZUJlc3RSZWNvcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdC1yZWNvcmQnKSBhcyBIVE1MRWxlbWVudDtcblxuICAvLyBGZWVkYmFjayBlbGVtZW50c1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRmJLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmIta2lja2VyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxGYlBvaW50cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYi1wb2ludHMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEZiVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmItdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEZiVmVyZGljdENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmItdmVyZGljdC1jYXJkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxGYlZlcmRpY3RMYWJlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYi12ZXJkaWN0LWxhYmVsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxGYlZlcmRpY3RCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZiLXZlcmRpY3QtYm9keScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRmJNZWRpdW1DYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZiLW1lZGl1bS1jYXJkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxGYk1lZGl1bUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZiLW1lZGl1bS1sYWJlbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRmJNZWRpdW1Cb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZiLW1lZGl1bS1ib2R5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxGYkJvbnVzTm90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYi1ib251cy1ub3RlJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgLy8gU3VtbWFyeSBlbGVtZW50c1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU3VtS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1raWNrZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFN1bVJhbmsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXJhbmsnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFN1bVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS10aXRsZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU3VtU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTdW1BY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYWNjdXJhY3knKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFN1bUNsZWFyZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWNsZWFyZWQnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFN1bUxlZGdlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tbGVkZ2VyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTdW1CZXN0UmVjb3JkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1iZXN0LXJlY29yZCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGJhY2tkcm9wQ2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhY2tkcm9wLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIGNvbnN0IGNoYXJ0Q2FudmFzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYXJ0LWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuXG4gICAgdGhpcy5iYWNrZHJvcCA9IG5ldyBCYWNrZHJvcENhbnZhcyhiYWNrZHJvcENhbnZhcyk7XG4gICAgdGhpcy5jaGFydCA9IG5ldyBDaGFydFJlbmRlcmVyKGNoYXJ0Q2FudmFzLCAoaG92ZXJlZElkKSA9PiB7XG4gICAgICBpZiAoaG92ZXJlZElkICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuaW5GZWVkYmFjaykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC4zNSwgaml0dGVyOiAwLjA2LCBtaW5HYXBNczogNTUgfSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlZFN0YXRzKCk7XG4gICAgdGhpcy5sb2FkQ2FzZSgwLCBmYWxzZSk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcblxuICAgIHRoaXMuZXhwb3NlSGFuZGxlKCk7XG4gICAgdGhpcy5sYXN0VGltZXN0YW1wID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZWRTdGF0cygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgbG9hZGVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkU3RhdHM+KFNUT1JBR0VfS0VZLCB0aGlzLnNhdmVkU3RhdHMpO1xuICAgICAgaWYgKGxvYWRlZCAmJiB0eXBlb2YgbG9hZGVkLmJlc3RTY29yZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgdGhpcy5zYXZlZFN0YXRzID0gbG9hZGVkO1xuICAgICAgICB0aGlzLnJlZnJlc2hCZXN0UmVjb3JkVGV4dCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIHN0b3JhZ2UgZXJyb3JzXG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoQmVzdFJlY29yZFRleHQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2F2ZWRTdGF0cy5zaGlmdHNDb21wbGV0ZWQgPiAwKSB7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0UmVjb3JkLnRleHRDb250ZW50ID0gYEJFU1QgU0hJRlQ6ICR7dGhpcy5zYXZlZFN0YXRzLmJlc3RTY29yZX0gUFRTICgke3RoaXMuc2F2ZWRTdGF0cy5iZXN0QWNjdXJhY3l9JSBBQ0MpYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbFRpdGxlQmVzdFJlY29yZC50ZXh0Q29udGVudCA9ICdGSVJTVCBTSElGVCBcdTAwQjcgUkVBRFkgRk9SIFBSRVNTJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsICgpID0+IHtcbiAgICAgIHRoaXMuYmFja2Ryb3AucmVzaXplKCk7XG4gICAgICB0aGlzLmNoYXJ0LnJlc2l6ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUmVwbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuQWxpZ25lZC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaW5GZWVkYmFjaykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zZWxlY3RWZXJkaWN0KCdhbGlnbmVkJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuVG9vbDEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmluRmVlZGJhY2spIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudG9vbDFBY3RpdmUgPSAhdGhpcy50b29sMUFjdGl2ZTtcbiAgICAgIHRoaXMuZWxCdG5Ub29sMS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCB0aGlzLnRvb2wxQWN0aXZlKTtcbiAgICAgIHRoaXMuY2hhcnQuc2V0VG9vbFN0YXRlcyh0aGlzLnRvb2wxQWN0aXZlLCB0aGlzLnRvb2wyQWN0aXZlKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndG9nZ2xlJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5Ub29sMi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaW5GZWVkYmFjaykgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy50b29sMkFjdGl2ZSA9ICF0aGlzLnRvb2wyQWN0aXZlO1xuICAgICAgdGhpcy5lbEJ0blRvb2wyLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHRoaXMudG9vbDJBY3RpdmUpO1xuICAgICAgdGhpcy5jaGFydC5zZXRUb29sU3RhdGVzKHRoaXMudG9vbDFBY3RpdmUsIHRoaXMudG9vbDJBY3RpdmUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd0b2dnbGUnLCB7IHZvbHVtZTogMC41LCByYXRlOiAxLjEgfSk7XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IGJ0biBvZiB0aGlzLmVsTWVkaXVtQnRucykge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmluRmVlZGJhY2spIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCBjaG9pY2UgPSBidG4uZGF0YXNldC5tZWRpdW0gYXMgTWVkaXVtQ2hvaWNlO1xuICAgICAgICB0aGlzLnNlbGVjdE1lZGl1bShjaG9pY2UpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5lbEJ0blN1Ym1pdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaW5GZWVkYmFjaykgcmV0dXJuO1xuICAgICAgdGhpcy5zdWJtaXRDdXJyZW50Q2FzZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bk5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMuaW5GZWVkYmFjaykgcmV0dXJuO1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0Q2FzZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBzbmFwcHkgZGVza3RvcCBwbGF5XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5pbkZlZWRiYWNrICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYWR2YW5jZVRvTmV4dENhc2UoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuaW5GZWVkYmFjaykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICcxJykgdGhpcy5zZWxlY3RWZXJkaWN0KCdBJyk7XG4gICAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuc2VsZWN0VmVyZGljdCgnQicpO1xuICAgICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB0aGlzLnNlbGVjdFZlcmRpY3QoJ0MnKTtcbiAgICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICcwJyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHRoaXMuc2VsZWN0VmVyZGljdCgnYWxpZ25lZCcpO1xuICAgICAgICBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyAmJiB0aGlzLnNlbGVjdGVkVmVyZGljdCAmJiB0aGlzLnNlbGVjdGVkTWVkaXVtKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3VibWl0Q3VycmVudENhc2UoKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncGFwZXInLCB7IHZvbHVtZTogMC42NSB9KTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuaW5GZWVkYmFjayA9IGZhbHNlO1xuICAgIHRoaXMuY2FzZUluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gU0hJRlRfU0VDT05EUztcbiAgICB0aGlzLmxhc3RXaG9sZVNlY29uZCA9IFNISUZUX1NFQ09ORFM7XG4gICAgdGhpcy5yZXN1bHRzID0gW107XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYXBwJyk/LmNsYXNzTGlzdC5hZGQoJ2lzLXBsYXlpbmcnKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFja2Ryb3AtY2FudmFzJyk/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxPdmVybGF5VGl0bGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbE92ZXJsYXlGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsT3ZlcmxheVN1bW1hcnkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmxvYWRDYXNlKDAsIGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIC8vIEVuc3VyZSBjaGFydCBjYW52YXMgc2l6ZXMgYWNjdXJhdGVseSBub3cgdGhhdCB3b3Jrc3BhY2UgaXMgdmlzaWJsZVxuICAgIHRoaXMuY2hhcnQucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRDYXNlKCk6IEF1ZGl0Q2FzZSB7XG4gICAgcmV0dXJuIEFVRElUX0NBU0VTW01hdGgubWluKHRoaXMuY2FzZUluZGV4LCBBVURJVF9DQVNFUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwcml2YXRlIGxvYWRDYXNlKGluZGV4OiBudW1iZXIsIHBsYXlTZng6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNhc2VJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG5cbiAgICB0aGlzLnNlbGVjdGVkVmVyZGljdCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZE1lZGl1bSA9IG51bGw7XG4gICAgdGhpcy50b29sMUFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMudG9vbDJBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmluRmVlZGJhY2sgPSBmYWxzZTtcblxuICAgIHRoaXMuZWxDYXNlU2VjdGlvbi50ZXh0Q29udGVudCA9IGMuZGVza1NlY3Rpb247XG4gICAgdGhpcy5lbENhc2VJc3N1ZS50ZXh0Q29udGVudCA9IGMuaXNzdWVOdW1iZXI7XG4gICAgdGhpcy5lbENhc2VIZWFkbGluZS50ZXh0Q29udGVudCA9IGMuaGVhZGxpbmU7XG4gICAgdGhpcy5lbENhc2VCeWxpbmUudGV4dENvbnRlbnQgPSBjLmJ5bGluZTtcbiAgICB0aGlzLmVsQ2FzZUxlYWQudGV4dENvbnRlbnQgPSBjLmxlYWRDb250ZXh0O1xuXG4gICAgLy8gUmVuZGVyIGNsaWNrYWJsZSBjbGFpbXNcbiAgICB0aGlzLmVsQ2xhaW1zTGlzdC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNsYWltIG9mIGMuY2xhaW1zKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ2NsYWltLWJ0bic7XG4gICAgICBidG4uZGF0YXNldC5jbGFpbUlkID0gY2xhaW0uaWQ7XG5cbiAgICAgIGNvbnN0IGJhZGdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgYmFkZ2UuY2xhc3NOYW1lID0gJ2NsYWltLWJhZGdlJztcbiAgICAgIGJhZGdlLnRleHRDb250ZW50ID0gY2xhaW0ubGFiZWw7XG5cbiAgICAgIGNvbnN0IHRleHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB0ZXh0LmNsYXNzTmFtZSA9ICdjbGFpbS10ZXh0JztcbiAgICAgIHRleHQudGV4dENvbnRlbnQgPSBjbGFpbS50ZXh0O1xuXG4gICAgICBjb25zdCBmbGFnID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgZmxhZy5jbGFzc05hbWUgPSAnY2xhaW0tZmxhZy10YWcnO1xuICAgICAgZmxhZy50ZXh0Q29udGVudCA9ICdGTEFHR0VEJztcblxuICAgICAgYnRuLmFwcGVuZChiYWRnZSwgdGV4dCwgZmxhZyk7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaW5GZWVkYmFjaykgcmV0dXJuO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0VmVyZGljdChjbGFpbS5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZWxDbGFpbXNMaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5lbEJ0bkFsaWduZWQuY2xhc3NMaXN0LnJlbW92ZSgnc2VsZWN0ZWQnKTtcblxuICAgIC8vIEdyYXBoaWMgaGVhZGVyICYgdG9vbHNcbiAgICB0aGlzLmVsR3JhcGhpY1RpdGxlLnRleHRDb250ZW50ID0gYy5ncmFwaGljLnRpdGxlO1xuICAgIHRoaXMuZWxHcmFwaGljU3VidGl0bGUudGV4dENvbnRlbnQgPSBjLmdyYXBoaWMuc3VidGl0bGU7XG4gICAgdGhpcy5lbEJ0blRvb2wxLnRleHRDb250ZW50ID0gYy5ncmFwaGljLnRvb2wxTGFiZWw7XG4gICAgdGhpcy5lbEJ0blRvb2wyLnRleHRDb250ZW50ID0gYy5ncmFwaGljLnRvb2wyTGFiZWw7XG4gICAgdGhpcy5lbEJ0blRvb2wxLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpO1xuICAgIHRoaXMuZWxCdG5Ub29sMi5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcblxuICAgIC8vIE1lZGl1bSBwcm9tcHRcbiAgICB0aGlzLmVsTWVkaXVtUHJvbXB0LnRleHRDb250ZW50ID0gYy5tZWRpdW1Qcm9tcHQ7XG4gICAgZm9yIChjb25zdCBidG4gb2YgdGhpcy5lbE1lZGl1bUJ0bnMpIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdzZWxlY3RlZCcpO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlU3VibWl0U3RhdGUoKTtcbiAgICB0aGlzLmNoYXJ0LnNldEdyYXBoaWMoYy5ncmFwaGljKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuXG4gICAgaWYgKHBsYXlTZngpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGFwZXInLCB7IHZvbHVtZTogMC42IH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0VmVyZGljdCh2ZXJkaWN0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID0gdmVyZGljdElkO1xuICAgIGNvbnN0IGNsYWltQnRucyA9IHRoaXMuZWxDbGFpbXNMaXN0LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuY2xhaW0tYnRuJyk7XG4gICAgY2xhaW1CdG5zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYnRuLmRhdGFzZXQuY2xhaW1JZCA9PT0gdmVyZGljdElkKTtcbiAgICB9KTtcbiAgICB0aGlzLmVsQnRuQWxpZ25lZC5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIHZlcmRpY3RJZCA9PT0gJ2FsaWduZWQnKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N0YW1wJywgeyB2b2x1bWU6IDAuNDUsIHJhdGU6IDEuMTUgfSk7XG4gICAgdGhpcy51cGRhdGVTdWJtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RNZWRpdW0oY2hvaWNlOiBNZWRpdW1DaG9pY2UpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkTWVkaXVtID0gY2hvaWNlO1xuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMuZWxNZWRpdW1CdG5zKSB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBidG4uZGF0YXNldC5tZWRpdW0gPT09IGNob2ljZSk7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjU1LCByYXRlOiAwLjkgfSk7XG4gICAgdGhpcy51cGRhdGVTdWJtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdWJtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWFkeSA9IHRoaXMuc2VsZWN0ZWRWZXJkaWN0ICE9PSBudWxsICYmIHRoaXMuc2VsZWN0ZWRNZWRpdW0gIT09IG51bGw7XG4gICAgdGhpcy5lbEJ0blN1Ym1pdC5kaXNhYmxlZCA9ICFyZWFkeTtcbiAgfVxuXG4gIHByaXZhdGUgc3VibWl0Q3VycmVudENhc2UoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnNlbGVjdGVkVmVyZGljdCB8fCAhdGhpcy5zZWxlY3RlZE1lZGl1bSkgcmV0dXJuO1xuICAgIGNvbnN0IGMgPSB0aGlzLmdldEN1cnJlbnRDYXNlKCk7XG5cbiAgICBjb25zdCB2ZXJkaWN0Q29ycmVjdCA9IHRoaXMuc2VsZWN0ZWRWZXJkaWN0ID09PSBjLmNvcnJlY3RWZXJkaWN0O1xuICAgIGNvbnN0IG1lZGl1bUNvcnJlY3QgPSB0aGlzLnNlbGVjdGVkTWVkaXVtID09PSBjLmNvcnJlY3RNZWRpdW07XG5cbiAgICBsZXQgcG9pbnRzID0gMDtcbiAgICBpZiAodmVyZGljdENvcnJlY3QpIHBvaW50cyArPSAxMDA7XG4gICAgaWYgKG1lZGl1bUNvcnJlY3QpIHBvaW50cyArPSA1MDtcblxuICAgIGlmICh2ZXJkaWN0Q29ycmVjdCAmJiBtZWRpdW1Db3JyZWN0KSB7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgcG9pbnRzICs9IE1hdGgubWluKHRoaXMuc3RyZWFrICogMjUsIDEwMCk7XG4gICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1pbihTSElGVF9TRUNPTkRTLCB0aGlzLnRpbWVSZW1haW5pbmcgKyAxMCk7XG4gICAgfSBlbHNlIGlmICghdmVyZGljdENvcnJlY3QpIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB9XG5cbiAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcbiAgICB0aGlzLnJlc3VsdHMucHVzaCh7XG4gICAgICBjYXNlSWQ6IGMuaWQsXG4gICAgICBoZWFkbGluZTogYy5oZWFkbGluZSxcbiAgICAgIGZsYXdUYWc6IGMuZmxhd1RhZyxcbiAgICAgIHZlcmRpY3RDb3JyZWN0LFxuICAgICAgbWVkaXVtQ29ycmVjdCxcbiAgICAgIHBvaW50c0Vhcm5lZDogcG9pbnRzLFxuICAgIH0pO1xuXG4gICAgLy8gU3RhbXAgdGhlIGNoYXJ0IGNhbnZhc1xuICAgIGlmICh0aGlzLnNlbGVjdGVkVmVyZGljdCA9PT0gJ2FsaWduZWQnKSB7XG4gICAgICB0aGlzLmNoYXJ0LnRyaWdnZXJTdGFtcCgnQVBQUk9WRUQnLCAnUkVBRFkgRk9SIFBSRVNTJywgJ3RlYWwnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jaGFydC50cmlnZ2VyU3RhbXAoJ0hPTEQgUFJFU1MnLCBgQ0xBSU0gJHt0aGlzLnNlbGVjdGVkVmVyZGljdH0gRkxBR0dFRGAsICdjb3JhbCcpO1xuICAgIH1cblxuICAgIC8vIFBsYXkgYXVkaW8gZmVlZGJhY2tcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3N0YW1wJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICBpZiAodmVyZGljdENvcnJlY3QgJiYgbWVkaXVtQ29ycmVjdCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjb3JyZWN0JywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICB9IGVsc2UgaWYgKCF2ZXJkaWN0Q29ycmVjdCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcicsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NvcnJlY3QnLCB7IHZvbHVtZTogMC40NSwgcmF0ZTogMC45MiB9KTtcbiAgICB9XG5cbiAgICAvLyBQb3B1bGF0ZSBmZWVkYmFjayBtb2RhbFxuICAgIHRoaXMuaW5GZWVkYmFjayA9IHRydWU7XG4gICAgdGhpcy5lbEZiS2lja2VyLnRleHRDb250ZW50ID0gYCR7Yy5pc3N1ZU51bWJlcn0gXHUwMEI3ICR7Yy5mbGF3VGFnLnRvVXBwZXJDYXNlKCl9YDtcbiAgICB0aGlzLmVsRmJQb2ludHMudGV4dENvbnRlbnQgPSBgKyR7cG9pbnRzfSBQVFNgO1xuXG4gICAgaWYgKHZlcmRpY3RDb3JyZWN0ICYmIG1lZGl1bUNvcnJlY3QpIHtcbiAgICAgIHRoaXMuZWxGYlRpdGxlLnRleHRDb250ZW50ID0gJ1NoYXJwIEF1ZGl0IFx1MjAxNCBDbGVhbiBDYXRjaCEnO1xuICAgICAgdGhpcy5lbEZiQm9udXNOb3RlLnRleHRDb250ZW50ID0gJysxMHMgUHJlc3MgRGVhZGxpbmUgQm9udXMnO1xuICAgIH0gZWxzZSBpZiAodmVyZGljdENvcnJlY3QpIHtcbiAgICAgIHRoaXMuZWxGYlRpdGxlLnRleHRDb250ZW50ID0gJ0FsaWdubWVudCBDYXVnaHQgXHUwMEI3IFJldmlldyBCZXN0IE1lZGl1bSc7XG4gICAgICB0aGlzLmVsRmJCb251c05vdGUudGV4dENvbnRlbnQgPSAnVmVyZGljdCByaWdodCwgbWVkaXVtIG1pc3NlZCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxGYlRpdGxlLnRleHRDb250ZW50ID0gJ0VkaXRvcmlhbCBNaXNzIFx1MjAxNCBDaGVjayB0aGUgSGlkZGVuIE1hdGgnO1xuICAgICAgdGhpcy5lbEZiQm9udXNOb3RlLnRleHRDb250ZW50ID0gJ1JldmlldyB0aGUgY2hhcnQgZXZpZGVuY2UgYmVsb3cnO1xuICAgIH1cblxuICAgIHRoaXMuZWxGYlZlcmRpY3RDYXJkLmNsYXNzTmFtZSA9IGBmYi1jYXJkICR7dmVyZGljdENvcnJlY3QgPyAnb2snIDogJ21pc3MnfWA7XG4gICAgdGhpcy5lbEZiVmVyZGljdExhYmVsLnRleHRDb250ZW50ID0gdmVyZGljdENvcnJlY3RcbiAgICAgID8gJ1x1MjcxMyBBTElHTk1FTlQgVkVSRElDVCBDT1JSRUNUJ1xuICAgICAgOiBgXHUyNzE3IEVYUEVDVEVEOiAke2MuY29ycmVjdFZlcmRpY3QgPT09ICdhbGlnbmVkJyA/ICdOTyBNSVNNQVRDSCAoQUxJR05FRCknIDogYEZMQUcgQ0xBSU0gJHtjLmNvcnJlY3RWZXJkaWN0fWB9YDtcbiAgICB0aGlzLmVsRmJWZXJkaWN0Qm9keS50ZXh0Q29udGVudCA9IGMudmVyZGljdEV4cGxhbmF0aW9uO1xuXG4gICAgY29uc3QgbWVkaXVtTmFtZXM6IFJlY29yZDxNZWRpdW1DaG9pY2UsIHN0cmluZz4gPSB7XG4gICAgICB0ZXh0OiAnQXJ0aWNsZSBUZXh0JyxcbiAgICAgIGdyYXBoaWM6ICdDaGFydCAvIE1hcCcsXG4gICAgICBib3RoOiAnQm90aCBOZWVkZWQnLFxuICAgIH07XG4gICAgdGhpcy5lbEZiTWVkaXVtQ2FyZC5jbGFzc05hbWUgPSBgZmItY2FyZCAke21lZGl1bUNvcnJlY3QgPyAnb2snIDogJ21pc3MnfWA7XG4gICAgdGhpcy5lbEZiTWVkaXVtTGFiZWwudGV4dENvbnRlbnQgPSBtZWRpdW1Db3JyZWN0XG4gICAgICA/ICdcdTI3MTMgQkVTVCBNRURJVU0gQ09SUkVDVCdcbiAgICAgIDogYFx1MjcxNyBCRVNUIE1FRElVTTogJHttZWRpdW1OYW1lc1tjLmNvcnJlY3RNZWRpdW1dLnRvVXBwZXJDYXNlKCl9YDtcbiAgICB0aGlzLmVsRmJNZWRpdW1Cb2R5LnRleHRDb250ZW50ID0gYy5tZWRpdW1FeHBsYW5hdGlvbjtcblxuICAgIGNvbnN0IGlzTGFzdCA9IHRoaXMuY2FzZUluZGV4ID49IEFVRElUX0NBU0VTLmxlbmd0aCAtIDE7XG4gICAgdGhpcy5lbEJ0bk5leHQudGV4dENvbnRlbnQgPSBpc0xhc3QgPyAnU0VORCBJU1NVRSBUTyBQUkVTUyBcdTIxOTInIDogJ05FWFQgUFJPT0YgXHUyMTkyJztcblxuICAgIHRoaXMuZWxPdmVybGF5RmVlZGJhY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWR2YW5jZVRvTmV4dENhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5lbE92ZXJsYXlGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNoYXJ0LmNsZWFyU3RhbXAoKTtcbiAgICB0aGlzLmluRmVlZGJhY2sgPSBmYWxzZTtcblxuICAgIGlmICh0aGlzLmNhc2VJbmRleCA+PSBBVURJVF9DQVNFUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KGZhbHNlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sb2FkQ2FzZSh0aGlzLmNhc2VJbmRleCArIDEsIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU2hpZnQodGltZWRPdXQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5pbkZlZWRiYWNrID0gZmFsc2U7XG4gICAgdGhpcy5lbE92ZXJsYXlGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IHRvdGFsQ2hlY2tzID0gQVVESVRfQ0FTRVMubGVuZ3RoICogMjtcbiAgICBjb25zdCBjb3JyZWN0Q2hlY2tzID0gdGhpcy5yZXN1bHRzLnJlZHVjZShcbiAgICAgIChhY2MsIHIpID0+IGFjYyArIChyLnZlcmRpY3RDb3JyZWN0ID8gMSA6IDApICsgKHIubWVkaXVtQ29ycmVjdCA/IDEgOiAwKSxcbiAgICAgIDBcbiAgICApO1xuICAgIGNvbnN0IGFjY3VyYWN5UGN0ID0gTWF0aC5yb3VuZCgoY29ycmVjdENoZWNrcyAvIHRvdGFsQ2hlY2tzKSAqIDEwMCk7XG4gICAgY29uc3QgY2xlYXJlZCA9IHRoaXMucmVzdWx0cy5sZW5ndGg7XG5cbiAgICAvLyBVcGRhdGUgcGVyc2lzdGVudCBzdGF0c1xuICAgIGNvbnN0IHVwZGF0ZWQ6IFNhdmVkU3RhdHMgPSB7XG4gICAgICBiZXN0U2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZWRTdGF0cy5iZXN0U2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgc2hpZnRzQ29tcGxldGVkOiB0aGlzLnNhdmVkU3RhdHMuc2hpZnRzQ29tcGxldGVkICsgMSxcbiAgICAgIGJlc3RBY2N1cmFjeTogTWF0aC5tYXgodGhpcy5zYXZlZFN0YXRzLmJlc3RBY2N1cmFjeSwgYWNjdXJhY3lQY3QpLFxuICAgIH07XG4gICAgdGhpcy5zYXZlZFN0YXRzID0gdXBkYXRlZDtcbiAgICBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHVwZGF0ZWQpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB0aGlzLnJlZnJlc2hCZXN0UmVjb3JkVGV4dCgpO1xuXG4gICAgLy8gUG9wdWxhdGUgc3VtbWFyeVxuICAgIHRoaXMuZWxTdW1LaWNrZXIudGV4dENvbnRlbnQgPSB0aW1lZE91dFxuICAgICAgPyAnUFJFU1MgREVBRExJTkUgRVhQSVJFRCdcbiAgICAgIDogJ0VESVRJT04gU0VOVCBUTyBQUkVTUyc7XG4gICAgdGhpcy5lbFN1bVRpdGxlLnRleHRDb250ZW50ID0gdGltZWRPdXQgPyAnT3V0IG9mIFRpbWUhJyA6ICdTaGlmdCBDb21wbGV0ZSc7XG4gICAgdGhpcy5lbFN1bVJhbmsudGV4dENvbnRlbnQgPVxuICAgICAgYWNjdXJhY3lQY3QgPj0gOTBcbiAgICAgICAgPyAnUkFOSzogQ0hJRUYgRkFDVCBBVURJVE9SJ1xuICAgICAgICA6IGFjY3VyYWN5UGN0ID49IDcwXG4gICAgICAgICAgPyAnUkFOSzogU0VOSU9SIENPUFkgRURJVE9SJ1xuICAgICAgICAgIDogJ1JBTks6IEpVTklPUiBERVNLIFJFUE9SVEVSJztcblxuICAgIHRoaXMuZWxTdW1TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmVsU3VtQWNjdXJhY3kudGV4dENvbnRlbnQgPSBgJHthY2N1cmFjeVBjdH0lYDtcbiAgICB0aGlzLmVsU3VtQ2xlYXJlZC50ZXh0Q29udGVudCA9IGAke2NsZWFyZWR9IC8gJHtBVURJVF9DQVNFUy5sZW5ndGh9YDtcbiAgICB0aGlzLmVsU3VtQmVzdFJlY29yZC50ZXh0Q29udGVudCA9IGBBTEwtVElNRSBCRVNUOiAke3RoaXMuc2F2ZWRTdGF0cy5iZXN0U2NvcmV9IFBUU2A7XG5cbiAgICB0aGlzLmVsU3VtTGVkZ2VyLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgQVVESVRfQ0FTRVMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGMgPSBBVURJVF9DQVNFU1tpXTtcbiAgICAgIGNvbnN0IHJlcyA9IHRoaXMucmVzdWx0c1tpXTtcbiAgICAgIGNvbnN0IHJvdyA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcm93LmNsYXNzTmFtZSA9ICdsZWRnZXItcm93JztcblxuICAgICAgY29uc3QgdGFnID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgdGFnLmNsYXNzTmFtZSA9ICdsZWRnZXItdGFnJztcbiAgICAgIHRhZy50ZXh0Q29udGVudCA9IGAke2MuaXNzdWVOdW1iZXJ9IFx1MDBCNyAke2MuZmxhd1RhZ31gO1xuXG4gICAgICBjb25zdCBiYWRnZXMgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBiYWRnZXMuY2xhc3NOYW1lID0gJ2xlZGdlci1iYWRnZXMnO1xuXG4gICAgICBpZiAocmVzKSB7XG4gICAgICAgIGNvbnN0IHZTcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICB2U3Bhbi5jbGFzc05hbWUgPSByZXMudmVyZGljdENvcnJlY3QgPyAnb2stdGV4dCcgOiAnbWlzcy10ZXh0JztcbiAgICAgICAgdlNwYW4udGV4dENvbnRlbnQgPSByZXMudmVyZGljdENvcnJlY3QgPyAnQUxJR04gXHUyNzEzJyA6ICdBTElHTiBcdTI3MTcnO1xuXG4gICAgICAgIGNvbnN0IG1TcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBtU3Bhbi5jbGFzc05hbWUgPSByZXMubWVkaXVtQ29ycmVjdCA/ICdvay10ZXh0JyA6ICdtaXNzLXRleHQnO1xuICAgICAgICBtU3Bhbi50ZXh0Q29udGVudCA9IHJlcy5tZWRpdW1Db3JyZWN0ID8gJ01FRElVTSBcdTI3MTMnIDogJ01FRElVTSBcdTI3MTcnO1xuXG4gICAgICAgIGJhZGdlcy5hcHBlbmQodlNwYW4sIG1TcGFuKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IHVTcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICB1U3Bhbi5jbGFzc05hbWUgPSAnbWlzcy10ZXh0JztcbiAgICAgICAgdVNwYW4udGV4dENvbnRlbnQgPSAnVU5BVURJVEVEJztcbiAgICAgICAgYmFkZ2VzLmFwcGVuZENoaWxkKHVTcGFuKTtcbiAgICAgIH1cblxuICAgICAgcm93LmFwcGVuZCh0YWcsIGJhZGdlcyk7XG4gICAgICB0aGlzLmVsU3VtTGVkZ2VyLmFwcGVuZENoaWxkKHJvdyk7XG4gICAgfVxuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcCcpPy5jbGFzc0xpc3QucmVtb3ZlKCdpcy1wbGF5aW5nJyk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JhY2tkcm9wLWNhbnZhcycpPy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsT3ZlcmxheVN1bW1hcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5hdWRpby5wbGF5KHRpbWVkT3V0ID8gJ2Vycm9yJyA6ICdwcmVzcycsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIHRoaXMuZWxQcm9vZkNvdW50ZXIudGV4dENvbnRlbnQgPSBgUFJPT0YgJHtNYXRoLm1pbih0aGlzLmNhc2VJbmRleCArIDEsIEFVRElUX0NBU0VTLmxlbmd0aCl9IC8gJHtBVURJVF9DQVNFUy5sZW5ndGh9YDtcbiAgICB0aGlzLmVsSHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5lbEh1ZFN0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnN0cmVhayk7XG5cbiAgICBjb25zdCBzZWNzID0gTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZykpO1xuICAgIGNvbnN0IG1tID0gU3RyaW5nKE1hdGguZmxvb3Ioc2VjcyAvIDYwKSkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICBjb25zdCBzcyA9IFN0cmluZyhzZWNzICUgNjApLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgdGhpcy5lbERlYWRsaW5lVGltZS50ZXh0Q29udGVudCA9IGAke21tfToke3NzfWA7XG5cbiAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsICh0aGlzLnRpbWVSZW1haW5pbmcgLyBTSElGVF9TRUNPTkRTKSAqIDEwMCkpO1xuICAgIHRoaXMuZWxEZWFkbGluZUZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3R9JWA7XG5cbiAgICBjb25zdCBpc1VyZ2VudCA9IHRoaXMudGltZVJlbWFpbmluZyA8PSAxNTtcbiAgICBjb25zdCBpc1dhcm4gPSAhaXNVcmdlbnQgJiYgdGhpcy50aW1lUmVtYWluaW5nIDw9IDQ1O1xuICAgIHRoaXMuZWxEZWFkbGluZVRpbWUuY2xhc3NMaXN0LnRvZ2dsZSgnd2FybicsIGlzV2Fybik7XG4gICAgdGhpcy5lbERlYWRsaW5lVGltZS5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCBpc1VyZ2VudCk7XG4gICAgdGhpcy5lbERlYWRsaW5lRmlsbC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuJywgaXNXYXJuKTtcbiAgICB0aGlzLmVsRGVhZGxpbmVGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIGlzVXJnZW50KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuYmFja2Ryb3AudXBkYXRlKGR0KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5jaGFydC51cGRhdGUoZHQpO1xuICAgICAgaWYgKCF0aGlzLmluRmVlZGJhY2spIHtcbiAgICAgICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gZHQpO1xuICAgICAgICBjb25zdCB3aG9sZSA9IE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpO1xuICAgICAgICBpZiAod2hvbGUgPCB0aGlzLmxhc3RXaG9sZVNlY29uZCkge1xuICAgICAgICAgIHRoaXMubGFzdFdob2xlU2Vjb25kID0gd2hvbGU7XG4gICAgICAgICAgaWYgKHdob2xlID4gMCAmJiB3aG9sZSA8PSAxNSkge1xuICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdkZWFkbGluZScsIHsgdm9sdW1lOiAwLjQgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICAgIHRoaXMuZmluaXNoU2hpZnQodHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlYWRvbmx5IGxvb3AgPSAobm93OiBudW1iZXIpOiB2b2lkID0+IHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgKG5vdyAtIHRoaXMubGFzdFRpbWVzdGFtcCkgLyAxMDAwKSk7XG4gICAgdGhpcy5sYXN0VGltZXN0YW1wID0gbm93O1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgdG90YWxDaGVja3MgPSBNYXRoLm1heCgxLCB0aGlzLnJlc3VsdHMubGVuZ3RoICogMik7XG4gICAgY29uc3QgY29ycmVjdFZlcmRpY3RzID0gdGhpcy5yZXN1bHRzLmZpbHRlcigocikgPT4gci52ZXJkaWN0Q29ycmVjdCkubGVuZ3RoO1xuICAgIGNvbnN0IGNvcnJlY3RNZWRpdW1zID0gdGhpcy5yZXN1bHRzLmZpbHRlcigocikgPT4gci5tZWRpdW1Db3JyZWN0KS5sZW5ndGg7XG4gICAgY29uc3QgYWNjdXJhY3lQY3QgPVxuICAgICAgdGhpcy5yZXN1bHRzLmxlbmd0aCA9PT0gMFxuICAgICAgICA/IDEwMFxuICAgICAgICA6IE1hdGgucm91bmQoKChjb3JyZWN0VmVyZGljdHMgKyBjb3JyZWN0TWVkaXVtcykgLyB0b3RhbENoZWNrcykgKiAxMDApO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGNhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICB0b3RhbENhc2VzOiBBVURJVF9DQVNFUy5sZW5ndGgsXG4gICAgICB0aW1lUmVtYWluaW5nOiBOdW1iZXIodGhpcy50aW1lUmVtYWluaW5nLnRvRml4ZWQoMikpLFxuICAgICAgbWF4VGltZTogU0hJRlRfU0VDT05EUyxcbiAgICAgIGluRmVlZGJhY2s6IHRoaXMuaW5GZWVkYmFjayxcbiAgICAgIHNlbGVjdGVkVmVyZGljdDogdGhpcy5zZWxlY3RlZFZlcmRpY3QsXG4gICAgICBzZWxlY3RlZE1lZGl1bTogdGhpcy5zZWxlY3RlZE1lZGl1bSxcbiAgICAgIHRvb2wxQWN0aXZlOiB0aGlzLnRvb2wxQWN0aXZlLFxuICAgICAgdG9vbDJBY3RpdmU6IHRoaXMudG9vbDJBY3RpdmUsXG4gICAgICBhY2N1cmFjeVBjdCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjYXNlc0NsZWFyZWQ6IHRoaXMucmVzdWx0cy5sZW5ndGgsXG4gICAgICAgIGNvcnJlY3RWZXJkaWN0cyxcbiAgICAgICAgY29ycmVjdE1lZGl1bXMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGV4cG9zZUhhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgc2VsZi5sYXN0VGltZXN0YW1wID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5zdGFydFNoaWZ0KCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cbiAgbmV3IEZhY3REZXNrR2FtZSgpO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB7XG4gICAgdm9pZCBib290KCk7XG4gIH0pO1xufSBlbHNlIHtcbiAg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
