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
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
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
  var StudioAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "tone_tuner_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/studio_bgm.mp3",
        select: "assets/audio/sfx_select.wav",
        dial_0: "assets/audio/sfx_dial_0.wav",
        dial_1: "assets/audio/sfx_dial_1.wav",
        dial_2: "assets/audio/sfx_dial_2.wav",
        lock: "assets/audio/sfx_lock.wav",
        clash: "assets/audio/sfx_clash.wav",
        pulse: "assets/audio/sfx_pulse.wav",
        slang_shift: "assets/audio/sfx_slang_shift.wav",
        publish: "assets/audio/sfx_publish.wav",
        unlock: "assets/audio/sfx_unlock.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 400 });
      }
    }
    playSelect() {
      this.manager.playSfx("select", { volume: 0.65, jitter: 0.04 });
    }
    playDial(tier) {
      this.manager.playSfx(`dial_${tier}`, { volume: 0.72, jitter: 0.02 });
    }
    playLock() {
      this.manager.playSfx("lock", { volume: 0.7 });
    }
    playClash() {
      this.manager.playSfx("clash", { volume: 0.68 });
    }
    playPulse() {
      this.manager.playSfx("pulse", { volume: 0.62 });
    }
    playSlangShift() {
      this.manager.playSfx("slang_shift", { volume: 0.82 });
    }
    playPublish() {
      this.manager.playSfx("publish", { volume: 0.84 });
    }
    playUnlock() {
      this.manager.playSfx("unlock", { volume: 0.88 });
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/content.ts
  var TIER_NAMES = {
    0: "INFORMAL",
    1: "NEUTRAL",
    2: "FORMAL"
  };
  var CHANNELS = [
    {
      id: "chat",
      title: "Friendly Group Chat",
      shortTitle: "Group Chat",
      audience: "Classmates & friends",
      targetRegister: 0,
      icon: "assets/sprites/channel_chat.png",
      unlockRep: 0,
      toneGuide: "Warm, relaxed, and conversational\u2014avoid stiff legal or academic jargon."
    },
    {
      id: "newsletter",
      title: "School Newsletter",
      shortTitle: "Newsletter",
      audience: "Students, families & staff",
      targetRegister: 1,
      icon: "assets/sprites/channel_newsletter.png",
      unlockRep: 0,
      toneGuide: "Clear, upbeat, and polished\u2014skip heavy slang and overly robotic phrasing."
    },
    {
      id: "grant",
      title: "Formal Grant Proposal",
      shortTitle: "Grant Proposal",
      audience: "City foundation board",
      targetRegister: 2,
      icon: "assets/sprites/channel_grant.png",
      unlockRep: 120,
      toneGuide: "Objective, precise, and professional\u2014remove casual idioms and slang."
    }
  ];
  var CHANNEL_MAP = {
    chat: CHANNELS[0],
    newsletter: CHANNELS[1],
    grant: CHANNELS[2]
  };
  var DRAFTS = [
    // ===================== TOPIC 1: COMMUNITY GARDEN =====================
    {
      id: "garden_chat",
      topic: "Community Garden Launch",
      channelId: "chat",
      segments: [
        "Hey everyone! ",
        { slotId: "g1" },
        " our new weekend garden club by the south fence. Bring old sneakers because we are going to ",
        { slotId: "g2" },
        " and plant rows of herbs and tomatoes. ",
        { slotId: "g3" },
        " if you want to claim a raised bed with us!"
      ],
      slots: [
        {
          id: "g1",
          options: ["Come check out", "You are invited to visit", "We hereby invite attendance at"],
          initialTier: 2,
          clashReasons: [
            "Friendly and inviting\u2014matches a group chat!",
            "A bit polished for friends, more like a bulletin.",
            "Way too stiff and legalistic for a friendly group chat!"
          ]
        },
        {
          id: "g2",
          options: ["get our hands dirty", "begin preparing the soil", "commence horticultural excavation"],
          initialTier: 2,
          clashReasons: [
            "Fun, everyday phrasing that fits a group chat!",
            "Clear and balanced, suited to a newsletter.",
            "Overly technical jargon breaks the casual chat vibe."
          ]
        },
        {
          id: "g3",
          options: ["Drop a message here", "Please contact the coordinator", "Kindly submit formal correspondence"],
          initialTier: 1,
          clashReasons: [
            "Super natural for messaging friends!",
            "Reads more like a school announcement than a chat.",
            "Sounds like an official board memo, not a friend chat."
          ]
        }
      ],
      slangShift: {
        headline: "Principal joined the chat!",
        detail: "Audience shifted: tune the whole draft to NEUTRAL so everyone feels welcome.",
        kind: "channel_shift",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    {
      id: "garden_newsletter",
      topic: "Community Garden Launch",
      channelId: "newsletter",
      segments: [
        "This Saturday, families and students are welcome to ",
        { slotId: "gn1" },
        " our new courtyard garden. Volunteers will ",
        { slotId: "gn2" },
        " fresh vegetable beds and native pollinator flowers. ",
        { slotId: "gn3" },
        " at the main office table to sign up for a shift."
      ],
      slots: [
        {
          id: "gn1",
          options: ["hang out at", "join us in launching", "participate in the inauguration of"],
          initialTier: 0,
          clashReasons: [
            "Too casual for a school-wide family newsletter.",
            "Warm and clear\u2014right on target for a newsletter!",
            "Too ceremonious and stiff for a school bulletin."
          ]
        },
        {
          id: "gn2",
          options: ["totally crush building", "help build and plant", "execute the agricultural assembly of"],
          initialTier: 0,
          clashReasons: [
            "Heavy slang clashes with a school newsletter.",
            "Balanced, approachable, and clear!",
            "Overly dense jargon for families reading a newsletter."
          ]
        },
        {
          id: "gn3",
          options: ["Swing by whenever", "Please stop by", "Attendees are mandated to report"],
          initialTier: 2,
          clashReasons: [
            "A bit too loose for an official school schedule.",
            "Polite and clear\u2014great newsletter register!",
            "Sounds like a strict legal order instead of a welcome."
          ]
        }
      ],
      slangShift: {
        headline: "Student Spotlight Edition!",
        detail: "The editors want a relaxed vibe for Slot 1\u2014tune the \u26A1 flagged phrase to INFORMAL!",
        kind: "slot_shift",
        affectedSlotId: "gn1",
        newTargetTier: 0,
        triggerAfterTunes: 2
      }
    },
    {
      id: "garden_grant",
      topic: "Community Garden Launch",
      channelId: "grant",
      segments: [
        "Our youth collective ",
        { slotId: "gg1" },
        " funding to establish a neighborhood learning garden. The initiative will ",
        { slotId: "gg2" },
        " hands-on environmental science for 240 middle school students. ",
        { slotId: "gg3" },
        " outlines our projected budget for lumber, soil, and irrigation."
      ],
      slots: [
        {
          id: "gg1",
          options: ["is hoping to score", "is applying for", "respectfully requests"],
          initialTier: 0,
          clashReasons: [
            'Casual slang ("score") undermines a grant proposal!',
            "Clear, though a formal proposal calls for elevated phrasing.",
            "Polished, respectful, and ideal for a grant board!"
          ]
        },
        {
          id: "gg2",
          options: ["hook kids up with", "provide students with", "expand equitable access to"],
          initialTier: 0,
          clashReasons: [
            "Far too informal for foundation reviewers.",
            "Solid neutral tone, but Formal makes a stronger grant case.",
            "Precise, objective, and persuasive for a formal grant!"
          ]
        },
        {
          id: "gg3",
          options: ["The sheet down below", "The attached chart", "Appendix A below"],
          initialTier: 1,
          clashReasons: [
            "Way too chatty for an official funding document.",
            "Clear for a newsletter, slightly casual for a grant.",
            "Standard formal documentation reference!"
          ]
        }
      ],
      slangShift: {
        headline: "Plain-Language Grant Review!",
        detail: "Reviewers asked for clearer tone on Slot 2\u2014set the \u26A1 flagged phrase to NEUTRAL!",
        kind: "slot_shift",
        affectedSlotId: "gg2",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    // ===================== TOPIC 2: ROBOTICS SHOWCASE =====================
    {
      id: "robotics_chat",
      topic: "Robotics Showcase Night",
      channelId: "chat",
      segments: [
        "Yo team! Our rover finally ",
        { slotId: "r1" },
        " on the obstacle course today. Come to the gym at 6 PM to ",
        { slotId: "r2" },
        " before the judges walk around. ",
        { slotId: "r3" },
        "\u2014there will be free pizza after!"
      ],
      slots: [
        {
          id: "r1",
          options: ["nailed every turn", "completed the trial smoothly", "demonstrated optimal autonomous navigation"],
          initialTier: 2,
          clashReasons: [
            "Energetic and natural for a team group chat!",
            "A bit report-like for friends celebrating.",
            "Way too robotic and stiff for a casual team chat!"
          ]
        },
        {
          id: "r2",
          options: ["cheer us on", "support the robotics club", "observe our engineering demonstration"],
          initialTier: 2,
          clashReasons: [
            "Warm and casual\u2014fits right into a group chat!",
            "Good for a school flyer, slightly stiff for friends.",
            "Sounds like a formal conference invitation."
          ]
        },
        {
          id: "r3",
          options: ["Seriously, don\u2019t miss it", "We hope to see you there", "Your punctual attendance is strongly advised"],
          initialTier: 1,
          clashReasons: [
            "Friendly hype that matches a group chat!",
            "Polite newsletter sign-off, a bit formal for friends.",
            "Sounds like a strict mandate, not an invite to pizza!"
          ]
        }
      ],
      slangShift: {
        headline: "Mentors added to the chat!",
        detail: "Keep Slot 3 welcoming for adult mentors\u2014dial the \u26A1 flagged phrase to NEUTRAL!",
        kind: "slot_shift",
        affectedSlotId: "r3",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    {
      id: "robotics_newsletter",
      topic: "Robotics Showcase Night",
      channelId: "newsletter",
      segments: [
        "Our middle school robotics team is proud to ",
        { slotId: "rn1" },
        " its spring showcase this Thursday at 6:00 PM. Guests will see student-built bots ",
        { slotId: "rn2" },
        " timed maze challenges in the gymnasium. ",
        { slotId: "rn3" },
        " is free for all students and families."
      ],
      slots: [
        {
          id: "rn1",
          options: ["flex their wild builds at", "present their latest projects at", "convene a formal symposium featuring"],
          initialTier: 0,
          clashReasons: [
            'Slang ("flex their wild builds") clashes with a school newsletter.',
            "Clear, proud, and balanced\u2014perfect newsletter tone!",
            "Way too academic and stiff for a school family update."
          ]
        },
        {
          id: "rn2",
          options: ["zoom through", "navigate", "execute algorithmic traversal of"],
          initialTier: 2,
          clashReasons: [
            "A little too playful/casual for an official bulletin.",
            "Crisp, clear, and accessible for all readers!",
            "Dense technical jargon breaks newsletter readability."
          ]
        },
        {
          id: "rn3",
          options: ["Getting in", "Admission", "Remuneration for entry"],
          initialTier: 0,
          clashReasons: [
            "Too conversational for a school announcement.",
            "Clean, standard newsletter phrasing!",
            "Unnecessarily complex legalistic wording."
          ]
        }
      ],
      slangShift: {
        headline: "Press Release Upgrade!",
        detail: "Local paper picked up the story\u2014tune the whole draft to FORMAL!",
        kind: "channel_shift",
        newTargetTier: 2,
        triggerAfterTunes: 2
      }
    },
    {
      id: "robotics_grant",
      topic: "Robotics Showcase Night",
      channelId: "grant",
      segments: [
        "This proposal seeks equipment funding to ",
        { slotId: "rg1" },
        " our after-school robotics curriculum. With upgraded sensors, students can ",
        { slotId: "rg2" },
        " real-world automation problems collaboratively. ",
        { slotId: "rg3" },
        ", 92% of past participants enrolled in advanced STEM courses."
      ],
      slots: [
        {
          id: "rg1",
          options: ["level up", "improve and grow", "modernize and expand"],
          initialTier: 0,
          clashReasons: [
            'Gaming slang ("level up") clashes in a formal grant.',
            "Clear, though Formal carries stronger professional weight.",
            "Precise, authoritative grant language!"
          ]
        },
        {
          id: "rg2",
          options: ["mess around with", "work together on", "design and test solutions for"],
          initialTier: 0,
          clashReasons: [
            "Too casual\u2014makes the program sound unfocused.",
            "Good neutral wording, but Formal is more rigorous.",
            "Specific and professional\u2014ideal for grant reviewers!"
          ]
        },
        {
          id: "rg3",
          options: ["No cap, check this out", "As a helpful note", "According to longitudinal data"],
          initialTier: 0,
          clashReasons: [
            "Internet slang completely breaks formal proposal tone!",
            "Polite, but too conversational for citing evidence.",
            "Credible, objective formal phrasing!"
          ]
        }
      ],
      slangShift: {
        headline: "Community Board Q&A!",
        detail: "Keep Slot 1 approachable\u2014shift the \u26A1 flagged phrase to NEUTRAL!",
        kind: "slot_shift",
        affectedSlotId: "rg1",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    // ===================== TOPIC 3: LIBRARY MEDIA LAB =====================
    {
      id: "library_chat",
      topic: "Library Media Lab",
      channelId: "chat",
      segments: [
        "Heads up! The library is ",
        { slotId: "l1" },
        " with cozy booths and brand-new editing tablets. You can ",
        { slotId: "l2" },
        " after school starting Monday. ",
        { slotId: "l3" },
        " if you want to reserve a booth with me!"
      ],
      slots: [
        {
          id: "l1",
          options: ["getting a huge glow-up", "receiving a major remodel", "undergoing comprehensive architectural modernization"],
          initialTier: 2,
          clashReasons: [
            "Fun, lively phrasing made for a student group chat!",
            "Clean and clear, feels more like a school newsletter.",
            "Way too stiff and wordy for texting friends!"
          ]
        },
        {
          id: "l2",
          options: ["try out the new gear", "use the updated equipment", "utilize the newly procured digital apparatus"],
          initialTier: 2,
          clashReasons: [
            "Relaxed and natural for a group chat!",
            "Balanced newsletter wording.",
            "Robotic jargon clashes with a friendly chat!"
          ]
        },
        {
          id: "l3",
          options: ["Text me back", "Please let me know", "Transmit your confirmation promptly"],
          initialTier: 1,
          clashReasons: [
            "Casual and direct\u2014perfect for a chat!",
            "A touch formal for close classmates.",
            "Reads like a corporate directive, not a friend!"
          ]
        }
      ],
      slangShift: {
        headline: "Librarian joined the thread!",
        detail: "Audience shifted: keep the whole message NEUTRAL and clear.",
        kind: "channel_shift",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    {
      id: "library_newsletter",
      topic: "Library Media Lab",
      channelId: "newsletter",
      segments: [
        "Beginning Monday, students can explore our ",
        { slotId: "ln1" },
        " Library Media Lab. The updated space features quiet study booths and ",
        { slotId: "ln2" },
        " for video and audio projects. ",
        { slotId: "ln3" },
        " a brief orientation before checking out tablets."
      ],
      slots: [
        {
          id: "ln1",
          options: ["super sick", "newly renovated", "extensively refurbished"],
          initialTier: 0,
          clashReasons: [
            'Slang ("super sick") breaks school newsletter tone!',
            "Crisp, upbeat, and clear for families and students!",
            "Slightly stiff for an everyday school bulletin."
          ]
        },
        {
          id: "ln2",
          options: ["awesome creative toys", "modern digital tools", "specialized multimedia instrumentation"],
          initialTier: 2,
          clashReasons: [
            "Too casual\u2014makes school equipment sound like games.",
            "Clear and accessible\u2014ideal newsletter tone!",
            "Overly technical phrasing for a family newsletter."
          ]
        },
        {
          id: "ln3",
          options: ["Just breeze through", "Students will complete", "Patrons are obligated to fulfill"],
          initialTier: 0,
          clashReasons: [
            "Too breezy for a library policy reminder.",
            "Clear, polite, and balanced!",
            "Sounds overly harsh and bureaucratic."
          ]
        }
      ],
      slangShift: {
        headline: "Casual Student Takeover!",
        detail: "Keep Slot 1 playful for the student column\u2014dial the \u26A1 phrase to INFORMAL!",
        kind: "slot_shift",
        affectedSlotId: "ln1",
        newTargetTier: 0,
        triggerAfterTunes: 2
      }
    },
    {
      id: "library_grant",
      topic: "Library Media Lab",
      channelId: "grant",
      segments: [
        "Renovating the school media center will ",
        { slotId: "lg1" },
        " digital literacy across grades six through eight. ",
        { slotId: "lg2" },
        ", students will collaborate on documentary and research projects. ",
        { slotId: "lg3" },
        " the committee\u2019s consideration of this capital request."
      ],
      slots: [
        {
          id: "lg1",
          options: ["totally boost", "strengthen", "significantly advance"],
          initialTier: 0,
          clashReasons: [
            'Casual filler ("totally") weakens a formal grant!',
            "Clear, though Formal carries stronger impact.",
            "Strong, precise formal language!"
          ]
        },
        {
          id: "lg2",
          options: ["Plus, on top of that", "In addition", "Furthermore"],
          initialTier: 0,
          clashReasons: [
            "Conversational transition clashes in a proposal.",
            "Clean neutral transition; Formal is even sharper.",
            "Classic formal transition for professional writing!"
          ]
        },
        {
          id: "lg3",
          options: ["Big thanks for", "We appreciate", "We respectfully appreciate"],
          initialTier: 0,
          clashReasons: [
            "Way too informal for addressing a foundation board!",
            "Polite, yet a formal closing fits a grant best.",
            "Courteous, formal closing for a grant proposal!"
          ]
        }
      ],
      slangShift: {
        headline: "Brief Executive Summary!",
        detail: "Board wants simpler wording on Slot 2\u2014tune the \u26A1 phrase to NEUTRAL!",
        kind: "slot_shift",
        affectedSlotId: "lg2",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    // ===================== TOPIC 4: SOLAR BIKE-RACK INITIATIVE =====================
    {
      id: "solar_chat",
      topic: "Solar Bike-Rack Initiative",
      channelId: "chat",
      segments: [
        "Good news, bikers! Our school is ",
        { slotId: "s1" },
        " covered racks with solar lights right by the north gate. No more ",
        { slotId: "s2" },
        " when practice ends late! ",
        { slotId: "s3" },
        " if you ride to school next week."
      ],
      slots: [
        {
          id: "s1",
          options: ["putting in", "installing", "commissioning the deployment of"],
          initialTier: 2,
          clashReasons: [
            "Everyday and breezy\u2014great for a group chat!",
            "Clear and neutral, more like a bulletin.",
            "Way too bureaucratic for a student chat!"
          ]
        },
        {
          id: "s2",
          options: ["fumbling in the dark", "struggling with low visibility", "navigating unilluminated bicycle storage"],
          initialTier: 2,
          clashReasons: [
            "Relatable and casual\u2014perfect for friends!",
            "Polished newsletter phrasing.",
            "Comically stiff for a quick group chat!"
          ]
        },
        {
          id: "s3",
          options: ["Give them a spin", "Be sure to use them", "Please utilize the designated racks"],
          initialTier: 1,
          clashReasons: [
            "Playful bike pun fits a friendly chat!",
            "Polite newsletter reminder.",
            "Sounds like a parking enforcement sign!"
          ]
        }
      ],
      slangShift: {
        headline: "Bike Safety Advisor joined!",
        detail: "Switch the \u26A1 flagged Slot 3 to NEUTRAL for clear safety guidance!",
        kind: "slot_shift",
        affectedSlotId: "s3",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    {
      id: "solar_newsletter",
      topic: "Solar Bike-Rack Initiative",
      channelId: "newsletter",
      segments: [
        "To encourage safe, eco-friendly commuting, the campus has ",
        { slotId: "sn1" },
        " a solar-lit bicycle shelter near the north entrance. The motion-activated LEDs ",
        { slotId: "sn2" },
        " afternoon pickups during darker winter months. ",
        { slotId: "sn3" },
        " to lock bicycles securely each morning."
      ],
      slots: [
        {
          id: "sn1",
          options: ["hooked up", "added", "implemented"],
          initialTier: 0,
          clashReasons: [
            "Too slangy for a school-wide newsletter.",
            "Clear, warm, and natural for families!",
            "Slightly stiff compared to everyday bulletin prose."
          ]
        },
        {
          id: "sn2",
          options: ["make things way brighter for", "improve visibility for", "optimize nocturnal illumination during"],
          initialTier: 0,
          clashReasons: [
            'Casual phrasing ("way brighter") feels too chatty.',
            "Crisp, clear, and informative\u2014great newsletter register!",
            "Overly technical jargon for parents and students."
          ]
        },
        {
          id: "sn3",
          options: ["Don\u2019t forget", "Please remind students", "Guardians must instruct pupils"],
          initialTier: 2,
          clashReasons: [
            "A bit informal for a family safety note.",
            "Courteous and balanced newsletter tone!",
            'Stiff and outdated ("pupils") for a modern school newsletter.'
          ]
        }
      ],
      slangShift: {
        headline: "City Council Feature!",
        detail: "The city wants to reprint this\u2014tune the whole draft to FORMAL!",
        kind: "channel_shift",
        newTargetTier: 2,
        triggerAfterTunes: 2
      }
    },
    {
      id: "solar_grant",
      topic: "Solar Bike-Rack Initiative",
      channelId: "grant",
      segments: [
        "Installing a solar-powered bicycle canopy will ",
        { slotId: "sg1" },
        " student safety and clean transit goals. Clean energy panels ",
        { slotId: "sg2" },
        " ongoing electricity costs while demonstrating renewable design. ",
        { slotId: "sg3" },
        ", we project a 35% increase in daily student ridership."
      ],
      slots: [
        {
          id: "sg1",
          options: ["be a huge win for", "support both", "simultaneously advance"],
          initialTier: 0,
          clashReasons: [
            'Too casual ("huge win") for a formal grant proposal.',
            "Clear neutral tone, though Formal is stronger.",
            "Polished, concise formal language!"
          ]
        },
        {
          id: "sg2",
          options: ["wipe out", "reduce", "eliminate"],
          initialTier: 0,
          clashReasons: [
            'Informal idiom ("wipe out") clashes in a budget section.',
            "Clear neutral verb; Formal is more exact here.",
            "Crisp, objective formal verb!"
          ]
        },
        {
          id: "sg3",
          options: ["Honestly, we bet", "Based on our survey", "Based on baseline commuter metrics"],
          initialTier: 0,
          clashReasons: [
            "Casual guesswork breaks grant credibility!",
            "Good newsletter phrasing, less formal than a grant.",
            "Data-driven, professional grant phrasing!"
          ]
        }
      ],
      slangShift: {
        headline: "Accessible Summary Request!",
        detail: "Dial the \u26A1 flagged Slot 3 to NEUTRAL for public town-hall slides!",
        kind: "slot_shift",
        affectedSlotId: "sg3",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    // ===================== TOPIC 5: NEIGHBORHOOD MURAL =====================
    {
      id: "mural_chat",
      topic: "Neighborhood Mural Project",
      channelId: "chat",
      segments: [
        "Paint crew! We are ",
        { slotId: "m1" },
        " the giant river mural on Elm Street this Sunday. Wear an old hoodie unless you want ",
        { slotId: "m2" },
        " all over your favorite sleeves. ",
        { slotId: "m3" },
        " if you can bring extra rollers!"
      ],
      slots: [
        {
          id: "m1",
          options: ["kicking off", "beginning work on", "initiating the artistic execution of"],
          initialTier: 2,
          clashReasons: [
            "Upbeat and casual\u2014matches a crew group chat!",
            "Polished newsletter style.",
            "Way too formal for texting friends!"
          ]
        },
        {
          id: "m2",
          options: ["bright blue splatters", "accidental paint marks", "permanent pigment contamination"],
          initialTier: 2,
          clashReasons: [
            "Fun, vivid, and conversational!",
            "Clear neutral warning.",
            "Sounds like a hazmat lab report!"
          ]
        },
        {
          id: "m3",
          options: ["Shout out here", "Please reply below", "Submit an inventory declaration"],
          initialTier: 2,
          clashReasons: [
            "Friendly and natural for a group chat!",
            "Balanced, slightly formal for friends.",
            "Far too rigid for borrowing paint rollers!"
          ]
        }
      ],
      slangShift: {
        headline: "Community Sponsor joined!",
        detail: "Keep the whole thread NEUTRAL so local sponsors can follow along.",
        kind: "channel_shift",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    },
    {
      id: "mural_newsletter",
      topic: "Neighborhood Mural Project",
      channelId: "newsletter",
      segments: [
        "Art club students have partnered with local artists to ",
        { slotId: "mn1" },
        " a colorful river mural along Elm Street. Families are invited to ",
        { slotId: "mn2" },
        " during Sunday\u2019s community paint day. ",
        { slotId: "mn3" },
        " will be supplied on site by our generous neighborhood sponsors."
      ],
      slots: [
        {
          id: "mn1",
          options: ["whip up", "design and paint", "conceptualize and render"],
          initialTier: 0,
          clashReasons: [
            'Too breezy ("whip up") for a school newsletter.',
            "Clear, warm, and descriptive!",
            "Overly formal art-critique jargon."
          ]
        },
        {
          id: "mn2",
          options: ["grab a brush and vibe", "help paint a section", "contribute manual brushwork"],
          initialTier: 0,
          clashReasons: [
            'Slang ("vibe") clashes in a family newsletter.',
            "Welcoming and crystal clear!",
            "Stiff and robotic for a family art day."
          ]
        },
        {
          id: "mn3",
          options: ["All the paint stuff", "All brushes and supplies", "All requisite artistic commodities"],
          initialTier: 2,
          clashReasons: [
            'Vague and too informal ("stuff").',
            "Exact, friendly, and clear!",
            "Unnecessarily pompous wording."
          ]
        }
      ],
      slangShift: {
        headline: "Arts Council Press Brief!",
        detail: "Dial the \u26A1 flagged Slot 1 to FORMAL for the arts council feature!",
        kind: "slot_shift",
        affectedSlotId: "mn1",
        newTargetTier: 2,
        triggerAfterTunes: 2
      }
    },
    {
      id: "mural_grant",
      topic: "Neighborhood Mural Project",
      channelId: "grant",
      segments: [
        "Public art projects ",
        { slotId: "mg1" },
        " civic pride and strengthen neighborhood identity. Our student-led mural will ",
        { slotId: "mg2" },
        " a blank concrete wall into an educational watershed landmark. ",
        { slotId: "mg3" },
        " confirms full property-owner approval and weatherproof coatings."
      ],
      slots: [
        {
          id: "mg1",
          options: ["totally fire up", "build", "cultivate"],
          initialTier: 0,
          clashReasons: [
            'Too casual ("totally fire up") for a formal proposal.',
            "Clear neutral word, though Formal is more elevated.",
            "Refined, formal vocabulary!"
          ]
        },
        {
          id: "mg2",
          options: ["flip", "turn", "transform"],
          initialTier: 0,
          clashReasons: [
            'Slangy verb ("flip") clashes in a grant proposal.',
            "Good neutral verb; Formal feels stronger.",
            "Strong, polished formal verb!"
          ]
        },
        {
          id: "mg3",
          options: ["The paperwork we stuck in", "The attached letter", "The enclosed documentation"],
          initialTier: 0,
          clashReasons: [
            "Way too sloppy for a formal grant package!",
            "Clear for an email, a bit light for a grant.",
            "Exact formal grant terminology!"
          ]
        }
      ],
      slangShift: {
        headline: "Friendly Donor Pitch!",
        detail: "Keep Slot 2 warm and clear\u2014shift the \u26A1 phrase to NEUTRAL!",
        kind: "slot_shift",
        affectedSlotId: "mg2",
        newTargetTier: 1,
        triggerAfterTunes: 2
      }
    }
  ];
  function getAgencyRank(rep) {
    if (rep >= 420) return { label: "APEX MEDIA LAB", stars: 5 };
    if (rep >= 300) return { label: "PRIME BROADCAST", stars: 4.5 };
    if (rep >= 200) return { label: "RISING AGENCY", stars: 3.5 };
    if (rep >= 100) return { label: "LOCAL BUZZ", stars: 2.5 };
    if (rep >= 40) return { label: "STUDIO CREW", stars: 1.8 };
    return { label: "INTERN STUDIO", stars: 1 };
  }

  // src/waveRenderer.ts
  var StudioWaveRenderer = class {
    bgCanvas;
    bgCtx;
    waveCanvas;
    waveCtx;
    deskImg = null;
    deskLoaded = false;
    time = 0;
    consistency = 0;
    displayedConsistency = 0;
    slangShiftActive = false;
    pulseFlash = 0;
    pulseColor = "#00E5FF";
    rings = [];
    scanSweep = -1;
    constructor(bgCanvas, waveCanvas) {
      this.bgCanvas = bgCanvas;
      const bCtx = bgCanvas.getContext("2d");
      if (!bCtx) throw new Error("2D context unavailable for studio canvas");
      this.bgCtx = bCtx;
      this.waveCanvas = waveCanvas;
      const wCtx = waveCanvas.getContext("2d");
      if (!wCtx) throw new Error("2D context unavailable for wave monitor");
      this.waveCtx = wCtx;
      const img = new Image();
      img.src = "assets/backgrounds/studio_desk.png";
      img.onload = () => {
        this.deskImg = img;
        this.deskLoaded = true;
      };
      this.resize();
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(1, window.innerWidth);
      const bh = Math.max(1, window.innerHeight);
      this.bgCanvas.width = Math.round(bw * dpr);
      this.bgCanvas.height = Math.round(bh * dpr);
      this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const wRect = this.waveCanvas.getBoundingClientRect();
      const ww = Math.max(120, Math.round(wRect.width || 320));
      const wh = Math.max(40, Math.round(wRect.height || 58));
      this.waveCanvas.width = Math.round(ww * dpr);
      this.waveCanvas.height = Math.round(wh * dpr);
      this.waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setState(consistency, slangShiftActive) {
      this.consistency = Math.max(0, Math.min(1, consistency));
      this.slangShiftActive = slangShiftActive;
    }
    /**
     * Triggers the signature Neon Wave Pulse: flashes electric blue (#00E5FF / #00B0FF)
     * on the Tone-Wave Monitor and ripples across the entire screen!
     */
    triggerNeonPulse(intensity = 1, color = "#00E5FF") {
      this.pulseFlash = Math.min(1.2, Math.max(this.pulseFlash, intensity));
      this.pulseColor = color;
      this.scanSweep = 0;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const originX = w * 0.5;
      const originY = 46;
      const maxR = Math.hypot(w, h) * 0.95;
      this.rings.push({
        x: originX,
        y: originY,
        radius: 18,
        maxRadius: maxR,
        alpha: Math.min(0.95, 0.72 * intensity),
        color,
        lineWidth: 3.5 * intensity
      });
      if (intensity >= 0.85) {
        this.rings.push({
          x: originX,
          y: originY,
          radius: 4,
          maxRadius: maxR * 0.85,
          alpha: 0.55,
          color: "#00B0FF",
          lineWidth: 2.2
        });
      }
    }
    update(dt) {
      const clampedDt = Math.min(dt, 0.1);
      this.time += clampedDt;
      this.displayedConsistency += (this.consistency - this.displayedConsistency) * Math.min(1, clampedDt * 8);
      if (this.pulseFlash > 0) {
        this.pulseFlash = Math.max(0, this.pulseFlash - clampedDt * 2.1);
      }
      if (this.scanSweep >= 0) {
        this.scanSweep += clampedDt * 1.9;
        if (this.scanSweep > 1.25) {
          this.scanSweep = -1;
        }
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += clampedDt * Math.max(760, r.maxRadius * 1.15);
        const progress = r.radius / r.maxRadius;
        r.alpha = Math.max(0, (1 - progress) * 0.85);
        if (progress >= 1) {
          this.rings.splice(i, 1);
        }
      }
    }
    render() {
      this.renderBackdrop();
      this.renderWaveMonitor();
    }
    renderBackdrop() {
      const ctx = this.bgCtx;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);
      if (this.deskLoaded && this.deskImg) {
        const img = this.deskImg;
        const scale = Math.max(w / img.width, h / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = (w - dw) * 0.5;
        const dy = (h - dh) * 0.5;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#0d1626");
        grad.addColorStop(1, "#080e1a");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      vig.addColorStop(0, "rgba(6, 13, 24, 0.14)");
      vig.addColorStop(1, "rgba(4, 8, 16, 0.55)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      const ambientGlow = 0.06 + 0.03 * Math.sin(this.time * 2.2) + this.pulseFlash * 0.14;
      const topGlow = ctx.createLinearGradient(0, 0, 0, 140);
      topGlow.addColorStop(0, `rgba(0, 229, 255, ${ambientGlow.toFixed(3)})`);
      topGlow.addColorStop(1, "rgba(0, 229, 255, 0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, w, 140);
      if (this.scanSweep >= 0 && this.scanSweep <= 1.2) {
        const sweepY = this.scanSweep * h;
        const sweepAlpha = Math.max(0, 1 - this.scanSweep) * 0.32;
        const band = ctx.createLinearGradient(0, sweepY - 60, 0, sweepY + 60);
        band.addColorStop(0, "rgba(0, 229, 255, 0)");
        band.addColorStop(0.5, `rgba(0, 229, 255, ${sweepAlpha.toFixed(3)})`);
        band.addColorStop(1, "rgba(0, 176, 255, 0)");
        ctx.fillStyle = band;
        ctx.fillRect(0, sweepY - 60, w, 120);
      }
      for (const r of this.rings) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = r.lineWidth;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 22;
        ctx.stroke();
        ctx.restore();
      }
    }
    renderWaveMonitor() {
      const ctx = this.waveCtx;
      const rect = this.waveCanvas.getBoundingClientRect();
      const w = Math.max(120, rect.width || 320);
      const h = Math.max(40, rect.height || 58);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#060c17";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(0, 229, 255, 0.1)";
      ctx.lineWidth = 1;
      const stepX = Math.max(24, w / 12);
      for (let x = stepX; x < w; x += stepX) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();
      if (this.pulseFlash > 0.01) {
        const flashAlpha = Math.min(0.42, this.pulseFlash * 0.36);
        ctx.fillStyle = this.pulseColor === "#FF5C77" ? `rgba(255, 92, 119, ${flashAlpha.toFixed(3)})` : `rgba(0, 229, 255, ${flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
      const c = this.displayedConsistency;
      const locked = c >= 0.99;
      const midY = h * 0.54;
      const amp = h * 0.28 * (0.65 + 0.35 * c) + this.pulseFlash * 6;
      const jitter = (1 - c) * 9.5 + (this.slangShiftActive && !locked ? 2.5 : 0);
      ctx.save();
      ctx.beginPath();
      const samples = 84;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = u * w;
        const env = Math.sin(u * Math.PI);
        const baseWave = Math.sin(u * Math.PI * 4 - this.time * (locked ? 6.2 : 4.4)) * amp * 0.72;
        const harmonic = Math.sin(u * Math.PI * 8 + this.time * 3.1) * amp * 0.25 * (1 - c * 0.5);
        const y = midY + (baseWave + harmonic) * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = locked ? "rgba(0, 176, 255, 0.55)" : "rgba(255, 179, 0, 0.32)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = u * w;
        const env = Math.sin(u * Math.PI);
        const sine = Math.sin(u * Math.PI * 4.5 - this.time * (locked ? 7 : 5.2)) * amp;
        const noise = jitter > 0.2 ? Math.sin(u * 47 + this.time * 24) * Math.cos(u * 19 - this.time * 17) * jitter : 0;
        const y = midY + (sine + noise) * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const waveStroke = locked ? "#00E5FF" : c >= 0.55 ? "#38BDF8" : this.slangShiftActive ? "#FFB300" : "#FF6B81";
      ctx.strokeStyle = waveStroke;
      ctx.lineWidth = locked ? 2.8 : 2.2;
      ctx.shadowColor = waveStroke;
      ctx.shadowBlur = locked ? 14 : 8;
      ctx.stroke();
      ctx.restore();
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highRep: 0,
    bestRating: 1,
    totalBroadcasts: 0,
    unlockedGrant: false
  };
  var MAX_STRIKES = 3;
  var SHIFT_GOAL_BROADCASTS = 6;
  var ToneTunerGame = class {
    audio = new StudioAudio();
    renderer;
    // DOM references
    appRoot = document.getElementById("app-root");
    titleOverlay = document.getElementById("title-overlay");
    endOverlay = document.getElementById("end-overlay");
    startBtn = document.getElementById("start-btn");
    restartBtn = document.getElementById("restart-btn");
    continueBtn = document.getElementById("continue-btn");
    titleRecordEl = document.getElementById("title-record");
    channelsListEl = document.getElementById("channels-list");
    draftBodyEl = document.getElementById("draft-body");
    topicPillEl = document.getElementById("topic-pill");
    targetPillEl = document.getElementById("target-pill");
    slotProgressEl = document.getElementById("slot-progress");
    coachBarEl = document.getElementById("coach-bar");
    coachTagEl = document.querySelector("#coach-bar .coach-tag");
    coachTipEl = document.getElementById("coach-tip-text");
    dialSlotIndicatorEl = document.getElementById("dial-slot-indicator");
    dialHintEl = document.getElementById("dial-hint");
    sliderRailEl = document.getElementById("slider-rail");
    sliderFillEl = document.getElementById("slider-fill");
    sliderThumbEl = document.getElementById("slider-thumb");
    sliderTargetMarkerEl = document.getElementById("slider-target-marker");
    targetFlagEl = document.getElementById("target-flag");
    tierButtons = Array.from(document.querySelectorAll(".tier-btn"));
    prevSlotBtn = document.getElementById("prev-slot-btn");
    nextSlotBtn = document.getElementById("next-slot-btn");
    broadcastBtn = document.getElementById("broadcast-btn");
    broadcastBtnLabel = document.getElementById("broadcast-btn-label");
    muteBtn = document.getElementById("mute-btn");
    muteIcon = document.getElementById("mute-icon");
    repValueEl = document.getElementById("rep-value");
    streakValueEl = document.getElementById("streak-value");
    strikesDotsEl = document.getElementById("strikes-dots");
    agencyRankEl = document.getElementById("agency-rank");
    waveMonitorEl = document.getElementById("wave-monitor");
    waveStatusLabelEl = document.getElementById("wave-status-label");
    consistencyPctEl = document.getElementById("consistency-pct");
    slangBannerEl = document.getElementById("slang-banner");
    slangBannerTextEl = document.getElementById("slang-banner-text");
    toastBannerEl = document.getElementById("toast-banner");
    // End overlay elements
    endEyebrowEl = document.getElementById("end-eyebrow");
    endHeadingEl = document.getElementById("end-heading");
    endDescEl = document.getElementById("end-desc");
    endRepEl = document.getElementById("end-rep");
    endRatingEl = document.getElementById("end-rating");
    endBroadcastsEl = document.getElementById("end-broadcasts");
    endStreakEl = document.getElementById("end-streak");
    // Game state
    screen = "title";
    paused = false;
    endlessMode = false;
    rep = 0;
    strikes = 0;
    streak = 0;
    bestStreak = 0;
    broadcastsCompleted = 0;
    activeChannel = "chat";
    currentDraft = DRAFTS[0];
    slotValues = {};
    selectedSlotIndex = 0;
    tuneMovesInDraft = 0;
    slangShiftActive = false;
    slangShiftEligible = false;
    completedDraftIds = /* @__PURE__ */ new Set();
    grantUnlocked = false;
    saved = structuredClone(DEFAULT_SAVE);
    toastTimer = 0;
    coachAlertMessage = null;
    coachAlertError = false;
    draggingSlider = false;
    lastRafTime = 0;
    gamepadCooldown = 0;
    constructor() {
      const bgCanvas = document.getElementById("studio-canvas");
      const waveCanvas = document.getElementById("wave-canvas");
      this.renderer = new StudioWaveRenderer(bgCanvas, waveCanvas);
      this.updateDeviceHint();
      this.bindEvents();
      this.loadDraftForChannel("chat", false);
      this.renderAll();
      this.registerWindowHandle();
      void this.initAsync();
      this.lastRafTime = performance.now();
      requestAnimationFrame(this.loop);
    }
    async initAsync() {
      await Promise.allSettled([
        document.fonts?.ready,
        this.audio.preload(),
        this.hydrateSave()
      ]);
      this.renderer.resize();
      this.renderAll();
    }
    async hydrateSave() {
      const raw = await loadState("tone_tuner_progress", DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        this.saved = {
          ...DEFAULT_SAVE,
          ...raw,
          highRep: Number.isFinite(raw.highRep) ? Number(raw.highRep) : 0,
          bestRating: Number.isFinite(raw.bestRating) ? Number(raw.bestRating) : 1,
          totalBroadcasts: Number.isFinite(raw.totalBroadcasts) ? Number(raw.totalBroadcasts) : 0,
          unlockedGrant: Boolean(raw.unlockedGrant)
        };
      }
      if (this.saved.highRep > 0) {
        this.titleRecordEl.textContent = `STUDIO RECORD: ${this.saved.highRep} REP \u2022 ${this.saved.bestRating.toFixed(1)} \u2605`;
      } else {
        this.titleRecordEl.textContent = "UNLOCK GRANT PROPOSAL AT 120 STUDIO REP";
      }
      registerAutoSave(() => ({
        tone_tuner_progress: this.buildSaveSnapshot()
      }), { intervalMs: 12e3 });
    }
    buildSaveSnapshot() {
      const rank = getAgencyRank(this.rep);
      return {
        schemaVersion: 1,
        highRep: Math.max(this.saved.highRep, this.rep),
        bestRating: Math.max(this.saved.bestRating, rank.stars),
        totalBroadcasts: this.saved.totalBroadcasts,
        unlockedGrant: this.saved.unlockedGrant || this.grantUnlocked
      };
    }
    persistProgress() {
      this.saved = this.buildSaveSnapshot();
      void saveState("tone_tuner_progress", this.saved);
    }
    updateDeviceHint() {
      const coarse = window.matchMedia?.("(pointer: coarse)")?.matches;
      this.dialHintEl.textContent = coarse ? "Drag slider or tap tier" : "Slide, click, or press 1\u20133";
    }
    bindEvents() {
      window.addEventListener("resize", () => this.renderer.resize());
      this.startBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startNewShift();
      });
      this.restartBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.startNewShift();
      });
      this.continueBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.endlessMode = true;
        this.screen = "playing";
        this.appRoot.classList.remove("hidden");
        this.endOverlay.classList.add("hidden");
        this.renderer.resize();
        this.loadNextDraft();
        this.renderer.triggerNeonPulse(0.95, "#00E5FF");
        this.audio.playPulse();
        this.renderAll();
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.muteIcon.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
      this.prevSlotBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.selectSlot(this.selectedSlotIndex - 1);
      });
      this.nextSlotBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.selectSlot(this.selectedSlotIndex + 1);
      });
      this.broadcastBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.attemptBroadcast();
      });
      for (const btn of this.tierButtons) {
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          const tier = Number(btn.dataset.tier);
          this.setDialTier(tier);
        });
      }
      const updateFromPointer = (clientX) => {
        const rect = this.sliderRailEl.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const tier = ratio < 0.33 ? 0 : ratio < 0.67 ? 1 : 2;
        this.setDialTier(tier);
      };
      this.sliderRailEl.addEventListener("pointerdown", (e) => {
        this.audio.unlockAndStartBgm();
        this.draggingSlider = true;
        this.sliderRailEl.setPointerCapture?.(e.pointerId);
        updateFromPointer(e.clientX);
      });
      window.addEventListener("pointermove", (e) => {
        if (!this.draggingSlider) return;
        updateFromPointer(e.clientX);
      });
      window.addEventListener("pointerup", () => {
        this.draggingSlider = false;
      });
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.audio.unlockAndStartBgm();
            this.startNewShift();
          }
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "1") {
          this.setDialTier(0);
        } else if (e.key === "2") {
          this.setDialTier(1);
        } else if (e.key === "3") {
          this.setDialTier(2);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          const cur = this.getSelectedTier();
          if (cur > 0) this.setDialTier(cur - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          const cur = this.getSelectedTier();
          if (cur < 2) this.setDialTier(cur + 1);
        } else if (e.key === "ArrowUp" || e.key === "Tab") {
          e.preventDefault();
          this.selectSlot(this.selectedSlotIndex + (e.shiftKey ? -1 : 1));
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          this.selectSlot(this.selectedSlotIndex + 1);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.attemptBroadcast();
        }
      });
    }
    startNewShift() {
      this.screen = "playing";
      this.endlessMode = false;
      this.rep = 0;
      this.strikes = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.broadcastsCompleted = 0;
      this.grantUnlocked = false;
      this.completedDraftIds.clear();
      this.titleOverlay.classList.add("hidden");
      this.endOverlay.classList.add("hidden");
      this.appRoot.classList.remove("hidden");
      this.coachAlertMessage = null;
      this.toastTimer = 0;
      this.renderer.resize();
      this.loadDraftForChannel("chat", false);
      this.renderer.triggerNeonPulse(1, "#00E5FF");
      this.audio.playPulse();
      this.renderAll();
    }
    selectChannel(channelId) {
      if (this.screen !== "playing") return;
      const cfg = CHANNEL_MAP[channelId];
      if (cfg.unlockRep > 0 && !this.grantUnlocked) {
        this.audio.playClash();
        this.showToast(`Earn ${cfg.unlockRep} Studio Rep to unlock ${cfg.shortTitle}!`, true);
        return;
      }
      if (channelId === this.activeChannel) return;
      this.audio.playSelect();
      this.loadDraftForChannel(channelId, this.broadcastsCompleted >= 1);
      this.renderer.triggerNeonPulse(0.65, "#00E5FF");
      this.renderAll();
    }
    loadDraftForChannel(channelId, allowSlangShift) {
      this.activeChannel = channelId;
      const pool = DRAFTS.filter((d) => d.channelId === channelId);
      const unseen = pool.filter((d) => !this.completedDraftIds.has(d.id));
      const chosen = unseen.length > 0 ? unseen[0] : pool[this.broadcastsCompleted % pool.length];
      this.currentDraft = chosen;
      this.slotValues = {};
      for (const slot of chosen.slots) {
        this.slotValues[slot.id] = slot.initialTier;
      }
      this.selectedSlotIndex = 0;
      this.tuneMovesInDraft = 0;
      this.slangShiftActive = false;
      this.slangShiftEligible = allowSlangShift && (this.broadcastsCompleted % 2 === 1 || channelId === "grant");
    }
    loadNextDraft() {
      const available = this.grantUnlocked ? ["chat", "newsletter", "grant"] : ["chat", "newsletter"];
      const currentIdx = available.indexOf(this.activeChannel);
      const nextChannel = available[(currentIdx + 1) % available.length];
      this.loadDraftForChannel(nextChannel, true);
    }
    getTargetTierForSlot(slotId) {
      const baseTarget = CHANNEL_MAP[this.activeChannel].targetRegister;
      if (!this.slangShiftActive) return baseTarget;
      const shift = this.currentDraft.slangShift;
      if (shift.kind === "channel_shift") {
        return shift.newTargetTier;
      }
      if (shift.kind === "slot_shift" && shift.affectedSlotId === slotId) {
        return shift.newTargetTier;
      }
      return baseTarget;
    }
    getActiveChannelTarget() {
      const baseTarget = CHANNEL_MAP[this.activeChannel].targetRegister;
      if (this.slangShiftActive && this.currentDraft.slangShift.kind === "channel_shift") {
        return this.currentDraft.slangShift.newTargetTier;
      }
      return baseTarget;
    }
    getSelectedSlot() {
      return this.currentDraft.slots[this.selectedSlotIndex] ?? this.currentDraft.slots[0];
    }
    getSelectedTier() {
      const slot = this.getSelectedSlot();
      return this.slotValues[slot.id] ?? 1;
    }
    selectSlot(index) {
      if (this.screen !== "playing") return;
      const count = this.currentDraft.slots.length;
      if (count === 0) return;
      this.selectedSlotIndex = (index % count + count) % count;
      this.audio.playSelect();
      this.renderAll();
    }
    setDialTier(tier) {
      if (this.screen !== "playing") return;
      const slot = this.getSelectedSlot();
      if (!slot) return;
      const prev = this.slotValues[slot.id];
      if (prev === tier) return;
      this.slotValues[slot.id] = tier;
      this.tuneMovesInDraft += 1;
      this.audio.playDial(tier);
      const target = this.getTargetTierForSlot(slot.id);
      if (tier === target) {
        this.audio.playLock();
        this.renderer.triggerNeonPulse(0.7, "#00E5FF");
        navigator.vibrate?.(12);
      }
      if (this.slangShiftEligible && !this.slangShiftActive && this.tuneMovesInDraft >= this.currentDraft.slangShift.triggerAfterTunes) {
        this.triggerSlangShiftNow();
      }
      this.renderAll();
    }
    triggerSlangShiftNow() {
      if (this.slangShiftActive) return;
      this.slangShiftActive = true;
      this.audio.playSlangShift();
      this.renderer.triggerNeonPulse(1.15, "#00E5FF");
      navigator.vibrate?.([18, 40, 24]);
      const shift = this.currentDraft.slangShift;
      if (shift.kind === "slot_shift" && shift.affectedSlotId) {
        const idx = this.currentDraft.slots.findIndex((s) => s.id === shift.affectedSlotId);
        if (idx >= 0) this.selectedSlotIndex = idx;
      }
      this.showToast(`\u26A1 SLANG SHIFT: ${shift.headline}`, false);
      this.renderAll();
    }
    getConsistency() {
      const slots = this.currentDraft.slots;
      let tuned = 0;
      for (const s of slots) {
        if (this.slotValues[s.id] === this.getTargetTierForSlot(s.id)) {
          tuned += 1;
        }
      }
      const total = Math.max(1, slots.length);
      return { tuned, total, ratio: tuned / total };
    }
    attemptBroadcast() {
      if (this.screen !== "playing") return false;
      const { tuned, total } = this.getConsistency();
      if (tuned < total) {
        this.strikes += 1;
        this.streak = 0;
        this.audio.playClash();
        this.renderer.triggerNeonPulse(0.8, "#FF5C77");
        navigator.vibrate?.(30);
        const badIdx = this.currentDraft.slots.findIndex(
          (s) => this.slotValues[s.id] !== this.getTargetTierForSlot(s.id)
        );
        if (badIdx >= 0) this.selectedSlotIndex = badIdx;
        if (this.strikes >= MAX_STRIKES) {
          this.finishShift(false);
          return false;
        }
        const remaining = total - tuned;
        this.showToast(
          `${remaining} phrase${remaining > 1 ? "s" : ""} still clash! Check the Coach Tip.`,
          true
        );
        this.renderAll();
        return false;
      }
      this.completedDraftIds.add(this.currentDraft.id);
      this.broadcastsCompleted += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const baseRep = this.activeChannel === "grant" ? 85 : this.activeChannel === "newsletter" ? 70 : 60;
      const streakBonus = Math.min(45, (this.streak - 1) * 15);
      const shiftBonus = this.slangShiftActive ? 25 : 0;
      const earned = baseRep + streakBonus + shiftBonus;
      this.rep += earned;
      this.saved.totalBroadcasts += 1;
      let unlockedNow = false;
      if (!this.grantUnlocked && this.rep >= CHANNEL_MAP.grant.unlockRep) {
        this.grantUnlocked = true;
        unlockedNow = true;
      }
      this.audio.playPublish();
      if (unlockedNow) {
        setTimeout(() => this.audio.playUnlock(), 220);
      }
      this.renderer.triggerNeonPulse(1.2, "#00E5FF");
      navigator.vibrate?.([15, 30, 20]);
      this.persistProgress();
      if (unlockedNow) {
        this.showToast(`ON AIR! +${earned} REP \u2022 GRANT PROPOSAL UNLOCKED!`, false);
      } else if (shiftBonus > 0) {
        this.showToast(`ON AIR! +${earned} REP (Includes +${shiftBonus} Slang Shift Bonus!)`, false);
      } else {
        this.showToast(`ON AIR! +${earned} STUDIO REP`, false);
      }
      if (!this.endlessMode && this.broadcastsCompleted >= SHIFT_GOAL_BROADCASTS) {
        this.finishShift(true);
        return true;
      }
      this.loadNextDraft();
      this.renderAll();
      return true;
    }
    finishShift(victory) {
      this.screen = "gameover";
      this.persistProgress();
      const rank = getAgencyRank(this.rep);
      this.endEyebrowEl.textContent = victory ? "PRIME SHIFT COMPLETE" : "SIGNAL LOST \u2022 3 STRIKES";
      this.endHeadingEl.textContent = victory ? "STUDIO ON AIR!" : "BROADCAST HALTED";
      this.endDescEl.textContent = victory ? `Outstanding coaching! You tuned ${this.broadcastsCompleted} multi-channel drafts and elevated the agency to ${rank.label}.` : `Too many register clashes slipped through on air. Review each channel's target tone and launch a fresh shift!`;
      this.endRepEl.textContent = String(this.rep);
      this.endRatingEl.textContent = `${rank.stars.toFixed(1)} \u2605`;
      this.endBroadcastsEl.textContent = String(this.broadcastsCompleted);
      this.endStreakEl.textContent = String(this.bestStreak);
      if (victory) {
        this.continueBtn.classList.remove("hidden");
      } else {
        this.continueBtn.classList.add("hidden");
      }
      this.appRoot.classList.add("hidden");
      this.endOverlay.classList.remove("hidden");
      this.renderAll();
    }
    showToast(message, isError) {
      this.coachAlertMessage = message;
      this.coachAlertError = isError;
      this.toastTimer = 2.6;
      this.toastBannerEl.classList.add("hidden");
    }
    renderAll() {
      const { tuned, total, ratio } = this.getConsistency();
      const rank = getAgencyRank(this.rep);
      const selectedSlot = this.getSelectedSlot();
      const selectedTier = this.getSelectedTier();
      const slotTargetTier = this.getTargetTierForSlot(selectedSlot.id);
      const channelTargetTier = this.getActiveChannelTarget();
      this.renderer.setState(ratio, this.slangShiftActive);
      this.repValueEl.textContent = String(this.rep);
      this.streakValueEl.textContent = String(this.streak);
      this.agencyRankEl.textContent = `${rank.label} \u2022 ${rank.stars.toFixed(1)} \u2605`;
      const livesLeft = Math.max(0, MAX_STRIKES - this.strikes);
      this.strikesDotsEl.textContent = "\u25CF".repeat(livesLeft) + "\u25CB".repeat(this.strikes);
      this.strikesDotsEl.style.color = livesLeft <= 1 ? "#ff5c77" : livesLeft === 2 ? "#ffb300" : "#2ef2b8";
      const pct = Math.round(ratio * 100);
      this.consistencyPctEl.textContent = `${pct}%`;
      this.waveMonitorEl.classList.toggle("locked", ratio >= 1);
      this.waveMonitorEl.classList.toggle("shifted", this.slangShiftActive && ratio < 1);
      this.waveStatusLabelEl.textContent = ratio >= 1 ? "SIGNAL LOCKED \u2022 READY TO BROADCAST" : this.slangShiftActive ? "SLANG SHIFT ACTIVE \u2022 RE-TUNING" : "TONE-WAVE MONITOR \u2022 SCANNING";
      if (this.slangShiftActive) {
        this.slangBannerEl.classList.remove("hidden");
        const shift = this.currentDraft.slangShift;
        const scope = shift.kind === "channel_shift" ? "ALL SLOTS" : "\u26A1 SLOT";
        this.slangBannerTextEl.textContent = `${shift.headline} (${scope} \u2192 ${TIER_NAMES[shift.newTargetTier]})`;
      } else {
        this.slangBannerEl.classList.add("hidden");
      }
      this.channelsListEl.innerHTML = "";
      for (const ch of CHANNELS) {
        const isLocked = ch.unlockRep > 0 && !this.grantUnlocked;
        const isActive = ch.id === this.activeChannel;
        const card = document.createElement("button");
        card.type = "button";
        card.className = `channel-card${isActive ? " active" : ""}${isLocked ? " locked" : ""}`;
        card.dataset.channel = ch.id;
        const effectiveTier = isActive ? channelTargetTier : ch.targetRegister;
        const tierLabel = isLocked ? `\u{1F512} ${this.rep}/${ch.unlockRep} REP` : `${TIER_NAMES[effectiveTier]}${isActive && this.slangShiftActive && this.currentDraft.slangShift.kind === "channel_shift" ? " \u26A1" : ""}`;
        const unlockPct = isLocked ? Math.min(100, Math.round(this.rep / ch.unlockRep * 100)) : 100;
        card.innerHTML = `
        <img class="channel-icon" src="${ch.icon}" alt="" width="48" height="48">
        <div class="channel-info">
          <div class="channel-name">${ch.shortTitle}</div>
          <div class="channel-audience">${ch.audience}</div>
          <span class="channel-tier-tag tier-tag-${effectiveTier}">${tierLabel}</span>
          ${isLocked ? `<div class="unlock-bar"><div class="unlock-bar-fill" style="width:${unlockPct}%"></div></div>` : ""}
        </div>
      `;
        card.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.selectChannel(ch.id);
        });
        this.channelsListEl.appendChild(card);
      }
      this.topicPillEl.textContent = this.currentDraft.topic.toUpperCase();
      this.targetPillEl.textContent = `TARGET: ${TIER_NAMES[channelTargetTier]}${this.slangShiftActive && this.currentDraft.slangShift.kind === "channel_shift" ? " \u26A1 SHIFTED" : ""}`;
      this.targetPillEl.className = `target-pill tier-${channelTargetTier}${this.slangShiftActive ? " shifted-pulse" : ""}`;
      this.slotProgressEl.textContent = `${tuned} / ${total} TUNED`;
      this.draftBodyEl.innerHTML = "";
      for (const seg of this.currentDraft.segments) {
        if (typeof seg === "string") {
          this.draftBodyEl.appendChild(document.createTextNode(seg));
        } else {
          const slotIdx = this.currentDraft.slots.findIndex((s) => s.id === seg.slotId);
          const slot = this.currentDraft.slots[slotIdx];
          const val = this.slotValues[slot.id];
          const target = this.getTargetTierForSlot(slot.id);
          const isTuned = val === target;
          const isSelected = slotIdx === this.selectedSlotIndex;
          const isShiftedSlot = this.slangShiftActive && this.currentDraft.slangShift.kind === "slot_shift" && this.currentDraft.slangShift.affectedSlotId === slot.id;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `phrase-slot${isTuned ? " tuned" : ""}${isSelected ? " selected" : ""}${isShiftedSlot ? " shifted-slot" : ""}`;
          btn.dataset.slotIndex = String(slotIdx);
          const badgeText = isShiftedSlot ? `\u26A1 ${TIER_NAMES[target]}` : isTuned ? "\u2713" : `${slotIdx + 1}`;
          btn.innerHTML = `<span>${slot.options[val]}</span><span class="slot-badge">${badgeText}</span>`;
          btn.addEventListener("click", () => {
            this.audio.unlockAndStartBgm();
            this.selectSlot(slotIdx);
          });
          this.draftBodyEl.appendChild(btn);
        }
      }
      const reason = selectedSlot.clashReasons[selectedTier];
      const targetName = TIER_NAMES[slotTargetTier];
      if (this.coachAlertMessage) {
        this.coachTagEl.textContent = this.coachAlertError ? "SIGNAL CLASH" : "STUDIO ALERT";
        this.coachTipEl.textContent = this.coachAlertMessage;
        this.coachBarEl.classList.toggle("alert-error", this.coachAlertError);
        this.coachBarEl.classList.toggle("alert-cyan", !this.coachAlertError);
      } else {
        this.coachTagEl.textContent = "COACH TIP";
        this.coachBarEl.classList.remove("alert-error", "alert-cyan");
        if (selectedTier === slotTargetTier) {
          this.coachTipEl.textContent = `\u2713 Locked to ${targetName}! ${reason}`;
        } else {
          this.coachTipEl.textContent = `${reason} Dial this slot to ${targetName}.`;
        }
      }
      const isShiftedSelected = this.slangShiftActive && this.currentDraft.slangShift.kind === "slot_shift" && this.currentDraft.slangShift.affectedSlotId === selectedSlot.id;
      this.dialSlotIndicatorEl.textContent = `PHRASE ${this.selectedSlotIndex + 1} OF ${total}${isShiftedSelected ? " \u2022 \u26A1 SHIFTED" : ""}`;
      const thumbPct = selectedTier === 0 ? 0 : selectedTier === 1 ? 50 : 100;
      const targetPct = slotTargetTier === 0 ? 0 : slotTargetTier === 1 ? 50 : 100;
      this.sliderThumbEl.style.left = `${thumbPct}%`;
      this.sliderThumbEl.setAttribute("aria-valuenow", String(selectedTier));
      this.sliderFillEl.style.width = `${Math.max(8, thumbPct)}%`;
      this.sliderTargetMarkerEl.style.left = `${targetPct}%`;
      this.targetFlagEl.textContent = isShiftedSelected ? "\u26A1 TARGET" : "TARGET";
      for (const btn of this.tierButtons) {
        const t = Number(btn.dataset.tier);
        btn.classList.toggle("selected", t === selectedTier);
        btn.classList.toggle("is-target", t === slotTargetTier);
      }
      const ready = ratio >= 1;
      this.broadcastBtn.classList.toggle("ready", ready);
      this.broadcastBtnLabel.textContent = ready ? "BROADCAST ON AIR" : `BROADCAST (${tuned}/${total} TUNED)`;
    }
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      for (const pad of pads) {
        if (!pad) continue;
        if (this.screen === "title" && pad.buttons[0]?.pressed) {
          this.audio.unlockAndStartBgm();
          this.startNewShift();
          this.gamepadCooldown = 0.35;
          return;
        }
        if (this.screen !== "playing") continue;
        const axX = pad.axes[0] ?? 0;
        if (pad.buttons[14]?.pressed || axX < -0.6) {
          const cur = this.getSelectedTier();
          if (cur > 0) this.setDialTier(cur - 1);
          this.gamepadCooldown = 0.22;
        } else if (pad.buttons[15]?.pressed || axX > 0.6) {
          const cur = this.getSelectedTier();
          if (cur < 2) this.setDialTier(cur + 1);
          this.gamepadCooldown = 0.22;
        } else if (pad.buttons[4]?.pressed || pad.buttons[12]?.pressed) {
          this.selectSlot(this.selectedSlotIndex - 1);
          this.gamepadCooldown = 0.22;
        } else if (pad.buttons[5]?.pressed || pad.buttons[13]?.pressed) {
          this.selectSlot(this.selectedSlotIndex + 1);
          this.gamepadCooldown = 0.22;
        } else if (pad.buttons[0]?.pressed) {
          this.attemptBroadcast();
          this.gamepadCooldown = 0.35;
        }
      }
    }
    step(dt) {
      if (this.paused) return;
      this.renderer.update(dt);
      this.pollGamepad(dt);
      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.coachAlertMessage = null;
          this.renderAll();
        }
      }
    }
    loop = (now) => {
      const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastRafTime) / 1e3));
      this.lastRafTime = now;
      this.step(dt);
      this.renderer.render();
      requestAnimationFrame(this.loop);
    };
    getStateSnapshot() {
      const { ratio } = this.getConsistency();
      const slot = this.getSelectedSlot();
      const rank = getAgencyRank(this.rep);
      return {
        screen: this.screen,
        score: this.rep,
        rep: this.rep,
        lives: Math.max(0, MAX_STRIKES - this.strikes),
        strikes: this.strikes,
        streak: this.streak,
        bestStreak: this.bestStreak,
        broadcastsCompleted: this.broadcastsCompleted,
        agencyRating: rank.stars,
        activeChannel: this.activeChannel,
        targetRegister: this.getActiveChannelTarget(),
        consistency: Math.round(ratio * 100),
        selectedSlotIndex: this.selectedSlotIndex,
        slangShiftActive: this.slangShiftActive,
        grantUnlocked: this.grantUnlocked,
        draftId: this.currentDraft.id,
        player: {
          selectedSlotId: slot.id,
          selectedTier: this.getSelectedTier()
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.step(dt);
          }
          self.renderer.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        start() {
          self.startNewShift();
        },
        selectChannel(channelId) {
          self.selectChannel(channelId);
        },
        selectSlot(index) {
          self.selectSlot(index);
        },
        setDialTier(tier) {
          self.setDialTier(tier);
        },
        broadcast() {
          return self.attemptBroadcast();
        },
        triggerSlangShiftNow() {
          self.triggerSlangShiftNow();
        }
      };
      window.game = handle;
    }
  };
  new ToneTunerGame();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvY29udGVudC50cyIsICIuLi9zcmMvd2F2ZVJlbmRlcmVyLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IFJlZ2lzdGVyVGllciB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgU3R1ZGlvQXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICd0b25lX3R1bmVyX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3N0dWRpb19iZ20ubXAzJyxcbiAgICAgIHNlbGVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfc2VsZWN0LndhdicsXG4gICAgICBkaWFsXzA6ICdhc3NldHMvYXVkaW8vc2Z4X2RpYWxfMC53YXYnLFxuICAgICAgZGlhbF8xOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaWFsXzEud2F2JyxcbiAgICAgIGRpYWxfMjogJ2Fzc2V0cy9hdWRpby9zZnhfZGlhbF8yLndhdicsXG4gICAgICBsb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb2NrLndhdicsXG4gICAgICBjbGFzaDogJ2Fzc2V0cy9hdWRpby9zZnhfY2xhc2gud2F2JyxcbiAgICAgIHB1bHNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9wdWxzZS53YXYnLFxuICAgICAgc2xhbmdfc2hpZnQ6ICdhc3NldHMvYXVkaW8vc2Z4X3NsYW5nX3NoaWZ0LndhdicsXG4gICAgICBwdWJsaXNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9wdWJsaXNoLndhdicsXG4gICAgICB1bmxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VubG9jay53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZWxlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3NlbGVjdCcsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURpYWwodGllcjogUmVnaXN0ZXJUaWVyKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoYGRpYWxfJHt0aWVyfWAsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDIgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUxvY2soKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2xvY2snLCB7IHZvbHVtZTogMC43IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGFzaCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnY2xhc2gnLCB7IHZvbHVtZTogMC42OCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UHVsc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3B1bHNlJywgeyB2b2x1bWU6IDAuNjIgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVNsYW5nU2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3NsYW5nX3NoaWZ0JywgeyB2b2x1bWU6IDAuODIgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVB1Ymxpc2goKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3B1Ymxpc2gnLCB7IHZvbHVtZTogMC44NCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VW5sb2NrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1bmxvY2snLCB7IHZvbHVtZTogMC44OCB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDaGFubmVsQ29uZmlnLCBDaGFubmVsSWQsIERyYWZ0QXNzaWdubWVudCwgUmVnaXN0ZXJUaWVyIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBUSUVSX05BTUVTOiBSZWNvcmQ8UmVnaXN0ZXJUaWVyLCBzdHJpbmc+ID0ge1xuICAwOiAnSU5GT1JNQUwnLFxuICAxOiAnTkVVVFJBTCcsXG4gIDI6ICdGT1JNQUwnLFxufTtcblxuZXhwb3J0IGNvbnN0IENIQU5ORUxTOiBDaGFubmVsQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogJ2NoYXQnLFxuICAgIHRpdGxlOiAnRnJpZW5kbHkgR3JvdXAgQ2hhdCcsXG4gICAgc2hvcnRUaXRsZTogJ0dyb3VwIENoYXQnLFxuICAgIGF1ZGllbmNlOiAnQ2xhc3NtYXRlcyAmIGZyaWVuZHMnLFxuICAgIHRhcmdldFJlZ2lzdGVyOiAwLFxuICAgIGljb246ICdhc3NldHMvc3ByaXRlcy9jaGFubmVsX2NoYXQucG5nJyxcbiAgICB1bmxvY2tSZXA6IDAsXG4gICAgdG9uZUd1aWRlOiAnV2FybSwgcmVsYXhlZCwgYW5kIGNvbnZlcnNhdGlvbmFsXHUyMDE0YXZvaWQgc3RpZmYgbGVnYWwgb3IgYWNhZGVtaWMgamFyZ29uLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ25ld3NsZXR0ZXInLFxuICAgIHRpdGxlOiAnU2Nob29sIE5ld3NsZXR0ZXInLFxuICAgIHNob3J0VGl0bGU6ICdOZXdzbGV0dGVyJyxcbiAgICBhdWRpZW5jZTogJ1N0dWRlbnRzLCBmYW1pbGllcyAmIHN0YWZmJyxcbiAgICB0YXJnZXRSZWdpc3RlcjogMSxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvY2hhbm5lbF9uZXdzbGV0dGVyLnBuZycsXG4gICAgdW5sb2NrUmVwOiAwLFxuICAgIHRvbmVHdWlkZTogJ0NsZWFyLCB1cGJlYXQsIGFuZCBwb2xpc2hlZFx1MjAxNHNraXAgaGVhdnkgc2xhbmcgYW5kIG92ZXJseSByb2JvdGljIHBocmFzaW5nLicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dyYW50JyxcbiAgICB0aXRsZTogJ0Zvcm1hbCBHcmFudCBQcm9wb3NhbCcsXG4gICAgc2hvcnRUaXRsZTogJ0dyYW50IFByb3Bvc2FsJyxcbiAgICBhdWRpZW5jZTogJ0NpdHkgZm91bmRhdGlvbiBib2FyZCcsXG4gICAgdGFyZ2V0UmVnaXN0ZXI6IDIsXG4gICAgaWNvbjogJ2Fzc2V0cy9zcHJpdGVzL2NoYW5uZWxfZ3JhbnQucG5nJyxcbiAgICB1bmxvY2tSZXA6IDEyMCxcbiAgICB0b25lR3VpZGU6ICdPYmplY3RpdmUsIHByZWNpc2UsIGFuZCBwcm9mZXNzaW9uYWxcdTIwMTRyZW1vdmUgY2FzdWFsIGlkaW9tcyBhbmQgc2xhbmcuJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBDSEFOTkVMX01BUDogUmVjb3JkPENoYW5uZWxJZCwgQ2hhbm5lbENvbmZpZz4gPSB7XG4gIGNoYXQ6IENIQU5ORUxTWzBdLFxuICBuZXdzbGV0dGVyOiBDSEFOTkVMU1sxXSxcbiAgZ3JhbnQ6IENIQU5ORUxTWzJdLFxufTtcblxuZXhwb3J0IGNvbnN0IERSQUZUUzogRHJhZnRBc3NpZ25tZW50W10gPSBbXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBUT1BJQyAxOiBDT01NVU5JVFkgR0FSREVOID09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdnYXJkZW5fY2hhdCcsXG4gICAgdG9waWM6ICdDb21tdW5pdHkgR2FyZGVuIExhdW5jaCcsXG4gICAgY2hhbm5lbElkOiAnY2hhdCcsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgICdIZXkgZXZlcnlvbmUhICcsXG4gICAgICB7IHNsb3RJZDogJ2cxJyB9LFxuICAgICAgJyBvdXIgbmV3IHdlZWtlbmQgZ2FyZGVuIGNsdWIgYnkgdGhlIHNvdXRoIGZlbmNlLiBCcmluZyBvbGQgc25lYWtlcnMgYmVjYXVzZSB3ZSBhcmUgZ29pbmcgdG8gJyxcbiAgICAgIHsgc2xvdElkOiAnZzInIH0sXG4gICAgICAnIGFuZCBwbGFudCByb3dzIG9mIGhlcmJzIGFuZCB0b21hdG9lcy4gJyxcbiAgICAgIHsgc2xvdElkOiAnZzMnIH0sXG4gICAgICAnIGlmIHlvdSB3YW50IHRvIGNsYWltIGEgcmFpc2VkIGJlZCB3aXRoIHVzIScsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2cxJyxcbiAgICAgICAgb3B0aW9uczogWydDb21lIGNoZWNrIG91dCcsICdZb3UgYXJlIGludml0ZWQgdG8gdmlzaXQnLCAnV2UgaGVyZWJ5IGludml0ZSBhdHRlbmRhbmNlIGF0J10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnRnJpZW5kbHkgYW5kIGludml0aW5nXHUyMDE0bWF0Y2hlcyBhIGdyb3VwIGNoYXQhJyxcbiAgICAgICAgICAnQSBiaXQgcG9saXNoZWQgZm9yIGZyaWVuZHMsIG1vcmUgbGlrZSBhIGJ1bGxldGluLicsXG4gICAgICAgICAgJ1dheSB0b28gc3RpZmYgYW5kIGxlZ2FsaXN0aWMgZm9yIGEgZnJpZW5kbHkgZ3JvdXAgY2hhdCEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnMicsXG4gICAgICAgIG9wdGlvbnM6IFsnZ2V0IG91ciBoYW5kcyBkaXJ0eScsICdiZWdpbiBwcmVwYXJpbmcgdGhlIHNvaWwnLCAnY29tbWVuY2UgaG9ydGljdWx0dXJhbCBleGNhdmF0aW9uJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnRnVuLCBldmVyeWRheSBwaHJhc2luZyB0aGF0IGZpdHMgYSBncm91cCBjaGF0IScsXG4gICAgICAgICAgJ0NsZWFyIGFuZCBiYWxhbmNlZCwgc3VpdGVkIHRvIGEgbmV3c2xldHRlci4nLFxuICAgICAgICAgICdPdmVybHkgdGVjaG5pY2FsIGphcmdvbiBicmVha3MgdGhlIGNhc3VhbCBjaGF0IHZpYmUuJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZzMnLFxuICAgICAgICBvcHRpb25zOiBbJ0Ryb3AgYSBtZXNzYWdlIGhlcmUnLCAnUGxlYXNlIGNvbnRhY3QgdGhlIGNvb3JkaW5hdG9yJywgJ0tpbmRseSBzdWJtaXQgZm9ybWFsIGNvcnJlc3BvbmRlbmNlJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAxLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnU3VwZXIgbmF0dXJhbCBmb3IgbWVzc2FnaW5nIGZyaWVuZHMhJyxcbiAgICAgICAgICAnUmVhZHMgbW9yZSBsaWtlIGEgc2Nob29sIGFubm91bmNlbWVudCB0aGFuIGEgY2hhdC4nLFxuICAgICAgICAgICdTb3VuZHMgbGlrZSBhbiBvZmZpY2lhbCBib2FyZCBtZW1vLCBub3QgYSBmcmllbmQgY2hhdC4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsYW5nU2hpZnQ6IHtcbiAgICAgIGhlYWRsaW5lOiAnUHJpbmNpcGFsIGpvaW5lZCB0aGUgY2hhdCEnLFxuICAgICAgZGV0YWlsOiAnQXVkaWVuY2Ugc2hpZnRlZDogdHVuZSB0aGUgd2hvbGUgZHJhZnQgdG8gTkVVVFJBTCBzbyBldmVyeW9uZSBmZWVscyB3ZWxjb21lLicsXG4gICAgICBraW5kOiAnY2hhbm5lbF9zaGlmdCcsXG4gICAgICBuZXdUYXJnZXRUaWVyOiAxLFxuICAgICAgdHJpZ2dlckFmdGVyVHVuZXM6IDIsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZ2FyZGVuX25ld3NsZXR0ZXInLFxuICAgIHRvcGljOiAnQ29tbXVuaXR5IEdhcmRlbiBMYXVuY2gnLFxuICAgIGNoYW5uZWxJZDogJ25ld3NsZXR0ZXInLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICAnVGhpcyBTYXR1cmRheSwgZmFtaWxpZXMgYW5kIHN0dWRlbnRzIGFyZSB3ZWxjb21lIHRvICcsXG4gICAgICB7IHNsb3RJZDogJ2duMScgfSxcbiAgICAgICcgb3VyIG5ldyBjb3VydHlhcmQgZ2FyZGVuLiBWb2x1bnRlZXJzIHdpbGwgJyxcbiAgICAgIHsgc2xvdElkOiAnZ24yJyB9LFxuICAgICAgJyBmcmVzaCB2ZWdldGFibGUgYmVkcyBhbmQgbmF0aXZlIHBvbGxpbmF0b3IgZmxvd2Vycy4gJyxcbiAgICAgIHsgc2xvdElkOiAnZ24zJyB9LFxuICAgICAgJyBhdCB0aGUgbWFpbiBvZmZpY2UgdGFibGUgdG8gc2lnbiB1cCBmb3IgYSBzaGlmdC4nLFxuICAgIF0sXG4gICAgc2xvdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnbjEnLFxuICAgICAgICBvcHRpb25zOiBbJ2hhbmcgb3V0IGF0JywgJ2pvaW4gdXMgaW4gbGF1bmNoaW5nJywgJ3BhcnRpY2lwYXRlIGluIHRoZSBpbmF1Z3VyYXRpb24gb2YnXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdUb28gY2FzdWFsIGZvciBhIHNjaG9vbC13aWRlIGZhbWlseSBuZXdzbGV0dGVyLicsXG4gICAgICAgICAgJ1dhcm0gYW5kIGNsZWFyXHUyMDE0cmlnaHQgb24gdGFyZ2V0IGZvciBhIG5ld3NsZXR0ZXIhJyxcbiAgICAgICAgICAnVG9vIGNlcmVtb25pb3VzIGFuZCBzdGlmZiBmb3IgYSBzY2hvb2wgYnVsbGV0aW4uJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZ24yJyxcbiAgICAgICAgb3B0aW9uczogWyd0b3RhbGx5IGNydXNoIGJ1aWxkaW5nJywgJ2hlbHAgYnVpbGQgYW5kIHBsYW50JywgJ2V4ZWN1dGUgdGhlIGFncmljdWx0dXJhbCBhc3NlbWJseSBvZiddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ0hlYXZ5IHNsYW5nIGNsYXNoZXMgd2l0aCBhIHNjaG9vbCBuZXdzbGV0dGVyLicsXG4gICAgICAgICAgJ0JhbGFuY2VkLCBhcHByb2FjaGFibGUsIGFuZCBjbGVhciEnLFxuICAgICAgICAgICdPdmVybHkgZGVuc2UgamFyZ29uIGZvciBmYW1pbGllcyByZWFkaW5nIGEgbmV3c2xldHRlci4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdnbjMnLFxuICAgICAgICBvcHRpb25zOiBbJ1N3aW5nIGJ5IHdoZW5ldmVyJywgJ1BsZWFzZSBzdG9wIGJ5JywgJ0F0dGVuZGVlcyBhcmUgbWFuZGF0ZWQgdG8gcmVwb3J0J10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnQSBiaXQgdG9vIGxvb3NlIGZvciBhbiBvZmZpY2lhbCBzY2hvb2wgc2NoZWR1bGUuJyxcbiAgICAgICAgICAnUG9saXRlIGFuZCBjbGVhclx1MjAxNGdyZWF0IG5ld3NsZXR0ZXIgcmVnaXN0ZXIhJyxcbiAgICAgICAgICAnU291bmRzIGxpa2UgYSBzdHJpY3QgbGVnYWwgb3JkZXIgaW5zdGVhZCBvZiBhIHdlbGNvbWUuJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzbGFuZ1NoaWZ0OiB7XG4gICAgICBoZWFkbGluZTogJ1N0dWRlbnQgU3BvdGxpZ2h0IEVkaXRpb24hJyxcbiAgICAgIGRldGFpbDogJ1RoZSBlZGl0b3JzIHdhbnQgYSByZWxheGVkIHZpYmUgZm9yIFNsb3QgMVx1MjAxNHR1bmUgdGhlIFx1MjZBMSBmbGFnZ2VkIHBocmFzZSB0byBJTkZPUk1BTCEnLFxuICAgICAga2luZDogJ3Nsb3Rfc2hpZnQnLFxuICAgICAgYWZmZWN0ZWRTbG90SWQ6ICdnbjEnLFxuICAgICAgbmV3VGFyZ2V0VGllcjogMCxcbiAgICAgIHRyaWdnZXJBZnRlclR1bmVzOiAyLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dhcmRlbl9ncmFudCcsXG4gICAgdG9waWM6ICdDb21tdW5pdHkgR2FyZGVuIExhdW5jaCcsXG4gICAgY2hhbm5lbElkOiAnZ3JhbnQnLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICAnT3VyIHlvdXRoIGNvbGxlY3RpdmUgJyxcbiAgICAgIHsgc2xvdElkOiAnZ2cxJyB9LFxuICAgICAgJyBmdW5kaW5nIHRvIGVzdGFibGlzaCBhIG5laWdoYm9yaG9vZCBsZWFybmluZyBnYXJkZW4uIFRoZSBpbml0aWF0aXZlIHdpbGwgJyxcbiAgICAgIHsgc2xvdElkOiAnZ2cyJyB9LFxuICAgICAgJyBoYW5kcy1vbiBlbnZpcm9ubWVudGFsIHNjaWVuY2UgZm9yIDI0MCBtaWRkbGUgc2Nob29sIHN0dWRlbnRzLiAnLFxuICAgICAgeyBzbG90SWQ6ICdnZzMnIH0sXG4gICAgICAnIG91dGxpbmVzIG91ciBwcm9qZWN0ZWQgYnVkZ2V0IGZvciBsdW1iZXIsIHNvaWwsIGFuZCBpcnJpZ2F0aW9uLicsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2dnMScsXG4gICAgICAgIG9wdGlvbnM6IFsnaXMgaG9waW5nIHRvIHNjb3JlJywgJ2lzIGFwcGx5aW5nIGZvcicsICdyZXNwZWN0ZnVsbHkgcmVxdWVzdHMnXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdDYXN1YWwgc2xhbmcgKFwic2NvcmVcIikgdW5kZXJtaW5lcyBhIGdyYW50IHByb3Bvc2FsIScsXG4gICAgICAgICAgJ0NsZWFyLCB0aG91Z2ggYSBmb3JtYWwgcHJvcG9zYWwgY2FsbHMgZm9yIGVsZXZhdGVkIHBocmFzaW5nLicsXG4gICAgICAgICAgJ1BvbGlzaGVkLCByZXNwZWN0ZnVsLCBhbmQgaWRlYWwgZm9yIGEgZ3JhbnQgYm9hcmQhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZ2cyJyxcbiAgICAgICAgb3B0aW9uczogWydob29rIGtpZHMgdXAgd2l0aCcsICdwcm92aWRlIHN0dWRlbnRzIHdpdGgnLCAnZXhwYW5kIGVxdWl0YWJsZSBhY2Nlc3MgdG8nXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdGYXIgdG9vIGluZm9ybWFsIGZvciBmb3VuZGF0aW9uIHJldmlld2Vycy4nLFxuICAgICAgICAgICdTb2xpZCBuZXV0cmFsIHRvbmUsIGJ1dCBGb3JtYWwgbWFrZXMgYSBzdHJvbmdlciBncmFudCBjYXNlLicsXG4gICAgICAgICAgJ1ByZWNpc2UsIG9iamVjdGl2ZSwgYW5kIHBlcnN1YXNpdmUgZm9yIGEgZm9ybWFsIGdyYW50IScsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2dnMycsXG4gICAgICAgIG9wdGlvbnM6IFsnVGhlIHNoZWV0IGRvd24gYmVsb3cnLCAnVGhlIGF0dGFjaGVkIGNoYXJ0JywgJ0FwcGVuZGl4IEEgYmVsb3cnXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDEsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdXYXkgdG9vIGNoYXR0eSBmb3IgYW4gb2ZmaWNpYWwgZnVuZGluZyBkb2N1bWVudC4nLFxuICAgICAgICAgICdDbGVhciBmb3IgYSBuZXdzbGV0dGVyLCBzbGlnaHRseSBjYXN1YWwgZm9yIGEgZ3JhbnQuJyxcbiAgICAgICAgICAnU3RhbmRhcmQgZm9ybWFsIGRvY3VtZW50YXRpb24gcmVmZXJlbmNlIScsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgc2xhbmdTaGlmdDoge1xuICAgICAgaGVhZGxpbmU6ICdQbGFpbi1MYW5ndWFnZSBHcmFudCBSZXZpZXchJyxcbiAgICAgIGRldGFpbDogJ1Jldmlld2VycyBhc2tlZCBmb3IgY2xlYXJlciB0b25lIG9uIFNsb3QgMlx1MjAxNHNldCB0aGUgXHUyNkExIGZsYWdnZWQgcGhyYXNlIHRvIE5FVVRSQUwhJyxcbiAgICAgIGtpbmQ6ICdzbG90X3NoaWZ0JyxcbiAgICAgIGFmZmVjdGVkU2xvdElkOiAnZ2cyJyxcbiAgICAgIG5ld1RhcmdldFRpZXI6IDEsXG4gICAgICB0cmlnZ2VyQWZ0ZXJUdW5lczogMixcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBUT1BJQyAyOiBST0JPVElDUyBTSE9XQ0FTRSA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAncm9ib3RpY3NfY2hhdCcsXG4gICAgdG9waWM6ICdSb2JvdGljcyBTaG93Y2FzZSBOaWdodCcsXG4gICAgY2hhbm5lbElkOiAnY2hhdCcsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgICdZbyB0ZWFtISBPdXIgcm92ZXIgZmluYWxseSAnLFxuICAgICAgeyBzbG90SWQ6ICdyMScgfSxcbiAgICAgICcgb24gdGhlIG9ic3RhY2xlIGNvdXJzZSB0b2RheS4gQ29tZSB0byB0aGUgZ3ltIGF0IDYgUE0gdG8gJyxcbiAgICAgIHsgc2xvdElkOiAncjInIH0sXG4gICAgICAnIGJlZm9yZSB0aGUganVkZ2VzIHdhbGsgYXJvdW5kLiAnLFxuICAgICAgeyBzbG90SWQ6ICdyMycgfSxcbiAgICAgICdcdTIwMTR0aGVyZSB3aWxsIGJlIGZyZWUgcGl6emEgYWZ0ZXIhJyxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncjEnLFxuICAgICAgICBvcHRpb25zOiBbJ25haWxlZCBldmVyeSB0dXJuJywgJ2NvbXBsZXRlZCB0aGUgdHJpYWwgc21vb3RobHknLCAnZGVtb25zdHJhdGVkIG9wdGltYWwgYXV0b25vbW91cyBuYXZpZ2F0aW9uJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnRW5lcmdldGljIGFuZCBuYXR1cmFsIGZvciBhIHRlYW0gZ3JvdXAgY2hhdCEnLFxuICAgICAgICAgICdBIGJpdCByZXBvcnQtbGlrZSBmb3IgZnJpZW5kcyBjZWxlYnJhdGluZy4nLFxuICAgICAgICAgICdXYXkgdG9vIHJvYm90aWMgYW5kIHN0aWZmIGZvciBhIGNhc3VhbCB0ZWFtIGNoYXQhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncjInLFxuICAgICAgICBvcHRpb25zOiBbJ2NoZWVyIHVzIG9uJywgJ3N1cHBvcnQgdGhlIHJvYm90aWNzIGNsdWInLCAnb2JzZXJ2ZSBvdXIgZW5naW5lZXJpbmcgZGVtb25zdHJhdGlvbiddLFxuICAgICAgICBpbml0aWFsVGllcjogMixcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1dhcm0gYW5kIGNhc3VhbFx1MjAxNGZpdHMgcmlnaHQgaW50byBhIGdyb3VwIGNoYXQhJyxcbiAgICAgICAgICAnR29vZCBmb3IgYSBzY2hvb2wgZmx5ZXIsIHNsaWdodGx5IHN0aWZmIGZvciBmcmllbmRzLicsXG4gICAgICAgICAgJ1NvdW5kcyBsaWtlIGEgZm9ybWFsIGNvbmZlcmVuY2UgaW52aXRhdGlvbi4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdyMycsXG4gICAgICAgIG9wdGlvbnM6IFsnU2VyaW91c2x5LCBkb25cdTIwMTl0IG1pc3MgaXQnLCAnV2UgaG9wZSB0byBzZWUgeW91IHRoZXJlJywgJ1lvdXIgcHVuY3R1YWwgYXR0ZW5kYW5jZSBpcyBzdHJvbmdseSBhZHZpc2VkJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAxLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnRnJpZW5kbHkgaHlwZSB0aGF0IG1hdGNoZXMgYSBncm91cCBjaGF0IScsXG4gICAgICAgICAgJ1BvbGl0ZSBuZXdzbGV0dGVyIHNpZ24tb2ZmLCBhIGJpdCBmb3JtYWwgZm9yIGZyaWVuZHMuJyxcbiAgICAgICAgICAnU291bmRzIGxpa2UgYSBzdHJpY3QgbWFuZGF0ZSwgbm90IGFuIGludml0ZSB0byBwaXp6YSEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsYW5nU2hpZnQ6IHtcbiAgICAgIGhlYWRsaW5lOiAnTWVudG9ycyBhZGRlZCB0byB0aGUgY2hhdCEnLFxuICAgICAgZGV0YWlsOiAnS2VlcCBTbG90IDMgd2VsY29taW5nIGZvciBhZHVsdCBtZW50b3JzXHUyMDE0ZGlhbCB0aGUgXHUyNkExIGZsYWdnZWQgcGhyYXNlIHRvIE5FVVRSQUwhJyxcbiAgICAgIGtpbmQ6ICdzbG90X3NoaWZ0JyxcbiAgICAgIGFmZmVjdGVkU2xvdElkOiAncjMnLFxuICAgICAgbmV3VGFyZ2V0VGllcjogMSxcbiAgICAgIHRyaWdnZXJBZnRlclR1bmVzOiAyLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JvYm90aWNzX25ld3NsZXR0ZXInLFxuICAgIHRvcGljOiAnUm9ib3RpY3MgU2hvd2Nhc2UgTmlnaHQnLFxuICAgIGNoYW5uZWxJZDogJ25ld3NsZXR0ZXInLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICAnT3VyIG1pZGRsZSBzY2hvb2wgcm9ib3RpY3MgdGVhbSBpcyBwcm91ZCB0byAnLFxuICAgICAgeyBzbG90SWQ6ICdybjEnIH0sXG4gICAgICAnIGl0cyBzcHJpbmcgc2hvd2Nhc2UgdGhpcyBUaHVyc2RheSBhdCA2OjAwIFBNLiBHdWVzdHMgd2lsbCBzZWUgc3R1ZGVudC1idWlsdCBib3RzICcsXG4gICAgICB7IHNsb3RJZDogJ3JuMicgfSxcbiAgICAgICcgdGltZWQgbWF6ZSBjaGFsbGVuZ2VzIGluIHRoZSBneW1uYXNpdW0uICcsXG4gICAgICB7IHNsb3RJZDogJ3JuMycgfSxcbiAgICAgICcgaXMgZnJlZSBmb3IgYWxsIHN0dWRlbnRzIGFuZCBmYW1pbGllcy4nLFxuICAgIF0sXG4gICAgc2xvdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdybjEnLFxuICAgICAgICBvcHRpb25zOiBbJ2ZsZXggdGhlaXIgd2lsZCBidWlsZHMgYXQnLCAncHJlc2VudCB0aGVpciBsYXRlc3QgcHJvamVjdHMgYXQnLCAnY29udmVuZSBhIGZvcm1hbCBzeW1wb3NpdW0gZmVhdHVyaW5nJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAwLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnU2xhbmcgKFwiZmxleCB0aGVpciB3aWxkIGJ1aWxkc1wiKSBjbGFzaGVzIHdpdGggYSBzY2hvb2wgbmV3c2xldHRlci4nLFxuICAgICAgICAgICdDbGVhciwgcHJvdWQsIGFuZCBiYWxhbmNlZFx1MjAxNHBlcmZlY3QgbmV3c2xldHRlciB0b25lIScsXG4gICAgICAgICAgJ1dheSB0b28gYWNhZGVtaWMgYW5kIHN0aWZmIGZvciBhIHNjaG9vbCBmYW1pbHkgdXBkYXRlLicsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JuMicsXG4gICAgICAgIG9wdGlvbnM6IFsnem9vbSB0aHJvdWdoJywgJ25hdmlnYXRlJywgJ2V4ZWN1dGUgYWxnb3JpdGhtaWMgdHJhdmVyc2FsIG9mJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnQSBsaXR0bGUgdG9vIHBsYXlmdWwvY2FzdWFsIGZvciBhbiBvZmZpY2lhbCBidWxsZXRpbi4nLFxuICAgICAgICAgICdDcmlzcCwgY2xlYXIsIGFuZCBhY2Nlc3NpYmxlIGZvciBhbGwgcmVhZGVycyEnLFxuICAgICAgICAgICdEZW5zZSB0ZWNobmljYWwgamFyZ29uIGJyZWFrcyBuZXdzbGV0dGVyIHJlYWRhYmlsaXR5LicsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3JuMycsXG4gICAgICAgIG9wdGlvbnM6IFsnR2V0dGluZyBpbicsICdBZG1pc3Npb24nLCAnUmVtdW5lcmF0aW9uIGZvciBlbnRyeSddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1RvbyBjb252ZXJzYXRpb25hbCBmb3IgYSBzY2hvb2wgYW5ub3VuY2VtZW50LicsXG4gICAgICAgICAgJ0NsZWFuLCBzdGFuZGFyZCBuZXdzbGV0dGVyIHBocmFzaW5nIScsXG4gICAgICAgICAgJ1VubmVjZXNzYXJpbHkgY29tcGxleCBsZWdhbGlzdGljIHdvcmRpbmcuJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzbGFuZ1NoaWZ0OiB7XG4gICAgICBoZWFkbGluZTogJ1ByZXNzIFJlbGVhc2UgVXBncmFkZSEnLFxuICAgICAgZGV0YWlsOiAnTG9jYWwgcGFwZXIgcGlja2VkIHVwIHRoZSBzdG9yeVx1MjAxNHR1bmUgdGhlIHdob2xlIGRyYWZ0IHRvIEZPUk1BTCEnLFxuICAgICAga2luZDogJ2NoYW5uZWxfc2hpZnQnLFxuICAgICAgbmV3VGFyZ2V0VGllcjogMixcbiAgICAgIHRyaWdnZXJBZnRlclR1bmVzOiAyLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3JvYm90aWNzX2dyYW50JyxcbiAgICB0b3BpYzogJ1JvYm90aWNzIFNob3djYXNlIE5pZ2h0JyxcbiAgICBjaGFubmVsSWQ6ICdncmFudCcsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgICdUaGlzIHByb3Bvc2FsIHNlZWtzIGVxdWlwbWVudCBmdW5kaW5nIHRvICcsXG4gICAgICB7IHNsb3RJZDogJ3JnMScgfSxcbiAgICAgICcgb3VyIGFmdGVyLXNjaG9vbCByb2JvdGljcyBjdXJyaWN1bHVtLiBXaXRoIHVwZ3JhZGVkIHNlbnNvcnMsIHN0dWRlbnRzIGNhbiAnLFxuICAgICAgeyBzbG90SWQ6ICdyZzInIH0sXG4gICAgICAnIHJlYWwtd29ybGQgYXV0b21hdGlvbiBwcm9ibGVtcyBjb2xsYWJvcmF0aXZlbHkuICcsXG4gICAgICB7IHNsb3RJZDogJ3JnMycgfSxcbiAgICAgICcsIDkyJSBvZiBwYXN0IHBhcnRpY2lwYW50cyBlbnJvbGxlZCBpbiBhZHZhbmNlZCBTVEVNIGNvdXJzZXMuJyxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAncmcxJyxcbiAgICAgICAgb3B0aW9uczogWydsZXZlbCB1cCcsICdpbXByb3ZlIGFuZCBncm93JywgJ21vZGVybml6ZSBhbmQgZXhwYW5kJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAwLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnR2FtaW5nIHNsYW5nIChcImxldmVsIHVwXCIpIGNsYXNoZXMgaW4gYSBmb3JtYWwgZ3JhbnQuJyxcbiAgICAgICAgICAnQ2xlYXIsIHRob3VnaCBGb3JtYWwgY2FycmllcyBzdHJvbmdlciBwcm9mZXNzaW9uYWwgd2VpZ2h0LicsXG4gICAgICAgICAgJ1ByZWNpc2UsIGF1dGhvcml0YXRpdmUgZ3JhbnQgbGFuZ3VhZ2UhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmcyJyxcbiAgICAgICAgb3B0aW9uczogWydtZXNzIGFyb3VuZCB3aXRoJywgJ3dvcmsgdG9nZXRoZXIgb24nLCAnZGVzaWduIGFuZCB0ZXN0IHNvbHV0aW9ucyBmb3InXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdUb28gY2FzdWFsXHUyMDE0bWFrZXMgdGhlIHByb2dyYW0gc291bmQgdW5mb2N1c2VkLicsXG4gICAgICAgICAgJ0dvb2QgbmV1dHJhbCB3b3JkaW5nLCBidXQgRm9ybWFsIGlzIG1vcmUgcmlnb3JvdXMuJyxcbiAgICAgICAgICAnU3BlY2lmaWMgYW5kIHByb2Zlc3Npb25hbFx1MjAxNGlkZWFsIGZvciBncmFudCByZXZpZXdlcnMhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAncmczJyxcbiAgICAgICAgb3B0aW9uczogWydObyBjYXAsIGNoZWNrIHRoaXMgb3V0JywgJ0FzIGEgaGVscGZ1bCBub3RlJywgJ0FjY29yZGluZyB0byBsb25naXR1ZGluYWwgZGF0YSddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ0ludGVybmV0IHNsYW5nIGNvbXBsZXRlbHkgYnJlYWtzIGZvcm1hbCBwcm9wb3NhbCB0b25lIScsXG4gICAgICAgICAgJ1BvbGl0ZSwgYnV0IHRvbyBjb252ZXJzYXRpb25hbCBmb3IgY2l0aW5nIGV2aWRlbmNlLicsXG4gICAgICAgICAgJ0NyZWRpYmxlLCBvYmplY3RpdmUgZm9ybWFsIHBocmFzaW5nIScsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgc2xhbmdTaGlmdDoge1xuICAgICAgaGVhZGxpbmU6ICdDb21tdW5pdHkgQm9hcmQgUSZBIScsXG4gICAgICBkZXRhaWw6ICdLZWVwIFNsb3QgMSBhcHByb2FjaGFibGVcdTIwMTRzaGlmdCB0aGUgXHUyNkExIGZsYWdnZWQgcGhyYXNlIHRvIE5FVVRSQUwhJyxcbiAgICAgIGtpbmQ6ICdzbG90X3NoaWZ0JyxcbiAgICAgIGFmZmVjdGVkU2xvdElkOiAncmcxJyxcbiAgICAgIG5ld1RhcmdldFRpZXI6IDEsXG4gICAgICB0cmlnZ2VyQWZ0ZXJUdW5lczogMixcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBUT1BJQyAzOiBMSUJSQVJZIE1FRElBIExBQiA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnbGlicmFyeV9jaGF0JyxcbiAgICB0b3BpYzogJ0xpYnJhcnkgTWVkaWEgTGFiJyxcbiAgICBjaGFubmVsSWQ6ICdjaGF0JyxcbiAgICBzZWdtZW50czogW1xuICAgICAgJ0hlYWRzIHVwISBUaGUgbGlicmFyeSBpcyAnLFxuICAgICAgeyBzbG90SWQ6ICdsMScgfSxcbiAgICAgICcgd2l0aCBjb3p5IGJvb3RocyBhbmQgYnJhbmQtbmV3IGVkaXRpbmcgdGFibGV0cy4gWW91IGNhbiAnLFxuICAgICAgeyBzbG90SWQ6ICdsMicgfSxcbiAgICAgICcgYWZ0ZXIgc2Nob29sIHN0YXJ0aW5nIE1vbmRheS4gJyxcbiAgICAgIHsgc2xvdElkOiAnbDMnIH0sXG4gICAgICAnIGlmIHlvdSB3YW50IHRvIHJlc2VydmUgYSBib290aCB3aXRoIG1lIScsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2wxJyxcbiAgICAgICAgb3B0aW9uczogWydnZXR0aW5nIGEgaHVnZSBnbG93LXVwJywgJ3JlY2VpdmluZyBhIG1ham9yIHJlbW9kZWwnLCAndW5kZXJnb2luZyBjb21wcmVoZW5zaXZlIGFyY2hpdGVjdHVyYWwgbW9kZXJuaXphdGlvbiddLFxuICAgICAgICBpbml0aWFsVGllcjogMixcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ0Z1biwgbGl2ZWx5IHBocmFzaW5nIG1hZGUgZm9yIGEgc3R1ZGVudCBncm91cCBjaGF0IScsXG4gICAgICAgICAgJ0NsZWFuIGFuZCBjbGVhciwgZmVlbHMgbW9yZSBsaWtlIGEgc2Nob29sIG5ld3NsZXR0ZXIuJyxcbiAgICAgICAgICAnV2F5IHRvbyBzdGlmZiBhbmQgd29yZHkgZm9yIHRleHRpbmcgZnJpZW5kcyEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsMicsXG4gICAgICAgIG9wdGlvbnM6IFsndHJ5IG91dCB0aGUgbmV3IGdlYXInLCAndXNlIHRoZSB1cGRhdGVkIGVxdWlwbWVudCcsICd1dGlsaXplIHRoZSBuZXdseSBwcm9jdXJlZCBkaWdpdGFsIGFwcGFyYXR1cyddLFxuICAgICAgICBpbml0aWFsVGllcjogMixcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1JlbGF4ZWQgYW5kIG5hdHVyYWwgZm9yIGEgZ3JvdXAgY2hhdCEnLFxuICAgICAgICAgICdCYWxhbmNlZCBuZXdzbGV0dGVyIHdvcmRpbmcuJyxcbiAgICAgICAgICAnUm9ib3RpYyBqYXJnb24gY2xhc2hlcyB3aXRoIGEgZnJpZW5kbHkgY2hhdCEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsMycsXG4gICAgICAgIG9wdGlvbnM6IFsnVGV4dCBtZSBiYWNrJywgJ1BsZWFzZSBsZXQgbWUga25vdycsICdUcmFuc21pdCB5b3VyIGNvbmZpcm1hdGlvbiBwcm9tcHRseSddLFxuICAgICAgICBpbml0aWFsVGllcjogMSxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ0Nhc3VhbCBhbmQgZGlyZWN0XHUyMDE0cGVyZmVjdCBmb3IgYSBjaGF0IScsXG4gICAgICAgICAgJ0EgdG91Y2ggZm9ybWFsIGZvciBjbG9zZSBjbGFzc21hdGVzLicsXG4gICAgICAgICAgJ1JlYWRzIGxpa2UgYSBjb3Jwb3JhdGUgZGlyZWN0aXZlLCBub3QgYSBmcmllbmQhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzbGFuZ1NoaWZ0OiB7XG4gICAgICBoZWFkbGluZTogJ0xpYnJhcmlhbiBqb2luZWQgdGhlIHRocmVhZCEnLFxuICAgICAgZGV0YWlsOiAnQXVkaWVuY2Ugc2hpZnRlZDoga2VlcCB0aGUgd2hvbGUgbWVzc2FnZSBORVVUUkFMIGFuZCBjbGVhci4nLFxuICAgICAga2luZDogJ2NoYW5uZWxfc2hpZnQnLFxuICAgICAgbmV3VGFyZ2V0VGllcjogMSxcbiAgICAgIHRyaWdnZXJBZnRlclR1bmVzOiAyLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2xpYnJhcnlfbmV3c2xldHRlcicsXG4gICAgdG9waWM6ICdMaWJyYXJ5IE1lZGlhIExhYicsXG4gICAgY2hhbm5lbElkOiAnbmV3c2xldHRlcicsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgICdCZWdpbm5pbmcgTW9uZGF5LCBzdHVkZW50cyBjYW4gZXhwbG9yZSBvdXIgJyxcbiAgICAgIHsgc2xvdElkOiAnbG4xJyB9LFxuICAgICAgJyBMaWJyYXJ5IE1lZGlhIExhYi4gVGhlIHVwZGF0ZWQgc3BhY2UgZmVhdHVyZXMgcXVpZXQgc3R1ZHkgYm9vdGhzIGFuZCAnLFxuICAgICAgeyBzbG90SWQ6ICdsbjInIH0sXG4gICAgICAnIGZvciB2aWRlbyBhbmQgYXVkaW8gcHJvamVjdHMuICcsXG4gICAgICB7IHNsb3RJZDogJ2xuMycgfSxcbiAgICAgICcgYSBicmllZiBvcmllbnRhdGlvbiBiZWZvcmUgY2hlY2tpbmcgb3V0IHRhYmxldHMuJyxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbG4xJyxcbiAgICAgICAgb3B0aW9uczogWydzdXBlciBzaWNrJywgJ25ld2x5IHJlbm92YXRlZCcsICdleHRlbnNpdmVseSByZWZ1cmJpc2hlZCddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1NsYW5nIChcInN1cGVyIHNpY2tcIikgYnJlYWtzIHNjaG9vbCBuZXdzbGV0dGVyIHRvbmUhJyxcbiAgICAgICAgICAnQ3Jpc3AsIHVwYmVhdCwgYW5kIGNsZWFyIGZvciBmYW1pbGllcyBhbmQgc3R1ZGVudHMhJyxcbiAgICAgICAgICAnU2xpZ2h0bHkgc3RpZmYgZm9yIGFuIGV2ZXJ5ZGF5IHNjaG9vbCBidWxsZXRpbi4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsbjInLFxuICAgICAgICBvcHRpb25zOiBbJ2F3ZXNvbWUgY3JlYXRpdmUgdG95cycsICdtb2Rlcm4gZGlnaXRhbCB0b29scycsICdzcGVjaWFsaXplZCBtdWx0aW1lZGlhIGluc3RydW1lbnRhdGlvbiddLFxuICAgICAgICBpbml0aWFsVGllcjogMixcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1RvbyBjYXN1YWxcdTIwMTRtYWtlcyBzY2hvb2wgZXF1aXBtZW50IHNvdW5kIGxpa2UgZ2FtZXMuJyxcbiAgICAgICAgICAnQ2xlYXIgYW5kIGFjY2Vzc2libGVcdTIwMTRpZGVhbCBuZXdzbGV0dGVyIHRvbmUhJyxcbiAgICAgICAgICAnT3Zlcmx5IHRlY2huaWNhbCBwaHJhc2luZyBmb3IgYSBmYW1pbHkgbmV3c2xldHRlci4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsbjMnLFxuICAgICAgICBvcHRpb25zOiBbJ0p1c3QgYnJlZXplIHRocm91Z2gnLCAnU3R1ZGVudHMgd2lsbCBjb21wbGV0ZScsICdQYXRyb25zIGFyZSBvYmxpZ2F0ZWQgdG8gZnVsZmlsbCddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1RvbyBicmVlenkgZm9yIGEgbGlicmFyeSBwb2xpY3kgcmVtaW5kZXIuJyxcbiAgICAgICAgICAnQ2xlYXIsIHBvbGl0ZSwgYW5kIGJhbGFuY2VkIScsXG4gICAgICAgICAgJ1NvdW5kcyBvdmVybHkgaGFyc2ggYW5kIGJ1cmVhdWNyYXRpYy4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsYW5nU2hpZnQ6IHtcbiAgICAgIGhlYWRsaW5lOiAnQ2FzdWFsIFN0dWRlbnQgVGFrZW92ZXIhJyxcbiAgICAgIGRldGFpbDogJ0tlZXAgU2xvdCAxIHBsYXlmdWwgZm9yIHRoZSBzdHVkZW50IGNvbHVtblx1MjAxNGRpYWwgdGhlIFx1MjZBMSBwaHJhc2UgdG8gSU5GT1JNQUwhJyxcbiAgICAgIGtpbmQ6ICdzbG90X3NoaWZ0JyxcbiAgICAgIGFmZmVjdGVkU2xvdElkOiAnbG4xJyxcbiAgICAgIG5ld1RhcmdldFRpZXI6IDAsXG4gICAgICB0cmlnZ2VyQWZ0ZXJUdW5lczogMixcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdsaWJyYXJ5X2dyYW50JyxcbiAgICB0b3BpYzogJ0xpYnJhcnkgTWVkaWEgTGFiJyxcbiAgICBjaGFubmVsSWQ6ICdncmFudCcsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgICdSZW5vdmF0aW5nIHRoZSBzY2hvb2wgbWVkaWEgY2VudGVyIHdpbGwgJyxcbiAgICAgIHsgc2xvdElkOiAnbGcxJyB9LFxuICAgICAgJyBkaWdpdGFsIGxpdGVyYWN5IGFjcm9zcyBncmFkZXMgc2l4IHRocm91Z2ggZWlnaHQuICcsXG4gICAgICB7IHNsb3RJZDogJ2xnMicgfSxcbiAgICAgICcsIHN0dWRlbnRzIHdpbGwgY29sbGFib3JhdGUgb24gZG9jdW1lbnRhcnkgYW5kIHJlc2VhcmNoIHByb2plY3RzLiAnLFxuICAgICAgeyBzbG90SWQ6ICdsZzMnIH0sXG4gICAgICAnIHRoZSBjb21taXR0ZWVcdTIwMTlzIGNvbnNpZGVyYXRpb24gb2YgdGhpcyBjYXBpdGFsIHJlcXVlc3QuJyxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbGcxJyxcbiAgICAgICAgb3B0aW9uczogWyd0b3RhbGx5IGJvb3N0JywgJ3N0cmVuZ3RoZW4nLCAnc2lnbmlmaWNhbnRseSBhZHZhbmNlJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAwLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnQ2FzdWFsIGZpbGxlciAoXCJ0b3RhbGx5XCIpIHdlYWtlbnMgYSBmb3JtYWwgZ3JhbnQhJyxcbiAgICAgICAgICAnQ2xlYXIsIHRob3VnaCBGb3JtYWwgY2FycmllcyBzdHJvbmdlciBpbXBhY3QuJyxcbiAgICAgICAgICAnU3Ryb25nLCBwcmVjaXNlIGZvcm1hbCBsYW5ndWFnZSEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdsZzInLFxuICAgICAgICBvcHRpb25zOiBbJ1BsdXMsIG9uIHRvcCBvZiB0aGF0JywgJ0luIGFkZGl0aW9uJywgJ0Z1cnRoZXJtb3JlJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAwLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnQ29udmVyc2F0aW9uYWwgdHJhbnNpdGlvbiBjbGFzaGVzIGluIGEgcHJvcG9zYWwuJyxcbiAgICAgICAgICAnQ2xlYW4gbmV1dHJhbCB0cmFuc2l0aW9uOyBGb3JtYWwgaXMgZXZlbiBzaGFycGVyLicsXG4gICAgICAgICAgJ0NsYXNzaWMgZm9ybWFsIHRyYW5zaXRpb24gZm9yIHByb2Zlc3Npb25hbCB3cml0aW5nIScsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2xnMycsXG4gICAgICAgIG9wdGlvbnM6IFsnQmlnIHRoYW5rcyBmb3InLCAnV2UgYXBwcmVjaWF0ZScsICdXZSByZXNwZWN0ZnVsbHkgYXBwcmVjaWF0ZSddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1dheSB0b28gaW5mb3JtYWwgZm9yIGFkZHJlc3NpbmcgYSBmb3VuZGF0aW9uIGJvYXJkIScsXG4gICAgICAgICAgJ1BvbGl0ZSwgeWV0IGEgZm9ybWFsIGNsb3NpbmcgZml0cyBhIGdyYW50IGJlc3QuJyxcbiAgICAgICAgICAnQ291cnRlb3VzLCBmb3JtYWwgY2xvc2luZyBmb3IgYSBncmFudCBwcm9wb3NhbCEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsYW5nU2hpZnQ6IHtcbiAgICAgIGhlYWRsaW5lOiAnQnJpZWYgRXhlY3V0aXZlIFN1bW1hcnkhJyxcbiAgICAgIGRldGFpbDogJ0JvYXJkIHdhbnRzIHNpbXBsZXIgd29yZGluZyBvbiBTbG90IDJcdTIwMTR0dW5lIHRoZSBcdTI2QTEgcGhyYXNlIHRvIE5FVVRSQUwhJyxcbiAgICAgIGtpbmQ6ICdzbG90X3NoaWZ0JyxcbiAgICAgIGFmZmVjdGVkU2xvdElkOiAnbGcyJyxcbiAgICAgIG5ld1RhcmdldFRpZXI6IDEsXG4gICAgICB0cmlnZ2VyQWZ0ZXJUdW5lczogMixcbiAgICB9LFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PSBUT1BJQyA0OiBTT0xBUiBCSUtFLVJBQ0sgSU5JVElBVElWRSA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnc29sYXJfY2hhdCcsXG4gICAgdG9waWM6ICdTb2xhciBCaWtlLVJhY2sgSW5pdGlhdGl2ZScsXG4gICAgY2hhbm5lbElkOiAnY2hhdCcsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgICdHb29kIG5ld3MsIGJpa2VycyEgT3VyIHNjaG9vbCBpcyAnLFxuICAgICAgeyBzbG90SWQ6ICdzMScgfSxcbiAgICAgICcgY292ZXJlZCByYWNrcyB3aXRoIHNvbGFyIGxpZ2h0cyByaWdodCBieSB0aGUgbm9ydGggZ2F0ZS4gTm8gbW9yZSAnLFxuICAgICAgeyBzbG90SWQ6ICdzMicgfSxcbiAgICAgICcgd2hlbiBwcmFjdGljZSBlbmRzIGxhdGUhICcsXG4gICAgICB7IHNsb3RJZDogJ3MzJyB9LFxuICAgICAgJyBpZiB5b3UgcmlkZSB0byBzY2hvb2wgbmV4dCB3ZWVrLicsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3MxJyxcbiAgICAgICAgb3B0aW9uczogWydwdXR0aW5nIGluJywgJ2luc3RhbGxpbmcnLCAnY29tbWlzc2lvbmluZyB0aGUgZGVwbG95bWVudCBvZiddLFxuICAgICAgICBpbml0aWFsVGllcjogMixcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ0V2ZXJ5ZGF5IGFuZCBicmVlenlcdTIwMTRncmVhdCBmb3IgYSBncm91cCBjaGF0IScsXG4gICAgICAgICAgJ0NsZWFyIGFuZCBuZXV0cmFsLCBtb3JlIGxpa2UgYSBidWxsZXRpbi4nLFxuICAgICAgICAgICdXYXkgdG9vIGJ1cmVhdWNyYXRpYyBmb3IgYSBzdHVkZW50IGNoYXQhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczInLFxuICAgICAgICBvcHRpb25zOiBbJ2Z1bWJsaW5nIGluIHRoZSBkYXJrJywgJ3N0cnVnZ2xpbmcgd2l0aCBsb3cgdmlzaWJpbGl0eScsICduYXZpZ2F0aW5nIHVuaWxsdW1pbmF0ZWQgYmljeWNsZSBzdG9yYWdlJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnUmVsYXRhYmxlIGFuZCBjYXN1YWxcdTIwMTRwZXJmZWN0IGZvciBmcmllbmRzIScsXG4gICAgICAgICAgJ1BvbGlzaGVkIG5ld3NsZXR0ZXIgcGhyYXNpbmcuJyxcbiAgICAgICAgICAnQ29taWNhbGx5IHN0aWZmIGZvciBhIHF1aWNrIGdyb3VwIGNoYXQhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczMnLFxuICAgICAgICBvcHRpb25zOiBbJ0dpdmUgdGhlbSBhIHNwaW4nLCAnQmUgc3VyZSB0byB1c2UgdGhlbScsICdQbGVhc2UgdXRpbGl6ZSB0aGUgZGVzaWduYXRlZCByYWNrcyddLFxuICAgICAgICBpbml0aWFsVGllcjogMSxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1BsYXlmdWwgYmlrZSBwdW4gZml0cyBhIGZyaWVuZGx5IGNoYXQhJyxcbiAgICAgICAgICAnUG9saXRlIG5ld3NsZXR0ZXIgcmVtaW5kZXIuJyxcbiAgICAgICAgICAnU291bmRzIGxpa2UgYSBwYXJraW5nIGVuZm9yY2VtZW50IHNpZ24hJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBzbGFuZ1NoaWZ0OiB7XG4gICAgICBoZWFkbGluZTogJ0Jpa2UgU2FmZXR5IEFkdmlzb3Igam9pbmVkIScsXG4gICAgICBkZXRhaWw6ICdTd2l0Y2ggdGhlIFx1MjZBMSBmbGFnZ2VkIFNsb3QgMyB0byBORVVUUkFMIGZvciBjbGVhciBzYWZldHkgZ3VpZGFuY2UhJyxcbiAgICAgIGtpbmQ6ICdzbG90X3NoaWZ0JyxcbiAgICAgIGFmZmVjdGVkU2xvdElkOiAnczMnLFxuICAgICAgbmV3VGFyZ2V0VGllcjogMSxcbiAgICAgIHRyaWdnZXJBZnRlclR1bmVzOiAyLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NvbGFyX25ld3NsZXR0ZXInLFxuICAgIHRvcGljOiAnU29sYXIgQmlrZS1SYWNrIEluaXRpYXRpdmUnLFxuICAgIGNoYW5uZWxJZDogJ25ld3NsZXR0ZXInLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICAnVG8gZW5jb3VyYWdlIHNhZmUsIGVjby1mcmllbmRseSBjb21tdXRpbmcsIHRoZSBjYW1wdXMgaGFzICcsXG4gICAgICB7IHNsb3RJZDogJ3NuMScgfSxcbiAgICAgICcgYSBzb2xhci1saXQgYmljeWNsZSBzaGVsdGVyIG5lYXIgdGhlIG5vcnRoIGVudHJhbmNlLiBUaGUgbW90aW9uLWFjdGl2YXRlZCBMRURzICcsXG4gICAgICB7IHNsb3RJZDogJ3NuMicgfSxcbiAgICAgICcgYWZ0ZXJub29uIHBpY2t1cHMgZHVyaW5nIGRhcmtlciB3aW50ZXIgbW9udGhzLiAnLFxuICAgICAgeyBzbG90SWQ6ICdzbjMnIH0sXG4gICAgICAnIHRvIGxvY2sgYmljeWNsZXMgc2VjdXJlbHkgZWFjaCBtb3JuaW5nLicsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3NuMScsXG4gICAgICAgIG9wdGlvbnM6IFsnaG9va2VkIHVwJywgJ2FkZGVkJywgJ2ltcGxlbWVudGVkJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAwLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnVG9vIHNsYW5neSBmb3IgYSBzY2hvb2wtd2lkZSBuZXdzbGV0dGVyLicsXG4gICAgICAgICAgJ0NsZWFyLCB3YXJtLCBhbmQgbmF0dXJhbCBmb3IgZmFtaWxpZXMhJyxcbiAgICAgICAgICAnU2xpZ2h0bHkgc3RpZmYgY29tcGFyZWQgdG8gZXZlcnlkYXkgYnVsbGV0aW4gcHJvc2UuJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnc24yJyxcbiAgICAgICAgb3B0aW9uczogWydtYWtlIHRoaW5ncyB3YXkgYnJpZ2h0ZXIgZm9yJywgJ2ltcHJvdmUgdmlzaWJpbGl0eSBmb3InLCAnb3B0aW1pemUgbm9jdHVybmFsIGlsbHVtaW5hdGlvbiBkdXJpbmcnXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdDYXN1YWwgcGhyYXNpbmcgKFwid2F5IGJyaWdodGVyXCIpIGZlZWxzIHRvbyBjaGF0dHkuJyxcbiAgICAgICAgICAnQ3Jpc3AsIGNsZWFyLCBhbmQgaW5mb3JtYXRpdmVcdTIwMTRncmVhdCBuZXdzbGV0dGVyIHJlZ2lzdGVyIScsXG4gICAgICAgICAgJ092ZXJseSB0ZWNobmljYWwgamFyZ29uIGZvciBwYXJlbnRzIGFuZCBzdHVkZW50cy4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzbjMnLFxuICAgICAgICBvcHRpb25zOiBbJ0Rvblx1MjAxOXQgZm9yZ2V0JywgJ1BsZWFzZSByZW1pbmQgc3R1ZGVudHMnLCAnR3VhcmRpYW5zIG11c3QgaW5zdHJ1Y3QgcHVwaWxzJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnQSBiaXQgaW5mb3JtYWwgZm9yIGEgZmFtaWx5IHNhZmV0eSBub3RlLicsXG4gICAgICAgICAgJ0NvdXJ0ZW91cyBhbmQgYmFsYW5jZWQgbmV3c2xldHRlciB0b25lIScsXG4gICAgICAgICAgJ1N0aWZmIGFuZCBvdXRkYXRlZCAoXCJwdXBpbHNcIikgZm9yIGEgbW9kZXJuIHNjaG9vbCBuZXdzbGV0dGVyLicsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgc2xhbmdTaGlmdDoge1xuICAgICAgaGVhZGxpbmU6ICdDaXR5IENvdW5jaWwgRmVhdHVyZSEnLFxuICAgICAgZGV0YWlsOiAnVGhlIGNpdHkgd2FudHMgdG8gcmVwcmludCB0aGlzXHUyMDE0dHVuZSB0aGUgd2hvbGUgZHJhZnQgdG8gRk9STUFMIScsXG4gICAgICBraW5kOiAnY2hhbm5lbF9zaGlmdCcsXG4gICAgICBuZXdUYXJnZXRUaWVyOiAyLFxuICAgICAgdHJpZ2dlckFmdGVyVHVuZXM6IDIsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAnc29sYXJfZ3JhbnQnLFxuICAgIHRvcGljOiAnU29sYXIgQmlrZS1SYWNrIEluaXRpYXRpdmUnLFxuICAgIGNoYW5uZWxJZDogJ2dyYW50JyxcbiAgICBzZWdtZW50czogW1xuICAgICAgJ0luc3RhbGxpbmcgYSBzb2xhci1wb3dlcmVkIGJpY3ljbGUgY2Fub3B5IHdpbGwgJyxcbiAgICAgIHsgc2xvdElkOiAnc2cxJyB9LFxuICAgICAgJyBzdHVkZW50IHNhZmV0eSBhbmQgY2xlYW4gdHJhbnNpdCBnb2Fscy4gQ2xlYW4gZW5lcmd5IHBhbmVscyAnLFxuICAgICAgeyBzbG90SWQ6ICdzZzInIH0sXG4gICAgICAnIG9uZ29pbmcgZWxlY3RyaWNpdHkgY29zdHMgd2hpbGUgZGVtb25zdHJhdGluZyByZW5ld2FibGUgZGVzaWduLiAnLFxuICAgICAgeyBzbG90SWQ6ICdzZzMnIH0sXG4gICAgICAnLCB3ZSBwcm9qZWN0IGEgMzUlIGluY3JlYXNlIGluIGRhaWx5IHN0dWRlbnQgcmlkZXJzaGlwLicsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ3NnMScsXG4gICAgICAgIG9wdGlvbnM6IFsnYmUgYSBodWdlIHdpbiBmb3InLCAnc3VwcG9ydCBib3RoJywgJ3NpbXVsdGFuZW91c2x5IGFkdmFuY2UnXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdUb28gY2FzdWFsIChcImh1Z2Ugd2luXCIpIGZvciBhIGZvcm1hbCBncmFudCBwcm9wb3NhbC4nLFxuICAgICAgICAgICdDbGVhciBuZXV0cmFsIHRvbmUsIHRob3VnaCBGb3JtYWwgaXMgc3Ryb25nZXIuJyxcbiAgICAgICAgICAnUG9saXNoZWQsIGNvbmNpc2UgZm9ybWFsIGxhbmd1YWdlIScsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3NnMicsXG4gICAgICAgIG9wdGlvbnM6IFsnd2lwZSBvdXQnLCAncmVkdWNlJywgJ2VsaW1pbmF0ZSddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ0luZm9ybWFsIGlkaW9tIChcIndpcGUgb3V0XCIpIGNsYXNoZXMgaW4gYSBidWRnZXQgc2VjdGlvbi4nLFxuICAgICAgICAgICdDbGVhciBuZXV0cmFsIHZlcmI7IEZvcm1hbCBpcyBtb3JlIGV4YWN0IGhlcmUuJyxcbiAgICAgICAgICAnQ3Jpc3AsIG9iamVjdGl2ZSBmb3JtYWwgdmVyYiEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzZzMnLFxuICAgICAgICBvcHRpb25zOiBbJ0hvbmVzdGx5LCB3ZSBiZXQnLCAnQmFzZWQgb24gb3VyIHN1cnZleScsICdCYXNlZCBvbiBiYXNlbGluZSBjb21tdXRlciBtZXRyaWNzJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAwLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnQ2FzdWFsIGd1ZXNzd29yayBicmVha3MgZ3JhbnQgY3JlZGliaWxpdHkhJyxcbiAgICAgICAgICAnR29vZCBuZXdzbGV0dGVyIHBocmFzaW5nLCBsZXNzIGZvcm1hbCB0aGFuIGEgZ3JhbnQuJyxcbiAgICAgICAgICAnRGF0YS1kcml2ZW4sIHByb2Zlc3Npb25hbCBncmFudCBwaHJhc2luZyEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsYW5nU2hpZnQ6IHtcbiAgICAgIGhlYWRsaW5lOiAnQWNjZXNzaWJsZSBTdW1tYXJ5IFJlcXVlc3QhJyxcbiAgICAgIGRldGFpbDogJ0RpYWwgdGhlIFx1MjZBMSBmbGFnZ2VkIFNsb3QgMyB0byBORVVUUkFMIGZvciBwdWJsaWMgdG93bi1oYWxsIHNsaWRlcyEnLFxuICAgICAga2luZDogJ3Nsb3Rfc2hpZnQnLFxuICAgICAgYWZmZWN0ZWRTbG90SWQ6ICdzZzMnLFxuICAgICAgbmV3VGFyZ2V0VGllcjogMSxcbiAgICAgIHRyaWdnZXJBZnRlclR1bmVzOiAyLFxuICAgIH0sXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09IFRPUElDIDU6IE5FSUdIQk9SSE9PRCBNVVJBTCA9PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnbXVyYWxfY2hhdCcsXG4gICAgdG9waWM6ICdOZWlnaGJvcmhvb2QgTXVyYWwgUHJvamVjdCcsXG4gICAgY2hhbm5lbElkOiAnY2hhdCcsXG4gICAgc2VnbWVudHM6IFtcbiAgICAgICdQYWludCBjcmV3ISBXZSBhcmUgJyxcbiAgICAgIHsgc2xvdElkOiAnbTEnIH0sXG4gICAgICAnIHRoZSBnaWFudCByaXZlciBtdXJhbCBvbiBFbG0gU3RyZWV0IHRoaXMgU3VuZGF5LiBXZWFyIGFuIG9sZCBob29kaWUgdW5sZXNzIHlvdSB3YW50ICcsXG4gICAgICB7IHNsb3RJZDogJ20yJyB9LFxuICAgICAgJyBhbGwgb3ZlciB5b3VyIGZhdm9yaXRlIHNsZWV2ZXMuICcsXG4gICAgICB7IHNsb3RJZDogJ20zJyB9LFxuICAgICAgJyBpZiB5b3UgY2FuIGJyaW5nIGV4dHJhIHJvbGxlcnMhJyxcbiAgICBdLFxuICAgIHNsb3RzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTEnLFxuICAgICAgICBvcHRpb25zOiBbJ2tpY2tpbmcgb2ZmJywgJ2JlZ2lubmluZyB3b3JrIG9uJywgJ2luaXRpYXRpbmcgdGhlIGFydGlzdGljIGV4ZWN1dGlvbiBvZiddLFxuICAgICAgICBpbml0aWFsVGllcjogMixcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1VwYmVhdCBhbmQgY2FzdWFsXHUyMDE0bWF0Y2hlcyBhIGNyZXcgZ3JvdXAgY2hhdCEnLFxuICAgICAgICAgICdQb2xpc2hlZCBuZXdzbGV0dGVyIHN0eWxlLicsXG4gICAgICAgICAgJ1dheSB0b28gZm9ybWFsIGZvciB0ZXh0aW5nIGZyaWVuZHMhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTInLFxuICAgICAgICBvcHRpb25zOiBbJ2JyaWdodCBibHVlIHNwbGF0dGVycycsICdhY2NpZGVudGFsIHBhaW50IG1hcmtzJywgJ3Blcm1hbmVudCBwaWdtZW50IGNvbnRhbWluYXRpb24nXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDIsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdGdW4sIHZpdmlkLCBhbmQgY29udmVyc2F0aW9uYWwhJyxcbiAgICAgICAgICAnQ2xlYXIgbmV1dHJhbCB3YXJuaW5nLicsXG4gICAgICAgICAgJ1NvdW5kcyBsaWtlIGEgaGF6bWF0IGxhYiByZXBvcnQhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbTMnLFxuICAgICAgICBvcHRpb25zOiBbJ1Nob3V0IG91dCBoZXJlJywgJ1BsZWFzZSByZXBseSBiZWxvdycsICdTdWJtaXQgYW4gaW52ZW50b3J5IGRlY2xhcmF0aW9uJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnRnJpZW5kbHkgYW5kIG5hdHVyYWwgZm9yIGEgZ3JvdXAgY2hhdCEnLFxuICAgICAgICAgICdCYWxhbmNlZCwgc2xpZ2h0bHkgZm9ybWFsIGZvciBmcmllbmRzLicsXG4gICAgICAgICAgJ0ZhciB0b28gcmlnaWQgZm9yIGJvcnJvd2luZyBwYWludCByb2xsZXJzIScsXG4gICAgICAgIF0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgc2xhbmdTaGlmdDoge1xuICAgICAgaGVhZGxpbmU6ICdDb21tdW5pdHkgU3BvbnNvciBqb2luZWQhJyxcbiAgICAgIGRldGFpbDogJ0tlZXAgdGhlIHdob2xlIHRocmVhZCBORVVUUkFMIHNvIGxvY2FsIHNwb25zb3JzIGNhbiBmb2xsb3cgYWxvbmcuJyxcbiAgICAgIGtpbmQ6ICdjaGFubmVsX3NoaWZ0JyxcbiAgICAgIG5ld1RhcmdldFRpZXI6IDEsXG4gICAgICB0cmlnZ2VyQWZ0ZXJUdW5lczogMixcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtdXJhbF9uZXdzbGV0dGVyJyxcbiAgICB0b3BpYzogJ05laWdoYm9yaG9vZCBNdXJhbCBQcm9qZWN0JyxcbiAgICBjaGFubmVsSWQ6ICduZXdzbGV0dGVyJyxcbiAgICBzZWdtZW50czogW1xuICAgICAgJ0FydCBjbHViIHN0dWRlbnRzIGhhdmUgcGFydG5lcmVkIHdpdGggbG9jYWwgYXJ0aXN0cyB0byAnLFxuICAgICAgeyBzbG90SWQ6ICdtbjEnIH0sXG4gICAgICAnIGEgY29sb3JmdWwgcml2ZXIgbXVyYWwgYWxvbmcgRWxtIFN0cmVldC4gRmFtaWxpZXMgYXJlIGludml0ZWQgdG8gJyxcbiAgICAgIHsgc2xvdElkOiAnbW4yJyB9LFxuICAgICAgJyBkdXJpbmcgU3VuZGF5XHUyMDE5cyBjb21tdW5pdHkgcGFpbnQgZGF5LiAnLFxuICAgICAgeyBzbG90SWQ6ICdtbjMnIH0sXG4gICAgICAnIHdpbGwgYmUgc3VwcGxpZWQgb24gc2l0ZSBieSBvdXIgZ2VuZXJvdXMgbmVpZ2hib3Job29kIHNwb25zb3JzLicsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ21uMScsXG4gICAgICAgIG9wdGlvbnM6IFsnd2hpcCB1cCcsICdkZXNpZ24gYW5kIHBhaW50JywgJ2NvbmNlcHR1YWxpemUgYW5kIHJlbmRlciddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1RvbyBicmVlenkgKFwid2hpcCB1cFwiKSBmb3IgYSBzY2hvb2wgbmV3c2xldHRlci4nLFxuICAgICAgICAgICdDbGVhciwgd2FybSwgYW5kIGRlc2NyaXB0aXZlIScsXG4gICAgICAgICAgJ092ZXJseSBmb3JtYWwgYXJ0LWNyaXRpcXVlIGphcmdvbi4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtbjInLFxuICAgICAgICBvcHRpb25zOiBbJ2dyYWIgYSBicnVzaCBhbmQgdmliZScsICdoZWxwIHBhaW50IGEgc2VjdGlvbicsICdjb250cmlidXRlIG1hbnVhbCBicnVzaHdvcmsnXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdTbGFuZyAoXCJ2aWJlXCIpIGNsYXNoZXMgaW4gYSBmYW1pbHkgbmV3c2xldHRlci4nLFxuICAgICAgICAgICdXZWxjb21pbmcgYW5kIGNyeXN0YWwgY2xlYXIhJyxcbiAgICAgICAgICAnU3RpZmYgYW5kIHJvYm90aWMgZm9yIGEgZmFtaWx5IGFydCBkYXkuJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbW4zJyxcbiAgICAgICAgb3B0aW9uczogWydBbGwgdGhlIHBhaW50IHN0dWZmJywgJ0FsbCBicnVzaGVzIGFuZCBzdXBwbGllcycsICdBbGwgcmVxdWlzaXRlIGFydGlzdGljIGNvbW1vZGl0aWVzJ10sXG4gICAgICAgIGluaXRpYWxUaWVyOiAyLFxuICAgICAgICBjbGFzaFJlYXNvbnM6IFtcbiAgICAgICAgICAnVmFndWUgYW5kIHRvbyBpbmZvcm1hbCAoXCJzdHVmZlwiKS4nLFxuICAgICAgICAgICdFeGFjdCwgZnJpZW5kbHksIGFuZCBjbGVhciEnLFxuICAgICAgICAgICdVbm5lY2Vzc2FyaWx5IHBvbXBvdXMgd29yZGluZy4nLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsYW5nU2hpZnQ6IHtcbiAgICAgIGhlYWRsaW5lOiAnQXJ0cyBDb3VuY2lsIFByZXNzIEJyaWVmIScsXG4gICAgICBkZXRhaWw6ICdEaWFsIHRoZSBcdTI2QTEgZmxhZ2dlZCBTbG90IDEgdG8gRk9STUFMIGZvciB0aGUgYXJ0cyBjb3VuY2lsIGZlYXR1cmUhJyxcbiAgICAgIGtpbmQ6ICdzbG90X3NoaWZ0JyxcbiAgICAgIGFmZmVjdGVkU2xvdElkOiAnbW4xJyxcbiAgICAgIG5ld1RhcmdldFRpZXI6IDIsXG4gICAgICB0cmlnZ2VyQWZ0ZXJUdW5lczogMixcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6ICdtdXJhbF9ncmFudCcsXG4gICAgdG9waWM6ICdOZWlnaGJvcmhvb2QgTXVyYWwgUHJvamVjdCcsXG4gICAgY2hhbm5lbElkOiAnZ3JhbnQnLFxuICAgIHNlZ21lbnRzOiBbXG4gICAgICAnUHVibGljIGFydCBwcm9qZWN0cyAnLFxuICAgICAgeyBzbG90SWQ6ICdtZzEnIH0sXG4gICAgICAnIGNpdmljIHByaWRlIGFuZCBzdHJlbmd0aGVuIG5laWdoYm9yaG9vZCBpZGVudGl0eS4gT3VyIHN0dWRlbnQtbGVkIG11cmFsIHdpbGwgJyxcbiAgICAgIHsgc2xvdElkOiAnbWcyJyB9LFxuICAgICAgJyBhIGJsYW5rIGNvbmNyZXRlIHdhbGwgaW50byBhbiBlZHVjYXRpb25hbCB3YXRlcnNoZWQgbGFuZG1hcmsuICcsXG4gICAgICB7IHNsb3RJZDogJ21nMycgfSxcbiAgICAgICcgY29uZmlybXMgZnVsbCBwcm9wZXJ0eS1vd25lciBhcHByb3ZhbCBhbmQgd2VhdGhlcnByb29mIGNvYXRpbmdzLicsXG4gICAgXSxcbiAgICBzbG90czogW1xuICAgICAge1xuICAgICAgICBpZDogJ21nMScsXG4gICAgICAgIG9wdGlvbnM6IFsndG90YWxseSBmaXJlIHVwJywgJ2J1aWxkJywgJ2N1bHRpdmF0ZSddLFxuICAgICAgICBpbml0aWFsVGllcjogMCxcbiAgICAgICAgY2xhc2hSZWFzb25zOiBbXG4gICAgICAgICAgJ1RvbyBjYXN1YWwgKFwidG90YWxseSBmaXJlIHVwXCIpIGZvciBhIGZvcm1hbCBwcm9wb3NhbC4nLFxuICAgICAgICAgICdDbGVhciBuZXV0cmFsIHdvcmQsIHRob3VnaCBGb3JtYWwgaXMgbW9yZSBlbGV2YXRlZC4nLFxuICAgICAgICAgICdSZWZpbmVkLCBmb3JtYWwgdm9jYWJ1bGFyeSEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtZzInLFxuICAgICAgICBvcHRpb25zOiBbJ2ZsaXAnLCAndHVybicsICd0cmFuc2Zvcm0nXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdTbGFuZ3kgdmVyYiAoXCJmbGlwXCIpIGNsYXNoZXMgaW4gYSBncmFudCBwcm9wb3NhbC4nLFxuICAgICAgICAgICdHb29kIG5ldXRyYWwgdmVyYjsgRm9ybWFsIGZlZWxzIHN0cm9uZ2VyLicsXG4gICAgICAgICAgJ1N0cm9uZywgcG9saXNoZWQgZm9ybWFsIHZlcmIhJyxcbiAgICAgICAgXSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnbWczJyxcbiAgICAgICAgb3B0aW9uczogWydUaGUgcGFwZXJ3b3JrIHdlIHN0dWNrIGluJywgJ1RoZSBhdHRhY2hlZCBsZXR0ZXInLCAnVGhlIGVuY2xvc2VkIGRvY3VtZW50YXRpb24nXSxcbiAgICAgICAgaW5pdGlhbFRpZXI6IDAsXG4gICAgICAgIGNsYXNoUmVhc29uczogW1xuICAgICAgICAgICdXYXkgdG9vIHNsb3BweSBmb3IgYSBmb3JtYWwgZ3JhbnQgcGFja2FnZSEnLFxuICAgICAgICAgICdDbGVhciBmb3IgYW4gZW1haWwsIGEgYml0IGxpZ2h0IGZvciBhIGdyYW50LicsXG4gICAgICAgICAgJ0V4YWN0IGZvcm1hbCBncmFudCB0ZXJtaW5vbG9neSEnLFxuICAgICAgICBdLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHNsYW5nU2hpZnQ6IHtcbiAgICAgIGhlYWRsaW5lOiAnRnJpZW5kbHkgRG9ub3IgUGl0Y2ghJyxcbiAgICAgIGRldGFpbDogJ0tlZXAgU2xvdCAyIHdhcm0gYW5kIGNsZWFyXHUyMDE0c2hpZnQgdGhlIFx1MjZBMSBwaHJhc2UgdG8gTkVVVFJBTCEnLFxuICAgICAga2luZDogJ3Nsb3Rfc2hpZnQnLFxuICAgICAgYWZmZWN0ZWRTbG90SWQ6ICdtZzInLFxuICAgICAgbmV3VGFyZ2V0VGllcjogMSxcbiAgICAgIHRyaWdnZXJBZnRlclR1bmVzOiAyLFxuICAgIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0QWdlbmN5UmFuayhyZXA6IG51bWJlcik6IHsgbGFiZWw6IHN0cmluZzsgc3RhcnM6IG51bWJlciB9IHtcbiAgaWYgKHJlcCA+PSA0MjApIHJldHVybiB7IGxhYmVsOiAnQVBFWCBNRURJQSBMQUInLCBzdGFyczogNS4wIH07XG4gIGlmIChyZXAgPj0gMzAwKSByZXR1cm4geyBsYWJlbDogJ1BSSU1FIEJST0FEQ0FTVCcsIHN0YXJzOiA0LjUgfTtcbiAgaWYgKHJlcCA+PSAyMDApIHJldHVybiB7IGxhYmVsOiAnUklTSU5HIEFHRU5DWScsIHN0YXJzOiAzLjUgfTtcbiAgaWYgKHJlcCA+PSAxMDApIHJldHVybiB7IGxhYmVsOiAnTE9DQUwgQlVaWicsIHN0YXJzOiAyLjUgfTtcbiAgaWYgKHJlcCA+PSA0MCkgcmV0dXJuIHsgbGFiZWw6ICdTVFVESU8gQ1JFVycsIHN0YXJzOiAxLjggfTtcbiAgcmV0dXJuIHsgbGFiZWw6ICdJTlRFUk4gU1RVRElPJywgc3RhcnM6IDEuMCB9O1xufVxuIiwgImludGVyZmFjZSBQdWxzZVJpbmcge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICBsaW5lV2lkdGg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFN0dWRpb1dhdmVSZW5kZXJlciB7XG4gIHByaXZhdGUgcmVhZG9ubHkgYmdDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJnQ3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgd2F2ZUNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgd2F2ZUN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuXG4gIHByaXZhdGUgZGVza0ltZzogSFRNTEltYWdlRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRlc2tMb2FkZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIHRpbWUgPSAwO1xuICBwcml2YXRlIGNvbnNpc3RlbmN5ID0gMDtcbiAgcHJpdmF0ZSBkaXNwbGF5ZWRDb25zaXN0ZW5jeSA9IDA7XG4gIHByaXZhdGUgc2xhbmdTaGlmdEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHB1bHNlRmxhc2ggPSAwO1xuICBwcml2YXRlIHB1bHNlQ29sb3IgPSAnIzAwRTVGRic7XG4gIHByaXZhdGUgcmluZ3M6IFB1bHNlUmluZ1tdID0gW107XG4gIHByaXZhdGUgc2NhblN3ZWVwID0gLTE7XG5cbiAgY29uc3RydWN0b3IoYmdDYW52YXM6IEhUTUxDYW52YXNFbGVtZW50LCB3YXZlQ2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCkge1xuICAgIHRoaXMuYmdDYW52YXMgPSBiZ0NhbnZhcztcbiAgICBjb25zdCBiQ3R4ID0gYmdDYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWJDdHgpIHRocm93IG5ldyBFcnJvcignMkQgY29udGV4dCB1bmF2YWlsYWJsZSBmb3Igc3R1ZGlvIGNhbnZhcycpO1xuICAgIHRoaXMuYmdDdHggPSBiQ3R4O1xuXG4gICAgdGhpcy53YXZlQ2FudmFzID0gd2F2ZUNhbnZhcztcbiAgICBjb25zdCB3Q3R4ID0gd2F2ZUNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgIGlmICghd0N0eCkgdGhyb3cgbmV3IEVycm9yKCcyRCBjb250ZXh0IHVuYXZhaWxhYmxlIGZvciB3YXZlIG1vbml0b3InKTtcbiAgICB0aGlzLndhdmVDdHggPSB3Q3R4O1xuXG4gICAgY29uc3QgaW1nID0gbmV3IEltYWdlKCk7XG4gICAgaW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvc3R1ZGlvX2Rlc2sucG5nJztcbiAgICBpbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5kZXNrSW1nID0gaW1nO1xuICAgICAgdGhpcy5kZXNrTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuXG4gICAgdGhpcy5yZXNpemUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgZHByID0gTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMik7XG5cbiAgICBjb25zdCBidyA9IE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICBjb25zdCBiaCA9IE1hdGgubWF4KDEsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5iZ0NhbnZhcy53aWR0aCA9IE1hdGgucm91bmQoYncgKiBkcHIpO1xuICAgIHRoaXMuYmdDYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZChiaCAqIGRwcik7XG4gICAgdGhpcy5iZ0N0eC5zZXRUcmFuc2Zvcm0oZHByLCAwLCAwLCBkcHIsIDAsIDApO1xuXG4gICAgY29uc3Qgd1JlY3QgPSB0aGlzLndhdmVDYW52YXMuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3Qgd3cgPSBNYXRoLm1heCgxMjAsIE1hdGgucm91bmQod1JlY3Qud2lkdGggfHwgMzIwKSk7XG4gICAgY29uc3Qgd2ggPSBNYXRoLm1heCg0MCwgTWF0aC5yb3VuZCh3UmVjdC5oZWlnaHQgfHwgNTgpKTtcbiAgICB0aGlzLndhdmVDYW52YXMud2lkdGggPSBNYXRoLnJvdW5kKHd3ICogZHByKTtcbiAgICB0aGlzLndhdmVDYW52YXMuaGVpZ2h0ID0gTWF0aC5yb3VuZCh3aCAqIGRwcik7XG4gICAgdGhpcy53YXZlQ3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgc2V0U3RhdGUoY29uc2lzdGVuY3k6IG51bWJlciwgc2xhbmdTaGlmdEFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuY29uc2lzdGVuY3kgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBjb25zaXN0ZW5jeSkpO1xuICAgIHRoaXMuc2xhbmdTaGlmdEFjdGl2ZSA9IHNsYW5nU2hpZnRBY3RpdmU7XG4gIH1cblxuICAvKipcbiAgICogVHJpZ2dlcnMgdGhlIHNpZ25hdHVyZSBOZW9uIFdhdmUgUHVsc2U6IGZsYXNoZXMgZWxlY3RyaWMgYmx1ZSAoIzAwRTVGRiAvICMwMEIwRkYpXG4gICAqIG9uIHRoZSBUb25lLVdhdmUgTW9uaXRvciBhbmQgcmlwcGxlcyBhY3Jvc3MgdGhlIGVudGlyZSBzY3JlZW4hXG4gICAqL1xuICBwdWJsaWMgdHJpZ2dlck5lb25QdWxzZShpbnRlbnNpdHkgPSAxLjAsIGNvbG9yID0gJyMwMEU1RkYnKTogdm9pZCB7XG4gICAgdGhpcy5wdWxzZUZsYXNoID0gTWF0aC5taW4oMS4yLCBNYXRoLm1heCh0aGlzLnB1bHNlRmxhc2gsIGludGVuc2l0eSkpO1xuICAgIHRoaXMucHVsc2VDb2xvciA9IGNvbG9yO1xuICAgIHRoaXMuc2NhblN3ZWVwID0gMDtcblxuICAgIGNvbnN0IHcgPSB3aW5kb3cuaW5uZXJXaWR0aDtcbiAgICBjb25zdCBoID0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGNvbnN0IG9yaWdpblggPSB3ICogMC41O1xuICAgIGNvbnN0IG9yaWdpblkgPSA0NjsgLy8gQ2VudGVyIG9mIFRvbmUtV2F2ZSBNb25pdG9yXG4gICAgY29uc3QgbWF4UiA9IE1hdGguaHlwb3QodywgaCkgKiAwLjk1O1xuXG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHg6IG9yaWdpblgsXG4gICAgICB5OiBvcmlnaW5ZLFxuICAgICAgcmFkaXVzOiAxOCxcbiAgICAgIG1heFJhZGl1czogbWF4UixcbiAgICAgIGFscGhhOiBNYXRoLm1pbigwLjk1LCAwLjcyICogaW50ZW5zaXR5KSxcbiAgICAgIGNvbG9yLFxuICAgICAgbGluZVdpZHRoOiAzLjUgKiBpbnRlbnNpdHksXG4gICAgfSk7XG5cbiAgICBpZiAoaW50ZW5zaXR5ID49IDAuODUpIHtcbiAgICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICAgIHg6IG9yaWdpblgsXG4gICAgICAgIHk6IG9yaWdpblksXG4gICAgICAgIHJhZGl1czogNCxcbiAgICAgICAgbWF4UmFkaXVzOiBtYXhSICogMC44NSxcbiAgICAgICAgYWxwaGE6IDAuNTUsXG4gICAgICAgIGNvbG9yOiAnIzAwQjBGRicsXG4gICAgICAgIGxpbmVXaWR0aDogMi4yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oZHQsIDAuMSk7XG4gICAgdGhpcy50aW1lICs9IGNsYW1wZWREdDtcbiAgICB0aGlzLmRpc3BsYXllZENvbnNpc3RlbmN5ICs9ICh0aGlzLmNvbnNpc3RlbmN5IC0gdGhpcy5kaXNwbGF5ZWRDb25zaXN0ZW5jeSkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA4KTtcblxuICAgIGlmICh0aGlzLnB1bHNlRmxhc2ggPiAwKSB7XG4gICAgICB0aGlzLnB1bHNlRmxhc2ggPSBNYXRoLm1heCgwLCB0aGlzLnB1bHNlRmxhc2ggLSBjbGFtcGVkRHQgKiAyLjEpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjYW5Td2VlcCA+PSAwKSB7XG4gICAgICB0aGlzLnNjYW5Td2VlcCArPSBjbGFtcGVkRHQgKiAxLjk7XG4gICAgICBpZiAodGhpcy5zY2FuU3dlZXAgPiAxLjI1KSB7XG4gICAgICAgIHRoaXMuc2NhblN3ZWVwID0gLTE7XG4gICAgICB9XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gY2xhbXBlZER0ICogTWF0aC5tYXgoNzYwLCByLm1heFJhZGl1cyAqIDEuMTUpO1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSByLnJhZGl1cyAvIHIubWF4UmFkaXVzO1xuICAgICAgci5hbHBoYSA9IE1hdGgubWF4KDAsICgxIC0gcHJvZ3Jlc3MpICogMC44NSk7XG4gICAgICBpZiAocHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIHRoaXMucmVuZGVyQmFja2Ryb3AoKTtcbiAgICB0aGlzLnJlbmRlcldhdmVNb25pdG9yKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJhY2tkcm9wKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMuYmdDdHg7XG4gICAgY29uc3QgdyA9IHdpbmRvdy5pbm5lcldpZHRoO1xuICAgIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG5cbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgaWYgKHRoaXMuZGVza0xvYWRlZCAmJiB0aGlzLmRlc2tJbWcpIHtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuZGVza0ltZztcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIGltZy53aWR0aCwgaCAvIGltZy5oZWlnaHQpO1xuICAgICAgY29uc3QgZHcgPSBpbWcud2lkdGggKiBzY2FsZTtcbiAgICAgIGNvbnN0IGRoID0gaW1nLmhlaWdodCAqIHNjYWxlO1xuICAgICAgY29uc3QgZHggPSAodyAtIGR3KSAqIDAuNTtcbiAgICAgIGNvbnN0IGR5ID0gKGggLSBkaCkgKiAwLjU7XG4gICAgICBjdHguZHJhd0ltYWdlKGltZywgZHgsIGR5LCBkdywgZGgpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIGgpO1xuICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJyMwZDE2MjYnKTtcbiAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICcjMDgwZTFhJyk7XG4gICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgZGFyayB2aWduZXR0ZSBmb3IgY3Jpc3AgVUkgbGVnaWJpbGl0eVxuICAgIGNvbnN0IHZpZyA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC40NSwgTWF0aC5taW4odywgaCkgKiAwLjI1LCB3ICogMC41LCBoICogMC41LCBNYXRoLm1heCh3LCBoKSAqIDAuNzgpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoNiwgMTMsIDI0LCAwLjE0KScpO1xuICAgIHZpZy5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoNCwgOCwgMTYsIDAuNTUpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IHZpZztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBTdWJ0bGUgYW1iaWVudCBlbGVjdHJpYy1ibHVlIHN0dWRpbyBwdWxzZSBhbG9uZyB0aGUgZGVzayBlZGdlXG4gICAgY29uc3QgYW1iaWVudEdsb3cgPSAwLjA2ICsgMC4wMyAqIE1hdGguc2luKHRoaXMudGltZSAqIDIuMikgKyB0aGlzLnB1bHNlRmxhc2ggKiAwLjE0O1xuICAgIGNvbnN0IHRvcEdsb3cgPSBjdHguY3JlYXRlTGluZWFyR3JhZGllbnQoMCwgMCwgMCwgMTQwKTtcbiAgICB0b3BHbG93LmFkZENvbG9yU3RvcCgwLCBgcmdiYSgwLCAyMjksIDI1NSwgJHthbWJpZW50R2xvdy50b0ZpeGVkKDMpfSlgKTtcbiAgICB0b3BHbG93LmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLCAyMjksIDI1NSwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gdG9wR2xvdztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgMTQwKTtcblxuICAgIC8vIFN3ZWVwaW5nIGhvcml6b250YWwgTmVvbiBXYXZlIFNjYW4gcmlwcGxlIGFjcm9zcyB0aGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc2NhblN3ZWVwID49IDAgJiYgdGhpcy5zY2FuU3dlZXAgPD0gMS4yKSB7XG4gICAgICBjb25zdCBzd2VlcFkgPSB0aGlzLnNjYW5Td2VlcCAqIGg7XG4gICAgICBjb25zdCBzd2VlcEFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHRoaXMuc2NhblN3ZWVwKSAqIDAuMzI7XG4gICAgICBjb25zdCBiYW5kID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIHN3ZWVwWSAtIDYwLCAwLCBzd2VlcFkgKyA2MCk7XG4gICAgICBiYW5kLmFkZENvbG9yU3RvcCgwLCAncmdiYSgwLCAyMjksIDI1NSwgMCknKTtcbiAgICAgIGJhbmQuYWRkQ29sb3JTdG9wKDAuNSwgYHJnYmEoMCwgMjI5LCAyNTUsICR7c3dlZXBBbHBoYS50b0ZpeGVkKDMpfSlgKTtcbiAgICAgIGJhbmQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDAsIDE3NiwgMjU1LCAwKScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGJhbmQ7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgc3dlZXBZIC0gNjAsIHcsIDEyMCk7XG4gICAgfVxuXG4gICAgLy8gRXhwYW5kaW5nIGNvbmNlbnRyaWMgTmVvbiBXYXZlIFB1bHNlIHJpbmdzIGFjcm9zcyB0aGUgdmlld3BvcnRcbiAgICBmb3IgKGNvbnN0IHIgb2YgdGhpcy5yaW5ncykge1xuICAgICAgY3R4LnNhdmUoKTtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5hcmMoci54LCByLnksIHIucmFkaXVzLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSByLmNvbG9yO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gci5hbHBoYTtcbiAgICAgIGN0eC5saW5lV2lkdGggPSByLmxpbmVXaWR0aDtcbiAgICAgIGN0eC5zaGFkb3dDb2xvciA9IHIuY29sb3I7XG4gICAgICBjdHguc2hhZG93Qmx1ciA9IDIyO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcldhdmVNb25pdG9yKCk6IHZvaWQge1xuICAgIGNvbnN0IGN0eCA9IHRoaXMud2F2ZUN0eDtcbiAgICBjb25zdCByZWN0ID0gdGhpcy53YXZlQ2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgxMjAsIHJlY3Qud2lkdGggfHwgMzIwKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoNDAsIHJlY3QuaGVpZ2h0IHx8IDU4KTtcblxuICAgIGN0eC5jbGVhclJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBNb25pdG9yIHJlY2Vzc2VkIGJhY2tncm91bmRcbiAgICBjdHguZmlsbFN0eWxlID0gJyMwNjBjMTcnO1xuICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBvc2NpbGxvc2NvcGUgZ3JpZFxuICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDAsIDIyOSwgMjU1LCAwLjEpJztcbiAgICBjdHgubGluZVdpZHRoID0gMTtcbiAgICBjb25zdCBzdGVwWCA9IE1hdGgubWF4KDI0LCB3IC8gMTIpO1xuICAgIGZvciAobGV0IHggPSBzdGVwWDsgeCA8IHc7IHggKz0gc3RlcFgpIHtcbiAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgIGN0eC5tb3ZlVG8oeCwgMCk7XG4gICAgICBjdHgubGluZVRvKHgsIGgpO1xuICAgICAgY3R4LnN0cm9rZSgpO1xuICAgIH1cbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY3R4Lm1vdmVUbygwLCBoICogMC41KTtcbiAgICBjdHgubGluZVRvKHcsIGggKiAwLjUpO1xuICAgIGN0eC5zdHJva2UoKTtcblxuICAgIC8vIEZsYXNoIHRpbnQgaW5zaWRlIG1vbml0b3Igd2hlbiBOZW9uIFdhdmUgUHVsc2UgdHJpZ2dlcnNcbiAgICBpZiAodGhpcy5wdWxzZUZsYXNoID4gMC4wMSkge1xuICAgICAgY29uc3QgZmxhc2hBbHBoYSA9IE1hdGgubWluKDAuNDIsIHRoaXMucHVsc2VGbGFzaCAqIDAuMzYpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IHRoaXMucHVsc2VDb2xvciA9PT0gJyNGRjVDNzcnXG4gICAgICAgID8gYHJnYmEoMjU1LCA5MiwgMTE5LCAke2ZsYXNoQWxwaGEudG9GaXhlZCgzKX0pYFxuICAgICAgICA6IGByZ2JhKDAsIDIyOSwgMjU1LCAke2ZsYXNoQWxwaGEudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG5cbiAgICBjb25zdCBjID0gdGhpcy5kaXNwbGF5ZWRDb25zaXN0ZW5jeTtcbiAgICBjb25zdCBsb2NrZWQgPSBjID49IDAuOTk7XG4gICAgY29uc3QgbWlkWSA9IGggKiAwLjU0O1xuICAgIGNvbnN0IGFtcCA9IChoICogMC4yOCkgKiAoMC42NSArIDAuMzUgKiBjKSArIHRoaXMucHVsc2VGbGFzaCAqIDY7XG4gICAgY29uc3Qgaml0dGVyID0gKDEgLSBjKSAqIDkuNSArICh0aGlzLnNsYW5nU2hpZnRBY3RpdmUgJiYgIWxvY2tlZCA/IDIuNSA6IDApO1xuXG4gICAgLy8gU2Vjb25kYXJ5IHNvZnQgZ2xvdyB3YXZlXG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgY29uc3Qgc2FtcGxlcyA9IDg0O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgY29uc3QgdSA9IGkgLyBzYW1wbGVzO1xuICAgICAgY29uc3QgeCA9IHUgKiB3O1xuICAgICAgY29uc3QgZW52ID0gTWF0aC5zaW4odSAqIE1hdGguUEkpO1xuICAgICAgY29uc3QgYmFzZVdhdmUgPSBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDQgLSB0aGlzLnRpbWUgKiAobG9ja2VkID8gNi4yIDogNC40KSkgKiBhbXAgKiAwLjcyO1xuICAgICAgY29uc3QgaGFybW9uaWMgPSBNYXRoLnNpbih1ICogTWF0aC5QSSAqIDggKyB0aGlzLnRpbWUgKiAzLjEpICogYW1wICogMC4yNSAqICgxIC0gYyAqIDAuNSk7XG4gICAgICBjb25zdCB5ID0gbWlkWSArIChiYXNlV2F2ZSArIGhhcm1vbmljKSAqIGVudjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSBsb2NrZWQgPyAncmdiYSgwLCAxNzYsIDI1NSwgMC41NSknIDogJ3JnYmEoMjU1LCAxNzksIDAsIDAuMzIpJztcbiAgICBjdHgubGluZVdpZHRoID0gNDtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcblxuICAgIC8vIFByaW1hcnkgc2hhcnAgZ2xvd2luZyBvc2NpbGxvc2NvcGUgd2F2ZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHNhbXBsZXM7IGkrKykge1xuICAgICAgY29uc3QgdSA9IGkgLyBzYW1wbGVzO1xuICAgICAgY29uc3QgeCA9IHUgKiB3O1xuICAgICAgY29uc3QgZW52ID0gTWF0aC5zaW4odSAqIE1hdGguUEkpO1xuICAgICAgY29uc3Qgc2luZSA9IE1hdGguc2luKHUgKiBNYXRoLlBJICogNC41IC0gdGhpcy50aW1lICogKGxvY2tlZCA/IDcuMCA6IDUuMikpICogYW1wO1xuICAgICAgY29uc3Qgbm9pc2UgPSBqaXR0ZXIgPiAwLjJcbiAgICAgICAgPyBNYXRoLnNpbih1ICogNDcgKyB0aGlzLnRpbWUgKiAyNCkgKiBNYXRoLmNvcyh1ICogMTkgLSB0aGlzLnRpbWUgKiAxNykgKiBqaXR0ZXJcbiAgICAgICAgOiAwO1xuICAgICAgY29uc3QgeSA9IG1pZFkgKyAoc2luZSArIG5vaXNlKSAqIGVudjtcbiAgICAgIGlmIChpID09PSAwKSBjdHgubW92ZVRvKHgsIHkpO1xuICAgICAgZWxzZSBjdHgubGluZVRvKHgsIHkpO1xuICAgIH1cblxuICAgIGNvbnN0IHdhdmVTdHJva2UgPSBsb2NrZWRcbiAgICAgID8gJyMwMEU1RkYnXG4gICAgICA6IGMgPj0gMC41NVxuICAgICAgICA/ICcjMzhCREY4J1xuICAgICAgICA6IHRoaXMuc2xhbmdTaGlmdEFjdGl2ZVxuICAgICAgICAgID8gJyNGRkIzMDAnXG4gICAgICAgICAgOiAnI0ZGNkI4MSc7XG5cbiAgICBjdHguc3Ryb2tlU3R5bGUgPSB3YXZlU3Ryb2tlO1xuICAgIGN0eC5saW5lV2lkdGggPSBsb2NrZWQgPyAyLjggOiAyLjI7XG4gICAgY3R4LnNoYWRvd0NvbG9yID0gd2F2ZVN0cm9rZTtcbiAgICBjdHguc2hhZG93Qmx1ciA9IGxvY2tlZCA/IDE0IDogODtcbiAgICBjdHguc3Ryb2tlKCk7XG4gICAgY3R4LnJlc3RvcmUoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTdHVkaW9BdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ0hBTk5FTFMsIENIQU5ORUxfTUFQLCBEUkFGVFMsIFRJRVJfTkFNRVMsIGdldEFnZW5jeVJhbmsgfSBmcm9tICcuL2NvbnRlbnQnO1xuaW1wb3J0IHsgU3R1ZGlvV2F2ZVJlbmRlcmVyIH0gZnJvbSAnLi93YXZlUmVuZGVyZXInO1xuaW1wb3J0IHR5cGUge1xuICBDaGFubmVsSWQsXG4gIERyYWZ0QXNzaWdubWVudCxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFJlZ2lzdGVyVGllcixcbiAgU2F2ZWRQcm9ncmVzcyxcbiAgU2NyZWVuTW9kZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFJlcDogMCxcbiAgYmVzdFJhdGluZzogMS4wLFxuICB0b3RhbEJyb2FkY2FzdHM6IDAsXG4gIHVubG9ja2VkR3JhbnQ6IGZhbHNlLFxufTtcblxuY29uc3QgTUFYX1NUUklLRVMgPSAzO1xuY29uc3QgU0hJRlRfR09BTF9CUk9BRENBU1RTID0gNjtcblxuY2xhc3MgVG9uZVR1bmVyR2FtZSB7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW8gPSBuZXcgU3R1ZGlvQXVkaW8oKTtcbiAgcHJpdmF0ZSByZWFkb25seSByZW5kZXJlcjogU3R1ZGlvV2F2ZVJlbmRlcmVyO1xuXG4gIC8vIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgcmVhZG9ubHkgYXBwUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAtcm9vdCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZW5kT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtb3ZlcmxheScpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHJlc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjb250aW51ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250aW51ZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZVJlY29yZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLXJlY29yZCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNoYW5uZWxzTGlzdEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYW5uZWxzLWxpc3QnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBkcmFmdEJvZHlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkcmFmdC1ib2R5JykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdG9waWNQaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9waWMtcGlsbCcpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0YXJnZXRQaWxsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFyZ2V0LXBpbGwnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2xvdFByb2dyZXNzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xvdC1wcm9ncmVzcycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvYWNoQmFyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29hY2gtYmFyJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY29hY2hUYWdFbCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJyNjb2FjaC1iYXIgLmNvYWNoLXRhZycpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjb2FjaFRpcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvYWNoLXRpcC10ZXh0JykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGRpYWxTbG90SW5kaWNhdG9yRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlhbC1zbG90LWluZGljYXRvcicpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBkaWFsSGludEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RpYWwtaGludCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNsaWRlclJhaWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItcmFpbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNsaWRlckZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItZmlsbCcpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNsaWRlclRodW1iRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXRodW1iJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2xpZGVyVGFyZ2V0TWFya2VyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xpZGVyLXRhcmdldC1tYXJrZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB0YXJnZXRGbGFnRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFyZ2V0LWZsYWcnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGllckJ1dHRvbnMgPSBBcnJheS5mcm9tKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudGllci1idG4nKSk7XG4gIHByaXZhdGUgcmVhZG9ubHkgcHJldlNsb3RCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncHJldi1zbG90LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG5leHRTbG90QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25leHQtc2xvdC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBicm9hZGNhc3RCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnJvYWRjYXN0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJyb2FkY2FzdEJ0bkxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jyb2FkY2FzdC1idG4tbGFiZWwnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IG11dGVJY29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtaWNvbicpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSByZXBWYWx1ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlcC12YWx1ZScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzdHJlYWtWYWx1ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0cmVhay12YWx1ZScpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzdHJpa2VzRG90c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0cmlrZXMtZG90cycpIGFzIEhUTUxTcGFuRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBhZ2VuY3lSYW5rRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWdlbmN5LXJhbmsnKSBhcyBIVE1MRGl2RWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSB3YXZlTW9uaXRvckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dhdmUtbW9uaXRvcicpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHdhdmVTdGF0dXNMYWJlbEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3dhdmUtc3RhdHVzLWxhYmVsJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbnNpc3RlbmN5UGN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29uc2lzdGVuY3ktcGN0JykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHNsYW5nQmFubmVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xhbmctYmFubmVyJykgYXMgSFRNTERpdkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgc2xhbmdCYW5uZXJUZXh0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2xhbmctYmFubmVyLXRleHQnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdG9hc3RCYW5uZXJFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSBhcyBIVE1MRGl2RWxlbWVudDtcblxuICAvLyBFbmQgb3ZlcmxheSBlbGVtZW50c1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZEV5ZWJyb3dFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtZXllYnJvdycpIGFzIEhUTUxEaXZFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZEhlYWRpbmdFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtaGVhZGluZycpIGFzIEhUTUxIZWFkaW5nRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbmREZXNjRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWRlc2MnKSBhcyBIVE1MUGFyYWdyYXBoRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbmRSZXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtcmVwJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZFJhdGluZ0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1yYXRpbmcnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZW5kQnJvYWRjYXN0c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1icm9hZGNhc3RzJykgYXMgSFRNTFNwYW5FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVuZFN0cmVha0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zdHJlYWsnKSBhcyBIVE1MU3BhbkVsZW1lbnQ7XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgZW5kbGVzc01vZGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSByZXAgPSAwO1xuICBwcml2YXRlIHN0cmlrZXMgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgYnJvYWRjYXN0c0NvbXBsZXRlZCA9IDA7XG4gIHByaXZhdGUgYWN0aXZlQ2hhbm5lbDogQ2hhbm5lbElkID0gJ2NoYXQnO1xuICBwcml2YXRlIGN1cnJlbnREcmFmdDogRHJhZnRBc3NpZ25tZW50ID0gRFJBRlRTWzBdO1xuICBwcml2YXRlIHNsb3RWYWx1ZXM6IFJlY29yZDxzdHJpbmcsIFJlZ2lzdGVyVGllcj4gPSB7fTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFNsb3RJbmRleCA9IDA7XG4gIHByaXZhdGUgdHVuZU1vdmVzSW5EcmFmdCA9IDA7XG4gIHByaXZhdGUgc2xhbmdTaGlmdEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHNsYW5nU2hpZnRFbGlnaWJsZSA9IGZhbHNlO1xuICBwcml2YXRlIGNvbXBsZXRlZERyYWZ0SWRzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIHByaXZhdGUgZ3JhbnRVbmxvY2tlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNhdmVkOiBTYXZlZFByb2dyZXNzID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG5cbiAgcHJpdmF0ZSB0b2FzdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBjb2FjaEFsZXJ0TWVzc2FnZTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgY29hY2hBbGVydEVycm9yID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ2dpbmdTbGlkZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0UmFmVGltZSA9IDA7XG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBjb25zdCBiZ0NhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdHVkaW8tY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQ7XG4gICAgY29uc3Qgd2F2ZUNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3YXZlLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMucmVuZGVyZXIgPSBuZXcgU3R1ZGlvV2F2ZVJlbmRlcmVyKGJnQ2FudmFzLCB3YXZlQ2FudmFzKTtcblxuICAgIHRoaXMudXBkYXRlRGV2aWNlSGludCgpO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMubG9hZERyYWZ0Rm9yQ2hhbm5lbCgnY2hhdCcsIGZhbHNlKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgICB2b2lkIHRoaXMuaW5pdEFzeW5jKCk7XG5cbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXRBc3luYygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbFNldHRsZWQoW1xuICAgICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5LFxuICAgICAgdGhpcy5hdWRpby5wcmVsb2FkKCksXG4gICAgICB0aGlzLmh5ZHJhdGVTYXZlKCksXG4gICAgXSk7XG4gICAgdGhpcy5yZW5kZXJlci5yZXNpemUoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZFByb2dyZXNzPj4oJ3RvbmVfdHVuZXJfcHJvZ3Jlc3MnLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIHRoaXMuc2F2ZWQgPSB7XG4gICAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgICAgLi4ucmF3LFxuICAgICAgICBoaWdoUmVwOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hSZXApID8gTnVtYmVyKHJhdy5oaWdoUmVwKSA6IDAsXG4gICAgICAgIGJlc3RSYXRpbmc6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFJhdGluZykgPyBOdW1iZXIocmF3LmJlc3RSYXRpbmcpIDogMS4wLFxuICAgICAgICB0b3RhbEJyb2FkY2FzdHM6IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxCcm9hZGNhc3RzKSA/IE51bWJlcihyYXcudG90YWxCcm9hZGNhc3RzKSA6IDAsXG4gICAgICAgIHVubG9ja2VkR3JhbnQ6IEJvb2xlYW4ocmF3LnVubG9ja2VkR3JhbnQpLFxuICAgICAgfTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2F2ZWQuaGlnaFJlcCA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVSZWNvcmRFbC50ZXh0Q29udGVudCA9IGBTVFVESU8gUkVDT1JEOiAke3RoaXMuc2F2ZWQuaGlnaFJlcH0gUkVQIFx1MjAyMiAke3RoaXMuc2F2ZWQuYmVzdFJhdGluZy50b0ZpeGVkKDEpfSBcdTI2MDVgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlUmVjb3JkRWwudGV4dENvbnRlbnQgPSAnVU5MT0NLIEdSQU5UIFBST1BPU0FMIEFUIDEyMCBTVFVESU8gUkVQJztcbiAgICB9XG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoe1xuICAgICAgdG9uZV90dW5lcl9wcm9ncmVzczogdGhpcy5idWlsZFNhdmVTbmFwc2hvdCgpLFxuICAgIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFNhdmVTbmFwc2hvdCgpOiBTYXZlZFByb2dyZXNzIHtcbiAgICBjb25zdCByYW5rID0gZ2V0QWdlbmN5UmFuayh0aGlzLnJlcCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoUmVwOiBNYXRoLm1heCh0aGlzLnNhdmVkLmhpZ2hSZXAsIHRoaXMucmVwKSxcbiAgICAgIGJlc3RSYXRpbmc6IE1hdGgubWF4KHRoaXMuc2F2ZWQuYmVzdFJhdGluZywgcmFuay5zdGFycyksXG4gICAgICB0b3RhbEJyb2FkY2FzdHM6IHRoaXMuc2F2ZWQudG90YWxCcm9hZGNhc3RzLFxuICAgICAgdW5sb2NrZWRHcmFudDogdGhpcy5zYXZlZC51bmxvY2tlZEdyYW50IHx8IHRoaXMuZ3JhbnRVbmxvY2tlZCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlZCA9IHRoaXMuYnVpbGRTYXZlU25hcHNob3QoKTtcbiAgICB2b2lkIHNhdmVTdGF0ZSgndG9uZV90dW5lcl9wcm9ncmVzcycsIHRoaXMuc2F2ZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEZXZpY2VIaW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGNvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJyk/Lm1hdGNoZXM7XG4gICAgdGhpcy5kaWFsSGludEVsLnRleHRDb250ZW50ID0gY29hcnNlXG4gICAgICA/ICdEcmFnIHNsaWRlciBvciB0YXAgdGllcidcbiAgICAgIDogJ1NsaWRlLCBjbGljaywgb3IgcHJlc3MgMVx1MjAxMzMnO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCAoKSA9PiB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpKTtcblxuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXJ0TmV3U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnROZXdTaGlmdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5jb250aW51ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuZW5kbGVzc01vZGUgPSB0cnVlO1xuICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICB0aGlzLmFwcFJvb3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVuZE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnJlc2l6ZSgpO1xuICAgICAgdGhpcy5sb2FkTmV4dERyYWZ0KCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJOZW9uUHVsc2UoMC45NSwgJyMwMEU1RkYnKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVB1bHNlKCk7XG4gICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUljb24udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfSk7XG5cbiAgICB0aGlzLnByZXZTbG90QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zZWxlY3RTbG90KHRoaXMuc2VsZWN0ZWRTbG90SW5kZXggLSAxKTtcbiAgICB9KTtcblxuICAgIHRoaXMubmV4dFNsb3RCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnNlbGVjdFNsb3QodGhpcy5zZWxlY3RlZFNsb3RJbmRleCArIDEpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5icm9hZGNhc3RCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF0dGVtcHRCcm9hZGNhc3QoKTtcbiAgICB9KTtcblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMudGllckJ1dHRvbnMpIHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBjb25zdCB0aWVyID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnRpZXIpIGFzIFJlZ2lzdGVyVGllcjtcbiAgICAgICAgdGhpcy5zZXREaWFsVGllcih0aWVyKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFBvaW50ZXIgZHJhZ2dpbmcgb24gdGhlIDMtVGllciBGb3JtYWxpdHkgRGlhbCBOdW1iZXIgTGluZSBTbGlkZXJcbiAgICBjb25zdCB1cGRhdGVGcm9tUG9pbnRlciA9IChjbGllbnRYOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLnNsaWRlclJhaWxFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGlmIChyZWN0LndpZHRoIDw9IDApIHJldHVybjtcbiAgICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKGNsaWVudFggLSByZWN0LmxlZnQpIC8gcmVjdC53aWR0aCkpO1xuICAgICAgY29uc3QgdGllcjogUmVnaXN0ZXJUaWVyID0gcmF0aW8gPCAwLjMzID8gMCA6IHJhdGlvIDwgMC42NyA/IDEgOiAyO1xuICAgICAgdGhpcy5zZXREaWFsVGllcih0aWVyKTtcbiAgICB9O1xuXG4gICAgdGhpcy5zbGlkZXJSYWlsRWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5kcmFnZ2luZ1NsaWRlciA9IHRydWU7XG4gICAgICB0aGlzLnNsaWRlclJhaWxFbC5zZXRQb2ludGVyQ2FwdHVyZT8uKGUucG9pbnRlcklkKTtcbiAgICAgIHVwZGF0ZUZyb21Qb2ludGVyKGUuY2xpZW50WCk7XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nU2xpZGVyKSByZXR1cm47XG4gICAgICB1cGRhdGVGcm9tUG9pbnRlcihlLmNsaWVudFgpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmdTbGlkZXIgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIGNvbnRyb2xzIGZvciBjcmlzcCBkZXNrdG9wIHBsYXlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc3RhcnROZXdTaGlmdCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGlmIChlLmtleSA9PT0gJzEnKSB7XG4gICAgICAgIHRoaXMuc2V0RGlhbFRpZXIoMCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHtcbiAgICAgICAgdGhpcy5zZXREaWFsVGllcigxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICczJykge1xuICAgICAgICB0aGlzLnNldERpYWxUaWVyKDIpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBjdXIgPSB0aGlzLmdldFNlbGVjdGVkVGllcigpO1xuICAgICAgICBpZiAoY3VyID4gMCkgdGhpcy5zZXREaWFsVGllcigoY3VyIC0gMSkgYXMgUmVnaXN0ZXJUaWVyKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd1JpZ2h0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IGN1ciA9IHRoaXMuZ2V0U2VsZWN0ZWRUaWVyKCk7XG4gICAgICAgIGlmIChjdXIgPCAyKSB0aGlzLnNldERpYWxUaWVyKChjdXIgKyAxKSBhcyBSZWdpc3RlclRpZXIpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAnVGFiJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2VsZWN0U2xvdCh0aGlzLnNlbGVjdGVkU2xvdEluZGV4ICsgKGUuc2hpZnRLZXkgPyAtMSA6IDEpKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zZWxlY3RTbG90KHRoaXMuc2VsZWN0ZWRTbG90SW5kZXggKyAxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXR0ZW1wdEJyb2FkY2FzdCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5lbmRsZXNzTW9kZSA9IGZhbHNlO1xuICAgIHRoaXMucmVwID0gMDtcbiAgICB0aGlzLnN0cmlrZXMgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuYnJvYWRjYXN0c0NvbXBsZXRlZCA9IDA7XG4gICAgdGhpcy5ncmFudFVubG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5jb21wbGV0ZWREcmFmdElkcy5jbGVhcigpO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5lbmRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYXBwUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvYWNoQWxlcnRNZXNzYWdlID0gbnVsbDtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSAwO1xuICAgIHRoaXMucmVuZGVyZXIucmVzaXplKCk7XG5cbiAgICB0aGlzLmxvYWREcmFmdEZvckNoYW5uZWwoJ2NoYXQnLCBmYWxzZSk7XG4gICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyTmVvblB1bHNlKDEuMCwgJyMwMEU1RkYnKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQdWxzZSgpO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0Q2hhbm5lbChjaGFubmVsSWQ6IENoYW5uZWxJZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgY2ZnID0gQ0hBTk5FTF9NQVBbY2hhbm5lbElkXTtcbiAgICBpZiAoY2ZnLnVubG9ja1JlcCA+IDAgJiYgIXRoaXMuZ3JhbnRVbmxvY2tlZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xhc2goKTtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KGBFYXJuICR7Y2ZnLnVubG9ja1JlcH0gU3R1ZGlvIFJlcCB0byB1bmxvY2sgJHtjZmcuc2hvcnRUaXRsZX0hYCwgdHJ1ZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmIChjaGFubmVsSWQgPT09IHRoaXMuYWN0aXZlQ2hhbm5lbCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNlbGVjdCgpO1xuICAgIHRoaXMubG9hZERyYWZ0Rm9yQ2hhbm5lbChjaGFubmVsSWQsIHRoaXMuYnJvYWRjYXN0c0NvbXBsZXRlZCA+PSAxKTtcbiAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJOZW9uUHVsc2UoMC42NSwgJyMwMEU1RkYnKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkRHJhZnRGb3JDaGFubmVsKGNoYW5uZWxJZDogQ2hhbm5lbElkLCBhbGxvd1NsYW5nU2hpZnQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmFjdGl2ZUNoYW5uZWwgPSBjaGFubmVsSWQ7XG4gICAgY29uc3QgcG9vbCA9IERSQUZUUy5maWx0ZXIoKGQpID0+IGQuY2hhbm5lbElkID09PSBjaGFubmVsSWQpO1xuICAgIGNvbnN0IHVuc2VlbiA9IHBvb2wuZmlsdGVyKChkKSA9PiAhdGhpcy5jb21wbGV0ZWREcmFmdElkcy5oYXMoZC5pZCkpO1xuICAgIGNvbnN0IGNob3NlbiA9IHVuc2Vlbi5sZW5ndGggPiAwID8gdW5zZWVuWzBdIDogcG9vbFt0aGlzLmJyb2FkY2FzdHNDb21wbGV0ZWQgJSBwb29sLmxlbmd0aF07XG5cbiAgICB0aGlzLmN1cnJlbnREcmFmdCA9IGNob3NlbjtcbiAgICB0aGlzLnNsb3RWYWx1ZXMgPSB7fTtcbiAgICBmb3IgKGNvbnN0IHNsb3Qgb2YgY2hvc2VuLnNsb3RzKSB7XG4gICAgICB0aGlzLnNsb3RWYWx1ZXNbc2xvdC5pZF0gPSBzbG90LmluaXRpYWxUaWVyO1xuICAgIH1cbiAgICB0aGlzLnNlbGVjdGVkU2xvdEluZGV4ID0gMDtcbiAgICB0aGlzLnR1bmVNb3Zlc0luRHJhZnQgPSAwO1xuICAgIHRoaXMuc2xhbmdTaGlmdEFjdGl2ZSA9IGZhbHNlO1xuICAgIC8vIFRyaWdnZXIgU2xhbmcgU2hpZnRzIG9uIEJyb2FkY2FzdCAjMiwgIzQsICM2LCBhbmQgZXZlcnkgMm5kIGJyb2FkY2FzdCBpbiBlbmRsZXNzIG1vZGVcbiAgICB0aGlzLnNsYW5nU2hpZnRFbGlnaWJsZSA9IGFsbG93U2xhbmdTaGlmdCAmJiAodGhpcy5icm9hZGNhc3RzQ29tcGxldGVkICUgMiA9PT0gMSB8fCBjaGFubmVsSWQgPT09ICdncmFudCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkTmV4dERyYWZ0KCk6IHZvaWQge1xuICAgIGNvbnN0IGF2YWlsYWJsZTogQ2hhbm5lbElkW10gPSB0aGlzLmdyYW50VW5sb2NrZWRcbiAgICAgID8gWydjaGF0JywgJ25ld3NsZXR0ZXInLCAnZ3JhbnQnXVxuICAgICAgOiBbJ2NoYXQnLCAnbmV3c2xldHRlciddO1xuICAgIGNvbnN0IGN1cnJlbnRJZHggPSBhdmFpbGFibGUuaW5kZXhPZih0aGlzLmFjdGl2ZUNoYW5uZWwpO1xuICAgIGNvbnN0IG5leHRDaGFubmVsID0gYXZhaWxhYmxlWyhjdXJyZW50SWR4ICsgMSkgJSBhdmFpbGFibGUubGVuZ3RoXTtcbiAgICB0aGlzLmxvYWREcmFmdEZvckNoYW5uZWwobmV4dENoYW5uZWwsIHRydWUpO1xuICB9XG5cbiAgcHVibGljIGdldFRhcmdldFRpZXJGb3JTbG90KHNsb3RJZDogc3RyaW5nKTogUmVnaXN0ZXJUaWVyIHtcbiAgICBjb25zdCBiYXNlVGFyZ2V0ID0gQ0hBTk5FTF9NQVBbdGhpcy5hY3RpdmVDaGFubmVsXS50YXJnZXRSZWdpc3RlcjtcbiAgICBpZiAoIXRoaXMuc2xhbmdTaGlmdEFjdGl2ZSkgcmV0dXJuIGJhc2VUYXJnZXQ7XG5cbiAgICBjb25zdCBzaGlmdCA9IHRoaXMuY3VycmVudERyYWZ0LnNsYW5nU2hpZnQ7XG4gICAgaWYgKHNoaWZ0LmtpbmQgPT09ICdjaGFubmVsX3NoaWZ0Jykge1xuICAgICAgcmV0dXJuIHNoaWZ0Lm5ld1RhcmdldFRpZXI7XG4gICAgfVxuICAgIGlmIChzaGlmdC5raW5kID09PSAnc2xvdF9zaGlmdCcgJiYgc2hpZnQuYWZmZWN0ZWRTbG90SWQgPT09IHNsb3RJZCkge1xuICAgICAgcmV0dXJuIHNoaWZ0Lm5ld1RhcmdldFRpZXI7XG4gICAgfVxuICAgIHJldHVybiBiYXNlVGFyZ2V0O1xuICB9XG5cbiAgcHVibGljIGdldEFjdGl2ZUNoYW5uZWxUYXJnZXQoKTogUmVnaXN0ZXJUaWVyIHtcbiAgICBjb25zdCBiYXNlVGFyZ2V0ID0gQ0hBTk5FTF9NQVBbdGhpcy5hY3RpdmVDaGFubmVsXS50YXJnZXRSZWdpc3RlcjtcbiAgICBpZiAodGhpcy5zbGFuZ1NoaWZ0QWN0aXZlICYmIHRoaXMuY3VycmVudERyYWZ0LnNsYW5nU2hpZnQua2luZCA9PT0gJ2NoYW5uZWxfc2hpZnQnKSB7XG4gICAgICByZXR1cm4gdGhpcy5jdXJyZW50RHJhZnQuc2xhbmdTaGlmdC5uZXdUYXJnZXRUaWVyO1xuICAgIH1cbiAgICByZXR1cm4gYmFzZVRhcmdldDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2VsZWN0ZWRTbG90KCkge1xuICAgIHJldHVybiB0aGlzLmN1cnJlbnREcmFmdC5zbG90c1t0aGlzLnNlbGVjdGVkU2xvdEluZGV4XSA/PyB0aGlzLmN1cnJlbnREcmFmdC5zbG90c1swXTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2VsZWN0ZWRUaWVyKCk6IFJlZ2lzdGVyVGllciB7XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuZ2V0U2VsZWN0ZWRTbG90KCk7XG4gICAgcmV0dXJuIHRoaXMuc2xvdFZhbHVlc1tzbG90LmlkXSA/PyAxO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdFNsb3QoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3QgY291bnQgPSB0aGlzLmN1cnJlbnREcmFmdC5zbG90cy5sZW5ndGg7XG4gICAgaWYgKGNvdW50ID09PSAwKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZFNsb3RJbmRleCA9ICgoaW5kZXggJSBjb3VudCkgKyBjb3VudCkgJSBjb3VudDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZWxlY3QoKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIHNldERpYWxUaWVyKHRpZXI6IFJlZ2lzdGVyVGllcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgY29uc3Qgc2xvdCA9IHRoaXMuZ2V0U2VsZWN0ZWRTbG90KCk7XG4gICAgaWYgKCFzbG90KSByZXR1cm47XG4gICAgY29uc3QgcHJldiA9IHRoaXMuc2xvdFZhbHVlc1tzbG90LmlkXTtcbiAgICBpZiAocHJldiA9PT0gdGllcikgcmV0dXJuO1xuXG4gICAgdGhpcy5zbG90VmFsdWVzW3Nsb3QuaWRdID0gdGllcjtcbiAgICB0aGlzLnR1bmVNb3Zlc0luRHJhZnQgKz0gMTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlEaWFsKHRpZXIpO1xuXG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5nZXRUYXJnZXRUaWVyRm9yU2xvdChzbG90LmlkKTtcbiAgICBpZiAodGllciA9PT0gdGFyZ2V0KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlMb2NrKCk7XG4gICAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJOZW9uUHVsc2UoMC43LCAnIzAwRTVGRicpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgaWYgbWlkLXJ1biBTbGFuZyBTaGlmdCBzaG91bGQgZmlyZSBub3dcbiAgICBpZiAoXG4gICAgICB0aGlzLnNsYW5nU2hpZnRFbGlnaWJsZSAmJlxuICAgICAgIXRoaXMuc2xhbmdTaGlmdEFjdGl2ZSAmJlxuICAgICAgdGhpcy50dW5lTW92ZXNJbkRyYWZ0ID49IHRoaXMuY3VycmVudERyYWZ0LnNsYW5nU2hpZnQudHJpZ2dlckFmdGVyVHVuZXNcbiAgICApIHtcbiAgICAgIHRoaXMudHJpZ2dlclNsYW5nU2hpZnROb3coKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJTbGFuZ1NoaWZ0Tm93KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNsYW5nU2hpZnRBY3RpdmUpIHJldHVybjtcbiAgICB0aGlzLnNsYW5nU2hpZnRBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuYXVkaW8ucGxheVNsYW5nU2hpZnQoKTtcbiAgICB0aGlzLnJlbmRlcmVyLnRyaWdnZXJOZW9uUHVsc2UoMS4xNSwgJyMwMEU1RkYnKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsxOCwgNDAsIDI0XSk7XG5cbiAgICAvLyBJZiBhIHNwZWNpZmljIHNsb3Qgc2hpZnRlZCwgc2VsZWN0IGl0IHNvIHRoZSBwbGF5ZXIgaW1tZWRpYXRlbHkgc2VlcyB0aGUgY2hhbmdlXG4gICAgY29uc3Qgc2hpZnQgPSB0aGlzLmN1cnJlbnREcmFmdC5zbGFuZ1NoaWZ0O1xuICAgIGlmIChzaGlmdC5raW5kID09PSAnc2xvdF9zaGlmdCcgJiYgc2hpZnQuYWZmZWN0ZWRTbG90SWQpIHtcbiAgICAgIGNvbnN0IGlkeCA9IHRoaXMuY3VycmVudERyYWZ0LnNsb3RzLmZpbmRJbmRleCgocykgPT4gcy5pZCA9PT0gc2hpZnQuYWZmZWN0ZWRTbG90SWQpO1xuICAgICAgaWYgKGlkeCA+PSAwKSB0aGlzLnNlbGVjdGVkU2xvdEluZGV4ID0gaWR4O1xuICAgIH1cblxuICAgIHRoaXMuc2hvd1RvYXN0KGBcdTI2QTEgU0xBTkcgU0hJRlQ6ICR7c2hpZnQuaGVhZGxpbmV9YCwgZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyQWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGdldENvbnNpc3RlbmN5KCk6IHsgdHVuZWQ6IG51bWJlcjsgdG90YWw6IG51bWJlcjsgcmF0aW86IG51bWJlciB9IHtcbiAgICBjb25zdCBzbG90cyA9IHRoaXMuY3VycmVudERyYWZ0LnNsb3RzO1xuICAgIGxldCB0dW5lZCA9IDA7XG4gICAgZm9yIChjb25zdCBzIG9mIHNsb3RzKSB7XG4gICAgICBpZiAodGhpcy5zbG90VmFsdWVzW3MuaWRdID09PSB0aGlzLmdldFRhcmdldFRpZXJGb3JTbG90KHMuaWQpKSB7XG4gICAgICAgIHR1bmVkICs9IDE7XG4gICAgICB9XG4gICAgfVxuICAgIGNvbnN0IHRvdGFsID0gTWF0aC5tYXgoMSwgc2xvdHMubGVuZ3RoKTtcbiAgICByZXR1cm4geyB0dW5lZCwgdG90YWwsIHJhdGlvOiB0dW5lZCAvIHRvdGFsIH07XG4gIH1cblxuICBwdWJsaWMgYXR0ZW1wdEJyb2FkY2FzdCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IHsgdHVuZWQsIHRvdGFsIH0gPSB0aGlzLmdldENvbnNpc3RlbmN5KCk7XG5cbiAgICBpZiAodHVuZWQgPCB0b3RhbCkge1xuICAgICAgdGhpcy5zdHJpa2VzICs9IDE7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGFzaCgpO1xuICAgICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyTmVvblB1bHNlKDAuOCwgJyNGRjVDNzcnKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzApO1xuXG4gICAgICAvLyBGb2N1cyB0aGUgZmlyc3QgY2xhc2hpbmcgc2xvdFxuICAgICAgY29uc3QgYmFkSWR4ID0gdGhpcy5jdXJyZW50RHJhZnQuc2xvdHMuZmluZEluZGV4KFxuICAgICAgICAocykgPT4gdGhpcy5zbG90VmFsdWVzW3MuaWRdICE9PSB0aGlzLmdldFRhcmdldFRpZXJGb3JTbG90KHMuaWQpLFxuICAgICAgKTtcbiAgICAgIGlmIChiYWRJZHggPj0gMCkgdGhpcy5zZWxlY3RlZFNsb3RJbmRleCA9IGJhZElkeDtcblxuICAgICAgaWYgKHRoaXMuc3RyaWtlcyA+PSBNQVhfU1RSSUtFUykge1xuICAgICAgICB0aGlzLmZpbmlzaFNoaWZ0KGZhbHNlKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCByZW1haW5pbmcgPSB0b3RhbCAtIHR1bmVkO1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIGAke3JlbWFpbmluZ30gcGhyYXNlJHtyZW1haW5pbmcgPiAxID8gJ3MnIDogJyd9IHN0aWxsIGNsYXNoISBDaGVjayB0aGUgQ29hY2ggVGlwLmAsXG4gICAgICAgIHRydWUsXG4gICAgICApO1xuICAgICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBTdWNjZXNzZnVsIEJyb2FkY2FzdCFcbiAgICB0aGlzLmNvbXBsZXRlZERyYWZ0SWRzLmFkZCh0aGlzLmN1cnJlbnREcmFmdC5pZCk7XG4gICAgdGhpcy5icm9hZGNhc3RzQ29tcGxldGVkICs9IDE7XG4gICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgIGNvbnN0IGJhc2VSZXAgPSB0aGlzLmFjdGl2ZUNoYW5uZWwgPT09ICdncmFudCcgPyA4NSA6IHRoaXMuYWN0aXZlQ2hhbm5lbCA9PT0gJ25ld3NsZXR0ZXInID8gNzAgOiA2MDtcbiAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDQ1LCAodGhpcy5zdHJlYWsgLSAxKSAqIDE1KTtcbiAgICBjb25zdCBzaGlmdEJvbnVzID0gdGhpcy5zbGFuZ1NoaWZ0QWN0aXZlID8gMjUgOiAwO1xuICAgIGNvbnN0IGVhcm5lZCA9IGJhc2VSZXAgKyBzdHJlYWtCb251cyArIHNoaWZ0Qm9udXM7XG4gICAgdGhpcy5yZXAgKz0gZWFybmVkO1xuICAgIHRoaXMuc2F2ZWQudG90YWxCcm9hZGNhc3RzICs9IDE7XG5cbiAgICBsZXQgdW5sb2NrZWROb3cgPSBmYWxzZTtcbiAgICBpZiAoIXRoaXMuZ3JhbnRVbmxvY2tlZCAmJiB0aGlzLnJlcCA+PSBDSEFOTkVMX01BUC5ncmFudC51bmxvY2tSZXApIHtcbiAgICAgIHRoaXMuZ3JhbnRVbmxvY2tlZCA9IHRydWU7XG4gICAgICB1bmxvY2tlZE5vdyA9IHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy5hdWRpby5wbGF5UHVibGlzaCgpO1xuICAgIGlmICh1bmxvY2tlZE5vdykge1xuICAgICAgc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlVbmxvY2soKSwgMjIwKTtcbiAgICB9XG4gICAgdGhpcy5yZW5kZXJlci50cmlnZ2VyTmVvblB1bHNlKDEuMiwgJyMwMEU1RkYnKTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsxNSwgMzAsIDIwXSk7XG4gICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcblxuICAgIGlmICh1bmxvY2tlZE5vdykge1xuICAgICAgdGhpcy5zaG93VG9hc3QoYE9OIEFJUiEgKyR7ZWFybmVkfSBSRVAgXHUyMDIyIEdSQU5UIFBST1BPU0FMIFVOTE9DS0VEIWAsIGZhbHNlKTtcbiAgICB9IGVsc2UgaWYgKHNoaWZ0Qm9udXMgPiAwKSB7XG4gICAgICB0aGlzLnNob3dUb2FzdChgT04gQUlSISArJHtlYXJuZWR9IFJFUCAoSW5jbHVkZXMgKyR7c2hpZnRCb251c30gU2xhbmcgU2hpZnQgQm9udXMhKWAsIGZhbHNlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaG93VG9hc3QoYE9OIEFJUiEgKyR7ZWFybmVkfSBTVFVESU8gUkVQYCwgZmFsc2UpO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5lbmRsZXNzTW9kZSAmJiB0aGlzLmJyb2FkY2FzdHNDb21wbGV0ZWQgPj0gU0hJRlRfR09BTF9CUk9BRENBU1RTKSB7XG4gICAgICB0aGlzLmZpbmlzaFNoaWZ0KHRydWUpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkTmV4dERyYWZ0KCk7XG4gICAgdGhpcy5yZW5kZXJBbGwoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU2hpZnQodmljdG9yeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuXG4gICAgY29uc3QgcmFuayA9IGdldEFnZW5jeVJhbmsodGhpcy5yZXApO1xuICAgIHRoaXMuZW5kRXllYnJvd0VsLnRleHRDb250ZW50ID0gdmljdG9yeSA/ICdQUklNRSBTSElGVCBDT01QTEVURScgOiAnU0lHTkFMIExPU1QgXHUyMDIyIDMgU1RSSUtFUyc7XG4gICAgdGhpcy5lbmRIZWFkaW5nRWwudGV4dENvbnRlbnQgPSB2aWN0b3J5ID8gJ1NUVURJTyBPTiBBSVIhJyA6ICdCUk9BRENBU1QgSEFMVEVEJztcbiAgICB0aGlzLmVuZERlc2NFbC50ZXh0Q29udGVudCA9IHZpY3RvcnlcbiAgICAgID8gYE91dHN0YW5kaW5nIGNvYWNoaW5nISBZb3UgdHVuZWQgJHt0aGlzLmJyb2FkY2FzdHNDb21wbGV0ZWR9IG11bHRpLWNoYW5uZWwgZHJhZnRzIGFuZCBlbGV2YXRlZCB0aGUgYWdlbmN5IHRvICR7cmFuay5sYWJlbH0uYFxuICAgICAgOiBgVG9vIG1hbnkgcmVnaXN0ZXIgY2xhc2hlcyBzbGlwcGVkIHRocm91Z2ggb24gYWlyLiBSZXZpZXcgZWFjaCBjaGFubmVsJ3MgdGFyZ2V0IHRvbmUgYW5kIGxhdW5jaCBhIGZyZXNoIHNoaWZ0IWA7XG5cbiAgICB0aGlzLmVuZFJlcEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMucmVwKTtcbiAgICB0aGlzLmVuZFJhdGluZ0VsLnRleHRDb250ZW50ID0gYCR7cmFuay5zdGFycy50b0ZpeGVkKDEpfSBcdTI2MDVgO1xuICAgIHRoaXMuZW5kQnJvYWRjYXN0c0VsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuYnJvYWRjYXN0c0NvbXBsZXRlZCk7XG4gICAgdGhpcy5lbmRTdHJlYWtFbC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmJlc3RTdHJlYWspO1xuXG4gICAgaWYgKHZpY3RvcnkpIHtcbiAgICAgIHRoaXMuY29udGludWVCdG4uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29udGludWVCdG4uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5hcHBSb290LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZW5kT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlbmRlckFsbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCBpc0Vycm9yOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jb2FjaEFsZXJ0TWVzc2FnZSA9IG1lc3NhZ2U7XG4gICAgdGhpcy5jb2FjaEFsZXJ0RXJyb3IgPSBpc0Vycm9yO1xuICAgIHRoaXMudG9hc3RUaW1lciA9IDIuNjtcbiAgICB0aGlzLnRvYXN0QmFubmVyRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFsbCgpOiB2b2lkIHtcbiAgICBjb25zdCB7IHR1bmVkLCB0b3RhbCwgcmF0aW8gfSA9IHRoaXMuZ2V0Q29uc2lzdGVuY3koKTtcbiAgICBjb25zdCByYW5rID0gZ2V0QWdlbmN5UmFuayh0aGlzLnJlcCk7XG4gICAgY29uc3Qgc2VsZWN0ZWRTbG90ID0gdGhpcy5nZXRTZWxlY3RlZFNsb3QoKTtcbiAgICBjb25zdCBzZWxlY3RlZFRpZXIgPSB0aGlzLmdldFNlbGVjdGVkVGllcigpO1xuICAgIGNvbnN0IHNsb3RUYXJnZXRUaWVyID0gdGhpcy5nZXRUYXJnZXRUaWVyRm9yU2xvdChzZWxlY3RlZFNsb3QuaWQpO1xuICAgIGNvbnN0IGNoYW5uZWxUYXJnZXRUaWVyID0gdGhpcy5nZXRBY3RpdmVDaGFubmVsVGFyZ2V0KCk7XG5cbiAgICAvLyBVcGRhdGUgV2F2ZSBSZW5kZXJlciBzdGF0ZVxuICAgIHRoaXMucmVuZGVyZXIuc2V0U3RhdGUocmF0aW8sIHRoaXMuc2xhbmdTaGlmdEFjdGl2ZSk7XG5cbiAgICAvLyBUb3AgSFVEXG4gICAgdGhpcy5yZXBWYWx1ZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMucmVwKTtcbiAgICB0aGlzLnN0cmVha1ZhbHVlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdHJlYWspO1xuICAgIHRoaXMuYWdlbmN5UmFua0VsLnRleHRDb250ZW50ID0gYCR7cmFuay5sYWJlbH0gXHUyMDIyICR7cmFuay5zdGFycy50b0ZpeGVkKDEpfSBcdTI2MDVgO1xuXG4gICAgY29uc3QgbGl2ZXNMZWZ0ID0gTWF0aC5tYXgoMCwgTUFYX1NUUklLRVMgLSB0aGlzLnN0cmlrZXMpO1xuICAgIHRoaXMuc3RyaWtlc0RvdHNFbC50ZXh0Q29udGVudCA9ICdcdTI1Q0YnLnJlcGVhdChsaXZlc0xlZnQpICsgJ1x1MjVDQicucmVwZWF0KHRoaXMuc3RyaWtlcyk7XG4gICAgdGhpcy5zdHJpa2VzRG90c0VsLnN0eWxlLmNvbG9yID0gbGl2ZXNMZWZ0IDw9IDEgPyAnI2ZmNWM3NycgOiBsaXZlc0xlZnQgPT09IDIgPyAnI2ZmYjMwMCcgOiAnIzJlZjJiOCc7XG5cbiAgICAvLyBUb25lLVdhdmUgTW9uaXRvciBIVURcbiAgICBjb25zdCBwY3QgPSBNYXRoLnJvdW5kKHJhdGlvICogMTAwKTtcbiAgICB0aGlzLmNvbnNpc3RlbmN5UGN0RWwudGV4dENvbnRlbnQgPSBgJHtwY3R9JWA7XG4gICAgdGhpcy53YXZlTW9uaXRvckVsLmNsYXNzTGlzdC50b2dnbGUoJ2xvY2tlZCcsIHJhdGlvID49IDEpO1xuICAgIHRoaXMud2F2ZU1vbml0b3JFbC5jbGFzc0xpc3QudG9nZ2xlKCdzaGlmdGVkJywgdGhpcy5zbGFuZ1NoaWZ0QWN0aXZlICYmIHJhdGlvIDwgMSk7XG4gICAgdGhpcy53YXZlU3RhdHVzTGFiZWxFbC50ZXh0Q29udGVudCA9IHJhdGlvID49IDFcbiAgICAgID8gJ1NJR05BTCBMT0NLRUQgXHUyMDIyIFJFQURZIFRPIEJST0FEQ0FTVCdcbiAgICAgIDogdGhpcy5zbGFuZ1NoaWZ0QWN0aXZlXG4gICAgICAgID8gJ1NMQU5HIFNISUZUIEFDVElWRSBcdTIwMjIgUkUtVFVOSU5HJ1xuICAgICAgICA6ICdUT05FLVdBVkUgTU9OSVRPUiBcdTIwMjIgU0NBTk5JTkcnO1xuXG4gICAgaWYgKHRoaXMuc2xhbmdTaGlmdEFjdGl2ZSkge1xuICAgICAgdGhpcy5zbGFuZ0Jhbm5lckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgY29uc3Qgc2hpZnQgPSB0aGlzLmN1cnJlbnREcmFmdC5zbGFuZ1NoaWZ0O1xuICAgICAgY29uc3Qgc2NvcGUgPSBzaGlmdC5raW5kID09PSAnY2hhbm5lbF9zaGlmdCcgPyAnQUxMIFNMT1RTJyA6ICdcdTI2QTEgU0xPVCc7XG4gICAgICB0aGlzLnNsYW5nQmFubmVyVGV4dEVsLnRleHRDb250ZW50ID0gYCR7c2hpZnQuaGVhZGxpbmV9ICgke3Njb3BlfSBcdTIxOTIgJHtUSUVSX05BTUVTW3NoaWZ0Lm5ld1RhcmdldFRpZXJdfSlgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNsYW5nQmFubmVyRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgLy8gQ2hhbm5lbHMgUmFpbFxuICAgIHRoaXMuY2hhbm5lbHNMaXN0RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBjaCBvZiBDSEFOTkVMUykge1xuICAgICAgY29uc3QgaXNMb2NrZWQgPSBjaC51bmxvY2tSZXAgPiAwICYmICF0aGlzLmdyYW50VW5sb2NrZWQ7XG4gICAgICBjb25zdCBpc0FjdGl2ZSA9IGNoLmlkID09PSB0aGlzLmFjdGl2ZUNoYW5uZWw7XG4gICAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjYXJkLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYGNoYW5uZWwtY2FyZCR7aXNBY3RpdmUgPyAnIGFjdGl2ZScgOiAnJ30ke2lzTG9ja2VkID8gJyBsb2NrZWQnIDogJyd9YDtcbiAgICAgIGNhcmQuZGF0YXNldC5jaGFubmVsID0gY2guaWQ7XG5cbiAgICAgIGNvbnN0IGVmZmVjdGl2ZVRpZXIgPSBpc0FjdGl2ZSA/IGNoYW5uZWxUYXJnZXRUaWVyIDogY2gudGFyZ2V0UmVnaXN0ZXI7XG4gICAgICBjb25zdCB0aWVyTGFiZWwgPSBpc0xvY2tlZFxuICAgICAgICA/IGBcdUQ4M0RcdUREMTIgJHt0aGlzLnJlcH0vJHtjaC51bmxvY2tSZXB9IFJFUGBcbiAgICAgICAgOiBgJHtUSUVSX05BTUVTW2VmZmVjdGl2ZVRpZXJdfSR7aXNBY3RpdmUgJiYgdGhpcy5zbGFuZ1NoaWZ0QWN0aXZlICYmIHRoaXMuY3VycmVudERyYWZ0LnNsYW5nU2hpZnQua2luZCA9PT0gJ2NoYW5uZWxfc2hpZnQnID8gJyBcdTI2QTEnIDogJyd9YDtcblxuICAgICAgY29uc3QgdW5sb2NrUGN0ID0gaXNMb2NrZWQgPyBNYXRoLm1pbigxMDAsIE1hdGgucm91bmQoKHRoaXMucmVwIC8gY2gudW5sb2NrUmVwKSAqIDEwMCkpIDogMTAwO1xuXG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGltZyBjbGFzcz1cImNoYW5uZWwtaWNvblwiIHNyYz1cIiR7Y2guaWNvbn1cIiBhbHQ9XCJcIiB3aWR0aD1cIjQ4XCIgaGVpZ2h0PVwiNDhcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNoYW5uZWwtaW5mb1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaGFubmVsLW5hbWVcIj4ke2NoLnNob3J0VGl0bGV9PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNoYW5uZWwtYXVkaWVuY2VcIj4ke2NoLmF1ZGllbmNlfTwvZGl2PlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hhbm5lbC10aWVyLXRhZyB0aWVyLXRhZy0ke2VmZmVjdGl2ZVRpZXJ9XCI+JHt0aWVyTGFiZWx9PC9zcGFuPlxuICAgICAgICAgICR7aXNMb2NrZWQgPyBgPGRpdiBjbGFzcz1cInVubG9jay1iYXJcIj48ZGl2IGNsYXNzPVwidW5sb2NrLWJhci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3VubG9ja1BjdH0lXCI+PC9kaXY+PC9kaXY+YCA6ICcnfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc2VsZWN0Q2hhbm5lbChjaC5pZCk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuY2hhbm5lbHNMaXN0RWwuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfVxuXG4gICAgLy8gRHJhZnQgSGVhZGVyXG4gICAgdGhpcy50b3BpY1BpbGxFbC50ZXh0Q29udGVudCA9IHRoaXMuY3VycmVudERyYWZ0LnRvcGljLnRvVXBwZXJDYXNlKCk7XG4gICAgdGhpcy50YXJnZXRQaWxsRWwudGV4dENvbnRlbnQgPSBgVEFSR0VUOiAke1RJRVJfTkFNRVNbY2hhbm5lbFRhcmdldFRpZXJdfSR7XG4gICAgICB0aGlzLnNsYW5nU2hpZnRBY3RpdmUgJiYgdGhpcy5jdXJyZW50RHJhZnQuc2xhbmdTaGlmdC5raW5kID09PSAnY2hhbm5lbF9zaGlmdCcgPyAnIFx1MjZBMSBTSElGVEVEJyA6ICcnXG4gICAgfWA7XG4gICAgdGhpcy50YXJnZXRQaWxsRWwuY2xhc3NOYW1lID0gYHRhcmdldC1waWxsIHRpZXItJHtjaGFubmVsVGFyZ2V0VGllcn0ke1xuICAgICAgdGhpcy5zbGFuZ1NoaWZ0QWN0aXZlID8gJyBzaGlmdGVkLXB1bHNlJyA6ICcnXG4gICAgfWA7XG4gICAgdGhpcy5zbG90UHJvZ3Jlc3NFbC50ZXh0Q29udGVudCA9IGAke3R1bmVkfSAvICR7dG90YWx9IFRVTkVEYDtcblxuICAgIC8vIERyYWZ0IEJvZHkgd2l0aCBjbGlja2FibGUgaW5saW5lIFRvbmUtQnJlYWtlciBzbG90c1xuICAgIHRoaXMuZHJhZnRCb2R5RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5jdXJyZW50RHJhZnQuc2VnbWVudHMpIHtcbiAgICAgIGlmICh0eXBlb2Ygc2VnID09PSAnc3RyaW5nJykge1xuICAgICAgICB0aGlzLmRyYWZ0Qm9keUVsLmFwcGVuZENoaWxkKGRvY3VtZW50LmNyZWF0ZVRleHROb2RlKHNlZykpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgc2xvdElkeCA9IHRoaXMuY3VycmVudERyYWZ0LnNsb3RzLmZpbmRJbmRleCgocykgPT4gcy5pZCA9PT0gc2VnLnNsb3RJZCk7XG4gICAgICAgIGNvbnN0IHNsb3QgPSB0aGlzLmN1cnJlbnREcmFmdC5zbG90c1tzbG90SWR4XTtcbiAgICAgICAgY29uc3QgdmFsID0gdGhpcy5zbG90VmFsdWVzW3Nsb3QuaWRdO1xuICAgICAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmdldFRhcmdldFRpZXJGb3JTbG90KHNsb3QuaWQpO1xuICAgICAgICBjb25zdCBpc1R1bmVkID0gdmFsID09PSB0YXJnZXQ7XG4gICAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSBzbG90SWR4ID09PSB0aGlzLnNlbGVjdGVkU2xvdEluZGV4O1xuICAgICAgICBjb25zdCBpc1NoaWZ0ZWRTbG90ID1cbiAgICAgICAgICB0aGlzLnNsYW5nU2hpZnRBY3RpdmUgJiZcbiAgICAgICAgICB0aGlzLmN1cnJlbnREcmFmdC5zbGFuZ1NoaWZ0LmtpbmQgPT09ICdzbG90X3NoaWZ0JyAmJlxuICAgICAgICAgIHRoaXMuY3VycmVudERyYWZ0LnNsYW5nU2hpZnQuYWZmZWN0ZWRTbG90SWQgPT09IHNsb3QuaWQ7XG5cbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgcGhyYXNlLXNsb3Qke2lzVHVuZWQgPyAnIHR1bmVkJyA6ICcnfSR7aXNTZWxlY3RlZCA/ICcgc2VsZWN0ZWQnIDogJyd9JHtpc1NoaWZ0ZWRTbG90ID8gJyBzaGlmdGVkLXNsb3QnIDogJyd9YDtcbiAgICAgICAgYnRuLmRhdGFzZXQuc2xvdEluZGV4ID0gU3RyaW5nKHNsb3RJZHgpO1xuXG4gICAgICAgIGNvbnN0IGJhZGdlVGV4dCA9IGlzU2hpZnRlZFNsb3RcbiAgICAgICAgICA/IGBcdTI2QTEgJHtUSUVSX05BTUVTW3RhcmdldF19YFxuICAgICAgICAgIDogaXNUdW5lZFxuICAgICAgICAgICAgPyAnXHUyNzEzJ1xuICAgICAgICAgICAgOiBgJHtzbG90SWR4ICsgMX1gO1xuICAgICAgICBidG4uaW5uZXJIVE1MID0gYDxzcGFuPiR7c2xvdC5vcHRpb25zW3ZhbF19PC9zcGFuPjxzcGFuIGNsYXNzPVwic2xvdC1iYWRnZVwiPiR7YmFkZ2VUZXh0fTwvc3Bhbj5gO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc2VsZWN0U2xvdChzbG90SWR4KTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZHJhZnRCb2R5RWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb2FjaCBUaXAgQmFyIChkb3VibGVzIGFzIG5vbi1vdmVybGFwcGluZyBzdGF0dXMvYWxlcnQgYmFyKVxuICAgIGNvbnN0IHJlYXNvbiA9IHNlbGVjdGVkU2xvdC5jbGFzaFJlYXNvbnNbc2VsZWN0ZWRUaWVyXTtcbiAgICBjb25zdCB0YXJnZXROYW1lID0gVElFUl9OQU1FU1tzbG90VGFyZ2V0VGllcl07XG4gICAgaWYgKHRoaXMuY29hY2hBbGVydE1lc3NhZ2UpIHtcbiAgICAgIHRoaXMuY29hY2hUYWdFbC50ZXh0Q29udGVudCA9IHRoaXMuY29hY2hBbGVydEVycm9yID8gJ1NJR05BTCBDTEFTSCcgOiAnU1RVRElPIEFMRVJUJztcbiAgICAgIHRoaXMuY29hY2hUaXBFbC50ZXh0Q29udGVudCA9IHRoaXMuY29hY2hBbGVydE1lc3NhZ2U7XG4gICAgICB0aGlzLmNvYWNoQmFyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnYWxlcnQtZXJyb3InLCB0aGlzLmNvYWNoQWxlcnRFcnJvcik7XG4gICAgICB0aGlzLmNvYWNoQmFyRWwuY2xhc3NMaXN0LnRvZ2dsZSgnYWxlcnQtY3lhbicsICF0aGlzLmNvYWNoQWxlcnRFcnJvcik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29hY2hUYWdFbC50ZXh0Q29udGVudCA9ICdDT0FDSCBUSVAnO1xuICAgICAgdGhpcy5jb2FjaEJhckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2FsZXJ0LWVycm9yJywgJ2FsZXJ0LWN5YW4nKTtcbiAgICAgIGlmIChzZWxlY3RlZFRpZXIgPT09IHNsb3RUYXJnZXRUaWVyKSB7XG4gICAgICAgIHRoaXMuY29hY2hUaXBFbC50ZXh0Q29udGVudCA9IGBcdTI3MTMgTG9ja2VkIHRvICR7dGFyZ2V0TmFtZX0hICR7cmVhc29ufWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNvYWNoVGlwRWwudGV4dENvbnRlbnQgPSBgJHtyZWFzb259IERpYWwgdGhpcyBzbG90IHRvICR7dGFyZ2V0TmFtZX0uYDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyAzLVRpZXIgRm9ybWFsaXR5IERpYWwgU2xpZGVyXG4gICAgY29uc3QgaXNTaGlmdGVkU2VsZWN0ZWQgPVxuICAgICAgdGhpcy5zbGFuZ1NoaWZ0QWN0aXZlICYmXG4gICAgICB0aGlzLmN1cnJlbnREcmFmdC5zbGFuZ1NoaWZ0LmtpbmQgPT09ICdzbG90X3NoaWZ0JyAmJlxuICAgICAgdGhpcy5jdXJyZW50RHJhZnQuc2xhbmdTaGlmdC5hZmZlY3RlZFNsb3RJZCA9PT0gc2VsZWN0ZWRTbG90LmlkO1xuXG4gICAgdGhpcy5kaWFsU2xvdEluZGljYXRvckVsLnRleHRDb250ZW50ID0gYFBIUkFTRSAke3RoaXMuc2VsZWN0ZWRTbG90SW5kZXggKyAxfSBPRiAke3RvdGFsfSR7aXNTaGlmdGVkU2VsZWN0ZWQgPyAnIFx1MjAyMiBcdTI2QTEgU0hJRlRFRCcgOiAnJ31gO1xuXG4gICAgY29uc3QgdGh1bWJQY3QgPSBzZWxlY3RlZFRpZXIgPT09IDAgPyAwIDogc2VsZWN0ZWRUaWVyID09PSAxID8gNTAgOiAxMDA7XG4gICAgY29uc3QgdGFyZ2V0UGN0ID0gc2xvdFRhcmdldFRpZXIgPT09IDAgPyAwIDogc2xvdFRhcmdldFRpZXIgPT09IDEgPyA1MCA6IDEwMDtcbiAgICB0aGlzLnNsaWRlclRodW1iRWwuc3R5bGUubGVmdCA9IGAke3RodW1iUGN0fSVgO1xuICAgIHRoaXMuc2xpZGVyVGh1bWJFbC5zZXRBdHRyaWJ1dGUoJ2FyaWEtdmFsdWVub3cnLCBTdHJpbmcoc2VsZWN0ZWRUaWVyKSk7XG4gICAgdGhpcy5zbGlkZXJGaWxsRWwuc3R5bGUud2lkdGggPSBgJHtNYXRoLm1heCg4LCB0aHVtYlBjdCl9JWA7XG4gICAgdGhpcy5zbGlkZXJUYXJnZXRNYXJrZXJFbC5zdHlsZS5sZWZ0ID0gYCR7dGFyZ2V0UGN0fSVgO1xuICAgIHRoaXMudGFyZ2V0RmxhZ0VsLnRleHRDb250ZW50ID0gaXNTaGlmdGVkU2VsZWN0ZWQgPyAnXHUyNkExIFRBUkdFVCcgOiAnVEFSR0VUJztcblxuICAgIGZvciAoY29uc3QgYnRuIG9mIHRoaXMudGllckJ1dHRvbnMpIHtcbiAgICAgIGNvbnN0IHQgPSBOdW1iZXIoYnRuLmRhdGFzZXQudGllcikgYXMgUmVnaXN0ZXJUaWVyO1xuICAgICAgYnRuLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgdCA9PT0gc2VsZWN0ZWRUaWVyKTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy10YXJnZXQnLCB0ID09PSBzbG90VGFyZ2V0VGllcik7XG4gICAgfVxuXG4gICAgLy8gQnJvYWRjYXN0IEJ1dHRvblxuICAgIGNvbnN0IHJlYWR5ID0gcmF0aW8gPj0gMTtcbiAgICB0aGlzLmJyb2FkY2FzdEJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIHJlYWR5KTtcbiAgICB0aGlzLmJyb2FkY2FzdEJ0bkxhYmVsLnRleHRDb250ZW50ID0gcmVhZHkgPyAnQlJPQURDQVNUIE9OIEFJUicgOiBgQlJPQURDQVNUICgke3R1bmVkfS8ke3RvdGFsfSBUVU5FRClgO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZChkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZ2FtZXBhZENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gLT0gZHQ7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGZvciAoY29uc3QgcGFkIG9mIHBhZHMpIHtcbiAgICAgIGlmICghcGFkKSBjb250aW51ZTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiBwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuc3RhcnROZXdTaGlmdCgpO1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGF4WCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgICBpZiAocGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkIHx8IGF4WCA8IC0wLjYpIHtcbiAgICAgICAgY29uc3QgY3VyID0gdGhpcy5nZXRTZWxlY3RlZFRpZXIoKTtcbiAgICAgICAgaWYgKGN1ciA+IDApIHRoaXMuc2V0RGlhbFRpZXIoKGN1ciAtIDEpIGFzIFJlZ2lzdGVyVGllcik7XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4yMjtcbiAgICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkIHx8IGF4WCA+IDAuNikge1xuICAgICAgICBjb25zdCBjdXIgPSB0aGlzLmdldFNlbGVjdGVkVGllcigpO1xuICAgICAgICBpZiAoY3VyIDwgMikgdGhpcy5zZXREaWFsVGllcigoY3VyICsgMSkgYXMgUmVnaXN0ZXJUaWVyKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjIyO1xuICAgICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1s0XT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1sxMl0/LnByZXNzZWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RTbG90KHRoaXMuc2VsZWN0ZWRTbG90SW5kZXggLSAxKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjIyO1xuICAgICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1sxM10/LnByZXNzZWQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RTbG90KHRoaXMuc2VsZWN0ZWRTbG90SW5kZXggKyAxKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjIyO1xuICAgICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLmF0dGVtcHRCcm9hZGNhc3QoKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjM1O1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICB0aGlzLnJlbmRlcmVyLnVwZGF0ZShkdCk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG5cbiAgICBpZiAodGhpcy50b2FzdFRpbWVyID4gMCkge1xuICAgICAgdGhpcy50b2FzdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudG9hc3RUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuY29hY2hBbGVydE1lc3NhZ2UgPSBudWxsO1xuICAgICAgICB0aGlzLnJlbmRlckFsbCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVhZG9ubHkgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgTWF0aC5tYXgoMC4wMDEsIChub3cgLSB0aGlzLmxhc3RSYWZUaW1lKSAvIDEwMDApKTtcbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gbm93O1xuICAgIHRoaXMuc3RlcChkdCk7XG4gICAgdGhpcy5yZW5kZXJlci5yZW5kZXIoKTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IHsgcmF0aW8gfSA9IHRoaXMuZ2V0Q29uc2lzdGVuY3koKTtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5nZXRTZWxlY3RlZFNsb3QoKTtcbiAgICBjb25zdCByYW5rID0gZ2V0QWdlbmN5UmFuayh0aGlzLnJlcCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5yZXAsXG4gICAgICByZXA6IHRoaXMucmVwLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIE1BWF9TVFJJS0VTIC0gdGhpcy5zdHJpa2VzKSxcbiAgICAgIHN0cmlrZXM6IHRoaXMuc3RyaWtlcyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBicm9hZGNhc3RzQ29tcGxldGVkOiB0aGlzLmJyb2FkY2FzdHNDb21wbGV0ZWQsXG4gICAgICBhZ2VuY3lSYXRpbmc6IHJhbmsuc3RhcnMsXG4gICAgICBhY3RpdmVDaGFubmVsOiB0aGlzLmFjdGl2ZUNoYW5uZWwsXG4gICAgICB0YXJnZXRSZWdpc3RlcjogdGhpcy5nZXRBY3RpdmVDaGFubmVsVGFyZ2V0KCksXG4gICAgICBjb25zaXN0ZW5jeTogTWF0aC5yb3VuZChyYXRpbyAqIDEwMCksXG4gICAgICBzZWxlY3RlZFNsb3RJbmRleDogdGhpcy5zZWxlY3RlZFNsb3RJbmRleCxcbiAgICAgIHNsYW5nU2hpZnRBY3RpdmU6IHRoaXMuc2xhbmdTaGlmdEFjdGl2ZSxcbiAgICAgIGdyYW50VW5sb2NrZWQ6IHRoaXMuZ3JhbnRVbmxvY2tlZCxcbiAgICAgIGRyYWZ0SWQ6IHRoaXMuY3VycmVudERyYWZ0LmlkLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHNlbGVjdGVkU2xvdElkOiBzbG90LmlkLFxuICAgICAgICBzZWxlY3RlZFRpZXI6IHRoaXMuZ2V0U2VsZWN0ZWRUaWVyKCksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLnJlbmRlcmVyLnJlbmRlcigpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0KCkge1xuICAgICAgICBzZWxmLnN0YXJ0TmV3U2hpZnQoKTtcbiAgICAgIH0sXG4gICAgICBzZWxlY3RDaGFubmVsKGNoYW5uZWxJZDogQ2hhbm5lbElkKSB7XG4gICAgICAgIHNlbGYuc2VsZWN0Q2hhbm5lbChjaGFubmVsSWQpO1xuICAgICAgfSxcbiAgICAgIHNlbGVjdFNsb3QoaW5kZXg6IG51bWJlcikge1xuICAgICAgICBzZWxmLnNlbGVjdFNsb3QoaW5kZXgpO1xuICAgICAgfSxcbiAgICAgIHNldERpYWxUaWVyKHRpZXI6IFJlZ2lzdGVyVGllcikge1xuICAgICAgICBzZWxmLnNldERpYWxUaWVyKHRpZXIpO1xuICAgICAgfSxcbiAgICAgIGJyb2FkY2FzdCgpIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuYXR0ZW1wdEJyb2FkY2FzdCgpO1xuICAgICAgfSxcbiAgICAgIHRyaWdnZXJTbGFuZ1NoaWZ0Tm93KCkge1xuICAgICAgICBzZWxmLnRyaWdnZXJTbGFuZ1NoaWZ0Tm93KCk7XG4gICAgICB9LFxuICAgIH07XG4gICAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG4gIH1cbn1cblxubmV3IFRvbmVUdW5lckdhbWUoKTtcbiJdLAogICJtYXBwaW5ncyI6ICI7O0FBNERBLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FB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
