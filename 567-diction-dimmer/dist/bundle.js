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

  // ../tmp/pf-build-phaser-shim-ck6bO8/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ck6bO8/phaser-global-shim.cjs"(exports, module) {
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

  // src/data/cues.ts
  var TONE_OPTIONS = [
    "Sarcastic",
    "Reverent",
    "Anxious",
    "Playful",
    "Cynical"
  ];
  var MOOD_OPTIONS = [
    "Eerie",
    "Triumphant",
    "Melancholic",
    "Tense",
    "Whimsical"
  ];
  var TONE_LIGHTING = {
    Sarcastic: { beamColor: 16740518, warmth: 0.55 },
    Reverent: { beamColor: 16768910, warmth: 0.9 },
    Anxious: { beamColor: 16739146, warmth: 0.65 },
    Playful: { beamColor: 16758861, warmth: 0.85 },
    Cynical: { beamColor: 10135224, warmth: 0.35 }
  };
  var MOOD_LIGHTING = {
    Eerie: {
      washColor: 2116937,
      beamColor: 5693634,
      intensity: 0.62,
      particleStyle: "mist",
      chordHz: [146.83, 174.61, 207.65]
      // D diminished
    },
    Triumphant: {
      washColor: 7030040,
      beamColor: 16765286,
      intensity: 0.92,
      particleStyle: "stars",
      chordHz: [196, 246.94, 293.66]
      // G major
    },
    Melancholic: {
      washColor: 1977418,
      beamColor: 7776736,
      intensity: 0.58,
      particleStyle: "rain",
      chordHz: [164.81, 196, 246.94]
      // E minor
    },
    Tense: {
      washColor: 5511973,
      beamColor: 16734564,
      intensity: 0.78,
      particleStyle: "sparks",
      chordHz: [138.59, 185, 207.65]
      // C# sus4/tension
    },
    Whimsical: {
      washColor: 4926044,
      beamColor: 16034047,
      intensity: 0.84,
      particleStyle: "motes",
      chordHz: [220, 277.18, 329.63]
      // A major bright
    }
  };
  var DESIGNER_RANKS = [
    { minScore: 0, title: "Apprentice Tech" },
    { minScore: 800, title: "Booth Operator" },
    { minScore: 1600, title: "Lighting Director" },
    { minScore: 2400, title: "Master Mixer" },
    { minScore: 3100, title: "Stage Maestro" }
  ];
  function getDesignerRank(score) {
    let rank = DESIGNER_RANKS[0].title;
    for (const tier of DESIGNER_RANKS) {
      if (score >= tier.minScore) rank = tier.title;
    }
    return rank;
  }
  var THEATER_CUES = [
    {
      id: "act1",
      actNumber: "ACT I",
      title: "Act I \u2014 The Clockwork Conservatory",
      propKey: "prop_conservatory",
      timeLimitSeconds: 45,
      targetTone: "Playful",
      targetMood: "Whimsical",
      segments: [
        { text: "Brass butterflies " },
        {
          text: "tumbled",
          clueId: "c1_1",
          clueType: "tone",
          clueNote: 'Tone: "tumbled" carries a lighthearted, playful attitude.'
        },
        { text: " clumsily out of the teapot, " },
        {
          text: "giggling",
          clueId: "c1_2",
          clueType: "tone",
          clueNote: 'Tone: "giggling" shows the narrator\u2019s amused, playful voice.'
        },
        { text: " in tiny chimes as they swirled beneath " },
        {
          text: "glowing amber lanterns",
          clueId: "c1_3",
          clueType: "mood",
          clueNote: 'Mood: "glowing amber lanterns" creates a warm, whimsical atmosphere.'
        },
        { text: " that painted the glasshouse in honeyed light." }
      ],
      directorSuccessNote: 'Spot on! Lighthearted verbs like "tumbled" and "giggling" show a Playful narrator, while "glowing amber lanterns" wraps the audience in a Whimsical mood.',
      directorMismatchNote: 'Look closely at the diction: "tumbled" and "giggling" signal a Playful Tone, while the "glowing amber lanterns" evoke a Whimsical Mood.'
    },
    {
      id: "act2",
      actNumber: "ACT II",
      title: "Act II \u2014 The Hollow Manor",
      propKey: "prop_manor",
      timeLimitSeconds: 45,
      targetTone: "Anxious",
      targetMood: "Eerie",
      segments: [
        { text: "I " },
        {
          text: "clutched",
          clueId: "c2_1",
          clueType: "tone",
          clueNote: 'Tone: "clutched" reveals nervous, urgent tension.'
        },
        { text: " the rusted latch, my breath " },
        {
          text: "faltering",
          clueId: "c2_2",
          clueType: "tone",
          clueNote: 'Tone: "faltering" signals an Anxious narrator.'
        },
        { text: " as " },
        {
          text: "cobwebbed shadows crept",
          clueId: "c2_3",
          clueType: "mood",
          clueNote: 'Mood: "cobwebbed shadows crept" chills the reader with an Eerie mood.'
        },
        { text: " across the floorboards like fingers reaching from the dark." }
      ],
      directorSuccessNote: 'Chilling precision! "Clutched" and "faltering" reveal an Anxious narrator, while "cobwebbed shadows crept" immerses the audience in an Eerie mood.',
      directorMismatchNote: 'Separate attitude from setting: "clutched" and "faltering" show an Anxious Tone, while "cobwebbed shadows crept" creates an Eerie Mood.'
    },
    {
      id: "act3",
      actNumber: "ACT III",
      title: "Act III \u2014 The Gilded Decree",
      propKey: "prop_decree_desk",
      timeLimitSeconds: 45,
      targetTone: "Sarcastic",
      targetMood: "Tense",
      segments: [
        { text: "How " },
        {
          text: "generously",
          clueId: "c3_1",
          clueType: "tone",
          clueNote: 'Tone: "generously" is ironic praise\u2014classic Sarcastic diction.'
        },
        { text: " the Duke " },
        {
          text: "boasted",
          clueId: "c3_2",
          clueType: "tone",
          clueNote: 'Tone: "boasted" mocks the Duke\u2019s hollow pride.'
        },
        { text: " of his paper crown while " },
        {
          text: "storm drums rattled",
          clueId: "c3_3",
          clueType: "mood",
          clueNote: 'Mood: "storm drums rattled" builds a Tense, high-stakes atmosphere.'
        },
        { text: " the locked palace doors and guards tightened their grip on every spear." }
      ],
      directorSuccessNote: 'Brilliant contrast! Ironic praise ("generously", "boasted") nails the Sarcastic tone, while "storm drums rattled" and locked doors build a Tense mood.',
      directorMismatchNote: 'Notice the contrast: mocking diction ("generously", "boasted") sets a Sarcastic Tone, while "storm drums rattled" and gripping spears create a Tense Mood.'
    },
    {
      id: "act4",
      actNumber: "ACT IV",
      title: "Act IV \u2014 The Fogbound Pier",
      propKey: "prop_harbor_pier",
      timeLimitSeconds: 45,
      targetTone: "Reverent",
      targetMood: "Melancholic",
      segments: [
        { text: "We " },
        {
          text: "bowed",
          clueId: "c4_1",
          clueType: "tone",
          clueNote: 'Tone: "bowed" expresses deep, solemn respect.'
        },
        { text: " beside the " },
        {
          text: "weathered",
          clueId: "c4_2",
          clueType: "tone",
          clueNote: 'Tone: "weathered" honors enduring age with Reverent awe.'
        },
        { text: " bell, listening to " },
        {
          text: "pale tidewater sigh",
          clueId: "c4_3",
          clueType: "mood",
          clueNote: 'Mood: "pale tidewater sigh" bathes the scene in a Melancholic mood.'
        },
        { text: " against empty pilings where the last ferry had vanished into gray mist." }
      ],
      directorSuccessNote: 'Deeply moving mix! "Bowed" and "weathered" show a Reverent attitude, while "pale tidewater sigh" and gray mist leave the reader in a Melancholic mood.',
      directorMismatchNote: 'Look at how respect meets sorrow: "bowed" and "weathered" convey a Reverent Tone, while "pale tidewater sigh" and gray mist establish a Melancholic Mood.'
    },
    {
      id: "act5",
      actNumber: "ACT V",
      title: "Act V \u2014 The Beacon on the Cliff",
      propKey: "prop_lighthouse",
      timeLimitSeconds: 45,
      targetTone: "Reverent",
      targetMood: "Triumphant",
      segments: [
        { text: "With " },
        {
          text: "steadfast",
          clueId: "c5_1",
          clueType: "tone",
          clueNote: 'Tone: "steadfast" shows admiring, Reverent respect.'
        },
        { text: " grace, the keeper " },
        {
          text: "lifted",
          clueId: "c5_2",
          clueType: "tone",
          clueNote: 'Tone: "lifted" treats the keeper\u2019s act with solemn admiration.'
        },
        { text: " the blazing lens until " },
        {
          text: "golden beams shattered",
          clueId: "c5_3",
          clueType: "mood",
          clueNote: 'Mood: "golden beams shattered" fills the hall with a Triumphant mood.'
        },
        { text: " the gale and guided every homeward sail into harbor." }
      ],
      directorSuccessNote: 'Radiant cues! Admiring diction ("steadfast", "lifted") reflects a Reverent tone, while "golden beams shattered" lifts the audience into a Triumphant mood.',
      directorMismatchNote: 'Notice the pairing: "steadfast" and "lifted" show a Reverent Tone toward the keeper, while "golden beams shattered" creates a Triumphant Mood.'
    },
    {
      id: "act6",
      actNumber: "ACT VI",
      title: "Act VI \u2014 The Marble Encore",
      propKey: "prop_gala_pedestal",
      timeLimitSeconds: 45,
      targetTone: "Cynical",
      targetMood: "Eerie",
      segments: [
        { text: "Another " },
        {
          text: "hollow",
          clueId: "c6_1",
          clueType: "tone",
          clueNote: 'Tone: "hollow" reveals a jaded, Cynical perspective.'
        },
        { text: " medal for another " },
        {
          text: "scheming",
          clueId: "c6_2",
          clueType: "tone",
          clueNote: 'Tone: "scheming" shows distrustful, Cynical diction.'
        },
        { text: " baron, gleaming beneath " },
        {
          text: "flickering gaslight",
          clueId: "c6_3",
          clueType: "mood",
          clueNote: 'Mood: "flickering gaslight" casts an unsettling, Eerie atmosphere.'
        },
        { text: " while velvet curtains whispered secrets no one dared repeat." }
      ],
      directorSuccessNote: 'Masterful finale! "Hollow" and "scheming" expose a Cynical narrator, while "flickering gaslight" and whispering curtains seal an Eerie mood.',
      directorMismatchNote: 'Check the narrator\u2019s distrust: "hollow" and "scheming" signal a Cynical Tone, while "flickering gaslight" and whispered secrets evoke an Eerie Mood.'
    }
  ];

  // src/audio/SoundEngine.ts
  var SoundEngine = class {
    audio;
    loaded = false;
    padStarted = false;
    padOscs = [];
    padFilter = null;
    padGain = null;
    currentMood = "Eerie";
    currentTone = "Sarcastic";
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "diction_dimmer_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/booth_bgm.mp3",
        fader: "assets/audio/sfx_fader_click.wav",
        clue: "assets/audio/sfx_clue_found.wav",
        miss: "assets/audio/sfx_tap_miss.wav",
        tick: "assets/audio/sfx_tick.wav",
        spotlight: "assets/audio/sfx_spotlight.wav",
        ovation: "assets/audio/sfx_ovation.wav",
        directorNote: "assets/audio/sfx_director_note.wav",
        button: "assets/audio/sfx_button.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      this.startAmbientPad();
      this.updateAmbience(this.currentTone, this.currentMood);
    }
    startAmbientPad() {
      if (this.padStarted || !this.audio.context || !this.audio.bgmGain) return;
      const ctx = this.audio.context;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 620;
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.value = 0.055;
      filter.connect(gain);
      gain.connect(this.audio.bgmGain);
      const oscs = [];
      const freqs = MOOD_LIGHTING[this.currentMood].chordHz;
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "triangle" : "sine";
        osc.frequency.value = freqs[i];
        osc.connect(filter);
        osc.start();
        oscs.push(osc);
      }
      this.padOscs = oscs;
      this.padFilter = filter;
      this.padGain = gain;
      this.padStarted = true;
    }
    updateAmbience(tone, mood) {
      this.currentTone = tone;
      this.currentMood = mood;
      if (!this.padStarted || !this.audio.context || !this.padFilter || !this.padGain) return;
      const ctx = this.audio.context;
      const now = ctx.currentTime;
      const moodProfile = MOOD_LIGHTING[mood];
      const toneProfile = TONE_LIGHTING[tone];
      moodProfile.chordHz.forEach((hz, idx) => {
        const osc = this.padOscs[idx];
        if (osc) {
          osc.frequency.setTargetAtTime(hz, now, 0.14);
        }
      });
      const cutoff = 380 + toneProfile.warmth * 640;
      this.padFilter.frequency.setTargetAtTime(cutoff, now, 0.15);
      this.padGain.gain.setTargetAtTime(0.045 + moodProfile.intensity * 0.03, now, 0.15);
    }
    playFaderClick(pitchShift = 1) {
      this.audio.playSfx("fader", { volume: 0.65, rate: pitchShift, jitter: 0.03 });
    }
    playClueFound() {
      this.audio.playSfx("clue", { volume: 0.78, jitter: 0.04 });
    }
    playMissTap() {
      this.audio.playSfx("miss", { volume: 0.48 });
    }
    playTick(urgent = false) {
      this.audio.playSfx("tick", { volume: urgent ? 0.55 : 0.25, rate: urgent ? 1.18 : 1 });
    }
    playSpotlight() {
      this.audio.playSfx("spotlight", { volume: 0.8 });
    }
    playOvation() {
      this.audio.playSfx("ovation", { volume: 0.85 });
    }
    playDirectorNote() {
      this.audio.playSfx("directorNote", { volume: 0.72 });
    }
    playButton() {
      this.audio.playSfx("button", { volume: 0.58 });
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      for (const osc of this.padOscs) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
        }
      }
      this.padOscs = [];
      this.padStarted = false;
      this.audio.dispose();
    }
  };

  // src/scenes/StageScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var StageScene = class extends import_phaser.default.Scene {
    backdrop;
    washOverlay;
    toneBeam;
    moodBeam;
    sweepBeamLeft;
    sweepBeamRight;
    propSprite;
    apronShadow;
    audienceGroup;
    audienceSilhouettes = [];
    dustParticles = [];
    starParticles = [];
    currentPropKey = "prop_conservatory";
    currentTone = "Playful";
    currentMood = "Whimsical";
    sweepTimer = 0;
    ovationTimer = 0;
    elapsed = 0;
    stageHeightRatio = 1;
    onResizeBound;
    constructor() {
      super({ key: "StageScene" });
    }
    init() {
      this.currentPropKey = "prop_conservatory";
      this.currentTone = "Playful";
      this.currentMood = "Whimsical";
      this.sweepTimer = 0;
      this.ovationTimer = 0;
      this.elapsed = 0;
      this.stageHeightRatio = 1;
    }
    preload() {
      this.load.image("stage_backdrop", "assets/backgrounds/stage_backdrop.png");
      this.load.image("prop_conservatory", "assets/sprites/prop_conservatory.png");
      this.load.image("prop_manor", "assets/sprites/prop_manor.png");
      this.load.image("prop_decree_desk", "assets/sprites/prop_decree_desk.png");
      this.load.image("prop_harbor_pier", "assets/sprites/prop_harbor_pier.png");
      this.load.image("prop_lighthouse", "assets/sprites/prop_lighthouse.png");
      this.load.image("prop_gala_pedestal", "assets/sprites/prop_gala_pedestal.png");
    }
    create() {
      this.elapsed = 0;
      this.sweepTimer = 0;
      this.ovationTimer = 0;
      this.dustParticles = [];
      this.starParticles = [];
      this.audienceSilhouettes = [];
      this.ensureProceduralTextures();
      this.backdrop = this.add.image(0, 0, "stage_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.washOverlay = this.add.rectangle(0, 0, 100, 100, MOOD_LIGHTING[this.currentMood].washColor, 0.34).setBlendMode(import_phaser.default.BlendModes.SCREEN).setDepth(2);
      this.propSprite = this.add.image(0, 0, this.currentPropKey).setOrigin(0.5, 1).setDepth(4);
      this.toneBeam = this.add.image(0, 0, "tex_spot_beam").setOrigin(0.5, 0).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.32).setDepth(6);
      this.moodBeam = this.add.image(0, 0, "tex_spot_beam").setOrigin(0.5, 0).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0.32).setDepth(6);
      this.sweepBeamLeft = this.add.image(0, 0, "tex_spot_beam").setOrigin(0.5, 0).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0).setTint(16770206).setDepth(8);
      this.sweepBeamRight = this.add.image(0, 0, "tex_spot_beam").setOrigin(0.5, 0).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0).setTint(16770206).setDepth(8);
      for (let i = 0; i < 28; i++) {
        const sp = this.add.image(0, 0, "tex_soft_mote").setBlendMode(import_phaser.default.BlendModes.ADD).setDepth(7);
        this.dustParticles.push({
          sprite: sp,
          vx: import_phaser.default.Math.FloatBetween(-14, 14),
          vy: import_phaser.default.Math.FloatBetween(-18, -5),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.18, 0.5),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.apronShadow = this.add.rectangle(0, 0, 100, 100, 656904, 0.92).setOrigin(0, 0).setDepth(10);
      this.audienceGroup = this.add.container(0, 0).setDepth(9);
      const count = 13;
      for (let i = 0; i < count; i++) {
        const sil = this.add.image(0, 0, "tex_audience_sil").setOrigin(0.5, 1).setAlpha(0);
        this.audienceGroup.add(sil);
        this.audienceSilhouettes.push(sil);
      }
      this.applyLighting(this.currentTone, this.currentMood);
      this.layout(this.scale.width, this.scale.height);
      this.onResizeBound = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
      });
      this.events.emit("stage-ready");
    }
    ensureProceduralTextures() {
      if (!this.textures.exists("tex_spot_beam")) {
        const tex = this.textures.createCanvas("tex_spot_beam", 256, 512);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createLinearGradient(128, 0, 128, 512);
          grad.addColorStop(0, "rgba(255,255,255,0.85)");
          grad.addColorStop(0.55, "rgba(255,255,255,0.28)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(114, 0);
          ctx.lineTo(142, 0);
          ctx.lineTo(250, 512);
          ctx.lineTo(6, 512);
          ctx.closePath();
          ctx.fill();
          tex.refresh();
        }
      }
      if (!this.textures.exists("tex_soft_mote")) {
        const tex = this.textures.createCanvas("tex_soft_mote", 32, 32);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
          grad.addColorStop(0, "rgba(255,255,255,0.95)");
          grad.addColorStop(0.45, "rgba(255,255,255,0.4)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          tex.refresh();
        }
      }
      if (!this.textures.exists("tex_star_glow")) {
        const tex = this.textures.createCanvas("tex_star_glow", 64, 64);
        if (tex) {
          const ctx = tex.getContext();
          const cx = 32;
          const cy = 32;
          const radGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30);
          radGrad.addColorStop(0, "rgba(255,245,190,0.95)");
          radGrad.addColorStop(0.5, "rgba(255,204,92,0.4)");
          radGrad.addColorStop(1, "rgba(255,180,60,0)");
          ctx.fillStyle = radGrad;
          ctx.fillRect(0, 0, 64, 64);
          ctx.fillStyle = "#fff5c8";
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const outerAngle = i * 2 * Math.PI / 5 - Math.PI / 2;
            const innerAngle = outerAngle + Math.PI / 5;
            const ox = cx + Math.cos(outerAngle) * 20;
            const oy = cy + Math.sin(outerAngle) * 20;
            const ix = cx + Math.cos(innerAngle) * 8.5;
            const iy = cy + Math.sin(innerAngle) * 8.5;
            if (i === 0) ctx.moveTo(ox, oy);
            else ctx.lineTo(ox, oy);
            ctx.lineTo(ix, iy);
          }
          ctx.closePath();
          ctx.fill();
          tex.refresh();
        }
      }
      if (!this.textures.exists("tex_audience_sil")) {
        const tex = this.textures.createCanvas("tex_audience_sil", 64, 80);
        if (tex) {
          const ctx = tex.getContext();
          ctx.fillStyle = "#120a0d";
          ctx.beginPath();
          ctx.arc(32, 22, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(8, 80);
          ctx.quadraticCurveTo(10, 42, 32, 40);
          ctx.quadraticCurveTo(54, 42, 56, 80);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(16, 26, 5, 11, -0.35, 0, Math.PI * 2);
          ctx.ellipse(48, 26, 5, 11, 0.35, 0, Math.PI * 2);
          ctx.fill();
          tex.refresh();
        }
      }
    }
    setStageHeightRatio(ratio) {
      this.stageHeightRatio = ratio;
      if (this.backdrop) {
        this.layout(this.scale.width, this.scale.height);
      }
    }
    layout(w, h) {
      if (!this.backdrop) return;
      const stageH = Math.max(180, h * this.stageHeightRatio);
      const bgScale = Math.max(w / this.backdrop.width, stageH / this.backdrop.height);
      this.backdrop.setScale(bgScale).setPosition(w * 0.5, stageH * 0.52);
      this.washOverlay.setPosition(w * 0.5, stageH * 0.5).setSize(w, stageH);
      const floorY = stageH * 0.89;
      const propTargetH = Math.min(stageH * 0.62, 270);
      const propScale = propTargetH / this.propSprite.height;
      this.propSprite.setScale(propScale).setPosition(w * 0.5, floorY);
      const beamH = stageH * 1.15;
      const beamScaleY = beamH / 512;
      const beamScaleX = Math.max(0.7, w * 0.24 / 256);
      this.toneBeam.setPosition(w * 0.28, -10).setScale(beamScaleX, beamScaleY).setRotation(-0.24);
      this.moodBeam.setPosition(w * 0.72, -10).setScale(beamScaleX, beamScaleY).setRotation(0.24);
      this.sweepBeamLeft.setPosition(w * 0.22, -12).setScale(beamScaleX * 1.1, beamScaleY * 1.1);
      this.sweepBeamRight.setPosition(w * 0.78, -12).setScale(beamScaleX * 1.1, beamScaleY * 1.1);
      this.apronShadow.setPosition(0, stageH).setSize(w, Math.max(0, h - stageH));
      for (const p of this.dustParticles) {
        if (p.sprite.x === 0 && p.sprite.y === 0) {
          p.sprite.setPosition(
            import_phaser.default.Math.FloatBetween(w * 0.12, w * 0.88),
            import_phaser.default.Math.FloatBetween(stageH * 0.1, stageH * 0.88)
          );
        }
        p.sprite.setScale(import_phaser.default.Math.FloatBetween(0.35, 0.95));
      }
      const count = this.audienceSilhouettes.length;
      const silScale = import_phaser.default.Math.Clamp(stageH / 380, 0.55, 1.05);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const x = w * (0.12 + t * 0.76);
        this.audienceSilhouettes[i].setPosition(x, stageH + 14).setScale(silScale * import_phaser.default.Math.FloatBetween(0.92, 1.08));
      }
    }
    setCueProp(propKey) {
      this.currentPropKey = propKey;
      if (!this.propSprite || !this.textures.exists(propKey)) return;
      this.propSprite.setTexture(propKey);
      const stageH = Math.max(180, this.scale.height * this.stageHeightRatio);
      const propTargetH = Math.min(stageH * 0.62, 270);
      const targetScale = propTargetH / this.propSprite.height;
      this.tweens.killTweensOf(this.propSprite);
      this.propSprite.setScale(targetScale * 0.88).setAlpha(0.2);
      this.tweens.add({
        targets: this.propSprite,
        scaleX: targetScale,
        scaleY: targetScale,
        alpha: 1,
        duration: 360,
        ease: "Back.easeOut"
      });
    }
    applyLighting(tone, mood) {
      this.currentTone = tone;
      this.currentMood = mood;
      if (!this.washOverlay) return;
      const toneCfg = TONE_LIGHTING[tone];
      const moodCfg = MOOD_LIGHTING[mood];
      this.washOverlay.setFillStyle(moodCfg.washColor, 0.24 + moodCfg.intensity * 0.26);
      this.toneBeam.setTint(toneCfg.beamColor).setAlpha(0.22 + toneCfg.warmth * 0.2);
      this.moodBeam.setTint(moodCfg.beamColor).setAlpha(0.22 + moodCfg.intensity * 0.22);
      for (const p of this.dustParticles) {
        p.sprite.setTint(moodCfg.beamColor);
      }
    }
    triggerCueSpotlight(isMatch) {
      this.sweepTimer = isMatch ? 3.2 : 1.1;
      if (isMatch) {
        this.ovationTimer = 3.4;
        this.spawnApplauseStars(26);
      }
    }
    spawnApplauseStars(count) {
      const w = this.scale.width;
      const stageH = Math.max(180, this.scale.height * this.stageHeightRatio);
      for (let i = 0; i < count; i++) {
        const sx = import_phaser.default.Math.FloatBetween(w * 0.16, w * 0.84);
        const sy = import_phaser.default.Math.FloatBetween(stageH * 0.72, stageH * 0.96);
        const sp = this.add.image(sx, sy, "tex_star_glow").setBlendMode(import_phaser.default.BlendModes.ADD).setScale(import_phaser.default.Math.FloatBetween(0.35, 0.85)).setDepth(9);
        this.starParticles.push({
          sprite: sp,
          vx: import_phaser.default.Math.FloatBetween(-55, 55),
          vy: import_phaser.default.Math.FloatBetween(-175, -85),
          rotSpeed: import_phaser.default.Math.FloatBetween(-2.6, 2.6),
          life: 0,
          maxLife: import_phaser.default.Math.FloatBetween(1.3, 2.4)
        });
      }
    }
    stepSimulation(dtSeconds) {
      const dt = Math.min(dtSeconds, 0.1);
      this.elapsed += dt;
      const w = this.scale.width;
      const stageH = Math.max(180, this.scale.height * this.stageHeightRatio);
      if (this.toneBeam && this.moodBeam) {
        this.toneBeam.setRotation(-0.24 + Math.sin(this.elapsed * 0.85) * 0.045);
        this.moodBeam.setRotation(0.24 + Math.cos(this.elapsed * 0.72) * 0.045);
      }
      const moodStyle = MOOD_LIGHTING[this.currentMood].particleStyle;
      for (const p of this.dustParticles) {
        const speedMul = moodStyle === "rain" ? 2.4 : moodStyle === "sparks" ? 1.8 : 1;
        const dirY = moodStyle === "rain" ? Math.abs(p.vy) * 1.9 : p.vy;
        p.sprite.x += (p.vx + Math.sin(this.elapsed * 1.2 + p.phase) * 8) * dt * speedMul;
        p.sprite.y += dirY * dt * speedMul;
        if (p.sprite.y < stageH * 0.04) {
          p.sprite.y = stageH * 0.9;
          p.sprite.x = import_phaser.default.Math.FloatBetween(w * 0.12, w * 0.88);
        } else if (p.sprite.y > stageH * 0.92) {
          p.sprite.y = stageH * 0.08;
          p.sprite.x = import_phaser.default.Math.FloatBetween(w * 0.12, w * 0.88);
        }
        if (p.sprite.x < w * 0.08) p.sprite.x = w * 0.9;
        if (p.sprite.x > w * 0.92) p.sprite.x = w * 0.1;
        p.sprite.setAlpha(p.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 2.1 + p.phase)));
      }
      if (this.sweepTimer > 0) {
        this.sweepTimer = Math.max(0, this.sweepTimer - dt);
        const fade = Math.min(1, this.sweepTimer / 0.6);
        this.sweepBeamLeft.setAlpha(0.48 * fade).setRotation(-0.42 + Math.sin(this.elapsed * 3.4) * 0.36);
        this.sweepBeamRight.setAlpha(0.48 * fade).setRotation(0.42 - Math.sin(this.elapsed * 3.4 + 0.6) * 0.36);
      } else if (this.sweepBeamLeft) {
        this.sweepBeamLeft.setAlpha(0);
        this.sweepBeamRight.setAlpha(0);
      }
      if (this.ovationTimer > 0) {
        this.ovationTimer = Math.max(0, this.ovationTimer - dt);
        const rise = Math.min(1, this.ovationTimer / 0.55);
        for (let i = 0; i < this.audienceSilhouettes.length; i++) {
          const sil = this.audienceSilhouettes[i];
          const bounce = Math.abs(Math.sin(this.elapsed * 7.5 + i * 0.7)) * 7;
          sil.y = stageH + 14 - rise * 16 - bounce;
          sil.setAlpha(0.86 * rise);
        }
      } else {
        for (const sil of this.audienceSilhouettes) {
          sil.setAlpha(0);
        }
      }
      for (let i = this.starParticles.length - 1; i >= 0; i--) {
        const st = this.starParticles[i];
        st.life += dt;
        if (st.life >= st.maxLife) {
          st.sprite.destroy();
          this.starParticles.splice(i, 1);
          continue;
        }
        st.sprite.x += st.vx * dt;
        st.sprite.y += st.vy * dt;
        st.vy += 48 * dt;
        st.sprite.rotation += st.rotSpeed * dt;
        const pct = st.life / st.maxLife;
        st.sprite.setAlpha(1 - pct);
      }
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
  };

  // src/ui/BoothUI.ts
  var BoothUI = class {
    cb;
    marqueeBar = document.getElementById("marquee-bar");
    hudAct = document.getElementById("hud-act");
    hudRank = document.getElementById("hud-rank");
    hudScore = document.getElementById("hud-score");
    timerBox = document.getElementById("timer-box");
    hudTimer = document.getElementById("hud-timer");
    btnMute = document.getElementById("btn-mute");
    stageStatusChip = document.getElementById("stage-status-chip");
    boothDeck = document.getElementById("booth-deck");
    scriptActTitle = document.getElementById("script-act-title");
    scriptClueCount = document.getElementById("script-clue-count");
    scriptExcerpt = document.getElementById("script-excerpt");
    clueInstruction = document.getElementById("clue-instruction");
    clueLastTag = document.getElementById("clue-last-tag");
    faderTone = document.getElementById("fader-tone");
    faderMood = document.getElementById("fader-mood");
    detentsTone = document.getElementById("detents-tone");
    detentsMood = document.getElementById("detents-mood");
    vuTone = document.getElementById("vu-tone");
    vuMood = document.getElementById("vu-mood");
    mixReadout = document.getElementById("mix-readout");
    btnCueStage = document.getElementById("btn-cue-stage");
    feedbackPanel = document.getElementById("feedback-panel");
    fbVerdict = document.getElementById("fb-verdict");
    fbPoints = document.getElementById("fb-points");
    fbToneChip = document.getElementById("fb-tone-chip");
    fbMoodChip = document.getElementById("fb-mood-chip");
    fbDirectorNote = document.getElementById("fb-director-note");
    btnRetryCue = document.getElementById("btn-retry-cue");
    btnNextAct = document.getElementById("btn-next-act");
    titleModal = document.getElementById("title-modal");
    btnStartGame = document.getElementById("btn-start-game");
    summaryModal = document.getElementById("summary-modal");
    summaryRankTitle = document.getElementById("summary-rank-title");
    summarySubtitle = document.getElementById("summary-subtitle");
    sumScore = document.getElementById("sum-score");
    sumAccuracy = document.getElementById("sum-accuracy");
    sumClues = document.getElementById("sum-clues");
    btnPlayAgain = document.getElementById("btn-play-again");
    toneButtons = [];
    moodButtons = [];
    vuToneSegs = [];
    vuMoodSegs = [];
    constructor(cb) {
      this.cb = cb;
      this.buildDetentsAndMeters();
      this.bindEvents();
    }
    buildDetentsAndMeters() {
      this.detentsTone.innerHTML = "";
      this.toneButtons = TONE_OPTIONS.map((tone, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "detent-btn";
        btn.textContent = tone;
        btn.dataset.index = String(idx);
        btn.addEventListener("click", () => {
          this.faderTone.value = String(idx);
          this.cb.onToneChange(tone);
        });
        this.detentsTone.appendChild(btn);
        return btn;
      });
      this.detentsMood.innerHTML = "";
      this.moodButtons = MOOD_OPTIONS.map((mood, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "detent-btn";
        btn.textContent = mood;
        btn.dataset.index = String(idx);
        btn.addEventListener("click", () => {
          this.faderMood.value = String(idx);
          this.cb.onMoodChange(mood);
        });
        this.detentsMood.appendChild(btn);
        return btn;
      });
      this.vuTone.innerHTML = "";
      this.vuMood.innerHTML = "";
      for (let i = 0; i < 8; i++) {
        const s1 = document.createElement("span");
        s1.className = "vu-seg";
        this.vuTone.appendChild(s1);
        this.vuToneSegs.push(s1);
        const s2 = document.createElement("span");
        s2.className = "vu-seg";
        this.vuMood.appendChild(s2);
        this.vuMoodSegs.push(s2);
      }
    }
    bindEvents() {
      this.btnStartGame.addEventListener("click", () => this.cb.onStartGame());
      this.btnPlayAgain.addEventListener("click", () => this.cb.onPlayAgain());
      this.btnMute.addEventListener("click", () => this.cb.onToggleMute());
      this.btnCueStage.addEventListener("click", () => this.cb.onCueStage());
      this.btnRetryCue.addEventListener("click", () => this.cb.onRetryCue());
      this.btnNextAct.addEventListener("click", () => this.cb.onNextAct());
      this.faderTone.addEventListener("input", () => {
        const idx = Number(this.faderTone.value);
        const tone = TONE_OPTIONS[idx] ?? TONE_OPTIONS[0];
        this.cb.onToneChange(tone);
      });
      this.faderMood.addEventListener("input", () => {
        const idx = Number(this.faderMood.value);
        const mood = MOOD_OPTIONS[idx] ?? MOOD_OPTIONS[0];
        this.cb.onMoodChange(mood);
      });
    }
    showTitle() {
      this.marqueeBar.classList.add("hidden");
      this.titleModal.classList.remove("hidden");
      this.boothDeck.classList.add("hidden");
      this.feedbackPanel.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.setStageStatus("", false);
    }
    showPlaying() {
      this.marqueeBar.classList.remove("hidden");
      this.titleModal.classList.add("hidden");
      this.summaryModal.classList.add("hidden");
      this.feedbackPanel.classList.add("hidden");
      this.boothDeck.classList.remove("hidden");
      this.setStageStatus("", false);
    }
    renderCue(cue, foundClueIds, totalClues) {
      this.scriptActTitle.textContent = cue.title;
      this.scriptClueCount.textContent = `CLUES ${foundClueIds.size}/${totalClues}`;
      this.clueInstruction.textContent = "Tap loaded verbs & imagery clues to tag Tone or Mood.";
      this.clueLastTag.style.display = "none";
      this.scriptExcerpt.innerHTML = "";
      this.scriptExcerpt.onclick = (e) => {
        if (e.target === this.scriptExcerpt) {
          this.cb.onNonClueTap();
        }
      };
      for (const seg of cue.segments) {
        if (seg.clueId && seg.clueType) {
          const span = document.createElement("span");
          span.className = "clue-token";
          span.textContent = seg.text;
          span.setAttribute("role", "button");
          span.tabIndex = 0;
          if (foundClueIds.has(seg.clueId)) {
            span.classList.add(seg.clueType === "tone" ? "found-tone" : "found-mood");
          }
          const activate = (ev) => {
            ev?.stopPropagation();
            const newlyFound = this.cb.onClueTap(seg.clueId, seg.clueType, seg.clueNote ?? "");
            if (newlyFound) {
              span.classList.add(seg.clueType === "tone" ? "found-tone" : "found-mood");
            }
            this.showClueHint(seg.clueType, seg.clueNote ?? "");
          };
          span.addEventListener("click", (e) => activate(e));
          span.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              activate(e);
            }
          });
          this.scriptExcerpt.appendChild(span);
        } else {
          this.scriptExcerpt.appendChild(document.createTextNode(seg.text));
        }
      }
    }
    updateClueCount(found, total) {
      this.scriptClueCount.textContent = `CLUES ${found}/${total}`;
    }
    showClueHint(type, note) {
      this.clueInstruction.textContent = note;
      this.clueLastTag.textContent = type === "tone" ? "TONE CLUE" : "MOOD CLUE";
      this.clueLastTag.className = `clue-hint-tag ${type}`;
      this.clueLastTag.style.display = "inline-block";
    }
    syncFaders(tone, mood) {
      const tIdx = TONE_OPTIONS.indexOf(tone);
      const mIdx = MOOD_OPTIONS.indexOf(mood);
      this.faderTone.value = String(tIdx);
      this.faderMood.value = String(mIdx);
      this.toneButtons.forEach((btn, i) => btn.classList.toggle("active", i === tIdx));
      this.moodButtons.forEach((btn, i) => btn.classList.toggle("active", i === mIdx));
      this.mixReadout.innerHTML = `Mix: <strong class="tone-txt">${tone}</strong> &middot; <strong class="mood-txt">${mood}</strong>`;
    }
    updateMeters(elapsed, toneEnergy, moodEnergy) {
      const tLit = Math.round(
        Math.max(2, Math.min(8, toneEnergy * 6 + 1.5 + Math.sin(elapsed * 7.2) * 1.1))
      );
      const mLit = Math.round(
        Math.max(2, Math.min(8, moodEnergy * 6 + 1.5 + Math.cos(elapsed * 6.3) * 1.1))
      );
      for (let i = 0; i < 8; i++) {
        this.vuToneSegs[i].classList.toggle("lit", i < tLit);
        this.vuMoodSegs[i].classList.toggle("lit", i < mLit);
      }
    }
    updateHud(actLabel, rank, score, timeLeft, muted) {
      this.hudAct.textContent = actLabel;
      this.hudRank.textContent = rank;
      this.hudScore.textContent = String(score);
      const secs = Math.max(0, Math.ceil(timeLeft));
      this.hudTimer.textContent = `${secs}s`;
      this.timerBox.classList.toggle("urgent", secs <= 10 && secs > 0);
      this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
    }
    flashMarquee() {
      this.marqueeBar.classList.remove("flash-ovation");
      void this.marqueeBar.offsetWidth;
      this.marqueeBar.classList.add("flash-ovation");
    }
    setStageStatus(text, visible) {
      this.stageStatusChip.textContent = text;
      this.stageStatusChip.classList.toggle("visible", visible);
    }
    showFeedback(opts) {
      this.boothDeck.classList.add("hidden");
      this.feedbackPanel.classList.remove("hidden");
      this.fbVerdict.textContent = opts.verdict;
      this.fbVerdict.className = `feedback-verdict ${opts.verdictClass}`;
      this.fbPoints.textContent = opts.pointsText;
      const toneMatch = opts.selectedTone === opts.targetTone;
      const moodMatch = opts.selectedMood === opts.targetMood;
      this.fbToneChip.className = `feedback-chip ${toneMatch ? "match" : "mismatch"}`;
      this.fbToneChip.innerHTML = toneMatch ? `<strong>Tone Matched:</strong> ${opts.selectedTone}` : `<strong>Tone:</strong> Picked ${opts.selectedTone} &rarr; Target <strong>${opts.targetTone}</strong>`;
      this.fbMoodChip.className = `feedback-chip ${moodMatch ? "match" : "mismatch"}`;
      this.fbMoodChip.innerHTML = moodMatch ? `<strong>Mood Matched:</strong> ${opts.selectedMood}` : `<strong>Mood:</strong> Picked ${opts.selectedMood} &rarr; Target <strong>${opts.targetMood}</strong>`;
      this.fbDirectorNote.textContent = opts.note;
      this.btnRetryCue.style.display = opts.canRetry ? "inline-block" : "none";
      this.btnNextAct.textContent = opts.isLastAct ? "Curtain Call \u2192" : "Next Act \u2192";
    }
    showSummary(opts) {
      this.boothDeck.classList.add("hidden");
      this.feedbackPanel.classList.add("hidden");
      this.summaryModal.classList.remove("hidden");
      this.summaryRankTitle.textContent = opts.rank;
      this.summarySubtitle.textContent = opts.accuracyPct >= 80 ? `Thunderous applause! You mastered Author's Tone vs. Reader's Mood. Best: ${opts.bestScore} pts.` : `The house lights rise! Replay to sharpen your diction-to-lighting precision. Best: ${opts.bestScore} pts.`;
      this.sumScore.textContent = String(opts.score);
      this.sumAccuracy.textContent = `${opts.accuracyPct}%`;
      this.sumClues.textContent = `${opts.cluesFound}/${opts.cluesPossible}`;
    }
  };

  // src/main.ts
  var SAVE_KEY = "diction_dimmer_stats_v1";
  var DictionDimmerApp = class {
    phaserGame;
    stageScene = null;
    sound = new SoundEngine();
    ui;
    screen = "title";
    paused = false;
    actIndex = 0;
    score = 0;
    bestScore = 0;
    timeLeft = 45;
    lastTickWhole = 45;
    selectedTone = TONE_OPTIONS[0];
    selectedMood = MOOD_OPTIONS[0];
    foundCluesInAct = /* @__PURE__ */ new Set();
    totalCluesFound = 0;
    totalCluesPossible = 0;
    perfectMixes = 0;
    channelMatches = 0;
    retriesRemaining = 1;
    elapsed = 0;
    lastRafTime = 0;
    gamepadCooldown = 0;
    constructor() {
      for (const cue of THEATER_CUES) {
        for (const seg of cue.segments) {
          if (seg.clueId) this.totalCluesPossible++;
        }
      }
    }
    async boot() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const saved = await loadState(SAVE_KEY, { bestScore: 0 });
      this.bestScore = saved.bestScore ?? 0;
      void this.sound.preload();
      this.ui = new BoothUI({
        onStartGame: () => this.startGame(),
        onPlayAgain: () => this.startGame(),
        onToggleMute: () => {
          this.sound.toggleMute();
          this.refreshHud();
        },
        onToneChange: (tone) => this.setTone(tone),
        onMoodChange: (mood) => this.setMood(mood),
        onClueTap: (id, type, note) => this.handleClueTap(id, type, note),
        onNonClueTap: () => this.sound.playMissTap(),
        onCueStage: () => this.lockMix(),
        onRetryCue: () => this.retryCurrentCue(),
        onNextAct: () => this.advanceAct()
      });
      const stageScene = new StageScene();
      this.stageScene = stageScene;
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-root",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#0d090a",
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
          antialias: true
        },
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        scene: [stageScene]
      });
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      window.addEventListener("keydown", (e) => this.handleKeyDown(e));
      this.ui.showTitle();
      this.refreshHud();
      this.registerWindowHandle();
      this.lastRafTime = performance.now();
      requestAnimationFrame((now) => this.loop(now));
    }
    registerWindowHandle() {
      const app2 = this;
      window.game = {
        get state() {
          return app2.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app2.step(dt);
            app2.stageScene?.stepSimulation(dt);
          }
        },
        pause() {
          app2.paused = true;
        },
        resume() {
          app2.paused = false;
        },
        startGame() {
          app2.startGame();
        },
        setFaders(tone, mood) {
          app2.setTone(tone);
          app2.setMood(mood);
        },
        lockMix() {
          app2.lockMix();
        }
      };
    }
    getStateSnapshot() {
      const cue = THEATER_CUES[this.actIndex] ?? THEATER_CUES[0];
      const cluesInCue = cue.segments.filter((s) => Boolean(s.clueId)).length;
      return {
        screen: this.screen === "feedback" ? "playing" : this.screen,
        score: this.score,
        bestScore: this.bestScore,
        lives: this.retriesRemaining + 1,
        actIndex: this.actIndex,
        totalActs: THEATER_CUES.length,
        rank: getDesignerRank(this.score),
        timeLeft: Number(this.timeLeft.toFixed(2)),
        selectedTone: this.selectedTone,
        selectedMood: this.selectedMood,
        cluesFound: this.foundCluesInAct.size,
        cluesTotal: cluesInCue,
        totalCluesFound: this.totalCluesFound,
        totalCluesPossible: this.totalCluesPossible,
        perfectMixes: this.perfectMixes,
        player: {
          tone: this.selectedTone,
          mood: this.selectedMood,
          cluesFound: this.foundCluesInAct.size
        }
      };
    }
    startGame() {
      this.sound.unlockAndStartBgm();
      this.sound.playButton();
      this.actIndex = 0;
      this.score = 0;
      this.totalCluesFound = 0;
      this.perfectMixes = 0;
      this.channelMatches = 0;
      this.loadAct(0);
    }
    loadAct(index) {
      this.actIndex = index;
      const cue = THEATER_CUES[this.actIndex];
      this.screen = "playing";
      this.timeLeft = cue.timeLimitSeconds;
      this.lastTickWhole = Math.ceil(this.timeLeft);
      this.foundCluesInAct.clear();
      this.retriesRemaining = 1;
      const defaultToneIdx = (TONE_OPTIONS.indexOf(cue.targetTone) + 2) % TONE_OPTIONS.length;
      const defaultMoodIdx = (MOOD_OPTIONS.indexOf(cue.targetMood) + 2) % MOOD_OPTIONS.length;
      this.selectedTone = TONE_OPTIONS[defaultToneIdx];
      this.selectedMood = MOOD_OPTIONS[defaultMoodIdx];
      const cluesTotal = cue.segments.filter((s) => Boolean(s.clueId)).length;
      this.ui.showPlaying();
      this.ui.renderCue(cue, this.foundCluesInAct, cluesTotal);
      this.ui.syncFaders(this.selectedTone, this.selectedMood);
      const deckEl = document.getElementById("booth-deck");
      const deckTop = deckEl ? deckEl.getBoundingClientRect().top : window.innerHeight * 0.56;
      const ratio = Math.min(0.62, Math.max(0.36, (deckTop + 6) / Math.max(1, window.innerHeight)));
      this.stageScene?.setStageHeightRatio(ratio);
      this.stageScene?.setCueProp(cue.propKey);
      this.stageScene?.applyLighting(this.selectedTone, this.selectedMood);
      this.sound.updateAmbience(this.selectedTone, this.selectedMood);
      this.refreshHud();
    }
    setTone(tone) {
      if (this.screen !== "playing") return;
      if (this.selectedTone === tone) return;
      this.selectedTone = tone;
      const idx = TONE_OPTIONS.indexOf(tone);
      this.sound.playFaderClick(0.9 + idx * 0.06);
      this.ui.syncFaders(this.selectedTone, this.selectedMood);
      this.stageScene?.applyLighting(this.selectedTone, this.selectedMood);
      this.sound.updateAmbience(this.selectedTone, this.selectedMood);
    }
    setMood(mood) {
      if (this.screen !== "playing") return;
      if (this.selectedMood === mood) return;
      this.selectedMood = mood;
      const idx = MOOD_OPTIONS.indexOf(mood);
      this.sound.playFaderClick(0.88 + idx * 0.06);
      this.ui.syncFaders(this.selectedTone, this.selectedMood);
      this.stageScene?.applyLighting(this.selectedTone, this.selectedMood);
      this.sound.updateAmbience(this.selectedTone, this.selectedMood);
    }
    handleClueTap(clueId, _type, _note) {
      if (this.screen !== "playing") return false;
      if (this.foundCluesInAct.has(clueId)) return false;
      this.foundCluesInAct.add(clueId);
      this.totalCluesFound++;
      this.score += 75;
      this.sound.playClueFound();
      const cue = THEATER_CUES[this.actIndex];
      const total = cue.segments.filter((s) => Boolean(s.clueId)).length;
      this.ui.updateClueCount(this.foundCluesInAct.size, total);
      this.refreshHud();
      return true;
    }
    lockMix(timedOut = false) {
      if (this.screen !== "playing") return;
      const cue = THEATER_CUES[this.actIndex];
      const toneMatch = this.selectedTone === cue.targetTone;
      const moodMatch = this.selectedMood === cue.targetMood;
      const isPerfect = toneMatch && moodMatch;
      const isPartial = !isPerfect && (toneMatch || moodMatch);
      this.screen = "feedback";
      this.sound.playSpotlight();
      let earned = 0;
      if (toneMatch) earned += 200;
      if (moodMatch) earned += 200;
      if (isPerfect) {
        const timeBonus = Math.round(this.timeLeft * 3);
        earned += 150 + timeBonus;
        this.perfectMixes++;
        this.channelMatches += 2;
        this.score += earned;
        this.sound.playOvation();
        this.ui.flashMarquee();
        this.ui.setStageStatus(`STANDING OVATION \u2022 ${getDesignerRank(this.score).toUpperCase()}`, true);
        this.stageScene?.applyLighting(cue.targetTone, cue.targetMood);
        this.stageScene?.triggerCueSpotlight(true);
      } else {
        if (isPartial) {
          this.channelMatches += 1;
          this.score += earned;
        }
        this.sound.playDirectorNote();
        this.ui.setStageStatus(timedOut ? "CURTAIN CALL \u2022 TIME UP" : "DIRECTOR NOTE", true);
        this.stageScene?.triggerCueSpotlight(false);
      }
      this.refreshHud();
      const canRetry = !isPerfect && this.retriesRemaining > 0 && !timedOut;
      this.ui.showFeedback({
        verdict: isPerfect ? "Standing Ovation!" : timedOut ? "Curtain Call Reached" : isPartial ? "Close Mix \u2014 One Channel Off" : "Stage Lights Misaligned",
        verdictClass: isPerfect ? "perfect" : isPartial ? "partial" : "miss",
        pointsText: earned > 0 ? `+${earned} PTS` : "+0 PTS",
        selectedTone: this.selectedTone,
        targetTone: cue.targetTone,
        selectedMood: this.selectedMood,
        targetMood: cue.targetMood,
        note: isPerfect ? cue.directorSuccessNote : cue.directorMismatchNote,
        canRetry,
        isLastAct: this.actIndex >= THEATER_CUES.length - 1
      });
    }
    retryCurrentCue() {
      if (this.screen !== "feedback" || this.retriesRemaining <= 0) return;
      this.retriesRemaining--;
      this.sound.playButton();
      this.screen = "playing";
      this.timeLeft = Math.max(this.timeLeft, 20);
      this.lastTickWhole = Math.ceil(this.timeLeft);
      this.ui.showPlaying();
      this.refreshHud();
    }
    advanceAct() {
      this.sound.playButton();
      if (this.actIndex + 1 < THEATER_CUES.length) {
        this.loadAct(this.actIndex + 1);
      } else {
        this.finishShow();
      }
    }
    finishShow() {
      this.screen = "gameover";
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        void saveState(SAVE_KEY, { bestScore: this.bestScore });
      }
      const totalChannels = THEATER_CUES.length * 2;
      const accuracyPct = Math.min(100, Math.round(this.channelMatches / totalChannels * 100));
      const rank = getDesignerRank(this.score);
      this.sound.playOvation();
      this.ui.flashMarquee();
      this.stageScene?.triggerCueSpotlight(true);
      this.ui.setStageStatus(`CURTAIN CALL \u2022 ${rank.toUpperCase()}`, true);
      this.ui.showSummary({
        rank,
        score: this.score,
        bestScore: this.bestScore,
        accuracyPct,
        cluesFound: this.totalCluesFound,
        cluesPossible: this.totalCluesPossible
      });
      this.refreshHud();
    }
    refreshHud() {
      const cue = THEATER_CUES[this.actIndex] ?? THEATER_CUES[0];
      this.ui.updateHud(
        `${cue.actNumber} / VI`,
        getDesignerRank(this.score),
        this.score,
        this.timeLeft,
        this.sound.isMuted()
      );
    }
    handleKeyDown(e) {
      if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen === "feedback" && e.key === "Enter") {
        e.preventDefault();
        this.advanceAct();
        return;
      }
      if (this.screen === "playing") {
        if (e.key === "Enter") {
          e.preventDefault();
          this.lockMix();
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          const idx = Math.max(0, TONE_OPTIONS.indexOf(this.selectedTone) - 1);
          this.setTone(TONE_OPTIONS[idx]);
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          const idx = Math.min(TONE_OPTIONS.length - 1, TONE_OPTIONS.indexOf(this.selectedTone) + 1);
          this.setTone(TONE_OPTIONS[idx]);
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          const idx = Math.min(MOOD_OPTIONS.length - 1, MOOD_OPTIONS.indexOf(this.selectedMood) + 1);
          this.setMood(MOOD_OPTIONS[idx]);
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          const idx = Math.max(0, MOOD_OPTIONS.indexOf(this.selectedMood) - 1);
          this.setMood(MOOD_OPTIONS[idx]);
        } else if (e.key === "m" || e.key === "M") {
          this.sound.toggleMute();
          this.refreshHud();
        }
      }
    }
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const ax0 = pad.axes[0] ?? 0;
      const ax1 = pad.axes[1] ?? 0;
      const btnA = pad.buttons[0]?.pressed;
      if (this.screen === "title" && btnA) {
        this.startGame();
        this.gamepadCooldown = 0.35;
        return;
      }
      if (this.screen === "feedback" && btnA) {
        this.advanceAct();
        this.gamepadCooldown = 0.35;
        return;
      }
      if (this.screen === "gameover" && btnA) {
        this.startGame();
        this.gamepadCooldown = 0.35;
        return;
      }
      if (this.screen === "playing") {
        if (btnA) {
          this.lockMix();
          this.gamepadCooldown = 0.35;
          return;
        }
        if (Math.abs(ax0) > 0.55) {
          const dir = ax0 > 0 ? 1 : -1;
          const idx = import_phaser2.default.Math.Clamp(
            TONE_OPTIONS.indexOf(this.selectedTone) + dir,
            0,
            TONE_OPTIONS.length - 1
          );
          this.setTone(TONE_OPTIONS[idx]);
          this.gamepadCooldown = 0.22;
        } else if (Math.abs(ax1) > 0.55) {
          const dir = ax1 > 0 ? 1 : -1;
          const idx = import_phaser2.default.Math.Clamp(
            MOOD_OPTIONS.indexOf(this.selectedMood) + dir,
            0,
            MOOD_OPTIONS.length - 1
          );
          this.setMood(MOOD_OPTIONS[idx]);
          this.gamepadCooldown = 0.22;
        }
      }
    }
    step(dt) {
      if (this.paused) return;
      this.elapsed += dt;
      if (this.screen === "playing") {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        const whole = Math.ceil(this.timeLeft);
        if (whole !== this.lastTickWhole) {
          this.lastTickWhole = whole;
          if (whole <= 10 && whole > 0) {
            this.sound.playTick(true);
          }
          this.refreshHud();
        }
        if (this.timeLeft <= 0) {
          this.lockMix(true);
        }
        const toneEnergy = TONE_LIGHTING[this.selectedTone].warmth;
        const moodEnergy = MOOD_LIGHTING[this.selectedMood].intensity;
        this.ui.updateMeters(this.elapsed, toneEnergy, moodEnergy);
      }
      this.pollGamepad(dt);
    }
    loop(now) {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.step(dt);
      requestAnimationFrame((t) => this.loop(t));
    }
  };
  var app = new DictionDimmerApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWNrNmJPOC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jdWVzLnRzIiwgIi4uL3NyYy9hdWRpby9Tb3VuZEVuZ2luZS50cyIsICIuLi9zcmMvc2NlbmVzL1N0YWdlU2NlbmUudHMiLCAiLi4vc3JjL3VpL0Jvb3RoVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFNvdW5kRW5naW5lIH0gZnJvbSAnLi9hdWRpby9Tb3VuZEVuZ2luZSc7XG5pbXBvcnQge1xuICBnZXREZXNpZ25lclJhbmssXG4gIE1PT0RfTElHSFRJTkcsXG4gIE1PT0RfT1BUSU9OUyxcbiAgVEhFQVRFUl9DVUVTLFxuICBUT05FX0xJR0hUSU5HLFxuICBUT05FX09QVElPTlMsXG59IGZyb20gJy4vZGF0YS9jdWVzJztcbmltcG9ydCB7IFN0YWdlU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9TdGFnZVNjZW5lJztcbmltcG9ydCB7IEdhbWVTdGF0ZVNuYXBzaG90LCBNb29kT3B0aW9uLCBTY3JlZW5TdGF0ZSwgVG9uZU9wdGlvbiB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgQm9vdGhVSSB9IGZyb20gJy4vdWkvQm9vdGhVSSc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2RpY3Rpb25fZGltbWVyX3N0YXRzX3YxJztcblxuaW50ZXJmYWNlIFNhdmVkU3RhdHMge1xuICBiZXN0U2NvcmU6IG51bWJlcjtcbn1cblxuY2xhc3MgRGljdGlvbkRpbW1lckFwcCB7XG4gIHByaXZhdGUgcGhhc2VyR2FtZSE6IFBoYXNlci5HYW1lO1xuICBwcml2YXRlIHN0YWdlU2NlbmU6IFN0YWdlU2NlbmUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzb3VuZCA9IG5ldyBTb3VuZEVuZ2luZSgpO1xuICBwcml2YXRlIHVpITogQm9vdGhVSTtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGFjdEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcbiAgcHJpdmF0ZSB0aW1lTGVmdCA9IDQ1O1xuICBwcml2YXRlIGxhc3RUaWNrV2hvbGUgPSA0NTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRvbmU6IFRvbmVPcHRpb24gPSBUT05FX09QVElPTlNbMF07XG4gIHByaXZhdGUgc2VsZWN0ZWRNb29kOiBNb29kT3B0aW9uID0gTU9PRF9PUFRJT05TWzBdO1xuICBwcml2YXRlIGZvdW5kQ2x1ZXNJbkFjdCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHRvdGFsQ2x1ZXNGb3VuZCA9IDA7XG4gIHByaXZhdGUgdG90YWxDbHVlc1Bvc3NpYmxlID0gMDtcbiAgcHJpdmF0ZSBwZXJmZWN0TWl4ZXMgPSAwO1xuICBwcml2YXRlIGNoYW5uZWxNYXRjaGVzID0gMDtcbiAgcHJpdmF0ZSByZXRyaWVzUmVtYWluaW5nID0gMTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBsYXN0UmFmVGltZSA9IDA7XG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBmb3IgKGNvbnN0IGN1ZSBvZiBUSEVBVEVSX0NVRVMpIHtcbiAgICAgIGZvciAoY29uc3Qgc2VnIG9mIGN1ZS5zZWdtZW50cykge1xuICAgICAgICBpZiAoc2VnLmNsdWVJZCkgdGhpcy50b3RhbENsdWVzUG9zc2libGUrKztcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGlmIGZvbnRzLnJlYWR5IHVuYXZhaWxhYmxlXG4gICAgfVxuXG4gICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZWRTdGF0cz4oU0FWRV9LRVksIHsgYmVzdFNjb3JlOiAwIH0pO1xuICAgIHRoaXMuYmVzdFNjb3JlID0gc2F2ZWQuYmVzdFNjb3JlID8/IDA7XG5cbiAgICB2b2lkIHRoaXMuc291bmQucHJlbG9hZCgpO1xuXG4gICAgdGhpcy51aSA9IG5ldyBCb290aFVJKHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25QbGF5QWdhaW46ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICAgICAgfSxcbiAgICAgIG9uVG9uZUNoYW5nZTogKHRvbmUpID0+IHRoaXMuc2V0VG9uZSh0b25lKSxcbiAgICAgIG9uTW9vZENoYW5nZTogKG1vb2QpID0+IHRoaXMuc2V0TW9vZChtb29kKSxcbiAgICAgIG9uQ2x1ZVRhcDogKGlkLCB0eXBlLCBub3RlKSA9PiB0aGlzLmhhbmRsZUNsdWVUYXAoaWQsIHR5cGUsIG5vdGUpLFxuICAgICAgb25Ob25DbHVlVGFwOiAoKSA9PiB0aGlzLnNvdW5kLnBsYXlNaXNzVGFwKCksXG4gICAgICBvbkN1ZVN0YWdlOiAoKSA9PiB0aGlzLmxvY2tNaXgoKSxcbiAgICAgIG9uUmV0cnlDdWU6ICgpID0+IHRoaXMucmV0cnlDdXJyZW50Q3VlKCksXG4gICAgICBvbk5leHRBY3Q6ICgpID0+IHRoaXMuYWR2YW5jZUFjdCgpLFxuICAgIH0pO1xuXG4gICAgY29uc3Qgc3RhZ2VTY2VuZSA9IG5ldyBTdGFnZVNjZW5lKCk7XG4gICAgdGhpcy5zdGFnZVNjZW5lID0gc3RhZ2VTY2VuZTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwZDA5MGEnLFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFtzdGFnZVNjZW5lXSxcbiAgICB9KTtcblxuICAgIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICAgIHRoaXMucGhhc2VyR2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4gdGhpcy5oYW5kbGVLZXlEb3duKGUpKTtcblxuICAgIHRoaXMudWkuc2hvd1RpdGxlKCk7XG4gICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgdGhpcy5sYXN0UmFmVGltZSA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSgobm93KSA9PiB0aGlzLmxvb3Aobm93KSk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGFwcCA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4gYXBwLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgYXBwLnN0ZXAoZHQpO1xuICAgICAgICAgIGFwcC5zdGFnZVNjZW5lPy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgYXBwLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgICBhcHAucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgICAgICBhcHAuc3RhcnRHYW1lKCk7XG4gICAgICB9LFxuICAgICAgc2V0RmFkZXJzKHRvbmU6IFRvbmVPcHRpb24sIG1vb2Q6IE1vb2RPcHRpb24pOiB2b2lkIHtcbiAgICAgICAgYXBwLnNldFRvbmUodG9uZSk7XG4gICAgICAgIGFwcC5zZXRNb29kKG1vb2QpO1xuICAgICAgfSxcbiAgICAgIGxvY2tNaXgoKTogdm9pZCB7XG4gICAgICAgIGFwcC5sb2NrTWl4KCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgY3VlID0gVEhFQVRFUl9DVUVTW3RoaXMuYWN0SW5kZXhdID8/IFRIRUFURVJfQ1VFU1swXTtcbiAgICBjb25zdCBjbHVlc0luQ3VlID0gY3VlLnNlZ21lbnRzLmZpbHRlcigocykgPT4gQm9vbGVhbihzLmNsdWVJZCkpLmxlbmd0aDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbiA9PT0gJ2ZlZWRiYWNrJyA/ICdwbGF5aW5nJyA6IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBiZXN0U2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMucmV0cmllc1JlbWFpbmluZyArIDEsXG4gICAgICBhY3RJbmRleDogdGhpcy5hY3RJbmRleCxcbiAgICAgIHRvdGFsQWN0czogVEhFQVRFUl9DVUVTLmxlbmd0aCxcbiAgICAgIHJhbms6IGdldERlc2lnbmVyUmFuayh0aGlzLnNjb3JlKSxcbiAgICAgIHRpbWVMZWZ0OiBOdW1iZXIodGhpcy50aW1lTGVmdC50b0ZpeGVkKDIpKSxcbiAgICAgIHNlbGVjdGVkVG9uZTogdGhpcy5zZWxlY3RlZFRvbmUsXG4gICAgICBzZWxlY3RlZE1vb2Q6IHRoaXMuc2VsZWN0ZWRNb29kLFxuICAgICAgY2x1ZXNGb3VuZDogdGhpcy5mb3VuZENsdWVzSW5BY3Quc2l6ZSxcbiAgICAgIGNsdWVzVG90YWw6IGNsdWVzSW5DdWUsXG4gICAgICB0b3RhbENsdWVzRm91bmQ6IHRoaXMudG90YWxDbHVlc0ZvdW5kLFxuICAgICAgdG90YWxDbHVlc1Bvc3NpYmxlOiB0aGlzLnRvdGFsQ2x1ZXNQb3NzaWJsZSxcbiAgICAgIHBlcmZlY3RNaXhlczogdGhpcy5wZXJmZWN0TWl4ZXMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgdG9uZTogdGhpcy5zZWxlY3RlZFRvbmUsXG4gICAgICAgIG1vb2Q6IHRoaXMuc2VsZWN0ZWRNb29kLFxuICAgICAgICBjbHVlc0ZvdW5kOiB0aGlzLmZvdW5kQ2x1ZXNJbkFjdC5zaXplLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5QnV0dG9uKCk7XG5cbiAgICB0aGlzLmFjdEluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnRvdGFsQ2x1ZXNGb3VuZCA9IDA7XG4gICAgdGhpcy5wZXJmZWN0TWl4ZXMgPSAwO1xuICAgIHRoaXMuY2hhbm5lbE1hdGNoZXMgPSAwO1xuICAgIHRoaXMubG9hZEFjdCgwKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZEFjdChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hY3RJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGN1ZSA9IFRIRUFURVJfQ1VFU1t0aGlzLmFjdEluZGV4XTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnRpbWVMZWZ0ID0gY3VlLnRpbWVMaW1pdFNlY29uZHM7XG4gICAgdGhpcy5sYXN0VGlja1dob2xlID0gTWF0aC5jZWlsKHRoaXMudGltZUxlZnQpO1xuICAgIHRoaXMuZm91bmRDbHVlc0luQWN0LmNsZWFyKCk7XG4gICAgdGhpcy5yZXRyaWVzUmVtYWluaW5nID0gMTtcblxuICAgIC8vIFN0YXJ0IGZhZGVycyBhd2F5IGZyb20gdGhlIGFuc3dlciBzbyB0aGUgcGxheWVyIGFjdGl2ZWx5IG1peGVzXG4gICAgY29uc3QgZGVmYXVsdFRvbmVJZHggPSAoVE9ORV9PUFRJT05TLmluZGV4T2YoY3VlLnRhcmdldFRvbmUpICsgMikgJSBUT05FX09QVElPTlMubGVuZ3RoO1xuICAgIGNvbnN0IGRlZmF1bHRNb29kSWR4ID0gKE1PT0RfT1BUSU9OUy5pbmRleE9mKGN1ZS50YXJnZXRNb29kKSArIDIpICUgTU9PRF9PUFRJT05TLmxlbmd0aDtcbiAgICB0aGlzLnNlbGVjdGVkVG9uZSA9IFRPTkVfT1BUSU9OU1tkZWZhdWx0VG9uZUlkeF07XG4gICAgdGhpcy5zZWxlY3RlZE1vb2QgPSBNT09EX09QVElPTlNbZGVmYXVsdE1vb2RJZHhdO1xuXG4gICAgY29uc3QgY2x1ZXNUb3RhbCA9IGN1ZS5zZWdtZW50cy5maWx0ZXIoKHMpID0+IEJvb2xlYW4ocy5jbHVlSWQpKS5sZW5ndGg7XG4gICAgdGhpcy51aS5zaG93UGxheWluZygpO1xuICAgIHRoaXMudWkucmVuZGVyQ3VlKGN1ZSwgdGhpcy5mb3VuZENsdWVzSW5BY3QsIGNsdWVzVG90YWwpO1xuICAgIHRoaXMudWkuc3luY0ZhZGVycyh0aGlzLnNlbGVjdGVkVG9uZSwgdGhpcy5zZWxlY3RlZE1vb2QpO1xuXG4gICAgY29uc3QgZGVja0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvb3RoLWRlY2snKTtcbiAgICBjb25zdCBkZWNrVG9wID0gZGVja0VsID8gZGVja0VsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLnRvcCA6IHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNTY7XG4gICAgY29uc3QgcmF0aW8gPSBNYXRoLm1pbigwLjYyLCBNYXRoLm1heCgwLjM2LCAoZGVja1RvcCArIDYpIC8gTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0KSkpO1xuICAgIHRoaXMuc3RhZ2VTY2VuZT8uc2V0U3RhZ2VIZWlnaHRSYXRpbyhyYXRpbyk7XG4gICAgdGhpcy5zdGFnZVNjZW5lPy5zZXRDdWVQcm9wKGN1ZS5wcm9wS2V5KTtcbiAgICB0aGlzLnN0YWdlU2NlbmU/LmFwcGx5TGlnaHRpbmcodGhpcy5zZWxlY3RlZFRvbmUsIHRoaXMuc2VsZWN0ZWRNb29kKTtcbiAgICB0aGlzLnNvdW5kLnVwZGF0ZUFtYmllbmNlKHRoaXMuc2VsZWN0ZWRUb25lLCB0aGlzLnNlbGVjdGVkTW9vZCk7XG4gICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHNldFRvbmUodG9uZTogVG9uZU9wdGlvbik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRUb25lID09PSB0b25lKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZFRvbmUgPSB0b25lO1xuICAgIGNvbnN0IGlkeCA9IFRPTkVfT1BUSU9OUy5pbmRleE9mKHRvbmUpO1xuICAgIHRoaXMuc291bmQucGxheUZhZGVyQ2xpY2soMC45ICsgaWR4ICogMC4wNik7XG4gICAgdGhpcy51aS5zeW5jRmFkZXJzKHRoaXMuc2VsZWN0ZWRUb25lLCB0aGlzLnNlbGVjdGVkTW9vZCk7XG4gICAgdGhpcy5zdGFnZVNjZW5lPy5hcHBseUxpZ2h0aW5nKHRoaXMuc2VsZWN0ZWRUb25lLCB0aGlzLnNlbGVjdGVkTW9vZCk7XG4gICAgdGhpcy5zb3VuZC51cGRhdGVBbWJpZW5jZSh0aGlzLnNlbGVjdGVkVG9uZSwgdGhpcy5zZWxlY3RlZE1vb2QpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRNb29kKG1vb2Q6IE1vb2RPcHRpb24pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkTW9vZCA9PT0gbW9vZCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRNb29kID0gbW9vZDtcbiAgICBjb25zdCBpZHggPSBNT09EX09QVElPTlMuaW5kZXhPZihtb29kKTtcbiAgICB0aGlzLnNvdW5kLnBsYXlGYWRlckNsaWNrKDAuODggKyBpZHggKiAwLjA2KTtcbiAgICB0aGlzLnVpLnN5bmNGYWRlcnModGhpcy5zZWxlY3RlZFRvbmUsIHRoaXMuc2VsZWN0ZWRNb29kKTtcbiAgICB0aGlzLnN0YWdlU2NlbmU/LmFwcGx5TGlnaHRpbmcodGhpcy5zZWxlY3RlZFRvbmUsIHRoaXMuc2VsZWN0ZWRNb29kKTtcbiAgICB0aGlzLnNvdW5kLnVwZGF0ZUFtYmllbmNlKHRoaXMuc2VsZWN0ZWRUb25lLCB0aGlzLnNlbGVjdGVkTW9vZCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNsdWVUYXAoY2x1ZUlkOiBzdHJpbmcsIF90eXBlOiAndG9uZScgfCAnbW9vZCcsIF9ub3RlOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmZvdW5kQ2x1ZXNJbkFjdC5oYXMoY2x1ZUlkKSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5mb3VuZENsdWVzSW5BY3QuYWRkKGNsdWVJZCk7XG4gICAgdGhpcy50b3RhbENsdWVzRm91bmQrKztcbiAgICB0aGlzLnNjb3JlICs9IDc1O1xuICAgIHRoaXMuc291bmQucGxheUNsdWVGb3VuZCgpO1xuXG4gICAgY29uc3QgY3VlID0gVEhFQVRFUl9DVUVTW3RoaXMuYWN0SW5kZXhdO1xuICAgIGNvbnN0IHRvdGFsID0gY3VlLnNlZ21lbnRzLmZpbHRlcigocykgPT4gQm9vbGVhbihzLmNsdWVJZCkpLmxlbmd0aDtcbiAgICB0aGlzLnVpLnVwZGF0ZUNsdWVDb3VudCh0aGlzLmZvdW5kQ2x1ZXNJbkFjdC5zaXplLCB0b3RhbCk7XG4gICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgbG9ja01peCh0aW1lZE91dCA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBjdWUgPSBUSEVBVEVSX0NVRVNbdGhpcy5hY3RJbmRleF07XG4gICAgY29uc3QgdG9uZU1hdGNoID0gdGhpcy5zZWxlY3RlZFRvbmUgPT09IGN1ZS50YXJnZXRUb25lO1xuICAgIGNvbnN0IG1vb2RNYXRjaCA9IHRoaXMuc2VsZWN0ZWRNb29kID09PSBjdWUudGFyZ2V0TW9vZDtcbiAgICBjb25zdCBpc1BlcmZlY3QgPSB0b25lTWF0Y2ggJiYgbW9vZE1hdGNoO1xuICAgIGNvbnN0IGlzUGFydGlhbCA9ICFpc1BlcmZlY3QgJiYgKHRvbmVNYXRjaCB8fCBtb29kTWF0Y2gpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAnZmVlZGJhY2snO1xuICAgIHRoaXMuc291bmQucGxheVNwb3RsaWdodCgpO1xuXG4gICAgbGV0IGVhcm5lZCA9IDA7XG4gICAgaWYgKHRvbmVNYXRjaCkgZWFybmVkICs9IDIwMDtcbiAgICBpZiAobW9vZE1hdGNoKSBlYXJuZWQgKz0gMjAwO1xuICAgIGlmIChpc1BlcmZlY3QpIHtcbiAgICAgIGNvbnN0IHRpbWVCb251cyA9IE1hdGgucm91bmQodGhpcy50aW1lTGVmdCAqIDMpO1xuICAgICAgZWFybmVkICs9IDE1MCArIHRpbWVCb251cztcbiAgICAgIHRoaXMucGVyZmVjdE1peGVzKys7XG4gICAgICB0aGlzLmNoYW5uZWxNYXRjaGVzICs9IDI7XG4gICAgICB0aGlzLnNjb3JlICs9IGVhcm5lZDtcbiAgICAgIHRoaXMuc291bmQucGxheU92YXRpb24oKTtcbiAgICAgIHRoaXMudWkuZmxhc2hNYXJxdWVlKCk7XG4gICAgICB0aGlzLnVpLnNldFN0YWdlU3RhdHVzKGBTVEFORElORyBPVkFUSU9OIFxcdTIwMjIgJHtnZXREZXNpZ25lclJhbmsodGhpcy5zY29yZSkudG9VcHBlckNhc2UoKX1gLCB0cnVlKTtcbiAgICAgIHRoaXMuc3RhZ2VTY2VuZT8uYXBwbHlMaWdodGluZyhjdWUudGFyZ2V0VG9uZSwgY3VlLnRhcmdldE1vb2QpO1xuICAgICAgdGhpcy5zdGFnZVNjZW5lPy50cmlnZ2VyQ3VlU3BvdGxpZ2h0KHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICBpZiAoaXNQYXJ0aWFsKSB7XG4gICAgICAgIHRoaXMuY2hhbm5lbE1hdGNoZXMgKz0gMTtcbiAgICAgICAgdGhpcy5zY29yZSArPSBlYXJuZWQ7XG4gICAgICB9XG4gICAgICB0aGlzLnNvdW5kLnBsYXlEaXJlY3Rvck5vdGUoKTtcbiAgICAgIHRoaXMudWkuc2V0U3RhZ2VTdGF0dXModGltZWRPdXQgPyAnQ1VSVEFJTiBDQUxMIFxcdTIwMjIgVElNRSBVUCcgOiAnRElSRUNUT1IgTk9URScsIHRydWUpO1xuICAgICAgdGhpcy5zdGFnZVNjZW5lPy50cmlnZ2VyQ3VlU3BvdGxpZ2h0KGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZnJlc2hIdWQoKTtcblxuICAgIGNvbnN0IGNhblJldHJ5ID0gIWlzUGVyZmVjdCAmJiB0aGlzLnJldHJpZXNSZW1haW5pbmcgPiAwICYmICF0aW1lZE91dDtcbiAgICB0aGlzLnVpLnNob3dGZWVkYmFjayh7XG4gICAgICB2ZXJkaWN0OiBpc1BlcmZlY3RcbiAgICAgICAgPyAnU3RhbmRpbmcgT3ZhdGlvbiEnXG4gICAgICAgIDogdGltZWRPdXRcbiAgICAgICAgPyAnQ3VydGFpbiBDYWxsIFJlYWNoZWQnXG4gICAgICAgIDogaXNQYXJ0aWFsXG4gICAgICAgID8gJ0Nsb3NlIE1peCBcdTIwMTQgT25lIENoYW5uZWwgT2ZmJ1xuICAgICAgICA6ICdTdGFnZSBMaWdodHMgTWlzYWxpZ25lZCcsXG4gICAgICB2ZXJkaWN0Q2xhc3M6IGlzUGVyZmVjdCA/ICdwZXJmZWN0JyA6IGlzUGFydGlhbCA/ICdwYXJ0aWFsJyA6ICdtaXNzJyxcbiAgICAgIHBvaW50c1RleHQ6IGVhcm5lZCA+IDAgPyBgKyR7ZWFybmVkfSBQVFNgIDogJyswIFBUUycsXG4gICAgICBzZWxlY3RlZFRvbmU6IHRoaXMuc2VsZWN0ZWRUb25lLFxuICAgICAgdGFyZ2V0VG9uZTogY3VlLnRhcmdldFRvbmUsXG4gICAgICBzZWxlY3RlZE1vb2Q6IHRoaXMuc2VsZWN0ZWRNb29kLFxuICAgICAgdGFyZ2V0TW9vZDogY3VlLnRhcmdldE1vb2QsXG4gICAgICBub3RlOiBpc1BlcmZlY3QgPyBjdWUuZGlyZWN0b3JTdWNjZXNzTm90ZSA6IGN1ZS5kaXJlY3Rvck1pc21hdGNoTm90ZSxcbiAgICAgIGNhblJldHJ5LFxuICAgICAgaXNMYXN0QWN0OiB0aGlzLmFjdEluZGV4ID49IFRIRUFURVJfQ1VFUy5sZW5ndGggLSAxLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXRyeUN1cnJlbnRDdWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAnZmVlZGJhY2snIHx8IHRoaXMucmV0cmllc1JlbWFpbmluZyA8PSAwKSByZXR1cm47XG4gICAgdGhpcy5yZXRyaWVzUmVtYWluaW5nLS07XG4gICAgdGhpcy5zb3VuZC5wbGF5QnV0dG9uKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KHRoaXMudGltZUxlZnQsIDIwKTtcbiAgICB0aGlzLmxhc3RUaWNrV2hvbGUgPSBNYXRoLmNlaWwodGhpcy50aW1lTGVmdCk7XG4gICAgdGhpcy51aS5zaG93UGxheWluZygpO1xuICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlQWN0KCk6IHZvaWQge1xuICAgIHRoaXMuc291bmQucGxheUJ1dHRvbigpO1xuICAgIGlmICh0aGlzLmFjdEluZGV4ICsgMSA8IFRIRUFURVJfQ1VFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMubG9hZEFjdCh0aGlzLmFjdEluZGV4ICsgMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmluaXNoU2hvdygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU2hvdygpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGU8U2F2ZWRTdGF0cz4oU0FWRV9LRVksIHsgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSB9KTtcbiAgICB9XG5cbiAgICBjb25zdCB0b3RhbENoYW5uZWxzID0gVEhFQVRFUl9DVUVTLmxlbmd0aCAqIDI7XG4gICAgY29uc3QgYWNjdXJhY3lQY3QgPSBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHRoaXMuY2hhbm5lbE1hdGNoZXMgLyB0b3RhbENoYW5uZWxzKSAqIDEwMCkpO1xuICAgIGNvbnN0IHJhbmsgPSBnZXREZXNpZ25lclJhbmsodGhpcy5zY29yZSk7XG5cbiAgICB0aGlzLnNvdW5kLnBsYXlPdmF0aW9uKCk7XG4gICAgdGhpcy51aS5mbGFzaE1hcnF1ZWUoKTtcbiAgICB0aGlzLnN0YWdlU2NlbmU/LnRyaWdnZXJDdWVTcG90bGlnaHQodHJ1ZSk7XG4gICAgdGhpcy51aS5zZXRTdGFnZVN0YXR1cyhgQ1VSVEFJTiBDQUxMIFxcdTIwMjIgJHtyYW5rLnRvVXBwZXJDYXNlKCl9YCwgdHJ1ZSk7XG4gICAgdGhpcy51aS5zaG93U3VtbWFyeSh7XG4gICAgICByYW5rLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBiZXN0U2NvcmU6IHRoaXMuYmVzdFNjb3JlLFxuICAgICAgYWNjdXJhY3lQY3QsXG4gICAgICBjbHVlc0ZvdW5kOiB0aGlzLnRvdGFsQ2x1ZXNGb3VuZCxcbiAgICAgIGNsdWVzUG9zc2libGU6IHRoaXMudG90YWxDbHVlc1Bvc3NpYmxlLFxuICAgIH0pO1xuICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGN1ZSA9IFRIRUFURVJfQ1VFU1t0aGlzLmFjdEluZGV4XSA/PyBUSEVBVEVSX0NVRVNbMF07XG4gICAgdGhpcy51aS51cGRhdGVIdWQoXG4gICAgICBgJHtjdWUuYWN0TnVtYmVyfSAvIFZJYCxcbiAgICAgIGdldERlc2lnbmVyUmFuayh0aGlzLnNjb3JlKSxcbiAgICAgIHRoaXMuc2NvcmUsXG4gICAgICB0aGlzLnRpbWVMZWZ0LFxuICAgICAgdGhpcy5zb3VuZC5pc011dGVkKClcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVLZXlEb3duKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdmZWVkYmFjaycgJiYgZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuYWR2YW5jZUFjdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5sb2NrTWl4KCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTWF0aC5tYXgoMCwgVE9ORV9PUFRJT05TLmluZGV4T2YodGhpcy5zZWxlY3RlZFRvbmUpIC0gMSk7XG4gICAgICAgIHRoaXMuc2V0VG9uZShUT05FX09QVElPTlNbaWR4XSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE1hdGgubWluKFRPTkVfT1BUSU9OUy5sZW5ndGggLSAxLCBUT05FX09QVElPTlMuaW5kZXhPZih0aGlzLnNlbGVjdGVkVG9uZSkgKyAxKTtcbiAgICAgICAgdGhpcy5zZXRUb25lKFRPTkVfT1BUSU9OU1tpZHhdKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1VwJyB8fCBlLmtleSA9PT0gJ3cnIHx8IGUua2V5ID09PSAnVycpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gTWF0aC5taW4oTU9PRF9PUFRJT05TLmxlbmd0aCAtIDEsIE1PT0RfT1BUSU9OUy5pbmRleE9mKHRoaXMuc2VsZWN0ZWRNb29kKSArIDEpO1xuICAgICAgICB0aGlzLnNldE1vb2QoTU9PRF9PUFRJT05TW2lkeF0pO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdzJyB8fCBlLmtleSA9PT0gJ1MnKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IE1hdGgubWF4KDAsIE1PT0RfT1BUSU9OUy5pbmRleE9mKHRoaXMuc2VsZWN0ZWRNb29kKSAtIDEpO1xuICAgICAgICB0aGlzLnNldE1vb2QoTU9PRF9PUFRJT05TW2lkeF0pO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duIC09IGR0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzLmZpbmQoKHApID0+IHAgJiYgcC5jb25uZWN0ZWQpO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheDAgPSBwYWQuYXhlc1swXSA/PyAwO1xuICAgIGNvbnN0IGF4MSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgY29uc3QgYnRuQSA9IHBhZC5idXR0b25zWzBdPy5wcmVzc2VkO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIGJ0bkEpIHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2ZlZWRiYWNrJyAmJiBidG5BKSB7XG4gICAgICB0aGlzLmFkdmFuY2VBY3QoKTtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4zNTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIGJ0bkEpIHtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoYnRuQSkge1xuICAgICAgICB0aGlzLmxvY2tNaXgoKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM1O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoTWF0aC5hYnMoYXgwKSA+IDAuNTUpIHtcbiAgICAgICAgY29uc3QgZGlyID0gYXgwID4gMCA/IDEgOiAtMTtcbiAgICAgICAgY29uc3QgaWR4ID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgICAgVE9ORV9PUFRJT05TLmluZGV4T2YodGhpcy5zZWxlY3RlZFRvbmUpICsgZGlyLFxuICAgICAgICAgIDAsXG4gICAgICAgICAgVE9ORV9PUFRJT05TLmxlbmd0aCAtIDFcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5zZXRUb25lKFRPTkVfT1BUSU9OU1tpZHhdKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjIyO1xuICAgICAgfSBlbHNlIGlmIChNYXRoLmFicyhheDEpID4gMC41NSkge1xuICAgICAgICBjb25zdCBkaXIgPSBheDEgPiAwID8gMSA6IC0xO1xuICAgICAgICBjb25zdCBpZHggPSBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgICAgICBNT09EX09QVElPTlMuaW5kZXhPZih0aGlzLnNlbGVjdGVkTW9vZCkgKyBkaXIsXG4gICAgICAgICAgMCxcbiAgICAgICAgICBNT09EX09QVElPTlMubGVuZ3RoIC0gMVxuICAgICAgICApO1xuICAgICAgICB0aGlzLnNldE1vb2QoTU9PRF9PUFRJT05TW2lkeF0pO1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjI7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSBkdCk7XG4gICAgICBjb25zdCB3aG9sZSA9IE1hdGguY2VpbCh0aGlzLnRpbWVMZWZ0KTtcbiAgICAgIGlmICh3aG9sZSAhPT0gdGhpcy5sYXN0VGlja1dob2xlKSB7XG4gICAgICAgIHRoaXMubGFzdFRpY2tXaG9sZSA9IHdob2xlO1xuICAgICAgICBpZiAod2hvbGUgPD0gMTAgJiYgd2hvbGUgPiAwKSB7XG4gICAgICAgICAgdGhpcy5zb3VuZC5wbGF5VGljayh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlZnJlc2hIdWQoKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5sb2NrTWl4KHRydWUpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB0b25lRW5lcmd5ID0gVE9ORV9MSUdIVElOR1t0aGlzLnNlbGVjdGVkVG9uZV0ud2FybXRoO1xuICAgICAgY29uc3QgbW9vZEVuZXJneSA9IE1PT0RfTElHSFRJTkdbdGhpcy5zZWxlY3RlZE1vb2RdLmludGVuc2l0eTtcbiAgICAgIHRoaXMudWkudXBkYXRlTWV0ZXJzKHRoaXMuZWxhcHNlZCwgdG9uZUVuZXJneSwgbW9vZEVuZXJneSk7XG4gICAgfVxuXG4gICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3Aobm93OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgKG5vdyAtIHRoaXMubGFzdFJhZlRpbWUpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdFJhZlRpbWUgPSBub3c7XG4gICAgdGhpcy5zdGVwKGR0KTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKHQpID0+IHRoaXMubG9vcCh0KSk7XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IERpY3Rpb25EaW1tZXJBcHAoKTtcbnZvaWQgYXBwLmJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQ3VlRGF0YSwgTGlnaHRpbmdQcm9maWxlLCBNb29kT3B0aW9uLCBUb25lT3B0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVE9ORV9PUFRJT05TOiBUb25lT3B0aW9uW10gPSBbXG4gICdTYXJjYXN0aWMnLFxuICAnUmV2ZXJlbnQnLFxuICAnQW54aW91cycsXG4gICdQbGF5ZnVsJyxcbiAgJ0N5bmljYWwnLFxuXTtcblxuZXhwb3J0IGNvbnN0IE1PT0RfT1BUSU9OUzogTW9vZE9wdGlvbltdID0gW1xuICAnRWVyaWUnLFxuICAnVHJpdW1waGFudCcsXG4gICdNZWxhbmNob2xpYycsXG4gICdUZW5zZScsXG4gICdXaGltc2ljYWwnLFxuXTtcblxuZXhwb3J0IGNvbnN0IFRPTkVfTElHSFRJTkc6IFJlY29yZDxUb25lT3B0aW9uLCB7IGJlYW1Db2xvcjogbnVtYmVyOyB3YXJtdGg6IG51bWJlciB9PiA9IHtcbiAgU2FyY2FzdGljOiB7IGJlYW1Db2xvcjogMHhmZjcwYTYsIHdhcm10aDogMC41NSB9LFxuICBSZXZlcmVudDogeyBiZWFtQ29sb3I6IDB4ZmZkZjhlLCB3YXJtdGg6IDAuOSB9LFxuICBBbnhpb3VzOiB7IGJlYW1Db2xvcjogMHhmZjZiNGEsIHdhcm10aDogMC42NSB9LFxuICBQbGF5ZnVsOiB7IGJlYW1Db2xvcjogMHhmZmI4NGQsIHdhcm10aDogMC44NSB9LFxuICBDeW5pY2FsOiB7IGJlYW1Db2xvcjogMHg5YWE2YjgsIHdhcm10aDogMC4zNSB9LFxufTtcblxuZXhwb3J0IGNvbnN0IE1PT0RfTElHSFRJTkc6IFJlY29yZDxNb29kT3B0aW9uLCBMaWdodGluZ1Byb2ZpbGU+ID0ge1xuICBFZXJpZToge1xuICAgIHdhc2hDb2xvcjogMHgyMDRkNDksXG4gICAgYmVhbUNvbG9yOiAweDU2ZTBjMixcbiAgICBpbnRlbnNpdHk6IDAuNjIsXG4gICAgcGFydGljbGVTdHlsZTogJ21pc3QnLFxuICAgIGNob3JkSHo6IFsxNDYuODMsIDE3NC42MSwgMjA3LjY1XSwgLy8gRCBkaW1pbmlzaGVkXG4gIH0sXG4gIFRyaXVtcGhhbnQ6IHtcbiAgICB3YXNoQ29sb3I6IDB4NmI0NTE4LFxuICAgIGJlYW1Db2xvcjogMHhmZmQxNjYsXG4gICAgaW50ZW5zaXR5OiAwLjkyLFxuICAgIHBhcnRpY2xlU3R5bGU6ICdzdGFycycsXG4gICAgY2hvcmRIejogWzE5Ni4wLCAyNDYuOTQsIDI5My42Nl0sIC8vIEcgbWFqb3JcbiAgfSxcbiAgTWVsYW5jaG9saWM6IHtcbiAgICB3YXNoQ29sb3I6IDB4MWUyYzRhLFxuICAgIGJlYW1Db2xvcjogMHg3NmE5ZTAsXG4gICAgaW50ZW5zaXR5OiAwLjU4LFxuICAgIHBhcnRpY2xlU3R5bGU6ICdyYWluJyxcbiAgICBjaG9yZEh6OiBbMTY0LjgxLCAxOTYuMCwgMjQ2Ljk0XSwgLy8gRSBtaW5vclxuICB9LFxuICBUZW5zZToge1xuICAgIHdhc2hDb2xvcjogMHg1NDFiMjUsXG4gICAgYmVhbUNvbG9yOiAweGZmNTk2NCxcbiAgICBpbnRlbnNpdHk6IDAuNzgsXG4gICAgcGFydGljbGVTdHlsZTogJ3NwYXJrcycsXG4gICAgY2hvcmRIejogWzEzOC41OSwgMTg1LjAsIDIwNy42NV0sIC8vIEMjIHN1czQvdGVuc2lvblxuICB9LFxuICBXaGltc2ljYWw6IHtcbiAgICB3YXNoQ29sb3I6IDB4NGIyYTVjLFxuICAgIGJlYW1Db2xvcjogMHhmNGE4ZmYsXG4gICAgaW50ZW5zaXR5OiAwLjg0LFxuICAgIHBhcnRpY2xlU3R5bGU6ICdtb3RlcycsXG4gICAgY2hvcmRIejogWzIyMC4wLCAyNzcuMTgsIDMyOS42M10sIC8vIEEgbWFqb3IgYnJpZ2h0XG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgREVTSUdORVJfUkFOS1M6IHsgbWluU2NvcmU6IG51bWJlcjsgdGl0bGU6IHN0cmluZyB9W10gPSBbXG4gIHsgbWluU2NvcmU6IDAsIHRpdGxlOiAnQXBwcmVudGljZSBUZWNoJyB9LFxuICB7IG1pblNjb3JlOiA4MDAsIHRpdGxlOiAnQm9vdGggT3BlcmF0b3InIH0sXG4gIHsgbWluU2NvcmU6IDE2MDAsIHRpdGxlOiAnTGlnaHRpbmcgRGlyZWN0b3InIH0sXG4gIHsgbWluU2NvcmU6IDI0MDAsIHRpdGxlOiAnTWFzdGVyIE1peGVyJyB9LFxuICB7IG1pblNjb3JlOiAzMTAwLCB0aXRsZTogJ1N0YWdlIE1hZXN0cm8nIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0RGVzaWduZXJSYW5rKHNjb3JlOiBudW1iZXIpOiBzdHJpbmcge1xuICBsZXQgcmFuayA9IERFU0lHTkVSX1JBTktTWzBdLnRpdGxlO1xuICBmb3IgKGNvbnN0IHRpZXIgb2YgREVTSUdORVJfUkFOS1MpIHtcbiAgICBpZiAoc2NvcmUgPj0gdGllci5taW5TY29yZSkgcmFuayA9IHRpZXIudGl0bGU7XG4gIH1cbiAgcmV0dXJuIHJhbms7XG59XG5cbmV4cG9ydCBjb25zdCBUSEVBVEVSX0NVRVM6IEN1ZURhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnYWN0MScsXG4gICAgYWN0TnVtYmVyOiAnQUNUIEknLFxuICAgIHRpdGxlOiAnQWN0IEkgXHUyMDE0IFRoZSBDbG9ja3dvcmsgQ29uc2VydmF0b3J5JyxcbiAgICBwcm9wS2V5OiAncHJvcF9jb25zZXJ2YXRvcnknLFxuICAgIHRpbWVMaW1pdFNlY29uZHM6IDQ1LFxuICAgIHRhcmdldFRvbmU6ICdQbGF5ZnVsJyxcbiAgICB0YXJnZXRNb29kOiAnV2hpbXNpY2FsJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0ZXh0OiAnQnJhc3MgYnV0dGVyZmxpZXMgJyB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAndHVtYmxlZCcsXG4gICAgICAgIGNsdWVJZDogJ2MxXzEnLFxuICAgICAgICBjbHVlVHlwZTogJ3RvbmUnLFxuICAgICAgICBjbHVlTm90ZTogJ1RvbmU6IFwidHVtYmxlZFwiIGNhcnJpZXMgYSBsaWdodGhlYXJ0ZWQsIHBsYXlmdWwgYXR0aXR1ZGUuJyxcbiAgICAgIH0sXG4gICAgICB7IHRleHQ6ICcgY2x1bXNpbHkgb3V0IG9mIHRoZSB0ZWFwb3QsICcgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ2dpZ2dsaW5nJyxcbiAgICAgICAgY2x1ZUlkOiAnYzFfMicsXG4gICAgICAgIGNsdWVUeXBlOiAndG9uZScsXG4gICAgICAgIGNsdWVOb3RlOiAnVG9uZTogXCJnaWdnbGluZ1wiIHNob3dzIHRoZSBuYXJyYXRvclx1MjAxOXMgYW11c2VkLCBwbGF5ZnVsIHZvaWNlLicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIGluIHRpbnkgY2hpbWVzIGFzIHRoZXkgc3dpcmxlZCBiZW5lYXRoICcgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ2dsb3dpbmcgYW1iZXIgbGFudGVybnMnLFxuICAgICAgICBjbHVlSWQ6ICdjMV8zJyxcbiAgICAgICAgY2x1ZVR5cGU6ICdtb29kJyxcbiAgICAgICAgY2x1ZU5vdGU6ICdNb29kOiBcImdsb3dpbmcgYW1iZXIgbGFudGVybnNcIiBjcmVhdGVzIGEgd2FybSwgd2hpbXNpY2FsIGF0bW9zcGhlcmUuJyxcbiAgICAgIH0sXG4gICAgICB7IHRleHQ6ICcgdGhhdCBwYWludGVkIHRoZSBnbGFzc2hvdXNlIGluIGhvbmV5ZWQgbGlnaHQuJyB9LFxuICAgIF0sXG4gICAgZGlyZWN0b3JTdWNjZXNzTm90ZTpcbiAgICAgICdTcG90IG9uISBMaWdodGhlYXJ0ZWQgdmVyYnMgbGlrZSBcInR1bWJsZWRcIiBhbmQgXCJnaWdnbGluZ1wiIHNob3cgYSBQbGF5ZnVsIG5hcnJhdG9yLCB3aGlsZSBcImdsb3dpbmcgYW1iZXIgbGFudGVybnNcIiB3cmFwcyB0aGUgYXVkaWVuY2UgaW4gYSBXaGltc2ljYWwgbW9vZC4nLFxuICAgIGRpcmVjdG9yTWlzbWF0Y2hOb3RlOlxuICAgICAgJ0xvb2sgY2xvc2VseSBhdCB0aGUgZGljdGlvbjogXCJ0dW1ibGVkXCIgYW5kIFwiZ2lnZ2xpbmdcIiBzaWduYWwgYSBQbGF5ZnVsIFRvbmUsIHdoaWxlIHRoZSBcImdsb3dpbmcgYW1iZXIgbGFudGVybnNcIiBldm9rZSBhIFdoaW1zaWNhbCBNb29kLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FjdDInLFxuICAgIGFjdE51bWJlcjogJ0FDVCBJSScsXG4gICAgdGl0bGU6ICdBY3QgSUkgXHUyMDE0IFRoZSBIb2xsb3cgTWFub3InLFxuICAgIHByb3BLZXk6ICdwcm9wX21hbm9yJyxcbiAgICB0aW1lTGltaXRTZWNvbmRzOiA0NSxcbiAgICB0YXJnZXRUb25lOiAnQW54aW91cycsXG4gICAgdGFyZ2V0TW9vZDogJ0VlcmllJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0ZXh0OiAnSSAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdjbHV0Y2hlZCcsXG4gICAgICAgIGNsdWVJZDogJ2MyXzEnLFxuICAgICAgICBjbHVlVHlwZTogJ3RvbmUnLFxuICAgICAgICBjbHVlTm90ZTogJ1RvbmU6IFwiY2x1dGNoZWRcIiByZXZlYWxzIG5lcnZvdXMsIHVyZ2VudCB0ZW5zaW9uLicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIHRoZSBydXN0ZWQgbGF0Y2gsIG15IGJyZWF0aCAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdmYWx0ZXJpbmcnLFxuICAgICAgICBjbHVlSWQ6ICdjMl8yJyxcbiAgICAgICAgY2x1ZVR5cGU6ICd0b25lJyxcbiAgICAgICAgY2x1ZU5vdGU6ICdUb25lOiBcImZhbHRlcmluZ1wiIHNpZ25hbHMgYW4gQW54aW91cyBuYXJyYXRvci4nLFxuICAgICAgfSxcbiAgICAgIHsgdGV4dDogJyBhcyAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdjb2J3ZWJiZWQgc2hhZG93cyBjcmVwdCcsXG4gICAgICAgIGNsdWVJZDogJ2MyXzMnLFxuICAgICAgICBjbHVlVHlwZTogJ21vb2QnLFxuICAgICAgICBjbHVlTm90ZTogJ01vb2Q6IFwiY29id2ViYmVkIHNoYWRvd3MgY3JlcHRcIiBjaGlsbHMgdGhlIHJlYWRlciB3aXRoIGFuIEVlcmllIG1vb2QuJyxcbiAgICAgIH0sXG4gICAgICB7IHRleHQ6ICcgYWNyb3NzIHRoZSBmbG9vcmJvYXJkcyBsaWtlIGZpbmdlcnMgcmVhY2hpbmcgZnJvbSB0aGUgZGFyay4nIH0sXG4gICAgXSxcbiAgICBkaXJlY3RvclN1Y2Nlc3NOb3RlOlxuICAgICAgJ0NoaWxsaW5nIHByZWNpc2lvbiEgXCJDbHV0Y2hlZFwiIGFuZCBcImZhbHRlcmluZ1wiIHJldmVhbCBhbiBBbnhpb3VzIG5hcnJhdG9yLCB3aGlsZSBcImNvYndlYmJlZCBzaGFkb3dzIGNyZXB0XCIgaW1tZXJzZXMgdGhlIGF1ZGllbmNlIGluIGFuIEVlcmllIG1vb2QuJyxcbiAgICBkaXJlY3Rvck1pc21hdGNoTm90ZTpcbiAgICAgICdTZXBhcmF0ZSBhdHRpdHVkZSBmcm9tIHNldHRpbmc6IFwiY2x1dGNoZWRcIiBhbmQgXCJmYWx0ZXJpbmdcIiBzaG93IGFuIEFueGlvdXMgVG9uZSwgd2hpbGUgXCJjb2J3ZWJiZWQgc2hhZG93cyBjcmVwdFwiIGNyZWF0ZXMgYW4gRWVyaWUgTW9vZC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhY3QzJyxcbiAgICBhY3ROdW1iZXI6ICdBQ1QgSUlJJyxcbiAgICB0aXRsZTogJ0FjdCBJSUkgXHUyMDE0IFRoZSBHaWxkZWQgRGVjcmVlJyxcbiAgICBwcm9wS2V5OiAncHJvcF9kZWNyZWVfZGVzaycsXG4gICAgdGltZUxpbWl0U2Vjb25kczogNDUsXG4gICAgdGFyZ2V0VG9uZTogJ1NhcmNhc3RpYycsXG4gICAgdGFyZ2V0TW9vZDogJ1RlbnNlJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0ZXh0OiAnSG93ICcgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ2dlbmVyb3VzbHknLFxuICAgICAgICBjbHVlSWQ6ICdjM18xJyxcbiAgICAgICAgY2x1ZVR5cGU6ICd0b25lJyxcbiAgICAgICAgY2x1ZU5vdGU6ICdUb25lOiBcImdlbmVyb3VzbHlcIiBpcyBpcm9uaWMgcHJhaXNlXHUyMDE0Y2xhc3NpYyBTYXJjYXN0aWMgZGljdGlvbi4nLFxuICAgICAgfSxcbiAgICAgIHsgdGV4dDogJyB0aGUgRHVrZSAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdib2FzdGVkJyxcbiAgICAgICAgY2x1ZUlkOiAnYzNfMicsXG4gICAgICAgIGNsdWVUeXBlOiAndG9uZScsXG4gICAgICAgIGNsdWVOb3RlOiAnVG9uZTogXCJib2FzdGVkXCIgbW9ja3MgdGhlIER1a2VcdTIwMTlzIGhvbGxvdyBwcmlkZS4nLFxuICAgICAgfSxcbiAgICAgIHsgdGV4dDogJyBvZiBoaXMgcGFwZXIgY3Jvd24gd2hpbGUgJyB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnc3Rvcm0gZHJ1bXMgcmF0dGxlZCcsXG4gICAgICAgIGNsdWVJZDogJ2MzXzMnLFxuICAgICAgICBjbHVlVHlwZTogJ21vb2QnLFxuICAgICAgICBjbHVlTm90ZTogJ01vb2Q6IFwic3Rvcm0gZHJ1bXMgcmF0dGxlZFwiIGJ1aWxkcyBhIFRlbnNlLCBoaWdoLXN0YWtlcyBhdG1vc3BoZXJlLicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIHRoZSBsb2NrZWQgcGFsYWNlIGRvb3JzIGFuZCBndWFyZHMgdGlnaHRlbmVkIHRoZWlyIGdyaXAgb24gZXZlcnkgc3BlYXIuJyB9LFxuICAgIF0sXG4gICAgZGlyZWN0b3JTdWNjZXNzTm90ZTpcbiAgICAgICdCcmlsbGlhbnQgY29udHJhc3QhIElyb25pYyBwcmFpc2UgKFwiZ2VuZXJvdXNseVwiLCBcImJvYXN0ZWRcIikgbmFpbHMgdGhlIFNhcmNhc3RpYyB0b25lLCB3aGlsZSBcInN0b3JtIGRydW1zIHJhdHRsZWRcIiBhbmQgbG9ja2VkIGRvb3JzIGJ1aWxkIGEgVGVuc2UgbW9vZC4nLFxuICAgIGRpcmVjdG9yTWlzbWF0Y2hOb3RlOlxuICAgICAgJ05vdGljZSB0aGUgY29udHJhc3Q6IG1vY2tpbmcgZGljdGlvbiAoXCJnZW5lcm91c2x5XCIsIFwiYm9hc3RlZFwiKSBzZXRzIGEgU2FyY2FzdGljIFRvbmUsIHdoaWxlIFwic3Rvcm0gZHJ1bXMgcmF0dGxlZFwiIGFuZCBncmlwcGluZyBzcGVhcnMgY3JlYXRlIGEgVGVuc2UgTW9vZC4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdhY3Q0JyxcbiAgICBhY3ROdW1iZXI6ICdBQ1QgSVYnLFxuICAgIHRpdGxlOiAnQWN0IElWIFx1MjAxNCBUaGUgRm9nYm91bmQgUGllcicsXG4gICAgcHJvcEtleTogJ3Byb3BfaGFyYm9yX3BpZXInLFxuICAgIHRpbWVMaW1pdFNlY29uZHM6IDQ1LFxuICAgIHRhcmdldFRvbmU6ICdSZXZlcmVudCcsXG4gICAgdGFyZ2V0TW9vZDogJ01lbGFuY2hvbGljJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0ZXh0OiAnV2UgJyB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnYm93ZWQnLFxuICAgICAgICBjbHVlSWQ6ICdjNF8xJyxcbiAgICAgICAgY2x1ZVR5cGU6ICd0b25lJyxcbiAgICAgICAgY2x1ZU5vdGU6ICdUb25lOiBcImJvd2VkXCIgZXhwcmVzc2VzIGRlZXAsIHNvbGVtbiByZXNwZWN0LicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIGJlc2lkZSB0aGUgJyB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnd2VhdGhlcmVkJyxcbiAgICAgICAgY2x1ZUlkOiAnYzRfMicsXG4gICAgICAgIGNsdWVUeXBlOiAndG9uZScsXG4gICAgICAgIGNsdWVOb3RlOiAnVG9uZTogXCJ3ZWF0aGVyZWRcIiBob25vcnMgZW5kdXJpbmcgYWdlIHdpdGggUmV2ZXJlbnQgYXdlLicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIGJlbGwsIGxpc3RlbmluZyB0byAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdwYWxlIHRpZGV3YXRlciBzaWdoJyxcbiAgICAgICAgY2x1ZUlkOiAnYzRfMycsXG4gICAgICAgIGNsdWVUeXBlOiAnbW9vZCcsXG4gICAgICAgIGNsdWVOb3RlOiAnTW9vZDogXCJwYWxlIHRpZGV3YXRlciBzaWdoXCIgYmF0aGVzIHRoZSBzY2VuZSBpbiBhIE1lbGFuY2hvbGljIG1vb2QuJyxcbiAgICAgIH0sXG4gICAgICB7IHRleHQ6ICcgYWdhaW5zdCBlbXB0eSBwaWxpbmdzIHdoZXJlIHRoZSBsYXN0IGZlcnJ5IGhhZCB2YW5pc2hlZCBpbnRvIGdyYXkgbWlzdC4nIH0sXG4gICAgXSxcbiAgICBkaXJlY3RvclN1Y2Nlc3NOb3RlOlxuICAgICAgJ0RlZXBseSBtb3ZpbmcgbWl4ISBcIkJvd2VkXCIgYW5kIFwid2VhdGhlcmVkXCIgc2hvdyBhIFJldmVyZW50IGF0dGl0dWRlLCB3aGlsZSBcInBhbGUgdGlkZXdhdGVyIHNpZ2hcIiBhbmQgZ3JheSBtaXN0IGxlYXZlIHRoZSByZWFkZXIgaW4gYSBNZWxhbmNob2xpYyBtb29kLicsXG4gICAgZGlyZWN0b3JNaXNtYXRjaE5vdGU6XG4gICAgICAnTG9vayBhdCBob3cgcmVzcGVjdCBtZWV0cyBzb3Jyb3c6IFwiYm93ZWRcIiBhbmQgXCJ3ZWF0aGVyZWRcIiBjb252ZXkgYSBSZXZlcmVudCBUb25lLCB3aGlsZSBcInBhbGUgdGlkZXdhdGVyIHNpZ2hcIiBhbmQgZ3JheSBtaXN0IGVzdGFibGlzaCBhIE1lbGFuY2hvbGljIE1vb2QuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWN0NScsXG4gICAgYWN0TnVtYmVyOiAnQUNUIFYnLFxuICAgIHRpdGxlOiAnQWN0IFYgXHUyMDE0IFRoZSBCZWFjb24gb24gdGhlIENsaWZmJyxcbiAgICBwcm9wS2V5OiAncHJvcF9saWdodGhvdXNlJyxcbiAgICB0aW1lTGltaXRTZWNvbmRzOiA0NSxcbiAgICB0YXJnZXRUb25lOiAnUmV2ZXJlbnQnLFxuICAgIHRhcmdldE1vb2Q6ICdUcml1bXBoYW50JyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0ZXh0OiAnV2l0aCAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdzdGVhZGZhc3QnLFxuICAgICAgICBjbHVlSWQ6ICdjNV8xJyxcbiAgICAgICAgY2x1ZVR5cGU6ICd0b25lJyxcbiAgICAgICAgY2x1ZU5vdGU6ICdUb25lOiBcInN0ZWFkZmFzdFwiIHNob3dzIGFkbWlyaW5nLCBSZXZlcmVudCByZXNwZWN0LicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIGdyYWNlLCB0aGUga2VlcGVyICcgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ2xpZnRlZCcsXG4gICAgICAgIGNsdWVJZDogJ2M1XzInLFxuICAgICAgICBjbHVlVHlwZTogJ3RvbmUnLFxuICAgICAgICBjbHVlTm90ZTogJ1RvbmU6IFwibGlmdGVkXCIgdHJlYXRzIHRoZSBrZWVwZXJcdTIwMTlzIGFjdCB3aXRoIHNvbGVtbiBhZG1pcmF0aW9uLicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIHRoZSBibGF6aW5nIGxlbnMgdW50aWwgJyB9LFxuICAgICAge1xuICAgICAgICB0ZXh0OiAnZ29sZGVuIGJlYW1zIHNoYXR0ZXJlZCcsXG4gICAgICAgIGNsdWVJZDogJ2M1XzMnLFxuICAgICAgICBjbHVlVHlwZTogJ21vb2QnLFxuICAgICAgICBjbHVlTm90ZTogJ01vb2Q6IFwiZ29sZGVuIGJlYW1zIHNoYXR0ZXJlZFwiIGZpbGxzIHRoZSBoYWxsIHdpdGggYSBUcml1bXBoYW50IG1vb2QuJyxcbiAgICAgIH0sXG4gICAgICB7IHRleHQ6ICcgdGhlIGdhbGUgYW5kIGd1aWRlZCBldmVyeSBob21ld2FyZCBzYWlsIGludG8gaGFyYm9yLicgfSxcbiAgICBdLFxuICAgIGRpcmVjdG9yU3VjY2Vzc05vdGU6XG4gICAgICAnUmFkaWFudCBjdWVzISBBZG1pcmluZyBkaWN0aW9uIChcInN0ZWFkZmFzdFwiLCBcImxpZnRlZFwiKSByZWZsZWN0cyBhIFJldmVyZW50IHRvbmUsIHdoaWxlIFwiZ29sZGVuIGJlYW1zIHNoYXR0ZXJlZFwiIGxpZnRzIHRoZSBhdWRpZW5jZSBpbnRvIGEgVHJpdW1waGFudCBtb29kLicsXG4gICAgZGlyZWN0b3JNaXNtYXRjaE5vdGU6XG4gICAgICAnTm90aWNlIHRoZSBwYWlyaW5nOiBcInN0ZWFkZmFzdFwiIGFuZCBcImxpZnRlZFwiIHNob3cgYSBSZXZlcmVudCBUb25lIHRvd2FyZCB0aGUga2VlcGVyLCB3aGlsZSBcImdvbGRlbiBiZWFtcyBzaGF0dGVyZWRcIiBjcmVhdGVzIGEgVHJpdW1waGFudCBNb29kLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2FjdDYnLFxuICAgIGFjdE51bWJlcjogJ0FDVCBWSScsXG4gICAgdGl0bGU6ICdBY3QgVkkgXHUyMDE0IFRoZSBNYXJibGUgRW5jb3JlJyxcbiAgICBwcm9wS2V5OiAncHJvcF9nYWxhX3BlZGVzdGFsJyxcbiAgICB0aW1lTGltaXRTZWNvbmRzOiA0NSxcbiAgICB0YXJnZXRUb25lOiAnQ3luaWNhbCcsXG4gICAgdGFyZ2V0TW9vZDogJ0VlcmllJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgeyB0ZXh0OiAnQW5vdGhlciAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdob2xsb3cnLFxuICAgICAgICBjbHVlSWQ6ICdjNl8xJyxcbiAgICAgICAgY2x1ZVR5cGU6ICd0b25lJyxcbiAgICAgICAgY2x1ZU5vdGU6ICdUb25lOiBcImhvbGxvd1wiIHJldmVhbHMgYSBqYWRlZCwgQ3luaWNhbCBwZXJzcGVjdGl2ZS4nLFxuICAgICAgfSxcbiAgICAgIHsgdGV4dDogJyBtZWRhbCBmb3IgYW5vdGhlciAnIH0sXG4gICAgICB7XG4gICAgICAgIHRleHQ6ICdzY2hlbWluZycsXG4gICAgICAgIGNsdWVJZDogJ2M2XzInLFxuICAgICAgICBjbHVlVHlwZTogJ3RvbmUnLFxuICAgICAgICBjbHVlTm90ZTogJ1RvbmU6IFwic2NoZW1pbmdcIiBzaG93cyBkaXN0cnVzdGZ1bCwgQ3luaWNhbCBkaWN0aW9uLicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIGJhcm9uLCBnbGVhbWluZyBiZW5lYXRoICcgfSxcbiAgICAgIHtcbiAgICAgICAgdGV4dDogJ2ZsaWNrZXJpbmcgZ2FzbGlnaHQnLFxuICAgICAgICBjbHVlSWQ6ICdjNl8zJyxcbiAgICAgICAgY2x1ZVR5cGU6ICdtb29kJyxcbiAgICAgICAgY2x1ZU5vdGU6ICdNb29kOiBcImZsaWNrZXJpbmcgZ2FzbGlnaHRcIiBjYXN0cyBhbiB1bnNldHRsaW5nLCBFZXJpZSBhdG1vc3BoZXJlLicsXG4gICAgICB9LFxuICAgICAgeyB0ZXh0OiAnIHdoaWxlIHZlbHZldCBjdXJ0YWlucyB3aGlzcGVyZWQgc2VjcmV0cyBubyBvbmUgZGFyZWQgcmVwZWF0LicgfSxcbiAgICBdLFxuICAgIGRpcmVjdG9yU3VjY2Vzc05vdGU6XG4gICAgICAnTWFzdGVyZnVsIGZpbmFsZSEgXCJIb2xsb3dcIiBhbmQgXCJzY2hlbWluZ1wiIGV4cG9zZSBhIEN5bmljYWwgbmFycmF0b3IsIHdoaWxlIFwiZmxpY2tlcmluZyBnYXNsaWdodFwiIGFuZCB3aGlzcGVyaW5nIGN1cnRhaW5zIHNlYWwgYW4gRWVyaWUgbW9vZC4nLFxuICAgIGRpcmVjdG9yTWlzbWF0Y2hOb3RlOlxuICAgICAgJ0NoZWNrIHRoZSBuYXJyYXRvclx1MjAxOXMgZGlzdHJ1c3Q6IFwiaG9sbG93XCIgYW5kIFwic2NoZW1pbmdcIiBzaWduYWwgYSBDeW5pY2FsIFRvbmUsIHdoaWxlIFwiZmxpY2tlcmluZyBnYXNsaWdodFwiIGFuZCB3aGlzcGVyZWQgc2VjcmV0cyBldm9rZSBhbiBFZXJpZSBNb29kLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuaW1wb3J0IHsgTU9PRF9MSUdIVElORywgVE9ORV9MSUdIVElORyB9IGZyb20gJy4uL2RhdGEvY3Vlcyc7XG5pbXBvcnQgeyBNb29kT3B0aW9uLCBUb25lT3B0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgU291bmRFbmdpbmUge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgcGFkU3RhcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHBhZE9zY3M6IE9zY2lsbGF0b3JOb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBwYWRGaWx0ZXI6IEJpcXVhZEZpbHRlck5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBwYWRHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGN1cnJlbnRNb29kOiBNb29kT3B0aW9uID0gJ0VlcmllJztcbiAgcHJpdmF0ZSBjdXJyZW50VG9uZTogVG9uZU9wdGlvbiA9ICdTYXJjYXN0aWMnO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2RpY3Rpb25fZGltbWVyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9ib290aF9iZ20ubXAzJyxcbiAgICAgIGZhZGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9mYWRlcl9jbGljay53YXYnLFxuICAgICAgY2x1ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY2x1ZV9mb3VuZC53YXYnLFxuICAgICAgbWlzczogJ2Fzc2V0cy9hdWRpby9zZnhfdGFwX21pc3Mud2F2JyxcbiAgICAgIHRpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3RpY2sud2F2JyxcbiAgICAgIHNwb3RsaWdodDogJ2Fzc2V0cy9hdWRpby9zZnhfc3BvdGxpZ2h0LndhdicsXG4gICAgICBvdmF0aW9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9vdmF0aW9uLndhdicsXG4gICAgICBkaXJlY3Rvck5vdGU6ICdhc3NldHMvYXVkaW8vc2Z4X2RpcmVjdG9yX25vdGUud2F2JyxcbiAgICAgIGJ1dHRvbjogJ2Fzc2V0cy9hdWRpby9zZnhfYnV0dG9uLndhdicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB0aGlzLnN0YXJ0QW1iaWVudFBhZCgpO1xuICAgIHRoaXMudXBkYXRlQW1iaWVuY2UodGhpcy5jdXJyZW50VG9uZSwgdGhpcy5jdXJyZW50TW9vZCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0QW1iaWVudFBhZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYWRTdGFydGVkIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQgfHwgIXRoaXMuYXVkaW8uYmdtR2FpbikgcmV0dXJuO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnbG93cGFzcyc7XG4gICAgZmlsdGVyLmZyZXF1ZW5jeS52YWx1ZSA9IDYyMDtcbiAgICBmaWx0ZXIuUS52YWx1ZSA9IDEuNDtcblxuICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IDAuMDU1O1xuXG4gICAgZmlsdGVyLmNvbm5lY3QoZ2Fpbik7XG4gICAgZ2Fpbi5jb25uZWN0KHRoaXMuYXVkaW8uYmdtR2Fpbik7XG5cbiAgICBjb25zdCBvc2NzOiBPc2NpbGxhdG9yTm9kZVtdID0gW107XG4gICAgY29uc3QgZnJlcXMgPSBNT09EX0xJR0hUSU5HW3RoaXMuY3VycmVudE1vb2RdLmNob3JkSHo7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBvc2MudHlwZSA9IGkgPT09IDAgPyAndHJpYW5nbGUnIDogJ3NpbmUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS52YWx1ZSA9IGZyZXFzW2ldO1xuICAgICAgb3NjLmNvbm5lY3QoZmlsdGVyKTtcbiAgICAgIG9zYy5zdGFydCgpO1xuICAgICAgb3Njcy5wdXNoKG9zYyk7XG4gICAgfVxuXG4gICAgdGhpcy5wYWRPc2NzID0gb3NjcztcbiAgICB0aGlzLnBhZEZpbHRlciA9IGZpbHRlcjtcbiAgICB0aGlzLnBhZEdhaW4gPSBnYWluO1xuICAgIHRoaXMucGFkU3RhcnRlZCA9IHRydWU7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlQW1iaWVuY2UodG9uZTogVG9uZU9wdGlvbiwgbW9vZDogTW9vZE9wdGlvbik6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFRvbmUgPSB0b25lO1xuICAgIHRoaXMuY3VycmVudE1vb2QgPSBtb29kO1xuICAgIGlmICghdGhpcy5wYWRTdGFydGVkIHx8ICF0aGlzLmF1ZGlvLmNvbnRleHQgfHwgIXRoaXMucGFkRmlsdGVyIHx8ICF0aGlzLnBhZEdhaW4pIHJldHVybjtcblxuICAgIGNvbnN0IGN0eCA9IHRoaXMuYXVkaW8uY29udGV4dDtcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG4gICAgY29uc3QgbW9vZFByb2ZpbGUgPSBNT09EX0xJR0hUSU5HW21vb2RdO1xuICAgIGNvbnN0IHRvbmVQcm9maWxlID0gVE9ORV9MSUdIVElOR1t0b25lXTtcblxuICAgIG1vb2RQcm9maWxlLmNob3JkSHouZm9yRWFjaCgoaHosIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gdGhpcy5wYWRPc2NzW2lkeF07XG4gICAgICBpZiAob3NjKSB7XG4gICAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VGFyZ2V0QXRUaW1lKGh6LCBub3csIDAuMTQpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3QgY3V0b2ZmID0gMzgwICsgdG9uZVByb2ZpbGUud2FybXRoICogNjQwO1xuICAgIHRoaXMucGFkRmlsdGVyLmZyZXF1ZW5jeS5zZXRUYXJnZXRBdFRpbWUoY3V0b2ZmLCBub3csIDAuMTUpO1xuICAgIHRoaXMucGFkR2Fpbi5nYWluLnNldFRhcmdldEF0VGltZSgwLjA0NSArIG1vb2RQcm9maWxlLmludGVuc2l0eSAqIDAuMDMsIG5vdywgMC4xNSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUZhZGVyQ2xpY2socGl0Y2hTaGlmdCA9IDEpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2ZhZGVyJywgeyB2b2x1bWU6IDAuNjUsIHJhdGU6IHBpdGNoU2hpZnQsIGppdHRlcjogMC4wMyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2x1ZUZvdW5kKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2x1ZScsIHsgdm9sdW1lOiAwLjc4LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU1pc3NUYXAoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdtaXNzJywgeyB2b2x1bWU6IDAuNDggfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVRpY2sodXJnZW50ID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogdXJnZW50ID8gMC41NSA6IDAuMjUsIHJhdGU6IHVyZ2VudCA/IDEuMTggOiAxLjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNwb3RsaWdodCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Nwb3RsaWdodCcsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU92YXRpb24oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdvdmF0aW9uJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURpcmVjdG9yTm90ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RpcmVjdG9yTm90ZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlCdXR0b24oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdidXR0b24nLCB7IHZvbHVtZTogMC41OCB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbmV4dDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3Qgb3NjIG9mIHRoaXMucGFkT3Njcykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgb3NjLnN0b3AoKTtcbiAgICAgICAgb3NjLmRpc2Nvbm5lY3QoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgYWxyZWFkeS1zdG9wcGVkIG9zY2lsbGF0b3JzXG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucGFkT3NjcyA9IFtdO1xuICAgIHRoaXMucGFkU3RhcnRlZCA9IGZhbHNlO1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTU9PRF9MSUdIVElORywgVE9ORV9MSUdIVElORyB9IGZyb20gJy4uL2RhdGEvY3Vlcyc7XG5pbXBvcnQgeyBNb29kT3B0aW9uLCBUb25lT3B0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgRHVzdFBhcnRpY2xlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGJhc2VBbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3RhckJ1cnN0UGFydGljbGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcm90U3BlZWQ6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBTdGFnZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBiYWNrZHJvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB3YXNoT3ZlcmxheSE6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByaXZhdGUgdG9uZUJlYW0hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbW9vZEJlYW0hOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3dlZXBCZWFtTGVmdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzd2VlcEJlYW1SaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwcm9wU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGFwcm9uU2hhZG93ITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBhdWRpZW5jZUdyb3VwITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBhdWRpZW5jZVNpbGhvdWV0dGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuXG4gIHByaXZhdGUgZHVzdFBhcnRpY2xlczogRHVzdFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBzdGFyUGFydGljbGVzOiBTdGFyQnVyc3RQYXJ0aWNsZVtdID0gW107XG5cbiAgcHJpdmF0ZSBjdXJyZW50UHJvcEtleSA9ICdwcm9wX2NvbnNlcnZhdG9yeSc7XG4gIHByaXZhdGUgY3VycmVudFRvbmU6IFRvbmVPcHRpb24gPSAnUGxheWZ1bCc7XG4gIHByaXZhdGUgY3VycmVudE1vb2Q6IE1vb2RPcHRpb24gPSAnV2hpbXNpY2FsJztcblxuICBwcml2YXRlIHN3ZWVwVGltZXIgPSAwO1xuICBwcml2YXRlIG92YXRpb25UaW1lciA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgc3RhZ2VIZWlnaHRSYXRpbyA9IDEuMDtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQhOiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdTdGFnZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFByb3BLZXkgPSAncHJvcF9jb25zZXJ2YXRvcnknO1xuICAgIHRoaXMuY3VycmVudFRvbmUgPSAnUGxheWZ1bCc7XG4gICAgdGhpcy5jdXJyZW50TW9vZCA9ICdXaGltc2ljYWwnO1xuICAgIHRoaXMuc3dlZXBUaW1lciA9IDA7XG4gICAgdGhpcy5vdmF0aW9uVGltZXIgPSAwO1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5zdGFnZUhlaWdodFJhdGlvID0gMS4wO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGFnZV9iYWNrZHJvcCcsICdhc3NldHMvYmFja2dyb3VuZHMvc3RhZ2VfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwcm9wX2NvbnNlcnZhdG9yeScsICdhc3NldHMvc3ByaXRlcy9wcm9wX2NvbnNlcnZhdG9yeS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Byb3BfbWFub3InLCAnYXNzZXRzL3Nwcml0ZXMvcHJvcF9tYW5vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Byb3BfZGVjcmVlX2Rlc2snLCAnYXNzZXRzL3Nwcml0ZXMvcHJvcF9kZWNyZWVfZGVzay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Byb3BfaGFyYm9yX3BpZXInLCAnYXNzZXRzL3Nwcml0ZXMvcHJvcF9oYXJib3JfcGllci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Byb3BfbGlnaHRob3VzZScsICdhc3NldHMvc3ByaXRlcy9wcm9wX2xpZ2h0aG91c2UucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwcm9wX2dhbGFfcGVkZXN0YWwnLCAnYXNzZXRzL3Nwcml0ZXMvcHJvcF9nYWxhX3BlZGVzdGFsLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuc3dlZXBUaW1lciA9IDA7XG4gICAgdGhpcy5vdmF0aW9uVGltZXIgPSAwO1xuICAgIHRoaXMuZHVzdFBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuc3RhclBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuYXVkaWVuY2VTaWxob3VldHRlcyA9IFtdO1xuXG4gICAgdGhpcy5lbnN1cmVQcm9jZWR1cmFsVGV4dHVyZXMoKTtcblxuICAgIC8vIEJhY2tkcm9wIHN0YWdlXG4gICAgdGhpcy5iYWNrZHJvcCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGFnZV9iYWNrZHJvcCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBEeW5hbWljIGN5Y2xvcmFtYSBtb29kIHdhc2hcbiAgICB0aGlzLndhc2hPdmVybGF5ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgMTAwLCAxMDAsIE1PT0RfTElHSFRJTkdbdGhpcy5jdXJyZW50TW9vZF0ud2FzaENvbG9yLCAwLjM0KVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5TQ1JFRU4pXG4gICAgICAuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBBY3RpdmUgc3RhZ2UgcHJvcFxuICAgIHRoaXMucHJvcFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgdGhpcy5jdXJyZW50UHJvcEtleSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDQpO1xuXG4gICAgLy8gVHdpbiB2b2x1bWV0cmljIHNwb3RsaWdodCBjb25lcyAoVG9uZSBvbiBsZWZ0LCBNb29kIG9uIHJpZ2h0KVxuICAgIHRoaXMudG9uZUJlYW0gPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICd0ZXhfc3BvdF9iZWFtJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0QWxwaGEoMC4zMilcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIHRoaXMubW9vZEJlYW0gPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICd0ZXhfc3BvdF9iZWFtJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAuc2V0QWxwaGEoMC4zMilcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIC8vIERyYW1hdGljIHN3ZWVwIHNwb3RsaWdodHMgKHRyaWdnZXJlZCBvbiBDdWUgU3RhZ2UgLyBPdmF0aW9uKVxuICAgIHRoaXMuc3dlZXBCZWFtTGVmdCA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3RleF9zcG90X2JlYW0nKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDApXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgIC5zZXRBbHBoYSgwKVxuICAgICAgLnNldFRpbnQoMHhmZmU0OWUpXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLnN3ZWVwQmVhbVJpZ2h0ID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAndGV4X3Nwb3RfYmVhbScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0VGludCgweGZmZTQ5ZSlcbiAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgIC8vIEF0bW9zcGhlcmljIGR1c3QvbWlzdCBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICd0ZXhfc29mdF9tb3RlJylcbiAgICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAgIC5zZXREZXB0aCg3KTtcbiAgICAgIHRoaXMuZHVzdFBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBzcCxcbiAgICAgICAgdng6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTQsIDE0KSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTgsIC01KSxcbiAgICAgICAgYmFzZUFscGhhOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4xOCwgMC41KSxcbiAgICAgICAgcGhhc2U6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYm9vdGggc2lsbCBzaGFkb3cgc2VwYXJhdGluZyBzdGFnZSBmcm9tIGNvbnNvbGUgZGVja1xuICAgIHRoaXMuYXByb25TaGFkb3cgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCAxMDAsIDEwMCwgMHgwYTA2MDgsIDAuOTIpXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0RGVwdGgoMTApO1xuXG4gICAgLy8gU3RhbmRpbmcgb3ZhdGlvbiBhdWRpZW5jZSBzaWxob3VldHRlcyAocmlzZSB1cCBhbG9uZyBzdGFnZSBhcHJvbiBkdXJpbmcgb3ZhdGlvbilcbiAgICB0aGlzLmF1ZGllbmNlR3JvdXAgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoOSk7XG4gICAgY29uc3QgY291bnQgPSAxMztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNpbCA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZSgwLCAwLCAndGV4X2F1ZGllbmNlX3NpbCcpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgICAuc2V0QWxwaGEoMCk7XG4gICAgICB0aGlzLmF1ZGllbmNlR3JvdXAuYWRkKHNpbCk7XG4gICAgICB0aGlzLmF1ZGllbmNlU2lsaG91ZXR0ZXMucHVzaChzaWwpO1xuICAgIH1cblxuICAgIHRoaXMuYXBwbHlMaWdodGluZyh0aGlzLmN1cnJlbnRUb25lLCB0aGlzLmN1cnJlbnRNb29kKTtcbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50cy5lbWl0KCdzdGFnZS1yZWFkeScpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnN1cmVQcm9jZWR1cmFsVGV4dHVyZXMoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygndGV4X3Nwb3RfYmVhbScpKSB7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygndGV4X3Nwb3RfYmVhbScsIDI1NiwgNTEyKTtcbiAgICAgIGlmICh0ZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVMaW5lYXJHcmFkaWVudCgxMjgsIDAsIDEyOCwgNTEyKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LDI1NSwyNTUsMC44NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41NSwgJ3JnYmEoMjU1LDI1NSwyNTUsMC4yOCknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LDI1NSwyNTUsMCknKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbygxMTQsIDApO1xuICAgICAgICBjdHgubGluZVRvKDE0MiwgMCk7XG4gICAgICAgIGN0eC5saW5lVG8oMjUwLCA1MTIpO1xuICAgICAgICBjdHgubGluZVRvKDYsIDUxMik7XG4gICAgICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgdGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCd0ZXhfc29mdF9tb3RlJykpIHtcbiAgICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCd0ZXhfc29mdF9tb3RlJywgMzIsIDMyKTtcbiAgICAgIGlmICh0ZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgxNiwgMTYsIDEsIDE2LCAxNiwgMTUpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsMjU1LDI1NSwwLjk1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjQ1LCAncmdiYSgyNTUsMjU1LDI1NSwwLjQpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwyNTUsMjU1LDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMzIsIDMyKTtcbiAgICAgICAgdGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCd0ZXhfc3Rhcl9nbG93JykpIHtcbiAgICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCd0ZXhfc3Rhcl9nbG93JywgNjQsIDY0KTtcbiAgICAgIGlmICh0ZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgY3ggPSAzMjtcbiAgICAgICAgY29uc3QgY3kgPSAzMjtcbiAgICAgICAgY29uc3QgcmFkR3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChjeCwgY3ksIDIsIGN4LCBjeSwgMzApO1xuICAgICAgICByYWRHcmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsMjQ1LDE5MCwwLjk1KScpO1xuICAgICAgICByYWRHcmFkLmFkZENvbG9yU3RvcCgwLjUsICdyZ2JhKDI1NSwyMDQsOTIsMC40KScpO1xuICAgICAgICByYWRHcmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyNTUsMTgwLDYwLDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSByYWRHcmFkO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgNjQsIDY0KTtcblxuICAgICAgICBjdHguZmlsbFN0eWxlID0gJyNmZmY1YzgnO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTsgaSsrKSB7XG4gICAgICAgICAgY29uc3Qgb3V0ZXJBbmdsZSA9IChpICogMiAqIE1hdGguUEkpIC8gNSAtIE1hdGguUEkgLyAyO1xuICAgICAgICAgIGNvbnN0IGlubmVyQW5nbGUgPSBvdXRlckFuZ2xlICsgTWF0aC5QSSAvIDU7XG4gICAgICAgICAgY29uc3Qgb3ggPSBjeCArIE1hdGguY29zKG91dGVyQW5nbGUpICogMjA7XG4gICAgICAgICAgY29uc3Qgb3kgPSBjeSArIE1hdGguc2luKG91dGVyQW5nbGUpICogMjA7XG4gICAgICAgICAgY29uc3QgaXggPSBjeCArIE1hdGguY29zKGlubmVyQW5nbGUpICogOC41O1xuICAgICAgICAgIGNvbnN0IGl5ID0gY3kgKyBNYXRoLnNpbihpbm5lckFuZ2xlKSAqIDguNTtcbiAgICAgICAgICBpZiAoaSA9PT0gMCkgY3R4Lm1vdmVUbyhveCwgb3kpO1xuICAgICAgICAgIGVsc2UgY3R4LmxpbmVUbyhveCwgb3kpO1xuICAgICAgICAgIGN0eC5saW5lVG8oaXgsIGl5KTtcbiAgICAgICAgfVxuICAgICAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgICAgIGN0eC5maWxsKCk7XG4gICAgICAgIHRleC5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygndGV4X2F1ZGllbmNlX3NpbCcpKSB7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygndGV4X2F1ZGllbmNlX3NpbCcsIDY0LCA4MCk7XG4gICAgICBpZiAodGV4KSB7XG4gICAgICAgIGNvbnN0IGN0eCA9IHRleC5nZXRDb250ZXh0KCk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzEyMGEwZCc7XG4gICAgICAgIC8vIEhlYWRcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHguYXJjKDMyLCAyMiwgMTMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgLy8gU2hvdWxkZXJzICYgcmFpc2VkIGNsYXBwaW5nIGFybXMgc2lsaG91ZXR0ZVxuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5tb3ZlVG8oOCwgODApO1xuICAgICAgICBjdHgucXVhZHJhdGljQ3VydmVUbygxMCwgNDIsIDMyLCA0MCk7XG4gICAgICAgIGN0eC5xdWFkcmF0aWNDdXJ2ZVRvKDU0LCA0MiwgNTYsIDgwKTtcbiAgICAgICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICAvLyBSYWlzZWQgYXBwbGF1ZGluZyBoYW5kc1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5lbGxpcHNlKDE2LCAyNiwgNSwgMTEsIC0wLjM1LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgIGN0eC5lbGxpcHNlKDQ4LCAyNiwgNSwgMTEsIDAuMzUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgdGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhZ2VIZWlnaHRSYXRpbyhyYXRpbzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZUhlaWdodFJhdGlvID0gcmF0aW87XG4gICAgaWYgKHRoaXMuYmFja2Ryb3ApIHtcbiAgICAgIHRoaXMubGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iYWNrZHJvcCkgcmV0dXJuO1xuICAgIGNvbnN0IHN0YWdlSCA9IE1hdGgubWF4KDE4MCwgaCAqIHRoaXMuc3RhZ2VIZWlnaHRSYXRpbyk7XG5cbiAgICAvLyBDb3Zlci1maXQgc3RhZ2UgYmFja2Ryb3AgaW50byB1cHBlciBzdGFnZSB3aW5kb3dcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodyAvIHRoaXMuYmFja2Ryb3Aud2lkdGgsIHN0YWdlSCAvIHRoaXMuYmFja2Ryb3AuaGVpZ2h0KTtcbiAgICB0aGlzLmJhY2tkcm9wLnNldFNjYWxlKGJnU2NhbGUpLnNldFBvc2l0aW9uKHcgKiAwLjUsIHN0YWdlSCAqIDAuNTIpO1xuXG4gICAgdGhpcy53YXNoT3ZlcmxheS5zZXRQb3NpdGlvbih3ICogMC41LCBzdGFnZUggKiAwLjUpLnNldFNpemUodywgc3RhZ2VIKTtcblxuICAgIC8vIFN0YWdlIGZsb29yIGxpbmUgc2l0cyBuZWFyIDg2JSBvZiB0aGUgc3RhZ2Ugd2luZG93IGhlaWdodFxuICAgIGNvbnN0IGZsb29yWSA9IHN0YWdlSCAqIDAuODk7XG4gICAgY29uc3QgcHJvcFRhcmdldEggPSBNYXRoLm1pbihzdGFnZUggKiAwLjYyLCAyNzApO1xuICAgIGNvbnN0IHByb3BTY2FsZSA9IHByb3BUYXJnZXRIIC8gdGhpcy5wcm9wU3ByaXRlLmhlaWdodDtcbiAgICB0aGlzLnByb3BTcHJpdGUuc2V0U2NhbGUocHJvcFNjYWxlKS5zZXRQb3NpdGlvbih3ICogMC41LCBmbG9vclkpO1xuXG4gICAgLy8gVm9sdW1ldHJpYyBzcG90bGlnaHQgYmVhbXMgYW5jaG9yZWQgZnJvbSB0b3Agc3RhZ2UgdHJ1c3Nlc1xuICAgIGNvbnN0IGJlYW1IID0gc3RhZ2VIICogMS4xNTtcbiAgICBjb25zdCBiZWFtU2NhbGVZID0gYmVhbUggLyA1MTI7XG4gICAgY29uc3QgYmVhbVNjYWxlWCA9IE1hdGgubWF4KDAuNywgKHcgKiAwLjI0KSAvIDI1Nik7XG5cbiAgICB0aGlzLnRvbmVCZWFtLnNldFBvc2l0aW9uKHcgKiAwLjI4LCAtMTApLnNldFNjYWxlKGJlYW1TY2FsZVgsIGJlYW1TY2FsZVkpLnNldFJvdGF0aW9uKC0wLjI0KTtcbiAgICB0aGlzLm1vb2RCZWFtLnNldFBvc2l0aW9uKHcgKiAwLjcyLCAtMTApLnNldFNjYWxlKGJlYW1TY2FsZVgsIGJlYW1TY2FsZVkpLnNldFJvdGF0aW9uKDAuMjQpO1xuXG4gICAgdGhpcy5zd2VlcEJlYW1MZWZ0LnNldFBvc2l0aW9uKHcgKiAwLjIyLCAtMTIpLnNldFNjYWxlKGJlYW1TY2FsZVggKiAxLjEsIGJlYW1TY2FsZVkgKiAxLjEpO1xuICAgIHRoaXMuc3dlZXBCZWFtUmlnaHQuc2V0UG9zaXRpb24odyAqIDAuNzgsIC0xMikuc2V0U2NhbGUoYmVhbVNjYWxlWCAqIDEuMSwgYmVhbVNjYWxlWSAqIDEuMSk7XG5cbiAgICAvLyBCb290aCBzaWxsIHNoYWRvdyBjb3ZlcnMgbG93ZXIgaGFsZiBjbGVhbmx5IGJlaGluZCB0aGUgSFRNTCBjb25zb2xlIGRlY2tcbiAgICB0aGlzLmFwcm9uU2hhZG93LnNldFBvc2l0aW9uKDAsIHN0YWdlSCkuc2V0U2l6ZSh3LCBNYXRoLm1heCgwLCBoIC0gc3RhZ2VIKSk7XG5cbiAgICAvLyBSZXBvc2l0aW9uIGR1c3QgcGFydGljbGVzIHdpdGhpbiBzdGFnZSBib3VuZHNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5kdXN0UGFydGljbGVzKSB7XG4gICAgICBpZiAocC5zcHJpdGUueCA9PT0gMCAmJiBwLnNwcml0ZS55ID09PSAwKSB7XG4gICAgICAgIHAuc3ByaXRlLnNldFBvc2l0aW9uKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkZsb2F0QmV0d2Vlbih3ICogMC4xMiwgdyAqIDAuODgpLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbihzdGFnZUggKiAwLjEsIHN0YWdlSCAqIDAuODgpXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICBwLnNwcml0ZS5zZXRTY2FsZShQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4zNSwgMC45NSkpO1xuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIGF1ZGllbmNlIHNpbGhvdWV0dGVzIGV2ZW5seSBhbG9uZyB0aGUgc3RhZ2UgYXByb25cbiAgICBjb25zdCBjb3VudCA9IHRoaXMuYXVkaWVuY2VTaWxob3VldHRlcy5sZW5ndGg7XG4gICAgY29uc3Qgc2lsU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChzdGFnZUggLyAzODAsIDAuNTUsIDEuMDUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdCA9IChpICsgMC41KSAvIGNvdW50O1xuICAgICAgY29uc3QgeCA9IHcgKiAoMC4xMiArIHQgKiAwLjc2KTtcbiAgICAgIHRoaXMuYXVkaWVuY2VTaWxob3VldHRlc1tpXVxuICAgICAgICAuc2V0UG9zaXRpb24oeCwgc3RhZ2VIICsgMTQpXG4gICAgICAgIC5zZXRTY2FsZShzaWxTY2FsZSAqIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjkyLCAxLjA4KSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldEN1ZVByb3AocHJvcEtleTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50UHJvcEtleSA9IHByb3BLZXk7XG4gICAgaWYgKCF0aGlzLnByb3BTcHJpdGUgfHwgIXRoaXMudGV4dHVyZXMuZXhpc3RzKHByb3BLZXkpKSByZXR1cm47XG5cbiAgICB0aGlzLnByb3BTcHJpdGUuc2V0VGV4dHVyZShwcm9wS2V5KTtcbiAgICBjb25zdCBzdGFnZUggPSBNYXRoLm1heCgxODAsIHRoaXMuc2NhbGUuaGVpZ2h0ICogdGhpcy5zdGFnZUhlaWdodFJhdGlvKTtcbiAgICBjb25zdCBwcm9wVGFyZ2V0SCA9IE1hdGgubWluKHN0YWdlSCAqIDAuNjIsIDI3MCk7XG4gICAgY29uc3QgdGFyZ2V0U2NhbGUgPSBwcm9wVGFyZ2V0SCAvIHRoaXMucHJvcFNwcml0ZS5oZWlnaHQ7XG5cbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5wcm9wU3ByaXRlKTtcbiAgICB0aGlzLnByb3BTcHJpdGUuc2V0U2NhbGUodGFyZ2V0U2NhbGUgKiAwLjg4KS5zZXRBbHBoYSgwLjIpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLnByb3BTcHJpdGUsXG4gICAgICBzY2FsZVg6IHRhcmdldFNjYWxlLFxuICAgICAgc2NhbGVZOiB0YXJnZXRTY2FsZSxcbiAgICAgIGFscGhhOiAxLFxuICAgICAgZHVyYXRpb246IDM2MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFwcGx5TGlnaHRpbmcodG9uZTogVG9uZU9wdGlvbiwgbW9vZDogTW9vZE9wdGlvbik6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFRvbmUgPSB0b25lO1xuICAgIHRoaXMuY3VycmVudE1vb2QgPSBtb29kO1xuICAgIGlmICghdGhpcy53YXNoT3ZlcmxheSkgcmV0dXJuO1xuXG4gICAgY29uc3QgdG9uZUNmZyA9IFRPTkVfTElHSFRJTkdbdG9uZV07XG4gICAgY29uc3QgbW9vZENmZyA9IE1PT0RfTElHSFRJTkdbbW9vZF07XG5cbiAgICB0aGlzLndhc2hPdmVybGF5LnNldEZpbGxTdHlsZShtb29kQ2ZnLndhc2hDb2xvciwgMC4yNCArIG1vb2RDZmcuaW50ZW5zaXR5ICogMC4yNik7XG4gICAgdGhpcy50b25lQmVhbS5zZXRUaW50KHRvbmVDZmcuYmVhbUNvbG9yKS5zZXRBbHBoYSgwLjIyICsgdG9uZUNmZy53YXJtdGggKiAwLjIpO1xuICAgIHRoaXMubW9vZEJlYW0uc2V0VGludChtb29kQ2ZnLmJlYW1Db2xvcikuc2V0QWxwaGEoMC4yMiArIG1vb2RDZmcuaW50ZW5zaXR5ICogMC4yMik7XG5cbiAgICAvLyBUaW50IGF0bW9zcGhlcmljIGR1c3QgbW90ZXMgdG8gbWF0Y2ggdGhlIHJlYWRlcidzIG1vb2RcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5kdXN0UGFydGljbGVzKSB7XG4gICAgICBwLnNwcml0ZS5zZXRUaW50KG1vb2RDZmcuYmVhbUNvbG9yKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckN1ZVNwb3RsaWdodChpc01hdGNoOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zd2VlcFRpbWVyID0gaXNNYXRjaCA/IDMuMiA6IDEuMTtcbiAgICBpZiAoaXNNYXRjaCkge1xuICAgICAgdGhpcy5vdmF0aW9uVGltZXIgPSAzLjQ7XG4gICAgICB0aGlzLnNwYXduQXBwbGF1c2VTdGFycygyNik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkFwcGxhdXNlU3RhcnMoY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IHN0YWdlSCA9IE1hdGgubWF4KDE4MCwgdGhpcy5zY2FsZS5oZWlnaHQgKiB0aGlzLnN0YWdlSGVpZ2h0UmF0aW8pO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3Qgc3ggPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4odyAqIDAuMTYsIHcgKiAwLjg0KTtcbiAgICAgIGNvbnN0IHN5ID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKHN0YWdlSCAqIDAuNzIsIHN0YWdlSCAqIDAuOTYpO1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2Uoc3gsIHN5LCAndGV4X3N0YXJfZ2xvdycpXG4gICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgICAuc2V0U2NhbGUoUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMzUsIDAuODUpKVxuICAgICAgICAuc2V0RGVwdGgoOSk7XG5cbiAgICAgIHRoaXMuc3RhclBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBzcCxcbiAgICAgICAgdng6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtNTUsIDU1KSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTc1LCAtODUpLFxuICAgICAgICByb3RTcGVlZDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0yLjYsIDIuNiksXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxLjMsIDIuNCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGR0U2Vjb25kcywgMC4xKTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBzdGFnZUggPSBNYXRoLm1heCgxODAsIHRoaXMuc2NhbGUuaGVpZ2h0ICogdGhpcy5zdGFnZUhlaWdodFJhdGlvKTtcblxuICAgIC8vIEdlbnRsZSBsaXZpbmcgYnJlYXRoaW5nIG9mIFRvbmUgJiBNb29kIGJlYW1zXG4gICAgaWYgKHRoaXMudG9uZUJlYW0gJiYgdGhpcy5tb29kQmVhbSkge1xuICAgICAgdGhpcy50b25lQmVhbS5zZXRSb3RhdGlvbigtMC4yNCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDAuODUpICogMC4wNDUpO1xuICAgICAgdGhpcy5tb29kQmVhbS5zZXRSb3RhdGlvbigwLjI0ICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMC43MikgKiAwLjA0NSk7XG4gICAgfVxuXG4gICAgLy8gRHJpZnQgYXRtb3NwaGVyaWMgcGFydGljbGVzXG4gICAgY29uc3QgbW9vZFN0eWxlID0gTU9PRF9MSUdIVElOR1t0aGlzLmN1cnJlbnRNb29kXS5wYXJ0aWNsZVN0eWxlO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmR1c3RQYXJ0aWNsZXMpIHtcbiAgICAgIGNvbnN0IHNwZWVkTXVsID0gbW9vZFN0eWxlID09PSAncmFpbicgPyAyLjQgOiBtb29kU3R5bGUgPT09ICdzcGFya3MnID8gMS44IDogMS4wO1xuICAgICAgY29uc3QgZGlyWSA9IG1vb2RTdHlsZSA9PT0gJ3JhaW4nID8gTWF0aC5hYnMocC52eSkgKiAxLjkgOiBwLnZ5O1xuICAgICAgcC5zcHJpdGUueCArPSAocC52eCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuMiArIHAucGhhc2UpICogOCkgKiBkdCAqIHNwZWVkTXVsO1xuICAgICAgcC5zcHJpdGUueSArPSBkaXJZICogZHQgKiBzcGVlZE11bDtcblxuICAgICAgaWYgKHAuc3ByaXRlLnkgPCBzdGFnZUggKiAwLjA0KSB7XG4gICAgICAgIHAuc3ByaXRlLnkgPSBzdGFnZUggKiAwLjk7XG4gICAgICAgIHAuc3ByaXRlLnggPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4odyAqIDAuMTIsIHcgKiAwLjg4KTtcbiAgICAgIH0gZWxzZSBpZiAocC5zcHJpdGUueSA+IHN0YWdlSCAqIDAuOTIpIHtcbiAgICAgICAgcC5zcHJpdGUueSA9IHN0YWdlSCAqIDAuMDg7XG4gICAgICAgIHAuc3ByaXRlLnggPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4odyAqIDAuMTIsIHcgKiAwLjg4KTtcbiAgICAgIH1cbiAgICAgIGlmIChwLnNwcml0ZS54IDwgdyAqIDAuMDgpIHAuc3ByaXRlLnggPSB3ICogMC45O1xuICAgICAgaWYgKHAuc3ByaXRlLnggPiB3ICogMC45MikgcC5zcHJpdGUueCA9IHcgKiAwLjE7XG5cbiAgICAgIHAuc3ByaXRlLnNldEFscGhhKHAuYmFzZUFscGhhICogKDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4xICsgcC5waGFzZSkpKTtcbiAgICB9XG5cbiAgICAvLyBTcG90bGlnaHQgc3dlZXAgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuc3dlZXBUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3dlZXBUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc3dlZXBUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IGZhZGUgPSBNYXRoLm1pbigxLCB0aGlzLnN3ZWVwVGltZXIgLyAwLjYpO1xuICAgICAgdGhpcy5zd2VlcEJlYW1MZWZ0XG4gICAgICAgIC5zZXRBbHBoYSgwLjQ4ICogZmFkZSlcbiAgICAgICAgLnNldFJvdGF0aW9uKC0wLjQyICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy40KSAqIDAuMzYpO1xuICAgICAgdGhpcy5zd2VlcEJlYW1SaWdodFxuICAgICAgICAuc2V0QWxwaGEoMC40OCAqIGZhZGUpXG4gICAgICAgIC5zZXRSb3RhdGlvbigwLjQyIC0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMy40ICsgMC42KSAqIDAuMzYpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zd2VlcEJlYW1MZWZ0KSB7XG4gICAgICB0aGlzLnN3ZWVwQmVhbUxlZnQuc2V0QWxwaGEoMCk7XG4gICAgICB0aGlzLnN3ZWVwQmVhbVJpZ2h0LnNldEFscGhhKDApO1xuICAgIH1cblxuICAgIC8vIFN0YW5kaW5nIG92YXRpb24gc2lsaG91ZXR0ZXMgcmlzaW5nICYgY2hlZXJpbmdcbiAgICBpZiAodGhpcy5vdmF0aW9uVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLm92YXRpb25UaW1lciA9IE1hdGgubWF4KDAsIHRoaXMub3ZhdGlvblRpbWVyIC0gZHQpO1xuICAgICAgY29uc3QgcmlzZSA9IE1hdGgubWluKDEsIHRoaXMub3ZhdGlvblRpbWVyIC8gMC41NSk7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYXVkaWVuY2VTaWxob3VldHRlcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBjb25zdCBzaWwgPSB0aGlzLmF1ZGllbmNlU2lsaG91ZXR0ZXNbaV07XG4gICAgICAgIGNvbnN0IGJvdW5jZSA9IE1hdGguYWJzKE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDcuNSArIGkgKiAwLjcpKSAqIDc7XG4gICAgICAgIHNpbC55ID0gc3RhZ2VIICsgMTQgLSByaXNlICogMTYgLSBib3VuY2U7XG4gICAgICAgIHNpbC5zZXRBbHBoYSgwLjg2ICogcmlzZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvciAoY29uc3Qgc2lsIG9mIHRoaXMuYXVkaWVuY2VTaWxob3VldHRlcykge1xuICAgICAgICBzaWwuc2V0QWxwaGEoMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGdsb3dpbmcgYXBwbGF1c2Ugc3RhcnNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zdGFyUGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzdCA9IHRoaXMuc3RhclBhcnRpY2xlc1tpXTtcbiAgICAgIHN0LmxpZmUgKz0gZHQ7XG4gICAgICBpZiAoc3QubGlmZSA+PSBzdC5tYXhMaWZlKSB7XG4gICAgICAgIHN0LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuc3RhclBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgc3Quc3ByaXRlLnggKz0gc3QudnggKiBkdDtcbiAgICAgIHN0LnNwcml0ZS55ICs9IHN0LnZ5ICogZHQ7XG4gICAgICBzdC52eSArPSA0OCAqIGR0O1xuICAgICAgc3Quc3ByaXRlLnJvdGF0aW9uICs9IHN0LnJvdFNwZWVkICogZHQ7XG4gICAgICBjb25zdCBwY3QgPSBzdC5saWZlIC8gc3QubWF4TGlmZTtcbiAgICAgIHN0LnNwcml0ZS5zZXRBbHBoYSgxIC0gcGN0KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGRlbHRhIC8gMTAwMCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBNT09EX09QVElPTlMsIFRPTkVfT1BUSU9OUyB9IGZyb20gJy4uL2RhdGEvY3Vlcyc7XG5pbXBvcnQgeyBDdWVEYXRhLCBNb29kT3B0aW9uLCBUb25lT3B0aW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEJvb3RoVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0R2FtZTogKCkgPT4gdm9pZDtcbiAgb25QbGF5QWdhaW46ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25Ub25lQ2hhbmdlOiAodG9uZTogVG9uZU9wdGlvbikgPT4gdm9pZDtcbiAgb25Nb29kQ2hhbmdlOiAobW9vZDogTW9vZE9wdGlvbikgPT4gdm9pZDtcbiAgb25DbHVlVGFwOiAoY2x1ZUlkOiBzdHJpbmcsIGNsdWVUeXBlOiAndG9uZScgfCAnbW9vZCcsIGNsdWVOb3RlOiBzdHJpbmcpID0+IGJvb2xlYW47XG4gIG9uTm9uQ2x1ZVRhcDogKCkgPT4gdm9pZDtcbiAgb25DdWVTdGFnZTogKCkgPT4gdm9pZDtcbiAgb25SZXRyeUN1ZTogKCkgPT4gdm9pZDtcbiAgb25OZXh0QWN0OiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgQm9vdGhVSSB7XG4gIHByaXZhdGUgY2I6IEJvb3RoVUlDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSBtYXJxdWVlQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21hcnF1ZWUtYmFyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1hY3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRSYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yYW5rJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGltZXJCb3ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGltZXItYm94JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHN0YWdlU3RhdHVzQ2hpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1zdGF0dXMtY2hpcCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYm9vdGhEZWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jvb3RoLWRlY2snKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzY3JpcHRBY3RUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY3JpcHQtYWN0LXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NyaXB0Q2x1ZUNvdW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjcmlwdC1jbHVlLWNvdW50JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NyaXB0RXhjZXJwdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY3JpcHQtZXhjZXJwdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsdWVJbnN0cnVjdGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbHVlLWluc3RydWN0aW9uJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2x1ZUxhc3RUYWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2x1ZS1sYXN0LXRhZycpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZmFkZXJUb25lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZhZGVyLXRvbmUnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGZhZGVyTW9vZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYWRlci1tb29kJykgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgcHJpdmF0ZSBkZXRlbnRzVG9uZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXRlbnRzLXRvbmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZXRlbnRzTW9vZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXRlbnRzLW1vb2QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2dVRvbmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndnUtdG9uZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZ1TW9vZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2dS1tb29kJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbWl4UmVhZG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtaXgtcmVhZG91dCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkN1ZVN0YWdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jdWUtc3RhZ2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrUGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stcGFuZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmYlZlcmRpY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmItdmVyZGljdCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZiUG9pbnRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZiLXBvaW50cycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZiVG9uZUNoaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmItdG9uZS1jaGlwJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmJNb29kQ2hpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYi1tb29kLWNoaXAnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmYkRpcmVjdG9yTm90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmYi1kaXJlY3Rvci1ub3RlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmV0cnlDdWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJldHJ5LWN1ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk5leHRBY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtYWN0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhcnRHYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydC1nYW1lJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdW1tYXJ5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1tb2RhbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlSYW5rVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1yYW5rLXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtbWFyeVN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc3VidGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2NvcmUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1BY2N1cmFjeSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYWNjdXJhY3knKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1DbHVlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tY2x1ZXMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvbmVCdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdID0gW107XG4gIHByaXZhdGUgbW9vZEJ1dHRvbnM6IEhUTUxCdXR0b25FbGVtZW50W10gPSBbXTtcbiAgcHJpdmF0ZSB2dVRvbmVTZWdzOiBIVE1MRWxlbWVudFtdID0gW107XG4gIHByaXZhdGUgdnVNb29kU2VnczogSFRNTEVsZW1lbnRbXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKGNiOiBCb290aFVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYiA9IGNiO1xuICAgIHRoaXMuYnVpbGREZXRlbnRzQW5kTWV0ZXJzKCk7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkRGV0ZW50c0FuZE1ldGVycygpOiB2b2lkIHtcbiAgICB0aGlzLmRldGVudHNUb25lLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMudG9uZUJ1dHRvbnMgPSBUT05FX09QVElPTlMubWFwKCh0b25lLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnZGV0ZW50LWJ0bic7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSB0b25lO1xuICAgICAgYnRuLmRhdGFzZXQuaW5kZXggPSBTdHJpbmcoaWR4KTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5mYWRlclRvbmUudmFsdWUgPSBTdHJpbmcoaWR4KTtcbiAgICAgICAgdGhpcy5jYi5vblRvbmVDaGFuZ2UodG9uZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZGV0ZW50c1RvbmUuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHJldHVybiBidG47XG4gICAgfSk7XG5cbiAgICB0aGlzLmRldGVudHNNb29kLmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMubW9vZEJ1dHRvbnMgPSBNT09EX09QVElPTlMubWFwKChtb29kLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnZGV0ZW50LWJ0bic7XG4gICAgICBidG4udGV4dENvbnRlbnQgPSBtb29kO1xuICAgICAgYnRuLmRhdGFzZXQuaW5kZXggPSBTdHJpbmcoaWR4KTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5mYWRlck1vb2QudmFsdWUgPSBTdHJpbmcoaWR4KTtcbiAgICAgICAgdGhpcy5jYi5vbk1vb2RDaGFuZ2UobW9vZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZGV0ZW50c01vb2QuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIHJldHVybiBidG47XG4gICAgfSk7XG5cbiAgICB0aGlzLnZ1VG9uZS5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLnZ1TW9vZC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgY29uc3QgczEgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBzMS5jbGFzc05hbWUgPSAndnUtc2VnJztcbiAgICAgIHRoaXMudnVUb25lLmFwcGVuZENoaWxkKHMxKTtcbiAgICAgIHRoaXMudnVUb25lU2Vncy5wdXNoKHMxKTtcblxuICAgICAgY29uc3QgczIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBzMi5jbGFzc05hbWUgPSAndnUtc2VnJztcbiAgICAgIHRoaXMudnVNb29kLmFwcGVuZENoaWxkKHMyKTtcbiAgICAgIHRoaXMudnVNb29kU2Vncy5wdXNoKHMyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydEdhbWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnRHYW1lKCkpO1xuICAgIHRoaXMuYnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblBsYXlBZ2FpbigpKTtcbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpKTtcbiAgICB0aGlzLmJ0bkN1ZVN0YWdlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkN1ZVN0YWdlKCkpO1xuICAgIHRoaXMuYnRuUmV0cnlDdWUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uUmV0cnlDdWUoKSk7XG4gICAgdGhpcy5idG5OZXh0QWN0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbk5leHRBY3QoKSk7XG5cbiAgICB0aGlzLmZhZGVyVG9uZS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IGlkeCA9IE51bWJlcih0aGlzLmZhZGVyVG9uZS52YWx1ZSk7XG4gICAgICBjb25zdCB0b25lID0gVE9ORV9PUFRJT05TW2lkeF0gPz8gVE9ORV9PUFRJT05TWzBdO1xuICAgICAgdGhpcy5jYi5vblRvbmVDaGFuZ2UodG9uZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmZhZGVyTW9vZC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIGNvbnN0IGlkeCA9IE51bWJlcih0aGlzLmZhZGVyTW9vZC52YWx1ZSk7XG4gICAgICBjb25zdCBtb29kID0gTU9PRF9PUFRJT05TW2lkeF0gPz8gTU9PRF9PUFRJT05TWzBdO1xuICAgICAgdGhpcy5jYi5vbk1vb2RDaGFuZ2UobW9vZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1RpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMubWFycXVlZUJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnRpdGxlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5ib290aERlY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5mZWVkYmFja1BhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2V0U3RhZ2VTdGF0dXMoJycsIGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93UGxheWluZygpOiB2b2lkIHtcbiAgICB0aGlzLm1hcnF1ZWVCYXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuc3VtbWFyeU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZmVlZGJhY2tQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJvb3RoRGVjay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNldFN0YWdlU3RhdHVzKCcnLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyQ3VlKGN1ZTogQ3VlRGF0YSwgZm91bmRDbHVlSWRzOiBTZXQ8c3RyaW5nPiwgdG90YWxDbHVlczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY3JpcHRBY3RUaXRsZS50ZXh0Q29udGVudCA9IGN1ZS50aXRsZTtcbiAgICB0aGlzLnNjcmlwdENsdWVDb3VudC50ZXh0Q29udGVudCA9IGBDTFVFUyAke2ZvdW5kQ2x1ZUlkcy5zaXplfS8ke3RvdGFsQ2x1ZXN9YDtcbiAgICB0aGlzLmNsdWVJbnN0cnVjdGlvbi50ZXh0Q29udGVudCA9ICdUYXAgbG9hZGVkIHZlcmJzICYgaW1hZ2VyeSBjbHVlcyB0byB0YWcgVG9uZSBvciBNb29kLic7XG4gICAgdGhpcy5jbHVlTGFzdFRhZy5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuXG4gICAgdGhpcy5zY3JpcHRFeGNlcnB0LmlubmVySFRNTCA9ICcnO1xuICAgIHRoaXMuc2NyaXB0RXhjZXJwdC5vbmNsaWNrID0gKGU6IE1vdXNlRXZlbnQpID0+IHtcbiAgICAgIGlmIChlLnRhcmdldCA9PT0gdGhpcy5zY3JpcHRFeGNlcnB0KSB7XG4gICAgICAgIHRoaXMuY2Iub25Ob25DbHVlVGFwKCk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGZvciAoY29uc3Qgc2VnIG9mIGN1ZS5zZWdtZW50cykge1xuICAgICAgaWYgKHNlZy5jbHVlSWQgJiYgc2VnLmNsdWVUeXBlKSB7XG4gICAgICAgIGNvbnN0IHNwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIHNwYW4uY2xhc3NOYW1lID0gJ2NsdWUtdG9rZW4nO1xuICAgICAgICBzcGFuLnRleHRDb250ZW50ID0gc2VnLnRleHQ7XG4gICAgICAgIHNwYW4uc2V0QXR0cmlidXRlKCdyb2xlJywgJ2J1dHRvbicpO1xuICAgICAgICBzcGFuLnRhYkluZGV4ID0gMDtcblxuICAgICAgICBpZiAoZm91bmRDbHVlSWRzLmhhcyhzZWcuY2x1ZUlkKSkge1xuICAgICAgICAgIHNwYW4uY2xhc3NMaXN0LmFkZChzZWcuY2x1ZVR5cGUgPT09ICd0b25lJyA/ICdmb3VuZC10b25lJyA6ICdmb3VuZC1tb29kJyk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBhY3RpdmF0ZSA9IChldj86IEV2ZW50KSA9PiB7XG4gICAgICAgICAgZXY/LnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICAgIGNvbnN0IG5ld2x5Rm91bmQgPSB0aGlzLmNiLm9uQ2x1ZVRhcChzZWcuY2x1ZUlkISwgc2VnLmNsdWVUeXBlISwgc2VnLmNsdWVOb3RlID8/ICcnKTtcbiAgICAgICAgICBpZiAobmV3bHlGb3VuZCkge1xuICAgICAgICAgICAgc3Bhbi5jbGFzc0xpc3QuYWRkKHNlZy5jbHVlVHlwZSA9PT0gJ3RvbmUnID8gJ2ZvdW5kLXRvbmUnIDogJ2ZvdW5kLW1vb2QnKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgdGhpcy5zaG93Q2x1ZUhpbnQoc2VnLmNsdWVUeXBlISwgc2VnLmNsdWVOb3RlID8/ICcnKTtcbiAgICAgICAgfTtcblxuICAgICAgICBzcGFuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IGFjdGl2YXRlKGUpKTtcbiAgICAgICAgc3Bhbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgYWN0aXZhdGUoZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zY3JpcHRFeGNlcnB0LmFwcGVuZENoaWxkKHNwYW4pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zY3JpcHRFeGNlcnB0LmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHNlZy50ZXh0KSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZUNsdWVDb3VudChmb3VuZDogbnVtYmVyLCB0b3RhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY3JpcHRDbHVlQ291bnQudGV4dENvbnRlbnQgPSBgQ0xVRVMgJHtmb3VuZH0vJHt0b3RhbH1gO1xuICB9XG5cbiAgcHVibGljIHNob3dDbHVlSGludCh0eXBlOiAndG9uZScgfCAnbW9vZCcsIG5vdGU6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuY2x1ZUluc3RydWN0aW9uLnRleHRDb250ZW50ID0gbm90ZTtcbiAgICB0aGlzLmNsdWVMYXN0VGFnLnRleHRDb250ZW50ID0gdHlwZSA9PT0gJ3RvbmUnID8gJ1RPTkUgQ0xVRScgOiAnTU9PRCBDTFVFJztcbiAgICB0aGlzLmNsdWVMYXN0VGFnLmNsYXNzTmFtZSA9IGBjbHVlLWhpbnQtdGFnICR7dHlwZX1gO1xuICAgIHRoaXMuY2x1ZUxhc3RUYWcuc3R5bGUuZGlzcGxheSA9ICdpbmxpbmUtYmxvY2snO1xuICB9XG5cbiAgcHVibGljIHN5bmNGYWRlcnModG9uZTogVG9uZU9wdGlvbiwgbW9vZDogTW9vZE9wdGlvbik6IHZvaWQge1xuICAgIGNvbnN0IHRJZHggPSBUT05FX09QVElPTlMuaW5kZXhPZih0b25lKTtcbiAgICBjb25zdCBtSWR4ID0gTU9PRF9PUFRJT05TLmluZGV4T2YobW9vZCk7XG4gICAgdGhpcy5mYWRlclRvbmUudmFsdWUgPSBTdHJpbmcodElkeCk7XG4gICAgdGhpcy5mYWRlck1vb2QudmFsdWUgPSBTdHJpbmcobUlkeCk7XG5cbiAgICB0aGlzLnRvbmVCdXR0b25zLmZvckVhY2goKGJ0biwgaSkgPT4gYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGkgPT09IHRJZHgpKTtcbiAgICB0aGlzLm1vb2RCdXR0b25zLmZvckVhY2goKGJ0biwgaSkgPT4gYnRuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGkgPT09IG1JZHgpKTtcblxuICAgIHRoaXMubWl4UmVhZG91dC5pbm5lckhUTUwgPSBgTWl4OiA8c3Ryb25nIGNsYXNzPVwidG9uZS10eHRcIj4ke3RvbmV9PC9zdHJvbmc+ICZtaWRkb3Q7IDxzdHJvbmcgY2xhc3M9XCJtb29kLXR4dFwiPiR7bW9vZH08L3N0cm9uZz5gO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZU1ldGVycyhlbGFwc2VkOiBudW1iZXIsIHRvbmVFbmVyZ3k6IG51bWJlciwgbW9vZEVuZXJneTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdExpdCA9IE1hdGgucm91bmQoXG4gICAgICBNYXRoLm1heCgyLCBNYXRoLm1pbig4LCB0b25lRW5lcmd5ICogNiArIDEuNSArIE1hdGguc2luKGVsYXBzZWQgKiA3LjIpICogMS4xKSlcbiAgICApO1xuICAgIGNvbnN0IG1MaXQgPSBNYXRoLnJvdW5kKFxuICAgICAgTWF0aC5tYXgoMiwgTWF0aC5taW4oOCwgbW9vZEVuZXJneSAqIDYgKyAxLjUgKyBNYXRoLmNvcyhlbGFwc2VkICogNi4zKSAqIDEuMSkpXG4gICAgKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDg7IGkrKykge1xuICAgICAgdGhpcy52dVRvbmVTZWdzW2ldLmNsYXNzTGlzdC50b2dnbGUoJ2xpdCcsIGkgPCB0TGl0KTtcbiAgICAgIHRoaXMudnVNb29kU2Vnc1tpXS5jbGFzc0xpc3QudG9nZ2xlKCdsaXQnLCBpIDwgbUxpdCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZUh1ZChcbiAgICBhY3RMYWJlbDogc3RyaW5nLFxuICAgIHJhbms6IHN0cmluZyxcbiAgICBzY29yZTogbnVtYmVyLFxuICAgIHRpbWVMZWZ0OiBudW1iZXIsXG4gICAgbXV0ZWQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5odWRBY3QudGV4dENvbnRlbnQgPSBhY3RMYWJlbDtcbiAgICB0aGlzLmh1ZFJhbmsudGV4dENvbnRlbnQgPSByYW5rO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc2NvcmUpO1xuICAgIGNvbnN0IHNlY3MgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGltZUxlZnQpKTtcbiAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gYCR7c2Vjc31zYDtcbiAgICB0aGlzLnRpbWVyQm94LmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHNlY3MgPD0gMTAgJiYgc2VjcyA+IDApO1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICB9XG5cbiAgcHVibGljIGZsYXNoTWFycXVlZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hcnF1ZWVCYXIuY2xhc3NMaXN0LnJlbW92ZSgnZmxhc2gtb3ZhdGlvbicpO1xuICAgIHZvaWQgdGhpcy5tYXJxdWVlQmFyLm9mZnNldFdpZHRoO1xuICAgIHRoaXMubWFycXVlZUJhci5jbGFzc0xpc3QuYWRkKCdmbGFzaC1vdmF0aW9uJyk7XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhZ2VTdGF0dXModGV4dDogc3RyaW5nLCB2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZVN0YXR1c0NoaXAudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuc3RhZ2VTdGF0dXNDaGlwLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCB2aXNpYmxlKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93RmVlZGJhY2sob3B0czoge1xuICAgIHZlcmRpY3Q6IHN0cmluZztcbiAgICB2ZXJkaWN0Q2xhc3M6ICdwZXJmZWN0JyB8ICdwYXJ0aWFsJyB8ICdtaXNzJztcbiAgICBwb2ludHNUZXh0OiBzdHJpbmc7XG4gICAgc2VsZWN0ZWRUb25lOiBUb25lT3B0aW9uO1xuICAgIHRhcmdldFRvbmU6IFRvbmVPcHRpb247XG4gICAgc2VsZWN0ZWRNb29kOiBNb29kT3B0aW9uO1xuICAgIHRhcmdldE1vb2Q6IE1vb2RPcHRpb247XG4gICAgbm90ZTogc3RyaW5nO1xuICAgIGNhblJldHJ5OiBib29sZWFuO1xuICAgIGlzTGFzdEFjdDogYm9vbGVhbjtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuYm9vdGhEZWNrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZmVlZGJhY2tQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuZmJWZXJkaWN0LnRleHRDb250ZW50ID0gb3B0cy52ZXJkaWN0O1xuICAgIHRoaXMuZmJWZXJkaWN0LmNsYXNzTmFtZSA9IGBmZWVkYmFjay12ZXJkaWN0ICR7b3B0cy52ZXJkaWN0Q2xhc3N9YDtcbiAgICB0aGlzLmZiUG9pbnRzLnRleHRDb250ZW50ID0gb3B0cy5wb2ludHNUZXh0O1xuXG4gICAgY29uc3QgdG9uZU1hdGNoID0gb3B0cy5zZWxlY3RlZFRvbmUgPT09IG9wdHMudGFyZ2V0VG9uZTtcbiAgICBjb25zdCBtb29kTWF0Y2ggPSBvcHRzLnNlbGVjdGVkTW9vZCA9PT0gb3B0cy50YXJnZXRNb29kO1xuXG4gICAgdGhpcy5mYlRvbmVDaGlwLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1jaGlwICR7dG9uZU1hdGNoID8gJ21hdGNoJyA6ICdtaXNtYXRjaCd9YDtcbiAgICB0aGlzLmZiVG9uZUNoaXAuaW5uZXJIVE1MID0gdG9uZU1hdGNoXG4gICAgICA/IGA8c3Ryb25nPlRvbmUgTWF0Y2hlZDo8L3N0cm9uZz4gJHtvcHRzLnNlbGVjdGVkVG9uZX1gXG4gICAgICA6IGA8c3Ryb25nPlRvbmU6PC9zdHJvbmc+IFBpY2tlZCAke29wdHMuc2VsZWN0ZWRUb25lfSAmcmFycjsgVGFyZ2V0IDxzdHJvbmc+JHtvcHRzLnRhcmdldFRvbmV9PC9zdHJvbmc+YDtcblxuICAgIHRoaXMuZmJNb29kQ2hpcC5jbGFzc05hbWUgPSBgZmVlZGJhY2stY2hpcCAke21vb2RNYXRjaCA/ICdtYXRjaCcgOiAnbWlzbWF0Y2gnfWA7XG4gICAgdGhpcy5mYk1vb2RDaGlwLmlubmVySFRNTCA9IG1vb2RNYXRjaFxuICAgICAgPyBgPHN0cm9uZz5Nb29kIE1hdGNoZWQ6PC9zdHJvbmc+ICR7b3B0cy5zZWxlY3RlZE1vb2R9YFxuICAgICAgOiBgPHN0cm9uZz5Nb29kOjwvc3Ryb25nPiBQaWNrZWQgJHtvcHRzLnNlbGVjdGVkTW9vZH0gJnJhcnI7IFRhcmdldCA8c3Ryb25nPiR7b3B0cy50YXJnZXRNb29kfTwvc3Ryb25nPmA7XG5cbiAgICB0aGlzLmZiRGlyZWN0b3JOb3RlLnRleHRDb250ZW50ID0gb3B0cy5ub3RlO1xuICAgIHRoaXMuYnRuUmV0cnlDdWUuc3R5bGUuZGlzcGxheSA9IG9wdHMuY2FuUmV0cnkgPyAnaW5saW5lLWJsb2NrJyA6ICdub25lJztcbiAgICB0aGlzLmJ0bk5leHRBY3QudGV4dENvbnRlbnQgPSBvcHRzLmlzTGFzdEFjdCA/ICdDdXJ0YWluIENhbGwgXFx1MjE5MicgOiAnTmV4dCBBY3QgXFx1MjE5Mic7XG4gIH1cblxuICBwdWJsaWMgc2hvd1N1bW1hcnkob3B0czoge1xuICAgIHJhbms6IHN0cmluZztcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGJlc3RTY29yZTogbnVtYmVyO1xuICAgIGFjY3VyYWN5UGN0OiBudW1iZXI7XG4gICAgY2x1ZXNGb3VuZDogbnVtYmVyO1xuICAgIGNsdWVzUG9zc2libGU6IG51bWJlcjtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuYm9vdGhEZWNrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZmVlZGJhY2tQYW5lbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnN1bW1hcnlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuc3VtbWFyeVJhbmtUaXRsZS50ZXh0Q29udGVudCA9IG9wdHMucmFuaztcbiAgICB0aGlzLnN1bW1hcnlTdWJ0aXRsZS50ZXh0Q29udGVudCA9XG4gICAgICBvcHRzLmFjY3VyYWN5UGN0ID49IDgwXG4gICAgICAgID8gYFRodW5kZXJvdXMgYXBwbGF1c2UhIFlvdSBtYXN0ZXJlZCBBdXRob3IncyBUb25lIHZzLiBSZWFkZXIncyBNb29kLiBCZXN0OiAke29wdHMuYmVzdFNjb3JlfSBwdHMuYFxuICAgICAgICA6IGBUaGUgaG91c2UgbGlnaHRzIHJpc2UhIFJlcGxheSB0byBzaGFycGVuIHlvdXIgZGljdGlvbi10by1saWdodGluZyBwcmVjaXNpb24uIEJlc3Q6ICR7b3B0cy5iZXN0U2NvcmV9IHB0cy5gO1xuICAgIHRoaXMuc3VtU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcob3B0cy5zY29yZSk7XG4gICAgdGhpcy5zdW1BY2N1cmFjeS50ZXh0Q29udGVudCA9IGAke29wdHMuYWNjdXJhY3lQY3R9JWA7XG4gICAgdGhpcy5zdW1DbHVlcy50ZXh0Q29udGVudCA9IGAke29wdHMuY2x1ZXNGb3VuZH0vJHtvcHRzLmNsdWVzUG9zc2libGV9YDtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FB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WUFBSSxVQUFVLEtBQUssZUFBZTtBQUNoQyxlQUFLLGdCQUFnQjtBQUNyQixjQUFJLFNBQVMsTUFBTSxRQUFRLEdBQUc7QUFDNUIsaUJBQUssTUFBTSxTQUFTLElBQUk7QUFBQSxVQUMxQjtBQUNBLGVBQUssV0FBVztBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxLQUFLLFlBQVksR0FBRztBQUN0QixlQUFLLFFBQVEsSUFBSTtBQUFBLFFBQ25CO0FBRUEsY0FBTSxhQUFhLGNBQWMsS0FBSyxZQUFZLEVBQUU7QUFDcEQsY0FBTSxhQUFhLGNBQWMsS0FBSyxZQUFZLEVBQUU7QUFDcEQsYUFBSyxHQUFHLGFBQWEsS0FBSyxTQUFTLFlBQVksVUFBVTtBQUFBLE1BQzNEO0FBRUEsV0FBSyxZQUFZLEVBQUU7QUFBQSxJQUNyQjtBQUFBLElBRVEsS0FBSyxLQUFtQjtBQUM5QixZQUFNLEtBQUssS0FBSyxJQUFJLEtBQUssS0FBSyxJQUFJLElBQUksTUFBTSxLQUFLLGVBQWUsR0FBSSxDQUFDO0FBQ3JFLFdBQUssY0FBYztBQUNuQixXQUFLLEtBQUssRUFBRTtBQUNaLDRCQUFzQixDQUFDLE1BQU0sS0FBSyxLQUFLLENBQUMsQ0FBQztBQUFBLElBQzNDO0FBQUEsRUFDRjtBQUVBLE1BQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxPQUFLLElBQUksS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIiwgImFwcCJdCn0K
