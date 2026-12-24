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
  var CivicAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.24,
        sfxVolume: 0.65,
        muteStorageKey: "civic_dispatch_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/civic_bgm.mp3",
        paper_rustle: "assets/audio/paper_rustle.wav",
        card_snap: "assets/audio/card_snap.wav",
        stamp_thud: "assets/audio/stamp_thud.wav",
        chime_success: "assets/audio/chime_success.wav",
        alert_mismatch: "assets/audio/alert_mismatch.wav",
        upgrade_fanfare: "assets/audio/upgrade_fanfare.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.24, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.manager.unlock();
      this.manager.playSfx(key, {
        volume: opts?.volume ?? 0.72,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var civicAudio = new CivicAudio();

  // src/data/chapters.ts
  var CHAPTERS = [
    {
      id: "ch1_reservoir",
      number: 1,
      title: "The Reservoir Anomaly",
      subtitle: "Hillcrest Basin Water Clarity Crisis",
      departments: "Water & Power + Environmental Science",
      focusWords: ["analyze", "corroborate", "ambiguous", "mitigate"],
      leadCharacterId: "vance",
      partnerCharacterId: "lin",
      briefingSummary: "Overnight turbidity spikes at Hillcrest Reservoir have triggered alarms. Coordinate Director Vance and Dr. Lin before a false boil-water panic hits the city.",
      upgrade: {
        id: "upg_bio_filtration",
        name: "Hillcrest Smart Bio-Filtration Array",
        departmentTag: "WATER & ENV. SCIENCE",
        description: "Real-time mineral sensors and automated sediment curtains now protect New Veridia\u2019s drinking water.",
        mapX: 0.11,
        mapY: 0.37
      },
      memos: [
        {
          id: "m1_1",
          code: "NV-WP-104",
          timestamp: "06:40 AM",
          senderId: "vance",
          recipientId: "lin",
          subject: "Cloudy readings at North Intake \u2014 need lab verification",
          urgency: "URGENT",
          incomingBriefing: [
            "Fellow, our intake gauges jumped at 05:30 AM. The first sensor readout points to harmless hillside clay, not industrial runoff, but we have not run a full lab test yet.",
            "Draft a memo to Dr. Lin asking Environmental Science to study the bottle samples in detail while making clear our dawn reading is only an early first step."
          ],
          draftTemplate: "Dr. Lin \u2014 Water & Power requests that your lab {{slot0}} the three intake samples from Hillcrest Basin immediately. Please treat our 05:30 AM clay reading as {{slot1}} until your chemical breakdown is complete.",
          slots: [
            {
              id: "slot0",
              correctWordId: "analyze",
              contextHint: "Verb: examine the water samples carefully in detail"
            },
            {
              id: "slot1",
              correctWordId: "preliminary",
              contextHint: "Adjective: early initial step before final lab results"
            }
          ],
          wordBankIds: ["analyze", "preliminary", "mitigate", "ambiguous", "escalate"],
          successHeadline: "Lab Bench Activated \u2014 Samples Under Review",
          successReply: 'Dr. Lin: "Clear and exact, Fellow. My team is running the spectrometer to analyze all three bottles now, and we have logged your dawn reading as preliminary so nobody jumps to premature conclusions."',
          successTakeaway: "Precise verbs and qualifiers (analyze + preliminary) let scientists act fast without treating an unverified hunch as final fact.",
          misunderstandings: {
            "slot0:mitigate": {
              replyHeadline: "Dr. Lin Is Puzzled by Treatment Order",
              replyBody: 'Dr. Lin: "Wait\u2014you asked my lab to mitigate the samples? We cannot reduce harm inside three glass jars! Do you want us to examine them first?"',
              vocabInsight: '"Mitigate" means to make a harm or risk less severe. Before treating a problem, the lab needs to carefully examine the samples ("analyze").'
            },
            "slot0:escalate": {
              replyHeadline: "False Emergency Sirens Almost Triggered",
              replyBody: 'Dr. Lin: "Hold on! Asking us to escalate the intake samples sounds like we should raise a citywide emergency alert before we even test the water!"',
              vocabInsight: '"Escalate" means to increase intensity or alarm. Here, you want the lab to inspect and study the samples ("analyze").'
            },
            "slot1:ambiguous": {
              replyHeadline: "Intake Gauges Flagged as Broken",
              replyBody: 'Dr. Lin: "If the 05:30 AM reading is ambiguous, my crew assumes the gauge printed unreadable gibberish\u2014so we almost discarded the baseline data!"',
              vocabInsight: '"Ambiguous" means unclear or having multiple meanings. The early reading was readable, just an early first step ("preliminary") before final confirmation.'
            },
            "slot1:mitigate": {
              replyHeadline: "Grammar Mismatch at the Lab Desk",
              replyBody: 'Dr. Lin: "Treat our reading as mitigate? That is a verb where we need an adjective describing an early, unconfirmed reading!"',
              vocabInsight: 'Look at the grammar: "treat our reading as [adjective]." You need an adjective meaning early/initial ("preliminary").'
            }
          }
        },
        {
          id: "m1_2",
          code: "NV-ES-108",
          timestamp: "08:15 AM",
          senderId: "lin",
          recipientId: "vance",
          subject: "Spectrometer confirms clay silt \u2014 check midnight valve log",
          urgency: "PRIORITY",
          incomingBriefing: [
            'Good news: the water is non-toxic hillside silt washed down by last night\u2019s rain. However, the midnight pump log says "Valve 4 adjusted\u2014standard." Does that mean opened or throttled?',
            "Write back to Director Vance. Ask him to confirm our silt finding using his independent flow-meter records, and flag that the midnight log note is too unclear to interpret."
          ],
          draftTemplate: "Director Vance \u2014 Could your engineers check the north flow-meter records to {{slot0}} Dr. Lin\u2019s silt-runoff finding? Also, please clarify the midnight Valve 4 entry; its phrasing is {{slot1}} and could mean either opened or closed.",
          slots: [
            {
              id: "slot0",
              correctWordId: "corroborate",
              contextHint: "Verb: confirm a finding with independent evidence"
            },
            {
              id: "slot1",
              correctWordId: "ambiguous",
              contextHint: "Adjective: unclear or open to two interpretations"
            }
          ],
          wordBankIds: ["corroborate", "ambiguous", "catalyst", "resilient", "alleviate"],
          successHeadline: "Flow Meters Confirm Silt \u2014 Valve Log Clarified",
          successReply: 'Director Vance: "Smart catch. Our independent flow-meter spike corroborates Dr. Lin\u2019s silt timeline to the minute, and the night operator confirmed Valve 4 was throttled halfway. No more guessing."',
          successTakeaway: 'Using "corroborate" and "ambiguous" aligns two separate agencies around verified evidence and eliminates costly guesswork.',
          misunderstandings: {
            "slot0:alleviate": {
              replyHeadline: "Vance Confused About Easing a Finding",
              replyBody: 'Director Vance: "Alleviate Dr. Lin\u2019s finding? How do I relieve pain on a lab report? I think you wanted our flow meters to back up her data!"',
              vocabInsight: '"Alleviate" means to ease crowding, pain, or pressure. To confirm another team\u2019s result with independent records, use "corroborate."'
            },
            "slot0:catalyst": {
              replyHeadline: "Noun Dropped Into a Verb Slot",
              replyBody: 'Director Vance: "To catalyst a finding? My engineers stared at the memo for five minutes\u2014we need an action verb telling us to confirm her report!"',
              vocabInsight: '"Catalyst" is a noun (a spark of change). After "to ___ Dr. Lin\u2019s finding," you need the verb "corroborate."'
            },
            "slot1:resilient": {
              replyHeadline: "Vance Thinks You Complimented the Bad Log",
              replyBody: 'Director Vance: "Wait\u2014you called the midnight note resilient? The night operator thought you were praising his writing and didn\u2019t bother clarifying it!"',
              vocabInsight: '"Resilient" means strong and able to recover quickly. A note that could mean either "opened" or "closed" is "ambiguous."'
            }
          }
        },
        {
          id: "m1_3",
          code: "NV-JT-112",
          timestamp: "10:05 AM",
          senderId: "vance",
          recipientId: "lin",
          subject: "Joint public advisory & temporary sediment baffle",
          urgency: "CRITICAL",
          incomingBriefing: [
            "The afternoon rain forecast could wash more clay into Hillcrest Basin. We are deploying floating silt curtains to lessen the impact before water reaches the main pumps.",
            "Draft the final joint bulletin with Dr. Lin: explain how the curtains will reduce sediment damage and promise residents an open, honest hourly water dashboard."
          ],
          draftTemplate: "Joint Civic Bulletin \u2014 Water & Power is installing silt baffles at Hillcrest Basin to {{slot0}} sediment buildup during today\u2019s rain. Both departments will publish hourly clarity scores so our public reporting remains fully {{slot1}}.",
          slots: [
            {
              id: "slot0",
              correctWordId: "mitigate",
              contextHint: "Verb: make the risk or buildup less severe"
            },
            {
              id: "slot1",
              correctWordId: "transparent",
              contextHint: "Adjective: open, honest, and easy for the public to inspect"
            }
          ],
          wordBankIds: ["mitigate", "transparent", "corroborate", "discrepancy", "ambiguous"],
          successHeadline: "Hillcrest Basin Stabilized \u2014 Public Trust Surges!",
          successReply: 'Dr. Lin & Director Vance: "Outstanding dispatch! The baffles are actively mitigating runoff, and residents praised our transparent live dashboard. City Council just approved the Smart Bio-Filtration Array!"',
          successTakeaway: 'Pairing "mitigate" with "transparent" reassures citizens with both concrete engineering action and honest communication.',
          misunderstandings: {
            "slot0:corroborate": {
              replyHeadline: "Crews Waiting to Measure Instead of Block Silt",
              replyBody: 'Director Vance: "Hold on\u2014we are installing physical baffles to confirm sediment? We already proved it\u2019s there! We need to reduce its impact."',
              vocabInsight: '"Corroborate" means to confirm evidence. To reduce the severity of damage or sediment buildup, use "mitigate."'
            },
            "slot1:ambiguous": {
              replyHeadline: 'Press Calls Out "Secretive" Bulletin',
              replyBody: 'Dr. Lin: "Whoa! We cannot promise that our public reporting will remain ambiguous\u2014citizens will think we are hiding something on purpose!"',
              vocabInsight: '"Ambiguous" means unclear. Public trust depends on open, honest reporting\u2014the exact meaning of "transparent."'
            },
            "slot1:discrepancy": {
              replyHeadline: "Grammar & Meaning Clash in Public Notice",
              replyBody: 'Dr. Lin: "Remaining fully discrepancy? That is a noun meaning a mismatch\u2014definitely not the calm, open assurance residents expect!"',
              vocabInsight: '"Discrepancy" is a noun for a mismatch. After "remains fully," you need the adjective "transparent."'
            }
          }
        }
      ]
    },
    {
      id: "ch2_transit",
      number: 2,
      title: "The Transit Gridlock",
      subtitle: "Riverfront Rail & Gazette Inquiry",
      departments: "Transit Authority + City Gazette",
      focusWords: ["catalyst", "resilient", "alleviate", "discrepancy"],
      leadCharacterId: "okafor",
      partnerCharacterId: "morales",
      briefingSummary: "A dawn signal fault snarled New Veridia\u2019s elevated riverfront rail. Bridge the gap between Commissioner Okafor\u2019s transit crews and Editor Morales\u2019s investigative newsroom.",
      upgrade: {
        id: "upg_express_rail",
        name: "Adaptive Signal & Express Rail Loop",
        departmentTag: "TRANSIT & PRESS",
        description: "Self-healing signal relays and live commuter boards keep Riverfront Rail punctual in any weather.",
        mapX: 0.49,
        mapY: 0.56
      },
      memos: [
        {
          id: "m2_1",
          code: "NV-TA-201",
          timestamp: "07:50 AM",
          senderId: "okafor",
          recipientId: "morales",
          subject: "Re: Why did the whole riverfront rail freeze at 7:10?",
          urgency: "URGENT",
          incomingBriefing: [
            'Editor Morales is on deadline. A single blown relay at Pier 3 sparked the entire chain reaction of train delays\u2014and commuters are furious because the mobile app says "4 min" while station boards show "18 min."',
            "Send her a crisp briefing naming the blown relay as the spark of the gridlock and acknowledging the mismatch between the app and station clocks."
          ],
          draftTemplate: "Editor Morales \u2014 A single Pier 3 relay failure acted as the {{slot0}} for this morning\u2019s rail delays. We are also fixing the clock {{slot1}} between our commuter app and station displays.",
          slots: [
            {
              id: "slot0",
              correctWordId: "catalyst",
              contextHint: "Noun: the trigger or spark that set off a chain reaction"
            },
            {
              id: "slot1",
              correctWordId: "discrepancy",
              contextHint: "Noun: an unexpected mismatch between two figures or clocks"
            }
          ],
          wordBankIds: ["catalyst", "discrepancy", "resilient", "mitigate", "consensus"],
          successHeadline: "Gazette Prints Accurate Morning Explainer",
          successReply: 'Editor Morales: "Finally, a straight answer from City Hall! Framing the Pier 3 relay as the catalyst and owning up to the clock discrepancy gives commuters the real story\u2014running this on page one."',
          successTakeaway: 'Accurate nouns ("catalyst" and "discrepancy") pinpoint both root cause and data errors in a single sentence.',
          misunderstandings: {
            "slot0:consensus": {
              replyHeadline: "Morales Suspects Transit Agreed to Delay Trains",
              replyBody: 'Editor Morales: "A relay failure acted as the consensus for delays? Did the trains vote to stop moving? I need the word for what triggered the chain reaction!"',
              vocabInsight: '"Consensus" means group agreement. The spark that triggers a rapid chain of events is a "catalyst."'
            },
            "slot1:resilient": {
              replyHeadline: "Headline Confusion Over Clock Mismatch",
              replyBody: 'Editor Morales: "Fixing the clock resilient? That is an adjective, and our readers are asking about the 14-minute mismatch between the app and the platform!"',
              vocabInsight: 'You need a noun describing an unexpected difference between two records or displays: "discrepancy."'
            },
            "slot1:consensus": {
              replyHeadline: "No One Agrees on What Time the Train Arrives",
              replyBody: 'Editor Morales: "You called the 14-minute gap a clock consensus? If both clocks agreed, commuters wouldn\u2019t be stranded!"',
              vocabInsight: '"Consensus" means agreement\u2014the exact opposite of a mismatch ("discrepancy").'
            }
          }
        },
        {
          id: "m2_2",
          code: "NV-CG-207",
          timestamp: "11:20 AM",
          senderId: "morales",
          recipientId: "okafor",
          subject: "Proof needed: Are shuttle buses actually clearing platforms?",
          urgency: "PRIORITY",
          incomingBriefing: [
            "My reporters see express shuttle buses rolling past Central Station, and your office says wait times dropped by half\u2014but I cannot print that claim without hard boarding counts.",
            "Reply to Editor Morales: offer the live turnstile logs to back up your claim with proof, and note how the shuttles ease peak-hour platform crowding."
          ],
          draftTemplate: "Editor Morales \u2014 We have attached hourly turnstile logs to {{slot0}} our report that average waits fell by 48%. Twenty extra express shuttles will stay active through evening rush to {{slot1}} platform crowding.",
          slots: [
            {
              id: "slot0",
              correctWordId: "substantiate",
              contextHint: "Verb: back up a claim using concrete evidence or records"
            },
            {
              id: "slot1",
              correctWordId: "alleviate",
              contextHint: "Verb: ease or relieve heavy crowding or pressure"
            }
          ],
          wordBankIds: ["substantiate", "alleviate", "escalate", "ambiguous", "catalyst"],
          successHeadline: "Gazette Verifies Turnstile Logs \u2014 Commuters Informed",
          successReply: 'Editor Morales: "Solid numbers\u2014those turnstile logs substantiate your 48% drop cleanly. We are publishing the express shuttle map so riders know how the extra buses alleviate the rush."',
          successTakeaway: 'In journalism and civic policy, "substantiate" proves claims with data while "alleviate" describes easing immediate strain.',
          misunderstandings: {
            "slot0:escalate": {
              replyHeadline: "Morales Raises an Eyebrow at Your Tone",
              replyBody: 'Editor Morales: "You sent turnstile logs to escalate your report? Are we starting a feud, or are you trying to prove your numbers with hard evidence?"',
              vocabInsight: '"Escalate" means to intensify a conflict or alarm. To prove a claim with records, use "substantiate."'
            },
            "slot1:escalate": {
              replyHeadline: "Shuttle Drivers Told to Crowd the Platform?!",
              replyBody: 'Commissioner Okafor: "Whoa, Fellow! We definitely do NOT want extra shuttles to escalate platform crowding\u2014we are trying to relieve it!"',
              vocabInsight: '"Escalate" means to make something grow worse. To ease crowding or pressure, use "alleviate."'
            },
            "slot0:alleviate": {
              replyHeadline: "Logs Cannot Comfort a Report",
              replyBody: 'Editor Morales: "Alleviate our report? My newsroom doesn\u2019t need soothing\u2014we need concrete proof backing up your 48% statistic!"',
              vocabInsight: '"Alleviate" means to ease crowding or burden; "substantiate" means to prove a claim with evidence.'
            }
          }
        },
        {
          id: "m2_3",
          code: "NV-TA-215",
          timestamp: "03:10 PM",
          senderId: "okafor",
          recipientId: "morales",
          subject: "Corridor Modernization Compact \u2014 Budget & Weather-Proofing",
          urgency: "CRITICAL",
          incomingBriefing: [
            "The Budget Committee will fund backup relays along the entire riverfront viaduct, provided we show the plan is realistic for this quarter\u2019s budget and keeps trains recovering fast from future storms.",
            "Draft the compact summary for both Transit Authority and the Gazette editorial board."
          ],
          draftTemplate: "Corridor Compact \u2014 Installing dual-path signal relays will make the Riverfront Rail line far more {{slot0}} during coastal storms. Because we can reuse existing bridge conduits, the upgrade is fully {{slot1}} within this quarter\u2019s budget.",
          slots: [
            {
              id: "slot0",
              correctWordId: "resilient",
              contextHint: "Adjective: able to withstand disruption and recover quickly"
            },
            {
              id: "slot1",
              correctWordId: "feasible",
              contextHint: "Adjective: practical and achievable with available budget and time"
            }
          ],
          wordBankIds: ["resilient", "feasible", "discrepancy", "preliminary", "alleviate"],
          successHeadline: "Modernization Compact Ratified \u2014 Express Loop Funded!",
          successReply: 'Commissioner Okafor: "Brilliant drafting! The Gazette endorsed the plan, Budget signed off on its feasible timeline, and our resilient new Adaptive Signal Loop goes live tonight!"',
          successTakeaway: '"Resilient" captures long-term strength under stress, while "feasible" assures stakeholders a plan can actually be built.',
          misunderstandings: {
            "slot0:preliminary": {
              replyHeadline: "Editorial Board Questions Half-Finished Rail",
              replyBody: 'Editor Morales: "Making the rail line far more preliminary during storms? That makes it sound unfinished rather than tough and storm-ready!"',
              vocabInsight: '"Preliminary" means early/initial. Infrastructure built to endure and bounce back from storms is "resilient."'
            },
            "slot1:preliminary": {
              replyHeadline: "Budget Committee Delays Vote Until Next Year",
              replyBody: 'Commissioner Okafor: "Calling the upgrade preliminary within this quarter\u2019s budget made the committee think we aren\u2019t ready to build yet!"',
              vocabInsight: '"Preliminary" suggests an early draft. To show a plan is practical and doable right now, use "feasible."'
            },
            "slot1:discrepancy": {
              replyHeadline: "Auditors Swarm the Transit Budget",
              replyBody: 'Commissioner Okafor: "Wait\u2014saying the upgrade is fully discrepancy in the budget just triggered a surprise audit! We meant practical and achievable!"',
              vocabInsight: '"Discrepancy" is a noun meaning a mismatch. The adjective for practical and achievable is "feasible."'
            }
          }
        }
      ]
    },
    {
      id: "ch3_coastal",
      number: 3,
      title: "The Coastal Surge",
      subtitle: "Harbor Treaty & Emergency Dispatch",
      departments: "Emergency Operations + Mayor's Office",
      focusWords: ["analyze", "corroborate", "ambiguous", "mitigate", "catalyst", "resilient"],
      leadCharacterId: "novak",
      partnerCharacterId: "castillo",
      briefingSummary: "An autumn king tide is surging toward New Veridia Harbor. Synthesize every Tier-2 mastery word to coordinate Chief Novak and Mayor Castillo in a high-stakes coastal treaty.",
      upgrade: {
        id: "upg_surge_gate",
        name: "Harbor Surge Gate & Early-Warning Beacon",
        departmentTag: "EMERGENCY & MAYOR",
        description: "Automated tidal gates and synchronized lighthouse beacons shield New Veridia\u2019s waterfront.",
        mapX: 0.88,
        mapY: 0.45
      },
      memos: [
        {
          id: "m3_1",
          code: "NV-EO-302",
          timestamp: "05:15 PM",
          senderId: "novak",
          recipientId: "castillo",
          subject: "Outer buoy spike \u2014 verify before sealing harbor gates",
          urgency: "URGENT",
          incomingBriefing: [
            "Mayor Castillo needs a rapid status brief before activating emergency powers. Outer Buoy 7 recorded a two-meter swell, and our meteorologists are studying the wave models right now.",
            "Draft Chief Novak\u2019s dispatch: explain that Emergency Ops will examine the wave models closely and confirm the buoy spike with independent lighthouse radar."
          ],
          draftTemplate: "Mayor Castillo \u2014 Emergency Operations will {{slot0}} the incoming storm-surge wave models over the next twenty minutes. Simultaneously, our harbor station is checking coastal radar to {{slot1}} Buoy 7\u2019s two-meter reading.",
          slots: [
            {
              id: "slot0",
              correctWordId: "analyze",
              contextHint: "Verb: examine the storm-surge models systematically"
            },
            {
              id: "slot1",
              correctWordId: "corroborate",
              contextHint: "Verb: confirm Buoy 7\u2019s reading with independent radar"
            }
          ],
          wordBankIds: ["analyze", "corroborate", "ambiguous", "alleviate", "catalyst"],
          successHeadline: "Dual-Source Surge Warning Verified",
          successReply: 'Mayor Castillo: "Text-book interagency precision, Fellow. Your team analyzed the models and corroborated Buoy 7 with lighthouse radar\u2014we have solid grounds to act immediately."',
          successTakeaway: 'Combining "analyze" (deep inspection) and "corroborate" (independent verification) is the gold standard for emergency decision-making.',
          misunderstandings: {
            "slot0:alleviate": {
              replyHeadline: "Mayor Wonders How to Soothe a Wave Model",
              replyBody: 'Mayor Castillo: "Chief Novak is going to alleviate the wave models? We cannot calm a computer simulation\u2014we need to examine it carefully!"',
              vocabInsight: '"Alleviate" means to ease pain or crowding. Studying complex models in detail is "analyze."'
            },
            "slot1:ambiguous": {
              replyHeadline: "Radar Crew Told to Make Readings Unclear",
              replyBody: 'Chief Novak: "Checking radar to ambiguous Buoy 7\u2019s reading? Not only is that an adjective, we need the exact opposite\u2014independent confirmation!"',
              vocabInsight: 'You need a verb meaning to confirm with a second independent source: "corroborate."'
            },
            "slot1:alleviate": {
              replyHeadline: "Radar Cannot Lower the Tide",
              replyBody: 'Chief Novak: "If radar could alleviate a two-meter tide, my job would be easy! We are using radar to confirm Buoy 7\u2019s measurement."',
              vocabInsight: 'Radar verifies data\u2014it "corroborates" the buoy reading rather than relieving it.'
            }
          }
        },
        {
          id: "m3_2",
          code: "NV-MO-309",
          timestamp: "06:05 PM",
          senderId: "castillo",
          recipientId: "novak",
          subject: "Dockside evacuation leaflet \u2014 wording risk!",
          urgency: "CRITICAL",
          incomingBriefing: [
            'The first draft of the dockside alert says "move inland past the old bridge"\u2014but there are TWO bridges on the riverfront! Residents could walk straight into low-lying flood streets.',
            "Send an urgent revision directive to Chief Novak: flag the confusing wording and explain that rapid flood-wall deployment will lessen damage along the lower pier."
          ],
          draftTemplate: 'Chief Novak \u2014 Please rewrite the dockside leaflet immediately; "past the old bridge" is dangerously {{slot0}} because residents may pick the wrong crossing. Meanwhile, deploy portable flood walls to {{slot1}} water damage along Lower Pier.',
          slots: [
            {
              id: "slot0",
              correctWordId: "ambiguous",
              contextHint: "Adjective: unclear wording open to two dangerous meanings"
            },
            {
              id: "slot1",
              correctWordId: "mitigate",
              contextHint: "Verb: reduce the severity of flood damage"
            }
          ],
          wordBankIds: ["ambiguous", "mitigate", "resilient", "discrepancy", "substantiate"],
          successHeadline: "Clear Street Boundaries Issued \u2014 Flood Walls Locked In",
          successReply: 'Chief Novak: "Caught just in time! Removing that ambiguous bridge phrase sent every dockside block to high ground, and our flood walls are already mitigating the crest at Lower Pier."',
          successTakeaway: 'Spotting "ambiguous" phrasing in emergencies saves lives, while "mitigate" directs crews to reduce physical harm.',
          misunderstandings: {
            "slot0:resilient": {
              replyHeadline: "Confusing Leaflet Goes to Print Anyway",
              replyBody: 'Chief Novak: "Calling the bridge phrase dangerously resilient made the print desk think it was sturdy wording\u2014we need to tell them it\u2019s unclear!"',
              vocabInsight: '"Resilient" means strong and quick to recover. Wording with two confusing meanings is "ambiguous."'
            },
            "slot1:substantiate": {
              replyHeadline: "Engineers Measuring Flood Water Instead of Blocking It",
              replyBody: 'Chief Novak: "Deploy portable flood walls to substantiate water damage? We don\u2019t want to prove damage happened\u2014we want to lessen it!"',
              vocabInsight: '"Substantiate" means to prove a claim. To reduce harm or damage, use "mitigate."'
            },
            "slot0:discrepancy": {
              replyHeadline: "Adjective Needed for Phrase Warning",
              replyBody: 'Chief Novak: "Dangerously discrepancy? That is a noun\u2014tell my print team the phrasing is unclear with the exact adjective!"',
              vocabInsight: 'After "dangerously," you need the adjective "ambiguous" (unclear / open to multiple meanings).'
            }
          }
        },
        {
          id: "m3_3",
          code: "NV-TR-320",
          timestamp: "08:40 PM",
          senderId: "castillo",
          recipientId: "novak",
          subject: "Final Signing: The New Veridia Harbor Resilience Treaty",
          urgency: "CRITICAL",
          incomingBriefing: [
            "The surge peaked cleanly against the flood walls with zero injuries. All six department heads are gathered at the treaty table to turn tonight\u2019s close call into permanent coastal protection.",
            "Draft the opening clause of the Harbor Treaty: frame tonight\u2019s storm as the spark for lasting citywide unity, and dedicate New Veridia to building infrastructure strong enough to rebound from future storms."
          ],
          draftTemplate: "Harbor Resilience Treaty \u2014 Let tonight\u2019s coastal surge serve as the {{slot0}} for permanent cooperation across every city department. Together, we commit to a more {{slot1}} New Veridia\u2014ready to withstand and recover from any storm ahead.",
          slots: [
            {
              id: "slot0",
              correctWordId: "catalyst",
              contextHint: "Noun: a turning-point spark that drives lasting positive change"
            },
            {
              id: "slot1",
              correctWordId: "resilient",
              contextHint: "Adjective: able to withstand shock and bounce back stronger"
            }
          ],
          wordBankIds: ["catalyst", "resilient", "ambiguous", "escalate", "preliminary"],
          successHeadline: "Harbor Resilience Treaty Signed \u2014 New Veridia Upgraded!",
          successReply: 'Mayor Castillo & Chief Novak: "History made, Fellow! Every department signed your treaty without a single edit. The Harbor Surge Gate & Early-Warning Beacon are officially online\u2014New Veridia stands ready!"',
          successTakeaway: "You mastered every core Tier-2 academic word in live civic context\u2014turning clear language into real-world diplomacy and resilience.",
          misunderstandings: {
            "slot0:escalate": {
              replyHeadline: "Treaty Table Groans at Grammar Slip",
              replyBody: 'Mayor Castillo: "Serve as the escalate for cooperation? We need a stirring noun for an event that sparks lasting transformation!"',
              vocabInsight: '"Escalate" is a verb meaning to intensify. The noun for a spark of lasting change is "catalyst."'
            },
            "slot1:ambiguous": {
              replyHeadline: "Delegates Refuse to Sign a Vague Treaty",
              replyBody: 'Mayor Castillo: "A more ambiguous New Veridia? Nobody wants a confusing city\u2014our treaty promises a city that bounces back strong!"',
              vocabInsight: '"Ambiguous" means unclear. A city built to withstand and recover from shocks is "resilient."'
            },
            "slot1:preliminary": {
              replyHeadline: "Permanent Treaty Sounds Temporary",
              replyBody: 'Chief Novak: "Committing to a more preliminary New Veridia sounds like we are still in rough-draft mode! Give us the word for enduring strength."',
              vocabInsight: '"Preliminary" means early/tentative. For lasting strength and fast recovery, use "resilient."'
            }
          }
        }
      ]
    }
  ];

  // src/canvasBackdrop.ts
  var CanvasBackdrop = class {
    canvas;
    ctx;
    cityImg = new Image();
    deskImg = new Image();
    cityReady = false;
    deskReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    elapsed = 0;
    mode = "title";
    unlockedUpgradeIds = /* @__PURE__ */ new Set();
    particles = [];
    rafId = 0;
    lastTs = 0;
    paused = false;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Could not initialize 2D backdrop canvas");
      this.ctx = ctx;
      this.cityImg.onload = () => {
        this.cityReady = true;
      };
      this.cityImg.src = "assets/backgrounds/city_panorama.png";
      this.deskImg.onload = () => {
        this.deskReady = true;
      };
      this.deskImg.src = "assets/backgrounds/memo_desk.png";
      this.resize();
      window.addEventListener("resize", this.handleResize);
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
    handleResize = () => {
      this.resize();
    };
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(240, window.innerHeight);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    setMode(screen, unlockedIds) {
      this.mode = screen;
      this.unlockedUpgradeIds = new Set(unlockedIds);
    }
    setPaused(paused) {
      this.paused = paused;
    }
    spawnCelebrationBurst(normX = 0.5, normY = 0.45, count = 26) {
      const cx = this.width * normX;
      const cy = this.height * normY;
      const palette = ["#c99738", "#2a7b76", "#f6f0e2", "#d97b43", "#4da39c"];
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 75 + Math.random() * 190;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          size: 4 + Math.random() * 6,
          alpha: 1,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.55,
          color: palette[i % palette.length],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8
        });
      }
    }
    step(dt) {
      const clamped = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += clamped;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clamped;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clamped;
        p.y += p.vy * clamped;
        p.vy += 240 * clamped;
        p.vx *= 0.98;
        p.rotation += p.vRot * clamped;
        p.alpha = 1 - p.life / p.maxLife;
      }
      this.render();
    }
    loop = (ts) => {
      const dt = (ts - this.lastTs) / 1e3;
      this.lastTs = ts;
      if (!this.paused) {
        this.step(dt);
      }
      this.rafId = requestAnimationFrame(this.loop);
    };
    drawCoverImage(img, driftX = 0, driftY = 0, zoom = 1.03) {
      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const scale = Math.max(this.width / iw, this.height / ih) * zoom;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.width - dw) * 0.5 + driftX;
      const dy = (this.height - dh) * 0.5 + driftY;
      this.ctx.drawImage(img, dx, dy, dw, dh);
    }
    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      const isDeskMode = this.mode === "playing";
      if (isDeskMode) {
        ctx.fillStyle = "#182330";
        ctx.fillRect(0, 0, this.width, this.height);
        if (this.deskReady) {
          this.drawCoverImage(this.deskImg, 0, 0, 1.01);
        }
        const glowPulse = 0.14 + Math.sin(this.elapsed * 1.4) * 0.025;
        const grad = ctx.createRadialGradient(
          this.width * 0.92,
          this.height * 0.08,
          10,
          this.width * 0.92,
          this.height * 0.08,
          Math.max(this.width, this.height) * 0.65
        );
        grad.addColorStop(0, `rgba(255, 222, 150, ${glowPulse})`);
        grad.addColorStop(1, "rgba(20, 28, 38, 0.28)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
      } else {
        ctx.fillStyle = "#1e2c3a";
        ctx.fillRect(0, 0, this.width, this.height);
        if (this.cityReady) {
          const driftX = Math.sin(this.elapsed * 0.18) * 14;
          const driftY = Math.cos(this.elapsed * 0.12) * 5;
          this.drawCoverImage(this.cityImg, driftX, driftY, 1.05);
        }
        const vignette = ctx.createLinearGradient(0, 0, 0, this.height);
        vignette.addColorStop(0, "rgba(18, 28, 40, 0.42)");
        vignette.addColorStop(0.45, "rgba(20, 30, 42, 0.24)");
        vignette.addColorStop(1, "rgba(16, 24, 34, 0.64)");
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, this.width, this.height);
        for (const ch of CHAPTERS) {
          const unlocked = this.unlockedUpgradeIds.has(ch.upgrade.id);
          const bx = ch.upgrade.mapX * this.width;
          const by = ch.upgrade.mapY * this.height;
          const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 2.8 + ch.number * 1.7);
          ctx.save();
          if (unlocked) {
            const r = 18 + pulse * 14;
            const g = ctx.createRadialGradient(bx, by, 2, bx, by, r);
            g.addColorStop(0, "rgba(245, 204, 102, 0.92)");
            g.addColorStop(0.5, "rgba(42, 155, 146, 0.45)");
            g.addColorStop(1, "rgba(42, 155, 146, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(bx, by, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#f8e6b4";
            ctx.strokeStyle = "#1c2533";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = `rgba(246, 240, 226, ${0.35 + pulse * 0.25})`;
            ctx.strokeStyle = "rgba(28, 37, 51, 0.7)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(bx, by, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = "#1c2533";
        ctx.lineWidth = 1;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        ctx.strokeRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        ctx.restore();
      }
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener("resize", this.handleResize);
    }
  };

  // src/data/vocab.ts
  var CHARACTERS = {
    vance: {
      id: "vance",
      name: "Director Vance",
      title: "Director of Operations",
      department: "Water & Power",
      accentColor: "#2a5f85",
      portraitPath: "assets/sprites/portrait_vance.png"
    },
    lin: {
      id: "lin",
      name: "Dr. Lin",
      title: "Lead Hydrologist",
      department: "Environmental Science",
      accentColor: "#2a7b76",
      portraitPath: "assets/sprites/portrait_lin.png"
    },
    okafor: {
      id: "okafor",
      name: "Commissioner Okafor",
      title: "Transit Commissioner",
      department: "Transit Authority",
      accentColor: "#b57b24",
      portraitPath: "assets/sprites/portrait_okafor.png"
    },
    morales: {
      id: "morales",
      name: "Editor Morales",
      title: "Metro Desk Editor",
      department: "City Gazette",
      accentColor: "#b84f33",
      portraitPath: "assets/sprites/portrait_morales.png"
    },
    novak: {
      id: "novak",
      name: "Chief Novak",
      title: "Incident Commander",
      department: "Emergency Operations",
      accentColor: "#36506b",
      portraitPath: "assets/sprites/portrait_novak.png"
    },
    castillo: {
      id: "castillo",
      name: "Mayor Castillo",
      title: "City Mayor",
      department: "Mayor's Office",
      accentColor: "#8d2f3c",
      portraitPath: "assets/sprites/portrait_castillo.png"
    }
  };
  var VOCABULARY = {
    analyze: {
      id: "analyze",
      word: "analyze",
      partOfSpeech: "verb",
      definition: "To examine data, evidence, or a problem carefully in detail to understand how it works.",
      usageHint: "Use when a team must study samples, readings, or models before acting.",
      example: "Scientists analyze water samples to identify the exact mineral cause."
    },
    corroborate: {
      id: "corroborate",
      word: "corroborate",
      partOfSpeech: "verb",
      definition: "To confirm or support a finding with independent evidence from a second source.",
      usageHint: "Use when one department checks another department\u2019s report against separate logs.",
      example: "Independent radar readings corroborate the harbor buoy measurements."
    },
    ambiguous: {
      id: "ambiguous",
      word: "ambiguous",
      partOfSpeech: "adjective",
      definition: "Open to more than one interpretation; unclear or imprecise in meaning.",
      usageHint: "Use to describe confusing wording, vague maps, or unclear instructions.",
      example: "An ambiguous boundary map could send commuters to the wrong shelter."
    },
    mitigate: {
      id: "mitigate",
      word: "mitigate",
      partOfSpeech: "verb",
      definition: "To make a risk, harm, or severe problem less intense or less damaging.",
      usageHint: "Use when taking practical steps to reduce flood, sediment, or crisis damage.",
      example: "Temporary sandbag berms will mitigate flooding along the lower docks."
    },
    catalyst: {
      id: "catalyst",
      word: "catalyst",
      partOfSpeech: "noun",
      definition: "An event, person, or factor that sparks rapid change or triggers a chain reaction.",
      usageHint: "Use for the spark that starts either a cascading delay or a big reform.",
      example: "The substation outage was the catalyst for the morning rail bottleneck."
    },
    resilient: {
      id: "resilient",
      word: "resilient",
      partOfSpeech: "adjective",
      definition: "Able to withstand shock and recover quickly from difficult conditions or disruptions.",
      usageHint: "Use for infrastructure, transit networks, or seawalls built to bounce back.",
      example: "Backup switches will make the riverfront rail line far more resilient."
    },
    alleviate: {
      id: "alleviate",
      word: "alleviate",
      partOfSpeech: "verb",
      definition: "To ease or relieve pressure, crowding, pain, or a heavy burden.",
      usageHint: "Use when relieving immediate commuter crowding or station congestion.",
      example: "Shuttle buses will alleviate crowding at the central transfer platform."
    },
    discrepancy: {
      id: "discrepancy",
      word: "discrepancy",
      partOfSpeech: "noun",
      definition: "An unexpected difference or mismatch between two facts, figures, or records.",
      usageHint: "Use when two schedules, ledgers, or reports do not match each other.",
      example: "Riders noticed a ten-minute discrepancy between the app and station clocks."
    },
    preliminary: {
      id: "preliminary",
      word: "preliminary",
      partOfSpeech: "adjective",
      definition: "Coming early as a first step before final, complete results are ready.",
      usageHint: "Use for early lab readings or first-draft estimates still awaiting review.",
      example: "Our preliminary test suggests clay runoff, pending full lab confirmation."
    },
    substantiate: {
      id: "substantiate",
      word: "substantiate",
      partOfSpeech: "verb",
      definition: "To prove or back up a claim using concrete facts, numbers, or records.",
      usageHint: "Use when reporters or auditors ask for hard proof behind a statement.",
      example: "Ridership logs will substantiate the claim that express buses cut wait times."
    },
    escalate: {
      id: "escalate",
      word: "escalate",
      partOfSpeech: "verb",
      definition: "To increase rapidly in intensity, seriousness, or alarm level.",
      usageHint: "Use when a minor situation grows worse\u2014or when raising an issue higher.",
      example: "Ignoring the pressure warning could escalate a minor leak into a rupture."
    },
    transparent: {
      id: "transparent",
      word: "transparent",
      partOfSpeech: "adjective",
      definition: "Open, honest, and easy for the public to inspect without hidden details.",
      usageHint: "Use for public updates that share real facts clearly to build civic trust.",
      example: "Publishing hourly water readings keeps our city advisory transparent."
    },
    feasible: {
      id: "feasible",
      word: "feasible",
      partOfSpeech: "adjective",
      definition: "Practical, realistic, and possible to carry out with available time and resources.",
      usageHint: "Use when confirming a plan actually fits the city budget and timeline.",
      example: "Phased signal upgrades are financially feasible before winter arrives."
    },
    consensus: {
      id: "consensus",
      word: "consensus",
      partOfSpeech: "noun",
      definition: "General agreement reached by all groups involved in a decision.",
      usageHint: "Use when multiple departments align on one shared course of action.",
      example: "Both agencies reached consensus on the joint coastal alert schedule."
    }
  };

  // src/storage.ts
  var SAVE_KEY = "civic_dispatch_save_v1";
  var HIGH_SCORE_KEY = "civic_dispatch_high_score";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedChapterIndex: 0,
    completedMemoIds: [],
    completedChapterIds: [],
    unlockedUpgradeIds: [],
    masteredWordIds: [],
    civicTrust: 0,
    clarityStreak: 0,
    highScore: 0
  };
  async function hydrateSaveState() {
    const raw = await loadState(SAVE_KEY, null);
    const highScoreRaw = await loadState(HIGH_SCORE_KEY, 0);
    const highScore = Number.isFinite(highScoreRaw) ? highScoreRaw : 0;
    if (!raw || typeof raw !== "object") {
      return {
        ...structuredClone(DEFAULT_SAVE),
        highScore
      };
    }
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...raw,
      unlockedChapterIndex: Number.isFinite(raw.unlockedChapterIndex) ? Math.max(0, Math.min(2, Number(raw.unlockedChapterIndex))) : 0,
      completedMemoIds: Array.isArray(raw.completedMemoIds) ? raw.completedMemoIds : [],
      completedChapterIds: Array.isArray(raw.completedChapterIds) ? raw.completedChapterIds : [],
      unlockedUpgradeIds: Array.isArray(raw.unlockedUpgradeIds) ? raw.unlockedUpgradeIds : [],
      masteredWordIds: Array.isArray(raw.masteredWordIds) ? raw.masteredWordIds : [],
      civicTrust: Number.isFinite(raw.civicTrust) ? Number(raw.civicTrust) : 0,
      clarityStreak: Number.isFinite(raw.clarityStreak) ? Number(raw.clarityStreak) : 0,
      highScore: Math.max(
        highScore,
        Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0
      )
    };
  }
  async function persistSaveState(state) {
    const best = Math.max(state.highScore, state.civicTrust);
    state.highScore = best;
    await Promise.all([
      saveState(SAVE_KEY, state),
      saveState(HIGH_SCORE_KEY, best)
    ]);
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(
      () => {
        const snap = getSnapshot();
        return {
          [SAVE_KEY]: snap,
          [HIGH_SCORE_KEY]: Math.max(snap.highScore, snap.civicTrust)
        };
      },
      { intervalMs: 12e3 }
    );
  }

  // src/ui/styles.ts
  var STYLE_ID = "civic-dispatch-styles";
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
    :root {
      --ink: #1c2533;
      --ink-soft: #3a4759;
      --parchment: #f7f1e3;
      --parchment-deep: #ece1cb;
      --slate: #223244;
      --slate-light: #314760;
      --teal: #25736e;
      --teal-bright: #2f918a;
      --brass: #c99636;
      --brass-bright: #e0b152;
      --terracotta: #be5135;
      --cream: #fffcf5;
      --shadow-ink: 3px 3px 0 rgba(20, 28, 38, 0.88);
      --shadow-soft: 0 10px 28px rgba(10, 16, 24, 0.42);
    }

    * {
      box-sizing: border-box;
    }

    .cd-shell {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      padding: max(10px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
      gap: 10px;
      pointer-events: none;
    }

    .cd-interactive {
      pointer-events: auto;
    }

    .font-mono {
      font-family: 'SpaceMono', ui-monospace, monospace;
      letter-spacing: 0.03em;
    }

    /* ---------- TOP HUD BAR ---------- */
    .cd-hud {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: rgba(24, 35, 48, 0.94);
      border: 2px solid var(--ink);
      border-radius: 10px;
      padding: 8px 12px;
      color: var(--parchment);
      box-shadow: var(--shadow-ink);
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    .cd-hud-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .cd-badge-seal {
      background: var(--brass);
      color: var(--ink);
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      font-weight: 700;
      padding: 4px 8px;
      border-radius: 5px;
      border: 2px solid var(--ink);
      white-space: nowrap;
    }

    .cd-hud-title {
      font-weight: 700;
      font-size: 17px;
      color: var(--cream);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .cd-hud-sub {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: #b7c8da;
      white-space: nowrap;
    }

    .cd-hud-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .cd-stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 252, 245, 0.1);
      border: 1.5px solid rgba(201, 150, 54, 0.55);
      border-radius: 7px;
      padding: 4px 9px;
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      color: var(--cream);
      white-space: nowrap;
    }

    .cd-stat-pill .val {
      color: var(--brass-bright);
      font-weight: 700;
    }

    .cd-btn {
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      font-weight: 700;
      border: 2px solid var(--ink);
      border-radius: 8px;
      padding: 8px 13px;
      min-height: 38px;
      cursor: pointer;
      transition: transform 0.1s ease, background 0.15s ease, box-shadow 0.1s ease;
      box-shadow: 2px 2px 0 var(--ink);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      text-transform: uppercase;
    }

    .cd-btn:active {
      transform: translate(1px, 1px);
      box-shadow: 1px 1px 0 var(--ink);
    }

    .cd-btn-primary {
      background: var(--brass);
      color: var(--ink);
    }
    .cd-btn-primary:hover {
      background: var(--brass-bright);
    }

    .cd-btn-teal {
      background: var(--teal);
      color: var(--cream);
    }
    .cd-btn-teal:hover {
      background: var(--teal-bright);
    }

    .cd-btn-ghost {
      background: var(--slate-light);
      color: var(--cream);
    }
    .cd-btn-ghost:hover {
      background: #3d5674;
    }

    .cd-btn-paper {
      background: var(--parchment);
      color: var(--ink);
    }
    .cd-btn-paper:hover {
      background: var(--cream);
    }

    .cd-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      transform: none;
    }

    /* ---------- TITLE SCREEN ---------- */
    .cd-title-stage {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 12px;
    }

    .cd-title-card {
      width: min(680px, 100%);
      background: rgba(247, 241, 227, 0.96);
      border: 3px solid var(--ink);
      border-radius: 14px;
      box-shadow: 6px 6px 0 rgba(20, 28, 38, 0.92), var(--shadow-soft);
      padding: 24px 28px;
      text-align: center;
      position: relative;
    }

    .cd-title-kicker {
      display: inline-block;
      background: var(--slate);
      color: var(--brass-bright);
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      padding: 5px 12px;
      border-radius: 999px;
      border: 2px solid var(--ink);
      margin-bottom: 10px;
      letter-spacing: 0.08em;
    }

    .cd-title-h1 {
      margin: 0;
      font-size: clamp(32px, 5vw, 52px);
      line-height: 1.05;
      color: var(--ink);
      letter-spacing: -0.01em;
    }

    .cd-title-sub {
      margin: 10px auto 18px;
      max-width: 520px;
      font-size: 16px;
      line-height: 1.45;
      color: var(--ink-soft);
    }

    .cd-title-cast {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin-bottom: 18px;
      flex-wrap: wrap;
    }

    .cd-mini-portrait {
      width: 56px;
      height: 56px;
      border-radius: 10px;
      border: 2px solid var(--ink);
      background: linear-gradient(180deg, #dce6ec 0%, #c5d4df 100%);
      overflow: hidden;
      box-shadow: 2px 2px 0 var(--ink);
    }

    .cd-mini-portrait img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .cd-title-actions {
      display: flex;
      justify-content: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .cd-btn-lg {
      font-size: 14px;
      padding: 12px 24px;
      min-height: 46px;
    }

    .cd-title-footer {
      margin-top: 14px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--ink-soft);
      display: flex;
      justify-content: center;
      gap: 14px;
      flex-wrap: wrap;
    }

    /* ---------- CHAPTER OVERVIEW ---------- */
    .cd-overview-wrap {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-height: 0;
      overflow-y: auto;
      padding-bottom: 6px;
    }

    .cd-city-strip {
      background: rgba(24, 35, 48, 0.92);
      border: 2px solid var(--ink);
      border-radius: 10px;
      padding: 10px 14px;
      color: var(--cream);
      box-shadow: var(--shadow-ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .cd-upgrade-pills {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .cd-upgrade-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1.5px solid rgba(255, 255, 255, 0.22);
      background: rgba(255, 255, 255, 0.08);
      color: #c2d1e0;
    }

    .cd-upgrade-pill.unlocked {
      background: rgba(42, 123, 118, 0.35);
      border-color: var(--brass-bright);
      color: #fff6dc;
    }

    .cd-chapter-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      align-items: stretch;
    }

    .cd-chapter-card {
      background: rgba(247, 241, 227, 0.96);
      border: 2.5px solid var(--ink);
      border-radius: 12px;
      box-shadow: 4px 4px 0 rgba(20, 28, 38, 0.9);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      position: relative;
    }

    .cd-chapter-card.locked {
      opacity: 0.78;
      background: rgba(230, 224, 212, 0.92);
    }

    .cd-chapter-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .cd-chapter-num {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      background: var(--slate);
      color: var(--brass-bright);
      padding: 3px 8px;
      border-radius: 5px;
      border: 1.5px solid var(--ink);
    }

    .cd-chapter-status {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: var(--teal);
    }

    .cd-chapter-status.locked {
      color: #6b7280;
    }

    .cd-chapter-portraits {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cd-chapter-title {
      margin: 0;
      font-size: 20px;
      line-height: 1.15;
      color: var(--ink);
    }

    .cd-chapter-depts {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--teal);
      margin-top: -4px;
    }

    .cd-chapter-desc {
      margin: 0;
      font-size: 14px;
      line-height: 1.4;
      color: var(--ink-soft);
      flex: 1;
    }

    .cd-focus-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .cd-focus-tag {
      font-family: 'SpaceMono', monospace;
      font-size: 10px;
      background: var(--parchment-deep);
      border: 1.5px solid var(--ink);
      border-radius: 5px;
      padding: 2px 6px;
      color: var(--ink);
    }

    .cd-focus-tag.mastered {
      background: #d2ece8;
      border-color: var(--teal);
      color: #164e4a;
    }

    /* ---------- MEMO DESK WORKSPACE ---------- */
    .cd-desk-main {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: minmax(260px, 0.92fr) minmax(320px, 1.18fr);
      gap: 12px;
      overflow: hidden;
    }

    .cd-panel {
      background: var(--parchment);
      border: 2.5px solid var(--ink);
      border-radius: 12px;
      box-shadow: 4px 4px 0 rgba(16, 22, 32, 0.92);
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      position: relative;
    }

    .cd-panel-header {
      background: var(--slate);
      color: var(--cream);
      padding: 8px 12px;
      border-bottom: 2px solid var(--ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-shrink: 0;
    }

    .cd-panel-label {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--brass-bright);
    }

    .cd-urgency {
      font-family: 'SpaceMono', monospace;
      font-size: 10px;
      padding: 2px 7px;
      border-radius: 4px;
      border: 1.5px solid var(--ink);
      background: var(--terracotta);
      color: var(--cream);
    }

    .cd-urgency.PRIORITY {
      background: var(--teal);
    }

    .cd-urgency.URGENT {
      background: var(--brass);
      color: var(--ink);
    }

    .cd-panel-body {
      padding: 12px 14px;
      overflow-y: auto;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .cd-sender-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-bottom: 10px;
      border-bottom: 1.5px dashed rgba(28, 37, 51, 0.25);
    }

    .cd-portrait-frame {
      width: 72px;
      height: 72px;
      border-radius: 12px;
      border: 2.5px solid var(--ink);
      background: linear-gradient(180deg, #dde7ee 0%, #c1d1dd 100%);
      box-shadow: 2px 2px 0 var(--ink);
      overflow: hidden;
      flex-shrink: 0;
    }

    .cd-portrait-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .cd-sender-meta {
      min-width: 0;
    }

    .cd-sender-name {
      font-weight: 700;
      font-size: 18px;
      line-height: 1.15;
      color: var(--ink);
    }

    .cd-sender-dept {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--teal);
      margin-top: 2px;
    }

    .cd-memo-subject {
      font-weight: 700;
      font-size: 15px;
      color: var(--ink);
      background: var(--parchment-deep);
      border-left: 4px solid var(--brass);
      padding: 6px 10px;
      border-radius: 4px;
    }

    .cd-briefing-text {
      margin: 0;
      font-size: 15px;
      line-height: 1.5;
      color: var(--ink);
    }

    /* ---------- OUTGOING MEMO DRAFT & SLOTS ---------- */
    .cd-draft-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--ink-soft);
      border-bottom: 1.5px solid rgba(28, 37, 51, 0.2);
      padding-bottom: 7px;
      flex-wrap: wrap;
    }

    .cd-draft-paper {
      background: var(--cream);
      border: 2px solid rgba(28, 37, 51, 0.35);
      border-radius: 10px;
      padding: 14px 16px;
      font-size: 17px;
      line-height: 1.9;
      color: var(--ink);
      box-shadow: inset 0 2px 6px rgba(28, 37, 51, 0.06);
      flex: 1;
    }

    .cd-slot {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      min-width: 122px;
      min-height: 36px;
      padding: 2px 10px;
      margin: 0 3px;
      vertical-align: middle;
      border-radius: 8px;
      border: 2px dashed var(--slate-light);
      background: #efe7d6;
      font-family: 'SpaceMono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: var(--slate-light);
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s, transform 0.12s;
    }

    .cd-slot.active-target {
      border-color: var(--brass);
      background: #fdf2d6;
      box-shadow: 0 0 0 3px rgba(201, 150, 54, 0.28);
    }

    .cd-slot.drag-over {
      border-style: solid;
      border-color: var(--teal);
      background: #d9f1ee;
      transform: scale(1.04);
    }

    .cd-slot.filled {
      border-style: solid;
      border-color: var(--ink);
      background: var(--teal);
      color: var(--cream);
      box-shadow: 2px 2px 0 var(--ink);
    }

    .cd-slot.error-shake {
      border-color: var(--terracotta);
      background: #f9dcd4;
      color: #8f2d16;
      animation: cdShake 0.32s ease;
    }

    @keyframes cdShake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-5px); }
      75% { transform: translateX(5px); }
    }

    .cd-slot-hints {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 13px;
      color: var(--ink-soft);
      background: rgba(236, 225, 203, 0.7);
      border-radius: 8px;
      padding: 8px 10px;
      border: 1px solid rgba(28, 37, 51, 0.18);
    }

    .cd-draft-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      background: var(--parchment-deep);
      border-top: 2px solid var(--ink);
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    .cd-helper-tip {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--ink-soft);
    }

    /* ---------- STAMP OVERLAY ---------- */
    .cd-stamp {
      position: absolute;
      top: 52px;
      right: 18px;
      font-family: 'SpaceMono', monospace;
      font-size: 15px;
      font-weight: 700;
      padding: 6px 12px;
      border: 3px solid var(--teal);
      color: var(--teal);
      border-radius: 6px;
      background: rgba(255, 252, 245, 0.92);
      transform: rotate(-8deg) scale(1);
      pointer-events: none;
      animation: cdStampSlam 0.24s cubic-bezier(0.2, 0.9, 0.3, 1.15);
      z-index: 5;
    }

    .cd-stamp.mismatch {
      border-color: var(--terracotta);
      color: var(--terracotta);
    }

    @keyframes cdStampSlam {
      0% { opacity: 0; transform: rotate(-16deg) scale(1.9); }
      100% { opacity: 1; transform: rotate(-8deg) scale(1); }
    }

    /* ---------- WORD BANK TRAY ---------- */
    .cd-wordbank {
      background: rgba(24, 35, 48, 0.95);
      border: 2.5px solid var(--ink);
      border-radius: 12px;
      box-shadow: var(--shadow-ink);
      padding: 9px 12px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      flex-shrink: 0;
    }

    .cd-wordbank-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: #c5d4e3;
      flex-wrap: wrap;
    }

    .cd-wordbank-cards {
      display: flex;
      align-items: stretch;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .cd-word-card {
      position: relative;
      background: var(--parchment);
      color: var(--ink);
      border: 2px solid var(--ink);
      border-radius: 9px;
      padding: 7px 10px;
      min-width: 128px;
      min-height: 44px;
      box-shadow: 2px 2px 0 var(--ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: grab;
      transition: transform 0.12s ease, background 0.12s ease, box-shadow 0.12s ease;
    }

    .cd-word-card:hover {
      background: var(--cream);
      transform: translateY(-2px);
      box-shadow: 3px 4px 0 var(--ink);
    }

    .cd-word-card.used {
      opacity: 0.48;
      background: #cfc6b4;
      cursor: default;
      transform: none;
    }

    .cd-word-main {
      display: flex;
      flex-direction: column;
      text-align: left;
      pointer-events: none;
    }

    .cd-word-text {
      font-family: 'SpaceMono', monospace;
      font-size: 13px;
      font-weight: 700;
      color: var(--ink);
    }

    .cd-word-pos {
      font-size: 11px;
      color: var(--teal);
      font-style: italic;
    }

    .cd-gloss-btn {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1.5px solid var(--ink);
      background: var(--parchment-deep);
      color: var(--ink);
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .cd-gloss-btn:hover,
    .cd-gloss-btn.active {
      background: var(--brass);
      color: var(--ink);
    }

    /* ---------- VOCABULARY GLOSS TOOLTIP ---------- */
    .cd-tooltip {
      position: fixed;
      z-index: 60;
      width: min(330px, calc(100vw - 24px));
      background: var(--cream);
      border: 2.5px solid var(--ink);
      border-radius: 11px;
      box-shadow: 5px 5px 0 rgba(20, 28, 38, 0.92);
      padding: 12px 14px;
      pointer-events: auto;
      animation: cdFadeIn 0.12s ease;
    }

    @keyframes cdFadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .cd-tooltip-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1.5px solid rgba(28, 37, 51, 0.18);
      padding-bottom: 6px;
      margin-bottom: 6px;
    }

    .cd-tooltip-word {
      font-family: 'SpaceMono', monospace;
      font-size: 16px;
      font-weight: 700;
      color: var(--ink);
    }

    .cd-tooltip-pos {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      color: var(--teal);
      text-transform: uppercase;
    }

    .cd-tooltip-def {
      margin: 0 0 6px;
      font-size: 14px;
      line-height: 1.4;
      color: var(--ink);
    }

    .cd-tooltip-hint {
      margin: 0;
      font-size: 13px;
      line-height: 1.35;
      color: var(--ink-soft);
      background: var(--parchment);
      padding: 6px 8px;
      border-radius: 6px;
      border-left: 3px solid var(--brass);
    }

    /* ---------- OUTCOME MODAL (SUCCESS / MISUNDERSTANDING / CHAPTER COMPLETE) ---------- */
    .cd-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgba(14, 21, 30, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      pointer-events: auto;
    }

    .cd-modal {
      width: min(620px, 100%);
      max-height: calc(100dvh - 32px);
      overflow-y: auto;
      background: var(--parchment);
      border: 3px solid var(--ink);
      border-radius: 14px;
      box-shadow: 6px 6px 0 rgba(14, 20, 28, 0.95);
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      animation: cdFadeIn 0.16s ease;
    }

    .cd-modal-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 8px;
      border: 2px solid var(--ink);
      font-family: 'SpaceMono', monospace;
      font-size: 12px;
      font-weight: 700;
    }

    .cd-modal-banner.success {
      background: var(--teal);
      color: var(--cream);
    }

    .cd-modal-banner.mismatch {
      background: var(--terracotta);
      color: var(--cream);
    }

    .cd-modal-banner.upgrade {
      background: var(--brass);
      color: var(--ink);
    }

    .cd-modal-reply {
      display: flex;
      gap: 14px;
      align-items: flex-start;
    }

    .cd-modal-title {
      margin: 0 0 6px;
      font-size: 20px;
      color: var(--ink);
    }

    .cd-modal-body {
      margin: 0;
      font-size: 15px;
      line-height: 1.5;
      color: var(--ink);
    }

    .cd-insight-box {
      background: var(--cream);
      border: 2px solid var(--ink);
      border-left: 5px solid var(--brass);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 14px;
      line-height: 1.45;
      color: var(--ink);
    }

    .cd-insight-box strong {
      font-family: 'SpaceMono', monospace;
      font-size: 11px;
      text-transform: uppercase;
      color: var(--slate);
      display: block;
      margin-bottom: 3px;
    }

    .cd-modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 4px;
    }

    /* ---------- RESPONSIVE BREAKPOINTS ---------- */
    @media (max-width: 900px) {
      .cd-chapter-grid {
        grid-template-columns: 1fr;
      }
      .cd-desk-main {
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .cd-portrait-frame {
        width: 54px;
        height: 54px;
      }
      .cd-draft-paper {
        font-size: 15px;
        line-height: 1.75;
        padding: 10px 12px;
      }
      .cd-briefing-text {
        font-size: 14px;
      }
      .cd-word-card {
        min-width: 106px;
        padding: 5px 8px;
      }
    }

    @media (max-width: 660px) {
      .cd-desk-main {
        grid-template-columns: 1fr;
        overflow-y: auto;
      }
      .cd-panel {
        overflow: visible;
      }
      .cd-panel-body {
        overflow: visible;
      }
      .cd-hud-title {
        font-size: 15px;
      }
    }

    @media (max-height: 450px) {
      /* Compact phone landscape (844x390) */
      .cd-shell {
        padding: 4px 8px;
        gap: 5px;
      }
      .cd-hud {
        padding: 3px 8px;
        gap: 6px;
        flex-wrap: nowrap;
      }
      .cd-badge-seal,
      .cd-hud-sub {
        display: none;
      }
      .cd-hud-title {
        font-size: 14px;
      }
      .cd-stat-pill {
        padding: 2px 6px;
        font-size: 10px;
      }
      .cd-btn {
        min-height: 28px;
        padding: 3px 9px;
        font-size: 10px;
      }
      .cd-panel-header {
        padding: 4px 8px;
      }
      .cd-panel-body {
        padding: 6px 8px;
        gap: 5px;
      }
      .cd-portrait-frame {
        width: 38px;
        height: 38px;
      }
      .cd-sender-name {
        font-size: 14px;
      }
      .cd-sender-dept {
        font-size: 10px;
      }
      .cd-sender-row {
        padding-bottom: 4px;
        gap: 8px;
      }
      .cd-memo-subject {
        font-size: 12px;
        padding: 4px 7px;
      }
      .cd-briefing-text {
        font-size: 12px;
        line-height: 1.35;
      }
      .cd-draft-meta,
      .cd-helper-tip,
      .cd-wordbank-head {
        display: none;
      }
      .cd-draft-paper {
        font-size: 13px;
        line-height: 1.55;
        padding: 6px 9px;
      }
      .cd-slot {
        min-width: 84px;
        min-height: 24px;
        padding: 1px 7px;
        font-size: 11px;
      }
      .cd-slot-hints {
        font-size: 11px;
        padding: 4px 7px;
        gap: 2px;
      }
      .cd-draft-footer {
        padding: 4px 8px;
        justify-content: flex-end;
      }
      .cd-wordbank {
        padding: 5px 8px;
        gap: 4px;
      }
      .cd-wordbank-cards {
        gap: 6px;
      }
      .cd-word-card {
        min-height: 34px;
        min-width: 96px;
        padding: 3px 7px;
      }
      .cd-word-text {
        font-size: 12px;
      }
      .cd-gloss-btn {
        width: 24px;
        height: 24px;
        font-size: 11px;
      }
      .cd-title-card {
        padding: 12px 16px;
      }
      .cd-mini-portrait {
        width: 38px;
        height: 38px;
      }
    }
  `;
    document.head.appendChild(style);
  }

  // src/main.ts
  var CivicDispatchApp = class {
    root;
    backdrop;
    save = structuredClone(DEFAULT_SAVE);
    screen = "title";
    activeChapterIndex = 0;
    activeMemoIndex = 0;
    /** Map of slotId -> wordId */
    slotValues = {};
    selectedSlotId = null;
    attemptsOnCurrentMemo = 0;
    stampText = null;
    outcomeModal = null;
    /** Active floating tooltip state */
    tooltipWordId = null;
    tooltipAnchorRect = null;
    tooltipPinned = false;
    isCoarsePointer = false;
    dragWordId = null;
    constructor(root, canvas) {
      this.root = root;
      this.backdrop = new CanvasBackdrop(canvas);
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      injectStyles();
    }
    async boot() {
      await Promise.all([
        document.fonts?.ready.catch(() => void 0),
        civicAudio.init().catch(() => void 0),
        hydrateSaveState().then((s) => {
          this.save = s;
        })
      ]);
      bindAutoSave(() => this.save);
      this.bindGlobalEvents();
      this.registerWindowHandle();
      this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
      this.render();
    }
    bindGlobalEvents() {
      window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.tooltipWordId) {
            this.hideTooltip(true);
          }
          return;
        }
        if (this.screen === "playing" && !this.outcomeModal) {
          const memo = this.getCurrentMemo();
          if (!memo) return;
          const num = Number(e.key);
          if (num >= 1 && num <= memo.wordBankIds.length) {
            civicAudio.unlockAndStartBgm();
            this.placeWordInActiveSlot(memo.wordBankIds[num - 1]);
            return;
          }
          if (e.key === "Enter" && this.areAllSlotsFilled()) {
            civicAudio.unlockAndStartBgm();
            this.dispatchCurrentMemo();
          }
        }
      });
      window.addEventListener("pointerdown", (e) => {
        if (!this.tooltipWordId) return;
        const target = e.target;
        if (target?.closest(".cd-tooltip") || target?.closest(".cd-gloss-btn")) return;
        this.hideTooltip(true);
      });
    }
    getCurrentChapter() {
      return CHAPTERS[this.activeChapterIndex] ?? null;
    }
    getCurrentMemo() {
      const ch = this.getCurrentChapter();
      return ch?.memos[this.activeMemoIndex] ?? null;
    }
    areAllSlotsFilled() {
      const memo = this.getCurrentMemo();
      if (!memo) return false;
      return memo.slots.every((s) => Boolean(this.slotValues[s.id]));
    }
    getStateSnapshot() {
      const ch = this.getCurrentChapter();
      const memo = this.getCurrentMemo();
      const filled = memo ? memo.slots.filter((s) => Boolean(this.slotValues[s.id])).length : 0;
      return {
        screen: this.screen === "overview" || this.screen === "chapter_complete" ? "playing" : this.screen,
        score: this.save.civicTrust,
        lives: 3,
        civicTrust: this.save.civicTrust,
        clarityStreak: this.save.clarityStreak,
        chapterIndex: this.activeChapterIndex,
        memoIndex: this.activeMemoIndex,
        slotsFilled: filled,
        slotsTotal: memo ? memo.slots.length : 0,
        unlockedUpgrades: this.save.unlockedUpgradeIds.length,
        masteredWords: this.save.masteredWordIds.length,
        player: {
          role: "Junior City Fellow",
          activeChapterId: ch?.id ?? null,
          activeMemoId: memo?.id ?? null
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.backdrop.step(dt);
          }
        },
        pause() {
          self.backdrop.setPaused(true);
        },
        resume() {
          self.backdrop.setPaused(false);
        },
        selectWordForNextSlot(wordId) {
          return self.placeWordInActiveSlot(wordId);
        },
        dispatchMemo() {
          self.dispatchCurrentMemo();
        }
      };
    }
    startFromTitle(openOverview = false) {
      civicAudio.unlockAndStartBgm();
      civicAudio.playSfx("paper_rustle");
      if (openOverview) {
        this.screen = "overview";
        this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
        this.render();
        return;
      }
      const chIdx = Math.min(this.save.unlockedChapterIndex, CHAPTERS.length - 1);
      this.openChapter(chIdx);
    }
    openChapter(chapterIdx) {
      const ch = CHAPTERS[chapterIdx];
      if (!ch) return;
      this.activeChapterIndex = chapterIdx;
      const nextUnfinished = ch.memos.findIndex(
        (m) => !this.save.completedMemoIds.includes(m.id)
      );
      this.activeMemoIndex = nextUnfinished >= 0 ? nextUnfinished : 0;
      this.loadMemoState();
      this.screen = "playing";
      this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
      civicAudio.playSfx("paper_rustle");
      this.render();
    }
    loadMemoState() {
      const memo = this.getCurrentMemo();
      this.slotValues = {};
      this.selectedSlotId = null;
      this.attemptsOnCurrentMemo = 0;
      this.stampText = null;
      this.outcomeModal = null;
      this.hideTooltip(true);
      if (memo) {
        for (const slot of memo.slots) {
          this.slotValues[slot.id] = null;
        }
        this.selectedSlotId = memo.slots[0]?.id ?? null;
      }
    }
    placeWordInActiveSlot(wordId, explicitSlotId) {
      const memo = this.getCurrentMemo();
      if (!memo || !VOCABULARY[wordId]) return false;
      for (const s of memo.slots) {
        if (this.slotValues[s.id] === wordId) {
          this.slotValues[s.id] = null;
        }
      }
      let targetSlotId = explicitSlotId ?? this.selectedSlotId;
      if (!targetSlotId || this.slotValues[targetSlotId] && !explicitSlotId) {
        const firstEmpty = memo.slots.find((s) => !this.slotValues[s.id]);
        targetSlotId = firstEmpty?.id ?? memo.slots[0]?.id ?? null;
      }
      if (!targetSlotId) return false;
      this.slotValues[targetSlotId] = wordId;
      civicAudio.playSfx("card_snap");
      const nextEmpty = memo.slots.find((s) => !this.slotValues[s.id]);
      this.selectedSlotId = nextEmpty?.id ?? null;
      this.stampText = null;
      this.render();
      return true;
    }
    clearSlot(slotId) {
      if (this.slotValues[slotId]) {
        this.slotValues[slotId] = null;
        this.selectedSlotId = slotId;
        this.stampText = null;
        civicAudio.playSfx("paper_rustle", { volume: 0.45 });
        this.render();
      } else {
        this.selectedSlotId = slotId;
        this.render();
      }
    }
    lookupMisunderstanding(memo, slotId, wrongWordId) {
      const specific = memo.misunderstandings[`${slotId}:${wrongWordId}`];
      if (specific) return specific;
      const byWord = memo.misunderstandings[wrongWordId];
      if (byWord) return byWord;
      const wrongWord = VOCABULARY[wrongWordId];
      const slot = memo.slots.find((s) => s.id === slotId);
      const recipient = CHARACTERS[memo.recipientId];
      return {
        replyHeadline: `${recipient.name} Requests a Word Revision`,
        replyBody: `${recipient.name}: "Using '${wrongWord?.word ?? wrongWordId}' here sent my staff down the wrong track\u2014it doesn't match what this dispatch needs!"`,
        vocabInsight: `"${wrongWord?.word ?? wrongWordId}" (${wrongWord?.partOfSpeech ?? "word"}) means: ${wrongWord?.definition ?? ""} Check the context hint: ${slot?.contextHint ?? "match both meaning and part of speech."}`
      };
    }
    dispatchCurrentMemo() {
      const memo = this.getCurrentMemo();
      const chapter = this.getCurrentChapter();
      if (!memo || !chapter || !this.areAllSlotsFilled()) return;
      this.hideTooltip(true);
      this.attemptsOnCurrentMemo += 1;
      civicAudio.playSfx("stamp_thud");
      for (const slot of memo.slots) {
        const chosen = this.slotValues[slot.id];
        if (chosen !== slot.correctWordId && chosen) {
          this.save.clarityStreak = 0;
          this.stampText = { label: "REVISION NEEDED", isMismatch: true };
          const feedback = this.lookupMisunderstanding(memo, slot.id, chosen);
          this.outcomeModal = {
            kind: "mismatch",
            headline: feedback.replyHeadline,
            replyText: feedback.replyBody,
            insightLabel: `Vocabulary Insight \u2014 "${VOCABULARY[chosen]?.word ?? chosen}"`,
            insightText: feedback.vocabInsight,
            responderId: memo.recipientId,
            wrongSlotId: slot.id
          };
          setTimeout(() => civicAudio.playSfx("alert_mismatch"), 140);
          this.render();
          return;
        }
      }
      const firstTry = this.attemptsOnCurrentMemo === 1;
      const basePoints = firstTry ? 120 : 80;
      const streakBonus = firstTry ? Math.min(this.save.clarityStreak * 15, 60) : 0;
      const earned = basePoints + streakBonus;
      this.save.civicTrust += earned;
      this.save.clarityStreak = firstTry ? this.save.clarityStreak + 1 : 1;
      if (!this.save.completedMemoIds.includes(memo.id)) {
        this.save.completedMemoIds.push(memo.id);
      }
      for (const slot of memo.slots) {
        if (!this.save.masteredWordIds.includes(slot.correctWordId)) {
          this.save.masteredWordIds.push(slot.correctWordId);
        }
      }
      this.stampText = { label: "APPROVED & DISPATCHED", isMismatch: false };
      this.outcomeModal = {
        kind: "success",
        headline: memo.successHeadline,
        replyText: memo.successReply,
        insightLabel: "Diplomatic Vocabulary Takeaway",
        insightText: memo.successTakeaway,
        responderId: memo.recipientId,
        pointsEarned: earned
      };
      void persistSaveState(this.save);
      this.backdrop.spawnCelebrationBurst(0.68, 0.45, 28);
      setTimeout(() => civicAudio.playSfx("chime_success"), 130);
      this.render();
    }
    advanceAfterSuccess() {
      const chapter = this.getCurrentChapter();
      if (!chapter) return;
      this.outcomeModal = null;
      if (this.activeMemoIndex + 1 < chapter.memos.length) {
        this.activeMemoIndex += 1;
        this.loadMemoState();
        civicAudio.playSfx("paper_rustle");
        this.render();
        return;
      }
      if (!this.save.completedChapterIds.includes(chapter.id)) {
        this.save.completedChapterIds.push(chapter.id);
      }
      if (!this.save.unlockedUpgradeIds.includes(chapter.upgrade.id)) {
        this.save.unlockedUpgradeIds.push(chapter.upgrade.id);
      }
      if (this.activeChapterIndex + 1 < CHAPTERS.length) {
        this.save.unlockedChapterIndex = Math.max(
          this.save.unlockedChapterIndex,
          this.activeChapterIndex + 1
        );
      }
      void persistSaveState(this.save);
      this.screen = this.save.completedChapterIds.length >= CHAPTERS.length && this.activeChapterIndex === CHAPTERS.length - 1 ? "gameover" : "chapter_complete";
      this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
      this.backdrop.spawnCelebrationBurst(chapter.upgrade.mapX, chapter.upgrade.mapY, 36);
      civicAudio.playSfx("upgrade_fanfare");
      this.render();
    }
    reviseAfterMismatch() {
      const wrongSlot = this.outcomeModal?.wrongSlotId;
      this.outcomeModal = null;
      this.stampText = null;
      if (wrongSlot) {
        this.slotValues[wrongSlot] = null;
        this.selectedSlotId = wrongSlot;
      }
      civicAudio.playSfx("paper_rustle", { volume: 0.5 });
      this.render();
    }
    showTooltip(wordId, anchorEl, pin) {
      this.tooltipWordId = wordId;
      this.tooltipAnchorRect = anchorEl.getBoundingClientRect();
      this.tooltipPinned = pin;
      this.renderTooltipOnly();
    }
    hideTooltip(force = false) {
      if (!force && this.tooltipPinned) return;
      this.tooltipWordId = null;
      this.tooltipAnchorRect = null;
      this.tooltipPinned = false;
      const existing = document.getElementById("cd-floating-tooltip");
      existing?.remove();
    }
    renderTooltipOnly() {
      const existing = document.getElementById("cd-floating-tooltip");
      existing?.remove();
      if (!this.tooltipWordId || !this.tooltipAnchorRect) return;
      const word = VOCABULARY[this.tooltipWordId];
      if (!word) return;
      const tip = document.createElement("div");
      tip.id = "cd-floating-tooltip";
      tip.className = "cd-tooltip";
      tip.innerHTML = `
      <div class="cd-tooltip-head">
        <span class="cd-tooltip-word">${word.word}</span>
        <span class="cd-tooltip-pos">${word.partOfSpeech}</span>
      </div>
      <p class="cd-tooltip-def">${word.definition}</p>
      <p class="cd-tooltip-hint"><strong>Context Hint:</strong> ${word.usageHint}<br><em>"${word.example}"</em></p>
    `;
      document.body.appendChild(tip);
      const rect = this.tooltipAnchorRect;
      const tipRect = tip.getBoundingClientRect();
      let left = rect.left + rect.width / 2 - tipRect.width / 2;
      left = Math.max(12, Math.min(window.innerWidth - tipRect.width - 12, left));
      let top = rect.top - tipRect.height - 10;
      if (top < 12) {
        top = Math.min(window.innerHeight - tipRect.height - 12, rect.bottom + 10);
      }
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    }
    render() {
      this.root.innerHTML = "";
      const shell = document.createElement("div");
      shell.className = "cd-shell";
      if (this.screen === "title") {
        shell.appendChild(this.buildTitleScreen());
      } else if (this.screen === "overview") {
        shell.appendChild(this.buildTopHud("New Veridia Civic Overview", "SELECT A CRISIS CHAPTER"));
        shell.appendChild(this.buildOverviewScreen());
      } else if (this.screen === "playing") {
        const ch = this.getCurrentChapter();
        const memo = this.getCurrentMemo();
        shell.appendChild(
          this.buildTopHud(
            `Ch. ${ch.number}: ${ch.title}`,
            `MEMO ${this.activeMemoIndex + 1} OF ${ch.memos.length} \xB7 ${memo.code}`
          )
        );
        shell.appendChild(this.buildMemoDesk(memo));
        shell.appendChild(this.buildWordBank(memo));
        if (this.outcomeModal) {
          shell.appendChild(this.buildOutcomeModal(this.outcomeModal));
        }
      } else if (this.screen === "chapter_complete") {
        const ch = this.getCurrentChapter();
        shell.appendChild(this.buildTopHud(`Chapter ${ch.number} Resolved`, "CIVIC UPGRADE UNLOCKED"));
        shell.appendChild(this.buildChapterCompleteModal(ch, false));
      } else if (this.screen === "gameover") {
        const ch = this.getCurrentChapter();
        shell.appendChild(this.buildTopHud("New Veridia Resilient", "ALL CIVIC CRISES RESOLVED"));
        shell.appendChild(this.buildChapterCompleteModal(ch, true));
      }
      this.root.appendChild(shell);
      if (this.tooltipWordId && this.tooltipAnchorRect) {
        this.renderTooltipOnly();
      }
    }
    buildTopHud(title, subtitle) {
      const hud = document.createElement("header");
      hud.className = "cd-hud cd-interactive";
      const left = document.createElement("div");
      left.className = "cd-hud-left";
      left.innerHTML = `
      <span class="cd-badge-seal">CIVIC DISPATCH</span>
      <div>
        <div class="cd-hud-title">${title}</div>
        <div class="cd-hud-sub">${subtitle}</div>
      </div>
    `;
      const right = document.createElement("div");
      right.className = "cd-hud-right";
      right.innerHTML = `
      <span class="cd-stat-pill">TRUST <span class="val">${this.save.civicTrust}</span></span>
      <span class="cd-stat-pill">UPGRADES <span class="val">${this.save.unlockedUpgradeIds.length}/${CHAPTERS.length}</span></span>
      <span class="cd-stat-pill">WORDS <span class="val">${this.save.masteredWordIds.length}</span></span>
    `;
      if (this.screen === "playing") {
        const mapBtn = document.createElement("button");
        mapBtn.className = "cd-btn cd-btn-ghost";
        mapBtn.textContent = "City Map";
        mapBtn.onclick = () => {
          civicAudio.playSfx("paper_rustle");
          this.hideTooltip(true);
          this.screen = "overview";
          this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
          this.render();
        };
        right.appendChild(mapBtn);
      }
      const muteBtn = document.createElement("button");
      muteBtn.className = "cd-btn cd-btn-ghost";
      muteBtn.textContent = civicAudio.isMuted() ? "Audio Off" : "Audio On";
      muteBtn.onclick = () => {
        civicAudio.unlockAndStartBgm();
        const muted = civicAudio.toggleMute();
        muteBtn.textContent = muted ? "Audio Off" : "Audio On";
      };
      right.appendChild(muteBtn);
      hud.appendChild(left);
      hud.appendChild(right);
      return hud;
    }
    buildTitleScreen() {
      const stage = document.createElement("main");
      stage.className = "cd-title-stage";
      const hasProgress = this.save.completedMemoIds.length > 0;
      const card = document.createElement("section");
      card.className = "cd-title-card cd-interactive";
      const portraitsHtml = Object.values(CHARACTERS).map(
        (c) => `<div class="cd-mini-portrait" title="${c.name} \u2014 ${c.department}"><img src="${c.portraitPath}" alt="${c.name}"></div>`
      ).join("");
      card.innerHTML = `
      <div class="cd-title-kicker">NEW VERIDIA FELLOWSHIP \xB7 TIER-2 VOCABULARY RPG</div>
      <h1 class="cd-title-h1">CIVIC DISPATCH</h1>
      <p class="cd-title-sub">
        Step into the junior city-fellow\u2019s desk during three unfolding civic crises.
        Choose exact academic vocabulary to resolve interdepartmental misunderstandings and unlock permanent city upgrades.
      </p>
      <div class="cd-title-cast">${portraitsHtml}</div>
      <div class="cd-title-actions" id="cd-title-btns"></div>
      <div class="cd-title-footer">
        <span>3 CIVIC CHAPTERS</span>
        <span>\xB7</span>
        <span>9 BRANCHING MEMOS</span>
        <span>\xB7</span>
        <span>VOCABULARY GLOSS TOOLTIPS</span>
      </div>
    `;
      const btns = card.querySelector("#cd-title-btns");
      const startBtn = document.createElement("button");
      startBtn.className = "cd-btn cd-btn-primary cd-btn-lg";
      startBtn.id = "start-btn";
      startBtn.textContent = hasProgress ? "Continue Dispatch" : "Begin Dispatch";
      startBtn.onclick = () => this.startFromTitle(false);
      btns.appendChild(startBtn);
      const overviewBtn = document.createElement("button");
      overviewBtn.className = "cd-btn cd-btn-teal cd-btn-lg";
      overviewBtn.textContent = "City Overview";
      overviewBtn.onclick = () => this.startFromTitle(true);
      btns.appendChild(overviewBtn);
      stage.appendChild(card);
      return stage;
    }
    buildOverviewScreen() {
      const wrap = document.createElement("main");
      wrap.className = "cd-overview-wrap cd-interactive";
      const strip = document.createElement("section");
      strip.className = "cd-city-strip";
      const pills = CHAPTERS.map((ch) => {
        const unlocked = this.save.unlockedUpgradeIds.includes(ch.upgrade.id);
        return `<span class="cd-upgrade-pill ${unlocked ? "unlocked" : ""}">${unlocked ? "\u2605" : "\u25CB"} ${ch.upgrade.name}</span>`;
      }).join("");
      strip.innerHTML = `
      <div>
        <div class="font-mono" style="font-size:11px;color:#e0b152;">NEW VERIDIA INFRASTRUCTURE STATUS</div>
        <div style="font-size:15px;">Resolve all memos in a chapter to commission its civic upgrade.</div>
      </div>
      <div class="cd-upgrade-pills">${pills}</div>
    `;
      wrap.appendChild(strip);
      const grid = document.createElement("section");
      grid.className = "cd-chapter-grid";
      CHAPTERS.forEach((ch, idx) => {
        const unlocked = idx <= this.save.unlockedChapterIndex;
        const completed = this.save.completedChapterIds.includes(ch.id);
        const doneCount = ch.memos.filter(
          (m) => this.save.completedMemoIds.includes(m.id)
        ).length;
        const lead = CHARACTERS[ch.leadCharacterId];
        const partner = CHARACTERS[ch.partnerCharacterId];
        const card = document.createElement("article");
        card.className = `cd-chapter-card ${unlocked ? "" : "locked"}`;
        card.innerHTML = `
        <div class="cd-chapter-top">
          <span class="cd-chapter-num">CHAPTER ${ch.number}</span>
          <span class="cd-chapter-status ${unlocked ? "" : "locked"}">
            ${completed ? "\u2605 UPGRADE LIVE" : unlocked ? `${doneCount}/${ch.memos.length} MEMOS` : "LOCKED"}
          </span>
        </div>
        <div class="cd-chapter-portraits">
          <div class="cd-mini-portrait"><img src="${lead.portraitPath}" alt="${lead.name}"></div>
          <div class="cd-mini-portrait"><img src="${partner.portraitPath}" alt="${partner.name}"></div>
          <div>
            <h2 class="cd-chapter-title">${ch.title}</h2>
            <div class="cd-chapter-depts">${ch.departments}</div>
          </div>
        </div>
        <p class="cd-chapter-desc">${ch.briefingSummary}</p>
        <div class="cd-focus-tags">
          ${ch.focusWords.map((wid) => {
          const mastered = this.save.masteredWordIds.includes(wid);
          return `<span class="cd-focus-tag ${mastered ? "mastered" : ""}">${mastered ? "\u2713 " : ""}${VOCABULARY[wid]?.word ?? wid}</span>`;
        }).join("")}
        </div>
      `;
        const actionBtn = document.createElement("button");
        actionBtn.className = completed ? "cd-btn cd-btn-paper" : "cd-btn cd-btn-primary";
        actionBtn.disabled = !unlocked;
        actionBtn.textContent = completed ? "Replay Chapter" : unlocked ? doneCount > 0 ? "Resume Chapter" : "Open Chapter" : "Complete Previous Chapter";
        actionBtn.onclick = () => this.openChapter(idx);
        card.appendChild(actionBtn);
        grid.appendChild(card);
      });
      wrap.appendChild(grid);
      return wrap;
    }
    buildMemoDesk(memo) {
      const main = document.createElement("main");
      main.className = "cd-desk-main";
      const sender = CHARACTERS[memo.senderId];
      const recipient = CHARACTERS[memo.recipientId];
      const leftPanel = document.createElement("section");
      leftPanel.className = "cd-panel cd-interactive";
      leftPanel.innerHTML = `
      <div class="cd-panel-header">
        <span class="cd-panel-label">INCOMING BRIEFING \xB7 ${memo.timestamp}</span>
        <span class="cd-urgency ${memo.urgency}">${memo.urgency}</span>
      </div>
      <div class="cd-panel-body">
        <div class="cd-sender-row">
          <div class="cd-portrait-frame">
            <img src="${sender.portraitPath}" alt="${sender.name}">
          </div>
          <div class="cd-sender-meta">
            <div class="cd-sender-name">${sender.name}</div>
            <div class="cd-sender-dept">${sender.title} \xB7 ${sender.department}</div>
          </div>
        </div>
        <div class="cd-memo-subject">RE: ${memo.subject}</div>
        ${memo.incomingBriefing.map((p) => `<p class="cd-briefing-text">${p}</p>`).join("")}
      </div>
    `;
      const rightPanel = document.createElement("section");
      rightPanel.className = "cd-panel cd-interactive";
      rightPanel.innerHTML = `
      <div class="cd-panel-header">
        <span class="cd-panel-label">OUTGOING MEMO DRAFT \xB7 ${memo.code}</span>
        <span class="font-mono" style="font-size:11px;color:#d6e3f0;">TO: ${recipient.name.toUpperCase()}</span>
      </div>
    `;
      if (this.stampText) {
        const stamp = document.createElement("div");
        stamp.className = `cd-stamp ${this.stampText.isMismatch ? "mismatch" : ""}`;
        stamp.textContent = this.stampText.label;
        rightPanel.appendChild(stamp);
      }
      const body = document.createElement("div");
      body.className = "cd-panel-body";
      const meta = document.createElement("div");
      meta.className = "cd-draft-meta";
      meta.innerHTML = `
      <span>FROM: Junior City Fellow</span>
      <span>DEPT: ${recipient.department}</span>
    `;
      body.appendChild(meta);
      const paper = document.createElement("div");
      paper.className = "cd-draft-paper";
      const parts = memo.draftTemplate.split(/(\{\{slot\d+\}\})/g);
      for (const part of parts) {
        const match = part.match(/^\{\{(slot\d+)\}\}$/);
        if (!match) {
          paper.appendChild(document.createTextNode(part));
          continue;
        }
        const slotId = match[1];
        const slotIdx = memo.slots.findIndex((s) => s.id === slotId);
        const valWordId = this.slotValues[slotId];
        const slotBtn = document.createElement("button");
        slotBtn.type = "button";
        slotBtn.className = "cd-slot";
        slotBtn.dataset.slotId = slotId;
        if (valWordId) {
          slotBtn.classList.add("filled");
          slotBtn.textContent = `${VOCABULARY[valWordId]?.word ?? valWordId} \xD7`;
          slotBtn.title = "Click to remove word";
        } else {
          slotBtn.textContent = `BLANK ${slotIdx + 1}`;
        }
        if (this.selectedSlotId === slotId) {
          slotBtn.classList.add("active-target");
        }
        slotBtn.onclick = () => this.clearSlot(slotId);
        slotBtn.addEventListener("dragover", (e) => {
          e.preventDefault();
          slotBtn.classList.add("drag-over");
        });
        slotBtn.addEventListener("dragleave", () => {
          slotBtn.classList.remove("drag-over");
        });
        slotBtn.addEventListener("drop", (e) => {
          e.preventDefault();
          slotBtn.classList.remove("drag-over");
          const wid = e.dataTransfer?.getData("text/plain") || this.dragWordId;
          if (wid) {
            civicAudio.unlockAndStartBgm();
            this.placeWordInActiveSlot(wid, slotId);
          }
        });
        paper.appendChild(slotBtn);
      }
      body.appendChild(paper);
      const hintsBox = document.createElement("div");
      hintsBox.className = "cd-slot-hints";
      hintsBox.innerHTML = memo.slots.map(
        (s, idx) => `<div><strong class="font-mono" style="font-size:11px;color:#223244;">BLANK ${idx + 1}:</strong> ${s.contextHint}</div>`
      ).join("");
      body.appendChild(hintsBox);
      rightPanel.appendChild(body);
      const footer = document.createElement("div");
      footer.className = "cd-draft-footer";
      const tip = document.createElement("span");
      tip.className = "cd-helper-tip";
      tip.textContent = this.isCoarsePointer ? "Tap a word card to place \xB7 Tap ? for gloss" : "Click or drag words into blanks \xB7 Hover or click ? for gloss";
      footer.appendChild(tip);
      const dispatchBtn = document.createElement("button");
      dispatchBtn.className = "cd-btn cd-btn-teal";
      dispatchBtn.id = "dispatch-btn";
      dispatchBtn.disabled = !this.areAllSlotsFilled();
      dispatchBtn.textContent = "Dispatch Memo";
      dispatchBtn.onclick = () => {
        civicAudio.unlockAndStartBgm();
        this.dispatchCurrentMemo();
      };
      footer.appendChild(dispatchBtn);
      rightPanel.appendChild(footer);
      main.appendChild(leftPanel);
      main.appendChild(rightPanel);
      return main;
    }
    buildWordBank(memo) {
      const tray = document.createElement("section");
      tray.className = "cd-wordbank cd-interactive";
      const usedWords = new Set(Object.values(this.slotValues).filter(Boolean));
      const head = document.createElement("div");
      head.className = "cd-wordbank-head";
      head.innerHTML = `
      <span>TIER-2 ACADEMIC WORD BANK</span>
      <span>${usedWords.size} / ${memo.slots.length} SLOTS FILLED</span>
    `;
      tray.appendChild(head);
      const cardsWrap = document.createElement("div");
      cardsWrap.className = "cd-wordbank-cards";
      memo.wordBankIds.forEach((wordId) => {
        const word = VOCABULARY[wordId];
        if (!word) return;
        const isUsed = usedWords.has(wordId);
        const card = document.createElement("div");
        card.className = `cd-word-card ${isUsed ? "used" : ""}`;
        card.draggable = !isUsed;
        card.dataset.wordId = wordId;
        card.innerHTML = `
        <div class="cd-word-main">
          <span class="cd-word-text">${word.word}</span>
          <span class="cd-word-pos">${word.partOfSpeech}</span>
        </div>
      `;
        const glossBtn = document.createElement("button");
        glossBtn.type = "button";
        glossBtn.className = `cd-gloss-btn ${this.tooltipWordId === wordId ? "active" : ""}`;
        glossBtn.textContent = "?";
        glossBtn.setAttribute("aria-label", `Definition for ${word.word}`);
        glossBtn.onclick = (e) => {
          e.stopPropagation();
          civicAudio.unlockAndStartBgm();
          if (this.tooltipWordId === wordId && this.tooltipPinned) {
            this.hideTooltip(true);
          } else {
            this.showTooltip(wordId, card, true);
          }
        };
        card.appendChild(glossBtn);
        card.addEventListener("mouseenter", () => {
          if (!this.isCoarsePointer && !this.tooltipPinned) {
            this.showTooltip(wordId, card, false);
          }
        });
        card.addEventListener("mouseleave", () => {
          if (!this.tooltipPinned) {
            this.hideTooltip(false);
          }
        });
        card.addEventListener("click", () => {
          if (isUsed) return;
          civicAudio.unlockAndStartBgm();
          this.hideTooltip(true);
          this.placeWordInActiveSlot(wordId);
        });
        card.addEventListener("dragstart", (e) => {
          if (isUsed) {
            e.preventDefault();
            return;
          }
          this.dragWordId = wordId;
          this.hideTooltip(true);
          e.dataTransfer?.setData("text/plain", wordId);
        });
        card.addEventListener("dragend", () => {
          this.dragWordId = null;
        });
        cardsWrap.appendChild(card);
      });
      tray.appendChild(cardsWrap);
      return tray;
    }
    buildOutcomeModal(modal) {
      const backdrop = document.createElement("div");
      backdrop.className = "cd-modal-backdrop";
      const responder = CHARACTERS[modal.responderId];
      const box = document.createElement("div");
      box.className = "cd-modal";
      box.innerHTML = `
      <div class="cd-modal-banner ${modal.kind}">
        <span>${modal.kind === "success" ? "\u2713 DISPATCH RESOLVED CLEANLY" : "! INTERDEPARTMENTAL MISUNDERSTANDING"}</span>
        <span>${modal.kind === "success" && modal.pointsEarned ? `+${modal.pointsEarned} CIVIC TRUST` : "REVISION REQUIRED"}</span>
      </div>
      <div class="cd-modal-reply">
        <div class="cd-portrait-frame">
          <img src="${responder.portraitPath}" alt="${responder.name}">
        </div>
        <div>
          <h3 class="cd-modal-title">${modal.headline}</h3>
          <p class="cd-modal-body">${modal.replyText}</p>
        </div>
      </div>
      <div class="cd-insight-box">
        <strong>${modal.insightLabel}</strong>
        ${modal.insightText}
      </div>
      <div class="cd-modal-actions" id="cd-modal-actions"></div>
    `;
      const actions = box.querySelector("#cd-modal-actions");
      if (modal.kind === "mismatch") {
        const reviseBtn = document.createElement("button");
        reviseBtn.className = "cd-btn cd-btn-primary";
        reviseBtn.id = "revise-btn";
        reviseBtn.textContent = "Revise Memo";
        reviseBtn.onclick = () => this.reviseAfterMismatch();
        actions.appendChild(reviseBtn);
      } else {
        const chapter = this.getCurrentChapter();
        const isLastMemo = this.activeMemoIndex + 1 >= chapter.memos.length;
        const nextBtn = document.createElement("button");
        nextBtn.className = "cd-btn cd-btn-teal";
        nextBtn.id = "next-memo-btn";
        nextBtn.textContent = isLastMemo ? "Commission Upgrade" : "Next Memo";
        nextBtn.onclick = () => this.advanceAfterSuccess();
        actions.appendChild(nextBtn);
      }
      backdrop.appendChild(box);
      return backdrop;
    }
    buildChapterCompleteModal(ch, isFinalVictory) {
      const backdrop = document.createElement("div");
      backdrop.className = "cd-modal-backdrop";
      const lead = CHARACTERS[ch.leadCharacterId];
      const partner = CHARACTERS[ch.partnerCharacterId];
      const box = document.createElement("div");
      box.className = "cd-modal";
      box.innerHTML = `
      <div class="cd-modal-banner upgrade">
        <span>${isFinalVictory ? "\u2605 NEW VERIDIA CAMPAIGN COMPLETE" : `\u2605 CHAPTER ${ch.number} COMPLETE`}</span>
        <span>${ch.upgrade.departmentTag}</span>
      </div>
      <div class="cd-modal-reply">
        <div style="display:flex;gap:8px;flex-shrink:0;">
          <div class="cd-mini-portrait"><img src="${lead.portraitPath}" alt="${lead.name}"></div>
          <div class="cd-mini-portrait"><img src="${partner.portraitPath}" alt="${partner.name}"></div>
        </div>
        <div>
          <h3 class="cd-modal-title">Unlocked: ${ch.upgrade.name}</h3>
          <p class="cd-modal-body">${ch.upgrade.description}</p>
        </div>
      </div>
      <div class="cd-insight-box">
        <strong>Fellowship Record</strong>
        Civic Trust: <b>${this.save.civicTrust}</b> \xB7 Civic Upgrades Online: <b>${this.save.unlockedUpgradeIds.length}/${CHAPTERS.length}</b> \xB7 Tier-2 Words Mastered: <b>${this.save.masteredWordIds.length}</b>
      </div>
      <div class="cd-modal-actions" id="cd-complete-actions"></div>
    `;
      const actions = box.querySelector("#cd-complete-actions");
      const overviewBtn = document.createElement("button");
      overviewBtn.className = "cd-btn cd-btn-paper";
      overviewBtn.textContent = "City Overview";
      overviewBtn.onclick = () => {
        civicAudio.playSfx("paper_rustle");
        this.screen = "overview";
        this.backdrop.setMode(this.screen, this.save.unlockedUpgradeIds);
        this.render();
      };
      actions.appendChild(overviewBtn);
      if (!isFinalVictory && this.activeChapterIndex + 1 < CHAPTERS.length) {
        const nextChBtn = document.createElement("button");
        nextChBtn.className = "cd-btn cd-btn-primary";
        nextChBtn.textContent = `Start Chapter ${this.activeChapterIndex + 2}`;
        nextChBtn.onclick = () => this.openChapter(this.activeChapterIndex + 1);
        actions.appendChild(nextChBtn);
      } else {
        const replayBtn = document.createElement("button");
        replayBtn.className = "cd-btn cd-btn-primary";
        replayBtn.textContent = "Replay From Ch. 1";
        replayBtn.onclick = () => this.openChapter(0);
        actions.appendChild(replayBtn);
      }
      backdrop.appendChild(box);
      return backdrop;
    }
  };
  var rootEl = document.getElementById("app-root");
  var canvasEl = document.getElementById("bg-canvas");
  if (rootEl && canvasEl) {
    const app = new CivicDispatchApp(rootEl, canvasEl);
    void app.boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvZGF0YS9jaGFwdGVycy50cyIsICIuLi9zcmMvY2FudmFzQmFja2Ryb3AudHMiLCAiLi4vc3JjL2RhdGEvdm9jYWIudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3VpL3N0eWxlcy50cyIsICIuLi9zcmMvbWFpbi50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdwYXBlcl9ydXN0bGUnXG4gIHwgJ2NhcmRfc25hcCdcbiAgfCAnc3RhbXBfdGh1ZCdcbiAgfCAnY2hpbWVfc3VjY2VzcydcbiAgfCAnYWxlcnRfbWlzbWF0Y2gnXG4gIHwgJ3VwZ3JhZGVfZmFuZmFyZSc7XG5cbmNsYXNzIENpdmljQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdjaXZpY19kaXNwYXRjaF9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2NpdmljX2JnbS5tcDMnLFxuICAgICAgcGFwZXJfcnVzdGxlOiAnYXNzZXRzL2F1ZGlvL3BhcGVyX3J1c3RsZS53YXYnLFxuICAgICAgY2FyZF9zbmFwOiAnYXNzZXRzL2F1ZGlvL2NhcmRfc25hcC53YXYnLFxuICAgICAgc3RhbXBfdGh1ZDogJ2Fzc2V0cy9hdWRpby9zdGFtcF90aHVkLndhdicsXG4gICAgICBjaGltZV9zdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL2NoaW1lX3N1Y2Nlc3Mud2F2JyxcbiAgICAgIGFsZXJ0X21pc21hdGNoOiAnYXNzZXRzL2F1ZGlvL2FsZXJ0X21pc21hdGNoLndhdicsXG4gICAgICB1cGdyYWRlX2ZhbmZhcmU6ICdhc3NldHMvYXVkaW8vdXBncmFkZV9mYW5mYXJlLndhdicsXG4gICAgfSk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMjQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjcyLFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGNpdmljQXVkaW8gPSBuZXcgQ2l2aWNBdWRpbygpO1xuIiwgImltcG9ydCB0eXBlIHsgQ2hhcHRlckRhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDSEFQVEVSUzogQ2hhcHRlckRhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnY2gxX3Jlc2Vydm9pcicsXG4gICAgbnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnVGhlIFJlc2Vydm9pciBBbm9tYWx5JyxcbiAgICBzdWJ0aXRsZTogJ0hpbGxjcmVzdCBCYXNpbiBXYXRlciBDbGFyaXR5IENyaXNpcycsXG4gICAgZGVwYXJ0bWVudHM6ICdXYXRlciAmIFBvd2VyICsgRW52aXJvbm1lbnRhbCBTY2llbmNlJyxcbiAgICBmb2N1c1dvcmRzOiBbJ2FuYWx5emUnLCAnY29ycm9ib3JhdGUnLCAnYW1iaWd1b3VzJywgJ21pdGlnYXRlJ10sXG4gICAgbGVhZENoYXJhY3RlcklkOiAndmFuY2UnLFxuICAgIHBhcnRuZXJDaGFyYWN0ZXJJZDogJ2xpbicsXG4gICAgYnJpZWZpbmdTdW1tYXJ5OlxuICAgICAgJ092ZXJuaWdodCB0dXJiaWRpdHkgc3Bpa2VzIGF0IEhpbGxjcmVzdCBSZXNlcnZvaXIgaGF2ZSB0cmlnZ2VyZWQgYWxhcm1zLiBDb29yZGluYXRlIERpcmVjdG9yIFZhbmNlIGFuZCBEci4gTGluIGJlZm9yZSBhIGZhbHNlIGJvaWwtd2F0ZXIgcGFuaWMgaGl0cyB0aGUgY2l0eS4nLFxuICAgIHVwZ3JhZGU6IHtcbiAgICAgIGlkOiAndXBnX2Jpb19maWx0cmF0aW9uJyxcbiAgICAgIG5hbWU6ICdIaWxsY3Jlc3QgU21hcnQgQmlvLUZpbHRyYXRpb24gQXJyYXknLFxuICAgICAgZGVwYXJ0bWVudFRhZzogJ1dBVEVSICYgRU5WLiBTQ0lFTkNFJyxcbiAgICAgIGRlc2NyaXB0aW9uOiAnUmVhbC10aW1lIG1pbmVyYWwgc2Vuc29ycyBhbmQgYXV0b21hdGVkIHNlZGltZW50IGN1cnRhaW5zIG5vdyBwcm90ZWN0IE5ldyBWZXJpZGlhXHUyMDE5cyBkcmlua2luZyB3YXRlci4nLFxuICAgICAgbWFwWDogMC4xMSxcbiAgICAgIG1hcFk6IDAuMzcsXG4gICAgfSxcbiAgICBtZW1vczogW1xuICAgICAge1xuICAgICAgICBpZDogJ20xXzEnLFxuICAgICAgICBjb2RlOiAnTlYtV1AtMTA0JyxcbiAgICAgICAgdGltZXN0YW1wOiAnMDY6NDAgQU0nLFxuICAgICAgICBzZW5kZXJJZDogJ3ZhbmNlJyxcbiAgICAgICAgcmVjaXBpZW50SWQ6ICdsaW4nLFxuICAgICAgICBzdWJqZWN0OiAnQ2xvdWR5IHJlYWRpbmdzIGF0IE5vcnRoIEludGFrZSBcdTIwMTQgbmVlZCBsYWIgdmVyaWZpY2F0aW9uJyxcbiAgICAgICAgdXJnZW5jeTogJ1VSR0VOVCcsXG4gICAgICAgIGluY29taW5nQnJpZWZpbmc6IFtcbiAgICAgICAgICAnRmVsbG93LCBvdXIgaW50YWtlIGdhdWdlcyBqdW1wZWQgYXQgMDU6MzAgQU0uIFRoZSBmaXJzdCBzZW5zb3IgcmVhZG91dCBwb2ludHMgdG8gaGFybWxlc3MgaGlsbHNpZGUgY2xheSwgbm90IGluZHVzdHJpYWwgcnVub2ZmLCBidXQgd2UgaGF2ZSBub3QgcnVuIGEgZnVsbCBsYWIgdGVzdCB5ZXQuJyxcbiAgICAgICAgICAnRHJhZnQgYSBtZW1vIHRvIERyLiBMaW4gYXNraW5nIEVudmlyb25tZW50YWwgU2NpZW5jZSB0byBzdHVkeSB0aGUgYm90dGxlIHNhbXBsZXMgaW4gZGV0YWlsIHdoaWxlIG1ha2luZyBjbGVhciBvdXIgZGF3biByZWFkaW5nIGlzIG9ubHkgYW4gZWFybHkgZmlyc3Qgc3RlcC4nLFxuICAgICAgICBdLFxuICAgICAgICBkcmFmdFRlbXBsYXRlOlxuICAgICAgICAgICdEci4gTGluIFx1MjAxNCBXYXRlciAmIFBvd2VyIHJlcXVlc3RzIHRoYXQgeW91ciBsYWIge3tzbG90MH19IHRoZSB0aHJlZSBpbnRha2Ugc2FtcGxlcyBmcm9tIEhpbGxjcmVzdCBCYXNpbiBpbW1lZGlhdGVseS4gUGxlYXNlIHRyZWF0IG91ciAwNTozMCBBTSBjbGF5IHJlYWRpbmcgYXMge3tzbG90MX19IHVudGlsIHlvdXIgY2hlbWljYWwgYnJlYWtkb3duIGlzIGNvbXBsZXRlLicsXG4gICAgICAgIHNsb3RzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MCcsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnYW5hbHl6ZScsXG4gICAgICAgICAgICBjb250ZXh0SGludDogJ1ZlcmI6IGV4YW1pbmUgdGhlIHdhdGVyIHNhbXBsZXMgY2FyZWZ1bGx5IGluIGRldGFpbCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Nsb3QxJyxcbiAgICAgICAgICAgIGNvcnJlY3RXb3JkSWQ6ICdwcmVsaW1pbmFyeScsXG4gICAgICAgICAgICBjb250ZXh0SGludDogJ0FkamVjdGl2ZTogZWFybHkgaW5pdGlhbCBzdGVwIGJlZm9yZSBmaW5hbCBsYWIgcmVzdWx0cycsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgd29yZEJhbmtJZHM6IFsnYW5hbHl6ZScsICdwcmVsaW1pbmFyeScsICdtaXRpZ2F0ZScsICdhbWJpZ3VvdXMnLCAnZXNjYWxhdGUnXSxcbiAgICAgICAgc3VjY2Vzc0hlYWRsaW5lOiAnTGFiIEJlbmNoIEFjdGl2YXRlZCBcdTIwMTQgU2FtcGxlcyBVbmRlciBSZXZpZXcnLFxuICAgICAgICBzdWNjZXNzUmVwbHk6XG4gICAgICAgICAgJ0RyLiBMaW46IFwiQ2xlYXIgYW5kIGV4YWN0LCBGZWxsb3cuIE15IHRlYW0gaXMgcnVubmluZyB0aGUgc3BlY3Ryb21ldGVyIHRvIGFuYWx5emUgYWxsIHRocmVlIGJvdHRsZXMgbm93LCBhbmQgd2UgaGF2ZSBsb2dnZWQgeW91ciBkYXduIHJlYWRpbmcgYXMgcHJlbGltaW5hcnkgc28gbm9ib2R5IGp1bXBzIHRvIHByZW1hdHVyZSBjb25jbHVzaW9ucy5cIicsXG4gICAgICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICAgICAnUHJlY2lzZSB2ZXJicyBhbmQgcXVhbGlmaWVycyAoYW5hbHl6ZSArIHByZWxpbWluYXJ5KSBsZXQgc2NpZW50aXN0cyBhY3QgZmFzdCB3aXRob3V0IHRyZWF0aW5nIGFuIHVudmVyaWZpZWQgaHVuY2ggYXMgZmluYWwgZmFjdC4nLFxuICAgICAgICBtaXN1bmRlcnN0YW5kaW5nczoge1xuICAgICAgICAgICdzbG90MDptaXRpZ2F0ZSc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdEci4gTGluIElzIFB1enpsZWQgYnkgVHJlYXRtZW50IE9yZGVyJyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ0RyLiBMaW46IFwiV2FpdFx1MjAxNHlvdSBhc2tlZCBteSBsYWIgdG8gbWl0aWdhdGUgdGhlIHNhbXBsZXM/IFdlIGNhbm5vdCByZWR1Y2UgaGFybSBpbnNpZGUgdGhyZWUgZ2xhc3MgamFycyEgRG8geW91IHdhbnQgdXMgdG8gZXhhbWluZSB0aGVtIGZpcnN0P1wiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiTWl0aWdhdGVcIiBtZWFucyB0byBtYWtlIGEgaGFybSBvciByaXNrIGxlc3Mgc2V2ZXJlLiBCZWZvcmUgdHJlYXRpbmcgYSBwcm9ibGVtLCB0aGUgbGFiIG5lZWRzIHRvIGNhcmVmdWxseSBleGFtaW5lIHRoZSBzYW1wbGVzIChcImFuYWx5emVcIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MDplc2NhbGF0ZSc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdGYWxzZSBFbWVyZ2VuY3kgU2lyZW5zIEFsbW9zdCBUcmlnZ2VyZWQnLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnRHIuIExpbjogXCJIb2xkIG9uISBBc2tpbmcgdXMgdG8gZXNjYWxhdGUgdGhlIGludGFrZSBzYW1wbGVzIHNvdW5kcyBsaWtlIHdlIHNob3VsZCByYWlzZSBhIGNpdHl3aWRlIGVtZXJnZW5jeSBhbGVydCBiZWZvcmUgd2UgZXZlbiB0ZXN0IHRoZSB3YXRlciFcIicsXG4gICAgICAgICAgICB2b2NhYkluc2lnaHQ6XG4gICAgICAgICAgICAgICdcIkVzY2FsYXRlXCIgbWVhbnMgdG8gaW5jcmVhc2UgaW50ZW5zaXR5IG9yIGFsYXJtLiBIZXJlLCB5b3Ugd2FudCB0aGUgbGFiIHRvIGluc3BlY3QgYW5kIHN0dWR5IHRoZSBzYW1wbGVzIChcImFuYWx5emVcIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MTphbWJpZ3VvdXMnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnSW50YWtlIEdhdWdlcyBGbGFnZ2VkIGFzIEJyb2tlbicsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdEci4gTGluOiBcIklmIHRoZSAwNTozMCBBTSByZWFkaW5nIGlzIGFtYmlndW91cywgbXkgY3JldyBhc3N1bWVzIHRoZSBnYXVnZSBwcmludGVkIHVucmVhZGFibGUgZ2liYmVyaXNoXHUyMDE0c28gd2UgYWxtb3N0IGRpc2NhcmRlZCB0aGUgYmFzZWxpbmUgZGF0YSFcIicsXG4gICAgICAgICAgICB2b2NhYkluc2lnaHQ6XG4gICAgICAgICAgICAgICdcIkFtYmlndW91c1wiIG1lYW5zIHVuY2xlYXIgb3IgaGF2aW5nIG11bHRpcGxlIG1lYW5pbmdzLiBUaGUgZWFybHkgcmVhZGluZyB3YXMgcmVhZGFibGUsIGp1c3QgYW4gZWFybHkgZmlyc3Qgc3RlcCAoXCJwcmVsaW1pbmFyeVwiKSBiZWZvcmUgZmluYWwgY29uZmlybWF0aW9uLicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDE6bWl0aWdhdGUnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnR3JhbW1hciBNaXNtYXRjaCBhdCB0aGUgTGFiIERlc2snLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnRHIuIExpbjogXCJUcmVhdCBvdXIgcmVhZGluZyBhcyBtaXRpZ2F0ZT8gVGhhdCBpcyBhIHZlcmIgd2hlcmUgd2UgbmVlZCBhbiBhZGplY3RpdmUgZGVzY3JpYmluZyBhbiBlYXJseSwgdW5jb25maXJtZWQgcmVhZGluZyFcIicsXG4gICAgICAgICAgICB2b2NhYkluc2lnaHQ6XG4gICAgICAgICAgICAgICdMb29rIGF0IHRoZSBncmFtbWFyOiBcInRyZWF0IG91ciByZWFkaW5nIGFzIFthZGplY3RpdmVdLlwiIFlvdSBuZWVkIGFuIGFkamVjdGl2ZSBtZWFuaW5nIGVhcmx5L2luaXRpYWwgKFwicHJlbGltaW5hcnlcIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMV8yJyxcbiAgICAgICAgY29kZTogJ05WLUVTLTEwOCcsXG4gICAgICAgIHRpbWVzdGFtcDogJzA4OjE1IEFNJyxcbiAgICAgICAgc2VuZGVySWQ6ICdsaW4nLFxuICAgICAgICByZWNpcGllbnRJZDogJ3ZhbmNlJyxcbiAgICAgICAgc3ViamVjdDogJ1NwZWN0cm9tZXRlciBjb25maXJtcyBjbGF5IHNpbHQgXHUyMDE0IGNoZWNrIG1pZG5pZ2h0IHZhbHZlIGxvZycsXG4gICAgICAgIHVyZ2VuY3k6ICdQUklPUklUWScsXG4gICAgICAgIGluY29taW5nQnJpZWZpbmc6IFtcbiAgICAgICAgICAnR29vZCBuZXdzOiB0aGUgd2F0ZXIgaXMgbm9uLXRveGljIGhpbGxzaWRlIHNpbHQgd2FzaGVkIGRvd24gYnkgbGFzdCBuaWdodFx1MjAxOXMgcmFpbi4gSG93ZXZlciwgdGhlIG1pZG5pZ2h0IHB1bXAgbG9nIHNheXMgXCJWYWx2ZSA0IGFkanVzdGVkXHUyMDE0c3RhbmRhcmQuXCIgRG9lcyB0aGF0IG1lYW4gb3BlbmVkIG9yIHRocm90dGxlZD8nLFxuICAgICAgICAgICdXcml0ZSBiYWNrIHRvIERpcmVjdG9yIFZhbmNlLiBBc2sgaGltIHRvIGNvbmZpcm0gb3VyIHNpbHQgZmluZGluZyB1c2luZyBoaXMgaW5kZXBlbmRlbnQgZmxvdy1tZXRlciByZWNvcmRzLCBhbmQgZmxhZyB0aGF0IHRoZSBtaWRuaWdodCBsb2cgbm90ZSBpcyB0b28gdW5jbGVhciB0byBpbnRlcnByZXQuJyxcbiAgICAgICAgXSxcbiAgICAgICAgZHJhZnRUZW1wbGF0ZTpcbiAgICAgICAgICAnRGlyZWN0b3IgVmFuY2UgXHUyMDE0IENvdWxkIHlvdXIgZW5naW5lZXJzIGNoZWNrIHRoZSBub3J0aCBmbG93LW1ldGVyIHJlY29yZHMgdG8ge3tzbG90MH19IERyLiBMaW5cdTIwMTlzIHNpbHQtcnVub2ZmIGZpbmRpbmc/IEFsc28sIHBsZWFzZSBjbGFyaWZ5IHRoZSBtaWRuaWdodCBWYWx2ZSA0IGVudHJ5OyBpdHMgcGhyYXNpbmcgaXMge3tzbG90MX19IGFuZCBjb3VsZCBtZWFuIGVpdGhlciBvcGVuZWQgb3IgY2xvc2VkLicsXG4gICAgICAgIHNsb3RzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MCcsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnY29ycm9ib3JhdGUnLFxuICAgICAgICAgICAgY29udGV4dEhpbnQ6ICdWZXJiOiBjb25maXJtIGEgZmluZGluZyB3aXRoIGluZGVwZW5kZW50IGV2aWRlbmNlJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2xvdDEnLFxuICAgICAgICAgICAgY29ycmVjdFdvcmRJZDogJ2FtYmlndW91cycsXG4gICAgICAgICAgICBjb250ZXh0SGludDogJ0FkamVjdGl2ZTogdW5jbGVhciBvciBvcGVuIHRvIHR3byBpbnRlcnByZXRhdGlvbnMnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHdvcmRCYW5rSWRzOiBbJ2NvcnJvYm9yYXRlJywgJ2FtYmlndW91cycsICdjYXRhbHlzdCcsICdyZXNpbGllbnQnLCAnYWxsZXZpYXRlJ10sXG4gICAgICAgIHN1Y2Nlc3NIZWFkbGluZTogJ0Zsb3cgTWV0ZXJzIENvbmZpcm0gU2lsdCBcdTIwMTQgVmFsdmUgTG9nIENsYXJpZmllZCcsXG4gICAgICAgIHN1Y2Nlc3NSZXBseTpcbiAgICAgICAgICAnRGlyZWN0b3IgVmFuY2U6IFwiU21hcnQgY2F0Y2guIE91ciBpbmRlcGVuZGVudCBmbG93LW1ldGVyIHNwaWtlIGNvcnJvYm9yYXRlcyBEci4gTGluXHUyMDE5cyBzaWx0IHRpbWVsaW5lIHRvIHRoZSBtaW51dGUsIGFuZCB0aGUgbmlnaHQgb3BlcmF0b3IgY29uZmlybWVkIFZhbHZlIDQgd2FzIHRocm90dGxlZCBoYWxmd2F5LiBObyBtb3JlIGd1ZXNzaW5nLlwiJyxcbiAgICAgICAgc3VjY2Vzc1Rha2Vhd2F5OlxuICAgICAgICAgICdVc2luZyBcImNvcnJvYm9yYXRlXCIgYW5kIFwiYW1iaWd1b3VzXCIgYWxpZ25zIHR3byBzZXBhcmF0ZSBhZ2VuY2llcyBhcm91bmQgdmVyaWZpZWQgZXZpZGVuY2UgYW5kIGVsaW1pbmF0ZXMgY29zdGx5IGd1ZXNzd29yay4nLFxuICAgICAgICBtaXN1bmRlcnN0YW5kaW5nczoge1xuICAgICAgICAgICdzbG90MDphbGxldmlhdGUnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnVmFuY2UgQ29uZnVzZWQgQWJvdXQgRWFzaW5nIGEgRmluZGluZycsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdEaXJlY3RvciBWYW5jZTogXCJBbGxldmlhdGUgRHIuIExpblx1MjAxOXMgZmluZGluZz8gSG93IGRvIEkgcmVsaWV2ZSBwYWluIG9uIGEgbGFiIHJlcG9ydD8gSSB0aGluayB5b3Ugd2FudGVkIG91ciBmbG93IG1ldGVycyB0byBiYWNrIHVwIGhlciBkYXRhIVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiQWxsZXZpYXRlXCIgbWVhbnMgdG8gZWFzZSBjcm93ZGluZywgcGFpbiwgb3IgcHJlc3N1cmUuIFRvIGNvbmZpcm0gYW5vdGhlciB0ZWFtXHUyMDE5cyByZXN1bHQgd2l0aCBpbmRlcGVuZGVudCByZWNvcmRzLCB1c2UgXCJjb3Jyb2JvcmF0ZS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDA6Y2F0YWx5c3QnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnTm91biBEcm9wcGVkIEludG8gYSBWZXJiIFNsb3QnLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnRGlyZWN0b3IgVmFuY2U6IFwiVG8gY2F0YWx5c3QgYSBmaW5kaW5nPyBNeSBlbmdpbmVlcnMgc3RhcmVkIGF0IHRoZSBtZW1vIGZvciBmaXZlIG1pbnV0ZXNcdTIwMTR3ZSBuZWVkIGFuIGFjdGlvbiB2ZXJiIHRlbGxpbmcgdXMgdG8gY29uZmlybSBoZXIgcmVwb3J0IVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiQ2F0YWx5c3RcIiBpcyBhIG5vdW4gKGEgc3Bhcmsgb2YgY2hhbmdlKS4gQWZ0ZXIgXCJ0byBfX18gRHIuIExpblx1MjAxOXMgZmluZGluZyxcIiB5b3UgbmVlZCB0aGUgdmVyYiBcImNvcnJvYm9yYXRlLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MTpyZXNpbGllbnQnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnVmFuY2UgVGhpbmtzIFlvdSBDb21wbGltZW50ZWQgdGhlIEJhZCBMb2cnLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnRGlyZWN0b3IgVmFuY2U6IFwiV2FpdFx1MjAxNHlvdSBjYWxsZWQgdGhlIG1pZG5pZ2h0IG5vdGUgcmVzaWxpZW50PyBUaGUgbmlnaHQgb3BlcmF0b3IgdGhvdWdodCB5b3Ugd2VyZSBwcmFpc2luZyBoaXMgd3JpdGluZyBhbmQgZGlkblx1MjAxOXQgYm90aGVyIGNsYXJpZnlpbmcgaXQhXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnXCJSZXNpbGllbnRcIiBtZWFucyBzdHJvbmcgYW5kIGFibGUgdG8gcmVjb3ZlciBxdWlja2x5LiBBIG5vdGUgdGhhdCBjb3VsZCBtZWFuIGVpdGhlciBcIm9wZW5lZFwiIG9yIFwiY2xvc2VkXCIgaXMgXCJhbWJpZ3VvdXMuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ20xXzMnLFxuICAgICAgICBjb2RlOiAnTlYtSlQtMTEyJyxcbiAgICAgICAgdGltZXN0YW1wOiAnMTA6MDUgQU0nLFxuICAgICAgICBzZW5kZXJJZDogJ3ZhbmNlJyxcbiAgICAgICAgcmVjaXBpZW50SWQ6ICdsaW4nLFxuICAgICAgICBzdWJqZWN0OiAnSm9pbnQgcHVibGljIGFkdmlzb3J5ICYgdGVtcG9yYXJ5IHNlZGltZW50IGJhZmZsZScsXG4gICAgICAgIHVyZ2VuY3k6ICdDUklUSUNBTCcsXG4gICAgICAgIGluY29taW5nQnJpZWZpbmc6IFtcbiAgICAgICAgICAnVGhlIGFmdGVybm9vbiByYWluIGZvcmVjYXN0IGNvdWxkIHdhc2ggbW9yZSBjbGF5IGludG8gSGlsbGNyZXN0IEJhc2luLiBXZSBhcmUgZGVwbG95aW5nIGZsb2F0aW5nIHNpbHQgY3VydGFpbnMgdG8gbGVzc2VuIHRoZSBpbXBhY3QgYmVmb3JlIHdhdGVyIHJlYWNoZXMgdGhlIG1haW4gcHVtcHMuJyxcbiAgICAgICAgICAnRHJhZnQgdGhlIGZpbmFsIGpvaW50IGJ1bGxldGluIHdpdGggRHIuIExpbjogZXhwbGFpbiBob3cgdGhlIGN1cnRhaW5zIHdpbGwgcmVkdWNlIHNlZGltZW50IGRhbWFnZSBhbmQgcHJvbWlzZSByZXNpZGVudHMgYW4gb3BlbiwgaG9uZXN0IGhvdXJseSB3YXRlciBkYXNoYm9hcmQuJyxcbiAgICAgICAgXSxcbiAgICAgICAgZHJhZnRUZW1wbGF0ZTpcbiAgICAgICAgICAnSm9pbnQgQ2l2aWMgQnVsbGV0aW4gXHUyMDE0IFdhdGVyICYgUG93ZXIgaXMgaW5zdGFsbGluZyBzaWx0IGJhZmZsZXMgYXQgSGlsbGNyZXN0IEJhc2luIHRvIHt7c2xvdDB9fSBzZWRpbWVudCBidWlsZHVwIGR1cmluZyB0b2RheVx1MjAxOXMgcmFpbi4gQm90aCBkZXBhcnRtZW50cyB3aWxsIHB1Ymxpc2ggaG91cmx5IGNsYXJpdHkgc2NvcmVzIHNvIG91ciBwdWJsaWMgcmVwb3J0aW5nIHJlbWFpbnMgZnVsbHkge3tzbG90MX19LicsXG4gICAgICAgIHNsb3RzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MCcsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnbWl0aWdhdGUnLFxuICAgICAgICAgICAgY29udGV4dEhpbnQ6ICdWZXJiOiBtYWtlIHRoZSByaXNrIG9yIGJ1aWxkdXAgbGVzcyBzZXZlcmUnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MScsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAndHJhbnNwYXJlbnQnLFxuICAgICAgICAgICAgY29udGV4dEhpbnQ6ICdBZGplY3RpdmU6IG9wZW4sIGhvbmVzdCwgYW5kIGVhc3kgZm9yIHRoZSBwdWJsaWMgdG8gaW5zcGVjdCcsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgd29yZEJhbmtJZHM6IFsnbWl0aWdhdGUnLCAndHJhbnNwYXJlbnQnLCAnY29ycm9ib3JhdGUnLCAnZGlzY3JlcGFuY3knLCAnYW1iaWd1b3VzJ10sXG4gICAgICAgIHN1Y2Nlc3NIZWFkbGluZTogJ0hpbGxjcmVzdCBCYXNpbiBTdGFiaWxpemVkIFx1MjAxNCBQdWJsaWMgVHJ1c3QgU3VyZ2VzIScsXG4gICAgICAgIHN1Y2Nlc3NSZXBseTpcbiAgICAgICAgICAnRHIuIExpbiAmIERpcmVjdG9yIFZhbmNlOiBcIk91dHN0YW5kaW5nIGRpc3BhdGNoISBUaGUgYmFmZmxlcyBhcmUgYWN0aXZlbHkgbWl0aWdhdGluZyBydW5vZmYsIGFuZCByZXNpZGVudHMgcHJhaXNlZCBvdXIgdHJhbnNwYXJlbnQgbGl2ZSBkYXNoYm9hcmQuIENpdHkgQ291bmNpbCBqdXN0IGFwcHJvdmVkIHRoZSBTbWFydCBCaW8tRmlsdHJhdGlvbiBBcnJheSFcIicsXG4gICAgICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICAgICAnUGFpcmluZyBcIm1pdGlnYXRlXCIgd2l0aCBcInRyYW5zcGFyZW50XCIgcmVhc3N1cmVzIGNpdGl6ZW5zIHdpdGggYm90aCBjb25jcmV0ZSBlbmdpbmVlcmluZyBhY3Rpb24gYW5kIGhvbmVzdCBjb21tdW5pY2F0aW9uLicsXG4gICAgICAgIG1pc3VuZGVyc3RhbmRpbmdzOiB7XG4gICAgICAgICAgJ3Nsb3QwOmNvcnJvYm9yYXRlJzoge1xuICAgICAgICAgICAgcmVwbHlIZWFkbGluZTogJ0NyZXdzIFdhaXRpbmcgdG8gTWVhc3VyZSBJbnN0ZWFkIG9mIEJsb2NrIFNpbHQnLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnRGlyZWN0b3IgVmFuY2U6IFwiSG9sZCBvblx1MjAxNHdlIGFyZSBpbnN0YWxsaW5nIHBoeXNpY2FsIGJhZmZsZXMgdG8gY29uZmlybSBzZWRpbWVudD8gV2UgYWxyZWFkeSBwcm92ZWQgaXRcdTIwMTlzIHRoZXJlISBXZSBuZWVkIHRvIHJlZHVjZSBpdHMgaW1wYWN0LlwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiQ29ycm9ib3JhdGVcIiBtZWFucyB0byBjb25maXJtIGV2aWRlbmNlLiBUbyByZWR1Y2UgdGhlIHNldmVyaXR5IG9mIGRhbWFnZSBvciBzZWRpbWVudCBidWlsZHVwLCB1c2UgXCJtaXRpZ2F0ZS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDE6YW1iaWd1b3VzJzoge1xuICAgICAgICAgICAgcmVwbHlIZWFkbGluZTogJ1ByZXNzIENhbGxzIE91dCBcIlNlY3JldGl2ZVwiIEJ1bGxldGluJyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ0RyLiBMaW46IFwiV2hvYSEgV2UgY2Fubm90IHByb21pc2UgdGhhdCBvdXIgcHVibGljIHJlcG9ydGluZyB3aWxsIHJlbWFpbiBhbWJpZ3VvdXNcdTIwMTRjaXRpemVucyB3aWxsIHRoaW5rIHdlIGFyZSBoaWRpbmcgc29tZXRoaW5nIG9uIHB1cnBvc2UhXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnXCJBbWJpZ3VvdXNcIiBtZWFucyB1bmNsZWFyLiBQdWJsaWMgdHJ1c3QgZGVwZW5kcyBvbiBvcGVuLCBob25lc3QgcmVwb3J0aW5nXHUyMDE0dGhlIGV4YWN0IG1lYW5pbmcgb2YgXCJ0cmFuc3BhcmVudC5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDE6ZGlzY3JlcGFuY3knOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnR3JhbW1hciAmIE1lYW5pbmcgQ2xhc2ggaW4gUHVibGljIE5vdGljZScsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdEci4gTGluOiBcIlJlbWFpbmluZyBmdWxseSBkaXNjcmVwYW5jeT8gVGhhdCBpcyBhIG5vdW4gbWVhbmluZyBhIG1pc21hdGNoXHUyMDE0ZGVmaW5pdGVseSBub3QgdGhlIGNhbG0sIG9wZW4gYXNzdXJhbmNlIHJlc2lkZW50cyBleHBlY3QhXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnXCJEaXNjcmVwYW5jeVwiIGlzIGEgbm91biBmb3IgYSBtaXNtYXRjaC4gQWZ0ZXIgXCJyZW1haW5zIGZ1bGx5LFwiIHlvdSBuZWVkIHRoZSBhZGplY3RpdmUgXCJ0cmFuc3BhcmVudC5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2gyX3RyYW5zaXQnLFxuICAgIG51bWJlcjogMixcbiAgICB0aXRsZTogJ1RoZSBUcmFuc2l0IEdyaWRsb2NrJyxcbiAgICBzdWJ0aXRsZTogJ1JpdmVyZnJvbnQgUmFpbCAmIEdhemV0dGUgSW5xdWlyeScsXG4gICAgZGVwYXJ0bWVudHM6ICdUcmFuc2l0IEF1dGhvcml0eSArIENpdHkgR2F6ZXR0ZScsXG4gICAgZm9jdXNXb3JkczogWydjYXRhbHlzdCcsICdyZXNpbGllbnQnLCAnYWxsZXZpYXRlJywgJ2Rpc2NyZXBhbmN5J10sXG4gICAgbGVhZENoYXJhY3RlcklkOiAnb2thZm9yJyxcbiAgICBwYXJ0bmVyQ2hhcmFjdGVySWQ6ICdtb3JhbGVzJyxcbiAgICBicmllZmluZ1N1bW1hcnk6XG4gICAgICAnQSBkYXduIHNpZ25hbCBmYXVsdCBzbmFybGVkIE5ldyBWZXJpZGlhXHUyMDE5cyBlbGV2YXRlZCByaXZlcmZyb250IHJhaWwuIEJyaWRnZSB0aGUgZ2FwIGJldHdlZW4gQ29tbWlzc2lvbmVyIE9rYWZvclx1MjAxOXMgdHJhbnNpdCBjcmV3cyBhbmQgRWRpdG9yIE1vcmFsZXNcdTIwMTlzIGludmVzdGlnYXRpdmUgbmV3c3Jvb20uJyxcbiAgICB1cGdyYWRlOiB7XG4gICAgICBpZDogJ3VwZ19leHByZXNzX3JhaWwnLFxuICAgICAgbmFtZTogJ0FkYXB0aXZlIFNpZ25hbCAmIEV4cHJlc3MgUmFpbCBMb29wJyxcbiAgICAgIGRlcGFydG1lbnRUYWc6ICdUUkFOU0lUICYgUFJFU1MnLFxuICAgICAgZGVzY3JpcHRpb246ICdTZWxmLWhlYWxpbmcgc2lnbmFsIHJlbGF5cyBhbmQgbGl2ZSBjb21tdXRlciBib2FyZHMga2VlcCBSaXZlcmZyb250IFJhaWwgcHVuY3R1YWwgaW4gYW55IHdlYXRoZXIuJyxcbiAgICAgIG1hcFg6IDAuNDksXG4gICAgICBtYXBZOiAwLjU2LFxuICAgIH0sXG4gICAgbWVtb3M6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMl8xJyxcbiAgICAgICAgY29kZTogJ05WLVRBLTIwMScsXG4gICAgICAgIHRpbWVzdGFtcDogJzA3OjUwIEFNJyxcbiAgICAgICAgc2VuZGVySWQ6ICdva2Fmb3InLFxuICAgICAgICByZWNpcGllbnRJZDogJ21vcmFsZXMnLFxuICAgICAgICBzdWJqZWN0OiAnUmU6IFdoeSBkaWQgdGhlIHdob2xlIHJpdmVyZnJvbnQgcmFpbCBmcmVlemUgYXQgNzoxMD8nLFxuICAgICAgICB1cmdlbmN5OiAnVVJHRU5UJyxcbiAgICAgICAgaW5jb21pbmdCcmllZmluZzogW1xuICAgICAgICAgICdFZGl0b3IgTW9yYWxlcyBpcyBvbiBkZWFkbGluZS4gQSBzaW5nbGUgYmxvd24gcmVsYXkgYXQgUGllciAzIHNwYXJrZWQgdGhlIGVudGlyZSBjaGFpbiByZWFjdGlvbiBvZiB0cmFpbiBkZWxheXNcdTIwMTRhbmQgY29tbXV0ZXJzIGFyZSBmdXJpb3VzIGJlY2F1c2UgdGhlIG1vYmlsZSBhcHAgc2F5cyBcIjQgbWluXCIgd2hpbGUgc3RhdGlvbiBib2FyZHMgc2hvdyBcIjE4IG1pbi5cIicsXG4gICAgICAgICAgJ1NlbmQgaGVyIGEgY3Jpc3AgYnJpZWZpbmcgbmFtaW5nIHRoZSBibG93biByZWxheSBhcyB0aGUgc3Bhcmsgb2YgdGhlIGdyaWRsb2NrIGFuZCBhY2tub3dsZWRnaW5nIHRoZSBtaXNtYXRjaCBiZXR3ZWVuIHRoZSBhcHAgYW5kIHN0YXRpb24gY2xvY2tzLicsXG4gICAgICAgIF0sXG4gICAgICAgIGRyYWZ0VGVtcGxhdGU6XG4gICAgICAgICAgJ0VkaXRvciBNb3JhbGVzIFx1MjAxNCBBIHNpbmdsZSBQaWVyIDMgcmVsYXkgZmFpbHVyZSBhY3RlZCBhcyB0aGUge3tzbG90MH19IGZvciB0aGlzIG1vcm5pbmdcdTIwMTlzIHJhaWwgZGVsYXlzLiBXZSBhcmUgYWxzbyBmaXhpbmcgdGhlIGNsb2NrIHt7c2xvdDF9fSBiZXR3ZWVuIG91ciBjb21tdXRlciBhcHAgYW5kIHN0YXRpb24gZGlzcGxheXMuJyxcbiAgICAgICAgc2xvdHM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBpZDogJ3Nsb3QwJyxcbiAgICAgICAgICAgIGNvcnJlY3RXb3JkSWQ6ICdjYXRhbHlzdCcsXG4gICAgICAgICAgICBjb250ZXh0SGludDogJ05vdW46IHRoZSB0cmlnZ2VyIG9yIHNwYXJrIHRoYXQgc2V0IG9mZiBhIGNoYWluIHJlYWN0aW9uJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2xvdDEnLFxuICAgICAgICAgICAgY29ycmVjdFdvcmRJZDogJ2Rpc2NyZXBhbmN5JyxcbiAgICAgICAgICAgIGNvbnRleHRIaW50OiAnTm91bjogYW4gdW5leHBlY3RlZCBtaXNtYXRjaCBiZXR3ZWVuIHR3byBmaWd1cmVzIG9yIGNsb2NrcycsXG4gICAgICAgICAgfSxcbiAgICAgICAgXSxcbiAgICAgICAgd29yZEJhbmtJZHM6IFsnY2F0YWx5c3QnLCAnZGlzY3JlcGFuY3knLCAncmVzaWxpZW50JywgJ21pdGlnYXRlJywgJ2NvbnNlbnN1cyddLFxuICAgICAgICBzdWNjZXNzSGVhZGxpbmU6ICdHYXpldHRlIFByaW50cyBBY2N1cmF0ZSBNb3JuaW5nIEV4cGxhaW5lcicsXG4gICAgICAgIHN1Y2Nlc3NSZXBseTpcbiAgICAgICAgICAnRWRpdG9yIE1vcmFsZXM6IFwiRmluYWxseSwgYSBzdHJhaWdodCBhbnN3ZXIgZnJvbSBDaXR5IEhhbGwhIEZyYW1pbmcgdGhlIFBpZXIgMyByZWxheSBhcyB0aGUgY2F0YWx5c3QgYW5kIG93bmluZyB1cCB0byB0aGUgY2xvY2sgZGlzY3JlcGFuY3kgZ2l2ZXMgY29tbXV0ZXJzIHRoZSByZWFsIHN0b3J5XHUyMDE0cnVubmluZyB0aGlzIG9uIHBhZ2Ugb25lLlwiJyxcbiAgICAgICAgc3VjY2Vzc1Rha2Vhd2F5OlxuICAgICAgICAgICdBY2N1cmF0ZSBub3VucyAoXCJjYXRhbHlzdFwiIGFuZCBcImRpc2NyZXBhbmN5XCIpIHBpbnBvaW50IGJvdGggcm9vdCBjYXVzZSBhbmQgZGF0YSBlcnJvcnMgaW4gYSBzaW5nbGUgc2VudGVuY2UuJyxcbiAgICAgICAgbWlzdW5kZXJzdGFuZGluZ3M6IHtcbiAgICAgICAgICAnc2xvdDA6Y29uc2Vuc3VzJzoge1xuICAgICAgICAgICAgcmVwbHlIZWFkbGluZTogJ01vcmFsZXMgU3VzcGVjdHMgVHJhbnNpdCBBZ3JlZWQgdG8gRGVsYXkgVHJhaW5zJyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ0VkaXRvciBNb3JhbGVzOiBcIkEgcmVsYXkgZmFpbHVyZSBhY3RlZCBhcyB0aGUgY29uc2Vuc3VzIGZvciBkZWxheXM/IERpZCB0aGUgdHJhaW5zIHZvdGUgdG8gc3RvcCBtb3Zpbmc/IEkgbmVlZCB0aGUgd29yZCBmb3Igd2hhdCB0cmlnZ2VyZWQgdGhlIGNoYWluIHJlYWN0aW9uIVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiQ29uc2Vuc3VzXCIgbWVhbnMgZ3JvdXAgYWdyZWVtZW50LiBUaGUgc3BhcmsgdGhhdCB0cmlnZ2VycyBhIHJhcGlkIGNoYWluIG9mIGV2ZW50cyBpcyBhIFwiY2F0YWx5c3QuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgJ3Nsb3QxOnJlc2lsaWVudCc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdIZWFkbGluZSBDb25mdXNpb24gT3ZlciBDbG9jayBNaXNtYXRjaCcsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdFZGl0b3IgTW9yYWxlczogXCJGaXhpbmcgdGhlIGNsb2NrIHJlc2lsaWVudD8gVGhhdCBpcyBhbiBhZGplY3RpdmUsIGFuZCBvdXIgcmVhZGVycyBhcmUgYXNraW5nIGFib3V0IHRoZSAxNC1taW51dGUgbWlzbWF0Y2ggYmV0d2VlbiB0aGUgYXBwIGFuZCB0aGUgcGxhdGZvcm0hXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnWW91IG5lZWQgYSBub3VuIGRlc2NyaWJpbmcgYW4gdW5leHBlY3RlZCBkaWZmZXJlbmNlIGJldHdlZW4gdHdvIHJlY29yZHMgb3IgZGlzcGxheXM6IFwiZGlzY3JlcGFuY3kuXCInLFxuICAgICAgICAgIH0sXG4gICAgICAgICAgJ3Nsb3QxOmNvbnNlbnN1cyc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdObyBPbmUgQWdyZWVzIG9uIFdoYXQgVGltZSB0aGUgVHJhaW4gQXJyaXZlcycsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdFZGl0b3IgTW9yYWxlczogXCJZb3UgY2FsbGVkIHRoZSAxNC1taW51dGUgZ2FwIGEgY2xvY2sgY29uc2Vuc3VzPyBJZiBib3RoIGNsb2NrcyBhZ3JlZWQsIGNvbW11dGVycyB3b3VsZG5cdTIwMTl0IGJlIHN0cmFuZGVkIVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiQ29uc2Vuc3VzXCIgbWVhbnMgYWdyZWVtZW50XHUyMDE0dGhlIGV4YWN0IG9wcG9zaXRlIG9mIGEgbWlzbWF0Y2ggKFwiZGlzY3JlcGFuY3lcIikuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtMl8yJyxcbiAgICAgICAgY29kZTogJ05WLUNHLTIwNycsXG4gICAgICAgIHRpbWVzdGFtcDogJzExOjIwIEFNJyxcbiAgICAgICAgc2VuZGVySWQ6ICdtb3JhbGVzJyxcbiAgICAgICAgcmVjaXBpZW50SWQ6ICdva2Fmb3InLFxuICAgICAgICBzdWJqZWN0OiAnUHJvb2YgbmVlZGVkOiBBcmUgc2h1dHRsZSBidXNlcyBhY3R1YWxseSBjbGVhcmluZyBwbGF0Zm9ybXM/JyxcbiAgICAgICAgdXJnZW5jeTogJ1BSSU9SSVRZJyxcbiAgICAgICAgaW5jb21pbmdCcmllZmluZzogW1xuICAgICAgICAgICdNeSByZXBvcnRlcnMgc2VlIGV4cHJlc3Mgc2h1dHRsZSBidXNlcyByb2xsaW5nIHBhc3QgQ2VudHJhbCBTdGF0aW9uLCBhbmQgeW91ciBvZmZpY2Ugc2F5cyB3YWl0IHRpbWVzIGRyb3BwZWQgYnkgaGFsZlx1MjAxNGJ1dCBJIGNhbm5vdCBwcmludCB0aGF0IGNsYWltIHdpdGhvdXQgaGFyZCBib2FyZGluZyBjb3VudHMuJyxcbiAgICAgICAgICAnUmVwbHkgdG8gRWRpdG9yIE1vcmFsZXM6IG9mZmVyIHRoZSBsaXZlIHR1cm5zdGlsZSBsb2dzIHRvIGJhY2sgdXAgeW91ciBjbGFpbSB3aXRoIHByb29mLCBhbmQgbm90ZSBob3cgdGhlIHNodXR0bGVzIGVhc2UgcGVhay1ob3VyIHBsYXRmb3JtIGNyb3dkaW5nLicsXG4gICAgICAgIF0sXG4gICAgICAgIGRyYWZ0VGVtcGxhdGU6XG4gICAgICAgICAgJ0VkaXRvciBNb3JhbGVzIFx1MjAxNCBXZSBoYXZlIGF0dGFjaGVkIGhvdXJseSB0dXJuc3RpbGUgbG9ncyB0byB7e3Nsb3QwfX0gb3VyIHJlcG9ydCB0aGF0IGF2ZXJhZ2Ugd2FpdHMgZmVsbCBieSA0OCUuIFR3ZW50eSBleHRyYSBleHByZXNzIHNodXR0bGVzIHdpbGwgc3RheSBhY3RpdmUgdGhyb3VnaCBldmVuaW5nIHJ1c2ggdG8ge3tzbG90MX19IHBsYXRmb3JtIGNyb3dkaW5nLicsXG4gICAgICAgIHNsb3RzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MCcsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnc3Vic3RhbnRpYXRlJyxcbiAgICAgICAgICAgIGNvbnRleHRIaW50OiAnVmVyYjogYmFjayB1cCBhIGNsYWltIHVzaW5nIGNvbmNyZXRlIGV2aWRlbmNlIG9yIHJlY29yZHMnLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MScsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnYWxsZXZpYXRlJyxcbiAgICAgICAgICAgIGNvbnRleHRIaW50OiAnVmVyYjogZWFzZSBvciByZWxpZXZlIGhlYXZ5IGNyb3dkaW5nIG9yIHByZXNzdXJlJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICB3b3JkQmFua0lkczogWydzdWJzdGFudGlhdGUnLCAnYWxsZXZpYXRlJywgJ2VzY2FsYXRlJywgJ2FtYmlndW91cycsICdjYXRhbHlzdCddLFxuICAgICAgICBzdWNjZXNzSGVhZGxpbmU6ICdHYXpldHRlIFZlcmlmaWVzIFR1cm5zdGlsZSBMb2dzIFx1MjAxNCBDb21tdXRlcnMgSW5mb3JtZWQnLFxuICAgICAgICBzdWNjZXNzUmVwbHk6XG4gICAgICAgICAgJ0VkaXRvciBNb3JhbGVzOiBcIlNvbGlkIG51bWJlcnNcdTIwMTR0aG9zZSB0dXJuc3RpbGUgbG9ncyBzdWJzdGFudGlhdGUgeW91ciA0OCUgZHJvcCBjbGVhbmx5LiBXZSBhcmUgcHVibGlzaGluZyB0aGUgZXhwcmVzcyBzaHV0dGxlIG1hcCBzbyByaWRlcnMga25vdyBob3cgdGhlIGV4dHJhIGJ1c2VzIGFsbGV2aWF0ZSB0aGUgcnVzaC5cIicsXG4gICAgICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICAgICAnSW4gam91cm5hbGlzbSBhbmQgY2l2aWMgcG9saWN5LCBcInN1YnN0YW50aWF0ZVwiIHByb3ZlcyBjbGFpbXMgd2l0aCBkYXRhIHdoaWxlIFwiYWxsZXZpYXRlXCIgZGVzY3JpYmVzIGVhc2luZyBpbW1lZGlhdGUgc3RyYWluLicsXG4gICAgICAgIG1pc3VuZGVyc3RhbmRpbmdzOiB7XG4gICAgICAgICAgJ3Nsb3QwOmVzY2FsYXRlJzoge1xuICAgICAgICAgICAgcmVwbHlIZWFkbGluZTogJ01vcmFsZXMgUmFpc2VzIGFuIEV5ZWJyb3cgYXQgWW91ciBUb25lJyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ0VkaXRvciBNb3JhbGVzOiBcIllvdSBzZW50IHR1cm5zdGlsZSBsb2dzIHRvIGVzY2FsYXRlIHlvdXIgcmVwb3J0PyBBcmUgd2Ugc3RhcnRpbmcgYSBmZXVkLCBvciBhcmUgeW91IHRyeWluZyB0byBwcm92ZSB5b3VyIG51bWJlcnMgd2l0aCBoYXJkIGV2aWRlbmNlP1wiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiRXNjYWxhdGVcIiBtZWFucyB0byBpbnRlbnNpZnkgYSBjb25mbGljdCBvciBhbGFybS4gVG8gcHJvdmUgYSBjbGFpbSB3aXRoIHJlY29yZHMsIHVzZSBcInN1YnN0YW50aWF0ZS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDE6ZXNjYWxhdGUnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnU2h1dHRsZSBEcml2ZXJzIFRvbGQgdG8gQ3Jvd2QgdGhlIFBsYXRmb3JtPyEnLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnQ29tbWlzc2lvbmVyIE9rYWZvcjogXCJXaG9hLCBGZWxsb3chIFdlIGRlZmluaXRlbHkgZG8gTk9UIHdhbnQgZXh0cmEgc2h1dHRsZXMgdG8gZXNjYWxhdGUgcGxhdGZvcm0gY3Jvd2RpbmdcdTIwMTR3ZSBhcmUgdHJ5aW5nIHRvIHJlbGlldmUgaXQhXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnXCJFc2NhbGF0ZVwiIG1lYW5zIHRvIG1ha2Ugc29tZXRoaW5nIGdyb3cgd29yc2UuIFRvIGVhc2UgY3Jvd2Rpbmcgb3IgcHJlc3N1cmUsIHVzZSBcImFsbGV2aWF0ZS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDA6YWxsZXZpYXRlJzoge1xuICAgICAgICAgICAgcmVwbHlIZWFkbGluZTogJ0xvZ3MgQ2Fubm90IENvbWZvcnQgYSBSZXBvcnQnLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnRWRpdG9yIE1vcmFsZXM6IFwiQWxsZXZpYXRlIG91ciByZXBvcnQ/IE15IG5ld3Nyb29tIGRvZXNuXHUyMDE5dCBuZWVkIHNvb3RoaW5nXHUyMDE0d2UgbmVlZCBjb25jcmV0ZSBwcm9vZiBiYWNraW5nIHVwIHlvdXIgNDglIHN0YXRpc3RpYyFcIicsXG4gICAgICAgICAgICB2b2NhYkluc2lnaHQ6XG4gICAgICAgICAgICAgICdcIkFsbGV2aWF0ZVwiIG1lYW5zIHRvIGVhc2UgY3Jvd2Rpbmcgb3IgYnVyZGVuOyBcInN1YnN0YW50aWF0ZVwiIG1lYW5zIHRvIHByb3ZlIGEgY2xhaW0gd2l0aCBldmlkZW5jZS4nLFxuICAgICAgICAgIH0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ20yXzMnLFxuICAgICAgICBjb2RlOiAnTlYtVEEtMjE1JyxcbiAgICAgICAgdGltZXN0YW1wOiAnMDM6MTAgUE0nLFxuICAgICAgICBzZW5kZXJJZDogJ29rYWZvcicsXG4gICAgICAgIHJlY2lwaWVudElkOiAnbW9yYWxlcycsXG4gICAgICAgIHN1YmplY3Q6ICdDb3JyaWRvciBNb2Rlcm5pemF0aW9uIENvbXBhY3QgXHUyMDE0IEJ1ZGdldCAmIFdlYXRoZXItUHJvb2ZpbmcnLFxuICAgICAgICB1cmdlbmN5OiAnQ1JJVElDQUwnLFxuICAgICAgICBpbmNvbWluZ0JyaWVmaW5nOiBbXG4gICAgICAgICAgJ1RoZSBCdWRnZXQgQ29tbWl0dGVlIHdpbGwgZnVuZCBiYWNrdXAgcmVsYXlzIGFsb25nIHRoZSBlbnRpcmUgcml2ZXJmcm9udCB2aWFkdWN0LCBwcm92aWRlZCB3ZSBzaG93IHRoZSBwbGFuIGlzIHJlYWxpc3RpYyBmb3IgdGhpcyBxdWFydGVyXHUyMDE5cyBidWRnZXQgYW5kIGtlZXBzIHRyYWlucyByZWNvdmVyaW5nIGZhc3QgZnJvbSBmdXR1cmUgc3Rvcm1zLicsXG4gICAgICAgICAgJ0RyYWZ0IHRoZSBjb21wYWN0IHN1bW1hcnkgZm9yIGJvdGggVHJhbnNpdCBBdXRob3JpdHkgYW5kIHRoZSBHYXpldHRlIGVkaXRvcmlhbCBib2FyZC4nLFxuICAgICAgICBdLFxuICAgICAgICBkcmFmdFRlbXBsYXRlOlxuICAgICAgICAgICdDb3JyaWRvciBDb21wYWN0IFx1MjAxNCBJbnN0YWxsaW5nIGR1YWwtcGF0aCBzaWduYWwgcmVsYXlzIHdpbGwgbWFrZSB0aGUgUml2ZXJmcm9udCBSYWlsIGxpbmUgZmFyIG1vcmUge3tzbG90MH19IGR1cmluZyBjb2FzdGFsIHN0b3Jtcy4gQmVjYXVzZSB3ZSBjYW4gcmV1c2UgZXhpc3RpbmcgYnJpZGdlIGNvbmR1aXRzLCB0aGUgdXBncmFkZSBpcyBmdWxseSB7e3Nsb3QxfX0gd2l0aGluIHRoaXMgcXVhcnRlclx1MjAxOXMgYnVkZ2V0LicsXG4gICAgICAgIHNsb3RzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MCcsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAncmVzaWxpZW50JyxcbiAgICAgICAgICAgIGNvbnRleHRIaW50OiAnQWRqZWN0aXZlOiBhYmxlIHRvIHdpdGhzdGFuZCBkaXNydXB0aW9uIGFuZCByZWNvdmVyIHF1aWNrbHknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MScsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnZmVhc2libGUnLFxuICAgICAgICAgICAgY29udGV4dEhpbnQ6ICdBZGplY3RpdmU6IHByYWN0aWNhbCBhbmQgYWNoaWV2YWJsZSB3aXRoIGF2YWlsYWJsZSBidWRnZXQgYW5kIHRpbWUnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHdvcmRCYW5rSWRzOiBbJ3Jlc2lsaWVudCcsICdmZWFzaWJsZScsICdkaXNjcmVwYW5jeScsICdwcmVsaW1pbmFyeScsICdhbGxldmlhdGUnXSxcbiAgICAgICAgc3VjY2Vzc0hlYWRsaW5lOiAnTW9kZXJuaXphdGlvbiBDb21wYWN0IFJhdGlmaWVkIFx1MjAxNCBFeHByZXNzIExvb3AgRnVuZGVkIScsXG4gICAgICAgIHN1Y2Nlc3NSZXBseTpcbiAgICAgICAgICAnQ29tbWlzc2lvbmVyIE9rYWZvcjogXCJCcmlsbGlhbnQgZHJhZnRpbmchIFRoZSBHYXpldHRlIGVuZG9yc2VkIHRoZSBwbGFuLCBCdWRnZXQgc2lnbmVkIG9mZiBvbiBpdHMgZmVhc2libGUgdGltZWxpbmUsIGFuZCBvdXIgcmVzaWxpZW50IG5ldyBBZGFwdGl2ZSBTaWduYWwgTG9vcCBnb2VzIGxpdmUgdG9uaWdodCFcIicsXG4gICAgICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICAgICAnXCJSZXNpbGllbnRcIiBjYXB0dXJlcyBsb25nLXRlcm0gc3RyZW5ndGggdW5kZXIgc3RyZXNzLCB3aGlsZSBcImZlYXNpYmxlXCIgYXNzdXJlcyBzdGFrZWhvbGRlcnMgYSBwbGFuIGNhbiBhY3R1YWxseSBiZSBidWlsdC4nLFxuICAgICAgICBtaXN1bmRlcnN0YW5kaW5nczoge1xuICAgICAgICAgICdzbG90MDpwcmVsaW1pbmFyeSc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdFZGl0b3JpYWwgQm9hcmQgUXVlc3Rpb25zIEhhbGYtRmluaXNoZWQgUmFpbCcsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdFZGl0b3IgTW9yYWxlczogXCJNYWtpbmcgdGhlIHJhaWwgbGluZSBmYXIgbW9yZSBwcmVsaW1pbmFyeSBkdXJpbmcgc3Rvcm1zPyBUaGF0IG1ha2VzIGl0IHNvdW5kIHVuZmluaXNoZWQgcmF0aGVyIHRoYW4gdG91Z2ggYW5kIHN0b3JtLXJlYWR5IVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiUHJlbGltaW5hcnlcIiBtZWFucyBlYXJseS9pbml0aWFsLiBJbmZyYXN0cnVjdHVyZSBidWlsdCB0byBlbmR1cmUgYW5kIGJvdW5jZSBiYWNrIGZyb20gc3Rvcm1zIGlzIFwicmVzaWxpZW50LlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MTpwcmVsaW1pbmFyeSc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdCdWRnZXQgQ29tbWl0dGVlIERlbGF5cyBWb3RlIFVudGlsIE5leHQgWWVhcicsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdDb21taXNzaW9uZXIgT2thZm9yOiBcIkNhbGxpbmcgdGhlIHVwZ3JhZGUgcHJlbGltaW5hcnkgd2l0aGluIHRoaXMgcXVhcnRlclx1MjAxOXMgYnVkZ2V0IG1hZGUgdGhlIGNvbW1pdHRlZSB0aGluayB3ZSBhcmVuXHUyMDE5dCByZWFkeSB0byBidWlsZCB5ZXQhXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnXCJQcmVsaW1pbmFyeVwiIHN1Z2dlc3RzIGFuIGVhcmx5IGRyYWZ0LiBUbyBzaG93IGEgcGxhbiBpcyBwcmFjdGljYWwgYW5kIGRvYWJsZSByaWdodCBub3csIHVzZSBcImZlYXNpYmxlLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MTpkaXNjcmVwYW5jeSc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdBdWRpdG9ycyBTd2FybSB0aGUgVHJhbnNpdCBCdWRnZXQnLFxuICAgICAgICAgICAgcmVwbHlCb2R5OlxuICAgICAgICAgICAgICAnQ29tbWlzc2lvbmVyIE9rYWZvcjogXCJXYWl0XHUyMDE0c2F5aW5nIHRoZSB1cGdyYWRlIGlzIGZ1bGx5IGRpc2NyZXBhbmN5IGluIHRoZSBidWRnZXQganVzdCB0cmlnZ2VyZWQgYSBzdXJwcmlzZSBhdWRpdCEgV2UgbWVhbnQgcHJhY3RpY2FsIGFuZCBhY2hpZXZhYmxlIVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiRGlzY3JlcGFuY3lcIiBpcyBhIG5vdW4gbWVhbmluZyBhIG1pc21hdGNoLiBUaGUgYWRqZWN0aXZlIGZvciBwcmFjdGljYWwgYW5kIGFjaGlldmFibGUgaXMgXCJmZWFzaWJsZS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2gzX2NvYXN0YWwnLFxuICAgIG51bWJlcjogMyxcbiAgICB0aXRsZTogJ1RoZSBDb2FzdGFsIFN1cmdlJyxcbiAgICBzdWJ0aXRsZTogJ0hhcmJvciBUcmVhdHkgJiBFbWVyZ2VuY3kgRGlzcGF0Y2gnLFxuICAgIGRlcGFydG1lbnRzOiBcIkVtZXJnZW5jeSBPcGVyYXRpb25zICsgTWF5b3IncyBPZmZpY2VcIixcbiAgICBmb2N1c1dvcmRzOiBbJ2FuYWx5emUnLCAnY29ycm9ib3JhdGUnLCAnYW1iaWd1b3VzJywgJ21pdGlnYXRlJywgJ2NhdGFseXN0JywgJ3Jlc2lsaWVudCddLFxuICAgIGxlYWRDaGFyYWN0ZXJJZDogJ25vdmFrJyxcbiAgICBwYXJ0bmVyQ2hhcmFjdGVySWQ6ICdjYXN0aWxsbycsXG4gICAgYnJpZWZpbmdTdW1tYXJ5OlxuICAgICAgJ0FuIGF1dHVtbiBraW5nIHRpZGUgaXMgc3VyZ2luZyB0b3dhcmQgTmV3IFZlcmlkaWEgSGFyYm9yLiBTeW50aGVzaXplIGV2ZXJ5IFRpZXItMiBtYXN0ZXJ5IHdvcmQgdG8gY29vcmRpbmF0ZSBDaGllZiBOb3ZhayBhbmQgTWF5b3IgQ2FzdGlsbG8gaW4gYSBoaWdoLXN0YWtlcyBjb2FzdGFsIHRyZWF0eS4nLFxuICAgIHVwZ3JhZGU6IHtcbiAgICAgIGlkOiAndXBnX3N1cmdlX2dhdGUnLFxuICAgICAgbmFtZTogJ0hhcmJvciBTdXJnZSBHYXRlICYgRWFybHktV2FybmluZyBCZWFjb24nLFxuICAgICAgZGVwYXJ0bWVudFRhZzogJ0VNRVJHRU5DWSAmIE1BWU9SJyxcbiAgICAgIGRlc2NyaXB0aW9uOiAnQXV0b21hdGVkIHRpZGFsIGdhdGVzIGFuZCBzeW5jaHJvbml6ZWQgbGlnaHRob3VzZSBiZWFjb25zIHNoaWVsZCBOZXcgVmVyaWRpYVx1MjAxOXMgd2F0ZXJmcm9udC4nLFxuICAgICAgbWFwWDogMC44OCxcbiAgICAgIG1hcFk6IDAuNDUsXG4gICAgfSxcbiAgICBtZW1vczogW1xuICAgICAge1xuICAgICAgICBpZDogJ20zXzEnLFxuICAgICAgICBjb2RlOiAnTlYtRU8tMzAyJyxcbiAgICAgICAgdGltZXN0YW1wOiAnMDU6MTUgUE0nLFxuICAgICAgICBzZW5kZXJJZDogJ25vdmFrJyxcbiAgICAgICAgcmVjaXBpZW50SWQ6ICdjYXN0aWxsbycsXG4gICAgICAgIHN1YmplY3Q6ICdPdXRlciBidW95IHNwaWtlIFx1MjAxNCB2ZXJpZnkgYmVmb3JlIHNlYWxpbmcgaGFyYm9yIGdhdGVzJyxcbiAgICAgICAgdXJnZW5jeTogJ1VSR0VOVCcsXG4gICAgICAgIGluY29taW5nQnJpZWZpbmc6IFtcbiAgICAgICAgICAnTWF5b3IgQ2FzdGlsbG8gbmVlZHMgYSByYXBpZCBzdGF0dXMgYnJpZWYgYmVmb3JlIGFjdGl2YXRpbmcgZW1lcmdlbmN5IHBvd2Vycy4gT3V0ZXIgQnVveSA3IHJlY29yZGVkIGEgdHdvLW1ldGVyIHN3ZWxsLCBhbmQgb3VyIG1ldGVvcm9sb2dpc3RzIGFyZSBzdHVkeWluZyB0aGUgd2F2ZSBtb2RlbHMgcmlnaHQgbm93LicsXG4gICAgICAgICAgJ0RyYWZ0IENoaWVmIE5vdmFrXHUyMDE5cyBkaXNwYXRjaDogZXhwbGFpbiB0aGF0IEVtZXJnZW5jeSBPcHMgd2lsbCBleGFtaW5lIHRoZSB3YXZlIG1vZGVscyBjbG9zZWx5IGFuZCBjb25maXJtIHRoZSBidW95IHNwaWtlIHdpdGggaW5kZXBlbmRlbnQgbGlnaHRob3VzZSByYWRhci4nLFxuICAgICAgICBdLFxuICAgICAgICBkcmFmdFRlbXBsYXRlOlxuICAgICAgICAgICdNYXlvciBDYXN0aWxsbyBcdTIwMTQgRW1lcmdlbmN5IE9wZXJhdGlvbnMgd2lsbCB7e3Nsb3QwfX0gdGhlIGluY29taW5nIHN0b3JtLXN1cmdlIHdhdmUgbW9kZWxzIG92ZXIgdGhlIG5leHQgdHdlbnR5IG1pbnV0ZXMuIFNpbXVsdGFuZW91c2x5LCBvdXIgaGFyYm9yIHN0YXRpb24gaXMgY2hlY2tpbmcgY29hc3RhbCByYWRhciB0byB7e3Nsb3QxfX0gQnVveSA3XHUyMDE5cyB0d28tbWV0ZXIgcmVhZGluZy4nLFxuICAgICAgICBzbG90czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2xvdDAnLFxuICAgICAgICAgICAgY29ycmVjdFdvcmRJZDogJ2FuYWx5emUnLFxuICAgICAgICAgICAgY29udGV4dEhpbnQ6ICdWZXJiOiBleGFtaW5lIHRoZSBzdG9ybS1zdXJnZSBtb2RlbHMgc3lzdGVtYXRpY2FsbHknLFxuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MScsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnY29ycm9ib3JhdGUnLFxuICAgICAgICAgICAgY29udGV4dEhpbnQ6ICdWZXJiOiBjb25maXJtIEJ1b3kgN1x1MjAxOXMgcmVhZGluZyB3aXRoIGluZGVwZW5kZW50IHJhZGFyJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICB3b3JkQmFua0lkczogWydhbmFseXplJywgJ2NvcnJvYm9yYXRlJywgJ2FtYmlndW91cycsICdhbGxldmlhdGUnLCAnY2F0YWx5c3QnXSxcbiAgICAgICAgc3VjY2Vzc0hlYWRsaW5lOiAnRHVhbC1Tb3VyY2UgU3VyZ2UgV2FybmluZyBWZXJpZmllZCcsXG4gICAgICAgIHN1Y2Nlc3NSZXBseTpcbiAgICAgICAgICAnTWF5b3IgQ2FzdGlsbG86IFwiVGV4dC1ib29rIGludGVyYWdlbmN5IHByZWNpc2lvbiwgRmVsbG93LiBZb3VyIHRlYW0gYW5hbHl6ZWQgdGhlIG1vZGVscyBhbmQgY29ycm9ib3JhdGVkIEJ1b3kgNyB3aXRoIGxpZ2h0aG91c2UgcmFkYXJcdTIwMTR3ZSBoYXZlIHNvbGlkIGdyb3VuZHMgdG8gYWN0IGltbWVkaWF0ZWx5LlwiJyxcbiAgICAgICAgc3VjY2Vzc1Rha2Vhd2F5OlxuICAgICAgICAgICdDb21iaW5pbmcgXCJhbmFseXplXCIgKGRlZXAgaW5zcGVjdGlvbikgYW5kIFwiY29ycm9ib3JhdGVcIiAoaW5kZXBlbmRlbnQgdmVyaWZpY2F0aW9uKSBpcyB0aGUgZ29sZCBzdGFuZGFyZCBmb3IgZW1lcmdlbmN5IGRlY2lzaW9uLW1ha2luZy4nLFxuICAgICAgICBtaXN1bmRlcnN0YW5kaW5nczoge1xuICAgICAgICAgICdzbG90MDphbGxldmlhdGUnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnTWF5b3IgV29uZGVycyBIb3cgdG8gU29vdGhlIGEgV2F2ZSBNb2RlbCcsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdNYXlvciBDYXN0aWxsbzogXCJDaGllZiBOb3ZhayBpcyBnb2luZyB0byBhbGxldmlhdGUgdGhlIHdhdmUgbW9kZWxzPyBXZSBjYW5ub3QgY2FsbSBhIGNvbXB1dGVyIHNpbXVsYXRpb25cdTIwMTR3ZSBuZWVkIHRvIGV4YW1pbmUgaXQgY2FyZWZ1bGx5IVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiQWxsZXZpYXRlXCIgbWVhbnMgdG8gZWFzZSBwYWluIG9yIGNyb3dkaW5nLiBTdHVkeWluZyBjb21wbGV4IG1vZGVscyBpbiBkZXRhaWwgaXMgXCJhbmFseXplLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MTphbWJpZ3VvdXMnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnUmFkYXIgQ3JldyBUb2xkIHRvIE1ha2UgUmVhZGluZ3MgVW5jbGVhcicsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdDaGllZiBOb3ZhazogXCJDaGVja2luZyByYWRhciB0byBhbWJpZ3VvdXMgQnVveSA3XHUyMDE5cyByZWFkaW5nPyBOb3Qgb25seSBpcyB0aGF0IGFuIGFkamVjdGl2ZSwgd2UgbmVlZCB0aGUgZXhhY3Qgb3Bwb3NpdGVcdTIwMTRpbmRlcGVuZGVudCBjb25maXJtYXRpb24hXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnWW91IG5lZWQgYSB2ZXJiIG1lYW5pbmcgdG8gY29uZmlybSB3aXRoIGEgc2Vjb25kIGluZGVwZW5kZW50IHNvdXJjZTogXCJjb3Jyb2JvcmF0ZS5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDE6YWxsZXZpYXRlJzoge1xuICAgICAgICAgICAgcmVwbHlIZWFkbGluZTogJ1JhZGFyIENhbm5vdCBMb3dlciB0aGUgVGlkZScsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdDaGllZiBOb3ZhazogXCJJZiByYWRhciBjb3VsZCBhbGxldmlhdGUgYSB0d28tbWV0ZXIgdGlkZSwgbXkgam9iIHdvdWxkIGJlIGVhc3khIFdlIGFyZSB1c2luZyByYWRhciB0byBjb25maXJtIEJ1b3kgN1x1MjAxOXMgbWVhc3VyZW1lbnQuXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnUmFkYXIgdmVyaWZpZXMgZGF0YVx1MjAxNGl0IFwiY29ycm9ib3JhdGVzXCIgdGhlIGJ1b3kgcmVhZGluZyByYXRoZXIgdGhhbiByZWxpZXZpbmcgaXQuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtM18yJyxcbiAgICAgICAgY29kZTogJ05WLU1PLTMwOScsXG4gICAgICAgIHRpbWVzdGFtcDogJzA2OjA1IFBNJyxcbiAgICAgICAgc2VuZGVySWQ6ICdjYXN0aWxsbycsXG4gICAgICAgIHJlY2lwaWVudElkOiAnbm92YWsnLFxuICAgICAgICBzdWJqZWN0OiAnRG9ja3NpZGUgZXZhY3VhdGlvbiBsZWFmbGV0IFx1MjAxNCB3b3JkaW5nIHJpc2shJyxcbiAgICAgICAgdXJnZW5jeTogJ0NSSVRJQ0FMJyxcbiAgICAgICAgaW5jb21pbmdCcmllZmluZzogW1xuICAgICAgICAgICdUaGUgZmlyc3QgZHJhZnQgb2YgdGhlIGRvY2tzaWRlIGFsZXJ0IHNheXMgXCJtb3ZlIGlubGFuZCBwYXN0IHRoZSBvbGQgYnJpZGdlXCJcdTIwMTRidXQgdGhlcmUgYXJlIFRXTyBicmlkZ2VzIG9uIHRoZSByaXZlcmZyb250ISBSZXNpZGVudHMgY291bGQgd2FsayBzdHJhaWdodCBpbnRvIGxvdy1seWluZyBmbG9vZCBzdHJlZXRzLicsXG4gICAgICAgICAgJ1NlbmQgYW4gdXJnZW50IHJldmlzaW9uIGRpcmVjdGl2ZSB0byBDaGllZiBOb3ZhazogZmxhZyB0aGUgY29uZnVzaW5nIHdvcmRpbmcgYW5kIGV4cGxhaW4gdGhhdCByYXBpZCBmbG9vZC13YWxsIGRlcGxveW1lbnQgd2lsbCBsZXNzZW4gZGFtYWdlIGFsb25nIHRoZSBsb3dlciBwaWVyLicsXG4gICAgICAgIF0sXG4gICAgICAgIGRyYWZ0VGVtcGxhdGU6XG4gICAgICAgICAgJ0NoaWVmIE5vdmFrIFx1MjAxNCBQbGVhc2UgcmV3cml0ZSB0aGUgZG9ja3NpZGUgbGVhZmxldCBpbW1lZGlhdGVseTsgXCJwYXN0IHRoZSBvbGQgYnJpZGdlXCIgaXMgZGFuZ2Vyb3VzbHkge3tzbG90MH19IGJlY2F1c2UgcmVzaWRlbnRzIG1heSBwaWNrIHRoZSB3cm9uZyBjcm9zc2luZy4gTWVhbndoaWxlLCBkZXBsb3kgcG9ydGFibGUgZmxvb2Qgd2FsbHMgdG8ge3tzbG90MX19IHdhdGVyIGRhbWFnZSBhbG9uZyBMb3dlciBQaWVyLicsXG4gICAgICAgIHNsb3RzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgaWQ6ICdzbG90MCcsXG4gICAgICAgICAgICBjb3JyZWN0V29yZElkOiAnYW1iaWd1b3VzJyxcbiAgICAgICAgICAgIGNvbnRleHRIaW50OiAnQWRqZWN0aXZlOiB1bmNsZWFyIHdvcmRpbmcgb3BlbiB0byB0d28gZGFuZ2Vyb3VzIG1lYW5pbmdzJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2xvdDEnLFxuICAgICAgICAgICAgY29ycmVjdFdvcmRJZDogJ21pdGlnYXRlJyxcbiAgICAgICAgICAgIGNvbnRleHRIaW50OiAnVmVyYjogcmVkdWNlIHRoZSBzZXZlcml0eSBvZiBmbG9vZCBkYW1hZ2UnLFxuICAgICAgICAgIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHdvcmRCYW5rSWRzOiBbJ2FtYmlndW91cycsICdtaXRpZ2F0ZScsICdyZXNpbGllbnQnLCAnZGlzY3JlcGFuY3knLCAnc3Vic3RhbnRpYXRlJ10sXG4gICAgICAgIHN1Y2Nlc3NIZWFkbGluZTogJ0NsZWFyIFN0cmVldCBCb3VuZGFyaWVzIElzc3VlZCBcdTIwMTQgRmxvb2QgV2FsbHMgTG9ja2VkIEluJyxcbiAgICAgICAgc3VjY2Vzc1JlcGx5OlxuICAgICAgICAgICdDaGllZiBOb3ZhazogXCJDYXVnaHQganVzdCBpbiB0aW1lISBSZW1vdmluZyB0aGF0IGFtYmlndW91cyBicmlkZ2UgcGhyYXNlIHNlbnQgZXZlcnkgZG9ja3NpZGUgYmxvY2sgdG8gaGlnaCBncm91bmQsIGFuZCBvdXIgZmxvb2Qgd2FsbHMgYXJlIGFscmVhZHkgbWl0aWdhdGluZyB0aGUgY3Jlc3QgYXQgTG93ZXIgUGllci5cIicsXG4gICAgICAgIHN1Y2Nlc3NUYWtlYXdheTpcbiAgICAgICAgICAnU3BvdHRpbmcgXCJhbWJpZ3VvdXNcIiBwaHJhc2luZyBpbiBlbWVyZ2VuY2llcyBzYXZlcyBsaXZlcywgd2hpbGUgXCJtaXRpZ2F0ZVwiIGRpcmVjdHMgY3Jld3MgdG8gcmVkdWNlIHBoeXNpY2FsIGhhcm0uJyxcbiAgICAgICAgbWlzdW5kZXJzdGFuZGluZ3M6IHtcbiAgICAgICAgICAnc2xvdDA6cmVzaWxpZW50Jzoge1xuICAgICAgICAgICAgcmVwbHlIZWFkbGluZTogJ0NvbmZ1c2luZyBMZWFmbGV0IEdvZXMgdG8gUHJpbnQgQW55d2F5JyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ0NoaWVmIE5vdmFrOiBcIkNhbGxpbmcgdGhlIGJyaWRnZSBwaHJhc2UgZGFuZ2Vyb3VzbHkgcmVzaWxpZW50IG1hZGUgdGhlIHByaW50IGRlc2sgdGhpbmsgaXQgd2FzIHN0dXJkeSB3b3JkaW5nXHUyMDE0d2UgbmVlZCB0byB0ZWxsIHRoZW0gaXRcdTIwMTlzIHVuY2xlYXIhXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnXCJSZXNpbGllbnRcIiBtZWFucyBzdHJvbmcgYW5kIHF1aWNrIHRvIHJlY292ZXIuIFdvcmRpbmcgd2l0aCB0d28gY29uZnVzaW5nIG1lYW5pbmdzIGlzIFwiYW1iaWd1b3VzLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MTpzdWJzdGFudGlhdGUnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnRW5naW5lZXJzIE1lYXN1cmluZyBGbG9vZCBXYXRlciBJbnN0ZWFkIG9mIEJsb2NraW5nIEl0JyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ0NoaWVmIE5vdmFrOiBcIkRlcGxveSBwb3J0YWJsZSBmbG9vZCB3YWxscyB0byBzdWJzdGFudGlhdGUgd2F0ZXIgZGFtYWdlPyBXZSBkb25cdTIwMTl0IHdhbnQgdG8gcHJvdmUgZGFtYWdlIGhhcHBlbmVkXHUyMDE0d2Ugd2FudCB0byBsZXNzZW4gaXQhXCInLFxuICAgICAgICAgICAgdm9jYWJJbnNpZ2h0OlxuICAgICAgICAgICAgICAnXCJTdWJzdGFudGlhdGVcIiBtZWFucyB0byBwcm92ZSBhIGNsYWltLiBUbyByZWR1Y2UgaGFybSBvciBkYW1hZ2UsIHVzZSBcIm1pdGlnYXRlLlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MDpkaXNjcmVwYW5jeSc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdBZGplY3RpdmUgTmVlZGVkIGZvciBQaHJhc2UgV2FybmluZycsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdDaGllZiBOb3ZhazogXCJEYW5nZXJvdXNseSBkaXNjcmVwYW5jeT8gVGhhdCBpcyBhIG5vdW5cdTIwMTR0ZWxsIG15IHByaW50IHRlYW0gdGhlIHBocmFzaW5nIGlzIHVuY2xlYXIgd2l0aCB0aGUgZXhhY3QgYWRqZWN0aXZlIVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ0FmdGVyIFwiZGFuZ2Vyb3VzbHksXCIgeW91IG5lZWQgdGhlIGFkamVjdGl2ZSBcImFtYmlndW91c1wiICh1bmNsZWFyIC8gb3BlbiB0byBtdWx0aXBsZSBtZWFuaW5ncykuJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdtM18zJyxcbiAgICAgICAgY29kZTogJ05WLVRSLTMyMCcsXG4gICAgICAgIHRpbWVzdGFtcDogJzA4OjQwIFBNJyxcbiAgICAgICAgc2VuZGVySWQ6ICdjYXN0aWxsbycsXG4gICAgICAgIHJlY2lwaWVudElkOiAnbm92YWsnLFxuICAgICAgICBzdWJqZWN0OiAnRmluYWwgU2lnbmluZzogVGhlIE5ldyBWZXJpZGlhIEhhcmJvciBSZXNpbGllbmNlIFRyZWF0eScsXG4gICAgICAgIHVyZ2VuY3k6ICdDUklUSUNBTCcsXG4gICAgICAgIGluY29taW5nQnJpZWZpbmc6IFtcbiAgICAgICAgICAnVGhlIHN1cmdlIHBlYWtlZCBjbGVhbmx5IGFnYWluc3QgdGhlIGZsb29kIHdhbGxzIHdpdGggemVybyBpbmp1cmllcy4gQWxsIHNpeCBkZXBhcnRtZW50IGhlYWRzIGFyZSBnYXRoZXJlZCBhdCB0aGUgdHJlYXR5IHRhYmxlIHRvIHR1cm4gdG9uaWdodFx1MjAxOXMgY2xvc2UgY2FsbCBpbnRvIHBlcm1hbmVudCBjb2FzdGFsIHByb3RlY3Rpb24uJyxcbiAgICAgICAgICAnRHJhZnQgdGhlIG9wZW5pbmcgY2xhdXNlIG9mIHRoZSBIYXJib3IgVHJlYXR5OiBmcmFtZSB0b25pZ2h0XHUyMDE5cyBzdG9ybSBhcyB0aGUgc3BhcmsgZm9yIGxhc3RpbmcgY2l0eXdpZGUgdW5pdHksIGFuZCBkZWRpY2F0ZSBOZXcgVmVyaWRpYSB0byBidWlsZGluZyBpbmZyYXN0cnVjdHVyZSBzdHJvbmcgZW5vdWdoIHRvIHJlYm91bmQgZnJvbSBmdXR1cmUgc3Rvcm1zLicsXG4gICAgICAgIF0sXG4gICAgICAgIGRyYWZ0VGVtcGxhdGU6XG4gICAgICAgICAgJ0hhcmJvciBSZXNpbGllbmNlIFRyZWF0eSBcdTIwMTQgTGV0IHRvbmlnaHRcdTIwMTlzIGNvYXN0YWwgc3VyZ2Ugc2VydmUgYXMgdGhlIHt7c2xvdDB9fSBmb3IgcGVybWFuZW50IGNvb3BlcmF0aW9uIGFjcm9zcyBldmVyeSBjaXR5IGRlcGFydG1lbnQuIFRvZ2V0aGVyLCB3ZSBjb21taXQgdG8gYSBtb3JlIHt7c2xvdDF9fSBOZXcgVmVyaWRpYVx1MjAxNHJlYWR5IHRvIHdpdGhzdGFuZCBhbmQgcmVjb3ZlciBmcm9tIGFueSBzdG9ybSBhaGVhZC4nLFxuICAgICAgICBzbG90czogW1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2xvdDAnLFxuICAgICAgICAgICAgY29ycmVjdFdvcmRJZDogJ2NhdGFseXN0JyxcbiAgICAgICAgICAgIGNvbnRleHRIaW50OiAnTm91bjogYSB0dXJuaW5nLXBvaW50IHNwYXJrIHRoYXQgZHJpdmVzIGxhc3RpbmcgcG9zaXRpdmUgY2hhbmdlJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIGlkOiAnc2xvdDEnLFxuICAgICAgICAgICAgY29ycmVjdFdvcmRJZDogJ3Jlc2lsaWVudCcsXG4gICAgICAgICAgICBjb250ZXh0SGludDogJ0FkamVjdGl2ZTogYWJsZSB0byB3aXRoc3RhbmQgc2hvY2sgYW5kIGJvdW5jZSBiYWNrIHN0cm9uZ2VyJyxcbiAgICAgICAgICB9LFxuICAgICAgICBdLFxuICAgICAgICB3b3JkQmFua0lkczogWydjYXRhbHlzdCcsICdyZXNpbGllbnQnLCAnYW1iaWd1b3VzJywgJ2VzY2FsYXRlJywgJ3ByZWxpbWluYXJ5J10sXG4gICAgICAgIHN1Y2Nlc3NIZWFkbGluZTogJ0hhcmJvciBSZXNpbGllbmNlIFRyZWF0eSBTaWduZWQgXHUyMDE0IE5ldyBWZXJpZGlhIFVwZ3JhZGVkIScsXG4gICAgICAgIHN1Y2Nlc3NSZXBseTpcbiAgICAgICAgICAnTWF5b3IgQ2FzdGlsbG8gJiBDaGllZiBOb3ZhazogXCJIaXN0b3J5IG1hZGUsIEZlbGxvdyEgRXZlcnkgZGVwYXJ0bWVudCBzaWduZWQgeW91ciB0cmVhdHkgd2l0aG91dCBhIHNpbmdsZSBlZGl0LiBUaGUgSGFyYm9yIFN1cmdlIEdhdGUgJiBFYXJseS1XYXJuaW5nIEJlYWNvbiBhcmUgb2ZmaWNpYWxseSBvbmxpbmVcdTIwMTROZXcgVmVyaWRpYSBzdGFuZHMgcmVhZHkhXCInLFxuICAgICAgICBzdWNjZXNzVGFrZWF3YXk6XG4gICAgICAgICAgJ1lvdSBtYXN0ZXJlZCBldmVyeSBjb3JlIFRpZXItMiBhY2FkZW1pYyB3b3JkIGluIGxpdmUgY2l2aWMgY29udGV4dFx1MjAxNHR1cm5pbmcgY2xlYXIgbGFuZ3VhZ2UgaW50byByZWFsLXdvcmxkIGRpcGxvbWFjeSBhbmQgcmVzaWxpZW5jZS4nLFxuICAgICAgICBtaXN1bmRlcnN0YW5kaW5nczoge1xuICAgICAgICAgICdzbG90MDplc2NhbGF0ZSc6IHtcbiAgICAgICAgICAgIHJlcGx5SGVhZGxpbmU6ICdUcmVhdHkgVGFibGUgR3JvYW5zIGF0IEdyYW1tYXIgU2xpcCcsXG4gICAgICAgICAgICByZXBseUJvZHk6XG4gICAgICAgICAgICAgICdNYXlvciBDYXN0aWxsbzogXCJTZXJ2ZSBhcyB0aGUgZXNjYWxhdGUgZm9yIGNvb3BlcmF0aW9uPyBXZSBuZWVkIGEgc3RpcnJpbmcgbm91biBmb3IgYW4gZXZlbnQgdGhhdCBzcGFya3MgbGFzdGluZyB0cmFuc2Zvcm1hdGlvbiFcIicsXG4gICAgICAgICAgICB2b2NhYkluc2lnaHQ6XG4gICAgICAgICAgICAgICdcIkVzY2FsYXRlXCIgaXMgYSB2ZXJiIG1lYW5pbmcgdG8gaW50ZW5zaWZ5LiBUaGUgbm91biBmb3IgYSBzcGFyayBvZiBsYXN0aW5nIGNoYW5nZSBpcyBcImNhdGFseXN0LlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICAgICdzbG90MTphbWJpZ3VvdXMnOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnRGVsZWdhdGVzIFJlZnVzZSB0byBTaWduIGEgVmFndWUgVHJlYXR5JyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ01heW9yIENhc3RpbGxvOiBcIkEgbW9yZSBhbWJpZ3VvdXMgTmV3IFZlcmlkaWE/IE5vYm9keSB3YW50cyBhIGNvbmZ1c2luZyBjaXR5XHUyMDE0b3VyIHRyZWF0eSBwcm9taXNlcyBhIGNpdHkgdGhhdCBib3VuY2VzIGJhY2sgc3Ryb25nIVwiJyxcbiAgICAgICAgICAgIHZvY2FiSW5zaWdodDpcbiAgICAgICAgICAgICAgJ1wiQW1iaWd1b3VzXCIgbWVhbnMgdW5jbGVhci4gQSBjaXR5IGJ1aWx0IHRvIHdpdGhzdGFuZCBhbmQgcmVjb3ZlciBmcm9tIHNob2NrcyBpcyBcInJlc2lsaWVudC5cIicsXG4gICAgICAgICAgfSxcbiAgICAgICAgICAnc2xvdDE6cHJlbGltaW5hcnknOiB7XG4gICAgICAgICAgICByZXBseUhlYWRsaW5lOiAnUGVybWFuZW50IFRyZWF0eSBTb3VuZHMgVGVtcG9yYXJ5JyxcbiAgICAgICAgICAgIHJlcGx5Qm9keTpcbiAgICAgICAgICAgICAgJ0NoaWVmIE5vdmFrOiBcIkNvbW1pdHRpbmcgdG8gYSBtb3JlIHByZWxpbWluYXJ5IE5ldyBWZXJpZGlhIHNvdW5kcyBsaWtlIHdlIGFyZSBzdGlsbCBpbiByb3VnaC1kcmFmdCBtb2RlISBHaXZlIHVzIHRoZSB3b3JkIGZvciBlbmR1cmluZyBzdHJlbmd0aC5cIicsXG4gICAgICAgICAgICB2b2NhYkluc2lnaHQ6XG4gICAgICAgICAgICAgICdcIlByZWxpbWluYXJ5XCIgbWVhbnMgZWFybHkvdGVudGF0aXZlLiBGb3IgbGFzdGluZyBzdHJlbmd0aCBhbmQgZmFzdCByZWNvdmVyeSwgdXNlIFwicmVzaWxpZW50LlwiJyxcbiAgICAgICAgICB9LFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBDSEFQVEVSUyB9IGZyb20gJy4vZGF0YS9jaGFwdGVycyc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTY3JlZW4gfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFBhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHJvdGF0aW9uOiBudW1iZXI7XG4gIHZSb3Q6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENhbnZhc0JhY2tkcm9wIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIGNpdHlJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgcHJpdmF0ZSBkZXNrSW1nID0gbmV3IEltYWdlKCk7XG4gIHByaXZhdGUgY2l0eVJlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgZGVza1JlYWR5ID0gZmFsc2U7XG4gIHByaXZhdGUgd2lkdGggPSAxMjgwO1xuICBwcml2YXRlIGhlaWdodCA9IDcyMDtcbiAgcHJpdmF0ZSBkcHIgPSAxO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIG1vZGU6IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHVubG9ja2VkVXBncmFkZUlkcyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHBhcnRpY2xlczogUGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIHJhZklkID0gMDtcbiAgcHJpdmF0ZSBsYXN0VHMgPSAwO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBiYWNrZHJvcCBjYW52YXMnKTtcbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuY2l0eUltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmNpdHlSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmNpdHlJbWcuc3JjID0gJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jaXR5X3Bhbm9yYW1hLnBuZyc7XG5cbiAgICB0aGlzLmRlc2tJbWcub25sb2FkID0gKCkgPT4ge1xuICAgICAgdGhpcy5kZXNrUmVhZHkgPSB0cnVlO1xuICAgIH07XG4gICAgdGhpcy5kZXNrSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvbWVtb19kZXNrLnBuZyc7XG5cbiAgICB0aGlzLnJlc2l6ZSgpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdyZXNpemUnLCB0aGlzLmhhbmRsZVJlc2l6ZSk7XG4gICAgdGhpcy5sYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICB0aGlzLnJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRoaXMubG9vcCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJlc2l6ZSA9ICgpOiB2b2lkID0+IHtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9O1xuXG4gIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMud2lkdGggPSBNYXRoLm1heCgzMjAsIHdpbmRvdy5pbm5lcldpZHRoKTtcbiAgICB0aGlzLmhlaWdodCA9IE1hdGgubWF4KDI0MCwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGgucm91bmQodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLnJvdW5kKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgc2V0TW9kZShzY3JlZW46IEdhbWVTY3JlZW4sIHVubG9ja2VkSWRzOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIHRoaXMubW9kZSA9IHNjcmVlbjtcbiAgICB0aGlzLnVubG9ja2VkVXBncmFkZUlkcyA9IG5ldyBTZXQodW5sb2NrZWRJZHMpO1xuICB9XG5cbiAgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gcGF1c2VkO1xuICB9XG5cbiAgc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KG5vcm1YID0gMC41LCBub3JtWSA9IDAuNDUsIGNvdW50ID0gMjYpOiB2b2lkIHtcbiAgICBjb25zdCBjeCA9IHRoaXMud2lkdGggKiBub3JtWDtcbiAgICBjb25zdCBjeSA9IHRoaXMuaGVpZ2h0ICogbm9ybVk7XG4gICAgY29uc3QgcGFsZXR0ZSA9IFsnI2M5OTczOCcsICcjMmE3Yjc2JywgJyNmNmYwZTInLCAnI2Q5N2I0MycsICcjNGRhMzljJ107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1O1xuICAgICAgY29uc3Qgc3BlZWQgPSA3NSArIE1hdGgucmFuZG9tKCkgKiAxOTA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY3gsXG4gICAgICAgIHk6IGN5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDQwLFxuICAgICAgICBzaXplOiA0ICsgTWF0aC5yYW5kb20oKSAqIDYsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUsXG4gICAgICAgIGNvbG9yOiBwYWxldHRlW2kgJSBwYWxldHRlLmxlbmd0aF0sXG4gICAgICAgIHJvdGF0aW9uOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHZSb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDgsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBjbGFtcGVkO1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGNsYW1wZWQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkO1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkO1xuICAgICAgcC52eSArPSAyNDAgKiBjbGFtcGVkO1xuICAgICAgcC52eCAqPSAwLjk4O1xuICAgICAgcC5yb3RhdGlvbiArPSBwLnZSb3QgKiBjbGFtcGVkO1xuICAgICAgcC5hbHBoYSA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGxvb3AgPSAodHM6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gKHRzIC0gdGhpcy5sYXN0VHMpIC8gMTAwMDtcbiAgICB0aGlzLmxhc3RUcyA9IHRzO1xuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMuc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGhpcy5sb29wKTtcbiAgfTtcblxuICBwcml2YXRlIGRyYXdDb3ZlckltYWdlKGltZzogSFRNTEltYWdlRWxlbWVudCwgZHJpZnRYID0gMCwgZHJpZnRZID0gMCwgem9vbSA9IDEuMDMpOiB2b2lkIHtcbiAgICBjb25zdCBpdyA9IGltZy5uYXR1cmFsV2lkdGggfHwgMTtcbiAgICBjb25zdCBpaCA9IGltZy5uYXR1cmFsSGVpZ2h0IHx8IDE7XG4gICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh0aGlzLndpZHRoIC8gaXcsIHRoaXMuaGVpZ2h0IC8gaWgpICogem9vbTtcbiAgICBjb25zdCBkdyA9IGl3ICogc2NhbGU7XG4gICAgY29uc3QgZGggPSBpaCAqIHNjYWxlO1xuICAgIGNvbnN0IGR4ID0gKHRoaXMud2lkdGggLSBkdykgKiAwLjUgKyBkcmlmdFg7XG4gICAgY29uc3QgZHkgPSAodGhpcy5oZWlnaHQgLSBkaCkgKiAwLjUgKyBkcmlmdFk7XG4gICAgdGhpcy5jdHguZHJhd0ltYWdlKGltZywgZHgsIGR5LCBkdywgZGgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5jdHg7XG4gICAgY3R4LmNsZWFyUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICBjb25zdCBpc0Rlc2tNb2RlID0gdGhpcy5tb2RlID09PSAncGxheWluZyc7XG5cbiAgICBpZiAoaXNEZXNrTW9kZSkge1xuICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjMTgyMzMwJztcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG4gICAgICBpZiAodGhpcy5kZXNrUmVhZHkpIHtcbiAgICAgICAgdGhpcy5kcmF3Q292ZXJJbWFnZSh0aGlzLmRlc2tJbWcsIDAsIDAsIDEuMDEpO1xuICAgICAgfVxuICAgICAgLy8gU3VidGxlIHdhcm0gYnJhc3MgZGVzayBsYW1wIHB1bHNlIGZyb20gdG9wLXJpZ2h0XG4gICAgICBjb25zdCBnbG93UHVsc2UgPSAwLjE0ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS40KSAqIDAuMDI1O1xuICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudChcbiAgICAgICAgdGhpcy53aWR0aCAqIDAuOTIsXG4gICAgICAgIHRoaXMuaGVpZ2h0ICogMC4wOCxcbiAgICAgICAgMTAsXG4gICAgICAgIHRoaXMud2lkdGggKiAwLjkyLFxuICAgICAgICB0aGlzLmhlaWdodCAqIDAuMDgsXG4gICAgICAgIE1hdGgubWF4KHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KSAqIDAuNjVcbiAgICAgICk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCBgcmdiYSgyNTUsIDIyMiwgMTUwLCAke2dsb3dQdWxzZX0pYCk7XG4gICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMCwgMjgsIDM4LCAwLjI4KScpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgdGhpcy53aWR0aCwgdGhpcy5oZWlnaHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyMxZTJjM2EnO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHRoaXMud2lkdGgsIHRoaXMuaGVpZ2h0KTtcbiAgICAgIGlmICh0aGlzLmNpdHlSZWFkeSkge1xuICAgICAgICBjb25zdCBkcmlmdFggPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjE4KSAqIDE0O1xuICAgICAgICBjb25zdCBkcmlmdFkgPSBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiAwLjEyKSAqIDU7XG4gICAgICAgIHRoaXMuZHJhd0NvdmVySW1hZ2UodGhpcy5jaXR5SW1nLCBkcmlmdFgsIGRyaWZ0WSwgMS4wNSk7XG4gICAgICB9XG4gICAgICAvLyBBdG1vc3BoZXJpYyBjaXZpYyBkdXNrIHZpZ25ldHRlIHNvIG92ZXJsYXlzIHN0YXkgY3Jpc3AgYW5kIGxlZ2libGVcbiAgICAgIGNvbnN0IHZpZ25ldHRlID0gY3R4LmNyZWF0ZUxpbmVhckdyYWRpZW50KDAsIDAsIDAsIHRoaXMuaGVpZ2h0KTtcbiAgICAgIHZpZ25ldHRlLmFkZENvbG9yU3RvcCgwLCAncmdiYSgxOCwgMjgsIDQwLCAwLjQyKScpO1xuICAgICAgdmlnbmV0dGUuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDIwLCAzMCwgNDIsIDAuMjQpJyk7XG4gICAgICB2aWduZXR0ZS5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTYsIDI0LCAzNCwgMC42NCknKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSB2aWduZXR0ZTtcbiAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB0aGlzLndpZHRoLCB0aGlzLmhlaWdodCk7XG5cbiAgICAgIC8vIEdsb3dpbmcgQ2l2aWMgSW5mcmFzdHJ1Y3R1cmUgYmVhY29ucyBvbiBOZXcgVmVyaWRpYSBwYW5vcmFtYVxuICAgICAgZm9yIChjb25zdCBjaCBvZiBDSEFQVEVSUykge1xuICAgICAgICBjb25zdCB1bmxvY2tlZCA9IHRoaXMudW5sb2NrZWRVcGdyYWRlSWRzLmhhcyhjaC51cGdyYWRlLmlkKTtcbiAgICAgICAgY29uc3QgYnggPSBjaC51cGdyYWRlLm1hcFggKiB0aGlzLndpZHRoO1xuICAgICAgICBjb25zdCBieSA9IGNoLnVwZ3JhZGUubWFwWSAqIHRoaXMuaGVpZ2h0O1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuOCArIGNoLm51bWJlciAqIDEuNyk7XG5cbiAgICAgICAgY3R4LnNhdmUoKTtcbiAgICAgICAgaWYgKHVubG9ja2VkKSB7XG4gICAgICAgICAgY29uc3QgciA9IDE4ICsgcHVsc2UgKiAxNDtcbiAgICAgICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KGJ4LCBieSwgMiwgYngsIGJ5LCByKTtcbiAgICAgICAgICBnLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNDUsIDIwNCwgMTAyLCAwLjkyKScpO1xuICAgICAgICAgIGcuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoNDIsIDE1NSwgMTQ2LCAwLjQ1KScpO1xuICAgICAgICAgIGcuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDQyLCAxNTUsIDE0NiwgMCknKTtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gZztcbiAgICAgICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICAgICAgY3R4LmFyYyhieCwgYnksIHIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuXG4gICAgICAgICAgY3R4LmZpbGxTdHlsZSA9ICcjZjhlNmI0JztcbiAgICAgICAgICBjdHguc3Ryb2tlU3R5bGUgPSAnIzFjMjUzMyc7XG4gICAgICAgICAgY3R4LmxpbmVXaWR0aCA9IDI7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMoYngsIGJ5LCA1LjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBjdHguZmlsbFN0eWxlID0gYHJnYmEoMjQ2LCAyNDAsIDIyNiwgJHswLjM1ICsgcHVsc2UgKiAwLjI1fSlgO1xuICAgICAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDI4LCAzNywgNTEsIDAuNyknO1xuICAgICAgICAgIGN0eC5saW5lV2lkdGggPSAxLjU7XG4gICAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICAgIGN0eC5hcmMoYngsIGJ5LCA0LCAwLCBNYXRoLlBJICogMik7XG4gICAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICAgIH1cbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDZWxlYnJhdG9yeSBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBwLmFscGhhKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocC54LCBwLnkpO1xuICAgICAgY3R4LnJvdGF0ZShwLnJvdGF0aW9uKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgY3R4LnN0cm9rZVN0eWxlID0gJyMxYzI1MzMnO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAqIDAuNSwgLXAuc2l6ZSAqIDAuMzUsIHAuc2l6ZSwgcC5zaXplICogMC43KTtcbiAgICAgIGN0eC5zdHJva2VSZWN0KC1wLnNpemUgKiAwLjUsIC1wLnNpemUgKiAwLjM1LCBwLnNpemUsIHAuc2l6ZSAqIDAuNyk7XG4gICAgICBjdHgucmVzdG9yZSgpO1xuICAgIH1cbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUodGhpcy5yYWZJZCk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQ2hhcmFjdGVySWQsIENoYXJhY3RlclByb2ZpbGUsIFZvY2FiV29yZCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENIQVJBQ1RFUlM6IFJlY29yZDxDaGFyYWN0ZXJJZCwgQ2hhcmFjdGVyUHJvZmlsZT4gPSB7XG4gIHZhbmNlOiB7XG4gICAgaWQ6ICd2YW5jZScsXG4gICAgbmFtZTogJ0RpcmVjdG9yIFZhbmNlJyxcbiAgICB0aXRsZTogJ0RpcmVjdG9yIG9mIE9wZXJhdGlvbnMnLFxuICAgIGRlcGFydG1lbnQ6ICdXYXRlciAmIFBvd2VyJyxcbiAgICBhY2NlbnRDb2xvcjogJyMyYTVmODUnLFxuICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BvcnRyYWl0X3ZhbmNlLnBuZycsXG4gIH0sXG4gIGxpbjoge1xuICAgIGlkOiAnbGluJyxcbiAgICBuYW1lOiAnRHIuIExpbicsXG4gICAgdGl0bGU6ICdMZWFkIEh5ZHJvbG9naXN0JyxcbiAgICBkZXBhcnRtZW50OiAnRW52aXJvbm1lbnRhbCBTY2llbmNlJyxcbiAgICBhY2NlbnRDb2xvcjogJyMyYTdiNzYnLFxuICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BvcnRyYWl0X2xpbi5wbmcnLFxuICB9LFxuICBva2Fmb3I6IHtcbiAgICBpZDogJ29rYWZvcicsXG4gICAgbmFtZTogJ0NvbW1pc3Npb25lciBPa2Fmb3InLFxuICAgIHRpdGxlOiAnVHJhbnNpdCBDb21taXNzaW9uZXInLFxuICAgIGRlcGFydG1lbnQ6ICdUcmFuc2l0IEF1dGhvcml0eScsXG4gICAgYWNjZW50Q29sb3I6ICcjYjU3YjI0JyxcbiAgICBwb3J0cmFpdFBhdGg6ICdhc3NldHMvc3ByaXRlcy9wb3J0cmFpdF9va2Fmb3IucG5nJyxcbiAgfSxcbiAgbW9yYWxlczoge1xuICAgIGlkOiAnbW9yYWxlcycsXG4gICAgbmFtZTogJ0VkaXRvciBNb3JhbGVzJyxcbiAgICB0aXRsZTogJ01ldHJvIERlc2sgRWRpdG9yJyxcbiAgICBkZXBhcnRtZW50OiAnQ2l0eSBHYXpldHRlJyxcbiAgICBhY2NlbnRDb2xvcjogJyNiODRmMzMnLFxuICAgIHBvcnRyYWl0UGF0aDogJ2Fzc2V0cy9zcHJpdGVzL3BvcnRyYWl0X21vcmFsZXMucG5nJyxcbiAgfSxcbiAgbm92YWs6IHtcbiAgICBpZDogJ25vdmFrJyxcbiAgICBuYW1lOiAnQ2hpZWYgTm92YWsnLFxuICAgIHRpdGxlOiAnSW5jaWRlbnQgQ29tbWFuZGVyJyxcbiAgICBkZXBhcnRtZW50OiAnRW1lcmdlbmN5IE9wZXJhdGlvbnMnLFxuICAgIGFjY2VudENvbG9yOiAnIzM2NTA2YicsXG4gICAgcG9ydHJhaXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcG9ydHJhaXRfbm92YWsucG5nJyxcbiAgfSxcbiAgY2FzdGlsbG86IHtcbiAgICBpZDogJ2Nhc3RpbGxvJyxcbiAgICBuYW1lOiAnTWF5b3IgQ2FzdGlsbG8nLFxuICAgIHRpdGxlOiAnQ2l0eSBNYXlvcicsXG4gICAgZGVwYXJ0bWVudDogXCJNYXlvcidzIE9mZmljZVwiLFxuICAgIGFjY2VudENvbG9yOiAnIzhkMmYzYycsXG4gICAgcG9ydHJhaXRQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvcG9ydHJhaXRfY2FzdGlsbG8ucG5nJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBjb25zdCBWT0NBQlVMQVJZOiBSZWNvcmQ8c3RyaW5nLCBWb2NhYldvcmQ+ID0ge1xuICBhbmFseXplOiB7XG4gICAgaWQ6ICdhbmFseXplJyxcbiAgICB3b3JkOiAnYW5hbHl6ZScsXG4gICAgcGFydE9mU3BlZWNoOiAndmVyYicsXG4gICAgZGVmaW5pdGlvbjogJ1RvIGV4YW1pbmUgZGF0YSwgZXZpZGVuY2UsIG9yIGEgcHJvYmxlbSBjYXJlZnVsbHkgaW4gZGV0YWlsIHRvIHVuZGVyc3RhbmQgaG93IGl0IHdvcmtzLicsXG4gICAgdXNhZ2VIaW50OiAnVXNlIHdoZW4gYSB0ZWFtIG11c3Qgc3R1ZHkgc2FtcGxlcywgcmVhZGluZ3MsIG9yIG1vZGVscyBiZWZvcmUgYWN0aW5nLicsXG4gICAgZXhhbXBsZTogJ1NjaWVudGlzdHMgYW5hbHl6ZSB3YXRlciBzYW1wbGVzIHRvIGlkZW50aWZ5IHRoZSBleGFjdCBtaW5lcmFsIGNhdXNlLicsXG4gIH0sXG4gIGNvcnJvYm9yYXRlOiB7XG4gICAgaWQ6ICdjb3Jyb2JvcmF0ZScsXG4gICAgd29yZDogJ2NvcnJvYm9yYXRlJyxcbiAgICBwYXJ0T2ZTcGVlY2g6ICd2ZXJiJyxcbiAgICBkZWZpbml0aW9uOiAnVG8gY29uZmlybSBvciBzdXBwb3J0IGEgZmluZGluZyB3aXRoIGluZGVwZW5kZW50IGV2aWRlbmNlIGZyb20gYSBzZWNvbmQgc291cmNlLicsXG4gICAgdXNhZ2VIaW50OiAnVXNlIHdoZW4gb25lIGRlcGFydG1lbnQgY2hlY2tzIGFub3RoZXIgZGVwYXJ0bWVudFx1MjAxOXMgcmVwb3J0IGFnYWluc3Qgc2VwYXJhdGUgbG9ncy4nLFxuICAgIGV4YW1wbGU6ICdJbmRlcGVuZGVudCByYWRhciByZWFkaW5ncyBjb3Jyb2JvcmF0ZSB0aGUgaGFyYm9yIGJ1b3kgbWVhc3VyZW1lbnRzLicsXG4gIH0sXG4gIGFtYmlndW91czoge1xuICAgIGlkOiAnYW1iaWd1b3VzJyxcbiAgICB3b3JkOiAnYW1iaWd1b3VzJyxcbiAgICBwYXJ0T2ZTcGVlY2g6ICdhZGplY3RpdmUnLFxuICAgIGRlZmluaXRpb246ICdPcGVuIHRvIG1vcmUgdGhhbiBvbmUgaW50ZXJwcmV0YXRpb247IHVuY2xlYXIgb3IgaW1wcmVjaXNlIGluIG1lYW5pbmcuJyxcbiAgICB1c2FnZUhpbnQ6ICdVc2UgdG8gZGVzY3JpYmUgY29uZnVzaW5nIHdvcmRpbmcsIHZhZ3VlIG1hcHMsIG9yIHVuY2xlYXIgaW5zdHJ1Y3Rpb25zLicsXG4gICAgZXhhbXBsZTogJ0FuIGFtYmlndW91cyBib3VuZGFyeSBtYXAgY291bGQgc2VuZCBjb21tdXRlcnMgdG8gdGhlIHdyb25nIHNoZWx0ZXIuJyxcbiAgfSxcbiAgbWl0aWdhdGU6IHtcbiAgICBpZDogJ21pdGlnYXRlJyxcbiAgICB3b3JkOiAnbWl0aWdhdGUnLFxuICAgIHBhcnRPZlNwZWVjaDogJ3ZlcmInLFxuICAgIGRlZmluaXRpb246ICdUbyBtYWtlIGEgcmlzaywgaGFybSwgb3Igc2V2ZXJlIHByb2JsZW0gbGVzcyBpbnRlbnNlIG9yIGxlc3MgZGFtYWdpbmcuJyxcbiAgICB1c2FnZUhpbnQ6ICdVc2Ugd2hlbiB0YWtpbmcgcHJhY3RpY2FsIHN0ZXBzIHRvIHJlZHVjZSBmbG9vZCwgc2VkaW1lbnQsIG9yIGNyaXNpcyBkYW1hZ2UuJyxcbiAgICBleGFtcGxlOiAnVGVtcG9yYXJ5IHNhbmRiYWcgYmVybXMgd2lsbCBtaXRpZ2F0ZSBmbG9vZGluZyBhbG9uZyB0aGUgbG93ZXIgZG9ja3MuJyxcbiAgfSxcbiAgY2F0YWx5c3Q6IHtcbiAgICBpZDogJ2NhdGFseXN0JyxcbiAgICB3b3JkOiAnY2F0YWx5c3QnLFxuICAgIHBhcnRPZlNwZWVjaDogJ25vdW4nLFxuICAgIGRlZmluaXRpb246ICdBbiBldmVudCwgcGVyc29uLCBvciBmYWN0b3IgdGhhdCBzcGFya3MgcmFwaWQgY2hhbmdlIG9yIHRyaWdnZXJzIGEgY2hhaW4gcmVhY3Rpb24uJyxcbiAgICB1c2FnZUhpbnQ6ICdVc2UgZm9yIHRoZSBzcGFyayB0aGF0IHN0YXJ0cyBlaXRoZXIgYSBjYXNjYWRpbmcgZGVsYXkgb3IgYSBiaWcgcmVmb3JtLicsXG4gICAgZXhhbXBsZTogJ1RoZSBzdWJzdGF0aW9uIG91dGFnZSB3YXMgdGhlIGNhdGFseXN0IGZvciB0aGUgbW9ybmluZyByYWlsIGJvdHRsZW5lY2suJyxcbiAgfSxcbiAgcmVzaWxpZW50OiB7XG4gICAgaWQ6ICdyZXNpbGllbnQnLFxuICAgIHdvcmQ6ICdyZXNpbGllbnQnLFxuICAgIHBhcnRPZlNwZWVjaDogJ2FkamVjdGl2ZScsXG4gICAgZGVmaW5pdGlvbjogJ0FibGUgdG8gd2l0aHN0YW5kIHNob2NrIGFuZCByZWNvdmVyIHF1aWNrbHkgZnJvbSBkaWZmaWN1bHQgY29uZGl0aW9ucyBvciBkaXNydXB0aW9ucy4nLFxuICAgIHVzYWdlSGludDogJ1VzZSBmb3IgaW5mcmFzdHJ1Y3R1cmUsIHRyYW5zaXQgbmV0d29ya3MsIG9yIHNlYXdhbGxzIGJ1aWx0IHRvIGJvdW5jZSBiYWNrLicsXG4gICAgZXhhbXBsZTogJ0JhY2t1cCBzd2l0Y2hlcyB3aWxsIG1ha2UgdGhlIHJpdmVyZnJvbnQgcmFpbCBsaW5lIGZhciBtb3JlIHJlc2lsaWVudC4nLFxuICB9LFxuICBhbGxldmlhdGU6IHtcbiAgICBpZDogJ2FsbGV2aWF0ZScsXG4gICAgd29yZDogJ2FsbGV2aWF0ZScsXG4gICAgcGFydE9mU3BlZWNoOiAndmVyYicsXG4gICAgZGVmaW5pdGlvbjogJ1RvIGVhc2Ugb3IgcmVsaWV2ZSBwcmVzc3VyZSwgY3Jvd2RpbmcsIHBhaW4sIG9yIGEgaGVhdnkgYnVyZGVuLicsXG4gICAgdXNhZ2VIaW50OiAnVXNlIHdoZW4gcmVsaWV2aW5nIGltbWVkaWF0ZSBjb21tdXRlciBjcm93ZGluZyBvciBzdGF0aW9uIGNvbmdlc3Rpb24uJyxcbiAgICBleGFtcGxlOiAnU2h1dHRsZSBidXNlcyB3aWxsIGFsbGV2aWF0ZSBjcm93ZGluZyBhdCB0aGUgY2VudHJhbCB0cmFuc2ZlciBwbGF0Zm9ybS4nLFxuICB9LFxuICBkaXNjcmVwYW5jeToge1xuICAgIGlkOiAnZGlzY3JlcGFuY3knLFxuICAgIHdvcmQ6ICdkaXNjcmVwYW5jeScsXG4gICAgcGFydE9mU3BlZWNoOiAnbm91bicsXG4gICAgZGVmaW5pdGlvbjogJ0FuIHVuZXhwZWN0ZWQgZGlmZmVyZW5jZSBvciBtaXNtYXRjaCBiZXR3ZWVuIHR3byBmYWN0cywgZmlndXJlcywgb3IgcmVjb3Jkcy4nLFxuICAgIHVzYWdlSGludDogJ1VzZSB3aGVuIHR3byBzY2hlZHVsZXMsIGxlZGdlcnMsIG9yIHJlcG9ydHMgZG8gbm90IG1hdGNoIGVhY2ggb3RoZXIuJyxcbiAgICBleGFtcGxlOiAnUmlkZXJzIG5vdGljZWQgYSB0ZW4tbWludXRlIGRpc2NyZXBhbmN5IGJldHdlZW4gdGhlIGFwcCBhbmQgc3RhdGlvbiBjbG9ja3MuJyxcbiAgfSxcbiAgcHJlbGltaW5hcnk6IHtcbiAgICBpZDogJ3ByZWxpbWluYXJ5JyxcbiAgICB3b3JkOiAncHJlbGltaW5hcnknLFxuICAgIHBhcnRPZlNwZWVjaDogJ2FkamVjdGl2ZScsXG4gICAgZGVmaW5pdGlvbjogJ0NvbWluZyBlYXJseSBhcyBhIGZpcnN0IHN0ZXAgYmVmb3JlIGZpbmFsLCBjb21wbGV0ZSByZXN1bHRzIGFyZSByZWFkeS4nLFxuICAgIHVzYWdlSGludDogJ1VzZSBmb3IgZWFybHkgbGFiIHJlYWRpbmdzIG9yIGZpcnN0LWRyYWZ0IGVzdGltYXRlcyBzdGlsbCBhd2FpdGluZyByZXZpZXcuJyxcbiAgICBleGFtcGxlOiAnT3VyIHByZWxpbWluYXJ5IHRlc3Qgc3VnZ2VzdHMgY2xheSBydW5vZmYsIHBlbmRpbmcgZnVsbCBsYWIgY29uZmlybWF0aW9uLicsXG4gIH0sXG4gIHN1YnN0YW50aWF0ZToge1xuICAgIGlkOiAnc3Vic3RhbnRpYXRlJyxcbiAgICB3b3JkOiAnc3Vic3RhbnRpYXRlJyxcbiAgICBwYXJ0T2ZTcGVlY2g6ICd2ZXJiJyxcbiAgICBkZWZpbml0aW9uOiAnVG8gcHJvdmUgb3IgYmFjayB1cCBhIGNsYWltIHVzaW5nIGNvbmNyZXRlIGZhY3RzLCBudW1iZXJzLCBvciByZWNvcmRzLicsXG4gICAgdXNhZ2VIaW50OiAnVXNlIHdoZW4gcmVwb3J0ZXJzIG9yIGF1ZGl0b3JzIGFzayBmb3IgaGFyZCBwcm9vZiBiZWhpbmQgYSBzdGF0ZW1lbnQuJyxcbiAgICBleGFtcGxlOiAnUmlkZXJzaGlwIGxvZ3Mgd2lsbCBzdWJzdGFudGlhdGUgdGhlIGNsYWltIHRoYXQgZXhwcmVzcyBidXNlcyBjdXQgd2FpdCB0aW1lcy4nLFxuICB9LFxuICBlc2NhbGF0ZToge1xuICAgIGlkOiAnZXNjYWxhdGUnLFxuICAgIHdvcmQ6ICdlc2NhbGF0ZScsXG4gICAgcGFydE9mU3BlZWNoOiAndmVyYicsXG4gICAgZGVmaW5pdGlvbjogJ1RvIGluY3JlYXNlIHJhcGlkbHkgaW4gaW50ZW5zaXR5LCBzZXJpb3VzbmVzcywgb3IgYWxhcm0gbGV2ZWwuJyxcbiAgICB1c2FnZUhpbnQ6ICdVc2Ugd2hlbiBhIG1pbm9yIHNpdHVhdGlvbiBncm93cyB3b3JzZVx1MjAxNG9yIHdoZW4gcmFpc2luZyBhbiBpc3N1ZSBoaWdoZXIuJyxcbiAgICBleGFtcGxlOiAnSWdub3JpbmcgdGhlIHByZXNzdXJlIHdhcm5pbmcgY291bGQgZXNjYWxhdGUgYSBtaW5vciBsZWFrIGludG8gYSBydXB0dXJlLicsXG4gIH0sXG4gIHRyYW5zcGFyZW50OiB7XG4gICAgaWQ6ICd0cmFuc3BhcmVudCcsXG4gICAgd29yZDogJ3RyYW5zcGFyZW50JyxcbiAgICBwYXJ0T2ZTcGVlY2g6ICdhZGplY3RpdmUnLFxuICAgIGRlZmluaXRpb246ICdPcGVuLCBob25lc3QsIGFuZCBlYXN5IGZvciB0aGUgcHVibGljIHRvIGluc3BlY3Qgd2l0aG91dCBoaWRkZW4gZGV0YWlscy4nLFxuICAgIHVzYWdlSGludDogJ1VzZSBmb3IgcHVibGljIHVwZGF0ZXMgdGhhdCBzaGFyZSByZWFsIGZhY3RzIGNsZWFybHkgdG8gYnVpbGQgY2l2aWMgdHJ1c3QuJyxcbiAgICBleGFtcGxlOiAnUHVibGlzaGluZyBob3VybHkgd2F0ZXIgcmVhZGluZ3Mga2VlcHMgb3VyIGNpdHkgYWR2aXNvcnkgdHJhbnNwYXJlbnQuJyxcbiAgfSxcbiAgZmVhc2libGU6IHtcbiAgICBpZDogJ2ZlYXNpYmxlJyxcbiAgICB3b3JkOiAnZmVhc2libGUnLFxuICAgIHBhcnRPZlNwZWVjaDogJ2FkamVjdGl2ZScsXG4gICAgZGVmaW5pdGlvbjogJ1ByYWN0aWNhbCwgcmVhbGlzdGljLCBhbmQgcG9zc2libGUgdG8gY2Fycnkgb3V0IHdpdGggYXZhaWxhYmxlIHRpbWUgYW5kIHJlc291cmNlcy4nLFxuICAgIHVzYWdlSGludDogJ1VzZSB3aGVuIGNvbmZpcm1pbmcgYSBwbGFuIGFjdHVhbGx5IGZpdHMgdGhlIGNpdHkgYnVkZ2V0IGFuZCB0aW1lbGluZS4nLFxuICAgIGV4YW1wbGU6ICdQaGFzZWQgc2lnbmFsIHVwZ3JhZGVzIGFyZSBmaW5hbmNpYWxseSBmZWFzaWJsZSBiZWZvcmUgd2ludGVyIGFycml2ZXMuJyxcbiAgfSxcbiAgY29uc2Vuc3VzOiB7XG4gICAgaWQ6ICdjb25zZW5zdXMnLFxuICAgIHdvcmQ6ICdjb25zZW5zdXMnLFxuICAgIHBhcnRPZlNwZWVjaDogJ25vdW4nLFxuICAgIGRlZmluaXRpb246ICdHZW5lcmFsIGFncmVlbWVudCByZWFjaGVkIGJ5IGFsbCBncm91cHMgaW52b2x2ZWQgaW4gYSBkZWNpc2lvbi4nLFxuICAgIHVzYWdlSGludDogJ1VzZSB3aGVuIG11bHRpcGxlIGRlcGFydG1lbnRzIGFsaWduIG9uIG9uZSBzaGFyZWQgY291cnNlIG9mIGFjdGlvbi4nLFxuICAgIGV4YW1wbGU6ICdCb3RoIGFnZW5jaWVzIHJlYWNoZWQgY29uc2Vuc3VzIG9uIHRoZSBqb2ludCBjb2FzdGFsIGFsZXJ0IHNjaGVkdWxlLicsXG4gIH0sXG59O1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdjaXZpY19kaXNwYXRjaF9zYXZlX3YxJztcbmNvbnN0IEhJR0hfU0NPUkVfS0VZID0gJ2NpdmljX2Rpc3BhdGNoX2hpZ2hfc2NvcmUnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlU3RhdGUgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkQ2hhcHRlckluZGV4OiAwLFxuICBjb21wbGV0ZWRNZW1vSWRzOiBbXSxcbiAgY29tcGxldGVkQ2hhcHRlcklkczogW10sXG4gIHVubG9ja2VkVXBncmFkZUlkczogW10sXG4gIG1hc3RlcmVkV29yZElkczogW10sXG4gIGNpdmljVHJ1c3Q6IDAsXG4gIGNsYXJpdHlTdHJlYWs6IDAsXG4gIGhpZ2hTY29yZTogMCxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBoeWRyYXRlU2F2ZVN0YXRlKCk6IFByb21pc2U8U2F2ZVN0YXRlPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVTdGF0ZT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGNvbnN0IGhpZ2hTY29yZVJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KEhJR0hfU0NPUkVfS0VZLCAwKTtcbiAgY29uc3QgaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKGhpZ2hTY29yZVJhdykgPyBoaWdoU2NvcmVSYXcgOiAwO1xuXG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgICAgaGlnaFNjb3JlLFxuICAgIH07XG4gIH1cblxuICByZXR1cm4ge1xuICAgIC4uLnN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpLFxuICAgIC4uLnJhdyxcbiAgICB1bmxvY2tlZENoYXB0ZXJJbmRleDogTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZENoYXB0ZXJJbmRleClcbiAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oMiwgTnVtYmVyKHJhdy51bmxvY2tlZENoYXB0ZXJJbmRleCkpKVxuICAgICAgOiAwLFxuICAgIGNvbXBsZXRlZE1lbW9JZHM6IEFycmF5LmlzQXJyYXkocmF3LmNvbXBsZXRlZE1lbW9JZHMpID8gcmF3LmNvbXBsZXRlZE1lbW9JZHMgOiBbXSxcbiAgICBjb21wbGV0ZWRDaGFwdGVySWRzOiBBcnJheS5pc0FycmF5KHJhdy5jb21wbGV0ZWRDaGFwdGVySWRzKSA/IHJhdy5jb21wbGV0ZWRDaGFwdGVySWRzIDogW10sXG4gICAgdW5sb2NrZWRVcGdyYWRlSWRzOiBBcnJheS5pc0FycmF5KHJhdy51bmxvY2tlZFVwZ3JhZGVJZHMpID8gcmF3LnVubG9ja2VkVXBncmFkZUlkcyA6IFtdLFxuICAgIG1hc3RlcmVkV29yZElkczogQXJyYXkuaXNBcnJheShyYXcubWFzdGVyZWRXb3JkSWRzKSA/IHJhdy5tYXN0ZXJlZFdvcmRJZHMgOiBbXSxcbiAgICBjaXZpY1RydXN0OiBOdW1iZXIuaXNGaW5pdGUocmF3LmNpdmljVHJ1c3QpID8gTnVtYmVyKHJhdy5jaXZpY1RydXN0KSA6IDAsXG4gICAgY2xhcml0eVN0cmVhazogTnVtYmVyLmlzRmluaXRlKHJhdy5jbGFyaXR5U3RyZWFrKSA/IE51bWJlcihyYXcuY2xhcml0eVN0cmVhaykgOiAwLFxuICAgIGhpZ2hTY29yZTogTWF0aC5tYXgoXG4gICAgICBoaWdoU2NvcmUsXG4gICAgICBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3LmhpZ2hTY29yZSkgOiAwXG4gICAgKSxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RTYXZlU3RhdGUoc3RhdGU6IFNhdmVTdGF0ZSk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBiZXN0ID0gTWF0aC5tYXgoc3RhdGUuaGlnaFNjb3JlLCBzdGF0ZS5jaXZpY1RydXN0KTtcbiAgc3RhdGUuaGlnaFNjb3JlID0gYmVzdDtcbiAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgIHNhdmVTdGF0ZShTQVZFX0tFWSwgc3RhdGUpLFxuICAgIHNhdmVTdGF0ZShISUdIX1NDT1JFX0tFWSwgYmVzdCksXG4gIF0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYmluZEF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlU3RhdGUpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IGdldFNuYXBzaG90KCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBbU0FWRV9LRVldOiBzbmFwLFxuICAgICAgICBbSElHSF9TQ09SRV9LRVldOiBNYXRoLm1heChzbmFwLmhpZ2hTY29yZSwgc25hcC5jaXZpY1RydXN0KSxcbiAgICAgIH07XG4gICAgfSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgKTtcbn1cbiIsICJjb25zdCBTVFlMRV9JRCA9ICdjaXZpYy1kaXNwYXRjaC1zdHlsZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gaW5qZWN0U3R5bGVzKCk6IHZvaWQge1xuICBpZiAoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoU1RZTEVfSUQpKSByZXR1cm47XG4gIGNvbnN0IHN0eWxlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3R5bGUnKTtcbiAgc3R5bGUuaWQgPSBTVFlMRV9JRDtcbiAgc3R5bGUudGV4dENvbnRlbnQgPSBgXG4gICAgOnJvb3Qge1xuICAgICAgLS1pbms6ICMxYzI1MzM7XG4gICAgICAtLWluay1zb2Z0OiAjM2E0NzU5O1xuICAgICAgLS1wYXJjaG1lbnQ6ICNmN2YxZTM7XG4gICAgICAtLXBhcmNobWVudC1kZWVwOiAjZWNlMWNiO1xuICAgICAgLS1zbGF0ZTogIzIyMzI0NDtcbiAgICAgIC0tc2xhdGUtbGlnaHQ6ICMzMTQ3NjA7XG4gICAgICAtLXRlYWw6ICMyNTczNmU7XG4gICAgICAtLXRlYWwtYnJpZ2h0OiAjMmY5MThhO1xuICAgICAgLS1icmFzczogI2M5OTYzNjtcbiAgICAgIC0tYnJhc3MtYnJpZ2h0OiAjZTBiMTUyO1xuICAgICAgLS10ZXJyYWNvdHRhOiAjYmU1MTM1O1xuICAgICAgLS1jcmVhbTogI2ZmZmNmNTtcbiAgICAgIC0tc2hhZG93LWluazogM3B4IDNweCAwIHJnYmEoMjAsIDI4LCAzOCwgMC44OCk7XG4gICAgICAtLXNoYWRvdy1zb2Z0OiAwIDEwcHggMjhweCByZ2JhKDEwLCAxNiwgMjQsIDAuNDIpO1xuICAgIH1cblxuICAgICoge1xuICAgICAgYm94LXNpemluZzogYm9yZGVyLWJveDtcbiAgICB9XG5cbiAgICAuY2Qtc2hlbGwge1xuICAgICAgcG9zaXRpb246IHJlbGF0aXZlO1xuICAgICAgd2lkdGg6IDEwMCU7XG4gICAgICBoZWlnaHQ6IDEwMCU7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgZmxleC1kaXJlY3Rpb246IGNvbHVtbjtcbiAgICAgIHBhZGRpbmc6IG1heCgxMHB4LCBlbnYoc2FmZS1hcmVhLWluc2V0LXRvcCkpIG1heCgxNHB4LCBlbnYoc2FmZS1hcmVhLWluc2V0LXJpZ2h0KSkgbWF4KDEwcHgsIGVudihzYWZlLWFyZWEtaW5zZXQtYm90dG9tKSkgbWF4KDE0cHgsIGVudihzYWZlLWFyZWEtaW5zZXQtbGVmdCkpO1xuICAgICAgZ2FwOiAxMHB4O1xuICAgICAgcG9pbnRlci1ldmVudHM6IG5vbmU7XG4gICAgfVxuXG4gICAgLmNkLWludGVyYWN0aXZlIHtcbiAgICAgIHBvaW50ZXItZXZlbnRzOiBhdXRvO1xuICAgIH1cblxuICAgIC5mb250LW1vbm8ge1xuICAgICAgZm9udC1mYW1pbHk6ICdTcGFjZU1vbm8nLCB1aS1tb25vc3BhY2UsIG1vbm9zcGFjZTtcbiAgICAgIGxldHRlci1zcGFjaW5nOiAwLjAzZW07XG4gICAgfVxuXG4gICAgLyogLS0tLS0tLS0tLSBUT1AgSFVEIEJBUiAtLS0tLS0tLS0tICovXG4gICAgLmNkLWh1ZCB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IGNlbnRlcjtcbiAgICAgIGp1c3RpZnktY29udGVudDogc3BhY2UtYmV0d2VlbjtcbiAgICAgIGdhcDogMTBweDtcbiAgICAgIGJhY2tncm91bmQ6IHJnYmEoMjQsIDM1LCA0OCwgMC45NCk7XG4gICAgICBib3JkZXI6IDJweCBzb2xpZCB2YXIoLS1pbmspO1xuICAgICAgYm9yZGVyLXJhZGl1czogMTBweDtcbiAgICAgIHBhZGRpbmc6IDhweCAxMnB4O1xuICAgICAgY29sb3I6IHZhcigtLXBhcmNobWVudCk7XG4gICAgICBib3gtc2hhZG93OiB2YXIoLS1zaGFkb3ctaW5rKTtcbiAgICAgIGZsZXgtc2hyaW5rOiAwO1xuICAgICAgZmxleC13cmFwOiB3cmFwO1xuICAgIH1cblxuICAgIC5jZC1odWQtbGVmdCB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IGNlbnRlcjtcbiAgICAgIGdhcDogMTBweDtcbiAgICAgIG1pbi13aWR0aDogMDtcbiAgICB9XG5cbiAgICAuY2QtYmFkZ2Utc2VhbCB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1icmFzcyk7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIHBhZGRpbmc6IDRweCA4cHg7XG4gICAgICBib3JkZXItcmFkaXVzOiA1cHg7XG4gICAgICBib3JkZXI6IDJweCBzb2xpZCB2YXIoLS1pbmspO1xuICAgICAgd2hpdGUtc3BhY2U6IG5vd3JhcDtcbiAgICB9XG5cbiAgICAuY2QtaHVkLXRpdGxlIHtcbiAgICAgIGZvbnQtd2VpZ2h0OiA3MDA7XG4gICAgICBmb250LXNpemU6IDE3cHg7XG4gICAgICBjb2xvcjogdmFyKC0tY3JlYW0pO1xuICAgICAgd2hpdGUtc3BhY2U6IG5vd3JhcDtcbiAgICAgIG92ZXJmbG93OiBoaWRkZW47XG4gICAgICB0ZXh0LW92ZXJmbG93OiBlbGxpcHNpcztcbiAgICB9XG5cbiAgICAuY2QtaHVkLXN1YiB7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIGNvbG9yOiAjYjdjOGRhO1xuICAgICAgd2hpdGUtc3BhY2U6IG5vd3JhcDtcbiAgICB9XG5cbiAgICAuY2QtaHVkLXJpZ2h0IHtcbiAgICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgICAgZ2FwOiA4cHg7XG4gICAgICBmbGV4LXdyYXA6IHdyYXA7XG4gICAgfVxuXG4gICAgLmNkLXN0YXQtcGlsbCB7XG4gICAgICBkaXNwbGF5OiBpbmxpbmUtZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBnYXA6IDZweDtcbiAgICAgIGJhY2tncm91bmQ6IHJnYmEoMjU1LCAyNTIsIDI0NSwgMC4xKTtcbiAgICAgIGJvcmRlcjogMS41cHggc29saWQgcmdiYSgyMDEsIDE1MCwgNTQsIDAuNTUpO1xuICAgICAgYm9yZGVyLXJhZGl1czogN3B4O1xuICAgICAgcGFkZGluZzogNHB4IDlweDtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMnB4O1xuICAgICAgY29sb3I6IHZhcigtLWNyZWFtKTtcbiAgICAgIHdoaXRlLXNwYWNlOiBub3dyYXA7XG4gICAgfVxuXG4gICAgLmNkLXN0YXQtcGlsbCAudmFsIHtcbiAgICAgIGNvbG9yOiB2YXIoLS1icmFzcy1icmlnaHQpO1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICB9XG5cbiAgICAuY2QtYnRuIHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMnB4O1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIGJvcmRlcjogMnB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBib3JkZXItcmFkaXVzOiA4cHg7XG4gICAgICBwYWRkaW5nOiA4cHggMTNweDtcbiAgICAgIG1pbi1oZWlnaHQ6IDM4cHg7XG4gICAgICBjdXJzb3I6IHBvaW50ZXI7XG4gICAgICB0cmFuc2l0aW9uOiB0cmFuc2Zvcm0gMC4xcyBlYXNlLCBiYWNrZ3JvdW5kIDAuMTVzIGVhc2UsIGJveC1zaGFkb3cgMC4xcyBlYXNlO1xuICAgICAgYm94LXNoYWRvdzogMnB4IDJweCAwIHZhcigtLWluayk7XG4gICAgICBkaXNwbGF5OiBpbmxpbmUtZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBqdXN0aWZ5LWNvbnRlbnQ6IGNlbnRlcjtcbiAgICAgIGdhcDogNnB4O1xuICAgICAgdGV4dC10cmFuc2Zvcm06IHVwcGVyY2FzZTtcbiAgICB9XG5cbiAgICAuY2QtYnRuOmFjdGl2ZSB7XG4gICAgICB0cmFuc2Zvcm06IHRyYW5zbGF0ZSgxcHgsIDFweCk7XG4gICAgICBib3gtc2hhZG93OiAxcHggMXB4IDAgdmFyKC0taW5rKTtcbiAgICB9XG5cbiAgICAuY2QtYnRuLXByaW1hcnkge1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tYnJhc3MpO1xuICAgICAgY29sb3I6IHZhcigtLWluayk7XG4gICAgfVxuICAgIC5jZC1idG4tcHJpbWFyeTpob3ZlciB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1icmFzcy1icmlnaHQpO1xuICAgIH1cblxuICAgIC5jZC1idG4tdGVhbCB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS10ZWFsKTtcbiAgICAgIGNvbG9yOiB2YXIoLS1jcmVhbSk7XG4gICAgfVxuICAgIC5jZC1idG4tdGVhbDpob3ZlciB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS10ZWFsLWJyaWdodCk7XG4gICAgfVxuXG4gICAgLmNkLWJ0bi1naG9zdCB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1zbGF0ZS1saWdodCk7XG4gICAgICBjb2xvcjogdmFyKC0tY3JlYW0pO1xuICAgIH1cbiAgICAuY2QtYnRuLWdob3N0OmhvdmVyIHtcbiAgICAgIGJhY2tncm91bmQ6ICMzZDU2NzQ7XG4gICAgfVxuXG4gICAgLmNkLWJ0bi1wYXBlciB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1wYXJjaG1lbnQpO1xuICAgICAgY29sb3I6IHZhcigtLWluayk7XG4gICAgfVxuICAgIC5jZC1idG4tcGFwZXI6aG92ZXIge1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tY3JlYW0pO1xuICAgIH1cblxuICAgIC5jZC1idG46ZGlzYWJsZWQge1xuICAgICAgb3BhY2l0eTogMC40NTtcbiAgICAgIGN1cnNvcjogbm90LWFsbG93ZWQ7XG4gICAgICB0cmFuc2Zvcm06IG5vbmU7XG4gICAgfVxuXG4gICAgLyogLS0tLS0tLS0tLSBUSVRMRSBTQ1JFRU4gLS0tLS0tLS0tLSAqL1xuICAgIC5jZC10aXRsZS1zdGFnZSB7XG4gICAgICBmbGV4OiAxO1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGZsZXgtZGlyZWN0aW9uOiBjb2x1bW47XG4gICAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgICAganVzdGlmeS1jb250ZW50OiBjZW50ZXI7XG4gICAgICBwYWRkaW5nOiAxMnB4O1xuICAgIH1cblxuICAgIC5jZC10aXRsZS1jYXJkIHtcbiAgICAgIHdpZHRoOiBtaW4oNjgwcHgsIDEwMCUpO1xuICAgICAgYmFja2dyb3VuZDogcmdiYSgyNDcsIDI0MSwgMjI3LCAwLjk2KTtcbiAgICAgIGJvcmRlcjogM3B4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBib3JkZXItcmFkaXVzOiAxNHB4O1xuICAgICAgYm94LXNoYWRvdzogNnB4IDZweCAwIHJnYmEoMjAsIDI4LCAzOCwgMC45MiksIHZhcigtLXNoYWRvdy1zb2Z0KTtcbiAgICAgIHBhZGRpbmc6IDI0cHggMjhweDtcbiAgICAgIHRleHQtYWxpZ246IGNlbnRlcjtcbiAgICAgIHBvc2l0aW9uOiByZWxhdGl2ZTtcbiAgICB9XG5cbiAgICAuY2QtdGl0bGUta2lja2VyIHtcbiAgICAgIGRpc3BsYXk6IGlubGluZS1ibG9jaztcbiAgICAgIGJhY2tncm91bmQ6IHZhcigtLXNsYXRlKTtcbiAgICAgIGNvbG9yOiB2YXIoLS1icmFzcy1icmlnaHQpO1xuICAgICAgZm9udC1mYW1pbHk6ICdTcGFjZU1vbm8nLCBtb25vc3BhY2U7XG4gICAgICBmb250LXNpemU6IDExcHg7XG4gICAgICBwYWRkaW5nOiA1cHggMTJweDtcbiAgICAgIGJvcmRlci1yYWRpdXM6IDk5OXB4O1xuICAgICAgYm9yZGVyOiAycHggc29saWQgdmFyKC0taW5rKTtcbiAgICAgIG1hcmdpbi1ib3R0b206IDEwcHg7XG4gICAgICBsZXR0ZXItc3BhY2luZzogMC4wOGVtO1xuICAgIH1cblxuICAgIC5jZC10aXRsZS1oMSB7XG4gICAgICBtYXJnaW46IDA7XG4gICAgICBmb250LXNpemU6IGNsYW1wKDMycHgsIDV2dywgNTJweCk7XG4gICAgICBsaW5lLWhlaWdodDogMS4wNTtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmspO1xuICAgICAgbGV0dGVyLXNwYWNpbmc6IC0wLjAxZW07XG4gICAgfVxuXG4gICAgLmNkLXRpdGxlLXN1YiB7XG4gICAgICBtYXJnaW46IDEwcHggYXV0byAxOHB4O1xuICAgICAgbWF4LXdpZHRoOiA1MjBweDtcbiAgICAgIGZvbnQtc2l6ZTogMTZweDtcbiAgICAgIGxpbmUtaGVpZ2h0OiAxLjQ1O1xuICAgICAgY29sb3I6IHZhcigtLWluay1zb2Z0KTtcbiAgICB9XG5cbiAgICAuY2QtdGl0bGUtY2FzdCB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAganVzdGlmeS1jb250ZW50OiBjZW50ZXI7XG4gICAgICBnYXA6IDEwcHg7XG4gICAgICBtYXJnaW4tYm90dG9tOiAxOHB4O1xuICAgICAgZmxleC13cmFwOiB3cmFwO1xuICAgIH1cblxuICAgIC5jZC1taW5pLXBvcnRyYWl0IHtcbiAgICAgIHdpZHRoOiA1NnB4O1xuICAgICAgaGVpZ2h0OiA1NnB4O1xuICAgICAgYm9yZGVyLXJhZGl1czogMTBweDtcbiAgICAgIGJvcmRlcjogMnB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBiYWNrZ3JvdW5kOiBsaW5lYXItZ3JhZGllbnQoMTgwZGVnLCAjZGNlNmVjIDAlLCAjYzVkNGRmIDEwMCUpO1xuICAgICAgb3ZlcmZsb3c6IGhpZGRlbjtcbiAgICAgIGJveC1zaGFkb3c6IDJweCAycHggMCB2YXIoLS1pbmspO1xuICAgIH1cblxuICAgIC5jZC1taW5pLXBvcnRyYWl0IGltZyB7XG4gICAgICB3aWR0aDogMTAwJTtcbiAgICAgIGhlaWdodDogMTAwJTtcbiAgICAgIG9iamVjdC1maXQ6IGNvdmVyO1xuICAgICAgZGlzcGxheTogYmxvY2s7XG4gICAgfVxuXG4gICAgLmNkLXRpdGxlLWFjdGlvbnMge1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGp1c3RpZnktY29udGVudDogY2VudGVyO1xuICAgICAgZ2FwOiAxMnB4O1xuICAgICAgZmxleC13cmFwOiB3cmFwO1xuICAgIH1cblxuICAgIC5jZC1idG4tbGcge1xuICAgICAgZm9udC1zaXplOiAxNHB4O1xuICAgICAgcGFkZGluZzogMTJweCAyNHB4O1xuICAgICAgbWluLWhlaWdodDogNDZweDtcbiAgICB9XG5cbiAgICAuY2QtdGl0bGUtZm9vdGVyIHtcbiAgICAgIG1hcmdpbi10b3A6IDE0cHg7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmstc29mdCk7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAganVzdGlmeS1jb250ZW50OiBjZW50ZXI7XG4gICAgICBnYXA6IDE0cHg7XG4gICAgICBmbGV4LXdyYXA6IHdyYXA7XG4gICAgfVxuXG4gICAgLyogLS0tLS0tLS0tLSBDSEFQVEVSIE9WRVJWSUVXIC0tLS0tLS0tLS0gKi9cbiAgICAuY2Qtb3ZlcnZpZXctd3JhcCB7XG4gICAgICBmbGV4OiAxO1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGZsZXgtZGlyZWN0aW9uOiBjb2x1bW47XG4gICAgICBnYXA6IDEwcHg7XG4gICAgICBtaW4taGVpZ2h0OiAwO1xuICAgICAgb3ZlcmZsb3cteTogYXV0bztcbiAgICAgIHBhZGRpbmctYm90dG9tOiA2cHg7XG4gICAgfVxuXG4gICAgLmNkLWNpdHktc3RyaXAge1xuICAgICAgYmFja2dyb3VuZDogcmdiYSgyNCwgMzUsIDQ4LCAwLjkyKTtcbiAgICAgIGJvcmRlcjogMnB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBib3JkZXItcmFkaXVzOiAxMHB4O1xuICAgICAgcGFkZGluZzogMTBweCAxNHB4O1xuICAgICAgY29sb3I6IHZhcigtLWNyZWFtKTtcbiAgICAgIGJveC1zaGFkb3c6IHZhcigtLXNoYWRvdy1pbmspO1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBqdXN0aWZ5LWNvbnRlbnQ6IHNwYWNlLWJldHdlZW47XG4gICAgICBnYXA6IDEycHg7XG4gICAgICBmbGV4LXdyYXA6IHdyYXA7XG4gICAgfVxuXG4gICAgLmNkLXVwZ3JhZGUtcGlsbHMge1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGdhcDogOHB4O1xuICAgICAgZmxleC13cmFwOiB3cmFwO1xuICAgIH1cblxuICAgIC5jZC11cGdyYWRlLXBpbGwge1xuICAgICAgZGlzcGxheTogaW5saW5lLWZsZXg7XG4gICAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgICAgZ2FwOiA2cHg7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIHBhZGRpbmc6IDVweCAxMHB4O1xuICAgICAgYm9yZGVyLXJhZGl1czogOTk5cHg7XG4gICAgICBib3JkZXI6IDEuNXB4IHNvbGlkIHJnYmEoMjU1LCAyNTUsIDI1NSwgMC4yMik7XG4gICAgICBiYWNrZ3JvdW5kOiByZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDgpO1xuICAgICAgY29sb3I6ICNjMmQxZTA7XG4gICAgfVxuXG4gICAgLmNkLXVwZ3JhZGUtcGlsbC51bmxvY2tlZCB7XG4gICAgICBiYWNrZ3JvdW5kOiByZ2JhKDQyLCAxMjMsIDExOCwgMC4zNSk7XG4gICAgICBib3JkZXItY29sb3I6IHZhcigtLWJyYXNzLWJyaWdodCk7XG4gICAgICBjb2xvcjogI2ZmZjZkYztcbiAgICB9XG5cbiAgICAuY2QtY2hhcHRlci1ncmlkIHtcbiAgICAgIGRpc3BsYXk6IGdyaWQ7XG4gICAgICBncmlkLXRlbXBsYXRlLWNvbHVtbnM6IHJlcGVhdCgzLCBtaW5tYXgoMCwgMWZyKSk7XG4gICAgICBnYXA6IDEycHg7XG4gICAgICBhbGlnbi1pdGVtczogc3RyZXRjaDtcbiAgICB9XG5cbiAgICAuY2QtY2hhcHRlci1jYXJkIHtcbiAgICAgIGJhY2tncm91bmQ6IHJnYmEoMjQ3LCAyNDEsIDIyNywgMC45Nik7XG4gICAgICBib3JkZXI6IDIuNXB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBib3JkZXItcmFkaXVzOiAxMnB4O1xuICAgICAgYm94LXNoYWRvdzogNHB4IDRweCAwIHJnYmEoMjAsIDI4LCAzOCwgMC45KTtcbiAgICAgIHBhZGRpbmc6IDE0cHg7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgZmxleC1kaXJlY3Rpb246IGNvbHVtbjtcbiAgICAgIGdhcDogMTBweDtcbiAgICAgIHBvc2l0aW9uOiByZWxhdGl2ZTtcbiAgICB9XG5cbiAgICAuY2QtY2hhcHRlci1jYXJkLmxvY2tlZCB7XG4gICAgICBvcGFjaXR5OiAwLjc4O1xuICAgICAgYmFja2dyb3VuZDogcmdiYSgyMzAsIDIyNCwgMjEyLCAwLjkyKTtcbiAgICB9XG5cbiAgICAuY2QtY2hhcHRlci10b3Age1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBqdXN0aWZ5LWNvbnRlbnQ6IHNwYWNlLWJldHdlZW47XG4gICAgICBnYXA6IDhweDtcbiAgICB9XG5cbiAgICAuY2QtY2hhcHRlci1udW0ge1xuICAgICAgZm9udC1mYW1pbHk6ICdTcGFjZU1vbm8nLCBtb25vc3BhY2U7XG4gICAgICBmb250LXNpemU6IDExcHg7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1zbGF0ZSk7XG4gICAgICBjb2xvcjogdmFyKC0tYnJhc3MtYnJpZ2h0KTtcbiAgICAgIHBhZGRpbmc6IDNweCA4cHg7XG4gICAgICBib3JkZXItcmFkaXVzOiA1cHg7XG4gICAgICBib3JkZXI6IDEuNXB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgfVxuXG4gICAgLmNkLWNoYXB0ZXItc3RhdHVzIHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIGNvbG9yOiB2YXIoLS10ZWFsKTtcbiAgICB9XG5cbiAgICAuY2QtY2hhcHRlci1zdGF0dXMubG9ja2VkIHtcbiAgICAgIGNvbG9yOiAjNmI3MjgwO1xuICAgIH1cblxuICAgIC5jZC1jaGFwdGVyLXBvcnRyYWl0cyB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IGNlbnRlcjtcbiAgICAgIGdhcDogOHB4O1xuICAgIH1cblxuICAgIC5jZC1jaGFwdGVyLXRpdGxlIHtcbiAgICAgIG1hcmdpbjogMDtcbiAgICAgIGZvbnQtc2l6ZTogMjBweDtcbiAgICAgIGxpbmUtaGVpZ2h0OiAxLjE1O1xuICAgICAgY29sb3I6IHZhcigtLWluayk7XG4gICAgfVxuXG4gICAgLmNkLWNoYXB0ZXItZGVwdHMge1xuICAgICAgZm9udC1mYW1pbHk6ICdTcGFjZU1vbm8nLCBtb25vc3BhY2U7XG4gICAgICBmb250LXNpemU6IDExcHg7XG4gICAgICBjb2xvcjogdmFyKC0tdGVhbCk7XG4gICAgICBtYXJnaW4tdG9wOiAtNHB4O1xuICAgIH1cblxuICAgIC5jZC1jaGFwdGVyLWRlc2Mge1xuICAgICAgbWFyZ2luOiAwO1xuICAgICAgZm9udC1zaXplOiAxNHB4O1xuICAgICAgbGluZS1oZWlnaHQ6IDEuNDtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmstc29mdCk7XG4gICAgICBmbGV4OiAxO1xuICAgIH1cblxuICAgIC5jZC1mb2N1cy10YWdzIHtcbiAgICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgICBmbGV4LXdyYXA6IHdyYXA7XG4gICAgICBnYXA6IDVweDtcbiAgICB9XG5cbiAgICAuY2QtZm9jdXMtdGFnIHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMHB4O1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tcGFyY2htZW50LWRlZXApO1xuICAgICAgYm9yZGVyOiAxLjVweCBzb2xpZCB2YXIoLS1pbmspO1xuICAgICAgYm9yZGVyLXJhZGl1czogNXB4O1xuICAgICAgcGFkZGluZzogMnB4IDZweDtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmspO1xuICAgIH1cblxuICAgIC5jZC1mb2N1cy10YWcubWFzdGVyZWQge1xuICAgICAgYmFja2dyb3VuZDogI2QyZWNlODtcbiAgICAgIGJvcmRlci1jb2xvcjogdmFyKC0tdGVhbCk7XG4gICAgICBjb2xvcjogIzE2NGU0YTtcbiAgICB9XG5cbiAgICAvKiAtLS0tLS0tLS0tIE1FTU8gREVTSyBXT1JLU1BBQ0UgLS0tLS0tLS0tLSAqL1xuICAgIC5jZC1kZXNrLW1haW4ge1xuICAgICAgZmxleDogMTtcbiAgICAgIG1pbi1oZWlnaHQ6IDA7XG4gICAgICBkaXNwbGF5OiBncmlkO1xuICAgICAgZ3JpZC10ZW1wbGF0ZS1jb2x1bW5zOiBtaW5tYXgoMjYwcHgsIDAuOTJmcikgbWlubWF4KDMyMHB4LCAxLjE4ZnIpO1xuICAgICAgZ2FwOiAxMnB4O1xuICAgICAgb3ZlcmZsb3c6IGhpZGRlbjtcbiAgICB9XG5cbiAgICAuY2QtcGFuZWwge1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tcGFyY2htZW50KTtcbiAgICAgIGJvcmRlcjogMi41cHggc29saWQgdmFyKC0taW5rKTtcbiAgICAgIGJvcmRlci1yYWRpdXM6IDEycHg7XG4gICAgICBib3gtc2hhZG93OiA0cHggNHB4IDAgcmdiYSgxNiwgMjIsIDMyLCAwLjkyKTtcbiAgICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgICBmbGV4LWRpcmVjdGlvbjogY29sdW1uO1xuICAgICAgbWluLWhlaWdodDogMDtcbiAgICAgIG92ZXJmbG93OiBoaWRkZW47XG4gICAgICBwb3NpdGlvbjogcmVsYXRpdmU7XG4gICAgfVxuXG4gICAgLmNkLXBhbmVsLWhlYWRlciB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1zbGF0ZSk7XG4gICAgICBjb2xvcjogdmFyKC0tY3JlYW0pO1xuICAgICAgcGFkZGluZzogOHB4IDEycHg7XG4gICAgICBib3JkZXItYm90dG9tOiAycHggc29saWQgdmFyKC0taW5rKTtcbiAgICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgICAganVzdGlmeS1jb250ZW50OiBzcGFjZS1iZXR3ZWVuO1xuICAgICAgZ2FwOiA4cHg7XG4gICAgICBmbGV4LXNocmluazogMDtcbiAgICB9XG5cbiAgICAuY2QtcGFuZWwtbGFiZWwge1xuICAgICAgZm9udC1mYW1pbHk6ICdTcGFjZU1vbm8nLCBtb25vc3BhY2U7XG4gICAgICBmb250LXNpemU6IDExcHg7XG4gICAgICBsZXR0ZXItc3BhY2luZzogMC4wNmVtO1xuICAgICAgdGV4dC10cmFuc2Zvcm06IHVwcGVyY2FzZTtcbiAgICAgIGNvbG9yOiB2YXIoLS1icmFzcy1icmlnaHQpO1xuICAgIH1cblxuICAgIC5jZC11cmdlbmN5IHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMHB4O1xuICAgICAgcGFkZGluZzogMnB4IDdweDtcbiAgICAgIGJvcmRlci1yYWRpdXM6IDRweDtcbiAgICAgIGJvcmRlcjogMS41cHggc29saWQgdmFyKC0taW5rKTtcbiAgICAgIGJhY2tncm91bmQ6IHZhcigtLXRlcnJhY290dGEpO1xuICAgICAgY29sb3I6IHZhcigtLWNyZWFtKTtcbiAgICB9XG5cbiAgICAuY2QtdXJnZW5jeS5QUklPUklUWSB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS10ZWFsKTtcbiAgICB9XG5cbiAgICAuY2QtdXJnZW5jeS5VUkdFTlQge1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tYnJhc3MpO1xuICAgICAgY29sb3I6IHZhcigtLWluayk7XG4gICAgfVxuXG4gICAgLmNkLXBhbmVsLWJvZHkge1xuICAgICAgcGFkZGluZzogMTJweCAxNHB4O1xuICAgICAgb3ZlcmZsb3cteTogYXV0bztcbiAgICAgIGZsZXg6IDE7XG4gICAgICBtaW4taGVpZ2h0OiAwO1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGZsZXgtZGlyZWN0aW9uOiBjb2x1bW47XG4gICAgICBnYXA6IDEwcHg7XG4gICAgfVxuXG4gICAgLmNkLXNlbmRlci1yb3cge1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBnYXA6IDEycHg7XG4gICAgICBwYWRkaW5nLWJvdHRvbTogMTBweDtcbiAgICAgIGJvcmRlci1ib3R0b206IDEuNXB4IGRhc2hlZCByZ2JhKDI4LCAzNywgNTEsIDAuMjUpO1xuICAgIH1cblxuICAgIC5jZC1wb3J0cmFpdC1mcmFtZSB7XG4gICAgICB3aWR0aDogNzJweDtcbiAgICAgIGhlaWdodDogNzJweDtcbiAgICAgIGJvcmRlci1yYWRpdXM6IDEycHg7XG4gICAgICBib3JkZXI6IDIuNXB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBiYWNrZ3JvdW5kOiBsaW5lYXItZ3JhZGllbnQoMTgwZGVnLCAjZGRlN2VlIDAlLCAjYzFkMWRkIDEwMCUpO1xuICAgICAgYm94LXNoYWRvdzogMnB4IDJweCAwIHZhcigtLWluayk7XG4gICAgICBvdmVyZmxvdzogaGlkZGVuO1xuICAgICAgZmxleC1zaHJpbms6IDA7XG4gICAgfVxuXG4gICAgLmNkLXBvcnRyYWl0LWZyYW1lIGltZyB7XG4gICAgICB3aWR0aDogMTAwJTtcbiAgICAgIGhlaWdodDogMTAwJTtcbiAgICAgIG9iamVjdC1maXQ6IGNvdmVyO1xuICAgICAgZGlzcGxheTogYmxvY2s7XG4gICAgfVxuXG4gICAgLmNkLXNlbmRlci1tZXRhIHtcbiAgICAgIG1pbi13aWR0aDogMDtcbiAgICB9XG5cbiAgICAuY2Qtc2VuZGVyLW5hbWUge1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIGZvbnQtc2l6ZTogMThweDtcbiAgICAgIGxpbmUtaGVpZ2h0OiAxLjE1O1xuICAgICAgY29sb3I6IHZhcigtLWluayk7XG4gICAgfVxuXG4gICAgLmNkLXNlbmRlci1kZXB0IHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgY29sb3I6IHZhcigtLXRlYWwpO1xuICAgICAgbWFyZ2luLXRvcDogMnB4O1xuICAgIH1cblxuICAgIC5jZC1tZW1vLXN1YmplY3Qge1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIGZvbnQtc2l6ZTogMTVweDtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmspO1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tcGFyY2htZW50LWRlZXApO1xuICAgICAgYm9yZGVyLWxlZnQ6IDRweCBzb2xpZCB2YXIoLS1icmFzcyk7XG4gICAgICBwYWRkaW5nOiA2cHggMTBweDtcbiAgICAgIGJvcmRlci1yYWRpdXM6IDRweDtcbiAgICB9XG5cbiAgICAuY2QtYnJpZWZpbmctdGV4dCB7XG4gICAgICBtYXJnaW46IDA7XG4gICAgICBmb250LXNpemU6IDE1cHg7XG4gICAgICBsaW5lLWhlaWdodDogMS41O1xuICAgICAgY29sb3I6IHZhcigtLWluayk7XG4gICAgfVxuXG4gICAgLyogLS0tLS0tLS0tLSBPVVRHT0lORyBNRU1PIERSQUZUICYgU0xPVFMgLS0tLS0tLS0tLSAqL1xuICAgIC5jZC1kcmFmdC1tZXRhIHtcbiAgICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgICAganVzdGlmeS1jb250ZW50OiBzcGFjZS1iZXR3ZWVuO1xuICAgICAgZ2FwOiA4cHg7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmstc29mdCk7XG4gICAgICBib3JkZXItYm90dG9tOiAxLjVweCBzb2xpZCByZ2JhKDI4LCAzNywgNTEsIDAuMik7XG4gICAgICBwYWRkaW5nLWJvdHRvbTogN3B4O1xuICAgICAgZmxleC13cmFwOiB3cmFwO1xuICAgIH1cblxuICAgIC5jZC1kcmFmdC1wYXBlciB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1jcmVhbSk7XG4gICAgICBib3JkZXI6IDJweCBzb2xpZCByZ2JhKDI4LCAzNywgNTEsIDAuMzUpO1xuICAgICAgYm9yZGVyLXJhZGl1czogMTBweDtcbiAgICAgIHBhZGRpbmc6IDE0cHggMTZweDtcbiAgICAgIGZvbnQtc2l6ZTogMTdweDtcbiAgICAgIGxpbmUtaGVpZ2h0OiAxLjk7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICAgIGJveC1zaGFkb3c6IGluc2V0IDAgMnB4IDZweCByZ2JhKDI4LCAzNywgNTEsIDAuMDYpO1xuICAgICAgZmxleDogMTtcbiAgICB9XG5cbiAgICAuY2Qtc2xvdCB7XG4gICAgICBkaXNwbGF5OiBpbmxpbmUtZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBqdXN0aWZ5LWNvbnRlbnQ6IGNlbnRlcjtcbiAgICAgIGdhcDogNXB4O1xuICAgICAgbWluLXdpZHRoOiAxMjJweDtcbiAgICAgIG1pbi1oZWlnaHQ6IDM2cHg7XG4gICAgICBwYWRkaW5nOiAycHggMTBweDtcbiAgICAgIG1hcmdpbjogMCAzcHg7XG4gICAgICB2ZXJ0aWNhbC1hbGlnbjogbWlkZGxlO1xuICAgICAgYm9yZGVyLXJhZGl1czogOHB4O1xuICAgICAgYm9yZGVyOiAycHggZGFzaGVkIHZhcigtLXNsYXRlLWxpZ2h0KTtcbiAgICAgIGJhY2tncm91bmQ6ICNlZmU3ZDY7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTNweDtcbiAgICAgIGZvbnQtd2VpZ2h0OiA3MDA7XG4gICAgICBjb2xvcjogdmFyKC0tc2xhdGUtbGlnaHQpO1xuICAgICAgY3Vyc29yOiBwb2ludGVyO1xuICAgICAgdHJhbnNpdGlvbjogYmFja2dyb3VuZCAwLjE1cywgYm9yZGVyLWNvbG9yIDAuMTVzLCB0cmFuc2Zvcm0gMC4xMnM7XG4gICAgfVxuXG4gICAgLmNkLXNsb3QuYWN0aXZlLXRhcmdldCB7XG4gICAgICBib3JkZXItY29sb3I6IHZhcigtLWJyYXNzKTtcbiAgICAgIGJhY2tncm91bmQ6ICNmZGYyZDY7XG4gICAgICBib3gtc2hhZG93OiAwIDAgMCAzcHggcmdiYSgyMDEsIDE1MCwgNTQsIDAuMjgpO1xuICAgIH1cblxuICAgIC5jZC1zbG90LmRyYWctb3ZlciB7XG4gICAgICBib3JkZXItc3R5bGU6IHNvbGlkO1xuICAgICAgYm9yZGVyLWNvbG9yOiB2YXIoLS10ZWFsKTtcbiAgICAgIGJhY2tncm91bmQ6ICNkOWYxZWU7XG4gICAgICB0cmFuc2Zvcm06IHNjYWxlKDEuMDQpO1xuICAgIH1cblxuICAgIC5jZC1zbG90LmZpbGxlZCB7XG4gICAgICBib3JkZXItc3R5bGU6IHNvbGlkO1xuICAgICAgYm9yZGVyLWNvbG9yOiB2YXIoLS1pbmspO1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tdGVhbCk7XG4gICAgICBjb2xvcjogdmFyKC0tY3JlYW0pO1xuICAgICAgYm94LXNoYWRvdzogMnB4IDJweCAwIHZhcigtLWluayk7XG4gICAgfVxuXG4gICAgLmNkLXNsb3QuZXJyb3Itc2hha2Uge1xuICAgICAgYm9yZGVyLWNvbG9yOiB2YXIoLS10ZXJyYWNvdHRhKTtcbiAgICAgIGJhY2tncm91bmQ6ICNmOWRjZDQ7XG4gICAgICBjb2xvcjogIzhmMmQxNjtcbiAgICAgIGFuaW1hdGlvbjogY2RTaGFrZSAwLjMycyBlYXNlO1xuICAgIH1cblxuICAgIEBrZXlmcmFtZXMgY2RTaGFrZSB7XG4gICAgICAwJSwgMTAwJSB7IHRyYW5zZm9ybTogdHJhbnNsYXRlWCgwKTsgfVxuICAgICAgMjUlIHsgdHJhbnNmb3JtOiB0cmFuc2xhdGVYKC01cHgpOyB9XG4gICAgICA3NSUgeyB0cmFuc2Zvcm06IHRyYW5zbGF0ZVgoNXB4KTsgfVxuICAgIH1cblxuICAgIC5jZC1zbG90LWhpbnRzIHtcbiAgICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgICBmbGV4LWRpcmVjdGlvbjogY29sdW1uO1xuICAgICAgZ2FwOiA0cHg7XG4gICAgICBmb250LXNpemU6IDEzcHg7XG4gICAgICBjb2xvcjogdmFyKC0taW5rLXNvZnQpO1xuICAgICAgYmFja2dyb3VuZDogcmdiYSgyMzYsIDIyNSwgMjAzLCAwLjcpO1xuICAgICAgYm9yZGVyLXJhZGl1czogOHB4O1xuICAgICAgcGFkZGluZzogOHB4IDEwcHg7XG4gICAgICBib3JkZXI6IDFweCBzb2xpZCByZ2JhKDI4LCAzNywgNTEsIDAuMTgpO1xuICAgIH1cblxuICAgIC5jZC1kcmFmdC1mb290ZXIge1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBqdXN0aWZ5LWNvbnRlbnQ6IHNwYWNlLWJldHdlZW47XG4gICAgICBnYXA6IDEwcHg7XG4gICAgICBwYWRkaW5nOiAxMHB4IDE0cHg7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1wYXJjaG1lbnQtZGVlcCk7XG4gICAgICBib3JkZXItdG9wOiAycHggc29saWQgdmFyKC0taW5rKTtcbiAgICAgIGZsZXgtc2hyaW5rOiAwO1xuICAgICAgZmxleC13cmFwOiB3cmFwO1xuICAgIH1cblxuICAgIC5jZC1oZWxwZXItdGlwIHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgY29sb3I6IHZhcigtLWluay1zb2Z0KTtcbiAgICB9XG5cbiAgICAvKiAtLS0tLS0tLS0tIFNUQU1QIE9WRVJMQVkgLS0tLS0tLS0tLSAqL1xuICAgIC5jZC1zdGFtcCB7XG4gICAgICBwb3NpdGlvbjogYWJzb2x1dGU7XG4gICAgICB0b3A6IDUycHg7XG4gICAgICByaWdodDogMThweDtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxNXB4O1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIHBhZGRpbmc6IDZweCAxMnB4O1xuICAgICAgYm9yZGVyOiAzcHggc29saWQgdmFyKC0tdGVhbCk7XG4gICAgICBjb2xvcjogdmFyKC0tdGVhbCk7XG4gICAgICBib3JkZXItcmFkaXVzOiA2cHg7XG4gICAgICBiYWNrZ3JvdW5kOiByZ2JhKDI1NSwgMjUyLCAyNDUsIDAuOTIpO1xuICAgICAgdHJhbnNmb3JtOiByb3RhdGUoLThkZWcpIHNjYWxlKDEpO1xuICAgICAgcG9pbnRlci1ldmVudHM6IG5vbmU7XG4gICAgICBhbmltYXRpb246IGNkU3RhbXBTbGFtIDAuMjRzIGN1YmljLWJlemllcigwLjIsIDAuOSwgMC4zLCAxLjE1KTtcbiAgICAgIHotaW5kZXg6IDU7XG4gICAgfVxuXG4gICAgLmNkLXN0YW1wLm1pc21hdGNoIHtcbiAgICAgIGJvcmRlci1jb2xvcjogdmFyKC0tdGVycmFjb3R0YSk7XG4gICAgICBjb2xvcjogdmFyKC0tdGVycmFjb3R0YSk7XG4gICAgfVxuXG4gICAgQGtleWZyYW1lcyBjZFN0YW1wU2xhbSB7XG4gICAgICAwJSB7IG9wYWNpdHk6IDA7IHRyYW5zZm9ybTogcm90YXRlKC0xNmRlZykgc2NhbGUoMS45KTsgfVxuICAgICAgMTAwJSB7IG9wYWNpdHk6IDE7IHRyYW5zZm9ybTogcm90YXRlKC04ZGVnKSBzY2FsZSgxKTsgfVxuICAgIH1cblxuICAgIC8qIC0tLS0tLS0tLS0gV09SRCBCQU5LIFRSQVkgLS0tLS0tLS0tLSAqL1xuICAgIC5jZC13b3JkYmFuayB7XG4gICAgICBiYWNrZ3JvdW5kOiByZ2JhKDI0LCAzNSwgNDgsIDAuOTUpO1xuICAgICAgYm9yZGVyOiAyLjVweCBzb2xpZCB2YXIoLS1pbmspO1xuICAgICAgYm9yZGVyLXJhZGl1czogMTJweDtcbiAgICAgIGJveC1zaGFkb3c6IHZhcigtLXNoYWRvdy1pbmspO1xuICAgICAgcGFkZGluZzogOXB4IDEycHg7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgZmxleC1kaXJlY3Rpb246IGNvbHVtbjtcbiAgICAgIGdhcDogN3B4O1xuICAgICAgZmxleC1zaHJpbms6IDA7XG4gICAgfVxuXG4gICAgLmNkLXdvcmRiYW5rLWhlYWQge1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgICBqdXN0aWZ5LWNvbnRlbnQ6IHNwYWNlLWJldHdlZW47XG4gICAgICBnYXA6IDEwcHg7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIGNvbG9yOiAjYzVkNGUzO1xuICAgICAgZmxleC13cmFwOiB3cmFwO1xuICAgIH1cblxuICAgIC5jZC13b3JkYmFuay1jYXJkcyB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IHN0cmV0Y2g7XG4gICAgICBqdXN0aWZ5LWNvbnRlbnQ6IGNlbnRlcjtcbiAgICAgIGdhcDogMTBweDtcbiAgICAgIGZsZXgtd3JhcDogd3JhcDtcbiAgICB9XG5cbiAgICAuY2Qtd29yZC1jYXJkIHtcbiAgICAgIHBvc2l0aW9uOiByZWxhdGl2ZTtcbiAgICAgIGJhY2tncm91bmQ6IHZhcigtLXBhcmNobWVudCk7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICAgIGJvcmRlcjogMnB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBib3JkZXItcmFkaXVzOiA5cHg7XG4gICAgICBwYWRkaW5nOiA3cHggMTBweDtcbiAgICAgIG1pbi13aWR0aDogMTI4cHg7XG4gICAgICBtaW4taGVpZ2h0OiA0NHB4O1xuICAgICAgYm94LXNoYWRvdzogMnB4IDJweCAwIHZhcigtLWluayk7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IGNlbnRlcjtcbiAgICAgIGp1c3RpZnktY29udGVudDogc3BhY2UtYmV0d2VlbjtcbiAgICAgIGdhcDogOHB4O1xuICAgICAgY3Vyc29yOiBncmFiO1xuICAgICAgdHJhbnNpdGlvbjogdHJhbnNmb3JtIDAuMTJzIGVhc2UsIGJhY2tncm91bmQgMC4xMnMgZWFzZSwgYm94LXNoYWRvdyAwLjEycyBlYXNlO1xuICAgIH1cblxuICAgIC5jZC13b3JkLWNhcmQ6aG92ZXIge1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tY3JlYW0pO1xuICAgICAgdHJhbnNmb3JtOiB0cmFuc2xhdGVZKC0ycHgpO1xuICAgICAgYm94LXNoYWRvdzogM3B4IDRweCAwIHZhcigtLWluayk7XG4gICAgfVxuXG4gICAgLmNkLXdvcmQtY2FyZC51c2VkIHtcbiAgICAgIG9wYWNpdHk6IDAuNDg7XG4gICAgICBiYWNrZ3JvdW5kOiAjY2ZjNmI0O1xuICAgICAgY3Vyc29yOiBkZWZhdWx0O1xuICAgICAgdHJhbnNmb3JtOiBub25lO1xuICAgIH1cblxuICAgIC5jZC13b3JkLW1haW4ge1xuICAgICAgZGlzcGxheTogZmxleDtcbiAgICAgIGZsZXgtZGlyZWN0aW9uOiBjb2x1bW47XG4gICAgICB0ZXh0LWFsaWduOiBsZWZ0O1xuICAgICAgcG9pbnRlci1ldmVudHM6IG5vbmU7XG4gICAgfVxuXG4gICAgLmNkLXdvcmQtdGV4dCB7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTNweDtcbiAgICAgIGZvbnQtd2VpZ2h0OiA3MDA7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICB9XG5cbiAgICAuY2Qtd29yZC1wb3Mge1xuICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgY29sb3I6IHZhcigtLXRlYWwpO1xuICAgICAgZm9udC1zdHlsZTogaXRhbGljO1xuICAgIH1cblxuICAgIC5jZC1nbG9zcy1idG4ge1xuICAgICAgd2lkdGg6IDI4cHg7XG4gICAgICBoZWlnaHQ6IDI4cHg7XG4gICAgICBib3JkZXItcmFkaXVzOiA1MCU7XG4gICAgICBib3JkZXI6IDEuNXB4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1wYXJjaG1lbnQtZGVlcCk7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMnB4O1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIGN1cnNvcjogcG9pbnRlcjtcbiAgICAgIGRpc3BsYXk6IGlubGluZS1mbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IGNlbnRlcjtcbiAgICAgIGp1c3RpZnktY29udGVudDogY2VudGVyO1xuICAgICAgZmxleC1zaHJpbms6IDA7XG4gICAgfVxuXG4gICAgLmNkLWdsb3NzLWJ0bjpob3ZlcixcbiAgICAuY2QtZ2xvc3MtYnRuLmFjdGl2ZSB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS1icmFzcyk7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICB9XG5cbiAgICAvKiAtLS0tLS0tLS0tIFZPQ0FCVUxBUlkgR0xPU1MgVE9PTFRJUCAtLS0tLS0tLS0tICovXG4gICAgLmNkLXRvb2x0aXAge1xuICAgICAgcG9zaXRpb246IGZpeGVkO1xuICAgICAgei1pbmRleDogNjA7XG4gICAgICB3aWR0aDogbWluKDMzMHB4LCBjYWxjKDEwMHZ3IC0gMjRweCkpO1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tY3JlYW0pO1xuICAgICAgYm9yZGVyOiAyLjVweCBzb2xpZCB2YXIoLS1pbmspO1xuICAgICAgYm9yZGVyLXJhZGl1czogMTFweDtcbiAgICAgIGJveC1zaGFkb3c6IDVweCA1cHggMCByZ2JhKDIwLCAyOCwgMzgsIDAuOTIpO1xuICAgICAgcGFkZGluZzogMTJweCAxNHB4O1xuICAgICAgcG9pbnRlci1ldmVudHM6IGF1dG87XG4gICAgICBhbmltYXRpb246IGNkRmFkZUluIDAuMTJzIGVhc2U7XG4gICAgfVxuXG4gICAgQGtleWZyYW1lcyBjZEZhZGVJbiB7XG4gICAgICBmcm9tIHsgb3BhY2l0eTogMDsgdHJhbnNmb3JtOiB0cmFuc2xhdGVZKDRweCk7IH1cbiAgICAgIHRvIHsgb3BhY2l0eTogMTsgdHJhbnNmb3JtOiB0cmFuc2xhdGVZKDApOyB9XG4gICAgfVxuXG4gICAgLmNkLXRvb2x0aXAtaGVhZCB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IGJhc2VsaW5lO1xuICAgICAganVzdGlmeS1jb250ZW50OiBzcGFjZS1iZXR3ZWVuO1xuICAgICAgZ2FwOiA4cHg7XG4gICAgICBib3JkZXItYm90dG9tOiAxLjVweCBzb2xpZCByZ2JhKDI4LCAzNywgNTEsIDAuMTgpO1xuICAgICAgcGFkZGluZy1ib3R0b206IDZweDtcbiAgICAgIG1hcmdpbi1ib3R0b206IDZweDtcbiAgICB9XG5cbiAgICAuY2QtdG9vbHRpcC13b3JkIHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxNnB4O1xuICAgICAgZm9udC13ZWlnaHQ6IDcwMDtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmspO1xuICAgIH1cblxuICAgIC5jZC10b29sdGlwLXBvcyB7XG4gICAgICBmb250LWZhbWlseTogJ1NwYWNlTW9ubycsIG1vbm9zcGFjZTtcbiAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIGNvbG9yOiB2YXIoLS10ZWFsKTtcbiAgICAgIHRleHQtdHJhbnNmb3JtOiB1cHBlcmNhc2U7XG4gICAgfVxuXG4gICAgLmNkLXRvb2x0aXAtZGVmIHtcbiAgICAgIG1hcmdpbjogMCAwIDZweDtcbiAgICAgIGZvbnQtc2l6ZTogMTRweDtcbiAgICAgIGxpbmUtaGVpZ2h0OiAxLjQ7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICB9XG5cbiAgICAuY2QtdG9vbHRpcC1oaW50IHtcbiAgICAgIG1hcmdpbjogMDtcbiAgICAgIGZvbnQtc2l6ZTogMTNweDtcbiAgICAgIGxpbmUtaGVpZ2h0OiAxLjM1O1xuICAgICAgY29sb3I6IHZhcigtLWluay1zb2Z0KTtcbiAgICAgIGJhY2tncm91bmQ6IHZhcigtLXBhcmNobWVudCk7XG4gICAgICBwYWRkaW5nOiA2cHggOHB4O1xuICAgICAgYm9yZGVyLXJhZGl1czogNnB4O1xuICAgICAgYm9yZGVyLWxlZnQ6IDNweCBzb2xpZCB2YXIoLS1icmFzcyk7XG4gICAgfVxuXG4gICAgLyogLS0tLS0tLS0tLSBPVVRDT01FIE1PREFMIChTVUNDRVNTIC8gTUlTVU5ERVJTVEFORElORyAvIENIQVBURVIgQ09NUExFVEUpIC0tLS0tLS0tLS0gKi9cbiAgICAuY2QtbW9kYWwtYmFja2Ryb3Age1xuICAgICAgcG9zaXRpb246IGZpeGVkO1xuICAgICAgaW5zZXQ6IDA7XG4gICAgICB6LWluZGV4OiA1MDtcbiAgICAgIGJhY2tncm91bmQ6IHJnYmEoMTQsIDIxLCAzMCwgMC43Mik7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgYWxpZ24taXRlbXM6IGNlbnRlcjtcbiAgICAgIGp1c3RpZnktY29udGVudDogY2VudGVyO1xuICAgICAgcGFkZGluZzogMTZweDtcbiAgICAgIHBvaW50ZXItZXZlbnRzOiBhdXRvO1xuICAgIH1cblxuICAgIC5jZC1tb2RhbCB7XG4gICAgICB3aWR0aDogbWluKDYyMHB4LCAxMDAlKTtcbiAgICAgIG1heC1oZWlnaHQ6IGNhbGMoMTAwZHZoIC0gMzJweCk7XG4gICAgICBvdmVyZmxvdy15OiBhdXRvO1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tcGFyY2htZW50KTtcbiAgICAgIGJvcmRlcjogM3B4IHNvbGlkIHZhcigtLWluayk7XG4gICAgICBib3JkZXItcmFkaXVzOiAxNHB4O1xuICAgICAgYm94LXNoYWRvdzogNnB4IDZweCAwIHJnYmEoMTQsIDIwLCAyOCwgMC45NSk7XG4gICAgICBwYWRkaW5nOiAxOHB4IDIwcHg7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgZmxleC1kaXJlY3Rpb246IGNvbHVtbjtcbiAgICAgIGdhcDogMTJweDtcbiAgICAgIGFuaW1hdGlvbjogY2RGYWRlSW4gMC4xNnMgZWFzZTtcbiAgICB9XG5cbiAgICAuY2QtbW9kYWwtYmFubmVyIHtcbiAgICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgICAganVzdGlmeS1jb250ZW50OiBzcGFjZS1iZXR3ZWVuO1xuICAgICAgZ2FwOiAxMHB4O1xuICAgICAgcGFkZGluZzogOHB4IDEycHg7XG4gICAgICBib3JkZXItcmFkaXVzOiA4cHg7XG4gICAgICBib3JkZXI6IDJweCBzb2xpZCB2YXIoLS1pbmspO1xuICAgICAgZm9udC1mYW1pbHk6ICdTcGFjZU1vbm8nLCBtb25vc3BhY2U7XG4gICAgICBmb250LXNpemU6IDEycHg7XG4gICAgICBmb250LXdlaWdodDogNzAwO1xuICAgIH1cblxuICAgIC5jZC1tb2RhbC1iYW5uZXIuc3VjY2VzcyB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS10ZWFsKTtcbiAgICAgIGNvbG9yOiB2YXIoLS1jcmVhbSk7XG4gICAgfVxuXG4gICAgLmNkLW1vZGFsLWJhbm5lci5taXNtYXRjaCB7XG4gICAgICBiYWNrZ3JvdW5kOiB2YXIoLS10ZXJyYWNvdHRhKTtcbiAgICAgIGNvbG9yOiB2YXIoLS1jcmVhbSk7XG4gICAgfVxuXG4gICAgLmNkLW1vZGFsLWJhbm5lci51cGdyYWRlIHtcbiAgICAgIGJhY2tncm91bmQ6IHZhcigtLWJyYXNzKTtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmspO1xuICAgIH1cblxuICAgIC5jZC1tb2RhbC1yZXBseSB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAgZ2FwOiAxNHB4O1xuICAgICAgYWxpZ24taXRlbXM6IGZsZXgtc3RhcnQ7XG4gICAgfVxuXG4gICAgLmNkLW1vZGFsLXRpdGxlIHtcbiAgICAgIG1hcmdpbjogMCAwIDZweDtcbiAgICAgIGZvbnQtc2l6ZTogMjBweDtcbiAgICAgIGNvbG9yOiB2YXIoLS1pbmspO1xuICAgIH1cblxuICAgIC5jZC1tb2RhbC1ib2R5IHtcbiAgICAgIG1hcmdpbjogMDtcbiAgICAgIGZvbnQtc2l6ZTogMTVweDtcbiAgICAgIGxpbmUtaGVpZ2h0OiAxLjU7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICB9XG5cbiAgICAuY2QtaW5zaWdodC1ib3gge1xuICAgICAgYmFja2dyb3VuZDogdmFyKC0tY3JlYW0pO1xuICAgICAgYm9yZGVyOiAycHggc29saWQgdmFyKC0taW5rKTtcbiAgICAgIGJvcmRlci1sZWZ0OiA1cHggc29saWQgdmFyKC0tYnJhc3MpO1xuICAgICAgYm9yZGVyLXJhZGl1czogOHB4O1xuICAgICAgcGFkZGluZzogMTBweCAxMnB4O1xuICAgICAgZm9udC1zaXplOiAxNHB4O1xuICAgICAgbGluZS1oZWlnaHQ6IDEuNDU7XG4gICAgICBjb2xvcjogdmFyKC0taW5rKTtcbiAgICB9XG5cbiAgICAuY2QtaW5zaWdodC1ib3ggc3Ryb25nIHtcbiAgICAgIGZvbnQtZmFtaWx5OiAnU3BhY2VNb25vJywgbW9ub3NwYWNlO1xuICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgdGV4dC10cmFuc2Zvcm06IHVwcGVyY2FzZTtcbiAgICAgIGNvbG9yOiB2YXIoLS1zbGF0ZSk7XG4gICAgICBkaXNwbGF5OiBibG9jaztcbiAgICAgIG1hcmdpbi1ib3R0b206IDNweDtcbiAgICB9XG5cbiAgICAuY2QtbW9kYWwtYWN0aW9ucyB7XG4gICAgICBkaXNwbGF5OiBmbGV4O1xuICAgICAganVzdGlmeS1jb250ZW50OiBmbGV4LWVuZDtcbiAgICAgIGdhcDogMTBweDtcbiAgICAgIGZsZXgtd3JhcDogd3JhcDtcbiAgICAgIG1hcmdpbi10b3A6IDRweDtcbiAgICB9XG5cbiAgICAvKiAtLS0tLS0tLS0tIFJFU1BPTlNJVkUgQlJFQUtQT0lOVFMgLS0tLS0tLS0tLSAqL1xuICAgIEBtZWRpYSAobWF4LXdpZHRoOiA5MDBweCkge1xuICAgICAgLmNkLWNoYXB0ZXItZ3JpZCB7XG4gICAgICAgIGdyaWQtdGVtcGxhdGUtY29sdW1uczogMWZyO1xuICAgICAgfVxuICAgICAgLmNkLWRlc2stbWFpbiB7XG4gICAgICAgIGdyaWQtdGVtcGxhdGUtY29sdW1uczogMWZyIDFmcjtcbiAgICAgICAgZ2FwOiA4cHg7XG4gICAgICB9XG4gICAgICAuY2QtcG9ydHJhaXQtZnJhbWUge1xuICAgICAgICB3aWR0aDogNTRweDtcbiAgICAgICAgaGVpZ2h0OiA1NHB4O1xuICAgICAgfVxuICAgICAgLmNkLWRyYWZ0LXBhcGVyIHtcbiAgICAgICAgZm9udC1zaXplOiAxNXB4O1xuICAgICAgICBsaW5lLWhlaWdodDogMS43NTtcbiAgICAgICAgcGFkZGluZzogMTBweCAxMnB4O1xuICAgICAgfVxuICAgICAgLmNkLWJyaWVmaW5nLXRleHQge1xuICAgICAgICBmb250LXNpemU6IDE0cHg7XG4gICAgICB9XG4gICAgICAuY2Qtd29yZC1jYXJkIHtcbiAgICAgICAgbWluLXdpZHRoOiAxMDZweDtcbiAgICAgICAgcGFkZGluZzogNXB4IDhweDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBAbWVkaWEgKG1heC13aWR0aDogNjYwcHgpIHtcbiAgICAgIC5jZC1kZXNrLW1haW4ge1xuICAgICAgICBncmlkLXRlbXBsYXRlLWNvbHVtbnM6IDFmcjtcbiAgICAgICAgb3ZlcmZsb3cteTogYXV0bztcbiAgICAgIH1cbiAgICAgIC5jZC1wYW5lbCB7XG4gICAgICAgIG92ZXJmbG93OiB2aXNpYmxlO1xuICAgICAgfVxuICAgICAgLmNkLXBhbmVsLWJvZHkge1xuICAgICAgICBvdmVyZmxvdzogdmlzaWJsZTtcbiAgICAgIH1cbiAgICAgIC5jZC1odWQtdGl0bGUge1xuICAgICAgICBmb250LXNpemU6IDE1cHg7XG4gICAgICB9XG4gICAgfVxuXG4gICAgQG1lZGlhIChtYXgtaGVpZ2h0OiA0NTBweCkge1xuICAgICAgLyogQ29tcGFjdCBwaG9uZSBsYW5kc2NhcGUgKDg0NHgzOTApICovXG4gICAgICAuY2Qtc2hlbGwge1xuICAgICAgICBwYWRkaW5nOiA0cHggOHB4O1xuICAgICAgICBnYXA6IDVweDtcbiAgICAgIH1cbiAgICAgIC5jZC1odWQge1xuICAgICAgICBwYWRkaW5nOiAzcHggOHB4O1xuICAgICAgICBnYXA6IDZweDtcbiAgICAgICAgZmxleC13cmFwOiBub3dyYXA7XG4gICAgICB9XG4gICAgICAuY2QtYmFkZ2Utc2VhbCxcbiAgICAgIC5jZC1odWQtc3ViIHtcbiAgICAgICAgZGlzcGxheTogbm9uZTtcbiAgICAgIH1cbiAgICAgIC5jZC1odWQtdGl0bGUge1xuICAgICAgICBmb250LXNpemU6IDE0cHg7XG4gICAgICB9XG4gICAgICAuY2Qtc3RhdC1waWxsIHtcbiAgICAgICAgcGFkZGluZzogMnB4IDZweDtcbiAgICAgICAgZm9udC1zaXplOiAxMHB4O1xuICAgICAgfVxuICAgICAgLmNkLWJ0biB7XG4gICAgICAgIG1pbi1oZWlnaHQ6IDI4cHg7XG4gICAgICAgIHBhZGRpbmc6IDNweCA5cHg7XG4gICAgICAgIGZvbnQtc2l6ZTogMTBweDtcbiAgICAgIH1cbiAgICAgIC5jZC1wYW5lbC1oZWFkZXIge1xuICAgICAgICBwYWRkaW5nOiA0cHggOHB4O1xuICAgICAgfVxuICAgICAgLmNkLXBhbmVsLWJvZHkge1xuICAgICAgICBwYWRkaW5nOiA2cHggOHB4O1xuICAgICAgICBnYXA6IDVweDtcbiAgICAgIH1cbiAgICAgIC5jZC1wb3J0cmFpdC1mcmFtZSB7XG4gICAgICAgIHdpZHRoOiAzOHB4O1xuICAgICAgICBoZWlnaHQ6IDM4cHg7XG4gICAgICB9XG4gICAgICAuY2Qtc2VuZGVyLW5hbWUge1xuICAgICAgICBmb250LXNpemU6IDE0cHg7XG4gICAgICB9XG4gICAgICAuY2Qtc2VuZGVyLWRlcHQge1xuICAgICAgICBmb250LXNpemU6IDEwcHg7XG4gICAgICB9XG4gICAgICAuY2Qtc2VuZGVyLXJvdyB7XG4gICAgICAgIHBhZGRpbmctYm90dG9tOiA0cHg7XG4gICAgICAgIGdhcDogOHB4O1xuICAgICAgfVxuICAgICAgLmNkLW1lbW8tc3ViamVjdCB7XG4gICAgICAgIGZvbnQtc2l6ZTogMTJweDtcbiAgICAgICAgcGFkZGluZzogNHB4IDdweDtcbiAgICAgIH1cbiAgICAgIC5jZC1icmllZmluZy10ZXh0IHtcbiAgICAgICAgZm9udC1zaXplOiAxMnB4O1xuICAgICAgICBsaW5lLWhlaWdodDogMS4zNTtcbiAgICAgIH1cbiAgICAgIC5jZC1kcmFmdC1tZXRhLFxuICAgICAgLmNkLWhlbHBlci10aXAsXG4gICAgICAuY2Qtd29yZGJhbmstaGVhZCB7XG4gICAgICAgIGRpc3BsYXk6IG5vbmU7XG4gICAgICB9XG4gICAgICAuY2QtZHJhZnQtcGFwZXIge1xuICAgICAgICBmb250LXNpemU6IDEzcHg7XG4gICAgICAgIGxpbmUtaGVpZ2h0OiAxLjU1O1xuICAgICAgICBwYWRkaW5nOiA2cHggOXB4O1xuICAgICAgfVxuICAgICAgLmNkLXNsb3Qge1xuICAgICAgICBtaW4td2lkdGg6IDg0cHg7XG4gICAgICAgIG1pbi1oZWlnaHQ6IDI0cHg7XG4gICAgICAgIHBhZGRpbmc6IDFweCA3cHg7XG4gICAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIH1cbiAgICAgIC5jZC1zbG90LWhpbnRzIHtcbiAgICAgICAgZm9udC1zaXplOiAxMXB4O1xuICAgICAgICBwYWRkaW5nOiA0cHggN3B4O1xuICAgICAgICBnYXA6IDJweDtcbiAgICAgIH1cbiAgICAgIC5jZC1kcmFmdC1mb290ZXIge1xuICAgICAgICBwYWRkaW5nOiA0cHggOHB4O1xuICAgICAgICBqdXN0aWZ5LWNvbnRlbnQ6IGZsZXgtZW5kO1xuICAgICAgfVxuICAgICAgLmNkLXdvcmRiYW5rIHtcbiAgICAgICAgcGFkZGluZzogNXB4IDhweDtcbiAgICAgICAgZ2FwOiA0cHg7XG4gICAgICB9XG4gICAgICAuY2Qtd29yZGJhbmstY2FyZHMge1xuICAgICAgICBnYXA6IDZweDtcbiAgICAgIH1cbiAgICAgIC5jZC13b3JkLWNhcmQge1xuICAgICAgICBtaW4taGVpZ2h0OiAzNHB4O1xuICAgICAgICBtaW4td2lkdGg6IDk2cHg7XG4gICAgICAgIHBhZGRpbmc6IDNweCA3cHg7XG4gICAgICB9XG4gICAgICAuY2Qtd29yZC10ZXh0IHtcbiAgICAgICAgZm9udC1zaXplOiAxMnB4O1xuICAgICAgfVxuICAgICAgLmNkLWdsb3NzLWJ0biB7XG4gICAgICAgIHdpZHRoOiAyNHB4O1xuICAgICAgICBoZWlnaHQ6IDI0cHg7XG4gICAgICAgIGZvbnQtc2l6ZTogMTFweDtcbiAgICAgIH1cbiAgICAgIC5jZC10aXRsZS1jYXJkIHtcbiAgICAgICAgcGFkZGluZzogMTJweCAxNnB4O1xuICAgICAgfVxuICAgICAgLmNkLW1pbmktcG9ydHJhaXQge1xuICAgICAgICB3aWR0aDogMzhweDtcbiAgICAgICAgaGVpZ2h0OiAzOHB4O1xuICAgICAgfVxuICAgIH1cbiAgYDtcbiAgZG9jdW1lbnQuaGVhZC5hcHBlbmRDaGlsZChzdHlsZSk7XG59XG4iLCAiaW1wb3J0IHsgY2l2aWNBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgQ2FudmFzQmFja2Ryb3AgfSBmcm9tICcuL2NhbnZhc0JhY2tkcm9wJztcbmltcG9ydCB7IENIQVBURVJTIH0gZnJvbSAnLi9kYXRhL2NoYXB0ZXJzJztcbmltcG9ydCB7IENIQVJBQ1RFUlMsIFZPQ0FCVUxBUlkgfSBmcm9tICcuL2RhdGEvdm9jYWInO1xuaW1wb3J0IHsgYmluZEF1dG9TYXZlLCBERUZBVUxUX1NBVkUsIGh5ZHJhdGVTYXZlU3RhdGUsIHBlcnNpc3RTYXZlU3RhdGUgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUge1xuICBDaGFwdGVyRGF0YSxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIE1lbW9EYXRhLFxuICBNaXN1bmRlcnN0YW5kaW5nRW50cnksXG4gIFNhdmVTdGF0ZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBpbmplY3RTdHlsZXMgfSBmcm9tICcuL3VpL3N0eWxlcyc7XG5cbmludGVyZmFjZSBPdXRjb21lTW9kYWxTdGF0ZSB7XG4gIGtpbmQ6ICdzdWNjZXNzJyB8ICdtaXNtYXRjaCc7XG4gIGhlYWRsaW5lOiBzdHJpbmc7XG4gIHJlcGx5VGV4dDogc3RyaW5nO1xuICBpbnNpZ2h0TGFiZWw6IHN0cmluZztcbiAgaW5zaWdodFRleHQ6IHN0cmluZztcbiAgcmVzcG9uZGVySWQ6IE1lbW9EYXRhWydyZWNpcGllbnRJZCddO1xuICBwb2ludHNFYXJuZWQ/OiBudW1iZXI7XG4gIHdyb25nU2xvdElkPzogc3RyaW5nO1xufVxuXG5jbGFzcyBDaXZpY0Rpc3BhdGNoQXBwIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiYWNrZHJvcDogQ2FudmFzQmFja2Ryb3A7XG4gIHByaXZhdGUgc2F2ZTogU2F2ZVN0YXRlID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBhY3RpdmVDaGFwdGVySW5kZXggPSAwO1xuICBwcml2YXRlIGFjdGl2ZU1lbW9JbmRleCA9IDA7XG5cbiAgLyoqIE1hcCBvZiBzbG90SWQgLT4gd29yZElkICovXG4gIHByaXZhdGUgc2xvdFZhbHVlczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgbnVsbD4gPSB7fTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFNsb3RJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYXR0ZW1wdHNPbkN1cnJlbnRNZW1vID0gMDtcbiAgcHJpdmF0ZSBzdGFtcFRleHQ6IHsgbGFiZWw6IHN0cmluZzsgaXNNaXNtYXRjaDogYm9vbGVhbiB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgb3V0Y29tZU1vZGFsOiBPdXRjb21lTW9kYWxTdGF0ZSB8IG51bGwgPSBudWxsO1xuXG4gIC8qKiBBY3RpdmUgZmxvYXRpbmcgdG9vbHRpcCBzdGF0ZSAqL1xuICBwcml2YXRlIHRvb2x0aXBXb3JkSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHRvb2x0aXBBbmNob3JSZWN0OiBET01SZWN0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdG9vbHRpcFBpbm5lZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1dvcmRJZDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLnJvb3QgPSByb290O1xuICAgIHRoaXMuYmFja2Ryb3AgPSBuZXcgQ2FudmFzQmFja2Ryb3AoY2FudmFzKTtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICBpbmplY3RTdHlsZXMoKTtcbiAgfVxuXG4gIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoW1xuICAgICAgZG9jdW1lbnQuZm9udHM/LnJlYWR5LmNhdGNoKCgpID0+IHVuZGVmaW5lZCksXG4gICAgICBjaXZpY0F1ZGlvLmluaXQoKS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpLFxuICAgICAgaHlkcmF0ZVNhdmVTdGF0ZSgpLnRoZW4oKHMpID0+IHtcbiAgICAgICAgdGhpcy5zYXZlID0gcztcbiAgICAgIH0pLFxuICAgIF0pO1xuXG4gICAgYmluZEF1dG9TYXZlKCgpID0+IHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5iaW5kR2xvYmFsRXZlbnRzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMuYmFja2Ryb3Auc2V0TW9kZSh0aGlzLnNjcmVlbiwgdGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZUlkcyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEdsb2JhbEV2ZW50cygpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICh0aGlzLnRvb2x0aXBXb3JkSWQpIHtcbiAgICAgICAgICB0aGlzLmhpZGVUb29sdGlwKHRydWUpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLm91dGNvbWVNb2RhbCkge1xuICAgICAgICBjb25zdCBtZW1vID0gdGhpcy5nZXRDdXJyZW50TWVtbygpO1xuICAgICAgICBpZiAoIW1lbW8pIHJldHVybjtcbiAgICAgICAgY29uc3QgbnVtID0gTnVtYmVyKGUua2V5KTtcbiAgICAgICAgaWYgKG51bSA+PSAxICYmIG51bSA8PSBtZW1vLndvcmRCYW5rSWRzLmxlbmd0aCkge1xuICAgICAgICAgIGNpdmljQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLnBsYWNlV29yZEluQWN0aXZlU2xvdChtZW1vLndvcmRCYW5rSWRzW251bSAtIDFdKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInICYmIHRoaXMuYXJlQWxsU2xvdHNGaWxsZWQoKSkge1xuICAgICAgICAgIGNpdmljQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLmRpc3BhdGNoQ3VycmVudE1lbW8oKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQ2xvc2UgcGlubmVkIHRvb2x0aXAgd2hlbiBjbGlja2luZyBvdXRzaWRlXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy50b29sdGlwV29yZElkKSByZXR1cm47XG4gICAgICBjb25zdCB0YXJnZXQgPSBlLnRhcmdldCBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgICBpZiAodGFyZ2V0Py5jbG9zZXN0KCcuY2QtdG9vbHRpcCcpIHx8IHRhcmdldD8uY2xvc2VzdCgnLmNkLWdsb3NzLWJ0bicpKSByZXR1cm47XG4gICAgICB0aGlzLmhpZGVUb29sdGlwKHRydWUpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50Q2hhcHRlcigpOiBDaGFwdGVyRGF0YSB8IG51bGwge1xuICAgIHJldHVybiBDSEFQVEVSU1t0aGlzLmFjdGl2ZUNoYXB0ZXJJbmRleF0gPz8gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudE1lbW8oKTogTWVtb0RhdGEgfCBudWxsIHtcbiAgICBjb25zdCBjaCA9IHRoaXMuZ2V0Q3VycmVudENoYXB0ZXIoKTtcbiAgICByZXR1cm4gY2g/Lm1lbW9zW3RoaXMuYWN0aXZlTWVtb0luZGV4XSA/PyBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBhcmVBbGxTbG90c0ZpbGxlZCgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtZW1vID0gdGhpcy5nZXRDdXJyZW50TWVtbygpO1xuICAgIGlmICghbWVtbykgcmV0dXJuIGZhbHNlO1xuICAgIHJldHVybiBtZW1vLnNsb3RzLmV2ZXJ5KChzKSA9PiBCb29sZWFuKHRoaXMuc2xvdFZhbHVlc1tzLmlkXSkpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjaCA9IHRoaXMuZ2V0Q3VycmVudENoYXB0ZXIoKTtcbiAgICBjb25zdCBtZW1vID0gdGhpcy5nZXRDdXJyZW50TWVtbygpO1xuICAgIGNvbnN0IGZpbGxlZCA9IG1lbW9cbiAgICAgID8gbWVtby5zbG90cy5maWx0ZXIoKHMpID0+IEJvb2xlYW4odGhpcy5zbG90VmFsdWVzW3MuaWRdKSkubGVuZ3RoXG4gICAgICA6IDA7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4gPT09ICdvdmVydmlldycgfHwgdGhpcy5zY3JlZW4gPT09ICdjaGFwdGVyX2NvbXBsZXRlJyA/ICdwbGF5aW5nJyA6IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2F2ZS5jaXZpY1RydXN0LFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBjaXZpY1RydXN0OiB0aGlzLnNhdmUuY2l2aWNUcnVzdCxcbiAgICAgIGNsYXJpdHlTdHJlYWs6IHRoaXMuc2F2ZS5jbGFyaXR5U3RyZWFrLFxuICAgICAgY2hhcHRlckluZGV4OiB0aGlzLmFjdGl2ZUNoYXB0ZXJJbmRleCxcbiAgICAgIG1lbW9JbmRleDogdGhpcy5hY3RpdmVNZW1vSW5kZXgsXG4gICAgICBzbG90c0ZpbGxlZDogZmlsbGVkLFxuICAgICAgc2xvdHNUb3RhbDogbWVtbyA/IG1lbW8uc2xvdHMubGVuZ3RoIDogMCxcbiAgICAgIHVubG9ja2VkVXBncmFkZXM6IHRoaXMuc2F2ZS51bmxvY2tlZFVwZ3JhZGVJZHMubGVuZ3RoLFxuICAgICAgbWFzdGVyZWRXb3JkczogdGhpcy5zYXZlLm1hc3RlcmVkV29yZElkcy5sZW5ndGgsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgcm9sZTogJ0p1bmlvciBDaXR5IEZlbGxvdycsXG4gICAgICAgIGFjdGl2ZUNoYXB0ZXJJZDogY2g/LmlkID8/IG51bGwsXG4gICAgICAgIGFjdGl2ZU1lbW9JZDogbWVtbz8uaWQgPz8gbnVsbCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKSB7XG4gICAgICAgIHJldHVybiBzZWxmLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuYmFja2Ryb3Auc3RlcChkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpIHtcbiAgICAgICAgc2VsZi5iYWNrZHJvcC5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLmJhY2tkcm9wLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0V29yZEZvck5leHRTbG90KHdvcmRJZDogc3RyaW5nKSB7XG4gICAgICAgIHJldHVybiBzZWxmLnBsYWNlV29yZEluQWN0aXZlU2xvdCh3b3JkSWQpO1xuICAgICAgfSxcbiAgICAgIGRpc3BhdGNoTWVtbygpIHtcbiAgICAgICAgc2VsZi5kaXNwYXRjaEN1cnJlbnRNZW1vKCk7XG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0RnJvbVRpdGxlKG9wZW5PdmVydmlldyA9IGZhbHNlKTogdm9pZCB7XG4gICAgY2l2aWNBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgaWYgKG9wZW5PdmVydmlldykge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnb3ZlcnZpZXcnO1xuICAgICAgdGhpcy5iYWNrZHJvcC5zZXRNb2RlKHRoaXMuc2NyZWVuLCB0aGlzLnNhdmUudW5sb2NrZWRVcGdyYWRlSWRzKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIC8vIEp1bXAgZGlyZWN0bHkgaW50byB0aGUgY3VycmVudCB1bmxvY2tlZCBjaGFwdGVyJ3MgbmV4dCB1bmZpbmlzaGVkIG1lbW9cbiAgICBjb25zdCBjaElkeCA9IE1hdGgubWluKHRoaXMuc2F2ZS51bmxvY2tlZENoYXB0ZXJJbmRleCwgQ0hBUFRFUlMubGVuZ3RoIC0gMSk7XG4gICAgdGhpcy5vcGVuQ2hhcHRlcihjaElkeCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5DaGFwdGVyKGNoYXB0ZXJJZHg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNoID0gQ0hBUFRFUlNbY2hhcHRlcklkeF07XG4gICAgaWYgKCFjaCkgcmV0dXJuO1xuICAgIHRoaXMuYWN0aXZlQ2hhcHRlckluZGV4ID0gY2hhcHRlcklkeDtcbiAgICBjb25zdCBuZXh0VW5maW5pc2hlZCA9IGNoLm1lbW9zLmZpbmRJbmRleChcbiAgICAgIChtKSA9PiAhdGhpcy5zYXZlLmNvbXBsZXRlZE1lbW9JZHMuaW5jbHVkZXMobS5pZClcbiAgICApO1xuICAgIHRoaXMuYWN0aXZlTWVtb0luZGV4ID0gbmV4dFVuZmluaXNoZWQgPj0gMCA/IG5leHRVbmZpbmlzaGVkIDogMDtcbiAgICB0aGlzLmxvYWRNZW1vU3RhdGUoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmJhY2tkcm9wLnNldE1vZGUodGhpcy5zY3JlZW4sIHRoaXMuc2F2ZS51bmxvY2tlZFVwZ3JhZGVJZHMpO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgncGFwZXJfcnVzdGxlJyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE1lbW9TdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBtZW1vID0gdGhpcy5nZXRDdXJyZW50TWVtbygpO1xuICAgIHRoaXMuc2xvdFZhbHVlcyA9IHt9O1xuICAgIHRoaXMuc2VsZWN0ZWRTbG90SWQgPSBudWxsO1xuICAgIHRoaXMuYXR0ZW1wdHNPbkN1cnJlbnRNZW1vID0gMDtcbiAgICB0aGlzLnN0YW1wVGV4dCA9IG51bGw7XG4gICAgdGhpcy5vdXRjb21lTW9kYWwgPSBudWxsO1xuICAgIHRoaXMuaGlkZVRvb2x0aXAodHJ1ZSk7XG4gICAgaWYgKG1lbW8pIHtcbiAgICAgIGZvciAoY29uc3Qgc2xvdCBvZiBtZW1vLnNsb3RzKSB7XG4gICAgICAgIHRoaXMuc2xvdFZhbHVlc1tzbG90LmlkXSA9IG51bGw7XG4gICAgICB9XG4gICAgICB0aGlzLnNlbGVjdGVkU2xvdElkID0gbWVtby5zbG90c1swXT8uaWQgPz8gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBsYWNlV29yZEluQWN0aXZlU2xvdCh3b3JkSWQ6IHN0cmluZywgZXhwbGljaXRTbG90SWQ/OiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBjb25zdCBtZW1vID0gdGhpcy5nZXRDdXJyZW50TWVtbygpO1xuICAgIGlmICghbWVtbyB8fCAhVk9DQUJVTEFSWVt3b3JkSWRdKSByZXR1cm4gZmFsc2U7XG5cbiAgICAvLyBSZW1vdmUgd29yZCBpZiBhbHJlYWR5IHBsYWNlZCBpbiBhbm90aGVyIHNsb3RcbiAgICBmb3IgKGNvbnN0IHMgb2YgbWVtby5zbG90cykge1xuICAgICAgaWYgKHRoaXMuc2xvdFZhbHVlc1tzLmlkXSA9PT0gd29yZElkKSB7XG4gICAgICAgIHRoaXMuc2xvdFZhbHVlc1tzLmlkXSA9IG51bGw7XG4gICAgICB9XG4gICAgfVxuXG4gICAgbGV0IHRhcmdldFNsb3RJZCA9IGV4cGxpY2l0U2xvdElkID8/IHRoaXMuc2VsZWN0ZWRTbG90SWQ7XG4gICAgaWYgKCF0YXJnZXRTbG90SWQgfHwgKHRoaXMuc2xvdFZhbHVlc1t0YXJnZXRTbG90SWRdICYmICFleHBsaWNpdFNsb3RJZCkpIHtcbiAgICAgIGNvbnN0IGZpcnN0RW1wdHkgPSBtZW1vLnNsb3RzLmZpbmQoKHMpID0+ICF0aGlzLnNsb3RWYWx1ZXNbcy5pZF0pO1xuICAgICAgdGFyZ2V0U2xvdElkID0gZmlyc3RFbXB0eT8uaWQgPz8gbWVtby5zbG90c1swXT8uaWQgPz8gbnVsbDtcbiAgICB9XG4gICAgaWYgKCF0YXJnZXRTbG90SWQpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuc2xvdFZhbHVlc1t0YXJnZXRTbG90SWRdID0gd29yZElkO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnY2FyZF9zbmFwJyk7XG5cbiAgICAvLyBBZHZhbmNlIGZvY3VzIHRvIG5leHQgZW1wdHkgc2xvdFxuICAgIGNvbnN0IG5leHRFbXB0eSA9IG1lbW8uc2xvdHMuZmluZCgocykgPT4gIXRoaXMuc2xvdFZhbHVlc1tzLmlkXSk7XG4gICAgdGhpcy5zZWxlY3RlZFNsb3RJZCA9IG5leHRFbXB0eT8uaWQgPz8gbnVsbDtcbiAgICB0aGlzLnN0YW1wVGV4dCA9IG51bGw7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJTbG90KHNsb3RJZDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2xvdFZhbHVlc1tzbG90SWRdKSB7XG4gICAgICB0aGlzLnNsb3RWYWx1ZXNbc2xvdElkXSA9IG51bGw7XG4gICAgICB0aGlzLnNlbGVjdGVkU2xvdElkID0gc2xvdElkO1xuICAgICAgdGhpcy5zdGFtcFRleHQgPSBudWxsO1xuICAgICAgY2l2aWNBdWRpby5wbGF5U2Z4KCdwYXBlcl9ydXN0bGUnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRTbG90SWQgPSBzbG90SWQ7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9va3VwTWlzdW5kZXJzdGFuZGluZyhcbiAgICBtZW1vOiBNZW1vRGF0YSxcbiAgICBzbG90SWQ6IHN0cmluZyxcbiAgICB3cm9uZ1dvcmRJZDogc3RyaW5nXG4gICk6IE1pc3VuZGVyc3RhbmRpbmdFbnRyeSB7XG4gICAgY29uc3Qgc3BlY2lmaWMgPSBtZW1vLm1pc3VuZGVyc3RhbmRpbmdzW2Ake3Nsb3RJZH06JHt3cm9uZ1dvcmRJZH1gXTtcbiAgICBpZiAoc3BlY2lmaWMpIHJldHVybiBzcGVjaWZpYztcbiAgICBjb25zdCBieVdvcmQgPSBtZW1vLm1pc3VuZGVyc3RhbmRpbmdzW3dyb25nV29yZElkXTtcbiAgICBpZiAoYnlXb3JkKSByZXR1cm4gYnlXb3JkO1xuXG4gICAgY29uc3Qgd3JvbmdXb3JkID0gVk9DQUJVTEFSWVt3cm9uZ1dvcmRJZF07XG4gICAgY29uc3Qgc2xvdCA9IG1lbW8uc2xvdHMuZmluZCgocykgPT4gcy5pZCA9PT0gc2xvdElkKTtcbiAgICBjb25zdCByZWNpcGllbnQgPSBDSEFSQUNURVJTW21lbW8ucmVjaXBpZW50SWRdO1xuICAgIHJldHVybiB7XG4gICAgICByZXBseUhlYWRsaW5lOiBgJHtyZWNpcGllbnQubmFtZX0gUmVxdWVzdHMgYSBXb3JkIFJldmlzaW9uYCxcbiAgICAgIHJlcGx5Qm9keTogYCR7cmVjaXBpZW50Lm5hbWV9OiBcIlVzaW5nICcke3dyb25nV29yZD8ud29yZCA/PyB3cm9uZ1dvcmRJZH0nIGhlcmUgc2VudCBteSBzdGFmZiBkb3duIHRoZSB3cm9uZyB0cmFja1x1MjAxNGl0IGRvZXNuJ3QgbWF0Y2ggd2hhdCB0aGlzIGRpc3BhdGNoIG5lZWRzIVwiYCxcbiAgICAgIHZvY2FiSW5zaWdodDogYFwiJHt3cm9uZ1dvcmQ/LndvcmQgPz8gd3JvbmdXb3JkSWR9XCIgKCR7d3JvbmdXb3JkPy5wYXJ0T2ZTcGVlY2ggPz8gJ3dvcmQnfSkgbWVhbnM6ICR7d3JvbmdXb3JkPy5kZWZpbml0aW9uID8/ICcnfSBDaGVjayB0aGUgY29udGV4dCBoaW50OiAke3Nsb3Q/LmNvbnRleHRIaW50ID8/ICdtYXRjaCBib3RoIG1lYW5pbmcgYW5kIHBhcnQgb2Ygc3BlZWNoLid9YCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBkaXNwYXRjaEN1cnJlbnRNZW1vKCk6IHZvaWQge1xuICAgIGNvbnN0IG1lbW8gPSB0aGlzLmdldEN1cnJlbnRNZW1vKCk7XG4gICAgY29uc3QgY2hhcHRlciA9IHRoaXMuZ2V0Q3VycmVudENoYXB0ZXIoKTtcbiAgICBpZiAoIW1lbW8gfHwgIWNoYXB0ZXIgfHwgIXRoaXMuYXJlQWxsU2xvdHNGaWxsZWQoKSkgcmV0dXJuO1xuXG4gICAgdGhpcy5oaWRlVG9vbHRpcCh0cnVlKTtcbiAgICB0aGlzLmF0dGVtcHRzT25DdXJyZW50TWVtbyArPSAxO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgnc3RhbXBfdGh1ZCcpO1xuXG4gICAgLy8gQ2hlY2sgZWFjaCBzbG90IGluIG9yZGVyXG4gICAgZm9yIChjb25zdCBzbG90IG9mIG1lbW8uc2xvdHMpIHtcbiAgICAgIGNvbnN0IGNob3NlbiA9IHRoaXMuc2xvdFZhbHVlc1tzbG90LmlkXTtcbiAgICAgIGlmIChjaG9zZW4gIT09IHNsb3QuY29ycmVjdFdvcmRJZCAmJiBjaG9zZW4pIHtcbiAgICAgICAgdGhpcy5zYXZlLmNsYXJpdHlTdHJlYWsgPSAwO1xuICAgICAgICB0aGlzLnN0YW1wVGV4dCA9IHsgbGFiZWw6ICdSRVZJU0lPTiBORUVERUQnLCBpc01pc21hdGNoOiB0cnVlIH07XG4gICAgICAgIGNvbnN0IGZlZWRiYWNrID0gdGhpcy5sb29rdXBNaXN1bmRlcnN0YW5kaW5nKG1lbW8sIHNsb3QuaWQsIGNob3Nlbik7XG4gICAgICAgIHRoaXMub3V0Y29tZU1vZGFsID0ge1xuICAgICAgICAgIGtpbmQ6ICdtaXNtYXRjaCcsXG4gICAgICAgICAgaGVhZGxpbmU6IGZlZWRiYWNrLnJlcGx5SGVhZGxpbmUsXG4gICAgICAgICAgcmVwbHlUZXh0OiBmZWVkYmFjay5yZXBseUJvZHksXG4gICAgICAgICAgaW5zaWdodExhYmVsOiBgVm9jYWJ1bGFyeSBJbnNpZ2h0IFx1MjAxNCBcIiR7Vk9DQUJVTEFSWVtjaG9zZW5dPy53b3JkID8/IGNob3Nlbn1cImAsXG4gICAgICAgICAgaW5zaWdodFRleHQ6IGZlZWRiYWNrLnZvY2FiSW5zaWdodCxcbiAgICAgICAgICByZXNwb25kZXJJZDogbWVtby5yZWNpcGllbnRJZCxcbiAgICAgICAgICB3cm9uZ1Nsb3RJZDogc2xvdC5pZCxcbiAgICAgICAgfTtcbiAgICAgICAgc2V0VGltZW91dCgoKSA9PiBjaXZpY0F1ZGlvLnBsYXlTZngoJ2FsZXJ0X21pc21hdGNoJyksIDE0MCk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBFeGFjdCBtYXRjaCFcbiAgICBjb25zdCBmaXJzdFRyeSA9IHRoaXMuYXR0ZW1wdHNPbkN1cnJlbnRNZW1vID09PSAxO1xuICAgIGNvbnN0IGJhc2VQb2ludHMgPSBmaXJzdFRyeSA/IDEyMCA6IDgwO1xuICAgIGNvbnN0IHN0cmVha0JvbnVzID0gZmlyc3RUcnkgPyBNYXRoLm1pbih0aGlzLnNhdmUuY2xhcml0eVN0cmVhayAqIDE1LCA2MCkgOiAwO1xuICAgIGNvbnN0IGVhcm5lZCA9IGJhc2VQb2ludHMgKyBzdHJlYWtCb251cztcblxuICAgIHRoaXMuc2F2ZS5jaXZpY1RydXN0ICs9IGVhcm5lZDtcbiAgICB0aGlzLnNhdmUuY2xhcml0eVN0cmVhayA9IGZpcnN0VHJ5ID8gdGhpcy5zYXZlLmNsYXJpdHlTdHJlYWsgKyAxIDogMTtcblxuICAgIGlmICghdGhpcy5zYXZlLmNvbXBsZXRlZE1lbW9JZHMuaW5jbHVkZXMobWVtby5pZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRNZW1vSWRzLnB1c2gobWVtby5pZCk7XG4gICAgfVxuICAgIGZvciAoY29uc3Qgc2xvdCBvZiBtZW1vLnNsb3RzKSB7XG4gICAgICBpZiAoIXRoaXMuc2F2ZS5tYXN0ZXJlZFdvcmRJZHMuaW5jbHVkZXMoc2xvdC5jb3JyZWN0V29yZElkKSkge1xuICAgICAgICB0aGlzLnNhdmUubWFzdGVyZWRXb3JkSWRzLnB1c2goc2xvdC5jb3JyZWN0V29yZElkKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN0YW1wVGV4dCA9IHsgbGFiZWw6ICdBUFBST1ZFRCAmIERJU1BBVENIRUQnLCBpc01pc21hdGNoOiBmYWxzZSB9O1xuICAgIHRoaXMub3V0Y29tZU1vZGFsID0ge1xuICAgICAga2luZDogJ3N1Y2Nlc3MnLFxuICAgICAgaGVhZGxpbmU6IG1lbW8uc3VjY2Vzc0hlYWRsaW5lLFxuICAgICAgcmVwbHlUZXh0OiBtZW1vLnN1Y2Nlc3NSZXBseSxcbiAgICAgIGluc2lnaHRMYWJlbDogJ0RpcGxvbWF0aWMgVm9jYWJ1bGFyeSBUYWtlYXdheScsXG4gICAgICBpbnNpZ2h0VGV4dDogbWVtby5zdWNjZXNzVGFrZWF3YXksXG4gICAgICByZXNwb25kZXJJZDogbWVtby5yZWNpcGllbnRJZCxcbiAgICAgIHBvaW50c0Vhcm5lZDogZWFybmVkLFxuICAgIH07XG5cbiAgICB2b2lkIHBlcnNpc3RTYXZlU3RhdGUodGhpcy5zYXZlKTtcbiAgICB0aGlzLmJhY2tkcm9wLnNwYXduQ2VsZWJyYXRpb25CdXJzdCgwLjY4LCAwLjQ1LCAyOCk7XG4gICAgc2V0VGltZW91dCgoKSA9PiBjaXZpY0F1ZGlvLnBsYXlTZngoJ2NoaW1lX3N1Y2Nlc3MnKSwgMTMwKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlQWZ0ZXJTdWNjZXNzKCk6IHZvaWQge1xuICAgIGNvbnN0IGNoYXB0ZXIgPSB0aGlzLmdldEN1cnJlbnRDaGFwdGVyKCk7XG4gICAgaWYgKCFjaGFwdGVyKSByZXR1cm47XG5cbiAgICB0aGlzLm91dGNvbWVNb2RhbCA9IG51bGw7XG4gICAgaWYgKHRoaXMuYWN0aXZlTWVtb0luZGV4ICsgMSA8IGNoYXB0ZXIubWVtb3MubGVuZ3RoKSB7XG4gICAgICB0aGlzLmFjdGl2ZU1lbW9JbmRleCArPSAxO1xuICAgICAgdGhpcy5sb2FkTWVtb1N0YXRlKCk7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ3BhcGVyX3J1c3RsZScpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGFwdGVyIGNvbXBsZXRlISBVbmxvY2sgY2l2aWMgaW5mcmFzdHJ1Y3R1cmUgdXBncmFkZSAmIG5leHQgY2hhcHRlclxuICAgIGlmICghdGhpcy5zYXZlLmNvbXBsZXRlZENoYXB0ZXJJZHMuaW5jbHVkZXMoY2hhcHRlci5pZCkpIHtcbiAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRDaGFwdGVySWRzLnB1c2goY2hhcHRlci5pZCk7XG4gICAgfVxuICAgIGlmICghdGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZUlkcy5pbmNsdWRlcyhjaGFwdGVyLnVwZ3JhZGUuaWQpKSB7XG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRVcGdyYWRlSWRzLnB1c2goY2hhcHRlci51cGdyYWRlLmlkKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuYWN0aXZlQ2hhcHRlckluZGV4ICsgMSA8IENIQVBURVJTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zYXZlLnVubG9ja2VkQ2hhcHRlckluZGV4ID0gTWF0aC5tYXgoXG4gICAgICAgIHRoaXMuc2F2ZS51bmxvY2tlZENoYXB0ZXJJbmRleCxcbiAgICAgICAgdGhpcy5hY3RpdmVDaGFwdGVySW5kZXggKyAxXG4gICAgICApO1xuICAgIH1cblxuICAgIHZvaWQgcGVyc2lzdFNhdmVTdGF0ZSh0aGlzLnNhdmUpO1xuICAgIHRoaXMuc2NyZWVuID1cbiAgICAgIHRoaXMuc2F2ZS5jb21wbGV0ZWRDaGFwdGVySWRzLmxlbmd0aCA+PSBDSEFQVEVSUy5sZW5ndGggJiZcbiAgICAgIHRoaXMuYWN0aXZlQ2hhcHRlckluZGV4ID09PSBDSEFQVEVSUy5sZW5ndGggLSAxXG4gICAgICAgID8gJ2dhbWVvdmVyJ1xuICAgICAgICA6ICdjaGFwdGVyX2NvbXBsZXRlJztcbiAgICB0aGlzLmJhY2tkcm9wLnNldE1vZGUodGhpcy5zY3JlZW4sIHRoaXMuc2F2ZS51bmxvY2tlZFVwZ3JhZGVJZHMpO1xuICAgIHRoaXMuYmFja2Ryb3Auc3Bhd25DZWxlYnJhdGlvbkJ1cnN0KGNoYXB0ZXIudXBncmFkZS5tYXBYLCBjaGFwdGVyLnVwZ3JhZGUubWFwWSwgMzYpO1xuICAgIGNpdmljQXVkaW8ucGxheVNmeCgndXBncmFkZV9mYW5mYXJlJyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmV2aXNlQWZ0ZXJNaXNtYXRjaCgpOiB2b2lkIHtcbiAgICBjb25zdCB3cm9uZ1Nsb3QgPSB0aGlzLm91dGNvbWVNb2RhbD8ud3JvbmdTbG90SWQ7XG4gICAgdGhpcy5vdXRjb21lTW9kYWwgPSBudWxsO1xuICAgIHRoaXMuc3RhbXBUZXh0ID0gbnVsbDtcbiAgICBpZiAod3JvbmdTbG90KSB7XG4gICAgICB0aGlzLnNsb3RWYWx1ZXNbd3JvbmdTbG90XSA9IG51bGw7XG4gICAgICB0aGlzLnNlbGVjdGVkU2xvdElkID0gd3JvbmdTbG90O1xuICAgIH1cbiAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ3BhcGVyX3J1c3RsZScsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1Rvb2x0aXAod29yZElkOiBzdHJpbmcsIGFuY2hvckVsOiBIVE1MRWxlbWVudCwgcGluOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50b29sdGlwV29yZElkID0gd29yZElkO1xuICAgIHRoaXMudG9vbHRpcEFuY2hvclJlY3QgPSBhbmNob3JFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICB0aGlzLnRvb2x0aXBQaW5uZWQgPSBwaW47XG4gICAgdGhpcy5yZW5kZXJUb29sdGlwT25seSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlVG9vbHRpcChmb3JjZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgaWYgKCFmb3JjZSAmJiB0aGlzLnRvb2x0aXBQaW5uZWQpIHJldHVybjtcbiAgICB0aGlzLnRvb2x0aXBXb3JkSWQgPSBudWxsO1xuICAgIHRoaXMudG9vbHRpcEFuY2hvclJlY3QgPSBudWxsO1xuICAgIHRoaXMudG9vbHRpcFBpbm5lZCA9IGZhbHNlO1xuICAgIGNvbnN0IGV4aXN0aW5nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NkLWZsb2F0aW5nLXRvb2x0aXAnKTtcbiAgICBleGlzdGluZz8ucmVtb3ZlKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRvb2x0aXBPbmx5KCk6IHZvaWQge1xuICAgIGNvbnN0IGV4aXN0aW5nID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NkLWZsb2F0aW5nLXRvb2x0aXAnKTtcbiAgICBleGlzdGluZz8ucmVtb3ZlKCk7XG4gICAgaWYgKCF0aGlzLnRvb2x0aXBXb3JkSWQgfHwgIXRoaXMudG9vbHRpcEFuY2hvclJlY3QpIHJldHVybjtcbiAgICBjb25zdCB3b3JkID0gVk9DQUJVTEFSWVt0aGlzLnRvb2x0aXBXb3JkSWRdO1xuICAgIGlmICghd29yZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgdGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGlwLmlkID0gJ2NkLWZsb2F0aW5nLXRvb2x0aXAnO1xuICAgIHRpcC5jbGFzc05hbWUgPSAnY2QtdG9vbHRpcCc7XG4gICAgdGlwLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJjZC10b29sdGlwLWhlYWRcIj5cbiAgICAgICAgPHNwYW4gY2xhc3M9XCJjZC10b29sdGlwLXdvcmRcIj4ke3dvcmQud29yZH08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2QtdG9vbHRpcC1wb3NcIj4ke3dvcmQucGFydE9mU3BlZWNofTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPHAgY2xhc3M9XCJjZC10b29sdGlwLWRlZlwiPiR7d29yZC5kZWZpbml0aW9ufTwvcD5cbiAgICAgIDxwIGNsYXNzPVwiY2QtdG9vbHRpcC1oaW50XCI+PHN0cm9uZz5Db250ZXh0IEhpbnQ6PC9zdHJvbmc+ICR7d29yZC51c2FnZUhpbnR9PGJyPjxlbT5cIiR7d29yZC5leGFtcGxlfVwiPC9lbT48L3A+XG4gICAgYDtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKHRpcCk7XG5cbiAgICAvLyBQb3NpdGlvbiBjbGVhbmx5IGFib3ZlIHRoZSBjYXJkIHdpdGhvdXQgY2xpcHBpbmcgb2ZmIHNjcmVlblxuICAgIGNvbnN0IHJlY3QgPSB0aGlzLnRvb2x0aXBBbmNob3JSZWN0O1xuICAgIGNvbnN0IHRpcFJlY3QgPSB0aXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgbGV0IGxlZnQgPSByZWN0LmxlZnQgKyByZWN0LndpZHRoIC8gMiAtIHRpcFJlY3Qud2lkdGggLyAyO1xuICAgIGxlZnQgPSBNYXRoLm1heCgxMiwgTWF0aC5taW4od2luZG93LmlubmVyV2lkdGggLSB0aXBSZWN0LndpZHRoIC0gMTIsIGxlZnQpKTtcbiAgICBsZXQgdG9wID0gcmVjdC50b3AgLSB0aXBSZWN0LmhlaWdodCAtIDEwO1xuICAgIGlmICh0b3AgPCAxMikge1xuICAgICAgdG9wID0gTWF0aC5taW4od2luZG93LmlubmVySGVpZ2h0IC0gdGlwUmVjdC5oZWlnaHQgLSAxMiwgcmVjdC5ib3R0b20gKyAxMCk7XG4gICAgfVxuICAgIHRpcC5zdHlsZS5sZWZ0ID0gYCR7TWF0aC5yb3VuZChsZWZ0KX1weGA7XG4gICAgdGlwLnN0eWxlLnRvcCA9IGAke01hdGgucm91bmQodG9wKX1weGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgc2hlbGwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBzaGVsbC5jbGFzc05hbWUgPSAnY2Qtc2hlbGwnO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICBzaGVsbC5hcHBlbmRDaGlsZCh0aGlzLmJ1aWxkVGl0bGVTY3JlZW4oKSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ292ZXJ2aWV3Jykge1xuICAgICAgc2hlbGwuYXBwZW5kQ2hpbGQodGhpcy5idWlsZFRvcEh1ZCgnTmV3IFZlcmlkaWEgQ2l2aWMgT3ZlcnZpZXcnLCAnU0VMRUNUIEEgQ1JJU0lTIENIQVBURVInKSk7XG4gICAgICBzaGVsbC5hcHBlbmRDaGlsZCh0aGlzLmJ1aWxkT3ZlcnZpZXdTY3JlZW4oKSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBjaCA9IHRoaXMuZ2V0Q3VycmVudENoYXB0ZXIoKSE7XG4gICAgICBjb25zdCBtZW1vID0gdGhpcy5nZXRDdXJyZW50TWVtbygpITtcbiAgICAgIHNoZWxsLmFwcGVuZENoaWxkKFxuICAgICAgICB0aGlzLmJ1aWxkVG9wSHVkKFxuICAgICAgICAgIGBDaC4gJHtjaC5udW1iZXJ9OiAke2NoLnRpdGxlfWAsXG4gICAgICAgICAgYE1FTU8gJHt0aGlzLmFjdGl2ZU1lbW9JbmRleCArIDF9IE9GICR7Y2gubWVtb3MubGVuZ3RofSBcdTAwQjcgJHttZW1vLmNvZGV9YFxuICAgICAgICApXG4gICAgICApO1xuICAgICAgc2hlbGwuYXBwZW5kQ2hpbGQodGhpcy5idWlsZE1lbW9EZXNrKG1lbW8pKTtcbiAgICAgIHNoZWxsLmFwcGVuZENoaWxkKHRoaXMuYnVpbGRXb3JkQmFuayhtZW1vKSk7XG4gICAgICBpZiAodGhpcy5vdXRjb21lTW9kYWwpIHtcbiAgICAgICAgc2hlbGwuYXBwZW5kQ2hpbGQodGhpcy5idWlsZE91dGNvbWVNb2RhbCh0aGlzLm91dGNvbWVNb2RhbCkpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdjaGFwdGVyX2NvbXBsZXRlJykge1xuICAgICAgY29uc3QgY2ggPSB0aGlzLmdldEN1cnJlbnRDaGFwdGVyKCkhO1xuICAgICAgc2hlbGwuYXBwZW5kQ2hpbGQodGhpcy5idWlsZFRvcEh1ZChgQ2hhcHRlciAke2NoLm51bWJlcn0gUmVzb2x2ZWRgLCAnQ0lWSUMgVVBHUkFERSBVTkxPQ0tFRCcpKTtcbiAgICAgIHNoZWxsLmFwcGVuZENoaWxkKHRoaXMuYnVpbGRDaGFwdGVyQ29tcGxldGVNb2RhbChjaCwgZmFsc2UpKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICBjb25zdCBjaCA9IHRoaXMuZ2V0Q3VycmVudENoYXB0ZXIoKSE7XG4gICAgICBzaGVsbC5hcHBlbmRDaGlsZCh0aGlzLmJ1aWxkVG9wSHVkKCdOZXcgVmVyaWRpYSBSZXNpbGllbnQnLCAnQUxMIENJVklDIENSSVNFUyBSRVNPTFZFRCcpKTtcbiAgICAgIHNoZWxsLmFwcGVuZENoaWxkKHRoaXMuYnVpbGRDaGFwdGVyQ29tcGxldGVNb2RhbChjaCwgdHJ1ZSkpO1xuICAgIH1cblxuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZChzaGVsbCk7XG4gICAgaWYgKHRoaXMudG9vbHRpcFdvcmRJZCAmJiB0aGlzLnRvb2x0aXBBbmNob3JSZWN0KSB7XG4gICAgICB0aGlzLnJlbmRlclRvb2x0aXBPbmx5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRvcEh1ZCh0aXRsZTogc3RyaW5nLCBzdWJ0aXRsZTogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IGh1ZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2hlYWRlcicpO1xuICAgIGh1ZC5jbGFzc05hbWUgPSAnY2QtaHVkIGNkLWludGVyYWN0aXZlJztcblxuICAgIGNvbnN0IGxlZnQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBsZWZ0LmNsYXNzTmFtZSA9ICdjZC1odWQtbGVmdCc7XG4gICAgbGVmdC5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBjbGFzcz1cImNkLWJhZGdlLXNlYWxcIj5DSVZJQyBESVNQQVRDSDwvc3Bhbj5cbiAgICAgIDxkaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjZC1odWQtdGl0bGVcIj4ke3RpdGxlfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2QtaHVkLXN1YlwiPiR7c3VidGl0bGV9PC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3QgcmlnaHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICByaWdodC5jbGFzc05hbWUgPSAnY2QtaHVkLXJpZ2h0JztcbiAgICByaWdodC5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBjbGFzcz1cImNkLXN0YXQtcGlsbFwiPlRSVVNUIDxzcGFuIGNsYXNzPVwidmFsXCI+JHt0aGlzLnNhdmUuY2l2aWNUcnVzdH08L3NwYW4+PC9zcGFuPlxuICAgICAgPHNwYW4gY2xhc3M9XCJjZC1zdGF0LXBpbGxcIj5VUEdSQURFUyA8c3BhbiBjbGFzcz1cInZhbFwiPiR7dGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZUlkcy5sZW5ndGh9LyR7Q0hBUFRFUlMubGVuZ3RofTwvc3Bhbj48L3NwYW4+XG4gICAgICA8c3BhbiBjbGFzcz1cImNkLXN0YXQtcGlsbFwiPldPUkRTIDxzcGFuIGNsYXNzPVwidmFsXCI+JHt0aGlzLnNhdmUubWFzdGVyZWRXb3JkSWRzLmxlbmd0aH08L3NwYW4+PC9zcGFuPlxuICAgIGA7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgbWFwQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBtYXBCdG4uY2xhc3NOYW1lID0gJ2NkLWJ0biBjZC1idG4tZ2hvc3QnO1xuICAgICAgbWFwQnRuLnRleHRDb250ZW50ID0gJ0NpdHkgTWFwJztcbiAgICAgIG1hcEJ0bi5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ3BhcGVyX3J1c3RsZScpO1xuICAgICAgICB0aGlzLmhpZGVUb29sdGlwKHRydWUpO1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICdvdmVydmlldyc7XG4gICAgICAgIHRoaXMuYmFja2Ryb3Auc2V0TW9kZSh0aGlzLnNjcmVlbiwgdGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZUlkcyk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9O1xuICAgICAgcmlnaHQuYXBwZW5kQ2hpbGQobWFwQnRuKTtcbiAgICB9XG5cbiAgICBjb25zdCBtdXRlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgbXV0ZUJ0bi5jbGFzc05hbWUgPSAnY2QtYnRuIGNkLWJ0bi1naG9zdCc7XG4gICAgbXV0ZUJ0bi50ZXh0Q29udGVudCA9IGNpdmljQXVkaW8uaXNNdXRlZCgpID8gJ0F1ZGlvIE9mZicgOiAnQXVkaW8gT24nO1xuICAgIG11dGVCdG4ub25jbGljayA9ICgpID0+IHtcbiAgICAgIGNpdmljQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGNvbnN0IG11dGVkID0gY2l2aWNBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICBtdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnQXVkaW8gT2ZmJyA6ICdBdWRpbyBPbic7XG4gICAgfTtcbiAgICByaWdodC5hcHBlbmRDaGlsZChtdXRlQnRuKTtcblxuICAgIGh1ZC5hcHBlbmRDaGlsZChsZWZ0KTtcbiAgICBodWQuYXBwZW5kQ2hpbGQocmlnaHQpO1xuICAgIHJldHVybiBodWQ7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVGl0bGVTY3JlZW4oKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IHN0YWdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbWFpbicpO1xuICAgIHN0YWdlLmNsYXNzTmFtZSA9ICdjZC10aXRsZS1zdGFnZSc7XG5cbiAgICBjb25zdCBoYXNQcm9ncmVzcyA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRNZW1vSWRzLmxlbmd0aCA+IDA7XG4gICAgY29uc3QgY2FyZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NlY3Rpb24nKTtcbiAgICBjYXJkLmNsYXNzTmFtZSA9ICdjZC10aXRsZS1jYXJkIGNkLWludGVyYWN0aXZlJztcblxuICAgIGNvbnN0IHBvcnRyYWl0c0h0bWwgPSBPYmplY3QudmFsdWVzKENIQVJBQ1RFUlMpXG4gICAgICAubWFwKFxuICAgICAgICAoYykgPT5cbiAgICAgICAgICBgPGRpdiBjbGFzcz1cImNkLW1pbmktcG9ydHJhaXRcIiB0aXRsZT1cIiR7Yy5uYW1lfSBcdTIwMTQgJHtjLmRlcGFydG1lbnR9XCI+PGltZyBzcmM9XCIke2MucG9ydHJhaXRQYXRofVwiIGFsdD1cIiR7Yy5uYW1lfVwiPjwvZGl2PmBcbiAgICAgIClcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImNkLXRpdGxlLWtpY2tlclwiPk5FVyBWRVJJRElBIEZFTExPV1NISVAgXHUwMEI3IFRJRVItMiBWT0NBQlVMQVJZIFJQRzwvZGl2PlxuICAgICAgPGgxIGNsYXNzPVwiY2QtdGl0bGUtaDFcIj5DSVZJQyBESVNQQVRDSDwvaDE+XG4gICAgICA8cCBjbGFzcz1cImNkLXRpdGxlLXN1YlwiPlxuICAgICAgICBTdGVwIGludG8gdGhlIGp1bmlvciBjaXR5LWZlbGxvd1x1MjAxOXMgZGVzayBkdXJpbmcgdGhyZWUgdW5mb2xkaW5nIGNpdmljIGNyaXNlcy5cbiAgICAgICAgQ2hvb3NlIGV4YWN0IGFjYWRlbWljIHZvY2FidWxhcnkgdG8gcmVzb2x2ZSBpbnRlcmRlcGFydG1lbnRhbCBtaXN1bmRlcnN0YW5kaW5ncyBhbmQgdW5sb2NrIHBlcm1hbmVudCBjaXR5IHVwZ3JhZGVzLlxuICAgICAgPC9wPlxuICAgICAgPGRpdiBjbGFzcz1cImNkLXRpdGxlLWNhc3RcIj4ke3BvcnRyYWl0c0h0bWx9PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2QtdGl0bGUtYWN0aW9uc1wiIGlkPVwiY2QtdGl0bGUtYnRuc1wiPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImNkLXRpdGxlLWZvb3RlclwiPlxuICAgICAgICA8c3Bhbj4zIENJVklDIENIQVBURVJTPC9zcGFuPlxuICAgICAgICA8c3Bhbj5cdTAwQjc8L3NwYW4+XG4gICAgICAgIDxzcGFuPjkgQlJBTkNISU5HIE1FTU9TPC9zcGFuPlxuICAgICAgICA8c3Bhbj5cdTAwQjc8L3NwYW4+XG4gICAgICAgIDxzcGFuPlZPQ0FCVUxBUlkgR0xPU1MgVE9PTFRJUFM8L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3QgYnRucyA9IGNhcmQucXVlcnlTZWxlY3RvcignI2NkLXRpdGxlLWJ0bnMnKSBhcyBIVE1MRWxlbWVudDtcbiAgICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIHN0YXJ0QnRuLmNsYXNzTmFtZSA9ICdjZC1idG4gY2QtYnRuLXByaW1hcnkgY2QtYnRuLWxnJztcbiAgICBzdGFydEJ0bi5pZCA9ICdzdGFydC1idG4nO1xuICAgIHN0YXJ0QnRuLnRleHRDb250ZW50ID0gaGFzUHJvZ3Jlc3MgPyAnQ29udGludWUgRGlzcGF0Y2gnIDogJ0JlZ2luIERpc3BhdGNoJztcbiAgICBzdGFydEJ0bi5vbmNsaWNrID0gKCkgPT4gdGhpcy5zdGFydEZyb21UaXRsZShmYWxzZSk7XG4gICAgYnRucy5hcHBlbmRDaGlsZChzdGFydEJ0bik7XG5cbiAgICBjb25zdCBvdmVydmlld0J0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIG92ZXJ2aWV3QnRuLmNsYXNzTmFtZSA9ICdjZC1idG4gY2QtYnRuLXRlYWwgY2QtYnRuLWxnJztcbiAgICBvdmVydmlld0J0bi50ZXh0Q29udGVudCA9ICdDaXR5IE92ZXJ2aWV3JztcbiAgICBvdmVydmlld0J0bi5vbmNsaWNrID0gKCkgPT4gdGhpcy5zdGFydEZyb21UaXRsZSh0cnVlKTtcbiAgICBidG5zLmFwcGVuZENoaWxkKG92ZXJ2aWV3QnRuKTtcblxuICAgIHN0YWdlLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIHJldHVybiBzdGFnZTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRPdmVydmlld1NjcmVlbigpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ21haW4nKTtcbiAgICB3cmFwLmNsYXNzTmFtZSA9ICdjZC1vdmVydmlldy13cmFwIGNkLWludGVyYWN0aXZlJztcblxuICAgIGNvbnN0IHN0cmlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc2VjdGlvbicpO1xuICAgIHN0cmlwLmNsYXNzTmFtZSA9ICdjZC1jaXR5LXN0cmlwJztcbiAgICBjb25zdCBwaWxscyA9IENIQVBURVJTLm1hcCgoY2gpID0+IHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gdGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZUlkcy5pbmNsdWRlcyhjaC51cGdyYWRlLmlkKTtcbiAgICAgIHJldHVybiBgPHNwYW4gY2xhc3M9XCJjZC11cGdyYWRlLXBpbGwgJHt1bmxvY2tlZCA/ICd1bmxvY2tlZCcgOiAnJ31cIj4ke1xuICAgICAgICB1bmxvY2tlZCA/ICdcdTI2MDUnIDogJ1x1MjVDQidcbiAgICAgIH0gJHtjaC51cGdyYWRlLm5hbWV9PC9zcGFuPmA7XG4gICAgfSkuam9pbignJyk7XG4gICAgc3RyaXAuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImZvbnQtbW9ub1wiIHN0eWxlPVwiZm9udC1zaXplOjExcHg7Y29sb3I6I2UwYjE1MjtcIj5ORVcgVkVSSURJQSBJTkZSQVNUUlVDVFVSRSBTVEFUVVM8L2Rpdj5cbiAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxNXB4O1wiPlJlc29sdmUgYWxsIG1lbW9zIGluIGEgY2hhcHRlciB0byBjb21taXNzaW9uIGl0cyBjaXZpYyB1cGdyYWRlLjwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2QtdXBncmFkZS1waWxsc1wiPiR7cGlsbHN9PC9kaXY+XG4gICAgYDtcbiAgICB3cmFwLmFwcGVuZENoaWxkKHN0cmlwKTtcblxuICAgIGNvbnN0IGdyaWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzZWN0aW9uJyk7XG4gICAgZ3JpZC5jbGFzc05hbWUgPSAnY2QtY2hhcHRlci1ncmlkJztcblxuICAgIENIQVBURVJTLmZvckVhY2goKGNoLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gaWR4IDw9IHRoaXMuc2F2ZS51bmxvY2tlZENoYXB0ZXJJbmRleDtcbiAgICAgIGNvbnN0IGNvbXBsZXRlZCA9IHRoaXMuc2F2ZS5jb21wbGV0ZWRDaGFwdGVySWRzLmluY2x1ZGVzKGNoLmlkKTtcbiAgICAgIGNvbnN0IGRvbmVDb3VudCA9IGNoLm1lbW9zLmZpbHRlcigobSkgPT5cbiAgICAgICAgdGhpcy5zYXZlLmNvbXBsZXRlZE1lbW9JZHMuaW5jbHVkZXMobS5pZClcbiAgICAgICkubGVuZ3RoO1xuICAgICAgY29uc3QgbGVhZCA9IENIQVJBQ1RFUlNbY2gubGVhZENoYXJhY3RlcklkXTtcbiAgICAgIGNvbnN0IHBhcnRuZXIgPSBDSEFSQUNURVJTW2NoLnBhcnRuZXJDaGFyYWN0ZXJJZF07XG5cbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdhcnRpY2xlJyk7XG4gICAgICBjYXJkLmNsYXNzTmFtZSA9IGBjZC1jaGFwdGVyLWNhcmQgJHt1bmxvY2tlZCA/ICcnIDogJ2xvY2tlZCd9YDtcbiAgICAgIGNhcmQuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2QtY2hhcHRlci10b3BcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImNkLWNoYXB0ZXItbnVtXCI+Q0hBUFRFUiAke2NoLm51bWJlcn08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJjZC1jaGFwdGVyLXN0YXR1cyAke3VubG9ja2VkID8gJycgOiAnbG9ja2VkJ31cIj5cbiAgICAgICAgICAgICR7Y29tcGxldGVkID8gJ1x1MjYwNSBVUEdSQURFIExJVkUnIDogdW5sb2NrZWQgPyBgJHtkb25lQ291bnR9LyR7Y2gubWVtb3MubGVuZ3RofSBNRU1PU2AgOiAnTE9DS0VEJ31cbiAgICAgICAgICA8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2QtY2hhcHRlci1wb3J0cmFpdHNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2QtbWluaS1wb3J0cmFpdFwiPjxpbWcgc3JjPVwiJHtsZWFkLnBvcnRyYWl0UGF0aH1cIiBhbHQ9XCIke2xlYWQubmFtZX1cIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2QtbWluaS1wb3J0cmFpdFwiPjxpbWcgc3JjPVwiJHtwYXJ0bmVyLnBvcnRyYWl0UGF0aH1cIiBhbHQ9XCIke3BhcnRuZXIubmFtZX1cIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwiY2QtY2hhcHRlci10aXRsZVwiPiR7Y2gudGl0bGV9PC9oMj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZC1jaGFwdGVyLWRlcHRzXCI+JHtjaC5kZXBhcnRtZW50c308L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxwIGNsYXNzPVwiY2QtY2hhcHRlci1kZXNjXCI+JHtjaC5icmllZmluZ1N1bW1hcnl9PC9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2QtZm9jdXMtdGFnc1wiPlxuICAgICAgICAgICR7Y2guZm9jdXNXb3Jkc1xuICAgICAgICAgICAgLm1hcCgod2lkKSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IG1hc3RlcmVkID0gdGhpcy5zYXZlLm1hc3RlcmVkV29yZElkcy5pbmNsdWRlcyh3aWQpO1xuICAgICAgICAgICAgICByZXR1cm4gYDxzcGFuIGNsYXNzPVwiY2QtZm9jdXMtdGFnICR7bWFzdGVyZWQgPyAnbWFzdGVyZWQnIDogJyd9XCI+JHtcbiAgICAgICAgICAgICAgICBtYXN0ZXJlZCA/ICdcdTI3MTMgJyA6ICcnXG4gICAgICAgICAgICAgIH0ke1ZPQ0FCVUxBUllbd2lkXT8ud29yZCA/PyB3aWR9PC9zcGFuPmA7XG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGNvbnN0IGFjdGlvbkJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYWN0aW9uQnRuLmNsYXNzTmFtZSA9IGNvbXBsZXRlZFxuICAgICAgICA/ICdjZC1idG4gY2QtYnRuLXBhcGVyJ1xuICAgICAgICA6ICdjZC1idG4gY2QtYnRuLXByaW1hcnknO1xuICAgICAgYWN0aW9uQnRuLmRpc2FibGVkID0gIXVubG9ja2VkO1xuICAgICAgYWN0aW9uQnRuLnRleHRDb250ZW50ID0gY29tcGxldGVkXG4gICAgICAgID8gJ1JlcGxheSBDaGFwdGVyJ1xuICAgICAgICA6IHVubG9ja2VkXG4gICAgICAgICAgPyBkb25lQ291bnQgPiAwXG4gICAgICAgICAgICA/ICdSZXN1bWUgQ2hhcHRlcidcbiAgICAgICAgICAgIDogJ09wZW4gQ2hhcHRlcidcbiAgICAgICAgICA6ICdDb21wbGV0ZSBQcmV2aW91cyBDaGFwdGVyJztcbiAgICAgIGFjdGlvbkJ0bi5vbmNsaWNrID0gKCkgPT4gdGhpcy5vcGVuQ2hhcHRlcihpZHgpO1xuICAgICAgY2FyZC5hcHBlbmRDaGlsZChhY3Rpb25CdG4pO1xuXG4gICAgICBncmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH0pO1xuXG4gICAgd3JhcC5hcHBlbmRDaGlsZChncmlkKTtcbiAgICByZXR1cm4gd3JhcDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRNZW1vRGVzayhtZW1vOiBNZW1vRGF0YSk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBtYWluID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnbWFpbicpO1xuICAgIG1haW4uY2xhc3NOYW1lID0gJ2NkLWRlc2stbWFpbic7XG5cbiAgICBjb25zdCBzZW5kZXIgPSBDSEFSQUNURVJTW21lbW8uc2VuZGVySWRdO1xuICAgIGNvbnN0IHJlY2lwaWVudCA9IENIQVJBQ1RFUlNbbWVtby5yZWNpcGllbnRJZF07XG5cbiAgICAvLyBMRUZUIFBBTkVMOiBJbmNvbWluZyBCcmllZmluZ1xuICAgIGNvbnN0IGxlZnRQYW5lbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NlY3Rpb24nKTtcbiAgICBsZWZ0UGFuZWwuY2xhc3NOYW1lID0gJ2NkLXBhbmVsIGNkLWludGVyYWN0aXZlJztcbiAgICBsZWZ0UGFuZWwuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImNkLXBhbmVsLWhlYWRlclwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImNkLXBhbmVsLWxhYmVsXCI+SU5DT01JTkcgQlJJRUZJTkcgXHUwMEI3ICR7bWVtby50aW1lc3RhbXB9PC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImNkLXVyZ2VuY3kgJHttZW1vLnVyZ2VuY3l9XCI+JHttZW1vLnVyZ2VuY3l9PC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2QtcGFuZWwtYm9keVwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2Qtc2VuZGVyLXJvd1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZC1wb3J0cmFpdC1mcmFtZVwiPlxuICAgICAgICAgICAgPGltZyBzcmM9XCIke3NlbmRlci5wb3J0cmFpdFBhdGh9XCIgYWx0PVwiJHtzZW5kZXIubmFtZX1cIj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2Qtc2VuZGVyLW1ldGFcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZC1zZW5kZXItbmFtZVwiPiR7c2VuZGVyLm5hbWV9PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2Qtc2VuZGVyLWRlcHRcIj4ke3NlbmRlci50aXRsZX0gXHUwMEI3ICR7c2VuZGVyLmRlcGFydG1lbnR9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiY2QtbWVtby1zdWJqZWN0XCI+UkU6ICR7bWVtby5zdWJqZWN0fTwvZGl2PlxuICAgICAgICAke21lbW8uaW5jb21pbmdCcmllZmluZ1xuICAgICAgICAgIC5tYXAoKHApID0+IGA8cCBjbGFzcz1cImNkLWJyaWVmaW5nLXRleHRcIj4ke3B9PC9wPmApXG4gICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIC8vIFJJR0hUIFBBTkVMOiBPdXRnb2luZyBNZW1vIERyYWZ0XG4gICAgY29uc3QgcmlnaHRQYW5lbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NlY3Rpb24nKTtcbiAgICByaWdodFBhbmVsLmNsYXNzTmFtZSA9ICdjZC1wYW5lbCBjZC1pbnRlcmFjdGl2ZSc7XG4gICAgcmlnaHRQYW5lbC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY2QtcGFuZWwtaGVhZGVyXCI+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY2QtcGFuZWwtbGFiZWxcIj5PVVRHT0lORyBNRU1PIERSQUZUIFx1MDBCNyAke21lbW8uY29kZX08L3NwYW4+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwiZm9udC1tb25vXCIgc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojZDZlM2YwO1wiPlRPOiAke3JlY2lwaWVudC5uYW1lLnRvVXBwZXJDYXNlKCl9PC9zcGFuPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGlmICh0aGlzLnN0YW1wVGV4dCkge1xuICAgICAgY29uc3Qgc3RhbXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHN0YW1wLmNsYXNzTmFtZSA9IGBjZC1zdGFtcCAke3RoaXMuc3RhbXBUZXh0LmlzTWlzbWF0Y2ggPyAnbWlzbWF0Y2gnIDogJyd9YDtcbiAgICAgIHN0YW1wLnRleHRDb250ZW50ID0gdGhpcy5zdGFtcFRleHQubGFiZWw7XG4gICAgICByaWdodFBhbmVsLmFwcGVuZENoaWxkKHN0YW1wKTtcbiAgICB9XG5cbiAgICBjb25zdCBib2R5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgYm9keS5jbGFzc05hbWUgPSAnY2QtcGFuZWwtYm9keSc7XG5cbiAgICBjb25zdCBtZXRhID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgbWV0YS5jbGFzc05hbWUgPSAnY2QtZHJhZnQtbWV0YSc7XG4gICAgbWV0YS5pbm5lckhUTUwgPSBgXG4gICAgICA8c3Bhbj5GUk9NOiBKdW5pb3IgQ2l0eSBGZWxsb3c8L3NwYW4+XG4gICAgICA8c3Bhbj5ERVBUOiAke3JlY2lwaWVudC5kZXBhcnRtZW50fTwvc3Bhbj5cbiAgICBgO1xuICAgIGJvZHkuYXBwZW5kQ2hpbGQobWV0YSk7XG5cbiAgICAvLyBCdWlsZCBpbnRlcmFjdGl2ZSBkcmFmdCB0ZXh0IHdpdGggaW5saW5lIHNsb3RzXG4gICAgY29uc3QgcGFwZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBwYXBlci5jbGFzc05hbWUgPSAnY2QtZHJhZnQtcGFwZXInO1xuXG4gICAgY29uc3QgcGFydHMgPSBtZW1vLmRyYWZ0VGVtcGxhdGUuc3BsaXQoLyhcXHtcXHtzbG90XFxkK1xcfVxcfSkvZyk7XG4gICAgZm9yIChjb25zdCBwYXJ0IG9mIHBhcnRzKSB7XG4gICAgICBjb25zdCBtYXRjaCA9IHBhcnQubWF0Y2goL15cXHtcXHsoc2xvdFxcZCspXFx9XFx9JC8pO1xuICAgICAgaWYgKCFtYXRjaCkge1xuICAgICAgICBwYXBlci5hcHBlbmRDaGlsZChkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZShwYXJ0KSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3Qgc2xvdElkID0gbWF0Y2hbMV07XG4gICAgICBjb25zdCBzbG90SWR4ID0gbWVtby5zbG90cy5maW5kSW5kZXgoKHMpID0+IHMuaWQgPT09IHNsb3RJZCk7XG4gICAgICBjb25zdCB2YWxXb3JkSWQgPSB0aGlzLnNsb3RWYWx1ZXNbc2xvdElkXTtcbiAgICAgIGNvbnN0IHNsb3RCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIHNsb3RCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgc2xvdEJ0bi5jbGFzc05hbWUgPSAnY2Qtc2xvdCc7XG4gICAgICBzbG90QnRuLmRhdGFzZXQuc2xvdElkID0gc2xvdElkO1xuXG4gICAgICBpZiAodmFsV29yZElkKSB7XG4gICAgICAgIHNsb3RCdG4uY2xhc3NMaXN0LmFkZCgnZmlsbGVkJyk7XG4gICAgICAgIHNsb3RCdG4udGV4dENvbnRlbnQgPSBgJHtWT0NBQlVMQVJZW3ZhbFdvcmRJZF0/LndvcmQgPz8gdmFsV29yZElkfSBcdTAwRDdgO1xuICAgICAgICBzbG90QnRuLnRpdGxlID0gJ0NsaWNrIHRvIHJlbW92ZSB3b3JkJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNsb3RCdG4udGV4dENvbnRlbnQgPSBgQkxBTksgJHtzbG90SWR4ICsgMX1gO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRTbG90SWQgPT09IHNsb3RJZCkge1xuICAgICAgICBzbG90QnRuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZS10YXJnZXQnKTtcbiAgICAgIH1cblxuICAgICAgc2xvdEJ0bi5vbmNsaWNrID0gKCkgPT4gdGhpcy5jbGVhclNsb3Qoc2xvdElkKTtcblxuICAgICAgLy8gRHJhZy1hbmQtZHJvcCBkcm9wem9uZVxuICAgICAgc2xvdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdkcmFnb3ZlcicsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2xvdEJ0bi5jbGFzc0xpc3QuYWRkKCdkcmFnLW92ZXInKTtcbiAgICAgIH0pO1xuICAgICAgc2xvdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdkcmFnbGVhdmUnLCAoKSA9PiB7XG4gICAgICAgIHNsb3RCdG4uY2xhc3NMaXN0LnJlbW92ZSgnZHJhZy1vdmVyJyk7XG4gICAgICB9KTtcbiAgICAgIHNsb3RCdG4uYWRkRXZlbnRMaXN0ZW5lcignZHJvcCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2xvdEJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKTtcbiAgICAgICAgY29uc3Qgd2lkID0gZS5kYXRhVHJhbnNmZXI/LmdldERhdGEoJ3RleHQvcGxhaW4nKSB8fCB0aGlzLmRyYWdXb3JkSWQ7XG4gICAgICAgIGlmICh3aWQpIHtcbiAgICAgICAgICBjaXZpY0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5wbGFjZVdvcmRJbkFjdGl2ZVNsb3Qod2lkLCBzbG90SWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgcGFwZXIuYXBwZW5kQ2hpbGQoc2xvdEJ0bik7XG4gICAgfVxuICAgIGJvZHkuYXBwZW5kQ2hpbGQocGFwZXIpO1xuXG4gICAgLy8gU3VidGxlIGNvbnRleHQgaGludHMgZm9yIHRoZSBzbG90c1xuICAgIGNvbnN0IGhpbnRzQm94ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgaGludHNCb3guY2xhc3NOYW1lID0gJ2NkLXNsb3QtaGludHMnO1xuICAgIGhpbnRzQm94LmlubmVySFRNTCA9IG1lbW8uc2xvdHNcbiAgICAgIC5tYXAoXG4gICAgICAgIChzLCBpZHgpID0+XG4gICAgICAgICAgYDxkaXY+PHN0cm9uZyBjbGFzcz1cImZvbnQtbW9ub1wiIHN0eWxlPVwiZm9udC1zaXplOjExcHg7Y29sb3I6IzIyMzI0NDtcIj5CTEFOSyAke1xuICAgICAgICAgICAgaWR4ICsgMVxuICAgICAgICAgIH06PC9zdHJvbmc+ICR7cy5jb250ZXh0SGludH08L2Rpdj5gXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG4gICAgYm9keS5hcHBlbmRDaGlsZChoaW50c0JveCk7XG5cbiAgICByaWdodFBhbmVsLmFwcGVuZENoaWxkKGJvZHkpO1xuXG4gICAgY29uc3QgZm9vdGVyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgZm9vdGVyLmNsYXNzTmFtZSA9ICdjZC1kcmFmdC1mb290ZXInO1xuXG4gICAgY29uc3QgdGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgIHRpcC5jbGFzc05hbWUgPSAnY2QtaGVscGVyLXRpcCc7XG4gICAgdGlwLnRleHRDb250ZW50ID0gdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgID8gJ1RhcCBhIHdvcmQgY2FyZCB0byBwbGFjZSBcdTAwQjcgVGFwID8gZm9yIGdsb3NzJ1xuICAgICAgOiAnQ2xpY2sgb3IgZHJhZyB3b3JkcyBpbnRvIGJsYW5rcyBcdTAwQjcgSG92ZXIgb3IgY2xpY2sgPyBmb3IgZ2xvc3MnO1xuICAgIGZvb3Rlci5hcHBlbmRDaGlsZCh0aXApO1xuXG4gICAgY29uc3QgZGlzcGF0Y2hCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBkaXNwYXRjaEJ0bi5jbGFzc05hbWUgPSAnY2QtYnRuIGNkLWJ0bi10ZWFsJztcbiAgICBkaXNwYXRjaEJ0bi5pZCA9ICdkaXNwYXRjaC1idG4nO1xuICAgIGRpc3BhdGNoQnRuLmRpc2FibGVkID0gIXRoaXMuYXJlQWxsU2xvdHNGaWxsZWQoKTtcbiAgICBkaXNwYXRjaEJ0bi50ZXh0Q29udGVudCA9ICdEaXNwYXRjaCBNZW1vJztcbiAgICBkaXNwYXRjaEJ0bi5vbmNsaWNrID0gKCkgPT4ge1xuICAgICAgY2l2aWNBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5kaXNwYXRjaEN1cnJlbnRNZW1vKCk7XG4gICAgfTtcbiAgICBmb290ZXIuYXBwZW5kQ2hpbGQoZGlzcGF0Y2hCdG4pO1xuXG4gICAgcmlnaHRQYW5lbC5hcHBlbmRDaGlsZChmb290ZXIpO1xuXG4gICAgbWFpbi5hcHBlbmRDaGlsZChsZWZ0UGFuZWwpO1xuICAgIG1haW4uYXBwZW5kQ2hpbGQocmlnaHRQYW5lbCk7XG4gICAgcmV0dXJuIG1haW47XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkV29yZEJhbmsobWVtbzogTWVtb0RhdGEpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgdHJheSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NlY3Rpb24nKTtcbiAgICB0cmF5LmNsYXNzTmFtZSA9ICdjZC13b3JkYmFuayBjZC1pbnRlcmFjdGl2ZSc7XG5cbiAgICBjb25zdCB1c2VkV29yZHMgPSBuZXcgU2V0KE9iamVjdC52YWx1ZXModGhpcy5zbG90VmFsdWVzKS5maWx0ZXIoQm9vbGVhbikpO1xuICAgIGNvbnN0IGhlYWQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBoZWFkLmNsYXNzTmFtZSA9ICdjZC13b3JkYmFuay1oZWFkJztcbiAgICBoZWFkLmlubmVySFRNTCA9IGBcbiAgICAgIDxzcGFuPlRJRVItMiBBQ0FERU1JQyBXT1JEIEJBTks8L3NwYW4+XG4gICAgICA8c3Bhbj4ke3VzZWRXb3Jkcy5zaXplfSAvICR7bWVtby5zbG90cy5sZW5ndGh9IFNMT1RTIEZJTExFRDwvc3Bhbj5cbiAgICBgO1xuICAgIHRyYXkuYXBwZW5kQ2hpbGQoaGVhZCk7XG5cbiAgICBjb25zdCBjYXJkc1dyYXAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBjYXJkc1dyYXAuY2xhc3NOYW1lID0gJ2NkLXdvcmRiYW5rLWNhcmRzJztcblxuICAgIG1lbW8ud29yZEJhbmtJZHMuZm9yRWFjaCgod29yZElkKSA9PiB7XG4gICAgICBjb25zdCB3b3JkID0gVk9DQUJVTEFSWVt3b3JkSWRdO1xuICAgICAgaWYgKCF3b3JkKSByZXR1cm47XG4gICAgICBjb25zdCBpc1VzZWQgPSB1c2VkV29yZHMuaGFzKHdvcmRJZCk7XG5cbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYGNkLXdvcmQtY2FyZCAke2lzVXNlZCA/ICd1c2VkJyA6ICcnfWA7XG4gICAgICBjYXJkLmRyYWdnYWJsZSA9ICFpc1VzZWQ7XG4gICAgICBjYXJkLmRhdGFzZXQud29yZElkID0gd29yZElkO1xuXG4gICAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImNkLXdvcmQtbWFpblwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2Qtd29yZC10ZXh0XCI+JHt3b3JkLndvcmR9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2Qtd29yZC1wb3NcIj4ke3dvcmQucGFydE9mU3BlZWNofTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuXG4gICAgICBjb25zdCBnbG9zc0J0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgZ2xvc3NCdG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgZ2xvc3NCdG4uY2xhc3NOYW1lID0gYGNkLWdsb3NzLWJ0biAke3RoaXMudG9vbHRpcFdvcmRJZCA9PT0gd29yZElkID8gJ2FjdGl2ZScgOiAnJ31gO1xuICAgICAgZ2xvc3NCdG4udGV4dENvbnRlbnQgPSAnPyc7XG4gICAgICBnbG9zc0J0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgRGVmaW5pdGlvbiBmb3IgJHt3b3JkLndvcmR9YCk7XG4gICAgICBnbG9zc0J0bi5vbmNsaWNrID0gKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgY2l2aWNBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBpZiAodGhpcy50b29sdGlwV29yZElkID09PSB3b3JkSWQgJiYgdGhpcy50b29sdGlwUGlubmVkKSB7XG4gICAgICAgICAgdGhpcy5oaWRlVG9vbHRpcCh0cnVlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNob3dUb29sdGlwKHdvcmRJZCwgY2FyZCwgdHJ1ZSk7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGdsb3NzQnRuKTtcblxuICAgICAgLy8gSG92ZXIgdG9vbHRpcCBvbiBkZXNrdG9wXG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlZW50ZXInLCAoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5pc0NvYXJzZVBvaW50ZXIgJiYgIXRoaXMudG9vbHRpcFBpbm5lZCkge1xuICAgICAgICAgIHRoaXMuc2hvd1Rvb2x0aXAod29yZElkLCBjYXJkLCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWxlYXZlJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMudG9vbHRpcFBpbm5lZCkge1xuICAgICAgICAgIHRoaXMuaGlkZVRvb2x0aXAoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgLy8gQ2xpY2sgdG8gcGxhY2UgaW50byBhY3RpdmUvbmV4dCBlbXB0eSBzbG90XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoaXNVc2VkKSByZXR1cm47XG4gICAgICAgIGNpdmljQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5oaWRlVG9vbHRpcCh0cnVlKTtcbiAgICAgICAgdGhpcy5wbGFjZVdvcmRJbkFjdGl2ZVNsb3Qod29yZElkKTtcbiAgICAgIH0pO1xuXG4gICAgICAvLyBEcmFnIHN1cHBvcnRcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ3N0YXJ0JywgKGUpID0+IHtcbiAgICAgICAgaWYgKGlzVXNlZCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5kcmFnV29yZElkID0gd29yZElkO1xuICAgICAgICB0aGlzLmhpZGVUb29sdGlwKHRydWUpO1xuICAgICAgICBlLmRhdGFUcmFuc2Zlcj8uc2V0RGF0YSgndGV4dC9wbGFpbicsIHdvcmRJZCk7XG4gICAgICB9KTtcbiAgICAgIGNhcmQuYWRkRXZlbnRMaXN0ZW5lcignZHJhZ2VuZCcsICgpID0+IHtcbiAgICAgICAgdGhpcy5kcmFnV29yZElkID0gbnVsbDtcbiAgICAgIH0pO1xuXG4gICAgICBjYXJkc1dyYXAuYXBwZW5kQ2hpbGQoY2FyZCk7XG4gICAgfSk7XG5cbiAgICB0cmF5LmFwcGVuZENoaWxkKGNhcmRzV3JhcCk7XG4gICAgcmV0dXJuIHRyYXk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkT3V0Y29tZU1vZGFsKG1vZGFsOiBPdXRjb21lTW9kYWxTdGF0ZSk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBiYWNrZHJvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJhY2tkcm9wLmNsYXNzTmFtZSA9ICdjZC1tb2RhbC1iYWNrZHJvcCc7XG5cbiAgICBjb25zdCByZXNwb25kZXIgPSBDSEFSQUNURVJTW21vZGFsLnJlc3BvbmRlcklkXTtcbiAgICBjb25zdCBib3ggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBib3guY2xhc3NOYW1lID0gJ2NkLW1vZGFsJztcblxuICAgIGJveC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiY2QtbW9kYWwtYmFubmVyICR7bW9kYWwua2luZH1cIj5cbiAgICAgICAgPHNwYW4+JHttb2RhbC5raW5kID09PSAnc3VjY2VzcycgPyAnXHUyNzEzIERJU1BBVENIIFJFU09MVkVEIENMRUFOTFknIDogJyEgSU5URVJERVBBUlRNRU5UQUwgTUlTVU5ERVJTVEFORElORyd9PC9zcGFuPlxuICAgICAgICA8c3Bhbj4ke1xuICAgICAgICAgIG1vZGFsLmtpbmQgPT09ICdzdWNjZXNzJyAmJiBtb2RhbC5wb2ludHNFYXJuZWRcbiAgICAgICAgICAgID8gYCske21vZGFsLnBvaW50c0Vhcm5lZH0gQ0lWSUMgVFJVU1RgXG4gICAgICAgICAgICA6ICdSRVZJU0lPTiBSRVFVSVJFRCdcbiAgICAgICAgfTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImNkLW1vZGFsLXJlcGx5XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjZC1wb3J0cmFpdC1mcmFtZVwiPlxuICAgICAgICAgIDxpbWcgc3JjPVwiJHtyZXNwb25kZXIucG9ydHJhaXRQYXRofVwiIGFsdD1cIiR7cmVzcG9uZGVyLm5hbWV9XCI+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2PlxuICAgICAgICAgIDxoMyBjbGFzcz1cImNkLW1vZGFsLXRpdGxlXCI+JHttb2RhbC5oZWFkbGluZX08L2gzPlxuICAgICAgICAgIDxwIGNsYXNzPVwiY2QtbW9kYWwtYm9keVwiPiR7bW9kYWwucmVwbHlUZXh0fTwvcD5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjZC1pbnNpZ2h0LWJveFwiPlxuICAgICAgICA8c3Ryb25nPiR7bW9kYWwuaW5zaWdodExhYmVsfTwvc3Ryb25nPlxuICAgICAgICAke21vZGFsLmluc2lnaHRUZXh0fVxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2QtbW9kYWwtYWN0aW9uc1wiIGlkPVwiY2QtbW9kYWwtYWN0aW9uc1wiPjwvZGl2PlxuICAgIGA7XG5cbiAgICBjb25zdCBhY3Rpb25zID0gYm94LnF1ZXJ5U2VsZWN0b3IoJyNjZC1tb2RhbC1hY3Rpb25zJykgYXMgSFRNTEVsZW1lbnQ7XG4gICAgaWYgKG1vZGFsLmtpbmQgPT09ICdtaXNtYXRjaCcpIHtcbiAgICAgIGNvbnN0IHJldmlzZUJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgcmV2aXNlQnRuLmNsYXNzTmFtZSA9ICdjZC1idG4gY2QtYnRuLXByaW1hcnknO1xuICAgICAgcmV2aXNlQnRuLmlkID0gJ3JldmlzZS1idG4nO1xuICAgICAgcmV2aXNlQnRuLnRleHRDb250ZW50ID0gJ1JldmlzZSBNZW1vJztcbiAgICAgIHJldmlzZUJ0bi5vbmNsaWNrID0gKCkgPT4gdGhpcy5yZXZpc2VBZnRlck1pc21hdGNoKCk7XG4gICAgICBhY3Rpb25zLmFwcGVuZENoaWxkKHJldmlzZUJ0bik7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGNoYXB0ZXIgPSB0aGlzLmdldEN1cnJlbnRDaGFwdGVyKCkhO1xuICAgICAgY29uc3QgaXNMYXN0TWVtbyA9IHRoaXMuYWN0aXZlTWVtb0luZGV4ICsgMSA+PSBjaGFwdGVyLm1lbW9zLmxlbmd0aDtcbiAgICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIG5leHRCdG4uY2xhc3NOYW1lID0gJ2NkLWJ0biBjZC1idG4tdGVhbCc7XG4gICAgICBuZXh0QnRuLmlkID0gJ25leHQtbWVtby1idG4nO1xuICAgICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9IGlzTGFzdE1lbW8gPyAnQ29tbWlzc2lvbiBVcGdyYWRlJyA6ICdOZXh0IE1lbW8nO1xuICAgICAgbmV4dEJ0bi5vbmNsaWNrID0gKCkgPT4gdGhpcy5hZHZhbmNlQWZ0ZXJTdWNjZXNzKCk7XG4gICAgICBhY3Rpb25zLmFwcGVuZENoaWxkKG5leHRCdG4pO1xuICAgIH1cblxuICAgIGJhY2tkcm9wLmFwcGVuZENoaWxkKGJveCk7XG4gICAgcmV0dXJuIGJhY2tkcm9wO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZENoYXB0ZXJDb21wbGV0ZU1vZGFsKGNoOiBDaGFwdGVyRGF0YSwgaXNGaW5hbFZpY3Rvcnk6IGJvb2xlYW4pOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgYmFja2Ryb3AgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBiYWNrZHJvcC5jbGFzc05hbWUgPSAnY2QtbW9kYWwtYmFja2Ryb3AnO1xuXG4gICAgY29uc3QgbGVhZCA9IENIQVJBQ1RFUlNbY2gubGVhZENoYXJhY3RlcklkXTtcbiAgICBjb25zdCBwYXJ0bmVyID0gQ0hBUkFDVEVSU1tjaC5wYXJ0bmVyQ2hhcmFjdGVySWRdO1xuICAgIGNvbnN0IGJveCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIGJveC5jbGFzc05hbWUgPSAnY2QtbW9kYWwnO1xuXG4gICAgYm94LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJjZC1tb2RhbC1iYW5uZXIgdXBncmFkZVwiPlxuICAgICAgICA8c3Bhbj4ke2lzRmluYWxWaWN0b3J5ID8gJ1x1MjYwNSBORVcgVkVSSURJQSBDQU1QQUlHTiBDT01QTEVURScgOiBgXHUyNjA1IENIQVBURVIgJHtjaC5udW1iZXJ9IENPTVBMRVRFYH08L3NwYW4+XG4gICAgICAgIDxzcGFuPiR7Y2gudXBncmFkZS5kZXBhcnRtZW50VGFnfTwvc3Bhbj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImNkLW1vZGFsLXJlcGx5XCI+XG4gICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7Z2FwOjhweDtmbGV4LXNocmluazowO1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZC1taW5pLXBvcnRyYWl0XCI+PGltZyBzcmM9XCIke2xlYWQucG9ydHJhaXRQYXRofVwiIGFsdD1cIiR7bGVhZC5uYW1lfVwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZC1taW5pLXBvcnRyYWl0XCI+PGltZyBzcmM9XCIke3BhcnRuZXIucG9ydHJhaXRQYXRofVwiIGFsdD1cIiR7cGFydG5lci5uYW1lfVwiPjwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdj5cbiAgICAgICAgICA8aDMgY2xhc3M9XCJjZC1tb2RhbC10aXRsZVwiPlVubG9ja2VkOiAke2NoLnVwZ3JhZGUubmFtZX08L2gzPlxuICAgICAgICAgIDxwIGNsYXNzPVwiY2QtbW9kYWwtYm9keVwiPiR7Y2gudXBncmFkZS5kZXNjcmlwdGlvbn08L3A+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiY2QtaW5zaWdodC1ib3hcIj5cbiAgICAgICAgPHN0cm9uZz5GZWxsb3dzaGlwIFJlY29yZDwvc3Ryb25nPlxuICAgICAgICBDaXZpYyBUcnVzdDogPGI+JHt0aGlzLnNhdmUuY2l2aWNUcnVzdH08L2I+IFx1MDBCNyBDaXZpYyBVcGdyYWRlcyBPbmxpbmU6IDxiPiR7dGhpcy5zYXZlLnVubG9ja2VkVXBncmFkZUlkcy5sZW5ndGh9LyR7Q0hBUFRFUlMubGVuZ3RofTwvYj4gXHUwMEI3IFRpZXItMiBXb3JkcyBNYXN0ZXJlZDogPGI+JHt0aGlzLnNhdmUubWFzdGVyZWRXb3JkSWRzLmxlbmd0aH08L2I+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJjZC1tb2RhbC1hY3Rpb25zXCIgaWQ9XCJjZC1jb21wbGV0ZS1hY3Rpb25zXCI+PC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IGFjdGlvbnMgPSBib3gucXVlcnlTZWxlY3RvcignI2NkLWNvbXBsZXRlLWFjdGlvbnMnKSBhcyBIVE1MRWxlbWVudDtcblxuICAgIGNvbnN0IG92ZXJ2aWV3QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgb3ZlcnZpZXdCdG4uY2xhc3NOYW1lID0gJ2NkLWJ0biBjZC1idG4tcGFwZXInO1xuICAgIG92ZXJ2aWV3QnRuLnRleHRDb250ZW50ID0gJ0NpdHkgT3ZlcnZpZXcnO1xuICAgIG92ZXJ2aWV3QnRuLm9uY2xpY2sgPSAoKSA9PiB7XG4gICAgICBjaXZpY0F1ZGlvLnBsYXlTZngoJ3BhcGVyX3J1c3RsZScpO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnb3ZlcnZpZXcnO1xuICAgICAgdGhpcy5iYWNrZHJvcC5zZXRNb2RlKHRoaXMuc2NyZWVuLCB0aGlzLnNhdmUudW5sb2NrZWRVcGdyYWRlSWRzKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfTtcbiAgICBhY3Rpb25zLmFwcGVuZENoaWxkKG92ZXJ2aWV3QnRuKTtcblxuICAgIGlmICghaXNGaW5hbFZpY3RvcnkgJiYgdGhpcy5hY3RpdmVDaGFwdGVySW5kZXggKyAxIDwgQ0hBUFRFUlMubGVuZ3RoKSB7XG4gICAgICBjb25zdCBuZXh0Q2hCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIG5leHRDaEJ0bi5jbGFzc05hbWUgPSAnY2QtYnRuIGNkLWJ0bi1wcmltYXJ5JztcbiAgICAgIG5leHRDaEJ0bi50ZXh0Q29udGVudCA9IGBTdGFydCBDaGFwdGVyICR7dGhpcy5hY3RpdmVDaGFwdGVySW5kZXggKyAyfWA7XG4gICAgICBuZXh0Q2hCdG4ub25jbGljayA9ICgpID0+IHRoaXMub3BlbkNoYXB0ZXIodGhpcy5hY3RpdmVDaGFwdGVySW5kZXggKyAxKTtcbiAgICAgIGFjdGlvbnMuYXBwZW5kQ2hpbGQobmV4dENoQnRuKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcmVwbGF5QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICByZXBsYXlCdG4uY2xhc3NOYW1lID0gJ2NkLWJ0biBjZC1idG4tcHJpbWFyeSc7XG4gICAgICByZXBsYXlCdG4udGV4dENvbnRlbnQgPSAnUmVwbGF5IEZyb20gQ2guIDEnO1xuICAgICAgcmVwbGF5QnRuLm9uY2xpY2sgPSAoKSA9PiB0aGlzLm9wZW5DaGFwdGVyKDApO1xuICAgICAgYWN0aW9ucy5hcHBlbmRDaGlsZChyZXBsYXlCdG4pO1xuICAgIH1cblxuICAgIGJhY2tkcm9wLmFwcGVuZENoaWxkKGJveCk7XG4gICAgcmV0dXJuIGJhY2tkcm9wO1xuICB9XG59XG5cbmNvbnN0IHJvb3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcHAtcm9vdCcpO1xuY29uc3QgY2FudmFzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmctY2FudmFzJykgYXMgSFRNTENhbnZhc0VsZW1lbnQgfCBudWxsO1xuXG5pZiAocm9vdEVsICYmIGNhbnZhc0VsKSB7XG4gIGNvbnN0IGFwcCA9IG5ldyBDaXZpY0Rpc3BhdGNoQXBwKHJvb3RFbCwgY2FudmFzRWwpO1xuICB2b2lkIGFwcC5ib290KCk7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQTREQSxNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNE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QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBc21DcEIsYUFBUyxLQUFLLFlBQVksS0FBSztBQUFBLEVBQ2pDOzs7QUNubENBLE1BQU0sbUJBQU4sTUFBdUI7QUFBQSxJQUNiO0FBQUEsSUFDQTtBQUFBLElBQ0EsT0FBa0IsZ0JBQWdCLFlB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
