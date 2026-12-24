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

  // src/audio/soundManager.ts
  var TRACKS = {
    bgm: "assets/audio/debate_hall_bgm.mp3",
    hover: "assets/audio/sfx_hover.wav",
    concession: "assets/audio/sfx_concession.wav",
    wrong: "assets/audio/sfx_wrong.wav",
    shatter: "assets/audio/sfx_shatter.wav",
    tick: "assets/audio/sfx_tick.wav",
    warn: "assets/audio/sfx_warn.wav",
    lose: "assets/audio/sfx_lose.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var SoundManager = class {
    audio;
    loaded = false;
    bgmStarted = false;
    unlocked = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "counterclaim_gambit_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async init() {
      if (this.loaded) return;
      try {
        await this.audio.load(TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      if (!this.unlocked) {
        this.unlocked = true;
        void this.audio.unlock();
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      if (!next && this.unlocked && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return next;
    }
    playHover() {
      if (!this.unlocked) return;
      this.audio.playSfx("hover", { volume: 0.32, jitter: 0.06, minGapMs: 65 });
    }
    playConcession() {
      if (!this.unlocked) return;
      this.audio.playSfx("concession", { volume: 0.7 });
    }
    playWrong() {
      if (!this.unlocked) return;
      this.audio.playSfx("wrong", { volume: 0.68 });
    }
    playShatter() {
      if (!this.unlocked) return;
      this.audio.playSfx("shatter", { volume: 0.85 });
    }
    playTick() {
      if (!this.unlocked) return;
      this.audio.playSfx("tick", { volume: 0.25, minGapMs: 400 });
    }
    playWarn() {
      if (!this.unlocked) return;
      this.audio.playSfx("warn", { volume: 0.48, minGapMs: 400 });
    }
    playLose() {
      if (!this.unlocked) return;
      this.audio.playSfx("lose", { volume: 0.72 });
    }
    playVictory() {
      if (!this.unlocked) return;
      this.audio.playSfx("victory", { volume: 0.78 });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/rounds.ts
  var DEBATE_ROUNDS = [
    {
      id: "year-round-schooling",
      topic: "Year-Round Schooling",
      playerPosition: "Position: Keep traditional summer break with targeted bridge camps",
      counterclaim: "Long summer breaks cause students to lose up to 20% of their math and reading gains, widening achievement gaps before fall.",
      concessions: [
        {
          id: "yrs-c-good",
          text: "While critics rightly note that long summer breaks can widen learning gaps,",
          quality: "correct",
          feedback: "Fair concession! You acknowledged the real learning-loss concern respectfully."
        },
        {
          id: "yrs-c-straw",
          text: "Opponents only push year-round calendars because they want to ruin kids\u2019 summers,",
          quality: "strawman",
          feedback: "Strawman! Attacking motives instead of the argument weakens your credibility. (-4s)"
        },
        {
          id: "yrs-c-off",
          text: "Although school cafeterias serve fresh fruit during the month of July,",
          quality: "offtopic",
          feedback: "Off-topic! Your transition must directly address the opponent\u2019s point on learning loss. (-4s)"
        }
      ],
      rebuttals: [
        {
          id: "yrs-r-good",
          exhibitLabel: "Exhibit A \u2022 12-District Study",
          text: "year-round schedules show no higher annual test scores, whereas free 4-week summer bridge camps recover 90% of skill loss at one-third the cost.",
          quality: "correct",
          feedback: "Targeted data! Directly compares outcomes and offers a proven, lower-cost solution."
        },
        {
          id: "yrs-r-anec",
          exhibitLabel: "Exhibit B \u2022 Personal Story",
          text: "my older cousin attended a traditional school and still earned straight A\u2019s in eighth grade.",
          quality: "anecdotal",
          feedback: "Anecdotal! One personal story cannot outweigh district-wide learning-loss evidence. (-5s)"
        },
        {
          id: "yrs-r-mis",
          exhibitLabel: "Exhibit C \u2022 Bus Fuel Report",
          text: "district buses burn 14% less diesel fuel when winter routes are combined across neighborhoods.",
          quality: "mismatched",
          feedback: "Mismatched evidence! Bus fuel data does not answer the concern about summer learning loss. (-5s)"
        }
      ],
      successExplanation: "You respectfully recognized summer learning loss, then countered it directly with multi-district outcome and cost data."
    },
    {
      id: "protected-bike-lanes",
      topic: "Protected City Bike Lanes",
      playerPosition: "Position: Build protected bike lanes along downtown avenues",
      counterclaim: "Removing a car lane for bicycles could slow downtown traffic and reduce curbside parking for local shop customers.",
      concessions: [
        {
          id: "bike-c-good",
          text: "Although it is true that reallocating a lane reduces some curbside parking spaces,",
          quality: "correct",
          feedback: "Strong nuance! You showed you understand local merchants\u2019 parking concerns."
        },
        {
          id: "bike-c-straw",
          text: "Anyone concerned about curbside parking clearly wants polluted, gridlocked streets,",
          quality: "strawman",
          feedback: "Dismissive strawman! Exaggerating the other side\u2019s stance undermines respectful debate. (-4s)"
        },
        {
          id: "bike-c-off",
          text: "While bicycles have been ridden on paved roads for over a century,",
          quality: "offtopic",
          feedback: "Weak transition! Mentioning bike history ignores the opponent\u2019s traffic and parking point. (-4s)"
        }
      ],
      rebuttals: [
        {
          id: "bike-r-good",
          exhibitLabel: "Exhibit A \u2022 14-City Retail Audit",
          text: "streets with protected bike lanes saw local retail sales rise 18% and cyclist injuries drop 49% without increasing average commute times.",
          quality: "correct",
          feedback: "Direct hit! Counters both shop revenue and traffic flow with multi-city data."
        },
        {
          id: "bike-r-anec",
          exhibitLabel: "Exhibit B \u2022 Weekend Poll",
          text: "three cyclists in our neighborhood say they really enjoy riding downtown on sunny afternoons.",
          quality: "anecdotal",
          feedback: "Too anecdotal! Three opinions do not address downtown traffic or shop sales. (-5s)"
        },
        {
          id: "bike-r-mis",
          exhibitLabel: "Exhibit C \u2022 Park Tree Census",
          text: "the parks department planted 600 new shade trees in suburban neighborhoods over the past two years.",
          quality: "mismatched",
          feedback: "Mismatched exhibit! Suburban tree planting does not counter downtown parking concerns. (-5s)"
        }
      ],
      successExplanation: "By conceding the parking trade-off and citing the 14-city retail and commute audit, you neutralized the objection cleanly."
    },
    {
      id: "daily-homework-limits",
      topic: "Daily Homework Limits",
      playerPosition: "Position: Cap middle-school homework at 45 minutes per night",
      counterclaim: "Independent evening practice reinforces classroom lessons and builds the time-management habits students need for high school.",
      concessions: [
        {
          id: "hw-c-good",
          text: "While advocates make a fair point that independent practice builds study habits,",
          quality: "correct",
          feedback: "Well phrased! You credited the real value of independent practice."
        },
        {
          id: "hw-c-straw",
          text: "Supporters of heavy homework just want students to lose all their free time,",
          quality: "strawman",
          feedback: "Strawman! Assume good-faith goals instead of stereotyping the opponent. (-4s)"
        },
        {
          id: "hw-c-off",
          text: "Even though student backpacks now come in many durable fabrics,",
          quality: "offtopic",
          feedback: "Off-topic! Stay focused on practice and time-management skills. (-4s)"
        }
      ],
      rebuttals: [
        {
          id: "hw-r-good",
          exhibitLabel: "Exhibit A \u2022 Sleep & Learning Study",
          text: "research across grades 6\u20138 shows homework beyond 45\u201360 minutes adds zero test-score gain while cutting teen sleep by 42 minutes.",
          quality: "correct",
          feedback: "Precise evidence! Shows why a 45-minute cap preserves practice benefits without burnout."
        },
        {
          id: "hw-r-anec",
          exhibitLabel: "Exhibit B \u2022 Lunchroom Chat",
          text: "everyone at my lunch table agrees that long math packets are boring to finish.",
          quality: "anecdotal",
          feedback: "Weak evidence! Personal complaints cannot rebut a point about academic habits. (-5s)"
        },
        {
          id: "hw-r-mis",
          exhibitLabel: "Exhibit C \u2022 Library Catalog",
          text: "our school library added 250 new graphic novels to its reading shelves this semester.",
          quality: "mismatched",
          feedback: "Mismatched data! Library books do not address evening practice or test outcomes. (-5s)"
        }
      ],
      successExplanation: "You affirmed the value of practice, then used grade-level research to prove a 45-minute cap is the sweet spot."
    },
    {
      id: "clean-energy-mandate",
      topic: "Clean Energy Grid Mandate",
      playerPosition: "Position: Transition city utilities to 70% renewable power in 10 years",
      counterclaim: "Upgrading power lines and building solar and wind farms require major upfront spending that could raise monthly utility bills.",
      concessions: [
        {
          id: "eng-c-good",
          text: "Admittedly, upgrading the power grid requires significant upfront investment,",
          quality: "correct",
          feedback: "Respectful concession! Facing the upfront cost head-on boosts your authority."
        },
        {
          id: "eng-c-straw",
          text: "Critics of clean energy clearly do not care about protecting the planet\u2019s air,",
          quality: "strawman",
          feedback: "Strawman! Cost concerns are real\u2014never dismiss them as bad intentions. (-4s)"
        },
        {
          id: "eng-c-off",
          text: "While wind turbines are very tall white towers built on open hills,",
          quality: "offtopic",
          feedback: "Off-topic! Acknowledge the financial cost concern instead of describing turbines. (-4s)"
        }
      ],
      rebuttals: [
        {
          id: "eng-r-good",
          exhibitLabel: "Exhibit A \u2022 State Utility Forecast",
          text: "because wind and solar carry zero fuel costs, participating towns cut household electric bills 12% by Year 4 and save $18M in health costs.",
          quality: "correct",
          feedback: "Compelling rebuttal! Directly answers bill worries with 4-year savings projections."
        },
        {
          id: "eng-r-anec",
          exhibitLabel: "Exhibit B \u2022 Neighbor\u2019s Quote",
          text: "my uncle says the new solar panels look really sleek on top of his garage roof.",
          quality: "anecdotal",
          feedback: "Anecdotal! Appearance does not answer household utility bill concerns. (-5s)"
        },
        {
          id: "eng-r-mis",
          exhibitLabel: "Exhibit C \u2022 Recycling Report",
          text: "curbside aluminum can recycling climbed 9% across the county last spring.",
          quality: "mismatched",
          feedback: "Mismatched data! Can recycling rates do not counter electricity cost arguments. (-5s)"
        }
      ],
      successExplanation: "Acknowledging upfront investment while showing lower long-term bills turned the opponent\u2019s strongest economic point around."
    },
    {
      id: "public-transit-expansion",
      topic: "Public Transit Expansion",
      playerPosition: "Position: Fund frequent 10-minute electric bus rapid transit",
      counterclaim: "Running more buses during off-peak hours leaves some vehicles half-empty, costing taxpayers extra money per rider.",
      concessions: [
        {
          id: "tr-c-good",
          text: "It is reasonable to note that off-peak buses carry fewer passengers per trip,",
          quality: "correct",
          feedback: "Balanced concession! You accepted the off-peak ridership reality honestly."
        },
        {
          id: "tr-c-straw",
          text: "Opponents of bus funding just want commuters trapped in endless traffic jams,",
          quality: "strawman",
          feedback: "Strawman! Address taxpayer efficiency rather than misrepresenting motives. (-4s)"
        },
        {
          id: "tr-c-off",
          text: "Although our city\u2019s electric buses are painted silver and blue with wide windows,",
          quality: "offtopic",
          feedback: "Off-topic! Your concession must connect to off-peak cost and ridership. (-4s)"
        }
      ],
      rebuttals: [
        {
          id: "tr-r-good",
          exhibitLabel: "Exhibit A \u2022 Regional Transit Audit",
          text: "reliable 10-minute bus service grew total ridership 34%, cut highway congestion 16%, and saved $4 in road repairs for every $1 invested.",
          quality: "correct",
          feedback: "Targeted ROI data! Shows how dependable frequency pays back taxpayers."
        },
        {
          id: "tr-r-anec",
          exhibitLabel: "Exhibit B \u2022 Single Ride Note",
          text: "I took the crosstown bus once last Tuesday afternoon and arrived right on time.",
          quality: "anecdotal",
          feedback: "Anecdotal! One punctual trip does not answer system-wide taxpayer cost. (-5s)"
        },
        {
          id: "tr-r-mis",
          exhibitLabel: "Exhibit C \u2022 Airport Cargo Log",
          text: "regional cargo flights delivered 8% more holiday packages last December.",
          quality: "mismatched",
          feedback: "Mismatched evidence! Air freight has nothing to do with city bus efficiency. (-5s)"
        }
      ],
      successExplanation: "You conceded lower off-peak loads and countered with system-wide ridership growth and road-repair savings."
    },
    {
      id: "later-school-start-times",
      topic: "Later School Start Times",
      playerPosition: "Position: Shift middle and high school start times from 7:30 to 8:30 AM",
      counterclaim: "Starting an hour later could complicate parent work drop-offs and push after-school sports practices into dusk.",
      concessions: [
        {
          id: "st-c-good",
          text: "While families rightly raise concerns about morning drop-offs and sports schedules,",
          quality: "correct",
          feedback: "Respectful and specific! You validated real family logistics."
        },
        {
          id: "st-c-straw",
          text: "Early-start supporters just want teenagers to feel exhausted every morning,",
          quality: "strawman",
          feedback: "Strawman! Don\u2019t twist scheduling concerns into hostility toward students. (-4s)"
        },
        {
          id: "st-c-off",
          text: "Although digital alarm clocks have been sold in stores for decades,",
          quality: "offtopic",
          feedback: "Off-topic! Directly address drop-offs and after-school activities. (-4s)"
        }
      ],
      rebuttals: [
        {
          id: "st-r-good",
          exhibitLabel: "Exhibit A \u2022 3-Year District Pilot",
          text: "staggering bus tiers solved drop-off conflicts while an 8:30 AM start lifted attendance 11%, raised math scores, and cut tardiness in half.",
          quality: "correct",
          feedback: "Complete counter! Solves the logistics issue and proves strong academic gains."
        },
        {
          id: "st-r-anec",
          exhibitLabel: "Exhibit B \u2022 Student Blog",
          text: "I always feel much happier whenever I get to sleep in on Saturday mornings.",
          quality: "anecdotal",
          feedback: "Anecdotal! Weekend sleep habits do not resolve weekday logistics or prove gains. (-5s)"
        },
        {
          id: "st-r-mis",
          exhibitLabel: "Exhibit C \u2022 Gym Floor Memo",
          text: "the district refinished two middle-school basketball courts during winter break.",
          quality: "mismatched",
          feedback: "Mismatched exhibit! Refinished gym floors do not address start-time scheduling. (-5s)"
        }
      ],
      successExplanation: "You respected family scheduling needs and presented a 3-year district pilot showing both bus solutions and student gains."
    }
  ];

  // src/game/engine.ts
  var ROUND_DURATION_SECONDS = 30;
  var STATS_STORAGE_KEY = "counterclaim_gambit_stats_v1";
  var DEFAULT_STATS = {
    highScore: 0,
    bestRoundsWon: 0,
    matchesPlayed: 0
  };
  function shuffleArray(items) {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  var DebateEngine = class {
    sound;
    tableVfx;
    screen = "title";
    phase = "concession";
    paused = false;
    matchRounds = [];
    roundIndex = 0;
    outcomes = [];
    score = 0;
    credibility = 50;
    timeRemaining = ROUND_DURATION_SECONDS;
    lastWholeSecond = ROUND_DURATION_SECONDS;
    mistakesThisRound = 0;
    shuffledConcessions = [];
    shuffledRebuttals = [];
    eliminatedIds = /* @__PURE__ */ new Set();
    chosenConcession = null;
    focusIndex = 0;
    feedbackTimer = 0;
    resolutionLock = false;
    savedStats = { ...DEFAULT_STATS };
    gamepadCooldown = 0;
    // DOM References
    elTitleScreen = document.getElementById("title-screen");
    elSummaryScreen = document.getElementById("summary-screen");
    elHudBar = document.getElementById("hud-bar");
    elArena = document.getElementById("arena");
    elTitleBest = document.getElementById("title-best");
    elHudRound = document.getElementById("hud-round");
    elHudPips = document.getElementById("hud-pips");
    elHudCredPct = document.getElementById("hud-credibility-pct");
    elHudCredFill = document.getElementById("hud-credibility-fill");
    elHudTimerPill = document.getElementById("hud-timer-pill");
    elHudTimer = document.getElementById("hud-timer");
    elHudScore = document.getElementById("hud-score");
    elBtnMute = document.getElementById("btn-mute");
    elTopicName = document.getElementById("topic-name");
    elTopicStance = document.getElementById("topic-stance");
    elAmberCard = document.getElementById("amber-card");
    elAmberClaim = document.getElementById("amber-claim-text");
    elStampUnchallenged = document.getElementById("stamp-unchallenged");
    elStepIndicator = document.getElementById("step-indicator");
    elStepBadge = document.getElementById("step-badge");
    elStepPrompt = document.getElementById("step-prompt");
    elConcessionLocked = document.getElementById("concession-locked");
    elFeedbackToast = document.getElementById("feedback-toast");
    elResolutionCard = document.getElementById("resolution-card");
    elResolutionTitle = document.getElementById("resolution-title");
    elResolutionQuote = document.getElementById("resolution-quote");
    elResolutionWhy = document.getElementById("resolution-why");
    elBtnNextRound = document.getElementById("btn-next-round");
    elPlayerHand = document.getElementById("player-hand");
    elBtnPlay = document.getElementById("btn-play");
    elBtnPlayAgain = document.getElementById("btn-play-again");
    elSummaryRank = document.getElementById("summary-rank");
    elSummaryHeading = document.getElementById("summary-heading");
    elSummaryRounds = document.getElementById("summary-rounds");
    elSummaryCredibility = document.getElementById("summary-credibility");
    elSummaryScore = document.getElementById("summary-score");
    elSummaryNote = document.getElementById("summary-note");
    onKeyDownBound;
    constructor(sound, tableVfx) {
      this.sound = sound;
      this.tableVfx = tableVfx;
      this.onKeyDownBound = (e) => this.handleKeyDown(e);
      window.addEventListener("keydown", this.onKeyDownBound);
      this.bindButtons();
      this.updateMuteButton();
      void this.hydrateStats();
    }
    async hydrateStats() {
      try {
        const raw = await loadState(STATS_STORAGE_KEY, DEFAULT_STATS);
        this.savedStats = {
          highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
          bestRoundsWon: Number.isFinite(raw.bestRoundsWon) ? Number(raw.bestRoundsWon) : 0,
          matchesPlayed: Number.isFinite(raw.matchesPlayed) ? Number(raw.matchesPlayed) : 0
        };
        this.renderTitleBest();
      } catch {
      }
    }
    renderTitleBest() {
      if (this.savedStats.highScore > 0) {
        this.elTitleBest.textContent = `Best Record: ${this.savedStats.highScore} pts \u2022 ${this.savedStats.bestRoundsWon}/${DEBATE_ROUNDS.length} Rounds Won`;
      } else {
        this.elTitleBest.textContent = `${DEBATE_ROUNDS.length} Timed Rounds \u2022 30s per Round \u2022 Tap or Press 1\u20133`;
      }
    }
    bindButtons() {
      const startAction = () => {
        this.sound.unlockAndStartBgm();
        this.startMatch();
      };
      this.elBtnPlay.addEventListener("click", startAction);
      this.elBtnPlayAgain.addEventListener("click", startAction);
      this.elBtnNextRound.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.nextRound();
      });
      this.elBtnMute.addEventListener("click", () => {
        this.sound.unlockAndStartBgm();
        this.sound.toggleMute();
        this.updateMuteButton();
      });
    }
    updateMuteButton() {
      const muted = this.sound.isMuted();
      this.elBtnMute.textContent = muted ? "MUTE" : "SFX";
      this.elBtnMute.style.opacity = muted ? "0.6" : "1";
    }
    handleKeyDown(e) {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === "m") {
        this.sound.unlockAndStartBgm();
        this.sound.toggleMute();
        this.updateMuteButton();
        return;
      }
      if (this.screen === "title" && (key === "enter" || key === " ")) {
        e.preventDefault();
        this.sound.unlockAndStartBgm();
        this.startMatch();
        return;
      }
      if (this.screen === "gameover" && (key === "enter" || key === " ")) {
        e.preventDefault();
        this.sound.unlockAndStartBgm();
        this.startMatch();
        return;
      }
      if (this.screen === "playing") {
        if (this.phase === "resolved") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.nextRound();
          }
          return;
        }
        if (key === "1" || key === "2" || key === "3") {
          e.preventDefault();
          this.sound.unlockAndStartBgm();
          this.selectOption(Number(key) - 1);
        } else if (key === "arrowleft" || key === "a") {
          this.focusIndex = (this.focusIndex + 2) % 3;
          this.highlightGamepadFocus();
        } else if (key === "arrowright" || key === "d") {
          this.focusIndex = (this.focusIndex + 1) % 3;
          this.highlightGamepadFocus();
        } else if (key === "enter" || key === " ") {
          e.preventDefault();
          this.sound.unlockAndStartBgm();
          this.selectOption(this.focusIndex);
        }
      }
    }
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
        return;
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (!pad) return;
      const axisX = pad.axes[0] ?? 0;
      const left = pad.buttons[14]?.pressed || axisX < -0.5;
      const right = pad.buttons[15]?.pressed || axisX > 0.5;
      const confirm = pad.buttons[0]?.pressed || pad.buttons[9]?.pressed;
      if (this.screen === "title" || this.screen === "gameover") {
        if (confirm) {
          this.gamepadCooldown = 0.35;
          this.sound.unlockAndStartBgm();
          this.startMatch();
        }
        return;
      }
      if (this.screen === "playing") {
        if (this.phase === "resolved") {
          if (confirm) {
            this.gamepadCooldown = 0.35;
            this.nextRound();
          }
          return;
        }
        if (left) {
          this.focusIndex = (this.focusIndex + 2) % 3;
          this.highlightGamepadFocus();
          this.gamepadCooldown = 0.2;
        } else if (right) {
          this.focusIndex = (this.focusIndex + 1) % 3;
          this.highlightGamepadFocus();
          this.gamepadCooldown = 0.2;
        } else if (confirm) {
          this.gamepadCooldown = 0.3;
          this.sound.unlockAndStartBgm();
          this.selectOption(this.focusIndex);
        }
      }
    }
    highlightGamepadFocus() {
      const cards = this.elPlayerHand.querySelectorAll(".strategy-card");
      cards.forEach((btn, idx) => {
        btn.classList.toggle("gamepad-focus", idx === this.focusIndex);
      });
    }
    startMatch() {
      this.screen = "playing";
      this.matchRounds = [...DEBATE_ROUNDS];
      this.roundIndex = 0;
      this.outcomes = [];
      this.score = 0;
      this.credibility = 50;
      this.tableVfx.setCredibility(this.credibility);
      this.elTitleScreen.classList.add("hidden");
      this.elSummaryScreen.classList.add("hidden");
      this.elHudBar.classList.remove("hidden");
      this.elArena.classList.remove("hidden");
      this.beginRound(0);
    }
    beginRound(index) {
      this.roundIndex = index;
      this.phase = "concession";
      this.timeRemaining = ROUND_DURATION_SECONDS;
      this.lastWholeSecond = ROUND_DURATION_SECONDS;
      this.mistakesThisRound = 0;
      this.eliminatedIds.clear();
      this.chosenConcession = null;
      this.focusIndex = 0;
      this.feedbackTimer = 0;
      this.resolutionLock = false;
      const round = this.matchRounds[this.roundIndex];
      this.shuffledConcessions = shuffleArray(round.concessions);
      this.shuffledRebuttals = shuffleArray(round.rebuttals);
      this.elAmberCard.classList.remove("shattered", "unchallenged");
      this.elStampUnchallenged.classList.add("hidden");
      this.elConcessionLocked.classList.add("hidden");
      this.elFeedbackToast.classList.add("hidden");
      this.elResolutionCard.classList.add("hidden");
      this.elStepIndicator.classList.remove("hidden");
      this.elPlayerHand.classList.remove("hidden");
      this.elTopicName.textContent = `Topic: ${round.topic}`;
      this.elTopicStance.textContent = round.playerPosition;
      this.elAmberClaim.textContent = `\u201C${round.counterclaim}\u201D`;
      this.updateStepHeader();
      this.renderHand();
      this.renderHud();
    }
    updateStepHeader() {
      if (this.phase === "concession") {
        this.elStepBadge.textContent = "STEP 1 / 2";
        this.elStepPrompt.textContent = "Select a fair concession transition";
      } else if (this.phase === "rebuttal") {
        this.elStepBadge.textContent = "STEP 2 / 2";
        this.elStepPrompt.textContent = "Deploy a targeted rebuttal exhibit";
      }
    }
    renderHand() {
      this.elPlayerHand.innerHTML = "";
      if (this.phase === "concession") {
        this.shuffledConcessions.forEach((opt, idx) => {
          const isElim = this.eliminatedIds.has(opt.id);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `strategy-card${isElim ? " eliminated" : ""}`;
          btn.disabled = isElim;
          btn.dataset.index = String(idx);
          btn.innerHTML = `
          <div>
            <div class="card-top-row">
              <span class="card-type-label">
                <img class="card-mini-seal" src="assets/sprites/blue_seal.png" alt="" />
                Concession Transition
              </span>
              <span class="card-hotkey">${idx + 1}</span>
            </div>
            <p class="card-copy">\u201C${opt.text}\u201D</p>
          </div>
          ${isElim ? `<div class="card-status-tag">${opt.quality === "strawman" ? "\u2717 Strawman" : "\u2717 Off-Topic"}</div>` : ""}
        `;
          btn.addEventListener("mouseenter", () => {
            if (!btn.disabled) this.sound.playHover();
          });
          btn.addEventListener("click", () => {
            this.sound.unlockAndStartBgm();
            this.selectOption(idx);
          });
          this.elPlayerHand.appendChild(btn);
        });
      } else if (this.phase === "rebuttal") {
        this.shuffledRebuttals.forEach((opt, idx) => {
          const isElim = this.eliminatedIds.has(opt.id);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `strategy-card${isElim ? " eliminated" : ""}`;
          btn.disabled = isElim;
          btn.dataset.index = String(idx);
          btn.innerHTML = `
          <div>
            <div class="card-top-row">
              <span class="card-type-label">
                <img class="card-mini-seal" src="assets/sprites/blue_seal.png" alt="" />
                Rebuttal Exhibit
              </span>
              <span class="card-hotkey">${idx + 1}</span>
            </div>
            <div class="card-title-sub">${opt.exhibitLabel}</div>
            <p class="card-copy">\u201C\u2026${opt.text}\u201D</p>
          </div>
          ${isElim ? `<div class="card-status-tag">${opt.quality === "anecdotal" ? "\u2717 Anecdotal" : "\u2717 Mismatched"}</div>` : ""}
        `;
          btn.addEventListener("mouseenter", () => {
            if (!btn.disabled) this.sound.playHover();
          });
          btn.addEventListener("click", () => {
            this.sound.unlockAndStartBgm();
            this.selectOption(idx);
          });
          this.elPlayerHand.appendChild(btn);
        });
      }
    }
    selectOption(index) {
      if (this.screen !== "playing" || this.phase === "resolved" || this.resolutionLock) return;
      if (index < 0 || index > 2) return;
      const cardEl = this.elPlayerHand.children[index];
      const cardRect = cardEl?.getBoundingClientRect();
      const originX = cardRect ? cardRect.left + cardRect.width * 0.5 : window.innerWidth * 0.5;
      const originY = cardRect ? cardRect.top + cardRect.height * 0.4 : window.innerHeight * 0.78;
      if (this.phase === "concession") {
        const opt = this.shuffledConcessions[index];
        if (!opt || this.eliminatedIds.has(opt.id)) return;
        if (opt.quality === "correct") {
          this.chosenConcession = opt;
          this.score += 50;
          this.adjustCredibility(5);
          this.sound.playConcession();
          navigator.vibrate?.(12);
          this.tableVfx.triggerConcessionSpark(originX, originY);
          this.showFeedback(opt.feedback, "success", 2.4);
          this.elConcessionLocked.innerHTML = `<strong>Concession Locked:</strong> \u201C${opt.text}\u201D`;
          this.elConcessionLocked.classList.remove("hidden");
          this.phase = "rebuttal";
          this.eliminatedIds.clear();
          this.focusIndex = 0;
          this.updateStepHeader();
          this.renderHand();
          this.renderHud();
        } else {
          this.eliminatedIds.add(opt.id);
          this.mistakesThisRound += 1;
          this.timeRemaining = Math.max(0.5, this.timeRemaining - 4);
          this.adjustCredibility(-6);
          this.sound.playWrong();
          navigator.vibrate?.(25);
          this.tableVfx.triggerPenaltyPulse(originX, originY, "-4s \u2022 CREDIBILITY");
          this.showFeedback(opt.feedback, "error", 3.5);
          this.renderHand();
          const updatedCard = this.elPlayerHand.children[index];
          updatedCard?.classList.add("shake");
          this.renderHud();
        }
        return;
      }
      if (this.phase === "rebuttal") {
        const opt = this.shuffledRebuttals[index];
        if (!opt || this.eliminatedIds.has(opt.id)) return;
        if (opt.quality === "correct") {
          this.resolutionLock = true;
          const round = this.matchRounds[this.roundIndex];
          const timeBonus = Math.round(this.timeRemaining) * 5;
          const cleanBonus = this.mistakesThisRound === 0 ? 75 : 0;
          const earned = 200 + timeBonus + cleanBonus;
          this.score += earned;
          this.adjustCredibility(this.mistakesThisRound === 0 ? 12 : 8);
          const amberRect = this.elAmberCard.getBoundingClientRect();
          this.sound.playShatter();
          navigator.vibrate?.([18, 24, 30]);
          this.tableVfx.launchRebuttalAndShatter(
            originX,
            originY,
            amberRect,
            `+${earned} SHATTERED!`,
            () => {
              this.elAmberCard.classList.add("shattered");
              this.finishRoundWin(round, opt, earned);
            }
          );
          this.elPlayerHand.classList.add("hidden");
          this.elStepIndicator.classList.add("hidden");
          this.elFeedbackToast.classList.add("hidden");
          this.renderHud();
        } else {
          this.eliminatedIds.add(opt.id);
          this.mistakesThisRound += 1;
          this.timeRemaining = Math.max(0.5, this.timeRemaining - 5);
          this.adjustCredibility(-7);
          this.sound.playWrong();
          navigator.vibrate?.(25);
          this.tableVfx.triggerPenaltyPulse(originX, originY, "-5s \u2022 WEAK DATA");
          this.showFeedback(opt.feedback, "error", 3.5);
          this.renderHand();
          const updatedCard = this.elPlayerHand.children[index];
          updatedCard?.classList.add("shake");
          this.renderHud();
        }
      }
    }
    finishRoundWin(round, rebuttal, pointsEarned) {
      this.phase = "resolved";
      this.resolutionLock = false;
      this.outcomes.push({
        roundId: round.id,
        won: true,
        reason: "rebutted",
        mistakes: this.mistakesThisRound,
        pointsEarned
      });
      this.elConcessionLocked.classList.add("hidden");
      this.elResolutionCard.classList.remove("hidden", "loss");
      this.elResolutionCard.classList.add("win");
      const cleanTag = this.mistakesThisRound === 0 ? " \u2022 Clean Sweep +75" : "";
      this.elResolutionTitle.textContent = `Counterclaim Neutralized! (+${pointsEarned} pts${cleanTag})`;
      this.elResolutionQuote.textContent = `\u201C${this.chosenConcession?.text ?? ""} ${rebuttal.text}\u201D`;
      this.elResolutionWhy.textContent = round.successExplanation;
      this.elBtnNextRound.textContent = this.roundIndex + 1 < this.matchRounds.length ? "Next Round" : "View Match Summary";
      this.renderHud();
    }
    triggerRoundTimeout() {
      if (this.phase === "resolved" || this.resolutionLock) return;
      this.phase = "resolved";
      this.timeRemaining = 0;
      const round = this.matchRounds[this.roundIndex];
      this.adjustCredibility(-14);
      this.sound.playLose();
      const amberRect = this.elAmberCard.getBoundingClientRect();
      this.tableVfx.triggerPenaltyPulse(
        amberRect.left + amberRect.width * 0.5,
        amberRect.top + amberRect.height * 0.5,
        "TIME EXPIRED"
      );
      this.outcomes.push({
        roundId: round.id,
        won: false,
        reason: "timeout",
        mistakes: this.mistakesThisRound,
        pointsEarned: 0
      });
      this.elAmberCard.classList.add("unchallenged");
      this.elStampUnchallenged.classList.remove("hidden");
      this.elPlayerHand.classList.add("hidden");
      this.elStepIndicator.classList.add("hidden");
      this.elConcessionLocked.classList.add("hidden");
      this.elFeedbackToast.classList.add("hidden");
      const bestConcession = round.concessions.find((c) => c.quality === "correct");
      const bestRebuttal = round.rebuttals.find((r) => r.quality === "correct");
      this.elResolutionCard.classList.remove("hidden", "win");
      this.elResolutionCard.classList.add("loss");
      this.elResolutionTitle.textContent = "Time Expired \u2014 Counterclaim Stood Unchallenged";
      this.elResolutionQuote.textContent = `Winning Rebuttal: \u201C${bestConcession.text} ${bestRebuttal.text}\u201D`;
      this.elResolutionWhy.textContent = "When the clock runs out, the opponent\u2019s point remains standing. Lock a fair concession first, then counter with targeted data.";
      this.elBtnNextRound.textContent = this.roundIndex + 1 < this.matchRounds.length ? "Next Round" : "View Match Summary";
      this.renderHud();
    }
    nextRound() {
      if (this.screen !== "playing" || this.phase !== "resolved") return;
      if (this.roundIndex + 1 < this.matchRounds.length) {
        this.beginRound(this.roundIndex + 1);
      } else {
        this.finishMatch();
      }
    }
    finishMatch() {
      this.screen = "gameover";
      this.elHudBar.classList.add("hidden");
      this.elArena.classList.add("hidden");
      this.elSummaryScreen.classList.remove("hidden");
      const wins = this.outcomes.filter((o) => o.won).length;
      const total = this.matchRounds.length;
      let rank = "Debate Apprentice";
      let heading = "Treaty Table Closed";
      let note = "Keep practicing fair concessions before launching evidence\u2014never attack strawmen.";
      if (wins === total && this.credibility >= 80) {
        rank = "Grand Civic Strategist";
        heading = "Decisive Debate Victory!";
        note = "Every counterclaim shattered with respectful nuance and targeted evidence. Exemplary civic persuasion!";
        this.sound.playVictory();
      } else if (wins >= Math.ceil(total * 0.66)) {
        rank = "Senior Treaty Envoy";
        heading = "Treaty Majority Secured";
        note = "Strong command of respectful transitions and targeted exhibits across the table.";
        this.sound.playVictory();
      } else if (wins >= Math.ceil(total * 0.5)) {
        rank = "Council Debater";
        heading = "Balanced Debate Finish";
        note = "You countered half the floor\u2014watch the round clock and verify each exhibit matches the counterclaim.";
      } else {
        this.sound.playLose();
      }
      this.elSummaryRank.textContent = rank;
      this.elSummaryHeading.textContent = heading;
      this.elSummaryRounds.textContent = `${wins} / ${total}`;
      this.elSummaryCredibility.textContent = `${Math.round(this.credibility)}%`;
      this.elSummaryScore.textContent = String(this.score);
      this.elSummaryNote.textContent = note;
      this.savedStats = {
        highScore: Math.max(this.savedStats.highScore, this.score),
        bestRoundsWon: Math.max(this.savedStats.bestRoundsWon, wins),
        matchesPlayed: this.savedStats.matchesPlayed + 1
      };
      this.renderTitleBest();
      void saveState(STATS_STORAGE_KEY, this.savedStats);
    }
    adjustCredibility(delta) {
      this.credibility = Math.max(0, Math.min(100, this.credibility + delta));
      this.tableVfx.setCredibility(this.credibility);
    }
    showFeedback(msg, tone, durationSec) {
      this.elFeedbackToast.textContent = msg;
      this.elFeedbackToast.className = `feedback-toast ${tone}`;
      this.elFeedbackToast.classList.remove("hidden");
      this.feedbackTimer = durationSec;
    }
    renderHud() {
      const total = this.matchRounds.length || DEBATE_ROUNDS.length;
      this.elHudRound.textContent = `${Math.min(this.roundIndex + 1, total)} / ${total}`;
      this.elHudScore.textContent = String(this.score);
      const credRounded = Math.round(this.credibility);
      this.elHudCredPct.textContent = `${credRounded}%`;
      this.elHudCredFill.style.width = `${credRounded}%`;
      const sec = Math.ceil(this.timeRemaining);
      this.elHudTimer.textContent = `${sec}s`;
      this.elHudTimerPill.classList.toggle("warning", sec <= 10 && sec > 5);
      this.elHudTimerPill.classList.toggle("critical", sec <= 5);
      this.elHudPips.innerHTML = "";
      for (let i = 0; i < total; i++) {
        const pip = document.createElement("span");
        const outcome = this.outcomes[i];
        if (outcome) {
          pip.className = `round-pip ${outcome.won ? "won" : "lost"}`;
        } else if (i === this.roundIndex) {
          pip.className = "round-pip current";
        } else {
          pip.className = "round-pip";
        }
        this.elHudPips.appendChild(pip);
      }
    }
    update(dt) {
      if (this.paused) return;
      this.pollGamepad(dt);
      this.tableVfx.update(dt);
      if (this.feedbackTimer > 0) {
        this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
        if (this.feedbackTimer === 0) {
          this.elFeedbackToast.classList.add("hidden");
        }
      }
      if (this.screen === "playing" && this.phase !== "resolved" && !this.resolutionLock) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        const whole = Math.ceil(this.timeRemaining);
        if (whole !== this.lastWholeSecond) {
          this.lastWholeSecond = whole;
          if (whole > 0 && whole <= 7) {
            this.sound.playWarn();
          } else if (whole > 7 && whole <= 15) {
            this.sound.playTick();
          }
          this.renderHud();
        }
        if (this.timeRemaining <= 0) {
          this.triggerRoundTimeout();
        }
      }
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
    }
    getState() {
      const wins = this.outcomes.filter((o) => o.won).length;
      const losses = this.outcomes.filter((o) => !o.won).length;
      return {
        screen: this.screen,
        phase: this.phase,
        roundIndex: this.roundIndex,
        totalRounds: this.matchRounds.length || DEBATE_ROUNDS.length,
        roundsWon: wins,
        score: this.score,
        credibility: Math.round(this.credibility),
        timeRemaining: Number(this.timeRemaining.toFixed(2)),
        roundDuration: ROUND_DURATION_SECONDS,
        lives: Math.max(0, (this.matchRounds.length || DEBATE_ROUNDS.length) - losses),
        mistakesThisRound: this.mistakesThisRound,
        muted: this.sound.isMuted(),
        player: {
          concessionSelected: this.chosenConcession !== null,
          focusIndex: this.focusIndex
        }
      };
    }
    dispose() {
      window.removeEventListener("keydown", this.onKeyDownBound);
    }
  };

  // src/vfx/tableCanvas.ts
  var DATA_GLYPHS = ["01", "90%", "+18", "DATA", "QED", "\xA7", "\u25C6", "\u25B2"];
  var TableCanvas = class {
    canvas;
    ctx;
    vfxCanvas;
    vfxCtx;
    bgImage;
    bgReady = false;
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    elapsed = 0;
    credibility = 50;
    shakeTime = 0;
    shakeIntensity = 0;
    flashAlpha = 0;
    flashColor = "#38BDF8";
    shards = [];
    dataParticles = [];
    rings = [];
    beams = [];
    callouts = [];
    motes = [];
    handleResizeBound;
    constructor(canvas, vfxCanvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = context;
      this.vfxCanvas = vfxCanvas ?? canvas;
      const vfxContext = this.vfxCanvas.getContext("2d");
      if (!vfxContext) {
        throw new Error("Could not initialize 2D VFX canvas context");
      }
      this.vfxCtx = vfxContext;
      this.bgImage = new Image();
      this.bgImage.onload = () => {
        this.bgReady = true;
      };
      this.bgImage.src = "assets/backgrounds/treaty_table.png";
      this.handleResizeBound = () => this.resize();
      window.addEventListener("resize", this.handleResizeBound);
      this.resize();
      this.initAmbientMotes();
    }
    initAmbientMotes() {
      this.motes = [];
      for (let i = 0; i < 34; i++) {
        this.motes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 14,
          vy: -4 - Math.random() * 10,
          radius: 1.2 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          isBlue: i % 2 === 0
        });
      }
    }
    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(1, Math.floor(this.width * this.dpr));
      const ph = Math.max(1, Math.floor(this.height * this.dpr));
      this.canvas.width = pw;
      this.canvas.height = ph;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (this.vfxCanvas !== this.canvas) {
        this.vfxCanvas.width = pw;
        this.vfxCanvas.height = ph;
        this.vfxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }
    }
    setCredibility(value) {
      this.credibility = Math.max(0, Math.min(100, value));
    }
    launchRebuttalAndShatter(fromX, fromY, targetRect, calloutText, onImpact) {
      const endX = targetRect.left + targetRect.width * 0.5;
      const endY = targetRect.top + targetRect.height * 0.5;
      this.beams.push({
        startX: fromX,
        startY: fromY,
        endX,
        endY,
        progress: 0,
        duration: 0.24,
        impactFired: false,
        onImpact: () => {
          this.spawnAmberShatter(targetRect, calloutText);
          onImpact?.();
        }
      });
    }
    spawnAmberShatter(rect, calloutText) {
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      this.shakeTime = 0.34;
      this.shakeIntensity = 9;
      this.flashAlpha = 0.28;
      this.flashColor = "#38BDF8";
      this.rings.push(
        {
          x: cx,
          y: cy,
          radius: 18,
          maxRadius: Math.max(rect.width * 0.72, 260),
          alpha: 0.92,
          color: "#38BDF8",
          lineWidth: 5
        },
        {
          x: cx,
          y: cy,
          radius: 8,
          maxRadius: Math.max(rect.width * 0.56, 200),
          alpha: 0.85,
          color: "#FBBF24",
          lineWidth: 3.5
        }
      );
      const amberPalette = ["#FBBF24", "#F59E0B", "#D97706", "#FDE68A", "#B45309"];
      for (let i = 0; i < 36; i++) {
        const sx = rect.left + Math.random() * rect.width;
        const sy = rect.top + Math.random() * rect.height;
        const dx = sx - cx;
        const dy = sy - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const speed = 130 + Math.random() * 340;
        this.shards.push({
          x: sx,
          y: sy,
          vx: dx / dist * speed + (Math.random() - 0.5) * 140,
          vy: dy / dist * speed - 40 + (Math.random() - 0.5) * 140,
          size: 8 + Math.random() * 16,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 11,
          alpha: 1,
          life: 0,
          maxLife: 0.85 + Math.random() * 0.65,
          sides: 3 + i % 3,
          hue: amberPalette[i % amberPalette.length]
        });
      }
      const dataPalette = ["#38BDF8", "#60A5FA", "#BAE6FD", "#FBBF24", "#FFFFFF"];
      for (let i = 0; i < 72; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 310;
        this.dataParticles.push({
          x: cx + (Math.random() - 0.5) * rect.width * 0.7,
          y: cy + (Math.random() - 0.5) * rect.height * 0.65,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          radius: 2.2 + Math.random() * 3.8,
          alpha: 1,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.9,
          color: dataPalette[i % dataPalette.length],
          glyph: i % 5 === 0 ? DATA_GLYPHS[i % DATA_GLYPHS.length] : ""
        });
      }
      this.callouts.push({
        x: cx,
        y: cy - 8,
        vy: -44,
        text: calloutText,
        color: "#BAE6FD",
        life: 0,
        maxLife: 1.35
      });
    }
    triggerPenaltyPulse(x, y, label) {
      this.shakeTime = 0.22;
      this.shakeIntensity = 6;
      this.flashAlpha = 0.16;
      this.flashColor = "#EF4444";
      this.rings.push({
        x,
        y,
        radius: 14,
        maxRadius: 140,
        alpha: 0.78,
        color: "#F87171",
        lineWidth: 3
      });
      this.callouts.push({
        x,
        y: y - 10,
        vy: -38,
        text: label,
        color: "#FCA5A5",
        life: 0,
        maxLife: 1
      });
    }
    triggerConcessionSpark(x, y) {
      this.rings.push({
        x,
        y,
        radius: 12,
        maxRadius: 125,
        alpha: 0.75,
        color: "#38BDF8",
        lineWidth: 3
      });
      for (let i = 0; i < 18; i++) {
        const a = Math.PI * 2 * i / 18;
        const spd = 75 + Math.random() * 90;
        this.dataParticles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 2 + Math.random() * 2.5,
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          color: i % 2 === 0 ? "#38BDF8" : "#BAE6FD",
          glyph: ""
        });
      }
    }
    update(dt) {
      this.elapsed += dt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.85);
      }
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -12) {
          m.y = this.height + 12;
          m.x = Math.random() * this.width;
        }
        if (m.x < -12) m.x = this.width + 12;
        if (m.x > this.width + 12) m.x = -12;
      }
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        b.progress += dt / b.duration;
        if (b.progress >= 1 && !b.impactFired) {
          b.impactFired = true;
          b.onImpact?.();
        }
        if (b.progress >= 1.25) {
          this.beams.splice(i, 1);
        }
      }
      for (let i = this.shards.length - 1; i >= 0; i--) {
        const s = this.shards[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.pow(0.24, dt);
        s.vy = s.vy * Math.pow(0.28, dt) + 120 * dt;
        s.angle += s.vAngle * dt;
        s.alpha = Math.max(0, 1 - s.life / s.maxLife);
        if (s.life >= s.maxLife) {
          this.shards.splice(i, 1);
        }
      }
      for (let i = this.dataParticles.length - 1; i >= 0; i--) {
        const p = this.dataParticles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.32, dt);
        p.vy *= Math.pow(0.32, dt);
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.life >= p.maxLife) {
          this.dataParticles.splice(i, 1);
        }
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 7.5);
        r.alpha -= dt * 1.65;
        if (r.alpha <= 0.01) {
          this.rings.splice(i, 1);
        }
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life += dt;
        c.y += c.vy * dt;
        c.vy *= Math.pow(0.5, dt);
        if (c.life >= c.maxLife) {
          this.callouts.splice(i, 1);
        }
      }
    }
    render() {
      const ctx = this.ctx;
      ctx.save();
      if (this.shakeTime > 0) {
        const mag = this.shakeIntensity * (this.shakeTime / 0.34);
        const sx = (Math.random() - 0.5) * mag * 2;
        const sy = (Math.random() - 0.5) * mag * 2;
        ctx.translate(sx, sy);
      }
      if (this.bgReady) {
        const imgAspect = this.bgImage.width / this.bgImage.height;
        const viewAspect = this.width / this.height;
        let drawW = this.width;
        let drawH = this.height;
        let drawX = 0;
        let drawY = 0;
        if (viewAspect > imgAspect) {
          drawW = this.width;
          drawH = this.width / imgAspect;
          drawY = (this.height - drawH) * 0.5;
        } else {
          drawH = this.height;
          drawW = this.height * imgAspect;
          drawX = (this.width - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
      } else {
        ctx.fillStyle = "#0F172A";
        ctx.fillRect(0, 0, this.width, this.height);
      }
      const credNorm = (this.credibility - 50) / 50;
      const topAmberAlpha = 0.16 - credNorm * 0.07;
      const botBlueAlpha = 0.18 + credNorm * 0.08;
      const topGrad = ctx.createLinearGradient(0, 0, 0, this.height * 0.45);
      topGrad.addColorStop(0, `rgba(217, 119, 6, ${Math.max(0.04, topAmberAlpha)})`);
      topGrad.addColorStop(1, "rgba(217, 119, 6, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, this.width, this.height * 0.45);
      const botGrad = ctx.createLinearGradient(0, this.height, 0, this.height * 0.55);
      botGrad.addColorStop(0, `rgba(37, 99, 235, ${Math.max(0.05, botBlueAlpha)})`);
      botGrad.addColorStop(1, "rgba(37, 99, 235, 0)");
      ctx.fillStyle = botGrad;
      ctx.fillRect(0, this.height * 0.55, this.width, this.height * 0.45);
      const vig = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.25,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(5, 9, 18, 0.52)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.width, this.height);
      for (const m of this.motes) {
        const pulse = 0.3 + 0.3 * Math.sin(this.elapsed * 2.1 + m.phase);
        ctx.fillStyle = m.isBlue ? `rgba(56, 189, 248, ${pulse * 0.55})` : `rgba(251, 191, 36, ${pulse * 0.45})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const vctx = this.vfxCtx;
      if (this.vfxCanvas !== this.canvas) {
        vctx.clearRect(0, 0, this.width, this.height);
      }
      vctx.save();
      if (this.shakeTime > 0) {
        const mag = this.shakeIntensity * (this.shakeTime / 0.34);
        vctx.translate((Math.random() - 0.5) * mag * 1.4, (Math.random() - 0.5) * mag * 1.4);
      }
      for (const b of this.beams) {
        const t = Math.min(1, b.progress);
        const curX = b.startX + (b.endX - b.startX) * t;
        const curY = b.startY + (b.endY - b.startY) * t;
        const fade = b.progress > 1 ? Math.max(0, 1 - (b.progress - 1) / 0.25) : 1;
        vctx.save();
        vctx.globalAlpha = fade;
        vctx.strokeStyle = "#38BDF8";
        vctx.lineWidth = 6;
        vctx.shadowColor = "#38BDF8";
        vctx.shadowBlur = 18;
        vctx.beginPath();
        vctx.moveTo(b.startX, b.startY);
        vctx.lineTo(curX, curY);
        vctx.stroke();
        vctx.strokeStyle = "#FFFFFF";
        vctx.lineWidth = 2.5;
        vctx.beginPath();
        vctx.moveTo(b.startX, b.startY);
        vctx.lineTo(curX, curY);
        vctx.stroke();
        vctx.fillStyle = "#E0F2FE";
        vctx.beginPath();
        vctx.arc(curX, curY, 9, 0, Math.PI * 2);
        vctx.fill();
        vctx.restore();
      }
      for (const r of this.rings) {
        vctx.save();
        vctx.globalAlpha = Math.max(0, r.alpha);
        vctx.strokeStyle = r.color;
        vctx.lineWidth = r.lineWidth;
        vctx.shadowColor = r.color;
        vctx.shadowBlur = 16;
        vctx.beginPath();
        vctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        vctx.stroke();
        vctx.restore();
      }
      if (this.dataParticles.length > 1) {
        vctx.save();
        vctx.lineWidth = 1;
        for (let i = 0; i < this.dataParticles.length; i += 2) {
          const a = this.dataParticles[i];
          for (let j = i + 1; j < Math.min(this.dataParticles.length, i + 8); j++) {
            const b = this.dataParticles[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 68) {
              vctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(a.alpha, b.alpha) * (1 - d / 68) * 0.55})`;
              vctx.beginPath();
              vctx.moveTo(a.x, a.y);
              vctx.lineTo(b.x, b.y);
              vctx.stroke();
            }
          }
        }
        vctx.restore();
      }
      for (const s of this.shards) {
        vctx.save();
        vctx.translate(s.x, s.y);
        vctx.rotate(s.angle);
        vctx.globalAlpha = s.alpha;
        vctx.fillStyle = s.hue;
        vctx.strokeStyle = "#FFFBEB";
        vctx.lineWidth = 1.2;
        vctx.shadowColor = "#F59E0B";
        vctx.shadowBlur = 10;
        vctx.beginPath();
        for (let k = 0; k < s.sides; k++) {
          const a = Math.PI * 2 * k / s.sides;
          const rad = s.size * (k % 2 === 0 ? 1 : 0.62);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (k === 0) vctx.moveTo(px, py);
          else vctx.lineTo(px, py);
        }
        vctx.closePath();
        vctx.fill();
        vctx.stroke();
        vctx.restore();
      }
      vctx.save();
      vctx.font = "700 11px SpaceMono, monospace";
      vctx.textAlign = "center";
      vctx.textBaseline = "middle";
      for (const p of this.dataParticles) {
        vctx.globalAlpha = p.alpha;
        vctx.fillStyle = p.color;
        vctx.shadowColor = p.color;
        vctx.shadowBlur = 12;
        if (p.glyph) {
          vctx.fillText(p.glyph, p.x, p.y);
        } else {
          vctx.beginPath();
          vctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          vctx.fill();
        }
      }
      vctx.restore();
      if (this.flashAlpha > 0) {
        vctx.save();
        vctx.globalAlpha = this.flashAlpha;
        vctx.fillStyle = this.flashColor;
        vctx.fillRect(0, 0, this.width, this.height);
        vctx.restore();
      }
      vctx.save();
      vctx.font = "700 18px SpaceMono, monospace";
      vctx.textAlign = "center";
      vctx.textBaseline = "middle";
      for (const c of this.callouts) {
        const alpha = Math.max(0, 1 - Math.pow(c.life / c.maxLife, 1.8));
        vctx.globalAlpha = alpha;
        vctx.fillStyle = "rgba(7, 11, 20, 0.85)";
        vctx.fillText(c.text, c.x + 2, c.y + 2);
        vctx.fillStyle = c.color;
        vctx.fillText(c.text, c.x, c.y);
      }
      vctx.restore();
      vctx.restore();
    }
    dispose() {
      window.removeEventListener("resize", this.handleResizeBound);
    }
  };

  // src/main.ts
  async function bootstrap() {
    const canvas = document.getElementById("table-canvas");
    if (!canvas) {
      throw new Error("Missing #table-canvas element");
    }
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 400))
      ]);
    }
    const sound = new SoundManager();
    void sound.init();
    const vfxCanvas = document.getElementById("vfx-canvas");
    const tableVfx = new TableCanvas(canvas, vfxCanvas ?? void 0);
    const engine = new DebateEngine(sound, tableVfx);
    const onFirstGesture = () => {
      sound.unlockAndStartBgm();
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("touchstart", onFirstGesture);
    };
    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("touchstart", onFirstGesture, { passive: true });
    let lastTime = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1e3));
      lastTime = now;
      engine.update(dt);
      tableVfx.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    const handle = {
      get state() {
        return engine.getState();
      },
      sim(seconds) {
        const step = 1 / 60;
        let remaining = Math.max(0, seconds);
        while (remaining > 0) {
          const dt = Math.min(step, remaining);
          engine.update(dt);
          remaining -= dt;
        }
        tableVfx.render();
      },
      pause() {
        engine.pause();
      },
      resume() {
        engine.resume();
      },
      startMatch() {
        engine.startMatch();
      },
      selectOption(index) {
        engine.selectOption(index);
      },
      nextRound() {
        engine.nextRound();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zb3VuZE1hbmFnZXIudHMiLCAiLi4vc3JjL2RhdGEvcm91bmRzLnRzIiwgIi4uL3NyYy9nYW1lL2VuZ2luZS50cyIsICIuLi9zcmMvdmZ4L3RhYmxlQ2FudmFzLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2RlYmF0ZV9oYWxsX2JnbS5tcDMnLFxuICBob3ZlcjogJ2Fzc2V0cy9hdWRpby9zZnhfaG92ZXIud2F2JyxcbiAgY29uY2Vzc2lvbjogJ2Fzc2V0cy9hdWRpby9zZnhfY29uY2Vzc2lvbi53YXYnLFxuICB3cm9uZzogJ2Fzc2V0cy9hdWRpby9zZnhfd3Jvbmcud2F2JyxcbiAgc2hhdHRlcjogJ2Fzc2V0cy9hdWRpby9zZnhfc2hhdHRlci53YXYnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gIHdhcm46ICdhc3NldHMvYXVkaW8vc2Z4X3dhcm4ud2F2JyxcbiAgbG9zZTogJ2Fzc2V0cy9hdWRpby9zZnhfbG9zZS53YXYnLFxuICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgU291bmRNYW5hZ2VyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB1bmxvY2tlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2NvdW50ZXJjbGFpbV9nYW1iaXRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZChUUkFDS1MpO1xuICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzL29mZmxpbmUgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIHZvaWQgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbmV4dCAmJiB0aGlzLnVubG9ja2VkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG5leHQ7XG4gIH1cblxuICBwbGF5SG92ZXIoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdob3ZlcicsIHsgdm9sdW1lOiAwLjMyLCBqaXR0ZXI6IDAuMDYsIG1pbkdhcE1zOiA2NSB9KTtcbiAgfVxuXG4gIHBsYXlDb25jZXNzaW9uKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY29uY2Vzc2lvbicsIHsgdm9sdW1lOiAwLjcgfSk7XG4gIH1cblxuICBwbGF5V3JvbmcoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3cm9uZycsIHsgdm9sdW1lOiAwLjY4IH0pO1xuICB9XG5cbiAgcGxheVNoYXR0ZXIoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzaGF0dGVyJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gIH1cblxuICBwbGF5VGljaygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC4yNSwgbWluR2FwTXM6IDQwMCB9KTtcbiAgfVxuXG4gIHBsYXlXYXJuKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2FybicsIHsgdm9sdW1lOiAwLjQ4LCBtaW5HYXBNczogNDAwIH0pO1xuICB9XG5cbiAgcGxheUxvc2UoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdsb3NlJywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gIH1cblxuICBwbGF5VmljdG9yeSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBEZWJhdGVSb3VuZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IERFQkFURV9ST1VORFM6IERlYmF0ZVJvdW5kW10gPSBbXG4gIHtcbiAgICBpZDogJ3llYXItcm91bmQtc2Nob29saW5nJyxcbiAgICB0b3BpYzogJ1llYXItUm91bmQgU2Nob29saW5nJyxcbiAgICBwbGF5ZXJQb3NpdGlvbjogJ1Bvc2l0aW9uOiBLZWVwIHRyYWRpdGlvbmFsIHN1bW1lciBicmVhayB3aXRoIHRhcmdldGVkIGJyaWRnZSBjYW1wcycsXG4gICAgY291bnRlcmNsYWltOlxuICAgICAgJ0xvbmcgc3VtbWVyIGJyZWFrcyBjYXVzZSBzdHVkZW50cyB0byBsb3NlIHVwIHRvIDIwJSBvZiB0aGVpciBtYXRoIGFuZCByZWFkaW5nIGdhaW5zLCB3aWRlbmluZyBhY2hpZXZlbWVudCBnYXBzIGJlZm9yZSBmYWxsLicsXG4gICAgY29uY2Vzc2lvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd5cnMtYy1nb29kJyxcbiAgICAgICAgdGV4dDogJ1doaWxlIGNyaXRpY3MgcmlnaHRseSBub3RlIHRoYXQgbG9uZyBzdW1tZXIgYnJlYWtzIGNhbiB3aWRlbiBsZWFybmluZyBnYXBzLCcsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdGYWlyIGNvbmNlc3Npb24hIFlvdSBhY2tub3dsZWRnZWQgdGhlIHJlYWwgbGVhcm5pbmctbG9zcyBjb25jZXJuIHJlc3BlY3RmdWxseS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd5cnMtYy1zdHJhdycsXG4gICAgICAgIHRleHQ6ICdPcHBvbmVudHMgb25seSBwdXNoIHllYXItcm91bmQgY2FsZW5kYXJzIGJlY2F1c2UgdGhleSB3YW50IHRvIHJ1aW4ga2lkc1x1MjAxOSBzdW1tZXJzLCcsXG4gICAgICAgIHF1YWxpdHk6ICdzdHJhd21hbicsXG4gICAgICAgIGZlZWRiYWNrOiAnU3RyYXdtYW4hIEF0dGFja2luZyBtb3RpdmVzIGluc3RlYWQgb2YgdGhlIGFyZ3VtZW50IHdlYWtlbnMgeW91ciBjcmVkaWJpbGl0eS4gKC00cyknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd5cnMtYy1vZmYnLFxuICAgICAgICB0ZXh0OiAnQWx0aG91Z2ggc2Nob29sIGNhZmV0ZXJpYXMgc2VydmUgZnJlc2ggZnJ1aXQgZHVyaW5nIHRoZSBtb250aCBvZiBKdWx5LCcsXG4gICAgICAgIHF1YWxpdHk6ICdvZmZ0b3BpYycsXG4gICAgICAgIGZlZWRiYWNrOiAnT2ZmLXRvcGljISBZb3VyIHRyYW5zaXRpb24gbXVzdCBkaXJlY3RseSBhZGRyZXNzIHRoZSBvcHBvbmVudFx1MjAxOXMgcG9pbnQgb24gbGVhcm5pbmcgbG9zcy4gKC00cyknLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlYnV0dGFsczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3lycy1yLWdvb2QnLFxuICAgICAgICBleGhpYml0TGFiZWw6ICdFeGhpYml0IEEgXHUyMDIyIDEyLURpc3RyaWN0IFN0dWR5JyxcbiAgICAgICAgdGV4dDogJ3llYXItcm91bmQgc2NoZWR1bGVzIHNob3cgbm8gaGlnaGVyIGFubnVhbCB0ZXN0IHNjb3Jlcywgd2hlcmVhcyBmcmVlIDQtd2VlayBzdW1tZXIgYnJpZGdlIGNhbXBzIHJlY292ZXIgOTAlIG9mIHNraWxsIGxvc3MgYXQgb25lLXRoaXJkIHRoZSBjb3N0LicsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdUYXJnZXRlZCBkYXRhISBEaXJlY3RseSBjb21wYXJlcyBvdXRjb21lcyBhbmQgb2ZmZXJzIGEgcHJvdmVuLCBsb3dlci1jb3N0IHNvbHV0aW9uLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3lycy1yLWFuZWMnLFxuICAgICAgICBleGhpYml0TGFiZWw6ICdFeGhpYml0IEIgXHUyMDIyIFBlcnNvbmFsIFN0b3J5JyxcbiAgICAgICAgdGV4dDogJ215IG9sZGVyIGNvdXNpbiBhdHRlbmRlZCBhIHRyYWRpdGlvbmFsIHNjaG9vbCBhbmQgc3RpbGwgZWFybmVkIHN0cmFpZ2h0IEFcdTIwMTlzIGluIGVpZ2h0aCBncmFkZS4nLFxuICAgICAgICBxdWFsaXR5OiAnYW5lY2RvdGFsJyxcbiAgICAgICAgZmVlZGJhY2s6ICdBbmVjZG90YWwhIE9uZSBwZXJzb25hbCBzdG9yeSBjYW5ub3Qgb3V0d2VpZ2ggZGlzdHJpY3Qtd2lkZSBsZWFybmluZy1sb3NzIGV2aWRlbmNlLiAoLTVzKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3lycy1yLW1pcycsXG4gICAgICAgIGV4aGliaXRMYWJlbDogJ0V4aGliaXQgQyBcdTIwMjIgQnVzIEZ1ZWwgUmVwb3J0JyxcbiAgICAgICAgdGV4dDogJ2Rpc3RyaWN0IGJ1c2VzIGJ1cm4gMTQlIGxlc3MgZGllc2VsIGZ1ZWwgd2hlbiB3aW50ZXIgcm91dGVzIGFyZSBjb21iaW5lZCBhY3Jvc3MgbmVpZ2hib3Job29kcy4nLFxuICAgICAgICBxdWFsaXR5OiAnbWlzbWF0Y2hlZCcsXG4gICAgICAgIGZlZWRiYWNrOiAnTWlzbWF0Y2hlZCBldmlkZW5jZSEgQnVzIGZ1ZWwgZGF0YSBkb2VzIG5vdCBhbnN3ZXIgdGhlIGNvbmNlcm4gYWJvdXQgc3VtbWVyIGxlYXJuaW5nIGxvc3MuICgtNXMpJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzdWNjZXNzRXhwbGFuYXRpb246XG4gICAgICAnWW91IHJlc3BlY3RmdWxseSByZWNvZ25pemVkIHN1bW1lciBsZWFybmluZyBsb3NzLCB0aGVuIGNvdW50ZXJlZCBpdCBkaXJlY3RseSB3aXRoIG11bHRpLWRpc3RyaWN0IG91dGNvbWUgYW5kIGNvc3QgZGF0YS4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwcm90ZWN0ZWQtYmlrZS1sYW5lcycsXG4gICAgdG9waWM6ICdQcm90ZWN0ZWQgQ2l0eSBCaWtlIExhbmVzJyxcbiAgICBwbGF5ZXJQb3NpdGlvbjogJ1Bvc2l0aW9uOiBCdWlsZCBwcm90ZWN0ZWQgYmlrZSBsYW5lcyBhbG9uZyBkb3dudG93biBhdmVudWVzJyxcbiAgICBjb3VudGVyY2xhaW06XG4gICAgICAnUmVtb3ZpbmcgYSBjYXIgbGFuZSBmb3IgYmljeWNsZXMgY291bGQgc2xvdyBkb3dudG93biB0cmFmZmljIGFuZCByZWR1Y2UgY3VyYnNpZGUgcGFya2luZyBmb3IgbG9jYWwgc2hvcCBjdXN0b21lcnMuJyxcbiAgICBjb25jZXNzaW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2Jpa2UtYy1nb29kJyxcbiAgICAgICAgdGV4dDogJ0FsdGhvdWdoIGl0IGlzIHRydWUgdGhhdCByZWFsbG9jYXRpbmcgYSBsYW5lIHJlZHVjZXMgc29tZSBjdXJic2lkZSBwYXJraW5nIHNwYWNlcywnLFxuICAgICAgICBxdWFsaXR5OiAnY29ycmVjdCcsXG4gICAgICAgIGZlZWRiYWNrOiAnU3Ryb25nIG51YW5jZSEgWW91IHNob3dlZCB5b3UgdW5kZXJzdGFuZCBsb2NhbCBtZXJjaGFudHNcdTIwMTkgcGFya2luZyBjb25jZXJucy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiaWtlLWMtc3RyYXcnLFxuICAgICAgICB0ZXh0OiAnQW55b25lIGNvbmNlcm5lZCBhYm91dCBjdXJic2lkZSBwYXJraW5nIGNsZWFybHkgd2FudHMgcG9sbHV0ZWQsIGdyaWRsb2NrZWQgc3RyZWV0cywnLFxuICAgICAgICBxdWFsaXR5OiAnc3RyYXdtYW4nLFxuICAgICAgICBmZWVkYmFjazogJ0Rpc21pc3NpdmUgc3RyYXdtYW4hIEV4YWdnZXJhdGluZyB0aGUgb3RoZXIgc2lkZVx1MjAxOXMgc3RhbmNlIHVuZGVybWluZXMgcmVzcGVjdGZ1bCBkZWJhdGUuICgtNHMpJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYmlrZS1jLW9mZicsXG4gICAgICAgIHRleHQ6ICdXaGlsZSBiaWN5Y2xlcyBoYXZlIGJlZW4gcmlkZGVuIG9uIHBhdmVkIHJvYWRzIGZvciBvdmVyIGEgY2VudHVyeSwnLFxuICAgICAgICBxdWFsaXR5OiAnb2ZmdG9waWMnLFxuICAgICAgICBmZWVkYmFjazogJ1dlYWsgdHJhbnNpdGlvbiEgTWVudGlvbmluZyBiaWtlIGhpc3RvcnkgaWdub3JlcyB0aGUgb3Bwb25lbnRcdTIwMTlzIHRyYWZmaWMgYW5kIHBhcmtpbmcgcG9pbnQuICgtNHMpJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZWJ1dHRhbHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiaWtlLXItZ29vZCcsXG4gICAgICAgIGV4aGliaXRMYWJlbDogJ0V4aGliaXQgQSBcdTIwMjIgMTQtQ2l0eSBSZXRhaWwgQXVkaXQnLFxuICAgICAgICB0ZXh0OiAnc3RyZWV0cyB3aXRoIHByb3RlY3RlZCBiaWtlIGxhbmVzIHNhdyBsb2NhbCByZXRhaWwgc2FsZXMgcmlzZSAxOCUgYW5kIGN5Y2xpc3QgaW5qdXJpZXMgZHJvcCA0OSUgd2l0aG91dCBpbmNyZWFzaW5nIGF2ZXJhZ2UgY29tbXV0ZSB0aW1lcy4nLFxuICAgICAgICBxdWFsaXR5OiAnY29ycmVjdCcsXG4gICAgICAgIGZlZWRiYWNrOiAnRGlyZWN0IGhpdCEgQ291bnRlcnMgYm90aCBzaG9wIHJldmVudWUgYW5kIHRyYWZmaWMgZmxvdyB3aXRoIG11bHRpLWNpdHkgZGF0YS4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiaWtlLXItYW5lYycsXG4gICAgICAgIGV4aGliaXRMYWJlbDogJ0V4aGliaXQgQiBcdTIwMjIgV2Vla2VuZCBQb2xsJyxcbiAgICAgICAgdGV4dDogJ3RocmVlIGN5Y2xpc3RzIGluIG91ciBuZWlnaGJvcmhvb2Qgc2F5IHRoZXkgcmVhbGx5IGVuam95IHJpZGluZyBkb3dudG93biBvbiBzdW5ueSBhZnRlcm5vb25zLicsXG4gICAgICAgIHF1YWxpdHk6ICdhbmVjZG90YWwnLFxuICAgICAgICBmZWVkYmFjazogJ1RvbyBhbmVjZG90YWwhIFRocmVlIG9waW5pb25zIGRvIG5vdCBhZGRyZXNzIGRvd250b3duIHRyYWZmaWMgb3Igc2hvcCBzYWxlcy4gKC01cyknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdiaWtlLXItbWlzJyxcbiAgICAgICAgZXhoaWJpdExhYmVsOiAnRXhoaWJpdCBDIFx1MjAyMiBQYXJrIFRyZWUgQ2Vuc3VzJyxcbiAgICAgICAgdGV4dDogJ3RoZSBwYXJrcyBkZXBhcnRtZW50IHBsYW50ZWQgNjAwIG5ldyBzaGFkZSB0cmVlcyBpbiBzdWJ1cmJhbiBuZWlnaGJvcmhvb2RzIG92ZXIgdGhlIHBhc3QgdHdvIHllYXJzLicsXG4gICAgICAgIHF1YWxpdHk6ICdtaXNtYXRjaGVkJyxcbiAgICAgICAgZmVlZGJhY2s6ICdNaXNtYXRjaGVkIGV4aGliaXQhIFN1YnVyYmFuIHRyZWUgcGxhbnRpbmcgZG9lcyBub3QgY291bnRlciBkb3dudG93biBwYXJraW5nIGNvbmNlcm5zLiAoLTVzKScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgc3VjY2Vzc0V4cGxhbmF0aW9uOlxuICAgICAgJ0J5IGNvbmNlZGluZyB0aGUgcGFya2luZyB0cmFkZS1vZmYgYW5kIGNpdGluZyB0aGUgMTQtY2l0eSByZXRhaWwgYW5kIGNvbW11dGUgYXVkaXQsIHlvdSBuZXV0cmFsaXplZCB0aGUgb2JqZWN0aW9uIGNsZWFubHkuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGFpbHktaG9tZXdvcmstbGltaXRzJyxcbiAgICB0b3BpYzogJ0RhaWx5IEhvbWV3b3JrIExpbWl0cycsXG4gICAgcGxheWVyUG9zaXRpb246ICdQb3NpdGlvbjogQ2FwIG1pZGRsZS1zY2hvb2wgaG9tZXdvcmsgYXQgNDUgbWludXRlcyBwZXIgbmlnaHQnLFxuICAgIGNvdW50ZXJjbGFpbTpcbiAgICAgICdJbmRlcGVuZGVudCBldmVuaW5nIHByYWN0aWNlIHJlaW5mb3JjZXMgY2xhc3Nyb29tIGxlc3NvbnMgYW5kIGJ1aWxkcyB0aGUgdGltZS1tYW5hZ2VtZW50IGhhYml0cyBzdHVkZW50cyBuZWVkIGZvciBoaWdoIHNjaG9vbC4nLFxuICAgIGNvbmNlc3Npb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaHctYy1nb29kJyxcbiAgICAgICAgdGV4dDogJ1doaWxlIGFkdm9jYXRlcyBtYWtlIGEgZmFpciBwb2ludCB0aGF0IGluZGVwZW5kZW50IHByYWN0aWNlIGJ1aWxkcyBzdHVkeSBoYWJpdHMsJyxcbiAgICAgICAgcXVhbGl0eTogJ2NvcnJlY3QnLFxuICAgICAgICBmZWVkYmFjazogJ1dlbGwgcGhyYXNlZCEgWW91IGNyZWRpdGVkIHRoZSByZWFsIHZhbHVlIG9mIGluZGVwZW5kZW50IHByYWN0aWNlLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2h3LWMtc3RyYXcnLFxuICAgICAgICB0ZXh0OiAnU3VwcG9ydGVycyBvZiBoZWF2eSBob21ld29yayBqdXN0IHdhbnQgc3R1ZGVudHMgdG8gbG9zZSBhbGwgdGhlaXIgZnJlZSB0aW1lLCcsXG4gICAgICAgIHF1YWxpdHk6ICdzdHJhd21hbicsXG4gICAgICAgIGZlZWRiYWNrOiAnU3RyYXdtYW4hIEFzc3VtZSBnb29kLWZhaXRoIGdvYWxzIGluc3RlYWQgb2Ygc3RlcmVvdHlwaW5nIHRoZSBvcHBvbmVudC4gKC00cyknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdody1jLW9mZicsXG4gICAgICAgIHRleHQ6ICdFdmVuIHRob3VnaCBzdHVkZW50IGJhY2twYWNrcyBub3cgY29tZSBpbiBtYW55IGR1cmFibGUgZmFicmljcywnLFxuICAgICAgICBxdWFsaXR5OiAnb2ZmdG9waWMnLFxuICAgICAgICBmZWVkYmFjazogJ09mZi10b3BpYyEgU3RheSBmb2N1c2VkIG9uIHByYWN0aWNlIGFuZCB0aW1lLW1hbmFnZW1lbnQgc2tpbGxzLiAoLTRzKScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVidXR0YWxzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnaHctci1nb29kJyxcbiAgICAgICAgZXhoaWJpdExhYmVsOiAnRXhoaWJpdCBBIFx1MjAyMiBTbGVlcCAmIExlYXJuaW5nIFN0dWR5JyxcbiAgICAgICAgdGV4dDogJ3Jlc2VhcmNoIGFjcm9zcyBncmFkZXMgNlx1MjAxMzggc2hvd3MgaG9tZXdvcmsgYmV5b25kIDQ1XHUyMDEzNjAgbWludXRlcyBhZGRzIHplcm8gdGVzdC1zY29yZSBnYWluIHdoaWxlIGN1dHRpbmcgdGVlbiBzbGVlcCBieSA0MiBtaW51dGVzLicsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdQcmVjaXNlIGV2aWRlbmNlISBTaG93cyB3aHkgYSA0NS1taW51dGUgY2FwIHByZXNlcnZlcyBwcmFjdGljZSBiZW5lZml0cyB3aXRob3V0IGJ1cm5vdXQuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnaHctci1hbmVjJyxcbiAgICAgICAgZXhoaWJpdExhYmVsOiAnRXhoaWJpdCBCIFx1MjAyMiBMdW5jaHJvb20gQ2hhdCcsXG4gICAgICAgIHRleHQ6ICdldmVyeW9uZSBhdCBteSBsdW5jaCB0YWJsZSBhZ3JlZXMgdGhhdCBsb25nIG1hdGggcGFja2V0cyBhcmUgYm9yaW5nIHRvIGZpbmlzaC4nLFxuICAgICAgICBxdWFsaXR5OiAnYW5lY2RvdGFsJyxcbiAgICAgICAgZmVlZGJhY2s6ICdXZWFrIGV2aWRlbmNlISBQZXJzb25hbCBjb21wbGFpbnRzIGNhbm5vdCByZWJ1dCBhIHBvaW50IGFib3V0IGFjYWRlbWljIGhhYml0cy4gKC01cyknLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdody1yLW1pcycsXG4gICAgICAgIGV4aGliaXRMYWJlbDogJ0V4aGliaXQgQyBcdTIwMjIgTGlicmFyeSBDYXRhbG9nJyxcbiAgICAgICAgdGV4dDogJ291ciBzY2hvb2wgbGlicmFyeSBhZGRlZCAyNTAgbmV3IGdyYXBoaWMgbm92ZWxzIHRvIGl0cyByZWFkaW5nIHNoZWx2ZXMgdGhpcyBzZW1lc3Rlci4nLFxuICAgICAgICBxdWFsaXR5OiAnbWlzbWF0Y2hlZCcsXG4gICAgICAgIGZlZWRiYWNrOiAnTWlzbWF0Y2hlZCBkYXRhISBMaWJyYXJ5IGJvb2tzIGRvIG5vdCBhZGRyZXNzIGV2ZW5pbmcgcHJhY3RpY2Ugb3IgdGVzdCBvdXRjb21lcy4gKC01cyknLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHN1Y2Nlc3NFeHBsYW5hdGlvbjpcbiAgICAgICdZb3UgYWZmaXJtZWQgdGhlIHZhbHVlIG9mIHByYWN0aWNlLCB0aGVuIHVzZWQgZ3JhZGUtbGV2ZWwgcmVzZWFyY2ggdG8gcHJvdmUgYSA0NS1taW51dGUgY2FwIGlzIHRoZSBzd2VldCBzcG90LicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NsZWFuLWVuZXJneS1tYW5kYXRlJyxcbiAgICB0b3BpYzogJ0NsZWFuIEVuZXJneSBHcmlkIE1hbmRhdGUnLFxuICAgIHBsYXllclBvc2l0aW9uOiAnUG9zaXRpb246IFRyYW5zaXRpb24gY2l0eSB1dGlsaXRpZXMgdG8gNzAlIHJlbmV3YWJsZSBwb3dlciBpbiAxMCB5ZWFycycsXG4gICAgY291bnRlcmNsYWltOlxuICAgICAgJ1VwZ3JhZGluZyBwb3dlciBsaW5lcyBhbmQgYnVpbGRpbmcgc29sYXIgYW5kIHdpbmQgZmFybXMgcmVxdWlyZSBtYWpvciB1cGZyb250IHNwZW5kaW5nIHRoYXQgY291bGQgcmFpc2UgbW9udGhseSB1dGlsaXR5IGJpbGxzLicsXG4gICAgY29uY2Vzc2lvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdlbmctYy1nb29kJyxcbiAgICAgICAgdGV4dDogJ0FkbWl0dGVkbHksIHVwZ3JhZGluZyB0aGUgcG93ZXIgZ3JpZCByZXF1aXJlcyBzaWduaWZpY2FudCB1cGZyb250IGludmVzdG1lbnQsJyxcbiAgICAgICAgcXVhbGl0eTogJ2NvcnJlY3QnLFxuICAgICAgICBmZWVkYmFjazogJ1Jlc3BlY3RmdWwgY29uY2Vzc2lvbiEgRmFjaW5nIHRoZSB1cGZyb250IGNvc3QgaGVhZC1vbiBib29zdHMgeW91ciBhdXRob3JpdHkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZW5nLWMtc3RyYXcnLFxuICAgICAgICB0ZXh0OiAnQ3JpdGljcyBvZiBjbGVhbiBlbmVyZ3kgY2xlYXJseSBkbyBub3QgY2FyZSBhYm91dCBwcm90ZWN0aW5nIHRoZSBwbGFuZXRcdTIwMTlzIGFpciwnLFxuICAgICAgICBxdWFsaXR5OiAnc3RyYXdtYW4nLFxuICAgICAgICBmZWVkYmFjazogJ1N0cmF3bWFuISBDb3N0IGNvbmNlcm5zIGFyZSByZWFsXHUyMDE0bmV2ZXIgZGlzbWlzcyB0aGVtIGFzIGJhZCBpbnRlbnRpb25zLiAoLTRzKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2VuZy1jLW9mZicsXG4gICAgICAgIHRleHQ6ICdXaGlsZSB3aW5kIHR1cmJpbmVzIGFyZSB2ZXJ5IHRhbGwgd2hpdGUgdG93ZXJzIGJ1aWx0IG9uIG9wZW4gaGlsbHMsJyxcbiAgICAgICAgcXVhbGl0eTogJ29mZnRvcGljJyxcbiAgICAgICAgZmVlZGJhY2s6ICdPZmYtdG9waWMhIEFja25vd2xlZGdlIHRoZSBmaW5hbmNpYWwgY29zdCBjb25jZXJuIGluc3RlYWQgb2YgZGVzY3JpYmluZyB0dXJiaW5lcy4gKC00cyknLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJlYnV0dGFsczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2VuZy1yLWdvb2QnLFxuICAgICAgICBleGhpYml0TGFiZWw6ICdFeGhpYml0IEEgXHUyMDIyIFN0YXRlIFV0aWxpdHkgRm9yZWNhc3QnLFxuICAgICAgICB0ZXh0OiAnYmVjYXVzZSB3aW5kIGFuZCBzb2xhciBjYXJyeSB6ZXJvIGZ1ZWwgY29zdHMsIHBhcnRpY2lwYXRpbmcgdG93bnMgY3V0IGhvdXNlaG9sZCBlbGVjdHJpYyBiaWxscyAxMiUgYnkgWWVhciA0IGFuZCBzYXZlICQxOE0gaW4gaGVhbHRoIGNvc3RzLicsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdDb21wZWxsaW5nIHJlYnV0dGFsISBEaXJlY3RseSBhbnN3ZXJzIGJpbGwgd29ycmllcyB3aXRoIDQteWVhciBzYXZpbmdzIHByb2plY3Rpb25zLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2VuZy1yLWFuZWMnLFxuICAgICAgICBleGhpYml0TGFiZWw6ICdFeGhpYml0IEIgXHUyMDIyIE5laWdoYm9yXHUyMDE5cyBRdW90ZScsXG4gICAgICAgIHRleHQ6ICdteSB1bmNsZSBzYXlzIHRoZSBuZXcgc29sYXIgcGFuZWxzIGxvb2sgcmVhbGx5IHNsZWVrIG9uIHRvcCBvZiBoaXMgZ2FyYWdlIHJvb2YuJyxcbiAgICAgICAgcXVhbGl0eTogJ2FuZWNkb3RhbCcsXG4gICAgICAgIGZlZWRiYWNrOiAnQW5lY2RvdGFsISBBcHBlYXJhbmNlIGRvZXMgbm90IGFuc3dlciBob3VzZWhvbGQgdXRpbGl0eSBiaWxsIGNvbmNlcm5zLiAoLTVzKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2VuZy1yLW1pcycsXG4gICAgICAgIGV4aGliaXRMYWJlbDogJ0V4aGliaXQgQyBcdTIwMjIgUmVjeWNsaW5nIFJlcG9ydCcsXG4gICAgICAgIHRleHQ6ICdjdXJic2lkZSBhbHVtaW51bSBjYW4gcmVjeWNsaW5nIGNsaW1iZWQgOSUgYWNyb3NzIHRoZSBjb3VudHkgbGFzdCBzcHJpbmcuJyxcbiAgICAgICAgcXVhbGl0eTogJ21pc21hdGNoZWQnLFxuICAgICAgICBmZWVkYmFjazogJ01pc21hdGNoZWQgZGF0YSEgQ2FuIHJlY3ljbGluZyByYXRlcyBkbyBub3QgY291bnRlciBlbGVjdHJpY2l0eSBjb3N0IGFyZ3VtZW50cy4gKC01cyknLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHN1Y2Nlc3NFeHBsYW5hdGlvbjpcbiAgICAgICdBY2tub3dsZWRnaW5nIHVwZnJvbnQgaW52ZXN0bWVudCB3aGlsZSBzaG93aW5nIGxvd2VyIGxvbmctdGVybSBiaWxscyB0dXJuZWQgdGhlIG9wcG9uZW50XHUyMDE5cyBzdHJvbmdlc3QgZWNvbm9taWMgcG9pbnQgYXJvdW5kLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3B1YmxpYy10cmFuc2l0LWV4cGFuc2lvbicsXG4gICAgdG9waWM6ICdQdWJsaWMgVHJhbnNpdCBFeHBhbnNpb24nLFxuICAgIHBsYXllclBvc2l0aW9uOiAnUG9zaXRpb246IEZ1bmQgZnJlcXVlbnQgMTAtbWludXRlIGVsZWN0cmljIGJ1cyByYXBpZCB0cmFuc2l0JyxcbiAgICBjb3VudGVyY2xhaW06XG4gICAgICAnUnVubmluZyBtb3JlIGJ1c2VzIGR1cmluZyBvZmYtcGVhayBob3VycyBsZWF2ZXMgc29tZSB2ZWhpY2xlcyBoYWxmLWVtcHR5LCBjb3N0aW5nIHRheHBheWVycyBleHRyYSBtb25leSBwZXIgcmlkZXIuJyxcbiAgICBjb25jZXNzaW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3RyLWMtZ29vZCcsXG4gICAgICAgIHRleHQ6ICdJdCBpcyByZWFzb25hYmxlIHRvIG5vdGUgdGhhdCBvZmYtcGVhayBidXNlcyBjYXJyeSBmZXdlciBwYXNzZW5nZXJzIHBlciB0cmlwLCcsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdCYWxhbmNlZCBjb25jZXNzaW9uISBZb3UgYWNjZXB0ZWQgdGhlIG9mZi1wZWFrIHJpZGVyc2hpcCByZWFsaXR5IGhvbmVzdGx5LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RyLWMtc3RyYXcnLFxuICAgICAgICB0ZXh0OiAnT3Bwb25lbnRzIG9mIGJ1cyBmdW5kaW5nIGp1c3Qgd2FudCBjb21tdXRlcnMgdHJhcHBlZCBpbiBlbmRsZXNzIHRyYWZmaWMgamFtcywnLFxuICAgICAgICBxdWFsaXR5OiAnc3RyYXdtYW4nLFxuICAgICAgICBmZWVkYmFjazogJ1N0cmF3bWFuISBBZGRyZXNzIHRheHBheWVyIGVmZmljaWVuY3kgcmF0aGVyIHRoYW4gbWlzcmVwcmVzZW50aW5nIG1vdGl2ZXMuICgtNHMpJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHItYy1vZmYnLFxuICAgICAgICB0ZXh0OiAnQWx0aG91Z2ggb3VyIGNpdHlcdTIwMTlzIGVsZWN0cmljIGJ1c2VzIGFyZSBwYWludGVkIHNpbHZlciBhbmQgYmx1ZSB3aXRoIHdpZGUgd2luZG93cywnLFxuICAgICAgICBxdWFsaXR5OiAnb2ZmdG9waWMnLFxuICAgICAgICBmZWVkYmFjazogJ09mZi10b3BpYyEgWW91ciBjb25jZXNzaW9uIG11c3QgY29ubmVjdCB0byBvZmYtcGVhayBjb3N0IGFuZCByaWRlcnNoaXAuICgtNHMpJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByZWJ1dHRhbHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0ci1yLWdvb2QnLFxuICAgICAgICBleGhpYml0TGFiZWw6ICdFeGhpYml0IEEgXHUyMDIyIFJlZ2lvbmFsIFRyYW5zaXQgQXVkaXQnLFxuICAgICAgICB0ZXh0OiAncmVsaWFibGUgMTAtbWludXRlIGJ1cyBzZXJ2aWNlIGdyZXcgdG90YWwgcmlkZXJzaGlwIDM0JSwgY3V0IGhpZ2h3YXkgY29uZ2VzdGlvbiAxNiUsIGFuZCBzYXZlZCAkNCBpbiByb2FkIHJlcGFpcnMgZm9yIGV2ZXJ5ICQxIGludmVzdGVkLicsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdUYXJnZXRlZCBST0kgZGF0YSEgU2hvd3MgaG93IGRlcGVuZGFibGUgZnJlcXVlbmN5IHBheXMgYmFjayB0YXhwYXllcnMuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndHItci1hbmVjJyxcbiAgICAgICAgZXhoaWJpdExhYmVsOiAnRXhoaWJpdCBCIFx1MjAyMiBTaW5nbGUgUmlkZSBOb3RlJyxcbiAgICAgICAgdGV4dDogJ0kgdG9vayB0aGUgY3Jvc3N0b3duIGJ1cyBvbmNlIGxhc3QgVHVlc2RheSBhZnRlcm5vb24gYW5kIGFycml2ZWQgcmlnaHQgb24gdGltZS4nLFxuICAgICAgICBxdWFsaXR5OiAnYW5lY2RvdGFsJyxcbiAgICAgICAgZmVlZGJhY2s6ICdBbmVjZG90YWwhIE9uZSBwdW5jdHVhbCB0cmlwIGRvZXMgbm90IGFuc3dlciBzeXN0ZW0td2lkZSB0YXhwYXllciBjb3N0LiAoLTVzKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3RyLXItbWlzJyxcbiAgICAgICAgZXhoaWJpdExhYmVsOiAnRXhoaWJpdCBDIFx1MjAyMiBBaXJwb3J0IENhcmdvIExvZycsXG4gICAgICAgIHRleHQ6ICdyZWdpb25hbCBjYXJnbyBmbGlnaHRzIGRlbGl2ZXJlZCA4JSBtb3JlIGhvbGlkYXkgcGFja2FnZXMgbGFzdCBEZWNlbWJlci4nLFxuICAgICAgICBxdWFsaXR5OiAnbWlzbWF0Y2hlZCcsXG4gICAgICAgIGZlZWRiYWNrOiAnTWlzbWF0Y2hlZCBldmlkZW5jZSEgQWlyIGZyZWlnaHQgaGFzIG5vdGhpbmcgdG8gZG8gd2l0aCBjaXR5IGJ1cyBlZmZpY2llbmN5LiAoLTVzKScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgc3VjY2Vzc0V4cGxhbmF0aW9uOlxuICAgICAgJ1lvdSBjb25jZWRlZCBsb3dlciBvZmYtcGVhayBsb2FkcyBhbmQgY291bnRlcmVkIHdpdGggc3lzdGVtLXdpZGUgcmlkZXJzaGlwIGdyb3d0aCBhbmQgcm9hZC1yZXBhaXIgc2F2aW5ncy4nLFxuICB9LFxuICB7XG4gICAgaWQ6ICdsYXRlci1zY2hvb2wtc3RhcnQtdGltZXMnLFxuICAgIHRvcGljOiAnTGF0ZXIgU2Nob29sIFN0YXJ0IFRpbWVzJyxcbiAgICBwbGF5ZXJQb3NpdGlvbjogJ1Bvc2l0aW9uOiBTaGlmdCBtaWRkbGUgYW5kIGhpZ2ggc2Nob29sIHN0YXJ0IHRpbWVzIGZyb20gNzozMCB0byA4OjMwIEFNJyxcbiAgICBjb3VudGVyY2xhaW06XG4gICAgICAnU3RhcnRpbmcgYW4gaG91ciBsYXRlciBjb3VsZCBjb21wbGljYXRlIHBhcmVudCB3b3JrIGRyb3Atb2ZmcyBhbmQgcHVzaCBhZnRlci1zY2hvb2wgc3BvcnRzIHByYWN0aWNlcyBpbnRvIGR1c2suJyxcbiAgICBjb25jZXNzaW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3N0LWMtZ29vZCcsXG4gICAgICAgIHRleHQ6ICdXaGlsZSBmYW1pbGllcyByaWdodGx5IHJhaXNlIGNvbmNlcm5zIGFib3V0IG1vcm5pbmcgZHJvcC1vZmZzIGFuZCBzcG9ydHMgc2NoZWR1bGVzLCcsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdSZXNwZWN0ZnVsIGFuZCBzcGVjaWZpYyEgWW91IHZhbGlkYXRlZCByZWFsIGZhbWlseSBsb2dpc3RpY3MuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3QtYy1zdHJhdycsXG4gICAgICAgIHRleHQ6ICdFYXJseS1zdGFydCBzdXBwb3J0ZXJzIGp1c3Qgd2FudCB0ZWVuYWdlcnMgdG8gZmVlbCBleGhhdXN0ZWQgZXZlcnkgbW9ybmluZywnLFxuICAgICAgICBxdWFsaXR5OiAnc3RyYXdtYW4nLFxuICAgICAgICBmZWVkYmFjazogJ1N0cmF3bWFuISBEb25cdTIwMTl0IHR3aXN0IHNjaGVkdWxpbmcgY29uY2VybnMgaW50byBob3N0aWxpdHkgdG93YXJkIHN0dWRlbnRzLiAoLTRzKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N0LWMtb2ZmJyxcbiAgICAgICAgdGV4dDogJ0FsdGhvdWdoIGRpZ2l0YWwgYWxhcm0gY2xvY2tzIGhhdmUgYmVlbiBzb2xkIGluIHN0b3JlcyBmb3IgZGVjYWRlcywnLFxuICAgICAgICBxdWFsaXR5OiAnb2ZmdG9waWMnLFxuICAgICAgICBmZWVkYmFjazogJ09mZi10b3BpYyEgRGlyZWN0bHkgYWRkcmVzcyBkcm9wLW9mZnMgYW5kIGFmdGVyLXNjaG9vbCBhY3Rpdml0aWVzLiAoLTRzKScsXG4gICAgICB9LFxuICAgIF0sXG4gICAgcmVidXR0YWxzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnc3Qtci1nb29kJyxcbiAgICAgICAgZXhoaWJpdExhYmVsOiAnRXhoaWJpdCBBIFx1MjAyMiAzLVllYXIgRGlzdHJpY3QgUGlsb3QnLFxuICAgICAgICB0ZXh0OiAnc3RhZ2dlcmluZyBidXMgdGllcnMgc29sdmVkIGRyb3Atb2ZmIGNvbmZsaWN0cyB3aGlsZSBhbiA4OjMwIEFNIHN0YXJ0IGxpZnRlZCBhdHRlbmRhbmNlIDExJSwgcmFpc2VkIG1hdGggc2NvcmVzLCBhbmQgY3V0IHRhcmRpbmVzcyBpbiBoYWxmLicsXG4gICAgICAgIHF1YWxpdHk6ICdjb3JyZWN0JyxcbiAgICAgICAgZmVlZGJhY2s6ICdDb21wbGV0ZSBjb3VudGVyISBTb2x2ZXMgdGhlIGxvZ2lzdGljcyBpc3N1ZSBhbmQgcHJvdmVzIHN0cm9uZyBhY2FkZW1pYyBnYWlucy4nLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzdC1yLWFuZWMnLFxuICAgICAgICBleGhpYml0TGFiZWw6ICdFeGhpYml0IEIgXHUyMDIyIFN0dWRlbnQgQmxvZycsXG4gICAgICAgIHRleHQ6ICdJIGFsd2F5cyBmZWVsIG11Y2ggaGFwcGllciB3aGVuZXZlciBJIGdldCB0byBzbGVlcCBpbiBvbiBTYXR1cmRheSBtb3JuaW5ncy4nLFxuICAgICAgICBxdWFsaXR5OiAnYW5lY2RvdGFsJyxcbiAgICAgICAgZmVlZGJhY2s6ICdBbmVjZG90YWwhIFdlZWtlbmQgc2xlZXAgaGFiaXRzIGRvIG5vdCByZXNvbHZlIHdlZWtkYXkgbG9naXN0aWNzIG9yIHByb3ZlIGdhaW5zLiAoLTVzKScsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3N0LXItbWlzJyxcbiAgICAgICAgZXhoaWJpdExhYmVsOiAnRXhoaWJpdCBDIFx1MjAyMiBHeW0gRmxvb3IgTWVtbycsXG4gICAgICAgIHRleHQ6ICd0aGUgZGlzdHJpY3QgcmVmaW5pc2hlZCB0d28gbWlkZGxlLXNjaG9vbCBiYXNrZXRiYWxsIGNvdXJ0cyBkdXJpbmcgd2ludGVyIGJyZWFrLicsXG4gICAgICAgIHF1YWxpdHk6ICdtaXNtYXRjaGVkJyxcbiAgICAgICAgZmVlZGJhY2s6ICdNaXNtYXRjaGVkIGV4aGliaXQhIFJlZmluaXNoZWQgZ3ltIGZsb29ycyBkbyBub3QgYWRkcmVzcyBzdGFydC10aW1lIHNjaGVkdWxpbmcuICgtNXMpJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzdWNjZXNzRXhwbGFuYXRpb246XG4gICAgICAnWW91IHJlc3BlY3RlZCBmYW1pbHkgc2NoZWR1bGluZyBuZWVkcyBhbmQgcHJlc2VudGVkIGEgMy15ZWFyIGRpc3RyaWN0IHBpbG90IHNob3dpbmcgYm90aCBidXMgc29sdXRpb25zIGFuZCBzdHVkZW50IGdhaW5zLicsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBERUJBVEVfUk9VTkRTIH0gZnJvbSAnLi4vZGF0YS9yb3VuZHMnO1xuaW1wb3J0IHsgU291bmRNYW5hZ2VyIH0gZnJvbSAnLi4vYXVkaW8vc291bmRNYW5hZ2VyJztcbmltcG9ydCB7IFRhYmxlQ2FudmFzIH0gZnJvbSAnLi4vdmZ4L3RhYmxlQ2FudmFzJztcbmltcG9ydCB7XG4gIENvbmNlc3Npb25PcHRpb24sXG4gIERlYmF0ZVJvdW5kLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUmVidXR0YWxPcHRpb24sXG4gIFJvdW5kT3V0Y29tZSxcbiAgUm91bmRQaGFzZSxcbiAgU2F2ZWRTdGF0cyxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBST1VORF9EVVJBVElPTl9TRUNPTkRTID0gMzA7XG5jb25zdCBTVEFUU19TVE9SQUdFX0tFWSA9ICdjb3VudGVyY2xhaW1fZ2FtYml0X3N0YXRzX3YxJztcbmNvbnN0IERFRkFVTFRfU1RBVFM6IFNhdmVkU3RhdHMgPSB7XG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFJvdW5kc1dvbjogMCxcbiAgbWF0Y2hlc1BsYXllZDogMCxcbn07XG5cbmZ1bmN0aW9uIHNodWZmbGVBcnJheTxUPihpdGVtczogcmVhZG9ubHkgVFtdKTogVFtdIHtcbiAgY29uc3QgYXJyID0gWy4uLml0ZW1zXTtcbiAgZm9yIChsZXQgaSA9IGFyci5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgY29uc3QgaiA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChpICsgMSkpO1xuICAgIFthcnJbaV0sIGFycltqXV0gPSBbYXJyW2pdLCBhcnJbaV1dO1xuICB9XG4gIHJldHVybiBhcnI7XG59XG5cbmV4cG9ydCBjbGFzcyBEZWJhdGVFbmdpbmUge1xuICBwcml2YXRlIHNvdW5kOiBTb3VuZE1hbmFnZXI7XG4gIHByaXZhdGUgdGFibGVWZng6IFRhYmxlQ2FudmFzO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogUm91bmRQaGFzZSA9ICdjb25jZXNzaW9uJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIG1hdGNoUm91bmRzOiBEZWJhdGVSb3VuZFtdID0gW107XG4gIHByaXZhdGUgcm91bmRJbmRleCA9IDA7XG4gIHByaXZhdGUgb3V0Y29tZXM6IFJvdW5kT3V0Y29tZVtdID0gW107XG5cbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgY3JlZGliaWxpdHkgPSA1MDtcbiAgcHJpdmF0ZSB0aW1lUmVtYWluaW5nID0gUk9VTkRfRFVSQVRJT05fU0VDT05EUztcbiAgcHJpdmF0ZSBsYXN0V2hvbGVTZWNvbmQgPSBST1VORF9EVVJBVElPTl9TRUNPTkRTO1xuICBwcml2YXRlIG1pc3Rha2VzVGhpc1JvdW5kID0gMDtcblxuICBwcml2YXRlIHNodWZmbGVkQ29uY2Vzc2lvbnM6IENvbmNlc3Npb25PcHRpb25bXSA9IFtdO1xuICBwcml2YXRlIHNodWZmbGVkUmVidXR0YWxzOiBSZWJ1dHRhbE9wdGlvbltdID0gW107XG4gIHByaXZhdGUgZWxpbWluYXRlZElkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGNob3NlbkNvbmNlc3Npb246IENvbmNlc3Npb25PcHRpb24gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmb2N1c0luZGV4ID0gMDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RpbWVyID0gMDtcbiAgcHJpdmF0ZSByZXNvbHV0aW9uTG9jayA9IGZhbHNlO1xuXG4gIHByaXZhdGUgc2F2ZWRTdGF0czogU2F2ZWRTdGF0cyA9IHsgLi4uREVGQVVMVF9TVEFUUyB9O1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG5cbiAgLy8gRE9NIFJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBlbFRpdGxlU2NyZWVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXNjcmVlbicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGVsU3VtbWFyeVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXNjcmVlbicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEFyZW5hID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FyZW5hJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxUaXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxIdWRSb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm91bmQnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRQaXBzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1waXBzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRDcmVkUGN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jcmVkaWJpbGl0eS1wY3QnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRDcmVkRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3JlZGliaWxpdHktZmlsbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGVsSHVkVGltZXJQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lci1waWxsJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRUaW1lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXInKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxIdWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFRvcGljTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b3BpYy1uYW1lJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGVsVG9waWNTdGFuY2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9waWMtc3RhbmNlJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGVsQW1iZXJDYXJkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FtYmVyLWNhcmQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBlbEFtYmVyQ2xhaW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYW1iZXItY2xhaW0tdGV4dCcpIGFzIEhUTUxQYXJhZ3JhcGhFbGVtZW50O1xuICBwcml2YXRlIGVsU3RhbXBVbmNoYWxsZW5nZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhbXAtdW5jaGFsbGVuZ2VkJykgYXMgSFRNTERpdkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFN0ZXBJbmRpY2F0b3IgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RlcC1pbmRpY2F0b3InKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN0ZXBCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLWJhZGdlJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIGVsU3RlcFByb21wdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLXByb21wdCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSBlbENvbmNlc3Npb25Mb2NrZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uY2Vzc2lvbi1sb2NrZWQnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBlbEZlZWRiYWNrVG9hc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stdG9hc3QnKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICBwcml2YXRlIGVsUmVzb2x1dGlvbkNhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzb2x1dGlvbi1jYXJkJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSZXNvbHV0aW9uVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzb2x1dGlvbi10aXRsZScpIGFzIEhUTUxIZWFkaW5nRWxlbWVudDtcbiAgcHJpdmF0ZSBlbFJlc29sdXRpb25RdW90ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXNvbHV0aW9uLXF1b3RlJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxSZXNvbHV0aW9uV2h5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc29sdXRpb24td2h5JykgYXMgSFRNTFBhcmFncmFwaEVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5OZXh0Um91bmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtcm91bmQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsUGxheWVySGFuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwbGF5ZXItaGFuZCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgZWxCdG5QbGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1wbGF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxCdG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsU3VtbWFyeVJhbmsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1yYW5rJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdW1tYXJ5SGVhZGluZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LWhlYWRpbmcnKSBhcyBIVE1MSGVhZGluZ0VsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdW1tYXJ5Um91bmRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktcm91bmRzJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgZWxTdW1tYXJ5Q3JlZGliaWxpdHkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1jcmVkaWJpbGl0eScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIGVsU3VtbWFyeVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktc2NvcmUnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSBlbFN1bW1hcnlOb3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktbm90ZScpIGFzIEhUTUxQYXJhZ3JhcGhFbGVtZW50O1xuXG4gIHByaXZhdGUgb25LZXlEb3duQm91bmQ6IChlOiBLZXlib2FyZEV2ZW50KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKHNvdW5kOiBTb3VuZE1hbmFnZXIsIHRhYmxlVmZ4OiBUYWJsZUNhbnZhcykge1xuICAgIHRoaXMuc291bmQgPSBzb3VuZDtcbiAgICB0aGlzLnRhYmxlVmZ4ID0gdGFibGVWZng7XG5cbiAgICB0aGlzLm9uS2V5RG93bkJvdW5kID0gKGUpID0+IHRoaXMuaGFuZGxlS2V5RG93bihlKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duQm91bmQpO1xuXG4gICAgdGhpcy5iaW5kQnV0dG9ucygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlU3RhdHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVN0YXRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZFN0YXRzPj4oU1RBVFNfU1RPUkFHRV9LRVksIERFRkFVTFRfU1RBVFMpO1xuICAgICAgdGhpcy5zYXZlZFN0YXRzID0ge1xuICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE51bWJlcihyYXcuaGlnaFNjb3JlKSA6IDAsXG4gICAgICAgIGJlc3RSb3VuZHNXb246IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFJvdW5kc1dvbikgPyBOdW1iZXIocmF3LmJlc3RSb3VuZHNXb24pIDogMCxcbiAgICAgICAgbWF0Y2hlc1BsYXllZDogTnVtYmVyLmlzRmluaXRlKHJhdy5tYXRjaGVzUGxheWVkKSA/IE51bWJlcihyYXcubWF0Y2hlc1BsYXllZCkgOiAwLFxuICAgICAgfTtcbiAgICAgIHRoaXMucmVuZGVyVGl0bGVCZXN0KCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgc3RvcmFnZSBmYWlsdXJlc1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGVCZXN0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNhdmVkU3RhdHMuaGlnaFNjb3JlID4gMCkge1xuICAgICAgdGhpcy5lbFRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCZXN0IFJlY29yZDogJHt0aGlzLnNhdmVkU3RhdHMuaGlnaFNjb3JlfSBwdHMgXHUyMDIyICR7dGhpcy5zYXZlZFN0YXRzLmJlc3RSb3VuZHNXb259LyR7REVCQVRFX1JPVU5EUy5sZW5ndGh9IFJvdW5kcyBXb25gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVsVGl0bGVCZXN0LnRleHRDb250ZW50ID0gYCR7REVCQVRFX1JPVU5EUy5sZW5ndGh9IFRpbWVkIFJvdW5kcyBcdTIwMjIgMzBzIHBlciBSb3VuZCBcdTIwMjIgVGFwIG9yIFByZXNzIDFcdTIwMTMzYDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRCdXR0b25zKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXJ0QWN0aW9uID0gKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydE1hdGNoKCk7XG4gICAgfTtcblxuICAgIHRoaXMuZWxCdG5QbGF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgc3RhcnRBY3Rpb24pO1xuICAgIHRoaXMuZWxCdG5QbGF5QWdhaW4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBzdGFydEFjdGlvbik7XG5cbiAgICB0aGlzLmVsQnRuTmV4dFJvdW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5uZXh0Um91bmQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuc291bmQuaXNNdXRlZCgpO1xuICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURScgOiAnU0ZYJztcbiAgICB0aGlzLmVsQnRuTXV0ZS5zdHlsZS5vcGFjaXR5ID0gbXV0ZWQgPyAnMC42JyA6ICcxJztcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2V5RG93bihlOiBLZXlib2FyZEV2ZW50KTogdm9pZCB7XG4gICAgaWYgKGUucmVwZWF0KSByZXR1cm47XG4gICAgY29uc3Qga2V5ID0gZS5rZXkudG9Mb3dlckNhc2UoKTtcblxuICAgIGlmIChrZXkgPT09ICdtJykge1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zb3VuZC50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnRNYXRjaCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydE1hdGNoKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncmVzb2x2ZWQnKSB7XG4gICAgICAgIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5uZXh0Um91bmQoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChrZXkgPT09ICcxJyB8fCBrZXkgPT09ICcyJyB8fCBrZXkgPT09ICczJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3RPcHRpb24oTnVtYmVyKGtleSkgLSAxKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnYXJyb3dsZWZ0JyB8fCBrZXkgPT09ICdhJykge1xuICAgICAgICB0aGlzLmZvY3VzSW5kZXggPSAodGhpcy5mb2N1c0luZGV4ICsgMikgJSAzO1xuICAgICAgICB0aGlzLmhpZ2hsaWdodEdhbWVwYWRGb2N1cygpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdhcnJvd3JpZ2h0JyB8fCBrZXkgPT09ICdkJykge1xuICAgICAgICB0aGlzLmZvY3VzSW5kZXggPSAodGhpcy5mb2N1c0luZGV4ICsgMSkgJSAzO1xuICAgICAgICB0aGlzLmhpZ2hsaWdodEdhbWVwYWRGb2N1cygpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdlbnRlcicgfHwga2V5ID09PSAnICcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKHRoaXMuZm9jdXNJbmRleCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2FtZXBhZENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmdhbWVwYWRDb29sZG93biAtIGR0KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcz8uWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheGlzWCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgbGVmdCA9IHBhZC5idXR0b25zWzE0XT8ucHJlc3NlZCB8fCBheGlzWCA8IC0wLjU7XG4gICAgY29uc3QgcmlnaHQgPSBwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQgfHwgYXhpc1ggPiAwLjU7XG4gICAgY29uc3QgY29uZmlybSA9IHBhZC5idXR0b25zWzBdPy5wcmVzc2VkIHx8IHBhZC5idXR0b25zWzldPy5wcmVzc2VkO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBpZiAoY29uZmlybSkge1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zdGFydE1hdGNoKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncmVzb2x2ZWQnKSB7XG4gICAgICAgIGlmIChjb25maXJtKSB7XG4gICAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM1O1xuICAgICAgICAgIHRoaXMubmV4dFJvdW5kKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAobGVmdCkge1xuICAgICAgICB0aGlzLmZvY3VzSW5kZXggPSAodGhpcy5mb2N1c0luZGV4ICsgMikgJSAzO1xuICAgICAgICB0aGlzLmhpZ2hsaWdodEdhbWVwYWRGb2N1cygpO1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMjtcbiAgICAgIH0gZWxzZSBpZiAocmlnaHQpIHtcbiAgICAgICAgdGhpcy5mb2N1c0luZGV4ID0gKHRoaXMuZm9jdXNJbmRleCArIDEpICUgMztcbiAgICAgICAgdGhpcy5oaWdobGlnaHRHYW1lcGFkRm9jdXMoKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjI7XG4gICAgICB9IGVsc2UgaWYgKGNvbmZpcm0pIHtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM7XG4gICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zZWxlY3RPcHRpb24odGhpcy5mb2N1c0luZGV4KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhpZ2hsaWdodEdhbWVwYWRGb2N1cygpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkcyA9IHRoaXMuZWxQbGF5ZXJIYW5kLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuc3RyYXRlZ3ktY2FyZCcpO1xuICAgIGNhcmRzLmZvckVhY2goKGJ0biwgaWR4KSA9PiB7XG4gICAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZSgnZ2FtZXBhZC1mb2N1cycsIGlkeCA9PT0gdGhpcy5mb2N1c0luZGV4KTtcbiAgICB9KTtcbiAgfVxuXG4gIHN0YXJ0TWF0Y2goKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5tYXRjaFJvdW5kcyA9IFsuLi5ERUJBVEVfUk9VTkRTXTtcbiAgICB0aGlzLnJvdW5kSW5kZXggPSAwO1xuICAgIHRoaXMub3V0Y29tZXMgPSBbXTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmNyZWRpYmlsaXR5ID0gNTA7XG4gICAgdGhpcy50YWJsZVZmeC5zZXRDcmVkaWJpbGl0eSh0aGlzLmNyZWRpYmlsaXR5KTtcblxuICAgIHRoaXMuZWxUaXRsZVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsU3VtbWFyeVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsSHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxBcmVuYS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMuYmVnaW5Sb3VuZCgwKTtcbiAgfVxuXG4gIHByaXZhdGUgYmVnaW5Sb3VuZChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yb3VuZEluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5waGFzZSA9ICdjb25jZXNzaW9uJztcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBST1VORF9EVVJBVElPTl9TRUNPTkRTO1xuICAgIHRoaXMubGFzdFdob2xlU2Vjb25kID0gUk9VTkRfRFVSQVRJT05fU0VDT05EUztcbiAgICB0aGlzLm1pc3Rha2VzVGhpc1JvdW5kID0gMDtcbiAgICB0aGlzLmVsaW1pbmF0ZWRJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmNob3NlbkNvbmNlc3Npb24gPSBudWxsO1xuICAgIHRoaXMuZm9jdXNJbmRleCA9IDA7XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMDtcbiAgICB0aGlzLnJlc29sdXRpb25Mb2NrID0gZmFsc2U7XG5cbiAgICBjb25zdCByb3VuZCA9IHRoaXMubWF0Y2hSb3VuZHNbdGhpcy5yb3VuZEluZGV4XTtcbiAgICB0aGlzLnNodWZmbGVkQ29uY2Vzc2lvbnMgPSBzaHVmZmxlQXJyYXkocm91bmQuY29uY2Vzc2lvbnMpO1xuICAgIHRoaXMuc2h1ZmZsZWRSZWJ1dHRhbHMgPSBzaHVmZmxlQXJyYXkocm91bmQucmVidXR0YWxzKTtcblxuICAgIC8vIFJlc2V0IHZpc3VhbHNcbiAgICB0aGlzLmVsQW1iZXJDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYXR0ZXJlZCcsICd1bmNoYWxsZW5nZWQnKTtcbiAgICB0aGlzLmVsU3RhbXBVbmNoYWxsZW5nZWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbENvbmNlc3Npb25Mb2NrZWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFJlc29sdXRpb25DYXJkLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxTdGVwSW5kaWNhdG9yLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZWxQbGF5ZXJIYW5kLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5lbFRvcGljTmFtZS50ZXh0Q29udGVudCA9IGBUb3BpYzogJHtyb3VuZC50b3BpY31gO1xuICAgIHRoaXMuZWxUb3BpY1N0YW5jZS50ZXh0Q29udGVudCA9IHJvdW5kLnBsYXllclBvc2l0aW9uO1xuICAgIHRoaXMuZWxBbWJlckNsYWltLnRleHRDb250ZW50ID0gYFx1MjAxQyR7cm91bmQuY291bnRlcmNsYWltfVx1MjAxRGA7XG5cbiAgICB0aGlzLnVwZGF0ZVN0ZXBIZWFkZXIoKTtcbiAgICB0aGlzLnJlbmRlckhhbmQoKTtcbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTdGVwSGVhZGVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnY29uY2Vzc2lvbicpIHtcbiAgICAgIHRoaXMuZWxTdGVwQmFkZ2UudGV4dENvbnRlbnQgPSAnU1RFUCAxIC8gMic7XG4gICAgICB0aGlzLmVsU3RlcFByb21wdC50ZXh0Q29udGVudCA9ICdTZWxlY3QgYSBmYWlyIGNvbmNlc3Npb24gdHJhbnNpdGlvbic7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncmVidXR0YWwnKSB7XG4gICAgICB0aGlzLmVsU3RlcEJhZGdlLnRleHRDb250ZW50ID0gJ1NURVAgMiAvIDInO1xuICAgICAgdGhpcy5lbFN0ZXBQcm9tcHQudGV4dENvbnRlbnQgPSAnRGVwbG95IGEgdGFyZ2V0ZWQgcmVidXR0YWwgZXhoaWJpdCc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIYW5kKCk6IHZvaWQge1xuICAgIHRoaXMuZWxQbGF5ZXJIYW5kLmlubmVySFRNTCA9ICcnO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjb25jZXNzaW9uJykge1xuICAgICAgdGhpcy5zaHVmZmxlZENvbmNlc3Npb25zLmZvckVhY2goKG9wdCwgaWR4KSA9PiB7XG4gICAgICAgIGNvbnN0IGlzRWxpbSA9IHRoaXMuZWxpbWluYXRlZElkcy5oYXMob3B0LmlkKTtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgc3RyYXRlZ3ktY2FyZCR7aXNFbGltID8gJyBlbGltaW5hdGVkJyA6ICcnfWA7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IGlzRWxpbTtcbiAgICAgICAgYnRuLmRhdGFzZXQuaW5kZXggPSBTdHJpbmcoaWR4KTtcbiAgICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQtdG9wLXJvd1wiPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImNhcmQtdHlwZS1sYWJlbFwiPlxuICAgICAgICAgICAgICAgIDxpbWcgY2xhc3M9XCJjYXJkLW1pbmktc2VhbFwiIHNyYz1cImFzc2V0cy9zcHJpdGVzL2JsdWVfc2VhbC5wbmdcIiBhbHQ9XCJcIiAvPlxuICAgICAgICAgICAgICAgIENvbmNlc3Npb24gVHJhbnNpdGlvblxuICAgICAgICAgICAgICA8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2FyZC1ob3RrZXlcIj4ke2lkeCArIDF9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8cCBjbGFzcz1cImNhcmQtY29weVwiPlx1MjAxQyR7b3B0LnRleHR9XHUyMDFEPC9wPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7aXNFbGltID8gYDxkaXYgY2xhc3M9XCJjYXJkLXN0YXR1cy10YWdcIj4ke29wdC5xdWFsaXR5ID09PSAnc3RyYXdtYW4nID8gJ1x1MjcxNyBTdHJhd21hbicgOiAnXHUyNzE3IE9mZi1Ub3BpYyd9PC9kaXY+YCA6ICcnfVxuICAgICAgICBgO1xuXG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWVudGVyJywgKCkgPT4ge1xuICAgICAgICAgIGlmICghYnRuLmRpc2FibGVkKSB0aGlzLnNvdW5kLnBsYXlIb3ZlcigpO1xuICAgICAgICB9KTtcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdE9wdGlvbihpZHgpO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5lbFBsYXllckhhbmQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3JlYnV0dGFsJykge1xuICAgICAgdGhpcy5zaHVmZmxlZFJlYnV0dGFscy5mb3JFYWNoKChvcHQsIGlkeCkgPT4ge1xuICAgICAgICBjb25zdCBpc0VsaW0gPSB0aGlzLmVsaW1pbmF0ZWRJZHMuaGFzKG9wdC5pZCk7XG4gICAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgICBidG4uY2xhc3NOYW1lID0gYHN0cmF0ZWd5LWNhcmQke2lzRWxpbSA/ICcgZWxpbWluYXRlZCcgOiAnJ31gO1xuICAgICAgICBidG4uZGlzYWJsZWQgPSBpc0VsaW07XG4gICAgICAgIGJ0bi5kYXRhc2V0LmluZGV4ID0gU3RyaW5nKGlkeCk7XG4gICAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXRvcC1yb3dcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXJkLXR5cGUtbGFiZWxcIj5cbiAgICAgICAgICAgICAgICA8aW1nIGNsYXNzPVwiY2FyZC1taW5pLXNlYWxcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy9ibHVlX3NlYWwucG5nXCIgYWx0PVwiXCIgLz5cbiAgICAgICAgICAgICAgICBSZWJ1dHRhbCBFeGhpYml0XG4gICAgICAgICAgICAgIDwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJjYXJkLWhvdGtleVwiPiR7aWR4ICsgMX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkLXRpdGxlLXN1YlwiPiR7b3B0LmV4aGliaXRMYWJlbH08L2Rpdj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwiY2FyZC1jb3B5XCI+XHUyMDFDXHUyMDI2JHtvcHQudGV4dH1cdTIwMUQ8L3A+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgJHtpc0VsaW0gPyBgPGRpdiBjbGFzcz1cImNhcmQtc3RhdHVzLXRhZ1wiPiR7b3B0LnF1YWxpdHkgPT09ICdhbmVjZG90YWwnID8gJ1x1MjcxNyBBbmVjZG90YWwnIDogJ1x1MjcxNyBNaXNtYXRjaGVkJ308L2Rpdj5gIDogJyd9XG4gICAgICAgIGA7XG5cbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlZW50ZXInLCAoKSA9PiB7XG4gICAgICAgICAgaWYgKCFidG4uZGlzYWJsZWQpIHRoaXMuc291bmQucGxheUhvdmVyKCk7XG4gICAgICAgIH0pO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0T3B0aW9uKGlkeCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmVsUGxheWVySGFuZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgc2VsZWN0T3B0aW9uKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlID09PSAncmVzb2x2ZWQnIHx8IHRoaXMucmVzb2x1dGlvbkxvY2spIHJldHVybjtcbiAgICBpZiAoaW5kZXggPCAwIHx8IGluZGV4ID4gMikgcmV0dXJuO1xuXG4gICAgY29uc3QgY2FyZEVsID0gdGhpcy5lbFBsYXllckhhbmQuY2hpbGRyZW5baW5kZXhdIGFzIEhUTUxFbGVtZW50IHwgdW5kZWZpbmVkO1xuICAgIGNvbnN0IGNhcmRSZWN0ID0gY2FyZEVsPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBvcmlnaW5YID0gY2FyZFJlY3QgPyBjYXJkUmVjdC5sZWZ0ICsgY2FyZFJlY3Qud2lkdGggKiAwLjUgOiB3aW5kb3cuaW5uZXJXaWR0aCAqIDAuNTtcbiAgICBjb25zdCBvcmlnaW5ZID0gY2FyZFJlY3QgPyBjYXJkUmVjdC50b3AgKyBjYXJkUmVjdC5oZWlnaHQgKiAwLjQgOiB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjc4O1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdjb25jZXNzaW9uJykge1xuICAgICAgY29uc3Qgb3B0ID0gdGhpcy5zaHVmZmxlZENvbmNlc3Npb25zW2luZGV4XTtcbiAgICAgIGlmICghb3B0IHx8IHRoaXMuZWxpbWluYXRlZElkcy5oYXMob3B0LmlkKSkgcmV0dXJuO1xuXG4gICAgICBpZiAob3B0LnF1YWxpdHkgPT09ICdjb3JyZWN0Jykge1xuICAgICAgICB0aGlzLmNob3NlbkNvbmNlc3Npb24gPSBvcHQ7XG4gICAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgICAgIHRoaXMuYWRqdXN0Q3JlZGliaWxpdHkoNSk7XG4gICAgICAgIHRoaXMuc291bmQucGxheUNvbmNlc3Npb24oKTtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG5cbiAgICAgICAgdGhpcy50YWJsZVZmeC50cmlnZ2VyQ29uY2Vzc2lvblNwYXJrKG9yaWdpblgsIG9yaWdpblkpO1xuICAgICAgICB0aGlzLnNob3dGZWVkYmFjayhvcHQuZmVlZGJhY2ssICdzdWNjZXNzJywgMi40KTtcblxuICAgICAgICB0aGlzLmVsQ29uY2Vzc2lvbkxvY2tlZC5pbm5lckhUTUwgPSBgPHN0cm9uZz5Db25jZXNzaW9uIExvY2tlZDo8L3N0cm9uZz4gXHUyMDFDJHtvcHQudGV4dH1cdTIwMURgO1xuICAgICAgICB0aGlzLmVsQ29uY2Vzc2lvbkxvY2tlZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgICAgICB0aGlzLnBoYXNlID0gJ3JlYnV0dGFsJztcbiAgICAgICAgdGhpcy5lbGltaW5hdGVkSWRzLmNsZWFyKCk7XG4gICAgICAgIHRoaXMuZm9jdXNJbmRleCA9IDA7XG4gICAgICAgIHRoaXMudXBkYXRlU3RlcEhlYWRlcigpO1xuICAgICAgICB0aGlzLnJlbmRlckhhbmQoKTtcbiAgICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZWxpbWluYXRlZElkcy5hZGQob3B0LmlkKTtcbiAgICAgICAgdGhpcy5taXN0YWtlc1RoaXNSb3VuZCArPSAxO1xuICAgICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLjUsIHRoaXMudGltZVJlbWFpbmluZyAtIDQpO1xuICAgICAgICB0aGlzLmFkanVzdENyZWRpYmlsaXR5KC02KTtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5V3JvbmcoKTtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigyNSk7XG5cbiAgICAgICAgdGhpcy50YWJsZVZmeC50cmlnZ2VyUGVuYWx0eVB1bHNlKG9yaWdpblgsIG9yaWdpblksICctNHMgXHUyMDIyIENSRURJQklMSVRZJyk7XG4gICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKG9wdC5mZWVkYmFjaywgJ2Vycm9yJywgMy41KTtcbiAgICAgICAgdGhpcy5yZW5kZXJIYW5kKCk7XG4gICAgICAgIGNvbnN0IHVwZGF0ZWRDYXJkID0gdGhpcy5lbFBsYXllckhhbmQuY2hpbGRyZW5baW5kZXhdIGFzIEhUTUxFbGVtZW50IHwgdW5kZWZpbmVkO1xuICAgICAgICB1cGRhdGVkQ2FyZD8uY2xhc3NMaXN0LmFkZCgnc2hha2UnKTtcbiAgICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3JlYnV0dGFsJykge1xuICAgICAgY29uc3Qgb3B0ID0gdGhpcy5zaHVmZmxlZFJlYnV0dGFsc1tpbmRleF07XG4gICAgICBpZiAoIW9wdCB8fCB0aGlzLmVsaW1pbmF0ZWRJZHMuaGFzKG9wdC5pZCkpIHJldHVybjtcblxuICAgICAgaWYgKG9wdC5xdWFsaXR5ID09PSAnY29ycmVjdCcpIHtcbiAgICAgICAgdGhpcy5yZXNvbHV0aW9uTG9jayA9IHRydWU7XG4gICAgICAgIGNvbnN0IHJvdW5kID0gdGhpcy5tYXRjaFJvdW5kc1t0aGlzLnJvdW5kSW5kZXhdO1xuICAgICAgICBjb25zdCB0aW1lQm9udXMgPSBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZykgKiA1O1xuICAgICAgICBjb25zdCBjbGVhbkJvbnVzID0gdGhpcy5taXN0YWtlc1RoaXNSb3VuZCA9PT0gMCA/IDc1IDogMDtcbiAgICAgICAgY29uc3QgZWFybmVkID0gMjAwICsgdGltZUJvbnVzICsgY2xlYW5Cb251cztcblxuICAgICAgICB0aGlzLnNjb3JlICs9IGVhcm5lZDtcbiAgICAgICAgdGhpcy5hZGp1c3RDcmVkaWJpbGl0eSh0aGlzLm1pc3Rha2VzVGhpc1JvdW5kID09PSAwID8gMTIgOiA4KTtcblxuICAgICAgICBjb25zdCBhbWJlclJlY3QgPSB0aGlzLmVsQW1iZXJDYXJkLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlTaGF0dGVyKCk7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzE4LCAyNCwgMzBdKTtcblxuICAgICAgICB0aGlzLnRhYmxlVmZ4LmxhdW5jaFJlYnV0dGFsQW5kU2hhdHRlcihcbiAgICAgICAgICBvcmlnaW5YLFxuICAgICAgICAgIG9yaWdpblksXG4gICAgICAgICAgYW1iZXJSZWN0LFxuICAgICAgICAgIGArJHtlYXJuZWR9IFNIQVRURVJFRCFgLFxuICAgICAgICAgICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuZWxBbWJlckNhcmQuY2xhc3NMaXN0LmFkZCgnc2hhdHRlcmVkJyk7XG4gICAgICAgICAgICB0aGlzLmZpbmlzaFJvdW5kV2luKHJvdW5kLCBvcHQsIGVhcm5lZCk7XG4gICAgICAgICAgfVxuICAgICAgICApO1xuXG4gICAgICAgIC8vIEhpZGUgaGFuZCBkdXJpbmcgbGF1bmNoIHNvIGNsaWNrcyBkb24ndCBkb3VibGUtZmlyZVxuICAgICAgICB0aGlzLmVsUGxheWVySGFuZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgdGhpcy5lbFN0ZXBJbmRpY2F0b3IuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuZWxGZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5lbGltaW5hdGVkSWRzLmFkZChvcHQuaWQpO1xuICAgICAgICB0aGlzLm1pc3Rha2VzVGhpc1JvdW5kICs9IDE7XG4gICAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAuNSwgdGhpcy50aW1lUmVtYWluaW5nIC0gNSk7XG4gICAgICAgIHRoaXMuYWRqdXN0Q3JlZGliaWxpdHkoLTcpO1xuICAgICAgICB0aGlzLnNvdW5kLnBsYXlXcm9uZygpO1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcblxuICAgICAgICB0aGlzLnRhYmxlVmZ4LnRyaWdnZXJQZW5hbHR5UHVsc2Uob3JpZ2luWCwgb3JpZ2luWSwgJy01cyBcdTIwMjIgV0VBSyBEQVRBJyk7XG4gICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKG9wdC5mZWVkYmFjaywgJ2Vycm9yJywgMy41KTtcbiAgICAgICAgdGhpcy5yZW5kZXJIYW5kKCk7XG4gICAgICAgIGNvbnN0IHVwZGF0ZWRDYXJkID0gdGhpcy5lbFBsYXllckhhbmQuY2hpbGRyZW5baW5kZXhdIGFzIEhUTUxFbGVtZW50IHwgdW5kZWZpbmVkO1xuICAgICAgICB1cGRhdGVkQ2FyZD8uY2xhc3NMaXN0LmFkZCgnc2hha2UnKTtcbiAgICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaFJvdW5kV2luKHJvdW5kOiBEZWJhdGVSb3VuZCwgcmVidXR0YWw6IFJlYnV0dGFsT3B0aW9uLCBwb2ludHNFYXJuZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAncmVzb2x2ZWQnO1xuICAgIHRoaXMucmVzb2x1dGlvbkxvY2sgPSBmYWxzZTtcblxuICAgIHRoaXMub3V0Y29tZXMucHVzaCh7XG4gICAgICByb3VuZElkOiByb3VuZC5pZCxcbiAgICAgIHdvbjogdHJ1ZSxcbiAgICAgIHJlYXNvbjogJ3JlYnV0dGVkJyxcbiAgICAgIG1pc3Rha2VzOiB0aGlzLm1pc3Rha2VzVGhpc1JvdW5kLFxuICAgICAgcG9pbnRzRWFybmVkLFxuICAgIH0pO1xuXG4gICAgdGhpcy5lbENvbmNlc3Npb25Mb2NrZWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFJlc29sdXRpb25DYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicsICdsb3NzJyk7XG4gICAgdGhpcy5lbFJlc29sdXRpb25DYXJkLmNsYXNzTGlzdC5hZGQoJ3dpbicpO1xuXG4gICAgY29uc3QgY2xlYW5UYWcgPSB0aGlzLm1pc3Rha2VzVGhpc1JvdW5kID09PSAwID8gJyBcdTIwMjIgQ2xlYW4gU3dlZXAgKzc1JyA6ICcnO1xuICAgIHRoaXMuZWxSZXNvbHV0aW9uVGl0bGUudGV4dENvbnRlbnQgPSBgQ291bnRlcmNsYWltIE5ldXRyYWxpemVkISAoKyR7cG9pbnRzRWFybmVkfSBwdHMke2NsZWFuVGFnfSlgO1xuICAgIHRoaXMuZWxSZXNvbHV0aW9uUXVvdGUudGV4dENvbnRlbnQgPSBgXHUyMDFDJHt0aGlzLmNob3NlbkNvbmNlc3Npb24/LnRleHQgPz8gJyd9ICR7cmVidXR0YWwudGV4dH1cdTIwMURgO1xuICAgIHRoaXMuZWxSZXNvbHV0aW9uV2h5LnRleHRDb250ZW50ID0gcm91bmQuc3VjY2Vzc0V4cGxhbmF0aW9uO1xuICAgIHRoaXMuZWxCdG5OZXh0Um91bmQudGV4dENvbnRlbnQgPVxuICAgICAgdGhpcy5yb3VuZEluZGV4ICsgMSA8IHRoaXMubWF0Y2hSb3VuZHMubGVuZ3RoID8gJ05leHQgUm91bmQnIDogJ1ZpZXcgTWF0Y2ggU3VtbWFyeSc7XG5cbiAgICB0aGlzLnJlbmRlckh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyUm91bmRUaW1lb3V0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAncmVzb2x2ZWQnIHx8IHRoaXMucmVzb2x1dGlvbkxvY2spIHJldHVybjtcbiAgICB0aGlzLnBoYXNlID0gJ3Jlc29sdmVkJztcbiAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSAwO1xuXG4gICAgY29uc3Qgcm91bmQgPSB0aGlzLm1hdGNoUm91bmRzW3RoaXMucm91bmRJbmRleF07XG4gICAgdGhpcy5hZGp1c3RDcmVkaWJpbGl0eSgtMTQpO1xuICAgIHRoaXMuc291bmQucGxheUxvc2UoKTtcblxuICAgIGNvbnN0IGFtYmVyUmVjdCA9IHRoaXMuZWxBbWJlckNhcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgdGhpcy50YWJsZVZmeC50cmlnZ2VyUGVuYWx0eVB1bHNlKFxuICAgICAgYW1iZXJSZWN0LmxlZnQgKyBhbWJlclJlY3Qud2lkdGggKiAwLjUsXG4gICAgICBhbWJlclJlY3QudG9wICsgYW1iZXJSZWN0LmhlaWdodCAqIDAuNSxcbiAgICAgICdUSU1FIEVYUElSRUQnXG4gICAgKTtcblxuICAgIHRoaXMub3V0Y29tZXMucHVzaCh7XG4gICAgICByb3VuZElkOiByb3VuZC5pZCxcbiAgICAgIHdvbjogZmFsc2UsXG4gICAgICByZWFzb246ICd0aW1lb3V0JyxcbiAgICAgIG1pc3Rha2VzOiB0aGlzLm1pc3Rha2VzVGhpc1JvdW5kLFxuICAgICAgcG9pbnRzRWFybmVkOiAwLFxuICAgIH0pO1xuXG4gICAgdGhpcy5lbEFtYmVyQ2FyZC5jbGFzc0xpc3QuYWRkKCd1bmNoYWxsZW5nZWQnKTtcbiAgICB0aGlzLmVsU3RhbXBVbmNoYWxsZW5nZWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFBsYXllckhhbmQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFN0ZXBJbmRpY2F0b3IuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbENvbmNlc3Npb25Mb2NrZWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbEZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBiZXN0Q29uY2Vzc2lvbiA9IHJvdW5kLmNvbmNlc3Npb25zLmZpbmQoKGMpID0+IGMucXVhbGl0eSA9PT0gJ2NvcnJlY3QnKSE7XG4gICAgY29uc3QgYmVzdFJlYnV0dGFsID0gcm91bmQucmVidXR0YWxzLmZpbmQoKHIpID0+IHIucXVhbGl0eSA9PT0gJ2NvcnJlY3QnKSE7XG5cbiAgICB0aGlzLmVsUmVzb2x1dGlvbkNhcmQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ3dpbicpO1xuICAgIHRoaXMuZWxSZXNvbHV0aW9uQ2FyZC5jbGFzc0xpc3QuYWRkKCdsb3NzJyk7XG4gICAgdGhpcy5lbFJlc29sdXRpb25UaXRsZS50ZXh0Q29udGVudCA9ICdUaW1lIEV4cGlyZWQgXHUyMDE0IENvdW50ZXJjbGFpbSBTdG9vZCBVbmNoYWxsZW5nZWQnO1xuICAgIHRoaXMuZWxSZXNvbHV0aW9uUXVvdGUudGV4dENvbnRlbnQgPSBgV2lubmluZyBSZWJ1dHRhbDogXHUyMDFDJHtiZXN0Q29uY2Vzc2lvbi50ZXh0fSAke2Jlc3RSZWJ1dHRhbC50ZXh0fVx1MjAxRGA7XG4gICAgdGhpcy5lbFJlc29sdXRpb25XaHkudGV4dENvbnRlbnQgPVxuICAgICAgJ1doZW4gdGhlIGNsb2NrIHJ1bnMgb3V0LCB0aGUgb3Bwb25lbnRcdTIwMTlzIHBvaW50IHJlbWFpbnMgc3RhbmRpbmcuIExvY2sgYSBmYWlyIGNvbmNlc3Npb24gZmlyc3QsIHRoZW4gY291bnRlciB3aXRoIHRhcmdldGVkIGRhdGEuJztcbiAgICB0aGlzLmVsQnRuTmV4dFJvdW5kLnRleHRDb250ZW50ID1cbiAgICAgIHRoaXMucm91bmRJbmRleCArIDEgPCB0aGlzLm1hdGNoUm91bmRzLmxlbmd0aCA/ICdOZXh0IFJvdW5kJyA6ICdWaWV3IE1hdGNoIFN1bW1hcnknO1xuXG4gICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgfVxuXG4gIG5leHRSb3VuZCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAncmVzb2x2ZWQnKSByZXR1cm47XG4gICAgaWYgKHRoaXMucm91bmRJbmRleCArIDEgPCB0aGlzLm1hdGNoUm91bmRzLmxlbmd0aCkge1xuICAgICAgdGhpcy5iZWdpblJvdW5kKHRoaXMucm91bmRJbmRleCArIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZpbmlzaE1hdGNoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hNYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5lbEh1ZEJhci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmVsQXJlbmEuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbFN1bW1hcnlTY3JlZW4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCB3aW5zID0gdGhpcy5vdXRjb21lcy5maWx0ZXIoKG8pID0+IG8ud29uKS5sZW5ndGg7XG4gICAgY29uc3QgdG90YWwgPSB0aGlzLm1hdGNoUm91bmRzLmxlbmd0aDtcblxuICAgIGxldCByYW5rID0gJ0RlYmF0ZSBBcHByZW50aWNlJztcbiAgICBsZXQgaGVhZGluZyA9ICdUcmVhdHkgVGFibGUgQ2xvc2VkJztcbiAgICBsZXQgbm90ZSA9ICdLZWVwIHByYWN0aWNpbmcgZmFpciBjb25jZXNzaW9ucyBiZWZvcmUgbGF1bmNoaW5nIGV2aWRlbmNlXHUyMDE0bmV2ZXIgYXR0YWNrIHN0cmF3bWVuLic7XG5cbiAgICBpZiAod2lucyA9PT0gdG90YWwgJiYgdGhpcy5jcmVkaWJpbGl0eSA+PSA4MCkge1xuICAgICAgcmFuayA9ICdHcmFuZCBDaXZpYyBTdHJhdGVnaXN0JztcbiAgICAgIGhlYWRpbmcgPSAnRGVjaXNpdmUgRGViYXRlIFZpY3RvcnkhJztcbiAgICAgIG5vdGUgPSAnRXZlcnkgY291bnRlcmNsYWltIHNoYXR0ZXJlZCB3aXRoIHJlc3BlY3RmdWwgbnVhbmNlIGFuZCB0YXJnZXRlZCBldmlkZW5jZS4gRXhlbXBsYXJ5IGNpdmljIHBlcnN1YXNpb24hJztcbiAgICAgIHRoaXMuc291bmQucGxheVZpY3RvcnkoKTtcbiAgICB9IGVsc2UgaWYgKHdpbnMgPj0gTWF0aC5jZWlsKHRvdGFsICogMC42NikpIHtcbiAgICAgIHJhbmsgPSAnU2VuaW9yIFRyZWF0eSBFbnZveSc7XG4gICAgICBoZWFkaW5nID0gJ1RyZWF0eSBNYWpvcml0eSBTZWN1cmVkJztcbiAgICAgIG5vdGUgPSAnU3Ryb25nIGNvbW1hbmQgb2YgcmVzcGVjdGZ1bCB0cmFuc2l0aW9ucyBhbmQgdGFyZ2V0ZWQgZXhoaWJpdHMgYWNyb3NzIHRoZSB0YWJsZS4nO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VmljdG9yeSgpO1xuICAgIH0gZWxzZSBpZiAod2lucyA+PSBNYXRoLmNlaWwodG90YWwgKiAwLjUpKSB7XG4gICAgICByYW5rID0gJ0NvdW5jaWwgRGViYXRlcic7XG4gICAgICBoZWFkaW5nID0gJ0JhbGFuY2VkIERlYmF0ZSBGaW5pc2gnO1xuICAgICAgbm90ZSA9ICdZb3UgY291bnRlcmVkIGhhbGYgdGhlIGZsb29yXHUyMDE0d2F0Y2ggdGhlIHJvdW5kIGNsb2NrIGFuZCB2ZXJpZnkgZWFjaCBleGhpYml0IG1hdGNoZXMgdGhlIGNvdW50ZXJjbGFpbS4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlMb3NlKCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbFN1bW1hcnlSYW5rLnRleHRDb250ZW50ID0gcmFuaztcbiAgICB0aGlzLmVsU3VtbWFyeUhlYWRpbmcudGV4dENvbnRlbnQgPSBoZWFkaW5nO1xuICAgIHRoaXMuZWxTdW1tYXJ5Um91bmRzLnRleHRDb250ZW50ID0gYCR7d2luc30gLyAke3RvdGFsfWA7XG4gICAgdGhpcy5lbFN1bW1hcnlDcmVkaWJpbGl0eS50ZXh0Q29udGVudCA9IGAke01hdGgucm91bmQodGhpcy5jcmVkaWJpbGl0eSl9JWA7XG4gICAgdGhpcy5lbFN1bW1hcnlTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLmVsU3VtbWFyeU5vdGUudGV4dENvbnRlbnQgPSBub3RlO1xuXG4gICAgdGhpcy5zYXZlZFN0YXRzID0ge1xuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmVkU3RhdHMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgIGJlc3RSb3VuZHNXb246IE1hdGgubWF4KHRoaXMuc2F2ZWRTdGF0cy5iZXN0Um91bmRzV29uLCB3aW5zKSxcbiAgICAgIG1hdGNoZXNQbGF5ZWQ6IHRoaXMuc2F2ZWRTdGF0cy5tYXRjaGVzUGxheWVkICsgMSxcbiAgICB9O1xuICAgIHRoaXMucmVuZGVyVGl0bGVCZXN0KCk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU1RBVFNfU1RPUkFHRV9LRVksIHRoaXMuc2F2ZWRTdGF0cyk7XG4gIH1cblxuICBwcml2YXRlIGFkanVzdENyZWRpYmlsaXR5KGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNyZWRpYmlsaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB0aGlzLmNyZWRpYmlsaXR5ICsgZGVsdGEpKTtcbiAgICB0aGlzLnRhYmxlVmZ4LnNldENyZWRpYmlsaXR5KHRoaXMuY3JlZGliaWxpdHkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RmVlZGJhY2sobXNnOiBzdHJpbmcsIHRvbmU6ICdlcnJvcicgfCAnc3VjY2VzcycsIGR1cmF0aW9uU2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsRmVlZGJhY2tUb2FzdC50ZXh0Q29udGVudCA9IG1zZztcbiAgICB0aGlzLmVsRmVlZGJhY2tUb2FzdC5jbGFzc05hbWUgPSBgZmVlZGJhY2stdG9hc3QgJHt0b25lfWA7XG4gICAgdGhpcy5lbEZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gZHVyYXRpb25TZWM7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCB0b3RhbCA9IHRoaXMubWF0Y2hSb3VuZHMubGVuZ3RoIHx8IERFQkFURV9ST1VORFMubGVuZ3RoO1xuICAgIHRoaXMuZWxIdWRSb3VuZC50ZXh0Q29udGVudCA9IGAke01hdGgubWluKHRoaXMucm91bmRJbmRleCArIDEsIHRvdGFsKX0gLyAke3RvdGFsfWA7XG4gICAgdGhpcy5lbEh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc2NvcmUpO1xuXG4gICAgY29uc3QgY3JlZFJvdW5kZWQgPSBNYXRoLnJvdW5kKHRoaXMuY3JlZGliaWxpdHkpO1xuICAgIHRoaXMuZWxIdWRDcmVkUGN0LnRleHRDb250ZW50ID0gYCR7Y3JlZFJvdW5kZWR9JWA7XG4gICAgdGhpcy5lbEh1ZENyZWRGaWxsLnN0eWxlLndpZHRoID0gYCR7Y3JlZFJvdW5kZWR9JWA7XG5cbiAgICBjb25zdCBzZWMgPSBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nKTtcbiAgICB0aGlzLmVsSHVkVGltZXIudGV4dENvbnRlbnQgPSBgJHtzZWN9c2A7XG4gICAgdGhpcy5lbEh1ZFRpbWVyUGlsbC5jbGFzc0xpc3QudG9nZ2xlKCd3YXJuaW5nJywgc2VjIDw9IDEwICYmIHNlYyA+IDUpO1xuICAgIHRoaXMuZWxIdWRUaW1lclBpbGwuY2xhc3NMaXN0LnRvZ2dsZSgnY3JpdGljYWwnLCBzZWMgPD0gNSk7XG5cbiAgICAvLyBSb3VuZCBvdXRjb21lIHBpcHNcbiAgICB0aGlzLmVsSHVkUGlwcy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRvdGFsOyBpKyspIHtcbiAgICAgIGNvbnN0IHBpcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGNvbnN0IG91dGNvbWUgPSB0aGlzLm91dGNvbWVzW2ldO1xuICAgICAgaWYgKG91dGNvbWUpIHtcbiAgICAgICAgcGlwLmNsYXNzTmFtZSA9IGByb3VuZC1waXAgJHtvdXRjb21lLndvbiA/ICd3b24nIDogJ2xvc3QnfWA7XG4gICAgICB9IGVsc2UgaWYgKGkgPT09IHRoaXMucm91bmRJbmRleCkge1xuICAgICAgICBwaXAuY2xhc3NOYW1lID0gJ3JvdW5kLXBpcCBjdXJyZW50JztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHBpcC5jbGFzc05hbWUgPSAncm91bmQtcGlwJztcbiAgICAgIH1cbiAgICAgIHRoaXMuZWxIdWRQaXBzLmFwcGVuZENoaWxkKHBpcCk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuICAgIHRoaXMudGFibGVWZngudXBkYXRlKGR0KTtcblxuICAgIGlmICh0aGlzLmZlZWRiYWNrVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZlZWRiYWNrVGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID09PSAwKSB7XG4gICAgICAgIHRoaXMuZWxGZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMucGhhc2UgIT09ICdyZXNvbHZlZCcgJiYgIXRoaXMucmVzb2x1dGlvbkxvY2spIHtcbiAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGNvbnN0IHdob2xlID0gTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZyk7XG4gICAgICBpZiAod2hvbGUgIT09IHRoaXMubGFzdFdob2xlU2Vjb25kKSB7XG4gICAgICAgIHRoaXMubGFzdFdob2xlU2Vjb25kID0gd2hvbGU7XG4gICAgICAgIGlmICh3aG9sZSA+IDAgJiYgd2hvbGUgPD0gNykge1xuICAgICAgICAgIHRoaXMuc291bmQucGxheVdhcm4oKTtcbiAgICAgICAgfSBlbHNlIGlmICh3aG9sZSA+IDcgJiYgd2hvbGUgPD0gMTUpIHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlUaWNrKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5yZW5kZXJIdWQoKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJSb3VuZFRpbWVvdXQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwYXVzZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhdXNlZCA9IHRydWU7XG4gIH1cblxuICByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgfVxuXG4gIGdldFN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCB3aW5zID0gdGhpcy5vdXRjb21lcy5maWx0ZXIoKG8pID0+IG8ud29uKS5sZW5ndGg7XG4gICAgY29uc3QgbG9zc2VzID0gdGhpcy5vdXRjb21lcy5maWx0ZXIoKG8pID0+ICFvLndvbikubGVuZ3RoO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICByb3VuZEluZGV4OiB0aGlzLnJvdW5kSW5kZXgsXG4gICAgICB0b3RhbFJvdW5kczogdGhpcy5tYXRjaFJvdW5kcy5sZW5ndGggfHwgREVCQVRFX1JPVU5EUy5sZW5ndGgsXG4gICAgICByb3VuZHNXb246IHdpbnMsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGNyZWRpYmlsaXR5OiBNYXRoLnJvdW5kKHRoaXMuY3JlZGliaWxpdHkpLFxuICAgICAgdGltZVJlbWFpbmluZzogTnVtYmVyKHRoaXMudGltZVJlbWFpbmluZy50b0ZpeGVkKDIpKSxcbiAgICAgIHJvdW5kRHVyYXRpb246IFJPVU5EX0RVUkFUSU9OX1NFQ09ORFMsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgKHRoaXMubWF0Y2hSb3VuZHMubGVuZ3RoIHx8IERFQkFURV9ST1VORFMubGVuZ3RoKSAtIGxvc3NlcyksXG4gICAgICBtaXN0YWtlc1RoaXNSb3VuZDogdGhpcy5taXN0YWtlc1RoaXNSb3VuZCxcbiAgICAgIG11dGVkOiB0aGlzLnNvdW5kLmlzTXV0ZWQoKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjb25jZXNzaW9uU2VsZWN0ZWQ6IHRoaXMuY2hvc2VuQ29uY2Vzc2lvbiAhPT0gbnVsbCxcbiAgICAgICAgZm9jdXNJbmRleDogdGhpcy5mb2N1c0luZGV4LFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duQm91bmQpO1xuICB9XG59XG4iLCAiaW50ZXJmYWNlIEFtYmVyU2hhcmQge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBhbmdsZTogbnVtYmVyO1xuICB2QW5nbGU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpZGVzOiBudW1iZXI7XG4gIGh1ZTogc3RyaW5nO1xufVxuXG5pbnRlcmZhY2UgRGF0YVBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgZ2x5cGg6IHN0cmluZztcbn1cblxuaW50ZXJmYWNlIFNob2Nrd2F2ZVJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaW5lV2lkdGg6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFJlYnV0dGFsQmVhbSB7XG4gIHN0YXJ0WDogbnVtYmVyO1xuICBzdGFydFk6IG51bWJlcjtcbiAgZW5kWDogbnVtYmVyO1xuICBlbmRZOiBudW1iZXI7XG4gIHByb2dyZXNzOiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG4gIG9uSW1wYWN0PzogKCkgPT4gdm9pZDtcbiAgaW1wYWN0RmlyZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0NhbGxvdXQge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgdGV4dDogc3RyaW5nO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEFtYmllbnRNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBpc0JsdWU6IGJvb2xlYW47XG59XG5cbmNvbnN0IERBVEFfR0xZUEhTID0gWycwMScsICc5MCUnLCAnKzE4JywgJ0RBVEEnLCAnUUVEJywgJ1x1MDBBNycsICdcdTI1QzYnLCAnXHUyNUIyJ107XG5cbmV4cG9ydCBjbGFzcyBUYWJsZUNhbnZhcyB7XG4gIHByaXZhdGUgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudDtcbiAgcHJpdmF0ZSBjdHg6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRDtcbiAgcHJpdmF0ZSB2ZnhDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHZmeEN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGJnSW1hZ2U6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgd2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gIHByaXZhdGUgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHJpdmF0ZSBjcmVkaWJpbGl0eSA9IDUwO1xuICBwcml2YXRlIHNoYWtlVGltZSA9IDA7XG4gIHByaXZhdGUgc2hha2VJbnRlbnNpdHkgPSAwO1xuICBwcml2YXRlIGZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIGZsYXNoQ29sb3IgPSAnIzM4QkRGOCc7XG5cbiAgcHJpdmF0ZSBzaGFyZHM6IEFtYmVyU2hhcmRbXSA9IFtdO1xuICBwcml2YXRlIGRhdGFQYXJ0aWNsZXM6IERhdGFQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcmluZ3M6IFNob2Nrd2F2ZVJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGJlYW1zOiBSZWJ1dHRhbEJlYW1bXSA9IFtdO1xuICBwcml2YXRlIGNhbGxvdXRzOiBGbG9hdGluZ0NhbGxvdXRbXSA9IFtdO1xuICBwcml2YXRlIG1vdGVzOiBBbWJpZW50TW90ZVtdID0gW107XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemVCb3VuZDogKCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcihjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCB2ZnhDYW52YXM/OiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuY2FudmFzID0gY2FudmFzO1xuICAgIGNvbnN0IGNvbnRleHQgPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWNvbnRleHQpIHtcbiAgICAgIHRocm93IG5ldyBFcnJvcignQ291bGQgbm90IGluaXRpYWxpemUgMkQgY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy5jdHggPSBjb250ZXh0O1xuXG4gICAgdGhpcy52ZnhDYW52YXMgPSB2ZnhDYW52YXMgPz8gY2FudmFzO1xuICAgIGNvbnN0IHZmeENvbnRleHQgPSB0aGlzLnZmeENhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghdmZ4Q29udGV4dCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBWRlggY2FudmFzIGNvbnRleHQnKTtcbiAgICB9XG4gICAgdGhpcy52ZnhDdHggPSB2ZnhDb250ZXh0O1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gbmV3IEltYWdlKCk7XG4gICAgdGhpcy5iZ0ltYWdlLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1hZ2Uuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy90cmVhdHlfdGFibGUucG5nJztcblxuICAgIHRoaXMuaGFuZGxlUmVzaXplQm91bmQgPSAoKSA9PiB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZUJvdW5kKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIHRoaXMuaW5pdEFtYmllbnRNb3RlcygpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0QW1iaWVudE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM0OyBpKyspIHtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogdGhpcy5oZWlnaHQsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdnk6IC00IC0gTWF0aC5yYW5kb20oKSAqIDEwLFxuICAgICAgICByYWRpdXM6IDEuMiArIE1hdGgucmFuZG9tKCkgKiAyLjIsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIGlzQmx1ZTogaSAlIDIgPT09IDAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICByZXNpemUoKTogdm9pZCB7XG4gICAgdGhpcy53aWR0aCA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIHRoaXMuaGVpZ2h0ID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIHRoaXMuZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG4gICAgY29uc3QgcHcgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKHRoaXMud2lkdGggKiB0aGlzLmRwcikpO1xuICAgIGNvbnN0IHBoID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0aGlzLmhlaWdodCAqIHRoaXMuZHByKSk7XG4gICAgdGhpcy5jYW52YXMud2lkdGggPSBwdztcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBwaDtcbiAgICB0aGlzLmN0eC5zZXRUcmFuc2Zvcm0odGhpcy5kcHIsIDAsIDAsIHRoaXMuZHByLCAwLCAwKTtcblxuICAgIGlmICh0aGlzLnZmeENhbnZhcyAhPT0gdGhpcy5jYW52YXMpIHtcbiAgICAgIHRoaXMudmZ4Q2FudmFzLndpZHRoID0gcHc7XG4gICAgICB0aGlzLnZmeENhbnZhcy5oZWlnaHQgPSBwaDtcbiAgICAgIHRoaXMudmZ4Q3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICAgIH1cbiAgfVxuXG4gIHNldENyZWRpYmlsaXR5KHZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNyZWRpYmlsaXR5ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCB2YWx1ZSkpO1xuICB9XG5cbiAgbGF1bmNoUmVidXR0YWxBbmRTaGF0dGVyKFxuICAgIGZyb21YOiBudW1iZXIsXG4gICAgZnJvbVk6IG51bWJlcixcbiAgICB0YXJnZXRSZWN0OiBET01SZWN0LFxuICAgIGNhbGxvdXRUZXh0OiBzdHJpbmcsXG4gICAgb25JbXBhY3Q/OiAoKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGVuZFggPSB0YXJnZXRSZWN0LmxlZnQgKyB0YXJnZXRSZWN0LndpZHRoICogMC41O1xuICAgIGNvbnN0IGVuZFkgPSB0YXJnZXRSZWN0LnRvcCArIHRhcmdldFJlY3QuaGVpZ2h0ICogMC41O1xuXG4gICAgdGhpcy5iZWFtcy5wdXNoKHtcbiAgICAgIHN0YXJ0WDogZnJvbVgsXG4gICAgICBzdGFydFk6IGZyb21ZLFxuICAgICAgZW5kWCxcbiAgICAgIGVuZFksXG4gICAgICBwcm9ncmVzczogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjI0LFxuICAgICAgaW1wYWN0RmlyZWQ6IGZhbHNlLFxuICAgICAgb25JbXBhY3Q6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zcGF3bkFtYmVyU2hhdHRlcih0YXJnZXRSZWN0LCBjYWxsb3V0VGV4dCk7XG4gICAgICAgIG9uSW1wYWN0Py4oKTtcbiAgICAgIH0sXG4gICAgfSk7XG4gIH1cblxuICBzcGF3bkFtYmVyU2hhdHRlcihyZWN0OiBET01SZWN0LCBjYWxsb3V0VGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgY3ggPSByZWN0LmxlZnQgKyByZWN0LndpZHRoICogMC41O1xuICAgIGNvbnN0IGN5ID0gcmVjdC50b3AgKyByZWN0LmhlaWdodCAqIDAuNTtcblxuICAgIHRoaXMuc2hha2VUaW1lID0gMC4zNDtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gOTtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjI4O1xuICAgIHRoaXMuZmxhc2hDb2xvciA9ICcjMzhCREY4JztcblxuICAgIC8vIER1YWwgZXhwYW5kaW5nIHNob2Nrd2F2ZSByaW5nc1xuICAgIHRoaXMucmluZ3MucHVzaChcbiAgICAgIHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICByYWRpdXM6IDE4LFxuICAgICAgICBtYXhSYWRpdXM6IE1hdGgubWF4KHJlY3Qud2lkdGggKiAwLjcyLCAyNjApLFxuICAgICAgICBhbHBoYTogMC45MixcbiAgICAgICAgY29sb3I6ICcjMzhCREY4JyxcbiAgICAgICAgbGluZVdpZHRoOiA1LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICByYWRpdXM6IDgsXG4gICAgICAgIG1heFJhZGl1czogTWF0aC5tYXgocmVjdC53aWR0aCAqIDAuNTYsIDIwMCksXG4gICAgICAgIGFscGhhOiAwLjg1LFxuICAgICAgICBjb2xvcjogJyNGQkJGMjQnLFxuICAgICAgICBsaW5lV2lkdGg6IDMuNSxcbiAgICAgIH1cbiAgICApO1xuXG4gICAgLy8gMzYgZmFjZXRlZCBhbWJlciBjYXJkIHNoYXJkcyBidXJzdGluZyBmcm9tIHRoZSBjYXJkIGJvdW5kc1xuICAgIGNvbnN0IGFtYmVyUGFsZXR0ZSA9IFsnI0ZCQkYyNCcsICcjRjU5RTBCJywgJyNEOTc3MDYnLCAnI0ZERTY4QScsICcjQjQ1MzA5J107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICBjb25zdCBzeCA9IHJlY3QubGVmdCArIE1hdGgucmFuZG9tKCkgKiByZWN0LndpZHRoO1xuICAgICAgY29uc3Qgc3kgPSByZWN0LnRvcCArIE1hdGgucmFuZG9tKCkgKiByZWN0LmhlaWdodDtcbiAgICAgIGNvbnN0IGR4ID0gc3ggLSBjeDtcbiAgICAgIGNvbnN0IGR5ID0gc3kgLSBjeTtcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSkgfHwgMTtcbiAgICAgIGNvbnN0IHNwZWVkID0gMTMwICsgTWF0aC5yYW5kb20oKSAqIDM0MDtcbiAgICAgIHRoaXMuc2hhcmRzLnB1c2goe1xuICAgICAgICB4OiBzeCxcbiAgICAgICAgeTogc3ksXG4gICAgICAgIHZ4OiAoZHggLyBkaXN0KSAqIHNwZWVkICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQwLFxuICAgICAgICB2eTogKGR5IC8gZGlzdCkgKiBzcGVlZCAtIDQwICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQwLFxuICAgICAgICBzaXplOiA4ICsgTWF0aC5yYW5kb20oKSAqIDE2LFxuICAgICAgICBhbmdsZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2QW5nbGU6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDExLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC44NSArIE1hdGgucmFuZG9tKCkgKiAwLjY1LFxuICAgICAgICBzaWRlczogMyArIChpICUgMyksXG4gICAgICAgIGh1ZTogYW1iZXJQYWxldHRlW2kgJSBhbWJlclBhbGV0dGUubGVuZ3RoXSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIDcyIGdsb3dpbmcgYmx1ZS9jeWFuL2dvbGQgZGF0YSBwYXJ0aWNsZXMgZm9ybWluZyBhIGx1bWlub3VzIGJ1cnN0XG4gICAgY29uc3QgZGF0YVBhbGV0dGUgPSBbJyMzOEJERjgnLCAnIzYwQTVGQScsICcjQkFFNkZEJywgJyNGQkJGMjQnLCAnI0ZGRkZGRiddO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNzI7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGVlZCA9IDYwICsgTWF0aC5yYW5kb20oKSAqIDMxMDtcbiAgICAgIHRoaXMuZGF0YVBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3ggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiByZWN0LndpZHRoICogMC43LFxuICAgICAgICB5OiBjeSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHJlY3QuaGVpZ2h0ICogMC42NSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAyMCxcbiAgICAgICAgcmFkaXVzOiAyLjIgKyBNYXRoLnJhbmRvbSgpICogMy44LFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC45ICsgTWF0aC5yYW5kb20oKSAqIDAuOSxcbiAgICAgICAgY29sb3I6IGRhdGFQYWxldHRlW2kgJSBkYXRhUGFsZXR0ZS5sZW5ndGhdLFxuICAgICAgICBnbHlwaDogaSAlIDUgPT09IDAgPyBEQVRBX0dMWVBIU1tpICUgREFUQV9HTFlQSFMubGVuZ3RoXSA6ICcnLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHtcbiAgICAgIHg6IGN4LFxuICAgICAgeTogY3kgLSA4LFxuICAgICAgdnk6IC00NCxcbiAgICAgIHRleHQ6IGNhbGxvdXRUZXh0LFxuICAgICAgY29sb3I6ICcjQkFFNkZEJyxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAxLjM1LFxuICAgIH0pO1xuICB9XG5cbiAgdHJpZ2dlclBlbmFsdHlQdWxzZSh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuc2hha2VUaW1lID0gMC4yMjtcbiAgICB0aGlzLnNoYWtlSW50ZW5zaXR5ID0gNjtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjE2O1xuICAgIHRoaXMuZmxhc2hDb2xvciA9ICcjRUY0NDQ0JztcblxuICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJhZGl1czogMTQsXG4gICAgICBtYXhSYWRpdXM6IDE0MCxcbiAgICAgIGFscGhhOiAwLjc4LFxuICAgICAgY29sb3I6ICcjRjg3MTcxJyxcbiAgICAgIGxpbmVXaWR0aDogMyxcbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbG91dHMucHVzaCh7XG4gICAgICB4LFxuICAgICAgeTogeSAtIDEwLFxuICAgICAgdnk6IC0zOCxcbiAgICAgIHRleHQ6IGxhYmVsLFxuICAgICAgY29sb3I6ICcjRkNBNUE1JyxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAxLjAsXG4gICAgfSk7XG4gIH1cblxuICB0cmlnZ2VyQ29uY2Vzc2lvblNwYXJrKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiAxMixcbiAgICAgIG1heFJhZGl1czogMTI1LFxuICAgICAgYWxwaGE6IDAuNzUsXG4gICAgICBjb2xvcjogJyMzOEJERjgnLFxuICAgICAgbGluZVdpZHRoOiAzLFxuICAgIH0pO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxODsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyAxODtcbiAgICAgIGNvbnN0IHNwZCA9IDc1ICsgTWF0aC5yYW5kb20oKSAqIDkwO1xuICAgICAgdGhpcy5kYXRhUGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgcmFkaXVzOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gJyMzOEJERjgnIDogJyNCQUU2RkQnLFxuICAgICAgICBnbHlwaDogJycsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdDtcblxuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lID0gTWF0aC5tYXgoMCwgdGhpcy5zaGFrZVRpbWUgLSBkdCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICB0aGlzLmZsYXNoQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmZsYXNoQWxwaGEgLSBkdCAqIDAuODUpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhbWJpZW50IGhhbGwgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgbS54ICs9IG0udnggKiBkdDtcbiAgICAgIG0ueSArPSBtLnZ5ICogZHQ7XG4gICAgICBpZiAobS55IDwgLTEyKSB7XG4gICAgICAgIG0ueSA9IHRoaXMuaGVpZ2h0ICsgMTI7XG4gICAgICAgIG0ueCA9IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoO1xuICAgICAgfVxuICAgICAgaWYgKG0ueCA8IC0xMikgbS54ID0gdGhpcy53aWR0aCArIDEyO1xuICAgICAgaWYgKG0ueCA+IHRoaXMud2lkdGggKyAxMikgbS54ID0gLTEyO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByZWJ1dHRhbCBiZWFtc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJlYW1zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iZWFtc1tpXTtcbiAgICAgIGIucHJvZ3Jlc3MgKz0gZHQgLyBiLmR1cmF0aW9uO1xuICAgICAgaWYgKGIucHJvZ3Jlc3MgPj0gMSAmJiAhYi5pbXBhY3RGaXJlZCkge1xuICAgICAgICBiLmltcGFjdEZpcmVkID0gdHJ1ZTtcbiAgICAgICAgYi5vbkltcGFjdD8uKCk7XG4gICAgICB9XG4gICAgICBpZiAoYi5wcm9ncmVzcyA+PSAxLjI1KSB7XG4gICAgICAgIHRoaXMuYmVhbXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBhbWJlciBzaGFyZHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zaGFyZHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNoYXJkc1tpXTtcbiAgICAgIHMubGlmZSArPSBkdDtcbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eCAqPSBNYXRoLnBvdygwLjI0LCBkdCk7XG4gICAgICBzLnZ5ID0gcy52eSAqIE1hdGgucG93KDAuMjgsIGR0KSArIDEyMCAqIGR0O1xuICAgICAgcy5hbmdsZSArPSBzLnZBbmdsZSAqIGR0O1xuICAgICAgcy5hbHBoYSA9IE1hdGgubWF4KDAsIDEgLSBzLmxpZmUgLyBzLm1heExpZmUpO1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zaGFyZHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBnbG93aW5nIGRhdGEgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZGF0YVBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuZGF0YVBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eCAqPSBNYXRoLnBvdygwLjMyLCBkdCk7XG4gICAgICBwLnZ5ICo9IE1hdGgucG93KDAuMzIsIGR0KTtcbiAgICAgIHAuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuZGF0YVBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNob2Nrd2F2ZSByaW5nc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpbmdzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaW5nc1tpXTtcbiAgICAgIHIucmFkaXVzICs9IChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIE1hdGgubWluKDEsIGR0ICogNy41KTtcbiAgICAgIHIuYWxwaGEgLT0gZHQgKiAxLjY1O1xuICAgICAgaWYgKHIuYWxwaGEgPD0gMC4wMSkge1xuICAgICAgICB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmxvYXRpbmcgY2FsbG91dHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jYWxsb3V0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYyA9IHRoaXMuY2FsbG91dHNbaV07XG4gICAgICBjLmxpZmUgKz0gZHQ7XG4gICAgICBjLnkgKz0gYy52eSAqIGR0O1xuICAgICAgYy52eSAqPSBNYXRoLnBvdygwLjUsIGR0KTtcbiAgICAgIGlmIChjLmxpZmUgPj0gYy5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuY2FsbG91dHMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjdHguc2F2ZSgpO1xuXG4gICAgLy8gU2NyZWVuIHNoYWtlIHRyYW5zZm9ybVxuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIGNvbnN0IG1hZyA9IHRoaXMuc2hha2VJbnRlbnNpdHkgKiAodGhpcy5zaGFrZVRpbWUgLyAwLjM0KTtcbiAgICAgIGNvbnN0IHN4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMjtcbiAgICAgIGNvbnN0IHN5ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMjtcbiAgICAgIGN0eC50cmFuc2xhdGUoc3gsIHN5KTtcbiAgICB9XG5cbiAgICAvLyAxLiBUcmVhdHkgVGFibGUgQmFja2dyb3VuZCAoYXNwZWN0LWZpbGwgY292ZXIpXG4gICAgaWYgKHRoaXMuYmdSZWFkeSkge1xuICAgICAgY29uc3QgaW1nQXNwZWN0ID0gdGhpcy5iZ0ltYWdlLndpZHRoIC8gdGhpcy5iZ0ltYWdlLmhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdBc3BlY3QgPSB0aGlzLndpZHRoIC8gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHJhd1cgPSB0aGlzLndpZHRoO1xuICAgICAgbGV0IGRyYXdIID0gdGhpcy5oZWlnaHQ7XG4gICAgICBsZXQgZHJhd1ggPSAwO1xuICAgICAgbGV0IGRyYXdZID0gMDtcbiAgICAgIGlmICh2aWV3QXNwZWN0ID4gaW1nQXNwZWN0KSB7XG4gICAgICAgIGRyYXdXID0gdGhpcy53aWR0aDtcbiAgICAgICAgZHJhd0ggPSB0aGlzLndpZHRoIC8gaW1nQXNwZWN0O1xuICAgICAgICBkcmF3WSA9ICh0aGlzLmhlaWdodCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdIID0gdGhpcy5oZWlnaHQ7XG4gICAgICAgIGRyYXdXID0gdGhpcy5oZWlnaHQgKiBpbWdBc3BlY3Q7XG4gICAgICAgIGRyYXdYID0gKHRoaXMud2lkdGggLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuYmdJbWFnZSwgZHJhd1gsIGRyYXdZLCBkcmF3VywgZHJhd0gpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMwRjE3MkEnO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICB9XG5cbiAgICAvLyAyLiBTdWJ0bGUgZGlwbG9tYXRpYyBzaWRlIGF1cmFzIChhbWJlciB0b3AsIGNvYmFsdCBib3R0b20pIHJlZmxlY3RpbmcgY3JlZGliaWxpdHkgYmFsYW5jZVxuICAgIGNvbnN0IGNyZWROb3JtID0gKHRoaXMuY3JlZGliaWxpdHkgLSA1MCkgLyA1MDsgLy8gLTEuLisxXG4gICAgY29uc3QgdG9wQW1iZXJBbHBoYSA9IDAuMTYgLSBjcmVkTm9ybSAqIDAuMDc7XG4gICAgY29uc3QgYm90Qmx1ZUFscGhhID0gMC4xOCArIGNyZWROb3JtICogMC4wODtcblxuICAgIGNvbnN0IHRvcEdyYWQgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgdGhpcy5oZWlnaHQgKiAwLjQ1KTtcbiAgICB0b3BHcmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyMTcsIDExOSwgNiwgJHtNYXRoLm1heCgwLjA0LCB0b3BBbWJlckFscGhhKX0pYCk7XG4gICAgdG9wR3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjE3LCAxMTksIDYsIDApJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHRvcEdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0ICogMC40NSk7XG5cbiAgICBjb25zdCBib3RHcmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHRoaXMuaGVpZ2h0LCAwLCB0aGlzLmhlaWdodCAqIDAuNTUpO1xuICAgIGJvdEdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDM3LCA5OSwgMjM1LCAke01hdGgubWF4KDAuMDUsIGJvdEJsdWVBbHBoYSl9KWApO1xuICAgIGJvdEdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDM3LCA5OSwgMjM1LCAwKScpO1xuICAgIGN0eC5maWxsU3R5bGUgPSBib3RHcmFkO1xuICAgIGN0eC5maWxsUmVjdCgwLCB0aGlzLmhlaWdodCAqIDAuNTUsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0ICogMC40NSk7XG5cbiAgICAvLyAzLiBTb2Z0IG92ZXJoZWFkIGNpdmljIGhhbGwgdmlnbmV0dGVcbiAgICBjb25zdCB2aWcgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoXG4gICAgICB0aGlzLndpZHRoICogMC41LFxuICAgICAgdGhpcy5oZWlnaHQgKiAwLjUsXG4gICAgICBNYXRoLm1pbih0aGlzLndpZHRoLCB0aGlzLmhlaWdodCkgKiAwLjI1LFxuICAgICAgdGhpcy53aWR0aCAqIDAuNSxcbiAgICAgIHRoaXMuaGVpZ2h0ICogMC41LFxuICAgICAgTWF0aC5tYXgodGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpICogMC43MlxuICAgICk7XG4gICAgdmlnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgwLCAwLCAwLCAwKScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNSwgOSwgMTgsIDAuNTIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHZpZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuXG4gICAgLy8gNC4gQW1iaWVudCBmbG9hdGluZyBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCBwdWxzZSA9IDAuMyArIDAuMyAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSArIG0ucGhhc2UpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IG0uaXNCbHVlXG4gICAgICAgID8gYHJnYmEoNTYsIDE4OSwgMjQ4LCAke3B1bHNlICogMC41NX0pYFxuICAgICAgICA6IGByZ2JhKDI1MSwgMTkxLCAzNiwgJHtwdWxzZSAqIDAuNDV9KWA7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG0ueCwgbS55LCBtLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICB9XG5cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gRm9yZWdyb3VuZCBWRlggcGFzcyAoYWJvdmUgVUkgY2FyZHMgc28gc2hhcmRzICYgZGF0YSBwYXJ0aWNsZXMgYnVyc3Qgb3ZlciB0aGUgY2FyZClcbiAgICBjb25zdCB2Y3R4ID0gdGhpcy52ZnhDdHg7XG4gICAgaWYgKHRoaXMudmZ4Q2FudmFzICE9PSB0aGlzLmNhbnZhcykge1xuICAgICAgdmN0eC5jbGVhclJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIH1cbiAgICB2Y3R4LnNhdmUoKTtcblxuICAgIGlmICh0aGlzLnNoYWtlVGltZSA+IDApIHtcbiAgICAgIGNvbnN0IG1hZyA9IHRoaXMuc2hha2VJbnRlbnNpdHkgKiAodGhpcy5zaGFrZVRpbWUgLyAwLjM0KTtcbiAgICAgIHZjdHgudHJhbnNsYXRlKChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIG1hZyAqIDEuNCwgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogbWFnICogMS40KTtcbiAgICB9XG5cbiAgICAvLyA1LiBSZWJ1dHRhbCBsYXVuY2ggYmVhbVxuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJlYW1zKSB7XG4gICAgICBjb25zdCB0ID0gTWF0aC5taW4oMSwgYi5wcm9ncmVzcyk7XG4gICAgICBjb25zdCBjdXJYID0gYi5zdGFydFggKyAoYi5lbmRYIC0gYi5zdGFydFgpICogdDtcbiAgICAgIGNvbnN0IGN1clkgPSBiLnN0YXJ0WSArIChiLmVuZFkgLSBiLnN0YXJ0WSkgKiB0O1xuICAgICAgY29uc3QgZmFkZSA9IGIucHJvZ3Jlc3MgPiAxID8gTWF0aC5tYXgoMCwgMSAtIChiLnByb2dyZXNzIC0gMSkgLyAwLjI1KSA6IDE7XG5cbiAgICAgIHZjdHguc2F2ZSgpO1xuICAgICAgdmN0eC5nbG9iYWxBbHBoYSA9IGZhZGU7XG4gICAgICB2Y3R4LnN0cm9rZVN0eWxlID0gJyMzOEJERjgnO1xuICAgICAgdmN0eC5saW5lV2lkdGggPSA2O1xuICAgICAgdmN0eC5zaGFkb3dDb2xvciA9ICcjMzhCREY4JztcbiAgICAgIHZjdHguc2hhZG93Qmx1ciA9IDE4O1xuICAgICAgdmN0eC5iZWdpblBhdGgoKTtcbiAgICAgIHZjdHgubW92ZVRvKGIuc3RhcnRYLCBiLnN0YXJ0WSk7XG4gICAgICB2Y3R4LmxpbmVUbyhjdXJYLCBjdXJZKTtcbiAgICAgIHZjdHguc3Ryb2tlKCk7XG5cbiAgICAgIHZjdHguc3Ryb2tlU3R5bGUgPSAnI0ZGRkZGRic7XG4gICAgICB2Y3R4LmxpbmVXaWR0aCA9IDIuNTtcbiAgICAgIHZjdHguYmVnaW5QYXRoKCk7XG4gICAgICB2Y3R4Lm1vdmVUbyhiLnN0YXJ0WCwgYi5zdGFydFkpO1xuICAgICAgdmN0eC5saW5lVG8oY3VyWCwgY3VyWSk7XG4gICAgICB2Y3R4LnN0cm9rZSgpO1xuXG4gICAgICB2Y3R4LmZpbGxTdHlsZSA9ICcjRTBGMkZFJztcbiAgICAgIHZjdHguYmVnaW5QYXRoKCk7XG4gICAgICB2Y3R4LmFyYyhjdXJYLCBjdXJZLCA5LCAwLCBNYXRoLlBJICogMik7XG4gICAgICB2Y3R4LmZpbGwoKTtcbiAgICAgIHZjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDYuIFNob2Nrd2F2ZSByaW5nc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICB2Y3R4LnNhdmUoKTtcbiAgICAgIHZjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCByLmFscGhhKTtcbiAgICAgIHZjdHguc3Ryb2tlU3R5bGUgPSByLmNvbG9yO1xuICAgICAgdmN0eC5saW5lV2lkdGggPSByLmxpbmVXaWR0aDtcbiAgICAgIHZjdHguc2hhZG93Q29sb3IgPSByLmNvbG9yO1xuICAgICAgdmN0eC5zaGFkb3dCbHVyID0gMTY7XG4gICAgICB2Y3R4LmJlZ2luUGF0aCgpO1xuICAgICAgdmN0eC5hcmMoci54LCByLnksIHIucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICB2Y3R4LnN0cm9rZSgpO1xuICAgICAgdmN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gNy4gRGF0YSBwYXJ0aWNsZSBjb25zdGVsbGF0aW9uIGxpbmtzXG4gICAgaWYgKHRoaXMuZGF0YVBhcnRpY2xlcy5sZW5ndGggPiAxKSB7XG4gICAgICB2Y3R4LnNhdmUoKTtcbiAgICAgIHZjdHgubGluZVdpZHRoID0gMTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5kYXRhUGFydGljbGVzLmxlbmd0aDsgaSArPSAyKSB7XG4gICAgICAgIGNvbnN0IGEgPSB0aGlzLmRhdGFQYXJ0aWNsZXNbaV07XG4gICAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IE1hdGgubWluKHRoaXMuZGF0YVBhcnRpY2xlcy5sZW5ndGgsIGkgKyA4KTsgaisrKSB7XG4gICAgICAgICAgY29uc3QgYiA9IHRoaXMuZGF0YVBhcnRpY2xlc1tqXTtcbiAgICAgICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChhLnggLSBiLngsIGEueSAtIGIueSk7XG4gICAgICAgICAgaWYgKGQgPCA2OCkge1xuICAgICAgICAgICAgdmN0eC5zdHJva2VTdHlsZSA9IGByZ2JhKDU2LCAxODksIDI0OCwgJHtNYXRoLm1pbihhLmFscGhhLCBiLmFscGhhKSAqICgxIC0gZCAvIDY4KSAqIDAuNTV9KWA7XG4gICAgICAgICAgICB2Y3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgICAgdmN0eC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgICAgICAgdmN0eC5saW5lVG8oYi54LCBiLnkpO1xuICAgICAgICAgICAgdmN0eC5zdHJva2UoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHZjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDguIEZhY2V0ZWQgYW1iZXIgY2FyZCBzaGFyZHNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zaGFyZHMpIHtcbiAgICAgIHZjdHguc2F2ZSgpO1xuICAgICAgdmN0eC50cmFuc2xhdGUocy54LCBzLnkpO1xuICAgICAgdmN0eC5yb3RhdGUocy5hbmdsZSk7XG4gICAgICB2Y3R4Lmdsb2JhbEFscGhhID0gcy5hbHBoYTtcbiAgICAgIHZjdHguZmlsbFN0eWxlID0gcy5odWU7XG4gICAgICB2Y3R4LnN0cm9rZVN0eWxlID0gJyNGRkZCRUInO1xuICAgICAgdmN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICB2Y3R4LnNoYWRvd0NvbG9yID0gJyNGNTlFMEInO1xuICAgICAgdmN0eC5zaGFkb3dCbHVyID0gMTA7XG4gICAgICB2Y3R4LmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgayA9IDA7IGsgPCBzLnNpZGVzOyBrKyspIHtcbiAgICAgICAgY29uc3QgYSA9IChNYXRoLlBJICogMiAqIGspIC8gcy5zaWRlcztcbiAgICAgICAgY29uc3QgcmFkID0gcy5zaXplICogKGsgJSAyID09PSAwID8gMSA6IDAuNjIpO1xuICAgICAgICBjb25zdCBweCA9IE1hdGguY29zKGEpICogcmFkO1xuICAgICAgICBjb25zdCBweSA9IE1hdGguc2luKGEpICogcmFkO1xuICAgICAgICBpZiAoayA9PT0gMCkgdmN0eC5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSB2Y3R4LmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgdmN0eC5jbG9zZVBhdGgoKTtcbiAgICAgIHZjdHguZmlsbCgpO1xuICAgICAgdmN0eC5zdHJva2UoKTtcbiAgICAgIHZjdHgucmVzdG9yZSgpO1xuICAgIH1cblxuICAgIC8vIDkuIEdsb3dpbmcgZGF0YSBwYXJ0aWNsZXMgJiBtaWNyby1nbHlwaHNcbiAgICB2Y3R4LnNhdmUoKTtcbiAgICB2Y3R4LmZvbnQgPSAnNzAwIDExcHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIHZjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgdmN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5kYXRhUGFydGljbGVzKSB7XG4gICAgICB2Y3R4Lmdsb2JhbEFscGhhID0gcC5hbHBoYTtcbiAgICAgIHZjdHguZmlsbFN0eWxlID0gcC5jb2xvcjtcbiAgICAgIHZjdHguc2hhZG93Q29sb3IgPSBwLmNvbG9yO1xuICAgICAgdmN0eC5zaGFkb3dCbHVyID0gMTI7XG4gICAgICBpZiAocC5nbHlwaCkge1xuICAgICAgICB2Y3R4LmZpbGxUZXh0KHAuZ2x5cGgsIHAueCwgcC55KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHZjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgIHZjdHguYXJjKHAueCwgcC55LCBwLnJhZGl1cywgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICB2Y3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdmN0eC5yZXN0b3JlKCk7XG5cbiAgICAvLyAxMC4gSW1wYWN0IGZsYXNoXG4gICAgaWYgKHRoaXMuZmxhc2hBbHBoYSA+IDApIHtcbiAgICAgIHZjdHguc2F2ZSgpO1xuICAgICAgdmN0eC5nbG9iYWxBbHBoYSA9IHRoaXMuZmxhc2hBbHBoYTtcbiAgICAgIHZjdHguZmlsbFN0eWxlID0gdGhpcy5mbGFzaENvbG9yO1xuICAgICAgdmN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgICB2Y3R4LnJlc3RvcmUoKTtcbiAgICB9XG5cbiAgICAvLyAxMS4gRmxvYXRpbmcgc2NvcmUgLyBpbXBhY3QgY2FsbG91dHNcbiAgICB2Y3R4LnNhdmUoKTtcbiAgICB2Y3R4LmZvbnQgPSAnNzAwIDE4cHggU3BhY2VNb25vLCBtb25vc3BhY2UnO1xuICAgIHZjdHgudGV4dEFsaWduID0gJ2NlbnRlcic7XG4gICAgdmN0eC50ZXh0QmFzZWxpbmUgPSAnbWlkZGxlJztcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5jYWxsb3V0cykge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gTWF0aC5wb3coYy5saWZlIC8gYy5tYXhMaWZlLCAxLjgpKTtcbiAgICAgIHZjdHguZ2xvYmFsQWxwaGEgPSBhbHBoYTtcbiAgICAgIHZjdHguZmlsbFN0eWxlID0gJ3JnYmEoNywgMTEsIDIwLCAwLjg1KSc7XG4gICAgICB2Y3R4LmZpbGxUZXh0KGMudGV4dCwgYy54ICsgMiwgYy55ICsgMik7XG4gICAgICB2Y3R4LmZpbGxTdHlsZSA9IGMuY29sb3I7XG4gICAgICB2Y3R4LmZpbGxUZXh0KGMudGV4dCwgYy54LCBjLnkpO1xuICAgIH1cbiAgICB2Y3R4LnJlc3RvcmUoKTtcblxuICAgIHZjdHgucmVzdG9yZSgpO1xuICB9XG5cbiAgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemVCb3VuZCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBTb3VuZE1hbmFnZXIgfSBmcm9tICcuL2F1ZGlvL3NvdW5kTWFuYWdlcic7XG5pbXBvcnQgeyBEZWJhdGVFbmdpbmUgfSBmcm9tICcuL2dhbWUvZW5naW5lJztcbmltcG9ydCB7IFRhYmxlQ2FudmFzIH0gZnJvbSAnLi92ZngvdGFibGVDYW52YXMnO1xuaW1wb3J0IHsgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJsZS1jYW52YXMnKSBhcyBIVE1MQ2FudmFzRWxlbWVudCB8IG51bGw7XG4gIGlmICghY2FudmFzKSB7XG4gICAgdGhyb3cgbmV3IEVycm9yKCdNaXNzaW5nICN0YWJsZS1jYW52YXMgZWxlbWVudCcpO1xuICB9XG5cbiAgLy8gV2FpdCBicmllZmx5IGZvciBvZmZsaW5lIE9GTCBmb250cyB0byByZWdpc3RlciBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0eXBvZ3JhcGh5XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDQwMCkpLFxuICAgIF0pO1xuICB9XG5cbiAgY29uc3Qgc291bmQgPSBuZXcgU291bmRNYW5hZ2VyKCk7XG4gIHZvaWQgc291bmQuaW5pdCgpO1xuXG4gIGNvbnN0IHZmeENhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2ZngtY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuICBjb25zdCB0YWJsZVZmeCA9IG5ldyBUYWJsZUNhbnZhcyhjYW52YXMsIHZmeENhbnZhcyA/PyB1bmRlZmluZWQpO1xuICBjb25zdCBlbmdpbmUgPSBuZXcgRGViYXRlRW5naW5lKHNvdW5kLCB0YWJsZVZmeCk7XG5cbiAgLy8gVW5sb2NrIGF1ZGlvIG9uIGZpcnN0IHBvaW50ZXIgaW50ZXJhY3Rpb24gYW55d2hlcmVcbiAgY29uc3Qgb25GaXJzdEdlc3R1cmUgPSAoKSA9PiB7XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkZpcnN0R2VzdHVyZSk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3RvdWNoc3RhcnQnLCBvbkZpcnN0R2VzdHVyZSk7XG4gIH07XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uRmlyc3RHZXN0dXJlLCB7IHBhc3NpdmU6IHRydWUgfSk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0Jywgb25GaXJzdEdlc3R1cmUsIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcblxuICAvLyBGaXhlZC1zdGVwIGRldGVybWluaXN0aWMgc2ltdWxhdGlvbiAmIHJBRiByZW5kZXIgbG9vcFxuICBsZXQgbGFzdFRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcblxuICBjb25zdCBmcmFtZSA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMCwgKG5vdyAtIGxhc3RUaW1lKSAvIDEwMDApKTtcbiAgICBsYXN0VGltZSA9IG5vdztcblxuICAgIGVuZ2luZS51cGRhdGUoZHQpO1xuICAgIHRhYmxlVmZ4LnJlbmRlcigpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG4gIH07XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShmcmFtZSk7XG5cbiAgLy8gRXhwb3NlIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgZGV0ZXJtaW5pc3RpYyBwbGF5dGVzdGluZyAmIGluc3BlY3Rpb25cbiAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBlbmdpbmUuZ2V0U3RhdGUoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXAgPSAxIC8gNjA7XG4gICAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgICB3aGlsZSAocmVtYWluaW5nID4gMCkge1xuICAgICAgICBjb25zdCBkdCA9IE1hdGgubWluKHN0ZXAsIHJlbWFpbmluZyk7XG4gICAgICAgIGVuZ2luZS51cGRhdGUoZHQpO1xuICAgICAgICByZW1haW5pbmcgLT0gZHQ7XG4gICAgICB9XG4gICAgICB0YWJsZVZmeC5yZW5kZXIoKTtcbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZW5naW5lLnBhdXNlKCk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBlbmdpbmUucmVzdW1lKCk7XG4gICAgfSxcbiAgICBzdGFydE1hdGNoKCkge1xuICAgICAgZW5naW5lLnN0YXJ0TWF0Y2goKTtcbiAgICB9LFxuICAgIHNlbGVjdE9wdGlvbihpbmRleDogbnVtYmVyKSB7XG4gICAgICBlbmdpbmUuc2VsZWN0T3B0aW9uKGluZGV4KTtcbiAgICB9LFxuICAgIG5leHRSb3VuZCgpIHtcbiAgICAgIGVuZ2luZS5uZXh0Um91bmQoKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixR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QUFRLElBQUksYUFBYTtBQUMvQixTQUFLLE1BQU0sS0FBSztBQUVoQixVQUFNLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFDdEQsVUFBTSxXQUFXLElBQUksWUFBWSxRQUFRLGFBQWEsTUFBUztBQUMvRCxVQUFNLFNBQVMsSUFBSSxhQUFhLE9BQU8sUUFBUTtBQUcvQyxVQUFNLGlCQUFpQixNQUFNO0FBQzNCLFlBQU0sa0JBQWtCO0FBQ3hCLGFBQU8sb0JBQW9CLGVBQWUsY0FBYztBQUN4RCxhQUFPLG9CQUFvQixjQUFjLGNBQWM7QUFBQSxJQUN6RDtBQUNBLFdBQU8saUJBQWlCLGVBQWUsZ0JBQWdCLEVBQUUsU0FBUyxLQUFLLENBQUM7QUFDeEUsV0FBTyxpQkFBaUIsY0FBYyxnQkFBZ0IsRUFBRSxTQUFTLEtBQUssQ0FBQztBQUd2RSxRQUFJLFdBQVcsWUFBWSxJQUFJO0FBRS9CLFVBQU0sUUFBUSxDQUFDLFFBQWdCO0FBQzdCLFlBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxLQUFLLElBQUksSUFBSSxNQUFNLFlBQVksR0FBSSxDQUFDO0FBQzlELGlCQUFXO0FBRVgsYUFBTyxPQUFPLEVBQUU7QUFDaEIsZUFBUyxPQUFPO0FBQ2hCLDRCQUFzQixLQUFLO0FBQUEsSUFDN0I7QUFDQSwwQkFBc0IsS0FBSztBQUczQixVQUFNLFNBQXFCO0FBQUEsTUFDekIsSUFBSSxRQUFRO0FBQ1YsZUFBTyxPQUFPLFNBQVM7QUFBQSxNQUN6QjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLE9BQU8sSUFBSTtBQUNqQixZQUFJLFlBQVksS0FBSyxJQUFJLEdBQUcsT0FBTztBQUNuQyxlQUFPLFlBQVksR0FBRztBQUNwQixnQkFBTSxLQUFLLEtBQUssSUFBSSxNQUFNLFNBQVM7QUFDbkMsaUJBQU8sT0FBTyxFQUFFO0FBQ2hCLHVCQUFhO0FBQUEsUUFDZjtBQUNBLGlCQUFTLE9BQU87QUFBQSxNQUNsQjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGVBQU8sTUFBTTtBQUFBLE1BQ2Y7QUFBQSxNQUNBLFNBQVM7QUFDUCxlQUFPLE9BQU87QUFBQSxNQUNoQjtBQUFBLE1BQ0EsYUFBYTtBQUNYLGVBQU8sV0FBVztBQUFBLE1BQ3BCO0FBQUEsTUFDQSxhQUFhLE9BQWU7QUFDMUIsZUFBTyxhQUFhLEtBQUs7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsWUFBWTtBQUNWLGVBQU8sVUFBVTtBQUFBLE1BQ25CO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogW10KfQo=
