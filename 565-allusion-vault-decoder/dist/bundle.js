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
    paper: "assets/audio/paper_rustle.wav",
    linkHum: "assets/audio/link_hum.wav",
    linkSnap: "assets/audio/link_snap.wav",
    error: "assets/audio/typewriter_err.wav",
    stamp: "assets/audio/stamp_slam.wav",
    flashlight: "assets/audio/flashlight_click.wav",
    decode: "assets/audio/decode_correct.wav",
    press: "assets/audio/press_chime.wav"
  };
  var VaultAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.78,
        muteStorageKey: "allusion_vault_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.preload().then(() => {
          if (!this.manager.isMuted()) {
            this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        });
      }
    }
    playPaper() {
      this.manager.playSfx("paper", { volume: 0.7, jitter: 0.08 });
    }
    playLinkHum() {
      this.manager.playSfx("linkHum", { volume: 0.65, jitter: 0.06 });
    }
    playLinkSnap() {
      this.manager.playSfx("linkSnap", { volume: 0.85, jitter: 0.04 });
    }
    playError() {
      this.manager.playSfx("error", { volume: 0.9, jitter: 0.03 });
    }
    playStamp() {
      this.manager.playSfx("stamp", { volume: 0.95, jitter: 0.02 });
    }
    playFlashlight() {
      this.manager.playSfx("flashlight", { volume: 0.8, jitter: 0.04 });
    }
    playDecode() {
      this.manager.playSfx("decode", { volume: 0.85 });
    }
    playPress() {
      this.manager.playSfx("press", { volume: 0.85 });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && this.bgmStarted) {
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/data/cases.ts
  var ORIGINS = {
    trojan_horse: {
      id: "trojan_horse",
      title: "The Trojan Horse",
      era: "Ancient Greek Myth",
      category: "Mythology",
      medallionPath: "assets/sprites/medallion_trojan_horse.png",
      summary: "A giant hollow wooden horse left as a peace gift that secretly hid soldiers inside to infiltrate Troy.",
      accentColor: "#38e8d6"
    },
    icarus: {
      id: "icarus",
      title: "Wings of Icarus",
      era: "Ancient Greek Myth",
      category: "Mythology",
      medallionPath: "assets/sprites/medallion_icarus.png",
      summary: "Ignoring warnings, Icarus flew too close to the sun; his wax-bound wings melted and he plunged into the sea.",
      accentColor: "#ffbe3b"
    },
    pandora: {
      id: "pandora",
      title: "Pandora's Box",
      era: "Ancient Greek Myth",
      category: "Mythology",
      medallionPath: "assets/sprites/medallion_pandora.png",
      summary: "Opening a forbidden jar out of curiosity unleashed a storm of unforeseen troubles that could never be recaptured.",
      accentColor: "#9b7bff"
    },
    achilles: {
      id: "achilles",
      title: "Achilles' Heel",
      era: "Ancient Greek Myth",
      category: "Mythology",
      medallionPath: "assets/sprites/medallion_achilles.png",
      summary: "An otherwise invincible warrior had one single unprotected spot on his heel\u2014his fatal vulnerability.",
      accentColor: "#ff5e6c"
    },
    midas: {
      id: "midas",
      title: "The Midas Touch",
      era: "Ancient Greek Myth",
      category: "Mythology",
      medallionPath: "assets/sprites/medallion_midas.png",
      summary: "King Midas was granted a wish that everything he touched turned into gleaming gold\u2014instant, effortless fortune.",
      accentColor: "#4be38a"
    },
    rubicon: {
      id: "rubicon",
      title: "Crossing the Rubicon",
      era: "Ancient Roman History",
      category: "History",
      medallionPath: "assets/sprites/medallion_rubicon.png",
      summary: "Marching a Roman legion across the forbidden Rubicon River committed the army to an irreversible point of no return.",
      accentColor: "#48b8ff"
    },
    sisyphus: {
      id: "sisyphus",
      title: "Sisyphus's Boulder",
      era: "Ancient Greek Myth",
      category: "Mythology",
      medallionPath: "assets/sprites/medallion_sisyphus.png",
      summary: "Condemned to push a heavy boulder uphill forever only to watch it roll back down\u2014an endless, futile task.",
      accentColor: "#ff8a4c"
    },
    hercules: {
      id: "hercules",
      title: "Herculean Task",
      era: "Ancient Greek Myth",
      category: "Mythology",
      medallionPath: "assets/sprites/medallion_hercules.png",
      summary: "Twelve legendary labors demanding extraordinary strength, courage, and endurance against impossible odds.",
      accentColor: "#f5c242"
    }
  };
  var CASES = [
    {
      id: "case-01",
      caseNumber: "CASE #01",
      sectionTag: "TECH & CAMPUS DESK",
      headline: 'POPULAR "FREE" STUDY APP CAUGHT HARVESTING STUDENT DATA',
      byline: "By M. Alvarez  \u2022  Metro Chronicle",
      passageTemplate: "Cybersecurity analysts warned middle schools today that the viral homework helper is actually {{a1}}, disguising hidden ad-trackers inside a cheerful study timer.",
      allusions: [
        {
          id: "a1",
          phrase: "a Trojan horse app",
          originId: "trojan_horse",
          color: "#38e8d6",
          flashlightClue: "Look for a classic myth about a friendly-looking gift hiding a secret threat inside.",
          choices: [
            {
              id: "c1",
              tone: "Warning",
              text: "The app looks helpful on the outside but conceals a harmful threat within.",
              isCorrect: true,
              explanation: "Like the wooden horse at Troy, the free timer masks hidden data-harvesting code."
            },
            {
              id: "c2",
              tone: "Praise",
              text: "The app is built with sturdy, classic engineering that never crashes.",
              isCorrect: false,
              explanation: "A Trojan horse signals deception, not reliable craftsmanship."
            },
            {
              id: "c3",
              tone: "Warning",
              text: "The app runs too slowly on older classroom tablets.",
              isCorrect: false,
              explanation: "The allusion warns about hidden danger, not slow hardware speed."
            }
          ]
        }
      ],
      drawerOriginIds: ["trojan_horse", "icarus", "midas", "sisyphus"],
      newsFlashHeadline: 'SCHOOLS BAN "TROJAN HORSE" STUDY APP AFTER ARCHIVE AUDIT',
      newsFlashSubhead: "District IT locks down disguised trackers across 42 campuses.",
      deeperInsight: 'Modern tech reporting uses "Trojan horse" to warn readers that an inviting free download hides malicious code.'
    },
    {
      id: "case-02",
      caseNumber: "CASE #02",
      sectionTag: "BUSINESS & INNOVATION",
      headline: "JETPACK DELIVERY FIRM COLLAPSES WEEKS AFTER RECORD FUNDING",
      byline: "By D. Okafor  \u2022  Daily Ledger",
      passageTemplate: "Investors called AeroDash {{a1}} after its founders ignored safety reviews and burned through billions trying to launch nationwide overnight.",
      allusions: [
        {
          id: "a1",
          phrase: "an Icarus startup",
          originId: "icarus",
          color: "#ffbe3b",
          flashlightClue: "Search the archive for a myth about reckless ambition soaring too high before crashing.",
          choices: [
            {
              id: "c1",
              tone: "Praise",
              text: "The company invented a historic breakthrough in personal flight.",
              isCorrect: false,
              explanation: "Icarus is a cautionary tale about hubris, not a praise of invention."
            },
            {
              id: "c2",
              tone: "Warning",
              text: "Reckless overconfidence and pushing too far caused the company to fail.",
              isCorrect: true,
              explanation: "Just as Icarus ignored warnings and flew too close to the sun, AeroDash overreached."
            },
            {
              id: "c3",
              tone: "Consequence",
              text: "Summer heat waves damaged the plastic frames of the jetpacks.",
              isCorrect: false,
              explanation: "The melting wings are figurative\u2014representing overreach, not weather."
            }
          ]
        }
      ],
      drawerOriginIds: ["achilles", "icarus", "rubicon", "hercules"],
      newsFlashHeadline: 'RECKLESS "ICARUS" JETPACK FIRM GROUNDS ENTIRE FLEET',
      newsFlashSubhead: "Investors cite overconfidence after skipped safety trials.",
      deeperInsight: 'Calling a venture "an Icarus startup" warns that ignoring limits in pursuit of rapid glory leads to a sharp fall.'
    },
    {
      id: "case-03",
      caseNumber: "CASE #03",
      sectionTag: "CITY TRANSIT WATCH",
      headline: "SOLAR SUBWAY PASSES EVERY STORM TEST\u2014EXCEPT ONE TINY BUG",
      byline: "By S. Lin  \u2022  Civic Wire",
      passageTemplate: "Engineers praised the new transit line\u2019s flood-proof tunnels, yet a single unpatched ticket-gate sensor proved to be {{a1}} during morning rush hour.",
      allusions: [
        {
          id: "a1",
          phrase: "their Achilles' heel",
          originId: "achilles",
          color: "#ff5e6c",
          flashlightClue: "Find the origin card about one small vulnerability on an otherwise unbeatable hero.",
          choices: [
            {
              id: "c1",
              tone: "Warning",
              text: "One tiny hidden flaw can bring down an otherwise strong system.",
              isCorrect: true,
              explanation: "Despite armored tunnels, a single unpatched sensor halted the entire subway."
            },
            {
              id: "c2",
              tone: "Praise",
              text: "The solar trains accelerate faster than any rival rail network.",
              isCorrect: false,
              explanation: "Achilles' heel highlights a weakness, not speed."
            },
            {
              id: "c3",
              tone: "Consequence",
              text: "Commuters tripped on uneven tiles near the station escalator.",
              isCorrect: false,
              explanation: "The phrase is metaphorical for a system weakness, not a literal foot injury."
            }
          ]
        }
      ],
      drawerOriginIds: ["pandora", "trojan_horse", "achilles", "midas"],
      newsFlashHeadline: `METRO PATCHES SENSOR\u2014SEALING ITS "ACHILLES' HEEL"`,
      newsFlashSubhead: "Rush-hour gates reopen after overnight software fix.",
      deeperInsight: `Journalists use "Achilles' heel" to spotlight the one overlooked weakness inside a powerful plan or machine.`
    },
    {
      id: "case-04",
      caseNumber: "CASE #04",
      sectionTag: "GLOBAL MEDIA BRIEF",
      headline: "AI VOICE-CLONING TOOL SPARKS WORLDWIDE COPYRIGHT STORM",
      byline: "By R. Castellano  \u2022  World Desk",
      passageTemplate: "Critics argue that releasing the unchecked voice-cloner has {{a1}}, unleashing waves of fake calls; now that millions have downloaded it, the industry has {{a2}}.",
      allusions: [
        {
          id: "a1",
          phrase: "opened Pandora's box",
          originId: "pandora",
          color: "#9b7bff",
          flashlightClue: "Look for a forbidden Greek vessel that unleashed uncontrollable troubles once opened.",
          choices: [
            {
              id: "c1",
              tone: "Warning",
              text: "One reckless release unleashed a flood of unpredictable, hard-to-contain problems.",
              isCorrect: true,
              explanation: "Like Pandora\u2019s jar, releasing the tool triggered widespread scams that cannot be put back."
            },
            {
              id: "c2",
              tone: "Praise",
              text: "The developers delivered a box full of exciting creative surprises.",
              isCorrect: false,
              explanation: "Pandora's box implies unforeseen trouble rather than a welcome gift."
            },
            {
              id: "c3",
              tone: "Consequence",
              text: "The software was shipped inside antique decorative packaging.",
              isCorrect: false,
              explanation: "The allusion is figurative for unleashing consequences, not literal packaging."
            }
          ]
        },
        {
          id: "a2",
          phrase: "crossed the Rubicon",
          originId: "rubicon",
          color: "#48b8ff",
          flashlightClue: "Look for an ancient Roman history card about passing an irreversible river boundary.",
          choices: [
            {
              id: "c1",
              tone: "Praise",
              text: "The company expanded its offices into southern Italy.",
              isCorrect: false,
              explanation: "Crossing the Rubicon is a metaphor for commitment, not geography."
            },
            {
              id: "c2",
              tone: "Consequence",
              text: "The industry has passed a point of no return that cannot simply be undone.",
              isCorrect: true,
              explanation: "Once millions downloaded the code, there was no way to roll back the decision."
            },
            {
              id: "c3",
              tone: "Warning",
              text: "Engineers built a temporary bridge between two audio apps.",
              isCorrect: false,
              explanation: "It signifies an irreversible turning point, not a technical bridge."
            }
          ]
        }
      ],
      drawerOriginIds: ["pandora", "rubicon", "icarus", "sisyphus"],
      newsFlashHeadline: `REGULATORS FACE "PANDORA'S BOX" AS VOICE TECH CROSSES RUBICON`,
      newsFlashSubhead: "Global summits convene on watermarking after irreversible rollout.",
      deeperInsight: `Pairing "Pandora's box" with "crossed the Rubicon" layers two ideas: unleashed chaos AND no turning back.`
    },
    {
      id: "case-05",
      caseNumber: "CASE #05",
      sectionTag: "LOCAL CULTURE & PARKS",
      headline: "TEEN BAKER\u2019S POP-UP CAFES SELL OUT DAILY\u2014AS PARK CREWS STRUGGLE",
      byline: "By T. Brooks  \u2022  Neighborhood Gazette",
      passageTemplate: "Every pastry shop Maya opens sells out before noon, proving she has {{a1}} for flavor\u2014though sweeping up the endless river of napkin litter outside has become {{a2}} for park staff.",
      allusions: [
        {
          id: "a1",
          phrase: "a Midas touch",
          originId: "midas",
          color: "#4be38a",
          flashlightClue: "Find the myth about a royal gift that turns everything touched into gleaming gold.",
          choices: [
            {
              id: "c1",
              tone: "Praise",
              text: "Everything she creates turns into an immediate, effortless success.",
              isCorrect: true,
              explanation: 'In modern praise, "a Midas touch" means a knack for turning every venture into gold.'
            },
            {
              id: "c2",
              tone: "Warning",
              text: "Her pastries are coated in expensive edible gold leaf.",
              isCorrect: false,
              explanation: "The allusion praises her reliable success, not literal gold ingredients."
            },
            {
              id: "c3",
              tone: "Consequence",
              text: "She refuses to share her recipes with neighborhood bakers.",
              isCorrect: false,
              explanation: "Nothing in the allusion suggests secrecy\u2014it celebrates consistent success."
            }
          ]
        },
        {
          id: "a2",
          phrase: "a Sisyphean chore",
          originId: "sisyphus",
          color: "#ff8a4c",
          flashlightClue: "Look for a myth about pushing a giant stone uphill only to watch it roll back down.",
          choices: [
            {
              id: "c1",
              tone: "Praise",
              text: "Park staff enjoy a quick morning workout before opening the gates.",
              isCorrect: false,
              explanation: "A Sisyphean task is frustrating and unending, not a pleasant workout."
            },
            {
              id: "c2",
              tone: "Warning",
              text: "The cleanup feels like exhausting, repetitive work that never stays finished.",
              isCorrect: true,
              explanation: "Just as Sisyphus\u2019s boulder rolls back down, fresh litter piles up as fast as crews sweep."
            },
            {
              id: "c3",
              tone: "Consequence",
              text: "The park installed decorative stone boulders beside the cafe.",
              isCorrect: false,
              explanation: "The boulder is symbolic of endless futility, not park landscaping."
            }
          ]
        }
      ],
      drawerOriginIds: ["midas", "sisyphus", "hercules", "trojan_horse"],
      newsFlashHeadline: '"MIDAS TOUCH" BAKER FUNDS REUSABLE CUPS TO END SISYPHEAN LITTER',
      newsFlashSubhead: "Pop-up profits sponsor zero-waste bins across the plaza.",
      deeperInsight: 'Contrasting "Midas touch" (praise) with "Sisyphean chore" (warning) lets one sentence capture both triumph and frustration.'
    },
    {
      id: "case-06",
      caseNumber: "CASE #06",
      sectionTag: "COMMUNITY HEROES",
      headline: "VOLUNTEERS RESTORE FLOODED TOWN LIBRARY IN 48 HOURS",
      byline: "By K. Patel  \u2022  Archive Weekly",
      passageTemplate: "Neighbors hauled ten thousand soaked books to drying racks in {{a1}}, saving the town\u2019s century-old archive before mold could set in.",
      allusions: [
        {
          id: "a1",
          phrase: "a Herculean effort",
          originId: "hercules",
          color: "#f5c242",
          flashlightClue: "Search the drawer for the classic legend of twelve near-impossible trials of strength.",
          choices: [
            {
              id: "c1",
              tone: "Praise",
              text: "The rescue required extraordinary strength, grit, and teamwork against huge odds.",
              isCorrect: true,
              explanation: "Comparing the rescue to Hercules\u2019s labors honors the exhausting scale of what neighbors achieved."
            },
            {
              id: "c2",
              tone: "Warning",
              text: "The volunteers accidentally knocked over bookshelves by rushing.",
              isCorrect: false,
              explanation: "Herculean praises heroic scale and endurance, not clumsiness."
            },
            {
              id: "c3",
              tone: "Praise",
              text: "The library\u2019s rare wing specializes in ancient Greek statues.",
              isCorrect: false,
              explanation: "The allusion describes the volunteers\u2019 effort, not the book collection."
            }
          ]
        }
      ],
      drawerOriginIds: ["hercules", "achilles", "pandora", "rubicon"],
      newsFlashHeadline: '"HERCULEAN" VOLUNTEERS REOPEN HISTORIC TOWN LIBRARY',
      newsFlashSubhead: "Ten thousand volumes rescued in record 48-hour community push.",
      deeperInsight: '"Herculean" elevates ordinary teamwork into mythic praise when a challenge looks nearly impossible.'
    }
  ];

  // src/deskCanvas.ts
  var DeskCanvas = class {
    bgCanvas;
    fxCanvas;
    bgCtx;
    fxCtx;
    deskImg = null;
    deskReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    elapsed = 0;
    dust = [];
    sparks = [];
    links = [];
    dragLine = null;
    flashlightBeam = null;
    constructor(bgCanvas, fxCanvas) {
      this.bgCanvas = bgCanvas;
      this.fxCanvas = fxCanvas;
      const bgCtx = bgCanvas.getContext("2d");
      const fxCtx = fxCanvas.getContext("2d");
      if (!bgCtx || !fxCtx) {
        throw new Error("2D canvas context unavailable");
      }
      this.bgCtx = bgCtx;
      this.fxCtx = fxCtx;
      this.initDust();
      this.loadDeskImage();
      this.resize();
    }
    initDust() {
      this.dust.length = 0;
      for (let i = 0; i < 32; i++) {
        this.dust.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -3e-3 - Math.random() * 7e-3,
          r: 1.1 + Math.random() * 2.1,
          alpha: 0.14 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    loadDeskImage() {
      const img = new Image();
      img.onload = () => {
        this.deskImg = img;
        this.deskReady = true;
      };
      img.src = "assets/backgrounds/desk_bg.png";
    }
    resize() {
      const rect = this.bgCanvas.parentElement?.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
      this.height = Math.max(240, Math.floor(rect?.height || window.innerHeight));
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [this.bgCanvas, this.fxCanvas]) {
        c.width = Math.floor(this.width * this.dpr);
        c.height = Math.floor(this.height * this.dpr);
        c.style.width = `${this.width}px`;
        c.style.height = `${this.height}px`;
      }
    }
    setLinks(links) {
      this.links = links;
    }
    setDragLine(line) {
      this.dragLine = line;
    }
    triggerFlashlightBeam(target) {
      this.flashlightBeam = { target, ttl: 2.6, maxTtl: 2.6 };
      this.spawnBurst(target, "#ffd86b", 18);
    }
    spawnBurst(origin, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.45;
        const speed = 55 + Math.random() * 175;
        this.sparks.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.42 + Math.random() * 0.36,
          maxLife: 0.78,
          color,
          size: 2.2 + Math.random() * 3.4
        });
      }
    }
    update(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += clampedDt;
      for (const m of this.dust) {
        m.x += m.vx * clampedDt;
        m.y += m.vy * clampedDt;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = Math.random();
        }
        if (m.x < -0.05) m.x = 1.05;
        if (m.x > 1.05) m.x = -0.05;
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life -= clampedDt;
        if (s.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * clampedDt;
        s.y += s.vy * clampedDt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.vy += 90 * clampedDt;
      }
      if (this.flashlightBeam) {
        this.flashlightBeam.ttl -= clampedDt;
        if (this.flashlightBeam.ttl <= 0) {
          this.flashlightBeam = null;
        }
      }
    }
    render() {
      this.renderBackground();
      this.renderFx();
    }
    renderBackground() {
      const ctx = this.bgCtx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.deskReady && this.deskImg) {
        const imgW = this.deskImg.naturalWidth || 2048;
        const imgH = this.deskImg.naturalHeight || 1024;
        const scale = Math.max(this.width / imgW, this.height / imgH);
        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const dx = (this.width - drawW) * 0.5;
        const dy = (this.height - drawH) * 0.5;
        ctx.drawImage(this.deskImg, dx, dy, drawW, drawH);
      } else {
        const grad = ctx.createLinearGradient(0, 0, this.width, this.height);
        grad.addColorStop(0, "#462818");
        grad.addColorStop(0.5, "#2b1910");
        grad.addColorStop(1, "#1d100a");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      const pulse = 0.08 + 0.025 * Math.sin(this.elapsed * 1.4);
      const lampGrad = ctx.createRadialGradient(
        this.width * 0.14,
        this.height * 0.1,
        20,
        this.width * 0.25,
        this.height * 0.28,
        Math.max(this.width, this.height) * 0.72
      );
      lampGrad.addColorStop(0, `rgba(255, 214, 130, ${pulse + 0.1})`);
      lampGrad.addColorStop(0.5, `rgba(255, 185, 95, ${pulse * 0.45})`);
      lampGrad.addColorStop(1, "rgba(10, 7, 5, 0.34)");
      ctx.fillStyle = lampGrad;
      ctx.fillRect(0, 0, this.width, this.height);
      for (const m of this.dust) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.elapsed * 2.1 + m.phase);
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 224, 155, ${(m.alpha * twinkle).toFixed(3)})`;
        ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    renderFx() {
      const ctx = this.fxCtx;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.flashlightBeam) {
        const { target, ttl, maxTtl } = this.flashlightBeam;
        const ratio = Math.min(1, ttl / 0.5) * Math.min(1, (maxTtl - ttl) / 0.18 + 0.15);
        const beamGrad = ctx.createRadialGradient(target.x, target.y, 12, target.x, target.y, 165);
        beamGrad.addColorStop(0, `rgba(255, 232, 135, ${(0.42 * ratio).toFixed(3)})`);
        beamGrad.addColorStop(0.55, `rgba(255, 198, 72, ${(0.18 * ratio).toFixed(3)})`);
        beamGrad.addColorStop(1, "rgba(255, 198, 72, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.arc(target.x, target.y, 165, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(target.x, target.y);
        ctx.rotate(this.elapsed * 1.1);
        ctx.strokeStyle = `rgba(255, 224, 115, ${(0.8 * ratio).toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, 62 + Math.sin(this.elapsed * 6) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < this.links.length; i++) {
        const link = this.links[i];
        this.drawNeonCord(link.from, link.to, link.color, link.decoded ? 1 : 0.85, i * 0.37);
      }
      if (this.dragLine) {
        const { from, to, color, hoveredTarget } = this.dragLine;
        const end = hoveredTarget ?? to;
        this.drawNeonCord(from, end, color, 1, 0);
        if (hoveredTarget) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = 16;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(
            hoveredTarget.x,
            hoveredTarget.y,
            16 + Math.sin(this.elapsed * 9) * 3,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }
      }
      for (const s of this.sparks) {
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha + 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    drawNeonCord(from, to, color, intensity, phaseOffset) {
      const ctx = this.fxCtx;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      const sag = Math.min(72, Math.max(20, dist * 0.16));
      const cx1 = from.x + dx * 0.32;
      const cy1 = from.y + dy * 0.15 - sag * 0.4;
      const cx2 = from.x + dx * 0.68;
      const cy2 = to.y - dy * 0.15 + sag * 0.45;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28 * intensity;
      ctx.lineWidth = 11;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, to.x, to.y);
      ctx.stroke();
      ctx.globalAlpha = 0.95 * intensity;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.2;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, to.x, to.y);
      ctx.stroke();
      ctx.globalAlpha = 0.72 * intensity;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.25;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, to.x, to.y);
      ctx.stroke();
      const t = (this.elapsed * 0.65 + phaseOffset) % 1;
      const pt = this.cubicPoint(from, { x: cx1, y: cy1 }, { x: cx2, y: cy2 }, to, t);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      for (const end of [from, to]) {
        ctx.fillStyle = "#1b140f";
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff5d6";
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(end.x, end.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    cubicPoint(p0, p1, p2, p3, t) {
      const u = 1 - t;
      const tt = t * t;
      const uu = u * u;
      const uuu = uu * u;
      const ttt = tt * t;
      return {
        x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
        y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
      };
    }
  };

  // src/main.ts
  var BEST_SCORE_KEY = "allusion_vault_best_score_v1";
  var MAX_FLASHLIGHT = 3;
  var AllusionVaultGame = class {
    audio = new VaultAudio();
    canvas;
    screen = "title";
    paused = false;
    rafId = 0;
    lastTs = 0;
    caseIndex = 0;
    score = 0;
    bestScore = 0;
    flashlightCharges = MAX_FLASHLIGHT;
    cluesUsedInCase = 0;
    mistakesInCase = 0;
    caseSolved = false;
    selectedAllusionId = null;
    decodingAllusionId = null;
    links = /* @__PURE__ */ new Map();
    eliminatedDecoys = /* @__PURE__ */ new Set();
    revealedClueText = null;
    results = [];
    activeDrag = null;
    stampTimeout = 0;
    kbFocusIndex = 0;
    // DOM references
    rootEl;
    titleOverlay;
    deskWorkspace;
    pressOverlay;
    hudCase;
    hudScore;
    hudBest;
    hudFlashBtn;
    hudFlashCount;
    hudMuteBtn;
    clippingEl;
    clipCaseNum;
    clipSection;
    clipHeadline;
    clipByline;
    clipPassage;
    clipStepBanner;
    clueBanner;
    stampOverlay;
    errorStampEl;
    drawerGrid;
    decodePanel;
    decodeHeader;
    decodeOriginPill;
    decodeChoicesEl;
    decodeFeedback;
    caseSolvedBar;
    solvedInsightText;
    nextCaseBtn;
    pressScoreEl;
    pressRankEl;
    pressBestEl;
    pressEditionList;
    constructor() {
      this.rootEl = this.mustEl("app");
      const bgCanvas = this.mustEl("bg-canvas");
      const fxCanvas = this.mustEl("fx-canvas");
      this.canvas = new DeskCanvas(bgCanvas, fxCanvas);
      this.titleOverlay = this.mustEl("title-overlay");
      this.deskWorkspace = this.mustEl("desk-workspace");
      this.pressOverlay = this.mustEl("press-overlay");
      this.hudCase = this.mustEl("hud-case");
      this.hudScore = this.mustEl("hud-score");
      this.hudBest = this.mustEl("hud-best");
      this.hudFlashBtn = this.mustEl("btn-flashlight");
      this.hudFlashCount = this.mustEl("hud-flash-count");
      this.hudMuteBtn = this.mustEl("btn-mute");
      this.clippingEl = this.mustEl("news-clipping");
      this.clipCaseNum = this.mustEl("clip-case-num");
      this.clipSection = this.mustEl("clip-section");
      this.clipHeadline = this.mustEl("clip-headline");
      this.clipByline = this.mustEl("clip-byline");
      this.clipPassage = this.mustEl("clip-passage");
      this.clipStepBanner = this.mustEl("clip-step-banner");
      this.clueBanner = this.mustEl("clue-banner");
      this.stampOverlay = this.mustEl("stamp-decoded");
      this.errorStampEl = this.mustEl("stamp-error");
      this.drawerGrid = this.mustEl("drawer-grid");
      this.decodePanel = this.mustEl("decode-panel");
      this.decodeHeader = this.mustEl("decode-header");
      this.decodeOriginPill = this.mustEl("decode-origin-pill");
      this.decodeChoicesEl = this.mustEl("decode-choices");
      this.decodeFeedback = this.mustEl("decode-feedback");
      this.caseSolvedBar = this.mustEl("case-solved-bar");
      this.solvedInsightText = this.mustEl("solved-insight-text");
      this.nextCaseBtn = this.mustEl("btn-next-case");
      this.pressScoreEl = this.mustEl("press-score");
      this.pressRankEl = this.mustEl("press-rank");
      this.pressBestEl = this.mustEl("press-best");
      this.pressEditionList = this.mustEl("press-edition-list");
      this.bindEvents();
      this.exposeWindowHandle();
      void this.hydrateBestScore();
      this.updateMuteButton();
      this.renderCase();
      this.syncScreens();
      this.startLoop();
    }
    mustEl(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required element #${id}`);
      return el;
    }
    async hydrateBestScore() {
      this.bestScore = await loadState(BEST_SCORE_KEY, 0);
      this.updateHud();
    }
    bindEvents() {
      const startBtn = this.mustEl("btn-start");
      startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startNewRun();
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.startNewRun();
          return;
        }
        if (this.screen !== "playing") return;
        const key = e.key.toLowerCase();
        if (key === "f") {
          this.useFlashlight();
        } else if (key === "m") {
          this.toggleMute();
        } else if (key === "arrowdown" || key === "arrowup" || key === "arrowright" || key === "arrowleft" || key === "w" || key === "s" || key === "a" || key === "d") {
          e.preventDefault();
          const delta = key === "arrowup" || key === "arrowleft" || key === "w" || key === "a" ? -1 : 1;
          this.moveKeyboardFocus(delta);
        } else if (key === "enter" || key === " ") {
          e.preventDefault();
          this.activateKeyboardFocus();
        }
      });
      this.hudFlashBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.useFlashlight();
      });
      this.hudMuteBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.toggleMute();
      });
      this.nextCaseBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.advanceCase();
      });
      const replayBtn = this.mustEl("btn-replay");
      replayBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startNewRun();
      });
      window.addEventListener("resize", () => {
        this.canvas.resize();
        this.recomputeLinkGeometry();
      });
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onPointerUp(e));
      window.addEventListener("pointercancel", (e) => this.onPointerUp(e));
    }
    toggleMute() {
      this.audio.toggleMute();
      this.updateMuteButton();
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.hudMuteBtn.textContent = muted ? "AUDIO: OFF" : "AUDIO: ON";
      this.hudMuteBtn.setAttribute("aria-pressed", String(muted));
    }
    get currentCase() {
      return CASES[Math.min(this.caseIndex, CASES.length - 1)];
    }
    startNewRun() {
      this.screen = "playing";
      this.caseIndex = 0;
      this.score = 0;
      this.results = [];
      this.audio.playPaper();
      this.loadCase(0);
      this.syncScreens();
    }
    loadCase(index) {
      this.caseIndex = index;
      this.flashlightCharges = MAX_FLASHLIGHT;
      this.cluesUsedInCase = 0;
      this.mistakesInCase = 0;
      this.caseSolved = false;
      this.links.clear();
      this.eliminatedDecoys.clear();
      this.revealedClueText = null;
      this.activeDrag = null;
      this.decodingAllusionId = null;
      this.selectedAllusionId = this.currentCase.allusions[0]?.id ?? null;
      this.stampOverlay.classList.remove("visible", "slam");
      this.errorStampEl.classList.remove("visible");
      this.caseSolvedBar.classList.add("hidden");
      this.decodePanel.classList.add("hidden");
      this.clueBanner.classList.add("hidden");
      this.canvas.setDragLine(null);
      this.renderCase();
      this.updateHud();
      requestAnimationFrame(() => this.recomputeLinkGeometry());
    }
    syncScreens() {
      this.titleOverlay.classList.toggle("hidden", this.screen !== "title");
      this.deskWorkspace.classList.toggle("blurred", this.screen !== "playing");
      this.pressOverlay.classList.toggle("hidden", this.screen !== "gameover");
      this.updateHud();
      if (this.screen === "playing") {
        requestAnimationFrame(() => {
          this.canvas.resize();
          this.recomputeLinkGeometry();
        });
      }
    }
    updateHud() {
      this.hudCase.textContent = `CASE ${this.caseIndex + 1} / ${CASES.length}`;
      this.hudScore.textContent = String(this.score);
      this.hudBest.textContent = String(Math.max(this.bestScore, this.score));
      this.hudFlashCount.textContent = `${this.flashlightCharges}/${MAX_FLASHLIGHT}`;
      this.hudFlashBtn.disabled = this.screen !== "playing" || this.caseSolved || this.flashlightCharges <= 0;
    }
    renderCase() {
      const c = this.currentCase;
      this.clipCaseNum.textContent = c.caseNumber;
      this.clipSection.textContent = c.sectionTag;
      this.clipHeadline.textContent = c.headline;
      this.clipByline.textContent = c.byline;
      this.clipPassage.innerHTML = "";
      const parts = c.passageTemplate.split(/(\{\{a\d+\}\})/g);
      for (const part of parts) {
        const match = part.match(/^\{\{(a\d+)\}\}$/);
        if (!match) {
          this.clipPassage.appendChild(document.createTextNode(part));
          continue;
        }
        const id = match[1];
        const target = c.allusions.find((a) => a.id === id);
        if (!target) continue;
        const linkState = this.links.get(id);
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "allusion-chip";
        chip.dataset.allusionId = id;
        chip.style.setProperty("--chip-color", target.color);
        if (this.selectedAllusionId === id && !linkState?.decoded) {
          chip.classList.add("selected");
        }
        if (linkState) {
          chip.classList.add("linked");
        }
        if (linkState?.decoded) {
          chip.classList.add("decoded");
        }
        const labelSpan = document.createElement("span");
        labelSpan.className = "chip-text";
        labelSpan.textContent = target.phrase;
        const pin = document.createElement("span");
        pin.className = "chip-pin";
        pin.setAttribute("aria-hidden", "true");
        chip.appendChild(labelSpan);
        chip.appendChild(pin);
        chip.addEventListener("pointerdown", (e) => this.onAllusionPointerDown(e, target));
        chip.addEventListener("click", (e) => {
          e.stopPropagation();
          this.onAllusionClick(target);
        });
        this.clipPassage.appendChild(chip);
      }
      this.updateStepBanner();
      if (this.revealedClueText) {
        this.clueBanner.textContent = `VAULT FLASHLIGHT: ${this.revealedClueText}`;
        this.clueBanner.classList.remove("hidden");
      } else {
        this.clueBanner.classList.add("hidden");
      }
      this.renderDrawer();
      this.recomputeLinkGeometry();
    }
    updateStepBanner() {
      const c = this.currentCase;
      const total = c.allusions.length;
      const decodedCount = Array.from(this.links.values()).filter((l) => l.decoded).length;
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      if (this.caseSolved) {
        this.clipStepBanner.textContent = "DOSSIER VERIFIED & ARCHIVED \u2014 READY FOR NEXT CASE";
        this.clipStepBanner.className = "step-banner solved";
        return;
      }
      if (this.decodingAllusionId) {
        const target = c.allusions.find((a) => a.id === this.decodingAllusionId);
        this.clipStepBanner.textContent = `STEP 2 OF 2: DECODE IMPLIED MEANING FOR "${target?.phrase.toUpperCase() ?? ""}"`;
        this.clipStepBanner.className = "step-banner decode";
        return;
      }
      const active = c.allusions.find((a) => a.id === this.selectedAllusionId);
      const verb = isTouch ? "Tap or drag" : "Drag or click";
      this.clipStepBanner.textContent = active ? `STEP 1 OF 2 (${decodedCount}/${total}): ${verb} "${active.phrase}" \u2192 matching Archive Card` : `STEP 1 OF 2 (${decodedCount}/${total}): Select a highlighted allusion to link`;
      this.clipStepBanner.className = "step-banner link";
    }
    renderDrawer() {
      const c = this.currentCase;
      this.drawerGrid.innerHTML = "";
      for (const originId of c.drawerOriginIds) {
        const origin = ORIGINS[originId];
        if (!origin) continue;
        const linkedEntry = Array.from(this.links.values()).find((l) => l.originId === originId);
        const isEliminated = this.eliminatedDecoys.has(originId);
        const card = document.createElement("button");
        card.type = "button";
        card.className = "archive-card";
        card.dataset.originId = originId;
        card.style.setProperty("--accent", origin.accentColor);
        if (linkedEntry) card.classList.add("linked");
        if (linkedEntry?.decoded) card.classList.add("decoded");
        if (isEliminated) card.classList.add("eliminated");
        const pin = document.createElement("span");
        pin.className = "card-pin";
        pin.setAttribute("aria-hidden", "true");
        const medWrap = document.createElement("div");
        medWrap.className = "medallion-wrap";
        const img = document.createElement("img");
        img.src = origin.medallionPath;
        img.alt = origin.title;
        img.draggable = false;
        medWrap.appendChild(img);
        const body = document.createElement("div");
        body.className = "card-body";
        const meta = document.createElement("div");
        meta.className = "card-meta";
        meta.textContent = `${origin.category.toUpperCase()} \u2022 ${origin.era}`;
        const title = document.createElement("div");
        title.className = "card-title";
        title.textContent = origin.title;
        const summary = document.createElement("p");
        summary.className = "card-summary";
        summary.textContent = origin.summary;
        body.appendChild(meta);
        body.appendChild(title);
        body.appendChild(summary);
        card.appendChild(pin);
        card.appendChild(medWrap);
        card.appendChild(body);
        card.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.onArchiveCardClick(originId);
        });
        this.drawerGrid.appendChild(card);
      }
    }
    onAllusionPointerDown(e, target) {
      if (this.screen !== "playing" || this.caseSolved) return;
      this.audio.unlockAndStartBgm();
      const existing = this.links.get(target.id);
      if (existing?.decoded) return;
      if (existing && !existing.decoded) {
        this.openDecodePanel(target);
        return;
      }
      this.selectedAllusionId = target.id;
      this.audio.playLinkHum();
      const startPt = this.getAllusionPinPoint(target.id) ?? { x: e.clientX, y: e.clientY };
      this.activeDrag = {
        allusionId: target.id,
        pointerId: e.pointerId,
        startX: startPt.x,
        startY: startPt.y,
        curX: e.clientX,
        curY: e.clientY,
        moved: false,
        hoveredOriginId: null
      };
      this.highlightSelectedAllusion();
      this.updateStepBanner();
    }
    onAllusionClick(target) {
      if (this.screen !== "playing" || this.caseSolved) return;
      const existing = this.links.get(target.id);
      if (existing?.decoded) return;
      if (existing && !existing.decoded) {
        this.openDecodePanel(target);
        return;
      }
      this.selectedAllusionId = target.id;
      this.highlightSelectedAllusion();
      this.updateStepBanner();
    }
    onPointerMove(e) {
      if (!this.activeDrag || e.pointerId !== this.activeDrag.pointerId) return;
      const dx = e.clientX - this.activeDrag.startX;
      const dy = e.clientY - this.activeDrag.startY;
      if (Math.hypot(dx, dy) > 8) {
        this.activeDrag.moved = true;
      }
      this.activeDrag.curX = e.clientX;
      this.activeDrag.curY = e.clientY;
      const hoveredOriginId = this.hitTestOriginCard(e.clientX, e.clientY);
      this.activeDrag.hoveredOriginId = hoveredOriginId;
      this.updateCardHoverStates(hoveredOriginId);
      const target = this.currentCase.allusions.find((a) => a.id === this.activeDrag?.allusionId);
      if (target && this.activeDrag.moved) {
        const from = this.getAllusionPinPoint(target.id) ?? {
          x: this.activeDrag.startX,
          y: this.activeDrag.startY
        };
        const hoveredTarget = hoveredOriginId ? this.getCardPinPoint(hoveredOriginId) : null;
        this.canvas.setDragLine({
          from,
          to: { x: e.clientX, y: e.clientY },
          color: target.color,
          hoveredTarget
        });
      }
    }
    onPointerUp(e) {
      if (!this.activeDrag || e.pointerId !== this.activeDrag.pointerId) return;
      const drag = this.activeDrag;
      this.activeDrag = null;
      this.canvas.setDragLine(null);
      this.updateCardHoverStates(null);
      if (drag.moved) {
        const dropOriginId = this.hitTestOriginCard(e.clientX, e.clientY);
        if (dropOriginId) {
          this.attemptLink(drag.allusionId, dropOriginId);
        }
      }
    }
    onArchiveCardClick(originId) {
      if (this.screen !== "playing" || this.caseSolved || this.decodingAllusionId) return;
      if (this.eliminatedDecoys.has(originId)) return;
      let targetId = this.selectedAllusionId;
      if (!targetId || this.links.has(targetId)) {
        const nextUnlinked = this.currentCase.allusions.find((a) => !this.links.has(a.id));
        targetId = nextUnlinked?.id ?? null;
      }
      if (!targetId) return;
      this.attemptLink(targetId, originId);
    }
    attemptLink(allusionId, originId) {
      const target = this.currentCase.allusions.find((a) => a.id === allusionId);
      if (!target) return false;
      if (this.links.has(allusionId)) return false;
      const cardEl = this.drawerGrid.querySelector(
        `.archive-card[data-origin-id="${originId}"]`
      );
      if (target.originId === originId) {
        this.links.set(allusionId, {
          allusionId,
          originId,
          color: target.color,
          decoded: false
        });
        this.score += 100;
        this.audio.playLinkSnap();
        navigator.vibrate?.(18);
        const pinPt = this.getCardPinPoint(originId);
        if (pinPt) {
          this.canvas.spawnBurst(pinPt, target.color, 22);
        }
        this.renderCase();
        this.openDecodePanel(target);
        this.updateHud();
        return true;
      }
      this.mistakesInCase += 1;
      this.score = Math.max(0, this.score - 25);
      this.audio.playError();
      navigator.vibrate?.([20, 35, 25]);
      this.triggerTypewriterError(cardEl);
      this.updateHud();
      return false;
    }
    triggerTypewriterError(cardEl) {
      this.clippingEl.classList.remove("shake");
      void this.clippingEl.offsetWidth;
      this.clippingEl.classList.add("shake");
      if (cardEl) {
        cardEl.classList.remove("card-error");
        void cardEl.offsetWidth;
        cardEl.classList.add("card-error");
        const pt = this.getCardPinPoint(cardEl.dataset.originId || "");
        if (pt) this.canvas.spawnBurst(pt, "#ff4d4d", 14);
      }
      this.errorStampEl.textContent = this.mistakesInCase % 2 === 1 ? "MISFILED // ERR" : "WRONG ARCHIVE";
      this.errorStampEl.classList.remove("visible");
      void this.errorStampEl.offsetWidth;
      this.errorStampEl.classList.add("visible");
      window.clearTimeout(this.stampTimeout);
      this.stampTimeout = window.setTimeout(() => {
        this.errorStampEl.classList.remove("visible");
      }, 950);
    }
    openDecodePanel(target) {
      this.decodingAllusionId = target.id;
      const origin = ORIGINS[target.originId];
      this.decodeHeader.textContent = `What does "${target.phrase}" imply in this passage?`;
      this.decodeOriginPill.textContent = `LINKED TO: ${origin.title.toUpperCase()}`;
      this.decodeOriginPill.style.borderColor = target.color;
      this.decodeOriginPill.style.color = target.color;
      this.decodeFeedback.textContent = "";
      this.decodeFeedback.className = "decode-feedback";
      this.decodeChoicesEl.innerHTML = "";
      for (const choice of target.choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.dataset.choiceId = choice.id;
        const badge = document.createElement("span");
        badge.className = `tone-badge tone-${choice.tone.toLowerCase()}`;
        badge.textContent = choice.tone.toUpperCase();
        const text = document.createElement("span");
        text.className = "choice-text";
        text.textContent = choice.text;
        btn.appendChild(badge);
        btn.appendChild(text);
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.selectMeaningChoice(target, choice.id);
        });
        this.decodeChoicesEl.appendChild(btn);
      }
      this.decodePanel.classList.remove("hidden");
      this.updateStepBanner();
      requestAnimationFrame(() => this.recomputeLinkGeometry());
    }
    selectMeaningChoice(target, choiceId) {
      const choice = target.choices.find((c) => c.id === choiceId);
      if (!choice) return false;
      const btn = this.decodeChoicesEl.querySelector(
        `button[data-choice-id="${choiceId}"]`
      );
      if (choice.isCorrect) {
        const link = this.links.get(target.id);
        if (link) link.decoded = true;
        const cluePenalty = this.cluesUsedInCase * 20;
        const earned = Math.max(60, 150 - cluePenalty);
        this.score += earned;
        this.audio.playDecode();
        navigator.vibrate?.(25);
        if (btn) btn.classList.add("correct");
        this.decodeFeedback.textContent = `DECODED! ${choice.explanation}`;
        this.decodeFeedback.className = "decode-feedback ok";
        const chipPt = this.getAllusionPinPoint(target.id);
        if (chipPt) this.canvas.spawnBurst(chipPt, "#5df2a6", 24);
        const allBtns = this.decodeChoicesEl.querySelectorAll("button");
        allBtns.forEach((b) => b.disabled = true);
        this.decodingAllusionId = null;
        this.revealedClueText = null;
        this.updateHud();
        const nextUnlinked = this.currentCase.allusions.find((a) => !this.links.get(a.id)?.decoded);
        if (nextUnlinked) {
          this.selectedAllusionId = nextUnlinked.id;
          window.setTimeout(() => {
            this.decodePanel.classList.add("hidden");
            this.renderCase();
          }, 700);
        } else {
          window.setTimeout(() => {
            this.decodePanel.classList.add("hidden");
            this.completeCurrentCase();
          }, 550);
        }
        return true;
      }
      this.mistakesInCase += 1;
      this.score = Math.max(0, this.score - 20);
      this.audio.playError();
      if (btn) {
        btn.classList.add("wrong");
        btn.disabled = true;
      }
      this.decodeFeedback.textContent = `NOT QUITE: ${choice.explanation}`;
      this.decodeFeedback.className = "decode-feedback err";
      this.triggerTypewriterError(null);
      this.updateHud();
      return false;
    }
    useFlashlight() {
      if (this.screen !== "playing" || this.caseSolved || this.flashlightCharges <= 0) return;
      this.flashlightCharges -= 1;
      this.cluesUsedInCase += 1;
      this.audio.playFlashlight();
      const active = this.currentCase.allusions.find((a) => a.id === (this.decodingAllusionId ?? this.selectedAllusionId)) ?? this.currentCase.allusions.find((a) => !this.links.get(a.id)?.decoded);
      if (active) {
        this.revealedClueText = active.flashlightClue;
        this.clueBanner.textContent = `VAULT FLASHLIGHT: ${active.flashlightClue}`;
        this.clueBanner.classList.remove("hidden");
        const correctOrigins = new Set(this.currentCase.allusions.map((a) => a.originId));
        const decoy = this.currentCase.drawerOriginIds.find(
          (id) => !correctOrigins.has(id) && !this.eliminatedDecoys.has(id)
        );
        if (decoy) {
          this.eliminatedDecoys.add(decoy);
          this.renderDrawer();
        }
        const targetPt = this.getCardCenterPoint(active.originId);
        if (targetPt) {
          this.canvas.triggerFlashlightBeam(targetPt);
        }
      }
      this.updateHud();
      this.recomputeLinkGeometry();
    }
    completeCurrentCase() {
      if (this.caseSolved) return;
      this.caseSolved = true;
      const flawlessBonus = this.mistakesInCase === 0 && this.cluesUsedInCase === 0 ? 75 : 0;
      this.score += flawlessBonus;
      const c = this.currentCase;
      this.results.push({
        caseId: c.id,
        caseNumber: c.caseNumber,
        headline: c.headline,
        newsFlashHeadline: c.newsFlashHeadline,
        newsFlashSubhead: c.newsFlashSubhead,
        scoreEarned: flawlessBonus,
        mistakes: this.mistakesInCase,
        cluesUsed: this.cluesUsedInCase,
        allusionPhrases: c.allusions.map((a) => a.phrase)
      });
      this.audio.playStamp();
      navigator.vibrate?.([35, 25, 50]);
      this.stampOverlay.classList.add("visible", "slam");
      const clipRect = this.clippingEl.getBoundingClientRect();
      this.canvas.spawnBurst(
        { x: clipRect.left + clipRect.width * 0.55, y: clipRect.top + clipRect.height * 0.5 },
        "#f5c242",
        28
      );
      this.solvedInsightText.textContent = `${c.deeperInsight}${flawlessBonus > 0 ? "  (+75 Flawless Archive Bonus!)" : ""}`;
      this.nextCaseBtn.textContent = this.caseIndex < CASES.length - 1 ? "NEXT CASE DOSSIER \u2192" : "PRINT NEWS FLASH EDITION \u2192";
      this.caseSolvedBar.classList.remove("hidden");
      this.renderCase();
      this.updateHud();
    }
    advanceCase() {
      if (this.caseIndex < CASES.length - 1) {
        this.audio.playPaper();
        this.loadCase(this.caseIndex + 1);
      } else {
        this.finishRound();
      }
    }
    finishRound() {
      this.screen = "gameover";
      this.audio.playPress();
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        void saveState(BEST_SCORE_KEY, this.bestScore);
      }
      const totalMistakes = this.results.reduce((acc, r) => acc + r.mistakes, 0);
      const rank = totalMistakes === 0 ? "CHIEF ARCHIVIST" : totalMistakes <= 2 ? "SENIOR DESK EDITOR" : "CULTURAL RESEARCHER";
      this.pressScoreEl.textContent = String(this.score);
      this.pressBestEl.textContent = String(this.bestScore);
      this.pressRankEl.textContent = rank;
      this.pressEditionList.innerHTML = "";
      for (const r of this.results) {
        const item = document.createElement("article");
        item.className = "flash-story";
        const k = document.createElement("div");
        k.className = "flash-kicker";
        k.textContent = `${r.caseNumber} \u2022 DECODED: ${r.allusionPhrases.join(" & ")}`;
        const h = document.createElement("h3");
        h.className = "flash-headline";
        h.textContent = r.newsFlashHeadline;
        const sub = document.createElement("p");
        sub.className = "flash-subhead";
        sub.textContent = r.newsFlashSubhead;
        item.appendChild(k);
        item.appendChild(h);
        item.appendChild(sub);
        this.pressEditionList.appendChild(item);
      }
      this.canvas.setLinks([]);
      this.syncScreens();
    }
    highlightSelectedAllusion() {
      const chips = this.clipPassage.querySelectorAll(".allusion-chip");
      chips.forEach((chip) => {
        const id = chip.dataset.allusionId;
        chip.classList.toggle("selected", id === this.selectedAllusionId && !this.links.get(id || "")?.decoded);
      });
    }
    hitTestOriginCard(clientX, clientY) {
      const cards = this.drawerGrid.querySelectorAll(".archive-card");
      for (const card of cards) {
        if (card.classList.contains("eliminated")) continue;
        const r = card.getBoundingClientRect();
        if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 8 && clientY <= r.bottom + 8) {
          return card.dataset.originId ?? null;
        }
      }
      return null;
    }
    updateCardHoverStates(hoveredOriginId) {
      const cards = this.drawerGrid.querySelectorAll(".archive-card");
      cards.forEach((card) => {
        card.classList.toggle("drop-hover", card.dataset.originId === hoveredOriginId);
      });
    }
    getAllusionPinPoint(allusionId) {
      const chip = this.clipPassage.querySelector(
        `.allusion-chip[data-allusion-id="${allusionId}"] .chip-pin`
      );
      if (!chip) return null;
      const r = chip.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    }
    getCardPinPoint(originId) {
      const pin = this.drawerGrid.querySelector(
        `.archive-card[data-origin-id="${originId}"] .card-pin`
      );
      if (!pin) return null;
      const r = pin.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    }
    getCardCenterPoint(originId) {
      const card = this.drawerGrid.querySelector(
        `.archive-card[data-origin-id="${originId}"]`
      );
      if (!card) return null;
      const r = card.getBoundingClientRect();
      return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 };
    }
    recomputeLinkGeometry() {
      if (this.screen !== "playing") {
        this.canvas.setLinks([]);
        return;
      }
      const rendered = [];
      for (const link of this.links.values()) {
        const from = this.getAllusionPinPoint(link.allusionId);
        const to = this.getCardPinPoint(link.originId);
        if (from && to) {
          rendered.push({ from, to, color: link.color, decoded: link.decoded });
        }
      }
      this.canvas.setLinks(rendered);
    }
    moveKeyboardFocus(delta) {
      if (this.caseSolved) return;
      const selector = this.decodingAllusionId ? "#decode-choices .choice-btn:not(:disabled)" : "#drawer-grid .archive-card:not(.eliminated)";
      const items = Array.from(document.querySelectorAll(selector));
      if (items.length === 0) return;
      items.forEach((el) => el.classList.remove("kb-focus"));
      this.kbFocusIndex = (this.kbFocusIndex + delta + items.length) % items.length;
      const active = items[this.kbFocusIndex];
      active.classList.add("kb-focus");
      active.scrollIntoView?.({ block: "nearest" });
      if (!this.decodingAllusionId && this.selectedAllusionId) {
        const originId = active.dataset.originId;
        const target = this.currentCase.allusions.find((a) => a.id === this.selectedAllusionId);
        if (originId && target && !this.links.has(target.id)) {
          const from = this.getAllusionPinPoint(target.id);
          const to = this.getCardPinPoint(originId);
          if (from && to) {
            this.canvas.setDragLine({ from, to, color: target.color, hoveredTarget: to });
          }
        }
      }
    }
    activateKeyboardFocus() {
      if (this.caseSolved) {
        this.advanceCase();
        return;
      }
      const selector = this.decodingAllusionId ? "#decode-choices .choice-btn:not(:disabled)" : "#drawer-grid .archive-card:not(.eliminated)";
      const items = Array.from(document.querySelectorAll(selector));
      if (items.length === 0) return;
      const idx = Math.max(0, Math.min(this.kbFocusIndex, items.length - 1));
      this.canvas.setDragLine(null);
      items[idx].click();
    }
    getSnapshot() {
      const c = this.currentCase;
      const decodedCount = Array.from(this.links.values()).filter((l) => l.decoded).length;
      return {
        screen: this.screen,
        score: this.score,
        bestScore: Math.max(this.bestScore, this.score),
        lives: this.flashlightCharges,
        caseIndex: this.caseIndex,
        totalCases: CASES.length,
        flashlightCharges: this.flashlightCharges,
        maxFlashlightCharges: MAX_FLASHLIGHT,
        linkedCount: this.links.size,
        decodedCount,
        totalAllusionsInCase: c.allusions.length,
        mistakesInCase: this.mistakesInCase,
        muted: this.audio.isMuted(),
        player: {
          activeAllusionId: this.selectedAllusionId,
          dragging: this.activeDrag !== null,
          casesSolved: this.results.length,
          focusedIndex: this.kbFocusIndex
        }
      };
    }
    exposeWindowHandle() {
      window.game = {
        get state() {
          return gameInstance.getSnapshot();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.canvas.update(dt);
          }
          this.recomputeLinkGeometry();
          this.canvas.render();
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
        },
        selectAllusion: (id) => {
          this.selectedAllusionId = id;
          this.highlightSelectedAllusion();
        },
        attemptLink: (allusionId, originId) => {
          return this.attemptLink(allusionId, originId);
        },
        selectMeaning: (choiceId) => {
          const id = this.decodingAllusionId;
          if (!id) return false;
          const target = this.currentCase.allusions.find((a) => a.id === id);
          if (!target) return false;
          return this.selectMeaningChoice(target, choiceId);
        }
      };
    }
    startLoop() {
      const tick = (ts) => {
        if (!this.lastTs) this.lastTs = ts;
        const dt = (ts - this.lastTs) / 1e3;
        this.lastTs = ts;
        if (!this.paused) {
          this.canvas.update(dt);
          this.canvas.render();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
  };
  var gameInstance;
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    gameInstance = new AllusionVaultGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jYXNlcy50cyIsICIuLi9zcmMvZGVza0NhbnZhcy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fbmV3c3Jvb20ubXAzJyxcbiAgcGFwZXI6ICdhc3NldHMvYXVkaW8vcGFwZXJfcnVzdGxlLndhdicsXG4gIGxpbmtIdW06ICdhc3NldHMvYXVkaW8vbGlua19odW0ud2F2JyxcbiAgbGlua1NuYXA6ICdhc3NldHMvYXVkaW8vbGlua19zbmFwLndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3R5cGV3cml0ZXJfZXJyLndhdicsXG4gIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3N0YW1wX3NsYW0ud2F2JyxcbiAgZmxhc2hsaWdodDogJ2Fzc2V0cy9hdWRpby9mbGFzaGxpZ2h0X2NsaWNrLndhdicsXG4gIGRlY29kZTogJ2Fzc2V0cy9hdWRpby9kZWNvZGVfY29ycmVjdC53YXYnLFxuICBwcmVzczogJ2Fzc2V0cy9hdWRpby9wcmVzc19jaGltZS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFZhdWx0QXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjc4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdhbGx1c2lvbl92YXVsdF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoVFJBQ0tTKTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5wcmVsb2FkKCkudGhlbigoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkge1xuICAgICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlQYXBlcigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgncGFwZXInLCB7IHZvbHVtZTogMC43LCBqaXR0ZXI6IDAuMDggfSk7XG4gIH1cblxuICBwbGF5TGlua0h1bSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnbGlua0h1bScsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDYgfSk7XG4gIH1cblxuICBwbGF5TGlua1NuYXAoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2xpbmtTbmFwJywgeyB2b2x1bWU6IDAuODUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHBsYXlFcnJvcigpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZXJyb3InLCB7IHZvbHVtZTogMC45LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5U3RhbXAoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3N0YW1wJywgeyB2b2x1bWU6IDAuOTUsIGppdHRlcjogMC4wMiB9KTtcbiAgfVxuXG4gIHBsYXlGbGFzaGxpZ2h0KCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdmbGFzaGxpZ2h0JywgeyB2b2x1bWU6IDAuOCwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheURlY29kZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZGVjb2RlJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwbGF5UHJlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3ByZXNzJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ2FzZURhdGEsIE9yaWdpbkNhcmQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBPUklHSU5TOiBSZWNvcmQ8c3RyaW5nLCBPcmlnaW5DYXJkPiA9IHtcbiAgdHJvamFuX2hvcnNlOiB7XG4gICAgaWQ6ICd0cm9qYW5faG9yc2UnLFxuICAgIHRpdGxlOiAnVGhlIFRyb2phbiBIb3JzZScsXG4gICAgZXJhOiAnQW5jaWVudCBHcmVlayBNeXRoJyxcbiAgICBjYXRlZ29yeTogJ015dGhvbG9neScsXG4gICAgbWVkYWxsaW9uUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL21lZGFsbGlvbl90cm9qYW5faG9yc2UucG5nJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0EgZ2lhbnQgaG9sbG93IHdvb2RlbiBob3JzZSBsZWZ0IGFzIGEgcGVhY2UgZ2lmdCB0aGF0IHNlY3JldGx5IGhpZCBzb2xkaWVycyBpbnNpZGUgdG8gaW5maWx0cmF0ZSBUcm95LicsXG4gICAgYWNjZW50Q29sb3I6ICcjMzhlOGQ2JyxcbiAgfSxcbiAgaWNhcnVzOiB7XG4gICAgaWQ6ICdpY2FydXMnLFxuICAgIHRpdGxlOiAnV2luZ3Mgb2YgSWNhcnVzJyxcbiAgICBlcmE6ICdBbmNpZW50IEdyZWVrIE15dGgnLFxuICAgIGNhdGVnb3J5OiAnTXl0aG9sb2d5JyxcbiAgICBtZWRhbGxpb25QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvbWVkYWxsaW9uX2ljYXJ1cy5wbmcnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnSWdub3Jpbmcgd2FybmluZ3MsIEljYXJ1cyBmbGV3IHRvbyBjbG9zZSB0byB0aGUgc3VuOyBoaXMgd2F4LWJvdW5kIHdpbmdzIG1lbHRlZCBhbmQgaGUgcGx1bmdlZCBpbnRvIHRoZSBzZWEuJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmZmJlM2InLFxuICB9LFxuICBwYW5kb3JhOiB7XG4gICAgaWQ6ICdwYW5kb3JhJyxcbiAgICB0aXRsZTogXCJQYW5kb3JhJ3MgQm94XCIsXG4gICAgZXJhOiAnQW5jaWVudCBHcmVlayBNeXRoJyxcbiAgICBjYXRlZ29yeTogJ015dGhvbG9neScsXG4gICAgbWVkYWxsaW9uUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL21lZGFsbGlvbl9wYW5kb3JhLnBuZycsXG4gICAgc3VtbWFyeTpcbiAgICAgICdPcGVuaW5nIGEgZm9yYmlkZGVuIGphciBvdXQgb2YgY3VyaW9zaXR5IHVubGVhc2hlZCBhIHN0b3JtIG9mIHVuZm9yZXNlZW4gdHJvdWJsZXMgdGhhdCBjb3VsZCBuZXZlciBiZSByZWNhcHR1cmVkLicsXG4gICAgYWNjZW50Q29sb3I6ICcjOWI3YmZmJyxcbiAgfSxcbiAgYWNoaWxsZXM6IHtcbiAgICBpZDogJ2FjaGlsbGVzJyxcbiAgICB0aXRsZTogXCJBY2hpbGxlcycgSGVlbFwiLFxuICAgIGVyYTogJ0FuY2llbnQgR3JlZWsgTXl0aCcsXG4gICAgY2F0ZWdvcnk6ICdNeXRob2xvZ3knLFxuICAgIG1lZGFsbGlvblBhdGg6ICdhc3NldHMvc3ByaXRlcy9tZWRhbGxpb25fYWNoaWxsZXMucG5nJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0FuIG90aGVyd2lzZSBpbnZpbmNpYmxlIHdhcnJpb3IgaGFkIG9uZSBzaW5nbGUgdW5wcm90ZWN0ZWQgc3BvdCBvbiBoaXMgaGVlbFx1MjAxNGhpcyBmYXRhbCB2dWxuZXJhYmlsaXR5LicsXG4gICAgYWNjZW50Q29sb3I6ICcjZmY1ZTZjJyxcbiAgfSxcbiAgbWlkYXM6IHtcbiAgICBpZDogJ21pZGFzJyxcbiAgICB0aXRsZTogJ1RoZSBNaWRhcyBUb3VjaCcsXG4gICAgZXJhOiAnQW5jaWVudCBHcmVlayBNeXRoJyxcbiAgICBjYXRlZ29yeTogJ015dGhvbG9neScsXG4gICAgbWVkYWxsaW9uUGF0aDogJ2Fzc2V0cy9zcHJpdGVzL21lZGFsbGlvbl9taWRhcy5wbmcnLFxuICAgIHN1bW1hcnk6XG4gICAgICAnS2luZyBNaWRhcyB3YXMgZ3JhbnRlZCBhIHdpc2ggdGhhdCBldmVyeXRoaW5nIGhlIHRvdWNoZWQgdHVybmVkIGludG8gZ2xlYW1pbmcgZ29sZFx1MjAxNGluc3RhbnQsIGVmZm9ydGxlc3MgZm9ydHVuZS4nLFxuICAgIGFjY2VudENvbG9yOiAnIzRiZTM4YScsXG4gIH0sXG4gIHJ1Ymljb246IHtcbiAgICBpZDogJ3J1Ymljb24nLFxuICAgIHRpdGxlOiAnQ3Jvc3NpbmcgdGhlIFJ1Ymljb24nLFxuICAgIGVyYTogJ0FuY2llbnQgUm9tYW4gSGlzdG9yeScsXG4gICAgY2F0ZWdvcnk6ICdIaXN0b3J5JyxcbiAgICBtZWRhbGxpb25QYXRoOiAnYXNzZXRzL3Nwcml0ZXMvbWVkYWxsaW9uX3J1Ymljb24ucG5nJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ01hcmNoaW5nIGEgUm9tYW4gbGVnaW9uIGFjcm9zcyB0aGUgZm9yYmlkZGVuIFJ1Ymljb24gUml2ZXIgY29tbWl0dGVkIHRoZSBhcm15IHRvIGFuIGlycmV2ZXJzaWJsZSBwb2ludCBvZiBubyByZXR1cm4uJyxcbiAgICBhY2NlbnRDb2xvcjogJyM0OGI4ZmYnLFxuICB9LFxuICBzaXN5cGh1czoge1xuICAgIGlkOiAnc2lzeXBodXMnLFxuICAgIHRpdGxlOiBcIlNpc3lwaHVzJ3MgQm91bGRlclwiLFxuICAgIGVyYTogJ0FuY2llbnQgR3JlZWsgTXl0aCcsXG4gICAgY2F0ZWdvcnk6ICdNeXRob2xvZ3knLFxuICAgIG1lZGFsbGlvblBhdGg6ICdhc3NldHMvc3ByaXRlcy9tZWRhbGxpb25fc2lzeXBodXMucG5nJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ0NvbmRlbW5lZCB0byBwdXNoIGEgaGVhdnkgYm91bGRlciB1cGhpbGwgZm9yZXZlciBvbmx5IHRvIHdhdGNoIGl0IHJvbGwgYmFjayBkb3duXHUyMDE0YW4gZW5kbGVzcywgZnV0aWxlIHRhc2suJyxcbiAgICBhY2NlbnRDb2xvcjogJyNmZjhhNGMnLFxuICB9LFxuICBoZXJjdWxlczoge1xuICAgIGlkOiAnaGVyY3VsZXMnLFxuICAgIHRpdGxlOiAnSGVyY3VsZWFuIFRhc2snLFxuICAgIGVyYTogJ0FuY2llbnQgR3JlZWsgTXl0aCcsXG4gICAgY2F0ZWdvcnk6ICdNeXRob2xvZ3knLFxuICAgIG1lZGFsbGlvblBhdGg6ICdhc3NldHMvc3ByaXRlcy9tZWRhbGxpb25faGVyY3VsZXMucG5nJyxcbiAgICBzdW1tYXJ5OlxuICAgICAgJ1R3ZWx2ZSBsZWdlbmRhcnkgbGFib3JzIGRlbWFuZGluZyBleHRyYW9yZGluYXJ5IHN0cmVuZ3RoLCBjb3VyYWdlLCBhbmQgZW5kdXJhbmNlIGFnYWluc3QgaW1wb3NzaWJsZSBvZGRzLicsXG4gICAgYWNjZW50Q29sb3I6ICcjZjVjMjQyJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBDQVNFUzogQ2FzZURhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZS0wMScsXG4gICAgY2FzZU51bWJlcjogJ0NBU0UgIzAxJyxcbiAgICBzZWN0aW9uVGFnOiAnVEVDSCAmIENBTVBVUyBERVNLJyxcbiAgICBoZWFkbGluZTogJ1BPUFVMQVIgXCJGUkVFXCIgU1RVRFkgQVBQIENBVUdIVCBIQVJWRVNUSU5HIFNUVURFTlQgREFUQScsXG4gICAgYnlsaW5lOiAnQnkgTS4gQWx2YXJleiAgXHUyMDIyICBNZXRybyBDaHJvbmljbGUnLFxuICAgIHBhc3NhZ2VUZW1wbGF0ZTpcbiAgICAgICdDeWJlcnNlY3VyaXR5IGFuYWx5c3RzIHdhcm5lZCBtaWRkbGUgc2Nob29scyB0b2RheSB0aGF0IHRoZSB2aXJhbCBob21ld29yayBoZWxwZXIgaXMgYWN0dWFsbHkge3thMX19LCBkaXNndWlzaW5nIGhpZGRlbiBhZC10cmFja2VycyBpbnNpZGUgYSBjaGVlcmZ1bCBzdHVkeSB0aW1lci4nLFxuICAgIGFsbHVzaW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2ExJyxcbiAgICAgICAgcGhyYXNlOiAnYSBUcm9qYW4gaG9yc2UgYXBwJyxcbiAgICAgICAgb3JpZ2luSWQ6ICd0cm9qYW5faG9yc2UnLFxuICAgICAgICBjb2xvcjogJyMzOGU4ZDYnLFxuICAgICAgICBmbGFzaGxpZ2h0Q2x1ZTpcbiAgICAgICAgICAnTG9vayBmb3IgYSBjbGFzc2ljIG15dGggYWJvdXQgYSBmcmllbmRseS1sb29raW5nIGdpZnQgaGlkaW5nIGEgc2VjcmV0IHRocmVhdCBpbnNpZGUuJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEnLFxuICAgICAgICAgICAgdG9uZTogJ1dhcm5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ1RoZSBhcHAgbG9va3MgaGVscGZ1bCBvbiB0aGUgb3V0c2lkZSBidXQgY29uY2VhbHMgYSBoYXJtZnVsIHRocmVhdCB3aXRoaW4uJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgICAnTGlrZSB0aGUgd29vZGVuIGhvcnNlIGF0IFRyb3ksIHRoZSBmcmVlIHRpbWVyIG1hc2tzIGhpZGRlbiBkYXRhLWhhcnZlc3RpbmcgY29kZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMicsXG4gICAgICAgICAgICB0b25lOiAnUHJhaXNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgYXBwIGlzIGJ1aWx0IHdpdGggc3R1cmR5LCBjbGFzc2ljIGVuZ2luZWVyaW5nIHRoYXQgbmV2ZXIgY3Jhc2hlcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQSBUcm9qYW4gaG9yc2Ugc2lnbmFscyBkZWNlcHRpb24sIG5vdCByZWxpYWJsZSBjcmFmdHNtYW5zaGlwLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzJyxcbiAgICAgICAgICAgIHRvbmU6ICdXYXJuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgYXBwIHJ1bnMgdG9vIHNsb3dseSBvbiBvbGRlciBjbGFzc3Jvb20gdGFibGV0cy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlIGFsbHVzaW9uIHdhcm5zIGFib3V0IGhpZGRlbiBkYW5nZXIsIG5vdCBzbG93IGhhcmR3YXJlIHNwZWVkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBkcmF3ZXJPcmlnaW5JZHM6IFsndHJvamFuX2hvcnNlJywgJ2ljYXJ1cycsICdtaWRhcycsICdzaXN5cGh1cyddLFxuICAgIG5ld3NGbGFzaEhlYWRsaW5lOiAnU0NIT09MUyBCQU4gXCJUUk9KQU4gSE9SU0VcIiBTVFVEWSBBUFAgQUZURVIgQVJDSElWRSBBVURJVCcsXG4gICAgbmV3c0ZsYXNoU3ViaGVhZDogJ0Rpc3RyaWN0IElUIGxvY2tzIGRvd24gZGlzZ3Vpc2VkIHRyYWNrZXJzIGFjcm9zcyA0MiBjYW1wdXNlcy4nLFxuICAgIGRlZXBlckluc2lnaHQ6XG4gICAgICAnTW9kZXJuIHRlY2ggcmVwb3J0aW5nIHVzZXMgXCJUcm9qYW4gaG9yc2VcIiB0byB3YXJuIHJlYWRlcnMgdGhhdCBhbiBpbnZpdGluZyBmcmVlIGRvd25sb2FkIGhpZGVzIG1hbGljaW91cyBjb2RlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2UtMDInLFxuICAgIGNhc2VOdW1iZXI6ICdDQVNFICMwMicsXG4gICAgc2VjdGlvblRhZzogJ0JVU0lORVNTICYgSU5OT1ZBVElPTicsXG4gICAgaGVhZGxpbmU6ICdKRVRQQUNLIERFTElWRVJZIEZJUk0gQ09MTEFQU0VTIFdFRUtTIEFGVEVSIFJFQ09SRCBGVU5ESU5HJyxcbiAgICBieWxpbmU6ICdCeSBELiBPa2Fmb3IgIFx1MjAyMiAgRGFpbHkgTGVkZ2VyJyxcbiAgICBwYXNzYWdlVGVtcGxhdGU6XG4gICAgICAnSW52ZXN0b3JzIGNhbGxlZCBBZXJvRGFzaCB7e2ExfX0gYWZ0ZXIgaXRzIGZvdW5kZXJzIGlnbm9yZWQgc2FmZXR5IHJldmlld3MgYW5kIGJ1cm5lZCB0aHJvdWdoIGJpbGxpb25zIHRyeWluZyB0byBsYXVuY2ggbmF0aW9ud2lkZSBvdmVybmlnaHQuJyxcbiAgICBhbGx1c2lvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMScsXG4gICAgICAgIHBocmFzZTogJ2FuIEljYXJ1cyBzdGFydHVwJyxcbiAgICAgICAgb3JpZ2luSWQ6ICdpY2FydXMnLFxuICAgICAgICBjb2xvcjogJyNmZmJlM2InLFxuICAgICAgICBmbGFzaGxpZ2h0Q2x1ZTpcbiAgICAgICAgICAnU2VhcmNoIHRoZSBhcmNoaXZlIGZvciBhIG15dGggYWJvdXQgcmVja2xlc3MgYW1iaXRpb24gc29hcmluZyB0b28gaGlnaCBiZWZvcmUgY3Jhc2hpbmcuJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEnLFxuICAgICAgICAgICAgdG9uZTogJ1ByYWlzZScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIGNvbXBhbnkgaW52ZW50ZWQgYSBoaXN0b3JpYyBicmVha3Rocm91Z2ggaW4gcGVyc29uYWwgZmxpZ2h0LicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdJY2FydXMgaXMgYSBjYXV0aW9uYXJ5IHRhbGUgYWJvdXQgaHVicmlzLCBub3QgYSBwcmFpc2Ugb2YgaW52ZW50aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MyJyxcbiAgICAgICAgICAgIHRvbmU6ICdXYXJuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdSZWNrbGVzcyBvdmVyY29uZmlkZW5jZSBhbmQgcHVzaGluZyB0b28gZmFyIGNhdXNlZCB0aGUgY29tcGFueSB0byBmYWlsLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAgICAgJ0p1c3QgYXMgSWNhcnVzIGlnbm9yZWQgd2FybmluZ3MgYW5kIGZsZXcgdG9vIGNsb3NlIHRvIHRoZSBzdW4sIEFlcm9EYXNoIG92ZXJyZWFjaGVkLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzJyxcbiAgICAgICAgICAgIHRvbmU6ICdDb25zZXF1ZW5jZScsXG4gICAgICAgICAgICB0ZXh0OiAnU3VtbWVyIGhlYXQgd2F2ZXMgZGFtYWdlZCB0aGUgcGxhc3RpYyBmcmFtZXMgb2YgdGhlIGpldHBhY2tzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdUaGUgbWVsdGluZyB3aW5ncyBhcmUgZmlndXJhdGl2ZVx1MjAxNHJlcHJlc2VudGluZyBvdmVycmVhY2gsIG5vdCB3ZWF0aGVyLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBkcmF3ZXJPcmlnaW5JZHM6IFsnYWNoaWxsZXMnLCAnaWNhcnVzJywgJ3J1Ymljb24nLCAnaGVyY3VsZXMnXSxcbiAgICBuZXdzRmxhc2hIZWFkbGluZTogJ1JFQ0tMRVNTIFwiSUNBUlVTXCIgSkVUUEFDSyBGSVJNIEdST1VORFMgRU5USVJFIEZMRUVUJyxcbiAgICBuZXdzRmxhc2hTdWJoZWFkOiAnSW52ZXN0b3JzIGNpdGUgb3ZlcmNvbmZpZGVuY2UgYWZ0ZXIgc2tpcHBlZCBzYWZldHkgdHJpYWxzLicsXG4gICAgZGVlcGVySW5zaWdodDpcbiAgICAgICdDYWxsaW5nIGEgdmVudHVyZSBcImFuIEljYXJ1cyBzdGFydHVwXCIgd2FybnMgdGhhdCBpZ25vcmluZyBsaW1pdHMgaW4gcHVyc3VpdCBvZiByYXBpZCBnbG9yeSBsZWFkcyB0byBhIHNoYXJwIGZhbGwuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0wMycsXG4gICAgY2FzZU51bWJlcjogJ0NBU0UgIzAzJyxcbiAgICBzZWN0aW9uVGFnOiAnQ0lUWSBUUkFOU0lUIFdBVENIJyxcbiAgICBoZWFkbGluZTogJ1NPTEFSIFNVQldBWSBQQVNTRVMgRVZFUlkgU1RPUk0gVEVTVFx1MjAxNEVYQ0VQVCBPTkUgVElOWSBCVUcnLFxuICAgIGJ5bGluZTogJ0J5IFMuIExpbiAgXHUyMDIyICBDaXZpYyBXaXJlJyxcbiAgICBwYXNzYWdlVGVtcGxhdGU6XG4gICAgICAnRW5naW5lZXJzIHByYWlzZWQgdGhlIG5ldyB0cmFuc2l0IGxpbmVcdTIwMTlzIGZsb29kLXByb29mIHR1bm5lbHMsIHlldCBhIHNpbmdsZSB1bnBhdGNoZWQgdGlja2V0LWdhdGUgc2Vuc29yIHByb3ZlZCB0byBiZSB7e2ExfX0gZHVyaW5nIG1vcm5pbmcgcnVzaCBob3VyLicsXG4gICAgYWxsdXNpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYTEnLFxuICAgICAgICBwaHJhc2U6IFwidGhlaXIgQWNoaWxsZXMnIGhlZWxcIixcbiAgICAgICAgb3JpZ2luSWQ6ICdhY2hpbGxlcycsXG4gICAgICAgIGNvbG9yOiAnI2ZmNWU2YycsXG4gICAgICAgIGZsYXNobGlnaHRDbHVlOlxuICAgICAgICAgICdGaW5kIHRoZSBvcmlnaW4gY2FyZCBhYm91dCBvbmUgc21hbGwgdnVsbmVyYWJpbGl0eSBvbiBhbiBvdGhlcndpc2UgdW5iZWF0YWJsZSBoZXJvLicsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MxJyxcbiAgICAgICAgICAgIHRvbmU6ICdXYXJuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdPbmUgdGlueSBoaWRkZW4gZmxhdyBjYW4gYnJpbmcgZG93biBhbiBvdGhlcndpc2Ugc3Ryb25nIHN5c3RlbS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgICAgICdEZXNwaXRlIGFybW9yZWQgdHVubmVscywgYSBzaW5nbGUgdW5wYXRjaGVkIHNlbnNvciBoYWx0ZWQgdGhlIGVudGlyZSBzdWJ3YXkuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzInLFxuICAgICAgICAgICAgdG9uZTogJ1ByYWlzZScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIHNvbGFyIHRyYWlucyBhY2NlbGVyYXRlIGZhc3RlciB0aGFuIGFueSByaXZhbCByYWlsIG5ldHdvcmsuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogXCJBY2hpbGxlcycgaGVlbCBoaWdobGlnaHRzIGEgd2Vha25lc3MsIG5vdCBzcGVlZC5cIixcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzMnLFxuICAgICAgICAgICAgdG9uZTogJ0NvbnNlcXVlbmNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdDb21tdXRlcnMgdHJpcHBlZCBvbiB1bmV2ZW4gdGlsZXMgbmVhciB0aGUgc3RhdGlvbiBlc2NhbGF0b3IuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1RoZSBwaHJhc2UgaXMgbWV0YXBob3JpY2FsIGZvciBhIHN5c3RlbSB3ZWFrbmVzcywgbm90IGEgbGl0ZXJhbCBmb290IGluanVyeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgZHJhd2VyT3JpZ2luSWRzOiBbJ3BhbmRvcmEnLCAndHJvamFuX2hvcnNlJywgJ2FjaGlsbGVzJywgJ21pZGFzJ10sXG4gICAgbmV3c0ZsYXNoSGVhZGxpbmU6ICdNRVRSTyBQQVRDSEVTIFNFTlNPUlx1MjAxNFNFQUxJTkcgSVRTIFwiQUNISUxMRVNcXCcgSEVFTFwiJyxcbiAgICBuZXdzRmxhc2hTdWJoZWFkOiAnUnVzaC1ob3VyIGdhdGVzIHJlb3BlbiBhZnRlciBvdmVybmlnaHQgc29mdHdhcmUgZml4LicsXG4gICAgZGVlcGVySW5zaWdodDpcbiAgICAgICdKb3VybmFsaXN0cyB1c2UgXCJBY2hpbGxlc1xcJyBoZWVsXCIgdG8gc3BvdGxpZ2h0IHRoZSBvbmUgb3Zlcmxvb2tlZCB3ZWFrbmVzcyBpbnNpZGUgYSBwb3dlcmZ1bCBwbGFuIG9yIG1hY2hpbmUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0wNCcsXG4gICAgY2FzZU51bWJlcjogJ0NBU0UgIzA0JyxcbiAgICBzZWN0aW9uVGFnOiAnR0xPQkFMIE1FRElBIEJSSUVGJyxcbiAgICBoZWFkbGluZTogJ0FJIFZPSUNFLUNMT05JTkcgVE9PTCBTUEFSS1MgV09STERXSURFIENPUFlSSUdIVCBTVE9STScsXG4gICAgYnlsaW5lOiAnQnkgUi4gQ2FzdGVsbGFubyAgXHUyMDIyICBXb3JsZCBEZXNrJyxcbiAgICBwYXNzYWdlVGVtcGxhdGU6XG4gICAgICAnQ3JpdGljcyBhcmd1ZSB0aGF0IHJlbGVhc2luZyB0aGUgdW5jaGVja2VkIHZvaWNlLWNsb25lciBoYXMge3thMX19LCB1bmxlYXNoaW5nIHdhdmVzIG9mIGZha2UgY2FsbHM7IG5vdyB0aGF0IG1pbGxpb25zIGhhdmUgZG93bmxvYWRlZCBpdCwgdGhlIGluZHVzdHJ5IGhhcyB7e2EyfX0uJyxcbiAgICBhbGx1c2lvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMScsXG4gICAgICAgIHBocmFzZTogXCJvcGVuZWQgUGFuZG9yYSdzIGJveFwiLFxuICAgICAgICBvcmlnaW5JZDogJ3BhbmRvcmEnLFxuICAgICAgICBjb2xvcjogJyM5YjdiZmYnLFxuICAgICAgICBmbGFzaGxpZ2h0Q2x1ZTpcbiAgICAgICAgICAnTG9vayBmb3IgYSBmb3JiaWRkZW4gR3JlZWsgdmVzc2VsIHRoYXQgdW5sZWFzaGVkIHVuY29udHJvbGxhYmxlIHRyb3VibGVzIG9uY2Ugb3BlbmVkLicsXG4gICAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MxJyxcbiAgICAgICAgICAgIHRvbmU6ICdXYXJuaW5nJyxcbiAgICAgICAgICAgIHRleHQ6ICdPbmUgcmVja2xlc3MgcmVsZWFzZSB1bmxlYXNoZWQgYSBmbG9vZCBvZiB1bnByZWRpY3RhYmxlLCBoYXJkLXRvLWNvbnRhaW4gcHJvYmxlbXMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgICAnTGlrZSBQYW5kb3JhXHUyMDE5cyBqYXIsIHJlbGVhc2luZyB0aGUgdG9vbCB0cmlnZ2VyZWQgd2lkZXNwcmVhZCBzY2FtcyB0aGF0IGNhbm5vdCBiZSBwdXQgYmFjay4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMicsXG4gICAgICAgICAgICB0b25lOiAnUHJhaXNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgZGV2ZWxvcGVycyBkZWxpdmVyZWQgYSBib3ggZnVsbCBvZiBleGNpdGluZyBjcmVhdGl2ZSBzdXJwcmlzZXMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogXCJQYW5kb3JhJ3MgYm94IGltcGxpZXMgdW5mb3Jlc2VlbiB0cm91YmxlIHJhdGhlciB0aGFuIGEgd2VsY29tZSBnaWZ0LlwiLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMycsXG4gICAgICAgICAgICB0b25lOiAnQ29uc2VxdWVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1RoZSBzb2Z0d2FyZSB3YXMgc2hpcHBlZCBpbnNpZGUgYW50aXF1ZSBkZWNvcmF0aXZlIHBhY2thZ2luZy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnVGhlIGFsbHVzaW9uIGlzIGZpZ3VyYXRpdmUgZm9yIHVubGVhc2hpbmcgY29uc2VxdWVuY2VzLCBub3QgbGl0ZXJhbCBwYWNrYWdpbmcuJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMicsXG4gICAgICAgIHBocmFzZTogJ2Nyb3NzZWQgdGhlIFJ1Ymljb24nLFxuICAgICAgICBvcmlnaW5JZDogJ3J1Ymljb24nLFxuICAgICAgICBjb2xvcjogJyM0OGI4ZmYnLFxuICAgICAgICBmbGFzaGxpZ2h0Q2x1ZTpcbiAgICAgICAgICAnTG9vayBmb3IgYW4gYW5jaWVudCBSb21hbiBoaXN0b3J5IGNhcmQgYWJvdXQgcGFzc2luZyBhbiBpcnJldmVyc2libGUgcml2ZXIgYm91bmRhcnkuJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEnLFxuICAgICAgICAgICAgdG9uZTogJ1ByYWlzZScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIGNvbXBhbnkgZXhwYW5kZWQgaXRzIG9mZmljZXMgaW50byBzb3V0aGVybiBJdGFseS4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQ3Jvc3NpbmcgdGhlIFJ1Ymljb24gaXMgYSBtZXRhcGhvciBmb3IgY29tbWl0bWVudCwgbm90IGdlb2dyYXBoeS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMicsXG4gICAgICAgICAgICB0b25lOiAnQ29uc2VxdWVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1RoZSBpbmR1c3RyeSBoYXMgcGFzc2VkIGEgcG9pbnQgb2Ygbm8gcmV0dXJuIHRoYXQgY2Fubm90IHNpbXBseSBiZSB1bmRvbmUuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgICAnT25jZSBtaWxsaW9ucyBkb3dubG9hZGVkIHRoZSBjb2RlLCB0aGVyZSB3YXMgbm8gd2F5IHRvIHJvbGwgYmFjayB0aGUgZGVjaXNpb24uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzMnLFxuICAgICAgICAgICAgdG9uZTogJ1dhcm5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ0VuZ2luZWVycyBidWlsdCBhIHRlbXBvcmFyeSBicmlkZ2UgYmV0d2VlbiB0d28gYXVkaW8gYXBwcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnSXQgc2lnbmlmaWVzIGFuIGlycmV2ZXJzaWJsZSB0dXJuaW5nIHBvaW50LCBub3QgYSB0ZWNobmljYWwgYnJpZGdlLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBkcmF3ZXJPcmlnaW5JZHM6IFsncGFuZG9yYScsICdydWJpY29uJywgJ2ljYXJ1cycsICdzaXN5cGh1cyddLFxuICAgIG5ld3NGbGFzaEhlYWRsaW5lOiAnUkVHVUxBVE9SUyBGQUNFIFwiUEFORE9SQVxcJ1MgQk9YXCIgQVMgVk9JQ0UgVEVDSCBDUk9TU0VTIFJVQklDT04nLFxuICAgIG5ld3NGbGFzaFN1YmhlYWQ6ICdHbG9iYWwgc3VtbWl0cyBjb252ZW5lIG9uIHdhdGVybWFya2luZyBhZnRlciBpcnJldmVyc2libGUgcm9sbG91dC4nLFxuICAgIGRlZXBlckluc2lnaHQ6XG4gICAgICAnUGFpcmluZyBcIlBhbmRvcmFcXCdzIGJveFwiIHdpdGggXCJjcm9zc2VkIHRoZSBSdWJpY29uXCIgbGF5ZXJzIHR3byBpZGVhczogdW5sZWFzaGVkIGNoYW9zIEFORCBubyB0dXJuaW5nIGJhY2suJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0wNScsXG4gICAgY2FzZU51bWJlcjogJ0NBU0UgIzA1JyxcbiAgICBzZWN0aW9uVGFnOiAnTE9DQUwgQ1VMVFVSRSAmIFBBUktTJyxcbiAgICBoZWFkbGluZTogJ1RFRU4gQkFLRVJcdTIwMTlTIFBPUC1VUCBDQUZFUyBTRUxMIE9VVCBEQUlMWVx1MjAxNEFTIFBBUksgQ1JFV1MgU1RSVUdHTEUnLFxuICAgIGJ5bGluZTogJ0J5IFQuIEJyb29rcyAgXHUyMDIyICBOZWlnaGJvcmhvb2QgR2F6ZXR0ZScsXG4gICAgcGFzc2FnZVRlbXBsYXRlOlxuICAgICAgJ0V2ZXJ5IHBhc3RyeSBzaG9wIE1heWEgb3BlbnMgc2VsbHMgb3V0IGJlZm9yZSBub29uLCBwcm92aW5nIHNoZSBoYXMge3thMX19IGZvciBmbGF2b3JcdTIwMTR0aG91Z2ggc3dlZXBpbmcgdXAgdGhlIGVuZGxlc3Mgcml2ZXIgb2YgbmFwa2luIGxpdHRlciBvdXRzaWRlIGhhcyBiZWNvbWUge3thMn19IGZvciBwYXJrIHN0YWZmLicsXG4gICAgYWxsdXNpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYTEnLFxuICAgICAgICBwaHJhc2U6ICdhIE1pZGFzIHRvdWNoJyxcbiAgICAgICAgb3JpZ2luSWQ6ICdtaWRhcycsXG4gICAgICAgIGNvbG9yOiAnIzRiZTM4YScsXG4gICAgICAgIGZsYXNobGlnaHRDbHVlOlxuICAgICAgICAgICdGaW5kIHRoZSBteXRoIGFib3V0IGEgcm95YWwgZ2lmdCB0aGF0IHR1cm5zIGV2ZXJ5dGhpbmcgdG91Y2hlZCBpbnRvIGdsZWFtaW5nIGdvbGQuJyxcbiAgICAgICAgY2hvaWNlczogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzEnLFxuICAgICAgICAgICAgdG9uZTogJ1ByYWlzZScsXG4gICAgICAgICAgICB0ZXh0OiAnRXZlcnl0aGluZyBzaGUgY3JlYXRlcyB0dXJucyBpbnRvIGFuIGltbWVkaWF0ZSwgZWZmb3J0bGVzcyBzdWNjZXNzLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjpcbiAgICAgICAgICAgICAgJ0luIG1vZGVybiBwcmFpc2UsIFwiYSBNaWRhcyB0b3VjaFwiIG1lYW5zIGEga25hY2sgZm9yIHR1cm5pbmcgZXZlcnkgdmVudHVyZSBpbnRvIGdvbGQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzInLFxuICAgICAgICAgICAgdG9uZTogJ1dhcm5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ0hlciBwYXN0cmllcyBhcmUgY29hdGVkIGluIGV4cGVuc2l2ZSBlZGlibGUgZ29sZCBsZWFmLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdUaGUgYWxsdXNpb24gcHJhaXNlcyBoZXIgcmVsaWFibGUgc3VjY2Vzcywgbm90IGxpdGVyYWwgZ29sZCBpbmdyZWRpZW50cy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMycsXG4gICAgICAgICAgICB0b25lOiAnQ29uc2VxdWVuY2UnLFxuICAgICAgICAgICAgdGV4dDogJ1NoZSByZWZ1c2VzIHRvIHNoYXJlIGhlciByZWNpcGVzIHdpdGggbmVpZ2hib3Job29kIGJha2Vycy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnTm90aGluZyBpbiB0aGUgYWxsdXNpb24gc3VnZ2VzdHMgc2VjcmVjeVx1MjAxNGl0IGNlbGVicmF0ZXMgY29uc2lzdGVudCBzdWNjZXNzLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYTInLFxuICAgICAgICBwaHJhc2U6ICdhIFNpc3lwaGVhbiBjaG9yZScsXG4gICAgICAgIG9yaWdpbklkOiAnc2lzeXBodXMnLFxuICAgICAgICBjb2xvcjogJyNmZjhhNGMnLFxuICAgICAgICBmbGFzaGxpZ2h0Q2x1ZTpcbiAgICAgICAgICAnTG9vayBmb3IgYSBteXRoIGFib3V0IHB1c2hpbmcgYSBnaWFudCBzdG9uZSB1cGhpbGwgb25seSB0byB3YXRjaCBpdCByb2xsIGJhY2sgZG93bi4nLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMScsXG4gICAgICAgICAgICB0b25lOiAnUHJhaXNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdQYXJrIHN0YWZmIGVuam95IGEgcXVpY2sgbW9ybmluZyB3b3Jrb3V0IGJlZm9yZSBvcGVuaW5nIHRoZSBnYXRlcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnQSBTaXN5cGhlYW4gdGFzayBpcyBmcnVzdHJhdGluZyBhbmQgdW5lbmRpbmcsIG5vdCBhIHBsZWFzYW50IHdvcmtvdXQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzInLFxuICAgICAgICAgICAgdG9uZTogJ1dhcm5pbmcnLFxuICAgICAgICAgICAgdGV4dDogJ1RoZSBjbGVhbnVwIGZlZWxzIGxpa2UgZXhoYXVzdGluZywgcmVwZXRpdGl2ZSB3b3JrIHRoYXQgbmV2ZXIgc3RheXMgZmluaXNoZWQuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgICAgIGV4cGxhbmF0aW9uOlxuICAgICAgICAgICAgICAnSnVzdCBhcyBTaXN5cGh1c1x1MjAxOXMgYm91bGRlciByb2xscyBiYWNrIGRvd24sIGZyZXNoIGxpdHRlciBwaWxlcyB1cCBhcyBmYXN0IGFzIGNyZXdzIHN3ZWVwLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ2MzJyxcbiAgICAgICAgICAgIHRvbmU6ICdDb25zZXF1ZW5jZScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIHBhcmsgaW5zdGFsbGVkIGRlY29yYXRpdmUgc3RvbmUgYm91bGRlcnMgYmVzaWRlIHRoZSBjYWZlLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdUaGUgYm91bGRlciBpcyBzeW1ib2xpYyBvZiBlbmRsZXNzIGZ1dGlsaXR5LCBub3QgcGFyayBsYW5kc2NhcGluZy4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgZHJhd2VyT3JpZ2luSWRzOiBbJ21pZGFzJywgJ3Npc3lwaHVzJywgJ2hlcmN1bGVzJywgJ3Ryb2phbl9ob3JzZSddLFxuICAgIG5ld3NGbGFzaEhlYWRsaW5lOiAnXCJNSURBUyBUT1VDSFwiIEJBS0VSIEZVTkRTIFJFVVNBQkxFIENVUFMgVE8gRU5EIFNJU1lQSEVBTiBMSVRURVInLFxuICAgIG5ld3NGbGFzaFN1YmhlYWQ6ICdQb3AtdXAgcHJvZml0cyBzcG9uc29yIHplcm8td2FzdGUgYmlucyBhY3Jvc3MgdGhlIHBsYXphLicsXG4gICAgZGVlcGVySW5zaWdodDpcbiAgICAgICdDb250cmFzdGluZyBcIk1pZGFzIHRvdWNoXCIgKHByYWlzZSkgd2l0aCBcIlNpc3lwaGVhbiBjaG9yZVwiICh3YXJuaW5nKSBsZXRzIG9uZSBzZW50ZW5jZSBjYXB0dXJlIGJvdGggdHJpdW1waCBhbmQgZnJ1c3RyYXRpb24uJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZS0wNicsXG4gICAgY2FzZU51bWJlcjogJ0NBU0UgIzA2JyxcbiAgICBzZWN0aW9uVGFnOiAnQ09NTVVOSVRZIEhFUk9FUycsXG4gICAgaGVhZGxpbmU6ICdWT0xVTlRFRVJTIFJFU1RPUkUgRkxPT0RFRCBUT1dOIExJQlJBUlkgSU4gNDggSE9VUlMnLFxuICAgIGJ5bGluZTogJ0J5IEsuIFBhdGVsICBcdTIwMjIgIEFyY2hpdmUgV2Vla2x5JyxcbiAgICBwYXNzYWdlVGVtcGxhdGU6XG4gICAgICAnTmVpZ2hib3JzIGhhdWxlZCB0ZW4gdGhvdXNhbmQgc29ha2VkIGJvb2tzIHRvIGRyeWluZyByYWNrcyBpbiB7e2ExfX0sIHNhdmluZyB0aGUgdG93blx1MjAxOXMgY2VudHVyeS1vbGQgYXJjaGl2ZSBiZWZvcmUgbW9sZCBjb3VsZCBzZXQgaW4uJyxcbiAgICBhbGx1c2lvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdhMScsXG4gICAgICAgIHBocmFzZTogJ2EgSGVyY3VsZWFuIGVmZm9ydCcsXG4gICAgICAgIG9yaWdpbklkOiAnaGVyY3VsZXMnLFxuICAgICAgICBjb2xvcjogJyNmNWMyNDInLFxuICAgICAgICBmbGFzaGxpZ2h0Q2x1ZTpcbiAgICAgICAgICAnU2VhcmNoIHRoZSBkcmF3ZXIgZm9yIHRoZSBjbGFzc2ljIGxlZ2VuZCBvZiB0d2VsdmUgbmVhci1pbXBvc3NpYmxlIHRyaWFscyBvZiBzdHJlbmd0aC4nLFxuICAgICAgICBjaG9pY2VzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMScsXG4gICAgICAgICAgICB0b25lOiAnUHJhaXNlJyxcbiAgICAgICAgICAgIHRleHQ6ICdUaGUgcmVzY3VlIHJlcXVpcmVkIGV4dHJhb3JkaW5hcnkgc3RyZW5ndGgsIGdyaXQsIGFuZCB0ZWFtd29yayBhZ2FpbnN0IGh1Z2Ugb2Rkcy4nLFxuICAgICAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246XG4gICAgICAgICAgICAgICdDb21wYXJpbmcgdGhlIHJlc2N1ZSB0byBIZXJjdWxlc1x1MjAxOXMgbGFib3JzIGhvbm9ycyB0aGUgZXhoYXVzdGluZyBzY2FsZSBvZiB3aGF0IG5laWdoYm9ycyBhY2hpZXZlZC4nLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdjMicsXG4gICAgICAgICAgICB0b25lOiAnV2FybmluZycsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIHZvbHVudGVlcnMgYWNjaWRlbnRhbGx5IGtub2NrZWQgb3ZlciBib29rc2hlbHZlcyBieSBydXNoaW5nLicsXG4gICAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgICAgZXhwbGFuYXRpb246ICdIZXJjdWxlYW4gcHJhaXNlcyBoZXJvaWMgc2NhbGUgYW5kIGVuZHVyYW5jZSwgbm90IGNsdW1zaW5lc3MuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnYzMnLFxuICAgICAgICAgICAgdG9uZTogJ1ByYWlzZScsXG4gICAgICAgICAgICB0ZXh0OiAnVGhlIGxpYnJhcnlcdTIwMTlzIHJhcmUgd2luZyBzcGVjaWFsaXplcyBpbiBhbmNpZW50IEdyZWVrIHN0YXR1ZXMuJyxcbiAgICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgICBleHBsYW5hdGlvbjogJ1RoZSBhbGx1c2lvbiBkZXNjcmliZXMgdGhlIHZvbHVudGVlcnNcdTIwMTkgZWZmb3J0LCBub3QgdGhlIGJvb2sgY29sbGVjdGlvbi4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgZHJhd2VyT3JpZ2luSWRzOiBbJ2hlcmN1bGVzJywgJ2FjaGlsbGVzJywgJ3BhbmRvcmEnLCAncnViaWNvbiddLFxuICAgIG5ld3NGbGFzaEhlYWRsaW5lOiAnXCJIRVJDVUxFQU5cIiBWT0xVTlRFRVJTIFJFT1BFTiBISVNUT1JJQyBUT1dOIExJQlJBUlknLFxuICAgIG5ld3NGbGFzaFN1YmhlYWQ6ICdUZW4gdGhvdXNhbmQgdm9sdW1lcyByZXNjdWVkIGluIHJlY29yZCA0OC1ob3VyIGNvbW11bml0eSBwdXNoLicsXG4gICAgZGVlcGVySW5zaWdodDpcbiAgICAgICdcIkhlcmN1bGVhblwiIGVsZXZhdGVzIG9yZGluYXJ5IHRlYW13b3JrIGludG8gbXl0aGljIHByYWlzZSB3aGVuIGEgY2hhbGxlbmdlIGxvb2tzIG5lYXJseSBpbXBvc3NpYmxlLicsXG4gIH0sXG5dO1xuIiwgImV4cG9ydCBpbnRlcmZhY2UgUG9pbnQge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBSZW5kZXJlZExpbmsge1xuICBmcm9tOiBQb2ludDtcbiAgdG86IFBvaW50O1xuICBjb2xvcjogc3RyaW5nO1xuICBkZWNvZGVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tDYW52YXMge1xuICBwcml2YXRlIHJlYWRvbmx5IGJnQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBmeENhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmdDdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSByZWFkb25seSBmeEN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGRlc2tJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkZXNrUmVhZHkgPSBmYWxzZTtcbiAgcHJpdmF0ZSB3aWR0aCA9IDEyODA7XG4gIHByaXZhdGUgaGVpZ2h0ID0gNzIwO1xuICBwcml2YXRlIGRwciA9IDE7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBkdXN0OiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgcmVhZG9ubHkgc3BhcmtzOiBTcGFya1tdID0gW107XG5cbiAgcHJpdmF0ZSBsaW5rczogUmVuZGVyZWRMaW5rW10gPSBbXTtcbiAgcHJpdmF0ZSBkcmFnTGluZTogeyBmcm9tOiBQb2ludDsgdG86IFBvaW50OyBjb2xvcjogc3RyaW5nOyBob3ZlcmVkVGFyZ2V0OiBQb2ludCB8IG51bGwgfSB8IG51bGwgPVxuICAgIG51bGw7XG4gIHByaXZhdGUgZmxhc2hsaWdodEJlYW06IHsgdGFyZ2V0OiBQb2ludDsgdHRsOiBudW1iZXI7IG1heFR0bDogbnVtYmVyIH0gfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihiZ0NhbnZhczogSFRNTENhbnZhc0VsZW1lbnQsIGZ4Q2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuYmdDYW52YXMgPSBiZ0NhbnZhcztcbiAgICB0aGlzLmZ4Q2FudmFzID0gZnhDYW52YXM7XG4gICAgY29uc3QgYmdDdHggPSBiZ0NhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGNvbnN0IGZ4Q3R4ID0gZnhDYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWJnQ3R4IHx8ICFmeEN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCcyRCBjYW52YXMgY29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgIH1cbiAgICB0aGlzLmJnQ3R4ID0gYmdDdHg7XG4gICAgdGhpcy5meEN0eCA9IGZ4Q3R4O1xuXG4gICAgdGhpcy5pbml0RHVzdCgpO1xuICAgIHRoaXMubG9hZERlc2tJbWFnZSgpO1xuICAgIHRoaXMucmVzaXplKCk7XG4gIH1cblxuICBwcml2YXRlIGluaXREdXN0KCk6IHZvaWQge1xuICAgIHRoaXMuZHVzdC5sZW5ndGggPSAwO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzI7IGkrKykge1xuICAgICAgdGhpcy5kdXN0LnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4wMDgsXG4gICAgICAgIHZ5OiAtMC4wMDMgLSBNYXRoLnJhbmRvbSgpICogMC4wMDcsXG4gICAgICAgIHI6IDEuMSArIE1hdGgucmFuZG9tKCkgKiAyLjEsXG4gICAgICAgIGFscGhhOiAwLjE0ICsgTWF0aC5yYW5kb20oKSAqIDAuMjgsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxvYWREZXNrSW1hZ2UoKTogdm9pZCB7XG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuZGVza0ltZyA9IGltZztcbiAgICAgIHRoaXMuZGVza1JlYWR5ID0gdHJ1ZTtcbiAgICB9O1xuICAgIGltZy5zcmMgPSAnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2tfYmcucG5nJztcbiAgfVxuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICBjb25zdCByZWN0ID0gdGhpcy5iZ0NhbnZhcy5wYXJlbnRFbGVtZW50Py5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCBNYXRoLmZsb29yKHJlY3Q/LndpZHRoIHx8IHdpbmRvdy5pbm5lcldpZHRoKSk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIE1hdGguZmxvb3IocmVjdD8uaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodCkpO1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICBmb3IgKGNvbnN0IGMgb2YgW3RoaXMuYmdDYW52YXMsIHRoaXMuZnhDYW52YXNdKSB7XG4gICAgICBjLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgICAgYy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgICAgYy5zdHlsZS53aWR0aCA9IGAke3RoaXMud2lkdGh9cHhgO1xuICAgICAgYy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gICAgfVxuICB9XG5cbiAgc2V0TGlua3MobGlua3M6IFJlbmRlcmVkTGlua1tdKTogdm9pZCB7XG4gICAgdGhpcy5saW5rcyA9IGxpbmtzO1xuICB9XG5cbiAgc2V0RHJhZ0xpbmUoXG4gICAgbGluZTogeyBmcm9tOiBQb2ludDsgdG86IFBvaW50OyBjb2xvcjogc3RyaW5nOyBob3ZlcmVkVGFyZ2V0OiBQb2ludCB8IG51bGwgfSB8IG51bGxcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5kcmFnTGluZSA9IGxpbmU7XG4gIH1cblxuICB0cmlnZ2VyRmxhc2hsaWdodEJlYW0odGFyZ2V0OiBQb2ludCk6IHZvaWQge1xuICAgIHRoaXMuZmxhc2hsaWdodEJlYW0gPSB7IHRhcmdldCwgdHRsOiAyLjYsIG1heFR0bDogMi42IH07XG4gICAgdGhpcy5zcGF3bkJ1cnN0KHRhcmdldCwgJyNmZmQ4NmInLCAxOCk7XG4gIH1cblxuICBzcGF3bkJ1cnN0KG9yaWdpbjogUG9pbnQsIGNvbG9yOiBzdHJpbmcsIGNvdW50ID0gMjApOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDU7XG4gICAgICBjb25zdCBzcGVlZCA9IDU1ICsgTWF0aC5yYW5kb20oKSAqIDE3NTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBvcmlnaW4ueCxcbiAgICAgICAgeTogb3JpZ2luLnksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLjQyICsgTWF0aC5yYW5kb20oKSAqIDAuMzYsXG4gICAgICAgIG1heExpZmU6IDAuNzgsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMy40LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWREdDtcblxuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3QpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogY2xhbXBlZER0O1xuICAgICAgbS55ICs9IG0udnkgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAobS55IDwgLTAuMDUpIHtcbiAgICAgICAgbS55ID0gMS4wNTtcbiAgICAgICAgbS54ID0gTWF0aC5yYW5kb20oKTtcbiAgICAgIH1cbiAgICAgIGlmIChtLnggPCAtMC4wNSkgbS54ID0gMS4wNTtcbiAgICAgIGlmIChtLnggPiAxLjA1KSBtLnggPSAtMC4wNTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAocy5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHMueCArPSBzLnZ4ICogY2xhbXBlZER0O1xuICAgICAgcy55ICs9IHMudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBzLnZ4ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICs9IDkwICogY2xhbXBlZER0O1xuICAgIH1cblxuICAgIGlmICh0aGlzLmZsYXNobGlnaHRCZWFtKSB7XG4gICAgICB0aGlzLmZsYXNobGlnaHRCZWFtLnR0bCAtPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAodGhpcy5mbGFzaGxpZ2h0QmVhbS50dGwgPD0gMCkge1xuICAgICAgICB0aGlzLmZsYXNobGlnaHRCZWFtID0gbnVsbDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgdGhpcy5yZW5kZXJCYWNrZ3JvdW5kKCk7XG4gICAgdGhpcy5yZW5kZXJGeCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCYWNrZ3JvdW5kKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYmdDdHg7XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguc2NhbGUodGhpcy5kcHIsIHRoaXMuZHByKTtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcblxuICAgIGlmICh0aGlzLmRlc2tSZWFkeSAmJiB0aGlzLmRlc2tJbWcpIHtcbiAgICAgIC8vIENvdmVyIGZpdCBwcmVzZXJ2aW5nIGFzcGVjdCByYXRpb1xuICAgICAgY29uc3QgaW1nVyA9IHRoaXMuZGVza0ltZy5uYXR1cmFsV2lkdGggfHwgMjA0ODtcbiAgICAgIGNvbnN0IGltZ0ggPSB0aGlzLmRlc2tJbWcubmF0dXJhbEhlaWdodCB8fCAxMDI0O1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh0aGlzLndpZHRoIC8gaW1nVywgdGhpcy5oZWlnaHQgLyBpbWdIKTtcbiAgICAgIGNvbnN0IGRyYXdXID0gaW1nVyAqIHNjYWxlO1xuICAgICAgY29uc3QgZHJhd0ggPSBpbWdIICogc2NhbGU7XG4gICAgICBjb25zdCBkeCA9ICh0aGlzLndpZHRoIC0gZHJhd1cpICogMC41O1xuICAgICAgY29uc3QgZHkgPSAodGhpcy5oZWlnaHQgLSBkcmF3SCkgKiAwLjU7XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuZGVza0ltZywgZHgsIGR5LCBkcmF3VywgZHJhd0gpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICcjNDYyODE4Jyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjUsICcjMmIxOTEwJyk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAnIzFkMTAwYScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSB3YXJtIGJyZWF0aGluZyBkZXNrLWxhbXAgZ2xvdyBmcm9tIHRvcC1sZWZ0XG4gICAgY29uc3QgcHVsc2UgPSAwLjA4ICsgMC4wMjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjQpO1xuICAgIGNvbnN0IGxhbXBHcmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KFxuICAgICAgdGhpcy53aWR0aCAqIDAuMTQsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuMSxcbiAgICAgIDIwLFxuICAgICAgdGhpcy53aWR0aCAqIDAuMjUsXG4gICAgICB0aGlzLmhlaWdodCAqIDAuMjgsXG4gICAgICBNYXRoLm1heCh0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjcyXG4gICAgKTtcbiAgICBsYW1wR3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyMTQsIDEzMCwgJHtwdWxzZSArIDAuMX0pYCk7XG4gICAgbGFtcEdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgYHJnYmEoMjU1LCAxODUsIDk1LCAke3B1bHNlICogMC40NX0pYCk7XG4gICAgbGFtcEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwLCA3LCA1LCAwLjM0KScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBsYW1wR3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gU3VidGxlIGZsb2F0aW5nIGdvbGRlbiBsaWJyYXJ5IGR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0KSB7XG4gICAgICBjb25zdCB0d2lua2xlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjEgKyBtLnBoYXNlKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDIyNCwgMTU1LCAkeyhtLmFscGhhICogdHdpbmtsZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5hcmMobS54ICogdGhpcy53aWR0aCwgbS55ICogdGhpcy5oZWlnaHQsIG0uciwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGeCgpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmZ4Q3R4O1xuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LnNjYWxlKHRoaXMuZHByLCB0aGlzLmRwcik7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAvLyBWYXVsdCBGbGFzaGxpZ2h0IHNwb3RsaWdodCBjb25lXG4gICAgaWYgKHRoaXMuZmxhc2hsaWdodEJlYW0pIHtcbiAgICAgIGNvbnN0IHsgdGFyZ2V0LCB0dGwsIG1heFR0bCB9ID0gdGhpcy5mbGFzaGxpZ2h0QmVhbTtcbiAgICAgIGNvbnN0IHJhdGlvID0gTWF0aC5taW4oMSwgdHRsIC8gMC41KSAqIE1hdGgubWluKDEsIChtYXhUdGwgLSB0dGwpIC8gMC4xOCArIDAuMTUpO1xuICAgICAgY29uc3QgYmVhbUdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQodGFyZ2V0LngsIHRhcmdldC55LCAxMiwgdGFyZ2V0LngsIHRhcmdldC55LCAxNjUpO1xuICAgICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1NSwgMjMyLCAxMzUsICR7KDAuNDIgKiByYXRpbykudG9GaXhlZCgzKX0pYCk7XG4gICAgICBiZWFtR3JhZC5hZGRDb2xvclN0b3AoMC41NSwgYHJnYmEoMjU1LCAxOTgsIDcyLCAkeygwLjE4ICogcmF0aW8pLnRvRml4ZWQoMyl9KWApO1xuICAgICAgYmVhbUdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI1NSwgMTk4LCA3MiwgMCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBiZWFtR3JhZDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmModGFyZ2V0LngsIHRhcmdldC55LCAxNjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG5cbiAgICAgIC8vIFJvdGF0aW5nIGRhc2hlZCBmb2N1cyByaW5nXG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4LnRyYW5zbGF0ZSh0YXJnZXQueCwgdGFyZ2V0LnkpO1xuICAgICAgY3R4LnJvdGF0ZSh0aGlzLmVsYXBzZWQgKiAxLjEpO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gYHJnYmEoMjU1LCAyMjQsIDExNSwgJHsoMC44ICogcmF0aW8pLnRvRml4ZWQoMyl9KWA7XG4gICAgICBjdHgubGluZVdpZHRoID0gMi41O1xuICAgICAgY3R4LnNldExpbmVEYXNoKFsxMCwgOF0pO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYygwLCAwLCA2MiArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDYpICogNCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyBDb21wbGV0ZWQgLyBhY3RpdmUgbmVvbiBsaW5rIGxpbmVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmxpbmtzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBsaW5rID0gdGhpcy5saW5rc1tpXTtcbiAgICAgIHRoaXMuZHJhd05lb25Db3JkKGxpbmsuZnJvbSwgbGluay50bywgbGluay5jb2xvciwgbGluay5kZWNvZGVkID8gMS4wIDogMC44NSwgaSAqIDAuMzcpO1xuICAgIH1cblxuICAgIC8vIExpdmUgZHJhZ2dpbmcgd2lyZVxuICAgIGlmICh0aGlzLmRyYWdMaW5lKSB7XG4gICAgICBjb25zdCB7IGZyb20sIHRvLCBjb2xvciwgaG92ZXJlZFRhcmdldCB9ID0gdGhpcy5kcmFnTGluZTtcbiAgICAgIGNvbnN0IGVuZCA9IGhvdmVyZWRUYXJnZXQgPz8gdG87XG4gICAgICB0aGlzLmRyYXdOZW9uQ29yZChmcm9tLCBlbmQsIGNvbG9yLCAxLjAsIDApO1xuXG4gICAgICBpZiAoaG92ZXJlZFRhcmdldCkge1xuICAgICAgICBjdHguc2F2ZSgpO1xuICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgICAgY3R4LnNoYWRvd0NvbG9yID0gY29sb3I7XG4gICAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTY7XG4gICAgICAgIGN0eC5saW5lV2lkdGggPSAzO1xuICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIGN0eC5hcmMoXG4gICAgICAgICAgaG92ZXJlZFRhcmdldC54LFxuICAgICAgICAgIGhvdmVyZWRUYXJnZXQueSxcbiAgICAgICAgICAxNiArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDkpICogMyxcbiAgICAgICAgICAwLFxuICAgICAgICAgIE1hdGguUEkgKiAyXG4gICAgICAgICk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBTcGFya3NcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgcy5saWZlIC8gcy5tYXhMaWZlKTtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzLmNvbG9yO1xuICAgICAgY3R4LnNoYWRvd0NvbG9yID0gcy5jb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHMueCwgcy55LCBzLnNpemUgKiBhbHBoYSArIDAuOCwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd05lb25Db3JkKFxuICAgIGZyb206IFBvaW50LFxuICAgIHRvOiBQb2ludCxcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGludGVuc2l0eTogbnVtYmVyLFxuICAgIHBoYXNlT2Zmc2V0OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5meEN0eDtcbiAgICBjb25zdCBkeCA9IHRvLnggLSBmcm9tLng7XG4gICAgY29uc3QgZHkgPSB0by55IC0gZnJvbS55O1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgY29uc3Qgc2FnID0gTWF0aC5taW4oNzIsIE1hdGgubWF4KDIwLCBkaXN0ICogMC4xNikpO1xuICAgIGNvbnN0IGN4MSA9IGZyb20ueCArIGR4ICogMC4zMjtcbiAgICBjb25zdCBjeTEgPSBmcm9tLnkgKyBkeSAqIDAuMTUgLSBzYWcgKiAwLjQ7XG4gICAgY29uc3QgY3gyID0gZnJvbS54ICsgZHggKiAwLjY4O1xuICAgIGNvbnN0IGN5MiA9IHRvLnkgLSBkeSAqIDAuMTUgKyBzYWcgKiAwLjQ1O1xuXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHgubGluZUNhcCA9ICdyb3VuZCc7XG5cbiAgICAvLyBPdXRlciBuZW9uIGF1cmFcbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjI4ICogaW50ZW5zaXR5O1xuICAgIGN0eC5saW5lV2lkdGggPSAxMTtcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE4O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHgubW92ZVRvKGZyb20ueCwgZnJvbS55KTtcbiAgICBjdHguYmV6aWVyQ3VydmVUbyhjeDEsIGN5MSwgY3gyLCBjeTIsIHRvLngsIHRvLnkpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIENyaXNwIGx1bWlub3VzIGNvcmVcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjk1ICogaW50ZW5zaXR5O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9IGNvbG9yO1xuICAgIGN0eC5saW5lV2lkdGggPSAzLjI7XG4gICAgY3R4LnNoYWRvd0JsdXIgPSAxMDtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbyhmcm9tLngsIGZyb20ueSk7XG4gICAgY3R4LmJlemllckN1cnZlVG8oY3gxLCBjeTEsIGN4MiwgY3kyLCB0by54LCB0by55KTtcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyBCcmlnaHQgd2hpdGUgaW5uZXIgZmlsYW1lbnRcbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAwLjcyICogaW50ZW5zaXR5O1xuICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHgubGluZVdpZHRoID0gMS4yNTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDA7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGN0eC5tb3ZlVG8oZnJvbS54LCBmcm9tLnkpO1xuICAgIGN0eC5iZXppZXJDdXJ2ZVRvKGN4MSwgY3kxLCBjeDIsIGN5MiwgdG8ueCwgdG8ueSk7XG4gICAgY3R4LnN0cm9rZSgpO1xuXG4gICAgLy8gVHJhdmVsaW5nIGVuZXJneSBwdWxzZSBhbG9uZyB0aGUgYmV6aWVyIGN1cnZlXG4gICAgY29uc3QgdCA9ICh0aGlzLmVsYXBzZWQgKiAwLjY1ICsgcGhhc2VPZmZzZXQpICUgMTtcbiAgICBjb25zdCBwdCA9IHRoaXMuY3ViaWNQb2ludChmcm9tLCB7IHg6IGN4MSwgeTogY3kxIH0sIHsgeDogY3gyLCB5OiBjeTIgfSwgdG8sIHQpO1xuICAgIGN0eC5nbG9iYWxBbHBoYSA9IDE7XG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmZmZmJztcbiAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICBjdHguc2hhZG93Qmx1ciA9IDE0O1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBjdHguYXJjKHB0LngsIHB0LnksIDQuMiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgIGN0eC5maWxsKCk7XG5cbiAgICAvLyBBbmNob3IgYnJhc3MvbmVvbiBwaW5zIGF0IGJvdGggZW5kc1xuICAgIGZvciAoY29uc3QgZW5kIG9mIFtmcm9tLCB0b10pIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzFiMTQwZic7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSBjb2xvcjtcbiAgICAgIGN0eC5saW5lV2lkdGggPSAyLjQ7XG4gICAgICBjdHguc2hhZG93Q29sb3IgPSBjb2xvcjtcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKGVuZC54LCBlbmQueSwgNiwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcblxuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZmZmNWQ2JztcbiAgICAgIGN0eC5zaGFkb3dCbHVyID0gMDtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoZW5kLngsIGVuZC55LCAyLjIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY3ViaWNQb2ludChwMDogUG9pbnQsIHAxOiBQb2ludCwgcDI6IFBvaW50LCBwMzogUG9pbnQsIHQ6IG51bWJlcik6IFBvaW50IHtcbiAgICBjb25zdCB1ID0gMSAtIHQ7XG4gICAgY29uc3QgdHQgPSB0ICogdDtcbiAgICBjb25zdCB1dSA9IHUgKiB1O1xuICAgIGNvbnN0IHV1dSA9IHV1ICogdTtcbiAgICBjb25zdCB0dHQgPSB0dCAqIHQ7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHV1dSAqIHAwLnggKyAzICogdXUgKiB0ICogcDEueCArIDMgKiB1ICogdHQgKiBwMi54ICsgdHR0ICogcDMueCxcbiAgICAgIHk6IHV1dSAqIHAwLnkgKyAzICogdXUgKiB0ICogcDEueSArIDMgKiB1ICogdHQgKiBwMi55ICsgdHR0ICogcDMueSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFZhdWx0QXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IENBU0VTLCBPUklHSU5TIH0gZnJvbSAnLi9kYXRhL2Nhc2VzJztcbmltcG9ydCB7IERlc2tDYW52YXMsIHR5cGUgUG9pbnQsIHR5cGUgUmVuZGVyZWRMaW5rIH0gZnJvbSAnLi9kZXNrQ2FudmFzJztcbmltcG9ydCB0eXBlIHtcbiAgQWxsdXNpb25UYXJnZXQsXG4gIENhc2VEYXRhLFxuICBDYXNlUmVzdWx0LFxuICBDb21wbGV0ZWRMaW5rLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgU2NyZWVuTW9kZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IEJFU1RfU0NPUkVfS0VZID0gJ2FsbHVzaW9uX3ZhdWx0X2Jlc3Rfc2NvcmVfdjEnO1xuY29uc3QgTUFYX0ZMQVNITElHSFQgPSAzO1xuXG5pbnRlcmZhY2UgQWN0aXZlRHJhZyB7XG4gIGFsbHVzaW9uSWQ6IHN0cmluZztcbiAgcG9pbnRlcklkOiBudW1iZXI7XG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbiAgY3VyWDogbnVtYmVyO1xuICBjdXJZOiBudW1iZXI7XG4gIG1vdmVkOiBib29sZWFuO1xuICBob3ZlcmVkT3JpZ2luSWQ6IHN0cmluZyB8IG51bGw7XG59XG5cbmNsYXNzIEFsbHVzaW9uVmF1bHRHYW1lIHtcbiAgcHJpdmF0ZSByZWFkb25seSBhdWRpbyA9IG5ldyBWYXVsdEF1ZGlvKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2FudmFzOiBEZXNrQ2FudmFzO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFRzID0gMDtcblxuICBwcml2YXRlIGNhc2VJbmRleCA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGJlc3RTY29yZSA9IDA7XG4gIHByaXZhdGUgZmxhc2hsaWdodENoYXJnZXMgPSBNQVhfRkxBU0hMSUdIVDtcbiAgcHJpdmF0ZSBjbHVlc1VzZWRJbkNhc2UgPSAwO1xuICBwcml2YXRlIG1pc3Rha2VzSW5DYXNlID0gMDtcbiAgcHJpdmF0ZSBjYXNlU29sdmVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBzZWxlY3RlZEFsbHVzaW9uSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRlY29kaW5nQWxsdXNpb25JZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbGlua3MgPSBuZXcgTWFwPHN0cmluZywgQ29tcGxldGVkTGluaz4oKTtcbiAgcHJpdmF0ZSBlbGltaW5hdGVkRGVjb3lzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgcmV2ZWFsZWRDbHVlVGV4dDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzdWx0czogQ2FzZVJlc3VsdFtdID0gW107XG4gIHByaXZhdGUgYWN0aXZlRHJhZzogQWN0aXZlRHJhZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHN0YW1wVGltZW91dCA9IDA7XG4gIHByaXZhdGUga2JGb2N1c0luZGV4ID0gMDtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIHJlYWRvbmx5IHJvb3RFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBkZXNrV29ya3NwYWNlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBwcmVzc092ZXJsYXk6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkQ2FzZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZEJlc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZEZsYXNoQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRGbGFzaENvdW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRNdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGNsaXBwaW5nRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNsaXBDYXNlTnVtOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjbGlwU2VjdGlvbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2xpcEhlYWRsaW5lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjbGlwQnlsaW5lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjbGlwUGFzc2FnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2xpcFN0ZXBCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNsdWVCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YW1wT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZXJyb3JTdGFtcEVsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGRyYXdlckdyaWQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGRlY29kZVBhbmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBkZWNvZGVIZWFkZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGRlY29kZU9yaWdpblBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGRlY29kZUNob2ljZXNFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZGVjb2RlRmVlZGJhY2s6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgY2FzZVNvbHZlZEJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc29sdmVkSW5zaWdodFRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG5leHRDYXNlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHJlYWRvbmx5IHByZXNzU2NvcmVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgcHJlc3NSYW5rRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHByZXNzQmVzdEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBwcmVzc0VkaXRpb25MaXN0OiBIVE1MRWxlbWVudDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLnJvb3RFbCA9IHRoaXMubXVzdEVsKCdhcHAnKTtcbiAgICBjb25zdCBiZ0NhbnZhcyA9IHRoaXMubXVzdEVsKCdiZy1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICBjb25zdCBmeENhbnZhcyA9IHRoaXMubXVzdEVsKCdmeC1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudDtcbiAgICB0aGlzLmNhbnZhcyA9IG5ldyBEZXNrQ2FudmFzKGJnQ2FudmFzLCBmeENhbnZhcyk7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IHRoaXMubXVzdEVsKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5kZXNrV29ya3NwYWNlID0gdGhpcy5tdXN0RWwoJ2Rlc2std29ya3NwYWNlJyk7XG4gICAgdGhpcy5wcmVzc092ZXJsYXkgPSB0aGlzLm11c3RFbCgncHJlc3Mtb3ZlcmxheScpO1xuXG4gICAgdGhpcy5odWRDYXNlID0gdGhpcy5tdXN0RWwoJ2h1ZC1jYXNlJyk7XG4gICAgdGhpcy5odWRTY29yZSA9IHRoaXMubXVzdEVsKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmh1ZEJlc3QgPSB0aGlzLm11c3RFbCgnaHVkLWJlc3QnKTtcbiAgICB0aGlzLmh1ZEZsYXNoQnRuID0gdGhpcy5tdXN0RWwoJ2J0bi1mbGFzaGxpZ2h0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5odWRGbGFzaENvdW50ID0gdGhpcy5tdXN0RWwoJ2h1ZC1mbGFzaC1jb3VudCcpO1xuICAgIHRoaXMuaHVkTXV0ZUJ0biA9IHRoaXMubXVzdEVsKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5jbGlwcGluZ0VsID0gdGhpcy5tdXN0RWwoJ25ld3MtY2xpcHBpbmcnKTtcbiAgICB0aGlzLmNsaXBDYXNlTnVtID0gdGhpcy5tdXN0RWwoJ2NsaXAtY2FzZS1udW0nKTtcbiAgICB0aGlzLmNsaXBTZWN0aW9uID0gdGhpcy5tdXN0RWwoJ2NsaXAtc2VjdGlvbicpO1xuICAgIHRoaXMuY2xpcEhlYWRsaW5lID0gdGhpcy5tdXN0RWwoJ2NsaXAtaGVhZGxpbmUnKTtcbiAgICB0aGlzLmNsaXBCeWxpbmUgPSB0aGlzLm11c3RFbCgnY2xpcC1ieWxpbmUnKTtcbiAgICB0aGlzLmNsaXBQYXNzYWdlID0gdGhpcy5tdXN0RWwoJ2NsaXAtcGFzc2FnZScpO1xuICAgIHRoaXMuY2xpcFN0ZXBCYW5uZXIgPSB0aGlzLm11c3RFbCgnY2xpcC1zdGVwLWJhbm5lcicpO1xuICAgIHRoaXMuY2x1ZUJhbm5lciA9IHRoaXMubXVzdEVsKCdjbHVlLWJhbm5lcicpO1xuICAgIHRoaXMuc3RhbXBPdmVybGF5ID0gdGhpcy5tdXN0RWwoJ3N0YW1wLWRlY29kZWQnKTtcbiAgICB0aGlzLmVycm9yU3RhbXBFbCA9IHRoaXMubXVzdEVsKCdzdGFtcC1lcnJvcicpO1xuXG4gICAgdGhpcy5kcmF3ZXJHcmlkID0gdGhpcy5tdXN0RWwoJ2RyYXdlci1ncmlkJyk7XG4gICAgdGhpcy5kZWNvZGVQYW5lbCA9IHRoaXMubXVzdEVsKCdkZWNvZGUtcGFuZWwnKTtcbiAgICB0aGlzLmRlY29kZUhlYWRlciA9IHRoaXMubXVzdEVsKCdkZWNvZGUtaGVhZGVyJyk7XG4gICAgdGhpcy5kZWNvZGVPcmlnaW5QaWxsID0gdGhpcy5tdXN0RWwoJ2RlY29kZS1vcmlnaW4tcGlsbCcpO1xuICAgIHRoaXMuZGVjb2RlQ2hvaWNlc0VsID0gdGhpcy5tdXN0RWwoJ2RlY29kZS1jaG9pY2VzJyk7XG4gICAgdGhpcy5kZWNvZGVGZWVkYmFjayA9IHRoaXMubXVzdEVsKCdkZWNvZGUtZmVlZGJhY2snKTtcblxuICAgIHRoaXMuY2FzZVNvbHZlZEJhciA9IHRoaXMubXVzdEVsKCdjYXNlLXNvbHZlZC1iYXInKTtcbiAgICB0aGlzLnNvbHZlZEluc2lnaHRUZXh0ID0gdGhpcy5tdXN0RWwoJ3NvbHZlZC1pbnNpZ2h0LXRleHQnKTtcbiAgICB0aGlzLm5leHRDYXNlQnRuID0gdGhpcy5tdXN0RWwoJ2J0bi1uZXh0LWNhc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMucHJlc3NTY29yZUVsID0gdGhpcy5tdXN0RWwoJ3ByZXNzLXNjb3JlJyk7XG4gICAgdGhpcy5wcmVzc1JhbmtFbCA9IHRoaXMubXVzdEVsKCdwcmVzcy1yYW5rJyk7XG4gICAgdGhpcy5wcmVzc0Jlc3RFbCA9IHRoaXMubXVzdEVsKCdwcmVzcy1iZXN0Jyk7XG4gICAgdGhpcy5wcmVzc0VkaXRpb25MaXN0ID0gdGhpcy5tdXN0RWwoJ3ByZXNzLWVkaXRpb24tbGlzdCcpO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5leHBvc2VXaW5kb3dIYW5kbGUoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZUJlc3RTY29yZSgpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHRoaXMucmVuZGVyQ2FzZSgpO1xuICAgIHRoaXMuc3luY1NjcmVlbnMoKTtcbiAgICB0aGlzLnN0YXJ0TG9vcCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBtdXN0RWwoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVCZXN0U2NvcmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBhd2FpdCBsb2FkU3RhdGU8bnVtYmVyPihCRVNUX1NDT1JFX0tFWSwgMCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMubXVzdEVsKCdidG4tc3RhcnQnKTtcbiAgICBzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcblxuICAgIC8vIEFsbG93IGtleWJvYXJkIHN0YXJ0ICsgZnVsbCBrZXlib2FyZCBwbGF5IChBcnJvd3MvV0FTRCArIEVudGVyL1NwYWNlLCBGIGZsYXNobGlnaHQsIE0gbXV0ZSlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG4gICAgICBpZiAoa2V5ID09PSAnZicpIHtcbiAgICAgICAgdGhpcy51c2VGbGFzaGxpZ2h0KCk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgICAgfSBlbHNlIGlmIChcbiAgICAgICAga2V5ID09PSAnYXJyb3dkb3duJyB8fFxuICAgICAgICBrZXkgPT09ICdhcnJvd3VwJyB8fFxuICAgICAgICBrZXkgPT09ICdhcnJvd3JpZ2h0JyB8fFxuICAgICAgICBrZXkgPT09ICdhcnJvd2xlZnQnIHx8XG4gICAgICAgIGtleSA9PT0gJ3cnIHx8XG4gICAgICAgIGtleSA9PT0gJ3MnIHx8XG4gICAgICAgIGtleSA9PT0gJ2EnIHx8XG4gICAgICAgIGtleSA9PT0gJ2QnXG4gICAgICApIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBkZWx0YSA9IGtleSA9PT0gJ2Fycm93dXAnIHx8IGtleSA9PT0gJ2Fycm93bGVmdCcgfHwga2V5ID09PSAndycgfHwga2V5ID09PSAnYScgPyAtMSA6IDE7XG4gICAgICAgIHRoaXMubW92ZUtleWJvYXJkRm9jdXMoZGVsdGEpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFjdGl2YXRlS2V5Ym9hcmRGb2N1cygpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5odWRGbGFzaEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudXNlRmxhc2hsaWdodCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5odWRNdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy50b2dnbGVNdXRlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm5leHRDYXNlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hZHZhbmNlQ2FzZSgpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgcmVwbGF5QnRuID0gdGhpcy5tdXN0RWwoJ2J0bi1yZXBsYXknKTtcbiAgICByZXBsYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYW52YXMucmVzaXplKCk7XG4gICAgICB0aGlzLnJlY29tcHV0ZUxpbmtHZW9tZXRyeSgpO1xuICAgIH0pO1xuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgbW92ZS91cCBmb3Igc21vb3RoIG5lb24gd2lyZSBkcmFnZ2luZ1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLm9uUG9pbnRlck1vdmUoZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJVcChlKSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJVcChlKSk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVCdXR0b24oKTogdm9pZCB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmh1ZE11dGVCdG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdBVURJTzogT0ZGJyA6ICdBVURJTzogT04nO1xuICAgIHRoaXMuaHVkTXV0ZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgY3VycmVudENhc2UoKTogQ2FzZURhdGEge1xuICAgIHJldHVybiBDQVNFU1tNYXRoLm1pbih0aGlzLmNhc2VJbmRleCwgQ0FTRVMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld1J1bigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmNhc2VJbmRleCA9IDA7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5yZXN1bHRzID0gW107XG4gICAgdGhpcy5hdWRpby5wbGF5UGFwZXIoKTtcbiAgICB0aGlzLmxvYWRDYXNlKDApO1xuICAgIHRoaXMuc3luY1NjcmVlbnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZENhc2UoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY2FzZUluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5mbGFzaGxpZ2h0Q2hhcmdlcyA9IE1BWF9GTEFTSExJR0hUO1xuICAgIHRoaXMuY2x1ZXNVc2VkSW5DYXNlID0gMDtcbiAgICB0aGlzLm1pc3Rha2VzSW5DYXNlID0gMDtcbiAgICB0aGlzLmNhc2VTb2x2ZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxpbmtzLmNsZWFyKCk7XG4gICAgdGhpcy5lbGltaW5hdGVkRGVjb3lzLmNsZWFyKCk7XG4gICAgdGhpcy5yZXZlYWxlZENsdWVUZXh0ID0gbnVsbDtcbiAgICB0aGlzLmFjdGl2ZURyYWcgPSBudWxsO1xuICAgIHRoaXMuZGVjb2RpbmdBbGx1c2lvbklkID0gbnVsbDtcbiAgICB0aGlzLnNlbGVjdGVkQWxsdXNpb25JZCA9IHRoaXMuY3VycmVudENhc2UuYWxsdXNpb25zWzBdPy5pZCA/PyBudWxsO1xuXG4gICAgdGhpcy5zdGFtcE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScsICdzbGFtJyk7XG4gICAgdGhpcy5lcnJvclN0YW1wRWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuY2FzZVNvbHZlZEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlY29kZVBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuY2x1ZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNhbnZhcy5zZXREcmFnTGluZShudWxsKTtcblxuICAgIHRoaXMucmVuZGVyQ2FzZSgpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHRoaXMucmVjb21wdXRlTGlua0dlb21ldHJ5KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jU2NyZWVucygpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5kZXNrV29ya3NwYWNlLmNsYXNzTGlzdC50b2dnbGUoJ2JsdXJyZWQnLCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKTtcbiAgICB0aGlzLnByZXNzT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCB0aGlzLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKCgpID0+IHtcbiAgICAgICAgdGhpcy5jYW52YXMucmVzaXplKCk7XG4gICAgICAgIHRoaXMucmVjb21wdXRlTGlua0dlb21ldHJ5KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZENhc2UudGV4dENvbnRlbnQgPSBgQ0FTRSAke3RoaXMuY2FzZUluZGV4ICsgMX0gLyAke0NBU0VTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zY29yZSk7XG4gICAgdGhpcy5odWRCZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKE1hdGgubWF4KHRoaXMuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKSk7XG4gICAgdGhpcy5odWRGbGFzaENvdW50LnRleHRDb250ZW50ID0gYCR7dGhpcy5mbGFzaGxpZ2h0Q2hhcmdlc30vJHtNQVhfRkxBU0hMSUdIVH1gO1xuICAgIHRoaXMuaHVkRmxhc2hCdG4uZGlzYWJsZWQgPVxuICAgICAgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhc2VTb2x2ZWQgfHwgdGhpcy5mbGFzaGxpZ2h0Q2hhcmdlcyA8PSAwO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJDYXNlKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIHRoaXMuY2xpcENhc2VOdW0udGV4dENvbnRlbnQgPSBjLmNhc2VOdW1iZXI7XG4gICAgdGhpcy5jbGlwU2VjdGlvbi50ZXh0Q29udGVudCA9IGMuc2VjdGlvblRhZztcbiAgICB0aGlzLmNsaXBIZWFkbGluZS50ZXh0Q29udGVudCA9IGMuaGVhZGxpbmU7XG4gICAgdGhpcy5jbGlwQnlsaW5lLnRleHRDb250ZW50ID0gYy5ieWxpbmU7XG5cbiAgICAvLyBCdWlsZCBwYXNzYWdlIHdpdGggaW50ZXJhY3RpdmUgaGlnaGxpZ2h0ZWQgYWxsdXNpb24gYnV0dG9uc1xuICAgIHRoaXMuY2xpcFBhc3NhZ2UuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgcGFydHMgPSBjLnBhc3NhZ2VUZW1wbGF0ZS5zcGxpdCgvKFxce1xce2FcXGQrXFx9XFx9KS9nKTtcbiAgICBmb3IgKGNvbnN0IHBhcnQgb2YgcGFydHMpIHtcbiAgICAgIGNvbnN0IG1hdGNoID0gcGFydC5tYXRjaCgvXlxce1xceyhhXFxkKylcXH1cXH0kLyk7XG4gICAgICBpZiAoIW1hdGNoKSB7XG4gICAgICAgIHRoaXMuY2xpcFBhc3NhZ2UuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUocGFydCkpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGlkID0gbWF0Y2hbMV07XG4gICAgICBjb25zdCB0YXJnZXQgPSBjLmFsbHVzaW9ucy5maW5kKChhKSA9PiBhLmlkID09PSBpZCk7XG4gICAgICBpZiAoIXRhcmdldCkgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGxpbmtTdGF0ZSA9IHRoaXMubGlua3MuZ2V0KGlkKTtcbiAgICAgIGNvbnN0IGNoaXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGNoaXAudHlwZSA9ICdidXR0b24nO1xuICAgICAgY2hpcC5jbGFzc05hbWUgPSAnYWxsdXNpb24tY2hpcCc7XG4gICAgICBjaGlwLmRhdGFzZXQuYWxsdXNpb25JZCA9IGlkO1xuICAgICAgY2hpcC5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1jaGlwLWNvbG9yJywgdGFyZ2V0LmNvbG9yKTtcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkQWxsdXNpb25JZCA9PT0gaWQgJiYgIWxpbmtTdGF0ZT8uZGVjb2RlZCkge1xuICAgICAgICBjaGlwLmNsYXNzTGlzdC5hZGQoJ3NlbGVjdGVkJyk7XG4gICAgICB9XG4gICAgICBpZiAobGlua1N0YXRlKSB7XG4gICAgICAgIGNoaXAuY2xhc3NMaXN0LmFkZCgnbGlua2VkJyk7XG4gICAgICB9XG4gICAgICBpZiAobGlua1N0YXRlPy5kZWNvZGVkKSB7XG4gICAgICAgIGNoaXAuY2xhc3NMaXN0LmFkZCgnZGVjb2RlZCcpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBsYWJlbFNwYW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBsYWJlbFNwYW4uY2xhc3NOYW1lID0gJ2NoaXAtdGV4dCc7XG4gICAgICBsYWJlbFNwYW4udGV4dENvbnRlbnQgPSB0YXJnZXQucGhyYXNlO1xuXG4gICAgICBjb25zdCBwaW4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBwaW4uY2xhc3NOYW1lID0gJ2NoaXAtcGluJztcbiAgICAgIHBpbi5zZXRBdHRyaWJ1dGUoJ2FyaWEtaGlkZGVuJywgJ3RydWUnKTtcblxuICAgICAgY2hpcC5hcHBlbmRDaGlsZChsYWJlbFNwYW4pO1xuICAgICAgY2hpcC5hcHBlbmRDaGlsZChwaW4pO1xuXG4gICAgICBjaGlwLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHRoaXMub25BbGx1c2lvblBvaW50ZXJEb3duKGUsIHRhcmdldCkpO1xuICAgICAgY2hpcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICAgIHRoaXMub25BbGx1c2lvbkNsaWNrKHRhcmdldCk7XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5jbGlwUGFzc2FnZS5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgc3RlcCBpbnN0cnVjdGlvbiBiYW5uZXJcbiAgICB0aGlzLnVwZGF0ZVN0ZXBCYW5uZXIoKTtcblxuICAgIC8vIENsdWUgYmFubmVyXG4gICAgaWYgKHRoaXMucmV2ZWFsZWRDbHVlVGV4dCkge1xuICAgICAgdGhpcy5jbHVlQmFubmVyLnRleHRDb250ZW50ID0gYFZBVUxUIEZMQVNITElHSFQ6ICR7dGhpcy5yZXZlYWxlZENsdWVUZXh0fWA7XG4gICAgICB0aGlzLmNsdWVCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2x1ZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBSZW5kZXIgYXJjaGl2ZSBkcmF3ZXIgY2FyZHNcbiAgICB0aGlzLnJlbmRlckRyYXdlcigpO1xuICAgIHRoaXMucmVjb21wdXRlTGlua0dlb21ldHJ5KCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVN0ZXBCYW5uZXIoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENhc2U7XG4gICAgY29uc3QgdG90YWwgPSBjLmFsbHVzaW9ucy5sZW5ndGg7XG4gICAgY29uc3QgZGVjb2RlZENvdW50ID0gQXJyYXkuZnJvbSh0aGlzLmxpbmtzLnZhbHVlcygpKS5maWx0ZXIoKGwpID0+IGwuZGVjb2RlZCkubGVuZ3RoO1xuICAgIGNvbnN0IGlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuXG4gICAgaWYgKHRoaXMuY2FzZVNvbHZlZCkge1xuICAgICAgdGhpcy5jbGlwU3RlcEJhbm5lci50ZXh0Q29udGVudCA9ICdET1NTSUVSIFZFUklGSUVEICYgQVJDSElWRUQgXHUyMDE0IFJFQURZIEZPUiBORVhUIENBU0UnO1xuICAgICAgdGhpcy5jbGlwU3RlcEJhbm5lci5jbGFzc05hbWUgPSAnc3RlcC1iYW5uZXIgc29sdmVkJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kZWNvZGluZ0FsbHVzaW9uSWQpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IGMuYWxsdXNpb25zLmZpbmQoKGEpID0+IGEuaWQgPT09IHRoaXMuZGVjb2RpbmdBbGx1c2lvbklkKTtcbiAgICAgIHRoaXMuY2xpcFN0ZXBCYW5uZXIudGV4dENvbnRlbnQgPSBgU1RFUCAyIE9GIDI6IERFQ09ERSBJTVBMSUVEIE1FQU5JTkcgRk9SIFwiJHt0YXJnZXQ/LnBocmFzZS50b1VwcGVyQ2FzZSgpID8/ICcnfVwiYDtcbiAgICAgIHRoaXMuY2xpcFN0ZXBCYW5uZXIuY2xhc3NOYW1lID0gJ3N0ZXAtYmFubmVyIGRlY29kZSc7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgYWN0aXZlID0gYy5hbGx1c2lvbnMuZmluZCgoYSkgPT4gYS5pZCA9PT0gdGhpcy5zZWxlY3RlZEFsbHVzaW9uSWQpO1xuICAgIGNvbnN0IHZlcmIgPSBpc1RvdWNoID8gJ1RhcCBvciBkcmFnJyA6ICdEcmFnIG9yIGNsaWNrJztcbiAgICB0aGlzLmNsaXBTdGVwQmFubmVyLnRleHRDb250ZW50ID0gYWN0aXZlXG4gICAgICA/IGBTVEVQIDEgT0YgMiAoJHtkZWNvZGVkQ291bnR9LyR7dG90YWx9KTogJHt2ZXJifSBcIiR7YWN0aXZlLnBocmFzZX1cIiBcdTIxOTIgbWF0Y2hpbmcgQXJjaGl2ZSBDYXJkYFxuICAgICAgOiBgU1RFUCAxIE9GIDIgKCR7ZGVjb2RlZENvdW50fS8ke3RvdGFsfSk6IFNlbGVjdCBhIGhpZ2hsaWdodGVkIGFsbHVzaW9uIHRvIGxpbmtgO1xuICAgIHRoaXMuY2xpcFN0ZXBCYW5uZXIuY2xhc3NOYW1lID0gJ3N0ZXAtYmFubmVyIGxpbmsnO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEcmF3ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENhc2U7XG4gICAgdGhpcy5kcmF3ZXJHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBvcmlnaW5JZCBvZiBjLmRyYXdlck9yaWdpbklkcykge1xuICAgICAgY29uc3Qgb3JpZ2luID0gT1JJR0lOU1tvcmlnaW5JZF07XG4gICAgICBpZiAoIW9yaWdpbikgY29udGludWU7XG5cbiAgICAgIGNvbnN0IGxpbmtlZEVudHJ5ID0gQXJyYXkuZnJvbSh0aGlzLmxpbmtzLnZhbHVlcygpKS5maW5kKChsKSA9PiBsLm9yaWdpbklkID09PSBvcmlnaW5JZCk7XG4gICAgICBjb25zdCBpc0VsaW1pbmF0ZWQgPSB0aGlzLmVsaW1pbmF0ZWREZWNveXMuaGFzKG9yaWdpbklkKTtcblxuICAgICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgY2FyZC50eXBlID0gJ2J1dHRvbic7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9ICdhcmNoaXZlLWNhcmQnO1xuICAgICAgY2FyZC5kYXRhc2V0Lm9yaWdpbklkID0gb3JpZ2luSWQ7XG4gICAgICBjYXJkLnN0eWxlLnNldFByb3BlcnR5KCctLWFjY2VudCcsIG9yaWdpbi5hY2NlbnRDb2xvcik7XG4gICAgICBpZiAobGlua2VkRW50cnkpIGNhcmQuY2xhc3NMaXN0LmFkZCgnbGlua2VkJyk7XG4gICAgICBpZiAobGlua2VkRW50cnk/LmRlY29kZWQpIGNhcmQuY2xhc3NMaXN0LmFkZCgnZGVjb2RlZCcpO1xuICAgICAgaWYgKGlzRWxpbWluYXRlZCkgY2FyZC5jbGFzc0xpc3QuYWRkKCdlbGltaW5hdGVkJyk7XG5cbiAgICAgIGNvbnN0IHBpbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHBpbi5jbGFzc05hbWUgPSAnY2FyZC1waW4nO1xuICAgICAgcGluLnNldEF0dHJpYnV0ZSgnYXJpYS1oaWRkZW4nLCAndHJ1ZScpO1xuXG4gICAgICBjb25zdCBtZWRXcmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICBtZWRXcmFwLmNsYXNzTmFtZSA9ICdtZWRhbGxpb24td3JhcCc7XG4gICAgICBjb25zdCBpbWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdpbWcnKTtcbiAgICAgIGltZy5zcmMgPSBvcmlnaW4ubWVkYWxsaW9uUGF0aDtcbiAgICAgIGltZy5hbHQgPSBvcmlnaW4udGl0bGU7XG4gICAgICBpbWcuZHJhZ2dhYmxlID0gZmFsc2U7XG4gICAgICBtZWRXcmFwLmFwcGVuZENoaWxkKGltZyk7XG5cbiAgICAgIGNvbnN0IGJvZHkgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGJvZHkuY2xhc3NOYW1lID0gJ2NhcmQtYm9keSc7XG5cbiAgICAgIGNvbnN0IG1ldGEgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIG1ldGEuY2xhc3NOYW1lID0gJ2NhcmQtbWV0YSc7XG4gICAgICBtZXRhLnRleHRDb250ZW50ID0gYCR7b3JpZ2luLmNhdGVnb3J5LnRvVXBwZXJDYXNlKCl9IFx1MjAyMiAke29yaWdpbi5lcmF9YDtcblxuICAgICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHRpdGxlLmNsYXNzTmFtZSA9ICdjYXJkLXRpdGxlJztcbiAgICAgIHRpdGxlLnRleHRDb250ZW50ID0gb3JpZ2luLnRpdGxlO1xuXG4gICAgICBjb25zdCBzdW1tYXJ5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgncCcpO1xuICAgICAgc3VtbWFyeS5jbGFzc05hbWUgPSAnY2FyZC1zdW1tYXJ5JztcbiAgICAgIHN1bW1hcnkudGV4dENvbnRlbnQgPSBvcmlnaW4uc3VtbWFyeTtcblxuICAgICAgYm9keS5hcHBlbmRDaGlsZChtZXRhKTtcbiAgICAgIGJvZHkuYXBwZW5kQ2hpbGQodGl0bGUpO1xuICAgICAgYm9keS5hcHBlbmRDaGlsZChzdW1tYXJ5KTtcblxuICAgICAgY2FyZC5hcHBlbmRDaGlsZChwaW4pO1xuICAgICAgY2FyZC5hcHBlbmRDaGlsZChtZWRXcmFwKTtcbiAgICAgIGNhcmQuYXBwZW5kQ2hpbGQoYm9keSk7XG5cbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5vbkFyY2hpdmVDYXJkQ2xpY2sob3JpZ2luSWQpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZHJhd2VyR3JpZC5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9uQWxsdXNpb25Qb2ludGVyRG93bihlOiBQb2ludGVyRXZlbnQsIHRhcmdldDogQWxsdXNpb25UYXJnZXQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhc2VTb2x2ZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBjb25zdCBleGlzdGluZyA9IHRoaXMubGlua3MuZ2V0KHRhcmdldC5pZCk7XG4gICAgaWYgKGV4aXN0aW5nPy5kZWNvZGVkKSByZXR1cm47XG4gICAgaWYgKGV4aXN0aW5nICYmICFleGlzdGluZy5kZWNvZGVkKSB7XG4gICAgICB0aGlzLm9wZW5EZWNvZGVQYW5lbCh0YXJnZXQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc2VsZWN0ZWRBbGx1c2lvbklkID0gdGFyZ2V0LmlkO1xuICAgIHRoaXMuYXVkaW8ucGxheUxpbmtIdW0oKTtcblxuICAgIGNvbnN0IHN0YXJ0UHQgPSB0aGlzLmdldEFsbHVzaW9uUGluUG9pbnQodGFyZ2V0LmlkKSA/PyB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH07XG4gICAgdGhpcy5hY3RpdmVEcmFnID0ge1xuICAgICAgYWxsdXNpb25JZDogdGFyZ2V0LmlkLFxuICAgICAgcG9pbnRlcklkOiBlLnBvaW50ZXJJZCxcbiAgICAgIHN0YXJ0WDogc3RhcnRQdC54LFxuICAgICAgc3RhcnRZOiBzdGFydFB0LnksXG4gICAgICBjdXJYOiBlLmNsaWVudFgsXG4gICAgICBjdXJZOiBlLmNsaWVudFksXG4gICAgICBtb3ZlZDogZmFsc2UsXG4gICAgICBob3ZlcmVkT3JpZ2luSWQ6IG51bGwsXG4gICAgfTtcblxuICAgIHRoaXMuaGlnaGxpZ2h0U2VsZWN0ZWRBbGx1c2lvbigpO1xuICAgIHRoaXMudXBkYXRlU3RlcEJhbm5lcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBvbkFsbHVzaW9uQ2xpY2sodGFyZ2V0OiBBbGx1c2lvblRhcmdldCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuY2FzZVNvbHZlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGV4aXN0aW5nID0gdGhpcy5saW5rcy5nZXQodGFyZ2V0LmlkKTtcbiAgICBpZiAoZXhpc3Rpbmc/LmRlY29kZWQpIHJldHVybjtcbiAgICBpZiAoZXhpc3RpbmcgJiYgIWV4aXN0aW5nLmRlY29kZWQpIHtcbiAgICAgIHRoaXMub3BlbkRlY29kZVBhbmVsKHRhcmdldCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2VsZWN0ZWRBbGx1c2lvbklkID0gdGFyZ2V0LmlkO1xuICAgIHRoaXMuaGlnaGxpZ2h0U2VsZWN0ZWRBbGx1c2lvbigpO1xuICAgIHRoaXMudXBkYXRlU3RlcEJhbm5lcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJNb3ZlKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVEcmFnIHx8IGUucG9pbnRlcklkICE9PSB0aGlzLmFjdGl2ZURyYWcucG9pbnRlcklkKSByZXR1cm47XG4gICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLmFjdGl2ZURyYWcuc3RhcnRYO1xuICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5hY3RpdmVEcmFnLnN0YXJ0WTtcbiAgICBpZiAoTWF0aC5oeXBvdChkeCwgZHkpID4gOCkge1xuICAgICAgdGhpcy5hY3RpdmVEcmFnLm1vdmVkID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5hY3RpdmVEcmFnLmN1clggPSBlLmNsaWVudFg7XG4gICAgdGhpcy5hY3RpdmVEcmFnLmN1clkgPSBlLmNsaWVudFk7XG5cbiAgICBjb25zdCBob3ZlcmVkT3JpZ2luSWQgPSB0aGlzLmhpdFRlc3RPcmlnaW5DYXJkKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB0aGlzLmFjdGl2ZURyYWcuaG92ZXJlZE9yaWdpbklkID0gaG92ZXJlZE9yaWdpbklkO1xuICAgIHRoaXMudXBkYXRlQ2FyZEhvdmVyU3RhdGVzKGhvdmVyZWRPcmlnaW5JZCk7XG5cbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmN1cnJlbnRDYXNlLmFsbHVzaW9ucy5maW5kKChhKSA9PiBhLmlkID09PSB0aGlzLmFjdGl2ZURyYWc/LmFsbHVzaW9uSWQpO1xuICAgIGlmICh0YXJnZXQgJiYgdGhpcy5hY3RpdmVEcmFnLm1vdmVkKSB7XG4gICAgICBjb25zdCBmcm9tID0gdGhpcy5nZXRBbGx1c2lvblBpblBvaW50KHRhcmdldC5pZCkgPz8ge1xuICAgICAgICB4OiB0aGlzLmFjdGl2ZURyYWcuc3RhcnRYLFxuICAgICAgICB5OiB0aGlzLmFjdGl2ZURyYWcuc3RhcnRZLFxuICAgICAgfTtcbiAgICAgIGNvbnN0IGhvdmVyZWRUYXJnZXQgPSBob3ZlcmVkT3JpZ2luSWQgPyB0aGlzLmdldENhcmRQaW5Qb2ludChob3ZlcmVkT3JpZ2luSWQpIDogbnVsbDtcbiAgICAgIHRoaXMuY2FudmFzLnNldERyYWdMaW5lKHtcbiAgICAgICAgZnJvbSxcbiAgICAgICAgdG86IHsgeDogZS5jbGllbnRYLCB5OiBlLmNsaWVudFkgfSxcbiAgICAgICAgY29sb3I6IHRhcmdldC5jb2xvcixcbiAgICAgICAgaG92ZXJlZFRhcmdldCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25Qb2ludGVyVXAoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZURyYWcgfHwgZS5wb2ludGVySWQgIT09IHRoaXMuYWN0aXZlRHJhZy5wb2ludGVySWQpIHJldHVybjtcbiAgICBjb25zdCBkcmFnID0gdGhpcy5hY3RpdmVEcmFnO1xuICAgIHRoaXMuYWN0aXZlRHJhZyA9IG51bGw7XG4gICAgdGhpcy5jYW52YXMuc2V0RHJhZ0xpbmUobnVsbCk7XG4gICAgdGhpcy51cGRhdGVDYXJkSG92ZXJTdGF0ZXMobnVsbCk7XG5cbiAgICBpZiAoZHJhZy5tb3ZlZCkge1xuICAgICAgY29uc3QgZHJvcE9yaWdpbklkID0gdGhpcy5oaXRUZXN0T3JpZ2luQ2FyZChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAoZHJvcE9yaWdpbklkKSB7XG4gICAgICAgIHRoaXMuYXR0ZW1wdExpbmsoZHJhZy5hbGx1c2lvbklkLCBkcm9wT3JpZ2luSWQpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25BcmNoaXZlQ2FyZENsaWNrKG9yaWdpbklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmNhc2VTb2x2ZWQgfHwgdGhpcy5kZWNvZGluZ0FsbHVzaW9uSWQpIHJldHVybjtcbiAgICBpZiAodGhpcy5lbGltaW5hdGVkRGVjb3lzLmhhcyhvcmlnaW5JZCkpIHJldHVybjtcblxuICAgIC8vIFBpY2sgc2VsZWN0ZWQgYWxsdXNpb24gb3IgZmlyc3QgdW5saW5rZWQgYWxsdXNpb25cbiAgICBsZXQgdGFyZ2V0SWQgPSB0aGlzLnNlbGVjdGVkQWxsdXNpb25JZDtcbiAgICBpZiAoIXRhcmdldElkIHx8IHRoaXMubGlua3MuaGFzKHRhcmdldElkKSkge1xuICAgICAgY29uc3QgbmV4dFVubGlua2VkID0gdGhpcy5jdXJyZW50Q2FzZS5hbGx1c2lvbnMuZmluZCgoYSkgPT4gIXRoaXMubGlua3MuaGFzKGEuaWQpKTtcbiAgICAgIHRhcmdldElkID0gbmV4dFVubGlua2VkPy5pZCA/PyBudWxsO1xuICAgIH1cbiAgICBpZiAoIXRhcmdldElkKSByZXR1cm47XG5cbiAgICB0aGlzLmF0dGVtcHRMaW5rKHRhcmdldElkLCBvcmlnaW5JZCk7XG4gIH1cblxuICBwcml2YXRlIGF0dGVtcHRMaW5rKGFsbHVzaW9uSWQ6IHN0cmluZywgb3JpZ2luSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuY3VycmVudENhc2UuYWxsdXNpb25zLmZpbmQoKGEpID0+IGEuaWQgPT09IGFsbHVzaW9uSWQpO1xuICAgIGlmICghdGFyZ2V0KSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMubGlua3MuaGFzKGFsbHVzaW9uSWQpKSByZXR1cm4gZmFsc2U7XG5cbiAgICBjb25zdCBjYXJkRWwgPSB0aGlzLmRyYXdlckdyaWQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oXG4gICAgICBgLmFyY2hpdmUtY2FyZFtkYXRhLW9yaWdpbi1pZD1cIiR7b3JpZ2luSWR9XCJdYFxuICAgICk7XG5cbiAgICBpZiAodGFyZ2V0Lm9yaWdpbklkID09PSBvcmlnaW5JZCkge1xuICAgICAgdGhpcy5saW5rcy5zZXQoYWxsdXNpb25JZCwge1xuICAgICAgICBhbGx1c2lvbklkLFxuICAgICAgICBvcmlnaW5JZCxcbiAgICAgICAgY29sb3I6IHRhcmdldC5jb2xvcixcbiAgICAgICAgZGVjb2RlZDogZmFsc2UsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gMTAwO1xuICAgICAgdGhpcy5hdWRpby5wbGF5TGlua1NuYXAoKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuXG4gICAgICBjb25zdCBwaW5QdCA9IHRoaXMuZ2V0Q2FyZFBpblBvaW50KG9yaWdpbklkKTtcbiAgICAgIGlmIChwaW5QdCkge1xuICAgICAgICB0aGlzLmNhbnZhcy5zcGF3bkJ1cnN0KHBpblB0LCB0YXJnZXQuY29sb3IsIDIyKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5yZW5kZXJDYXNlKCk7XG4gICAgICB0aGlzLm9wZW5EZWNvZGVQYW5lbCh0YXJnZXQpO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH1cblxuICAgIC8vIE1pc21hdGNoZWQgbGluayAtPiBub2lzeSB0eXBld3JpdGVyIGVycm9yIHN0YW1wICsgc2hha2VcbiAgICB0aGlzLm1pc3Rha2VzSW5DYXNlICs9IDE7XG4gICAgdGhpcy5zY29yZSA9IE1hdGgubWF4KDAsIHRoaXMuc2NvcmUgLSAyNSk7XG4gICAgdGhpcy5hdWRpby5wbGF5RXJyb3IoKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgMzUsIDI1XSk7XG4gICAgdGhpcy50cmlnZ2VyVHlwZXdyaXRlckVycm9yKGNhcmRFbCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJUeXBld3JpdGVyRXJyb3IoY2FyZEVsOiBIVE1MRWxlbWVudCB8IG51bGwpOiB2b2lkIHtcbiAgICB0aGlzLmNsaXBwaW5nRWwuY2xhc3NMaXN0LnJlbW92ZSgnc2hha2UnKTtcbiAgICB2b2lkIHRoaXMuY2xpcHBpbmdFbC5vZmZzZXRXaWR0aDtcbiAgICB0aGlzLmNsaXBwaW5nRWwuY2xhc3NMaXN0LmFkZCgnc2hha2UnKTtcblxuICAgIGlmIChjYXJkRWwpIHtcbiAgICAgIGNhcmRFbC5jbGFzc0xpc3QucmVtb3ZlKCdjYXJkLWVycm9yJyk7XG4gICAgICB2b2lkIGNhcmRFbC5vZmZzZXRXaWR0aDtcbiAgICAgIGNhcmRFbC5jbGFzc0xpc3QuYWRkKCdjYXJkLWVycm9yJyk7XG4gICAgICBjb25zdCBwdCA9IHRoaXMuZ2V0Q2FyZFBpblBvaW50KGNhcmRFbC5kYXRhc2V0Lm9yaWdpbklkIHx8ICcnKTtcbiAgICAgIGlmIChwdCkgdGhpcy5jYW52YXMuc3Bhd25CdXJzdChwdCwgJyNmZjRkNGQnLCAxNCk7XG4gICAgfVxuXG4gICAgdGhpcy5lcnJvclN0YW1wRWwudGV4dENvbnRlbnQgPSB0aGlzLm1pc3Rha2VzSW5DYXNlICUgMiA9PT0gMSA/ICdNSVNGSUxFRCAvLyBFUlInIDogJ1dST05HIEFSQ0hJVkUnO1xuICAgIHRoaXMuZXJyb3JTdGFtcEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB2b2lkIHRoaXMuZXJyb3JTdGFtcEVsLm9mZnNldFdpZHRoO1xuICAgIHRoaXMuZXJyb3JTdGFtcEVsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcblxuICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5zdGFtcFRpbWVvdXQpO1xuICAgIHRoaXMuc3RhbXBUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5lcnJvclN0YW1wRWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIDk1MCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5EZWNvZGVQYW5lbCh0YXJnZXQ6IEFsbHVzaW9uVGFyZ2V0KTogdm9pZCB7XG4gICAgdGhpcy5kZWNvZGluZ0FsbHVzaW9uSWQgPSB0YXJnZXQuaWQ7XG4gICAgY29uc3Qgb3JpZ2luID0gT1JJR0lOU1t0YXJnZXQub3JpZ2luSWRdO1xuXG4gICAgdGhpcy5kZWNvZGVIZWFkZXIudGV4dENvbnRlbnQgPSBgV2hhdCBkb2VzIFwiJHt0YXJnZXQucGhyYXNlfVwiIGltcGx5IGluIHRoaXMgcGFzc2FnZT9gO1xuICAgIHRoaXMuZGVjb2RlT3JpZ2luUGlsbC50ZXh0Q29udGVudCA9IGBMSU5LRUQgVE86ICR7b3JpZ2luLnRpdGxlLnRvVXBwZXJDYXNlKCl9YDtcbiAgICB0aGlzLmRlY29kZU9yaWdpblBpbGwuc3R5bGUuYm9yZGVyQ29sb3IgPSB0YXJnZXQuY29sb3I7XG4gICAgdGhpcy5kZWNvZGVPcmlnaW5QaWxsLnN0eWxlLmNvbG9yID0gdGFyZ2V0LmNvbG9yO1xuXG4gICAgdGhpcy5kZWNvZGVGZWVkYmFjay50ZXh0Q29udGVudCA9ICcnO1xuICAgIHRoaXMuZGVjb2RlRmVlZGJhY2suY2xhc3NOYW1lID0gJ2RlY29kZS1mZWVkYmFjayc7XG5cbiAgICB0aGlzLmRlY29kZUNob2ljZXNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGNob2ljZSBvZiB0YXJnZXQuY2hvaWNlcykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9ICdjaG9pY2UtYnRuJztcbiAgICAgIGJ0bi5kYXRhc2V0LmNob2ljZUlkID0gY2hvaWNlLmlkO1xuXG4gICAgICBjb25zdCBiYWRnZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGJhZGdlLmNsYXNzTmFtZSA9IGB0b25lLWJhZGdlIHRvbmUtJHtjaG9pY2UudG9uZS50b0xvd2VyQ2FzZSgpfWA7XG4gICAgICBiYWRnZS50ZXh0Q29udGVudCA9IGNob2ljZS50b25lLnRvVXBwZXJDYXNlKCk7XG5cbiAgICAgIGNvbnN0IHRleHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICB0ZXh0LmNsYXNzTmFtZSA9ICdjaG9pY2UtdGV4dCc7XG4gICAgICB0ZXh0LnRleHRDb250ZW50ID0gY2hvaWNlLnRleHQ7XG5cbiAgICAgIGJ0bi5hcHBlbmRDaGlsZChiYWRnZSk7XG4gICAgICBidG4uYXBwZW5kQ2hpbGQodGV4dCk7XG5cbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnNlbGVjdE1lYW5pbmdDaG9pY2UodGFyZ2V0LCBjaG9pY2UuaWQpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuZGVjb2RlQ2hvaWNlc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfVxuXG4gICAgdGhpcy5kZWNvZGVQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVwZGF0ZVN0ZXBCYW5uZXIoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoKCkgPT4gdGhpcy5yZWNvbXB1dGVMaW5rR2VvbWV0cnkoKSk7XG4gIH1cblxuICBwcml2YXRlIHNlbGVjdE1lYW5pbmdDaG9pY2UodGFyZ2V0OiBBbGx1c2lvblRhcmdldCwgY2hvaWNlSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGNob2ljZSA9IHRhcmdldC5jaG9pY2VzLmZpbmQoKGMpID0+IGMuaWQgPT09IGNob2ljZUlkKTtcbiAgICBpZiAoIWNob2ljZSkgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgYnRuID0gdGhpcy5kZWNvZGVDaG9pY2VzRWwucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oXG4gICAgICBgYnV0dG9uW2RhdGEtY2hvaWNlLWlkPVwiJHtjaG9pY2VJZH1cIl1gXG4gICAgKTtcblxuICAgIGlmIChjaG9pY2UuaXNDb3JyZWN0KSB7XG4gICAgICBjb25zdCBsaW5rID0gdGhpcy5saW5rcy5nZXQodGFyZ2V0LmlkKTtcbiAgICAgIGlmIChsaW5rKSBsaW5rLmRlY29kZWQgPSB0cnVlO1xuXG4gICAgICAvLyBDbHVlIHBlbmFsdHk6IGZpcnN0IGNsdWUgaXMgZ2VudGxlICgtMTUpLCBhZGRpdGlvbmFsIGNsdWVzIHRyaW0gbW9yZVxuICAgICAgY29uc3QgY2x1ZVBlbmFsdHkgPSB0aGlzLmNsdWVzVXNlZEluQ2FzZSAqIDIwO1xuICAgICAgY29uc3QgZWFybmVkID0gTWF0aC5tYXgoNjAsIDE1MCAtIGNsdWVQZW5hbHR5KTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuICAgICAgdGhpcy5hdWRpby5wbGF5RGVjb2RlKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcblxuICAgICAgaWYgKGJ0bikgYnRuLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3QnKTtcbiAgICAgIHRoaXMuZGVjb2RlRmVlZGJhY2sudGV4dENvbnRlbnQgPSBgREVDT0RFRCEgJHtjaG9pY2UuZXhwbGFuYXRpb259YDtcbiAgICAgIHRoaXMuZGVjb2RlRmVlZGJhY2suY2xhc3NOYW1lID0gJ2RlY29kZS1mZWVkYmFjayBvayc7XG5cbiAgICAgIGNvbnN0IGNoaXBQdCA9IHRoaXMuZ2V0QWxsdXNpb25QaW5Qb2ludCh0YXJnZXQuaWQpO1xuICAgICAgaWYgKGNoaXBQdCkgdGhpcy5jYW52YXMuc3Bhd25CdXJzdChjaGlwUHQsICcjNWRmMmE2JywgMjQpO1xuXG4gICAgICAvLyBMb2NrIGJ1dHRvbnMgYnJpZWZseSB0aGVuIGFkdmFuY2UgdG8gbmV4dCBhbGx1c2lvbiBvciBzbGFtIGFyY2hpdmFsIHN0YW1wXG4gICAgICBjb25zdCBhbGxCdG5zID0gdGhpcy5kZWNvZGVDaG9pY2VzRWwucXVlcnlTZWxlY3RvckFsbCgnYnV0dG9uJyk7XG4gICAgICBhbGxCdG5zLmZvckVhY2goKGIpID0+IChiLmRpc2FibGVkID0gdHJ1ZSkpO1xuXG4gICAgICB0aGlzLmRlY29kaW5nQWxsdXNpb25JZCA9IG51bGw7XG4gICAgICB0aGlzLnJldmVhbGVkQ2x1ZVRleHQgPSBudWxsO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgICAgY29uc3QgbmV4dFVubGlua2VkID0gdGhpcy5jdXJyZW50Q2FzZS5hbGx1c2lvbnMuZmluZCgoYSkgPT4gIXRoaXMubGlua3MuZ2V0KGEuaWQpPy5kZWNvZGVkKTtcbiAgICAgIGlmIChuZXh0VW5saW5rZWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZEFsbHVzaW9uSWQgPSBuZXh0VW5saW5rZWQuaWQ7XG4gICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICB0aGlzLmRlY29kZVBhbmVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMucmVuZGVyQ2FzZSgpO1xuICAgICAgICB9LCA3MDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICAgIHRoaXMuZGVjb2RlUGFuZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5jb21wbGV0ZUN1cnJlbnRDYXNlKCk7XG4gICAgICAgIH0sIDU1MCk7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICAvLyBXcm9uZyBtZWFuaW5nIGNob2ljZVxuICAgIHRoaXMubWlzdGFrZXNJbkNhc2UgKz0gMTtcbiAgICB0aGlzLnNjb3JlID0gTWF0aC5tYXgoMCwgdGhpcy5zY29yZSAtIDIwKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlFcnJvcigpO1xuICAgIGlmIChidG4pIHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgYnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5kZWNvZGVGZWVkYmFjay50ZXh0Q29udGVudCA9IGBOT1QgUVVJVEU6ICR7Y2hvaWNlLmV4cGxhbmF0aW9ufWA7XG4gICAgdGhpcy5kZWNvZGVGZWVkYmFjay5jbGFzc05hbWUgPSAnZGVjb2RlLWZlZWRiYWNrIGVycic7XG4gICAgdGhpcy50cmlnZ2VyVHlwZXdyaXRlckVycm9yKG51bGwpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSB1c2VGbGFzaGxpZ2h0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuY2FzZVNvbHZlZCB8fCB0aGlzLmZsYXNobGlnaHRDaGFyZ2VzIDw9IDApIHJldHVybjtcblxuICAgIHRoaXMuZmxhc2hsaWdodENoYXJnZXMgLT0gMTtcbiAgICB0aGlzLmNsdWVzVXNlZEluQ2FzZSArPSAxO1xuICAgIHRoaXMuYXVkaW8ucGxheUZsYXNobGlnaHQoKTtcblxuICAgIC8vIEZpbmQgYWN0aXZlIHVubGlua2VkIG9yIHVuZGVjb2RlZCBhbGx1c2lvblxuICAgIGNvbnN0IGFjdGl2ZSA9XG4gICAgICB0aGlzLmN1cnJlbnRDYXNlLmFsbHVzaW9ucy5maW5kKChhKSA9PiBhLmlkID09PSAodGhpcy5kZWNvZGluZ0FsbHVzaW9uSWQgPz8gdGhpcy5zZWxlY3RlZEFsbHVzaW9uSWQpKSA/P1xuICAgICAgdGhpcy5jdXJyZW50Q2FzZS5hbGx1c2lvbnMuZmluZCgoYSkgPT4gIXRoaXMubGlua3MuZ2V0KGEuaWQpPy5kZWNvZGVkKTtcblxuICAgIGlmIChhY3RpdmUpIHtcbiAgICAgIHRoaXMucmV2ZWFsZWRDbHVlVGV4dCA9IGFjdGl2ZS5mbGFzaGxpZ2h0Q2x1ZTtcbiAgICAgIHRoaXMuY2x1ZUJhbm5lci50ZXh0Q29udGVudCA9IGBWQVVMVCBGTEFTSExJR0hUOiAke2FjdGl2ZS5mbGFzaGxpZ2h0Q2x1ZX1gO1xuICAgICAgdGhpcy5jbHVlQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgICAvLyBFbGltaW5hdGUgb25lIHJlbWFpbmluZyBkZWNveSBjYXJkIGZyb20gdGhlIGFyY2hpdmUgZHJhd2VyXG4gICAgICBjb25zdCBjb3JyZWN0T3JpZ2lucyA9IG5ldyBTZXQodGhpcy5jdXJyZW50Q2FzZS5hbGx1c2lvbnMubWFwKChhKSA9PiBhLm9yaWdpbklkKSk7XG4gICAgICBjb25zdCBkZWNveSA9IHRoaXMuY3VycmVudENhc2UuZHJhd2VyT3JpZ2luSWRzLmZpbmQoXG4gICAgICAgIChpZCkgPT4gIWNvcnJlY3RPcmlnaW5zLmhhcyhpZCkgJiYgIXRoaXMuZWxpbWluYXRlZERlY295cy5oYXMoaWQpXG4gICAgICApO1xuICAgICAgaWYgKGRlY295KSB7XG4gICAgICAgIHRoaXMuZWxpbWluYXRlZERlY295cy5hZGQoZGVjb3kpO1xuICAgICAgICB0aGlzLnJlbmRlckRyYXdlcigpO1xuICAgICAgfVxuXG4gICAgICAvLyBDYXN0IGdvbGRlbiBmbGFzaGxpZ2h0IHNwb3RsaWdodCBvbnRvIHRoZSBtYXRjaGluZyBvcmlnaW4gY2FyZFxuICAgICAgY29uc3QgdGFyZ2V0UHQgPSB0aGlzLmdldENhcmRDZW50ZXJQb2ludChhY3RpdmUub3JpZ2luSWQpO1xuICAgICAgaWYgKHRhcmdldFB0KSB7XG4gICAgICAgIHRoaXMuY2FudmFzLnRyaWdnZXJGbGFzaGxpZ2h0QmVhbSh0YXJnZXRQdCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnJlY29tcHV0ZUxpbmtHZW9tZXRyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZUN1cnJlbnRDYXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNhc2VTb2x2ZWQpIHJldHVybjtcbiAgICB0aGlzLmNhc2VTb2x2ZWQgPSB0cnVlO1xuXG4gICAgY29uc3QgZmxhd2xlc3NCb251cyA9IHRoaXMubWlzdGFrZXNJbkNhc2UgPT09IDAgJiYgdGhpcy5jbHVlc1VzZWRJbkNhc2UgPT09IDAgPyA3NSA6IDA7XG4gICAgdGhpcy5zY29yZSArPSBmbGF3bGVzc0JvbnVzO1xuXG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENhc2U7XG4gICAgdGhpcy5yZXN1bHRzLnB1c2goe1xuICAgICAgY2FzZUlkOiBjLmlkLFxuICAgICAgY2FzZU51bWJlcjogYy5jYXNlTnVtYmVyLFxuICAgICAgaGVhZGxpbmU6IGMuaGVhZGxpbmUsXG4gICAgICBuZXdzRmxhc2hIZWFkbGluZTogYy5uZXdzRmxhc2hIZWFkbGluZSxcbiAgICAgIG5ld3NGbGFzaFN1YmhlYWQ6IGMubmV3c0ZsYXNoU3ViaGVhZCxcbiAgICAgIHNjb3JlRWFybmVkOiBmbGF3bGVzc0JvbnVzLFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXNJbkNhc2UsXG4gICAgICBjbHVlc1VzZWQ6IHRoaXMuY2x1ZXNVc2VkSW5DYXNlLFxuICAgICAgYWxsdXNpb25QaHJhc2VzOiBjLmFsbHVzaW9ucy5tYXAoKGEpID0+IGEucGhyYXNlKSxcbiAgICB9KTtcblxuICAgIC8vIFNsYW0gbG91ZCBhcmNoaXZhbCBpbmsgc3RhbXAgYWNyb3NzIHNvbHZlZCBkb3NzaWVyXG4gICAgdGhpcy5hdWRpby5wbGF5U3RhbXAoKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFszNSwgMjUsIDUwXSk7XG4gICAgdGhpcy5zdGFtcE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScsICdzbGFtJyk7XG5cbiAgICBjb25zdCBjbGlwUmVjdCA9IHRoaXMuY2xpcHBpbmdFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLmNhbnZhcy5zcGF3bkJ1cnN0KFxuICAgICAgeyB4OiBjbGlwUmVjdC5sZWZ0ICsgY2xpcFJlY3Qud2lkdGggKiAwLjU1LCB5OiBjbGlwUmVjdC50b3AgKyBjbGlwUmVjdC5oZWlnaHQgKiAwLjUgfSxcbiAgICAgICcjZjVjMjQyJyxcbiAgICAgIDI4XG4gICAgKTtcblxuICAgIHRoaXMuc29sdmVkSW5zaWdodFRleHQudGV4dENvbnRlbnQgPSBgJHtjLmRlZXBlckluc2lnaHR9JHtcbiAgICAgIGZsYXdsZXNzQm9udXMgPiAwID8gJyAgKCs3NSBGbGF3bGVzcyBBcmNoaXZlIEJvbnVzISknIDogJydcbiAgICB9YDtcbiAgICB0aGlzLm5leHRDYXNlQnRuLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMuY2FzZUluZGV4IDwgQ0FTRVMubGVuZ3RoIC0gMSA/ICdORVhUIENBU0UgRE9TU0lFUiBcdTIxOTInIDogJ1BSSU5UIE5FV1MgRkxBU0ggRURJVElPTiBcdTIxOTInO1xuICAgIHRoaXMuY2FzZVNvbHZlZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMucmVuZGVyQ2FzZSgpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VDYXNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmNhc2VJbmRleCA8IENBU0VTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVBhcGVyKCk7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4ICsgMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmluaXNoUm91bmQoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFJvdW5kKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLmF1ZGlvLnBsYXlQcmVzcygpO1xuXG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoQkVTVF9TQ09SRV9LRVksIHRoaXMuYmVzdFNjb3JlKTtcbiAgICB9XG5cbiAgICBjb25zdCB0b3RhbE1pc3Rha2VzID0gdGhpcy5yZXN1bHRzLnJlZHVjZSgoYWNjLCByKSA9PiBhY2MgKyByLm1pc3Rha2VzLCAwKTtcbiAgICBjb25zdCByYW5rID1cbiAgICAgIHRvdGFsTWlzdGFrZXMgPT09IDBcbiAgICAgICAgPyAnQ0hJRUYgQVJDSElWSVNUJ1xuICAgICAgICA6IHRvdGFsTWlzdGFrZXMgPD0gMlxuICAgICAgICAgID8gJ1NFTklPUiBERVNLIEVESVRPUidcbiAgICAgICAgICA6ICdDVUxUVVJBTCBSRVNFQVJDSEVSJztcblxuICAgIHRoaXMucHJlc3NTY29yZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuICAgIHRoaXMucHJlc3NCZXN0RWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5iZXN0U2NvcmUpO1xuICAgIHRoaXMucHJlc3NSYW5rRWwudGV4dENvbnRlbnQgPSByYW5rO1xuXG4gICAgdGhpcy5wcmVzc0VkaXRpb25MaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJlc3VsdHMpIHtcbiAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhcnRpY2xlJyk7XG4gICAgICBpdGVtLmNsYXNzTmFtZSA9ICdmbGFzaC1zdG9yeSc7XG5cbiAgICAgIGNvbnN0IGsgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGsuY2xhc3NOYW1lID0gJ2ZsYXNoLWtpY2tlcic7XG4gICAgICBrLnRleHRDb250ZW50ID0gYCR7ci5jYXNlTnVtYmVyfSBcdTIwMjIgREVDT0RFRDogJHtyLmFsbHVzaW9uUGhyYXNlcy5qb2luKCcgJiAnKX1gO1xuXG4gICAgICBjb25zdCBoID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaDMnKTtcbiAgICAgIGguY2xhc3NOYW1lID0gJ2ZsYXNoLWhlYWRsaW5lJztcbiAgICAgIGgudGV4dENvbnRlbnQgPSByLm5ld3NGbGFzaEhlYWRsaW5lO1xuXG4gICAgICBjb25zdCBzdWIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICBzdWIuY2xhc3NOYW1lID0gJ2ZsYXNoLXN1YmhlYWQnO1xuICAgICAgc3ViLnRleHRDb250ZW50ID0gci5uZXdzRmxhc2hTdWJoZWFkO1xuXG4gICAgICBpdGVtLmFwcGVuZENoaWxkKGspO1xuICAgICAgaXRlbS5hcHBlbmRDaGlsZChoKTtcbiAgICAgIGl0ZW0uYXBwZW5kQ2hpbGQoc3ViKTtcbiAgICAgIHRoaXMucHJlc3NFZGl0aW9uTGlzdC5hcHBlbmRDaGlsZChpdGVtKTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbnZhcy5zZXRMaW5rcyhbXSk7XG4gICAgdGhpcy5zeW5jU2NyZWVucygpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWdobGlnaHRTZWxlY3RlZEFsbHVzaW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IGNoaXBzID0gdGhpcy5jbGlwUGFzc2FnZS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmFsbHVzaW9uLWNoaXAnKTtcbiAgICBjaGlwcy5mb3JFYWNoKChjaGlwKSA9PiB7XG4gICAgICBjb25zdCBpZCA9IGNoaXAuZGF0YXNldC5hbGx1c2lvbklkO1xuICAgICAgY2hpcC5jbGFzc0xpc3QudG9nZ2xlKCdzZWxlY3RlZCcsIGlkID09PSB0aGlzLnNlbGVjdGVkQWxsdXNpb25JZCAmJiAhdGhpcy5saW5rcy5nZXQoaWQgfHwgJycpPy5kZWNvZGVkKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGl0VGVzdE9yaWdpbkNhcmQoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpOiBzdHJpbmcgfCBudWxsIHtcbiAgICBjb25zdCBjYXJkcyA9IHRoaXMuZHJhd2VyR3JpZC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmFyY2hpdmUtY2FyZCcpO1xuICAgIGZvciAoY29uc3QgY2FyZCBvZiBjYXJkcykge1xuICAgICAgaWYgKGNhcmQuY2xhc3NMaXN0LmNvbnRhaW5zKCdlbGltaW5hdGVkJykpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgciA9IGNhcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoY2xpZW50WCA+PSByLmxlZnQgLSA4ICYmIGNsaWVudFggPD0gci5yaWdodCArIDggJiYgY2xpZW50WSA+PSByLnRvcCAtIDggJiYgY2xpZW50WSA8PSByLmJvdHRvbSArIDgpIHtcbiAgICAgICAgcmV0dXJuIGNhcmQuZGF0YXNldC5vcmlnaW5JZCA/PyBudWxsO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2FyZEhvdmVyU3RhdGVzKGhvdmVyZWRPcmlnaW5JZDogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIGNvbnN0IGNhcmRzID0gdGhpcy5kcmF3ZXJHcmlkLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuYXJjaGl2ZS1jYXJkJyk7XG4gICAgY2FyZHMuZm9yRWFjaCgoY2FyZCkgPT4ge1xuICAgICAgY2FyZC5jbGFzc0xpc3QudG9nZ2xlKCdkcm9wLWhvdmVyJywgY2FyZC5kYXRhc2V0Lm9yaWdpbklkID09PSBob3ZlcmVkT3JpZ2luSWQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBbGx1c2lvblBpblBvaW50KGFsbHVzaW9uSWQ6IHN0cmluZyk6IFBvaW50IHwgbnVsbCB7XG4gICAgY29uc3QgY2hpcCA9IHRoaXMuY2xpcFBhc3NhZ2UucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oXG4gICAgICBgLmFsbHVzaW9uLWNoaXBbZGF0YS1hbGx1c2lvbi1pZD1cIiR7YWxsdXNpb25JZH1cIl0gLmNoaXAtcGluYFxuICAgICk7XG4gICAgaWYgKCFjaGlwKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCByID0gY2hpcC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICByZXR1cm4geyB4OiByLmxlZnQgKyByLndpZHRoICogMC41LCB5OiByLnRvcCArIHIuaGVpZ2h0ICogMC41IH07XG4gIH1cblxuICBwcml2YXRlIGdldENhcmRQaW5Qb2ludChvcmlnaW5JZDogc3RyaW5nKTogUG9pbnQgfCBudWxsIHtcbiAgICBjb25zdCBwaW4gPSB0aGlzLmRyYXdlckdyaWQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oXG4gICAgICBgLmFyY2hpdmUtY2FyZFtkYXRhLW9yaWdpbi1pZD1cIiR7b3JpZ2luSWR9XCJdIC5jYXJkLXBpbmBcbiAgICApO1xuICAgIGlmICghcGluKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCByID0gcGluLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIHJldHVybiB7IHg6IHIubGVmdCArIHIud2lkdGggKiAwLjUsIHk6IHIudG9wICsgci5oZWlnaHQgKiAwLjUgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q2FyZENlbnRlclBvaW50KG9yaWdpbklkOiBzdHJpbmcpOiBQb2ludCB8IG51bGwge1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmRyYXdlckdyaWQucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oXG4gICAgICBgLmFyY2hpdmUtY2FyZFtkYXRhLW9yaWdpbi1pZD1cIiR7b3JpZ2luSWR9XCJdYFxuICAgICk7XG4gICAgaWYgKCFjYXJkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCByID0gY2FyZC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICByZXR1cm4geyB4OiByLmxlZnQgKyByLndpZHRoICogMC41LCB5OiByLnRvcCArIHIuaGVpZ2h0ICogMC41IH07XG4gIH1cblxuICBwcml2YXRlIHJlY29tcHV0ZUxpbmtHZW9tZXRyeSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5jYW52YXMuc2V0TGlua3MoW10pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCByZW5kZXJlZDogUmVuZGVyZWRMaW5rW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IGxpbmsgb2YgdGhpcy5saW5rcy52YWx1ZXMoKSkge1xuICAgICAgY29uc3QgZnJvbSA9IHRoaXMuZ2V0QWxsdXNpb25QaW5Qb2ludChsaW5rLmFsbHVzaW9uSWQpO1xuICAgICAgY29uc3QgdG8gPSB0aGlzLmdldENhcmRQaW5Qb2ludChsaW5rLm9yaWdpbklkKTtcbiAgICAgIGlmIChmcm9tICYmIHRvKSB7XG4gICAgICAgIHJlbmRlcmVkLnB1c2goeyBmcm9tLCB0bywgY29sb3I6IGxpbmsuY29sb3IsIGRlY29kZWQ6IGxpbmsuZGVjb2RlZCB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5jYW52YXMuc2V0TGlua3MocmVuZGVyZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBtb3ZlS2V5Ym9hcmRGb2N1cyhkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY2FzZVNvbHZlZCkgcmV0dXJuO1xuICAgIGNvbnN0IHNlbGVjdG9yID0gdGhpcy5kZWNvZGluZ0FsbHVzaW9uSWRcbiAgICAgID8gJyNkZWNvZGUtY2hvaWNlcyAuY2hvaWNlLWJ0bjpub3QoOmRpc2FibGVkKSdcbiAgICAgIDogJyNkcmF3ZXItZ3JpZCAuYXJjaGl2ZS1jYXJkOm5vdCguZWxpbWluYXRlZCknO1xuICAgIGNvbnN0IGl0ZW1zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PihzZWxlY3RvcikpO1xuICAgIGlmIChpdGVtcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBpdGVtcy5mb3JFYWNoKChlbCkgPT4gZWwuY2xhc3NMaXN0LnJlbW92ZSgna2ItZm9jdXMnKSk7XG4gICAgdGhpcy5rYkZvY3VzSW5kZXggPSAodGhpcy5rYkZvY3VzSW5kZXggKyBkZWx0YSArIGl0ZW1zLmxlbmd0aCkgJSBpdGVtcy5sZW5ndGg7XG4gICAgY29uc3QgYWN0aXZlID0gaXRlbXNbdGhpcy5rYkZvY3VzSW5kZXhdO1xuICAgIGFjdGl2ZS5jbGFzc0xpc3QuYWRkKCdrYi1mb2N1cycpO1xuICAgIGFjdGl2ZS5zY3JvbGxJbnRvVmlldz8uKHsgYmxvY2s6ICduZWFyZXN0JyB9KTtcblxuICAgIC8vIFNob3cgYSBzdWJ0bGUgcHJldmlldyBuZW9uIGNvcmQgd2hlbiBuYXZpZ2F0aW5nIGFyY2hpdmUgY2FyZHMgd2l0aCBrZXlib2FyZFxuICAgIGlmICghdGhpcy5kZWNvZGluZ0FsbHVzaW9uSWQgJiYgdGhpcy5zZWxlY3RlZEFsbHVzaW9uSWQpIHtcbiAgICAgIGNvbnN0IG9yaWdpbklkID0gYWN0aXZlLmRhdGFzZXQub3JpZ2luSWQ7XG4gICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmN1cnJlbnRDYXNlLmFsbHVzaW9ucy5maW5kKChhKSA9PiBhLmlkID09PSB0aGlzLnNlbGVjdGVkQWxsdXNpb25JZCk7XG4gICAgICBpZiAob3JpZ2luSWQgJiYgdGFyZ2V0ICYmICF0aGlzLmxpbmtzLmhhcyh0YXJnZXQuaWQpKSB7XG4gICAgICAgIGNvbnN0IGZyb20gPSB0aGlzLmdldEFsbHVzaW9uUGluUG9pbnQodGFyZ2V0LmlkKTtcbiAgICAgICAgY29uc3QgdG8gPSB0aGlzLmdldENhcmRQaW5Qb2ludChvcmlnaW5JZCk7XG4gICAgICAgIGlmIChmcm9tICYmIHRvKSB7XG4gICAgICAgICAgdGhpcy5jYW52YXMuc2V0RHJhZ0xpbmUoeyBmcm9tLCB0bywgY29sb3I6IHRhcmdldC5jb2xvciwgaG92ZXJlZFRhcmdldDogdG8gfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFjdGl2YXRlS2V5Ym9hcmRGb2N1cygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5jYXNlU29sdmVkKSB7XG4gICAgICB0aGlzLmFkdmFuY2VDYXNlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlbGVjdG9yID0gdGhpcy5kZWNvZGluZ0FsbHVzaW9uSWRcbiAgICAgID8gJyNkZWNvZGUtY2hvaWNlcyAuY2hvaWNlLWJ0bjpub3QoOmRpc2FibGVkKSdcbiAgICAgIDogJyNkcmF3ZXItZ3JpZCAuYXJjaGl2ZS1jYXJkOm5vdCguZWxpbWluYXRlZCknO1xuICAgIGNvbnN0IGl0ZW1zID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PihzZWxlY3RvcikpO1xuICAgIGlmIChpdGVtcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbih0aGlzLmtiRm9jdXNJbmRleCwgaXRlbXMubGVuZ3RoIC0gMSkpO1xuICAgIHRoaXMuY2FudmFzLnNldERyYWdMaW5lKG51bGwpO1xuICAgIGl0ZW1zW2lkeF0uY2xpY2soKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDYXNlO1xuICAgIGNvbnN0IGRlY29kZWRDb3VudCA9IEFycmF5LmZyb20odGhpcy5saW5rcy52YWx1ZXMoKSkuZmlsdGVyKChsKSA9PiBsLmRlY29kZWQpLmxlbmd0aDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLmJlc3RTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBsaXZlczogdGhpcy5mbGFzaGxpZ2h0Q2hhcmdlcyxcbiAgICAgIGNhc2VJbmRleDogdGhpcy5jYXNlSW5kZXgsXG4gICAgICB0b3RhbENhc2VzOiBDQVNFUy5sZW5ndGgsXG4gICAgICBmbGFzaGxpZ2h0Q2hhcmdlczogdGhpcy5mbGFzaGxpZ2h0Q2hhcmdlcyxcbiAgICAgIG1heEZsYXNobGlnaHRDaGFyZ2VzOiBNQVhfRkxBU0hMSUdIVCxcbiAgICAgIGxpbmtlZENvdW50OiB0aGlzLmxpbmtzLnNpemUsXG4gICAgICBkZWNvZGVkQ291bnQsXG4gICAgICB0b3RhbEFsbHVzaW9uc0luQ2FzZTogYy5hbGx1c2lvbnMubGVuZ3RoLFxuICAgICAgbWlzdGFrZXNJbkNhc2U6IHRoaXMubWlzdGFrZXNJbkNhc2UsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgYWN0aXZlQWxsdXNpb25JZDogdGhpcy5zZWxlY3RlZEFsbHVzaW9uSWQsXG4gICAgICAgIGRyYWdnaW5nOiB0aGlzLmFjdGl2ZURyYWcgIT09IG51bGwsXG4gICAgICAgIGNhc2VzU29sdmVkOiB0aGlzLnJlc3VsdHMubGVuZ3RoLFxuICAgICAgICBmb2N1c2VkSW5kZXg6IHRoaXMua2JGb2N1c0luZGV4LFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBnYW1lSW5zdGFuY2UuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5jYW52YXMudXBkYXRlKGR0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlY29tcHV0ZUxpbmtHZW9tZXRyeSgpO1xuICAgICAgICB0aGlzLmNhbnZhcy5yZW5kZXIoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc2VsZWN0QWxsdXNpb246IChpZDogc3RyaW5nKSA9PiB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRBbGx1c2lvbklkID0gaWQ7XG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0U2VsZWN0ZWRBbGx1c2lvbigpO1xuICAgICAgfSxcbiAgICAgIGF0dGVtcHRMaW5rOiAoYWxsdXNpb25JZDogc3RyaW5nLCBvcmlnaW5JZDogc3RyaW5nKSA9PiB7XG4gICAgICAgIHJldHVybiB0aGlzLmF0dGVtcHRMaW5rKGFsbHVzaW9uSWQsIG9yaWdpbklkKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RNZWFuaW5nOiAoY2hvaWNlSWQ6IHN0cmluZykgPT4ge1xuICAgICAgICBjb25zdCBpZCA9IHRoaXMuZGVjb2RpbmdBbGx1c2lvbklkO1xuICAgICAgICBpZiAoIWlkKSByZXR1cm4gZmFsc2U7XG4gICAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuY3VycmVudENhc2UuYWxsdXNpb25zLmZpbmQoKGEpID0+IGEuaWQgPT09IGlkKTtcbiAgICAgICAgaWYgKCF0YXJnZXQpIHJldHVybiBmYWxzZTtcbiAgICAgICAgcmV0dXJuIHRoaXMuc2VsZWN0TWVhbmluZ0Nob2ljZSh0YXJnZXQsIGNob2ljZUlkKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb29wKCk6IHZvaWQge1xuICAgIGNvbnN0IHRpY2sgPSAodHM6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmxhc3RUcykgdGhpcy5sYXN0VHMgPSB0cztcbiAgICAgIGNvbnN0IGR0ID0gKHRzIC0gdGhpcy5sYXN0VHMpIC8gMTAwMDtcbiAgICAgIHRoaXMubGFzdFRzID0gdHM7XG5cbiAgICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgICAgdGhpcy5jYW52YXMudXBkYXRlKGR0KTtcbiAgICAgICAgdGhpcy5jYW52YXMucmVuZGVyKCk7XG4gICAgICB9XG4gICAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICAgIH07XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxufVxuXG5sZXQgZ2FtZUluc3RhbmNlOiBBbGx1c2lvblZhdWx0R2FtZTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gRmFsbGJhY2sgaWYgZm9udHMgQVBJIHVuYXZhaWxhYmxlXG4gIH1cbiAgZ2FtZUluc3RhbmNlID0gbmV3IEFsbHVzaW9uVmF1bHRHYW1lKCk7XG59XG5cbnZvaWQgYm9vdCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFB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
