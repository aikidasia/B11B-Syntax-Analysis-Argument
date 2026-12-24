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

  // src/assets.ts
  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  async function loadAllImages() {
    const [deskBg, paperSheet, crumpledPaper, stampApproved, coffeeCup, fountainPen] = await Promise.all([
      loadImage("assets/backgrounds/desk_bg.png"),
      loadImage("assets/backgrounds/paper_sheet.png"),
      loadImage("assets/sprites/crumpled_paper.png"),
      loadImage("assets/sprites/stamp_approved.png"),
      loadImage("assets/sprites/coffee_cup.png"),
      loadImage("assets/sprites/fountain_pen.png")
    ]);
    return {
      deskBg,
      paperSheet,
      crumpledPaper,
      stampApproved,
      coffeeCup,
      fountainPen
    };
  }
  var SoundBank = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "cite_sort_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_desk.mp3",
        pickup: "assets/audio/pickup.wav",
        snap: "assets/audio/snap.wav",
        tick_ok: "assets/audio/tick_ok.wav",
        publish: "assets/audio/publish.wav",
        crumple: "assets/audio/crumple.wav",
        shift_complete: "assets/audio/shift_complete.wav",
        clock_tick: "assets/audio/clock_tick.wav",
        ui_click: "assets/audio/ui_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, rate = 1) {
      this.audio.playSfx(key, { rate, jitter: key === "snap" || key === "pickup" ? 0.04 : 0 });
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/data/citations.ts
  var MILESTONE_RANKS = [
    { title: "Junior Proofreader", minReputation: 0, badgeColor: "#5B7A67" },
    { title: "Desk Copy-Editor", minReputation: 450, badgeColor: "#2E7D5B" },
    { title: "Senior Bibliographer", minReputation: 1050, badgeColor: "#1E6B7B" },
    { title: "Managing Editor", minReputation: 1850, badgeColor: "#9C6F23" },
    { title: "Chief Citation Fellow", minReputation: 2900, badgeColor: "#8B3A2B" }
  ];
  function getRankForReputation(rep) {
    let current = MILESTONE_RANKS[0];
    for (const rank of MILESTONE_RANKS) {
      if (rep >= rank.minReputation) {
        current = rank;
      }
    }
    return current;
  }
  function getNextRank(rep) {
    for (const rank of MILESTONE_RANKS) {
      if (rep < rank.minReputation) {
        return rank;
      }
    }
    return null;
  }
  var MLA_CITATIONS = [
    {
      id: "mla-garcia",
      style: "MLA",
      sourceType: "Web Article",
      sortKey: "garcia",
      slots: [
        { role: "author", label: "Author", text: "Garcia, Elena", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Article Title", text: "Urban Bees on Rooftops", prefixPunct: "\u201C", suffixPunct: ".\u201D" },
        { role: "container", label: "Website", text: "Civic Ecology Weekly", italic: true, prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Date", text: "14 May 2024", prefixPunct: "", suffixPunct: "," },
        { role: "url", label: "URL", text: "civicecology.org/rooftop-bees", mono: true, prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Garcia 42)",
      excerpt: "Rooftop clover beds boosted neighborhood bee visits by thirty percent ____."
    },
    {
      id: "mla-brooks",
      style: "MLA",
      sourceType: "Print Book",
      sortKey: "brooks",
      slots: [
        { role: "author", label: "Author", text: "Brooks, Jordan", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Book Title", text: "Maps of the Ancient Seas", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "publisher", label: "Publisher", text: "Harbor Press", prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Year", text: "2022", prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Brooks 118)",
      excerpt: "Early harbor charts relied on knotted ropes and coastal landmarks ____."
    },
    {
      id: "mla-tanaka",
      style: "MLA",
      sourceType: "Web Article",
      sortKey: "tanaka",
      slots: [
        { role: "author", label: "Author", text: "Tanaka, Kenji", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Article Title", text: "Origami Hinges in Space", prefixPunct: "\u201C", suffixPunct: ".\u201D" },
        { role: "container", label: "Website", text: "Orbital Design Review", italic: true, prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Date", text: "8 Nov. 2023", prefixPunct: "", suffixPunct: "," },
        { role: "url", label: "URL", text: "orbitaldesign.org/origami", mono: true, prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Tanaka 19)",
      excerpt: "Foldable solar panels unpack smoothly without heavy metal joints ____."
    },
    {
      id: "mla-okafor",
      style: "MLA",
      sourceType: "Web Article",
      sortKey: "okafor",
      slots: [
        { role: "author", label: "Author", text: "Okafor, David", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Article Title", text: "Acoustic Reefs at Dawn", prefixPunct: "\u201C", suffixPunct: ".\u201D" },
        { role: "container", label: "Website", text: "Marine Field Notes", italic: true, prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Date", text: "3 Mar. 2025", prefixPunct: "", suffixPunct: "," },
        { role: "url", label: "URL", text: "marinefield.org/coral-sound", mono: true, prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Okafor 7)",
      excerpt: "Healthy coral reefs crackle with shrimp clicks that guide young fish home ____."
    },
    {
      id: "mla-alvarez",
      style: "MLA",
      sourceType: "Print Book",
      sortKey: "alvarez",
      slots: [
        { role: "author", label: "Author", text: "Alvarez, Mateo", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Book Title", text: "Glaciers of the High Andes", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "publisher", label: "Publisher", text: "Summit Books", prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Year", text: "2021", prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Alvarez 64)",
      excerpt: "Ice cores preserve volcanic ash layers from centuries of mountain eruptions ____."
    },
    {
      id: "mla-hassan",
      style: "MLA",
      sourceType: "Web Article",
      sortKey: "hassan",
      slots: [
        { role: "author", label: "Author", text: "Hassan, Nadia", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Article Title", text: "Solar Microgrids for Islands", prefixPunct: "\u201C", suffixPunct: ".\u201D" },
        { role: "container", label: "Website", text: "Clean Grid Digest", italic: true, prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Date", text: "22 Aug. 2024", prefixPunct: "", suffixPunct: "," },
        { role: "url", label: "URL", text: "cleangrid.org/islands", mono: true, prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Hassan 31)",
      excerpt: "Battery banks allow coastal towns to keep clinics powered during storms ____."
    },
    {
      id: "mla-lindqvist",
      style: "MLA",
      sourceType: "Web Article",
      sortKey: "lindqvist",
      slots: [
        { role: "author", label: "Author", text: "Lindqvist, Hannah", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Article Title", text: "Tracking Arctic Terns", prefixPunct: "\u201C", suffixPunct: ".\u201D" },
        { role: "container", label: "Website", text: "Flyway Journal", italic: true, prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Date", text: "19 Jan. 2024", prefixPunct: "", suffixPunct: "," },
        { role: "url", label: "URL", text: "flywayjournal.org/terns", mono: true, prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Lindqvist 55)",
      excerpt: "Tiny geolocators reveal the longest pole-to-pole migration on Earth ____."
    },
    {
      id: "mla-novak",
      style: "MLA",
      sourceType: "Print Book",
      sortKey: "novak",
      slots: [
        { role: "author", label: "Author", text: "Novak, Claire", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Book Title", text: "Glassworks of the Bronze Age", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "publisher", label: "Publisher", text: "Kiln & Loom", prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Year", text: "2020", prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Novak 93)",
      excerpt: "Cobalt pigments traded across river routes gave early beads their deep blue hue ____."
    },
    {
      id: "mla-patel",
      style: "MLA",
      sourceType: "Web Article",
      sortKey: "patel",
      slots: [
        { role: "author", label: "Author", text: "Patel, Priya", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Article Title", text: "Mycelium Bricks in Architecture", prefixPunct: "\u201C", suffixPunct: ".\u201D" },
        { role: "container", label: "Website", text: "Timber & Earth", italic: true, prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Date", text: "6 Oct. 2024", prefixPunct: "", suffixPunct: "," },
        { role: "url", label: "URL", text: "timberearth.org/mycelium", mono: true, prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Patel 14)",
      excerpt: "Fungal root networks bind agricultural husks into lightweight acoustic panels ____."
    },
    {
      id: "mla-sato",
      style: "MLA",
      sourceType: "Web Article",
      sortKey: "sato",
      slots: [
        { role: "author", label: "Author", text: "Sato, Ren", prefixPunct: "", suffixPunct: "." },
        { role: "title", label: "Article Title", text: "Volcanic Vents on the Seafloor", prefixPunct: "\u201C", suffixPunct: ".\u201D" },
        { role: "container", label: "Website", text: "Abyssal Atlas", italic: true, prefixPunct: "", suffixPunct: "," },
        { role: "date", label: "Date", text: "11 Feb. 2025", prefixPunct: "", suffixPunct: "," },
        { role: "url", label: "URL", text: "abyssalatlas.org/vents", mono: true, prefixPunct: "", suffixPunct: "." }
      ],
      inTextTag: "(Sato 28)",
      excerpt: "Mineral chimneys nourish tube worms miles below the reach of sunlight ____."
    }
  ];
  var APA_CITATIONS = [
    {
      id: "apa-chen",
      style: "APA",
      sourceType: "Journal Article",
      sortKey: "chen",
      slots: [
        { role: "author", label: "Author", text: "Chen, M.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2023", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Kinetic origami in micro-robotics", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Journal", text: "Journal of Kinetic Design", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://kineticdesign.org/origami", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Chen, 2023)",
      excerpt: "Paper-inspired flexures reduce joint wear inside surgical micro-tools ____."
    },
    {
      id: "apa-morales",
      style: "APA",
      sourceType: "Web Article",
      sortKey: "morales",
      slots: [
        { role: "author", label: "Author", text: "Morales, S.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2024", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Rain gardens and urban flood control", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Website", text: "Watershed Science Hub", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://watershedhub.org/rain-gardens", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Morales, 2024)",
      excerpt: "Native sedge basins absorb storm runoff before it overwhelms city drains ____."
    },
    {
      id: "apa-keller",
      style: "APA",
      sourceType: "Journal Article",
      sortKey: "keller",
      slots: [
        { role: "author", label: "Author", text: "Keller, A.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2022", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Memory palaces in middle-school study", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Journal", text: "Learning Science Quarterly", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://learnsci.org/memory-palace", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Keller, 2022)",
      excerpt: "Linking vocabulary to familiar room layouts improved recall after two weeks ____."
    },
    {
      id: "apa-mensah",
      style: "APA",
      sourceType: "Web Article",
      sortKey: "mensah",
      slots: [
        { role: "author", label: "Author", text: "Mensah, K.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2025", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Listening to whales with fiber cables", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Website", text: "Ocean Acoustics Today", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://oceanacoustics.org/cables", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Mensah, 2025)",
      excerpt: "Undersea telecom fibers double as quiet listening arrays for whale songs ____."
    },
    {
      id: "apa-dubois",
      style: "APA",
      sourceType: "Journal Article",
      sortKey: "dubois",
      slots: [
        { role: "author", label: "Author", text: "Dubois, L.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2021", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Tree rings and medieval drought maps", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Journal", text: "Historical Climate Notes", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://climatehistory.org/rings", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Dubois, 2021)",
      excerpt: "Narrow oak growth rings align closely with fourteenth-century harvest records ____."
    },
    {
      id: "apa-farah",
      style: "APA",
      sourceType: "Web Article",
      sortKey: "farah",
      slots: [
        { role: "author", label: "Author", text: "Farah, R.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2024", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Bioluminescent fungi in damp forests", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Website", text: "Canopy Field Archive", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://canopyarchive.org/glow-fungi", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Farah, 2024)",
      excerpt: "Soft green lantern glow attracts nocturnal beetles that scatter fungal spores ____."
    },
    {
      id: "apa-williams",
      style: "APA",
      sourceType: "Journal Article",
      sortKey: "williams",
      slots: [
        { role: "author", label: "Author", text: "Williams, T.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2023", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Cool pavements in desert neighborhoods", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Journal", text: "Urban Heat Review", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://urbanheatreview.org/cool-roads", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Williams, 2023)",
      excerpt: "Reflective street coatings lowered afternoon asphalt temperatures by six degrees ____."
    },
    {
      id: "apa-park",
      style: "APA",
      sourceType: "Web Article",
      sortKey: "park",
      slots: [
        { role: "author", label: "Author", text: "Park, J.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2025", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Bamboo bridges and tensile strength", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Website", text: "Structural Craft Weekly", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://structuralcraft.org/bamboo", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Park, 2025)",
      excerpt: "Laminated bamboo culms flex gracefully under monsoon wind gusts ____."
    },
    {
      id: "apa-rossi",
      style: "APA",
      sourceType: "Journal Article",
      sortKey: "rossi",
      slots: [
        { role: "author", label: "Author", text: "Rossi, C.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2022", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Restoring ink on parchment scrolls", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Journal", text: "Archival Imaging Letters", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://archivalimaging.org/scrolls", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Rossi, 2022)",
      excerpt: "Multispectral cameras uncover faded marginal notes without touching the vellum ____."
    },
    {
      id: "apa-zhao",
      style: "APA",
      sourceType: "Web Article",
      sortKey: "zhao",
      slots: [
        { role: "author", label: "Author", text: "Zhao, Y.", prefixPunct: "", suffixPunct: "" },
        { role: "date", label: "Year", text: "2024", prefixPunct: "(", suffixPunct: ")." },
        { role: "title", label: "Article Title", text: "Kelp forests as coastal carbon sinks", prefixPunct: "", suffixPunct: "." },
        { role: "container", label: "Website", text: "Pacific Kelp Monitor", italic: true, prefixPunct: "", suffixPunct: "." },
        { role: "url", label: "URL", text: "https://pacifickelp.org/carbon-sinks", mono: true, prefixPunct: "", suffixPunct: "" }
      ],
      inTextTag: "(Zhao, 2024)",
      excerpt: "Giant kelp blades grow up to half a meter per day in nutrient-rich currents ____."
    }
  ];
  function formatEntryPlainSegments(entry) {
    const segs = [];
    entry.slots.forEach((slot, idx) => {
      if (idx > 0) {
        segs.push({ text: " " });
      }
      if (slot.prefixPunct) {
        segs.push({ text: slot.prefixPunct });
      }
      segs.push({ text: slot.text, italic: slot.italic, mono: slot.mono });
      if (slot.suffixPunct) {
        segs.push({ text: slot.suffixPunct });
      }
    });
    return segs;
  }

  // src/storage.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    reputation: 0,
    totalPublished: 0,
    bestShift: 0,
    preferredMode: "MIXED"
  };
  var SAVE_KEY = "cite_sort_save_v1";
  function isValidMode(val) {
    return val === "MLA" || val === "APA" || val === "MIXED";
  }
  async function loadPlayerSave() {
    try {
      const raw = await loadState(SAVE_KEY, DEFAULT_SAVE);
      if (!raw || typeof raw !== "object") {
        return { ...DEFAULT_SAVE };
      }
      return {
        schemaVersion: 1,
        highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
        reputation: Number.isFinite(raw.reputation) ? Math.max(0, Number(raw.reputation)) : 0,
        totalPublished: Number.isFinite(raw.totalPublished) ? Math.max(0, Number(raw.totalPublished)) : 0,
        bestShift: Number.isFinite(raw.bestShift) ? Math.max(0, Number(raw.bestShift)) : 0,
        preferredMode: isValidMode(raw.preferredMode) ? raw.preferredMode : "MIXED"
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }
  async function persistPlayerSave(data) {
    try {
      await saveState(SAVE_KEY, data);
    } catch {
    }
  }

  // src/game/DeskGame.ts
  var MAX_DRAFT_PILE = 5;
  function hitTest(r, x, y) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }
  function shuffle(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  var DeskGame = class {
    canvas;
    ctx;
    images;
    sounds;
    save;
    width = 1280;
    height = 720;
    dpr = 1;
    paperPattern = null;
    screen = "title";
    mode = "MIXED";
    style = "MLA";
    phase = "build";
    paused = false;
    shift = 1;
    score = 0;
    streak = 0;
    reputation = 0;
    shiftRepGained = 0;
    shiftErrors = 0;
    shiftPublished = 0;
    shiftMatchesDone = 0;
    timeMax = 110;
    timeRemaining = 110;
    lastTickSecond = 999;
    draftPile = 0;
    showHints = true;
    milestoneUnlocked = null;
    gameOverReason = "Shift clock expired!";
    // Shift data
    shiftEntries = [];
    citationIndex = 0;
    tiles = [];
    slots = [];
    citationClearDelay = 0;
    // Match phase data
    sortedEntries = [];
    matchOrder = [];
    matchIndex = 0;
    matchRows = [];
    matchTagRect = { x: 0, y: 0, w: 160, h: 42 };
    draggingMatchTag = false;
    matchTagDragX = 0;
    matchTagDragY = 0;
    matchTagOffsetX = 0;
    matchTagOffsetY = 0;
    matchClearDelay = 0;
    // Pointer & drag state
    pointerX = 0;
    pointerY = 0;
    isCoarsePointer = false;
    activePointerId = null;
    draggingTile = null;
    dragOffsetX = 0;
    dragOffsetY = 0;
    dragStartX = 0;
    dragStartY = 0;
    dragMoved = false;
    selectedTileId = null;
    hoveredSlotIndex = null;
    hoveredMatchIdx = null;
    // Layout rects
    buttons = [];
    sheetRect = { x: 0, y: 0, w: 800, h: 520 };
    draftPileAnchor = { x: 1180, y: 600 };
    // Visual juice
    timeElapsed = 0;
    shakeTimer = 0;
    floatingTexts = [];
    crumples = [];
    stampEffect = null;
    particles = [];
    feedbackBanner = null;
    // Gamepad polling
    prevGamepadButtons = [];
    constructor(canvas, images, sounds, save) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not acquire 2D canvas context");
      this.ctx = ctx;
      this.images = images;
      this.sounds = sounds;
      this.save = save;
      this.mode = save.preferredMode;
      this.reputation = save.reputation;
      this.isCoarsePointer = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      if (this.images.paperSheet) {
        this.paperPattern = this.ctx.createPattern(this.images.paperSheet, "repeat");
      }
      this.resize();
      this.bindEvents();
    }
    getState() {
      const rank = getRankForReputation(this.reputation).title;
      return {
        screen: this.screen,
        mode: this.mode,
        style: this.style,
        phase: this.phase,
        shift: this.shift,
        score: this.score,
        highScore: Math.max(this.save.highScore, this.score),
        reputation: this.reputation,
        rank,
        streak: this.streak,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        timeMax: this.timeMax,
        draftPile: this.draftPile,
        maxDraftPile: MAX_DRAFT_PILE,
        lives: Math.max(0, MAX_DRAFT_PILE - this.draftPile),
        citationIndex: this.citationIndex,
        citationsTarget: this.shiftEntries.length,
        matchIndex: this.matchIndex,
        matchesTarget: this.matchOrder.length,
        muted: this.sounds.isMuted(),
        player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) }
      };
    }
    setPaused(p) {
      this.paused = p;
    }
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
      this.height = Math.max(240, Math.round(rect.height || window.innerHeight || 720));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.recomputeLayout();
    }
    startShift(overrideMode, shiftNumber = 1) {
      if (overrideMode) {
        this.mode = overrideMode;
        this.save.preferredMode = overrideMode;
      }
      this.shift = shiftNumber;
      if (shiftNumber === 1) {
        this.score = 0;
        this.streak = 0;
      }
      this.shiftRepGained = 0;
      this.shiftErrors = 0;
      this.shiftPublished = 0;
      this.shiftMatchesDone = 0;
      this.draftPile = 0;
      this.milestoneUnlocked = null;
      this.selectedTileId = null;
      this.draggingTile = null;
      this.draggingMatchTag = false;
      this.citationClearDelay = 0;
      this.matchClearDelay = 0;
      this.crumples = [];
      this.stampEffect = null;
      this.feedbackBanner = null;
      if (this.mode === "MLA") {
        this.style = "MLA";
      } else if (this.mode === "APA") {
        this.style = "APA";
      } else {
        this.style = this.shift % 2 === 1 ? "MLA" : "APA";
      }
      const count = this.shift === 1 ? 3 : 4;
      this.timeMax = Math.max(80, 120 - (this.shift - 1) * 6);
      this.timeRemaining = this.timeMax;
      this.lastTickSecond = Math.ceil(this.timeRemaining);
      this.showHints = this.shift <= 2;
      const pool = this.style === "MLA" ? MLA_CITATIONS : APA_CITATIONS;
      this.shiftEntries = shuffle(pool).slice(0, count);
      this.citationIndex = 0;
      this.phase = "build";
      this.screen = "playing";
      this.setupCitationBuilder(this.shiftEntries[0]);
      this.recomputeLayout();
    }
    setupCitationBuilder(entry) {
      this.selectedTileId = null;
      this.draggingTile = null;
      this.hoveredSlotIndex = null;
      this.slots = entry.slots.map((s, idx) => ({
        index: idx,
        rect: { x: 0, y: 0, w: 120, h: 48 },
        prefixPunct: s.prefixPunct,
        suffixPunct: s.suffixPunct,
        label: s.label,
        italic: s.italic,
        validated: false,
        errorTimer: 0,
        tickPop: 0
      }));
      const rawTiles = entry.slots.map((s, idx) => ({
        id: `${entry.id}-tile-${idx}`,
        slotIndex: idx,
        text: s.text,
        italic: s.italic,
        mono: s.mono,
        placedSlot: null,
        locked: false,
        homeX: 0,
        homeY: 0,
        x: 0,
        y: 0,
        w: 140,
        h: 44,
        shakeTimer: 0
      }));
      let scrambled = shuffle(rawTiles);
      if (scrambled.every((t, i) => t.slotIndex === i) && scrambled.length > 1) {
        [scrambled[0], scrambled[1]] = [scrambled[1], scrambled[0]];
      }
      this.tiles = scrambled;
      this.layoutBuildPhase();
    }
    startMatchPhase() {
      this.phase = "match";
      this.selectedTileId = null;
      this.draggingTile = null;
      this.draggingMatchTag = false;
      this.hoveredMatchIdx = null;
      this.sortedEntries = [...this.shiftEntries].sort(
        (a, b) => a.sortKey.localeCompare(b.sortKey)
      );
      this.matchOrder = shuffle([...this.sortedEntries]);
      this.matchIndex = 0;
      this.matchRows = this.sortedEntries.map((entry) => ({
        entry,
        rect: { x: 0, y: 0, w: 600, h: 48 },
        matched: false,
        errorTimer: 0,
        tickPop: 0
      }));
      this.setBanner(
        this.style === "MLA" ? "Phase 2: Match In-Text Tags to Works Cited!" : "Phase 2: Match In-Text Tags to References!",
        "#1F8A5B",
        2.6
      );
      this.layoutMatchPhase();
    }
    setBanner(text, color, duration = 2) {
      this.feedbackBanner = { text, color, timer: duration };
    }
    isCompact() {
      return this.height < 500 || this.width < 760;
    }
    recomputeLayout() {
      const compact = this.isCompact();
      const hudH = compact ? 42 : 54;
      const padX = compact ? 14 : 28;
      const padBottom = compact ? 10 : 20;
      const hasSideDesk = this.width >= 1060 && !compact;
      const maxSheetW = hasSideDesk ? Math.min(880, this.width - 260) : Math.min(960, this.width - padX * 2);
      const sheetX = Math.round((this.width - maxSheetW) / 2);
      const sheetY = hudH + (compact ? 6 : 14);
      const sheetH = Math.max(260, this.height - sheetY - padBottom);
      this.sheetRect = { x: sheetX, y: sheetY, w: maxSheetW, h: sheetH };
      if (hasSideDesk) {
        this.draftPileAnchor = {
          x: Math.round((sheetX + maxSheetW + this.width) / 2),
          y: sheetY + sheetH - 76
        };
      } else {
        this.draftPileAnchor = {
          x: this.width - 135,
          y: hudH / 2 + 4
        };
      }
      if (this.screen === "playing") {
        if (this.phase === "build") {
          this.layoutBuildPhase();
        } else {
          this.layoutMatchPhase();
        }
      }
    }
    measureTileWidth(text, italic, mono, fontSize = 16) {
      this.ctx.save();
      this.ctx.font = mono ? `400 ${Math.max(12, fontSize - 2)}px "Space Mono", monospace` : `${italic ? "italic " : ""}400 ${fontSize}px "Spectral", Georgia, serif`;
      const w = this.ctx.measureText(text).width;
      this.ctx.restore();
      return Math.ceil(w) + 26;
    }
    layoutBuildPhase() {
      if (this.slots.length === 0) return;
      const compact = this.isCompact();
      const s = this.sheetRect;
      const innerPad = compact ? 14 : 26;
      const headerH = compact ? 34 : 46;
      const footerH = compact ? 44 : 56;
      const availW = s.w - innerPad * 2;
      const fontSize = compact ? 14 : 17;
      const slotH = compact ? 40 : 50;
      const tileH = compact ? 38 : 46;
      const entry = this.shiftEntries[this.citationIndex];
      const punctPad = compact ? 16 : 20;
      const slotWidths = this.slots.map((slot, i) => {
        const def = entry?.slots[i];
        const textW = def ? this.measureTileWidth(def.text, def.italic, def.mono, fontSize) : 130;
        return clamp(Math.max(textW, compact ? 96 : 124), 90, Math.min(285, availW - 40));
      });
      const rows = [];
      let curRow = [];
      let curW = 0;
      for (let i = 0; i < this.slots.length; i++) {
        const pLeft = this.slots[i].prefixPunct ? punctPad : 4;
        const pRight = this.slots[i].suffixPunct ? punctPad : 6;
        const itemW = slotWidths[i] + pLeft + pRight + 8;
        if (curRow.length > 0 && curW + itemW > availW) {
          rows.push(curRow);
          curRow = [i];
          curW = itemW;
        } else {
          curRow.push(i);
          curW += itemW;
        }
      }
      if (curRow.length > 0) rows.push(curRow);
      const gridTop = s.y + headerH + (compact ? 12 : 24);
      const rowGap = compact ? 12 : 18;
      const gridTotalH = rows.length * slotH + (rows.length - 1) * rowGap;
      rows.forEach((rowIndices, rIdx) => {
        const rowTotalW = rowIndices.reduce((acc, idx) => {
          const pLeft = this.slots[idx].prefixPunct ? punctPad : 4;
          const pRight = this.slots[idx].suffixPunct ? punctPad : 6;
          return acc + slotWidths[idx] + pLeft + pRight + 8;
        }, 0);
        let cursorX = s.x + innerPad + Math.max(0, (availW - rowTotalW) / 2);
        const rowY = gridTop + rIdx * (slotH + rowGap);
        for (const idx of rowIndices) {
          const slot = this.slots[idx];
          const pLeft = slot.prefixPunct ? punctPad : 4;
          const pRight = slot.suffixPunct ? punctPad : 6;
          cursorX += pLeft;
          slot.rect = {
            x: Math.round(cursorX),
            y: Math.round(rowY),
            w: Math.round(slotWidths[idx]),
            h: slotH
          };
          cursorX += slotWidths[idx] + pRight + 8;
        }
      });
      const trayTop = gridTop + gridTotalH + (compact ? 22 : 38);
      const trayAvailH = s.y + s.h - footerH - trayTop - 6;
      const tileWidths = this.tiles.map(
        (t) => clamp(this.measureTileWidth(t.text, t.italic, t.mono, fontSize), 94, Math.min(275, availW - 20))
      );
      const tRows = [];
      let tCur = [];
      let tCurW = 0;
      const tGapX = compact ? 10 : 14;
      const tGapY = compact ? 8 : 14;
      for (let i = 0; i < this.tiles.length; i++) {
        const tw = tileWidths[i];
        if (tCur.length > 0 && tCurW + tw + tGapX > availW) {
          tRows.push(tCur);
          tCur = [i];
          tCurW = tw;
        } else {
          tCur.push(i);
          tCurW += (tCur.length > 1 ? tGapX : 0) + tw;
        }
      }
      if (tCur.length > 0) tRows.push(tCur);
      const totalTrayH = tRows.length * tileH + (tRows.length - 1) * tGapY;
      const trayStartY = trayTop + Math.min(compact ? 18 : 36, Math.max(0, (trayAvailH - totalTrayH) / 2));
      tRows.forEach((rowIndices, rIdx) => {
        const rowW = rowIndices.reduce((acc, idx) => acc + tileWidths[idx], 0) + (rowIndices.length - 1) * tGapX;
        let cx = s.x + innerPad + Math.max(0, (availW - rowW) / 2);
        const cy = trayStartY + rIdx * (tileH + tGapY);
        for (const idx of rowIndices) {
          const tile = this.tiles[idx];
          tile.w = Math.round(tileWidths[idx]);
          tile.h = tileH;
          tile.homeX = Math.round(cx);
          tile.homeY = Math.round(cy);
          if (tile !== this.draggingTile) {
            if (tile.placedSlot !== null && this.slots[tile.placedSlot]) {
              const sr = this.slots[tile.placedSlot].rect;
              tile.x = sr.x + (sr.w - tile.w) / 2;
              tile.y = sr.y + (sr.h - tile.h) / 2;
            } else {
              tile.x = tile.homeX;
              tile.y = tile.homeY;
            }
          }
          cx += tileWidths[idx] + tGapX;
        }
      });
    }
    layoutMatchPhase() {
      const compact = this.isCompact();
      const s = this.sheetRect;
      const innerPad = compact ? 14 : 28;
      const availW = s.w - innerPad * 2;
      const headerH = compact ? 30 : 42;
      const excerptH = compact ? 68 : 96;
      const currentQ = this.matchOrder[this.matchIndex];
      const tagText = currentQ ? currentQ.inTextTag : "(Author 12)";
      const tagW = clamp(this.measureTileWidth(tagText, false, true, compact ? 14 : 16) + 12, 118, 220);
      const tagH = compact ? 36 : 44;
      this.matchTagRect = {
        x: Math.round(s.x + s.w - innerPad - tagW - 10),
        y: Math.round(s.y + headerH + 6 + (excerptH - tagH) / 2),
        w: Math.round(tagW),
        h: tagH
      };
      const bibHeaderY = s.y + headerH + excerptH + (compact ? 14 : 24);
      const rowsTop = bibHeaderY + (compact ? 22 : 34);
      const availRowsH = s.y + s.h - rowsTop - (compact ? 10 : 20);
      const n = Math.max(1, this.matchRows.length);
      const gap = compact ? 6 : 12;
      const rowH = clamp(Math.floor((availRowsH - gap * (n - 1)) / n), 44, compact ? 54 : 74);
      this.matchRows.forEach((row, i) => {
        row.rect = {
          x: Math.round(s.x + innerPad),
          y: Math.round(rowsTop + i * (rowH + gap)),
          w: Math.round(availW),
          h: rowH
        };
      });
    }
    update(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(dt, 0.1);
      this.timeElapsed += clampedDt;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
      }
      if (this.feedbackBanner) {
        this.feedbackBanner.timer -= clampedDt;
        if (this.feedbackBanner.timer <= 0) {
          this.feedbackBanner = null;
        }
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const f = this.floatingTexts[i];
        f.life += clampedDt;
        f.y += f.vy * clampedDt;
        if (f.life >= f.maxLife) this.floatingTexts.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += 260 * clampedDt;
        if (p.life >= p.maxLife) this.particles.splice(i, 1);
      }
      for (let i = this.crumples.length - 1; i >= 0; i--) {
        const c = this.crumples[i];
        c.t += clampedDt;
        c.rot += c.vrot * clampedDt;
        if (c.t >= c.duration) this.crumples.splice(i, 1);
      }
      if (this.stampEffect) {
        this.stampEffect.t += clampedDt;
        if (this.stampEffect.t >= this.stampEffect.duration) {
          this.stampEffect = null;
        }
      }
      this.pollGamepad();
      if (this.screen !== "playing") return;
      for (const slot of this.slots) {
        if (slot.errorTimer > 0) slot.errorTimer = Math.max(0, slot.errorTimer - clampedDt);
        if (slot.validated && slot.tickPop < 1) {
          slot.tickPop = Math.min(1, slot.tickPop + clampedDt * 5.5);
        }
      }
      for (const row of this.matchRows) {
        if (row.errorTimer > 0) row.errorTimer = Math.max(0, row.errorTimer - clampedDt);
        if (row.matched && row.tickPop < 1) {
          row.tickPop = Math.min(1, row.tickPop + clampedDt * 5.5);
        }
      }
      for (const tile of this.tiles) {
        if (tile.shakeTimer > 0) tile.shakeTimer = Math.max(0, tile.shakeTimer - clampedDt);
        if (tile !== this.draggingTile) {
          let tx = tile.homeX;
          let ty = tile.homeY;
          if (tile.placedSlot !== null && this.slots[tile.placedSlot]) {
            const sr = this.slots[tile.placedSlot].rect;
            tx = sr.x + (sr.w - tile.w) / 2;
            ty = sr.y + (sr.h - tile.h) / 2;
          }
          const lerp = 1 - Math.exp(-18 * clampedDt);
          tile.x += (tx - tile.x) * lerp;
          tile.y += (ty - tile.y) * lerp;
        }
      }
      if (this.citationClearDelay > 0) {
        this.citationClearDelay -= clampedDt;
        if (this.citationClearDelay <= 0) {
          this.advanceCitationOrPhase();
        }
        return;
      }
      if (this.matchClearDelay > 0) {
        this.matchClearDelay -= clampedDt;
        if (this.matchClearDelay <= 0) {
          this.advanceMatchOrFinishShift();
        }
        return;
      }
      this.timeRemaining = Math.max(0, this.timeRemaining - clampedDt);
      const sec = Math.ceil(this.timeRemaining);
      if (sec <= 15 && sec > 0 && sec < this.lastTickSecond) {
        this.sounds.play("clock_tick", sec <= 5 ? 1.18 : 1);
      }
      this.lastTickSecond = sec;
      if (this.timeRemaining <= 0) {
        this.triggerGameOver("Shift deadline passed!");
      }
    }
    pollGamepad() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (!pad) return;
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      const prevA = Boolean(this.prevGamepadButtons[0]);
      if (aPressed && !prevA) {
        this.handlePrimaryActionKey();
      }
      this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
    }
    handlePrimaryActionKey() {
      this.sounds.unlockAndStartBgm();
      if (this.screen === "title") {
        this.sounds.play("ui_click");
        this.startShift(this.mode, 1);
      } else if (this.screen === "shift_complete") {
        this.sounds.play("ui_click");
        this.startShift(this.mode, this.shift + 1);
      } else if (this.screen === "gameover") {
        this.sounds.play("ui_click");
        this.startShift(this.mode, 1);
      } else if (this.screen === "playing" && this.phase === "build") {
        if (this.areAllSlotsFilled()) {
          this.validateCurrentCitation();
        }
      }
    }
    areAllSlotsFilled() {
      if (this.slots.length === 0) return false;
      return this.slots.every((s) => this.getTileInSlot(s.index) !== void 0);
    }
    getTileInSlot(slotIdx) {
      return this.tiles.find((t) => t.placedSlot === slotIdx);
    }
    validateCurrentCitation() {
      if (this.citationClearDelay > 0) return;
      const filledCount = this.slots.filter((s) => this.getTileInSlot(s.index)).length;
      if (filledCount === 0) {
        this.setBanner("Place metadata tiles into the citation slots first!", "#9C6F23", 1.8);
        this.sounds.play("ui_click", 0.8);
        return;
      }
      let wrongCount = 0;
      let newlyCorrect = 0;
      for (const slot of this.slots) {
        const tile = this.getTileInSlot(slot.index);
        if (!tile) {
          slot.errorTimer = 0.65;
          wrongCount++;
        } else if (tile.slotIndex === slot.index) {
          if (!slot.validated) newlyCorrect++;
          slot.validated = true;
          tile.locked = true;
        } else {
          slot.errorTimer = 0.75;
          tile.shakeTimer = 0.5;
          this.spawnCrumple(
            slot.rect.x + slot.rect.w / 2,
            slot.rect.y + slot.rect.h / 2
          );
          tile.placedSlot = null;
          wrongCount++;
        }
      }
      if (wrongCount === 0) {
        this.streak++;
        this.shiftPublished++;
        const basePts = 150;
        const streakBonus = Math.min(4, this.streak - 1) * 30;
        const pts = basePts + streakBonus;
        const repGain = 65 + Math.min(3, this.streak - 1) * 15;
        this.score += pts;
        this.addReputation(repGain);
        this.timeRemaining = Math.min(this.timeMax, this.timeRemaining + 6);
        this.sounds.play("publish");
        const cx = this.sheetRect.x + this.sheetRect.w / 2;
        const cy = this.sheetRect.y + this.sheetRect.h * 0.36;
        this.stampEffect = { x: cx, y: cy, t: 0, duration: 0.95 };
        this.spawnInkBurst(cx, cy, "#1F8A5B", 22);
        this.spawnFloat(cx, cy - 34, `+${pts} pts  +6s`, "#1F8A5B", 22);
        if (this.streak >= 2) {
          this.spawnFloat(cx, cy - 62, `SPOTLESS STREAK \xD7${this.streak}!`, "#C8922E", 16);
        }
        this.setBanner("Citation Published! Crisp punctuation.", "#1F8A5B", 1.2);
        this.citationClearDelay = 0.95;
        this.saveProgress();
      } else {
        if (newlyCorrect > 0) {
          this.sounds.play("tick_ok", 1);
        }
        this.applyDraftPenalty(
          this.sheetRect.x + this.sheetRect.w / 2,
          this.sheetRect.y + this.sheetRect.h * 0.34,
          8,
          40,
          `${wrongCount} misplaced ${wrongCount === 1 ? "tile" : "tiles"} crumpled to Draft Pile!`
        );
      }
    }
    evaluateMatchSelection(rowIdx) {
      if (this.matchClearDelay > 0) return;
      const row = this.matchRows[rowIdx];
      const currentQ = this.matchOrder[this.matchIndex];
      if (!row || !currentQ || row.matched) return;
      const cx = row.rect.x + row.rect.w / 2;
      const cy = row.rect.y + row.rect.h / 2;
      if (row.entry.id === currentQ.id) {
        row.matched = true;
        this.streak++;
        this.shiftMatchesDone++;
        const pts = 120 + Math.min(4, this.streak - 1) * 25;
        this.score += pts;
        this.addReputation(50);
        this.timeRemaining = Math.min(this.timeMax, this.timeRemaining + 4);
        this.sounds.play("tick_ok", 1 + Math.min(0.25, this.matchIndex * 0.06));
        this.spawnInkBurst(cx, cy, "#1F8A5B", 16);
        this.spawnFloat(cx, cy - 16, `+${pts} pts  \u2713 MATCHED`, "#1F8A5B", 19);
        this.matchClearDelay = 0.55;
        this.saveProgress();
      } else {
        row.errorTimer = 0.7;
        this.spawnCrumple(cx, cy);
        this.applyDraftPenalty(
          cx,
          cy,
          6,
          30,
          `Mismatch! Check the author's surname in ${currentQ.inTextTag}.`
        );
      }
    }
    applyDraftPenalty(x, y, timeLoss, scoreLoss, message) {
      this.sounds.play("crumple");
      this.streak = 0;
      this.shiftErrors++;
      this.draftPile++;
      this.shakeTimer = 0.32;
      this.score = Math.max(0, this.score - scoreLoss);
      this.timeRemaining = Math.max(0, this.timeRemaining - timeLoss);
      this.spawnFloat(x, y - 16, `-${timeLoss}s  -${scoreLoss} pts`, "#C83E37", 19);
      this.setBanner(message, "#C83E37", 2.2);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        try {
          navigator.vibrate(25);
        } catch {
        }
      }
      if (this.draftPile >= MAX_DRAFT_PILE) {
        this.triggerGameOver("Draft pile overflowed (5/5 errors)!");
      } else if (this.timeRemaining <= 0) {
        this.triggerGameOver("Shift deadline passed!");
      }
    }
    addReputation(amount) {
      const oldRank = getRankForReputation(this.reputation).title;
      this.reputation += amount;
      this.shiftRepGained += amount;
      const newRank = getRankForReputation(this.reputation).title;
      if (newRank !== oldRank) {
        this.milestoneUnlocked = newRank;
      }
    }
    advanceCitationOrPhase() {
      this.citationIndex++;
      if (this.citationIndex < this.shiftEntries.length) {
        this.setupCitationBuilder(this.shiftEntries[this.citationIndex]);
      } else {
        this.startMatchPhase();
      }
    }
    advanceMatchOrFinishShift() {
      this.matchIndex++;
      if (this.matchIndex < this.matchOrder.length) {
        this.layoutMatchPhase();
      } else {
        const timeBonus = Math.round(this.timeRemaining * 4);
        const spotlessBonus = this.shiftErrors === 0 ? 200 : 0;
        this.score += timeBonus + spotlessBonus;
        this.addReputation(100 + (this.shiftErrors === 0 ? 60 : 0));
        this.save.bestShift = Math.max(this.save.bestShift, this.shift);
        this.save.totalPublished += this.shiftPublished;
        this.saveProgress();
        this.sounds.play("shift_complete");
        this.screen = "shift_complete";
      }
    }
    triggerGameOver(reason) {
      this.gameOverReason = reason;
      this.saveProgress();
      this.screen = "gameover";
    }
    saveProgress() {
      this.save.highScore = Math.max(this.save.highScore, this.score);
      this.save.reputation = this.reputation;
      this.save.preferredMode = this.mode;
      void persistPlayerSave(this.save);
    }
    spawnFloat(x, y, text, color, size = 18) {
      this.floatingTexts.push({
        x,
        y,
        vy: -44,
        text,
        color,
        life: 0,
        maxLife: 1.15,
        size
      });
    }
    spawnCrumple(startX, startY) {
      this.crumples.push({
        startX,
        startY,
        targetX: this.draftPileAnchor.x,
        targetY: this.draftPileAnchor.y,
        t: 0,
        duration: 0.55,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() > 0.5 ? 1 : -1) * 9
      });
    }
    spawnInkBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + Math.random() * 0.4;
        const spd = 70 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 60,
          r: 2.5 + Math.random() * 3.5,
          color,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35
        });
      }
    }
    // ==================== INPUT EVENTS ====================
    bindEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
      };
      this.canvas.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") this.isCoarsePointer = true;
        this.sounds.unlockAndStartBgm();
        const pos = getPos(e);
        this.pointerX = pos.x;
        this.pointerY = pos.y;
        this.activePointerId = e.pointerId;
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
        }
        this.onPointerDown(pos.x, pos.y);
      });
      this.canvas.addEventListener("pointermove", (e) => {
        const pos = getPos(e);
        this.pointerX = pos.x;
        this.pointerY = pos.y;
        this.onPointerMove(pos.x, pos.y);
      });
      const handleUp = (e) => {
        if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
        const pos = getPos(e);
        this.pointerX = pos.x;
        this.pointerY = pos.y;
        this.activePointerId = null;
        this.onPointerUp(pos.x, pos.y);
      };
      this.canvas.addEventListener("pointerup", handleUp);
      this.canvas.addEventListener("pointercancel", handleUp);
      window.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.handlePrimaryActionKey();
        } else if (e.key === "m" || e.key === "M") {
          this.sounds.toggleMute();
        } else if (e.key === "Escape") {
          if (this.selectedTileId) {
            this.selectedTileId = null;
          } else if (this.screen === "playing") {
            this.screen = "title";
          }
        } else if (this.screen === "playing" && this.phase === "match") {
          const num = Number(e.key);
          if (num >= 1 && num <= this.matchRows.length) {
            this.evaluateMatchSelection(num - 1);
          }
        }
      });
    }
    onPointerDown(x, y) {
      for (let i = this.buttons.length - 1; i >= 0; i--) {
        const btn = this.buttons[i];
        if (btn.enabled !== false && hitTest(btn.rect, x, y)) {
          this.handleButtonClick(btn.id);
          return;
        }
      }
      if (this.screen === "title") {
        return;
      }
      if (this.screen !== "playing") return;
      if (this.phase === "build" && this.citationClearDelay <= 0) {
        for (let i = this.tiles.length - 1; i >= 0; i--) {
          const t = this.tiles[i];
          if (t.locked) continue;
          if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
            this.draggingTile = t;
            this.dragOffsetX = x - t.x;
            this.dragOffsetY = y - t.y;
            this.dragStartX = x;
            this.dragStartY = y;
            this.dragMoved = false;
            this.sounds.play("pickup");
            return;
          }
        }
        if (this.selectedTileId) {
          const sel = this.tiles.find((t) => t.id === this.selectedTileId && !t.locked);
          if (sel) {
            for (const slot of this.slots) {
              if (!slot.validated && hitTest(slot.rect, x, y)) {
                this.placeTileInSlot(sel, slot.index);
                this.selectedTileId = null;
                return;
              }
            }
          }
          this.selectedTileId = null;
        }
      } else if (this.phase === "match" && this.matchClearDelay <= 0) {
        if (hitTest(this.matchTagRect, x, y)) {
          this.draggingMatchTag = true;
          this.matchTagDragX = this.matchTagRect.x;
          this.matchTagDragY = this.matchTagRect.y;
          this.matchTagOffsetX = x - this.matchTagRect.x;
          this.matchTagOffsetY = y - this.matchTagRect.y;
          this.sounds.play("pickup");
          return;
        }
        for (let i = 0; i < this.matchRows.length; i++) {
          if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, x, y)) {
            this.evaluateMatchSelection(i);
            return;
          }
        }
      }
    }
    onPointerMove(x, y) {
      if (this.draggingTile) {
        if (Math.hypot(x - this.dragStartX, y - this.dragStartY) > 6) {
          this.dragMoved = true;
        }
        this.draggingTile.x = x - this.dragOffsetX;
        this.draggingTile.y = y - this.dragOffsetY;
        const cx = this.draggingTile.x + this.draggingTile.w / 2;
        const cy = this.draggingTile.y + this.draggingTile.h / 2;
        this.hoveredSlotIndex = this.findNearestSlot(cx, cy);
        this.canvas.style.cursor = "grabbing";
        return;
      }
      if (this.draggingMatchTag) {
        this.matchTagDragX = x - this.matchTagOffsetX;
        this.matchTagDragY = y - this.matchTagOffsetY;
        const cx = this.matchTagDragX + this.matchTagRect.w / 2;
        const cy = this.matchTagDragY + this.matchTagRect.h / 2;
        this.hoveredMatchIdx = null;
        for (let i = 0; i < this.matchRows.length; i++) {
          if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, cx, cy)) {
            this.hoveredMatchIdx = i;
            break;
          }
        }
        this.canvas.style.cursor = "grabbing";
        return;
      }
      let pointerHover = false;
      for (const b of this.buttons) {
        if (b.enabled !== false && hitTest(b.rect, x, y)) {
          pointerHover = true;
          break;
        }
      }
      if (!pointerHover && this.screen === "playing") {
        if (this.phase === "build") {
          for (const t of this.tiles) {
            if (!t.locked && x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
              pointerHover = true;
              break;
            }
          }
        } else if (this.phase === "match") {
          if (hitTest(this.matchTagRect, x, y)) pointerHover = true;
          for (let i = 0; i < this.matchRows.length; i++) {
            if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, x, y)) {
              this.hoveredMatchIdx = i;
              pointerHover = true;
              break;
            }
          }
        }
      }
      this.canvas.style.cursor = pointerHover ? "pointer" : "default";
    }
    onPointerUp(x, y) {
      if (this.draggingTile) {
        const tile = this.draggingTile;
        this.draggingTile = null;
        this.hoveredSlotIndex = null;
        if (!this.dragMoved) {
          if (tile.placedSlot !== null) {
            tile.placedSlot = null;
            this.selectedTileId = null;
            this.sounds.play("pickup", 0.9);
          } else if (this.selectedTileId === tile.id) {
            const firstEmpty = this.slots.find(
              (s) => !s.validated && !this.getTileInSlot(s.index)
            );
            if (firstEmpty) {
              this.placeTileInSlot(tile, firstEmpty.index);
            }
            this.selectedTileId = null;
          } else {
            this.selectedTileId = tile.id;
          }
          return;
        }
        const cx = tile.x + tile.w / 2;
        const cy = tile.y + tile.h / 2;
        const targetIdx = this.findNearestSlot(cx, cy);
        if (targetIdx !== null && !this.slots[targetIdx].validated) {
          this.placeTileInSlot(tile, targetIdx);
          this.selectedTileId = null;
        } else {
          tile.placedSlot = null;
          this.sounds.play("pickup", 0.85);
        }
        return;
      }
      if (this.draggingMatchTag) {
        this.draggingMatchTag = false;
        const cx = this.matchTagDragX + this.matchTagRect.w / 2;
        const cy = this.matchTagDragY + this.matchTagRect.h / 2;
        this.hoveredMatchIdx = null;
        for (let i = 0; i < this.matchRows.length; i++) {
          if (!this.matchRows[i].matched && hitTest(this.matchRows[i].rect, cx, cy)) {
            this.evaluateMatchSelection(i);
            return;
          }
        }
        this.sounds.play("pickup", 0.85);
      }
    }
    findNearestSlot(cx, cy) {
      let bestIdx = null;
      let bestDist = Infinity;
      for (const slot of this.slots) {
        if (slot.validated) continue;
        const pad = 18;
        if (cx >= slot.rect.x - pad && cx <= slot.rect.x + slot.rect.w + pad && cy >= slot.rect.y - pad && cy <= slot.rect.y + slot.rect.h + pad) {
          const scx = slot.rect.x + slot.rect.w / 2;
          const scy = slot.rect.y + slot.rect.h / 2;
          const d = Math.hypot(cx - scx, cy - scy);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = slot.index;
          }
        }
      }
      return bestIdx;
    }
    placeTileInSlot(tile, slotIndex) {
      const existing = this.getTileInSlot(slotIndex);
      if (existing && existing !== tile && !existing.locked) {
        existing.placedSlot = tile.placedSlot;
      }
      tile.placedSlot = slotIndex;
      this.sounds.play("snap");
    }
    handleButtonClick(id) {
      this.sounds.play("ui_click");
      if (id === "mode_MLA") {
        this.mode = "MLA";
        this.saveProgress();
      } else if (id === "mode_APA") {
        this.mode = "APA";
        this.saveProgress();
      } else if (id === "mode_MIXED") {
        this.mode = "MIXED";
        this.saveProgress();
      } else if (id === "start_shift") {
        this.startShift(this.mode, 1);
      } else if (id === "next_shift") {
        this.startShift(this.mode, this.shift + 1);
      } else if (id === "retry_shift") {
        this.startShift(this.mode, 1);
      } else if (id === "back_title") {
        this.screen = "title";
      } else if (id === "toggle_mute") {
        this.sounds.toggleMute();
      } else if (id === "toggle_hints") {
        this.showHints = !this.showHints;
      } else if (id === "clear_slots") {
        for (const t of this.tiles) {
          if (!t.locked) t.placedSlot = null;
        }
        this.selectedTileId = null;
      } else if (id === "validate") {
        this.validateCurrentCitation();
      }
    }
    // ==================== RENDERING ====================
    render() {
      const ctx = this.ctx;
      this.buttons = [];
      ctx.save();
      if (this.shakeTimer > 0) {
        const mag = this.shakeTimer / 0.32 * 7;
        ctx.translate(
          (Math.random() - 0.5) * mag * 2,
          (Math.random() - 0.5) * mag * 2
        );
      }
      this.drawDeskBackground(ctx);
      if (this.screen === "title") {
        this.drawTitleScreen(ctx);
      } else {
        this.drawHud(ctx);
        this.drawDeskDraftPile(ctx);
        if (this.screen === "playing") {
          if (this.phase === "build") {
            this.drawBuildPhase(ctx);
          } else {
            this.drawMatchPhase(ctx);
          }
        } else if (this.screen === "shift_complete") {
          this.drawShiftCompleteOverlay(ctx);
        } else if (this.screen === "gameover") {
          this.drawGameOverOverlay(ctx);
        }
      }
      this.drawEffects(ctx);
      ctx.restore();
    }
    drawDeskBackground(ctx) {
      if (this.images.deskBg) {
        const img = this.images.deskBg;
        const scale = Math.max(this.width / img.width, this.height / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (this.width - dw) / 2, (this.height - dh) / 2, dw, dh);
      } else {
        ctx.fillStyle = "#3B2C22";
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (this.width >= 980 && this.height >= 520) {
        if (this.images.coffeeCup) {
          const size = clamp(this.width * 0.085, 76, 108);
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.32)";
          ctx.shadowBlur = 14;
          ctx.shadowOffsetY = 6;
          ctx.drawImage(this.images.coffeeCup, 16, 72, size, size);
          ctx.restore();
        }
        if (this.images.fountainPen) {
          const size = clamp(this.width * 0.09, 82, 114);
          ctx.save();
          ctx.shadowColor = "rgba(0,0,0,0.28)";
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 5;
          ctx.drawImage(this.images.fountainPen, 14, this.height - size - 22, size, size);
          ctx.restore();
        }
      }
    }
    drawPaperCard(ctx, r, radius = 12, elevation = 16) {
      ctx.save();
      ctx.shadowColor = "rgba(18, 14, 10, 0.34)";
      ctx.shadowBlur = elevation;
      ctx.shadowOffsetY = Math.round(elevation * 0.35);
      this.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
      ctx.fillStyle = "#FAF6EE";
      ctx.fill();
      ctx.restore();
      if (this.paperPattern) {
        ctx.save();
        this.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
        ctx.clip();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = this.paperPattern;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.restore();
      }
      ctx.save();
      this.roundRect(ctx, r.x, r.y, r.w, r.h, radius);
      ctx.strokeStyle = "#DDD3C2";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    drawHud(ctx) {
      const compact = this.isCompact();
      const h = compact ? 42 : 54;
      const padX = compact ? 12 : 24;
      ctx.save();
      ctx.fillStyle = "rgba(26, 22, 19, 0.88)";
      ctx.fillRect(0, 0, this.width, h);
      ctx.fillStyle = "rgba(200, 146, 46, 0.35)";
      ctx.fillRect(0, h - 1.5, this.width, 1.5);
      const midY = h / 2;
      const labelSz = compact ? 12 : 14;
      const leftX = compact ? 52 : padX;
      ctx.fillStyle = "#1F8A5B";
      this.roundRect(ctx, leftX, midY - 13, compact ? 104 : 124, 26, 6);
      ctx.fill();
      ctx.fillStyle = "#FAF6EE";
      ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        `SHIFT ${this.shift} \u2022 ${this.style}`,
        leftX + (compact ? 52 : 62),
        midY + 0.5
      );
      const clockX = leftX + (compact ? 116 : 142);
      const mins = Math.floor(this.timeRemaining / 60);
      const secs = Math.floor(this.timeRemaining % 60);
      const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      const isUrgent = this.timeRemaining <= 15;
      const isWarn = this.timeRemaining <= 30 && !isUrgent;
      const clockColor = isUrgent ? Math.sin(this.timeElapsed * 12) > 0 ? "#FF6B63" : "#FAF6EE" : isWarn ? "#F2B950" : "#FAF6EE";
      ctx.textAlign = "left";
      ctx.fillStyle = clockColor;
      ctx.font = `700 ${compact ? 15 : 19}px "Space Mono", monospace`;
      ctx.fillText(timeStr, clockX, midY + 1);
      const scoreX = Math.round(this.width * (compact ? 0.46 : 0.45));
      ctx.fillStyle = "#C9BFA9";
      ctx.font = `400 ${labelSz - 1}px "Space Mono", monospace`;
      ctx.fillText("SCORE", scoreX, midY + 1);
      ctx.fillStyle = "#FAF6EE";
      ctx.font = `700 ${compact ? 14 : 17}px "Space Mono", monospace`;
      ctx.fillText(String(this.score), scoreX + (compact ? 46 : 56), midY + 1);
      if (this.streak >= 2 && this.width >= 680) {
        ctx.fillStyle = "#F2B950";
        ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
        ctx.fillText(`\xD7${this.streak}`, scoreX + (compact ? 98 : 118), midY + 1);
      }
      const draftX = Math.round(this.width * (compact ? 0.67 : 0.66));
      const draftDanger = this.draftPile >= MAX_DRAFT_PILE - 1;
      ctx.fillStyle = draftDanger ? "#FF6B63" : "#C9BFA9";
      ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
      ctx.fillText(`DRAFTS ${this.draftPile}/${MAX_DRAFT_PILE}`, draftX, midY + 1);
      const btnH = compact ? 30 : 34;
      const btnY = Math.round((h - btnH) / 2);
      const menuBtn = { x: this.width - padX - 66, y: btnY, w: 66, h: btnH };
      const muteBtn = { x: menuBtn.x - 54, y: btnY, w: 46, h: btnH };
      this.drawPillButton(ctx, muteBtn, this.sounds.isMuted() ? "MUTE" : "SFX", "#3A332D", "#FAF6EE", compact ? 11 : 12);
      this.buttons.push({ id: "toggle_mute", rect: muteBtn, label: "Mute" });
      this.drawPillButton(ctx, menuBtn, "DESK", "#3A332D", "#FAF6EE", compact ? 11 : 12);
      this.buttons.push({ id: "back_title", rect: menuBtn, label: "Desk" });
      ctx.restore();
    }
    drawDeskDraftPile(ctx) {
      const compact = this.isCompact();
      if (compact || this.width < 1060) return;
      const ax = this.draftPileAnchor.x;
      const ay = this.draftPileAnchor.y;
      ctx.save();
      ctx.fillStyle = "rgba(20, 16, 13, 0.32)";
      this.roundRect(ctx, ax - 54, ay - 62, 108, 124, 12);
      ctx.fill();
      ctx.strokeStyle = "rgba(250, 246, 238, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#E6DCC8";
      ctx.font = '700 11px "Space Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText("DRAFT PILE", ax, ay - 44);
      ctx.fillStyle = this.draftPile >= 4 ? "#FF6B63" : "#C9BFA9";
      ctx.fillText(`${this.draftPile} / ${MAX_DRAFT_PILE}`, ax, ay + 48);
      const offsets = [
        { dx: -16, dy: 8, rot: 0.2 },
        { dx: 16, dy: 12, rot: -0.5 },
        { dx: -4, dy: -8, rot: 1.1 },
        { dx: 18, dy: -12, rot: 2 },
        { dx: -18, dy: -14, rot: -1.3 }
      ];
      for (let i = 0; i < Math.min(this.draftPile, offsets.length); i++) {
        const o = offsets[i];
        if (this.images.crumpledPaper) {
          ctx.save();
          ctx.translate(ax + o.dx, ay + o.dy);
          ctx.rotate(o.rot);
          ctx.drawImage(this.images.crumpledPaper, -22, -22, 44, 44);
          ctx.restore();
        }
      }
      ctx.restore();
    }
    drawTitleScreen(ctx) {
      const compact = this.isCompact();
      const cardW = Math.min(640, this.width - 32);
      const cardH = Math.min(compact ? 330 : 450, this.height - 28);
      const card = {
        x: Math.round((this.width - cardW) / 2),
        y: Math.round((this.height - cardH) / 2),
        w: cardW,
        h: cardH
      };
      ctx.save();
      ctx.translate(card.x + card.w / 2, card.y + card.h / 2);
      ctx.rotate(-0.025 + Math.sin(this.timeElapsed * 0.7) * 4e-3);
      this.drawPaperCard(
        ctx,
        { x: -card.w / 2 - 6, y: -card.h / 2 + 6, w: card.w + 12, h: card.h },
        14,
        18
      );
      ctx.restore();
      this.drawPaperCard(ctx, card, 14, 24);
      ctx.save();
      ctx.fillStyle = "#1F8A5B";
      ctx.fillRect(card.x + 28, card.y + (compact ? 16 : 26), card.w - 56, 3);
      const cx = card.x + card.w / 2;
      let y = card.y + (compact ? 42 : 66);
      ctx.fillStyle = "#5F6962";
      ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("DIGITAL PUBLISHING DESK \u2022 MLA 9 & APA 7", cx, y);
      y += compact ? 34 : 48;
      ctx.fillStyle = "#1E242B";
      ctx.font = `700 ${compact ? 36 : 52}px "Spectral", Georgia, serif`;
      ctx.fillText("Cite & Sort", cx, y);
      y += compact ? 28 : 40;
      ctx.fillStyle = "#4B525A";
      ctx.font = `400 ${compact ? 14 : 17}px "Spectral", Georgia, serif`;
      ctx.fillText(
        this.isCoarsePointer ? "Drag or tap metadata tiles into punctuation slots & match in-text tags." : "Drag metadata tiles into exact punctuation slots & match in-text tags.",
        cx,
        y
      );
      y += compact ? 32 : 48;
      const modes = [
        { id: "mode_MLA", mode: "MLA", label: "MLA 9" },
        { id: "mode_APA", mode: "APA", label: "APA 7" },
        { id: "mode_MIXED", mode: "MIXED", label: "Daily Shifts" }
      ];
      const pillW = compact ? 112 : 140;
      const pillH = compact ? 38 : 44;
      const pillGap = compact ? 10 : 14;
      const totalPillW = modes.length * pillW + (modes.length - 1) * pillGap;
      let px = cx - totalPillW / 2;
      for (const m of modes) {
        const selected = this.mode === m.mode;
        const r = { x: Math.round(px), y: Math.round(y), w: pillW, h: pillH };
        this.drawPillButton(
          ctx,
          r,
          m.label,
          selected ? "#1E242B" : "#EFE8DA",
          selected ? "#FAF6EE" : "#2C333B",
          compact ? 13 : 15,
          selected ? "#1E242B" : "#CFC3AE"
        );
        this.buttons.push({ id: m.id, rect: r, label: m.label });
        px += pillW + pillGap;
      }
      y += pillH + (compact ? 18 : 28);
      const startW = compact ? 210 : 246;
      const startH = compact ? 44 : 52;
      const startRect = {
        x: Math.round(cx - startW / 2),
        y: Math.round(y),
        w: startW,
        h: startH
      };
      this.drawPillButton(ctx, startRect, "START SHIFT", "#1F8A5B", "#FAF6EE", compact ? 16 : 19);
      this.buttons.push({ id: "start_shift", rect: startRect, label: "Start Shift" });
      const rank = getRankForReputation(this.reputation);
      y += startH + (compact ? 22 : 34);
      ctx.fillStyle = "#625B50";
      ctx.font = `700 ${compact ? 11 : 13}px "Space Mono", monospace`;
      ctx.fillText(
        `RANK: ${rank.title.toUpperCase()}  \u2022  BEST SCORE: ${this.save.highScore}`,
        cx,
        y
      );
      if (this.images.stampApproved && !compact) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.translate(card.x + card.w - 58, card.y + 62);
        ctx.rotate(0.18);
        ctx.drawImage(this.images.stampApproved, -28, -28, 56, 56);
        ctx.restore();
      }
      ctx.restore();
    }
    drawBuildPhase(ctx) {
      const compact = this.isCompact();
      const s = this.sheetRect;
      const entry = this.shiftEntries[this.citationIndex];
      if (!entry) return;
      this.drawPaperCard(ctx, s, 12, 20);
      const innerPad = compact ? 14 : 26;
      const headerH = compact ? 34 : 46;
      const footerH = compact ? 44 : 56;
      ctx.save();
      ctx.fillStyle = "#1E242B";
      ctx.font = `700 ${compact ? 13 : 16}px "Space Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const headerY = s.y + headerH / 2 + 2;
      ctx.fillText(
        `${this.style} ${this.style === "MLA" ? "9" : "7"} \u2022 ${entry.sourceType.toUpperCase()}  (${this.citationIndex + 1}/${this.shiftEntries.length})`,
        s.x + innerPad,
        headerY
      );
      const hintW = compact ? 92 : 108;
      const hintH = compact ? 26 : 30;
      const hintRect = {
        x: Math.round(s.x + s.w - innerPad - hintW),
        y: Math.round(headerY - hintH / 2),
        w: hintW,
        h: hintH
      };
      this.drawPillButton(
        ctx,
        hintRect,
        this.showHints ? "HINTS: ON" : "HINTS: OFF",
        this.showHints ? "#E4F2EB" : "#EFE8DA",
        this.showHints ? "#176B46" : "#5F584D",
        compact ? 10 : 11,
        this.showHints ? "#8BC5A9" : "#CFC3AE"
      );
      this.buttons.push({ id: "toggle_hints", rect: hintRect, label: "Toggle Hints" });
      ctx.fillStyle = "#E2D8C7";
      ctx.fillRect(s.x + innerPad, s.y + headerH, s.w - innerPad * 2, 1.5);
      for (const slot of this.slots) {
        const r = slot.rect;
        const isHovered = this.hoveredSlotIndex === slot.index;
        const hasError = slot.errorTimer > 0;
        const isOccupied = this.getTileInSlot(slot.index) !== void 0;
        if (slot.prefixPunct) {
          ctx.fillStyle = "#1E242B";
          ctx.font = `700 ${compact ? 20 : 25}px "Spectral", Georgia, serif`;
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(slot.prefixPunct, r.x - 4, r.y + r.h / 2 + 1);
        }
        ctx.save();
        this.roundRect(ctx, r.x, r.y, r.w, r.h, 8);
        if (slot.validated) {
          ctx.fillStyle = "#E8F6EE";
          ctx.strokeStyle = "#1F8A5B";
          ctx.lineWidth = 2;
        } else if (hasError) {
          ctx.fillStyle = "#FCEAE8";
          ctx.strokeStyle = "#C83E37";
          ctx.lineWidth = 2.2;
        } else if (isHovered) {
          ctx.fillStyle = "#EDF6F1";
          ctx.strokeStyle = "#1F8A5B";
          ctx.lineWidth = 2;
        } else {
          ctx.fillStyle = "#F3ECE0";
          ctx.strokeStyle = "#C2B6A2";
          ctx.lineWidth = 1.5;
          if (!isOccupied) ctx.setLineDash([5, 4]);
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (!isOccupied) {
          ctx.fillStyle = "#837A6B";
          ctx.font = `${slot.italic ? "italic " : ""}400 ${compact ? 12 : 14}px "Spectral", Georgia, serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const hintText = this.showHints ? slot.italic ? `${slot.label} (italic)` : slot.label : `Slot ${slot.index + 1}`;
          ctx.fillText(hintText, r.x + r.w / 2, r.y + r.h / 2 + 1);
        }
        if (slot.suffixPunct) {
          ctx.fillStyle = "#1E242B";
          ctx.font = `700 ${compact ? 20 : 25}px "Spectral", Georgia, serif`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(slot.suffixPunct, r.x + r.w + 4, r.y + r.h / 2 + 2);
        }
      }
      const trayDividerY = this.slots.reduce((maxY, sl) => Math.max(maxY, sl.rect.y + sl.rect.h), s.y + headerH) + (compact ? 11 : 19);
      ctx.fillStyle = "#E5DCCB";
      ctx.fillRect(s.x + innerPad, trayDividerY, s.w - innerPad * 2, 1);
      ctx.fillStyle = "#FAF6EE";
      ctx.fillRect(s.x + s.w / 2 - 96, trayDividerY - 8, 192, 16);
      ctx.fillStyle = "#7A7163";
      ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SCRAMBLED METADATA TRAY", s.x + s.w / 2, trayDividerY);
      for (const tile of this.tiles) {
        if (tile !== this.draggingTile) {
          this.drawMetadataTile(ctx, tile, false, compact);
        }
      }
      for (const slot of this.slots) {
        if (slot.validated) {
          this.drawGreenTickBadge(
            ctx,
            slot.rect.x + slot.rect.w - 4,
            slot.rect.y + 4,
            slot.tickPop
          );
        }
      }
      const footerY = s.y + s.h - footerH;
      ctx.fillStyle = "#E2D8C7";
      ctx.fillRect(s.x + innerPad, footerY, s.w - innerPad * 2, 1.5);
      const btnH = compact ? 34 : 40;
      const btnY = Math.round(footerY + (footerH - btnH) / 2);
      const valW = compact ? 156 : 198;
      const clrW = compact ? 74 : 88;
      const valRect = {
        x: Math.round(s.x + s.w - innerPad - valW),
        y: btnY,
        w: valW,
        h: btnH
      };
      const clrRect = {
        x: valRect.x - clrW - 10,
        y: btnY,
        w: clrW,
        h: btnH
      };
      const allFilled = this.areAllSlotsFilled();
      this.drawPillButton(
        ctx,
        clrRect,
        "CLEAR",
        "#EFE8DA",
        "#4D463C",
        compact ? 12 : 13,
        "#CFC3AE"
      );
      this.buttons.push({ id: "clear_slots", rect: clrRect, label: "Clear" });
      this.drawPillButton(
        ctx,
        valRect,
        allFilled ? "PUBLISH \u2713" : "VALIDATE",
        allFilled ? "#1F8A5B" : "#7D8A82",
        "#FAF6EE",
        compact ? 13 : 15
      );
      this.buttons.push({ id: "validate", rect: valRect, label: "Validate" });
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const msgX = s.x + innerPad;
      const msgMaxW = clrRect.x - msgX - 12;
      if (this.feedbackBanner) {
        ctx.fillStyle = this.feedbackBanner.color;
        ctx.font = `700 ${compact ? 12 : 14}px "Spectral", Georgia, serif`;
        ctx.fillText(this.feedbackBanner.text, msgX, btnY + btnH / 2, msgMaxW);
      } else {
        ctx.fillStyle = "#6A6256";
        ctx.font = `400 ${compact ? 12 : 14}px "Spectral", Georgia, serif`;
        const prompt = this.selectedTileId ? "Tap any open slot to place the selected tile." : allFilled ? "All slots filled! Click PUBLISH to verify punctuation." : "Drag or tap tiles into the citation slots above.";
        ctx.fillText(prompt, msgX, btnY + btnH / 2, msgMaxW);
      }
      if (this.draggingTile) {
        this.drawMetadataTile(ctx, this.draggingTile, true, compact);
      }
      ctx.restore();
    }
    drawMetadataTile(ctx, tile, isDragging, compact) {
      const isSelected = this.selectedTileId === tile.id;
      const shakeX = tile.shakeTimer > 0 ? Math.sin(tile.shakeTimer * 48) * 5 : 0;
      const x = tile.x + shakeX;
      const y = tile.y - (isDragging ? 4 : 0);
      ctx.save();
      if (isDragging) {
        ctx.shadowColor = "rgba(20, 16, 12, 0.36)";
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 8;
      } else if (!tile.locked) {
        ctx.shadowColor = "rgba(20, 16, 12, 0.16)";
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;
      }
      this.roundRect(ctx, x, y, tile.w, tile.h, 7);
      ctx.fillStyle = tile.locked ? "#EBF7F0" : isSelected ? "#FFF9E8" : "#FFFFFF";
      ctx.fill();
      ctx.restore();
      ctx.save();
      this.roundRect(ctx, x, y, tile.w, tile.h, 7);
      ctx.strokeStyle = tile.locked ? "#1F8A5B" : isDragging ? "#1F8A5B" : isSelected ? "#C8922E" : "#CFC4B2";
      ctx.lineWidth = isDragging || isSelected || tile.locked ? 2 : 1.3;
      ctx.stroke();
      const fontSize = compact ? 13.5 : 16;
      ctx.fillStyle = tile.locked ? "#135739" : "#1E242B";
      ctx.font = tile.mono ? `400 ${Math.max(11, fontSize - 2.5)}px "Space Mono", monospace` : `${tile.italic ? "italic " : ""}400 ${fontSize}px "Spectral", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tile.text, x + tile.w / 2, y + tile.h / 2 + 1, tile.w - 14);
      ctx.restore();
    }
    drawMatchPhase(ctx) {
      const compact = this.isCompact();
      const s = this.sheetRect;
      const currentQ = this.matchOrder[this.matchIndex];
      this.drawPaperCard(ctx, s, 12, 20);
      const innerPad = compact ? 14 : 28;
      const headerH = compact ? 30 : 42;
      const excerptH = compact ? 68 : 96;
      ctx.save();
      ctx.fillStyle = "#1F8A5B";
      ctx.font = `700 ${compact ? 12 : 15}px "Space Mono", monospace`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        `PHASE 2 \u2022 MATCH IN-TEXT CITATION (${Math.min(this.matchIndex + 1, this.matchOrder.length)}/${this.matchOrder.length})`,
        s.x + innerPad,
        s.y + headerH / 2 + 2
      );
      const exRect = {
        x: s.x + innerPad,
        y: s.y + headerH + 6,
        w: s.w - innerPad * 2,
        h: excerptH
      };
      this.roundRect(ctx, exRect.x, exRect.y, exRect.w, exRect.h, 8);
      ctx.fillStyle = "#F3ECE0";
      ctx.fill();
      ctx.strokeStyle = "#D6C9B4";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      if (currentQ) {
        const textMaxW = this.matchTagRect.x - exRect.x - 22;
        ctx.fillStyle = "#2B3138";
        ctx.font = `400 ${compact ? 13 : 16}px "Spectral", Georgia, serif`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        this.drawWrappedText(
          ctx,
          `\u201C${currentQ.excerpt}\u201D`,
          exRect.x + 14,
          exRect.y + (compact ? 10 : 16),
          textMaxW,
          compact ? 18 : 23
        );
        ctx.fillStyle = "#6D6559";
        ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
        ctx.fillText(
          "DRAG TAG OR TAP THE MATCHING ENTRY BELOW",
          exRect.x + 14,
          exRect.y + exRect.h - (compact ? 16 : 20)
        );
      }
      const bibHeaderY = exRect.y + exRect.h + (compact ? 14 : 24);
      ctx.fillStyle = "#1E242B";
      ctx.font = `700 ${compact ? 15 : 19}px "Spectral", Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        this.style === "MLA" ? "Works Cited (Alphabetical)" : "References (Alphabetical)",
        s.x + s.w / 2,
        bibHeaderY
      );
      for (let i = 0; i < this.matchRows.length; i++) {
        const row = this.matchRows[i];
        const r = row.rect;
        const isHovered = this.hoveredMatchIdx === i && !row.matched;
        const shakeX = row.errorTimer > 0 ? Math.sin(row.errorTimer * 44) * 5 : 0;
        ctx.save();
        this.roundRect(ctx, r.x + shakeX, r.y, r.w, r.h, 8);
        if (row.matched) {
          ctx.fillStyle = "#E8F6EE";
          ctx.strokeStyle = "#1F8A5B";
          ctx.lineWidth = 2;
        } else if (row.errorTimer > 0) {
          ctx.fillStyle = "#FCEAE8";
          ctx.strokeStyle = "#C83E37";
          ctx.lineWidth = 2;
        } else if (isHovered) {
          ctx.fillStyle = "#F0F8F3";
          ctx.strokeStyle = "#1F8A5B";
          ctx.lineWidth = 2;
        } else {
          ctx.fillStyle = "#FFFFFF";
          ctx.strokeStyle = "#D7CCB9";
          ctx.lineWidth = 1.3;
        }
        ctx.fill();
        ctx.stroke();
        const segs = formatEntryPlainSegments(row.entry);
        this.drawRichCitationLine(
          ctx,
          segs,
          r.x + shakeX + 16,
          r.y + r.h / 2,
          r.w - (row.matched ? 56 : 28),
          compact ? 13 : 16
        );
        if (row.matched) {
          this.drawGreenTickBadge(ctx, r.x + r.w - 22, r.y + r.h / 2, row.tickPop);
        }
        ctx.restore();
      }
      if (currentQ && this.matchClearDelay <= 0) {
        const tx = this.draggingMatchTag ? this.matchTagDragX : this.matchTagRect.x;
        const ty = this.draggingMatchTag ? this.matchTagDragY : this.matchTagRect.y;
        const tw = this.matchTagRect.w;
        const th = this.matchTagRect.h;
        ctx.save();
        ctx.shadowColor = "rgba(20, 16, 12, 0.28)";
        ctx.shadowBlur = this.draggingMatchTag ? 16 : 6;
        ctx.shadowOffsetY = this.draggingMatchTag ? 8 : 3;
        this.roundRect(ctx, tx, ty, tw, th, 8);
        ctx.fillStyle = "#1E242B";
        ctx.fill();
        ctx.strokeStyle = "#C8922E";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#FAF6EE";
        ctx.font = `700 ${compact ? 14 : 16}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(currentQ.inTextTag, tx + tw / 2, ty + th / 2 + 1);
        ctx.restore();
      }
      ctx.restore();
    }
    drawRichCitationLine(ctx, segs, x, centerY, maxW, fontSize) {
      const measureTotal = (fs2) => {
        let total = 0;
        for (const seg of segs) {
          ctx.font = seg.mono ? `400 ${Math.max(10, fs2 - 2.5)}px "Space Mono", monospace` : `${seg.italic ? "italic " : ""}400 ${fs2}px "Spectral", Georgia, serif`;
          total += ctx.measureText(seg.text).width;
        }
        return total;
      };
      let fs = fontSize;
      let totalW = measureTotal(fs);
      if (totalW > maxW) {
        fs = Math.max(11, Math.floor(fs * (maxW / totalW) * 0.98));
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      let cx = x;
      for (const seg of segs) {
        ctx.font = seg.mono ? `400 ${Math.max(10, fs - 2.5)}px "Space Mono", monospace` : `${seg.italic ? "italic " : ""}400 ${fs}px "Spectral", Georgia, serif`;
        ctx.fillStyle = seg.mono ? "#3B586B" : "#1E242B";
        ctx.fillText(seg.text, cx, centerY + 1);
        cx += ctx.measureText(seg.text).width;
      }
    }
    drawShiftCompleteOverlay(ctx) {
      const compact = this.isCompact();
      const cardW = Math.min(540, this.width - 36);
      const cardH = Math.min(compact ? 300 : 390, this.height - 64);
      const card = {
        x: Math.round((this.width - cardW) / 2),
        y: Math.round((this.height - cardH) / 2) + 12,
        w: cardW,
        h: cardH
      };
      this.drawPaperCard(ctx, card, 14, 24);
      const cx = card.x + card.w / 2;
      let y = card.y + (compact ? 30 : 44);
      ctx.save();
      ctx.fillStyle = "#1F8A5B";
      ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`SHIFT ${this.shift} PUBLISHED \u2022 ${this.style}`, cx, y);
      y += compact ? 30 : 40;
      ctx.fillStyle = "#1E242B";
      ctx.font = `700 ${compact ? 28 : 38}px "Spectral", Georgia, serif`;
      ctx.fillText("Edition Approved!", cx, y);
      if (this.milestoneUnlocked) {
        y += compact ? 26 : 34;
        ctx.fillStyle = "#C8922E";
        ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
        ctx.fillText(`\u2605 PROMOTED TO ${this.milestoneUnlocked.toUpperCase()}!`, cx, y);
      }
      y += compact ? 30 : 44;
      ctx.fillStyle = "#3A4149";
      ctx.font = `400 ${compact ? 14 : 17}px "Spectral", Georgia, serif`;
      ctx.fillText(
        `Citations: ${this.shiftPublished}   \u2022   In-Text Matches: ${this.shiftMatchesDone}   \u2022   Drafts: ${this.shiftErrors}`,
        cx,
        y
      );
      y += compact ? 24 : 32;
      ctx.fillStyle = "#1E242B";
      ctx.font = `700 ${compact ? 15 : 18}px "Space Mono", monospace`;
      ctx.fillText(`TOTAL SCORE: ${this.score}   \u2022   REP +${this.shiftRepGained}`, cx, y);
      const rank = getRankForReputation(this.reputation);
      const nextRank = getNextRank(this.reputation);
      y += compact ? 26 : 36;
      const barW = card.w - 84;
      const barH = 12;
      this.roundRect(ctx, cx - barW / 2, y, barW, barH, 6);
      ctx.fillStyle = "#E5DCCB";
      ctx.fill();
      const frac = nextRank ? clamp(
        (this.reputation - rank.minReputation) / Math.max(1, nextRank.minReputation - rank.minReputation),
        0,
        1
      ) : 1;
      this.roundRect(ctx, cx - barW / 2, y, Math.max(12, barW * frac), barH, 6);
      ctx.fillStyle = "#1F8A5B";
      ctx.fill();
      y += 24;
      ctx.fillStyle = "#6A6256";
      ctx.font = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
      ctx.fillText(
        nextRank ? `${rank.title} \u2192 ${nextRank.title} (${this.reputation}/${nextRank.minReputation} REP)` : `${rank.title} (MAX RANK)`,
        cx,
        y
      );
      const btnW = compact ? 186 : 220;
      const btnH = compact ? 42 : 48;
      const nextRect = {
        x: Math.round(cx - btnW / 2),
        y: Math.round(card.y + card.h - btnH - (compact ? 18 : 26)),
        w: btnW,
        h: btnH
      };
      this.drawPillButton(ctx, nextRect, `NEXT SHIFT (${this.shift + 1})`, "#1F8A5B", "#FAF6EE", compact ? 14 : 16);
      this.buttons.push({ id: "next_shift", rect: nextRect, label: "Next Shift" });
      ctx.restore();
    }
    drawGameOverOverlay(ctx) {
      const compact = this.isCompact();
      const cardW = Math.min(500, this.width - 36);
      const cardH = Math.min(compact ? 265 : 340, this.height - 64);
      const card = {
        x: Math.round((this.width - cardW) / 2),
        y: Math.round((this.height - cardH) / 2) + 12,
        w: cardW,
        h: cardH
      };
      this.drawPaperCard(ctx, card, 14, 24);
      const cx = card.x + card.w / 2;
      let y = card.y + (compact ? 32 : 48);
      ctx.save();
      ctx.fillStyle = "#C83E37";
      ctx.font = `700 ${compact ? 12 : 14}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PRESS DEADLINE MISSED", cx, y);
      y += compact ? 32 : 44;
      ctx.fillStyle = "#1E242B";
      ctx.font = `700 ${compact ? 28 : 38}px "Spectral", Georgia, serif`;
      ctx.fillText("Shift Over", cx, y);
      y += compact ? 26 : 36;
      ctx.fillStyle = "#574E45";
      ctx.font = `400 ${compact ? 14 : 17}px "Spectral", Georgia, serif`;
      ctx.fillText(this.gameOverReason, cx, y);
      y += compact ? 28 : 40;
      ctx.fillStyle = "#1E242B";
      ctx.font = `700 ${compact ? 15 : 18}px "Space Mono", monospace`;
      ctx.fillText(`FINAL SCORE: ${this.score}  \u2022  BEST: ${this.save.highScore}`, cx, y);
      const btnH = compact ? 42 : 48;
      const btnY = Math.round(card.y + card.h - btnH - (compact ? 18 : 26));
      const retryRect = { x: Math.round(cx - 178), y: btnY, w: 170, h: btnH };
      const menuRect = { x: Math.round(cx + 8), y: btnY, w: 170, h: btnH };
      this.drawPillButton(ctx, retryRect, "RETRY SHIFT", "#1F8A5B", "#FAF6EE", compact ? 14 : 15);
      this.buttons.push({ id: "retry_shift", rect: retryRect, label: "Retry Shift" });
      this.drawPillButton(ctx, menuRect, "TITLE DESK", "#EFE8DA", "#2C333B", compact ? 14 : 15, "#CFC3AE");
      this.buttons.push({ id: "back_title", rect: menuRect, label: "Title Desk" });
      ctx.restore();
    }
    drawEffects(ctx) {
      for (const c of this.crumples) {
        const u = clamp(c.t / c.duration, 0, 1);
        const x = c.startX + (c.targetX - c.startX) * u;
        const arc = Math.sin(u * Math.PI) * 110;
        const y = c.startY + (c.targetY - c.startY) * u - arc;
        const size = 44 * (1 - u * 0.25);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(c.rot);
        if (this.images.crumpledPaper) {
          ctx.drawImage(this.images.crumpledPaper, -size / 2, -size / 2, size, size);
        } else {
          ctx.fillStyle = "#EFE8DA";
          ctx.beginPath();
          ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (this.stampEffect && this.images.stampApproved) {
        const u = clamp(this.stampEffect.t / this.stampEffect.duration, 0, 1);
        const scale = u < 0.2 ? 1.7 - u / 0.2 * 0.7 : 1;
        const alpha = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 0.92;
        const size = 112 * scale;
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.translate(this.stampEffect.x, this.stampEffect.y);
        ctx.rotate(-0.14);
        ctx.drawImage(this.images.stampApproved, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      for (const p of this.particles) {
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const f of this.floatingTexts) {
        const alpha = 1 - f.life / f.maxLife;
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.font = `700 ${f.size}px "Space Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.strokeStyle = "rgba(250, 246, 238, 0.92)";
        ctx.lineWidth = 4;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }
    drawGreenTickBadge(ctx, cx, cy, pop) {
      const scale = pop < 0.7 ? pop / 0.7 * 1.15 : 1.15 - (pop - 0.7) / 0.3 * 0.15;
      const r = 11 * Math.max(0.1, scale);
      ctx.save();
      ctx.fillStyle = "#1F8A5B";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FAF6EE";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.42, cy + r * 0.04);
      ctx.lineTo(cx - r * 0.1, cy + r * 0.38);
      ctx.lineTo(cx + r * 0.46, cy - r * 0.32);
      ctx.stroke();
      ctx.restore();
    }
    drawPillButton(ctx, r, label, bg, fg, fontSize, border) {
      ctx.save();
      this.roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fillStyle = bg;
      ctx.fill();
      if (border) {
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = fg;
      ctx.font = `700 ${fontSize}px "Space Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
      ctx.restore();
    }
    drawWrappedText(ctx, text, x, y, maxW, lineH) {
      const words = text.split(" ");
      let line = "";
      let curY = y;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, curY);
          line = w;
          curY += lineH;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, x, curY);
    }
    roundRect(ctx, x, y, w, h, r) {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  };

  // src/main.ts
  async function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) {
      throw new Error("Missing #game-canvas element");
    }
    const sounds = new SoundBank();
    const [images, save] = await Promise.all([
      loadAllImages(),
      loadPlayerSave(),
      sounds.preload(),
      document.fonts ? document.fonts.ready : Promise.resolve()
    ]);
    const game = new DeskGame(canvas, images, sounds, save);
    window.game = {
      get state() {
        return game.getState();
      },
      sim(seconds) {
        const step = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / step));
        for (let i = 0; i < steps; i++) {
          game.update(step);
        }
        game.render();
      },
      pause() {
        game.setPaused(true);
      },
      resume() {
        game.setPaused(false);
      },
      startShift(mode) {
        game.startShift(mode, 1);
        game.render();
      }
    };
    window.addEventListener("resize", () => {
      game.resize();
      game.render();
    });
    let lastTs = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1e3));
      lastTs = now;
      game.update(dt);
      game.render();
      requestAnimationFrame(loop);
    };
    game.render();
    requestAnimationFrame(loop);
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hc3NldHMudHMiLCAiLi4vc3JjL2RhdGEvY2l0YXRpb25zLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIiwgIi4uL3NyYy9nYW1lL0Rlc2tHYW1lLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTG9hZGVkSW1hZ2VzIHtcbiAgZGVza0JnOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAgcGFwZXJTaGVldDogSFRNTEltYWdlRWxlbWVudCB8IG51bGw7XG4gIGNydW1wbGVkUGFwZXI6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsO1xuICBzdGFtcEFwcHJvdmVkOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAgY29mZmVlQ3VwOiBIVE1MSW1hZ2VFbGVtZW50IHwgbnVsbDtcbiAgZm91bnRhaW5QZW46IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsO1xufVxuXG5mdW5jdGlvbiBsb2FkSW1hZ2Uoc3JjOiBzdHJpbmcpOiBQcm9taXNlPEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsPiB7XG4gIHJldHVybiBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4ge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiByZXNvbHZlKGltZyk7XG4gICAgaW1nLm9uZXJyb3IgPSAoKSA9PiByZXNvbHZlKG51bGwpO1xuICAgIGltZy5zcmMgPSBzcmM7XG4gIH0pO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZEFsbEltYWdlcygpOiBQcm9taXNlPExvYWRlZEltYWdlcz4ge1xuICBjb25zdCBbZGVza0JnLCBwYXBlclNoZWV0LCBjcnVtcGxlZFBhcGVyLCBzdGFtcEFwcHJvdmVkLCBjb2ZmZWVDdXAsIGZvdW50YWluUGVuXSA9XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgbG9hZEltYWdlKCdhc3NldHMvYmFja2dyb3VuZHMvZGVza19iZy5wbmcnKSxcbiAgICAgIGxvYWRJbWFnZSgnYXNzZXRzL2JhY2tncm91bmRzL3BhcGVyX3NoZWV0LnBuZycpLFxuICAgICAgbG9hZEltYWdlKCdhc3NldHMvc3ByaXRlcy9jcnVtcGxlZF9wYXBlci5wbmcnKSxcbiAgICAgIGxvYWRJbWFnZSgnYXNzZXRzL3Nwcml0ZXMvc3RhbXBfYXBwcm92ZWQucG5nJyksXG4gICAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL2NvZmZlZV9jdXAucG5nJyksXG4gICAgICBsb2FkSW1hZ2UoJ2Fzc2V0cy9zcHJpdGVzL2ZvdW50YWluX3Blbi5wbmcnKSxcbiAgICBdKTtcblxuICByZXR1cm4ge1xuICAgIGRlc2tCZyxcbiAgICBwYXBlclNoZWV0LFxuICAgIGNydW1wbGVkUGFwZXIsXG4gICAgc3RhbXBBcHByb3ZlZCxcbiAgICBjb2ZmZWVDdXAsXG4gICAgZm91bnRhaW5QZW4sXG4gIH07XG59XG5cbmV4cG9ydCBjbGFzcyBTb3VuZEJhbmsge1xuICBwdWJsaWMgcmVhZG9ubHkgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnY2l0ZV9zb3J0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZGVzay5tcDMnLFxuICAgICAgcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3BpY2t1cC53YXYnLFxuICAgICAgc25hcDogJ2Fzc2V0cy9hdWRpby9zbmFwLndhdicsXG4gICAgICB0aWNrX29rOiAnYXNzZXRzL2F1ZGlvL3RpY2tfb2sud2F2JyxcbiAgICAgIHB1Ymxpc2g6ICdhc3NldHMvYXVkaW8vcHVibGlzaC53YXYnLFxuICAgICAgY3J1bXBsZTogJ2Fzc2V0cy9hdWRpby9jcnVtcGxlLndhdicsXG4gICAgICBzaGlmdF9jb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zaGlmdF9jb21wbGV0ZS53YXYnLFxuICAgICAgY2xvY2tfdGljazogJ2Fzc2V0cy9hdWRpby9jbG9ja190aWNrLndhdicsXG4gICAgICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShcbiAgICBrZXk6ICdwaWNrdXAnIHwgJ3NuYXAnIHwgJ3RpY2tfb2snIHwgJ3B1Ymxpc2gnIHwgJ2NydW1wbGUnIHwgJ3NoaWZ0X2NvbXBsZXRlJyB8ICdjbG9ja190aWNrJyB8ICd1aV9jbGljaycsXG4gICAgcmF0ZSA9IDEuMFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7IHJhdGUsIGppdHRlcjoga2V5ID09PSAnc25hcCcgfHwga2V5ID09PSAncGlja3VwJyA/IDAuMDQgOiAwIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDaXRhdGlvbkVudHJ5LCBNaWxlc3RvbmVSYW5rIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTUlMRVNUT05FX1JBTktTOiBNaWxlc3RvbmVSYW5rW10gPSBbXG4gIHsgdGl0bGU6ICdKdW5pb3IgUHJvb2ZyZWFkZXInLCBtaW5SZXB1dGF0aW9uOiAwLCBiYWRnZUNvbG9yOiAnIzVCN0E2NycgfSxcbiAgeyB0aXRsZTogJ0Rlc2sgQ29weS1FZGl0b3InLCBtaW5SZXB1dGF0aW9uOiA0NTAsIGJhZGdlQ29sb3I6ICcjMkU3RDVCJyB9LFxuICB7IHRpdGxlOiAnU2VuaW9yIEJpYmxpb2dyYXBoZXInLCBtaW5SZXB1dGF0aW9uOiAxMDUwLCBiYWRnZUNvbG9yOiAnIzFFNkI3QicgfSxcbiAgeyB0aXRsZTogJ01hbmFnaW5nIEVkaXRvcicsIG1pblJlcHV0YXRpb246IDE4NTAsIGJhZGdlQ29sb3I6ICcjOUM2RjIzJyB9LFxuICB7IHRpdGxlOiAnQ2hpZWYgQ2l0YXRpb24gRmVsbG93JywgbWluUmVwdXRhdGlvbjogMjkwMCwgYmFkZ2VDb2xvcjogJyM4QjNBMkInIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0UmFua0ZvclJlcHV0YXRpb24ocmVwOiBudW1iZXIpOiBNaWxlc3RvbmVSYW5rIHtcbiAgbGV0IGN1cnJlbnQgPSBNSUxFU1RPTkVfUkFOS1NbMF07XG4gIGZvciAoY29uc3QgcmFuayBvZiBNSUxFU1RPTkVfUkFOS1MpIHtcbiAgICBpZiAocmVwID49IHJhbmsubWluUmVwdXRhdGlvbikge1xuICAgICAgY3VycmVudCA9IHJhbms7XG4gICAgfVxuICB9XG4gIHJldHVybiBjdXJyZW50O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0TmV4dFJhbmsocmVwOiBudW1iZXIpOiBNaWxlc3RvbmVSYW5rIHwgbnVsbCB7XG4gIGZvciAoY29uc3QgcmFuayBvZiBNSUxFU1RPTkVfUkFOS1MpIHtcbiAgICBpZiAocmVwIDwgcmFuay5taW5SZXB1dGF0aW9uKSB7XG4gICAgICByZXR1cm4gcmFuaztcbiAgICB9XG4gIH1cbiAgcmV0dXJuIG51bGw7XG59XG5cbmV4cG9ydCBjb25zdCBNTEFfQ0lUQVRJT05TOiBDaXRhdGlvbkVudHJ5W10gPSBbXG4gIHtcbiAgICBpZDogJ21sYS1nYXJjaWEnLFxuICAgIHN0eWxlOiAnTUxBJyxcbiAgICBzb3VyY2VUeXBlOiAnV2ViIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICdnYXJjaWEnLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IHJvbGU6ICdhdXRob3InLCBsYWJlbDogJ0F1dGhvcicsIHRleHQ6ICdHYXJjaWEsIEVsZW5hJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICd0aXRsZScsIGxhYmVsOiAnQXJ0aWNsZSBUaXRsZScsIHRleHQ6ICdVcmJhbiBCZWVzIG9uIFJvb2Z0b3BzJywgcHJlZml4UHVuY3Q6ICdcdTIwMUMnLCBzdWZmaXhQdW5jdDogJy5cdTIwMUQnIH0sXG4gICAgICB7IHJvbGU6ICdjb250YWluZXInLCBsYWJlbDogJ1dlYnNpdGUnLCB0ZXh0OiAnQ2l2aWMgRWNvbG9neSBXZWVrbHknLCBpdGFsaWM6IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcsJyB9LFxuICAgICAgeyByb2xlOiAnZGF0ZScsIGxhYmVsOiAnRGF0ZScsIHRleHQ6ICcxNCBNYXkgMjAyNCcsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcsJyB9LFxuICAgICAgeyByb2xlOiAndXJsJywgbGFiZWw6ICdVUkwnLCB0ZXh0OiAnY2l2aWNlY29sb2d5Lm9yZy9yb29mdG9wLWJlZXMnLCBtb25vOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICBdLFxuICAgIGluVGV4dFRhZzogJyhHYXJjaWEgNDIpJyxcbiAgICBleGNlcnB0OiAnUm9vZnRvcCBjbG92ZXIgYmVkcyBib29zdGVkIG5laWdoYm9yaG9vZCBiZWUgdmlzaXRzIGJ5IHRoaXJ0eSBwZXJjZW50IF9fX18uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWxhLWJyb29rcycsXG4gICAgc3R5bGU6ICdNTEEnLFxuICAgIHNvdXJjZVR5cGU6ICdQcmludCBCb29rJyxcbiAgICBzb3J0S2V5OiAnYnJvb2tzJyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnQnJvb2tzLCBKb3JkYW4nLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3RpdGxlJywgbGFiZWw6ICdCb29rIFRpdGxlJywgdGV4dDogJ01hcHMgb2YgdGhlIEFuY2llbnQgU2VhcycsIGl0YWxpYzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICdwdWJsaXNoZXInLCBsYWJlbDogJ1B1Ymxpc2hlcicsIHRleHQ6ICdIYXJib3IgUHJlc3MnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLCcgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ1llYXInLCB0ZXh0OiAnMjAyMicsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgIF0sXG4gICAgaW5UZXh0VGFnOiAnKEJyb29rcyAxMTgpJyxcbiAgICBleGNlcnB0OiAnRWFybHkgaGFyYm9yIGNoYXJ0cyByZWxpZWQgb24ga25vdHRlZCByb3BlcyBhbmQgY29hc3RhbCBsYW5kbWFya3MgX19fXy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtbGEtdGFuYWthJyxcbiAgICBzdHlsZTogJ01MQScsXG4gICAgc291cmNlVHlwZTogJ1dlYiBBcnRpY2xlJyxcbiAgICBzb3J0S2V5OiAndGFuYWthJyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnVGFuYWthLCBLZW5qaScsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnT3JpZ2FtaSBIaW5nZXMgaW4gU3BhY2UnLCBwcmVmaXhQdW5jdDogJ1x1MjAxQycsIHN1ZmZpeFB1bmN0OiAnLlx1MjAxRCcgfSxcbiAgICAgIHsgcm9sZTogJ2NvbnRhaW5lcicsIGxhYmVsOiAnV2Vic2l0ZScsIHRleHQ6ICdPcmJpdGFsIERlc2lnbiBSZXZpZXcnLCBpdGFsaWM6IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcsJyB9LFxuICAgICAgeyByb2xlOiAnZGF0ZScsIGxhYmVsOiAnRGF0ZScsIHRleHQ6ICc4IE5vdi4gMjAyMycsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcsJyB9LFxuICAgICAgeyByb2xlOiAndXJsJywgbGFiZWw6ICdVUkwnLCB0ZXh0OiAnb3JiaXRhbGRlc2lnbi5vcmcvb3JpZ2FtaScsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgIF0sXG4gICAgaW5UZXh0VGFnOiAnKFRhbmFrYSAxOSknLFxuICAgIGV4Y2VycHQ6ICdGb2xkYWJsZSBzb2xhciBwYW5lbHMgdW5wYWNrIHNtb290aGx5IHdpdGhvdXQgaGVhdnkgbWV0YWwgam9pbnRzIF9fX18uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWxhLW9rYWZvcicsXG4gICAgc3R5bGU6ICdNTEEnLFxuICAgIHNvdXJjZVR5cGU6ICdXZWIgQXJ0aWNsZScsXG4gICAgc29ydEtleTogJ29rYWZvcicsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgcm9sZTogJ2F1dGhvcicsIGxhYmVsOiAnQXV0aG9yJywgdGV4dDogJ09rYWZvciwgRGF2aWQnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3RpdGxlJywgbGFiZWw6ICdBcnRpY2xlIFRpdGxlJywgdGV4dDogJ0Fjb3VzdGljIFJlZWZzIGF0IERhd24nLCBwcmVmaXhQdW5jdDogJ1x1MjAxQycsIHN1ZmZpeFB1bmN0OiAnLlx1MjAxRCcgfSxcbiAgICAgIHsgcm9sZTogJ2NvbnRhaW5lcicsIGxhYmVsOiAnV2Vic2l0ZScsIHRleHQ6ICdNYXJpbmUgRmllbGQgTm90ZXMnLCBpdGFsaWM6IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcsJyB9LFxuICAgICAgeyByb2xlOiAnZGF0ZScsIGxhYmVsOiAnRGF0ZScsIHRleHQ6ICczIE1hci4gMjAyNScsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcsJyB9LFxuICAgICAgeyByb2xlOiAndXJsJywgbGFiZWw6ICdVUkwnLCB0ZXh0OiAnbWFyaW5lZmllbGQub3JnL2NvcmFsLXNvdW5kJywgbW9ubzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoT2thZm9yIDcpJyxcbiAgICBleGNlcnB0OiAnSGVhbHRoeSBjb3JhbCByZWVmcyBjcmFja2xlIHdpdGggc2hyaW1wIGNsaWNrcyB0aGF0IGd1aWRlIHlvdW5nIGZpc2ggaG9tZSBfX19fLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21sYS1hbHZhcmV6JyxcbiAgICBzdHlsZTogJ01MQScsXG4gICAgc291cmNlVHlwZTogJ1ByaW50IEJvb2snLFxuICAgIHNvcnRLZXk6ICdhbHZhcmV6JyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnQWx2YXJleiwgTWF0ZW8nLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3RpdGxlJywgbGFiZWw6ICdCb29rIFRpdGxlJywgdGV4dDogJ0dsYWNpZXJzIG9mIHRoZSBIaWdoIEFuZGVzJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3B1Ymxpc2hlcicsIGxhYmVsOiAnUHVibGlzaGVyJywgdGV4dDogJ1N1bW1pdCBCb29rcycsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcsJyB9LFxuICAgICAgeyByb2xlOiAnZGF0ZScsIGxhYmVsOiAnWWVhcicsIHRleHQ6ICcyMDIxJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoQWx2YXJleiA2NCknLFxuICAgIGV4Y2VycHQ6ICdJY2UgY29yZXMgcHJlc2VydmUgdm9sY2FuaWMgYXNoIGxheWVycyBmcm9tIGNlbnR1cmllcyBvZiBtb3VudGFpbiBlcnVwdGlvbnMgX19fXy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtbGEtaGFzc2FuJyxcbiAgICBzdHlsZTogJ01MQScsXG4gICAgc291cmNlVHlwZTogJ1dlYiBBcnRpY2xlJyxcbiAgICBzb3J0S2V5OiAnaGFzc2FuJyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnSGFzc2FuLCBOYWRpYScsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnU29sYXIgTWljcm9ncmlkcyBmb3IgSXNsYW5kcycsIHByZWZpeFB1bmN0OiAnXHUyMDFDJywgc3VmZml4UHVuY3Q6ICcuXHUyMDFEJyB9LFxuICAgICAgeyByb2xlOiAnY29udGFpbmVyJywgbGFiZWw6ICdXZWJzaXRlJywgdGV4dDogJ0NsZWFuIEdyaWQgRGlnZXN0JywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLCcgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ0RhdGUnLCB0ZXh0OiAnMjIgQXVnLiAyMDI0JywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJywnIH0sXG4gICAgICB7IHJvbGU6ICd1cmwnLCBsYWJlbDogJ1VSTCcsIHRleHQ6ICdjbGVhbmdyaWQub3JnL2lzbGFuZHMnLCBtb25vOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICBdLFxuICAgIGluVGV4dFRhZzogJyhIYXNzYW4gMzEpJyxcbiAgICBleGNlcnB0OiAnQmF0dGVyeSBiYW5rcyBhbGxvdyBjb2FzdGFsIHRvd25zIHRvIGtlZXAgY2xpbmljcyBwb3dlcmVkIGR1cmluZyBzdG9ybXMgX19fXy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtbGEtbGluZHF2aXN0JyxcbiAgICBzdHlsZTogJ01MQScsXG4gICAgc291cmNlVHlwZTogJ1dlYiBBcnRpY2xlJyxcbiAgICBzb3J0S2V5OiAnbGluZHF2aXN0JyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnTGluZHF2aXN0LCBIYW5uYWgnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3RpdGxlJywgbGFiZWw6ICdBcnRpY2xlIFRpdGxlJywgdGV4dDogJ1RyYWNraW5nIEFyY3RpYyBUZXJucycsIHByZWZpeFB1bmN0OiAnXHUyMDFDJywgc3VmZml4UHVuY3Q6ICcuXHUyMDFEJyB9LFxuICAgICAgeyByb2xlOiAnY29udGFpbmVyJywgbGFiZWw6ICdXZWJzaXRlJywgdGV4dDogJ0ZseXdheSBKb3VybmFsJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLCcgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ0RhdGUnLCB0ZXh0OiAnMTkgSmFuLiAyMDI0JywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJywnIH0sXG4gICAgICB7IHJvbGU6ICd1cmwnLCBsYWJlbDogJ1VSTCcsIHRleHQ6ICdmbHl3YXlqb3VybmFsLm9yZy90ZXJucycsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgIF0sXG4gICAgaW5UZXh0VGFnOiAnKExpbmRxdmlzdCA1NSknLFxuICAgIGV4Y2VycHQ6ICdUaW55IGdlb2xvY2F0b3JzIHJldmVhbCB0aGUgbG9uZ2VzdCBwb2xlLXRvLXBvbGUgbWlncmF0aW9uIG9uIEVhcnRoIF9fX18uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWxhLW5vdmFrJyxcbiAgICBzdHlsZTogJ01MQScsXG4gICAgc291cmNlVHlwZTogJ1ByaW50IEJvb2snLFxuICAgIHNvcnRLZXk6ICdub3ZhaycsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgcm9sZTogJ2F1dGhvcicsIGxhYmVsOiAnQXV0aG9yJywgdGV4dDogJ05vdmFrLCBDbGFpcmUnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3RpdGxlJywgbGFiZWw6ICdCb29rIFRpdGxlJywgdGV4dDogJ0dsYXNzd29ya3Mgb2YgdGhlIEJyb256ZSBBZ2UnLCBpdGFsaWM6IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAncHVibGlzaGVyJywgbGFiZWw6ICdQdWJsaXNoZXInLCB0ZXh0OiAnS2lsbiAmIExvb20nLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLCcgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ1llYXInLCB0ZXh0OiAnMjAyMCcsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgIF0sXG4gICAgaW5UZXh0VGFnOiAnKE5vdmFrIDkzKScsXG4gICAgZXhjZXJwdDogJ0NvYmFsdCBwaWdtZW50cyB0cmFkZWQgYWNyb3NzIHJpdmVyIHJvdXRlcyBnYXZlIGVhcmx5IGJlYWRzIHRoZWlyIGRlZXAgYmx1ZSBodWUgX19fXy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtbGEtcGF0ZWwnLFxuICAgIHN0eWxlOiAnTUxBJyxcbiAgICBzb3VyY2VUeXBlOiAnV2ViIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICdwYXRlbCcsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgcm9sZTogJ2F1dGhvcicsIGxhYmVsOiAnQXV0aG9yJywgdGV4dDogJ1BhdGVsLCBQcml5YScsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnTXljZWxpdW0gQnJpY2tzIGluIEFyY2hpdGVjdHVyZScsIHByZWZpeFB1bmN0OiAnXHUyMDFDJywgc3VmZml4UHVuY3Q6ICcuXHUyMDFEJyB9LFxuICAgICAgeyByb2xlOiAnY29udGFpbmVyJywgbGFiZWw6ICdXZWJzaXRlJywgdGV4dDogJ1RpbWJlciAmIEVhcnRoJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLCcgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ0RhdGUnLCB0ZXh0OiAnNiBPY3QuIDIwMjQnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLCcgfSxcbiAgICAgIHsgcm9sZTogJ3VybCcsIGxhYmVsOiAnVVJMJywgdGV4dDogJ3RpbWJlcmVhcnRoLm9yZy9teWNlbGl1bScsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgIF0sXG4gICAgaW5UZXh0VGFnOiAnKFBhdGVsIDE0KScsXG4gICAgZXhjZXJwdDogJ0Z1bmdhbCByb290IG5ldHdvcmtzIGJpbmQgYWdyaWN1bHR1cmFsIGh1c2tzIGludG8gbGlnaHR3ZWlnaHQgYWNvdXN0aWMgcGFuZWxzIF9fX18uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbWxhLXNhdG8nLFxuICAgIHN0eWxlOiAnTUxBJyxcbiAgICBzb3VyY2VUeXBlOiAnV2ViIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICdzYXRvJyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnU2F0bywgUmVuJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICd0aXRsZScsIGxhYmVsOiAnQXJ0aWNsZSBUaXRsZScsIHRleHQ6ICdWb2xjYW5pYyBWZW50cyBvbiB0aGUgU2VhZmxvb3InLCBwcmVmaXhQdW5jdDogJ1x1MjAxQycsIHN1ZmZpeFB1bmN0OiAnLlx1MjAxRCcgfSxcbiAgICAgIHsgcm9sZTogJ2NvbnRhaW5lcicsIGxhYmVsOiAnV2Vic2l0ZScsIHRleHQ6ICdBYnlzc2FsIEF0bGFzJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLCcgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ0RhdGUnLCB0ZXh0OiAnMTEgRmViLiAyMDI1JywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJywnIH0sXG4gICAgICB7IHJvbGU6ICd1cmwnLCBsYWJlbDogJ1VSTCcsIHRleHQ6ICdhYnlzc2FsYXRsYXMub3JnL3ZlbnRzJywgbW9ubzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoU2F0byAyOCknLFxuICAgIGV4Y2VycHQ6ICdNaW5lcmFsIGNoaW1uZXlzIG5vdXJpc2ggdHViZSB3b3JtcyBtaWxlcyBiZWxvdyB0aGUgcmVhY2ggb2Ygc3VubGlnaHQgX19fXy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEFQQV9DSVRBVElPTlM6IENpdGF0aW9uRW50cnlbXSA9IFtcbiAge1xuICAgIGlkOiAnYXBhLWNoZW4nLFxuICAgIHN0eWxlOiAnQVBBJyxcbiAgICBzb3VyY2VUeXBlOiAnSm91cm5hbCBBcnRpY2xlJyxcbiAgICBzb3J0S2V5OiAnY2hlbicsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgcm9sZTogJ2F1dGhvcicsIGxhYmVsOiAnQXV0aG9yJywgdGV4dDogJ0NoZW4sIE0uJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJycgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ1llYXInLCB0ZXh0OiAnMjAyMycsIHByZWZpeFB1bmN0OiAnKCcsIHN1ZmZpeFB1bmN0OiAnKS4nIH0sXG4gICAgICB7IHJvbGU6ICd0aXRsZScsIGxhYmVsOiAnQXJ0aWNsZSBUaXRsZScsIHRleHQ6ICdLaW5ldGljIG9yaWdhbWkgaW4gbWljcm8tcm9ib3RpY3MnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ2NvbnRhaW5lcicsIGxhYmVsOiAnSm91cm5hbCcsIHRleHQ6ICdKb3VybmFsIG9mIEtpbmV0aWMgRGVzaWduJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3VybCcsIGxhYmVsOiAnVVJMJywgdGV4dDogJ2h0dHBzOi8va2luZXRpY2Rlc2lnbi5vcmcvb3JpZ2FtaScsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoQ2hlbiwgMjAyMyknLFxuICAgIGV4Y2VycHQ6ICdQYXBlci1pbnNwaXJlZCBmbGV4dXJlcyByZWR1Y2Ugam9pbnQgd2VhciBpbnNpZGUgc3VyZ2ljYWwgbWljcm8tdG9vbHMgX19fXy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcGEtbW9yYWxlcycsXG4gICAgc3R5bGU6ICdBUEEnLFxuICAgIHNvdXJjZVR5cGU6ICdXZWIgQXJ0aWNsZScsXG4gICAgc29ydEtleTogJ21vcmFsZXMnLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IHJvbGU6ICdhdXRob3InLCBsYWJlbDogJ0F1dGhvcicsIHRleHQ6ICdNb3JhbGVzLCBTLicsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgICB7IHJvbGU6ICdkYXRlJywgbGFiZWw6ICdZZWFyJywgdGV4dDogJzIwMjQnLCBwcmVmaXhQdW5jdDogJygnLCBzdWZmaXhQdW5jdDogJykuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnUmFpbiBnYXJkZW5zIGFuZCB1cmJhbiBmbG9vZCBjb250cm9sJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICdjb250YWluZXInLCBsYWJlbDogJ1dlYnNpdGUnLCB0ZXh0OiAnV2F0ZXJzaGVkIFNjaWVuY2UgSHViJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3VybCcsIGxhYmVsOiAnVVJMJywgdGV4dDogJ2h0dHBzOi8vd2F0ZXJzaGVkaHViLm9yZy9yYWluLWdhcmRlbnMnLCBtb25vOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnJyB9LFxuICAgIF0sXG4gICAgaW5UZXh0VGFnOiAnKE1vcmFsZXMsIDIwMjQpJyxcbiAgICBleGNlcnB0OiAnTmF0aXZlIHNlZGdlIGJhc2lucyBhYnNvcmIgc3Rvcm0gcnVub2ZmIGJlZm9yZSBpdCBvdmVyd2hlbG1zIGNpdHkgZHJhaW5zIF9fX18uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYXBhLWtlbGxlcicsXG4gICAgc3R5bGU6ICdBUEEnLFxuICAgIHNvdXJjZVR5cGU6ICdKb3VybmFsIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICdrZWxsZXInLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IHJvbGU6ICdhdXRob3InLCBsYWJlbDogJ0F1dGhvcicsIHRleHQ6ICdLZWxsZXIsIEEuJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJycgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ1llYXInLCB0ZXh0OiAnMjAyMicsIHByZWZpeFB1bmN0OiAnKCcsIHN1ZmZpeFB1bmN0OiAnKS4nIH0sXG4gICAgICB7IHJvbGU6ICd0aXRsZScsIGxhYmVsOiAnQXJ0aWNsZSBUaXRsZScsIHRleHQ6ICdNZW1vcnkgcGFsYWNlcyBpbiBtaWRkbGUtc2Nob29sIHN0dWR5JywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICdjb250YWluZXInLCBsYWJlbDogJ0pvdXJuYWwnLCB0ZXh0OiAnTGVhcm5pbmcgU2NpZW5jZSBRdWFydGVybHknLCBpdGFsaWM6IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAndXJsJywgbGFiZWw6ICdVUkwnLCB0ZXh0OiAnaHR0cHM6Ly9sZWFybnNjaS5vcmcvbWVtb3J5LXBhbGFjZScsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoS2VsbGVyLCAyMDIyKScsXG4gICAgZXhjZXJwdDogJ0xpbmtpbmcgdm9jYWJ1bGFyeSB0byBmYW1pbGlhciByb29tIGxheW91dHMgaW1wcm92ZWQgcmVjYWxsIGFmdGVyIHR3byB3ZWVrcyBfX19fLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FwYS1tZW5zYWgnLFxuICAgIHN0eWxlOiAnQVBBJyxcbiAgICBzb3VyY2VUeXBlOiAnV2ViIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICdtZW5zYWgnLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IHJvbGU6ICdhdXRob3InLCBsYWJlbDogJ0F1dGhvcicsIHRleHQ6ICdNZW5zYWgsIEsuJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJycgfSxcbiAgICAgIHsgcm9sZTogJ2RhdGUnLCBsYWJlbDogJ1llYXInLCB0ZXh0OiAnMjAyNScsIHByZWZpeFB1bmN0OiAnKCcsIHN1ZmZpeFB1bmN0OiAnKS4nIH0sXG4gICAgICB7IHJvbGU6ICd0aXRsZScsIGxhYmVsOiAnQXJ0aWNsZSBUaXRsZScsIHRleHQ6ICdMaXN0ZW5pbmcgdG8gd2hhbGVzIHdpdGggZmliZXIgY2FibGVzJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICdjb250YWluZXInLCBsYWJlbDogJ1dlYnNpdGUnLCB0ZXh0OiAnT2NlYW4gQWNvdXN0aWNzIFRvZGF5JywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3VybCcsIGxhYmVsOiAnVVJMJywgdGV4dDogJ2h0dHBzOi8vb2NlYW5hY291c3RpY3Mub3JnL2NhYmxlcycsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoTWVuc2FoLCAyMDI1KScsXG4gICAgZXhjZXJwdDogJ1VuZGVyc2VhIHRlbGVjb20gZmliZXJzIGRvdWJsZSBhcyBxdWlldCBsaXN0ZW5pbmcgYXJyYXlzIGZvciB3aGFsZSBzb25ncyBfX19fLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FwYS1kdWJvaXMnLFxuICAgIHN0eWxlOiAnQVBBJyxcbiAgICBzb3VyY2VUeXBlOiAnSm91cm5hbCBBcnRpY2xlJyxcbiAgICBzb3J0S2V5OiAnZHVib2lzJyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnRHVib2lzLCBMLicsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgICB7IHJvbGU6ICdkYXRlJywgbGFiZWw6ICdZZWFyJywgdGV4dDogJzIwMjEnLCBwcmVmaXhQdW5jdDogJygnLCBzdWZmaXhQdW5jdDogJykuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnVHJlZSByaW5ncyBhbmQgbWVkaWV2YWwgZHJvdWdodCBtYXBzJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICdjb250YWluZXInLCBsYWJlbDogJ0pvdXJuYWwnLCB0ZXh0OiAnSGlzdG9yaWNhbCBDbGltYXRlIE5vdGVzJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3VybCcsIGxhYmVsOiAnVVJMJywgdGV4dDogJ2h0dHBzOi8vY2xpbWF0ZWhpc3Rvcnkub3JnL3JpbmdzJywgbW9ubzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJycgfSxcbiAgICBdLFxuICAgIGluVGV4dFRhZzogJyhEdWJvaXMsIDIwMjEpJyxcbiAgICBleGNlcnB0OiAnTmFycm93IG9hayBncm93dGggcmluZ3MgYWxpZ24gY2xvc2VseSB3aXRoIGZvdXJ0ZWVudGgtY2VudHVyeSBoYXJ2ZXN0IHJlY29yZHMgX19fXy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcGEtZmFyYWgnLFxuICAgIHN0eWxlOiAnQVBBJyxcbiAgICBzb3VyY2VUeXBlOiAnV2ViIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICdmYXJhaCcsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgcm9sZTogJ2F1dGhvcicsIGxhYmVsOiAnQXV0aG9yJywgdGV4dDogJ0ZhcmFoLCBSLicsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgICB7IHJvbGU6ICdkYXRlJywgbGFiZWw6ICdZZWFyJywgdGV4dDogJzIwMjQnLCBwcmVmaXhQdW5jdDogJygnLCBzdWZmaXhQdW5jdDogJykuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnQmlvbHVtaW5lc2NlbnQgZnVuZ2kgaW4gZGFtcCBmb3Jlc3RzJywgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICdjb250YWluZXInLCBsYWJlbDogJ1dlYnNpdGUnLCB0ZXh0OiAnQ2Fub3B5IEZpZWxkIEFyY2hpdmUnLCBpdGFsaWM6IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAndXJsJywgbGFiZWw6ICdVUkwnLCB0ZXh0OiAnaHR0cHM6Ly9jYW5vcHlhcmNoaXZlLm9yZy9nbG93LWZ1bmdpJywgbW9ubzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJycgfSxcbiAgICBdLFxuICAgIGluVGV4dFRhZzogJyhGYXJhaCwgMjAyNCknLFxuICAgIGV4Y2VycHQ6ICdTb2Z0IGdyZWVuIGxhbnRlcm4gZ2xvdyBhdHRyYWN0cyBub2N0dXJuYWwgYmVldGxlcyB0aGF0IHNjYXR0ZXIgZnVuZ2FsIHNwb3JlcyBfX19fLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FwYS13aWxsaWFtcycsXG4gICAgc3R5bGU6ICdBUEEnLFxuICAgIHNvdXJjZVR5cGU6ICdKb3VybmFsIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICd3aWxsaWFtcycsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgcm9sZTogJ2F1dGhvcicsIGxhYmVsOiAnQXV0aG9yJywgdGV4dDogJ1dpbGxpYW1zLCBULicsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgICB7IHJvbGU6ICdkYXRlJywgbGFiZWw6ICdZZWFyJywgdGV4dDogJzIwMjMnLCBwcmVmaXhQdW5jdDogJygnLCBzdWZmaXhQdW5jdDogJykuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnQ29vbCBwYXZlbWVudHMgaW4gZGVzZXJ0IG5laWdoYm9yaG9vZHMnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ2NvbnRhaW5lcicsIGxhYmVsOiAnSm91cm5hbCcsIHRleHQ6ICdVcmJhbiBIZWF0IFJldmlldycsIGl0YWxpYzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICd1cmwnLCBsYWJlbDogJ1VSTCcsIHRleHQ6ICdodHRwczovL3VyYmFuaGVhdHJldmlldy5vcmcvY29vbC1yb2FkcycsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoV2lsbGlhbXMsIDIwMjMpJyxcbiAgICBleGNlcnB0OiAnUmVmbGVjdGl2ZSBzdHJlZXQgY29hdGluZ3MgbG93ZXJlZCBhZnRlcm5vb24gYXNwaGFsdCB0ZW1wZXJhdHVyZXMgYnkgc2l4IGRlZ3JlZXMgX19fXy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhcGEtcGFyaycsXG4gICAgc3R5bGU6ICdBUEEnLFxuICAgIHNvdXJjZVR5cGU6ICdXZWIgQXJ0aWNsZScsXG4gICAgc29ydEtleTogJ3BhcmsnLFxuICAgIHNsb3RzOiBbXG4gICAgICB7IHJvbGU6ICdhdXRob3InLCBsYWJlbDogJ0F1dGhvcicsIHRleHQ6ICdQYXJrLCBKLicsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgICB7IHJvbGU6ICdkYXRlJywgbGFiZWw6ICdZZWFyJywgdGV4dDogJzIwMjUnLCBwcmVmaXhQdW5jdDogJygnLCBzdWZmaXhQdW5jdDogJykuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnQmFtYm9vIGJyaWRnZXMgYW5kIHRlbnNpbGUgc3RyZW5ndGgnLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ2NvbnRhaW5lcicsIGxhYmVsOiAnV2Vic2l0ZScsIHRleHQ6ICdTdHJ1Y3R1cmFsIENyYWZ0IFdlZWtseScsIGl0YWxpYzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICd1cmwnLCBsYWJlbDogJ1VSTCcsIHRleHQ6ICdodHRwczovL3N0cnVjdHVyYWxjcmFmdC5vcmcvYmFtYm9vJywgbW9ubzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJycgfSxcbiAgICBdLFxuICAgIGluVGV4dFRhZzogJyhQYXJrLCAyMDI1KScsXG4gICAgZXhjZXJwdDogJ0xhbWluYXRlZCBiYW1ib28gY3VsbXMgZmxleCBncmFjZWZ1bGx5IHVuZGVyIG1vbnNvb24gd2luZCBndXN0cyBfX19fLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FwYS1yb3NzaScsXG4gICAgc3R5bGU6ICdBUEEnLFxuICAgIHNvdXJjZVR5cGU6ICdKb3VybmFsIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICdyb3NzaScsXG4gICAgc2xvdHM6IFtcbiAgICAgIHsgcm9sZTogJ2F1dGhvcicsIGxhYmVsOiAnQXV0aG9yJywgdGV4dDogJ1Jvc3NpLCBDLicsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgICB7IHJvbGU6ICdkYXRlJywgbGFiZWw6ICdZZWFyJywgdGV4dDogJzIwMjInLCBwcmVmaXhQdW5jdDogJygnLCBzdWZmaXhQdW5jdDogJykuJyB9LFxuICAgICAgeyByb2xlOiAndGl0bGUnLCBsYWJlbDogJ0FydGljbGUgVGl0bGUnLCB0ZXh0OiAnUmVzdG9yaW5nIGluayBvbiBwYXJjaG1lbnQgc2Nyb2xscycsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAnY29udGFpbmVyJywgbGFiZWw6ICdKb3VybmFsJywgdGV4dDogJ0FyY2hpdmFsIEltYWdpbmcgTGV0dGVycycsIGl0YWxpYzogdHJ1ZSwgcHJlZml4UHVuY3Q6ICcnLCBzdWZmaXhQdW5jdDogJy4nIH0sXG4gICAgICB7IHJvbGU6ICd1cmwnLCBsYWJlbDogJ1VSTCcsIHRleHQ6ICdodHRwczovL2FyY2hpdmFsaW1hZ2luZy5vcmcvc2Nyb2xscycsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoUm9zc2ksIDIwMjIpJyxcbiAgICBleGNlcnB0OiAnTXVsdGlzcGVjdHJhbCBjYW1lcmFzIHVuY292ZXIgZmFkZWQgbWFyZ2luYWwgbm90ZXMgd2l0aG91dCB0b3VjaGluZyB0aGUgdmVsbHVtIF9fX18uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYXBhLXpoYW8nLFxuICAgIHN0eWxlOiAnQVBBJyxcbiAgICBzb3VyY2VUeXBlOiAnV2ViIEFydGljbGUnLFxuICAgIHNvcnRLZXk6ICd6aGFvJyxcbiAgICBzbG90czogW1xuICAgICAgeyByb2xlOiAnYXV0aG9yJywgbGFiZWw6ICdBdXRob3InLCB0ZXh0OiAnWmhhbywgWS4nLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnJyB9LFxuICAgICAgeyByb2xlOiAnZGF0ZScsIGxhYmVsOiAnWWVhcicsIHRleHQ6ICcyMDI0JywgcHJlZml4UHVuY3Q6ICcoJywgc3VmZml4UHVuY3Q6ICcpLicgfSxcbiAgICAgIHsgcm9sZTogJ3RpdGxlJywgbGFiZWw6ICdBcnRpY2xlIFRpdGxlJywgdGV4dDogJ0tlbHAgZm9yZXN0cyBhcyBjb2FzdGFsIGNhcmJvbiBzaW5rcycsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcuJyB9LFxuICAgICAgeyByb2xlOiAnY29udGFpbmVyJywgbGFiZWw6ICdXZWJzaXRlJywgdGV4dDogJ1BhY2lmaWMgS2VscCBNb25pdG9yJywgaXRhbGljOiB0cnVlLCBwcmVmaXhQdW5jdDogJycsIHN1ZmZpeFB1bmN0OiAnLicgfSxcbiAgICAgIHsgcm9sZTogJ3VybCcsIGxhYmVsOiAnVVJMJywgdGV4dDogJ2h0dHBzOi8vcGFjaWZpY2tlbHAub3JnL2NhcmJvbi1zaW5rcycsIG1vbm86IHRydWUsIHByZWZpeFB1bmN0OiAnJywgc3VmZml4UHVuY3Q6ICcnIH0sXG4gICAgXSxcbiAgICBpblRleHRUYWc6ICcoWmhhbywgMjAyNCknLFxuICAgIGV4Y2VycHQ6ICdHaWFudCBrZWxwIGJsYWRlcyBncm93IHVwIHRvIGhhbGYgYSBtZXRlciBwZXIgZGF5IGluIG51dHJpZW50LXJpY2ggY3VycmVudHMgX19fXy4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdEVudHJ5UGxhaW5TZWdtZW50cyhcbiAgZW50cnk6IENpdGF0aW9uRW50cnlcbik6IEFycmF5PHsgdGV4dDogc3RyaW5nOyBpdGFsaWM/OiBib29sZWFuOyBtb25vPzogYm9vbGVhbiB9PiB7XG4gIGNvbnN0IHNlZ3M6IEFycmF5PHsgdGV4dDogc3RyaW5nOyBpdGFsaWM/OiBib29sZWFuOyBtb25vPzogYm9vbGVhbiB9PiA9IFtdO1xuICBlbnRyeS5zbG90cy5mb3JFYWNoKChzbG90LCBpZHgpID0+IHtcbiAgICBpZiAoaWR4ID4gMCkge1xuICAgICAgc2Vncy5wdXNoKHsgdGV4dDogJyAnIH0pO1xuICAgIH1cbiAgICBpZiAoc2xvdC5wcmVmaXhQdW5jdCkge1xuICAgICAgc2Vncy5wdXNoKHsgdGV4dDogc2xvdC5wcmVmaXhQdW5jdCB9KTtcbiAgICB9XG4gICAgc2Vncy5wdXNoKHsgdGV4dDogc2xvdC50ZXh0LCBpdGFsaWM6IHNsb3QuaXRhbGljLCBtb25vOiBzbG90Lm1vbm8gfSk7XG4gICAgaWYgKHNsb3Quc3VmZml4UHVuY3QpIHtcbiAgICAgIHNlZ3MucHVzaCh7IHRleHQ6IHNsb3Quc3VmZml4UHVuY3QgfSk7XG4gICAgfVxuICB9KTtcbiAgcmV0dXJuIHNlZ3M7XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB0eXBlIHsgR2FtZU1vZGUsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIHJlcHV0YXRpb246IDAsXG4gIHRvdGFsUHVibGlzaGVkOiAwLFxuICBiZXN0U2hpZnQ6IDAsXG4gIHByZWZlcnJlZE1vZGU6ICdNSVhFRCcsXG59O1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjaXRlX3NvcnRfc2F2ZV92MSc7XG5cbmZ1bmN0aW9uIGlzVmFsaWRNb2RlKHZhbDogdW5rbm93bik6IHZhbCBpcyBHYW1lTW9kZSB7XG4gIHJldHVybiB2YWwgPT09ICdNTEEnIHx8IHZhbCA9PT0gJ0FQQScgfHwgdmFsID09PSAnTUlYRUQnO1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFBsYXllclNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICAgIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5oaWdoU2NvcmUpKSA6IDAsXG4gICAgICByZXB1dGF0aW9uOiBOdW1iZXIuaXNGaW5pdGUocmF3LnJlcHV0YXRpb24pID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5yZXB1dGF0aW9uKSkgOiAwLFxuICAgICAgdG90YWxQdWJsaXNoZWQ6IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxQdWJsaXNoZWQpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy50b3RhbFB1Ymxpc2hlZCkpIDogMCxcbiAgICAgIGJlc3RTaGlmdDogTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U2hpZnQpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5iZXN0U2hpZnQpKSA6IDAsXG4gICAgICBwcmVmZXJyZWRNb2RlOiBpc1ZhbGlkTW9kZShyYXcucHJlZmVycmVkTW9kZSkgPyByYXcucHJlZmVycmVkTW9kZSA6ICdNSVhFRCcsXG4gICAgfTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIH1cbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RQbGF5ZXJTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBkYXRhKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gRmFsbGJhY2sgc2lsZW50bHkgaWYgc3RvcmFnZSBicmlkZ2UgaXMgdW5hdmFpbGFibGVcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTG9hZGVkSW1hZ2VzLCBTb3VuZEJhbmsgfSBmcm9tICcuLi9hc3NldHMnO1xuaW1wb3J0IHtcbiAgQVBBX0NJVEFUSU9OUyxcbiAgTUxBX0NJVEFUSU9OUyxcbiAgZm9ybWF0RW50cnlQbGFpblNlZ21lbnRzLFxuICBnZXROZXh0UmFuayxcbiAgZ2V0UmFua0ZvclJlcHV0YXRpb24sXG59IGZyb20gJy4uL2RhdGEvY2l0YXRpb25zJztcbmltcG9ydCB7IHBlcnNpc3RQbGF5ZXJTYXZlIH0gZnJvbSAnLi4vc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIENpdGF0aW9uRW50cnksXG4gIENpdGF0aW9uU3R5bGUsXG4gIEdhbWVNb2RlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgU2F2ZURhdGEsXG4gIFNoaWZ0UGhhc2UsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIFJlY3Qge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBCdXR0b25EZWYge1xuICBpZDogc3RyaW5nO1xuICByZWN0OiBSZWN0O1xuICBsYWJlbDogc3RyaW5nO1xuICBlbmFibGVkPzogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIFRpbGVJdGVtIHtcbiAgaWQ6IHN0cmluZztcbiAgc2xvdEluZGV4OiBudW1iZXI7IC8vIGdyb3VuZC10cnV0aCBzbG90IGluZGV4IGluIGN1cnJlbnQgY2l0YXRpb25cbiAgdGV4dDogc3RyaW5nO1xuICBpdGFsaWM/OiBib29sZWFuO1xuICBtb25vPzogYm9vbGVhbjtcbiAgcGxhY2VkU2xvdDogbnVtYmVyIHwgbnVsbDsgLy8gaW5kZXggaW4gY3VycmVudCBzbG90cyBhcnJheSwgb3IgbnVsbCBpZiBpbiB0cmF5XG4gIGxvY2tlZDogYm9vbGVhbjtcbiAgaG9tZVg6IG51bWJlcjtcbiAgaG9tZVk6IG51bWJlcjtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBzaGFrZVRpbWVyOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTbG90Qm94IHtcbiAgaW5kZXg6IG51bWJlcjtcbiAgcmVjdDogUmVjdDtcbiAgcHJlZml4UHVuY3Q6IHN0cmluZztcbiAgc3VmZml4UHVuY3Q6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgaXRhbGljPzogYm9vbGVhbjtcbiAgdmFsaWRhdGVkOiBib29sZWFuO1xuICBlcnJvclRpbWVyOiBudW1iZXI7XG4gIHRpY2tQb3A6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZsb2F0aW5nVGV4dCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICB0ZXh0OiBzdHJpbmc7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBDcnVtcGxlUHJvamVjdGlsZSB7XG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbiAgdGFyZ2V0WDogbnVtYmVyO1xuICB0YXJnZXRZOiBudW1iZXI7XG4gIHQ6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbiAgcm90OiBudW1iZXI7XG4gIHZyb3Q6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFN0YW1wRWZmZWN0IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHQ6IG51bWJlcjtcbiAgZHVyYXRpb246IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIElua1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBNYXRjaFJvd0JveCB7XG4gIGVudHJ5OiBDaXRhdGlvbkVudHJ5O1xuICByZWN0OiBSZWN0O1xuICBtYXRjaGVkOiBib29sZWFuO1xuICBlcnJvclRpbWVyOiBudW1iZXI7XG4gIHRpY2tQb3A6IG51bWJlcjtcbn1cblxuY29uc3QgTUFYX0RSQUZUX1BJTEUgPSA1O1xuXG5mdW5jdGlvbiBoaXRUZXN0KHI6IFJlY3QsIHg6IG51bWJlciwgeTogbnVtYmVyKTogYm9vbGVhbiB7XG4gIHJldHVybiB4ID49IHIueCAmJiB4IDw9IHIueCArIHIudyAmJiB5ID49IHIueSAmJiB5IDw9IHIueSArIHIuaDtcbn1cblxuZnVuY3Rpb24gY2xhbXAodjogbnVtYmVyLCBsbzogbnVtYmVyLCBoaTogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KGxvLCBNYXRoLm1pbihoaSwgdikpO1xufVxuXG5mdW5jdGlvbiBzaHVmZmxlPFQ+KGFycjogVFtdKTogVFtdIHtcbiAgY29uc3Qgb3V0ID0gWy4uLmFycl07XG4gIGZvciAobGV0IGkgPSBvdXQubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICBbb3V0W2ldLCBvdXRbal1dID0gW291dFtqXSwgb3V0W2ldXTtcbiAgfVxuICByZXR1cm4gb3V0O1xufVxuXG5leHBvcnQgY2xhc3MgRGVza0dhbWUge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgaW1hZ2VzOiBMb2FkZWRJbWFnZXM7XG4gIHByaXZhdGUgc291bmRzOiBTb3VuZEJhbms7XG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGE7XG5cbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgcGFwZXJQYXR0ZXJuOiBDYW52YXNQYXR0ZXJuIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIG1vZGU6IEdhbWVNb2RlID0gJ01JWEVEJztcbiAgcHJpdmF0ZSBzdHlsZTogQ2l0YXRpb25TdHlsZSA9ICdNTEEnO1xuICBwcml2YXRlIHBoYXNlOiBTaGlmdFBoYXNlID0gJ2J1aWxkJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHNoaWZ0ID0gMTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSByZXB1dGF0aW9uID0gMDtcbiAgcHJpdmF0ZSBzaGlmdFJlcEdhaW5lZCA9IDA7XG4gIHByaXZhdGUgc2hpZnRFcnJvcnMgPSAwO1xuICBwcml2YXRlIHNoaWZ0UHVibGlzaGVkID0gMDtcbiAgcHJpdmF0ZSBzaGlmdE1hdGNoZXNEb25lID0gMDtcbiAgcHJpdmF0ZSB0aW1lTWF4ID0gMTEwO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSAxMTA7XG4gIHByaXZhdGUgbGFzdFRpY2tTZWNvbmQgPSA5OTk7XG4gIHByaXZhdGUgZHJhZnRQaWxlID0gMDtcbiAgcHJpdmF0ZSBzaG93SGludHMgPSB0cnVlO1xuICBwcml2YXRlIG1pbGVzdG9uZVVubG9ja2VkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBnYW1lT3ZlclJlYXNvbiA9ICdTaGlmdCBjbG9jayBleHBpcmVkISc7XG5cbiAgLy8gU2hpZnQgZGF0YVxuICBwcml2YXRlIHNoaWZ0RW50cmllczogQ2l0YXRpb25FbnRyeVtdID0gW107XG4gIHByaXZhdGUgY2l0YXRpb25JbmRleCA9IDA7XG4gIHByaXZhdGUgdGlsZXM6IFRpbGVJdGVtW10gPSBbXTtcbiAgcHJpdmF0ZSBzbG90czogU2xvdEJveFtdID0gW107XG4gIHByaXZhdGUgY2l0YXRpb25DbGVhckRlbGF5ID0gMDtcblxuICAvLyBNYXRjaCBwaGFzZSBkYXRhXG4gIHByaXZhdGUgc29ydGVkRW50cmllczogQ2l0YXRpb25FbnRyeVtdID0gW107XG4gIHByaXZhdGUgbWF0Y2hPcmRlcjogQ2l0YXRpb25FbnRyeVtdID0gW107XG4gIHByaXZhdGUgbWF0Y2hJbmRleCA9IDA7XG4gIHByaXZhdGUgbWF0Y2hSb3dzOiBNYXRjaFJvd0JveFtdID0gW107XG4gIHByaXZhdGUgbWF0Y2hUYWdSZWN0OiBSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiAxNjAsIGg6IDQyIH07XG4gIHByaXZhdGUgZHJhZ2dpbmdNYXRjaFRhZyA9IGZhbHNlO1xuICBwcml2YXRlIG1hdGNoVGFnRHJhZ1ggPSAwO1xuICBwcml2YXRlIG1hdGNoVGFnRHJhZ1kgPSAwO1xuICBwcml2YXRlIG1hdGNoVGFnT2Zmc2V0WCA9IDA7XG4gIHByaXZhdGUgbWF0Y2hUYWdPZmZzZXRZID0gMDtcbiAgcHJpdmF0ZSBtYXRjaENsZWFyRGVsYXkgPSAwO1xuXG4gIC8vIFBvaW50ZXIgJiBkcmFnIHN0YXRlXG4gIHByaXZhdGUgcG9pbnRlclggPSAwO1xuICBwcml2YXRlIHBvaW50ZXJZID0gMDtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhY3RpdmVQb2ludGVySWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdnaW5nVGlsZTogVGlsZUl0ZW0gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnT2Zmc2V0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ09mZnNldFkgPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFggPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFkgPSAwO1xuICBwcml2YXRlIGRyYWdNb3ZlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNlbGVjdGVkVGlsZUlkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkU2xvdEluZGV4OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBob3ZlcmVkTWF0Y2hJZHg6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIC8vIExheW91dCByZWN0c1xuICBwcml2YXRlIGJ1dHRvbnM6IEJ1dHRvbkRlZltdID0gW107XG4gIHByaXZhdGUgc2hlZXRSZWN0OiBSZWN0ID0geyB4OiAwLCB5OiAwLCB3OiA4MDAsIGg6IDUyMCB9O1xuICBwcml2YXRlIGRyYWZ0UGlsZUFuY2hvciA9IHsgeDogMTE4MCwgeTogNjAwIH07XG5cbiAgLy8gVmlzdWFsIGp1aWNlXG4gIHByaXZhdGUgdGltZUVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuICBwcml2YXRlIGZsb2F0aW5nVGV4dHM6IEZsb2F0aW5nVGV4dFtdID0gW107XG4gIHByaXZhdGUgY3J1bXBsZXM6IENydW1wbGVQcm9qZWN0aWxlW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGFtcEVmZmVjdDogU3RhbXBFZmZlY3QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IElua1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBmZWVkYmFja0Jhbm5lcjogeyB0ZXh0OiBzdHJpbmc7IGNvbG9yOiBzdHJpbmc7IHRpbWVyOiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEdhbWVwYWQgcG9sbGluZ1xuICBwcml2YXRlIHByZXZHYW1lcGFkQnV0dG9uczogYm9vbGVhbltdID0gW107XG5cbiAgY29uc3RydWN0b3IoXG4gICAgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCxcbiAgICBpbWFnZXM6IExvYWRlZEltYWdlcyxcbiAgICBzb3VuZHM6IFNvdW5kQmFuayxcbiAgICBzYXZlOiBTYXZlRGF0YVxuICApIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgYWNxdWlyZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIHRoaXMuY3R4ID0gY3R4O1xuICAgIHRoaXMuaW1hZ2VzID0gaW1hZ2VzO1xuICAgIHRoaXMuc291bmRzID0gc291bmRzO1xuICAgIHRoaXMuc2F2ZSA9IHNhdmU7XG4gICAgdGhpcy5tb2RlID0gc2F2ZS5wcmVmZXJyZWRNb2RlO1xuICAgIHRoaXMucmVwdXRhdGlvbiA9IHNhdmUucmVwdXRhdGlvbjtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEgJiZcbiAgICAgIHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICBpZiAodGhpcy5pbWFnZXMucGFwZXJTaGVldCkge1xuICAgICAgdGhpcy5wYXBlclBhdHRlcm4gPSB0aGlzLmN0eC5jcmVhdGVQYXR0ZXJuKHRoaXMuaW1hZ2VzLnBhcGVyU2hlZXQsICdyZXBlYXQnKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCByYW5rID0gZ2V0UmFua0ZvclJlcHV0YXRpb24odGhpcy5yZXB1dGF0aW9uKS50aXRsZTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIHN0eWxlOiB0aGlzLnN0eWxlLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzaGlmdDogdGhpcy5zaGlmdCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmUuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIHJlcHV0YXRpb246IHRoaXMucmVwdXRhdGlvbixcbiAgICAgIHJhbmssXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiAxMCkgLyAxMCxcbiAgICAgIHRpbWVNYXg6IHRoaXMudGltZU1heCxcbiAgICAgIGRyYWZ0UGlsZTogdGhpcy5kcmFmdFBpbGUsXG4gICAgICBtYXhEcmFmdFBpbGU6IE1BWF9EUkFGVF9QSUxFLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1BWF9EUkFGVF9QSUxFIC0gdGhpcy5kcmFmdFBpbGUpLFxuICAgICAgY2l0YXRpb25JbmRleDogdGhpcy5jaXRhdGlvbkluZGV4LFxuICAgICAgY2l0YXRpb25zVGFyZ2V0OiB0aGlzLnNoaWZ0RW50cmllcy5sZW5ndGgsXG4gICAgICBtYXRjaEluZGV4OiB0aGlzLm1hdGNoSW5kZXgsXG4gICAgICBtYXRjaGVzVGFyZ2V0OiB0aGlzLm1hdGNoT3JkZXIubGVuZ3RoLFxuICAgICAgbXV0ZWQ6IHRoaXMuc291bmRzLmlzTXV0ZWQoKSxcbiAgICAgIHBsYXllcjogeyB4OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlclgpLCB5OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlclkpIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYXVzZWQocDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcDtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMuY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIE1hdGgucm91bmQocmVjdC53aWR0aCB8fCB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIE1hdGgucm91bmQocmVjdC5oZWlnaHQgfHwgd2luZG93LmlubmVySGVpZ2h0IHx8IDcyMCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh0aGlzLmhlaWdodCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcbiAgICB0aGlzLnJlY29tcHV0ZUxheW91dCgpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U2hpZnQob3ZlcnJpZGVNb2RlPzogR2FtZU1vZGUsIHNoaWZ0TnVtYmVyID0gMSk6IHZvaWQge1xuICAgIGlmIChvdmVycmlkZU1vZGUpIHtcbiAgICAgIHRoaXMubW9kZSA9IG92ZXJyaWRlTW9kZTtcbiAgICAgIHRoaXMuc2F2ZS5wcmVmZXJyZWRNb2RlID0gb3ZlcnJpZGVNb2RlO1xuICAgIH1cbiAgICB0aGlzLnNoaWZ0ID0gc2hpZnROdW1iZXI7XG4gICAgaWYgKHNoaWZ0TnVtYmVyID09PSAxKSB7XG4gICAgICB0aGlzLnNjb3JlID0gMDtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB9XG4gICAgdGhpcy5zaGlmdFJlcEdhaW5lZCA9IDA7XG4gICAgdGhpcy5zaGlmdEVycm9ycyA9IDA7XG4gICAgdGhpcy5zaGlmdFB1Ymxpc2hlZCA9IDA7XG4gICAgdGhpcy5zaGlmdE1hdGNoZXNEb25lID0gMDtcbiAgICB0aGlzLmRyYWZ0UGlsZSA9IDA7XG4gICAgdGhpcy5taWxlc3RvbmVVbmxvY2tlZCA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZFRpbGVJZCA9IG51bGw7XG4gICAgdGhpcy5kcmFnZ2luZ1RpbGUgPSBudWxsO1xuICAgIHRoaXMuZHJhZ2dpbmdNYXRjaFRhZyA9IGZhbHNlO1xuICAgIHRoaXMuY2l0YXRpb25DbGVhckRlbGF5ID0gMDtcbiAgICB0aGlzLm1hdGNoQ2xlYXJEZWxheSA9IDA7XG4gICAgdGhpcy5jcnVtcGxlcyA9IFtdO1xuICAgIHRoaXMuc3RhbXBFZmZlY3QgPSBudWxsO1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIgPSBudWxsO1xuXG4gICAgLy8gUGljayBjaXRhdGlvbiBzdHlsZSBmb3IgdGhpcyBzaGlmdFxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdNTEEnKSB7XG4gICAgICB0aGlzLnN0eWxlID0gJ01MQSc7XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdBUEEnKSB7XG4gICAgICB0aGlzLnN0eWxlID0gJ0FQQSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3R5bGUgPSB0aGlzLnNoaWZ0ICUgMiA9PT0gMSA/ICdNTEEnIDogJ0FQQSc7XG4gICAgfVxuXG4gICAgLy8gU2hpZnQgZGlmZmljdWx0eSBzY2FsaW5nXG4gICAgY29uc3QgY291bnQgPSB0aGlzLnNoaWZ0ID09PSAxID8gMyA6IDQ7XG4gICAgdGhpcy50aW1lTWF4ID0gTWF0aC5tYXgoODAsIDEyMCAtICh0aGlzLnNoaWZ0IC0gMSkgKiA2KTtcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSB0aGlzLnRpbWVNYXg7XG4gICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpO1xuICAgIHRoaXMuc2hvd0hpbnRzID0gdGhpcy5zaGlmdCA8PSAyO1xuXG4gICAgY29uc3QgcG9vbCA9IHRoaXMuc3R5bGUgPT09ICdNTEEnID8gTUxBX0NJVEFUSU9OUyA6IEFQQV9DSVRBVElPTlM7XG4gICAgdGhpcy5zaGlmdEVudHJpZXMgPSBzaHVmZmxlKHBvb2wpLnNsaWNlKDAsIGNvdW50KTtcbiAgICB0aGlzLmNpdGF0aW9uSW5kZXggPSAwO1xuICAgIHRoaXMucGhhc2UgPSAnYnVpbGQnO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuXG4gICAgdGhpcy5zZXR1cENpdGF0aW9uQnVpbGRlcih0aGlzLnNoaWZ0RW50cmllc1swXSk7XG4gICAgdGhpcy5yZWNvbXB1dGVMYXlvdXQoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBDaXRhdGlvbkJ1aWxkZXIoZW50cnk6IENpdGF0aW9uRW50cnkpOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkVGlsZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnaW5nVGlsZSA9IG51bGw7XG4gICAgdGhpcy5ob3ZlcmVkU2xvdEluZGV4ID0gbnVsbDtcblxuICAgIHRoaXMuc2xvdHMgPSBlbnRyeS5zbG90cy5tYXAoKHMsIGlkeCkgPT4gKHtcbiAgICAgIGluZGV4OiBpZHgsXG4gICAgICByZWN0OiB7IHg6IDAsIHk6IDAsIHc6IDEyMCwgaDogNDggfSxcbiAgICAgIHByZWZpeFB1bmN0OiBzLnByZWZpeFB1bmN0LFxuICAgICAgc3VmZml4UHVuY3Q6IHMuc3VmZml4UHVuY3QsXG4gICAgICBsYWJlbDogcy5sYWJlbCxcbiAgICAgIGl0YWxpYzogcy5pdGFsaWMsXG4gICAgICB2YWxpZGF0ZWQ6IGZhbHNlLFxuICAgICAgZXJyb3JUaW1lcjogMCxcbiAgICAgIHRpY2tQb3A6IDAsXG4gICAgfSkpO1xuXG4gICAgY29uc3QgcmF3VGlsZXM6IFRpbGVJdGVtW10gPSBlbnRyeS5zbG90cy5tYXAoKHMsIGlkeCkgPT4gKHtcbiAgICAgIGlkOiBgJHtlbnRyeS5pZH0tdGlsZS0ke2lkeH1gLFxuICAgICAgc2xvdEluZGV4OiBpZHgsXG4gICAgICB0ZXh0OiBzLnRleHQsXG4gICAgICBpdGFsaWM6IHMuaXRhbGljLFxuICAgICAgbW9ubzogcy5tb25vLFxuICAgICAgcGxhY2VkU2xvdDogbnVsbCxcbiAgICAgIGxvY2tlZDogZmFsc2UsXG4gICAgICBob21lWDogMCxcbiAgICAgIGhvbWVZOiAwLFxuICAgICAgeDogMCxcbiAgICAgIHk6IDAsXG4gICAgICB3OiAxNDAsXG4gICAgICBoOiA0NCxcbiAgICAgIHNoYWtlVGltZXI6IDAsXG4gICAgfSkpO1xuXG4gICAgLy8gRW5zdXJlIHNjcmFtYmxlZCBvcmRlciBpcyBub3QgYWNjaWRlbnRhbGx5IGFscmVhZHkgc29ydGVkXG4gICAgbGV0IHNjcmFtYmxlZCA9IHNodWZmbGUocmF3VGlsZXMpO1xuICAgIGlmIChzY3JhbWJsZWQuZXZlcnkoKHQsIGkpID0+IHQuc2xvdEluZGV4ID09PSBpKSAmJiBzY3JhbWJsZWQubGVuZ3RoID4gMSkge1xuICAgICAgW3NjcmFtYmxlZFswXSwgc2NyYW1ibGVkWzFdXSA9IFtzY3JhbWJsZWRbMV0sIHNjcmFtYmxlZFswXV07XG4gICAgfVxuICAgIHRoaXMudGlsZXMgPSBzY3JhbWJsZWQ7XG4gICAgdGhpcy5sYXlvdXRCdWlsZFBoYXNlKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0TWF0Y2hQaGFzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ21hdGNoJztcbiAgICB0aGlzLnNlbGVjdGVkVGlsZUlkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnaW5nVGlsZSA9IG51bGw7XG4gICAgdGhpcy5kcmFnZ2luZ01hdGNoVGFnID0gZmFsc2U7XG4gICAgdGhpcy5ob3ZlcmVkTWF0Y2hJZHggPSBudWxsO1xuXG4gICAgdGhpcy5zb3J0ZWRFbnRyaWVzID0gWy4uLnRoaXMuc2hpZnRFbnRyaWVzXS5zb3J0KChhLCBiKSA9PlxuICAgICAgYS5zb3J0S2V5LmxvY2FsZUNvbXBhcmUoYi5zb3J0S2V5KVxuICAgICk7XG4gICAgdGhpcy5tYXRjaE9yZGVyID0gc2h1ZmZsZShbLi4udGhpcy5zb3J0ZWRFbnRyaWVzXSk7XG4gICAgdGhpcy5tYXRjaEluZGV4ID0gMDtcbiAgICB0aGlzLm1hdGNoUm93cyA9IHRoaXMuc29ydGVkRW50cmllcy5tYXAoKGVudHJ5KSA9PiAoe1xuICAgICAgZW50cnksXG4gICAgICByZWN0OiB7IHg6IDAsIHk6IDAsIHc6IDYwMCwgaDogNDggfSxcbiAgICAgIG1hdGNoZWQ6IGZhbHNlLFxuICAgICAgZXJyb3JUaW1lcjogMCxcbiAgICAgIHRpY2tQb3A6IDAsXG4gICAgfSkpO1xuXG4gICAgdGhpcy5zZXRCYW5uZXIoXG4gICAgICB0aGlzLnN0eWxlID09PSAnTUxBJ1xuICAgICAgICA/ICdQaGFzZSAyOiBNYXRjaCBJbi1UZXh0IFRhZ3MgdG8gV29ya3MgQ2l0ZWQhJ1xuICAgICAgICA6ICdQaGFzZSAyOiBNYXRjaCBJbi1UZXh0IFRhZ3MgdG8gUmVmZXJlbmNlcyEnLFxuICAgICAgJyMxRjhBNUInLFxuICAgICAgMi42XG4gICAgKTtcbiAgICB0aGlzLmxheW91dE1hdGNoUGhhc2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0QmFubmVyKHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZywgZHVyYXRpb24gPSAyLjApOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyID0geyB0ZXh0LCBjb2xvciwgdGltZXI6IGR1cmF0aW9uIH07XG4gIH1cblxuICBwcml2YXRlIGlzQ29tcGFjdCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5oZWlnaHQgPCA1MDAgfHwgdGhpcy53aWR0aCA8IDc2MDtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlTGF5b3V0KCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLmlzQ29tcGFjdCgpO1xuICAgIGNvbnN0IGh1ZEggPSBjb21wYWN0ID8gNDIgOiA1NDtcbiAgICBjb25zdCBwYWRYID0gY29tcGFjdCA/IDE0IDogMjg7XG4gICAgY29uc3QgcGFkQm90dG9tID0gY29tcGFjdCA/IDEwIDogMjA7XG5cbiAgICAvLyBSZXNlcnZlIHJpZ2h0IG1hcmdpbiBvbiB3aWRlIGRlc2t0b3AgZm9yIGRlc2sgRHJhZnQgUGlsZSB0cmF5XG4gICAgY29uc3QgaGFzU2lkZURlc2sgPSB0aGlzLndpZHRoID49IDEwNjAgJiYgIWNvbXBhY3Q7XG4gICAgY29uc3QgbWF4U2hlZXRXID0gaGFzU2lkZURlc2sgPyBNYXRoLm1pbig4ODAsIHRoaXMud2lkdGggLSAyNjApIDogTWF0aC5taW4oOTYwLCB0aGlzLndpZHRoIC0gcGFkWCAqIDIpO1xuICAgIGNvbnN0IHNoZWV0WCA9IE1hdGgucm91bmQoKHRoaXMud2lkdGggLSBtYXhTaGVldFcpIC8gMik7XG4gICAgY29uc3Qgc2hlZXRZID0gaHVkSCArIChjb21wYWN0ID8gNiA6IDE0KTtcbiAgICBjb25zdCBzaGVldEggPSBNYXRoLm1heCgyNjAsIHRoaXMuaGVpZ2h0IC0gc2hlZXRZIC0gcGFkQm90dG9tKTtcblxuICAgIHRoaXMuc2hlZXRSZWN0ID0geyB4OiBzaGVldFgsIHk6IHNoZWV0WSwgdzogbWF4U2hlZXRXLCBoOiBzaGVldEggfTtcblxuICAgIGlmIChoYXNTaWRlRGVzaykge1xuICAgICAgdGhpcy5kcmFmdFBpbGVBbmNob3IgPSB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoKHNoZWV0WCArIG1heFNoZWV0VyArIHRoaXMud2lkdGgpIC8gMiksXG4gICAgICAgIHk6IHNoZWV0WSArIHNoZWV0SCAtIDc2LFxuICAgICAgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kcmFmdFBpbGVBbmNob3IgPSB7XG4gICAgICAgIHg6IHRoaXMud2lkdGggLSAxMzUsXG4gICAgICAgIHk6IGh1ZEggLyAyICsgNCxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnYnVpbGQnKSB7XG4gICAgICAgIHRoaXMubGF5b3V0QnVpbGRQaGFzZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5sYXlvdXRNYXRjaFBoYXNlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtZWFzdXJlVGlsZVdpZHRoKHRleHQ6IHN0cmluZywgaXRhbGljPzogYm9vbGVhbiwgbW9ubz86IGJvb2xlYW4sIGZvbnRTaXplID0gMTYpOiBudW1iZXIge1xuICAgIHRoaXMuY3R4LnNhdmUoKTtcbiAgICB0aGlzLmN0eC5mb250ID0gbW9ub1xuICAgICAgPyBgNDAwICR7TWF0aC5tYXgoMTIsIGZvbnRTaXplIC0gMil9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWBcbiAgICAgIDogYCR7aXRhbGljID8gJ2l0YWxpYyAnIDogJyd9NDAwICR7Zm9udFNpemV9cHggXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZmA7XG4gICAgY29uc3QgdyA9IHRoaXMuY3R4Lm1lYXN1cmVUZXh0KHRleHQpLndpZHRoO1xuICAgIHRoaXMuY3R4LnJlc3RvcmUoKTtcbiAgICByZXR1cm4gTWF0aC5jZWlsKHcpICsgMjY7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEJ1aWxkUGhhc2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2xvdHMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMuaXNDb21wYWN0KCk7XG4gICAgY29uc3QgcyA9IHRoaXMuc2hlZXRSZWN0O1xuICAgIGNvbnN0IGlubmVyUGFkID0gY29tcGFjdCA/IDE0IDogMjY7XG4gICAgY29uc3QgaGVhZGVySCA9IGNvbXBhY3QgPyAzNCA6IDQ2O1xuICAgIGNvbnN0IGZvb3RlckggPSBjb21wYWN0ID8gNDQgOiA1NjtcbiAgICBjb25zdCBhdmFpbFcgPSBzLncgLSBpbm5lclBhZCAqIDI7XG4gICAgY29uc3QgZm9udFNpemUgPSBjb21wYWN0ID8gMTQgOiAxNztcbiAgICBjb25zdCBzbG90SCA9IGNvbXBhY3QgPyA0MCA6IDUwO1xuICAgIGNvbnN0IHRpbGVIID0gY29tcGFjdCA/IDM4IDogNDY7XG5cbiAgICAvLyAxLiBDb21wdXRlIGlkZWFsIHdpZHRocyBmb3Igc2xvdHMgYmFzZWQgb24gZ3JvdW5kLXRydXRoIHRleHQgKGNhcHBlZCBjbGVhbmx5KVxuICAgIGNvbnN0IGVudHJ5ID0gdGhpcy5zaGlmdEVudHJpZXNbdGhpcy5jaXRhdGlvbkluZGV4XTtcbiAgICBjb25zdCBwdW5jdFBhZCA9IGNvbXBhY3QgPyAxNiA6IDIwO1xuICAgIGNvbnN0IHNsb3RXaWR0aHMgPSB0aGlzLnNsb3RzLm1hcCgoc2xvdCwgaSkgPT4ge1xuICAgICAgY29uc3QgZGVmID0gZW50cnk/LnNsb3RzW2ldO1xuICAgICAgY29uc3QgdGV4dFcgPSBkZWZcbiAgICAgICAgPyB0aGlzLm1lYXN1cmVUaWxlV2lkdGgoZGVmLnRleHQsIGRlZi5pdGFsaWMsIGRlZi5tb25vLCBmb250U2l6ZSlcbiAgICAgICAgOiAxMzA7XG4gICAgICByZXR1cm4gY2xhbXAoTWF0aC5tYXgodGV4dFcsIGNvbXBhY3QgPyA5NiA6IDEyNCksIDkwLCBNYXRoLm1pbigyODUsIGF2YWlsVyAtIDQwKSk7XG4gICAgfSk7XG5cbiAgICAvLyBGbG93IHNsb3RzIGludG8gMSBvciAyIGJhbGFuY2VkIHJvd3NcbiAgICBjb25zdCByb3dzOiBudW1iZXJbXVtdID0gW107XG4gICAgbGV0IGN1clJvdzogbnVtYmVyW10gPSBbXTtcbiAgICBsZXQgY3VyVyA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnNsb3RzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBwTGVmdCA9IHRoaXMuc2xvdHNbaV0ucHJlZml4UHVuY3QgPyBwdW5jdFBhZCA6IDQ7XG4gICAgICBjb25zdCBwUmlnaHQgPSB0aGlzLnNsb3RzW2ldLnN1ZmZpeFB1bmN0ID8gcHVuY3RQYWQgOiA2O1xuICAgICAgY29uc3QgaXRlbVcgPSBzbG90V2lkdGhzW2ldICsgcExlZnQgKyBwUmlnaHQgKyA4O1xuICAgICAgaWYgKGN1clJvdy5sZW5ndGggPiAwICYmIGN1clcgKyBpdGVtVyA+IGF2YWlsVykge1xuICAgICAgICByb3dzLnB1c2goY3VyUm93KTtcbiAgICAgICAgY3VyUm93ID0gW2ldO1xuICAgICAgICBjdXJXID0gaXRlbVc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdXJSb3cucHVzaChpKTtcbiAgICAgICAgY3VyVyArPSBpdGVtVztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGN1clJvdy5sZW5ndGggPiAwKSByb3dzLnB1c2goY3VyUm93KTtcblxuICAgIGNvbnN0IGdyaWRUb3AgPSBzLnkgKyBoZWFkZXJIICsgKGNvbXBhY3QgPyAxMiA6IDI0KTtcbiAgICBjb25zdCByb3dHYXAgPSBjb21wYWN0ID8gMTIgOiAxODtcbiAgICBjb25zdCBncmlkVG90YWxIID0gcm93cy5sZW5ndGggKiBzbG90SCArIChyb3dzLmxlbmd0aCAtIDEpICogcm93R2FwO1xuXG4gICAgcm93cy5mb3JFYWNoKChyb3dJbmRpY2VzLCBySWR4KSA9PiB7XG4gICAgICBjb25zdCByb3dUb3RhbFcgPSByb3dJbmRpY2VzLnJlZHVjZSgoYWNjLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgcExlZnQgPSB0aGlzLnNsb3RzW2lkeF0ucHJlZml4UHVuY3QgPyBwdW5jdFBhZCA6IDQ7XG4gICAgICAgIGNvbnN0IHBSaWdodCA9IHRoaXMuc2xvdHNbaWR4XS5zdWZmaXhQdW5jdCA/IHB1bmN0UGFkIDogNjtcbiAgICAgICAgcmV0dXJuIGFjYyArIHNsb3RXaWR0aHNbaWR4XSArIHBMZWZ0ICsgcFJpZ2h0ICsgODtcbiAgICAgIH0sIDApO1xuICAgICAgbGV0IGN1cnNvclggPSBzLnggKyBpbm5lclBhZCArIE1hdGgubWF4KDAsIChhdmFpbFcgLSByb3dUb3RhbFcpIC8gMik7XG4gICAgICBjb25zdCByb3dZID0gZ3JpZFRvcCArIHJJZHggKiAoc2xvdEggKyByb3dHYXApO1xuXG4gICAgICBmb3IgKGNvbnN0IGlkeCBvZiByb3dJbmRpY2VzKSB7XG4gICAgICAgIGNvbnN0IHNsb3QgPSB0aGlzLnNsb3RzW2lkeF07XG4gICAgICAgIGNvbnN0IHBMZWZ0ID0gc2xvdC5wcmVmaXhQdW5jdCA/IHB1bmN0UGFkIDogNDtcbiAgICAgICAgY29uc3QgcFJpZ2h0ID0gc2xvdC5zdWZmaXhQdW5jdCA/IHB1bmN0UGFkIDogNjtcbiAgICAgICAgY3Vyc29yWCArPSBwTGVmdDtcbiAgICAgICAgc2xvdC5yZWN0ID0ge1xuICAgICAgICAgIHg6IE1hdGgucm91bmQoY3Vyc29yWCksXG4gICAgICAgICAgeTogTWF0aC5yb3VuZChyb3dZKSxcbiAgICAgICAgICB3OiBNYXRoLnJvdW5kKHNsb3RXaWR0aHNbaWR4XSksXG4gICAgICAgICAgaDogc2xvdEgsXG4gICAgICAgIH07XG4gICAgICAgIGN1cnNvclggKz0gc2xvdFdpZHRoc1tpZHhdICsgcFJpZ2h0ICsgODtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIDIuIExheW91dCB0cmF5IHRpbGVzIGJlbG93IHRoZSBjaXRhdGlvbiBhc3NlbWJseSBncmlkXG4gICAgY29uc3QgdHJheVRvcCA9IGdyaWRUb3AgKyBncmlkVG90YWxIICsgKGNvbXBhY3QgPyAyMiA6IDM4KTtcbiAgICBjb25zdCB0cmF5QXZhaWxIID0gcy55ICsgcy5oIC0gZm9vdGVySCAtIHRyYXlUb3AgLSA2O1xuXG4gICAgLy8gRmxvdyB1bnBsYWNlZCAoYW5kIGhvbWUgcG9zaXRpb25zIGZvciBhbGwpIHRpbGVzIGludG8gY2xlYW4gY2VudGVyZWQgcm93c1xuICAgIGNvbnN0IHRpbGVXaWR0aHMgPSB0aGlzLnRpbGVzLm1hcCgodCkgPT5cbiAgICAgIGNsYW1wKHRoaXMubWVhc3VyZVRpbGVXaWR0aCh0LnRleHQsIHQuaXRhbGljLCB0Lm1vbm8sIGZvbnRTaXplKSwgOTQsIE1hdGgubWluKDI3NSwgYXZhaWxXIC0gMjApKVxuICAgICk7XG4gICAgY29uc3QgdFJvd3M6IG51bWJlcltdW10gPSBbXTtcbiAgICBsZXQgdEN1cjogbnVtYmVyW10gPSBbXTtcbiAgICBsZXQgdEN1clcgPSAwO1xuICAgIGNvbnN0IHRHYXBYID0gY29tcGFjdCA/IDEwIDogMTQ7XG4gICAgY29uc3QgdEdhcFkgPSBjb21wYWN0ID8gOCA6IDE0O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnRpbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCB0dyA9IHRpbGVXaWR0aHNbaV07XG4gICAgICBpZiAodEN1ci5sZW5ndGggPiAwICYmIHRDdXJXICsgdHcgKyB0R2FwWCA+IGF2YWlsVykge1xuICAgICAgICB0Um93cy5wdXNoKHRDdXIpO1xuICAgICAgICB0Q3VyID0gW2ldO1xuICAgICAgICB0Q3VyVyA9IHR3O1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdEN1ci5wdXNoKGkpO1xuICAgICAgICB0Q3VyVyArPSAodEN1ci5sZW5ndGggPiAxID8gdEdhcFggOiAwKSArIHR3O1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAodEN1ci5sZW5ndGggPiAwKSB0Um93cy5wdXNoKHRDdXIpO1xuXG4gICAgY29uc3QgdG90YWxUcmF5SCA9IHRSb3dzLmxlbmd0aCAqIHRpbGVIICsgKHRSb3dzLmxlbmd0aCAtIDEpICogdEdhcFk7XG4gICAgY29uc3QgdHJheVN0YXJ0WSA9IHRyYXlUb3AgKyBNYXRoLm1pbihjb21wYWN0ID8gMTggOiAzNiwgTWF0aC5tYXgoMCwgKHRyYXlBdmFpbEggLSB0b3RhbFRyYXlIKSAvIDIpKTtcblxuICAgIHRSb3dzLmZvckVhY2goKHJvd0luZGljZXMsIHJJZHgpID0+IHtcbiAgICAgIGNvbnN0IHJvd1cgPVxuICAgICAgICByb3dJbmRpY2VzLnJlZHVjZSgoYWNjLCBpZHgpID0+IGFjYyArIHRpbGVXaWR0aHNbaWR4XSwgMCkgK1xuICAgICAgICAocm93SW5kaWNlcy5sZW5ndGggLSAxKSAqIHRHYXBYO1xuICAgICAgbGV0IGN4ID0gcy54ICsgaW5uZXJQYWQgKyBNYXRoLm1heCgwLCAoYXZhaWxXIC0gcm93VykgLyAyKTtcbiAgICAgIGNvbnN0IGN5ID0gdHJheVN0YXJ0WSArIHJJZHggKiAodGlsZUggKyB0R2FwWSk7XG5cbiAgICAgIGZvciAoY29uc3QgaWR4IG9mIHJvd0luZGljZXMpIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMudGlsZXNbaWR4XTtcbiAgICAgICAgdGlsZS53ID0gTWF0aC5yb3VuZCh0aWxlV2lkdGhzW2lkeF0pO1xuICAgICAgICB0aWxlLmggPSB0aWxlSDtcbiAgICAgICAgdGlsZS5ob21lWCA9IE1hdGgucm91bmQoY3gpO1xuICAgICAgICB0aWxlLmhvbWVZID0gTWF0aC5yb3VuZChjeSk7XG5cbiAgICAgICAgaWYgKHRpbGUgIT09IHRoaXMuZHJhZ2dpbmdUaWxlKSB7XG4gICAgICAgICAgaWYgKHRpbGUucGxhY2VkU2xvdCAhPT0gbnVsbCAmJiB0aGlzLnNsb3RzW3RpbGUucGxhY2VkU2xvdF0pIHtcbiAgICAgICAgICAgIGNvbnN0IHNyID0gdGhpcy5zbG90c1t0aWxlLnBsYWNlZFNsb3RdLnJlY3Q7XG4gICAgICAgICAgICB0aWxlLnggPSBzci54ICsgKHNyLncgLSB0aWxlLncpIC8gMjtcbiAgICAgICAgICAgIHRpbGUueSA9IHNyLnkgKyAoc3IuaCAtIHRpbGUuaCkgLyAyO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aWxlLnggPSB0aWxlLmhvbWVYO1xuICAgICAgICAgICAgdGlsZS55ID0gdGlsZS5ob21lWTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgY3ggKz0gdGlsZVdpZHRoc1tpZHhdICsgdEdhcFg7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dE1hdGNoUGhhc2UoKTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMuaXNDb21wYWN0KCk7XG4gICAgY29uc3QgcyA9IHRoaXMuc2hlZXRSZWN0O1xuICAgIGNvbnN0IGlubmVyUGFkID0gY29tcGFjdCA/IDE0IDogMjg7XG4gICAgY29uc3QgYXZhaWxXID0gcy53IC0gaW5uZXJQYWQgKiAyO1xuICAgIGNvbnN0IGhlYWRlckggPSBjb21wYWN0ID8gMzAgOiA0MjtcbiAgICBjb25zdCBleGNlcnB0SCA9IGNvbXBhY3QgPyA2OCA6IDk2O1xuXG4gICAgLy8gRHJhZ2dhYmxlIGluLXRleHQgdGFnIHBpbGwgaW5zaWRlIGV4Y2VycHQgY2FyZCAocmlnaHQgc2lkZSlcbiAgICBjb25zdCBjdXJyZW50USA9IHRoaXMubWF0Y2hPcmRlclt0aGlzLm1hdGNoSW5kZXhdO1xuICAgIGNvbnN0IHRhZ1RleHQgPSBjdXJyZW50USA/IGN1cnJlbnRRLmluVGV4dFRhZyA6ICcoQXV0aG9yIDEyKSc7XG4gICAgY29uc3QgdGFnVyA9IGNsYW1wKHRoaXMubWVhc3VyZVRpbGVXaWR0aCh0YWdUZXh0LCBmYWxzZSwgdHJ1ZSwgY29tcGFjdCA/IDE0IDogMTYpICsgMTIsIDExOCwgMjIwKTtcbiAgICBjb25zdCB0YWdIID0gY29tcGFjdCA/IDM2IDogNDQ7XG5cbiAgICB0aGlzLm1hdGNoVGFnUmVjdCA9IHtcbiAgICAgIHg6IE1hdGgucm91bmQocy54ICsgcy53IC0gaW5uZXJQYWQgLSB0YWdXIC0gMTApLFxuICAgICAgeTogTWF0aC5yb3VuZChzLnkgKyBoZWFkZXJIICsgNiArIChleGNlcnB0SCAtIHRhZ0gpIC8gMiksXG4gICAgICB3OiBNYXRoLnJvdW5kKHRhZ1cpLFxuICAgICAgaDogdGFnSCxcbiAgICB9O1xuXG4gICAgLy8gQmlibGlvZ3JhcGh5IHJvd3MgYmVsb3cgZXhjZXJwdCBib3hcbiAgICBjb25zdCBiaWJIZWFkZXJZID0gcy55ICsgaGVhZGVySCArIGV4Y2VycHRIICsgKGNvbXBhY3QgPyAxNCA6IDI0KTtcbiAgICBjb25zdCByb3dzVG9wID0gYmliSGVhZGVyWSArIChjb21wYWN0ID8gMjIgOiAzNCk7XG4gICAgY29uc3QgYXZhaWxSb3dzSCA9IHMueSArIHMuaCAtIHJvd3NUb3AgLSAoY29tcGFjdCA/IDEwIDogMjApO1xuICAgIGNvbnN0IG4gPSBNYXRoLm1heCgxLCB0aGlzLm1hdGNoUm93cy5sZW5ndGgpO1xuICAgIGNvbnN0IGdhcCA9IGNvbXBhY3QgPyA2IDogMTI7XG4gICAgY29uc3Qgcm93SCA9IGNsYW1wKE1hdGguZmxvb3IoKGF2YWlsUm93c0ggLSBnYXAgKiAobiAtIDEpKSAvIG4pLCA0NCwgY29tcGFjdCA/IDU0IDogNzQpO1xuXG4gICAgdGhpcy5tYXRjaFJvd3MuZm9yRWFjaCgocm93LCBpKSA9PiB7XG4gICAgICByb3cucmVjdCA9IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZChzLnggKyBpbm5lclBhZCksXG4gICAgICAgIHk6IE1hdGgucm91bmQocm93c1RvcCArIGkgKiAocm93SCArIGdhcCkpLFxuICAgICAgICB3OiBNYXRoLnJvdW5kKGF2YWlsVyksXG4gICAgICAgIGg6IHJvd0gsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy50aW1lRWxhcHNlZCArPSBjbGFtcGVkRHQ7XG5cbiAgICBpZiAodGhpcy5zaGFrZVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zaGFrZVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5mZWVkYmFja0Jhbm5lcikge1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci50aW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5mZWVkYmFja0Jhbm5lci50aW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIgPSBudWxsO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXMgJiBmbG9hdGluZyB0ZXh0c1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nVGV4dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGYgPSB0aGlzLmZsb2F0aW5nVGV4dHNbaV07XG4gICAgICBmLmxpZmUgKz0gY2xhbXBlZER0O1xuICAgICAgZi55ICs9IGYudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAoZi5saWZlID49IGYubWF4TGlmZSkgdGhpcy5mbG9hdGluZ1RleHRzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBjbGFtcGVkRHQ7XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgcC52eSArPSAyNjAgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmNydW1wbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jcnVtcGxlc1tpXTtcbiAgICAgIGMudCArPSBjbGFtcGVkRHQ7XG4gICAgICBjLnJvdCArPSBjLnZyb3QgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAoYy50ID49IGMuZHVyYXRpb24pIHRoaXMuY3J1bXBsZXMuc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YW1wRWZmZWN0KSB7XG4gICAgICB0aGlzLnN0YW1wRWZmZWN0LnQgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKHRoaXMuc3RhbXBFZmZlY3QudCA+PSB0aGlzLnN0YW1wRWZmZWN0LmR1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMuc3RhbXBFZmZlY3QgPSBudWxsO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBVcGRhdGUgc2xvdCAmIHRpbGUgYW5pbWF0aW9uc1xuICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLnNsb3RzKSB7XG4gICAgICBpZiAoc2xvdC5lcnJvclRpbWVyID4gMCkgc2xvdC5lcnJvclRpbWVyID0gTWF0aC5tYXgoMCwgc2xvdC5lcnJvclRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICAgIGlmIChzbG90LnZhbGlkYXRlZCAmJiBzbG90LnRpY2tQb3AgPCAxKSB7XG4gICAgICAgIHNsb3QudGlja1BvcCA9IE1hdGgubWluKDEsIHNsb3QudGlja1BvcCArIGNsYW1wZWREdCAqIDUuNSk7XG4gICAgICB9XG4gICAgfVxuICAgIGZvciAoY29uc3Qgcm93IG9mIHRoaXMubWF0Y2hSb3dzKSB7XG4gICAgICBpZiAocm93LmVycm9yVGltZXIgPiAwKSByb3cuZXJyb3JUaW1lciA9IE1hdGgubWF4KDAsIHJvdy5lcnJvclRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICAgIGlmIChyb3cubWF0Y2hlZCAmJiByb3cudGlja1BvcCA8IDEpIHtcbiAgICAgICAgcm93LnRpY2tQb3AgPSBNYXRoLm1pbigxLCByb3cudGlja1BvcCArIGNsYW1wZWREdCAqIDUuNSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCB0aWxlIG9mIHRoaXMudGlsZXMpIHtcbiAgICAgIGlmICh0aWxlLnNoYWtlVGltZXIgPiAwKSB0aWxlLnNoYWtlVGltZXIgPSBNYXRoLm1heCgwLCB0aWxlLnNoYWtlVGltZXIgLSBjbGFtcGVkRHQpO1xuICAgICAgaWYgKHRpbGUgIT09IHRoaXMuZHJhZ2dpbmdUaWxlKSB7XG4gICAgICAgIGxldCB0eCA9IHRpbGUuaG9tZVg7XG4gICAgICAgIGxldCB0eSA9IHRpbGUuaG9tZVk7XG4gICAgICAgIGlmICh0aWxlLnBsYWNlZFNsb3QgIT09IG51bGwgJiYgdGhpcy5zbG90c1t0aWxlLnBsYWNlZFNsb3RdKSB7XG4gICAgICAgICAgY29uc3Qgc3IgPSB0aGlzLnNsb3RzW3RpbGUucGxhY2VkU2xvdF0ucmVjdDtcbiAgICAgICAgICB0eCA9IHNyLnggKyAoc3IudyAtIHRpbGUudykgLyAyO1xuICAgICAgICAgIHR5ID0gc3IueSArIChzci5oIC0gdGlsZS5oKSAvIDI7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgbGVycCA9IDEgLSBNYXRoLmV4cCgtMTggKiBjbGFtcGVkRHQpO1xuICAgICAgICB0aWxlLnggKz0gKHR4IC0gdGlsZS54KSAqIGxlcnA7XG4gICAgICAgIHRpbGUueSArPSAodHkgLSB0aWxlLnkpICogbGVycDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBIYW5kbGUgcG9zdC1wdWJsaXNoIC8gcG9zdC1tYXRjaCBicmllZiBjZWxlYnJhdGlvbiBkZWxheXNcbiAgICBpZiAodGhpcy5jaXRhdGlvbkNsZWFyRGVsYXkgPiAwKSB7XG4gICAgICB0aGlzLmNpdGF0aW9uQ2xlYXJEZWxheSAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5jaXRhdGlvbkNsZWFyRGVsYXkgPD0gMCkge1xuICAgICAgICB0aGlzLmFkdmFuY2VDaXRhdGlvbk9yUGhhc2UoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5tYXRjaENsZWFyRGVsYXkgPiAwKSB7XG4gICAgICB0aGlzLm1hdGNoQ2xlYXJEZWxheSAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5tYXRjaENsZWFyRGVsYXkgPD0gMCkge1xuICAgICAgICB0aGlzLmFkdmFuY2VNYXRjaE9yRmluaXNoU2hpZnQoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBGYXN0LXRpY2tpbmcgc2hpZnQgY2xvY2tcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVSZW1haW5pbmcgLSBjbGFtcGVkRHQpO1xuICAgIGNvbnN0IHNlYyA9IE1hdGguY2VpbCh0aGlzLnRpbWVSZW1haW5pbmcpO1xuICAgIGlmIChzZWMgPD0gMTUgJiYgc2VjID4gMCAmJiBzZWMgPCB0aGlzLmxhc3RUaWNrU2Vjb25kKSB7XG4gICAgICB0aGlzLnNvdW5kcy5wbGF5KCdjbG9ja190aWNrJywgc2VjIDw9IDUgPyAxLjE4IDogMS4wKTtcbiAgICB9XG4gICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IHNlYztcblxuICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoJ1NoaWZ0IGRlYWRsaW5lIHBhc3NlZCEnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgIGNvbnN0IHBhZCA9IHBhZHMgJiYgcGFkc1swXTtcbiAgICBpZiAoIXBhZCkgcmV0dXJuO1xuICAgIGNvbnN0IGFQcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgcHJldkEgPSBCb29sZWFuKHRoaXMucHJldkdhbWVwYWRCdXR0b25zWzBdKTtcbiAgICBpZiAoYVByZXNzZWQgJiYgIXByZXZBKSB7XG4gICAgICB0aGlzLmhhbmRsZVByaW1hcnlBY3Rpb25LZXkoKTtcbiAgICB9XG4gICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVByaW1hcnlBY3Rpb25LZXkoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZHMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuc291bmRzLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQodGhpcy5tb2RlLCAxKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnc2hpZnRfY29tcGxldGUnKSB7XG4gICAgICB0aGlzLnNvdW5kcy5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMubW9kZSwgdGhpcy5zaGlmdCArIDEpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuc291bmRzLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQodGhpcy5tb2RlLCAxKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5waGFzZSA9PT0gJ2J1aWxkJykge1xuICAgICAgaWYgKHRoaXMuYXJlQWxsU2xvdHNGaWxsZWQoKSkge1xuICAgICAgICB0aGlzLnZhbGlkYXRlQ3VycmVudENpdGF0aW9uKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcmVBbGxTbG90c0ZpbGxlZCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zbG90cy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcbiAgICByZXR1cm4gdGhpcy5zbG90cy5ldmVyeSgocykgPT4gdGhpcy5nZXRUaWxlSW5TbG90KHMuaW5kZXgpICE9PSB1bmRlZmluZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRUaWxlSW5TbG90KHNsb3RJZHg6IG51bWJlcik6IFRpbGVJdGVtIHwgdW5kZWZpbmVkIHtcbiAgICByZXR1cm4gdGhpcy50aWxlcy5maW5kKCh0KSA9PiB0LnBsYWNlZFNsb3QgPT09IHNsb3RJZHgpO1xuICB9XG5cbiAgcHJpdmF0ZSB2YWxpZGF0ZUN1cnJlbnRDaXRhdGlvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jaXRhdGlvbkNsZWFyRGVsYXkgPiAwKSByZXR1cm47XG5cbiAgICBjb25zdCBmaWxsZWRDb3VudCA9IHRoaXMuc2xvdHMuZmlsdGVyKChzKSA9PiB0aGlzLmdldFRpbGVJblNsb3Qocy5pbmRleCkpLmxlbmd0aDtcbiAgICBpZiAoZmlsbGVkQ291bnQgPT09IDApIHtcbiAgICAgIHRoaXMuc2V0QmFubmVyKCdQbGFjZSBtZXRhZGF0YSB0aWxlcyBpbnRvIHRoZSBjaXRhdGlvbiBzbG90cyBmaXJzdCEnLCAnIzlDNkYyMycsIDEuOCk7XG4gICAgICB0aGlzLnNvdW5kcy5wbGF5KCd1aV9jbGljaycsIDAuOCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgbGV0IHdyb25nQ291bnQgPSAwO1xuICAgIGxldCBuZXdseUNvcnJlY3QgPSAwO1xuXG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLmdldFRpbGVJblNsb3Qoc2xvdC5pbmRleCk7XG4gICAgICBpZiAoIXRpbGUpIHtcbiAgICAgICAgc2xvdC5lcnJvclRpbWVyID0gMC42NTtcbiAgICAgICAgd3JvbmdDb3VudCsrO1xuICAgICAgfSBlbHNlIGlmICh0aWxlLnNsb3RJbmRleCA9PT0gc2xvdC5pbmRleCkge1xuICAgICAgICBpZiAoIXNsb3QudmFsaWRhdGVkKSBuZXdseUNvcnJlY3QrKztcbiAgICAgICAgc2xvdC52YWxpZGF0ZWQgPSB0cnVlO1xuICAgICAgICB0aWxlLmxvY2tlZCA9IHRydWU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzbG90LmVycm9yVGltZXIgPSAwLjc1O1xuICAgICAgICB0aWxlLnNoYWtlVGltZXIgPSAwLjU7XG4gICAgICAgIHRoaXMuc3Bhd25DcnVtcGxlKFxuICAgICAgICAgIHNsb3QucmVjdC54ICsgc2xvdC5yZWN0LncgLyAyLFxuICAgICAgICAgIHNsb3QucmVjdC55ICsgc2xvdC5yZWN0LmggLyAyXG4gICAgICAgICk7XG4gICAgICAgIHRpbGUucGxhY2VkU2xvdCA9IG51bGw7XG4gICAgICAgIHdyb25nQ291bnQrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAod3JvbmdDb3VudCA9PT0gMCkge1xuICAgICAgLy8gU3BvdGxlc3MgY2l0YXRpb24gcHVibGlzaGVkIVxuICAgICAgdGhpcy5zdHJlYWsrKztcbiAgICAgIHRoaXMuc2hpZnRQdWJsaXNoZWQrKztcbiAgICAgIGNvbnN0IGJhc2VQdHMgPSAxNTA7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDQsIHRoaXMuc3RyZWFrIC0gMSkgKiAzMDtcbiAgICAgIGNvbnN0IHB0cyA9IGJhc2VQdHMgKyBzdHJlYWtCb251cztcbiAgICAgIGNvbnN0IHJlcEdhaW4gPSA2NSArIE1hdGgubWluKDMsIHRoaXMuc3RyZWFrIC0gMSkgKiAxNTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgdGhpcy5hZGRSZXB1dGF0aW9uKHJlcEdhaW4pO1xuICAgICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5taW4odGhpcy50aW1lTWF4LCB0aGlzLnRpbWVSZW1haW5pbmcgKyA2KTtcblxuICAgICAgdGhpcy5zb3VuZHMucGxheSgncHVibGlzaCcpO1xuICAgICAgY29uc3QgY3ggPSB0aGlzLnNoZWV0UmVjdC54ICsgdGhpcy5zaGVldFJlY3QudyAvIDI7XG4gICAgICBjb25zdCBjeSA9IHRoaXMuc2hlZXRSZWN0LnkgKyB0aGlzLnNoZWV0UmVjdC5oICogMC4zNjtcbiAgICAgIHRoaXMuc3RhbXBFZmZlY3QgPSB7IHg6IGN4LCB5OiBjeSwgdDogMCwgZHVyYXRpb246IDAuOTUgfTtcbiAgICAgIHRoaXMuc3Bhd25JbmtCdXJzdChjeCwgY3ksICcjMUY4QTVCJywgMjIpO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0KGN4LCBjeSAtIDM0LCBgKyR7cHRzfSBwdHMgICs2c2AsICcjMUY4QTVCJywgMjIpO1xuICAgICAgaWYgKHRoaXMuc3RyZWFrID49IDIpIHtcbiAgICAgICAgdGhpcy5zcGF3bkZsb2F0KGN4LCBjeSAtIDYyLCBgU1BPVExFU1MgU1RSRUFLIFx1MDBENyR7dGhpcy5zdHJlYWt9IWAsICcjQzg5MjJFJywgMTYpO1xuICAgICAgfVxuICAgICAgdGhpcy5zZXRCYW5uZXIoJ0NpdGF0aW9uIFB1Ymxpc2hlZCEgQ3Jpc3AgcHVuY3R1YXRpb24uJywgJyMxRjhBNUInLCAxLjIpO1xuICAgICAgdGhpcy5jaXRhdGlvbkNsZWFyRGVsYXkgPSAwLjk1O1xuICAgICAgdGhpcy5zYXZlUHJvZ3Jlc3MoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRHJhZnQgcGlsZSBwZW5hbHR5IVxuICAgICAgaWYgKG5ld2x5Q29ycmVjdCA+IDApIHtcbiAgICAgICAgdGhpcy5zb3VuZHMucGxheSgndGlja19vaycsIDEuMCk7XG4gICAgICB9XG4gICAgICB0aGlzLmFwcGx5RHJhZnRQZW5hbHR5KFxuICAgICAgICB0aGlzLnNoZWV0UmVjdC54ICsgdGhpcy5zaGVldFJlY3QudyAvIDIsXG4gICAgICAgIHRoaXMuc2hlZXRSZWN0LnkgKyB0aGlzLnNoZWV0UmVjdC5oICogMC4zNCxcbiAgICAgICAgOCxcbiAgICAgICAgNDAsXG4gICAgICAgIGAke3dyb25nQ291bnR9IG1pc3BsYWNlZCAke3dyb25nQ291bnQgPT09IDEgPyAndGlsZScgOiAndGlsZXMnfSBjcnVtcGxlZCB0byBEcmFmdCBQaWxlIWBcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZU1hdGNoU2VsZWN0aW9uKHJvd0lkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubWF0Y2hDbGVhckRlbGF5ID4gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHJvdyA9IHRoaXMubWF0Y2hSb3dzW3Jvd0lkeF07XG4gICAgY29uc3QgY3VycmVudFEgPSB0aGlzLm1hdGNoT3JkZXJbdGhpcy5tYXRjaEluZGV4XTtcbiAgICBpZiAoIXJvdyB8fCAhY3VycmVudFEgfHwgcm93Lm1hdGNoZWQpIHJldHVybjtcblxuICAgIGNvbnN0IGN4ID0gcm93LnJlY3QueCArIHJvdy5yZWN0LncgLyAyO1xuICAgIGNvbnN0IGN5ID0gcm93LnJlY3QueSArIHJvdy5yZWN0LmggLyAyO1xuXG4gICAgaWYgKHJvdy5lbnRyeS5pZCA9PT0gY3VycmVudFEuaWQpIHtcbiAgICAgIHJvdy5tYXRjaGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3RyZWFrKys7XG4gICAgICB0aGlzLnNoaWZ0TWF0Y2hlc0RvbmUrKztcbiAgICAgIGNvbnN0IHB0cyA9IDEyMCArIE1hdGgubWluKDQsIHRoaXMuc3RyZWFrIC0gMSkgKiAyNTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgdGhpcy5hZGRSZXB1dGF0aW9uKDUwKTtcbiAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWluKHRoaXMudGltZU1heCwgdGhpcy50aW1lUmVtYWluaW5nICsgNCk7XG4gICAgICB0aGlzLnNvdW5kcy5wbGF5KCd0aWNrX29rJywgMS4wICsgTWF0aC5taW4oMC4yNSwgdGhpcy5tYXRjaEluZGV4ICogMC4wNikpO1xuICAgICAgdGhpcy5zcGF3bklua0J1cnN0KGN4LCBjeSwgJyMxRjhBNUInLCAxNik7XG4gICAgICB0aGlzLnNwYXduRmxvYXQoY3gsIGN5IC0gMTYsIGArJHtwdHN9IHB0cyAgXHUyNzEzIE1BVENIRURgLCAnIzFGOEE1QicsIDE5KTtcbiAgICAgIHRoaXMubWF0Y2hDbGVhckRlbGF5ID0gMC41NTtcbiAgICAgIHRoaXMuc2F2ZVByb2dyZXNzKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHJvdy5lcnJvclRpbWVyID0gMC43O1xuICAgICAgdGhpcy5zcGF3bkNydW1wbGUoY3gsIGN5KTtcbiAgICAgIHRoaXMuYXBwbHlEcmFmdFBlbmFsdHkoXG4gICAgICAgIGN4LFxuICAgICAgICBjeSxcbiAgICAgICAgNixcbiAgICAgICAgMzAsXG4gICAgICAgIGBNaXNtYXRjaCEgQ2hlY2sgdGhlIGF1dGhvcidzIHN1cm5hbWUgaW4gJHtjdXJyZW50US5pblRleHRUYWd9LmBcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseURyYWZ0UGVuYWx0eShcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHRpbWVMb3NzOiBudW1iZXIsXG4gICAgc2NvcmVMb3NzOiBudW1iZXIsXG4gICAgbWVzc2FnZTogc3RyaW5nXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc291bmRzLnBsYXkoJ2NydW1wbGUnKTtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zaGlmdEVycm9ycysrO1xuICAgIHRoaXMuZHJhZnRQaWxlKys7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMC4zMjtcbiAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgoMCwgdGhpcy5zY29yZSAtIHNjb3JlTG9zcyk7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gdGltZUxvc3MpO1xuXG4gICAgdGhpcy5zcGF3bkZsb2F0KHgsIHkgLSAxNiwgYC0ke3RpbWVMb3NzfXMgIC0ke3Njb3JlTG9zc30gcHRzYCwgJyNDODNFMzcnLCAxOSk7XG4gICAgdGhpcy5zZXRCYW5uZXIobWVzc2FnZSwgJyNDODNFMzcnLCAyLjIpO1xuXG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnICYmIG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICB0cnkge1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZSgyNSk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gSWdub3JlIG9uIHVuc3VwcG9ydGVkIHBsYXRmb3Jtc1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmRyYWZ0UGlsZSA+PSBNQVhfRFJBRlRfUElMRSkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoJ0RyYWZ0IHBpbGUgb3ZlcmZsb3dlZCAoNS81IGVycm9ycykhJyk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgdGhpcy50cmlnZ2VyR2FtZU92ZXIoJ1NoaWZ0IGRlYWRsaW5lIHBhc3NlZCEnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkZFJlcHV0YXRpb24oYW1vdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBvbGRSYW5rID0gZ2V0UmFua0ZvclJlcHV0YXRpb24odGhpcy5yZXB1dGF0aW9uKS50aXRsZTtcbiAgICB0aGlzLnJlcHV0YXRpb24gKz0gYW1vdW50O1xuICAgIHRoaXMuc2hpZnRSZXBHYWluZWQgKz0gYW1vdW50O1xuICAgIGNvbnN0IG5ld1JhbmsgPSBnZXRSYW5rRm9yUmVwdXRhdGlvbih0aGlzLnJlcHV0YXRpb24pLnRpdGxlO1xuICAgIGlmIChuZXdSYW5rICE9PSBvbGRSYW5rKSB7XG4gICAgICB0aGlzLm1pbGVzdG9uZVVubG9ja2VkID0gbmV3UmFuaztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VDaXRhdGlvbk9yUGhhc2UoKTogdm9pZCB7XG4gICAgdGhpcy5jaXRhdGlvbkluZGV4Kys7XG4gICAgaWYgKHRoaXMuY2l0YXRpb25JbmRleCA8IHRoaXMuc2hpZnRFbnRyaWVzLmxlbmd0aCkge1xuICAgICAgdGhpcy5zZXR1cENpdGF0aW9uQnVpbGRlcih0aGlzLnNoaWZ0RW50cmllc1t0aGlzLmNpdGF0aW9uSW5kZXhdKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGFydE1hdGNoUGhhc2UoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VNYXRjaE9yRmluaXNoU2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5tYXRjaEluZGV4Kys7XG4gICAgaWYgKHRoaXMubWF0Y2hJbmRleCA8IHRoaXMubWF0Y2hPcmRlci5sZW5ndGgpIHtcbiAgICAgIHRoaXMubGF5b3V0TWF0Y2hQaGFzZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTaGlmdCBDb21wbGV0ZSFcbiAgICAgIGNvbnN0IHRpbWVCb251cyA9IE1hdGgucm91bmQodGhpcy50aW1lUmVtYWluaW5nICogNCk7XG4gICAgICBjb25zdCBzcG90bGVzc0JvbnVzID0gdGhpcy5zaGlmdEVycm9ycyA9PT0gMCA/IDIwMCA6IDA7XG4gICAgICB0aGlzLnNjb3JlICs9IHRpbWVCb251cyArIHNwb3RsZXNzQm9udXM7XG4gICAgICB0aGlzLmFkZFJlcHV0YXRpb24oMTAwICsgKHRoaXMuc2hpZnRFcnJvcnMgPT09IDAgPyA2MCA6IDApKTtcbiAgICAgIHRoaXMuc2F2ZS5iZXN0U2hpZnQgPSBNYXRoLm1heCh0aGlzLnNhdmUuYmVzdFNoaWZ0LCB0aGlzLnNoaWZ0KTtcbiAgICAgIHRoaXMuc2F2ZS50b3RhbFB1Ymxpc2hlZCArPSB0aGlzLnNoaWZ0UHVibGlzaGVkO1xuICAgICAgdGhpcy5zYXZlUHJvZ3Jlc3MoKTtcbiAgICAgIHRoaXMuc291bmRzLnBsYXkoJ3NoaWZ0X2NvbXBsZXRlJyk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdzaGlmdF9jb21wbGV0ZSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyR2FtZU92ZXIocmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmdhbWVPdmVyUmVhc29uID0gcmVhc29uO1xuICAgIHRoaXMuc2F2ZVByb2dyZXNzKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICB9XG5cbiAgcHJpdmF0ZSBzYXZlUHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuc2F2ZS5yZXB1dGF0aW9uID0gdGhpcy5yZXB1dGF0aW9uO1xuICAgIHRoaXMuc2F2ZS5wcmVmZXJyZWRNb2RlID0gdGhpcy5tb2RlO1xuICAgIHZvaWQgcGVyc2lzdFBsYXllclNhdmUodGhpcy5zYXZlKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nLCBzaXplID0gMTgpOiB2b2lkIHtcbiAgICB0aGlzLmZsb2F0aW5nVGV4dHMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHZ5OiAtNDQsXG4gICAgICB0ZXh0LFxuICAgICAgY29sb3IsXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMS4xNSxcbiAgICAgIHNpemUsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ3J1bXBsZShzdGFydFg6IG51bWJlciwgc3RhcnRZOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNydW1wbGVzLnB1c2goe1xuICAgICAgc3RhcnRYLFxuICAgICAgc3RhcnRZLFxuICAgICAgdGFyZ2V0WDogdGhpcy5kcmFmdFBpbGVBbmNob3IueCxcbiAgICAgIHRhcmdldFk6IHRoaXMuZHJhZnRQaWxlQW5jaG9yLnksXG4gICAgICB0OiAwLFxuICAgICAgZHVyYXRpb246IDAuNTUsXG4gICAgICByb3Q6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIHZyb3Q6IChNYXRoLnJhbmRvbSgpID4gMC41ID8gMSA6IC0xKSAqIDksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduSW5rQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBzdHJpbmcsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgTWF0aC5yYW5kb20oKSAqIDAuNDtcbiAgICAgIGNvbnN0IHNwZCA9IDcwICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCAtIDYwLFxuICAgICAgICByOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT0gSU5QVVQgRVZFTlRTID09PT09PT09PT09PT09PT09PT09XG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBnZXRQb3MgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5jYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB4OiBlLmNsaWVudFggLSByZWN0LmxlZnQsXG4gICAgICAgIHk6IGUuY2xpZW50WSAtIHJlY3QudG9wLFxuICAgICAgfTtcbiAgICB9O1xuXG4gICAgdGhpcy5jYW52YXMuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUucG9pbnRlclR5cGUgPT09ICd0b3VjaCcpIHRoaXMuaXNDb2Fyc2VQb2ludGVyID0gdHJ1ZTtcbiAgICAgIHRoaXMuc291bmRzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBjb25zdCBwb3MgPSBnZXRQb3MoZSk7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcG9zLng7XG4gICAgICB0aGlzLnBvaW50ZXJZID0gcG9zLnk7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IGUucG9pbnRlcklkO1xuICAgICAgdHJ5IHtcbiAgICAgICAgdGhpcy5jYW52YXMuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSBzeW50aGV0aWMgZXZlbnRzXG4gICAgICB9XG4gICAgICB0aGlzLm9uUG9pbnRlckRvd24ocG9zLngsIHBvcy55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGNvbnN0IHBvcyA9IGdldFBvcyhlKTtcbiAgICAgIHRoaXMucG9pbnRlclggPSBwb3MueDtcbiAgICAgIHRoaXMucG9pbnRlclkgPSBwb3MueTtcbiAgICAgIHRoaXMub25Qb2ludGVyTW92ZShwb3MueCwgcG9zLnkpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgaGFuZGxlVXAgPSAoZTogUG9pbnRlckV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5hY3RpdmVQb2ludGVySWQgIT09IG51bGwgJiYgZS5wb2ludGVySWQgIT09IHRoaXMuYWN0aXZlUG9pbnRlcklkKSByZXR1cm47XG4gICAgICBjb25zdCBwb3MgPSBnZXRQb3MoZSk7XG4gICAgICB0aGlzLnBvaW50ZXJYID0gcG9zLng7XG4gICAgICB0aGlzLnBvaW50ZXJZID0gcG9zLnk7XG4gICAgICB0aGlzLmFjdGl2ZVBvaW50ZXJJZCA9IG51bGw7XG4gICAgICB0aGlzLm9uUG9pbnRlclVwKHBvcy54LCBwb3MueSk7XG4gICAgfTtcblxuICAgIHRoaXMuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGhhbmRsZVVwKTtcbiAgICB0aGlzLmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgaGFuZGxlVXApO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmhhbmRsZVByaW1hcnlBY3Rpb25LZXkoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuc291bmRzLnRvZ2dsZU11dGUoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkVGlsZUlkKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFRpbGVJZCA9IG51bGw7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMucGhhc2UgPT09ICdtYXRjaCcpIHtcbiAgICAgICAgY29uc3QgbnVtID0gTnVtYmVyKGUua2V5KTtcbiAgICAgICAgaWYgKG51bSA+PSAxICYmIG51bSA8PSB0aGlzLm1hdGNoUm93cy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLmV2YWx1YXRlTWF0Y2hTZWxlY3Rpb24obnVtIC0gMSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyRG93bih4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIDEuIENoZWNrIFVJIGJ1dHRvbnMgZmlyc3RcbiAgICBmb3IgKGxldCBpID0gdGhpcy5idXR0b25zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBidG4gPSB0aGlzLmJ1dHRvbnNbaV07XG4gICAgICBpZiAoYnRuLmVuYWJsZWQgIT09IGZhbHNlICYmIGhpdFRlc3QoYnRuLnJlY3QsIHgsIHkpKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQnV0dG9uQ2xpY2soYnRuLmlkKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgLy8gVGFwcGluZyBvdXRzaWRlIG1vZGUgcGlsbHMgb24gdGhlIHRpdGxlIGNhcmQgY2FuIGFsc28gc3RhcnRcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdidWlsZCcgJiYgdGhpcy5jaXRhdGlvbkNsZWFyRGVsYXkgPD0gMCkge1xuICAgICAgLy8gQ2hlY2sgdGlsZXMgdG9wLWRvd24gKHJldmVyc2UgcmVuZGVyIG9yZGVyKVxuICAgICAgZm9yIChsZXQgaSA9IHRoaXMudGlsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgICAgY29uc3QgdCA9IHRoaXMudGlsZXNbaV07XG4gICAgICAgIGlmICh0LmxvY2tlZCkgY29udGludWU7XG4gICAgICAgIGlmICh4ID49IHQueCAmJiB4IDw9IHQueCArIHQudyAmJiB5ID49IHQueSAmJiB5IDw9IHQueSArIHQuaCkge1xuICAgICAgICAgIHRoaXMuZHJhZ2dpbmdUaWxlID0gdDtcbiAgICAgICAgICB0aGlzLmRyYWdPZmZzZXRYID0geCAtIHQueDtcbiAgICAgICAgICB0aGlzLmRyYWdPZmZzZXRZID0geSAtIHQueTtcbiAgICAgICAgICB0aGlzLmRyYWdTdGFydFggPSB4O1xuICAgICAgICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IHk7XG4gICAgICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnNvdW5kcy5wbGF5KCdwaWNrdXAnKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gSWYgYSB0aWxlIGlzIHNlbGVjdGVkIHZpYSB0YXAsIGNoZWNrIGlmIHVzZXIgdGFwcGVkIGFuIGVtcHR5L3VubG9ja2VkIHNsb3RcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkVGlsZUlkKSB7XG4gICAgICAgIGNvbnN0IHNlbCA9IHRoaXMudGlsZXMuZmluZCgodCkgPT4gdC5pZCA9PT0gdGhpcy5zZWxlY3RlZFRpbGVJZCAmJiAhdC5sb2NrZWQpO1xuICAgICAgICBpZiAoc2VsKSB7XG4gICAgICAgICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgICAgICAgIGlmICghc2xvdC52YWxpZGF0ZWQgJiYgaGl0VGVzdChzbG90LnJlY3QsIHgsIHkpKSB7XG4gICAgICAgICAgICAgIHRoaXMucGxhY2VUaWxlSW5TbG90KHNlbCwgc2xvdC5pbmRleCk7XG4gICAgICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUaWxlSWQgPSBudWxsO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRUaWxlSWQgPSBudWxsO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ21hdGNoJyAmJiB0aGlzLm1hdGNoQ2xlYXJEZWxheSA8PSAwKSB7XG4gICAgICAvLyBDaGVjayBpZiBncmFiYmluZyB0aGUgZHJhZ2dhYmxlIGluLXRleHQgdGFnIHBpbGxcbiAgICAgIGlmIChoaXRUZXN0KHRoaXMubWF0Y2hUYWdSZWN0LCB4LCB5KSkge1xuICAgICAgICB0aGlzLmRyYWdnaW5nTWF0Y2hUYWcgPSB0cnVlO1xuICAgICAgICB0aGlzLm1hdGNoVGFnRHJhZ1ggPSB0aGlzLm1hdGNoVGFnUmVjdC54O1xuICAgICAgICB0aGlzLm1hdGNoVGFnRHJhZ1kgPSB0aGlzLm1hdGNoVGFnUmVjdC55O1xuICAgICAgICB0aGlzLm1hdGNoVGFnT2Zmc2V0WCA9IHggLSB0aGlzLm1hdGNoVGFnUmVjdC54O1xuICAgICAgICB0aGlzLm1hdGNoVGFnT2Zmc2V0WSA9IHkgLSB0aGlzLm1hdGNoVGFnUmVjdC55O1xuICAgICAgICB0aGlzLnNvdW5kcy5wbGF5KCdwaWNrdXAnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBPciBkaXJlY3QgdGFwIG9uIGFueSBiaWJsaW9ncmFwaHkgcm93XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMubWF0Y2hSb3dzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghdGhpcy5tYXRjaFJvd3NbaV0ubWF0Y2hlZCAmJiBoaXRUZXN0KHRoaXMubWF0Y2hSb3dzW2ldLnJlY3QsIHgsIHkpKSB7XG4gICAgICAgICAgdGhpcy5ldmFsdWF0ZU1hdGNoU2VsZWN0aW9uKGkpO1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyTW92ZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmRyYWdnaW5nVGlsZSkge1xuICAgICAgaWYgKE1hdGguaHlwb3QoeCAtIHRoaXMuZHJhZ1N0YXJ0WCwgeSAtIHRoaXMuZHJhZ1N0YXJ0WSkgPiA2KSB7XG4gICAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZHJhZ2dpbmdUaWxlLnggPSB4IC0gdGhpcy5kcmFnT2Zmc2V0WDtcbiAgICAgIHRoaXMuZHJhZ2dpbmdUaWxlLnkgPSB5IC0gdGhpcy5kcmFnT2Zmc2V0WTtcblxuICAgICAgY29uc3QgY3ggPSB0aGlzLmRyYWdnaW5nVGlsZS54ICsgdGhpcy5kcmFnZ2luZ1RpbGUudyAvIDI7XG4gICAgICBjb25zdCBjeSA9IHRoaXMuZHJhZ2dpbmdUaWxlLnkgKyB0aGlzLmRyYWdnaW5nVGlsZS5oIC8gMjtcbiAgICAgIHRoaXMuaG92ZXJlZFNsb3RJbmRleCA9IHRoaXMuZmluZE5lYXJlc3RTbG90KGN4LCBjeSk7XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZ3JhYmJpbmcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmRyYWdnaW5nTWF0Y2hUYWcpIHtcbiAgICAgIHRoaXMubWF0Y2hUYWdEcmFnWCA9IHggLSB0aGlzLm1hdGNoVGFnT2Zmc2V0WDtcbiAgICAgIHRoaXMubWF0Y2hUYWdEcmFnWSA9IHkgLSB0aGlzLm1hdGNoVGFnT2Zmc2V0WTtcbiAgICAgIGNvbnN0IGN4ID0gdGhpcy5tYXRjaFRhZ0RyYWdYICsgdGhpcy5tYXRjaFRhZ1JlY3QudyAvIDI7XG4gICAgICBjb25zdCBjeSA9IHRoaXMubWF0Y2hUYWdEcmFnWSArIHRoaXMubWF0Y2hUYWdSZWN0LmggLyAyO1xuICAgICAgdGhpcy5ob3ZlcmVkTWF0Y2hJZHggPSBudWxsO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLm1hdGNoUm93cy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoIXRoaXMubWF0Y2hSb3dzW2ldLm1hdGNoZWQgJiYgaGl0VGVzdCh0aGlzLm1hdGNoUm93c1tpXS5yZWN0LCBjeCwgY3kpKSB7XG4gICAgICAgICAgdGhpcy5ob3ZlcmVkTWF0Y2hJZHggPSBpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmNhbnZhcy5zdHlsZS5jdXJzb3IgPSAnZ3JhYmJpbmcnO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIEhvdmVyIGN1cnNvciBmZWVkYmFja1xuICAgIGxldCBwb2ludGVySG92ZXIgPSBmYWxzZTtcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5idXR0b25zKSB7XG4gICAgICBpZiAoYi5lbmFibGVkICE9PSBmYWxzZSAmJiBoaXRUZXN0KGIucmVjdCwgeCwgeSkpIHtcbiAgICAgICAgcG9pbnRlckhvdmVyID0gdHJ1ZTtcbiAgICAgICAgYnJlYWs7XG4gICAgICB9XG4gICAgfVxuICAgIGlmICghcG9pbnRlckhvdmVyICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnYnVpbGQnKSB7XG4gICAgICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnRpbGVzKSB7XG4gICAgICAgICAgaWYgKCF0LmxvY2tlZCAmJiB4ID49IHQueCAmJiB4IDw9IHQueCArIHQudyAmJiB5ID49IHQueSAmJiB5IDw9IHQueSArIHQuaCkge1xuICAgICAgICAgICAgcG9pbnRlckhvdmVyID0gdHJ1ZTtcbiAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnbWF0Y2gnKSB7XG4gICAgICAgIGlmIChoaXRUZXN0KHRoaXMubWF0Y2hUYWdSZWN0LCB4LCB5KSkgcG9pbnRlckhvdmVyID0gdHJ1ZTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLm1hdGNoUm93cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghdGhpcy5tYXRjaFJvd3NbaV0ubWF0Y2hlZCAmJiBoaXRUZXN0KHRoaXMubWF0Y2hSb3dzW2ldLnJlY3QsIHgsIHkpKSB7XG4gICAgICAgICAgICB0aGlzLmhvdmVyZWRNYXRjaElkeCA9IGk7XG4gICAgICAgICAgICBwb2ludGVySG92ZXIgPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuY2FudmFzLnN0eWxlLmN1cnNvciA9IHBvaW50ZXJIb3ZlciA/ICdwb2ludGVyJyA6ICdkZWZhdWx0JztcbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyVXAoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kcmFnZ2luZ1RpbGUpIHtcbiAgICAgIGNvbnN0IHRpbGUgPSB0aGlzLmRyYWdnaW5nVGlsZTtcbiAgICAgIHRoaXMuZHJhZ2dpbmdUaWxlID0gbnVsbDtcbiAgICAgIHRoaXMuaG92ZXJlZFNsb3RJbmRleCA9IG51bGw7XG5cbiAgICAgIGlmICghdGhpcy5kcmFnTW92ZWQpIHtcbiAgICAgICAgLy8gVHJlYXQgYXMgYSBjcmlzcCB0YXAhXG4gICAgICAgIGlmICh0aWxlLnBsYWNlZFNsb3QgIT09IG51bGwpIHtcbiAgICAgICAgICAvLyBUYXAgYSBwbGFjZWQgdW5sb2NrZWQgdGlsZSB0byByZXR1cm4gaXQgdG8gdHJheVxuICAgICAgICAgIHRpbGUucGxhY2VkU2xvdCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFRpbGVJZCA9IG51bGw7XG4gICAgICAgICAgdGhpcy5zb3VuZHMucGxheSgncGlja3VwJywgMC45KTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNlbGVjdGVkVGlsZUlkID09PSB0aWxlLmlkKSB7XG4gICAgICAgICAgLy8gU2Vjb25kIHRhcCBhdXRvLXBsYWNlcyBpbnRvIGZpcnN0IGVtcHR5IHNsb3QhXG4gICAgICAgICAgY29uc3QgZmlyc3RFbXB0eSA9IHRoaXMuc2xvdHMuZmluZChcbiAgICAgICAgICAgIChzKSA9PiAhcy52YWxpZGF0ZWQgJiYgIXRoaXMuZ2V0VGlsZUluU2xvdChzLmluZGV4KVxuICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKGZpcnN0RW1wdHkpIHtcbiAgICAgICAgICAgIHRoaXMucGxhY2VUaWxlSW5TbG90KHRpbGUsIGZpcnN0RW1wdHkuaW5kZXgpO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLnNlbGVjdGVkVGlsZUlkID0gbnVsbDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkVGlsZUlkID0gdGlsZS5pZDtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIERyb3AgaW50byBuZWFyZXN0IG92ZXJsYXBwaW5nIHNsb3RcbiAgICAgIGNvbnN0IGN4ID0gdGlsZS54ICsgdGlsZS53IC8gMjtcbiAgICAgIGNvbnN0IGN5ID0gdGlsZS55ICsgdGlsZS5oIC8gMjtcbiAgICAgIGNvbnN0IHRhcmdldElkeCA9IHRoaXMuZmluZE5lYXJlc3RTbG90KGN4LCBjeSk7XG4gICAgICBpZiAodGFyZ2V0SWR4ICE9PSBudWxsICYmICF0aGlzLnNsb3RzW3RhcmdldElkeF0udmFsaWRhdGVkKSB7XG4gICAgICAgIHRoaXMucGxhY2VUaWxlSW5TbG90KHRpbGUsIHRhcmdldElkeCk7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRUaWxlSWQgPSBudWxsO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUmV0dXJuIHRvIHRyYXlcbiAgICAgICAgdGlsZS5wbGFjZWRTbG90ID0gbnVsbDtcbiAgICAgICAgdGhpcy5zb3VuZHMucGxheSgncGlja3VwJywgMC44NSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZHJhZ2dpbmdNYXRjaFRhZykge1xuICAgICAgdGhpcy5kcmFnZ2luZ01hdGNoVGFnID0gZmFsc2U7XG4gICAgICBjb25zdCBjeCA9IHRoaXMubWF0Y2hUYWdEcmFnWCArIHRoaXMubWF0Y2hUYWdSZWN0LncgLyAyO1xuICAgICAgY29uc3QgY3kgPSB0aGlzLm1hdGNoVGFnRHJhZ1kgKyB0aGlzLm1hdGNoVGFnUmVjdC5oIC8gMjtcbiAgICAgIHRoaXMuaG92ZXJlZE1hdGNoSWR4ID0gbnVsbDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5tYXRjaFJvd3MubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKCF0aGlzLm1hdGNoUm93c1tpXS5tYXRjaGVkICYmIGhpdFRlc3QodGhpcy5tYXRjaFJvd3NbaV0ucmVjdCwgY3gsIGN5KSkge1xuICAgICAgICAgIHRoaXMuZXZhbHVhdGVNYXRjaFNlbGVjdGlvbihpKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuc291bmRzLnBsYXkoJ3BpY2t1cCcsIDAuODUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluZE5lYXJlc3RTbG90KGN4OiBudW1iZXIsIGN5OiBudW1iZXIpOiBudW1iZXIgfCBudWxsIHtcbiAgICBsZXQgYmVzdElkeDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgIGlmIChzbG90LnZhbGlkYXRlZCkgY29udGludWU7XG4gICAgICBjb25zdCBwYWQgPSAxODtcbiAgICAgIGlmIChcbiAgICAgICAgY3ggPj0gc2xvdC5yZWN0LnggLSBwYWQgJiZcbiAgICAgICAgY3ggPD0gc2xvdC5yZWN0LnggKyBzbG90LnJlY3QudyArIHBhZCAmJlxuICAgICAgICBjeSA+PSBzbG90LnJlY3QueSAtIHBhZCAmJlxuICAgICAgICBjeSA8PSBzbG90LnJlY3QueSArIHNsb3QucmVjdC5oICsgcGFkXG4gICAgICApIHtcbiAgICAgICAgY29uc3Qgc2N4ID0gc2xvdC5yZWN0LnggKyBzbG90LnJlY3QudyAvIDI7XG4gICAgICAgIGNvbnN0IHNjeSA9IHNsb3QucmVjdC55ICsgc2xvdC5yZWN0LmggLyAyO1xuICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChjeCAtIHNjeCwgY3kgLSBzY3kpO1xuICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICAgIGJlc3RJZHggPSBzbG90LmluZGV4O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiBiZXN0SWR4O1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZVRpbGVJblNsb3QodGlsZTogVGlsZUl0ZW0sIHNsb3RJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZXhpc3RpbmcgPSB0aGlzLmdldFRpbGVJblNsb3Qoc2xvdEluZGV4KTtcbiAgICBpZiAoZXhpc3RpbmcgJiYgZXhpc3RpbmcgIT09IHRpbGUgJiYgIWV4aXN0aW5nLmxvY2tlZCkge1xuICAgICAgLy8gU3dhcCBleGlzdGluZyB0aWxlIHRvIHRpbGUncyBvbGQgc2xvdCAob3IgYmFjayB0byB0cmF5KVxuICAgICAgZXhpc3RpbmcucGxhY2VkU2xvdCA9IHRpbGUucGxhY2VkU2xvdDtcbiAgICB9XG4gICAgdGlsZS5wbGFjZWRTbG90ID0gc2xvdEluZGV4O1xuICAgIHRoaXMuc291bmRzLnBsYXkoJ3NuYXAnKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQnV0dG9uQ2xpY2soaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc291bmRzLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgaWYgKGlkID09PSAnbW9kZV9NTEEnKSB7XG4gICAgICB0aGlzLm1vZGUgPSAnTUxBJztcbiAgICAgIHRoaXMuc2F2ZVByb2dyZXNzKCk7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ21vZGVfQVBBJykge1xuICAgICAgdGhpcy5tb2RlID0gJ0FQQSc7XG4gICAgICB0aGlzLnNhdmVQcm9ncmVzcygpO1xuICAgIH0gZWxzZSBpZiAoaWQgPT09ICdtb2RlX01JWEVEJykge1xuICAgICAgdGhpcy5tb2RlID0gJ01JWEVEJztcbiAgICAgIHRoaXMuc2F2ZVByb2dyZXNzKCk7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ3N0YXJ0X3NoaWZ0Jykge1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMubW9kZSwgMSk7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ25leHRfc2hpZnQnKSB7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQodGhpcy5tb2RlLCB0aGlzLnNoaWZ0ICsgMSk7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ3JldHJ5X3NoaWZ0Jykge1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMubW9kZSwgMSk7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ2JhY2tfdGl0bGUnKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ3RvZ2dsZV9tdXRlJykge1xuICAgICAgdGhpcy5zb3VuZHMudG9nZ2xlTXV0ZSgpO1xuICAgIH0gZWxzZSBpZiAoaWQgPT09ICd0b2dnbGVfaGludHMnKSB7XG4gICAgICB0aGlzLnNob3dIaW50cyA9ICF0aGlzLnNob3dIaW50cztcbiAgICB9IGVsc2UgaWYgKGlkID09PSAnY2xlYXJfc2xvdHMnKSB7XG4gICAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50aWxlcykge1xuICAgICAgICBpZiAoIXQubG9ja2VkKSB0LnBsYWNlZFNsb3QgPSBudWxsO1xuICAgICAgfVxuICAgICAgdGhpcy5zZWxlY3RlZFRpbGVJZCA9IG51bGw7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gJ3ZhbGlkYXRlJykge1xuICAgICAgdGhpcy52YWxpZGF0ZUN1cnJlbnRDaXRhdGlvbigpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09IFJFTkRFUklORyA9PT09PT09PT09PT09PT09PT09PVxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuY3R4O1xuICAgIHRoaXMuYnV0dG9ucyA9IFtdO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBpZiAodGhpcy5zaGFrZVRpbWVyID4gMCkge1xuICAgICAgY29uc3QgbWFnID0gKHRoaXMuc2hha2VUaW1lciAvIDAuMzIpICogNztcbiAgICAgIGN0eC50cmFuc2xhdGUoXG4gICAgICAgIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIG1hZyAqIDIsXG4gICAgICAgIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIG1hZyAqIDJcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3RGVza0JhY2tncm91bmQoY3R4KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3VGl0bGVTY3JlZW4oY3R4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kcmF3SHVkKGN0eCk7XG4gICAgICB0aGlzLmRyYXdEZXNrRHJhZnRQaWxlKGN0eCk7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2J1aWxkJykge1xuICAgICAgICAgIHRoaXMuZHJhd0J1aWxkUGhhc2UoY3R4KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmRyYXdNYXRjaFBoYXNlKGN0eCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdzaGlmdF9jb21wbGV0ZScpIHtcbiAgICAgICAgdGhpcy5kcmF3U2hpZnRDb21wbGV0ZU92ZXJsYXkoY3R4KTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgdGhpcy5kcmF3R2FtZU92ZXJPdmVybGF5KGN0eCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3RWZmZWN0cyhjdHgpO1xuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEZXNrQmFja2dyb3VuZChjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmltYWdlcy5kZXNrQmcpIHtcbiAgICAgIC8vIENvdmVyLWZpdCBkZXNrIGJhY2tncm91bmRcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuaW1hZ2VzLmRlc2tCZztcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy53aWR0aCAvIGltZy53aWR0aCwgdGhpcy5oZWlnaHQgLyBpbWcuaGVpZ2h0KTtcbiAgICAgIGNvbnN0IGR3ID0gaW1nLndpZHRoICogc2NhbGU7XG4gICAgICBjb25zdCBkaCA9IGltZy5oZWlnaHQgKiBzY2FsZTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UoaW1nLCAodGhpcy53aWR0aCAtIGR3KSAvIDIsICh0aGlzLmhlaWdodCAtIGRoKSAvIDIsIGR3LCBkaCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzNCMkMyMic7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBlZGl0b3JpYWwgZGVzayBwcm9wcyBvbiBvdXRlciB3b29kIGJvcmRlcnMgd2hlbiBzcGFjZSBwZXJtaXRzXG4gICAgaWYgKHRoaXMud2lkdGggPj0gOTgwICYmIHRoaXMuaGVpZ2h0ID49IDUyMCkge1xuICAgICAgaWYgKHRoaXMuaW1hZ2VzLmNvZmZlZUN1cCkge1xuICAgICAgICBjb25zdCBzaXplID0gY2xhbXAodGhpcy53aWR0aCAqIDAuMDg1LCA3NiwgMTA4KTtcbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMCwwLDAsMC4zMiknO1xuICAgICAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgICAgICBjdHguc2hhZG93T2Zmc2V0WSA9IDY7XG4gICAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5pbWFnZXMuY29mZmVlQ3VwLCAxNiwgNzIsIHNpemUsIHNpemUpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaW1hZ2VzLmZvdW50YWluUGVuKSB7XG4gICAgICAgIGNvbnN0IHNpemUgPSBjbGFtcCh0aGlzLndpZHRoICogMC4wOSwgODIsIDExNCk7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zaGFkb3dDb2xvciA9ICdyZ2JhKDAsMCwwLDAuMjgpJztcbiAgICAgICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICAgICAgY3R4LnNoYWRvd09mZnNldFkgPSA1O1xuICAgICAgICBjdHguZHJhd0ltYWdlKHRoaXMuaW1hZ2VzLmZvdW50YWluUGVuLCAxNCwgdGhpcy5oZWlnaHQgLSBzaXplIC0gMjIsIHNpemUsIHNpemUpO1xuICAgICAgICBjdHgucmVzdG9yZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BhcGVyQ2FyZChcbiAgICBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCxcbiAgICByOiBSZWN0LFxuICAgIHJhZGl1cyA9IDEyLFxuICAgIGVsZXZhdGlvbiA9IDE2XG4gICk6IHZvaWQge1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMTgsIDE0LCAxMCwgMC4zNCknO1xuICAgIGN0eC5zaGFkb3dCbHVyID0gZWxldmF0aW9uO1xuICAgIGN0eC5zaGFkb3dPZmZzZXRZID0gTWF0aC5yb3VuZChlbGV2YXRpb24gKiAwLjM1KTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHIueCwgci55LCByLncsIHIuaCwgcmFkaXVzKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNGQUY2RUUnO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIE92ZXJsYXkgc2VhbWxlc3MgYXJjaGl2YWwgcGFwZXIgdGV4dHVyZSBzdWJ0bHlcbiAgICBpZiAodGhpcy5wYXBlclBhdHRlcm4pIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHIueCwgci55LCByLncsIHIuaCwgcmFkaXVzKTtcbiAgICAgIGN0eC5jbGlwKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4O1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMucGFwZXJQYXR0ZXJuO1xuICAgICAgY3R4LmZpbGxSZWN0KHIueCwgci55LCByLncsIHIuaCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIENyaXNwIGVkaXRvcmlhbCBwYXBlciBib3JkZXJcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgci54LCByLnksIHIudywgci5oLCByYWRpdXMpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjREREM0MyJztcbiAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SHVkKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMuaXNDb21wYWN0KCk7XG4gICAgY29uc3QgaCA9IGNvbXBhY3QgPyA0MiA6IDU0O1xuICAgIGNvbnN0IHBhZFggPSBjb21wYWN0ID8gMTIgOiAyNDtcblxuICAgIC8vIFdhcm0gZGFyayB3YWxudXQtaW5rIEhVRCBzdHJpcFxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDI2LCAyMiwgMTksIDAuODgpJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgaCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICdyZ2JhKDIwMCwgMTQ2LCA0NiwgMC4zNSknO1xuICAgIGN0eC5maWxsUmVjdCgwLCBoIC0gMS41LCB0aGlzLndpZHRoLCAxLjUpO1xuXG4gICAgY29uc3QgbWlkWSA9IGggLyAyO1xuICAgIGNvbnN0IGxhYmVsU3ogPSBjb21wYWN0ID8gMTIgOiAxNDtcblxuICAgIC8vIExlZnQ6IFNoaWZ0ICsgU3R5bGUgYmFkZ2UgKG9mZnNldCByaWdodCBvZiB0b3AtbGVmdCBzYWZlIHpvbmUgb24gcGhvbmVzKVxuICAgIGNvbnN0IGxlZnRYID0gY29tcGFjdCA/IDUyIDogcGFkWDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxRjhBNUInO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgbGVmdFgsIG1pZFkgLSAxMywgY29tcGFjdCA/IDEwNCA6IDEyNCwgMjYsIDYpO1xuICAgIGN0eC5maWxsKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkFGNkVFJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTEgOiAxM31weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIGBTSElGVCAke3RoaXMuc2hpZnR9IFx1MjAyMiAke3RoaXMuc3R5bGV9YCxcbiAgICAgIGxlZnRYICsgKGNvbXBhY3QgPyA1MiA6IDYyKSxcbiAgICAgIG1pZFkgKyAwLjVcbiAgICApO1xuXG4gICAgLy8gQ2VudGVyLUxlZnQ6IEZhc3QtdGlja2luZyBDbG9ja1xuICAgIGNvbnN0IGNsb2NrWCA9IGxlZnRYICsgKGNvbXBhY3QgPyAxMTYgOiAxNDIpO1xuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHRoaXMudGltZVJlbWFpbmluZyAvIDYwKTtcbiAgICBjb25zdCBzZWNzID0gTWF0aC5mbG9vcih0aGlzLnRpbWVSZW1haW5pbmcgJSA2MCk7XG4gICAgY29uc3QgdGltZVN0ciA9IGAke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhzZWNzKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgY29uc3QgaXNVcmdlbnQgPSB0aGlzLnRpbWVSZW1haW5pbmcgPD0gMTU7XG4gICAgY29uc3QgaXNXYXJuID0gdGhpcy50aW1lUmVtYWluaW5nIDw9IDMwICYmICFpc1VyZ2VudDtcbiAgICBjb25zdCBjbG9ja0NvbG9yID0gaXNVcmdlbnRcbiAgICAgID8gTWF0aC5zaW4odGhpcy50aW1lRWxhcHNlZCAqIDEyKSA+IDBcbiAgICAgICAgPyAnI0ZGNkI2MydcbiAgICAgICAgOiAnI0ZBRjZFRSdcbiAgICAgIDogaXNXYXJuXG4gICAgICA/ICcjRjJCOTUwJ1xuICAgICAgOiAnI0ZBRjZFRSc7XG5cbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC5maWxsU3R5bGUgPSBjbG9ja0NvbG9yO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxNSA6IDE5fXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsVGV4dCh0aW1lU3RyLCBjbG9ja1gsIG1pZFkgKyAxKTtcblxuICAgIC8vIENlbnRlcjogU2NvcmUgJiBTdHJlYWtcbiAgICBjb25zdCBzY29yZVggPSBNYXRoLnJvdW5kKHRoaXMud2lkdGggKiAoY29tcGFjdCA/IDAuNDYgOiAwLjQ1KSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjQzlCRkE5JztcbiAgICBjdHguZm9udCA9IGA0MDAgJHtsYWJlbFN6IC0gMX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFRleHQoJ1NDT1JFJywgc2NvcmVYLCBtaWRZICsgMSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkFGNkVFJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTQgOiAxN31weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFRleHQoU3RyaW5nKHRoaXMuc2NvcmUpLCBzY29yZVggKyAoY29tcGFjdCA/IDQ2IDogNTYpLCBtaWRZICsgMSk7XG5cbiAgICBpZiAodGhpcy5zdHJlYWsgPj0gMiAmJiB0aGlzLndpZHRoID49IDY4MCkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRjJCOTUwJztcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMSA6IDEzfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgICAgY3R4LmZpbGxUZXh0KGBcdTAwRDcke3RoaXMuc3RyZWFrfWAsIHNjb3JlWCArIChjb21wYWN0ID8gOTggOiAxMTgpLCBtaWRZICsgMSk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyLVJpZ2h0OiBEcmFmdCBQaWxlIGluZGljYXRvclxuICAgIGNvbnN0IGRyYWZ0WCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIChjb21wYWN0ID8gMC42NyA6IDAuNjYpKTtcbiAgICBjb25zdCBkcmFmdERhbmdlciA9IHRoaXMuZHJhZnRQaWxlID49IE1BWF9EUkFGVF9QSUxFIC0gMTtcbiAgICBjdHguZmlsbFN0eWxlID0gZHJhZnREYW5nZXIgPyAnI0ZGNkI2MycgOiAnI0M5QkZBOSc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDExIDogMTN9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KGBEUkFGVFMgJHt0aGlzLmRyYWZ0UGlsZX0vJHtNQVhfRFJBRlRfUElMRX1gLCBkcmFmdFgsIG1pZFkgKyAxKTtcblxuICAgIC8vIFJpZ2h0OiBNdXRlICYgRGVzayBNZW51IGJ1dHRvbnMgKDQ0cHgrIGNvbWZvcnRhYmxlIHRhcCB0YXJnZXRzKVxuICAgIGNvbnN0IGJ0bkggPSBjb21wYWN0ID8gMzAgOiAzNDtcbiAgICBjb25zdCBidG5ZID0gTWF0aC5yb3VuZCgoaCAtIGJ0bkgpIC8gMik7XG4gICAgY29uc3QgbWVudUJ0bjogUmVjdCA9IHsgeDogdGhpcy53aWR0aCAtIHBhZFggLSA2NiwgeTogYnRuWSwgdzogNjYsIGg6IGJ0bkggfTtcbiAgICBjb25zdCBtdXRlQnRuOiBSZWN0ID0geyB4OiBtZW51QnRuLnggLSA1NCwgeTogYnRuWSwgdzogNDYsIGg6IGJ0bkggfTtcblxuICAgIHRoaXMuZHJhd1BpbGxCdXR0b24oY3R4LCBtdXRlQnRuLCB0aGlzLnNvdW5kcy5pc011dGVkKCkgPyAnTVVURScgOiAnU0ZYJywgJyMzQTMzMkQnLCAnI0ZBRjZFRScsIGNvbXBhY3QgPyAxMSA6IDEyKTtcbiAgICB0aGlzLmJ1dHRvbnMucHVzaCh7IGlkOiAndG9nZ2xlX211dGUnLCByZWN0OiBtdXRlQnRuLCBsYWJlbDogJ011dGUnIH0pO1xuXG4gICAgdGhpcy5kcmF3UGlsbEJ1dHRvbihjdHgsIG1lbnVCdG4sICdERVNLJywgJyMzQTMzMkQnLCAnI0ZBRjZFRScsIGNvbXBhY3QgPyAxMSA6IDEyKTtcbiAgICB0aGlzLmJ1dHRvbnMucHVzaCh7IGlkOiAnYmFja190aXRsZScsIHJlY3Q6IG1lbnVCdG4sIGxhYmVsOiAnRGVzaycgfSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGVza0RyYWZ0UGlsZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLmlzQ29tcGFjdCgpO1xuICAgIGlmIChjb21wYWN0IHx8IHRoaXMud2lkdGggPCAxMDYwKSByZXR1cm47XG5cbiAgICBjb25zdCBheCA9IHRoaXMuZHJhZnRQaWxlQW5jaG9yLng7XG4gICAgY29uc3QgYXkgPSB0aGlzLmRyYWZ0UGlsZUFuY2hvci55O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICAvLyBTdWJ0bGUgZGVzayB0cmF5IGZvciBjcnVtcGxlZCBkcmFmdHNcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMjAsIDE2LCAxMywgMC4zMiknO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgYXggLSA1NCwgYXkgLSA2MiwgMTA4LCAxMjQsIDEyKTtcbiAgICBjdHguZmlsbCgpO1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI1MCwgMjQ2LCAyMzgsIDAuMTYpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBjdHguZmlsbFN0eWxlID0gJyNFNkRDQzgnO1xuICAgIGN0eC5mb250ID0gJzcwMCAxMXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHguZmlsbFRleHQoJ0RSQUZUIFBJTEUnLCBheCwgYXkgLSA0NCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMuZHJhZnRQaWxlID49IDQgPyAnI0ZGNkI2MycgOiAnI0M5QkZBOSc7XG4gICAgY3R4LmZpbGxUZXh0KGAke3RoaXMuZHJhZnRQaWxlfSAvICR7TUFYX0RSQUZUX1BJTEV9YCwgYXgsIGF5ICsgNDgpO1xuXG4gICAgLy8gUmVuZGVyIGNydW1wbGVkIHBhcGVyIGJhbGxzIHBpbGVkIHVwXG4gICAgY29uc3Qgb2Zmc2V0cyA9IFtcbiAgICAgIHsgZHg6IC0xNiwgZHk6IDgsIHJvdDogMC4yIH0sXG4gICAgICB7IGR4OiAxNiwgZHk6IDEyLCByb3Q6IC0wLjUgfSxcbiAgICAgIHsgZHg6IC00LCBkeTogLTgsIHJvdDogMS4xIH0sXG4gICAgICB7IGR4OiAxOCwgZHk6IC0xMiwgcm90OiAyLjAgfSxcbiAgICAgIHsgZHg6IC0xOCwgZHk6IC0xNCwgcm90OiAtMS4zIH0sXG4gICAgXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1hdGgubWluKHRoaXMuZHJhZnRQaWxlLCBvZmZzZXRzLmxlbmd0aCk7IGkrKykge1xuICAgICAgY29uc3QgbyA9IG9mZnNldHNbaV07XG4gICAgICBpZiAodGhpcy5pbWFnZXMuY3J1bXBsZWRQYXBlcikge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHgudHJhbnNsYXRlKGF4ICsgby5keCwgYXkgKyBvLmR5KTtcbiAgICAgICAgY3R4LnJvdGF0ZShvLnJvdCk7XG4gICAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5pbWFnZXMuY3J1bXBsZWRQYXBlciwgLTIyLCAtMjIsIDQ0LCA0NCk7XG4gICAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgICB9XG4gICAgfVxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaXRsZVNjcmVlbihjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLmlzQ29tcGFjdCgpO1xuICAgIGNvbnN0IGNhcmRXID0gTWF0aC5taW4oNjQwLCB0aGlzLndpZHRoIC0gMzIpO1xuICAgIGNvbnN0IGNhcmRIID0gTWF0aC5taW4oY29tcGFjdCA/IDMzMCA6IDQ1MCwgdGhpcy5oZWlnaHQgLSAyOCk7XG4gICAgY29uc3QgY2FyZDogUmVjdCA9IHtcbiAgICAgIHg6IE1hdGgucm91bmQoKHRoaXMud2lkdGggLSBjYXJkVykgLyAyKSxcbiAgICAgIHk6IE1hdGgucm91bmQoKHRoaXMuaGVpZ2h0IC0gY2FyZEgpIC8gMiksXG4gICAgICB3OiBjYXJkVyxcbiAgICAgIGg6IGNhcmRILFxuICAgIH07XG5cbiAgICAvLyBEZWNvcmF0aXZlIGFuZ2xlZCBtYW51c2NyaXB0IHNoZWV0IGJlaGluZCB0aGUgbWFpbiBjYXJkXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgudHJhbnNsYXRlKGNhcmQueCArIGNhcmQudyAvIDIsIGNhcmQueSArIGNhcmQuaCAvIDIpO1xuICAgIGN0eC5yb3RhdGUoLTAuMDI1ICsgTWF0aC5zaW4odGhpcy50aW1lRWxhcHNlZCAqIDAuNykgKiAwLjAwNCk7XG4gICAgdGhpcy5kcmF3UGFwZXJDYXJkKFxuICAgICAgY3R4LFxuICAgICAgeyB4OiAtY2FyZC53IC8gMiAtIDYsIHk6IC1jYXJkLmggLyAyICsgNiwgdzogY2FyZC53ICsgMTIsIGg6IGNhcmQuaCB9LFxuICAgICAgMTQsXG4gICAgICAxOFxuICAgICk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIHRoaXMuZHJhd1BhcGVyQ2FyZChjdHgsIGNhcmQsIDE0LCAyNCk7XG5cbiAgICAvLyBFbWVyYWxkIG1hc3RoZWFkIHJ1bGVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFGOEE1Qic7XG4gICAgY3R4LmZpbGxSZWN0KGNhcmQueCArIDI4LCBjYXJkLnkgKyAoY29tcGFjdCA/IDE2IDogMjYpLCBjYXJkLncgLSA1NiwgMyk7XG5cbiAgICBjb25zdCBjeCA9IGNhcmQueCArIGNhcmQudyAvIDI7XG4gICAgbGV0IHkgPSBjYXJkLnkgKyAoY29tcGFjdCA/IDQyIDogNjYpO1xuXG4gICAgLy8gTWFzdGhlYWQga2lja2VyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNUY2OTYyJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTEgOiAxM31weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCgnRElHSVRBTCBQVUJMSVNISU5HIERFU0sgXHUyMDIyIE1MQSA5ICYgQVBBIDcnLCBjeCwgeSk7XG5cbiAgICAvLyBNYWluIHRpdGxlXG4gICAgeSArPSBjb21wYWN0ID8gMzQgOiA0ODtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxRTI0MkInO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAzNiA6IDUyfXB4IFwiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWZgO1xuICAgIGN0eC5maWxsVGV4dCgnQ2l0ZSAmIFNvcnQnLCBjeCwgeSk7XG5cbiAgICAvLyBDb25jaXNlIHN1YnRpdGxlXG4gICAgeSArPSBjb21wYWN0ID8gMjggOiA0MDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM0QjUyNUEnO1xuICAgIGN0eC5mb250ID0gYDQwMCAke2NvbXBhY3QgPyAxNCA6IDE3fXB4IFwiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWZgO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgID8gJ0RyYWcgb3IgdGFwIG1ldGFkYXRhIHRpbGVzIGludG8gcHVuY3R1YXRpb24gc2xvdHMgJiBtYXRjaCBpbi10ZXh0IHRhZ3MuJ1xuICAgICAgICA6ICdEcmFnIG1ldGFkYXRhIHRpbGVzIGludG8gZXhhY3QgcHVuY3R1YXRpb24gc2xvdHMgJiBtYXRjaCBpbi10ZXh0IHRhZ3MuJyxcbiAgICAgIGN4LFxuICAgICAgeVxuICAgICk7XG5cbiAgICAvLyBNb2RlIHNlbGVjdG9yIHBpbGxzXG4gICAgeSArPSBjb21wYWN0ID8gMzIgOiA0ODtcbiAgICBjb25zdCBtb2RlczogQXJyYXk8eyBpZDogc3RyaW5nOyBtb2RlOiBHYW1lTW9kZTsgbGFiZWw6IHN0cmluZyB9PiA9IFtcbiAgICAgIHsgaWQ6ICdtb2RlX01MQScsIG1vZGU6ICdNTEEnLCBsYWJlbDogJ01MQSA5JyB9LFxuICAgICAgeyBpZDogJ21vZGVfQVBBJywgbW9kZTogJ0FQQScsIGxhYmVsOiAnQVBBIDcnIH0sXG4gICAgICB7IGlkOiAnbW9kZV9NSVhFRCcsIG1vZGU6ICdNSVhFRCcsIGxhYmVsOiAnRGFpbHkgU2hpZnRzJyB9LFxuICAgIF07XG4gICAgY29uc3QgcGlsbFcgPSBjb21wYWN0ID8gMTEyIDogMTQwO1xuICAgIGNvbnN0IHBpbGxIID0gY29tcGFjdCA/IDM4IDogNDQ7XG4gICAgY29uc3QgcGlsbEdhcCA9IGNvbXBhY3QgPyAxMCA6IDE0O1xuICAgIGNvbnN0IHRvdGFsUGlsbFcgPSBtb2Rlcy5sZW5ndGggKiBwaWxsVyArIChtb2Rlcy5sZW5ndGggLSAxKSAqIHBpbGxHYXA7XG4gICAgbGV0IHB4ID0gY3ggLSB0b3RhbFBpbGxXIC8gMjtcblxuICAgIGZvciAoY29uc3QgbSBvZiBtb2Rlcykge1xuICAgICAgY29uc3Qgc2VsZWN0ZWQgPSB0aGlzLm1vZGUgPT09IG0ubW9kZTtcbiAgICAgIGNvbnN0IHI6IFJlY3QgPSB7IHg6IE1hdGgucm91bmQocHgpLCB5OiBNYXRoLnJvdW5kKHkpLCB3OiBwaWxsVywgaDogcGlsbEggfTtcbiAgICAgIHRoaXMuZHJhd1BpbGxCdXR0b24oXG4gICAgICAgIGN0eCxcbiAgICAgICAgcixcbiAgICAgICAgbS5sYWJlbCxcbiAgICAgICAgc2VsZWN0ZWQgPyAnIzFFMjQyQicgOiAnI0VGRThEQScsXG4gICAgICAgIHNlbGVjdGVkID8gJyNGQUY2RUUnIDogJyMyQzMzM0InLFxuICAgICAgICBjb21wYWN0ID8gMTMgOiAxNSxcbiAgICAgICAgc2VsZWN0ZWQgPyAnIzFFMjQyQicgOiAnI0NGQzNBRSdcbiAgICAgICk7XG4gICAgICB0aGlzLmJ1dHRvbnMucHVzaCh7IGlkOiBtLmlkLCByZWN0OiByLCBsYWJlbDogbS5sYWJlbCB9KTtcbiAgICAgIHB4ICs9IHBpbGxXICsgcGlsbEdhcDtcbiAgICB9XG5cbiAgICAvLyBQcmltYXJ5IFN0YXJ0IFNoaWZ0IENUQVxuICAgIHkgKz0gcGlsbEggKyAoY29tcGFjdCA/IDE4IDogMjgpO1xuICAgIGNvbnN0IHN0YXJ0VyA9IGNvbXBhY3QgPyAyMTAgOiAyNDY7XG4gICAgY29uc3Qgc3RhcnRIID0gY29tcGFjdCA/IDQ0IDogNTI7XG4gICAgY29uc3Qgc3RhcnRSZWN0OiBSZWN0ID0ge1xuICAgICAgeDogTWF0aC5yb3VuZChjeCAtIHN0YXJ0VyAvIDIpLFxuICAgICAgeTogTWF0aC5yb3VuZCh5KSxcbiAgICAgIHc6IHN0YXJ0VyxcbiAgICAgIGg6IHN0YXJ0SCxcbiAgICB9O1xuICAgIHRoaXMuZHJhd1BpbGxCdXR0b24oY3R4LCBzdGFydFJlY3QsICdTVEFSVCBTSElGVCcsICcjMUY4QTVCJywgJyNGQUY2RUUnLCBjb21wYWN0ID8gMTYgOiAxOSk7XG4gICAgdGhpcy5idXR0b25zLnB1c2goeyBpZDogJ3N0YXJ0X3NoaWZ0JywgcmVjdDogc3RhcnRSZWN0LCBsYWJlbDogJ1N0YXJ0IFNoaWZ0JyB9KTtcblxuICAgIC8vIEZvb3RlcjogRWRpdG9yIFJhbmsgJiBIaWdoIFNjb3JlXG4gICAgY29uc3QgcmFuayA9IGdldFJhbmtGb3JSZXB1dGF0aW9uKHRoaXMucmVwdXRhdGlvbik7XG4gICAgeSArPSBzdGFydEggKyAoY29tcGFjdCA/IDIyIDogMzQpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzYyNUI1MCc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDExIDogMTN9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgYFJBTks6ICR7cmFuay50aXRsZS50b1VwcGVyQ2FzZSgpfSAgXHUyMDIyICBCRVNUIFNDT1JFOiAke3RoaXMuc2F2ZS5oaWdoU2NvcmV9YCxcbiAgICAgIGN4LFxuICAgICAgeVxuICAgICk7XG5cbiAgICAvLyBBcHByb3ZlZCBzdGFtcCBhY2NlbnQgaW4gdG9wLXJpZ2h0IGNvcm5lciBvZiB0aXRsZSBjYXJkXG4gICAgaWYgKHRoaXMuaW1hZ2VzLnN0YW1wQXBwcm92ZWQgJiYgIWNvbXBhY3QpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjg1O1xuICAgICAgY3R4LnRyYW5zbGF0ZShjYXJkLnggKyBjYXJkLncgLSA1OCwgY2FyZC55ICsgNjIpO1xuICAgICAgY3R4LnJvdGF0ZSgwLjE4KTtcbiAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5pbWFnZXMuc3RhbXBBcHByb3ZlZCwgLTI4LCAtMjgsIDU2LCA1Nik7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIGN0eC5yZXN0b3JlKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCdWlsZFBoYXNlKGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMuaXNDb21wYWN0KCk7XG4gICAgY29uc3QgcyA9IHRoaXMuc2hlZXRSZWN0O1xuICAgIGNvbnN0IGVudHJ5ID0gdGhpcy5zaGlmdEVudHJpZXNbdGhpcy5jaXRhdGlvbkluZGV4XTtcbiAgICBpZiAoIWVudHJ5KSByZXR1cm47XG5cbiAgICB0aGlzLmRyYXdQYXBlckNhcmQoY3R4LCBzLCAxMiwgMjApO1xuXG4gICAgY29uc3QgaW5uZXJQYWQgPSBjb21wYWN0ID8gMTQgOiAyNjtcbiAgICBjb25zdCBoZWFkZXJIID0gY29tcGFjdCA/IDM0IDogNDY7XG4gICAgY29uc3QgZm9vdGVySCA9IGNvbXBhY3QgPyA0NCA6IDU2O1xuXG4gICAgLy8gU2hlZXQgaGVhZGVyIGJhclxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUUyNDJCJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTMgOiAxNn1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjb25zdCBoZWFkZXJZID0gcy55ICsgaGVhZGVySCAvIDIgKyAyO1xuICAgIGN0eC5maWxsVGV4dChcbiAgICAgIGAke3RoaXMuc3R5bGV9ICR7dGhpcy5zdHlsZSA9PT0gJ01MQScgPyAnOScgOiAnNyd9IFx1MjAyMiAke2VudHJ5LnNvdXJjZVR5cGUudG9VcHBlckNhc2UoKX0gICgke3RoaXMuY2l0YXRpb25JbmRleCArIDF9LyR7dGhpcy5zaGlmdEVudHJpZXMubGVuZ3RofSlgLFxuICAgICAgcy54ICsgaW5uZXJQYWQsXG4gICAgICBoZWFkZXJZXG4gICAgKTtcblxuICAgIC8vIEhpbnRzIHRvZ2dsZSBwaWxsIG9uIHJpZ2h0IG9mIGhlYWRlclxuICAgIGNvbnN0IGhpbnRXID0gY29tcGFjdCA/IDkyIDogMTA4O1xuICAgIGNvbnN0IGhpbnRIID0gY29tcGFjdCA/IDI2IDogMzA7XG4gICAgY29uc3QgaGludFJlY3Q6IFJlY3QgPSB7XG4gICAgICB4OiBNYXRoLnJvdW5kKHMueCArIHMudyAtIGlubmVyUGFkIC0gaGludFcpLFxuICAgICAgeTogTWF0aC5yb3VuZChoZWFkZXJZIC0gaGludEggLyAyKSxcbiAgICAgIHc6IGhpbnRXLFxuICAgICAgaDogaGludEgsXG4gICAgfTtcbiAgICB0aGlzLmRyYXdQaWxsQnV0dG9uKFxuICAgICAgY3R4LFxuICAgICAgaGludFJlY3QsXG4gICAgICB0aGlzLnNob3dIaW50cyA/ICdISU5UUzogT04nIDogJ0hJTlRTOiBPRkYnLFxuICAgICAgdGhpcy5zaG93SGludHMgPyAnI0U0RjJFQicgOiAnI0VGRThEQScsXG4gICAgICB0aGlzLnNob3dIaW50cyA/ICcjMTc2QjQ2JyA6ICcjNUY1ODREJyxcbiAgICAgIGNvbXBhY3QgPyAxMCA6IDExLFxuICAgICAgdGhpcy5zaG93SGludHMgPyAnIzhCQzVBOScgOiAnI0NGQzNBRSdcbiAgICApO1xuICAgIHRoaXMuYnV0dG9ucy5wdXNoKHsgaWQ6ICd0b2dnbGVfaGludHMnLCByZWN0OiBoaW50UmVjdCwgbGFiZWw6ICdUb2dnbGUgSGludHMnIH0pO1xuXG4gICAgLy8gSGFpcmxpbmUgZGl2aWRlciB1bmRlciBoZWFkZXJcbiAgICBjdHguZmlsbFN0eWxlID0gJyNFMkQ4QzcnO1xuICAgIGN0eC5maWxsUmVjdChzLnggKyBpbm5lclBhZCwgcy55ICsgaGVhZGVySCwgcy53IC0gaW5uZXJQYWQgKiAyLCAxLjUpO1xuXG4gICAgLy8gQ2l0YXRpb24gQXNzZW1ibHkgR3JpZCBTbG90cyArIEV4YWN0IFB1bmN0dWF0aW9uXG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMuc2xvdHMpIHtcbiAgICAgIGNvbnN0IHIgPSBzbG90LnJlY3Q7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSB0aGlzLmhvdmVyZWRTbG90SW5kZXggPT09IHNsb3QuaW5kZXg7XG4gICAgICBjb25zdCBoYXNFcnJvciA9IHNsb3QuZXJyb3JUaW1lciA+IDA7XG4gICAgICBjb25zdCBpc09jY3VwaWVkID0gdGhpcy5nZXRUaWxlSW5TbG90KHNsb3QuaW5kZXgpICE9PSB1bmRlZmluZWQ7XG5cbiAgICAgIC8vIFByZWZpeCBwdW5jdHVhdGlvblxuICAgICAgaWYgKHNsb3QucHJlZml4UHVuY3QpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMUUyNDJCJztcbiAgICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDIwIDogMjV9cHggXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZmA7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAncmlnaHQnO1xuICAgICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICAgIGN0eC5maWxsVGV4dChzbG90LnByZWZpeFB1bmN0LCByLnggLSA0LCByLnkgKyByLmggLyAyICsgMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNsb3QgZHJvcCBib3hcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHIueCwgci55LCByLncsIHIuaCwgOCk7XG4gICAgICBpZiAoc2xvdC52YWxpZGF0ZWQpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRThGNkVFJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxRjhBNUInO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIH0gZWxzZSBpZiAoaGFzRXJyb3IpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkNFQUU4JztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNDODNFMzcnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMi4yO1xuICAgICAgfSBlbHNlIGlmIChpc0hvdmVyZWQpIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRURGNkYxJztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxRjhBNUInO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0YzRUNFMCc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjQzJCNkEyJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDEuNTtcbiAgICAgICAgaWYgKCFpc09jY3VwaWVkKSBjdHguc2V0TGluZURhc2goWzUsIDRdKTtcbiAgICAgIH1cbiAgICAgIGN0eC5maWxsKCk7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgICAvLyBFbXB0eSBzbG90IHBsYWNlaG9sZGVyIGhpbnQgb3Igc2xvdCBudW1iZXJcbiAgICAgIGlmICghaXNPY2N1cGllZCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyM4MzdBNkInO1xuICAgICAgICBjdHguZm9udCA9IGAke3Nsb3QuaXRhbGljID8gJ2l0YWxpYyAnIDogJyd9NDAwICR7Y29tcGFjdCA/IDEyIDogMTR9cHggXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZmA7XG4gICAgICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjb25zdCBoaW50VGV4dCA9IHRoaXMuc2hvd0hpbnRzXG4gICAgICAgICAgPyBzbG90Lml0YWxpY1xuICAgICAgICAgICAgPyBgJHtzbG90LmxhYmVsfSAoaXRhbGljKWBcbiAgICAgICAgICAgIDogc2xvdC5sYWJlbFxuICAgICAgICAgIDogYFNsb3QgJHtzbG90LmluZGV4ICsgMX1gO1xuICAgICAgICBjdHguZmlsbFRleHQoaGludFRleHQsIHIueCArIHIudyAvIDIsIHIueSArIHIuaCAvIDIgKyAxKTtcbiAgICAgIH1cblxuICAgICAgLy8gU3VmZml4IHB1bmN0dWF0aW9uXG4gICAgICBpZiAoc2xvdC5zdWZmaXhQdW5jdCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyMxRTI0MkInO1xuICAgICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMjAgOiAyNX1weCBcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmYDtcbiAgICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgICAgICBjdHguZmlsbFRleHQoc2xvdC5zdWZmaXhQdW5jdCwgci54ICsgci53ICsgNCwgci55ICsgci5oIC8gMiArIDIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1YnRsZSB0cmF5IGRpdmlkZXIgbGFiZWxcbiAgICBjb25zdCB0cmF5RGl2aWRlclkgPVxuICAgICAgdGhpcy5zbG90cy5yZWR1Y2UoKG1heFksIHNsKSA9PiBNYXRoLm1heChtYXhZLCBzbC5yZWN0LnkgKyBzbC5yZWN0LmgpLCBzLnkgKyBoZWFkZXJIKSArXG4gICAgICAoY29tcGFjdCA/IDExIDogMTkpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0U1RENDQic7XG4gICAgY3R4LmZpbGxSZWN0KHMueCArIGlubmVyUGFkLCB0cmF5RGl2aWRlclksIHMudyAtIGlubmVyUGFkICogMiwgMSk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjRkFGNkVFJztcbiAgICBjdHguZmlsbFJlY3Qocy54ICsgcy53IC8gMiAtIDk2LCB0cmF5RGl2aWRlclkgLSA4LCAxOTIsIDE2KTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyM3QTcxNjMnO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMCA6IDExfXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KCdTQ1JBTUJMRUQgTUVUQURBVEEgVFJBWScsIHMueCArIHMudyAvIDIsIHRyYXlEaXZpZGVyWSk7XG5cbiAgICAvLyBEcmF3IG5vbi1kcmFnZ2VkIHRpbGVzIGZpcnN0LCB0aGVuIGRyYWdnZWQgdGlsZSBvbiB0b3BcbiAgICBmb3IgKGNvbnN0IHRpbGUgb2YgdGhpcy50aWxlcykge1xuICAgICAgaWYgKHRpbGUgIT09IHRoaXMuZHJhZ2dpbmdUaWxlKSB7XG4gICAgICAgIHRoaXMuZHJhd01ldGFkYXRhVGlsZShjdHgsIHRpbGUsIGZhbHNlLCBjb21wYWN0KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IGdyZWVuIHZhbGlkYXRpb24gdGlja3Mgb24gdmFsaWRhdGVkIHNsb3RzIChhYm92ZSBwbGFjZWQgdGlsZXMhKVxuICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLnNsb3RzKSB7XG4gICAgICBpZiAoc2xvdC52YWxpZGF0ZWQpIHtcbiAgICAgICAgdGhpcy5kcmF3R3JlZW5UaWNrQmFkZ2UoXG4gICAgICAgICAgY3R4LFxuICAgICAgICAgIHNsb3QucmVjdC54ICsgc2xvdC5yZWN0LncgLSA0LFxuICAgICAgICAgIHNsb3QucmVjdC55ICsgNCxcbiAgICAgICAgICBzbG90LnRpY2tQb3BcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBGb290ZXIgYmFyOiBmZWVkYmFjayBiYW5uZXIgKyBDbGVhciArIFZhbGlkYXRlICYgUHVibGlzaCBDVEFcbiAgICBjb25zdCBmb290ZXJZID0gcy55ICsgcy5oIC0gZm9vdGVySDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyNFMkQ4QzcnO1xuICAgIGN0eC5maWxsUmVjdChzLnggKyBpbm5lclBhZCwgZm9vdGVyWSwgcy53IC0gaW5uZXJQYWQgKiAyLCAxLjUpO1xuXG4gICAgY29uc3QgYnRuSCA9IGNvbXBhY3QgPyAzNCA6IDQwO1xuICAgIGNvbnN0IGJ0blkgPSBNYXRoLnJvdW5kKGZvb3RlclkgKyAoZm9vdGVySCAtIGJ0bkgpIC8gMik7XG4gICAgY29uc3QgdmFsVyA9IGNvbXBhY3QgPyAxNTYgOiAxOTg7XG4gICAgY29uc3QgY2xyVyA9IGNvbXBhY3QgPyA3NCA6IDg4O1xuICAgIGNvbnN0IHZhbFJlY3Q6IFJlY3QgPSB7XG4gICAgICB4OiBNYXRoLnJvdW5kKHMueCArIHMudyAtIGlubmVyUGFkIC0gdmFsVyksXG4gICAgICB5OiBidG5ZLFxuICAgICAgdzogdmFsVyxcbiAgICAgIGg6IGJ0bkgsXG4gICAgfTtcbiAgICBjb25zdCBjbHJSZWN0OiBSZWN0ID0ge1xuICAgICAgeDogdmFsUmVjdC54IC0gY2xyVyAtIDEwLFxuICAgICAgeTogYnRuWSxcbiAgICAgIHc6IGNsclcsXG4gICAgICBoOiBidG5ILFxuICAgIH07XG5cbiAgICBjb25zdCBhbGxGaWxsZWQgPSB0aGlzLmFyZUFsbFNsb3RzRmlsbGVkKCk7XG4gICAgdGhpcy5kcmF3UGlsbEJ1dHRvbihcbiAgICAgIGN0eCxcbiAgICAgIGNsclJlY3QsXG4gICAgICAnQ0xFQVInLFxuICAgICAgJyNFRkU4REEnLFxuICAgICAgJyM0RDQ2M0MnLFxuICAgICAgY29tcGFjdCA/IDEyIDogMTMsXG4gICAgICAnI0NGQzNBRSdcbiAgICApO1xuICAgIHRoaXMuYnV0dG9ucy5wdXNoKHsgaWQ6ICdjbGVhcl9zbG90cycsIHJlY3Q6IGNsclJlY3QsIGxhYmVsOiAnQ2xlYXInIH0pO1xuXG4gICAgdGhpcy5kcmF3UGlsbEJ1dHRvbihcbiAgICAgIGN0eCxcbiAgICAgIHZhbFJlY3QsXG4gICAgICBhbGxGaWxsZWQgPyAnUFVCTElTSCBcdTI3MTMnIDogJ1ZBTElEQVRFJyxcbiAgICAgIGFsbEZpbGxlZCA/ICcjMUY4QTVCJyA6ICcjN0Q4QTgyJyxcbiAgICAgICcjRkFGNkVFJyxcbiAgICAgIGNvbXBhY3QgPyAxMyA6IDE1XG4gICAgKTtcbiAgICB0aGlzLmJ1dHRvbnMucHVzaCh7IGlkOiAndmFsaWRhdGUnLCByZWN0OiB2YWxSZWN0LCBsYWJlbDogJ1ZhbGlkYXRlJyB9KTtcblxuICAgIC8vIExlZnQgb2YgZm9vdGVyOiBoZWxwZnVsIGNvbnRleHR1YWwgc3RhdHVzIG9yIGZlZWRiYWNrIGJhbm5lclxuICAgIGN0eC50ZXh0QWxpZ24gPSAnbGVmdCc7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGNvbnN0IG1zZ1ggPSBzLnggKyBpbm5lclBhZDtcbiAgICBjb25zdCBtc2dNYXhXID0gY2xyUmVjdC54IC0gbXNnWCAtIDEyO1xuICAgIGlmICh0aGlzLmZlZWRiYWNrQmFubmVyKSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gdGhpcy5mZWVkYmFja0Jhbm5lci5jb2xvcjtcbiAgICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMiA6IDE0fXB4IFwiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWZgO1xuICAgICAgY3R4LmZpbGxUZXh0KHRoaXMuZmVlZGJhY2tCYW5uZXIudGV4dCwgbXNnWCwgYnRuWSArIGJ0bkggLyAyLCBtc2dNYXhXKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjNkE2MjU2JztcbiAgICAgIGN0eC5mb250ID0gYDQwMCAke2NvbXBhY3QgPyAxMiA6IDE0fXB4IFwiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWZgO1xuICAgICAgY29uc3QgcHJvbXB0ID0gdGhpcy5zZWxlY3RlZFRpbGVJZFxuICAgICAgICA/ICdUYXAgYW55IG9wZW4gc2xvdCB0byBwbGFjZSB0aGUgc2VsZWN0ZWQgdGlsZS4nXG4gICAgICAgIDogYWxsRmlsbGVkXG4gICAgICAgID8gJ0FsbCBzbG90cyBmaWxsZWQhIENsaWNrIFBVQkxJU0ggdG8gdmVyaWZ5IHB1bmN0dWF0aW9uLidcbiAgICAgICAgOiAnRHJhZyBvciB0YXAgdGlsZXMgaW50byB0aGUgY2l0YXRpb24gc2xvdHMgYWJvdmUuJztcbiAgICAgIGN0eC5maWxsVGV4dChwcm9tcHQsIG1zZ1gsIGJ0blkgKyBidG5IIC8gMiwgbXNnTWF4Vyk7XG4gICAgfVxuXG4gICAgLy8gRHJhZ2dlZCB0aWxlIGFsd2F5cyByZW5kZXJzIGxhc3QgKG9uIHRvcClcbiAgICBpZiAodGhpcy5kcmFnZ2luZ1RpbGUpIHtcbiAgICAgIHRoaXMuZHJhd01ldGFkYXRhVGlsZShjdHgsIHRoaXMuZHJhZ2dpbmdUaWxlLCB0cnVlLCBjb21wYWN0KTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWV0YWRhdGFUaWxlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIHRpbGU6IFRpbGVJdGVtLFxuICAgIGlzRHJhZ2dpbmc6IGJvb2xlYW4sXG4gICAgY29tcGFjdDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBpc1NlbGVjdGVkID0gdGhpcy5zZWxlY3RlZFRpbGVJZCA9PT0gdGlsZS5pZDtcbiAgICBjb25zdCBzaGFrZVggPSB0aWxlLnNoYWtlVGltZXIgPiAwID8gTWF0aC5zaW4odGlsZS5zaGFrZVRpbWVyICogNDgpICogNSA6IDA7XG4gICAgY29uc3QgeCA9IHRpbGUueCArIHNoYWtlWDtcbiAgICBjb25zdCB5ID0gdGlsZS55IC0gKGlzRHJhZ2dpbmcgPyA0IDogMCk7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIGlmIChpc0RyYWdnaW5nKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyMCwgMTYsIDEyLCAwLjM2KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDE2O1xuICAgICAgY3R4LnNoYWRvd09mZnNldFkgPSA4O1xuICAgIH0gZWxzZSBpZiAoIXRpbGUubG9ja2VkKSB7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSAncmdiYSgyMCwgMTYsIDEyLCAwLjE2KSc7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDU7XG4gICAgICBjdHguc2hhZG93T2Zmc2V0WSA9IDI7XG4gICAgfVxuXG4gICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB4LCB5LCB0aWxlLncsIHRpbGUuaCwgNyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHRpbGUubG9ja2VkXG4gICAgICA/ICcjRUJGN0YwJ1xuICAgICAgOiBpc1NlbGVjdGVkXG4gICAgICA/ICcjRkZGOUU4J1xuICAgICAgOiAnI0ZGRkZGRic7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIHgsIHksIHRpbGUudywgdGlsZS5oLCA3KTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB0aWxlLmxvY2tlZFxuICAgICAgPyAnIzFGOEE1QidcbiAgICAgIDogaXNEcmFnZ2luZ1xuICAgICAgPyAnIzFGOEE1QidcbiAgICAgIDogaXNTZWxlY3RlZFxuICAgICAgPyAnI0M4OTIyRSdcbiAgICAgIDogJyNDRkM0QjInO1xuICAgIGN0eC5saW5lV2lkdGggPSBpc0RyYWdnaW5nIHx8IGlzU2VsZWN0ZWQgfHwgdGlsZS5sb2NrZWQgPyAyIDogMS4zO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIFRpbGUgdGV4dFxuICAgIGNvbnN0IGZvbnRTaXplID0gY29tcGFjdCA/IDEzLjUgOiAxNjtcbiAgICBjdHguZmlsbFN0eWxlID0gdGlsZS5sb2NrZWQgPyAnIzEzNTczOScgOiAnIzFFMjQyQic7XG4gICAgY3R4LmZvbnQgPSB0aWxlLm1vbm9cbiAgICAgID8gYDQwMCAke01hdGgubWF4KDExLCBmb250U2l6ZSAtIDIuNSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWBcbiAgICAgIDogYCR7dGlsZS5pdGFsaWMgPyAnaXRhbGljICcgOiAnJ300MDAgJHtmb250U2l6ZX1weCBcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCh0aWxlLnRleHQsIHggKyB0aWxlLncgLyAyLCB5ICsgdGlsZS5oIC8gMiArIDEsIHRpbGUudyAtIDE0KTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWF0Y2hQaGFzZShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLmlzQ29tcGFjdCgpO1xuICAgIGNvbnN0IHMgPSB0aGlzLnNoZWV0UmVjdDtcbiAgICBjb25zdCBjdXJyZW50USA9IHRoaXMubWF0Y2hPcmRlclt0aGlzLm1hdGNoSW5kZXhdO1xuXG4gICAgdGhpcy5kcmF3UGFwZXJDYXJkKGN0eCwgcywgMTIsIDIwKTtcblxuICAgIGNvbnN0IGlubmVyUGFkID0gY29tcGFjdCA/IDE0IDogMjg7XG4gICAgY29uc3QgaGVhZGVySCA9IGNvbXBhY3QgPyAzMCA6IDQyO1xuICAgIGNvbnN0IGV4Y2VycHRIID0gY29tcGFjdCA/IDY4IDogOTY7XG5cbiAgICBjdHguc2F2ZSgpO1xuICAgIC8vIFBoYXNlIDIgaGVhZGVyXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUY4QTVCJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTIgOiAxNX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2xlZnQnO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICBgUEhBU0UgMiBcdTIwMjIgTUFUQ0ggSU4tVEVYVCBDSVRBVElPTiAoJHtNYXRoLm1pbih0aGlzLm1hdGNoSW5kZXggKyAxLCB0aGlzLm1hdGNoT3JkZXIubGVuZ3RoKX0vJHt0aGlzLm1hdGNoT3JkZXIubGVuZ3RofSlgLFxuICAgICAgcy54ICsgaW5uZXJQYWQsXG4gICAgICBzLnkgKyBoZWFkZXJIIC8gMiArIDJcbiAgICApO1xuXG4gICAgLy8gTWFudXNjcmlwdCBFeGNlcnB0IEJveFxuICAgIGNvbnN0IGV4UmVjdDogUmVjdCA9IHtcbiAgICAgIHg6IHMueCArIGlubmVyUGFkLFxuICAgICAgeTogcy55ICsgaGVhZGVySCArIDYsXG4gICAgICB3OiBzLncgLSBpbm5lclBhZCAqIDIsXG4gICAgICBoOiBleGNlcnB0SCxcbiAgICB9O1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgZXhSZWN0LngsIGV4UmVjdC55LCBleFJlY3QudywgZXhSZWN0LmgsIDgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0YzRUNFMCc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0Q2QzlCNCc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNDtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICBpZiAoY3VycmVudFEpIHtcbiAgICAgIC8vIEV4Y2VycHQgc2VudGVuY2Ugd3JhcHBlZCBvbiBsZWZ0IG9mIGV4Y2VycHQgYm94XG4gICAgICBjb25zdCB0ZXh0TWF4VyA9IHRoaXMubWF0Y2hUYWdSZWN0LnggLSBleFJlY3QueCAtIDIyO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMkIzMTM4JztcbiAgICAgIGN0eC5mb250ID0gYDQwMCAke2NvbXBhY3QgPyAxMyA6IDE2fXB4IFwiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWZgO1xuICAgICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAndG9wJztcbiAgICAgIHRoaXMuZHJhd1dyYXBwZWRUZXh0KFxuICAgICAgICBjdHgsXG4gICAgICAgIGBcdTIwMUMke2N1cnJlbnRRLmV4Y2VycHR9XHUyMDFEYCxcbiAgICAgICAgZXhSZWN0LnggKyAxNCxcbiAgICAgICAgZXhSZWN0LnkgKyAoY29tcGFjdCA/IDEwIDogMTYpLFxuICAgICAgICB0ZXh0TWF4VyxcbiAgICAgICAgY29tcGFjdCA/IDE4IDogMjNcbiAgICAgICk7XG5cbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzZENjU1OSc7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTAgOiAxMX1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICAgIGN0eC5maWxsVGV4dChcbiAgICAgICAgJ0RSQUcgVEFHIE9SIFRBUCBUSEUgTUFUQ0hJTkcgRU5UUlkgQkVMT1cnLFxuICAgICAgICBleFJlY3QueCArIDE0LFxuICAgICAgICBleFJlY3QueSArIGV4UmVjdC5oIC0gKGNvbXBhY3QgPyAxNiA6IDIwKVxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBBbHBoYWJldGljYWwgV29ya3MgQ2l0ZWQgLyBSZWZlcmVuY2VzIHRpdGxlXG4gICAgY29uc3QgYmliSGVhZGVyWSA9IGV4UmVjdC55ICsgZXhSZWN0LmggKyAoY29tcGFjdCA/IDE0IDogMjQpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFFMjQyQic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDE1IDogMTl9cHggXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZmA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICB0aGlzLnN0eWxlID09PSAnTUxBJyA/ICdXb3JrcyBDaXRlZCAoQWxwaGFiZXRpY2FsKScgOiAnUmVmZXJlbmNlcyAoQWxwaGFiZXRpY2FsKScsXG4gICAgICBzLnggKyBzLncgLyAyLFxuICAgICAgYmliSGVhZGVyWVxuICAgICk7XG5cbiAgICAvLyBCaWJsaW9ncmFwaHkgcm93c1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5tYXRjaFJvd3MubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IHJvdyA9IHRoaXMubWF0Y2hSb3dzW2ldO1xuICAgICAgY29uc3QgciA9IHJvdy5yZWN0O1xuICAgICAgY29uc3QgaXNIb3ZlcmVkID0gdGhpcy5ob3ZlcmVkTWF0Y2hJZHggPT09IGkgJiYgIXJvdy5tYXRjaGVkO1xuICAgICAgY29uc3Qgc2hha2VYID0gcm93LmVycm9yVGltZXIgPiAwID8gTWF0aC5zaW4ocm93LmVycm9yVGltZXIgKiA0NCkgKiA1IDogMDtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIHRoaXMucm91bmRSZWN0KGN0eCwgci54ICsgc2hha2VYLCByLnksIHIudywgci5oLCA4KTtcbiAgICAgIGlmIChyb3cubWF0Y2hlZCkge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNFOEY2RUUnO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFGOEE1Qic7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgfSBlbHNlIGlmIChyb3cuZXJyb3JUaW1lciA+IDApIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRkNFQUU4JztcbiAgICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyNDODNFMzcnO1xuICAgICAgICBjdHgubGluZVdpZHRoID0gMjtcbiAgICAgIH0gZWxzZSBpZiAoaXNIb3ZlcmVkKSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI0YwRjhGMyc7XG4gICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjMUY4QTVCJztcbiAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNGRkZGRkYnO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0Q3Q0NCOSc7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjM7XG4gICAgICB9XG4gICAgICBjdHguZmlsbCgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICAvLyBSZW5kZXIgcmljaCBtaXhlZC1zdHlsZSBiaWJsaW9ncmFwaHkgZW50cnkgd2l0aCBoYW5naW5nIGluZGVudCBmZWVsXG4gICAgICBjb25zdCBzZWdzID0gZm9ybWF0RW50cnlQbGFpblNlZ21lbnRzKHJvdy5lbnRyeSk7XG4gICAgICB0aGlzLmRyYXdSaWNoQ2l0YXRpb25MaW5lKFxuICAgICAgICBjdHgsXG4gICAgICAgIHNlZ3MsXG4gICAgICAgIHIueCArIHNoYWtlWCArIDE2LFxuICAgICAgICByLnkgKyByLmggLyAyLFxuICAgICAgICByLncgLSAocm93Lm1hdGNoZWQgPyA1NiA6IDI4KSxcbiAgICAgICAgY29tcGFjdCA/IDEzIDogMTZcbiAgICAgICk7XG5cbiAgICAgIGlmIChyb3cubWF0Y2hlZCkge1xuICAgICAgICB0aGlzLmRyYXdHcmVlblRpY2tCYWRnZShjdHgsIHIueCArIHIudyAtIDIyLCByLnkgKyByLmggLyAyLCByb3cudGlja1BvcCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIFJlbmRlciBkcmFnZ2FibGUgSW4tVGV4dCBQYXJlbnRoZXRpY2FsIFRhZyBQaWxsIChvbiB0b3Agb2YgZXZlcnl0aGluZylcbiAgICBpZiAoY3VycmVudFEgJiYgdGhpcy5tYXRjaENsZWFyRGVsYXkgPD0gMCkge1xuICAgICAgY29uc3QgdHggPSB0aGlzLmRyYWdnaW5nTWF0Y2hUYWcgPyB0aGlzLm1hdGNoVGFnRHJhZ1ggOiB0aGlzLm1hdGNoVGFnUmVjdC54O1xuICAgICAgY29uc3QgdHkgPSB0aGlzLmRyYWdnaW5nTWF0Y2hUYWcgPyB0aGlzLm1hdGNoVGFnRHJhZ1kgOiB0aGlzLm1hdGNoVGFnUmVjdC55O1xuICAgICAgY29uc3QgdHcgPSB0aGlzLm1hdGNoVGFnUmVjdC53O1xuICAgICAgY29uc3QgdGggPSB0aGlzLm1hdGNoVGFnUmVjdC5oO1xuXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gJ3JnYmEoMjAsIDE2LCAxMiwgMC4yOCknO1xuICAgICAgY3R4LnNoYWRvd0JsdXIgPSB0aGlzLmRyYWdnaW5nTWF0Y2hUYWcgPyAxNiA6IDY7XG4gICAgICBjdHguc2hhZG93T2Zmc2V0WSA9IHRoaXMuZHJhZ2dpbmdNYXRjaFRhZyA/IDggOiAzO1xuICAgICAgdGhpcy5yb3VuZFJlY3QoY3R4LCB0eCwgdHksIHR3LCB0aCwgOCk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMxRTI0MkInO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjQzg5MjJFJztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNGQUY2RUUnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDE0IDogMTZ9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguZmlsbFRleHQoY3VycmVudFEuaW5UZXh0VGFnLCB0eCArIHR3IC8gMiwgdHkgKyB0aCAvIDIgKyAxKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1JpY2hDaXRhdGlvbkxpbmUoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgc2VnczogQXJyYXk8eyB0ZXh0OiBzdHJpbmc7IGl0YWxpYz86IGJvb2xlYW47IG1vbm8/OiBib29sZWFuIH0+LFxuICAgIHg6IG51bWJlcixcbiAgICBjZW50ZXJZOiBudW1iZXIsXG4gICAgbWF4VzogbnVtYmVyLFxuICAgIGZvbnRTaXplOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgLy8gTWVhc3VyZSB0b3RhbCB3aWR0aDsgc2NhbGUgZm9udCBzbGlnaHRseSBpZiBuZWVkZWQgdG8ga2VlcCAxIGNyaXNwIHJlYWRhYmxlIGxpbmVcbiAgICBjb25zdCBtZWFzdXJlVG90YWwgPSAoZnM6IG51bWJlcikgPT4ge1xuICAgICAgbGV0IHRvdGFsID0gMDtcbiAgICAgIGZvciAoY29uc3Qgc2VnIG9mIHNlZ3MpIHtcbiAgICAgICAgY3R4LmZvbnQgPSBzZWcubW9ub1xuICAgICAgICAgID8gYDQwMCAke01hdGgubWF4KDEwLCBmcyAtIDIuNSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWBcbiAgICAgICAgICA6IGAke3NlZy5pdGFsaWMgPyAnaXRhbGljICcgOiAnJ300MDAgJHtmc31weCBcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmYDtcbiAgICAgICAgdG90YWwgKz0gY3R4Lm1lYXN1cmVUZXh0KHNlZy50ZXh0KS53aWR0aDtcbiAgICAgIH1cbiAgICAgIHJldHVybiB0b3RhbDtcbiAgICB9O1xuXG4gICAgbGV0IGZzID0gZm9udFNpemU7XG4gICAgbGV0IHRvdGFsVyA9IG1lYXN1cmVUb3RhbChmcyk7XG4gICAgaWYgKHRvdGFsVyA+IG1heFcpIHtcbiAgICAgIGZzID0gTWF0aC5tYXgoMTEsIE1hdGguZmxvb3IoZnMgKiAobWF4VyAvIHRvdGFsVykgKiAwLjk4KSk7XG4gICAgfVxuXG4gICAgY3R4LnRleHRBbGlnbiA9ICdsZWZ0JztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgbGV0IGN4ID0geDtcbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBzZWdzKSB7XG4gICAgICBjdHguZm9udCA9IHNlZy5tb25vXG4gICAgICAgID8gYDQwMCAke01hdGgubWF4KDEwLCBmcyAtIDIuNSl9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWBcbiAgICAgICAgOiBgJHtzZWcuaXRhbGljID8gJ2l0YWxpYyAnIDogJyd9NDAwICR7ZnN9cHggXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZmA7XG4gICAgICBjdHguZmlsbFN0eWxlID0gc2VnLm1vbm8gPyAnIzNCNTg2QicgOiAnIzFFMjQyQic7XG4gICAgICBjdHguZmlsbFRleHQoc2VnLnRleHQsIGN4LCBjZW50ZXJZICsgMSk7XG4gICAgICBjeCArPSBjdHgubWVhc3VyZVRleHQoc2VnLnRleHQpLndpZHRoO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1NoaWZ0Q29tcGxldGVPdmVybGF5KGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEKTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMuaXNDb21wYWN0KCk7XG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbig1NDAsIHRoaXMud2lkdGggLSAzNik7XG4gICAgY29uc3QgY2FyZEggPSBNYXRoLm1pbihjb21wYWN0ID8gMzAwIDogMzkwLCB0aGlzLmhlaWdodCAtIDY0KTtcbiAgICBjb25zdCBjYXJkOiBSZWN0ID0ge1xuICAgICAgeDogTWF0aC5yb3VuZCgodGhpcy53aWR0aCAtIGNhcmRXKSAvIDIpLFxuICAgICAgeTogTWF0aC5yb3VuZCgodGhpcy5oZWlnaHQgLSBjYXJkSCkgLyAyKSArIDEyLFxuICAgICAgdzogY2FyZFcsXG4gICAgICBoOiBjYXJkSCxcbiAgICB9O1xuXG4gICAgdGhpcy5kcmF3UGFwZXJDYXJkKGN0eCwgY2FyZCwgMTQsIDI0KTtcbiAgICBjb25zdCBjeCA9IGNhcmQueCArIGNhcmQudyAvIDI7XG4gICAgbGV0IHkgPSBjYXJkLnkgKyAoY29tcGFjdCA/IDMwIDogNDQpO1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxRjhBNUInO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxMiA6IDE0fXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC50ZXh0QWxpZ24gPSAnY2VudGVyJztcbiAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgY3R4LmZpbGxUZXh0KGBTSElGVCAke3RoaXMuc2hpZnR9IFBVQkxJU0hFRCBcdTIwMjIgJHt0aGlzLnN0eWxlfWAsIGN4LCB5KTtcblxuICAgIHkgKz0gY29tcGFjdCA/IDMwIDogNDA7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMUUyNDJCJztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMjggOiAzOH1weCBcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmYDtcbiAgICBjdHguZmlsbFRleHQoJ0VkaXRpb24gQXBwcm92ZWQhJywgY3gsIHkpO1xuXG4gICAgaWYgKHRoaXMubWlsZXN0b25lVW5sb2NrZWQpIHtcbiAgICAgIHkgKz0gY29tcGFjdCA/IDI2IDogMzQ7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNDODkyMkUnO1xuICAgICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDEyIDogMTR9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHguZmlsbFRleHQoYFx1MjYwNSBQUk9NT1RFRCBUTyAke3RoaXMubWlsZXN0b25lVW5sb2NrZWQudG9VcHBlckNhc2UoKX0hYCwgY3gsIHkpO1xuICAgIH1cblxuICAgIC8vIFN0YXRzIGdyaWRcbiAgICB5ICs9IGNvbXBhY3QgPyAzMCA6IDQ0O1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzNBNDE0OSc7XG4gICAgY3R4LmZvbnQgPSBgNDAwICR7Y29tcGFjdCA/IDE0IDogMTd9cHggXCJTcGVjdHJhbFwiLCBHZW9yZ2lhLCBzZXJpZmA7XG4gICAgY3R4LmZpbGxUZXh0KFxuICAgICAgYENpdGF0aW9uczogJHt0aGlzLnNoaWZ0UHVibGlzaGVkfSAgIFx1MjAyMiAgIEluLVRleHQgTWF0Y2hlczogJHt0aGlzLnNoaWZ0TWF0Y2hlc0RvbmV9ICAgXHUyMDIyICAgRHJhZnRzOiAke3RoaXMuc2hpZnRFcnJvcnN9YCxcbiAgICAgIGN4LFxuICAgICAgeVxuICAgICk7XG5cbiAgICB5ICs9IGNvbXBhY3QgPyAyNCA6IDMyO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFFMjQyQic7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Y29tcGFjdCA/IDE1IDogMTh9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LmZpbGxUZXh0KGBUT1RBTCBTQ09SRTogJHt0aGlzLnNjb3JlfSAgIFx1MjAyMiAgIFJFUCArJHt0aGlzLnNoaWZ0UmVwR2FpbmVkfWAsIGN4LCB5KTtcblxuICAgIC8vIFJlcHV0YXRpb24gcHJvZ3Jlc3MgYmFyXG4gICAgY29uc3QgcmFuayA9IGdldFJhbmtGb3JSZXB1dGF0aW9uKHRoaXMucmVwdXRhdGlvbik7XG4gICAgY29uc3QgbmV4dFJhbmsgPSBnZXROZXh0UmFuayh0aGlzLnJlcHV0YXRpb24pO1xuICAgIHkgKz0gY29tcGFjdCA/IDI2IDogMzY7XG4gICAgY29uc3QgYmFyVyA9IGNhcmQudyAtIDg0O1xuICAgIGNvbnN0IGJhckggPSAxMjtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gYmFyVyAvIDIsIHksIGJhclcsIGJhckgsIDYpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnI0U1RENDQic7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjb25zdCBmcmFjID0gbmV4dFJhbmtcbiAgICAgID8gY2xhbXAoXG4gICAgICAgICAgKHRoaXMucmVwdXRhdGlvbiAtIHJhbmsubWluUmVwdXRhdGlvbikgL1xuICAgICAgICAgICAgTWF0aC5tYXgoMSwgbmV4dFJhbmsubWluUmVwdXRhdGlvbiAtIHJhbmsubWluUmVwdXRhdGlvbiksXG4gICAgICAgICAgMCxcbiAgICAgICAgICAxXG4gICAgICAgIClcbiAgICAgIDogMTtcbiAgICB0aGlzLnJvdW5kUmVjdChjdHgsIGN4IC0gYmFyVyAvIDIsIHksIE1hdGgubWF4KDEyLCBiYXJXICogZnJhYyksIGJhckgsIDYpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFGOEE1Qic7XG4gICAgY3R4LmZpbGwoKTtcblxuICAgIHkgKz0gMjQ7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNkE2MjU2JztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTEgOiAxMn1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHguZmlsbFRleHQoXG4gICAgICBuZXh0UmFua1xuICAgICAgICA/IGAke3JhbmsudGl0bGV9IFx1MjE5MiAke25leHRSYW5rLnRpdGxlfSAoJHt0aGlzLnJlcHV0YXRpb259LyR7bmV4dFJhbmsubWluUmVwdXRhdGlvbn0gUkVQKWBcbiAgICAgICAgOiBgJHtyYW5rLnRpdGxlfSAoTUFYIFJBTkspYCxcbiAgICAgIGN4LFxuICAgICAgeVxuICAgICk7XG5cbiAgICAvLyBOZXh0IFNoaWZ0IENUQVxuICAgIGNvbnN0IGJ0blcgPSBjb21wYWN0ID8gMTg2IDogMjIwO1xuICAgIGNvbnN0IGJ0bkggPSBjb21wYWN0ID8gNDIgOiA0ODtcbiAgICBjb25zdCBuZXh0UmVjdDogUmVjdCA9IHtcbiAgICAgIHg6IE1hdGgucm91bmQoY3ggLSBidG5XIC8gMiksXG4gICAgICB5OiBNYXRoLnJvdW5kKGNhcmQueSArIGNhcmQuaCAtIGJ0bkggLSAoY29tcGFjdCA/IDE4IDogMjYpKSxcbiAgICAgIHc6IGJ0blcsXG4gICAgICBoOiBidG5ILFxuICAgIH07XG4gICAgdGhpcy5kcmF3UGlsbEJ1dHRvbihjdHgsIG5leHRSZWN0LCBgTkVYVCBTSElGVCAoJHt0aGlzLnNoaWZ0ICsgMX0pYCwgJyMxRjhBNUInLCAnI0ZBRjZFRScsIGNvbXBhY3QgPyAxNCA6IDE2KTtcbiAgICB0aGlzLmJ1dHRvbnMucHVzaCh7IGlkOiAnbmV4dF9zaGlmdCcsIHJlY3Q6IG5leHRSZWN0LCBsYWJlbDogJ05leHQgU2hpZnQnIH0pO1xuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dhbWVPdmVyT3ZlcmxheShjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLmlzQ29tcGFjdCgpO1xuICAgIGNvbnN0IGNhcmRXID0gTWF0aC5taW4oNTAwLCB0aGlzLndpZHRoIC0gMzYpO1xuICAgIGNvbnN0IGNhcmRIID0gTWF0aC5taW4oY29tcGFjdCA/IDI2NSA6IDM0MCwgdGhpcy5oZWlnaHQgLSA2NCk7XG4gICAgY29uc3QgY2FyZDogUmVjdCA9IHtcbiAgICAgIHg6IE1hdGgucm91bmQoKHRoaXMud2lkdGggLSBjYXJkVykgLyAyKSxcbiAgICAgIHk6IE1hdGgucm91bmQoKHRoaXMuaGVpZ2h0IC0gY2FyZEgpIC8gMikgKyAxMixcbiAgICAgIHc6IGNhcmRXLFxuICAgICAgaDogY2FyZEgsXG4gICAgfTtcblxuICAgIHRoaXMuZHJhd1BhcGVyQ2FyZChjdHgsIGNhcmQsIDE0LCAyNCk7XG4gICAgY29uc3QgY3ggPSBjYXJkLnggKyBjYXJkLncgLyAyO1xuICAgIGxldCB5ID0gY2FyZC55ICsgKGNvbXBhY3QgPyAzMiA6IDQ4KTtcblxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjQzgzRTM3JztcbiAgICBjdHguZm9udCA9IGA3MDAgJHtjb21wYWN0ID8gMTIgOiAxNH1weCBcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlYDtcbiAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgY3R4LnRleHRCYXNlbGluZSA9ICdtaWRkbGUnO1xuICAgIGN0eC5maWxsVGV4dCgnUFJFU1MgREVBRExJTkUgTUlTU0VEJywgY3gsIHkpO1xuXG4gICAgeSArPSBjb21wYWN0ID8gMzIgOiA0NDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxRTI0MkInO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAyOCA6IDM4fXB4IFwiU3BlY3RyYWxcIiwgR2VvcmdpYSwgc2VyaWZgO1xuICAgIGN0eC5maWxsVGV4dCgnU2hpZnQgT3ZlcicsIGN4LCB5KTtcblxuICAgIHkgKz0gY29tcGFjdCA/IDI2IDogMzY7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjNTc0RTQ1JztcbiAgICBjdHguZm9udCA9IGA0MDAgJHtjb21wYWN0ID8gMTQgOiAxN31weCBcIlNwZWN0cmFsXCIsIEdlb3JnaWEsIHNlcmlmYDtcbiAgICBjdHguZmlsbFRleHQodGhpcy5nYW1lT3ZlclJlYXNvbiwgY3gsIHkpO1xuXG4gICAgeSArPSBjb21wYWN0ID8gMjggOiA0MDtcbiAgICBjdHguZmlsbFN0eWxlID0gJyMxRTI0MkInO1xuICAgIGN0eC5mb250ID0gYDcwMCAke2NvbXBhY3QgPyAxNSA6IDE4fXB4IFwiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2VgO1xuICAgIGN0eC5maWxsVGV4dChgRklOQUwgU0NPUkU6ICR7dGhpcy5zY29yZX0gIFx1MjAyMiAgQkVTVDogJHt0aGlzLnNhdmUuaGlnaFNjb3JlfWAsIGN4LCB5KTtcblxuICAgIGNvbnN0IGJ0bkggPSBjb21wYWN0ID8gNDIgOiA0ODtcbiAgICBjb25zdCBidG5ZID0gTWF0aC5yb3VuZChjYXJkLnkgKyBjYXJkLmggLSBidG5IIC0gKGNvbXBhY3QgPyAxOCA6IDI2KSk7XG4gICAgY29uc3QgcmV0cnlSZWN0OiBSZWN0ID0geyB4OiBNYXRoLnJvdW5kKGN4IC0gMTc4KSwgeTogYnRuWSwgdzogMTcwLCBoOiBidG5IIH07XG4gICAgY29uc3QgbWVudVJlY3Q6IFJlY3QgPSB7IHg6IE1hdGgucm91bmQoY3ggKyA4KSwgeTogYnRuWSwgdzogMTcwLCBoOiBidG5IIH07XG5cbiAgICB0aGlzLmRyYXdQaWxsQnV0dG9uKGN0eCwgcmV0cnlSZWN0LCAnUkVUUlkgU0hJRlQnLCAnIzFGOEE1QicsICcjRkFGNkVFJywgY29tcGFjdCA/IDE0IDogMTUpO1xuICAgIHRoaXMuYnV0dG9ucy5wdXNoKHsgaWQ6ICdyZXRyeV9zaGlmdCcsIHJlY3Q6IHJldHJ5UmVjdCwgbGFiZWw6ICdSZXRyeSBTaGlmdCcgfSk7XG5cbiAgICB0aGlzLmRyYXdQaWxsQnV0dG9uKGN0eCwgbWVudVJlY3QsICdUSVRMRSBERVNLJywgJyNFRkU4REEnLCAnIzJDMzMzQicsIGNvbXBhY3QgPyAxNCA6IDE1LCAnI0NGQzNBRScpO1xuICAgIHRoaXMuYnV0dG9ucy5wdXNoKHsgaWQ6ICdiYWNrX3RpdGxlJywgcmVjdDogbWVudVJlY3QsIGxhYmVsOiAnVGl0bGUgRGVzaycgfSk7XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RWZmZWN0cyhjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCk6IHZvaWQge1xuICAgIC8vIENydW1wbGVkIHBhcGVyIGJhbGxzIGZseWluZyB0byBEcmFmdCBQaWxlXG4gICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY3J1bXBsZXMpIHtcbiAgICAgIGNvbnN0IHUgPSBjbGFtcChjLnQgLyBjLmR1cmF0aW9uLCAwLCAxKTtcbiAgICAgIGNvbnN0IHggPSBjLnN0YXJ0WCArIChjLnRhcmdldFggLSBjLnN0YXJ0WCkgKiB1O1xuICAgICAgY29uc3QgYXJjID0gTWF0aC5zaW4odSAqIE1hdGguUEkpICogMTEwO1xuICAgICAgY29uc3QgeSA9IGMuc3RhcnRZICsgKGMudGFyZ2V0WSAtIGMuc3RhcnRZKSAqIHUgLSBhcmM7XG4gICAgICBjb25zdCBzaXplID0gNDQgKiAoMSAtIHUgKiAwLjI1KTtcblxuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC50cmFuc2xhdGUoeCwgeSk7XG4gICAgICBjdHgucm90YXRlKGMucm90KTtcbiAgICAgIGlmICh0aGlzLmltYWdlcy5jcnVtcGxlZFBhcGVyKSB7XG4gICAgICAgIGN0eC5kcmF3SW1hZ2UodGhpcy5pbWFnZXMuY3J1bXBsZWRQYXBlciwgLXNpemUgLyAyLCAtc2l6ZSAvIDIsIHNpemUsIHNpemUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjRUZFOERBJztcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDAsIDAsIHNpemUgLyAyLCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICB9XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEFwcHJvdmVkIHN0YW1wIHNsYW1cbiAgICBpZiAodGhpcy5zdGFtcEVmZmVjdCAmJiB0aGlzLmltYWdlcy5zdGFtcEFwcHJvdmVkKSB7XG4gICAgICBjb25zdCB1ID0gY2xhbXAodGhpcy5zdGFtcEVmZmVjdC50IC8gdGhpcy5zdGFtcEVmZmVjdC5kdXJhdGlvbiwgMCwgMSk7XG4gICAgICBjb25zdCBzY2FsZSA9IHUgPCAwLjIgPyAxLjcgLSAodSAvIDAuMikgKiAwLjcgOiAxLjA7XG4gICAgICBjb25zdCBhbHBoYSA9IHUgPiAwLjcgPyAxIC0gKHUgLSAwLjcpIC8gMC4zIDogMC45MjtcbiAgICAgIGNvbnN0IHNpemUgPSAxMTIgKiBzY2FsZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBjbGFtcChhbHBoYSwgMCwgMSk7XG4gICAgICBjdHgudHJhbnNsYXRlKHRoaXMuc3RhbXBFZmZlY3QueCwgdGhpcy5zdGFtcEVmZmVjdC55KTtcbiAgICAgIGN0eC5yb3RhdGUoLTAuMTQpO1xuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmltYWdlcy5zdGFtcEFwcHJvdmVkLCAtc2l6ZSAvIDIsIC1zaXplIC8gMiwgc2l6ZSwgc2l6ZSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIEluayBidXJzdCBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBjbGFtcChhbHBoYSwgMCwgMSk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMocC54LCBwLnksIHAuciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gRmxvYXRpbmcgc2NvcmUgLyBwZW5hbHR5IHBvcHVwc1xuICAgIGZvciAoY29uc3QgZiBvZiB0aGlzLmZsb2F0aW5nVGV4dHMpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIGYubGlmZSAvIGYubWF4TGlmZTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBjbGFtcChhbHBoYSwgMCwgMSk7XG4gICAgICBjdHguZm9udCA9IGA3MDAgJHtmLnNpemV9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgICBjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgICBjdHgudGV4dEJhc2VsaW5lID0gJ21pZGRsZSc7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSAncmdiYSgyNTAsIDI0NiwgMjM4LCAwLjkyKSc7XG4gICAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICAgIGN0eC5zdHJva2VUZXh0KGYudGV4dCwgZi54LCBmLnkpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGYuY29sb3I7XG4gICAgICBjdHguZmlsbFRleHQoZi50ZXh0LCBmLngsIGYueSk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dyZWVuVGlja0JhZGdlKFxuICAgIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBwb3A6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBzY2FsZSA9IHBvcCA8IDAuNyA/IChwb3AgLyAwLjcpICogMS4xNSA6IDEuMTUgLSAoKHBvcCAtIDAuNykgLyAwLjMpICogMC4xNTtcbiAgICBjb25zdCByID0gMTEgKiBNYXRoLm1heCgwLjEsIHNjYWxlKTtcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5maWxsU3R5bGUgPSAnIzFGOEE1Qic7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5hcmMoY3gsIGN5LCByLCAwLCBNYXRoLlBJICogMik7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSAnI0ZBRjZFRSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDIuMjtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhjeCAtIHIgKiAwLjQyLCBjeSArIHIgKiAwLjA0KTtcbiAgICBjdHgubGluZVRvKGN4IC0gciAqIDAuMSwgY3kgKyByICogMC4zOCk7XG4gICAgY3R4LmxpbmVUbyhjeCArIHIgKiAwLjQ2LCBjeSAtIHIgKiAwLjMyKTtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BpbGxCdXR0b24oXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgcjogUmVjdCxcbiAgICBsYWJlbDogc3RyaW5nLFxuICAgIGJnOiBzdHJpbmcsXG4gICAgZmc6IHN0cmluZyxcbiAgICBmb250U2l6ZTogbnVtYmVyLFxuICAgIGJvcmRlcj86IHN0cmluZ1xuICApOiB2b2lkIHtcbiAgICBjdHguc2F2ZSgpO1xuICAgIHRoaXMucm91bmRSZWN0KGN0eCwgci54LCByLnksIHIudywgci5oLCA4KTtcbiAgICBjdHguZmlsbFN0eWxlID0gYmc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBpZiAoYm9yZGVyKSB7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBib3JkZXI7XG4gICAgICBjdHgubGluZVdpZHRoID0gMS41O1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHguZmlsbFN0eWxlID0gZmc7XG4gICAgY3R4LmZvbnQgPSBgNzAwICR7Zm9udFNpemV9cHggXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZWA7XG4gICAgY3R4LnRleHRBbGlnbiA9ICdjZW50ZXInO1xuICAgIGN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBjdHguZmlsbFRleHQobGFiZWwsIHIueCArIHIudyAvIDIsIHIueSArIHIuaCAvIDIgKyAxKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V3JhcHBlZFRleHQoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgbWF4VzogbnVtYmVyLFxuICAgIGxpbmVIOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgd29yZHMgPSB0ZXh0LnNwbGl0KCcgJyk7XG4gICAgbGV0IGxpbmUgPSAnJztcbiAgICBsZXQgY3VyWSA9IHk7XG4gICAgZm9yIChjb25zdCB3IG9mIHdvcmRzKSB7XG4gICAgICBjb25zdCB0ZXN0ID0gbGluZSA/IGAke2xpbmV9ICR7d31gIDogdztcbiAgICAgIGlmIChjdHgubWVhc3VyZVRleHQodGVzdCkud2lkdGggPiBtYXhXICYmIGxpbmUpIHtcbiAgICAgICAgY3R4LmZpbGxUZXh0KGxpbmUsIHgsIGN1clkpO1xuICAgICAgICBsaW5lID0gdztcbiAgICAgICAgY3VyWSArPSBsaW5lSDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGxpbmUgPSB0ZXN0O1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAobGluZSkgY3R4LmZpbGxUZXh0KGxpbmUsIHgsIGN1clkpO1xuICB9XG5cbiAgcHJpdmF0ZSByb3VuZFJlY3QoXG4gICAgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIHI6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCByYWQgPSBNYXRoLm1pbihyLCB3IC8gMiwgaCAvIDIpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKHggKyByYWQsIHkpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSwgeCArIHcsIHkgKyBoLCByYWQpO1xuICAgIGN0eC5hcmNUbyh4ICsgdywgeSArIGgsIHgsIHkgKyBoLCByYWQpO1xuICAgIGN0eC5hcmNUbyh4LCB5ICsgaCwgeCwgeSwgcmFkKTtcbiAgICBjdHguYXJjVG8oeCwgeSwgeCArIHcsIHksIHJhZCk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZEFsbEltYWdlcywgU291bmRCYW5rIH0gZnJvbSAnLi9hc3NldHMnO1xuaW1wb3J0IHsgRGVza0dhbWUgfSBmcm9tICcuL2dhbWUvRGVza0dhbWUnO1xuaW1wb3J0IHsgbG9hZFBsYXllclNhdmUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUgeyBHYW1lTW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbiAgaWYgKCFjYW52YXMpIHtcbiAgICB0aHJvdyBuZXcgRXJyb3IoJ01pc3NpbmcgI2dhbWUtY2FudmFzIGVsZW1lbnQnKTtcbiAgfVxuXG4gIGNvbnN0IHNvdW5kcyA9IG5ldyBTb3VuZEJhbmsoKTtcbiAgY29uc3QgW2ltYWdlcywgc2F2ZV0gPSBhd2FpdCBQcm9taXNlLmFsbChbXG4gICAgbG9hZEFsbEltYWdlcygpLFxuICAgIGxvYWRQbGF5ZXJTYXZlKCksXG4gICAgc291bmRzLnByZWxvYWQoKSxcbiAgICBkb2N1bWVudC5mb250cyA/IGRvY3VtZW50LmZvbnRzLnJlYWR5IDogUHJvbWlzZS5yZXNvbHZlKCksXG4gIF0pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgRGVza0dhbWUoY2FudmFzLCBpbWFnZXMsIHNvdW5kcywgc2F2ZSk7XG5cbiAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gZ2FtZS5nZXRTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcCA9IDEgLyA2MDtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gc3RlcCkpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGdhbWUudXBkYXRlKHN0ZXApO1xuICAgICAgfVxuICAgICAgZ2FtZS5yZW5kZXIoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydFNoaWZ0KG1vZGU/OiBHYW1lTW9kZSkge1xuICAgICAgZ2FtZS5zdGFydFNoaWZ0KG1vZGUsIDEpO1xuICAgICAgZ2FtZS5yZW5kZXIoKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB7XG4gICAgZ2FtZS5yZXNpemUoKTtcbiAgICBnYW1lLnJlbmRlcigpO1xuICB9KTtcblxuICAvLyBNYWluIDYwZnBzIHJlcXVlc3RBbmltYXRpb25GcmFtZSBsb29wXG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgbG9vcCA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4xLCBNYXRoLm1heCgwLCAobm93IC0gbGFzdFRzKSAvIDEwMDApKTtcbiAgICBsYXN0VHMgPSBub3c7XG4gICAgZ2FtZS51cGRhdGUoZHQpO1xuICAgIGdhbWUucmVuZGVyKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICB9O1xuICBnYW1lLnJlbmRlcigpO1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFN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
