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

  // ../tmp/pf-build-phaser-shim-sLUNzm/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-sLUNzm/phaser-global-shim.cjs"(exports, module) {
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

  // src/cases.ts
  var CASES = [
    {
      id: "case_01_cafeteria",
      number: 1,
      title: "The Cafeteria Petition",
      tierLabel: "Appellate Tier I",
      claim: "School lunches should include a daily plant-based entr\xE9e option.",
      exhibits: [
        {
          id: "c1_ex_a",
          code: "EX-A",
          source: "Student Letter",
          text: "Last Thanksgiving my grandmother teared up when I cooked her lentil soup, and I felt so proud sharing our family tradition with everyone at the table.",
          category: "anecdote",
          correctNote: "Spotted the emotional appeal! Touching personal stories lack broader factual backing.",
          wrongNote: "This heartwarming family memory appeals to emotion rather than broad data \u2014 file under Weak Anecdote."
        },
        {
          id: "c1_ex_b",
          code: "EX-B",
          source: "District Nutrition Audit",
          text: "A 2024 district pilot across 12 middle schools found that adding a daily plant-based entr\xE9e increased vegetable consumption by 31% and cut food waste by 18%.",
          category: "strong",
          correctNote: "Verified district-wide data directly supports the cafeteria claim.",
          wrongNote: "Look closely: this is measured pilot data from 12 schools directly proving the claim \u2014 file under Strong Evidence."
        },
        {
          id: "c1_ex_c",
          code: "EX-C",
          source: "Transit Notice",
          text: "The district\u2019s afternoon bus routes were adjusted by ten minutes this semester to reduce traffic near Oak Street.",
          category: "distractor",
          correctNote: "Good eye \u2014 bus schedules have nothing to do with cafeteria entr\xE9es.",
          wrongNote: "Bus route timing doesn\u2019t relate to school lunch menus at all \u2014 file under Off-Topic Distractor."
        },
        {
          id: "c1_ex_d",
          code: "EX-D",
          source: "Hallway Interview",
          text: "My best friend tried a veggie wrap once at a summer camp and said it tasted way better than the regular sandwiches there.",
          category: "anecdote",
          correctNote: "Correct \u2014 one friend\u2019s single experience is an unverified anecdote.",
          wrongNote: "A single friend\u2019s casual opinion isn\u2019t verified evidence \u2014 file under Weak Anecdote."
        }
      ],
      reasoningOptions: [
        {
          id: "c1_r1",
          label: "Warrant A",
          text: "Schools should definitely serve a plant-based entr\xE9e every single day because students deserve plant-based lunches.",
          isCorrect: false,
          feedback: "Circular restatement: this repeats the claim without explaining how the evidence proves it."
        },
        {
          id: "c1_r2",
          label: "Warrant B",
          text: "Because the pilot proved plant-based entr\xE9es boost student nutrition while cutting costly food waste, offering one daily directly advances the school meal program\u2019s core goals.",
          isCorrect: true,
          feedback: "Sound judicial reasoning! You explained why the nutrition and waste data proves the claim."
        },
        {
          id: "c1_r3",
          label: "Warrant C",
          text: "Since 31% more vegetables were eaten, every student in the district will immediately become a vegetarian by next semester.",
          isCorrect: false,
          feedback: "Unsupported leap: the evidence shows higher vegetable intake, not that everyone will become vegetarian."
        }
      ]
    },
    {
      id: "case_02_library",
      number: 2,
      title: "The Overdue Ledger",
      tierLabel: "Appellate Tier II",
      claim: "Public libraries should eliminate late-return fines on borrowed books.",
      exhibits: [
        {
          id: "c2_ex_a",
          code: "EX-A",
          source: "Community Column",
          text: "I still remember clutching a crumpled dollar bill at age nine, fighting back tears because my dog-eared mystery novel was three days late.",
          category: "anecdote",
          correctNote: "Nicely caught \u2014 a poignant childhood memory is an emotional appeal, not empirical proof.",
          wrongNote: "Moving as that childhood story is, one emotional memory cannot prove a citywide policy \u2014 file under Weak Anecdote."
        },
        {
          id: "c2_ex_b",
          code: "EX-B",
          source: "City Archive Fact",
          text: "The main library\u2019s limestone rotunda was renovated in 1998 and features twelve arched skylights.",
          category: "distractor",
          correctNote: "Irrelevant architectural trivia properly dismissed as a distractor.",
          wrongNote: "Building architecture doesn\u2019t address overdue fine policy \u2014 file under Off-Topic Distractor."
        },
        {
          id: "c2_ex_c",
          code: "EX-C",
          source: "Municipal Library Study",
          text: "After Chicago and San Diego ended overdue fines, overdue book returns rose by 240% and active youth library cards grew by 15% within one year.",
          category: "strong",
          correctNote: "Concrete multi-city circulation statistics directly back the claim.",
          wrongNote: "This cites measurable return and cardholder gains from real cities \u2014 file under Strong Evidence."
        },
        {
          id: "c2_ex_d",
          code: "EX-D",
          source: "Neighborhood Forum",
          text: "My neighbor swears he reads faster whenever he doesn\u2019t have to worry about due dates on his calendar.",
          category: "anecdote",
          correctNote: "Correct \u2014 one neighbor\u2019s personal habit is a weak anecdote.",
          wrongNote: "One person\u2019s casual remark lacks verified data \u2014 file under Weak Anecdote."
        }
      ],
      reasoningOptions: [
        {
          id: "c2_r1",
          label: "Warrant A",
          text: "Chicago and San Diego saw a 240% increase in returns and a 15% rise in youth cards after ending fines.",
          isCorrect: false,
          feedback: "Evidence restatement: this only repeats the statistics without explaining why they justify the claim."
        },
        {
          id: "c2_r2",
          label: "Warrant B",
          text: "Because libraries ended fines, cities no longer need to spend any tax dollars buying new books.",
          isCorrect: false,
          feedback: "Logical overreach: higher book returns do not eliminate the need to fund new library collections."
        },
        {
          id: "c2_r3",
          label: "Warrant C",
          text: "Eliminating fines works because removing financial fear encourages patrons to return overdue books and keeps young readers engaged, fulfilling a public library\u2019s mission of open access.",
          isCorrect: true,
          feedback: "Crisp warrant! You connected the return-rate and youth-card data directly to why the policy succeeds."
        }
      ]
    },
    {
      id: "case_03_parks",
      number: 3,
      title: "Shade Over Asphalt",
      tierLabel: "Appellate Tier III",
      claim: "Cities should convert underused downtown parking lots into shaded pocket parks.",
      exhibits: [
        {
          id: "c3_ex_a",
          code: "EX-A",
          source: "Open-Mic Testimony",
          text: "When my grandfather passed away, sitting beneath a quiet oak tree was the only place my family could breathe and remember his gentle laugh.",
          category: "anecdote",
          correctNote: "Sharp judgment \u2014 deeply heartfelt, yet an emotional appeal rather than civic evidence.",
          wrongNote: "This moving tribute tugs at the heartstrings but offers no city-planning proof \u2014 file under Weak Anecdote."
        },
        {
          id: "c3_ex_b",
          code: "EX-B",
          source: "Urban Climate Report",
          text: "Thermal satellite measurements show tree-shaded pocket parks cool surrounding city blocks by up to 7\xB0F compared to adjacent blacktop parking lots.",
          category: "strong",
          correctNote: "Verified thermal measurements directly support converting asphalt to shade.",
          wrongNote: "Satellite temperature data directly proves a measurable benefit \u2014 file under Strong Evidence."
        },
        {
          id: "c3_ex_c",
          code: "EX-C",
          source: "Highway Bulletin",
          text: "Interstate toll bridges outside the county switched to electronic license-plate readers last autumn.",
          category: "distractor",
          correctNote: "Off-topic highway bulletin cleanly filtered out.",
          wrongNote: "County highway tolls are unrelated to downtown parking lots \u2014 file under Off-Topic Distractor."
        },
        {
          id: "c3_ex_d",
          code: "EX-D",
          source: "Stormwater Engineering Log",
          text: "Replacing a quarter-acre of impervious asphalt with native soil and trees absorbs roughly 18,000 gallons of rainwater per storm, reducing street flooding.",
          category: "strong",
          correctNote: "Solid engineering data providing a second strong pillar for the claim.",
          wrongNote: "Quantified stormwater absorption data directly supports the claim \u2014 file under Strong Evidence."
        },
        {
          id: "c3_ex_e",
          code: "EX-E",
          source: "Shopper Comment",
          text: "I walked past the Third Street lot on Tuesday and thought it looked pretty gloomy compared to the flower shop.",
          category: "anecdote",
          correctNote: "Personal impression correctly filed as Weak Anecdote.",
          wrongNote: "A single passerby\u2019s casual impression lacks factual backing \u2014 file under Weak Anecdote."
        }
      ],
      reasoningOptions: [
        {
          id: "c3_r1",
          label: "Warrant A",
          text: "Transforming idle asphalt into green canopy solves two urgent urban hazards at once\u2014lowering dangerous summer heat and absorbing floodwaters\u2014delivering far greater public value than empty pavement.",
          isCorrect: true,
          feedback: "Exemplary warrant! It synthesizes both Strong Evidence exhibits to prove why cities benefit."
        },
        {
          id: "c3_r2",
          label: "Warrant B",
          text: "Pocket parks are much prettier than parking lots, and every city should build them right away.",
          isCorrect: false,
          feedback: "Opinionated restatement: relies on personal taste instead of linking the cooling and flood data."
        },
        {
          id: "c3_r3",
          label: "Warrant C",
          text: "Because trees cool blocks by 7\xB0F, downtown buildings will never need air conditioning or storm drains again.",
          isCorrect: false,
          feedback: "Exaggerated leap: reducing heat and runoff helps, but does not eliminate all infrastructure needs."
        }
      ]
    },
    {
      id: "case_04_bell",
      number: 4,
      title: "Later First Bell",
      tierLabel: "Appellate Tier IV",
      claim: "Middle schools should start classes no earlier than 8:30 a.m.",
      exhibits: [
        {
          id: "c4_ex_a",
          code: "EX-A",
          source: "Parent Editorial",
          text: "Every dark winter morning, watching my exhausted seventh-grader trudge to the cold curb in tears breaks my heart as a mother.",
          category: "anecdote",
          correctNote: "Well spotted \u2014 vivid emotional appeal, but a single household\u2019s morning is anecdotal.",
          wrongNote: "This emotional scene feels persuasive, yet it\u2019s a personal story without broader data \u2014 file under Weak Anecdote."
        },
        {
          id: "c4_ex_b",
          code: "EX-B",
          source: "Pediatric Sleep Journal",
          text: "Clinical sleep studies show adolescent circadian rhythms shift later during puberty, making it biologically difficult for most 11- to 14-year-olds to fall asleep before 10:30 p.m.",
          category: "strong",
          correctNote: "Peer-reviewed biological evidence directly supports a later start time.",
          wrongNote: "Clinical sleep research directly explains why early start times harm middle schoolers \u2014 file under Strong Evidence."
        },
        {
          id: "c4_ex_c",
          code: "EX-C",
          source: "Dress Code Memo",
          text: "Several neighboring schools recently updated their gym uniform colors from navy blue to forest green.",
          category: "distractor",
          correctNote: "Unrelated dress code memo dismissed cleanly.",
          wrongNote: "Uniform colors have no bearing on morning bell schedules \u2014 file under Off-Topic Distractor."
        },
        {
          id: "c4_ex_d",
          code: "EX-D",
          source: "State Education Review",
          text: "Districts that moved middle school start times from 7:45 a.m. to 8:35 a.m. recorded a 22% drop in tardiness and measurable gains in first-period math scores.",
          category: "strong",
          correctNote: "Tracked district attendance and achievement gains strongly back the claim.",
          wrongNote: "Verified district-wide attendance and grade improvements belong in Strong Evidence."
        },
        {
          id: "c4_ex_e",
          code: "EX-E",
          source: "Locker-Room Quote",
          text: "Our track coach told us that champions rise before dawn and that waking up early builds grit for life.",
          category: "anecdote",
          correctNote: "Correct \u2014 an inspirational pep talk is personal opinion, not empirical proof.",
          wrongNote: "A coach\u2019s motivational slogan is not factual evidence about adolescent sleep \u2014 file under Weak Anecdote."
        }
      ],
      reasoningOptions: [
        {
          id: "c4_r1",
          label: "Warrant A",
          text: "Middle schools should start at 8:30 a.m. because 7:45 a.m. is simply too early for kids to wake up.",
          isCorrect: false,
          feedback: "Merely restates the claim without using the clinical sleep or district outcome evidence."
        },
        {
          id: "c4_r2",
          label: "Warrant B",
          text: "Aligning school schedules with adolescent sleep biology allows students to arrive rested, which directly explains the documented drop in tardiness and rise in academic performance.",
          isCorrect: true,
          feedback: "Masterful reasoning bridge! It connects biological cause to academic effect."
        },
        {
          id: "c4_r3",
          label: "Warrant C",
          text: "If classes begin after 8:30 a.m., every student will automatically earn straight A\u2019s without needing homework.",
          isCorrect: false,
          feedback: "Unsupported exaggeration: better sleep improves readiness, not automatic straight A\u2019s."
        }
      ]
    },
    {
      id: "case_05_bottles",
      number: 5,
      title: "The Refill Mandate",
      tierLabel: "Appellate Tier V \u2014 Final Bench",
      claim: "Municipal parks should replace single-use plastic water bottles with free refill stations.",
      exhibits: [
        {
          id: "c5_ex_a",
          code: "EX-A",
          source: "Student Poetry Contest",
          text: "A lone sea turtle drifting through a shimmering cloud of discarded bottles gazed toward the sunlit shore, silently pleading for someone to care.",
          category: "anecdote",
          correctNote: "Astute call \u2014 powerful emotional imagery, yet poetic fiction is not factual evidence.",
          wrongNote: "Touching poetic imagery appeals to sympathy rather than measurable park data \u2014 file under Weak Anecdote."
        },
        {
          id: "c5_ex_b",
          code: "EX-B",
          source: "Parks Sanitation Audit",
          text: "A two-year municipal audit found that installing 24 filtered refill stations cut park plastic bottle litter by 64% and reduced trash-hauling trips by 19%.",
          category: "strong",
          correctNote: "Two-year sanitation metrics provide direct, verifiable proof.",
          wrongNote: "Quantified litter and hauling reductions from an official audit are Strong Evidence."
        },
        {
          id: "c5_ex_c",
          code: "EX-C",
          source: "Outdoor Gear Guide",
          text: "Modern hiking boots use vulcanized rubber outsoles to maintain grip on wet granite trails.",
          category: "distractor",
          correctNote: "Boot material trivia swiftly ruled Off-Topic Distractor.",
          wrongNote: "Hiking boot soles have nothing to do with water refill stations \u2014 file under Off-Topic Distractor."
        },
        {
          id: "c5_ex_d",
          code: "EX-D",
          source: "City Budget Office",
          text: "Although each refill station costs $3,200 to install, savings on waste pickup and landfill fees repay the full cost within 14 months.",
          category: "strong",
          correctNote: "Verified budget payback figures prove financial feasibility.",
          wrongNote: "Official city cost-and-payback data directly supports the proposal \u2014 file under Strong Evidence."
        },
        {
          id: "c5_ex_e",
          code: "EX-E",
          source: "Trail Guestbook",
          text: "My cousin forgot his canteen on a hike last July and said buying a cold plastic bottle at the kiosk felt like the best moment of his summer.",
          category: "anecdote",
          correctNote: "Single hiker\u2019s story properly filed as Weak Anecdote.",
          wrongNote: "One cousin\u2019s hike is a personal anecdote, not citywide evidence \u2014 file under Weak Anecdote."
        }
      ],
      reasoningOptions: [
        {
          id: "c5_r1",
          label: "Warrant A",
          text: "Parks should install free refill stations because single-use plastic water bottles are bad and should be replaced.",
          isCorrect: false,
          feedback: "Restates the claim in different words without explaining how the audit and budget data prove it."
        },
        {
          id: "c5_r2",
          label: "Warrant B",
          text: "Installing park water fountains will completely end ocean plastic pollution across the entire globe within a year.",
          isCorrect: false,
          feedback: "Overreaches the evidence: municipal stations cut local park litter, not all global ocean plastic."
        },
        {
          id: "c5_r3",
          label: "Warrant C",
          text: "Because refill stations dramatically cut plastic litter while paying for themselves in just over a year through lower waste costs, replacing disposable bottles delivers both environmental and fiscal benefits.",
          isCorrect: true,
          feedback: "Supreme appellate reasoning! You united environmental impact and fiscal payback to seal the verdict."
        }
      ]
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

  // src/audio.ts
  var AUDIO_TRACKS = {
    bgm: "assets/audio/bgm_courtroom.mp3",
    paper_pickup: "assets/audio/sfx_paper_pickup.wav",
    paper_place: "assets/audio/sfx_paper_place.wav",
    chime_correct: "assets/audio/sfx_chime_correct.wav",
    thud_wrong: "assets/audio/sfx_thud_wrong.wav",
    scale_balance: "assets/audio/sfx_scale_balance.wav",
    gavel_slam: "assets/audio/sfx_gavel_slam.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    ui_click: "assets/audio/sfx_ui_click.wav"
  };
  var CourtroomAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.78,
        muteStorageKey: "gavel_of_reason_muted",
        defaultSfxMinGapMs: 35
      });
    }
    unlockAndLoad() {
      this.manager.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load(AUDIO_TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted && !this.manager.isMuted()) {
            this.startBgm();
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted && !this.manager.isMuted()) {
        this.startBgm();
      }
    }
    startBgm() {
      if (!this.loaded || this.bgmStarted) return;
      this.bgmStarted = true;
      this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      this.manager.playSfx(key, {
        volume: opts?.volume ?? 0.85,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (!muted && this.loaded && !this.bgmStarted) {
        this.startBgm();
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/DeskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var DeskScene = class extends import_phaser.default.Scene {
    deskBg;
    scalesContainer;
    scalesGlow;
    scalesStand;
    scalesBeam;
    leftPan;
    rightPan;
    gavelContainer;
    gavelBlock;
    gavelMallet;
    dustMotes = [];
    sparkParticles = [];
    scaleAngle = -0.18;
    scaleTarget = -0.18;
    scaleVel = 0;
    panSwing = 0;
    beamHalfLen = 68;
    beamPivotY = -126;
    isBalanced = false;
    gavelSlamming = false;
    elapsed = 0;
    resizeHandler;
    onReadyCallback;
    constructor() {
      super({ key: "DeskScene" });
    }
    setOnReady(cb) {
      this.onReadyCallback = cb;
    }
    preload() {
      this.load.image("desk_bg", "assets/backgrounds/desk_mahogany.png");
      this.load.image("gavel_mallet", "assets/sprites/gavel_mallet.png");
      this.load.image("gavel_block", "assets/sprites/gavel_block.png");
      this.load.image("scales_stand", "assets/sprites/scales_stand.png");
      this.load.image("scales_pan", "assets/sprites/scales_pan.png");
      this.load.image("wax_seal", "assets/sprites/wax_seal.png");
    }
    create() {
      this.scaleAngle = -0.18;
      this.scaleTarget = -0.18;
      this.scaleVel = 0;
      this.panSwing = 0;
      this.isBalanced = false;
      this.gavelSlamming = false;
      this.dustMotes = [];
      this.sparkParticles = [];
      this.ensureProceduralTextures();
      const w = this.scale.width;
      const h = this.scale.height;
      this.deskBg = this.add.image(w / 2, h / 2, "desk_bg").setOrigin(0.5);
      this.scalesContainer = this.add.container(0, 0);
      this.scalesGlow = this.add.image(0, -85, "warm_glow").setOrigin(0.5).setAlpha(0.18).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.scalesStand = this.add.image(0, 0, "scales_stand").setOrigin(0.5, 0.92);
      this.scalesBeam = this.add.graphics();
      this.leftPan = this.add.image(-68, -126, "scales_pan").setOrigin(0.5, 0.06);
      this.rightPan = this.add.image(68, -126, "scales_pan").setOrigin(0.5, 0.06);
      this.scalesContainer.add([
        this.scalesGlow,
        this.scalesStand,
        this.leftPan,
        this.rightPan,
        this.scalesBeam
      ]);
      this.gavelContainer = this.add.container(0, 0);
      this.gavelBlock = this.add.image(0, 26, "gavel_block").setOrigin(0.5);
      this.gavelMallet = this.add.image(16, -24, "gavel_mallet").setOrigin(0.62, 0.62);
      this.gavelMallet.setAngle(14);
      this.gavelContainer.add([this.gavelBlock, this.gavelMallet]);
      for (let i = 0; i < 18; i++) {
        const sprite = this.add.image(Math.random() * w, Math.random() * h, "dust_dot").setBlendMode(import_phaser.default.BlendModes.ADD);
        const scale = 0.25 + Math.random() * 0.55;
        sprite.setScale(scale);
        const baseAlpha = 0.08 + Math.random() * 0.16;
        sprite.setAlpha(baseAlpha);
        this.dustMotes.push({
          sprite,
          vx: (Math.random() - 0.5) * 9,
          vy: -3 - Math.random() * 6,
          baseAlpha,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.layoutDesk(w, h);
      this.redrawScalesBeam();
      this.resizeHandler = (gameSize) => {
        this.layoutDesk(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.onReadyCallback?.();
    }
    ensureProceduralTextures() {
      if (!this.textures.exists("dust_dot")) {
        const canvasTex = this.textures.createCanvas("dust_dot", 24, 24);
        if (canvasTex) {
          const ctx = canvasTex.getContext();
          const grad = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
          grad.addColorStop(0, "rgba(255, 235, 175, 1)");
          grad.addColorStop(0.5, "rgba(233, 194, 105, 0.45)");
          grad.addColorStop(1, "rgba(233, 194, 105, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 24, 24);
          canvasTex.refresh();
        }
      }
      if (!this.textures.exists("warm_glow")) {
        const canvasTex = this.textures.createCanvas("warm_glow", 256, 256);
        if (canvasTex) {
          const ctx = canvasTex.getContext();
          const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
          grad.addColorStop(0, "rgba(248, 212, 122, 0.95)");
          grad.addColorStop(0.45, "rgba(216, 168, 72, 0.35)");
          grad.addColorStop(1, "rgba(180, 120, 40, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 256, 256);
          canvasTex.refresh();
        }
      }
    }
    layoutDesk(w, h) {
      if (!this.deskBg) return;
      const bgScale = Math.max(w / this.deskBg.width, h / this.deskBg.height);
      this.deskBg.setPosition(w / 2, h / 2).setScale(bgScale);
      const showWings = w >= 860;
      const wingAlpha = showWings ? 1 : 0.22;
      const unit = import_phaser.default.Math.Clamp(Math.min(w / 1280, h / 720), 0.56, 1.15);
      const scalesX = showWings ? Math.max(74, w * 0.088) : 56;
      const scalesY = h * 0.67;
      this.scalesContainer.setPosition(scalesX, scalesY).setAlpha(wingAlpha);
      const standScale = 0.44 * unit;
      this.scalesStand.setScale(standScale);
      this.scalesGlow.setScale(1.05 * unit).setPosition(0, -100 * unit);
      this.beamHalfLen = 62 * unit;
      this.beamPivotY = -142 * unit;
      const panScale = 0.34 * unit;
      this.leftPan.setScale(panScale);
      this.rightPan.setScale(panScale);
      const gavelX = showWings ? Math.min(w - 78, w * 0.912) : w - 56;
      const gavelY = h * 0.57;
      this.gavelContainer.setPosition(gavelX, gavelY).setAlpha(wingAlpha);
      this.gavelBlock.setScale(0.32 * unit).setPosition(0, 26 * unit);
      if (!this.gavelSlamming) {
        this.gavelMallet.setScale(0.36 * unit).setPosition(14 * unit, -28 * unit);
      }
      this.redrawScalesBeam();
    }
    setScaleTilt(targetRad, impulseVel = 0) {
      this.scaleTarget = import_phaser.default.Math.Clamp(targetRad, -0.38, 0.38);
      this.scaleVel += impulseVel;
      this.isBalanced = Math.abs(this.scaleTarget) < 0.015;
    }
    getScaleTilt() {
      return this.scaleAngle;
    }
    celebrateBalance() {
      this.scaleTarget = 0;
      this.scaleVel = 0.45;
      this.isBalanced = true;
      this.spawnSparks(this.scalesContainer.x, this.scalesContainer.y + this.beamPivotY, 16, 16177284);
    }
    triggerGavelSlam(onImpact, onComplete) {
      if (this.gavelSlamming) {
        onImpact?.();
        onComplete?.();
        return;
      }
      this.gavelSlamming = true;
      const w = this.scale.width;
      const h = this.scale.height;
      const unit = import_phaser.default.Math.Clamp(Math.min(w / 1280, h / 720), 0.56, 1.15);
      const origAlpha = this.gavelContainer.alpha;
      this.gavelContainer.setAlpha(1);
      const restX = 14 * unit;
      const restY = -28 * unit;
      const strikeX = 4 * unit;
      const strikeY = 14 * unit;
      this.tweens.add({
        targets: this.gavelMallet,
        x: restX + 18 * unit,
        y: restY - 46 * unit,
        angle: 54,
        scaleX: 0.41 * unit,
        scaleY: 0.41 * unit,
        duration: 210,
        ease: "Quad.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: this.gavelMallet,
            x: strikeX,
            y: strikeY,
            angle: -16,
            scaleX: 0.35 * unit,
            scaleY: 0.35 * unit,
            duration: 105,
            ease: "Cubic.easeIn",
            onComplete: () => {
              onImpact?.();
              this.cameras.main.shake(220, 75e-4);
              const impactWorldX = this.gavelContainer.x;
              const impactWorldY = this.gavelContainer.y + 26 * unit;
              this.spawnShockwave(impactWorldX, impactWorldY, unit);
              this.spawnSparks(impactWorldX, impactWorldY, 24, 16242304);
              this.tweens.add({
                targets: this.gavelMallet,
                x: restX + 4 * unit,
                y: restY - 12 * unit,
                angle: 22,
                scaleX: 0.36 * unit,
                scaleY: 0.36 * unit,
                duration: 140,
                ease: "Quad.easeOut",
                onComplete: () => {
                  this.tweens.add({
                    targets: this.gavelMallet,
                    x: restX,
                    y: restY,
                    angle: 14,
                    duration: 200,
                    ease: "Sine.easeInOut",
                    onComplete: () => {
                      this.gavelSlamming = false;
                      this.gavelContainer.setAlpha(origAlpha);
                      onComplete?.();
                    }
                  });
                }
              });
            }
          });
        }
      });
    }
    spawnShockwave(x, y, unit) {
      for (let i = 0; i < 2; i++) {
        const ring = this.add.circle(x, y, 16 * unit, 15979644, 0);
        ring.setStrokeStyle(3 - i, 15979644, 0.85 - i * 0.25);
        this.tweens.add({
          targets: ring,
          radius: (88 + i * 32) * unit,
          alpha: 0,
          duration: 420 + i * 140,
          delay: i * 55,
          ease: "Cubic.easeOut",
          onComplete: () => ring.destroy()
        });
      }
    }
    spawnSparks(x, y, count, tint) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const speed = 70 + Math.random() * 170;
        const sprite = this.add.image(x, y, "dust_dot").setTint(tint).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(0.35 + Math.random() * 0.55);
        this.sparkParticles.push({
          sprite,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          spin: (Math.random() - 0.5) * 6
        });
      }
    }
    redrawScalesBeam() {
      if (!this.scalesBeam) return;
      this.scalesBeam.clear();
      const cos = Math.cos(this.scaleAngle);
      const sin = Math.sin(this.scaleAngle);
      const lx = -this.beamHalfLen * cos;
      const ly = this.beamPivotY - this.beamHalfLen * sin;
      const rx = this.beamHalfLen * cos;
      const ry = this.beamPivotY + this.beamHalfLen * sin;
      this.scalesBeam.lineStyle(6, 1707013, 0.45);
      this.scalesBeam.beginPath();
      this.scalesBeam.moveTo(lx, ly + 3);
      this.scalesBeam.lineTo(rx, ry + 3);
      this.scalesBeam.strokePath();
      this.scalesBeam.lineStyle(5, 12094261, 1);
      this.scalesBeam.beginPath();
      this.scalesBeam.moveTo(lx, ly);
      this.scalesBeam.lineTo(rx, ry);
      this.scalesBeam.strokePath();
      this.scalesBeam.lineStyle(2, 15981198, 0.9);
      this.scalesBeam.beginPath();
      this.scalesBeam.moveTo(lx * 0.92, ly - 1.5);
      this.scalesBeam.lineTo(rx * 0.92, ry - 1.5);
      this.scalesBeam.strokePath();
      this.scalesBeam.fillStyle(15254377, 1);
      this.scalesBeam.fillCircle(0, this.beamPivotY, 6.5);
      this.scalesBeam.lineStyle(2, 6045200, 1);
      this.scalesBeam.strokeCircle(0, this.beamPivotY, 6.5);
      this.scalesBeam.fillStyle(14265938, 1);
      this.scalesBeam.fillCircle(lx, ly, 4);
      this.scalesBeam.fillCircle(rx, ry, 4);
      this.leftPan.setPosition(lx, ly + 2).setRotation(this.panSwing);
      this.rightPan.setPosition(rx, ry + 2).setRotation(this.panSwing);
    }
    simStep(dt) {
      const clampedDt = Math.min(dt, 0.05);
      this.elapsed += clampedDt;
      const stiffness = 26;
      const damping = 5.4;
      const subtleIdle = this.isBalanced ? 0 : Math.sin(this.elapsed * 1.6) * 0.014;
      const accel = (this.scaleTarget + subtleIdle - this.scaleAngle) * stiffness - this.scaleVel * damping;
      this.scaleVel += accel * clampedDt;
      this.scaleAngle += this.scaleVel * clampedDt;
      this.panSwing = import_phaser.default.Math.Linear(this.panSwing, -this.scaleVel * 0.14, Math.min(1, clampedDt * 10));
      this.redrawScalesBeam();
      const targetGlow = this.isBalanced ? 0.42 + Math.sin(this.elapsed * 3.2) * 0.08 : 0.14;
      this.scalesGlow.setAlpha(import_phaser.default.Math.Linear(this.scalesGlow.alpha, targetGlow, Math.min(1, clampedDt * 5)));
      const w = this.scale.width;
      const h = this.scale.height;
      for (const mote of this.dustMotes) {
        mote.sprite.x += mote.vx * clampedDt;
        mote.sprite.y += mote.vy * clampedDt;
        mote.sprite.setAlpha(mote.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 1.4 + mote.phase)));
        if (mote.sprite.y < -20) {
          mote.sprite.y = h + 20;
          mote.sprite.x = Math.random() * w;
        }
        if (mote.sprite.x < -20) mote.sprite.x = w + 20;
        if (mote.sprite.x > w + 20) mote.sprite.x = -20;
      }
      for (let i = this.sparkParticles.length - 1; i >= 0; i--) {
        const p = this.sparkParticles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          p.sprite.destroy();
          this.sparkParticles.splice(i, 1);
          continue;
        }
        p.vy += 260 * clampedDt;
        p.sprite.x += p.vx * clampedDt;
        p.sprite.y += p.vy * clampedDt;
        p.sprite.rotation += p.spin * clampedDt;
        const t = 1 - p.life / p.maxLife;
        p.sprite.setAlpha(t * 0.95);
      }
    }
    update(_time, delta) {
      this.simStep(delta / 1e3);
    }
  };

  // src/ui.ts
  var TRAY_META = [
    {
      category: "strong",
      title: "Strong Evidence",
      key: "1",
      desc: "Verified data, studies, or concrete facts proving the claim"
    },
    {
      category: "anecdote",
      title: "Weak Anecdote",
      key: "2",
      desc: "Personal stories or emotional appeals lacking factual backing"
    },
    {
      category: "distractor",
      title: "Off-Topic Distractor",
      key: "3",
      desc: "Unrelated trivia or tangential facts off the claim"
    }
  ];
  var CourtroomUI = class {
    root;
    cb;
    selectedExhibitId = null;
    docketOpen = false;
    lastState = null;
    // Pointer drag state
    draggingId = null;
    dragGhost = null;
    dragStartX = 0;
    dragStartY = 0;
    dragMoved = false;
    // DOM refs
    titleOverlay;
    hudBar;
    deskStage;
    verdictBackdrop;
    docketBackdrop;
    boundKeyDown;
    boundPointerMove;
    boundPointerUp;
    constructor(root, callbacks) {
      this.root = root;
      this.cb = callbacks;
      this.buildShell();
      this.boundKeyDown = (e) => this.handleKeyDown(e);
      this.boundPointerMove = (e) => this.handlePointerMove(e);
      this.boundPointerUp = (e) => this.handlePointerUp(e);
      window.addEventListener("keydown", this.boundKeyDown);
      window.addEventListener("pointermove", this.boundPointerMove);
      window.addEventListener("pointerup", this.boundPointerUp);
      window.addEventListener("pointercancel", this.boundPointerUp);
    }
    buildShell() {
      this.root.innerHTML = "";
      this.titleOverlay = document.createElement("div");
      this.titleOverlay.id = "title-overlay";
      this.root.appendChild(this.titleOverlay);
      this.hudBar = document.createElement("header");
      this.hudBar.className = "hud-bar";
      this.root.appendChild(this.hudBar);
      this.deskStage = document.createElement("main");
      this.deskStage.className = "desk-stage";
      this.root.appendChild(this.deskStage);
      this.verdictBackdrop = document.createElement("div");
      this.verdictBackdrop.className = "modal-backdrop hidden";
      this.root.appendChild(this.verdictBackdrop);
      this.docketBackdrop = document.createElement("div");
      this.docketBackdrop.className = "modal-backdrop hidden";
      this.root.appendChild(this.docketBackdrop);
    }
    render(state) {
      this.lastState = state;
      const currentCase = state.cases[state.caseIndex];
      const unsorted = currentCase.exhibits.filter((ex) => !state.sortedMap[ex.id]);
      if (state.phase === "sorting") {
        if (!this.selectedExhibitId || !unsorted.some((ex) => ex.id === this.selectedExhibitId)) {
          this.selectedExhibitId = unsorted.length > 0 ? unsorted[0].id : null;
        }
      } else {
        this.selectedExhibitId = null;
      }
      this.renderTitleOverlay(state);
      this.renderHud(state, currentCase);
      this.renderDeskStage(state, currentCase, unsorted);
      this.renderVerdictModal(state, currentCase);
      this.renderDocketModal(state);
    }
    renderTitleOverlay(state) {
      if (state.screen !== "title") {
        this.titleOverlay.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.remove("hidden");
      const totalStars = Object.values(state.save.caseStars).reduce((a, b) => a + b, 0);
      const maxStars = state.cases.length * 3;
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      const controlHint = isCoarse ? "Tap or drag exhibit folders into the desk trays." : "Drag exhibit folders into trays, or click & press 1\u20133.";
      this.titleOverlay.innerHTML = `
      <div class="title-plaque">
        <img class="title-seal" src="assets/sprites/wax_seal.png" alt="Judicial Wax Seal" />
        <p class="title-kicker">Appellate Moot Court \xB7 CER Bench</p>
        <h1 class="title-heading">Gavel of Reason</h1>
        <p class="title-subtitle">
          Weigh each persuasive brief from the judge\u2019s desk. Separate verified evidence from emotional appeals, then link the strongest proof to a sound Reasoning warrant.
        </p>
        <div class="title-pillars">
          <div class="pillar-chip">
            <strong>1. Claim</strong>
            <span>Inspect the pinned brief</span>
          </div>
          <div class="pillar-chip">
            <strong>2. Evidence</strong>
            <span>Sort data vs. anecdotes</span>
          </div>
          <div class="pillar-chip">
            <strong>3. Reasoning</strong>
            <span>Bridge proof to verdict</span>
          </div>
        </div>
        <button id="btn-start-court" class="btn-brass interactive" type="button">
          ${state.save.totalCasesSolved > 0 ? "Resume Court" : "Open Court"}
        </button>
        <p class="title-progress-note">
          ${controlHint}${totalStars > 0 ? ` \xB7 Bench Record: ${totalStars}/${maxStars} \u2605` : ""}
        </p>
      </div>
    `;
      const startBtn = this.titleOverlay.querySelector("#btn-start-court");
      startBtn?.addEventListener("click", () => {
        this.cb.onStartCourt();
      });
    }
    renderHud(state, currentCase) {
      if (state.screen === "title") {
        this.hudBar.style.visibility = "hidden";
        return;
      }
      this.hudBar.style.visibility = "visible";
      const phaseLabel = state.phase === "sorting" ? "Phase 1 \xB7 Sort Exhibits" : state.phase === "reasoning" ? "Phase 2 \xB7 Reasoning Bridge" : "Verdict Delivered";
      this.hudBar.innerHTML = `
      <div class="hud-group">
        <div class="hud-pill interactive" id="hud-case-pill" title="Open Case Docket" style="cursor:pointer;">
          <span>Case <span class="accent">${currentCase.number}/${state.cases.length}</span></span>
          <span>\xB7 ${this.escapeHtml(currentCase.title)}</span>
        </div>
        <div class="hud-pill phase-badge">${phaseLabel}</div>
      </div>
      <div class="hud-group">
        <div class="hud-pill">
          <span>Score <span class="accent">${state.score}</span></span>
        </div>
        <button type="button" class="btn-secondary hud-btn interactive" id="btn-docket">Docket</button>
        <button type="button" class="btn-secondary hud-btn interactive" id="btn-mute" aria-label="Toggle Sound">
          ${state.isMuted ? "Muted" : "Audio On"}
        </button>
      </div>
    `;
      this.hudBar.querySelector("#hud-case-pill")?.addEventListener("click", () => {
        this.cb.onUiClick();
        this.docketOpen = true;
        if (this.lastState) this.renderDocketModal(this.lastState);
      });
      this.hudBar.querySelector("#btn-docket")?.addEventListener("click", () => {
        this.cb.onUiClick();
        this.docketOpen = true;
        if (this.lastState) this.renderDocketModal(this.lastState);
      });
      this.hudBar.querySelector("#btn-mute")?.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        const btn = this.hudBar.querySelector("#btn-mute");
        if (btn) btn.textContent = muted ? "Muted" : "Audio On";
      });
    }
    renderDeskStage(state, currentCase, unsorted) {
      if (state.screen === "title") {
        this.deskStage.style.visibility = "hidden";
        return;
      }
      this.deskStage.style.visibility = "visible";
      const sortedCount = Object.keys(state.sortedMap).length;
      const totalCount = currentCase.exhibits.length;
      const strongExhibits = currentCase.exhibits.filter((ex) => ex.category === "strong");
      const isSorting = state.phase === "sorting";
      const isReasoning = state.phase === "reasoning" || state.phase === "verdict";
      this.deskStage.innerHTML = `
      <section class="claim-brief interactive" aria-label="Case Claim">
        <div class="claim-header">
          <span class="claim-label">Debatable Claim \xB7 Brief #0${currentCase.number}</span>
          <span class="claim-case-meta">${this.escapeHtml(currentCase.tierLabel)} \xB7 ${sortedCount}/${totalCount} Exhibits Filed</span>
        </div>
        <h2 class="claim-text">\u201C${this.escapeHtml(currentCase.claim)}\u201D</h2>
      </section>

      <div class="feedback-slot">
        <div class="feedback-banner ${state.feedbackTone}" role="status" aria-live="polite">
          ${this.escapeHtml(state.feedbackText)}
        </div>
      </div>

      <!-- PHASE 1: EXHIBIT SORTING -->
      <section class="phase-container ${isSorting ? "" : "hidden"}" id="phase-sorting">
        <div class="exhibit-deck-wrap">
          <div class="exhibit-cards-row" id="exhibit-cards-row">
            ${unsorted.map(
        (ex) => `
              <article
                class="exhibit-card interactive ${ex.id === this.selectedExhibitId ? "selected" : ""}"
                data-exhibit-id="${ex.id}"
                tabindex="0"
              >
                <div class="exhibit-top">
                  <span class="exhibit-code">${this.escapeHtml(ex.code)}</span>
                  <span class="exhibit-source">${this.escapeHtml(ex.source)}</span>
                </div>
                <p class="exhibit-body">${this.escapeHtml(ex.text)}</p>
              </article>
            `
      ).join("")}
          </div>
        </div>

        <div class="trays-grid" id="trays-grid">
          ${TRAY_META.map((tray) => {
        const filed = currentCase.exhibits.filter((ex) => state.sortedMap[ex.id] === tray.category);
        return `
              <div class="desk-tray interactive" data-category="${tray.category}" role="button" tabindex="0">
                <div>
                  <div class="tray-head">
                    <h3 class="tray-title">${tray.title}</h3>
                    <span class="tray-key">${tray.key}</span>
                  </div>
                  <p class="tray-desc">${tray.desc}</p>
                </div>
                <div class="tray-filed-list">
                  ${filed.length > 0 ? filed.map((ex) => `<span class="filed-chip">${this.escapeHtml(ex.code)} \u2713</span>`).join("") : `<span style="font-size:11px;color:#9d8a6e;">Drop or tap to file</span>`}
                </div>
              </div>
            `;
      }).join("")}
        </div>
      </section>

      <!-- PHASE 2: REASONING BRIDGE -->
      <section class="phase-container ${isReasoning ? "" : "hidden"}" id="phase-reasoning">
        <div class="bridge-evidence-strip interactive">
          <p class="bridge-strip-title">Verified Strong Evidence \u2014 Link to Claim</p>
          <div class="bridge-evidence-items">
            ${strongExhibits.map(
        (ex) => `
              <div class="bridge-ev-card">
                <strong>${this.escapeHtml(ex.code)} (${this.escapeHtml(ex.source)}):</strong>
                <span>${this.escapeHtml(ex.text)}</span>
              </div>
            `
      ).join("")}
          </div>
        </div>

        <p class="bridge-prompt">Select the Reasoning Warrant that explains WHY this evidence proves the Claim:</p>

        <div class="warrants-grid" id="warrants-grid">
          ${currentCase.reasoningOptions.map((opt, idx) => {
        const wrongPicked = state.wrongReasoningIds.includes(opt.id);
        const correctPicked = state.correctReasoningId === opt.id;
        return `
              <button
                type="button"
                class="warrant-card interactive ${wrongPicked ? "wrong-picked" : ""} ${correctPicked ? "correct-picked" : ""}"
                data-option-id="${opt.id}"
                ${state.phase === "verdict" ? "disabled" : ""}
              >
                <div class="warrant-head">
                  <span>${this.escapeHtml(opt.label)}</span>
                  <span>Key ${idx + 1}</span>
                </div>
                <p class="warrant-text">${this.escapeHtml(opt.text)}</p>
                <span class="warrant-cta">${correctPicked ? "Warrant Sustained \u2713" : wrongPicked ? "Overruled \u2014 Try Another" : "Link Reasoning \u2192"}</span>
              </button>
            `;
      }).join("")}
        </div>
      </section>
    `;
      this.bindSortingEvents();
      this.bindReasoningEvents();
    }
    bindSortingEvents() {
      const cards = this.deskStage.querySelectorAll(".exhibit-card");
      cards.forEach((card) => {
        const exId = card.dataset.exhibitId;
        if (!exId) return;
        card.addEventListener("pointerdown", (e) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          this.selectedExhibitId = exId;
          this.draggingId = exId;
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
          this.dragMoved = false;
          cards.forEach((c) => c.classList.toggle("selected", c.dataset.exhibitId === exId));
          this.cb.onPickupCard();
        });
      });
      const trays = this.deskStage.querySelectorAll(".desk-tray");
      trays.forEach((tray) => {
        const cat = tray.dataset.category;
        if (!cat) return;
        tray.addEventListener("click", () => {
          if (!this.selectedExhibitId) return;
          this.attemptSort(this.selectedExhibitId, cat);
        });
      });
    }
    bindReasoningEvents() {
      const buttons = this.deskStage.querySelectorAll(".warrant-card");
      buttons.forEach((btn) => {
        const optId = btn.dataset.optionId;
        if (!optId) return;
        btn.addEventListener("click", () => {
          this.cb.onSelectReasoning(optId);
        });
      });
    }
    handlePointerMove(e) {
      if (!this.draggingId) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (!this.dragMoved && Math.hypot(dx, dy) > 8) {
        this.dragMoved = true;
        this.spawnDragGhost(this.draggingId, e.clientX, e.clientY);
      }
      if (this.dragMoved && this.dragGhost) {
        this.dragGhost.style.left = `${e.clientX}px`;
        this.dragGhost.style.top = `${e.clientY}px`;
        const trays = this.deskStage.querySelectorAll(".desk-tray");
        trays.forEach((tray) => {
          const rect = tray.getBoundingClientRect();
          const over = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
          tray.classList.toggle("drop-hover", over);
        });
      }
    }
    handlePointerUp(e) {
      if (!this.draggingId) return;
      const exId = this.draggingId;
      const moved = this.dragMoved;
      this.draggingId = null;
      this.dragMoved = false;
      if (this.dragGhost) {
        this.dragGhost.remove();
        this.dragGhost = null;
      }
      const sourceEl = this.deskStage.querySelector(`.exhibit-card[data-exhibit-id="${exId}"]`);
      sourceEl?.classList.remove("dragging-source");
      let droppedCategory = null;
      const trays = this.deskStage.querySelectorAll(".desk-tray");
      trays.forEach((tray) => {
        tray.classList.remove("drop-hover");
        if (moved) {
          const rect = tray.getBoundingClientRect();
          if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
            droppedCategory = tray.dataset.category || null;
          }
        }
      });
      if (moved && droppedCategory) {
        this.attemptSort(exId, droppedCategory);
      }
    }
    spawnDragGhost(exhibitId, x, y) {
      const sourceEl = this.deskStage.querySelector(`.exhibit-card[data-exhibit-id="${exhibitId}"]`);
      if (!sourceEl) return;
      sourceEl.classList.add("dragging-source");
      const ghost = sourceEl.cloneNode(true);
      ghost.classList.remove("dragging-source");
      ghost.classList.add("drag-ghost");
      ghost.style.left = `${x}px`;
      ghost.style.top = `${y}px`;
      document.body.appendChild(ghost);
      this.dragGhost = ghost;
    }
    attemptSort(exhibitId, category) {
      const result = this.cb.onSortExhibit(exhibitId, category);
      if (!result.ok) {
        const card = this.deskStage.querySelector(`.exhibit-card[data-exhibit-id="${exhibitId}"]`);
        if (card) {
          card.classList.remove("shake");
          void card.offsetWidth;
          card.classList.add("shake");
        }
      }
    }
    renderVerdictModal(state, currentCase) {
      if (state.phase !== "verdict" || state.screen === "title") {
        this.verdictBackdrop.classList.add("hidden");
        return;
      }
      this.verdictBackdrop.classList.remove("hidden");
      const starsStr = "\u2605".repeat(state.caseStars) + "\u2606".repeat(3 - state.caseStars);
      const hasNext = state.caseIndex < state.cases.length - 1;
      const strongEx = currentCase.exhibits.filter((e) => e.category === "strong");
      const correctWarrant = currentCase.reasoningOptions.find((r) => r.isCorrect);
      this.verdictBackdrop.innerHTML = `
      <div class="verdict-card interactive" role="dialog" aria-modal="true">
        <div class="verdict-top">
          <div>
            <p class="verdict-kicker">Verdict Delivered \xB7 Case #0${currentCase.number}</p>
            <h2 class="verdict-title">${hasNext ? "Brief Sustained!" : "Appellate Bench Mastered!"}</h2>
          </div>
          <img class="verdict-seal" src="assets/sprites/wax_seal.png" alt="Wax Seal" />
        </div>

        <div class="verdict-stats">
          <div class="stat-box">
            <span class="label">Judicial Rating</span>
            <span class="value stars-gold">${starsStr}</span>
          </div>
          <div class="stat-box">
            <span class="label">Accuracy</span>
            <span class="value">${state.accuracyPct}%</span>
          </div>
          <div class="stat-box">
            <span class="label">Case Score</span>
            <span class="value">+${state.caseScore}</span>
          </div>
        </div>

        <div class="cer-recap">
          <div class="cer-recap-row"><strong>Claim:</strong> ${this.escapeHtml(currentCase.claim)}</div>
          <div class="cer-recap-row"><strong>Strong Evidence:</strong> ${strongEx.map((e) => `${e.code} (${e.source})`).join(" & ")}</div>
          <div class="cer-recap-row"><strong>Reasoning Warrant:</strong> ${this.escapeHtml(
        correctWarrant?.text ?? ""
      )}</div>
        </div>

        <div class="verdict-actions">
          <button type="button" class="btn-secondary interactive" id="btn-verdict-replay">Replay Case</button>
          <button type="button" class="btn-brass interactive" id="btn-verdict-next">
            ${hasNext ? `Next Case (#0${currentCase.number + 1}) \u2192` : "View Case Docket"}
          </button>
        </div>
      </div>
    `;
      this.verdictBackdrop.querySelector("#btn-verdict-replay")?.addEventListener("click", () => {
        this.cb.onReplayCase();
      });
      this.verdictBackdrop.querySelector("#btn-verdict-next")?.addEventListener("click", () => {
        if (hasNext) {
          this.cb.onNextCase();
        } else {
          this.cb.onUiClick();
          this.docketOpen = true;
          if (this.lastState) this.renderDocketModal(this.lastState);
        }
      });
    }
    renderDocketModal(state) {
      if (!this.docketOpen) {
        this.docketBackdrop.classList.add("hidden");
        return;
      }
      this.docketBackdrop.classList.remove("hidden");
      this.docketBackdrop.innerHTML = `
      <div class="verdict-card interactive" role="dialog" aria-modal="true">
        <div class="verdict-top">
          <div>
            <p class="verdict-kicker">Appellate Courtroom</p>
            <h2 class="verdict-title">Case Docket</h2>
          </div>
          <button type="button" class="btn-secondary interactive" id="btn-close-docket">Close</button>
        </div>
        <div class="docket-list">
          ${state.cases.map((c, idx) => {
        const unlocked = idx < state.save.unlockedCases;
        const stars = state.save.caseStars[c.id] ?? 0;
        const starsLabel = unlocked ? "\u2605".repeat(stars) + "\u2606".repeat(3 - stars) : "Locked";
        return `
                <button
                  type="button"
                  class="docket-item interactive ${idx === state.caseIndex ? "active" : ""}"
                  data-case-idx="${idx}"
                  ${unlocked ? "" : "disabled"}
                >
                  <div>
                    <div style="font-size:15px;font-weight:700;color:var(--ink-dark);">
                      Case #0${c.number} \xB7 ${this.escapeHtml(c.title)}
                    </div>
                    <div style="font-size:12px;color:var(--ink-muted);">
                      ${this.escapeHtml(c.tierLabel)} \u2014 ${this.escapeHtml(c.claim)}
                    </div>
                  </div>
                  <span class="${unlocked ? "stars-gold" : ""}" style="font-size:15px;font-weight:700;white-space:nowrap;">
                    ${starsLabel}
                  </span>
                </button>
              `;
      }).join("")}
        </div>
      </div>
    `;
      this.docketBackdrop.querySelector("#btn-close-docket")?.addEventListener("click", () => {
        this.cb.onUiClick();
        this.docketOpen = false;
        this.docketBackdrop.classList.add("hidden");
      });
      this.docketBackdrop.querySelectorAll(".docket-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.caseIdx);
          if (Number.isFinite(idx)) {
            this.docketOpen = false;
            this.docketBackdrop.classList.add("hidden");
            this.cb.onSelectCase(idx);
          }
        });
      });
    }
    handleKeyDown(e) {
      const state = this.lastState;
      if (!state) return;
      if (e.key === "m" || e.key === "M") {
        const muted = this.cb.onToggleMute();
        const btn = this.hudBar.querySelector("#btn-mute");
        if (btn) btn.textContent = muted ? "Muted" : "Audio On";
        return;
      }
      if (e.key === "Escape" && this.docketOpen) {
        this.docketOpen = false;
        this.docketBackdrop.classList.add("hidden");
        return;
      }
      if (state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.cb.onStartCourt();
        return;
      }
      if (state.screen !== "playing" || this.docketOpen) return;
      if (state.phase === "sorting" && this.selectedExhibitId) {
        if (e.key === "1") this.attemptSort(this.selectedExhibitId, "strong");
        else if (e.key === "2") this.attemptSort(this.selectedExhibitId, "anecdote");
        else if (e.key === "3") this.attemptSort(this.selectedExhibitId, "distractor");
      } else if (state.phase === "reasoning") {
        const opts = state.cases[state.caseIndex].reasoningOptions;
        if (e.key === "1" && opts[0]) this.cb.onSelectReasoning(opts[0].id);
        else if (e.key === "2" && opts[1]) this.cb.onSelectReasoning(opts[1].id);
        else if (e.key === "3" && opts[2]) this.cb.onSelectReasoning(opts[2].id);
      } else if (state.phase === "verdict" && e.key === "Enter") {
        if (state.caseIndex < state.cases.length - 1) {
          this.cb.onNextCase();
        }
      }
    }
    escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }
    dispose() {
      window.removeEventListener("keydown", this.boundKeyDown);
      window.removeEventListener("pointermove", this.boundPointerMove);
      window.removeEventListener("pointerup", this.boundPointerUp);
      window.removeEventListener("pointercancel", this.boundPointerUp);
      if (this.dragGhost) {
        this.dragGhost.remove();
        this.dragGhost = null;
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "gavel_of_reason_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedCases: 1,
    caseStars: {},
    highScore: 0,
    totalCasesSolved: 0
  };
  function hydrateSave(raw) {
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, caseStars: {} };
    }
    const obj = raw;
    const unlocked = Number.isFinite(obj.unlockedCases) ? Math.max(1, Math.min(CASES.length, Number(obj.unlockedCases))) : 1;
    const highScore = Number.isFinite(obj.highScore) ? Math.max(0, Number(obj.highScore)) : 0;
    const totalCasesSolved = Number.isFinite(obj.totalCasesSolved) ? Math.max(0, Number(obj.totalCasesSolved)) : 0;
    const caseStars = {};
    if (obj.caseStars && typeof obj.caseStars === "object") {
      for (const [k, v] of Object.entries(obj.caseStars)) {
        if (Number.isFinite(v)) {
          caseStars[k] = Math.max(0, Math.min(3, Number(v)));
        }
      }
    }
    return {
      schemaVersion: 1,
      unlockedCases: unlocked,
      caseStars,
      highScore,
      totalCasesSolved
    };
  }
  var GavelOfReasonApp = class {
    game;
    deskScene;
    audio;
    ui;
    save = { ...DEFAULT_SAVE, caseStars: {} };
    screen = "title";
    phase = "sorting";
    caseIndex = 0;
    score = 0;
    caseScore = 0;
    caseStars = 3;
    accuracyPct = 100;
    mistakes = 0;
    attempts = 0;
    sortedMap = {};
    wrongReasoningIds = [];
    correctReasoningId = null;
    feedbackText = "Inspect each exhibit folder and file it into the correct courtroom tray.";
    feedbackTone = "info";
    paused = false;
    constructor() {
      this.audio = new CourtroomAudio();
    }
    async boot() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const loaded = await loadState(SAVE_KEY, DEFAULT_SAVE);
      this.save = hydrateSave(loaded);
      registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12e3 });
      const container = document.getElementById("game-container");
      const uiRoot = document.getElementById("ui-root");
      if (!container || !uiRoot) return;
      this.deskScene = new DeskScene();
      this.ui = new CourtroomUI(uiRoot, {
        onStartCourt: () => this.startCourt(),
        onSelectCase: (idx) => this.loadCase(idx),
        onSortExhibit: (exId, cat) => this.handleSortExhibit(exId, cat),
        onSelectReasoning: (optId) => this.handleSelectReasoning(optId),
        onNextCase: () => this.nextCase(),
        onReplayCase: () => this.loadCase(this.caseIndex),
        onToggleMute: () => this.audio.toggleMute(),
        onPickupCard: () => {
          this.audio.unlockAndLoad();
          this.audio.playSfx("paper_pickup", { volume: 0.65 });
        },
        onUiClick: () => {
          this.audio.unlockAndLoad();
          this.audio.playSfx("ui_click", { volume: 0.55 });
        }
      });
      this.game = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: container,
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#1d0f0a",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.deskScene]
      });
      this.game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.registerWindowHandle();
      this.renderUI();
    }
    startCourt() {
      this.audio.unlockAndLoad();
      this.audio.playSfx("ui_click", { volume: 0.7 });
      const startIdx = Math.min(this.save.unlockedCases - 1, CASES.length - 1);
      this.screen = "playing";
      this.loadCase(Math.max(0, startIdx));
    }
    loadCase(index) {
      const clamped = Math.max(0, Math.min(CASES.length - 1, index));
      this.caseIndex = clamped;
      this.screen = "playing";
      this.phase = "sorting";
      this.caseScore = 0;
      this.caseStars = 3;
      this.accuracyPct = 100;
      this.mistakes = 0;
      this.attempts = 0;
      this.sortedMap = {};
      this.wrongReasoningIds = [];
      this.correctReasoningId = null;
      this.feedbackText = "Phase 1: Drag or tap each exhibit folder into Strong Evidence, Weak Anecdote, or Off-Topic Distractor.";
      this.feedbackTone = "info";
      this.deskScene?.setScaleTilt(-0.22, -0.3);
      this.renderUI();
    }
    handleSortExhibit(exhibitId, category) {
      this.audio.unlockAndLoad();
      const currentCase = CASES[this.caseIndex];
      const ex = currentCase.exhibits.find((item) => item.id === exhibitId);
      if (!ex || this.phase !== "sorting" || this.sortedMap[exhibitId]) {
        return { ok: false, message: "" };
      }
      this.attempts += 1;
      if (ex.category === category) {
        this.sortedMap[exhibitId] = category;
        this.caseScore += 100;
        this.score += 100;
        this.feedbackText = `${ex.code} Filed Correctly \u2014 ${ex.correctNote}`;
        this.feedbackTone = "correct";
        this.audio.playSfx("paper_place", { volume: 0.7 });
        this.audio.playSfx("chime_correct", { volume: 0.72, rate: 0.98 + Object.keys(this.sortedMap).length * 0.03 });
        const progress = Object.keys(this.sortedMap).length / currentCase.exhibits.length;
        const remainingTilt = -0.22 * (1 - progress * 0.78);
        this.deskScene?.setScaleTilt(remainingTilt, 0.35);
        if (Object.keys(this.sortedMap).length === currentCase.exhibits.length) {
          this.phase = "reasoning";
          this.feedbackText = "All exhibits filed! Now link your Strong Evidence to the Reasoning Warrant that proves the Claim.";
          this.feedbackTone = "info";
          this.deskScene?.setScaleTilt(-0.06, 0.2);
        }
        this.renderUI();
        return { ok: true, message: this.feedbackText };
      } else {
        this.mistakes += 1;
        this.feedbackText = `Reconsider ${ex.code}: ${ex.wrongNote}`;
        this.feedbackTone = "wrong";
        this.audio.playSfx("thud_wrong", { volume: 0.85 });
        navigator.vibrate?.(18);
        const tiltDir = category === "strong" ? 0.3 : -0.3;
        this.deskScene?.setScaleTilt(tiltDir, tiltDir * 2.2);
        this.renderUI();
        return { ok: false, message: this.feedbackText };
      }
    }
    handleSelectReasoning(optionId) {
      this.audio.unlockAndLoad();
      const currentCase = CASES[this.caseIndex];
      if (this.phase !== "reasoning") return { ok: false, message: "" };
      const opt = currentCase.reasoningOptions.find((o) => o.id === optionId);
      if (!opt) return { ok: false, message: "" };
      this.attempts += 1;
      if (opt.isCorrect) {
        this.correctReasoningId = opt.id;
        const firstTryBonus = this.wrongReasoningIds.length === 0 ? 200 : 100;
        const accuracy = Math.max(40, Math.round((this.attempts - this.mistakes) / Math.max(1, this.attempts) * 100));
        this.accuracyPct = accuracy;
        this.caseStars = this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1;
        this.caseScore += firstTryBonus + this.caseStars * 50;
        this.score += firstTryBonus + this.caseStars * 50;
        this.feedbackText = opt.feedback;
        this.feedbackTone = "correct";
        this.deskScene?.celebrateBalance();
        this.audio.playSfx("scale_balance", { volume: 0.85 });
        const prevStars = this.save.caseStars[currentCase.id] ?? 0;
        if (this.caseStars > prevStars) {
          this.save.caseStars[currentCase.id] = this.caseStars;
        }
        this.save.unlockedCases = Math.max(this.save.unlockedCases, Math.min(CASES.length, this.caseIndex + 2));
        this.save.highScore = Math.max(this.save.highScore, this.score);
        this.save.totalCasesSolved = Object.keys(this.save.caseStars).length;
        void saveState(SAVE_KEY, this.save);
        this.renderUI();
        this.deskScene?.triggerGavelSlam(
          () => {
            this.audio.playSfx("gavel_slam", { volume: 0.95 });
            navigator.vibrate?.([20, 40, 30]);
          },
          () => {
            this.phase = "verdict";
            this.audio.playSfx("stamp", { volume: 0.78 });
            this.renderUI();
          }
        );
        return { ok: true, message: opt.feedback };
      } else {
        this.mistakes += 1;
        if (!this.wrongReasoningIds.includes(opt.id)) {
          this.wrongReasoningIds.push(opt.id);
        }
        this.feedbackText = opt.feedback;
        this.feedbackTone = "wrong";
        this.audio.playSfx("thud_wrong", { volume: 0.85 });
        navigator.vibrate?.(18);
        this.deskScene?.setScaleTilt(-0.26, -0.9);
        this.renderUI();
        return { ok: false, message: opt.feedback };
      }
    }
    nextCase() {
      this.audio.playSfx("ui_click", { volume: 0.7 });
      if (this.caseIndex < CASES.length - 1) {
        this.loadCase(this.caseIndex + 1);
      }
    }
    renderUI() {
      this.ui.render({
        screen: this.screen,
        phase: this.phase,
        cases: CASES,
        caseIndex: this.caseIndex,
        score: this.score,
        caseScore: this.caseScore,
        caseStars: this.caseStars,
        accuracyPct: this.accuracyPct,
        mistakes: this.mistakes,
        sortedMap: this.sortedMap,
        wrongReasoningIds: this.wrongReasoningIds,
        correctReasoningId: this.correctReasoningId,
        feedbackText: this.feedbackText,
        feedbackTone: this.feedbackTone,
        save: this.save,
        isMuted: this.audio.isMuted()
      });
    }
    buildStateSnapshot() {
      const currentCase = CASES[this.caseIndex];
      const totalStars = Object.values(this.save.caseStars).reduce((a, b) => a + b, 0);
      const rank = totalStars >= 13 ? "Chief Appellate Justice" : totalStars >= 8 ? "Senior Circuit Judge" : totalStars >= 3 ? "Associate Magistrate" : "Junior Appellate Judge";
      return {
        screen: this.screen,
        phase: this.phase,
        caseIndex: this.caseIndex,
        caseId: currentCase.id,
        score: this.score,
        lives: Math.max(1, 3 - Math.min(2, this.mistakes)),
        mistakes: this.mistakes,
        sortedCount: Object.keys(this.sortedMap).length,
        totalExhibits: currentCase.exhibits.length,
        scaleTilt: Number((this.deskScene?.getScaleTilt() ?? 0).toFixed(3)),
        unlockedCases: this.save.unlockedCases,
        player: {
          rank,
          casesSolved: this.save.totalCasesSolved,
          starsEarned: totalStars
        }
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.buildStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.deskScene?.simStep(dt);
          }
        },
        pause() {
          self.paused = true;
          self.game?.scene.pause("DeskScene");
        },
        resume() {
          self.paused = false;
          self.game?.scene.resume("DeskScene");
        },
        startCase(caseIndex) {
          self.loadCase(caseIndex);
        },
        sortExhibit(exhibitId, category) {
          return self.handleSortExhibit(exhibitId, category).ok;
        },
        selectReasoning(optionId) {
          return self.handleSelectReasoning(optionId).ok;
        }
      };
    }
  };
  var app = new GavelOfReasonApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXNMVU56bS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2Nhc2VzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9EZXNrU2NlbmUudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDQVNFUyB9IGZyb20gJy4vY2FzZXMnO1xuaW1wb3J0IHsgQ291cnRyb29tQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERlc2tTY2VuZSB9IGZyb20gJy4vRGVza1NjZW5lJztcbmltcG9ydCB7IENvdXJ0cm9vbVVJIH0gZnJvbSAnLi91aSc7XG5pbXBvcnQgdHlwZSB7IEV4aGliaXRDYXRlZ29yeSwgR2FtZVBoYXNlLCBHYW1lU2NyZWVuLCBHYW1lU3RhdGVTbmFwc2hvdCwgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnZ2F2ZWxfb2ZfcmVhc29uX3NhdmVfdjEnO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZENhc2VzOiAxLFxuICBjYXNlU3RhcnM6IHt9LFxuICBoaWdoU2NvcmU6IDAsXG4gIHRvdGFsQ2FzZXNTb2x2ZWQ6IDBcbn07XG5cbmZ1bmN0aW9uIGh5ZHJhdGVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUsIGNhc2VTdGFyczoge30gfTtcbiAgfVxuICBjb25zdCBvYmogPSByYXcgYXMgUGFydGlhbDxTYXZlRGF0YT47XG4gIGNvbnN0IHVubG9ja2VkID0gTnVtYmVyLmlzRmluaXRlKG9iai51bmxvY2tlZENhc2VzKVxuICAgID8gTWF0aC5tYXgoMSwgTWF0aC5taW4oQ0FTRVMubGVuZ3RoLCBOdW1iZXIob2JqLnVubG9ja2VkQ2FzZXMpKSlcbiAgICA6IDE7XG4gIGNvbnN0IGhpZ2hTY29yZSA9IE51bWJlci5pc0Zpbml0ZShvYmouaGlnaFNjb3JlKSA/IE1hdGgubWF4KDAsIE51bWJlcihvYmouaGlnaFNjb3JlKSkgOiAwO1xuICBjb25zdCB0b3RhbENhc2VzU29sdmVkID0gTnVtYmVyLmlzRmluaXRlKG9iai50b3RhbENhc2VzU29sdmVkKVxuICAgID8gTWF0aC5tYXgoMCwgTnVtYmVyKG9iai50b3RhbENhc2VzU29sdmVkKSlcbiAgICA6IDA7XG4gIGNvbnN0IGNhc2VTdGFyczogUmVjb3JkPHN0cmluZywgbnVtYmVyPiA9IHt9O1xuICBpZiAob2JqLmNhc2VTdGFycyAmJiB0eXBlb2Ygb2JqLmNhc2VTdGFycyA9PT0gJ29iamVjdCcpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhvYmouY2FzZVN0YXJzKSkge1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZSh2KSkge1xuICAgICAgICBjYXNlU3RhcnNba10gPSBNYXRoLm1heCgwLCBNYXRoLm1pbigzLCBOdW1iZXIodikpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHVubG9ja2VkQ2FzZXM6IHVubG9ja2VkLFxuICAgIGNhc2VTdGFycyxcbiAgICBoaWdoU2NvcmUsXG4gICAgdG90YWxDYXNlc1NvbHZlZFxuICB9O1xufVxuXG5jbGFzcyBHYXZlbE9mUmVhc29uQXBwIHtcbiAgcHJpdmF0ZSBnYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgZGVza1NjZW5lITogRGVza1NjZW5lO1xuICBwcml2YXRlIGF1ZGlvOiBDb3VydHJvb21BdWRpbztcbiAgcHJpdmF0ZSB1aSE6IENvdXJ0cm9vbVVJO1xuXG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGEgPSB7IC4uLkRFRkFVTFRfU0FWRSwgY2FzZVN0YXJzOiB7fSB9O1xuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IEdhbWVQaGFzZSA9ICdzb3J0aW5nJztcbiAgcHJpdmF0ZSBjYXNlSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBjYXNlU2NvcmUgPSAwO1xuICBwcml2YXRlIGNhc2VTdGFycyA9IDM7XG4gIHByaXZhdGUgYWNjdXJhY3lQY3QgPSAxMDA7XG4gIHByaXZhdGUgbWlzdGFrZXMgPSAwO1xuICBwcml2YXRlIGF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBzb3J0ZWRNYXA6IFJlY29yZDxzdHJpbmcsIEV4aGliaXRDYXRlZ29yeT4gPSB7fTtcbiAgcHJpdmF0ZSB3cm9uZ1JlYXNvbmluZ0lkczogc3RyaW5nW10gPSBbXTtcbiAgcHJpdmF0ZSBjb3JyZWN0UmVhc29uaW5nSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGZlZWRiYWNrVGV4dCA9ICdJbnNwZWN0IGVhY2ggZXhoaWJpdCBmb2xkZXIgYW5kIGZpbGUgaXQgaW50byB0aGUgY29ycmVjdCBjb3VydHJvb20gdHJheS4nO1xuICBwcml2YXRlIGZlZWRiYWNrVG9uZTogJ2luZm8nIHwgJ2NvcnJlY3QnIHwgJ3dyb25nJyA9ICdpbmZvJztcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IENvdXJ0cm9vbUF1ZGlvKCk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cblxuICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oU0FWRV9LRVksIERFRkFVTFRfU0FWRSk7XG4gICAgdGhpcy5zYXZlID0gaHlkcmF0ZVNhdmUobG9hZGVkKTtcblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NBVkVfS0VZXTogdGhpcy5zYXZlIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xuXG4gICAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJyk7XG4gICAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgICBpZiAoIWNvbnRhaW5lciB8fCAhdWlSb290KSByZXR1cm47XG5cbiAgICB0aGlzLmRlc2tTY2VuZSA9IG5ldyBEZXNrU2NlbmUoKTtcbiAgICB0aGlzLnVpID0gbmV3IENvdXJ0cm9vbVVJKHVpUm9vdCwge1xuICAgICAgb25TdGFydENvdXJ0OiAoKSA9PiB0aGlzLnN0YXJ0Q291cnQoKSxcbiAgICAgIG9uU2VsZWN0Q2FzZTogKGlkeCkgPT4gdGhpcy5sb2FkQ2FzZShpZHgpLFxuICAgICAgb25Tb3J0RXhoaWJpdDogKGV4SWQsIGNhdCkgPT4gdGhpcy5oYW5kbGVTb3J0RXhoaWJpdChleElkLCBjYXQpLFxuICAgICAgb25TZWxlY3RSZWFzb25pbmc6IChvcHRJZCkgPT4gdGhpcy5oYW5kbGVTZWxlY3RSZWFzb25pbmcob3B0SWQpLFxuICAgICAgb25OZXh0Q2FzZTogKCkgPT4gdGhpcy5uZXh0Q2FzZSgpLFxuICAgICAgb25SZXBsYXlDYXNlOiAoKSA9PiB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4KSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCksXG4gICAgICBvblBpY2t1cENhcmQ6ICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRMb2FkKCk7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFwZXJfcGlja3VwJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICB9LFxuICAgICAgb25VaUNsaWNrOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kTG9hZCgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzFkMGYwYScsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLmRlc2tTY2VuZV1cbiAgICB9KTtcblxuICAgIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICAgIHRoaXMuZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRDb3VydCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZExvYWQoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICBjb25zdCBzdGFydElkeCA9IE1hdGgubWluKHRoaXMuc2F2ZS51bmxvY2tlZENhc2VzIC0gMSwgQ0FTRVMubGVuZ3RoIC0gMSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkQ2FzZShNYXRoLm1heCgwLCBzdGFydElkeCkpO1xuICB9XG5cbiAgcHVibGljIGxvYWRDYXNlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oQ0FTRVMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmNhc2VJbmRleCA9IGNsYW1wZWQ7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5waGFzZSA9ICdzb3J0aW5nJztcbiAgICB0aGlzLmNhc2VTY29yZSA9IDA7XG4gICAgdGhpcy5jYXNlU3RhcnMgPSAzO1xuICAgIHRoaXMuYWNjdXJhY3lQY3QgPSAxMDA7XG4gICAgdGhpcy5taXN0YWtlcyA9IDA7XG4gICAgdGhpcy5hdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5zb3J0ZWRNYXAgPSB7fTtcbiAgICB0aGlzLndyb25nUmVhc29uaW5nSWRzID0gW107XG4gICAgdGhpcy5jb3JyZWN0UmVhc29uaW5nSWQgPSBudWxsO1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID1cbiAgICAgICdQaGFzZSAxOiBEcmFnIG9yIHRhcCBlYWNoIGV4aGliaXQgZm9sZGVyIGludG8gU3Ryb25nIEV2aWRlbmNlLCBXZWFrIEFuZWNkb3RlLCBvciBPZmYtVG9waWMgRGlzdHJhY3Rvci4nO1xuICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ2luZm8nO1xuXG4gICAgLy8gU3RhcnQgc2NhbGVzIHNsaWdodGx5IHRpcHBlZCB0byBzaG93IHVucmVzb2x2ZWQgYnJpZWZcbiAgICB0aGlzLmRlc2tTY2VuZT8uc2V0U2NhbGVUaWx0KC0wLjIyLCAtMC4zKTtcbiAgICB0aGlzLnJlbmRlclVJKCk7XG4gIH1cblxuICBwdWJsaWMgaGFuZGxlU29ydEV4aGliaXQoZXhoaWJpdElkOiBzdHJpbmcsIGNhdGVnb3J5OiBFeGhpYml0Q2F0ZWdvcnkpOiB7IG9rOiBib29sZWFuOyBtZXNzYWdlOiBzdHJpbmcgfSB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRMb2FkKCk7XG4gICAgY29uc3QgY3VycmVudENhc2UgPSBDQVNFU1t0aGlzLmNhc2VJbmRleF07XG4gICAgY29uc3QgZXggPSBjdXJyZW50Q2FzZS5leGhpYml0cy5maW5kKChpdGVtKSA9PiBpdGVtLmlkID09PSBleGhpYml0SWQpO1xuICAgIGlmICghZXggfHwgdGhpcy5waGFzZSAhPT0gJ3NvcnRpbmcnIHx8IHRoaXMuc29ydGVkTWFwW2V4aGliaXRJZF0pIHtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogJycgfTtcbiAgICB9XG5cbiAgICB0aGlzLmF0dGVtcHRzICs9IDE7XG5cbiAgICBpZiAoZXguY2F0ZWdvcnkgPT09IGNhdGVnb3J5KSB7XG4gICAgICB0aGlzLnNvcnRlZE1hcFtleGhpYml0SWRdID0gY2F0ZWdvcnk7XG4gICAgICB0aGlzLmNhc2VTY29yZSArPSAxMDA7XG4gICAgICB0aGlzLnNjb3JlICs9IDEwMDtcbiAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gYCR7ZXguY29kZX0gRmlsZWQgQ29ycmVjdGx5IFx1MjAxNCAke2V4LmNvcnJlY3ROb3RlfWA7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICdjb3JyZWN0JztcblxuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcl9wbGFjZScsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NoaW1lX2NvcnJlY3QnLCB7IHZvbHVtZTogMC43MiwgcmF0ZTogMC45OCArIE9iamVjdC5rZXlzKHRoaXMuc29ydGVkTWFwKS5sZW5ndGggKiAwLjAzIH0pO1xuXG4gICAgICAvLyBQcm9ncmVzc2l2ZWx5IGxldmVsIHRoZSBicmFzcyBzY2FsZXMgdG93YXJkIGJhbGFuY2VkIGFzIGV4aGliaXRzIGFyZSBmaWxlZFxuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSBPYmplY3Qua2V5cyh0aGlzLnNvcnRlZE1hcCkubGVuZ3RoIC8gY3VycmVudENhc2UuZXhoaWJpdHMubGVuZ3RoO1xuICAgICAgY29uc3QgcmVtYWluaW5nVGlsdCA9IC0wLjIyICogKDEgLSBwcm9ncmVzcyAqIDAuNzgpO1xuICAgICAgdGhpcy5kZXNrU2NlbmU/LnNldFNjYWxlVGlsdChyZW1haW5pbmdUaWx0LCAwLjM1KTtcblxuICAgICAgaWYgKE9iamVjdC5rZXlzKHRoaXMuc29ydGVkTWFwKS5sZW5ndGggPT09IGN1cnJlbnRDYXNlLmV4aGliaXRzLmxlbmd0aCkge1xuICAgICAgICB0aGlzLnBoYXNlID0gJ3JlYXNvbmluZyc7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0ID1cbiAgICAgICAgICAnQWxsIGV4aGliaXRzIGZpbGVkISBOb3cgbGluayB5b3VyIFN0cm9uZyBFdmlkZW5jZSB0byB0aGUgUmVhc29uaW5nIFdhcnJhbnQgdGhhdCBwcm92ZXMgdGhlIENsYWltLic7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ2luZm8nO1xuICAgICAgICB0aGlzLmRlc2tTY2VuZT8uc2V0U2NhbGVUaWx0KC0wLjA2LCAwLjIpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICByZXR1cm4geyBvazogdHJ1ZSwgbWVzc2FnZTogdGhpcy5mZWVkYmFja1RleHQgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5taXN0YWtlcyArPSAxO1xuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBgUmVjb25zaWRlciAke2V4LmNvZGV9OiAke2V4Lndyb25nTm90ZX1gO1xuICAgICAgdGhpcy5mZWVkYmFja1RvbmUgPSAnd3JvbmcnO1xuXG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RodWRfd3JvbmcnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuXG4gICAgICAvLyBUaXAgc2NhbGVzIG9mZi1iYWxhbmNlIHdpdGggYSB0YWN0aWxlIHdvYmJsZVxuICAgICAgY29uc3QgdGlsdERpciA9IGNhdGVnb3J5ID09PSAnc3Ryb25nJyA/IDAuMyA6IC0wLjM7XG4gICAgICB0aGlzLmRlc2tTY2VuZT8uc2V0U2NhbGVUaWx0KHRpbHREaXIsIHRpbHREaXIgKiAyLjIpO1xuXG4gICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICByZXR1cm4geyBvazogZmFsc2UsIG1lc3NhZ2U6IHRoaXMuZmVlZGJhY2tUZXh0IH07XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGhhbmRsZVNlbGVjdFJlYXNvbmluZyhvcHRpb25JZDogc3RyaW5nKTogeyBvazogYm9vbGVhbjsgbWVzc2FnZTogc3RyaW5nIH0ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kTG9hZCgpO1xuICAgIGNvbnN0IGN1cnJlbnRDYXNlID0gQ0FTRVNbdGhpcy5jYXNlSW5kZXhdO1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncmVhc29uaW5nJykgcmV0dXJuIHsgb2s6IGZhbHNlLCBtZXNzYWdlOiAnJyB9O1xuXG4gICAgY29uc3Qgb3B0ID0gY3VycmVudENhc2UucmVhc29uaW5nT3B0aW9ucy5maW5kKChvKSA9PiBvLmlkID09PSBvcHRpb25JZCk7XG4gICAgaWYgKCFvcHQpIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogJycgfTtcblxuICAgIHRoaXMuYXR0ZW1wdHMgKz0gMTtcblxuICAgIGlmIChvcHQuaXNDb3JyZWN0KSB7XG4gICAgICB0aGlzLmNvcnJlY3RSZWFzb25pbmdJZCA9IG9wdC5pZDtcbiAgICAgIGNvbnN0IGZpcnN0VHJ5Qm9udXMgPSB0aGlzLndyb25nUmVhc29uaW5nSWRzLmxlbmd0aCA9PT0gMCA/IDIwMCA6IDEwMDtcbiAgICAgIGNvbnN0IGFjY3VyYWN5ID0gTWF0aC5tYXgoNDAsIE1hdGgucm91bmQoKCh0aGlzLmF0dGVtcHRzIC0gdGhpcy5taXN0YWtlcykgLyBNYXRoLm1heCgxLCB0aGlzLmF0dGVtcHRzKSkgKiAxMDApKTtcbiAgICAgIHRoaXMuYWNjdXJhY3lQY3QgPSBhY2N1cmFjeTtcbiAgICAgIHRoaXMuY2FzZVN0YXJzID0gdGhpcy5taXN0YWtlcyA9PT0gMCA/IDMgOiB0aGlzLm1pc3Rha2VzIDw9IDIgPyAyIDogMTtcbiAgICAgIHRoaXMuY2FzZVNjb3JlICs9IGZpcnN0VHJ5Qm9udXMgKyB0aGlzLmNhc2VTdGFycyAqIDUwO1xuICAgICAgdGhpcy5zY29yZSArPSBmaXJzdFRyeUJvbnVzICsgdGhpcy5jYXNlU3RhcnMgKiA1MDtcblxuICAgICAgdGhpcy5mZWVkYmFja1RleHQgPSBvcHQuZmVlZGJhY2s7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9uZSA9ICdjb3JyZWN0JztcblxuICAgICAgLy8gQmFsYW5jZSB0aGUgc2NhbGVzIGFuZCBmaXJlIHRoZSBjZWxlYnJhdG9yeSBjaGltZVxuICAgICAgdGhpcy5kZXNrU2NlbmU/LmNlbGVicmF0ZUJhbGFuY2UoKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc2NhbGVfYmFsYW5jZScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuXG4gICAgICAvLyBVcGRhdGUgJiBwZXJzaXN0IHByb2dyZXNzaW9uXG4gICAgICBjb25zdCBwcmV2U3RhcnMgPSB0aGlzLnNhdmUuY2FzZVN0YXJzW2N1cnJlbnRDYXNlLmlkXSA/PyAwO1xuICAgICAgaWYgKHRoaXMuY2FzZVN0YXJzID4gcHJldlN0YXJzKSB7XG4gICAgICAgIHRoaXMuc2F2ZS5jYXNlU3RhcnNbY3VycmVudENhc2UuaWRdID0gdGhpcy5jYXNlU3RhcnM7XG4gICAgICB9XG4gICAgICB0aGlzLnNhdmUudW5sb2NrZWRDYXNlcyA9IE1hdGgubWF4KHRoaXMuc2F2ZS51bmxvY2tlZENhc2VzLCBNYXRoLm1pbihDQVNFUy5sZW5ndGgsIHRoaXMuY2FzZUluZGV4ICsgMikpO1xuICAgICAgdGhpcy5zYXZlLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgICAgdGhpcy5zYXZlLnRvdGFsQ2FzZXNTb2x2ZWQgPSBPYmplY3Qua2V5cyh0aGlzLnNhdmUuY2FzZVN0YXJzKS5sZW5ndGg7XG4gICAgICB2b2lkIHNhdmVTdGF0ZShTQVZFX0tFWSwgdGhpcy5zYXZlKTtcblxuICAgICAgdGhpcy5yZW5kZXJVSSgpO1xuXG4gICAgICAvLyBUcmlnZ2VyIGRyYW1hdGljIHdvb2RlbiBnYXZlbCBzbGFtIGJlZm9yZSBzaG93aW5nIHRoZSB2ZXJkaWN0IGRlY3JlZVxuICAgICAgdGhpcy5kZXNrU2NlbmU/LnRyaWdnZXJHYXZlbFNsYW0oXG4gICAgICAgICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dhdmVsX3NsYW0nLCB7IHZvbHVtZTogMC45NSB9KTtcbiAgICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKFsyMCwgNDAsIDMwXSk7XG4gICAgICAgIH0sXG4gICAgICAgICgpID0+IHtcbiAgICAgICAgICB0aGlzLnBoYXNlID0gJ3ZlcmRpY3QnO1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3RhbXAnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgICAgICAgICB0aGlzLnJlbmRlclVJKCk7XG4gICAgICAgIH1cbiAgICAgICk7XG5cbiAgICAgIHJldHVybiB7IG9rOiB0cnVlLCBtZXNzYWdlOiBvcHQuZmVlZGJhY2sgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5taXN0YWtlcyArPSAxO1xuICAgICAgaWYgKCF0aGlzLndyb25nUmVhc29uaW5nSWRzLmluY2x1ZGVzKG9wdC5pZCkpIHtcbiAgICAgICAgdGhpcy53cm9uZ1JlYXNvbmluZ0lkcy5wdXNoKG9wdC5pZCk7XG4gICAgICB9XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IG9wdC5mZWVkYmFjaztcbiAgICAgIHRoaXMuZmVlZGJhY2tUb25lID0gJ3dyb25nJztcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGh1ZF93cm9uZycsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxOCk7XG4gICAgICB0aGlzLmRlc2tTY2VuZT8uc2V0U2NhbGVUaWx0KC0wLjI2LCAtMC45KTtcbiAgICAgIHRoaXMucmVuZGVyVUkoKTtcbiAgICAgIHJldHVybiB7IG9rOiBmYWxzZSwgbWVzc2FnZTogb3B0LmZlZWRiYWNrIH07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBuZXh0Q2FzZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICBpZiAodGhpcy5jYXNlSW5kZXggPCBDQVNFUy5sZW5ndGggLSAxKSB7XG4gICAgICB0aGlzLmxvYWRDYXNlKHRoaXMuY2FzZUluZGV4ICsgMSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJVSSgpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnJlbmRlcih7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBjYXNlczogQ0FTRVMsXG4gICAgICBjYXNlSW5kZXg6IHRoaXMuY2FzZUluZGV4LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBjYXNlU2NvcmU6IHRoaXMuY2FzZVNjb3JlLFxuICAgICAgY2FzZVN0YXJzOiB0aGlzLmNhc2VTdGFycyxcbiAgICAgIGFjY3VyYWN5UGN0OiB0aGlzLmFjY3VyYWN5UGN0LFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXMsXG4gICAgICBzb3J0ZWRNYXA6IHRoaXMuc29ydGVkTWFwLFxuICAgICAgd3JvbmdSZWFzb25pbmdJZHM6IHRoaXMud3JvbmdSZWFzb25pbmdJZHMsXG4gICAgICBjb3JyZWN0UmVhc29uaW5nSWQ6IHRoaXMuY29ycmVjdFJlYXNvbmluZ0lkLFxuICAgICAgZmVlZGJhY2tUZXh0OiB0aGlzLmZlZWRiYWNrVGV4dCxcbiAgICAgIGZlZWRiYWNrVG9uZTogdGhpcy5mZWVkYmFja1RvbmUsXG4gICAgICBzYXZlOiB0aGlzLnNhdmUsXG4gICAgICBpc011dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGN1cnJlbnRDYXNlID0gQ0FTRVNbdGhpcy5jYXNlSW5kZXhdO1xuICAgIGNvbnN0IHRvdGFsU3RhcnMgPSBPYmplY3QudmFsdWVzKHRoaXMuc2F2ZS5jYXNlU3RhcnMpLnJlZHVjZSgoYSwgYikgPT4gYSArIGIsIDApO1xuICAgIGNvbnN0IHJhbmsgPVxuICAgICAgdG90YWxTdGFycyA+PSAxM1xuICAgICAgICA/ICdDaGllZiBBcHBlbGxhdGUgSnVzdGljZSdcbiAgICAgICAgOiB0b3RhbFN0YXJzID49IDhcbiAgICAgICAgICA/ICdTZW5pb3IgQ2lyY3VpdCBKdWRnZSdcbiAgICAgICAgICA6IHRvdGFsU3RhcnMgPj0gM1xuICAgICAgICAgICAgPyAnQXNzb2NpYXRlIE1hZ2lzdHJhdGUnXG4gICAgICAgICAgICA6ICdKdW5pb3IgQXBwZWxsYXRlIEp1ZGdlJztcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBjYXNlSW5kZXg6IHRoaXMuY2FzZUluZGV4LFxuICAgICAgY2FzZUlkOiBjdXJyZW50Q2FzZS5pZCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDEsIDMgLSBNYXRoLm1pbigyLCB0aGlzLm1pc3Rha2VzKSksXG4gICAgICBtaXN0YWtlczogdGhpcy5taXN0YWtlcyxcbiAgICAgIHNvcnRlZENvdW50OiBPYmplY3Qua2V5cyh0aGlzLnNvcnRlZE1hcCkubGVuZ3RoLFxuICAgICAgdG90YWxFeGhpYml0czogY3VycmVudENhc2UuZXhoaWJpdHMubGVuZ3RoLFxuICAgICAgc2NhbGVUaWx0OiBOdW1iZXIoKHRoaXMuZGVza1NjZW5lPy5nZXRTY2FsZVRpbHQoKSA/PyAwKS50b0ZpeGVkKDMpKSxcbiAgICAgIHVubG9ja2VkQ2FzZXM6IHRoaXMuc2F2ZS51bmxvY2tlZENhc2VzLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHJhbmssXG4gICAgICAgIGNhc2VzU29sdmVkOiB0aGlzLnNhdmUudG90YWxDYXNlc1NvbHZlZCxcbiAgICAgICAgc3RhcnNFYXJuZWQ6IHRvdGFsU3RhcnNcbiAgICAgIH1cbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzZWxmLmJ1aWxkU3RhdGVTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5kZXNrU2NlbmU/LnNpbVN0ZXAoZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5nYW1lPy5zY2VuZS5wYXVzZSgnRGVza1NjZW5lJyk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzZWxmLmdhbWU/LnNjZW5lLnJlc3VtZSgnRGVza1NjZW5lJyk7XG4gICAgICB9LFxuICAgICAgc3RhcnRDYXNlKGNhc2VJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIHNlbGYubG9hZENhc2UoY2FzZUluZGV4KTtcbiAgICAgIH0sXG4gICAgICBzb3J0RXhoaWJpdChleGhpYml0SWQ6IHN0cmluZywgY2F0ZWdvcnk6IEV4aGliaXRDYXRlZ29yeSk6IGJvb2xlYW4ge1xuICAgICAgICByZXR1cm4gc2VsZi5oYW5kbGVTb3J0RXhoaWJpdChleGhpYml0SWQsIGNhdGVnb3J5KS5vaztcbiAgICAgIH0sXG4gICAgICBzZWxlY3RSZWFzb25pbmcob3B0aW9uSWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgICAgICByZXR1cm4gc2VsZi5oYW5kbGVTZWxlY3RSZWFzb25pbmcob3B0aW9uSWQpLm9rO1xuICAgICAgfVxuICAgIH07XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IEdhdmVsT2ZSZWFzb25BcHAoKTtcbnZvaWQgYXBwLmJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENhc2VEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDQVNFUzogQ2FzZURhdGFbXSA9IFtcbiAge1xuICAgIGlkOiAnY2FzZV8wMV9jYWZldGVyaWEnLFxuICAgIG51bWJlcjogMSxcbiAgICB0aXRsZTogJ1RoZSBDYWZldGVyaWEgUGV0aXRpb24nLFxuICAgIHRpZXJMYWJlbDogJ0FwcGVsbGF0ZSBUaWVyIEknLFxuICAgIGNsYWltOiAnU2Nob29sIGx1bmNoZXMgc2hvdWxkIGluY2x1ZGUgYSBkYWlseSBwbGFudC1iYXNlZCBlbnRyXHUwMEU5ZSBvcHRpb24uJyxcbiAgICBleGhpYml0czogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxX2V4X2EnLFxuICAgICAgICBjb2RlOiAnRVgtQScsXG4gICAgICAgIHNvdXJjZTogJ1N0dWRlbnQgTGV0dGVyJyxcbiAgICAgICAgdGV4dDogJ0xhc3QgVGhhbmtzZ2l2aW5nIG15IGdyYW5kbW90aGVyIHRlYXJlZCB1cCB3aGVuIEkgY29va2VkIGhlciBsZW50aWwgc291cCwgYW5kIEkgZmVsdCBzbyBwcm91ZCBzaGFyaW5nIG91ciBmYW1pbHkgdHJhZGl0aW9uIHdpdGggZXZlcnlvbmUgYXQgdGhlIHRhYmxlLicsXG4gICAgICAgIGNhdGVnb3J5OiAnYW5lY2RvdGUnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ1Nwb3R0ZWQgdGhlIGVtb3Rpb25hbCBhcHBlYWwhIFRvdWNoaW5nIHBlcnNvbmFsIHN0b3JpZXMgbGFjayBicm9hZGVyIGZhY3R1YWwgYmFja2luZy4nLFxuICAgICAgICB3cm9uZ05vdGU6ICdUaGlzIGhlYXJ0d2FybWluZyBmYW1pbHkgbWVtb3J5IGFwcGVhbHMgdG8gZW1vdGlvbiByYXRoZXIgdGhhbiBicm9hZCBkYXRhIFx1MjAxNCBmaWxlIHVuZGVyIFdlYWsgQW5lY2RvdGUuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9leF9iJyxcbiAgICAgICAgY29kZTogJ0VYLUInLFxuICAgICAgICBzb3VyY2U6ICdEaXN0cmljdCBOdXRyaXRpb24gQXVkaXQnLFxuICAgICAgICB0ZXh0OiAnQSAyMDI0IGRpc3RyaWN0IHBpbG90IGFjcm9zcyAxMiBtaWRkbGUgc2Nob29scyBmb3VuZCB0aGF0IGFkZGluZyBhIGRhaWx5IHBsYW50LWJhc2VkIGVudHJcdTAwRTllIGluY3JlYXNlZCB2ZWdldGFibGUgY29uc3VtcHRpb24gYnkgMzElIGFuZCBjdXQgZm9vZCB3YXN0ZSBieSAxOCUuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzdHJvbmcnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ1ZlcmlmaWVkIGRpc3RyaWN0LXdpZGUgZGF0YSBkaXJlY3RseSBzdXBwb3J0cyB0aGUgY2FmZXRlcmlhIGNsYWltLicsXG4gICAgICAgIHdyb25nTm90ZTogJ0xvb2sgY2xvc2VseTogdGhpcyBpcyBtZWFzdXJlZCBwaWxvdCBkYXRhIGZyb20gMTIgc2Nob29scyBkaXJlY3RseSBwcm92aW5nIHRoZSBjbGFpbSBcdTIwMTQgZmlsZSB1bmRlciBTdHJvbmcgRXZpZGVuY2UuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9leF9jJyxcbiAgICAgICAgY29kZTogJ0VYLUMnLFxuICAgICAgICBzb3VyY2U6ICdUcmFuc2l0IE5vdGljZScsXG4gICAgICAgIHRleHQ6ICdUaGUgZGlzdHJpY3RcdTIwMTlzIGFmdGVybm9vbiBidXMgcm91dGVzIHdlcmUgYWRqdXN0ZWQgYnkgdGVuIG1pbnV0ZXMgdGhpcyBzZW1lc3RlciB0byByZWR1Y2UgdHJhZmZpYyBuZWFyIE9hayBTdHJlZXQuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgY29ycmVjdE5vdGU6ICdHb29kIGV5ZSBcdTIwMTQgYnVzIHNjaGVkdWxlcyBoYXZlIG5vdGhpbmcgdG8gZG8gd2l0aCBjYWZldGVyaWEgZW50clx1MDBFOWVzLicsXG4gICAgICAgIHdyb25nTm90ZTogJ0J1cyByb3V0ZSB0aW1pbmcgZG9lc25cdTIwMTl0IHJlbGF0ZSB0byBzY2hvb2wgbHVuY2ggbWVudXMgYXQgYWxsIFx1MjAxNCBmaWxlIHVuZGVyIE9mZi1Ub3BpYyBEaXN0cmFjdG9yLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzFfZXhfZCcsXG4gICAgICAgIGNvZGU6ICdFWC1EJyxcbiAgICAgICAgc291cmNlOiAnSGFsbHdheSBJbnRlcnZpZXcnLFxuICAgICAgICB0ZXh0OiAnTXkgYmVzdCBmcmllbmQgdHJpZWQgYSB2ZWdnaWUgd3JhcCBvbmNlIGF0IGEgc3VtbWVyIGNhbXAgYW5kIHNhaWQgaXQgdGFzdGVkIHdheSBiZXR0ZXIgdGhhbiB0aGUgcmVndWxhciBzYW5kd2ljaGVzIHRoZXJlLicsXG4gICAgICAgIGNhdGVnb3J5OiAnYW5lY2RvdGUnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ0NvcnJlY3QgXHUyMDE0IG9uZSBmcmllbmRcdTIwMTlzIHNpbmdsZSBleHBlcmllbmNlIGlzIGFuIHVudmVyaWZpZWQgYW5lY2RvdGUuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnQSBzaW5nbGUgZnJpZW5kXHUyMDE5cyBjYXN1YWwgb3BpbmlvbiBpc25cdTIwMTl0IHZlcmlmaWVkIGV2aWRlbmNlIFx1MjAxNCBmaWxlIHVuZGVyIFdlYWsgQW5lY2RvdGUuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgcmVhc29uaW5nT3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MxX3IxJyxcbiAgICAgICAgbGFiZWw6ICdXYXJyYW50IEEnLFxuICAgICAgICB0ZXh0OiAnU2Nob29scyBzaG91bGQgZGVmaW5pdGVseSBzZXJ2ZSBhIHBsYW50LWJhc2VkIGVudHJcdTAwRTllIGV2ZXJ5IHNpbmdsZSBkYXkgYmVjYXVzZSBzdHVkZW50cyBkZXNlcnZlIHBsYW50LWJhc2VkIGx1bmNoZXMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdDaXJjdWxhciByZXN0YXRlbWVudDogdGhpcyByZXBlYXRzIHRoZSBjbGFpbSB3aXRob3V0IGV4cGxhaW5pbmcgaG93IHRoZSBldmlkZW5jZSBwcm92ZXMgaXQuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMV9yMicsXG4gICAgICAgIGxhYmVsOiAnV2FycmFudCBCJyxcbiAgICAgICAgdGV4dDogJ0JlY2F1c2UgdGhlIHBpbG90IHByb3ZlZCBwbGFudC1iYXNlZCBlbnRyXHUwMEU5ZXMgYm9vc3Qgc3R1ZGVudCBudXRyaXRpb24gd2hpbGUgY3V0dGluZyBjb3N0bHkgZm9vZCB3YXN0ZSwgb2ZmZXJpbmcgb25lIGRhaWx5IGRpcmVjdGx5IGFkdmFuY2VzIHRoZSBzY2hvb2wgbWVhbCBwcm9ncmFtXHUyMDE5cyBjb3JlIGdvYWxzLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdTb3VuZCBqdWRpY2lhbCByZWFzb25pbmchIFlvdSBleHBsYWluZWQgd2h5IHRoZSBudXRyaXRpb24gYW5kIHdhc3RlIGRhdGEgcHJvdmVzIHRoZSBjbGFpbS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MxX3IzJyxcbiAgICAgICAgbGFiZWw6ICdXYXJyYW50IEMnLFxuICAgICAgICB0ZXh0OiAnU2luY2UgMzElIG1vcmUgdmVnZXRhYmxlcyB3ZXJlIGVhdGVuLCBldmVyeSBzdHVkZW50IGluIHRoZSBkaXN0cmljdCB3aWxsIGltbWVkaWF0ZWx5IGJlY29tZSBhIHZlZ2V0YXJpYW4gYnkgbmV4dCBzZW1lc3Rlci4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ1Vuc3VwcG9ydGVkIGxlYXA6IHRoZSBldmlkZW5jZSBzaG93cyBoaWdoZXIgdmVnZXRhYmxlIGludGFrZSwgbm90IHRoYXQgZXZlcnlvbmUgd2lsbCBiZWNvbWUgdmVnZXRhcmlhbi4nXG4gICAgICB9XG4gICAgXVxuICB9LFxuICB7XG4gICAgaWQ6ICdjYXNlXzAyX2xpYnJhcnknLFxuICAgIG51bWJlcjogMixcbiAgICB0aXRsZTogJ1RoZSBPdmVyZHVlIExlZGdlcicsXG4gICAgdGllckxhYmVsOiAnQXBwZWxsYXRlIFRpZXIgSUknLFxuICAgIGNsYWltOiAnUHVibGljIGxpYnJhcmllcyBzaG91bGQgZWxpbWluYXRlIGxhdGUtcmV0dXJuIGZpbmVzIG9uIGJvcnJvd2VkIGJvb2tzLicsXG4gICAgZXhoaWJpdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9leF9hJyxcbiAgICAgICAgY29kZTogJ0VYLUEnLFxuICAgICAgICBzb3VyY2U6ICdDb21tdW5pdHkgQ29sdW1uJyxcbiAgICAgICAgdGV4dDogJ0kgc3RpbGwgcmVtZW1iZXIgY2x1dGNoaW5nIGEgY3J1bXBsZWQgZG9sbGFyIGJpbGwgYXQgYWdlIG5pbmUsIGZpZ2h0aW5nIGJhY2sgdGVhcnMgYmVjYXVzZSBteSBkb2ctZWFyZWQgbXlzdGVyeSBub3ZlbCB3YXMgdGhyZWUgZGF5cyBsYXRlLicsXG4gICAgICAgIGNhdGVnb3J5OiAnYW5lY2RvdGUnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ05pY2VseSBjYXVnaHQgXHUyMDE0IGEgcG9pZ25hbnQgY2hpbGRob29kIG1lbW9yeSBpcyBhbiBlbW90aW9uYWwgYXBwZWFsLCBub3QgZW1waXJpY2FsIHByb29mLicsXG4gICAgICAgIHdyb25nTm90ZTogJ01vdmluZyBhcyB0aGF0IGNoaWxkaG9vZCBzdG9yeSBpcywgb25lIGVtb3Rpb25hbCBtZW1vcnkgY2Fubm90IHByb3ZlIGEgY2l0eXdpZGUgcG9saWN5IFx1MjAxNCBmaWxlIHVuZGVyIFdlYWsgQW5lY2RvdGUuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjMl9leF9iJyxcbiAgICAgICAgY29kZTogJ0VYLUInLFxuICAgICAgICBzb3VyY2U6ICdDaXR5IEFyY2hpdmUgRmFjdCcsXG4gICAgICAgIHRleHQ6ICdUaGUgbWFpbiBsaWJyYXJ5XHUyMDE5cyBsaW1lc3RvbmUgcm90dW5kYSB3YXMgcmVub3ZhdGVkIGluIDE5OTggYW5kIGZlYXR1cmVzIHR3ZWx2ZSBhcmNoZWQgc2t5bGlnaHRzLicsXG4gICAgICAgIGNhdGVnb3J5OiAnZGlzdHJhY3RvcicsXG4gICAgICAgIGNvcnJlY3ROb3RlOiAnSXJyZWxldmFudCBhcmNoaXRlY3R1cmFsIHRyaXZpYSBwcm9wZXJseSBkaXNtaXNzZWQgYXMgYSBkaXN0cmFjdG9yLicsXG4gICAgICAgIHdyb25nTm90ZTogJ0J1aWxkaW5nIGFyY2hpdGVjdHVyZSBkb2Vzblx1MjAxOXQgYWRkcmVzcyBvdmVyZHVlIGZpbmUgcG9saWN5IFx1MjAxNCBmaWxlIHVuZGVyIE9mZi1Ub3BpYyBEaXN0cmFjdG9yLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfZXhfYycsXG4gICAgICAgIGNvZGU6ICdFWC1DJyxcbiAgICAgICAgc291cmNlOiAnTXVuaWNpcGFsIExpYnJhcnkgU3R1ZHknLFxuICAgICAgICB0ZXh0OiAnQWZ0ZXIgQ2hpY2FnbyBhbmQgU2FuIERpZWdvIGVuZGVkIG92ZXJkdWUgZmluZXMsIG92ZXJkdWUgYm9vayByZXR1cm5zIHJvc2UgYnkgMjQwJSBhbmQgYWN0aXZlIHlvdXRoIGxpYnJhcnkgY2FyZHMgZ3JldyBieSAxNSUgd2l0aGluIG9uZSB5ZWFyLicsXG4gICAgICAgIGNhdGVnb3J5OiAnc3Ryb25nJyxcbiAgICAgICAgY29ycmVjdE5vdGU6ICdDb25jcmV0ZSBtdWx0aS1jaXR5IGNpcmN1bGF0aW9uIHN0YXRpc3RpY3MgZGlyZWN0bHkgYmFjayB0aGUgY2xhaW0uJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnVGhpcyBjaXRlcyBtZWFzdXJhYmxlIHJldHVybiBhbmQgY2FyZGhvbGRlciBnYWlucyBmcm9tIHJlYWwgY2l0aWVzIFx1MjAxNCBmaWxlIHVuZGVyIFN0cm9uZyBFdmlkZW5jZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MyX2V4X2QnLFxuICAgICAgICBjb2RlOiAnRVgtRCcsXG4gICAgICAgIHNvdXJjZTogJ05laWdoYm9yaG9vZCBGb3J1bScsXG4gICAgICAgIHRleHQ6ICdNeSBuZWlnaGJvciBzd2VhcnMgaGUgcmVhZHMgZmFzdGVyIHdoZW5ldmVyIGhlIGRvZXNuXHUyMDE5dCBoYXZlIHRvIHdvcnJ5IGFib3V0IGR1ZSBkYXRlcyBvbiBoaXMgY2FsZW5kYXIuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdhbmVjZG90ZScsXG4gICAgICAgIGNvcnJlY3ROb3RlOiAnQ29ycmVjdCBcdTIwMTQgb25lIG5laWdoYm9yXHUyMDE5cyBwZXJzb25hbCBoYWJpdCBpcyBhIHdlYWsgYW5lY2RvdGUuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnT25lIHBlcnNvblx1MjAxOXMgY2FzdWFsIHJlbWFyayBsYWNrcyB2ZXJpZmllZCBkYXRhIFx1MjAxNCBmaWxlIHVuZGVyIFdlYWsgQW5lY2RvdGUuJ1xuICAgICAgfVxuICAgIF0sXG4gICAgcmVhc29uaW5nT3B0aW9uczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2MyX3IxJyxcbiAgICAgICAgbGFiZWw6ICdXYXJyYW50IEEnLFxuICAgICAgICB0ZXh0OiAnQ2hpY2FnbyBhbmQgU2FuIERpZWdvIHNhdyBhIDI0MCUgaW5jcmVhc2UgaW4gcmV0dXJucyBhbmQgYSAxNSUgcmlzZSBpbiB5b3V0aCBjYXJkcyBhZnRlciBlbmRpbmcgZmluZXMuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdFdmlkZW5jZSByZXN0YXRlbWVudDogdGhpcyBvbmx5IHJlcGVhdHMgdGhlIHN0YXRpc3RpY3Mgd2l0aG91dCBleHBsYWluaW5nIHdoeSB0aGV5IGp1c3RpZnkgdGhlIGNsYWltLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfcjInLFxuICAgICAgICBsYWJlbDogJ1dhcnJhbnQgQicsXG4gICAgICAgIHRleHQ6ICdCZWNhdXNlIGxpYnJhcmllcyBlbmRlZCBmaW5lcywgY2l0aWVzIG5vIGxvbmdlciBuZWVkIHRvIHNwZW5kIGFueSB0YXggZG9sbGFycyBidXlpbmcgbmV3IGJvb2tzLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnTG9naWNhbCBvdmVycmVhY2g6IGhpZ2hlciBib29rIHJldHVybnMgZG8gbm90IGVsaW1pbmF0ZSB0aGUgbmVlZCB0byBmdW5kIG5ldyBsaWJyYXJ5IGNvbGxlY3Rpb25zLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzJfcjMnLFxuICAgICAgICBsYWJlbDogJ1dhcnJhbnQgQycsXG4gICAgICAgIHRleHQ6ICdFbGltaW5hdGluZyBmaW5lcyB3b3JrcyBiZWNhdXNlIHJlbW92aW5nIGZpbmFuY2lhbCBmZWFyIGVuY291cmFnZXMgcGF0cm9ucyB0byByZXR1cm4gb3ZlcmR1ZSBib29rcyBhbmQga2VlcHMgeW91bmcgcmVhZGVycyBlbmdhZ2VkLCBmdWxmaWxsaW5nIGEgcHVibGljIGxpYnJhcnlcdTIwMTlzIG1pc3Npb24gb2Ygb3BlbiBhY2Nlc3MuJyxcbiAgICAgICAgaXNDb3JyZWN0OiB0cnVlLFxuICAgICAgICBmZWVkYmFjazogJ0NyaXNwIHdhcnJhbnQhIFlvdSBjb25uZWN0ZWQgdGhlIHJldHVybi1yYXRlIGFuZCB5b3V0aC1jYXJkIGRhdGEgZGlyZWN0bHkgdG8gd2h5IHRoZSBwb2xpY3kgc3VjY2VlZHMuJ1xuICAgICAgfVxuICAgIF1cbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8wM19wYXJrcycsXG4gICAgbnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnU2hhZGUgT3ZlciBBc3BoYWx0JyxcbiAgICB0aWVyTGFiZWw6ICdBcHBlbGxhdGUgVGllciBJSUknLFxuICAgIGNsYWltOiAnQ2l0aWVzIHNob3VsZCBjb252ZXJ0IHVuZGVydXNlZCBkb3dudG93biBwYXJraW5nIGxvdHMgaW50byBzaGFkZWQgcG9ja2V0IHBhcmtzLicsXG4gICAgZXhoaWJpdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19leF9hJyxcbiAgICAgICAgY29kZTogJ0VYLUEnLFxuICAgICAgICBzb3VyY2U6ICdPcGVuLU1pYyBUZXN0aW1vbnknLFxuICAgICAgICB0ZXh0OiAnV2hlbiBteSBncmFuZGZhdGhlciBwYXNzZWQgYXdheSwgc2l0dGluZyBiZW5lYXRoIGEgcXVpZXQgb2FrIHRyZWUgd2FzIHRoZSBvbmx5IHBsYWNlIG15IGZhbWlseSBjb3VsZCBicmVhdGhlIGFuZCByZW1lbWJlciBoaXMgZ2VudGxlIGxhdWdoLicsXG4gICAgICAgIGNhdGVnb3J5OiAnYW5lY2RvdGUnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ1NoYXJwIGp1ZGdtZW50IFx1MjAxNCBkZWVwbHkgaGVhcnRmZWx0LCB5ZXQgYW4gZW1vdGlvbmFsIGFwcGVhbCByYXRoZXIgdGhhbiBjaXZpYyBldmlkZW5jZS4nLFxuICAgICAgICB3cm9uZ05vdGU6ICdUaGlzIG1vdmluZyB0cmlidXRlIHR1Z3MgYXQgdGhlIGhlYXJ0c3RyaW5ncyBidXQgb2ZmZXJzIG5vIGNpdHktcGxhbm5pbmcgcHJvb2YgXHUyMDE0IGZpbGUgdW5kZXIgV2VhayBBbmVjZG90ZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX2V4X2InLFxuICAgICAgICBjb2RlOiAnRVgtQicsXG4gICAgICAgIHNvdXJjZTogJ1VyYmFuIENsaW1hdGUgUmVwb3J0JyxcbiAgICAgICAgdGV4dDogJ1RoZXJtYWwgc2F0ZWxsaXRlIG1lYXN1cmVtZW50cyBzaG93IHRyZWUtc2hhZGVkIHBvY2tldCBwYXJrcyBjb29sIHN1cnJvdW5kaW5nIGNpdHkgYmxvY2tzIGJ5IHVwIHRvIDdcdTAwQjBGIGNvbXBhcmVkIHRvIGFkamFjZW50IGJsYWNrdG9wIHBhcmtpbmcgbG90cy4nLFxuICAgICAgICBjYXRlZ29yeTogJ3N0cm9uZycsXG4gICAgICAgIGNvcnJlY3ROb3RlOiAnVmVyaWZpZWQgdGhlcm1hbCBtZWFzdXJlbWVudHMgZGlyZWN0bHkgc3VwcG9ydCBjb252ZXJ0aW5nIGFzcGhhbHQgdG8gc2hhZGUuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnU2F0ZWxsaXRlIHRlbXBlcmF0dXJlIGRhdGEgZGlyZWN0bHkgcHJvdmVzIGEgbWVhc3VyYWJsZSBiZW5lZml0IFx1MjAxNCBmaWxlIHVuZGVyIFN0cm9uZyBFdmlkZW5jZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX2V4X2MnLFxuICAgICAgICBjb2RlOiAnRVgtQycsXG4gICAgICAgIHNvdXJjZTogJ0hpZ2h3YXkgQnVsbGV0aW4nLFxuICAgICAgICB0ZXh0OiAnSW50ZXJzdGF0ZSB0b2xsIGJyaWRnZXMgb3V0c2lkZSB0aGUgY291bnR5IHN3aXRjaGVkIHRvIGVsZWN0cm9uaWMgbGljZW5zZS1wbGF0ZSByZWFkZXJzIGxhc3QgYXV0dW1uLicsXG4gICAgICAgIGNhdGVnb3J5OiAnZGlzdHJhY3RvcicsXG4gICAgICAgIGNvcnJlY3ROb3RlOiAnT2ZmLXRvcGljIGhpZ2h3YXkgYnVsbGV0aW4gY2xlYW5seSBmaWx0ZXJlZCBvdXQuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnQ291bnR5IGhpZ2h3YXkgdG9sbHMgYXJlIHVucmVsYXRlZCB0byBkb3dudG93biBwYXJraW5nIGxvdHMgXHUyMDE0IGZpbGUgdW5kZXIgT2ZmLVRvcGljIERpc3RyYWN0b3IuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19leF9kJyxcbiAgICAgICAgY29kZTogJ0VYLUQnLFxuICAgICAgICBzb3VyY2U6ICdTdG9ybXdhdGVyIEVuZ2luZWVyaW5nIExvZycsXG4gICAgICAgIHRleHQ6ICdSZXBsYWNpbmcgYSBxdWFydGVyLWFjcmUgb2YgaW1wZXJ2aW91cyBhc3BoYWx0IHdpdGggbmF0aXZlIHNvaWwgYW5kIHRyZWVzIGFic29yYnMgcm91Z2hseSAxOCwwMDAgZ2FsbG9ucyBvZiByYWlud2F0ZXIgcGVyIHN0b3JtLCByZWR1Y2luZyBzdHJlZXQgZmxvb2RpbmcuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzdHJvbmcnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ1NvbGlkIGVuZ2luZWVyaW5nIGRhdGEgcHJvdmlkaW5nIGEgc2Vjb25kIHN0cm9uZyBwaWxsYXIgZm9yIHRoZSBjbGFpbS4nLFxuICAgICAgICB3cm9uZ05vdGU6ICdRdWFudGlmaWVkIHN0b3Jtd2F0ZXIgYWJzb3JwdGlvbiBkYXRhIGRpcmVjdGx5IHN1cHBvcnRzIHRoZSBjbGFpbSBcdTIwMTQgZmlsZSB1bmRlciBTdHJvbmcgRXZpZGVuY2UuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19leF9lJyxcbiAgICAgICAgY29kZTogJ0VYLUUnLFxuICAgICAgICBzb3VyY2U6ICdTaG9wcGVyIENvbW1lbnQnLFxuICAgICAgICB0ZXh0OiAnSSB3YWxrZWQgcGFzdCB0aGUgVGhpcmQgU3RyZWV0IGxvdCBvbiBUdWVzZGF5IGFuZCB0aG91Z2h0IGl0IGxvb2tlZCBwcmV0dHkgZ2xvb215IGNvbXBhcmVkIHRvIHRoZSBmbG93ZXIgc2hvcC4nLFxuICAgICAgICBjYXRlZ29yeTogJ2FuZWNkb3RlJyxcbiAgICAgICAgY29ycmVjdE5vdGU6ICdQZXJzb25hbCBpbXByZXNzaW9uIGNvcnJlY3RseSBmaWxlZCBhcyBXZWFrIEFuZWNkb3RlLicsXG4gICAgICAgIHdyb25nTm90ZTogJ0Egc2luZ2xlIHBhc3NlcmJ5XHUyMDE5cyBjYXN1YWwgaW1wcmVzc2lvbiBsYWNrcyBmYWN0dWFsIGJhY2tpbmcgXHUyMDE0IGZpbGUgdW5kZXIgV2VhayBBbmVjZG90ZS4nXG4gICAgICB9XG4gICAgXSxcbiAgICByZWFzb25pbmdPcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzNfcjEnLFxuICAgICAgICBsYWJlbDogJ1dhcnJhbnQgQScsXG4gICAgICAgIHRleHQ6ICdUcmFuc2Zvcm1pbmcgaWRsZSBhc3BoYWx0IGludG8gZ3JlZW4gY2Fub3B5IHNvbHZlcyB0d28gdXJnZW50IHVyYmFuIGhhemFyZHMgYXQgb25jZVx1MjAxNGxvd2VyaW5nIGRhbmdlcm91cyBzdW1tZXIgaGVhdCBhbmQgYWJzb3JiaW5nIGZsb29kd2F0ZXJzXHUyMDE0ZGVsaXZlcmluZyBmYXIgZ3JlYXRlciBwdWJsaWMgdmFsdWUgdGhhbiBlbXB0eSBwYXZlbWVudC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnRXhlbXBsYXJ5IHdhcnJhbnQhIEl0IHN5bnRoZXNpemVzIGJvdGggU3Ryb25nIEV2aWRlbmNlIGV4aGliaXRzIHRvIHByb3ZlIHdoeSBjaXRpZXMgYmVuZWZpdC4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2MzX3IyJyxcbiAgICAgICAgbGFiZWw6ICdXYXJyYW50IEInLFxuICAgICAgICB0ZXh0OiAnUG9ja2V0IHBhcmtzIGFyZSBtdWNoIHByZXR0aWVyIHRoYW4gcGFya2luZyBsb3RzLCBhbmQgZXZlcnkgY2l0eSBzaG91bGQgYnVpbGQgdGhlbSByaWdodCBhd2F5LicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnT3BpbmlvbmF0ZWQgcmVzdGF0ZW1lbnQ6IHJlbGllcyBvbiBwZXJzb25hbCB0YXN0ZSBpbnN0ZWFkIG9mIGxpbmtpbmcgdGhlIGNvb2xpbmcgYW5kIGZsb29kIGRhdGEuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjM19yMycsXG4gICAgICAgIGxhYmVsOiAnV2FycmFudCBDJyxcbiAgICAgICAgdGV4dDogJ0JlY2F1c2UgdHJlZXMgY29vbCBibG9ja3MgYnkgN1x1MDBCMEYsIGRvd250b3duIGJ1aWxkaW5ncyB3aWxsIG5ldmVyIG5lZWQgYWlyIGNvbmRpdGlvbmluZyBvciBzdG9ybSBkcmFpbnMgYWdhaW4uJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdFeGFnZ2VyYXRlZCBsZWFwOiByZWR1Y2luZyBoZWF0IGFuZCBydW5vZmYgaGVscHMsIGJ1dCBkb2VzIG5vdCBlbGltaW5hdGUgYWxsIGluZnJhc3RydWN0dXJlIG5lZWRzLidcbiAgICAgIH1cbiAgICBdXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nhc2VfMDRfYmVsbCcsXG4gICAgbnVtYmVyOiA0LFxuICAgIHRpdGxlOiAnTGF0ZXIgRmlyc3QgQmVsbCcsXG4gICAgdGllckxhYmVsOiAnQXBwZWxsYXRlIFRpZXIgSVYnLFxuICAgIGNsYWltOiAnTWlkZGxlIHNjaG9vbHMgc2hvdWxkIHN0YXJ0IGNsYXNzZXMgbm8gZWFybGllciB0aGFuIDg6MzAgYS5tLicsXG4gICAgZXhoaWJpdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9leF9hJyxcbiAgICAgICAgY29kZTogJ0VYLUEnLFxuICAgICAgICBzb3VyY2U6ICdQYXJlbnQgRWRpdG9yaWFsJyxcbiAgICAgICAgdGV4dDogJ0V2ZXJ5IGRhcmsgd2ludGVyIG1vcm5pbmcsIHdhdGNoaW5nIG15IGV4aGF1c3RlZCBzZXZlbnRoLWdyYWRlciB0cnVkZ2UgdG8gdGhlIGNvbGQgY3VyYiBpbiB0ZWFycyBicmVha3MgbXkgaGVhcnQgYXMgYSBtb3RoZXIuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdhbmVjZG90ZScsXG4gICAgICAgIGNvcnJlY3ROb3RlOiAnV2VsbCBzcG90dGVkIFx1MjAxNCB2aXZpZCBlbW90aW9uYWwgYXBwZWFsLCBidXQgYSBzaW5nbGUgaG91c2Vob2xkXHUyMDE5cyBtb3JuaW5nIGlzIGFuZWNkb3RhbC4nLFxuICAgICAgICB3cm9uZ05vdGU6ICdUaGlzIGVtb3Rpb25hbCBzY2VuZSBmZWVscyBwZXJzdWFzaXZlLCB5ZXQgaXRcdTIwMTlzIGEgcGVyc29uYWwgc3Rvcnkgd2l0aG91dCBicm9hZGVyIGRhdGEgXHUyMDE0IGZpbGUgdW5kZXIgV2VhayBBbmVjZG90ZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M0X2V4X2InLFxuICAgICAgICBjb2RlOiAnRVgtQicsXG4gICAgICAgIHNvdXJjZTogJ1BlZGlhdHJpYyBTbGVlcCBKb3VybmFsJyxcbiAgICAgICAgdGV4dDogJ0NsaW5pY2FsIHNsZWVwIHN0dWRpZXMgc2hvdyBhZG9sZXNjZW50IGNpcmNhZGlhbiByaHl0aG1zIHNoaWZ0IGxhdGVyIGR1cmluZyBwdWJlcnR5LCBtYWtpbmcgaXQgYmlvbG9naWNhbGx5IGRpZmZpY3VsdCBmb3IgbW9zdCAxMS0gdG8gMTQteWVhci1vbGRzIHRvIGZhbGwgYXNsZWVwIGJlZm9yZSAxMDozMCBwLm0uJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzdHJvbmcnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ1BlZXItcmV2aWV3ZWQgYmlvbG9naWNhbCBldmlkZW5jZSBkaXJlY3RseSBzdXBwb3J0cyBhIGxhdGVyIHN0YXJ0IHRpbWUuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnQ2xpbmljYWwgc2xlZXAgcmVzZWFyY2ggZGlyZWN0bHkgZXhwbGFpbnMgd2h5IGVhcmx5IHN0YXJ0IHRpbWVzIGhhcm0gbWlkZGxlIHNjaG9vbGVycyBcdTIwMTQgZmlsZSB1bmRlciBTdHJvbmcgRXZpZGVuY2UuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9leF9jJyxcbiAgICAgICAgY29kZTogJ0VYLUMnLFxuICAgICAgICBzb3VyY2U6ICdEcmVzcyBDb2RlIE1lbW8nLFxuICAgICAgICB0ZXh0OiAnU2V2ZXJhbCBuZWlnaGJvcmluZyBzY2hvb2xzIHJlY2VudGx5IHVwZGF0ZWQgdGhlaXIgZ3ltIHVuaWZvcm0gY29sb3JzIGZyb20gbmF2eSBibHVlIHRvIGZvcmVzdCBncmVlbi4nLFxuICAgICAgICBjYXRlZ29yeTogJ2Rpc3RyYWN0b3InLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ1VucmVsYXRlZCBkcmVzcyBjb2RlIG1lbW8gZGlzbWlzc2VkIGNsZWFubHkuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnVW5pZm9ybSBjb2xvcnMgaGF2ZSBubyBiZWFyaW5nIG9uIG1vcm5pbmcgYmVsbCBzY2hlZHVsZXMgXHUyMDE0IGZpbGUgdW5kZXIgT2ZmLVRvcGljIERpc3RyYWN0b3IuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9leF9kJyxcbiAgICAgICAgY29kZTogJ0VYLUQnLFxuICAgICAgICBzb3VyY2U6ICdTdGF0ZSBFZHVjYXRpb24gUmV2aWV3JyxcbiAgICAgICAgdGV4dDogJ0Rpc3RyaWN0cyB0aGF0IG1vdmVkIG1pZGRsZSBzY2hvb2wgc3RhcnQgdGltZXMgZnJvbSA3OjQ1IGEubS4gdG8gODozNSBhLm0uIHJlY29yZGVkIGEgMjIlIGRyb3AgaW4gdGFyZGluZXNzIGFuZCBtZWFzdXJhYmxlIGdhaW5zIGluIGZpcnN0LXBlcmlvZCBtYXRoIHNjb3Jlcy4nLFxuICAgICAgICBjYXRlZ29yeTogJ3N0cm9uZycsXG4gICAgICAgIGNvcnJlY3ROb3RlOiAnVHJhY2tlZCBkaXN0cmljdCBhdHRlbmRhbmNlIGFuZCBhY2hpZXZlbWVudCBnYWlucyBzdHJvbmdseSBiYWNrIHRoZSBjbGFpbS4nLFxuICAgICAgICB3cm9uZ05vdGU6ICdWZXJpZmllZCBkaXN0cmljdC13aWRlIGF0dGVuZGFuY2UgYW5kIGdyYWRlIGltcHJvdmVtZW50cyBiZWxvbmcgaW4gU3Ryb25nIEV2aWRlbmNlLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzRfZXhfZScsXG4gICAgICAgIGNvZGU6ICdFWC1FJyxcbiAgICAgICAgc291cmNlOiAnTG9ja2VyLVJvb20gUXVvdGUnLFxuICAgICAgICB0ZXh0OiAnT3VyIHRyYWNrIGNvYWNoIHRvbGQgdXMgdGhhdCBjaGFtcGlvbnMgcmlzZSBiZWZvcmUgZGF3biBhbmQgdGhhdCB3YWtpbmcgdXAgZWFybHkgYnVpbGRzIGdyaXQgZm9yIGxpZmUuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdhbmVjZG90ZScsXG4gICAgICAgIGNvcnJlY3ROb3RlOiAnQ29ycmVjdCBcdTIwMTQgYW4gaW5zcGlyYXRpb25hbCBwZXAgdGFsayBpcyBwZXJzb25hbCBvcGluaW9uLCBub3QgZW1waXJpY2FsIHByb29mLicsXG4gICAgICAgIHdyb25nTm90ZTogJ0EgY29hY2hcdTIwMTlzIG1vdGl2YXRpb25hbCBzbG9nYW4gaXMgbm90IGZhY3R1YWwgZXZpZGVuY2UgYWJvdXQgYWRvbGVzY2VudCBzbGVlcCBcdTIwMTQgZmlsZSB1bmRlciBXZWFrIEFuZWNkb3RlLidcbiAgICAgIH1cbiAgICBdLFxuICAgIHJlYXNvbmluZ09wdGlvbnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNF9yMScsXG4gICAgICAgIGxhYmVsOiAnV2FycmFudCBBJyxcbiAgICAgICAgdGV4dDogJ01pZGRsZSBzY2hvb2xzIHNob3VsZCBzdGFydCBhdCA4OjMwIGEubS4gYmVjYXVzZSA3OjQ1IGEubS4gaXMgc2ltcGx5IHRvbyBlYXJseSBmb3Iga2lkcyB0byB3YWtlIHVwLicsXG4gICAgICAgIGlzQ29ycmVjdDogZmFsc2UsXG4gICAgICAgIGZlZWRiYWNrOiAnTWVyZWx5IHJlc3RhdGVzIHRoZSBjbGFpbSB3aXRob3V0IHVzaW5nIHRoZSBjbGluaWNhbCBzbGVlcCBvciBkaXN0cmljdCBvdXRjb21lIGV2aWRlbmNlLidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzRfcjInLFxuICAgICAgICBsYWJlbDogJ1dhcnJhbnQgQicsXG4gICAgICAgIHRleHQ6ICdBbGlnbmluZyBzY2hvb2wgc2NoZWR1bGVzIHdpdGggYWRvbGVzY2VudCBzbGVlcCBiaW9sb2d5IGFsbG93cyBzdHVkZW50cyB0byBhcnJpdmUgcmVzdGVkLCB3aGljaCBkaXJlY3RseSBleHBsYWlucyB0aGUgZG9jdW1lbnRlZCBkcm9wIGluIHRhcmRpbmVzcyBhbmQgcmlzZSBpbiBhY2FkZW1pYyBwZXJmb3JtYW5jZS4nLFxuICAgICAgICBpc0NvcnJlY3Q6IHRydWUsXG4gICAgICAgIGZlZWRiYWNrOiAnTWFzdGVyZnVsIHJlYXNvbmluZyBicmlkZ2UhIEl0IGNvbm5lY3RzIGJpb2xvZ2ljYWwgY2F1c2UgdG8gYWNhZGVtaWMgZWZmZWN0LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzRfcjMnLFxuICAgICAgICBsYWJlbDogJ1dhcnJhbnQgQycsXG4gICAgICAgIHRleHQ6ICdJZiBjbGFzc2VzIGJlZ2luIGFmdGVyIDg6MzAgYS5tLiwgZXZlcnkgc3R1ZGVudCB3aWxsIGF1dG9tYXRpY2FsbHkgZWFybiBzdHJhaWdodCBBXHUyMDE5cyB3aXRob3V0IG5lZWRpbmcgaG9tZXdvcmsuJyxcbiAgICAgICAgaXNDb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgZmVlZGJhY2s6ICdVbnN1cHBvcnRlZCBleGFnZ2VyYXRpb246IGJldHRlciBzbGVlcCBpbXByb3ZlcyByZWFkaW5lc3MsIG5vdCBhdXRvbWF0aWMgc3RyYWlnaHQgQVx1MjAxOXMuJ1xuICAgICAgfVxuICAgIF1cbiAgfSxcbiAge1xuICAgIGlkOiAnY2FzZV8wNV9ib3R0bGVzJyxcbiAgICBudW1iZXI6IDUsXG4gICAgdGl0bGU6ICdUaGUgUmVmaWxsIE1hbmRhdGUnLFxuICAgIHRpZXJMYWJlbDogJ0FwcGVsbGF0ZSBUaWVyIFYgXHUyMDE0IEZpbmFsIEJlbmNoJyxcbiAgICBjbGFpbTogJ011bmljaXBhbCBwYXJrcyBzaG91bGQgcmVwbGFjZSBzaW5nbGUtdXNlIHBsYXN0aWMgd2F0ZXIgYm90dGxlcyB3aXRoIGZyZWUgcmVmaWxsIHN0YXRpb25zLicsXG4gICAgZXhoaWJpdHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNV9leF9hJyxcbiAgICAgICAgY29kZTogJ0VYLUEnLFxuICAgICAgICBzb3VyY2U6ICdTdHVkZW50IFBvZXRyeSBDb250ZXN0JyxcbiAgICAgICAgdGV4dDogJ0EgbG9uZSBzZWEgdHVydGxlIGRyaWZ0aW5nIHRocm91Z2ggYSBzaGltbWVyaW5nIGNsb3VkIG9mIGRpc2NhcmRlZCBib3R0bGVzIGdhemVkIHRvd2FyZCB0aGUgc3VubGl0IHNob3JlLCBzaWxlbnRseSBwbGVhZGluZyBmb3Igc29tZW9uZSB0byBjYXJlLicsXG4gICAgICAgIGNhdGVnb3J5OiAnYW5lY2RvdGUnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ0FzdHV0ZSBjYWxsIFx1MjAxNCBwb3dlcmZ1bCBlbW90aW9uYWwgaW1hZ2VyeSwgeWV0IHBvZXRpYyBmaWN0aW9uIGlzIG5vdCBmYWN0dWFsIGV2aWRlbmNlLicsXG4gICAgICAgIHdyb25nTm90ZTogJ1RvdWNoaW5nIHBvZXRpYyBpbWFnZXJ5IGFwcGVhbHMgdG8gc3ltcGF0aHkgcmF0aGVyIHRoYW4gbWVhc3VyYWJsZSBwYXJrIGRhdGEgXHUyMDE0IGZpbGUgdW5kZXIgV2VhayBBbmVjZG90ZS4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1X2V4X2InLFxuICAgICAgICBjb2RlOiAnRVgtQicsXG4gICAgICAgIHNvdXJjZTogJ1BhcmtzIFNhbml0YXRpb24gQXVkaXQnLFxuICAgICAgICB0ZXh0OiAnQSB0d28teWVhciBtdW5pY2lwYWwgYXVkaXQgZm91bmQgdGhhdCBpbnN0YWxsaW5nIDI0IGZpbHRlcmVkIHJlZmlsbCBzdGF0aW9ucyBjdXQgcGFyayBwbGFzdGljIGJvdHRsZSBsaXR0ZXIgYnkgNjQlIGFuZCByZWR1Y2VkIHRyYXNoLWhhdWxpbmcgdHJpcHMgYnkgMTklLicsXG4gICAgICAgIGNhdGVnb3J5OiAnc3Ryb25nJyxcbiAgICAgICAgY29ycmVjdE5vdGU6ICdUd28teWVhciBzYW5pdGF0aW9uIG1ldHJpY3MgcHJvdmlkZSBkaXJlY3QsIHZlcmlmaWFibGUgcHJvb2YuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnUXVhbnRpZmllZCBsaXR0ZXIgYW5kIGhhdWxpbmcgcmVkdWN0aW9ucyBmcm9tIGFuIG9mZmljaWFsIGF1ZGl0IGFyZSBTdHJvbmcgRXZpZGVuY2UuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNV9leF9jJyxcbiAgICAgICAgY29kZTogJ0VYLUMnLFxuICAgICAgICBzb3VyY2U6ICdPdXRkb29yIEdlYXIgR3VpZGUnLFxuICAgICAgICB0ZXh0OiAnTW9kZXJuIGhpa2luZyBib290cyB1c2UgdnVsY2FuaXplZCBydWJiZXIgb3V0c29sZXMgdG8gbWFpbnRhaW4gZ3JpcCBvbiB3ZXQgZ3Jhbml0ZSB0cmFpbHMuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdkaXN0cmFjdG9yJyxcbiAgICAgICAgY29ycmVjdE5vdGU6ICdCb290IG1hdGVyaWFsIHRyaXZpYSBzd2lmdGx5IHJ1bGVkIE9mZi1Ub3BpYyBEaXN0cmFjdG9yLicsXG4gICAgICAgIHdyb25nTm90ZTogJ0hpa2luZyBib290IHNvbGVzIGhhdmUgbm90aGluZyB0byBkbyB3aXRoIHdhdGVyIHJlZmlsbCBzdGF0aW9ucyBcdTIwMTQgZmlsZSB1bmRlciBPZmYtVG9waWMgRGlzdHJhY3Rvci4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1X2V4X2QnLFxuICAgICAgICBjb2RlOiAnRVgtRCcsXG4gICAgICAgIHNvdXJjZTogJ0NpdHkgQnVkZ2V0IE9mZmljZScsXG4gICAgICAgIHRleHQ6ICdBbHRob3VnaCBlYWNoIHJlZmlsbCBzdGF0aW9uIGNvc3RzICQzLDIwMCB0byBpbnN0YWxsLCBzYXZpbmdzIG9uIHdhc3RlIHBpY2t1cCBhbmQgbGFuZGZpbGwgZmVlcyByZXBheSB0aGUgZnVsbCBjb3N0IHdpdGhpbiAxNCBtb250aHMuJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdzdHJvbmcnLFxuICAgICAgICBjb3JyZWN0Tm90ZTogJ1ZlcmlmaWVkIGJ1ZGdldCBwYXliYWNrIGZpZ3VyZXMgcHJvdmUgZmluYW5jaWFsIGZlYXNpYmlsaXR5LicsXG4gICAgICAgIHdyb25nTm90ZTogJ09mZmljaWFsIGNpdHkgY29zdC1hbmQtcGF5YmFjayBkYXRhIGRpcmVjdGx5IHN1cHBvcnRzIHRoZSBwcm9wb3NhbCBcdTIwMTQgZmlsZSB1bmRlciBTdHJvbmcgRXZpZGVuY2UuJ1xuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdjNV9leF9lJyxcbiAgICAgICAgY29kZTogJ0VYLUUnLFxuICAgICAgICBzb3VyY2U6ICdUcmFpbCBHdWVzdGJvb2snLFxuICAgICAgICB0ZXh0OiAnTXkgY291c2luIGZvcmdvdCBoaXMgY2FudGVlbiBvbiBhIGhpa2UgbGFzdCBKdWx5IGFuZCBzYWlkIGJ1eWluZyBhIGNvbGQgcGxhc3RpYyBib3R0bGUgYXQgdGhlIGtpb3NrIGZlbHQgbGlrZSB0aGUgYmVzdCBtb21lbnQgb2YgaGlzIHN1bW1lci4nLFxuICAgICAgICBjYXRlZ29yeTogJ2FuZWNkb3RlJyxcbiAgICAgICAgY29ycmVjdE5vdGU6ICdTaW5nbGUgaGlrZXJcdTIwMTlzIHN0b3J5IHByb3Blcmx5IGZpbGVkIGFzIFdlYWsgQW5lY2RvdGUuJyxcbiAgICAgICAgd3JvbmdOb3RlOiAnT25lIGNvdXNpblx1MjAxOXMgaGlrZSBpcyBhIHBlcnNvbmFsIGFuZWNkb3RlLCBub3QgY2l0eXdpZGUgZXZpZGVuY2UgXHUyMDE0IGZpbGUgdW5kZXIgV2VhayBBbmVjZG90ZS4nXG4gICAgICB9XG4gICAgXSxcbiAgICByZWFzb25pbmdPcHRpb25zOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzVfcjEnLFxuICAgICAgICBsYWJlbDogJ1dhcnJhbnQgQScsXG4gICAgICAgIHRleHQ6ICdQYXJrcyBzaG91bGQgaW5zdGFsbCBmcmVlIHJlZmlsbCBzdGF0aW9ucyBiZWNhdXNlIHNpbmdsZS11c2UgcGxhc3RpYyB3YXRlciBib3R0bGVzIGFyZSBiYWQgYW5kIHNob3VsZCBiZSByZXBsYWNlZC4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ1Jlc3RhdGVzIHRoZSBjbGFpbSBpbiBkaWZmZXJlbnQgd29yZHMgd2l0aG91dCBleHBsYWluaW5nIGhvdyB0aGUgYXVkaXQgYW5kIGJ1ZGdldCBkYXRhIHByb3ZlIGl0LidcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnYzVfcjInLFxuICAgICAgICBsYWJlbDogJ1dhcnJhbnQgQicsXG4gICAgICAgIHRleHQ6ICdJbnN0YWxsaW5nIHBhcmsgd2F0ZXIgZm91bnRhaW5zIHdpbGwgY29tcGxldGVseSBlbmQgb2NlYW4gcGxhc3RpYyBwb2xsdXRpb24gYWNyb3NzIHRoZSBlbnRpcmUgZ2xvYmUgd2l0aGluIGEgeWVhci4nLFxuICAgICAgICBpc0NvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBmZWVkYmFjazogJ092ZXJyZWFjaGVzIHRoZSBldmlkZW5jZTogbXVuaWNpcGFsIHN0YXRpb25zIGN1dCBsb2NhbCBwYXJrIGxpdHRlciwgbm90IGFsbCBnbG9iYWwgb2NlYW4gcGxhc3RpYy4nXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2M1X3IzJyxcbiAgICAgICAgbGFiZWw6ICdXYXJyYW50IEMnLFxuICAgICAgICB0ZXh0OiAnQmVjYXVzZSByZWZpbGwgc3RhdGlvbnMgZHJhbWF0aWNhbGx5IGN1dCBwbGFzdGljIGxpdHRlciB3aGlsZSBwYXlpbmcgZm9yIHRoZW1zZWx2ZXMgaW4ganVzdCBvdmVyIGEgeWVhciB0aHJvdWdoIGxvd2VyIHdhc3RlIGNvc3RzLCByZXBsYWNpbmcgZGlzcG9zYWJsZSBib3R0bGVzIGRlbGl2ZXJzIGJvdGggZW52aXJvbm1lbnRhbCBhbmQgZmlzY2FsIGJlbmVmaXRzLicsXG4gICAgICAgIGlzQ29ycmVjdDogdHJ1ZSxcbiAgICAgICAgZmVlZGJhY2s6ICdTdXByZW1lIGFwcGVsbGF0ZSByZWFzb25pbmchIFlvdSB1bml0ZWQgZW52aXJvbm1lbnRhbCBpbXBhY3QgYW5kIGZpc2NhbCBwYXliYWNrIHRvIHNlYWwgdGhlIHZlcmRpY3QuJ1xuICAgICAgfVxuICAgIF1cbiAgfVxuXTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3BhcGVyX3BpY2t1cCdcbiAgfCAncGFwZXJfcGxhY2UnXG4gIHwgJ2NoaW1lX2NvcnJlY3QnXG4gIHwgJ3RodWRfd3JvbmcnXG4gIHwgJ3NjYWxlX2JhbGFuY2UnXG4gIHwgJ2dhdmVsX3NsYW0nXG4gIHwgJ3N0YW1wJ1xuICB8ICd1aV9jbGljayc7XG5cbmNvbnN0IEFVRElPX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9jb3VydHJvb20ubXAzJyxcbiAgcGFwZXJfcGlja3VwOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXBlcl9waWNrdXAud2F2JyxcbiAgcGFwZXJfcGxhY2U6ICdhc3NldHMvYXVkaW8vc2Z4X3BhcGVyX3BsYWNlLndhdicsXG4gIGNoaW1lX2NvcnJlY3Q6ICdhc3NldHMvYXVkaW8vc2Z4X2NoaW1lX2NvcnJlY3Qud2F2JyxcbiAgdGh1ZF93cm9uZzogJ2Fzc2V0cy9hdWRpby9zZnhfdGh1ZF93cm9uZy53YXYnLFxuICBzY2FsZV9iYWxhbmNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9zY2FsZV9iYWxhbmNlLndhdicsXG4gIGdhdmVsX3NsYW06ICdhc3NldHMvYXVkaW8vc2Z4X2dhdmVsX3NsYW0ud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF91aV9jbGljay53YXYnXG59O1xuXG5leHBvcnQgY2xhc3MgQ291cnRyb29tQXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzgsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2dhdmVsX29mX3JlYXNvbl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kTG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5tYW5hZ2VyXG4gICAgICAgIC5sb2FkKEFVRElPX1RSQUNLUylcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkge1xuICAgICAgICAgICAgdGhpcy5zdGFydEJnbSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHtcbiAgICAgICAgICAvLyBBdWRpbyBsb2FkIGZhaWx1cmUgc2hvdWxkIG5ldmVyIGJsb2NrIGdhbWVwbGF5XG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKSkge1xuICAgICAgdGhpcy5zdGFydEJnbSgpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydEJnbSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkIHx8IHRoaXMuYmdtU3RhcnRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U2Z4KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC44NSxcbiAgICAgIHJhdGU6IG9wdHM/LnJhdGUgPz8gMSxcbiAgICAgIGppdHRlcjogb3B0cz8uaml0dGVyID8/IDAuMDRcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmIHRoaXMubG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuc3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuXG5pbnRlcmZhY2UgRHVzdE1vdGUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYmFzZUFscGhhOiBudW1iZXI7XG4gIHBoYXNlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBEZXNrU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGRlc2tCZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzY2FsZXNDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHNjYWxlc0dsb3chOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2NhbGVzU3RhbmQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2NhbGVzQmVhbSE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsZWZ0UGFuITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJpZ2h0UGFuITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgZ2F2ZWxDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGdhdmVsQmxvY2shOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ2F2ZWxNYWxsZXQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSBkdXN0TW90ZXM6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBzcGFya1BhcnRpY2xlczogQXJyYXk8e1xuICAgIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICAgIHZ4OiBudW1iZXI7XG4gICAgdnk6IG51bWJlcjtcbiAgICBsaWZlOiBudW1iZXI7XG4gICAgbWF4TGlmZTogbnVtYmVyO1xuICAgIHNwaW46IG51bWJlcjtcbiAgfT4gPSBbXTtcblxuICBwcml2YXRlIHNjYWxlQW5nbGUgPSAtMC4xODtcbiAgcHJpdmF0ZSBzY2FsZVRhcmdldCA9IC0wLjE4O1xuICBwcml2YXRlIHNjYWxlVmVsID0gMDtcbiAgcHJpdmF0ZSBwYW5Td2luZyA9IDA7XG4gIHByaXZhdGUgYmVhbUhhbGZMZW4gPSA2ODtcbiAgcHJpdmF0ZSBiZWFtUGl2b3RZID0gLTEyNjtcbiAgcHJpdmF0ZSBpc0JhbGFuY2VkID0gZmFsc2U7XG4gIHByaXZhdGUgZ2F2ZWxTbGFtbWluZyA9IGZhbHNlO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblJlYWR5Q2FsbGJhY2s/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRGVza1NjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRPblJlYWR5KGNiOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5vblJlYWR5Q2FsbGJhY2sgPSBjYjtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVza19iZycsICdhc3NldHMvYmFja2dyb3VuZHMvZGVza19tYWhvZ2FueS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dhdmVsX21hbGxldCcsICdhc3NldHMvc3ByaXRlcy9nYXZlbF9tYWxsZXQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnYXZlbF9ibG9jaycsICdhc3NldHMvc3ByaXRlcy9nYXZlbF9ibG9jay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NjYWxlc19zdGFuZCcsICdhc3NldHMvc3ByaXRlcy9zY2FsZXNfc3RhbmQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzY2FsZXNfcGFuJywgJ2Fzc2V0cy9zcHJpdGVzL3NjYWxlc19wYW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd3YXhfc2VhbCcsICdhc3NldHMvc3ByaXRlcy93YXhfc2VhbC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5zY2FsZUFuZ2xlID0gLTAuMTg7XG4gICAgdGhpcy5zY2FsZVRhcmdldCA9IC0wLjE4O1xuICAgIHRoaXMuc2NhbGVWZWwgPSAwO1xuICAgIHRoaXMucGFuU3dpbmcgPSAwO1xuICAgIHRoaXMuaXNCYWxhbmNlZCA9IGZhbHNlO1xuICAgIHRoaXMuZ2F2ZWxTbGFtbWluZyA9IGZhbHNlO1xuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG4gICAgdGhpcy5zcGFya1BhcnRpY2xlcyA9IFtdO1xuXG4gICAgdGhpcy5lbnN1cmVQcm9jZWR1cmFsVGV4dHVyZXMoKTtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcblxuICAgIHRoaXMuZGVza0JnID0gdGhpcy5hZGQuaW1hZ2UodyAvIDIsIGggLyAyLCAnZGVza19iZycpLnNldE9yaWdpbigwLjUpO1xuXG4gICAgLy8gQnVpbGQgU2NhbGVzIG9mIEp1c3RpY2UgYXNzZW1ibHkgKGxlZnQgd2luZylcbiAgICB0aGlzLnNjYWxlc0NvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLnNjYWxlc0dsb3cgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIC04NSwgJ3dhcm1fZ2xvdycpXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXRBbHBoYSgwLjE4KVxuICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuICAgIHRoaXMuc2NhbGVzU3RhbmQgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc2NhbGVzX3N0YW5kJykuc2V0T3JpZ2luKDAuNSwgMC45Mik7XG4gICAgdGhpcy5zY2FsZXNCZWFtID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmxlZnRQYW4gPSB0aGlzLmFkZC5pbWFnZSgtNjgsIC0xMjYsICdzY2FsZXNfcGFuJykuc2V0T3JpZ2luKDAuNSwgMC4wNik7XG4gICAgdGhpcy5yaWdodFBhbiA9IHRoaXMuYWRkLmltYWdlKDY4LCAtMTI2LCAnc2NhbGVzX3BhbicpLnNldE9yaWdpbigwLjUsIDAuMDYpO1xuICAgIHRoaXMuc2NhbGVzQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLnNjYWxlc0dsb3csXG4gICAgICB0aGlzLnNjYWxlc1N0YW5kLFxuICAgICAgdGhpcy5sZWZ0UGFuLFxuICAgICAgdGhpcy5yaWdodFBhbixcbiAgICAgIHRoaXMuc2NhbGVzQmVhbVxuICAgIF0pO1xuXG4gICAgLy8gQnVpbGQgR2F2ZWwgJiBTb3VuZGluZyBCbG9jayBhc3NlbWJseSAocmlnaHQgd2luZylcbiAgICB0aGlzLmdhdmVsQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIHRoaXMuZ2F2ZWxCbG9jayA9IHRoaXMuYWRkLmltYWdlKDAsIDI2LCAnZ2F2ZWxfYmxvY2snKS5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLmdhdmVsTWFsbGV0ID0gdGhpcy5hZGQuaW1hZ2UoMTYsIC0yNCwgJ2dhdmVsX21hbGxldCcpLnNldE9yaWdpbigwLjYyLCAwLjYyKTtcbiAgICB0aGlzLmdhdmVsTWFsbGV0LnNldEFuZ2xlKDE0KTtcbiAgICB0aGlzLmdhdmVsQ29udGFpbmVyLmFkZChbdGhpcy5nYXZlbEJsb2NrLCB0aGlzLmdhdmVsTWFsbGV0XSk7XG5cbiAgICAvLyBBbWJpZW50IGdvbGRlbiBsYW1wIGR1c3QgbW90ZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShNYXRoLnJhbmRvbSgpICogdywgTWF0aC5yYW5kb20oKSAqIGgsICdkdXN0X2RvdCcpXG4gICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcbiAgICAgIGNvbnN0IHNjYWxlID0gMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjU1O1xuICAgICAgc3ByaXRlLnNldFNjYWxlKHNjYWxlKTtcbiAgICAgIGNvbnN0IGJhc2VBbHBoYSA9IDAuMDggKyBNYXRoLnJhbmRvbSgpICogMC4xNjtcbiAgICAgIHNwcml0ZS5zZXRBbHBoYShiYXNlQWxwaGEpO1xuICAgICAgdGhpcy5kdXN0TW90ZXMucHVzaCh7XG4gICAgICAgIHNwcml0ZSxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDksXG4gICAgICAgIHZ5OiAtMyAtIE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgICBiYXNlQWxwaGEsXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDJcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMubGF5b3V0RGVzayh3LCBoKTtcbiAgICB0aGlzLnJlZHJhd1NjYWxlc0JlYW0oKTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXREZXNrKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMub25SZWFkeUNhbGxiYWNrPy4oKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5zdXJlUHJvY2VkdXJhbFRleHR1cmVzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2R1c3RfZG90JykpIHtcbiAgICAgIGNvbnN0IGNhbnZhc1RleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdkdXN0X2RvdCcsIDI0LCAyNCk7XG4gICAgICBpZiAoY2FudmFzVGV4KSB7XG4gICAgICAgIGNvbnN0IGN0eCA9IGNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMTIsIDEyLCAxLCAxMiwgMTIsIDExKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LCAyMzUsIDE3NSwgMSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgyMzMsIDE5NCwgMTA1LCAwLjQ1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgyMzMsIDE5NCwgMTA1LCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDI0LCAyNCk7XG4gICAgICAgIGNhbnZhc1RleC5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnd2FybV9nbG93JykpIHtcbiAgICAgIGNvbnN0IGNhbnZhc1RleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCd3YXJtX2dsb3cnLCAyNTYsIDI1Nik7XG4gICAgICBpZiAoY2FudmFzVGV4KSB7XG4gICAgICAgIGNvbnN0IGN0eCA9IGNhbnZhc1RleC5nZXRDb250ZXh0KCk7XG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMTI4LCAxMjgsIDEyLCAxMjgsIDEyOCwgMTI0KTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjQ4LCAyMTIsIDEyMiwgMC45NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC40NSwgJ3JnYmEoMjE2LCAxNjgsIDcyLCAwLjM1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxODAsIDEyMCwgNDAsIDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMjU2LCAyNTYpO1xuICAgICAgICBjYW52YXNUZXgucmVmcmVzaCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0RGVzayh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5kZXNrQmcpIHJldHVybjtcblxuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdpdGggbWFob2dhbnkgZGVzayBiYWNrZ3JvdW5kXG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyB0aGlzLmRlc2tCZy53aWR0aCwgaCAvIHRoaXMuZGVza0JnLmhlaWdodCk7XG4gICAgdGhpcy5kZXNrQmcuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIEhpZGUvZmFkZSBzaWRlIHByb3BzIGdyYWNlZnVsbHkgb25seSBvbiB2ZXJ5IG5hcnJvdyBzY3JlZW5zIHdoZXJlIGNhcmRzIG5lZWQgZnVsbCB3aWR0aFxuICAgIGNvbnN0IHNob3dXaW5ncyA9IHcgPj0gODYwO1xuICAgIGNvbnN0IHdpbmdBbHBoYSA9IHNob3dXaW5ncyA/IDEgOiAwLjIyO1xuXG4gICAgY29uc3QgdW5pdCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcgLyAxMjgwLCBoIC8gNzIwKSwgMC41NiwgMS4xNSk7XG5cbiAgICAvLyBTY2FsZXMgb2YgSnVzdGljZSBvbiBsZWZ0IG1haG9nYW55IHdpbmdcbiAgICBjb25zdCBzY2FsZXNYID0gc2hvd1dpbmdzID8gTWF0aC5tYXgoNzQsIHcgKiAwLjA4OCkgOiA1NjtcbiAgICBjb25zdCBzY2FsZXNZID0gaCAqIDAuNjc7XG4gICAgdGhpcy5zY2FsZXNDb250YWluZXIuc2V0UG9zaXRpb24oc2NhbGVzWCwgc2NhbGVzWSkuc2V0QWxwaGEod2luZ0FscGhhKTtcblxuICAgIGNvbnN0IHN0YW5kU2NhbGUgPSAwLjQ0ICogdW5pdDtcbiAgICB0aGlzLnNjYWxlc1N0YW5kLnNldFNjYWxlKHN0YW5kU2NhbGUpO1xuICAgIHRoaXMuc2NhbGVzR2xvdy5zZXRTY2FsZSgxLjA1ICogdW5pdCkuc2V0UG9zaXRpb24oMCwgLTEwMCAqIHVuaXQpO1xuXG4gICAgdGhpcy5iZWFtSGFsZkxlbiA9IDYyICogdW5pdDtcbiAgICB0aGlzLmJlYW1QaXZvdFkgPSAtMTQyICogdW5pdDtcblxuICAgIGNvbnN0IHBhblNjYWxlID0gMC4zNCAqIHVuaXQ7XG4gICAgdGhpcy5sZWZ0UGFuLnNldFNjYWxlKHBhblNjYWxlKTtcbiAgICB0aGlzLnJpZ2h0UGFuLnNldFNjYWxlKHBhblNjYWxlKTtcblxuICAgIC8vIEdhdmVsICYgU291bmRpbmcgQmxvY2sgb24gcmlnaHQgbWFob2dhbnkgd2luZ1xuICAgIGNvbnN0IGdhdmVsWCA9IHNob3dXaW5ncyA/IE1hdGgubWluKHcgLSA3OCwgdyAqIDAuOTEyKSA6IHcgLSA1NjtcbiAgICBjb25zdCBnYXZlbFkgPSBoICogMC41NztcbiAgICB0aGlzLmdhdmVsQ29udGFpbmVyLnNldFBvc2l0aW9uKGdhdmVsWCwgZ2F2ZWxZKS5zZXRBbHBoYSh3aW5nQWxwaGEpO1xuXG4gICAgdGhpcy5nYXZlbEJsb2NrLnNldFNjYWxlKDAuMzIgKiB1bml0KS5zZXRQb3NpdGlvbigwLCAyNiAqIHVuaXQpO1xuICAgIGlmICghdGhpcy5nYXZlbFNsYW1taW5nKSB7XG4gICAgICB0aGlzLmdhdmVsTWFsbGV0LnNldFNjYWxlKDAuMzYgKiB1bml0KS5zZXRQb3NpdGlvbigxNCAqIHVuaXQsIC0yOCAqIHVuaXQpO1xuICAgIH1cblxuICAgIHRoaXMucmVkcmF3U2NhbGVzQmVhbSgpO1xuICB9XG5cbiAgcHVibGljIHNldFNjYWxlVGlsdCh0YXJnZXRSYWQ6IG51bWJlciwgaW1wdWxzZVZlbCA9IDApOiB2b2lkIHtcbiAgICB0aGlzLnNjYWxlVGFyZ2V0ID0gUGhhc2VyLk1hdGguQ2xhbXAodGFyZ2V0UmFkLCAtMC4zOCwgMC4zOCk7XG4gICAgdGhpcy5zY2FsZVZlbCArPSBpbXB1bHNlVmVsO1xuICAgIHRoaXMuaXNCYWxhbmNlZCA9IE1hdGguYWJzKHRoaXMuc2NhbGVUYXJnZXQpIDwgMC4wMTU7XG4gIH1cblxuICBwdWJsaWMgZ2V0U2NhbGVUaWx0KCk6IG51bWJlciB7XG4gICAgcmV0dXJuIHRoaXMuc2NhbGVBbmdsZTtcbiAgfVxuXG4gIHB1YmxpYyBjZWxlYnJhdGVCYWxhbmNlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NhbGVUYXJnZXQgPSAwO1xuICAgIHRoaXMuc2NhbGVWZWwgPSAwLjQ1O1xuICAgIHRoaXMuaXNCYWxhbmNlZCA9IHRydWU7XG4gICAgdGhpcy5zcGF3blNwYXJrcyh0aGlzLnNjYWxlc0NvbnRhaW5lci54LCB0aGlzLnNjYWxlc0NvbnRhaW5lci55ICsgdGhpcy5iZWFtUGl2b3RZLCAxNiwgMHhmNmQ4ODQpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJHYXZlbFNsYW0ob25JbXBhY3Q/OiAoKSA9PiB2b2lkLCBvbkNvbXBsZXRlPzogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhdmVsU2xhbW1pbmcpIHtcbiAgICAgIG9uSW1wYWN0Py4oKTtcbiAgICAgIG9uQ29tcGxldGU/LigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmdhdmVsU2xhbW1pbmcgPSB0cnVlO1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IHVuaXQgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbih3IC8gMTI4MCwgaCAvIDcyMCksIDAuNTYsIDEuMTUpO1xuXG4gICAgLy8gQnJpbmcgZ2F2ZWwgc2xpZ2h0bHkgbW9yZSBwcm9taW5lbnQgZHVyaW5nIHNsYW0gb24gbmFycm93IHNjcmVlbnNcbiAgICBjb25zdCBvcmlnQWxwaGEgPSB0aGlzLmdhdmVsQ29udGFpbmVyLmFscGhhO1xuICAgIHRoaXMuZ2F2ZWxDb250YWluZXIuc2V0QWxwaGEoMSk7XG5cbiAgICBjb25zdCByZXN0WCA9IDE0ICogdW5pdDtcbiAgICBjb25zdCByZXN0WSA9IC0yOCAqIHVuaXQ7XG4gICAgY29uc3Qgc3RyaWtlWCA9IDQgKiB1bml0O1xuICAgIGNvbnN0IHN0cmlrZVkgPSAxNCAqIHVuaXQ7XG5cbiAgICAvLyAxLiBBbnRpY2lwYXRpb24gbGlmdFxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmdhdmVsTWFsbGV0LFxuICAgICAgeDogcmVzdFggKyAxOCAqIHVuaXQsXG4gICAgICB5OiByZXN0WSAtIDQ2ICogdW5pdCxcbiAgICAgIGFuZ2xlOiA1NCxcbiAgICAgIHNjYWxlWDogMC40MSAqIHVuaXQsXG4gICAgICBzY2FsZVk6IDAuNDEgKiB1bml0LFxuICAgICAgZHVyYXRpb246IDIxMCxcbiAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAvLyAyLiBGYXN0IHNsYW0gb250byBzb3VuZGluZyBibG9ja1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHRoaXMuZ2F2ZWxNYWxsZXQsXG4gICAgICAgICAgeDogc3RyaWtlWCxcbiAgICAgICAgICB5OiBzdHJpa2VZLFxuICAgICAgICAgIGFuZ2xlOiAtMTYsXG4gICAgICAgICAgc2NhbGVYOiAwLjM1ICogdW5pdCxcbiAgICAgICAgICBzY2FsZVk6IDAuMzUgKiB1bml0LFxuICAgICAgICAgIGR1cmF0aW9uOiAxMDUsXG4gICAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbicsXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAgICAgb25JbXBhY3Q/LigpO1xuICAgICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwNzUpO1xuXG4gICAgICAgICAgICBjb25zdCBpbXBhY3RXb3JsZFggPSB0aGlzLmdhdmVsQ29udGFpbmVyLng7XG4gICAgICAgICAgICBjb25zdCBpbXBhY3RXb3JsZFkgPSB0aGlzLmdhdmVsQ29udGFpbmVyLnkgKyAyNiAqIHVuaXQ7XG4gICAgICAgICAgICB0aGlzLnNwYXduU2hvY2t3YXZlKGltcGFjdFdvcmxkWCwgaW1wYWN0V29ybGRZLCB1bml0KTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25TcGFya3MoaW1wYWN0V29ybGRYLCBpbXBhY3RXb3JsZFksIDI0LCAweGY3ZDY4MCk7XG5cbiAgICAgICAgICAgIC8vIDMuIE5hdHVyYWwgcmVjb2lsIGFuZCBzZXR0bGVcbiAgICAgICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgICAgIHRhcmdldHM6IHRoaXMuZ2F2ZWxNYWxsZXQsXG4gICAgICAgICAgICAgIHg6IHJlc3RYICsgNCAqIHVuaXQsXG4gICAgICAgICAgICAgIHk6IHJlc3RZIC0gMTIgKiB1bml0LFxuICAgICAgICAgICAgICBhbmdsZTogMjIsXG4gICAgICAgICAgICAgIHNjYWxlWDogMC4zNiAqIHVuaXQsXG4gICAgICAgICAgICAgIHNjYWxlWTogMC4zNiAqIHVuaXQsXG4gICAgICAgICAgICAgIGR1cmF0aW9uOiAxNDAsXG4gICAgICAgICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgICAgICAgIHRhcmdldHM6IHRoaXMuZ2F2ZWxNYWxsZXQsXG4gICAgICAgICAgICAgICAgICB4OiByZXN0WCxcbiAgICAgICAgICAgICAgICAgIHk6IHJlc3RZLFxuICAgICAgICAgICAgICAgICAgYW5nbGU6IDE0LFxuICAgICAgICAgICAgICAgICAgZHVyYXRpb246IDIwMCxcbiAgICAgICAgICAgICAgICAgIGVhc2U6ICdTaW5lLmVhc2VJbk91dCcsXG4gICAgICAgICAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgICAgICAgICAgIHRoaXMuZ2F2ZWxTbGFtbWluZyA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgICB0aGlzLmdhdmVsQ29udGFpbmVyLnNldEFscGhhKG9yaWdBbHBoYSk7XG4gICAgICAgICAgICAgICAgICAgIG9uQ29tcGxldGU/LigpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNob2Nrd2F2ZSh4OiBudW1iZXIsIHk6IG51bWJlciwgdW5pdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyOyBpKyspIHtcbiAgICAgIGNvbnN0IHJpbmcgPSB0aGlzLmFkZC5jaXJjbGUoeCwgeSwgMTYgKiB1bml0LCAweGYzZDQ3YywgMCk7XG4gICAgICByaW5nLnNldFN0cm9rZVN0eWxlKDMgLSBpLCAweGYzZDQ3YywgMC44NSAtIGkgKiAwLjI1KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHJpbmcsXG4gICAgICAgIHJhZGl1czogKDg4ICsgaSAqIDMyKSAqIHVuaXQsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbjogNDIwICsgaSAqIDE0MCxcbiAgICAgICAgZGVsYXk6IGkgKiA1NSxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiByaW5nLmRlc3Ryb3koKVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY291bnQ6IG51bWJlciwgdGludDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1O1xuICAgICAgY29uc3Qgc3BlZWQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNzA7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoeCwgeSwgJ2R1c3RfZG90JylcbiAgICAgICAgLnNldFRpbnQodGludClcbiAgICAgICAgLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpXG4gICAgICAgIC5zZXRTY2FsZSgwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuNTUpO1xuICAgICAgdGhpcy5zcGFya1BhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDM1LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIHNwaW46IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDZcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3U2NhbGVzQmVhbSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NhbGVzQmVhbSkgcmV0dXJuO1xuICAgIHRoaXMuc2NhbGVzQmVhbS5jbGVhcigpO1xuXG4gICAgY29uc3QgY29zID0gTWF0aC5jb3ModGhpcy5zY2FsZUFuZ2xlKTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbih0aGlzLnNjYWxlQW5nbGUpO1xuICAgIGNvbnN0IGx4ID0gLXRoaXMuYmVhbUhhbGZMZW4gKiBjb3M7XG4gICAgY29uc3QgbHkgPSB0aGlzLmJlYW1QaXZvdFkgLSB0aGlzLmJlYW1IYWxmTGVuICogc2luO1xuICAgIGNvbnN0IHJ4ID0gdGhpcy5iZWFtSGFsZkxlbiAqIGNvcztcbiAgICBjb25zdCByeSA9IHRoaXMuYmVhbVBpdm90WSArIHRoaXMuYmVhbUhhbGZMZW4gKiBzaW47XG5cbiAgICAvLyBTaGFkb3cgdW5kZXIgY3Jvc3NiYXJcbiAgICB0aGlzLnNjYWxlc0JlYW0ubGluZVN0eWxlKDYsIDB4MWEwYzA1LCAwLjQ1KTtcbiAgICB0aGlzLnNjYWxlc0JlYW0uYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5zY2FsZXNCZWFtLm1vdmVUbyhseCwgbHkgKyAzKTtcbiAgICB0aGlzLnNjYWxlc0JlYW0ubGluZVRvKHJ4LCByeSArIDMpO1xuICAgIHRoaXMuc2NhbGVzQmVhbS5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBCdXJuaXNoZWQgYW50aXF1ZSBicmFzcyBiZWFtXG4gICAgdGhpcy5zY2FsZXNCZWFtLmxpbmVTdHlsZSg1LCAweGI4OGIzNSwgMSk7XG4gICAgdGhpcy5zY2FsZXNCZWFtLmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuc2NhbGVzQmVhbS5tb3ZlVG8obHgsIGx5KTtcbiAgICB0aGlzLnNjYWxlc0JlYW0ubGluZVRvKHJ4LCByeSk7XG4gICAgdGhpcy5zY2FsZXNCZWFtLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFNwZWN1bGFyIGdvbGQgaGlnaGxpZ2h0IGFsb25nIHRvcCBlZGdlIG9mIGJlYW1cbiAgICB0aGlzLnNjYWxlc0JlYW0ubGluZVN0eWxlKDIsIDB4ZjNkYThlLCAwLjkpO1xuICAgIHRoaXMuc2NhbGVzQmVhbS5iZWdpblBhdGgoKTtcbiAgICB0aGlzLnNjYWxlc0JlYW0ubW92ZVRvKGx4ICogMC45MiwgbHkgLSAxLjUpO1xuICAgIHRoaXMuc2NhbGVzQmVhbS5saW5lVG8ocnggKiAwLjkyLCByeSAtIDEuNSk7XG4gICAgdGhpcy5zY2FsZXNCZWFtLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIENlbnRlciBmdWxjcnVtIG1lZGFsbGlvbiAmIGVuZCBob29rc1xuICAgIHRoaXMuc2NhbGVzQmVhbS5maWxsU3R5bGUoMHhlOGMzNjksIDEpO1xuICAgIHRoaXMuc2NhbGVzQmVhbS5maWxsQ2lyY2xlKDAsIHRoaXMuYmVhbVBpdm90WSwgNi41KTtcbiAgICB0aGlzLnNjYWxlc0JlYW0ubGluZVN0eWxlKDIsIDB4NWMzZTEwLCAxKTtcbiAgICB0aGlzLnNjYWxlc0JlYW0uc3Ryb2tlQ2lyY2xlKDAsIHRoaXMuYmVhbVBpdm90WSwgNi41KTtcblxuICAgIHRoaXMuc2NhbGVzQmVhbS5maWxsU3R5bGUoMHhkOWFlNTIsIDEpO1xuICAgIHRoaXMuc2NhbGVzQmVhbS5maWxsQ2lyY2xlKGx4LCBseSwgNCk7XG4gICAgdGhpcy5zY2FsZXNCZWFtLmZpbGxDaXJjbGUocngsIHJ5LCA0KTtcblxuICAgIC8vIFBvc2l0aW9uIGhhbmdpbmcgcGFucyBhdCBiZWFtIGVuZHMgd2l0aCBzdWJ0bGUgcGVuZHVsdW0gc3dheVxuICAgIHRoaXMubGVmdFBhbi5zZXRQb3NpdGlvbihseCwgbHkgKyAyKS5zZXRSb3RhdGlvbih0aGlzLnBhblN3aW5nKTtcbiAgICB0aGlzLnJpZ2h0UGFuLnNldFBvc2l0aW9uKHJ4LCByeSArIDIpLnNldFJvdGF0aW9uKHRoaXMucGFuU3dpbmcpO1xuICB9XG5cbiAgcHVibGljIHNpbVN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gRGFtcGVkIHNwcmluZyBwaHlzaWNzIGZvciBTY2FsZXMgb2YgSnVzdGljZVxuICAgIGNvbnN0IHN0aWZmbmVzcyA9IDI2O1xuICAgIGNvbnN0IGRhbXBpbmcgPSA1LjQ7XG4gICAgY29uc3Qgc3VidGxlSWRsZSA9IHRoaXMuaXNCYWxhbmNlZCA/IDAgOiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjYpICogMC4wMTQ7XG4gICAgY29uc3QgYWNjZWwgPSAodGhpcy5zY2FsZVRhcmdldCArIHN1YnRsZUlkbGUgLSB0aGlzLnNjYWxlQW5nbGUpICogc3RpZmZuZXNzIC0gdGhpcy5zY2FsZVZlbCAqIGRhbXBpbmc7XG4gICAgdGhpcy5zY2FsZVZlbCArPSBhY2NlbCAqIGNsYW1wZWREdDtcbiAgICB0aGlzLnNjYWxlQW5nbGUgKz0gdGhpcy5zY2FsZVZlbCAqIGNsYW1wZWREdDtcbiAgICB0aGlzLnBhblN3aW5nID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMucGFuU3dpbmcsIC10aGlzLnNjYWxlVmVsICogMC4xNCwgTWF0aC5taW4oMSwgY2xhbXBlZER0ICogMTApKTtcblxuICAgIHRoaXMucmVkcmF3U2NhbGVzQmVhbSgpO1xuXG4gICAgLy8gV2FybSBnbG93IHB1bHNlIHdoZW4gYmFsYW5jZWRcbiAgICBjb25zdCB0YXJnZXRHbG93ID0gdGhpcy5pc0JhbGFuY2VkID8gMC40MiArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMikgKiAwLjA4IDogMC4xNDtcbiAgICB0aGlzLnNjYWxlc0dsb3cuc2V0QWxwaGEoUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuc2NhbGVzR2xvdy5hbHBoYSwgdGFyZ2V0R2xvdywgTWF0aC5taW4oMSwgY2xhbXBlZER0ICogNSkpKTtcblxuICAgIC8vIERyaWZ0IGFtYmllbnQgZHVzdCBtb3Rlc1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBmb3IgKGNvbnN0IG1vdGUgb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG1vdGUuc3ByaXRlLnggKz0gbW90ZS52eCAqIGNsYW1wZWREdDtcbiAgICAgIG1vdGUuc3ByaXRlLnkgKz0gbW90ZS52eSAqIGNsYW1wZWREdDtcbiAgICAgIG1vdGUuc3ByaXRlLnNldEFscGhhKG1vdGUuYmFzZUFscGhhICogKDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMS40ICsgbW90ZS5waGFzZSkpKTtcbiAgICAgIGlmIChtb3RlLnNwcml0ZS55IDwgLTIwKSB7XG4gICAgICAgIG1vdGUuc3ByaXRlLnkgPSBoICsgMjA7XG4gICAgICAgIG1vdGUuc3ByaXRlLnggPSBNYXRoLnJhbmRvbSgpICogdztcbiAgICAgIH1cbiAgICAgIGlmIChtb3RlLnNwcml0ZS54IDwgLTIwKSBtb3RlLnNwcml0ZS54ID0gdyArIDIwO1xuICAgICAgaWYgKG1vdGUuc3ByaXRlLnggPiB3ICsgMjApIG1vdGUuc3ByaXRlLnggPSAtMjA7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGltcGFjdCBzcGFyayBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya1BhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtQYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gY2xhbXBlZER0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICB0aGlzLnNwYXJrUGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnZ5ICs9IDI2MCAqIGNsYW1wZWREdDtcbiAgICAgIHAuc3ByaXRlLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAuc3ByaXRlLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIHAuc3ByaXRlLnJvdGF0aW9uICs9IHAuc3BpbiAqIGNsYW1wZWREdDtcbiAgICAgIGNvbnN0IHQgPSAxIC0gcC5saWZlIC8gcC5tYXhMaWZlO1xuICAgICAgcC5zcHJpdGUuc2V0QWxwaGEodCAqIDAuOTUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltU3RlcChkZWx0YSAvIDEwMDApO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDYXNlRGF0YSwgRXhoaWJpdENhdGVnb3J5LCBFeGhpYml0SXRlbSwgR2FtZVBoYXNlLCBHYW1lU2NyZWVuLCBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIENvdXJ0cm9vbVVJQ2FsbGJhY2tzIHtcbiAgb25TdGFydENvdXJ0OiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdENhc2U6IChjYXNlSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Tb3J0RXhoaWJpdDogKGV4aGliaXRJZDogc3RyaW5nLCBjYXRlZ29yeTogRXhoaWJpdENhdGVnb3J5KSA9PiB7IG9rOiBib29sZWFuOyBtZXNzYWdlOiBzdHJpbmcgfTtcbiAgb25TZWxlY3RSZWFzb25pbmc6IChvcHRpb25JZDogc3RyaW5nKSA9PiB7IG9rOiBib29sZWFuOyBtZXNzYWdlOiBzdHJpbmcgfTtcbiAgb25OZXh0Q2FzZTogKCkgPT4gdm9pZDtcbiAgb25SZXBsYXlDYXNlOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uUGlja3VwQ2FyZDogKCkgPT4gdm9pZDtcbiAgb25VaUNsaWNrOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFVJUmVuZGVyU3RhdGUge1xuICBzY3JlZW46IEdhbWVTY3JlZW47XG4gIHBoYXNlOiBHYW1lUGhhc2U7XG4gIGNhc2VzOiBDYXNlRGF0YVtdO1xuICBjYXNlSW5kZXg6IG51bWJlcjtcbiAgc2NvcmU6IG51bWJlcjtcbiAgY2FzZVNjb3JlOiBudW1iZXI7XG4gIGNhc2VTdGFyczogbnVtYmVyO1xuICBhY2N1cmFjeVBjdDogbnVtYmVyO1xuICBtaXN0YWtlczogbnVtYmVyO1xuICBzb3J0ZWRNYXA6IFJlY29yZDxzdHJpbmcsIEV4aGliaXRDYXRlZ29yeT47XG4gIHdyb25nUmVhc29uaW5nSWRzOiBzdHJpbmdbXTtcbiAgY29ycmVjdFJlYXNvbmluZ0lkOiBzdHJpbmcgfCBudWxsO1xuICBmZWVkYmFja1RleHQ6IHN0cmluZztcbiAgZmVlZGJhY2tUb25lOiAnaW5mbycgfCAnY29ycmVjdCcgfCAnd3JvbmcnO1xuICBzYXZlOiBTYXZlRGF0YTtcbiAgaXNNdXRlZDogYm9vbGVhbjtcbn1cblxuY29uc3QgVFJBWV9NRVRBOiBBcnJheTx7IGNhdGVnb3J5OiBFeGhpYml0Q2F0ZWdvcnk7IHRpdGxlOiBzdHJpbmc7IGtleTogc3RyaW5nOyBkZXNjOiBzdHJpbmcgfT4gPSBbXG4gIHtcbiAgICBjYXRlZ29yeTogJ3N0cm9uZycsXG4gICAgdGl0bGU6ICdTdHJvbmcgRXZpZGVuY2UnLFxuICAgIGtleTogJzEnLFxuICAgIGRlc2M6ICdWZXJpZmllZCBkYXRhLCBzdHVkaWVzLCBvciBjb25jcmV0ZSBmYWN0cyBwcm92aW5nIHRoZSBjbGFpbSdcbiAgfSxcbiAge1xuICAgIGNhdGVnb3J5OiAnYW5lY2RvdGUnLFxuICAgIHRpdGxlOiAnV2VhayBBbmVjZG90ZScsXG4gICAga2V5OiAnMicsXG4gICAgZGVzYzogJ1BlcnNvbmFsIHN0b3JpZXMgb3IgZW1vdGlvbmFsIGFwcGVhbHMgbGFja2luZyBmYWN0dWFsIGJhY2tpbmcnXG4gIH0sXG4gIHtcbiAgICBjYXRlZ29yeTogJ2Rpc3RyYWN0b3InLFxuICAgIHRpdGxlOiAnT2ZmLVRvcGljIERpc3RyYWN0b3InLFxuICAgIGtleTogJzMnLFxuICAgIGRlc2M6ICdVbnJlbGF0ZWQgdHJpdmlhIG9yIHRhbmdlbnRpYWwgZmFjdHMgb2ZmIHRoZSBjbGFpbSdcbiAgfVxuXTtcblxuZXhwb3J0IGNsYXNzIENvdXJ0cm9vbVVJIHtcbiAgcHJpdmF0ZSByb290OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYjogQ291cnRyb29tVUlDYWxsYmFja3M7XG4gIHByaXZhdGUgc2VsZWN0ZWRFeGhpYml0SWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRvY2tldE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0U3RhdGU6IFVJUmVuZGVyU3RhdGUgfCBudWxsID0gbnVsbDtcblxuICAvLyBQb2ludGVyIGRyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnZ2luZ0lkOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnR2hvc3Q6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WSA9IDA7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCYXIhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkZXNrU3RhZ2UhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZXJkaWN0QmFja2Ryb3AhOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkb2NrZXRCYWNrZHJvcCE6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYm91bmRLZXlEb3duOiAoZTogS2V5Ym9hcmRFdmVudCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZFBvaW50ZXJNb3ZlOiAoZTogUG9pbnRlckV2ZW50KSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kUG9pbnRlclVwOiAoZTogUG9pbnRlckV2ZW50KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKHJvb3Q6IEhUTUxFbGVtZW50LCBjYWxsYmFja3M6IENvdXJ0cm9vbVVJQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5yb290ID0gcm9vdDtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuYnVpbGRTaGVsbCgpO1xuXG4gICAgdGhpcy5ib3VuZEtleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCkgPT4gdGhpcy5oYW5kbGVLZXlEb3duKGUpO1xuICAgIHRoaXMuYm91bmRQb2ludGVyTW92ZSA9IChlOiBQb2ludGVyRXZlbnQpID0+IHRoaXMuaGFuZGxlUG9pbnRlck1vdmUoZSk7XG4gICAgdGhpcy5ib3VuZFBvaW50ZXJVcCA9IChlOiBQb2ludGVyRXZlbnQpID0+IHRoaXMuaGFuZGxlUG9pbnRlclVwKGUpO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmJvdW5kS2V5RG93bik7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgdGhpcy5ib3VuZFBvaW50ZXJNb3ZlKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgdGhpcy5ib3VuZFBvaW50ZXJVcCk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCB0aGlzLmJvdW5kUG9pbnRlclVwKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRTaGVsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gJyc7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmlkID0gJ3RpdGxlLW92ZXJsYXknO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0aGlzLnRpdGxlT3ZlcmxheSk7XG5cbiAgICB0aGlzLmh1ZEJhciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2hlYWRlcicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTmFtZSA9ICdodWQtYmFyJztcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5odWRCYXIpO1xuXG4gICAgdGhpcy5kZXNrU3RhZ2UgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdtYWluJyk7XG4gICAgdGhpcy5kZXNrU3RhZ2UuY2xhc3NOYW1lID0gJ2Rlc2stc3RhZ2UnO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0aGlzLmRlc2tTdGFnZSk7XG5cbiAgICB0aGlzLnZlcmRpY3RCYWNrZHJvcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRoaXMudmVyZGljdEJhY2tkcm9wLmNsYXNzTmFtZSA9ICdtb2RhbC1iYWNrZHJvcCBoaWRkZW4nO1xuICAgIHRoaXMucm9vdC5hcHBlbmRDaGlsZCh0aGlzLnZlcmRpY3RCYWNrZHJvcCk7XG5cbiAgICB0aGlzLmRvY2tldEJhY2tkcm9wID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgdGhpcy5kb2NrZXRCYWNrZHJvcC5jbGFzc05hbWUgPSAnbW9kYWwtYmFja2Ryb3AgaGlkZGVuJztcbiAgICB0aGlzLnJvb3QuYXBwZW5kQ2hpbGQodGhpcy5kb2NrZXRCYWNrZHJvcCk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKHN0YXRlOiBVSVJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0U3RhdGUgPSBzdGF0ZTtcbiAgICBjb25zdCBjdXJyZW50Q2FzZSA9IHN0YXRlLmNhc2VzW3N0YXRlLmNhc2VJbmRleF07XG4gICAgY29uc3QgdW5zb3J0ZWQgPSBjdXJyZW50Q2FzZS5leGhpYml0cy5maWx0ZXIoKGV4KSA9PiAhc3RhdGUuc29ydGVkTWFwW2V4LmlkXSk7XG5cbiAgICAvLyBFbnN1cmUgc2VsZWN0ZWRFeGhpYml0SWQgc3RheXMgdmFsaWQgZHVyaW5nIHNvcnRpbmdcbiAgICBpZiAoc3RhdGUucGhhc2UgPT09ICdzb3J0aW5nJykge1xuICAgICAgaWYgKCF0aGlzLnNlbGVjdGVkRXhoaWJpdElkIHx8ICF1bnNvcnRlZC5zb21lKChleCkgPT4gZXguaWQgPT09IHRoaXMuc2VsZWN0ZWRFeGhpYml0SWQpKSB7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRFeGhpYml0SWQgPSB1bnNvcnRlZC5sZW5ndGggPiAwID8gdW5zb3J0ZWRbMF0uaWQgOiBudWxsO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNlbGVjdGVkRXhoaWJpdElkID0gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlclRpdGxlT3ZlcmxheShzdGF0ZSk7XG4gICAgdGhpcy5yZW5kZXJIdWQoc3RhdGUsIGN1cnJlbnRDYXNlKTtcbiAgICB0aGlzLnJlbmRlckRlc2tTdGFnZShzdGF0ZSwgY3VycmVudENhc2UsIHVuc29ydGVkKTtcbiAgICB0aGlzLnJlbmRlclZlcmRpY3RNb2RhbChzdGF0ZSwgY3VycmVudENhc2UpO1xuICAgIHRoaXMucmVuZGVyRG9ja2V0TW9kYWwoc3RhdGUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJUaXRsZU92ZXJsYXkoc3RhdGU6IFVJUmVuZGVyU3RhdGUpOiB2b2lkIHtcbiAgICBpZiAoc3RhdGUuc2NyZWVuICE9PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCB0b3RhbFN0YXJzID0gT2JqZWN0LnZhbHVlcyhzdGF0ZS5zYXZlLmNhc2VTdGFycykucmVkdWNlKChhLCBiKSA9PiBhICsgYiwgMCk7XG4gICAgY29uc3QgbWF4U3RhcnMgPSBzdGF0ZS5jYXNlcy5sZW5ndGggKiAzO1xuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IGNvbnRyb2xIaW50ID0gaXNDb2Fyc2VcbiAgICAgID8gJ1RhcCBvciBkcmFnIGV4aGliaXQgZm9sZGVycyBpbnRvIHRoZSBkZXNrIHRyYXlzLidcbiAgICAgIDogJ0RyYWcgZXhoaWJpdCBmb2xkZXJzIGludG8gdHJheXMsIG9yIGNsaWNrICYgcHJlc3MgMVx1MjAxMzMuJztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1wbGFxdWVcIj5cbiAgICAgICAgPGltZyBjbGFzcz1cInRpdGxlLXNlYWxcIiBzcmM9XCJhc3NldHMvc3ByaXRlcy93YXhfc2VhbC5wbmdcIiBhbHQ9XCJKdWRpY2lhbCBXYXggU2VhbFwiIC8+XG4gICAgICAgIDxwIGNsYXNzPVwidGl0bGUta2lja2VyXCI+QXBwZWxsYXRlIE1vb3QgQ291cnQgXHUwMEI3IENFUiBCZW5jaDwvcD5cbiAgICAgICAgPGgxIGNsYXNzPVwidGl0bGUtaGVhZGluZ1wiPkdhdmVsIG9mIFJlYXNvbjwvaDE+XG4gICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3VidGl0bGVcIj5cbiAgICAgICAgICBXZWlnaCBlYWNoIHBlcnN1YXNpdmUgYnJpZWYgZnJvbSB0aGUganVkZ2VcdTIwMTlzIGRlc2suIFNlcGFyYXRlIHZlcmlmaWVkIGV2aWRlbmNlIGZyb20gZW1vdGlvbmFsIGFwcGVhbHMsIHRoZW4gbGluayB0aGUgc3Ryb25nZXN0IHByb29mIHRvIGEgc291bmQgUmVhc29uaW5nIHdhcnJhbnQuXG4gICAgICAgIDwvcD5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLXBpbGxhcnNcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLWNoaXBcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+MS4gQ2xhaW08L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuPkluc3BlY3QgdGhlIHBpbm5lZCBicmllZjwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLWNoaXBcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+Mi4gRXZpZGVuY2U8L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuPlNvcnQgZGF0YSB2cy4gYW5lY2RvdGVzPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsYXItY2hpcFwiPlxuICAgICAgICAgICAgPHN0cm9uZz4zLiBSZWFzb25pbmc8L3N0cm9uZz5cbiAgICAgICAgICAgIDxzcGFuPkJyaWRnZSBwcm9vZiB0byB2ZXJkaWN0PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGJ1dHRvbiBpZD1cImJ0bi1zdGFydC1jb3VydFwiIGNsYXNzPVwiYnRuLWJyYXNzIGludGVyYWN0aXZlXCIgdHlwZT1cImJ1dHRvblwiPlxuICAgICAgICAgICR7c3RhdGUuc2F2ZS50b3RhbENhc2VzU29sdmVkID4gMCA/ICdSZXN1bWUgQ291cnQnIDogJ09wZW4gQ291cnQnfVxuICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1wcm9ncmVzcy1ub3RlXCI+XG4gICAgICAgICAgJHtjb250cm9sSGludH0ke3RvdGFsU3RhcnMgPiAwID8gYCBcdTAwQjcgQmVuY2ggUmVjb3JkOiAke3RvdGFsU3RhcnN9LyR7bWF4U3RhcnN9IFx1MjYwNWAgOiAnJ31cbiAgICAgICAgPC9wPlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IHN0YXJ0QnRuID0gdGhpcy50aXRsZU92ZXJsYXkucXVlcnlTZWxlY3RvcjxIVE1MQnV0dG9uRWxlbWVudD4oJyNidG4tc3RhcnQtY291cnQnKTtcbiAgICBzdGFydEJ0bj8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRDb3VydCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJIdWQoc3RhdGU6IFVJUmVuZGVyU3RhdGUsIGN1cnJlbnRDYXNlOiBDYXNlRGF0YSk6IHZvaWQge1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuaHVkQmFyLnN0eWxlLnZpc2liaWxpdHkgPSAnaGlkZGVuJztcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5odWRCYXIuc3R5bGUudmlzaWJpbGl0eSA9ICd2aXNpYmxlJztcblxuICAgIGNvbnN0IHBoYXNlTGFiZWwgPVxuICAgICAgc3RhdGUucGhhc2UgPT09ICdzb3J0aW5nJ1xuICAgICAgICA/ICdQaGFzZSAxIFx1MDBCNyBTb3J0IEV4aGliaXRzJ1xuICAgICAgICA6IHN0YXRlLnBoYXNlID09PSAncmVhc29uaW5nJ1xuICAgICAgICAgID8gJ1BoYXNlIDIgXHUwMEI3IFJlYXNvbmluZyBCcmlkZ2UnXG4gICAgICAgICAgOiAnVmVyZGljdCBEZWxpdmVyZWQnO1xuXG4gICAgdGhpcy5odWRCYXIuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGwgaW50ZXJhY3RpdmVcIiBpZD1cImh1ZC1jYXNlLXBpbGxcIiB0aXRsZT1cIk9wZW4gQ2FzZSBEb2NrZXRcIiBzdHlsZT1cImN1cnNvcjpwb2ludGVyO1wiPlxuICAgICAgICAgIDxzcGFuPkNhc2UgPHNwYW4gY2xhc3M9XCJhY2NlbnRcIj4ke2N1cnJlbnRDYXNlLm51bWJlcn0vJHtzdGF0ZS5jYXNlcy5sZW5ndGh9PC9zcGFuPjwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj5cdTAwQjcgJHt0aGlzLmVzY2FwZUh0bWwoY3VycmVudENhc2UudGl0bGUpfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbCBwaGFzZS1iYWRnZVwiPiR7cGhhc2VMYWJlbH08L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1ncm91cFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cbiAgICAgICAgICA8c3Bhbj5TY29yZSA8c3BhbiBjbGFzcz1cImFjY2VudFwiPiR7c3RhdGUuc2NvcmV9PC9zcGFuPjwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeSBodWQtYnRuIGludGVyYWN0aXZlXCIgaWQ9XCJidG4tZG9ja2V0XCI+RG9ja2V0PC9idXR0b24+XG4gICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwiYnRuLXNlY29uZGFyeSBodWQtYnRuIGludGVyYWN0aXZlXCIgaWQ9XCJidG4tbXV0ZVwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgU291bmRcIj5cbiAgICAgICAgICAke3N0YXRlLmlzTXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvIE9uJ31cbiAgICAgICAgPC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5odWRCYXIucXVlcnlTZWxlY3RvcignI2h1ZC1jYXNlLXBpbGwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5kb2NrZXRPcGVuID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5yZW5kZXJEb2NrZXRNb2RhbCh0aGlzLmxhc3RTdGF0ZSk7XG4gICAgfSk7XG4gICAgdGhpcy5odWRCYXIucXVlcnlTZWxlY3RvcignI2J0bi1kb2NrZXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5kb2NrZXRPcGVuID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5yZW5kZXJEb2NrZXRNb2RhbCh0aGlzLmxhc3RTdGF0ZSk7XG4gICAgfSk7XG4gICAgdGhpcy5odWRCYXIucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgY29uc3QgYnRuID0gdGhpcy5odWRCYXIucXVlcnlTZWxlY3RvcignI2J0bi1tdXRlJyk7XG4gICAgICBpZiAoYnRuKSBidG4udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNdXRlZCcgOiAnQXVkaW8gT24nO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJEZXNrU3RhZ2Uoc3RhdGU6IFVJUmVuZGVyU3RhdGUsIGN1cnJlbnRDYXNlOiBDYXNlRGF0YSwgdW5zb3J0ZWQ6IEV4aGliaXRJdGVtW10pOiB2b2lkIHtcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmRlc2tTdGFnZS5zdHlsZS52aXNpYmlsaXR5ID0gJ2hpZGRlbic7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZGVza1N0YWdlLnN0eWxlLnZpc2liaWxpdHkgPSAndmlzaWJsZSc7XG5cbiAgICBjb25zdCBzb3J0ZWRDb3VudCA9IE9iamVjdC5rZXlzKHN0YXRlLnNvcnRlZE1hcCkubGVuZ3RoO1xuICAgIGNvbnN0IHRvdGFsQ291bnQgPSBjdXJyZW50Q2FzZS5leGhpYml0cy5sZW5ndGg7XG5cbiAgICBjb25zdCBzdHJvbmdFeGhpYml0cyA9IGN1cnJlbnRDYXNlLmV4aGliaXRzLmZpbHRlcigoZXgpID0+IGV4LmNhdGVnb3J5ID09PSAnc3Ryb25nJyk7XG5cbiAgICBjb25zdCBpc1NvcnRpbmcgPSBzdGF0ZS5waGFzZSA9PT0gJ3NvcnRpbmcnO1xuICAgIGNvbnN0IGlzUmVhc29uaW5nID0gc3RhdGUucGhhc2UgPT09ICdyZWFzb25pbmcnIHx8IHN0YXRlLnBoYXNlID09PSAndmVyZGljdCc7XG5cbiAgICB0aGlzLmRlc2tTdGFnZS5pbm5lckhUTUwgPSBgXG4gICAgICA8c2VjdGlvbiBjbGFzcz1cImNsYWltLWJyaWVmIGludGVyYWN0aXZlXCIgYXJpYS1sYWJlbD1cIkNhc2UgQ2xhaW1cIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNsYWltLWhlYWRlclwiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2xhaW0tbGFiZWxcIj5EZWJhdGFibGUgQ2xhaW0gXHUwMEI3IEJyaWVmICMwJHtjdXJyZW50Q2FzZS5udW1iZXJ9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2xhaW0tY2FzZS1tZXRhXCI+JHt0aGlzLmVzY2FwZUh0bWwoY3VycmVudENhc2UudGllckxhYmVsKX0gXHUwMEI3ICR7c29ydGVkQ291bnR9LyR7dG90YWxDb3VudH0gRXhoaWJpdHMgRmlsZWQ8L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8aDIgY2xhc3M9XCJjbGFpbS10ZXh0XCI+XHUyMDFDJHt0aGlzLmVzY2FwZUh0bWwoY3VycmVudENhc2UuY2xhaW0pfVx1MjAxRDwvaDI+XG4gICAgICA8L3NlY3Rpb24+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1zbG90XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1iYW5uZXIgJHtzdGF0ZS5mZWVkYmFja1RvbmV9XCIgcm9sZT1cInN0YXR1c1wiIGFyaWEtbGl2ZT1cInBvbGl0ZVwiPlxuICAgICAgICAgICR7dGhpcy5lc2NhcGVIdG1sKHN0YXRlLmZlZWRiYWNrVGV4dCl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDwhLS0gUEhBU0UgMTogRVhISUJJVCBTT1JUSU5HIC0tPlxuICAgICAgPHNlY3Rpb24gY2xhc3M9XCJwaGFzZS1jb250YWluZXIgJHtpc1NvcnRpbmcgPyAnJyA6ICdoaWRkZW4nfVwiIGlkPVwicGhhc2Utc29ydGluZ1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZXhoaWJpdC1kZWNrLXdyYXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXhoaWJpdC1jYXJkcy1yb3dcIiBpZD1cImV4aGliaXQtY2FyZHMtcm93XCI+XG4gICAgICAgICAgICAke3Vuc29ydGVkXG4gICAgICAgICAgICAgIC5tYXAoXG4gICAgICAgICAgICAgICAgKGV4KSA9PiBgXG4gICAgICAgICAgICAgIDxhcnRpY2xlXG4gICAgICAgICAgICAgICAgY2xhc3M9XCJleGhpYml0LWNhcmQgaW50ZXJhY3RpdmUgJHtleC5pZCA9PT0gdGhpcy5zZWxlY3RlZEV4aGliaXRJZCA/ICdzZWxlY3RlZCcgOiAnJ31cIlxuICAgICAgICAgICAgICAgIGRhdGEtZXhoaWJpdC1pZD1cIiR7ZXguaWR9XCJcbiAgICAgICAgICAgICAgICB0YWJpbmRleD1cIjBcIlxuICAgICAgICAgICAgICA+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImV4aGliaXQtdG9wXCI+XG4gICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImV4aGliaXQtY29kZVwiPiR7dGhpcy5lc2NhcGVIdG1sKGV4LmNvZGUpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXhoaWJpdC1zb3VyY2VcIj4ke3RoaXMuZXNjYXBlSHRtbChleC5zb3VyY2UpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICA8cCBjbGFzcz1cImV4aGliaXQtYm9keVwiPiR7dGhpcy5lc2NhcGVIdG1sKGV4LnRleHQpfTwvcD5cbiAgICAgICAgICAgICAgPC9hcnRpY2xlPlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInRyYXlzLWdyaWRcIiBpZD1cInRyYXlzLWdyaWRcIj5cbiAgICAgICAgICAke1RSQVlfTUVUQS5tYXAoKHRyYXkpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGZpbGVkID0gY3VycmVudENhc2UuZXhoaWJpdHMuZmlsdGVyKChleCkgPT4gc3RhdGUuc29ydGVkTWFwW2V4LmlkXSA9PT0gdHJheS5jYXRlZ29yeSk7XG4gICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVzay10cmF5IGludGVyYWN0aXZlXCIgZGF0YS1jYXRlZ29yeT1cIiR7dHJheS5jYXRlZ29yeX1cIiByb2xlPVwiYnV0dG9uXCIgdGFiaW5kZXg9XCIwXCI+XG4gICAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmF5LWhlYWRcIj5cbiAgICAgICAgICAgICAgICAgICAgPGgzIGNsYXNzPVwidHJheS10aXRsZVwiPiR7dHJheS50aXRsZX08L2gzPlxuICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyYXkta2V5XCI+JHt0cmF5LmtleX08L3NwYW4+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwidHJheS1kZXNjXCI+JHt0cmF5LmRlc2N9PC9wPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0cmF5LWZpbGVkLWxpc3RcIj5cbiAgICAgICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgICAgIGZpbGVkLmxlbmd0aCA+IDBcbiAgICAgICAgICAgICAgICAgICAgICA/IGZpbGVkLm1hcCgoZXgpID0+IGA8c3BhbiBjbGFzcz1cImZpbGVkLWNoaXBcIj4ke3RoaXMuZXNjYXBlSHRtbChleC5jb2RlKX0gXHUyNzEzPC9zcGFuPmApLmpvaW4oJycpXG4gICAgICAgICAgICAgICAgICAgICAgOiBgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojOWQ4YTZlO1wiPkRyb3Agb3IgdGFwIHRvIGZpbGU8L3NwYW4+YFxuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgfSkuam9pbignJyl9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9zZWN0aW9uPlxuXG4gICAgICA8IS0tIFBIQVNFIDI6IFJFQVNPTklORyBCUklER0UgLS0+XG4gICAgICA8c2VjdGlvbiBjbGFzcz1cInBoYXNlLWNvbnRhaW5lciAke2lzUmVhc29uaW5nID8gJycgOiAnaGlkZGVuJ31cIiBpZD1cInBoYXNlLXJlYXNvbmluZ1wiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYnJpZGdlLWV2aWRlbmNlLXN0cmlwIGludGVyYWN0aXZlXCI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJicmlkZ2Utc3RyaXAtdGl0bGVcIj5WZXJpZmllZCBTdHJvbmcgRXZpZGVuY2UgXHUyMDE0IExpbmsgdG8gQ2xhaW08L3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJyaWRnZS1ldmlkZW5jZS1pdGVtc1wiPlxuICAgICAgICAgICAgJHtzdHJvbmdFeGhpYml0c1xuICAgICAgICAgICAgICAubWFwKFxuICAgICAgICAgICAgICAgIChleCkgPT4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYnJpZGdlLWV2LWNhcmRcIj5cbiAgICAgICAgICAgICAgICA8c3Ryb25nPiR7dGhpcy5lc2NhcGVIdG1sKGV4LmNvZGUpfSAoJHt0aGlzLmVzY2FwZUh0bWwoZXguc291cmNlKX0pOjwvc3Ryb25nPlxuICAgICAgICAgICAgICAgIDxzcGFuPiR7dGhpcy5lc2NhcGVIdG1sKGV4LnRleHQpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICBgXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8cCBjbGFzcz1cImJyaWRnZS1wcm9tcHRcIj5TZWxlY3QgdGhlIFJlYXNvbmluZyBXYXJyYW50IHRoYXQgZXhwbGFpbnMgV0hZIHRoaXMgZXZpZGVuY2UgcHJvdmVzIHRoZSBDbGFpbTo8L3A+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cIndhcnJhbnRzLWdyaWRcIiBpZD1cIndhcnJhbnRzLWdyaWRcIj5cbiAgICAgICAgICAke2N1cnJlbnRDYXNlLnJlYXNvbmluZ09wdGlvbnNcbiAgICAgICAgICAgIC5tYXAoKG9wdCwgaWR4KSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IHdyb25nUGlja2VkID0gc3RhdGUud3JvbmdSZWFzb25pbmdJZHMuaW5jbHVkZXMob3B0LmlkKTtcbiAgICAgICAgICAgICAgY29uc3QgY29ycmVjdFBpY2tlZCA9IHN0YXRlLmNvcnJlY3RSZWFzb25pbmdJZCA9PT0gb3B0LmlkO1xuICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICA8YnV0dG9uXG4gICAgICAgICAgICAgICAgdHlwZT1cImJ1dHRvblwiXG4gICAgICAgICAgICAgICAgY2xhc3M9XCJ3YXJyYW50LWNhcmQgaW50ZXJhY3RpdmUgJHt3cm9uZ1BpY2tlZCA/ICd3cm9uZy1waWNrZWQnIDogJyd9ICR7Y29ycmVjdFBpY2tlZCA/ICdjb3JyZWN0LXBpY2tlZCcgOiAnJ31cIlxuICAgICAgICAgICAgICAgIGRhdGEtb3B0aW9uLWlkPVwiJHtvcHQuaWR9XCJcbiAgICAgICAgICAgICAgICAke3N0YXRlLnBoYXNlID09PSAndmVyZGljdCcgPyAnZGlzYWJsZWQnIDogJyd9XG4gICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwid2FycmFudC1oZWFkXCI+XG4gICAgICAgICAgICAgICAgICA8c3Bhbj4ke3RoaXMuZXNjYXBlSHRtbChvcHQubGFiZWwpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuPktleSAke2lkeCArIDF9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxwIGNsYXNzPVwid2FycmFudC10ZXh0XCI+JHt0aGlzLmVzY2FwZUh0bWwob3B0LnRleHQpfTwvcD5cbiAgICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cIndhcnJhbnQtY3RhXCI+JHtcbiAgICAgICAgICAgICAgICAgIGNvcnJlY3RQaWNrZWQgPyAnV2FycmFudCBTdXN0YWluZWQgXHUyNzEzJyA6IHdyb25nUGlja2VkID8gJ092ZXJydWxlZCBcdTIwMTQgVHJ5IEFub3RoZXInIDogJ0xpbmsgUmVhc29uaW5nIFx1MjE5MidcbiAgICAgICAgICAgICAgICB9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgICB9KVxuICAgICAgICAgICAgLmpvaW4oJycpfVxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvc2VjdGlvbj5cbiAgICBgO1xuXG4gICAgdGhpcy5iaW5kU29ydGluZ0V2ZW50cygpO1xuICAgIHRoaXMuYmluZFJlYXNvbmluZ0V2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kU29ydGluZ0V2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBjYXJkcyA9IHRoaXMuZGVza1N0YWdlLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuZXhoaWJpdC1jYXJkJyk7XG4gICAgY2FyZHMuZm9yRWFjaCgoY2FyZCkgPT4ge1xuICAgICAgY29uc3QgZXhJZCA9IGNhcmQuZGF0YXNldC5leGhpYml0SWQ7XG4gICAgICBpZiAoIWV4SWQpIHJldHVybjtcblxuICAgICAgY2FyZC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlOiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgICAgaWYgKGUuYnV0dG9uICE9PSAwICYmIGUucG9pbnRlclR5cGUgPT09ICdtb3VzZScpIHJldHVybjtcbiAgICAgICAgdGhpcy5zZWxlY3RlZEV4aGliaXRJZCA9IGV4SWQ7XG4gICAgICAgIHRoaXMuZHJhZ2dpbmdJZCA9IGV4SWQ7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0WCA9IGUuY2xpZW50WDtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnRZID0gZS5jbGllbnRZO1xuICAgICAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuXG4gICAgICAgIC8vIEhpZ2hsaWdodCBzZWxlY3RlZCBpbW1lZGlhdGVseVxuICAgICAgICBjYXJkcy5mb3JFYWNoKChjKSA9PiBjLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgYy5kYXRhc2V0LmV4aGliaXRJZCA9PT0gZXhJZCkpO1xuICAgICAgICB0aGlzLmNiLm9uUGlja3VwQ2FyZCgpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICBjb25zdCB0cmF5cyA9IHRoaXMuZGVza1N0YWdlLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuZGVzay10cmF5Jyk7XG4gICAgdHJheXMuZm9yRWFjaCgodHJheSkgPT4ge1xuICAgICAgY29uc3QgY2F0ID0gdHJheS5kYXRhc2V0LmNhdGVnb3J5IGFzIEV4aGliaXRDYXRlZ29yeSB8IHVuZGVmaW5lZDtcbiAgICAgIGlmICghY2F0KSByZXR1cm47XG5cbiAgICAgIHRyYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICghdGhpcy5zZWxlY3RlZEV4aGliaXRJZCkgcmV0dXJuO1xuICAgICAgICB0aGlzLmF0dGVtcHRTb3J0KHRoaXMuc2VsZWN0ZWRFeGhpYml0SWQsIGNhdCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFJlYXNvbmluZ0V2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBidXR0b25zID0gdGhpcy5kZXNrU3RhZ2UucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy53YXJyYW50LWNhcmQnKTtcbiAgICBidXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgY29uc3Qgb3B0SWQgPSBidG4uZGF0YXNldC5vcHRpb25JZDtcbiAgICAgIGlmICghb3B0SWQpIHJldHVybjtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5jYi5vblNlbGVjdFJlYXNvbmluZyhvcHRJZCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nSWQpIHJldHVybjtcblxuICAgIGNvbnN0IGR4ID0gZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRYO1xuICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5kcmFnU3RhcnRZO1xuICAgIGlmICghdGhpcy5kcmFnTW92ZWQgJiYgTWF0aC5oeXBvdChkeCwgZHkpID4gOCkge1xuICAgICAgdGhpcy5kcmFnTW92ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zcGF3bkRyYWdHaG9zdCh0aGlzLmRyYWdnaW5nSWQsIGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5kcmFnTW92ZWQgJiYgdGhpcy5kcmFnR2hvc3QpIHtcbiAgICAgIHRoaXMuZHJhZ0dob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFh9cHhgO1xuICAgICAgdGhpcy5kcmFnR2hvc3Quc3R5bGUudG9wID0gYCR7ZS5jbGllbnRZfXB4YDtcblxuICAgICAgLy8gSGlnaGxpZ2h0IGhvdmVyZWQgdHJheVxuICAgICAgY29uc3QgdHJheXMgPSB0aGlzLmRlc2tTdGFnZS5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignLmRlc2stdHJheScpO1xuICAgICAgdHJheXMuZm9yRWFjaCgodHJheSkgPT4ge1xuICAgICAgICBjb25zdCByZWN0ID0gdHJheS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgY29uc3Qgb3ZlciA9XG4gICAgICAgICAgZS5jbGllbnRYID49IHJlY3QubGVmdCAmJlxuICAgICAgICAgIGUuY2xpZW50WCA8PSByZWN0LnJpZ2h0ICYmXG4gICAgICAgICAgZS5jbGllbnRZID49IHJlY3QudG9wICYmXG4gICAgICAgICAgZS5jbGllbnRZIDw9IHJlY3QuYm90dG9tO1xuICAgICAgICB0cmF5LmNsYXNzTGlzdC50b2dnbGUoJ2Ryb3AtaG92ZXInLCBvdmVyKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlclVwKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnZ2luZ0lkKSByZXR1cm47XG4gICAgY29uc3QgZXhJZCA9IHRoaXMuZHJhZ2dpbmdJZDtcbiAgICBjb25zdCBtb3ZlZCA9IHRoaXMuZHJhZ01vdmVkO1xuXG4gICAgdGhpcy5kcmFnZ2luZ0lkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuXG4gICAgaWYgKHRoaXMuZHJhZ0dob3N0KSB7XG4gICAgICB0aGlzLmRyYWdHaG9zdC5yZW1vdmUoKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0ID0gbnVsbDtcbiAgICB9XG5cbiAgICBjb25zdCBzb3VyY2VFbCA9IHRoaXMuZGVza1N0YWdlLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGAuZXhoaWJpdC1jYXJkW2RhdGEtZXhoaWJpdC1pZD1cIiR7ZXhJZH1cIl1gKTtcbiAgICBzb3VyY2VFbD8uY2xhc3NMaXN0LnJlbW92ZSgnZHJhZ2dpbmctc291cmNlJyk7XG5cbiAgICBsZXQgZHJvcHBlZENhdGVnb3J5OiBFeGhpYml0Q2F0ZWdvcnkgfCBudWxsID0gbnVsbDtcbiAgICBjb25zdCB0cmF5cyA9IHRoaXMuZGVza1N0YWdlLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCcuZGVzay10cmF5Jyk7XG4gICAgdHJheXMuZm9yRWFjaCgodHJheSkgPT4ge1xuICAgICAgdHJheS5jbGFzc0xpc3QucmVtb3ZlKCdkcm9wLWhvdmVyJyk7XG4gICAgICBpZiAobW92ZWQpIHtcbiAgICAgICAgY29uc3QgcmVjdCA9IHRyYXkuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICAgIGlmIChcbiAgICAgICAgICBlLmNsaWVudFggPj0gcmVjdC5sZWZ0ICYmXG4gICAgICAgICAgZS5jbGllbnRYIDw9IHJlY3QucmlnaHQgJiZcbiAgICAgICAgICBlLmNsaWVudFkgPj0gcmVjdC50b3AgJiZcbiAgICAgICAgICBlLmNsaWVudFkgPD0gcmVjdC5ib3R0b21cbiAgICAgICAgKSB7XG4gICAgICAgICAgZHJvcHBlZENhdGVnb3J5ID0gKHRyYXkuZGF0YXNldC5jYXRlZ29yeSBhcyBFeGhpYml0Q2F0ZWdvcnkpIHx8IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGlmIChtb3ZlZCAmJiBkcm9wcGVkQ2F0ZWdvcnkpIHtcbiAgICAgIHRoaXMuYXR0ZW1wdFNvcnQoZXhJZCwgZHJvcHBlZENhdGVnb3J5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRHJhZ0dob3N0KGV4aGliaXRJZDogc3RyaW5nLCB4OiBudW1iZXIsIHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNvdXJjZUVsID0gdGhpcy5kZXNrU3RhZ2UucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYC5leGhpYml0LWNhcmRbZGF0YS1leGhpYml0LWlkPVwiJHtleGhpYml0SWR9XCJdYCk7XG4gICAgaWYgKCFzb3VyY2VFbCkgcmV0dXJuO1xuICAgIHNvdXJjZUVsLmNsYXNzTGlzdC5hZGQoJ2RyYWdnaW5nLXNvdXJjZScpO1xuXG4gICAgY29uc3QgZ2hvc3QgPSBzb3VyY2VFbC5jbG9uZU5vZGUodHJ1ZSkgYXMgSFRNTEVsZW1lbnQ7XG4gICAgZ2hvc3QuY2xhc3NMaXN0LnJlbW92ZSgnZHJhZ2dpbmctc291cmNlJyk7XG4gICAgZ2hvc3QuY2xhc3NMaXN0LmFkZCgnZHJhZy1naG9zdCcpO1xuICAgIGdob3N0LnN0eWxlLmxlZnQgPSBgJHt4fXB4YDtcbiAgICBnaG9zdC5zdHlsZS50b3AgPSBgJHt5fXB4YDtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKGdob3N0KTtcbiAgICB0aGlzLmRyYWdHaG9zdCA9IGdob3N0O1xuICB9XG5cbiAgcHJpdmF0ZSBhdHRlbXB0U29ydChleGhpYml0SWQ6IHN0cmluZywgY2F0ZWdvcnk6IEV4aGliaXRDYXRlZ29yeSk6IHZvaWQge1xuICAgIGNvbnN0IHJlc3VsdCA9IHRoaXMuY2Iub25Tb3J0RXhoaWJpdChleGhpYml0SWQsIGNhdGVnb3J5KTtcbiAgICBpZiAoIXJlc3VsdC5vaykge1xuICAgICAgY29uc3QgY2FyZCA9IHRoaXMuZGVza1N0YWdlLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGAuZXhoaWJpdC1jYXJkW2RhdGEtZXhoaWJpdC1pZD1cIiR7ZXhoaWJpdElkfVwiXWApO1xuICAgICAgaWYgKGNhcmQpIHtcbiAgICAgICAgY2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdzaGFrZScpO1xuICAgICAgICB2b2lkIGNhcmQub2Zmc2V0V2lkdGg7XG4gICAgICAgIGNhcmQuY2xhc3NMaXN0LmFkZCgnc2hha2UnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZlcmRpY3RNb2RhbChzdGF0ZTogVUlSZW5kZXJTdGF0ZSwgY3VycmVudENhc2U6IENhc2VEYXRhKTogdm9pZCB7XG4gICAgaWYgKHN0YXRlLnBoYXNlICE9PSAndmVyZGljdCcgfHwgc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnZlcmRpY3RCYWNrZHJvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy52ZXJkaWN0QmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBjb25zdCBzdGFyc1N0ciA9ICdcdTI2MDUnLnJlcGVhdChzdGF0ZS5jYXNlU3RhcnMpICsgJ1x1MjYwNicucmVwZWF0KDMgLSBzdGF0ZS5jYXNlU3RhcnMpO1xuICAgIGNvbnN0IGhhc05leHQgPSBzdGF0ZS5jYXNlSW5kZXggPCBzdGF0ZS5jYXNlcy5sZW5ndGggLSAxO1xuICAgIGNvbnN0IHN0cm9uZ0V4ID0gY3VycmVudENhc2UuZXhoaWJpdHMuZmlsdGVyKChlKSA9PiBlLmNhdGVnb3J5ID09PSAnc3Ryb25nJyk7XG4gICAgY29uc3QgY29ycmVjdFdhcnJhbnQgPSBjdXJyZW50Q2FzZS5yZWFzb25pbmdPcHRpb25zLmZpbmQoKHIpID0+IHIuaXNDb3JyZWN0KTtcblxuICAgIHRoaXMudmVyZGljdEJhY2tkcm9wLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LWNhcmQgaW50ZXJhY3RpdmVcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZlcmRpY3QtdG9wXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwidmVyZGljdC1raWNrZXJcIj5WZXJkaWN0IERlbGl2ZXJlZCBcdTAwQjcgQ2FzZSAjMCR7Y3VycmVudENhc2UubnVtYmVyfTwvcD5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cInZlcmRpY3QtdGl0bGVcIj4ke2hhc05leHQgPyAnQnJpZWYgU3VzdGFpbmVkIScgOiAnQXBwZWxsYXRlIEJlbmNoIE1hc3RlcmVkISd9PC9oMj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8aW1nIGNsYXNzPVwidmVyZGljdC1zZWFsXCIgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvd2F4X3NlYWwucG5nXCIgYWx0PVwiV2F4IFNlYWxcIiAvPlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwidmVyZGljdC1zdGF0c1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPkp1ZGljaWFsIFJhdGluZzwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidmFsdWUgc3RhcnMtZ29sZFwiPiR7c3RhcnNTdHJ9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPkFjY3VyYWN5PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2YWx1ZVwiPiR7c3RhdGUuYWNjdXJhY3lQY3R9JTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGFiZWxcIj5DYXNlIFNjb3JlPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2YWx1ZVwiPiske3N0YXRlLmNhc2VTY29yZX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJjZXItcmVjYXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VyLXJlY2FwLXJvd1wiPjxzdHJvbmc+Q2xhaW06PC9zdHJvbmc+ICR7dGhpcy5lc2NhcGVIdG1sKGN1cnJlbnRDYXNlLmNsYWltKX08L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2VyLXJlY2FwLXJvd1wiPjxzdHJvbmc+U3Ryb25nIEV2aWRlbmNlOjwvc3Ryb25nPiAke3N0cm9uZ0V4XG4gICAgICAgICAgICAubWFwKChlKSA9PiBgJHtlLmNvZGV9ICgke2Uuc291cmNlfSlgKVxuICAgICAgICAgICAgLmpvaW4oJyAmICcpfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjZXItcmVjYXAtcm93XCI+PHN0cm9uZz5SZWFzb25pbmcgV2FycmFudDo8L3N0cm9uZz4gJHt0aGlzLmVzY2FwZUh0bWwoXG4gICAgICAgICAgICBjb3JyZWN0V2FycmFudD8udGV4dCA/PyAnJ1xuICAgICAgICAgICl9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LWFjdGlvbnNcIj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnkgaW50ZXJhY3RpdmVcIiBpZD1cImJ0bi12ZXJkaWN0LXJlcGxheVwiPlJlcGxheSBDYXNlPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJidG4tYnJhc3MgaW50ZXJhY3RpdmVcIiBpZD1cImJ0bi12ZXJkaWN0LW5leHRcIj5cbiAgICAgICAgICAgICR7aGFzTmV4dCA/IGBOZXh0IENhc2UgKCMwJHtjdXJyZW50Q2FzZS5udW1iZXIgKyAxfSkgXHUyMTkyYCA6ICdWaWV3IENhc2UgRG9ja2V0J31cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy52ZXJkaWN0QmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi12ZXJkaWN0LXJlcGxheScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25SZXBsYXlDYXNlKCk7XG4gICAgfSk7XG4gICAgdGhpcy52ZXJkaWN0QmFja2Ryb3AucXVlcnlTZWxlY3RvcignI2J0bi12ZXJkaWN0LW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoaGFzTmV4dCkge1xuICAgICAgICB0aGlzLmNiLm9uTmV4dENhc2UoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICAgIHRoaXMuZG9ja2V0T3BlbiA9IHRydWU7XG4gICAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5yZW5kZXJEb2NrZXRNb2RhbCh0aGlzLmxhc3RTdGF0ZSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckRvY2tldE1vZGFsKHN0YXRlOiBVSVJlbmRlclN0YXRlKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRvY2tldE9wZW4pIHtcbiAgICAgIHRoaXMuZG9ja2V0QmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZG9ja2V0QmFja2Ryb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLmRvY2tldEJhY2tkcm9wLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ2ZXJkaWN0LWNhcmQgaW50ZXJhY3RpdmVcIiByb2xlPVwiZGlhbG9nXCIgYXJpYS1tb2RhbD1cInRydWVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInZlcmRpY3QtdG9wXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwidmVyZGljdC1raWNrZXJcIj5BcHBlbGxhdGUgQ291cnRyb29tPC9wPlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwidmVyZGljdC10aXRsZVwiPkNhc2UgRG9ja2V0PC9oMj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImJ0bi1zZWNvbmRhcnkgaW50ZXJhY3RpdmVcIiBpZD1cImJ0bi1jbG9zZS1kb2NrZXRcIj5DbG9zZTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvY2tldC1saXN0XCI+XG4gICAgICAgICAgJHtzdGF0ZS5jYXNlc1xuICAgICAgICAgICAgLm1hcCgoYywgaWR4KSA9PiB7XG4gICAgICAgICAgICAgIGNvbnN0IHVubG9ja2VkID0gaWR4IDwgc3RhdGUuc2F2ZS51bmxvY2tlZENhc2VzO1xuICAgICAgICAgICAgICBjb25zdCBzdGFycyA9IHN0YXRlLnNhdmUuY2FzZVN0YXJzW2MuaWRdID8/IDA7XG4gICAgICAgICAgICAgIGNvbnN0IHN0YXJzTGFiZWwgPSB1bmxvY2tlZCA/ICdcdTI2MDUnLnJlcGVhdChzdGFycykgKyAnXHUyNjA2Jy5yZXBlYXQoMyAtIHN0YXJzKSA6ICdMb2NrZWQnO1xuICAgICAgICAgICAgICByZXR1cm4gYFxuICAgICAgICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgICAgICAgIHR5cGU9XCJidXR0b25cIlxuICAgICAgICAgICAgICAgICAgY2xhc3M9XCJkb2NrZXQtaXRlbSBpbnRlcmFjdGl2ZSAke2lkeCA9PT0gc3RhdGUuY2FzZUluZGV4ID8gJ2FjdGl2ZScgOiAnJ31cIlxuICAgICAgICAgICAgICAgICAgZGF0YS1jYXNlLWlkeD1cIiR7aWR4fVwiXG4gICAgICAgICAgICAgICAgICAke3VubG9ja2VkID8gJycgOiAnZGlzYWJsZWQnfVxuICAgICAgICAgICAgICAgID5cbiAgICAgICAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTVweDtmb250LXdlaWdodDo3MDA7Y29sb3I6dmFyKC0taW5rLWRhcmspO1wiPlxuICAgICAgICAgICAgICAgICAgICAgIENhc2UgIzAke2MubnVtYmVyfSBcdTAwQjcgJHt0aGlzLmVzY2FwZUh0bWwoYy50aXRsZSl9XG4gICAgICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjEycHg7Y29sb3I6dmFyKC0taW5rLW11dGVkKTtcIj5cbiAgICAgICAgICAgICAgICAgICAgICAke3RoaXMuZXNjYXBlSHRtbChjLnRpZXJMYWJlbCl9IFx1MjAxNCAke3RoaXMuZXNjYXBlSHRtbChjLmNsYWltKX1cbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiJHt1bmxvY2tlZCA/ICdzdGFycy1nb2xkJyA6ICcnfVwiIHN0eWxlPVwiZm9udC1zaXplOjE1cHg7Zm9udC13ZWlnaHQ6NzAwO3doaXRlLXNwYWNlOm5vd3JhcDtcIj5cbiAgICAgICAgICAgICAgICAgICAgJHtzdGFyc0xhYmVsfVxuICAgICAgICAgICAgICAgICAgPC9zcGFuPlxuICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICBgO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5qb2luKCcnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuXG4gICAgdGhpcy5kb2NrZXRCYWNrZHJvcC5xdWVyeVNlbGVjdG9yKCcjYnRuLWNsb3NlLWRvY2tldCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmRvY2tldE9wZW4gPSBmYWxzZTtcbiAgICAgIHRoaXMuZG9ja2V0QmFja2Ryb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmRvY2tldEJhY2tkcm9wLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuZG9ja2V0LWl0ZW0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmNhc2VJZHgpO1xuICAgICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKGlkeCkpIHtcbiAgICAgICAgICB0aGlzLmRvY2tldE9wZW4gPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLmRvY2tldEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMuY2Iub25TZWxlY3RDYXNlKGlkeCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVLZXlEb3duKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkIHtcbiAgICBjb25zdCBzdGF0ZSA9IHRoaXMubGFzdFN0YXRlO1xuICAgIGlmICghc3RhdGUpIHJldHVybjtcblxuICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYi5vblRvZ2dsZU11dGUoKTtcbiAgICAgIGNvbnN0IGJ0biA9IHRoaXMuaHVkQmFyLnF1ZXJ5U2VsZWN0b3IoJyNidG4tbXV0ZScpO1xuICAgICAgaWYgKGJ0bikgYnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTXV0ZWQnIDogJ0F1ZGlvIE9uJztcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmIHRoaXMuZG9ja2V0T3Blbikge1xuICAgICAgdGhpcy5kb2NrZXRPcGVuID0gZmFsc2U7XG4gICAgICB0aGlzLmRvY2tldEJhY2tkcm9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmNiLm9uU3RhcnRDb3VydCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmRvY2tldE9wZW4pIHJldHVybjtcblxuICAgIGlmIChzdGF0ZS5waGFzZSA9PT0gJ3NvcnRpbmcnICYmIHRoaXMuc2VsZWN0ZWRFeGhpYml0SWQpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJzEnKSB0aGlzLmF0dGVtcHRTb3J0KHRoaXMuc2VsZWN0ZWRFeGhpYml0SWQsICdzdHJvbmcnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicpIHRoaXMuYXR0ZW1wdFNvcnQodGhpcy5zZWxlY3RlZEV4aGliaXRJZCwgJ2FuZWNkb3RlJyk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB0aGlzLmF0dGVtcHRTb3J0KHRoaXMuc2VsZWN0ZWRFeGhpYml0SWQsICdkaXN0cmFjdG9yJyk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5waGFzZSA9PT0gJ3JlYXNvbmluZycpIHtcbiAgICAgIGNvbnN0IG9wdHMgPSBzdGF0ZS5jYXNlc1tzdGF0ZS5jYXNlSW5kZXhdLnJlYXNvbmluZ09wdGlvbnM7XG4gICAgICBpZiAoZS5rZXkgPT09ICcxJyAmJiBvcHRzWzBdKSB0aGlzLmNiLm9uU2VsZWN0UmVhc29uaW5nKG9wdHNbMF0uaWQpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICcyJyAmJiBvcHRzWzFdKSB0aGlzLmNiLm9uU2VsZWN0UmVhc29uaW5nKG9wdHNbMV0uaWQpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJyAmJiBvcHRzWzJdKSB0aGlzLmNiLm9uU2VsZWN0UmVhc29uaW5nKG9wdHNbMl0uaWQpO1xuICAgIH0gZWxzZSBpZiAoc3RhdGUucGhhc2UgPT09ICd2ZXJkaWN0JyAmJiBlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgaWYgKHN0YXRlLmNhc2VJbmRleCA8IHN0YXRlLmNhc2VzLmxlbmd0aCAtIDEpIHtcbiAgICAgICAgdGhpcy5jYi5vbk5leHRDYXNlKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBlc2NhcGVIdG1sKHN0cjogc3RyaW5nKTogc3RyaW5nIHtcbiAgICByZXR1cm4gc3RyXG4gICAgICAucmVwbGFjZSgvJi9nLCAnJmFtcDsnKVxuICAgICAgLnJlcGxhY2UoLzwvZywgJyZsdDsnKVxuICAgICAgLnJlcGxhY2UoLz4vZywgJyZndDsnKVxuICAgICAgLnJlcGxhY2UoL1wiL2csICcmcXVvdDsnKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5ib3VuZEtleURvd24pO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIHRoaXMuYm91bmRQb2ludGVyTW92ZSk7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIHRoaXMuYm91bmRQb2ludGVyVXApO1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgdGhpcy5ib3VuZFBvaW50ZXJVcCk7XG4gICAgaWYgKHRoaXMuZHJhZ0dob3N0KSB7XG4gICAgICB0aGlzLmRyYWdHaG9zdC5yZW1vdmUoKTtcbiAgICAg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TUFBTSxJQUFJLEdBQUcsQ0FBQztBQUMvRSxZQUFNLE9BQ0osY0FBYyxLQUNWLDRCQUNBLGNBQWMsSUFDWix5QkFDQSxjQUFjLElBQ1oseUJBQ0E7QUFFVixhQUFPO0FBQUEsUUFDTCxRQUFRLEtBQUs7QUFBQSxRQUNiLE9BQU8sS0FBSztBQUFBLFFBQ1osV0FBVyxLQUFLO0FBQUEsUUFDaEIsUUFBUSxZQUFZO0FBQUEsUUFDcEIsT0FBTyxLQUFLO0FBQUEsUUFDWixPQUFPLEtBQUssSUFBSSxHQUFHLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxRQUFRLENBQUM7QUFBQSxRQUNqRCxVQUFVLEtBQUs7QUFBQSxRQUNmLGFBQWEsT0FBTyxLQUFLLEtBQUssU0FBUyxFQUFFO0FBQUEsUUFDekMsZUFBZSxZQUFZLFNBQVM7QUFBQSxRQUNwQyxXQUFXLFFBQVEsS0FBSyxXQUFXLGFBQWEsS0FBSyxHQUFHLFFBQVEsQ0FBQyxDQUFDO0FBQUEsUUFDbEUsZUFBZSxLQUFLLEtBQUs7QUFBQSxRQUN6QixRQUFRO0FBQUEsVUFDTjtBQUFBLFVBQ0EsYUFBYSxLQUFLLEtBQUs7QUFBQSxVQUN2QixhQUFhO0FBQUEsUUFDZjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxPQUFPO0FBQ2IsYUFBTyxPQUFPO0FBQUEsUUFDWixJQUFJLFFBQTJCO0FBQzdCLGlCQUFPLEtBQUssbUJBQW1CO0FBQUEsUUFDakM7QUFBQSxRQUNBLElBQUksU0FBdUI7QUFDekIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsZ0JBQU0sS0FBSyxVQUFVO0FBQ3JCLG1CQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixpQkFBSyxXQUFXLFFBQVEsRUFBRTtBQUFBLFVBQzVCO0FBQUEsUUFDRjtBQUFBLFFBQ0EsUUFBYztBQUNaLGVBQUssU0FBUztBQUNkLGVBQUssTUFBTSxNQUFNLE1BQU0sV0FBVztBQUFBLFFBQ3BDO0FBQUEsUUFDQSxTQUFlO0FBQ2IsZUFBSyxTQUFTO0FBQ2QsZUFBSyxNQUFNLE1BQU0sT0FBTyxXQUFXO0FBQUEsUUFDckM7QUFBQSxRQUNBLFVBQVUsV0FBeUI7QUFDakMsZUFBSyxTQUFTLFNBQVM7QUFBQSxRQUN6QjtBQUFBLFFBQ0EsWUFBWSxXQUFtQixVQUFvQztBQUNqRSxpQkFBTyxLQUFLLGtCQUFrQixXQUFXLFFBQVEsRUFBRTtBQUFBLFFBQ3JEO0FBQUEsUUFDQSxnQkFBZ0IsVUFBMkI7QUFDekMsaUJBQU8sS0FBSyxzQkFBc0IsUUFBUSxFQUFFO0FBQUEsUUFDOUM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxNQUFNLE1BQU0sSUFBSSxpQkFBaUI7QUFDakMsT0FBSyxJQUFJLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
