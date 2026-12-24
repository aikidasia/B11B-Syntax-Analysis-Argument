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

  // ../tmp/pf-build-phaser-shim-70HlFa/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-70HlFa/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/bgm_cosmos.mp3",
    click: "assets/audio/sfx_click.wav",
    keystone: "assets/audio/sfx_keystone.wav",
    zap: "assets/audio/sfx_zap.wav",
    shatter: "assets/audio/sfx_shatter.wav",
    lock: "assets/audio/sfx_lock.wav",
    collapse: "assets/audio/sfx_collapse.wav",
    blocked: "assets/audio/sfx_blocked.wav"
  };
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "keystone_inference_mute",
        defaultSfxMinGapMs: 40
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        void this.mgr.load(TRACKS).then(() => {
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 650 });
          }
        });
      } else if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 650 });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.75,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      this.mgr.unlock();
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/BridgeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/spans.ts
  var SPAN_PUZZLES = [
    {
      id: 1,
      title: "The Vanished Compass",
      genre: "Observatory Mystery",
      inferenceClaim: "Maya left the observatory in a sudden hurry.",
      sentences: [
        "Rain tapped softly against the arched glass dome of the old observatory.",
        "Maya\u2019s brass astrolabe sat neatly folded inside its velvet case on the shelf.",
        "Beside the open door, her half-drunk mug of tea was still steaming next to an overturned stool.",
        "A faded star chart hung crookedly above the stone fireplace."
      ],
      correctSentenceIndex: 2,
      wrongSentenceHint: "Look for physical evidence that shows someone exited just moments ago in haste\u2014check the details near the open door.",
      deductions: [
        {
          id: "s1_a",
          text: "A still-steaming mug and overturned stool beside an open door show someone departed abruptly moments ago.",
          isSound: true,
          collapseReason: ""
        },
        {
          id: "s1_b",
          text: "Maya was chased out of the observatory by a rival astronomer.",
          isSound: false,
          collapseReason: "Unsupported leap! The passage never mentions a rival or anyone chasing Maya\u2014stick to what the overturned stool and steaming tea prove."
        },
        {
          id: "s1_c",
          text: "Maya hated the taste of the tea and threw her stool in anger.",
          isSound: false,
          collapseReason: "Unsupported leap! Nothing in the text suggests anger or disliking the tea\u2014choose the tighter deduction backed by the clues."
        }
      ],
      redHerrings: [{ id: "rh_1_1", label: "The star chart was stolen" }]
    },
    {
      id: 2,
      title: "Frost on the Conservatory",
      genre: "Botanical Science",
      inferenceClaim: "The rare desert orchids will not survive if the skylight remains broken.",
      sentences: [
        "Every winter, the botanical curator checked the brass thermometer hanging beside the glass arches.",
        "Overnight, a windstorm cracked the roof skylight, letting freezing night air pour into the orchid wing.",
        "By dawn, the desert orchids\u2019 fleshy leaves had turned translucent and limp wherever frost touched them.",
        "Nearby, the hardy pine saplings near the stone doorway showed no change at all."
      ],
      correctSentenceIndex: 2,
      wrongSentenceHint: "Find the sentence showing how the freezing air actually affected the desert orchids themselves.",
      deductions: [
        {
          id: "s2_a",
          text: "Every single plant in the entire conservatory will freeze before noon.",
          isSound: false,
          collapseReason: "Unsupported leap! Sentence 4 states the pine saplings showed no change, so the claim cannot apply to every plant."
        },
        {
          id: "s2_b",
          text: "Visible frost damage turning the orchid leaves limp proves freezing air from the skylight harms them.",
          isSound: true,
          collapseReason: ""
        },
        {
          id: "s2_c",
          text: "The curator cracked the skylight on purpose to test the pine saplings.",
          isSound: false,
          collapseReason: "Unsupported leap! The text explicitly says a windstorm cracked the skylight overnight."
        }
      ],
      redHerrings: [{ id: "rh_2_1", label: "Pine saplings froze first" }]
    },
    {
      id: 3,
      title: "The Clockmaker\u2019s Ledger",
      genre: "Historical Fiction",
      inferenceClaim: "Master Lin trusted his apprentice Clara with the shop\u2019s most delicate work.",
      sentences: [
        "Dust motes floated above the rows of pocket watches ticking along the cedar workbench.",
        "Whenever a customer brought in a simple wall clock, Master Lin repaired it himself at the front counter.",
        "Yet for the mayor\u2019s jewel-geared chronometer, he placed the magnifying loupe directly in Clara\u2019s hands without a word.",
        "Outside, carriage bells echoed down the cobblestone lane at dusk."
      ],
      correctSentenceIndex: 2,
      wrongSentenceHint: "Look for the moment Master Lin assigns a high-stakes, delicate repair to Clara instead of doing it himself.",
      deductions: [
        {
          id: "s3_a",
          text: "Master Lin was retiring the next morning and signing the shop over to Clara.",
          isSound: false,
          collapseReason: "Unsupported leap! The passage mentions no retirement or ownership transfer\u2014focus on what handing over the loupe demonstrates."
        },
        {
          id: "s3_b",
          text: "Master Lin had forgotten how to repair jewel-geared watches.",
          isSound: false,
          collapseReason: "Unsupported leap! Nothing suggests Master Lin lost his skill; he simply chose Clara for the delicate chronometer."
        },
        {
          id: "s3_c",
          text: "Silently handing Clara the loupe for the intricate chronometer shows deep confidence in her skill.",
          isSound: true,
          collapseReason: ""
        }
      ],
      redHerrings: [
        { id: "rh_3_1", label: "Clara broke the wall clock" },
        { id: "rh_3_2", label: "The mayor refused to pay" }
      ]
    },
    {
      id: 4,
      title: "Signal from the Lighthouse",
      genre: "Maritime Mystery",
      inferenceClaim: "Captain Reyes recognized the irregular lamp pattern as a deliberate warning.",
      sentences: [
        "Thick sea fog swallowed the rocky breakwater just after midnight.",
        "Normally, the north lighthouse swept a steady white beam every ten seconds without pause.",
        "Tonight, the lamp flashed three sharp bursts, went dark, and repeated\u2014so Captain Reyes immediately ordered full reverse on the engines.",
        "Below deck, the galley cook secured the brass kettles for rough water."
      ],
      correctSentenceIndex: 2,
      wrongSentenceHint: "Select the sentence that pairs the unusual flashing rhythm with Captain Reyes\u2019s immediate reaction.",
      deductions: [
        {
          id: "s4_a",
          text: "Reversing the engines the instant the rhythm changed shows Reyes read the bursts as an intentional alert.",
          isSound: true,
          collapseReason: ""
        },
        {
          id: "s4_b",
          text: "The lighthouse keeper fell asleep and accidentally bumped the lamp switch.",
          isSound: false,
          collapseReason: "Unsupported leap! A repeating pattern of three sharp bursts is deliberate, and no sleeping keeper is mentioned."
        },
        {
          id: "s4_c",
          text: "Captain Reyes planned to abandon the ship in the fog before sunrise.",
          isSound: false,
          collapseReason: "Unsupported leap! Ordering full reverse avoids danger\u2014it does not mean abandoning the vessel."
        }
      ],
      redHerrings: [
        { id: "rh_4_1", label: "The lamp burned out completely" },
        { id: "rh_4_2", label: "The cook signaled the bridge" }
      ]
    },
    {
      id: 5,
      title: "The Buried Amphitheater",
      genre: "Archaeology",
      inferenceClaim: "The ancient builders engineered the hillside theater to carry voices without amplifiers.",
      sentences: [
        "Excavators brushed volcanic ash from thirty semicircular tiers of pale limestone seating.",
        "Coins and pottery shards discovered near the entrance dated the site to the third century BCE.",
        "When Dr. Okafor whispered from the center stone tile, a teammate standing on the highest back row heard every syllable clearly.",
        "Steep drainage channels ran beneath the lowest steps to divert rainwater."
      ],
      correctSentenceIndex: 2,
      wrongSentenceHint: "Choose the sentence that directly tests how sound travels across the amphitheater.",
      deductions: [
        {
          id: "s5_a",
          text: "The ancient builders hid metallic speakers beneath the limestone seats.",
          isSound: false,
          collapseReason: "Unsupported leap! The text mentions no hidden speakers\u2014the sound travels naturally through the stone tiers."
        },
        {
          id: "s5_b",
          text: "A whisper carrying clearly from center stage to the top row demonstrates effective acoustic architecture.",
          isSound: true,
          collapseReason: ""
        },
        {
          id: "s5_c",
          text: "Only quiet whispered plays were ever performed in the theater.",
          isSound: false,
          collapseReason: "Unsupported leap! Testing acoustics with a whisper does not tell us what styles of plays were performed."
        }
      ],
      redHerrings: [
        { id: "rh_5_1", label: "Rainwater ruined the acoustics" },
        { id: "rh_5_2", label: "No one sat in the back row" }
      ]
    },
    {
      id: 6,
      title: "The Unopened Telegram",
      genre: "Literary Inference",
      inferenceClaim: "Julian already suspected the expedition had been canceled before reading the telegram.",
      sentences: [
        "A wax-sealed telegram from the Geographical Society lay untouched beside Julian\u2019s inkwell.",
        "All morning, he had watched the harbor freighters unload crates marked with his expedition\u2019s crest back onto the pier.",
        "Without breaking the seal, Julian quietly folded his maps and slid his field journal to the back of the drawer.",
        "A brass pendulum clock chimed three times in the silent study."
      ],
      correctSentenceIndex: 2,
      wrongSentenceHint: "Find the action Julian takes BEFORE opening the wax seal that reveals what he already concluded.",
      deductions: [
        {
          id: "s6_a",
          text: "Julian could not read the language printed inside the telegram.",
          isSound: false,
          collapseReason: "Unsupported leap! Nothing suggests a language barrier\u2014he never even broke the wax seal."
        },
        {
          id: "s6_b",
          text: "Julian decided to launch a secret rival expedition later that night.",
          isSound: false,
          collapseReason: "Unsupported leap! Sliding his journal to the back of the drawer indicates shelving the trip, not launching a secret one."
        },
        {
          id: "s6_c",
          text: "Packing away his maps before opening the envelope shows he deduced the cancellation from the unloaded crates.",
          isSound: true,
          collapseReason: ""
        }
      ],
      redHerrings: [
        { id: "rh_6_1", label: "The telegram was empty" },
        { id: "rh_6_2", label: "The freighters already sailed" },
        { id: "rh_6_3", label: "Julian burned his journal" }
      ]
    }
  ];

  // src/scenes/BridgeScene.ts
  var BridgeScene = class extends import_phaser.default.Scene {
    audio;
    ui;
    screen = "title";
    spanIndex = 0;
    score = 0;
    streak = 0;
    bestStreak = 0;
    herringsZapped = 0;
    collapses = 0;
    selectedSentence = null;
    selectedDeductionId = null;
    bridgeLocked = false;
    // Visual layers
    bgTile;
    gridGfx;
    bridgeGfx;
    fxGfx;
    islandLeft;
    islandRight;
    engineer;
    // World-space labels on islands
    leftBankTag;
    keystoneTag;
    rightBankTag;
    zapPromptText;
    // Layout anchors (recomputed on resize)
    stageW = 1280;
    stageH = 720;
    worldY = 230;
    leftIslandX = 240;
    rightIslandX = 1040;
    bridgeStartX = 350;
    bridgeEndX = 930;
    bridgeY = 246;
    islandScale = 0.65;
    engineerScale = 1;
    engineerStartX = 250;
    engineerEndX = 1020;
    // Animation metadata
    idleMeta = { origin: [0.5, 0.94] };
    walkMeta = { origin: [0.5, 0.94], cycleSeconds: 0.72, strideHeights: 0.9 };
    hasIdleAnim = false;
    hasWalkAnim = false;
    currentAnim = "idle";
    // Dynamic entities & timers
    herrings = [];
    shards = [];
    motes = [];
    elapsed = 0;
    lockFlash = 0;
    collapseFlash = 0;
    beamTimer = 0;
    beamTargetX = 0;
    beamTargetY = 0;
    beamColor = 5105919;
    crossingProgress = 0;
    scrollOffset = 0;
    transitionFlash = 0;
    boundResizeHandler;
    constructor() {
      super({ key: "BridgeScene" });
    }
    configure(audio, ui) {
      this.audio = audio;
      this.ui = ui;
    }
    init() {
      this.screen = "title";
      this.spanIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.herringsZapped = 0;
      this.collapses = 0;
      this.selectedSentence = null;
      this.selectedDeductionId = null;
      this.bridgeLocked = false;
      this.herrings = [];
      this.shards = [];
      this.elapsed = 0;
      this.lockFlash = 0;
      this.collapseFlash = 0;
      this.beamTimer = 0;
      this.crossingProgress = 0;
      this.transitionFlash = 0;
    }
    preload() {
      this.load.image("cosmos_bg", "assets/backgrounds/cosmos_library_bg.png");
      this.load.image("island_left", "assets/sprites/island_left.png");
      this.load.image("island_right", "assets/sprites/island_right.png");
      this.load.image("engineer_static", "assets/engineer_idle.png");
      this.load.image("red_herring", "assets/sprites/red_herring.png");
      this.load.pack("engineer_idle_pack", "assets/engineer_idle/pack.json");
      this.load.pack("engineer_walk_pack", "assets/engineer_walk/pack.json");
    }
    create() {
      const idleJson = this.cache.json.get("engineer_idle__anims");
      if (idleJson) this.idleMeta = idleJson;
      const walkJson = this.cache.json.get("engineer_walk__anims");
      if (walkJson) this.walkMeta = walkJson;
      this.hasIdleAnim = this.anims.exists("engineer_idle");
      this.hasWalkAnim = this.anims.exists("engineer_walk");
      this.bgTile = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "cosmos_bg").setOrigin(0, 0);
      this.bgTile.setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.islandLeft = this.add.image(0, 0, "island_left").setOrigin(0.5, 0.5).setDepth(5);
      this.islandRight = this.add.image(0, 0, "island_right").setOrigin(0.5, 0.5).setDepth(5);
      this.bridgeGfx = this.add.graphics().setDepth(7);
      const initialTex = this.hasIdleAnim ? "engineer_idle__f000" : "engineer_static";
      this.engineer = this.add.sprite(0, 0, initialTex).setDepth(10);
      this.applyEngineerAnim("idle");
      this.fxGfx = this.add.graphics().setDepth(15);
      const labelStyle = {
        fontFamily: "ChakraPetch, system-ui, sans-serif",
        fontSize: "12px",
        color: "#bfefff",
        backgroundColor: "rgba(8, 18, 40, 0.78)",
        padding: { x: 8, y: 4 }
      };
      this.leftBankTag = this.add.text(0, 0, "WHAT THE TEXT SAYS", labelStyle).setOrigin(0.5, 1).setDepth(12);
      this.keystoneTag = this.add.text(0, 0, "KEYSTONE \xB7 DEDUCTION", { ...labelStyle, color: "#f6d179" }).setOrigin(0.5, 1).setDepth(12);
      this.rightBankTag = this.add.text(0, 0, "INFERENCE CLAIM", { ...labelStyle, color: "#78f5be" }).setOrigin(0.5, 1).setDepth(12);
      this.zapPromptText = this.add.text(0, 0, "CLICK DRIFTING RED HERRINGS TO ZAP", {
        fontFamily: "ChakraPetch, system-ui, sans-serif",
        fontSize: "12px",
        color: "#ffb0b4",
        backgroundColor: "rgba(54, 12, 22, 0.85)",
        padding: { x: 10, y: 4 }
      }).setOrigin(0.5, 0).setDepth(14);
      this.motes = [];
      for (let i = 0; i < 36; i++) {
        this.motes.push({
          x: Math.random() * 1400,
          y: Math.random() * 440,
          r: 1.2 + Math.random() * 2.1,
          speed: 8 + Math.random() * 18,
          phase: Math.random() * Math.PI * 2,
          color: i % 3 === 0 ? 16042347 : 6023423
        });
      }
      this.applyLayout(this.scale.width, this.scale.height);
      this.boundResizeHandler = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResizeHandler);
      this.events.once("shutdown", () => {
        if (this.boundResizeHandler) {
          this.scale.off("resize", this.boundResizeHandler);
        }
        this.clearHerrings();
      });
      this.loadSpan(0, false);
      this.ui.setReady(true);
      this.ui.syncState(this.getSnapshot());
    }
    applyEngineerAnim(mode, moveSpeedPx = 220) {
      this.currentAnim = mode;
      if (mode === "walk" && this.hasWalkAnim) {
        const origin = this.walkMeta.origin ?? [0.5, 0.94];
        this.engineer.setOrigin(origin[0], origin[1]);
        this.engineer.play("engineer_walk", true);
        const cycle = this.walkMeta.cycleSeconds ?? 0.72;
        const stride = this.walkMeta.strideHeights ?? 0.9;
        const bodyH = 112 * this.engineerScale;
        const rate = import_phaser.default.Math.Clamp(moveSpeedPx * cycle / (stride * bodyH), 0.7, 1.8);
        this.engineer.anims.timeScale = rate;
      } else if (this.hasIdleAnim) {
        const origin = this.idleMeta.origin ?? [0.5, 0.94];
        this.engineer.setOrigin(origin[0], origin[1]);
        this.engineer.play("engineer_idle", true);
        this.engineer.anims.timeScale = 1;
      } else {
        this.engineer.setOrigin(0.5, 0.96);
      }
    }
    applyLayout(width, height) {
      this.stageW = Math.max(320, width);
      this.stageH = Math.max(240, height);
      this.bgTile.setSize(this.stageW, this.stageH);
      const bgScale = Math.max(this.stageH / 1024, this.stageW / 2048, 0.6);
      this.bgTile.setTileScale(bgScale, bgScale);
      const isShort = this.stageH < 460;
      const topSafe = isShort ? 38 : 68;
      const stageBottom = isShort ? this.stageH * 0.41 : this.stageH * 0.5;
      const stageCenterY = (topSafe + stageBottom) * 0.5 + (isShort ? 4 : 14);
      this.worldY = stageCenterY;
      const maxIslandW = this.stageW * 0.28;
      const maxIslandH = (stageBottom - topSafe) * 0.92;
      this.islandScale = import_phaser.default.Math.Clamp(Math.min(maxIslandW / 512, maxIslandH / 360), 0.28, 0.72);
      const marginX = Math.max(this.stageW * 0.17, 155 * this.islandScale + 20);
      this.leftIslandX = marginX;
      this.rightIslandX = this.stageW - marginX;
      this.bridgeY = this.worldY + 42 * this.islandScale;
      this.bridgeStartX = this.leftIslandX + 150 * this.islandScale;
      this.bridgeEndX = this.rightIslandX - 165 * this.islandScale;
      this.islandLeft.setPosition(this.leftIslandX, this.worldY).setScale(this.islandScale);
      this.islandRight.setPosition(this.rightIslandX, this.worldY).setScale(this.islandScale);
      this.engineerScale = import_phaser.default.Math.Clamp(this.islandScale * 1.48, 0.52, 1.05);
      this.engineer.setScale(this.engineerScale);
      this.engineerStartX = this.leftIslandX + 42 * this.islandScale;
      this.engineerEndX = this.rightIslandX + 20 * this.islandScale;
      if (this.screen !== "crossing") {
        this.engineer.setPosition(this.engineerStartX, this.bridgeY + 4);
      }
      const labelY = Math.max(topSafe + 14, this.worldY - 122 * this.islandScale);
      this.leftBankTag.setPosition(this.leftIslandX, labelY);
      this.keystoneTag.setPosition((this.bridgeStartX + this.bridgeEndX) * 0.5, labelY);
      this.rightBankTag.setPosition(this.rightIslandX, labelY);
      this.zapPromptText.setPosition(
        (this.bridgeStartX + this.bridgeEndX) * 0.5,
        this.bridgeY + Math.max(30, 50 * this.islandScale)
      );
      const fontSize = isShort ? "10px" : "12px";
      this.leftBankTag.setFontSize(fontSize);
      this.keystoneTag.setFontSize(fontSize);
      this.rightBankTag.setFontSize(fontSize);
      this.zapPromptText.setFontSize(isShort ? "10px" : "11px");
      this.positionHerrings();
    }
    startGame() {
      if (!this.engineer) return;
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.spanIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.herringsZapped = 0;
      this.collapses = 0;
      this.screen = "playing";
      this.loadSpan(0, true);
      this.ui.syncState(this.getSnapshot());
    }
    getCurrentSpan() {
      return SPAN_PUZZLES[Math.min(this.spanIndex, SPAN_PUZZLES.length - 1)];
    }
    loadSpan(index, renderUi) {
      this.spanIndex = index;
      this.selectedSentence = null;
      this.selectedDeductionId = null;
      this.bridgeLocked = false;
      this.crossingProgress = 0;
      this.lockFlash = 0;
      this.collapseFlash = 0;
      this.shards = [];
      this.engineer.setPosition(this.engineerStartX, this.bridgeY + 4);
      this.applyEngineerAnim("idle");
      const span = this.getCurrentSpan();
      this.spawnHerrings(span);
      if (renderUi) {
        this.ui.renderSpan(span);
        this.ui.syncState(this.getSnapshot());
      }
    }
    clearHerrings() {
      for (const h of this.herrings) {
        h.container.destroy();
      }
      this.herrings = [];
    }
    spawnHerrings(span) {
      this.clearHerrings();
      const count = span.redHerrings.length;
      span.redHerrings.forEach((spec, i) => {
        const ratio = count === 1 ? 0.5 : 0.26 + i / (count - 1) * 0.48;
        const yOffset = count === 1 ? -16 : i % 2 === 0 ? -24 : 18;
        const container = this.add.container(0, 0).setDepth(13);
        const sprite = this.add.image(0, 0, "red_herring").setOrigin(0.5, 0.5);
        const shardScale = import_phaser.default.Math.Clamp(this.islandScale * 0.48, 0.22, 0.34);
        sprite.setScale(shardScale);
        const tagText = this.add.text(0, -34, `\u2715 ${spec.label}`, {
          fontFamily: "ChakraPetch, system-ui, sans-serif",
          fontSize: "11px",
          color: "#ffd9db",
          align: "center"
        }).setOrigin(0.5, 0.5);
        const padX = 8;
        const padY = 4;
        const bw = tagText.width + padX * 2;
        const bh = tagText.height + padY * 2;
        const tagBg = this.add.graphics();
        tagBg.fillStyle(3803925, 0.92);
        tagBg.lineStyle(1.5, 16736872, 0.9);
        tagBg.fillRoundedRect(-bw / 2, -34 - bh / 2, bw, bh, 5);
        tagBg.strokeRoundedRect(-bw / 2, -34 - bh / 2, bw, bh, 5);
        container.add([sprite, tagBg, tagText]);
        const hitW = Math.max(96, bw + 12);
        const hitH = 92;
        container.setInteractive(
          new import_phaser.default.Geom.Rectangle(-hitW / 2, -52, hitW, hitH),
          import_phaser.default.Geom.Rectangle.Contains
        );
        if (container.input) {
          container.input.cursor = "crosshair";
        }
        container.on("pointerdown", () => {
          if (this.screen === "playing") {
            this.zapHerring(spec.id);
          }
        });
        this.herrings.push({
          id: spec.id,
          label: spec.label,
          container,
          sprite,
          tagBg,
          tagText,
          baseXRatio: ratio,
          baseYOffset: yOffset,
          phase: i * 2.1 + 0.5,
          speed: 1.45 + i * 0.28,
          alive: true
        });
      });
      this.positionHerrings();
    }
    positionHerrings() {
      const spanW = Math.max(80, this.bridgeEndX - this.bridgeStartX);
      const shardScale = import_phaser.default.Math.Clamp(this.islandScale * 0.48, 0.22, 0.34);
      for (const h of this.herrings) {
        if (!h.alive) continue;
        h.sprite.setScale(shardScale);
        const hx = this.bridgeStartX + spanW * h.baseXRatio + Math.cos(this.elapsed * h.speed * 0.65 + h.phase) * 14;
        const hy = this.bridgeY + h.baseYOffset + Math.sin(this.elapsed * h.speed + h.phase) * 10;
        h.container.setPosition(hx, hy);
        h.sprite.setRotation(Math.sin(this.elapsed * 1.2 + h.phase) * 0.08);
      }
    }
    selectSentence(index) {
      if (this.screen !== "playing") return;
      const span = this.getCurrentSpan();
      if (index < 0 || index >= span.sentences.length) return;
      this.audio.unlockAndStartBgm();
      this.audio.play("click", { volume: 0.65 });
      this.selectedSentence = index;
      this.ui.syncState(this.getSnapshot());
    }
    selectDeduction(id) {
      if (this.screen !== "playing") return;
      const span = this.getCurrentSpan();
      if (!span.deductions.some((d) => d.id === id)) return;
      this.audio.unlockAndStartBgm();
      this.audio.play("keystone", { volume: 0.72 });
      this.selectedDeductionId = id;
      this.ui.syncState(this.getSnapshot());
    }
    zapHerring(id) {
      if (this.screen !== "playing") return false;
      const target = id ? this.herrings.find((h) => h.alive && h.id === id) : this.herrings.find((h) => h.alive);
      if (!target) return false;
      this.audio.unlockAndStartBgm();
      this.audio.play("zap", { volume: 0.78 });
      this.audio.play("shatter", { volume: 0.72 });
      target.alive = false;
      this.beamTimer = 0.28;
      this.beamTargetX = target.container.x;
      this.beamTargetY = target.container.y;
      this.beamColor = 5105919;
      for (let i = 0; i < 18; i++) {
        const ang = Math.PI * 2 * i / 18 + Math.random() * 0.25;
        const spd = 75 + Math.random() * 140;
        this.shards.push({
          x: target.container.x,
          y: target.container.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 9,
          len: 7 + Math.random() * 10,
          color: i % 2 === 0 ? 16736872 : 5105919,
          alpha: 1
        });
      }
      target.container.setVisible(false);
      target.container.disableInteractive();
      this.herringsZapped += 1;
      this.score += 50;
      if (navigator.vibrate) {
        try {
          navigator.vibrate(14);
        } catch {
        }
      }
      const remaining = this.getRemainingHerringsCount();
      if (remaining === 0) {
        this.ui.showFeedback(
          "success",
          "PATH CLEAR",
          `Red herring disintegrated (+50)! Now lock in your evidence sentence and keystone deduction.`
        );
      } else {
        this.ui.showFeedback(
          "success",
          "ZAPPED +50",
          `False claim "${target.label}" disintegrated! ${remaining} red herring${remaining === 1 ? "" : "s"} remaining.`
        );
      }
      this.ui.syncState(this.getSnapshot());
      return true;
    }
    attemptLock() {
      if (this.screen !== "playing") return false;
      if (this.selectedSentence === null || this.selectedDeductionId === null) return false;
      this.audio.unlockAndStartBgm();
      const blocking = this.herrings.find((h) => h.alive);
      if (blocking) {
        this.audio.play("blocked", { volume: 0.78 });
        this.beamTimer = 0.24;
        this.beamTargetX = blocking.container.x;
        this.beamTargetY = blocking.container.y;
        this.beamColor = 16736872;
        this.cameras.main.shake(140, 4e-3);
        this.ui.showFeedback(
          "warn",
          "PATH BLOCKED",
          `Red Herring debris ("${blocking.label}") is blocking the blueprint beam! Click or tap it in the chasm to zap it first.`
        );
        return false;
      }
      const span = this.getCurrentSpan();
      const chosenDed = span.deductions.find((d) => d.id === this.selectedDeductionId);
      const evidenceRight = this.selectedSentence === span.correctSentenceIndex;
      const deductionRight = Boolean(chosenDed?.isSound);
      if (evidenceRight && deductionRight) {
        this.bridgeLocked = true;
        this.lockFlash = 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const bonus = 150 + this.streak * 25;
        this.score += bonus;
        this.audio.play("lock", { volume: 0.85 });
        if (navigator.vibrate) {
          try {
            navigator.vibrate([15, 40, 20]);
          } catch {
          }
        }
        this.screen = "crossing";
        this.crossingProgress = 0;
        this.applyEngineerAnim("walk", 240);
        this.ui.highlightHintSentence(null);
        this.ui.showFeedback(
          "success",
          `SPAN LOCKED +${bonus}`,
          "Evidence and keystone deduction verified! Crossing to the next floating library island\u2026"
        );
        this.ui.syncState(this.getSnapshot());
        return true;
      }
      this.triggerBridgeCollapse(span, evidenceRight, chosenDed?.collapseReason ?? "");
      return false;
    }
    triggerBridgeCollapse(span, evidenceRight, collapseReason) {
      this.collapses += 1;
      this.streak = 0;
      this.collapseFlash = 1;
      this.audio.play("collapse", { volume: 0.85 });
      this.cameras.main.shake(260, 9e-3);
      if (navigator.vibrate) {
        try {
          navigator.vibrate([25, 35, 25]);
        } catch {
        }
      }
      const spanW = this.bridgeEndX - this.bridgeStartX;
      for (let i = 0; i < 20; i++) {
        const px = this.bridgeStartX + spanW * i / 19;
        this.shards.push({
          x: px,
          y: this.bridgeY + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 80,
          rot: (Math.random() - 0.5) * 0.8,
          vrot: (Math.random() - 0.5) * 6,
          len: 16 + Math.random() * 20,
          color: i % 3 === 0 ? 16736872 : 16042347,
          alpha: 1
        });
      }
      this.ui.highlightHintSentence(span.correctSentenceIndex);
      if (!evidenceRight && collapseReason) {
        this.ui.showFeedback(
          "error",
          "BRIDGE COLLAPSED",
          `Wrong evidence sentence and unsupported leap! Check highlighted Sentence #${span.correctSentenceIndex + 1}, then pick the tighter deduction.`
        );
        this.selectedSentence = null;
        this.selectedDeductionId = null;
      } else if (!evidenceRight) {
        this.ui.showFeedback(
          "error",
          "EVIDENCE MISMATCH",
          `Bridge collapsed! ${span.wrongSentenceHint} (See highlighted Sentence #${span.correctSentenceIndex + 1}).`
        );
        this.selectedSentence = null;
      } else {
        this.ui.showFeedback("error", "UNSUPPORTED LEAP", collapseReason);
        this.selectedDeductionId = null;
      }
      this.ui.syncState(this.getSnapshot());
    }
    getRemainingHerringsCount() {
      return this.herrings.reduce((acc, h) => acc + (h.alive ? 1 : 0), 0);
    }
    getSnapshot() {
      return {
        screen: this.screen,
        spanIndex: this.spanIndex,
        totalSpans: SPAN_PUZZLES.length,
        score: this.score,
        lives: 3,
        streak: this.streak,
        bestStreak: this.bestStreak,
        herringsZapped: this.herringsZapped,
        remainingHerrings: this.getRemainingHerringsCount(),
        selectedSentence: this.selectedSentence,
        selectedDeductionId: this.selectedDeductionId,
        bridgeLocked: this.bridgeLocked,
        collapses: this.collapses,
        player: {
          x: Math.round(this.engineer?.x ?? 0),
          y: Math.round(this.engineer?.y ?? 0)
        }
      };
    }
    stepSim(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.05);
      this.elapsed += safeDt;
      const bgScrollSpeed = this.screen === "crossing" ? 48 : 8;
      this.scrollOffset += bgScrollSpeed * safeDt;
      this.bgTile.tilePositionX = this.scrollOffset;
      const bobL = Math.sin(this.elapsed * 1.15) * 4;
      const bobR = Math.sin(this.elapsed * 1.15 + 1.4) * 4;
      this.islandLeft.y = this.worldY + bobL;
      this.islandRight.y = this.worldY + bobR;
      if (this.lockFlash > 0) this.lockFlash = Math.max(0, this.lockFlash - safeDt * 1.6);
      if (this.collapseFlash > 0) this.collapseFlash = Math.max(0, this.collapseFlash - safeDt * 1.8);
      if (this.beamTimer > 0) this.beamTimer = Math.max(0, this.beamTimer - safeDt);
      if (this.transitionFlash > 0) this.transitionFlash = Math.max(0, this.transitionFlash - safeDt * 2.2);
      for (const m of this.motes) {
        m.x -= m.speed * safeDt;
        if (m.x < -10) {
          m.x = this.stageW + 10;
          m.y = Math.random() * (this.stageH * 0.55);
        }
      }
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const s = this.shards[i];
        s.x += s.vx * safeDt;
        s.y += s.vy * safeDt;
        s.vy += 380 * safeDt;
        s.rot += s.vrot * safeDt;
        s.alpha -= safeDt * 1.35;
        if (s.alpha <= 0) {
          this.shards.splice(i, 1);
        }
      }
      this.positionHerrings();
      const showZapPrompt = this.screen === "playing" && this.getRemainingHerringsCount() > 0 && this.stageH >= 460;
      this.zapPromptText.setVisible(showZapPrompt);
      if (showZapPrompt) {
        this.zapPromptText.setAlpha(0.75 + Math.sin(this.elapsed * 4.5) * 0.22);
      }
      if (this.screen === "crossing") {
        this.crossingProgress += safeDt * 0.72;
        const t = import_phaser.default.Math.Clamp(this.crossingProgress, 0, 1);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        this.engineer.x = import_phaser.default.Math.Linear(this.engineerStartX, this.engineerEndX, eased);
        this.engineer.y = this.bridgeY + 4 + import_phaser.default.Math.Linear(bobL, bobR, eased);
        if (this.crossingProgress >= 1.15) {
          if (this.spanIndex + 1 < SPAN_PUZZLES.length) {
            this.transitionFlash = 1;
            this.screen = "playing";
            this.loadSpan(this.spanIndex + 1, true);
          } else {
            this.screen = "gameover";
            this.applyEngineerAnim("idle");
            this.ui.syncState(this.getSnapshot());
          }
        }
      } else {
        this.engineer.x = this.engineerStartX;
        this.engineer.y = this.bridgeY + 4 + bobL;
      }
      this.drawCosmicGrid();
      this.drawBlueprintBridge(bobL, bobR);
      this.drawEffects(bobL);
    }
    update(_time, delta) {
      this.stepSim(delta / 1e3);
    }
    drawCosmicGrid() {
      const g = this.gridGfx;
      g.clear();
      const midX = (this.bridgeStartX + this.bridgeEndX) * 0.5;
      g.lineStyle(1, 5105919, 0.12);
      g.strokeCircle(midX, this.bridgeY, Math.max(70, (this.bridgeEndX - this.bridgeStartX) * 0.26));
      g.lineStyle(1, 16042347, 0.1);
      g.strokeCircle(midX, this.bridgeY, Math.max(46, (this.bridgeEndX - this.bridgeStartX) * 0.16));
      for (const m of this.motes) {
        const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.elapsed * 2.5 + m.phase));
        g.fillStyle(m.color, a);
        g.fillCircle(m.x, m.y, m.r);
      }
    }
    drawBlueprintBridge(bobL, bobR) {
      const g = this.bridgeGfx;
      g.clear();
      const x0 = this.bridgeStartX;
      const x1 = this.bridgeEndX;
      const y0 = this.bridgeY + bobL;
      const y1 = this.bridgeY + bobR;
      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const spanW = Math.max(60, x1 - x0);
      const trussH = Math.max(24, 40 * this.islandScale);
      const hasEvidence = this.selectedSentence !== null || this.bridgeLocked;
      const hasKeystone = this.selectedDeductionId !== null || this.bridgeLocked;
      const locked = this.bridgeLocked;
      const guideColor = this.collapseFlash > 0 ? 16736872 : 5105919;
      const guideAlpha = locked ? 0.95 : 0.26 + Math.sin(this.elapsed * 3) * 0.06;
      g.lineStyle(locked ? 3.5 : 1.5, guideColor, guideAlpha);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.moveTo(x0, y0 + trussH);
      g.lineTo(x1, y1 + trussH);
      g.strokePath();
      const bays = 6;
      for (let i = 0; i < bays; i++) {
        const tA = i / bays;
        const tB = (i + 1) / bays;
        const ax = import_phaser.default.Math.Linear(x0, x1, tA);
        const bx = import_phaser.default.Math.Linear(x0, x1, tB);
        const ay = import_phaser.default.Math.Linear(y0, y1, tA);
        const by = import_phaser.default.Math.Linear(y0, y1, tB);
        const isLeftHalf = i < bays / 2;
        const lit = locked || isLeftHalf && hasEvidence;
        const col = this.collapseFlash > 0 ? 16736872 : locked ? 5435560 : 5105919;
        const alpha = lit ? locked ? 0.95 : 0.72 : 0.18;
        if (locked) {
          g.fillStyle(5105919, 0.14 + this.lockFlash * 0.25);
          g.fillRect(ax, Math.min(ay, by), bx - ax, trussH);
        }
        g.lineStyle(lit ? 2.5 : 1.2, col, alpha);
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(ax, ay + trussH);
        g.moveTo(ax, ay);
        g.lineTo(bx, by + trussH);
        g.moveTo(bx, by);
        g.lineTo(ax, ay + trussH);
        g.strokePath();
      }
      if (locked) {
        g.lineStyle(7, 5105919, 0.25 + this.lockFlash * 0.35);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.strokePath();
        g.lineStyle(3, 15269887, 0.95);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.strokePath();
      }
      const kwTop = Math.min(34, spanW * 0.11);
      const kwBot = kwTop * 0.64;
      const kh = trussH * 0.92;
      const kTopY = midY - 6;
      const keystoneColor = this.collapseFlash > 0 ? 16736872 : locked ? 5435560 : hasKeystone ? 16042347 : 5105919;
      g.fillStyle(keystoneColor, locked ? 0.42 : hasKeystone ? 0.28 : 0.08);
      g.lineStyle(hasKeystone || locked ? 2.8 : 1.5, keystoneColor, hasKeystone || locked ? 0.95 : 0.45);
      g.beginPath();
      g.moveTo(midX - kwTop, kTopY);
      g.lineTo(midX + kwTop, kTopY);
      g.lineTo(midX + kwBot, kTopY + kh);
      g.lineTo(midX - kwBot, kTopY + kh);
      g.closePath();
      g.fillPath();
      g.strokePath();
      if (hasKeystone || locked) {
        g.fillStyle(locked ? 15400950 : 16770984, 0.85);
        g.fillCircle(midX, kTopY + kh * 0.48, 4.5 + Math.sin(this.elapsed * 5) * 1.2);
      }
      g.fillStyle(hasEvidence ? 5105919 : 2511996, 0.95);
      g.fillCircle(x0, y0, 5.5);
      g.fillStyle(locked ? 5435560 : 2778714, 0.95);
      g.fillCircle(x1, y1, 5.5);
    }
    drawEffects(bobL) {
      const g = this.fxGfx;
      g.clear();
      if (this.beamTimer > 0) {
        const originX = this.engineer.x + 26 * this.engineerScale;
        const originY = this.engineer.y - 54 * this.engineerScale + bobL * 0.1;
        const intensity = import_phaser.default.Math.Clamp(this.beamTimer / 0.28, 0, 1);
        g.lineStyle(10 * intensity, this.beamColor, 0.28 * intensity);
        g.beginPath();
        g.moveTo(originX, originY);
        g.lineTo(this.beamTargetX, this.beamTargetY);
        g.strokePath();
        g.lineStyle(3.5 * intensity, 16777215, 0.95 * intensity);
        g.beginPath();
        g.moveTo(originX, originY);
        g.lineTo(this.beamTargetX, this.beamTargetY);
        g.strokePath();
        g.fillStyle(this.beamColor, 0.65 * intensity);
        g.fillCircle(this.beamTargetX, this.beamTargetY, 22 * (1.2 - intensity * 0.5));
      }
      for (const s of this.shards) {
        g.lineStyle(3, s.color, Math.max(0, s.alpha));
        const dx = Math.cos(s.rot) * s.len * 0.5;
        const dy = Math.sin(s.rot) * s.len * 0.5;
        g.beginPath();
        g.moveTo(s.x - dx, s.y - dy);
        g.lineTo(s.x + dx, s.y + dy);
        g.strokePath();
      }
      if (this.transitionFlash > 0) {
        g.fillStyle(5105919, this.transitionFlash * 0.18);
        g.fillRect(0, 0, this.stageW, this.stageH);
      }
    }
  };

  // src/ui/WorkbenchUI.ts
  var DEDUCTION_KEYS = ["Q", "W", "E"];
  var WorkbenchUI = class {
    hudBar;
    bottomDock;
    titleOverlay;
    victoryOverlay;
    startBtn;
    replayBtn;
    muteBtn;
    lockBtn;
    hudSpan;
    caseTitlePill;
    hudScore;
    hudStreak;
    sentenceList;
    deductionList;
    inferenceClaim;
    chipEvidence;
    chipKeystone;
    chipHerrings;
    feedbackBanner;
    feedbackTag;
    feedbackText;
    statScore;
    statStreak;
    statZapped;
    victorySummary;
    evidenceHintKey;
    deductionHintKey;
    currentSpan = null;
    hintSentenceIndex = null;
    callbacks;
    isCoarsePointer;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
      this.hudBar = document.getElementById("hud-bar");
      this.bottomDock = document.getElementById("bottom-dock");
      this.titleOverlay = document.getElementById("title-overlay");
      this.victoryOverlay = document.getElementById("victory-overlay");
      this.startBtn = document.getElementById("start-btn");
      this.replayBtn = document.getElementById("replay-btn");
      this.muteBtn = document.getElementById("mute-btn");
      this.lockBtn = document.getElementById("lock-btn");
      this.hudSpan = document.getElementById("hud-span");
      this.caseTitlePill = document.getElementById("case-title-pill");
      this.hudScore = document.getElementById("hud-score");
      this.hudStreak = document.getElementById("hud-streak");
      this.sentenceList = document.getElementById("sentence-list");
      this.deductionList = document.getElementById("deduction-list");
      this.inferenceClaim = document.getElementById("inference-claim");
      this.chipEvidence = document.getElementById("chip-evidence");
      this.chipKeystone = document.getElementById("chip-keystone");
      this.chipHerrings = document.getElementById("chip-herrings");
      this.feedbackBanner = document.getElementById("feedback-banner");
      this.feedbackTag = document.getElementById("feedback-tag");
      this.feedbackText = document.getElementById("feedback-text");
      this.statScore = document.getElementById("stat-score");
      this.statStreak = document.getElementById("stat-streak");
      this.statZapped = document.getElementById("stat-zapped");
      this.victorySummary = document.getElementById("victory-summary");
      this.evidenceHintKey = document.getElementById("evidence-hint-key");
      this.deductionHintKey = document.getElementById("deduction-hint-key");
      if (this.isCoarsePointer) {
        this.evidenceHintKey.textContent = "Tap to select";
        this.deductionHintKey.textContent = "Tap to fit";
      }
      this.startBtn.disabled = true;
      this.bindEvents();
    }
    setReady(ready) {
      this.startBtn.disabled = !ready;
    }
    setMuteLabel(muted) {
      this.muteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        this.callbacks.onStart();
      });
      this.replayBtn.addEventListener("click", () => {
        this.callbacks.onReplay();
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuteLabel(muted);
      });
      this.lockBtn.addEventListener("click", () => {
        this.callbacks.onAttemptLock();
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (!this.titleOverlay.classList.contains("hidden")) {
          if ((key === "enter" || key === " ") && !this.startBtn.disabled) {
            e.preventDefault();
            this.callbacks.onStart();
          }
          return;
        }
        if (!this.victoryOverlay.classList.contains("hidden")) {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.callbacks.onReplay();
          }
          return;
        }
        if (!this.currentSpan) return;
        if (key >= "1" && key <= "4") {
          const idx = parseInt(key, 10) - 1;
          if (idx < this.currentSpan.sentences.length) {
            e.preventDefault();
            this.callbacks.onSelectSentence(idx);
          }
        } else if (key === "q" || key === "w" || key === "e") {
          const idx = DEDUCTION_KEYS.indexOf(key.toUpperCase());
          if (idx >= 0 && idx < this.currentSpan.deductions.length) {
            e.preventDefault();
            this.callbacks.onSelectDeduction(this.currentSpan.deductions[idx].id);
          }
        } else if (key === "enter" || key === " ") {
          if (!this.lockBtn.disabled) {
            e.preventDefault();
            this.callbacks.onAttemptLock();
          }
        } else if (key === "m") {
          const muted = this.callbacks.onToggleMute();
          this.setMuteLabel(muted);
        }
      });
    }
    renderSpan(span) {
      this.currentSpan = span;
      this.hintSentenceIndex = null;
      this.caseTitlePill.textContent = `${span.title} \xB7 ${span.genre}`;
      this.inferenceClaim.textContent = `\u201C${span.inferenceClaim}\u201D`;
      this.sentenceList.innerHTML = "";
      span.sentences.forEach((sentence, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.dataset.sentenceIndex = String(idx);
        btn.innerHTML = `<span class="choice-key">${idx + 1}</span><span>${sentence}</span>`;
        btn.addEventListener("click", () => this.callbacks.onSelectSentence(idx));
        this.sentenceList.appendChild(btn);
      });
      this.deductionList.innerHTML = "";
      span.deductions.forEach((ded, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.dataset.deductionId = ded.id;
        const keyLabel = DEDUCTION_KEYS[idx] ?? String(idx + 1);
        btn.innerHTML = `<span class="choice-key">${keyLabel}</span><span>${ded.text}</span>`;
        btn.addEventListener("click", () => this.callbacks.onSelectDeduction(ded.id));
        this.deductionList.appendChild(btn);
      });
      this.clearFeedback();
    }
    highlightHintSentence(index) {
      this.hintSentenceIndex = index;
      const buttons = this.sentenceList.querySelectorAll(".choice-btn");
      buttons.forEach((btn) => {
        const idx = Number(btn.dataset.sentenceIndex);
        btn.classList.toggle("hint-glow", index !== null && idx === index);
      });
    }
    showFeedback(kind, tag, message) {
      this.feedbackBanner.className = `visible kind-${kind}`;
      this.feedbackTag.textContent = tag;
      this.feedbackText.textContent = message;
    }
    clearFeedback() {
      this.feedbackBanner.className = "";
      this.feedbackTag.textContent = "";
      this.feedbackText.textContent = "";
    }
    syncState(state) {
      const isTitle = state.screen === "title";
      const isVictory = state.screen === "gameover";
      const isPlaying = state.screen === "playing" || state.screen === "crossing";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.victoryOverlay.classList.toggle("hidden", !isVictory);
      this.hudBar.classList.toggle("hidden", !isPlaying);
      this.bottomDock.classList.toggle("hidden", !isPlaying);
      this.hudSpan.textContent = `${Math.min(state.spanIndex + 1, state.totalSpans)} / ${state.totalSpans}`;
      this.hudScore.textContent = String(state.score);
      this.hudStreak.textContent = String(state.streak);
      const sBtns = this.sentenceList.querySelectorAll(".choice-btn");
      sBtns.forEach((btn) => {
        const idx = Number(btn.dataset.sentenceIndex);
        btn.classList.toggle("selected", state.selectedSentence === idx);
        btn.classList.toggle("hint-glow", this.hintSentenceIndex !== null && idx === this.hintSentenceIndex);
        btn.disabled = state.screen === "crossing";
      });
      const dBtns = this.deductionList.querySelectorAll(".choice-btn");
      dBtns.forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.deductionId === state.selectedDeductionId);
        btn.disabled = state.screen === "crossing";
      });
      const hasEvidence = state.selectedSentence !== null;
      const hasKeystone = state.selectedDeductionId !== null;
      const herringsClear = state.remainingHerrings === 0;
      this.chipEvidence.className = `status-chip ${hasEvidence ? "ready" : ""}`;
      this.chipEvidence.textContent = hasEvidence ? `Evidence #${(state.selectedSentence ?? 0) + 1}` : "Pick Evidence";
      this.chipKeystone.className = `status-chip ${hasKeystone ? "ready" : ""}`;
      this.chipKeystone.textContent = hasKeystone ? "Keystone Set" : "Pick Keystone";
      this.chipHerrings.className = `status-chip ${herringsClear ? "ready" : "alert"}`;
      this.chipHerrings.textContent = herringsClear ? "Path Clear" : `Zap Herrings: ${state.remainingHerrings}`;
      this.lockBtn.disabled = !(hasEvidence && hasKeystone) || state.screen === "crossing";
      if (state.screen === "crossing") {
        this.lockBtn.textContent = "SPAN LOCKED \u2713";
      } else if (!herringsClear && hasEvidence && hasKeystone) {
        this.lockBtn.textContent = "CLEAR HERRINGS OR TEST";
      } else {
        this.lockBtn.textContent = this.isCoarsePointer ? "LOCK BRIDGE" : "LOCK BRIDGE [SPACE]";
      }
      if (isVictory) {
        this.statScore.textContent = String(state.score);
        this.statStreak.textContent = String(state.bestStreak);
        this.statZapped.textContent = String(state.herringsZapped);
        this.victorySummary.textContent = state.collapses === 0 ? "Flawless engineering! Every inference bridge locked on the first try with zero unsupported leaps." : `All ${state.totalSpans} spans bridged! You recovered cleanly from ${state.collapses} bridge collapse${state.collapses === 1 ? "" : "s"} by tightening each deduction to the text.`;
      }
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new GameAudio();
    const scene = new BridgeScene();
    const ui = new WorkbenchUI({
      onStart: () => scene.startGame(),
      onReplay: () => scene.startGame(),
      onSelectSentence: (idx) => scene.selectSentence(idx),
      onSelectDeduction: (id) => scene.selectDeduction(id),
      onAttemptLock: () => scene.attemptLock(),
      onToggleMute: () => audio.toggleMute()
    });
    ui.setMuteLabel(audio.isMuted());
    scene.configure(audio, ui);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#070d1e",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (g) => {
          enableTileSpriteHardwareRepeat(g);
          const canvas = g.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [scene]
    });
    const handle = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSim(dt);
        }
      },
      pause() {
        game.scene.pause("BridgeScene");
      },
      resume() {
        game.scene.resume("BridgeScene");
      },
      startGame() {
        scene.startGame();
      },
      selectSentence(index) {
        scene.selectSentence(index);
      },
      selectDeduction(id) {
        scene.selectDeduction(id);
      },
      zapHerring(id) {
        return scene.zapHerring(id);
      },
      attemptLock() {
        return scene.attemptLock();
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTcwSGxGYS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9CcmlkZ2VTY2VuZS50cyIsICIuLi9zcmMvZGF0YS9zcGFucy50cyIsICIuLi9zcmMvdWkvV29ya2JlbmNoVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgR2FtZUF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBCcmlkZ2VTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0JyaWRnZVNjZW5lJztcbmltcG9ydCB7IFdvcmtiZW5jaFVJIH0gZnJvbSAnLi91aS9Xb3JrYmVuY2hVSSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgdW5rbm93biBhcyB7IHJlbmRlck5vZGVzPzogeyBnZXROb2RlPzogKGs6IHN0cmluZykgPT4gYW55IH0gfSlcbiAgICA/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250cyBjaGVjayByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgR2FtZUF1ZGlvKCk7XG4gIGNvbnN0IHNjZW5lID0gbmV3IEJyaWRnZVNjZW5lKCk7XG5cbiAgY29uc3QgdWkgPSBuZXcgV29ya2JlbmNoVUkoe1xuICAgIG9uU3RhcnQ6ICgpID0+IHNjZW5lLnN0YXJ0R2FtZSgpLFxuICAgIG9uUmVwbGF5OiAoKSA9PiBzY2VuZS5zdGFydEdhbWUoKSxcbiAgICBvblNlbGVjdFNlbnRlbmNlOiAoaWR4KSA9PiBzY2VuZS5zZWxlY3RTZW50ZW5jZShpZHgpLFxuICAgIG9uU2VsZWN0RGVkdWN0aW9uOiAoaWQpID0+IHNjZW5lLnNlbGVjdERlZHVjdGlvbihpZCksXG4gICAgb25BdHRlbXB0TG9jazogKCkgPT4gc2NlbmUuYXR0ZW1wdExvY2soKSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IGF1ZGlvLnRvZ2dsZU11dGUoKSxcbiAgfSk7XG4gIHVpLnNldE11dGVMYWJlbChhdWRpby5pc011dGVkKCkpO1xuICBzY2VuZS5jb25maWd1cmUoYXVkaW8sIHVpKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBkMWUnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGcpID0+IHtcbiAgICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGcpO1xuICAgICAgICBjb25zdCBjYW52YXMgPSBnLmNhbnZhcztcbiAgICAgICAgaWYgKGNhbnZhcykge1xuICAgICAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gKDEgLyA2MCkpKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNjZW5lLnN0ZXBTaW0oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdCcmlkZ2VTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0JyaWRnZVNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBzY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdFNlbnRlbmNlKGluZGV4OiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNlbGVjdFNlbnRlbmNlKGluZGV4KTtcbiAgICB9LFxuICAgIHNlbGVjdERlZHVjdGlvbihpZDogc3RyaW5nKSB7XG4gICAgICBzY2VuZS5zZWxlY3REZWR1Y3Rpb24oaWQpO1xuICAgIH0sXG4gICAgemFwSGVycmluZyhpZD86IHN0cmluZykge1xuICAgICAgcmV0dXJuIHNjZW5lLnphcEhlcnJpbmcoaWQpO1xuICAgIH0sXG4gICAgYXR0ZW1wdExvY2soKSB7XG4gICAgICByZXR1cm4gc2NlbmUuYXR0ZW1wdExvY2soKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2NsaWNrJ1xuICB8ICdrZXlzdG9uZSdcbiAgfCAnemFwJ1xuICB8ICdzaGF0dGVyJ1xuICB8ICdsb2NrJ1xuICB8ICdjb2xsYXBzZSdcbiAgfCAnYmxvY2tlZCc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jb3Ntb3MubXAzJyxcbiAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gIGtleXN0b25lOiAnYXNzZXRzL2F1ZGlvL3NmeF9rZXlzdG9uZS53YXYnLFxuICB6YXA6ICdhc3NldHMvYXVkaW8vc2Z4X3phcC53YXYnLFxuICBzaGF0dGVyOiAnYXNzZXRzL2F1ZGlvL3NmeF9zaGF0dGVyLndhdicsXG4gIGxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2xvY2sud2F2JyxcbiAgY29sbGFwc2U6ICdhc3NldHMvYXVkaW8vc2Z4X2NvbGxhcHNlLndhdicsXG4gIGJsb2NrZWQ6ICdhc3NldHMvYXVkaW8vc2Z4X2Jsb2NrZWQud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBHYW1lQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAna2V5c3RvbmVfaW5mZXJlbmNlX211dGUnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICB2b2lkIHRoaXMubWdyLmxvYWQoVFJBQ0tTKS50aGVuKCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDY1MCB9KTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjUwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNzUsXG4gICAgICBqaXR0ZXI6IG9wdHM/LmppdHRlciA/PyAwLjA0LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU1BBTl9QVVpaTEVTIH0gZnJvbSAnLi4vZGF0YS9zcGFucyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QsIFNjcmVlblN0YXRlLCBTcGFuUHV6emxlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBXb3JrYmVuY2hVSSB9IGZyb20gJy4uL3VpL1dvcmtiZW5jaFVJJztcblxuaW50ZXJmYWNlIEFuaW1NZXRhIHtcbiAgb3JpZ2luPzogW251bWJlciwgbnVtYmVyXTtcbiAgY3ljbGVTZWNvbmRzPzogbnVtYmVyO1xuICBzdHJpZGVIZWlnaHRzPzogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdIZXJyaW5nIHtcbiAgaWQ6IHN0cmluZztcbiAgbGFiZWw6IHN0cmluZztcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdGFnQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgdGFnVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGJhc2VYUmF0aW86IG51bWJlcjsgLy8gMC4uMSBhY3Jvc3MgY2hhc21cbiAgYmFzZVlPZmZzZXQ6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgYWxpdmU6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBDb2xsYXBzZVNoYXJkIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJvdDogbnVtYmVyO1xuICB2cm90OiBudW1iZXI7XG4gIGxlbjogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3Rhck1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgQnJpZGdlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogR2FtZUF1ZGlvO1xuICBwcml2YXRlIHVpITogV29ya2JlbmNoVUk7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzcGFuSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGhlcnJpbmdzWmFwcGVkID0gMDtcbiAgcHJpdmF0ZSBjb2xsYXBzZXMgPSAwO1xuICBwcml2YXRlIHNlbGVjdGVkU2VudGVuY2U6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNlbGVjdGVkRGVkdWN0aW9uSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJyaWRnZUxvY2tlZCA9IGZhbHNlO1xuXG4gIC8vIFZpc3VhbCBsYXllcnNcbiAgcHJpdmF0ZSBiZ1RpbGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJyaWRnZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBpc2xhbmRMZWZ0ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGlzbGFuZFJpZ2h0ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGVuZ2luZWVyITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcblxuICAvLyBXb3JsZC1zcGFjZSBsYWJlbHMgb24gaXNsYW5kc1xuICBwcml2YXRlIGxlZnRCYW5rVGFnITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUga2V5c3RvbmVUYWchOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByaWdodEJhbmtUYWchOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB6YXBQcm9tcHRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gTGF5b3V0IGFuY2hvcnMgKHJlY29tcHV0ZWQgb24gcmVzaXplKVxuICBwcml2YXRlIHN0YWdlVyA9IDEyODA7XG4gIHByaXZhdGUgc3RhZ2VIID0gNzIwO1xuICBwcml2YXRlIHdvcmxkWSA9IDIzMDtcbiAgcHJpdmF0ZSBsZWZ0SXNsYW5kWCA9IDI0MDtcbiAgcHJpdmF0ZSByaWdodElzbGFuZFggPSAxMDQwO1xuICBwcml2YXRlIGJyaWRnZVN0YXJ0WCA9IDM1MDtcbiAgcHJpdmF0ZSBicmlkZ2VFbmRYID0gOTMwO1xuICBwcml2YXRlIGJyaWRnZVkgPSAyNDY7XG4gIHByaXZhdGUgaXNsYW5kU2NhbGUgPSAwLjY1O1xuICBwcml2YXRlIGVuZ2luZWVyU2NhbGUgPSAxO1xuICBwcml2YXRlIGVuZ2luZWVyU3RhcnRYID0gMjUwO1xuICBwcml2YXRlIGVuZ2luZWVyRW5kWCA9IDEwMjA7XG5cbiAgLy8gQW5pbWF0aW9uIG1ldGFkYXRhXG4gIHByaXZhdGUgaWRsZU1ldGE6IEFuaW1NZXRhID0geyBvcmlnaW46IFswLjUsIDAuOTRdIH07XG4gIHByaXZhdGUgd2Fsa01ldGE6IEFuaW1NZXRhID0geyBvcmlnaW46IFswLjUsIDAuOTRdLCBjeWNsZVNlY29uZHM6IDAuNzIsIHN0cmlkZUhlaWdodHM6IDAuOSB9O1xuICBwcml2YXRlIGhhc0lkbGVBbmltID0gZmFsc2U7XG4gIHByaXZhdGUgaGFzV2Fsa0FuaW0gPSBmYWxzZTtcbiAgcHJpdmF0ZSBjdXJyZW50QW5pbTogJ2lkbGUnIHwgJ3dhbGsnID0gJ2lkbGUnO1xuXG4gIC8vIER5bmFtaWMgZW50aXRpZXMgJiB0aW1lcnNcbiAgcHJpdmF0ZSBoZXJyaW5nczogRmxvYXRpbmdIZXJyaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBzaGFyZHM6IENvbGxhcHNlU2hhcmRbXSA9IFtdO1xuICBwcml2YXRlIG1vdGVzOiBTdGFyTW90ZVtdID0gW107XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgbG9ja0ZsYXNoID0gMDtcbiAgcHJpdmF0ZSBjb2xsYXBzZUZsYXNoID0gMDtcbiAgcHJpdmF0ZSBiZWFtVGltZXIgPSAwO1xuICBwcml2YXRlIGJlYW1UYXJnZXRYID0gMDtcbiAgcHJpdmF0ZSBiZWFtVGFyZ2V0WSA9IDA7XG4gIHByaXZhdGUgYmVhbUNvbG9yID0gMHg0ZGU4ZmY7XG4gIHByaXZhdGUgY3Jvc3NpbmdQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgc2Nyb2xsT2Zmc2V0ID0gMDtcbiAgcHJpdmF0ZSB0cmFuc2l0aW9uRmxhc2ggPSAwO1xuXG4gIHByaXZhdGUgYm91bmRSZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQnJpZGdlU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZShhdWRpbzogR2FtZUF1ZGlvLCB1aTogV29ya2JlbmNoVUkpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy51aSA9IHVpO1xuICB9XG5cbiAgcHVibGljIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuc3BhbkluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLmhlcnJpbmdzWmFwcGVkID0gMDtcbiAgICB0aGlzLmNvbGxhcHNlcyA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZFNlbnRlbmNlID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkRGVkdWN0aW9uSWQgPSBudWxsO1xuICAgIHRoaXMuYnJpZGdlTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5oZXJyaW5ncyA9IFtdO1xuICAgIHRoaXMuc2hhcmRzID0gW107XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLmxvY2tGbGFzaCA9IDA7XG4gICAgdGhpcy5jb2xsYXBzZUZsYXNoID0gMDtcbiAgICB0aGlzLmJlYW1UaW1lciA9IDA7XG4gICAgdGhpcy5jcm9zc2luZ1Byb2dyZXNzID0gMDtcbiAgICB0aGlzLnRyYW5zaXRpb25GbGFzaCA9IDA7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Nvc21vc19iZycsICdhc3NldHMvYmFja2dyb3VuZHMvY29zbW9zX2xpYnJhcnlfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdpc2xhbmRfbGVmdCcsICdhc3NldHMvc3ByaXRlcy9pc2xhbmRfbGVmdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2lzbGFuZF9yaWdodCcsICdhc3NldHMvc3ByaXRlcy9pc2xhbmRfcmlnaHQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdlbmdpbmVlcl9zdGF0aWMnLCAnYXNzZXRzL2VuZ2luZWVyX2lkbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZWRfaGVycmluZycsICdhc3NldHMvc3ByaXRlcy9yZWRfaGVycmluZy5wbmcnKTtcblxuICAgIC8vIExvYWQgdmlkZW8tZ2VuZXJhdGVkIGZyYW1lIHNlcXVlbmNlIHBhY2tzXG4gICAgdGhpcy5sb2FkLnBhY2soJ2VuZ2luZWVyX2lkbGVfcGFjaycsICdhc3NldHMvZW5naW5lZXJfaWRsZS9wYWNrLmpzb24nKTtcbiAgICB0aGlzLmxvYWQucGFjaygnZW5naW5lZXJfd2Fsa19wYWNrJywgJ2Fzc2V0cy9lbmdpbmVlcl93YWxrL3BhY2suanNvbicpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBQYXJzZSBhbmltYXRpb24gbWFuaWZlc3RzIGlmIGxvYWRlZFxuICAgIGNvbnN0IGlkbGVKc29uID0gdGhpcy5jYWNoZS5qc29uLmdldCgnZW5naW5lZXJfaWRsZV9fYW5pbXMnKSBhcyBBbmltTWV0YSB8IHVuZGVmaW5lZDtcbiAgICBpZiAoaWRsZUpzb24pIHRoaXMuaWRsZU1ldGEgPSBpZGxlSnNvbjtcbiAgICBjb25zdCB3YWxrSnNvbiA9IHRoaXMuY2FjaGUuanNvbi5nZXQoJ2VuZ2luZWVyX3dhbGtfX2FuaW1zJykgYXMgQW5pbU1ldGEgfCB1bmRlZmluZWQ7XG4gICAgaWYgKHdhbGtKc29uKSB0aGlzLndhbGtNZXRhID0gd2Fsa0pzb247XG5cbiAgICB0aGlzLmhhc0lkbGVBbmltID0gdGhpcy5hbmltcy5leGlzdHMoJ2VuZ2luZWVyX2lkbGUnKTtcbiAgICB0aGlzLmhhc1dhbGtBbmltID0gdGhpcy5hbmltcy5leGlzdHMoJ2VuZ2luZWVyX3dhbGsnKTtcblxuICAgIC8vIEJhY2tncm91bmQgVGlsZVNwcml0ZVxuICAgIHRoaXMuYmdUaWxlID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCwgJ2Nvc21vc19iZycpLnNldE9yaWdpbigwLCAwKTtcbiAgICB0aGlzLmJnVGlsZS5zZXREZXB0aCgwKTtcblxuICAgIC8vIEFyY2hpdGVjdHVyYWwgZHJhZnRpbmcgZ3JpZCAmIGNvc21pYyBtb3Rlc1xuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBGbG9hdGluZyBpc2xhbmRzXG4gICAgdGhpcy5pc2xhbmRMZWZ0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2lzbGFuZF9sZWZ0Jykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLmlzbGFuZFJpZ2h0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2lzbGFuZF9yaWdodCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNSk7XG5cbiAgICAvLyBCcmlkZ2UgZ3JhcGhpY3MgYmVoaW5kIGVuZ2luZWVyXG4gICAgdGhpcy5icmlkZ2VHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuXG4gICAgLy8gUmVhZGluZy1Mb2dpYyBFbmdpbmVlclxuICAgIGNvbnN0IGluaXRpYWxUZXggPSB0aGlzLmhhc0lkbGVBbmltID8gJ2VuZ2luZWVyX2lkbGVfX2YwMDAnIDogJ2VuZ2luZWVyX3N0YXRpYyc7XG4gICAgdGhpcy5lbmdpbmVlciA9IHRoaXMuYWRkLnNwcml0ZSgwLCAwLCBpbml0aWFsVGV4KS5zZXREZXB0aCgxMCk7XG4gICAgdGhpcy5hcHBseUVuZ2luZWVyQW5pbSgnaWRsZScpO1xuXG4gICAgLy8gQmVhbSAmIHBhcnRpY2xlIGVmZmVjdHMgYWJvdmUgZW5naW5lZXJcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNSk7XG5cbiAgICAvLyBXb3JsZCBhcmNoaXRlY3R1cmFsIGxhYmVscyBhYm92ZSBpc2xhbmRzICYga2V5c3RvbmVcbiAgICBjb25zdCBsYWJlbFN0eWxlOiBQaGFzZXIuVHlwZXMuR2FtZU9iamVjdHMuVGV4dC5UZXh0U3R5bGUgPSB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHN5c3RlbS11aSwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgY29sb3I6ICcjYmZlZmZmJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoOCwgMTgsIDQwLCAwLjc4KScsXG4gICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDQgfSxcbiAgICB9O1xuICAgIHRoaXMubGVmdEJhbmtUYWcgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdXSEFUIFRIRSBURVhUIFNBWVMnLCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5rZXlzdG9uZVRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnS0VZU1RPTkUgXHUwMEI3IERFRFVDVElPTicsIHsgLi4ubGFiZWxTdHlsZSwgY29sb3I6ICcjZjZkMTc5JyB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMucmlnaHRCYW5rVGFnID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdJTkZFUkVOQ0UgQ0xBSU0nLCB7IC4uLmxhYmVsU3R5bGUsIGNvbG9yOiAnIzc4ZjViZScgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgIHRoaXMuemFwUHJvbXB0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ0xJQ0sgRFJJRlRJTkcgUkVEIEhFUlJJTkdTIFRPIFpBUCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzeXN0ZW0tdWksIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBjb2xvcjogJyNmZmIwYjQnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDU0LCAxMiwgMjIsIDAuODUpJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiAxMCwgeTogNCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwKVxuICAgICAgLnNldERlcHRoKDE0KTtcblxuICAgIC8vIFNlZWQgYW1iaWVudCBjb3NtaWMgbW90ZXNcbiAgICB0aGlzLm1vdGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICB0aGlzLm1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogMTQwMCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIDQ0MCxcbiAgICAgICAgcjogMS4yICsgTWF0aC5yYW5kb20oKSAqIDIuMSxcbiAgICAgICAgc3BlZWQ6IDggKyBNYXRoLnJhbmRvbSgpICogMTgsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGNvbG9yOiBpICUgMyA9PT0gMCA/IDB4ZjRjOTZiIDogMHg1YmU4ZmYsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBJbml0aWFsIGxheW91dCAmIHJlc2l6ZSBsaXN0ZW5lclxuICAgIHRoaXMuYXBwbHlMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuYm91bmRSZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZUhhbmRsZXIpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFySGVycmluZ3MoKTtcbiAgICB9KTtcblxuICAgIC8vIExvYWQgaW5pdGlhbCBzcGFuIHZpc3VhbGx5IGJlaGluZCB0aGUgdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5sb2FkU3BhbigwLCBmYWxzZSk7XG4gICAgdGhpcy51aS5zZXRSZWFkeSh0cnVlKTtcbiAgICB0aGlzLnVpLnN5bmNTdGF0ZSh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUVuZ2luZWVyQW5pbShtb2RlOiAnaWRsZScgfCAnd2FsaycsIG1vdmVTcGVlZFB4ID0gMjIwKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50QW5pbSA9IG1vZGU7XG4gICAgaWYgKG1vZGUgPT09ICd3YWxrJyAmJiB0aGlzLmhhc1dhbGtBbmltKSB7XG4gICAgICBjb25zdCBvcmlnaW4gPSB0aGlzLndhbGtNZXRhLm9yaWdpbiA/PyBbMC41LCAwLjk0XTtcbiAgICAgIHRoaXMuZW5naW5lZXIuc2V0T3JpZ2luKG9yaWdpblswXSwgb3JpZ2luWzFdKTtcbiAgICAgIHRoaXMuZW5naW5lZXIucGxheSgnZW5naW5lZXJfd2FsaycsIHRydWUpO1xuICAgICAgY29uc3QgY3ljbGUgPSB0aGlzLndhbGtNZXRhLmN5Y2xlU2Vjb25kcyA/PyAwLjcyO1xuICAgICAgY29uc3Qgc3RyaWRlID0gdGhpcy53YWxrTWV0YS5zdHJpZGVIZWlnaHRzID8/IDAuOTtcbiAgICAgIGNvbnN0IGJvZHlIID0gMTEyICogdGhpcy5lbmdpbmVlclNjYWxlO1xuICAgICAgY29uc3QgcmF0ZSA9IFBoYXNlci5NYXRoLkNsYW1wKChtb3ZlU3BlZWRQeCAqIGN5Y2xlKSAvIChzdHJpZGUgKiBib2R5SCksIDAuNywgMS44KTtcbiAgICAgIHRoaXMuZW5naW5lZXIuYW5pbXMudGltZVNjYWxlID0gcmF0ZTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuaGFzSWRsZUFuaW0pIHtcbiAgICAgIGNvbnN0IG9yaWdpbiA9IHRoaXMuaWRsZU1ldGEub3JpZ2luID8/IFswLjUsIDAuOTRdO1xuICAgICAgdGhpcy5lbmdpbmVlci5zZXRPcmlnaW4ob3JpZ2luWzBdLCBvcmlnaW5bMV0pO1xuICAgICAgdGhpcy5lbmdpbmVlci5wbGF5KCdlbmdpbmVlcl9pZGxlJywgdHJ1ZSk7XG4gICAgICB0aGlzLmVuZ2luZWVyLmFuaW1zLnRpbWVTY2FsZSA9IDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZW5naW5lZXIuc2V0T3JpZ2luKDAuNSwgMC45Nik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCh3aWR0aDogbnVtYmVyLCBoZWlnaHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RhZ2VXID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgdGhpcy5zdGFnZUggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG5cbiAgICAvLyBLZWVwIGJhY2tncm91bmQgZnVsbC1ibGVlZFxuICAgIHRoaXMuYmdUaWxlLnNldFNpemUodGhpcy5zdGFnZVcsIHRoaXMuc3RhZ2VIKTtcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgodGhpcy5zdGFnZUggLyAxMDI0LCB0aGlzLnN0YWdlVyAvIDIwNDgsIDAuNik7XG4gICAgdGhpcy5iZ1RpbGUuc2V0VGlsZVNjYWxlKGJnU2NhbGUsIGJnU2NhbGUpO1xuXG4gICAgLy8gQWN0aXZlIHBsYXkgc3RhZ2Ugb2NjdXBpZXMgdGhlIHVwcGVyIH40Ni01MiUgb2YgdGhlIHZpZXdwb3J0IGFib3ZlIHRoZSB3b3JrYmVuY2hcbiAgICBjb25zdCBpc1Nob3J0ID0gdGhpcy5zdGFnZUggPCA0NjA7XG4gICAgY29uc3QgdG9wU2FmZSA9IGlzU2hvcnQgPyAzOCA6IDY4O1xuICAgIGNvbnN0IHN0YWdlQm90dG9tID0gaXNTaG9ydCA/IHRoaXMuc3RhZ2VIICogMC40MSA6IHRoaXMuc3RhZ2VIICogMC41MDtcbiAgICBjb25zdCBzdGFnZUNlbnRlclkgPSAodG9wU2FmZSArIHN0YWdlQm90dG9tKSAqIDAuNSArIChpc1Nob3J0ID8gNCA6IDE0KTtcbiAgICB0aGlzLndvcmxkWSA9IHN0YWdlQ2VudGVyWTtcblxuICAgIC8vIElzbGFuZCBzaXppbmcgcmVzcG9uc2l2ZSB0byBib3RoIHdpZHRoIGFuZCBhdmFpbGFibGUgc3RhZ2UgaGVpZ2h0XG4gICAgY29uc3QgbWF4SXNsYW5kVyA9IHRoaXMuc3RhZ2VXICogMC4yODtcbiAgICBjb25zdCBtYXhJc2xhbmRIID0gKHN0YWdlQm90dG9tIC0gdG9wU2FmZSkgKiAwLjkyO1xuICAgIHRoaXMuaXNsYW5kU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbihtYXhJc2xhbmRXIC8gNTEyLCBtYXhJc2xhbmRIIC8gMzYwKSwgMC4yOCwgMC43Mik7XG5cbiAgICBjb25zdCBtYXJnaW5YID0gTWF0aC5tYXgodGhpcy5zdGFnZVcgKiAwLjE3LCAxNTUgKiB0aGlzLmlzbGFuZFNjYWxlICsgMjApO1xuICAgIHRoaXMubGVmdElzbGFuZFggPSBtYXJnaW5YO1xuICAgIHRoaXMucmlnaHRJc2xhbmRYID0gdGhpcy5zdGFnZVcgLSBtYXJnaW5YO1xuXG4gICAgLy8gSW4gaXNsYW5kX2xlZnQgKDUxMng1MTIpLCB0ZXJyYWNlIHN1cmZhY2UgaXMgYXJvdW5kIHk9MzAwIChvZmZzZXQgKzQ0IGZyb20gY2VudGVyIDI1NilcbiAgICAvLyBCcmlkZ2UgYW5jaG9yIHBlZGVzdGFsIG9uIHJpZ2h0IG9mIGlzbGFuZF9sZWZ0IGlzIGFyb3VuZCB4PTQxNSAoKzE1OSBmcm9tIGNlbnRlcilcbiAgICAvLyBJbiBpc2xhbmRfcmlnaHQgKDUxMng1MTIpLCB0ZXJyYWNlIHN1cmZhY2UgaXMgYXJvdW5kIHk9MzA0ICgrNDggZnJvbSBjZW50ZXIgMjU2KVxuICAgIC8vIENyYW5lIGFuY2hvciBvbiBsZWZ0IG9mIGlzbGFuZF9yaWdodCBpcyBhcm91bmQgeD03NSAoLTE4MSBmcm9tIGNlbnRlcilcbiAgICB0aGlzLmJyaWRnZVkgPSB0aGlzLndvcmxkWSArIDQyICogdGhpcy5pc2xhbmRTY2FsZTtcbiAgICB0aGlzLmJyaWRnZVN0YXJ0WCA9IHRoaXMubGVmdElzbGFuZFggKyAxNTAgKiB0aGlzLmlzbGFuZFNjYWxlO1xuICAgIHRoaXMuYnJpZGdlRW5kWCA9IHRoaXMucmlnaHRJc2xhbmRYIC0gMTY1ICogdGhpcy5pc2xhbmRTY2FsZTtcblxuICAgIHRoaXMuaXNsYW5kTGVmdC5zZXRQb3NpdGlvbih0aGlzLmxlZnRJc2xhbmRYLCB0aGlzLndvcmxkWSkuc2V0U2NhbGUodGhpcy5pc2xhbmRTY2FsZSk7XG4gICAgdGhpcy5pc2xhbmRSaWdodC5zZXRQb3NpdGlvbih0aGlzLnJpZ2h0SXNsYW5kWCwgdGhpcy53b3JsZFkpLnNldFNjYWxlKHRoaXMuaXNsYW5kU2NhbGUpO1xuXG4gICAgLy8gU2NhbGUgZW5naW5lZXIgcHJvcG9ydGlvbmFsbHkgdG8gdGhlIGlzbGFuZCB0ZXJyYWNlXG4gICAgdGhpcy5lbmdpbmVlclNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5pc2xhbmRTY2FsZSAqIDEuNDgsIDAuNTIsIDEuMDUpO1xuICAgIHRoaXMuZW5naW5lZXIuc2V0U2NhbGUodGhpcy5lbmdpbmVlclNjYWxlKTtcblxuICAgIHRoaXMuZW5naW5lZXJTdGFydFggPSB0aGlzLmxlZnRJc2xhbmRYICsgNDIgKiB0aGlzLmlzbGFuZFNjYWxlO1xuICAgIHRoaXMuZW5naW5lZXJFbmRYID0gdGhpcy5yaWdodElzbGFuZFggKyAyMCAqIHRoaXMuaXNsYW5kU2NhbGU7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdjcm9zc2luZycpIHtcbiAgICAgIHRoaXMuZW5naW5lZXIuc2V0UG9zaXRpb24odGhpcy5lbmdpbmVlclN0YXJ0WCwgdGhpcy5icmlkZ2VZICsgNCk7XG4gICAgfVxuXG4gICAgY29uc3QgbGFiZWxZID0gTWF0aC5tYXgodG9wU2FmZSArIDE0LCB0aGlzLndvcmxkWSAtIDEyMiAqIHRoaXMuaXNsYW5kU2NhbGUpO1xuICAgIHRoaXMubGVmdEJhbmtUYWcuc2V0UG9zaXRpb24odGhpcy5sZWZ0SXNsYW5kWCwgbGFiZWxZKTtcbiAgICB0aGlzLmtleXN0b25lVGFnLnNldFBvc2l0aW9uKCh0aGlzLmJyaWRnZVN0YXJ0WCArIHRoaXMuYnJpZGdlRW5kWCkgKiAwLjUsIGxhYmVsWSk7XG4gICAgdGhpcy5yaWdodEJhbmtUYWcuc2V0UG9zaXRpb24odGhpcy5yaWdodElzbGFuZFgsIGxhYmVsWSk7XG4gICAgdGhpcy56YXBQcm9tcHRUZXh0LnNldFBvc2l0aW9uKFxuICAgICAgKHRoaXMuYnJpZGdlU3RhcnRYICsgdGhpcy5icmlkZ2VFbmRYKSAqIDAuNSxcbiAgICAgIHRoaXMuYnJpZGdlWSArIE1hdGgubWF4KDMwLCA1MCAqIHRoaXMuaXNsYW5kU2NhbGUpXG4gICAgKTtcblxuICAgIGNvbnN0IGZvbnRTaXplID0gaXNTaG9ydCA/ICcxMHB4JyA6ICcxMnB4JztcbiAgICB0aGlzLmxlZnRCYW5rVGFnLnNldEZvbnRTaXplKGZvbnRTaXplKTtcbiAgICB0aGlzLmtleXN0b25lVGFnLnNldEZvbnRTaXplKGZvbnRTaXplKTtcbiAgICB0aGlzLnJpZ2h0QmFua1RhZy5zZXRGb250U2l6ZShmb250U2l6ZSk7XG4gICAgdGhpcy56YXBQcm9tcHRUZXh0LnNldEZvbnRTaXplKGlzU2hvcnQgPyAnMTBweCcgOiAnMTFweCcpO1xuXG4gICAgdGhpcy5wb3NpdGlvbkhlcnJpbmdzKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5lbmdpbmVlcikgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5zcGFuSW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuaGVycmluZ3NaYXBwZWQgPSAwO1xuICAgIHRoaXMuY29sbGFwc2VzID0gMDtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWRTcGFuKDAsIHRydWUpO1xuICAgIHRoaXMudWkuc3luY1N0YXRlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0Q3VycmVudFNwYW4oKTogU3BhblB1enpsZSB7XG4gICAgcmV0dXJuIFNQQU5fUFVaWkxFU1tNYXRoLm1pbih0aGlzLnNwYW5JbmRleCwgU1BBTl9QVVpaTEVTLmxlbmd0aCAtIDEpXTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFNwYW4oaW5kZXg6IG51bWJlciwgcmVuZGVyVWk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNwYW5JbmRleCA9IGluZGV4O1xuICAgIHRoaXMuc2VsZWN0ZWRTZW50ZW5jZSA9IG51bGw7XG4gICAgdGhpcy5zZWxlY3RlZERlZHVjdGlvbklkID0gbnVsbDtcbiAgICB0aGlzLmJyaWRnZUxvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMuY3Jvc3NpbmdQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5sb2NrRmxhc2ggPSAwO1xuICAgIHRoaXMuY29sbGFwc2VGbGFzaCA9IDA7XG4gICAgdGhpcy5zaGFyZHMgPSBbXTtcblxuICAgIHRoaXMuZW5naW5lZXIuc2V0UG9zaXRpb24odGhpcy5lbmdpbmVlclN0YXJ0WCwgdGhpcy5icmlkZ2VZICsgNCk7XG4gICAgdGhpcy5hcHBseUVuZ2luZWVyQW5pbSgnaWRsZScpO1xuXG4gICAgY29uc3Qgc3BhbiA9IHRoaXMuZ2V0Q3VycmVudFNwYW4oKTtcbiAgICB0aGlzLnNwYXduSGVycmluZ3Moc3Bhbik7XG5cbiAgICBpZiAocmVuZGVyVWkpIHtcbiAgICAgIHRoaXMudWkucmVuZGVyU3BhbihzcGFuKTtcbiAgICAgIHRoaXMudWkuc3luY1N0YXRlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckhlcnJpbmdzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgaCBvZiB0aGlzLmhlcnJpbmdzKSB7XG4gICAgICBoLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuaGVycmluZ3MgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25IZXJyaW5ncyhzcGFuOiBTcGFuUHV6emxlKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckhlcnJpbmdzKCk7XG4gICAgY29uc3QgY291bnQgPSBzcGFuLnJlZEhlcnJpbmdzLmxlbmd0aDtcblxuICAgIHNwYW4ucmVkSGVycmluZ3MuZm9yRWFjaCgoc3BlYywgaSkgPT4ge1xuICAgICAgY29uc3QgcmF0aW8gPSBjb3VudCA9PT0gMSA/IDAuNSA6IDAuMjYgKyAoaSAvIChjb3VudCAtIDEpKSAqIDAuNDg7XG4gICAgICBjb25zdCB5T2Zmc2V0ID0gY291bnQgPT09IDEgPyAtMTYgOiBpICUgMiA9PT0gMCA/IC0yNCA6IDE4O1xuXG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTMpO1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3JlZF9oZXJyaW5nJykuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIGNvbnN0IHNoYXJkU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmlzbGFuZFNjYWxlICogMC40OCwgMC4yMiwgMC4zNCk7XG4gICAgICBzcHJpdGUuc2V0U2NhbGUoc2hhcmRTY2FsZSk7XG5cbiAgICAgIGNvbnN0IHRhZ1RleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAtMzQsIGBcdTI3MTUgJHtzcGVjLmxhYmVsfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHN5c3RlbS11aSwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBjb2xvcjogJyNmZmQ5ZGInLFxuICAgICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAgIGNvbnN0IHBhZFggPSA4O1xuICAgICAgY29uc3QgcGFkWSA9IDQ7XG4gICAgICBjb25zdCBidyA9IHRhZ1RleHQud2lkdGggKyBwYWRYICogMjtcbiAgICAgIGNvbnN0IGJoID0gdGFnVGV4dC5oZWlnaHQgKyBwYWRZICogMjtcbiAgICAgIGNvbnN0IHRhZ0JnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIHRhZ0JnLmZpbGxTdHlsZSgweDNhMGIxNSwgMC45Mik7XG4gICAgICB0YWdCZy5saW5lU3R5bGUoMS41LCAweGZmNjI2OCwgMC45KTtcbiAgICAgIHRhZ0JnLmZpbGxSb3VuZGVkUmVjdCgtYncgLyAyLCAtMzQgLSBiaCAvIDIsIGJ3LCBiaCwgNSk7XG4gICAgICB0YWdCZy5zdHJva2VSb3VuZGVkUmVjdCgtYncgLyAyLCAtMzQgLSBiaCAvIDIsIGJ3LCBiaCwgNSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW3Nwcml0ZSwgdGFnQmcsIHRhZ1RleHRdKTtcblxuICAgICAgY29uc3QgaGl0VyA9IE1hdGgubWF4KDk2LCBidyArIDEyKTtcbiAgICAgIGNvbnN0IGhpdEggPSA5MjtcbiAgICAgIGNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZShcbiAgICAgICAgbmV3IFBoYXNlci5HZW9tLlJlY3RhbmdsZSgtaGl0VyAvIDIsIC01MiwgaGl0VywgaGl0SCksXG4gICAgICAgIFBoYXNlci5HZW9tLlJlY3RhbmdsZS5Db250YWluc1xuICAgICAgKTtcbiAgICAgIGlmIChjb250YWluZXIuaW5wdXQpIHtcbiAgICAgICAgY29udGFpbmVyLmlucHV0LmN1cnNvciA9ICdjcm9zc2hhaXInO1xuICAgICAgfVxuXG4gICAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuemFwSGVycmluZyhzcGVjLmlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuaGVycmluZ3MucHVzaCh7XG4gICAgICAgIGlkOiBzcGVjLmlkLFxuICAgICAgICBsYWJlbDogc3BlYy5sYWJlbCxcbiAgICAgICAgY29udGFpbmVyLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHRhZ0JnLFxuICAgICAgICB0YWdUZXh0LFxuICAgICAgICBiYXNlWFJhdGlvOiByYXRpbyxcbiAgICAgICAgYmFzZVlPZmZzZXQ6IHlPZmZzZXQsXG4gICAgICAgIHBoYXNlOiBpICogMi4xICsgMC41LFxuICAgICAgICBzcGVlZDogMS40NSArIGkgKiAwLjI4LFxuICAgICAgICBhbGl2ZTogdHJ1ZSxcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5wb3NpdGlvbkhlcnJpbmdzKCk7XG4gIH1cblxuICBwcml2YXRlIHBvc2l0aW9uSGVycmluZ3MoKTogdm9pZCB7XG4gICAgY29uc3Qgc3BhblcgPSBNYXRoLm1heCg4MCwgdGhpcy5icmlkZ2VFbmRYIC0gdGhpcy5icmlkZ2VTdGFydFgpO1xuICAgIGNvbnN0IHNoYXJkU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmlzbGFuZFNjYWxlICogMC40OCwgMC4yMiwgMC4zNCk7XG5cbiAgICBmb3IgKGNvbnN0IGggb2YgdGhpcy5oZXJyaW5ncykge1xuICAgICAgaWYgKCFoLmFsaXZlKSBjb250aW51ZTtcbiAgICAgIGguc3ByaXRlLnNldFNjYWxlKHNoYXJkU2NhbGUpO1xuICAgICAgY29uc3QgaHggPSB0aGlzLmJyaWRnZVN0YXJ0WCArIHNwYW5XICogaC5iYXNlWFJhdGlvICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogaC5zcGVlZCAqIDAuNjUgKyBoLnBoYXNlKSAqIDE0O1xuICAgICAgY29uc3QgaHkgPSB0aGlzLmJyaWRnZVkgKyBoLmJhc2VZT2Zmc2V0ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogaC5zcGVlZCArIGgucGhhc2UpICogMTA7XG4gICAgICBoLmNvbnRhaW5lci5zZXRQb3NpdGlvbihoeCwgaHkpO1xuICAgICAgaC5zcHJpdGUuc2V0Um90YXRpb24oTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS4yICsgaC5waGFzZSkgKiAwLjA4KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0U2VudGVuY2UoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3Qgc3BhbiA9IHRoaXMuZ2V0Q3VycmVudFNwYW4oKTtcbiAgICBpZiAoaW5kZXggPCAwIHx8IGluZGV4ID49IHNwYW4uc2VudGVuY2VzLmxlbmd0aCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgdGhpcy5zZWxlY3RlZFNlbnRlbmNlID0gaW5kZXg7XG4gICAgdGhpcy51aS5zeW5jU3RhdGUodGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3REZWR1Y3Rpb24oaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3Qgc3BhbiA9IHRoaXMuZ2V0Q3VycmVudFNwYW4oKTtcbiAgICBpZiAoIXNwYW4uZGVkdWN0aW9ucy5zb21lKChkKSA9PiBkLmlkID09PSBpZCkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdrZXlzdG9uZScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIHRoaXMuc2VsZWN0ZWREZWR1Y3Rpb25JZCA9IGlkO1xuICAgIHRoaXMudWkuc3luY1N0YXRlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgemFwSGVycmluZyhpZD86IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgdGFyZ2V0ID0gaWRcbiAgICAgID8gdGhpcy5oZXJyaW5ncy5maW5kKChoKSA9PiBoLmFsaXZlICYmIGguaWQgPT09IGlkKVxuICAgICAgOiB0aGlzLmhlcnJpbmdzLmZpbmQoKGgpID0+IGguYWxpdmUpO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd6YXAnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3NoYXR0ZXInLCB7IHZvbHVtZTogMC43MiB9KTtcblxuICAgIHRhcmdldC5hbGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMuYmVhbVRpbWVyID0gMC4yODtcbiAgICB0aGlzLmJlYW1UYXJnZXRYID0gdGFyZ2V0LmNvbnRhaW5lci54O1xuICAgIHRoaXMuYmVhbVRhcmdldFkgPSB0YXJnZXQuY29udGFpbmVyLnk7XG4gICAgdGhpcy5iZWFtQ29sb3IgPSAweDRkZThmZjtcblxuICAgIC8vIFNwYXduIGRpc2ludGVncmF0aW9uIHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMTg7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyAxOCArIE1hdGgucmFuZG9tKCkgKiAwLjI1O1xuICAgICAgY29uc3Qgc3BkID0gNzUgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5zaGFyZHMucHVzaCh7XG4gICAgICAgIHg6IHRhcmdldC5jb250YWluZXIueCxcbiAgICAgICAgeTogdGFyZ2V0LmNvbnRhaW5lci55LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQgLSAzMCxcbiAgICAgICAgcm90OiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSxcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOSxcbiAgICAgICAgbGVuOiA3ICsgTWF0aC5yYW5kb20oKSAqIDEwLFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAweGZmNjI2OCA6IDB4NGRlOGZmLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRhcmdldC5jb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGFyZ2V0LmNvbnRhaW5lci5kaXNhYmxlSW50ZXJhY3RpdmUoKTtcblxuICAgIHRoaXMuaGVycmluZ3NaYXBwZWQgKz0gMTtcbiAgICB0aGlzLnNjb3JlICs9IDUwO1xuXG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICB0cnkge1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZSgxNCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gaWdub3JlXG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcmVtYWluaW5nID0gdGhpcy5nZXRSZW1haW5pbmdIZXJyaW5nc0NvdW50KCk7XG4gICAgaWYgKHJlbWFpbmluZyA9PT0gMCkge1xuICAgICAgdGhpcy51aS5zaG93RmVlZGJhY2soXG4gICAgICAgICdzdWNjZXNzJyxcbiAgICAgICAgJ1BBVEggQ0xFQVInLFxuICAgICAgICBgUmVkIGhlcnJpbmcgZGlzaW50ZWdyYXRlZCAoKzUwKSEgTm93IGxvY2sgaW4geW91ciBldmlkZW5jZSBzZW50ZW5jZSBhbmQga2V5c3RvbmUgZGVkdWN0aW9uLmBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrKFxuICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgICdaQVBQRUQgKzUwJyxcbiAgICAgICAgYEZhbHNlIGNsYWltIFwiJHt0YXJnZXQubGFiZWx9XCIgZGlzaW50ZWdyYXRlZCEgJHtyZW1haW5pbmd9IHJlZCBoZXJyaW5nJHtyZW1haW5pbmcgPT09IDEgPyAnJyA6ICdzJ30gcmVtYWluaW5nLmBcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy51aS5zeW5jU3RhdGUodGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBhdHRlbXB0TG9jaygpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkU2VudGVuY2UgPT09IG51bGwgfHwgdGhpcy5zZWxlY3RlZERlZHVjdGlvbklkID09PSBudWxsKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICAvLyBDaGVjayBpZiByZWQgaGVycmluZ3Mgc3RpbGwgYmxvY2sgdGhlIGJyaWRnZSBzcGFuXG4gICAgY29uc3QgYmxvY2tpbmcgPSB0aGlzLmhlcnJpbmdzLmZpbmQoKGgpID0+IGguYWxpdmUpO1xuICAgIGlmIChibG9ja2luZykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdibG9ja2VkJywgeyB2b2x1bWU6IDAuNzggfSk7XG4gICAgICB0aGlzLmJlYW1UaW1lciA9IDAuMjQ7XG4gICAgICB0aGlzLmJlYW1UYXJnZXRYID0gYmxvY2tpbmcuY29udGFpbmVyLng7XG4gICAgICB0aGlzLmJlYW1UYXJnZXRZID0gYmxvY2tpbmcuY29udGFpbmVyLnk7XG4gICAgICB0aGlzLmJlYW1Db2xvciA9IDB4ZmY2MjY4O1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTQwLCAwLjAwNCk7XG4gICAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhcbiAgICAgICAgJ3dhcm4nLFxuICAgICAgICAnUEFUSCBCTE9DS0VEJyxcbiAgICAgICAgYFJlZCBIZXJyaW5nIGRlYnJpcyAoXCIke2Jsb2NraW5nLmxhYmVsfVwiKSBpcyBibG9ja2luZyB0aGUgYmx1ZXByaW50IGJlYW0hIENsaWNrIG9yIHRhcCBpdCBpbiB0aGUgY2hhc20gdG8gemFwIGl0IGZpcnN0LmBcbiAgICAgICk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgY29uc3Qgc3BhbiA9IHRoaXMuZ2V0Q3VycmVudFNwYW4oKTtcbiAgICBjb25zdCBjaG9zZW5EZWQgPSBzcGFuLmRlZHVjdGlvbnMuZmluZCgoZCkgPT4gZC5pZCA9PT0gdGhpcy5zZWxlY3RlZERlZHVjdGlvbklkKTtcbiAgICBjb25zdCBldmlkZW5jZVJpZ2h0ID0gdGhpcy5zZWxlY3RlZFNlbnRlbmNlID09PSBzcGFuLmNvcnJlY3RTZW50ZW5jZUluZGV4O1xuICAgIGNvbnN0IGRlZHVjdGlvblJpZ2h0ID0gQm9vbGVhbihjaG9zZW5EZWQ/LmlzU291bmQpO1xuXG4gICAgaWYgKGV2aWRlbmNlUmlnaHQgJiYgZGVkdWN0aW9uUmlnaHQpIHtcbiAgICAgIC8vIFNVQ0NFU1NGVUwgU1BBTiFcbiAgICAgIHRoaXMuYnJpZGdlTG9ja2VkID0gdHJ1ZTtcbiAgICAgIHRoaXMubG9ja0ZsYXNoID0gMS4wO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgY29uc3QgYm9udXMgPSAxNTAgKyB0aGlzLnN0cmVhayAqIDI1O1xuICAgICAgdGhpcy5zY29yZSArPSBib251cztcblxuICAgICAgdGhpcy5hdWRpby5wbGF5KCdsb2NrJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZShbMTUsIDQwLCAyMF0pO1xuICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAvLyBpZ25vcmVcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICB0aGlzLnNjcmVlbiA9ICdjcm9zc2luZyc7XG4gICAgICB0aGlzLmNyb3NzaW5nUHJvZ3Jlc3MgPSAwO1xuICAgICAgdGhpcy5hcHBseUVuZ2luZWVyQW5pbSgnd2FsaycsIDI0MCk7XG4gICAgICB0aGlzLnVpLmhpZ2hsaWdodEhpbnRTZW50ZW5jZShudWxsKTtcbiAgICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrKFxuICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgIGBTUEFOIExPQ0tFRCArJHtib251c31gLFxuICAgICAgICAnRXZpZGVuY2UgYW5kIGtleXN0b25lIGRlZHVjdGlvbiB2ZXJpZmllZCEgQ3Jvc3NpbmcgdG8gdGhlIG5leHQgZmxvYXRpbmcgbGlicmFyeSBpc2xhbmRcdTIwMjYnXG4gICAgICApO1xuICAgICAgdGhpcy51aS5zeW5jU3RhdGUodGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIFVOU1VQUE9SVEVEIExFQVAgT1IgV1JPTkcgRVZJREVOQ0UgLT4gQlJJREdFIENPTExBUFNFIVxuICAgIHRoaXMudHJpZ2dlckJyaWRnZUNvbGxhcHNlKHNwYW4sIGV2aWRlbmNlUmlnaHQsIGNob3NlbkRlZD8uY29sbGFwc2VSZWFzb24gPz8gJycpO1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckJyaWRnZUNvbGxhcHNlKHNwYW46IFNwYW5QdXp6bGUsIGV2aWRlbmNlUmlnaHQ6IGJvb2xlYW4sIGNvbGxhcHNlUmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmNvbGxhcHNlcyArPSAxO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmNvbGxhcHNlRmxhc2ggPSAxLjA7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjb2xsYXBzZScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMDkpO1xuXG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICB0cnkge1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZShbMjUsIDM1LCAyNV0pO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNwYXduIGZhbGxpbmcgYnJva2VuIHRydXNzIGJlYW1zIGFsb25nIHRoZSBzcGFuXG4gICAgY29uc3Qgc3BhblcgPSB0aGlzLmJyaWRnZUVuZFggLSB0aGlzLmJyaWRnZVN0YXJ0WDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDIwOyBpKyspIHtcbiAgICAgIGNvbnN0IHB4ID0gdGhpcy5icmlkZ2VTdGFydFggKyAoc3BhblcgKiBpKSAvIDE5O1xuICAgICAgdGhpcy5zaGFyZHMucHVzaCh7XG4gICAgICAgIHg6IHB4LFxuICAgICAgICB5OiB0aGlzLmJyaWRnZVkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDkwLFxuICAgICAgICB2eTogLTQwIC0gTWF0aC5yYW5kb20oKSAqIDgwLFxuICAgICAgICByb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuOCxcbiAgICAgICAgdnJvdDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNixcbiAgICAgICAgbGVuOiAxNiArIE1hdGgucmFuZG9tKCkgKiAyMCxcbiAgICAgICAgY29sb3I6IGkgJSAzID09PSAwID8gMHhmZjYyNjggOiAweGY0Yzk2YixcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBIaWdobGlnaHQgdGhlIHJpZ2h0IGV2aWRlbmNlIGNsdWUgaGludCBhbmQgZ2l2ZSB0YXJnZXRlZCBmZWVkYmFja1xuICAgIHRoaXMudWkuaGlnaGxpZ2h0SGludFNlbnRlbmNlKHNwYW4uY29ycmVjdFNlbnRlbmNlSW5kZXgpO1xuXG4gICAgaWYgKCFldmlkZW5jZVJpZ2h0ICYmIGNvbGxhcHNlUmVhc29uKSB7XG4gICAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhcbiAgICAgICAgJ2Vycm9yJyxcbiAgICAgICAgJ0JSSURHRSBDT0xMQVBTRUQnLFxuICAgICAgICBgV3JvbmcgZXZpZGVuY2Ugc2VudGVuY2UgYW5kIHVuc3VwcG9ydGVkIGxlYXAhIENoZWNrIGhpZ2hsaWdodGVkIFNlbnRlbmNlICMke3NwYW4uY29ycmVjdFNlbnRlbmNlSW5kZXggKyAxfSwgdGhlbiBwaWNrIHRoZSB0aWdodGVyIGRlZHVjdGlvbi5gXG4gICAgICApO1xuICAgICAgdGhpcy5zZWxlY3RlZFNlbnRlbmNlID0gbnVsbDtcbiAgICAgIHRoaXMuc2VsZWN0ZWREZWR1Y3Rpb25JZCA9IG51bGw7XG4gICAgfSBlbHNlIGlmICghZXZpZGVuY2VSaWdodCkge1xuICAgICAgdGhpcy51aS5zaG93RmVlZGJhY2soXG4gICAgICAgICdlcnJvcicsXG4gICAgICAgICdFVklERU5DRSBNSVNNQVRDSCcsXG4gICAgICAgIGBCcmlkZ2UgY29sbGFwc2VkISAke3NwYW4ud3JvbmdTZW50ZW5jZUhpbnR9IChTZWUgaGlnaGxpZ2h0ZWQgU2VudGVuY2UgIyR7c3Bhbi5jb3JyZWN0U2VudGVuY2VJbmRleCArIDF9KS5gXG4gICAgICApO1xuICAgICAgdGhpcy5zZWxlY3RlZFNlbnRlbmNlID0gbnVsbDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5zaG93RmVlZGJhY2soJ2Vycm9yJywgJ1VOU1VQUE9SVEVEIExFQVAnLCBjb2xsYXBzZVJlYXNvbik7XG4gICAgICB0aGlzLnNlbGVjdGVkRGVkdWN0aW9uSWQgPSBudWxsO1xuICAgIH1cblxuICAgIHRoaXMudWkuc3luY1N0YXRlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0UmVtYWluaW5nSGVycmluZ3NDb3VudCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmhlcnJpbmdzLnJlZHVjZSgoYWNjLCBoKSA9PiBhY2MgKyAoaC5hbGl2ZSA/IDEgOiAwKSwgMCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc3BhbkluZGV4OiB0aGlzLnNwYW5JbmRleCxcbiAgICAgIHRvdGFsU3BhbnM6IFNQQU5fUFVaWkxFUy5sZW5ndGgsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIGhlcnJpbmdzWmFwcGVkOiB0aGlzLmhlcnJpbmdzWmFwcGVkLFxuICAgICAgcmVtYWluaW5nSGVycmluZ3M6IHRoaXMuZ2V0UmVtYWluaW5nSGVycmluZ3NDb3VudCgpLFxuICAgICAgc2VsZWN0ZWRTZW50ZW5jZTogdGhpcy5zZWxlY3RlZFNlbnRlbmNlLFxuICAgICAgc2VsZWN0ZWREZWR1Y3Rpb25JZDogdGhpcy5zZWxlY3RlZERlZHVjdGlvbklkLFxuICAgICAgYnJpZGdlTG9ja2VkOiB0aGlzLmJyaWRnZUxvY2tlZCxcbiAgICAgIGNvbGxhcHNlczogdGhpcy5jb2xsYXBzZXMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmVuZ2luZWVyPy54ID8/IDApLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMuZW5naW5lZXI/LnkgPz8gMCksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZUR0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gc2FmZUR0O1xuXG4gICAgLy8gR2VudGxlIGNvc21pYyBwYXJhbGxheCBkcmlmdFxuICAgIGNvbnN0IGJnU2Nyb2xsU3BlZWQgPSB0aGlzLnNjcmVlbiA9PT0gJ2Nyb3NzaW5nJyA/IDQ4IDogODtcbiAgICB0aGlzLnNjcm9sbE9mZnNldCArPSBiZ1Njcm9sbFNwZWVkICogc2FmZUR0O1xuICAgIHRoaXMuYmdUaWxlLnRpbGVQb3NpdGlvblggPSB0aGlzLnNjcm9sbE9mZnNldDtcblxuICAgIC8vIEdlbnRsZSB2ZXJ0aWNhbCBib2Igb24gZmxvYXRpbmcgaXNsYW5kc1xuICAgIGNvbnN0IGJvYkwgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjE1KSAqIDQ7XG4gICAgY29uc3QgYm9iUiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuMTUgKyAxLjQpICogNDtcbiAgICB0aGlzLmlzbGFuZExlZnQueSA9IHRoaXMud29ybGRZICsgYm9iTDtcbiAgICB0aGlzLmlzbGFuZFJpZ2h0LnkgPSB0aGlzLndvcmxkWSArIGJvYlI7XG5cbiAgICAvLyBEZWNheSB2aXN1YWwgZWZmZWN0IHRpbWVyc1xuICAgIGlmICh0aGlzLmxvY2tGbGFzaCA+IDApIHRoaXMubG9ja0ZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5sb2NrRmxhc2ggLSBzYWZlRHQgKiAxLjYpO1xuICAgIGlmICh0aGlzLmNvbGxhcHNlRmxhc2ggPiAwKSB0aGlzLmNvbGxhcHNlRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLmNvbGxhcHNlRmxhc2ggLSBzYWZlRHQgKiAxLjgpO1xuICAgIGlmICh0aGlzLmJlYW1UaW1lciA+IDApIHRoaXMuYmVhbVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5iZWFtVGltZXIgLSBzYWZlRHQpO1xuICAgIGlmICh0aGlzLnRyYW5zaXRpb25GbGFzaCA+IDApIHRoaXMudHJhbnNpdGlvbkZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy50cmFuc2l0aW9uRmxhc2ggLSBzYWZlRHQgKiAyLjIpO1xuXG4gICAgLy8gVXBkYXRlIGFtYmllbnQgY29zbWljIG1vdGVzXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCAtPSBtLnNwZWVkICogc2FmZUR0O1xuICAgICAgaWYgKG0ueCA8IC0xMCkge1xuICAgICAgICBtLnggPSB0aGlzLnN0YWdlVyArIDEwO1xuICAgICAgICBtLnkgPSBNYXRoLnJhbmRvbSgpICogKHRoaXMuc3RhZ2VIICogMC41NSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGZhbGxpbmcgc2hhcmRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc2hhcmRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5zaGFyZHNbaV07XG4gICAgICBzLnggKz0gcy52eCAqIHNhZmVEdDtcbiAgICAgIHMueSArPSBzLnZ5ICogc2FmZUR0O1xuICAgICAgcy52eSArPSAzODAgKiBzYWZlRHQ7XG4gICAgICBzLnJvdCArPSBzLnZyb3QgKiBzYWZlRHQ7XG4gICAgICBzLmFscGhhIC09IHNhZmVEdCAqIDEuMzU7XG4gICAgICBpZiAocy5hbHBoYSA8PSAwKSB7XG4gICAgICAgIHRoaXMuc2hhcmRzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmxvYXRpbmcgcmVkIGhlcnJpbmdzXG4gICAgdGhpcy5wb3NpdGlvbkhlcnJpbmdzKCk7XG4gICAgY29uc3Qgc2hvd1phcFByb21wdCA9XG4gICAgICB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuZ2V0UmVtYWluaW5nSGVycmluZ3NDb3VudCgpID4gMCAmJiB0aGlzLnN0YWdlSCA+PSA0NjA7XG4gICAgdGhpcy56YXBQcm9tcHRUZXh0LnNldFZpc2libGUoc2hvd1phcFByb21wdCk7XG4gICAgaWYgKHNob3daYXBQcm9tcHQpIHtcbiAgICAgIHRoaXMuemFwUHJvbXB0VGV4dC5zZXRBbHBoYSgwLjc1ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNC41KSAqIDAuMjIpO1xuICAgIH1cblxuICAgIC8vIEVuZ2luZWVyIHBvc2l0aW9uICYgY3Jvc3Npbmcgc2VxdWVuY2VcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdjcm9zc2luZycpIHtcbiAgICAgIHRoaXMuY3Jvc3NpbmdQcm9ncmVzcyArPSBzYWZlRHQgKiAwLjcyO1xuICAgICAgY29uc3QgdCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuY3Jvc3NpbmdQcm9ncmVzcywgMCwgMSk7XG4gICAgICBjb25zdCBlYXNlZCA9IHQgPCAwLjUgPyAyICogdCAqIHQgOiAxIC0gTWF0aC5wb3coLTIgKiB0ICsgMiwgMikgLyAyO1xuICAgICAgdGhpcy5lbmdpbmVlci54ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuZW5naW5lZXJTdGFydFgsIHRoaXMuZW5naW5lZXJFbmRYLCBlYXNlZCk7XG4gICAgICB0aGlzLmVuZ2luZWVyLnkgPSB0aGlzLmJyaWRnZVkgKyA0ICsgUGhhc2VyLk1hdGguTGluZWFyKGJvYkwsIGJvYlIsIGVhc2VkKTtcblxuICAgICAgaWYgKHRoaXMuY3Jvc3NpbmdQcm9ncmVzcyA+PSAxLjE1KSB7XG4gICAgICAgIGlmICh0aGlzLnNwYW5JbmRleCArIDEgPCBTUEFOX1BVWlpMRVMubGVuZ3RoKSB7XG4gICAgICAgICAgdGhpcy50cmFuc2l0aW9uRmxhc2ggPSAxLjA7XG4gICAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgICAgdGhpcy5sb2FkU3Bhbih0aGlzLnNwYW5JbmRleCArIDEsIHRydWUpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgICB0aGlzLmFwcGx5RW5naW5lZXJBbmltKCdpZGxlJyk7XG4gICAgICAgICAgdGhpcy51aS5zeW5jU3RhdGUodGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVuZ2luZWVyLnggPSB0aGlzLmVuZ2luZWVyU3RhcnRYO1xuICAgICAgdGhpcy5lbmdpbmVlci55ID0gdGhpcy5icmlkZ2VZICsgNCArIGJvYkw7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3Q29zbWljR3JpZCgpO1xuICAgIHRoaXMuZHJhd0JsdWVwcmludEJyaWRnZShib2JMLCBib2JSKTtcbiAgICB0aGlzLmRyYXdFZmZlY3RzKGJvYkwpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltKGRlbHRhIC8gMTAwMCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb3NtaWNHcmlkKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyaWRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gU3VidGxlIGFyY2hpdGVjdHVyYWwgZHJhZnRpbmcgbGluZXMgaW4gdGhlIGNoYXNtXG4gICAgY29uc3QgbWlkWCA9ICh0aGlzLmJyaWRnZVN0YXJ0WCArIHRoaXMuYnJpZGdlRW5kWCkgKiAwLjU7XG4gICAgZy5saW5lU3R5bGUoMSwgMHg0ZGU4ZmYsIDAuMTIpO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKG1pZFgsIHRoaXMuYnJpZGdlWSwgTWF0aC5tYXgoNzAsICh0aGlzLmJyaWRnZUVuZFggLSB0aGlzLmJyaWRnZVN0YXJ0WCkgKiAwLjI2KSk7XG4gICAgZy5saW5lU3R5bGUoMSwgMHhmNGM5NmIsIDAuMTApO1xuICAgIGcuc3Ryb2tlQ2lyY2xlKG1pZFgsIHRoaXMuYnJpZGdlWSwgTWF0aC5tYXgoNDYsICh0aGlzLmJyaWRnZUVuZFggLSB0aGlzLmJyaWRnZVN0YXJ0WCkgKiAwLjE2KSk7XG5cbiAgICAvLyBBbWJpZW50IGNvc21pYyBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCBhID0gMC4yNSArIDAuNDUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi41ICsgbS5waGFzZSkpO1xuICAgICAgZy5maWxsU3R5bGUobS5jb2xvciwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUobS54LCBtLnksIG0ucik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qmx1ZXByaW50QnJpZGdlKGJvYkw6IG51bWJlciwgYm9iUjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYnJpZGdlR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHgwID0gdGhpcy5icmlkZ2VTdGFydFg7XG4gICAgY29uc3QgeDEgPSB0aGlzLmJyaWRnZUVuZFg7XG4gICAgY29uc3QgeTAgPSB0aGlzLmJyaWRnZVkgKyBib2JMO1xuICAgIGNvbnN0IHkxID0gdGhpcy5icmlkZ2VZICsgYm9iUjtcbiAgICBjb25zdCBtaWRYID0gKHgwICsgeDEpICogMC41O1xuICAgIGNvbnN0IG1pZFkgPSAoeTAgKyB5MSkgKiAwLjU7XG4gICAgY29uc3Qgc3BhblcgPSBNYXRoLm1heCg2MCwgeDEgLSB4MCk7XG4gICAgY29uc3QgdHJ1c3NIID0gTWF0aC5tYXgoMjQsIDQwICogdGhpcy5pc2xhbmRTY2FsZSk7XG5cbiAgICBjb25zdCBoYXNFdmlkZW5jZSA9IHRoaXMuc2VsZWN0ZWRTZW50ZW5jZSAhPT0gbnVsbCB8fCB0aGlzLmJyaWRnZUxvY2tlZDtcbiAgICBjb25zdCBoYXNLZXlzdG9uZSA9IHRoaXMuc2VsZWN0ZWREZWR1Y3Rpb25JZCAhPT0gbnVsbCB8fCB0aGlzLmJyaWRnZUxvY2tlZDtcbiAgICBjb25zdCBsb2NrZWQgPSB0aGlzLmJyaWRnZUxvY2tlZDtcblxuICAgIC8vIEJhc2UgZmFpbnQgYmx1ZXByaW50IGd1aWRlIGxpbmVzXG4gICAgY29uc3QgZ3VpZGVDb2xvciA9IHRoaXMuY29sbGFwc2VGbGFzaCA+IDAgPyAweGZmNjI2OCA6IDB4NGRlOGZmO1xuICAgIGNvbnN0IGd1aWRlQWxwaGEgPSBsb2NrZWQgPyAwLjk1IDogMC4yNiArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMpICogMC4wNjtcblxuICAgIC8vIFRvcCBkZWNrICYgYm90dG9tIGNob3JkIGJsdWVwcmludCBvdXRsaW5lXG4gICAgZy5saW5lU3R5bGUobG9ja2VkID8gMy41IDogMS41LCBndWlkZUNvbG9yLCBndWlkZUFscGhhKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHgwLCB5MCk7XG4gICAgZy5saW5lVG8oeDEsIHkxKTtcbiAgICBnLm1vdmVUbyh4MCwgeTAgKyB0cnVzc0gpO1xuICAgIGcubGluZVRvKHgxLCB5MSArIHRydXNzSCk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBUcnVzcyBkaWFnb25hbCBiYXlzICg2IGJheXMgdG90YWw6IDMgbGVmdCwgMyByaWdodClcbiAgICBjb25zdCBiYXlzID0gNjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJheXM7IGkrKykge1xuICAgICAgY29uc3QgdEEgPSBpIC8gYmF5cztcbiAgICAgIGNvbnN0IHRCID0gKGkgKyAxKSAvIGJheXM7XG4gICAgICBjb25zdCBheCA9IFBoYXNlci5NYXRoLkxpbmVhcih4MCwgeDEsIHRBKTtcbiAgICAgIGNvbnN0IGJ4ID0gUGhhc2VyLk1hdGguTGluZWFyKHgwLCB4MSwgdEIpO1xuICAgICAgY29uc3QgYXkgPSBQaGFzZXIuTWF0aC5MaW5lYXIoeTAsIHkxLCB0QSk7XG4gICAgICBjb25zdCBieSA9IFBoYXNlci5NYXRoLkxpbmVhcih5MCwgeTEsIHRCKTtcblxuICAgICAgY29uc3QgaXNMZWZ0SGFsZiA9IGkgPCBiYXlzIC8gMjtcbiAgICAgIGNvbnN0IGxpdCA9IGxvY2tlZCB8fCAoaXNMZWZ0SGFsZiAmJiBoYXNFdmlkZW5jZSk7XG4gICAgICBjb25zdCBjb2wgPSB0aGlzLmNvbGxhcHNlRmxhc2ggPiAwID8gMHhmZjYyNjggOiBsb2NrZWQgPyAweDUyZjBhOCA6IDB4NGRlOGZmO1xuICAgICAgY29uc3QgYWxwaGEgPSBsaXQgPyAobG9ja2VkID8gMC45NSA6IDAuNzIpIDogMC4xODtcblxuICAgICAgaWYgKGxvY2tlZCkge1xuICAgICAgICBnLmZpbGxTdHlsZSgweDRkZThmZiwgMC4xNCArIHRoaXMubG9ja0ZsYXNoICogMC4yNSk7XG4gICAgICAgIGcuZmlsbFJlY3QoYXgsIE1hdGgubWluKGF5LCBieSksIGJ4IC0gYXgsIHRydXNzSCk7XG4gICAgICB9XG5cbiAgICAgIGcubGluZVN0eWxlKGxpdCA/IDIuNSA6IDEuMiwgY29sLCBhbHBoYSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oYXgsIGF5KTtcbiAgICAgIGcubGluZVRvKGF4LCBheSArIHRydXNzSCk7XG4gICAgICBnLm1vdmVUbyhheCwgYXkpO1xuICAgICAgZy5saW5lVG8oYngsIGJ5ICsgdHJ1c3NIKTtcbiAgICAgIGcubW92ZVRvKGJ4LCBieSk7XG4gICAgICBnLmxpbmVUbyhheCwgYXkgKyB0cnVzc0gpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gR2xvd2luZyBuZW9uIGRlY2sgZ2xvdyB3aGVuIGxvY2tlZFxuICAgIGlmIChsb2NrZWQpIHtcbiAgICAgIGcubGluZVN0eWxlKDcsIDB4NGRlOGZmLCAwLjI1ICsgdGhpcy5sb2NrRmxhc2ggKiAwLjM1KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4MCwgeTApO1xuICAgICAgZy5saW5lVG8oeDEsIHkxKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICBnLmxpbmVTdHlsZSgzLCAweGU4ZmZmZiwgMC45NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8oeDAsIHkwKTtcbiAgICAgIGcubGluZVRvKHgxLCB5MSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBDZW50cmFsIEtleXN0b25lIHNvY2tldCAodHJhcGV6b2lkIGFyY2gga2V5c3RvbmUpXG4gICAgY29uc3Qga3dUb3AgPSBNYXRoLm1pbigzNCwgc3BhblcgKiAwLjExKTtcbiAgICBjb25zdCBrd0JvdCA9IGt3VG9wICogMC42NDtcbiAgICBjb25zdCBraCA9IHRydXNzSCAqIDAuOTI7XG4gICAgY29uc3Qga1RvcFkgPSBtaWRZIC0gNjtcblxuICAgIGNvbnN0IGtleXN0b25lQ29sb3IgPVxuICAgICAgdGhpcy5jb2xsYXBzZUZsYXNoID4gMFxuICAgICAgICA/IDB4ZmY2MjY4XG4gICAgICAgIDogbG9ja2VkXG4gICAgICAgID8gMHg1MmYwYThcbiAgICAgICAgOiBoYXNLZXlzdG9uZVxuICAgICAgICA/IDB4ZjRjOTZiXG4gICAgICAgIDogMHg0ZGU4ZmY7XG5cbiAgICBnLmZpbGxTdHlsZShrZXlzdG9uZUNvbG9yLCBsb2NrZWQgPyAwLjQyIDogaGFzS2V5c3RvbmUgPyAwLjI4IDogMC4wOCk7XG4gICAgZy5saW5lU3R5bGUoaGFzS2V5c3RvbmUgfHwgbG9ja2VkID8gMi44IDogMS41LCBrZXlzdG9uZUNvbG9yLCBoYXNLZXlzdG9uZSB8fCBsb2NrZWQgPyAwLjk1IDogMC40NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhtaWRYIC0ga3dUb3AsIGtUb3BZKTtcbiAgICBnLmxpbmVUbyhtaWRYICsga3dUb3AsIGtUb3BZKTtcbiAgICBnLmxpbmVUbyhtaWRYICsga3dCb3QsIGtUb3BZICsga2gpO1xuICAgIGcubGluZVRvKG1pZFggLSBrd0JvdCwga1RvcFkgKyBraCk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBJbm5lciBnbG93aW5nIGRpYW1vbmQgaW4ga2V5c3RvbmVcbiAgICBpZiAoaGFzS2V5c3RvbmUgfHwgbG9ja2VkKSB7XG4gICAgICBnLmZpbGxTdHlsZShsb2NrZWQgPyAweGVhZmZmNiA6IDB4ZmZlN2E4LCAwLjg1KTtcbiAgICAgIGcuZmlsbENpcmNsZShtaWRYLCBrVG9wWSArIGtoICogMC40OCwgNC41ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNSkgKiAxLjIpO1xuICAgIH1cblxuICAgIC8vIEFuY2hvciBub2RlIGJlYWNvbnMgYXQgbGVmdCBhbmQgcmlnaHQgYmFua3NcbiAgICBnLmZpbGxTdHlsZShoYXNFdmlkZW5jZSA/IDB4NGRlOGZmIDogMHgyNjU0N2MsIDAuOTUpO1xuICAgIGcuZmlsbENpcmNsZSh4MCwgeTAsIDUuNSk7XG4gICAgZy5maWxsU3R5bGUobG9ja2VkID8gMHg1MmYwYTggOiAweDJhNjY1YSwgMC45NSk7XG4gICAgZy5maWxsQ2lyY2xlKHgxLCB5MSwgNS41KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0VmZmVjdHMoYm9iTDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZnhHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gRm9jdXNlZCBMb2dpYyBCZWFtIGZyb20gZW5naW5lZXIncyBwcm9qZWN0b3IgdG8gdGFyZ2V0XG4gICAgaWYgKHRoaXMuYmVhbVRpbWVyID4gMCkge1xuICAgICAgY29uc3Qgb3JpZ2luWCA9IHRoaXMuZW5naW5lZXIueCArIDI2ICogdGhpcy5lbmdpbmVlclNjYWxlO1xuICAgICAgY29uc3Qgb3JpZ2luWSA9IHRoaXMuZW5naW5lZXIueSAtIDU0ICogdGhpcy5lbmdpbmVlclNjYWxlICsgYm9iTCAqIDAuMTtcbiAgICAgIGNvbnN0IGludGVuc2l0eSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuYmVhbVRpbWVyIC8gMC4yOCwgMCwgMSk7XG5cbiAgICAgIGcubGluZVN0eWxlKDEwICogaW50ZW5zaXR5LCB0aGlzLmJlYW1Db2xvciwgMC4yOCAqIGludGVuc2l0eSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSk7XG4gICAgICBnLmxpbmVUbyh0aGlzLmJlYW1UYXJnZXRYLCB0aGlzLmJlYW1UYXJnZXRZKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICBnLmxpbmVTdHlsZSgzLjUgKiBpbnRlbnNpdHksIDB4ZmZmZmZmLCAwLjk1ICogaW50ZW5zaXR5KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICAgIGcubGluZVRvKHRoaXMuYmVhbVRhcmdldFgsIHRoaXMuYmVhbVRhcmdldFkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAgIGcuZmlsbFN0eWxlKHRoaXMuYmVhbUNvbG9yLCAwLjY1ICogaW50ZW5zaXR5KTtcbiAgICAgIGcuZmlsbENpcmNsZSh0aGlzLmJlYW1UYXJnZXRYLCB0aGlzLmJlYW1UYXJnZXRZLCAyMiAqICgxLjIgLSBpbnRlbnNpdHkgKiAwLjUpKTtcbiAgICB9XG5cbiAgICAvLyBGYWxsaW5nIGNvbGxhcHNlIHNoYXJkcyAmIGRpc2ludGVncmF0aW9uIHNwYXJrc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNoYXJkcykge1xuICAgICAgZy5saW5lU3R5bGUoMywgcy5jb2xvciwgTWF0aC5tYXgoMCwgcy5hbHBoYSkpO1xuICAgICAgY29uc3QgZHggPSBNYXRoLmNvcyhzLnJvdCkgKiBzLmxlbiAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gTWF0aC5zaW4ocy5yb3QpICogcy5sZW4gKiAwLjU7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocy54IC0gZHgsIHMueSAtIGR5KTtcbiAgICAgIGcubGluZVRvKHMueCArIGR4LCBzLnkgKyBkeSk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgY3lhbiB0cmFuc2l0aW9uIHNoaW1tZXIgYmV0d2VlbiBpc2xhbmRzXG4gICAgaWYgKHRoaXMudHJhbnNpdGlvbkZsYXNoID4gMCkge1xuICAgICAgZy5maWxsU3R5bGUoMHg0ZGU4ZmYsIHRoaXMudHJhbnNpdGlvbkZsYXNoICogMC4xOCk7XG4gICAgICBnLmZpbGxSZWN0KDAsIDAsIHRoaXMuc3RhZ2VXLCB0aGlzLnN0YWdlSCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBTcGFuUHV6emxlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU1BBTl9QVVpaTEVTOiBTcGFuUHV6emxlW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICB0aXRsZTogJ1RoZSBWYW5pc2hlZCBDb21wYXNzJyxcbiAgICBnZW5yZTogJ09ic2VydmF0b3J5IE15c3RlcnknLFxuICAgIGluZmVyZW5jZUNsYWltOiAnTWF5YSBsZWZ0IHRoZSBvYnNlcnZhdG9yeSBpbiBhIHN1ZGRlbiBodXJyeS4nLFxuICAgIHNlbnRlbmNlczogW1xuICAgICAgJ1JhaW4gdGFwcGVkIHNvZnRseSBhZ2FpbnN0IHRoZSBhcmNoZWQgZ2xhc3MgZG9tZSBvZiB0aGUgb2xkIG9ic2VydmF0b3J5LicsXG4gICAgICAnTWF5YVx1MjAxOXMgYnJhc3MgYXN0cm9sYWJlIHNhdCBuZWF0bHkgZm9sZGVkIGluc2lkZSBpdHMgdmVsdmV0IGNhc2Ugb24gdGhlIHNoZWxmLicsXG4gICAgICAnQmVzaWRlIHRoZSBvcGVuIGRvb3IsIGhlciBoYWxmLWRydW5rIG11ZyBvZiB0ZWEgd2FzIHN0aWxsIHN0ZWFtaW5nIG5leHQgdG8gYW4gb3ZlcnR1cm5lZCBzdG9vbC4nLFxuICAgICAgJ0EgZmFkZWQgc3RhciBjaGFydCBodW5nIGNyb29rZWRseSBhYm92ZSB0aGUgc3RvbmUgZmlyZXBsYWNlLicsXG4gICAgXSxcbiAgICBjb3JyZWN0U2VudGVuY2VJbmRleDogMixcbiAgICB3cm9uZ1NlbnRlbmNlSGludDpcbiAgICAgICdMb29rIGZvciBwaHlzaWNhbCBldmlkZW5jZSB0aGF0IHNob3dzIHNvbWVvbmUgZXhpdGVkIGp1c3QgbW9tZW50cyBhZ28gaW4gaGFzdGVcdTIwMTRjaGVjayB0aGUgZGV0YWlscyBuZWFyIHRoZSBvcGVuIGRvb3IuJyxcbiAgICBkZWR1Y3Rpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfYScsXG4gICAgICAgIHRleHQ6ICdBIHN0aWxsLXN0ZWFtaW5nIG11ZyBhbmQgb3ZlcnR1cm5lZCBzdG9vbCBiZXNpZGUgYW4gb3BlbiBkb29yIHNob3cgc29tZW9uZSBkZXBhcnRlZCBhYnJ1cHRseSBtb21lbnRzIGFnby4nLFxuICAgICAgICBpc1NvdW5kOiB0cnVlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjogJycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxX2InLFxuICAgICAgICB0ZXh0OiAnTWF5YSB3YXMgY2hhc2VkIG91dCBvZiB0aGUgb2JzZXJ2YXRvcnkgYnkgYSByaXZhbCBhc3Ryb25vbWVyLicsXG4gICAgICAgIGlzU291bmQ6IGZhbHNlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjpcbiAgICAgICAgICAnVW5zdXBwb3J0ZWQgbGVhcCEgVGhlIHBhc3NhZ2UgbmV2ZXIgbWVudGlvbnMgYSByaXZhbCBvciBhbnlvbmUgY2hhc2luZyBNYXlhXHUyMDE0c3RpY2sgdG8gd2hhdCB0aGUgb3ZlcnR1cm5lZCBzdG9vbCBhbmQgc3RlYW1pbmcgdGVhIHByb3ZlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxX2MnLFxuICAgICAgICB0ZXh0OiAnTWF5YSBoYXRlZCB0aGUgdGFzdGUgb2YgdGhlIHRlYSBhbmQgdGhyZXcgaGVyIHN0b29sIGluIGFuZ2VyLicsXG4gICAgICAgIGlzU291bmQ6IGZhbHNlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjpcbiAgICAgICAgICAnVW5zdXBwb3J0ZWQgbGVhcCEgTm90aGluZyBpbiB0aGUgdGV4dCBzdWdnZXN0cyBhbmdlciBvciBkaXNsaWtpbmcgdGhlIHRlYVx1MjAxNGNob29zZSB0aGUgdGlnaHRlciBkZWR1Y3Rpb24gYmFja2VkIGJ5IHRoZSBjbHVlcy4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlZEhlcnJpbmdzOiBbeyBpZDogJ3JoXzFfMScsIGxhYmVsOiAnVGhlIHN0YXIgY2hhcnQgd2FzIHN0b2xlbicgfV0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ0Zyb3N0IG9uIHRoZSBDb25zZXJ2YXRvcnknLFxuICAgIGdlbnJlOiAnQm90YW5pY2FsIFNjaWVuY2UnLFxuICAgIGluZmVyZW5jZUNsYWltOiAnVGhlIHJhcmUgZGVzZXJ0IG9yY2hpZHMgd2lsbCBub3Qgc3Vydml2ZSBpZiB0aGUgc2t5bGlnaHQgcmVtYWlucyBicm9rZW4uJyxcbiAgICBzZW50ZW5jZXM6IFtcbiAgICAgICdFdmVyeSB3aW50ZXIsIHRoZSBib3RhbmljYWwgY3VyYXRvciBjaGVja2VkIHRoZSBicmFzcyB0aGVybW9tZXRlciBoYW5naW5nIGJlc2lkZSB0aGUgZ2xhc3MgYXJjaGVzLicsXG4gICAgICAnT3Zlcm5pZ2h0LCBhIHdpbmRzdG9ybSBjcmFja2VkIHRoZSByb29mIHNreWxpZ2h0LCBsZXR0aW5nIGZyZWV6aW5nIG5pZ2h0IGFpciBwb3VyIGludG8gdGhlIG9yY2hpZCB3aW5nLicsXG4gICAgICAnQnkgZGF3biwgdGhlIGRlc2VydCBvcmNoaWRzXHUyMDE5IGZsZXNoeSBsZWF2ZXMgaGFkIHR1cm5lZCB0cmFuc2x1Y2VudCBhbmQgbGltcCB3aGVyZXZlciBmcm9zdCB0b3VjaGVkIHRoZW0uJyxcbiAgICAgICdOZWFyYnksIHRoZSBoYXJkeSBwaW5lIHNhcGxpbmdzIG5lYXIgdGhlIHN0b25lIGRvb3J3YXkgc2hvd2VkIG5vIGNoYW5nZSBhdCBhbGwuJyxcbiAgICBdLFxuICAgIGNvcnJlY3RTZW50ZW5jZUluZGV4OiAyLFxuICAgIHdyb25nU2VudGVuY2VIaW50OlxuICAgICAgJ0ZpbmQgdGhlIHNlbnRlbmNlIHNob3dpbmcgaG93IHRoZSBmcmVlemluZyBhaXIgYWN0dWFsbHkgYWZmZWN0ZWQgdGhlIGRlc2VydCBvcmNoaWRzIHRoZW1zZWx2ZXMuJyxcbiAgICBkZWR1Y3Rpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfYScsXG4gICAgICAgIHRleHQ6ICdFdmVyeSBzaW5nbGUgcGxhbnQgaW4gdGhlIGVudGlyZSBjb25zZXJ2YXRvcnkgd2lsbCBmcmVlemUgYmVmb3JlIG5vb24uJyxcbiAgICAgICAgaXNTb3VuZDogZmFsc2UsXG4gICAgICAgIGNvbGxhcHNlUmVhc29uOlxuICAgICAgICAgICdVbnN1cHBvcnRlZCBsZWFwISBTZW50ZW5jZSA0IHN0YXRlcyB0aGUgcGluZSBzYXBsaW5ncyBzaG93ZWQgbm8gY2hhbmdlLCBzbyB0aGUgY2xhaW0gY2Fubm90IGFwcGx5IHRvIGV2ZXJ5IHBsYW50LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyX2InLFxuICAgICAgICB0ZXh0OiAnVmlzaWJsZSBmcm9zdCBkYW1hZ2UgdHVybmluZyB0aGUgb3JjaGlkIGxlYXZlcyBsaW1wIHByb3ZlcyBmcmVlemluZyBhaXIgZnJvbSB0aGUgc2t5bGlnaHQgaGFybXMgdGhlbS4nLFxuICAgICAgICBpc1NvdW5kOiB0cnVlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjogJycsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MyX2MnLFxuICAgICAgICB0ZXh0OiAnVGhlIGN1cmF0b3IgY3JhY2tlZCB0aGUgc2t5bGlnaHQgb24gcHVycG9zZSB0byB0ZXN0IHRoZSBwaW5lIHNhcGxpbmdzLicsXG4gICAgICAgIGlzU291bmQ6IGZhbHNlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjpcbiAgICAgICAgICAnVW5zdXBwb3J0ZWQgbGVhcCEgVGhlIHRleHQgZXhwbGljaXRseSBzYXlzIGEgd2luZHN0b3JtIGNyYWNrZWQgdGhlIHNreWxpZ2h0IG92ZXJuaWdodC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlZEhlcnJpbmdzOiBbeyBpZDogJ3JoXzJfMScsIGxhYmVsOiAnUGluZSBzYXBsaW5ncyBmcm96ZSBmaXJzdCcgfV0sXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICB0aXRsZTogJ1RoZSBDbG9ja21ha2VyXHUyMDE5cyBMZWRnZXInLFxuICAgIGdlbnJlOiAnSGlzdG9yaWNhbCBGaWN0aW9uJyxcbiAgICBpbmZlcmVuY2VDbGFpbTogJ01hc3RlciBMaW4gdHJ1c3RlZCBoaXMgYXBwcmVudGljZSBDbGFyYSB3aXRoIHRoZSBzaG9wXHUyMDE5cyBtb3N0IGRlbGljYXRlIHdvcmsuJyxcbiAgICBzZW50ZW5jZXM6IFtcbiAgICAgICdEdXN0IG1vdGVzIGZsb2F0ZWQgYWJvdmUgdGhlIHJvd3Mgb2YgcG9ja2V0IHdhdGNoZXMgdGlja2luZyBhbG9uZyB0aGUgY2VkYXIgd29ya2JlbmNoLicsXG4gICAgICAnV2hlbmV2ZXIgYSBjdXN0b21lciBicm91Z2h0IGluIGEgc2ltcGxlIHdhbGwgY2xvY2ssIE1hc3RlciBMaW4gcmVwYWlyZWQgaXQgaGltc2VsZiBhdCB0aGUgZnJvbnQgY291bnRlci4nLFxuICAgICAgJ1lldCBmb3IgdGhlIG1heW9yXHUyMDE5cyBqZXdlbC1nZWFyZWQgY2hyb25vbWV0ZXIsIGhlIHBsYWNlZCB0aGUgbWFnbmlmeWluZyBsb3VwZSBkaXJlY3RseSBpbiBDbGFyYVx1MjAxOXMgaGFuZHMgd2l0aG91dCBhIHdvcmQuJyxcbiAgICAgICdPdXRzaWRlLCBjYXJyaWFnZSBiZWxscyBlY2hvZWQgZG93biB0aGUgY29iYmxlc3RvbmUgbGFuZSBhdCBkdXNrLicsXG4gICAgXSxcbiAgICBjb3JyZWN0U2VudGVuY2VJbmRleDogMixcbiAgICB3cm9uZ1NlbnRlbmNlSGludDpcbiAgICAgICdMb29rIGZvciB0aGUgbW9tZW50IE1hc3RlciBMaW4gYXNzaWducyBhIGhpZ2gtc3Rha2VzLCBkZWxpY2F0ZSByZXBhaXIgdG8gQ2xhcmEgaW5zdGVhZCBvZiBkb2luZyBpdCBoaW1zZWxmLicsXG4gICAgZGVkdWN0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MzX2EnLFxuICAgICAgICB0ZXh0OiAnTWFzdGVyIExpbiB3YXMgcmV0aXJpbmcgdGhlIG5leHQgbW9ybmluZyBhbmQgc2lnbmluZyB0aGUgc2hvcCBvdmVyIHRvIENsYXJhLicsXG4gICAgICAgIGlzU291bmQ6IGZhbHNlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjpcbiAgICAgICAgICAnVW5zdXBwb3J0ZWQgbGVhcCEgVGhlIHBhc3NhZ2UgbWVudGlvbnMgbm8gcmV0aXJlbWVudCBvciBvd25lcnNoaXAgdHJhbnNmZXJcdTIwMTRmb2N1cyBvbiB3aGF0IGhhbmRpbmcgb3ZlciB0aGUgbG91cGUgZGVtb25zdHJhdGVzLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzX2InLFxuICAgICAgICB0ZXh0OiAnTWFzdGVyIExpbiBoYWQgZm9yZ290dGVuIGhvdyB0byByZXBhaXIgamV3ZWwtZ2VhcmVkIHdhdGNoZXMuJyxcbiAgICAgICAgaXNTb3VuZDogZmFsc2UsXG4gICAgICAgIGNvbGxhcHNlUmVhc29uOlxuICAgICAgICAgICdVbnN1cHBvcnRlZCBsZWFwISBOb3RoaW5nIHN1Z2dlc3RzIE1hc3RlciBMaW4gbG9zdCBoaXMgc2tpbGw7IGhlIHNpbXBseSBjaG9zZSBDbGFyYSBmb3IgdGhlIGRlbGljYXRlIGNocm9ub21ldGVyLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MzX2MnLFxuICAgICAgICB0ZXh0OiAnU2lsZW50bHkgaGFuZGluZyBDbGFyYSB0aGUgbG91cGUgZm9yIHRoZSBpbnRyaWNhdGUgY2hyb25vbWV0ZXIgc2hvd3MgZGVlcCBjb25maWRlbmNlIGluIGhlciBza2lsbC4nLFxuICAgICAgICBpc1NvdW5kOiB0cnVlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjogJycsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVkSGVycmluZ3M6IFtcbiAgICAgIHsgaWQ6ICdyaF8zXzEnLCBsYWJlbDogJ0NsYXJhIGJyb2tlIHRoZSB3YWxsIGNsb2NrJyB9LFxuICAgICAgeyBpZDogJ3JoXzNfMicsIGxhYmVsOiAnVGhlIG1heW9yIHJlZnVzZWQgdG8gcGF5JyB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICB0aXRsZTogJ1NpZ25hbCBmcm9tIHRoZSBMaWdodGhvdXNlJyxcbiAgICBnZW5yZTogJ01hcml0aW1lIE15c3RlcnknLFxuICAgIGluZmVyZW5jZUNsYWltOiAnQ2FwdGFpbiBSZXllcyByZWNvZ25pemVkIHRoZSBpcnJlZ3VsYXIgbGFtcCBwYXR0ZXJuIGFzIGEgZGVsaWJlcmF0ZSB3YXJuaW5nLicsXG4gICAgc2VudGVuY2VzOiBbXG4gICAgICAnVGhpY2sgc2VhIGZvZyBzd2FsbG93ZWQgdGhlIHJvY2t5IGJyZWFrd2F0ZXIganVzdCBhZnRlciBtaWRuaWdodC4nLFxuICAgICAgJ05vcm1hbGx5LCB0aGUgbm9ydGggbGlnaHRob3VzZSBzd2VwdCBhIHN0ZWFkeSB3aGl0ZSBiZWFtIGV2ZXJ5IHRlbiBzZWNvbmRzIHdpdGhvdXQgcGF1c2UuJyxcbiAgICAgICdUb25pZ2h0LCB0aGUgbGFtcCBmbGFzaGVkIHRocmVlIHNoYXJwIGJ1cnN0cywgd2VudCBkYXJrLCBhbmQgcmVwZWF0ZWRcdTIwMTRzbyBDYXB0YWluIFJleWVzIGltbWVkaWF0ZWx5IG9yZGVyZWQgZnVsbCByZXZlcnNlIG9uIHRoZSBlbmdpbmVzLicsXG4gICAgICAnQmVsb3cgZGVjaywgdGhlIGdhbGxleSBjb29rIHNlY3VyZWQgdGhlIGJyYXNzIGtldHRsZXMgZm9yIHJvdWdoIHdhdGVyLicsXG4gICAgXSxcbiAgICBjb3JyZWN0U2VudGVuY2VJbmRleDogMixcbiAgICB3cm9uZ1NlbnRlbmNlSGludDpcbiAgICAgICdTZWxlY3QgdGhlIHNlbnRlbmNlIHRoYXQgcGFpcnMgdGhlIHVudXN1YWwgZmxhc2hpbmcgcmh5dGhtIHdpdGggQ2FwdGFpbiBSZXllc1x1MjAxOXMgaW1tZWRpYXRlIHJlYWN0aW9uLicsXG4gICAgZGVkdWN0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3M0X2EnLFxuICAgICAgICB0ZXh0OiAnUmV2ZXJzaW5nIHRoZSBlbmdpbmVzIHRoZSBpbnN0YW50IHRoZSByaHl0aG0gY2hhbmdlZCBzaG93cyBSZXllcyByZWFkIHRoZSBidXJzdHMgYXMgYW4gaW50ZW50aW9uYWwgYWxlcnQuJyxcbiAgICAgICAgaXNTb3VuZDogdHJ1ZSxcbiAgICAgICAgY29sbGFwc2VSZWFzb246ICcnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzNF9iJyxcbiAgICAgICAgdGV4dDogJ1RoZSBsaWdodGhvdXNlIGtlZXBlciBmZWxsIGFzbGVlcCBhbmQgYWNjaWRlbnRhbGx5IGJ1bXBlZCB0aGUgbGFtcCBzd2l0Y2guJyxcbiAgICAgICAgaXNTb3VuZDogZmFsc2UsXG4gICAgICAgIGNvbGxhcHNlUmVhc29uOlxuICAgICAgICAgICdVbnN1cHBvcnRlZCBsZWFwISBBIHJlcGVhdGluZyBwYXR0ZXJuIG9mIHRocmVlIHNoYXJwIGJ1cnN0cyBpcyBkZWxpYmVyYXRlLCBhbmQgbm8gc2xlZXBpbmcga2VlcGVyIGlzIG1lbnRpb25lZC4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzNF9jJyxcbiAgICAgICAgdGV4dDogJ0NhcHRhaW4gUmV5ZXMgcGxhbm5lZCB0byBhYmFuZG9uIHRoZSBzaGlwIGluIHRoZSBmb2cgYmVmb3JlIHN1bnJpc2UuJyxcbiAgICAgICAgaXNTb3VuZDogZmFsc2UsXG4gICAgICAgIGNvbGxhcHNlUmVhc29uOlxuICAgICAgICAgICdVbnN1cHBvcnRlZCBsZWFwISBPcmRlcmluZyBmdWxsIHJldmVyc2UgYXZvaWRzIGRhbmdlclx1MjAxNGl0IGRvZXMgbm90IG1lYW4gYWJhbmRvbmluZyB0aGUgdmVzc2VsLicsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVkSGVycmluZ3M6IFtcbiAgICAgIHsgaWQ6ICdyaF80XzEnLCBsYWJlbDogJ1RoZSBsYW1wIGJ1cm5lZCBvdXQgY29tcGxldGVseScgfSxcbiAgICAgIHsgaWQ6ICdyaF80XzInLCBsYWJlbDogJ1RoZSBjb29rIHNpZ25hbGVkIHRoZSBicmlkZ2UnIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIHRpdGxlOiAnVGhlIEJ1cmllZCBBbXBoaXRoZWF0ZXInLFxuICAgIGdlbnJlOiAnQXJjaGFlb2xvZ3knLFxuICAgIGluZmVyZW5jZUNsYWltOiAnVGhlIGFuY2llbnQgYnVpbGRlcnMgZW5naW5lZXJlZCB0aGUgaGlsbHNpZGUgdGhlYXRlciB0byBjYXJyeSB2b2ljZXMgd2l0aG91dCBhbXBsaWZpZXJzLicsXG4gICAgc2VudGVuY2VzOiBbXG4gICAgICAnRXhjYXZhdG9ycyBicnVzaGVkIHZvbGNhbmljIGFzaCBmcm9tIHRoaXJ0eSBzZW1pY2lyY3VsYXIgdGllcnMgb2YgcGFsZSBsaW1lc3RvbmUgc2VhdGluZy4nLFxuICAgICAgJ0NvaW5zIGFuZCBwb3R0ZXJ5IHNoYXJkcyBkaXNjb3ZlcmVkIG5lYXIgdGhlIGVudHJhbmNlIGRhdGVkIHRoZSBzaXRlIHRvIHRoZSB0aGlyZCBjZW50dXJ5IEJDRS4nLFxuICAgICAgJ1doZW4gRHIuIE9rYWZvciB3aGlzcGVyZWQgZnJvbSB0aGUgY2VudGVyIHN0b25lIHRpbGUsIGEgdGVhbW1hdGUgc3RhbmRpbmcgb24gdGhlIGhpZ2hlc3QgYmFjayByb3cgaGVhcmQgZXZlcnkgc3lsbGFibGUgY2xlYXJseS4nLFxuICAgICAgJ1N0ZWVwIGRyYWluYWdlIGNoYW5uZWxzIHJhbiBiZW5lYXRoIHRoZSBsb3dlc3Qgc3RlcHMgdG8gZGl2ZXJ0IHJhaW53YXRlci4nLFxuICAgIF0sXG4gICAgY29ycmVjdFNlbnRlbmNlSW5kZXg6IDIsXG4gICAgd3JvbmdTZW50ZW5jZUhpbnQ6XG4gICAgICAnQ2hvb3NlIHRoZSBzZW50ZW5jZSB0aGF0IGRpcmVjdGx5IHRlc3RzIGhvdyBzb3VuZCB0cmF2ZWxzIGFjcm9zcyB0aGUgYW1waGl0aGVhdGVyLicsXG4gICAgZGVkdWN0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3M1X2EnLFxuICAgICAgICB0ZXh0OiAnVGhlIGFuY2llbnQgYnVpbGRlcnMgaGlkIG1ldGFsbGljIHNwZWFrZXJzIGJlbmVhdGggdGhlIGxpbWVzdG9uZSBzZWF0cy4nLFxuICAgICAgICBpc1NvdW5kOiBmYWxzZSxcbiAgICAgICAgY29sbGFwc2VSZWFzb246XG4gICAgICAgICAgJ1Vuc3VwcG9ydGVkIGxlYXAhIFRoZSB0ZXh0IG1lbnRpb25zIG5vIGhpZGRlbiBzcGVha2Vyc1x1MjAxNHRoZSBzb3VuZCB0cmF2ZWxzIG5hdHVyYWxseSB0aHJvdWdoIHRoZSBzdG9uZSB0aWVycy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzNV9iJyxcbiAgICAgICAgdGV4dDogJ0Egd2hpc3BlciBjYXJyeWluZyBjbGVhcmx5IGZyb20gY2VudGVyIHN0YWdlIHRvIHRoZSB0b3Agcm93IGRlbW9uc3RyYXRlcyBlZmZlY3RpdmUgYWNvdXN0aWMgYXJjaGl0ZWN0dXJlLicsXG4gICAgICAgIGlzU291bmQ6IHRydWUsXG4gICAgICAgIGNvbGxhcHNlUmVhc29uOiAnJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczVfYycsXG4gICAgICAgIHRleHQ6ICdPbmx5IHF1aWV0IHdoaXNwZXJlZCBwbGF5cyB3ZXJlIGV2ZXIgcGVyZm9ybWVkIGluIHRoZSB0aGVhdGVyLicsXG4gICAgICAgIGlzU291bmQ6IGZhbHNlLFxuICAgICAgICBjb2xsYXBzZVJlYXNvbjpcbiAgICAgICAgICAnVW5zdXBwb3J0ZWQgbGVhcCEgVGVzdGluZyBhY291c3RpY3Mgd2l0aCBhIHdoaXNwZXIgZG9lcyBub3QgdGVsbCB1cyB3aGF0IHN0eWxlcyBvZiBwbGF5cyB3ZXJlIHBlcmZvcm1lZC4nLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlZEhlcnJpbmdzOiBbXG4gICAgICB7IGlkOiAncmhfNV8xJywgbGFiZWw6ICdSYWlud2F0ZXIgcnVpbmVkIHRoZSBhY291c3RpY3MnIH0sXG4gICAgICB7IGlkOiAncmhfNV8yJywgbGFiZWw6ICdObyBvbmUgc2F0IGluIHRoZSBiYWNrIHJvdycgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDYsXG4gICAgdGl0bGU6ICdUaGUgVW5vcGVuZWQgVGVsZWdyYW0nLFxuICAgIGdlbnJlOiAnTGl0ZXJhcnkgSW5mZXJlbmNlJyxcbiAgICBpbmZlcmVuY2VDbGFpbTogJ0p1bGlhbiBhbHJlYWR5IHN1c3BlY3RlZCB0aGUgZXhwZWRpdGlvbiBoYWQgYmVlbiBjYW5jZWxlZCBiZWZvcmUgcmVhZGluZyB0aGUgdGVsZWdyYW0uJyxcbiAgICBzZW50ZW5jZXM6IFtcbiAgICAgICdBIHdheC1zZWFsZWQgdGVsZWdyYW0gZnJvbSB0aGUgR2VvZ3JhcGhpY2FsIFNvY2lldHkgbGF5IHVudG91Y2hlZCBiZXNpZGUgSnVsaWFuXHUyMDE5cyBpbmt3ZWxsLicsXG4gICAgICAnQWxsIG1vcm5pbmcsIGhlIGhhZCB3YXRjaGVkIHRoZSBoYXJib3IgZnJlaWdodGVycyB1bmxvYWQgY3JhdGVzIG1hcmtlZCB3aXRoIGhpcyBleHBlZGl0aW9uXHUyMDE5cyBjcmVzdCBiYWNrIG9udG8gdGhlIHBpZXIuJyxcbiAgICAgICdXaXRob3V0IGJyZWFraW5nIHRoZSBzZWFsLCBKdWxpYW4gcXVpZXRseSBmb2xkZWQgaGlzIG1hcHMgYW5kIHNsaWQgaGlzIGZpZWxkIGpvdXJuYWwgdG8gdGhlIGJhY2sgb2YgdGhlIGRyYXdlci4nLFxuICAgICAgJ0EgYnJhc3MgcGVuZHVsdW0gY2xvY2sgY2hpbWVkIHRocmVlIHRpbWVzIGluIHRoZSBzaWxlbnQgc3R1ZHkuJyxcbiAgICBdLFxuICAgIGNvcnJlY3RTZW50ZW5jZUluZGV4OiAyLFxuICAgIHdyb25nU2VudGVuY2VIaW50OlxuICAgICAgJ0ZpbmQgdGhlIGFjdGlvbiBKdWxpYW4gdGFrZXMgQkVGT1JFIG9wZW5pbmcgdGhlIHdheCBzZWFsIHRoYXQgcmV2ZWFscyB3aGF0IGhlIGFscmVhZHkgY29uY2x1ZGVkLicsXG4gICAgZGVkdWN0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3M2X2EnLFxuICAgICAgICB0ZXh0OiAnSnVsaWFuIGNvdWxkIG5vdCByZWFkIHRoZSBsYW5ndWFnZSBwcmludGVkIGluc2lkZSB0aGUgdGVsZWdyYW0uJyxcbiAgICAgICAgaXNTb3VuZDogZmFsc2UsXG4gICAgICAgIGNvbGxhcHNlUmVhc29uOlxuICAgICAgICAgICdVbnN1cHBvcnRlZCBsZWFwISBOb3RoaW5nIHN1Z2dlc3RzIGEgbGFuZ3VhZ2UgYmFycmllclx1MjAxNGhlIG5ldmVyIGV2ZW4gYnJva2UgdGhlIHdheCBzZWFsLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3M2X2InLFxuICAgICAgICB0ZXh0OiAnSnVsaWFuIGRlY2lkZWQgdG8gbGF1bmNoIGEgc2VjcmV0IHJpdmFsIGV4cGVkaXRpb24gbGF0ZXIgdGhhdCBuaWdodC4nLFxuICAgICAgICBpc1NvdW5kOiBmYWxzZSxcbiAgICAgICAgY29sbGFwc2VSZWFzb246XG4gICAgICAgICAgJ1Vuc3VwcG9ydGVkIGxlYXAhIFNsaWRpbmcgaGlzIGpvdXJuYWwgdG8gdGhlIGJhY2sgb2YgdGhlIGRyYXdlciBpbmRpY2F0ZXMgc2hlbHZpbmcgdGhlIHRyaXAsIG5vdCBsYXVuY2hpbmcgYSBzZWNyZXQgb25lLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3M2X2MnLFxuICAgICAgICB0ZXh0OiAnUGFja2luZyBhd2F5IGhpcyBtYXBzIGJlZm9yZSBvcGVuaW5nIHRoZSBlbnZlbG9wZSBzaG93cyBoZSBkZWR1Y2VkIHRoZSBjYW5jZWxsYXRpb24gZnJvbSB0aGUgdW5sb2FkZWQgY3JhdGVzLicsXG4gICAgICAgIGlzU291bmQ6IHRydWUsXG4gICAgICAgIGNvbGxhcHNlUmVhc29uOiAnJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZWRIZXJyaW5nczogW1xuICAgICAgeyBpZDogJ3JoXzZfMScsIGxhYmVsOiAnVGhlIHRlbGVncmFtIHdhcyBlbXB0eScgfSxcbiAgICAgIHsgaWQ6ICdyaF82XzInLCBsYWJlbDogJ1RoZSBmcmVpZ2h0ZXJzIGFscmVhZHkgc2FpbGVkJyB9LFxuICAgICAgeyBpZDogJ3JoXzZfMycsIGxhYmVsOiAnSnVsaWFuIGJ1cm5lZCBoaXMgam91cm5hbCcgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90LCBTcGFuUHV6emxlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFdvcmtiZW5jaENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVwbGF5OiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdFNlbnRlbmNlOiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TZWxlY3REZWR1Y3Rpb246IChpZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvbkF0dGVtcHRMb2NrOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmNvbnN0IERFRFVDVElPTl9LRVlTID0gWydRJywgJ1cnLCAnRSddO1xuXG5leHBvcnQgY2xhc3MgV29ya2JlbmNoVUkge1xuICBwcml2YXRlIGh1ZEJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYm90dG9tRG9jazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2aWN0b3J5T3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlcGxheUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbG9ja0J0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRTcGFuOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXNlVGl0bGVQaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RyZWFrOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHNlbnRlbmNlTGlzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGVkdWN0aW9uTGlzdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaW5mZXJlbmNlQ2xhaW06IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgY2hpcEV2aWRlbmNlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjaGlwS2V5c3RvbmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNoaXBIZXJyaW5nczogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja0Jhbm5lcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tUYWc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrVGV4dDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdGF0U2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRTdHJlYWs6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRaYXBwZWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZpY3RvcnlTdW1tYXJ5OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGV2aWRlbmNlSGludEtleTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGVkdWN0aW9uSGludEtleTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjdXJyZW50U3BhbjogU3BhblB1enpsZSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGhpbnRTZW50ZW5jZUluZGV4OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IFdvcmtiZW5jaENhbGxiYWNrcztcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXI6IGJvb2xlYW47XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBXb3JrYmVuY2hDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG5cbiAgICB0aGlzLmh1ZEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykhO1xuICAgIHRoaXMuYm90dG9tRG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdib3R0b20tZG9jaycpITtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMudmljdG9yeU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1vdmVybGF5JykhO1xuICAgIHRoaXMuc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5yZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVwbGF5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubG9ja0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb2NrLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5odWRTcGFuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zcGFuJykhO1xuICAgIHRoaXMuY2FzZVRpdGxlUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXNlLXRpdGxlLXBpbGwnKSE7XG4gICAgdGhpcy5odWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5odWRTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpITtcblxuICAgIHRoaXMuc2VudGVuY2VMaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbnRlbmNlLWxpc3QnKSE7XG4gICAgdGhpcy5kZWR1Y3Rpb25MaXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlZHVjdGlvbi1saXN0JykhO1xuICAgIHRoaXMuaW5mZXJlbmNlQ2xhaW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaW5mZXJlbmNlLWNsYWltJykhO1xuXG4gICAgdGhpcy5jaGlwRXZpZGVuY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2hpcC1ldmlkZW5jZScpITtcbiAgICB0aGlzLmNoaXBLZXlzdG9uZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGlwLWtleXN0b25lJykhO1xuICAgIHRoaXMuY2hpcEhlcnJpbmdzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaXAtaGVycmluZ3MnKSE7XG5cbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhbm5lcicpITtcbiAgICB0aGlzLmZlZWRiYWNrVGFnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRhZycpITtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10ZXh0JykhO1xuXG4gICAgdGhpcy5zdGF0U2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1zY29yZScpITtcbiAgICB0aGlzLnN0YXRTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1zdHJlYWsnKSE7XG4gICAgdGhpcy5zdGF0WmFwcGVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtemFwcGVkJykhO1xuICAgIHRoaXMudmljdG9yeVN1bW1hcnkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmljdG9yeS1zdW1tYXJ5JykhO1xuXG4gICAgdGhpcy5ldmlkZW5jZUhpbnRLZXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZpZGVuY2UtaGludC1rZXknKSE7XG4gICAgdGhpcy5kZWR1Y3Rpb25IaW50S2V5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RlZHVjdGlvbi1oaW50LWtleScpITtcblxuICAgIGlmICh0aGlzLmlzQ29hcnNlUG9pbnRlcikge1xuICAgICAgdGhpcy5ldmlkZW5jZUhpbnRLZXkudGV4dENvbnRlbnQgPSAnVGFwIHRvIHNlbGVjdCc7XG4gICAgICB0aGlzLmRlZHVjdGlvbkhpbnRLZXkudGV4dENvbnRlbnQgPSAnVGFwIHRvIGZpdCc7XG4gICAgfVxuXG4gICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVhZHkocmVhZHk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0QnRuLmRpc2FibGVkID0gIXJlYWR5O1xuICB9XG5cbiAgcHVibGljIHNldE11dGVMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ0FVRElPIE9GRicgOiAnQVVESU8gT04nO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlcGxheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmVwbGF5KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sb2NrQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25BdHRlbXB0TG9jaygpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZTogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgICBjb25zdCBrZXkgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuXG4gICAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpICYmICF0aGlzLnN0YXJ0QnRuLmRpc2FibGVkKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnQoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy52aWN0b3J5T3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXBsYXkoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5jdXJyZW50U3BhbikgcmV0dXJuO1xuXG4gICAgICBpZiAoa2V5ID49ICcxJyAmJiBrZXkgPD0gJzQnKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IHBhcnNlSW50KGtleSwgMTApIC0gMTtcbiAgICAgICAgaWYgKGlkeCA8IHRoaXMuY3VycmVudFNwYW4uc2VudGVuY2VzLmxlbmd0aCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblNlbGVjdFNlbnRlbmNlKGlkeCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAncScgfHwga2V5ID09PSAndycgfHwga2V5ID09PSAnZScpIHtcbiAgICAgICAgY29uc3QgaWR4ID0gREVEVUNUSU9OX0tFWVMuaW5kZXhPZihrZXkudG9VcHBlckNhc2UoKSk7XG4gICAgICAgIGlmIChpZHggPj0gMCAmJiBpZHggPCB0aGlzLmN1cnJlbnRTcGFuLmRlZHVjdGlvbnMubGVuZ3RoKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0RGVkdWN0aW9uKHRoaXMuY3VycmVudFNwYW4uZGVkdWN0aW9uc1tpZHhdLmlkKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgaWYgKCF0aGlzLmxvY2tCdG4uZGlzYWJsZWQpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3Mub25BdHRlbXB0TG9jaygpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgICAgIHRoaXMuc2V0TXV0ZUxhYmVsKG11dGVkKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJTcGFuKHNwYW46IFNwYW5QdXp6bGUpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRTcGFuID0gc3BhbjtcbiAgICB0aGlzLmhpbnRTZW50ZW5jZUluZGV4ID0gbnVsbDtcbiAgICB0aGlzLmNhc2VUaXRsZVBpbGwudGV4dENvbnRlbnQgPSBgJHtzcGFuLnRpdGxlfSBcdTAwQjcgJHtzcGFuLmdlbnJlfWA7XG4gICAgdGhpcy5pbmZlcmVuY2VDbGFpbS50ZXh0Q29udGVudCA9IGBcdTIwMUMke3NwYW4uaW5mZXJlbmNlQ2xhaW19XHUyMDFEYDtcblxuICAgIHRoaXMuc2VudGVuY2VMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIHNwYW4uc2VudGVuY2VzLmZvckVhY2goKHNlbnRlbmNlLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICBidG4uZGF0YXNldC5zZW50ZW5jZUluZGV4ID0gU3RyaW5nKGlkeCk7XG4gICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY2hvaWNlLWtleVwiPiR7aWR4ICsgMX08L3NwYW4+PHNwYW4+JHtzZW50ZW5jZX08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0U2VudGVuY2UoaWR4KSk7XG4gICAgICB0aGlzLnNlbnRlbmNlTGlzdC5hcHBlbmRDaGlsZChidG4pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5kZWR1Y3Rpb25MaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIHNwYW4uZGVkdWN0aW9ucy5mb3JFYWNoKChkZWQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICAgIGJ0bi5kYXRhc2V0LmRlZHVjdGlvbklkID0gZGVkLmlkO1xuICAgICAgY29uc3Qga2V5TGFiZWwgPSBERURVQ1RJT05fS0VZU1tpZHhdID8/IFN0cmluZyhpZHggKyAxKTtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJjaG9pY2Uta2V5XCI+JHtrZXlMYWJlbH08L3NwYW4+PHNwYW4+JHtkZWQudGV4dH08L3NwYW4+YDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0RGVkdWN0aW9uKGRlZC5pZCkpO1xuICAgICAgdGhpcy5kZWR1Y3Rpb25MaXN0LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNsZWFyRmVlZGJhY2soKTtcbiAgfVxuXG4gIHB1YmxpYyBoaWdobGlnaHRIaW50U2VudGVuY2UoaW5kZXg6IG51bWJlciB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmhpbnRTZW50ZW5jZUluZGV4ID0gaW5kZXg7XG4gICAgY29uc3QgYnV0dG9ucyA9IHRoaXMuc2VudGVuY2VMaXN0LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuY2hvaWNlLWJ0bicpO1xuICAgIGJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBjb25zdCBpZHggPSBOdW1iZXIoYnRuLmRhdGFzZXQuc2VudGVuY2VJbmRleCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGludC1nbG93JywgaW5kZXggIT09IG51bGwgJiYgaWR4ID09PSBpbmRleCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZlZWRiYWNrKGtpbmQ6ICdlcnJvcicgfCAnd2FybicgfCAnc3VjY2VzcycsIHRhZzogc3RyaW5nLCBtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTmFtZSA9IGB2aXNpYmxlIGtpbmQtJHtraW5kfWA7XG4gICAgdGhpcy5mZWVkYmFja1RhZy50ZXh0Q29udGVudCA9IHRhZztcbiAgICB0aGlzLmZlZWRiYWNrVGV4dC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gIH1cblxuICBwdWJsaWMgY2xlYXJGZWVkYmFjaygpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTmFtZSA9ICcnO1xuICAgIHRoaXMuZmVlZGJhY2tUYWcudGV4dENvbnRlbnQgPSAnJztcbiAgICB0aGlzLmZlZWRiYWNrVGV4dC50ZXh0Q29udGVudCA9ICcnO1xuICB9XG5cbiAgcHVibGljIHN5bmNTdGF0ZShzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlID0gc3RhdGUuc2NyZWVuID09PSAndGl0bGUnO1xuICAgIGNvbnN0IGlzVmljdG9yeSA9IHN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJztcbiAgICBjb25zdCBpc1BsYXlpbmcgPSBzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyB8fCBzdGF0ZS5zY3JlZW4gPT09ICdjcm9zc2luZyc7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy52aWN0b3J5T3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNWaWN0b3J5KTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNQbGF5aW5nKTtcbiAgICB0aGlzLmJvdHRvbURvY2suY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG5cbiAgICB0aGlzLmh1ZFNwYW4udGV4dENvbnRlbnQgPSBgJHtNYXRoLm1pbihzdGF0ZS5zcGFuSW5kZXggKyAxLCBzdGF0ZS50b3RhbFNwYW5zKX0gLyAke3N0YXRlLnRvdGFsU3BhbnN9YDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNjb3JlKTtcbiAgICB0aGlzLmh1ZFN0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zdHJlYWspO1xuXG4gICAgLy8gSGlnaGxpZ2h0IHNlbGVjdGVkIHNlbnRlbmNlICYgZGVkdWN0aW9uXG4gICAgY29uc3Qgc0J0bnMgPSB0aGlzLnNlbnRlbmNlTGlzdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmNob2ljZS1idG4nKTtcbiAgICBzQnRucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGNvbnN0IGlkeCA9IE51bWJlcihidG4uZGF0YXNldC5zZW50ZW5jZUluZGV4KTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIHN0YXRlLnNlbGVjdGVkU2VudGVuY2UgPT09IGlkeCk7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGludC1nbG93JywgdGhpcy5oaW50U2VudGVuY2VJbmRleCAhPT0gbnVsbCAmJiBpZHggPT09IHRoaXMuaGludFNlbnRlbmNlSW5kZXgpO1xuICAgICAgYnRuLmRpc2FibGVkID0gc3RhdGUuc2NyZWVuID09PSAnY3Jvc3NpbmcnO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZEJ0bnMgPSB0aGlzLmRlZHVjdGlvbkxpc3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5jaG9pY2UtYnRuJyk7XG4gICAgZEJ0bnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnc2VsZWN0ZWQnLCBidG4uZGF0YXNldC5kZWR1Y3Rpb25JZCA9PT0gc3RhdGUuc2VsZWN0ZWREZWR1Y3Rpb25JZCk7XG4gICAgICBidG4uZGlzYWJsZWQgPSBzdGF0ZS5zY3JlZW4gPT09ICdjcm9zc2luZyc7XG4gICAgfSk7XG5cbiAgICBjb25zdCBoYXNFdmlkZW5jZSA9IHN0YXRlLnNlbGVjdGVkU2VudGVuY2UgIT09IG51bGw7XG4gICAgY29uc3QgaGFzS2V5c3RvbmUgPSBzdGF0ZS5zZWxlY3RlZERlZHVjdGlvbklkICE9PSBudWxsO1xuICAgIGNvbnN0IGhlcnJpbmdzQ2xlYXIgPSBzdGF0ZS5yZW1haW5pbmdIZXJyaW5ncyA9PT0gMDtcblxuICAgIHRoaXMuY2hpcEV2aWRlbmNlLmNsYXNzTmFtZSA9IGBzdGF0dXMtY2hpcCAke2hhc0V2aWRlbmNlID8gJ3JlYWR5JyA6ICcnfWA7XG4gICAgdGhpcy5jaGlwRXZpZGVuY2UudGV4dENvbnRlbnQgPSBoYXNFdmlkZW5jZVxuICAgICAgPyBgRXZpZGVuY2UgIyR7KHN0YXRlLnNlbGVjdGVkU2VudGVuY2UgPz8gMCkgKyAxfWBcbiAgICAgIDogJ1BpY2sgRXZpZGVuY2UnO1xuXG4gICAgdGhpcy5jaGlwS2V5c3RvbmUuY2xhc3NOYW1lID0gYHN0YXR1cy1jaGlwICR7aGFzS2V5c3RvbmUgPyAncmVhZHknIDogJyd9YDtcbiAgICB0aGlzLmNoaXBLZXlzdG9uZS50ZXh0Q29udGVudCA9IGhhc0tleXN0b25lID8gJ0tleXN0b25lIFNldCcgOiAnUGljayBLZXlzdG9uZSc7XG5cbiAgICB0aGlzLmNoaXBIZXJyaW5ncy5jbGFzc05hbWUgPSBgc3RhdHVzLWNoaXAgJHtoZXJyaW5nc0NsZWFyID8gJ3JlYWR5JyA6ICdhbGVydCd9YDtcbiAgICB0aGlzLmNoaXBIZXJyaW5ncy50ZXh0Q29udGVudCA9IGhlcnJpbmdzQ2xlYXJcbiAgICAgID8gJ1BhdGggQ2xlYXInXG4gICAgICA6IGBaYXAgSGVycmluZ3M6ICR7c3RhdGUucmVtYWluaW5nSGVycmluZ3N9YDtcblxuICAgIHRoaXMubG9ja0J0bi5kaXNhYmxlZCA9ICEoaGFzRXZpZGVuY2UgJiYgaGFzS2V5c3RvbmUpIHx8IHN0YXRlLnNjcmVlbiA9PT0gJ2Nyb3NzaW5nJztcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAnY3Jvc3NpbmcnKSB7XG4gICAgICB0aGlzLmxvY2tCdG4udGV4dENvbnRlbnQgPSAnU1BBTiBMT0NLRUQgXHUyNzEzJztcbiAgICB9IGVsc2UgaWYgKCFoZXJyaW5nc0NsZWFyICYmIGhhc0V2aWRlbmNlICYmIGhhc0tleXN0b25lKSB7XG4gICAgICB0aGlzLmxvY2tCdG4udGV4dENvbnRlbnQgPSAnQ0xFQVIgSEVSUklOR1MgT1IgVEVTVCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9ja0J0bi50ZXh0Q29udGVudCA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ0xPQ0sgQlJJREdFJyA6ICdMT0NLIEJSSURHRSBbU1BBQ0VdJztcbiAgICB9XG5cbiAgICBpZiAoaXNWaWN0b3J5KSB7XG4gICAgICB0aGlzLnN0YXRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG4gICAgICB0aGlzLnN0YXRTdHJlYWsudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuYmVzdFN0cmVhayk7XG4gICAgICB0aGlzLnN0YXRaYXBwZWQudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuaGVycmluZ3NaYXBwZWQpO1xuICAgICAgdGhpcy52aWN0b3J5U3VtbWFyeS50ZXh0Q29udGVudCA9XG4gICAgICAgIHN0YXRlLmNvbGxhcHNlcyA9PT0gMFxuICAgICAgICAgID8gJ0ZsYXdsZXNzIGVuZ2luZWVyaW5nISBFdmVyeSBpbmZlcmVuY2UgYnJpZGdlIGxvY2tlZCBvbiB0aGUgZmlyc3QgdHJ5IHdpdGggemVybyB1bnN1cHBvcnRlZCBsZWFwcy4nXG4gICAgICAgICAgOiBgQWxsICR7c3RhdGUudG90YWxTcGFuc30gc3BhbnMgYnJpZGdlZCEgWW91IHJlY292ZXJlZCBjbGVhbmx5IGZyb20gJHtzdGF0ZS5jb2xsYXBzZXN9IGJyaWRnZSBjb2xsYXBzZSR7c3RhdGUuY29sbGFwc2VzID09PSAxID8gJycgOiAncyd9IGJ5IHRpZ2h0ZW5pbmcgZWFjaCBkZWR1Y3Rpb24gdG8gdGhlIHRleHQuYDtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDs7O0FDeEZBLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ2piQSxNQUFNLFNBQWlDO0FBQUEsSUFDckMsS0FBSztBQUFBLElBQ0wsT0FBTztBQUFBLElBQ1AsVUFBVTtBQUFBLElBQ1YsS0FBSztBQUFBLElBQ0wsU0FBUztBQUFBLElBQ1QsTUFBTTtBQUFBLElBQ04sVUFBVTtBQUFBLElBQ1YsU0FBUztBQUFBLEVBQ1g7QUFFTyxNQUFNLFlBQU4sTUFBZ0I7QUFBQSxJQUNiO0FBQUEsSUFDQSxTQUFTO0FBQUEsSUFDVCxhQUFhO0FBQUEsSUFFckIsY0FBYztBQUNaLFdBQUssTUFBTSxZQUFZO0FBQUEsUUFDckIsV0FBVztBQUFBLFFBQ1gsV0FBVztBQUFBLFFBQ1gsZ0JBQWdCO0FBQUEsUUFDaEIsb0JBQW9CO0FBQUEsTUFDdEIsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLG9CQUEwQjtBQUMvQixXQUFLLElBQUksT0FBTztBQUNoQixVQUFJLENBQUMsS0FBSyxRQUFRO0FBQ2hCLGFBQUssU0FBUztBQUNkLGFBQUssS0FBSyxJQUFJLEtBQUssTUFBTSxFQUFFLEtBQUssTUFBTTtBQUNwQyxjQUFJLENBQUMsS0FBSyxZQUFZO0FBQ3BCLGlCQUFLLGFBQWE7QUFDbEIsaUJBQUssSUFBSSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsVUFDbkU7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNILFdBQVcsQ0FBQyxLQUFLLFlBQVk7QUFDM0IsYUFBSyxhQUFhO0FBQ2xCLGFBQUssSUFBSSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDbkU7QUFBQSxJQUNGO0FBQUEsSUFFTyxLQUFLLEtBQWEsTUFBbUQ7QUFDMUUsV0FBSyxJQUFJLE9BQU87QUFDaEIsV0FBSyxJQUFJLFFBQVEsS0FBSztBQUFBLFFBQ3BCLFFBQVEsTUFBTSxVQUFVO0FBQUEsUUFDeEIsUUFBUSxNQUFNLFVBQVU7QUFBQSxNQUMxQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sYUFBc0I7QUFDM0IsV0FBSyxJQUFJLE9BQU87QUFDaEIsV0FBSyxJQUFJLFdBQVc7QUFDcEIsYUFBTyxLQUFLLElBQUksUUFBUTtBQUFBLElBQzFCO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUssSUFBSSxRQUFRO0FBQUEsSUFDMUI7QUFBQSxFQUNGOzs7QUNyRUEsc0JBQW1COzs7QUNFWixNQUFNLGVBQTZCO0FBQUEsSUFDeEM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxRQUNUO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLE1BQ0Esc0JBQXNCO0FBQUEsTUFDdEIsbUJBQ0U7QUFBQSxNQUNGLFlBQVk7QUFBQSxRQUNWO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsVUFDVCxnQkFBZ0I7QUFBQSxRQUNsQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWEsQ0FBQyxFQUFFLElBQUksVUFBVSxPQUFPLDRCQUE0QixDQUFDO0FBQUEsSUFDcEU7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxnQkFBZ0I7QUFBQSxNQUNoQixXQUFXO0FBQUEsUUFDVDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLHNCQUFzQjtBQUFBLE1BQ3RCLG1CQUNFO0FBQUEsTUFDRixZQUFZO0FBQUEsUUFDVjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sU0FBUztBQUFBLFVBQ1QsZ0JBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sU0FBUztBQUFBLFVBQ1QsZ0JBQWdCO0FBQUEsUUFDbEI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsVUFDVCxnQkFDRTtBQUFBLFFBQ0o7QUFBQSxNQUNGO0FBQUEsTUFDQSxhQUFhLENBQUMsRUFBRSxJQUFJLFVBQVUsT0FBTyw0QkFBNEIsQ0FBQztBQUFBLElBQ3BFO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsZ0JBQWdCO0FBQUEsTUFDaEIsV0FBVztBQUFBLFFBQ1Q7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxzQkFBc0I7QUFBQSxNQUN0QixtQkFDRTtBQUFBLE1BQ0YsWUFBWTtBQUFBLFFBQ1Y7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsYUFBYTtBQUFBLFFBQ1gsRUFBRSxJQUFJLFVBQVUsT0FBTyw2QkFBNkI7QUFBQSxRQUNwRCxFQUFFLElBQUksVUFBVSxPQUFPLDJCQUEyQjtBQUFBLE1BQ3BEO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxRQUNUO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLE1BQ0Esc0JBQXNCO0FBQUEsTUFDdEIsbUJBQ0U7QUFBQSxNQUNGLFlBQVk7QUFBQSxRQUNWO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsVUFDVCxnQkFBZ0I7QUFBQSxRQUNsQjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLGFBQWE7QUFBQSxRQUNYLEVBQUUsSUFBSSxVQUFVLE9BQU8saUNBQWlDO0FBQUEsUUFDeEQsRUFBRSxJQUFJLFVBQVUsT0FBTywrQkFBK0I7QUFBQSxNQUN4RDtBQUFBLElBQ0Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxnQkFBZ0I7QUFBQSxNQUNoQixXQUFXO0FBQUEsUUFDVDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLE1BQ0Y7QUFBQSxNQUNBLHNCQUFzQjtBQUFBLE1BQ3RCLG1CQUNFO0FBQUEsTUFDRixZQUFZO0FBQUEsUUFDVjtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sU0FBUztBQUFBLFVBQ1QsZ0JBQ0U7QUFBQSxRQUNKO0FBQUEsUUFDQTtBQUFBLFVBQ0UsSUFBSTtBQUFBLFVBQ0osTUFBTTtBQUFBLFVBQ04sU0FBUztBQUFBLFVBQ1QsZ0JBQWdCO0FBQUEsUUFDbEI7QUFBQSxRQUNBO0FBQUEsVUFDRSxJQUFJO0FBQUEsVUFDSixNQUFNO0FBQUEsVUFDTixTQUFTO0FBQUEsVUFDVCxnQkFDRTtBQUFBLFFBQ0o7QUFBQSxNQUNGO0FBQUEsTUFDQSxhQUFhO0FBQUEsUUFDWCxFQUFFLElBQUksVUFBVSxPQUFPLGlDQUFpQztBQUFBLFFBQ3hELEVBQUUsSUFBSSxVQUFVLE9BQU8sNkJBQTZCO0FBQUEsTUFDdEQ7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsZ0JBQWdCO0FBQUEsTUFDaEIsV0FBVztBQUFBLFFBQ1Q7QUFBQSxRQUNBO0FBQUEsUUFDQTtBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBQUEsTUFDQSxzQkFBc0I7QUFBQSxNQUN0QixtQkFDRTtBQUFBLE1BQ0YsWUFBWTtBQUFBLFFBQ1Y7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUNFO0FBQUEsUUFDSjtBQUFBLFFBQ0E7QUFBQSxVQUNFLElBQUk7QUFBQSxVQUNKLE1BQU07QUFBQSxVQUNOLFNBQVM7QUFBQSxVQUNULGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsYUFBYTtBQUFBLFFBQ1gsRUFBRSxJQUFJLFVBQVUsT0FBTyx5QkFBeUI7QUFBQSxRQUNoRCxFQUFFLElBQUksVUFBVSxPQUFPLGdDQUFnQztBQUFBLFFBQ3ZELEVBQUUsSUFBSSxVQUFVLE9BQU8sNEJBQTRCO0FBQUEsTUFDckQ7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FEck1PLE1BQU0sY0FBTixjQUEwQixjQUFBQyxRQUFPLE1BQU07QUFBQSxJQUNwQztBQUFBLElBQ0E7QUFBQSxJQUVBLFNBQXNCO0FBQUEsSUFDdEIsWUFBWTtBQUFBLElBQ1osUUFBUTtBQUFBLElBQ1IsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBQ2IsaUJBQWlCO0FBQUEsSUFDakIsWUFBWTtBQUFBLElBQ1osbUJBQWtDO0FBQUEsSUFDbEMsc0JBQXFDO0FBQUEsSUFDckMsZUFBZTtBQUFBO0FBQUEsSUFHZjtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBO0FBQUEsSUFHQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBO0FBQUEsSUFHQSxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxTQUFTO0FBQUEsSUFDVCxjQUFjO0FBQUEsSUFDZCxlQUFlO0FBQUEsSUFDZixlQUFlO0FBQUEsSUFDZixhQUFhO0FBQUEsSUFDYixVQUFVO0FBQUEsSUFDVixjQUFjO0FBQUEsSUFDZCxnQkFBZ0I7QUFBQSxJQUNoQixpQkFBaUI7QUFBQSxJQUNqQixlQUFlO0FBQUE7QUFBQSxJQUdmLFdBQXFCLEVBQUUsUUFBUSxDQUFDLEtBQUssSUFBSSxFQUFFO0FBQUEsSUFDM0MsV0FBcUIsRUFBRSxRQUFRLENBQUMsS0FBSyxJQUFJLEdBQUcsY0FBYyxNQUFNLGVBQWUsSUFBSTtBQUFBLElBQ25GLGNBQWM7QUFBQSxJQUNkLGNBQWM7QUFBQSxJQUNkLGNBQStCO0FBQUE7QUFBQSxJQUcvQixXQUE4QixDQUFDO0FBQUEsSUFDL0IsU0FBMEIsQ0FBQztBQUFBLElBQzNCLFFBQW9CLENBQUM7QUFBQSxJQUNyQixVQUFVO0FBQUEsSUFDVixZQUFZO0FBQUEsSUFDWixnQkFBZ0I7QUFBQSxJQUNoQixZQUFZO0FBQUEsSUFDWixjQUFjO0FBQUEsSUFDZCxjQUFjO0FBQUEsSUFDZCxZQUFZO0FBQUEsSUFDWixtQkFBbUI7QUFBQSxJQUNuQixlQUFlO0FBQUEsSUFDZixrQkFBa0I7QUFBQSxJQUVsQjtBQUFBLElBRVIsY0FBYztBQUNaLFlBQU0sRUFBRSxLQUFLLGNBQWMsQ0FBQztBQUFBLElBQzlCO0FBQUEsSUFFTyxVQUFVLE9BQWtCLElBQXVCO0FBQ3hELFdBQUssUUFBUTtBQUNiLFdBQUssS0FBSztBQUFBLElBQ1o7QUFBQSxJQUVPLE9BQWE7QUFDbEIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxZQUFZO0FBQ2pCLFdBQUssUUFBUTtBQUNiLFdBQUssU0FBUztBQUNkLFdBQUssYUFBYTtBQUNsQixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLFlBQVk7QUFDakIsV0FBSyxtQkFBbUI7QUFDeEIsV0FBSyxzQkFBc0I7QUFDM0IsV0FBSyxlQUFlO0FBQ3BCLFdBQUssV0FBVyxDQUFDO0FBQ2pCLFdBQUssU0FBUyxDQUFDO0FBQ2YsV0FBSyxVQUFVO0FBQ2YsV0FBSyxZQUFZO0FBQ2pCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssWUFBWTtBQUNqQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGtCQUFrQjtBQUFBLElBQ3pCO0FBQUEsSUFFTyxVQUFnQjtBQUNyQixXQUFLLEtBQUssTUFBTSxhQUFhLDBDQUEwQztBQUN2RSxXQUFLLEtBQUssTUFBTSxlQUFlLGdDQUFnQztBQUMvRCxXQUFLLEtBQUssTUFBTSxnQkFBZ0IsaUNBQWlDO0FBQ2pFLFdBQUssS0FBSyxNQUFNLG1CQUFtQiwwQkFBMEI7QUFDN0QsV0FBSyxLQUFLLE1BQU0sZUFBZSxnQ0FBZ0M7QUFHL0QsV0FBSyxLQUFLLEtBQUssc0JBQXNCLGdDQUFnQztBQUNyRSxXQUFLLEtBQUssS0FBSyxzQkFBc0IsZ0NBQWdDO0FBQUEsSUFDdkU7QUFBQSxJQUVPLFNBQWU7QUFFcEIsWUFBTSxXQUFXLEtBQUssTUFBTSxLQUFLLElBQUksc0JBQXNCO0FBQzNELFVBQUksU0FBVSxNQUFLLFdBQVc7QUFDOUIsWUFBTSxXQUFXLEtBQUssTUFBTSxLQUFLLElBQUksc0JBQXNCO0FBQzNELFVBQUksU0FBVSxNQUFLLFdBQVc7QUFFOUIsV0FBSyxjQUFjLEtBQUssTUFBTSxPQUFPLGVBQWU7QUFDcEQsV0FBSyxjQUFjLEtBQUssTUFBTSxPQUFPLGVBQWU7QUFHcEQsV0FBSyxTQUFTLEtBQUssSUFBSSxXQUFXLEdBQUcsR0FBRyxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sUUFBUSxXQUFXLEVBQUUsVUFBVSxHQUFHLENBQUM7QUFDeEcsV0FBSyxPQUFPLFNBQVMsQ0FBQztBQUd0QixXQUFLLFVBQVUsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLENBQUM7QUFHN0MsV0FBSyxhQUFhLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxhQUFhLEVBQUUsVUFBVSxLQUFLLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFDcEYsV0FBSyxjQUFjLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxjQUFjLEVBQUUsVUFBVSxLQUFLLEdBQUcsRUFBRSxTQUFTLENBQUM7QUFHdEYsV0FBSyxZQUFZLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxDQUFDO0FBRy9DLFlBQU0sYUFBYSxLQUFLLGNBQWMsd0JBQXdCO0FBQzlELFdBQUssV0FBVyxLQUFLLElBQUksT0FBTyxHQUFHLEdBQUcsVUFBVSxFQUFFLFNBQVMsRUFBRTtBQUM3RCxXQUFLLGtCQUFrQixNQUFNO0FBRzdCLFdBQUssUUFBUSxLQUFLLElBQUksU0FBUyxFQUFFLFNBQVMsRUFBRTtBQUc1QyxZQUFNLGFBQXNEO0FBQUEsUUFDMUQsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsaUJBQWlCO0FBQUEsUUFDakIsU0FBUyxFQUFFLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxNQUN4QjtBQUNBLFdBQUssY0FBYyxLQUFLLElBQUksS0FBSyxHQUFHLEdBQUcsc0JBQXNCLFVBQVUsRUFBRSxVQUFVLEtBQUssQ0FBQyxFQUFFLFNBQVMsRUFBRTtBQUN0RyxXQUFLLGNBQWMsS0FBSyxJQUNyQixLQUFLLEdBQUcsR0FBRywyQkFBd0IsRUFBRSxHQUFHLFlBQVksT0FBTyxVQUFVLENBQUMsRUFDdEUsVUFBVSxLQUFLLENBQUMsRUFDaEIsU0FBUyxFQUFFO0FBQ2QsV0FBSyxlQUFlLEtBQUssSUFDdEIsS0FBSyxHQUFHLEdBQUcsbUJBQW1CLEVBQUUsR0FBRyxZQUFZLE9BQU8sVUFBVSxDQUFDLEVBQ2pFLFVBQVUsS0FBSyxDQUFDLEVBQ2hCLFNBQVMsRUFBRTtBQUVkLFdBQUssZ0JBQWdCLEtBQUssSUFDdkIsS0FBSyxHQUFHLEdBQUcsc0NBQXNDO0FBQUEsUUFDaEQsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsaUJBQWlCO0FBQUEsUUFDakIsU0FBUyxFQUFFLEdBQUcsSUFBSSxHQUFHLEVBQUU7QUFBQSxNQUN6QixDQUFDLEVBQ0EsVUFBVSxLQUFLLENBQUMsRUFDaEIsU0FBUyxFQUFFO0FBR2QsV0FBSyxRQUFRLENBQUM7QUFDZCxlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixhQUFLLE1BQU0sS0FBSztBQUFBLFVBQ2QsR0FBRyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQ25CLEdBQUcsS0FBSyxPQUFPLElBQUk7QUFBQSxVQUNuQixHQUFHLE1BQU0sS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixPQUFPLElBQUksS0FBSyxPQUFPLElBQUk7QUFBQSxVQUMzQixPQUFPLEtBQUssT0FBTyxJQUFJLEtBQUssS0FBSztBQUFBLFVBQ2pDLE9BQU8sSUFBSSxNQUFNLElBQUksV0FBVztBQUFBLFFBQ2xDLENBQUM7QUFBQSxNQUNIO0FBR0EsV0FBSyxZQUFZLEtBQUssTUFBTSxPQUFPLEtBQUssTUFBTSxNQUFNO0FBQ3BELFdBQUsscUJBQXFCLENBQUMsYUFBa0M7QUFDM0QsYUFBSyxZQUFZLFNBQVMsT0FBTyxTQUFTLE1BQU07QUFBQSxNQUNsRDtBQUNBLFdBQUssTUFBTSxHQUFHLFVBQVUsS0FBSyxrQkFBa0I7QUFDL0MsV0FBSyxPQUFPLEtBQUssWUFBWSxNQUFNO0FBQ2pDLFlBQUksS0FBSyxvQkFBb0I7QUFDM0IsZUFBSyxNQUFNLElBQUksVUFBVSxLQUFLLGtCQUFrQjtBQUFBLFFBQ2xEO0FBQ0EsYUFBSyxjQUFjO0FBQUEsTUFDckIsQ0FBQztBQUdELFdBQUssU0FBUyxHQUFHLEtBQUs7QUFDdEIsV0FBSyxHQUFHLFNBQVMsSUFBSTtBQUNyQixXQUFLLEdBQUcsVUFBVSxLQUFLLFlBQVksQ0FBQztBQUFBLElBQ3RDO0FBQUEsSUFFUSxrQkFBa0IsTUFBdUIsY0FBYyxLQUFXO0FBQ3hFLFdBQUssY0FBYztBQUNuQixVQUFJLFNBQVMsVUFBVSxLQUFLLGFBQWE7QUFDdkMsY0FBTSxTQUFTLEtBQUssU0FBUyxVQUFVLENBQUMsS0FBSyxJQUFJO0FBQ2pELGFBQUssU0FBUyxVQUFVLE9BQU8sQ0FBQyxHQUFHLE9BQU8sQ0FBQyxDQUFDO0FBQzVDLGFBQUssU0FBUyxLQUFLLGlCQUFpQixJQUFJO0FBQ3hDLGNBQU0sUUFBUSxLQUFLLFNBQVMsZ0JBQWdCO0FBQzVDLGNBQU0sU0FBUyxLQUFLLFNBQVMsaUJBQWlCO0FBQzlDLGNBQU0sUUFBUSxNQUFNLEtBQUs7QUFDekIsY0FBTSxPQUFPLGNBQUFBLFFBQU8sS0FBSyxNQUFPLGNBQWMsU0FBVSxTQUFTLFFBQVEsS0FBSyxHQUFHO0FBQ2pGLGFBQUssU0FBUyxNQUFNLFlBQVk7QUFBQSxNQUNsQyxXQUFXLEtBQUssYUFBYTtBQUMzQixjQUFNLFNBQVMsS0FBSyxTQUFTLFVBQVUsQ0FBQyxLQUFLLElBQUk7QUFDakQsYUFBSyxTQUFTLFVBQVUsT0FBTyxDQUFDLEdBQUcsT0FBTyxDQUFDLENBQUM7QUFDNUMsYUFBSyxTQUFTLEtBQUssaUJBQWlCLElBQUk7QUFDeEMsYUFBSyxTQUFTLE1BQU0sWUFBWTtBQUFBLE1BQ2xDLE9BQU87QUFDTCxhQUFLLFNBQVMsVUFBVSxLQUFLLElBQUk7QUFBQSxNQUNuQztBQUFBLElBQ0Y7QUFBQSxJQUVRLFlBQVksT0FBZSxRQUFzQjtBQUN2RCxXQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSztBQUNqQyxXQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssTUFBTTtBQUdsQyxXQUFLLE9BQU8sUUFBUSxLQUFLLFFBQVEsS0FBSyxNQUFNO0FBQzVDLFlBQU0sVUFBVSxLQUFLLElBQUksS0FBSyxTQUFTLE1BQU0sS0FBSyxTQUFTLE1BQU0sR0FBRztBQUNwRSxXQUFLLE9BQU8sYUFBYSxTQUFTLE9BQU87QUFHekMsWUFBTSxVQUFVLEtBQUssU0FBUztBQUM5QixZQUFNLFVBQVUsVUFBVSxLQUFLO0FBQy9CLFlBQU0sY0FBYyxVQUFVLEtBQUssU0FBUyxPQUFPLEtBQUssU0FBUztBQUNqRSxZQUFNLGdCQUFnQixVQUFVLGVBQWUsT0FBTyxVQUFVLElBQUk7QUFDcEUsV0FBSyxTQUFTO0FBR2QsWUFBTSxhQUFhLEtBQUssU0FBUztBQUNqQyxZQUFNLGNBQWMsY0FBYyxXQUFXO0FBQzdDLFdBQUssY0FBYyxjQUFBQSxRQUFPLEtBQUssTUFBTSxLQUFLLElBQUksYUFBYSxLQUFLLGFBQWEsR0FBRyxHQUFHLE1BQU0sSUFBSTtBQUU3RixZQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssU0FBUyxNQUFNLE1BQU0sS0FBSyxjQUFjLEVBQUU7QUFDeEUsV0FBSyxjQUFjO0FBQ25CLFdBQUssZUFBZSxLQUFLLFNBQVM7QUFNbEMsV0FBSyxVQUFVLEtBQUssU0FBUyxLQUFLLEtBQUs7QUFDdkMsV0FBSyxlQUFlLEtBQUssY0FBYyxNQUFNLEtBQUs7QUFDbEQsV0FBSyxhQUFhLEtBQUssZUFBZSxNQUFNLEtBQUs7QUFFakQsV0FBSyxXQUFXLFlBQVksS0FBSyxhQUFhLEtBQUssTUFBTSxFQUFFLFNBQVMsS0FBSyxXQUFXO0FBQ3BGLFdBQUssWUFBWSxZQUFZLEtBQUssY0FBYyxLQUFLLE1BQU0sRUFBRSxTQUFTLEtBQUssV0FBVztBQUd0RixXQUFLLGdCQUFnQixjQUFBQSxRQUFPLEtBQUssTUFBTSxLQUFLLGNBQWMsTUFBTSxNQUFNLElBQUk7QUFDMUUsV0FBSyxTQUFTLFNBQVMsS0FBSyxhQUFhO0FBRXpDLFdBQUssaUJBQWlCLEtBQUssY0FBYyxLQUFLLEtBQUs7QUFDbkQsV0FBSyxlQUFlLEtBQUssZUFBZSxLQUFLLEtBQUs7QUFFbEQsVUFBSSxLQUFLLFdBQVcsWUFBWTtBQUM5QixhQUFLLFNBQVMsWUFBWSxLQUFLLGdCQUFnQixLQUFLLFVBQVUsQ0FBQztBQUFBLE1BQ2pFO0FBRUEsWUFBTSxTQUFTLEtBQUssSUFBSSxVQUFVLElBQUksS0FBSyxTQUFTLE1BQU0sS0FBSyxXQUFXO0FBQzFFLFdBQUssWUFBWSxZQUFZLEtBQUssYUFBYSxNQUFNO0FBQ3JELFdBQUssWUFBWSxhQUFhLEtBQUssZUFBZSxLQUFLLGNBQWMsS0FBSyxNQUFNO0FBQ2hGLFdBQUssYUFBYSxZQUFZLEtBQUssY0FBYyxNQUFNO0FBQ3ZELFdBQUssY0FBYztBQUFBLFNBQ2hCLEtBQUssZUFBZSxLQUFLLGNBQWM7QUFBQSxRQUN4QyxLQUFLLFVBQVUsS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLFdBQVc7QUFBQSxNQUNuRDtBQUVBLFlBQU0sV0FBVyxVQUFVLFNBQVM7QUFDcEMsV0FBSyxZQUFZLFlBQVksUUFBUTtBQUNyQyxXQUFLLFlBQVksWUFBWSxRQUFRO0FBQ3JDLFdBQUssYUFBYSxZQUFZLFFBQVE7QUFDdEMsV0FBSyxjQUFjLFlBQVksVUFBVSxTQUFTLE1BQU07QUFFeEQsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRU8sWUFBa0I7QUFDdkIsVUFBSSxDQUFDLEtBQUssU0FBVTtBQUNwQixXQUFLLE1BQU0sa0JBQWtCO0FBQzdCLFdBQUssTUFBTSxLQUFLLE9BQU87QUFDdkIsV0FBSyxZQUFZO0FBQ2pCLFdBQUssUUFBUTtBQUNiLFdBQUssU0FBUztBQUNkLFdBQUssYUFBYTtBQUNsQixXQUFLLGlCQUFpQjtBQUN0QixXQUFLLFlBQVk7QUFDakIsV0FBSyxTQUFTO0FBQ2QsV0FBSyxTQUFTLEdBQUcsSUFBSTtBQUNyQixXQUFLLEdBQUcsVUFBVSxLQUFLLFlBQVksQ0FBQztBQUFBLElBQ3RDO0FBQUEsSUFFTyxpQkFBNkI7QUFDbEMsYUFBTyxhQUFhLEtBQUssSUFBSSxLQUFLLFdBQVcsYUFBYSxTQUFTLENBQUMsQ0FBQztBQUFBLElBQ3ZFO0FBQUEsSUFFUSxTQUFTLE9BQWUsVUFBeUI7QUFDdkQsV0FBSyxZQUFZO0FBQ2pCLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssZUFBZTtBQUNwQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLFlBQVk7QUFDakIsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxTQUFTLENBQUM7QUFFZixXQUFLLFNBQVMsWUFBWSxLQUFLLGdCQUFnQixLQUFLLFVBQVUsQ0FBQztBQUMvRCxXQUFLLGtCQUFrQixNQUFNO0FBRTdCLFlBQU0sT0FBTyxLQUFLLGVBQWU7QUFDakMsV0FBSyxjQUFjLElBQUk7QUFFdkIsVUFBSSxVQUFVO0FBQ1osYUFBSyxHQUFHLFdBQVcsSUFBSTtBQUN2QixhQUFLLEdBQUcsVUFBVSxLQUFLLFlBQVksQ0FBQztBQUFBLE1BQ3RDO0FBQUEsSUFDRjtBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLGlCQUFXLEtBQUssS0FBSyxVQUFVO0FBQzdCLFVBQUUsVUFBVSxRQUFRO0FBQUEsTUFDdEI7QUFDQSxXQUFLLFdBQVcsQ0FBQztBQUFBLElBQ25CO0FBQUEsSUFFUSxjQUFjLE1BQXdCO0FBQzVDLFdBQUssY0FBYztBQUNuQixZQUFNLFFBQVEsS0FBSyxZQUFZO0FBRS9CLFdBQUssWUFBWSxRQUFRLENBQUMsTUFBTSxNQUFNO0FBQ3BDLGNBQU0sUUFBUSxVQUFVLElBQUksTUFBTSxPQUFRLEtBQUssUUFBUSxLQUFNO0FBQzdELGNBQU0sVUFBVSxVQUFVLElBQUksTUFBTSxJQUFJLE1BQU0sSUFBSSxNQUFNO0FBRXhELGNBQU0sWUFBWSxLQUFLLElBQUksVUFBVSxHQUFHLENBQUMsRUFBRSxTQUFTLEVBQUU7QUFDdEQsY0FBTSxTQUFTLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxhQUFhLEVBQUUsVUFBVSxLQUFLLEdBQUc7QUFDckUsY0FBTSxhQUFhLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssY0FBYyxNQUFNLE1BQU0sSUFBSTtBQUN4RSxlQUFPLFNBQVMsVUFBVTtBQUUxQixjQUFNLFVBQVUsS0FBSyxJQUNsQixLQUFLLEdBQUcsS0FBSyxVQUFLLEtBQUssS0FBSyxJQUFJO0FBQUEsVUFDL0IsWUFBWTtBQUFBLFVBQ1osVUFBVTtBQUFBLFVBQ1YsT0FBTztBQUFBLFVBQ1AsT0FBTztBQUFBLFFBQ1QsQ0FBQyxFQUNBLFVBQVUsS0FBSyxHQUFHO0FBRXJCLGNBQU0sT0FBTztBQUNiLGNBQU0sT0FBTztBQUNiLGNBQU0sS0FBSyxRQUFRLFFBQVEsT0FBTztBQUNsQyxjQUFNLEtBQUssUUFBUSxTQUFTLE9BQU87QUFDbkMsY0FBTSxRQUFRLEtBQUssSUFBSSxTQUFTO0FBQ2hDLGNBQU0sVUFBVSxTQUFVLElBQUk7QUFDOUIsY0FBTSxVQUFVLEtBQUssVUFBVSxHQUFHO0FBQ2xDLGNBQU0sZ0JBQWdCLENBQUMsS0FBSyxHQUFHLE1BQU0sS0FBSyxHQUFHLElBQUksSUFBSSxDQUFDO0FBQ3RELGNBQU0sa0JBQWtCLENBQUMsS0FBSyxHQUFHLE1BQU0sS0FBSyxHQUFHLElBQUksSUFBSSxDQUFDO0FBRXhELGtCQUFVLElBQUksQ0FBQyxRQUFRLE9BQU8sT0FBTyxDQUFDO0FBRXRDLGNBQU0sT0FBTyxLQUFLLElBQUksSUFBSSxLQUFLLEVBQUU7QUFDakMsY0FBTSxPQUFPO0FBQ2Isa0JBQVU7QUFBQSxVQUNSLElBQUksY0FBQUEsUUFBTyxLQUFLLFVBQVUsQ0FBQyxPQUFPLEdBQUcsS0FBSyxNQUFNLElBQUk7QUFBQSxVQUNwRCxjQUFBQSxRQUFPLEtBQUssVUFBVTtBQUFBLFFBQ3hCO0FBQ0EsWUFBSSxVQUFVLE9BQU87QUFDbkIsb0JBQVUsTUFBTSxTQUFTO0FBQUEsUUFDM0I7QUFFQSxrQkFBVSxHQUFHLGVBQWUsTUFBTTtBQUNoQyxjQUFJLEtBQUssV0FBVyxXQUFXO0FBQzdCLGlCQUFLLFdBQVcsS0FBSyxFQUFFO0FBQUEsVUFDekI7QUFBQSxRQUNGLENBQUM7QUFFRCxhQUFLLFNBQVMsS0FBSztBQUFBLFVBQ2pCLElBQUksS0FBSztBQUFBLFVBQ1QsT0FBTyxLQUFLO0FBQUEsVUFDWjtBQUFBLFVBQ0E7QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFVBQ0EsWUFBWTtBQUFBLFVBQ1osYUFBYTtBQUFBLFVBQ2IsT0FBTyxJQUFJLE1BQU07QUFBQSxVQUNqQixPQUFPLE9BQU8sSUFBSTtBQUFBLFVBQ2xCLE9BQU87QUFBQSxRQUNULENBQUM7QUFBQSxNQUNILENBQUM7QUFFRCxXQUFLLGlCQUFpQjtBQUFBLElBQ3hCO0FBQUEsSUFFUSxtQkFBeUI7QUFDL0IsWUFBTSxRQUFRLEtBQUssSUFBSSxJQUFJLEtBQUssYUFBYSxLQUFLLFlBQVk7QUFDOUQsWUFBTSxhQUFhLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssY0FBYyxNQUFNLE1BQU0sSUFBSTtBQUV4RSxpQkFBVyxLQUFLLEtBQUssVUFBVTtBQUM3QixZQUFJLENBQUMsRUFBRSxNQUFPO0FBQ2QsVUFBRSxPQUFPLFNBQVMsVUFBVTtBQUM1QixjQUFNLEtBQUssS0FBSyxlQUFlLFFBQVEsRUFBRSxhQUFhLEtBQUssSUFBSSxLQUFLLFVBQVUsRUFBRSxRQUFRLE9BQU8sRUFBRSxLQUFLLElBQUk7QUFDMUcsY0FBTSxLQUFLLEtBQUssVUFBVSxFQUFFLGNBQWMsS0FBSyxJQUFJLEtBQUssVUFBVSxFQUFFLFFBQVEsRUFBRSxLQUFLLElBQUk7QUFDdkYsVUFBRSxVQUFVLFlBQVksSUFBSSxFQUFFO0FBQzlCLFVBQUUsT0FBTyxZQUFZLEtBQUssSUFBSSxLQUFLLFVBQVUsTUFBTSxFQUFFLEtBQUssSUFBSSxJQUFJO0FBQUEsTUFDcEU7QUFBQSxJQUNGO0FBQUEsSUFFTyxlQUFlLE9BQXFCO0FBQ3pDLFVBQUksS0FBSyxXQUFXLFVBQVc7QUFDL0IsWUFBTSxPQUFPLEtBQUssZUFBZTtBQUNqQyxVQUFJLFFBQVEsS0FBSyxTQUFTLEtBQUssVUFBVSxPQUFRO0FBQ2pELFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSyxNQUFNLEtBQUssU0FBUyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQ3pDLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssR0FBRyxVQUFVLEtBQUssWUFBWSxDQUFDO0FBQUEsSUFDdEM7QUFBQSxJQUVPLGdCQUFnQixJQUFrQjtBQUN2QyxVQUFJLEtBQUssV0FBVyxVQUFXO0FBQy9CLFlBQU0sT0FBTyxLQUFLLGVBQWU7QUFDakMsVUFBSSxDQUFDLEtBQUssV0FBVyxLQUFLLENBQUMsTUFBTSxFQUFFLE9BQU8sRUFBRSxFQUFHO0FBQy9DLFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSyxNQUFNLEtBQUssWUFBWSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQzVDLFdBQUssc0JBQXNCO0FBQzNCLFdBQUssR0FBRyxVQUFVLEtBQUssWUFBWSxDQUFDO0FBQUEsSUFDdEM7QUFBQSxJQUVPLFdBQVcsSUFBc0I7QUFDdEMsVUFBSSxLQUFLLFdBQVcsVUFBVyxRQUFPO0FBQ3RDLFlBQU0sU0FBUyxLQUNYLEtBQUssU0FBUyxLQUFLLENBQUMsTUFBTSxFQUFFLFNBQVMsRUFBRSxPQUFPLEVBQUUsSUFDaEQsS0FBSyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsS0FBSztBQUNyQyxVQUFJLENBQUMsT0FBUSxRQUFPO0FBRXBCLFdBQUssTUFBTSxrQkFBa0I7QUFDN0IsV0FBSyxNQUFNLEtBQUssT0FBTyxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQ3ZDLFdBQUssTUFBTSxLQUFLLFdBQVcsRUFBRSxRQUFRLEtBQUssQ0FBQztBQUUzQyxhQUFPLFFBQVE7QUFDZixXQUFLLFlBQVk7QUFDakIsV0FBSyxjQUFjLE9BQU8sVUFBVTtBQUNwQyxXQUFLLGNBQWMsT0FBTyxVQUFVO0FBQ3BDLFdBQUssWUFBWTtBQUdqQixlQUFTLElBQUksR0FBRyxJQUFJLElBQUksS0FBSztBQUMzQixjQUFNLE1BQU8sS0FBSyxLQUFLLElBQUksSUFBSyxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQ3JELGNBQU0sTUFBTSxLQUFLLEtBQUssT0FBTyxJQUFJO0FBQ2pDLGFBQUssT0FBTyxLQUFLO0FBQUEsVUFDZixHQUFHLE9BQU8sVUFBVTtBQUFBLFVBQ3BCLEdBQUcsT0FBTyxVQUFVO0FBQUEsVUFDcEIsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJO0FBQUEsVUFDcEIsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLE1BQU07QUFBQSxVQUMxQixLQUFLLEtBQUssT0FBTyxJQUFJLEtBQUs7QUFBQSxVQUMxQixPQUFPLEtBQUssT0FBTyxJQUFJLE9BQU87QUFBQSxVQUM5QixLQUFLLElBQUksS0FBSyxPQUFPLElBQUk7QUFBQSxVQUN6QixPQUFPLElBQUksTUFBTSxJQUFJLFdBQVc7QUFBQSxVQUNoQyxPQUFPO0FBQUEsUUFDVCxDQUFDO0FBQUEsTUFDSDtBQUVBLGFBQU8sVUFBVSxXQUFXLEtBQUs7QUFDakMsYUFBTyxVQUFVLG1CQUFtQjtBQUVwQyxXQUFLLGtCQUFrQjtBQUN2QixXQUFLLFNBQVM7QUFFZCxVQUFJLFVBQVUsU0FBUztBQUNyQixZQUFJO0FBQ0Ysb0JBQVUsUUFBUSxFQUFFO0FBQUEsUUFDdEIsUUFBUTtBQUFBLFFBRVI7QUFBQSxNQUNGO0FBRUEsWUFBTSxZQUFZLEtBQUssMEJBQTBCO0FBQ2pELFVBQUksY0FBYyxHQUFHO0FBQ25CLGFBQUssR0FBRztBQUFBLFVBQ047QUFBQSxVQUNBO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxNQUNGLE9BQU87QUFDTCxhQUFLLEdBQUc7QUFBQSxVQUNOO0FBQUEsVUFDQTtBQUFBLFVBQ0EsZ0JBQWdCLE9BQU8sS0FBSyxvQkFBb0IsU0FBUyxlQUFlLGNBQWMsSUFBSSxLQUFLLEdBQUc7QUFBQSxRQUNwRztBQUFBLE1BQ0Y7QUFFQSxXQUFLLEdBQUcsVUFBVSxLQUFLLFlBQVksQ0FBQztBQUNwQyxhQUFPO0FBQUEsSUFDVDtBQUFBLElBRU8sY0FBdUI7QUFDNUIsVUFBSSxLQUFLLFdBQVcsVUFBVyxRQUFPO0FBQ3RDLFVBQUksS0FBSyxxQkFBcUIsUUFBUSxLQUFLLHdCQUF3QixLQUFNLFFBQU87QUFFaEYsV0FBSyxNQUFNLGtCQUFrQjtBQUc3QixZQUFNLFdBQVcsS0FBSyxTQUFTLEtBQUssQ0FBQyxNQUFNLEVBQUUsS0FBSztBQUNsRCxVQUFJLFVBQVU7QUFDWixhQUFLLE1BQU0sS0FBSyxXQUFXLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFDM0MsYUFBSyxZQUFZO0FBQ2pCLGFBQUssY0FBYyxTQUFTLFVBQVU7QUFDdEMsYUFBSyxjQUFjLFNBQVMsVUFBVTtBQUN0QyxhQUFLLFlBQVk7QUFDakIsYUFBSyxRQUFRLEtBQUssTUFBTSxLQUFLLElBQUs7QUFDbEMsYUFBSyxHQUFHO0FBQUEsVUFDTjtBQUFBLFVBQ0E7QUFBQSxVQUNBLHdCQUF3QixTQUFTLEtBQUs7QUFBQSxRQUN4QztBQUNBLGVBQU87QUFBQSxNQUNUO0FBRUEsWUFBTSxPQUFPLEtBQUssZUFBZTtBQUNqQyxZQUFNLFlBQVksS0FBSyxXQUFXLEtBQUssQ0FBQyxNQUFNLEVBQUUsT0FBTyxLQUFLLG1CQUFtQjtBQUMvRSxZQUFNLGdCQUFnQixLQUFLLHFCQUFxQixLQUFLO0FBQ3JELFlBQU0saUJBQWlCLFFBQVEsV0FBVyxPQUFPO0FBRWpELFVBQUksaUJBQWlCLGdCQUFnQjtBQUVuQyxhQUFLLGVBQWU7QUFDcEIsYUFBSyxZQUFZO0FBQ2pCLGFBQUssVUFBVTtBQUNmLGFBQUssYUFBYSxLQUFLLElBQUksS0FBSyxZQUFZLEtBQUssTUFBTTtBQUN2RCxjQUFNLFFBQVEsTUFBTSxLQUFLLFNBQVM7QUFDbEMsYUFBSyxTQUFTO0FBRWQsYUFBSyxNQUFNLEtBQUssUUFBUSxFQUFFLFFBQVEsS0FBSyxDQUFDO0FBQ3hDLFlBQUksVUFBVSxTQUFTO0FBQ3JCLGNBQUk7QUFDRixzQkFBVSxRQUFRLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUFBLFVBQ2hDLFFBQVE7QUFBQSxVQUVSO0FBQUEsUUFDRjtBQUVBLGFBQUssU0FBUztBQUNkLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssa0JBQWtCLFFBQVEsR0FBRztBQUNsQyxhQUFLLEdBQUcsc0JBQXNCLElBQUk7QUFDbEMsYUFBSyxHQUFHO0FBQUEsVUFDTjtBQUFBLFVBQ0EsZ0JBQWdCLEtBQUs7QUFBQSxVQUNyQjtBQUFBLFFBQ0Y7QUFDQSxhQUFLLEdBQUcsVUFBVSxLQUFLLFlBQVksQ0FBQztBQUNwQyxlQUFPO0FBQUEsTUFDVDtBQUdBLFdBQUssc0JBQXNCLE1BQU0sZUFBZSxXQUFXLGtCQUFrQixFQUFFO0FBQy9FLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFUSxzQkFBc0IsTUFBa0IsZUFBd0IsZ0JBQThCO0FBQ3BHLFdBQUssYUFBYTtBQUNsQixXQUFLLFNBQVM7QUFDZCxXQUFLLGdCQUFnQjtBQUNyQixXQUFLLE1BQU0sS0FBSyxZQUFZLEVBQUUsUUFBUSxLQUFLLENBQUM7QUFDNUMsV0FBSyxRQUFRLEtBQUssTUFBTSxLQUFLLElBQUs7QUFFbEMsVUFBSSxVQUFVLFNBQVM7QUFDckIsWUFBSTtBQUNGLG9CQUFVLFFBQVEsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQUEsUUFDaEMsUUFBUTtBQUFBLFFBRVI7QUFBQSxNQUNGO0FBR0EsWUFBTSxRQUFRLEtBQUssYUFBYSxLQUFLO0FBQ3JDLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sS0FBSyxLQUFLLGVBQWdCLFFBQVEsSUFBSztBQUM3QyxhQUFLLE9BQU8sS0FBSztBQUFBLFVBQ2YsR0FBRztBQUFBLFVBQ0gsR0FBRyxLQUFLLFdBQVcsS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFVBQzFDLEtBQUssS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFVBQzVCLElBQUksTUFBTSxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzFCLE1BQU0sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFVBQzdCLE9BQU8sS0FBSyxPQUFPLElBQUksT0FBTztBQUFBLFVBQzlCLEtBQUssS0FBSyxLQUFLLE9BQU8sSUFBSTtBQUFBLFVBQzFCLE9BQU8sSUFBSSxNQUFNLElBQUksV0FBVztBQUFBLFVBQ2hDLE9BQU87QUFBQSxRQUNULENBQUM7QUFBQSxNQUNIO0FBR0EsV0FBSyxHQUFHLHNCQUFzQixLQUFLLG9CQUFvQjtBQUV2RCxVQUFJLENBQUMsaUJBQWlCLGdCQUFnQjtBQUNwQyxhQUFLLEdBQUc7QUFBQSxVQUNOO0FBQUEsVUFDQTtBQUFBLFVBQ0EsNkVBQTZFLEtBQUssdUJBQXVCLENBQUM7QUFBQSxRQUM1RztBQUNBLGFBQUssbUJBQW1CO0FBQ3hCLGFBQUssc0JBQXNCO0FBQUEsTUFDN0IsV0FBVyxDQUFDLGVBQWU7QUFDekIsYUFBSyxHQUFHO0FBQUEsVUFDTjtBQUFBLFVBQ0E7QUFBQSxVQUNBLHFCQUFxQixLQUFLLGlCQUFpQiwrQkFBK0IsS0FBSyx1QkFBdUIsQ0FBQztBQUFBLFFBQ3pHO0FBQ0EsYUFBSyxtQkFBbUI7QUFBQSxNQUMxQixPQUFPO0FBQ0wsYUFBSyxHQUFHLGFBQWEsU0FBUyxvQkFBb0IsY0FBYztBQUNoRSxhQUFLLHNCQUFzQjtBQUFBLE1BQzdCO0FBRUEsV0FBSyxHQUFHLFVBQVUsS0FBSyxZQUFZLENBQUM7QUFBQSxJQUN0QztBQUFBLElBRU8sNEJBQW9DO0FBQ3pDLGFBQU8sS0FBSyxTQUFTLE9BQU8sQ0FBQyxLQUFLLE1BQU0sT0FBTyxFQUFFLFFBQVEsSUFBSSxJQUFJLENBQUM7QUFBQSxJQUNwRTtBQUFBLElBRU8sY0FBaUM7QUFDdEMsYUFBTztBQUFBLFFBQ0wsUUFBUSxLQUFLO0FBQUEsUUFDYixXQUFXLEtBQUs7QUFBQSxRQUNoQixZQUFZLGFBQWE7QUFBQSxRQUN6QixPQUFPLEtBQUs7QUFBQSxRQUNaLE9BQU87QUFBQSxRQUNQLFFBQVEsS0FBSztBQUFBLFFBQ2IsWUFBWSxLQUFLO0FBQUEsUUFDakIsZ0JBQWdCLEtBQUs7QUFBQSxRQUNyQixtQkFBbUIsS0FBSywwQkFBMEI7QUFBQSxRQUNsRCxrQkFBa0IsS0FBSztBQUFBLFFBQ3ZCLHFCQUFxQixLQUFLO0FBQUEsUUFDMUIsY0FBYyxLQUFLO0FBQUEsUUFDbkIsV0FBVyxLQUFLO0FBQUEsUUFDaEIsUUFBUTtBQUFBLFVBQ04sR0FBRyxLQUFLLE1BQU0sS0FBSyxVQUFVLEtBQUssQ0FBQztBQUFBLFVBQ25DLEdBQUcsS0FBSyxNQUFNLEtBQUssVUFBVSxLQUFLLENBQUM7QUFBQSxRQUNyQztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFTyxRQUFRLElBQWtCO0FBQy9CLFlBQU0sU0FBUyxLQUFLLElBQUksS0FBSyxJQUFJLElBQUksQ0FBQyxHQUFHLElBQUk7QUFDN0MsV0FBSyxXQUFXO0FBR2hCLFlBQU0sZ0JBQWdCLEtBQUssV0FBVyxhQUFhLEtBQUs7QUFDeEQsV0FBSyxnQkFBZ0IsZ0JBQWdCO0FBQ3JDLFdBQUssT0FBTyxnQkFBZ0IsS0FBSztBQUdqQyxZQUFNLE9BQU8sS0FBSyxJQUFJLEtBQUssVUFBVSxJQUFJLElBQUk7QUFDN0MsWUFBTSxPQUFPLEtBQUssSUFBSSxLQUFLLFVBQVUsT0FBTyxHQUFHLElBQUk7QUFDbkQsV0FBSyxXQUFXLElBQUksS0FBSyxTQUFTO0FBQ2xDLFdBQUssWUFBWSxJQUFJLEtBQUssU0FBUztBQUduQyxVQUFJLEtBQUssWUFBWSxFQUFHLE1BQUssWUFBWSxLQUFLLElBQUksR0FBRyxLQUFLLFlBQVksU0FBUyxHQUFHO0FBQ2xGLFVBQUksS0FBSyxnQkFBZ0IsRUFBRyxNQUFLLGdCQUFnQixLQUFLLElBQUksR0FBRyxLQUFLLGdCQUFnQixTQUFTLEdBQUc7QUFDOUYsVUFBSSxLQUFLLFlBQVksRUFBRyxNQUFLLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxZQUFZLE1BQU07QUFDNUUsVUFBSSxLQUFLLGtCQUFrQixFQUFHLE1BQUssa0JBQWtCLEtBQUssSUFBSSxHQUFHLEtBQUssa0JBQWtCLFNBQVMsR0FBRztBQUdwRyxpQkFBVyxLQUFLLEtBQUssT0FBTztBQUMxQixVQUFFLEtBQUssRUFBRSxRQUFRO0FBQ2pCLFlBQUksRUFBRSxJQUFJLEtBQUs7QUFDYixZQUFFLElBQUksS0FBSyxTQUFTO0FBQ3BCLFlBQUUsSUFBSSxLQUFLLE9BQU8sS0FBSyxLQUFLLFNBQVM7QUFBQSxRQUN2QztBQUFBLE1BQ0Y7QUFHQSxlQUFTLElBQUksS0FBSyxPQUFPLFNBQVMsR0FBRyxLQUFLLEdBQUcsS0FBSztBQUNoRCxjQUFNLElBQUksS0FBSyxPQUFPLENBQUM7QUFDdkIsVUFBRSxLQUFLLEVBQUUsS0FBSztBQUNkLFVBQUUsS0FBSyxFQUFFLEtBQUs7QUFDZCxVQUFFLE1BQU0sTUFBTTtBQUNkLFVBQUUsT0FBTyxFQUFFLE9BQU87QUFDbEIsVUFBRSxTQUFTLFNBQVM7QUFDcEIsWUFBSSxFQUFFLFNBQVMsR0FBRztBQUNoQixlQUFLLE9BQU8sT0FBTyxHQUFHLENBQUM7QUFBQSxRQUN6QjtBQUFBLE1BQ0Y7QUFHQSxXQUFLLGlCQUFpQjtBQUN0QixZQUFNLGdCQUNKLEtBQUssV0FBVyxhQUFhLEtBQUssMEJBQTBCLElBQUksS0FBSyxLQUFLLFVBQVU7QUFDdEYsV0FBSyxjQUFjLFdBQVcsYUFBYTtBQUMzQyxVQUFJLGVBQWU7QUFDakIsYUFBSyxjQUFjLFNBQVMsT0FBTyxLQUFLLElBQUksS0FBSyxVQUFVLEdBQUcsSUFBSSxJQUFJO0FBQUEsTUFDeEU7QUFHQSxVQUFJLEtBQUssV0FBVyxZQUFZO0FBQzlCLGFBQUssb0JBQW9CLFNBQVM7QUFDbEMsY0FBTSxJQUFJLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssa0JBQWtCLEdBQUcsQ0FBQztBQUN2RCxjQUFNLFFBQVEsSUFBSSxNQUFNLElBQUksSUFBSSxJQUFJLElBQUksS0FBSyxJQUFJLEtBQUssSUFBSSxHQUFHLENBQUMsSUFBSTtBQUNsRSxhQUFLLFNBQVMsSUFBSSxjQUFBQSxRQUFPLEtBQUssT0FBTyxLQUFLLGdCQUFnQixLQUFLLGNBQWMsS0FBSztBQUNsRixhQUFLLFNBQVMsSUFBSSxLQUFLLFVBQVUsSUFBSSxjQUFBQSxRQUFPLEtBQUssT0FBTyxNQUFNLE1BQU0sS0FBSztBQUV6RSxZQUFJLEtBQUssb0JBQW9CLE1BQU07QUFDakMsY0FBSSxLQUFLLFlBQVksSUFBSSxhQUFhLFFBQVE7QUFDNUMsaUJBQUssa0JBQWtCO0FBQ3ZCLGlCQUFLLFNBQVM7QUFDZCxpQkFBSyxTQUFTLEtBQUssWUFBWSxHQUFHLElBQUk7QUFBQSxVQUN4QyxPQUFPO0FBQ0wsaUJBQUssU0FBUztBQUNkLGlCQUFLLGtCQUFrQixNQUFNO0FBQzdCLGlCQUFLLEdBQUcsVUFBVSxLQUFLLFlBQVksQ0FBQztBQUFBLFVBQ3RDO0FBQUEsUUFDRjtBQUFBLE1BQ0YsT0FBTztBQUNMLGFBQUssU0FBUyxJQUFJLEtBQUs7QUFDdkIsYUFBSyxTQUFTLElBQUksS0FBSyxVQUFVLElBQUk7QUFBQSxNQUN2QztBQUVBLFdBQUssZUFBZTtBQUNwQixXQUFLLG9CQUFvQixNQUFNLElBQUk7QUFDbkMsV0FBSyxZQUFZLElBQUk7QUFBQSxJQUN2QjtBQUFBLElBRU8sT0FBTyxPQUFlLE9BQXFCO0FBQ2hELFdBQUssUUFBUSxRQUFRLEdBQUk7QUFBQSxJQUMzQjtBQUFBLElBRVEsaUJBQXVCO0FBQzdCLFlBQU0sSUFBSSxLQUFLO0FBQ2YsUUFBRSxNQUFNO0FBR1IsWUFBTSxRQUFRLEtBQUssZUFBZSxLQUFLLGNBQWM7QUFDckQsUUFBRSxVQUFVLEdBQUcsU0FBVSxJQUFJO0FBQzdCLFFBQUUsYUFBYSxNQUFNLEtBQUssU0FBUyxLQUFLLElBQUksS0FBSyxLQUFLLGFBQWEsS0FBSyxnQkFBZ0IsSUFBSSxDQUFDO0FBQzdGLFFBQUUsVUFBVSxHQUFHLFVBQVUsR0FBSTtBQUM3QixRQUFFLGFBQWEsTUFBTSxLQUFLLFNBQVMsS0FBSyxJQUFJLEtBQUssS0FBSyxhQUFhLEtBQUssZ0JBQWdCLElBQUksQ0FBQztBQUc3RixpQkFBVyxLQUFLLEtBQUssT0FBTztBQUMxQixjQUFNLElBQUksT0FBTyxRQUFRLE1BQU0sTUFBTSxLQUFLLElBQUksS0FBSyxVQUFVLE1BQU0sRUFBRSxLQUFLO0FBQzFFLFVBQUUsVUFBVSxFQUFFLE9BQU8sQ0FBQztBQUN0QixVQUFFLFdBQVcsRUFBRSxHQUFHLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFBQSxNQUM1QjtBQUFBLElBQ0Y7QUFBQSxJQUVRLG9CQUFvQixNQUFjLE1BQW9CO0FBQzVELFlBQU0sSUFBSSxLQUFLO0FBQ2YsUUFBRSxNQUFNO0FBRVIsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxLQUFLLEtBQUs7QUFDaEIsWUFBTSxLQUFLLEtBQUssVUFBVTtBQUMxQixZQUFNLEtBQUssS0FBSyxVQUFVO0FBQzFCLFlBQU0sUUFBUSxLQUFLLE1BQU07QUFDekIsWUFBTSxRQUFRLEtBQUssTUFBTTtBQUN6QixZQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksS0FBSyxFQUFFO0FBQ2xDLFlBQU0sU0FBUyxLQUFLLElBQUksSUFBSSxLQUFLLEtBQUssV0FBVztBQUVqRCxZQUFNLGNBQWMsS0FBSyxxQkFBcUIsUUFBUSxLQUFLO0FBQzNELFlBQU0sY0FBYyxLQUFLLHdCQUF3QixRQUFRLEtBQUs7QUFDOUQsWUFBTSxTQUFTLEtBQUs7QUFHcEIsWUFBTSxhQUFhLEtBQUssZ0JBQWdCLElBQUksV0FBVztBQUN2RCxZQUFNLGFBQWEsU0FBUyxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssVUFBVSxDQUFDLElBQUk7QUFHdkUsUUFBRSxVQUFVLFNBQVMsTUFBTSxLQUFLLFlBQVksVUFBVTtBQUN0RCxRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8sSUFBSSxFQUFFO0FBQ2YsUUFBRSxPQUFPLElBQUksRUFBRTtBQUNmLFFBQUUsT0FBTyxJQUFJLEtBQUssTUFBTTtBQUN4QixRQUFFLE9BQU8sSUFBSSxLQUFLLE1BQU07QUFDeEIsUUFBRSxXQUFXO0FBR2IsWUFBTSxPQUFPO0FBQ2IsZUFBUyxJQUFJLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFDN0IsY0FBTSxLQUFLLElBQUk7QUFDZixjQUFNLE1BQU0sSUFBSSxLQUFLO0FBQ3JCLGNBQU0sS0FBSyxjQUFBQSxRQUFPLEtBQUssT0FBTyxJQUFJLElBQUksRUFBRTtBQUN4QyxjQUFNLEtBQUssY0FBQUEsUUFBTyxLQUFLLE9BQU8sSUFBSSxJQUFJLEVBQUU7QUFDeEMsY0FBTSxLQUFLLGNBQUFBLFFBQU8sS0FBSyxPQUFPLElBQUksSUFBSSxFQUFFO0FBQ3hDLGNBQU0sS0FBSyxjQUFBQSxRQUFPLEtBQUssT0FBTyxJQUFJLElBQUksRUFBRTtBQUV4QyxjQUFNLGFBQWEsSUFBSSxPQUFPO0FBQzlCLGNBQU0sTUFBTSxVQUFXLGNBQWM7QUFDckMsY0FBTSxNQUFNLEtBQUssZ0JBQWdCLElBQUksV0FBVyxTQUFTLFVBQVc7QUFDcEUsY0FBTSxRQUFRLE1BQU8sU0FBUyxPQUFPLE9BQVE7QUFFN0MsWUFBSSxRQUFRO0FBQ1YsWUFBRSxVQUFVLFNBQVUsT0FBTyxLQUFLLFlBQVksSUFBSTtBQUNsRCxZQUFFLFNBQVMsSUFBSSxLQUFLLElBQUksSUFBSSxFQUFFLEdBQUcsS0FBSyxJQUFJLE1BQU07QUFBQSxRQUNsRDtBQUVBLFVBQUUsVUFBVSxNQUFNLE1BQU0sS0FBSyxLQUFLLEtBQUs7QUFDdkMsVUFBRSxVQUFVO0FBQ1osVUFBRSxPQUFPLElBQUksRUFBRTtBQUNmLFVBQUUsT0FBTyxJQUFJLEtBQUssTUFBTTtBQUN4QixVQUFFLE9BQU8sSUFBSSxFQUFFO0FBQ2YsVUFBRSxPQUFPLElBQUksS0FBSyxNQUFNO0FBQ3hCLFVBQUUsT0FBTyxJQUFJLEVBQUU7QUFDZixVQUFFLE9BQU8sSUFBSSxLQUFLLE1BQU07QUFDeEIsVUFBRSxXQUFXO0FBQUEsTUFDZjtBQUdBLFVBQUksUUFBUTtBQUNWLFVBQUUsVUFBVSxHQUFHLFNBQVUsT0FBTyxLQUFLLFlBQVksSUFBSTtBQUNyRCxVQUFFLFVBQVU7QUFDWixVQUFFLE9BQU8sSUFBSSxFQUFFO0FBQ2YsVUFBRSxPQUFPLElBQUksRUFBRTtBQUNmLFVBQUUsV0FBVztBQUViLFVBQUUsVUFBVSxHQUFHLFVBQVUsSUFBSTtBQUM3QixVQUFFLFVBQVU7QUFDWixVQUFFLE9BQU8sSUFBSSxFQUFFO0FBQ2YsVUFBRSxPQUFPLElBQUksRUFBRTtBQUNmLFVBQUUsV0FBVztBQUFBLE1BQ2Y7QUFHQSxZQUFNLFFBQVEsS0FBSyxJQUFJLElBQUksUUFBUSxJQUFJO0FBQ3ZDLFlBQU0sUUFBUSxRQUFRO0FBQ3RCLFlBQU0sS0FBSyxTQUFTO0FBQ3BCLFlBQU0sUUFBUSxPQUFPO0FBRXJCLFlBQU0sZ0JBQ0osS0FBSyxnQkFBZ0IsSUFDakIsV0FDQSxTQUNBLFVBQ0EsY0FDQSxXQUNBO0FBRU4sUUFBRSxVQUFVLGVBQWUsU0FBUyxPQUFPLGNBQWMsT0FBTyxJQUFJO0FBQ3BFLFFBQUUsVUFBVSxlQUFlLFNBQVMsTUFBTSxLQUFLLGVBQWUsZUFBZSxTQUFTLE9BQU8sSUFBSTtBQUNqRyxRQUFFLFVBQVU7QUFDWixRQUFFLE9BQU8sT0FBTyxPQUFPLEtBQUs7QUFDNUIsUUFBRSxPQUFPLE9BQU8sT0FBTyxLQUFLO0FBQzVCLFFBQUUsT0FBTyxPQUFPLE9BQU8sUUFBUSxFQUFFO0FBQ2pDLFFBQUUsT0FBTyxPQUFPLE9BQU8sUUFBUSxFQUFFO0FBQ2pDLFFBQUUsVUFBVTtBQUNaLFFBQUUsU0FBUztBQUNYLFFBQUUsV0FBVztBQUdiLFVBQUksZUFBZSxRQUFRO0FBQ3pCLFVBQUUsVUFBVSxTQUFTLFdBQVcsVUFBVSxJQUFJO0FBQzlDLFVBQUUsV0FBVyxNQUFNLFFBQVEsS0FBSyxNQUFNLE1BQU0sS0FBSyxJQUFJLEtBQUssVUFBVSxDQUFDLElBQUksR0FBRztBQUFBLE1BQzlFO0FBR0EsUUFBRSxVQUFVLGNBQWMsVUFBVyxTQUFVLElBQUk7QUFDbkQsUUFBRSxXQUFXLElBQUksSUFBSSxHQUFHO0FBQ3hCLFFBQUUsVUFBVSxTQUFTLFVBQVcsU0FBVSxJQUFJO0FBQzlDLFFBQUUsV0FBVyxJQUFJLElBQUksR0FBRztBQUFBLElBQzFCO0FBQUEsSUFFUSxZQUFZLE1BQW9CO0FBQ3RDLFlBQU0sSUFBSSxLQUFLO0FBQ2YsUUFBRSxNQUFNO0FBR1IsVUFBSSxLQUFLLFlBQVksR0FBRztBQUN0QixjQUFNLFVBQVUsS0FBSyxTQUFTLElBQUksS0FBSyxLQUFLO0FBQzVDLGNBQU0sVUFBVSxLQUFLLFNBQVMsSUFBSSxLQUFLLEtBQUssZ0JBQWdCLE9BQU87QUFDbkUsY0FBTSxZQUFZLGNBQUFBLFFBQU8sS0FBSyxNQUFNLEtBQUssWUFBWSxNQUFNLEdBQUcsQ0FBQztBQUUvRCxVQUFFLFVBQVUsS0FBSyxXQUFXLEtBQUssV0FBVyxPQUFPLFNBQVM7QUFDNUQsVUFBRSxVQUFVO0FBQ1osVUFBRSxPQUFPLFNBQVMsT0FBTztBQUN6QixVQUFFLE9BQU8sS0FBSyxhQUFhLEtBQUssV0FBVztBQUMzQyxVQUFFLFdBQVc7QUFFYixVQUFFLFVBQVUsTUFBTSxXQUFXLFVBQVUsT0FBTyxTQUFTO0FBQ3ZELFVBQUUsVUFBVTtBQUNaLFVBQUUsT0FBTyxTQUFTLE9BQU87QUFDekIsVUFBRSxPQUFPLEtBQUssYUFBYSxLQUFLLFdBQVc7QUFDM0MsVUFBRSxXQUFXO0FBRWIsVUFBRSxVQUFVLEtBQUssV0FBVyxPQUFPLFNBQVM7QUFDNUMsVUFBRSxXQUFXLEtBQUssYUFBYSxLQUFLLGFBQWEsTUFBTSxNQUFNLFlBQVksSUFBSTtBQUFBLE1BQy9FO0FBR0EsaUJBQVcsS0FBSyxLQUFLLFFBQVE7QUFDM0IsVUFBRSxVQUFVLEdBQUcsRUFBRSxPQUFPLEtBQUssSUFBSSxHQUFHLEVBQUUsS0FBSyxDQUFDO0FBQzVDLGNBQU0sS0FBSyxLQUFLLElBQUksRUFBRSxHQUFHLElBQUksRUFBRSxNQUFNO0FBQ3JDLGNBQU0sS0FBSyxLQUFLLElBQUksRUFBRSxHQUFHLElBQUksRUFBRSxNQUFNO0FBQ3JDLFVBQUUsVUFBVTtBQUNaLFVBQUUsT0FBTyxFQUFFLElBQUksSUFBSSxFQUFFLElBQUksRUFBRTtBQUMzQixVQUFFLE9BQU8sRUFBRSxJQUFJLElBQUksRUFBRSxJQUFJLEVBQUU7QUFDM0IsVUFBRSxXQUFXO0FBQUEsTUFDZjtBQUdBLFVBQUksS0FBSyxrQkFBa0IsR0FBRztBQUM1QixVQUFFLFVBQVUsU0FBVSxLQUFLLGtCQUFrQixJQUFJO0FBQ2pELFVBQUUsU0FBUyxHQUFHLEdBQUcsS0FBSyxRQUFRLEtBQUssTUFBTTtBQUFBLE1BQzNDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBRXg3QkEsTUFBTSxpQkFBaUIsQ0FBQyxLQUFLLEtBQUssR0FBRztBQUU5QixNQUFNLGNBQU4sTUFBa0I7QUFBQSxJQUNmO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBRUE7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUVBLGNBQWlDO0FBQUEsSUFDakMsb0JBQW1DO0FBQUEsSUFDbkM7QUFBQSxJQUNBO0FBQUEsSUFFUixZQUFZLFdBQStCO0FBQ3pDLFdBQUssWUFBWTtBQUNqQixXQUFLLGtCQUFrQixPQUFPLFdBQVcsbUJBQW1CLEVBQUU7QUFFOUQsV0FBSyxTQUFTLFNBQVMsZUFBZSxTQUFTO0FBQy9DLFdBQUssYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUN2RCxXQUFLLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFDM0QsV0FBSyxpQkFBaUIsU0FBUyxlQUFlLGlCQUFpQjtBQUMvRCxXQUFLLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDbkQsV0FBSyxZQUFZLFNBQVMsZUFBZSxZQUFZO0FBQ3JELFdBQUssVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUNqRCxXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFFakQsV0FBSyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQ2pELFdBQUssZ0JBQWdCLFNBQVMsZUFBZSxpQkFBaUI7QUFDOUQsV0FBSyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ25ELFdBQUssWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUVyRCxXQUFLLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFDM0QsV0FBSyxnQkFBZ0IsU0FBUyxlQUFlLGdCQUFnQjtBQUM3RCxXQUFLLGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBRS9ELFdBQUssZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUMzRCxXQUFLLGVBQWUsU0FBUyxlQUFlLGVBQWU7QUFDM0QsV0FBSyxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBRTNELFdBQUssaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFDL0QsV0FBSyxjQUFjLFNBQVMsZUFBZSxjQUFjO0FBQ3pELFdBQUssZUFBZSxTQUFTLGVBQWUsZUFBZTtBQUUzRCxXQUFLLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFDckQsV0FBSyxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQ3ZELFdBQUssYUFBYSxTQUFTLGVBQWUsYUFBYTtBQUN2RCxXQUFLLGlCQUFpQixTQUFTLGVBQWUsaUJBQWlCO0FBRS9ELFdBQUssa0JBQWtCLFNBQVMsZUFBZSxtQkFBbUI7QUFDbEUsV0FBSyxtQkFBbUIsU0FBUyxlQUFlLG9CQUFvQjtBQUVwRSxVQUFJLEtBQUssaUJBQWlCO0FBQ3hCLGFBQUssZ0JBQWdCLGNBQWM7QUFDbkMsYUFBSyxpQkFBaUIsY0FBYztBQUFBLE1BQ3RDO0FBRUEsV0FBSyxTQUFTLFdBQVc7QUFDekIsV0FBSyxXQUFXO0FBQUEsSUFDbEI7QUFBQSxJQUVPLFNBQVMsT0FBc0I7QUFDcEMsV0FBSyxTQUFTLFdBQVcsQ0FBQztBQUFBLElBQzVCO0FBQUEsSUFFTyxhQUFhLE9BQXNCO0FBQ3hDLFdBQUssUUFBUSxjQUFjLFFBQVEsY0FBYztBQUFBLElBQ25EO0FBQUEsSUFFUSxhQUFtQjtBQUN6QixXQUFLLFNBQVMsaUJBQWlCLFNBQVMsTUFBTTtBQUM1QyxhQUFLLFVBQVUsUUFBUTtBQUFBLE1BQ3pCLENBQUM7QUFFRCxXQUFLLFVBQVUsaUJBQWlCLFNBQVMsTUFBTTtBQUM3QyxhQUFLLFVBQVUsU0FBUztBQUFBLE1BQzFCLENBQUM7QUFFRCxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTTtBQUMzQyxjQUFNLFFBQVEsS0FBSyxVQUFVLGFBQWE7QUFDMUMsYUFBSyxhQUFhLEtBQUs7QUFBQSxNQUN6QixDQUFDO0FBRUQsV0FBSyxRQUFRLGlCQUFpQixTQUFTLE1BQU07QUFDM0MsYUFBSyxVQUFVLGNBQWM7QUFBQSxNQUMvQixDQUFDO0FBR0QsYUFBTyxpQkFBaUIsV0FBVyxDQUFDLE1BQXFCO0FBQ3ZELFlBQUksRUFBRSxPQUFRO0FBQ2QsY0FBTSxNQUFNLEVBQUUsSUFBSSxZQUFZO0FBRTlCLFlBQUksQ0FBQyxLQUFLLGFBQWEsVUFBVSxTQUFTLFFBQVEsR0FBRztBQUNuRCxlQUFLLFFBQVEsV0FBVyxRQUFRLFFBQVEsQ0FBQyxLQUFLLFNBQVMsVUFBVTtBQUMvRCxjQUFFLGVBQWU7QUFDakIsaUJBQUssVUFBVSxRQUFRO0FBQUEsVUFDekI7QUFDQTtBQUFBLFFBQ0Y7QUFFQSxZQUFJLENBQUMsS0FBSyxlQUFlLFVBQVUsU0FBUyxRQUFRLEdBQUc7QUFDckQsY0FBSSxRQUFRLFdBQVcsUUFBUSxLQUFLO0FBQ2xDLGNBQUUsZUFBZTtBQUNqQixpQkFBSyxVQUFVLFNBQVM7QUFBQSxVQUMxQjtBQUNBO0FBQUEsUUFDRjtBQUVBLFlBQUksQ0FBQyxLQUFLLFlBQWE7QUFFdkIsWUFBSSxPQUFPLE9BQU8sT0FBTyxLQUFLO0FBQzVCLGdCQUFNLE1BQU0sU0FBUyxLQUFLLEVBQUUsSUFBSTtBQUNoQyxjQUFJLE1BQU0sS0FBSyxZQUFZLFVBQVUsUUFBUTtBQUMzQyxjQUFFLGVBQWU7QUFDakIsaUJBQUssVUFBVSxpQkFBaUIsR0FBRztBQUFBLFVBQ3JDO0FBQUEsUUFDRixXQUFXLFFBQVEsT0FBTyxRQUFRLE9BQU8sUUFBUSxLQUFLO0FBQ3BELGdCQUFNLE1BQU0sZUFBZSxRQUFRLElBQUksWUFBWSxDQUFDO0FBQ3BELGNBQUksT0FBTyxLQUFLLE1BQU0sS0FBSyxZQUFZLFdBQVcsUUFBUTtBQUN4RCxjQUFFLGVBQWU7QUFDakIsaUJBQUssVUFBVSxrQkFBa0IsS0FBSyxZQUFZLFdBQVcsR0FBRyxFQUFFLEVBQUU7QUFBQSxVQUN0RTtBQUFBLFFBQ0YsV0FBVyxRQUFRLFdBQVcsUUFBUSxLQUFLO0FBQ3pDLGNBQUksQ0FBQyxLQUFLLFFBQVEsVUFBVTtBQUMxQixjQUFFLGVBQWU7QUFDakIsaUJBQUssVUFBVSxjQUFjO0FBQUEsVUFDL0I7QUFBQSxRQUNGLFdBQVcsUUFBUSxLQUFLO0FBQ3RCLGdCQUFNLFFBQVEsS0FBSyxVQUFVLGFBQWE7QUFDMUMsZUFBSyxhQUFhLEtBQUs7QUFBQSxRQUN6QjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVPLFdBQVcsTUFBd0I7QUFDeEMsV0FBSyxjQUFjO0FBQ25CLFdBQUssb0JBQW9CO0FBQ3pCLFdBQUssY0FBYyxjQUFjLEdBQUcsS0FBSyxLQUFLLFNBQU0sS0FBSyxLQUFLO0FBQzlELFdBQUssZUFBZSxjQUFjLFNBQUksS0FBSyxjQUFjO0FBRXpELFdBQUssYUFBYSxZQUFZO0FBQzlCLFdBQUssVUFBVSxRQUFRLENBQUMsVUFBVSxRQUFRO0FBQ3hDLGNBQU0sTUFBTSxTQUFTLGNBQWMsUUFBUTtBQUMzQyxZQUFJLE9BQU87QUFDWCxZQUFJLFlBQVk7QUFDaEIsWUFBSSxRQUFRLGdCQUFnQixPQUFPLEdBQUc7QUFDdEMsWUFBSSxZQUFZLDRCQUE0QixNQUFNLENBQUMsZ0JBQWdCLFFBQVE7QUFDM0UsWUFBSSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxpQkFBaUIsR0FBRyxDQUFDO0FBQ3hFLGFBQUssYUFBYSxZQUFZLEdBQUc7QUFBQSxNQUNuQyxDQUFDO0FBRUQsV0FBSyxjQUFjLFlBQVk7QUFDL0IsV0FBSyxXQUFXLFFBQVEsQ0FBQyxLQUFLLFFBQVE7QUFDcEMsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLFFBQVEsY0FBYyxJQUFJO0FBQzlCLGNBQU0sV0FBVyxlQUFlLEdBQUcsS0FBSyxPQUFPLE1BQU0sQ0FBQztBQUN0RCxZQUFJLFlBQVksNEJBQTRCLFFBQVEsZ0JBQWdCLElBQUksSUFBSTtBQUM1RSxZQUFJLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxVQUFVLGtCQUFrQixJQUFJLEVBQUUsQ0FBQztBQUM1RSxhQUFLLGNBQWMsWUFBWSxHQUFHO0FBQUEsTUFDcEMsQ0FBQztBQUVELFdBQUssY0FBYztBQUFBLElBQ3JCO0FBQUEsSUFFTyxzQkFBc0IsT0FBNEI7QUFDdkQsV0FBSyxvQkFBb0I7QUFDekIsWUFBTSxVQUFVLEtBQUssYUFBYSxpQkFBb0MsYUFBYTtBQUNuRixjQUFRLFFBQVEsQ0FBQyxRQUFRO0FBQ3ZCLGNBQU0sTUFBTSxPQUFPLElBQUksUUFBUSxhQUFhO0FBQzVDLFlBQUksVUFBVSxPQUFPLGFBQWEsVUFBVSxRQUFRLFFBQVEsS0FBSztBQUFBLE1BQ25FLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxhQUFhLE1BQW9DLEtBQWEsU0FBdUI7QUFDMUYsV0FBSyxlQUFlLFlBQVksZ0JBQWdCLElBQUk7QUFDcEQsV0FBSyxZQUFZLGNBQWM7QUFDL0IsV0FBSyxhQUFhLGNBQWM7QUFBQSxJQUNsQztBQUFBLElBRU8sZ0JBQXNCO0FBQzNCLFdBQUssZUFBZSxZQUFZO0FBQ2hDLFdBQUssWUFBWSxjQUFjO0FBQy9CLFdBQUssYUFBYSxjQUFjO0FBQUEsSUFDbEM7QUFBQSxJQUVPLFVBQVUsT0FBZ0M7QUFDL0MsWUFBTSxVQUFVLE1BQU0sV0FBVztBQUNqQyxZQUFNLFlBQVksTUFBTSxXQUFXO0FBQ25DLFlBQU0sWUFBWSxNQUFNLFdBQVcsYUFBYSxNQUFNLFdBQVc7QUFFakUsV0FBSyxhQUFhLFVBQVUsT0FBTyxVQUFVLENBQUMsT0FBTztBQUNyRCxXQUFLLGVBQWUsVUFBVSxPQUFPLFVBQVUsQ0FBQyxTQUFTO0FBQ3pELFdBQUssT0FBTyxVQUFVLE9BQU8sVUFBVSxDQUFDLFNBQVM7QUFDakQsV0FBSyxXQUFXLFVBQVUsT0FBTyxVQUFVLENBQUMsU0FBUztBQUVyRCxXQUFLLFFBQVEsY0FBYyxHQUFHLEtBQUssSUFBSSxNQUFNLFlBQVksR0FBRyxNQUFNLFVBQVUsQ0FBQyxNQUFNLE1BQU0sVUFBVTtBQUNuRyxXQUFLLFNBQVMsY0FBYyxPQUFPLE1BQU0sS0FBSztBQUM5QyxXQUFLLFVBQVUsY0FBYyxPQUFPLE1BQU0sTUFBTTtBQUdoRCxZQUFNLFFBQVEsS0FBSyxhQUFhLGlCQUFvQyxhQUFhO0FBQ2pGLFlBQU0sUUFBUSxDQUFDLFFBQVE7QUFDckIsY0FBTSxNQUFNLE9BQU8sSUFBSSxRQUFRLGFBQWE7QUFDNUMsWUFBSSxVQUFVLE9BQU8sWUFBWSxNQUFNLHFCQUFxQixHQUFHO0FBQy9ELFlBQUksVUFBVSxPQUFPLGFBQWEsS0FBSyxzQkFBc0IsUUFBUSxRQUFRLEtBQUssaUJBQWlCO0FBQ25HLFlBQUksV0FBVyxNQUFNLFdBQVc7QUFBQSxNQUNsQyxDQUFDO0FBRUQsWUFBTSxRQUFRLEtBQUssY0FBYyxpQkFBb0MsYUFBYTtBQUNsRixZQUFNLFFBQVEsQ0FBQyxRQUFRO0FBQ3JCLFlBQUksVUFBVSxPQUFPLFlBQVksSUFBSSxRQUFRLGdCQUFnQixNQUFNLG1CQUFtQjtBQUN0RixZQUFJLFdBQVcsTUFBTSxXQUFXO0FBQUEsTUFDbEMsQ0FBQztBQUVELFlBQU0sY0FBYyxNQUFNLHFCQUFxQjtBQUMvQyxZQUFNLGNBQWMsTUFBTSx3QkFBd0I7QUFDbEQsWUFBTSxnQkFBZ0IsTUFBTSxzQkFBc0I7QUFFbEQsV0FBSyxhQUFhLFlBQVksZUFBZSxjQUFjLFVBQVUsRUFBRTtBQUN2RSxXQUFLLGFBQWEsY0FBYyxjQUM1QixjQUFjLE1BQU0sb0JBQW9CLEtBQUssQ0FBQyxLQUM5QztBQUVKLFdBQUssYUFBYSxZQUFZLGVBQWUsY0FBYyxVQUFVLEVBQUU7QUFDdkUsV0FBSyxhQUFhLGNBQWMsY0FBYyxpQkFBaUI7QUFFL0QsV0FBSyxhQUFhLFlBQVksZUFBZSxnQkFBZ0IsVUFBVSxPQUFPO0FBQzlFLFdBQUssYUFBYSxjQUFjLGdCQUM1QixlQUNBLGlCQUFpQixNQUFNLGlCQUFpQjtBQUU1QyxXQUFLLFFBQVEsV0FBVyxFQUFFLGVBQWUsZ0JBQWdCLE1BQU0sV0FBVztBQUMxRSxVQUFJLE1BQU0sV0FBVyxZQUFZO0FBQy9CLGFBQUssUUFBUSxjQUFjO0FBQUEsTUFDN0IsV0FBVyxDQUFDLGlCQUFpQixlQUFlLGFBQWE7QUFDdkQsYUFBSyxRQUFRLGNBQWM7QUFBQSxNQUM3QixPQUFPO0FBQ0wsYUFBSyxRQUFRLGNBQWMsS0FBSyxrQkFBa0IsZ0JBQWdCO0FBQUEsTUFDcEU7QUFFQSxVQUFJLFdBQVc7QUFDYixhQUFLLFVBQVUsY0FBYyxPQUFPLE1BQU0sS0FBSztBQUMvQyxhQUFLLFdBQVcsY0FBYyxPQUFPLE1BQU0sVUFBVTtBQUNyRCxhQUFLLFdBQVcsY0FBYyxPQUFPLE1BQU0sY0FBYztBQUN6RCxhQUFLLGVBQWUsY0FDbEIsTUFBTSxjQUFjLElBQ2hCLHNHQUNBLE9BQU8sTUFBTSxVQUFVLDhDQUE4QyxNQUFNLFNBQVMsbUJBQW1CLE1BQU0sY0FBYyxJQUFJLEtBQUssR0FBRztBQUFBLE1BQy9JO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBTjdSQSxXQUFTLCtCQUErQixNQUF5QjtBQUMvRCxVQUFNLFFBQVMsS0FBSyxVQUNoQjtBQUNKLFVBQU0sWUFBWSxPQUFPLFVBQVUscUJBQXFCO0FBQ3hELFVBQU0sV0FBVyxPQUFPLFVBQVUsb0JBQW9CO0FBQ3RELFFBQUksQ0FBQyxhQUFhLENBQUMsWUFBWSxTQUFTLGlCQUFrQjtBQUMxRCxhQUFTLG1CQUFtQjtBQUM1QixVQUFNLFVBQVUsU0FBUztBQUN6QixhQUFTLE1BQU0sU0FBcUIsS0FBVSxJQUFTLElBQVM7QUFDOUQsY0FBUSxLQUFLLE1BQU0sS0FBSyxJQUFJLEVBQUU7QUFDOUIsWUFBTSxJQUFJLEtBQUs7QUFDZixZQUFNLFFBQVEsR0FBRyxRQUFRO0FBQ3pCLFlBQU0sV0FDSixDQUFDLEdBQUcsYUFDSixPQUFPLFVBQVUsZUFBQUMsUUFBTyxTQUFTLFNBQVMsVUFDMUMsT0FBTyxVQUFVLGVBQUFBLFFBQU8sU0FBUyxTQUFTLFVBQzFDLEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTyxLQUNULEVBQUUsT0FBTztBQUNYLGdCQUFVLGVBQWUsWUFBWSxDQUFDO0FBQ3RDLFVBQUksVUFBVTtBQUNaLGNBQU0sSUFBSSxLQUFLLFNBQVM7QUFDeEIsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFDZCxVQUFFLENBQUMsSUFBSSxJQUFJLEVBQUUsQ0FBQztBQUNkLFVBQUUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBQ2QsVUFBRSxDQUFDLElBQUksSUFBSSxFQUFFLENBQUM7QUFBQSxNQUNoQjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsT0FBc0I7QUFDbkMsUUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsVUFBSTtBQUNGLGNBQU0sU0FBUyxNQUFNO0FBQUEsTUFDdkIsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksVUFBVTtBQUM1QixVQUFNLFFBQVEsSUFBSSxZQUFZO0FBRTlCLFVBQU0sS0FBSyxJQUFJLFlBQVk7QUFBQSxNQUN6QixTQUFTLE1BQU0sTUFBTSxVQUFVO0FBQUEsTUFDL0IsVUFBVSxNQUFNLE1BQU0sVUFBVTtBQUFBLE1BQ2hDLGtCQUFrQixDQUFDLFFBQVEsTUFBTSxlQUFlLEdBQUc7QUFBQSxNQUNuRCxtQkFBbUIsQ0FBQyxPQUFPLE1BQU0sZ0JBQWdCLEVBQUU7QUFBQSxNQUNuRCxlQUFlLE1BQU0sTUFBTSxZQUFZO0FBQUEsTUFDdkMsY0FBYyxNQUFNLE1BQU0sV0FBVztBQUFBLElBQ3ZDLENBQUM7QUFDRCxPQUFHLGFBQWEsTUFBTSxRQUFRLENBQUM7QUFDL0IsVUFBTSxVQUFVLE9BQU8sRUFBRTtBQUV6QixVQUFNLE9BQU8sSUFBSSxlQUFBQSxRQUFPLEtBQUs7QUFBQSxNQUMzQixNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLE9BQU8sT0FBTztBQUFBLE1BQ2QsUUFBUSxPQUFPO0FBQUEsTUFDZixpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLFlBQVksZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNOLFdBQVc7QUFBQSxRQUNYLGNBQWM7QUFBQSxNQUNoQjtBQUFBLE1BQ0EsV0FBVztBQUFBLFFBQ1QsVUFBVSxDQUFDLE1BQU07QUFDZix5Q0FBK0IsQ0FBQztBQUNoQyxnQkFBTSxTQUFTLEVBQUU7QUFDakIsY0FBSSxRQUFRO0FBQ1YsbUJBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsZ0JBQUUsZUFBZTtBQUFBLFlBQ25CLENBQUM7QUFBQSxVQUNIO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBRUQsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxZQUFZO0FBQUEsTUFDM0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssS0FBSyxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3ZELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixnQkFBTSxRQUFRLEVBQUU7QUFBQSxRQUNsQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxhQUFhO0FBQUEsTUFDaEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxhQUFhO0FBQUEsTUFDakM7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLFVBQVU7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsZUFBZSxPQUFlO0FBQzVCLGNBQU0sZUFBZSxLQUFLO0FBQUEsTUFDNUI7QUFBQSxNQUNBLGdCQUFnQixJQUFZO0FBQzFCLGNBQU0sZ0JBQWdCLEVBQUU7QUFBQSxNQUMxQjtBQUFBLE1BQ0EsV0FBVyxJQUFhO0FBQ3RCLGVBQU8sTUFBTSxXQUFXLEVBQUU7QUFBQSxNQUM1QjtBQUFBLE1BQ0EsY0FBYztBQUNaLGVBQU8sTUFBTSxZQUFZO0FBQUEsTUFDM0I7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQUEsRUFDaEI7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
