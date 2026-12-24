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

  // ../tmp/pf-build-phaser-shim-skOwM2/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-skOwM2/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/BriefingScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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

  // src/data/dispatches.ts
  var DISPATCH_BANK = [
    // ========================
    // TIER 1 — CLEAN DISPATCHES
    // ========================
    {
      id: "ind-1",
      serial: "DIP-101",
      origin: "NORTHERN CONSULATE",
      mood: "indicative",
      cleanText: "The envoy arrived at the summit hall at dawn.",
      explanation: "Indicative states a clear fact or observation.",
      tier: 1
    },
    {
      id: "imp-1",
      serial: "DIP-102",
      origin: "CHANCERY DESK",
      mood: "imperative",
      cleanText: "Deliver the sealed treaty to the chamber immediately.",
      explanation: "Imperative issues a direct command or request.",
      tier: 1
    },
    {
      id: "int-1",
      serial: "DIP-103",
      origin: "COUNCIL ARCHIVE",
      mood: "interrogative",
      cleanText: "Did the council ratify the maritime trade accord?",
      explanation: "Interrogative asks a direct question.",
      tier: 1
    },
    {
      id: "con-1",
      serial: "DIP-104",
      origin: "PORT AUTHORITY",
      mood: "conditional",
      cleanText: "If the border opens tonight, grain shipments will resume.",
      explanation: "Conditional describes an if-then outcome that depends on a condition.",
      tier: 1
    },
    {
      id: "sub-1",
      serial: "DIP-105",
      origin: "AMBASSADOR SUITE",
      mood: "subjunctive",
      cleanText: "If I were the ambassador, I would sign the ceasefire today.",
      explanation: 'Subjunctive uses "were" for a contrary-to-fact hypothetical.',
      tier: 1
    },
    {
      id: "ind-2",
      serial: "DIP-106",
      origin: "TELEGRAPH OFFICE",
      mood: "indicative",
      cleanText: "Three foreign delegates signed the guest ledger before noon.",
      explanation: "Indicative reports a factual event.",
      tier: 1
    },
    {
      id: "imp-2",
      serial: "DIP-107",
      origin: "PROTOCOL OFFICE",
      mood: "imperative",
      cleanText: "Please verify the wax seal on every courier pouch.",
      explanation: 'Polite requests with an implied "you" are still Imperative.',
      tier: 1
    },
    {
      id: "int-2",
      serial: "DIP-108",
      origin: "PRESS GALLERY",
      mood: "interrogative",
      cleanText: "Will the foreign minister address the assembly after recess?",
      explanation: "Interrogative poses a question about a future event.",
      tier: 1
    },
    {
      id: "con-2",
      serial: "DIP-109",
      origin: "TRADE DELEGATION",
      mood: "conditional",
      cleanText: "Tariffs could drop by spring if both ministries approve.",
      explanation: "Conditional expresses a likely result tied to a condition.",
      tier: 1
    },
    {
      id: "sub-2",
      serial: "DIP-110",
      origin: "ENVOY QUARTERS",
      mood: "subjunctive",
      cleanText: "The envoy wishes the winter crossing were calmer.",
      explanation: 'Subjunctive expresses a wish contrary to current reality ("were").',
      tier: 1
    },
    // ======================================
    // TIER 1 — INTRO BROKEN MOOD-SHIFT CARDS
    // ======================================
    {
      id: "fix-imp-1",
      serial: "DIP-201",
      origin: "BRIEFING ANNEX",
      mood: "imperative",
      cleanText: "Finish the report, and send it to the envoy.",
      repair: {
        prefix: "Finish the report, and ",
        faulty: "you should send it",
        suffix: " to the envoy.",
        options: ["send it", "you might send it", "you were sending it"],
        correctIndex: 0,
        repairHint: 'Keep both clauses in consistent Imperative mood: "Finish... and send it."'
      },
      explanation: "Consistent Imperative avoids shifting from a command into a statement.",
      tier: 1
    },
    {
      id: "fix-sub-1",
      serial: "DIP-202",
      origin: "TREATY DRAFTING",
      mood: "subjunctive",
      cleanText: "If I were you, I would reconsider the harbor clause.",
      repair: {
        prefix: "If I ",
        faulty: "was",
        suffix: " you, I would reconsider the harbor clause.",
        options: ["am", "were", "had been"],
        correctIndex: 1,
        repairHint: 'Use "were" for a contrary-to-fact Subjunctive hypothesis.'
      },
      explanation: 'Subjunctive uses "If I were" rather than indicative "was".',
      tier: 1
    },
    {
      id: "fix-ind-1",
      serial: "DIP-203",
      origin: "ARCHIVES DESK",
      mood: "indicative",
      cleanText: "The courier locked the vault and logged the key.",
      repair: {
        prefix: "The courier locked the vault and ",
        faulty: "log the key",
        suffix: ".",
        options: ["logging the key", "logged the key", "would log the key"],
        correctIndex: 1,
        repairHint: 'Match the Indicative past-tense fact: "locked... and logged."'
      },
      explanation: "Consistent Indicative keeps both actions as factual statements.",
      tier: 1
    },
    {
      id: "fix-int-1",
      serial: "DIP-204",
      origin: "FLOOR GALLERY",
      mood: "interrogative",
      cleanText: "Did the envoy arrive early, or did she delay her flight?",
      repair: {
        prefix: "Did the envoy arrive early, or ",
        faulty: "she delayed her flight",
        suffix: "?",
        options: ["delay her flight", "did she delay her flight", "she would delay it"],
        correctIndex: 1,
        repairHint: "Keep both halves in Interrogative question form."
      },
      explanation: "Consistent Interrogative maintains question structure across clauses.",
      tier: 1
    },
    // ========================
    // TIER 2 — CLEAN DISPATCHES
    // ========================
    {
      id: "ind-3",
      serial: "DIP-301",
      origin: "MARITIME BUREAU",
      mood: "indicative",
      cleanText: "The harbor lighthouse remains lit throughout the summit.",
      explanation: "Indicative states an ongoing fact.",
      tier: 2
    },
    {
      id: "imp-3",
      serial: "DIP-302",
      origin: "SECURITY DETAIL",
      mood: "imperative",
      cleanText: "Escort the visiting envoys through the east colonnade.",
      explanation: "Imperative gives a clear directive.",
      tier: 2
    },
    {
      id: "int-3",
      serial: "DIP-303",
      origin: "TRANSLATION WING",
      mood: "interrogative",
      cleanText: "Have the interpreters reviewed appendix four yet?",
      explanation: "Interrogative asks for confirmation.",
      tier: 2
    },
    {
      id: "con-3",
      serial: "DIP-304",
      origin: "CUSTOMS MINISTRY",
      mood: "conditional",
      cleanText: "When the accord takes effect, rail freight might double.",
      explanation: 'Conditional links a condition to a possible consequence ("might").',
      tier: 2
    },
    {
      id: "sub-3",
      serial: "DIP-305",
      origin: "LEGAL COUNSEL",
      mood: "subjunctive",
      cleanText: "The charter requires that every delegate be present at roll call.",
      explanation: 'Mandative Subjunctive uses base verb "be" after "requires that".',
      tier: 2
    },
    {
      id: "con-4",
      serial: "DIP-306",
      origin: "ENERGY ATTACH\xC9",
      mood: "conditional",
      cleanText: "If the reservoir fills by May, power exports will stabilize.",
      explanation: "Conditional states a realistic cause-and-effect plan.",
      tier: 2
    },
    {
      id: "sub-4",
      serial: "DIP-307",
      origin: "CULTURAL ATTACH\xC9",
      mood: "subjunctive",
      cleanText: "The chair suggested that the envoy remain seated during the vote.",
      explanation: 'Subjunctive uses base form "remain" after "suggested that".',
      tier: 2
    },
    {
      id: "ind-4",
      serial: "DIP-308",
      origin: "PRESS ATTACH\xC9",
      mood: "indicative",
      cleanText: "Both delegations published a joint statement before midnight.",
      explanation: "Indicative records a completed factual event.",
      tier: 2
    },
    // ======================================
    // TIER 2 — BROKEN MOOD-SHIFT DISPATCHES
    // ======================================
    {
      id: "fix-imp-2",
      serial: "DIP-401",
      origin: "CIPHER ROOM",
      mood: "imperative",
      cleanText: "Encode the dispatch, and file the carbon copy.",
      repair: {
        prefix: "Encode the dispatch, and ",
        faulty: "you must file the carbon copy",
        suffix: ".",
        options: ["you filed the carbon copy", "file the carbon copy", "be filing the copy"],
        correctIndex: 1,
        repairHint: 'Use a matching Imperative command: "Encode... and file."'
      },
      explanation: "Avoid shifting from Imperative to Indicative mid-sentence.",
      tier: 2
    },
    {
      id: "fix-sub-2",
      serial: "DIP-402",
      origin: "LEGAL COUNSEL",
      mood: "subjunctive",
      cleanText: "Protocol demands that the diplomatic seal be unbroken.",
      repair: {
        prefix: "Protocol demands that the diplomatic seal ",
        faulty: "is",
        suffix: " unbroken.",
        options: ["was", "be", "will be"],
        correctIndex: 1,
        repairHint: 'After "demands that", Subjunctive requires the base verb "be".'
      },
      explanation: 'Mandative Subjunctive uses "be" for formal requirements.',
      tier: 2
    },
    {
      id: "fix-con-1",
      serial: "DIP-403",
      origin: "TRADE COUNCIL",
      mood: "conditional",
      cleanText: "If the summit succeeds, customs fees will drop next quarter.",
      repair: {
        prefix: "If the summit succeeds, customs fees ",
        faulty: "dropped",
        suffix: " next quarter.",
        options: ["will drop", "drop them", "were dropping"],
        correctIndex: 0,
        repairHint: 'Pair a present condition with a future Conditional result ("will drop").'
      },
      explanation: 'Conditional aligns the "if" condition with its resulting verb mood.',
      tier: 2
    },
    {
      id: "fix-sub-3",
      serial: "DIP-404",
      origin: "ENVOY LOG",
      mood: "subjunctive",
      cleanText: "I wish the ferry crossing were open this evening.",
      repair: {
        prefix: "I wish the ferry crossing ",
        faulty: "was",
        suffix: " open this evening.",
        options: ["is", "were", "will be"],
        correctIndex: 1,
        repairHint: 'Wishes contrary to fact require Subjunctive "were".'
      },
      explanation: 'Subjunctive expresses wishes with "were" instead of "was".',
      tier: 2
    },
    {
      id: "fix-ind-2",
      serial: "DIP-405",
      origin: "SUMMIT CLERK",
      mood: "indicative",
      cleanText: "The ambassador read the memo and initialed the margin.",
      repair: {
        prefix: "The ambassador read the memo and ",
        faulty: "initial the margin",
        suffix: ".",
        options: ["initialed the margin", "should initial it", "were initialing it"],
        correctIndex: 0,
        repairHint: 'Keep both verbs in Indicative past tense: "read... and initialed."'
      },
      explanation: "Indicative reports both facts without slipping into a command.",
      tier: 2
    },
    {
      id: "fix-int-2",
      serial: "DIP-406",
      origin: "COUNCIL CLERK",
      mood: "interrogative",
      cleanText: "Who drafted the annex, and when will it circulate?",
      repair: {
        prefix: "Who drafted the annex, and ",
        faulty: "it will circulate soon",
        suffix: "?",
        options: ["circulate it soon", "when will it circulate", "if it circulates"],
        correctIndex: 1,
        repairHint: "Keep the second clause in Interrogative mood."
      },
      explanation: "Consistent Interrogative keeps both clauses as questions.",
      tier: 2
    },
    // ======================================
    // TIER 3 — ADVANCED NUANCE & TRICKY SHIFTS
    // ======================================
    {
      id: "sub-5",
      serial: "DIP-501",
      origin: "HIGH CHANCERY",
      mood: "subjunctive",
      cleanText: "The envoy acted as though the treaty were already signed.",
      explanation: '"As though... were" signals a contrary-to-fact Subjunctive.',
      tier: 3
    },
    {
      id: "con-5",
      serial: "DIP-502",
      origin: "MARITIME DESK",
      mood: "conditional",
      cleanText: "Should fog delay the ferry, the briefing will start at nine.",
      explanation: 'Inverted Conditional ("Should fog delay...") expresses a real condition.',
      tier: 3
    },
    {
      id: "imp-4",
      serial: "DIP-503",
      origin: "DIPLOMATIC POUCH",
      mood: "imperative",
      cleanText: "Do not release the draft communiqu\xE9 before the bell rings.",
      explanation: 'Negative commands ("Do not release...") are Imperative.',
      tier: 3
    },
    {
      id: "int-4",
      serial: "DIP-504",
      origin: "ENVOY BRIEFING",
      mood: "interrogative",
      cleanText: "Could the northern envoy attend the evening reception?",
      explanation: "A polite inquiry ending with a question mark is Interrogative.",
      tier: 3
    },
    {
      id: "ind-5",
      serial: "DIP-505",
      origin: "ARCHIVE LEDGER",
      mood: "indicative",
      cleanText: "Every clause in section six carries the council stamp.",
      explanation: "Indicative makes a direct factual claim.",
      tier: 3
    },
    {
      id: "fix-sub-4",
      serial: "DIP-506",
      origin: "TREATY BOARD",
      mood: "subjunctive",
      cleanText: "It is essential that the courier arrive before sunset.",
      repair: {
        prefix: "It is essential that the courier ",
        faulty: "arrives",
        suffix: " before sunset.",
        options: ["arrived", "arrive", "is arriving"],
        correctIndex: 1,
        repairHint: 'After "It is essential that", Subjunctive uses base verb "arrive".'
      },
      explanation: 'Mandative Subjunctive drops the "-s" ("that the courier arrive").',
      tier: 3
    },
    {
      id: "fix-imp-3",
      serial: "DIP-507",
      origin: "PRESS DESK",
      mood: "imperative",
      cleanText: "Trim the opening paragraph, and clarify the final pledge.",
      repair: {
        prefix: "Trim the opening paragraph, and ",
        faulty: "you can clarify the final pledge",
        suffix: ".",
        options: ["clarify the final pledge", "you clarified the pledge", "clarifying the pledge"],
        correctIndex: 0,
        repairHint: "Keep both clauses parallel in Imperative mood."
      },
      explanation: "Consistent Imperative avoids mixing commands with modal statements.",
      tier: 3
    },
    {
      id: "fix-con-2",
      serial: "DIP-508",
      origin: "FINANCE ATTACH\xC9",
      mood: "conditional",
      cleanText: "If the port expands, regional exports could double by autumn.",
      repair: {
        prefix: "If the port expands, regional exports ",
        faulty: "doubled",
        suffix: " by autumn.",
        options: ["could double", "double them", "were doubling"],
        correctIndex: 0,
        repairHint: 'Use a Conditional modal ("could double") to match the "if" clause.'
      },
      explanation: "Conditional links a possible condition to its projected outcome.",
      tier: 3
    },
    {
      id: "fix-sub-5",
      serial: "DIP-509",
      origin: "AMBASSADOR DESK",
      mood: "subjunctive",
      cleanText: "If the envoy were fluent in both tongues, talks would move faster.",
      repair: {
        prefix: "If the envoy ",
        faulty: "was",
        suffix: " fluent in both tongues, talks would move faster.",
        options: ["is", "were", "has been"],
        correctIndex: 1,
        repairHint: 'Hypothetical contrary-to-fact clauses take Subjunctive "were".'
      },
      explanation: 'Subjunctive uses "were" with singular subjects in unreal conditions.',
      tier: 3
    },
    {
      id: "fix-imp-4",
      serial: "DIP-510",
      origin: "CHANCERY SEAL",
      mood: "imperative",
      cleanText: "Lower the brass switch, and confirm the green indicator.",
      repair: {
        prefix: "Lower the brass switch, and ",
        faulty: "you should confirm the green indicator",
        suffix: ".",
        options: ["confirm the green indicator", "you confirmed it", "were confirming it"],
        correctIndex: 0,
        repairHint: "Keep both steps in clean Imperative mood."
      },
      explanation: "Consistent Imperative keeps instructions crisp and unambiguous.",
      tier: 3
    }
  ];
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  var DispatchDeck = class {
    usedIds = /* @__PURE__ */ new Set();
    dealtCount = 0;
    reset() {
      this.usedIds.clear();
      this.dealtCount = 0;
    }
    next(shift) {
      this.dealtCount += 1;
      const forceClean = this.dealtCount <= 2;
      const forceRepair = this.dealtCount === 3;
      const maxTier = shift === 1 ? 1 : shift === 2 ? 2 : 3;
      let pool = DISPATCH_BANK.filter(
        (c) => c.tier <= maxTier && !this.usedIds.has(c.id)
      );
      if (pool.length === 0) {
        this.usedIds.clear();
        pool = DISPATCH_BANK.filter((c) => c.tier <= maxTier);
      }
      let candidates = pool;
      if (forceClean) {
        const cleanPool = pool.filter((c) => !c.repair);
        if (cleanPool.length > 0) candidates = cleanPool;
      } else if (forceRepair) {
        const repairPool = pool.filter((c) => Boolean(c.repair));
        if (repairPool.length > 0) candidates = repairPool;
      } else {
        const wantRepair = Math.random() < (shift === 1 ? 0.35 : shift === 2 ? 0.5 : 0.6);
        const filtered = pool.filter((c) => Boolean(c.repair) === wantRepair);
        if (filtered.length > 0) candidates = filtered;
      }
      const picked = shuffle(candidates)[0];
      this.usedIds.add(picked.id);
      return picked;
    }
  };

  // src/data/moods.ts
  var MOODS = [
    {
      id: "indicative",
      index: 0,
      label: "INDICATIVE",
      shortHint: "Facts & Statements",
      example: "The envoy arrived at dawn.",
      keyHint: "1",
      colorHex: "#2B5B84",
      glowHex: "#64B5F6",
      colorInt: 2841476,
      glowInt: 6600182,
      badgeBg: "#1D3E5C",
      valvePath: [0, 0, null, null]
    },
    {
      id: "imperative",
      index: 1,
      label: "IMPERATIVE",
      shortHint: "Commands & Requests",
      example: "Deliver the treaty now.",
      keyHint: "2",
      colorHex: "#9E2A2B",
      glowHex: "#FF7070",
      colorInt: 10365483,
      glowInt: 16740464,
      badgeBg: "#6B1D1E",
      valvePath: [0, 1, 0, null]
    },
    {
      id: "interrogative",
      index: 2,
      label: "INTERROGATIVE",
      shortHint: "Questions",
      example: "Did the council sign it?",
      keyHint: "3",
      colorHex: "#B8860B",
      glowHex: "#FFD54F",
      colorInt: 12092939,
      glowInt: 16766287,
      badgeBg: "#7A5907",
      valvePath: [0, 1, 1, null]
    },
    {
      id: "conditional",
      index: 3,
      label: "CONDITIONAL",
      shortHint: "If-Then & Cause",
      example: "If ports open, trade will rise.",
      keyHint: "4",
      colorHex: "#1E6B52",
      glowHex: "#4CE0A8",
      colorInt: 1993554,
      glowInt: 5038248,
      badgeBg: "#144A38",
      valvePath: [1, null, null, 0]
    },
    {
      id: "subjunctive",
      index: 4,
      label: "SUBJUNCTIVE",
      shortHint: 'Wishes & "If I Were"',
      example: "If I were envoy, I would sign.",
      keyHint: "5",
      colorHex: "#5E3A87",
      glowHex: "#BA8CFF",
      colorInt: 6175367,
      glowInt: 12225791,
      badgeBg: "#412661",
      valvePath: [1, null, null, 1]
    }
  ];
  var MOOD_BY_ID = {
    indicative: MOODS[0],
    imperative: MOODS[1],
    interrogative: MOODS[2],
    conditional: MOODS[3],
    subjunctive: MOODS[4]
  };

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

  // src/systems/audio.ts
  var AUDIO_TRACKS = {
    bgm_embassy: "assets/audio/bgm_embassy.mp3",
    paper_slide: "assets/audio/sfx_paper_slide.wav",
    brass_click: "assets/audio/sfx_brass_click.wav",
    stamp_thud: "assets/audio/sfx_stamp_thud.wav",
    route_chime: "assets/audio/sfx_route_chime.wav",
    repair_snap: "assets/audio/sfx_repair_snap.wav",
    misroute_buzz: "assets/audio/sfx_misroute_buzz.wav",
    recess_bell: "assets/audio/sfx_recess_bell.wav"
  };
  var EmbassyAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "envoys_mood_circuit_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load(AUDIO_TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm_embassy", {
              loop: true,
              volume: 0.34,
              fadeMs: 600
            });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm_embassy", {
          loop: true,
          volume: 0.34,
          fadeMs: 500
        });
      }
    }
    playSfx(key, volume = 0.78, jitter = 0.03) {
      if (!this.loaded) return;
      this.manager.playSfx(key, { volume, jitter });
    }
    toggleMute() {
      this.manager.unlock();
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/systems/circuit.ts
  function resolveConnectedMood(v) {
    if (v.j0 === 0) {
      if (v.j1 === 0) return "indicative";
      return v.j2 === 0 ? "imperative" : "interrogative";
    }
    return v.j3 === 0 ? "conditional" : "subjunctive";
  }
  function alignValvesToMood(current, mood) {
    const path = MOOD_BY_ID[mood].valvePath;
    return {
      j0: path[0],
      j1: path[1] !== null ? path[1] : current.j1,
      j2: path[2] !== null ? path[2] : current.j2,
      j3: path[3] !== null ? path[3] : current.j3
    };
  }
  function getActiveNodePath(v) {
    const path = ["intake", "j0"];
    if (v.j0 === 0) {
      path.push("j1");
      if (v.j1 === 0) {
        path.push("ch_0");
      } else {
        path.push("j2");
        path.push(v.j2 === 0 ? "ch_1" : "ch_2");
      }
    } else {
      path.push("j3");
      path.push(v.j3 === 0 ? "ch_3" : "ch_4");
    }
    return path;
  }

  // src/systems/hud.ts
  var EmbassyHud = class {
    callbacks;
    titleOverlay;
    startBtn;
    gameoverOverlay;
    playAgainBtn;
    topHud;
    shiftBadge;
    scoreValue;
    bestValue;
    streakBadge;
    suspicionFill;
    suspicionPct;
    suspicionStatus;
    suspicionBarWrap;
    stampsRow;
    stampBonusLabel;
    recessBtn;
    recessLabel;
    muteBtn;
    deskLeftPanel;
    dispatchCardEl;
    dispatchSerialEl;
    dispatchOriginEl;
    faultRibbonEl;
    dispatchBodyEl;
    repairDrawerEl;
    transmitBtn;
    transmitMoodLabel;
    feedbackBannerEl;
    feedbackTitleEl;
    feedbackDetailEl;
    // Summary fields
    sumScoreEl;
    sumBestEl;
    sumClearedEl;
    sumAccuracyEl;
    sumStampsEl;
    sumShiftEl;
    lastCardRenderKey = "";
    lastScreen = "";
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleOverlay = this.req("title-overlay");
      this.startBtn = this.req("btn-start");
      this.gameoverOverlay = this.req("gameover-overlay");
      this.playAgainBtn = this.req("btn-play-again");
      this.topHud = this.req("top-hud");
      this.shiftBadge = this.req("hud-shift");
      this.scoreValue = this.req("hud-score");
      this.bestValue = this.req("hud-best");
      this.streakBadge = this.req("hud-streak");
      this.suspicionFill = this.req("suspicion-fill");
      this.suspicionPct = this.req("suspicion-pct");
      this.suspicionStatus = this.req("suspicion-status");
      this.suspicionBarWrap = this.req("suspicion-wrap");
      this.stampsRow = this.req("stamps-row");
      this.stampBonusLabel = this.req("stamp-bonus");
      this.recessBtn = this.req("btn-recess");
      this.recessLabel = this.req("recess-label");
      this.muteBtn = this.req("btn-mute");
      this.deskLeftPanel = this.req("desk-left-panel");
      this.dispatchCardEl = this.req("dispatch-card");
      this.dispatchSerialEl = this.req("dispatch-serial");
      this.dispatchOriginEl = this.req("dispatch-origin");
      this.faultRibbonEl = this.req("fault-ribbon");
      this.dispatchBodyEl = this.req("dispatch-body");
      this.repairDrawerEl = this.req("repair-drawer");
      this.transmitBtn = this.req("btn-transmit");
      this.transmitMoodLabel = this.req("transmit-mood-label");
      this.feedbackBannerEl = this.req("feedback-banner");
      this.feedbackTitleEl = this.req("feedback-title");
      this.feedbackDetailEl = this.req("feedback-detail");
      this.sumScoreEl = this.req("sum-score");
      this.sumBestEl = this.req("sum-best");
      this.sumClearedEl = this.req("sum-cleared");
      this.sumAccuracyEl = this.req("sum-accuracy");
      this.sumStampsEl = this.req("sum-stamps");
      this.sumShiftEl = this.req("sum-shift");
      this.bindEvents();
      this.renderTitleMoodKey();
      this.updatePointerCopy();
    }
    req(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing HUD element #${id}`);
      return el;
    }
    bindEvents() {
      this.startBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onStart();
      });
      this.titleOverlay.addEventListener("click", () => {
        this.callbacks.onStart();
      });
      this.playAgainBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onRestart();
      });
      this.transmitBtn.addEventListener("click", () => {
        this.callbacks.onTransmit();
      });
      this.recessBtn.addEventListener("click", () => {
        this.callbacks.onTriggerRecess();
      });
      this.muteBtn.addEventListener("click", () => {
        this.callbacks.onToggleMute();
      });
      this.faultRibbonEl.addEventListener("click", () => {
        this.callbacks.onOpenRepair();
      });
    }
    renderTitleMoodKey() {
      const strip = document.getElementById("title-mood-strip");
      if (!strip) return;
      strip.innerHTML = "";
      for (const m of MOODS) {
        const pill = document.createElement("div");
        pill.className = "mood-pill";
        pill.style.borderColor = m.glowHex;
        pill.style.background = m.badgeBg;
        pill.innerHTML = `<span class="mood-dot" style="background:${m.glowHex}"></span><span class="mood-pill-name">${m.label}</span><span class="mood-pill-hint">${m.shortHint}</span>`;
        strip.appendChild(pill);
      }
    }
    updatePointerCopy() {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches;
      const hintEl = document.getElementById("title-control-hint");
      if (hintEl) {
        hintEl.textContent = coarse ? "Tap brass valves or mood channels to route \u2022 Tap highlighted clauses to repair shifts" : "Click brass valves or mood channels (Keys 1\u20135) to route \u2022 Click highlighted clauses to repair shifts";
      }
    }
    setReady() {
      this.startBtn.disabled = false;
      this.startBtn.textContent = "BEGIN BRIEFING";
    }
    render(state, feedback) {
      if (state.screen !== this.lastScreen) {
        this.lastScreen = state.screen;
        this.titleOverlay.classList.toggle("hidden", state.screen !== "title");
        this.gameoverOverlay.classList.toggle(
          "hidden",
          state.screen !== "gameover"
        );
        this.topHud.classList.toggle("hidden", state.screen === "title");
        this.deskLeftPanel.classList.toggle(
          "hidden",
          state.screen !== "playing"
        );
        if (state.screen === "gameover") {
          const acc = state.attempts > 0 ? Math.round(state.cleared / state.attempts * 100) : 0;
          this.sumScoreEl.textContent = state.score.toLocaleString();
          this.sumBestEl.textContent = state.bestScore.toLocaleString();
          this.sumClearedEl.textContent = String(state.cleared);
          this.sumAccuracyEl.textContent = `${acc}%`;
          this.sumStampsEl.textContent = `${state.stamps} / 5`;
          this.sumShiftEl.textContent = `SHIFT ${state.shift}`;
        }
      }
      this.shiftBadge.textContent = `SHIFT ${state.shift}`;
      this.scoreValue.textContent = state.score.toLocaleString();
      this.bestValue.textContent = state.bestScore.toLocaleString();
      if (state.streak >= 2) {
        this.streakBadge.classList.remove("hidden");
        this.streakBadge.textContent = `${state.streak}\xD7 STREAK`;
      } else {
        this.streakBadge.classList.add("hidden");
      }
      const susp = Math.max(0, Math.min(100, state.suspicion));
      this.suspicionFill.style.width = `${susp.toFixed(1)}%`;
      this.suspicionPct.textContent = `${Math.round(susp)}%`;
      let statusText = "CALM";
      let statusClass = "calm";
      if (state.recessTimeLeft > 0) {
        statusText = `RECESS ${Math.ceil(state.recessTimeLeft)}s`;
        statusClass = "recess";
      } else if (susp >= 75) {
        statusText = "CRITICAL";
        statusClass = "critical";
      } else if (susp >= 45) {
        statusText = "TENSE";
        statusClass = "tense";
      } else if (susp >= 20) {
        statusText = "GUARDED";
        statusClass = "guarded";
      }
      this.suspicionStatus.textContent = statusText;
      this.suspicionBarWrap.dataset.level = statusClass;
      this.renderStamps(state.stamps);
      const recessReady = state.recessCharge >= 100 && state.recessTimeLeft <= 0;
      this.recessBtn.disabled = !recessReady;
      this.recessBtn.classList.toggle("ready", recessReady);
      this.recessBtn.classList.toggle("active-recess", state.recessTimeLeft > 0);
      if (state.recessTimeLeft > 0) {
        this.recessLabel.textContent = `RECESS ${Math.ceil(state.recessTimeLeft)}s`;
      } else if (recessReady) {
        this.recessLabel.textContent = "RECESS [R]";
      } else {
        this.recessLabel.textContent = `RECESS ${Math.floor(state.recessCharge)}%`;
      }
      this.muteBtn.textContent = state.muted ? "MUTED" : "AUDIO";
      this.muteBtn.classList.toggle("is-muted", state.muted);
      if (state.screen === "playing" && state.activeDispatch) {
        this.renderDispatchCard(state.activeDispatch, state.selectedMood);
      }
      if (feedback) {
        this.feedbackBannerEl.classList.remove("hidden");
        this.feedbackBannerEl.dataset.kind = feedback.kind;
        this.feedbackTitleEl.textContent = feedback.title;
        this.feedbackDetailEl.textContent = feedback.detail;
      } else {
        this.feedbackBannerEl.classList.add("hidden");
      }
    }
    renderStamps(stamps) {
      if (this.stampsRow.dataset.count === String(stamps)) return;
      this.stampsRow.dataset.count = String(stamps);
      this.stampsRow.innerHTML = "";
      for (let i = 0; i < 5; i++) {
        const slot = document.createElement("div");
        slot.className = i < stamps ? "stamp-slot earned" : "stamp-slot empty";
        if (i < stamps) {
          const img = document.createElement("img");
          img.src = "assets/sprites/embassy_stamp.png";
          img.alt = "Embassy Stamp";
          slot.appendChild(img);
        }
        this.stampsRow.appendChild(slot);
      }
      const slowPct = stamps * 12;
      this.stampBonusLabel.textContent = stamps > 0 ? `-${slowPct}% RISE` : "STAMPS";
    }
    renderDispatchCard(active, selectedMood) {
      const moodMeta = MOOD_BY_ID[selectedMood];
      this.transmitMoodLabel.textContent = moodMeta.label;
      this.transmitBtn.style.setProperty("--mood-color", moodMeta.colorHex);
      this.transmitBtn.style.setProperty("--mood-glow", moodMeta.glowHex);
      const cardKey = `${active.card.id}|${active.repaired}|${active.repairOpen}|${active.resolvedFaultText ?? ""}`;
      if (cardKey === this.lastCardRenderKey) return;
      this.lastCardRenderKey = cardKey;
      const { card, repaired, repairOpen } = active;
      this.dispatchSerialEl.textContent = card.serial;
      this.dispatchOriginEl.textContent = card.origin;
      const needsRepair = Boolean(card.repair && !repaired);
      this.dispatchCardEl.classList.toggle("has-fault", needsRepair);
      this.dispatchCardEl.classList.toggle(
        "is-repaired",
        Boolean(card.repair && repaired)
      );
      if (needsRepair) {
        this.faultRibbonEl.classList.remove("hidden");
        this.faultRibbonEl.dataset.state = "fault";
        this.faultRibbonEl.textContent = repairOpen ? "SELECT CONSISTENT VERB MOOD BELOW" : "MOOD SHIFT FAULT \u2014 CLICK RED CLAUSE TO REPAIR";
      } else if (card.repair && repaired) {
        this.faultRibbonEl.classList.remove("hidden");
        this.faultRibbonEl.dataset.state = "fixed";
        this.faultRibbonEl.textContent = "MOOD SHIFT REPAIRED \u2014 READY TO ROUTE";
      } else {
        this.faultRibbonEl.classList.add("hidden");
      }
      this.dispatchBodyEl.innerHTML = "";
      if (card.repair) {
        const prefixSpan = document.createElement("span");
        prefixSpan.textContent = card.repair.prefix;
        this.dispatchBodyEl.appendChild(prefixSpan);
        if (!repaired) {
          const faultBtn = document.createElement("button");
          faultBtn.type = "button";
          faultBtn.className = "fault-segment";
          faultBtn.textContent = card.repair.faulty;
          faultBtn.title = "Click to repair broken verb mood shift";
          faultBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            this.callbacks.onOpenRepair();
          });
          this.dispatchBodyEl.appendChild(faultBtn);
        } else {
          const fixedSpan = document.createElement("span");
          fixedSpan.className = "repaired-segment";
          fixedSpan.textContent = active.resolvedFaultText ?? card.repair.options[card.repair.correctIndex];
          this.dispatchBodyEl.appendChild(fixedSpan);
        }
        const suffixSpan = document.createElement("span");
        suffixSpan.textContent = card.repair.suffix;
        this.dispatchBodyEl.appendChild(suffixSpan);
      } else {
        this.dispatchBodyEl.textContent = card.cleanText;
      }
      this.repairDrawerEl.innerHTML = "";
      if (card.repair && !repaired && repairOpen) {
        this.repairDrawerEl.classList.remove("hidden");
        card.repair.options.forEach((opt, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "repair-option-btn";
          btn.textContent = opt;
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            this.callbacks.onApplyRepair(idx);
          });
          this.repairDrawerEl.appendChild(btn);
        });
      } else {
        this.repairDrawerEl.classList.add("hidden");
      }
    }
    pulseCardStamp(kind) {
      this.dispatchCardEl.classList.remove("anim-cleared", "anim-rejected", "anim-deal");
      void this.dispatchCardEl.offsetWidth;
      this.dispatchCardEl.classList.add(
        kind === "cleared" ? "anim-cleared" : "anim-rejected"
      );
    }
    pulseCardDeal() {
      this.dispatchCardEl.classList.remove("anim-cleared", "anim-rejected", "anim-deal");
      void this.dispatchCardEl.offsetWidth;
      this.dispatchCardEl.classList.add("anim-deal");
    }
  };

  // src/scenes/BriefingScene.ts
  var SAVE_BEST_KEY = "envoys_mood_circuit_best_score";
  var BriefingScene = class extends import_phaser.default.Scene {
    audio;
    hud;
    deck = new DispatchDeck();
    // Simulation state
    screen = "title";
    score = 0;
    bestScore = 0;
    suspicion = 0;
    shift = 1;
    cleared = 0;
    attempts = 0;
    streak = 0;
    bestStreak = 0;
    stamps = 0;
    recessCharge = 100;
    recessTimeLeft = 0;
    paused = false;
    valves = { j0: 0, j1: 0, j2: 0, j3: 0 };
    activeDispatch = null;
    feedback = null;
    pulseClock = 0;
    faultClock = 0;
    routingLock = false;
    // Phaser display objects
    bgImage;
    boardGraphics;
    pipeGraphics;
    energyGraphics;
    fxGraphics;
    stampOverlaySprite;
    recessAuraSprite;
    boardTitleText;
    intakeLabelText;
    valveWidgets = [];
    channelWidgets = [];
    nodes = {};
    packets = [];
    sparks = [];
    // Input / gamepad cooldowns
    lastGamepadDir = 0;
    lastGamepadA = false;
    lastGamepadX = false;
    lastGamepadY = false;
    constructor() {
      super("BriefingScene");
    }
    preload() {
      this.load.image("desk_bg", "assets/backgrounds/desk_bg.png");
      this.load.image("brass_valve", "assets/sprites/brass_valve.png");
      this.load.image("embassy_stamp", "assets/sprites/embassy_stamp.png");
      this.load.image("recess_bell", "assets/sprites/recess_bell.png");
    }
    create() {
      this.screen = "title";
      this.paused = false;
      this.routingLock = false;
      this.packets = [];
      this.sparks = [];
      this.valveWidgets = [];
      this.channelWidgets = [];
      this.audio = new EmbassyAudio();
      this.hud = new EmbassyHud({
        onStart: () => this.startGame(),
        onRestart: () => this.restartGame(),
        onOpenRepair: () => this.openRepair(),
        onApplyRepair: (idx) => this.applyRepair(idx),
        onTransmit: () => this.transmitCurrent(),
        onTriggerRecess: () => this.triggerRecess(),
        onToggleMute: () => this.toggleMute(),
        onSelectMoodQuick: (mood) => this.routeToMood(mood)
      });
      loadState(SAVE_BEST_KEY, 0).then((val) => {
        if (Number.isFinite(val) && val > this.bestScore) {
          this.bestScore = val;
          this.syncHud();
        }
      }).catch(() => {
      });
      this.bgImage = this.add.image(0, 0, "desk_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.boardGraphics = this.add.graphics().setDepth(2);
      this.pipeGraphics = this.add.graphics().setDepth(4);
      this.energyGraphics = this.add.graphics().setDepth(6);
      this.fxGraphics = this.add.graphics().setDepth(20);
      this.boardTitleText = this.add.text(0, 0, "MOOD CIRCUIT SWITCHBOARD", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#E5C687",
        letterSpacing: 2
      }).setOrigin(0.5, 0.5).setDepth(5);
      this.intakeLabelText = this.add.text(0, 0, "INTAKE", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#D8B978"
      }).setOrigin(0.5, 0.5).setDepth(7);
      this.recessAuraSprite = this.add.circle(0, 0, 24, 15909198, 0).setStrokeStyle(4, 16768894, 0).setDepth(18);
      this.stampOverlaySprite = this.add.image(0, 0, "embassy_stamp").setOrigin(0.5, 0.5).setDepth(25).setAlpha(0).setScale(0.45);
      this.createValves();
      this.createChannels();
      this.bindKeyboard();
      this.layoutBoard(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layoutBoard(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        this.audio.dispose();
      });
      this.hud.setReady();
      this.syncHud();
      this.registerWindowHandle();
    }
    createValves() {
      const ids = ["j0", "j1", "j2", "j3"];
      ids.forEach((id, idx) => {
        const ring = this.add.circle(0, 0, 32, 0, 0).setStrokeStyle(3, 15058567, 0.45).setDepth(8);
        const sprite = this.add.image(0, 0, "brass_valve").setOrigin(0.5, 0.5).setDepth(10);
        const hitZone = this.add.zone(0, 0, 68, 68).setOrigin(0.5, 0.5).setDepth(12).setInteractive({ useHandCursor: true });
        hitZone.on("pointerdown", () => {
          if (this.screen !== "playing" || this.paused) return;
          this.audio.unlockAndStartBgm();
          this.toggleValve(idx);
        });
        hitZone.on("pointerover", () => {
          if (this.screen !== "playing") return;
          ring.setStrokeStyle(3.5, 16768896, 0.95);
          sprite.setScale(sprite.scaleX * 1.06);
        });
        hitZone.on("pointerout", () => {
          ring.setStrokeStyle(3, 15058567, 0.45);
          this.layoutBoard(this.scale.width, this.scale.height);
        });
        this.valveWidgets.push({
          id,
          index: idx,
          sprite,
          ring,
          hitZone,
          upAngle: -32,
          downAngle: 32
        });
      });
    }
    createChannels() {
      for (const meta of MOODS) {
        const container = this.add.container(0, 0).setDepth(11);
        const bg = this.add.graphics();
        const jewel = this.add.circle(0, 0, 9, meta.glowInt, 1).setStrokeStyle(2, 16180930, 0.9);
        const labelText = this.add.text(0, 0, meta.label, {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: "#FDF7E7"
        }).setOrigin(0, 0.5);
        const hintText = this.add.text(0, 0, meta.shortHint, {
          fontFamily: "Spectral, Georgia, serif",
          fontSize: "12px",
          color: "#E6D9BE"
        }).setOrigin(0, 0.5);
        const keyBadge = this.add.text(0, 0, meta.keyHint, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#F5DFB0"
        }).setOrigin(0.5, 0.5);
        const hitZone = this.add.zone(0, 0, 180, 56).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
        container.add([bg, jewel, labelText, hintText, keyBadge, hitZone]);
        hitZone.on("pointerdown", () => {
          if (this.screen !== "playing" || this.paused) return;
          this.audio.unlockAndStartBgm();
          this.routeToMood(meta.id);
        });
        hitZone.on("pointerover", () => {
          if (this.screen !== "playing") return;
          container.setScale(1.03);
        });
        hitZone.on("pointerout", () => {
          container.setScale(1);
        });
        this.channelWidgets.push({
          mood: meta.id,
          container,
          bg,
          jewel,
          labelText,
          hintText,
          keyBadge,
          hitZone,
          width: 180,
          height: 56
        });
      }
    }
    bindKeyboard() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown", (ev) => {
        if (this.screen === "title") {
          if (ev.code === "Enter" || ev.code === "Space") {
            ev.preventDefault();
            this.startGame();
          }
          return;
        }
        if (this.screen === "gameover") {
          if (ev.code === "Enter" || ev.code === "Space") {
            ev.preventDefault();
            this.restartGame();
          }
          return;
        }
        if (this.screen !== "playing" || this.paused) return;
        if (ev.key >= "1" && ev.key <= "5") {
          const idx = Number(ev.key) - 1;
          this.audio.unlockAndStartBgm();
          this.routeToMood(MOODS[idx].id);
        } else if (ev.code === "Enter") {
          this.audio.unlockAndStartBgm();
          this.transmitCurrent();
        } else if (ev.code === "KeyR") {
          this.audio.unlockAndStartBgm();
          this.triggerRecess();
        } else if (ev.code === "KeyE" || ev.code === "Space") {
          if (this.activeDispatch?.card.repair && !this.activeDispatch.repaired) {
            ev.preventDefault();
            this.openRepair();
          }
        } else if (ev.code === "KeyM") {
          this.toggleMute();
        }
      });
    }
    layoutBoard(width, height) {
      const bgTex = this.textures.get("desk_bg").getSourceImage();
      const bgW = bgTex?.width || 2048;
      const bgH = bgTex?.height || 1024;
      const scale = Math.max(width / bgW, height / bgH);
      this.bgImage.setPosition(width / 2, height / 2).setScale(scale);
      const compact = width < 920 || height < 500;
      const topSafe = compact ? 64 : 84;
      const bottomSafe = compact ? 14 : 24;
      const rightSafe = compact ? 14 : 28;
      const leftReserve = Math.min(
        Math.max(width * (compact ? 0.37 : 0.39), compact ? 290 : 350),
        470
      );
      const boardX = leftReserve + (compact ? 10 : 20);
      const boardY = topSafe + (compact ? 6 : 12);
      const boardW = Math.max(260, width - boardX - rightSafe);
      const boardH = Math.max(260, height - boardY - bottomSafe);
      this.boardGraphics.clear();
      this.boardGraphics.fillStyle(792084, 0.72);
      this.boardGraphics.fillRoundedRect(boardX, boardY, boardW, boardH, 14);
      this.boardGraphics.lineStyle(2.5, 13081676, 0.78);
      this.boardGraphics.strokeRoundedRect(boardX, boardY, boardW, boardH, 14);
      this.boardGraphics.lineStyle(1, 15915419, 0.28);
      this.boardGraphics.strokeRoundedRect(
        boardX + 5,
        boardY + 5,
        boardW - 10,
        boardH - 10,
        10
      );
      const rivets = [
        [boardX + 14, boardY + 14],
        [boardX + boardW - 14, boardY + 14],
        [boardX + 14, boardY + boardH - 14],
        [boardX + boardW - 14, boardY + boardH - 14]
      ];
      for (const [rx, ry] of rivets) {
        this.boardGraphics.fillStyle(13936983, 0.85);
        this.boardGraphics.fillCircle(rx, ry, 4);
        this.boardGraphics.fillStyle(4863253, 0.8);
        this.boardGraphics.fillCircle(rx + 1, ry + 1, 1.5);
      }
      this.boardTitleText.setPosition(boardX + boardW * 0.5, boardY + (compact ? 16 : 20)).setFontSize(compact ? "10px" : "12px");
      const innerTop = boardY + (compact ? 30 : 38);
      const innerBottom = boardY + boardH - (compact ? 14 : 20);
      const innerH = innerBottom - innerTop;
      const channelW = Math.min(compact ? 176 : 210, boardW * 0.41);
      const channelH = Math.min(compact ? 48 : 66, (innerH - 28) / 5);
      const chCenterX = boardX + boardW - channelW / 2 - (compact ? 10 : 18);
      const chPortX = chCenterX - channelW / 2;
      const rowY = (i) => innerTop + channelH / 2 + i * ((innerH - channelH) / 4);
      for (let i = 0; i < 5; i++) {
        this.nodes[`ch_${i}`] = { x: chPortX, y: rowY(i) };
      }
      const intakeX = boardX + (compact ? 22 : 34);
      const j0X = boardX + (chPortX - boardX) * 0.26;
      const j1X = boardX + (chPortX - boardX) * 0.56;
      const j2X = boardX + (chPortX - boardX) * 0.8;
      const j3X = boardX + (chPortX - boardX) * 0.64;
      this.nodes["intake"] = { x: intakeX, y: rowY(2) };
      this.nodes["j0"] = { x: j0X, y: rowY(2) };
      this.nodes["j1"] = { x: j1X, y: (rowY(0) + rowY(1.5)) / 2 };
      this.nodes["j2"] = { x: j2X, y: (rowY(1) + rowY(2)) / 2 };
      this.nodes["j3"] = { x: j3X, y: (rowY(3) + rowY(4)) / 2 };
      this.intakeLabelText.setPosition(intakeX + 6, rowY(2) + (compact ? 22 : 28)).setFontSize(compact ? "9px" : "11px");
      const valveDisplayPx = Math.min(compact ? 46 : 62, channelH * 0.95);
      const valveScale = valveDisplayPx / 256;
      const valveTargets = {
        j0: ["j1", "j3"],
        j1: ["ch_0", "j2"],
        j2: ["ch_1", "ch_2"],
        j3: ["ch_3", "ch_4"]
      };
      for (const vw of this.valveWidgets) {
        const p = this.nodes[vw.id];
        const [upId, downId] = valveTargets[vw.id];
        const pUp = this.nodes[upId];
        const pDown = this.nodes[downId];
        vw.upAngle = import_phaser.default.Math.RadToDeg(
          import_phaser.default.Math.Angle.Between(p.x, p.y, pUp.x, pUp.y)
        );
        vw.downAngle = import_phaser.default.Math.RadToDeg(
          import_phaser.default.Math.Angle.Between(p.x, p.y, pDown.x, pDown.y)
        );
        vw.sprite.setPosition(p.x, p.y).setScale(valveScale);
        vw.ring.setPosition(p.x, p.y).setRadius(valveDisplayPx * 0.52);
        vw.hitZone.setPosition(p.x, p.y).setSize(Math.max(52, valveDisplayPx * 1.15), Math.max(52, valveDisplayPx * 1.15));
        const targetAngle = this.valves[vw.id] === 0 ? vw.upAngle : vw.downAngle;
        vw.sprite.setAngle(targetAngle);
      }
      this.channelWidgets.forEach((cw, i) => {
        const cy = rowY(i);
        cw.width = channelW;
        cw.height = channelH;
        cw.container.setPosition(chCenterX, cy);
        cw.jewel.setPosition(-channelW / 2 + 16, 0).setRadius(compact ? 6.5 : 8.5);
        cw.labelText.setPosition(-channelW / 2 + 28, compact ? -7 : -9).setFontSize(compact ? "11px" : "15px");
        cw.hintText.setPosition(-channelW / 2 + 28, compact ? 9 : 11).setFontSize(compact ? "9.5px" : "12px");
        cw.keyBadge.setPosition(channelW / 2 - 16, 0).setFontSize(compact ? "11px" : "12px");
        cw.hitZone.setSize(channelW, Math.max(46, channelH));
      });
      this.stampOverlaySprite.setPosition(
        leftReserve * 0.52,
        boardY + boardH * 0.48
      );
      this.recessAuraSprite.setPosition(width * 0.5, height * 0.5);
      this.redrawChannels();
      this.redrawPipes();
    }
    redrawChannels() {
      const selected = resolveConnectedMood(this.valves);
      for (const cw of this.channelWidgets) {
        const meta = MOOD_BY_ID[cw.mood];
        const active = cw.mood === selected;
        const w = cw.width;
        const h = cw.height;
        cw.bg.clear();
        cw.bg.fillStyle(active ? meta.colorInt : 1450271, active ? 0.94 : 0.86);
        cw.bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
        cw.bg.lineStyle(
          active ? 2.5 : 1.5,
          active ? meta.glowInt : 10190409,
          active ? 1 : 0.65
        );
        cw.bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
        cw.bg.fillStyle(725520, 0.65);
        cw.bg.fillRoundedRect(w / 2 - 26, -11, 20, 22, 4);
        cw.bg.lineStyle(1, meta.glowInt, active ? 0.9 : 0.45);
        cw.bg.strokeRoundedRect(w / 2 - 26, -11, 20, 22, 4);
        cw.jewel.setFillStyle(meta.glowInt, active ? 1 : 0.55);
        cw.jewel.setScale(active ? 1.15 : 0.95);
      }
    }
    getEdgePolyline(fromId, toId) {
      const a = this.nodes[fromId];
      const b = this.nodes[toId];
      if (!a || !b) return [];
      const midX = a.x + (b.x - a.x) * 0.48;
      return [a, { x: midX, y: a.y }, { x: midX, y: b.y }, b];
    }
    redrawPipes() {
      this.pipeGraphics.clear();
      const edges = [
        ["intake", "j0"],
        ["j0", "j1"],
        ["j0", "j3"],
        ["j1", "ch_0"],
        ["j1", "j2"],
        ["j2", "ch_1"],
        ["j2", "ch_2"],
        ["j3", "ch_3"],
        ["j3", "ch_4"]
      ];
      const activePath = getActiveNodePath(this.valves);
      const activeEdgeSet = /* @__PURE__ */ new Set();
      for (let i = 0; i < activePath.length - 1; i++) {
        activeEdgeSet.add(`${activePath[i]}->${activePath[i + 1]}`);
      }
      const selectedMood = resolveConnectedMood(this.valves);
      const moodColor = MOOD_BY_ID[selectedMood].glowInt;
      const hasFault = Boolean(
        this.screen === "playing" && this.activeDispatch?.card.repair && !this.activeDispatch.repaired
      );
      for (const [u, v] of edges) {
        const pts = this.getEdgePolyline(u, v);
        if (pts.length < 2) continue;
        const isActive = activeEdgeSet.has(`${u}->${v}`);
        this.strokePolyline(
          this.pipeGraphics,
          pts,
          isActive ? 11 : 9,
          isActive ? 10253876 : 5390371,
          0.95
        );
        this.strokePolyline(
          this.pipeGraphics,
          pts,
          isActive ? 5.5 : 4,
          isActive ? hasFault && u === "intake" ? 16743239 : moodColor : 1779236,
          isActive ? 0.92 : 0.85
        );
      }
      const intake = this.nodes["intake"];
      if (intake) {
        this.pipeGraphics.fillStyle(13212746, 1);
        this.pipeGraphics.fillCircle(intake.x, intake.y, 13);
        this.pipeGraphics.fillStyle(hasFault ? 16734774 : moodColor, 1);
        this.pipeGraphics.fillCircle(intake.x, intake.y, 7);
      }
    }
    strokePolyline(g, pts, width, color, alpha) {
      g.lineStyle(width, color, alpha);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        g.lineTo(pts[i].x, pts[i].y);
      }
      g.strokePath();
    }
    getFullActivePolyline() {
      const nodeIds = getActiveNodePath(this.valves);
      const all = [];
      for (let i = 0; i < nodeIds.length - 1; i++) {
        const seg = this.getEdgePolyline(nodeIds[i], nodeIds[i + 1]);
        for (let j = i === 0 ? 0 : 1; j < seg.length; j++) {
          all.push(seg[j]);
        }
      }
      return all;
    }
    samplePolyline(pts, t) {
      if (pts.length === 0) return { x: 0, y: 0 };
      if (pts.length === 1) return pts[0];
      let total = 0;
      const lens = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const d = import_phaser.default.Math.Distance.Between(
          pts[i].x,
          pts[i].y,
          pts[i + 1].x,
          pts[i + 1].y
        );
        lens.push(d);
        total += d;
      }
      let dist = import_phaser.default.Math.Clamp(t, 0, 1) * total;
      for (let i = 0; i < lens.length; i++) {
        if (dist <= lens[i] || i === lens.length - 1) {
          const ratio = lens[i] > 0 ? dist / lens[i] : 0;
          return {
            x: import_phaser.default.Math.Linear(pts[i].x, pts[i + 1].x, ratio),
            y: import_phaser.default.Math.Linear(pts[i].y, pts[i + 1].y, ratio)
          };
        }
        dist -= lens[i];
      }
      return pts[pts.length - 1];
    }
    // ====================
    // GAMEPLAY ACTIONS
    // ====================
    startGame() {
      this.audio.unlockAndStartBgm();
      this.deck.reset();
      this.screen = "playing";
      this.score = 0;
      this.suspicion = 0;
      this.shift = 1;
      this.cleared = 0;
      this.attempts = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.stamps = 0;
      this.recessCharge = 100;
      this.recessTimeLeft = 0;
      this.routingLock = false;
      this.packets = [];
      this.feedback = {
        kind: "info",
        title: "BRIEFING OPENED",
        detail: "Route each dispatch to its matching verb mood channel.",
        timestamp: Date.now()
      };
      this.valves = { j0: 0, j1: 0, j2: 0, j3: 0 };
      this.animateValvesToCurrent();
      this.dealNextDispatch();
      this.redrawChannels();
      this.redrawPipes();
      this.syncHud();
    }
    restartGame() {
      this.startGame();
    }
    dealNextDispatch() {
      const card = this.deck.next(this.shift);
      this.activeDispatch = {
        card,
        repaired: !card.repair,
        repairOpen: false,
        resolvedFaultText: null
      };
      this.audio.playSfx("paper_slide", 0.72);
      this.hud.pulseCardDeal();
      this.redrawPipes();
      this.syncHud();
    }
    toggleValve(valveIndex) {
      if (this.screen !== "playing" || this.paused) return;
      const keys = ["j0", "j1", "j2", "j3"];
      const key = keys[valveIndex];
      this.valves[key] = this.valves[key] === 0 ? 1 : 0;
      this.audio.playSfx("brass_click", 0.8);
      this.animateValvesToCurrent();
      this.redrawChannels();
      this.redrawPipes();
      this.syncHud();
    }
    routeToMood(mood) {
      if (this.screen !== "playing" || this.paused || this.routingLock) return;
      this.valves = alignValvesToMood(this.valves, mood);
      this.audio.playSfx("brass_click", 0.72);
      this.animateValvesToCurrent();
      this.redrawChannels();
      this.redrawPipes();
      this.transmitCurrent();
    }
    openRepair() {
      if (this.screen !== "playing" || !this.activeDispatch) return;
      if (!this.activeDispatch.card.repair || this.activeDispatch.repaired) return;
      this.activeDispatch.repairOpen = !this.activeDispatch.repairOpen;
      this.audio.playSfx("brass_click", 0.55);
      this.syncHud();
    }
    applyRepair(optionIndex) {
      if (this.screen !== "playing" || !this.activeDispatch) return;
      const rep = this.activeDispatch.card.repair;
      if (!rep || this.activeDispatch.repaired) return;
      if (optionIndex === rep.correctIndex) {
        this.activeDispatch.repaired = true;
        this.activeDispatch.repairOpen = false;
        this.activeDispatch.resolvedFaultText = rep.options[optionIndex];
        this.score += 50;
        this.audio.playSfx("repair_snap", 0.82);
        this.feedback = {
          kind: "success",
          title: "MOOD SHIFT REPAIRED (+50)",
          detail: rep.repairHint,
          timestamp: Date.now()
        };
        const intake = this.nodes["intake"];
        if (intake) this.spawnSparks(intake.x, intake.y, 5038248, 12);
      } else {
        this.suspicion = Math.min(100, this.suspicion + 8);
        this.audio.playSfx("misroute_buzz", 0.7);
        this.cameras.main.shake(140, 4e-3);
        this.feedback = {
          kind: "error",
          title: "REPAIR MISMATCH (+8% SUSPICION)",
          detail: rep.repairHint,
          timestamp: Date.now()
        };
        this.checkGameOver();
      }
      this.redrawPipes();
      this.syncHud();
    }
    transmitCurrent() {
      if (this.screen !== "playing" || this.paused || this.routingLock || !this.activeDispatch) {
        return;
      }
      const active = this.activeDispatch;
      const chosenMood = resolveConnectedMood(this.valves);
      if (active.card.repair && !active.repaired) {
        this.attempts += 1;
        this.streak = 0;
        this.suspicion = Math.min(100, this.suspicion + 15);
        active.repairOpen = true;
        this.audio.playSfx("misroute_buzz", 0.82);
        this.cameras.main.shake(180, 6e-3);
        this.hud.pulseCardStamp("rejected");
        const intake = this.nodes["intake"];
        if (intake) this.spawnSparks(intake.x, intake.y, 16734774, 16);
        this.feedback = {
          kind: "error",
          title: "BROKEN MOOD SHIFT UNREPAIRED (+15%)",
          detail: "Repair the red highlighted clause before routing this dispatch.",
          timestamp: Date.now()
        };
        this.checkGameOver();
        this.syncHud();
        return;
      }
      const pts = this.getFullActivePolyline();
      const color = MOOD_BY_ID[chosenMood].glowInt;
      this.routingLock = true;
      this.packets.push({
        points: pts,
        progress: 0,
        speed: 3.4,
        // completes in ~0.29s
        color,
        onArrive: () => {
          this.routingLock = false;
          this.resolveTransmission(active, chosenMood);
        }
      });
    }
    resolveTransmission(active, chosenMood) {
      if (this.screen !== "playing") return;
      this.attempts += 1;
      const target = active.card.mood;
      const endNode = this.nodes[`ch_${MOOD_BY_ID[chosenMood].index}`];
      if (chosenMood === target) {
        this.cleared += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const repairBonus = active.card.repair ? 40 : 0;
        const streakBonus = Math.min(this.streak - 1, 6) * 20;
        const stampBonus = this.stamps * 15;
        const gained = 100 + repairBonus + streakBonus + stampBonus;
        this.score += gained;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          saveState(SAVE_BEST_KEY, this.bestScore).catch(() => {
          });
        }
        let earnedStamp = false;
        if (this.streak > 0 && this.streak % 3 === 0 && this.stamps < 5) {
          this.stamps += 1;
          earnedStamp = true;
        }
        this.recessCharge = Math.min(100, this.recessCharge + 25);
        if (this.streak >= 3) {
          this.suspicion = Math.max(0, this.suspicion - 4);
        }
        const nextShift = 1 + Math.floor(this.cleared / 5);
        const shiftUp = nextShift > this.shift;
        this.shift = nextShift;
        this.audio.playSfx("stamp_thud", 0.85);
        this.audio.playSfx("route_chime", 0.72);
        this.playStampSlam();
        this.hud.pulseCardStamp("cleared");
        if (endNode) {
          this.spawnSparks(endNode.x, endNode.y, MOOD_BY_ID[target].glowInt, 20);
        }
        let title = `CLEARED +${gained}`;
        if (earnedStamp) title += " \u2022 EMBASSY STAMP EARNED!";
        else if (shiftUp) title += ` \u2022 SHIFT ${this.shift} BEGINS`;
        this.feedback = {
          kind: "success",
          title,
          detail: active.card.explanation,
          timestamp: Date.now()
        };
        this.dealNextDispatch();
      } else {
        this.streak = 0;
        this.suspicion = Math.min(100, this.suspicion + 18);
        this.audio.playSfx("misroute_buzz", 0.85);
        this.cameras.main.shake(200, 7e-3);
        this.hud.pulseCardStamp("rejected");
        if (endNode) {
          this.spawnSparks(endNode.x, endNode.y, 16730955, 18);
        }
        this.feedback = {
          kind: "error",
          title: `MISROUTED TO ${MOOD_BY_ID[chosenMood].label} (+18%)`,
          detail: `Expected ${MOOD_BY_ID[target].label}: ${active.card.explanation}`,
          timestamp: Date.now()
        };
        if (!this.checkGameOver()) {
          this.syncHud();
        }
      }
    }
    triggerRecess() {
      if (this.screen !== "playing" || this.paused) return;
      if (this.recessCharge < 100 || this.recessTimeLeft > 0) return;
      this.recessCharge = 0;
      this.recessTimeLeft = 6;
      this.suspicion = Math.max(0, this.suspicion - 28);
      this.audio.playSfx("recess_bell", 0.85);
      this.recessAuraSprite.setScale(0.5).setAlpha(0.9);
      this.recessAuraSprite.setStrokeStyle(5, 16768894, 0.9);
      this.tweens.add({
        targets: this.recessAuraSprite,
        scale: 16,
        alpha: 0,
        duration: 900,
        ease: "Cubic.easeOut"
      });
      this.feedback = {
        kind: "recess",
        title: "EMERGENCY RECESS CALLED (-28% SUSPICION)",
        detail: "Diplomatic timeout active \u2014 suspicion paused for 6 seconds.",
        timestamp: Date.now()
      };
      this.syncHud();
    }
    toggleMute() {
      this.audio.toggleMute();
      this.syncHud();
    }
    playStampSlam() {
      this.tweens.killTweensOf(this.stampOverlaySprite);
      this.stampOverlaySprite.setAlpha(0.95).setScale(1.15).setAngle(import_phaser.default.Math.Between(-12, 12));
      this.tweens.add({
        targets: this.stampOverlaySprite,
        scale: 0.44,
        duration: 140,
        ease: "Back.easeOut",
        onComplete: () => {
          this.tweens.add({
            targets: this.stampOverlaySprite,
            alpha: 0,
            delay: 260,
            duration: 300
          });
        }
      });
    }
    animateValvesToCurrent() {
      for (const vw of this.valveWidgets) {
        const targetAngle = this.valves[vw.id] === 0 ? vw.upAngle : vw.downAngle;
        this.tweens.killTweensOf(vw.sprite);
        this.tweens.add({
          targets: vw.sprite,
          angle: targetAngle,
          duration: 130,
          ease: "Back.easeOut"
        });
      }
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 140;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          color,
          size: 2.5 + Math.random() * 2.5
        });
      }
    }
    checkGameOver() {
      if (this.suspicion >= 100 && this.screen === "playing") {
        this.suspicion = 100;
        this.screen = "gameover";
        this.routingLock = false;
        this.packets = [];
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          saveState(SAVE_BEST_KEY, this.bestScore).catch(() => {
          });
        }
        this.syncHud();
        return true;
      }
      return false;
    }
    // ====================
    // SIMULATION LOOP
    // ====================
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.1);
      this.pollGamepad();
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.pulseClock += dt;
      this.faultClock += dt;
      if (this.screen === "playing" && !this.paused) {
        if (this.recessTimeLeft > 0) {
          this.recessTimeLeft = Math.max(0, this.recessTimeLeft - dt);
        } else {
          const baseRate = 1.65 + (this.shift - 1) * 0.55;
          const stampMitigation = 1 - this.stamps * 0.12;
          this.suspicion = Math.min(
            100,
            this.suspicion + baseRate * stampMitigation * dt
          );
          this.checkGameOver();
        }
        if (this.recessTimeLeft <= 0 && this.recessCharge < 100) {
          this.recessCharge = Math.min(100, this.recessCharge + dt * 2.5);
        }
      }
      for (let i = this.packets.length - 1; i >= 0; i--) {
        const p = this.packets[i];
        p.progress += dt * p.speed;
        if (p.progress >= 1) {
          const cb = p.onArrive;
          this.packets.splice(i, 1);
          cb();
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        s.life -= dt;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }
      this.renderLiveEnergy();
      this.syncHud();
    }
    renderLiveEnergy() {
      this.energyGraphics.clear();
      this.fxGraphics.clear();
      const pts = this.getFullActivePolyline();
      if (pts.length >= 2) {
        const selectedMood = resolveConnectedMood(this.valves);
        const glow = MOOD_BY_ID[selectedMood].glowInt;
        const hasFault = Boolean(
          this.screen === "playing" && this.activeDispatch?.card.repair && !this.activeDispatch.repaired
        );
        for (let i = 0; i < 3; i++) {
          const t = (this.pulseClock * 0.42 + i / 3) % 1;
          const pos = this.samplePolyline(pts, t);
          const col = hasFault && t < 0.25 ? 16739133 : glow;
          this.energyGraphics.fillStyle(col, 0.35);
          this.energyGraphics.fillCircle(pos.x, pos.y, 8);
          this.energyGraphics.fillStyle(16777215, 0.92);
          this.energyGraphics.fillCircle(pos.x, pos.y, 3.2);
        }
        if (hasFault) {
          const intake = this.nodes["intake"];
          if (intake) {
            const r = 14 + Math.sin(this.faultClock * 9) * 4;
            this.energyGraphics.lineStyle(2.5, 16739133, 0.85);
            this.energyGraphics.strokeCircle(intake.x, intake.y, r);
          }
        }
      }
      for (const pkt of this.packets) {
        const pos = this.samplePolyline(pkt.points, pkt.progress);
        this.fxGraphics.fillStyle(pkt.color, 0.4);
        this.fxGraphics.fillCircle(pos.x, pos.y, 16);
        this.fxGraphics.fillStyle(pkt.color, 0.95);
        this.fxGraphics.fillCircle(pos.x, pos.y, 9);
        this.fxGraphics.fillStyle(16777215, 1);
        this.fxGraphics.fillCircle(pos.x, pos.y, 4.5);
      }
      for (const s of this.sparks) {
        const a = import_phaser.default.Math.Clamp(s.life / s.maxLife, 0, 1);
        this.fxGraphics.fillStyle(s.color, a);
        this.fxGraphics.fillCircle(s.x, s.y, s.size * a);
      }
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const aDown = Boolean(pad.buttons[0]?.pressed);
      const xDown = Boolean(pad.buttons[2]?.pressed);
      const yDown = Boolean(pad.buttons[3]?.pressed);
      if (this.screen === "title" && aDown && !this.lastGamepadA) {
        this.startGame();
      } else if (this.screen === "gameover" && aDown && !this.lastGamepadA) {
        this.restartGame();
      } else if (this.screen === "playing" && !this.paused) {
        const axisY = pad.axes[1] ?? 0;
        const up = Boolean(pad.buttons[12]?.pressed) || axisY < -0.5;
        const down = Boolean(pad.buttons[13]?.pressed) || axisY > 0.5;
        const dir = up ? -1 : down ? 1 : 0;
        if (dir !== 0 && dir !== this.lastGamepadDir) {
          const curIdx = MOOD_BY_ID[resolveConnectedMood(this.valves)].index;
          const nextIdx = (curIdx + dir + MOODS.length) % MOODS.length;
          this.valves = alignValvesToMood(this.valves, MOODS[nextIdx].id);
          this.audio.playSfx("brass_click", 0.72);
          this.animateValvesToCurrent();
          this.redrawChannels();
          this.redrawPipes();
          this.syncHud();
        }
        this.lastGamepadDir = dir;
        if (aDown && !this.lastGamepadA) {
          this.transmitCurrent();
        }
        if (xDown && !this.lastGamepadX) {
          this.openRepair();
        }
        if (yDown && !this.lastGamepadY) {
          this.triggerRecess();
        }
      }
      this.lastGamepadA = aDown;
      this.lastGamepadX = xDown;
      this.lastGamepadY = yDown;
    }
    // ====================
    // STATE SNAPSHOT & HANDLE
    // ====================
    getStateSnapshot() {
      const selectedMood = resolveConnectedMood(this.valves);
      const chPos = this.nodes[`ch_${MOOD_BY_ID[selectedMood].index}`] ?? {
        x: 0,
        y: 0
      };
      return {
        screen: this.screen,
        score: this.score,
        bestScore: this.bestScore,
        lives: Math.max(0, Math.ceil((100 - this.suspicion) / 20)),
        suspicion: Number(this.suspicion.toFixed(2)),
        shift: this.shift,
        cleared: this.cleared,
        attempts: this.attempts,
        streak: this.streak,
        bestStreak: this.bestStreak,
        stamps: this.stamps,
        recessCharge: Number(this.recessCharge.toFixed(1)),
        recessTimeLeft: Number(this.recessTimeLeft.toFixed(2)),
        selectedMood,
        valves: { ...this.valves },
        activeDispatch: this.activeDispatch ? {
          ...this.activeDispatch
        } : null,
        muted: this.audio.isMuted(),
        paused: this.paused,
        player: {
          x: Math.round(chPos.x),
          y: Math.round(chPos.y),
          selectedMood,
          stamps: this.stamps
        }
      };
    }
    syncHud() {
      const snap = this.getStateSnapshot();
      this.hud.render(snap, this.feedback);
      if (window.game) {
        window.game.state = snap;
      }
    }
    registerWindowHandle() {
      window.game = {
        state: this.getStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
          }
        },
        startGame: () => this.startGame(),
        restartGame: () => this.restartGame(),
        routeToMood: (mood) => this.routeToMood(mood),
        toggleValve: (idx) => this.toggleValve(idx),
        transmitCurrent: () => this.transmitCurrent(),
        openRepair: () => this.openRepair(),
        applyRepair: (idx) => this.applyRepair(idx),
        triggerRecess: () => this.triggerRecess(),
        toggleMute: () => this.toggleMute(),
        pause: () => {
          this.paused = true;
          this.syncHud();
        },
        resume: () => {
          this.paused = false;
          this.syncHud();
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    } catch {
    }
    const parent = document.getElementById("game-container") ?? document.body;
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#131d1a",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [BriefingScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (!canvas) return;
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    });
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXNrT3dNMi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQnJpZWZpbmdTY2VuZS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9kYXRhL2Rpc3BhdGNoZXMudHMiLCAiLi4vc3JjL2RhdGEvbW9vZHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9jaXJjdWl0LnRzIiwgIi4uL3NyYy9zeXN0ZW1zL2h1ZC50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBCcmllZmluZ1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQnJpZWZpbmdTY2VuZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgY2hlY2sgZmFpbHNcbiAgfVxuXG4gIGNvbnN0IHBhcmVudCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNvbnRhaW5lcicpID8/IGRvY3VtZW50LmJvZHk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50LFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTMxZDFhJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIHBvd2VyUHJlZmVyZW5jZTogJ2hpZ2gtcGVyZm9ybWFuY2UnLFxuICAgIH0sXG4gICAgc2NlbmU6IFtCcmllZmluZ1NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gR3VhcmQgYWdhaW5zdCBXZWJHTCBjb250ZXh0IGxvc3NcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKCFjYW52YXMpIHJldHVybjtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH0pO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgRGlzcGF0Y2hEZWNrIH0gZnJvbSAnLi4vZGF0YS9kaXNwYXRjaGVzJztcbmltcG9ydCB7IE1PT0RTLCBNT09EX0JZX0lEIH0gZnJvbSAnLi4vZGF0YS9tb29kcyc7XG5pbXBvcnQgeyBFbWJhc3N5QXVkaW8gfSBmcm9tICcuLi9zeXN0ZW1zL2F1ZGlvJztcbmltcG9ydCB7XG4gIGFsaWduVmFsdmVzVG9Nb29kLFxuICBnZXRBY3RpdmVOb2RlUGF0aCxcbiAgcmVzb2x2ZUNvbm5lY3RlZE1vb2QsXG59IGZyb20gJy4uL3N5c3RlbXMvY2lyY3VpdCc7XG5pbXBvcnQgeyBFbWJhc3N5SHVkIH0gZnJvbSAnLi4vc3lzdGVtcy9odWQnO1xuaW1wb3J0IHR5cGUge1xuICBBY3RpdmVEaXNwYXRjaCxcbiAgRmVlZGJhY2tNZXNzYWdlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgVmFsdmVTdGF0ZXMsXG4gIFZlcmJNb29kLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBQb2ludCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ2hhbm5lbFdpZGdldCB7XG4gIG1vb2Q6IFZlcmJNb29kO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIGJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGpld2VsOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBsYWJlbFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBoaW50VGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGtleUJhZGdlOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgaGl0Wm9uZTogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgVmFsdmVXaWRnZXQge1xuICBpZDogJ2owJyB8ICdqMScgfCAnajInIHwgJ2ozJztcbiAgaW5kZXg6IDAgfCAxIHwgMiB8IDM7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICByaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBoaXRab25lOiBQaGFzZXIuR2FtZU9iamVjdHMuWm9uZTtcbiAgdXBBbmdsZTogbnVtYmVyO1xuICBkb3duQW5nbGU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNpZ25hbFBhY2tldCB7XG4gIHBvaW50czogUG9pbnRbXTtcbiAgcHJvZ3Jlc3M6IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgb25BcnJpdmU6ICgpID0+IHZvaWQ7XG59XG5cbmNvbnN0IFNBVkVfQkVTVF9LRVkgPSAnZW52b3lzX21vb2RfY2lyY3VpdF9iZXN0X3Njb3JlJztcblxuZXhwb3J0IGNsYXNzIEJyaWVmaW5nU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogRW1iYXNzeUF1ZGlvO1xuICBwcml2YXRlIGh1ZCE6IEVtYmFzc3lIdWQ7XG4gIHByaXZhdGUgZGVjayA9IG5ldyBEaXNwYXRjaERlY2soKTtcblxuICAvLyBTaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzdXNwaWNpb24gPSAwO1xuICBwcml2YXRlIHNoaWZ0ID0gMTtcbiAgcHJpdmF0ZSBjbGVhcmVkID0gMDtcbiAgcHJpdmF0ZSBhdHRlbXB0cyA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBzdGFtcHMgPSAwO1xuICBwcml2YXRlIHJlY2Vzc0NoYXJnZSA9IDEwMDtcbiAgcHJpdmF0ZSByZWNlc3NUaW1lTGVmdCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgdmFsdmVzOiBWYWx2ZVN0YXRlcyA9IHsgajA6IDAsIGoxOiAwLCBqMjogMCwgajM6IDAgfTtcbiAgcHJpdmF0ZSBhY3RpdmVEaXNwYXRjaDogQWN0aXZlRGlzcGF0Y2ggfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmZWVkYmFjazogRmVlZGJhY2tNZXNzYWdlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcHVsc2VDbG9jayA9IDA7XG4gIHByaXZhdGUgZmF1bHRDbG9jayA9IDA7XG4gIHByaXZhdGUgcm91dGluZ0xvY2sgPSBmYWxzZTtcblxuICAvLyBQaGFzZXIgZGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBib2FyZEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHBpcGVHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBlbmVyZ3lHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN0YW1wT3ZlcmxheVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSByZWNlc3NBdXJhU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBib2FyZFRpdGxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGludGFrZUxhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgdmFsdmVXaWRnZXRzOiBWYWx2ZVdpZGdldFtdID0gW107XG4gIHByaXZhdGUgY2hhbm5lbFdpZGdldHM6IENoYW5uZWxXaWRnZXRbXSA9IFtdO1xuICBwcml2YXRlIG5vZGVzOiBSZWNvcmQ8c3RyaW5nLCBQb2ludD4gPSB7fTtcbiAgcHJpdmF0ZSBwYWNrZXRzOiBTaWduYWxQYWNrZXRbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrczogQXJyYXk8e1xuICAgIHg6IG51bWJlcjtcbiAgICB5OiBudW1iZXI7XG4gICAgdng6IG51bWJlcjtcbiAgICB2eTogbnVtYmVyO1xuICAgIGxpZmU6IG51bWJlcjtcbiAgICBtYXhMaWZlOiBudW1iZXI7XG4gICAgY29sb3I6IG51bWJlcjtcbiAgICBzaXplOiBudW1iZXI7XG4gIH0+ID0gW107XG5cbiAgLy8gSW5wdXQgLyBnYW1lcGFkIGNvb2xkb3duc1xuICBwcml2YXRlIGxhc3RHYW1lcGFkRGlyID0gMDtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZEEgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZFggPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZFkgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignQnJpZWZpbmdTY2VuZScpO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Rlc2tfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2Rlc2tfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc192YWx2ZScsICdhc3NldHMvc3ByaXRlcy9icmFzc192YWx2ZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2VtYmFzc3lfc3RhbXAnLCAnYXNzZXRzL3Nwcml0ZXMvZW1iYXNzeV9zdGFtcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JlY2Vzc19iZWxsJywgJ2Fzc2V0cy9zcHJpdGVzL3JlY2Vzc19iZWxsLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMucm91dGluZ0xvY2sgPSBmYWxzZTtcbiAgICB0aGlzLnBhY2tldHMgPSBbXTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMudmFsdmVXaWRnZXRzID0gW107XG4gICAgdGhpcy5jaGFubmVsV2lkZ2V0cyA9IFtdO1xuXG4gICAgdGhpcy5hdWRpbyA9IG5ldyBFbWJhc3N5QXVkaW8oKTtcbiAgICB0aGlzLmh1ZCA9IG5ldyBFbWJhc3N5SHVkKHtcbiAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMucmVzdGFydEdhbWUoKSxcbiAgICAgIG9uT3BlblJlcGFpcjogKCkgPT4gdGhpcy5vcGVuUmVwYWlyKCksXG4gICAgICBvbkFwcGx5UmVwYWlyOiAoaWR4KSA9PiB0aGlzLmFwcGx5UmVwYWlyKGlkeCksXG4gICAgICBvblRyYW5zbWl0OiAoKSA9PiB0aGlzLnRyYW5zbWl0Q3VycmVudCgpLFxuICAgICAgb25UcmlnZ2VyUmVjZXNzOiAoKSA9PiB0aGlzLnRyaWdnZXJSZWNlc3MoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgICBvblNlbGVjdE1vb2RRdWljazogKG1vb2QpID0+IHRoaXMucm91dGVUb01vb2QobW9vZCksXG4gICAgfSk7XG5cbiAgICAvLyBMb2FkIHBlcnNpc3RlbnQgYmVzdCBzY29yZVxuICAgIGxvYWRTdGF0ZTxudW1iZXI+KFNBVkVfQkVTVF9LRVksIDApXG4gICAgICAudGhlbigodmFsKSA9PiB7XG4gICAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUodmFsKSAmJiB2YWwgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgICAgIHRoaXMuYmVzdFNjb3JlID0gdmFsO1xuICAgICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICB9XG4gICAgICB9KVxuICAgICAgLmNhdGNoKCgpID0+IHt9KTtcblxuICAgIC8vIEJhY2tncm91bmQgZGVzayBpbWFnZVxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdkZXNrX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIExheWVyZWQgZ3JhcGhpY3MgZm9yIGJyYXNzIHN3aXRjaGJvYXJkIGNoYXNzaXMsIHBpcGVzLCBlbmVyZ3kgcHVsc2VzLCBhbmQgc3BhcmtzXG4gICAgdGhpcy5ib2FyZEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnBpcGVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG4gICAgdGhpcy5lbmVyZ3lHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5meEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMCk7XG5cbiAgICB0aGlzLmJvYXJkVGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdNT09EIENJUkNVSVQgU1dJVENIQk9BUkQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI0U1QzY4NycsXG4gICAgICAgIGxldHRlclNwYWNpbmc6IDIsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg1KTtcblxuICAgIHRoaXMuaW50YWtlTGFiZWxUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdJTlRBS0UnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI0Q4Qjk3OCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgIC8vIFJlY2VzcyBnb2xkZW4gcmlwcGxlIHJpbmdcbiAgICB0aGlzLnJlY2Vzc0F1cmFTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSgwLCAwLCAyNCwgMHhmMmMxNGUsIDApXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoNCwgMHhmZmRmN2UsIDApXG4gICAgICAuc2V0RGVwdGgoMTgpO1xuXG4gICAgLy8gRW1iYXNzeSB3YXggc3RhbXAgc2xhbSB2aXN1YWxcbiAgICB0aGlzLnN0YW1wT3ZlcmxheVNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2VtYmFzc3lfc3RhbXAnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyNSlcbiAgICAgIC5zZXRBbHBoYSgwKVxuICAgICAgLnNldFNjYWxlKDAuNDUpO1xuXG4gICAgdGhpcy5jcmVhdGVWYWx2ZXMoKTtcbiAgICB0aGlzLmNyZWF0ZUNoYW5uZWxzKCk7XG4gICAgdGhpcy5iaW5kS2V5Ym9hcmQoKTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRCb2FyZCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgY29uc3Qgb25SZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0Qm9hcmQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuaHVkLnNldFJlYWR5KCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVWYWx2ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgaWRzOiBBcnJheTwnajAnIHwgJ2oxJyB8ICdqMicgfCAnajMnPiA9IFsnajAnLCAnajEnLCAnajInLCAnajMnXTtcbiAgICBpZHMuZm9yRWFjaCgoaWQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoMCwgMCwgMzIsIDB4MDAwMDAwLCAwKVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMywgMHhlNWM2ODcsIDAuNDUpXG4gICAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKDAsIDAsICdicmFzc192YWx2ZScpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICAgIGNvbnN0IGhpdFpvbmUgPSB0aGlzLmFkZFxuICAgICAgICAuem9uZSgwLCAwLCA2OCwgNjgpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMilcbiAgICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy50b2dnbGVWYWx2ZShpZHggYXMgMCB8IDEgfCAyIHwgMyk7XG4gICAgICB9KTtcblxuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcm92ZXInLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICAgIHJpbmcuc2V0U3Ryb2tlU3R5bGUoMy41LCAweGZmZGY4MCwgMC45NSk7XG4gICAgICAgIHNwcml0ZS5zZXRTY2FsZShzcHJpdGUuc2NhbGVYICogMS4wNik7XG4gICAgICB9KTtcblxuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgICAgcmluZy5zZXRTdHJva2VTdHlsZSgzLCAweGU1YzY4NywgMC40NSk7XG4gICAgICAgIHRoaXMubGF5b3V0Qm9hcmQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMudmFsdmVXaWRnZXRzLnB1c2goe1xuICAgICAgICBpZCxcbiAgICAgICAgaW5kZXg6IGlkeCBhcyAwIHwgMSB8IDIgfCAzLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHJpbmcsXG4gICAgICAgIGhpdFpvbmUsXG4gICAgICAgIHVwQW5nbGU6IC0zMixcbiAgICAgICAgZG93bkFuZ2xlOiAzMixcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVDaGFubmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IG1ldGEgb2YgTU9PRFMpIHtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgxMSk7XG4gICAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBqZXdlbCA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoMCwgMCwgOSwgbWV0YS5nbG93SW50LCAxKVxuICAgICAgICAuc2V0U3Ryb2tlU3R5bGUoMiwgMHhmNmU2YzIsIDAuOSk7XG5cbiAgICAgIGNvbnN0IGxhYmVsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIG1ldGEubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwsIEdlb3JnaWEsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI0ZERjdFNycsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMCwgMC41KTtcblxuICAgICAgY29uc3QgaGludFRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBtZXRhLnNob3J0SGludCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjRTZEOUJFJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLCAwLjUpO1xuXG4gICAgICBjb25zdCBrZXlCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIG1ldGEua2V5SGludCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNGNURGQjAnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkXG4gICAgICAgIC56b25lKDAsIDAsIDE4MCwgNTYpXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW2JnLCBqZXdlbCwgbGFiZWxUZXh0LCBoaW50VGV4dCwga2V5QmFkZ2UsIGhpdFpvbmVdKTtcblxuICAgICAgaGl0Wm9uZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5yb3V0ZVRvTW9vZChtZXRhLmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICBoaXRab25lLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgY29udGFpbmVyLnNldFNjYWxlKDEuMDMpO1xuICAgICAgfSk7XG5cbiAgICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB7XG4gICAgICAgIGNvbnRhaW5lci5zZXRTY2FsZSgxLjApO1xuICAgICAgfSk7XG5cbiAgICAgIHRoaXMuY2hhbm5lbFdpZGdldHMucHVzaCh7XG4gICAgICAgIG1vb2Q6IG1ldGEuaWQsXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgYmcsXG4gICAgICAgIGpld2VsLFxuICAgICAgICBsYWJlbFRleHQsXG4gICAgICAgIGhpbnRUZXh0LFxuICAgICAgICBrZXlCYWRnZSxcbiAgICAgICAgaGl0Wm9uZSxcbiAgICAgICAgd2lkdGg6IDE4MCxcbiAgICAgICAgaGVpZ2h0OiA1NixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZDtcbiAgICBpZiAoIWtiKSByZXR1cm47XG5cbiAgICBrYi5vbigna2V5ZG93bicsIChldjogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChldi5jb2RlID09PSAnRW50ZXInIHx8IGV2LmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGV2LmNvZGUgPT09ICdFbnRlcicgfHwgZXYuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5yZXN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcblxuICAgICAgaWYgKGV2LmtleSA+PSAnMScgJiYgZXYua2V5IDw9ICc1Jykge1xuICAgICAgICBjb25zdCBpZHggPSBOdW1iZXIoZXYua2V5KSAtIDE7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5yb3V0ZVRvTW9vZChNT09EU1tpZHhdLmlkKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMudHJhbnNtaXRDdXJyZW50KCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdLZXlSJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIHRoaXMudHJpZ2dlclJlY2VzcygpO1xuICAgICAgfSBlbHNlIGlmIChldi5jb2RlID09PSAnS2V5RScgfHwgZXYuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVEaXNwYXRjaD8uY2FyZC5yZXBhaXIgJiYgIXRoaXMuYWN0aXZlRGlzcGF0Y2gucmVwYWlyZWQpIHtcbiAgICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMub3BlblJlcGFpcigpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICB0aGlzLnRvZ2dsZU11dGUoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0Qm9hcmQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBBc3BlY3QtZmlsbCBtYWhvZ2FueSBkZXNrIGJhY2tncm91bmRcbiAgICBjb25zdCBiZ1RleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCdkZXNrX2JnJykuZ2V0U291cmNlSW1hZ2UoKSBhcyBIVE1MSW1hZ2VFbGVtZW50O1xuICAgIGNvbnN0IGJnVyA9IGJnVGV4Py53aWR0aCB8fCAyMDQ4O1xuICAgIGNvbnN0IGJnSCA9IGJnVGV4Py5oZWlnaHQgfHwgMTAyNDtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gYmdXLCBoZWlnaHQgLyBiZ0gpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKHNjYWxlKTtcblxuICAgIC8vIFJlc2VydmUgdG9wIEhVRCBiYXIgYW5kIGxlZnQgcGFyY2htZW50IGNhcmQgem9uZSBzbyBub3RoaW5nIG92ZXJsYXBzXG4gICAgY29uc3QgY29tcGFjdCA9IHdpZHRoIDwgOTIwIHx8IGhlaWdodCA8IDUwMDtcbiAgICBjb25zdCB0b3BTYWZlID0gY29tcGFjdCA/IDY0IDogODQ7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGNvbXBhY3QgPyAxNCA6IDI0O1xuICAgIGNvbnN0IHJpZ2h0U2FmZSA9IGNvbXBhY3QgPyAxNCA6IDI4O1xuICAgIGNvbnN0IGxlZnRSZXNlcnZlID0gTWF0aC5taW4oXG4gICAgICBNYXRoLm1heCh3aWR0aCAqIChjb21wYWN0ID8gMC4zNyA6IDAuMzkpLCBjb21wYWN0ID8gMjkwIDogMzUwKSxcbiAgICAgIDQ3MCxcbiAgICApO1xuXG4gICAgY29uc3QgYm9hcmRYID0gbGVmdFJlc2VydmUgKyAoY29tcGFjdCA/IDEwIDogMjApO1xuICAgIGNvbnN0IGJvYXJkWSA9IHRvcFNhZmUgKyAoY29tcGFjdCA/IDYgOiAxMik7XG4gICAgY29uc3QgYm9hcmRXID0gTWF0aC5tYXgoMjYwLCB3aWR0aCAtIGJvYXJkWCAtIHJpZ2h0U2FmZSk7XG4gICAgY29uc3QgYm9hcmRIID0gTWF0aC5tYXgoMjYwLCBoZWlnaHQgLSBib2FyZFkgLSBib3R0b21TYWZlKTtcblxuICAgIC8vIERyYXcgcmVjZXNzZWQgYnJhc3Mgc3dpdGNoYm9hcmQgcGxhdGVcbiAgICB0aGlzLmJvYXJkR3JhcGhpY3MuY2xlYXIoKTtcbiAgICB0aGlzLmJvYXJkR3JhcGhpY3MuZmlsbFN0eWxlKDB4MGMxNjE0LCAwLjcyKTtcbiAgICB0aGlzLmJvYXJkR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KGJvYXJkWCwgYm9hcmRZLCBib2FyZFcsIGJvYXJkSCwgMTQpO1xuICAgIHRoaXMuYm9hcmRHcmFwaGljcy5saW5lU3R5bGUoMi41LCAweGM3OWM0YywgMC43OCk7XG4gICAgdGhpcy5ib2FyZEdyYXBoaWNzLnN0cm9rZVJvdW5kZWRSZWN0KGJvYXJkWCwgYm9hcmRZLCBib2FyZFcsIGJvYXJkSCwgMTQpO1xuICAgIHRoaXMuYm9hcmRHcmFwaGljcy5saW5lU3R5bGUoMSwgMHhmMmQ5OWIsIDAuMjgpO1xuICAgIHRoaXMuYm9hcmRHcmFwaGljcy5zdHJva2VSb3VuZGVkUmVjdChcbiAgICAgIGJvYXJkWCArIDUsXG4gICAgICBib2FyZFkgKyA1LFxuICAgICAgYm9hcmRXIC0gMTAsXG4gICAgICBib2FyZEggLSAxMCxcbiAgICAgIDEwLFxuICAgICk7XG5cbiAgICAvLyBDb3JuZXIgYnJhc3Mgcml2ZXRzXG4gICAgY29uc3Qgcml2ZXRzID0gW1xuICAgICAgW2JvYXJkWCArIDE0LCBib2FyZFkgKyAxNF0sXG4gICAgICBbYm9hcmRYICsgYm9hcmRXIC0gMTQsIGJvYXJkWSArIDE0XSxcbiAgICAgIFtib2FyZFggKyAxNCwgYm9hcmRZICsgYm9hcmRIIC0gMTRdLFxuICAgICAgW2JvYXJkWCArIGJvYXJkVyAtIDE0LCBib2FyZFkgKyBib2FyZEggLSAxNF0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IFtyeCwgcnldIG9mIHJpdmV0cykge1xuICAgICAgdGhpcy5ib2FyZEdyYXBoaWNzLmZpbGxTdHlsZSgweGQ0YTk1NywgMC44NSk7XG4gICAgICB0aGlzLmJvYXJkR3JhcGhpY3MuZmlsbENpcmNsZShyeCwgcnksIDQpO1xuICAgICAgdGhpcy5ib2FyZEdyYXBoaWNzLmZpbGxTdHlsZSgweDRhMzUxNSwgMC44KTtcbiAgICAgIHRoaXMuYm9hcmRHcmFwaGljcy5maWxsQ2lyY2xlKHJ4ICsgMSwgcnkgKyAxLCAxLjUpO1xuICAgIH1cblxuICAgIHRoaXMuYm9hcmRUaXRsZVRleHRcbiAgICAgIC5zZXRQb3NpdGlvbihib2FyZFggKyBib2FyZFcgKiAwLjUsIGJvYXJkWSArIChjb21wYWN0ID8gMTYgOiAyMCkpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4Jyk7XG5cbiAgICAvLyBDb21wdXRlIG5vZGUgY29vcmRpbmF0ZXMgaW5zaWRlIHRoZSBzd2l0Y2hib2FyZFxuICAgIGNvbnN0IGlubmVyVG9wID0gYm9hcmRZICsgKGNvbXBhY3QgPyAzMCA6IDM4KTtcbiAgICBjb25zdCBpbm5lckJvdHRvbSA9IGJvYXJkWSArIGJvYXJkSCAtIChjb21wYWN0ID8gMTQgOiAyMCk7XG4gICAgY29uc3QgaW5uZXJIID0gaW5uZXJCb3R0b20gLSBpbm5lclRvcDtcblxuICAgIGNvbnN0IGNoYW5uZWxXID0gTWF0aC5taW4oY29tcGFjdCA/IDE3NiA6IDIxMCwgYm9hcmRXICogMC40MSk7XG4gICAgY29uc3QgY2hhbm5lbEggPSBNYXRoLm1pbihjb21wYWN0ID8gNDggOiA2NiwgKGlubmVySCAtIDI4KSAvIDUpO1xuICAgIGNvbnN0IGNoQ2VudGVyWCA9IGJvYXJkWCArIGJvYXJkVyAtIGNoYW5uZWxXIC8gMiAtIChjb21wYWN0ID8gMTAgOiAxOCk7XG4gICAgY29uc3QgY2hQb3J0WCA9IGNoQ2VudGVyWCAtIGNoYW5uZWxXIC8gMjtcblxuICAgIGNvbnN0IHJvd1kgPSAoaTogbnVtYmVyKSA9PlxuICAgICAgaW5uZXJUb3AgKyBjaGFubmVsSCAvIDIgKyBpICogKChpbm5lckggLSBjaGFubmVsSCkgLyA0KTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTsgaSsrKSB7XG4gICAgICB0aGlzLm5vZGVzW2BjaF8ke2l9YF0gPSB7IHg6IGNoUG9ydFgsIHk6IHJvd1koaSkgfTtcbiAgICB9XG5cbiAgICBjb25zdCBpbnRha2VYID0gYm9hcmRYICsgKGNvbXBhY3QgPyAyMiA6IDM0KTtcbiAgICBjb25zdCBqMFggPSBib2FyZFggKyAoY2hQb3J0WCAtIGJvYXJkWCkgKiAwLjI2O1xuICAgIGNvbnN0IGoxWCA9IGJvYXJkWCArIChjaFBvcnRYIC0gYm9hcmRYKSAqIDAuNTY7XG4gICAgY29uc3QgajJYID0gYm9hcmRYICsgKGNoUG9ydFggLSBib2FyZFgpICogMC44O1xuICAgIGNvbnN0IGozWCA9IGJvYXJkWCArIChjaFBvcnRYIC0gYm9hcmRYKSAqIDAuNjQ7XG5cbiAgICB0aGlzLm5vZGVzWydpbnRha2UnXSA9IHsgeDogaW50YWtlWCwgeTogcm93WSgyKSB9O1xuICAgIHRoaXMubm9kZXNbJ2owJ10gPSB7IHg6IGowWCwgeTogcm93WSgyKSB9O1xuICAgIHRoaXMubm9kZXNbJ2oxJ10gPSB7IHg6IGoxWCwgeTogKHJvd1koMCkgKyByb3dZKDEuNSkpIC8gMiB9O1xuICAgIHRoaXMubm9kZXNbJ2oyJ10gPSB7IHg6IGoyWCwgeTogKHJvd1koMSkgKyByb3dZKDIpKSAvIDIgfTtcbiAgICB0aGlzLm5vZGVzWydqMyddID0geyB4OiBqM1gsIHk6IChyb3dZKDMpICsgcm93WSg0KSkgLyAyIH07XG5cbiAgICB0aGlzLmludGFrZUxhYmVsVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKGludGFrZVggKyA2LCByb3dZKDIpICsgKGNvbXBhY3QgPyAyMiA6IDI4KSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzlweCcgOiAnMTFweCcpO1xuXG4gICAgLy8gUG9zaXRpb24gYnJhc3MgdmFsdmVzIGFuZCBjb21wdXRlIHBvaW50ZXIgYW5nbGVzIHRvd2FyZCB0aGVpciB1cHBlci9sb3dlciB0YXJnZXRzXG4gICAgY29uc3QgdmFsdmVEaXNwbGF5UHggPSBNYXRoLm1pbihjb21wYWN0ID8gNDYgOiA2MiwgY2hhbm5lbEggKiAwLjk1KTtcbiAgICBjb25zdCB2YWx2ZVNjYWxlID0gdmFsdmVEaXNwbGF5UHggLyAyNTY7XG5cbiAgICBjb25zdCB2YWx2ZVRhcmdldHM6IFJlY29yZDwnajAnIHwgJ2oxJyB8ICdqMicgfCAnajMnLCBbc3RyaW5nLCBzdHJpbmddPiA9IHtcbiAgICAgIGowOiBbJ2oxJywgJ2ozJ10sXG4gICAgICBqMTogWydjaF8wJywgJ2oyJ10sXG4gICAgICBqMjogWydjaF8xJywgJ2NoXzInXSxcbiAgICAgIGozOiBbJ2NoXzMnLCAnY2hfNCddLFxuICAgIH07XG5cbiAgICBmb3IgKGNvbnN0IHZ3IG9mIHRoaXMudmFsdmVXaWRnZXRzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5ub2Rlc1t2dy5pZF07XG4gICAgICBjb25zdCBbdXBJZCwgZG93bklkXSA9IHZhbHZlVGFyZ2V0c1t2dy5pZF07XG4gICAgICBjb25zdCBwVXAgPSB0aGlzLm5vZGVzW3VwSWRdO1xuICAgICAgY29uc3QgcERvd24gPSB0aGlzLm5vZGVzW2Rvd25JZF07XG5cbiAgICAgIHZ3LnVwQW5nbGUgPSBQaGFzZXIuTWF0aC5SYWRUb0RlZyhcbiAgICAgICAgUGhhc2VyLk1hdGguQW5nbGUuQmV0d2VlbihwLngsIHAueSwgcFVwLngsIHBVcC55KSxcbiAgICAgICk7XG4gICAgICB2dy5kb3duQW5nbGUgPSBQaGFzZXIuTWF0aC5SYWRUb0RlZyhcbiAgICAgICAgUGhhc2VyLk1hdGguQW5nbGUuQmV0d2VlbihwLngsIHAueSwgcERvd24ueCwgcERvd24ueSksXG4gICAgICApO1xuXG4gICAgICB2dy5zcHJpdGUuc2V0UG9zaXRpb24ocC54LCBwLnkpLnNldFNjYWxlKHZhbHZlU2NhbGUpO1xuICAgICAgdncucmluZy5zZXRQb3NpdGlvbihwLngsIHAueSkuc2V0UmFkaXVzKHZhbHZlRGlzcGxheVB4ICogMC41Mik7XG4gICAgICB2dy5oaXRab25lXG4gICAgICAgIC5zZXRQb3NpdGlvbihwLngsIHAueSlcbiAgICAgICAgLnNldFNpemUoTWF0aC5tYXgoNTIsIHZhbHZlRGlzcGxheVB4ICogMS4xNSksIE1hdGgubWF4KDUyLCB2YWx2ZURpc3BsYXlQeCAqIDEuMTUpKTtcblxuICAgICAgY29uc3QgdGFyZ2V0QW5nbGUgPVxuICAgICAgICB0aGlzLnZhbHZlc1t2dy5pZF0gPT09IDAgPyB2dy51cEFuZ2xlIDogdncuZG93bkFuZ2xlO1xuICAgICAgdncuc3ByaXRlLnNldEFuZ2xlKHRhcmdldEFuZ2xlKTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiA1IE1vb2QgQ2hhbm5lbCBiYWRnZXNcbiAgICB0aGlzLmNoYW5uZWxXaWRnZXRzLmZvckVhY2goKGN3LCBpKSA9PiB7XG4gICAgICBjb25zdCBjeSA9IHJvd1koaSk7XG4gICAgICBjdy53aWR0aCA9IGNoYW5uZWxXO1xuICAgICAgY3cuaGVpZ2h0ID0gY2hhbm5lbEg7XG4gICAgICBjdy5jb250YWluZXIuc2V0UG9zaXRpb24oY2hDZW50ZXJYLCBjeSk7XG4gICAgICBjdy5qZXdlbC5zZXRQb3NpdGlvbigtY2hhbm5lbFcgLyAyICsgMTYsIDApLnNldFJhZGl1cyhjb21wYWN0ID8gNi41IDogOC41KTtcbiAgICAgIGN3LmxhYmVsVGV4dFxuICAgICAgICAuc2V0UG9zaXRpb24oLWNoYW5uZWxXIC8gMiArIDI4LCBjb21wYWN0ID8gLTcgOiAtOSlcbiAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTFweCcgOiAnMTVweCcpO1xuICAgICAgY3cuaGludFRleHRcbiAgICAgICAgLnNldFBvc2l0aW9uKC1jaGFubmVsVyAvIDIgKyAyOCwgY29tcGFjdCA/IDkgOiAxMSlcbiAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnOS41cHgnIDogJzEycHgnKTtcbiAgICAgIGN3LmtleUJhZGdlXG4gICAgICAgIC5zZXRQb3NpdGlvbihjaGFubmVsVyAvIDIgLSAxNiwgMClcbiAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTFweCcgOiAnMTJweCcpO1xuICAgICAgY3cuaGl0Wm9uZS5zZXRTaXplKGNoYW5uZWxXLCBNYXRoLm1heCg0NiwgY2hhbm5lbEgpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3RhbXBPdmVybGF5U3ByaXRlLnNldFBvc2l0aW9uKFxuICAgICAgbGVmdFJlc2VydmUgKiAwLjUyLFxuICAgICAgYm9hcmRZICsgYm9hcmRIICogMC40OCxcbiAgICApO1xuICAgIHRoaXMucmVjZXNzQXVyYVNwcml0ZS5zZXRQb3NpdGlvbih3aWR0aCAqIDAuNSwgaGVpZ2h0ICogMC41KTtcblxuICAgIHRoaXMucmVkcmF3Q2hhbm5lbHMoKTtcbiAgICB0aGlzLnJlZHJhd1BpcGVzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd0NoYW5uZWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGVjdGVkID0gcmVzb2x2ZUNvbm5lY3RlZE1vb2QodGhpcy52YWx2ZXMpO1xuICAgIGZvciAoY29uc3QgY3cgb2YgdGhpcy5jaGFubmVsV2lkZ2V0cykge1xuICAgICAgY29uc3QgbWV0YSA9IE1PT0RfQllfSURbY3cubW9vZF07XG4gICAgICBjb25zdCBhY3RpdmUgPSBjdy5tb29kID09PSBzZWxlY3RlZDtcbiAgICAgIGNvbnN0IHcgPSBjdy53aWR0aDtcbiAgICAgIGNvbnN0IGggPSBjdy5oZWlnaHQ7XG5cbiAgICAgIGN3LmJnLmNsZWFyKCk7XG4gICAgICBjdy5iZy5maWxsU3R5bGUoYWN0aXZlID8gbWV0YS5jb2xvckludCA6IDB4MTYyMTFmLCBhY3RpdmUgPyAwLjk0IDogMC44Nik7XG4gICAgICBjdy5iZy5maWxsUm91bmRlZFJlY3QoLXcgLyAyLCAtaCAvIDIsIHcsIGgsIDgpO1xuICAgICAgY3cuYmcubGluZVN0eWxlKFxuICAgICAgICBhY3RpdmUgPyAyLjUgOiAxLjUsXG4gICAgICAgIGFjdGl2ZSA/IG1ldGEuZ2xvd0ludCA6IDB4OWI3ZTQ5LFxuICAgICAgICBhY3RpdmUgPyAxIDogMC42NSxcbiAgICAgICk7XG4gICAgICBjdy5iZy5zdHJva2VSb3VuZGVkUmVjdCgtdyAvIDIsIC1oIC8gMiwgdywgaCwgOCk7XG5cbiAgICAgIC8vIEtleSBiYWRnZSBwaWxsXG4gICAgICBjdy5iZy5maWxsU3R5bGUoMHgwYjEyMTAsIDAuNjUpO1xuICAgICAgY3cuYmcuZmlsbFJvdW5kZWRSZWN0KHcgLyAyIC0gMjYsIC0xMSwgMjAsIDIyLCA0KTtcbiAgICAgIGN3LmJnLmxpbmVTdHlsZSgxLCBtZXRhLmdsb3dJbnQsIGFjdGl2ZSA/IDAuOSA6IDAuNDUpO1xuICAgICAgY3cuYmcuc3Ryb2tlUm91bmRlZFJlY3QodyAvIDIgLSAyNiwgLTExLCAyMCwgMjIsIDQpO1xuXG4gICAgICBjdy5qZXdlbC5zZXRGaWxsU3R5bGUobWV0YS5nbG93SW50LCBhY3RpdmUgPyAxIDogMC41NSk7XG4gICAgICBjdy5qZXdlbC5zZXRTY2FsZShhY3RpdmUgPyAxLjE1IDogMC45NSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBnZXRFZGdlUG9seWxpbmUoZnJvbUlkOiBzdHJpbmcsIHRvSWQ6IHN0cmluZyk6IFBvaW50W10ge1xuICAgIGNvbnN0IGEgPSB0aGlzLm5vZGVzW2Zyb21JZF07XG4gICAgY29uc3QgYiA9IHRoaXMubm9kZXNbdG9JZF07XG4gICAgaWYgKCFhIHx8ICFiKSByZXR1cm4gW107XG4gICAgY29uc3QgbWlkWCA9IGEueCArIChiLnggLSBhLngpICogMC40ODtcbiAgICByZXR1cm4gW2EsIHsgeDogbWlkWCwgeTogYS55IH0sIHsgeDogbWlkWCwgeTogYi55IH0sIGJdO1xuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdQaXBlcygpOiB2b2lkIHtcbiAgICB0aGlzLnBpcGVHcmFwaGljcy5jbGVhcigpO1xuICAgIGNvbnN0IGVkZ2VzOiBBcnJheTxbc3RyaW5nLCBzdHJpbmddPiA9IFtcbiAgICAgIFsnaW50YWtlJywgJ2owJ10sXG4gICAgICBbJ2owJywgJ2oxJ10sXG4gICAgICBbJ2owJywgJ2ozJ10sXG4gICAgICBbJ2oxJywgJ2NoXzAnXSxcbiAgICAgIFsnajEnLCAnajInXSxcbiAgICAgIFsnajInLCAnY2hfMSddLFxuICAgICAgWydqMicsICdjaF8yJ10sXG4gICAgICBbJ2ozJywgJ2NoXzMnXSxcbiAgICAgIFsnajMnLCAnY2hfNCddLFxuICAgIF07XG5cbiAgICBjb25zdCBhY3RpdmVQYXRoID0gZ2V0QWN0aXZlTm9kZVBhdGgodGhpcy52YWx2ZXMpO1xuICAgIGNvbnN0IGFjdGl2ZUVkZ2VTZXQgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGFjdGl2ZVBhdGgubGVuZ3RoIC0gMTsgaSsrKSB7XG4gICAgICBhY3RpdmVFZGdlU2V0LmFkZChgJHthY3RpdmVQYXRoW2ldfS0+JHthY3RpdmVQYXRoW2kgKyAxXX1gKTtcbiAgICB9XG5cbiAgICBjb25zdCBzZWxlY3RlZE1vb2QgPSByZXNvbHZlQ29ubmVjdGVkTW9vZCh0aGlzLnZhbHZlcyk7XG4gICAgY29uc3QgbW9vZENvbG9yID0gTU9PRF9CWV9JRFtzZWxlY3RlZE1vb2RdLmdsb3dJbnQ7XG4gICAgY29uc3QgaGFzRmF1bHQgPSBCb29sZWFuKFxuICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgICB0aGlzLmFjdGl2ZURpc3BhdGNoPy5jYXJkLnJlcGFpciAmJlxuICAgICAgICAhdGhpcy5hY3RpdmVEaXNwYXRjaC5yZXBhaXJlZCxcbiAgICApO1xuXG4gICAgLy8gRHJhdyBpbmFjdGl2ZSBwaXBlcyBmaXJzdCwgdGhlbiBhY3RpdmUgcGF0aCBvbiB0b3BcbiAgICBmb3IgKGNvbnN0IFt1LCB2XSBvZiBlZGdlcykge1xuICAgICAgY29uc3QgcHRzID0gdGhpcy5nZXRFZGdlUG9seWxpbmUodSwgdik7XG4gICAgICBpZiAocHRzLmxlbmd0aCA8IDIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgaXNBY3RpdmUgPSBhY3RpdmVFZGdlU2V0LmhhcyhgJHt1fS0+JHt2fWApO1xuXG4gICAgICAvLyBPdXRlciBicnVzaGVkIGJyYXNzIHBpcGUgY2FzaW5nXG4gICAgICB0aGlzLnN0cm9rZVBvbHlsaW5lKFxuICAgICAgICB0aGlzLnBpcGVHcmFwaGljcyxcbiAgICAgICAgcHRzLFxuICAgICAgICBpc0FjdGl2ZSA/IDExIDogOSxcbiAgICAgICAgaXNBY3RpdmUgPyAweDljNzYzNCA6IDB4NTI0MDIzLFxuICAgICAgICAwLjk1LFxuICAgICAgKTtcbiAgICAgIC8vIElubmVyIGdsYXNzIHR1YmUgY29yZVxuICAgICAgdGhpcy5zdHJva2VQb2x5bGluZShcbiAgICAgICAgdGhpcy5waXBlR3JhcGhpY3MsXG4gICAgICAgIHB0cyxcbiAgICAgICAgaXNBY3RpdmUgPyA1LjUgOiA0LFxuICAgICAgICBpc0FjdGl2ZSA/IChoYXNGYXVsdCAmJiB1ID09PSAnaW50YWtlJyA/IDB4ZmY3YjQ3IDogbW9vZENvbG9yKSA6IDB4MWIyNjI0LFxuICAgICAgICBpc0FjdGl2ZSA/IDAuOTIgOiAwLjg1LFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBJbnRha2UgYnJhc3Mgc29ja2V0IGNhcFxuICAgIGNvbnN0IGludGFrZSA9IHRoaXMubm9kZXNbJ2ludGFrZSddO1xuICAgIGlmIChpbnRha2UpIHtcbiAgICAgIHRoaXMucGlwZUdyYXBoaWNzLmZpbGxTdHlsZSgweGM5OWM0YSwgMSk7XG4gICAgICB0aGlzLnBpcGVHcmFwaGljcy5maWxsQ2lyY2xlKGludGFrZS54LCBpbnRha2UueSwgMTMpO1xuICAgICAgdGhpcy5waXBlR3JhcGhpY3MuZmlsbFN0eWxlKGhhc0ZhdWx0ID8gMHhmZjVhMzYgOiBtb29kQ29sb3IsIDEpO1xuICAgICAgdGhpcy5waXBlR3JhcGhpY3MuZmlsbENpcmNsZShpbnRha2UueCwgaW50YWtlLnksIDcpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Ryb2tlUG9seWxpbmUoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHB0czogUG9pbnRbXSxcbiAgICB3aWR0aDogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlcixcbiAgKTogdm9pZCB7XG4gICAgZy5saW5lU3R5bGUod2lkdGgsIGNvbG9yLCBhbHBoYSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgcHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBnLmxpbmVUbyhwdHNbaV0ueCwgcHRzW2ldLnkpO1xuICAgIH1cbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RnVsbEFjdGl2ZVBvbHlsaW5lKCk6IFBvaW50W10ge1xuICAgIGNvbnN0IG5vZGVJZHMgPSBnZXRBY3RpdmVOb2RlUGF0aCh0aGlzLnZhbHZlcyk7XG4gICAgY29uc3QgYWxsOiBQb2ludFtdID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBub2RlSWRzLmxlbmd0aCAtIDE7IGkrKykge1xuICAgICAgY29uc3Qgc2VnID0gdGhpcy5nZXRFZGdlUG9seWxpbmUobm9kZUlkc1tpXSwgbm9kZUlkc1tpICsgMV0pO1xuICAgICAgZm9yIChsZXQgaiA9IGkgPT09IDAgPyAwIDogMTsgaiA8IHNlZy5sZW5ndGg7IGorKykge1xuICAgICAgICBhbGwucHVzaChzZWdbal0pO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gYWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBzYW1wbGVQb2x5bGluZShwdHM6IFBvaW50W10sIHQ6IG51bWJlcik6IFBvaW50IHtcbiAgICBpZiAocHRzLmxlbmd0aCA9PT0gMCkgcmV0dXJuIHsgeDogMCwgeTogMCB9O1xuICAgIGlmIChwdHMubGVuZ3RoID09PSAxKSByZXR1cm4gcHRzWzBdO1xuICAgIGxldCB0b3RhbCA9IDA7XG4gICAgY29uc3QgbGVuczogbnVtYmVyW10gPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHB0cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IGQgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKFxuICAgICAgICBwdHNbaV0ueCxcbiAgICAgICAgcHRzW2ldLnksXG4gICAgICAgIHB0c1tpICsgMV0ueCxcbiAgICAgICAgcHRzW2kgKyAxXS55LFxuICAgICAgKTtcbiAgICAgIGxlbnMucHVzaChkKTtcbiAgICAgIHRvdGFsICs9IGQ7XG4gICAgfVxuICAgIGxldCBkaXN0ID0gUGhhc2VyLk1hdGguQ2xhbXAodCwgMCwgMSkgKiB0b3RhbDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGxlbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChkaXN0IDw9IGxlbnNbaV0gfHwgaSA9PT0gbGVucy5sZW5ndGggLSAxKSB7XG4gICAgICAgIGNvbnN0IHJhdGlvID0gbGVuc1tpXSA+IDAgPyBkaXN0IC8gbGVuc1tpXSA6IDA7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgeDogUGhhc2VyLk1hdGguTGluZWFyKHB0c1tpXS54LCBwdHNbaSArIDFdLngsIHJhdGlvKSxcbiAgICAgICAgICB5OiBQaGFzZXIuTWF0aC5MaW5lYXIocHRzW2ldLnksIHB0c1tpICsgMV0ueSwgcmF0aW8pLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgZGlzdCAtPSBsZW5zW2ldO1xuICAgIH1cbiAgICByZXR1cm4gcHRzW3B0cy5sZW5ndGggLSAxXTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09XG4gIC8vIEdBTUVQTEFZIEFDVElPTlNcbiAgLy8gPT09PT09PT09PT09PT09PT09PT1cblxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuZGVjay5yZXNldCgpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3VzcGljaW9uID0gMDtcbiAgICB0aGlzLnNoaWZ0ID0gMTtcbiAgICB0aGlzLmNsZWFyZWQgPSAwO1xuICAgIHRoaXMuYXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhbXBzID0gMDtcbiAgICB0aGlzLnJlY2Vzc0NoYXJnZSA9IDEwMDtcbiAgICB0aGlzLnJlY2Vzc1RpbWVMZWZ0ID0gMDtcbiAgICB0aGlzLnJvdXRpbmdMb2NrID0gZmFsc2U7XG4gICAgdGhpcy5wYWNrZXRzID0gW107XG4gICAgdGhpcy5mZWVkYmFjayA9IHtcbiAgICAgIGtpbmQ6ICdpbmZvJyxcbiAgICAgIHRpdGxlOiAnQlJJRUZJTkcgT1BFTkVEJyxcbiAgICAgIGRldGFpbDogJ1JvdXRlIGVhY2ggZGlzcGF0Y2ggdG8gaXRzIG1hdGNoaW5nIHZlcmIgbW9vZCBjaGFubmVsLicsXG4gICAgICB0aW1lc3RhbXA6IERhdGUubm93KCksXG4gICAgfTtcblxuICAgIHRoaXMudmFsdmVzID0geyBqMDogMCwgajE6IDAsIGoyOiAwLCBqMzogMCB9O1xuICAgIHRoaXMuYW5pbWF0ZVZhbHZlc1RvQ3VycmVudCgpO1xuICAgIHRoaXMuZGVhbE5leHREaXNwYXRjaCgpO1xuICAgIHRoaXMucmVkcmF3Q2hhbm5lbHMoKTtcbiAgICB0aGlzLnJlZHJhd1BpcGVzKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICByZXN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkZWFsTmV4dERpc3BhdGNoKCk6IHZvaWQge1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmRlY2submV4dCh0aGlzLnNoaWZ0KTtcbiAgICB0aGlzLmFjdGl2ZURpc3BhdGNoID0ge1xuICAgICAgY2FyZCxcbiAgICAgIHJlcGFpcmVkOiAhY2FyZC5yZXBhaXIsXG4gICAgICByZXBhaXJPcGVuOiBmYWxzZSxcbiAgICAgIHJlc29sdmVkRmF1bHRUZXh0OiBudWxsLFxuICAgIH07XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdwYXBlcl9zbGlkZScsIDAuNzIpO1xuICAgIHRoaXMuaHVkLnB1bHNlQ2FyZERlYWwoKTtcbiAgICB0aGlzLnJlZHJhd1BpcGVzKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICB0b2dnbGVWYWx2ZSh2YWx2ZUluZGV4OiAwIHwgMSB8IDIgfCAzKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBrZXlzOiBBcnJheTwnajAnIHwgJ2oxJyB8ICdqMicgfCAnajMnPiA9IFsnajAnLCAnajEnLCAnajInLCAnajMnXTtcbiAgICBjb25zdCBrZXkgPSBrZXlzW3ZhbHZlSW5kZXhdO1xuICAgIHRoaXMudmFsdmVzW2tleV0gPSB0aGlzLnZhbHZlc1trZXldID09PSAwID8gMSA6IDA7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdicmFzc19jbGljaycsIDAuOCk7XG4gICAgdGhpcy5hbmltYXRlVmFsdmVzVG9DdXJyZW50KCk7XG4gICAgdGhpcy5yZWRyYXdDaGFubmVscygpO1xuICAgIHRoaXMucmVkcmF3UGlwZXMoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHJvdXRlVG9Nb29kKG1vb2Q6IFZlcmJNb29kKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5yb3V0aW5nTG9jaykgcmV0dXJuO1xuICAgIHRoaXMudmFsdmVzID0gYWxpZ25WYWx2ZXNUb01vb2QodGhpcy52YWx2ZXMsIG1vb2QpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYnJhc3NfY2xpY2snLCAwLjcyKTtcbiAgICB0aGlzLmFuaW1hdGVWYWx2ZXNUb0N1cnJlbnQoKTtcbiAgICB0aGlzLnJlZHJhd0NoYW5uZWxzKCk7XG4gICAgdGhpcy5yZWRyYXdQaXBlcygpO1xuICAgIHRoaXMudHJhbnNtaXRDdXJyZW50KCk7XG4gIH1cblxuICBvcGVuUmVwYWlyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmFjdGl2ZURpc3BhdGNoKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmFjdGl2ZURpc3BhdGNoLmNhcmQucmVwYWlyIHx8IHRoaXMuYWN0aXZlRGlzcGF0Y2gucmVwYWlyZWQpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZURpc3BhdGNoLnJlcGFpck9wZW4gPSAhdGhpcy5hY3RpdmVEaXNwYXRjaC5yZXBhaXJPcGVuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnYnJhc3NfY2xpY2snLCAwLjU1KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIGFwcGx5UmVwYWlyKG9wdGlvbkluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5hY3RpdmVEaXNwYXRjaCkgcmV0dXJuO1xuICAgIGNvbnN0IHJlcCA9IHRoaXMuYWN0aXZlRGlzcGF0Y2guY2FyZC5yZXBhaXI7XG4gICAgaWYgKCFyZXAgfHwgdGhpcy5hY3RpdmVEaXNwYXRjaC5yZXBhaXJlZCkgcmV0dXJuO1xuXG4gICAgaWYgKG9wdGlvbkluZGV4ID09PSByZXAuY29ycmVjdEluZGV4KSB7XG4gICAgICB0aGlzLmFjdGl2ZURpc3BhdGNoLnJlcGFpcmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYWN0aXZlRGlzcGF0Y2gucmVwYWlyT3BlbiA9IGZhbHNlO1xuICAgICAgdGhpcy5hY3RpdmVEaXNwYXRjaC5yZXNvbHZlZEZhdWx0VGV4dCA9IHJlcC5vcHRpb25zW29wdGlvbkluZGV4XTtcbiAgICAgIHRoaXMuc2NvcmUgKz0gNTA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JlcGFpcl9zbmFwJywgMC44Mik7XG4gICAgICB0aGlzLmZlZWRiYWNrID0ge1xuICAgICAgICBraW5kOiAnc3VjY2VzcycsXG4gICAgICAgIHRpdGxlOiAnTU9PRCBTSElGVCBSRVBBSVJFRCAoKzUwKScsXG4gICAgICAgIGRldGFpbDogcmVwLnJlcGFpckhpbnQsXG4gICAgICAgIHRpbWVzdGFtcDogRGF0ZS5ub3coKSxcbiAgICAgIH07XG4gICAgICBjb25zdCBpbnRha2UgPSB0aGlzLm5vZGVzWydpbnRha2UnXTtcbiAgICAgIGlmIChpbnRha2UpIHRoaXMuc3Bhd25TcGFya3MoaW50YWtlLngsIGludGFrZS55LCAweDRjZTBhOCwgMTIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1c3BpY2lvbiA9IE1hdGgubWluKDEwMCwgdGhpcy5zdXNwaWNpb24gKyA4KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbWlzcm91dGVfYnV6eicsIDAuNyk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNDAsIDAuMDA0KTtcbiAgICAgIHRoaXMuZmVlZGJhY2sgPSB7XG4gICAgICAgIGtpbmQ6ICdlcnJvcicsXG4gICAgICAgIHRpdGxlOiAnUkVQQUlSIE1JU01BVENIICgrOCUgU1VTUElDSU9OKScsXG4gICAgICAgIGRldGFpbDogcmVwLnJlcGFpckhpbnQsXG4gICAgICAgIHRpbWVzdGFtcDogRGF0ZS5ub3coKSxcbiAgICAgIH07XG4gICAgICB0aGlzLmNoZWNrR2FtZU92ZXIoKTtcbiAgICB9XG4gICAgdGhpcy5yZWRyYXdQaXBlcygpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgdHJhbnNtaXRDdXJyZW50KCk6IHZvaWQge1xuICAgIGlmIChcbiAgICAgIHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHxcbiAgICAgIHRoaXMucGF1c2VkIHx8XG4gICAgICB0aGlzLnJvdXRpbmdMb2NrIHx8XG4gICAgICAhdGhpcy5hY3RpdmVEaXNwYXRjaFxuICAgICkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuYWN0aXZlRGlzcGF0Y2g7XG4gICAgY29uc3QgY2hvc2VuTW9vZCA9IHJlc29sdmVDb25uZWN0ZWRNb29kKHRoaXMudmFsdmVzKTtcblxuICAgIC8vIENoZWNrIGlmIGNhcmQgc3RpbGwgaGFzIGFuIHVucmVwYWlyZWQgYnJva2VuIG1vb2Qgc2hpZnRcbiAgICBpZiAoYWN0aXZlLmNhcmQucmVwYWlyICYmICFhY3RpdmUucmVwYWlyZWQpIHtcbiAgICAgIHRoaXMuYXR0ZW1wdHMgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc3VzcGljaW9uID0gTWF0aC5taW4oMTAwLCB0aGlzLnN1c3BpY2lvbiArIDE1KTtcbiAgICAgIGFjdGl2ZS5yZXBhaXJPcGVuID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbWlzcm91dGVfYnV6eicsIDAuODIpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwNik7XG4gICAgICB0aGlzLmh1ZC5wdWxzZUNhcmRTdGFtcCgncmVqZWN0ZWQnKTtcbiAgICAgIGNvbnN0IGludGFrZSA9IHRoaXMubm9kZXNbJ2ludGFrZSddO1xuICAgICAgaWYgKGludGFrZSkgdGhpcy5zcGF3blNwYXJrcyhpbnRha2UueCwgaW50YWtlLnksIDB4ZmY1YTM2LCAxNik7XG4gICAgICB0aGlzLmZlZWRiYWNrID0ge1xuICAgICAgICBraW5kOiAnZXJyb3InLFxuICAgICAgICB0aXRsZTogJ0JST0tFTiBNT09EIFNISUZUIFVOUkVQQUlSRUQgKCsxNSUpJyxcbiAgICAgICAgZGV0YWlsOiAnUmVwYWlyIHRoZSByZWQgaGlnaGxpZ2h0ZWQgY2xhdXNlIGJlZm9yZSByb3V0aW5nIHRoaXMgZGlzcGF0Y2guJyxcbiAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpLFxuICAgICAgfTtcbiAgICAgIHRoaXMuY2hlY2tHYW1lT3ZlcigpO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gTGF1bmNoIGdsb3dpbmcgc2lnbmFsIHBhY2tldCBhbG9uZyB0aGUgYnJhc3MgcGlwZSBjaXJjdWl0XG4gICAgY29uc3QgcHRzID0gdGhpcy5nZXRGdWxsQWN0aXZlUG9seWxpbmUoKTtcbiAgICBjb25zdCBjb2xvciA9IE1PT0RfQllfSURbY2hvc2VuTW9vZF0uZ2xvd0ludDtcbiAgICB0aGlzLnJvdXRpbmdMb2NrID0gdHJ1ZTtcblxuICAgIHRoaXMucGFja2V0cy5wdXNoKHtcbiAgICAgIHBvaW50czogcHRzLFxuICAgICAgcHJvZ3Jlc3M6IDAsXG4gICAgICBzcGVlZDogMy40LCAvLyBjb21wbGV0ZXMgaW4gfjAuMjlzXG4gICAgICBjb2xvcixcbiAgICAgIG9uQXJyaXZlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucm91dGluZ0xvY2sgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZXNvbHZlVHJhbnNtaXNzaW9uKGFjdGl2ZSwgY2hvc2VuTW9vZCk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNvbHZlVHJhbnNtaXNzaW9uKFxuICAgIGFjdGl2ZTogQWN0aXZlRGlzcGF0Y2gsXG4gICAgY2hvc2VuTW9vZDogVmVyYk1vb2QsXG4gICk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdHRlbXB0cyArPSAxO1xuICAgIGNvbnN0IHRhcmdldCA9IGFjdGl2ZS5jYXJkLm1vb2Q7XG4gICAgY29uc3QgZW5kTm9kZSA9IHRoaXMubm9kZXNbYGNoXyR7TU9PRF9CWV9JRFtjaG9zZW5Nb29kXS5pbmRleH1gXTtcblxuICAgIGlmIChjaG9zZW5Nb29kID09PSB0YXJnZXQpIHtcbiAgICAgIHRoaXMuY2xlYXJlZCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuXG4gICAgICBjb25zdCByZXBhaXJCb251cyA9IGFjdGl2ZS5jYXJkLnJlcGFpciA/IDQwIDogMDtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4odGhpcy5zdHJlYWsgLSAxLCA2KSAqIDIwO1xuICAgICAgY29uc3Qgc3RhbXBCb251cyA9IHRoaXMuc3RhbXBzICogMTU7XG4gICAgICBjb25zdCBnYWluZWQgPSAxMDAgKyByZXBhaXJCb251cyArIHN0cmVha0JvbnVzICsgc3RhbXBCb251cztcbiAgICAgIHRoaXMuc2NvcmUgKz0gZ2FpbmVkO1xuXG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuYmVzdFNjb3JlKSB7XG4gICAgICAgIHRoaXMuYmVzdFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgICAgc2F2ZVN0YXRlKFNBVkVfQkVTVF9LRVksIHRoaXMuYmVzdFNjb3JlKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgICB9XG5cbiAgICAgIC8vIEVhcm4gYW4gT2ZmaWNpYWwgRW1iYXNzeSBTdGFtcCBldmVyeSAzIGNvbnNlY3V0aXZlIGNsZWFyYW5jZXMgKHVwIHRvIDUpXG4gICAgICBsZXQgZWFybmVkU3RhbXAgPSBmYWxzZTtcbiAgICAgIGlmICh0aGlzLnN0cmVhayA+IDAgJiYgdGhpcy5zdHJlYWsgJSAzID09PSAwICYmIHRoaXMuc3RhbXBzIDwgNSkge1xuICAgICAgICB0aGlzLnN0YW1wcyArPSAxO1xuICAgICAgICBlYXJuZWRTdGFtcCA9IHRydWU7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlY2hhcmdlIEVtZXJnZW5jeSBSZWNlc3MgKCsyNSUgcGVyIGNsZWFuIGNsZWFyYW5jZSlcbiAgICAgIHRoaXMucmVjZXNzQ2hhcmdlID0gTWF0aC5taW4oMTAwLCB0aGlzLnJlY2Vzc0NoYXJnZSArIDI1KTtcblxuICAgICAgLy8gU2xpZ2h0IHRlbnNpb24gcmVsaWVmIG9uIHN0cmVha3NcbiAgICAgIGlmICh0aGlzLnN0cmVhayA+PSAzKSB7XG4gICAgICAgIHRoaXMuc3VzcGljaW9uID0gTWF0aC5tYXgoMCwgdGhpcy5zdXNwaWNpb24gLSA0KTtcbiAgICAgIH1cblxuICAgICAgLy8gQWR2YW5jZSBzaGlmdCBldmVyeSA1IGNsZWFyZWQgZGlzcGF0Y2hlc1xuICAgICAgY29uc3QgbmV4dFNoaWZ0ID0gMSArIE1hdGguZmxvb3IodGhpcy5jbGVhcmVkIC8gNSk7XG4gICAgICBjb25zdCBzaGlmdFVwID0gbmV4dFNoaWZ0ID4gdGhpcy5zaGlmdDtcbiAgICAgIHRoaXMuc2hpZnQgPSBuZXh0U2hpZnQ7XG5cbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnc3RhbXBfdGh1ZCcsIDAuODUpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyb3V0ZV9jaGltZScsIDAuNzIpO1xuICAgICAgdGhpcy5wbGF5U3RhbXBTbGFtKCk7XG4gICAgICB0aGlzLmh1ZC5wdWxzZUNhcmRTdGFtcCgnY2xlYXJlZCcpO1xuXG4gICAgICBpZiAoZW5kTm9kZSkge1xuICAgICAgICB0aGlzLnNwYXduU3BhcmtzKGVuZE5vZGUueCwgZW5kTm9kZS55LCBNT09EX0JZX0lEW3RhcmdldF0uZ2xvd0ludCwgMjApO1xuICAgICAgfVxuXG4gICAgICBsZXQgdGl0bGUgPSBgQ0xFQVJFRCArJHtnYWluZWR9YDtcbiAgICAgIGlmIChlYXJuZWRTdGFtcCkgdGl0bGUgKz0gJyBcdTIwMjIgRU1CQVNTWSBTVEFNUCBFQVJORUQhJztcbiAgICAgIGVsc2UgaWYgKHNoaWZ0VXApIHRpdGxlICs9IGAgXHUyMDIyIFNISUZUICR7dGhpcy5zaGlmdH0gQkVHSU5TYDtcblxuICAgICAgdGhpcy5mZWVkYmFjayA9IHtcbiAgICAgICAga2luZDogJ3N1Y2Nlc3MnLFxuICAgICAgICB0aXRsZSxcbiAgICAgICAgZGV0YWlsOiBhY3RpdmUuY2FyZC5leHBsYW5hdGlvbixcbiAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpLFxuICAgICAgfTtcblxuICAgICAgdGhpcy5kZWFsTmV4dERpc3BhdGNoKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc3VzcGljaW9uID0gTWF0aC5taW4oMTAwLCB0aGlzLnN1c3BpY2lvbiArIDE4KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbWlzcm91dGVfYnV6eicsIDAuODUpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjAwLCAwLjAwNyk7XG4gICAgICB0aGlzLmh1ZC5wdWxzZUNhcmRTdGFtcCgncmVqZWN0ZWQnKTtcblxuICAgICAgaWYgKGVuZE5vZGUpIHtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrcyhlbmROb2RlLngsIGVuZE5vZGUueSwgMHhmZjRiNGIsIDE4KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy5mZWVkYmFjayA9IHtcbiAgICAgICAga2luZDogJ2Vycm9yJyxcbiAgICAgICAgdGl0bGU6IGBNSVNST1VURUQgVE8gJHtNT09EX0JZX0lEW2Nob3Nlbk1vb2RdLmxhYmVsfSAoKzE4JSlgLFxuICAgICAgICBkZXRhaWw6IGBFeHBlY3RlZCAke01PT0RfQllfSURbdGFyZ2V0XS5sYWJlbH06ICR7YWN0aXZlLmNhcmQuZXhwbGFuYXRpb259YCxcbiAgICAgICAgdGltZXN0YW1wOiBEYXRlLm5vdygpLFxuICAgICAgfTtcblxuICAgICAgaWYgKCF0aGlzLmNoZWNrR2FtZU92ZXIoKSkge1xuICAgICAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICB0cmlnZ2VyUmVjZXNzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgaWYgKHRoaXMucmVjZXNzQ2hhcmdlIDwgMTAwIHx8IHRoaXMucmVjZXNzVGltZUxlZnQgPiAwKSByZXR1cm47XG5cbiAgICB0aGlzLnJlY2Vzc0NoYXJnZSA9IDA7XG4gICAgdGhpcy5yZWNlc3NUaW1lTGVmdCA9IDYuMDtcbiAgICB0aGlzLnN1c3BpY2lvbiA9IE1hdGgubWF4KDAsIHRoaXMuc3VzcGljaW9uIC0gMjgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncmVjZXNzX2JlbGwnLCAwLjg1KTtcblxuICAgIHRoaXMucmVjZXNzQXVyYVNwcml0ZS5zZXRTY2FsZSgwLjUpLnNldEFscGhhKDAuOSk7XG4gICAgdGhpcy5yZWNlc3NBdXJhU3ByaXRlLnNldFN0cm9rZVN0eWxlKDUsIDB4ZmZkZjdlLCAwLjkpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLnJlY2Vzc0F1cmFTcHJpdGUsXG4gICAgICBzY2FsZTogMTYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA5MDAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrID0ge1xuICAgICAga2luZDogJ3JlY2VzcycsXG4gICAgICB0aXRsZTogJ0VNRVJHRU5DWSBSRUNFU1MgQ0FMTEVEICgtMjglIFNVU1BJQ0lPTiknLFxuICAgICAgZGV0YWlsOiAnRGlwbG9tYXRpYyB0aW1lb3V0IGFjdGl2ZSBcdTIwMTQgc3VzcGljaW9uIHBhdXNlZCBmb3IgNiBzZWNvbmRzLicsXG4gICAgICB0aW1lc3RhbXA6IERhdGUubm93KCksXG4gICAgfTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlTdGFtcFNsYW0oKTogdm9pZCB7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuc3RhbXBPdmVybGF5U3ByaXRlKTtcbiAgICB0aGlzLnN0YW1wT3ZlcmxheVNwcml0ZVxuICAgICAgLnNldEFscGhhKDAuOTUpXG4gICAgICAuc2V0U2NhbGUoMS4xNSlcbiAgICAgIC5zZXRBbmdsZShQaGFzZXIuTWF0aC5CZXR3ZWVuKC0xMiwgMTIpKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5zdGFtcE92ZXJsYXlTcHJpdGUsXG4gICAgICBzY2FsZTogMC40NCxcbiAgICAgIGR1cmF0aW9uOiAxNDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiB0aGlzLnN0YW1wT3ZlcmxheVNwcml0ZSxcbiAgICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgICBkZWxheTogMjYwLFxuICAgICAgICAgIGR1cmF0aW9uOiAzMDAsXG4gICAgICAgIH0pO1xuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZVZhbHZlc1RvQ3VycmVudCgpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHZ3IG9mIHRoaXMudmFsdmVXaWRnZXRzKSB7XG4gICAgICBjb25zdCB0YXJnZXRBbmdsZSA9XG4gICAgICAgIHRoaXMudmFsdmVzW3Z3LmlkXSA9PT0gMCA/IHZ3LnVwQW5nbGUgOiB2dy5kb3duQW5nbGU7XG4gICAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2Yodncuc3ByaXRlKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHZ3LnNwcml0ZSxcbiAgICAgICAgYW5nbGU6IHRhcmdldEFuZ2xlLFxuICAgICAgICBkdXJhdGlvbjogMTMwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya3MoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBjb2xvcjogbnVtYmVyLFxuICAgIGNvdW50OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIG1heExpZmU6IDAuNjUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0dhbWVPdmVyKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnN1c3BpY2lvbiA+PSAxMDAgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zdXNwaWNpb24gPSAxMDA7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnJvdXRpbmdMb2NrID0gZmFsc2U7XG4gICAgICB0aGlzLnBhY2tldHMgPSBbXTtcbiAgICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5iZXN0U2NvcmUpIHtcbiAgICAgICAgdGhpcy5iZXN0U2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgICBzYXZlU3RhdGUoU0FWRV9CRVNUX0tFWSwgdGhpcy5iZXN0U2NvcmUpLmNhdGNoKCgpID0+IHt9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfVxuICAgIHJldHVybiBmYWxzZTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09XG4gIC8vIFNJTVVMQVRJT04gTE9PUFxuICAvLyA9PT09PT09PT09PT09PT09PT09PVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhTXMgLyAxMDAwLCAwLjEpO1xuICAgIHRoaXMucG9sbEdhbWVwYWQoKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnB1bHNlQ2xvY2sgKz0gZHQ7XG4gICAgdGhpcy5mYXVsdENsb2NrICs9IGR0O1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICBpZiAodGhpcy5yZWNlc3NUaW1lTGVmdCA+IDApIHtcbiAgICAgICAgdGhpcy5yZWNlc3NUaW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMucmVjZXNzVGltZUxlZnQgLSBkdCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBQYXNzaXZlIHN1c3BpY2lvbiByaXNlOiBnZW50bGUgb24gU2hpZnQgMSwgZXNjYWxhdGVzIHdpdGggU2hpZnQsIHNsb3dlZCBieSBFbWJhc3N5IFN0YW1wc1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IDEuNjUgKyAodGhpcy5zaGlmdCAtIDEpICogMC41NTtcbiAgICAgICAgY29uc3Qgc3RhbXBNaXRpZ2F0aW9uID0gMSAtIHRoaXMuc3RhbXBzICogMC4xMjsgLy8gdXAgdG8gNjAlIHNsb3dlciBhdCA1IHN0YW1wc1xuICAgICAgICB0aGlzLnN1c3BpY2lvbiA9IE1hdGgubWluKFxuICAgICAgICAgIDEwMCxcbiAgICAgICAgICB0aGlzLnN1c3BpY2lvbiArIGJhc2VSYXRlICogc3RhbXBNaXRpZ2F0aW9uICogZHQsXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuY2hlY2tHYW1lT3ZlcigpO1xuICAgICAgfVxuXG4gICAgICAvLyBHZW50bGUgcGFzc2l2ZSByZWNlc3MgY2hhcmdlIHRyaWNrbGVcbiAgICAgIGlmICh0aGlzLnJlY2Vzc1RpbWVMZWZ0IDw9IDAgJiYgdGhpcy5yZWNlc3NDaGFyZ2UgPCAxMDApIHtcbiAgICAgICAgdGhpcy5yZWNlc3NDaGFyZ2UgPSBNYXRoLm1pbigxMDAsIHRoaXMucmVjZXNzQ2hhcmdlICsgZHQgKiAyLjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2Ugc2lnbmFsIHBhY2tldHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYWNrZXRzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYWNrZXRzW2ldO1xuICAgICAgcC5wcm9ncmVzcyArPSBkdCAqIHAuc3BlZWQ7XG4gICAgICBpZiAocC5wcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIGNvbnN0IGNiID0gcC5vbkFycml2ZTtcbiAgICAgICAgdGhpcy5wYWNrZXRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY2IoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBZHZhbmNlIHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcy54ICs9IHMudnggKiBkdDtcbiAgICAgIHMueSArPSBzLnZ5ICogZHQ7XG4gICAgICBzLnZ4ICo9IDAuOTQ7XG4gICAgICBzLnZ5ICo9IDAuOTQ7XG4gICAgICBzLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocy5saWZlIDw9IDApIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckxpdmVFbmVyZ3koKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGl2ZUVuZXJneSgpOiB2b2lkIHtcbiAgICB0aGlzLmVuZXJneUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgdGhpcy5meEdyYXBoaWNzLmNsZWFyKCk7XG5cbiAgICBjb25zdCBwdHMgPSB0aGlzLmdldEZ1bGxBY3RpdmVQb2x5bGluZSgpO1xuICAgIGlmIChwdHMubGVuZ3RoID49IDIpIHtcbiAgICAgIGNvbnN0IHNlbGVjdGVkTW9vZCA9IHJlc29sdmVDb25uZWN0ZWRNb29kKHRoaXMudmFsdmVzKTtcbiAgICAgIGNvbnN0IGdsb3cgPSBNT09EX0JZX0lEW3NlbGVjdGVkTW9vZF0uZ2xvd0ludDtcbiAgICAgIGNvbnN0IGhhc0ZhdWx0ID0gQm9vbGVhbihcbiAgICAgICAgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJlxuICAgICAgICAgIHRoaXMuYWN0aXZlRGlzcGF0Y2g/LmNhcmQucmVwYWlyICYmXG4gICAgICAgICAgIXRoaXMuYWN0aXZlRGlzcGF0Y2gucmVwYWlyZWQsXG4gICAgICApO1xuXG4gICAgICAvLyAzIGNvbnRpbnVvdXMgbHVtaW5vdXMgcHVsc2VzIGZsb3dpbmcgYWxvbmcgdGhlIGFjdGl2ZSBicmFzcyBjaXJjdWl0XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gKHRoaXMucHVsc2VDbG9jayAqIDAuNDIgKyBpIC8gMykgJSAxO1xuICAgICAgICBjb25zdCBwb3MgPSB0aGlzLnNhbXBsZVBvbHlsaW5lKHB0cywgdCk7XG4gICAgICAgIGNvbnN0IGNvbCA9IGhhc0ZhdWx0ICYmIHQgPCAwLjI1ID8gMHhmZjZiM2QgOiBnbG93O1xuICAgICAgICB0aGlzLmVuZXJneUdyYXBoaWNzLmZpbGxTdHlsZShjb2wsIDAuMzUpO1xuICAgICAgICB0aGlzLmVuZXJneUdyYXBoaWNzLmZpbGxDaXJjbGUocG9zLngsIHBvcy55LCA4KTtcbiAgICAgICAgdGhpcy5lbmVyZ3lHcmFwaGljcy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuOTIpO1xuICAgICAgICB0aGlzLmVuZXJneUdyYXBoaWNzLmZpbGxDaXJjbGUocG9zLngsIHBvcy55LCAzLjIpO1xuICAgICAgfVxuXG4gICAgICAvLyBQdWxzaW5nIGFtYmVyIGZhdWx0IHJpbmcgb24gaW50YWtlIHBvcnQgd2hlbiByZXBhaXIgaXMgcmVxdWlyZWRcbiAgICAgIGlmIChoYXNGYXVsdCkge1xuICAgICAgICBjb25zdCBpbnRha2UgPSB0aGlzLm5vZGVzWydpbnRha2UnXTtcbiAgICAgICAgaWYgKGludGFrZSkge1xuICAgICAgICAgIGNvbnN0IHIgPSAxNCArIE1hdGguc2luKHRoaXMuZmF1bHRDbG9jayAqIDkpICogNDtcbiAgICAgICAgICB0aGlzLmVuZXJneUdyYXBoaWNzLmxpbmVTdHlsZSgyLjUsIDB4ZmY2YjNkLCAwLjg1KTtcbiAgICAgICAgICB0aGlzLmVuZXJneUdyYXBoaWNzLnN0cm9rZUNpcmNsZShpbnRha2UueCwgaW50YWtlLnksIHIpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIHRyYXZlbGluZyBkaXNwYXRjaCBzaWduYWwgcGFja2V0c1xuICAgIGZvciAoY29uc3QgcGt0IG9mIHRoaXMucGFja2V0cykge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5zYW1wbGVQb2x5bGluZShwa3QucG9pbnRzLCBwa3QucHJvZ3Jlc3MpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxTdHlsZShwa3QuY29sb3IsIDAuNCk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbENpcmNsZShwb3MueCwgcG9zLnksIDE2KTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUocGt0LmNvbG9yLCAwLjk1KTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgOSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbFN0eWxlKDB4ZmZmZmZmLCAxKTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgNC41KTtcbiAgICB9XG5cbiAgICAvLyBTcGFya3NcbiAgICBmb3IgKGNvbnN0IHMgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGEgPSBQaGFzZXIuTWF0aC5DbGFtcChzLmxpZmUgLyBzLm1heExpZmUsIDAsIDEpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxTdHlsZShzLmNvbG9yLCBhKTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsQ2lyY2xlKHMueCwgcy55LCBzLnNpemUgKiBhKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHNbMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IGFEb3duID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgeERvd24gPSBCb29sZWFuKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkKTtcbiAgICBjb25zdCB5RG93biA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbM10/LnByZXNzZWQpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIGFEb3duICYmICF0aGlzLmxhc3RHYW1lcGFkQSkge1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIGFEb3duICYmICF0aGlzLmxhc3RHYW1lcGFkQSkge1xuICAgICAgdGhpcy5yZXN0YXJ0R2FtZSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWQpIHtcbiAgICAgIGNvbnN0IGF4aXNZID0gcGFkLmF4ZXNbMV0gPz8gMDtcbiAgICAgIGNvbnN0IHVwID0gQm9vbGVhbihwYWQuYnV0dG9uc1sxMl0/LnByZXNzZWQpIHx8IGF4aXNZIDwgLTAuNTtcbiAgICAgIGNvbnN0IGRvd24gPSBCb29sZWFuKHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCkgfHwgYXhpc1kgPiAwLjU7XG4gICAgICBjb25zdCBkaXIgPSB1cCA/IC0xIDogZG93biA/IDEgOiAwO1xuXG4gICAgICBpZiAoZGlyICE9PSAwICYmIGRpciAhPT0gdGhpcy5sYXN0R2FtZXBhZERpcikge1xuICAgICAgICBjb25zdCBjdXJJZHggPSBNT09EX0JZX0lEW3Jlc29sdmVDb25uZWN0ZWRNb29kKHRoaXMudmFsdmVzKV0uaW5kZXg7XG4gICAgICAgIGNvbnN0IG5leHRJZHggPSAoY3VySWR4ICsgZGlyICsgTU9PRFMubGVuZ3RoKSAlIE1PT0RTLmxlbmd0aDtcbiAgICAgICAgdGhpcy52YWx2ZXMgPSBhbGlnblZhbHZlc1RvTW9vZCh0aGlzLnZhbHZlcywgTU9PRFNbbmV4dElkeF0uaWQpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2JyYXNzX2NsaWNrJywgMC43Mik7XG4gICAgICAgIHRoaXMuYW5pbWF0ZVZhbHZlc1RvQ3VycmVudCgpO1xuICAgICAgICB0aGlzLnJlZHJhd0NoYW5uZWxzKCk7XG4gICAgICAgIHRoaXMucmVkcmF3UGlwZXMoKTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB9XG4gICAgICB0aGlzLmxhc3RHYW1lcGFkRGlyID0gZGlyO1xuXG4gICAgICBpZiAoYURvd24gJiYgIXRoaXMubGFzdEdhbWVwYWRBKSB7XG4gICAgICAgIHRoaXMudHJhbnNtaXRDdXJyZW50KCk7XG4gICAgICB9XG4gICAgICBpZiAoeERvd24gJiYgIXRoaXMubGFzdEdhbWVwYWRYKSB7XG4gICAgICAgIHRoaXMub3BlblJlcGFpcigpO1xuICAgICAgfVxuICAgICAgaWYgKHlEb3duICYmICF0aGlzLmxhc3RHYW1lcGFkWSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJSZWNlc3MoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmxhc3RHYW1lcGFkQSA9IGFEb3duO1xuICAgIHRoaXMubGFzdEdhbWVwYWRYID0geERvd247XG4gICAgdGhpcy5sYXN0R2FtZXBhZFkgPSB5RG93bjtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09XG4gIC8vIFNUQVRFIFNOQVBTSE9UICYgSEFORExFXG4gIC8vID09PT09PT09PT09PT09PT09PT09XG5cbiAgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3Qgc2VsZWN0ZWRNb29kID0gcmVzb2x2ZUNvbm5lY3RlZE1vb2QodGhpcy52YWx2ZXMpO1xuICAgIGNvbnN0IGNoUG9zID0gdGhpcy5ub2Rlc1tgY2hfJHtNT09EX0JZX0lEW3NlbGVjdGVkTW9vZF0uaW5kZXh9YF0gPz8ge1xuICAgICAgeDogMCxcbiAgICAgIHk6IDAsXG4gICAgfTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgYmVzdFNjb3JlOiB0aGlzLmJlc3RTY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwoKDEwMCAtIHRoaXMuc3VzcGljaW9uKSAvIDIwKSksXG4gICAgICBzdXNwaWNpb246IE51bWJlcih0aGlzLnN1c3BpY2lvbi50b0ZpeGVkKDIpKSxcbiAgICAgIHNoaWZ0OiB0aGlzLnNoaWZ0LFxuICAgICAgY2xlYXJlZDogdGhpcy5jbGVhcmVkLFxuICAgICAgYXR0ZW1wdHM6IHRoaXMuYXR0ZW1wdHMsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgc3RhbXBzOiB0aGlzLnN0YW1wcyxcbiAgICAgIHJlY2Vzc0NoYXJnZTogTnVtYmVyKHRoaXMucmVjZXNzQ2hhcmdlLnRvRml4ZWQoMSkpLFxuICAgICAgcmVjZXNzVGltZUxlZnQ6IE51bWJlcih0aGlzLnJlY2Vzc1RpbWVMZWZ0LnRvRml4ZWQoMikpLFxuICAgICAgc2VsZWN0ZWRNb29kLFxuICAgICAgdmFsdmVzOiB7IC4uLnRoaXMudmFsdmVzIH0sXG4gICAgICBhY3RpdmVEaXNwYXRjaDogdGhpcy5hY3RpdmVEaXNwYXRjaFxuICAgICAgICA/IHtcbiAgICAgICAgICAgIC4uLnRoaXMuYWN0aXZlRGlzcGF0Y2gsXG4gICAgICAgICAgfVxuICAgICAgICA6IG51bGwsXG4gICAgICBtdXRlZDogdGhpcy5hdWRpby5pc011dGVkKCksXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQoY2hQb3MueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQoY2hQb3MueSksXG4gICAgICAgIHNlbGVjdGVkTW9vZCxcbiAgICAgICAgc3RhbXBzOiB0aGlzLnN0YW1wcyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgdGhpcy5odWQucmVuZGVyKHNuYXAsIHRoaXMuZmVlZGJhY2spO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzbmFwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5nZXRTdGF0ZVNuYXBzaG90KCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIHJlc3RhcnRHYW1lOiAoKSA9PiB0aGlzLnJlc3RhcnRHYW1lKCksXG4gICAgICByb3V0ZVRvTW9vZDogKG1vb2QpID0+IHRoaXMucm91dGVUb01vb2QobW9vZCksXG4gICAgICB0b2dnbGVWYWx2ZTogKGlkeCkgPT4gdGhpcy50b2dnbGVWYWx2ZShpZHgpLFxuICAgICAgdHJhbnNtaXRDdXJyZW50OiAoKSA9PiB0aGlzLnRyYW5zbWl0Q3VycmVudCgpLFxuICAgICAgb3BlblJlcGFpcjogKCkgPT4gdGhpcy5vcGVuUmVwYWlyKCksXG4gICAgICBhcHBseVJlcGFpcjogKGlkeCkgPT4gdGhpcy5hcHBseVJlcGFpcihpZHgpLFxuICAgICAgdHJpZ2dlclJlY2VzczogKCkgPT4gdGhpcy50cmlnZ2VyUmVjZXNzKCksXG4gICAgICB0b2dnbGVNdXRlOiAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBEaXNwYXRjaENhcmQgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBESVNQQVRDSF9CQU5LOiBEaXNwYXRjaENhcmRbXSA9IFtcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFRJRVIgMSBcdTIwMTQgQ0xFQU4gRElTUEFUQ0hFU1xuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnaW5kLTEnLFxuICAgIHNlcmlhbDogJ0RJUC0xMDEnLFxuICAgIG9yaWdpbjogJ05PUlRIRVJOIENPTlNVTEFURScsXG4gICAgbW9vZDogJ2luZGljYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ1RoZSBlbnZveSBhcnJpdmVkIGF0IHRoZSBzdW1taXQgaGFsbCBhdCBkYXduLicsXG4gICAgZXhwbGFuYXRpb246ICdJbmRpY2F0aXZlIHN0YXRlcyBhIGNsZWFyIGZhY3Qgb3Igb2JzZXJ2YXRpb24uJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbXAtMScsXG4gICAgc2VyaWFsOiAnRElQLTEwMicsXG4gICAgb3JpZ2luOiAnQ0hBTkNFUlkgREVTSycsXG4gICAgbW9vZDogJ2ltcGVyYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ0RlbGl2ZXIgdGhlIHNlYWxlZCB0cmVhdHkgdG8gdGhlIGNoYW1iZXIgaW1tZWRpYXRlbHkuJyxcbiAgICBleHBsYW5hdGlvbjogJ0ltcGVyYXRpdmUgaXNzdWVzIGEgZGlyZWN0IGNvbW1hbmQgb3IgcmVxdWVzdC4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ludC0xJyxcbiAgICBzZXJpYWw6ICdESVAtMTAzJyxcbiAgICBvcmlnaW46ICdDT1VOQ0lMIEFSQ0hJVkUnLFxuICAgIG1vb2Q6ICdpbnRlcnJvZ2F0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdEaWQgdGhlIGNvdW5jaWwgcmF0aWZ5IHRoZSBtYXJpdGltZSB0cmFkZSBhY2NvcmQ/JyxcbiAgICBleHBsYW5hdGlvbjogJ0ludGVycm9nYXRpdmUgYXNrcyBhIGRpcmVjdCBxdWVzdGlvbi4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nvbi0xJyxcbiAgICBzZXJpYWw6ICdESVAtMTA0JyxcbiAgICBvcmlnaW46ICdQT1JUIEFVVEhPUklUWScsXG4gICAgbW9vZDogJ2NvbmRpdGlvbmFsJyxcbiAgICBjbGVhblRleHQ6ICdJZiB0aGUgYm9yZGVyIG9wZW5zIHRvbmlnaHQsIGdyYWluIHNoaXBtZW50cyB3aWxsIHJlc3VtZS4nLFxuICAgIGV4cGxhbmF0aW9uOiAnQ29uZGl0aW9uYWwgZGVzY3JpYmVzIGFuIGlmLXRoZW4gb3V0Y29tZSB0aGF0IGRlcGVuZHMgb24gYSBjb25kaXRpb24uJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdWItMScsXG4gICAgc2VyaWFsOiAnRElQLTEwNScsXG4gICAgb3JpZ2luOiAnQU1CQVNTQURPUiBTVUlURScsXG4gICAgbW9vZDogJ3N1Ymp1bmN0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdJZiBJIHdlcmUgdGhlIGFtYmFzc2Fkb3IsIEkgd291bGQgc2lnbiB0aGUgY2Vhc2VmaXJlIHRvZGF5LicsXG4gICAgZXhwbGFuYXRpb246ICdTdWJqdW5jdGl2ZSB1c2VzIFwid2VyZVwiIGZvciBhIGNvbnRyYXJ5LXRvLWZhY3QgaHlwb3RoZXRpY2FsLicsXG4gICAgdGllcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnaW5kLTInLFxuICAgIHNlcmlhbDogJ0RJUC0xMDYnLFxuICAgIG9yaWdpbjogJ1RFTEVHUkFQSCBPRkZJQ0UnLFxuICAgIG1vb2Q6ICdpbmRpY2F0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdUaHJlZSBmb3JlaWduIGRlbGVnYXRlcyBzaWduZWQgdGhlIGd1ZXN0IGxlZGdlciBiZWZvcmUgbm9vbi4nLFxuICAgIGV4cGxhbmF0aW9uOiAnSW5kaWNhdGl2ZSByZXBvcnRzIGEgZmFjdHVhbCBldmVudC4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ltcC0yJyxcbiAgICBzZXJpYWw6ICdESVAtMTA3JyxcbiAgICBvcmlnaW46ICdQUk9UT0NPTCBPRkZJQ0UnLFxuICAgIG1vb2Q6ICdpbXBlcmF0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdQbGVhc2UgdmVyaWZ5IHRoZSB3YXggc2VhbCBvbiBldmVyeSBjb3VyaWVyIHBvdWNoLicsXG4gICAgZXhwbGFuYXRpb246ICdQb2xpdGUgcmVxdWVzdHMgd2l0aCBhbiBpbXBsaWVkIFwieW91XCIgYXJlIHN0aWxsIEltcGVyYXRpdmUuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbnQtMicsXG4gICAgc2VyaWFsOiAnRElQLTEwOCcsXG4gICAgb3JpZ2luOiAnUFJFU1MgR0FMTEVSWScsXG4gICAgbW9vZDogJ2ludGVycm9nYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ1dpbGwgdGhlIGZvcmVpZ24gbWluaXN0ZXIgYWRkcmVzcyB0aGUgYXNzZW1ibHkgYWZ0ZXIgcmVjZXNzPycsXG4gICAgZXhwbGFuYXRpb246ICdJbnRlcnJvZ2F0aXZlIHBvc2VzIGEgcXVlc3Rpb24gYWJvdXQgYSBmdXR1cmUgZXZlbnQuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb24tMicsXG4gICAgc2VyaWFsOiAnRElQLTEwOScsXG4gICAgb3JpZ2luOiAnVFJBREUgREVMRUdBVElPTicsXG4gICAgbW9vZDogJ2NvbmRpdGlvbmFsJyxcbiAgICBjbGVhblRleHQ6ICdUYXJpZmZzIGNvdWxkIGRyb3AgYnkgc3ByaW5nIGlmIGJvdGggbWluaXN0cmllcyBhcHByb3ZlLicsXG4gICAgZXhwbGFuYXRpb246ICdDb25kaXRpb25hbCBleHByZXNzZXMgYSBsaWtlbHkgcmVzdWx0IHRpZWQgdG8gYSBjb25kaXRpb24uJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdWItMicsXG4gICAgc2VyaWFsOiAnRElQLTExMCcsXG4gICAgb3JpZ2luOiAnRU5WT1kgUVVBUlRFUlMnLFxuICAgIG1vb2Q6ICdzdWJqdW5jdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnVGhlIGVudm95IHdpc2hlcyB0aGUgd2ludGVyIGNyb3NzaW5nIHdlcmUgY2FsbWVyLicsXG4gICAgZXhwbGFuYXRpb246ICdTdWJqdW5jdGl2ZSBleHByZXNzZXMgYSB3aXNoIGNvbnRyYXJ5IHRvIGN1cnJlbnQgcmVhbGl0eSAoXCJ3ZXJlXCIpLicsXG4gICAgdGllcjogMSxcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBUSUVSIDEgXHUyMDE0IElOVFJPIEJST0tFTiBNT09ELVNISUZUIENBUkRTXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHtcbiAgICBpZDogJ2ZpeC1pbXAtMScsXG4gICAgc2VyaWFsOiAnRElQLTIwMScsXG4gICAgb3JpZ2luOiAnQlJJRUZJTkcgQU5ORVgnLFxuICAgIG1vb2Q6ICdpbXBlcmF0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdGaW5pc2ggdGhlIHJlcG9ydCwgYW5kIHNlbmQgaXQgdG8gdGhlIGVudm95LicsXG4gICAgcmVwYWlyOiB7XG4gICAgICBwcmVmaXg6ICdGaW5pc2ggdGhlIHJlcG9ydCwgYW5kICcsXG4gICAgICBmYXVsdHk6ICd5b3Ugc2hvdWxkIHNlbmQgaXQnLFxuICAgICAgc3VmZml4OiAnIHRvIHRoZSBlbnZveS4nLFxuICAgICAgb3B0aW9uczogWydzZW5kIGl0JywgJ3lvdSBtaWdodCBzZW5kIGl0JywgJ3lvdSB3ZXJlIHNlbmRpbmcgaXQnXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgIHJlcGFpckhpbnQ6ICdLZWVwIGJvdGggY2xhdXNlcyBpbiBjb25zaXN0ZW50IEltcGVyYXRpdmUgbW9vZDogXCJGaW5pc2guLi4gYW5kIHNlbmQgaXQuXCInLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246ICdDb25zaXN0ZW50IEltcGVyYXRpdmUgYXZvaWRzIHNoaWZ0aW5nIGZyb20gYSBjb21tYW5kIGludG8gYSBzdGF0ZW1lbnQuJyxcbiAgICB0aWVyOiAxLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaXgtc3ViLTEnLFxuICAgIHNlcmlhbDogJ0RJUC0yMDInLFxuICAgIG9yaWdpbjogJ1RSRUFUWSBEUkFGVElORycsXG4gICAgbW9vZDogJ3N1Ymp1bmN0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdJZiBJIHdlcmUgeW91LCBJIHdvdWxkIHJlY29uc2lkZXIgdGhlIGhhcmJvciBjbGF1c2UuJyxcbiAgICByZXBhaXI6IHtcbiAgICAgIHByZWZpeDogJ0lmIEkgJyxcbiAgICAgIGZhdWx0eTogJ3dhcycsXG4gICAgICBzdWZmaXg6ICcgeW91LCBJIHdvdWxkIHJlY29uc2lkZXIgdGhlIGhhcmJvciBjbGF1c2UuJyxcbiAgICAgIG9wdGlvbnM6IFsnYW0nLCAnd2VyZScsICdoYWQgYmVlbiddLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgcmVwYWlySGludDogJ1VzZSBcIndlcmVcIiBmb3IgYSBjb250cmFyeS10by1mYWN0IFN1Ymp1bmN0aXZlIGh5cG90aGVzaXMuJyxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiAnU3VianVuY3RpdmUgdXNlcyBcIklmIEkgd2VyZVwiIHJhdGhlciB0aGFuIGluZGljYXRpdmUgXCJ3YXNcIi4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZpeC1pbmQtMScsXG4gICAgc2VyaWFsOiAnRElQLTIwMycsXG4gICAgb3JpZ2luOiAnQVJDSElWRVMgREVTSycsXG4gICAgbW9vZDogJ2luZGljYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ1RoZSBjb3VyaWVyIGxvY2tlZCB0aGUgdmF1bHQgYW5kIGxvZ2dlZCB0aGUga2V5LicsXG4gICAgcmVwYWlyOiB7XG4gICAgICBwcmVmaXg6ICdUaGUgY291cmllciBsb2NrZWQgdGhlIHZhdWx0IGFuZCAnLFxuICAgICAgZmF1bHR5OiAnbG9nIHRoZSBrZXknLFxuICAgICAgc3VmZml4OiAnLicsXG4gICAgICBvcHRpb25zOiBbJ2xvZ2dpbmcgdGhlIGtleScsICdsb2dnZWQgdGhlIGtleScsICd3b3VsZCBsb2cgdGhlIGtleSddLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgcmVwYWlySGludDogJ01hdGNoIHRoZSBJbmRpY2F0aXZlIHBhc3QtdGVuc2UgZmFjdDogXCJsb2NrZWQuLi4gYW5kIGxvZ2dlZC5cIicsXG4gICAgfSxcbiAgICBleHBsYW5hdGlvbjogJ0NvbnNpc3RlbnQgSW5kaWNhdGl2ZSBrZWVwcyBib3RoIGFjdGlvbnMgYXMgZmFjdHVhbCBzdGF0ZW1lbnRzLicsXG4gICAgdGllcjogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnZml4LWludC0xJyxcbiAgICBzZXJpYWw6ICdESVAtMjA0JyxcbiAgICBvcmlnaW46ICdGTE9PUiBHQUxMRVJZJyxcbiAgICBtb29kOiAnaW50ZXJyb2dhdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnRGlkIHRoZSBlbnZveSBhcnJpdmUgZWFybHksIG9yIGRpZCBzaGUgZGVsYXkgaGVyIGZsaWdodD8nLFxuICAgIHJlcGFpcjoge1xuICAgICAgcHJlZml4OiAnRGlkIHRoZSBlbnZveSBhcnJpdmUgZWFybHksIG9yICcsXG4gICAgICBmYXVsdHk6ICdzaGUgZGVsYXllZCBoZXIgZmxpZ2h0JyxcbiAgICAgIHN1ZmZpeDogJz8nLFxuICAgICAgb3B0aW9uczogWydkZWxheSBoZXIgZmxpZ2h0JywgJ2RpZCBzaGUgZGVsYXkgaGVyIGZsaWdodCcsICdzaGUgd291bGQgZGVsYXkgaXQnXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgIHJlcGFpckhpbnQ6ICdLZWVwIGJvdGggaGFsdmVzIGluIEludGVycm9nYXRpdmUgcXVlc3Rpb24gZm9ybS4nLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246ICdDb25zaXN0ZW50IEludGVycm9nYXRpdmUgbWFpbnRhaW5zIHF1ZXN0aW9uIHN0cnVjdHVyZSBhY3Jvc3MgY2xhdXNlcy4nLFxuICAgIHRpZXI6IDEsXG4gIH0sXG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFRJRVIgMiBcdTIwMTQgQ0xFQU4gRElTUEFUQ0hFU1xuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnaW5kLTMnLFxuICAgIHNlcmlhbDogJ0RJUC0zMDEnLFxuICAgIG9yaWdpbjogJ01BUklUSU1FIEJVUkVBVScsXG4gICAgbW9vZDogJ2luZGljYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ1RoZSBoYXJib3IgbGlnaHRob3VzZSByZW1haW5zIGxpdCB0aHJvdWdob3V0IHRoZSBzdW1taXQuJyxcbiAgICBleHBsYW5hdGlvbjogJ0luZGljYXRpdmUgc3RhdGVzIGFuIG9uZ29pbmcgZmFjdC4nLFxuICAgIHRpZXI6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ltcC0zJyxcbiAgICBzZXJpYWw6ICdESVAtMzAyJyxcbiAgICBvcmlnaW46ICdTRUNVUklUWSBERVRBSUwnLFxuICAgIG1vb2Q6ICdpbXBlcmF0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdFc2NvcnQgdGhlIHZpc2l0aW5nIGVudm95cyB0aHJvdWdoIHRoZSBlYXN0IGNvbG9ubmFkZS4nLFxuICAgIGV4cGxhbmF0aW9uOiAnSW1wZXJhdGl2ZSBnaXZlcyBhIGNsZWFyIGRpcmVjdGl2ZS4nLFxuICAgIHRpZXI6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ludC0zJyxcbiAgICBzZXJpYWw6ICdESVAtMzAzJyxcbiAgICBvcmlnaW46ICdUUkFOU0xBVElPTiBXSU5HJyxcbiAgICBtb29kOiAnaW50ZXJyb2dhdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnSGF2ZSB0aGUgaW50ZXJwcmV0ZXJzIHJldmlld2VkIGFwcGVuZGl4IGZvdXIgeWV0PycsXG4gICAgZXhwbGFuYXRpb246ICdJbnRlcnJvZ2F0aXZlIGFza3MgZm9yIGNvbmZpcm1hdGlvbi4nLFxuICAgIHRpZXI6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nvbi0zJyxcbiAgICBzZXJpYWw6ICdESVAtMzA0JyxcbiAgICBvcmlnaW46ICdDVVNUT01TIE1JTklTVFJZJyxcbiAgICBtb29kOiAnY29uZGl0aW9uYWwnLFxuICAgIGNsZWFuVGV4dDogJ1doZW4gdGhlIGFjY29yZCB0YWtlcyBlZmZlY3QsIHJhaWwgZnJlaWdodCBtaWdodCBkb3VibGUuJyxcbiAgICBleHBsYW5hdGlvbjogJ0NvbmRpdGlvbmFsIGxpbmtzIGEgY29uZGl0aW9uIHRvIGEgcG9zc2libGUgY29uc2VxdWVuY2UgKFwibWlnaHRcIikuJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdWItMycsXG4gICAgc2VyaWFsOiAnRElQLTMwNScsXG4gICAgb3JpZ2luOiAnTEVHQUwgQ09VTlNFTCcsXG4gICAgbW9vZDogJ3N1Ymp1bmN0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdUaGUgY2hhcnRlciByZXF1aXJlcyB0aGF0IGV2ZXJ5IGRlbGVnYXRlIGJlIHByZXNlbnQgYXQgcm9sbCBjYWxsLicsXG4gICAgZXhwbGFuYXRpb246ICdNYW5kYXRpdmUgU3VianVuY3RpdmUgdXNlcyBiYXNlIHZlcmIgXCJiZVwiIGFmdGVyIFwicmVxdWlyZXMgdGhhdFwiLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnY29uLTQnLFxuICAgIHNlcmlhbDogJ0RJUC0zMDYnLFxuICAgIG9yaWdpbjogJ0VORVJHWSBBVFRBQ0hcdTAwQzknLFxuICAgIG1vb2Q6ICdjb25kaXRpb25hbCcsXG4gICAgY2xlYW5UZXh0OiAnSWYgdGhlIHJlc2Vydm9pciBmaWxscyBieSBNYXksIHBvd2VyIGV4cG9ydHMgd2lsbCBzdGFiaWxpemUuJyxcbiAgICBleHBsYW5hdGlvbjogJ0NvbmRpdGlvbmFsIHN0YXRlcyBhIHJlYWxpc3RpYyBjYXVzZS1hbmQtZWZmZWN0IHBsYW4uJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdWItNCcsXG4gICAgc2VyaWFsOiAnRElQLTMwNycsXG4gICAgb3JpZ2luOiAnQ1VMVFVSQUwgQVRUQUNIXHUwMEM5JyxcbiAgICBtb29kOiAnc3VianVuY3RpdmUnLFxuICAgIGNsZWFuVGV4dDogJ1RoZSBjaGFpciBzdWdnZXN0ZWQgdGhhdCB0aGUgZW52b3kgcmVtYWluIHNlYXRlZCBkdXJpbmcgdGhlIHZvdGUuJyxcbiAgICBleHBsYW5hdGlvbjogJ1N1Ymp1bmN0aXZlIHVzZXMgYmFzZSBmb3JtIFwicmVtYWluXCIgYWZ0ZXIgXCJzdWdnZXN0ZWQgdGhhdFwiLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnaW5kLTQnLFxuICAgIHNlcmlhbDogJ0RJUC0zMDgnLFxuICAgIG9yaWdpbjogJ1BSRVNTIEFUVEFDSFx1MDBDOScsXG4gICAgbW9vZDogJ2luZGljYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ0JvdGggZGVsZWdhdGlvbnMgcHVibGlzaGVkIGEgam9pbnQgc3RhdGVtZW50IGJlZm9yZSBtaWRuaWdodC4nLFxuICAgIGV4cGxhbmF0aW9uOiAnSW5kaWNhdGl2ZSByZWNvcmRzIGEgY29tcGxldGVkIGZhY3R1YWwgZXZlbnQuJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFRJRVIgMiBcdTIwMTQgQlJPS0VOIE1PT0QtU0hJRlQgRElTUEFUQ0hFU1xuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB7XG4gICAgaWQ6ICdmaXgtaW1wLTInLFxuICAgIHNlcmlhbDogJ0RJUC00MDEnLFxuICAgIG9yaWdpbjogJ0NJUEhFUiBST09NJyxcbiAgICBtb29kOiAnaW1wZXJhdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnRW5jb2RlIHRoZSBkaXNwYXRjaCwgYW5kIGZpbGUgdGhlIGNhcmJvbiBjb3B5LicsXG4gICAgcmVwYWlyOiB7XG4gICAgICBwcmVmaXg6ICdFbmNvZGUgdGhlIGRpc3BhdGNoLCBhbmQgJyxcbiAgICAgIGZhdWx0eTogJ3lvdSBtdXN0IGZpbGUgdGhlIGNhcmJvbiBjb3B5JyxcbiAgICAgIHN1ZmZpeDogJy4nLFxuICAgICAgb3B0aW9uczogWyd5b3UgZmlsZWQgdGhlIGNhcmJvbiBjb3B5JywgJ2ZpbGUgdGhlIGNhcmJvbiBjb3B5JywgJ2JlIGZpbGluZyB0aGUgY29weSddLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgcmVwYWlySGludDogJ1VzZSBhIG1hdGNoaW5nIEltcGVyYXRpdmUgY29tbWFuZDogXCJFbmNvZGUuLi4gYW5kIGZpbGUuXCInLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246ICdBdm9pZCBzaGlmdGluZyBmcm9tIEltcGVyYXRpdmUgdG8gSW5kaWNhdGl2ZSBtaWQtc2VudGVuY2UuJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaXgtc3ViLTInLFxuICAgIHNlcmlhbDogJ0RJUC00MDInLFxuICAgIG9yaWdpbjogJ0xFR0FMIENPVU5TRUwnLFxuICAgIG1vb2Q6ICdzdWJqdW5jdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnUHJvdG9jb2wgZGVtYW5kcyB0aGF0IHRoZSBkaXBsb21hdGljIHNlYWwgYmUgdW5icm9rZW4uJyxcbiAgICByZXBhaXI6IHtcbiAgICAgIHByZWZpeDogJ1Byb3RvY29sIGRlbWFuZHMgdGhhdCB0aGUgZGlwbG9tYXRpYyBzZWFsICcsXG4gICAgICBmYXVsdHk6ICdpcycsXG4gICAgICBzdWZmaXg6ICcgdW5icm9rZW4uJyxcbiAgICAgIG9wdGlvbnM6IFsnd2FzJywgJ2JlJywgJ3dpbGwgYmUnXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgIHJlcGFpckhpbnQ6ICdBZnRlciBcImRlbWFuZHMgdGhhdFwiLCBTdWJqdW5jdGl2ZSByZXF1aXJlcyB0aGUgYmFzZSB2ZXJiIFwiYmVcIi4nLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246ICdNYW5kYXRpdmUgU3VianVuY3RpdmUgdXNlcyBcImJlXCIgZm9yIGZvcm1hbCByZXF1aXJlbWVudHMuJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaXgtY29uLTEnLFxuICAgIHNlcmlhbDogJ0RJUC00MDMnLFxuICAgIG9yaWdpbjogJ1RSQURFIENPVU5DSUwnLFxuICAgIG1vb2Q6ICdjb25kaXRpb25hbCcsXG4gICAgY2xlYW5UZXh0OiAnSWYgdGhlIHN1bW1pdCBzdWNjZWVkcywgY3VzdG9tcyBmZWVzIHdpbGwgZHJvcCBuZXh0IHF1YXJ0ZXIuJyxcbiAgICByZXBhaXI6IHtcbiAgICAgIHByZWZpeDogJ0lmIHRoZSBzdW1taXQgc3VjY2VlZHMsIGN1c3RvbXMgZmVlcyAnLFxuICAgICAgZmF1bHR5OiAnZHJvcHBlZCcsXG4gICAgICBzdWZmaXg6ICcgbmV4dCBxdWFydGVyLicsXG4gICAgICBvcHRpb25zOiBbJ3dpbGwgZHJvcCcsICdkcm9wIHRoZW0nLCAnd2VyZSBkcm9wcGluZyddLFxuICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgcmVwYWlySGludDogJ1BhaXIgYSBwcmVzZW50IGNvbmRpdGlvbiB3aXRoIGEgZnV0dXJlIENvbmRpdGlvbmFsIHJlc3VsdCAoXCJ3aWxsIGRyb3BcIikuJyxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiAnQ29uZGl0aW9uYWwgYWxpZ25zIHRoZSBcImlmXCIgY29uZGl0aW9uIHdpdGggaXRzIHJlc3VsdGluZyB2ZXJiIG1vb2QuJyxcbiAgICB0aWVyOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaXgtc3ViLTMnLFxuICAgIHNlcmlhbDogJ0RJUC00MDQnLFxuICAgIG9yaWdpbjogJ0VOVk9ZIExPRycsXG4gICAgbW9vZDogJ3N1Ymp1bmN0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdJIHdpc2ggdGhlIGZlcnJ5IGNyb3NzaW5nIHdlcmUgb3BlbiB0aGlzIGV2ZW5pbmcuJyxcbiAgICByZXBhaXI6IHtcbiAgICAgIHByZWZpeDogJ0kgd2lzaCB0aGUgZmVycnkgY3Jvc3NpbmcgJyxcbiAgICAgIGZhdWx0eTogJ3dhcycsXG4gICAgICBzdWZmaXg6ICcgb3BlbiB0aGlzIGV2ZW5pbmcuJyxcbiAgICAgIG9wdGlvbnM6IFsnaXMnLCAnd2VyZScsICd3aWxsIGJlJ10sXG4gICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICByZXBhaXJIaW50OiAnV2lzaGVzIGNvbnRyYXJ5IHRvIGZhY3QgcmVxdWlyZSBTdWJqdW5jdGl2ZSBcIndlcmVcIi4nLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246ICdTdWJqdW5jdGl2ZSBleHByZXNzZXMgd2lzaGVzIHdpdGggXCJ3ZXJlXCIgaW5zdGVhZCBvZiBcIndhc1wiLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnZml4LWluZC0yJyxcbiAgICBzZXJpYWw6ICdESVAtNDA1JyxcbiAgICBvcmlnaW46ICdTVU1NSVQgQ0xFUksnLFxuICAgIG1vb2Q6ICdpbmRpY2F0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdUaGUgYW1iYXNzYWRvciByZWFkIHRoZSBtZW1vIGFuZCBpbml0aWFsZWQgdGhlIG1hcmdpbi4nLFxuICAgIHJlcGFpcjoge1xuICAgICAgcHJlZml4OiAnVGhlIGFtYmFzc2Fkb3IgcmVhZCB0aGUgbWVtbyBhbmQgJyxcbiAgICAgIGZhdWx0eTogJ2luaXRpYWwgdGhlIG1hcmdpbicsXG4gICAgICBzdWZmaXg6ICcuJyxcbiAgICAgIG9wdGlvbnM6IFsnaW5pdGlhbGVkIHRoZSBtYXJnaW4nLCAnc2hvdWxkIGluaXRpYWwgaXQnLCAnd2VyZSBpbml0aWFsaW5nIGl0J10sXG4gICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICByZXBhaXJIaW50OiAnS2VlcCBib3RoIHZlcmJzIGluIEluZGljYXRpdmUgcGFzdCB0ZW5zZTogXCJyZWFkLi4uIGFuZCBpbml0aWFsZWQuXCInLFxuICAgIH0sXG4gICAgZXhwbGFuYXRpb246ICdJbmRpY2F0aXZlIHJlcG9ydHMgYm90aCBmYWN0cyB3aXRob3V0IHNsaXBwaW5nIGludG8gYSBjb21tYW5kLicsXG4gICAgdGllcjogMixcbiAgfSxcbiAge1xuICAgIGlkOiAnZml4LWludC0yJyxcbiAgICBzZXJpYWw6ICdESVAtNDA2JyxcbiAgICBvcmlnaW46ICdDT1VOQ0lMIENMRVJLJyxcbiAgICBtb29kOiAnaW50ZXJyb2dhdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnV2hvIGRyYWZ0ZWQgdGhlIGFubmV4LCBhbmQgd2hlbiB3aWxsIGl0IGNpcmN1bGF0ZT8nLFxuICAgIHJlcGFpcjoge1xuICAgICAgcHJlZml4OiAnV2hvIGRyYWZ0ZWQgdGhlIGFubmV4LCBhbmQgJyxcbiAgICAgIGZhdWx0eTogJ2l0IHdpbGwgY2lyY3VsYXRlIHNvb24nLFxuICAgICAgc3VmZml4OiAnPycsXG4gICAgICBvcHRpb25zOiBbJ2NpcmN1bGF0ZSBpdCBzb29uJywgJ3doZW4gd2lsbCBpdCBjaXJjdWxhdGUnLCAnaWYgaXQgY2lyY3VsYXRlcyddLFxuICAgICAgY29ycmVjdEluZGV4OiAxLFxuICAgICAgcmVwYWlySGludDogJ0tlZXAgdGhlIHNlY29uZCBjbGF1c2UgaW4gSW50ZXJyb2dhdGl2ZSBtb29kLicsXG4gICAgfSxcbiAgICBleHBsYW5hdGlvbjogJ0NvbnNpc3RlbnQgSW50ZXJyb2dhdGl2ZSBrZWVwcyBib3RoIGNsYXVzZXMgYXMgcXVlc3Rpb25zLicsXG4gICAgdGllcjogMixcbiAgfSxcblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBUSUVSIDMgXHUyMDE0IEFEVkFOQ0VEIE5VQU5DRSAmIFRSSUNLWSBTSElGVFNcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAge1xuICAgIGlkOiAnc3ViLTUnLFxuICAgIHNlcmlhbDogJ0RJUC01MDEnLFxuICAgIG9yaWdpbjogJ0hJR0ggQ0hBTkNFUlknLFxuICAgIG1vb2Q6ICdzdWJqdW5jdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnVGhlIGVudm95IGFjdGVkIGFzIHRob3VnaCB0aGUgdHJlYXR5IHdlcmUgYWxyZWFkeSBzaWduZWQuJyxcbiAgICBleHBsYW5hdGlvbjogJ1wiQXMgdGhvdWdoLi4uIHdlcmVcIiBzaWduYWxzIGEgY29udHJhcnktdG8tZmFjdCBTdWJqdW5jdGl2ZS4nLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Nvbi01JyxcbiAgICBzZXJpYWw6ICdESVAtNTAyJyxcbiAgICBvcmlnaW46ICdNQVJJVElNRSBERVNLJyxcbiAgICBtb29kOiAnY29uZGl0aW9uYWwnLFxuICAgIGNsZWFuVGV4dDogJ1Nob3VsZCBmb2cgZGVsYXkgdGhlIGZlcnJ5LCB0aGUgYnJpZWZpbmcgd2lsbCBzdGFydCBhdCBuaW5lLicsXG4gICAgZXhwbGFuYXRpb246ICdJbnZlcnRlZCBDb25kaXRpb25hbCAoXCJTaG91bGQgZm9nIGRlbGF5Li4uXCIpIGV4cHJlc3NlcyBhIHJlYWwgY29uZGl0aW9uLicsXG4gICAgdGllcjogMyxcbiAgfSxcbiAge1xuICAgIGlkOiAnaW1wLTQnLFxuICAgIHNlcmlhbDogJ0RJUC01MDMnLFxuICAgIG9yaWdpbjogJ0RJUExPTUFUSUMgUE9VQ0gnLFxuICAgIG1vb2Q6ICdpbXBlcmF0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdEbyBub3QgcmVsZWFzZSB0aGUgZHJhZnQgY29tbXVuaXF1XHUwMEU5IGJlZm9yZSB0aGUgYmVsbCByaW5ncy4nLFxuICAgIGV4cGxhbmF0aW9uOiAnTmVnYXRpdmUgY29tbWFuZHMgKFwiRG8gbm90IHJlbGVhc2UuLi5cIikgYXJlIEltcGVyYXRpdmUuJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbnQtNCcsXG4gICAgc2VyaWFsOiAnRElQLTUwNCcsXG4gICAgb3JpZ2luOiAnRU5WT1kgQlJJRUZJTkcnLFxuICAgIG1vb2Q6ICdpbnRlcnJvZ2F0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdDb3VsZCB0aGUgbm9ydGhlcm4gZW52b3kgYXR0ZW5kIHRoZSBldmVuaW5nIHJlY2VwdGlvbj8nLFxuICAgIGV4cGxhbmF0aW9uOiAnQSBwb2xpdGUgaW5xdWlyeSBlbmRpbmcgd2l0aCBhIHF1ZXN0aW9uIG1hcmsgaXMgSW50ZXJyb2dhdGl2ZS4nLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2luZC01JyxcbiAgICBzZXJpYWw6ICdESVAtNTA1JyxcbiAgICBvcmlnaW46ICdBUkNISVZFIExFREdFUicsXG4gICAgbW9vZDogJ2luZGljYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ0V2ZXJ5IGNsYXVzZSBpbiBzZWN0aW9uIHNpeCBjYXJyaWVzIHRoZSBjb3VuY2lsIHN0YW1wLicsXG4gICAgZXhwbGFuYXRpb246ICdJbmRpY2F0aXZlIG1ha2VzIGEgZGlyZWN0IGZhY3R1YWwgY2xhaW0uJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaXgtc3ViLTQnLFxuICAgIHNlcmlhbDogJ0RJUC01MDYnLFxuICAgIG9yaWdpbjogJ1RSRUFUWSBCT0FSRCcsXG4gICAgbW9vZDogJ3N1Ymp1bmN0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdJdCBpcyBlc3NlbnRpYWwgdGhhdCB0aGUgY291cmllciBhcnJpdmUgYmVmb3JlIHN1bnNldC4nLFxuICAgIHJlcGFpcjoge1xuICAgICAgcHJlZml4OiAnSXQgaXMgZXNzZW50aWFsIHRoYXQgdGhlIGNvdXJpZXIgJyxcbiAgICAgIGZhdWx0eTogJ2Fycml2ZXMnLFxuICAgICAgc3VmZml4OiAnIGJlZm9yZSBzdW5zZXQuJyxcbiAgICAgIG9wdGlvbnM6IFsnYXJyaXZlZCcsICdhcnJpdmUnLCAnaXMgYXJyaXZpbmcnXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMSxcbiAgICAgIHJlcGFpckhpbnQ6ICdBZnRlciBcIkl0IGlzIGVzc2VudGlhbCB0aGF0XCIsIFN1Ymp1bmN0aXZlIHVzZXMgYmFzZSB2ZXJiIFwiYXJyaXZlXCIuJyxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiAnTWFuZGF0aXZlIFN1Ymp1bmN0aXZlIGRyb3BzIHRoZSBcIi1zXCIgKFwidGhhdCB0aGUgY291cmllciBhcnJpdmVcIikuJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmaXgtaW1wLTMnLFxuICAgIHNlcmlhbDogJ0RJUC01MDcnLFxuICAgIG9yaWdpbjogJ1BSRVNTIERFU0snLFxuICAgIG1vb2Q6ICdpbXBlcmF0aXZlJyxcbiAgICBjbGVhblRleHQ6ICdUcmltIHRoZSBvcGVuaW5nIHBhcmFncmFwaCwgYW5kIGNsYXJpZnkgdGhlIGZpbmFsIHBsZWRnZS4nLFxuICAgIHJlcGFpcjoge1xuICAgICAgcHJlZml4OiAnVHJpbSB0aGUgb3BlbmluZyBwYXJhZ3JhcGgsIGFuZCAnLFxuICAgICAgZmF1bHR5OiAneW91IGNhbiBjbGFyaWZ5IHRoZSBmaW5hbCBwbGVkZ2UnLFxuICAgICAgc3VmZml4OiAnLicsXG4gICAgICBvcHRpb25zOiBbJ2NsYXJpZnkgdGhlIGZpbmFsIHBsZWRnZScsICd5b3UgY2xhcmlmaWVkIHRoZSBwbGVkZ2UnLCAnY2xhcmlmeWluZyB0aGUgcGxlZGdlJ10sXG4gICAgICBjb3JyZWN0SW5kZXg6IDAsXG4gICAgICByZXBhaXJIaW50OiAnS2VlcCBib3RoIGNsYXVzZXMgcGFyYWxsZWwgaW4gSW1wZXJhdGl2ZSBtb29kLicsXG4gICAgfSxcbiAgICBleHBsYW5hdGlvbjogJ0NvbnNpc3RlbnQgSW1wZXJhdGl2ZSBhdm9pZHMgbWl4aW5nIGNvbW1hbmRzIHdpdGggbW9kYWwgc3RhdGVtZW50cy4nLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZpeC1jb24tMicsXG4gICAgc2VyaWFsOiAnRElQLTUwOCcsXG4gICAgb3JpZ2luOiAnRklOQU5DRSBBVFRBQ0hcdTAwQzknLFxuICAgIG1vb2Q6ICdjb25kaXRpb25hbCcsXG4gICAgY2xlYW5UZXh0OiAnSWYgdGhlIHBvcnQgZXhwYW5kcywgcmVnaW9uYWwgZXhwb3J0cyBjb3VsZCBkb3VibGUgYnkgYXV0dW1uLicsXG4gICAgcmVwYWlyOiB7XG4gICAgICBwcmVmaXg6ICdJZiB0aGUgcG9ydCBleHBhbmRzLCByZWdpb25hbCBleHBvcnRzICcsXG4gICAgICBmYXVsdHk6ICdkb3VibGVkJyxcbiAgICAgIHN1ZmZpeDogJyBieSBhdXR1bW4uJyxcbiAgICAgIG9wdGlvbnM6IFsnY291bGQgZG91YmxlJywgJ2RvdWJsZSB0aGVtJywgJ3dlcmUgZG91YmxpbmcnXSxcbiAgICAgIGNvcnJlY3RJbmRleDogMCxcbiAgICAgIHJlcGFpckhpbnQ6ICdVc2UgYSBDb25kaXRpb25hbCBtb2RhbCAoXCJjb3VsZCBkb3VibGVcIikgdG8gbWF0Y2ggdGhlIFwiaWZcIiBjbGF1c2UuJyxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiAnQ29uZGl0aW9uYWwgbGlua3MgYSBwb3NzaWJsZSBjb25kaXRpb24gdG8gaXRzIHByb2plY3RlZCBvdXRjb21lLicsXG4gICAgdGllcjogMyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZml4LXN1Yi01JyxcbiAgICBzZXJpYWw6ICdESVAtNTA5JyxcbiAgICBvcmlnaW46ICdBTUJBU1NBRE9SIERFU0snLFxuICAgIG1vb2Q6ICdzdWJqdW5jdGl2ZScsXG4gICAgY2xlYW5UZXh0OiAnSWYgdGhlIGVudm95IHdlcmUgZmx1ZW50IGluIGJvdGggdG9uZ3VlcywgdGFsa3Mgd291bGQgbW92ZSBmYXN0ZXIuJyxcbiAgICByZXBhaXI6IHtcbiAgICAgIHByZWZpeDogJ0lmIHRoZSBlbnZveSAnLFxuICAgICAgZmF1bHR5OiAnd2FzJyxcbiAgICAgIHN1ZmZpeDogJyBmbHVlbnQgaW4gYm90aCB0b25ndWVzLCB0YWxrcyB3b3VsZCBtb3ZlIGZhc3Rlci4nLFxuICAgICAgb3B0aW9uczogWydpcycsICd3ZXJlJywgJ2hhcyBiZWVuJ10sXG4gICAgICBjb3JyZWN0SW5kZXg6IDEsXG4gICAgICByZXBhaXJIaW50OiAnSHlwb3RoZXRpY2FsIGNvbnRyYXJ5LXRvLWZhY3QgY2xhdXNlcyB0YWtlIFN1Ymp1bmN0aXZlIFwid2VyZVwiLicsXG4gICAgfSxcbiAgICBleHBsYW5hdGlvbjogJ1N1Ymp1bmN0aXZlIHVzZXMgXCJ3ZXJlXCIgd2l0aCBzaW5ndWxhciBzdWJqZWN0cyBpbiB1bnJlYWwgY29uZGl0aW9ucy4nLFxuICAgIHRpZXI6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ZpeC1pbXAtNCcsXG4gICAgc2VyaWFsOiAnRElQLTUxMCcsXG4gICAgb3JpZ2luOiAnQ0hBTkNFUlkgU0VBTCcsXG4gICAgbW9vZDogJ2ltcGVyYXRpdmUnLFxuICAgIGNsZWFuVGV4dDogJ0xvd2VyIHRoZSBicmFzcyBzd2l0Y2gsIGFuZCBjb25maXJtIHRoZSBncmVlbiBpbmRpY2F0b3IuJyxcbiAgICByZXBhaXI6IHtcbiAgICAgIHByZWZpeDogJ0xvd2VyIHRoZSBicmFzcyBzd2l0Y2gsIGFuZCAnLFxuICAgICAgZmF1bHR5OiAneW91IHNob3VsZCBjb25maXJtIHRoZSBncmVlbiBpbmRpY2F0b3InLFxuICAgICAgc3VmZml4OiAnLicsXG4gICAgICBvcHRpb25zOiBbJ2NvbmZpcm0gdGhlIGdyZWVuIGluZGljYXRvcicsICd5b3UgY29uZmlybWVkIGl0JywgJ3dlcmUgY29uZmlybWluZyBpdCddLFxuICAgICAgY29ycmVjdEluZGV4OiAwLFxuICAgICAgcmVwYWlySGludDogJ0tlZXAgYm90aCBzdGVwcyBpbiBjbGVhbiBJbXBlcmF0aXZlIG1vb2QuJyxcbiAgICB9LFxuICAgIGV4cGxhbmF0aW9uOiAnQ29uc2lzdGVudCBJbXBlcmF0aXZlIGtlZXBzIGluc3RydWN0aW9ucyBjcmlzcCBhbmQgdW5hbWJpZ3VvdXMuJyxcbiAgICB0aWVyOiAzLFxuICB9LFxuXTtcblxuZnVuY3Rpb24gc2h1ZmZsZTxUPihhcnI6IFRbXSk6IFRbXSB7XG4gIGNvbnN0IGNvcHkgPSBbLi4uYXJyXTtcbiAgZm9yIChsZXQgaSA9IGNvcHkubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICBbY29weVtpXSwgY29weVtqXV0gPSBbY29weVtqXSwgY29weVtpXV07XG4gIH1cbiAgcmV0dXJuIGNvcHk7XG59XG5cbmV4cG9ydCBjbGFzcyBEaXNwYXRjaERlY2sge1xuICBwcml2YXRlIHVzZWRJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSBkZWFsdENvdW50ID0gMDtcblxuICByZXNldCgpOiB2b2lkIHtcbiAgICB0aGlzLnVzZWRJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmRlYWx0Q291bnQgPSAwO1xuICB9XG5cbiAgbmV4dChzaGlmdDogbnVtYmVyKTogRGlzcGF0Y2hDYXJkIHtcbiAgICB0aGlzLmRlYWx0Q291bnQgKz0gMTtcblxuICAgIC8vIEZpcnN0IDIgZGlzcGF0Y2hlcyBvZiBhIG5ldyBnYW1lIGFyZSBjbGVhbiBUaWVyLTEgY2FyZHMgc28gcGxheWVycyBpbW1lZGlhdGVseSBmZWVsIHRoZSBjaXJjdWl0IHJvdXRpbmdcbiAgICBjb25zdCBmb3JjZUNsZWFuID0gdGhpcy5kZWFsdENvdW50IDw9IDI7XG4gICAgLy8gM3JkIGRpc3BhdGNoIGludHJvZHVjZXMgQnJva2VuIE1vb2QtU2hpZnQgUmVwYWlyIVxuICAgIGNvbnN0IGZvcmNlUmVwYWlyID0gdGhpcy5kZWFsdENvdW50ID09PSAzO1xuXG4gICAgY29uc3QgbWF4VGllciA9IHNoaWZ0ID09PSAxID8gMSA6IHNoaWZ0ID09PSAyID8gMiA6IDM7XG4gICAgbGV0IHBvb2wgPSBESVNQQVRDSF9CQU5LLmZpbHRlcihcbiAgICAgIChjKSA9PiBjLnRpZXIgPD0gbWF4VGllciAmJiAhdGhpcy51c2VkSWRzLmhhcyhjLmlkKSxcbiAgICApO1xuXG4gICAgaWYgKHBvb2wubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnVzZWRJZHMuY2xlYXIoKTtcbiAgICAgIHBvb2wgPSBESVNQQVRDSF9CQU5LLmZpbHRlcigoYykgPT4gYy50aWVyIDw9IG1heFRpZXIpO1xuICAgIH1cblxuICAgIGxldCBjYW5kaWRhdGVzID0gcG9vbDtcbiAgICBpZiAoZm9yY2VDbGVhbikge1xuICAgICAgY29uc3QgY2xlYW5Qb29sID0gcG9vbC5maWx0ZXIoKGMpID0+ICFjLnJlcGFpcik7XG4gICAgICBpZiAoY2xlYW5Qb29sLmxlbmd0aCA+IDApIGNhbmRpZGF0ZXMgPSBjbGVhblBvb2w7XG4gICAgfSBlbHNlIGlmIChmb3JjZVJlcGFpcikge1xuICAgICAgY29uc3QgcmVwYWlyUG9vbCA9IHBvb2wuZmlsdGVyKChjKSA9PiBCb29sZWFuKGMucmVwYWlyKSk7XG4gICAgICBpZiAocmVwYWlyUG9vbC5sZW5ndGggPiAwKSBjYW5kaWRhdGVzID0gcmVwYWlyUG9vbDtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU2hpZnQgMTogfjM1JSByZXBhaXIsIFNoaWZ0IDI6IH41MCUgcmVwYWlyLCBTaGlmdCAzKzogfjYwJSByZXBhaXJcbiAgICAgIGNvbnN0IHdhbnRSZXBhaXIgPVxuICAgICAgICBNYXRoLnJhbmRvbSgpIDwgKHNoaWZ0ID09PSAxID8gMC4zNSA6IHNoaWZ0ID09PSAyID8gMC41IDogMC42KTtcbiAgICAgIGNvbnN0IGZpbHRlcmVkID0gcG9vbC5maWx0ZXIoKGMpID0+IEJvb2xlYW4oYy5yZXBhaXIpID09PSB3YW50UmVwYWlyKTtcbiAgICAgIGlmIChmaWx0ZXJlZC5sZW5ndGggPiAwKSBjYW5kaWRhdGVzID0gZmlsdGVyZWQ7XG4gICAgfVxuXG4gICAgY29uc3QgcGlja2VkID0gc2h1ZmZsZShjYW5kaWRhdGVzKVswXTtcbiAgICB0aGlzLnVzZWRJZHMuYWRkKHBpY2tlZC5pZCk7XG4gICAgcmV0dXJuIHBpY2tlZDtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgTW9vZE1ldGEsIFZlcmJNb29kIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgTU9PRFM6IE1vb2RNZXRhW10gPSBbXG4gIHtcbiAgICBpZDogJ2luZGljYXRpdmUnLFxuICAgIGluZGV4OiAwLFxuICAgIGxhYmVsOiAnSU5ESUNBVElWRScsXG4gICAgc2hvcnRIaW50OiAnRmFjdHMgJiBTdGF0ZW1lbnRzJyxcbiAgICBleGFtcGxlOiAnVGhlIGVudm95IGFycml2ZWQgYXQgZGF3bi4nLFxuICAgIGtleUhpbnQ6ICcxJyxcbiAgICBjb2xvckhleDogJyMyQjVCODQnLFxuICAgIGdsb3dIZXg6ICcjNjRCNUY2JyxcbiAgICBjb2xvckludDogMHgyYjViODQsXG4gICAgZ2xvd0ludDogMHg2NGI1ZjYsXG4gICAgYmFkZ2VCZzogJyMxRDNFNUMnLFxuICAgIHZhbHZlUGF0aDogWzAsIDAsIG51bGwsIG51bGxdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdpbXBlcmF0aXZlJyxcbiAgICBpbmRleDogMSxcbiAgICBsYWJlbDogJ0lNUEVSQVRJVkUnLFxuICAgIHNob3J0SGludDogJ0NvbW1hbmRzICYgUmVxdWVzdHMnLFxuICAgIGV4YW1wbGU6ICdEZWxpdmVyIHRoZSB0cmVhdHkgbm93LicsXG4gICAga2V5SGludDogJzInLFxuICAgIGNvbG9ySGV4OiAnIzlFMkEyQicsXG4gICAgZ2xvd0hleDogJyNGRjcwNzAnLFxuICAgIGNvbG9ySW50OiAweDllMmEyYixcbiAgICBnbG93SW50OiAweGZmNzA3MCxcbiAgICBiYWRnZUJnOiAnIzZCMUQxRScsXG4gICAgdmFsdmVQYXRoOiBbMCwgMSwgMCwgbnVsbF0sXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ludGVycm9nYXRpdmUnLFxuICAgIGluZGV4OiAyLFxuICAgIGxhYmVsOiAnSU5URVJST0dBVElWRScsXG4gICAgc2hvcnRIaW50OiAnUXVlc3Rpb25zJyxcbiAgICBleGFtcGxlOiAnRGlkIHRoZSBjb3VuY2lsIHNpZ24gaXQ/JyxcbiAgICBrZXlIaW50OiAnMycsXG4gICAgY29sb3JIZXg6ICcjQjg4NjBCJyxcbiAgICBnbG93SGV4OiAnI0ZGRDU0RicsXG4gICAgY29sb3JJbnQ6IDB4Yjg4NjBiLFxuICAgIGdsb3dJbnQ6IDB4ZmZkNTRmLFxuICAgIGJhZGdlQmc6ICcjN0E1OTA3JyxcbiAgICB2YWx2ZVBhdGg6IFswLCAxLCAxLCBudWxsXSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY29uZGl0aW9uYWwnLFxuICAgIGluZGV4OiAzLFxuICAgIGxhYmVsOiAnQ09ORElUSU9OQUwnLFxuICAgIHNob3J0SGludDogJ0lmLVRoZW4gJiBDYXVzZScsXG4gICAgZXhhbXBsZTogJ0lmIHBvcnRzIG9wZW4sIHRyYWRlIHdpbGwgcmlzZS4nLFxuICAgIGtleUhpbnQ6ICc0JyxcbiAgICBjb2xvckhleDogJyMxRTZCNTInLFxuICAgIGdsb3dIZXg6ICcjNENFMEE4JyxcbiAgICBjb2xvckludDogMHgxZTZiNTIsXG4gICAgZ2xvd0ludDogMHg0Y2UwYTgsXG4gICAgYmFkZ2VCZzogJyMxNDRBMzgnLFxuICAgIHZhbHZlUGF0aDogWzEsIG51bGwsIG51bGwsIDBdLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzdWJqdW5jdGl2ZScsXG4gICAgaW5kZXg6IDQsXG4gICAgbGFiZWw6ICdTVUJKVU5DVElWRScsXG4gICAgc2hvcnRIaW50OiAnV2lzaGVzICYgXCJJZiBJIFdlcmVcIicsXG4gICAgZXhhbXBsZTogJ0lmIEkgd2VyZSBlbnZveSwgSSB3b3VsZCBzaWduLicsXG4gICAga2V5SGludDogJzUnLFxuICAgIGNvbG9ySGV4OiAnIzVFM0E4NycsXG4gICAgZ2xvd0hleDogJyNCQThDRkYnLFxuICAgIGNvbG9ySW50OiAweDVlM2E4NyxcbiAgICBnbG93SW50OiAweGJhOGNmZixcbiAgICBiYWRnZUJnOiAnIzQxMjY2MScsXG4gICAgdmFsdmVQYXRoOiBbMSwgbnVsbCwgbnVsbCwgMV0sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgTU9PRF9CWV9JRDogUmVjb3JkPFZlcmJNb29kLCBNb29kTWV0YT4gPSB7XG4gIGluZGljYXRpdmU6IE1PT0RTWzBdLFxuICBpbXBlcmF0aXZlOiBNT09EU1sxXSxcbiAgaW50ZXJyb2dhdGl2ZTogTU9PRFNbMl0sXG4gIGNvbmRpdGlvbmFsOiBNT09EU1szXSxcbiAgc3VianVuY3RpdmU6IE1PT0RTWzRdLFxufTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ3BhcGVyX3NsaWRlJ1xuICB8ICdicmFzc19jbGljaydcbiAgfCAnc3RhbXBfdGh1ZCdcbiAgfCAncm91dGVfY2hpbWUnXG4gIHwgJ3JlcGFpcl9zbmFwJ1xuICB8ICdtaXNyb3V0ZV9idXp6J1xuICB8ICdyZWNlc3NfYmVsbCc7XG5cbmNvbnN0IEFVRElPX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtX2VtYmFzc3k6ICdhc3NldHMvYXVkaW8vYmdtX2VtYmFzc3kubXAzJyxcbiAgcGFwZXJfc2xpZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3BhcGVyX3NsaWRlLndhdicsXG4gIGJyYXNzX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9icmFzc19jbGljay53YXYnLFxuICBzdGFtcF90aHVkOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGFtcF90aHVkLndhdicsXG4gIHJvdXRlX2NoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9yb3V0ZV9jaGltZS53YXYnLFxuICByZXBhaXJfc25hcDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVwYWlyX3NuYXAud2F2JyxcbiAgbWlzcm91dGVfYnV6ejogJ2Fzc2V0cy9hdWRpby9zZnhfbWlzcm91dGVfYnV6ei53YXYnLFxuICByZWNlc3NfYmVsbDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVjZXNzX2JlbGwud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBFbWJhc3N5QXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsb2FkaW5nUHJvbWlzZTogUHJvbWlzZTx2b2lkPiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2Vudm95c19tb29kX2NpcmN1aXRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGluZ1Byb21pc2UpIHtcbiAgICAgIHRoaXMubG9hZGluZ1Byb21pc2UgPSB0aGlzLm1hbmFnZXJcbiAgICAgICAgLmxvYWQoQVVESU9fVFJBQ0tTKVxuICAgICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbV9lbWJhc3N5Jywge1xuICAgICAgICAgICAgICBsb29wOiB0cnVlLFxuICAgICAgICAgICAgICB2b2x1bWU6IDAuMzQsXG4gICAgICAgICAgICAgIGZhZGVNczogNjAwLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIC8vIElnbm9yZSBhdWRpbyBkZWNvZGUgZmFpbHVyZXMgaW4gaGVhZGxlc3Mvb2ZmbGluZSBlbnZpcm9ubWVudHNcbiAgICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbV9lbWJhc3N5Jywge1xuICAgICAgICBsb29wOiB0cnVlLFxuICAgICAgICB2b2x1bWU6IDAuMzQsXG4gICAgICAgIGZhZGVNczogNTAwLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgdm9sdW1lID0gMC43OCwgaml0dGVyID0gMC4wMyk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgdm9sdW1lLCBqaXR0ZXIgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IE1PT0RfQllfSUQgfSBmcm9tICcuLi9kYXRhL21vb2RzJztcbmltcG9ydCB0eXBlIHsgVmFsdmVTdGF0ZXMsIFZlcmJNb29kIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG4vKipcbiAqIFJlc29sdmVzIHdoaWNoIFZlcmIgTW9vZCBjaGFubmVsIGlzIGN1cnJlbnRseSBjb25uZWN0ZWQgZnJvbSB0aGUgSW50YWtlIHBvcnRcbiAqIHRocm91Z2ggdGhlIDQgYmluYXJ5IGJyYXNzIGRpdmVydGVyIHZhbHZlcyAoSjAuLkozKTpcbiAqXG4gKiAgSW50YWtlIC0+IEowXG4gKiAgICBKMCA9IDAgLT4gSjFcbiAqICAgICAgSjEgPSAwIC0+IGluZGljYXRpdmUgKGNoIDApXG4gKiAgICAgIEoxID0gMSAtPiBKMlxuICogICAgICAgIEoyID0gMCAtPiBpbXBlcmF0aXZlIChjaCAxKVxuICogICAgICAgIEoyID0gMSAtPiBpbnRlcnJvZ2F0aXZlIChjaCAyKVxuICogICAgSjAgPSAxIC0+IEozXG4gKiAgICAgIEozID0gMCAtPiBjb25kaXRpb25hbCAoY2ggMylcbiAqICAgICAgSjMgPSAxIC0+IHN1Ymp1bmN0aXZlIChjaCA0KVxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVzb2x2ZUNvbm5lY3RlZE1vb2QodjogVmFsdmVTdGF0ZXMpOiBWZXJiTW9vZCB7XG4gIGlmICh2LmowID09PSAwKSB7XG4gICAgaWYgKHYuajEgPT09IDApIHJldHVybiAnaW5kaWNhdGl2ZSc7XG4gICAgcmV0dXJuIHYuajIgPT09IDAgPyAnaW1wZXJhdGl2ZScgOiAnaW50ZXJyb2dhdGl2ZSc7XG4gIH1cbiAgcmV0dXJuIHYuajMgPT09IDAgPyAnY29uZGl0aW9uYWwnIDogJ3N1Ymp1bmN0aXZlJztcbn1cblxuLyoqXG4gKiBVcGRhdGVzIG9ubHkgdGhlIHZhbHZlcyBhbG9uZyB0aGUgcGF0aCB0byB0aGUgcmVxdWVzdGVkIG1vb2QgY2hhbm5lbCxcbiAqIHByZXNlcnZpbmcgdW5yZWxhdGVkIHZhbHZlIHBvc2l0aW9ucyBmb3IgYXV0aGVudGljIG1lY2hhbmljYWwgZmVlbC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGFsaWduVmFsdmVzVG9Nb29kKFxuICBjdXJyZW50OiBWYWx2ZVN0YXRlcyxcbiAgbW9vZDogVmVyYk1vb2QsXG4pOiBWYWx2ZVN0YXRlcyB7XG4gIGNvbnN0IHBhdGggPSBNT09EX0JZX0lEW21vb2RdLnZhbHZlUGF0aDtcbiAgcmV0dXJuIHtcbiAgICBqMDogcGF0aFswXSxcbiAgICBqMTogcGF0aFsxXSAhPT0gbnVsbCA/IHBhdGhbMV0gOiBjdXJyZW50LmoxLFxuICAgIGoyOiBwYXRoWzJdICE9PSBudWxsID8gcGF0aFsyXSA6IGN1cnJlbnQuajIsXG4gICAgajM6IHBhdGhbM10gIT09IG51bGwgPyBwYXRoWzNdIDogY3VycmVudC5qMyxcbiAgfTtcbn1cblxuLyoqXG4gKiBSZXR1cm5zIHRoZSBvcmRlcmVkIHNlcXVlbmNlIG9mIG5vZGUgSURzIGFsb25nIHRoZSBhY3RpdmUgY2lyY3VpdCBwYXRoOlxuICogJ2ludGFrZScgLT4gJ2owJyAtPiAuLi4gLT4gJ2NoXzxpbmRleD4nXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBnZXRBY3RpdmVOb2RlUGF0aCh2OiBWYWx2ZVN0YXRlcyk6IHN0cmluZ1tdIHtcbiAgY29uc3QgcGF0aCA9IFsnaW50YWtlJywgJ2owJ107XG4gIGlmICh2LmowID09PSAwKSB7XG4gICAgcGF0aC5wdXNoKCdqMScpO1xuICAgIGlmICh2LmoxID09PSAwKSB7XG4gICAgICBwYXRoLnB1c2goJ2NoXzAnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgcGF0aC5wdXNoKCdqMicpO1xuICAgICAgcGF0aC5wdXNoKHYuajIgPT09IDAgPyAnY2hfMScgOiAnY2hfMicpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBwYXRoLnB1c2goJ2ozJyk7XG4gICAgcGF0aC5wdXNoKHYuajMgPT09IDAgPyAnY2hfMycgOiAnY2hfNCcpO1xuICB9XG4gIHJldHVybiBwYXRoO1xufVxuIiwgImltcG9ydCB7IE1PT0RTLCBNT09EX0JZX0lEIH0gZnJvbSAnLi4vZGF0YS9tb29kcyc7XG5pbXBvcnQgdHlwZSB7XG4gIEFjdGl2ZURpc3BhdGNoLFxuICBGZWVkYmFja01lc3NhZ2UsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBWZXJiTW9vZCxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydDogKCkgPT4gdm9pZDtcbiAgb25PcGVuUmVwYWlyOiAoKSA9PiB2b2lkO1xuICBvbkFwcGx5UmVwYWlyOiAob3B0aW9uSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25UcmFuc21pdDogKCkgPT4gdm9pZDtcbiAgb25UcmlnZ2VyUmVjZXNzOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0TW9vZFF1aWNrOiAobW9vZDogVmVyYk1vb2QpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBFbWJhc3N5SHVkIHtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IEh1ZENhbGxiYWNrcztcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGdhbWVvdmVyT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcGxheUFnYWluQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHRvcEh1ZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2hpZnRCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc2NvcmVWYWx1ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYmVzdFZhbHVlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdHJlYWtCYWRnZTogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdXNwaWNpb25GaWxsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdXNwaWNpb25QY3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1c3BpY2lvblN0YXR1czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VzcGljaW9uQmFyV3JhcDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdGFtcHNSb3c6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YW1wQm9udXNMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVjZXNzQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWNlc3NMYWJlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBkZXNrTGVmdFBhbmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBkaXNwYXRjaENhcmRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlzcGF0Y2hTZXJpYWxFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlzcGF0Y2hPcmlnaW5FbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmF1bHRSaWJib25FbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlzcGF0Y2hCb2R5RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlcGFpckRyYXdlckVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmFuc21pdEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdHJhbnNtaXRNb29kTGFiZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrQmFubmVyRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrVGl0bGVFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tEZXRhaWxFbDogSFRNTEVsZW1lbnQ7XG5cbiAgLy8gU3VtbWFyeSBmaWVsZHNcbiAgcHJpdmF0ZSBzdW1TY29yZUVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1CZXN0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bUNsZWFyZWRFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtQWNjdXJhY3lFbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtU3RhbXBzRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNoaWZ0RWw6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgbGFzdENhcmRSZW5kZXJLZXkgPSAnJztcbiAgcHJpdmF0ZSBsYXN0U2NyZWVuOiBzdHJpbmcgPSAnJztcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSB0aGlzLnJlcSgndGl0bGUtb3ZlcmxheScpO1xuICAgIHRoaXMuc3RhcnRCdG4gPSB0aGlzLnJlcSgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkgPSB0aGlzLnJlcSgnZ2FtZW92ZXItb3ZlcmxheScpO1xuICAgIHRoaXMucGxheUFnYWluQnRuID0gdGhpcy5yZXEoJ2J0bi1wbGF5LWFnYWluJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLnRvcEh1ZCA9IHRoaXMucmVxKCd0b3AtaHVkJyk7XG4gICAgdGhpcy5zaGlmdEJhZGdlID0gdGhpcy5yZXEoJ2h1ZC1zaGlmdCcpO1xuICAgIHRoaXMuc2NvcmVWYWx1ZSA9IHRoaXMucmVxKCdodWQtc2NvcmUnKTtcbiAgICB0aGlzLmJlc3RWYWx1ZSA9IHRoaXMucmVxKCdodWQtYmVzdCcpO1xuICAgIHRoaXMuc3RyZWFrQmFkZ2UgPSB0aGlzLnJlcSgnaHVkLXN0cmVhaycpO1xuXG4gICAgdGhpcy5zdXNwaWNpb25GaWxsID0gdGhpcy5yZXEoJ3N1c3BpY2lvbi1maWxsJyk7XG4gICAgdGhpcy5zdXNwaWNpb25QY3QgPSB0aGlzLnJlcSgnc3VzcGljaW9uLXBjdCcpO1xuICAgIHRoaXMuc3VzcGljaW9uU3RhdHVzID0gdGhpcy5yZXEoJ3N1c3BpY2lvbi1zdGF0dXMnKTtcbiAgICB0aGlzLnN1c3BpY2lvbkJhcldyYXAgPSB0aGlzLnJlcSgnc3VzcGljaW9uLXdyYXAnKTtcblxuICAgIHRoaXMuc3RhbXBzUm93ID0gdGhpcy5yZXEoJ3N0YW1wcy1yb3cnKTtcbiAgICB0aGlzLnN0YW1wQm9udXNMYWJlbCA9IHRoaXMucmVxKCdzdGFtcC1ib251cycpO1xuICAgIHRoaXMucmVjZXNzQnRuID0gdGhpcy5yZXEoJ2J0bi1yZWNlc3MnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJlY2Vzc0xhYmVsID0gdGhpcy5yZXEoJ3JlY2Vzcy1sYWJlbCcpO1xuICAgIHRoaXMubXV0ZUJ0biA9IHRoaXMucmVxKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5kZXNrTGVmdFBhbmVsID0gdGhpcy5yZXEoJ2Rlc2stbGVmdC1wYW5lbCcpO1xuICAgIHRoaXMuZGlzcGF0Y2hDYXJkRWwgPSB0aGlzLnJlcSgnZGlzcGF0Y2gtY2FyZCcpO1xuICAgIHRoaXMuZGlzcGF0Y2hTZXJpYWxFbCA9IHRoaXMucmVxKCdkaXNwYXRjaC1zZXJpYWwnKTtcbiAgICB0aGlzLmRpc3BhdGNoT3JpZ2luRWwgPSB0aGlzLnJlcSgnZGlzcGF0Y2gtb3JpZ2luJyk7XG4gICAgdGhpcy5mYXVsdFJpYmJvbkVsID0gdGhpcy5yZXEoJ2ZhdWx0LXJpYmJvbicpO1xuICAgIHRoaXMuZGlzcGF0Y2hCb2R5RWwgPSB0aGlzLnJlcSgnZGlzcGF0Y2gtYm9keScpO1xuICAgIHRoaXMucmVwYWlyRHJhd2VyRWwgPSB0aGlzLnJlcSgncmVwYWlyLWRyYXdlcicpO1xuICAgIHRoaXMudHJhbnNtaXRCdG4gPSB0aGlzLnJlcSgnYnRuLXRyYW5zbWl0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50cmFuc21pdE1vb2RMYWJlbCA9IHRoaXMucmVxKCd0cmFuc21pdC1tb29kLWxhYmVsJyk7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lckVsID0gdGhpcy5yZXEoJ2ZlZWRiYWNrLWJhbm5lcicpO1xuICAgIHRoaXMuZmVlZGJhY2tUaXRsZUVsID0gdGhpcy5yZXEoJ2ZlZWRiYWNrLXRpdGxlJyk7XG4gICAgdGhpcy5mZWVkYmFja0RldGFpbEVsID0gdGhpcy5yZXEoJ2ZlZWRiYWNrLWRldGFpbCcpO1xuXG4gICAgdGhpcy5zdW1TY29yZUVsID0gdGhpcy5yZXEoJ3N1bS1zY29yZScpO1xuICAgIHRoaXMuc3VtQmVzdEVsID0gdGhpcy5yZXEoJ3N1bS1iZXN0Jyk7XG4gICAgdGhpcy5zdW1DbGVhcmVkRWwgPSB0aGlzLnJlcSgnc3VtLWNsZWFyZWQnKTtcbiAgICB0aGlzLnN1bUFjY3VyYWN5RWwgPSB0aGlzLnJlcSgnc3VtLWFjY3VyYWN5Jyk7XG4gICAgdGhpcy5zdW1TdGFtcHNFbCA9IHRoaXMucmVxKCdzdW0tc3RhbXBzJyk7XG4gICAgdGhpcy5zdW1TaGlmdEVsID0gdGhpcy5yZXEoJ3N1bS1zaGlmdCcpO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXJUaXRsZU1vb2RLZXkoKTtcbiAgICB0aGlzLnVwZGF0ZVBvaW50ZXJDb3B5KCk7XG4gIH1cblxuICBwcml2YXRlIHJlcShpZDogc3RyaW5nKTogSFRNTEVsZW1lbnQge1xuICAgIGNvbnN0IGVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICAgIGlmICghZWwpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBIVUQgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydCgpO1xuICAgIH0pO1xuICAgIC8vIEFsbG93IHRhcHBpbmcgYW55d2hlcmUgb24gdGl0bGUgb3ZlcmxheSB0byBzdGFydCBjbGVhbmx5XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnBsYXlBZ2FpbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnRyYW5zbWl0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25UcmFuc21pdCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZWNlc3NCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRyaWdnZXJSZWNlc3MoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5mYXVsdFJpYmJvbkVsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25PcGVuUmVwYWlyKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlTW9vZEtleSgpOiB2b2lkIHtcbiAgICBjb25zdCBzdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1tb29kLXN0cmlwJyk7XG4gICAgaWYgKCFzdHJpcCkgcmV0dXJuO1xuICAgIHN0cmlwLmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgbSBvZiBNT09EUykge1xuICAgICAgY29uc3QgcGlsbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgcGlsbC5jbGFzc05hbWUgPSAnbW9vZC1waWxsJztcbiAgICAgIHBpbGwuc3R5bGUuYm9yZGVyQ29sb3IgPSBtLmdsb3dIZXg7XG4gICAgICBwaWxsLnN0eWxlLmJhY2tncm91bmQgPSBtLmJhZGdlQmc7XG4gICAgICBwaWxsLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cIm1vb2QtZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7bS5nbG93SGV4fVwiPjwvc3Bhbj48c3BhbiBjbGFzcz1cIm1vb2QtcGlsbC1uYW1lXCI+JHttLmxhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cIm1vb2QtcGlsbC1oaW50XCI+JHttLnNob3J0SGludH08L3NwYW4+YDtcbiAgICAgIHN0cmlwLmFwcGVuZENoaWxkKHBpbGwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUG9pbnRlckNvcHkoKTogdm9pZCB7XG4gICAgY29uc3QgY29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGNvbnN0IGhpbnRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1jb250cm9sLWhpbnQnKTtcbiAgICBpZiAoaGludEVsKSB7XG4gICAgICBoaW50RWwudGV4dENvbnRlbnQgPSBjb2Fyc2VcbiAgICAgICAgPyAnVGFwIGJyYXNzIHZhbHZlcyBvciBtb29kIGNoYW5uZWxzIHRvIHJvdXRlIFx1MjAyMiBUYXAgaGlnaGxpZ2h0ZWQgY2xhdXNlcyB0byByZXBhaXIgc2hpZnRzJ1xuICAgICAgICA6ICdDbGljayBicmFzcyB2YWx2ZXMgb3IgbW9vZCBjaGFubmVscyAoS2V5cyAxXHUyMDEzNSkgdG8gcm91dGUgXHUyMDIyIENsaWNrIGhpZ2hsaWdodGVkIGNsYXVzZXMgdG8gcmVwYWlyIHNoaWZ0cyc7XG4gICAgfVxuICB9XG5cbiAgc2V0UmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhcnRCdG4udGV4dENvbnRlbnQgPSAnQkVHSU4gQlJJRUZJTkcnO1xuICB9XG5cbiAgcmVuZGVyKHN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCwgZmVlZGJhY2s6IEZlZWRiYWNrTWVzc2FnZSB8IG51bGwpOiB2b2lkIHtcbiAgICAvLyBTY3JlZW4gdmlzaWJpbGl0eVxuICAgIGlmIChzdGF0ZS5zY3JlZW4gIT09IHRoaXMubGFzdFNjcmVlbikge1xuICAgICAgdGhpcy5sYXN0U2NyZWVuID0gc3RhdGUuc2NyZWVuO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAgICdoaWRkZW4nLFxuICAgICAgICBzdGF0ZS5zY3JlZW4gIT09ICdnYW1lb3ZlcicsXG4gICAgICApO1xuICAgICAgdGhpcy50b3BIdWQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKTtcbiAgICAgIHRoaXMuZGVza0xlZnRQYW5lbC5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgICAnaGlkZGVuJyxcbiAgICAgICAgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycsXG4gICAgICApO1xuXG4gICAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIGNvbnN0IGFjYyA9XG4gICAgICAgICAgc3RhdGUuYXR0ZW1wdHMgPiAwXG4gICAgICAgICAgICA/IE1hdGgucm91bmQoKHN0YXRlLmNsZWFyZWQgLyBzdGF0ZS5hdHRlbXB0cykgKiAxMDApXG4gICAgICAgICAgICA6IDA7XG4gICAgICAgIHRoaXMuc3VtU2NvcmVFbC50ZXh0Q29udGVudCA9IHN0YXRlLnNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgICAgIHRoaXMuc3VtQmVzdEVsLnRleHRDb250ZW50ID0gc3RhdGUuYmVzdFNjb3JlLnRvTG9jYWxlU3RyaW5nKCk7XG4gICAgICAgIHRoaXMuc3VtQ2xlYXJlZEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmNsZWFyZWQpO1xuICAgICAgICB0aGlzLnN1bUFjY3VyYWN5RWwudGV4dENvbnRlbnQgPSBgJHthY2N9JWA7XG4gICAgICAgIHRoaXMuc3VtU3RhbXBzRWwudGV4dENvbnRlbnQgPSBgJHtzdGF0ZS5zdGFtcHN9IC8gNWA7XG4gICAgICAgIHRoaXMuc3VtU2hpZnRFbC50ZXh0Q29udGVudCA9IGBTSElGVCAke3N0YXRlLnNoaWZ0fWA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVG9wIEhVRCBzdGF0c1xuICAgIHRoaXMuc2hpZnRCYWRnZS50ZXh0Q29udGVudCA9IGBTSElGVCAke3N0YXRlLnNoaWZ0fWA7XG4gICAgdGhpcy5zY29yZVZhbHVlLnRleHRDb250ZW50ID0gc3RhdGUuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLmJlc3RWYWx1ZS50ZXh0Q29udGVudCA9IHN0YXRlLmJlc3RTY29yZS50b0xvY2FsZVN0cmluZygpO1xuXG4gICAgaWYgKHN0YXRlLnN0cmVhayA+PSAyKSB7XG4gICAgICB0aGlzLnN0cmVha0JhZGdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdHJlYWtCYWRnZS50ZXh0Q29udGVudCA9IGAke3N0YXRlLnN0cmVha31cdTAwRDcgU1RSRUFLYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdHJlYWtCYWRnZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBTdXNwaWNpb24gbWV0ZXJcbiAgICBjb25zdCBzdXNwID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGF0ZS5zdXNwaWNpb24pKTtcbiAgICB0aGlzLnN1c3BpY2lvbkZpbGwuc3R5bGUud2lkdGggPSBgJHtzdXNwLnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5zdXNwaWNpb25QY3QudGV4dENvbnRlbnQgPSBgJHtNYXRoLnJvdW5kKHN1c3ApfSVgO1xuXG4gICAgbGV0IHN0YXR1c1RleHQgPSAnQ0FMTSc7XG4gICAgbGV0IHN0YXR1c0NsYXNzID0gJ2NhbG0nO1xuICAgIGlmIChzdGF0ZS5yZWNlc3NUaW1lTGVmdCA+IDApIHtcbiAgICAgIHN0YXR1c1RleHQgPSBgUkVDRVNTICR7TWF0aC5jZWlsKHN0YXRlLnJlY2Vzc1RpbWVMZWZ0KX1zYDtcbiAgICAgIHN0YXR1c0NsYXNzID0gJ3JlY2Vzcyc7XG4gICAgfSBlbHNlIGlmIChzdXNwID49IDc1KSB7XG4gICAgICBzdGF0dXNUZXh0ID0gJ0NSSVRJQ0FMJztcbiAgICAgIHN0YXR1c0NsYXNzID0gJ2NyaXRpY2FsJztcbiAgICB9IGVsc2UgaWYgKHN1c3AgPj0gNDUpIHtcbiAgICAgIHN0YXR1c1RleHQgPSAnVEVOU0UnO1xuICAgICAgc3RhdHVzQ2xhc3MgPSAndGVuc2UnO1xuICAgIH0gZWxzZSBpZiAoc3VzcCA+PSAyMCkge1xuICAgICAgc3RhdHVzVGV4dCA9ICdHVUFSREVEJztcbiAgICAgIHN0YXR1c0NsYXNzID0gJ2d1YXJkZWQnO1xuICAgIH1cbiAgICB0aGlzLnN1c3BpY2lvblN0YXR1cy50ZXh0Q29udGVudCA9IHN0YXR1c1RleHQ7XG4gICAgdGhpcy5zdXNwaWNpb25CYXJXcmFwLmRhdGFzZXQubGV2ZWwgPSBzdGF0dXNDbGFzcztcblxuICAgIC8vIEVtYmFzc3kgc3RhbXBzICgwLi41KVxuICAgIHRoaXMucmVuZGVyU3RhbXBzKHN0YXRlLnN0YW1wcyk7XG5cbiAgICAvLyBFbWVyZ2VuY3kgUmVjZXNzIGJ1dHRvblxuICAgIGNvbnN0IHJlY2Vzc1JlYWR5ID1cbiAgICAgIHN0YXRlLnJlY2Vzc0NoYXJnZSA+PSAxMDAgJiYgc3RhdGUucmVjZXNzVGltZUxlZnQgPD0gMDtcbiAgICB0aGlzLnJlY2Vzc0J0bi5kaXNhYmxlZCA9ICFyZWNlc3NSZWFkeTtcbiAgICB0aGlzLnJlY2Vzc0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIHJlY2Vzc1JlYWR5KTtcbiAgICB0aGlzLnJlY2Vzc0J0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUtcmVjZXNzJywgc3RhdGUucmVjZXNzVGltZUxlZnQgPiAwKTtcbiAgICBpZiAoc3RhdGUucmVjZXNzVGltZUxlZnQgPiAwKSB7XG4gICAgICB0aGlzLnJlY2Vzc0xhYmVsLnRleHRDb250ZW50ID0gYFJFQ0VTUyAke01hdGguY2VpbChzdGF0ZS5yZWNlc3NUaW1lTGVmdCl9c2A7XG4gICAgfSBlbHNlIGlmIChyZWNlc3NSZWFkeSkge1xuICAgICAgdGhpcy5yZWNlc3NMYWJlbC50ZXh0Q29udGVudCA9ICdSRUNFU1MgW1JdJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZWNlc3NMYWJlbC50ZXh0Q29udGVudCA9IGBSRUNFU1MgJHtNYXRoLmZsb29yKHN0YXRlLnJlY2Vzc0NoYXJnZSl9JWA7XG4gICAgfVxuXG4gICAgLy8gTXV0ZSBidXR0b25cbiAgICB0aGlzLm11dGVCdG4udGV4dENvbnRlbnQgPSBzdGF0ZS5tdXRlZCA/ICdNVVRFRCcgOiAnQVVESU8nO1xuICAgIHRoaXMubXV0ZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdpcy1tdXRlZCcsIHN0YXRlLm11dGVkKTtcblxuICAgIC8vIERpc3BhdGNoIGNhcmRcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUuYWN0aXZlRGlzcGF0Y2gpIHtcbiAgICAgIHRoaXMucmVuZGVyRGlzcGF0Y2hDYXJkKHN0YXRlLmFjdGl2ZURpc3BhdGNoLCBzdGF0ZS5zZWxlY3RlZE1vb2QpO1xuICAgIH1cblxuICAgIC8vIEZlZWRiYWNrIGJhbm5lclxuICAgIGlmIChmZWVkYmFjaykge1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lckVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lckVsLmRhdGFzZXQua2luZCA9IGZlZWRiYWNrLmtpbmQ7XG4gICAgICB0aGlzLmZlZWRiYWNrVGl0bGVFbC50ZXh0Q29udGVudCA9IGZlZWRiYWNrLnRpdGxlO1xuICAgICAgdGhpcy5mZWVkYmFja0RldGFpbEVsLnRleHRDb250ZW50ID0gZmVlZGJhY2suZGV0YWlsO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZlZWRiYWNrQmFubmVyRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTdGFtcHMoc3RhbXBzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGFtcHNSb3cuZGF0YXNldC5jb3VudCA9PT0gU3RyaW5nKHN0YW1wcykpIHJldHVybjtcbiAgICB0aGlzLnN0YW1wc1Jvdy5kYXRhc2V0LmNvdW50ID0gU3RyaW5nKHN0YW1wcyk7XG4gICAgdGhpcy5zdGFtcHNSb3cuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA1OyBpKyspIHtcbiAgICAgIGNvbnN0IHNsb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHNsb3QuY2xhc3NOYW1lID0gaSA8IHN0YW1wcyA/ICdzdGFtcC1zbG90IGVhcm5lZCcgOiAnc3RhbXAtc2xvdCBlbXB0eSc7XG4gICAgICBpZiAoaSA8IHN0YW1wcykge1xuICAgICAgICBjb25zdCBpbWcgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdpbWcnKTtcbiAgICAgICAgaW1nLnNyYyA9ICdhc3NldHMvc3ByaXRlcy9lbWJhc3N5X3N0YW1wLnBuZyc7XG4gICAgICAgIGltZy5hbHQgPSAnRW1iYXNzeSBTdGFtcCc7XG4gICAgICAgIHNsb3QuYXBwZW5kQ2hpbGQoaW1nKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhbXBzUm93LmFwcGVuZENoaWxkKHNsb3QpO1xuICAgIH1cbiAgICBjb25zdCBzbG93UGN0ID0gc3RhbXBzICogMTI7XG4gICAgdGhpcy5zdGFtcEJvbnVzTGFiZWwudGV4dENvbnRlbnQgPVxuICAgICAgc3RhbXBzID4gMCA/IGAtJHtzbG93UGN0fSUgUklTRWAgOiAnU1RBTVBTJztcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGlzcGF0Y2hDYXJkKFxuICAgIGFjdGl2ZTogQWN0aXZlRGlzcGF0Y2gsXG4gICAgc2VsZWN0ZWRNb29kOiBWZXJiTW9vZCxcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbW9vZE1ldGEgPSBNT09EX0JZX0lEW3NlbGVjdGVkTW9vZF07XG4gICAgdGhpcy50cmFuc21pdE1vb2RMYWJlbC50ZXh0Q29udGVudCA9IG1vb2RNZXRhLmxhYmVsO1xuICAgIHRoaXMudHJhbnNtaXRCdG4uc3R5bGUuc2V0UHJvcGVydHkoJy0tbW9vZC1jb2xvcicsIG1vb2RNZXRhLmNvbG9ySGV4KTtcbiAgICB0aGlzLnRyYW5zbWl0QnRuLnN0eWxlLnNldFByb3BlcnR5KCctLW1vb2QtZ2xvdycsIG1vb2RNZXRhLmdsb3dIZXgpO1xuXG4gICAgY29uc3QgY2FyZEtleSA9IGAke2FjdGl2ZS5jYXJkLmlkfXwke2FjdGl2ZS5yZXBhaXJlZH18JHthY3RpdmUucmVwYWlyT3Blbn18JHthY3RpdmUucmVzb2x2ZWRGYXVsdFRleHQgPz8gJyd9YDtcbiAgICBpZiAoY2FyZEtleSA9PT0gdGhpcy5sYXN0Q2FyZFJlbmRlcktleSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdENhcmRSZW5kZXJLZXkgPSBjYXJkS2V5O1xuXG4gICAgY29uc3QgeyBjYXJkLCByZXBhaXJlZCwgcmVwYWlyT3BlbiB9ID0gYWN0aXZlO1xuICAgIHRoaXMuZGlzcGF0Y2hTZXJpYWxFbC50ZXh0Q29udGVudCA9IGNhcmQuc2VyaWFsO1xuICAgIHRoaXMuZGlzcGF0Y2hPcmlnaW5FbC50ZXh0Q29udGVudCA9IGNhcmQub3JpZ2luO1xuXG4gICAgY29uc3QgbmVlZHNSZXBhaXIgPSBCb29sZWFuKGNhcmQucmVwYWlyICYmICFyZXBhaXJlZCk7XG4gICAgdGhpcy5kaXNwYXRjaENhcmRFbC5jbGFzc0xpc3QudG9nZ2xlKCdoYXMtZmF1bHQnLCBuZWVkc1JlcGFpcik7XG4gICAgdGhpcy5kaXNwYXRjaENhcmRFbC5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgJ2lzLXJlcGFpcmVkJyxcbiAgICAgIEJvb2xlYW4oY2FyZC5yZXBhaXIgJiYgcmVwYWlyZWQpLFxuICAgICk7XG5cbiAgICBpZiAobmVlZHNSZXBhaXIpIHtcbiAgICAgIHRoaXMuZmF1bHRSaWJib25FbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZmF1bHRSaWJib25FbC5kYXRhc2V0LnN0YXRlID0gJ2ZhdWx0JztcbiAgICAgIHRoaXMuZmF1bHRSaWJib25FbC50ZXh0Q29udGVudCA9IHJlcGFpck9wZW5cbiAgICAgICAgPyAnU0VMRUNUIENPTlNJU1RFTlQgVkVSQiBNT09EIEJFTE9XJ1xuICAgICAgICA6ICdNT09EIFNISUZUIEZBVUxUIFx1MjAxNCBDTElDSyBSRUQgQ0xBVVNFIFRPIFJFUEFJUic7XG4gICAgfSBlbHNlIGlmIChjYXJkLnJlcGFpciAmJiByZXBhaXJlZCkge1xuICAgICAgdGhpcy5mYXVsdFJpYmJvbkVsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5mYXVsdFJpYmJvbkVsLmRhdGFzZXQuc3RhdGUgPSAnZml4ZWQnO1xuICAgICAgdGhpcy5mYXVsdFJpYmJvbkVsLnRleHRDb250ZW50ID0gJ01PT0QgU0hJRlQgUkVQQUlSRUQgXHUyMDE0IFJFQURZIFRPIFJPVVRFJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mYXVsdFJpYmJvbkVsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIEJ1aWxkIHNlbnRlbmNlIGJvZHlcbiAgICB0aGlzLmRpc3BhdGNoQm9keUVsLmlubmVySFRNTCA9ICcnO1xuICAgIGlmIChjYXJkLnJlcGFpcikge1xuICAgICAgY29uc3QgcHJlZml4U3BhbiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIHByZWZpeFNwYW4udGV4dENvbnRlbnQgPSBjYXJkLnJlcGFpci5wcmVmaXg7XG4gICAgICB0aGlzLmRpc3BhdGNoQm9keUVsLmFwcGVuZENoaWxkKHByZWZpeFNwYW4pO1xuXG4gICAgICBpZiAoIXJlcGFpcmVkKSB7XG4gICAgICAgIGNvbnN0IGZhdWx0QnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGZhdWx0QnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgZmF1bHRCdG4uY2xhc3NOYW1lID0gJ2ZhdWx0LXNlZ21lbnQnO1xuICAgICAgICBmYXVsdEJ0bi50ZXh0Q29udGVudCA9IGNhcmQucmVwYWlyLmZhdWx0eTtcbiAgICAgICAgZmF1bHRCdG4udGl0bGUgPSAnQ2xpY2sgdG8gcmVwYWlyIGJyb2tlbiB2ZXJiIG1vb2Qgc2hpZnQnO1xuICAgICAgICBmYXVsdEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbk9wZW5SZXBhaXIoKTtcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuZGlzcGF0Y2hCb2R5RWwuYXBwZW5kQ2hpbGQoZmF1bHRCdG4pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgZml4ZWRTcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBmaXhlZFNwYW4uY2xhc3NOYW1lID0gJ3JlcGFpcmVkLXNlZ21lbnQnO1xuICAgICAgICBmaXhlZFNwYW4udGV4dENvbnRlbnQgPVxuICAgICAgICAgIGFjdGl2ZS5yZXNvbHZlZEZhdWx0VGV4dCA/P1xuICAgICAgICAgIGNhcmQucmVwYWlyLm9wdGlvbnNbY2FyZC5yZXBhaXIuY29ycmVjdEluZGV4XTtcbiAgICAgICAgdGhpcy5kaXNwYXRjaEJvZHlFbC5hcHBlbmRDaGlsZChmaXhlZFNwYW4pO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzdWZmaXhTcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgc3VmZml4U3Bhbi50ZXh0Q29udGVudCA9IGNhcmQucmVwYWlyLnN1ZmZpeDtcbiAgICAgIHRoaXMuZGlzcGF0Y2hCb2R5RWwuYXBwZW5kQ2hpbGQoc3VmZml4U3Bhbik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZGlzcGF0Y2hCb2R5RWwudGV4dENvbnRlbnQgPSBjYXJkLmNsZWFuVGV4dDtcbiAgICB9XG5cbiAgICAvLyBSZXBhaXIgb3B0aW9ucyBkcmF3ZXJcbiAgICB0aGlzLnJlcGFpckRyYXdlckVsLmlubmVySFRNTCA9ICcnO1xuICAgIGlmIChjYXJkLnJlcGFpciAmJiAhcmVwYWlyZWQgJiYgcmVwYWlyT3Blbikge1xuICAgICAgdGhpcy5yZXBhaXJEcmF3ZXJFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGNhcmQucmVwYWlyLm9wdGlvbnMuZm9yRWFjaCgob3B0LCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAncmVwYWlyLW9wdGlvbi1idG4nO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBvcHQ7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkFwcGx5UmVwYWlyKGlkeCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnJlcGFpckRyYXdlckVsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZXBhaXJEcmF3ZXJFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWxzZUNhcmRTdGFtcChraW5kOiAnY2xlYXJlZCcgfCAncmVqZWN0ZWQnKTogdm9pZCB7XG4gICAgdGhpcy5kaXNwYXRjaENhcmRFbC5jbGFzc0xpc3QucmVtb3ZlKCdhbmltLWNsZWFyZWQnLCAnYW5pbS1yZWplY3RlZCcsICdhbmltLWRlYWwnKTtcbiAgICB2b2lkIHRoaXMuZGlzcGF0Y2hDYXJkRWwub2Zmc2V0V2lkdGg7XG4gICAgdGhpcy5kaXNwYXRjaENhcmRFbC5jbGFzc0xpc3QuYWRkKFxuICAgICAga2luZCA9PT0gJ2NsZWFyZWQnID8gJ2FuaW0tY2xlYXJlZCcgOiAnYW5pbS1yZWplY3RlZCcsXG4gICAgKTtcbiAgfVxuXG4gIHB1bHNlQ2FyZERlYWwoKTogdm9pZCB7XG4gICAgdGhpcy5kaXNwYXRjaENhcmRFbC5jbGFzc0xpc3QucmVtb3ZlKCdhbmltLWNsZWFyZWQnLCAnYW5pbS1yZWplY3RlZCcsICdhbmltLWRlYWwnKTtcbiAgICB2b2lkIHRoaXMuZGlzcGF0Y2hDYXJkRWwub2Zmc2V0V2lkdGg7XG4gICAgdGhpcy5kaXNwYXRjaENhcmRFbC5jbGFzc0xpc3QuYWRkKCdhbmltLWRlYWwnKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FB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QUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsUUFBUTtBQUFBLFFBQ04sUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsU0FBUyxDQUFDLE1BQU0sUUFBUSxVQUFVO0FBQUEsUUFDbEMsY0FBYztBQUFBLFFBQ2QsWUFBWTtBQUFBLE1BQ2Q7QUFBQSxNQUNBLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsUUFBUTtBQUFBLFFBQ04sUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsU0FBUyxDQUFDLG1CQUFtQixrQkFBa0IsbUJBQW1CO0FBQUEsUUFDbEUsY0FBYztBQUFBLFFBQ2QsWUFBWTtBQUFBLE1BQ2Q7QUFBQSxNQUNBLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsUUFBUTtBQUFBLFFBQ04sUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsUUFBUTtBQUFBLFFBQ1IsU0FBUyxDQUFDLG9CQUFvQiw0QkFBNEIsb0JBQW9CO0FBQUEsUUFDOUUsY0FBYztBQUFBLFFBQ2QsWUFBWTtBQUFBLE1BQ2Q7QUFBQSxNQUNBLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFLQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxhQUFhO0FBQUEsTUFDYixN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
