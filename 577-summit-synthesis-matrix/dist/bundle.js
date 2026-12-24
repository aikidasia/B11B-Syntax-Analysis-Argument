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

  // src/data/topics.ts
  var DEBATE_TOPICS = [
    {
      id: "food-systems",
      summitNumber: "SUMMIT I",
      title: "Future of the Food Supply",
      subtitle: "Urban Vertical Farming vs. Rural Regenerative Farms",
      treatyName: "Accord on Resilient Harvests",
      authorA: {
        id: "authorA",
        name: "Dr. Elena Vance",
        publication: "Metro AgriTech Quarterly",
        headline: "Towers of Harvest",
        stanceTag: "Urban Vertical Farming",
        paragraphs: [
          "Conventional industrial monoculture strains our natural resources, and growing cities urgently need more dependable local food sources. Converting vacant city warehouses into stacked indoor farms lets communities harvest leafy greens year-round, completely shielded from droughts and hailstorms.",
          "Growing produce inside city limits also slashes delivery-truck miles. A 2024 review found indoor farms cut fresh-produce water use by 70%, yet require 4\xD7 more electricity per pound than open fields. With rooftop solar expanding fast, trading clean electricity to save scarce fresh water is a bargain."
        ],
        highlightedStat: "cut fresh-produce water use by 70%, yet require 4\xD7 more electricity per pound"
      },
      authorB: {
        id: "authorB",
        name: "Marcus Holloway",
        publication: "Prairie Soil Review",
        headline: "Roots Over LEDs",
        stanceTag: "Rural Regenerative Farms",
        paragraphs: [
          "Conventional industrial farming undeniably strains natural resources, and every community deserves a more dependable food supply. Yet the answer lies in healing living earth\u2014using cover crops and rotational grazing to rebuild topsoil carbon and shelter vital pollinators.",
          "Indoor towers cannot affordably raise staple grains like wheat or beans under artificial LEDs. That same 2024 review showed indoor farms cut fresh-produce water use by 70%, yet require 4\xD7 more electricity per pound. Replacing sunlight with power-hungry lamps simply trades water stress for a heavier energy footprint."
        ],
        highlightedStat: "cut fresh-produce water use by 70%, yet require 4\xD7 more electricity per pound"
      },
      tokens: [
        {
          id: "t1-1",
          text: "Indoor towers shield crops from droughts and hailstorms.",
          correctZone: "authorA",
          hint: "Check who emphasizes climate-controlled indoor protection from severe weather.",
          evidenceTag: "Climate Control"
        },
        {
          id: "t1-2",
          text: "Conventional industrial farming strains natural resources.",
          correctZone: "shared",
          hint: "Re-read the opening sentence of both op-eds\u2014both authors start from this same concern.",
          evidenceTag: "Shared Premise"
        },
        {
          id: "t1-3",
          text: "Cover crops rebuild living topsoil and support pollinators.",
          correctZone: "authorB",
          hint: "Look for the author focused on ecological soil health and pollinators.",
          evidenceTag: "Soil Ecology"
        },
        {
          id: "t1-4",
          text: "Repurposing city warehouses slashes delivery-truck emissions.",
          correctZone: "authorA",
          hint: "Which op-ed highlights growing food inside city limits to reduce shipping miles?",
          evidenceTag: "Urban Logistics"
        },
        {
          id: "t1-5",
          text: "Communities need more dependable, resilient food sources.",
          correctZone: "shared",
          hint: "Both authors agree on this goal, even though they propose different methods.",
          evidenceTag: "Shared Goal"
        },
        {
          id: "t1-6",
          text: "Staple grains like wheat are impractical to grow under LEDs.",
          correctZone: "authorB",
          hint: "Look at who points out the crop-variety limits of artificial lighting.",
          evidenceTag: "Crop Limits"
        }
      ],
      statisticChallenge: {
        statQuote: "\u201CA 2024 review found indoor farms cut fresh-produce water use by 70%, yet require 4\xD7 more electricity per pound than open fields.\u201D",
        question: "Why do Dr. Vance and Marcus Holloway draw opposite conclusions from this exact same statistic?",
        options: [
          {
            id: "opt-a",
            label: "A",
            text: "Vance prioritizes saving scarce water and expects solar power to offset electricity, while Holloway sees the high energy demand as a worse climate trade-off than restoring soil.",
            isCorrect: true,
            feedback: "Exact synthesis! Both accept the numbers, but weigh water savings vs. energy cost differently."
          },
          {
            id: "opt-b",
            label: "B",
            text: "Holloway claims the 70% water-savings figure was fabricated, whereas Vance trusts the 2024 review.",
            isCorrect: false,
            feedback: "Neither author disputes the accuracy of the study\u2014they accept the same numbers."
          },
          {
            id: "opt-c",
            label: "C",
            text: "Vance argues open fields never use electricity, while Holloway argues cities do not need fresh vegetables.",
            isCorrect: false,
            feedback: "Check both passages carefully\u2014neither author makes that extreme claim."
          },
          {
            id: "opt-d",
            label: "D",
            text: "Both authors misunderstand whether the statistic measures water usage or delivery-truck fuel.",
            isCorrect: false,
            feedback: "Both authors quote the water and electricity figures accurately; their values differ."
          }
        ],
        synthesisTakeaway: "Treaty Clause: Combine urban vertical farms for water-scarce leafy greens with rural regenerative farms for staple grains and healthy soil."
      }
    },
    {
      id: "school-calendar",
      summitNumber: "SUMMIT II",
      title: "Rethinking the School Calendar",
      subtitle: "4-Day School Week vs. Extended Learning Year",
      treatyName: "Charter on Balanced Learning Time",
      authorA: {
        id: "authorA",
        name: "Supt. Priya Nair",
        publication: "District Innovation Brief",
        headline: "Four Focused Days",
        stanceTag: "4-Day School Week",
        paragraphs: [
          "Teacher burnout threatens classroom quality nationwide, and any schedule reform must respect family routines. Shifting to four focused instructional days gives educators dedicated Friday planning time, helps retain experienced staff, and trims district bus and heating costs.",
          "Critics worry about lost classroom hours, yet across 120 districts surveyed, switching calendars changed average test scores by less than 2%, while teacher applications rose 18%. Steady scores paired with a hiring surge prove students thrive when teachers are rested and supported."
        ],
        highlightedStat: "changed average test scores by less than 2%, while teacher applications rose 18%"
      },
      authorB: {
        id: "authorB",
        name: "Prof. David Okafor",
        publication: "National Education Forum",
        headline: "Time Builds Mastery",
        stanceTag: "Extended Balanced Year",
        paragraphs: [
          "We all know teacher burnout harms classroom quality and that calendar shifts deeply affect family routines. However, closing schools every Friday creates painful childcare costs and meal gaps for working households, whereas shorter summer breaks curb seasonal learning loss.",
          "Supporters cite that across 120 districts surveyed, switching calendars changed average test scores by less than 2%, while teacher applications rose 18%. To me, flat test scores mean the schedule fails to lift struggling readers\u2014and higher applications cannot replace five dependable days of student support."
        ],
        highlightedStat: "changed average test scores by less than 2%, while teacher applications rose 18%"
      },
      tokens: [
        {
          id: "t2-1",
          text: "A four-day schedule lowers district bus and heating costs.",
          correctZone: "authorA",
          hint: "Which author points to operational savings on buses and utilities?",
          evidenceTag: "Budget Savings"
        },
        {
          id: "t2-2",
          text: "Teacher burnout is a serious threat to classroom quality.",
          correctZone: "shared",
          hint: "Look at the first sentence of both articles\u2014both acknowledge this issue.",
          evidenceTag: "Shared Concern"
        },
        {
          id: "t2-3",
          text: "Closing on Fridays creates childcare and school-meal gaps.",
          correctZone: "authorB",
          hint: "Check who warns about working families needing five-day childcare and meals.",
          evidenceTag: "Family Impact"
        },
        {
          id: "t2-4",
          text: "Dedicated Friday planning time helps retain experienced staff.",
          correctZone: "authorA",
          hint: "Which op-ed argues Friday prep hours keep teachers from leaving?",
          evidenceTag: "Staff Retention"
        },
        {
          id: "t2-5",
          text: "Calendar reforms must carefully account for family routines.",
          correctZone: "shared",
          hint: "Both authors explicitly state that family schedules matter.",
          evidenceTag: "Shared Priority"
        },
        {
          id: "t2-6",
          text: "Shorter summer breaks help prevent seasonal learning loss.",
          correctZone: "authorB",
          hint: "Look for the author advocating a balanced year with shorter summers.",
          evidenceTag: "Retention of Skills"
        }
      ],
      statisticChallenge: {
        statQuote: "\u201CAcross 120 districts surveyed, switching calendars changed average test scores by less than 2%, while teacher applications rose 18%.\u201D",
        question: "Why do Supt. Nair and Prof. Okafor interpret this exact same survey result in opposite ways?",
        options: [
          {
            id: "opt-a",
            label: "A",
            text: "Nair believes test scores rose by 18%, while Okafor believes applications fell by 2%.",
            isCorrect: false,
            feedback: "Re-read the quote\u2014both authors cite the exact same numbers accurately."
          },
          {
            id: "opt-b",
            label: "B",
            text: "Nair treats steady scores plus an 18% hiring boost as proof of a healthy system, whereas Okafor argues flat scores show no academic gain and ignore Friday family needs.",
            isCorrect: true,
            feedback: "Spot on! Nair values stability and recruitment; Okafor demands measurable academic growth and five-day support."
          },
          {
            id: "opt-c",
            label: "C",
            text: "Okafor argues teacher recruitment never matters to schools, while Nair argues families prefer longer summers.",
            isCorrect: false,
            feedback: "Okafor still agrees burnout matters, and Nair does not argue for longer summers."
          },
          {
            id: "opt-d",
            label: "D",
            text: "The two authors are looking at completely different surveys from different countries.",
            isCorrect: false,
            feedback: "Both authors explicitly reference the same 120-district survey."
          }
        ],
        synthesisTakeaway: "Treaty Clause: Fund protected teacher planning time and optional Friday enrichment/meal hubs so staff stay supported without stranding working families."
      }
    },
    {
      id: "urban-mobility",
      summitNumber: "SUMMIT III",
      title: "Designing Tomorrow\u2019s Streets",
      subtitle: "Autonomous Transit Shuttles vs. Protected Bike Networks",
      treatyName: "Compact on Safe Civic Mobility",
      authorA: {
        id: "authorA",
        name: "Camille Sato",
        publication: "Civic Mobility Ledger",
        headline: "Smart Shuttles for All",
        stanceTag: "Autonomous Transit",
        paragraphs: [
          "Heavy solo-car congestion damages urban air quality, and our streets clearly need a safety redesign. Investing in electric autonomous micro-shuttles delivers on-demand routes that serve older residents, riders with disabilities, and commuters facing freezing rain.",
          "A metro pilot found 62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic. Those numbers make the case for enclosed, sensor-guided shuttles that replace short car rides comfortably without exposing travelers to speeding lanes."
        ],
        highlightedStat: "62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic"
      },
      authorB: {
        id: "authorB",
        name: "Tomas Lindqvist",
        publication: "Active Streets Journal",
        headline: "Curbs Before Code",
        stanceTag: "Protected Bike Networks",
        paragraphs: [
          "Solo-car congestion harms urban air quality, and everyone agrees city streets must be redesigned for safety. Building concrete-curbed bike networks costs far less to maintain than high-tech fleets, avoids battery bottlenecks, and boosts daily public health.",
          "That metro pilot revealed 62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic. Three miles is an easy twelve-minute ride\u2014people simply need sturdy physical curbs separating cyclists from cars, not expensive autonomous software."
        ],
        highlightedStat: "62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic"
      },
      tokens: [
        {
          id: "t3-1",
          text: "Enclosed electric shuttles serve older riders and icy-weather commuters.",
          correctZone: "authorA",
          hint: "Check which author emphasizes all-weather accessibility and older commuters.",
          evidenceTag: "Accessibility"
        },
        {
          id: "t3-2",
          text: "Heavy solo-car congestion damages urban air quality.",
          correctZone: "shared",
          hint: "Both authors open their columns by naming this exact urban problem.",
          evidenceTag: "Shared Problem"
        },
        {
          id: "t3-3",
          text: "Concrete-curbed bike lanes cost far less to maintain than fleets.",
          correctZone: "authorB",
          hint: "Which op-ed highlights low-maintenance physical street infrastructure?",
          evidenceTag: "Cost Efficiency"
        },
        {
          id: "t3-4",
          text: "On-demand autonomous pods adapt routes to neighborhood demand.",
          correctZone: "authorA",
          hint: "Look for who argues flexible automated routing serves neighborhoods.",
          evidenceTag: "Adaptive Transit"
        },
        {
          id: "t3-5",
          text: "Current city streets feel unsafe and require a redesign.",
          correctZone: "shared",
          hint: "Both Sato and Lindqvist agree street safety must be transformed.",
          evidenceTag: "Shared Mandate"
        },
        {
          id: "t3-6",
          text: "Active cycling boosts daily public health without battery bottlenecks.",
          correctZone: "authorB",
          hint: "Check who pairs public fitness benefits with avoiding tech supply limits.",
          evidenceTag: "Public Health"
        }
      ],
      statisticChallenge: {
        statQuote: "\u201CA metro pilot found 62% of urban car trips are under three miles, yet 74% of residents felt unsafe near fast traffic.\u201D",
        question: "Why do Sato and Lindqvist use this exact same mobility data to endorse different street investments?",
        options: [
          {
            id: "opt-a",
            label: "A",
            text: "Sato reads traffic fear as a reason to place riders inside weatherproof autonomous vehicles, while Lindqvist reads short 3-mile trips as ideal for cycling once physical curbs block traffic danger.",
            isCorrect: true,
            feedback: "Masterful synthesis! One solves safety via enclosed vehicles, the other via physical street separation."
          },
          {
            id: "opt-b",
            label: "B",
            text: "Lindqvist believes 62% of residents already own bikes, whereas Sato believes nobody travels under three miles.",
            isCorrect: false,
            feedback: "Re-read the pilot finding\u2014it measures the share of car trips under three miles."
          },
          {
            id: "opt-c",
            label: "C",
            text: "Sato wants to keep solo cars on every street, while Lindqvist wants to ban all electric transit.",
            isCorrect: false,
            feedback: "Both authors want to reduce solo-car congestion and improve safety."
          },
          {
            id: "opt-d",
            label: "D",
            text: "The authors disagree on whether three miles is shorter than five miles.",
            isCorrect: false,
            feedback: "Their disagreement is about the best solution for safety and accessibility, not distance math."
          }
        ],
        synthesisTakeaway: "Treaty Clause: Build concrete-protected bike lanes along major corridors while deploying accessible electric shuttles for all-weather and mobility-assisted trips."
      }
    }
  ];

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

  // src/audio/sfx.ts
  var SummitAudio = class {
    manager;
    bgmLoaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.72,
        muteStorageKey: "summit_synthesis_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      try {
        const res = await this.manager.load({
          bgm: "assets/audio/summit_bgm.mp3"
        });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    isMuted() {
      return this.manager.isMuted();
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && this.bgmLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 400 });
      }
      return muted;
    }
    getCtx() {
      if (this.manager.isMuted()) return null;
      this.manager.unlock();
      const ctx = this.manager.context;
      const out = this.manager.sfxGain;
      if (!ctx || !out) return null;
      return { ctx, out };
    }
    /** Soft parchment card pickup rustle */
    playPickup() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.065);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin(i / bufferSize * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1600, now);
      filter.Q.setValueAtTime(1.4, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-3, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.065);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(510, now + 0.045);
      const oGain = ctx.createGain();
      oGain.gain.setValueAtTime(0.08, now);
      oGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.05);
      osc.connect(oGain);
      oGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.055);
    }
    /** Heavy wooden desk stamp click for correct token placement */
    playDeskStamp() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const thump = ctx.createOscillator();
      thump.type = "sine";
      thump.frequency.setValueAtTime(165, now);
      thump.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      const thumpGain = ctx.createGain();
      thumpGain.gain.setValueAtTime(0.55, now);
      thumpGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.13);
      thump.connect(thumpGain);
      thumpGain.connect(out);
      thump.start(now);
      thump.stop(now + 0.14);
      const clickBufSize = Math.floor(ctx.sampleRate * 0.032);
      const clickBuf = ctx.createBuffer(1, clickBufSize, ctx.sampleRate);
      const clickData = clickBuf.getChannelData(0);
      for (let i = 0; i < clickBufSize; i++) {
        const decay = Math.exp(-i / (ctx.sampleRate * 7e-3));
        clickData[i] = (Math.random() * 2 - 1) * decay;
      }
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = clickBuf;
      const clickFilter = ctx.createBiquadFilter();
      clickFilter.type = "bandpass";
      clickFilter.frequency.setValueAtTime(2200, now);
      clickFilter.Q.setValueAtTime(2, now);
      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.42, now);
      clickGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.032);
      clickSrc.connect(clickFilter);
      clickFilter.connect(clickGain);
      clickGain.connect(out);
      clickSrc.start(now);
      const chime = ctx.createOscillator();
      chime.type = "triangle";
      chime.frequency.setValueAtTime(587.33, now + 0.025);
      const chimeGain = ctx.createGain();
      chimeGain.gain.setValueAtTime(1e-3, now + 0.025);
      chimeGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
      chimeGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.24);
      chime.connect(chimeGain);
      chimeGain.connect(out);
      chime.start(now + 0.025);
      chime.stop(now + 0.25);
    }
    /** Gentle low mismatch thud when a token bounces back */
    playMismatch() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.17);
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(125, now + 0.08);
      osc2.frequency.exponentialRampToValueAtTime(88, now + 0.18);
      const gain2 = ctx.createGain();
      gain2.gain.setValueAtTime(0.16, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(1e-3, now + 0.2);
      osc2.connect(gain2);
      gain2.connect(out);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.21);
    }
    /** Crisp UI click for buttons and options */
    playUiClick() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.035);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.04);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.045);
    }
    /** Heavy treaty ratification stamp + warm diplomatic chord */
    playRatifyTreaty() {
      const audio = this.getCtx();
      if (!audio) return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const thump = ctx.createOscillator();
      thump.type = "sine";
      thump.frequency.setValueAtTime(140, now);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.18);
      const thumpGain = ctx.createGain();
      thumpGain.gain.setValueAtTime(0.65, now);
      thumpGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
      thump.connect(thumpGain);
      thumpGain.connect(out);
      thump.start(now);
      thump.stop(now + 0.24);
      const notes = [293.66, 369.99, 440, 587.33, 659.25];
      notes.forEach((freq, idx) => {
        const start = now + 0.08 + idx * 0.07;
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);
        const g = ctx.createGain();
        g.gain.setValueAtTime(1e-3, start);
        g.gain.linearRampToValueAtTime(0.14, start + 0.03);
        g.gain.exponentialRampToValueAtTime(1e-3, start + 0.72);
        osc.connect(g);
        g.connect(out);
        osc.start(start);
        osc.stop(start + 0.75);
      });
    }
  };

  // src/canvas/DeskFX.ts
  var DeskFX = class {
    canvas;
    ctx;
    width = 1280;
    height = 720;
    dpr = 1;
    time = 0;
    deskImg = null;
    deskLoaded = false;
    motes = [];
    rings = [];
    sparks = [];
    resizeHandler;
    constructor(canvas) {
      this.canvas = canvas;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Could not initialize 2D context for desk canvas");
      }
      this.ctx = context;
      this.resizeHandler = () => this.resize();
      window.addEventListener("resize", this.resizeHandler);
      this.resize();
      this.initMotes();
      this.loadDeskImage();
    }
    loadDeskImage() {
      const img = new Image();
      img.onload = () => {
        this.deskImg = img;
        this.deskLoaded = true;
      };
      img.src = "assets/backgrounds/summit_desk.png";
    }
    initMotes() {
      this.motes = [];
      for (let i = 0; i < 32; i++) {
        this.motes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1 + Math.random() * 2,
          vx: (Math.random() - 0.5) * 9,
          vy: -3 - Math.random() * 8,
          alpha: 0.08 + Math.random() * 0.16,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    resize() {
      this.width = Math.max(320, window.innerWidth);
      this.height = Math.max(240, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    emitStampBurst(x, y, color = "#1e8a52") {
      this.rings.push({
        x,
        y,
        radius: 10,
        maxRadius: 92,
        alpha: 0.9,
        color,
        lineWidth: 4.5
      });
      this.rings.push({
        x,
        y,
        radius: 6,
        maxRadius: 62,
        alpha: 0.75,
        color: "#d4af37",
        lineWidth: 2.5
      });
      for (let i = 0; i < 20; i++) {
        const angle = Math.PI * 2 * i / 20 + (Math.random() - 0.5) * 0.25;
        const speed = 55 + Math.random() * 145;
        const isGold = i % 3 === 0;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: isGold ? 3 + Math.random() * 3 : 2.5 + Math.random() * 3,
          alpha: 1,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.28,
          color: isGold ? "#e6c25b" : color,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 7,
          shape: isGold ? "rect" : "circle"
        });
      }
    }
    emitMismatchPulse(x, y) {
      this.rings.push({
        x,
        y,
        radius: 8,
        maxRadius: 56,
        alpha: 0.75,
        color: "#c94a4a",
        lineWidth: 3
      });
    }
    emitRatifyCelebration(cx, cy) {
      const x = cx ?? this.width * 0.5;
      const y = cy ?? this.height * 0.5;
      this.rings.push({
        x,
        y,
        radius: 18,
        maxRadius: 210,
        alpha: 0.95,
        color: "#229954",
        lineWidth: 6
      });
      this.rings.push({
        x,
        y,
        radius: 12,
        maxRadius: 155,
        alpha: 0.85,
        color: "#e6c25b",
        lineWidth: 3.5
      });
      const palette = ["#229954", "#e6c25b", "#f8efd4", "#2e8b57", "#d4af37"];
      for (let i = 0; i < 48; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 90 + Math.random() * 260;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: 4 + Math.random() * 5,
          alpha: 1,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.65,
          color: palette[i % palette.length],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          shape: i % 2 === 0 ? "rect" : "circle"
        });
      }
    }
    step(dt) {
      const safeDt = Math.min(Math.max(dt, 0), 0.1);
      this.time += safeDt;
      for (const m of this.motes) {
        m.x += m.vx * safeDt + Math.sin(this.time * 0.7 + m.phase) * 3 * safeDt;
        m.y += m.vy * safeDt;
        if (m.y < -8) {
          m.y = this.height + 8;
          m.x = Math.random() * this.width;
        }
        if (m.x < -8) m.x = this.width + 8;
        if (m.x > this.width + 8) m.x = -8;
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, safeDt * 7.5) + 45 * safeDt;
        r.alpha -= safeDt * 1.9;
        if (r.alpha <= 0.01 || r.radius >= r.maxRadius) {
          this.rings.splice(i, 1);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += safeDt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.vx *= Math.pow(0.18, safeDt);
        s.vy = s.vy * Math.pow(0.28, safeDt) + 120 * safeDt;
        s.x += s.vx * safeDt;
        s.y += s.vy * safeDt;
        s.rotation += s.vRot * safeDt;
        s.alpha = 1 - s.life / s.maxLife;
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#241710";
      ctx.fillRect(0, 0, w, h);
      if (this.deskLoaded && this.deskImg) {
        const imgRatio = this.deskImg.naturalWidth / Math.max(1, this.deskImg.naturalHeight);
        const canvasRatio = w / Math.max(1, h);
        let drawW = w;
        let drawH = h;
        let offsetX = 0;
        let offsetY = 0;
        if (canvasRatio > imgRatio) {
          drawW = w;
          drawH = w / imgRatio;
          offsetY = (h - drawH) * 0.5;
        } else {
          drawH = h;
          drawW = h * imgRatio;
          offsetX = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.deskImg, offsetX, offsetY, drawW, drawH);
      }
      const lampPulse = 0.14 + Math.sin(this.time * 1.1) * 0.025;
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.32, 40, w * 0.5, h * 0.45, Math.max(w, h) * 0.72);
      grad.addColorStop(0, `rgba(255, 224, 165, ${lampPulse})`);
      grad.addColorStop(0.55, "rgba(32, 18, 10, 0.12)");
      grad.addColorStop(1, "rgba(12, 7, 4, 0.52)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (const m of this.motes) {
        const twinkle = 0.65 + 0.35 * Math.sin(this.time * 1.6 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 232, 185, ${(m.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }
      for (const r of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.alpha);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const s of this.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rotation);
        ctx.fillStyle = s.color;
        if (s.shape === "rect") {
          ctx.fillRect(-s.size * 0.6, -s.size * 0.35, s.size * 1.2, s.size * 0.7);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, s.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    dispose() {
      window.removeEventListener("resize", this.resizeHandler);
    }
  };

  // src/main.ts
  var STORAGE_KEY = "summit_synthesis_progress_v1";
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    bestScore: 0,
    ratifiedTopicIds: [],
    totalCorrectPlacements: 0,
    totalMistakes: 0
  };
  var SummitSynthesisGame = class {
    audio = new SummitAudio();
    deskFx;
    progress = { ...DEFAULT_PROGRESS, ratifiedTopicIds: [] };
    placedByZone = {
      authorA: [],
      shared: [],
      authorB: []
    };
    remainingTokens = [];
    selectedTokenId = null;
    activeDrag = null;
    sessionCorrect = 0;
    sessionMistakes = 0;
    sessionRatified = /* @__PURE__ */ new Set();
    statSolved = false;
    paused = false;
    rafId = 0;
    lastTime = 0;
    // DOM references
    hudBarEl;
    workspaceEl;
    titleOverlayEl;
    ratifyOverlayEl;
    summaryOverlayEl;
    summitTabsEl;
    hudTopicTitleEl;
    hudProgressValEl;
    hudScoreValEl;
    btnMuteEl;
    opedAEl;
    opedBEl;
    vennStageEl;
    feedbackStripEl;
    feedbackTextEl;
    feedbackShortcutEl;
    tokenTrayEl;
    statChallengeCardEl;
    titleBestNoteEl;
    state;
    constructor() {
      const canvas = document.getElementById("desk-canvas");
      this.deskFx = new DeskFX(canvas);
      this.state = {
        screen: "title",
        score: 0,
        lives: 3,
        streak: 0,
        bestScore: 0,
        topicIndex: 0,
        topicCount: DEBATE_TOPICS.length,
        topicId: DEBATE_TOPICS[0].id,
        phase: "sorting",
        placedCount: 0,
        totalTokens: DEBATE_TOPICS[0].tokens.length,
        mistakesInRound: 0,
        totalMistakes: 0,
        ratifiedCount: 0,
        muted: this.audio.isMuted(),
        player: {
          role: "Summit Moderator",
          selectedTokenId: null
        }
      };
      this.cacheDom();
      this.bindEvents();
      this.registerWindowHandle();
      this.updateMuteButton();
      this.updateTouchCopy();
      void this.initAsync();
      this.lastTime = performance.now();
      this.loop(this.lastTime);
    }
    cacheDom() {
      this.hudBarEl = document.getElementById("hud-bar");
      this.workspaceEl = document.getElementById("workspace");
      this.titleOverlayEl = document.getElementById("title-overlay");
      this.ratifyOverlayEl = document.getElementById("ratify-overlay");
      this.summaryOverlayEl = document.getElementById("summary-overlay");
      this.summitTabsEl = document.getElementById("summit-tabs");
      this.hudTopicTitleEl = document.getElementById("hud-topic-title");
      this.hudProgressValEl = document.getElementById("hud-progress-val");
      this.hudScoreValEl = document.getElementById("hud-score-val");
      this.btnMuteEl = document.getElementById("btn-mute");
      this.opedAEl = document.getElementById("oped-a");
      this.opedBEl = document.getElementById("oped-b");
      this.vennStageEl = document.getElementById("venn-stage");
      this.feedbackStripEl = document.getElementById("feedback-strip");
      this.feedbackTextEl = document.getElementById("feedback-text");
      this.feedbackShortcutEl = document.getElementById("feedback-shortcut");
      this.tokenTrayEl = document.getElementById("token-tray");
      this.statChallengeCardEl = document.getElementById("stat-challenge-card");
      this.titleBestNoteEl = document.getElementById("title-best-note");
    }
    async initAsync() {
      await this.audio.preload();
      try {
        const saved = await loadState(STORAGE_KEY, DEFAULT_PROGRESS);
        if (saved && typeof saved === "object") {
          this.progress = {
            schemaVersion: 1,
            bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
            ratifiedTopicIds: Array.isArray(saved.ratifiedTopicIds) ? saved.ratifiedTopicIds.filter((id) => typeof id === "string") : [],
            totalCorrectPlacements: Number.isFinite(saved.totalCorrectPlacements) ? saved.totalCorrectPlacements : 0,
            totalMistakes: Number.isFinite(saved.totalMistakes) ? saved.totalMistakes : 0
          };
          this.state.bestScore = this.progress.bestScore;
          if (this.progress.bestScore > 0) {
            this.titleBestNoteEl.textContent = `Best Moderator Score: ${this.progress.bestScore} \xB7 ${this.progress.ratifiedTopicIds.length}/${DEBATE_TOPICS.length} Accords Ratified`;
          }
        }
      } catch {
      }
      registerAutoSave(
        () => ({
          [STORAGE_KEY]: this.buildSavePayload()
        }),
        { intervalMs: 12e3 }
      );
      this.renderSummitTabs();
    }
    buildSavePayload() {
      return {
        schemaVersion: 1,
        bestScore: Math.max(this.progress.bestScore, this.state.score),
        ratifiedTopicIds: Array.from(
          /* @__PURE__ */ new Set([...this.progress.ratifiedTopicIds, ...Array.from(this.sessionRatified)])
        ),
        totalCorrectPlacements: this.progress.totalCorrectPlacements + this.sessionCorrect,
        totalMistakes: this.progress.totalMistakes + this.sessionMistakes
      };
    }
    persistNow() {
      this.progress.bestScore = Math.max(this.progress.bestScore, this.state.score);
      this.state.bestScore = this.progress.bestScore;
      void saveState(STORAGE_KEY, this.buildSavePayload());
    }
    updateTouchCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.feedbackShortcutEl.textContent = "Tap token, then tap a Venn zone";
      }
    }
    bindEvents() {
      const btnStart = document.getElementById("btn-start");
      btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.startNewSession();
      });
      const btnNext = document.getElementById("btn-next-summit");
      btnNext.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.advanceAfterRatification();
      });
      const btnReplay = document.getElementById("btn-replay");
      btnReplay.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playUiClick();
        this.startNewSession();
      });
      this.btnMuteEl.addEventListener("click", () => {
        this.audio.toggleMute();
        this.state.muted = this.audio.isMuted();
        this.updateMuteButton();
      });
      const zones = ["authorA", "shared", "authorB"];
      for (const zId of zones) {
        const zoneEl = document.getElementById(`zone-${zId}`);
        zoneEl.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          if (this.state.screen !== "playing" || this.state.phase !== "sorting") return;
          if (this.selectedTokenId) {
            const rect = zoneEl.getBoundingClientRect();
            this.attemptPlaceToken(
              this.selectedTokenId,
              zId,
              rect.left + rect.width * 0.5,
              rect.top + rect.height * 0.5
            );
          }
        });
        zoneEl.addEventListener("keydown", (e) => {
          if ((e.key === "Enter" || e.key === " ") && this.selectedTokenId) {
            e.preventDefault();
            const rect = zoneEl.getBoundingClientRect();
            this.attemptPlaceToken(
              this.selectedTokenId,
              zId,
              rect.left + rect.width * 0.5,
              rect.top + rect.height * 0.5
            );
          }
        });
      }
      window.addEventListener("pointermove", (e) => this.handlePointerMove(e));
      window.addEventListener("pointerup", (e) => this.handlePointerUp(e));
      window.addEventListener("pointercancel", () => this.cancelDrag());
      window.addEventListener("keydown", (e) => {
        if (this.state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.audio.playUiClick();
          this.startNewSession();
          return;
        }
        if (this.state.screen === "playing" && this.state.phase === "ratified" && e.key === "Enter") {
          e.preventDefault();
          this.audio.playUiClick();
          this.advanceAfterRatification();
          return;
        }
        if (this.state.screen === "playing" && this.state.phase === "sorting") {
          if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "d" || e.key === "D" || e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "a" || e.key === "A") {
            if (this.remainingTokens.length === 0) return;
            e.preventDefault();
            const dir = e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "a" || e.key === "A" ? -1 : 1;
            const curIdx = this.remainingTokens.findIndex((t) => t.id === this.selectedTokenId);
            const nextIdx = curIdx === -1 ? 0 : (curIdx + dir + this.remainingTokens.length) % this.remainingTokens.length;
            this.selectedTokenId = this.remainingTokens[nextIdx].id;
            this.state.player.selectedTokenId = this.selectedTokenId;
            this.renderTokenTray();
            this.setFeedback(
              "Token selected! Click Author A Only, Shared Ground, or Author B Only (or press 1, 2, or 3).",
              "neutral"
            );
            return;
          }
          if (e.key === "1" || e.key === "2" || e.key === "3") {
            const tokenId = this.selectedTokenId ?? this.remainingTokens[0]?.id ?? null;
            if (!tokenId) return;
            const zoneMap = {
              "1": "authorA",
              "2": "shared",
              "3": "authorB"
            };
            const zoneId = zoneMap[e.key];
            const zoneEl = document.getElementById(`zone-${zoneId}`);
            const rect = zoneEl?.getBoundingClientRect();
            this.attemptPlaceToken(
              tokenId,
              zoneId,
              rect ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5,
              rect ? rect.top + rect.height * 0.5 : window.innerHeight * 0.5
            );
          }
        }
      });
    }
    updateMuteButton() {
      const muted = this.audio.isMuted();
      this.btnMuteEl.textContent = muted ? "Muted" : "Sound On";
      this.btnMuteEl.setAttribute("aria-pressed", String(muted));
    }
    startNewSession() {
      this.state.screen = "playing";
      this.state.score = 0;
      this.state.streak = 0;
      this.state.lives = 3;
      this.state.totalMistakes = 0;
      this.state.ratifiedCount = 0;
      this.sessionCorrect = 0;
      this.sessionMistakes = 0;
      this.sessionRatified.clear();
      this.titleOverlayEl.classList.add("hidden");
      this.ratifyOverlayEl.classList.add("hidden");
      this.summaryOverlayEl.classList.add("hidden");
      this.hudBarEl.classList.remove("hidden");
      this.workspaceEl.classList.remove("hidden");
      this.loadTopic(0);
    }
    loadTopic(index) {
      const clamped = Math.max(0, Math.min(DEBATE_TOPICS.length - 1, index));
      const topic = DEBATE_TOPICS[clamped];
      this.state.topicIndex = clamped;
      this.state.topicId = topic.id;
      this.state.phase = "sorting";
      this.state.placedCount = 0;
      this.state.totalTokens = topic.tokens.length;
      this.state.mistakesInRound = 0;
      this.statSolved = false;
      this.selectedTokenId = null;
      this.state.player.selectedTokenId = null;
      this.placedByZone = { authorA: [], shared: [], authorB: [] };
      this.remainingTokens = this.deterministicOrderTokens(topic.tokens);
      this.opedAEl.classList.remove("stat-phase-active");
      this.opedBEl.classList.remove("stat-phase-active");
      this.ratifyOverlayEl.classList.add("hidden");
      this.renderTopicPassages(topic);
      this.renderVennZones(topic);
      this.renderTokenTray();
      this.setPhaseUi("sorting");
      this.setFeedback(
        "Drag each statement token into Author A Only, Shared Ground, or Author B Only \u2014 or click a token and click a zone.",
        "neutral"
      );
      this.renderSummitTabs();
      this.updateHud();
    }
    deterministicOrderTokens(tokens) {
      const order = [0, 1, 2, 3, 4, 5];
      return order.map((i) => tokens[i]).filter((t) => Boolean(t));
    }
    getCurrentTopic() {
      return DEBATE_TOPICS[this.state.topicIndex];
    }
    renderSummitTabs() {
      this.summitTabsEl.innerHTML = "";
      DEBATE_TOPICS.forEach((topic, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "summit-tab";
        const isRatified = this.sessionRatified.has(topic.id) || this.progress.ratifiedTopicIds.includes(topic.id);
        const isUnlocked = idx === 0 || idx <= this.sessionRatified.size || isRatified;
        if (idx === this.state.topicIndex && this.state.screen === "playing") {
          btn.classList.add("active");
        }
        if (isRatified) {
          btn.classList.add("ratified");
        }
        btn.disabled = !isUnlocked;
        btn.textContent = isRatified ? `${topic.summitNumber} \u2713` : topic.summitNumber;
        btn.title = topic.title;
        btn.addEventListener("click", () => {
          if (!isUnlocked) return;
          this.audio.unlockAndStartBgm();
          this.audio.playUiClick();
          if (this.state.screen !== "playing") {
            this.state.screen = "playing";
            this.titleOverlayEl.classList.add("hidden");
            this.summaryOverlayEl.classList.add("hidden");
            this.workspaceEl.classList.remove("hidden");
          }
          this.loadTopic(idx);
        });
        this.summitTabsEl.appendChild(btn);
      });
    }
    renderTopicPassages(topic) {
      this.hudTopicTitleEl.textContent = topic.title;
      this.opedAEl.innerHTML = this.buildOpedHtml(topic.authorA);
      this.opedBEl.innerHTML = this.buildOpedHtml(topic.authorB);
      const surnameA = topic.authorA.name.split(" ").slice(-1)[0];
      const surnameB = topic.authorB.name.split(" ").slice(-1)[0];
      document.getElementById("zone-title-a").textContent = `Author A Only (${surnameA})`;
      document.getElementById("zone-sub-a").textContent = topic.authorA.stanceTag;
      document.getElementById("zone-title-b").textContent = `Author B Only (${surnameB})`;
      document.getElementById("zone-sub-b").textContent = topic.authorB.stanceTag;
    }
    buildOpedHtml(author) {
      const paragraphsHtml = author.paragraphs.map((p) => {
        const escapedStat = author.highlightedStat;
        if (escapedStat && p.includes(escapedStat)) {
          const parts = p.split(escapedStat);
          return `<p>${this.escapeHtml(parts[0])}<mark class="stat-mark">${this.escapeHtml(
            escapedStat
          )}</mark>${this.escapeHtml(parts.slice(1).join(escapedStat))}</p>`;
        }
        return `<p>${this.escapeHtml(p)}</p>`;
      }).join("");
      return `
      <div class="oped-header">
        <div class="oped-masthead">
          <div class="oped-pub">${this.escapeHtml(author.publication)}</div>
          <h2 class="oped-headline">\u201C${this.escapeHtml(author.headline)}\u201D</h2>
        </div>
        <div class="oped-meta">
          <div class="oped-author-name">${this.escapeHtml(author.name)}</div>
          <span class="stance-badge">${this.escapeHtml(author.stanceTag)}</span>
        </div>
      </div>
      <div class="oped-body">
        ${paragraphsHtml}
      </div>
    `;
    }
    renderVennZones(topic) {
      const counts = {
        authorA: topic.tokens.filter((t) => t.correctZone === "authorA").length,
        shared: topic.tokens.filter((t) => t.correctZone === "shared").length,
        authorB: topic.tokens.filter((t) => t.correctZone === "authorB").length
      };
      const countIds = {
        authorA: "zone-count-a",
        shared: "zone-count-shared",
        authorB: "zone-count-b"
      };
      const placeholders = {
        authorA: "Place Author A unique claims here",
        shared: "Place points both authors agree on",
        authorB: "Place Author B unique claims here"
      };
      ["authorA", "shared", "authorB"].forEach((zId) => {
        const placed = this.placedByZone[zId];
        const countEl = document.getElementById(countIds[zId]);
        countEl.textContent = `${placed.length}/${counts[zId]}`;
        const slotsEl = document.getElementById(`slots-${zId}`);
        slotsEl.innerHTML = "";
        if (placed.length === 0) {
          const ph = document.createElement("div");
          ph.className = "zone-placeholder";
          ph.textContent = placeholders[zId];
          slotsEl.appendChild(ph);
        } else {
          for (const tok of placed) {
            const item = document.createElement("div");
            item.className = "placed-token";
            item.innerHTML = `<span>${this.escapeHtml(tok.text)}</span><span class="stamp-badge">\u2713 Verified</span>`;
            slotsEl.appendChild(item);
          }
        }
      });
    }
    renderTokenTray() {
      this.tokenTrayEl.innerHTML = "";
      const zones = document.querySelectorAll(".drop-zone");
      zones.forEach((z) => z.classList.toggle("target-ready", Boolean(this.selectedTokenId)));
      for (const tok of this.remainingTokens) {
        const card = document.createElement("div");
        card.className = "statement-token";
        card.dataset.tokenId = tok.id;
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        if (this.selectedTokenId === tok.id) {
          card.classList.add("selected");
        }
        card.innerHTML = `
        <div class="token-text">${this.escapeHtml(tok.text)}</div>
        <div class="token-footer">
          <span>${this.escapeHtml(tok.evidenceTag)}</span>
          <span class="token-grip">\u22EE\u22EE DRAG</span>
        </div>
      `;
        card.addEventListener("pointerdown", (e) => this.handleTokenPointerDown(e, tok, card));
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.selectToken(tok.id);
          }
        });
        this.tokenTrayEl.appendChild(card);
      }
    }
    selectToken(tokenId) {
      this.selectedTokenId = this.selectedTokenId === tokenId ? null : tokenId;
      this.state.player.selectedTokenId = this.selectedTokenId;
      this.renderTokenTray();
      if (this.selectedTokenId) {
        this.audio.playPickup();
        this.setFeedback(
          "Token selected! Click Author A Only, Shared Ground, or Author B Only (or press 1, 2, or 3).",
          "neutral"
        );
      }
    }
    handleTokenPointerDown(e, token, cardEl) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (this.state.phase !== "sorting") return;
      this.audio.unlockAndStartBgm();
      this.activeDrag = {
        tokenId: token.id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        sourceEl: cardEl,
        ghostEl: null,
        hoveredZone: null
      };
    }
    handlePointerMove(e) {
      const drag = this.activeDrag;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 7) {
        drag.moved = true;
        this.audio.playPickup();
        drag.sourceEl.classList.add("dragging-source");
        const ghost = drag.sourceEl.cloneNode(true);
        ghost.classList.remove("dragging-source", "selected");
        ghost.classList.add("drag-ghost");
        ghost.style.left = `${e.clientX}px`;
        ghost.style.top = `${e.clientY}px`;
        document.body.appendChild(ghost);
        drag.ghostEl = ghost;
      }
      if (drag.moved && drag.ghostEl) {
        drag.ghostEl.style.left = `${e.clientX}px`;
        drag.ghostEl.style.top = `${e.clientY}px`;
        const zoneId = this.findDropZoneAt(e.clientX, e.clientY);
        if (zoneId !== drag.hoveredZone) {
          drag.hoveredZone = zoneId;
          this.highlightHoveredZone(zoneId);
        }
      }
    }
    handlePointerUp(e) {
      const drag = this.activeDrag;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const wasDrag = drag.moved;
      const tokenId = drag.tokenId;
      const dropZone = wasDrag ? this.findDropZoneAt(e.clientX, e.clientY) : null;
      this.cleanupDragVisuals();
      this.activeDrag = null;
      if (!wasDrag) {
        this.selectToken(tokenId);
        return;
      }
      if (dropZone) {
        this.attemptPlaceToken(tokenId, dropZone, e.clientX, e.clientY);
      }
    }
    cancelDrag() {
      if (!this.activeDrag) return;
      this.cleanupDragVisuals();
      this.activeDrag = null;
    }
    cleanupDragVisuals() {
      if (!this.activeDrag) return;
      this.activeDrag.sourceEl.classList.remove("dragging-source");
      if (this.activeDrag.ghostEl) {
        this.activeDrag.ghostEl.remove();
      }
      this.highlightHoveredZone(null);
    }
    findDropZoneAt(x, y) {
      const zones = ["authorA", "shared", "authorB"];
      for (const zId of zones) {
        const el = document.getElementById(`zone-${zId}`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
          return zId;
        }
      }
      return null;
    }
    highlightHoveredZone(zoneId) {
      ["authorA", "shared", "authorB"].forEach((zId) => {
        const el = document.getElementById(`zone-${zId}`);
        el?.classList.toggle("drag-over", zId === zoneId);
      });
    }
    attemptPlaceToken(tokenId, zoneId, fxX, fxY) {
      const idx = this.remainingTokens.findIndex((t) => t.id === tokenId);
      if (idx === -1) return;
      const token = this.remainingTokens[idx];
      const zoneEl = document.getElementById(`zone-${zoneId}`);
      if (token.correctZone === zoneId) {
        this.remainingTokens.splice(idx, 1);
        this.placedByZone[zoneId].push(token);
        this.selectedTokenId = null;
        this.state.player.selectedTokenId = null;
        this.state.placedCount += 1;
        this.state.streak += 1;
        this.sessionCorrect += 1;
        const bonus = 100 + Math.min(this.state.streak - 1, 5) * 20;
        this.state.score += bonus;
        this.audio.playDeskStamp();
        this.deskFx.emitStampBurst(fxX, fxY, "#1e8a52");
        navigator.vibrate?.(18);
        zoneEl.classList.remove("zone-flash-ok");
        void zoneEl.offsetWidth;
        zoneEl.classList.add("zone-flash-ok");
        this.renderVennZones(this.getCurrentTopic());
        this.renderTokenTray();
        this.updateHud();
        if (this.remainingTokens.length === 0) {
          this.setFeedback(
            "All statement tokens verified! Now analyze the Shared Statistic below.",
            "success"
          );
          window.setTimeout(() => {
            if (this.state.screen === "playing" && this.state.phase === "sorting") {
              this.enterStatisticPhase();
            }
          }, 420);
        } else {
          this.setFeedback(
            `Stamped! +${bonus} pts (${this.state.placedCount}/${this.state.totalTokens} claims sorted).`,
            "success"
          );
        }
      } else {
        this.state.streak = 0;
        this.state.mistakesInRound += 1;
        this.state.totalMistakes += 1;
        this.sessionMistakes += 1;
        this.audio.playMismatch();
        this.deskFx.emitMismatchPulse(fxX, fxY);
        navigator.vibrate?.(10);
        zoneEl.classList.remove("zone-flash-err");
        void zoneEl.offsetWidth;
        zoneEl.classList.add("zone-flash-err");
        const cardEl = this.tokenTrayEl.querySelector(`[data-token-id="${tokenId}"]`);
        if (cardEl) {
          cardEl.classList.remove("bounce-back");
          void cardEl.offsetWidth;
          cardEl.classList.add("bounce-back");
        }
        this.setFeedback(`Not quite \u2014 Hint: ${token.hint}`, "hint");
        this.updateHud();
      }
    }
    setPhaseUi(phase) {
      this.state.phase = phase;
      const isSorting = phase === "sorting";
      this.vennStageEl.classList.toggle("hidden", !isSorting);
      this.feedbackStripEl.classList.toggle("hidden", !isSorting);
      this.tokenTrayEl.classList.toggle("hidden", !isSorting);
      this.statChallengeCardEl.classList.toggle("hidden", phase !== "statistic");
    }
    enterStatisticPhase() {
      const topic = this.getCurrentTopic();
      const challenge = topic.statisticChallenge;
      this.setPhaseUi("statistic");
      this.opedAEl.classList.add("stat-phase-active");
      this.opedBEl.classList.add("stat-phase-active");
      this.statChallengeCardEl.innerHTML = `
      <div class="stat-banner">
        <span class="stat-kicker">Phase 2 \xB7 Shared Statistic Synthesis</span>
        <span style="font-size:12.5px;color:#5a4a39;font-weight:700;">Compare the gold-highlighted data in both op-eds above</span>
      </div>
      <div class="stat-quote-box">${this.escapeHtml(challenge.statQuote)}</div>
      <div class="stat-question">${this.escapeHtml(challenge.question)}</div>
      <div class="stat-options-grid" id="stat-options-grid"></div>
      <div class="stat-feedback" id="stat-feedback"></div>
    `;
      const grid = document.getElementById("stat-options-grid");
      const feedbackEl = document.getElementById("stat-feedback");
      challenge.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "stat-option-btn";
        btn.innerHTML = `
        <span class="opt-letter">${this.escapeHtml(opt.label)}</span>
        <span>${this.escapeHtml(opt.text)}</span>
      `;
        btn.addEventListener("click", () => {
          if (this.statSolved) return;
          this.audio.unlockAndStartBgm();
          if (opt.isCorrect) {
            this.statSolved = true;
            btn.classList.add("correct");
            feedbackEl.className = "stat-feedback ok";
            feedbackEl.textContent = opt.feedback;
            this.sessionCorrect += 1;
            this.state.score += 250;
            this.updateHud();
            const rect = btn.getBoundingClientRect();
            this.deskFx.emitStampBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5);
            this.audio.playDeskStamp();
            window.setTimeout(() => this.ratifyCurrentTreaty(), 520);
          } else {
            btn.classList.add("wrong");
            btn.disabled = true;
            this.state.mistakesInRound += 1;
            this.state.totalMistakes += 1;
            this.sessionMistakes += 1;
            this.audio.playMismatch();
            feedbackEl.className = "stat-feedback";
            feedbackEl.textContent = opt.feedback;
          }
        });
        grid.appendChild(btn);
      });
    }
    ratifyCurrentTreaty() {
      const topic = this.getCurrentTopic();
      this.state.phase = "ratified";
      this.sessionRatified.add(topic.id);
      this.state.ratifiedCount = this.sessionRatified.size;
      this.persistNow();
      this.renderSummitTabs();
      this.updateHud();
      this.audio.playRatifyTreaty();
      this.deskFx.emitRatifyCelebration(window.innerWidth * 0.5, window.innerHeight * 0.44);
      navigator.vibrate?.([22, 40, 28]);
      document.getElementById("ratify-summit-num").textContent = `${topic.summitNumber} RATIFIED`;
      document.getElementById("ratify-treaty-name").textContent = topic.treatyName;
      document.getElementById("ratify-summary-line").textContent = `You mapped all ${topic.tokens.length} claims and decoded the shared statistic between ${topic.authorA.name} and ${topic.authorB.name}.`;
      document.getElementById("ratify-clause-box").textContent = topic.statisticChallenge.synthesisTakeaway;
      const btnNext = document.getElementById("btn-next-summit");
      const hasMore = this.state.topicIndex < DEBATE_TOPICS.length - 1;
      btnNext.textContent = hasMore ? "Next Summit \u2192" : "View Summit Summary \u2192";
      this.ratifyOverlayEl.classList.remove("hidden");
    }
    advanceAfterRatification() {
      this.ratifyOverlayEl.classList.add("hidden");
      if (this.state.topicIndex < DEBATE_TOPICS.length - 1) {
        this.loadTopic(this.state.topicIndex + 1);
      } else {
        this.showCompletionSummary();
      }
    }
    showCompletionSummary() {
      this.state.screen = "gameover";
      this.persistNow();
      const totalAttempts = this.sessionCorrect + this.sessionMistakes;
      const accuracy = totalAttempts > 0 ? Math.round(this.sessionCorrect / totalAttempts * 100) : 100;
      document.getElementById("sum-score").textContent = String(this.state.score);
      document.getElementById("sum-accuracy").textContent = `${accuracy}%`;
      document.getElementById("sum-best").textContent = String(this.state.bestScore);
      const listEl = document.getElementById("sum-treaty-list");
      listEl.innerHTML = DEBATE_TOPICS.map(
        (t) => `
      <div class="treaty-list-item">
        <img src="assets/sprites/ratified_seal.png" alt="Seal" />
        <div>
          <div class="treaty-list-name">${this.escapeHtml(t.summitNumber)}: ${this.escapeHtml(t.treatyName)}</div>
          <div class="treaty-list-sub">${this.escapeHtml(t.subtitle)}</div>
        </div>
      </div>
    `
      ).join("");
      this.summaryOverlayEl.classList.remove("hidden");
      this.deskFx.emitRatifyCelebration(window.innerWidth * 0.5, window.innerHeight * 0.35);
    }
    setFeedback(text, tone) {
      this.feedbackTextEl.textContent = text;
      this.feedbackStripEl.classList.toggle("is-hint", tone === "hint");
      this.feedbackStripEl.classList.toggle("is-success", tone === "success");
    }
    updateHud() {
      this.hudProgressValEl.textContent = `${this.state.placedCount}/${this.state.totalTokens}`;
      this.hudScoreValEl.textContent = String(this.state.score);
    }
    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    loop = (now) => {
      const dt = Math.min((now - this.lastTime) / 1e3, 0.1);
      this.lastTime = now;
      if (!this.paused) {
        this.deskFx.step(dt);
        this.deskFx.render();
      }
      this.rafId = window.requestAnimationFrame(this.loop);
    };
    sim(seconds) {
      const steps = Math.max(1, Math.round(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        this.deskFx.step(dt);
      }
      this.deskFx.render();
    }
    pause() {
      this.paused = true;
    }
    resume() {
      this.paused = false;
      this.lastTime = performance.now();
    }
    registerWindowHandle() {
      window.game = {
        state: this.state,
        sim: (seconds) => this.sim(seconds),
        pause: () => this.pause(),
        resume: () => this.resume(),
        selectTopic: (index) => this.loadTopic(index)
      };
    }
  };
  window.addEventListener("DOMContentLoaded", () => {
    new SummitSynthesisGame();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvZGF0YS90b3BpY3MudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc2Z4LnRzIiwgIi4uL3NyYy9jYW52YXMvRGVza0ZYLnRzIiwgIi4uL3NyYy9tYWluLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IERlYmF0ZVRvcGljIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgREVCQVRFX1RPUElDUzogRGViYXRlVG9waWNbXSA9IFtcbiAge1xuICAgIGlkOiAnZm9vZC1zeXN0ZW1zJyxcbiAgICBzdW1taXROdW1iZXI6ICdTVU1NSVQgSScsXG4gICAgdGl0bGU6ICdGdXR1cmUgb2YgdGhlIEZvb2QgU3VwcGx5JyxcbiAgICBzdWJ0aXRsZTogJ1VyYmFuIFZlcnRpY2FsIEZhcm1pbmcgdnMuIFJ1cmFsIFJlZ2VuZXJhdGl2ZSBGYXJtcycsXG4gICAgdHJlYXR5TmFtZTogJ0FjY29yZCBvbiBSZXNpbGllbnQgSGFydmVzdHMnLFxuICAgIGF1dGhvckE6IHtcbiAgICAgIGlkOiAnYXV0aG9yQScsXG4gICAgICBuYW1lOiAnRHIuIEVsZW5hIFZhbmNlJyxcbiAgICAgIHB1YmxpY2F0aW9uOiAnTWV0cm8gQWdyaVRlY2ggUXVhcnRlcmx5JyxcbiAgICAgIGhlYWRsaW5lOiAnVG93ZXJzIG9mIEhhcnZlc3QnLFxuICAgICAgc3RhbmNlVGFnOiAnVXJiYW4gVmVydGljYWwgRmFybWluZycsXG4gICAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICAgICdDb252ZW50aW9uYWwgaW5kdXN0cmlhbCBtb25vY3VsdHVyZSBzdHJhaW5zIG91ciBuYXR1cmFsIHJlc291cmNlcywgYW5kIGdyb3dpbmcgY2l0aWVzIHVyZ2VudGx5IG5lZWQgbW9yZSBkZXBlbmRhYmxlIGxvY2FsIGZvb2Qgc291cmNlcy4gQ29udmVydGluZyB2YWNhbnQgY2l0eSB3YXJlaG91c2VzIGludG8gc3RhY2tlZCBpbmRvb3IgZmFybXMgbGV0cyBjb21tdW5pdGllcyBoYXJ2ZXN0IGxlYWZ5IGdyZWVucyB5ZWFyLXJvdW5kLCBjb21wbGV0ZWx5IHNoaWVsZGVkIGZyb20gZHJvdWdodHMgYW5kIGhhaWxzdG9ybXMuJyxcbiAgICAgICAgJ0dyb3dpbmcgcHJvZHVjZSBpbnNpZGUgY2l0eSBsaW1pdHMgYWxzbyBzbGFzaGVzIGRlbGl2ZXJ5LXRydWNrIG1pbGVzLiBBIDIwMjQgcmV2aWV3IGZvdW5kIGluZG9vciBmYXJtcyBjdXQgZnJlc2gtcHJvZHVjZSB3YXRlciB1c2UgYnkgNzAlLCB5ZXQgcmVxdWlyZSA0XHUwMEQ3IG1vcmUgZWxlY3RyaWNpdHkgcGVyIHBvdW5kIHRoYW4gb3BlbiBmaWVsZHMuIFdpdGggcm9vZnRvcCBzb2xhciBleHBhbmRpbmcgZmFzdCwgdHJhZGluZyBjbGVhbiBlbGVjdHJpY2l0eSB0byBzYXZlIHNjYXJjZSBmcmVzaCB3YXRlciBpcyBhIGJhcmdhaW4uJ1xuICAgICAgXSxcbiAgICAgIGhpZ2hsaWdodGVkU3RhdDogJ2N1dCBmcmVzaC1wcm9kdWNlIHdhdGVyIHVzZSBieSA3MCUsIHlldCByZXF1aXJlIDRcdTAwRDcgbW9yZSBlbGVjdHJpY2l0eSBwZXIgcG91bmQnXG4gICAgfSxcbiAgICBhdXRob3JCOiB7XG4gICAgICBpZDogJ2F1dGhvckInLFxuICAgICAgbmFtZTogJ01hcmN1cyBIb2xsb3dheScsXG4gICAgICBwdWJsaWNhdGlvbjogJ1ByYWlyaWUgU29pbCBSZXZpZXcnLFxuICAgICAgaGVhZGxpbmU6ICdSb290cyBPdmVyIExFRHMnLFxuICAgICAgc3RhbmNlVGFnOiAnUnVyYWwgUmVnZW5lcmF0aXZlIEZhcm1zJyxcbiAgICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICAgJ0NvbnZlbnRpb25hbCBpbmR1c3RyaWFsIGZhcm1pbmcgdW5kZW5pYWJseSBzdHJhaW5zIG5hdHVyYWwgcmVzb3VyY2VzLCBhbmQgZXZlcnkgY29tbXVuaXR5IGRlc2VydmVzIGEgbW9yZSBkZXBlbmRhYmxlIGZvb2Qgc3VwcGx5LiBZZXQgdGhlIGFuc3dlciBsaWVzIGluIGhlYWxpbmcgbGl2aW5nIGVhcnRoXHUyMDE0dXNpbmcgY292ZXIgY3JvcHMgYW5kIHJvdGF0aW9uYWwgZ3JhemluZyB0byByZWJ1aWxkIHRvcHNvaWwgY2FyYm9uIGFuZCBzaGVsdGVyIHZpdGFsIHBvbGxpbmF0b3JzLicsXG4gICAgICAgICdJbmRvb3IgdG93ZXJzIGNhbm5vdCBhZmZvcmRhYmx5IHJhaXNlIHN0YXBsZSBncmFpbnMgbGlrZSB3aGVhdCBvciBiZWFucyB1bmRlciBhcnRpZmljaWFsIExFRHMuIFRoYXQgc2FtZSAyMDI0IHJldmlldyBzaG93ZWQgaW5kb29yIGZhcm1zIGN1dCBmcmVzaC1wcm9kdWNlIHdhdGVyIHVzZSBieSA3MCUsIHlldCByZXF1aXJlIDRcdTAwRDcgbW9yZSBlbGVjdHJpY2l0eSBwZXIgcG91bmQuIFJlcGxhY2luZyBzdW5saWdodCB3aXRoIHBvd2VyLWh1bmdyeSBsYW1wcyBzaW1wbHkgdHJhZGVzIHdhdGVyIHN0cmVzcyBmb3IgYSBoZWF2aWVyIGVuZXJneSBmb290cHJpbnQuJ1xuICAgICAgXSxcbiAgICAgIGhpZ2hsaWdodGVkU3RhdDogJ2N1dCBmcmVzaC1wcm9kdWNlIHdhdGVyIHVzZSBieSA3MCUsIHlldCByZXF1aXJlIDRcdTAwRDcgbW9yZSBlbGVjdHJpY2l0eSBwZXIgcG91bmQnXG4gICAgfSxcbiAgICB0b2tlbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS0xJyxcbiAgICAgICAgdGV4dDogJ0luZG9vciB0b3dlcnMgc2hpZWxkIGNyb3BzIGZyb20gZHJvdWdodHMgYW5kIGhhaWxzdG9ybXMuJyxcbiAgICAgICAgY29ycmVjdFpvbmU6ICdhdXRob3JBJyxcbiAgICAgICAgaGludDogJ0NoZWNrIHdobyBlbXBoYXNpemVzIGNsaW1hdGUtY29udHJvbGxlZCBpbmRvb3IgcHJvdGVjdGlvbiBmcm9tIHNldmVyZSB3ZWF0aGVyLicsXG4gICAgICAgIGV2aWRlbmNlVGFnOiAnQ2xpbWF0ZSBDb250cm9sJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS0yJyxcbiAgICAgICAgdGV4dDogJ0NvbnZlbnRpb25hbCBpbmR1c3RyaWFsIGZhcm1pbmcgc3RyYWlucyBuYXR1cmFsIHJlc291cmNlcy4nLFxuICAgICAgICBjb3JyZWN0Wm9uZTogJ3NoYXJlZCcsXG4gICAgICAgIGhpbnQ6ICdSZS1yZWFkIHRoZSBvcGVuaW5nIHNlbnRlbmNlIG9mIGJvdGggb3AtZWRzXHUyMDE0Ym90aCBhdXRob3JzIHN0YXJ0IGZyb20gdGhpcyBzYW1lIGNvbmNlcm4uJyxcbiAgICAgICAgZXZpZGVuY2VUYWc6ICdTaGFyZWQgUHJlbWlzZSdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDEtMycsXG4gICAgICAgIHRleHQ6ICdDb3ZlciBjcm9wcyByZWJ1aWxkIGxpdmluZyB0b3Bzb2lsIGFuZCBzdXBwb3J0IHBvbGxpbmF0b3JzLicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnYXV0aG9yQicsXG4gICAgICAgIGhpbnQ6ICdMb29rIGZvciB0aGUgYXV0aG9yIGZvY3VzZWQgb24gZWNvbG9naWNhbCBzb2lsIGhlYWx0aCBhbmQgcG9sbGluYXRvcnMuJyxcbiAgICAgICAgZXZpZGVuY2VUYWc6ICdTb2lsIEVjb2xvZ3knXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QxLTQnLFxuICAgICAgICB0ZXh0OiAnUmVwdXJwb3NpbmcgY2l0eSB3YXJlaG91c2VzIHNsYXNoZXMgZGVsaXZlcnktdHJ1Y2sgZW1pc3Npb25zLicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnYXV0aG9yQScsXG4gICAgICAgIGhpbnQ6ICdXaGljaCBvcC1lZCBoaWdobGlnaHRzIGdyb3dpbmcgZm9vZCBpbnNpZGUgY2l0eSBsaW1pdHMgdG8gcmVkdWNlIHNoaXBwaW5nIG1pbGVzPycsXG4gICAgICAgIGV2aWRlbmNlVGFnOiAnVXJiYW4gTG9naXN0aWNzJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS01JyxcbiAgICAgICAgdGV4dDogJ0NvbW11bml0aWVzIG5lZWQgbW9yZSBkZXBlbmRhYmxlLCByZXNpbGllbnQgZm9vZCBzb3VyY2VzLicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnc2hhcmVkJyxcbiAgICAgICAgaGludDogJ0JvdGggYXV0aG9ycyBhZ3JlZSBvbiB0aGlzIGdvYWwsIGV2ZW4gdGhvdWdoIHRoZXkgcHJvcG9zZSBkaWZmZXJlbnQgbWV0aG9kcy4nLFxuICAgICAgICBldmlkZW5jZVRhZzogJ1NoYXJlZCBHb2FsJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0MS02JyxcbiAgICAgICAgdGV4dDogJ1N0YXBsZSBncmFpbnMgbGlrZSB3aGVhdCBhcmUgaW1wcmFjdGljYWwgdG8gZ3JvdyB1bmRlciBMRURzLicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnYXV0aG9yQicsXG4gICAgICAgIGhpbnQ6ICdMb29rIGF0IHdobyBwb2ludHMgb3V0IHRoZSBjcm9wLXZhcmlldHkgbGltaXRzIG9mIGFydGlmaWNpYWwgbGlnaHRpbmcuJyxcbiAgICAgICAgZXZpZGVuY2VUYWc6ICdDcm9wIExpbWl0cydcbiAgICAgIH1cbiAgICBdLFxuICAgIHN0YXRpc3RpY0NoYWxsZW5nZToge1xuICAgICAgc3RhdFF1b3RlOlxuICAgICAgICAnXHUyMDFDQSAyMDI0IHJldmlldyBmb3VuZCBpbmRvb3IgZmFybXMgY3V0IGZyZXNoLXByb2R1Y2Ugd2F0ZXIgdXNlIGJ5IDcwJSwgeWV0IHJlcXVpcmUgNFx1MDBENyBtb3JlIGVsZWN0cmljaXR5IHBlciBwb3VuZCB0aGFuIG9wZW4gZmllbGRzLlx1MjAxRCcsXG4gICAgICBxdWVzdGlvbjpcbiAgICAgICAgJ1doeSBkbyBEci4gVmFuY2UgYW5kIE1hcmN1cyBIb2xsb3dheSBkcmF3IG9wcG9zaXRlIGNvbmNsdXNpb25zIGZyb20gdGhpcyBleGFjdCBzYW1lIHN0YXRpc3RpYz8nLFxuICAgICAgb3B0aW9uczogW1xuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtYScsXG4gICAgICAgICAgbGFiZWw6ICdBJyxcbiAgICAgICAgICB0ZXh0OiAnVmFuY2UgcHJpb3JpdGl6ZXMgc2F2aW5nIHNjYXJjZSB3YXRlciBhbmQgZXhwZWN0cyBzb2xhciBwb3dlciB0byBvZmZzZXQgZWxlY3RyaWNpdHksIHdoaWxlIEhvbGxvd2F5IHNlZXMgdGhlIGhpZ2ggZW5lcmd5IGRlbWFuZCBhcyBhIHdvcnNlIGNsaW1hdGUgdHJhZGUtb2ZmIHRoYW4gcmVzdG9yaW5nIHNvaWwuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgZmVlZGJhY2s6ICdFeGFjdCBzeW50aGVzaXMhIEJvdGggYWNjZXB0IHRoZSBudW1iZXJzLCBidXQgd2VpZ2ggd2F0ZXIgc2F2aW5ncyB2cy4gZW5lcmd5IGNvc3QgZGlmZmVyZW50bHkuJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtYicsXG4gICAgICAgICAgbGFiZWw6ICdCJyxcbiAgICAgICAgICB0ZXh0OiAnSG9sbG93YXkgY2xhaW1zIHRoZSA3MCUgd2F0ZXItc2F2aW5ncyBmaWd1cmUgd2FzIGZhYnJpY2F0ZWQsIHdoZXJlYXMgVmFuY2UgdHJ1c3RzIHRoZSAyMDI0IHJldmlldy4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgZmVlZGJhY2s6ICdOZWl0aGVyIGF1dGhvciBkaXNwdXRlcyB0aGUgYWNjdXJhY3kgb2YgdGhlIHN0dWR5XHUyMDE0dGhleSBhY2NlcHQgdGhlIHNhbWUgbnVtYmVycy4nXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1jJyxcbiAgICAgICAgICBsYWJlbDogJ0MnLFxuICAgICAgICAgIHRleHQ6ICdWYW5jZSBhcmd1ZXMgb3BlbiBmaWVsZHMgbmV2ZXIgdXNlIGVsZWN0cmljaXR5LCB3aGlsZSBIb2xsb3dheSBhcmd1ZXMgY2l0aWVzIGRvIG5vdCBuZWVkIGZyZXNoIHZlZ2V0YWJsZXMuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnQ2hlY2sgYm90aCBwYXNzYWdlcyBjYXJlZnVsbHlcdTIwMTRuZWl0aGVyIGF1dGhvciBtYWtlcyB0aGF0IGV4dHJlbWUgY2xhaW0uJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtZCcsXG4gICAgICAgICAgbGFiZWw6ICdEJyxcbiAgICAgICAgICB0ZXh0OiAnQm90aCBhdXRob3JzIG1pc3VuZGVyc3RhbmQgd2hldGhlciB0aGUgc3RhdGlzdGljIG1lYXN1cmVzIHdhdGVyIHVzYWdlIG9yIGRlbGl2ZXJ5LXRydWNrIGZ1ZWwuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnQm90aCBhdXRob3JzIHF1b3RlIHRoZSB3YXRlciBhbmQgZWxlY3RyaWNpdHkgZmlndXJlcyBhY2N1cmF0ZWx5OyB0aGVpciB2YWx1ZXMgZGlmZmVyLidcbiAgICAgICAgfVxuICAgICAgXSxcbiAgICAgIHN5bnRoZXNpc1Rha2Vhd2F5OlxuICAgICAgICAnVHJlYXR5IENsYXVzZTogQ29tYmluZSB1cmJhbiB2ZXJ0aWNhbCBmYXJtcyBmb3Igd2F0ZXItc2NhcmNlIGxlYWZ5IGdyZWVucyB3aXRoIHJ1cmFsIHJlZ2VuZXJhdGl2ZSBmYXJtcyBmb3Igc3RhcGxlIGdyYWlucyBhbmQgaGVhbHRoeSBzb2lsLidcbiAgICB9XG4gIH0sXG4gIHtcbiAgICBpZDogJ3NjaG9vbC1jYWxlbmRhcicsXG4gICAgc3VtbWl0TnVtYmVyOiAnU1VNTUlUIElJJyxcbiAgICB0aXRsZTogJ1JldGhpbmtpbmcgdGhlIFNjaG9vbCBDYWxlbmRhcicsXG4gICAgc3VidGl0bGU6ICc0LURheSBTY2hvb2wgV2VlayB2cy4gRXh0ZW5kZWQgTGVhcm5pbmcgWWVhcicsXG4gICAgdHJlYXR5TmFtZTogJ0NoYXJ0ZXIgb24gQmFsYW5jZWQgTGVhcm5pbmcgVGltZScsXG4gICAgYXV0aG9yQToge1xuICAgICAgaWQ6ICdhdXRob3JBJyxcbiAgICAgIG5hbWU6ICdTdXB0LiBQcml5YSBOYWlyJyxcbiAgICAgIHB1YmxpY2F0aW9uOiAnRGlzdHJpY3QgSW5ub3ZhdGlvbiBCcmllZicsXG4gICAgICBoZWFkbGluZTogJ0ZvdXIgRm9jdXNlZCBEYXlzJyxcbiAgICAgIHN0YW5jZVRhZzogJzQtRGF5IFNjaG9vbCBXZWVrJyxcbiAgICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICAgJ1RlYWNoZXIgYnVybm91dCB0aHJlYXRlbnMgY2xhc3Nyb29tIHF1YWxpdHkgbmF0aW9ud2lkZSwgYW5kIGFueSBzY2hlZHVsZSByZWZvcm0gbXVzdCByZXNwZWN0IGZhbWlseSByb3V0aW5lcy4gU2hpZnRpbmcgdG8gZm91ciBmb2N1c2VkIGluc3RydWN0aW9uYWwgZGF5cyBnaXZlcyBlZHVjYXRvcnMgZGVkaWNhdGVkIEZyaWRheSBwbGFubmluZyB0aW1lLCBoZWxwcyByZXRhaW4gZXhwZXJpZW5jZWQgc3RhZmYsIGFuZCB0cmltcyBkaXN0cmljdCBidXMgYW5kIGhlYXRpbmcgY29zdHMuJyxcbiAgICAgICAgJ0NyaXRpY3Mgd29ycnkgYWJvdXQgbG9zdCBjbGFzc3Jvb20gaG91cnMsIHlldCBhY3Jvc3MgMTIwIGRpc3RyaWN0cyBzdXJ2ZXllZCwgc3dpdGNoaW5nIGNhbGVuZGFycyBjaGFuZ2VkIGF2ZXJhZ2UgdGVzdCBzY29yZXMgYnkgbGVzcyB0aGFuIDIlLCB3aGlsZSB0ZWFjaGVyIGFwcGxpY2F0aW9ucyByb3NlIDE4JS4gU3RlYWR5IHNjb3JlcyBwYWlyZWQgd2l0aCBhIGhpcmluZyBzdXJnZSBwcm92ZSBzdHVkZW50cyB0aHJpdmUgd2hlbiB0ZWFjaGVycyBhcmUgcmVzdGVkIGFuZCBzdXBwb3J0ZWQuJ1xuICAgICAgXSxcbiAgICAgIGhpZ2hsaWdodGVkU3RhdDogJ2NoYW5nZWQgYXZlcmFnZSB0ZXN0IHNjb3JlcyBieSBsZXNzIHRoYW4gMiUsIHdoaWxlIHRlYWNoZXIgYXBwbGljYXRpb25zIHJvc2UgMTglJ1xuICAgIH0sXG4gICAgYXV0aG9yQjoge1xuICAgICAgaWQ6ICdhdXRob3JCJyxcbiAgICAgIG5hbWU6ICdQcm9mLiBEYXZpZCBPa2Fmb3InLFxuICAgICAgcHVibGljYXRpb246ICdOYXRpb25hbCBFZHVjYXRpb24gRm9ydW0nLFxuICAgICAgaGVhZGxpbmU6ICdUaW1lIEJ1aWxkcyBNYXN0ZXJ5JyxcbiAgICAgIHN0YW5jZVRhZzogJ0V4dGVuZGVkIEJhbGFuY2VkIFllYXInLFxuICAgICAgcGFyYWdyYXBoczogW1xuICAgICAgICAnV2UgYWxsIGtub3cgdGVhY2hlciBidXJub3V0IGhhcm1zIGNsYXNzcm9vbSBxdWFsaXR5IGFuZCB0aGF0IGNhbGVuZGFyIHNoaWZ0cyBkZWVwbHkgYWZmZWN0IGZhbWlseSByb3V0aW5lcy4gSG93ZXZlciwgY2xvc2luZyBzY2hvb2xzIGV2ZXJ5IEZyaWRheSBjcmVhdGVzIHBhaW5mdWwgY2hpbGRjYXJlIGNvc3RzIGFuZCBtZWFsIGdhcHMgZm9yIHdvcmtpbmcgaG91c2Vob2xkcywgd2hlcmVhcyBzaG9ydGVyIHN1bW1lciBicmVha3MgY3VyYiBzZWFzb25hbCBsZWFybmluZyBsb3NzLicsXG4gICAgICAgICdTdXBwb3J0ZXJzIGNpdGUgdGhhdCBhY3Jvc3MgMTIwIGRpc3RyaWN0cyBzdXJ2ZXllZCwgc3dpdGNoaW5nIGNhbGVuZGFycyBjaGFuZ2VkIGF2ZXJhZ2UgdGVzdCBzY29yZXMgYnkgbGVzcyB0aGFuIDIlLCB3aGlsZSB0ZWFjaGVyIGFwcGxpY2F0aW9ucyByb3NlIDE4JS4gVG8gbWUsIGZsYXQgdGVzdCBzY29yZXMgbWVhbiB0aGUgc2NoZWR1bGUgZmFpbHMgdG8gbGlmdCBzdHJ1Z2dsaW5nIHJlYWRlcnNcdTIwMTRhbmQgaGlnaGVyIGFwcGxpY2F0aW9ucyBjYW5ub3QgcmVwbGFjZSBmaXZlIGRlcGVuZGFibGUgZGF5cyBvZiBzdHVkZW50IHN1cHBvcnQuJ1xuICAgICAgXSxcbiAgICAgIGhpZ2hsaWdodGVkU3RhdDogJ2NoYW5nZWQgYXZlcmFnZSB0ZXN0IHNjb3JlcyBieSBsZXNzIHRoYW4gMiUsIHdoaWxlIHRlYWNoZXIgYXBwbGljYXRpb25zIHJvc2UgMTglJ1xuICAgIH0sXG4gICAgdG9rZW5zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItMScsXG4gICAgICAgIHRleHQ6ICdBIGZvdXItZGF5IHNjaGVkdWxlIGxvd2VycyBkaXN0cmljdCBidXMgYW5kIGhlYXRpbmcgY29zdHMuJyxcbiAgICAgICAgY29ycmVjdFpvbmU6ICdhdXRob3JBJyxcbiAgICAgICAgaGludDogJ1doaWNoIGF1dGhvciBwb2ludHMgdG8gb3BlcmF0aW9uYWwgc2F2aW5ncyBvbiBidXNlcyBhbmQgdXRpbGl0aWVzPycsXG4gICAgICAgIGV2aWRlbmNlVGFnOiAnQnVkZ2V0IFNhdmluZ3MnXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QyLTInLFxuICAgICAgICB0ZXh0OiAnVGVhY2hlciBidXJub3V0IGlzIGEgc2VyaW91cyB0aHJlYXQgdG8gY2xhc3Nyb29tIHF1YWxpdHkuJyxcbiAgICAgICAgY29ycmVjdFpvbmU6ICdzaGFyZWQnLFxuICAgICAgICBoaW50OiAnTG9vayBhdCB0aGUgZmlyc3Qgc2VudGVuY2Ugb2YgYm90aCBhcnRpY2xlc1x1MjAxNGJvdGggYWNrbm93bGVkZ2UgdGhpcyBpc3N1ZS4nLFxuICAgICAgICBldmlkZW5jZVRhZzogJ1NoYXJlZCBDb25jZXJuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0Mi0zJyxcbiAgICAgICAgdGV4dDogJ0Nsb3Npbmcgb24gRnJpZGF5cyBjcmVhdGVzIGNoaWxkY2FyZSBhbmQgc2Nob29sLW1lYWwgZ2Fwcy4nLFxuICAgICAgICBjb3JyZWN0Wm9uZTogJ2F1dGhvckInLFxuICAgICAgICBoaW50OiAnQ2hlY2sgd2hvIHdhcm5zIGFib3V0IHdvcmtpbmcgZmFtaWxpZXMgbmVlZGluZyBmaXZlLWRheSBjaGlsZGNhcmUgYW5kIG1lYWxzLicsXG4gICAgICAgIGV2aWRlbmNlVGFnOiAnRmFtaWx5IEltcGFjdCdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItNCcsXG4gICAgICAgIHRleHQ6ICdEZWRpY2F0ZWQgRnJpZGF5IHBsYW5uaW5nIHRpbWUgaGVscHMgcmV0YWluIGV4cGVyaWVuY2VkIHN0YWZmLicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnYXV0aG9yQScsXG4gICAgICAgIGhpbnQ6ICdXaGljaCBvcC1lZCBhcmd1ZXMgRnJpZGF5IHByZXAgaG91cnMga2VlcCB0ZWFjaGVycyBmcm9tIGxlYXZpbmc/JyxcbiAgICAgICAgZXZpZGVuY2VUYWc6ICdTdGFmZiBSZXRlbnRpb24nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QyLTUnLFxuICAgICAgICB0ZXh0OiAnQ2FsZW5kYXIgcmVmb3JtcyBtdXN0IGNhcmVmdWxseSBhY2NvdW50IGZvciBmYW1pbHkgcm91dGluZXMuJyxcbiAgICAgICAgY29ycmVjdFpvbmU6ICdzaGFyZWQnLFxuICAgICAgICBoaW50OiAnQm90aCBhdXRob3JzIGV4cGxpY2l0bHkgc3RhdGUgdGhhdCBmYW1pbHkgc2NoZWR1bGVzIG1hdHRlci4nLFxuICAgICAgICBldmlkZW5jZVRhZzogJ1NoYXJlZCBQcmlvcml0eSdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDItNicsXG4gICAgICAgIHRleHQ6ICdTaG9ydGVyIHN1bW1lciBicmVha3MgaGVscCBwcmV2ZW50IHNlYXNvbmFsIGxlYXJuaW5nIGxvc3MuJyxcbiAgICAgICAgY29ycmVjdFpvbmU6ICdhdXRob3JCJyxcbiAgICAgICAgaGludDogJ0xvb2sgZm9yIHRoZSBhdXRob3IgYWR2b2NhdGluZyBhIGJhbGFuY2VkIHllYXIgd2l0aCBzaG9ydGVyIHN1bW1lcnMuJyxcbiAgICAgICAgZXZpZGVuY2VUYWc6ICdSZXRlbnRpb24gb2YgU2tpbGxzJ1xuICAgICAgfVxuICAgIF0sXG4gICAgc3RhdGlzdGljQ2hhbGxlbmdlOiB7XG4gICAgICBzdGF0UXVvdGU6XG4gICAgICAgICdcdTIwMUNBY3Jvc3MgMTIwIGRpc3RyaWN0cyBzdXJ2ZXllZCwgc3dpdGNoaW5nIGNhbGVuZGFycyBjaGFuZ2VkIGF2ZXJhZ2UgdGVzdCBzY29yZXMgYnkgbGVzcyB0aGFuIDIlLCB3aGlsZSB0ZWFjaGVyIGFwcGxpY2F0aW9ucyByb3NlIDE4JS5cdTIwMUQnLFxuICAgICAgcXVlc3Rpb246XG4gICAgICAgICdXaHkgZG8gU3VwdC4gTmFpciBhbmQgUHJvZi4gT2thZm9yIGludGVycHJldCB0aGlzIGV4YWN0IHNhbWUgc3VydmV5IHJlc3VsdCBpbiBvcHBvc2l0ZSB3YXlzPycsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1hJyxcbiAgICAgICAgICBsYWJlbDogJ0EnLFxuICAgICAgICAgIHRleHQ6ICdOYWlyIGJlbGlldmVzIHRlc3Qgc2NvcmVzIHJvc2UgYnkgMTglLCB3aGlsZSBPa2Fmb3IgYmVsaWV2ZXMgYXBwbGljYXRpb25zIGZlbGwgYnkgMiUuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnUmUtcmVhZCB0aGUgcXVvdGVcdTIwMTRib3RoIGF1dGhvcnMgY2l0ZSB0aGUgZXhhY3Qgc2FtZSBudW1iZXJzIGFjY3VyYXRlbHkuJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtYicsXG4gICAgICAgICAgbGFiZWw6ICdCJyxcbiAgICAgICAgICB0ZXh0OiAnTmFpciB0cmVhdHMgc3RlYWR5IHNjb3JlcyBwbHVzIGFuIDE4JSBoaXJpbmcgYm9vc3QgYXMgcHJvb2Ygb2YgYSBoZWFsdGh5IHN5c3RlbSwgd2hlcmVhcyBPa2Fmb3IgYXJndWVzIGZsYXQgc2NvcmVzIHNob3cgbm8gYWNhZGVtaWMgZ2FpbiBhbmQgaWdub3JlIEZyaWRheSBmYW1pbHkgbmVlZHMuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgZmVlZGJhY2s6ICdTcG90IG9uISBOYWlyIHZhbHVlcyBzdGFiaWxpdHkgYW5kIHJlY3J1aXRtZW50OyBPa2Fmb3IgZGVtYW5kcyBtZWFzdXJhYmxlIGFjYWRlbWljIGdyb3d0aCBhbmQgZml2ZS1kYXkgc3VwcG9ydC4nXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1jJyxcbiAgICAgICAgICBsYWJlbDogJ0MnLFxuICAgICAgICAgIHRleHQ6ICdPa2Fmb3IgYXJndWVzIHRlYWNoZXIgcmVjcnVpdG1lbnQgbmV2ZXIgbWF0dGVycyB0byBzY2hvb2xzLCB3aGlsZSBOYWlyIGFyZ3VlcyBmYW1pbGllcyBwcmVmZXIgbG9uZ2VyIHN1bW1lcnMuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnT2thZm9yIHN0aWxsIGFncmVlcyBidXJub3V0IG1hdHRlcnMsIGFuZCBOYWlyIGRvZXMgbm90IGFyZ3VlIGZvciBsb25nZXIgc3VtbWVycy4nXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1kJyxcbiAgICAgICAgICBsYWJlbDogJ0QnLFxuICAgICAgICAgIHRleHQ6ICdUaGUgdHdvIGF1dGhvcnMgYXJlIGxvb2tpbmcgYXQgY29tcGxldGVseSBkaWZmZXJlbnQgc3VydmV5cyBmcm9tIGRpZmZlcmVudCBjb3VudHJpZXMuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICAgIGZlZWRiYWNrOiAnQm90aCBhdXRob3JzIGV4cGxpY2l0bHkgcmVmZXJlbmNlIHRoZSBzYW1lIDEyMC1kaXN0cmljdCBzdXJ2ZXkuJ1xuICAgICAgICB9XG4gICAgICBdLFxuICAgICAgc3ludGhlc2lzVGFrZWF3YXk6XG4gICAgICAgICdUcmVhdHkgQ2xhdXNlOiBGdW5kIHByb3RlY3RlZCB0ZWFjaGVyIHBsYW5uaW5nIHRpbWUgYW5kIG9wdGlvbmFsIEZyaWRheSBlbnJpY2htZW50L21lYWwgaHVicyBzbyBzdGFmZiBzdGF5IHN1cHBvcnRlZCB3aXRob3V0IHN0cmFuZGluZyB3b3JraW5nIGZhbWlsaWVzLidcbiAgICB9XG4gIH0sXG4gIHtcbiAgICBpZDogJ3VyYmFuLW1vYmlsaXR5JyxcbiAgICBzdW1taXROdW1iZXI6ICdTVU1NSVQgSUlJJyxcbiAgICB0aXRsZTogJ0Rlc2lnbmluZyBUb21vcnJvd1x1MjAxOXMgU3RyZWV0cycsXG4gICAgc3VidGl0bGU6ICdBdXRvbm9tb3VzIFRyYW5zaXQgU2h1dHRsZXMgdnMuIFByb3RlY3RlZCBCaWtlIE5ldHdvcmtzJyxcbiAgICB0cmVhdHlOYW1lOiAnQ29tcGFjdCBvbiBTYWZlIENpdmljIE1vYmlsaXR5JyxcbiAgICBhdXRob3JBOiB7XG4gICAgICBpZDogJ2F1dGhvckEnLFxuICAgICAgbmFtZTogJ0NhbWlsbGUgU2F0bycsXG4gICAgICBwdWJsaWNhdGlvbjogJ0NpdmljIE1vYmlsaXR5IExlZGdlcicsXG4gICAgICBoZWFkbGluZTogJ1NtYXJ0IFNodXR0bGVzIGZvciBBbGwnLFxuICAgICAgc3RhbmNlVGFnOiAnQXV0b25vbW91cyBUcmFuc2l0JyxcbiAgICAgIHBhcmFncmFwaHM6IFtcbiAgICAgICAgJ0hlYXZ5IHNvbG8tY2FyIGNvbmdlc3Rpb24gZGFtYWdlcyB1cmJhbiBhaXIgcXVhbGl0eSwgYW5kIG91ciBzdHJlZXRzIGNsZWFybHkgbmVlZCBhIHNhZmV0eSByZWRlc2lnbi4gSW52ZXN0aW5nIGluIGVsZWN0cmljIGF1dG9ub21vdXMgbWljcm8tc2h1dHRsZXMgZGVsaXZlcnMgb24tZGVtYW5kIHJvdXRlcyB0aGF0IHNlcnZlIG9sZGVyIHJlc2lkZW50cywgcmlkZXJzIHdpdGggZGlzYWJpbGl0aWVzLCBhbmQgY29tbXV0ZXJzIGZhY2luZyBmcmVlemluZyByYWluLicsXG4gICAgICAgICdBIG1ldHJvIHBpbG90IGZvdW5kIDYyJSBvZiB1cmJhbiBjYXIgdHJpcHMgYXJlIHVuZGVyIHRocmVlIG1pbGVzLCB5ZXQgNzQlIG9mIHJlc2lkZW50cyBmZWx0IHVuc2FmZSBuZWFyIGZhc3QgdHJhZmZpYy4gVGhvc2UgbnVtYmVycyBtYWtlIHRoZSBjYXNlIGZvciBlbmNsb3NlZCwgc2Vuc29yLWd1aWRlZCBzaHV0dGxlcyB0aGF0IHJlcGxhY2Ugc2hvcnQgY2FyIHJpZGVzIGNvbWZvcnRhYmx5IHdpdGhvdXQgZXhwb3NpbmcgdHJhdmVsZXJzIHRvIHNwZWVkaW5nIGxhbmVzLidcbiAgICAgIF0sXG4gICAgICBoaWdobGlnaHRlZFN0YXQ6ICc2MiUgb2YgdXJiYW4gY2FyIHRyaXBzIGFyZSB1bmRlciB0aHJlZSBtaWxlcywgeWV0IDc0JSBvZiByZXNpZGVudHMgZmVsdCB1bnNhZmUgbmVhciBmYXN0IHRyYWZmaWMnXG4gICAgfSxcbiAgICBhdXRob3JCOiB7XG4gICAgICBpZDogJ2F1dGhvckInLFxuICAgICAgbmFtZTogJ1RvbWFzIExpbmRxdmlzdCcsXG4gICAgICBwdWJsaWNhdGlvbjogJ0FjdGl2ZSBTdHJlZXRzIEpvdXJuYWwnLFxuICAgICAgaGVhZGxpbmU6ICdDdXJicyBCZWZvcmUgQ29kZScsXG4gICAgICBzdGFuY2VUYWc6ICdQcm90ZWN0ZWQgQmlrZSBOZXR3b3JrcycsXG4gICAgICBwYXJhZ3JhcGhzOiBbXG4gICAgICAgICdTb2xvLWNhciBjb25nZXN0aW9uIGhhcm1zIHVyYmFuIGFpciBxdWFsaXR5LCBhbmQgZXZlcnlvbmUgYWdyZWVzIGNpdHkgc3RyZWV0cyBtdXN0IGJlIHJlZGVzaWduZWQgZm9yIHNhZmV0eS4gQnVpbGRpbmcgY29uY3JldGUtY3VyYmVkIGJpa2UgbmV0d29ya3MgY29zdHMgZmFyIGxlc3MgdG8gbWFpbnRhaW4gdGhhbiBoaWdoLXRlY2ggZmxlZXRzLCBhdm9pZHMgYmF0dGVyeSBib3R0bGVuZWNrcywgYW5kIGJvb3N0cyBkYWlseSBwdWJsaWMgaGVhbHRoLicsXG4gICAgICAgICdUaGF0IG1ldHJvIHBpbG90IHJldmVhbGVkIDYyJSBvZiB1cmJhbiBjYXIgdHJpcHMgYXJlIHVuZGVyIHRocmVlIG1pbGVzLCB5ZXQgNzQlIG9mIHJlc2lkZW50cyBmZWx0IHVuc2FmZSBuZWFyIGZhc3QgdHJhZmZpYy4gVGhyZWUgbWlsZXMgaXMgYW4gZWFzeSB0d2VsdmUtbWludXRlIHJpZGVcdTIwMTRwZW9wbGUgc2ltcGx5IG5lZWQgc3R1cmR5IHBoeXNpY2FsIGN1cmJzIHNlcGFyYXRpbmcgY3ljbGlzdHMgZnJvbSBjYXJzLCBub3QgZXhwZW5zaXZlIGF1dG9ub21vdXMgc29mdHdhcmUuJ1xuICAgICAgXSxcbiAgICAgIGhpZ2hsaWdodGVkU3RhdDogJzYyJSBvZiB1cmJhbiBjYXIgdHJpcHMgYXJlIHVuZGVyIHRocmVlIG1pbGVzLCB5ZXQgNzQlIG9mIHJlc2lkZW50cyBmZWx0IHVuc2FmZSBuZWFyIGZhc3QgdHJhZmZpYydcbiAgICB9LFxuICAgIHRva2VuczogW1xuICAgICAge1xuICAgICAgICBpZDogJ3QzLTEnLFxuICAgICAgICB0ZXh0OiAnRW5jbG9zZWQgZWxlY3RyaWMgc2h1dHRsZXMgc2VydmUgb2xkZXIgcmlkZXJzIGFuZCBpY3ktd2VhdGhlciBjb21tdXRlcnMuJyxcbiAgICAgICAgY29ycmVjdFpvbmU6ICdhdXRob3JBJyxcbiAgICAgICAgaGludDogJ0NoZWNrIHdoaWNoIGF1dGhvciBlbXBoYXNpemVzIGFsbC13ZWF0aGVyIGFjY2Vzc2liaWxpdHkgYW5kIG9sZGVyIGNvbW11dGVycy4nLFxuICAgICAgICBldmlkZW5jZVRhZzogJ0FjY2Vzc2liaWxpdHknXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3QzLTInLFxuICAgICAgICB0ZXh0OiAnSGVhdnkgc29sby1jYXIgY29uZ2VzdGlvbiBkYW1hZ2VzIHVyYmFuIGFpciBxdWFsaXR5LicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnc2hhcmVkJyxcbiAgICAgICAgaGludDogJ0JvdGggYXV0aG9ycyBvcGVuIHRoZWlyIGNvbHVtbnMgYnkgbmFtaW5nIHRoaXMgZXhhY3QgdXJiYW4gcHJvYmxlbS4nLFxuICAgICAgICBldmlkZW5jZVRhZzogJ1NoYXJlZCBQcm9ibGVtJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0My0zJyxcbiAgICAgICAgdGV4dDogJ0NvbmNyZXRlLWN1cmJlZCBiaWtlIGxhbmVzIGNvc3QgZmFyIGxlc3MgdG8gbWFpbnRhaW4gdGhhbiBmbGVldHMuJyxcbiAgICAgICAgY29ycmVjdFpvbmU6ICdhdXRob3JCJyxcbiAgICAgICAgaGludDogJ1doaWNoIG9wLWVkIGhpZ2hsaWdodHMgbG93LW1haW50ZW5hbmNlIHBoeXNpY2FsIHN0cmVldCBpbmZyYXN0cnVjdHVyZT8nLFxuICAgICAgICBldmlkZW5jZVRhZzogJ0Nvc3QgRWZmaWNpZW5jeSdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDMtNCcsXG4gICAgICAgIHRleHQ6ICdPbi1kZW1hbmQgYXV0b25vbW91cyBwb2RzIGFkYXB0IHJvdXRlcyB0byBuZWlnaGJvcmhvb2QgZGVtYW5kLicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnYXV0aG9yQScsXG4gICAgICAgIGhpbnQ6ICdMb29rIGZvciB3aG8gYXJndWVzIGZsZXhpYmxlIGF1dG9tYXRlZCByb3V0aW5nIHNlcnZlcyBuZWlnaGJvcmhvb2RzLicsXG4gICAgICAgIGV2aWRlbmNlVGFnOiAnQWRhcHRpdmUgVHJhbnNpdCdcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndDMtNScsXG4gICAgICAgIHRleHQ6ICdDdXJyZW50IGNpdHkgc3RyZWV0cyBmZWVsIHVuc2FmZSBhbmQgcmVxdWlyZSBhIHJlZGVzaWduLicsXG4gICAgICAgIGNvcnJlY3Rab25lOiAnc2hhcmVkJyxcbiAgICAgICAgaGludDogJ0JvdGggU2F0byBhbmQgTGluZHF2aXN0IGFncmVlIHN0cmVldCBzYWZldHkgbXVzdCBiZSB0cmFuc2Zvcm1lZC4nLFxuICAgICAgICBldmlkZW5jZVRhZzogJ1NoYXJlZCBNYW5kYXRlJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd0My02JyxcbiAgICAgICAgdGV4dDogJ0FjdGl2ZSBjeWNsaW5nIGJvb3N0cyBkYWlseSBwdWJsaWMgaGVhbHRoIHdpdGhvdXQgYmF0dGVyeSBib3R0bGVuZWNrcy4nLFxuICAgICAgICBjb3JyZWN0Wm9uZTogJ2F1dGhvckInLFxuICAgICAgICBoaW50OiAnQ2hlY2sgd2hvIHBhaXJzIHB1YmxpYyBmaXRuZXNzIGJlbmVmaXRzIHdpdGggYXZvaWRpbmcgdGVjaCBzdXBwbHkgbGltaXRzLicsXG4gICAgICAgIGV2aWRlbmNlVGFnOiAnUHVibGljIEhlYWx0aCdcbiAgICAgIH1cbiAgICBdLFxuICAgIHN0YXRpc3RpY0NoYWxsZW5nZToge1xuICAgICAgc3RhdFF1b3RlOlxuICAgICAgICAnXHUyMDFDQSBtZXRybyBwaWxvdCBmb3VuZCA2MiUgb2YgdXJiYW4gY2FyIHRyaXBzIGFyZSB1bmRlciB0aHJlZSBtaWxlcywgeWV0IDc0JSBvZiByZXNpZGVudHMgZmVsdCB1bnNhZmUgbmVhciBmYXN0IHRyYWZmaWMuXHUyMDFEJyxcbiAgICAgIHF1ZXN0aW9uOlxuICAgICAgICAnV2h5IGRvIFNhdG8gYW5kIExpbmRxdmlzdCB1c2UgdGhpcyBleGFjdCBzYW1lIG1vYmlsaXR5IGRhdGEgdG8gZW5kb3JzZSBkaWZmZXJlbnQgc3RyZWV0IGludmVzdG1lbnRzPycsXG4gICAgICBvcHRpb25zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1hJyxcbiAgICAgICAgICBsYWJlbDogJ0EnLFxuICAgICAgICAgIHRleHQ6ICdTYXRvIHJlYWRzIHRyYWZmaWMgZmVhciBhcyBhIHJlYXNvbiB0byBwbGFjZSByaWRlcnMgaW5zaWRlIHdlYXRoZXJwcm9vZiBhdXRvbm9tb3VzIHZlaGljbGVzLCB3aGlsZSBMaW5kcXZpc3QgcmVhZHMgc2hvcnQgMy1taWxlIHRyaXBzIGFzIGlkZWFsIGZvciBjeWNsaW5nIG9uY2UgcGh5c2ljYWwgY3VyYnMgYmxvY2sgdHJhZmZpYyBkYW5nZXIuJyxcbiAgICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgICAgZmVlZGJhY2s6ICdNYXN0ZXJmdWwgc3ludGhlc2lzISBPbmUgc29sdmVzIHNhZmV0eSB2aWEgZW5jbG9zZWQgdmVoaWNsZXMsIHRoZSBvdGhlciB2aWEgcGh5c2ljYWwgc3RyZWV0IHNlcGFyYXRpb24uJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtYicsXG4gICAgICAgICAgbGFiZWw6ICdCJyxcbiAgICAgICAgICB0ZXh0OiAnTGluZHF2aXN0IGJlbGlldmVzIDYyJSBvZiByZXNpZGVudHMgYWxyZWFkeSBvd24gYmlrZXMsIHdoZXJlYXMgU2F0byBiZWxpZXZlcyBub2JvZHkgdHJhdmVscyB1bmRlciB0aHJlZSBtaWxlcy4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgZmVlZGJhY2s6ICdSZS1yZWFkIHRoZSBwaWxvdCBmaW5kaW5nXHUyMDE0aXQgbWVhc3VyZXMgdGhlIHNoYXJlIG9mIGNhciB0cmlwcyB1bmRlciB0aHJlZSBtaWxlcy4nXG4gICAgICAgIH0sXG4gICAgICAgIHtcbiAgICAgICAgICBpZDogJ29wdC1jJyxcbiAgICAgICAgICBsYWJlbDogJ0MnLFxuICAgICAgICAgIHRleHQ6ICdTYXRvIHdhbnRzIHRvIGtlZXAgc29sbyBjYXJzIG9uIGV2ZXJ5IHN0cmVldCwgd2hpbGUgTGluZHF2aXN0IHdhbnRzIHRvIGJhbiBhbGwgZWxlY3RyaWMgdHJhbnNpdC4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgZmVlZGJhY2s6ICdCb3RoIGF1dGhvcnMgd2FudCB0byByZWR1Y2Ugc29sby1jYXIgY29uZ2VzdGlvbiBhbmQgaW1wcm92ZSBzYWZldHkuJ1xuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgaWQ6ICdvcHQtZCcsXG4gICAgICAgICAgbGFiZWw6ICdEJyxcbiAgICAgICAgICB0ZXh0OiAnVGhlIGF1dGhvcnMgZGlzYWdyZWUgb24gd2hldGhlciB0aHJlZSBtaWxlcyBpcyBzaG9ydGVyIHRoYW4gZml2ZSBtaWxlcy4nLFxuICAgICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgICAgZmVlZGJhY2s6ICdUaGVpciBkaXNhZ3JlZW1lbnQgaXMgYWJvdXQgdGhlIGJlc3Qgc29sdXRpb24gZm9yIHNhZmV0eSBhbmQgYWNjZXNzaWJpbGl0eSwgbm90IGRpc3RhbmNlIG1hdGguJ1xuICAgICAgICB9XG4gICAgICBdLFxuICAgICAgc3ludGhlc2lzVGFrZWF3YXk6XG4gICAgICAgICdUcmVhdHkgQ2xhdXNlOiBCdWlsZCBjb25jcmV0ZS1wcm90ZWN0ZWQgYmlrZSBsYW5lcyBhbG9uZyBtYWpvciBjb3JyaWRvcnMgd2hpbGUgZGVwbG95aW5nIGFjY2Vzc2libGUgZWxlY3RyaWMgc2h1dHRsZXMgZm9yIGFsbC13ZWF0aGVyIGFuZCBtb2JpbGl0eS1hc3Npc3RlZCB0cmlwcy4nXG4gICAgfVxuICB9XG5dO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFN1bW1pdEF1ZGlvIHtcbiAgcHVibGljIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzdW1taXRfc3ludGhlc2lzX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDVcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9zdW1taXRfYmdtLm1wMydcbiAgICAgIH0pO1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSByZXMubG9hZGVkLmluY2x1ZGVzKCdiZ20nKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAodGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbXV0ZWQgJiYgdGhpcy5iZ21Mb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA0MDAgfSk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3R4KCk6IHsgY3R4OiBBdWRpb0NvbnRleHQ7IG91dDogR2Fpbk5vZGUgfSB8IG51bGwge1xuICAgIGlmICh0aGlzLm1hbmFnZXIuaXNNdXRlZCgpKSByZXR1cm4gbnVsbDtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgY29uc3QgY3R4ID0gdGhpcy5tYW5hZ2VyLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5tYW5hZ2VyLnNmeEdhaW47XG4gICAgaWYgKCFjdHggfHwgIW91dCkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHsgY3R4LCBvdXQgfTtcbiAgfVxuXG4gIC8qKiBTb2Z0IHBhcmNobWVudCBjYXJkIHBpY2t1cCBydXN0bGUgKi9cbiAgcHVibGljIHBsYXlQaWNrdXAoKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyBTaG9ydCBmaWx0ZXJlZCBub2lzZSBicnVzaCArIGdlbnRsZSB3b29kZW4gdGFwXG4gICAgY29uc3QgYnVmZmVyU2l6ZSA9IE1hdGguZmxvb3IoY3R4LnNhbXBsZVJhdGUgKiAwLjA2NSk7XG4gICAgY29uc3QgYnVmZmVyID0gY3R4LmNyZWF0ZUJ1ZmZlcigxLCBidWZmZXJTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgZGF0YSA9IGJ1ZmZlci5nZXRDaGFubmVsRGF0YSgwKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGJ1ZmZlclNpemU7IGkrKykge1xuICAgICAgY29uc3QgZW52ID0gTWF0aC5zaW4oKGkgLyBidWZmZXJTaXplKSAqIE1hdGguUEkpO1xuICAgICAgZGF0YVtpXSA9IChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogZW52ICogMC4zNTtcbiAgICB9XG5cbiAgICBjb25zdCBub2lzZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBub2lzZS5idWZmZXIgPSBidWZmZXI7XG5cbiAgICBjb25zdCBmaWx0ZXIgPSBjdHguY3JlYXRlQmlxdWFkRmlsdGVyKCk7XG4gICAgZmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGZpbHRlci5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTYwMCwgbm93KTtcbiAgICBmaWx0ZXIuUS5zZXRWYWx1ZUF0VGltZSgxLjQsIG5vdyk7XG5cbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyk7XG4gICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjgsIG5vdyArIDAuMDE1KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNjUpO1xuXG4gICAgbm9pc2UuY29ubmVjdChmaWx0ZXIpO1xuICAgIGZpbHRlci5jb25uZWN0KGdhaW4pO1xuICAgIGdhaW4uY29ubmVjdChvdXQpO1xuICAgIG5vaXNlLnN0YXJ0KG5vdyk7XG5cbiAgICAvLyBTdWJ0bGUgcmlzaW5nIHBsdWNrXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgzNDAsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDUxMCwgbm93ICsgMC4wNDUpO1xuICAgIGNvbnN0IG9HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDgsIG5vdyk7XG4gICAgb0dhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjA1KTtcbiAgICBvc2MuY29ubmVjdChvR2Fpbik7XG4gICAgb0dhaW4uY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydChub3cpO1xuICAgIG9zYy5zdG9wKG5vdyArIDAuMDU1KTtcbiAgfVxuXG4gIC8qKiBIZWF2eSB3b29kZW4gZGVzayBzdGFtcCBjbGljayBmb3IgY29ycmVjdCB0b2tlbiBwbGFjZW1lbnQgKi9cbiAgcHVibGljIHBsYXlEZXNrU3RhbXAoKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCBub3cgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICAvLyAxLiBIZWF2eSBtYWhvZ2FueSBkZXNrIGltcGFjdCB0aHVtcFxuICAgIGNvbnN0IHRodW1wID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICB0aHVtcC50eXBlID0gJ3NpbmUnO1xuICAgIHRodW1wLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNjUsIG5vdyk7XG4gICAgdGh1bXAuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNTIsIG5vdyArIDAuMTEpO1xuXG4gICAgY29uc3QgdGh1bXBHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICB0aHVtcEdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjU1LCBub3cpO1xuICAgIHRodW1wR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMTMpO1xuXG4gICAgdGh1bXAuY29ubmVjdCh0aHVtcEdhaW4pO1xuICAgIHRodW1wR2Fpbi5jb25uZWN0KG91dCk7XG4gICAgdGh1bXAuc3RhcnQobm93KTtcbiAgICB0aHVtcC5zdG9wKG5vdyArIDAuMTQpO1xuXG4gICAgLy8gMi4gQ3Jpc3AgYnJhc3MtY29sbGFyIG1lY2hhbmljYWwgY2xpY2sgdHJhbnNpZW50XG4gICAgY29uc3QgY2xpY2tCdWZTaXplID0gTWF0aC5mbG9vcihjdHguc2FtcGxlUmF0ZSAqIDAuMDMyKTtcbiAgICBjb25zdCBjbGlja0J1ZiA9IGN0eC5jcmVhdGVCdWZmZXIoMSwgY2xpY2tCdWZTaXplLCBjdHguc2FtcGxlUmF0ZSk7XG4gICAgY29uc3QgY2xpY2tEYXRhID0gY2xpY2tCdWYuZ2V0Q2hhbm5lbERhdGEoMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjbGlja0J1ZlNpemU7IGkrKykge1xuICAgICAgY29uc3QgZGVjYXkgPSBNYXRoLmV4cCgtaSAvIChjdHguc2FtcGxlUmF0ZSAqIDAuMDA3KSk7XG4gICAgICBjbGlja0RhdGFbaV0gPSAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGRlY2F5O1xuICAgIH1cbiAgICBjb25zdCBjbGlja1NyYyA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICBjbGlja1NyYy5idWZmZXIgPSBjbGlja0J1ZjtcblxuICAgIGNvbnN0IGNsaWNrRmlsdGVyID0gY3R4LmNyZWF0ZUJpcXVhZEZpbHRlcigpO1xuICAgIGNsaWNrRmlsdGVyLnR5cGUgPSAnYmFuZHBhc3MnO1xuICAgIGNsaWNrRmlsdGVyLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgyMjAwLCBub3cpO1xuICAgIGNsaWNrRmlsdGVyLlEuc2V0VmFsdWVBdFRpbWUoMi4wLCBub3cpO1xuXG4gICAgY29uc3QgY2xpY2tHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBjbGlja0dhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjQyLCBub3cpO1xuICAgIGNsaWNrR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDMyKTtcblxuICAgIGNsaWNrU3JjLmNvbm5lY3QoY2xpY2tGaWx0ZXIpO1xuICAgIGNsaWNrRmlsdGVyLmNvbm5lY3QoY2xpY2tHYWluKTtcbiAgICBjbGlja0dhaW4uY29ubmVjdChvdXQpO1xuICAgIGNsaWNrU3JjLnN0YXJ0KG5vdyk7XG5cbiAgICAvLyAzLiBTdWJ0bGUgd2FybSBoYXJtb25pYyBjb25maXJtYXRpb24gY2hpbWVcbiAgICBjb25zdCBjaGltZSA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY2hpbWUudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgY2hpbWUuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDU4Ny4zMywgbm93ICsgMC4wMjUpOyAvLyBENVxuICAgIGNvbnN0IGNoaW1lR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgY2hpbWVHYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMDI1KTtcbiAgICBjaGltZUdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLjE0LCBub3cgKyAwLjA0KTtcbiAgICBjaGltZUdhaW4uZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBub3cgKyAwLjI0KTtcbiAgICBjaGltZS5jb25uZWN0KGNoaW1lR2Fpbik7XG4gICAgY2hpbWVHYWluLmNvbm5lY3Qob3V0KTtcbiAgICBjaGltZS5zdGFydChub3cgKyAwLjAyNSk7XG4gICAgY2hpbWUuc3RvcChub3cgKyAwLjI1KTtcbiAgfVxuXG4gIC8qKiBHZW50bGUgbG93IG1pc21hdGNoIHRodWQgd2hlbiBhIHRva2VuIGJvdW5jZXMgYmFjayAqL1xuICBwdWJsaWMgcGxheU1pc21hdGNoKCk6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxNzUsIG5vdyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExMCwgbm93ICsgMC4xNCk7XG5cbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4yNCwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4xNik7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjE3KTtcblxuICAgIC8vIFNvZnQgc2Vjb25kYXJ5IGR1bGwga25vY2tcbiAgICBjb25zdCBvc2MyID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MyLnR5cGUgPSAnc2luZSc7XG4gICAgb3NjMi5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMTI1LCBub3cgKyAwLjA4KTtcbiAgICBvc2MyLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDg4LCBub3cgKyAwLjE4KTtcbiAgICBjb25zdCBnYWluMiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgZ2FpbjIuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjE2LCBub3cgKyAwLjA4KTtcbiAgICBnYWluMi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMik7XG4gICAgb3NjMi5jb25uZWN0KGdhaW4yKTtcbiAgICBnYWluMi5jb25uZWN0KG91dCk7XG4gICAgb3NjMi5zdGFydChub3cgKyAwLjA4KTtcbiAgICBvc2MyLnN0b3Aobm93ICsgMC4yMSk7XG4gIH1cblxuICAvKiogQ3Jpc3AgVUkgY2xpY2sgZm9yIGJ1dHRvbnMgYW5kIG9wdGlvbnMgKi9cbiAgcHVibGljIHBsYXlVaUNsaWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHgoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3Qgbm93ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDUyMCwgbm93KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMzgwLCBub3cgKyAwLjAzNSk7XG5cbiAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMiwgbm93KTtcbiAgICBnYWluLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgbm93ICsgMC4wNCk7XG5cbiAgICBvc2MuY29ubmVjdChnYWluKTtcbiAgICBnYWluLmNvbm5lY3Qob3V0KTtcbiAgICBvc2Muc3RhcnQobm93KTtcbiAgICBvc2Muc3RvcChub3cgKyAwLjA0NSk7XG4gIH1cblxuICAvKiogSGVhdnkgdHJlYXR5IHJhdGlmaWNhdGlvbiBzdGFtcCArIHdhcm0gZGlwbG9tYXRpYyBjaG9yZCAqL1xuICBwdWJsaWMgcGxheVJhdGlmeVRyZWF0eSgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IG5vdyA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIERlZXAgYXV0aG9yaXRhdGl2ZSB3YXgtc2VhbCBzdGFtcCB0aHVkXG4gICAgY29uc3QgdGh1bXAgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIHRodW1wLnR5cGUgPSAnc2luZSc7XG4gICAgdGh1bXAuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDE0MCwgbm93KTtcbiAgICB0aHVtcC5mcmVxdWVuY3kuZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSg0Miwgbm93ICsgMC4xOCk7XG4gICAgY29uc3QgdGh1bXBHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICB0aHVtcEdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjY1LCBub3cpO1xuICAgIHRodW1wR2Fpbi5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIG5vdyArIDAuMjIpO1xuICAgIHRodW1wLmNvbm5lY3QodGh1bXBHYWluKTtcbiAgICB0aHVtcEdhaW4uY29ubmVjdChvdXQpO1xuICAgIHRodW1wLnN0YXJ0KG5vdyk7XG4gICAgdGh1bXAuc3RvcChub3cgKyAwLjI0KTtcblxuICAgIC8vIFdhcm0gdHJpdW1waGFudCBtYWpvci05dGggYXJwZWdnaW8gY2hvcmQgKEQ0IC0gRiM0IC0gQTQgLSBFNSlcbiAgICBjb25zdCBub3RlcyA9IFsyOTMuNjYsIDM2OS45OSwgNDQwLjAsIDU4Ny4zMywgNjU5LjI1XTtcbiAgICBub3Rlcy5mb3JFYWNoKChmcmVxLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHN0YXJ0ID0gbm93ICsgMC4wOCArIGlkeCAqIDAuMDc7XG4gICAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShmcmVxLCBzdGFydCk7XG5cbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xNCwgc3RhcnQgKyAwLjAzKTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCArIDAuNzIpO1xuXG4gICAgICBvc2MuY29ubmVjdChnKTtcbiAgICAgIGcuY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHN0YXJ0KTtcbiAgICAgIG9zYy5zdG9wKHN0YXJ0ICsgMC43NSk7XG4gICAgfSk7XG4gIH1cbn1cbiIsICJpbnRlcmZhY2UgRHVzdE1vdGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcjogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3RhbXBSaW5nIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xuICBtYXhSYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgY29sb3I6IHN0cmluZztcbiAgbGluZVdpZHRoOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBzdHJpbmc7XG4gIHJvdGF0aW9uOiBudW1iZXI7XG4gIHZSb3Q6IG51bWJlcjtcbiAgc2hhcGU6ICdjaXJjbGUnIHwgJ3JlY3QnO1xufVxuXG5leHBvcnQgY2xhc3MgRGVza0ZYIHtcbiAgcHJpdmF0ZSBjYW52YXM6IEhUTUxDYW52YXNFbGVtZW50O1xuICBwcml2YXRlIGN0eDogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJEO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSB0aW1lID0gMDtcblxuICBwcml2YXRlIGRlc2tJbWc6IEhUTUxJbWFnZUVsZW1lbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkZXNrTG9hZGVkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBtb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHJpbmdzOiBTdGFtcFJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtQYXJ0aWNsZVtdID0gW107XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjb250ZXh0ID0gY2FudmFzLmdldENvbnRleHQoJzJkJyk7XG4gICAgaWYgKCFjb250ZXh0KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0NvdWxkIG5vdCBpbml0aWFsaXplIDJEIGNvbnRleHQgZm9yIGRlc2sgY2FudmFzJyk7XG4gICAgfVxuICAgIHRoaXMuY3R4ID0gY29udGV4dDtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9ICgpID0+IHRoaXMucmVzaXplKCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5yZXNpemUoKTtcbiAgICB0aGlzLmluaXRNb3RlcygpO1xuICAgIHRoaXMubG9hZERlc2tJbWFnZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkRGVza0ltYWdlKCk6IHZvaWQge1xuICAgIGNvbnN0IGltZyA9IG5ldyBJbWFnZSgpO1xuICAgIGltZy5vbmxvYWQgPSAoKSA9PiB7XG4gICAgICB0aGlzLmRlc2tJbWcgPSBpbWc7XG4gICAgICB0aGlzLmRlc2tMb2FkZWQgPSB0cnVlO1xuICAgIH07XG4gICAgaW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvc3VtbWl0X2Rlc2sucG5nJztcbiAgfVxuXG4gIHByaXZhdGUgaW5pdE1vdGVzKCk6IHZvaWQge1xuICAgIHRoaXMubW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDMyOyBpKyspIHtcbiAgICAgIHRoaXMubW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB0aGlzLndpZHRoLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogdGhpcy5oZWlnaHQsXG4gICAgICAgIHI6IDEuMCArIE1hdGgucmFuZG9tKCkgKiAyLjAsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA5LFxuICAgICAgICB2eTogLTMgLSBNYXRoLnJhbmRvbSgpICogOCxcbiAgICAgICAgYWxwaGE6IDAuMDggKyBNYXRoLnJhbmRvbSgpICogMC4xNixcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMlxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMzIwLCB3aW5kb3cuaW5uZXJXaWR0aCk7XG4gICAgdGhpcy5oZWlnaHQgPSBNYXRoLm1heCgyNDAsIHdpbmRvdy5pbm5lckhlaWdodCk7XG4gICAgdGhpcy5kcHIgPSBNYXRoLm1pbih3aW5kb3cuZGV2aWNlUGl4ZWxSYXRpbyB8fCAxLCAyKTtcbiAgICB0aGlzLmNhbnZhcy53aWR0aCA9IE1hdGguZmxvb3IodGhpcy53aWR0aCAqIHRoaXMuZHByKTtcbiAgICB0aGlzLmNhbnZhcy5oZWlnaHQgPSBNYXRoLmZsb29yKHRoaXMuaGVpZ2h0ICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLnN0eWxlLndpZHRoID0gYCR7dGhpcy53aWR0aH1weGA7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUuaGVpZ2h0ID0gYCR7dGhpcy5oZWlnaHR9cHhgO1xuICAgIHRoaXMuY3R4LnNldFRyYW5zZm9ybSh0aGlzLmRwciwgMCwgMCwgdGhpcy5kcHIsIDAsIDApO1xuICB9XG5cbiAgcHVibGljIGVtaXRTdGFtcEJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvciA9ICcjMWU4YTUyJyk6IHZvaWQge1xuICAgIHRoaXMucmluZ3MucHVzaCh7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJhZGl1czogMTAsXG4gICAgICBtYXhSYWRpdXM6IDkyLFxuICAgICAgYWxwaGE6IDAuOSxcbiAgICAgIGNvbG9yLFxuICAgICAgbGluZVdpZHRoOiA0LjVcbiAgICB9KTtcbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDYsXG4gICAgICBtYXhSYWRpdXM6IDYyLFxuICAgICAgYWxwaGE6IDAuNzUsXG4gICAgICBjb2xvcjogJyNkNGFmMzcnLFxuICAgICAgbGluZVdpZHRoOiAyLjVcbiAgICB9KTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjA7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDIwICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTUgKyBNYXRoLnJhbmRvbSgpICogMTQ1O1xuICAgICAgY29uc3QgaXNHb2xkID0gaSAlIDMgPT09IDA7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHNpemU6IGlzR29sZCA/IDMgKyBNYXRoLnJhbmRvbSgpICogMyA6IDIuNSArIE1hdGgucmFuZG9tKCkgKiAzLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40OCArIE1hdGgucmFuZG9tKCkgKiAwLjI4LFxuICAgICAgICBjb2xvcjogaXNHb2xkID8gJyNlNmMyNWInIDogY29sb3IsXG4gICAgICAgIHJvdGF0aW9uOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHZSb3Q6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDcsXG4gICAgICAgIHNoYXBlOiBpc0dvbGQgPyAncmVjdCcgOiAnY2lyY2xlJ1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGVtaXRNaXNtYXRjaFB1bHNlKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgcmFkaXVzOiA4LFxuICAgICAgbWF4UmFkaXVzOiA1NixcbiAgICAgIGFscGhhOiAwLjc1LFxuICAgICAgY29sb3I6ICcjYzk0YTRhJyxcbiAgICAgIGxpbmVXaWR0aDogM1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGVtaXRSYXRpZnlDZWxlYnJhdGlvbihjeD86IG51bWJlciwgY3k/OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB4ID0gY3ggPz8gdGhpcy53aWR0aCAqIDAuNTtcbiAgICBjb25zdCB5ID0gY3kgPz8gdGhpcy5oZWlnaHQgKiAwLjU7XG5cbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDE4LFxuICAgICAgbWF4UmFkaXVzOiAyMTAsXG4gICAgICBhbHBoYTogMC45NSxcbiAgICAgIGNvbG9yOiAnIzIyOTk1NCcsXG4gICAgICBsaW5lV2lkdGg6IDZcbiAgICB9KTtcbiAgICB0aGlzLnJpbmdzLnB1c2goe1xuICAgICAgeCxcbiAgICAgIHksXG4gICAgICByYWRpdXM6IDEyLFxuICAgICAgbWF4UmFkaXVzOiAxNTUsXG4gICAgICBhbHBoYTogMC44NSxcbiAgICAgIGNvbG9yOiAnI2U2YzI1YicsXG4gICAgICBsaW5lV2lkdGg6IDMuNVxuICAgIH0pO1xuXG4gICAgY29uc3QgcGFsZXR0ZSA9IFsnIzIyOTk1NCcsICcjZTZjMjViJywgJyNmOGVmZDQnLCAnIzJlOGI1NycsICcjZDRhZjM3J107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0ODsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gOTAgKyBNYXRoLnJhbmRvbSgpICogMjYwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gNjAsXG4gICAgICAgIHNpemU6IDQgKyBNYXRoLnJhbmRvbSgpICogNSxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuOSArIE1hdGgucmFuZG9tKCkgKiAwLjY1LFxuICAgICAgICBjb2xvcjogcGFsZXR0ZVtpICUgcGFsZXR0ZS5sZW5ndGhdLFxuICAgICAgICByb3RhdGlvbjogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2Um90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA5LFxuICAgICAgICBzaGFwZTogaSAlIDIgPT09IDAgPyAncmVjdCcgOiAnY2lyY2xlJ1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKE1hdGgubWF4KGR0LCAwKSwgMC4xKTtcbiAgICB0aGlzLnRpbWUgKz0gc2FmZUR0O1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMubW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogc2FmZUR0ICsgTWF0aC5zaW4odGhpcy50aW1lICogMC43ICsgbS5waGFzZSkgKiAzICogc2FmZUR0O1xuICAgICAgbS55ICs9IG0udnkgKiBzYWZlRHQ7XG4gICAgICBpZiAobS55IDwgLTgpIHtcbiAgICAgICAgbS55ID0gdGhpcy5oZWlnaHQgKyA4O1xuICAgICAgICBtLnggPSBNYXRoLnJhbmRvbSgpICogdGhpcy53aWR0aDtcbiAgICAgIH1cbiAgICAgIGlmIChtLnggPCAtOCkgbS54ID0gdGhpcy53aWR0aCArIDg7XG4gICAgICBpZiAobS54ID4gdGhpcy53aWR0aCArIDgpIG0ueCA9IC04O1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnJpbmdzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5yaW5nc1tpXTtcbiAgICAgIHIucmFkaXVzICs9IChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIE1hdGgubWluKDEsIHNhZmVEdCAqIDcuNSkgKyA0NSAqIHNhZmVEdDtcbiAgICAgIHIuYWxwaGEgLT0gc2FmZUR0ICogMS45O1xuICAgICAgaWYgKHIuYWxwaGEgPD0gMC4wMSB8fCByLnJhZGl1cyA+PSByLm1heFJhZGl1cykge1xuICAgICAgICB0aGlzLnJpbmdzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHMgPSB0aGlzLnNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSArPSBzYWZlRHQ7XG4gICAgICBpZiAocy5saWZlID49IHMubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcy52eCAqPSBNYXRoLnBvdygwLjE4LCBzYWZlRHQpO1xuICAgICAgcy52eSA9IHMudnkgKiBNYXRoLnBvdygwLjI4LCBzYWZlRHQpICsgMTIwICogc2FmZUR0O1xuICAgICAgcy54ICs9IHMudnggKiBzYWZlRHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIHNhZmVEdDtcbiAgICAgIHMucm90YXRpb24gKz0gcy52Um90ICogc2FmZUR0O1xuICAgICAgcy5hbHBoYSA9IDEgLSBzLmxpZmUgLyBzLm1heExpZmU7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyBCYXNlIHJpY2ggd2FsbnV0IGZhbGxiYWNrXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjMjQxNzEwJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBEcmF3IHN1bW1pdCBkZXNrIGFydHdvcmsgY292ZXItZml0dGVkXG4gICAgaWYgKHRoaXMuZGVza0xvYWRlZCAmJiB0aGlzLmRlc2tJbWcpIHtcbiAgICAgIGNvbnN0IGltZ1JhdGlvID0gdGhpcy5kZXNrSW1nLm5hdHVyYWxXaWR0aCAvIE1hdGgubWF4KDEsIHRoaXMuZGVza0ltZy5uYXR1cmFsSGVpZ2h0KTtcbiAgICAgIGNvbnN0IGNhbnZhc1JhdGlvID0gdyAvIE1hdGgubWF4KDEsIGgpO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgb2Zmc2V0WCA9IDA7XG4gICAgICBsZXQgb2Zmc2V0WSA9IDA7XG4gICAgICBpZiAoY2FudmFzUmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkcmF3VyA9IHc7XG4gICAgICAgIGRyYXdIID0gdyAvIGltZ1JhdGlvO1xuICAgICAgICBvZmZzZXRZID0gKGggLSBkcmF3SCkgKiAwLjU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkcmF3SCA9IGg7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ1JhdGlvO1xuICAgICAgICBvZmZzZXRYID0gKHcgLSBkcmF3VykgKiAwLjU7XG4gICAgICB9XG4gICAgICBjdHguZHJhd0ltYWdlKHRoaXMuZGVza0ltZywgb2Zmc2V0WCwgb2Zmc2V0WSwgZHJhd1csIGRyYXdIKTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgYnJlYXRoaW5nIG92ZXJoZWFkIHdhcm0gZGVzay1sYW1wIGxpZ2h0XG4gICAgY29uc3QgbGFtcFB1bHNlID0gMC4xNCArIE1hdGguc2luKHRoaXMudGltZSAqIDEuMSkgKiAwLjAyNTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHcgKiAwLjUsIGggKiAwLjMyLCA0MCwgdyAqIDAuNSwgaCAqIDAuNDUsIE1hdGgubWF4KHcsIGgpICogMC43Mik7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgYHJnYmEoMjU1LCAyMjQsIDE2NSwgJHtsYW1wUHVsc2V9KWApO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNTUsICdyZ2JhKDMyLCAxOCwgMTAsIDAuMTIpJyk7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMTIsIDcsIDQsIDAuNTIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gQW1iaWVudCB3YXJtIGR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy50aW1lICogMS42ICsgbS5waGFzZSk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKG0ueCwgbS55LCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBgcmdiYSgyNTUsIDIzMiwgMTg1LCAkeyhtLmFscGhhICogdHdpbmtsZSkudG9GaXhlZCgzKX0pYDtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gRXhwYW5kaW5nIGluay1zdGFtcCByaW5nc1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLnJpbmdzKSB7XG4gICAgICBjdHguc2F2ZSgpO1xuICAgICAgY3R4Lmdsb2JhbEFscGhhID0gTWF0aC5tYXgoMCwgci5hbHBoYSk7XG4gICAgICBjdHguc3Ryb2tlU3R5bGUgPSByLmNvbG9yO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IHIubGluZVdpZHRoO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhyLngsIHIueSwgci5yYWRpdXMsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuXG4gICAgLy8gSW5rICYgZ29sZCBzcGFyayBwYXJ0aWNsZXNcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBzLmFscGhhKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocy54LCBzLnkpO1xuICAgICAgY3R4LnJvdGF0ZShzLnJvdGF0aW9uKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBzLmNvbG9yO1xuICAgICAgaWYgKHMuc2hhcGUgPT09ICdyZWN0Jykge1xuICAgICAgICBjdHguZmlsbFJlY3QoLXMuc2l6ZSAqIDAuNiwgLXMuc2l6ZSAqIDAuMzUsIHMuc2l6ZSAqIDEuMiwgcy5zaXplICogMC43KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBzLnNpemUgKiAwLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgREVCQVRFX1RPUElDUyB9IGZyb20gJy4vZGF0YS90b3BpY3MnO1xuaW1wb3J0IHsgU3VtbWl0QXVkaW8gfSBmcm9tICcuL2F1ZGlvL3NmeCc7XG5pbXBvcnQgeyBEZXNrRlggfSBmcm9tICcuL2NhbnZhcy9EZXNrRlgnO1xuaW1wb3J0IHR5cGUge1xuICBBdXRob3JQYXNzYWdlLFxuICBEZWJhdGVUb3BpYyxcbiAgRHJvcFpvbmVJZCxcbiAgUGVyc2lzdGVkUHJvZ3Jlc3MsXG4gIFJvdW5kUGhhc2UsXG4gIFN0YXRlbWVudFRva2VuLFxuICBTdW1taXRHYW1lU3RhdGVcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ3N1bW1pdF9zeW50aGVzaXNfcHJvZ3Jlc3NfdjEnO1xuXG5jb25zdCBERUZBVUxUX1BST0dSRVNTOiBQZXJzaXN0ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdFNjb3JlOiAwLFxuICByYXRpZmllZFRvcGljSWRzOiBbXSxcbiAgdG90YWxDb3JyZWN0UGxhY2VtZW50czogMCxcbiAgdG90YWxNaXN0YWtlczogMFxufTtcblxuaW50ZXJmYWNlIEFjdGl2ZURyYWcge1xuICB0b2tlbklkOiBzdHJpbmc7XG4gIHBvaW50ZXJJZDogbnVtYmVyO1xuICBzdGFydFg6IG51bWJlcjtcbiAgc3RhcnRZOiBudW1iZXI7XG4gIG1vdmVkOiBib29sZWFuO1xuICBzb3VyY2VFbDogSFRNTEVsZW1lbnQ7XG4gIGdob3N0RWw6IEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgaG92ZXJlZFpvbmU6IERyb3Bab25lSWQgfCBudWxsO1xufVxuXG5jbGFzcyBTdW1taXRTeW50aGVzaXNHYW1lIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBTdW1taXRBdWRpbygpO1xuICBwcml2YXRlIGRlc2tGeDogRGVza0ZYO1xuXG4gIHByaXZhdGUgcHJvZ3Jlc3M6IFBlcnNpc3RlZFByb2dyZXNzID0geyAuLi5ERUZBVUxUX1BST0dSRVNTLCByYXRpZmllZFRvcGljSWRzOiBbXSB9O1xuICBwcml2YXRlIHBsYWNlZEJ5Wm9uZTogUmVjb3JkPERyb3Bab25lSWQsIFN0YXRlbWVudFRva2VuW10+ID0ge1xuICAgIGF1dGhvckE6IFtdLFxuICAgIHNoYXJlZDogW10sXG4gICAgYXV0aG9yQjogW11cbiAgfTtcbiAgcHJpdmF0ZSByZW1haW5pbmdUb2tlbnM6IFN0YXRlbWVudFRva2VuW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRva2VuSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGFjdGl2ZURyYWc6IEFjdGl2ZURyYWcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzZXNzaW9uQ29ycmVjdCA9IDA7XG4gIHByaXZhdGUgc2Vzc2lvbk1pc3Rha2VzID0gMDtcbiAgcHJpdmF0ZSBzZXNzaW9uUmF0aWZpZWQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBzdGF0U29sdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmFmSWQgPSAwO1xuICBwcml2YXRlIGxhc3RUaW1lID0gMDtcblxuICAvLyBET00gcmVmZXJlbmNlc1xuICBwcml2YXRlIGh1ZEJhckVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgd29ya3NwYWNlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXlFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJhdGlmeU92ZXJsYXlFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bW1hcnlPdmVybGF5RWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1taXRUYWJzRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUb3BpY1RpdGxlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRQcm9ncmVzc1ZhbEVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmVWYWxFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGVFbCE6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG9wZWRBRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvcGVkQkVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmVublN0YWdlRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1N0cmlwRWwhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RleHRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrU2hvcnRjdXRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRva2VuVHJheUVsITogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhdENoYWxsZW5nZUNhcmRFbCE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmVzdE5vdGVFbCE6IEhUTUxFbGVtZW50O1xuXG4gIHB1YmxpYyBzdGF0ZTogU3VtbWl0R2FtZVN0YXRlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuICAgIHRoaXMuZGVza0Z4ID0gbmV3IERlc2tGWChjYW52YXMpO1xuXG4gICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIHNjb3JlOiAwLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICBzdHJlYWs6IDAsXG4gICAgICBiZXN0U2NvcmU6IDAsXG4gICAgICB0b3BpY0luZGV4OiAwLFxuICAgICAgdG9waWNDb3VudDogREVCQVRFX1RPUElDUy5sZW5ndGgsXG4gICAgICB0b3BpY0lkOiBERUJBVEVfVE9QSUNTWzBdLmlkLFxuICAgICAgcGhhc2U6ICdzb3J0aW5nJyxcbiAgICAgIHBsYWNlZENvdW50OiAwLFxuICAgICAgdG90YWxUb2tlbnM6IERFQkFURV9UT1BJQ1NbMF0udG9rZW5zLmxlbmd0aCxcbiAgICAgIG1pc3Rha2VzSW5Sb3VuZDogMCxcbiAgICAgIHRvdGFsTWlzdGFrZXM6IDAsXG4gICAgICByYXRpZmllZENvdW50OiAwLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJvbGU6ICdTdW1taXQgTW9kZXJhdG9yJyxcbiAgICAgICAgc2VsZWN0ZWRUb2tlbklkOiBudWxsXG4gICAgICB9XG4gICAgfTtcblxuICAgIHRoaXMuY2FjaGVEb20oKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgdGhpcy51cGRhdGVUb3VjaENvcHkoKTtcbiAgICB2b2lkIHRoaXMuaW5pdEFzeW5jKCk7XG5cbiAgICB0aGlzLmxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5sb29wKHRoaXMubGFzdFRpbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBjYWNoZURvbSgpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZEJhckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXInKSE7XG4gICAgdGhpcy53b3Jrc3BhY2VFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3Jrc3BhY2UnKSE7XG4gICAgdGhpcy50aXRsZU92ZXJsYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMucmF0aWZ5T3ZlcmxheUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhdGlmeS1vdmVybGF5JykhO1xuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSE7XG4gICAgdGhpcy5zdW1taXRUYWJzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWl0LXRhYnMnKSE7XG4gICAgdGhpcy5odWRUb3BpY1RpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcGljLXRpdGxlJykhO1xuICAgIHRoaXMuaHVkUHJvZ3Jlc3NWYWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MtdmFsJykhO1xuICAgIHRoaXMuaHVkU2NvcmVWYWxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUtdmFsJykhO1xuICAgIHRoaXMuYnRuTXV0ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5vcGVkQUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29wZWQtYScpITtcbiAgICB0aGlzLm9wZWRCRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3BlZC1iJykhO1xuICAgIHRoaXMudmVublN0YWdlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVubi1zdGFnZScpITtcbiAgICB0aGlzLmZlZWRiYWNrU3RyaXBFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1zdHJpcCcpITtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXRleHQnKSE7XG4gICAgdGhpcy5mZWVkYmFja1Nob3J0Y3V0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stc2hvcnRjdXQnKSE7XG4gICAgdGhpcy50b2tlblRyYXlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2tlbi10cmF5JykhO1xuICAgIHRoaXMuc3RhdENoYWxsZW5nZUNhcmRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWNoYWxsZW5nZS1jYXJkJykhO1xuICAgIHRoaXMudGl0bGVCZXN0Tm90ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3Qtbm90ZScpITtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaW5pdEFzeW5jKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQZXJzaXN0ZWRQcm9ncmVzcz4oU1RPUkFHRV9LRVksIERFRkFVTFRfUFJPR1JFU1MpO1xuICAgICAgaWYgKHNhdmVkICYmIHR5cGVvZiBzYXZlZCA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5wcm9ncmVzcyA9IHtcbiAgICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICAgIGJlc3RTY29yZTogTnVtYmVyLmlzRmluaXRlKHNhdmVkLmJlc3RTY29yZSkgPyBzYXZlZC5iZXN0U2NvcmUgOiAwLFxuICAgICAgICAgIHJhdGlmaWVkVG9waWNJZHM6IEFycmF5LmlzQXJyYXkoc2F2ZWQucmF0aWZpZWRUb3BpY0lkcylcbiAgICAgICAgICAgID8gc2F2ZWQucmF0aWZpZWRUb3BpY0lkcy5maWx0ZXIoKGlkKSA9PiB0eXBlb2YgaWQgPT09ICdzdHJpbmcnKVxuICAgICAgICAgICAgOiBbXSxcbiAgICAgICAgICB0b3RhbENvcnJlY3RQbGFjZW1lbnRzOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQudG90YWxDb3JyZWN0UGxhY2VtZW50cylcbiAgICAgICAgICAgID8gc2F2ZWQudG90YWxDb3JyZWN0UGxhY2VtZW50c1xuICAgICAgICAgICAgOiAwLFxuICAgICAgICAgIHRvdGFsTWlzdGFrZXM6IE51bWJlci5pc0Zpbml0ZShzYXZlZC50b3RhbE1pc3Rha2VzKSA/IHNhdmVkLnRvdGFsTWlzdGFrZXMgOiAwXG4gICAgICAgIH07XG4gICAgICAgIHRoaXMuc3RhdGUuYmVzdFNjb3JlID0gdGhpcy5wcm9ncmVzcy5iZXN0U2NvcmU7XG4gICAgICAgIGlmICh0aGlzLnByb2dyZXNzLmJlc3RTY29yZSA+IDApIHtcbiAgICAgICAgICB0aGlzLnRpdGxlQmVzdE5vdGVFbC50ZXh0Q29udGVudCA9IGBCZXN0IE1vZGVyYXRvciBTY29yZTogJHt0aGlzLnByb2dyZXNzLmJlc3RTY29yZX0gXHUwMEI3ICR7dGhpcy5wcm9ncmVzcy5yYXRpZmllZFRvcGljSWRzLmxlbmd0aH0vJHtERUJBVEVfVE9QSUNTLmxlbmd0aH0gQWNjb3JkcyBSYXRpZmllZGA7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHRvIGRlZmF1bHQgcHJvZ3Jlc3MgY2xlYW5seVxuICAgIH1cblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBbU1RPUkFHRV9LRVldOiB0aGlzLmJ1aWxkU2F2ZVBheWxvYWQoKVxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH1cbiAgICApO1xuXG4gICAgdGhpcy5yZW5kZXJTdW1taXRUYWJzKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkU2F2ZVBheWxvYWQoKTogUGVyc2lzdGVkUHJvZ3Jlc3Mge1xuICAgIHJldHVybiB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgYmVzdFNjb3JlOiBNYXRoLm1heCh0aGlzLnByb2dyZXNzLmJlc3RTY29yZSwgdGhpcy5zdGF0ZS5zY29yZSksXG4gICAgICByYXRpZmllZFRvcGljSWRzOiBBcnJheS5mcm9tKFxuICAgICAgICBuZXcgU2V0KFsuLi50aGlzLnByb2dyZXNzLnJhdGlmaWVkVG9waWNJZHMsIC4uLkFycmF5LmZyb20odGhpcy5zZXNzaW9uUmF0aWZpZWQpXSlcbiAgICAgICksXG4gICAgICB0b3RhbENvcnJlY3RQbGFjZW1lbnRzOiB0aGlzLnByb2dyZXNzLnRvdGFsQ29ycmVjdFBsYWNlbWVudHMgKyB0aGlzLnNlc3Npb25Db3JyZWN0LFxuICAgICAgdG90YWxNaXN0YWtlczogdGhpcy5wcm9ncmVzcy50b3RhbE1pc3Rha2VzICsgdGhpcy5zZXNzaW9uTWlzdGFrZXNcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0Tm93KCk6IHZvaWQge1xuICAgIHRoaXMucHJvZ3Jlc3MuYmVzdFNjb3JlID0gTWF0aC5tYXgodGhpcy5wcm9ncmVzcy5iZXN0U2NvcmUsIHRoaXMuc3RhdGUuc2NvcmUpO1xuICAgIHRoaXMuc3RhdGUuYmVzdFNjb3JlID0gdGhpcy5wcm9ncmVzcy5iZXN0U2NvcmU7XG4gICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHRoaXMuYnVpbGRTYXZlUGF5bG9hZCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVG91Y2hDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChpc0NvYXJzZSkge1xuICAgICAgdGhpcy5mZWVkYmFja1Nob3J0Y3V0RWwudGV4dENvbnRlbnQgPSAnVGFwIHRva2VuLCB0aGVuIHRhcCBhIFZlbm4gem9uZSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpITtcbiAgICBidG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnROZXdTZXNzaW9uKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBidG5OZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXN1bW1pdCcpITtcbiAgICBidG5OZXh0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgdGhpcy5hZHZhbmNlQWZ0ZXJSYXRpZmljYXRpb24oKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGJ0blJlcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVwbGF5JykhO1xuICAgIGJ0blJlcGxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgIHRoaXMuc3RhcnROZXdTZXNzaW9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGVFbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zdGF0ZS5tdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBEcm9wIHpvbmUgY2xpY2stdG8tcGxhY2UgJiBrZXlib2FyZCBhY3RpdmF0aW9uXG4gICAgY29uc3Qgem9uZXM6IERyb3Bab25lSWRbXSA9IFsnYXV0aG9yQScsICdzaGFyZWQnLCAnYXV0aG9yQiddO1xuICAgIGZvciAoY29uc3QgeklkIG9mIHpvbmVzKSB7XG4gICAgICBjb25zdCB6b25lRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgem9uZS0ke3pJZH1gKSE7XG4gICAgICB6b25lRWwuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5waGFzZSAhPT0gJ3NvcnRpbmcnKSByZXR1cm47XG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkVG9rZW5JZCkge1xuICAgICAgICAgIGNvbnN0IHJlY3QgPSB6b25lRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICAgICAgdGhpcy5hdHRlbXB0UGxhY2VUb2tlbihcbiAgICAgICAgICAgIHRoaXMuc2VsZWN0ZWRUb2tlbklkLFxuICAgICAgICAgICAgeklkLFxuICAgICAgICAgICAgcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIDAuNSxcbiAgICAgICAgICAgIHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjVcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHpvbmVFbC5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgICAgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiB0aGlzLnNlbGVjdGVkVG9rZW5JZCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCByZWN0ID0gem9uZUVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgICAgIHRoaXMuYXR0ZW1wdFBsYWNlVG9rZW4oXG4gICAgICAgICAgICB0aGlzLnNlbGVjdGVkVG9rZW5JZCxcbiAgICAgICAgICAgIHpJZCxcbiAgICAgICAgICAgIHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjUsXG4gICAgICAgICAgICByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41XG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgZXZlbnRzIGZvciBzbW9vdGggZHJhZy1hbmQtZHJvcFxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHRoaXMuaGFuZGxlUG9pbnRlclVwKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsICgpID0+IHRoaXMuY2FuY2VsRHJhZygpKTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy5zdGFydE5ld1Nlc3Npb24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5zdGF0ZS5waGFzZSA9PT0gJ3JhdGlmaWVkJyAmJiBlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVVpQ2xpY2soKTtcbiAgICAgICAgdGhpcy5hZHZhbmNlQWZ0ZXJSYXRpZmljYXRpb24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5zdGF0ZS5waGFzZSA9PT0gJ3NvcnRpbmcnKSB7XG4gICAgICAgIGlmIChcbiAgICAgICAgICBlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8XG4gICAgICAgICAgZS5rZXkgPT09ICdBcnJvd0Rvd24nIHx8XG4gICAgICAgICAgZS5rZXkgPT09ICdkJyB8fFxuICAgICAgICAgIGUua2V5ID09PSAnRCcgfHxcbiAgICAgICAgICBlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHxcbiAgICAgICAgICBlLmtleSA9PT0gJ0Fycm93VXAnIHx8XG4gICAgICAgICAgZS5rZXkgPT09ICdhJyB8fFxuICAgICAgICAgIGUua2V5ID09PSAnQSdcbiAgICAgICAgKSB7XG4gICAgICAgICAgaWYgKHRoaXMucmVtYWluaW5nVG9rZW5zLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBkaXIgPVxuICAgICAgICAgICAgZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0EnXG4gICAgICAgICAgICAgID8gLTFcbiAgICAgICAgICAgICAgOiAxO1xuICAgICAgICAgIGNvbnN0IGN1cklkeCA9IHRoaXMucmVtYWluaW5nVG9rZW5zLmZpbmRJbmRleCgodCkgPT4gdC5pZCA9PT0gdGhpcy5zZWxlY3RlZFRva2VuSWQpO1xuICAgICAgICAgIGNvbnN0IG5leHRJZHggPVxuICAgICAgICAgICAgY3VySWR4ID09PSAtMVxuICAgICAgICAgICAgICA/IDBcbiAgICAgICAgICAgICAgOiAoY3VySWR4ICsgZGlyICsgdGhpcy5yZW1haW5pbmdUb2tlbnMubGVuZ3RoKSAlIHRoaXMucmVtYWluaW5nVG9rZW5zLmxlbmd0aDtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkVG9rZW5JZCA9IHRoaXMucmVtYWluaW5nVG9rZW5zW25leHRJZHhdLmlkO1xuICAgICAgICAgIHRoaXMuc3RhdGUucGxheWVyLnNlbGVjdGVkVG9rZW5JZCA9IHRoaXMuc2VsZWN0ZWRUb2tlbklkO1xuICAgICAgICAgIHRoaXMucmVuZGVyVG9rZW5UcmF5KCk7XG4gICAgICAgICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgICAgICAgICdUb2tlbiBzZWxlY3RlZCEgQ2xpY2sgQXV0aG9yIEEgT25seSwgU2hhcmVkIEdyb3VuZCwgb3IgQXV0aG9yIEIgT25seSAob3IgcHJlc3MgMSwgMiwgb3IgMykuJyxcbiAgICAgICAgICAgICduZXV0cmFsJ1xuICAgICAgICAgICk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChlLmtleSA9PT0gJzEnIHx8IGUua2V5ID09PSAnMicgfHwgZS5rZXkgPT09ICczJykge1xuICAgICAgICAgIGNvbnN0IHRva2VuSWQgPSB0aGlzLnNlbGVjdGVkVG9rZW5JZCA/PyB0aGlzLnJlbWFpbmluZ1Rva2Vuc1swXT8uaWQgPz8gbnVsbDtcbiAgICAgICAgICBpZiAoIXRva2VuSWQpIHJldHVybjtcbiAgICAgICAgICBjb25zdCB6b25lTWFwOiBSZWNvcmQ8c3RyaW5nLCBEcm9wWm9uZUlkPiA9IHtcbiAgICAgICAgICAgICcxJzogJ2F1dGhvckEnLFxuICAgICAgICAgICAgJzInOiAnc2hhcmVkJyxcbiAgICAgICAgICAgICczJzogJ2F1dGhvckInXG4gICAgICAgICAgfTtcbiAgICAgICAgICBjb25zdCB6b25lSWQgPSB6b25lTWFwW2Uua2V5XTtcbiAgICAgICAgICBjb25zdCB6b25lRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgem9uZS0ke3pvbmVJZH1gKTtcbiAgICAgICAgICBjb25zdCByZWN0ID0gem9uZUVsPy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgICB0aGlzLmF0dGVtcHRQbGFjZVRva2VuKFxuICAgICAgICAgICAgdG9rZW5JZCxcbiAgICAgICAgICAgIHpvbmVJZCxcbiAgICAgICAgICAgIHJlY3QgPyByZWN0LmxlZnQgKyByZWN0LndpZHRoICogMC41IDogd2luZG93LmlubmVyV2lkdGggKiAwLjUsXG4gICAgICAgICAgICByZWN0ID8gcmVjdC50b3AgKyByZWN0LmhlaWdodCAqIDAuNSA6IHdpbmRvdy5pbm5lckhlaWdodCAqIDAuNVxuICAgICAgICAgICk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICAgIHRoaXMuYnRuTXV0ZUVsLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ1NvdW5kIE9uJztcbiAgICB0aGlzLmJ0bk11dGVFbC5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydE5ld1Nlc3Npb24oKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGF0ZS5zY29yZSA9IDA7XG4gICAgdGhpcy5zdGF0ZS5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdGUubGl2ZXMgPSAzO1xuICAgIHRoaXMuc3RhdGUudG90YWxNaXN0YWtlcyA9IDA7XG4gICAgdGhpcy5zdGF0ZS5yYXRpZmllZENvdW50ID0gMDtcbiAgICB0aGlzLnNlc3Npb25Db3JyZWN0ID0gMDtcbiAgICB0aGlzLnNlc3Npb25NaXN0YWtlcyA9IDA7XG4gICAgdGhpcy5zZXNzaW9uUmF0aWZpZWQuY2xlYXIoKTtcblxuICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yYXRpZnlPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy53b3Jrc3BhY2VFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMubG9hZFRvcGljKDApO1xuICB9XG5cbiAgcHVibGljIGxvYWRUb3BpYyhpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKERFQkFURV9UT1BJQ1MubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICBjb25zdCB0b3BpYyA9IERFQkFURV9UT1BJQ1NbY2xhbXBlZF07XG5cbiAgICB0aGlzLnN0YXRlLnRvcGljSW5kZXggPSBjbGFtcGVkO1xuICAgIHRoaXMuc3RhdGUudG9waWNJZCA9IHRvcGljLmlkO1xuICAgIHRoaXMuc3RhdGUucGhhc2UgPSAnc29ydGluZyc7XG4gICAgdGhpcy5zdGF0ZS5wbGFjZWRDb3VudCA9IDA7XG4gICAgdGhpcy5zdGF0ZS50b3RhbFRva2VucyA9IHRvcGljLnRva2Vucy5sZW5ndGg7XG4gICAgdGhpcy5zdGF0ZS5taXN0YWtlc0luUm91bmQgPSAwO1xuICAgIHRoaXMuc3RhdFNvbHZlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2VsZWN0ZWRUb2tlbklkID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5zZWxlY3RlZFRva2VuSWQgPSBudWxsO1xuXG4gICAgdGhpcy5wbGFjZWRCeVpvbmUgPSB7IGF1dGhvckE6IFtdLCBzaGFyZWQ6IFtdLCBhdXRob3JCOiBbXSB9O1xuICAgIHRoaXMucmVtYWluaW5nVG9rZW5zID0gdGhpcy5kZXRlcm1pbmlzdGljT3JkZXJUb2tlbnModG9waWMudG9rZW5zKTtcblxuICAgIHRoaXMub3BlZEFFbC5jbGFzc0xpc3QucmVtb3ZlKCdzdGF0LXBoYXNlLWFjdGl2ZScpO1xuICAgIHRoaXMub3BlZEJFbC5jbGFzc0xpc3QucmVtb3ZlKCdzdGF0LXBoYXNlLWFjdGl2ZScpO1xuICAgIHRoaXMucmF0aWZ5T3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgdGhpcy5yZW5kZXJUb3BpY1Bhc3NhZ2VzKHRvcGljKTtcbiAgICB0aGlzLnJlbmRlclZlbm5ab25lcyh0b3BpYyk7XG4gICAgdGhpcy5yZW5kZXJUb2tlblRyYXkoKTtcbiAgICB0aGlzLnNldFBoYXNlVWkoJ3NvcnRpbmcnKTtcbiAgICB0aGlzLnNldEZlZWRiYWNrKFxuICAgICAgJ0RyYWcgZWFjaCBzdGF0ZW1lbnQgdG9rZW4gaW50byBBdXRob3IgQSBPbmx5LCBTaGFyZWQgR3JvdW5kLCBvciBBdXRob3IgQiBPbmx5IFx1MjAxNCBvciBjbGljayBhIHRva2VuIGFuZCBjbGljayBhIHpvbmUuJyxcbiAgICAgICduZXV0cmFsJ1xuICAgICk7XG4gICAgdGhpcy5yZW5kZXJTdW1taXRUYWJzKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGV0ZXJtaW5pc3RpY09yZGVyVG9rZW5zKHRva2VuczogU3RhdGVtZW50VG9rZW5bXSk6IFN0YXRlbWVudFRva2VuW10ge1xuICAgIC8vIEludGVybGVhdmUgdG9rZW5zIG5lYXRseSBzbyB6b25lcyBhcmVuJ3QgZ3JvdXBlZCB0cml2aWFsbHlcbiAgICBjb25zdCBvcmRlciA9IFswLCAxLCAyLCAzLCA0LCA1XTtcbiAgICByZXR1cm4gb3JkZXIubWFwKChpKSA9PiB0b2tlbnNbaV0pLmZpbHRlcigodCk6IHQgaXMgU3RhdGVtZW50VG9rZW4gPT4gQm9vbGVhbih0KSk7XG4gIH1cblxuICBwcml2YXRlIGdldEN1cnJlbnRUb3BpYygpOiBEZWJhdGVUb3BpYyB7XG4gICAgcmV0dXJuIERFQkFURV9UT1BJQ1NbdGhpcy5zdGF0ZS50b3BpY0luZGV4XTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3VtbWl0VGFicygpOiB2b2lkIHtcbiAgICB0aGlzLnN1bW1pdFRhYnNFbC5pbm5lckhUTUwgPSAnJztcbiAgICBERUJBVEVfVE9QSUNTLmZvckVhY2goKHRvcGljLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc3VtbWl0LXRhYic7XG4gICAgICBjb25zdCBpc1JhdGlmaWVkID1cbiAgICAgICAgdGhpcy5zZXNzaW9uUmF0aWZpZWQuaGFzKHRvcGljLmlkKSB8fCB0aGlzLnByb2dyZXNzLnJhdGlmaWVkVG9waWNJZHMuaW5jbHVkZXModG9waWMuaWQpO1xuICAgICAgY29uc3QgaXNVbmxvY2tlZCA9IGlkeCA9PT0gMCB8fCBpZHggPD0gdGhpcy5zZXNzaW9uUmF0aWZpZWQuc2l6ZSB8fCBpc1JhdGlmaWVkO1xuICAgICAgaWYgKGlkeCA9PT0gdGhpcy5zdGF0ZS50b3BpY0luZGV4ICYmIHRoaXMuc3RhdGUuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgfVxuICAgICAgaWYgKGlzUmF0aWZpZWQpIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3JhdGlmaWVkJyk7XG4gICAgICB9XG4gICAgICBidG4uZGlzYWJsZWQgPSAhaXNVbmxvY2tlZDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGlzUmF0aWZpZWQgPyBgJHt0b3BpYy5zdW1taXROdW1iZXJ9IFx1MjcxM2AgOiB0b3BpYy5zdW1taXROdW1iZXI7XG4gICAgICBidG4udGl0bGUgPSB0b3BpYy50aXRsZTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKCFpc1VubG9ja2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VWlDbGljaygpO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICAgIHRoaXMudGl0bGVPdmVybGF5RWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgICAgdGhpcy5zdW1tYXJ5T3ZlcmxheUVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMud29ya3NwYWNlRWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5sb2FkVG9waWMoaWR4KTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5zdW1taXRUYWJzRWwuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVG9waWNQYXNzYWdlcyh0b3BpYzogRGViYXRlVG9waWMpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFRvcGljVGl0bGVFbC50ZXh0Q29udGVudCA9IHRvcGljLnRpdGxlO1xuICAgIHRoaXMub3BlZEFFbC5pbm5lckhUTUwgPSB0aGlzLmJ1aWxkT3BlZEh0bWwodG9waWMuYXV0aG9yQSk7XG4gICAgdGhpcy5vcGVkQkVsLmlubmVySFRNTCA9IHRoaXMuYnVpbGRPcGVkSHRtbCh0b3BpYy5hdXRob3JCKTtcblxuICAgIGNvbnN0IHN1cm5hbWVBID0gdG9waWMuYXV0aG9yQS5uYW1lLnNwbGl0KCcgJykuc2xpY2UoLTEpWzBdO1xuICAgIGNvbnN0IHN1cm5hbWVCID0gdG9waWMuYXV0aG9yQi5uYW1lLnNwbGl0KCcgJykuc2xpY2UoLTEpWzBdO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd6b25lLXRpdGxlLWEnKSEudGV4dENvbnRlbnQgPSBgQXV0aG9yIEEgT25seSAoJHtzdXJuYW1lQX0pYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnem9uZS1zdWItYScpIS50ZXh0Q29udGVudCA9IHRvcGljLmF1dGhvckEuc3RhbmNlVGFnO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd6b25lLXRpdGxlLWInKSEudGV4dENvbnRlbnQgPSBgQXV0aG9yIEIgT25seSAoJHtzdXJuYW1lQn0pYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnem9uZS1zdWItYicpIS50ZXh0Q29udGVudCA9IHRvcGljLmF1dGhvckIuc3RhbmNlVGFnO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZE9wZWRIdG1sKGF1dGhvcjogQXV0aG9yUGFzc2FnZSk6IHN0cmluZyB7XG4gICAgY29uc3QgcGFyYWdyYXBoc0h0bWwgPSBhdXRob3IucGFyYWdyYXBoc1xuICAgICAgLm1hcCgocCkgPT4ge1xuICAgICAgICBjb25zdCBlc2NhcGVkU3RhdCA9IGF1dGhvci5oaWdobGlnaHRlZFN0YXQ7XG4gICAgICAgIGlmIChlc2NhcGVkU3RhdCAmJiBwLmluY2x1ZGVzKGVzY2FwZWRTdGF0KSkge1xuICAgICAgICAgIGNvbnN0IHBhcnRzID0gcC5zcGxpdChlc2NhcGVkU3RhdCk7XG4gICAgICAgICAgcmV0dXJuIGA8cD4ke3RoaXMuZXNjYXBlSHRtbChwYXJ0c1swXSl9PG1hcmsgY2xhc3M9XCJzdGF0LW1hcmtcIj4ke3RoaXMuZXNjYXBlSHRtbChcbiAgICAgICAgICAgIGVzY2FwZWRTdGF0XG4gICAgICAgICAgKX08L21hcms+JHt0aGlzLmVzY2FwZUh0bWwocGFydHMuc2xpY2UoMSkuam9pbihlc2NhcGVkU3RhdCkpfTwvcD5gO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBgPHA+JHt0aGlzLmVzY2FwZUh0bWwocCl9PC9wPmA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJvcGVkLWhlYWRlclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwib3BlZC1tYXN0aGVhZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvcGVkLXB1YlwiPiR7dGhpcy5lc2NhcGVIdG1sKGF1dGhvci5wdWJsaWNhdGlvbil9PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwib3BlZC1oZWFkbGluZVwiPlx1MjAxQyR7dGhpcy5lc2NhcGVIdG1sKGF1dGhvci5oZWFkbGluZSl9XHUyMDFEPC9oMj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJvcGVkLW1ldGFcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib3BlZC1hdXRob3ItbmFtZVwiPiR7dGhpcy5lc2NhcGVIdG1sKGF1dGhvci5uYW1lKX08L2Rpdj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInN0YW5jZS1iYWRnZVwiPiR7dGhpcy5lc2NhcGVIdG1sKGF1dGhvci5zdGFuY2VUYWcpfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJvcGVkLWJvZHlcIj5cbiAgICAgICAgJHtwYXJhZ3JhcGhzSHRtbH1cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZlbm5ab25lcyh0b3BpYzogRGViYXRlVG9waWMpOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudHM6IFJlY29yZDxEcm9wWm9uZUlkLCBudW1iZXI+ID0ge1xuICAgICAgYXV0aG9yQTogdG9waWMudG9rZW5zLmZpbHRlcigodCkgPT4gdC5jb3JyZWN0Wm9uZSA9PT0gJ2F1dGhvckEnKS5sZW5ndGgsXG4gICAgICBzaGFyZWQ6IHRvcGljLnRva2Vucy5maWx0ZXIoKHQpID0+IHQuY29ycmVjdFpvbmUgPT09ICdzaGFyZWQnKS5sZW5ndGgsXG4gICAgICBhdXRob3JCOiB0b3BpYy50b2tlbnMuZmlsdGVyKCh0KSA9PiB0LmNvcnJlY3Rab25lID09PSAnYXV0aG9yQicpLmxlbmd0aFxuICAgIH07XG5cbiAgICBjb25zdCBjb3VudElkczogUmVjb3JkPERyb3Bab25lSWQsIHN0cmluZz4gPSB7XG4gICAgICBhdXRob3JBOiAnem9uZS1jb3VudC1hJyxcbiAgICAgIHNoYXJlZDogJ3pvbmUtY291bnQtc2hhcmVkJyxcbiAgICAgIGF1dGhvckI6ICd6b25lLWNvdW50LWInXG4gICAgfTtcblxuICAgIGNvbnN0IHBsYWNlaG9sZGVyczogUmVjb3JkPERyb3Bab25lSWQsIHN0cmluZz4gPSB7XG4gICAgICBhdXRob3JBOiAnUGxhY2UgQXV0aG9yIEEgdW5pcXVlIGNsYWltcyBoZXJlJyxcbiAgICAgIHNoYXJlZDogJ1BsYWNlIHBvaW50cyBib3RoIGF1dGhvcnMgYWdyZWUgb24nLFxuICAgICAgYXV0aG9yQjogJ1BsYWNlIEF1dGhvciBCIHVuaXF1ZSBjbGFpbXMgaGVyZSdcbiAgICB9O1xuXG4gICAgKFsnYXV0aG9yQScsICdzaGFyZWQnLCAnYXV0aG9yQiddIGFzIERyb3Bab25lSWRbXSkuZm9yRWFjaCgoeklkKSA9PiB7XG4gICAgICBjb25zdCBwbGFjZWQgPSB0aGlzLnBsYWNlZEJ5Wm9uZVt6SWRdO1xuICAgICAgY29uc3QgY291bnRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGNvdW50SWRzW3pJZF0pITtcbiAgICAgIGNvdW50RWwudGV4dENvbnRlbnQgPSBgJHtwbGFjZWQubGVuZ3RofS8ke2NvdW50c1t6SWRdfWA7XG5cbiAgICAgIGNvbnN0IHNsb3RzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgc2xvdHMtJHt6SWR9YCkhO1xuICAgICAgc2xvdHNFbC5pbm5lckhUTUwgPSAnJztcblxuICAgICAgaWYgKHBsYWNlZC5sZW5ndGggPT09IDApIHtcbiAgICAgICAgY29uc3QgcGggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgcGguY2xhc3NOYW1lID0gJ3pvbmUtcGxhY2Vob2xkZXInO1xuICAgICAgICBwaC50ZXh0Q29udGVudCA9IHBsYWNlaG9sZGVyc1t6SWRdO1xuICAgICAgICBzbG90c0VsLmFwcGVuZENoaWxkKHBoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGZvciAoY29uc3QgdG9rIG9mIHBsYWNlZCkge1xuICAgICAgICAgIGNvbnN0IGl0ZW0gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgICAgICBpdGVtLmNsYXNzTmFtZSA9ICdwbGFjZWQtdG9rZW4nO1xuICAgICAgICAgIGl0ZW0uaW5uZXJIVE1MID0gYDxzcGFuPiR7dGhpcy5lc2NhcGVIdG1sKHRvay50ZXh0KX08L3NwYW4+PHNwYW4gY2xhc3M9XCJzdGFtcC1iYWRnZVwiPlx1MjcxMyBWZXJpZmllZDwvc3Bhbj5gO1xuICAgICAgICAgIHNsb3RzRWwuYXBwZW5kQ2hpbGQoaXRlbSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVG9rZW5UcmF5KCk6IHZvaWQge1xuICAgIHRoaXMudG9rZW5UcmF5RWwuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3Qgem9uZXMgPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCcuZHJvcC16b25lJyk7XG4gICAgem9uZXMuZm9yRWFjaCgoeikgPT4gei5jbGFzc0xpc3QudG9nZ2xlKCd0YXJnZXQtcmVhZHknLCBCb29sZWFuKHRoaXMuc2VsZWN0ZWRUb2tlbklkKSkpO1xuXG4gICAgZm9yIChjb25zdCB0b2sgb2YgdGhpcy5yZW1haW5pbmdUb2tlbnMpIHtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gJ3N0YXRlbWVudC10b2tlbic7XG4gICAgICBjYXJkLmRhdGFzZXQudG9rZW5JZCA9IHRvay5pZDtcbiAgICAgIGNhcmQuc2V0QXR0cmlidXRlKCdyb2xlJywgJ2J1dHRvbicpO1xuICAgICAgY2FyZC5zZXRBdHRyaWJ1dGUoJ3RhYmluZGV4JywgJzAnKTtcbiAgICAgIGlmICh0aGlzLnNlbGVjdGVkVG9rZW5JZCA9PT0gdG9rLmlkKSB7XG4gICAgICAgIGNhcmQuY2xhc3NMaXN0LmFkZCgnc2VsZWN0ZWQnKTtcbiAgICAgIH1cblxuICAgICAgY2FyZC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0b2tlbi10ZXh0XCI+JHt0aGlzLmVzY2FwZUh0bWwodG9rLnRleHQpfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidG9rZW4tZm9vdGVyXCI+XG4gICAgICAgICAgPHNwYW4+JHt0aGlzLmVzY2FwZUh0bWwodG9rLmV2aWRlbmNlVGFnKX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0b2tlbi1ncmlwXCI+XHUyMkVFXHUyMkVFIERSQUc8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB0aGlzLmhhbmRsZVRva2VuUG9pbnRlckRvd24oZSwgdG9rLCBjYXJkKSk7XG4gICAgICBjYXJkLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNlbGVjdFRva2VuKHRvay5pZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnRva2VuVHJheUVsLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0VG9rZW4odG9rZW5JZDogc3RyaW5nIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuc2VsZWN0ZWRUb2tlbklkID0gdGhpcy5zZWxlY3RlZFRva2VuSWQgPT09IHRva2VuSWQgPyBudWxsIDogdG9rZW5JZDtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5zZWxlY3RlZFRva2VuSWQgPSB0aGlzLnNlbGVjdGVkVG9rZW5JZDtcbiAgICB0aGlzLnJlbmRlclRva2VuVHJheSgpO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkVG9rZW5JZCkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5UGlja3VwKCk7XG4gICAgICB0aGlzLnNldEZlZWRiYWNrKFxuICAgICAgICAnVG9rZW4gc2VsZWN0ZWQhIENsaWNrIEF1dGhvciBBIE9ubHksIFNoYXJlZCBHcm91bmQsIG9yIEF1dGhvciBCIE9ubHkgKG9yIHByZXNzIDEsIDIsIG9yIDMpLicsXG4gICAgICAgICduZXV0cmFsJ1xuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVRva2VuUG9pbnRlckRvd24oXG4gICAgZTogUG9pbnRlckV2ZW50LFxuICAgIHRva2VuOiBTdGF0ZW1lbnRUb2tlbixcbiAgICBjYXJkRWw6IEhUTUxFbGVtZW50XG4gICk6IHZvaWQge1xuICAgIGlmIChlLmJ1dHRvbiAhPT0gMCAmJiBlLnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc3RhdGUucGhhc2UgIT09ICdzb3J0aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIHRoaXMuYWN0aXZlRHJhZyA9IHtcbiAgICAgIHRva2VuSWQ6IHRva2VuLmlkLFxuICAgICAgcG9pbnRlcklkOiBlLnBvaW50ZXJJZCxcbiAgICAgIHN0YXJ0WDogZS5jbGllbnRYLFxuICAgICAgc3RhcnRZOiBlLmNsaWVudFksXG4gICAgICBtb3ZlZDogZmFsc2UsXG4gICAgICBzb3VyY2VFbDogY2FyZEVsLFxuICAgICAgZ2hvc3RFbDogbnVsbCxcbiAgICAgIGhvdmVyZWRab25lOiBudWxsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgY29uc3QgZHJhZyA9IHRoaXMuYWN0aXZlRHJhZztcbiAgICBpZiAoIWRyYWcgfHwgZS5wb2ludGVySWQgIT09IGRyYWcucG9pbnRlcklkKSByZXR1cm47XG5cbiAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIGRyYWcuc3RhcnRYO1xuICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gZHJhZy5zdGFydFk7XG5cbiAgICBpZiAoIWRyYWcubW92ZWQgJiYgTWF0aC5oeXBvdChkeCwgZHkpID4gNykge1xuICAgICAgZHJhZy5tb3ZlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlQaWNrdXAoKTtcbiAgICAgIGRyYWcuc291cmNlRWwuY2xhc3NMaXN0LmFkZCgnZHJhZ2dpbmctc291cmNlJyk7XG5cbiAgICAgIGNvbnN0IGdob3N0ID0gZHJhZy5zb3VyY2VFbC5jbG9uZU5vZGUodHJ1ZSkgYXMgSFRNTEVsZW1lbnQ7XG4gICAgICBnaG9zdC5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnZ2luZy1zb3VyY2UnLCAnc2VsZWN0ZWQnKTtcbiAgICAgIGdob3N0LmNsYXNzTGlzdC5hZGQoJ2RyYWctZ2hvc3QnKTtcbiAgICAgIGdob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFh9cHhgO1xuICAgICAgZ2hvc3Quc3R5bGUudG9wID0gYCR7ZS5jbGllbnRZfXB4YDtcbiAgICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQoZ2hvc3QpO1xuICAgICAgZHJhZy5naG9zdEVsID0gZ2hvc3Q7XG4gICAgfVxuXG4gICAgaWYgKGRyYWcubW92ZWQgJiYgZHJhZy5naG9zdEVsKSB7XG4gICAgICBkcmFnLmdob3N0RWwuc3R5bGUubGVmdCA9IGAke2UuY2xpZW50WH1weGA7XG4gICAgICBkcmFnLmdob3N0RWwuc3R5bGUudG9wID0gYCR7ZS5jbGllbnRZfXB4YDtcblxuICAgICAgY29uc3Qgem9uZUlkID0gdGhpcy5maW5kRHJvcFpvbmVBdChlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBpZiAoem9uZUlkICE9PSBkcmFnLmhvdmVyZWRab25lKSB7XG4gICAgICAgIGRyYWcuaG92ZXJlZFpvbmUgPSB6b25lSWQ7XG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0SG92ZXJlZFpvbmUoem9uZUlkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJVcChlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCBkcmFnID0gdGhpcy5hY3RpdmVEcmFnO1xuICAgIGlmICghZHJhZyB8fCBlLnBvaW50ZXJJZCAhPT0gZHJhZy5wb2ludGVySWQpIHJldHVybjtcblxuICAgIGNvbnN0IHdhc0RyYWcgPSBkcmFnLm1vdmVkO1xuICAgIGNvbnN0IHRva2VuSWQgPSBkcmFnLnRva2VuSWQ7XG4gICAgY29uc3QgZHJvcFpvbmUgPSB3YXNEcmFnID8gdGhpcy5maW5kRHJvcFpvbmVBdChlLmNsaWVudFgsIGUuY2xpZW50WSkgOiBudWxsO1xuXG4gICAgdGhpcy5jbGVhbnVwRHJhZ1Zpc3VhbHMoKTtcbiAgICB0aGlzLmFjdGl2ZURyYWcgPSBudWxsO1xuXG4gICAgaWYgKCF3YXNEcmFnKSB7XG4gICAgICB0aGlzLnNlbGVjdFRva2VuKHRva2VuSWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChkcm9wWm9uZSkge1xuICAgICAgdGhpcy5hdHRlbXB0UGxhY2VUb2tlbih0b2tlbklkLCBkcm9wWm9uZSwgZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2FuY2VsRHJhZygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlRHJhZykgcmV0dXJuO1xuICAgIHRoaXMuY2xlYW51cERyYWdWaXN1YWxzKCk7XG4gICAgdGhpcy5hY3RpdmVEcmFnID0gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYW51cERyYWdWaXN1YWxzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVEcmFnKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVEcmFnLnNvdXJjZUVsLmNsYXNzTGlzdC5yZW1vdmUoJ2RyYWdnaW5nLXNvdXJjZScpO1xuICAgIGlmICh0aGlzLmFjdGl2ZURyYWcuZ2hvc3RFbCkge1xuICAgICAgdGhpcy5hY3RpdmVEcmFnLmdob3N0RWwucmVtb3ZlKCk7XG4gICAgfVxuICAgIHRoaXMuaGlnaGxpZ2h0SG92ZXJlZFpvbmUobnVsbCk7XG4gIH1cblxuICBwcml2YXRlIGZpbmREcm9wWm9uZUF0KHg6IG51bWJlciwgeTogbnVtYmVyKTogRHJvcFpvbmVJZCB8IG51bGwge1xuICAgIGNvbnN0IHpvbmVzOiBEcm9wWm9uZUlkW10gPSBbJ2F1dGhvckEnLCAnc2hhcmVkJywgJ2F1dGhvckInXTtcbiAgICBmb3IgKGNvbnN0IHpJZCBvZiB6b25lcykge1xuICAgICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgem9uZS0ke3pJZH1gKTtcbiAgICAgIGlmICghZWwpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgciA9IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKHggPj0gci5sZWZ0ICYmIHggPD0gci5yaWdodCAmJiB5ID49IHIudG9wICYmIHkgPD0gci5ib3R0b20pIHtcbiAgICAgICAgcmV0dXJuIHpJZDtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIGhpZ2hsaWdodEhvdmVyZWRab25lKHpvbmVJZDogRHJvcFpvbmVJZCB8IG51bGwpOiB2b2lkIHtcbiAgICAoWydhdXRob3JBJywgJ3NoYXJlZCcsICdhdXRob3JCJ10gYXMgRHJvcFpvbmVJZFtdKS5mb3JFYWNoKCh6SWQpID0+IHtcbiAgICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYHpvbmUtJHt6SWR9YCk7XG4gICAgICBlbD8uY2xhc3NMaXN0LnRvZ2dsZSgnZHJhZy1vdmVyJywgeklkID09PSB6b25lSWQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhdHRlbXB0UGxhY2VUb2tlbihcbiAgICB0b2tlbklkOiBzdHJpbmcsXG4gICAgem9uZUlkOiBEcm9wWm9uZUlkLFxuICAgIGZ4WDogbnVtYmVyLFxuICAgIGZ4WTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMucmVtYWluaW5nVG9rZW5zLmZpbmRJbmRleCgodCkgPT4gdC5pZCA9PT0gdG9rZW5JZCk7XG4gICAgaWYgKGlkeCA9PT0gLTEpIHJldHVybjtcbiAgICBjb25zdCB0b2tlbiA9IHRoaXMucmVtYWluaW5nVG9rZW5zW2lkeF07XG4gICAgY29uc3Qgem9uZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYHpvbmUtJHt6b25lSWR9YCkhO1xuXG4gICAgaWYgKHRva2VuLmNvcnJlY3Rab25lID09PSB6b25lSWQpIHtcbiAgICAgIC8vIENvcnJlY3QgbWF0Y2ghXG4gICAgICB0aGlzLnJlbWFpbmluZ1Rva2Vucy5zcGxpY2UoaWR4LCAxKTtcbiAgICAgIHRoaXMucGxhY2VkQnlab25lW3pvbmVJZF0ucHVzaCh0b2tlbik7XG4gICAgICB0aGlzLnNlbGVjdGVkVG9rZW5JZCA9IG51bGw7XG4gICAgICB0aGlzLnN0YXRlLnBsYXllci5zZWxlY3RlZFRva2VuSWQgPSBudWxsO1xuXG4gICAgICB0aGlzLnN0YXRlLnBsYWNlZENvdW50ICs9IDE7XG4gICAgICB0aGlzLnN0YXRlLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5zZXNzaW9uQ29ycmVjdCArPSAxO1xuICAgICAgY29uc3QgYm9udXMgPSAxMDAgKyBNYXRoLm1pbih0aGlzLnN0YXRlLnN0cmVhayAtIDEsIDUpICogMjA7XG4gICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IGJvbnVzO1xuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlEZXNrU3RhbXAoKTtcbiAgICAgIHRoaXMuZGVza0Z4LmVtaXRTdGFtcEJ1cnN0KGZ4WCwgZnhZLCAnIzFlOGE1MicpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG5cbiAgICAgIHpvbmVFbC5jbGFzc0xpc3QucmVtb3ZlKCd6b25lLWZsYXNoLW9rJyk7XG4gICAgICB2b2lkIHpvbmVFbC5vZmZzZXRXaWR0aDtcbiAgICAgIHpvbmVFbC5jbGFzc0xpc3QuYWRkKCd6b25lLWZsYXNoLW9rJyk7XG5cbiAgICAgIHRoaXMucmVuZGVyVmVublpvbmVzKHRoaXMuZ2V0Q3VycmVudFRvcGljKCkpO1xuICAgICAgdGhpcy5yZW5kZXJUb2tlblRyYXkoKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICAgIGlmICh0aGlzLnJlbWFpbmluZ1Rva2Vucy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgICAgICAnQWxsIHN0YXRlbWVudCB0b2tlbnMgdmVyaWZpZWQhIE5vdyBhbmFseXplIHRoZSBTaGFyZWQgU3RhdGlzdGljIGJlbG93LicsXG4gICAgICAgICAgJ3N1Y2Nlc3MnXG4gICAgICAgICk7XG4gICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnN0YXRlLnBoYXNlID09PSAnc29ydGluZycpIHtcbiAgICAgICAgICAgIHRoaXMuZW50ZXJTdGF0aXN0aWNQaGFzZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSwgNDIwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICAgICAgYFN0YW1wZWQhICske2JvbnVzfSBwdHMgKCR7dGhpcy5zdGF0ZS5wbGFjZWRDb3VudH0vJHt0aGlzLnN0YXRlLnRvdGFsVG9rZW5zfSBjbGFpbXMgc29ydGVkKS5gLFxuICAgICAgICAgICdzdWNjZXNzJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBNaXNtYXRjaCBcdTIwMTQgZ2VudGxlIGJvdW5jZSBiYWNrICsgYnJpZWYgaGludFxuICAgICAgdGhpcy5zdGF0ZS5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy5zdGF0ZS5taXN0YWtlc0luUm91bmQgKz0gMTtcbiAgICAgIHRoaXMuc3RhdGUudG90YWxNaXN0YWtlcyArPSAxO1xuICAgICAgdGhpcy5zZXNzaW9uTWlzdGFrZXMgKz0gMTtcblxuICAgICAgdGhpcy5hdWRpby5wbGF5TWlzbWF0Y2goKTtcbiAgICAgIHRoaXMuZGVza0Z4LmVtaXRNaXNtYXRjaFB1bHNlKGZ4WCwgZnhZKTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTApO1xuXG4gICAgICB6b25lRWwuY2xhc3NMaXN0LnJlbW92ZSgnem9uZS1mbGFzaC1lcnInKTtcbiAgICAgIHZvaWQgem9uZUVsLm9mZnNldFdpZHRoO1xuICAgICAgem9uZUVsLmNsYXNzTGlzdC5hZGQoJ3pvbmUtZmxhc2gtZXJyJyk7XG5cbiAgICAgIGNvbnN0IGNhcmRFbCA9IHRoaXMudG9rZW5UcmF5RWwucXVlcnlTZWxlY3RvcihgW2RhdGEtdG9rZW4taWQ9XCIke3Rva2VuSWR9XCJdYCk7XG4gICAgICBpZiAoY2FyZEVsKSB7XG4gICAgICAgIGNhcmRFbC5jbGFzc0xpc3QucmVtb3ZlKCdib3VuY2UtYmFjaycpO1xuICAgICAgICB2b2lkIChjYXJkRWwgYXMgSFRNTEVsZW1lbnQpLm9mZnNldFdpZHRoO1xuICAgICAgICBjYXJkRWwuY2xhc3NMaXN0LmFkZCgnYm91bmNlLWJhY2snKTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5zZXRGZWVkYmFjayhgTm90IHF1aXRlIFx1MjAxNCBIaW50OiAke3Rva2VuLmhpbnR9YCwgJ2hpbnQnKTtcbiAgICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXRQaGFzZVVpKHBoYXNlOiBSb3VuZFBoYXNlKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5waGFzZSA9IHBoYXNlO1xuICAgIGNvbnN0IGlzU29ydGluZyA9IHBoYXNlID09PSAnc29ydGluZyc7XG4gICAgdGhpcy52ZW5uU3RhZ2VFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNTb3J0aW5nKTtcbiAgICB0aGlzLmZlZWRiYWNrU3RyaXBFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNTb3J0aW5nKTtcbiAgICB0aGlzLnRva2VuVHJheUVsLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1NvcnRpbmcpO1xuICAgIHRoaXMuc3RhdENoYWxsZW5nZUNhcmRFbC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBwaGFzZSAhPT0gJ3N0YXRpc3RpYycpO1xuICB9XG5cbiAgcHJpdmF0ZSBlbnRlclN0YXRpc3RpY1BoYXNlKCk6IHZvaWQge1xuICAgIGNvbnN0IHRvcGljID0gdGhpcy5nZXRDdXJyZW50VG9waWMoKTtcbiAgICBjb25zdCBjaGFsbGVuZ2UgPSB0b3BpYy5zdGF0aXN0aWNDaGFsbGVuZ2U7XG4gICAgdGhpcy5zZXRQaGFzZVVpKCdzdGF0aXN0aWMnKTtcblxuICAgIHRoaXMub3BlZEFFbC5jbGFzc0xpc3QuYWRkKCdzdGF0LXBoYXNlLWFjdGl2ZScpO1xuICAgIHRoaXMub3BlZEJFbC5jbGFzc0xpc3QuYWRkKCdzdGF0LXBoYXNlLWFjdGl2ZScpO1xuXG4gICAgdGhpcy5zdGF0Q2hhbGxlbmdlQ2FyZEVsLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJhbm5lclwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXQta2lja2VyXCI+UGhhc2UgMiBcdTAwQjcgU2hhcmVkIFN0YXRpc3RpYyBTeW50aGVzaXM8L3NwYW4+XG4gICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1zaXplOjEyLjVweDtjb2xvcjojNWE0YTM5O2ZvbnQtd2VpZ2h0OjcwMDtcIj5Db21wYXJlIHRoZSBnb2xkLWhpZ2hsaWdodGVkIGRhdGEgaW4gYm90aCBvcC1lZHMgYWJvdmU8L3NwYW4+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LXF1b3RlLWJveFwiPiR7dGhpcy5lc2NhcGVIdG1sKGNoYWxsZW5nZS5zdGF0UXVvdGUpfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtcXVlc3Rpb25cIj4ke3RoaXMuZXNjYXBlSHRtbChjaGFsbGVuZ2UucXVlc3Rpb24pfTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtb3B0aW9ucy1ncmlkXCIgaWQ9XCJzdGF0LW9wdGlvbnMtZ3JpZFwiPjwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtZmVlZGJhY2tcIiBpZD1cInN0YXQtZmVlZGJhY2tcIj48L2Rpdj5cbiAgICBgO1xuXG4gICAgY29uc3QgZ3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LW9wdGlvbnMtZ3JpZCcpITtcbiAgICBjb25zdCBmZWVkYmFja0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtZmVlZGJhY2snKSE7XG5cbiAgICBjaGFsbGVuZ2Uub3B0aW9ucy5mb3JFYWNoKChvcHQpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnc3RhdC1vcHRpb24tYnRuJztcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwib3B0LWxldHRlclwiPiR7dGhpcy5lc2NhcGVIdG1sKG9wdC5sYWJlbCl9PC9zcGFuPlxuICAgICAgICA8c3Bhbj4ke3RoaXMuZXNjYXBlSHRtbChvcHQudGV4dCl9PC9zcGFuPlxuICAgICAgYDtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc3RhdFNvbHZlZCkgcmV0dXJuO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICAgICAgaWYgKG9wdC5pc0NvcnJlY3QpIHtcbiAgICAgICAgICB0aGlzLnN0YXRTb2x2ZWQgPSB0cnVlO1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdjb3JyZWN0Jyk7XG4gICAgICAgICAgZmVlZGJhY2tFbC5jbGFzc05hbWUgPSAnc3RhdC1mZWVkYmFjayBvayc7XG4gICAgICAgICAgZmVlZGJhY2tFbC50ZXh0Q29udGVudCA9IG9wdC5mZWVkYmFjaztcblxuICAgICAgICAgIHRoaXMuc2Vzc2lvbkNvcnJlY3QgKz0gMTtcbiAgICAgICAgICB0aGlzLnN0YXRlLnNjb3JlICs9IDI1MDtcbiAgICAgICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuXG4gICAgICAgICAgY29uc3QgcmVjdCA9IGJ0bi5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgICB0aGlzLmRlc2tGeC5lbWl0U3RhbXBCdXJzdChyZWN0LmxlZnQgKyByZWN0LndpZHRoICogMC41LCByZWN0LnRvcCArIHJlY3QuaGVpZ2h0ICogMC41KTtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlEZXNrU3RhbXAoKTtcblxuICAgICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHRoaXMucmF0aWZ5Q3VycmVudFRyZWF0eSgpLCA1MjApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCd3cm9uZycpO1xuICAgICAgICAgIGJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zdGF0ZS5taXN0YWtlc0luUm91bmQgKz0gMTtcbiAgICAgICAgICB0aGlzLnN0YXRlLnRvdGFsTWlzdGFrZXMgKz0gMTtcbiAgICAgICAgICB0aGlzLnNlc3Npb25NaXN0YWtlcyArPSAxO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheU1pc21hdGNoKCk7XG4gICAgICAgICAgZmVlZGJhY2tFbC5jbGFzc05hbWUgPSAnc3RhdC1mZWVkYmFjayc7XG4gICAgICAgICAgZmVlZGJhY2tFbC50ZXh0Q29udGVudCA9IG9wdC5mZWVkYmFjaztcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICBncmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJhdGlmeUN1cnJlbnRUcmVhdHkoKTogdm9pZCB7XG4gICAgY29uc3QgdG9waWMgPSB0aGlzLmdldEN1cnJlbnRUb3BpYygpO1xuICAgIHRoaXMuc3RhdGUucGhhc2UgPSAncmF0aWZpZWQnO1xuICAgIHRoaXMuc2Vzc2lvblJhdGlmaWVkLmFkZCh0b3BpYy5pZCk7XG4gICAgdGhpcy5zdGF0ZS5yYXRpZmllZENvdW50ID0gdGhpcy5zZXNzaW9uUmF0aWZpZWQuc2l6ZTtcbiAgICB0aGlzLnBlcnNpc3ROb3coKTtcbiAgICB0aGlzLnJlbmRlclN1bW1pdFRhYnMoKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5UmF0aWZ5VHJlYXR5KCk7XG4gICAgdGhpcy5kZXNrRnguZW1pdFJhdGlmeUNlbGVicmF0aW9uKHdpbmRvdy5pbm5lcldpZHRoICogMC41LCB3aW5kb3cuaW5uZXJIZWlnaHQgKiAwLjQ0KTtcbiAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMiwgNDAsIDI4XSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmF0aWZ5LXN1bW1pdC1udW0nKSEudGV4dENvbnRlbnQgPSBgJHt0b3BpYy5zdW1taXROdW1iZXJ9IFJBVElGSUVEYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmF0aWZ5LXRyZWF0eS1uYW1lJykhLnRleHRDb250ZW50ID0gdG9waWMudHJlYXR5TmFtZTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmF0aWZ5LXN1bW1hcnktbGluZScpIS50ZXh0Q29udGVudCA9XG4gICAgICBgWW91IG1hcHBlZCBhbGwgJHt0b3BpYy50b2tlbnMubGVuZ3RofSBjbGFpbXMgYW5kIGRlY29kZWQgdGhlIHNoYXJlZCBzdGF0aXN0aWMgYmV0d2VlbiAke3RvcGljLmF1dGhvckEubmFtZX0gYW5kICR7dG9waWMuYXV0aG9yQi5uYW1lfS5gO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyYXRpZnktY2xhdXNlLWJveCcpIS50ZXh0Q29udGVudCA9XG4gICAgICB0b3BpYy5zdGF0aXN0aWNDaGFsbGVuZ2Uuc3ludGhlc2lzVGFrZWF3YXk7XG5cbiAgICBjb25zdCBidG5OZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXN1bW1pdCcpITtcbiAgICBjb25zdCBoYXNNb3JlID0gdGhpcy5zdGF0ZS50b3BpY0luZGV4IDwgREVCQVRFX1RPUElDUy5sZW5ndGggLSAxO1xuICAgIGJ0bk5leHQudGV4dENvbnRlbnQgPSBoYXNNb3JlID8gJ05leHQgU3VtbWl0IFx1MjE5MicgOiAnVmlldyBTdW1taXQgU3VtbWFyeSBcdTIxOTInO1xuXG4gICAgdGhpcy5yYXRpZnlPdmVybGF5RWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VBZnRlclJhdGlmaWNhdGlvbigpOiB2b2lkIHtcbiAgICB0aGlzLnJhdGlmeU92ZXJsYXlFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICBpZiAodGhpcy5zdGF0ZS50b3BpY0luZGV4IDwgREVCQVRFX1RPUElDUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLmxvYWRUb3BpYyh0aGlzLnN0YXRlLnRvcGljSW5kZXggKyAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaG93Q29tcGxldGlvblN1bW1hcnkoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dDb21wbGV0aW9uU3VtbWFyeSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5wZXJzaXN0Tm93KCk7XG5cbiAgICBjb25zdCB0b3RhbEF0dGVtcHRzID0gdGhpcy5zZXNzaW9uQ29ycmVjdCArIHRoaXMuc2Vzc2lvbk1pc3Rha2VzO1xuICAgIGNvbnN0IGFjY3VyYWN5ID1cbiAgICAgIHRvdGFsQXR0ZW1wdHMgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5zZXNzaW9uQ29ycmVjdCAvIHRvdGFsQXR0ZW1wdHMpICogMTAwKSA6IDEwMDtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2NvcmUnKSEudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdGF0ZS5zY29yZSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1hY2N1cmFjeScpIS50ZXh0Q29udGVudCA9IGAke2FjY3VyYWN5fSVgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYmVzdCcpIS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnN0YXRlLmJlc3RTY29yZSk7XG5cbiAgICBjb25zdCBsaXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLXRyZWF0eS1saXN0JykhO1xuICAgIGxpc3RFbC5pbm5lckhUTUwgPSBERUJBVEVfVE9QSUNTLm1hcChcbiAgICAgICh0KSA9PiBgXG4gICAgICA8ZGl2IGNsYXNzPVwidHJlYXR5LWxpc3QtaXRlbVwiPlxuICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3JhdGlmaWVkX3NlYWwucG5nXCIgYWx0PVwiU2VhbFwiIC8+XG4gICAgICAgIDxkaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRyZWF0eS1saXN0LW5hbWVcIj4ke3RoaXMuZXNjYXBlSHRtbCh0LnN1bW1pdE51bWJlcil9OiAke3RoaXMuZXNjYXBlSHRtbCh0LnRyZWF0eU5hbWUpfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmVhdHktbGlzdC1zdWJcIj4ke3RoaXMuZXNjYXBlSHRtbCh0LnN1YnRpdGxlKX08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgXG4gICAgKS5qb2luKCcnKTtcblxuICAgIHRoaXMuc3VtbWFyeU92ZXJsYXlFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRlc2tGeC5lbWl0UmF0aWZ5Q2VsZWJyYXRpb24od2luZG93LmlubmVyV2lkdGggKiAwLjUsIHdpbmRvdy5pbm5lckhlaWdodCAqIDAuMzUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRGZWVkYmFjayh0ZXh0OiBzdHJpbmcsIHRvbmU6ICduZXV0cmFsJyB8ICdoaW50JyB8ICdzdWNjZXNzJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0RWwudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuZmVlZGJhY2tTdHJpcEVsLmNsYXNzTGlzdC50b2dnbGUoJ2lzLWhpbnQnLCB0b25lID09PSAnaGludCcpO1xuICAgIHRoaXMuZmVlZGJhY2tTdHJpcEVsLmNsYXNzTGlzdC50b2dnbGUoJ2lzLXN1Y2Nlc3MnLCB0b25lID09PSAnc3VjY2VzcycpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5odWRQcm9ncmVzc1ZhbEVsLnRleHRDb250ZW50ID0gYCR7dGhpcy5zdGF0ZS5wbGFjZWRDb3VudH0vJHt0aGlzLnN0YXRlLnRvdGFsVG9rZW5zfWA7XG4gICAgdGhpcy5odWRTY29yZVZhbEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RhdGUuc2NvcmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gc3RyXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgICAgLnJlcGxhY2UoL1wiL2csICcmcXVvdDsnKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcCA9IChub3c6IG51bWJlcik6IHZvaWQgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKG5vdyAtIHRoaXMubGFzdFRpbWUpIC8gMTAwMCwgMC4xKTtcbiAgICB0aGlzLmxhc3RUaW1lID0gbm93O1xuXG4gICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5kZXNrRnguc3RlcChkdCk7XG4gICAgICB0aGlzLmRlc2tGeC5yZW5kZXIoKTtcbiAgICB9XG5cbiAgICB0aGlzLnJhZklkID0gd2luZG93LnJlcXVlc3RBbmltYXRpb25GcmFtZSh0aGlzLmxvb3ApO1xuICB9O1xuXG4gIHB1YmxpYyBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgdGhpcy5kZXNrRnguc3RlcChkdCk7XG4gICAgfVxuICAgIHRoaXMuZGVza0Z4LnJlbmRlcigpO1xuICB9XG5cbiAgcHVibGljIHBhdXNlKCk6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyByZXN1bWUoKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmxhc3RUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgc3RhdGU6IHRoaXMuc3RhdGUsXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHRoaXMuc2ltKHNlY29uZHMpLFxuICAgICAgcGF1c2U6ICgpID0+IHRoaXMucGF1c2UoKSxcbiAgICAgIHJlc3VtZTogKCkgPT4gdGhpcy5yZXN1bWUoKSxcbiAgICAgIHNlbGVjdFRvcGljOiAoaW5kZXg6IG51bWJlcikgPT4gdGhpcy5sb2FkVG9waWMoaW5kZXgpXG4gICAgfTtcbiAgfVxufVxuXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignRE9NQ29udGVudExvYWRlZCcsICgpID0+IHtcbiAgbmV3IFN1bW1pdFN5bnRoZXNpc0dhbWUoKTtcbn0pO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7QUE0REEsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEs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
